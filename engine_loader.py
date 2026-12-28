"""The app's "engine": the trained AI model and the dataset it was trained on.

The built-in engine is LEADv2 trained on APAVA. To use another one, put its files in the
engine/ folder (see engine/README.txt). The app notices them, checks them and switches over
without a restart. When the folder is empty again, the built-in engine is back.
Files that are incomplete or wrong are never used: the built-in engine keeps running.
"""
import glob
import hashlib
import json
import os
import re
import sys
import threading
import time
from types import SimpleNamespace

import numpy as np
import torch
from scipy import signal

from data_provider.uea import normalize_batch_ts
from eeg_import import MODEL_CHANNELS, NOISE_SHARE, SUPPORTED_EXTENSIONS
from models import LEADv2

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ENGINE_DIR = os.path.join(BASE_DIR, 'engine')
RECORDINGS_DIR = os.path.join(BASE_DIR, 'recordings')  # raw recordings to train on, sorted by the user
BUILTIN_DATA = os.path.join(BASE_DIR, 'dataset', 'L200', 'APAVA')
BUILTIN_CHECKPOINTS = os.path.join(BASE_DIR, 'checkpoints')
DATA_FILES = ('meta.json', 'X.dat', 'y.dat')
ENGINE_FILES = ('checkpoint.pth', 'engine.json') + DATA_FILES
CLIP_SAMPLES, PATCH_LEN, CHANNELS = 200, 50, len(MODEL_CHANNELS)
CHECK_EVERY_S = 2


class EngineError(ValueError):
    """Engine files that can't be used, with a message meant for the user."""


# ---------------------------------------------------------------------------
# Dataset
# ---------------------------------------------------------------------------

class Dataset:
    """One-second clips on disk: X.dat (N, 200, 16) in µV, y.dat (N, 3) = label, person, sampling rate."""

    def __init__(self, folder, full_check=False):
        missing = [f for f in DATA_FILES if not os.path.exists(os.path.join(folder, f))]
        if missing:
            raise EngineError(f'The dataset is incomplete. Missing: {", ".join(missing)}.')
        self.x_path = os.path.join(folder, 'X.dat')
        try:
            with open(os.path.join(folder, 'meta.json'), encoding='utf-8') as f:
                meta = json.load(f)
            self.n, t, c = int(meta['N']), int(meta['T']), int(meta['C'])
        except (ValueError, KeyError, TypeError):
            raise EngineError('meta.json could not be read. It must contain N (clips), T (200) and C (16).')
        if (t, c) != (CLIP_SAMPLES, CHANNELS) or self.n < 1:
            raise EngineError(f'The dataset has clips of {t} samples × {c} channels. This app needs {CLIP_SAMPLES} × {CHANNELS}.')
        for name, values in (('X.dat', self.n * t * c), ('y.dat', self.n * 3)):
            size = os.path.getsize(os.path.join(folder, name))
            if size != values * 4:
                raise EngineError(f'{name} is {size:,} bytes but meta.json says it should be {values * 4:,}. '
                                  'Is it still being copied, or is it from another dataset?')

        self.y = np.fromfile(os.path.join(folder, 'y.dat'), dtype=np.float32).reshape(self.n, 3)
        if not np.isfinite(self.y).all() or not np.isin(self.y[:, 0], (0, 1)).all():
            raise EngineError("The first column of y.dat must be 0 (healthy) or 1 (Alzheimer's) for every clip.")
        if not np.isin(self.y[:, 2], (200, 100, 50)).all():
            raise EngineError('The third column of y.dat is the sampling rate and must be 200, 100 or 50.')
        self.sids = self.y[:, 1].astype(int)
        ids, first, counts = np.unique(self.sids, return_index=True, return_counts=True)
        labels = self.y[first, 0].astype(int)
        if not np.array_equal(labels[np.searchsorted(ids, self.sids)], self.y[:, 0].astype(int)):
            raise EngineError('At least one person in y.dat is marked both healthy and Alzheimer\'s.')
        self.people = [{'id': int(i), 'label': int(l), 'clips': int(n)} for i, l, n in zip(ids, labels, counts)]
        self.warnings = self._check_signal(full_check)

    def _check_signal(self, full):
        x = self.x()
        picks = np.unique(np.linspace(0, self.n - 1, min(self.n, 120)).astype(int))
        clips = np.array(x[picks])
        blocks = (x[i:i + 4096] for i in range(0, self.n, 4096)) if full else (clips,)
        if not all(np.isfinite(b).all() for b in blocks):
            raise EngineError('X.dat contains missing or infinite values.')
        flat = (np.ptp(clips, axis=1) == 0).all(axis=1)
        if flat[-1] or flat.mean() > 0.05:
            raise EngineError('X.dat contains empty clips (all electrodes flat). Is it still being copied, or damaged?')
        # The app cleans every upload, so a model trained on uncleaned data would see something it never learned
        freqs, psd = signal.welch(clips, fs=CLIP_SAMPLES, nperseg=CLIP_SAMPLES, axis=1)
        noise = np.median(psd[:, freqs > 47].sum(axis=1) / np.maximum(psd[:, freqs > 0].sum(axis=1), 1e-12))
        drift = np.median(np.abs(clips.mean(axis=1)) / np.maximum(clips.std(axis=1), 1e-9))
        self.clean = bool(noise <= NOISE_SHARE and drift <= 5)
        return [] if self.clean else ['This data does not look cleaned: it still holds mains hum or slow drift. The app cleans '
                                      'every upload, so results will be unreliable. Clean the data and train again.']

    def x(self):
        """Opened for each use and closed again, so the files can be replaced while the app runs."""
        return np.memmap(self.x_path, dtype=np.float32, mode='r', shape=(self.n, CLIP_SAMPLES, CHANNELS))

    def clips_of(self, sid):
        return np.where(self.sids == sid)[0]

    def counts(self):
        ad = sum(p['label'] for p in self.people)
        return {'total': len(self.people), 'ad': ad, 'hc': len(self.people) - ad, 'clips': self.n}


# ---------------------------------------------------------------------------
# Model
# ---------------------------------------------------------------------------

def load_model(path, n_heads):
    """(model, description) from a LEADv2 checkpoint; its sizes are read from the weights."""
    try:
        state = torch.load(path, map_location='cpu', weights_only=True)
        # Training on a GPU can save every name with "module." in front
        state = {k[7:] if k.startswith('module.') else k: v for k, v in state.items()}
        d_model = state['enc_embedding.pos_embedding'].shape[2]
        patch_len = state['enc_embedding.value_embedding.weight'].shape[1]
        e_layers = max(int(k.split('.')[2]) for k in state if 'encoder.attn_layers' in k) + 1
        classes = state['classifier.weight'].shape[0]
        # conv2 maps d_ff -> d_model (conv1 outputs 2*d_ff for the SwiGLU split)
        d_ff = state['encoder.attn_layers.0.conv2.weight'].shape[1]
    except OSError:
        raise
    except Exception:
        raise EngineError('checkpoint.pth is not a LEADv2 model. Train it with train_engine.py from this project.')
    if classes != 2 or patch_len != PATCH_LEN:
        raise EngineError(f'The model has {classes} outputs and patches of {patch_len} samples. This app needs 2 outputs '
                          f"(healthy, Alzheimer's) and patches of {PATCH_LEN}.")
    if d_model % n_heads:
        raise EngineError(f'A model of size {d_model} cannot have {n_heads} attention heads. Check n_heads in engine.json.')
    args = SimpleNamespace(
        task_name='supervised', output_attention=False, seq_len=CLIP_SAMPLES, enc_in=CHANNELS,
        c_out=classes, num_class=classes, d_model=d_model, n_heads=n_heads, e_layers=e_layers, d_ff=d_ff,
        patch_len=patch_len, stride=patch_len, dropout=0.1, activation='gelu', montage_name='standard_1005',
        channel_names=','.join(MODEL_CHANNELS), sampling_rate_list='200,100,50', use_gpu=False, augmentations='none')
    try:
        model = LEADv2.Model(args)
        model.load_state_dict(state)
    except Exception:
        raise EngineError('checkpoint.pth does not fit the LEADv2 model of this app (other electrodes, clip length or version).')
    model.eval()
    return model, {
        'd_model': d_model, 'patch_len': patch_len, 'e_layers': e_layers, 'n_heads': n_heads, 'd_ff': d_ff,
        'total_params': sum(p.numel() for p in model.parameters()), 'channels': MODEL_CHANNELS, 'seq_len': CLIP_SAMPLES,
        'classes': ['Healthy Control (Normal)', "Alzheimer's Disease (AD)"],
    }


def predict_clips(model, clips, fs):
    """(n, 2) probabilities [healthy, Alzheimer's] of raw (n, 200, 16) clips."""
    x = torch.tensor(normalize_batch_ts(np.array(clips)), dtype=torch.float32)
    with torch.no_grad():
        logits = model(x, None, None, None, torch.tensor(np.array(fs), dtype=torch.float32), None)
        return torch.softmax(logits, dim=-1).numpy()


# ---------------------------------------------------------------------------
# Engine = model + dataset
# ---------------------------------------------------------------------------

class Engine:
    """Never changed after loading, so a request that holds one is safe while the app switches."""

    def __init__(self, name, model, meta, data, cohort, split=None, custom=False, warnings=(), test=None, fingerprint=''):
        self.name, self.model, self.meta, self.data, self.cohort = name, model, meta, data, cohort
        self.split = split  # {'val': [...], 'test': [...]} or None when it is not known who was trained on
        self.custom, self.warnings, self.test = custom, list(warnings), test
        self.label = f'{name} ({fingerprint[:8]})' if fingerprint else name  # stored with every report
        people = [] if data is None else [data.n, data.people]
        self.id = hashlib.sha1(json.dumps([name, fingerprint, people]).encode()).hexdigest()[:12]


def _fingerprint(path):
    with open(path, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


def load_builtin():
    data = model = None
    meta, fingerprint = {}, ''
    try:
        data = Dataset(BUILTIN_DATA)
    except (EngineError, OSError) as e:
        print(f'[engine] Built-in dataset not available: {e}')
    found = sorted(glob.glob(os.path.join(BUILTIN_CHECKPOINTS, '**', 'checkpoint.pth'), recursive=True))
    # Engines trained with train_engine.py also leave a checkpoint here; the built-in one is S-APAVA-Run
    found = [p for p in found if 'S-APAVA-Run' in p] or [p for p in found if 'ENGINE-' not in p]
    if found:
        # The head count leaves no trace in the weights; run.py records it in the folder name (nh4_el4_...)
        heads = re.search(r'nh(\d+)_', os.path.basename(os.path.dirname(found[0])))
        try:
            model, meta = load_model(found[0], int(heads.group(1)) if heads else 4)
            meta['checkpoint_path'] = os.path.relpath(found[0], BASE_DIR)
            fingerprint = _fingerprint(found[0])
        except (EngineError, OSError) as e:
            print(f'[engine] Built-in model not available: {e}')
    return Engine('Built-in APAVA', model, meta, data, 'APAVA', {'val': [15, 16, 19, 20], 'test': [1, 2, 17, 18]},
                  fingerprint=fingerprint)


def _read_info(folder):
    path = os.path.join(folder, 'engine.json')
    if not os.path.exists(path):
        return {}
    try:
        with open(path, encoding='utf-8') as f:
            info = json.load(f)
        if not isinstance(info, dict):
            raise ValueError
        info['name'] = str(info.get('name') or '').strip()[:60]
        if 'n_heads' in info:
            info['n_heads'] = int(info['n_heads'])
            if not 1 <= info['n_heads'] <= 64:
                raise ValueError
        if info.get('split'):
            info['split'] = {k: [int(i) for i in info['split'][k]] for k in ('val', 'test')}
        if info.get('test'):
            info['test'] = {k: int(info['test'][k]) for k in ('people', 'right', 'uncertain', 'wrong')}
        return info
    except (ValueError, KeyError, TypeError):
        raise EngineError('engine.json could not be read. Use the file that train_engine.py made.')


def _label_agreement(model, data):
    """How often the model matches the labels of its own data: up to 25 people per group, 5 clips each."""
    scores = []
    for label in (0, 1):
        people = [p for p in data.people if p['label'] == label]
        people = [people[i] for i in np.unique(np.linspace(0, len(people) - 1, min(len(people), 25)).astype(int))] if people else []
        right = []
        for p in people:
            idx = data.clips_of(p['id'])
            idx = idx[np.unique(np.linspace(0, len(idx) - 1, min(len(idx), 5)).astype(int))]
            prob = predict_clips(model, data.x()[idx], data.y[idx, 2])[:, 1].mean()
            right.append((prob > 0.5) == bool(label))
        if right:
            scores.append(np.mean(right))
    return float(np.mean(scores))


def load_custom(folder, builtin=None, full_check=False):
    """The engine in this folder, or EngineError saying what to fix."""
    if not os.path.exists(os.path.join(folder, 'checkpoint.pth')):
        raise EngineError('checkpoint.pth is missing. It is the trained model; the data alone cannot make predictions. '
                          'If you have only data, train a model first.')
    info = _read_info(folder)
    warnings = []
    if 'n_heads' not in info:
        warnings.append('engine.json is missing or has no "n_heads", so 4 attention heads were assumed. '
                        'If the model was trained with another number, its answers are wrong.')
    ckpt = os.path.join(folder, 'checkpoint.pth')
    model, meta = load_model(ckpt, info.get('n_heads', 4))
    meta['checkpoint_path'] = os.path.relpath(ckpt, BASE_DIR)
    name = info.get('name') or ('My engine' if os.path.samefile(folder, ENGINE_DIR) else os.path.basename(folder)[:60])
    if name.lower().startswith('built-in'):
        name = f'My {name}'  # reports are told apart by this name

    if any(os.path.exists(os.path.join(folder, f)) for f in DATA_FILES):
        data, cohort, split = Dataset(folder, full_check), name, info.get('split')
        warnings += data.warnings
    else:
        data, cohort, split = (builtin.data, builtin.cohort, None) if builtin else (None, '', None)
        warnings.append(f'There is no dataset in the folder, so the Studio still shows the {cohort} people. Predictions use the new model.')
    if data is not None:
        clips = np.array(data.x()[:4])
        if not np.isfinite(predict_clips(model, clips, data.y[:4, 2])).all():
            raise EngineError('The model does not give usable answers (not a number). Train it again.')
        if _label_agreement(model, data) < 0.5:
            warnings.append('This model disagrees with most labels of the data. Check that 1 means Alzheimer\'s and 0 healthy, '
                            'and that the model belongs to this data.')
    return Engine(name, model, meta, data, cohort, split, True, warnings, info.get('test'), _fingerprint(ckpt))


# ---------------------------------------------------------------------------
# The engine/ folder
# ---------------------------------------------------------------------------

def count_recordings(group):
    """People in recordings/<group>: one file or one folder each. Files of another type are not counted."""
    try:
        return sum(e.is_dir() or e.name.lower().endswith(SUPPORTED_EXTENSIONS) for e in os.scandir(os.path.join(RECORDINGS_DIR, group)))
    except OSError:
        return 0


class EngineBay:
    """Watches the engine/ folder and always answers with an engine that works."""

    def __init__(self):
        for folder in (ENGINE_DIR, os.path.join(RECORDINGS_DIR, 'alzheimers'), os.path.join(RECORDINGS_DIR, 'healthy')):
            os.makedirs(folder, exist_ok=True)
        self.builtin = self.engine = load_builtin()
        self.state, self.message = 'builtin', ''  # builtin | checking | custom | problem
        self._lock = threading.Lock()
        self._loaded, self._seen, self._next = (), None, 0.0
        self._check(settled=True)

    def current(self):
        if time.monotonic() >= self._next and self._lock.acquire(blocking=False):
            try:
                self._check()
            finally:
                self._next = time.monotonic() + CHECK_EVERY_S
                self._lock.release()
        return self.engine

    def _slot(self):
        """(folder with the files, fingerprint of the files, problem). One extracted subfolder is fine too."""
        def files_in(folder):
            out = []
            for name in ENGINE_FILES:
                try:
                    s = os.stat(os.path.join(folder, name))
                    out.append((folder, name, s.st_size, s.st_mtime_ns))
                except OSError:
                    pass
            return out
        try:
            entries = list(os.scandir(ENGINE_DIR))
        except OSError:
            return None, (), ''
        here = files_in(ENGINE_DIR)
        if here:
            return ENGINE_DIR, tuple(here), ''
        subs = [(e.path, files_in(e.path)) for e in entries if e.is_dir()]
        subs = [s for s in subs if s[1]]
        if len(subs) == 1:
            return subs[0][0], tuple(subs[0][1]), ''
        if subs:
            names = ', '.join(sorted(os.path.basename(s[0]) for s in subs))
            return None, tuple(f for s in subs for f in s[1]), f'There is more than one engine in the folder ({names}). Keep one and move the others out.'
        zips = sorted(e.name for e in entries if e.name.lower().endswith('.zip'))
        if zips:
            return None, tuple(zips), f'Unzip {zips[0]} first (right-click, Extract All).'
        return None, (), ''

    def _check(self, settled=False):
        folder, signature, problem = self._slot()
        if signature == self._loaded:
            return
        self.engine = self.builtin  # until the changed files are complete and checked
        if signature and not settled and signature != self._seen:
            self._seen, self.state, self.message = signature, 'checking', ''
            return
        if not signature:
            self.state, self.message = 'builtin', ''
        elif problem:
            self.state, self.message = 'problem', problem
        else:
            try:
                for name in ENGINE_FILES:  # Windows refuses this while a file is still being copied
                    path = os.path.join(folder, name)
                    if os.access(path, os.W_OK):
                        open(path, 'r+b').close()
                self.engine = load_custom(folder, self.builtin)
                self.state, self.message = 'custom', ''
            except EngineError as e:
                self.state, self.message = 'problem', str(e)
            except OSError:
                self.state, self.message = 'checking', ''
                return  # in use or just removed: try again at the next check
            except Exception as e:  # never let a strange file stop the app
                self.state, self.message = 'problem', f'The engine could not be loaded ({type(e).__name__}: {e}).'
        self._loaded = signature
        print(f'[engine] {self.state}: {self.message or self.engine.label}')

    def status(self):
        e = self.current()
        folder = self._slot()[0] or ENGINE_DIR
        return {
            'id': e.id, 'name': e.name, 'label': e.label, 'custom': e.custom, 'cohort': e.cohort,
            'state': self.state, 'message': self.message, 'warnings': e.warnings, 'test': e.test,
            'people': e.data.counts() if e.data else None, 'model': {k: e.meta.get(k) for k in ('total_params', 'd_model', 'e_layers')},
            'folder': ENGINE_DIR,
            # For the step-by-step guide: the real paths on this computer
            'project': BASE_DIR, 'python': sys.executable,
            'recordings': {'folder': RECORDINGS_DIR, 'ad': count_recordings('alzheimers'), 'hc': count_recordings('healthy')},
            'files': [{'name': f, 'size': os.path.getsize(os.path.join(folder, f)) if os.path.exists(os.path.join(folder, f)) else None}
                      for f in ENGINE_FILES],
        }

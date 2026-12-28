"""Train a new engine (AI model) on your own EEG data. Runs on this computer, Google Colab or any GPU machine.

From recordings (they are cleaned the same way the app cleans uploads):

    python train_engine.py --recordings recordings --name "My engine"

    recordings/
        alzheimers/   one file per person, or one folder per person with several files
        healthy/

From data that is already prepared (meta.json, X.dat, y.dat):

    python train_engine.py --data path/to/folder --name "My engine"

The result is engine_ready/<name>/. Copy its files into the engine/ folder of the app.
Add --zip when training on another machine, so there is one file to download.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from datetime import datetime

import numpy as np

import eeg_import
from data_provider.dataset_loader.custom_loader import split_people
from engine_loader import BASE_DIR, DATA_FILES, Dataset, EngineError, load_custom, predict_clips

GROUPS = {0: ('healthy', 'hc', 'control', 'controls'), 1: ('alzheimers', "alzheimer's", 'alzheimer', 'ad')}
MIN_PEOPLE = 5  # per group: 3 to train on, 1 to validate, 1 to test
MODEL = {'e_layers': 4, 'n_heads': 4, 'd_model': 128, 'd_ff': 256}


def group_folders(root):
    if not os.path.isdir(root):
        raise EngineError(f'Folder not found: {root}')
    for folder in [root] + [e.path for e in os.scandir(root) if e.is_dir()]:  # a zip often adds one folder level
        names = {e.name.lower(): e.path for e in os.scandir(folder) if e.is_dir()}
        found = {label: next((names[a] for a in aliases if a in names), None) for label, aliases in GROUPS.items()}
        if all(found.values()):
            return found
    raise EngineError(f'{root} needs two folders inside: "alzheimers" and "healthy".')


def build_dataset(recordings, out, fs_hint, max_clips):
    """Convert, clean and cut every recording into one-second clips. meta.json is written last."""
    rows, sid, skipped = [], 0, []
    with open(os.path.join(out, 'X.dat'), 'wb') as x_file:
        for label, folder in sorted(group_folders(recordings).items()):
            for person in sorted(os.scandir(folder), key=lambda e: e.name):
                files = [os.path.join(d, f) for d, _, fs in os.walk(person.path) for f in sorted(fs)] if person.is_dir() else [person.path]
                files = [f for f in files if f.lower().endswith(eeg_import.SUPPORTED_EXTENSIONS)]
                clips = []
                for path in files:
                    try:
                        with open(path, 'rb') as f:
                            arr, info = eeg_import.convert_recording(os.path.basename(path), f.read(), fs_hint)
                    except Exception as e:
                        skipped.append(f'{person.name}: {e}')
                        continue
                    if len(arr) < 200:
                        skipped.append(f'{person.name}: shorter than one second')
                        continue
                    good, _ = eeg_import.clip_quality(arr, info['clinical'])
                    clips.append(arr[:len(arr) // 200 * 200].reshape(-1, 200, 16)[good])
                    for note in info['warnings'] + [s for s in info['steps'] if 'assumed' in s]:
                        print(f'  note, {person.name}: {note}')
                if not clips:
                    continue
                clips = np.concatenate(clips)
                if len(clips) > max_clips:  # one very long recording must not outweigh everyone else
                    clips = clips[np.linspace(0, len(clips) - 1, max_clips).round().astype(int)]
                sid += 1
                clips.astype(np.float32).tofile(x_file)
                rows += [[label, sid, 200]] * len(clips)
                print(f'  person {sid}: {person.name}, {"Alzheimer" if label else "healthy"}, {len(clips)} clips')
    for s in skipped:
        print(f'  SKIPPED {s}')
    if not rows:
        raise EngineError('No usable recordings were found.')
    np.array(rows, dtype=np.float32).tofile(os.path.join(out, 'y.dat'))
    with open(os.path.join(out, 'meta.json'), 'w', encoding='utf-8') as f:
        json.dump({'N': len(rows), 'T': 200, 'C': 16, 'channel_names': eeg_import.MODEL_CHANNELS}, f, indent=2)


def train(slug, epochs):
    """Run the project's own training with the same settings as the built-in engine. Returns the best checkpoint."""
    ckpt = os.path.join(BASE_DIR, 'checkpoints', 'LEADv2', 'supervised', 'LEADv2', f'ENGINE-{slug}',
                        'nh{n_heads}_el{e_layers}_dm{d_model}_df{d_ff}_seed41'.format(**MODEL), 'checkpoint.pth')
    if os.path.exists(ckpt):
        os.remove(ckpt)  # left by an earlier run of the same engine
    options = {
        'method': 'LEADv2', 'task_name': 'supervised', 'is_training': 1, 'root_path': './engine_ready/',
        'model_id': f'ENGINE-{slug}', 'model': 'LEADv2', 'data': 'MultiDatasets', 'training_datasets': slug, 'testing_datasets': slug,
        **MODEL, 'batch_size': 64, 'patch_len': 50, 'stride': 50, 'augmentations': 'flip,frequency,jitter,mask,channel,drop',
        'sampling_rate_list': '200,100,50', 'montage_name': 'standard_1005', 'channel_names': ','.join(eeg_import.MODEL_CHANNELS),
        'classify_choice': 'multi_class', 'cross_val': 'fixed', 'learning_rate': 0.0001, 'train_epochs': epochs, 'patience': 15, 'num_workers': 0,
    }
    cmd = [sys.executable, 'run.py', '--use_subject_vote', '--balance_classes']
    for k, v in options.items():
        cmd += [f'--{k}', str(v)]
    if subprocess.run(cmd, cwd=BASE_DIR).returncode or not os.path.exists(ckpt):
        raise EngineError('Training stopped with an error (see above).')
    return ckpt


def score_people(engine, people):
    """The app's own per-person result (first 25 clips) for people the model never trained on."""
    result = {'people': len(people), 'right': 0, 'uncertain': 0, 'wrong': 0}
    for sid in people:
        idx = engine.data.clips_of(sid)[:25]
        p = float(predict_clips(engine.model, engine.data.x()[idx], engine.data.y[idx, 2])[:, 1].mean())
        if 0.45 <= p <= 0.55:  # same band as static/verdict.js
            result['uncertain'] += 1
        else:
            result['right' if (p > 0.5) == bool(engine.data.y[idx[0], 0]) else 'wrong'] += 1
    return result


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    source = ap.add_mutually_exclusive_group(required=True)
    source.add_argument('--recordings', help='folder with "alzheimers" and "healthy" inside')
    source.add_argument('--data', help='folder with meta.json, X.dat and y.dat')
    ap.add_argument('--name', required=True, help='name shown in the app')
    ap.add_argument('--epochs', type=int, default=60, help='most rounds of training (stops earlier when it no longer improves)')
    ap.add_argument('--fs', type=float, help='sampling rate of CSV files that have no time column')
    ap.add_argument('--max-clips', type=int, default=600, help='most one-second clips used per person')
    ap.add_argument('--zip', action='store_true', help='also make a .zip of the finished engine')
    args = ap.parse_args()

    slug = re.sub(r'[^a-z0-9]+', '-', args.name.lower()).strip('-')
    if not slug:
        raise EngineError('Give the engine a name with letters or numbers.')
    out = os.path.join(BASE_DIR, 'engine_ready', slug)
    if os.path.exists(os.path.join(out, 'checkpoint.pth')):
        raise EngineError(f'{out} already holds a finished engine. Choose another --name, or delete that folder first.')
    os.makedirs(out, exist_ok=True)

    if args.recordings:
        print('1/3 Converting and cleaning the recordings')
        build_dataset(args.recordings, out, args.fs, args.max_clips)
    else:
        print('1/3 Copying the data')
        Dataset(args.data)  # refuse bad data before copying it
        if not os.path.samefile(args.data, out):  # --data engine_ready/<name> trains again after an interruption
            for f in reversed(DATA_FILES):  # meta.json last
                shutil.copyfile(os.path.join(args.data, f), os.path.join(out, f))

    data = Dataset(out, full_check=True)
    n = data.counts()
    print(f"    {n['total']} people ({n['ad']} Alzheimer's, {n['hc']} healthy), {n['clips']} clips")
    if min(n['ad'], n['hc']) < MIN_PEOPLE:
        raise EngineError(f'At least {MIN_PEOPLE} people are needed in each group. More people make a better engine.')
    if not data.clean:
        raise EngineError(data.warnings[0] + ' Use --recordings with the original files and the cleaning is done for you.')
    if n['total'] < 50:
        print('    note: this is a small dataset, so expect uncertain results.')

    train_ids, val_ids, test_ids = split_people([(p['label'], p['id']) for p in data.people])
    print(f'2/3 Training on {len(train_ids)} people, {len(val_ids)} for validation, {len(test_ids)} kept for the final test')
    shutil.copyfile(train(slug, args.epochs), os.path.join(out, 'checkpoint.pth'))

    print('3/3 Testing and packing')
    info = {'name': args.name.strip()[:60], 'created': datetime.now().isoformat(timespec='seconds'), 'n_heads': MODEL['n_heads'],
            'split': {'val': val_ids, 'test': test_ids}}
    info_path = os.path.join(out, 'engine.json')
    for step in ('load', 'score'):  # the engine is scored with the file it will really have
        with open(info_path, 'w', encoding='utf-8') as f:
            json.dump(info, f, indent=2)
        engine = load_custom(out)
        if step == 'load':
            info['test'] = score_people(engine, test_ids)
    t = info['test']
    print(f"\nDone. Test on {t['people']} people it never saw: {t['right']} right, {t['uncertain']} uncertain, {t['wrong']} wrong.")
    for w in engine.warnings:
        print(f'WARNING: {w}')
    if args.zip:
        print('Download this file, unzip it, and put the files in the engine folder of the app:\n  '
              + shutil.make_archive(out, 'zip', out))
    else:
        print(f'Copy the files from\n  {out}\ninto\n  {os.path.join(BASE_DIR, "engine")}\nThe app switches by itself.')


if __name__ == '__main__':
    try:
        main()
    except EngineError as e:
        raise SystemExit(f'\nSTOPPED: {e}')

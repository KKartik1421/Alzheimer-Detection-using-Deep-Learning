"""
Clinical EEG import: turns the file a hospital EEG machine exports into the
exact input the LEADv2 model was trained on.

Hospitals do not store EEG as CSV. Acquisition systems (Natus/XLTEK, Nihon
Kohden, Compumedics, Cadwell, Micromed, NicoletOne, BrainProducts, ...) keep a
proprietary file, and every one of them can export the open European Data
Format (EDF/EDF+), which is the standard for exchanging clinical EEG. Research
systems also write BDF, BrainVision, EEGLAB, Neuroscan CNT, GDF or FIF.

convert_recording() accepts any of those (or a plain table) and runs the same
steps the training data went through:

  1. Read the file (MNE-Python), whatever the vendor format.
  2. Find the 16 electrodes the model uses, whatever the machine called them:
     "EEG Fp1-REF", "FP1-A1", "Fp1-LE" all become Fp1, and the old 10-20 names
     T3/T4/T5/T6 become T7/T8/P7/P8.
  3. Convert to microvolts.
  4. Band-pass filter 0.5-45 Hz and remove 50/60 Hz mains hum. A table (CSV, ...)
     is filtered only when it still contains that noise; a clean one is left as it is.
  5. Resample to 200 Hz.
The analysis step then cuts the signal into 1-second (200-sample) clips,
drops clips with movement/electrode artefacts and asks the model about each.
"""
import io
import json
import os
import re
import tempfile
import zipfile
from fractions import Fraction

import numpy as np
import pandas as pd
from scipy import signal

TARGET_FS = 200
MODEL_CHANNELS = ['C3', 'C4', 'F3', 'F4', 'F7', 'F8', 'Fp1', 'Fp2',
                  'O1', 'O2', 'P3', 'P4', 'T7', 'T8', 'P7', 'P8']

# Old 10-20 names still used by most clinical systems -> modern 10-10 names
OLD_TO_NEW = {'T3': 'T7', 'T4': 'T8', 'T5': 'P7', 'T6': 'P8'}
# Reference electrodes that may follow a dash in a channel label ("Fp1-A1")
REFERENCE_TOKENS = {'REF', 'A1', 'A2', 'M1', 'M2', 'LE', 'RE', 'AVG', 'AV', 'AR', 'CAR', 'A1A2', 'M1M2',
                    'LINKED', 'AVERAGE', 'REFERENCE', 'CZ', 'FPZ', 'FCZ', 'GND', 'COM', 'CMS', 'MASTOIDS'}
_MODEL_UPPER = {c.upper(): c for c in MODEL_CHANNELS}

CLINICAL_EXTENSIONS = ('.edf', '.bdf', '.gdf', '.vhdr', '.set', '.cnt', '.fif', '.zip')
TABLE_EXTENSIONS = ('.csv', '.tsv', '.txt', '.json', '.npy')
SUPPORTED_EXTENSIONS = CLINICAL_EXTENSIONS + TABLE_EXTENSIONS
# Inside a .zip (multi-file formats), which file to open first
_ZIP_PRIORITY = ('.vhdr', '.set', '.edf', '.bdf', '.gdf', '.cnt', '.fif')

FORMAT_NAMES = {
    '.edf': 'EDF / EDF+ (European Data Format)', '.bdf': 'BDF (BioSemi 24-bit)', '.gdf': 'GDF',
    '.vhdr': 'BrainVision', '.set': 'EEGLAB', '.cnt': 'Neuroscan CNT', '.fif': 'FIF (MNE / Elekta)',
    '.csv': 'CSV table', '.tsv': 'TSV table', '.txt': 'Text (ASCII) export', '.json': 'JSON', '.npy': 'NumPy array',
}


# Share of power above 47 Hz that marks a table as unfiltered
NOISE_SHARE = 0.05
_TIME_COLUMN = re.compile(r'(time|times|t|timestamp|sec|secs|second|seconds|ms|msec|milliseconds)([\s_(\[.:-].*)?')


class EEGImportError(ValueError):
    """A recording that can't be used, with a message meant for the doctor."""


# ---------------------------------------------------------------------------
# Channel names
# ---------------------------------------------------------------------------

def standard_channel(label):
    """Map a vendor channel label to one of MODEL_CHANNELS, or None."""
    s = str(label).strip().upper()
    for prefix in ('EEG ', 'EEG-', 'EEG_', 'EEG:'):
        if s.startswith(prefix):
            s = s[len(prefix):]
    s = s.replace(' ', '')
    for sep in ('-', '_', '/'):
        if sep in s:
            first, rest = s.split(sep, 1)
            # "Fp1-REF" is referential; "Fp1-F7" is a bipolar derivation we can't use
            if rest in REFERENCE_TOKENS or not rest:
                s = first
            else:
                return None
            break
    s = OLD_TO_NEW.get(s, s)
    return _MODEL_UPPER.get(s)


def _looks_bipolar(labels):
    pairs = 0
    for label in labels:
        s = str(label).upper().replace('EEG', '').strip(' -_')
        if '-' in s:
            a, b = s.split('-', 1)
            if OLD_TO_NEW.get(a, a) in _MODEL_UPPER and OLD_TO_NEW.get(b, b) in _MODEL_UPPER:
                pairs += 1
    return pairs >= 4


def match_channels(labels):
    """Return ({model_channel: index_in_file}, {model_channel: original_label})."""
    index, original = {}, {}
    for i, label in enumerate(labels):
        std = standard_channel(label)
        if std and std not in index:
            index[std] = i
            original[std] = str(label).strip()
    return index, original


def _missing_channels_error(labels, found):
    missing = [c for c in MODEL_CHANNELS if c not in found]
    if _looks_bipolar(labels):
        return EEGImportError(
            'This recording is stored as a bipolar montage (e.g. "Fp1-F7"). The model needs a referential '
            'montage (each electrode against a reference). Re-export it from your EEG software with a '
            'referential/common-reference montage.')
    shown = ', '.join(str(l) for l in list(labels)[:40])
    return EEGImportError(
        f'The model needs the 16 standard 10-20 electrodes, but {len(missing)} are missing: {", ".join(missing)}. '
        f'Channels in this file: {shown}.')


# ---------------------------------------------------------------------------
# Signal processing
# ---------------------------------------------------------------------------

def _filter(data, fs):
    """0.5-45 Hz band-pass and 50/60 Hz notch, zero-phase. data: (T, C)."""
    steps = []
    if len(data) < fs * 3:
        return data, steps  # too short to filter without edge artefacts
    nyq = fs / 2.0
    high = min(45.0, nyq * 0.9)
    sos = signal.butter(4, [0.5 / nyq, high / nyq], btype='bandpass', output='sos')
    data = signal.sosfiltfilt(sos, data, axis=0)
    steps.append(f'Band-pass filter 0.5–{high:g} Hz')
    notched = []
    for mains in (50.0, 60.0):
        if mains < nyq * 0.95:
            b, a = signal.iirnotch(mains, 30.0, fs)
            data = signal.filtfilt(b, a, data, axis=0)
            notched.append(f'{mains:g}')
    if notched:
        steps.append(f'Mains-hum notch at {" and ".join(notched)} Hz')
    return data, steps


def _needs_filter(data, fs):
    """Does this table still hold drift or mains hum, which the training data does not?"""
    if len(data) < fs * 3:
        return False
    f, psd = signal.welch(data, fs=fs, nperseg=int(fs * 2), axis=0)
    total = psd[f > 0].sum(axis=0)
    noise = psd[(f > 47)].sum(axis=0)
    share = noise[total > 0] / total[total > 0]
    return bool(share.size and np.median(share) > NOISE_SHARE)


def _check_signal(data, info):
    """Refuse recordings without a brain signal: the model would still answer."""
    flat = [c for c, s in zip(MODEL_CHANNELS, data.std(axis=0)) if s < 1e-12]
    if len(flat) > len(MODEL_CHANNELS) // 2:
        raise EEGImportError(f'No EEG signal found: {len(flat)} of the 16 electrodes are completely flat. '
                             'Check that the right file was exported.')
    if flat:
        info['warnings'].append(f'Flat electrode{"s" if len(flat) > 1 else ""} (no signal): {", ".join(flat)}. '
                                'The result is less reliable.')


def _resample(data, fs):
    if abs(fs - TARGET_FS) < 1e-6:
        return data
    ratio = Fraction(TARGET_FS / fs).limit_denominator(1000)
    return signal.resample_poly(data, ratio.numerator, ratio.denominator, axis=0)


# ---------------------------------------------------------------------------
# Readers
# ---------------------------------------------------------------------------

def _read_with_mne(path):
    import mne
    try:
        raw = mne.io.read_raw(path, preload=True, verbose='ERROR')
    except Exception as e:  # vendor readers raise many different types
        raise EEGImportError(f'Could not read this EEG file ({type(e).__name__}: {e}).')
    # A header may name its data file; it must be one that was uploaded
    folder = os.path.realpath(os.path.dirname(path))
    if any(f and os.path.dirname(os.path.realpath(str(f))) != folder for f in raw.filenames):
        raise EEGImportError('This recording points to a data file outside the upload. Put all its files in one .zip.')
    data = raw.get_data().T  # (T, C), EEG channels in volts
    return data, float(raw.info['sfreq']), list(raw.ch_names)


def _read_clinical(ext, data_bytes, original_name):
    with tempfile.TemporaryDirectory(prefix='eeg_import_') as tmp:
        if ext == '.zip':
            path, ext = _extract_zip(data_bytes, tmp)
        else:
            path = os.path.join(tmp, 'recording' + ext)
            with open(path, 'wb') as f:
                f.write(data_bytes)
            if ext == '.vhdr':
                raise EEGImportError('BrainVision recordings are three files (.vhdr, .vmrk, .eeg). '
                                     'Put all three in one .zip file and upload that.')
        data, fs, labels = _read_with_mne(path)
    return data * 1e6, fs, labels, ext  # volts -> microvolts


def _extract_zip(data_bytes, tmp):
    try:
        zf = zipfile.ZipFile(io.BytesIO(data_bytes))
    except zipfile.BadZipFile:
        raise EEGImportError('This .zip file is damaged or not a zip archive.')
    members = [m for m in zf.infolist() if not m.is_dir()]
    if len(members) > 50 or sum(m.file_size for m in members) > 2 * 1024 ** 3:
        raise EEGImportError('The .zip file is too large or has too many files.')
    for m in members:
        name = os.path.basename(m.filename)  # never trust paths inside the archive
        if not name or name.startswith('.'):
            continue
        with zf.open(m) as src, open(os.path.join(tmp, name), 'wb') as dst:
            dst.write(src.read())
    files = os.listdir(tmp)
    for ext in _ZIP_PRIORITY:
        for name in files:
            if name.lower().endswith(ext):
                return os.path.join(tmp, name), ext
    raise EEGImportError('No EEG recording found in the .zip (looked for .vhdr, .set, .edf, .bdf, .gdf, .cnt, .fif).')


def _read_table(ext, data_bytes):
    """CSV/TSV/TXT/JSON/NPY. Returns (data (T, C), labels or None, fs from a time column or None)."""
    if ext == '.npy':
        arr = np.load(io.BytesIO(data_bytes), allow_pickle=False)
        return _array_2d(arr), None, None
    if ext == '.json':
        content = json.loads(data_bytes.decode('utf-8'))
        if isinstance(content, dict):
            if 'channels' in content and 'data' in content:
                return _array_2d(np.array(content['data'], dtype=float)), list(content['channels']), content.get('fs')
            content = content.get('data', content)
        return _array_2d(np.array(content, dtype=float)), None, None

    text = data_bytes.decode('utf-8', errors='replace')
    first = text.split('\n', 1)[0]
    sep = '\t' if '\t' in first else ';' if first.count(';') > first.count(',') else ',' if ',' in first else r'\s+'
    df = pd.read_csv(io.StringIO(text), sep=sep, engine='python' if sep == r'\s+' else 'c')
    fs = None
    time_cols = [c for c in df.columns if _TIME_COLUMN.fullmatch(str(c).strip().lower())]
    if time_cols:
        fs = _fs_from_times(pd.to_numeric(df[time_cols[0]], errors='coerce').to_numpy(dtype=float))
        df = df.drop(columns=time_cols)
    labels = [str(c) for c in df.columns]
    has_names = sum(standard_channel(l) is not None for l in labels) >= 8
    numeric = df.apply(pd.to_numeric, errors='coerce')
    if not has_names:
        numeric = numeric.dropna(axis=1, how='all')
        # An unnamed leading time or row-number column is not an electrode
        if numeric.shape[1] > len(MODEL_CHANNELS) and len(numeric) > 10:
            steps = np.diff(numeric.iloc[:, 0].to_numpy(dtype=float))
            if np.all(steps > 0) and steps.std() < 0.5 * steps.mean():
                fs = fs or _fs_from_times(numeric.iloc[:, 0].to_numpy(dtype=float))
                numeric = numeric.iloc[:, 1:]
        return numeric.to_numpy(dtype=float), None, fs
    return numeric.to_numpy(dtype=float), labels, fs


def _fs_from_times(t):
    """Sampling rate from a time column in seconds, milliseconds or microseconds, or None."""
    steps = np.diff(t[np.isfinite(t)])
    if not len(steps):
        return None
    dt = float(np.median(steps))
    if dt <= 0 or dt == 1:  # 0, 1, 2, ... is a row number, not a time
        return None
    if abs(steps.mean() - dt) < 0.1 * dt:
        dt = float(steps.mean())  # rounded times: the average step is the exact one
    for per_second in (1, 1e3, 1e6):
        fs = per_second / dt
        if 20 <= fs <= 20000:
            return float(round(fs)) if abs(fs - round(fs)) < 0.005 * fs else fs
    return None


def _array_2d(arr):
    arr = np.asarray(arr, dtype=float)
    if arr.ndim == 3:
        arr = arr[0]
    if arr.ndim != 2:
        raise EEGImportError(f'Expected a 2-D array (samples x channels), got shape {arr.shape}.')
    if arr.shape[0] < arr.shape[1]:
        arr = arr.T  # channels x samples -> samples x channels
    return arr


# ---------------------------------------------------------------------------
# Public entry point
# ---------------------------------------------------------------------------

def convert_recording(filename, data_bytes, fs_hint=None):
    """Return (signal (T, 16) float32 at 200 Hz in model channel order, info dict)."""
    ext = os.path.splitext((filename or '').lower())[1]
    if ext not in SUPPORTED_EXTENSIONS:
        raise EEGImportError('Unsupported file type. Upload an EDF/EDF+ export from your EEG system '
                             '(or BDF, BrainVision .zip, EEGLAB .set, CNT, GDF, FIF, CSV, TXT, JSON, NPY).')
    info = {'source_format': FORMAT_NAMES.get(ext, ext), 'source_extension': ext, 'steps': [], 'warnings': []}

    if ext in CLINICAL_EXTENSIONS:
        data, fs, labels, real_ext = _read_clinical(ext, data_bytes, filename)
        info['source_format'] = FORMAT_NAMES.get(real_ext, real_ext) + (' (in .zip)' if ext == '.zip' else '')
        info['units'] = 'µV'
        clinical = True
    else:
        data, labels, fs_from_time = _read_table(ext, data_bytes)
        fs = float(fs_hint or fs_from_time or TARGET_FS)
        info['units'] = 'as uploaded'
        clinical = False
        if fs_from_time and not fs_hint:
            info['steps'].append(f'Sampling rate {fs:g} Hz read from the file')
        elif not fs_hint:
            info['steps'].append(f'No sampling rate given: {fs:g} Hz assumed')

    if data.size == 0 or len(data) < 10:
        raise EEGImportError('The file contains no EEG samples.')
    if not 20 <= fs <= 20000:
        raise EEGImportError(f'The sampling rate {fs:g} Hz is not usable for EEG.')
    info['source_fs'] = round(fs, 3)
    info['source_channels'] = int(data.shape[1])
    info['duration_s'] = round(len(data) / fs, 2)

    # Pick and order the 16 model channels
    if labels is not None:
        index, original = match_channels(labels)
        if len(index) < len(MODEL_CHANNELS):
            raise _missing_channels_error(labels, index)
        data = data[:, [index[c] for c in MODEL_CHANNELS]]
        info['channel_map'] = [{'model': c, 'file': original[c]} for c in MODEL_CHANNELS]
        # Only real renames (old 10-20 names), not prefix/suffix clean-up
        renamed = [f'{original[c]} → {c}' for c in MODEL_CHANNELS if c.upper() not in original[c].upper()]
        info['steps'].append(f'Matched the 16 model electrodes out of {info["source_channels"]} channels in the file')
        if renamed:
            info['renamed'] = renamed
    else:
        if data.shape[1] < len(MODEL_CHANNELS):
            raise EEGImportError(f'The file has {data.shape[1]} columns; the model needs 16 EEG channels.')
        data = data[:, :len(MODEL_CHANNELS)]
        info['channel_map'] = [{'model': c, 'file': f'column {i + 1}'} for i, c in enumerate(MODEL_CHANNELS)]
        info['warnings'].append('No channel names found: the first 16 columns were assumed to be in the order '
                                + ', '.join(MODEL_CHANNELS) + '.')

    if not np.all(np.isfinite(data)):
        bad = int((~np.isfinite(data)).sum())
        data = pd.DataFrame(data).interpolate(limit_direction='both').fillna(0).to_numpy()
        info['warnings'].append(f'{bad} missing values were filled in by interpolation.')

    _check_signal(data, info)
    if not clinical and np.median(data.std(axis=0)) < 1e-3:  # real EEG is 10-50 µV, so these are volts
        data = data * 1e6
        info['steps'].append('Values were in volts: converted to microvolts (µV)')

    if clinical:
        info['steps'].append('Converted to microvolts (µV)')
        data = data - np.median(data, axis=0)
        data, filter_steps = _filter(data, fs)
        info['steps'].extend(filter_steps)
    elif _needs_filter(data, fs):
        data, filter_steps = _filter(data - np.median(data, axis=0), fs)
        info['steps'].append('This table was not filtered yet, so it was cleaned like a clinical recording')
        info['steps'].extend(filter_steps)

    if abs(fs - TARGET_FS) > 1e-6:
        data = _resample(data, fs)
        info['steps'].append(f'Resampled {fs:g} Hz → {TARGET_FS} Hz')
    info['steps'].append(f'Cut into 1-second clips of {TARGET_FS} samples × 16 channels')
    info['samples'] = int(len(data))
    info['target_fs'] = TARGET_FS
    info['clinical'] = clinical
    return np.ascontiguousarray(data, dtype=np.float32), info


def clip_quality(signal_200hz, clinical):
    """Indices of usable 1-second clips, and how many were rejected as artefacts.
    Only applied to clinical recordings, where amplitudes are known to be µV."""
    n = len(signal_200hz) // TARGET_FS
    if n == 0:
        return [0], 0
    if not clinical:
        return list(range(n)), 0
    clips = signal_200hz[: n * TARGET_FS].reshape(n, TARGET_FS, -1)
    ptp = clips.max(axis=1) - clips.min(axis=1)  # (n, 16)
    good = np.where((ptp.max(axis=1) < 500.0) & (ptp.min(axis=1) > 0.5))[0].tolist()
    if not good:
        return list(range(n)), 0  # everything looks noisy: use it all rather than nothing
    return good, n - len(good)

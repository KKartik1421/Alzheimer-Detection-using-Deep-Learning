"""
Apply the web app's EEG filters to the prepared APAVA training data (L200).

Why: APAVA_preprocessing.ipynb only resamples and cuts the raw recordings, so
the model used to learn from unfiltered signals (DC offsets, slow drift,
mains hum). The app's importer (eeg_import.py) band-passes every uploaded
recording at 0.5-45 Hz and notches 50/60 Hz. Training and the app therefore
saw different signals, and real recordings were pushed towards "AD".
This script makes the training data match the app.

How: dataset/L200/APAVA stores each 5-second APAVA epoch as 14 clips
(9 at 200 Hz, 4 at 100 Hz, 1 at 50 Hz, 50% overlap). For every epoch it
  1. rebuilds the continuous 5 s signal at 200 Hz from clips 0, 2, 4, 6, 8,
  2. filters it with eeg_import._filter (the exact filter the app uses),
  3. makes the 100 Hz and 50 Hz versions (scipy FFT resample, as the notebook),
  4. cuts the clips again in the same order.
X.dat is rewritten in place; y.dat (labels, subject ids, rates) is unchanged.
meta.json gets a "FILTER" entry, and the script refuses to run twice.

Usage:  .venv/Scripts/python.exe data_preprocessing/APAVA/filter_apava_l200.py
Then retrain with train_apava.bat.
"""
import json
import os
import sys

import numpy as np
from scipy.signal import resample

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, ROOT)
import eeg_import  # noqa: E402

DATA = os.path.join(ROOT, 'dataset', 'L200', 'APAVA')
SEG, STEP = 200, 100
PATTERN = [200] * 9 + [100] * 4 + [50]
FILTER_NOTE = '0.5-45 Hz band-pass + 50/60 Hz notch (eeg_import._filter), applied per 5 s epoch'


def cut(signal, fs):
    return [signal[s:s + SEG] for s in range(0, len(signal) - SEG + 1, STEP)]


def main():
    meta_path = os.path.join(DATA, 'meta.json')
    meta = json.load(open(meta_path))
    if meta.get('FILTER'):
        sys.exit(f'Already filtered ({meta["FILTER"]}). Nothing to do.')
    n = int(meta['N'])
    X = np.memmap(os.path.join(DATA, 'X.dat'), dtype=np.float32, mode='r+', shape=(n, SEG, 16))
    y = np.memmap(os.path.join(DATA, 'y.dat'), dtype=np.float32, mode='r', shape=(n, 3))
    if n % len(PATTERN) or any(list(y[k:k + 14, 2].astype(int)) != PATTERN for k in range(0, n, 14)):
        sys.exit('Unexpected clip layout; this script expects SEG_LEN=200, OVERLAP=100, rates 200/100/50.')

    for k in range(0, n, 14):
        epoch = np.concatenate([X[k + i] for i in (0, 2, 4, 6, 8)]).astype(np.float64)  # (1000, 16) at 200 Hz
        filtered, _ = eeg_import._filter(epoch, 200.0)
        clips = cut(filtered, 200)
        clips += cut(resample(filtered, 500, axis=0), 100)
        clips += cut(resample(filtered, 250, axis=0), 50)
        assert len(clips) == 14
        X[k:k + 14] = np.stack(clips).astype(np.float32)
    X.flush()
    del X

    meta['FILTER'] = FILTER_NOTE
    json.dump(meta, open(meta_path, 'w'), indent=2)
    print(f'Filtered {n // 14} epochs ({n} clips) in {DATA}')


if __name__ == '__main__':
    main()

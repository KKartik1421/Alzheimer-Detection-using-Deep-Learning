"""
Build two demo EDF+ files that look like a hospital EEG export, from APAVA
test subjects (never seen in training):

  sample_5_clinical_edf_alzheimers.edf   subject 17 (AD)
  sample_6_clinical_edf_healthy.edf      subject 18 (healthy control)

What makes them "clinical-looking":
  * EDF+ format at 256 Hz (APAVA's original rate)
  * Vendor-style labels with the old 10-20 names: "EEG Fp1-REF", "EEG T3-REF"...
  * Extra channels a real montage has: Fz, Cz, Pz (derived from neighbours)
    and an ECG channel (synthetic), which the importer must ignore
  * DC offsets and 50 Hz mains hum, which the importer must filter out

It also rebuilds the two clinical CSV samples from the
same filtered training data, so they match what the model learned from
(25 seconds each, the 25 clips the Studio averages for one result):

  sample_1_alzheimers_patient.csv   subject 1 (AD)
  sample_2_healthy_control.csv      subject 18 (healthy control; subject 2 is borderline for the model)

Run data_preprocessing/APAVA/filter_apava_l200.py first.

Usage:  .venv/Scripts/python.exe tools/build_clinical_edf_samples.py
"""
import json
import os

import numpy as np
import pyedflib
from scipy.signal import resample_poly

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'dataset', 'L200', 'APAVA')
OUT = os.path.join(ROOT, 'sample_custom_datasets')
MODEL_ORDER = ['C3', 'C4', 'F3', 'F4', 'F7', 'F8', 'Fp1', 'Fp2', 'O1', 'O2', 'P3', 'P4', 'T7', 'T8', 'P7', 'P8']
OLD_NAME = {'T7': 'T3', 'T8': 'T4', 'P7': 'T5', 'P8': 'T6'}
CLINICAL_ORDER = ['Fp1', 'Fp2', 'F7', 'F3', 'Fz', 'F4', 'F8', 'T7', 'C3', 'Cz', 'C4', 'T8',
                  'P7', 'P3', 'Pz', 'P4', 'P8', 'O1', 'O2']


def continuous_signal(subject_id):
    meta = json.load(open(os.path.join(DATA, 'meta.json')))
    n = meta['N']
    X = np.memmap(os.path.join(DATA, 'X.dat'), dtype=np.float32, mode='r', shape=(n, 200, 16))
    y = np.memmap(os.path.join(DATA, 'y.dat'), dtype=np.float32, mode='r', shape=(n, 3))
    idx = np.where((y[:, 1] == subject_id) & (y[:, 2] == 200))[0]
    # Each 5 s epoch at 200 Hz -> 9 windows with 50% overlap; windows 0,2,4,6,8 tile it exactly
    epochs = [idx[i:i + 9] for i in range(0, len(idx) - 8, 9)]
    parts = [np.concatenate([X[w] for w in ep[::2]]) for ep in epochs]
    return np.concatenate(parts).astype(np.float64), int(y[idx[0], 0])


def build(subject_id, filename):
    sig200, label = continuous_signal(subject_id)
    sig = resample_poly(sig200, 32, 25, axis=0)  # 200 Hz -> 256 Hz
    fs = 256
    ch = {name: sig[:, i] for i, name in enumerate(MODEL_ORDER)}
    ch['Fz'] = (ch['F3'] + ch['F4']) / 2
    ch['Cz'] = (ch['C3'] + ch['C4']) / 2
    ch['Pz'] = (ch['P3'] + ch['P4']) / 2
    t = np.arange(len(sig)) / fs
    rng = np.random.default_rng(subject_id)
    hum = 6.0 * np.sin(2 * np.pi * 50 * t)

    signals, headers = [], []
    for name in CLINICAL_ORDER:
        x = ch[name] + hum + rng.uniform(-40, 40)  # mains hum + electrode DC offset
        signals.append(x)
        headers.append({'label': f'EEG {OLD_NAME.get(name, name)}-REF', 'dimension': 'uV', 'sample_frequency': fs,
                        'physical_min': -3200.0, 'physical_max': 3200.0, 'digital_min': -32768, 'digital_max': 32767,
                        'transducer': 'AgAgCl electrode', 'prefilter': 'HP:0.1Hz LP:70Hz'})
    ecg = 400 * np.exp(-((t % 0.85) - 0.1) ** 2 / 0.0004)  # ~70 bpm R-peaks
    signals.append(ecg)
    headers.append({'label': 'ECG EKG', 'dimension': 'uV', 'sample_frequency': fs,
                    'physical_min': -3200.0, 'physical_max': 3200.0, 'digital_min': -32768, 'digital_max': 32767,
                    'transducer': 'ECG electrode', 'prefilter': ''})

    path = os.path.join(OUT, filename)
    w = pyedflib.EdfWriter(path, len(signals), file_type=pyedflib.FILETYPE_EDFPLUS)
    try:
        w.setSignalHeaders(headers)
        w.setPatientName('Anonymous')
        w.setPatientCode('DEMO')
        w.setEquipment('Demo_export')
        w.setTechnician('')
        w.writeSamples([np.clip(s, -3199, 3199) for s in signals])
    finally:
        w.close()
    print(f'{filename}: subject {subject_id} ({"AD" if label else "HC"}), {len(sig) / fs:.0f} s, '
          f'{len(signals)} channels, {os.path.getsize(path) / 1e6:.1f} MB')


def build_csv(subject_id, filename):
    """The subject's first 25 seconds (25 clips), with the column layout the Studio expects."""
    sig200, label = continuous_signal(subject_id)
    clip = sig200[:25 * 200]
    path = os.path.join(OUT, filename)
    with open(path, 'w', newline='') as f:
        f.write('timestamp_sec,' + ','.join(MODEL_ORDER) + '\n')
        for i, row in enumerate(clip):
            f.write(f'{i / 200:g},' + ','.join(f'{v:.6g}' for v in row) + '\n')
    print(f'{filename}: subject {subject_id} ({"AD" if label else "HC"}), {len(clip) // 200} s')


if __name__ == '__main__':
    build_csv(1, 'sample_1_alzheimers_patient.csv')
    build_csv(18, 'sample_2_healthy_control.csv')
    build(17, 'sample_5_clinical_edf_alzheimers.edf')
    build(18, 'sample_6_clinical_edf_healthy.edf')

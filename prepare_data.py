"""Rebuild the APAVA training data file (X.dat) from its parts.

GitHub refuses files larger than 100 MB, and X.dat is 118.8 MB, so the repository stores it as
dataset/L200/APAVA/X.dat.part1, .part2 and .part3. This script joins them back into X.dat.
You normally never need to run it yourself: app.py and run.py call it automatically on start.

    python prepare_data.py
"""
import glob
import json
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
APAVA_DIR = os.path.join(ROOT, 'dataset', 'L200', 'APAVA')


def expected_size():
    """Size X.dat must have: N clips x T samples x C channels x 4 bytes (float32)."""
    with open(os.path.join(APAVA_DIR, 'meta.json'), encoding='utf-8') as fh:
        meta = json.load(fh)
    return meta['N'] * meta['T'] * meta['C'] * 4


def ensure_apava_data(verbose=True):
    """Join X.dat.part* into X.dat if X.dat is missing or incomplete. Returns True when X.dat is ready."""
    x_path = os.path.join(APAVA_DIR, 'X.dat')
    if not os.path.exists(os.path.join(APAVA_DIR, 'meta.json')):
        return False
    size = expected_size()
    if os.path.exists(x_path) and os.path.getsize(x_path) == size:
        return True
    parts = sorted(glob.glob(x_path + '.part*'), key=lambda p: int(p.rsplit('part', 1)[1]))
    if not parts:
        if verbose:
            print('[prepare_data] dataset/L200/APAVA/X.dat and its parts are missing.')
        return False
    if verbose:
        print(f'[prepare_data] Joining {len(parts)} parts into dataset/L200/APAVA/X.dat (one time only)...')
    tmp = x_path + '.tmp'
    with open(tmp, 'wb') as out:
        for p in parts:
            with open(p, 'rb') as fh:
                while True:
                    chunk = fh.read(8 * 1024 * 1024)
                    if not chunk:
                        break
                    out.write(chunk)
    if os.path.getsize(tmp) != size:
        os.remove(tmp)
        if verbose:
            print('[prepare_data] The parts are incomplete; download the repository again.')
        return False
    os.replace(tmp, x_path)
    if verbose:
        print('[prepare_data] X.dat is ready.')
    return True


if __name__ == '__main__':
    raise SystemExit(0 if ensure_apava_data() else 1)

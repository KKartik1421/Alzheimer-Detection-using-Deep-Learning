#!/usr/bin/env bash
# LEAD Version 2: one-step setup for macOS and Linux
set -e
cd "$(dirname "$0")"

echo "=============================================================="
echo "  LEAD-AI: Environment Setup & Dependency Installer"
echo "=============================================================="

PY=""
for candidate in python3.12 python3.11 python3.10 python3; do
  if "$candidate" -c 'import sys; sys.exit(not ((3,10) <= sys.version_info[:2] <= (3,12)))' >/dev/null 2>&1; then PY="$candidate"; break; fi
done
if [ -z "$PY" ]; then
  echo "[ERROR] Python 3.10-3.12 was not found. Install it from https://www.python.org/downloads/ and run ./install.sh again."
  exit 1
fi
echo "[Step 1/4] Using $($PY --version)"

echo "[Step 2/4] Creating the local virtual environment (.venv)..."
[ -x .venv/bin/python ] || "$PY" -m venv .venv

echo "[Step 3/4] Upgrading pip..."
.venv/bin/python -m pip install --upgrade pip --quiet

echo "[Step 4/4] Installing PyTorch and the project dependencies (a few minutes)..."
if [ "$(uname)" = "Linux" ]; then
  .venv/bin/python -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
else
  .venv/bin/python -m pip install torch torchvision
fi
.venv/bin/python -m pip install -r requirements.txt

.venv/bin/python -c "import torch, flask, mne, transformers; print('All critical libraries imported cleanly!')"
echo "=============================================================="
echo "  [SUCCESS] Setup finished. Start the app with: ./run_demo.sh"
echo "=============================================================="

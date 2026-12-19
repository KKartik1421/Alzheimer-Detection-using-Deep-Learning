#!/usr/bin/env bash
# LEAD Version 2: start the web app on macOS and Linux
cd "$(dirname "$0")"
if [ ! -x .venv/bin/python ]; then
  echo "[INFO] The environment is not set up yet; running ./install.sh first."
  bash ./install.sh || exit 1
fi
echo "Starting the LEAD-AI web app on http://localhost:5000 (press Ctrl+C to stop)"
( sleep 4; (command -v open >/dev/null && open http://localhost:5000) || (command -v xdg-open >/dev/null && xdg-open http://localhost:5000) ) >/dev/null 2>&1 &
.venv/bin/python app.py

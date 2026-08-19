#!/usr/bin/env bash
# One-command setup for the Wayfare backend (Mac/Linux).
#
# A committed venv/ folder isn't portable (it bakes in absolute paths and
# platform-specific binaries), so instead this script builds one for you,
# fresh, in a few seconds. Run it once, then use `source venv/bin/activate`
# for every future session.
set -euo pipefail
cd "$(dirname "$0")"

PYTHON_BIN="${PYTHON_BIN:-python3}"

if ! command -v "$PYTHON_BIN" >/dev/null 2>&1; then
  echo "Error: $PYTHON_BIN was not found. Install Python 3.10+ and try again." >&2
  exit 1
fi

echo "Using $($PYTHON_BIN --version)"

if [ ! -d "venv" ]; then
  echo "Creating virtual environment in ./venv ..."
  "$PYTHON_BIN" -m venv venv
else
  echo "./venv already exists, reusing it."
fi

echo "Installing dependencies..."
./venv/bin/pip install --upgrade pip >/dev/null
./venv/bin/pip install -r requirements.txt
./venv/bin/pip install -r requirements-dev.txt

echo ""
echo "Setup complete. Next steps:"
echo "  source venv/bin/activate"
echo "  uvicorn main:app --reload --port 8000"
echo ""
echo "Then open http://127.0.0.1:8000/docs to explore the API, or run"
echo "the frontend (cd ../frontend && npm install && npm run dev) to use the app."

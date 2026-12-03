#!/usr/bin/env bash
#
# start.sh — one-command launch for the YouTube Thumbnail Previewer.
#
# Installs deps, builds the React app, then runs the local server that serves
# the built app AND the /yt backend (real YouTube search via yt-dlp).
#
# Usage:
#   ./start.sh                 # build + run the server (default port 8733)
#   ./start.sh --port 9000      # run on a custom port
#   ./start.sh --skip-build     # skip the build step (use existing dist/)
#
set -euo pipefail

cd "$(dirname "$0")"

SKIP_BUILD=0
PORT="${PORT:-8733}"

# Parse flags
while [[ $# -gt 0 ]]; do
  case "$1" in
    --port)      PORT="$2"; shift 2 ;;
    --skip-build) SKIP_BUILD=1; shift ;;
    *) echo "Unknown flag: $1 (see ./start.sh --help)" >&2; exit 1 ;;
  esac
done

# 1. Install dependencies (fast no-op if already present)
echo "==> Installing dependencies..."
npm install

# 2. Build the React app (skippable)
if [[ "$SKIP_BUILD" == "1" ]]; then
  echo "==> Skipping build (using existing dist/)"
else
  echo "==> Building the app..."
  npm run build
fi

# 3. Run the local server (serves dist/ + /yt backend)
echo "==> Starting server on http://127.0.0.1:${PORT}"
echo "    app -> http://127.0.0.1:${PORT}/thumbnail/"
echo "    yt  -> http://127.0.0.1:${PORT}/yt?q=music&limit=40"
echo ""
echo "Tip: the /yt endpoint needs 'yt-dlp' installed. If it's missing, run:"
echo "  pip install yt-dlp   (or 'pipx install yt-dlp')"
echo ""
exec node server.js

#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if ! command -v npm >/dev/null 2>&1; then
  echo "npm is required. Install Node.js, then run this again."
  exit 1
fi

if [ ! -d node_modules ]; then
  npm install
fi

npm run build

PORT="${PORT:-4173}"
HOST="${HOST:-0.0.0.0}"

echo "Stockdesk live on:"
echo "  http://127.0.0.1:${PORT}"
hostname -I 2>/dev/null | tr ' ' '\n' | awk 'NF { print "  http://"$1":'"${PORT}"'" }'
echo "In Chrome, use Install app if you want a desktop icon."
echo "Data stays in this browser. Use Alerts → Save backup."

if command -v xdg-open >/dev/null 2>&1; then
  (sleep 1 && xdg-open "http://127.0.0.1:${PORT}") >/dev/null 2>&1 &
fi

exec npx --yes vite preview --host "$HOST" --port "$PORT" --strictPort

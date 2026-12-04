#!/usr/bin/env bash
# Levanta un servidor local y abre el juego (Mac/Linux)
cd "$(dirname "$0")"
PORT=8000
URL="http://localhost:$PORT/"
(sleep 1.5; (command -v xdg-open >/dev/null && xdg-open "$URL") || (command -v open >/dev/null && open "$URL")) &
if command -v python3 >/dev/null; then
  python3 -m http.server "$PORT"
elif command -v npx >/dev/null; then
  npx --yes serve -l "$PORT" .
else
  echo "Instala Python 3 o Node.js, o usa la extension Live Server de VS Code."
fi

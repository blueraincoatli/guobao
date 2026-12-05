#!/bin/sh
set -eu
cd "$(dirname "$0")"
export PORT="${PORT:-8787}"
echo "首页：http://127.0.0.1:$PORT/index.html"
echo "客厅：http://127.0.0.1:$PORT/room.html"
exec node server.cjs

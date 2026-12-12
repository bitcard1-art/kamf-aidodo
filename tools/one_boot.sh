#!/bin/sh
cd "$(dirname "$0")/.." || exit 1
PORT=${PORT:-8767}
python3 -m http.server "$PORT" >"$PWD/tools/.srv.log" 2>&1 &
SRV=$!
trap 'kill $SRV 2>/dev/null || true' EXIT
sleep 1
LD_LIBRARY_PATH=/workspace/tools/chlibs/root/usr/lib/x86_64-linux-gnu python3 tools/probe_boot.py

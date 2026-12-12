#!/bin/sh
# 로컬 서버 + 오류 추적 프로브를 같은 셸 안에서 돌린다.
cd "$(dirname "$0")/.." || exit 1
PORT=${PORT:-8766}
python3 -m http.server "$PORT" >"$PWD/tools/.srv.log" 2>&1 &
SRV=$!
trap 'kill $SRV 2>/dev/null || true' EXIT
sleep 1
BASE="http://127.0.0.1:$PORT" LD_LIBRARY_PATH=/workspace/tools/chlibs/root/usr/lib/x86_64-linux-gnu \
  python3 tools/probe_err.py

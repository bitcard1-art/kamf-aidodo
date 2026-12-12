#!/bin/sh
# 로컬 서버를 띄우고 같은 셸 안에서 검증을 돌린다(백그라운드 프로세스는 셸이 끝나면 사라진다).
set -e
cd "$(dirname "$0")/.."
PORT=${PORT:-8765}
python3 -m http.server "$PORT" >/tmp/kamf-srv.log 2>&1 &
SRV=$!
trap 'kill $SRV 2>/dev/null || true' EXIT
sleep 1
BASE="http://127.0.0.1:$PORT" TAG="${TAG:-local}" \
  LD_LIBRARY_PATH=/workspace/tools/chlibs/root/usr/lib/x86_64-linux-gnu \
  python3 tools/probe_region_autoswitch.py

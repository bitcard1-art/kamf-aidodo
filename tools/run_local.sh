#!/bin/sh
# 로컬 서버를 같은 셸 안에서 띄우고 주어진 검증 스크립트를 돌린다(백그라운드 프로세스는 셸 종료와 함께 정리).
#   sh tools/run_local.sh tools/probe_dong_autoswitch.py
set -e
cd "$(dirname "$0")/.."
PORT=${PORT:-8788}
python3 -m http.server "$PORT" >/tmp/kamf-srv.log 2>&1 &
SRV=$!
trap 'kill $SRV 2>/dev/null || true' EXIT
sleep 1.2
BASE="http://127.0.0.1:$PORT" LD_LIBRARY_PATH=/workspace/tools/chlibs/root/usr/lib/x86_64-linux-gnu python3 "$@"

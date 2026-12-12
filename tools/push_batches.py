#!/usr/bin/env python3
"""data/regions/*.json 을 배치 단위 커밋·푸시 (프록시 413 회피용).

사용: python3 tools/push_batches.py FROM TO
     FROM/TO 는 배치 인덱스(1부터). 앞 배치에서 코드 파일·매니페스트를 함께 넣는다.
"""
import json, os, subprocess, sys, time

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
batches = json.load(open('/workspace/tmp/batches.json'))


def run(args, timeout=260):
    t0 = time.time()
    p = subprocess.run(args, cwd=REPO, capture_output=True, text=True, timeout=timeout)
    return p.returncode, (p.stdout + p.stderr).strip()[-400:], round(time.time() - t0, 1)


def main():
    a = int(sys.argv[1]); b = int(sys.argv[2])
    for i in range(a, b + 1):
        files = batches[i - 1]
        code_msg = ''
        if i == 1:
            files = files + ['assets/app.js', 'assets/i18n.js', 'assets/iksan.js', 'assets/place.css',
                             'index.html', 'llms.txt', 'sw.js', 'data/regions/manifest.json',
                             'tools/check_nation.py']
            code_msg = ' + 코드·매니페스트'
        rc, out, sec = run(['git', 'add', '-A', '--'] + files)
        if rc:
            print('ADD FAIL', i, out); return 1
        msg = 'kamf: 전국 시·군·구 지도 데이터 %d/%d%s' % (i, len(batches), code_msg)
        rc, out, sec = run(['git', 'commit', '-q', '-m', msg])
        if rc:
            print('COMMIT FAIL', i, out); return 1
        ok = False
        for attempt in (1, 2):
            rc, out, sec = run(['git', 'push', 'origin', 'main'], timeout=260)
            if rc == 0:
                ok = True
                print('PUSH OK', i, sec, 's', msg, flush=True)
                break
            print('PUSH RETRY', i, attempt, out[-200:], flush=True)
            time.sleep(3)
        if not ok:
            print('PUSH FAIL', i)
            return 1
    print('DONE', a, b)


if __name__ == '__main__':
    sys.exit(main())

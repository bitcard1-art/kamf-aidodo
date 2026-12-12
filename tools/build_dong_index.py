#!/usr/bin/env python3
"""data/regions/*.json 의 동 사전(D)에서 읍·면·동 → 시·군·구 색인을 만든다.

    python3 tools/build_dong_index.py            # data/dong-index.json 생성
    python3 tools/build_dong_index.py --check    # 생성물이 최신인지만 확인(다르면 exit 1)

출력 형식(경량):
  { "v":1, "generated":"YYYY-MM-DD", "src":"...", "units":256, "count":3942,
    "r": { "41463": ["경기도","용인시 기흥구"] },
    "d": { "보라동": ["41463"], "중앙동": ["...","..."] } }

- d: 동명 → 그 동명이 나오는 시·군·구 코드(중복 없음, 정렬). 길이가 1이면 전국에서 유일.
- r: 시·군·구 코드 → [시·도, 시·군·구] 이름(화면 표시용, manifest 없이도 쓸 수 있게).
"""
import json
import os
import sys
import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REG = os.path.join(ROOT, 'data', 'regions')
OUT = os.path.join(ROOT, 'data', 'dong-index.json')


def build():
    manifest = json.load(open(os.path.join(REG, 'manifest.json'), encoding='utf-8'))
    rev = {}
    dong = {}
    for sido in manifest.get('sido', []):
        for sg in sido.get('sigungu', []):
            code = sg['code']
            rev[code] = [sido['name'], sg['name']]
            path = os.path.join(ROOT, sg['file'])
            if not os.path.exists(path):
                path = os.path.join(REG, os.path.basename(sg['file']))
            j = json.load(open(path, encoding='utf-8'))
            for name in j.get('D', []):
                name = (name or '').strip()
                if not name:
                    continue
                bucket = dong.setdefault(name, [])
                if code not in bucket:
                    bucket.append(code)
    for v in dong.values():
        v.sort()
    return {
        'v': 1,
        'generated': datetime.date.today().isoformat(),
        'src': 'data/regions/*.json 사전 D(행정동명)',
        'units': len(rev),
        'count': len(dong),
        'r': {k: rev[k] for k in sorted(rev)},
        'd': {k: dong[k] for k in sorted(dong)},
    }


def main():
    data = build()
    text = json.dumps(data, ensure_ascii=False, separators=(',', ':'), sort_keys=False)
    if '--check' in sys.argv:
        old = open(OUT, encoding='utf-8').read().strip() if os.path.exists(OUT) else ''
        # generated 날짜는 비교에서 뺀다
        a = json.loads(old) if old else {}
        b = dict(data); a.pop('generated', None); b.pop('generated', None)
        if a != b:
            print('out of date:', OUT)
            sys.exit(1)
        print('up to date:', OUT)
        return
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(text)
    print('wrote', OUT, len(text), 'bytes ·',
          data['count'], 'names ·', data['units'], 'districts ·',
          sum(1 for v in data['d'].values() if len(v) == 1), 'unique')


if __name__ == '__main__':
    main()

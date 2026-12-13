#!/usr/bin/env python3
"""해외 도시 확장(81→95개 도시, 394,772→430,449곳)에 맞춰 화면·문서 문구를 일괄 갱신한다.
북미(미국 8)·캐나다 3·멕시코 3 = 14개 도시 35,677곳 추가분(28차)."""
import os

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ['index.html', 'assets/app.js', 'assets/i18n.js', 'assets/owner-area.js', 'assets/iksan.js',
         'llms.txt', 'README.md']

REPL = [
    # 도시 수
    ('해외 81개 도시', '해외 95개 도시'),
    ('81개 도시', '95개 도시'),
    ('81 cities', '95 cities'),
    ('81 thành phố', '95 thành phố'),
    ('81都市', '95都市'),
    ('81 城市', '95 城市'),
    # 해외 매장 수
    ('394,772', '430,449'),
    ('394.772', '430.449'),
    ('394772', '430449'),
    # 합계
    ('3,148,550', '3,184,227'),
    ('3.148.550', '3.184.227'),
    # 만 단위 표기
    ('해외 39만', '해외 43만'),
    ('海外 39 萬', '海外 43 萬'),
    ('모두 315만', '모두 318만'),
    ('計315万', '計318万'),
    ('315만', '318만'),
    ('298 萬家', '318 萬家'),
    ('298万', '318万'),
    # 영문/베트남어 부제의 옛 값
    ('3.15 million', '3.18 million'),
    ('2.98 million', '3.18 million'),
    ('21 萬', '43 萬'),
]

total = 0
for rel in FILES:
    path = os.path.join(APP, rel)
    s = open(path, encoding='utf-8').read()
    orig = s
    for old, new in REPL:
        n = s.count(old)
        if n:
            s = s.replace(old, new)
            print('%-22s %-24s → %-24s %d' % (rel, old, new, n))
            total += n
    if s != orig:
        open(path, 'w', encoding='utf-8').write(s)
print('총 %d곳 치환' % total)

# 남은 옛 표기 점검(치환 후)
bad = ['81개 도시', '81 cities', '81 thành phố', '81都市', '81 城市', '394,772', '394.772',
       '3,148,550', '3.148.550', '315만', '計315万', '298만', '3.15 million', '2.98 million']
left = 0
for rel in FILES:
    s = open(os.path.join(APP, rel), encoding='utf-8').read()
    for b in bad:
        if b in s:
            left += 1
            print('남음:', rel, b)
print('남은 옛 표기 %d건' % left)

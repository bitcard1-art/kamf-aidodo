#!/usr/bin/env python3
"""해외 도시 확장(46→81개 도시, 228,080→394,772곳)에 맞춰 화면·문서 문구를 일괄 갱신한다."""
import os
import sys

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ['index.html', 'assets/app.js', 'assets/i18n.js', 'assets/owner-area.js', 'assets/iksan.js',
         'llms.txt', 'README.md']

REPL = [
    # 도시 수
    ('해외 46개 도시', '해외 81개 도시'),
    ('46개 도시', '81개 도시'),
    ('46 cities', '81 cities'),
    ('46 thành phố', '81 thành phố'),
    ('46都市', '81都市'),
    ('46 城市', '81 城市'),
    # 해외 매장 수
    ('228,080', '394,772'),
    ('228.080', '394.772'),
    ('228080', '394772'),
    # 합계
    ('2,981,858', '3,148,550'),
    ('2.981.858', '3.148.550'),
    # 만 단위 표기
    ('해외 23만', '해외 39만'),
    ('모두 298만', '모두 315만'),
    ('計297万', '計315万'),
    ('海外21万', '海外39万'),
    ('23万', '39万'),
    ('23 萬', '39 萬'),
    # 영문/베트남어 부제의 옛 값
    ('210,000', '394,772'),
    ('210.000', '394.772'),
    ('2.97 million', '3.15 million'),
    ('36 overseas cities', '81 overseas cities'),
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
import re
bad = ['46개 도시', '46 cities', '46 thành phố', '46都市', '46 城市', '228,080', '228.080',
       '2,981,858', '2.981.858', '298만', '297만', '210,000', '210.000', '2.97 million']
left = 0
for rel in FILES:
    s = open(os.path.join(APP, rel), encoding='utf-8').read()
    for b in bad:
        if b in s:
            left += 1
            print('남음:', rel, b)
print('남은 옛 표기 %d건' % left)

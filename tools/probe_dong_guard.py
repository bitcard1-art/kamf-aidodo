#!/usr/bin/env python3
"""오인 방지 확인 — 음식 낱말(우동)·시·군·구 이름(안동)·겹치는 동명(명동) 라이브 확인."""
import json
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'https://kamf.aidodo.kr')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'screenshots')

# (검색어, 기대 지역, 기대 행정동) — 기대 지역이 None 이면 '지역이 바뀌지 않아야 함'
CASES = [('우동', '52140', ''), ('안동 맛집', '47170', ''), ('명동 맛집', None, '')]

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1440, 'height': 900})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
    pg.goto(BASE + '/', wait_until='load')
    pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=180000)
    pg.wait_for_timeout(1500)
    out = []
    for q, code, dong in CASES:
        before = pg.evaluate("() => window.KAMF_IKSAN.region()")
        pg.fill('#dirSearch', q)
        pg.wait_for_timeout(200)
        pg.click('[data-daifind]')
        pg.wait_for_timeout(3500)
        st = pg.evaluate("""() => ({
          region: window.KAMF_IKSAN.region(),
          regionName: window.KAMF_IKSAN.regionName(),
          dong: (document.getElementById('ikDong') || {}).value || '',
          count: (document.getElementById('ikCount') || {}).textContent || '',
          cards: Array.from(document.querySelectorAll('#ikGrid .ik-card .ik-name-btn')).slice(0, 4).map(b => b.textContent.trim()),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        })""")
        st['q'] = q
        want = code or before
        st['expect_region'] = want + ('' if code else ' (unchanged)')
        st['ok'] = st['region'] == want and st['dong'] == dong
        out.append(st)
        print(json.dumps(st, ensure_ascii=False))
    pg.evaluate("() => { const el = document.getElementById('dfFind'); if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 90)); }")
    pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(OUT, 'live-1440-08-udon-guard.png'))
    print('errors', len(errs), errs[:3])
    print('all_ok', all(o['ok'] for o in out))
    b.close()

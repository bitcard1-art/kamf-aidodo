#!/usr/bin/env python3
"""동 색인(dong-index.json)을 못 받는 상황에서도 화면이 멈추지 않는지 확인.

- 요청을 끊고(route abort) "보라동 맛집" 을 검색
- 지역 전환이 안 되는 것은 정상(색인 없음), 무한 재검색·멈춤이 없어야 한다.
- 검색 횟수(요청 수)가 검색당 1회 수준인지, 콘솔 에러가 늘지 않는지 본다.
"""
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8788')

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1440, 'height': 900})
    errs, reqs = [], []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
    pg.route('**/data/dong-index.json*', lambda route: (reqs.append(1), route.abort()))
    pg.goto(BASE + '/', wait_until='load')
    pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=180000)
    pg.wait_for_timeout(2000)
    for i in range(3):
        pg.fill('#dirSearch', '보라동 맛집')
        pg.click('[data-daifind]')
        pg.wait_for_timeout(1200)
    st = pg.evaluate("""() => ({
      alive: !!(window.KAMF_IKSAN && window.KAMF_IKSAN.ready()),
      region: window.KAMF_IKSAN.region(),
      dong: (document.getElementById('ikDong') || {}).value || '',
      count: (document.getElementById('ikCount') || {}).textContent || '',
      note: (document.getElementById('dfAiNote') || {}).innerText || '',
    })""")
    st['dong_index_requests'] = len(reqs)
    st['console_errors'] = errs[:5]
    print(st)
    b.close()

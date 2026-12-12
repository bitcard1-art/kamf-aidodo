#!/usr/bin/env python3
"""Leaflet 페이지 오류 위치 확인용(로컬)."""
import json
import os
import time

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8765')
events = []

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
    pg = ctx.new_page()
    t0 = time.time()
    pg.on('pageerror', lambda e: events.append({'t': round(time.time() - t0, 2), 'kind': 'pageerror', 'msg': str(e), 'stack': (e.stack or '')[:1200]}))
    pg.on('console', lambda m: events.append({'t': round(time.time() - t0, 2), 'kind': m.type, 'msg': m.text[:200]}) if m.type == 'error' else None)
    pg.goto(BASE + '/', wait_until='load')
    pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=120000)
    events.append({'t': round(time.time() - t0, 2), 'kind': 'ready'})
    pg.wait_for_timeout(2500)
    for q in ('강남구 맛집', '해운대구 카페', '서울식당', '분당 치킨'):
        pg.fill('#dirSearch', q)
        pg.wait_for_timeout(300)
        pg.click('[data-daifind]')
        events.append({'t': round(time.time() - t0, 2), 'kind': 'search', 'msg': q})
        pg.wait_for_timeout(3200)
    b.close()

for e in events:
    print(json.dumps(e, ensure_ascii=False))

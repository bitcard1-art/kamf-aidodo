#!/usr/bin/env python3
"""보고용 증거 스크린샷 — 라이브 kamf.aidodo.kr."""
import os, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE_LIVE', 'https://kamf.aidodo.kr')
OUT = '/workspace/work/kamf-aidodo/screenshots'
os.makedirs(OUT, exist_ok=True)


def shot(pg, name):
    p = os.path.join(OUT, name)
    pg.screenshot(path=p, full_page=False)
    print('shot', p)


with sync_playwright() as p:
    b = p.chromium.launch()
    # 데스크톱
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
    pg = ctx.new_page()
    pg.goto(BASE + '/?region=11680', wait_until='load')
    pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=90000)
    pg.wait_for_timeout(2500)
    shot(pg, 'nation-1-1440-gangnam.png')
    pg.fill('#dirSearch', '치킨')
    pg.wait_for_timeout(2200)
    pg.evaluate("() => document.getElementById('dfFind').scrollIntoView({block:'start'})")
    pg.wait_for_timeout(600)
    shot(pg, 'nation-2-1440-search-chicken.png')
    pg.fill('#dirSearch', '서울식당')
    pg.wait_for_timeout(2200)
    shot(pg, 'nation-3-1440-search-seoul.png')
    pg.fill('#dirSearch', 'zzzz없는매장zzz')
    pg.wait_for_timeout(2200)
    shot(pg, 'nation-4-1440-empty.png')
    # 시·도 선택기만 크게
    el = pg.query_selector('#ikTools')
    if el:
        el.screenshot(path=os.path.join(OUT, 'nation-5-1440-selector.png'))
    ctx.close()
    # 모바일
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR')
    pg = ctx.new_page()
    pg.goto(BASE + '/', wait_until='load')
    pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=90000)
    pg.wait_for_timeout(2500)
    shot(pg, 'nation-6-390-default.png')
    pg.evaluate("() => document.getElementById('ikTools').scrollIntoView({block:'center'})")
    pg.wait_for_timeout(700)
    shot(pg, 'nation-7-390-selector.png')
    ctx.close()
    b.close()

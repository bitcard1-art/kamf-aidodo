#!/usr/bin/env python3
"""화면 캡처 — 로컬(또는 라이브)에서 데스크톱·모바일 첫 화면과 도시 결과."""
import os
import sys

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8788')
TAG = os.environ.get('TAG', 'local')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'screenshots', 'global-live')
os.makedirs(OUT, exist_ok=True)


def shot(pg, name):
    pg.screenshot(path=os.path.join(OUT, '%s-%s.png' % (TAG, name)))


with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    for w, h, tag in ((1440, 900, 'd'), (390, 844, 'm')):
        ctx = b.new_context(viewport={"width": w, "height": h}, locale="ko-KR")
        pg = ctx.new_page()
        pg.goto(BASE + "/", wait_until="domcontentloaded")
        pg.wait_for_function("()=>window.KAMF_IKSAN && KAMF_IKSAN.ready()", timeout=60000)
        pg.wait_for_timeout(2000)
        shot(pg, '%s-01-front' % tag)
        pg.evaluate("()=>document.getElementById('dfDb').scrollIntoView()")
        pg.wait_for_timeout(900)
        shot(pg, '%s-02-db' % tag)
        pg.evaluate("()=>window.scrollTo(0,0)")
        for key, q in (('osaka', '오사카 맛집'), ('bangkok', '방콕 마사지'), ('paris', '파리 카페'),
                       ('ny', '뉴욕 맛집'), ('gangnam', '강남구 카페')):
            pg.fill('#dirSearch', q)
            pg.press('#dirSearch', 'Enter')
            pg.wait_for_timeout(3400)
            shot(pg, '%s-03-%s' % (tag, key))
        ctx.close()
    b.close()
print('done')

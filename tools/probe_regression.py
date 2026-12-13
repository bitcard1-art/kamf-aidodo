#!/usr/bin/env python3
"""회귀 — 국내 지역(강남구·익산)·나트랑·칩·0건 안내가 그대로인지."""
import json
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8788')
CASES = ['강남구 카페', '익산 카페', '나트랑 스파', '나트랑 맛집', '도쿄 카페', '시부야 맛집',
         '신갈동 맛집', '보라동 맛집', '익산 서울식당', '제주시 약국']

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    pg = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR").new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE + "/", wait_until="domcontentloaded")
    pg.wait_for_function("()=>window.KAMF_IKSAN && KAMF_IKSAN.ready()", timeout=60000)
    pg.wait_for_timeout(1200)
    for q in CASES:
        pg.fill('#dirSearch', q)
        pg.press('#dirSearch', 'Enter')
        pg.wait_for_timeout(3000)
        print(q, '|', json.dumps(pg.evaluate(
            "()=>({r:KAMF_IKSAN.region(),c:(document.getElementById('ikCount')||{}).textContent,"
            "dong:(document.getElementById('ikDong')||{}).value,"
            "note:((document.getElementById('ikNote')||{}).textContent||'').slice(0,60),"
            "ov:document.documentElement.scrollWidth-document.documentElement.clientWidth})"), ensure_ascii=False))
    b.close()
print('ERR', len(errs), errs[:3])

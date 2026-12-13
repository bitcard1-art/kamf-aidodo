#!/usr/bin/env python3
"""다국어 검색 낱말 확인 — 영어 복수형·현지어 낱말이 업종 조건으로 걸리는지."""
import json
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8788')
CASES = [
    ('ko', '오사카 맛집'), ('ko', '방콕 마사지'), ('ko', '다낭 카페'), ('ko', '파리 카페'),
    ('en', 'Osaka restaurants'), ('en', 'Bangkok massage'), ('en', 'Paris cafes'),
    ('vi', 'Đà Nẵng cà phê'), ('ja', '大阪 カフェ'), ('zh', '台北 咖啡'),
    ('en', 'New York restaurants'), ('en', 'Singapore hotels'),
]

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    pg = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR").new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE + "/", wait_until="domcontentloaded")
    pg.wait_for_function("()=>window.KAMF_IKSAN && KAMF_IKSAN.ready()", timeout=60000)
    pg.wait_for_timeout(1000)
    for lang, q in CASES:
        pg.evaluate("l=>{const s=document.getElementById('plLangSel');s.value=l;"
                    "s.dispatchEvent(new Event('change',{bubbles:true}));}", lang)
        pg.wait_for_timeout(500)
        pg.fill('#dirSearch', q)
        pg.press('#dirSearch', 'Enter')
        pg.wait_for_timeout(2600)
        print(lang, '|', q, '|', json.dumps(pg.evaluate(
            "()=>({r:KAMF_IKSAN.region(),c:(document.getElementById('ikCount')||{}).textContent,"
            "note:(document.getElementById('ikNote')||{}).textContent})"), ensure_ascii=False))
    b.close()
print("ERR", len(errs), errs[:3])

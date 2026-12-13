#!/usr/bin/env python3
"""가로 넘침 원인 찾기 — 390px에서 뷰포트보다 넓은 요소 목록."""
import json
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8788')

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    for lang in ('ko', 'en', 'vi', 'ja', 'zh'):
        ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR")
        pg = ctx.new_page()
        pg.goto(BASE + "/", wait_until="domcontentloaded")
        pg.wait_for_function("() => window.KAMF_IKSAN && KAMF_IKSAN.ready()", timeout=60000)
        pg.evaluate("l=>{const s=document.getElementById('plLangSel');s.value=l;"
                    "s.dispatchEvent(new Event('change',{bubbles:true}));}", lang)
        pg.wait_for_timeout(1500)
        out = pg.evaluate("""()=>{
          const w = document.documentElement.clientWidth;
          const bad = [];
          document.querySelectorAll('body *').forEach(el=>{
            const r = el.getBoundingClientRect();
            if (r.width > w + 1 && r.right > w + 1 && el.offsetParent !== null) {
              bad.push({tag: el.tagName, cls: (el.className||'').toString().slice(0,60),
                        w: Math.round(r.width), right: Math.round(r.right),
                        txt: (el.textContent||'').trim().slice(0,50)});
            }
          });
          return {vw: w, scroll: document.documentElement.scrollWidth, bad: bad.slice(0,12)};
        }""")
        print(lang, json.dumps(out, ensure_ascii=False))
        ctx.close()
    b.close()

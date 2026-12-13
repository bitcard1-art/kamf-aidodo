#!/usr/bin/env python3
import json, os
from playwright.sync_api import sync_playwright
BASE = os.environ.get('BASE','http://127.0.0.1:8788')
with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    for lang in ('en','vi'):
        ctx = b.new_context(viewport={"width":390,"height":844}, locale="ko-KR")
        pg = ctx.new_page()
        pg.goto(BASE+"/", wait_until="domcontentloaded")
        pg.wait_for_function("()=>window.KAMF_IKSAN && KAMF_IKSAN.ready()", timeout=60000)
        pg.evaluate("l=>{const s=document.getElementById('plLangSel');s.value=l;s.dispatchEvent(new Event('change',{bubbles:true}));}", lang)
        pg.wait_for_timeout(1500)
        out = pg.evaluate("""()=>{
          const w = document.documentElement.clientWidth, bad=[];
          document.querySelectorAll('*').forEach(el=>{
            const r = el.getBoundingClientRect();
            if (r.right > w + 1) bad.push({tag:el.tagName, cls:(el.className||'').toString().slice(0,50),
              w:Math.round(r.width), left:Math.round(r.left), right:Math.round(r.right),
              txt:(el.textContent||'').trim().slice(0,40)});
          });
          return {scroll:document.documentElement.scrollWidth, bad:bad.slice(0,15)};
        }""")
        print(lang, json.dumps(out, ensure_ascii=False))
        ctx.close()
    b.close()


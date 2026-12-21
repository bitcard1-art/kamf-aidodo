#!/usr/bin/env python3
import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(headless=True); ctx=b.new_context(viewport={'width':390,'height':844}, locale='ko-KR', device_scale_factor=2); pg=ctx.new_page(); errs=[]
    pg.on('console', lambda m: errs.append(m.type+': '+m.text[:120]) if m.type=='error' else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: '+str(e)))
    pg.goto('https://kamf.aidodo.kr/', wait_until='domcontentloaded')
    pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=60000)
    pg.wait_for_timeout(4500)
    print(json.dumps(pg.evaluate("""()=>{const r=id=>{const e=document.getElementById(id); if(!e)return null; const b=e.getBoundingClientRect(); return {top:Math.round(b.top+scrollY),h:Math.round(b.height)};};
      const cv=id=>{const e=document.getElementById(id); return !!e && e.checkVisibility({checkVisibilityCSS:true});};
      return {region: KAMF_IKSAN.region(), url: location.pathname+location.search, map:r('dfMap'), title:document.getElementById('ikResultsTitle').innerText, count:document.getElementById('ikCount').innerText,
        dropdowns:[cv('ikSido'),cv('ikSigungu'),cv('ikNationFind'),cv('ikCat'),cv('ikDong')], overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
        undefinedText: document.getElementById('dirFront').textContent.includes('undefined')};}"""), ensure_ascii=False))
    pg.screenshot(path='/workspace/downloads/kamf-google-style-default-390.png')
    print('ERR', json.dumps(errs, ensure_ascii=False))
    ctx.close(); b.close()

#!/usr/bin/env python3
"""영어·베트남어·일본어·중국어 화면에서도 동 인식 문구가 깨지지 않는지 확인."""
import json
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'https://kamf.aidodo.kr')

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1440, 'height': 900})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
    pg.goto(BASE + '/', wait_until='load')
    pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=180000)
    pg.wait_for_timeout(1500)
    for lang in ('en', 'vi', 'ja', 'zh'):
        pg.evaluate("(l) => { try { localStorage.setItem('kamf.lang', l); } catch(e){} location.search = '?lang=' + l; }", lang)
        pg.wait_for_load_state('load')
        pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=180000)
        pg.wait_for_timeout(1200)
        pg.fill('#dirSearch', '보라동 맛집')
        pg.click('[data-daifind]')
        pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.region() === '41463'", timeout=180000)
        pg.wait_for_timeout(1500)
        st = pg.evaluate("""() => ({
          lang: (document.documentElement.lang || ''),
          region: window.KAMF_IKSAN.region(),
          dong: (document.getElementById('ikDong') || {}).value || '',
          note: (document.getElementById('dfAiNote') || {}).innerText || '',
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        })""")
        st['lang_req'] = lang
        print(json.dumps(st, ensure_ascii=False))
    print('errors', len(errs), errs[:4])
    b.close()

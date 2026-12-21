#!/usr/bin/env python3
import json, os
from playwright.sync_api import sync_playwright
BASE = os.environ.get('BASE', 'https://kamf.aidodo.kr')
KW = ['통합 DB', '통합DB', '외부 AI로 보내지 않고', '사장님 AI 연동', '도도 오피스', '무료로 시작하기', '실시간 조회']
KWJS = json.dumps(KW, ensure_ascii=False)
with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', device_scale_factor=2)
    pg = ctx.new_page(); errs = []
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text[:160]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.goto(BASE + '/?region=NT', wait_until='domcontentloaded')
    pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=60000)
    pg.wait_for_timeout(3000)
    pg.fill('#dirSearch', '카페'); pg.wait_for_timeout(220); pg.click('[data-daifind]')
    pg.wait_for_timeout(700)
    y1 = pg.evaluate("()=>Math.round(scrollY)")
    try:
        pg.wait_for_function("()=>document.querySelectorAll('#ikGpGrid .ik-card:not(.ik-skel)').length > 0", timeout=40000)
    except Exception as e:
        print('wait timeout', str(e)[:80])
    pg.wait_for_timeout(1200)
    out = pg.evaluate("""()=>{ const KW = """ + KWJS + """; return {
      y: Math.round(scrollY), ai: document.querySelector('#dfAiNote').innerText.replace(/\\n+/g,' '),
      headHidden: document.querySelector('.ik-results-head').hidden, ikCount: document.getElementById('ikCount').innerText,
      localCards: document.querySelectorAll('#ikGrid .ik-card').length,
      gpVisible: document.getElementById('ikGp').hidden === false,
      gpCount: document.getElementById('ikGpCount').innerText, gpCards: document.querySelectorAll('#ikGpGrid .ik-card:not(.ik-skel)').length,
      kw: KW.filter(k=>document.body.innerText.includes(k)),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    };}""")
    print('LIVE_CAFE 390 yAfterClick=', y1, json.dumps(out, ensure_ascii=False))
    print('LIVE_CAFE_ERR', json.dumps(errs, ensure_ascii=False))
    ctx.close(); b.close()

#!/usr/bin/env python3
"""지도 검색 자동 줌인·상호 라벨 검증 — 안토이 검색 후 지도 상태·라벨·클릭 팝업."""
import json, os
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'https://kamf.aidodo.kr')
OUT = os.environ.get('OUT', '/workspace/downloads')
SHOT = os.environ.get('SHOT', f'{OUT}/kamf-antoi-map-labels-390.png')
W = int(os.environ.get('W', '390'))
H = int(os.environ.get('H', '844'))

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    ctx = b.new_context(viewport={'width': W, 'height': H}, locale='ko-KR', device_scale_factor=2 if W == 390 else 1)
    pg = ctx.new_page()
    if os.environ.get('MOCK'):
        mock_body = open(os.environ.get('MOCKFILE', '/tmp/antoi.json')).read()
        pg.route('**/v1/kamf/places-search**', lambda route: route.fulfill(status=200, content_type='application/json', body=mock_body))
    errs = []
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text[:200]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.goto(BASE + '/?region=NT', wait_until='domcontentloaded')
    pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=60000)
    pg.wait_for_timeout(3500)
    s0 = pg.evaluate("()=>({map: window.KAMF_MAP_STATE && window.KAMF_MAP_STATE(), region: window.KAMF_IKSAN.region()})")
    print('BEFORE', json.dumps(s0, ensure_ascii=False))
    pg.fill('#dirSearch', os.environ.get('Q', '안토이'))
    pg.wait_for_timeout(250)
    pg.click('[data-daifind]')
    try:
        pg.wait_for_function("()=>document.querySelectorAll('#ikGpGrid .ik-card:not(.ik-skel)').length > 0", timeout=35000)
    except Exception as e:
        print('WAIT_ERR', str(e)[:120])
    pg.wait_for_timeout(1600)
    s1 = pg.evaluate("""()=>{
      const vis=el=>!!el && el.checkVisibility({checkVisibilityCSS:true});
      const mapEl=document.getElementById('dfMap');
      const mb=mapEl.getBoundingClientRect();
      const labels=Array.from(document.querySelectorAll('#dfMap .kamf-pin-label')).map(e=>{
        const r=e.getBoundingClientRect();
        return {text:e.innerText.replace(/\\s+/g,' ').trim(), x:Math.round(r.left), y:Math.round(r.top), w:Math.round(r.width), h:Math.round(r.height), inMap:r.left>=mb.left&&r.right<=mb.right&&r.top>=mb.top&&r.bottom<=mb.bottom, visible:!!(r.width&&r.height)&&vis(e)};
      });
      return {
        map: window.KAMF_MAP_STATE && window.KAMF_MAP_STATE(),
        mapRect: {x:Math.round(mb.left),y:Math.round(mb.top),w:Math.round(mb.width),h:Math.round(mb.height)},
        pins: document.querySelectorAll('#dfMap .gp-pinwrap').length + document.querySelectorAll('#dfMap .ik-hitpin').length,
        gpPins: document.querySelectorAll('#dfMap .gp-pinwrap').length,
        ikPins: document.querySelectorAll('#dfMap .ik-hitpin').length,
        labels,
        popup: !!document.querySelector('#dfMap .leaflet-popup'),
        ai: document.querySelector('#dfAiNote').innerText.replace(/\\n+/g,' '),
        gpCards: Array.from(document.querySelectorAll('#ikGpGrid .ik-card:not(.ik-skel)')).map(c=>c.innerText.replace(/\\s+/g,' ').slice(0,70)),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        scrollY: Math.round(scrollY)
      };
    }""")
    print('AFTER', json.dumps(s1, ensure_ascii=False))
    pg.evaluate("()=>window.scrollTo(0,0)")
    pg.wait_for_timeout(500)
    pg.screenshot(path=SHOT)
    # 라벨 클릭 → 팝업 열림 확인
    clicked = None
    try:
        lbl = pg.locator('#dfMap .kamf-pin-label').first
        lbl.click(timeout=5000)
        pg.wait_for_timeout(900)
        clicked = pg.evaluate("()=>({popup: !!document.querySelector('#dfMap .leaflet-popup'), popupText: (document.querySelector('#dfMap .leaflet-popup')||{innerText:''}).innerText.replace(/\\s+/g,' ').slice(0,140), targetCards: document.querySelectorAll('#ikGpGrid .ik-gp-card.is-target').length})")
        pg.screenshot(path=SHOT.replace('.png', '-popup.png'))
    except Exception as e:
        clicked = {'err': str(e)[:160]}
    print('CLICK', json.dumps(clicked, ensure_ascii=False))
    print('ERRS', json.dumps(errs, ensure_ascii=False))
    ctx.close(); b.close()

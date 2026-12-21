#!/usr/bin/env python3
"""KAMF quick-chip QA — 단체 가능 제거 · 지금 영업중 실제 필터 · 디폴트 현위치 · 상세 시트 4버튼.

usage: qa_chips.py [local|live] [shot_out_dir]
"""
import json, os, sys, threading
from http.server import HTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

MODE = sys.argv[1] if len(sys.argv) > 1 else 'local'
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PORT = int(os.environ.get('PORT', '8795'))
BASE = (f'http://127.0.0.1:{PORT}' if MODE == 'local' else 'https://kamf.aidodo.kr')
SHOTS = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'screenshots', 'qa-chips')
os.makedirs(SHOTS, exist_ok=True)

NT = {"latitude": 12.2388, "longitude": 109.1967}
DN = {"latitude": 16.0562, "longitude": 108.2219}   # Da Nang
SEOUL = {"latitude": 37.5665, "longitude": 126.9780}

def serve():
    class Q(SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=ROOT, **k)
        def log_message(self, *a):
            pass
    srv = HTTPServer(('127.0.0.1', PORT), Q)
    srv.request_queue_size = 64
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv

SNAP = r"""() => {
  const q = s => ((document.querySelector(s) || {}).textContent || '').trim();
  const chipBtns = [...document.querySelectorAll('.df-quickchips [data-dchip], .df-quickchips [data-dnear]')].map(b => ({
    k: b.dataset.dchip || (b.hasAttribute('data-dnear') ? '@near' : ''),
    t: b.textContent.trim(), hidden: b.hidden, display: getComputedStyle(b).display,
    on: b.classList.contains('is-on')
  }));
  const pills = [...document.querySelectorAll('#dfDetail .df-dt-pill')].map(p => p.textContent.trim());
  return {
    region: window.KAMF_IKSAN && KAMF_IKSAN.region ? KAMF_IKSAN.region() : null,
    hoursCount: window.KAMF_IKSAN && KAMF_IKSAN.hoursCount ? KAMF_IKSAN.hoursCount() : null,
    ikCount: q('#ikCount'), aiNote: q('#dfAiNote').slice(0, 160),
    chipBtns,
    groupChipCount: document.querySelectorAll('[data-dchip="group"]').length,
    groupTextInQuick: (document.querySelector('.df-quickchips') || {}).innerText ? document.querySelector('.df-quickchips').innerText.includes('단체 가능') : null,
    groupTextAnyChip: [...document.querySelectorAll('.df-chip')].some(b => b.textContent.includes('단체 가능')),
    trends: [...document.querySelectorAll('[data-dtrend]')].map(b => b.textContent.trim()),
    searchVal: (document.getElementById('dirSearch') || {}).value || '',
    cards: document.querySelectorAll('#ikGrid .ik-card').length,
    detailOpen: !!(document.getElementById('dfDetail') && !document.getElementById('dfDetail').hidden),
    detailName: q('#dfDetail .df-dt-name'),
    pills,
    mapState: window.KAMF_MAP_STATE ? window.KAMF_MAP_STATE() : null,
    regionCenter: (function(){ try { return KAMF_IKSAN.regionBounds ? KAMF_IKSAN.regionBounds() : null; } catch(e){ return null; } })()
  };
}"""

def wait_region(pg, code, timeout=90000):
    pg.wait_for_function(f"()=>window.KAMF_IKSAN && KAMF_IKSAN.region && KAMF_IKSAN.region()==={json.dumps(code)} && KAMF_IKSAN.count && KAMF_IKSAN.count()>0", timeout=timeout)
    pg.wait_for_timeout(2500)

def run_size(b, w, h, geo, label, shot_name=None):
    ctx = b.new_context(viewport={"width": w, "height": h}, locale="ko-KR", timezone_id="Asia/Ho_Chi_Minh",
                        geolocation=geo, permissions=["geolocation"])
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append({'type': m.type, 'text': m.text}) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append({'type': 'pageerror', 'text': str(e)}))
    pg.goto(BASE + '/?lang=ko', wait_until='domcontentloaded', timeout=90000)
    wait_region(pg, 'NT', 90000)
    out = {'label': label, 'size': f'{w}x{h}'}
    out['default'] = pg.evaluate(SNAP)
    if shot_name:
        pg.screenshot(path=os.path.join(SHOTS, shot_name))

    # 1) 지금 영업중 칩
    pg.click('[data-dchip="open"]')
    pg.wait_for_timeout(2500)
    out['open_on'] = pg.evaluate(SNAP)
    if shot_name:
        pg.screenshot(path=os.path.join(SHOTS, shot_name.replace('.png', '-open.png')))
    # verify every rendered card has hours & is open, via iksan API
    out['open_check'] = pg.evaluate("""() => {
      const names = [...document.querySelectorAll('#ikGrid .ik-card .ik-name')].map(n => n.textContent.trim());
      const st = window.KAMF_IKSAN && KAMF_IKSAN.stats ? KAMF_IKSAN.stats() : null;
      return { firstNames: names.slice(0, 5), n: names.length, match: KAMF_IKSAN.matchCount('', '', '', 'open'), all: KAMF_IKSAN.count() };
    }""")
    pg.click('[data-dchip="open"]')
    pg.wait_for_timeout(1500)
    out['open_off'] = pg.evaluate(SNAP)

    # 2) 맛집 / 카페
    for key in ['음식', '비알코올']:
        pg.click(f'[data-dchip="{key}"]')
        pg.wait_for_timeout(2200)
        out['chip_' + key] = pg.evaluate(SNAP)
        pg.click(f'[data-dchip="{key}"]')
        pg.wait_for_timeout(1000)

    # 3) 트렌드 칩 (야시장)
    if pg.locator('[data-dtrend]').count():
        el = pg.locator('[data-dtrend]').first
        el.click(); pg.wait_for_timeout(2500)
        out['trend'] = pg.evaluate(SNAP)
        el.click(); pg.wait_for_timeout(1000)

    # 4) 상세 시트 — 첫 매장 카드 이름 버튼
    pg.wait_for_selector('#ikGrid .ik-card .ik-name-btn', timeout=20000)
    pg.locator('#ikGrid .ik-card .ik-name-btn').first.click()
    pg.wait_for_timeout(2200)
    out['detail'] = pg.evaluate(SNAP)
    if shot_name:
        pg.screenshot(path=os.path.join(SHOTS, shot_name.replace('.png', '-detail.png')))
    if pg.locator('#dfDetail [data-dtclose]').count():
        pg.click('#dfDetail [data-dtclose]')
        pg.wait_for_timeout(1200)
    out['after_detail_close'] = pg.evaluate(SNAP)

    out['errors'] = errs[:10]
    ctx.close()
    return out

def run_kr(b):
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", timezone_id="Asia/Ho_Chi_Minh",
                        geolocation=SEOUL, permissions=["geolocation"])
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append({'type': m.type, 'text': m.text}) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append({'type': 'pageerror', 'text': str(e)}))
    pg.goto(BASE + '/?region=11140&lang=ko', wait_until='domcontentloaded', timeout=90000)
    wait_region(pg, '11140', 90000)
    out = {'label': 'kr-seoul', 'default': pg.evaluate(SNAP)}
    # open chip should be hidden and not clickable via visible UI
    for key in ['음식', '비알코올']:
        pg.click(f'[data-dchip="{key}"]'); pg.wait_for_timeout(2200)
        out['chip_' + key] = pg.evaluate(SNAP)
        pg.click(f'[data-dchip="{key}"]'); pg.wait_for_timeout(1000)
    out['errors'] = errs[:10]
    ctx.close()
    return out

def run_switch(b):
    """NT 에서 지금 영업중 켠 채로 서울로 지역을 바꾸면 칩이 숨고 조건이 풀려야 한다."""
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", timezone_id="Asia/Ho_Chi_Minh",
                        geolocation=NT, permissions=["geolocation"])
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + '/?lang=ko', wait_until='domcontentloaded', timeout=90000)
    wait_region(pg, 'NT', 90000)
    pg.click('[data-dchip="open"]'); pg.wait_for_timeout(2000)
    before = pg.evaluate(SNAP)
    pg.evaluate("() => window.KAMF_IKSAN.setRegion('11140')")
    wait_region(pg, '11140', 90000)
    pg.wait_for_timeout(1500)
    after = pg.evaluate(SNAP)
    ctx.close()
    return {'before': before, 'after': after, 'errors': errs[:5]}

if MODE == 'local':
    srv = serve()

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    res = {}
    res['390'] = run_size(b, 390, 844, NT, 'nt-390', 'kamf-no-group-chip-390.png')
    res['1440'] = run_size(b, 1440, 900, NT, 'nt-1440', 'kamf-no-group-chip-1440.png')
    res['kr'] = run_kr(b)
    res['switch'] = run_switch(b)
    # 내 주변 칩 — 나트랑 페이지에서 지오를 다낭으로 바꾼 뒤 [내 주변] → 다낭으로 이동하는지
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", timezone_id="Asia/Ho_Chi_Minh",
                        geolocation=NT, permissions=["geolocation"])
    pg = ctx.new_page()
    pg.goto(BASE + '/?region=NT&lang=ko', wait_until='domcontentloaded', timeout=90000)
    wait_region(pg, 'NT', 90000)
    ctx.set_geolocation(DN)
    pg.click('[data-dnear]'); pg.wait_for_timeout(5000)
    res['near'] = pg.evaluate(SNAP)
    ctx.close()
    b.close()

# 요약만 별도 파일로도 남긴다
with open(os.path.join(SHOTS, 'qa_chips_' + MODE + '.json'), 'w') as fh:
    json.dump(res, fh, ensure_ascii=False, indent=1)

print(json.dumps(res, ensure_ascii=False, indent=1))

#!/usr/bin/env python3
"""KAMF 빠른 칩 정리 QA — 지역 트렌드 줄 0건 · [내 주변][맛집][카페][호텔] 4칩 · 호텔=숙박 실필터 · 지금 영업중 0건.

usage: qa_3chips.py [local|live] [shot_out_dir]
"""
import json, os, sys, threading
from http.server import HTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

MODE = sys.argv[1] if len(sys.argv) > 1 else 'local'
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PORT = int(os.environ.get('PORT', '8796'))
BASE = (f'http://127.0.0.1:{PORT}' if MODE == 'local' else 'https://kamf.aidodo.kr')
SHOTS = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'screenshots', 'qa-3chips')
os.makedirs(SHOTS, exist_ok=True)

NT = {"latitude": 12.2388, "longitude": 109.1967}
DN = {"latitude": 16.0562, "longitude": 108.2219}
SEOUL = {"latitude": 37.5665, "longitude": 126.9780}
IKSAN = {"latitude": 35.96132, "longitude": 126.969085}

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
  const quick = document.querySelector('.df-quickchips');
  const chips = quick ? [...quick.children].map(b => {
    const r = b.getBoundingClientRect();
    return {
      k: b.dataset.dchip || (b.hasAttribute('data-dnear') ? '@near' : ''),
      t: b.textContent.trim(), hidden: b.hidden, display: getComputedStyle(b).display,
      on: b.classList.contains('is-on'),
      rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    };
  }) : [];
  const rows = quick ? [...quick.children].map(b => b.getBoundingClientRect()) : [];
  const rowTop = rows.length ? Math.min(...rows.map(r => r.top)) : 0;
  const rowH = rows.length ? Math.round(Math.max(...rows.map(r => r.bottom)) - rowTop) : 0;
  const cards = [...document.querySelectorAll('#ikGrid .ik-card')];
  const cats = cards.map(c => {
    const it = window.KAMF_IKSAN && KAMF_IKSAN.getItem ? KAMF_IKSAN.getItem(c.dataset.ikid) : null;
    return it ? { id: it.id, name: it.name, catL: it.catL, catM: it.catM, catS: it.catS } : null;
  }).filter(Boolean);
  const Ls = {}; const Ms = {};
  cats.forEach(x => { Ls[x.catL] = (Ls[x.catL] || 0) + 1; Ms[(x.catM || '·') + ' / ' + (x.catS || '·')] = (Ms[(x.catM || '·') + ' / ' + (x.catS || '·')] || 0) + 1; });
  return {
    region: window.KAMF_IKSAN && KAMF_IKSAN.region ? KAMF_IKSAN.region() : null,
    regionName: window.KAMF_IKSAN && KAMF_IKSAN.regionName ? KAMF_IKSAN.regionName() : null,
    total: window.KAMF_IKSAN && KAMF_IKSAN.count ? KAMF_IKSAN.count() : null,
    ikCount: q('#ikCount'), aiNote: q('#dfAiNote').slice(0, 170),
    quickchips: chips, chipRowHeightPx: rowH,
    quickOverflowPx: quick ? (quick.scrollWidth - quick.clientWidth) : null,
    trendEls: document.querySelectorAll('[data-dtrend], .df-trendwrap, #dfTrendWrap, #dfTrendChips, .df-trendchip').length,
    trendText: document.body.innerText.includes('지역 트렌드') || document.body.innerText.includes('Area trends'),
    openChipCount: document.querySelectorAll('[data-dchip="open"]').length,
    openChipText: [...document.querySelectorAll('.df-chip')].some(b => b.textContent.includes('영업중') || b.textContent.includes('Open now')),
    stats: window.KAMF_IKSAN && KAMF_IKSAN.stats ? KAMF_IKSAN.stats() : null,
    cardsShown: cards.length, cardCatL: Ls, cardCatMS: Ms, sample: cats.slice(0, 5),
    searchVal: (document.getElementById('dirSearch') || {}).value || ''
  };
}"""

MATCH = r"""() => {
  const mc = (c) => (window.KAMF_IKSAN && KAMF_IKSAN.matchCount) ? KAMF_IKSAN.matchCount('', '', '', c) : null;
  return { all: mc(''), food: mc('음식'), cafe: mc('비알코올'), hotel: mc('숙박'), hotelAlias: mc('호텔'), hotelEn: mc('hotel') };
}"""

def wait_region(pg, code, timeout=90000):
    pg.wait_for_function(f"()=>window.KAMF_IKSAN && KAMF_IKSAN.region && KAMF_IKSAN.region()==={json.dumps(code)} && KAMF_IKSAN.count && KAMF_IKSAN.count()>0", timeout=timeout)
    pg.wait_for_timeout(2500)

def run_size(b, w, h, geo, code, label, url_suffix='', shot_path=None, extra_shots=None):
    ctx = b.new_context(viewport={"width": w, "height": h}, locale="ko-KR", timezone_id="Asia/Ho_Chi_Minh",
                        geolocation=geo, permissions=["geolocation"])
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append({'type': m.type, 'text': m.text}) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append({'type': 'pageerror', 'text': str(e)}))
    pg.goto(BASE + '/?lang=ko' + url_suffix, wait_until='domcontentloaded', timeout=90000)
    wait_region(pg, code, 90000)
    out = {'label': label, 'size': f'{w}x{h}', 'url': BASE + '/?lang=ko' + url_suffix}
    out['default'] = pg.evaluate(SNAP)
    out['matches'] = pg.evaluate(MATCH)
    if shot_path:
        pg.screenshot(path=shot_path)

    for key, info in [('음식', 'food'), ('비알코올', 'cafe'), ('숙박', 'hotel')]:
        pg.click(f'[data-dchip="{key}"]')
        pg.wait_for_timeout(2300)
        out['chip_' + key] = pg.evaluate(SNAP)
        if extra_shots and key == '숙박':
            for nm, path in extra_shots.items():
                pg.screenshot(path=path)
        # verify rendered cards belong to the category
        pg.click(f'[data-dchip="{key}"]')
        pg.wait_for_timeout(1200)

    out['after_off'] = pg.evaluate(SNAP)
    out['errors'] = errs[:10]
    ctx.close()
    return out

def main():
    if MODE == 'local':
        serve()
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        res = {}
        res['390'] = run_size(b, 390, 844, NT, 'NT', 'nhatrang-390', '', os.path.join(SHOTS, 'kamf-3chips-hotel-390.png'),
                              {'hotel': os.path.join(SHOTS, 'kamf-3chips-hotel-390-active.png')})
        res['1440'] = run_size(b, 1440, 900, NT, 'NT', 'nhatrang-1440', '', os.path.join(SHOTS, 'kamf-3chips-hotel-1440.png'))
        res['seoul390'] = run_size(b, 390, 844, SEOUL, '11140', 'seoul-390', '&region=11140')
        res['iksan390'] = run_size(b, 390, 844, IKSAN, '52140', 'iksan-390', '&region=52140')
        b.close()

    with open(os.path.join(SHOTS, f'qa_3chips_{MODE}.json'), 'w', encoding='utf-8') as fh:
        json.dump(res, fh, ensure_ascii=False, indent=1)
    print(json.dumps(res, ensure_ascii=False, indent=1))

if __name__ == '__main__':
    main()

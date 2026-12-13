#!/usr/bin/env python3
"""로컬 검증 — (1) 다른 지역에서 실증 매장(서울식당) 핀·팝업 0건, (2) 전국·글로벌 DB 현황 섹션
(권역 카드 + 해외 95개 도시 칩), (3) 1440·390 콘솔 에러 0·가로 넘침 0.

사용: python3 tools/check_global_db.py [--shots 접두어]
"""
import json, os, sys, threading, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SHOTS = os.path.join(ROOT, 'screenshots')
PORT = int(os.environ.get('PORT', '8791'))
PREFIX = sys.argv[1] if len(sys.argv) > 1 else 'global'


class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    os.chdir(ROOT)
    httpd = ThreadingHTTPServer(('127.0.0.1', PORT), Q)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


OVERFLOW_JS = r"""
() => {
  const vw = window.innerWidth, off = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > vw + 1.5 || r.left < -1.5) {
      let clipped = false, p = el.parentElement;
      while (p) { const pc = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(pc.overflowX)) { clipped = true; break; } p = p.parentElement; }
      if (clipped) continue;
      off.push({ tag: el.tagName.toLowerCase(), id: el.id || '', cls: (typeof el.className === 'string' ? el.className : '').slice(0, 60), right: Math.round(r.right) });
    }
  }
  return { vw, docW: document.documentElement.scrollWidth, offenders: off.slice(0, 6) };
}
"""


def main():
    httpd = serve()
    from playwright.sync_api import sync_playwright
    rep = {'base': f'http://127.0.0.1:{PORT}', 'shots': []}
    with sync_playwright() as p:
        b = p.chromium.launch()

        def open_page(w, h, url):
            ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR')
            pg = ctx.new_page()
            errs = []
            pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:300]))
            pg.goto(url, wait_until='load')
            pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=90000)
            pg.wait_for_timeout(3200)
            return ctx, pg, errs

        def shot(pg, name):
            pg.screenshot(path=os.path.join(SHOTS, name))
            rep['shots'].append(name)

        def map_probe(pg):
            return pg.evaluate("""() => {
              const w = document.getElementById('dfMap');
              const pins = [...w.querySelectorAll('.leaflet-marker-icon')].map(e => e.getAttribute('title') || '');
              const seoulPin = [...w.querySelectorAll('.leaflet-marker-icon')].filter(e => (e.getAttribute('title')||'') === '서울식당');
              const popups = [...w.querySelectorAll('.leaflet-popup')].map(e => e.innerText.slice(0, 80));
              return {
                center: window.KAMF_MAP_STATE ? window.KAMF_MAP_STATE() : null,
                region: window.KAMF_IKSAN.region(),
                pilotHere: window.KAMF_IKSAN.pilotHere(),
                seoulPins: seoulPin.length,
                seoulPinDims: seoulPin.map(e => e.className),
                seoulTextInMap: w.innerText.indexOf('서울식당') >= 0,
                mapDown: !!(document.getElementById('dfMapFallback') && !document.getElementById('dfMapFallback').hidden),
                fbSeoul: [...document.querySelectorAll('#dfMapFbList .df-map-fb-item')].map(e => e.innerText.split(String.fromCharCode(10))[0]),
                fbSeoulCount: [...document.querySelectorAll('#dfMapFbList .df-map-fb-item')].filter(e => e.innerText.indexOf('서울식당') >= 0).length,
                popups: popups,
                tokens: pins.filter(Boolean).slice(0, 8)
              };
            }""")

        # ---------- 1) 1440 · ?region=41463 (용인시 기흥구) ----------
        ctx, pg, errs = open_page(1440, 900, f'http://127.0.0.1:{PORT}/?region=41463')
        rep['giheung_load'] = map_probe(pg)
        rep['giheung_overflow'] = pg.evaluate(OVERFLOW_JS)
        shot(pg, f'{PREFIX}-1440-1-giheung.png')

        # ---------- 2) 기흥구에서 '삼겹살' 검색 ----------
        pg.fill('#dirSearch', '삼겹살')
        pg.wait_for_timeout(1800)
        rep['giheung_search'] = pg.evaluate("""() => ({
          count: (document.getElementById('ikCount')||{}).textContent || '',
          cards: [...document.querySelectorAll('#ikGrid .ik-card .ik-name')].slice(0, 6).map(e => e.innerText.trim()),
          samgyeop: [...document.querySelectorAll('#ikGrid .ik-name')].some(e => e.innerText.indexOf('민씨가만든장가네삼겹살') >= 0),
          seoulCard: [...document.querySelectorAll('#ikGrid .ik-name, #dirGrid .df-card')].some(e => e.innerText.indexOf('서울식당') >= 0)
        })""")
        rep['giheung_search_map'] = map_probe(pg)
        pg.evaluate("() => { const el = document.getElementById('dfMapWrap'); if (el) el.scrollIntoView({block:'center'}); }")
        pg.wait_for_timeout(400)
        shot(pg, f'{PREFIX}-1440-2-giheung-samgyeopsal.png')

        # ---------- 3) 익산으로 돌아오면 실증 매장 핀이 다시 보인다 ----------
        pg.fill('#dirSearch', '')
        pg.wait_for_timeout(600)
        pg.evaluate("() => window.KAMF_IKSAN.setRegion('52140')")
        pg.wait_for_timeout(2600)
        rep['iksan_back'] = map_probe(pg)

        # 핀 팝업을 연 뒤 다른 지역으로 넘어가면 팝업·핀이 남지 않는다
        clicked = pg.evaluate("""() => {
          const el = [...document.querySelectorAll('#dfMap .leaflet-marker-icon')].find(e => (e.getAttribute('title')||'') === '서울식당');
          if (!el) return false;
          el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
          return true;
        }""")
        pg.wait_for_timeout(900)
        rep['iksan_popup'] = {**map_probe(pg), 'clicked': clicked}
        shot(pg, f'{PREFIX}-1440-3-iksan-popup.png')
        pg.evaluate("() => window.KAMF_IKSAN.setRegion('41463')")
        pg.wait_for_timeout(2800)
        rep['after_switch'] = map_probe(pg)
        shot(pg, f'{PREFIX}-1440-4-after-switch.png')

        # ---------- 4) 전국·글로벌 DB 현황 섹션 ----------
        rep['db_section'] = pg.evaluate("""() => {
          const chips = [...document.querySelectorAll('#dfDbCities [data-dbcity]')];
          const regs = [...document.querySelectorAll('#dfDbRegions .df-dbregion')];
          const groups = [...document.querySelectorAll('#dfDbCities .df-dbgroup')];
          const sum = (document.getElementById('dfDbSum')||{}).textContent || '';
          const cards = [...document.querySelectorAll('#dfDbStats .df-stat-n')].map(e => e.textContent.trim());
          const nums = chips.map(c => Number((c.querySelector('span')||{}).textContent.replace(/[^0-9]/g, '')) || 0);
          return {
            cityChips: chips.length,
            regions: regs.length,
            groups: groups.map(g => ({ h: g.querySelector('.df-dbgroup-h').innerText.replace(/\\n/g, ' '), n: g.querySelectorAll('[data-dbcity]').length })),
            regionCards: regs.map(r => r.innerText.replace(/\\n/g, ' | ')),
            stats: cards,
            sum: sum,
            chipSum: nums.reduce((a, n) => a + n, 0),
            hasTokyo: chips.some(c => c.innerText.indexOf('도쿄') >= 0),
            title: (document.querySelector('#dfDb h2')||{}).textContent || ''
          };
        }""")
        rep['db_overflow_1440'] = pg.evaluate(OVERFLOW_JS)
        pg.evaluate("() => document.getElementById('dfDb').scrollIntoView({block:'start'})")
        pg.wait_for_timeout(500)
        shot(pg, f'{PREFIX}-1440-5-db-section.png')

        # 도시 칩 클릭 → 그 도시 지도로 전환
        chip = pg.query_selector('#dfDbCities [data-dbcity="JP_TOKYO"]')
        if chip:
            chip.scroll_into_view_if_needed()
            chip.click()
            pg.wait_for_timeout(4200)
        rep['after_city_click'] = map_probe(pg)
        rep['after_city_click_ui'] = pg.evaluate("() => ({ url: location.search, title: (document.getElementById('ikResultsTitle')||{}).textContent||'' })")
        shot(pg, f'{PREFIX}-1440-6-tokyo.png')
        rep['errors_1440'] = errs[:8]
        ctx.close()

        # ---------- 5) 390 모바일 ----------
        ctx, pg, errs = open_page(390, 844, f'http://127.0.0.1:{PORT}/?region=41463')
        rep['m390_load'] = map_probe(pg)
        rep['m390_overflow_top'] = pg.evaluate(OVERFLOW_JS)
        shot(pg, f'{PREFIX}-390-1-giheung.png')
        pg.fill('#dirSearch', '삼겹살')
        pg.wait_for_timeout(1800)
        rep['m390_search'] = pg.evaluate("() => ({count:(document.getElementById('ikCount')||{}).textContent||'', samgyeop:[...document.querySelectorAll('#ikGrid .ik-name')].some(e=>e.innerText.indexOf('민씨가만든장가네삼겹살')>=0)})")
        rep['m390_search_map'] = map_probe(pg)
        pg.evaluate("() => document.getElementById('dfDb').scrollIntoView({block:'start'})")
        pg.wait_for_timeout(700)
        rep['m390_db'] = pg.evaluate("() => ({ chips: document.querySelectorAll('#dfDbCities [data-dbcity]').length, regions: document.querySelectorAll('#dfDbRegions .df-dbregion').length })")
        rep['m390_overflow_db'] = pg.evaluate(OVERFLOW_JS)
        shot(pg, f'{PREFIX}-390-2-db-section.png')
        rep['errors_390'] = errs[:8]
        ctx.close()
        b.close()
    httpd.shutdown()
    out = os.path.join(SHOTS, f'{PREFIX}-report.json')
    os.makedirs(SHOTS, exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(rep, f, ensure_ascii=False, indent=1)
    print(json.dumps(rep, ensure_ascii=False, indent=1))
    print('report:', out)


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""라이브(kamf.aidodo.kr) 검증 — 실증 매장(서울식당) 타 지역 차단 · 지역 전환 팝업 · 전국·글로벌 DB 현황 섹션.

사용: python3 tools/check_global_db_live.py
결과: screenshots/global-db-2026-12-13/ (png + verify-live.json)
"""
import json, os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SHOTS = os.path.join(ROOT, 'screenshots', 'global-db-2026-12-13')
BASE = 'https://kamf.aidodo.kr'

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
    from playwright.sync_api import sync_playwright
    os.makedirs(SHOTS, exist_ok=True)
    rep = {'base': BASE, 'shots': []}
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
        pg = ctx.new_page()
        errs = []
        pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:300]))

        def shot(name, full=False):
            pg.screenshot(path=os.path.join(SHOTS, name), full_page=full)
            rep['shots'].append(name)

        def probe():
            return pg.evaluate("""() => {
              const w = document.getElementById('dfMap');
              const seoul = [...w.querySelectorAll('.leaflet-marker-icon')].filter(e => (e.getAttribute('title')||'') === '서울식당');
              return {
                center: window.KAMF_MAP_STATE ? window.KAMF_MAP_STATE() : null,
                region: window.KAMF_IKSAN.region(),
                pilotHere: window.KAMF_IKSAN.pilotHere(),
                seoulPins: seoul.length,
                popups: [...w.querySelectorAll('.leaflet-popup')].map(e => e.innerText.slice(0, 60)),
                mapDown: !!(document.getElementById('dfMapFallback') && !document.getElementById('dfMapFallback').hidden),
                fbSeoul: [...document.querySelectorAll('#dfMapFbList .df-map-fb-item')].filter(e => e.innerText.indexOf('서울식당') >= 0).length
              };
            }""")

        # ---------- 1) ?region=41463 (용인시 기흥구) ----------
        pg.goto(BASE + '/?region=41463', wait_until='load')
        pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=90000)
        pg.wait_for_timeout(4000)
        rep['assets'] = pg.evaluate("""() => ({ app: [...document.querySelectorAll('script[src*="app.js"]')].map(s => s.getAttribute('src')), sw: null })""")
        rep['giheung_load'] = probe()
        rep['giheung_overflow'] = pg.evaluate(OVERFLOW_JS)
        rep['footer_ax'] = pg.evaluate("""() => ({
          krLeft: (document.body.innerText.match(/KR AX Cloud/g) || []).length,
          axCloud: (document.body.innerText.match(/AX Cloud/g) || []).length
        })""")
        shot('live-1440-01-first-screen.png')

        # ---------- 2) 기흥구에서 '삼겹살' 검색 ----------
        pg.fill('#dirSearch', '삼겹살')
        pg.wait_for_timeout(2000)
        rep['giheung_search'] = pg.evaluate("""() => ({
          count: (document.getElementById('ikCount')||{}).textContent || '',
          samgyeop: [...document.querySelectorAll('#ikGrid .ik-name')].some(e => e.innerText.indexOf('민씨가만든장가네삼겹살') >= 0),
          cards: [...document.querySelectorAll('#ikGrid .ik-name')].slice(0, 5).map(e => e.innerText.trim()),
          seoulCard: [...document.querySelectorAll('#ikGrid .ik-name, #dirGrid .df-card')].some(e => e.innerText.indexOf('서울식당') >= 0)
        })""")
        rep['giheung_search_map'] = probe()
        shot('live-1440-02-giheung-samgyeopsal.png')

        # ---------- 3) 익산 → 팝업 → 기흥 전환 ----------
        pg.fill('#dirSearch', '')
        pg.wait_for_timeout(800)
        pg.evaluate("() => window.KAMF_IKSAN.setRegion('52140')")
        pg.wait_for_timeout(3000)
        rep['iksan_back'] = probe()
        pg.evaluate("""() => {
          const el = [...document.querySelectorAll('#dfMap .leaflet-marker-icon')].find(e => (e.getAttribute('title')||'') === '서울식당');
          if (el) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        }""")
        pg.wait_for_timeout(1200)
        rep['iksan_popup_open'] = probe()
        shot('live-1440-03-iksan-popup.png')
        pg.evaluate("() => window.KAMF_IKSAN.setRegion('41463')")
        pg.wait_for_timeout(3200)
        rep['after_switch'] = probe()
        shot('live-1440-04-after-switch-giheung.png')

        # ---------- 4) 전국 · 글로벌 DB 현황 ----------
        rep['db_section'] = pg.evaluate("""() => {
          const chips = [...document.querySelectorAll('#dfDbCities [data-dbcity]')];
          const regs = [...document.querySelectorAll('#dfDbRegions .df-dbregion')];
          const sum = (document.getElementById('dfDbSum')||{}).textContent || '';
          const chipSum = chips.reduce((a, c) => a + (Number((c.querySelector('span')||{}).textContent.replace(/[^0-9]/g,'')) || 0), 0);
          return {
            title: (document.querySelector('#dfDb h2')||{}).textContent || '',
            cityChips: chips.length,
            regions: regs.length,
            regionCards: regs.map(r => r.innerText.replace(/\\n/g, ' | ')),
            groups: [...document.querySelectorAll('#dfDbCities .df-dbgroup')].map(g => g.querySelector('.df-dbgroup-h').innerText.replace(/\\n/g, ' ')),
            stats: [...document.querySelectorAll('#dfDbStats .df-stat-n')].map(e => e.textContent.trim()),
            sum: sum,
            chipSum: chipSum
          };
        }""")
        rep['db_overflow_1440'] = pg.evaluate(OVERFLOW_JS)
        pg.evaluate("() => document.getElementById('dfDb').scrollIntoView({block:'start'})")
        pg.wait_for_timeout(1200)
        pg.screenshot(path=os.path.join(SHOTS, 'live-1440-05-db-view.png'))
        rep['shots'].append('live-1440-05-db-view.png')
        pg.query_selector('#dfDb').screenshot(path=os.path.join(SHOTS, 'live-1440-06-db-section.png'))
        rep['shots'].append('live-1440-06-db-section.png')

        # 도시 칩 → 도쿄
        chip = pg.query_selector('#dfDbCities [data-dbcity="JP_TOKYO"]')
        if chip:
            chip.scroll_into_view_if_needed()
            chip.click()
            pg.wait_for_timeout(5000)
        rep['after_city_click'] = probe()
        rep['after_city_click_ui'] = pg.evaluate("() => ({ url: location.search, title: (document.getElementById('ikResultsTitle')||{}).textContent || '' })")
        shot('live-1440-07-tokyo.png')
        rep['errors_1440'] = [e for e in errs if 'ERR_' not in e][:8]
        rep['errors_1440_all'] = errs[:10]
        ctx.close()

        # ---------- 5) 390 ----------
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR')
        pg = ctx.new_page()
        errs3 = []
        pg.on('console', lambda m: errs3.append(m.text[:300]) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs3.append('PAGEERROR ' + str(e)[:300]))
        pg.goto(BASE + '/?region=41463', wait_until='load')
        pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=90000)
        pg.wait_for_timeout(4000)
        rep['m390_load'] = probe()
        rep['m390_overflow_top'] = pg.evaluate(OVERFLOW_JS)
        shot('live-390-01-first-screen.png')
        pg.fill('#dirSearch', '삼겹살')
        pg.wait_for_timeout(2000)
        rep['m390_search'] = pg.evaluate("() => ({ count: (document.getElementById('ikCount')||{}).textContent || '', samgyeop: [...document.querySelectorAll('#ikGrid .ik-name')].some(e => e.innerText.indexOf('민씨가만든장가네삼겹살') >= 0) })")
        rep['m390_search_map'] = probe()
        pg.evaluate("() => document.getElementById('dfDb').scrollIntoView({block:'start'})")
        pg.wait_for_timeout(1500)
        rep['m390_db'] = pg.evaluate("() => ({ chips: document.querySelectorAll('#dfDbCities [data-dbcity]').length, regions: document.querySelectorAll('#dfDbRegions .df-dbregion').length })")
        rep['m390_overflow_db'] = pg.evaluate(OVERFLOW_JS)
        shot('live-390-02-db-section.png')
        rep['errors_390'] = [e for e in errs3 if 'ERR_' not in e][:8]
        ctx.close()
        b.close()

    out = os.path.join(SHOTS, 'verify-live.json')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(rep, f, ensure_ascii=False, indent=1)
    print(json.dumps(rep, ensure_ascii=False, indent=1))
    print('report:', out)


if __name__ == '__main__':
    main()

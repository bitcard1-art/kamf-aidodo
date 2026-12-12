#!/usr/bin/env python3
"""kamf-aidodo 로컬 검증 — 지역 전환(익산시 ↔ 용인시 기흥구) 전 기능 + 라이브.

로컬 http.server를 스레드로 띄우고 Playwright(Chromium)로 1440×900 / 390×844 검증.
사용: python3 tools/check_giheung.py [prefix]
"""
import json, os, sys, threading, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SHOTS = os.path.join(ROOT, 'screenshots')
PORT = int(os.environ.get('PORT', '8771'))
PREFIX = int(sys.argv[1]) if len(sys.argv) > 1 else 274
os.makedirs(SHOTS, exist_ok=True)

OVERFLOW_JS = r"""
() => {
  const vw = window.innerWidth;
  const offenders = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > vw + 1.5 || r.left < -1.5) {
      let clipped = false, p = el.parentElement;
      while (p) {
        const pc = getComputedStyle(p);
        if (/(auto|scroll|hidden)/.test(pc.overflowX)) { clipped = true; break; }
        p = p.parentElement;
      }
      if (clipped) continue;
      offenders.push({ tag: el.tagName.toLowerCase(), id: el.id || '', cls: (typeof el.className === 'string' ? el.className : '').slice(0, 60), left: Math.round(r.left), right: Math.round(r.right) });
    }
  }
  return { vw, docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, offenders: offenders.slice(0, 8) };
}
"""


def serve():
    os.chdir(ROOT)

    class Q(SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    httpd = ThreadingHTTPServer(('127.0.0.1', PORT), Q)
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd


def main():
    fromurllib = None
    httpd = serve()
    time.sleep(0.4)
    from playwright.sync_api import sync_playwright

    rep = {'prefix': PREFIX, 'base': f'http://127.0.0.1:{PORT}', 'viewport': {}, 'shots': []}

    def shot(pg, name):
        p = os.path.join(SHOTS, name)
        pg.screenshot(path=p, full_page=False)
        rep['shots'].append(os.path.basename(p))
        return p

    def newpage(browser, w, h):
        ctx = browser.new_context(viewport={'width': w, 'height': h}, locale='ko-KR')
        pg = ctx.new_page()
        errs = []
        pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:300]))
        return ctx, pg, errs

    with sync_playwright() as p:
        b = p.chromium.launch()

        # ---------- 1440×900 ----------
        ctx, pg, errs = newpage(b, 1440, 900)
        r = {'console_errors': errs}
        pg.goto(f'http://127.0.0.1:{PORT}/', wait_until='load')
        pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=60000)
        pg.wait_for_timeout(2500)
        r['initial_region'] = pg.evaluate("() => window.KAMF_IKSAN.region()")
        r['iksan_count'] = pg.evaluate("() => window.KAMF_IKSAN.count()")
        r['region_buttons'] = pg.evaluate("() => [...document.querySelectorAll('[data-ikregion]')].map(b => b.innerText.replace(/\\n/g,' '))")
        r['total_text_iksan'] = pg.evaluate("() => (document.querySelector('.ik-total')||{}).textContent||''")
        r['section_title'] = pg.evaluate("() => (document.getElementById('ikResultsTitle')||{}).textContent||''")
        r['markers_iksan'] = pg.evaluate("() => document.querySelectorAll('.leaflet-marker-icon.ik-pinwrap').length")
        r['clusters_iksan'] = pg.evaluate("() => document.querySelectorAll('.marker-cluster').length")
        r['cards_iksan'] = pg.evaluate("() => document.querySelectorAll('#ikGrid .ik-card').length")
        r['dbsum'] = pg.evaluate("() => (document.querySelector('.ik-dbsum')||{}).textContent||''")
        rep['viewport']['1440'] = r
        shot(pg, f'{PREFIX}-desktop-1440-region-iksan-ko.png')

        # 지역 전환 → 용인시 기흥구
        pg.click('[data-ikregion="giheung"]')
        pg.wait_for_function("() => window.KAMF_IKSAN.region() === 'giheung' && window.KAMF_IKSAN.count() === 18498", timeout=60000)
        pg.wait_for_timeout(3000)
        r['region_after_switch'] = pg.evaluate("() => window.KAMF_IKSAN.region()")
        r['giheung_count'] = pg.evaluate("() => window.KAMF_IKSAN.count()")
        r['pressed'] = pg.evaluate("() => [...document.querySelectorAll('[data-ikregion]')].map(b => b.dataset.ikregion + ':' + b.getAttribute('aria-pressed'))")
        r['total_text_giheung'] = pg.evaluate("() => (document.querySelector('.ik-total')||{}).textContent||''")
        r['section_title_giheung'] = pg.evaluate("() => (document.getElementById('ikResultsTitle')||{}).textContent||''")
        r['cards_giheung'] = pg.evaluate("() => document.querySelectorAll('#ikGrid .ik-card').length")
        r['markers_giheung'] = pg.evaluate("() => document.querySelectorAll('.leaflet-marker-icon.ik-pinwrap').length")
        r['clusters_giheung'] = pg.evaluate("() => document.querySelectorAll('.marker-cluster').length")
        r['count_text_giheung'] = pg.evaluate("() => (document.getElementById('ikCount')||{}).textContent||''")
        r['map_center'] = pg.evaluate("() => { const c=document.querySelector('#dfMap .leaflet-map-pane'); return c ? 'mounted' : null; }")
        r['first_card'] = pg.evaluate("() => { const c=document.querySelector('#ikGrid .ik-card'); return c ? c.innerText.replace(/\\n/g,' | ').slice(0,220) : ''; }")
        shot(pg, f'{PREFIX + 1}-desktop-1440-region-giheung-ko.png')
        r['overflow_giheung'] = pg.evaluate(OVERFLOW_JS)

        # 검색: 미용실
        pg.fill('#dirSearch', '미용실')
        pg.wait_for_timeout(1200)
        r['search_count_text'] = pg.evaluate("() => (document.getElementById('ikCount')||{}).textContent||''")
        r['search_cards'] = pg.evaluate("() => document.querySelectorAll('#ikGrid .ik-card').length")
        r['search_more_visible'] = pg.evaluate("() => { const m=document.getElementById('ikMore'); return !!m && !m.hidden; }")
        r['search_pins'] = pg.evaluate("() => document.querySelectorAll('.leaflet-marker-icon.ik-pinwrap').length")
        pg.evaluate("() => document.getElementById('ikGrid').scrollIntoView({block:'start'})")
        pg.wait_for_timeout(600)
        shot(pg, f'{PREFIX + 2}-desktop-1440-giheung-search-ko.png')
        # 20건 더 보기
        if r['search_more_visible']:
            pg.click('#ikMore')
            pg.wait_for_timeout(700)
            r['after_more_cards'] = pg.evaluate("() => document.querySelectorAll('#ikGrid .ik-card').length")
        # 상세 모달
        pg.click('#ikGrid .ik-card .ik-name-btn')
        pg.wait_for_timeout(700)
        r['modal_open'] = pg.evaluate("() => { const m=document.getElementById('ikModal'); return !!m && !m.hidden; }")
        r['modal_title'] = pg.evaluate("() => (document.getElementById('ikModalTitle')||{}).textContent||''")
        r['modal_body'] = pg.evaluate("() => (document.getElementById('ikModalBody')||{}).innerText.replace(/\\n/g,' | ').slice(0,260)")
        shot(pg, f'{PREFIX + 3}-desktop-1440-giheung-detail-ko.png')
        pg.click('#ikModal .modal-x')
        pg.wait_for_timeout(400)

        # 업종 필터(행정동) — 구갈동
        dong_opts = pg.evaluate("() => [...document.querySelectorAll('#ikDong option')].slice(0, 4).map(o => o.value)")
        r['dong_options'] = dong_opts
        r['cat_options'] = pg.evaluate("() => [...document.querySelectorAll('#ikCat option')].slice(0, 4).map(o => o.textContent)")
        if len(dong_opts) > 1:
            pg.select_option('#ikDong', value=dong_opts[1])
            pg.wait_for_timeout(900)
            r['dong_filter_count'] = pg.evaluate("() => (document.getElementById('ikCount')||{}).textContent||''")
            r['dong_filter_cards'] = pg.evaluate("() => document.querySelectorAll('#ikGrid .ik-card').length")
            shot(pg, f'{PREFIX + 4}-desktop-1440-giheung-dong-filter-ko.png')

        # 검색어 지우고 AI 스캔
        pg.fill('#dirSearch', '')
        pg.wait_for_timeout(900)
        before_scan_pins = pg.evaluate("() => document.querySelectorAll('.leaflet-marker-icon.ik-pinwrap').length")
        try:
            box = pg.locator('#dfMap').bounding_box()
            if box:
                pg.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
                pg.mouse.down()
                pg.mouse.move(box['x'] + box['width'] / 2 - 70, box['y'] + box['height'] / 2 - 40, steps=8)
                pg.mouse.up()
        except Exception as e:
            r.setdefault('notes', []).append('drag fail ' + str(e)[:120])
        pg.wait_for_timeout(900)
        r['scan_btn_ready'] = pg.evaluate("() => { const b=document.querySelector('[data-dscan]'); return !!b && b.getAttribute('aria-disabled') !== 'true'; }")
        pg.click('[data-dscan]')
        pg.wait_for_timeout(1200)
        r['scan_box'] = pg.evaluate("() => { const s=document.getElementById('ikScan'); return s && !s.hidden ? s.innerText.replace(/\\n/g,' | ').slice(0,300) : '(hidden)'; }")
        r['pins_after_scan'] = before_scan_pins
        shot(pg, f'{PREFIX + 5}-desktop-1440-giheung-aiscan-ko.png')

        # 익산으로 복귀
        pg.click('[data-ikregion="iksan"]')
        pg.wait_for_function("() => window.KAMF_IKSAN.region() === 'iksan' && window.KAMF_IKSAN.count() === 13869", timeout=30000)
        pg.wait_for_timeout(2200)
        r['back_iksan'] = pg.evaluate("() => ({ region: window.KAMF_IKSAN.region(), n: window.KAMF_IKSAN.count(), cards: document.querySelectorAll('#ikGrid .ik-card').length, title: (document.getElementById('ikResultsTitle')||{}).textContent, total: (document.querySelector('.ik-total')||{}).textContent })")
        shot(pg, f'{PREFIX + 6}-desktop-1440-region-back-iksan-ko.png')
        r['overflow_iksan'] = pg.evaluate(OVERFLOW_JS)
        r['console_errors_final'] = errs
        ctx.close()

        # ---------- 390×844 ----------
        ctx2, pg2, errs2 = newpage(b, 390, 844)
        m = {'console_errors': errs2}
        pg2.goto(f'http://127.0.0.1:{PORT}/', wait_until='load')
        pg2.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=60000)
        pg2.wait_for_timeout(2500)
        pg2.evaluate("() => document.getElementById('dfFind').scrollIntoView({block:'start'})")
        pg2.wait_for_timeout(500)
        m['region_buttons'] = pg2.evaluate("() => [...document.querySelectorAll('[data-ikregion]')].map(b => b.innerText.replace(/\\n/g,' ') + ' w=' + Math.round(b.getBoundingClientRect().width))")
        m['overflow_iksan'] = pg2.evaluate(OVERFLOW_JS)
        shot(pg2, f'{PREFIX + 10}-mobile-390-region-iksan-ko.png')
        pg2.click('[data-ikregion="giheung"]')
        pg2.wait_for_function("() => window.KAMF_IKSAN.region() === 'giheung' && window.KAMF_IKSAN.count() === 18498", timeout=60000)
        pg2.wait_for_timeout(2500)
        m['giheung_cards'] = pg2.evaluate("() => document.querySelectorAll('#ikGrid .ik-card').length")
        m['giheung_title'] = pg2.evaluate("() => (document.getElementById('ikResultsTitle')||{}).textContent||''")
        m['overflow_giheung'] = pg2.evaluate(OVERFLOW_JS)
        shot(pg2, f'{PREFIX + 11}-mobile-390-region-giheung-ko.png')
        pg2.fill('#dirSearch', '치과')
        pg2.wait_for_timeout(1200)
        m['search_count'] = pg2.evaluate("() => (document.getElementById('ikCount')||{}).textContent||''")
        m['search_cards'] = pg2.evaluate("() => document.querySelectorAll('#ikGrid .ik-card').length")
        pg2.evaluate("() => document.getElementById('ikGrid').scrollIntoView({block:'start'})")
        pg2.wait_for_timeout(500)
        shot(pg2, f'{PREFIX + 12}-mobile-390-giheung-search-ko.png')
        m['overflow_search'] = pg2.evaluate(OVERFLOW_JS)
        ctx2.close()
        b.close()
        rep['viewport']['390'] = m

    httpd.shutdown()
    out = os.path.join(ROOT, 'tools', 'giheung_local.json')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(rep, f, ensure_ascii=False, indent=1)
    print(json.dumps(rep, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()

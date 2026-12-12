#!/usr/bin/env python3
"""라이브(kamf.aidodo.kr) 검증 — 지역 전환·검색·스캔·사장님 옆집 분석, 1440/390, 콘솔/넘침."""
import json, os, sys, time
from playwright.sync_api import sync_playwright

SHOTS = '/workspace/work/kamf-aidodo/screenshots'
BASE = 'https://kamf.aidodo.kr'
PREFIX = int(sys.argv[1]) if len(sys.argv) > 1 else 330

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
      off.push({ tag: el.tagName.toLowerCase(), id: el.id || '', cls: (typeof el.className === 'string' ? el.className : '').slice(0, 50), right: Math.round(r.right) });
    }
  }
  return { vw, docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, offenders: off.slice(0, 8) };
}
"""


def main():
    rep = {'base': BASE, 'shots': [], 'views': {}}
    with sync_playwright() as p:
        b = p.chromium.launch()

        def page(w, h, url):
            ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR')
            pg = ctx.new_page()
            errs = []
            pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:300]))
            pg.goto(url, wait_until='load')
            pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=90000)
            pg.wait_for_timeout(3000)
            return ctx, pg, errs

        def shot(pg, nm):
            pg.screenshot(path=os.path.join(SHOTS, nm))
            rep['shots'].append(nm)

        # ---------- 1440 지역 전환 ----------
        ctx, pg, errs = page(1440, 900, BASE + '/')
        r = {}
        r['version'] = pg.evaluate("() => [...document.querySelectorAll('script[src*=\"iksan.js\"]')].map(s => s.src)")
        r['buttons'] = pg.evaluate("() => [...document.querySelectorAll('[data-ikregion]')].map(b => b.innerText.replace(/\\n/g,' ') + ':' + b.getAttribute('aria-pressed'))")
        r['iksan_count'] = pg.evaluate("() => window.KAMF_IKSAN.count()")
        r['iksan_total'] = pg.evaluate("() => (document.querySelector('.ik-total')||{}).textContent")
        r['dbsum'] = pg.evaluate("() => (document.querySelector('.ik-dbsum')||{}).textContent")
        shot(pg, f'{PREFIX}-live-1440-region-iksan-ko.png')
        pg.click('[data-ikregion="giheung"]')
        pg.wait_for_function("() => window.KAMF_IKSAN.region() === 'giheung' && window.KAMF_IKSAN.count() === 18498", timeout=90000)
        pg.wait_for_timeout(2800)
        r['giheung'] = pg.evaluate("() => ({ n: window.KAMF_IKSAN.count(), title: (document.getElementById('ikResultsTitle')||{}).textContent, total: (document.querySelector('.ik-total')||{}).textContent, cards: document.querySelectorAll('#ikGrid .ik-card').length, clusters: document.querySelectorAll('.marker-cluster').length, pins: document.querySelectorAll('.leaflet-marker-icon.ik-pinwrap').length })")
        shot(pg, f'{PREFIX + 1}-live-1440-region-giheung-ko.png')
        pg.fill('#dirSearch', '미용실')
        pg.wait_for_timeout(1400)
        r['search'] = pg.evaluate("() => ({ count: (document.getElementById('ikCount')||{}).textContent, cards: document.querySelectorAll('#ikGrid .ik-card').length, pins: document.querySelectorAll('.leaflet-marker-icon.ik-pinwrap').length, more: !document.getElementById('ikMore').hidden })")
        pg.evaluate("() => document.getElementById('ikGrid').scrollIntoView({block:'start'})")
        pg.wait_for_timeout(500)
        shot(pg, f'{PREFIX + 2}-live-1440-giheung-search-ko.png')
        pg.fill('#dirSearch', '')
        pg.wait_for_timeout(700)
        try:
            box = pg.locator('#dfMap').bounding_box()
            pg.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
            pg.mouse.down()
            pg.mouse.move(box['x'] + box['width'] / 2 - 60, box['y'] + box['height'] / 2 - 40, steps=8)
            pg.mouse.up()
            pg.wait_for_timeout(800)
            pg.click('[data-dscan]')
            pg.wait_for_timeout(1200)
            r['scan'] = pg.evaluate("() => { const s=document.getElementById('ikScan'); return s && !s.hidden ? s.innerText.replace(/\\n/g,' | ').slice(0,220) : '(hidden)'; }")
            shot(pg, f'{PREFIX + 3}-live-1440-giheung-aiscan-ko.png')
        except Exception as e:
            r['scan'] = 'ERR ' + str(e)[:120]
        r['overflow'] = pg.evaluate(OVERFLOW_JS)
        r['errs'] = errs
        ctx.close()

        # ---------- 390 ----------
        ctx2, pg2, errs2 = page(390, 844, BASE + '/')
        m = {}
        m['buttons'] = pg2.evaluate("() => [...document.querySelectorAll('[data-ikregion]')].map(b => b.innerText.replace(/\\n/g,' ') + ' w=' + Math.round(b.getBoundingClientRect().width))")
        pg2.click('[data-ikregion="giheung"]')
        pg2.wait_for_function("() => window.KAMF_IKSAN.region() === 'giheung'", timeout=90000)
        pg2.wait_for_timeout(2600)
        m['giheung'] = pg2.evaluate("() => ({ n: window.KAMF_IKSAN.count(), cards: document.querySelectorAll('#ikGrid .ik-card').length, title: (document.getElementById('ikResultsTitle')||{}).textContent })")
        pg2.evaluate("() => document.getElementById('dfFind').scrollIntoView({block:'start'})")
        pg2.wait_for_timeout(400)
        shot(pg2, f'{PREFIX + 4}-live-390-region-giheung-ko.png')
        pg2.fill('#dirSearch', '치과')
        pg2.wait_for_timeout(1300)
        m['search'] = pg2.evaluate("() => ({ count: (document.getElementById('ikCount')||{}).textContent, cards: document.querySelectorAll('#ikGrid .ik-card').length })")
        m['overflow'] = pg2.evaluate(OVERFLOW_JS)
        m['errs'] = errs2
        ctx2.close()

        # ---------- 사장님 (라이브) ----------
        ctx3, pg3, errs3 = page(1440, 900, BASE + '/?mode=owner#owner')
        o = {}
        pg3.wait_for_selector('.ow-market', timeout=30000)
        o['market'] = pg3.evaluate("""() => {
          const c = document.querySelector('.ow-market'); if (!c) return null;
          return {
            title: c.querySelector('h3').innerText,
            lines: [...c.querySelectorAll('.ow-mkt-line')].map(e => e.innerText.replace(/\\n/g,' ')),
            rows2: [...c.querySelectorAll('.ow-mkt-row')].map(e => e.innerText.replace(/\\n/g,' ')),
            nei: [...c.querySelectorAll('.ow-nei tbody tr')].length,
            row1: (c.querySelector('.ow-nei tbody tr')||{}).innerText ? c.querySelector('.ow-nei tbody tr').innerText.replace(/\\n/g,' ') : '',
            order: [...document.querySelectorAll('.ow-grid > .ow-card')].slice(0,2).map(e => (e.querySelector('h3')||{}).innerText)
          };
        }""")
        o['overflow'] = pg3.evaluate(OVERFLOW_JS)
        o['errs'] = errs3
        pg3.evaluate("() => document.querySelector('.ow-market').scrollIntoView({block:'center'})")
        pg3.wait_for_timeout(500)
        shot(pg3, f'{PREFIX + 5}-live-1440-owner-market-ko.png')
        ctx3.close()

        # ---------- 사장님 390 ----------
        ctx4, pg4, errs4 = page(390, 844, BASE + '/?mode=owner#owner')
        o2 = {}
        pg4.wait_for_selector('.ow-market', timeout=30000)
        pg4.evaluate("() => document.querySelector('.ow-market').scrollIntoView({block:'start'})")
        pg4.wait_for_timeout(400)
        o2['overflow'] = pg4.evaluate(OVERFLOW_JS)
        o2['errs'] = errs4
        o2['nei'] = pg4.evaluate("() => [...document.querySelectorAll('.ow-nei tbody tr')].length")
        shot(pg4, f'{PREFIX + 6}-live-390-owner-market-ko.png')
        ctx4.close()

        # ---------- 영문 사장님 (라이브) ----------
        ctx5, pg5, errs5 = page(1440, 900, BASE + '/?lang=en&mode=owner#owner')
        pg5.wait_for_selector('.ow-market', timeout=30000)
        en = {'title': pg5.evaluate("() => document.querySelector('.ow-market h3').innerText"),
              'lines': pg5.evaluate("() => [...document.querySelectorAll('.ow-mkt-line')].map(e => e.innerText.replace(/\\n/g,' '))"),
              'rows2': pg5.evaluate("() => [...document.querySelectorAll('.ow-mkt-row')].map(e => e.innerText.replace(/\\n/g,' '))"),
              'errs': errs5}
        pg5.evaluate("() => document.querySelector('.ow-market').scrollIntoView({block:'center'})")
        pg5.wait_for_timeout(400)
        shot(pg5, f'{PREFIX + 7}-live-1440-owner-market-en.png')
        ctx5.close()

        rep['views'] = {'1440': r, '390': m, 'owner1440': o, 'owner390': o2, 'owner_en': en}
        b.close()

    with open('/workspace/work/kamf-aidodo/tools/live_giheung.json', 'w', encoding='utf-8') as f:
        json.dump(rep, f, ensure_ascii=False, indent=1)
    print(json.dumps(rep, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()

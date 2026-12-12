#!/usr/bin/env python3
"""사장님 모드 → 원점(첫 화면 지도) 복귀 동선 검증.

usage: python3 tools/check_return.py [live|local] [PREFIX]
   live  : https://kamf.aidodo.kr (배포 후)
   local : http://127.0.0.1:8791 (레포를 그대로 서빙)
"""
import json, os, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SHOTS = os.path.join(ROOT, 'screenshots')
PORT = int(os.environ.get('PORT', '8791'))
MODE = (sys.argv[1] if len(sys.argv) > 1 else 'local').lower()
PREFIX = int(sys.argv[2]) if len(sys.argv) > 2 else 420
BASE = 'https://kamf.aidodo.kr' if MODE == 'live' else f'http://127.0.0.1:{PORT}'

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
      off.push({tag: el.tagName.toLowerCase(), id: el.id || '', cls: (typeof el.className === 'string' ? el.className : '').slice(0, 50), right: Math.round(r.right)});
    }
  }
  return {vw, docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, offenders: off.slice(0, 8)};
}
"""

DIR_JS = r"""
() => {
  const st = (typeof window.KAMF_MAP_STATE === 'function') ? window.KAMF_MAP_STATE() : null;
  const pop = document.querySelector('#dfMap .leaflet-popup-content');
  const map = document.getElementById('dfMap');
  const rect = map ? map.getBoundingClientRect() : null;
  const tiles = [...document.querySelectorAll('#dfMap .leaflet-tile')].map(i => i.src).filter(Boolean);
  const z = tiles.length ? (tiles[0].match(/\/(\d+)\/\d+\/\d+\.[a-z]+$/) || [])[1] : null;
  return {
    guestVisible: !document.getElementById('guestApp').hidden,
    ownerVisible: !document.getElementById('ownerApp').hidden,
    hash: location.hash, search: location.search,
    dirHidden: document.getElementById('dirFront') ? document.getElementById('dirFront').hidden : null,
    placeHidden: document.getElementById('place') ? document.getElementById('place').hidden : null,
    mapState: st, tileZoom: z ? Number(z) : null, tiles: tiles.length,
    popupOpen: !!document.querySelector('#dfMap .leaflet-popup'),
    popupText: pop ? pop.innerText.replace(/\n+/g, ' | ').slice(0, 120) : null,
    mapInView: !!(rect && rect.bottom > 0 && rect.top < window.innerHeight),
    mapRect: rect ? {top: Math.round(rect.top), h: Math.round(rect.height)} : null
  };
}
"""

SBIZ_JS = r"""
() => {
  const a = [...document.querySelectorAll('.ow-sbiz')].length;
  const link = document.querySelector('a[href*="bigdata.sbiz.or.kr"]');
  const note = document.querySelector('.ow-sbiz');
  const back = document.getElementById('owBannerBack');
  const acts = document.querySelector('.ow-grid .ow-market .pl-actions [data-oback], .ow-acts [data-oback]');
  return {
    href: link ? link.getAttribute('href') : null,
    linkText: link ? link.innerText.replace(/\n+/g, ' ') : null,
    sbizNotes: a,
    note: note ? note.innerText.replace(/\n+/g, ' ') : null,
    bannerBack: back ? back.innerText : null,
    ownerActsBack: acts ? acts.innerText : null
  };
}
"""

MODAL_JS = r"""
() => {
  const m = document.getElementById('loginModal');
  const body = document.getElementById('loginBody');
  const items = [...document.querySelectorAll('#loginBody .lg-guide li')].map(li => li.innerText.replace(/\n+/g, ' | '));
  const link = document.querySelector('#loginBody a.btn');
  return {
    open: !!m && m.classList.contains('open'),
    title: (document.getElementById('loginTitle') || {}).textContent,
    lead: (document.getElementById('loginLead') || {}).textContent,
    steps: items.length, items: items,
    loginHref: link ? link.getAttribute('href') : null,
    demoButton: !!document.getElementById('loginDemo'),
    bodyText: body ? body.innerText.replace(/\n+/g, ' | ').slice(0, 700) : null
  };
}
"""


def serve():
    os.chdir(ROOT)

    class Q(SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    httpd = ThreadingHTTPServer(('127.0.0.1', PORT), Q)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main():
    httpd = serve() if MODE != 'live' else None
    from playwright.sync_api import sync_playwright
    rep = {'base': BASE, 'mode': MODE, 'shots': [], 'cases': {}}
    with sync_playwright() as p:
        b = p.chromium.launch()

        def new_page(w, h, lang='ko'):
            ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR')
            pg = ctx.new_page()
            errs = []
            pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:300]))
            return ctx, pg, errs

        def shot(pg, name):
            path = os.path.join(SHOTS, name)
            pg.screenshot(path=path)
            rep['shots'].append(name)

        def go(pg, url, wait=None):
            pg.goto(url, wait_until='load')
            if wait:
                try:
                    pg.wait_for_selector(wait, timeout=45000)
                except Exception:
                    pass

        # ── 1) 1440 : 사장님 모드 → 「주변 매장 지도에서 보기」
        for w, h, tag in ((1440, 900, 'd1440'), (390, 844, 'm390')):
            ctx, pg, errs = new_page(w, h)
            go(pg, f'{BASE}/?mode=owner#owner', '#view-owner .ow-market')
            pg.wait_for_timeout(900)
            data = {'ownerVisible': pg.evaluate("() => !document.getElementById('ownerApp').hidden")}
            data['sbiz'] = pg.evaluate(SBIZ_JS)
            shot(pg, f'{PREFIX}-{tag}-owner-top.png')
            if tag == 'd1440':
                pg.evaluate("() => document.querySelector('.ow-market').scrollIntoView({block:'start'})")
                pg.wait_for_timeout(400)
                shot(pg, f'{PREFIX}-{tag}-owner-market.png')
            pg.evaluate("() => { const b = document.querySelector('[data-ow=\"dir\"]'); b.scrollIntoView({block:'center'}); }")
            pg.wait_for_timeout(300)
            pg.click('[data-ow="dir"]')
            try:
                pg.wait_for_function("() => !document.getElementById('guestApp').hidden && !!document.querySelector('#dfMap .leaflet-popup')", timeout=20000)
            except Exception:
                pass
            pg.wait_for_timeout(1400)
            data['map'] = pg.evaluate(DIR_JS)
            shot(pg, f'{PREFIX}-{tag}-owner-to-map.png')
            data['overflow'] = pg.evaluate(OVERFLOW_JS)
            data['errs'] = errs[:]
            rep['cases'][f'1-owner-to-map-{tag}'] = data
            ctx.close()

        # ── 2) 1440 : 로그인 모달(사용 설명서) · 로고·배너 복귀 · 뒤로가기
        ctx, pg, errs = new_page(1440, 900)
        go(pg, f'{BASE}/#directory', '#dirFront .df-main')
        pg.wait_for_timeout(700)
        pg.click('#ownerLoginBtn')
        pg.wait_for_timeout(500)
        rep['cases']['2-login-modal'] = {'modal': pg.evaluate(MODAL_JS), 'errs': errs[:]}
        shot(pg, f'{PREFIX}-d1440-login-guide.png')
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(400)

        # 매장 상세 → 상단 로고
        pg.click('#dirGrid [data-pstore="seoul"]')
        pg.wait_for_function("() => location.hash.startsWith('#store-')", timeout=8000)
        pg.wait_for_timeout(600)
        shop = {'hash': pg.evaluate('() => location.hash'), 'crumb': pg.evaluate("() => (document.querySelector('.pl-crumb-back')||{}).innerText || ''")}
        shot(pg, f'{PREFIX}-d1440-store.png')
        pg.click('#plBrand')
        pg.wait_for_timeout(800)
        shop['afterBrand'] = pg.evaluate(DIR_JS)
        rep['cases']['2-store-brand'] = shop

        # 매장 상세 → 브라우저 뒤로가기
        pg.click('#dirGrid [data-pstore="seoul"]')
        pg.wait_for_function("() => location.hash.startsWith('#store-')", timeout=8000)
        pg.wait_for_timeout(400)
        pg.go_back()
        pg.wait_for_timeout(900)
        rep['cases']['2-store-back'] = pg.evaluate(DIR_JS)

        # 매장 상세 → crumb 버튼
        pg.click('#dirGrid [data-pstore="seoul"]')
        pg.wait_for_function("() => location.hash.startsWith('#store-')", timeout=8000)
        pg.wait_for_timeout(400)
        pg.click('.pl-crumb-back')
        pg.wait_for_timeout(900)
        rep['cases']['2-store-crumb'] = pg.evaluate(DIR_JS)

        # ── 3) 사장님 모드 → 「고객용 페이지 보기」 → 뒤로가기로 사장님 복귀
        go(pg, f'{BASE}/?mode=owner#owner', '#view-owner .ow-market')
        pg.wait_for_timeout(700)
        pg.evaluate("() => { const b = document.querySelector('.ow-acts [data-ow=\"guest\"]'); b.scrollIntoView({block:'center'}); }")
        pg.wait_for_timeout(300)
        pg.click('.ow-acts [data-ow="guest"]')
        pg.wait_for_timeout(1200)
        c3 = {'toGuest': pg.evaluate(DIR_JS)}
        pg.go_back()
        pg.wait_for_timeout(1200)
        c3['afterBack'] = {
            'ownerVisible': pg.evaluate("() => !document.getElementById('ownerApp').hidden"),
            'guestVisible': pg.evaluate("() => !document.getElementById('guestApp').hidden"),
            'search': pg.evaluate('() => location.search'),
            'hash': pg.evaluate('() => location.hash')
        }
        rep['cases']['3-owner-guest-back'] = c3
        shot(pg, f'{PREFIX}-d1440-owner-back.png')

        # ── 4) 사장님 모드 → 배너 「첫 화면(매장 지도)」 · 사장님 로고
        go(pg, f'{BASE}/?mode=owner#edit', '#view-edit')
        pg.wait_for_timeout(600)
        c4 = {'bannerBack': pg.evaluate("() => { const b=document.getElementById('owBannerBack'); return b ? b.innerText : null; }")}
        pg.click('#owBannerBack')
        pg.wait_for_timeout(1100)
        c4['afterBannerBack'] = pg.evaluate(DIR_JS)
        go(pg, f'{BASE}/?mode=owner#reviews', '#view-reviews')
        pg.wait_for_timeout(600)
        pg.click('#owBrand')
        pg.wait_for_timeout(1100)
        c4['afterOwnerBrand'] = pg.evaluate(DIR_JS)
        rep['cases']['4-banner-brand'] = c4

        # ── 5) 390 : 로그인 모달 · 넘침
        ctx2, pg2, errs2 = new_page(390, 844)
        go(pg2, f'{BASE}/#directory', '#dirFront .df-main')
        pg2.wait_for_timeout(700)
        pg2.click('#ownerLoginBtn')
        pg2.wait_for_timeout(500)
        rep['cases']['5-m390-modal'] = {'modal': pg2.evaluate(MODAL_JS), 'overflow': pg2.evaluate(OVERFLOW_JS), 'errs': errs2[:]}
        shot(pg2, f'{PREFIX}-m390-login-guide.png')
        ctx2.close()

        b.close()
    if httpd:
        httpd.shutdown()
    out = os.path.join(ROOT, 'tools', f'return_{MODE}.json')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(rep, f, ensure_ascii=False, indent=1)
    print(json.dumps(rep, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()

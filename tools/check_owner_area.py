#!/usr/bin/env python3
"""사장님 「주변 상권 비교」 검증 — 로컬/라이브 · 1440·390 · 실측 2개 상권 · 콘솔 0 · 가로 넘침 0.

usage:
  python3 tools/check_owner_area.py local 500
  python3 tools/check_owner_area.py live  500
"""
import json, os, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SHOTS = os.path.join(ROOT, 'screenshots', 'owner-area-live')
MODE = sys.argv[1] if len(sys.argv) > 1 else 'local'
PORT = int(os.environ.get('PORT', '8791'))
BASE = f'http://127.0.0.1:{PORT}' if MODE == 'local' else 'https://kamf.aidodo.kr'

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
  return { vw, docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, offenders: off.slice(0, 10) };
}
"""

STATE_JS = r"""
() => {
  const cols = [...document.querySelectorAll('.oa-col')];
  const num = (s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; };
  return {
    viewShown: (() => { const v = document.getElementById('view-area'); return !!v && !v.hidden; })(),
    hash: location.hash,
    regionOpts: document.querySelectorAll('.oa-reg option').length,
    cols: cols.map(c => ({
      badge: (c.querySelector('.oa-badge') || {}).innerText || '',
      region: (c.querySelector('.oa-reg') || {}).value || '',
      regionText: (() => { const s = c.querySelector('.oa-reg'); if (!s) return ''; const o = s.options[s.selectedIndex]; return o ? o.textContent : ''; })(),
      dong: (c.querySelector('.oa-dong') || {}).value || '',
      dongOptions: c.querySelectorAll('.oa-dong option').length,
      ref: (c.querySelector('.oa-ref') || {}).innerText || '',
      kpis: [...c.querySelectorAll('.oa-kpi')].map(e => e.innerText.replace(/\s+/g, ' ').trim()),
      radius: [...c.querySelectorAll('.oa-r2 > div')].map(e => e.innerText.replace(/\s+/g, ' ').trim()),
      dongline: (c.querySelector('.oa-dongline') || {}).innerText || '',
      bars: [...c.querySelectorAll('.oa-bar-row')].slice(0, 5).map(e => e.innerText.replace(/\s+/g, ' ').trim()),
      mapTiles: c.querySelectorAll('.oa-map img.leaflet-tile').length,
      mapCircles: c.querySelectorAll('.oa-map path').length,
      near: [...c.querySelectorAll('.oa-near li')].map(e => e.innerText.replace(/\s+/g, ' ').trim()),
      reps: [...c.querySelectorAll('[data-oa-rep]')].map(tr => tr.innerText.replace(/\s+/g, ' ').trim())
    })),
    matrix: [...document.querySelectorAll('.oa-mtx tbody tr')].map(tr => tr.innerText.replace(/\s+/g, ' ').trim()),
    summary: [...document.querySelectorAll('.oa-sums li')].map(e => e.innerText.replace(/\s+/g, ' ').trim()),
    batchNote: num('#oaBatchNote'),
    notes: [...document.querySelectorAll('.oa-notes li')].map(e => e.innerText.replace(/\s+/g, ' ').trim()),
    viewAreaInMenu: (() => { const b = document.querySelector('.dw-item[data-view="area"]'); return b ? b.innerText.replace(/\s+/g, ' ').trim() : ''; })()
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
    httpd = serve() if MODE == 'local' else None
    os.makedirs(SHOTS, exist_ok=True)
    from playwright.sync_api import sync_playwright
    rep = {'mode': MODE, 'shots': [], 'runs': {}}
    with sync_playwright() as p:
        b = p.chromium.launch()

        ONLY = [t for t in (os.environ.get('OA_TAGS', '') or '').split(',') if t]

        def run(w, h, url, tag, prefix, extra=None):
            if ONLY and tag not in ONLY:
                return
            ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR')
            # 검증용 사장님 세션 스텁 — 실제 로그인 세션은 브라우저 도구로 따로 확인한다.
            ctx.add_init_script("""
              window.aidodoAccount = {
                getSession: function () { return { authenticated: true, user: { role: 'owner', email: 'bitcard1@gmail.com' }, roles: ['owner'] }; },
                refresh: function () { return Promise.resolve({ authenticated: true, user: { role: 'owner' }, roles: ['owner'] }); },
                status: function () { return 'member'; },
                on: function () {}, off: function () {}
              };
            """)
            ctx.route('https://cloud.aidodo.kr/**', lambda route: route.fulfill(status=200, content_type='application/javascript', body=''))
            pg = ctx.new_page()
            errs = []
            pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:300]))
            pg.goto(url, wait_until='load')
            d = {'errs': errs}
            try:
                pg.wait_for_selector('.oa-col', timeout=120000)
            except Exception as e:
                d['wait'] = 'oa-col timeout ' + str(e)[:160]
            # 상세 조회(대표 매장 점수)가 끝날 때까지 — 셀이 '—'가 아니게
            try:
                pg.wait_for_function(
                    "() => { const rows=[...document.querySelectorAll('[data-oa-rep] [data-oa-s]')];"
                    " return rows.length>0 && rows.every(td => td.innerText.trim() && td.innerText.trim() !== '—'); }",
                    timeout=60000)
            except Exception as e:
                d['wait_batch'] = 'batch timeout ' + str(e)[:160]
            pg.wait_for_timeout(1800)
            d.update(pg.evaluate(STATE_JS))
            d['overflow'] = pg.evaluate(OVERFLOW_JS)
            d['errs'] = errs
            name = f'{prefix}-{tag}.png'
            shot = os.path.join(SHOTS, name)
            pg.screenshot(path=shot, full_page=True)
            rep['shots'].append(name)
            if extra:
                extra(pg, d, tag, prefix)
            ctx.close()
            rep['runs'][tag] = d

        # 1) 데스크톱 — 사장님 홈에서 메뉴(드로어)로 진입
        def via_menu(pg, d, tag, prefix):
            pg.evaluate("() => { window.scrollTo(0,0); }")
            pg.click('#menuBtn')
            pg.wait_for_timeout(400)
            try:
                pg.click('.dw-item[data-view="area"]', timeout=5000)
                pg.wait_for_timeout(600)
                d['menu_click'] = pg.evaluate("() => location.hash")
            except Exception as e:
                d['menu_click'] = 'fail ' + str(e)[:120]
            pg.wait_for_timeout(2500)
            d['after_menu'] = pg.evaluate(STATE_JS)
            pg.screenshot(path=os.path.join(SHOTS, f'{prefix}-desktop-1440-after-menu.png'), full_page=True)

        # 해외 도시(도쿄) 비교 — 36개 도시 경로 실측
        def tokyo(pg, d, tag, prefix):
            try:
                pg.select_option('[data-oa-reg="2"]', 'JP_TOKYO')
                pg.wait_for_timeout(1200)
                pg.wait_for_function(
                    "() => { const rows=[...document.querySelectorAll('[data-oa-col=\"2\"] [data-oa-rep] [data-oa-s]')];"
                    " return rows.length>0 && rows.every(td => td.innerText.trim() && td.innerText.trim() !== '—'); }",
                    timeout=60000)
            except Exception as e:
                d['tokyo_err'] = str(e)[:160]
            pg.wait_for_timeout(1500)
            d['tokyo'] = pg.evaluate(STATE_JS)
            pg.screenshot(path=os.path.join(SHOTS, f'{prefix}-{tag}.png'), full_page=True)
            rep['shots'].append(f'{prefix}-{tag}.png')

        run(1440, 900, f'{BASE}/?mode=owner#area', 'desktop-1440-tokyo', 600, tokyo)
        run(1440, 900, f'{BASE}/?mode=owner#area', 'desktop-1440', 500)
        run(390, 844, f'{BASE}/?mode=owner#area', 'mobile-390', 501)
        run(390, 844, f'{BASE}/?mode=owner#owner', 'mobile-390-menu', 504, via_menu)
        run(1440, 900, f'{BASE}/?lang=en&mode=owner#area', 'desktop-1440-en', 502)
        run(390, 844, f'{BASE}/?lang=vi&mode=owner#area', 'mobile-390-vi', 503)
        b.close()
    if httpd:
        httpd.shutdown()
    with open(os.path.join(ROOT, 'tools', f'owner_area_{MODE}.json'), 'w', encoding='utf-8') as f:
        json.dump(rep, f, ensure_ascii=False, indent=1)
    print(json.dumps(rep, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""사장님 화면 검증 — 주변 상권·옆집 분석 (실데이터) · 5개국어 · 1440/390."""
import json, os, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SHOTS = os.path.join(ROOT, 'screenshots')
PORT = int(os.environ.get('PORT', '8773'))
PREFIX = int(sys.argv[1]) if len(sys.argv) > 1 else 296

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

MARKET_JS = r"""
() => {
  const c = document.querySelector('.ow-market');
  if (!c) return null;
  const q = (s) => { const e = c.querySelector(s); return e ? e.innerText.replace(/\n/g, ' | ') : ''; };
  const rows = [...c.querySelectorAll('.ow-nei tbody tr')].map(tr => tr.innerText.replace(/\n/g, ' | '));
  return {
    title: q('h3'),
    sub: q('.ow-sub'),
    k1: q('.ow-mkt-k'),
    lines: [...c.querySelectorAll('.ow-mkt-line')].map(e => e.innerText.replace(/\n/g, ' ')),
    k2: q('.ow-mkt .ow-mkt-k'),
    rows2: [...c.querySelectorAll('.ow-mkt-row')].map(e => e.innerText.replace(/\n/g, ' ')),
    sitNote: [...c.querySelectorAll('.ow-mkt .ow-note')].map(e => e.innerText.replace(/\n/g, ' ')),
    h3row: q('.ow-mkt-h'),
    neiCount: rows.length,
    neiRows: rows.slice(0, 10),
    notes: [...c.querySelectorAll(':scope > .ow-note')].map(e => e.innerText.replace(/\n/g, ' ')),
    first: c === document.querySelector('.ow-grid .ow-market'),
    order: [...document.querySelectorAll('.ow-grid > .ow-card')].slice(0, 3).map(e => (e.querySelector('h3') || {}).innerText || '')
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
    httpd = serve()
    from playwright.sync_api import sync_playwright
    rep = {'shots': [], 'views': {}}
    with sync_playwright() as p:
        b = p.chromium.launch()

        def run(w, h, url, tag, shotnames):
            ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR')
            pg = ctx.new_page()
            errs = []
            pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:300]))
            pg.goto(url, wait_until='load')
            pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=60000)
            pg.wait_for_timeout(2200)
            try:
                pg.wait_for_selector('.ow-market', timeout=15000)
            except Exception:
                errs.append('ow-market not found')
            data = {'errs': errs, 'overflow': pg.evaluate(OVERFLOW_JS), 'market': pg.evaluate(MARKET_JS)}
            data['owner_visible'] = pg.evaluate("() => { const v=document.getElementById('view-owner'); return !!v && !v.hidden; }")
            data['hash'] = pg.evaluate("() => location.hash")
            for nm in shotnames:
                pg.screenshot(path=os.path.join(SHOTS, nm))
                rep['shots'].append(nm)
            # 카드 단독
            try:
                el = pg.query_selector('.ow-market')
                if el:
                    pg.evaluate("() => document.querySelector('.ow-market').scrollIntoView({block:'center'})")
                    pg.wait_for_timeout(400)
                    nm = shotnames[-1].replace('.png', '-card.png')
                    el.screenshot(path=os.path.join(SHOTS, nm))
                    rep['shots'].append(nm)
            except Exception as e:
                data['card_shot_err'] = str(e)[:120]
            ctx.close()
            rep['views'][tag] = data

        base = f'http://127.0.0.1:{PORT}/?mode=owner#owner'
        run(1440, 900, base, 'ko-1440', [f'{PREFIX}-desktop-1440-owner-market-ko.png'])
        run(390, 844, base, 'ko-390', [f'{PREFIX + 1}-mobile-390-owner-market-ko.png'])
        for i, lang in enumerate(['en', 'ja', 'zh', 'vi']):
            run(1440, 900, f'http://127.0.0.1:{PORT}/?lang={lang}&mode=owner#owner', lang, [f'{PREFIX + 2 + i}-desktop-1440-owner-market-{lang}.png'])
        b.close()
    httpd.shutdown()
    with open(os.path.join(ROOT, 'tools', 'owner_market.json'), 'w', encoding='utf-8') as f:
        json.dump(rep, f, ensure_ascii=False, indent=1)
    print(json.dumps(rep, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""사장님 「옆집 실시간 리뷰·평점 비교 + 소상공인365 바로가기」 검증.

usage:
  python3 tools/check_owner_live_rate.py local 394   # 로컬 서버 + API 응답 스텁(레이아웃·동작)
  python3 tools/check_owner_live_rate.py live 400    # https://kamf.aidodo.kr 라이브(실제 API 호출)
"""
import json, os, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SHOTS = os.path.join(ROOT, 'screenshots')
FIX = os.path.join(ROOT, 'tools', 'fixtures')
MODE = sys.argv[1] if len(sys.argv) > 1 else 'local'
PREFIX = int(sys.argv[2]) if len(sys.argv) > 2 else 394
PORT = int(os.environ.get('PORT', '8776'))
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
      off.push({ tag: el.tagName.toLowerCase(), id: el.id || '', cls: (typeof el.className === 'string' ? el.className : '').slice(0, 50), right: Math.round(r.right) });
    }
  }
  return { vw, docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, offenders: off.slice(0, 8) };
}
"""

STATE_JS = r"""
() => {
  const c = document.querySelector('.ow-market');
  if (!c) return null;
  const rows = [...c.querySelectorAll('.ow-nei tbody tr')].map(tr => {
    const cell = tr.querySelector('[data-owcell]');
    return {
      text: tr.innerText.replace(/\s+/g, ' ').trim(),
      btn: !!(tr.querySelector('.ow-live')),
      btnLabel: (tr.querySelector('.ow-live') || {}).innerText || '',
      chips: [...tr.querySelectorAll('.ow-lr')].map(a => a.querySelector('b').innerText + a.innerText.replace(a.querySelector('b').innerText, '').trim() + ' → ' + a.getAttribute('href').slice(0, 46)),
      foot: (tr.querySelector('.ow-lr-foot small') || {}).innerText || '',
      cellText: cell ? cell.innerText.replace(/\s+/g, ' ').trim() : ''
    };
  });
  const acts = [...c.querySelectorAll('.pl-actions .pl-btn')].map(a => ({ text: a.innerText.trim(), href: a.getAttribute('href') || '', target: a.getAttribute('target') || '', rel: a.getAttribute('rel') || '' }));
  const sbiz = c.querySelector('a[href*="bigdata.sbiz.or.kr"]');
  return {
    title: (c.querySelector('h3') || {}).innerText || '',
    head: [...c.querySelectorAll('.ow-nei thead th')].map(th => th.innerText),
    rowCount: rows.length,
    rows,
    acts,
    sbizNote: (c.querySelector('.ow-sbiz') || {}).innerText || '',
    notes: [...c.querySelectorAll(':scope > .ow-note')].map(e => e.innerText.replace(/\s+/g, ' ').trim()),
    apiCalled: window.__apiHits || 0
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


def fixture_for(url):
    from urllib.parse import urlparse, parse_qs
    q = parse_qs(urlparse(url).query)
    name = (q.get('name') or [''])[0]
    p = os.path.join(FIX, 'place-analyze-%s.json' % name)
    if os.path.exists(p):
        return json.load(open(p, encoding='utf-8'))
    p = os.path.join(FIX, 'place-analyze-호림돈오리.json')
    j = json.load(open(p, encoding='utf-8'))
    j = dict(j)
    j['query'] = dict(j.get('query') or {}, name=name)
    return j


def stub_api(pg, counter):
    def handler(route):
        counter['n'] += 1
        body = json.dumps(fixture_for(route.request.url), ensure_ascii=False)
        route.fulfill(status=200, content_type='application/json',
                      headers={'access-control-allow-origin': '*', 'cache-control': 'no-store'},
                      body=body)
    pg.route('**/v1/kamf/place-analyze*', handler)


def view(b, w, h, lang, tag, click_rows, bulk, rep):
    ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR', device_scale_factor=1)
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:260]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:260]))
    counter = {'n': 0}
    if MODE == 'local':
        stub_api(pg, counter)

    q = '' if lang == 'ko' else '&lang=' + lang
    pg.goto(f'{BASE}/?mode=owner{q}#owner', wait_until='load')
    pg.wait_for_function('() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()', timeout=90000)
    pg.wait_for_selector('.ow-nei tbody tr', timeout=30000)
    pg.wait_for_timeout(800)
    data = {'errs': errs, 'beforeClick': pg.evaluate(STATE_JS), 'apiHitsBeforeClick': counter['n']}

    for rid in click_rows:
        sel = '[data-owcell="%s"] [data-owrate]' % rid
        if pg.query_selector(sel):
            pg.click(sel)
            pg.wait_for_function(
                "() => { const c = document.querySelector('[data-owcell=\"%s\"]'); return c && !c.querySelector('.ow-live'); }" % rid,
                timeout=60000)
            pg.wait_for_timeout(300)
    if bulk:
        bt = pg.query_selector('[data-owrate-top]')
        if bt:
            bt.click()
            pg.wait_for_timeout(1000)
            for _ in range(40):
                if not pg.query_selector('.ow-live'):
                    break
                pg.wait_for_timeout(700)
    pg.wait_for_timeout(500)
    data['apiHits'] = counter['n']
    data['afterClick'] = pg.evaluate(STATE_JS)
    data['afterClick']['apiHits'] = counter['n']
    data['overflow'] = pg.evaluate(OVERFLOW_JS)
    data['ownerVisible'] = pg.evaluate("() => { const v = document.getElementById('view-owner'); return !!v && !v.hidden; }")

    name = f'{PREFIX if w == 1440 else PREFIX + 1}-{"local" if MODE == "local" else "live"}-{w}-owner-live-rate-{lang}.png'
    try:
        pg.evaluate("() => { const el = document.querySelector('.ow-market'); if (el) el.scrollIntoView({block:'start'}); }")
        pg.wait_for_timeout(400)
        pg.screenshot(path=os.path.join(SHOTS, name))
        rep['shots'].append(name)
        el = pg.query_selector('.ow-market')
        if el:
            nm = name.replace('.png', '-card.png')
            el.screenshot(path=os.path.join(SHOTS, nm))
            rep['shots'].append(nm)
        # 표만 확대
        tb = pg.query_selector('.ow-nei')
        if tb:
            nm = name.replace('.png', '-table.png')
            tb.screenshot(path=os.path.join(SHOTS, nm))
            rep['shots'].append(nm)
    except Exception as e:
        data['shot_err'] = str(e)[:150]
    data['shot'] = name
    data['errs'] = errs[:10]
    ctx.close()
    rep['views'][tag] = data


def main():
    httpd = serve() if MODE == 'local' else None
    from playwright.sync_api import sync_playwright
    rep = {'mode': MODE, 'base': BASE, 'shots': [], 'views': {}}
    # 실제 표의 첫 3곳 (서울식당 기준 옆집)
    ROWS = ['MA0101202210A0049314', 'MA010120220802862401', 'MA010120220807302997']
    with sync_playwright() as p:
        b = p.chromium.launch()
        view(b, 1440, 950, 'ko', 'ko-1440', ROWS[:2], True, rep)
        view(b, 390, 844, 'ko', 'ko-390', [], False, rep)
        view(b, 1440, 950, 'en', 'en-1440', ROWS[:1], False, rep)
        for lang in ('vi', 'ja', 'zh'):
            view(b, 1440, 950, lang, lang + '-1440', [], False, rep)
        b.close()
    if httpd:
        httpd.shutdown()
    out = os.path.join(ROOT, 'tools', 'owner_live_rate_%s.json' % MODE)
    json.dump(rep, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps(rep, ensure_ascii=False, indent=1)[:12000])
    print('saved', out)


if __name__ == '__main__':
    main()

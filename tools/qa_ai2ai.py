#!/usr/bin/env python3
"""AI-to-AI 자동 기록 수신 — 390/1440 · 5개국어 · 넘침·콘솔 오류 · 동작 검증."""
import os, json, threading, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PORT = int(os.environ.get('PORT', '8811'))
OUT = os.path.join(ROOT, 'screenshots', 'ai2ai-20261214')
os.makedirs(OUT, exist_ok=True)
BASE = os.environ.get('BASE', f'http://127.0.0.1:{PORT}')
LIVE = BASE.startswith('http') and '127.0.0.1' not in BASE

STUB = "window.aidodoAccount={getSession:function(){return {authenticated:true,user:{role:'owner'},roles:['owner']};},refresh:function(){return Promise.resolve({authenticated:true,user:{role:'owner'},roles:['owner']});},status:function(){return 'member';},on:function(){},off:function(){}};"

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
  return { vw, docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, offenders: off.slice(0, 8) };
}
"""

STATE_JS = r"""
() => {
  const p = document.querySelector('.pane[data-pane="visit"]');
  if (!p) return { pane: false };
  const q = (s) => { const e = p.querySelector(s); return e ? e.innerText.replace(/\n/g, ' | ') : null; };
  return {
    pane: true,
    sub: q('.pane-sub'),
    state: q('.vai2ai-state'),
    lines: [...p.querySelectorAll('.vai2ai-line')].map(e => e.innerText.replace(/\n/g, ' / ')),
    vals: [...p.querySelectorAll('.vai2ai-val')].map(e => e.innerText.replace(/\n/g, ' · ')),
    btn: q('#vAiAsk'),
    traceRows: [...p.querySelectorAll('.vtrace-row')].map(e => e.innerText.replace(/\n/g, ' · ')),
    manualOpen: (() => { const d = p.querySelector('.vmanual'); return d ? d.open : null; })(),
    manualNote: q('.vmanual-note'),
    logW: (() => { const l = p.querySelector('#vAiLog'); return l ? Math.round(l.getBoundingClientRect().width) : null; })()
  };
}
"""


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


srv = None
if not LIVE:
    srv = ThreadingHTTPServer(('127.0.0.1', PORT), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()


def open_visit(pg, mobile):
    pg.click('#wsMenuBtn' if mobile else '.side-item[data-panel="visit"]', timeout=8000)
    pg.wait_for_timeout(400)
    if mobile:
        pg.click('.side-item[data-panel="visit"]', timeout=8000)
    pg.wait_for_timeout(700)


TAGS = [t for t in (os.environ.get('QA_TAGS') or 'm390,d1440').split(',') if t]
LANGS = [l for l in (os.environ.get('QA_LANGS') or 'ko,en,vi,ja,zh').split(',') if l]
DO_MANUAL = (os.environ.get('QA_MANUAL') or '1') == '1'
OUT_JSON = os.environ.get('QA_OUT') or os.path.join(ROOT, 'tools', 'ai2ai_qa.json')
DIMS = {'m390': (390, 844), 'd1440': (1440, 900)}

with sync_playwright() as p:
    b = p.chromium.launch()
    rep = {}
    for tag in TAGS:
        w, h = DIMS[tag]
        for lang in LANGS:
            key = f'{tag}-{lang}'
            ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR')
            ctx.add_init_script(STUB)
            ctx.route('https://cloud.aidodo.kr/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
            ctx.route('https://api.aidodo.kr/**', lambda r: r.fulfill(status=200, content_type='application/json', body='{}'))
            pg = ctx.new_page()
            errs = []
            pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
            pg.goto(f'{BASE}/?mode=owner&lang={lang}', wait_until='load')
            pg.wait_for_timeout(2600)
            try:
                pg.wait_for_selector('[data-ow="ai"]', timeout=15000, state='attached')
            except Exception as e:
                pg.screenshot(path=os.path.join(OUT, f'fail-{key}.png'))
                raise
            try:
                pg.click('[data-ow="ai"]', timeout=6000)
            except Exception:
                # 390px 사장님 홈에서 상단 버튼이 접혀 있으면 화면 안에 있는 같은 버튼을 눌러 워크스페이스로 들어간다
                pg.evaluate("() => { const b=[...document.querySelectorAll('[data-ow=\"ai\"]')].find(e=>e.getClientRects().length); if(b) b.click(); }")
            pg.wait_for_timeout(1000)
            open_visit(pg, w < 700)
            d = {'overflow_before': pg.evaluate(OVERFLOW_JS), 'state_before': pg.evaluate(STATE_JS)}
            do_ai = True
            if do_ai:
                pg.click('#vAiAsk', timeout=6000)
                pg.wait_for_timeout(650)
                d['midrun'] = pg.evaluate(STATE_JS)
                pg.wait_for_timeout(5200)
                d['state_after'] = pg.evaluate(STATE_JS)
                if w < 700:  # 미리보기가 모바일에서 열리면 닫고 패널로 돌아온다
                    try:
                        pg.click('#pvClose', timeout=2500)
                        pg.wait_for_timeout(400)
                    except Exception:
                        pass
                d['overflow_after'] = pg.evaluate(OVERFLOW_JS)
                pg.screenshot(path=os.path.join(OUT, f'ai-{key}.png'), full_page=True)
                # 다시 요청 (재실행)
                if lang == 'ko':
                    pg.click('#vAiAsk', timeout=6000)
                    pg.wait_for_timeout(5600)
                    if w < 700:
                        try:
                            pg.click('#pvClose', timeout=2500)
                        except Exception:
                            pass
                    d['state_rerun'] = pg.evaluate(STATE_JS)
            d['errs'] = errs
            rep[key] = d
            print(key, 'state_before:', (d['state_before'].get('state') or '')[:40],
                  '| btn:', (d['state_before'].get('btn') or '')[:40],
                  '| after:', (d.get('state_after', {}).get('state') or '')[:40],
                  '| vals:', [x[:26] for x in d.get('state_after', {}).get('vals', [])],
                  '| rows:', len(d.get('state_after', {}).get('traceRows', [])),
                  '| ovf:', d.get('overflow_after', {}).get('offenders'), '| errs:', errs[:2])
            ctx.close()

    # 수동 보조 선택 동작 확인 (ko, 1440)
    if DO_MANUAL:
      ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
      ctx.add_init_script(STUB)
      ctx.route('https://cloud.aidodo.kr/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
      ctx.route('https://api.aidodo.kr/**', lambda r: r.fulfill(status=200, content_type='application/json', body='{}'))
      pg = ctx.new_page(); errs = []
      pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
      pg.goto(f'{BASE}/?mode=owner&lang=ko', wait_until='load'); pg.wait_for_timeout(2600)
      pg.click('[data-ow="ai"]', timeout=8000); pg.wait_for_timeout(900)
      open_visit(pg, False)
      pg.click('.vmanual summary', timeout=5000); pg.wait_for_timeout(300)
      for g,v in [('inflow','friend'),('service','ok'),('snack','ok')]:
          pg.click(f'.vchip[data-vg="{g}"][data-vv="{v}"]', timeout=5000); pg.wait_for_timeout(200)
      pg.click('#vMake', timeout=5000); pg.wait_for_timeout(1200)
      rep['manual'] = {'state': pg.evaluate(STATE_JS), 'errs': errs}
      pg.screenshot(path=os.path.join(OUT, 'manual-d1440.png'), full_page=True)
      print('manual:', [x[:30] for x in rep['manual']['state']['traceRows']], 'errs:', errs[:2])
      ctx.close()
    b.close()

with open(OUT_JSON, 'w', encoding='utf-8') as f:
    json.dump(rep, f, ensure_ascii=False, indent=1)
if srv:
    srv.shutdown()
print('saved', OUT_JSON)

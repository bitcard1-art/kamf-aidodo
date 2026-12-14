"""보고용 스크린샷 — 라이브/로컬 TRACE AI-to-AI (토스트 사라진 뒤)."""
import threading, os, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = '/workspace/work/kamf-aidodo'
PORT = int(os.environ.get('PORT', '8831'))
OUT = os.path.join(ROOT, 'screenshots', 'ai2ai-20261214')
BASE = os.environ.get('BASE', f'http://127.0.0.1:{PORT}')
STUB = "window.aidodoAccount={getSession:function(){return {authenticated:true,user:{role:'owner'},roles:['owner']};},refresh:function(){return Promise.resolve({authenticated:true,user:{role:'owner'},roles:['owner']});},status:function(){return 'member';},on:function(){},off:function(){}};"


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass


srv = None
if '127.0.0.1' in BASE:
    srv = ThreadingHTTPServer(('127.0.0.1', PORT), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()

with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h, tag in [(390, 844, 'm390'), (1440, 900, 'd1440')]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 700 else 1)
        ctx.add_init_script(STUB)
        ctx.route('https://cloud.aidodo.kr/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
        ctx.route('https://api.aidodo.kr/**', lambda r: r.fulfill(status=200, content_type='application/json', body='{}'))
        ctx.route('https://cs.aidodo.kr/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
        pg = ctx.new_page()
        pg.goto(f'{BASE}/?mode=owner&lang=ko', wait_until='load')
        pg.wait_for_timeout(2600)
        try:
            pg.click('[data-ow="ai"]', timeout=6000)
        except Exception:
            pg.evaluate("() => { const b=[...document.querySelectorAll('[data-ow=\"ai\"]')].find(e=>e.getClientRects().length); if(b) b.click(); }")
        pg.wait_for_timeout(900)
        if w < 700:
            pg.click('#wsMenuBtn')
            pg.wait_for_timeout(400)
        pg.click('.side-item[data-panel="visit"]')
        pg.wait_for_timeout(700)
        pg.click('#vAiAsk')
        pg.wait_for_timeout(1150)
        pg.query_selector('.vai2ai').screenshot(path=os.path.join(OUT, f'shot-{tag}-live.png'))
        pg.wait_for_timeout(6000)
        os.makedirs(os.path.join(OUT, 'report'), exist_ok=True)
        pg.screenshot(path=os.path.join(OUT, 'report', f'trace-{tag}-after.png'), full_page=True)
        pg.query_selector('.vai2ai').screenshot(path=os.path.join(OUT, 'report', f'card-{tag}-after.png'))
        ctx.close()
    b.close()
if srv:
    srv.shutdown()
print('shots ok')

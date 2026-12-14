import functools, http.server, os, socketserver, threading
os.environ["LD_LIBRARY_PATH"]="/workspace/.libs/ext/usr/lib/x86_64-linux-gnu"
from playwright.sync_api import sync_playwright
CHROME="/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
ROOT="/workspace/work/kamf-aidodo"; OUT=os.path.join(ROOT,"screenshots","qa-simple")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.TCPServer.allow_reuse_address=True
httpd=socketserver.TCPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT)); threading.Thread(target=httpd.serve_forever,daemon=True).start()
BASE="http://127.0.0.1:%d"%httpd.server_address[1]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=CHROME,args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":1440,"height":950})
    ctx.add_init_script("""
      try { sessionStorage.setItem('aidodo.test.role','owner'); } catch(e) {}
      const sess = { authenticated: true, canTestAllRoles: true, user: { role: 'member' }, roles: [], member: { id: 'test' } };
      const stub = { getSession: () => sess, status: () => 'member', refresh: async () => sess };
      Object.defineProperty(window, 'aidodoAccount', { configurable: true, get: () => stub, set: () => {} });
    """)
    pg=ctx.new_page(); errs=[]
    pg.on("pageerror",lambda e: errs.append(str(e)[:160]))
    pg.goto(BASE+"/?mode=owner",wait_until="networkidle"); pg.wait_for_timeout(3500)
    pg.evaluate("() => document.querySelector('#menuBtn').click()"); pg.wait_for_timeout(600)
    pg.evaluate("() => { const b=document.querySelector('[data-owstore=\"yenspa\"]'); if(b) b.click(); }")
    pg.wait_for_timeout(1500)
    pg.evaluate("() => { const b=document.querySelector('[data-ow=\"ai\"]'); if(b) b.click(); }")
    pg.wait_for_timeout(2000)
    print("poster", pg.evaluate("""() => { const p=document.getElementById('posterEl'); if(!p) return 'none';
        return { t:(p.querySelector('.poster-t')||{}).innerText, sub:(p.querySelector('.poster-sub')||{}).innerText,
                 img:(p.querySelector('img')||{}).getAttribute ? p.querySelector('img').getAttribute('src') : null,
                 foot:(p.querySelector('.poster-foot')||{}).innerText }; }"""))
    print("meta", pg.evaluate("() => { const m=document.querySelector('.pv-meta'); return m? m.innerText : 'none'; }"))
    print("chat", pg.evaluate("() => (document.getElementById('chatLog')||{}).innerText.slice(0,140)"))
    el=pg.query_selector('#pvBody')
    if el: el.screenshot(path=os.path.join(OUT,"owner-poster-yenspa.png"))
    print("errs", errs[:3])
    b.close()

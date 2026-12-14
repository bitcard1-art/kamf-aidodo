import functools, http.server, os, socketserver, threading, json
os.environ["LD_LIBRARY_PATH"]="/workspace/.libs/ext/usr/lib/x86_64-linux-gnu"
from playwright.sync_api import sync_playwright
CHROME="/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
OUT="/workspace/work/kamf-aidodo/screenshots/qa-simple"
res={}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=CHROME,args=["--no-sandbox"])
    for lg in ["ko","en","vi","ja","zh"]:
        ctx=b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,device_scale_factor=2)
        pg=ctx.new_page(); errs=[]
        pg.on("console",lambda m: errs.append(m.text[:120]) if m.type=="error" else None)
        pg.on("pageerror",lambda e: errs.append("pageerror "+str(e)[:120]))
        pg.goto("https://kamf.aidodo.kr/?lang=%s"%lg,wait_until="networkidle"); pg.wait_for_timeout(3600)
        m=pg.evaluate("""() => { const y=s=>{const e=document.querySelector(s);return e?Math.round(e.getBoundingClientRect().top):null;};
          return { search:y('.df-searchbig'), card:(()=>{const c=document.querySelector('#ikGrid .ik-card,#ikGrid li,.df-card');return c?Math.round(c.getBoundingClientRect().top):null;})(),
                   vh:innerHeight, overflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth),
                   tabs:[...document.querySelectorAll('.sec-tab b')].map(e=>e.innerText) }; }""")
        pg.evaluate("() => document.querySelector('#placeMenuBtn').click()"); pg.wait_for_timeout(500)
        pg.click('#placeDrawerNav [data-help]'); pg.wait_for_timeout(600)
        h=pg.evaluate("""() => ({ open:!document.getElementById('helpModal').hidden, chips:document.querySelectorAll('#helpBody .help-chip').length,
             lead:(document.getElementById('helpLead')||{}).innerText, ans:(document.querySelector('#helpAns')||{}).innerText.slice(0,60),
             overflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth) })""")
        pg.screenshot(path=os.path.join(OUT,"live-%s-help.png"%lg))
        pg.click('#helpModal .modal-x'); pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(OUT,"live-%s.png"%lg))
        res[lg]={"first":m,"help":h,"errors":errs[:3]}
        print(lg, json.dumps({"search":m["search"],"card":m["card"],"ovf":m["overflow"],"help":h["open"],"chips":h["chips"],"helpovf":h["overflow"],"errs":errs[:2]},ensure_ascii=False),flush=True)
        ctx.close()
    b.close()
open(os.path.join(OUT,"lang5.json"),"w").write(json.dumps(res,ensure_ascii=False,indent=1))

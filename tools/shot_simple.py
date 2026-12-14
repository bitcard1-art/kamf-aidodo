#!/usr/bin/env python3
"""KAMF 첫 화면 심플화 — 390/1440 첫 화면 캡처 + 위치 측정 + 넘침/오류 확인.

usage: python3 tools/shot_simple.py [TAG] [local|live]
  TAG 기본 'before' — screenshots/qa-simple/{TAG}-{w}.png
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

os.environ["LD_LIBRARY_PATH"] = "/workspace/.libs/ext/usr/lib/x86_64-linux-gnu"
from playwright.sync_api import sync_playwright  # noqa: E402

CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OUT = os.path.join(ROOT, "screenshots", "qa-simple")
TAG = sys.argv[1] if len(sys.argv) > 1 else "before"
MODE = sys.argv[2] if len(sys.argv) > 2 else "local"


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()
PORT = httpd.server_address[1]
BASE = "https://kamf.aidodo.kr" if MODE == "live" else "http://127.0.0.1:%d" % PORT
os.makedirs(OUT, exist_ok=True)

MEASURE = r"""
() => {
  const y = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top) : null; };
  const h = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().height) : null; };
  let off = [];
  const vw = innerWidth;
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    if (r.right > vw + 1.5 || r.left < -1.5) {
      let clipped = false, p = el.parentElement;
      while (p) { const pc = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(pc.overflowX)) { clipped = true; break; } p = p.parentElement; }
      if (!clipped) off.push(el.tagName.toLowerCase() + '.' + String(el.className || '').slice(0, 40));
    }
  }
  return {
    hdr: h('.pl-hdr'), tabs: y('.sec-tabs'), tabsH: h('.sec-tabs'),
    search: y('.df-searchbig'), searchH: h('.df-searchbig'),
    chips: y('.df-quickchips'), chipsH: h('.df-quickchips'),
    tools: y('#ikTools'), toolsH: h('#ikTools'),
    stats: y('#dfLiveStats'), map: y('#dfMap'), results: y('.df-results'),
    firstCard: y('#dirGrid .df-card'), grid: y('#dirGrid'),
    docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
    scrollH: document.documentElement.scrollHeight, vh: innerHeight,
    offenders: off.slice(0, 6)
  };
}
"""

rep = {}
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for w, hgt, mobile in [(390, 844, True), (1440, 900, False)]:
        ctx = b.new_context(viewport={"width": w, "height": hgt}, is_mobile=mobile, has_touch=mobile,
                            device_scale_factor=2, locale="ko-KR")
        pg = ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append(m.text[:180]) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror " + str(e)[:180]))
        pg.goto(BASE + "/", wait_until="networkidle")
        pg.wait_for_timeout(4200)
        pg.screenshot(path=os.path.join(OUT, "%s-%d.png" % (TAG, w)))
        m = pg.evaluate(MEASURE)
        m["errors"] = errs[:6]
        rep[str(w)] = m
        print(w, json.dumps(m, ensure_ascii=False), flush=True)
        ctx.close()
    b.close()
open(os.path.join(OUT, "%s-measure.json" % TAG), "w").write(json.dumps(rep, ensure_ascii=False, indent=1))

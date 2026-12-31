#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""KAMF 모바일 390px 화면 고정 자동 검수 (2026-12-29 · 의장 지시 "화면을 고정하라고").

같은 가로 넘침·헤더 잘림이 재발하지 않도록, 새 화면·가이드를 붙인 뒤 이 스크립트 하나만 돌리면
주요 390px 화면의 `scrollWidth <= 390` 과 헤더 우측 잘림 0을 검증한다.

사용:
    python3 scripts/check_mobile_390.py                 # 라이브 https://kamf.aidodo.kr
    python3 scripts/check_mobile_390.py --local         # 이 저장소를 127.0.0.1 에서 띄워 검사
    python3 scripts/check_mobile_390.py --base https://preview.example
    python3 scripts/check_mobile_390.py --json /tmp/m390.json
    python3 scripts/check_mobile_390.py --no-zoom       # 글자 1.3배(어르신 폰 글자 확대) 검사 생략

종료코드: 실패 0건이면 0, 하나라도 있으면 1.
"""
import argparse
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.libs/ext/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = os.environ.get("CHROME_PATH", "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell")

VIEW_W, VIEW_H = 390, 844

# (라벨, 경로) — /owner/ 는 별도 폴더가 아니라 앱의 사장님 모드(?mode=owner)다.
PAGES = [
    ("/", "/"),
    ("/owner/ (사장님 홈)", "/?mode=owner&store_key=dodo-gimbap#owner"),
    ("/guide/", "/guide/"),
    ("/guide/owner-register/", "/guide/owner-register/"),
    ("/guide/claude-test/", "/guide/claude-test/"),
    ("/video/", "/video/"),
]

# 함께 지켜 볼 가이드·안내 화면(같은 공용 스타일)
EXTRA_PAGES = [
    ("/guide/reserve/", "/guide/reserve/"),
    ("/guide/preorder/", "/guide/preorder/"),
    ("/guide/smb-admin/", "/guide/smb-admin/"),
    ("/guide/menu/", "/guide/menu/"),
    ("/guide/public-notice/", "/guide/public-notice/"),
    ("/consent/", "/consent/"),
    ("/start/", "/start/"),
]

# 사장님 화면이 로그인 게이트 대신 실제 사장님 화면을 그리도록 (검수용 가상 세션 — 아무것도 저장·전송하지 않음)
OWNER_INIT = r"""
window.AIDODO_API_BASE = window.AIDODO_API_BASE || 'https://api.aidodo.kr';
try {
  localStorage.setItem('aidodo.kamf.verify.v1', JSON.stringify({status:'verified'}));
  localStorage.setItem('aidodo.kamf.sector.v1','food');
} catch(e) {}
const _ACC = {
  getSession(){ return {authenticated:true, user:{name:'화면검수', role:'owner'}, roles:['owner']}; },
  isVerified(){ return true; },
  refresh(){ return Promise.resolve(_ACC.getSession()); }
};
try { Object.defineProperty(window, 'aidodoAccount', { configurable:true, get(){ return _ACC; }, set(){} }); }
catch(e) { window.aidodoAccount = _ACC; }
"""

MEASURE_JS = r"""() => {
  const vw = window.innerWidth;
  const de = document.documentElement;
  const clipped = [];
  const heads = document.querySelectorAll('header, .hdr, .hdr-in, .site-header, .topbar');
  const seen = new Set();
  for (const h of heads) {
    const els = [h, ...h.querySelectorAll('*')];
    for (const e of els) {
      if (seen.has(e)) continue;
      seen.add(e);
      const r = e.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      if (r.right > vw + 0.5) {
        clipped.push(e.tagName + '.' + (typeof e.className === 'string' ? e.className : '').slice(0, 40) +
                     ' right=' + Math.round(r.right) + ' vw=' + vw + ' | ' +
                     (e.innerText || '').replace(/\s+/g, ' ').slice(0, 30));
      }
    }
  }
  let offenders = [];
  for (const e of document.querySelectorAll('body *')) {
    const r = e.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > vw + 0.5 && offenders.length < 6) {
      offenders.push(e.tagName + '.' + (typeof e.className === 'string' ? e.className : '').slice(0, 36) +
                     ' right=' + Math.round(r.right));
    }
  }
  return {vw, scrollW: de.scrollWidth, overflow: Math.max(0, de.scrollWidth - vw),
          headerClipped: clipped.slice(0, 8), headerClippedCount: clipped.length, offenders};
}"""

ZOOM_INIT = r"""(k => {
  const sizes = [];
  for (const e of document.querySelectorAll('body *')) {
    const fs = parseFloat(getComputedStyle(e).fontSize);
    if (fs) sizes.push([e, fs]);
  }
  for (const [e, fs] of sizes) e.style.fontSize = (fs * k) + 'px';
})(1.3)"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def start_local():
    handler = functools.partial(Quiet, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, "http://127.0.0.1:%d" % port


def check_page(browser, base, label, path, do_zoom=True):
    ctx = browser.new_context(viewport={"width": VIEW_W, "height": VIEW_H}, device_scale_factor=2,
                              locale="ko-KR", service_workers="block")
    ctx.add_init_script(OWNER_INIT)
    ctx.route("**/account-widget.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=""))
    pg = ctx.new_page()
    errs, perrs = [], []
    pg.on("console", lambda m: errs.append(m.text[:200]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: perrs.append(str(e)[:200]))
    url = base.rstrip("/") + path
    try:
        pg.goto(url, wait_until="load", timeout=60000)
        pg.wait_for_timeout(1800)
        m = pg.evaluate(MEASURE_JS)
        title = pg.title()
        out = {"label": label, "path": path, "url": url, "title": title, "vw": m["vw"],
               "scrollW": m["scrollW"], "overflow": m["overflow"],
               "headerClippedCount": m["headerClippedCount"], "headerClipped": m["headerClipped"],
               "offenders": m["offenders"], "zoom": None,
               "console_errors": len(errs), "page_errors": len(perrs)}
        if do_zoom:
            pg.evaluate(ZOOM_INIT)
            pg.wait_for_timeout(200)
            z = pg.evaluate(MEASURE_JS)
            out["zoom"] = {"overflow": z["overflow"], "headerClippedCount": z["headerClippedCount"],
                           "headerClipped": z["headerClipped"], "offenders": z["offenders"]}
    except Exception as e:  # noqa
        out = {"label": label, "path": path, "url": url, "error": str(e)[:200],
               "overflow": 999, "headerClippedCount": 999}
    finally:
        ctx.close()
    out["ok"] = (out.get("error") is None and out["overflow"] == 0 and out["headerClippedCount"] == 0
                 and (out.get("zoom") is None or (out["zoom"]["overflow"] == 0 and out["zoom"]["headerClippedCount"] == 0)))
    return out


def main():
    ap = argparse.ArgumentParser(description="KAMF 390px 화면 고정 검수")
    ap.add_argument("--base", default="")
    ap.add_argument("--local", action="store_true")
    ap.add_argument("--json", default="")
    ap.add_argument("--no-zoom", action="store_true")
    ap.add_argument("--only", action="store_true", help="주요 6개 화면만 검사(EXTRA 제외)")
    args = ap.parse_args()

    httpd = None
    if args.local:
        httpd, base = start_local()
    else:
        base = args.base or "https://kamf.aidodo.kr"

    pages = list(PAGES) if args.only else (list(PAGES) + list(EXTRA_PAGES))
    results = []
    with sync_playwright() as pw:
        launch = {"executable_path": CHROME} if os.path.exists(CHROME) else {}
        browser = pw.chromium.launch(**launch)
        for label, path in pages:
            r = check_page(browser, base, label, path, do_zoom=not args.no_zoom)
            results.append(r)
        browser.close()
    if httpd:
        httpd.shutdown()

    print("=== KAMF 390px 화면 고정 검수 (%s) ===" % base)
    print("%-24s %10s %10s %10s %10s %s" % ("화면", "overflow", "헤더잘림", "줌1.3 overflow", "줌1.3 헤더", "결과"))
    bad = 0
    for r in results:
        if not r["ok"]:
            bad += 1
        z = r.get("zoom") or {}
        print("%-24s %10s %10s %10s %10s %s" % (
            r["label"], r["overflow"], r["headerClippedCount"], z.get("overflow", "-"),
            z.get("headerClippedCount", "-"), "OK" if r["ok"] else "FAIL"))
        if not r["ok"]:
            if r.get("error"):
                print("    error:", r["error"])
            for x in (r.get("headerClipped") or [])[:4]:
                print("    clipped:", x)
            for x in (r.get("offenders") or [])[:4]:
                print("    off:", x)
            for x in ((z.get("headerClipped") or [])[:4]):
                print("    zoom clipped:", x)
            for x in ((z.get("offenders") or [])[:4]):
                print("    zoom off:", x)
    print("결과: %d/%d OK · FAIL %d" % (len(results) - bad, len(results), bad))
    if args.json:
        json.dump({"base": base, "results": results}, open(args.json, "w"), ensure_ascii=False, indent=1)
        print("saved", args.json)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()

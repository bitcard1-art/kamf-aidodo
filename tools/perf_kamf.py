#!/usr/bin/env python3
"""KAMF 프론트 로딩·지도 렌더링 성능 측정 (2026-12-21).

usage: python3 tools/perf_kamf.py live|local <out.json> [port]
  env: LAT,LNG (지오로케이션 좌표; 기본 나트랑 12.2388,109.1967), SIZES=390x844,1440x900
측정:
  - FCP / LCP / DCL / load / longtask(total,max,count) / 전송 바이트·스크립트 수
  - 첫 화면 DOMContentLoaded까지 로드된 외부 스크립트 목록과 크기
  - 초기(3초) 네트워크 요청(특히 data/*.json) 목록
  - 지도 마커 클러스터 준비까지 걸린 시간, 마커·클러스터 수
  - '피자' 자동완성 요청 수(타이핑 중) · 후보 표시 시간
  - 콘솔 에러
"""
import json
import os
import sys
import threading
import time
from http.server import HTTPServer, SimpleHTTPRequestHandler

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MODE = sys.argv[1] if len(sys.argv) > 1 else "live"
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "tools", "perf_out.json")
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8794
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{PORT}"
LAT = float(os.environ.get("LAT", "12.2388"))
LNG = float(os.environ.get("LNG", "109.1967"))
SIZES = [s for s in os.environ.get("SIZES", "390x844,1440x900").split(",") if s]

INIT_JS = r"""
(() => {
  window.__perf = { longtasks: [], fcp: null, lcp: null, nav: null };
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__perf.longtasks.push({ start: e.startTime, dur: e.duration });
    }).observe({ type: 'longtask', buffered: true });
  } catch (e) {}
  try {
    new PerformanceObserver((l) => {
      const es = l.getEntries();
      if (es && es.length) window.__perf.fcp = es[es.length - 1].startTime;
    }).observe({ type: 'paint', buffered: true });
  } catch (e) {}
  try {
    new PerformanceObserver((l) => {
      const es = l.getEntries();
      if (es && es.length) window.__perf.lcp = es[es.length - 1].startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch (e) {}
  window.__reqs = [];
  try {
    const of = window.fetch;
    if (of) window.fetch = function (input, init) {
      const u = typeof input === 'string' ? input : (input && input.url) || '';
      window.__reqs.push({ url: u, t: performance.now(), kind: 'fetch' });
      return of.apply(this, arguments);
    };
  } catch (e) {}
})();
"""

RESULT_JS = r"""
() => {
  const p = window.__perf || {};
  const nav = performance.getEntriesByType('navigation')[0] || {};
  const res = performance.getEntriesByType('resource').map(r => ({
    name: r.name, type: r.initiatorType, start: Math.round(r.startTime), dur: Math.round(r.duration),
    transfer: r.transferSize || 0, enc: r.encodedBodySize || 0, decoded: r.decodedBodySize || 0
  }));
  const scripts = res.filter(r => /\.js(\?|$)/.test(r.name));
  const lts = p.longtasks || [];
  return {
    fcp: p.fcp, lcp: p.lcp,
    domInteractive: nav.domInteractive, dcl: nav.domContentLoadedEventEnd, load: nav.loadEventEnd,
    responseStart: nav.responseStart, responseEnd: nav.responseEnd,
    longtaskCount: lts.length,
    longtaskTotal: Math.round(lts.reduce((a, b) => a + b.dur, 0)),
    longtaskMax: Math.round(lts.reduce((a, b) => Math.max(a, b.dur), 0)),
    scripts: scripts.map(s => ({ name: s.name.replace(location.origin, ''), start: s.start, dur: s.dur, enc: s.enc })),
    scriptBytes: scripts.reduce((a, b) => a + b.enc, 0),
    resourcesAtLoad: res.length,
    dataRequests: res.filter(r => r.name.includes('/data/')).map(r => ({ name: r.name.replace(location.origin, ''), start: r.start, enc: r.enc })),
    fetchReqs: (window.__reqs || []).map(r => r.url),
    region: (window.KAMF_IKSAN && window.KAMF_IKSAN.region) ? window.KAMF_IKSAN.region() : null,
    regionName: (window.KAMF_IKSAN && window.KAMF_IKSAN.regionName) ? window.KAMF_IKSAN.regionName() : null,
    ikCount: (window.KAMF_IKSAN && window.KAMF_IKSAN.count) ? window.KAMF_IKSAN.count() : 0,
    markers: document.querySelectorAll('.leaflet-marker-icon').length,
    clusters: document.querySelectorAll('.marker-cluster').length,
    thumbs: Array.from(document.querySelectorAll('#ikGrid img')).filter(i => i.complete && i.naturalWidth > 0).length,
    cards: document.querySelectorAll('#ikGrid .ik-card').length
  };
}
"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    os.chdir(ROOT)
    srv = HTTPServer(("127.0.0.1", PORT), Quiet)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def run_one(pw, w, h):
    browser = pw.chromium.launch(args=["--no-sandbox"])
    ctx = browser.new_context(viewport={"width": w, "height": h}, geolocation={"latitude": LAT, "longitude": LNG},
                              permissions=["geolocation"], locale="ko-KR",
                              user_agent="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" if w <= 600 else None)
    page = ctx.new_page()
    page.add_init_script(INIT_JS)
    errors = []
    page.on("console", lambda m: errors.append("console:" + m.text[:200]) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append("pageerror:" + str(e)[:200]))
    reqs = []
    page.on("request", lambda r: reqs.append({"url": r.url, "t": round(time.time(), 3), "type": r.resource_type}))

    t0 = time.time()
    page.goto(BASE + "/", wait_until="load", timeout=60000)
    # wait for region to settle at NT and markers to render
    ready = False
    t_ready = None
    for _ in range(120):
        st = page.evaluate("() => ({r: window.KAMF_IKSAN && KAMF_IKSAN.ready && KAMF_IKSAN.ready(), reg: window.KAMF_IKSAN && KAMF_IKSAN.region && KAMF_IKSAN.region(), m: document.querySelectorAll('.leaflet-marker-icon').length})")
        if st.get("r") and st.get("reg") == "NT" and st.get("m", 0) > 0:
            ready = True
            t_ready = round((time.time() - t0) * 1000)
            break
        page.wait_for_timeout(250)
    page.wait_for_timeout(1200)
    res = page.evaluate(RESULT_JS)
    res["readyMs"] = t_ready

    # typing '피자' — measure requests to places-search and suggestion render
    page.evaluate("() => { window.__reqs = []; }")
    inp = page.locator("#dirSearch:visible").first
    if inp.count():
        inp.click()
        inp.type("피자", delay=120)
        page.wait_for_timeout(900)
        sg = page.evaluate("() => ({ rows: document.querySelectorAll('#dfSuggest .df-sg-row').length, visible: !!(document.querySelector('#dfSuggest') && !document.querySelector('#dfSuggest').hidden), req: (window.__reqs||[]).filter(r=>r.url.includes('places-search')).length, total: (window.__reqs||[]).filter(r=>r.url.includes('/api/')||r.url.includes('api.aidodo')).length })")
        res["suggest"] = sg
        # enter to run search
        inp.press("Enter")
        page.wait_for_timeout(1500)
        res["afterSearch"] = page.evaluate("() => ({ cards: document.querySelectorAll('#ikGrid .ik-card').length, thumbs: Array.from(document.querySelectorAll('#ikGrid img')).filter(i => i.complete && i.naturalWidth > 0).length, count: (document.getElementById('ikCount')||{}).textContent || '' })")
        # map drag/zoom interaction: count long tasks during 3 drags + 2 wheel zooms
        page.evaluate("() => { window.__perf.longtasks = []; }")
        box = page.locator("#dfMap").bounding_box()
        if box:
            cx, cy = box["x"] + box["width"] / 2, box["y"] + min(box["height"] / 2, 120)
            for i in range(3):
                page.mouse.move(cx, cy)
                page.mouse.down()
                page.mouse.move(cx - 70 - i * 10, cy - 35, steps=10)
                page.mouse.up()
                page.wait_for_timeout(90)
            for i in range(2):
                page.mouse.move(cx, cy)
                page.mouse.wheel(0, -120)
                page.wait_for_timeout(150)
            page.wait_for_timeout(400)
            lt = page.evaluate("() => window.__perf.longtasks.map(x => Math.round(x.dur))")
            res["drag"] = {"longtasks": lt, "count": len(lt), "max": max(lt) if lt else 0, "total": sum(lt)}
    res["errors"] = errors[:10]
    res["errorCount"] = len(errors)
    res["initialRequests"] = [r["url"].replace(BASE, "") for r in reqs if "kamf.aidodo" in r["url"] or r["url"].startswith("/")][:80]
    res["viewport"] = f"{w}x{h}"
    ctx.close()
    browser.close()
    return res


def main():
    srv = None
    if MODE == "local":
        srv = serve()
    out = []
    with sync_playwright() as pw:
        for s in SIZES:
            w, h = [int(x) for x in s.split("x")]
            out.append(run_one(pw, w, h))
    if srv:
        srv.shutdown()
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    for r in out:
        print(f"== {r['viewport']} region={r.get('region')} readyMs={r.get('readyMs')} FCP={round(r.get('fcp') or 0)} DCL={round(r.get('dcl') or 0)} load={round(r.get('load') or 0)}")
        print(f"   longtasks={r['longtaskCount']} total={r['longtaskTotal']}ms max={r['longtaskMax']}ms scriptBytes={r['scriptBytes']} scripts={len(r['scripts'])}")
        print(f"   cards={r['cards']} thumbs={r['thumbs']} markers={r['markers']} clusters={r['clusters']} errors={r['errorCount']}")
        print("   data:", [d["name"] for d in r["dataRequests"]])
        print("   suggest:", r.get("suggest"), "after:", r.get("afterSearch"))
        if r.get("errors"):
            print("   ERR:", r["errors"])


if __name__ == "__main__":
    main()

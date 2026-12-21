#!/usr/bin/env python3
"""KAMF 프론트 경량화 · 지도 · 검색 · 지연 로딩 · 푸터 명함 라이브 검증 (2026-12-21).

usage: python3 tools/qa_kamf_perf.py live|local [port]
"""
import json
import os
import sys
import threading
from http.server import HTTPServer, SimpleHTTPRequestHandler

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MODE = sys.argv[1] if len(sys.argv) > 1 else "live"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8798
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{PORT}"
LAZY = ["jsqr.min.js", "qrcode.min.js", "owner-crm.js", "owner-area.js", "pay-welfare.js", "flywheel.js"]


class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def run(pw, w, h):
    b = pw.chromium.launch(args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": w, "height": h},
                        geolocation={"latitude": 12.2388, "longitude": 109.1967},
                        permissions=["geolocation"], locale="ko-KR")
    p = ctx.new_page()
    errs, reqs = [], []
    p.on("console", lambda m: errs.append(m.text[:160]) if m.type == "error" else None)
    p.on("pageerror", lambda e: errs.append("PAGEERR:" + str(e)[:160]))
    p.on("request", lambda r: reqs.append(r.url))
    p.goto(BASE + "/", wait_until="load", timeout=60000)
    p.wait_for_timeout(3500)
    out = {"viewport": f"{w}x{h}"}
    out["loading"] = p.evaluate("""() => ({
      region: window.KAMF_IKSAN && KAMF_IKSAN.region && KAMF_IKSAN.region(),
      regionName: window.KAMF_IKSAN && KAMF_IKSAN.regionName && KAMF_IKSAN.regionName(),
      count: window.KAMF_IKSAN && KAMF_IKSAN.count && KAMF_IKSAN.count(),
      markers: document.querySelectorAll('.leaflet-marker-icon').length,
      clusters: document.querySelectorAll('.marker-cluster').length,
      cards: document.querySelectorAll('#ikGrid .ik-card').length,
      thumbsOk: Array.from(document.querySelectorAll('#ikGrid img')).filter(i => i.complete && i.naturalWidth > 0).length,
      thumbsThumb: Array.from(document.querySelectorAll('#ikGrid img')).filter(i => (i.currentSrc || i.src).includes('thumbs/')).length,
      lazyLoaded: performance.getEntriesByType('resource').map(r => r.name.split('?')[0]).filter(n => /jsqr|qrcode|owner-crm|owner-area|pay-welfare|flywheel/.test(n)),
      data: performance.getEntriesByType('resource').map(r => r.name).filter(n => n.includes('/data/')).map(n => n.split('/data/')[1]),
      mapCenter: window.KAMF_MAP_STATE ? window.KAMF_MAP_STATE() : null,
      mapZoom: window.KAMF_IKSAN && KAMF_IKSAN.mapZoom ? KAMF_IKSAN.mapZoom() : null
    })""")
    out["initialRequests11140"] = any("11140.json" in u for u in reqs)
    out["initialLazyRequests"] = [u.split("/")[-1].split("?")[0] for u in reqs if any(x in u for x in LAZY)]

    # drag & zoom
    box = p.locator("#dfMap").bounding_box()
    if box:
        cx, cy = box["x"] + box["width"] / 2, box["y"] + min(box["height"] / 2, 120)
        for i in range(2):
            p.mouse.move(cx, cy)
            p.mouse.down()
            p.mouse.move(cx - 60, cy - 30, steps=8)
            p.mouse.up()
            p.wait_for_timeout(120)
        p.mouse.move(cx, cy)
        p.mouse.wheel(0, -120)
        p.wait_for_timeout(400)
    out["afterDrag"] = p.evaluate("() => ({ center: window.KAMF_MAP_STATE ? KAMF_MAP_STATE() : null, markers: document.querySelectorAll('.leaflet-marker-icon').length })")

    # search autocomplete '피자'
    reqs.clear()
    inp = p.locator("#dirSearch:visible").first
    inp.click()
    inp.type("피자", delay=110)
    p.wait_for_timeout(1200)
    out["suggest"] = p.evaluate("""() => ({
      rows: document.querySelectorAll('#dfSuggest .df-sg-row').length,
      visible: !!(document.querySelector('#dfSuggest') && !document.querySelector('#dfSuggest').hidden),
      names: Array.from(document.querySelectorAll('#dfSuggest .df-sg-name')).slice(0, 4).map(e => e.textContent)
    })""")
    out["searchRequests"] = [u for u in reqs if "places-search" in u]
    inp.press("Enter")
    p.wait_for_timeout(1800)
    out["result"] = p.evaluate("""() => ({
      cards: document.querySelectorAll('#ikGrid .ik-card').length,
      count: (document.getElementById('ikCount') || {}).textContent || '',
      thumbs: Array.from(document.querySelectorAll('#ikGrid img')).filter(i => i.complete && i.naturalWidth > 0).length,
      thumbsThumb: Array.from(document.querySelectorAll('#ikGrid img')).filter(i => (i.currentSrc || i.src).includes('thumbs/')).length,
      pizzas: Array.from(document.querySelectorAll('#ikGrid .ik-card')).slice(0, 10).filter(c => /피자/.test(c.textContent)).length
    })""")
    # detail sheet: click a card's 'store info' button
    btn = p.locator("#ikGrid [data-ikopen]").first
    if btn.count():
        btn.click()
        p.wait_for_timeout(800)
        out["detail"] = p.evaluate("""() => {
          const box = document.querySelector('.df-dt-pills');
          const pills = box ? Array.from(box.querySelectorAll('.df-dt-pill')) : [];
          return {
            open: !!(document.getElementById('dfDetail') && !document.getElementById('dfDetail').hidden),
            text: (document.getElementById('dfDetail') && document.getElementById('dfDetail').textContent || '').replace(/\\s+/g,' ').slice(0, 80),
            img: document.querySelectorAll('#dfDetail img').length,
            pills: pills.map(a => { const r = a.getBoundingClientRect(); const t = a.querySelector('.df-dt-pill-t'); return { txt: a.textContent.trim(), left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width), ellipsis: t ? (t.scrollWidth > t.clientWidth + 1) : null }; }),
            pillsScrollW: box ? box.scrollWidth : null,
            pillsClientW: box ? box.clientWidth : null,
            vw: window.innerWidth,
            googleSearchGone: (document.getElementById('dfDetail') || {}).textContent ? !/구글 검색|Google Search|Google検索/.test(document.getElementById('dfDetail').textContent) : null
          };
        }""")
    # share modal on store page (qrcode lazy)
    p2 = ctx.new_page()
    errs2 = []
    p2.on("pageerror", lambda e: errs2.append("PAGEERR:" + str(e)[:160]))
    p2.goto(BASE + "/#store-seoul", wait_until="load", timeout=60000)
    p2.wait_for_timeout(1500)
    try:
        btn = p2.locator("[data-share]:visible").first
        if btn.count():
            btn.click()
            p2.wait_for_timeout(1500)
            out["share"] = p2.evaluate("""() => ({
              open: !!(document.getElementById('shareModal') && document.getElementById('shareModal').classList.contains('open')),
              qrSvg: !!document.querySelector('#shareQr svg'),
              qrcodeLoaded: typeof window.qrcode === 'function'
            })""")
        else:
            out["share"] = {"noBtn": True, "url": p2.url}
    except Exception as e:
        out["share"] = {"err": str(e)[:120]}
    out["storePageErrors"] = errs2
    p2.close()

    # lazy load remaining modules via QA hook
    out["lazy"] = p.evaluate("""async () => {
      const names = ['jsqr', 'qrcode', 'pay-welfare', 'flywheel', 'owner-area', 'owner-crm'];
      if (typeof window.KAMF_ENSURE_SCRIPT !== 'function') return { hook: false };
      await Promise.all(names.map(n => window.KAMF_ENSURE_SCRIPT(n)));
      return {
        hook: true,
        jsQR: typeof window.jsQR === 'function',
        qrcode: typeof window.qrcode === 'function',
        payWelfare: !!window.KAMF_PAY_WELFARE,
        flywheel: !!window.KAMF_FLYWHEEL,
        ownerArea: !!window.KAMF_OWNER_AREA,
        ownerCrm: !!window.KAMF_OWNER_CRM,
        ownerCrmRender: !!(window.KAMF_OWNER_CRM && typeof window.KAMF_OWNER_CRM.render === 'function'),
        areaRender: !!(window.KAMF_OWNER_AREA && typeof window.KAMF_OWNER_AREA.render === 'function'),
        payRender: !!(window.KAMF_PAY_WELFARE && typeof window.KAMF_PAY_WELFARE.render === 'function')
      };
    }""")
    # footer 7 sales cards
    out["footer"] = p.evaluate("""() => {
      const p = document.querySelector('.foot-sales');
      const as = p ? Array.from(p.querySelectorAll('a')).map(a => [a.textContent.trim(), a.getAttribute('href')]) : [];
      return { present: !!p, links: as.length, names: as.map(x => x[0]), sampleHref: as[0] ? as[0][1] : '' };
    }""")
    out["errors"] = errs
    # filter expected local CORS errors
    if MODE == "local":
        out["errors"] = [e for e in errs if "CORS" not in e and "ERR_FAILED" not in e]
    ctx.close()
    b.close()
    return out


def main():
    srv = None
    if MODE == "local":
        os.chdir(ROOT)
        srv = HTTPServer(("127.0.0.1", PORT), Q)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
    res = []
    with sync_playwright() as pw:
        for w, h in ((390, 844), (1440, 900)):
            res.append(run(pw, w, h))
    if srv:
        srv.shutdown()
    with open(os.path.join(ROOT, "tools", f"qa_perf_{MODE}.json"), "w", encoding="utf-8") as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    for r in res:
        print("==", r["viewport"])
        print("  loading:", json.dumps(r["loading"], ensure_ascii=False))
        print("  11140?", r["initialRequests11140"], "lazyReqs:", r["initialLazyRequests"])
        print("  afterDrag:", r["afterDrag"])
        print("  suggest:", r["suggest"], "searchReq:", len(r["searchRequests"]))
        print("  result:", r.get("result"))
        print("  detail:", r.get("detail"))
        print("  share:", r.get("share"))
        print("  lazy:", r.get("lazy"))
        print("  footer:", r.get("footer"))
        print("  errors:", r["errors"])


if __name__ == "__main__":
    main()

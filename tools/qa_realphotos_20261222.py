#!/usr/bin/env python3
"""KAMF 2026-12-22 — 첫 화면 3섹션 24장 실제 사진 교체 QA.

usage: python3 tools/qa_realphotos_20261222.py live|local [port]

검증(390×844 · locale ko-KR · GPS = Havana Nha Trang 12.2434355,109.1958304):
 1) #dfHome3 3섹션(주변 핫플 · 대표 명소 · 숙박시설) 카드 총 24장 (8+8+8)
 2) 24장 모두 assets/real-photos/*.jpg 사용 · naturalWidth>0 (깨짐 0) · 중복 URL 0 (24개 고유)
 3) 상세 헤더(df-dt-thumb)도 실제 사진 사용 — 핫플·명소·숙박 각 1곳
 4) 콘솔/페이지 에러 0
 5) 스크린샷 downloads/kamf-realphotos-top-390.png · downloads/kamf-realphotos-hotels-390.png
"""
import json, os, sys, threading, urllib.request
from functools import partial
from http.server import HTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8797
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{PORT}"
DL = "/workspace/downloads"
SHOT_TOP = os.path.join(DL, "kamf-realphotos-top-390.png")
SHOT_HOTELS = os.path.join(DL, "kamf-realphotos-hotels-390.png")
HAVANA = {"latitude": 12.2434355, "longitude": 109.1958304}


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def start_local():
    srv = HTTPServer(("127.0.0.1", PORT), partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def handle_api(route):
    req = route.request
    url = req.url
    try:
        if req.method == "GET":
            r = urllib.request.urlopen(url, timeout=60); body = r.read().decode()
        else:
            data = req.post_data_buffer or b""
            rq = urllib.request.Request(url, data=data, headers={"content-type": "application/json"}, method="POST")
            r = urllib.request.urlopen(rq, timeout=120); body = r.read().decode()
        route.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=body)
    except Exception:
        route.fulfill(status=502, content_type="application/json", headers={"access-control-allow-origin": "*"}, body='{"ok":false}')


WAIT_IMGS = """()=>{
  const imgs=[...document.querySelectorAll('#dfHome3 img')];
  imgs.forEach(im=>{ im.loading='eager'; if(!im.complete) im.setAttribute('loading','eager'); });
  return imgs.length;
}"""

CARDS_JS = """()=>{
  const out=[];
  document.querySelectorAll('#dfHome3 .df-h3').forEach(sec=>{
    const title=(sec.querySelector('.df-h3-h b')||{}).innerText||'';
    sec.querySelectorAll('.df-h3-c').forEach(c=>{
      const img=c.querySelector('img');
      out.push({section:title, kind:c.getAttribute('data-h3-kind'), idx:c.getAttribute('data-h3-idx'),
        name:(c.querySelector('.df-h3-n')||{}).innerText||'',
        src: img ? (img.getAttribute('src')||'') : '', cur: img ? (img.currentSrc||'') : '',
        nw: img ? img.naturalWidth : 0, nh: img ? img.naturalHeight : 0,
        fb: img ? img.getAttribute('data-fallback')||'' : ''});
    });
  });
  return out;
}"""

DETAIL_THUMB_JS = """()=>{
  const box=document.getElementById('dfDetail');
  if(!box || box.hidden) return null;
  const img=box.querySelector('.df-dt-thumb img');
  return {name:(box.querySelector('.df-dt-name')||{}).innerText||'', src: img?(img.getAttribute('src')||''):'', nw: img?img.naturalWidth:0};
}"""


def main():
    srv = start_local() if MODE == "local" else None
    report = {"mode": MODE, "asserts": {}}
    fails = []

    def check(name, ok, detail=""):
        report["asserts"][name] = {"ok": bool(ok), "detail": str(detail)[:600]}
        print(("PASS" if ok else "FAIL"), name, str(detail)[:300])
        if not ok: fails.append(name)

    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR",
                            geolocation=HAVANA, permissions=["geolocation"], device_scale_factor=2)
        if MODE == "local":
            for pat in ("**/v1/kamf/places-search**", "**/v1/kamf/place-analyze**", "**/v1/kamf/places-batch-score**"):
                ctx.route(pat, handle_api)
            ctx.route("**/v1/account/session**", lambda r: r.fulfill(status=200, content_type="application/json",
                headers={"access-control-allow-origin": "*"}, body='{"authenticated":false}'))
            ctx.route("**/v1/kamf/geoip**", lambda r: r.fulfill(status=200, content_type="application/json",
                headers={"access-control-allow-origin": "*"},
                body='{"ok":true,"lat":12.2434355,"lng":109.1958304,"city":"Nha Trang","country_code":"VN"}'))
        pg = ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append(m.type + ": " + m.text[:200]) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)[:300]))
        bad = []
        pg.on("response", lambda r: bad.append(f"{r.status} {r.url}") if r.status >= 400 and "/assets/real-photos/" in r.url else None)
        pg.goto(BASE + "/", wait_until="domcontentloaded")
        pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=90000)
        pg.wait_for_timeout(3500)
        try:
            pg.wait_for_function("()=>{const b=document.getElementById('dfHome3'); return b && !b.hidden && b.querySelectorAll('.df-h3-c').length>=24;}", timeout=15000)
        except Exception:
            pass
        n = pg.evaluate(WAIT_IMGS)
        pg.wait_for_timeout(2500)
        try:
            pg.wait_for_function("()=>{const i=[...document.querySelectorAll('#dfHome3 img')]; return i.length>=24 && i.every(x=>x.complete);}", timeout=12000)
        except Exception:
            pass
        cards = pg.evaluate(CARDS_JS)
        report["cards"] = cards
        print("cards:", len(cards))
        for c in cards:
            print("  ", c["kind"], c["name"], "|", c["src"], "| nw", c["nw"], "x", c["nh"], "| fb", c["fb"])
        srcs = [c["src"] for c in cards]
        real = [s for s in srcs if s.startswith("assets/real-photos/")]
        check("home3-24-cards", len(cards) == 24, f"n={len(cards)}")
        check("home3-all-real-photos", len(real) == 24 and all(os.path.exists(os.path.join(ROOT, s)) for s in real),
              f"real={len(real)} missing={[s for s in real if not os.path.exists(os.path.join(ROOT, s))]}")
        check("home3-photos-load-no-broken", all(c["nw"] > 0 and c["nh"] > 0 and not c["fb"] for c in cards),
              f"broken={[(c['name'], c['nw'], c['fb']) for c in cards if c['nw'] <= 0 or c['fb']]}")
        check("home3-unique-24-photos", len(set(srcs)) == 24 and len(set(real)) == 24, f"unique={len(set(srcs))}")
        check("home3-no-http-4xx-photos", len(bad) == 0, ", ".join(bad[:5]))
        by_sec = {}
        for c in cards:
            by_sec.setdefault(c["section"], []).append(c)
        check("home3-3-sections-8-each", len(by_sec) == 3 and all(len(v) == 8 for v in by_sec.values()),
              {k: len(v) for k, v in by_sec.items()})

        # screenshots
        os.makedirs(DL, exist_ok=True)
        pg.evaluate("()=>{const b=document.getElementById('dfHome3'); const r=b.getBoundingClientRect(); window.scrollTo(0, window.scrollY + r.top - 60);}")
        pg.wait_for_timeout(500)
        pg.screenshot(path=SHOT_TOP)
        pg.evaluate("()=>{const s=[...document.querySelectorAll('#dfHome3 .df-h3')].pop(); const r=s.getBoundingClientRect(); window.scrollTo(0, window.scrollY + r.top - 70); const row=s.querySelector('.df-h3-row'); if(row) row.scrollLeft=row.scrollWidth;}")
        pg.wait_for_timeout(500)
        pg.screenshot(path=SHOT_HOTELS)
        report["shots"] = [SHOT_TOP, SHOT_HOTELS]
        pg.evaluate("()=>window.scrollTo(0,0)")
        pg.wait_for_timeout(300)

        # detail header photos — hot, lmk, stay
        def open_first(kind):
            pg.evaluate(f"()=>{{const c=document.querySelector('#dfHome3 [data-h3-kind=\"{kind}\"]'); if(c) c.click();}}")
            pg.wait_for_timeout(2600)
            d = pg.evaluate(DETAIL_THUMB_JS)
            if d and d.get("nw", 0) == 0:
                pg.wait_for_timeout(1500); d = pg.evaluate(DETAIL_THUMB_JS)
            print("detail", kind, d)
            return d or {}
        d_hot = open_first("hot")
        check("detail-hot-header-real-photo", d_hot.get("src", "").startswith("assets/real-photos/") and d_hot.get("nw", 0) > 0, json.dumps(d_hot, ensure_ascii=False))
        if d_hot.get("src") is not None:
            pg.click("#dfDetail [data-dtclose]"); pg.wait_for_timeout(1000)
        d_lmk = open_first("lmk")
        check("detail-lmk-header-real-photo", d_lmk.get("src", "").startswith("assets/real-photos/") and d_lmk.get("nw", 0) > 0, json.dumps(d_lmk, ensure_ascii=False))
        pg.click("#dfDetail [data-dtclose]"); pg.wait_for_timeout(1000)
        d_stay = open_first("stay")
        check("detail-stay-header-real-photo", d_stay.get("src", "").startswith("assets/real-photos/") and d_stay.get("nw", 0) > 0, json.dumps(d_stay, ensure_ascii=False))
        pg.click("#dfDetail [data-dtclose]"); pg.wait_for_timeout(1000)

        live_errs = [e for e in errs if not (MODE == "local" and ("CORS" in e or "ERR_FAILED" in e or "ERR_CONNECTION_REFUSED" in e or "account-widget" in e or "AbortError" in e))]
        report["console"] = {"total": len(errs), "errors": live_errs[:6]}
        check("console-errors-0", len(live_errs) == 0, json.dumps(live_errs[:5], ensure_ascii=False))
        ctx.close(); b.close()
    if srv: srv.shutdown()
    report["fails"] = fails
    print("RESULT", "PASS" if not fails else "FAIL", "fails=" + ",".join(fails))
    json.dump(report, open("/workspace/work/kamf-aidodo/tools/qa_realphotos_result.json", "w"), ensure_ascii=False, indent=1)
    sys.exit(0 if not fails else 1)


if __name__ == "__main__":
    main()

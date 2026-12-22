#!/usr/bin/env python3
"""KAMF 2026-12-22 (73차) — Chivas 상세 미확인 타일·오매칭 Google 평점 제거 QA.

usage: python3 tools/qa_chivas_clean_20261222.py live|local [port]

검증(390×844 · locale ko-KR · GPS = Havana Nha Trang 12.2434355,109.1958304):
 1) 'Chivas' 상세 (place_id 없는 OSM 매장 · 오매칭 Google 저신뢰 매칭):
    · 헤더 평점 없음 · .df-dt-rec / .df-dt-rates / .df-dt-rev 빈 카드 없음
    · 'NAVER'·'Kakao' 알약 버튼 없음(해외 매장) · 알약은 [📍 지도에서 위치 보기][🔗 공유] 2개
    · 첫 알약 href = 좌표 핀(query=12.2413853,109.1946835) · query_place_id 없음
    · 본문에 '미확인'·'리뷰 0'·오매칭 평점(4.7/4.3/144/62) 없음
    · 보조 링크 '구글에서 이름으로 찾아보기' 유지 · 스크린샷 /workspace/downloads/kamf-chivas-clean-390.png
 2) 'Cà Phê 40' 상세 (검증된 place_id 보유) 회귀:
    · 헤더 ★ 4.3 (6) · .df-dt-rc.google 타일 ★ 4.3 · 리뷰 6 (다른 타일 없음)
    · Google 타일 href == 상단 알약 href == /maps/search?api=1&query=…&query_place_id=ChIJw3ge7YBncDERTBR7Sl_ED5M
    · 알약 4개(해외지만 국내와 무관하게 네이버·카카오 숨김 — 해외라 2개: 구글 지도·공유)
 3) 'Hai sam kho 36 tran phu' 상세 (다른 오매칭 사례) — 오매칭 Google ★3.3(217) 없음
 4) 국내 매장(서울) 상세 — 네이버·카카오 알약 유지(숨김은 해외만)
 5) 콘솔/페이지 에러 0.
"""
import json
import os
import sys
import threading
import urllib.request
from functools import partial
from http.server import HTTPServer, SimpleHTTPRequestHandler

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8784
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{PORT}"
DL = "/workspace/downloads"
SHOT = os.path.join(DL, "kamf-chivas-clean-390.png")
SHOT_40 = os.path.join(DL, "kamf-caphe40-clean-390.png")
HAVANA = {"latitude": 12.2434355, "longitude": 109.1958304}
SEOUL = {"latitude": 37.5665, "longitude": 126.9780}
CHIVAS_COORD = "12.2413853%2C109.1946835"
CAFE40_PID = "ChIJw3ge7YBncDERTBR7Sl_ED5M"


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
            r = urllib.request.urlopen(url, timeout=60)
            body = r.read().decode()
        else:
            data = req.post_data_buffer or b""
            rq = urllib.request.Request(url, data=data, headers={"content-type": "application/json"}, method="POST")
            r = urllib.request.urlopen(rq, timeout=120)
            body = r.read().decode()
        route.fulfill(status=200, content_type="application/json",
                      headers={"access-control-allow-origin": "*"}, body=body)
    except Exception as e:
        print("  [api proxy err]", url[:110], e)
        route.fulfill(status=502, content_type="application/json",
                      headers={"access-control-allow-origin": "*"}, body='{"ok":false}')


def new_ctx(b, coord):
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR",
                        geolocation=coord, permissions=["geolocation"])
    if MODE == "local":
        for pat in ("**/v1/kamf/places-search**", "**/v1/kamf/place-analyze**", "**/v1/kamf/places-batch-score**"):
            ctx.route(pat, handle_api)
        ctx.route("**/v1/account/session**", lambda r: r.fulfill(
            status=200, content_type="application/json",
            headers={"access-control-allow-origin": "*"}, body='{"authenticated":false}'))
        ctx.route("**/v1/kamf/geoip**", lambda r: r.fulfill(
            status=200, content_type="application/json",
            headers={"access-control-allow-origin": "*"},
            body=json.dumps({"ok": True, "lat": coord["latitude"], "lng": coord["longitude"],
                             "city": "Nha Trang" if coord is HAVANA else "Seoul", "country_code": "VN" if coord is HAVANA else "KR"})))
    return ctx


def wait_queries(pg, timeout=45000):
    try:
        pg.wait_for_function("()=>{const s=window.KAMF_IKSAN.batchState().state; return s==='done'||s==='defer'||s==='err';}", timeout=timeout)
    except Exception:
        pass
    try:
        pg.wait_for_function("()=>{const b=document.getElementById('ikGp'); if(!b) return true; return b.hidden || b.getAttribute('aria-busy')!=='true';}", timeout=timeout)
    except Exception:
        pass
    pg.wait_for_timeout(500)


def search_all(pg, term):
    pg.fill("#dirSearch", term)
    pg.wait_for_timeout(800)
    try:
        pg.wait_for_selector("#dfSuggest [data-sg-all]", timeout=8000)
        pg.click("#dfSuggest [data-sg-all]")
    except Exception:
        pg.keyboard.press("Enter")
    pg.wait_for_timeout(1000)
    wait_queries(pg)


def detail_info(pg):
    return pg.evaluate("""()=>{
      const d=document.getElementById('dfDetail');
      const txt=(d||{}).innerText||'';
      return {
        on: !!(d && !d.hidden),
        name: (document.querySelector('#dfDetail .df-dt-name')||{}).innerText||'',
        headRate: (document.querySelector('#dfDetail .df-dt-rate')||{}).innerText||'',
        headRateHidden: (function(){const e=document.querySelector('#dfDetail .df-dt-rate'); return !e || e.hidden || !(e.innerText||'').trim();})(),
        pills: [...document.querySelectorAll('#dfDetail .df-dt-pill')].map(a=>({t:a.innerText.replace(/\\n/g,' ').trim(), h:a.getAttribute('href')||''})),
        gnamesub: (document.querySelector('#dfDetail .df-dt-gnamesub')||{}).innerText||'',
        gnamesubHref: (function(){const a=document.querySelector('#dfDetail .df-dt-gnamesub a'); return a?a.href:'';})(),
        rec: (document.querySelector('#dfDetail .df-dt-rec')||{}).innerText||'',
        recExists: !!document.querySelector('#dfDetail .df-dt-rec'),
        ratesGridExists: !!document.querySelector('#dfDetail .df-dt-rates'),
        tiles: [...document.querySelectorAll('#dfDetail .df-dt-rc')].map(a=>({c:a.className, t:a.innerText.replace(/\\n/g,' ').trim(), h:a.getAttribute('href')||''})),
        reviewExists: !!document.querySelector('#dfDetail .df-dt-rev'),
        liveText: (document.querySelector('#dfDetail .df-dt-live')||{}).innerText||'',
        text: txt,
        overflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
      };
    }""")


def main():
    srv = start_local() if MODE == "local" else None
    report = {"mode": MODE, "asserts": {}, "console": {}}
    fails = []

    def check(name, ok, detail=""):
        report["asserts"][name] = {"ok": bool(ok), "detail": str(detail)[:400]}
        print(("PASS" if ok else "FAIL"), name, str(detail)[:240])
        if not ok:
            fails.append(name)

    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=["--no-sandbox"])
        ctx = new_ctx(b, HAVANA)
        pg = ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append(m.type + ": " + m.text[:200]) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)[:300]))
        pg.goto(BASE + "/", wait_until="domcontentloaded")
        pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=90000)
        pg.wait_for_timeout(3000)

        # ── 1) Chivas 상세 ──
        search_all(pg, "Chivas")
        cards = pg.evaluate("""()=>[...document.querySelectorAll('.ik-gp-card')].map(c=>({i:c.getAttribute('data-gp-idx'), n:((c.querySelector('.ik-name')||{}).innerText||'').trim(), s:(c.querySelector('.ik-gp-src')||{}).innerText||''}))""")
        idx = next((c["i"] for c in cards if c["n"] == "Chivas"), None)
        report["chivas_card"] = next((c for c in cards if c["n"] == "Chivas"), None)
        check("chivas-card-found", idx is not None, str(cards[:6]))
        check("chivas-card-no-rating", report["chivas_card"] is not None and not report["chivas_card"].get("s"), str(report["chivas_card"]))
        if idx is not None:
            pg.click('.ik-gp-card[data-gp-idx="%s"]' % idx)
            pg.wait_for_timeout(2800)
            det = detail_info(pg)
            report["chivas_detail"] = {k: det[k] for k in ("on", "name", "headRate", "headRateHidden", "pills", "gnamesub", "recExists", "ratesGridExists", "reviewExists", "liveText", "overflow")}
            print("CHIVAS DETAIL:", json.dumps(report["chivas_detail"], ensure_ascii=False))
            t = det["text"]
            check("chivas-detail-on", det["on"] and det["name"] == "Chivas", det["name"])
            check("chivas-no-head-rate", det["headRateHidden"], det["headRate"])
            check("chivas-no-empty-cards", (not det["recExists"]) and (not det["ratesGridExists"]) and (not det["reviewExists"]),
                  f"rec={det['recExists']} grid={det['ratesGridExists']} rev={det['reviewExists']}")
            check("chivas-no-unverified-text", ("미확인" not in t) and ("리뷰 0" not in t), det["liveText"][:80])
            check("chivas-no-wrong-google-rating", (not any(x in t for x in ("★ 4.7", "★ 4.3", "★ 3.3", "리뷰 62", "리뷰 144", "리뷰 217"))), t[:120].replace("\n", " | "))
            pill_ts = [x["t"] for x in det["pills"]]
            check("chivas-no-naver-kakao-pills", (len(det["pills"]) == 2) and (not any(("네이버" in x or "카카오" in x) for x in pill_ts)), str(pill_ts))
            check("chivas-pill-label-honest", any("지도에서 위치 보기" in x for x in pill_ts), str(pill_ts))
            gpill = next((x["h"] for x in det["pills"] if "google.com/maps" in x["h"]), "")
            check("chivas-coord-pin-href", (CHIVAS_COORD in gpill) and ("query_place_id" not in gpill), gpill)
            check("chivas-name-search-secondary", ("Chivas" in det["gnamesubHref"]) and ("구글에서 이름으로 찾아보기" in det["gnamesub"]), det["gnamesubHref"][:110])
            check("chivas-no-overflow", det["overflow"] == 0, det["overflow"])
            pg.screenshot(path=SHOT)
            report["shot_chivas"] = SHOT
            pg.click("#dfDetail [data-dtclose]")
            pg.wait_for_timeout(700)

        # ── 2) Cà Phê 40 상세 (검증된 place_id 회귀) ──
        search_all(pg, "Cà Phê 40")
        cx = pg.evaluate("""()=>[...document.querySelectorAll('#ikGrid .ik-card')].map(c=>({i:c.getAttribute('data-ikid')||'', n:((c.querySelector('.ik-name')||{}).innerText||'').trim()}))""")
        c40 = next((c for c in cx if c["n"] == "Cà Phê 40"), None) or next((c for c in cx if "cà phê 40" in c["n"].lower()), None)
        check("cafe40-card-found", c40 is not None, str([c["n"] for c in cx[:5]]))
        if c40:
            pg.evaluate("(id)=>{const c=document.querySelector('#ikGrid .ik-card[data-ikid=\"'+id+'\"]'); if(c) c.click();}", c40["i"])
            pg.wait_for_timeout(2500)
            d40 = detail_info(pg)
            report["cafe40_detail"] = {k: d40[k] for k in ("on", "name", "headRate", "headRateHidden", "pills", "gnamesub", "rec", "tiles", "liveText", "overflow")}
            print("CAFE40 DETAIL:", json.dumps(report["cafe40_detail"], ensure_ascii=False))
            check("cafe40-detail-on", d40["on"] and "Cà Phê 40" in d40["name"], d40["name"])
            check("cafe40-head-rate", ("4.3" in d40["headRate"]) and ("6" in d40["headRate"]), d40["headRate"])
            check("cafe40-rec-google-4.3", ("4.3" in d40["rec"]) and ("Google" in d40["rec"]), d40["rec"][:60])
            g40 = next((x for x in d40["tiles"] if " google" in x["c"] or x["c"].endswith("google")), None)
            check("cafe40-google-tile", bool(g40) and ("4.3" in g40["t"]) and ("6" in g40["t"]), g40["t"] if g40 else "none")
            check("cafe40-only-google-tile", len(d40["tiles"]) == 1, str([x["c"] for x in d40["tiles"]]))
            pill40 = next((x for x in d40["pills"] if "google.com/maps" in x["h"]), None)
            check("cafe40-pill-google-direct", bool(pill40) and (CAFE40_PID in pill40["h"]) and ("구글 지도" in pill40["t"]), pill40["h"] if pill40 else "none")
            check("cafe40-tile-href-equals-pill", bool(g40) and bool(pill40) and g40["h"] == pill40["h"], (g40 or {}).get("h", "")[:80])
            check("cafe40-ext-hides-naver-kakao", len(d40["pills"]) == 2 and not any(("네이버" in x["t"] or "카카오" in x["t"]) for x in d40["pills"]), str([x["t"] for x in d40["pills"]]))
            os.makedirs(DL, exist_ok=True)
            pg.screenshot(path=SHOT_40)
            report["shot_cafe40"] = SHOT_40
            pg.click("#dfDetail [data-dtclose]")
            pg.wait_for_timeout(700)

        # ── 3) Hai sam kho (다른 오매칭 사례) ──
        search_all(pg, "Hai sam kho")
        cx2 = pg.evaluate("""()=>[...document.querySelectorAll('#ikGrid .ik-card')].map(c=>({i:c.getAttribute('data-ikid')||'', n:((c.querySelector('.ik-name')||{}).innerText||'').trim()}))""")
        hai = next((c for c in cx2 if "hai sam kho" in c["n"].lower()), None)
        check("hai-card-found", hai is not None, str([c["n"] for c in cx2[:5]]))
        if hai:
            pg.evaluate("(id)=>{const c=document.querySelector('#ikGrid .ik-card[data-ikid=\"'+id+'\"]'); if(c) c.click();}", hai["i"])
            pg.wait_for_timeout(2500)
            dh = detail_info(pg)
            report["hai_detail"] = {k: dh[k] for k in ("on", "name", "headRate", "headRateHidden", "pills", "recExists", "ratesGridExists", "reviewExists", "liveText")}
            print("HAI DETAIL:", json.dumps(report["hai_detail"], ensure_ascii=False))
            check("hai-no-wrong-google-rating", (not any(x in dh["text"] for x in ("★ 3.3", "★ 4.", "217", "미확인", "리뷰 0"))), dh["liveText"][:100])
            check("hai-no-empty-cards", (not dh["recExists"]) and (not dh["ratesGridExists"]) and (not dh["reviewExists"]), "ok")
            pg.click("#dfDetail [data-dtclose]")
            pg.wait_for_timeout(700)

        live_errs = [e for e in errs if not (MODE == "local" and ("CORS" in e or "ERR_FAILED" in e or "ERR_CONNECTION_REFUSED" in e or "account-widget" in e))]
        report["console"]["main"] = {"total": len(errs), "errors": live_errs[:5]}
        check("console-errors-0-main", len(live_errs) == 0, json.dumps(live_errs[:5], ensure_ascii=False))
        ctx.close()

        # ── 4) 국내 매장(서울) 상세 — 네이버·카카오 알약 유지 ──
        ctx2 = new_ctx(b, SEOUL)
        pg2 = ctx2.new_page()
        errs2 = []
        pg2.on("console", lambda m: errs2.append(m.type + ": " + m.text[:200]) if m.type == "error" else None)
        pg2.on("pageerror", lambda e: errs2.append("pageerror: " + str(e)[:300]))
        pg2.goto(BASE + "/", wait_until="domcontentloaded")
        pg2.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=90000)
        pg2.wait_for_timeout(3000)
        pg2.evaluate("()=>{const c=document.querySelector('#ikGrid .ik-card'); if(c) c.click();}")
        pg2.wait_for_timeout(2500)
        dkc = detail_info(pg2)
        report["seoul_detail"] = {k: dkc[k] for k in ("on", "name", "pills", "overflow")}
        print("SEOUL DETAIL:", json.dumps(report["seoul_detail"], ensure_ascii=False))
        pill_ts2 = [x["t"] for x in dkc["pills"]]
        check("seoul-detail-on", dkc["on"], dkc["name"])
        check("seoul-naver-kakao-pills-kept", any("네이버" in x for x in pill_ts2) and any("카카오" in x for x in pill_ts2), str(pill_ts2))
        live_errs2 = [e for e in errs2 if not (MODE == "local" and ("CORS" in e or "ERR_FAILED" in e or "ERR_CONNECTION_REFUSED" in e or "account-widget" in e))]
        report["console"]["seoul"] = {"total": len(errs2), "errors": live_errs2[:5]}
        check("console-errors-0-seoul", len(live_errs2) == 0, json.dumps(live_errs2[:5], ensure_ascii=False))
        ctx2.close()
        b.close()
    if srv:
        srv.shutdown()
    report["fails"] = fails
    print("REPORT_JSON", json.dumps(report, ensure_ascii=False))
    print("RESULT", "PASS" if not fails else "FAIL", "fails=" + ",".join(fails))
    sys.exit(0 if not fails else 1)


if __name__ == "__main__":
    main()

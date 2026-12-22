#!/usr/bin/env python3
"""P0-3 딥링크 회귀 테스트 (2026-12-22) — Playwright 로 실제 페이지의 링크 생성 함수를 직접 호출해 확인한다.

  1) 진짜 Google place_id(ChIJ…) 가 있으면  → /maps/search/?api=1&query=<상호>&query_place_id=<pid>
  2) 내부 id(osmnode…)·없음 → 무시하고 좌표 query=<lat>,<lng> (place_id 없는 매장은 좌표 핀 우선 — 2026-12-22 의장 지시)
  3) 좌표도 없으면 → 이름+주소.  이름 찾기(googleNameSearchHref)는 보조 링크로 따로 있다.
  4) 지도 버튼(googleMapsHref)과 메뉴·영업정보 버튼(googleSearchHref)은 같은 매장 링크를 공유한다.

usage: python3 tools/test_deeplink_regression.py local|live [port]
"""
import json
import os
import sys
import threading
from functools import partial
from http.server import HTTPServer, SimpleHTTPRequestHandler

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8781
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{PORT}"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def start_local():
    srv = HTTPServer(("127.0.0.1", PORT), partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


CASES = [
    # 1) 진짜 ChIJ place_id → query_place_id 고정
    {"id": "case1-chij-ik", "fn": "ik",
     "it": {"name": "Cà Phê 40", "addr": "Nha Trang", "lat": 12.2501717, "lng": 109.1895462,
            "google_place_id": "ChIJw3ge7YBncDERTBR7Sl_ED5M"},
     "must": ["/maps/search/?api=1", "query=C%C3%A0%20Ph%C3%AA%2040",
              "query_place_id=ChIJw3ge7YBncDERTBR7Sl_ED5M"],
     "must_not": ["query=12.25"]},
    {"id": "case1-chij-gp", "fn": "gp",
     "it": {"name": "Cà Phê 40", "address": "40 Đ. Yết Kiêu, Nha Trang", "lat": 12.2501717, "lng": 109.1895462,
            "google_place_id": "ChIJw3ge7YBncDERTBR7Sl_ED5M"},
     "must": ["query_place_id=ChIJw3ge7YBncDERTBR7Sl_ED5M", "query=C%C3%A0%20Ph%C3%AA%2040"],
     "must_not": ["query=12.25"]},
    # 2) 가짜 내부 id(osmnode…)는 무시 → 4자 이하/숫자 상호는 좌표 query=<lat>,<lng>
    {"id": "case2-osmnode-40-ik", "fn": "ik",
     "it": {"name": "40", "addr": "Nha Trang", "lat": 12.2501717, "lng": 109.1895462,
            "google_place_id": "osmnode7163175498"},
     "must": ["query=12.2501717%2C109.1895462", "api=1"],
     "must_not": ["query_place_id", "query=40"]},
    {"id": "case2-osmnode-ateo-gp", "fn": "gp",
     "it": {"name": "A.teo", "address": "Nha Trang", "lat": 12.2435559, "lng": 109.1918159,
            "google_place_id": "osmnode14266774501"},
     "must": ["query=12.2435559%2C109.1918159"],
     "must_not": ["query_place_id", "query=A.teo"]},
    {"id": "case2-short-name-noPid-ik", "fn": "ik",
     "it": {"name": "A.teo", "addr": "Nha Trang", "lat": 12.2435559, "lng": 109.1918159},
     "must": ["query=12.2435559%2C109.1918159"], "must_not": ["query_place_id"]},
    # 3) 좌표 없음 → 이름+주소 / 좌표 있으면 place_id 없이는 좌표 핀(이름 찾기는 보조 링크)
    {"id": "case3-no-coord", "fn": "ik",
     "it": {"name": "Some Long Name Place", "addr": "123 Main St"},
     "must": ["query=Some%20Long%20Name%20Place%20123%20Main%20St"], "must_not": ["query_place_id"]},
    {"id": "case3-coord-pin", "fn": "ik",
     "it": {"name": "Aaron Hotel in Nha Trang", "addr": "16/1, Nha Trang", "lat": 12.2359581, "lng": 109.1948441},
     "must": ["query=12.2359581%2C109.1948441"],
     "must_not": ["query_place_id", "Aaron"]},
]

# 이름 찾기 보조 링크 — place_id 없는 매장을 상호+주소로 찾는다(지도 버튼과 달리 텍스트 검색)
NAME_CASE = {"id": "name-search-secondary", "it": {"name": "Hai sam kho 36 tran phu", "addr": "Nha Trang", "lat": 12.2440631, "lng": 109.1962554},
             "must": ["query=Hai%20sam%20kho%2036%20tran%20phu%20Nha%20Trang"]}


def main():
    srv = start_local() if MODE == "local" else None
    fails = []
    out = []
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR")
        if MODE == "local":
            ctx.route("**/v1/account/session**", lambda r: r.fulfill(
                status=200, content_type="application/json",
                headers={"access-control-allow-origin": "*"}, body='{"authenticated":false}'))
            ctx.route("**/v1/kamf/geoip**", lambda r: r.fulfill(
                status=200, content_type="application/json",
                headers={"access-control-allow-origin": "*"}, body='{"ok":false}'))
        pg = ctx.new_page()
        pg.goto(BASE + "/?region=NT", wait_until="domcontentloaded")
        pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=90000)
        pg.wait_for_timeout(800)

        for c in CASES:
            fn = c["fn"]
            it = c["it"]
            if fn == "ik":
                href = pg.evaluate("(it)=>window.KAMF_IKSAN.googleMapsHref(it)", it)
                href2 = pg.evaluate("(it)=>window.KAMF_IKSAN.googleSearchHref(it)", it)
            else:
                href = pg.evaluate("(it)=>window.KAMF_LINK_TEST.gpMapsHref(it)", it)
                href2 = pg.evaluate("(it)=>window.KAMF_LINK_TEST.gpSearchHref(it)", it)
            ok = all(m in href for m in c["must"]) and not any(m in href for m in c["must_not"]) and href == href2
            out.append({"id": c["id"], "href": href, "sameForBothButtons": href == href2, "ok": ok})
            print(("PASS" if ok else "FAIL"), c["id"], href)
            if not ok:
                fails.append(c["id"])

        # 4) 실제 데이터 레코드(나트랑 40·Bò Né A.TÈO·77 Hoàng Diệu·A'memoir) — 진짜 place_id는 ChIJ… 만 통과
        nhref = pg.evaluate("(it)=>window.KAMF_IKSAN.googleNameSearchHref(it)", NAME_CASE["it"])
        nok = all(m in nhref for m in NAME_CASE["must"])
        print(("PASS" if nok else "FAIL"), NAME_CASE["id"], nhref)
        out.append({"id": NAME_CASE["id"], "href": nhref, "ok": nok})
        if not nok:
            fails.append(NAME_CASE["id"])
        ids = pg.evaluate("""()=>{
          const g = window.KAMF_LINK_TEST.gpValidPlaceId;
          return { chij: g('ChIJw3ge7YBncDERTBR7Sl_ED5M'), osm: g('osmnode14266774501'), empty: g('') };
        }""")
        ok = ids["chij"] is True and ids["osm"] is False and ids["empty"] is False
        print(("PASS" if ok else "FAIL"), "valid-place-id-format", json.dumps(ids))
        if not ok:
            fails.append("valid-place-id-format")
        out.append({"id": "valid-place-id-format", "ids": ids, "ok": ok})
        ctx.close()
        b.close()
    if srv:
        srv.shutdown()
    print("RESULT", "PASS" if not fails else "FAIL", len(out), "checks", ("fails=" + ",".join(fails)) if fails else "")
    sys.exit(0 if not fails else 1)


if __name__ == "__main__":
    main()

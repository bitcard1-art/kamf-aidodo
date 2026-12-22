#!/usr/bin/env python3
"""KAMF 뒤로 가기(popstate) 스택 + 기본 첫 화면 정렬(랜드마크·거리) Playwright 검증 (2026-12-22).

usage: python3 tools/qa_back_default.py local|live [port]

390x844 모바일 뷰포트에서
 1) 첫 화면 → 검색 → 매장 상세 → go_back() → 검색 결과 유지 → go_back() → 첫 화면 유지 → go_back() → 사이트 이탈
 2) 자동완성 후보 → 상세 → go_back() → 검색 결과 유지 → go_back() → 첫 화면
 3) ☰ 드로어 → go_back() → 닫힘(사이트 유지)
 4) 나트랑 하바나 호텔 GPS · 나트랑 중심 GPS · 좌표 없음 각각 첫 화면 상위 5곳
를 실측한다.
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
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8799
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{PORT}"

HAVANA = (12.2434355, 109.1958304)
CENTER = (12.2388, 109.1967)


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def start_local():
    h = partial(Quiet, directory=ROOT)
    srv = HTTPServer(("127.0.0.1", PORT), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def new_page(b, coord=None, grant=True, region_query="", stub_ip=True):
    args = {"viewport": {"width": 390, "height": 844}, "locale": "ko-KR"}
    if coord:
        args["geolocation"] = {"latitude": coord[0], "longitude": coord[1]}
        if grant:
            args["permissions"] = ["geolocation"]
    ctx = b.new_context(**args)
    if MODE != "live":
        # 로컬 정적 서버에서는 통합 계정 위젯이 CORS 로 막히므로(실서비스 아님) 세션 응답만 흉내 낸다.
        ctx.route("**/v1/account/session**", lambda r: r.fulfill(
            status=200, content_type="application/json",
            headers={"access-control-allow-origin": "*"}, body='{"authenticated":false}'))
    if stub_ip and MODE != "live":
        j = {"ok": True, "lat": coord[0], "lng": coord[1], "city": "Nha Trang", "country_code": "VN", "source": "ip-api"} if coord else {"ok": False}
        ctx.route("**/v1/kamf/geoip*", lambda r: r.fulfill(
            status=200, content_type="application/json",
            headers={"access-control-allow-origin": "*"}, body=json.dumps(j)))
        if not coord:
            ctx.route("**/ipwho.is/**", lambda r: r.fulfill(
                status=200, content_type="application/json",
                headers={"access-control-allow-origin": "*"}, body='{"success": false}'))
    pg = ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append(m.type + ": " + m.text[:180]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    return ctx, pg, errs


def wait_ready(pg):
    pg.goto(BASE + "/", wait_until="domcontentloaded")
    pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=90000)
    pg.wait_for_timeout(3200)


def top_cards(pg, n=5):
    return pg.evaluate("(n)=>[...document.querySelectorAll('#ikGrid .ik-card')].slice(0,n).map(c=>{const nm=c.querySelector('.ik-name');const cat=c.querySelector('.ik-cat-inline');return (nm?nm.textContent.trim():'')+' | '+(cat?cat.textContent.trim():'');})", n)


def snapshot(pg):
    return pg.evaluate("""()=>{
      const vis=(e)=>!!(e && !e.hidden && e.getClientRects().length);
      const box=document.getElementById('dfDetail');
      return {
        url: location.pathname+location.search+location.hash,
        state: (history.state && history.state.kamf === 'exit') ? 'dir' : ((history.state && history.state.kamf) || null),
        raw: (history.state && history.state.kamf) || null,
        toast: (function(){var t=document.getElementById('toast'); return (t && t.classList.contains('on')) ? t.textContent : '';})(),
        input: (document.getElementById('dirSearch')||{}).value || '',
        detailOpen: vis(box) && !!document.querySelector('#dirFront.df-detail-on'),
        detailName: (box && !box.hidden) ? ((box.querySelector('.df-dt-name')||{}).textContent||'') : '',
        ikCards: document.querySelectorAll('#ikGrid .ik-card').length,
        ikVisible: vis(document.getElementById('ikGrid')),
        suggestOpen: vis(document.getElementById('dfSuggest')),
        sheetCollapsed: !!document.querySelector('#dirFront.df-sheet-collapsed'),
        drawerOpen: !!document.querySelector('#placeDrawer.on'),
        y: Math.round(scrollY)
      };
    }""")


def flow_back(pg, tag):
    """첫 화면 → 검색(전체 결과 보기) → 상세 → go_back → 결과 → go_back → 첫 화면 → go_back → 이탈."""
    wait_ready(pg)
    print(f"[{tag}] first", json.dumps(snapshot(pg), ensure_ascii=False))
    print(f"[{tag}] top5", json.dumps(top_cards(pg), ensure_ascii=False))
    pg.fill("#dirSearch", "호텔")
    pg.wait_for_timeout(700)
    print(f"[{tag}] typed  ", json.dumps(snapshot(pg), ensure_ascii=False))
    pg.wait_for_selector("#dfSuggest [data-sg-all]", timeout=15000)
    pg.click("#dfSuggest [data-sg-all]")
    pg.wait_for_timeout(1200)
    s = snapshot(pg); print(f"[{tag}] results", json.dumps(s, ensure_ascii=False))
    assert s["state"] == "results", s
    # 상세 열기 — 첫 카드의 「매장 정보」
    pg.click("#ikGrid .ik-card [data-ikopen]")
    pg.wait_for_timeout(900)
    s = snapshot(pg); print(f"[{tag}] detail ", json.dumps(s, ensure_ascii=False))
    assert s["detailOpen"] and s["state"] == "detail", s
    pg.go_back(); pg.wait_for_timeout(900)
    s = snapshot(pg); print(f"[{tag}] back1  ", json.dumps(s, ensure_ascii=False))
    assert s["state"] == "results" and not s["detailOpen"] and s["input"] == "호텔" and s["ikCards"] > 0 and s["url"].startswith("/"), s
    pg.go_back(); pg.wait_for_timeout(900)
    s = snapshot(pg); print(f"[{tag}] back2  ", json.dumps(s, ensure_ascii=False))
    assert s["state"] == "dir" and not s["detailOpen"] and s["input"] == "" and s["ikCards"] > 0 and s["y"] == 0, s
    # 첫 화면에서 뒤로 가기 1회 → 하단 토스트 "한 번 더 누르면 나가요" · 사이트 유지
    pg.go_back(); pg.wait_for_timeout(350)
    s = snapshot(pg); print(f"[{tag}] back3 toast", json.dumps(s, ensure_ascii=False))
    assert s["toast"] == "한 번 더 누르면 나가요" and ("127.0.0.1" in pg.url or "kamf.aidodo.kr" in pg.url), s
    # 2초 안에 한 번 더 → 이탈
    pg.go_back(); pg.wait_for_timeout(700)
    print(f"[{tag}] back4 url=", pg.url)
    assert "127.0.0.1" not in pg.url and "kamf.aidodo.kr" not in pg.url, pg.url


def flow_suggest(pg, tag):
    wait_ready(pg)
    pg.fill("#dirSearch", "하바나")
    pg.wait_for_timeout(800)
    s = snapshot(pg); print(f"[{tag}] suggest", json.dumps(s, ensure_ascii=False))
    pg.wait_for_selector("#dfSuggest .df-sg-row", timeout=15000)
    pg.click("#dfSuggest .df-sg-row")
    pg.wait_for_timeout(900)
    s = snapshot(pg); print(f"[{tag}] detail ", json.dumps(s, ensure_ascii=False))
    assert s["detailOpen"] and s["state"] == "detail", s
    pg.go_back(); pg.wait_for_timeout(900)
    s = snapshot(pg); print(f"[{tag}] back1  ", json.dumps(s, ensure_ascii=False))
    assert s["state"] == "results" and not s["detailOpen"] and s["input"] == "하바나" and s["ikCards"] > 0, s
    pg.go_back(); pg.wait_for_timeout(900)
    s = snapshot(pg); print(f"[{tag}] back2  ", json.dumps(s, ensure_ascii=False))
    assert s["state"] == "dir" and s["input"] == "", s


def flow_drawer(pg, tag):
    wait_ready(pg)
    pg.click("#placeMenuBtn"); pg.wait_for_timeout(500)
    s = snapshot(pg); print(f"[{tag}] drawer ", json.dumps(s, ensure_ascii=False))
    assert s["drawerOpen"] and s["state"] == "overlay", s
    pg.go_back(); pg.wait_for_timeout(800)
    s = snapshot(pg); print(f"[{tag}] back   ", json.dumps(s, ensure_ascii=False))
    assert not s["drawerOpen"] and s["state"] == "dir" and "127.0.0.1" in pg.url or "kamf.aidodo.kr" in pg.url, s


def geo_scan(b, tag, coord, grant=True, region_query="", nearme=True, does_ip=False):
    ctx, pg, errs = new_page(b, coord=coord, grant=grant, region_query=region_query, stub_ip=not does_ip)
    if does_ip:
        ctx.route("**/ipwho.is/**", lambda r: r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body='{"success": false}'))
    if region_query:
        pg.goto(BASE + "/" + region_query, wait_until="domcontentloaded")
    else:
        pg.goto(BASE + "/", wait_until="domcontentloaded")
    pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=90000)
    pg.wait_for_timeout(3600)
    names = top_cards(pg, 6)
    print(f"[{tag}] top6", json.dumps(names, ensure_ascii=False))
    print(f"[{tag}] state", json.dumps(snapshot(pg), ensure_ascii=False))
    print(f"[{tag}] geo", pg.evaluate("()=>({src:(window.KAMF_GEO_STATE||{}).src, lat:(window.KAMF_GEO_STATE||{}).lat, lng:(window.KAMF_GEO_STATE||{}).lng, user:window.KAMF_USER_COORD||null})"))
    print(f"[{tag}] errors", json.dumps(errs, ensure_ascii=False))
    ctx.close()
    return names, errs


def main():
    srv = start_local() if MODE == "local" else None
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=["--no-sandbox"])
        res = {}
        if MODE == "live":
            res["havana"] = geo_scan(b, "HAVANA-GPS", HAVANA, grant=True)
            res["center"] = geo_scan(b, "CENTER-GPS", CENTER, grant=True)
            res["nocoord"] = geo_scan(b, "NOCOORD-regionNT", None, grant=False, region_query="?region=NT", does_ip=True)
        else:
            res["havana"] = geo_scan(b, "HAVANA-GPS", HAVANA, grant=True)
            res["center"] = geo_scan(b, "CENTER-GPS", CENTER, grant=True)
            res["nocoord"] = geo_scan(b, "NOCOORD-regionNT", None, grant=False, region_query="?region=NT", does_ip=True)
            res["ip_denied"] = geo_scan(b, "GPS-DENIED-IP", HAVANA, grant=False)
        # 흐름 검증
        ctx, pg, errs = new_page(b, coord=HAVANA, grant=True)
        flow_back(pg, "BACK"); print("[BACK] errors", json.dumps(errs, ensure_ascii=False)); ctx.close()
        ctx, pg, errs = new_page(b, coord=HAVANA, grant=True)
        flow_suggest(pg, "SUGGEST"); print("[SUGGEST] errors", json.dumps(errs, ensure_ascii=False)); ctx.close()
        ctx, pg, errs = new_page(b, coord=HAVANA, grant=True)
        flow_drawer(pg, "DRAWER"); print("[DRAWER] errors", json.dumps(errs, ensure_ascii=False)); ctx.close()
        b.close()
    if srv:
        srv.shutdown()
    print("DONE", MODE)


if __name__ == "__main__":
    main()

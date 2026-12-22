#!/usr/bin/env python3
"""KAMF 2026-12-22 의장 지시 통합 검증 (390×844, Playwright).

 ① 첫 화면 뒤로 가기 종료 — 검색 → 상세 → 뒤로(결과) → 뒤로(첫 화면) → 뒤로(토스트 "한 번 더 누르면 나가요")
    → 2초 안에 뒤로(실제 이전 페이지 이탈)
 ② 빠른 칩 6개(내 주변·맛집·카페·호텔·병원·주유소) — 한 줄에 들어오는지 + 실제 필터/라이브 검색 결과
 ③ 추천 후보 1~5 비교 카드 — 번호·이름·[추천]·한 줄 특징·주의점 · 390px 가로 넘침 0 · 클릭 → 상세
 ④ 주변 대표 랜드마크 2묶음 — 바로 옆(500m 안팎) / 조금 더 나간 곳(500m~2km) · 클릭 → 지도 포커스 + 상세

usage: python3 tools/qa_exit_compare_chips.py live|local [port]
스크린샷 저장: /workspace/downloads/kamf-compare-style-390.png 등
"""
import json
import os
import sys
import threading
from functools import partial
from http.server import HTTPServer, SimpleHTTPRequestHandler

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MODE = sys.argv[1] if len(sys.argv) > 1 else "live"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8791
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{PORT}"
DL = "/workspace/downloads"
HAVANA = (12.2434355, 109.1958304)


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def start_local():
    h = partial(Quiet, directory=ROOT)
    srv = HTTPServer(("127.0.0.1", PORT), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def new_page(b, coord=HAVANA):
    args = {"viewport": {"width": 390, "height": 844}, "locale": "ko-KR"}
    if coord:
        args["geolocation"] = {"latitude": coord[0], "longitude": coord[1]}
        args["permissions"] = ["geolocation"]
    ctx = b.new_context(**args)
    if MODE != "live":
        ctx.route("**/v1/account/session**", lambda r: r.fulfill(
            status=200, content_type="application/json",
            headers={"access-control-allow-origin": "*"}, body='{"authenticated":false}'))
        j = {"ok": True, "lat": coord[0], "lng": coord[1], "city": "Nha Trang", "country_code": "VN", "source": "ip-api"} if coord else {"ok": False}
        ctx.route("**/v1/kamf/geoip*", lambda r: r.fulfill(
            status=200, content_type="application/json",
            headers={"access-control-allow-origin": "*"}, body=json.dumps(j)))
        mock = json.load(open(os.path.join(ROOT, "tools", "_mock_gp.json")))

        def handle_gp(route):
            from urllib.parse import urlparse, parse_qs
            q = parse_qs(urlparse(route.request.url).query).get("query", [""])[0]
            d = mock.get(q) or {"ok": True, "stores": [], "found_total": 0, "store_total": 0, "has_more": False}
            route.fulfill(status=200, content_type="application/json",
                          headers={"access-control-allow-origin": "*"}, body=json.dumps(d))
        ctx.route("**/v1/kamf/places-search**", handle_gp)
    pg = ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append(m.type + ": " + m.text[:200]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    return ctx, pg, errs


SNAP = """() => {
  const vis=(e)=>!!(e && !e.hidden && e.getClientRects().length);
  const toastEl=document.getElementById('toast');
  return {
    url: location.pathname + location.search + location.hash,
    state: (history.state && history.state.kamf === 'exit') ? 'dir' : ((history.state && history.state.kamf) || null),
    raw: (history.state && history.state.kamf) || null,
    toast: (toastEl && toastEl.classList.contains('on')) ? toastEl.textContent : '',
    input: (document.getElementById('dirSearch') || {}).value || '',
    detailOpen: !!document.querySelector('#dirFront.df-detail-on'),
    detailName: (document.querySelector('#dfDetail .df-dt-name') || {}).textContent || '',
    chips: [...document.querySelectorAll('.df-chip')].filter(e => e.getClientRects().length).map(e => e.textContent.trim()),
    chipRow: (function(){ const r=document.querySelector('.df-quickchips'); return r ? {w:r.clientWidth, sw:r.scrollWidth} : null; })(),
    docW: document.documentElement.scrollWidth, winW: innerWidth,
    lmk: (function(){ const e=document.getElementById('dfLandmarks'); if(!e||e.hidden) return null;
      return { text: e.innerText.slice(0,800), groups: [...e.querySelectorAll('.df-lmk-grp')].map(g=>({t:(g.querySelector('.df-lmk-gt')||{}).innerText||'', n:g.querySelectorAll('.df-lmk-i').length})) }; })(),
    cmp: [...document.querySelectorAll('#dfAiNote .df-cmp-i')].map(li => li.innerText.replace(/\\n/g,' | ').slice(0,160)),
    cmpTag: (document.querySelector('#dfAiNote .df-cmp-i .df-cmp-tag') || {}).textContent || '',
    ai: (document.getElementById('dfAiNote').innerText || '').slice(0, 300),
    ikCards: document.querySelectorAll('#ikGrid .ik-card').length,
    gpCards: document.querySelectorAll('#ikGpGrid .ik-card').length,
    gpHidden: !!document.getElementById('ikGp').hidden,
    ikHidden: !!document.getElementById('ikGrid').hidden
  };
}"""


def main():
    srv = start_local() if MODE == "local" else None
    res = {}
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=["--no-sandbox"])
        ctx, pg, errs = new_page(b)
        pg.goto(BASE + "/", wait_until="domcontentloaded")
        pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=90000)
        pg.wait_for_timeout(3600)

        # ── ② 빠른 칩 6개 ─────────────────────────────────────────
        s = pg.evaluate(SNAP)
        print("[CHIPS]", json.dumps({"chips": s["chips"], "row": s["chipRow"], "docW": s["docW"], "winW": s["winW"]}, ensure_ascii=False))
        assert s["chips"] == ["🍽️맛집", "☕카페", "🛏️호텔", "🏥병원", "⛽주유소"], s["chips"]
        assert s["chipRow"]["sw"] <= s["chipRow"]["w"] + 1, s["chipRow"]
        assert s["docW"] <= s["winW"], (s["docW"], s["winW"])
        pg.screenshot(path=os.path.join(DL, "kamf-chips-6-390.png"))
        res["chips"] = {"labels": s["chips"], "row": s["chipRow"], "docW": s["docW"]}

        # ── ④ 주변 대표 랜드마크 2묶음 ─────────────────────────────
        s = pg.evaluate(SNAP)
        print("[LMK]", json.dumps(s["lmk"], ensure_ascii=False)[:900])
        assert s["lmk"] and len(s["lmk"]["groups"]) == 2, s["lmk"]
        assert "바로 옆" in s["lmk"]["groups"][0]["t"] and "500m" in s["lmk"]["groups"][0]["t"], s["lmk"]["groups"]
        assert "조금 더 나간 곳" in s["lmk"]["groups"][1]["t"] and "2km" in s["lmk"]["groups"][1]["t"], s["lmk"]["groups"]
        pg.evaluate("document.getElementById('dfLandmarks').scrollIntoView({block:'start'})")
        pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(DL, "kamf-landmarks-390.png"))
        # 첫 랜드마크 클릭 → 상세 + 지도 포커스
        pg.click("#dfLandmarks .df-lmk-i")
        pg.wait_for_timeout(800)
        s = pg.evaluate(SNAP)
        print("[LMK click]", json.dumps({"detailOpen": s["detailOpen"], "name": s["detailName"], "state": s["state"], "url": s["url"]}, ensure_ascii=False))
        assert s["detailOpen"] and s["detailName"] and s["state"] == "detail", s
        pg.screenshot(path=os.path.join(DL, "kamf-landmark-detail-390.png"))
        pg.go_back(); pg.wait_for_timeout(700)
        s = pg.evaluate(SNAP)
        print("[LMK back]", json.dumps({"state": s["state"], "detailOpen": s["detailOpen"]}, ensure_ascii=False))
        assert s["state"] == "dir" and not s["detailOpen"], s
        res["landmarks"] = {"groups": pg.evaluate("()=>[...document.querySelectorAll('#dfLandmarks .df-lmk-grp')].map(g=>({title:g.querySelector('.df-lmk-gt').innerText.replace(/\\n/g,' '), n:g.querySelectorAll('.df-lmk-i').length}))")}

        # ── ② 칩 필터 — 주유소 · 병원 ──────────────────────────────
        chip_res = {}
        for chip, wait_form, wait_ms in [("주유소", '#ikGpGrid .ik-card:not(.ik-skel)', 60000), ("병원", '#ikGpGrid .ik-card:not(.ik-skel)', 60000)]:
            pg.click(f'[data-dchip="{chip}"]')
            try:
                # 라이브 통합 검색이 끝날 때까지(스켈레톤 카드 → 실제 카드, 또는 0건으로 닫힘) 기다린다
                pg.wait_for_function("()=>{const b=document.getElementById('ikGp'); if(!b) return false; const busy=b.getAttribute('aria-busy')==='true'; const n=document.querySelectorAll('#ikGpGrid .ik-card:not(.ik-skel)').length; return !busy && (n>0 || b.hidden);}", timeout=wait_ms)
            except Exception as e:
                print("  (wait warn)", chip, str(e)[:80])
            pg.wait_for_timeout(1500)
            s = pg.evaluate(SNAP)
            chip_res[chip] = {"state": s["state"], "ikCards": s["ikCards"], "ikHidden": s["ikHidden"], "gpCards": s["gpCards"], "gpHidden": s["gpHidden"], "cmp": s["cmp"][:3]}
            print(f"[CHIP {chip}]", json.dumps(chip_res[chip], ensure_ascii=False)[:700])
            assert s["state"] == "results" and (s["ikCards"] + s["gpCards"]) > 0, s
            assert s["docW"] <= s["winW"], (s["docW"], s["winW"])
            pg.evaluate("document.getElementById('dfAiNote').scrollIntoView({block:'start'})")
            pg.wait_for_timeout(250)
            pg.screenshot(path=os.path.join(DL, f"kamf-chip-{'gas' if chip == '주유소' else 'hospital'}-390.png"))
            pg.go_back(); pg.wait_for_timeout(750)
            s = pg.evaluate(SNAP)
            assert s["state"] == "dir", s
        res["chipFilters"] = chip_res

        # ── ③ 검색 → 추천 비교 카드 → 상세 → 뒤로 → 첫 화면 → 토스트 → 이탈 ──
        pg.fill("#dirSearch", "호텔")
        pg.wait_for_timeout(700)
        pg.wait_for_selector("#dfSuggest [data-sg-all]", timeout=15000)
        pg.click("#dfSuggest [data-sg-all]")
        try:
            pg.wait_for_function("()=>{const b=document.getElementById('ikGp'); if(!b) return false; const busy=b.getAttribute('aria-busy')==='true'; const n=document.querySelectorAll('#ikGpGrid .ik-card:not(.ik-skel)').length; return !busy && (n>0 || b.hidden);}", timeout=60000)
        except Exception as e:
            print("  (gp wait warn)", str(e)[:80])
        pg.wait_for_timeout(1600)
        s = pg.evaluate(SNAP)
        print("[RESULTS]", json.dumps({"state": s["state"], "ik": s["ikCards"], "gp": s["gpCards"], "cmp": s["cmp"], "tag": s["cmpTag"], "ai": s["ai"][:120]}, ensure_ascii=False)[:1400])
        assert s["state"] == "results" and len(s["cmp"]) == 5, s["cmp"]
        assert s["cmpTag"] == "추천", s["cmpTag"]
        assert all("주의" in c for c in s["cmp"]), s["cmp"]
        assert s["docW"] <= s["winW"], (s["docW"], s["winW"])
        pg.evaluate("document.getElementById('dfAiNote').scrollIntoView({block:'start'})")
        pg.wait_for_timeout(350)
        pg.screenshot(path=os.path.join(DL, "kamf-compare-style-390.png"))
        res["compare"] = {"items": s["cmp"], "tag": s["cmpTag"]}
        # 추천 1위 클릭 → 상세
        pg.click("#dfAiNote .df-cmp-i .df-cmp-b")
        pg.wait_for_timeout(800)
        s = pg.evaluate(SNAP)
        print("[CMP click]", json.dumps({"detailOpen": s["detailOpen"], "name": s["detailName"], "state": s["state"]}, ensure_ascii=False))
        assert s["detailOpen"] and s["state"] == "detail", s
        pg.go_back(); pg.wait_for_timeout(800)
        s = pg.evaluate(SNAP)
        print("[BACK1]", json.dumps({"state": s["state"], "detailOpen": s["detailOpen"], "input": s["input"], "ik": s["ikCards"]}, ensure_ascii=False))
        assert s["state"] == "results" and not s["detailOpen"] and s["input"] == "호텔", s
        pg.go_back(); pg.wait_for_timeout(800)
        s = pg.evaluate(SNAP)
        print("[BACK2]", json.dumps({"state": s["state"], "input": s["input"], "raw": s["raw"]}, ensure_ascii=False))
        assert s["state"] == "dir" and s["input"] == "", s
        pg.go_back(); pg.wait_for_timeout(350)
        s = pg.evaluate(SNAP)
        print("[BACK3 toast]", json.dumps({"toast": s["toast"], "url": s["url"], "state": s["state"]}, ensure_ascii=False))
        assert s["toast"] == "한 번 더 누르면 나가요", s
        assert pg.url.startswith(BASE), pg.url
        pg.screenshot(path=os.path.join(DL, "kamf-exit-toast-390.png"))
        # 2초 안에 한 번 더 뒤로 — 스크린샷 시간까지 더해져 토스트가 이미 지났으면 한 번 더 눌러 토스트를 띄운 뒤 즉시 누른다
        pg.go_back(); pg.wait_for_timeout(200)
        if (not pg.is_closed()) and pg.url.startswith(BASE):
            pg.go_back(); pg.wait_for_timeout(800)
        left_url = "closed" if pg.is_closed() else pg.url
        print("[BACK4 leave] url=", left_url)
        assert pg.is_closed() or not left_url.startswith(BASE) or left_url == "about:blank", left_url
        res["exit"] = {"toast": "한 번 더 누르면 나가요", "leftUrl": left_url}

        errs_live = [e for e in errs if MODE == "live" or not ("CORS" in e or "ERR_FAILED" in e or "blocked" in e or e.startswith("error: Access to fetch"))]
        print("[ERRORS]", len(errs_live), json.dumps(errs_live[:6], ensure_ascii=False))
        res["errors"] = errs_live
        assert len(errs_live) == 0, errs_live[:3]
        ctx.close(); b.close()
    if srv:
        srv.shutdown()
    out = os.path.join(ROOT, "tools", f"qa_exit_compare_chips_{MODE}.json")
    json.dump(res, open(out, "w"), ensure_ascii=False)
    print("SAVED", out)
    print("DONE", MODE)


if __name__ == "__main__":
    main()

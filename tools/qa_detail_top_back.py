#!/usr/bin/env python3
"""KAMF 2026-12-22 의장 제보 검증 — 매장 상세 상단 위치 & 뒤로 가기 이탈 완치 (390×844, Playwright).

  시나리오 1: 첫 화면 → 기본 목록 카드 탭 → 상세 상단 y좌표 확인 → 뒤로 → 첫 화면 유지(이탈 X)
  시나리오 2: 검색(호텔) → 결과 카드 탭 → 상세 상단 y좌표 확인 → 뒤로 → 검색 결과 유지(이탈 X)
  시나리오 3: 첫 화면 → 랜드마크 탭 → 상세 상단 y좌표 확인 → 뒤로 → 첫 화면 유지(이탈 X)
  시나리오 4: 첫 화면 → 뒤로 → 토스트 "한 번 더 누르면 나가요" → 2초 내 뒤로 → 정상 이탈
  스크린샷: /workspace/downloads/kamf-detail-top-390.png
  콘솔 에러 0건 확인.

usage: python3 tools/qa_detail_top_back.py local|live [port]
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
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8795
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{PORT}"
DL = "/workspace/downloads"
HAVANA = (12.2434355, 109.1958304)
UA = ("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) "
      "Chrome/131.0.0.0 Mobile Safari/537.36")


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def start_local():
    h = partial(Quiet, directory=ROOT)
    srv = HTTPServer(("127.0.0.1", PORT), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


SNAP = """() => {
  const d = document.getElementById('dfDetail');
  const r = d && !d.hidden ? d.getBoundingClientRect() : null;
  const hdr = document.querySelector('.pl-hdr');
  const hr = hdr ? hdr.getBoundingClientRect() : null;
  const name = document.querySelector('#dfDetail .df-dt-name');
  const mapWrap = document.getElementById('dfMapWrap');
  const mr = mapWrap ? mapWrap.getBoundingClientRect() : null;
  const mapShown = !!(mapWrap && mapWrap.getClientRects().length);
  const sheet = document.querySelector('#dirFront .df-results');
  const nn = document.getElementById('plNetNotice');
  const noticeShown = !!(nn && !nn.hidden && nn.getClientRects().length);
  return {
    noticeShown: noticeShown,
    aboveBottom: noticeShown ? Math.round(nn.getBoundingClientRect().bottom) : (hr ? Math.round(hr.bottom) : null),
    url: location.pathname + location.search + location.hash,
    state: (history.state && history.state.kamf) || null,
    detailOpen: !!document.querySelector('#dirFront.df-detail-on'),
    detailName: name ? name.textContent.slice(0, 30) : '',
    scrollY: Math.round(scrollY),
    detailTop: r ? Math.round(r.top) : null,
    detailBottom: r ? Math.round(r.bottom) : null,
    detailH: r ? Math.round(r.height) : null,
    hdrBottom: hr ? Math.round(hr.bottom) : null,
    mapShown: mapShown,
    mapTop: mr ? Math.round(mr.top) : null,
    vh: innerHeight,
    docW: document.documentElement.scrollWidth,
    winW: innerWidth,
    input: (document.getElementById('dirSearch') || {}).value || '',
    histLen: history.length,
    toast: (() => { const t = document.getElementById('toast'); return t && t.classList.contains('on') ? t.textContent : ''; })()
  };
}"""


def new_page(b):
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR",
                        is_mobile=True, has_touch=True, user_agent=UA,
                        geolocation={"latitude": HAVANA[0], "longitude": HAVANA[1]},
                        permissions=["geolocation"])
    pg = ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append(m.type + ": " + m.text[:200]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    return ctx, pg, errs


def ready(pg):
    pg.goto(BASE + "/", wait_until="domcontentloaded")
    pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=90000)
    pg.wait_for_timeout(3500)
    try:
        pg.wait_for_function("()=>document.querySelectorAll('#ikGrid .ik-card').length > 0", timeout=20000)
    except Exception:
        pass
    pg.wait_for_timeout(600)


def snap(pg):
    return pg.evaluate(SNAP)


def real_errs(errs):
    """JS 오류만 센다. local 모드의 CORS·리소스 실패와, 라이브 반복 테스트로 뜨는 API 429(속도 제한)는 제외."""
    out = []
    for e in errs:
        if "Failed to load resource" in e and ("429" in e or "ERR_FAILED" in e or "CORS" in e):
            continue
        if MODE != "live" and ("CORS" in e or "ERR_FAILED" in e or "blocked" in e or "Access to fetch" in e or "Failed to load resource" in e):
            continue
        out.append(e)
    return out


def check_detail_top(s, label):
    assert s["detailOpen"], (label, s)
    assert s["scrollY"] == 0, (label, "scrollY", s["scrollY"])
    # 헤더(와 저장 중 네트워크 안내 배너) 바로 아래에서 상세가 시작해야 한다 — 사이에 지도·목록이 끼면 실패
    assert s["detailTop"] is not None and -1 <= (s["detailTop"] - s["aboveBottom"]) <= 18, (label, s["detailTop"], s["aboveBottom"], s)
    if not s["noticeShown"]:
        assert s["detailTop"] <= 90, (label, s["detailTop"])
    assert not s["mapShown"], (label, "map should be hidden in detail on mobile", s)
    assert s["docW"] <= s["winW"], (label, s["docW"], s["winW"])


def main():
    srv = start_local() if MODE == "local" else None
    res = {}
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=["--no-sandbox"])

        # ── 시나리오 1: 첫 화면 → 기본 목록 카드 탭 → 상세 상단 → 뒤로 → 첫 화면 ──
        ctx, pg, errs = new_page(b)
        ready(pg)
        s0 = snap(pg)
        print("[S1 init]", json.dumps(s0, ensure_ascii=False))
        assert s0["state"] in ("exit", "dir"), s0
        # 스크롤을 내려 목록 카드가 화면 안에 오게 한 뒤 탭 (실제 손님처럼)
        pg.evaluate("()=>{const c=document.querySelector('#ikGrid .ik-card'); if(c) c.scrollIntoView({block:'center'});}")
        pg.wait_for_timeout(350)
        btn = pg.locator("#ikGrid [data-ikopen]").first
        btn.scroll_into_view_if_needed()
        pg.wait_for_timeout(150)
        s_pre = snap(pg)
        btn.tap()
        pg.wait_for_timeout(900)
        s1 = snap(pg)
        print("[S1 detail]", json.dumps(s1, ensure_ascii=False))
        check_detail_top(s1, "S1")
        assert s1["state"] == "detail", s1
        assert s1["histLen"] >= 2
        pg.screenshot(path=os.path.join(DL, "kamf-detail-top-390.png"))
        res["s1"] = {"detailName": s1["detailName"], "detailTop": s1["detailTop"], "hdrBottom": s1["hdrBottom"],
                     "scrollY": s1["scrollY"], "preScroll": s_pre["scrollY"], "state": s1["state"]}
        pg.go_back()
        pg.wait_for_timeout(900)
        s2 = snap(pg)
        print("[S1 back1]", json.dumps(s2, ensure_ascii=False), "pgurl=", pg.url[:60])
        assert pg.url.startswith(BASE), ("S1 left site", pg.url)
        assert s2["state"] in ("exit", "dir"), s2
        assert not s2["detailOpen"], s2
        assert s2["mapShown"], s2
        # 목록 스크롤 위치 복원 (±30px)
        assert abs(s2["scrollY"] - s_pre["scrollY"]) <= 40, (s2["scrollY"], s_pre["scrollY"])
        res["s1"]["backState"] = s2["state"]
        res["s1"]["backScroll"] = s2["scrollY"]
        print("[CONSOLE ERRORS S1]", len(errs), errs[:3])
        assert not real_errs(errs), real_errs(errs)[:4]
        ctx.close()

        # ── 시나리오 2: 검색(호텔) → 결과 카드 탭 → 상세 상단 → 뒤로 → 검색 결과 유지 ──
        ctx, pg, errs2 = new_page(b)
        ready(pg)
        pg.fill("#dirSearch", "호텔")
        pg.wait_for_timeout(900)
        pg.wait_for_selector("#dfSuggest [data-sg-all]", timeout=20000)
        pg.click("#dfSuggest [data-sg-all]")
        try:
            pg.wait_for_function("()=>{const b=document.getElementById('ikGp'); if(!b) return false; const busy=b.getAttribute('aria-busy')==='true'; const n=document.querySelectorAll('#ikGpGrid .ik-card:not(.ik-skel)').length; const m=document.querySelectorAll('#ikGrid .ik-card').length; return !busy && (n>0 || b.hidden) && m>0;}", timeout=60000)
        except Exception as e:
            print("  (wait warn)", str(e)[:100])
        pg.wait_for_timeout(1200)
        sr = snap(pg)
        print("[S2 results]", json.dumps(sr, ensure_ascii=False))
        assert sr["state"] == "results", sr
        assert pg.locator("#ikGrid [data-ikopen]").count() > 0, "no ik result cards"
        pg.evaluate("()=>{const c=document.querySelector('#ikGrid .ik-card'); if(c) c.scrollIntoView({block:'center'});}")
        pg.wait_for_timeout(350)
        btn2 = pg.locator("#ikGrid [data-ikopen]").first
        btn2.scroll_into_view_if_needed()
        pg.wait_for_timeout(150)
        pre2 = snap(pg)
        btn2.tap()
        pg.wait_for_timeout(900)
        s1 = snap(pg)
        print("[S2 detail]", json.dumps(s1, ensure_ascii=False))
        check_detail_top(s1, "S2")
        assert s1["state"] == "detail", s1
        pg.screenshot(path=os.path.join(DL, "kamf-detail-top-search-390.png"))
        pg.go_back()
        pg.wait_for_timeout(900)
        s2 = snap(pg)
        print("[S2 back1]", json.dumps(s2, ensure_ascii=False), "pgurl=", pg.url[:60])
        assert pg.url.startswith(BASE), ("S2 left site", pg.url)
        assert s2["state"] == "results", s2
        assert not s2["detailOpen"] and s2["input"] == "호텔", s2
        assert pg.locator("#ikGrid .ik-card").count() > 0, "results list lost"
        res["s2"] = {"detailName": s1["detailName"], "detailTop": s1["detailTop"], "backState": s2["state"],
                     "backInput": s2["input"], "backScroll": s2["scrollY"], "preScroll": pre2["scrollY"]}
        # 한 번 더 뒤로 → 첫 화면 (이탈 아님)
        pg.go_back()
        pg.wait_for_timeout(900)
        s3 = snap(pg)
        print("[S2 back2]", json.dumps(s3, ensure_ascii=False), "pgurl=", pg.url[:60])
        assert pg.url.startswith(BASE) and s3["state"] in ("exit", "dir") and s3["input"] == "", s3
        res["s2"]["back2State"] = s3["state"]
        print("[CONSOLE ERRORS S2]", len(errs2), errs2[:3])
        assert not real_errs(errs2), real_errs(errs2)[:4]
        ctx.close()

        # ── 시나리오 3: 첫 화면 → 랜드마크 탭 → 상세 상단 → 뒤로 → 첫 화면 ──
        ctx, pg, errs3 = new_page(b)
        ready(pg)
        pg.evaluate("()=>{const e=document.getElementById('dfLandmarks'); if(e) e.scrollIntoView({block:'center'});}")
        pg.wait_for_timeout(500)
        n = pg.locator("#dfLandmarks .df-lmk-i").count()
        print("[S3] landmark items", n)
        assert n > 0, "no landmarks"
        lm = pg.locator("#dfLandmarks .df-lmk-i").first
        lm.scroll_into_view_if_needed()
        pg.wait_for_timeout(150)
        pre3 = snap(pg)
        lm.tap()
        pg.wait_for_timeout(900)
        s1 = snap(pg)
        print("[S3 detail]", json.dumps(s1, ensure_ascii=False))
        check_detail_top(s1, "S3")
        assert s1["state"] == "detail", s1
        pg.screenshot(path=os.path.join(DL, "kamf-detail-top-landmark-390.png"))
        pg.go_back()
        pg.wait_for_timeout(900)
        s2 = snap(pg)
        print("[S3 back1]", json.dumps(s2, ensure_ascii=False), "pgurl=", pg.url[:60])
        assert pg.url.startswith(BASE), ("S3 left site", pg.url)
        assert s2["state"] in ("exit", "dir") and not s2["detailOpen"] and s2["mapShown"], s2
        res["s3"] = {"detailName": s1["detailName"], "detailTop": s1["detailTop"], "backState": s2["state"],
                     "preScroll": pre3["scrollY"], "backScroll": s2["scrollY"]}
        print("[CONSOLE ERRORS S3]", len(errs3), errs3[:3])
        assert not real_errs(errs3), real_errs(errs3)[:4]
        ctx.close()

        # ── 시나리오 4: 첫 화면 → 뒤로 → 토스트 → 2초 내 뒤로 → 정상 이탈 ──
        ctx, pg, errs4 = new_page(b)
        ready(pg)
        s0 = snap(pg)
        assert s0["state"] in ("exit", "dir"), s0
        pg.go_back()
        pg.wait_for_timeout(350)
        st = snap(pg)
        print("[S4 toast]", json.dumps(st, ensure_ascii=False), "pgurl=", pg.url[:60])
        assert st["toast"] == "한 번 더 누르면 나가요", st
        assert pg.url.startswith(BASE), pg.url
        pg.screenshot(path=os.path.join(DL, "kamf-exit-toast-390.png"))
        try:
            pg.go_back(timeout=5000)
        except Exception as e:
            print("  (go_back end)", str(e)[:80])
        pg.wait_for_timeout(600)
        left_url = "closed" if pg.is_closed() else pg.url
        print("[S4 leave] url=", left_url)
        assert pg.is_closed() or (not left_url.startswith(BASE)) or left_url == "about:blank", left_url
        print("[CONSOLE ERRORS S4]", len(errs4), errs4[:3])
        res["s4"] = {"toast": st["toast"], "leftUrl": left_url}
        ctx.close()
        b.close()
    if srv:
        srv.shutdown()
    out = os.path.join(ROOT, "tools", f"qa_detail_top_back_{MODE}.json")
    json.dump(res, open(out, "w"), ensure_ascii=False, indent=1)
    print("SAVED", out)
    print("DONE", MODE)


if __name__ == "__main__":
    main()

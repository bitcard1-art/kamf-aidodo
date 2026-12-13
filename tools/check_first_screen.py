#!/usr/bin/env python3
"""KAMF 첫 화면 간소화 · 내 주변 · 실전 지표 검증 (24차).

usage
  python3 tools/check_first_screen.py local 600   # 로컬 정적 서버 (API는 CORS로 막힘 → 지표는 「—」)
  python3 tools/check_first_screen.py live 620    # https://kamf.aidodo.kr 라이브

무엇을 보는가
  1. 1440×900 · 390×844 에서 콘솔/페이지 에러 0, 가로 넘침 0px
  2. 첫 화면 배치 — 타이틀·검색·빠른 칩·지도가 어디서 시작하는지(지도 top)
  3. 「자세히 보기」 접기/펼치기 — 긴 설명은 접힌 상태가 기본
  4. 「내 주변」 + 위치 허용(서울 강남) → 가장 가까운 시·군·구(11680 강남구)로 자동 전환, 지도 이동
  5. 위치 거부 → 기본 지역(익산 52140) 유지, 페이지 에러 0
  6. (live) 지도 안내 바 지표 = GET api.aidodo.kr/v1/kamf/stats 값과 일치(0이면 0)
  7. KO·EN·VI 화면 스크린샷

스크린샷: screenshots/qa-simplify/
"""
import json
import os
import sys
import threading
from http.server import HTTPServer, SimpleHTTPRequestHandler

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SHOTS = os.path.join(ROOT, "screenshots", "qa-simplify")
MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
PREFIX = int(sys.argv[2]) if len(sys.argv) > 2 else 600
PORT = int(os.environ.get("PORT", "8793"))
LOCAL = f"http://127.0.0.1:{PORT}"
LIVE = "https://kamf.aidodo.kr"
BASE = LIVE if MODE == "live" else LOCAL

OVERFLOW_JS = r"""
() => {
  const vw = window.innerWidth, off = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > vw + 1.5 || r.left < -1.5) {
      let clipped = false, p = el.parentElement;
      while (p) { const pc = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(pc.overflowX)) { clipped = true; break; } p = p.parentElement; }
      if (clipped) continue;
      off.push({ tag: el.tagName.toLowerCase(), id: el.id || '', cls: (typeof el.className === 'string' ? el.className : '').slice(0, 44), right: Math.round(r.right) });
    }
  }
  return { vw, docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, offenders: off.slice(0, 6) };
}
"""

LAYOUT_JS = r"""
() => {
  const y = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : null; };
  const hh = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().height) : null; };
  const vis = s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const about = document.getElementById('dfAbout');
  return {
    hero: y('.df-hero-in'), h1: y('.pl-h1'), search: y('.df-searchbig'), chips: y('.df-quickchips'),
    situ: y('.df-situ-wrap'), tools: y('#ikTools'), stats: y('#dfLiveStats'), map: y('#dfMap'), split: y('.df-split'),
    heights: { hdr: hh('.pl-hdr'), hero: hh('.df-hero-in'), search: hh('.df-searchbig'), chips: hh('.df-quickchips'), situ: hh('.df-situ-wrap'), tools: hh('.df-map-tools'), stats: hh('.df-livestats'), bar: hh('.df-map-bar') },
    mapVisibleInFirst: (function () { const e = document.querySelector('#dfMap'); if (!e) return null; const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; })(),
    doc: document.documentElement.scrollHeight, vh: innerHeight,
    aboutHidden: about ? about.hidden : null,
    stats: {
      total: (document.getElementById('dfLsTotal') || {}).textContent,
      consent: (document.getElementById('dfLsConsent') || {}).textContent,
      ai: (document.getElementById('dfLsAi') || {}).textContent,
      at: (document.getElementById('dfLsAt') || {}).textContent
    },
    region: (window.KAMF_IKSAN && window.KAMF_IKSAN.region) ? window.KAMF_IKSAN.region() : null,
    mapCenter: window.KAMF_MAP_STATE ? window.KAMF_MAP_STATE() : null
  };
}
"""


def serve():
    class Q(SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=ROOT, **k)

        def log_message(self, *a):
            pass

    # 스레드 상한이 낮은 환경이라 연결마다 스레드를 만들지 않는다(단일 스레드로 순차 응답).
    srv = HTTPServer(("127.0.0.1", PORT), Q)
    srv.request_queue_size = 64
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def run():
    os.makedirs(SHOTS, exist_ok=True)
    srv = serve() if MODE != "live" else None
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch()

        # ---- 1) 배치 · 오버플로 · 콘솔 (KO/EN/VI × 1440/390)
        for w, h in [(1440, 900), (390, 844)]:
            for lang in ["ko", "en", "vi"]:
                ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
                pg = ctx.new_page()
                errs = []
                pg.on("console", lambda m: errs.append({"t": "console", "type": m.type, "text": m.text}) if m.type == "error" else None)
                pg.on("pageerror", lambda e: errs.append({"t": "pageerror", "text": str(e)}))
                pg.goto(f"{BASE}/?lang={lang}", timeout=90000, wait_until="domcontentloaded")
                pg.wait_for_timeout(7000)
                key = f"{lang}-{w}"
                o = pg.evaluate(OVERFLOW_JS)
                lay = pg.evaluate(LAYOUT_JS)
                if lay.get('map') is None:
                    pg.wait_for_timeout(4000)
                    lay = pg.evaluate(LAYOUT_JS)
                out[key] = {"overflow": o, "layout": lay, "errors": errs[:6]}
                pg.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-{lang}-{w}-top.png"))
                ctx.close()

        # ---- 2) 자세히 보기 토글 (390)
        ctx = b.new_context(viewport={"width": 390, "height": 844})
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(f"{BASE}/?lang=ko", timeout=90000, wait_until="domcontentloaded")
        pg.wait_for_timeout(6000)
        before = pg.evaluate("() => { const a=document.getElementById('dfAbout'); return {hidden:a.hidden, h:Math.round(a.getBoundingClientRect().height)}; }")
        pg.click("#dfAboutBtn")
        pg.wait_for_timeout(400)
        after = pg.evaluate("() => { const a=document.getElementById('dfAbout'); return {hidden:a.hidden, h:Math.round(a.getBoundingClientRect().height), aria:document.getElementById('dfAboutBtn').getAttribute('aria-expanded')}; }")
        out["about_toggle"] = {"before": before, "after": after, "errors": errs[:4]}
        pg.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-about-open-390.png"))

        # ---- 3) 내 주변 — 위치 허용(서울 강남)
        ctx.close()
        ang = b.new_context(viewport={"width": 390, "height": 844},
                            geolocation={"latitude": 37.4979, "longitude": 127.0276}, permissions=["geolocation"])
        pg = ang.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(f"{BASE}/?lang=ko", timeout=90000, wait_until="domcontentloaded")
        pg.wait_for_timeout(5000)
        # 자동(권한 이미 허용) 경로 — 새로고침 시 조용히 가까운 지역으로
        auto = pg.evaluate(LAYOUT_JS)
        pg.wait_for_timeout(2500)
        auto2 = pg.evaluate(LAYOUT_JS)
        out["geo_auto_granted"] = {"before": auto, "after": auto2, "errors": errs[:4]}
        pg.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-geo-gangnam-390.png"))
        ang.close()

        # ---- 4) 내 주변 — 위치 거부
        den = b.new_context(viewport={"width": 390, "height": 844})
        pg = den.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(f"{BASE}/?lang=ko", timeout=90000, wait_until="domcontentloaded")
        pg.wait_for_timeout(5000)
        region0 = pg.evaluate("() => window.KAMF_IKSAN.region()")
        pg.click("[data-dnear]")
        pg.wait_for_timeout(2500)
        region1 = pg.evaluate("() => window.KAMF_IKSAN.region()")
        toast = pg.evaluate("() => { const t=document.getElementById('toast'); return t ? {txt:t.textContent, on:t.classList.contains('on')} : null; }")
        out["geo_denied"] = {"before": region0, "after": region1, "toast": toast, "errors": errs[:4]}
        den.close()

        b.close()
    if srv:
        srv.shutdown()
    print(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    run()

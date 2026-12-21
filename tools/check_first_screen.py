#!/usr/bin/env python3
"""KAMF 첫 화면 간소화 · 내 주변 · 실전 지표 검증 (24차).

usage
  PART=layout LANGS=ko,en,vi SIZES=1440,390 python3 tools/check_first_screen.py local 600
  PART=ui python3 tools/check_first_screen.py live 620
  PART=all python3 tools/check_first_screen.py live 620     (전체)

무엇을 보는가
  1. (layout) 1440×900 · 390×844 — 콘솔/페이지 에러 0, 가로 넘침 0px, 빠른 칩·지도가 첫 화면에
  2. (ui) 「자세히 보기」 접기/펼치기, 「내 주변」+위치 허용 → 가장 가까운 시·군·구 자동 전환, 위치 거부 → 기본 지역 유지
  3. (2026-12-21 손님 화면 다이어트) 지도 위 내부 DB 숫자판(#dfLiveStats)·필터 아래 출처 줄(#ikSourceLine)·「안내문 복사」(#plHandoffBtn)·1·2층 구조(#dfMore)·3대 인프라(.sec-infra)가 손님 화면에 없어야 한다.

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
BASE = "https://kamf.aidodo.kr" if MODE == "live" else LOCAL
PART = os.environ.get("PART", "all")
LANGS = [x for x in os.environ.get("LANGS", "ko,en,vi").split(",") if x]
SIZES = [int(x) for x in os.environ.get("SIZES", "1440,390").split(",") if x]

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
  const about = document.getElementById('dfAbout');
  return {
    hero: y('.df-hero-in'), h1: y('.pl-h1'), search: y('.df-searchbig'), chips: y('.df-quickchips'),
    situ: y('.df-situ-wrap'), tools: y('#ikTools'), statsTop: y('#dfLiveStats'), map: y('#dfMap'), split: y('.df-split'),
    heights: { hdr: hh('.pl-hdr'), search: hh('.df-searchbig'), chips: hh('.df-quickchips'), situ: hh('.df-situ-wrap'), tools: hh('.df-map-tools'), stats: hh('.df-livestats'), bar: hh('.df-map-bar') },
    mapVisibleInFirst: (function () { const e = document.querySelector('#dfMap'); if (!e) return null; const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; })(),
    doc: document.documentElement.scrollHeight, vh: innerHeight,
    aboutHidden: about ? about.hidden : null,
    removed: {
      liveStats: !!document.getElementById('dfLiveStats'),
      sourceLine: !!document.getElementById('ikSourceLine'),
      handoff: !!document.getElementById('plHandoffBtn'),
      dfMore: !!document.getElementById('dfMore'),
      infra: !!document.querySelector('.sec-infra')
    },
    region: (window.KAMF_IKSAN && window.KAMF_IKSAN.region) ? window.KAMF_IKSAN.region() : null,
    regionName: (window.KAMF_IKSAN && window.KAMF_IKSAN.regionName) ? window.KAMF_IKSAN.regionName() : null,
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

    srv = HTTPServer(("127.0.0.1", PORT), Q)
    srv.request_queue_size = 64
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def collect(pg, errs):
    errs.clear()


def part_layout(out):
    for w in SIZES:
        for lang in LANGS:
            h = int(os.environ.get("HEIGHT", "900" if w >= 1000 else "844"))
            with sync_playwright() as p:
                b = p.chromium.launch()
                ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
                pg = ctx.new_page()
                errs = []
                pg.on("console", lambda m: errs.append({"t": "console", "type": m.type, "text": m.text}) if m.type == "error" else None)
                pg.on("pageerror", lambda e: errs.append({"t": "pageerror", "text": str(e)}))
                pg.goto(f"{BASE}/?lang={lang}", timeout=90000, wait_until="domcontentloaded")
                pg.wait_for_timeout(7000)
                o = pg.evaluate(OVERFLOW_JS)
                lay = pg.evaluate(LAYOUT_JS)
                if lay.get("map") is None:
                    pg.wait_for_timeout(4000)
                    lay = pg.evaluate(LAYOUT_JS)
                pg.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-{lang}-{w}-top.png"))
                out[f"{lang}-{w}"] = {"overflow": o, "layout": lay, "errors": errs[:8]}
                ctx.close()
                b.close()


def part_ui(out):
    # 자세히 보기 토글
    with sync_playwright() as p:
        b = p.chromium.launch()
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
        ctx.close()
        b.close()

    # 위치 허용 → 자동 전환 + 수동 클릭
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844},
                            geolocation={"latitude": 37.5006, "longitude": 127.0364}, permissions=["geolocation"])
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(f"{BASE}/?lang=ko", timeout=90000, wait_until="domcontentloaded")
        pg.wait_for_timeout(9000)
        auto = pg.evaluate(LAYOUT_JS)
        out["geo_auto_granted"] = {"state": auto, "errors": errs[:4]}
        pg.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-geo-gangnam-390.png"))
        ctx.close()
        b.close()

    # 위치 거부 → 기본 지역 유지
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844})
        pg = ctx.new_page()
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
        ctx.close()
        b.close()


def main():
    os.makedirs(SHOTS, exist_ok=True)
    srv = serve() if MODE != "live" else None
    out = {}
    if PART in ("all", "layout"):
        part_layout(out)
    if PART in ("all", "ui"):
        part_ui(out)
    if srv:
        srv.shutdown()
    print(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()

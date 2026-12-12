#!/usr/bin/env python3
"""나트랑 지역 탑재 — 로컬 검증(Playwright).

work/kamf-aidodo 를 로컬 HTTP 로 띄우고, 실제 검색 입력으로
- 「나트랑 맛집」 → 지역 전환(NT)·지도 이동·카드·정보 보기 모달
- 「나트랑 스파」 → 스파 매장
- 기존 한국 검색 회귀(보라동 맛집 / 강남구 카페)
- 1440×900 · 390×844 콘솔 에러 0 · 가로 넘침 0
을 확인하고 스크린샷을 남긴다.
"""
import json
import os
import sys
import threading
import time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SHOTS = os.path.join(ROOT, "screenshots", "nhatrang")
os.makedirs(SHOTS, exist_ok=True)
PORT = 8811


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    h = partial(Quiet, directory=ROOT)
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), h)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv


def wait_ready(page, timeout=45):
    page.wait_for_function(
        "() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready() && window.KAMF_IKSAN.mapCenter()",
        timeout=timeout * 1000)


def search(page, q, wait_region=None, timeout=45):
    page.fill("#dirSearch", q)
    page.press("#dirSearch", "Enter")
    if wait_region:
        page.wait_for_function(
            "c => window.KAMF_IKSAN.region() === c", arg=wait_region, timeout=timeout * 1000)
    page.wait_for_timeout(4600)  # 지역 파일 로드(전국 66k건 포함) + flyTo(1.2s) + 카드 렌더


def state(page):
    return page.evaluate("""() => ({
      region: KAMF_IKSAN.region(),
      name: KAMF_IKSAN.regionName(),
      count: KAMF_IKSAN.count(),
      cards: document.querySelectorAll('#ikGrid .ik-card').length,
      firstName: (document.querySelector('#ikGrid .ik-name')||{}).textContent || '',
      countText: (document.getElementById('ikCount')||{}).textContent || '',
      total: (document.querySelector('.ik-total')||{}).textContent || '',
      center: KAMF_IKSAN.mapCenter(),
      zoom: KAMF_IKSAN.mapZoom(),
      aiNote: (document.getElementById('dfAiNote')||{}).textContent || '',
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    })""")


def run(width, height, tag, errors):
    from playwright.sync_api import sync_playwright
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        ctx = b.new_context(viewport={"width": width, "height": height},
                            locale="ko-KR", timezone_id="Asia/Ho_Chi_Minh")
        page = ctx.new_page()
        page.on("console", lambda m: errors.append("console:%s:%s" % (m.type, m.text))
                if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append("pageerror:%s" % e))
        page.goto("http://127.0.0.1:%d/" % PORT, wait_until="domcontentloaded")
        wait_ready(page)
        page.wait_for_timeout(1200)
        out["initial"] = state(page)

        search(page, "나트랑 맛집", "NT")
        out["matjip"] = state(page)
        page.screenshot(path=os.path.join(SHOTS, "%s-01-nhatrang-matjip.png" % tag), full_page=False)

        # 첫 카드 정보 보기 모달
        page.click("#ikGrid .ik-card .ik-btn.p")
        page.wait_for_selector("#ikModal.open", timeout=15000)
        page.wait_for_timeout(9000)  # 실시간 평점 조회(구글) 대기
        out["modal"] = page.evaluate("""() => {
          const m = document.getElementById('ikModal');
          return {open: !m.hidden, title: document.getElementById('ikModalTitle').textContent,
                  sub: document.getElementById('ikModalSub').textContent,
                  kv: [...document.querySelectorAll('#ikModalBody .ik-kv div')].map(d=>d.textContent.trim()),
                  warn: (document.querySelector('#ikModalBody .ik-m-warn')||{}).textContent||'',
                  rating: (document.querySelector('#ikRateHost')||{}).textContent||''};
        }""")
        page.screenshot(path=os.path.join(SHOTS, "%s-02-nhatrang-modal.png" % tag), full_page=False)
        page.click("#ikModal .modal-x")
        page.wait_for_timeout(400)

        search(page, "나트랑 스파", "NT")
        out["spa"] = state(page)
        page.screenshot(path=os.path.join(SHOTS, "%s-03-nhatrang-spa.png" % tag), full_page=False)

        search(page, "나트랑 카페", "NT")
        out["cafe"] = state(page)

        # 전화·영업시간이 OSM에 있는 매장 — 실제 값이 상세에 보이는지
        page.evaluate("KAMF_IKSAN.openDetail('osm:node/11405198269')")
        page.wait_for_selector("#ikModal.open", timeout=8000)
        page.wait_for_timeout(600)
        out["phone_modal"] = page.evaluate("""() => ({
          kv: [...document.querySelectorAll('#ikModalBody .ik-kv div')].map(d=>d.textContent.trim()),
          sub: document.getElementById('ikModalSub').textContent,
          links: [...document.querySelectorAll('#ikModalBody .ik-m-acts a')].map(a=>a.getAttribute('href'))
        })""")
        page.click("#ikModal .modal-x")
        page.wait_for_timeout(400)

        search(page, "보라동 맛집", "41463")
        out["kr_dong"] = state(page)

        search(page, "강남구 카페", "11680")
        out["kr_gu"] = state(page)
        page.screenshot(path=os.path.join(SHOTS, "%s-04-regression-gangnam.png" % tag), full_page=False)

        # 모바일 폭에서 나트랑 카드·가로 넘침
        search(page, "나트랑 맛집", "NT")
        out["final"] = state(page)
        b.close()
    return out


def main():
    errors = []
    srv = serve()
    try:
        for w, h, tag in ((1440, 900, "desktop-1440"), (390, 844, "mobile-390")):
            res = run(w, h, tag, errors)
            print("\n### %s" % tag)
            for k, v in res.items():
                print(" ", k, "=", json.dumps(v, ensure_ascii=False)[:420])
        print("\nCONSOLE_ERRORS=%d" % len(errors))
        for e in errors[:25]:
            print("  ", e[:240])
    finally:
        srv.shutdown()


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""도쿄(JP_TOKYO)·타이베이(TW_TAIPEI) 지도 탑재 — 로컬 검증(Playwright).

work/kamf-aidodo 를 로컬 HTTP 로 띄우고 실제 검색 입력으로
- 「도쿄 카페」 → 지역 전환(JP_TOKYO)·지도 이동·카드
- 「시부야 맛집」 → JP_TOKYO + 시부야구(渋谷区) 필터
- 「타이베이 카페」 → TW_TAIPEI
- 상세 모달 — 이름·주소·전화·영업시간·LINE·출처·KAMF 추천
- ?region=JP_TOKYO 딥링크
- 기존 회귀(강남구 카페 / 나트랑 맛집)
- 1440×900 · 390×844 콘솔 에러 0 · 가로 넘침 0
"""
import json
import os
import threading
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SHOTS = os.path.join(ROOT, "screenshots", "intl")
os.makedirs(SHOTS, exist_ok=True)
PORT = 8813


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    h = partial(Quiet, directory=ROOT)
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def wait_ready(page, timeout=60):
    page.wait_for_function(
        "() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready() && window.KAMF_IKSAN.mapCenter()",
        timeout=timeout * 1000)


def search(page, q, wait_region=None, timeout=60, settle=5200):
    page.fill("#dirSearch", q)
    page.press("#dirSearch", "Enter")
    if wait_region:
        page.wait_for_function("c => window.KAMF_IKSAN.region() === c", arg=wait_region, timeout=timeout * 1000)
    page.wait_for_timeout(settle)


def state(page):
    return page.evaluate("""() => ({
      region: KAMF_IKSAN.region(),
      name: KAMF_IKSAN.regionName(),
      count: KAMF_IKSAN.count(),
      cards: document.querySelectorAll('#ikGrid .ik-card').length,
      firstName: (document.querySelector('#ikGrid .ik-name')||{}).textContent || '',
      firstMeta: (document.querySelector('#ikGrid .ik-menu')||{}).textContent || '',
      countText: (document.getElementById('ikCount')||{}).textContent || '',
      total: (document.querySelector('.ik-total')||{}).textContent || '',
      dong: (document.getElementById('ikDong')||{}).value || '',
      dongOpts: [...document.querySelectorAll('#ikDong option')].slice(0,4).map(o=>o.textContent),
      sidoOpts: [...document.querySelectorAll('#ikSido option')].filter(o=>/도쿄|타이베이|나트랑/.test(o.textContent)).map(o=>o.textContent),
      center: KAMF_IKSAN.mapCenter(),
      zoom: KAMF_IKSAN.mapZoom(),
      stats: KAMF_IKSAN.stats(),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    })""")


def modal_info(page):
    return page.evaluate("""() => ({
      open: !document.getElementById('ikModal').hidden,
      title: document.getElementById('ikModalTitle').textContent,
      sub: document.getElementById('ikModalSub').textContent,
      kv: [...document.querySelectorAll('#ikModalBody .ik-kv div')].map(d=>d.textContent.trim()),
      warn: (document.querySelector('#ikModalBody .ik-m-warn')||{}).textContent||'',
      links: [...document.querySelectorAll('#ikModalBody .ik-m-acts a')].map(a=>a.getAttribute('href')),
      rating: (document.querySelector('#ikRateHost')||{}).textContent||''
    })""")


def run(width, height, tag, errors):
    from playwright.sync_api import sync_playwright
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        ctx = b.new_context(viewport={"width": width, "height": height},
                            locale="ko-KR", timezone_id="Asia/Ho_Chi_Minh")
        page = ctx.new_page()
        page.on("console", lambda m: errors.append("%s console:%s:%s" % (tag, m.type, m.text))
                if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append("%s pageerror:%s" % (tag, e)))
        page.goto("http://127.0.0.1:%d/" % PORT, wait_until="domcontentloaded")
        wait_ready(page)
        page.wait_for_timeout(1000)
        out["initial"] = state(page)

        # 1) 도쿄 카페
        search(page, "도쿄 카페", "JP_TOKYO")
        out["tokyo_cafe"] = state(page)
        page.screenshot(path=os.path.join(SHOTS, "%s-01-tokyo-cafe.png" % tag))

        # 2) 시부야 맛집 — 구 필터
        search(page, "시부야 맛집", "JP_TOKYO")
        out["shibuya"] = state(page)
        page.screenshot(path=os.path.join(SHOTS, "%s-02-shibuya.png" % tag))

        # 3) 상세 모달 — 전화·영업시간·LINE·SNS가 실제로 있는 매장을 id 로 직접 연다
        page.evaluate("KAMF_IKSAN.openDetail('osm:n9921736607')")
        page.wait_for_selector("#ikModal.open", timeout=15000)
        page.wait_for_timeout(9000)
        out["modal"] = modal_info(page)
        page.screenshot(path=os.path.join(SHOTS, "%s-03-modal.png" % tag))
        page.click("#ikModal .modal-x")
        page.wait_for_timeout(400)

        # 4) 타이베이 카페
        search(page, "타이베이 카페", "TW_TAIPEI")
        out["taipei_cafe"] = state(page)
        page.screenshot(path=os.path.join(SHOTS, "%s-04-taipei-cafe.png" % tag))
        # 대만 관광서 등록(tw:) 매장 — 출처 표기·링크
        page.evaluate("KAMF_IKSAN.openDetail('tw:Attraction_379000000A_002166')")
        page.wait_for_selector("#ikModal.open", timeout=15000)
        page.wait_for_timeout(4000)
        out["taipei_modal"] = modal_info(page)
        page.screenshot(path=os.path.join(SHOTS, "%s-05-taipei-modal.png" % tag))
        page.click("#ikModal .modal-x")
        page.wait_for_timeout(400)

        # 5) 회귀 — 강남구 카페 / 나트랑 맛집
        search(page, "강남구 카페", "11680")
        out["gangnam"] = state(page)
        page.screenshot(path=os.path.join(SHOTS, "%s-06-gangnam.png" % tag))
        search(page, "나트랑 맛집", "NT")
        out["nhatrang"] = state(page)

        # 6) 딥링크
        page.goto("http://127.0.0.1:%d/?region=JP_TOKYO" % PORT, wait_until="domcontentloaded")
        wait_ready(page)
        page.wait_for_timeout(3000)
        out["deeplink"] = state(page)
        out["deeplink_url"] = page.url

        # 7) 지역 선택기에서 도쿄 선택
        page.select_option("#ikSido", "EXTJP")
        page.wait_for_timeout(500)
        out["picker_tokyo"] = page.evaluate("""() => ({
          sido: (document.getElementById('ikSido')||{}).value,
          sg: [...document.querySelectorAll('#ikSigungu option')].map(o=>o.textContent)
        })""")
        page.select_option("#ikSigungu", "JP_TOKYO")
        page.wait_for_timeout(5200)
        out["picked_tokyo"] = state(page)
        page.screenshot(path=os.path.join(SHOTS, "%s-07-picker.png" % tag))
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
                print(" ", k, "=", json.dumps(v, ensure_ascii=False)[:900])
        print("\nCONSOLE_ERRORS=%d" % len(errors))
        for e in errors[:25]:
            print("  ", e[:300])
    finally:
        srv.shutdown()


if __name__ == "__main__":
    main()

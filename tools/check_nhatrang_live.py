#!/usr/bin/env python3
"""나트랑 탑재 — 라이브(kamf.aidodo.kr) 검증.

1440×900 · 390×844 두 폭에서 실제 검색 입력으로
- 「나트랑 맛집」 지역 전환·지도 이동(12.2x, 109.1x)·카드 20장·3사 종합(KAMF 추천)
- 「정보 보기」 모달: 실시간 평점(구글)·전화·영업시간·OSM 링크
- 「나트랑 스파」·「나트랑 카페」
- 기존 한국 검색(보라동 맛집·강남구 카페) 회귀
- ?region=NT 딥링크
- 콘솔 에러 0 · 가로 넘침 0px
스크린샷은 screenshots/nhatrang/ 에 저장한다.
"""
import json
import os
from playwright.sync_api import sync_playwright

BASE = "https://kamf.aidodo.kr/"
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SHOTS = os.path.join(ROOT, "screenshots", "nhatrang")
os.makedirs(SHOTS, exist_ok=True)


def wait_ready(page, timeout=60):
    page.wait_for_function(
        "() => window.KAMF_IKSAN && KAMF_IKSAN.ready() && KAMF_IKSAN.mapCenter()", timeout=timeout * 1000)


def search(page, q, region, wait_ms=5200):
    page.fill("#dirSearch", q)
    page.press("#dirSearch", "Enter")
    page.wait_for_function("c => KAMF_IKSAN.region() === c", arg=region, timeout=60000)
    page.wait_for_timeout(wait_ms)


def state(page):
    return page.evaluate("""() => ({
      region: KAMF_IKSAN.region(), name: KAMF_IKSAN.regionName(), count: KAMF_IKSAN.count(),
      cards: document.querySelectorAll('#ikGrid .ik-card').length,
      chips: [...document.querySelectorAll('#ikGrid .ik-card .ik-chip')].slice(0,3).map(c=>c.textContent),
      aiLines: [...document.querySelectorAll('#ikGrid .ik-ai-line')].slice(0,2).map(c=>c.textContent),
      countText: (document.getElementById('ikCount')||{}).textContent,
      total: (document.querySelector('.ik-total')||{}).textContent,
      batch: KAMF_IKSAN.batchState(),
      center: KAMF_IKSAN.mapCenter(), zoom: KAMF_IKSAN.mapZoom(),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    })""")


def run(width, height, tag, errors):
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        ctx = b.new_context(viewport={"width": width, "height": height}, locale="ko-KR")
        page = ctx.new_page()
        page.on("console", lambda m: errors.append("%s console:%s" % (tag, m.text)) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append("%s pageerror:%s" % (tag, e)))
        page.goto(BASE, wait_until="domcontentloaded")
        wait_ready(page)
        page.wait_for_timeout(1500)
        out["initial"] = state(page)

        search(page, "나트랑 맛집", "NT")
        # 3사 종합(구글)이 끝날 때까지
        try:
            page.wait_for_function(
                "() => { const s = KAMF_IKSAN.batchState(); return s.state === 'done' || s.state === 'defer' || s.state === 'err'; }",
                timeout=45000)
        except Exception:
            pass
        page.wait_for_timeout(800)
        out["matjip"] = state(page)
        page.screenshot(path=os.path.join(SHOTS, "%s-01-nhatrang-matjip.png" % tag))

        page.click("#ikGrid .ik-card .ik-btn.p")
        page.wait_for_selector("#ikModal.open", timeout=15000)
        page.wait_for_timeout(9000)
        out["modal"] = page.evaluate("""() => ({
          title: document.getElementById('ikModalTitle').textContent,
          sub: document.getElementById('ikModalSub').textContent,
          kv: [...document.querySelectorAll('#ikModalBody .ik-kv div')].map(d=>d.textContent.trim()),
          rec: (document.querySelector('#ikRateHost .ik-rec-v')||{}).textContent||'',
          recBasis: (document.querySelector('#ikRateHost .ik-rec-b')||{}).textContent||'',
          cells: [...document.querySelectorAll('#ikRateHost .ik-rate-grid .ik-rate')].map(c=>c.textContent.trim().slice(0,70)),
          links: [...document.querySelectorAll('#ikModalBody .ik-m-acts a')].map(a=>a.getAttribute('href'))
        })""")
        page.screenshot(path=os.path.join(SHOTS, "%s-02-nhatrang-modal.png" % tag))
        page.click("#ikModal .modal-x")
        page.wait_for_timeout(500)

        search(page, "나트랑 스파", "NT", 3000)
        out["spa"] = state(page)
        page.screenshot(path=os.path.join(SHOTS, "%s-03-nhatrang-spa.png" % tag))

        search(page, "나트랑 카페", "NT", 2500)
        out["cafe"] = state(page)

        search(page, "보라동 맛집", "41463")
        out["kr_dong"] = state(page)

        search(page, "강남구 카페", "11680")
        out["kr_gu"] = state(page)
        page.screenshot(path=os.path.join(SHOTS, "%s-04-regression-gangnam.png" % tag))

        # ?region=NT 딥링크
        page.goto(BASE + "?region=NT", wait_until="domcontentloaded")
        wait_ready(page)
        page.wait_for_timeout(2500)
        out["deeplink"] = state(page)

        # DB 현황 카드(나트랑 항목)
        page.evaluate("document.getElementById('dfDb').scrollIntoView()")
        page.wait_for_timeout(600)
        page.screenshot(path=os.path.join(SHOTS, "%s-05-db-stats.png" % tag))
        out["db_stat"] = page.evaluate(
            "() => [...document.querySelectorAll('#dfDb .df-stat')].map(a=>a.textContent.trim().slice(0,90))")
        b.close()
    return out


def main():
    errors = []
    for w, h, tag in ((1440, 900, "live-desktop-1440"), (390, 844, "live-mobile-390")):
        res = run(w, h, tag, errors)
        print("\n### %s" % tag)
        for k, v in res.items():
            print(" ", k, "=", json.dumps(v, ensure_ascii=False)[:700])
    print("\nCONSOLE_ERRORS=%d" % len(errors))
    for e in errors[:20]:
        print("  ", e[:260])


if __name__ == "__main__":
    main()

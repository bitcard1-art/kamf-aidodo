#!/usr/bin/env python3
"""도쿄·타이베이 라이브 검증 — https://kamf.aidodo.kr/ (Playwright, 1440×900 · 390×844).

확인
- 「도쿄 카페」 · 「시부야 맛집」 · 「타이베이 카페」 · 「강남구 카페」 · 「나트랑 맛집」
- 지역 선택기(시·도 → 시·군·구)에 일본·도쿄 / 대만·타이베이
- 상세 모달 — 전화·영업시간·LINE·출처 / KAMF 추천 ★ 배지
- DB 현황 카드 · 콘솔 에러 0 · 가로 넘침 0
"""
import json
import os
import sys

BASE = "https://kamf.aidodo.kr/"
SHOTS = os.path.join(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")), "screenshots", "intl-live")
os.makedirs(SHOTS, exist_ok=True)

CASES = [
    ("tokyo_cafe", "도쿄 카페", "JP_TOKYO"),
    ("shibuya", "시부야 맛집", "JP_TOKYO"),
    ("taipei_cafe", "타이베이 카페", "TW_TAIPEI"),
    ("gangnam", "강남구 카페", "11680"),
    ("nhatrang", "나트랑 맛집", "NT"),
]


def wait_ready(page, timeout=90):
    page.wait_for_function(
        "() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready() && window.KAMF_IKSAN.mapCenter()",
        timeout=timeout * 1000)


def state(page):
    return page.evaluate("""() => ({
      region: KAMF_IKSAN.region(),
      count: KAMF_IKSAN.count(),
      cards: document.querySelectorAll('#ikGrid .ik-card').length,
      firstName: (document.querySelector('#ikGrid .ik-name')||{}).textContent || '',
      firstMeta: (document.querySelector('#ikGrid .ik-menu')||{}).textContent || '',
      countText: (document.getElementById('ikCount')||{}).textContent || '',
      dong: (document.getElementById('ikDong')||{}).value || '',
      sidoOpts: [...document.querySelectorAll('#ikSido option')].filter(o=>/도쿄|타이베이|나트랑/.test(o.textContent)).map(o=>o.textContent),
      pickLabel: (document.getElementById('ikSido')||{}).selectedOptions ? [...document.getElementById('ikSido').selectedOptions].map(o=>o.textContent).join('') : '',
      stats: KAMF_IKSAN.stats(),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    })""")


def run(width, height, tag, errors, results):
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
        page.goto(BASE, wait_until="domcontentloaded")
        wait_ready(page)
        page.wait_for_timeout(1500)
        out["initial"] = state(page)
        out["dbcards"] = page.evaluate("""() => [...document.querySelectorAll('#dfDb .df-stat')].map(a=>({
            n: (a.querySelector('.df-stat-n')||{}).textContent||'',
            t: (a.querySelector('.df-stat-t')||{}).textContent||'' }))""")
        page.screenshot(path=os.path.join(SHOTS, "%s-00-initial.png" % tag), full_page=False)

        for key, q, region in CASES:
            t0 = page.evaluate("() => performance.now()")
            page.fill("#dirSearch", q)
            page.press("#dirSearch", "Enter")
            page.wait_for_function("c => window.KAMF_IKSAN.region() === c", arg=region, timeout=90000)
            page.wait_for_function("() => document.querySelectorAll('#ikGrid .ik-card').length > 0", timeout=60000)
            page.wait_for_timeout(3500)
            st = state(page)
            st["switch_ms"] = round(page.evaluate("() => performance.now()") - t0)
            out[key] = st
            page.screenshot(path=os.path.join(SHOTS, "%s-%s.png" % (tag, key)), full_page=False)

        # 상세 모달 — 전화·영업시간·LINE 이 실제로 있는 도쿄 매장
        page.fill("#dirSearch", "도쿄")
        page.press("#dirSearch", "Enter")
        page.wait_for_function("c => window.KAMF_IKSAN.region() === c", arg="JP_TOKYO", timeout=90000)
        page.wait_for_timeout(2500)
        page.evaluate("KAMF_IKSAN.openDetail('osm:n9921736607')")
        page.wait_for_selector("#ikModal.open", timeout=20000)
        page.wait_for_timeout(12000)
        out["modal"] = page.evaluate("""() => ({
          title: document.getElementById('ikModalTitle').textContent,
          sub: document.getElementById('ikModalSub').textContent,
          kv: [...document.querySelectorAll('#ikModalBody .ik-kv div')].map(d=>d.textContent.trim()),
          links: [...document.querySelectorAll('#ikModalBody .ik-m-acts a')].map(a=>a.getAttribute('href')),
          rating: (document.querySelector('#ikRateHost')||{}).textContent||''
        })""")
        page.screenshot(path=os.path.join(SHOTS, "%s-09-modal.png" % tag), full_page=False)
        page.click("#ikModal .modal-x")
        page.wait_for_timeout(500)

        # 카드의 KAMF 추천 배지(묶음 점수) — 도쿄 카페 결과에서 배지가 뜨는지
        page.fill("#dirSearch", "도쿄 카페")
        page.press("#dirSearch", "Enter")
        page.wait_for_timeout(16000)
        out["badge"] = page.evaluate("""() => {
          const chips = [...document.querySelectorAll('#ikGrid .ik-chip')].map(c=>c.textContent.trim());
          return {chips: chips.slice(0,8), kamf: chips.filter(t=>/KAMF/.test(t)).length,
                  note: (document.querySelector('.ik-batchnote')||{}).textContent||''};
        }""")
        page.screenshot(path=os.path.join(SHOTS, "%s-10-badge.png" % tag), full_page=False)

        # 딥링크
        page.goto(BASE + "?region=TW_TAIPEI", wait_until="domcontentloaded")
        wait_ready(page)
        page.wait_for_timeout(2500)
        out["deeplink"] = state(page)
        out["deeplink_url"] = page.url
        b.close()
    results[tag] = out


def main():
    errors, results = [], {}
    for w, h, tag in ((1440, 900, "live-desktop-1440"), (390, 844, "live-mobile-390")):
        run(w, h, tag, errors, results)
        print("\n### %s" % tag)
        for k, v in results[tag].items():
            print(" ", k, "=", json.dumps(v, ensure_ascii=False)[:1000])
    print("\nCONSOLE_ERRORS=%d" % len(errors))
    for e in errors[:25]:
        print("  ", e[:300])


if __name__ == "__main__":
    main()

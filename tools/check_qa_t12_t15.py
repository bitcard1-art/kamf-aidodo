#!/usr/bin/env python3
"""KAMF QA 수정 검증 — T12(업종 필터 불일치·AI 스캔 이유) · T15(검색 안내·빈 화면) · T23(손님/사장님 진입) · T26(푸터·404).

usage:
  sh tools/run_local.sh tools/check_qa_t12_t15.py local
  LD_LIBRARY_PATH=... python3 tools/check_qa_t12_t15.py live

측정:
- 「강남구 카페」: 업종(카페) 일치가 상호 부분 일치(카페114 등)보다 위인지, 첫 20곳 업종 분포
- 「나트랑 맛집」: 547곳 회귀
- 「나트랑 스파」·「익산 서울식당」
- 요약(#dfAiNote/#ikCount)·목록(#ikGrid)·지도 핀(#ikMap? KAMF_IKSAN 카운트)의 일치
- 검색창 아래 예시 칩 3개·데이터 고지
- AI 스캔 버튼 이유 표시(title/힌트)
- 로그인 위젯의 「로그인」 라벨 · /account/?next=...?mode=owner 흐름
- 푸터 02-1544-7668 · ydlee@krsys.net · 약관/개인정보
- 404.html (라이브는 /no-such-page)
- 콘솔 에러 0 · 가로 넘침 0
"""
import json
import os
import sys
from playwright.sync_api import sync_playwright

MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
TAG = sys.argv[2] if len(sys.argv) > 2 else ""
BASE = (os.environ.get("BASE") or ("http://127.0.0.1:8788" if MODE == "local" else "https://kamf.aidodo.kr")).rstrip("/") + "/"
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SHOTS = os.path.join(ROOT, "screenshots", "qa-t12-t15")
os.makedirs(SHOTS, exist_ok=True)
OUT = {}


def wait_ready(page, timeout=90):
    page.wait_for_function(
        "() => window.KAMF_IKSAN && KAMF_IKSAN.ready() && KAMF_IKSAN.mapCenter()", timeout=timeout * 1000)


def cards(page, n=20):
    return page.evaluate("""(n) => [...document.querySelectorAll('#ikGrid .ik-card')].slice(0, n).map(c => ({
        name: (c.querySelector('.ik-name')||{}).textContent,
        cat: (c.querySelector('.ik-menu')||{}).textContent,
        pills: [...c.querySelectorAll('.ik-pill')].map(p=>p.textContent),
        score: (c.querySelector('.ik-rec')||{}).textContent
      }))""", n)


def snap(page):
    return page.evaluate("""() => ({
      region: window.KAMF_IKSAN ? KAMF_IKSAN.region() : '',
      name: window.KAMF_IKSAN ? KAMF_IKSAN.regionName() : '',
      ikCount: (document.getElementById('ikCount')||{}).textContent,
      count: window.KAMF_IKSAN ? KAMF_IKSAN.count() : 0,
      results: window.KAMF_IKSAN && KAMF_IKSAN.results ? KAMF_IKSAN.results() : null,
      aiNote: (document.getElementById('dfAiNote')||{}).textContent,
      dirEmpty: !(document.getElementById('dirEmpty')||{}).hidden,
      dirCount: (document.getElementById('dirCount')||{}).textContent,
      mapCenter: window.KAMF_IKSAN ? KAMF_IKSAN.mapCenter() : null,
      mapZoom: window.KAMF_IKSAN ? KAMF_IKSAN.mapZoom() : null,
      exampleChips: [...document.querySelectorAll('[data-dexample]')].map(b=>b.textContent.trim()),
      searchHint: (document.getElementById('dfSearchHint')||{}).textContent,
      scanTitle: (document.querySelector('[data-dscan]')||{}).title,
      scanAria: (document.querySelector('[data-dscan]')||{}).getAttribute ? document.querySelector('[data-dscan]').getAttribute('aria-disabled') : null,
      scanHint: (document.getElementById('dfScanHint')||{}).textContent,
      loginLabels: [...document.querySelectorAll('#ownerLoginBtn span')].map(s=>s.textContent),
      accountWidget: (document.getElementById('aidodoAccount')||{}).textContent,
      footer: (document.querySelector('.foot-legal')||{}).textContent,
      biz: (document.querySelector('#biz-info')||{}).textContent,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    })""")


def search(page, q, region=None, wait_ms=4500):
    page.fill("#dirSearch", q)
    page.press("#dirSearch", "Enter")
    if region:
        page.wait_for_function("c => KAMF_IKSAN.region() === c", arg=region, timeout=90000)
    page.wait_for_timeout(wait_ms)


def run(width, height, tag, errors):
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        ctx = b.new_context(viewport={"width": width, "height": height}, locale="ko-KR")
        page = ctx.new_page()
        page.on("console", lambda m: errors.append("%s console:%s %s" % (tag, m.text, m.location.get('url', ''))) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append("%s pageerror:%s" % (tag, e)))
        page.goto(BASE, wait_until="domcontentloaded")
        wait_ready(page)
        page.wait_for_timeout(1200)
        out["initial"] = snap(page)
        page.screenshot(path=os.path.join(SHOTS, "%s-00-initial.png" % tag))

        search(page, "강남구 카페", "11680")
        out["gangnam_cafe"] = snap(page)
        out["gangnam_cafe"]["top"] = cards(page, 20)
        page.screenshot(path=os.path.join(SHOTS, "%s-01-gangnam-cafe.png" % tag))

        search(page, "나트랑 맛집", "NT", 5200)
        out["nhatrang_food"] = snap(page)
        out["nhatrang_food"]["top"] = cards(page, 6)
        page.screenshot(path=os.path.join(SHOTS, "%s-02-nhatrang-matjip.png" % tag))

        search(page, "나트랑 스파", None, 4200)
        out["nhatrang_spa"] = snap(page)
        out["nhatrang_spa"]["top"] = cards(page, 6)

        search(page, "익산 서울식당", "52140", 3800)
        out["iksan_seoul"] = snap(page)
        out["iksan_seoul"]["top"] = cards(page, 6)
        out["iksan_seoul"]["pilotCards"] = page.evaluate(
            "() => [...document.querySelectorAll('#dirGrid .df-card')].map(c => c.textContent.slice(0,120))")

        # 빈 결과
        search(page, "강남구 없는가게이름zzz", None, 3000)
        out["empty"] = snap(page)
        out["empty"]["emptyText"] = page.evaluate("() => (document.getElementById('ikNote')||{}).textContent")
        page.screenshot(path=os.path.join(SHOTS, "%s-03-empty.png" % tag))

        # AI 스캔 버튼 이유
        out["scan"] = page.evaluate("""() => {
          const b = document.querySelector('[data-dscan]');
          return b ? { title: b.title, aria: b.getAttribute('aria-disabled'), cls: b.className, html: b.outerHTML.slice(0, 300) } : null;
        }""")

        ctx.close()
        b.close()
    return out


def main():
    errors = []
    res = {"mode": MODE, "base": BASE}
    res["d1440"] = run(1440, 900, "d1440", errors)
    res["m390"] = run(390, 844, "m390", errors)

    # 404 (라이브만 — 로컬 http.server 는 커스텀 404 를 주지 않는다)
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        page = b.new_page(viewport={"width": 1440, "height": 900})
        r = page.goto(BASE + "no-such-page-qa-check", wait_until="domcontentloaded")
        page.wait_for_timeout(600)
        res["404"] = {
            "status": r.status if r else None,
            "title": page.title(),
            "text": page.evaluate("() => document.body.innerText.slice(0, 600)"),
            "hasHome": page.evaluate("() => !!document.querySelector('a[href=\"/\"],a[href=\"./\"]')"),
        }
        page.screenshot(path=os.path.join(SHOTS, "d1440-04-404.png"))
        b.close()

    res["errors"] = errors
    print(json.dumps(res, ensure_ascii=False, indent=1))
    with open(os.path.join(ROOT, "tools", "qa_%s%s.json" % (MODE, ("-" + TAG) if TAG else "")), "w") as f:
        json.dump(res, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()

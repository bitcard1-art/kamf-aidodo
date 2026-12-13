#!/usr/bin/env python3
"""중국 10개 도시 라이브 검증 — Playwright 1440×900 · 390×844.

확인
- 상하이·베이징·광저우·선전·항저우·청두·충칭·난징·쑤저우·시안 검색 → 그 도시로 이동·매장 수·카드·지도 핀
- DB 현황(해외 46개 도시 226,779곳 · 합계 2,980,557) 표기
- 콘솔 에러 0 · 가로 넘침 0px · 스크린샷 screenshots/china-expand-2026-12-13/

usage: python3 tools/check_china_live.py [base_url]
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "https://kamf.aidodo.kr/")
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, "..", "screenshots", "china-expand-2026-12-13"))
os.makedirs(OUT, exist_ok=True)

CASES = [
    ("shanghai", "상하이 맛집", "CN_SHANGHAI"),
    ("beijing", "베이징 맛집", "CN_BEIJING"),
    ("guangzhou", "광저우 맛집", "CN_GUANGZHOU"),
    ("shenzhen", "선전 맛집", "CN_SHENZHEN"),
    ("hangzhou", "항저우 맛집", "CN_HANGZHOU"),
    ("chengdu", "청두 맛집", "CN_CHENGDU"),
    ("chongqing", "충칭 맛집", "CN_CHONGQING"),
    ("nanjing", "난징 맛집", "CN_NANJING"),
    ("suzhou", "쑤저우 맛집", "CN_SUZHOU"),
    ("xian", "시안 맛집", "CN_XIAN"),
]


def front(pg):
    return pg.evaluate("""()=>({
      title: document.title,
      kicker: [...document.querySelectorAll('.pl-kicker span')].map(s=>s.textContent.trim()).filter(Boolean),
      h1: (document.querySelector('.pl-h1')||{}).textContent||'',
      tag: (document.querySelector('.pl-tag')||{}).textContent||'',
      hint: (document.querySelector('#dfSearchHint')||{}).textContent||'',
      dbsum: (document.querySelector('.ik-dbsum')||{}).textContent||'',
      cards: [...document.querySelectorAll('#dfDb .df-stat-n')].map(n=>n.textContent),
      intlTotal: (window.KAMF_INTL||{}).total,
      intlCities: Object.keys(((window.KAMF_INTL||{}).cities)||{}).length
    })""")


def state(pg):
    return pg.evaluate("""()=>({region:KAMF_IKSAN.region(),count:KAMF_IKSAN.count(),
      center:KAMF_IKSAN.mapCenter(),zoom:KAMF_IKSAN.mapZoom(),
      cards:document.querySelectorAll('#ikGrid .ik-card').length,
      pins:document.querySelectorAll('.leaflet-marker-icon').length,
      ctext:(document.getElementById('ikCount')||{}).textContent||'',
      lsTotal:(document.getElementById('dfLsTotal')||{}).textContent||'',
      overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth})""")


def run(width, height, tag, results, errors):
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        ctx = b.new_context(viewport={"width": width, "height": height}, locale="ko-KR",
                            timezone_id="Asia/Ho_Chi_Minh")
        pg = ctx.new_page()
        pg.on("console", lambda m: errors.append("%s console:%s:%s" % (tag, m.type, m.text))
              if m.type == "error" else None)
        pg.on("pageerror", lambda e: errors.append("%s pageerror:%s" % (tag, e)))
        pg.goto(BASE, wait_until="domcontentloaded")
        pg.wait_for_function("()=>window.KAMF_IKSAN && KAMF_IKSAN.ready() && KAMF_IKSAN.mapCenter()",
                            timeout=120000)
        pg.wait_for_timeout(2500)
        out = {"front": front(pg), "initial": state(pg)}
        pg.screenshot(path=os.path.join(OUT, "%s-00-front.png" % tag))
        for key, q, region in CASES:
            t0 = pg.evaluate("()=>performance.now()")
            pg.fill("#dirSearch", q)
            pg.press("#dirSearch", "Enter")
            try:
                pg.wait_for_function("c=>window.KAMF_IKSAN.region()===c", arg=region, timeout=90000)
            except Exception:  # noqa: BLE001
                pass
            pg.wait_for_timeout(6000)
            st = state(pg)
            st["ms"] = round(pg.evaluate("()=>performance.now()") - t0)
            st["query"] = q
            out[key] = st
            pg.screenshot(path=os.path.join(OUT, "%s-01-%s.png" % (tag, key)))
            if key in ("shanghai", "shenzhen"):
                pg.evaluate("()=>document.getElementById('dfMapWrap').scrollIntoView({block:'center'})")
                pg.wait_for_timeout(900)
                pg.screenshot(path=os.path.join(OUT, "%s-02-%s-map.png" % (tag, key)))
                pg.evaluate("()=>window.scrollTo(0,0)")
        # 국가 선택기 → 중국
        try:
            pg.select_option("#ikSido", "EXTCN")
            pg.wait_for_timeout(600)
            out["cn_options"] = pg.evaluate(
                "()=>[...document.querySelectorAll('#ikSigungu option')].map(o=>o.textContent)")
            pg.select_option("#ikSigungu", "CN_GUANGZHOU")
            pg.wait_for_timeout(3500)
            out["select_guangzhou"] = state(pg)
            pg.screenshot(path=os.path.join(OUT, "%s-03-select-guangzhou.png" % tag))
        except Exception as e:  # noqa: BLE001
            out["cn_options_error"] = str(e)[:200]
        # 딥링크
        pg.goto(BASE + "?region=CN_SHENZHEN", wait_until="domcontentloaded")
        pg.wait_for_function("()=>window.KAMF_IKSAN && KAMF_IKSAN.ready() && KAMF_IKSAN.mapCenter()",
                            timeout=120000)
        pg.wait_for_timeout(3000)
        out["deeplink_shenzhen"] = state(pg)
        pg.screenshot(path=os.path.join(OUT, "%s-04-deeplink-shenzhen.png" % tag))
        b.close()
    results[tag] = out


def main():
    results, errors = {}, []
    for w, h, tag in ((1440, 900, "cn-d1440"), (390, 844, "cn-m390")):
        run(w, h, tag, results, errors)
        print("\n###", tag)
        print(json.dumps(results[tag], ensure_ascii=False)[:5000])
    print("\nCONSOLE_ERRORS=%d" % len(errors))
    for e in errors[:20]:
        print("  ", e[:240])
    with open(os.path.join(OUT, "live-verify.json"), "w", encoding="utf-8") as f:
        json.dump({"base": BASE, "results": results, "errors": errors}, f,
                  ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()

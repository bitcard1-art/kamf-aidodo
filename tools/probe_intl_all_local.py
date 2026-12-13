#!/usr/bin/env python3
"""해외 전체 도시 로컬 점검 — sh tools/run_local.sh tools/probe_intl_all_local.py

검색어 → 도시 전환 · 건수 · 지도 중심 · 구(區) 필터 · 콘솔 에러 · 가로 넘침.
"""
import json
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8788')
CASES = [
    ("osaka", "오사카 맛집", "JP_OSAKA"),
    ("bangkok", "방콕 마사지", "TH_BANGKOK"),
    ("paris", "파리 카페", "FR_PARIS"),
    ("ny", "뉴욕 맛집", "US_NEWYORK"),
    ("gangnam", "강남구 카페", "11680"),
    ("tokyo", "도쿄 카페", "JP_TOKYO"),
    ("nhatrang", "나트랑 맛집", "NT"),
    ("shibuya", "시부야 맛집", "JP_TOKYO"),
    ("hongkong", "홍콩", "HK_HONGKONG"),
    ("bali", "발리", "ID_BALI"),
    ("shanghai", "상하이", "CN_SHANGHAI"),
    ("singapore", "싱가포르", "SG_SINGAPORE"),
    ("singapore_cafe", "싱가포르 카페", "SG_SINGAPORE"),
    ("dosan", "도톤보리 맛집", "JP_OSAKA"),
    ("asakusa", "아사쿠사", "JP_TOKYO"),
    ("la_short", "LA 맛집", "US_LOSANGELES"),
    ("plaza_guard", "plaza", None),
    ("gyoto", "교토 카페", "JP_KYOTO"),
    ("hanoi", "하노이 카페", "VN_HANOI"),
    ("tainan", "타이난 맛집", "TW_TAINAN"),
    ("macau", "마카오", "MO_MACAU"),
    ("london_soho", "런던 소호 카페", "GB_LONDON"),
    ("barcelona", "바르셀로나 맛집", "ES_BARCELONA"),
]


def main():
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        pg = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR").new_page()
        pg.on("console", lambda m: errs.append("console:%s:%s" % (m.type, m.text)) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror:%s" % e))
        pg.goto(BASE + "/", wait_until="domcontentloaded")
        pg.wait_for_function("() => window.KAMF_IKSAN && KAMF_IKSAN.ready()", timeout=60000)
        pg.wait_for_timeout(1200)
        print("sido:", json.dumps(pg.evaluate(
            "()=>[...document.querySelectorAll('#ikSido option')].map(o=>o.textContent)"), ensure_ascii=False))
        for key, q, region in CASES:
            t0 = pg.evaluate("()=>performance.now()")
            pg.fill("#dirSearch", q)
            pg.press("#dirSearch", "Enter")
            if region:
                try:
                    pg.wait_for_function("c=>window.KAMF_IKSAN.region()===c", arg=region, timeout=45000)
                except Exception:
                    print(key, q, "REGION FAIL", pg.evaluate("()=>KAMF_IKSAN.region()"))
                    continue
            pg.wait_for_timeout(2400)
            st = pg.evaluate("""()=>({region:KAMF_IKSAN.region(),count:KAMF_IKSAN.count(),
              center:KAMF_IKSAN.mapCenter(),cards:document.querySelectorAll('#ikGrid .ik-card').length,
              ctext:(document.getElementById('ikCount')||{}).textContent||'',
              dong:(document.getElementById('ikDong')||{}).value||'',
              overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth})""")
            st['ms'] = round(pg.evaluate("()=>performance.now()") - t0)
            print(key, "|", q, "|", json.dumps(st, ensure_ascii=False))
        # 지역 검색 입력창(datalist) — 해외 도시
        labels = pg.evaluate("()=>[...document.querySelectorAll('#ikNationAll option')].map(o=>o.value)")
        print("datalist sample:", [x for x in labels if any(c in x for c in ('오사카', '방콕', '파리', '뉴욕', '도쿄'))][:12])
        b.close()
    print("ERRORS", len(errs))
    for e in errs[:10]:
        print("  ", e[:180])


if __name__ == '__main__':
    main()

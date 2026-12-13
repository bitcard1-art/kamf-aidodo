#!/usr/bin/env python3
"""해외 확장 로컬 점검 2 — 선택기 경로·딥링크·다국어 검색·상세 모달."""
import json
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8788')


def st(pg):
    return pg.evaluate("""()=>({region:KAMF_IKSAN.region(),count:KAMF_IKSAN.count(),
      ctext:(document.getElementById('ikCount')||{}).textContent||'',
      center:KAMF_IKSAN.mapCenter(),
      cards:document.querySelectorAll('#ikGrid .ik-card').length,
      ov:document.documentElement.scrollWidth-document.documentElement.clientWidth})""")


with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE + "/", wait_until="domcontentloaded")
    pg.wait_for_function("()=>window.KAMF_IKSAN && KAMF_IKSAN.ready()", timeout=60000)
    pg.wait_for_timeout(1200)

    # 1) 시·도 → 시·군·구 선택기
    pg.select_option('#ikSido', 'EXTJP')
    pg.wait_for_timeout(400)
    opts = pg.evaluate("()=>[...document.querySelectorAll('#ikSigungu option')].map(o=>o.textContent)")
    print("일본 시·군·구:", opts)
    pg.select_option('#ikSigungu', 'JP_OSAKA')
    pg.wait_for_timeout(2500)
    print("선택기 오사카:", json.dumps(st(pg), ensure_ascii=False))

    # 2) 딥링크
    for url in ('?region=JP_KYOTO', '?q=방콕 마사지', '?region=US_NEWYORK', '?q=파리 카페'):
        pg.goto(BASE + "/" + url, wait_until="domcontentloaded")
        pg.wait_for_function("()=>window.KAMF_IKSAN && KAMF_IKSAN.ready()", timeout=60000)
        pg.wait_for_timeout(2600)
        print(url, json.dumps(st(pg), ensure_ascii=False))

    # 3) 다국어 검색 (EN · JA · ZH)
    for lang, q in (('en', 'Osaka restaurants'), ('en', 'Bangkok massage'),
                    ('ja', '大阪 カフェ'), ('zh', '台北 咖啡'), ('vi', 'Đà Nẵng cà phê')):
        pg.evaluate("l=>{const s=document.getElementById('plLangSel');s.value=l;"
                    "s.dispatchEvent(new Event('change',{bubbles:true}));}", lang)
        pg.wait_for_timeout(600)
        pg.fill('#dirSearch', q)
        pg.press('#dirSearch', 'Enter')
        pg.wait_for_timeout(3200)
        print(lang, '|', q, '|', json.dumps(st(pg), ensure_ascii=False))
    pg.evaluate("()=>{const s=document.getElementById('plLangSel');s.value='ko';"
                "s.dispatchEvent(new Event('change',{bubbles:true}));}")
    pg.wait_for_timeout(500)

    # 4) 상세 모달 — 연락처가 있는 해외 매장(오사카)
    pg.fill('#dirSearch', '오사카')
    pg.press('#dirSearch', 'Enter')
    pg.wait_for_timeout(3000)
    bid = pg.evaluate("""()=>{const its=KAMF_IKSAN.items?KAMF_IKSAN.items():[];
      const it=its.find(x=>x.phone&&x.hours)||its.find(x=>x.phone)||its[0]; return it&&it.id;}""")
    print("modal target:", bid)
    if bid:
        pg.evaluate("id=>KAMF_IKSAN.openDetail(id)", bid)
        pg.wait_for_selector('#ikModal.open', timeout=15000)
        pg.wait_for_timeout(2500)
        print("modal:", json.dumps(pg.evaluate("""()=>({
          title:document.getElementById('ikModalTitle').textContent,
          sub:document.getElementById('ikModalSub').textContent,
          kv:[...document.querySelectorAll('#ikModalBody .ik-kv div')].map(d=>d.textContent.trim()).slice(0,8)
        })"""), ensure_ascii=False))
        pg.screenshot(path="screenshots/global-live/local-osaka-modal.png")
        pg.click('#ikModal .modal-x')
    b.close()
print("PAGE ERRORS", len(errs))
for e in errs[:6]:
    print("  ", e[:200])

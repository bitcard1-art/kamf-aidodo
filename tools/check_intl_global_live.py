#!/usr/bin/env python3
"""라이브 검증 — https://kamf.aidodo.kr/ 해외 36개 도시·글로벌 타이틀 (Playwright 1440×900 · 390×844).

확인
- 상단 아이브로우·타이틀·부제·검색 안내·DB 현황이 글로벌 수치(한국 275만 + 해외 36개 도시 21만)
- `오사카 맛집` · `방콕 마사지` · `파리 카페` · `뉴욕 맛집` · `강남구 카페` → 그 도시로 지도 이동(flyTo)
- 시·도 → 시·군·구 선택기(일본·오사카), 딥링크 `?region=` · `?q=`
- 콘솔 에러 0 · 가로 넘침 0px · 스크린샷 screenshots/global-live/
"""
import json
import os

from playwright.sync_api import sync_playwright

BASE = "https://kamf.aidodo.kr/"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'screenshots', 'global-live')
os.makedirs(OUT, exist_ok=True)

CASES = [
    ('osaka', '오사카 맛집', 'JP_OSAKA'),
    ('bangkok', '방콕 마사지', 'TH_BANGKOK'),
    ('paris', '파리 카페', 'FR_PARIS'),
    ('newyork', '뉴욕 맛집', 'US_NEWYORK'),
    ('gangnam', '강남구 카페', '11680'),
]


def front(pg):
    return pg.evaluate("""()=>({
      kicker: [...document.querySelectorAll('.pl-kicker span')].map(s=>s.textContent.trim()).filter(Boolean),
      h1: (document.querySelector('.pl-h1')||{}).textContent||'',
      tag: (document.querySelector('.pl-tag')||{}).textContent||'',
      hint: (document.querySelector('#dfSearchHint')||{}).textContent||'',
      chips: [...document.querySelectorAll('.df-ex')].map(b=>b.textContent),
      dbsum: (document.querySelector('.ik-dbsum')||{}).textContent||'',
      cards: [...document.querySelectorAll('#dfDb .df-stat-n')].map(n=>n.textContent),
      sido: [...document.querySelectorAll('#ikSido option')].map(o=>o.textContent)
    })""")


def state(pg):
    return pg.evaluate("""()=>({region:KAMF_IKSAN.region(),count:KAMF_IKSAN.count(),
      center:KAMF_IKSAN.mapCenter(),zoom:KAMF_IKSAN.mapZoom(),
      cards:document.querySelectorAll('#ikGrid .ik-card').length,
      ctext:(document.getElementById('ikCount')||{}).textContent||'',
      dong:(document.getElementById('ikDong')||{}).value||'',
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
                            timeout=90000)
        pg.wait_for_timeout(2000)
        out = {'front': front(pg), 'initial': state(pg)}
        pg.screenshot(path=os.path.join(OUT, '%s-01-front.png' % tag))
        for key, q, region in CASES:
            t0 = pg.evaluate("()=>performance.now()")
            pg.fill('#dirSearch', q)
            pg.press('#dirSearch', 'Enter')
            pg.wait_for_function("c=>window.KAMF_IKSAN.region()===c", arg=region, timeout=90000)
            pg.wait_for_timeout(6500)
            st = state(pg)
            st['ms'] = round(pg.evaluate("()=>performance.now()") - t0)
            out[key] = st
            pg.screenshot(path=os.path.join(OUT, '%s-02-%s.png' % (tag, key)))
            if key in ('osaka', 'paris'):
                pg.evaluate("()=>document.getElementById('dfMapWrap').scrollIntoView({block:'center'})")
                pg.wait_for_timeout(900)
                pg.screenshot(path=os.path.join(OUT, '%s-02b-%s-map.png' % (tag, key)))
                pg.evaluate("()=>window.scrollTo(0,0)")
        # 시·도 → 시·군·구 선택기
        pg.select_option('#ikSido', 'EXTTH')
        pg.wait_for_timeout(500)
        out['th_sigungu'] = pg.evaluate("()=>[...document.querySelectorAll('#ikSigungu option')].map(o=>o.textContent)")
        pg.select_option('#ikSigungu', 'TH_CHIANGMAI')
        pg.wait_for_timeout(3200)
        out['chiangmai'] = state(pg)
        pg.screenshot(path=os.path.join(OUT, '%s-03-chiangmai.png' % tag))
        # 딥링크
        pg.goto(BASE + '?region=JP_KYOTO', wait_until='domcontentloaded')
        pg.wait_for_function("()=>window.KAMF_IKSAN && KAMF_IKSAN.ready() && KAMF_IKSAN.mapCenter()",
                            timeout=90000)
        pg.wait_for_timeout(3000)
        out['deeplink_kyoto'] = state(pg)
        pg.screenshot(path=os.path.join(OUT, '%s-04-kyoto.png' % tag))
        b.close()
    results[tag] = out


def main():
    results, errors = {}, []
    for w, h, tag in ((1440, 900, 'live-d1440'), (390, 844, 'live-m390')):
        run(w, h, tag, results, errors)
        print('\n###', tag)
        print(json.dumps(results[tag], ensure_ascii=False)[:4000])
    print('\nCONSOLE_ERRORS=%d' % len(errors))
    for e in errors[:20]:
        print('  ', e[:240])
    with open(os.path.join(OUT, 'live-verify.json'), 'w', encoding='utf-8') as f:
        json.dump({'results': results, 'errors': errors}, f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()

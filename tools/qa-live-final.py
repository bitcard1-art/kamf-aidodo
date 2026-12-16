#!/usr/bin/env python3
"""최종 라이브 확인 — ①익산 검색은 정상 ②테스트 매장 0 ③기업 탭 담당자 한 줄 ④404 예시 링크."""
import asyncio, json, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1].rstrip('/')


async def main():
    rep = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        page = await ctx.new_page()
        errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)

        # ① 익산 검색 (정상 기능 유지)
        await page.goto(f'{BASE}/?q=' + '%EC%9D%B5%EC%82%B0%20%EB%A7%9B%EC%A7%91', wait_until='load')
        await page.wait_for_timeout(4000)
        rep['iksan_search'] = await page.evaluate("""() => ({
          region: (window.KAMF_IKSAN && window.KAMF_IKSAN.regionName) ? window.KAMF_IKSAN.regionName() : '',
          listHead: (document.querySelector('#dirList h2, .df-list h2, [id$="List"] h2') || {}).innerText || '',
          bodyHasIksan: document.body.innerText.indexOf('익산') >= 0
        })""")

        # ② 테스트 매장 검색
        await page.goto(f'{BASE}/?q=' + '%EC%84%9C%EC%9A%B8%EC%8B%9D%EB%8B%B9', wait_until='load')
        await page.wait_for_timeout(3000)
        rep['test_store_search'] = await page.evaluate("""() => ({
          body: document.body.innerText.slice(0, 400).replace(/\\n+/g, ' | ')
        })""")

        # ③ 기업 탭 담당자 한 줄 위치
        await page.goto(BASE + '/', wait_until='load')
        await page.wait_for_timeout(3000)
        try:
            await page.click('text=기업', timeout=5000)
            await page.wait_for_timeout(2500)
        except Exception as e:  # noqa: BLE001
            rep['ent_click'] = str(e)
        rep['enterprise'] = await page.evaluate("""() => {
          const sec = document.getElementById('secEntApply');
          if (!sec) return { found: false };
          const c = sec.querySelector('.sec-apply-contact');
          const form = sec.querySelector('#dfEntApplyForm');
          return { found: true, contact: c ? c.innerText.trim() : null,
                   underForm: !!(c && form && c.getBoundingClientRect().top > form.getBoundingClientRect().bottom - 1),
                   oldWho: !!sec.querySelector('.sec-apply-who') };
        }""")

        # ④ 404 예시
        await page.goto(BASE + '/no-such-page-' + str(int(asyncio.get_event_loop().time())), wait_until='load')
        await page.wait_for_timeout(1500)
        rep['404'] = await page.evaluate("""() => [...document.querySelectorAll('.examples a')].map(a => a.textContent.trim())""")

        rep['console_errors'] = errs
        await ctx.close()
        await b.close()
    print(json.dumps(rep, ensure_ascii=False, indent=2))


asyncio.run(main())

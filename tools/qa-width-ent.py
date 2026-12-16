#!/usr/bin/env python3
"""레이아웃 폭 진단 + 기업 탭 담당자 한 줄 위치 확인."""
import asyncio, json, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8811/'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/work/kamf-aidodo/screenshots/qa-seoul-default'


async def diag(page):
    return await page.evaluate("""() => {
      const de = document.documentElement;
      const over = [];
      document.querySelectorAll('body *').forEach(function (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.right > window.innerWidth + 1.5) {
          over.push({ tag: el.tagName, cls: (el.className || '').toString().slice(0, 60), right: Math.round(r.right) });
        }
      });
      return { innerWidth: window.innerWidth, scrollWidth: de.scrollWidth, scrollLeft: de.scrollLeft || window.scrollX,
               overflowCount: over.length, firstOverflow: over.slice(0, 8) };
    }""")


async def main():
    rep = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in (360, 390):
            ctx = await b.new_context(viewport={'width': w, 'height': 800}, device_scale_factor=2, locale='ko-KR')
            page = await ctx.new_page()
            await page.goto(BASE, wait_until='load')
            await page.wait_for_timeout(3000)
            rep[f'w{w}'] = await diag(page)
            await page.screenshot(path=f'{OUT}/width-{w}.png')
            await ctx.close()

        # 기업 탭 — 담당자 한 줄이 폼 아래(섹션 맨 뒤)에 있는지
        ctx = await b.new_context(viewport={'width': 390, 'height': 800}, device_scale_factor=2, locale='ko-KR')
        page = await ctx.new_page()
        await page.goto(BASE, wait_until='load')
        await page.wait_for_timeout(2500)
        try:
            await page.click('text=기업', timeout=5000)
            await page.wait_for_timeout(2500)
        except Exception as e:
            rep['ent_click_error'] = str(e)
        ent = await page.evaluate("""() => {
          const sec = document.getElementById('secEntApply');
          if (!sec) return { found: false };
          const form = sec.querySelector('#dfEntApplyForm');
          const c = sec.querySelector('.sec-apply-contact');
          const who = sec.querySelector('.sec-apply-who');
          const box = (el) => el ? el.getBoundingClientRect() : null;
          return {
            found: true,
            contactText: c ? c.innerText.trim() : null,
            contactBelowForm: !!(c && form && c.getBoundingClientRect().top > form.getBoundingClientRect().bottom - 1),
            oldWhoBlock: !!who,
            firstTextInSection: (sec.innerText || '').split('\\n').slice(0, 6)
          };
        }""")
        rep['enterprise'] = ent
        await page.screenshot(path=f'{OUT}/ent-390.png', full_page=False)
        if await page.query_selector('#secEntApply'):
            await page.evaluate("() => document.getElementById('secEntApply').scrollIntoView({block:'end'})")
            await page.wait_for_timeout(800)
            await page.screenshot(path=f'{OUT}/ent-bottom-390.png')
        await ctx.close()
        await b.close()
    print(json.dumps(rep, ensure_ascii=False, indent=2))


asyncio.run(main())

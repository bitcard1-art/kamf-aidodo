#!/usr/bin/env python3
"""kamf.aidodo.kr 외부 DB 출처 표기 숨김 — 화면 검증.

1440/390 폭, KO/EN 화면에서
  1) 첫 화면 2) 전국·글로벌 DB 현황 3) 매장 검색 결과 4) 매장 상세 모달
을 열어, 사용자에게 보이는 글자(innerText)에 수집 출처 표기
(OpenStreetMap / ODbL / Overture / Google Places / 공공데이터 /
 소상공인시장진흥공단 / 대만 관광서 / Taiwan Tourism / gplace: / osm:)가
남아 있는지, 콘솔 에러와 가로 넘침이 있는지 확인하고 스크린샷을 남긴다.

usage: python3 tools/qa_source_labels.py [BASE_URL] [OUT_DIR] [LABEL]
"""
import asyncio
import json
import os
import re
import sys

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8901'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'screenshots/qa-srclabels'
LABEL = sys.argv[3] if len(sys.argv) > 3 else 'local'

BAD = re.compile(
    r'OpenStreetMap|ODbL|Overture|Google Places|공공데이터|공공 데이터|'
    r'소상공인시장진흥|대만 관광서|Taiwan Tourism|gplace:|osm:',
    re.I,
)
SEARCH = {'ko': '국밥', 'en': 'bibimbap'}


async def visible_text(page):
    try:
        return await page.evaluate("() => document.body ? document.body.innerText : ''")
    except Exception:
        return ''


async def overflow(page):
    return await page.evaluate(
        """() => {
          const d = document.documentElement;
          const w = window.innerWidth;
          const wide = [];
          document.querySelectorAll('body *').forEach(el => {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.right > w + 1.5 && getComputedStyle(el).position !== 'fixed') {
              wide.push((el.id ? '#' + el.id : el.className || el.tagName) + ':' + Math.round(r.right));
            }
          });
          return {scroll: d.scrollWidth, inner: w, wide: wide.slice(0, 8)};
        }"""
    )


HIT_CONTEXT = """() => {
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const t = n.nodeValue || '';
    if (/OpenStreetMap|ODbL|Overture|Google Places|공공데이터|공공 데이터|소상공인시장진흥|대만 관광서|Taiwan Tourism|gplace:|osm:/i.test(t)) {
      const el = n.parentElement;
      out.push({text: t.trim().slice(0, 90), tag: el.tagName, cls: el.className, id: el.id || ''});
    }
  }
  return out;
}"""


async def scan(page, state, lang, shot_prefix, results):
    txt = await visible_text(page)
    hits = sorted({m.group(0) for m in BAD.finditer(txt)})
    contexts = await page.evaluate(HIT_CONTEXT) if hits else []
    ov = await overflow(page)
    results.append({
        'label': LABEL, 'lang': lang, 'state': state,
        'text_hits': hits,
        'text_hit_contexts': contexts,
        'scrollWidth': ov['scroll'], 'innerWidth': ov['inner'],
        'horizontal_overflow': ov['scroll'] > ov['inner'] + 1,
        'wide_elements': ov['wide'],
    })
    await page.screenshot(path=f'{OUT}/{shot_prefix}.png', full_page=False)
    return hits


async def run_case(browser, w, h, lang, results):
    ctx = await browser.new_context(viewport={'width': w, 'height': h}, locale='ko-KR' if lang == 'ko' else 'en-US')
    page = await ctx.new_page()
    console_errors, page_errors = [], []
    page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: page_errors.append(str(e)))

    tag = f"{LABEL}-{w}-{lang}"
    await page.goto(f'{BASE}/?lang={lang}', wait_until='networkidle', timeout=60000)
    await page.wait_for_timeout(1200)
    await page.screenshot(path=f'{OUT}/{tag}-1-first.png')

    # 1) 첫 화면
    await scan(page, 'first', lang, f'{tag}-1-first', results)

    # 2) DB 현황
    try:
        await page.evaluate("() => { const d = document.getElementById('dfMore'); if (d) d.open = true; }")
        await page.wait_for_timeout(400)
        await page.evaluate("() => { const el = document.getElementById('dfDb'); if (el) el.scrollIntoView({block:'start'}); }")
        await page.wait_for_timeout(900)
        await scan(page, 'db-status', lang, f'{tag}-2-db', results)
    except Exception as e:
        results.append({'label': LABEL, 'lang': lang, 'state': 'db-status', 'error': str(e)})

    # 3) 매장 검색 결과
    try:
        await page.evaluate("() => window.scrollTo(0, 0)")
        await page.wait_for_timeout(300)
        box = page.locator('input#dirSearch:visible').first
        await box.click()
        await box.fill(SEARCH[lang])
        await box.press('Enter')
        await page.wait_for_timeout(3500)
        await page.evaluate("() => { const el = document.getElementById('ikResultsTitle'); if (el) el.scrollIntoView({block:'start'}); }")
        await page.wait_for_timeout(1200)
        await scan(page, 'search', lang, f'{tag}-3-search', results)
    except Exception as e:
        results.append({'label': LABEL, 'lang': lang, 'state': 'search', 'error': str(e)})

    # 4) 매장 상세 모달
    try:
        card = page.locator('#ikGrid .ik-card [data-ikopen]').first
        if await card.count():
            await card.click()
            await page.wait_for_timeout(1500)
            await page.screenshot(path=f'{OUT}/{tag}-4-modal.png')
            await scan(page, 'modal', lang, f'{tag}-4-modal', results)
            await page.keyboard.press('Escape')
        else:
            results.append({'label': LABEL, 'lang': lang, 'state': 'modal', 'error': 'no card'})
    except Exception as e:
        results.append({'label': LABEL, 'lang': lang, 'state': 'modal', 'error': str(e)})

    results.append({'label': LABEL, 'lang': lang, 'viewport': f'{w}x{h}',
                    'console_errors': console_errors, 'page_errors': page_errors})
    await ctx.close()


async def main():
    os.makedirs(OUT, exist_ok=True)
    results = []
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for (w, h) in ((1440, 900), (390, 844)):
            for lang in ('ko', 'en'):
                await run_case(browser, w, h, lang, results)
        await browser.close()
    bad = [r for r in results if r.get('text_hits')]
    over = [r for r in results if r.get('horizontal_overflow')]
    errs = [r for r in results if r.get('console_errors') or r.get('page_errors')]
    report = {
        'base': BASE, 'label': LABEL,
        'cases': len([r for r in results if 'state' in r and r['state'] != 'modal' or r.get('state') == 'modal']),
        'source_label_hits': bad, 'overflow': over, 'errors': errs,
        'all': results,
    }
    with open(f'{OUT}/{LABEL}-report.json', 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print(json.dumps({'hits': len(bad), 'overflow': len(over), 'errors': len(errs),
                      'detail': [(b['lang'], b['state'], b['text_hits']) for b in bad]}, ensure_ascii=False, indent=2))


asyncio.run(main())

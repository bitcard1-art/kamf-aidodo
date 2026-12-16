#!/usr/bin/env python3
"""KAMF 기본 지역·테스트 데이터 검증 — 익산(52140)이 기본값으로 남지 않는지 확인한다.

A. 위치 거부        → 시·도 서울특별시 / 시·군·구 중구, 지도 중심 ≈ 서울시청(37.5665, 126.9780)
B. 나트랑 좌표 허용 → 그 좌표 중심으로 지도 이동(익산으로 가지 않음)
C. 테스트 데이터    → 서울식당·옌 스파가 화면·검색에 없음, 콘솔 에러 0
"""
import asyncio
import json
import sys

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8811/'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/kamf-qa'
NT = {'latitude': 12.2388, 'longitude': 109.1967}


async def open_page(ctx, url):
    page = await ctx.new_page()
    errors = []
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    await page.goto(url, wait_until='load')
    await page.wait_for_timeout(3500)
    return page, errors


async def read_state(page):
    return await page.evaluate("""() => {
      const sd = document.querySelector('#dfSido') || document.querySelector('select[name="sido"]');
      const sg = document.querySelector('#dfSigungu') || document.querySelector('select[name="sigungu"]');
      const map = window.__dfMapForQA || null;
      const sel = (el) => el ? (el.options[el.selectedIndex] || {}).text || '' : '';
      const active = (window.KAMF_IKSAN && window.KAMF_IKSAN.region) ? window.KAMF_IKSAN.region() : '';
      const center = (function () {
        const m = document.querySelector('.leaflet-container');
        if (!m || !m._leaflet_id) return null;
        return null;
      })();
      return {
        sido: sel(sd), sigungu: sel(sg), region: active,
        regionName: (window.KAMF_IKSAN && window.KAMF_IKSAN.regionName) ? window.KAMF_IKSAN.regionName() : '',
        defaultCode: (window.KAMF_IKSAN && window.KAMF_IKSAN.defaultCode) || ''
      };
    }""")


async def map_center(page):
    return await page.evaluate("""() => {
      const el = document.querySelector('.leaflet-container');
      if (!el) return null;
      // Leaflet keeps the map instance on the container element
      const key = Object.keys(el).find(k => k.indexOf('_leaflet') === 0 && el[k] && el[k].getCenter);
      if (!key) return null;
      const c = el[key].getCenter();
      return { lat: c.lat, lng: c.lng, zoom: el[key].getZoom() };
    }""")


async def main():
    report = {}
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        # ── A. 위치 거부 ─────────────────────────────
        ctx = await browser.new_context(viewport={'width': 390, 'height': 844},
                                        device_scale_factor=2, locale='ko-KR')
        page, errors = await open_page(ctx, BASE)
        st = await read_state(page)
        center = await map_center(page)
        body = await page.evaluate("() => document.body.innerText")
        report['A_denied'] = {
            'state': st, 'center': center, 'console_errors': errors,
            'test_store_text': any(w in body for w in ['서울식당', '옌 스파', '옌스파']),
        }
        await page.screenshot(path=f'{OUT}/A-denied-390.png', full_page=False)

        # 내 주변 버튼(manual)도 같은 폴백인지
        try:
            await page.click('[data-dnear]', timeout=4000)
            await page.wait_for_timeout(2500)
            report['A_denied']['after_my_location_btn'] = {
                'state': await read_state(page), 'center': await map_center(page)}
            await page.screenshot(path=f'{OUT}/A-denied-after-btn-390.png')
        except Exception as e:  # noqa: BLE001
            report['A_denied']['after_my_location_btn'] = {'error': str(e)}
        await ctx.close()

        # ── B. 나트랑 좌표 허용 ──────────────────────
        ctx2 = await browser.new_context(viewport={'width': 390, 'height': 844},
                                         device_scale_factor=2, locale='ko-KR')
        await ctx2.grant_permissions(['geolocation'])
        await ctx2.set_geolocation(NT)
        page2, errors2 = await open_page(ctx2, BASE)
        st2 = await read_state(page2)
        center2 = await map_center(page2)
        report['B_nhatrang'] = {'state': st2, 'center': center2, 'console_errors': errors2}
        await page2.screenshot(path=f'{OUT}/B-nhatrang-390.png')
        await ctx2.close()

        # ── C. 1440 데스크톱 ─────────────────────────
        ctx3 = await browser.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
        page3, errors3 = await open_page(ctx3, BASE)
        report['C_1440'] = {'state': await read_state(page3), 'center': await map_center(page3),
                            'console_errors': errors3}
        await page3.screenshot(path=f'{OUT}/C-denied-1440.png')
        await ctx3.close()

        await browser.close()

    print(json.dumps(report, ensure_ascii=False, indent=2))


asyncio.run(main())

#!/usr/bin/env python3
"""라이브 검증 — https://kamf.aidodo.kr/ (나트랑 · 390px 모바일 / 1440px 데스크톱).
- 첫 화면: 지도형(Map-first) 레이아웃 · 4단 드롭다운 비노출 · 콘솔 에러 0 · 가로 넘침 0
- '안토이' 입력 → [AI로 찾기]: 스크롤 이동 · 0곳/찾지 못했습니다 모순 없음 · 내부 문구 0건 · 카드 표시
스크린샷: downloads/kamf-google-style-390.png, downloads/kamf-antoi-390.png
"""
import json, os
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'https://kamf.aidodo.kr')
OUT = os.environ.get('OUT', '/workspace/downloads')

KW = ['통합 DB', '통합DB', '외부 AI로 보내지 않고', '사장님 AI 연동', '도도 오피스', '무료로 시작하기', '실시간 조회', '소상공인(매장)', '통합 검색 결과 — 소상공인']

KWJS = json.dumps(KW, ensure_ascii=False)
with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    for w, h, tag, shot1, shot2 in [
        (390, 844, '390', f'{OUT}/kamf-google-style-390.png', f'{OUT}/kamf-antoi-390.png'),
        (1440, 900, '1440', f'{OUT}/kamf-google-style-1440.png', f'{OUT}/kamf-antoi-1440.png'),
    ]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR', device_scale_factor=2 if w == 390 else 1)
        pg = ctx.new_page()
        errs = []
        pg.on('console', lambda m: errs.append(m.type + ': ' + m.text[:200]) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        pg.goto(BASE + '/?region=NT', wait_until='domcontentloaded')
        pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=60000)
        pg.wait_for_timeout(3500)
        first = pg.evaluate("""()=>{ const KW = """ + KWJS + """;
          const r=id=>{const e=document.getElementById(id); if(!e)return null; const b=e.getBoundingClientRect(); return {top:Math.round(b.top+scrollY),h:Math.round(b.height),w:Math.round(b.width)};};
          const cv=id=>{const e=document.getElementById(id); return !!e && e.checkVisibility({checkVisibilityCSS:true});};
          return {
            region: window.KAMF_IKSAN.region(),
            map: r('dfMap'), mapTop: r('dfMapTop'), mapSharePct: Math.round((document.getElementById('dfMap').getBoundingClientRect().height / window.innerHeight) * 100),
            searchPlaceholder: (document.getElementById('dirSearch')||{}).placeholder,
            dropdownsVisible: {ikSido:cv('ikSido'), ikSigungu:cv('ikSigungu'), ikNationFind:cv('ikNationFind'), ikCat:cv('ikCat'), ikDong:cv('ikDong')},
            chips: Array.from(document.querySelectorAll('.df-map-top .df-quickchips .df-chip,.df-map-top .df-nearchip')).map(e=>e.innerText.trim()).slice(0,10),
            trend: Array.from(document.querySelectorAll('#dfTrendChips .df-trendchip')).map(e=>e.innerText.trim()),
            fabScan: (document.querySelector('[data-dscan]')||{}).innerText,
            fabLoc: !!document.querySelector('.df-fab-loc'),
            kw: KW.filter(k=>document.body.innerText.includes(k)),
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            undefinedText: document.getElementById('dirFront').textContent.includes('undefined'),
            tiles: Array.from(document.querySelectorAll('#dfMap img.leaflet-tile')).slice(0,2).map(i=>i.src),
            scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
            scroll: Math.round(scrollY)
          };
        }""")
        pg.screenshot(path=shot1)
        print('LIVE_FIRST', tag, json.dumps(first, ensure_ascii=False))

        y0 = pg.evaluate("()=>Math.round(window.scrollY)")
        pg.fill('#dirSearch', '안토이')
        pg.wait_for_timeout(250)
        pg.click('[data-daifind]')
        pg.wait_for_timeout(700)
        y1 = pg.evaluate("()=>Math.round(window.scrollY)")
        pend = pg.evaluate("()=>({skel:document.querySelectorAll('#ikGpGrid .ik-skel').length, note:document.getElementById('ikGpNote').innerText, loadCls:document.querySelector('#dfAiNote').classList.contains('is-loading')})")
        try:
            pg.wait_for_function("()=>document.querySelectorAll('#ikGpGrid .ik-card:not(.ik-skel)').length > 0 || (document.getElementById('ikGp').hidden && !document.querySelector('#dfAiNote').classList.contains('is-loading'))", timeout=35000)
        except Exception as e:
            print('WAIT_ERR', tag, str(e)[:120])
        pg.wait_for_timeout(1200)
        y2 = pg.evaluate("()=>Math.round(window.scrollY)")
        pg.screenshot(path=shot2)
        done = pg.evaluate("""()=>{ const KW = """ + KWJS + """;
          const vis=el=>!!el && el.checkVisibility({checkVisibilityCSS:true});
          const q=s=>Array.from(document.querySelectorAll(s));
          return {
            y: Math.round(scrollY),
            ai: document.querySelector('#dfAiNote').innerText.replace(/\\n+/g,' '),
            headHidden: !vis(document.querySelector('.ik-results-head')),
            ikCountHidden: !vis(document.getElementById('ikCount')),
            ikNoteHidden: !vis(document.getElementById('ikNote')),
            gpVisible: vis(document.getElementById('ikGp')),
            gpCount: document.getElementById('ikGpCount').innerText,
            gpNote: document.getElementById('ikGpNote').innerText,
            cards: q('#ikGpGrid .ik-card:not(.ik-skel)').map(c=>c.innerText.replace(/\\s+/g,' ').slice(0,200)),
            cardBtns: q('#ikGpGrid .ik-card:not(.ik-skel)').slice(0,1).map(c=>q.call?null:null),
            kw: KW.filter(k=>document.body.innerText.includes(k)),
            has0: document.body.innerText.includes('0곳'),
            hasNotFound: document.body.innerText.includes('찾지 못했습니다'),
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            undefinedText: document.getElementById('dirFront').textContent.includes('undefined'),
            gpImages: q('#ikGpGrid .ik-thumb').length,
            gpGlinks: q('#ikGpGrid .ik-glinks .ik-gbtn').map(e=>e.innerText.trim()).slice(0,4)
          };
        }""")
        print('LIVE_SEARCH', tag, json.dumps({'y0': y0, 'yAfterClick': y1, 'yFinal': y2, 'pending': pend, 'done': done}, ensure_ascii=False))
        print('LIVE_ERR', tag, json.dumps(errs, ensure_ascii=False))
        ctx.close()
    b.close()

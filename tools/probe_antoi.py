#!/usr/bin/env python3
"""KAMF '안토이' 검색 재현 — 나트랑(region=NT) · 390px 모바일.
BASE 환경변수(기본 https://kamf.aidodo.kr) · SHOT 환경변수(스크린샷 경로)."""
import json, os, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'https://kamf.aidodo.kr')
SHOT = os.environ.get('SHOT', '/workspace/downloads/kamf-antoi-before-390.png')

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", device_scale_factor=2)
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.goto(BASE + '/?region=NT', wait_until='domcontentloaded')
    pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=60000)
    pg.wait_for_timeout(1500)
    before = pg.evaluate("()=>({y: Math.round(window.scrollY), docH: document.documentElement.scrollHeight, region: KAMF_IKSAN.region()})")
    print('BEFORE', json.dumps(before, ensure_ascii=False))
    pg.fill('#dirSearch', '안토이')
    pg.wait_for_timeout(400)
    pg.click('[data-daifind]')
    pg.wait_for_timeout(800)
    after_click = pg.evaluate("()=>({y: Math.round(window.scrollY)})")
    print('AFTER_CLICK_0.8s', json.dumps(after_click))
    pg.wait_for_timeout(5500)
    after_wait = pg.evaluate("()=>({y: Math.round(window.scrollY), docH: document.documentElement.scrollHeight})")
    print('AFTER_5.5s', json.dumps(after_wait))
    info = pg.evaluate("""()=>{
      const q = s => Array.from(document.querySelectorAll(s)).map(e => ({hidden: e.hidden, text: (e.innerText||'').replace(/\\s+/g,' ').trim().slice(0,400)}));
      const txt = document.body.innerText;
      return {
        aiNote: q('#dfAiNote'), ikCount: q('#ikCount'), ikNote: q('#ikNote'),
        ikGp: q('#ikGp'), ikGpCount: q('#ikGpCount'), ikGpNote: q('#ikGpNote'),
        ikGpGrid: q('#ikGpGrid'), ikResultsTitle: q('#ikResultsTitle'),
        ikGrid: q('#ikGrid'),
        has: {tonghapDB: txt.includes('통합 DB'), tonghapDB2: txt.includes('통합DB'), 외부AI: txt.includes('외부 AI로 보내지'), 사장님AI: txt.includes('사장님 AI 연동'), 도도: txt.includes('도도 오피스'), 무료시작: txt.includes('무료로 시작하기'), 못찾음: txt.includes('찾지 못했습니다'), 영곳: txt.includes('0곳')},
        scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth
      };
    }""")
    print(json.dumps(info, ensure_ascii=False, indent=1))
    pg.screenshot(path=SHOT, full_page=False)
    print('SHOT', SHOT)
    print('ERRORS', json.dumps(errs, ensure_ascii=False))
    ctx.close(); b.close()

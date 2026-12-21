#!/usr/bin/env python3
"""KAMF 세부 업종 썸네일 라이브 검증 (2026-12-21 v2) — https://kamf.aidodo.kr
   - 390px 모바일 / 1440px 데스크톱
   - 검색: 피자(11680 강남구) · 스시 · 족발신선생 · 네일 · 아이리조트(52730 무주군)
   - 콘솔 에러 0 · 깨진 이미지 0 · 카드 썸네일 키 확인
   - 스크린샷: /workspace/downloads/kamf-thumbs-v2-390.png (+ 보조 컷)
usage: python3 tools/verify_thumbs_live.py
"""
import json, os, sys
LEAN = 'lean' in sys.argv
from playwright.sync_api import sync_playwright

BASE = 'https://kamf.aidodo.kr'
OUT = '/workspace/downloads'
MAIN_SHOT = os.path.join(OUT, 'kamf-thumbs-v2-390.png')

CASES = [
    # (region code, query, expected key)
    ('11680', '피자', 'pizza'),
    ('11680', '스시', 'japanese'),
    ('11680', '족발신선생', 'jokbal'),
    ('11680', '네일', 'nail'),
    ('52730', '아이리조트', 'resort'),
]

READ_JS = """() => {
  const vis = el => !!el && el.checkVisibility({checkVisibilityCSS: true});
  const cards = Array.from(document.querySelectorAll('.ik-card')).filter(vis).slice(0, 10);
  const out = cards.map(c => {
    const img = c.querySelector('.ik-thumb img');
    const nm = c.querySelector('.ik-name') ? c.querySelector('.ik-name').innerText : '';
    const cat = c.querySelector('.ik-cat-inline') ? c.querySelector('.ik-cat-inline').innerText : '';
    return { name: nm.slice(0, 30), cat: cat.slice(0, 40),
             src: img ? img.getAttribute('src') : null,
             dcat: img ? img.getAttribute('data-cat') : null,
             ok: img ? (img.complete && img.naturalWidth > 0) : false };
  });
  const dt = document.querySelector('.df-dt-thumb img');
  if (!out.length && vis(dt)) {
    const bx = dt.closest('.df-dt') || document;
    const nmEl = bx.querySelector('.df-dt-name, .df-dt-title, b');
    out.push({ name: (nmEl ? nmEl.innerText : '').slice(0, 30), cat: '(상세 시트)',
               src: dt.getAttribute('src'), dcat: dt.getAttribute('data-cat'),
               ok: dt.complete && dt.naturalWidth > 0 });
  }
  return out;
}"""

def run_case(pg, code, q, expect, shot=None, tag=''):
    url = BASE + '/?region=' + code
    if pg.url.split('?')[0] != BASE + '/':
        pass
    pg.goto(url, wait_until='domcontentloaded')
    pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=60000)
    pg.wait_for_timeout(1800)
    pg.fill('#dirSearch', q)
    pg.wait_for_timeout(1200)
    pg.press('#dirSearch', 'Enter')
    pg.wait_for_timeout(2500)
    rows = pg.evaluate(READ_JS)
    hit = [r for r in rows if r['dcat'] == expect]
    print(f"CASE {tag} {code} '{q}' → cards={len(rows)} expect={expect} matched={len(hit)}")
    for r in rows[:6]:
        print('   ', json.dumps(r, ensure_ascii=False))
    if shot:
        pg.screenshot(path=shot)
        print('   SHOT', shot)
    return rows, hit

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    all_errs = {}
    # ── 390 모바일 ──
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', device_scale_factor=2)
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text[:200]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:200]))
    summary = []
    for i, (code, q, expect) in enumerate(CASES):
        shot = MAIN_SHOT if i == 0 else os.path.join(OUT, f'kamf-thumbs-v2-{i+1}-390.png')
        rows, hit = run_case(pg, code, q, expect, shot=shot, tag='390')
        if LEAN: pg.wait_for_timeout(2000)
        summary.append({'w': 390, 'code': code, 'q': q, 'expect': expect, 'cards': len(rows), 'match': len(hit),
                        'dcats': sorted(set(r['dcat'] for r in rows)), 'broken': [r['src'] for r in rows if not r['ok']]})
    # 깨진 이미지 전수
    pg.goto(BASE + '/?region=11680', wait_until='domcontentloaded')
    pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=60000)
    pg.wait_for_timeout(1500)
    pg.fill('#dirSearch', '피자'); pg.wait_for_timeout(900); pg.press('#dirSearch', 'Enter'); pg.wait_for_timeout(2000)
    broken = pg.evaluate("""() => Array.from(document.querySelectorAll('.ik-thumb img, .df-dt-thumb img'))
        .filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src'))""")
    print('390 ERRS', json.dumps(errs[:6], ensure_ascii=False))
    print('390 BROKEN', json.dumps(broken, ensure_ascii=False))
    all_errs['390'] = errs
    ctx.close()

    # ── 1440 데스크톱 ──
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text[:200]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:200]))
    for i, (code, q, expect) in enumerate((CASES[:1] if LEAN else CASES[:2] + [CASES[3]])):
        rows, hit = run_case(pg, code, q, expect, shot=os.path.join(OUT, f'kamf-thumbs-v2-{q}-1440.png'), tag='1440')
        summary.append({'w': 1440, 'code': code, 'q': q, 'expect': expect, 'cards': len(rows), 'match': len(hit),
                        'dcats': sorted(set(r['dcat'] for r in rows)), 'broken': [r['src'] for r in rows if not r['ok']]})
    print('1440 ERRS', json.dumps(errs[:6], ensure_ascii=False))
    all_errs['1440'] = errs
    ctx.close(); b.close()
    print('SUMMARY', json.dumps(summary, ensure_ascii=False))

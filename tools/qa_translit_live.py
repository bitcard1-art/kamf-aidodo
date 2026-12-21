#!/usr/bin/env python3
"""KAMF 한·영 음차 검색 · 현위치 우선 정렬 · 영업 상태 신선도 라이브 QA (2026-12-22).

usage: python3 tools/qa_translit_live.py [shot_dir]
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
BASE = 'https://kamf.aidodo.kr'
SHOTS = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'screenshots', 'qa-translit-live')
os.makedirs(SHOTS, exist_ok=True)

NT = {"latitude": 12.2388, "longitude": 109.1967}
SEOUL = {"latitude": 37.5665, "longitude": 126.9780}


def wait_region(pg, code, timeout=90000):
    pg.wait_for_function(
        f"()=>window.KAMF_IKSAN && KAMF_IKSAN.region && KAMF_IKSAN.region()==={json.dumps(code)} && KAMF_IKSAN.count && KAMF_IKSAN.count()>0",
        timeout=timeout,
    )
    pg.wait_for_timeout(2000)


def search_and_read(pg, q):
    pg.fill('#dirSearch', q)
    pg.press('#dirSearch', 'Enter')
    pg.wait_for_function(
        "()=>{const g=document.querySelector('#ikGpGrid'); if(!g) return false; if(g.querySelector('.ik-skel')) return false; return g.querySelectorAll('.ik-gp-card').length>0;}",
        timeout=60000,
    )
    pg.wait_for_timeout(1200)
    return pg.evaluate("""() => {
      const cards=[...document.querySelectorAll('#ikGpGrid .ik-gp-card')].map(c=>({
        name: ((c.querySelector('.ik-name b')||{}).textContent||'').trim(),
        cat: ((c.querySelector('.ik-cat-inline')||{}).textContent||'').trim(),
        addr: ((c.querySelector('.ik-addr')||{}).textContent||'').trim(),
        kind: c.dataset.gpKind || ''
      }));
      return {
        cards: cards.slice(0, 6),
        countText: ((document.getElementById('ikGpCount')||{}).textContent||'').trim(),
        gpVisible: !!(document.getElementById('ikGp') && !document.getElementById('ikGp').hidden),
        hasOpenLabel: document.body.innerText.includes('지금 영업 중') || document.body.innerText.includes('영업 중 · Google'),
        bodyHasError: document.body.innerText.includes('검색 실패')
      };
    }""")


def run(b, geo, region, label, q, shot, wait_code='NT'):
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", timezone_id="Asia/Ho_Chi_Minh",
                        geolocation=geo, permissions=["geolocation"])
    pg = ctx.new_page()
    errs = []
    reqs = []
    pg.on('console', lambda m: errs.append({'type': m.type, 'text': m.text}) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append({'type': 'pageerror', 'text': str(e)}))
    pg.on('request', lambda r: reqs.append(r.url) if 'places-search' in r.url else None)
    suffix = '&region=' + region if region else ''
    pg.goto(BASE + '/?lang=ko' + suffix, wait_until='domcontentloaded', timeout=90000)
    wait_region(pg, wait_code, 90000)
    res = {'label': label, 'geo': geo, 'region': region or 'auto', 'query': q}
    res['search'] = search_and_read(pg, q)
    res['places_search_reqs'] = reqs[-3:]
    pg.screenshot(path=shot)
    # 검색창 자동완성 후보에서 첫 항목 상세 열기 — 영업 상태 표기 확인
    try:
        pg.fill('#dirSearch', q)
        pg.wait_for_selector('#dfSuggest .df-sg-row', timeout=20000)
        pg.click('#dfSuggest .df-sg-row')
        pg.wait_for_timeout(1500)
        res['detail'] = pg.evaluate("""() => {
          const box=document.getElementById('dfDetail');
          const txt=box ? box.innerText : '';
          return {
            open: !!(box && !box.hidden),
            name: ((box && box.querySelector('.df-dt-name')||{}).textContent||'').trim(),
            cat: ((box && box.querySelector('.df-dt-cat')||{}).textContent||'').trim(),
            hasConfirmLabel: txt.includes('Google 최근 확인'),
            openWords: txt.match(/영업 중[^\\n]{0,30}/g) || [],
            text: txt.slice(0, 300)
          };
        }""")
    except Exception as e:
        res['detail'] = {'error': str(e).slice(0, 200)}
    res['errors'] = errs[:10]
    ctx.close()
    return res


def main():
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        out['nhatrang_havana_390'] = run(
            b, NT, '', 'nhatrang-havana-390', '하바나', os.path.join(SHOTS, 'kamf-havana-nhatrang-390.png'))
        out['seoul_havana_390'] = run(
            b, SEOUL, '', 'seoul-havana-390', '하바나', os.path.join(SHOTS, 'kamf-havana-seoul-390.png'), '11140')
        out['nhatrang_sheraton_390'] = run(
            b, NT, '', 'nhatrang-sheraton-390', '쉐라톤', os.path.join(SHOTS, 'kamf-sheraton-nhatrang-390.png'))
        b.close()
    out_path = os.path.join(SHOTS, 'qa_translit_live.json')
    with open(out_path, 'w', encoding='utf-8') as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    print(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()

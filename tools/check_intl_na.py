#!/usr/bin/env python3
"""북미 14개 도시(미국 8·캐나다 3·멕시코 3) 탑재 검증 — Playwright 1440×900 · 390×844.

확인
- 신규 14개 도시 검색 → 그 도시로 이동, 건수 일치, 카드·핀 표시
- 상권(구) 이름 검색(유니언 스퀘어·더 루프·와이키키·플라토·소칼로·켄싱턴 마켓) → 그 도시로 이동
- 기존 도시 회귀(오사카·방콕·뉴욕·LA·파리) 그대로
- 국가 선택기(미국·캐나다·멕시코) → 도시 목록·선택
- 딥링크 ?region=CA_TORONTO
- DB 카드·합계 문구(해외 95개 도시 430,449곳 / 합계 3,184,227곳)
- 콘솔 에러 0 · 가로 넘침 0px · 스크린샷

usage:
  python3 tools/check_intl_na.py                 # 라이브 https://kamf.aidodo.kr/
  python3 tools/check_intl_na.py --local         # 이 폴더를 로컬 서버로 띄워 검사
  python3 tools/check_intl_na.py http://127.0.0.1:8765/   # 이미 띄운 서버
"""
import json
import os
import re
import sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.abspath(os.path.join(HERE, '..'))
OUT = os.path.join(APP, 'screenshots', 'intl-na-2026-12-13')
os.makedirs(OUT, exist_ok=True)

CASES = [
    # 신규 14개 도시
    ('sanfrancisco', '샌프란시스코', 'US_SANFRANCISCO'),
    ('chicago', '시카고', 'US_CHICAGO'),
    ('seattle', '시애틀', 'US_SEATTLE'),
    ('boston', '보스턴', 'US_BOSTON'),
    ('miami', '마이애미', 'US_MIAMI'),
    ('lasvegas', '라스베이거스', 'US_LASVEGAS'),
    ('austin', '오스틴', 'US_AUSTIN'),
    ('honolulu', '호놀룰루', 'US_HONOLULU'),
    ('toronto', '토론토', 'CA_TORONTO'),
    ('vancouver', '밴쿠버', 'CA_VANCOUVER'),
    ('montreal', '몬트리올', 'CA_MONTREAL'),
    ('mexicocity', '멕시코시티', 'MX_MEXICOCITY'),
    ('cancun', '칸쿤', 'MX_CANCUN'),
    ('monterrey', '몬테레이', 'MX_MONTERREY'),
    # 상권(구) 이름 검색 — g=0 인 상권만 도시를 바꾼다
    ('w_union', '유니언 스퀘어', 'US_SANFRANCISCO'),
    ('w_loop', '더 루프', 'US_CHICAGO'),
    ('w_waikiki', '와이키키', 'US_HONOLULU'),
    ('w_plateau', '플라토', 'CA_MONTREAL'),
    ('w_zocalo', '소칼로', 'MX_MEXICOCITY'),
    ('w_kensington', '켄싱턴 마켓', 'CA_TORONTO'),
    # 회귀 — 기존 도시
    ('osaka_regress', '오사카 맛집', 'JP_OSAKA'),
    ('bangkok_regress', '방콕 마사지', 'TH_BANGKOK'),
    ('newyork_regress', '뉴욕', 'US_NEWYORK'),
    ('la_regress', '로스앤젤레스', 'US_LOSANGELES'),
    ('paris_regress', '파리 카페', 'FR_PARIS'),
]

FRONT_EXPECT = ['430,449', '3,184,227', '95개 도시']


def front(pg):
    return pg.evaluate("""()=>({
      title: document.title,
      kicker: [...document.querySelectorAll('.pl-kicker span')].map(s=>s.textContent.trim()).filter(Boolean),
      tag: (document.querySelector('.pl-tag')||{}).textContent||'',
      hint: (document.querySelector('#dfSearchHint')||{}).textContent||'',
      dbsum: (document.querySelector('.ik-dbsum')||{}).textContent||'',
      oneline: (document.querySelector('.df-oneline')||{}).textContent||'',
      cards: [...document.querySelectorAll('#dfDb .df-stat-n')].map(n=>n.textContent),
      statT: [...document.querySelectorAll('#dfDb .df-stat-t')].map(n=>n.textContent),
      intlTotal: (window.KAMF_INTL||{}).total,
      intlCities: Object.keys(((window.KAMF_INTL||{}).cities)||{}).length,
      intlGroups: (((window.KAMF_INTL||{}).groups)||[]).length
    })""")


def state(pg):
    return pg.evaluate("""()=>({region:KAMF_IKSAN.region(),count:KAMF_IKSAN.count(),
      name:(function(){try{return KAMF_IKSAN.current().name[0]}catch(e){return ''}})(),
      center:KAMF_IKSAN.mapCenter(),zoom:KAMF_IKSAN.mapZoom(),
      cards:document.querySelectorAll('#ikGrid .ik-card').length,
      pins:document.querySelectorAll('.leaflet-marker-icon').length,
      ctext:(document.getElementById('ikCount')||{}).textContent||'',
      overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth})""")


def expected_counts():
    s = open(os.path.join(APP, 'assets', 'intl-regions.js'), encoding='utf-8').read()
    d = json.loads(re.search(r'window.KAMF_INTL=(\{.*\});', s, re.S).group(1))
    return {c['code']: c['count'] for c in d['cities'].values()}, d['total'], d


def run(base, width, height, tag, results, errors, exp):
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        ctx = b.new_context(viewport={'width': width, 'height': height}, locale='ko-KR',
                            timezone_id='Asia/Ho_Chi_Minh')
        pg = ctx.new_page()
        pg.on('console', lambda m: errors.append('%s console:%s:%s' % (tag, m.type, m.text))
              if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errors.append('%s pageerror:%s' % (tag, e)))
        pg.goto(base, wait_until='domcontentloaded')
        pg.wait_for_function('()=>window.KAMF_IKSAN && KAMF_IKSAN.ready() && KAMF_IKSAN.mapCenter()',
                             timeout=120000)
        pg.wait_for_timeout(2500)
        out = {'front': front(pg), 'initial': state(pg), 'cases': {}}
        pg.screenshot(path=os.path.join(OUT, '%s-00-front.png' % tag))
        for key, q, region in CASES:
            pg.evaluate("()=>{const i=document.getElementById('dirSearch');i.value='';}")
            pg.fill('#dirSearch', q)
            pg.press('#dirSearch', 'Enter')
            ok = True
            try:
                pg.wait_for_function('c=>window.KAMF_IKSAN.region()===c', arg=region, timeout=60000)
            except Exception:  # noqa: BLE001
                ok = False
            pg.wait_for_timeout(3200)
            st = state(pg)
            st['query'] = q
            st['match'] = ok
            st['expected_count'] = exp['counts'].get(region)
            st['count_ok'] = st['count'] == st['expected_count']
            out['cases'][key] = st
            pg.screenshot(path=os.path.join(OUT, '%s-01-%s.png' % (tag, key)))
            if key in ('sanfrancisco', 'toronto', 'mexicocity', 'w_waikiki'):
                pg.evaluate("()=>document.getElementById('dfMapWrap').scrollIntoView({block:'center'})")
                pg.wait_for_timeout(1200)
                pg.screenshot(path=os.path.join(OUT, '%s-02-%s-map.png' % (tag, key)))
                pg.evaluate('()=>window.scrollTo(0,0)')
        # 국가 선택기 — 미국·캐나타·멕시코
        out['sel'] = {}
        for gkey, code in (('EXTUS', 'US_SANFRANCISCO'), ('EXTCA', 'CA_TORONTO'),
                           ('EXTMX', 'MX_MEXICOCITY')):
            try:
                pg.select_option('#ikSido', gkey)
                pg.wait_for_timeout(600)
                opts = pg.evaluate("()=>[...document.querySelectorAll('#ikSigungu option')].map(o=>o.textContent)")
                pg.select_option('#ikSigungu', code)
                pg.wait_for_function('c=>window.KAMF_IKSAN.region()===c', arg=code, timeout=60000)
                pg.wait_for_timeout(2500)
                out['sel'][gkey] = {'options': opts, 'state': state(pg)}
                pg.screenshot(path=os.path.join(OUT, '%s-03-sel-%s.png' % (tag, gkey)))
            except Exception as e:  # noqa: BLE001
                out['sel'][gkey] = {'error': str(e)[:300]}
        # 딥링크
        pg.goto(base + ('&' if '?' in base else '?') + 'region=CA_TORONTO', wait_until='domcontentloaded')
        pg.wait_for_function('()=>window.KAMF_IKSAN && KAMF_IKSAN.ready() && KAMF_IKSAN.mapCenter()',
                             timeout=120000)
        pg.wait_for_timeout(3000)
        out['deeplink_toronto'] = state(pg)
        pg.screenshot(path=os.path.join(OUT, '%s-04-deeplink-toronto.png' % tag))
        b.close()
    results[tag] = out


def main():
    args = [a for a in sys.argv[1:]]
    local = '--local' in args
    only = ''
    vw = ''
    for a in args:
        if a.startswith('--only='):
            only = a.split('=', 1)[1]
        if a.startswith('--vw='):
            vw = a.split('=', 1)[1]
    urls = [a for a in args if not a.startswith('--')]
    global CASES
    if only:
        keep = set(only.split(','))
        CASES = [c for c in CASES if c[0] in keep]
    srv = None
    if local:
        port = 8766
        handler = partial(SimpleHTTPRequestHandler, directory=APP)
        srv = ThreadingHTTPServer(('127.0.0.1', port), handler)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        base = 'http://127.0.0.1:%d/' % port
    else:
        base = urls[0] if urls else 'https://kamf.aidodo.kr/'
    counts, total, d = expected_counts()
    print('BASE', base, 'manifest total', total, 'cities', len(counts), 'groups', len(d['groups']))
    results, errors = {}, []
    sizes = ((1440, 900, 'na-d1440'), (390, 844, 'na-m390'))
    if vw:
        sizes = tuple(s for s in sizes if str(s[0]) == vw)
    for w, h, tag in sizes:
        run(base, w, h, tag, results, errors, {'counts': counts, 'total': total})
        r = results[tag]
        bad = {k: v for k, v in r['cases'].items() if not (v['match'] and v['count_ok'])}
        print('\n###', tag, 'front:', json.dumps(r['front'], ensure_ascii=False)[:500])
        print('cases', len(r['cases']), 'bad', json.dumps(bad, ensure_ascii=False)[:1500])
        print('selects', json.dumps({k: (v.get('state', {}).get('region'), v.get('state', {}).get('count'),
                                         len(v.get('options', [])))
                                     for k, v in r['sel'].items()}, ensure_ascii=False))
        dl = r['deeplink_toronto']
        print('deeplink toronto', dl['region'], dl['count'], 'overflow', dl['overflow'])
        blob = json.dumps(r['front'], ensure_ascii=False)
        miss = [t for t in FRONT_EXPECT if t not in blob]
        print('front expect missing:', miss)
    print('\nCONSOLE_ERRORS=%d' % len(errors))
    for e in errors[:20]:
        print('  ', e[:240])
    out_name = ('verify-local' if local else 'verify-live') + '-' + '-'.join(str(s[0]) for s in sizes) + '.json'
    with open(os.path.join(OUT, out_name), 'w', encoding='utf-8') as f:
        json.dump({'base': base, 'errors': errors, 'results': results}, f, ensure_ascii=False, indent=1)
    print('saved', os.path.join(OUT, out_name))
    if srv:
        srv.shutdown()


if __name__ == '__main__':
    main()

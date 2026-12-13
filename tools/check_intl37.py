#!/usr/bin/env python3
"""해외 37개 도시 일괄 탑재 검증 — Playwright 1440×900 · 390×844.

확인
- 대표 도시 검색(베를린 카페·뮌헨·로마·밀라노·마드리드·암스테르담·빈·프라하·이스탄불·취리히·
  상파울루·부에노스아이레스·자카르타·마닐라·뭄바이) → 그 도시로 이동, 건수 일치, 카드·핀 표시
- 기존 도시 회귀(오사카·방콕) 그대로
- 국가 선택기(독일·튀르키예·브라질·인도) → 도시 목록·선택
- 딥링크 ?region=TR_ISTANBUL
- DB 카드·합계 문구(해외 81개 도시 394,772곳 / 합계 3,148,550곳)
- 콘솔 에러 0 · 가로 넘침 0px · 스크린샷

usage:
  python3 tools/check_intl37.py                 # 라이브 https://kamf.aidodo.kr/
  python3 tools/check_intl37.py --local         # 이 폴더를 로컬 서버로 띄워 검사
  python3 tools/check_intl37.py http://127.0.0.1:8765/   # 이미 띄운 서버
"""
import json
import os
import sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.abspath(os.path.join(HERE, '..'))
OUT = os.path.join(APP, 'screenshots', 'intl37-2026-12-13')
os.makedirs(OUT, exist_ok=True)

CASES = [
    ('berlin', '베를린 카페', 'DE_BERLIN'),
    ('munich', '뮌헨', 'DE_MUNICH'),
    ('frankfurt', '프랑크푸르트', 'DE_FRANKFURT'),
    ('rome', '로마', 'IT_ROME'),
    ('milan', '밀라노', 'IT_MILAN'),
    ('madrid', '마드리드', 'ES_MADRID'),
    ('amsterdam', '암스테르담', 'NL_AMSTERDAM'),
    ('brussels', '브뤼셀', 'BE_BRUSSELS'),
    ('lisbon', '리스본', 'PT_LISBON'),
    ('zurich', '취리히', 'CH_ZURICH'),
    ('vienna', '빈', 'AT_VIENNA'),
    ('prague', '프라하', 'CZ_PRAGUE'),
    ('budapest', '부다페스트', 'HU_BUDAPEST'),
    ('warsaw', '바르샤바', 'PL_WARSAW'),
    ('stockholm', '스톡홀름', 'SE_STOCKHOLM'),
    ('copenhagen', '코펜하겐', 'DK_COPENHAGEN'),
    ('dublin', '더블린', 'IE_DUBLIN'),
    ('athens', '아테네', 'GR_ATHENS'),
    ('istanbul', '이스탄불', 'TR_ISTANBUL'),
    ('saopaulo', '상파울루', 'BR_SAOPAULO'),
    ('rio', '리우데자네이루', 'BR_RIO'),
    ('buenosaires', '부에노스아이레스', 'AR_BUENOSAIRES'),
    ('santiago', '산티아고', 'CL_SANTIAGO'),
    ('bogota', '보고타', 'CO_BOGOTA'),
    ('lima', '리마', 'PE_LIMA'),
    ('medellin', '메데인', 'CO_MEDELLIN'),
    ('jakarta', '자카르타', 'ID_JAKARTA'),
    ('surabaya', '수라바야', 'ID_SURABAYA'),
    ('bandung', '반둥', 'ID_BANDUNG'),
    ('penang', '페낭', 'MY_PENANG'),
    ('johor', '조호르바루', 'MY_JOHOR'),
    ('kotakinabalu', '코타키나발루', 'MY_KOTAKINABALU'),
    ('mumbai', '뭄바이', 'IN_MUMBAI'),
    ('delhi', '델리', 'IN_DELHI'),
    ('bengaluru', '벵갈루루', 'IN_BENGALURU'),
    ('hyderabad', '하이데라바드', 'IN_HYDERABAD'),
    ('manila', '마닐라', 'PH_MANILA'),
    # 회귀 — 기존 도시
    ('osaka_regress', '오사카 맛집', 'JP_OSAKA'),
    ('bangkok_regress', '방콕 마사지', 'TH_BANGKOK'),
]


def front(pg):
    return pg.evaluate("""()=>({
      title: document.title,
      kicker: [...document.querySelectorAll('.pl-kicker span')].map(s=>s.textContent.trim()).filter(Boolean),
      tag: (document.querySelector('.pl-tag')||{}).textContent||'',
      hint: (document.querySelector('#dfSearchHint')||{}).textContent||'',
      dbsum: (document.querySelector('.ik-dbsum')||{}).textContent||'',
      cards: [...document.querySelectorAll('#dfDb .df-stat-n')].map(n=>n.textContent),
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
    import re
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
            pg.wait_for_timeout(3500)
            st = state(pg)
            st['query'] = q
            st['match'] = ok
            st['expected_count'] = exp['counts'].get(region)
            st['count_ok'] = st['count'] == st['expected_count']
            out['cases'][key] = st
            pg.screenshot(path=os.path.join(OUT, '%s-01-%s.png' % (tag, key)))
            if key in ('berlin', 'istanbul', 'saopaulo', 'jakarta'):
                pg.evaluate("()=>document.getElementById('dfMapWrap').scrollIntoView({block:'center'})")
                pg.wait_for_timeout(1200)
                pg.screenshot(path=os.path.join(OUT, '%s-02-%s-map.png' % (tag, key)))
                pg.evaluate('()=>window.scrollTo(0,0)')
        # 국가 선택기 — 독일·튀르키예·브라질·인도
        out['sel'] = {}
        for gkey, code in (('EXTDE', 'DE_BERLIN'), ('EXTTR', 'TR_ISTANBUL'),
                           ('EXTBR', 'BR_SAOPAULO'), ('EXTIN', 'IN_MUMBAI')):
            try:
                pg.select_option('#ikSido', gkey)
                pg.wait_for_timeout(500)
                opts = pg.evaluate("()=>[...document.querySelectorAll('#ikSigungu option')].map(o=>o.textContent)")
                pg.select_option('#ikSigungu', code)
                pg.wait_for_function('c=>window.KAMF_IKSAN.region()===c', arg=code, timeout=60000)
                pg.wait_for_timeout(2500)
                out['sel'][gkey] = {'options': opts, 'state': state(pg)}
                pg.screenshot(path=os.path.join(OUT, '%s-03-sel-%s.png' % (tag, gkey)))
            except Exception as e:  # noqa: BLE001
                out['sel'][gkey] = {'error': str(e)[:300]}
        # 딥링크
        pg.goto(base + ('&' if '?' in base else '?') + 'region=TR_ISTANBUL', wait_until='domcontentloaded')
        pg.wait_for_function('()=>window.KAMF_IKSAN && KAMF_IKSAN.ready() && KAMF_IKSAN.mapCenter()',
                             timeout=120000)
        pg.wait_for_timeout(3000)
        out['deeplink_istanbul'] = state(pg)
        pg.screenshot(path=os.path.join(OUT, '%s-04-deeplink-istanbul.png' % tag))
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
        port = 8765
        handler = partial(SimpleHTTPRequestHandler, directory=APP)
        srv = ThreadingHTTPServer(('127.0.0.1', port), handler)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        base = 'http://127.0.0.1:%d/' % port
    else:
        base = urls[0] if urls else 'https://kamf.aidodo.kr/'
    exp = expected_counts()
    exp = {'counts': exp[0], 'total': exp[1]}
    print('BASE', base, 'manifest total', exp['total'], 'cities', len(exp['counts']))
    results, errors = {}, []
    sizes = ((1440, 900, 'intl37-d1440'), (390, 844, 'intl37-m390'))
    if vw:
        sizes = tuple(s for s in sizes if str(s[0]) == vw)
    for w, h, tag in sizes:
        run(base, w, h, tag, results, errors, exp)
        r = results[tag]
        bad = {k: v for k, v in r['cases'].items() if not (v['match'] and v['count_ok'])}
        print('\n###', tag, 'front:', json.dumps(r['front'], ensure_ascii=False)[:400])
        print('cases', len(r['cases']), 'bad', json.dumps(bad, ensure_ascii=False)[:1200])
        print('selects', json.dumps({k: (v.get('state', {}).get('region'), len(v.get('options', [])))
                                     for k, v in r['sel'].items()}, ensure_ascii=False))
        print('deeplink', r['deeplink_istanbul']['region'], r['deeplink_istanbul']['count'])
    print('\nCONSOLE_ERRORS=%d' % len(errors))
    for e in errors[:20]:
        print('  ', e[:240])
    out_name = ('verify-local' if local else 'verify-live') + '-' + '-'.join(str(s[0]) for s in sizes) + '.json'
    with open(os.path.join(OUT, out_name), 'w', encoding='utf-8') as f:
        json.dump({'base': base, 'errors': errors, 'results': results}, f, ensure_ascii=False, indent=1)
    if srv:
        srv.shutdown()


if __name__ == '__main__':
    main()

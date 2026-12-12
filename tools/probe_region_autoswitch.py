#!/usr/bin/env python3
"""지역 자동 전환·옛 버튼 제거 검증 (라이브 또는 로컬).

BASE=https://kamf.aidodo.kr TAG=after python3 tools/probe_region_autoswitch.py
sh tools/run_local_probe.sh   # 로컬 서버 + 같은 셸에서 실행
"""
import json
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'https://kamf.aidodo.kr')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'screenshots')
os.makedirs(OUT, exist_ok=True)
TAG = os.environ.get('TAG', 'probe')

STATE_JS = """() => {
  const I = window.KAMF_IKSAN;
  const cards = Array.from(document.querySelectorAll('#ikGrid .ik-card .ik-name-btn')).slice(0, 8).map(b => b.textContent.trim());
  const pilot = Array.from(document.querySelectorAll('#dirGrid .df-card .ik-name-btn')).map(b => b.textContent.trim());
  const grid = document.getElementById('dirGrid');
  const count = document.getElementById('ikCount') ? document.getElementById('ikCount').textContent.trim() : '';
  const regions = Array.from(document.querySelectorAll('#ikTools [data-ikregion]')).map(b => b.textContent.replace(/\\s+/g, ' ').trim());
  const toolsText = document.getElementById('ikTools') ? document.getElementById('ikTools').textContent.replace(/\\s+/g, ' ').trim().slice(0, 260) : '';
  return {
    region: I ? I.region() : null,
    name: I ? I.regionName() : null,
    cards: cards,
    pilot: pilot,
    pilotHidden: grid ? grid.hidden : null,
    count: count,
    regions: regions,
    toolsText: toolsText,
    seoulInGrid: document.getElementById('ikGrid') ? document.getElementById('ikGrid').innerText.indexOf('서울식당') >= 0 : null,
    seoulInPilot: grid ? grid.innerText.indexOf('서울식당') >= 0 : null,
    seoulInPage: document.body.innerText.indexOf('서울식당') >= 0,
    aiNote: document.getElementById('dfAiNote') ? document.getElementById('dfAiNote').innerText.replace(/\\s+/g, ' ').slice(0, 320) : '',
    sidoSel: (document.getElementById('ikSido') || {}).value || '',
    sigunguSel: (document.getElementById('ikSigungu') || {}).value || '',
    sigunguLabel: (document.getElementById('ikSigungu') && document.getElementById('ikSigungu').selectedOptions[0]) ? document.getElementById('ikSigungu').selectedOptions[0].textContent.trim() : '',
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
}"""


def state_of(pg):
    return pg.evaluate(STATE_JS)


def shot(pg, name, scroll='dfFind'):
    pg.evaluate("(id) => { const el = document.getElementById(id); if (el) { const y = el.getBoundingClientRect().top + window.scrollY - 96; window.scrollTo(0, Math.max(0, y)); } }", scroll)
    pg.wait_for_timeout(500)
    path = os.path.join(OUT, name)
    pg.screenshot(path=path)
    return path


def el_shot(pg, selector, name):
    el = pg.query_selector(selector)
    if not el:
        return ''
    path = os.path.join(OUT, name)
    try:
        el.screenshot(path=path)
    except Exception:
        return ''
    return path


def search(pg, query, label, vp, results, scroll='dfFind', click_ai=True):
    pg.fill('#dirSearch', query)
    pg.wait_for_timeout(350)
    if click_ai:
        pg.click('[data-daifind]')
    pg.wait_for_timeout(3200)
    path = shot(pg, f'{TAG}-{vp}-{label}.png', scroll)
    st = state_of(pg)
    st['query'] = query
    st['shot'] = path
    results.append(st)
    print(json.dumps(st, ensure_ascii=False))
    return st


def main():
    results, errors = [], []
    with sync_playwright() as p:
        b = p.chromium.launch()
        for vp_label, vp in (('1440', {'width': 1440, 'height': 900}), ('390', {'width': 390, 'height': 844})):
            ctx = b.new_context(viewport=vp, locale='ko-KR')
            pg = ctx.new_page()
            pg.on('console', lambda m: errors.append({'vp': vp_label, 'type': m.type, 'text': m.text[:300]}) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errors.append({'vp': vp_label, 'type': 'pageerror', 'text': str(e)[:300]}))
            pg.goto(BASE + '/', wait_until='load')
            pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=120000)
            pg.wait_for_timeout(2500)
            init = state_of(pg)
            init['step'] = 'init-iksan-default'
            results.append(init)
            init['shot'] = shot(pg, f'{TAG}-{vp_label}-00-init.png', 'ikTools')
            init['toolsShot'] = el_shot(pg, '#ikTools', f'{TAG}-{vp_label}-00-selector.png')
            print(json.dumps(init, ensure_ascii=False))

            for label, q in (
                ('01-gangnam', '강남구 맛집'),
                ('02-haeundae', '해운대구 카페'),
                ('03-seouldang-other', '서울식당'),
                ('04-bundang', '분당 치킨'),
                ('05-jeju', '제주시 약국'),
            ):
                st = search(pg, q, label, vp_label, results)
                if label == '01-gangnam':
                    st['aiShot'] = el_shot(pg, '#dfAiNote', f'{TAG}-{vp_label}-01-gangnam-ainote.png')
                    st['toolsShot'] = el_shot(pg, '#ikTools', f'{TAG}-{vp_label}-01-gangnam-selector.png')

            # 지역 검색기(시·군·구 검색)로 익산시로 되돌아간 뒤 실증 매장 확인
            pg.fill('#ikNationFind', '익산시')
            pg.dispatch_event('#ikNationFind', 'change')
            pg.wait_for_function("() => window.KAMF_IKSAN.region() === '52140' && window.KAMF_IKSAN.ready()", timeout=120000)
            pg.wait_for_timeout(1500)
            search(pg, '서울식당', '06-iksan-seouldang', vp_label, results)
            search(pg, '치킨', '07-iksan-chicken', vp_label, results)
            search(pg, '강남구 맛집', '08-gangnam-again', vp_label, results)
            ctx.close()
        b.close()
    out = os.path.join(OUT, f'{TAG}-report.json')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump({'base': BASE, 'results': results, 'console_errors': errors}, f, ensure_ascii=False, indent=1)
    print('errors:', len(errors), out)
    print(json.dumps(errors[:10], ensure_ascii=False))


if __name__ == '__main__':
    main()

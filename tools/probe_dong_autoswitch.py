#!/usr/bin/env python3
"""읍·면·동 자동 전환 + 부드러운 지도 이동 검증 (로컬 또는 라이브).

BASE=http://127.0.0.1:8765 TAG=local python3 tools/probe_dong_autoswitch.py
BASE=https://kamf.aidodo.kr TAG=live python3 tools/probe_dong_autoswitch.py
"""
import json
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'https://kamf.aidodo.kr')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'screenshots')
os.makedirs(OUT, exist_ok=True)
TAG = os.environ.get('TAG', 'dong')

STATE_JS = """() => {
  const I = window.KAMF_IKSAN;
  const cards = Array.from(document.querySelectorAll('#ikGrid .ik-card .ik-name-btn')).slice(0, 6).map(b => b.textContent.trim());
  const grid = document.getElementById('dirGrid');
  const sel = document.getElementById('ikDong');
  const ai = document.getElementById('dfAiNote');
  const mapEl = document.getElementById('dfMap');
  const m = (window.KAMF_MAP_STATE && window.KAMF_MAP_STATE()) || null;
  return {
    region: I ? I.region() : null,
    regionName: I ? I.regionName() : null,
    dongSel: sel ? sel.value : null,
    dongInCount: (document.getElementById('ikCount') || {}).textContent || '',
    ikCount: document.getElementById('ikCount') ? document.getElementById('ikCount').textContent.trim() : '',
    cards: cards,
    pilot: Array.from(document.querySelectorAll('#dirGrid .df-card .ik-name-btn')).map(b => b.textContent.trim()),
    seoulInPage: document.body.innerText.indexOf('서울식당') >= 0,
    seoulInGrid: document.getElementById('ikGrid') ? document.getElementById('ikGrid').innerText.indexOf('서울식당') >= 0 : null,
    aiNote: ai ? ai.innerText.replace(/\\s+/g, ' ').slice(0, 420) : '',
    sigunguSel: (document.getElementById('ikSigungu') || {}).value || '',
    mapElId: mapEl ? (mapEl._leaflet_id || 0) : 0,
    map: m,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
}"""

DETECT = """async (qs) => {
  const I = window.KAMF_IKSAN;
  await I.ensureDongIndex();
  return qs.map(q => {
    let d = null;
    try { d = I.detectRegion(q); } catch (e) { d = { error: String(e) }; }
    return { q, d };
  });
}"""

SAMPLER = """() => {
  window.__samples = [];
  if (window.__sampOn) return;
  window.__sampOn = true;
  const tick = () => {
    const m = window.KAMF_MAP_STATE ? window.KAMF_MAP_STATE() : null;
    if (m) window.__samples.push({ t: Math.round(performance.now()), lat: +m.lat.toFixed(6), lng: +m.lng.toFixed(6), z: m.zoom });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}"""


def state_of(pg):
    return pg.evaluate(STATE_JS)


def shot(pg, name, scroll='dfFind'):
    pg.evaluate("(id) => { const el = document.getElementById(id); if (el) { const y = el.getBoundingClientRect().top + window.scrollY - 90; window.scrollTo(0, Math.max(0, y)); } }", scroll)
    pg.wait_for_timeout(450)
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


def wait_search(pg, expect_code, dong=None, timeout=180000):
    """지역 전환·행정동 필터가 적용될 때까지 기다린다."""
    pg.wait_for_function(
        """([code, dong]) => {
          const I = window.KAMF_IKSAN;
          if (!I || I.region() !== code) return false;
          const sel = document.getElementById('ikDong');
          if (dong && (!sel || sel.value !== dong)) return false;
          if (document.getElementById('ikCount') && !document.getElementById('ikCount').textContent.trim()) return false;
          return true;
        }""",
        arg=[expect_code, dong], timeout=timeout)


def search(pg, query, label, vp, out, expect_code=None, dong=None, wait=1600):
    pg.fill('#dirSearch', query)
    pg.wait_for_timeout(250)
    pg.evaluate(SAMPLER)
    pg.evaluate("() => { window.__samples = []; }")
    pg.click('[data-daifind]')
    if expect_code:
        wait_search(pg, expect_code, dong)
    pg.wait_for_timeout(wait)
    samples = pg.evaluate("() => window.__samples.slice()")
    st = state_of(pg)
    st['query'] = query
    st['samples'] = anim_stats(samples)
    st['shot'] = shot(pg, f'{TAG}-{vp}-{label}.png')
    if label in ('01-boradong', '02-singal'):
        st['mapShot'] = el_shot(pg, '#dfMapWrap', f'{TAG}-{vp}-{label}-map.png')
    out.append(st)
    print(json.dumps({k: v for k, v in st.items() if k != 'cards'}, ensure_ascii=False))
    return st


def anim_stats(samples):
    if not samples:
        return {'n': 0}
    moved = []
    for a, b in zip(samples, samples[1:]):
        if abs(a['lat'] - b['lat']) > 1e-7 or abs(a['lng'] - b['lng']) > 1e-7 or a['z'] != b['z']:
            moved.append(b['t'])
    return {
        'n': len(samples),
        'movedFrames': len(moved),
        'animMs': (moved[-1] - moved[0]) if len(moved) > 1 else 0,
        'start': samples[0],
        'end': samples[-1],
    }


def main():
    out, errors, detect = [], [], []
    with sync_playwright() as p:
        b = p.chromium.launch()
        for vp_label, vp in (('1440', {'width': 1440, 'height': 900}), ('390', {'width': 390, 'height': 844})):
            ctx = b.new_context(viewport=vp, locale='ko-KR')
            pg = ctx.new_page()
            pg.on('console', lambda m: errors.append({'vp': vp_label, 'type': m.type, 'text': m.text[:300]}) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errors.append({'vp': vp_label, 'type': 'pageerror', 'text': str(e)[:300]}))
            pg.goto(BASE + '/', wait_until='load')
            pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=180000)
            pg.wait_for_timeout(2500)
            init = state_of(pg)
            init['step'] = 'init-iksan'
            init['shot'] = shot(pg, f'{TAG}-{vp_label}-00-init.png', 'ikTools')
            out.append(init)
            print(json.dumps({k: v for k, v in init.items()}, ensure_ascii=False))

            if vp_label == '1440':
                detect = pg.evaluate(DETECT, [
                    '보라동 맛집', '신갈동 맛집', '보라동', '역삼동 카페', '강남구 맛집',
                    '강남구 역삼동 카페', '서현동 맛집', '중앙동 맛집', '중구 맛집',
                    '서울 맛집', '서울식당', '성남동 맛집', '보라동에서 맛집', '보라동맛집',
                    '분당 치킨', '제주시 약국', '해운대구 카페',
                ])
                print(json.dumps(detect, ensure_ascii=False, indent=1))

            # 1) 익산시 상태에서 "보라동 맛집" → 용인시 기흥구(41463) + 보라동 필터
            st = search(pg, '보라동 맛집', '01-boradong', vp_label, out, '41463', '보라동')
            st['aiShot'] = el_shot(pg, '#dfAiNote', f'{TAG}-{vp_label}-01-boradong-ainote.png')
            st['toolsShot'] = el_shot(pg, '#ikTools', f'{TAG}-{vp_label}-01-boradong-selector.png')

            # 2) 같은 지역 안에서 "신갈동 맛집" → 지역 유지 + 신갈동 필터
            search(pg, '신갈동 맛집', '02-singal', vp_label, out, '41463', '신갈동')

            # 3) 기존 시·군·구 테스트 유지
            search(pg, '강남구 맛집', '03-gangnam', vp_label, out, '11680')
            # 4) 시·군·구 + 동
            search(pg, '강남구 역삼동 카페', '04-gangnam-yeoksam', vp_label, out, '11680', '역삼동')
            # 5) 겹치는 동명 — 현재 지역에 없으면 바꾸지 않는다
            search(pg, '중앙동 맛집', '05-jungang-ambiguous', vp_label, out, '11680', '')
            if vp_label == '1440':
                st = state_of(pg)
                st['step'] = 'ambiguous-no-switch'
                out.append(st)
                print(json.dumps({k: v for k, v in st.items()}, ensure_ascii=False))

            # 6) 익산시 복귀 → 실증 매장(서울식당) 유지
            pg.fill('#ikNationFind', '익산시')
            pg.dispatch_event('#ikNationFind', 'change')
            pg.wait_for_function("() => window.KAMF_IKSAN.region() === '52140' && window.KAMF_IKSAN.ready()", timeout=180000)
            pg.wait_for_timeout(1200)
            search(pg, '서울식당', '06-iksan-seouldang', vp_label, out, '52140')
            # 7) 익산시에 중앙동이 없으므로 그대로 (모호성)
            search(pg, '중앙동 맛집', '07-iksan-jungang', vp_label, out, '52140', '')
            ctx.close()
        b.close()
    rep = os.path.join(OUT, f'{TAG}-report.json')
    with open(rep, 'w', encoding='utf-8') as f:
        json.dump({'base': BASE, 'detect': detect, 'results': out, 'console_errors': errors}, f, ensure_ascii=False, indent=1)
    print('console errors:', len(errors), rep)
    print(json.dumps(errors[:10], ensure_ascii=False))


if __name__ == '__main__':
    main()

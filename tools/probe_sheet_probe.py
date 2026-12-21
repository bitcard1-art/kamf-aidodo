#!/usr/bin/env python3
"""KAMF 하단 시트 접기/펼치기 검증 — 모바일 390px (라이브/로컬 공용).

?region=NT → '안토이' 검색 → 하단 시트 핸들 드래그·탭, 지도 빈 영역 탭, 핀/라벨 탭,
상세 시트(#dfDetail) 접기·펼치기, 콘솔/페이지 오류 0, 가로 넘침 0, 지도 확대 비율(≥85%) 확인.
"""
import json, os, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'https://kamf.aidodo.kr')
OUT = os.environ.get('OUT', '/workspace/downloads')
SHOT = os.environ.get('SHOT', f'{OUT}/kamf-map-expanded-390.png')
W = int(os.environ.get('W', '390'))
H = int(os.environ.get('H', '844'))
CHECK_DESKTOP = os.environ.get('DESKTOP', '1') == '1'

STATE_JS = """() => {
  const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),disp:cs.display,vis:!!(b.width&&b.height)}; };
  const f = document.getElementById('dirFront');
  const map = r('#dfMap'); const peek = r('#dfSheetPeek'); const res = r('#dirFront .df-results');
  const sheetTop = (res && res.y) ? res.y : (peek ? peek.y : innerHeight);
  const mapVisible = map ? Math.max(0, Math.min(sheetTop, innerHeight) - Math.max(map.y, 0)) : 0;
  return {
    collapsed: !!(f && f.classList.contains('df-sheet-collapsed')),
    detailOn: !!(f && f.classList.contains('df-detail-on')),
    scrollY: Math.round(scrollY), vh: innerHeight, vw: innerWidth,
    map, peek, results: res,
    mapRatio: map ? +(map.h / innerHeight).toFixed(3) : 0,
    mapVisibleRatio: +(mapVisible / innerHeight).toFixed(3),
    peekText: ((document.getElementById('dfSheetPeekT') || {}).textContent || '').trim(),
    detailVisible: !!document.querySelector('#dfDetail') && document.querySelector('#dfDetail').checkVisibility({checkVisibilityCSS:true}),
    detailText: ((document.querySelector('#dfDetail') || {}).innerText || '').replace(/\\s+/g, ' ').slice(0, 60),
    gpCards: document.querySelectorAll('#ikGpGrid .ik-card:not(.ik-skel)').length,
    pins: document.querySelectorAll('#dfMap .gp-pinwrap').length + document.querySelectorAll('#dfMap .ik-hitpin').length,
    labels: Array.from(document.querySelectorAll('#dfMap .kamf-pin-label')).map(e => e.innerText.replace(/\\s+/g, ' ').trim()),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    popup: !!document.querySelector('#dfMap .leaflet-popup')
  };
}"""

def step(*a):
    print('[step]', *a, file=sys.stderr, flush=True)

MOCK_JSON = os.environ.get('MOCK_JSON', os.path.join(os.path.dirname(__file__), 'antoi-mock.json'))

def apply_mock(pg):
    if os.environ.get('MOCK') != '1':
        return
    mock_body = open(MOCK_JSON).read()
    def handler(route):
        url = route.request.url
        origin = route.request.headers.get('origin') or '*'
        hdr = {'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true'}
        if '/v1/kamf/places-search' in url:
            route.fulfill(status=200, content_type='application/json', headers=hdr, body=mock_body)
        else:
            route.fulfill(status=200, content_type='application/json', headers=hdr, body='{"ok":true,"stores":[]}')
    pg.route('https://api.aidodo.kr/**', handler)

def run_mobile(b, base, errors):
    step('mobile context')
    ctx = b.new_context(viewport={'width': W, 'height': H}, locale='ko-KR', device_scale_factor=2, has_touch=True, is_mobile=True)
    pg = ctx.new_page()
    apply_mock(pg)
    errs = []
    pg.on('console', lambda m: errs.append('console ' + m.type + ': ' + m.text[:200]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    res = {}
    pg.goto(base + '/?region=NT', wait_until='domcontentloaded')
    pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=60000)
    pg.wait_for_timeout(3500)
    res['load'] = pg.evaluate(STATE_JS)
    step('loaded')
    pg.fill('#dirSearch', '안토이')
    try:
        pg.wait_for_function("()=>document.querySelectorAll('#dfSuggest .df-sg-row').length > 0", timeout=9000)
    except Exception:
        pass
    pg.wait_for_timeout(400)
    res['suggest_count'] = pg.locator('#dfSuggest .df-sg-row').count()
    res['suggest_text'] = pg.evaluate("()=>Array.from(document.querySelectorAll('#dfSuggest .df-sg-row')).map(e=>e.innerText.replace(/\\s+/g,' ').slice(0,50))")
    step('suggest', res['suggest_count'])
    pg.press('#dirSearch', 'Enter')
    try:
        pg.wait_for_function("()=>document.querySelectorAll('#ikGpGrid .ik-card:not(.ik-skel)').length > 0", timeout=35000)
    except Exception as e:
        res['gp_wait_err'] = str(e)[:120]
    pg.wait_for_timeout(2000)
    res['after_search_top'] = pg.evaluate(STATE_JS)
    step('searched', 'scrollY', res['after_search_top']['scrollY'])
    # 1) 핸들 아래로 드래그 → 접힘
    g = pg.locator('#dirFront .df-sheet-grab').bounding_box()
    res['grab_box_expanded'] = g
    if g:
        x, y = g['x'] + g['width'] / 2, g['y'] + g['height'] / 2
        pg.mouse.move(x, y); pg.mouse.down()
        pg.mouse.move(x, y + 120, steps=12)
        pg.mouse.up()
        pg.wait_for_timeout(600)
    res['after_drag_down'] = pg.evaluate(STATE_JS)
    step('drag_down', res['after_drag_down']['collapsed'], res['after_drag_down']['mapRatio'], res['after_drag_down']['mapVisibleRatio'])
    # 지도가 크게 보이는 상태 스크린샷 (핸들 드래그 직후 — 토스트 없음)
    if os.environ.get('SHOT'):
        pg.screenshot(path=SHOT)
    if os.environ.get('SHOT_MID'):
        pg.screenshot(path=os.environ['SHOT_MID'])

    # 2) 핸들 탭 → 펼침 (접기 전 스크롤 위치 복원)
    pg.locator('#dirFront .df-sheet-grab').click()
    pg.wait_for_timeout(600)
    res['after_grab_tap_expand'] = pg.evaluate(STATE_JS)
    step('grab tap expand', res['after_grab_tap_expand']['collapsed'], 'scrollY', res['after_grab_tap_expand']['scrollY'])
    pg.evaluate("()=>window.scrollTo({top:0,left:0,behavior:'instant'})")
    pg.wait_for_timeout(300)
    # 3) 핸들 탭 → 접힘
    pg.locator('#dirFront .df-sheet-grab').click()
    pg.wait_for_timeout(600)
    res['after_grab_tap_collapse'] = pg.evaluate(STATE_JS)
    step('grab tap collapse', res['after_grab_tap_collapse']['collapsed'])
    # 4) 접힌 요약 바를 위로 드래그 → 펼침
    pk = pg.locator('#dfSheetPeek').bounding_box()
    res['peek_box_collapsed'] = pk
    if pk:
        x, y = pk['x'] + pk['width'] / 2, pk['y'] + pk['height'] / 2
        pg.mouse.move(x, y); pg.mouse.down()
        pg.mouse.move(x, y - 110, steps=12)
        pg.mouse.up()
        pg.wait_for_timeout(600)
    res['after_peek_drag_up'] = pg.evaluate(STATE_JS)
    step('peek drag up', res['after_peek_drag_up']['collapsed'])
    # 5) 지도 빈 영역 탭 → 접힘 (확장 상태, 스크롤 0, 지도 안 빈 곳)
    pg.evaluate("()=>window.scrollTo({top:0,left:0,behavior:'instant'})")
    pg.wait_for_timeout(300)
    mb = pg.locator('#dfMap').bounding_box()
    empty = None
    # 지도 안에서 마커·오버레이·팝업을 피한 빈 점 찾기
    empty = pg.evaluate("""() => {
      const m = document.getElementById('dfMap').getBoundingClientRect();
      const bad = '.leaflet-marker-icon,.leaflet-popup,.leaflet-control,.df-map-top,.df-map-fabs,.leaflet-tooltip';
      for (let ty = 0.55; ty <= 0.9; ty += 0.07) {
        for (let tx = 0.22; tx <= 0.82; tx += 0.12) {
          const x = m.left + m.width * tx, y = m.top + m.height * ty;
          if (y > innerHeight - 80) continue;
          const el = document.elementFromPoint(x, y);
          if (!el || !el.closest('#dfMap')) continue;
          if (el.closest(bad)) continue;
          if (el.classList.contains('leaflet-container')) return {x, y};
          // 지도 타일/패널 위도 빈 영역
          if (el.closest('.leaflet-pane')) return {x, y};
        }
      }
      return null;
    }""")
    res['empty_map_point'] = empty
    if empty:
        pg.mouse.click(empty['x'], empty['y'])
        pg.wait_for_timeout(600)
    res['after_map_tap_collapse'] = pg.evaluate(STATE_JS)
    step('map tap collapse', res['after_map_tap_collapse']['collapsed'])
    # 6) 접힌 상태에서 요약 바 탭 → 펼침
    pg.locator('#dfSheetPeek').click()
    pg.wait_for_timeout(600)
    res['after_peek_tap_expand'] = pg.evaluate(STATE_JS)
    step('peek tap expand', res['after_peek_tap_expand']['collapsed'])
    # 7) 핀/마커(라벨) 탭 → 상세 선택 + 시트 유지(접힘 아님)
    res['label_click'] = None
    try:
        lbl = pg.locator('#dfMap .kamf-pin-label').first
        if lbl.count():
            lbl.click(timeout=5000)
            pg.wait_for_timeout(1800)
            res['label_click'] = pg.evaluate(STATE_JS)
    except Exception as e:
        res['label_click'] = {'err': str(e)[:160]}
    step('label click', (res['label_click'] or {}).get('detailOn'), (res['label_click'] or {}).get('popup'), (res['label_click'] or {}).get('collapsed'))
    # 8) 상세 시트(#dfDetail) 열림 상태 → 핸들 드래그로 접기 → 요약 바에 매장명 → 탭 펼침
    res['after_detail_collapse'] = None
    res['after_detail_expand'] = None
    try:
        if not pg.evaluate("()=>document.getElementById('dirFront').classList.contains('df-detail-on')"):
            pg.fill('#dirSearch', '안토이')
            pg.wait_for_timeout(1500)
            rows = pg.locator('#dfSuggest .df-sg-row')
            if rows.count():
                rows.first.click()
                pg.wait_for_timeout(2200)
        if pg.evaluate("()=>document.getElementById('dirFront').classList.contains('df-detail-on')"):
            res['detail_rich'] = pg.evaluate("""()=>{const t=(document.getElementById('dfDetail')?.innerText||''); const ms=window.KAMF_MAP_STATE&&window.KAMF_MAP_STATE(); return {len:t.length, reco:t.includes('KAMF 추천'), rev:t.includes('리뷰 분석')||t.includes('KAMF 리뷰'), rates:t.includes('Google')&&t.includes('NAVER'), pinned:t.includes('지금 영업')||t.includes('베트남'), zoom:ms&&ms.zoom};}""")
            pg.evaluate("()=>window.scrollTo({top:0,left:0,behavior:'instant'})")
            pg.wait_for_timeout(250)
            g2 = pg.locator('#dirFront .df-sheet-grab').bounding_box()
            if g2:
                x, y = g2['x'] + g2['width'] / 2, g2['y'] + g2['height'] / 2
                pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x, y + 110, steps=10); pg.mouse.up()
                pg.wait_for_timeout(600)
                res['after_detail_collapse'] = pg.evaluate(STATE_JS)
                if os.environ.get('SHOT_DETAIL'):
                    pg.screenshot(path=os.environ['SHOT_DETAIL'])
                pg.locator('#dfSheetPeek').click()
                pg.wait_for_timeout(600)
                res['after_detail_expand'] = pg.evaluate(STATE_JS)
                step('detail collapse/expand', res['after_detail_collapse']['collapsed'], res['after_detail_expand']['collapsed'], res['after_detail_expand']['detailVisible'])
    except Exception as e:
        res['detail_err'] = str(e)[:160]

    res['errors'] = errs
    errors.extend(errs)
    ctx.close()
    return res


def run_desktop(b, base, errors):
    step('desktop context')
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR', device_scale_factor=1)
    pg = ctx.new_page()
    apply_mock(pg)
    errs = []
    pg.on('console', lambda m: errs.append('console ' + m.type + ': ' + m.text[:200]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    res = {}
    pg.goto(base + '/?region=NT', wait_until='domcontentloaded')
    pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=60000)
    pg.wait_for_timeout(3000)
    pg.fill('#dirSearch', '안토이')
    pg.wait_for_timeout(2000)
    pg.press('#dirSearch', 'Enter')
    try:
        pg.wait_for_function("()=>document.querySelectorAll('#ikGpGrid .ik-card:not(.ik-skel)').length > 0", timeout=35000)
    except Exception:
        pass
    pg.wait_for_timeout(1800)
    pg.evaluate("()=>window.scrollTo({top:0,left:0,behavior:'instant'})")
    pg.wait_for_timeout(300)
    res['before'] = pg.evaluate(STATE_JS)
    empty = pg.evaluate("""() => {
      const m = document.getElementById('dfMap').getBoundingClientRect();
      for (let ty = 0.55; ty <= 0.9; ty += 0.08) for (let tx = 0.15; tx <= 0.85; tx += 0.14) {
        const x = m.left + m.width * tx, y = m.top + m.height * ty;
        const el = document.elementFromPoint(x, y);
        if (!el || !el.closest('#dfMap')) continue;
        if (el.closest('.leaflet-marker-icon,.leaflet-popup,.leaflet-control,.df-map-top,.df-map-fabs,.leaflet-tooltip')) continue;
        return {x, y};
      }
      return null;
    }""")
    if empty:
        pg.mouse.click(empty['x'], empty['y'])
        pg.wait_for_timeout(500)
    res['after_map_tap'] = pg.evaluate(STATE_JS)
    if res['after_map_tap']['collapsed']:
        pg.locator('#dfSheetPeek').click()
        pg.wait_for_timeout(500)
        res['after_peek_tap'] = pg.evaluate(STATE_JS)
    res['errors'] = errs
    errors.extend(errs)
    ctx.close()
    return res


def main():
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        mobile = run_mobile(b, BASE, errors)
        try: b.close()
        except Exception: pass
        desk = None
        if CHECK_DESKTOP:
            b2 = p.chromium.launch(headless=True)
            desk = run_desktop(b2, BASE, errors)
            b2.close()
    print(json.dumps({'base': BASE, 'mobile': mobile, 'desktop': desk, 'all_errors': errors}, ensure_ascii=False, indent=1))
    fail = []
    m = mobile
    def chk(cond, msg):
        if not cond: fail.append(msg)
    chk(m['load']['overflow'] == 0, 'load overflow')
    chk(m['after_search_top']['gpCards'] >= 1, 'search gpCards')
    chk(m.get('suggest_count', 0) >= 1, 'autocomplete suggestions')
    chk(len(m['after_search_top'].get('labels') or []) >= 1, 'map labels after search')
    chk(m['after_drag_down']['collapsed'], 'drag down collapses')
    chk(m['after_drag_down']['mapRatio'] >= 0.85, 'collapsed mapRatio>=0.85 (got %s)' % m['after_drag_down']['mapRatio'])
    chk(m['after_drag_down']['mapVisibleRatio'] >= 0.85, 'collapsed mapVisibleRatio>=0.85 (got %s)' % m['after_drag_down']['mapVisibleRatio'])
    chk(m['after_drag_down']['peekText'] != '', 'peek text non-empty')
    chk(m['after_drag_down']['overflow'] == 0, 'collapsed overflow')
    chk(not m['after_grab_tap_expand']['collapsed'], 'grab tap expands')
    chk(m['after_grab_tap_expand']['scrollY'] >= 200, 'expand restores scroll (got %s)' % m['after_grab_tap_expand']['scrollY'])
    chk(m['after_grab_tap_collapse']['collapsed'], 'grab tap collapses')
    chk(not m['after_peek_drag_up']['collapsed'], 'peek drag up expands')
    chk(m['after_map_tap_collapse']['collapsed'], 'map empty tap collapses')
    chk(not m['after_peek_tap_expand']['collapsed'], 'peek tap expands')
    chk(m['label_click'] and (m['label_click'].get('detailOn') or m['label_click'].get('popup')), 'label click selects/popup')
    chk(not (m['label_click'] or {}).get('collapsed'), 'label click does not collapse')
    chk(m.get('after_detail_collapse') and m['after_detail_collapse']['collapsed'], 'detail collapse')
    chk(m.get('after_detail_expand') and not m['after_detail_expand']['collapsed'] and m['after_detail_expand']['detailVisible'], 'detail expand')
    chk(m.get('after_detail_collapse') and m['after_detail_collapse']['peekText'] != '매장 목록' and m['after_detail_collapse']['peekText'] != '', 'detail peek shows store name')
    dr = m.get('detail_rich') or {}
    chk(dr.get('reco') and dr.get('rev'), 'detail keeps KAMF score/review (got %s)' % dr)
    chk((dr.get('zoom') or 0) >= 15, 'detail zoom-in (got %s)' % dr.get('zoom'))
    chk(m['after_detail_expand']['overflow'] == 0, 'expanded overflow')
    chk(len(errors) == 0, 'errors: %s' % errors[:3])
    if desk is not None:
        chk(desk['after_map_tap']['collapsed'], 'desktop map tap collapse')
        chk(desk.get('after_peek_tap') and not desk['after_peek_tap']['collapsed'], 'desktop peek tap expand')
        chk(desk['after_peek_tap']['overflow'] == 0 if desk.get('after_peek_tap') else False, 'desktop overflow')
    print('FAIL', json.dumps(fail, ensure_ascii=False))
    return 1 if fail else 0

if __name__ == '__main__':
    sys.exit(main())

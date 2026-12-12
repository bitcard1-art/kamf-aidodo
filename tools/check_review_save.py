#!/usr/bin/env python3
"""KAMF 리뷰 카드 — 「KAMF에 리뷰 저장」 버튼·등록 목록·실시간 비교 KAMF 칸 검증.

usage:
  python3 tools/check_review_save.py local 402   # 로컬 서버 + API 응답 스텁(버튼·저장흐름·목록·KAMF 칸)
  python3 tools/check_review_save.py live 410    # https://kamf.aidodo.kr 라이브(실제 POST/GET)
  python3 tools/check_review_save.py after 408   # 정리 후 상태(0건) 확인 — 저장 없이 화면만

검증 항목
  1. 초안을 만들지 않아도 「KAMF에 리뷰 저장」 버튼이 보인다.
  2. 별점+소감 → 초안 → 저장(POST) → 「KAMF에 저장됐습니다」 상태 + 목록 즉시 반영.
  3. 실시간 비교 카드의 KAMF 칸이 place-analyze 의 kamf.reviewCount·rating 으로 바뀐다.
  4. 콘솔 에러 0건 · 가로 넘침 0건 · 1440/390 스크린샷.
"""
import json, os, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SHOTS = os.path.join(ROOT, 'screenshots')
FIX = os.path.join(ROOT, 'tools', 'fixtures')
MODE = sys.argv[1] if len(sys.argv) > 1 else 'local'
PREFIX = int(sys.argv[2]) if len(sys.argv) > 2 else 402
PORT = int(os.environ.get('PORT', '8778'))
BASE = f'http://127.0.0.1:{PORT}' if MODE == 'local' else 'https://kamf.aidodo.kr'
if MODE not in ('local', 'live', 'after'):
    MODE = 'local'
STORE_HASH = '#store-seoul'

OVERFLOW_JS = r"""
() => {
  const vw = window.innerWidth, off = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > vw + 1.5 || r.left < -1.5) {
      let clipped = false, p = el.parentElement;
      while (p) { const pc = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(pc.overflowX)) { clipped = true; break; } p = p.parentElement; }
      if (clipped) continue;
      off.push({ tag: el.tagName.toLowerCase(), id: el.id || '', cls: (typeof el.className === 'string' ? el.className : '').slice(0, 50), right: Math.round(r.right) });
    }
  }
  return { vw, docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, offenders: off.slice(0, 8) };
}
"""

CARD_JS = r"""
() => {
  const c = document.querySelector('.pl-rvw');
  if (!c) return null;
  const btns = [...c.querySelectorAll('.pl-actions .pl-btn')].map(b => ({ text: b.innerText.replace(/\s+/g, ' ').trim(), primary: b.classList.contains('p'), disabled: !!b.disabled }));
  const status = c.querySelector('[data-rvwstatus]');
  const list = c.querySelector('#plRvwList');
  const kamfCell = [...document.querySelectorAll('.ik-ratings .ik-rate')].find(a => (a.querySelector('.ik-rate-h') || {}).textContent === 'KAMF');
  return {
    sub: (c.querySelector('.pl-sub') || {}).innerText || '',
    heading: (c.querySelector('h3') || {}).innerText || '',
    starOn: c.querySelectorAll('.pl-star.on').length,
    author: (c.querySelector('[data-rvwauthor]') || {}).value || '',
    note: (c.querySelector('[data-rvwnote]') || {}).value || '',
    draft: (c.querySelector('#plRvwText') || {}).innerText || '',
    buttons: btns,
    hasSaveBeforeDraft: !!c.querySelector('[data-rvwsave]'),
    status: status ? status.innerText.replace(/\s+/g, ' ').trim() : '',
    statusTone: status ? status.className : '',
    listText: list ? list.innerText.replace(/\s+/g, ' ').trim() : '',
    listItems: list ? [...list.querySelectorAll('.pl-kamf-ul > li')].map(li => li.innerText.replace(/\s+/g, ' ').trim()) : [],
    cardNote: (c.querySelector(':scope > .pl-note:last-of-type') || {}).innerText || '',
    kamfCell: kamfCell ? kamfCell.innerText.replace(/\s+/g, ' ').trim() : '',
    liveRate: (document.querySelector('.ik-ratings .ik-rate-src') || {}).innerText || ''
  };
}
"""


def serve():
    os.chdir(ROOT)

    class Q(SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    httpd = ThreadingHTTPServer(('127.0.0.1', PORT), Q)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def fixture_for(url):
    q = parse_qs(urlparse(url).query)
    name = (q.get('name') or [''])[0]
    p = os.path.join(FIX, 'place-analyze-%s.json' % name)
    if os.path.exists(p):
        return json.load(open(p, encoding='utf-8'))
    cands = [f for f in os.listdir(FIX) if f.startswith('place-analyze-') and f.endswith('.json')]
    p = os.path.join(FIX, cands[0])
    j = json.load(open(p, encoding='utf-8'))
    j = dict(j)
    j['query'] = dict(j.get('query') or {}, name=name)
    return j


def stub_api(pg, state):
    """place-analyze 는 fixtures, reviews GET/POST 는 메모리 저장소로 대신한다."""
    def place(route):
        j = fixture_for(route.request.url)
        key = (parse_qs(urlparse(route.request.url).query).get('store_key') or ['seoul'])[0]
        rows = state.get(key, [])
        j = dict(j)
        j['kamf'] = {
            'storeKey': key,
            'reviewCount': len(rows),
            'rating': (round(sum(r['rating'] for r in rows) / len(rows), 1) if rows else None),
            'lastReviewAt': rows[0]['createdAt'] if rows else None,
            'source': 'kamf_reviews',
        }
        route.fulfill(status=200, content_type='application/json',
                      headers={'access-control-allow-origin': '*', 'cache-control': 'no-store'},
                      body=json.dumps(j, ensure_ascii=False))

    def reviews(route):
        req = route.request
        if req.method == 'POST':
            body = json.loads(req.post_data or '{}')
            key = body.get('store_key') or 'seoul'
            rows = state.setdefault(key, [])
            dup = [r for r in rows if r['content'] == body.get('content')]
            if dup:
                j = {'ok': True, 'duplicate': True, 'review': dup[0], 'count': len(rows),
                     'avgRating': round(sum(r['rating'] for r in rows) / len(rows), 1)}
                route.fulfill(status=200, content_type='application/json',
                              headers={'access-control-allow-origin': '*'},
                              body=json.dumps(j, ensure_ascii=False))
                return
            row = {
                'id': 'stub-%d' % (len(rows) + 1),
                'rating': int(body['rating']),
                'content': body['content'],
                'authorName': body.get('author_name') or '방문 손님',
                'createdAt': '2026-12-12T13:00:00.000Z',
            }
            rows.insert(0, row)
            j = {'ok': True, 'duplicate': False, 'review': row, 'count': len(rows),
                 'avgRating': round(sum(r['rating'] for r in rows) / len(rows), 1)}
            route.fulfill(status=201, content_type='application/json',
                          headers={'access-control-allow-origin': '*'},
                          body=json.dumps(j, ensure_ascii=False))
            return
        q = parse_qs(urlparse(req.url).query)
        key = (q.get('store_key') or ['seoul'])[0]
        rows = state.get(key, [])
        j = {'ok': True, 'storeKey': key, 'storeName': '서울식당', 'count': len(rows),
             'avgRating': (round(sum(r['rating'] for r in rows) / len(rows), 1) if rows else None),
             'reviews': rows[:20], 'limit': 20, 'source': 'kamf_reviews'}
        route.fulfill(status=200, content_type='application/json',
                      headers={'access-control-allow-origin': '*', 'cache-control': 'no-store'},
                      body=json.dumps(j, ensure_ascii=False))

    pg.route('**/v1/kamf/place-analyze*', place)
    pg.route('**/v1/kamf/reviews*', reviews)


def shot(pg, name, rep, el=None):
    try:
        if el is not None:
            el.screenshot(path=os.path.join(SHOTS, name))
        else:
            pg.screenshot(path=os.path.join(SHOTS, name))
        rep['shots'].append(name)
    except Exception as e:
        rep.setdefault('shot_errs', []).append(name + ': ' + str(e)[:120])


def view(b, w, h, lang, tag, do_save, rep):
    ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR', device_scale_factor=1)
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:260]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:260]))

    def on_resp(resp):
        if '/v1/kamf/reviews' in resp.url and resp.request.method == 'POST':
            try:
                rep.setdefault('posts', []).append({'status': resp.status, 'body': resp.json()})
            except Exception as e:
                rep.setdefault('posts', []).append({'status': resp.status, 'err': str(e)[:120]})

    pg.on('response', on_resp)
    state = rep['stub_state']
    if MODE == 'local':
        stub_api(pg, state)

    q = '' if lang == 'ko' else '?lang=' + lang
    pg.goto(BASE + '/' + q + STORE_HASH, wait_until='load')
    pg.wait_for_selector('.pl-rvw', timeout=60000)
    try:
        pg.wait_for_selector('.ik-ratings .ik-rate-h', timeout=90000)
    except Exception:
        pass
    pg.evaluate("() => { const el = document.querySelector('.pl-rvw'); if (el) el.scrollIntoView({block:'start'}); }")
    pg.wait_for_timeout(1200)
    data = {'errs': errs, 'before': pg.evaluate(CARD_JS)}

    if do_save:
        pg.click('[data-rvwstar="5"]')
        pg.wait_for_timeout(300)
        pg.fill('[data-rvwnote]', rep['note_text'])
        pg.wait_for_timeout(200)
        data['typed'] = pg.evaluate(CARD_JS)
        pg.click('[data-rvwdraft]')
        pg.wait_for_timeout(500)
        data['drafted'] = pg.evaluate(CARD_JS)
        if MODE == 'local' and w == 1440:
            # 초안을 만든 뒤 소감을 고치면, 저장되는 글이 고친 글과 같아야 한다
            pg.fill('[data-rvwnote]', rep['note_text2'])
            pg.wait_for_timeout(300)
            data['edited'] = pg.evaluate(CARD_JS)
        pg.click('[data-rvwsave]')
        try:
            pg.wait_for_selector('.pl-rvw-status.good', timeout=90000)
        except Exception as e:
            data['save_wait'] = str(e)[:120]
        pg.wait_for_timeout(3500)  # 목록 재조회 + 비교 카드 강제 재조회
        data['after'] = pg.evaluate(CARD_JS)
        data['post_rows'] = {k: v for k, v in state.items()}

    data['overflow'] = pg.evaluate(OVERFLOW_JS)
    pg.evaluate("() => { const el = document.querySelector('.pl-rvw'); if (el) el.scrollIntoView({block:'start'}); }")
    pg.wait_for_timeout(400)
    card = pg.query_selector('.pl-rvw')
    shot(pg, f'{PREFIX if w == 1440 else PREFIX + 1}-{MODE}-{w}-review-save-{lang}.png', rep)
    if card:
        shot(pg, f'{PREFIX if w == 1440 else PREFIX + 1}-{MODE}-{w}-review-save-{lang}-card.png', rep, card)
    rate = pg.query_selector('.ik-ratings')
    if rate:
        shot(pg, f'{PREFIX if w == 1440 else PREFIX + 1}-{MODE}-{w}-review-save-{lang}-rate.png', rep, rate)
    data['errs'] = errs[:10]
    ctx.close()
    rep['views'][tag] = data


def main():
    httpd = serve() if MODE == 'local' else None
    from playwright.sync_api import sync_playwright
    rep = {'mode': MODE, 'base': BASE, 'shots': [], 'views': {}, 'stub_state': {},
           'note_text': '숯불 고기가 부드럽고 루프탑 자리도 좋았어요. KAMF 자동 검증용 한 줄입니다.',
           'note_text2': '고치기: 김치찌개가 진하고 사장님이 친절했어요. KAMF 자동 검증용 둘째 줄입니다.'}
    with sync_playwright() as p:
        b = p.chromium.launch()
        view(b, 1440, 950, 'ko', 'ko-1440', MODE in ('local', 'live'), rep)
        view(b, 390, 844, 'ko', 'ko-390', MODE == 'local', rep)
        for lang in ('en', 'vi', 'ja', 'zh'):
            view(b, 1440, 950, lang, lang + '-1440', False, rep)
        b.close()
    if httpd:
        httpd.shutdown()
    out = os.path.join(ROOT, 'tools', 'review_save_%s.json' % MODE)
    json.dump(rep, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps(rep, ensure_ascii=False, indent=1)[:14000])
    print('saved', out)


if __name__ == '__main__':
    main()

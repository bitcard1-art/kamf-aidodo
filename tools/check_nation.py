#!/usr/bin/env python3
"""kamf.aidodo.kr 전국 시·군·구 · 검색 · 동행 칩 로컬 검증 (headless Chromium).

정적 서버를 직접 띄우고(외부 데몬 없음) 다음을 확인한다.
 - 기본 첫 화면: 익산(기존 동작) · 시·도/시·군·구 선택기 · 실증 카드 상단 고정 없음
 - 검색어 5종 이상이 각각 다른 실제 매장을 보여 주는지(서울식당 끼어들지 않는지)
 - 동행·분위기 칩 7종 + '직접 입력' 포커스
 - 콘솔 에러 0 · 1440/390 가로 넘침 0 · 스크린샷
사용:
  LD_LIBRARY_PATH=/workspace/.tmp-browser/root/usr/lib/x86_64-linux-gnu:/workspace/.tmp-browser/root/lib/x86_64-linux-gnu \
    python3 tools/check_nation.py [--only 1440|390]
"""
import functools, http.server, json, os, socketserver, sys, threading, time, urllib.request

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SHOTS = os.path.join(REPO, 'screenshots')
PORT = 8799
LIVE = os.environ.get('BASE_LIVE', '')
BASE = LIVE or ('http://127.0.0.1:%d' % PORT)

OVERFLOW_JS = r"""
() => {
  const vw = window.innerWidth;
  const offenders = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > vw + 1.5 || r.left < -1.5) {
      let clipped = false, p = el.parentElement;
      while (p) {
        const pc = getComputedStyle(p);
        if (/(auto|scroll|hidden)/.test(pc.overflowX)) { clipped = true; break; }
        p = p.parentElement;
      }
      if (clipped) continue;
      offenders.push({ tag: el.tagName.toLowerCase(), id: el.id || '', cls: (typeof el.className === 'string' ? el.className : '').slice(0, 60), left: Math.round(r.left), right: Math.round(r.right) });
    }
  }
  return { vw, docW: document.documentElement.scrollWidth, offenders: offenders.slice(0, 10) };
}
"""

STATE_JS = r"""
() => {
  const I = window.KAMF_IKSAN || {};
  const s = document.getElementById('ikSido'), g = document.getElementById('ikSigungu'), f = document.getElementById('ikNationFind');
  const grid = document.getElementById('dirGrid');
  return {
    region: I.region ? I.region() : null, count: I.count ? I.count() : -1, ready: I.ready ? I.ready() : false,
    sido: s ? s.value : null, sidoOpts: s ? s.options.length : 0,
    sigungu: g ? g.value : null, sigunguOpts: g ? g.options.length : 0,
    sigunguText: g && g.selectedIndex >= 0 ? g.options[g.selectedIndex].text : '',
    countText: (document.getElementById('ikCount') || {}).textContent || '',
    pilotGridHidden: grid ? grid.hidden : null,
    pilotCards: document.querySelectorAll('#dirGrid .df-card').length,
    cards: document.querySelectorAll('#ikGrid .ik-card').length,
    names: [...document.querySelectorAll('#ikGrid .ik-name-btn')].slice(0, 6).map(e => e.textContent),
    markers: document.querySelectorAll('.leaflet-marker-icon').length,
    aiNote: (() => { const n = document.getElementById('dfAiNote'); return n && !n.hidden ? n.innerText.replace(/\n+/g, ' | ').slice(0, 320) : ''; })(),
    url: location.search
  };
}
"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Quiet, directory=REPO)
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def shot(pg, name):
    os.makedirs(SHOTS, exist_ok=True)
    path = os.path.join(SHOTS, name)
    pg.screenshot(path=path, full_page=False)
    return os.path.relpath(path, REPO)


def search(pg, query, wait=1800):
    pg.evaluate("() => { const t=document.getElementById('dfFind'); if (t) t.scrollIntoView({block:'start'}); }")
    pg.fill('#dirSearch', query)
    pg.wait_for_timeout(wait)
    return pg.evaluate(STATE_JS)


def pick(pg, sido, code):
    pg.evaluate("""(name) => { const s=document.getElementById('ikSido'); s.value=name; s.dispatchEvent(new Event('change',{bubbles:true})); }""", sido)
    pg.wait_for_timeout(400)
    opts = pg.evaluate("() => { const g=document.getElementById('ikSigungu'); return g ? g.options.length : 0; }")
    pg.evaluate("""(code) => { const s=document.getElementById('ikSigungu'); if(!s) return; s.value=code; s.dispatchEvent(new Event('change',{bubbles:true})); }""", code)
    try:
        pg.wait_for_function("(c) => window.KAMF_IKSAN && window.KAMF_IKSAN.region() === c && window.KAMF_IKSAN.ready()", arg=code, timeout=120000)
    except Exception:
        pass
    pg.wait_for_timeout(1600)
    st = pg.evaluate(STATE_JS)
    st['sigungu_opts_after_sido'] = opts
    return st


def run(width, height, label, n0, regions, queries, chips, deep=None):
    from playwright.sync_api import sync_playwright
    rep = {'viewport': label, 'regions': [], 'searches': [], 'chips': [],
           'console_errors': [], 'page_errors': [], 'notes': [], 'shots': []}
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': width, 'height': height}, locale='ko-KR')
        pg = ctx.new_page()
        pg.on('console', lambda m: rep['console_errors'].append(m.text[:300]) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: rep['page_errors'].append(str(e)[:300]))
        t0 = time.time()
        pg.goto(BASE + '/' + ('?region=' + deep if deep else ''), wait_until='load')
        try:
            pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=90000)
        except Exception:
            rep['notes'].append('initial data load timeout')
        pg.wait_for_timeout(1500)
        rep['load_seconds'] = round(time.time() - t0, 1)
        rep['default'] = pg.evaluate(STATE_JS)
        rep['sido_list'] = pg.evaluate("() => { const s=document.getElementById('ikSido'); return s ? [...s.options].map(o=>o.text) : []; }")
        rep['overflow_default'] = pg.evaluate(OVERFLOW_JS)
        rep['shots'].append(shot(pg, '%d-%s-default.png' % (n0, label)))

        for sido, code, expect, name in regions:
            st = pick(pg, sido, code)
            st.update(expect=expect, ok=(st['count'] == expect), label=name)
            rep['regions'].append(st)
            rep['overflow_' + code] = pg.evaluate(OVERFLOW_JS)
            rep['shots'].append(shot(pg, '%d-%s-%s.png' % (n0 + 1 + len(rep['regions']), label, code)))

        # 검색은 서울 강남구에서 (지역 전환 후)
        if regions:
            st = pick(pg, '서울특별시', '11680')
            rep['search_region'] = st
        for q in queries:
            st = search(pg, q)
            st['query'] = q
            st['has_seoul'] = any('서울식당' in n for n in st['names'])
            rep['searches'].append(st)
            rep['shots'].append(shot(pg, '%d-%s-q-%s.png' % (n0 + 20 + len(rep['searches']), label, abs(hash(q)) % 10000)))
            rep['overflow_q_' + str(len(rep['searches']))] = pg.evaluate(OVERFLOW_JS)

        # 동행·분위기 칩
        pg.fill('#dirSearch', '')
        pg.wait_for_timeout(900)
        for key, text in chips:
            try:
                pg.evaluate("""(t) => {
                  const b=[...document.querySelectorAll('[data-dsit]')].filter(x=>x.textContent.trim().indexOf(t)>=0)[0];
                  if (b) b.click();
                }""", text)
                pg.wait_for_timeout(1500)
                st = pg.evaluate(STATE_JS)
                st.update(chip=text, query='')
                # 직접 입력 칩은 포커스 확인
                if text.startswith('직접'):
                    st['focus'] = pg.evaluate("() => document.activeElement && document.activeElement.id")
                    st['placeholder'] = pg.evaluate("() => (document.getElementById('dirSearch')||{}).placeholder")
                rep['chips'].append(st)
                rep['shots'].append(shot(pg, '%d-%s-chip-%d.png' % (n0 + 30 + len(rep['chips']), label, len(rep['chips']))))
            except Exception as e:
                rep['notes'].append('chip %s: %s' % (text, str(e)[:100]))

        rep['overflow_last'] = pg.evaluate(OVERFLOW_JS)
        rep['console_errors'] = rep['console_errors'][:10]
        rep['page_errors'] = rep['page_errors'][:10]
        ctx.close()
        b.close()
    return rep


def text_scan():
    """라이브로 내려가는 파일들에 '옌 스파' 류 문자열이 남았는지 직접 확인."""
    bad = ['옌 스파', '옌스파', 'Yen Spa', 'yenspa', 'DaySpa']
    targets = ['index.html', 'llms.txt', 'assets/app.js', 'assets/i18n.js', 'assets/iksan.js', 'sw.js', 'sitemap.xml']
    out = {}
    for t in targets:
        try:
            with urllib.request.urlopen(BASE + '/' + t, timeout=30) as r:
                body = r.read().decode('utf-8', 'replace')
        except Exception as e:
            out[t] = {'error': str(e)[:80]}
            continue
        out[t] = {w: body.count(w) for w in bad if body.count(w)}
    return out


def main():
    args = sys.argv[1:]
    only = args[args.index('--only') + 1] if '--only' in args else ''
    regions = [
        ('서울특별시', '11680', 66722, '강남구'),
        ('부산광역시', '26350', 17477, '해운대구'),
        ('경기도', '41463', 18498, '용인시 기흥구'),
        ('전북특별자치도', '52140', 13869, '익산시'),
        ('제주특별자치도', '50110', 42348, '제주시'),
        ('세종특별자치시', '36110', 15637, '세종특별자치시'),
    ]
    queries = ['카페', '치킨', '미용실', '약국', '서울식당', '파스타', '혼자 조용히 커피 마실 곳']
    chips = [('solo', '혼자'), ('couple', '둘이'), ('friends', '친구'), ('family', '가족'),
             ('group', '단체'), ('foreign', '외국인'), ('pet', '반려동물'), ('custom', '직접 입력')]
    httpd = None if LIVE else serve()
    out = {}
    try:
        out['text_scan'] = text_scan()
        if only != '390':
            out['1440'] = run(1440, 900, '1440', 100, regions, queries, chips)
            out['1440-deeplink'] = run(1440, 900, '1440deep', 150, [], [], [], deep='11680')
        if only != '1440':
            out['390'] = run(390, 844, '390', 200, regions[:3], queries[:4], chips[:4])
    finally:
        if httpd:
            httpd.shutdown()
    with open(os.path.join(REPO, 'tools', 'nation_check.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(json.dumps(out, ensure_ascii=False, indent=1)[:60000])


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""평점 비교 카드가 'AI 리뷰 쓰기' 바로 위에 있는지 — 1440/390 라이브 검증.

usage: python3 tools/check_rate_above_review.py [BASE_URL] [PREFIX]
필요: chromium_headless_shell 이 실행되는 환경(LD_LIBRARY_PATH에 Chrome 의존 라이브러리).
"""
import json, os, sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'https://kamf.aidodo.kr'
PREFIX = int(sys.argv[2]) if len(sys.argv) > 2 else 384
SHOTS = '/workspace/work/kamf-aidodo/screenshots'
URL = BASE + '/#store-seoul'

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

ORDER_JS = r"""
() => {
  const out = {};
  const host = document.querySelector('#plLiveRateHost');
  const rate = host ? host.closest('.pl-rate-card') : null;
  const rvw = document.querySelector('.pl-rvw');
  out.hasRateHost = !!host;
  out.hasRateCard = !!rate;
  out.hasReview = !!rvw;
  if (rate && rvw) {
    const rr = rate.getBoundingClientRect(), vr = rvw.getBoundingClientRect();
    out.rateTop = Math.round(rr.top + window.scrollY);
    out.reviewTop = Math.round(vr.top + window.scrollY);
    out.rateAboveReview = out.rateTop < out.reviewTop;
    const rsec = rate.closest('section.pl-sec') || rate;
    const vsec = rvw.closest('section.pl-sec') || rvw;
    out.immediatelyBefore = (rsec.nextElementSibling === vsec);
    out.reviewHeading = (rvw.querySelector('h3') || {}).textContent || '';
    out.rateHeight = Math.round(rr.height);
    out.gapPx = Math.round(vr.top - rr.bottom);
  }
  out.head = (document.querySelector('#plLiveRateHost h4') || {}).textContent || '';
  out.src = (document.querySelector('#plLiveRateHost .ik-rate-src') || {}).innerText || '';
  out.cells = [...document.querySelectorAll('#plLiveRateHost .ik-rate')].map(e => e.innerText.replace(/\s+/g, ' ').trim());
  out.sum = (document.querySelector('#plLiveRateHost .ik-rate-sum') || {}).innerText || '';
  out.links = [...document.querySelectorAll('#plLiveRateHost .ik-rate-links a')].map(a => a.textContent.trim() + ' ' + a.href);
  out.tab = (document.querySelector('.pl-tabs [aria-selected="true"], .pl-tabbar [aria-current="page"]') || {}).textContent || '';
  return out;
}
"""


def view(pg, w, errors, tag):
    info = pg.evaluate(ORDER_JS)
    for _ in range(40):
        loading = pg.evaluate("() => !!document.querySelector('#plLiveRateHost .ik-rate.is-load')")
        if info.get('cells') and not loading:
            break
        pg.wait_for_timeout(1000)
        info = pg.evaluate(ORDER_JS)
    info['overflow'] = pg.evaluate(OVERFLOW_JS)
    info['errors'] = errors[:10]
    path = os.path.join(SHOTS, tag)
    # 카드+리뷰 카드를 함께 담는다
    el = pg.query_selector('#plLiveRateHost')
    if el:
        target = max(0, int(info.get('rateTop', 0)) - 90)
        pg.evaluate("(y) => window.scrollTo({top: y, behavior: 'instant'})", target)
        for _ in range(10):
            pg.wait_for_timeout(200)
            if abs(pg.evaluate('window.scrollY') - target) <= 2:
                break
        info['scrollY'] = pg.evaluate('window.scrollY')
    pg.screenshot(path=path)
    info['shot'] = path
    # 카드 자체 확대 컷
    shot2 = path.replace('.png', '-card.png')
    if el:
        el.screenshot(path=shot2)
        info['shotCard'] = shot2
    return info


def main():
    rep = {'base': BASE, 'url': URL, 'views': {}}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h in ((1440, 950), (390, 844)):
            ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR', device_scale_factor=1)
            pg = ctx.new_page()
            errs = []
            pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:300]))
            pg.goto(URL, wait_until='domcontentloaded')
            pg.wait_for_timeout(1500)
            rep['views']['home-%d' % w] = view(pg, w, errs, '%d-live-%d-place-home-rate-above-review.png' % (PREFIX if w == 1440 else PREFIX + 1, w))
            # 정보 탭 회귀 확인(카드 유지·에러 없음)
            pg.goto(BASE + '/#store-seoul/info', wait_until='domcontentloaded')
            pg.wait_for_timeout(2500)
            rep['views']['info-%d' % w] = {
                'hasRateHost': pg.evaluate("() => !!document.getElementById('plLiveRateHost')"),
                'cells': pg.evaluate("() => [...document.querySelectorAll('#plLiveRateHost .ik-rate')].map(e => e.innerText.replace(/\\s+/g,' ').trim())"),
                'overflow': pg.evaluate(OVERFLOW_JS),
            }
            ctx.close()
        b.close()
    print(json.dumps(rep, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()

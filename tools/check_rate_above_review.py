#!/usr/bin/env python3
"""평점 비교 카드가 'AI 리뷰 쓰기' 바로 위에 있는지 — 1440/390, 라이브/로컬 검증.

usage: python3 tools/check_rate_above_review.py <BASE_URL> <SHOT_PREFIX> [shot_dir]
"""
import json, os, sys, time
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'https://kamf.aidodo.kr'
PREFIX = int(sys.argv[2]) if len(sys.argv) > 2 else 384
SHOTS = sys.argv[3] if len(sys.argv) > 3 else '/workspace/work/kamf-aidodo/screenshots'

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
    // same parent section chain check: rate section immediately precedes review section
    const rsec = rate.closest('section.pl-sec') || rate;
    const vsec = rvw.closest('section.pl-sec') || rvw;
    out.immediatelyBefore = (rsec.nextElementSibling === vsec) ? true : false;
    out.reviewText = (rvw.querySelector('h3') || {}).textContent || '';
  }
  const head = document.querySelector('#plLiveRateHost h4');
  out.head = head ? head.textContent : '';
  out.cells = [...document.querySelectorAll('#plLiveRateHost .ik-rate')].map(e => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 160));
  out.sum = (document.querySelector('#plLiveRateHost .ik-rate-sum') || {}).innerText || '';
  out.src = (document.querySelector('#plLiveRateHost .ik-rate-src') || {}).innerText || '';
  return out;
}
"""


def run(pg, w, tag, errors):
    info = pg.evaluate(ORDER_JS)
    of = pg.evaluate(OVERFLOW_JS)
    # wait for real values (up to 30s) if still loading
    for _ in range(30):
        if info.get('cells') and not pg.evaluate("() => !!document.querySelector('#plLiveRateHost .ik-rate.is-load')"):
            break
        pg.wait_for_timeout(1000)
        info = pg.evaluate(ORDER_JS)
    info['overflow'] = of
    info['errors'] = errors[:10]
    rate = pg.query_selector('#plLiveRateHost')
    if rate:
        rate.scroll_into_view_if_needed()
        pg.wait_for_timeout(300)
    path = os.path.join(SHOTS, '%d-%s.png' % (PREFIX if w == 1440 else PREFIX + 1, tag))
    pg.screenshot(path=path, full_page=False)
    info['shot'] = path
    return info


def main():
    rep = {'base': BASE, 'views': {}, 'shots': []}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h in ((1440, 1000), (390, 844)):
            ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR')
            pg = ctx.new_page()
            errs = []
            pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:300]))
            pg.goto(BASE + '/#place/seoul', wait_until='domcontentloaded')
            pg.wait_for_timeout(1200)
            rep['views']['place-home-%d' % w] = run(pg, w, 'live-%d-place-home-rate-above-review' % w, errs)
            # scroll full page screenshot for the ordering evidence
            full = os.path.join(SHOTS, '%d-live-%d-place-home-full.png' % (PREFIX + 2 if w == 1440 else PREFIX + 3, w))
            pg.screenshot(path=full, full_page=True)
            rep['shots'].append(full)
            ctx.close()
        b.close()
    print(json.dumps(rep, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""영문·현지어 검색 확인 — Berlin cafe / Istanbul / Sao Paulo / Zurich / Ipanema / Kreuzberg."""
import os
import sys

from playwright.sync_api import sync_playwright

OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..',
                                   'screenshots', 'intl37-2026-12-13'))
BASE = sys.argv[1] if len(sys.argv) > 1 else 'https://kamf.aidodo.kr/'
CASES = [('Berlin cafe', 'DE_BERLIN'), ('Istanbul', 'TR_ISTANBUL'), ('Sao Paulo', 'BR_SAOPAULO'),
         ('Zurich', 'CH_ZURICH'), ('Kreuzberg', 'DE_BERLIN'), ('Ipanema', 'BR_RIO'),
         ('Manila', 'PH_MANILA'), ('Mumbai cafe', 'IN_MUMBAI')]

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='en-US')
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE, wait_until='domcontentloaded')
    pg.wait_for_function('()=>window.KAMF_IKSAN && KAMF_IKSAN.ready() && KAMF_IKSAN.mapCenter()', timeout=120000)
    pg.wait_for_timeout(2000)
    for q, code in CASES:
        pg.fill('#dirSearch', q)
        pg.press('#dirSearch', 'Enter')
        ok = True
        try:
            pg.wait_for_function('c=>window.KAMF_IKSAN.region()===c', arg=code, timeout=45000)
        except Exception:  # noqa: BLE001
            ok = False
        pg.wait_for_timeout(2500)
        st = pg.evaluate("()=>({r:KAMF_IKSAN.region(),n:KAMF_IKSAN.count(),cards:document.querySelectorAll('#ikGrid .ik-card').length,ovf:document.documentElement.scrollWidth-document.documentElement.clientWidth})")
        print('%-14s -> %-14s want %-14s %s count=%s cards=%s ovf=%s' % (q, st['r'], code, 'OK' if ok and st['r'] == code else 'FAIL', st['n'], st['cards'], st['ovf']))
        pg.screenshot(path=os.path.join(OUT, 'en-%s.png' % q.replace(' ', '-').lower()))
    print('CONSOLE_ERRORS=%d' % len(errs))
    for e in errs[:10]:
        print('  ', e[:160])
    b.close()

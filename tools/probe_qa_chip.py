import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get('BASE', 'http://127.0.0.1:8788').rstrip('/') + '/'
with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    pg = b.new_page(viewport={'width': 1440, 'height': 900})
    pg.on('pageerror', lambda e: print('PAGEERROR', e))
    pg.goto(BASE, wait_until='domcontentloaded')
    pg.wait_for_function("()=>window.KAMF_IKSAN&&KAMF_IKSAN.ready()", timeout=90000)
    pg.wait_for_timeout(1200)
    # 1) 카페 칩 (익산)
    pg.click('[data-dchip="비알코올"]')
    pg.wait_for_timeout(2600)
    print('chip', pg.evaluate("()=>[KAMF_IKSAN.stats(), (document.getElementById('ikCount')||{}).textContent, (document.getElementById('dfAiNote')||{}).textContent.slice(0,260)]"))
    pg.click('[data-dchip="비알코올"]')
    pg.wait_for_timeout(1200)
    # 2) name-only toggle
    pg.fill('#dirSearch', '강남구 카페')
    pg.press('#dirSearch', 'Enter')
    pg.wait_for_function("()=>KAMF_IKSAN.region()==='11680'", timeout=90000)
    pg.wait_for_timeout(2600)
    print('before', pg.evaluate("()=>[KAMF_IKSAN.stats(), (document.getElementById('ikNote')||{}).textContent]"))
    pg.click('[data-iknameonly]')
    pg.wait_for_timeout(2000)
    print('after', pg.evaluate("()=>[KAMF_IKSAN.stats(), (document.getElementById('ikNote')||{}).textContent.slice(0,200)]"))
    print('top', pg.evaluate("()=>[...document.querySelectorAll('#ikGrid .ik-card .ik-name')].slice(0,10).map(n=>n.textContent)"))
    # 3) ?q= deep link
    pg.goto(BASE + '?q=' + '%EA%B0%95%EB%82%A8%EA%B5%AC%20%EC%B9%B4%ED%8E%98', wait_until='domcontentloaded')
    pg.wait_for_function("()=>window.KAMF_IKSAN&&KAMF_IKSAN.ready()", timeout=90000)
    pg.wait_for_timeout(3000)
    print('qparam', pg.evaluate("()=>[document.getElementById('dirSearch').value, KAMF_IKSAN.region(), KAMF_IKSAN.stats()]"))
    b.close()

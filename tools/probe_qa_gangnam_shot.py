import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get('BASE', 'http://127.0.0.1:8788').rstrip('/') + '/'
SHOTS = os.path.join(os.path.dirname(__file__), '..', 'screenshots', 'qa-t12-t15')
os.makedirs(SHOTS, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    for w, h, tag in [(1440, 900, 'd1440'), (390, 844, 'm390')]:
        pg = b.new_page(viewport={'width': w, 'height': h})
        pg.on('pageerror', lambda e: print('PAGEERROR', tag, e))
        pg.goto(BASE, wait_until='domcontentloaded')
        pg.wait_for_function("()=>window.KAMF_IKSAN&&KAMF_IKSAN.ready()", timeout=90000)
        pg.wait_for_timeout(1500)
        pg.fill('#dirSearch', '강남구 카페')
        pg.press('#dirSearch', 'Enter')
        pg.wait_for_function("()=>KAMF_IKSAN.region()==='11680'", timeout=90000)
        pg.wait_for_timeout(4500)
        pg.evaluate("()=>document.getElementById('ikResultsTitle').scrollIntoView({block:'start'})")
        pg.wait_for_timeout(600)
        pg.screenshot(path=os.path.join(SHOTS, tag + '-local-gangnam-cafe.png'))
        print(tag, pg.evaluate("()=>[KAMF_IKSAN.stats(), document.querySelectorAll('#ikGrid .ik-card').length, document.documentElement.scrollWidth-document.documentElement.clientWidth]"))
        pg.close()
    b.close()

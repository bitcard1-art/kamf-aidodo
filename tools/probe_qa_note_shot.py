import os
from playwright.sync_api import sync_playwright
SHOTS = os.path.join(os.path.dirname(__file__), '..', 'screenshots', 'qa-t12-t15')
with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    for w, h, tag in [(1440, 900, 'd1440'), (390, 844, 'm390')]:
        pg = b.new_page(viewport={'width': w, 'height': h})
        pg.goto('https://kamf.aidodo.kr/', wait_until='domcontentloaded')
        pg.wait_for_function("()=>window.KAMF_IKSAN&&KAMF_IKSAN.ready()", timeout=90000)
        pg.wait_for_timeout(1500)
        pg.fill('#dirSearch', '강남구 카페'); pg.press('#dirSearch', 'Enter')
        pg.wait_for_function("()=>KAMF_IKSAN.region()==='11680'", timeout=90000)
        pg.wait_for_timeout(4500)
        pg.evaluate("()=>document.getElementById('ikNote').scrollIntoView({block:'center'})")
        pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(SHOTS, tag + '-05-nameonly-note.png'))
        pg.close()
    b.close()
print('ok')

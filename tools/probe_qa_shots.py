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
        pg.wait_for_timeout(2000)
        pg.screenshot(path=os.path.join(SHOTS, tag + '-local-top.png'))
        # 예시 칩 클릭
        pg.click('[data-dexample="나트랑 스파"]')
        pg.wait_for_function("()=>KAMF_IKSAN.region()==='NT'", timeout=90000)
        pg.wait_for_timeout(3000)
        print(tag, 'example chip', pg.evaluate("()=>[document.getElementById('dirSearch').value, KAMF_IKSAN.region(), KAMF_IKSAN.stats()]"))
        pg.screenshot(path=os.path.join(SHOTS, tag + '-local-nhatrang-spa.png'))
        # 로그인 버튼 → 안내 모달
        pg.click('#ownerLoginBtn')
        pg.wait_for_timeout(700)
        print(tag, 'login modal', pg.evaluate("()=>({open:document.getElementById('loginModal').classList.contains('open'), title:(document.getElementById('loginTitle')||{}).textContent, href:(document.querySelector('#loginBody a.btn')||{}).href})"))
        pg.screenshot(path=os.path.join(SHOTS, tag + '-local-login.png'))
        pg.close()
    b.close()

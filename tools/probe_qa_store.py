import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get('BASE', 'http://127.0.0.1:8788').rstrip('/') + '/'
with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    pg = b.new_page(viewport={'width': 1440, 'height': 900})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + '#store-seoul', wait_until='domcontentloaded')
    pg.wait_for_timeout(4000)
    print('store', pg.evaluate("()=>({title:document.title, h:document.querySelector('#place h1, .pl-h1')?document.querySelector('#place h1, .pl-h1').textContent:'', overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth, dirHidden:document.getElementById('dirFront').hidden})"))
    pg.goto(BASE + '?mode=owner', wait_until='domcontentloaded')
    pg.wait_for_timeout(4000)
    print('owner gate', pg.evaluate("()=>({ownerHidden:document.getElementById('ownerApp').hidden, modal:document.getElementById('loginModal').classList.contains('open')})"))
    print('errors', errs)
    b.close()

import os, json
from playwright.sync_api import sync_playwright
BASE = 'https://kamf.aidodo.kr/'
SHOTS = os.path.join(os.path.dirname(__file__), '..', 'screenshots', 'qa-t12-t15')
os.makedirs(SHOTS, exist_ok=True)
out = {}
with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    pg = b.new_page(viewport={'width': 1440, 'height': 900})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)
    pg.goto(BASE, wait_until='domcontentloaded')
    pg.wait_for_function("()=>window.KAMF_IKSAN&&KAMF_IKSAN.ready()", timeout=90000)
    pg.wait_for_timeout(2500)
    out['header'] = pg.evaluate("""()=>({
      widgetDisplay: getComputedStyle(document.getElementById('aidodoAccount')).display,
      widgetState: document.getElementById('aidodoAccount').getAttribute('data-kamf-login'),
      loginBtns: [...document.querySelectorAll('.pl-hdr a.aw-btn, .pl-hdr .pl-login')].map(e=>({t:e.textContent.trim().slice(0,30), vis:e.offsetParent!==null})),
      footLegal: document.querySelector('.foot-legal').innerText,
      examples: [...document.querySelectorAll('[data-dexample]')].map(b=>b.textContent)
    })""")
    pg.screenshot(path=os.path.join(SHOTS, 'live-1440-01-header.png'), clip={'x': 0, 'y': 0, 'width': 1440, 'height': 120})

    # 강남구로 이동한 뒤 상호 '카페114' 직접 조회(지역은 그대로 11680)
    pg.fill('#dirSearch', '강남구 카페'); pg.press('#dirSearch', 'Enter')
    pg.wait_for_function("()=>KAMF_IKSAN.region()==='11680'", timeout=90000)
    pg.wait_for_timeout(3500)
    pg.fill('#dirSearch', '카페114'); pg.press('#dirSearch', 'Enter')
    pg.wait_for_timeout(2500)
    out['cafe114'] = pg.evaluate("()=>({stats:KAMF_IKSAN.stats(), top:[...document.querySelectorAll('#ikGrid .ik-card .ik-name')].slice(0,5).map(x=>x.textContent), count:(document.getElementById('ikCount')||{}).textContent})")

    # name-only 펼치기
    pg.fill('#dirSearch', '강남구 카페'); pg.press('#dirSearch', 'Enter')
    pg.wait_for_timeout(4000)
    out['before'] = pg.evaluate("()=>({stats:KAMF_IKSAN.stats(), note:(document.getElementById('ikNote')||{}).innerText})")
    pg.evaluate("()=>{document.getElementById('ikResultsTitle').scrollIntoView({block:'start'});}")
    pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(SHOTS, 'live-1440-02-gangnam-cafe.png'))
    pg.click('[data-iknameonly]')
    pg.wait_for_timeout(1500)
    out['after'] = pg.evaluate("()=>({stats:KAMF_IKSAN.stats(), note:(document.getElementById('ikNote')||{}).innerText})")
    # ?q= 딥링크
    pg.goto(BASE + '?q=%EB%82%98%ED%8A%B8%EB%9E%91%20%EC%8A%A4%ED%8C%8C', wait_until='domcontentloaded')
    pg.wait_for_function("()=>window.KAMF_IKSAN&&KAMF_IKSAN.ready()", timeout=90000)
    pg.wait_for_timeout(4000)
    out['qparam'] = pg.evaluate("()=>({input:document.getElementById('dirSearch').value, region:KAMF_IKSAN.region(), stats:KAMF_IKSAN.stats()})")
    out['errors'] = errs
    b.close()

print(json.dumps(out, ensure_ascii=False, indent=1))
json.dump(out, open(os.path.join(os.path.dirname(__file__), 'qa_live_detail.json'), 'w'), ensure_ascii=False, indent=1)

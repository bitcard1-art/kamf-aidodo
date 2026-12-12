import json, os
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8765')
SHOTS = '/workspace/work/kamf-aidodo/screenshots'
n0 = int(os.environ.get('PREFIX', '200'))
rep = {'console_errors': [], 'page_errors': [], 'notes': []}

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
    pg = ctx.new_page()
    pg.on('console', lambda m: rep['console_errors'].append(m.text[:300]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: rep['page_errors'].append(str(e)[:300]))

    # 1) 사장님 모드
    pg.goto(BASE + '/?mode=owner#owner', wait_until='load')
    pg.wait_for_timeout(2500)
    rep['owner_hash_view'] = pg.evaluate("() => ({ hash: location.hash, ownerVisible: !document.getElementById('view-owner')?.hidden, why: (document.querySelector('.ow-why-h')||{}).textContent||'', sub: (document.querySelector('.ow-why-d')||{}).textContent?.slice(0,60)||'', radius: [...document.querySelectorAll('.ow-radius > div')].map(d=>d.innerText.replace(/\\n/g,' ')), bars: [...document.querySelectorAll('.ow-bar')].map(d=>d.innerText.replace(/\\n/g,' ')) })")
    pg.screenshot(path=os.path.join(SHOTS, f'{n0}-desktop-owner-why.png'))

    # 사장님 모드 스위처에 옌 스파 없는지
    rep['switcher'] = pg.evaluate("() => [...document.querySelectorAll('.app-switch .shop-pill')].map(b=>b.innerText.replace(/\\n/g,' '))")
    rep['yenspa_visible'] = pg.evaluate("() => { const e=document.querySelector('.shop-pill[data-shop=\"yenspa\"]'); return !!e && e.offsetParent !== null; }")

    # 2) 리뷰 화면
    pg.goto(BASE + '/?mode=owner#reviews', wait_until='load')
    pg.wait_for_timeout(1800)
    rep['reviews'] = pg.evaluate("() => { const t=document.querySelector('#ownerReviews'); return t ? t.innerText.replace(/\\n/g,' | ').slice(0,900) : '(no host)'; }")
    pg.screenshot(path=os.path.join(SHOTS, f'{n0+1}-desktop-owner-reviews.png'))

    # 3) 쇼케이스 프롬프트: 손님 플레이스에서 리뷰 초안
    pg.goto(BASE + '/#store-seoul/home', wait_until='load')
    pg.wait_for_timeout(1600)
    ok = pg.evaluate("""() => {
      const star = document.querySelector('[data-rvwstar="5"]');
      const ta = document.querySelector('[data-rvwnote]');
      if (!star || !ta) return 'no review card';
      star.click();
      const t2 = document.querySelector('[data-rvwnote]');
      t2.value = '고기 맛있고 루프탑 좋았어요, 브레이크타임만 헷갈림';
      t2.dispatchEvent(new Event('input', {bubbles:true}));
      document.querySelector('[data-rvwdraft]').click();
      return document.querySelector('#scPrompt') ? 'prompt shown' : 'no prompt';
    }""")
    rep['showcase'] = ok
    pg.wait_for_timeout(400)
    rep['showcase_text'] = pg.evaluate("() => { const s=document.querySelector('#scPrompt'); return s ? { q: s.querySelector('.sc-prompt-q').textContent, href: (s.querySelector('[data-scmove]')||{}).href, btns:[...s.querySelectorAll('.pl-btn')].map(b=>b.textContent.trim()) } : null; }")
    pg.screenshot(path=os.path.join(SHOTS, f'{n0+2}-desktop-showcase-prompt.png'))

    # 4) 언어 전환 확인 (en)
    pg.goto(BASE + '/?lang=en#directory', wait_until='load')
    pg.wait_for_timeout(2200)
    rep['en'] = pg.evaluate("""() => ({
      situ: (document.querySelector('.ik-situ-above-map .df-situ-k')||{}).textContent,
      total: (document.querySelector('.ik-total')||{}).textContent,
      count: (document.querySelector('#ikCount')||{}).textContent,
      firstCard: (document.querySelector('#ikGrid .ik-card')||{}).innerText?.replace(/\\n/g,' | ').slice(0,220),
      ownerCard: (document.querySelector('.df-owner-h')||{}).textContent,
      consentLink: (document.querySelector('.consent-link-t')||{}).textContent
    })""")
    pg.screenshot(path=os.path.join(SHOTS, f'{n0+3}-desktop-en-directory.png'))

    # 5) vi
    pg.goto(BASE + '/?lang=vi#directory', wait_until='load')
    pg.wait_for_timeout(2000)
    rep['vi'] = pg.evaluate("() => ({ situ: (document.querySelector('.ik-situ-above-map .df-situ-k')||{}).textContent, total: (document.querySelector('.ik-total')||{}).textContent, ownerCard: (document.querySelector('.df-owner-h')||{}).textContent })")

    b.close()
print(json.dumps(rep, ensure_ascii=False, indent=1))

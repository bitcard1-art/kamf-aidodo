#!/usr/bin/env python3
import json, os, urllib.request, urllib.parse
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8799')

def api(q, area='나트랑', offset=0, limit=20):
    u = 'https://api.aidodo.kr/v1/kamf/places-search?' + urllib.parse.urlencode({'area':area,'query':q,'limit':limit,'offset':offset,'lang':'ko'})
    return json.load(urllib.request.urlopen(u))

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    ctx = b.new_context(viewport={'width':390,'height':844}, locale='ko-KR', device_scale_factor=2)
    pg = ctx.new_page(); msgs = []
    pg.on('console', lambda m: msgs.append(m.type+': '+m.text[:160]) if m.type=='error' else None)
    pg.on('pageerror', lambda e: msgs.append('pageerror: '+str(e)))
    def handle(r):
        qs = urllib.parse.parse_qs(urllib.parse.urlparse(r.request.url).query)
        d = api(qs.get('query',[''])[0], area=(qs.get('area',['나트랑'])[0]), offset=int(qs.get('offset',['0'])[0]), limit=int(qs.get('limit',['20'])[0]))
        r.fulfill(status=200, content_type='application/json', body=json.dumps(d, ensure_ascii=False))
    pg.route('**/v1/kamf/places-search**', handle)
    pg.goto(BASE + '/?region=NT', wait_until='domcontentloaded')
    pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=60000)
    pg.wait_for_timeout(2200)
    print('dropdown visible closed:', pg.evaluate("()=>['ikSido','ikSigungu','ikNationFind','ikCat','ikDong'].map(id=>{const e=document.getElementById(id); return [id, !!e && e.checkVisibility({checkVisibilityCSS:true})];})"))
    # chip-only search
    pg.click('[data-dchip="음식"]')
    pg.wait_for_timeout(1200)
    print('CHIP:', json.dumps(pg.evaluate("""()=>({y:Math.round(scrollY), ai:document.querySelector('#dfAiNote').innerText.replace(/\\n+/g,' '), count:document.getElementById('ikCount').innerText, cards:document.querySelectorAll('#ikGrid .ik-card').length, gpHidden:document.getElementById('ikGp').hidden, headHidden:document.querySelector('.ik-results-head').hidden})"""), ensure_ascii=False))
    # toggling the same chip off
    pg.click('[data-dchip="음식"]'); pg.wait_for_timeout(600)
    print('CHIP OFF:', pg.evaluate("()=>({aiHidden:document.querySelector('#dfAiNote').hidden, head:document.getElementById('ikCount').innerText})"))
    # text search 카페
    pg.fill('#dirSearch', '카페'); pg.wait_for_timeout(220); pg.click('[data-daifind]')
    pg.wait_for_timeout(4200)
    print('CAFE:', json.dumps(pg.evaluate("""()=>({y:Math.round(scrollY), ai:document.querySelector('#dfAiNote').innerText.replace(/\\n+/g,' '),
      headHidden:document.querySelector('.ik-results-head').hidden, count:document.getElementById('ikCount').innerText,
      localCards:document.querySelectorAll('#ikGrid .ik-card').length, gpCount:document.getElementById('ikGpCount').innerText, gpCards:document.querySelectorAll('#ikGpGrid .ik-card').length,
      kw:['통합 DB','통합DB','외부 AI','사장님 AI 연동','도도 오피스','무료로 시작하기','실시간 조회','통합 DB에'].filter(k=>document.body.innerText.includes(k)),
      overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth})"""), ensure_ascii=False))
    pg.screenshot(path='/workspace/downloads/kamf-cafe-390-local.png')
    # open region fold
    pg.evaluate("()=>scrollTo(0,0)")
    pg.wait_for_timeout(300)
    pg.click('#dfRegionFold summary')
    pg.wait_for_timeout(400)
    print('FOLD OPEN:', pg.evaluate("()=>['ikSido','ikSigungu','ikNationFind','ikCat','ikDong'].map(id=>{const e=document.getElementById(id); return [id, !!e && e.checkVisibility({checkVisibilityCSS:true})];})"))
    pg.screenshot(path='/workspace/downloads/kamf-fold-open-390-local.png')
    print('ERR', msgs)
    ctx.close(); b.close()

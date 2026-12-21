#!/usr/bin/env python3
import json, os, urllib.request, urllib.parse
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8799')
OUT = os.environ.get('OUT', '/workspace/downloads')
PREFIX = os.environ.get('PREFIX', 'local')

FIX_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures', 'antoi.json')
def api(q, area='나트랑'):
    if q == '안토이' and os.path.exists(FIX_PATH):
        return json.load(open(FIX_PATH, encoding='utf-8'))
    u = 'https://api.aidodo.kr/v1/kamf/places-search?' + urllib.parse.urlencode({'area':area,'query':q,'limit':20,'offset':0,'lang':'ko'})
    return json.load(urllib.request.urlopen(u))

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    for w,h,tag in [(390,844,'390'),(1440,900,'1440')]:
        ctx = b.new_context(viewport={'width':w,'height':h}, locale='ko-KR', device_scale_factor=2 if w==390 else 1)
        pg = ctx.new_page(); msgs = []
        pg.on('console', lambda m: msgs.append(m.type+': '+m.text[:160]) if m.type=='error' else None)
        pg.on('pageerror', lambda e: msgs.append('pageerror: '+str(e)))
        if os.environ.get('STUB', '1') == '1':
            pg.route('**/v1/kamf/places-search**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(api(urllib.parse.parse_qs(urllib.parse.urlparse(r.request.url).query).get('query',[''])[0]), ensure_ascii=False)))
        pg.goto(BASE + '/?region=NT', wait_until='domcontentloaded')
        pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=60000)
        pg.wait_for_timeout(2600)
        pg.screenshot(path=f'{OUT}/kamf-google-style-{tag}-{PREFIX}.png')
        info = pg.evaluate("""()=>{
          const r=id=>{const e=document.getElementById(id); if(!e)return null; const b=e.getBoundingClientRect(); return {top:Math.round(b.top+scrollY),h:Math.round(b.height),w:Math.round(b.width)};};
          return {y:Math.round(scrollY), h:document.documentElement.scrollHeight, map:r('dfMap'), mapTop:r('dfMapTop'), title:r('ikResultsTitle'),
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            undefinedText: document.getElementById('dirFront').textContent.includes('undefined')};
        }""")
        print('FIRST', tag, json.dumps(info, ensure_ascii=False))
        pg.fill('#dirSearch', '안토이'); pg.wait_for_timeout(220); pg.click('[data-daifind]')
        pg.wait_for_timeout(250)
        pg.screenshot(path=f'{OUT}/kamf-antoi-loading-{tag}-{PREFIX}.png')
        print('PENDING', tag, json.dumps(pg.evaluate("()=>({y:Math.round(scrollY), skel:document.querySelectorAll('#ikGpGrid .ik-skel').length})")))
        pg.wait_for_timeout(3200)
        pg.screenshot(path=f'{OUT}/kamf-antoi-{tag}-{PREFIX}.png')
        print('DONE', tag, json.dumps(pg.evaluate("""()=>({y:Math.round(scrollY), ai:document.querySelector('#dfAiNote').innerText.replace(/\\n+/g,' '),
          cnt:document.getElementById('ikGpCount').innerText, cards:document.querySelectorAll('#ikGpGrid .ik-card').length,
          kw:['통합 DB','통합DB','외부 AI','사장님 AI 연동','도도 오피스','무료로 시작하기','실시간 조회','소상공인','찾지 못했습니다','0곳'].filter(k=>document.body.innerText.includes(k)),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          undefinedText: document.getElementById('dirFront').textContent.includes('undefined')})"""), ensure_ascii=False))
        print('ERR', tag, msgs)
        ctx.close()
    b.close()

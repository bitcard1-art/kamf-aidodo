#!/usr/bin/env python3
import json, os, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8799')
OUT = os.environ.get('OUT', '/workspace/downloads')

def audit(pg):
    return pg.evaluate("""()=>{
      const vis = el => { if(!el) return false; const cs=getComputedStyle(el); if(cs.display==='none'||cs.visibility==='hidden') return false; let q=el; while(q){ if(q.hidden) return false; q=q.parentElement;} return true; };
      const txt = document.body.innerText;
      const kw = ['통합 DB','통합DB','외부 AI','사장님 AI 연동','도도 오피스','무료로 시작하기','소상공인','실시간 조회','찾지 못했습니다. 다른','0곳','통합 검색 결과','AIDODO'];
      const has = {}; for (const k of kw) has[k] = txt.includes(k);
      const boxes = {};
      for (const id of ['dfMap','dfMapWrap','dirSearch','dfMapTop','dfAiNote','dirSearch','dfRegionBar','dfRegionFold','ikResultsTitle','ikCount','ikNote','ikGp','ikGpGrid','ikGrid','dirEmpty','dfTrendWrap','df-quickchips']) {
        const e = document.getElementById(id) || document.querySelector('.'+id);
        if(!e){ boxes[id]=null; continue; }
        const r = e.getBoundingClientRect();
        boxes[id] = {top: Math.round(r.top + window.scrollY), h: Math.round(r.height), w: Math.round(r.width), hidden: e.hidden, vis: vis(e)};
      }
      const selVis = ['ikSido','ikSigungu','ikNationFind','ikCat','ikDong'].map(id=>{const e=document.getElementById(id); return [id, !!e && vis(e)];});
      return {scrollY: Math.round(window.scrollY), scrollH: document.documentElement.scrollHeight, innerW: window.innerWidth,
        scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
        has, boxes, selVis,
        aiNote: (document.querySelector('#dfAiNote')||{}).innerText||'',
        ikCountTxt: (document.getElementById('ikCount')||{}).innerText||'',
        ikGpCountTxt: (document.getElementById('ikGpCount')||{}).innerText||'',
        ikGpNote: (document.getElementById('ikGpNote')||{}).innerText||'',
        cards: Array.from(document.querySelectorAll('#ikGpGrid .ik-card')).map(c=>c.innerText.replace(/\\s+/g,' ').slice(0,180)),
        gpBoxHidden: (document.getElementById('ikGp')||{}).hidden
      };
    }""")

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    for w,h,tag in [(390,844,'390'),(1440,900,'1440')]:
        ctx = b.new_context(viewport={"width":w,"height":h}, locale="ko-KR", device_scale_factor=2 if w==390 else 1)
        pg = ctx.new_page()
        errs = []
        pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type=='error' else None)
        pg.on('pageerror', lambda e: errs.append('pageerror: '+str(e)))
        pg.goto(BASE + '/?region=NT', wait_until='domcontentloaded')
        pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=60000)
        pg.wait_for_timeout(2500)
        a0 = audit(pg)
        pg.screenshot(path=f'{OUT}/kamf-mapfirst-first-{tag}-local.png')
        print('FIRST', tag, json.dumps({k:a0[k] for k in ('scrollY','scrollH','scrollW','clientW','selVis','has')}, ensure_ascii=False))
        print('  boxes', json.dumps(a0['boxes'], ensure_ascii=False))
        pg.fill('#dirSearch', '안토이')
        pg.wait_for_timeout(300)
        pg.click('[data-daifind]')
        pg.wait_for_timeout(1000)
        y1 = pg.evaluate("()=>Math.round(window.scrollY)")
        pg.wait_for_timeout(5500)
        a1 = audit(pg)
        pg.screenshot(path=f'{OUT}/kamf-mapfirst-antoi-{tag}-local.png')
        print('SEARCH', tag, json.dumps({k:a1[k] for k in ('scrollY','scrollH','scrollW','clientW','has','aiNote','ikCountTxt','ikGpCountTxt','ikGpNote','cards','gpBoxHidden')}, ensure_ascii=False, indent=1))
        print('  y after click 1s:', y1, ' boxes:', json.dumps(a1['boxes'], ensure_ascii=False))
        print('ERR', tag, json.dumps(errs, ensure_ascii=False))
        ctx.close()
    b.close()

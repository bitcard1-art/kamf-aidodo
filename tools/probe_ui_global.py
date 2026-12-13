#!/usr/bin/env python3
"""로컬 확인 — 상단 문구·예시 칩·DB 카드·해외 도시 전환·5개 언어.

sh tools/run_local.sh tools/probe_ui_global.py
"""
import json
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8788')


def read_front(pg):
    return pg.evaluate("""()=>({
      kicker: [...document.querySelectorAll('.pl-kicker span')].map(s=>s.textContent.trim()),
      h1: (document.querySelector('.pl-h1')||{}).textContent||'',
      tag: (document.querySelector('.pl-tag')||{}).textContent||'',
      hint: (document.querySelector('#dfSearchHint')||{}).textContent||'',
      chips: [...document.querySelectorAll('.df-ex')].map(b=>b.textContent),
      dbcards: [...document.querySelectorAll('#dfDb .df-stat')].map(a=>({
        n:(a.querySelector('.df-stat-n')||{}).textContent||'',
        t:(a.querySelector('.df-stat-t')||{}).textContent||''})),
      dbsum: (document.querySelector('.ik-dbsum')||{}).textContent||'',
      overflow: document.documentElement.scrollWidth-document.documentElement.clientWidth,
      title: document.title
    })""")


def main():
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        for w, h, tag in ((1440, 900, 'desktop'), (390, 844, 'mobile')):
            ctx = b.new_context(viewport={"width": w, "height": h}, locale="ko-KR")
            pg = ctx.new_page()
            pg.on("console", lambda m: errs.append("%s console:%s:%s" % (tag, m.type, m.text)) if m.type == "error" else None)
            pg.on("pageerror", lambda e: errs.append("%s pageerror:%s" % (tag, e)))
            pg.goto(BASE + "/", wait_until="domcontentloaded")
            pg.wait_for_function("() => window.KAMF_IKSAN && KAMF_IKSAN.ready()", timeout=60000)
            pg.wait_for_timeout(1500)
            print(tag, json.dumps(read_front(pg), ensure_ascii=False))
            # 언어 전환 5종 — 상단 문구가 그 언어로 나오는지
            for lang in ('en', 'vi', 'ja', 'zh'):
                pg.evaluate("l=>{const s=document.getElementById('plLangSel');s.value=l;"
                            "s.dispatchEvent(new Event('change',{bubbles:true}));}", lang)
                pg.wait_for_timeout(700)
                f = pg.evaluate("()=>({k:[...document.querySelectorAll('.pl-kicker span')].map(s=>s.textContent.trim())[2],"
                                "h1:(document.querySelector('.pl-h1')||{}).textContent||'',"
                                "tag:((document.querySelector('.pl-tag')||{}).textContent||'').slice(0,80),"
                                "ov:document.documentElement.scrollWidth-document.documentElement.clientWidth})")
                print(' ', lang, json.dumps(f, ensure_ascii=False))
            pg.evaluate("()=>{const s=document.getElementById('plLangSel');s.value='ko';"
                        "s.dispatchEvent(new Event('change',{bubbles:true}));}")
            pg.wait_for_timeout(300)
            ctx.close()
        b.close()
    print("ERRORS", len([e for e in errs if 'api.aidodo.kr' not in e]))
    for e in errs[:8]:
        print("  ", e[:160])


if __name__ == '__main__':
    main()

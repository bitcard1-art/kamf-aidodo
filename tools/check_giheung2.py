#!/usr/bin/env python3
"""kamf-aidodo 지역 전환 보조 검증 — 5개국어 라벨 · AI 문장 검색 · 핀 팝업 · 익산 검색."""
import json, os, sys, threading, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SHOTS = os.path.join(ROOT, 'screenshots')
PORT = int(os.environ.get('PORT', '8772'))
PREFIX = int(sys.argv[1]) if len(sys.argv) > 1 else 287


def serve():
    os.chdir(ROOT)

    class Q(SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    httpd = ThreadingHTTPServer(('127.0.0.1', PORT), Q)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main():
    httpd = serve()
    from playwright.sync_api import sync_playwright
    rep = {'shots': []}
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
        pg = ctx.new_page()
        errs = []
        pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:300]))
        pg.goto(f'http://127.0.0.1:{PORT}/', wait_until='load')
        pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=60000)
        pg.wait_for_timeout(2000)

        def shot(name):
            pg.screenshot(path=os.path.join(SHOTS, name))
            rep['shots'].append(name)

        def region_ui():
            return pg.evaluate("""() => ({
              buttons: [...document.querySelectorAll('[data-ikregion]')].map(b => b.innerText.replace(/\\n/g,' ') + ':' + b.getAttribute('aria-pressed')),
              section: (document.getElementById('ikResultsTitle')||{}).textContent||'',
              total: (document.querySelector('.ik-total')||{}).textContent||'',
              count: (document.getElementById('ikCount')||{}).textContent||''
            })""")

        # 익산 검색 (기존 기능 회귀 확인)
        pg.fill('#dirSearch', '미용실')
        pg.wait_for_timeout(1000)
        rep['iksan_search'] = pg.evaluate("() => ({ count: (document.getElementById('ikCount')||{}).textContent, cards: document.querySelectorAll('#ikGrid .ik-card').length })")
        pg.fill('#dirSearch', '')
        pg.wait_for_timeout(500)

        # 언어별 라벨
        for lang in ('en', 'ja', 'zh', 'vi'):
            pg.goto(f'http://127.0.0.1:{PORT}/?lang={lang}', wait_until='load')
            pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=60000)
            pg.wait_for_timeout(1500)
            ui = region_ui()
            pg.click('[data-ikregion="giheung"]')
            pg.wait_for_function("() => window.KAMF_IKSAN.region() === 'giheung'", timeout=60000)
            pg.wait_for_timeout(1500)
            ui2 = region_ui()
            rep[f'lang_{lang}'] = {'iksan': ui, 'giheung': ui2, 'errs': errs[-2:]}
            if lang == 'en':
                pg.evaluate("() => document.getElementById('dfFind').scrollIntoView({block:'start'})")
                pg.wait_for_timeout(400)
                shot(f'{PREFIX}-desktop-1440-region-giheung-en.png')
            if lang == 'ja':
                pg.evaluate("() => document.getElementById('dfFind').scrollIntoView({block:'start'})")
                pg.wait_for_timeout(400)
                shot(f'{PREFIX + 1}-desktop-1440-region-giheung-ja.png')

        # 한국어: AI 문장 검색 (공공데이터 매칭 안내)
        pg.goto(f'http://127.0.0.1:{PORT}/', wait_until='load')
        pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=60000)
        pg.wait_for_timeout(1500)
        pg.click('[data-ikregion="giheung"]')
        pg.wait_for_function("() => window.KAMF_IKSAN.region() === 'giheung'", timeout=60000)
        pg.wait_for_timeout(1500)
        pg.fill('#dirSearch', '지금 영업 중인 미용실')
        pg.click('[data-daifind]')
        pg.wait_for_timeout(1500)
        rep['ai_search'] = pg.evaluate("""() => ({
          note: (document.getElementById('dfAiNote')||{}).innerText ? (document.getElementById('dfAiNote').innerText || '').replace(/\\n/g,' | ').slice(0,400) : '',
          count: (document.getElementById('ikCount')||{}).textContent,
          cards: document.querySelectorAll('#ikGrid .ik-card').length
        })""")
        pg.evaluate("() => document.getElementById('dfAiNote').scrollIntoView({block:'center'})")
        pg.wait_for_timeout(400)
        shot(f'{PREFIX + 2}-desktop-1440-giheung-ai-note-ko.png')

        # 핀 팝업 (검색 결과 핀 클릭)
        rep['pin_popup'] = pg.evaluate("""() => {
          const pins = [...document.querySelectorAll('.leaflet-marker-icon.ik-pinwrap')];
          return { pins: pins.length, clicked: false };
        }""")
        try:
            pg.locator('.leaflet-marker-icon.ik-pinwrap').first.click(force=True)
            pg.wait_for_timeout(900)
            rep['pin_popup']['clicked'] = True
            rep['pin_popup']['text'] = pg.evaluate("() => { const p=document.querySelector('.leaflet-popup-content'); return p ? p.innerText.replace(/\\n/g,' | ').slice(0,240) : '(none)'; }")
            shot(f'{PREFIX + 3}-desktop-1440-giheung-pin-popup-ko.png')
        except Exception as e:
            rep['pin_popup']['error'] = str(e)[:200]

        # 지도 밖 영역 스캔 안내 (용인 → 익산 지역에서 옌 스파 근처로 이동하지 않고, 현재 영역 밖으로 이동)
        pg.evaluate("() => { const b=document.querySelector('[data-dfitall]'); }")
        rep['console_errors'] = errs
        ctx.close()
        b.close()
    httpd.shutdown()
    with open(os.path.join(ROOT, 'tools', 'giheung_local2.json'), 'w', encoding='utf-8') as f:
        json.dump(rep, f, ensure_ascii=False, indent=1)
    print(json.dumps(rep, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()

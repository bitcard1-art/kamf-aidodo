import json, os, sys, time
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8765')
SHOTS = os.environ.get('SHOTS', '/workspace/work/kamf-aidodo/screenshots')
PREFIX = os.environ.get('PREFIX', '999')
os.makedirs(SHOTS, exist_ok=True)

OVERFLOW_JS = r"""
() => {
  const vw = window.innerWidth;
  const offenders = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > vw + 1.5 || r.left < -1.5) {
      let clipped = false, p = el.parentElement;
      while (p) {
        const pc = getComputedStyle(p);
        if (/(auto|scroll|hidden)/.test(pc.overflowX)) { clipped = true; break; }
        p = p.parentElement;
      }
      if (clipped) continue;
      offenders.push({ tag: el.tagName.toLowerCase(), id: el.id || '', cls: (typeof el.className === 'string' ? el.className : '').slice(0, 60), left: Math.round(r.left), right: Math.round(r.right) });
    }
  }
  return { vw, docW: document.documentElement.scrollWidth, offenders: offenders.slice(0, 10) };
}
"""

def shot(pg, name):
    path = os.path.join(SHOTS, name)
    pg.screenshot(path=path, full_page=False)
    return path

def run(width, height, label, n0):
    rep = {'viewport': label, 'console_errors': [], 'page_errors': [], 'notes': [], 'shots': []}
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': width, 'height': height}, locale='ko-KR')
        pg = ctx.new_page()
        pg.on('console', lambda m: rep['console_errors'].append(m.text[:400]) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: rep['page_errors'].append(str(e)[:400]))
        pg.goto(BASE + '/', wait_until='load')
        pg.wait_for_timeout(1500)
        try:
            pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=30000)
        except Exception:
            rep['notes'].append('iksan data load timeout')
        pg.wait_for_timeout(1500)
        rep['iksan_count'] = pg.evaluate("() => window.KAMF_IKSAN ? window.KAMF_IKSAN.count() : -1")
        rep['markers'] = pg.evaluate("() => document.querySelectorAll('.leaflet-marker-icon').length")
        rep['clusters'] = pg.evaluate("() => document.querySelectorAll('.marker-cluster').length")
        rep['cards'] = pg.evaluate("() => document.querySelectorAll('#ikGrid .ik-card').length")
        rep['count_text'] = pg.evaluate("() => (document.getElementById('ikCount')||{}).textContent || ''")

        # 1) 첫 화면
        rep['shots'].append(shot(pg, f'{n0}-{label}-front.png'))

        # 2) 지도 + 누구랑 가나요 위치
        pg.evaluate("() => document.getElementById('dfMapWrap').scrollIntoView({block:'center'})")
        pg.wait_for_timeout(900)
        rep['situ_vs_map'] = pg.evaluate(r"""
        () => {
          const situ = document.querySelector('.ik-situ-above-map');
          const map = document.getElementById('dfMapWrap');
          if (!situ || !map) return null;
          const s = situ.getBoundingClientRect(), m = map.getBoundingClientRect();
          const chips = [...situ.querySelectorAll('.df-chip')];
          return {
            situTop: Math.round(s.top), situBottom: Math.round(s.bottom), mapTop: Math.round(m.top), mapHeight: Math.round(m.height),
            chips: chips.length, chipVisible: chips.filter(c => { const r = c.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= window.innerHeight; }).length,
            nowrap: getComputedStyle(situ).flexWrap, overflowX: getComputedStyle(situ).overflowX,
            gap: Math.round(m.top - s.bottom)
          };
        }""")
        rep['overflow_map'] = pg.evaluate(OVERFLOW_JS)
        rep['shots'].append(shot(pg, f'{n0+1}-{label}-map-situ.png'))

        # 3) 검색: 철물
        pg.evaluate("() => { const i=document.getElementById('dirSearch'); i.focus(); }")
        pg.fill('#dirSearch', '철물')
        pg.wait_for_timeout(1400)
        rep['search_철물'] = {
            'count_text': pg.evaluate("() => (document.getElementById('ikCount')||{}).textContent || ''"),
            'cards': pg.evaluate("() => document.querySelectorAll('#ikGrid .ik-card').length"),
            'names': pg.evaluate("() => [...document.querySelectorAll('#ikGrid .ik-name-btn')].slice(0,5).map(e=>e.textContent)"),
            'pins': pg.evaluate("() => document.querySelectorAll('.leaflet-marker-icon').length"),
            'ai_note': pg.evaluate("() => { const n=document.getElementById('dfAiNote'); return n && !n.hidden ? n.innerText.slice(0,200) : ''; }")
        }
        rep['shots'].append(shot(pg, f'{n0+2}-{label}-search-hardware.png'))

        # 4) 자연어: 영등동 카페 / 신동 한식 / 맛집
        for q, tag in [('영등동 카페', 'cafe'), ('신동 한식', 'korean'), ('익산 맛집', 'matjip')]:
            pg.fill('#dirSearch', q)
            pg.wait_for_timeout(1200)
            rep['search_' + q] = {
                'count_text': pg.evaluate("() => (document.getElementById('ikCount')||{}).textContent || ''"),
                'cards': pg.evaluate("() => document.querySelectorAll('#ikGrid .ik-card').length"),
                'names': pg.evaluate("() => [...document.querySelectorAll('#ikGrid .ik-name-btn')].slice(0,4).map(e=>e.textContent)"),
                'ai_note': pg.evaluate("() => { const n=document.getElementById('dfAiNote'); return n && !n.hidden ? n.innerText.replace(/\\n/g,' | ').slice(0,220) : ''; }"),
                'unknown_warn': pg.evaluate("() => { const w=document.querySelector('#dfAiNote .df-ai-warn'); return w ? w.textContent.slice(0,160) : ''; }")
            }
            if tag == 'matjip':
                rep['shots'].append(shot(pg, f'{n0+4}-{label}-search-matjip.png'))

        # 5) 초기화 후 AI 스캔
        pg.fill('#dirSearch', '')
        pg.wait_for_timeout(900)
        pg.evaluate("() => document.getElementById('dfMapWrap').scrollIntoView({block:'center'})")
        pg.wait_for_timeout(400)
        try:
            vis = pg.evaluate("() => { const b=document.querySelector('[data-dscan]'); if(!b) return 'nosel'; const r=b.getBoundingClientRect(); const el=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return {w:Math.round(r.width),h:Math.round(r.height), covered: !(el && (el===b || b.contains(el))), tag: el?el.tagName+'.'+el.className:''}; }")
            rep['scan_btn'] = vis
            pg.evaluate("() => document.querySelector('[data-dscan]').click()")
        except Exception as e:
            rep['notes'].append('scan click failed: ' + str(e)[:80])
        pg.wait_for_timeout(1200)
        rep['scan'] = pg.evaluate("() => { const s=document.getElementById('ikScan'); return s && !s.hidden ? s.innerText.replace(/\\n/g,' | ').slice(0,300) : '(hidden)'; }")
        rep['shots'].append(shot(pg, f'{n0+5}-{label}-scan.png'))

        # 6) 핀 팝업 열기 (클러스터 펼친 뒤 마커 클릭)
        popup = {'opened': False}
        try:
            # 줌인해서 개별 핀 노출
            pg.evaluate("""() => {
              const m = window.KAMF_IKSAN;
              const mapEl = document.getElementById('dfMap');
              return mapEl ? true : false;
            }""")
            pg.evaluate("""() => {
              const ev = new Event('resize'); window.dispatchEvent(ev);
            }""")
            # 지도 중심을 서울식당 근처로 옮기고 확대 (Leaflet 내부 map 인스턴스는 클로저 — 마우스 휠 대신 버튼 사용)
            for _ in range(3):
                try:
                    pg.click('.leaflet-control-zoom-in', timeout=1500)
                    pg.wait_for_timeout(500)
                except Exception:
                    break
            markers = pg.query_selector_all('.leaflet-marker-icon')
            popup['markers_visible'] = len(markers)
            for mk in markers[:6]:
                try:
                    mk.click(timeout=1500)
                    pg.wait_for_timeout(700)
                    info = pg.evaluate("""() => {
                      const pop = document.querySelector('.leaflet-popup');
                      const map = document.getElementById('dfMap');
                      if (!pop || !map) return null;
                      const p = pop.getBoundingClientRect(), m = map.getBoundingClientRect();
                      return { top: Math.round(p.top), bottom: Math.round(p.bottom), mapTop: Math.round(m.top), mapBottom: Math.round(m.bottom), clippedTop: p.top < m.top - 1, clippedBottom: p.bottom > m.bottom + 1, text: pop.innerText.replace(/\\n/g,' | ').slice(0,120) };
                    }""")
                    if info:
                        popup['opened'] = True
                        popup['rect'] = info
                        break
                except Exception:
                    continue
        except Exception as e:
            rep['notes'].append('popup step: ' + str(e)[:100])
        rep['popup'] = popup
        rep['shots'].append(shot(pg, f'{n0+6}-{label}-popup.png'))

        # 7) 카드 상세 모달
        pg.fill('#dirSearch', '영등동 미용실')
        pg.wait_for_timeout(1300)
        try:
            pg.evaluate("() => document.querySelector('#ikGrid .ik-card [data-ikopen]').click()")
            pg.wait_for_timeout(900)
            rep['modal'] = pg.evaluate("""() => {
              const m = document.getElementById('ikModal');
              if (!m || m.hidden) return null;
              return { title: (document.getElementById('ikModalTitle')||{}).textContent, body: (document.getElementById('ikModalBody')||{}).innerText.replace(/\\n/g,' | ').slice(0,500), hasRatings: !!m.querySelector('.ik-ratings'), rates: [...m.querySelectorAll('.ik-rate-v')].map(e=>e.textContent) };
            }""")
            rep['shots'].append(shot(pg, f'{n0+7}-{label}-detail.png'))
            pg.evaluate("() => document.querySelector('#ikModal [data-ikclose]').click()")
        except Exception as e:
            rep['notes'].append('modal: ' + str(e)[:100])

        # 8) 동의 모달 (사장님 동의)
        try:
            pg.evaluate("() => document.querySelector('#ikGrid .ik-card [data-ikclaim]').click()")
            pg.wait_for_timeout(700)
            rep['consent'] = pg.evaluate("""() => {
              const m = document.getElementById('consentModal');
              if (!m || m.hidden) return null;
              return { open: true, store: (document.getElementById('modalStore')||{}).textContent, name: (document.getElementById('consentName')||{}).value, linkText: (m.querySelector('.consent-link-t')||{}).textContent, linkBody: (m.querySelector('.consent-link-d')||{}).textContent.slice(0,160) };
            }""")
            rep['shots'].append(shot(pg, f'{n0+8}-{label}-consent.png'))
            pg.keyboard.press('Escape')
        except Exception as e:
            rep['notes'].append('consent: ' + str(e)[:100])

        # 9) 서울식당 플레이스 정보 + 평점 비교
        pg.goto(BASE + '/#store-seoul/info', wait_until='load')
        pg.wait_for_timeout(1800)
        rep['seoul_info'] = pg.evaluate("""() => {
          const r = document.querySelector('.ik-ratings');
          const ext = document.querySelector('.pl-ext-links');
          return {
            ratings: r ? r.innerText.replace(/\\n/g,' | ').slice(0,400) : null,
            links: ext ? ext.innerText.replace(/\\n/g,' | ') : null,
            hrefs: ext ? [...ext.querySelectorAll('a')].map(a=>a.href) : []
          };
        }""")
        rep['shots'].append(shot(pg, f'{n0+9}-{label}-seoul-info.png'))

        rep['overflow_last'] = pg.evaluate(OVERFLOW_JS)
        b.close()
    return rep

if __name__ == '__main__':
    n = int(PREFIX)
    out = []
    out.append(run(1440, 900, 'desktop-1440', n))
    out.append(run(390, 844, 'mobile-390', n + 10))
    print(json.dumps(out, ensure_ascii=False, indent=1))

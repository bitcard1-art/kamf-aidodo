#!/usr/bin/env python3
"""지역/동 인식 함수만 빠르게 확인하는 개발용 스크립트."""
import json
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:8788')

QS = ['보라동 맛집', '신갈동 맛집', '보라동', '역삼동 카페', '강남구 맛집',
      '강남구 역삼동 카페', '서현동 맛집', '중앙동 맛집', '중구 맛집', '서울 맛집',
      '서울식당', '성남동 맛집', '보라동에서 맛집', '보라동맛집', '분당 치킨',
      '제주시 약국', '해운대구 카페', '용인시 기흥구 보라동 맛집', '수원시 팔달구 인계동 맛집',
      '치킨', '지금 영업 중인 고기집', '신동 맛집', '구갈동 카페',
      '우동', '냉우동', '우동 맛집', '안동 맛집', '안동찜닭', '명동 맛집', '이동 많이 하는 카페']

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1440, 'height': 900})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
    pg.goto(BASE + '/', wait_until='load')
    pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=120000)
    res = pg.evaluate("""async (qs) => {
      const I = window.KAMF_IKSAN; await I.ensureDongIndex();
      return qs.map(q => { let d = null; try { d = I.detectRegion(q); } catch (e) { d = { error: String(e) }; } return { q, d }; });
    }""", QS)
    for r in res:
        print(json.dumps(r, ensure_ascii=False))
    print('errors', errs[:5])
    b.close()

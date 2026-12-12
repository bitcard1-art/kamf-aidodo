#!/usr/bin/env python3
"""페이지 로드 직후 상태·콘솔을 그대로 찍는다(로컬)."""
import json

from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:8767'
msgs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page()
    pg.on('console', lambda m: msgs.append((m.type, m.text[:300])))
    pg.on('pageerror', lambda e: msgs.append(('pageerror', str(e)[:300])))
    pg.goto(BASE + '/', wait_until='load')
    pg.wait_for_timeout(6000)
    info = pg.evaluate("""() => ({
      hasIK: !!window.KAMF_IKSAN,
      region: window.KAMF_IKSAN ? window.KAMF_IKSAN.region() : null,
      items: window.KAMF_IKSAN ? window.KAMF_IKSAN.count() : null,
      nation: !!(window.KAMF_IKSAN && window.KAMF_IKSAN.nation()),
      tools: !!document.getElementById('ikTools'),
      grid: !!document.getElementById('ikGrid'),
      bodyLen: document.body.innerText.length
    })""")
    print(json.dumps(info, ensure_ascii=False))
    b.close()
print(json.dumps(msgs, ensure_ascii=False))

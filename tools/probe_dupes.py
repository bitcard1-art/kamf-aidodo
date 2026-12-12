#!/usr/bin/env python3
"""#dirGrid·#dirSearch 중복 여부 확인(로컬)."""
import json

from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:8768'
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1440, 'height': 900})
    pg.goto(BASE + '/', wait_until='load')
    pg.wait_for_timeout(6000)
    info = pg.evaluate("""() => {
      const ids = ['dirGrid','dirSearch','dirCount','dirEmpty','dirPilotHead','dfFind'];
      const out = {};
      ids.forEach(function (id) {
        const els = document.querySelectorAll('#' + id);
        out[id] = Array.from(els).map(function (el) {
          const r = el.getBoundingClientRect();
          return { tag: el.tagName, cls: el.className, w: Math.round(r.width), h: Math.round(r.height),
                   vis: !!(el.offsetParent || r.height), hidden: el.hidden, inViewHidden: !!el.closest('[hidden]') };
        });
      });
      return out;
    }""")
    print(json.dumps(info, ensure_ascii=False, indent=1))
    b.close()

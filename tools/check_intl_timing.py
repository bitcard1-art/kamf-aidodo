#!/usr/bin/env python3
"""지역 전환 체감 시간 측정 — 검색 입력부터 카드가 그려질 때까지(로컬·라이브)."""
import json
import os
import sys
import threading
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PORT = 8815


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def run(base, label, queries):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        page = b.new_page(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        page.goto(base, wait_until="domcontentloaded")
        page.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=90000)
        page.wait_for_timeout(1200)
        for q, total in queries:
            t = page.evaluate("""([q, total]) => new Promise(res => {
              const t0 = performance.now();
              const el = document.getElementById('dirSearch');
              el.value = q;
              el.dispatchEvent(new Event('input', {bubbles: true}));
              el.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
              el.dispatchEvent(new KeyboardEvent('keyup', {key: 'Enter', bubbles: true}));
              const tick = () => {
                const cards = document.querySelectorAll('#ikGrid .ik-card').length;
                const cnt = (document.getElementById('ikCount')||{}).textContent || '';
                if (cards > 0 && KAMF_IKSAN.count() === total && !/불러오는 중/.test(cnt)) return res({ms: Math.round(performance.now() - t0), region: KAMF_IKSAN.region(), cards, count: KAMF_IKSAN.count()});
                if (performance.now() - t0 > 60000) return res({ms: -1, region: KAMF_IKSAN.region(), cards});
                setTimeout(tick, 50);
              };
              setTimeout(tick, 30);
            })""", [q, total])
            print(label, q, json.dumps(t, ensure_ascii=False))
        b.close()


def main():
    which = sys.argv[1] if len(sys.argv) > 1 else "live"
    if which == "live":
        run("https://kamf.aidodo.kr/", "live", [("도쿄 카페", 21314), ("타이베이 카페", 17441), ("강남구 카페", 66722)])
        return
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        run("http://127.0.0.1:%d/" % PORT, "local", [("도쿄 카페", 21314), ("타이베이 카페", 17441), ("시부야 맛집", 21314)])
    finally:
        srv.shutdown()


if __name__ == "__main__":
    main()

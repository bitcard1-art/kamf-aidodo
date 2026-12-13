#!/usr/bin/env python3
"""지역명 자동 인식 표 — 요구된 낱말이 모두 의도한 지역/구로 잡히는지 확인."""
import json
import os
import threading
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PORT = 8814

QUERIES = ["도쿄 카페", "시부야 맛집", "신주쿠 카페", "긴자 맛집", "롯폰기 맛집", "Tokyo cafe",
           "Shibuya ramen", "Shinjuku sushi", "도쿄", "도쿄역 카페", "하라주쿠 카페",
           "타이베이 카페", "대만 맛집", "시먼딩 맛집", "중정 카페", "다안 카페", "Taipei cafe",
           "쑹산 맛집", "신이 카페", "강남구 카페", "보라동 맛집", "나트랑 스파", "나트랑 카페"]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    from playwright.sync_api import sync_playwright
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(headless=True)
            pg = b.new_page()
            pg.goto("http://127.0.0.1:%d/" % PORT, wait_until="domcontentloaded")
            pg.wait_for_function("() => window.KAMF_IKSAN && window.KAMF_IKSAN.ready()", timeout=60000)
            pg.wait_for_timeout(1500)
            res = pg.evaluate("""(qs) => qs.map(q => {
              const d = KAMF_IKSAN.detectRegion(q);
              return {q, code: d && d.code, name: d && d.name, dong: d && (d.dongKo || d.dong), rest: d && d.rest};
            })""", QUERIES)
            for r in res:
                print(json.dumps(r, ensure_ascii=False))
            b.close()
    finally:
        srv.shutdown()


if __name__ == "__main__":
    main()

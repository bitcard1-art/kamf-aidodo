#!/usr/bin/env python3
"""KAMF 동의 페이지 — 전용 API(POST /v1/kamf/consents) 전환 검증 (24차).

usage
  python3 tools/check_consent_api.py local 640   # 로컬 정적 서버 + route intercept(모킹)
  python3 tools/check_consent_api.py live 660    # 라이브: 요청은 모킹, 페이지·payload만 확인

확인
  1. /api/rfq 호출이 사라지고 POST {api}/v1/kamf/consents 로 바뀌었다
  2. body 키: store_id·store_name·city·country·category·contact_value·contact_channel·
     consent_ai_reply·consent_directory·language·memo·source
  3. 성공 응답(receipt_code KMC-YYYYMMDD-XXXX) → 완료 화면 접수번호에 표시
  4. 연락처 없이 제출 → 요청을 보내지 않고 입력칸에 안내
  5. 400 응답 → 오류 화면 + 다시 시도
  6. 1440·390 가로 넘침 0, 페이지 에러 0, 5개 언어 렌더
"""
import json
import os
import sys
import threading
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import quote

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SHOTS = os.path.join(ROOT, "screenshots", "qa-simplify")
MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
PREFIX = int(sys.argv[2]) if len(sys.argv) > 2 else 640
PORT = int(os.environ.get("PORT", "8795"))
LOCAL = f"http://127.0.0.1:{PORT}"
BASE = "https://kamf.aidodo.kr" if MODE == "live" else LOCAL
STORE = {"city": "tokyo", "id": "n5981208786", "name": "麺処 たなか", "cat": "ラーメン", "addr": "東京都中央区日本橋"}
Q = f"?city={STORE['city']}&id={STORE['id']}&name={quote(STORE['name'])}&cat={quote(STORE['cat'])}&addr={quote(STORE['addr'])}&lang=ko"
API = "https://api.aidodo.kr/v1/kamf/consents"


def serve():
    class Q_(SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=ROOT, **k)

        def log_message(self, *a):
            pass

    srv = HTTPServer(("127.0.0.1", PORT), Q_)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def main():
    os.makedirs(SHOTS, exist_ok=True)
    srv = serve() if MODE != "live" else None
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch()

        # 1) 성공 경로 — 요청 가로채기
        ctx = b.new_context(viewport={"width": 1440, "height": 900})
        pg = ctx.new_page()
        errs, reqs = [], []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append("console:" + m.text) if m.type == "error" else None)

        def handle(route):
            reqs.append({"url": route.request.url, "method": route.request.method,
                         "body": json.loads(route.request.post_data or "{}")})
            route.fulfill(status=201, content_type="application/json",
                          headers={"Access-Control-Allow-Origin": BASE, "Access-Control-Allow-Credentials": "true"},
                          body=json.dumps({"ok": True, "receipt_code": "KMC-20261213-QA24", "consented_stores": 1,
                                           "status": "verified_pending", "duplicate": False}))
        pg.route(API, handle)
        pg.goto(f"{BASE}/consent/{Q}", timeout=90000, wait_until="domcontentloaded")
        pg.wait_for_timeout(1500)
        disabled0 = pg.eval_on_selector("#btn", "e => e.disabled")
        # 연락처 없이 제출 → 요청 없음
        pg.check("#cb1"); pg.check("#cb2")
        pg.click("#btn")
        pg.wait_for_timeout(700)
        no_contact = {
            "requests": len(reqs),
            "reqMsg": pg.eval_on_selector("#contactReq", "e => ({hidden:e.classList.contains('hide'), text:e.textContent})"),
            "bad": pg.eval_on_selector("#contact", "e => e.classList.contains('is-bad')"),
            "onForm": pg.eval_on_selector("#viewForm", "e => !e.classList.contains('hide')")
        }
        # 연락처 입력 후 제출
        pg.fill("#contact", "owner@example.com")
        pg.click("#btn")
        pg.wait_for_timeout(1500)
        done = pg.evaluate("""() => ({
          view: document.getElementById('viewDone').classList.contains('hide') ? 'not-done' : 'done',
          code: (document.getElementById('rCode')||{}).textContent,
          store: (document.getElementById('rStore')||{}).textContent,
          items: (document.getElementById('rItems')||{}).textContent
        })""")
        out["success"] = {"btnDisabledBefore": disabled0, "noContact": no_contact, "done": done,
                          "requests": reqs[:2], "errors": errs[:5]}
        pg.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-consent-done-1440.png"))
        ctx.close()

        # 2) 실패 경로 400
        ctx = b.new_context(viewport={"width": 390, "height": 844})
        pg = ctx.new_page()
        errs2 = []
        pg.on("pageerror", lambda e: errs2.append(str(e)))

        def fail(route):
            route.fulfill(status=400, content_type="application/json",
                          headers={"Access-Control-Allow-Origin": BASE},
                          body=json.dumps({"ok": False, "error": "owner_contact_required", "fields": {"owner_name": "required"}}))
        pg.route(API, fail)
        pg.goto(f"{BASE}/consent/{Q}", timeout=90000, wait_until="domcontentloaded")
        pg.wait_for_timeout(1200)
        pg.check("#cb1"); pg.check("#cb2")
        pg.fill("#contact", "010-0000-0000")
        pg.click("#btn")
        pg.wait_for_timeout(1200)
        out["fail400"] = pg.evaluate("""() => ({
          errView: !document.getElementById('viewErr').classList.contains('hide'),
          msg: (document.getElementById('errMsg')||{}).textContent,
          busy: !document.getElementById('viewBusy').classList.contains('hide')
        })""")
        out["fail400"]["errors"] = errs2[:4]
        pg.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-consent-error-390.png"))
        ctx.close()

        # 3) 5개 언어 · 390 렌더 + 넘침
        for lang in ["ko", "en", "vi", "ja", "zh"]:
            ctx = b.new_context(viewport={"width": 390, "height": 844})
            pg = ctx.new_page()
            errs3 = []
            pg.on("pageerror", lambda e: errs3.append(str(e)))
            pg.goto(f"{BASE}/consent/{Q.replace('lang=ko', 'lang=' + lang)}", timeout=90000, wait_until="domcontentloaded")
            pg.wait_for_timeout(900)
            m = pg.evaluate("""() => ({lang: document.getElementById('contact').closest('.card').querySelector('[data-i=\"contactL\"]').textContent,
              title: document.getElementById('storeName').textContent,
              docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth})""")
            m["errors"] = errs3[:3]
            out[f"lang_{lang}"] = m
            if lang == "ko":
                pg.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-consent-390.png"))
            ctx.close()
        b.close()
    if srv:
        srv.shutdown()
    print(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()

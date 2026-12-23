#!/usr/bin/env python3
"""KAMF 2026-12-23 — 무료 Web Push(예약 확정 알림) 프런트 QA (로컬 · Playwright).

usage: python3 tools/qa_webpush_20261223.py [port]

검증:
 1) [🔔 확정 알림 받기] 클릭 → Notification 권한 → pushManager.subscribe(VAPID) → POST /v1/kamf/push/subscribe(201)
 2) 성공 문구 "알림 켜짐 · 화면이 닫혀 있어도 예약 확정을 알려 드립니다" + 버튼 "확정 알림 켜짐"
 3) 미지원/아이OS(홈 화면 미추가) 환경 → iOS 안내 문구 + 1차 알림 폴백
 4) 360px / 390px 가로 넘침 0px · 콘솔/페이지 에러 0
 5) 5개국어(ko/en/vi/ja/zh) 버튼·안내 문구 렌더
"""
import json, os, sys, threading
from functools import partial
from http.server import HTTPServer, SimpleHTTPRequestHandler
_LB = "/workspace/.browser-libs/usr/lib/x86_64-linux-gnu:/workspace/.browser-libs/lib/x86_64-linux-gnu"
if os.path.isdir("/workspace/.browser-libs"):
    os.environ["LD_LIBRARY_PATH"] = _LB + (":" + os.environ["LD_LIBRARY_PATH"] if os.environ.get("LD_LIBRARY_PATH") else "")
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8801
BASE = f"http://127.0.0.1:{PORT}"
DL = "/workspace/downloads"
PUB = "BOwQcJ8Cj-iS8g2qzQOA46ez7HwTwIygvry8CS3-24LKCDZ93F_D6pkHoyZ7vlpAXthYX6kdCUOUPSKPQVV55v8"
CODE = "KMB-20261225-1234"
FAKE_SUB = {
    "endpoint": "https://fcm.googleapis.com/fcm/send/fake-endpoint-1234",
    "expirationTime": None,
    "keys": {
        "p256dh": "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM",
        "auth": "tBHItJI5svbpez7KI4CCXg",
    },
}


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def start_local():
    srv = HTTPServer(("127.0.0.1", PORT), partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


STUB_PUSH = """
(function(){
  window.__pushCalls = [];
  function FakeSub(){ this.endpoint = %s; this.expirationTime = null; this.options = {}; }
  FakeSub.prototype.toJSON = function(){ return %s; };
  FakeSub.prototype.unsubscribe = function(){ window.__pushCalls.push('unsubscribe'); return Promise.resolve(true); };
  Object.defineProperty(Notification, 'permission', { configurable: true, get: function(){ return window.__perm || 'default'; } });
  Notification.requestPermission = function(){ window.__perm = 'granted'; return Promise.resolve('granted'); };
  if (window.PushManager) {
    PushManager.prototype.getSubscription = function(){ return Promise.resolve(window.__hasSub ? new FakeSub() : null); };
    PushManager.prototype.subscribe = function(opts){ window.__pushCalls.push({ type: 'subscribe', keyLen: opts && opts.applicationServerKey ? opts.applicationServerKey.length : 0 }); window.__hasSub = true; return Promise.resolve(new FakeSub()); };
  }
})();
""" % (json.dumps(FAKE_SUB["endpoint"]), json.dumps(FAKE_SUB))

SEED_BOOK = """
(function(){
  try {
    if (!sessionStorage.getItem('qa.seeded')) {
      localStorage.setItem('aidodo.kamf.guest.book.v1', JSON.stringify([{ at: new Date().toISOString(), store: '서울식당', store_key: 'seoul', date: '2026-12-25', time: '19:00', people: '2명', memo: '', receipt: '%s', status: 'awaiting_approval', owner_reply: '' }]));
      localStorage.setItem('aidodo.kamf.guest.notif.v1', 'off');
      localStorage.removeItem('aidodo.kamf.guest.push.v1');
      sessionStorage.setItem('qa.seeded', '1');
    }
  } catch (e) {}
})();
""" % CODE


def make_ctx(b, width=390, lang="ko", ua=None, stub=None, has_push=True):
    kw = {"viewport": {"width": width, "height": 844}, "locale": "ko-KR", "device_scale_factor": 2}
    if ua:
        kw["user_agent"] = ua
    ctx = b.new_context(**kw)
    calls = {"subscribe": [], "vapid": 0}
    cors = {"access-control-allow-origin": BASE, "access-control-allow-credentials": "true"}

    def _api(route):
        req = route.request
        url = req.url
        if "vapid-public-key" in url:
            calls["vapid"] += 1
            return route.fulfill(status=200, content_type="application/json", headers=cors,
                                 body=json.dumps({"ok": True, "api": "1.0.0", "public_key": PUB}))
        if url.endswith("/v1/kamf/push/subscribe"):
            body = json.loads(req.post_data or "{}")
            calls["subscribe"].append(body)
            return route.fulfill(status=201, content_type="application/json", headers=cors,
                                 body=json.dumps({"ok": True, "booking_code": body.get("booking_code"), "subscribed": True, "idempotent": False, "count": 1}))
        if "/v1/kamf/bookings/" in url:
            return route.fulfill(status=200, content_type="application/json", headers=cors,
                                 body=json.dumps({"ok": True, "receipt_no": CODE, "status": "awaiting_approval", "owner_reply": None}))
        return route.fulfill(status=200, content_type="application/json", headers=cors, body='{"ok":true}')

    ctx.route("https://api.aidodo.kr/**", _api)
    ctx.route("https://ipwho.is/**", lambda route: route.fulfill(status=200, content_type="application/json", headers=cors, body='{"success":false}'))
    ctx.add_init_script(SEED_BOOK)
    if stub:
        ctx.add_init_script(stub)
    if not has_push:
        ctx.add_init_script("try { delete window.PushManager; } catch (e) {}")
    pg = ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append("console:" + m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("pageerror:" + str(e)))
    pg.on("response", lambda r: errs.append(f"http{r.status}:{r.url[:120]}") if r.status >= 400 else None)
    pg.goto(f"{BASE}/?lang={lang}#store-seoul/reserve", wait_until="load")
    pg.wait_for_timeout(1800)
    return ctx, pg, calls, errs


def main():
    srv = start_local()
    out = {"checks": {}}
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=["--no-sandbox"])

        # ── 1) 정상 Web Push 구독 흐름 (390px · ko) ──
        ctx, pg, calls, errs = make_ctx(b, width=390, stub=STUB_PUSH)
        btn = pg.locator("#plMyBookBody [data-plnotif]")
        # 예약 탭 콘텐츠가 그려질 때까지
        pg.wait_for_timeout(800)
        out["checks"]["btn_before"] = btn.first.inner_text() if btn.count() else "(none)"
        out["checks"]["note_before"] = pg.locator("#plMyBookBody .pl-mybook-note").first.inner_text() if pg.locator("#plMyBookBody .pl-mybook-note").count() else "(none)"
        btn.first.click()
        pg.wait_for_timeout(1800)
        out["checks"]["push_calls"] = pg.evaluate("window.__pushCalls")
        out["checks"]["subscribe_calls"] = calls["subscribe"]
        out["checks"]["btn_after"] = pg.locator("#plMyBookBody [data-plnotif]").first.inner_text()
        out["checks"]["note_after"] = pg.locator("#plMyBookBody .pl-notif-fb").first.inner_text()
        out["checks"]["toast_after"] = pg.locator(".toast, #toast").first.inner_text() if pg.locator(".toast, #toast").count() else ""
        out["checks"]["overflow_390"] = pg.evaluate("({sw: document.documentElement.scrollWidth, iw: window.innerWidth, bodySW: document.body.scrollWidth})")
        pg.screenshot(path=os.path.join(DL, "kamf-webpush-390-on.png"))
        out["checks"]["errors_390"] = errs
        ctx.close()

        # ── 2) 360px 넘침 ──
        ctx, pg, calls, errs = make_ctx(b, width=360, stub=STUB_PUSH)
        pg.wait_for_timeout(600)
        pg.locator("#plMyBookBody [data-plnotif]").first.click()
        pg.wait_for_timeout(1500)
        out["checks"]["overflow_360"] = pg.evaluate("({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
        pg.screenshot(path=os.path.join(DL, "kamf-webpush-360-on.png"))
        out["checks"]["errors_360"] = errs
        ctx.close()

        # ── 3) iOS Safari (홈 화면 미추가) 폴백 ──
        ios_ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"
        ctx, pg, calls, errs = make_ctx(b, width=390, ua=ios_ua, stub=STUB_PUSH)
        pg.wait_for_timeout(600)
        out["checks"]["note_ios_before"] = pg.locator("#plMyBookBody .pl-notif-fb").first.inner_text()
        pg.locator("#plMyBookBody [data-plnotif]").first.click()
        pg.wait_for_timeout(1200)
        out["checks"]["toast_ios"] = pg.locator(".toast, #toast").first.inner_text() if pg.locator(".toast, #toast").count() else ""
        out["checks"]["subscribe_calls_ios"] = len(calls["subscribe"])
        out["checks"]["btn_ios_after"] = pg.locator("#plMyBookBody [data-plnotif]").first.inner_text()
        ctx.close()

        # ── 4) PushManager 미지원 폴백 ──
        ctx, pg, calls, errs = make_ctx(b, width=390, stub=STUB_PUSH, has_push=False)
        pg.wait_for_timeout(600)
        out["checks"]["note_unsupported_before"] = pg.locator("#plMyBookBody .pl-notif-fb").first.inner_text()
        pg.locator("#plMyBookBody [data-plnotif]").first.click()
        pg.wait_for_timeout(1000)
        out["checks"]["toast_unsupported"] = pg.locator(".toast, #toast").first.inner_text() if pg.locator(".toast, #toast").count() else ""
        out["checks"]["subscribe_calls_unsupported"] = len(calls["subscribe"])
        ctx.close()

        # ── 5) 5개국어 렌더 ──
        lang_notes = {}
        for lang in ["ko", "en", "vi", "ja", "zh"]:
            ctx, pg, calls, errs = make_ctx(b, width=390, lang=lang, stub=STUB_PUSH)
            pg.wait_for_timeout(600)
            lang_notes[lang] = {
                "btn": pg.locator("#plMyBookBody [data-plnotif]").first.inner_text(),
                "note": pg.locator("#plMyBookBody .pl-mybook-note").first.inner_text(),
            }
            pg.locator("#plMyBookBody [data-plnotif]").first.click()
            pg.wait_for_timeout(1200)
            lang_notes[lang]["toast"] = pg.locator(".toast, #toast").first.inner_text() if pg.locator(".toast, #toast").count() else ""
            lang_notes[lang]["subscribe_calls"] = len(calls["subscribe"])
            ctx.close()
        out["checks"]["langs"] = lang_notes
        b.close()
    srv.shutdown()

    c = out["checks"]
    ok = True
    def chk(name, cond):
        global ok
        print(("PASS " if cond else "FAIL ") + name)
        if not cond:
            ok = False
    sub = c["subscribe_calls"]
    chk("subscribe 1건 POST", len(sub) == 1)
    if sub:
        chk("booking_code 일치", sub[0].get("booking_code") == CODE)
        chk("subscription.endpoint 전송", sub[0].get("subscription", {}).get("endpoint", "").startswith("https://fcm.googleapis.com/"))
        chk("keys(p256dh/auth) 포함", bool(sub[0].get("subscription", {}).get("keys", {}).get("p256dh")) and bool(sub[0].get("subscription", {}).get("keys", {}).get("auth")))
    chk("VAPID subscribe 호출", any(isinstance(x, dict) and x.get("type") == "subscribe" for x in (c.get("push_calls") or [])))
    chk("버튼 '알림 신청 완료'", "알림 신청 완료" in c["btn_after"])
    chk("체크 카드 문구 정확", "알림이 신청됐습니다 · 화면이 닫혀 있어도 예약 확정·거절을 알려 드립니다" in c["note_after"])
    chk("토스트 문구", "알림이 신청됐습니다" in c["toast_after"])
    chk("390px 가로 넘침 0", c["overflow_390"]["sw"] <= c["overflow_390"]["iw"])
    chk("360px 가로 넘침 0", c["overflow_360"]["sw"] <= c["overflow_360"]["iw"])
    chk("390 콘솔/페이지 에러 0", not c["errors_390"])
    chk("360 콘솔/페이지 에러 0", not c["errors_360"])
    chk("iOS 홈화면 안내", "홈 화면에 추가" in c["toast_ios"] and c["subscribe_calls_ios"] == 0)
    chk("미지원 안내 박스", "이 브라우저에서는 알림을 켤 수 없습니다" in c["note_unsupported_before"] and c["subscribe_calls_unsupported"] == 0)
    for lang in ["ko", "en", "vi", "ja", "zh"]:
        L = c["langs"][lang]
        chk(f"lang {lang}: 버튼·안내·구독", bool(L["btn"]) and bool(L["note"]) and L["subscribe_calls"] == 1 and bool(L["toast"]))
    chk("5개국어 문구 서로 다름", len(set(c["langs"][l]["note"] for l in ["ko", "en", "vi", "ja", "zh"])) == 5)
    print(json.dumps(out, ensure_ascii=False, indent=1))
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()

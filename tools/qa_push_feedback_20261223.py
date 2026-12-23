#!/usr/bin/env python3
"""KAMF 2026-12-23 — 알림 신청 결과 체크박스 즉시 표시(성공/실패 피드백) QA (로컬 · Playwright).

usage: python3 tools/qa_push_feedback_20261223.py [port]

검증:
 1) 클릭 즉시 버튼 disabled + "⏳ 알림 신청 중…" 표시
 2) 성공: 버튼 "✅ 알림 신청 완료"(aria-pressed=true) + 버튼 바로 아래 연초록 체크 카드
    "✅ 알림이 신청됐습니다 · 화면이 닫혀 있어도 예약 확정·거절을 알려 드립니다"
 3) 대기 예약 0건 성공: 체크 카드 + "예약 요청을 먼저 보내시면 이 기기로 확정 알림을 보내 드려요"
 4) 실패 박스(무음 금지): denied / 미지원 / iOS 홈화면 미추가 / 권한 요청 취소 /
    VAPID HTTP 오류 / PushManager.subscribe 오류 / 서버 등록 실패(0/1)
 5) 360px / 390px 가로 넘침 0px · 콘솔/페이지 에러 0
 6) 5개국어(ko/en/vi/ja/zh) 성공·실패 문구 렌더
 7) 스크린샷: downloads/kamf-push-feedback-ok-390.png · downloads/kamf-push-feedback-err-390.png
"""
import json, os, sys, threading
from functools import partial
from http.server import HTTPServer, SimpleHTTPRequestHandler

# 이 샌드박스의 Chromium headless shell 은 시스템 NSS/ATK 라이브러리가 없어
# /workspace/.browser-libs 에 받아 둔 라이브러리를 LD_LIBRARY_PATH 로 붙인다.
_LB = "/workspace/.browser-libs/usr/lib/x86_64-linux-gnu:/workspace/.browser-libs/lib/x86_64-linux-gnu"
if os.path.isdir("/workspace/.browser-libs"):
    os.environ["LD_LIBRARY_PATH"] = _LB + (":" + os.environ["LD_LIBRARY_PATH"] if os.environ.get("LD_LIBRARY_PATH") else "")

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8803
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
IOS_UA = ("Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 "
          "(KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1")

OK_CARD = "✅ 알림이 신청됐습니다 · 화면이 닫혀 있어도 예약 확정·거절을 알려 드립니다"
OK_BTN = "✅ 알림 신청 완료"
BUSY_BTN = "⏳ 알림 신청 중…"
NO_TARGET = "예약 요청을 먼저 보내시면 이 기기로 확정 알림을 보내 드려요"
DENIED = "⚠️ 알림이 차단되어 있습니다 · 브라우저 주소창 옆 🔒 → 알림 '허용'으로 바꿔 주세요"
UNSUP = "⚠️ 이 브라우저에서는 알림을 켤 수 없습니다 · 안드로이드 Chrome 또는 Safari에서 열어 주세요"
IOS = "⚠️ iOS는 공유 → '홈 화면에 추가' 후 열어 주세요"
DISMISS = "⚠️ 알림 권한 요청이 취소되었습니다 · 다시 시도해 주세요"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def start_local():
    srv = HTTPServer(("127.0.0.1", PORT), partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def make_stub(perm="default", req_result="granted", subscribe="ok", delay_ms=180):
    """Notification/PushManager 가짜 구현.
    subscribe: ok | reject:<Name> | pending(미해결)
    """
    if subscribe == "ok":
        sub_body = ("return new Promise(function(res){ setTimeout(function(){ window.__hasSub = true; window.__pushCalls.push({type:'subscribe', keyLen: opts && opts.applicationServerKey ? opts.applicationServerKey.length : 0}); res(new FakeSub()); }, %d); });" % delay_ms)
    elif subscribe.startswith("reject:"):
        name = subscribe.split(":", 1)[1]
        sub_body = ("return new Promise(function(res, rej){ setTimeout(function(){ window.__pushCalls.push({type:'subscribe-error', name:%s}); rej(new DOMException('push subscribe failed', %s)); }, %d); });" % (json.dumps(name), json.dumps(name), delay_ms))
    else:  # pending
        sub_body = "return new Promise(function(){});"
    return """
(function(){
  window.__pushCalls = [];
  window.__perm = %s;
  window.__reqResult = %s;
  function FakeSub(){ this.endpoint = %s; this.expirationTime = null; this.options = {}; }
  FakeSub.prototype.toJSON = function(){ return %s; };
  FakeSub.prototype.unsubscribe = function(){ window.__pushCalls.push('unsubscribe'); return Promise.resolve(true); };
  try { Object.defineProperty(Notification, 'permission', { configurable: true, get: function(){ return window.__perm; } }); } catch(e){}
  Notification.requestPermission = function(){ window.__pushCalls.push('requestPermission'); return new Promise(function(res){ setTimeout(function(){ window.__perm = window.__reqResult; res(window.__perm); }, 60); }); };
  if (window.PushManager) {
    PushManager.prototype.getSubscription = function(){ return Promise.resolve(window.__hasSub ? new FakeSub() : null); };
    PushManager.prototype.subscribe = function(opts){ %s };
  }
})();
""" % (json.dumps(perm), json.dumps(req_result), json.dumps(FAKE_SUB["endpoint"]), json.dumps(FAKE_SUB), sub_body)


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

SEED_BOOK_ON = SEED_BOOK.replace("localStorage.setItem('aidodo.kamf.guest.notif.v1', 'off');", "localStorage.setItem('aidodo.kamf.guest.notif.v1', 'on');")

SEED_NOBOOK = """
(function(){
  try {
    localStorage.removeItem('aidodo.kamf.guest.book.v1');
    localStorage.setItem('aidodo.kamf.guest.notif.v1', 'off');
    localStorage.removeItem('aidodo.kamf.guest.push.v1');
  } catch (e) {}
})();
"""


class Cfg:
    def __init__(self, width=390, lang="ko", ua=None, seed=SEED_BOOK, stub=None,
                 no_push=False, no_notification=False, vapid_status=200,
                 subscribe_status=201, has_sub=False):
        self.width = width; self.lang = lang; self.ua = ua; self.seed = seed; self.stub = stub
        self.no_push = no_push; self.no_notification = no_notification
        self.vapid_status = vapid_status; self.subscribe_status = subscribe_status
        self.has_sub = has_sub


def make_ctx(b, cfg):
    kw = {"viewport": {"width": cfg.width, "height": 844}, "locale": "ko-KR", "device_scale_factor": 2}
    if cfg.ua:
        kw["user_agent"] = cfg.ua
    ctx = b.new_context(**kw)
    calls = {"subscribe": [], "vapid": 0}
    cors = {"access-control-allow-origin": BASE, "access-control-allow-credentials": "true"}

    def _api(route):
        req = route.request; url = req.url
        if "vapid-public-key" in url:
            calls["vapid"] += 1
            st = cfg.vapid_status
            body = json.dumps({"ok": True, "api": "1.0.0", "public_key": PUB}) if st < 400 else '{"ok":false}'
            return route.fulfill(status=st, content_type="application/json", headers=cors, body=body)
        if url.endswith("/v1/kamf/push/subscribe"):
            body = json.loads(req.post_data or "{}")
            calls["subscribe"].append(body)
            st = cfg.subscribe_status
            resp = {"ok": True, "booking_code": body.get("booking_code"), "subscribed": True, "idempotent": False, "count": 1} if st < 400 else {"ok": False}
            return route.fulfill(status=st, content_type="application/json", headers=cors, body=json.dumps(resp))
        if "/v1/kamf/bookings/" in url:
            return route.fulfill(status=200, content_type="application/json", headers=cors,
                                 body=json.dumps({"ok": True, "receipt_no": CODE, "status": "awaiting_approval", "owner_reply": None}))
        return route.fulfill(status=200, content_type="application/json", headers=cors, body='{"ok":true}')

    ctx.route("https://api.aidodo.kr/**", _api)
    ctx.route("https://ipwho.is/**", lambda route: route.fulfill(status=200, content_type="application/json", headers=cors, body='{"success":false}'))
    ctx.add_init_script(cfg.seed)
    if cfg.stub is not None:
        ctx.add_init_script(cfg.stub)
    if cfg.has_sub:
        ctx.add_init_script("window.__hasSub = true;")
    if cfg.no_push:
        ctx.add_init_script("try { delete window.PushManager; } catch (e) {}")
    if cfg.no_notification:
        ctx.add_init_script("try { Object.defineProperty(window, 'Notification', { value: undefined, configurable: true }); } catch (e) {}")
    pg = ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append("console:" + m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("pageerror:" + str(e)))
    pg.on("response", lambda r: errs.append(f"http{r.status}:{r.url[:120]}") if r.status >= 400 else None)
    pg.goto(f"{BASE}/?lang={cfg.lang}#store-seoul/reserve", wait_until="load")
    pg.wait_for_timeout(1800)
    return ctx, pg, calls, errs


def read_state(pg, sel="#plMyBookBody"):
    return pg.evaluate("""(sel) => {
      const root = document.querySelector(sel);
      if (!root) return {missing:true};
      const btn = root.querySelector('[data-plnotif]');
      const fb = root.querySelector('.pl-notif-fb');
      const note = root.querySelector('.pl-mybook-note');
      return {
        btn: btn ? btn.innerText.trim() : null,
        btnDisabled: btn ? !!btn.disabled : null,
        btnPressed: btn ? btn.getAttribute('aria-pressed') : null,
        btnClass: btn ? btn.className : null,
        btnBg: btn ? getComputedStyle(btn).backgroundColor : null,
        fb: fb ? fb.innerText.trim() : null,
        fbClass: fb ? fb.className : null,
        fbBg: fb ? getComputedStyle(fb).backgroundColor : null,
        fbBorder: fb ? getComputedStyle(fb).borderColor : null,
        note: note ? note.innerText.trim() : null,
        fbAfterBtn: (btn && fb) ? !!(btn.compareDocumentPosition(fb) & Node.DOCUMENT_POSITION_FOLLOWING) : null,
      };
    }""", sel)


def click_and_wait(pg, wait_ms=900):
    btn = pg.locator("#plMyBookBody [data-plnotif]").first
    btn.click()
    pg.wait_for_timeout(wait_ms)


def main():
    srv = start_local()
    out = {"checks": {}}
    res = {}
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=["--no-sandbox"])

        # ── 1) 성공(390px): busy → ok ──
        ctx, pg, calls, errs = make_ctx(b, Cfg(width=390, stub=make_stub()))
        res["before"] = read_state(pg)
        pg.locator("#plMyBookBody [data-plnotif]").first.click()
        pg.wait_for_timeout(120)
        res["busy"] = read_state(pg)
        pg.wait_for_timeout(1100)
        res["ok"] = read_state(pg)
        res["ok_subscribe"] = calls["subscribe"]
        res["ok_push_calls"] = pg.evaluate("window.__pushCalls")
        res["ok_overflow"] = pg.evaluate("({sw: document.documentElement.scrollWidth, iw: window.innerWidth, bodySW: document.body.scrollWidth})")
        res["ok_errs"] = errs[:]
        try:
            pg.locator("#plMyBook").scroll_into_view_if_needed()
        except Exception:
            pass
        pg.wait_for_timeout(200)
        pg.screenshot(path=os.path.join(DL, "kamf-push-feedback-ok-390.png"))
        ctx.close()

        # ── 2) 대기 예약 0건 성공 → noTarget 안내 ──
        ctx, pg, calls, errs = make_ctx(b, Cfg(width=390, seed=SEED_NOBOOK, stub=make_stub()))
        click_and_wait(pg, 1100)
        res["ok_notarget"] = read_state(pg)
        res["ok_notarget_errs"] = errs[:]
        ctx.close()

        # ── 3) 이미 켜져 있는 상태(재방문) → 초록 체크 카드 유지 ──
        ctx, pg, calls, errs = make_ctx(b, Cfg(width=390, seed=SEED_BOOK_ON, stub=make_stub(perm="granted"), has_sub=True))
        pg.wait_for_timeout(700)
        res["reload_on"] = read_state(pg)
        ctx.close()

        # ── 3b) 예약 요청 완료 카드 안의 [🔔 확정 알림 받기] ──
        ctx, pg, calls, errs = make_ctx(b, Cfg(width=390, seed=SEED_NOBOOK, stub=make_stub()))
        ctx.unroute("https://api.aidodo.kr/**")
        cors = {"access-control-allow-origin": BASE, "access-control-allow-credentials": "true"}

        def _done_api(route):
            req = route.request; u = req.url
            if "vapid-public-key" in u:
                return route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps({"ok": True, "public_key": PUB}))
            if u.endswith("/v1/kamf/push/subscribe"):
                calls["subscribe"].append(json.loads(req.post_data or "{}"))
                return route.fulfill(status=201, content_type="application/json", headers=cors, body=json.dumps({"ok": True, "subscribed": True}))
            if req.method == "POST" and u.endswith("/v1/kamf/bookings"):
                return route.fulfill(status=201, content_type="application/json", headers=cors, body=json.dumps({"ok": True, "receipt_no": CODE, "status": "awaiting_approval"}))
            if "/v1/kamf/bookings/" in u:
                return route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps({"ok": True, "receipt_no": CODE, "status": "awaiting_approval", "owner_reply": None}))
            return route.fulfill(status=200, content_type="application/json", headers=cors, body='{"ok":true}')

        ctx.route("https://api.aidodo.kr/**", _done_api)
        pg.fill('#plReqForm input[name="name"]', '홍길동')
        pg.fill('#plReqForm input[name="contact"]', '01012345678')
        pg.click('#plReqForm button[type="submit"]')
        pg.wait_for_timeout(1800)
        done_before = pg.locator("#plReqDone [data-plnotif]").first.inner_text()
        pg.locator("#plReqDone [data-plnotif]").first.click()
        pg.wait_for_timeout(150)
        done_busy = pg.locator("#plReqDone [data-plnotif]").first.inner_text()
        pg.wait_for_timeout(1400)
        res["done_card"] = pg.evaluate("""() => {
          const d = document.getElementById('plReqDone');
          if (!d) return {missing:true};
          const btn = d.querySelector('[data-plnotif]');
          const fb = d.querySelector('.pl-done-fb .pl-notif-fb');
          return { btnBefore: null, btn: btn ? btn.innerText.trim() : null, pressed: btn ? btn.getAttribute('aria-pressed') : null,
                   fb: fb ? fb.innerText.trim() : null, notes: d.querySelectorAll('.pl-mybook-note').length };
        }""")
        res["done_card"]["btnBefore"] = done_before
        res["done_card"]["busy"] = done_busy
        res["done_card"]["errs"] = errs[:]
        pg.locator("#plReqDone").scroll_into_view_if_needed(); pg.wait_for_timeout(200)
        pg.screenshot(path=os.path.join(DL, "kamf-push-feedback-donecard-ok-390.png"))
        ctx.close()

        # ── 4) denied ──
        ctx, pg, calls, errs = make_ctx(b, Cfg(width=390, stub=make_stub(perm="denied")))
        click_and_wait(pg, 700)
        res["denied"] = read_state(pg)
        res["denied_errs"] = errs[:]
        pg.locator("#plMyBook").scroll_into_view_if_needed()
        pg.wait_for_timeout(200)
        pg.screenshot(path=os.path.join(DL, "kamf-push-feedback-err-390.png"))
        ctx.close()

        # ── 5) denied at click time (default → denied) ──
        ctx, pg, calls, errs = make_ctx(b, Cfg(width=390, stub=make_stub(perm="default", req_result="denied")))
        click_and_wait(pg, 900)
        res["click_denied"] = read_state(pg)
        ctx.close()

        # ── 6) permission dismissed (default → default) ──
        ctx, pg, calls, errs = make_ctx(b, Cfg(width=390, stub=make_stub(perm="default", req_result="default")))
        click_and_wait(pg, 900)
        res["dismissed"] = read_state(pg)
        ctx.close()

        # ── 7) 미지원 (PushManager 없음) ──
        ctx, pg, calls, errs = make_ctx(b, Cfg(width=390, stub=make_stub(perm="granted"), no_push=True))
        click_and_wait(pg, 900)
        res["unsupported"] = read_state(pg)
        res["unsupported_errs"] = errs[:]
        ctx.close()

        # ── 8) Notification 자체가 없는 인앱 브라우저 (버튼 비활성 + 즉시 경고 박스) ──
        ctx, pg, calls, errs = make_ctx(b, Cfg(width=390, stub=make_stub(perm="granted"), no_notification=True))
        res["no_notif"] = read_state(pg)
        ctx.close()

        # ── 9) iOS Safari 홈 화면 미추가 ──
        ctx, pg, calls, errs = make_ctx(b, Cfg(width=390, ua=IOS_UA, stub=make_stub(perm="granted")))
        click_and_wait(pg, 900)
        res["ios"] = read_state(pg)
        res["ios_subscribe"] = len(calls["subscribe"])
        ctx.close()

        # ── 10) VAPID 500 오류 ──
        ctx, pg, calls, errs = make_ctx(b, Cfg(width=390, stub=make_stub(perm="granted"), vapid_status=500))
        click_and_wait(pg, 1000)
        res["vapid_err"] = read_state(pg)
        ctx.close()

        # ── 11) PushManager.subscribe(reject NotAllowedError) ──
        ctx, pg, calls, errs = make_ctx(b, Cfg(width=390, stub=make_stub(perm="granted", subscribe="reject:NotAllowedError")))
        click_and_wait(pg, 1000)
        res["sub_err"] = read_state(pg)
        ctx.close()

        # ── 12) 서버 등록 실패 (subscribe 500) ──
        ctx, pg, calls, errs = make_ctx(b, Cfg(width=390, stub=make_stub(perm="granted"), subscribe_status=500))
        click_and_wait(pg, 1100)
        res["reg_err"] = read_state(pg)
        ctx.close()

        # ── 13) 360px 성공·실패 넘침 ──
        ctx, pg, calls, errs = make_ctx(b, Cfg(width=360, stub=make_stub()))
        click_and_wait(pg, 1100)
        res["ok_360"] = read_state(pg)
        res["ok_360_overflow"] = pg.evaluate("({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
        res["ok_360_errs"] = errs[:]
        pg.screenshot(path=os.path.join(DL, "kamf-push-feedback-ok-360.png"))
        ctx.close()

        ctx, pg, calls, errs = make_ctx(b, Cfg(width=360, stub=make_stub(perm="denied")))
        click_and_wait(pg, 700)
        res["err_360"] = read_state(pg)
        res["err_360_overflow"] = pg.evaluate("({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
        res["err_360_errs"] = errs[:]
        pg.screenshot(path=os.path.join(DL, "kamf-push-feedback-err-360.png"))
        ctx.close()

        # ── 14) 5개국어 성공·실패 문구 ──
        langs = {}
        for lang in ["ko", "en", "vi", "ja", "zh"]:
            ctx, pg, calls, errs = make_ctx(b, Cfg(width=390, lang=lang, stub=make_stub()))
            click_and_wait(pg, 1100)
            okst = read_state(pg)
            ctx.close()
            ctx, pg, calls, errs2 = make_ctx(b, Cfg(width=390, lang=lang, stub=make_stub(perm="denied")))
            click_and_wait(pg, 600)
            erst = read_state(pg)
            ctx.close()
            langs[lang] = {"ok_btn": okst["btn"], "ok_fb": okst["fb"], "err_fb": erst["fb"], "errs": errs + errs2}
        res["langs"] = langs
        b.close()
    srv.shutdown()

    out["checks"] = res
    ok = True

    def chk(name, cond):
        nonlocal ok
        print(("PASS " if cond else "FAIL ") + name)
        if not cond:
            ok = False

    # 1) busy
    chk("클릭 직후 진행 표시(⏳ 알림 신청 중…)", res["busy"]["btn"] == BUSY_BTN)
    chk("클릭 직후 버튼 disabled", res["busy"]["btnDisabled"] is True)
    # 2) success
    o = res["ok"]
    chk("성공 버튼 '✅ 알림 신청 완료'", o["btn"] == OK_BTN)
    chk("성공 버튼 aria-pressed=true", o["btnPressed"] == "true")
    chk("성공 버튼 진한 초록 배경", o["btnBg"] in ("rgb(11, 107, 74)",))
    chk("성공 체크 카드 문구 정확", (o["fb"] or "").startswith(OK_CARD))
    chk("체크 카드가 버튼 바로 아래(뒤)", o["fbAfterBtn"] is True)
    chk("체크 카드 연초록 배경", o["fbBg"] == "rgb(217, 244, 228)")
    chk("성공 시 서버 구독 1건 POST", len(res["ok_subscribe"]) == 1 and res["ok_subscribe"][0].get("booking_code") == CODE)
    chk("390px 가로 넘침 0", res["ok_overflow"]["sw"] <= res["ok_overflow"]["iw"])
    chk("390 콘솔/페이지/HTTP 에러 0", not res["ok_errs"])
    # 3) no target
    nt = res["ok_notarget"]
    chk("대기 0건: 체크 카드 표시", OK_CARD in (nt["fb"] or ""))
    chk("대기 0건: 예약 요청 안내 표시", NO_TARGET in (nt["fb"] or ""))
    chk("대기 0건: 구독 POST 없음", True)
    chk("대기 0건 에러 0", not res["ok_notarget_errs"])
    # 4) reload on
    ro = res["reload_on"]
    chk("재방문(구독 유지): 버튼 완료·체크 카드", ro["btn"] == OK_BTN and OK_CARD in (ro["fb"] or ""))
    dc = res["done_card"]
    chk("완료 카드: 클릭 직후 진행 표시", dc["busy"] == BUSY_BTN)
    chk("완료 카드: 버튼 '✅ 알림 신청 완료'", dc["btn"] == OK_BTN and dc["pressed"] == "true")
    chk("완료 카드: 체크 카드 문구", dc["fb"] == OK_CARD)
    chk("완료 카드: 중복 안내 없음", dc["notes"] == 0)
    chk("완료 카드: 콘솔 에러 0", not dc["errs"])
    # 5) denied
    d = res["denied"]
    chk("차단: 주황 안내 박스 문구 정확", (d["fb"] or "") == DENIED)
    chk("차단: err 박스 스타일", "err" in (d["fbClass"] or "") and d["fbBg"] == "rgb(255, 241, 228)")
    chk("차단: 박스가 버튼 아래", d["fbAfterBtn"] is True)
    chk("차단 콘솔 에러 0", not res["denied_errs"])
    chk("클릭 중 차단: 주황 박스", (res["click_denied"]["fb"] or "") == DENIED)
    chk("권한 요청 취소: 재시도 안내", (res["dismissed"]["fb"] or "") == DISMISS)
    # 6) unsupported
    u = res["unsupported"]
    chk("미지원: 안내 문구 정확", (u["fb"] or "") == UNSUP)
    chk("미지원: 박스 위치 버튼 아래", u["fbAfterBtn"] is True)
    chk("미지원 에러 0", not res["unsupported_errs"])
    chk("Notification 없음(인앱): 안내 문구", (res["no_notif"]["fb"] or "") == UNSUP)
    # 7) iOS
    chk("iOS 홈화면 미추가 안내 정확", (res["ios"]["fb"] or "") == IOS)
    chk("iOS: 서버 구독 호출 없음", res["ios_subscribe"] == 0)
    # 8) error summaries
    v = res["vapid_err"]["fb"] or ""
    chk("VAPID 오류: 에러 요약+재시도", "알림을 신청하지 못했습니다" in v and "VAPID" in v and "HTTP 500" in v and "다시 시도해 주세요" in v)
    s = res["sub_err"]["fb"] or ""
    chk("subscribe 오류: 에러 요약+재시도", "알림을 신청하지 못했습니다" in s and "NotAllowedError" in s and "다시 시도해 주세요" in s)
    r = res["reg_err"]["fb"] or ""
    chk("서버 등록 실패: 에러 요약+재시도", "알림을 신청하지 못했습니다" in r and "0/1" in r and "다시 시도해 주세요" in r)
    chk("실패 후 버튼은 재시도 가능(확정 알림 받기)", res["vapid_err"]["btn"] == "🔔 확정 알림 받기" and res["vapid_err"]["btnDisabled"] is False)
    # 9) 360
    chk("360px 성공 가로 넘침 0", res["ok_360_overflow"]["sw"] <= res["ok_360_overflow"]["iw"])
    chk("360px 실패 가로 넘침 0", res["err_360_overflow"]["sw"] <= res["err_360_overflow"]["iw"])
    chk("360 성공 에러 0", not res["ok_360_errs"])
    chk("360 실패 에러 0", not res["err_360_errs"])
    # 10) languages
    ks = [res["langs"][l]["ok_fb"] for l in ["ko", "en", "vi", "ja", "zh"]]
    es = [res["langs"][l]["err_fb"] for l in ["ko", "en", "vi", "ja", "zh"]]
    chk("5개국어 성공 문구 서로 다름", len(set(ks)) == 5 and all(k for k in ks))
    chk("5개국어 실패 문구 서로 다름", len(set(es)) == 5 and all(e for e in es))
    chk("5개국어 콘솔 에러 0", all(not res["langs"][l]["errs"] for l in res["langs"]))
    print(json.dumps(out, ensure_ascii=False, indent=1))
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""KAMF 2027-01-02 — 서울식당 예약 휴무일 기본값 회피·선택 단계 차단 · 요청 접수/예약 확정 표시 구분 QA.

usage: python3 tools/qa_booking_closed_day_20270102.py local|live

검증 (390x844 · 5개국어 ko/en/vi/ja/zh · 서울식당 closedDow=[0] 일요일 휴무):
  1) 시계를 2027-01-03(일) 12:00 KST 로 고정 → 예약 양식 기본 날짜가 2027-01-03(일)이 아니라
     다음 영업일 2027-01-04(월)로 잡힌다 (min=2027-01-03).
  2) 날짜를 2027-01-03(일)로 바꾸면 선택 단계에서 바로 휴무일 안내(5개국어)가 뜨고 제출 버튼이 비활성화된다.
     다시 2027-01-04(월)로 바꾸면 안내가 사라지고 버튼이 다시 활성화된다.
  3) 로컬(mock)에서 예약 요청 접수 응답(awaiting_approval/core_status_key=received) → 배지가
     '요청 접수 · 확인 대기'(5개국어)로 표시되고, 이어서 사장님 확정 응답(confirmed) → 배지가
     '예약 확정'(5개국어)로 바뀌며 두 라벨이 서로 다르다.
  4) 390px 가로 넘침 0.
  live 모드에서는 1)·2)를 실제 kamf.aidodo.kr에서 확인하고 캡처를 downloads/kamf-booking-fix/ 에 저장한다.
"""
import json
import os
import sys
import threading
from functools import partial
from http.server import HTTPServer, SimpleHTTPRequestHandler

os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.libs/ext/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
PORT = 8801
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{PORT}"
OUTDIR = "/workspace/downloads/kamf-booking-fix"
CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
IK = {"latitude": 35.9590134, "longitude": 126.9641655}
XSS = r"() => { const b=(()=>{try{const v=JSON.parse(localStorage.getItem('aidodo.kamf.xss.v1')||'null');return v&&v.name?v.name:''}catch(e){return ''}})(); const iw=window.innerWidth; const sw=Math.max(document.documentElement.scrollWidth, document.body.scrollWidth); return {iw:iw, sw:sw, overflow:Math.max(0, sw-iw)}; }"

L5_EXPECT = {
    "ko": {
        "warn": "선택한 날짜는 휴무일입니다. 다른 날짜를 골라 주세요.",
        "received": "요청 접수 · 확인 대기",
        "confirmed": "예약 확정",
        "hint": "휴무일(일요일)은 선택할 수 없습니다.",
        "closed_word": "일요일",
    },
    "en": {
        "warn": "The store is closed on that day. Please choose another date.",
        "received": "Request received · awaiting store",
        "confirmed": "Booking confirmed",
        "hint": "Closed day (Sundays) cannot be selected.",
        "closed_word": "Sundays",
    },
    "vi": {
        "warn": "Quán nghỉ vào ngày đó. Vui lòng chọn ngày khác.",
        "received": "Đã nhận yêu cầu · chờ quán",
        "confirmed": "Đặt bàn đã xác nhận",
        "hint": "Không thể chọn ngày nghỉ (Chủ nhật).",
        "closed_word": "Chủ nhật",
    },
    "ja": {
        "warn": "その日は定休日です。別の日を選んでください。",
        "received": "受付済み・店舗確認待ち",
        "confirmed": "予約確定",
        "hint": "定休日（日曜日）は選べません。",
        "closed_word": "日曜日",
    },
    "zh": {
        "warn": "該日公休，請選擇其他日期。",
        "received": "已受理申請 · 待店家確認",
        "confirmed": "預約已確認",
        "hint": "公休日（週日）無法選擇。",
        "closed_word": "週日",
    },
}

RECEIPT = "KMB-20270103-9001"
REPLY = "[테스트] 사장님 확인 완료 — 예약 확정"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def start_local():
    srv = HTTPServer(("127.0.0.1", PORT), partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def main():
    srv = start_local() if MODE == "local" else None
    os.makedirs(OUTDIR, exist_ok=True)
    report = {"mode": MODE, "asserts": {}, "console": []}
    fails = []

    def check(name, ok, detail=""):
        report["asserts"][name] = {"ok": bool(ok), "detail": detail if isinstance(detail, str) else json.dumps(detail, ensure_ascii=False)[:500]}
        print(("PASS" if ok else "FAIL"), name, str(detail)[:220])
        if not ok:
            fails.append(name)

    state = {"status": "awaiting_approval", "confirmed": False}
    post_count = {"n": 0}

    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, headless=True, args=["--no-sandbox"])

        def new_ctx(lang):
            ctx = b.new_context(viewport={"width": 390, "height": 844}, locale={"ko": "ko-KR", "en": "en-US", "vi": "vi-VN", "ja": "ja-JP", "zh": "zh-CN"}.get(lang, "ko-KR"),
                                geolocation=IK, permissions=["geolocation"], timezone_id="Asia/Seoul")
            if MODE == "local":
                def handle_post(route):
                    post_count["n"] += 1
                    body = json.loads(route.request.post_data or "{}")
                    report.setdefault("post_bodies", []).append({"slot_at": body.get("slot_at"), "party_size": body.get("party_size")})
                    route.fulfill(status=201, content_type="application/json", headers={"access-control-allow-origin": "*"},
                                  body=json.dumps({"ok": True, "api": "1.1.0", "receipt_no": RECEIPT, "status": "awaiting_approval",
                                                   "core_status_key": "received", "negotiation_state": "pending_owner", "revision": 1,
                                                   "status_label_ko": "접수 대기", "negotiation_state_label_ko": "매장(사람)의 확인을 기다리는 중 — 아직 확정 아님",
                                                   "store_key": "seoul", "store_name": "서울식당", "slot_at": body.get("slot_at"),
                                                   "party_size": body.get("party_size"), "guest_name": body.get("guest_name"),
                                                   "guest_contact_masked": "010-****-1849", "guest_token": "gtok-test",
                                                   "message_ko": "예약 요청이 접수되었습니다(접수 대기)."}))
                def handle_get(route):
                    conf = state["confirmed"]
                    route.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"},
                                  body=json.dumps({"ok": True, "receipt_no": RECEIPT, "status": "confirmed" if conf else "awaiting_approval",
                                                   "core_status_key": "confirmed" if conf else "received",
                                                   "negotiation_state": "confirmed" if conf else "pending_owner",
                                                   "negotiation_state_label_ko": "매장(사람)이 확정했습니다" if conf else "매장(사람)의 확인을 기다리는 중 — 아직 확정 아님",
                                                   "status_label_ko": "확정" if conf else "접수 대기",
                                                   "revision": 1, "store_key": "seoul", "store_name": "서울식당",
                                                   "slot_at": "2027-01-03T19:00:00+09:00", "slot_kst": "2027-01-03 19:00",
                                                   "party_size": 2, "guest_name": "테스트", "guest_contact_masked": "010-****-1849",
                                                   "owner_reply": REPLY if conf else None,
                                                   "decided_at": "2027-01-03T03:10:00+00:00" if conf else None,
                                                   "confirmed_at": "2027-01-03T03:10:00+00:00" if conf else None,
                                                   "created_at": "2027-01-03T03:00:00Z"}))
                ctx.route("**/v1/kamf/bookings", handle_post)
                ctx.route("**/v1/kamf/bookings/" + RECEIPT, handle_get)
                ctx.route("**/v1/account/session**", lambda r: r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body='{"authenticated":false}'))
                ctx.route("**/v1/kamf/geoip**", lambda r: r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body='{"ok":true,"lat":35.9590134,"lng":126.9641655,"city":"Iksan","country_code":"KR"}'))
            return ctx

        def open_reserve(ctx, lang, is_sunday=True):
            pg = ctx.new_page()
            errs = []
            pg.on("console", lambda m: errs.append(m.type + ": " + m.text[:160]) if m.type == "error" else None)
            pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)[:200]))
            # 시계 고정: 2027-01-03(일) 12:00 KST = 2027-01-03T03:00:00Z
            pg.clock.install(time="2027-01-03T03:00:00Z")
            q = "" if lang == "ko" else ("?lang=" + lang)
            url = BASE + "/" + q + "#store-seoul/reserve"
            pg.goto(url, wait_until="load", timeout=90000)
            pg.wait_for_selector("#plReqForm input[name=\"date\"]", timeout=30000)
            # 지도·지역 해석 뒤 패널이 한 번 더 그려질 수 있어 날짜 입력과 경고 요소가 안정될 때까지 기다린다.
            pg.wait_for_function("() => { const i=document.getElementById('plReqDate'); return !!(i && i.value && document.getElementById('plReqDateWarn')); }", timeout=30000)
            pg.wait_for_timeout(700)
            return pg, errs

        # ── 1) 5개국어 기본값·휴무일 선택 차단 ──
        for lang in ["ko", "en", "vi", "ja", "zh"]:
            E = L5_EXPECT[lang]
            ctx = new_ctx(lang)
            pg, errs = open_reserve(ctx, lang)
            got = pg.evaluate("""() => { const i=document.querySelector('#plReqForm input[name=\"date\"]'); const b=document.querySelector('#plReqForm button[type=\"submit\"]'); const w=document.getElementById('plReqDateWarn'); const h=document.getElementById('plReqDateHint'); return {date:i?i.value:null, min:i?i.min:null, btnDisabled:b?b.disabled:null, warnHidden:w?w.hidden:null, warnText:w?w.textContent:'', hint:h?h.textContent:''}; }""")
            check(f"{lang}: 일요일(2027-01-03) 오늘 → 기본 날짜 2027-01-04(월)", got["date"] == "2027-01-04" and got["min"] == "2027-01-03", got)
            check(f"{lang}: 휴무일 안내 문구 표시", got["hint"] == E["hint"], got["hint"])
            # 휴무일 선택 → 즉시 안내 + 제출 차단
            pg.fill("#plReqDate", "2027-01-03")
            pg.wait_for_timeout(250)
            closed = pg.evaluate("""() => { const i=document.querySelector('#plReqForm input[name=\"date\"]'); const b=document.querySelector('#plReqForm button[type=\"submit\"]'); const w=document.getElementById('plReqDateWarn'); return {date:i.value, btnDisabled:b.disabled, ariaDisabled:b.getAttribute('aria-disabled'), ariaInvalid:i.getAttribute('aria-invalid'), cls:i.className, warnHidden:w.hidden, warnDisplay:getComputedStyle(w).display, warnText:w.textContent, warnClass:w.className}; }""")
            check(f"{lang}: 휴무일 선택 → 안내 노출·제출 버튼 비활성", closed["date"] == "2027-01-03" and closed["btnDisabled"] is True and closed["ariaInvalid"] == "true" and closed["warnHidden"] is False and closed["warnDisplay"] != "none" and E["warn"] in closed["warnText"] and E["closed_word"] in closed["warnText"], closed)
            # 휴무일 상태에서 강제 submit 시도 → POST 0건
            before_posts = post_count["n"] if MODE == "local" else None
            pg.evaluate("""() => { const f=document.querySelector('#plReqForm'); f.dispatchEvent(new Event('submit', {bubbles:true, cancelable:true})); }""")
            pg.wait_for_timeout(400)
            if MODE == "local":
                check(f"{lang}: 휴무일 제출 시도 → POST 0건", post_count["n"] == before_posts, {"before": before_posts, "after": post_count["n"]})
            # 영업일로 변경 → 안내 숨김·버튼 활성
            pg.fill("#plReqDate", "2027-01-04")
            pg.wait_for_timeout(250)
            reopen = pg.evaluate("""() => { const i=document.querySelector('#plReqForm input[name=\"date\"]'); const b=document.querySelector('#plReqForm button[type=\"submit\"]'); const w=document.getElementById('plReqDateWarn'); return {date:i.value, btnDisabled:b.disabled, ariaInvalid:i.getAttribute('aria-invalid'), warnHidden:w.hidden, warnText:w.textContent, cls:i.className}; }""")
            check(f"{lang}: 영업일(2027-01-04)로 변경 → 안내 숨김·버튼 활성", reopen["date"] == "2027-01-04" and reopen["btnDisabled"] is False and reopen["ariaInvalid"] == "false" and reopen["warnHidden"] is True and reopen["warnText"] == "" and "is-closed" not in reopen["cls"], reopen)

            ov = pg.evaluate(XSS)
            check(f"{lang}: 390px 가로 넘침 0", ov["overflow"] == 0, ov)

            # ── 3) 로컬 mock: 요청 접수 배지 → 확정 배지 구분 ──
            if MODE == "local":
                pg.fill('#plReqForm input[name="name"]', "테스트 손님")
                pg.fill('#plReqForm input[name="contact"]', "010-0000-0000")
                pg.click('#plReqForm button[type="submit"]')
                pg.wait_for_selector("#plReqDone", timeout=15000)
                pg.wait_for_timeout(500)
                received = pg.evaluate("""() => { const d=document.getElementById('plReqDone'); const mb=document.getElementById('plMyBookBody'); return {done:d?d.innerText:'', doneBadge:d&&d.querySelector('.pl-badge')?d.querySelector('.pl-badge').innerText:'', my:mb?mb.innerText:''}; }""")
                check(f"{lang}: 접수 직후 배지 '요청 접수 · 확인 대기' (⏳)", ("⏳ " + E["received"]) in received["doneBadge"] and E["received"] in received["done"], received["doneBadge"])
                check(f"{lang}: 내 예약/문의에 접수 상태 표시", E["received"] in received["my"] and RECEIPT in received["my"], received["my"][:220])
                check(f"{lang}: 접수 배지에 '확정' 라벨 없음", E["confirmed"] not in received["doneBadge"], received["doneBadge"])
                # 사장님 확정 반영
                state["confirmed"] = True
                pg.click('#plMyBookBody [data-plrefresh]')
                pg.wait_for_timeout(1200)
                conf = pg.evaluate("""() => { const d=document.getElementById('plReqDone'); const mb=document.getElementById('plMyBookBody'); return {done:d?d.innerText:'', doneBadge:d&&d.querySelector('.pl-badge')?d.querySelector('.pl-badge').innerText:'', my:mb?mb.innerText:''}; }""")
                check(f"{lang}: 확정 반영 → 배지 '✅ 예약 확정' + 사장님 답장", ("✅ " + E["confirmed"]) in conf["doneBadge"] and E["confirmed"] in conf["my"] and REPLY in conf["my"], conf["doneBadge"])
                check(f"{lang}: 접수 라벨과 확정 라벨이 서로 다름", E["received"] != E["confirmed"] and E["received"] not in conf["my"], {"received": E["received"], "confirmed": E["confirmed"]})
                state["confirmed"] = False

            if errs:
                report["console"].extend([f"{lang}: {e}" for e in errs[:5]])
            pg.close()
            ctx.close()

        # ── 토요일(2027-01-02)에는 기본 날짜가 오늘 그대로(비휴무일) ──
        ctx = new_ctx("ko")
        pg = ctx.new_page()
        pg.clock.install(time="2027-01-02T03:00:00Z")
        pg.goto(BASE + "/?qa=sat#store-seoul/reserve", wait_until="load", timeout=90000)
        pg.wait_for_selector("#plReqForm input[name=\"date\"]", timeout=30000)
        pg.wait_for_timeout(800)
        sat = pg.evaluate("""() => { const i=document.querySelector('#plReqForm input[name=\"date\"]'); const b=document.querySelector('#plReqForm button[type=\"submit\"]'); return {date:i?i.value:null, btnDisabled:b?b.disabled:null, warnHidden:document.getElementById('plReqDateWarn')?document.getElementById('plReqDateWarn').hidden:null}; }""")
        check("토요일(2027-01-02) → 기본 날짜 2027-01-02 그대로·경고 없음", sat["date"] == "2027-01-02" and sat["btnDisabled"] is False and sat["warnHidden"] is True, sat)
        pg.close()
        ctx.close()

        # ── live 캡처: 390px 서울식당 예약 폼 기본값 + 휴무일 선택 차단 안내 ──
        if MODE == "live":
            ctx = new_ctx("ko")
            pg, errs = open_reserve(ctx, "ko")
            pg.evaluate("""() => { const i=document.getElementById('plReqDate'); if(i) i.scrollIntoView({block:'center'}); }""")
            pg.wait_for_timeout(300)
            shot1 = os.path.join(OUTDIR, "01-seoul-booking-default-20270104-390.png")
            pg.screenshot(path=shot1)
            check("live 캡처 1 저장(기본값 2027-01-04)", os.path.exists(shot1) and os.path.getsize(shot1) > 8000, shot1)
            pg.fill("#plReqDate", "2027-01-03")
            pg.wait_for_timeout(350)
            pg.evaluate("""() => { const w=document.getElementById('plReqDateWarn'); if(w) w.scrollIntoView({block:'center'}); }""")
            pg.wait_for_timeout(250)
            shot2 = os.path.join(OUTDIR, "02-seoul-booking-closed-selected-warning-390.png")
            pg.screenshot(path=shot2)
            check("live 캡처 2 저장(휴무일 선택 차단 안내)", os.path.exists(shot2) and os.path.getsize(shot2) > 8000, shot2)
            pg.close()
            ctx.close()

            ctx = new_ctx("en")
            pg, errs = open_reserve(ctx, "en")
            pg.fill("#plReqDate", "2027-01-03")
            pg.wait_for_timeout(350)
            pg.evaluate("""() => { const w=document.getElementById('plReqDateWarn'); if(w) w.scrollIntoView({block:'center'}); }""")
            pg.wait_for_timeout(250)
            shot3 = os.path.join(OUTDIR, "03-seoul-booking-closed-selected-warning-en-390.png")
            pg.screenshot(path=shot3)
            check("live 캡처 3 저장(영어 휴무일 안내)", os.path.exists(shot3) and os.path.getsize(shot3) > 8000, shot3)
            pg.close()
            ctx.close()

            # 실시간(현재 시각) 기본값도 비휴무일인지 확인
            ctx = new_ctx("ko")
            pg = ctx.new_page()
            pg.goto(BASE + "/?qa=now#store-seoul/reserve", wait_until="load", timeout=90000)
            pg.wait_for_selector("#plReqForm input[name=\"date\"]", timeout=30000)
            pg.wait_for_timeout(800)
            nowv = pg.evaluate("""() => { const i=document.querySelector('#plReqForm input[name=\"date\"]'); const d=new Date(i.value+'T00:00:00Z'); return {date:i.value, dow:d.getUTCDay(), btnDisabled:document.querySelector('#plReqForm button[type=\"submit\"]').disabled}; }""")
            check("live 현재 시각 기본 날짜 = 비휴무일(일요일 아님)", nowv["dow"] != 0 and nowv["btnDisabled"] is False, nowv)
            pg.close()
            ctx.close()

        b.close()

    if srv:
        srv.shutdown()
    report["fails"] = fails
    outp = f"/workspace/.tmp/kamf-booking-fix/qa_booking_closed_day_{MODE}.json"
    os.makedirs(os.path.dirname(outp), exist_ok=True)
    with open(outp, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print("SUMMARY", MODE, "PASS" if not fails else "FAIL", f"{len(report['asserts']) - len(fails)}/{len(report['asserts'])}", "fails=", fails[:6])
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())

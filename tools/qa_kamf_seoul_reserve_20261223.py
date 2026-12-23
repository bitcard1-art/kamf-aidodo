#!/usr/bin/env python3
"""KAMF 2026-12-23 — 서울식당 예약 탭 360px 잘림·문구·접수 완료 카드·내 예약/문의·확정 상태·1차 웹 알림 QA.

usage: python3 tools/qa_kamf_seoul_reserve_20261223.py local|live [port]

검증 (360x800 · ko-KR · GPS 익산):
 1) 가로 넘침 0 (documentElement.scrollWidth <= innerWidth, 잘림 요소 0)
 2) 예약 AI 답변 문구: "단체석이 있고(인원은 매장 확인 필요), 2층 야외 루프탑 자리도 있습니다." · 5개국어 확인
 3) 예약 접수(201) → 초록 완료 카드(접수번호·요약·매장 확인 대기·새 예약 요청하기) + [내 예약/문의] 즉시 표시
 4) 접수 직후 AI 답변: "예약 요청이 접수되었습니다(매장 확인 대기) (KMB-…)" — 인원·날짜·시간 되묻기 없음
 5) 상태 새로고침 → ✅ 예약 확정 배지 + 사장님 답장 + 1차 웹 알림(Notification) 발송
 6) 스크린샷: downloads/kamf-seoul-fix-360.png · downloads/kamf-seoul-confirmed-360.png (live)
"""
import json, os, sys, threading, urllib.request
from functools import partial
from http.server import HTTPServer, SimpleHTTPRequestHandler

os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.libs/ext/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8796
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{PORT}"
SHOT1 = "/workspace/downloads/kamf-seoul-fix-360.png" if MODE == "live" else "/workspace/.tmp/kamf_fix/kamf-seoul-fix-360-local.png"
SHOT2 = "/workspace/downloads/kamf-seoul-confirmed-360.png" if MODE == "live" else "/workspace/.tmp/kamf_fix/kamf-seoul-confirmed-360-local.png"
IK = {"latitude": 35.9590134, "longitude": 126.9641655}
RECEIPT = "KMB-20261225-4077"
REPLY = "[테스트 시연 · 사장님 답장] 예약 확인되었습니다! 요청하신 1층 안쪽 자리로 준비해 드리겠습니다. 변경 사항이 있으면 0507-1340-2450으로 연락 주세요."


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def start_local():
    srv = HTTPServer(("127.0.0.1", PORT), partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


NOTIF_STUB = """() => {
  window.__notifs = [];
  window.__notifPerm = 'default';
  class FakeNotification {
    constructor(title, opts) { window.__notifs.push({ title: title, body: (opts && opts.body) || '', tag: (opts && opts.tag) || '' }); }
    static get permission() { return window.__notifPerm; }
    static requestPermission() { window.__notifPerm = 'granted'; return Promise.resolve('granted'); }
  }
  window.Notification = FakeNotification;
}"""

OVERFLOW_JS = """() => {
  const skipIds = ['skipLink'];
  const iw = window.innerWidth;
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  const bad = [];
  const inScroller = (el) => { let p = el.parentElement; while (p && p !== document.body) { const c = getComputedStyle(p); if (c.overflowX === 'auto' || c.overflowX === 'scroll') return true; p = p.parentElement; } return false; };
  document.querySelectorAll('body *').forEach(el => {
    if (skipIds.indexOf(el.id) >= 0) return;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.right > iw + 0.5 && r.left > -1 && !inScroller(el)) {
      bad.push({kind:'clip', tag:el.tagName, cls:String(el.className||'').slice(0,60), right:Math.round(r.right*10)/10, w:Math.round(r.width*10)/10, txt:(el.textContent||'').trim().slice(0,50)});
    }
    if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== 'auto' && cs.overflowX !== 'scroll' && cs.overflowX !== 'hidden' && cs.overflowX !== 'clip') {
      bad.push({kind:'scroll', tag:el.tagName, cls:String(el.className||'').slice(0,60), sw:el.scrollWidth, cw:el.clientWidth, txt:(el.textContent||'').trim().slice(0,50)});
    }
  });
  return { iw: iw, sw: sw, overflow: Math.max(0, sw - iw), bad: bad.slice(0, 12) };
}"""


def main():
    srv = start_local() if MODE == "local" else None
    report = {"mode": MODE, "asserts": {}, "console": []}
    fails = []

    def check(name, ok, detail=""):
        report["asserts"][name] = {"ok": bool(ok), "detail": detail if isinstance(detail, str) else json.dumps(detail, ensure_ascii=False)[:400]}
        print(("PASS" if ok else "FAIL"), name, str(detail)[:240])
        if not ok:
            fails.append(name)

    state = {"status": "awaiting_approval"}

    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 360, "height": 800}, locale="ko-KR", geolocation=IK, permissions=["geolocation"])
        def handle_post(route):
            req = route.request
            body = json.loads(req.post_data or "{}")
            report["post_body"] = body
            route.fulfill(status=201, content_type="application/json", headers={"access-control-allow-origin": "*"},
                          body=json.dumps({"ok": True, "api": "1.1.0", "receipt_no": RECEIPT, "status": "awaiting_approval",
                                           "store_key": "서울식당", "store_name": "서울식당", "slot_at": body.get("slot_at") or "2026-12-25T19:00:00+09:00",
                                           "party_size": body.get("party_size") or 2, "guest_name": body.get("guest_name") or "이영도",
                                           "guest_contact_masked": "010-****-1849", "note": body.get("note"),
                                           "owner_reply": None, "confirmed_at": None, "created_at": "2026-12-23T03:49:14Z",
                                           "message_ko": "예약 요청이 접수되었습니다(매장 확인 대기). 확정은 매장(사람)의 확인으로만 이루어집니다."}))
        if MODE == "local":
            def handle_get(route):
                route.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"},
                              body=json.dumps({"ok": True, "api": "1.1.0", "receipt_no": RECEIPT, "status": state["status"],
                                               "status_label_ko": "예약 확정" if state["status"] == "confirmed" else "매장 확인 대기",
                                               "store_key": "서울식당", "store_name": "서울식당", "slot_at": "2026-12-25T19:00:00+09:00",
                                               "slot_kst": "2026-12-25 19:00", "party_size": 2, "guest_name": "이영도",
                                               "guest_contact_masked": "010-****-1849", "note": "1층 안쪽",
                                               "owner_reply": REPLY if state["status"] == "confirmed" else None,
                                               "decided_at": "2026-12-23T04:01:14.23+00:00" if state["status"] == "confirmed" else None,
                                               "confirmed_at": "2026-12-23T04:01:14.23+00:00" if state["status"] == "confirmed" else None,
                                               "created_at": "2026-12-23T03:49:14Z"}))
            ctx.route("**/v1/kamf/bookings/" + RECEIPT, handle_get)
            ctx.route("**/v1/account/session**", lambda r: r.fulfill(status=200, content_type="application/json",
                      headers={"access-control-allow-origin": "*"}, body='{"authenticated":false}'))
            ctx.route("**/v1/kamf/geoip**", lambda r: r.fulfill(status=200, content_type="application/json",
                      headers={"access-control-allow-origin": "*"}, body='{"ok":true,"lat":35.9590134,"lng":126.9641655,"city":"Iksan","country_code":"KR"}'))
        # 예약 접수(POST)는 실제 서버 기록을 늘리지 않도록 두 모드 모두 가로채 201 을 돌려준다.
        # 상태 조회(GET /v1/kamf/bookings/:code)는 live 에서 실제 api.aidodo.kr 를 그대로 조회한다.
        ctx.route("**/v1/kamf/bookings", handle_post)
        ctx.add_init_script("(" + NOTIF_STUB + ")()")
        pg = ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append(m.type + ": " + m.text[:200]) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)[:300]))

        pg.goto(BASE + "/#store-seoul/reserve", wait_until="load", timeout=90000)
        pg.wait_for_timeout(2600)

        ov0 = pg.evaluate(OVERFLOW_JS)
        report["overflow_initial"] = ov0
        check("overflow-0-initial", ov0["overflow"] == 0 and not ov0["bad"], json.dumps(ov0, ensure_ascii=False))

        # 2) 예약 AI 답변 문구
        pg.click('.pl-chips .pl-chip[data-plchip="reserve"]')
        pg.wait_for_timeout(900)
        bubble = pg.evaluate("""() => { const l=[...document.querySelectorAll('[data-pl-log="reserve"] .pl-bubble')]; return l.length?l[l.length-1].textContent:''; }""")
        report["reserve_bubble"] = bubble
        check("wording-fixed", "단체석이 있고(인원은 매장 확인 필요), 2층 야외 루프탑 자리도 있습니다." in bubble, bubble[:240])
        check("wording-old-gone", "있음 · 인원은 매장 확인 필요 가능하고" not in bubble, "")
        check("wording-no-ask-before-receipt", "인원·날짜·시간을 알려 주시면 문의 내용을 정리해 드릴게요." in bubble, "")

        ov1 = pg.evaluate(OVERFLOW_JS)
        report["overflow_after_chip"] = ov1
        check("overflow-0-after-chip", ov1["overflow"] == 0 and not ov1["bad"], json.dumps(ov1, ensure_ascii=False))
        os.makedirs(os.path.dirname(SHOT1), exist_ok=True)
        pg.evaluate("()=>{const c=document.querySelector('.pl-chat'); if(c) window.scrollTo(0, c.getBoundingClientRect().top + window.scrollY - 70);}")
        pg.wait_for_timeout(250)
        pg.screenshot(path=SHOT1)
        check("shot-fix-saved", os.path.exists(SHOT1) and os.path.getsize(SHOT1) > 8000, SHOT1)

        # 3) 예약 접수
        pg.evaluate("()=>window.scrollTo(0,0)")
        pg.fill('#plReqForm input[name="name"]', "이영도")
        pg.fill('#plReqForm input[name="contact"]', "010-6360-1849")
        pg.select_option('#plReqForm select[name="people"]', "2")
        pg.fill('#plReqForm textarea[name="memo"]', "1층 안쪽")
        pg.click('#plReqForm button[type="submit"]')
        pg.wait_for_timeout(1800)
        done = pg.evaluate("""() => { const d=document.getElementById('plReqDone'); const f=document.getElementById('plReqForm'); return d ? {text:d.innerText, visible:d.getBoundingClientRect().height>0, formHidden: f.hidden, formVisible: f.getBoundingClientRect().height>0} : null; }""")
        report["done_card"] = (done or {}).get("text", "")[:500] if done else None
        check("done-card-visible", bool(done and done["visible"]), (done or {}).get("text", "")[:200])
        dt = (done or {}).get("text", "")
        for need in ("예약 요청이 접수되었습니다", RECEIPT, "1층 안쪽", "매장 확인 대기", "새 예약 요청하기", "확정 알림 받기"):
            check("done-card:" + need, need in dt, "")
        check("form-hidden-after-done", bool(done and done["formHidden"] and not done["formVisible"]), json.dumps({"hidden": done and done.get("formHidden"), "visible": done and done.get("formVisible")}))
        myb = pg.evaluate("""() => { const s=document.getElementById('plMyBook'); const sec=document.getElementById('plMyBookBody'); return {exists:!!s, text: sec?sec.innerText:'', top: s?s.getBoundingClientRect().top:null, scrollY: window.scrollY}; }""")
        report["mybook"] = (myb.get("text") or "")[:500]
        check("mybook-list-shows-entry", RECEIPT in (myb.get("text") or "") and "매장 확인 대기" in (myb.get("text") or ""), (myb.get("text") or "")[:200])
        check("mybook-scrolled-into-view", myb["exists"] and myb["scrollY"] > 100, json.dumps({"scrollY": myb["scrollY"], "top": myb["top"]}))

        # 4) 접수 직후 AI 답변
        pg.wait_for_timeout(700)
        bubble2 = pg.evaluate("""() => { const l=[...document.querySelectorAll('[data-pl-log="reserve"] .pl-bubble')]; return l.slice(-2).map(x=>x.textContent); }""")
        report["receipt_bubble"] = bubble2
        joined = " ".join(bubble2)
        check("ai-reply-receipt", ("예약 요청이 접수되었습니다(매장 확인 대기)" in joined and RECEIPT in joined and "확정 전에는 결제가 없으며" in joined), joined[:240])
        check("ai-reply-no-reask", "인원·날짜·시간을 알려 주시면" not in (bubble2[-1] if bubble2 else ""), "")

        # 1차 웹 알림 켜기
        pg.click('#plMyBookBody [data-plnotif]')
        pg.wait_for_timeout(400)
        notif_btn = pg.evaluate("""() => { const b=document.querySelector('#plMyBookBody [data-plnotif]'); return b?b.innerText:''; }""")
        report["notif_btn_after"] = notif_btn
        check("notif-enabled", "확정 알림 켜짐" in notif_btn, notif_btn)

        ov2 = pg.evaluate(OVERFLOW_JS)
        report["overflow_after_done"] = ov2
        check("overflow-0-after-done", ov2["overflow"] == 0 and not ov2["bad"], json.dumps(ov2, ensure_ascii=False))

        # 5) 상태 확정 → 새로고침 → 배지·답장·알림
        state["status"] = "confirmed"
        pg.click('#plMyBookBody [data-plrefresh]')
        pg.wait_for_timeout(1500)
        myb2 = pg.evaluate("""() => document.getElementById('plMyBookBody').innerText""")
        report["mybook_confirmed"] = myb2[:600]
        check("badge-confirmed", "✅ 예약 확정" in myb2, myb2[:200])
        check("owner-reply-shown", REPLY in myb2, "")
        notifs = pg.evaluate("()=>window.__notifs||[]")
        report["notifications"] = notifs
        check("notification-sent", any(n.get("title") == "서울식당 예약이 확정되었습니다" and RECEIPT in n.get("body", "") and "사장님 답장" in n.get("body", "") for n in notifs), json.dumps(notifs, ensure_ascii=False)[:300])
        done2 = pg.evaluate("""() => { const d=document.getElementById('plReqDone'); return d?d.innerText:''; }""")
        check("done-card-updated-confirmed", "✅ 예약 확정" in done2 and REPLY in done2, done2[:200])

        ov3 = pg.evaluate(OVERFLOW_JS)
        report["overflow_confirmed"] = ov3
        check("overflow-0-confirmed", ov3["overflow"] == 0 and not ov3["bad"], json.dumps(ov3, ensure_ascii=False))

        pg.evaluate("()=>{const s=document.getElementById('plMyBook'); if(s) window.scrollTo(0, s.getBoundingClientRect().top + window.scrollY - 70);}")
        pg.wait_for_timeout(300)
        pg.screenshot(path=SHOT2)
        check("shot-confirmed-saved", os.path.exists(SHOT2) and os.path.getsize(SHOT2) > 8000, SHOT2)

        # 새 예약 요청하기 → 폼 복귀 + 완료 카드 정리
        pg.click('#plReqDone [data-plnewreq]')
        pg.wait_for_timeout(400)
        again = pg.evaluate("""() => { const f=document.getElementById('plReqForm'); const o=document.getElementById('plReqOut'); return {formVisible: f.getBoundingClientRect().height>0, hidden: f.hidden, outLen: (o.innerHTML||'').length}; }""")
        check("new-request-restores-form", again["formVisible"] and not again["hidden"] and again["outLen"] == 0, json.dumps(again))

        # 6) 5개국어 문구 확인 (영어·베트남어·일본어·중국어)
        for lg, need in (("en", "Group seating is available (party size to be confirmed with the store), and there is an outdoor rooftop on 2F."),
                         ("vi", "Có chỗ ngồi nhóm (số người cần hỏi quán) và sân thượng ngoài trời ở tầng 2."),
                         ("ja", "団体席があり（人数は店舗に確認）、2階屋上テラス席もございます。"),
                         ("zh", "有團體座位（人數請洽店家），2 樓也有戶外露台座位。")):
            pg.goto(BASE + "/?lang=" + lg + "#store-seoul/reserve", wait_until="load", timeout=90000)
            pg.wait_for_timeout(1800)
            pg.click('.pl-chips .pl-chip[data-plchip="reserve"]')
            pg.wait_for_timeout(800)
            t = pg.evaluate("""() => { const l=[...document.querySelectorAll('[data-pl-log="reserve"] .pl-bubble')]; return l.length?l[l.length-1].textContent:''; }""")
            check("wording-" + lg, need in t, t[:260])
            ovl = pg.evaluate(OVERFLOW_JS)
            check("overflow-0-" + lg, ovl["overflow"] == 0 and not ovl["bad"], json.dumps(ovl, ensure_ascii=False))

        def clean(e):
            if "fonts" in e or "jsdelivr" in e or "favicon" in e:
                return False
            if MODE == "local" and ("ERR_FAILED" in e or "CORS" in e or "account" in e):
                return False
            return True

        all_errs = [e for e in errs if clean(e)]
        report["console"] = all_errs[:8]
        check("console-errors-0", len(all_errs) == 0, json.dumps(all_errs[:4], ensure_ascii=False))
        ctx.close()
        b.close()
    if srv:
        srv.shutdown()
    report["fails"] = fails
    os.makedirs("/workspace/.tmp/kamf_fix", exist_ok=True)
    out = "/workspace/.tmp/kamf_fix/qa_kamf_seoul_reserve_" + MODE + ".json"
    json.dump(report, open(out, "w"), ensure_ascii=False, indent=1)
    print("REPORT_SAVED", out)
    print("RESULT", "PASS" if not fails else "FAIL", "fails=" + ",".join(fails))
    sys.exit(0 if not fails else 1)


if __name__ == "__main__":
    main()

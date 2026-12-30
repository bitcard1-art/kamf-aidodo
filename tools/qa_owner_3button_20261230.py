#!/usr/bin/env python3
"""KAMF 2026-12-30 — 사장님 예약 3버튼 화면(로컬 mock) + consent '가상 예시' 제거 캡처 검증.

usage: python3 tools/qa_owner_3button_20261230.py

검증:
  A. 모바일 390x844 — 목록(대기·변경 요청·대안 답변 대기·확정·거절·취소) · 다른 시간 제안 폼 열림 · 지난 변경 펼침 · 거절 확인
  B. 데스크톱 1440x900 — 목록 · 다른 시간 제안 폼 열림 · 지난 변경 펼침
  C. 실제 동작(mock) — [확정] POST /decide {decision:confirm}, 변경 요청 건 [확정] {apply_requested_change:true},
     [다른 시간 제안] → POST /propose-alternative {slot_at, party_size, message, request_id}, [거절] → 확인 → {decision:decline}
  D. 390 가로 넘침 0px · JS 콘솔 에러 0 · 금지 문구(rev·TRACE·guest_token·RSI·bitcard1@gmail.com·5업종·통합 로그인) 0
  E. consent/index.html 390 — '가상 예시' 배지·노란 박스 완전 제거 확인 캡처
"""
import copy
import json
import os
import threading
import urllib.parse
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.libs/ext/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OUT = os.path.join(ROOT, "screenshots", "owner-3button-20261230")
CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
PORT = 8791
SITE = "https://kamf.aidodo.kr"
os.makedirs(OUT, exist_ok=True)


class Quiet(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


srv = ThreadingHTTPServer(("127.0.0.1", PORT), Quiet)
threading.Thread(target=srv.serve_forever, daemon=True).start()

ACCOUNT_STUB = r"""
(function(){
  var sess = { authenticated: true, user: { email: 'owner@example.com', role: 'owner', isAdmin: false, name: '도도김밥 사장' }, roles: ['owner'], rolesDetail: [{ code: 'owner' }] };
  window.aidodoAccount = {
    getSession: function(){ return sess; },
    isVerified: function(){ return true; },
    refresh: function(){ return Promise.resolve(sess); },
    logout: function(){ return Promise.resolve(); }
  };
})();
"""


def rv(no, at, actor, action, sb, sa, changes=None, message=None):
    return {"rev": no, "at": at, "actor": actor, "action": action, "state_before": sb, "state_after": sa,
            "changes": changes, "message": message, "request_id": None, "trace_id": "trc_MOCK_" + str(no)}


def mk(code, name, when_kst, party, note, state, revision, revisions,
       requested_change=None, alternative=None, accepted_alternative=None,
       guest_response=None, owner_reply=None, created="2026-12-30T02:00:00+00:00", decided=None,
       room=None, seat=None):
    y, mo, d = when_kst.split(" ")[0].split("-")
    hm = when_kst.split(" ")[1]
    iso = "%s-%s-%sT%s:00+09:00" % (y, mo, d, hm)
    public = "confirmed" if state == "confirmed" else ("declined" if state == "declined" else ("cancelled" if state == "cancelled" else "awaiting_approval"))
    internal = "approved" if state == "confirmed" else ("declined" if state == "declined" else ("expired" if state == "cancelled" else "awaiting_approval"))
    label = {"confirmed": "예약 확정", "declined": "예약 거절", "cancelled": "예약 취소"}.get(state, "매장 확인 대기")
    return {
        "id": "11111111-0000-0000-0000-" + code[-12:].replace("-", ""),
        "booking_id": "bk_" + code[-12:].replace("-", ""),
        "receipt_no": code,
        "trace_id": "trc_MOCK" + code[-4:],
        "status": internal,
        "status_public": public,
        "status_label_ko": label,
        "negotiation_state": state,
        "negotiation_state_label_ko": state,
        "revision": revision,
        "requested_change": requested_change,
        "alternative": alternative,
        "accepted_alternative": accepted_alternative,
        "guest_response": guest_response,
        "revisions": revisions,
        "store_key": "dodo-gimbap",
        "store_name": "도도김밥",
        "slot_at": iso,
        "slot_kst": when_kst,
        "party_size": party,
        "room": room,
        "seat": seat,
        "guest_name": name,
        "guest_contact_masked": "y****@naver.com",
        "note": note,
        "source": "kamf_web",
        "owner_reply": owner_reply,
        "decided_at": decided,
        "created_at": created,
    }


def fresh_bookings():
    b1 = mk("KMB-20261230-8101", "이영도", "2026-12-30 11:00", 2,
            "참치김밥 5개, 소고기김밥 5개 주문합니다. 11시에 픽업할게요.", "pending_owner", 1,
            [rv(1, "2026-12-30T01:40:00+00:00", "guest_web", "created", None, "pending_owner",
                {"slot_at": "2026-12-30T11:00:00+09:00", "slot_kst": "2026-12-30 11:00", "party_size": 2,
                 "note": "참치김밥 5개, 소고기김밥 5개 주문합니다. 11시에 픽업할게요."})],
            created="2026-12-30T01:40:00+00:00")
    b2 = mk("KMB-20261230-8102", "박서연", "2026-12-30 12:00", 2,
            "창가 자리 부탁드려요.", "change_requested", 2,
            [rv(1, "2026-12-30T01:10:00+00:00", "guest_web", "created", None, "pending_owner",
                {"slot_at": "2026-12-30T12:00:00+09:00", "slot_kst": "2026-12-30 12:00", "party_size": 2, "note": "창가 자리 부탁드려요."}),
             rv(2, "2026-12-30T02:05:00+00:00", "guest_ai", "modify_requested", "pending_owner", "change_requested",
                {"slot_at": "2026-12-30T13:00:00+09:00", "slot_kst": "2026-12-30 13:00", "party_size": 4},
                "인원이 2명에서 4명으로 늘었어요. 한 시간 뒤로 옮겨 주세요.")],
            requested_change={"rev": 2, "at": "2026-12-30T02:05:00+00:00", "actor": "guest_ai", "kind": "modify",
                              "changes": {"slot_at": "2026-12-30T13:00:00+09:00", "slot_kst": "2026-12-30 13:00", "party_size": 4},
                              "message": "인원이 2명에서 4명으로 늘었어요. 한 시간 뒤로 옮겨 주세요."},
            created="2026-12-30T01:10:00+00:00")
    b3 = mk("KMB-20261230-8103", "김도현", "2026-12-30 14:00", 3,
            "유아 의자 하나 부탁드립니다.", "alternative_proposed", 3,
            [rv(1, "2026-12-30T00:50:00+00:00", "mcp_kamf", "created", None, "pending_owner",
                {"slot_at": "2026-12-30T14:00:00+09:00", "slot_kst": "2026-12-30 14:00", "party_size": 3, "note": "유아 의자 하나 부탁드립니다."}),
             rv(2, "2026-12-30T01:30:00+00:00", "owner_console", "alternative_proposed", "pending_owner", "alternative_proposed",
                {"slot_at": "2026-12-30T15:00:00+09:00", "slot_kst": "2026-12-30 15:00", "party_size": 3},
                "14시는 만석이에요. 15시 어떠세요?")],
            alternative={"rev": 2, "at": "2026-12-30T01:30:00+00:00", "actor": "owner_console",
                         "changes": {"slot_at": "2026-12-30T15:00:00+09:00", "slot_kst": "2026-12-30 15:00", "party_size": 3},
                         "message": "14시는 만석이에요. 15시 어떠세요?"},
            created="2026-12-30T00:50:00+00:00")
    b4 = mk("KMB-20261230-8104", "최민지", "2026-12-30 18:00", 2,
            "생일 축하하러 갑니다.", "confirmed", 2,
            [rv(1, "2026-12-29T23:00:00+00:00", "guest_web", "created", None, "pending_owner",
                {"slot_at": "2026-12-30T18:00:00+09:00", "slot_kst": "2026-12-30 18:00", "party_size": 2, "note": "생일 축하하러 갑니다."}),
             rv(2, "2026-12-30T00:20:00+00:00", "owner_console", "confirmed", "pending_owner", "confirmed", None, "네, 18시에 뵙겠습니다.")],
            owner_reply="네, 18시에 뵙겠습니다.", decided="2026-12-30T00:20:00+00:00", created="2026-12-29T23:00:00+00:00")
    b5 = mk("KMB-20261229-8105", "정우진", "2026-12-29 19:00", 1,
            "혼자 방문합니다.", "declined", 2,
            [rv(1, "2026-12-29T09:00:00+00:00", "guest_web", "created", None, "pending_owner",
                {"slot_at": "2026-12-29T19:00:00+09:00", "slot_kst": "2026-12-29 19:00", "party_size": 1, "note": "혼자 방문합니다."}),
             rv(2, "2026-12-29T09:30:00+00:00", "owner_console", "declined", "pending_owner", "declined", None, "그 시간은 예약이 마감됐어요.")],
            owner_reply="그 시간은 예약이 마감됐어요.", decided="2026-12-29T09:30:00+00:00", created="2026-12-29T09:00:00+00:00")
    b6 = mk("KMB-20261229-8106", "한지민", "2026-12-29 20:00", 2,
            "", "cancelled", 2,
            [rv(1, "2026-12-29T07:00:00+00:00", "guest_web", "created", None, "pending_owner",
                {"slot_at": "2026-12-29T20:00:00+09:00", "slot_kst": "2026-12-29 20:00", "party_size": 2}),
             rv(2, "2026-12-29T08:00:00+00:00", "guest_ai", "cancel_requested", "pending_owner", "cancelled", None, "일정이 생겨 취소합니다.")],
            created="2026-12-29T07:00:00+00:00")
    return [b1, b2, b3, b4, b5, b6]


def counts_of(bks):
    c = {"total": len(bks), "awaiting_approval": 0, "confirmed": 0, "declined": 0, "cancelled": 0,
         "change_requested": 0, "alternative_proposed": 0, "awaiting_guest": 0}
    for b in bks:
        st = b.get("negotiation_state")
        pub = b.get("status_public")
        if pub == "confirmed": c["confirmed"] += 1
        elif pub == "declined": c["declined"] += 1
        elif pub == "cancelled": c["cancelled"] += 1
        else: c["awaiting_approval"] += 1
        if st == "change_requested": c["change_requested"] += 1
        elif st == "alternative_proposed": c["alternative_proposed"] += 1
        elif st == "awaiting_guest": c["awaiting_guest"] += 1
    return c


def make_router(STATE):
    def cors():
        return {"content-type": "application/json; charset=utf-8",
                "access-control-allow-origin": "http://127.0.0.1:%d" % PORT,
                "access-control-allow-credentials": "true"}

    def handle_api(route, req):
        url = req.url
        STATE["calls"].append((req.method, url.split("?")[0]))
        path = url.split("?")[0]
        headers = cors()
        # POST /v1/kamf/owner/bookings/:code/decide
        if req.method == "POST" and "/v1/kamf/owner/bookings/" in path and path.endswith("/decide"):
            code = urllib.parse.unquote(path.split("/owner/bookings/")[1].split("/decide")[0])
            body = json.loads(req.post_data or "{}")
            STATE["decides"].append({"code": code, "body": body})
            bk = next((b for b in STATE["bookings"] if b["receipt_no"] == code), None)
            if not bk:
                route.fulfill(status=404, headers=headers, body=json.dumps({"ok": False, "error": "booking_not_found", "message_ko": "그 접수번호의 예약을 찾지 못했습니다."}, ensure_ascii=False))
                return
            st = bk["negotiation_state"]
            dec = body.get("decision")
            if dec == "confirm":
                if st in ("alternative_proposed", "awaiting_guest"):
                    route.fulfill(status=409, headers=headers, body=json.dumps({"ok": False, "error": "awaiting_guest_response", "message_ko": "손님이 대안·확인 요청에 아직 응답하지 않았습니다. 손님 응답 뒤에 확정해 주세요."}, ensure_ascii=False))
                    return
                if st == "change_requested" and body.get("apply_requested_change") is not True:
                    route.fulfill(status=409, headers=headers, body=json.dumps({"ok": False, "error": "pending_change_unanswered", "message_ko": "손님 변경 요청에 먼저 답해 주세요."}, ensure_ascii=False))
                    return
                if st == "change_requested" and body.get("apply_requested_change") is True:
                    ch = (bk.get("requested_change") or {}).get("changes") or {}
                    if ch.get("slot_kst"):
                        bk["slot_kst"] = ch["slot_kst"]; bk["slot_at"] = ch.get("slot_at") or bk["slot_at"]
                    if ch.get("party_size") is not None:
                        bk["party_size"] = ch["party_size"]
                    bk["requested_change"] = None
                bk["negotiation_state"] = "confirmed"; bk["status_public"] = "confirmed"; bk["status"] = "approved"
                bk["status_label_ko"] = "예약 확정"; bk["decided_at"] = "2026-12-30T03:00:00+00:00"
                msg = "예약을 확정 처리했습니다."
            else:
                bk["negotiation_state"] = "declined"; bk["status_public"] = "declined"; bk["status"] = "declined"
                bk["status_label_ko"] = "예약 거절"; bk["decided_at"] = "2026-12-30T03:00:00+00:00"
                msg = "예약을 거절 처리했습니다."
            out = dict(bk); out.update({"ok": True, "message_ko": msg})
            route.fulfill(status=200, headers=headers, body=json.dumps(out, ensure_ascii=False))
            return
        # POST /v1/kamf/owner/bookings/:code/propose-alternative
        if req.method == "POST" and "/v1/kamf/owner/bookings/" in path and path.endswith("/propose-alternative"):
            code = urllib.parse.unquote(path.split("/owner/bookings/")[1].split("/propose-alternative")[0])
            body = json.loads(req.post_data or "{}")
            STATE["proposes"].append({"code": code, "body": body})
            bk = next((b for b in STATE["bookings"] if b["receipt_no"] == code), None)
            if not bk:
                route.fulfill(status=404, headers=headers, body=json.dumps({"ok": False, "error": "booking_not_found", "message_ko": "그 접수번호의 예약을 찾지 못했습니다."}, ensure_ascii=False))
                return
            ch = {}
            if body.get("slot_at"):
                ch["slot_at"] = body["slot_at"]
                ch["slot_kst"] = body["slot_at"][:10] + " " + body["slot_at"][11:16]
            if body.get("party_size") is not None:
                ch["party_size"] = body["party_size"]
            if ch:
                bk["negotiation_state"] = "alternative_proposed"
                bk["alternative"] = {"rev": bk.get("revision", 1) + 1, "at": "2026-12-30T03:00:00+00:00", "actor": "owner_console", "changes": ch, "message": body.get("message")}
                msg = "손님에게 대안을 제시했습니다 — 손님 응답 대기입니다. 확정은 손님 수락 뒤 decide: confirm 으로 하세요."
            else:
                bk["negotiation_state"] = "awaiting_guest"
                bk["alternative"] = {"rev": bk.get("revision", 1) + 1, "at": "2026-12-30T03:00:00+00:00", "actor": "owner_console", "changes": None, "message": body.get("message")}
                msg = "손님에게 확인을 요청했습니다 — 손님 응답 대기입니다."
            bk["requested_change"] = None
            bk["negotiation_state_label_ko"] = bk["negotiation_state"]
            out = dict(bk); out.update({"ok": True, "message_ko": msg})
            route.fulfill(status=200, headers=headers, body=json.dumps(out, ensure_ascii=False))
            return
        if "/v1/kamf/owner/bookings" in path:
            bks = STATE["bookings"]
            body = {"ok": True, "api": "1.3.0", "store_key": "dodo-gimbap", "count": len(bks),
                    "counts": counts_of(bks), "bookings": bks, "time": "2026-12-30T10:25:00+09:00"}
            route.fulfill(status=200, headers=headers, body=json.dumps(body, ensure_ascii=False))
            return True
        if "/v1/kamf/owner/preorders" in path or "/v1/kamf/owner/preorder-settings" in path:
            body = {"ok": True, "store_key": "dodo-gimbap", "count": 0, "orders": [],
                    "counts": {"total": 0, "confirmed": 0, "needs_review": 0, "notified": 0, "awaiting_deposit": 0},
                    "briefing": {"confirmed": {"count": 0, "orders": []}, "needs_review": {"count": 0, "orders": []}, "notified": {"count": 0, "orders": []}},
                    "settings": {"enabled": False, "regular_exempt_enabled": False, "regular_exempt_after": 3}}
            route.fulfill(status=200, headers=headers, body=json.dumps(body, ensure_ascii=False))
            return True
        if "/v1/kamf/owner/quote-requests" in path:
            body = {"ok": True, "store_key": "dodo-gimbap", "count": 0,
                    "counts": {"total": 0, "awaiting_reply": 0, "replied": 0, "declined": 0}, "requests": []}
            route.fulfill(status=200, headers=headers, body=json.dumps(body, ensure_ascii=False))
            return True
        route.fulfill(status=200, headers=headers, body=json.dumps({"ok": False, "error": "not_mocked"}))
        return True

    def route_all(route, req):
        u = req.url
        if "cloud.aidodo.kr/assets/account-widget.js" in u:
            route.fulfill(status=200, headers={"content-type": "application/javascript; charset=utf-8", "access-control-allow-origin": "*"}, body=ACCOUNT_STUB)
            return
        if u.startswith("https://api.aidodo.kr/"):
            handle_api(route, req)
            return
        if u.startswith("http://127.0.0.1:%d/data/" % PORT):
            try:
                live = u.replace("http://127.0.0.1:%d/" % PORT, SITE + "/")
                r = route.fetch(url=live)
                route.fulfill(response=r)
            except Exception:
                route.fulfill(status=200, headers={"content-type": "application/json"}, body="{}")
            return
        if "ipwho.is" in u:
            route.fulfill(status=200, headers={"content-type": "application/json", "access-control-allow-origin": "*"},
                          body=json.dumps({"success": True, "latitude": 37.5665, "longitude": 126.978, "city": "Seoul", "country_code": "KR"}))
            return
        route.continue_()
    return route_all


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
      bad.push({kind:'clip', tag:el.tagName, cls:String(el.className||'').slice(0,60), right:Math.round(r.right*10)/10, w:Math.round(r.width*10)/10, txt:(el.textContent||'').trim().slice(0,40)});
    }
    if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== 'auto' && cs.overflowX !== 'scroll' && cs.overflowX !== 'hidden' && cs.overflowX !== 'clip') {
      bad.push({kind:'scroll', tag:el.tagName, cls:String(el.className||'').slice(0,60), sw:el.scrollWidth, cw:el.clientWidth});
    }
  });
  return { iw: iw, sw: sw, overflow: Math.max(0, sw - iw), bad: bad.slice(0, 10) };
}"""

FORBIDDEN = ["rev", "TRACE", "guest_token", "RSI", "bitcard1@gmail.com", "5업종", "통합 로그인"]


def new_page(b, STATE, vp):
    ctx = b.new_context(viewport=vp, locale="ko-KR", timezone_id="Asia/Seoul", service_workers="block")
    pg = ctx.new_page()
    rec = {"errs": [], "bad": []}
    pg.on("console", lambda m: rec["errs"].append("console:" + m.text[:240]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: rec["errs"].append("pageerror:" + str(e)[:240]))
    pg.on("response", lambda r: rec["bad"].append("%s %s %s" % (r.status, r.request.method, r.url[:150])) if r.status >= 400 else None)
    pg.route("**/*", make_router(STATE))
    return ctx, pg, rec


def forbidden_hits(text):
    t = text or ""
    return [w for w in FORBIDDEN if w.lower() in t.lower()]


RESULT = {"checks": {}, "errors": []}
fails = []


def check(name, ok, detail=""):
    RESULT["checks"][name] = {"ok": bool(ok), "detail": detail if isinstance(detail, str) else json.dumps(detail, ensure_ascii=False)[:500]}
    print(("PASS" if ok else "FAIL"), name, str(detail)[:260])
    if not ok:
        fails.append(name)


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])

        # ═══════════ A. 모바일 390 — 목록·제안 폼·지난 변경·거절 확인 ═══════════
        S = {"bookings": fresh_bookings(), "calls": [], "decides": [], "proposes": []}
        ctx, pg, rec = new_page(b, S, {"width": 390, "height": 844})
        pg.goto("http://127.0.0.1:%d/index.html?mode=owner&stay=1&store_key=dodo-gimbap#reserve" % PORT, wait_until="networkidle", timeout=60000)
        pg.wait_for_timeout(1200)
        A = {}
        A["cards"] = pg.evaluate("() => [...document.querySelectorAll('#owBookBody .owb-card')].map(e => ({code: e.getAttribute('data-bcode'), st: e.getAttribute('data-owbstate'), text: e.innerText.replace(/\\s+/g,' ').slice(0,200)}))")
        A["labels"] = pg.evaluate("() => [...document.querySelectorAll('#owBookBody .owb-badge')].map(e => e.textContent.trim())")
        A["three_btn_cards"] = pg.evaluate("() => [...document.querySelectorAll('#owBookBody .owb-card')].filter(e => e.querySelector('[data-owbdecide=\\\"confirm\\\"]') && e.querySelector('[data-owbpropose]') && e.querySelector('[data-owbdecline]')).length")
        A["no_btn_cards"] = pg.evaluate("() => [...document.querySelectorAll('#owBookBody .owb-card')].filter(e => !e.querySelector('[data-owbdecide=\\\"confirm\\\"]')).length")
        A["change_line"] = pg.evaluate("() => (document.querySelector('#owBookBody .owb-change')||{}).textContent || ''")
        A["hint"] = pg.evaluate("() => (document.querySelector('#owBookBody .owb-hint')||{}).textContent || ''")
        A["body_text"] = pg.evaluate("() => document.getElementById('owReserveBody').innerText")
        A["btn_heights"] = pg.evaluate("() => [...document.querySelectorAll('#owBookBody .owb-btn')].slice(0,3).map(e => Math.round(e.getBoundingClientRect().height))")
        A["overflow_list"] = pg.evaluate(OVERFLOW_JS)
        A["forbidden"] = forbidden_hits(A["body_text"])
        pg.screenshot(path=os.path.join(OUT, "owner-3button-390-01-list.png"))
        pg.screenshot(path=os.path.join(OUT, "owner-3button-390-01-list-full.png"), full_page=True)

        check("A.cards=6", len(A["cards"]) == 6, [c["st"] for c in A["cards"]])
        check("A.labels", all(w in A["labels"] for w in ["확인 대기", "변경 요청", "대안 답변 대기", "확정됨", "거절됨", "취소됨"]), A["labels"])
        check("A.3buttons_only_actionable", A["three_btn_cards"] == 2 and A["no_btn_cards"] == 4, {"three": A["three_btn_cards"], "none": A["no_btn_cards"]})
        check("A.change_line", "변경 요청: 12:00 → 13:00 · 2명 → 4명" in A["change_line"], A["change_line"])
        check("A.hint_waiting", "손님 답변을 기다리는 중" in A["hint"], A["hint"])
        check("A.btn_big>=48", all(h >= 48 for h in A["btn_heights"]), A["btn_heights"])
        check("A.overflow_390=0", A["overflow_list"]["overflow"] == 0 and not A["overflow_list"]["bad"], A["overflow_list"])
        check("A.forbidden=0", not A["forbidden"], A["forbidden"])
        check("A.console_err=0", not rec["errs"], rec["errs"])

        # ── 다른 시간 제안 폼 열림 (대기 건) ──
        pg.click('#owBookBody [data-bcode="KMB-20261230-8101"] [data-owbpropose]')
        pg.wait_for_timeout(400)
        A["sheet_inputs"] = pg.evaluate("() => [...document.querySelectorAll('#owBookBody [data-owbsheet] input')].map(e => ({type: e.type, val: e.value}))")
        pg.fill('#owBookBody [data-owbsheet] [data-owbsheetwhen]', '2026-12-30T11:30')
        pg.fill('#owBookBody [data-owbsheet] [data-owbsheetparty]', '4')
        pg.fill('#owBookBody [data-owbsheet] [data-owbsheetmsg]', '11:30은 어떠세요? 자리 준비해 둘게요.')
        pg.evaluate("() => { document.querySelectorAll('#owBookBody [data-owbsheet] input').forEach(i => { i.blur(); i.scrollLeft = 0; }); }")
        pg.wait_for_timeout(200)
        A["overflow_sheet"] = pg.evaluate(OVERFLOW_JS)
        pg.screenshot(path=os.path.join(OUT, "owner-3button-390-02-propose-sheet.png"))
        pg.screenshot(path=os.path.join(OUT, "owner-3button-390-02-propose-sheet-full.png"), full_page=True)
        check("A.sheet_has_3_inputs", len(A["sheet_inputs"]) == 3 and A["sheet_inputs"][0]["type"] == "datetime-local", A["sheet_inputs"])
        check("A.overflow_sheet_390=0", A["overflow_sheet"]["overflow"] == 0 and not A["overflow_sheet"]["bad"], A["overflow_sheet"])
        pg.click('#owBookBody [data-owbsheetclose]')
        pg.wait_for_timeout(300)

        # ── 지난 변경 펼침 (변경 요청 건) ──
        pg.evaluate("""() => { const d = document.querySelector('#owBookBody [data-bcode="KMB-20261230-8102"] details.owb-hist'); if (d) d.open = true; }""")
        pg.wait_for_timeout(250)
        A["hist_text"] = pg.evaluate("""() => { const d = document.querySelector('#owBookBody [data-bcode="KMB-20261230-8102"] details.owb-hist'); return d ? d.innerText.replace(/\\s+/g,' ') : ''; }""")
        A["overflow_hist"] = pg.evaluate(OVERFLOW_JS)
        pg.screenshot(path=os.path.join(OUT, "owner-3button-390-03-history-open.png"))
        pg.screenshot(path=os.path.join(OUT, "owner-3button-390-03-history-open-full.png"), full_page=True)
        check("A.hist_plain", ("손님 변경 요청" in A["hist_text"]) and ("12:00 → 13:00" in A["hist_text"]) and ("2명 → 4명" in A["hist_text"]) and not forbidden_hits(A["hist_text"]), A["hist_text"][:200])
        check("A.overflow_hist_390=0", A["overflow_hist"]["overflow"] == 0 and not A["overflow_hist"]["bad"], A["overflow_hist"])

        # ── 거절 확인 (짧은 확인) ──
        pg.click('#owBookBody [data-bcode="KMB-20261230-8101"] [data-owbdecline]')
        pg.wait_for_timeout(300)
        A["decline_ask"] = pg.evaluate("() => (document.querySelector('#owBookBody .owb-confirmask')||{}).innerText || ''")
        pg.screenshot(path=os.path.join(OUT, "owner-3button-390-04-decline-confirm.png"))
        check("A.decline_short_confirm", "이 예약을 거절할까요?" in A["decline_ask"] and "네, 거절" in A["decline_ask"], A["decline_ask"])
        pg.click('#owBookBody [data-owbdeclineno]')
        pg.wait_for_timeout(200)
        ctx.close()

        # ═══════════ B. 데스크톱 1440 ═══════════
        S2 = {"bookings": fresh_bookings(), "calls": [], "decides": [], "proposes": []}
        ctx, pg, rec = new_page(b, S2, {"width": 1440, "height": 900})
        pg.goto("http://127.0.0.1:%d/index.html?mode=owner&stay=1&store_key=dodo-gimbap#reserve" % PORT, wait_until="networkidle", timeout=60000)
        pg.wait_for_timeout(1200)
        B = {}
        B["label_count"] = pg.evaluate("() => document.querySelectorAll('#owBookBody .owb-card').length")
        B["overflow_1440"] = pg.evaluate(OVERFLOW_JS)
        B["card_w"] = pg.evaluate("() => { const c = document.querySelector('#owBookBody .owb-card'); return c ? Math.round(c.getBoundingClientRect().width) : 0; }")
        pg.screenshot(path=os.path.join(OUT, "owner-3button-1440-01-list.png"))
        pg.screenshot(path=os.path.join(OUT, "owner-3button-1440-01-list-full.png"), full_page=True)
        check("B.1440_cards=6", B["label_count"] == 6, B["label_count"])
        check("B.overflow_1440=0", B["overflow_1440"]["overflow"] == 0, B["overflow_1440"])

        pg.click('#owBookBody [data-bcode="KMB-20261230-8101"] [data-owbpropose]')
        pg.wait_for_timeout(400)
        pg.fill('#owBookBody [data-owbsheet] [data-owbsheetwhen]', '2026-12-30T11:30')
        pg.fill('#owBookBody [data-owbsheetparty]', '4')
        pg.fill('#owBookBody [data-owbsheetmsg]', '11:30은 어떠세요? 자리 준비해 둘게요.')
        pg.evaluate("() => { document.querySelectorAll('#owBookBody [data-owbsheet] input').forEach(i => { i.blur(); i.scrollLeft = 0; }); }")
        pg.wait_for_timeout(200)
        pg.screenshot(path=os.path.join(OUT, "owner-3button-1440-02-propose-sheet.png"))
        pg.click('#owBookBody [data-owbsheetclose]')
        pg.wait_for_timeout(200)
        pg.evaluate("""() => { const d = document.querySelector('#owBookBody [data-bcode="KMB-20261230-8102"] details.owb-hist'); if (d) d.open = true; }""")
        pg.wait_for_timeout(250)
        pg.screenshot(path=os.path.join(OUT, "owner-3button-1440-03-history-open.png"))
        check("B.console_err=0", not rec["errs"], rec["errs"])
        ctx.close()

        # ═══════════ C. 실제 동작(mock) — 확정 · 제안 보내기 · 거절 ═══════════
        S3 = {"bookings": fresh_bookings(), "calls": [], "decides": [], "proposes": []}
        ctx, pg, rec = new_page(b, S3, {"width": 390, "height": 844})
        pg.goto("http://127.0.0.1:%d/index.html?mode=owner&stay=1&store_key=dodo-gimbap#reserve" % PORT, wait_until="networkidle", timeout=60000)
        pg.wait_for_timeout(1000)
        C = {}
        # 1) 대기 건 [확정]
        pg.click('#owBookBody [data-bcode="KMB-20261230-8101"] [data-owbdecide="confirm"]')
        pg.wait_for_timeout(900)
        C["decide_confirm"] = copy.deepcopy(S3["decides"])
        C["after_confirm_state"] = pg.evaluate("() => (document.querySelector('#owBookBody [data-bcode=\\\"KMB-20261230-8101\\\"]')||{}).getAttribute ? document.querySelector('#owBookBody [data-bcode=\\\"KMB-20261230-8101\\\"]').getAttribute('data-owbstate') : null")
        # 2) 변경 요청 건 [확정] → apply_requested_change:true
        pg.click('#owBookBody [data-bcode="KMB-20261230-8102"] [data-owbdecide="confirm"]')
        pg.wait_for_timeout(900)
        C["decide_change"] = copy.deepcopy(S3["decides"][-1] if S3["decides"] else None)
        ctx.close()

        S4 = {"bookings": fresh_bookings(), "calls": [], "decides": [], "proposes": []}
        ctx, pg, rec = new_page(b, S4, {"width": 390, "height": 844})
        pg.goto("http://127.0.0.1:%d/index.html?mode=owner&stay=1&store_key=dodo-gimbap#reserve" % PORT, wait_until="networkidle", timeout=60000)
        pg.wait_for_timeout(1000)
        pg.click('#owBookBody [data-bcode="KMB-20261230-8102"] [data-owbpropose]')
        pg.wait_for_timeout(400)
        pg.fill('#owBookBody [data-owbsheet] [data-owbsheetwhen]', '2026-12-30T14:00')
        pg.fill('#owBookBody [data-owbsheetparty]', '4')
        pg.fill('#owBookBody [data-owbsheetmsg]', '14시로 옮겨 드릴게요.')
        pg.click('#owBookBody [data-owbsheetsend]')
        pg.wait_for_timeout(900)
        C["propose"] = copy.deepcopy(S4["proposes"])
        C["after_propose_state"] = pg.evaluate("() => { const e = document.querySelector('#owBookBody [data-bcode=\\\"KMB-20261230-8102\\\"]'); return e ? {st: e.getAttribute('data-owbstate'), text: e.innerText.replace(/\\s+/g,' ').slice(0,120)} : null; }")
        C["after_propose_overflow"] = pg.evaluate(OVERFLOW_JS)["overflow"]
        # 4) 거절 → 확인 → 네, 거절
        pg.click('#owBookBody [data-bcode="KMB-20261230-8101"] [data-owbdecline]')
        pg.wait_for_timeout(300)
        pg.click('#owBookBody [data-owbdeclineyes]')
        pg.wait_for_timeout(900)
        C["decide_decline"] = copy.deepcopy(S4["decides"][-1] if S4["decides"] else None)
        C["after_decline_state"] = pg.evaluate("() => { const e = document.querySelector('#owBookBody [data-bcode=\\\"KMB-20261230-8101\\\"]'); return e ? e.getAttribute('data-owbstate') : null; }")
        C["errs"] = rec["errs"]
        C["bad"] = rec["bad"]
        ctx.close()

        check("C.confirm_payload", C.get("decide_confirm") and C["decide_confirm"][0]["body"] == {"decision": "confirm"}, C.get("decide_confirm"))
        check("C.change_confirm_applies", C.get("decide_change") and C["decide_change"]["body"].get("apply_requested_change") is True and C["decide_change"]["body"].get("decision") == "confirm", C.get("decide_change"))
        check("C.propose_payload", bool(C.get("propose")) and C["propose"][0]["body"].get("slot_at") == "2026-12-30T14:00:00+09:00" and C["propose"][0]["body"].get("party_size") == 4 and C["propose"][0]["body"].get("message") == "14시로 옮겨 드릴게요." and str(C["propose"][0]["body"].get("request_id", "")).startswith("ow3-"), C.get("propose"))
        check("C.after_propose_waiting", C.get("after_propose_state") and C["after_propose_state"]["st"] == "alternative_proposed" and "대안 답변 대기" in C["after_propose_state"]["text"], C.get("after_propose_state"))
        check("C.decline_payload", C.get("decide_decline") and C["decide_decline"]["body"] == {"decision": "decline"}, C.get("decide_decline"))
        check("C.after_decline_state", C.get("after_decline_state") == "declined", C.get("after_decline_state"))
        check("C.no_console_err", not C["errs"], C["errs"])
        check("C.overflow_after=0", C.get("after_propose_overflow") == 0, C.get("after_propose_overflow"))

        # ═══════════ E. consent/index.html 390 — '가상 예시' 제거 확인 ═══════════
        S5 = {"bookings": [], "calls": [], "decides": [], "proposes": []}
        ctx, pg, rec = new_page(b, S5, {"width": 390, "height": 844})
        pg.goto("http://127.0.0.1:%d/consent/index.html" % PORT, wait_until="networkidle", timeout=60000)
        pg.wait_for_timeout(1200)
        E = {}
        E["has_badge"] = pg.evaluate("() => document.querySelectorAll('.exbadge').length")
        E["has_gasang"] = pg.evaluate("() => document.body.innerText.indexOf('가상 예시') >= 0")
        E["rf_note"] = pg.evaluate("() => (document.querySelector('#reserveFlowCard .rfnote')||{}).textContent || ''")
        E["overflow"] = pg.evaluate(OVERFLOW_JS)
        pg.evaluate("() => { const c = document.querySelector('#reserveFlowCard'); if (c) c.scrollIntoView({block:'center'}); }")
        pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(OUT, "consent-390-no-example-badge.png"))
        pg.screenshot(path=os.path.join(OUT, "consent-390-no-example-full.png"), full_page=True)
        check("E.no_exbadge", E["has_badge"] == 0 and not E["has_gasang"], E)
        check("E.rf_note_clean", E["rf_note"].strip() == "실제 예약은 사장님이 연결·동의한 매장에서 열립니다.", E["rf_note"])
        check("E.consent_overflow_390=0", E["overflow"]["overflow"] == 0, E["overflow"])
        check("E.consent_console_err=0", not rec["errs"], rec["errs"])
        ctx.close()

        # ═══════════ F. for-owners / llms 에 '가상 예시' 없음 (정적 확인) ═══════════
        for rel in ("for-owners/index.html", "llms.txt", "llms-full.txt"):
            txt = open(os.path.join(ROOT, rel), encoding="utf-8").read()
            check("F.no_gasang:" + rel, "가상 예시" not in txt, txt.count("가상 예시"))

        b.close()

    RESULT["fails"] = fails
    json.dump(RESULT, open(os.path.join(OUT, "qa_result.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("\nFAILS:", fails)
    print("screenshots:", sorted(os.listdir(OUT)))


if __name__ == "__main__":
    try:
        main()
    finally:
        srv.shutdown()

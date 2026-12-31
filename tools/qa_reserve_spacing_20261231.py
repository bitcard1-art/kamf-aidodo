#!/usr/bin/env python3
"""KAMF 2026-12-31 — 사장님 예약(#reserve) 화면 여백 확장 검증 (로컬 mock).

usage: python3 tools/qa_reserve_spacing_20261231.py [before|after]

검증:
  - 390x844: 컨테이너 좌우 패딩 · 버튼↔제목 · 제목/칩↔첫 카드 · 카드 안쪽 패딩 · 카드 간격 ·
    제목↔메모↔구분선↔지난 변경 보기 간격 · is-flash 테두리 외곽 여백 · 가로 넘침 0px · 콘솔 에러 0
  - 1440x900: 같은 항목 데스크톱 확인 + 가로 넘침 0px
  - 캡처: screenshots/reserve-spacing-20261231/{tag}-390-*.png
"""
import json
import os
import sys
import threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.libs/ext/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OUT = os.path.join(ROOT, "screenshots", "reserve-spacing-20261231")
CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
PORT = 8793
TAG = sys.argv[1] if len(sys.argv) > 1 else "after"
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
       guest_response=None, owner_reply=None, created="2026-12-30T02:00:00+00:00", decided=None):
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
        "room": None,
        "seat": None,
        "guest_name": name,
        "guest_contact_masked": "y****@naver.com",
        "note": note,
        "source": "kamf_web",
        "owner_reply": owner_reply,
        "decided_at": decided,
        "created_at": created,
    }


def mock_bookings():
    """영도 님 캡처와 같은 구성: 전체 15 · 할 일 2 · 확정 0 · 거절·취소 13, 첫 카드 = 취소(지난 변경 보기 있음)."""
    memo = "PO 1~3단계 라이브 실측 예약 — 참치김밥 5줄, 소고기김밥 5줄 픽업 예약입니다. (실측 후 취소 정리)"
    out = []
    # 13 취소
    for i in range(13):
        code = "KMB-20261231-90%02d" % (i + 1)
        out.append(mk(code, "캄프 PO 실측(피클)", "2027-01-04 12:00", 2, memo, "cancelled", 2,
                      [rv(1, "2026-12-31T01:40:00+00:00", "guest_web", "created", None, "pending_owner",
                          {"slot_at": "2027-01-04T12:00:00+09:00", "slot_kst": "2027-01-04 12:00", "party_size": 2, "note": memo}),
                       rv(2, "2026-12-31T02:10:00+00:00", "guest_ai", "cancel_requested", "pending_owner", "cancelled", None, "일정이 생겨 취소합니다.")],
                      created="2026-12-31T01:40:00+00:00"))
    # 2 대기(할 일)
    out.append(mk("KMB-20261231-9101", "김민수", "2027-01-05 11:00", 4, "창가 자리 부탁드려요. 유아 의자 하나 필요합니다.",
                  "pending_owner", 1,
                  [rv(1, "2026-12-31T03:00:00+00:00", "guest_web", "created", None, "pending_owner",
                      {"slot_at": "2027-01-05T11:00:00+09:00", "slot_kst": "2027-01-05 11:00", "party_size": 4, "note": "창가 자리 부탁드려요. 유아 의자 하나 필요합니다."})],
                  created="2026-12-31T03:00:00+00:00"))
    out.append(mk("KMB-20261231-9102", "박지영", "2027-01-05 13:00", 2, "", "pending_owner", 1,
                  [rv(1, "2026-12-31T03:20:00+00:00", "mcp_kamf", "created", None, "pending_owner",
                      {"slot_at": "2027-01-05T13:00:00+09:00", "slot_kst": "2027-01-05 13:00", "party_size": 2})],
                  created="2026-12-31T03:20:00+00:00"))
    return out


def counts_of(bks):
    c = {"total": len(bks), "awaiting_approval": 0, "confirmed": 0, "declined": 0, "cancelled": 0,
         "change_requested": 0, "alternative_proposed": 0, "awaiting_guest": 0}
    for b in bks:
        st = b.get("negotiation_state")
        pub = b.get("status_public")
        if pub == "confirmed":
            c["confirmed"] += 1
        elif pub == "declined":
            c["declined"] += 1
        elif pub == "cancelled":
            c["cancelled"] += 1
        else:
            c["awaiting_approval"] += 1
        if st == "change_requested":
            c["change_requested"] += 1
        elif st == "alternative_proposed":
            c["alternative_proposed"] += 1
        elif st == "awaiting_guest":
            c["awaiting_guest"] += 1
    return c


def make_router(STATE):
    def cors():
        return {"content-type": "application/json; charset=utf-8",
                "access-control-allow-origin": "http://127.0.0.1:%d" % PORT,
                "access-control-allow-credentials": "true"}

    def route_all(route, req):
        u = req.url
        if "cloud.aidodo.kr/assets/account-widget.js" in u:
            route.fulfill(status=200, headers={"content-type": "application/javascript; charset=utf-8", "access-control-allow-origin": "*"}, body=ACCOUNT_STUB)
            return
        if u.startswith("https://api.aidodo.kr/"):
            path = u.split("?")[0]
            headers = cors()
            if "/v1/kamf/owner/bookings" in path:
                bks = STATE["bookings"]
                body = {"ok": True, "api": "1.3.0", "store_key": "dodo-gimbap", "count": len(bks),
                        "counts": counts_of(bks), "bookings": bks, "time": "2026-12-31T14:00:00+09:00"}
                route.fulfill(status=200, headers=headers, body=json.dumps(body, ensure_ascii=False))
                return
            if "/v1/kamf/owner/quote-requests" in path:
                body = {"ok": True, "store_key": "dodo-gimbap", "count": 0,
                        "counts": {"total": 0, "awaiting_reply": 0, "replied": 0, "declined": 0}, "requests": []}
                route.fulfill(status=200, headers=headers, body=json.dumps(body, ensure_ascii=False))
                return
            route.fulfill(status=200, headers=headers, body=json.dumps({"ok": False, "error": "not_mocked"}))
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

GEOM_JS = """() => {
  const q = (s) => document.querySelector(s);
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return {x:Math.round(b.x*10)/10, y:Math.round(b.y*10)/10, w:Math.round(b.width*10)/10, h:Math.round(b.height*10)/10, right:Math.round(b.right*10)/10, bottom:Math.round(b.bottom*10)/10}; };
  const cs = (el) => el ? getComputedStyle(el) : null;
  const cont = q('#view-reserve > .container.ow');
  const head = q('#owReserveBody > .ow-head');
  const acts = q('#owReserveBody > .ow-head .ow-acts');
  const sec = q('#owBookBody .owb-sec');
  const bhead = q('#owBookBody .owb-head');
  const bh = q('#owBookBody .owb-h');
  const flt = q('#owBookBody .owb-filters');
  const list = q('#owBookBody .owb-list');
  const cards = [...document.querySelectorAll('#owBookBody .owb-card')];
  const c0 = cards[0], c1 = cards[1];
  const flash = q('#owBookBody .owb-card.is-flash') || c0;
  const who = c0 ? c0.querySelector('.owb-who') : null;
  const memo = c0 ? c0.querySelector('.owb-memo') : null;
  const hist = c0 ? c0.querySelector('.owb-hist') : null;
  const histSum = hist ? hist.querySelector('summary') : null;
  const chipRects = [...document.querySelectorAll('#owBookBody .owb-filters .owq-fchip')].map(e => r(e));
  const out = {
    vw: window.innerWidth,
    container: cont ? {rect: r(cont), padL: cs(cont).paddingLeft, padR: cs(cont).paddingRight, padT: cs(cont).paddingTop} : null,
    headRect: r(head), actsRect: r(acts),
    secRect: r(sec), secMarginTop: cs(sec) ? cs(sec).marginTop : null,
    bheadRect: r(bhead), bhRect: r(bh), fltRect: r(flt),
    bheadMarginBottom: cs(bhead) ? cs(bhead).marginBottom : null,
    bheadRowGap: cs(bhead) ? cs(bhead).rowGap : null,
    fltGap: cs(flt) ? cs(flt).gap : null,
    chipRects: chipRects,
    chipsOneRow: chipRects.length ? (new Set(chipRects.map(c => Math.round(c.y))).size === 1) : null,
    listRect: r(list), listGap: cs(list) ? cs(list).gap : null,
    card0: r(c0), card1: r(c1),
    cardPad: cs(c0) ? [cs(c0).paddingTop, cs(c0).paddingRight, cs(c0).paddingBottom, cs(c0).paddingLeft].join(' ') : null,
    cardRadius: cs(c0) ? cs(c0).borderRadius : null,
    who: r(who), memoStyle: cs(memo) ? {mt: cs(memo).marginTop, lh: cs(memo).lineHeight} : null,
    memoRect: r(memo),
    histStyle: cs(hist) ? {mt: cs(hist).marginTop, pt: cs(hist).paddingTop, borderTop: cs(hist).borderTopWidth + ' ' + cs(hist).borderTopStyle} : null,
    histRect: r(hist), histSumRect: r(histSum),
    flashCls: flash ? flash.className : null,
    flash: flash ? {outline: cs(flash).outline, outlineOffset: cs(flash).outlineOffset, boxShadow: cs(flash).boxShadow, radius: cs(flash).borderRadius, rect: r(flash)} : null,
    gaps: {
      actsBottom_to_bheadTop: (r(acts) && r(bhead)) ? Math.round((r(bhead).y - r(acts).bottom)*10)/10 : null,
      bheadBottom_to_card0Top: (r(bhead) && r(c0)) ? Math.round((r(c0).y - r(bhead).bottom)*10)/10 : null,
      chipsBottom_to_card0Top: (r(flt) && r(c0)) ? Math.round((r(c0).y - Math.max(...chipRects.map(c => c.bottom)))*10)/10 : null,
      card0Bottom_to_card1Top: (r(c0) && r(c1)) ? Math.round((r(c1).y - r(c0).bottom)*10)/10 : null,
      whoBottom_to_memoTop: (r(who) && r(memo)) ? Math.round((r(memo).y - r(who).bottom)*10)/10 : null,
      memoBottom_to_histTop: (r(memo) && r(hist)) ? Math.round((r(hist).y - r(memo).bottom)*10)/10 : null,
      histTop_to_summaryTop: (r(hist) && r(histSum)) ? Math.round((r(histSum).y - r(hist).y)*10)/10 : null,
      cardLeft_to_viewport: r(c0) ? Math.round(r(c0).x*10)/10 : null,
      cardRight_to_viewport: r(c0) ? Math.round((window.innerWidth - r(c0).right)*10)/10 : null
    }
  };
  return out;
}"""


def run(vp, tag, url):
    S = {"bookings": mock_bookings()}
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
        ctx = b.new_context(viewport=vp, locale="ko-KR", timezone_id="Asia/Seoul", service_workers="block", device_scale_factor=2 if vp["width"] < 500 else 1)
        pg = ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append("console:" + m.text[:200]) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror:" + str(e)[:200]))
        pg.route("**/*", make_router(S))
        pg.goto(url, wait_until="networkidle", timeout=60000)
        pg.wait_for_timeout(1500)
        # flash는 진입 직후 자동으로 붙는다 — 스크롤을 맨 위로 되돌려 화면 캡처
        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.wait_for_timeout(400)
        geom = pg.evaluate(GEOM_JS)
        ov = pg.evaluate(OVERFLOW_JS)
        pg.screenshot(path=os.path.join(OUT, "%s-%d-01-top.png" % (tag, vp["width"])))
        pg.screenshot(path=os.path.join(OUT, "%s-%d-01-top-full.png" % (tag, vp["width"])), full_page=True)
        ctx.close()
        b.close()
    return {"geom": geom, "overflow": ov, "errs": errs}


def main():
    url = "http://127.0.0.1:%d/index.html?mode=owner&stay=1&store_key=dodo-gimbap&booking=KMB-20261231-9001#reserve" % PORT
    res = {"tag": TAG}
    res["m390"] = run({"width": 390, "height": 844}, TAG, url)
    res["d1440"] = run({"width": 1440, "height": 900}, TAG, url)
    json.dump(res, open(os.path.join(OUT, "%s-geom.json" % TAG), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for k in ("m390", "d1440"):
        g = res[k]["geom"]
        print("==", k, "overflow", res[k]["overflow"]["overflow"], "bad", len(res[k]["overflow"]["bad"]), "errs", res[k]["errs"])
        print("   container pad", g["container"]["padL"], g["container"]["padR"], g["container"]["padT"], "card0", g["card0"], "w", g["card0"]["w"] if g["card0"] else None)
        print("   chipsOneRow", g["chipsOneRow"], "chipRects", [(c["w"], c["y"]) for c in g["chipRects"]])
        print("   gaps", json.dumps(g["gaps"], ensure_ascii=False))
        print("   cardPad", g["cardPad"], "listGap", g["listGap"], "bhead mb", g["bheadMarginBottom"], "bhead rowGap", g["bheadRowGap"], "flt gap", g["fltGap"])
        print("   flash", json.dumps(g["flash"], ensure_ascii=False))
        print("   hist", json.dumps(g["histStyle"], ensure_ascii=False), "memo", json.dumps(g["memoStyle"], ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    finally:
        srv.shutdown()

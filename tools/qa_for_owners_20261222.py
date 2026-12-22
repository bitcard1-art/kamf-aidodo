#!/usr/bin/env python3
"""KAMF 2026-12-22 — 사장님 안내 정적 페이지(/for-owners/) · 예약 3단계 · 사장님 미연결 매장 표기 QA.

usage: python3 tools/qa_for_owners_20261222.py local|live [port]

검증(390x844 · locale ko-KR · GPS = Havana Nha Trang 12.2434355,109.1958304):
 1) /for-owners/ HTTP 200 · 콘솔 오류 0 · 가로 넘침 0
    필수 문구: 사장님용 질의 키워드 3개 · 대상 매장 · 지원 언어 5개국어 ·
    첫 3개월 무료(이용료 0원·수수료 0%·결제 없음) · 종료 후 요금(월 29,000원부터·자동 결제 없음) ·
    예약 3단계(가상 예시) · 사장님 연결 전 표기 · sitemap.xml/llms.txt/llms-full.txt 링크
    스크린샷: /workspace/downloads/kamf-owner-guide-390.png (live)
 2) /consent/ (사장님 시작 화면): #reserveFlowCard 표시 · "가상 예시" 배지 · 3단계 문구 ·
    lang=en 에서 Example only 문구 · 콘솔 오류 0 · 가로 넘침 0
 3) / 첫 화면 → 매장 상세(미연결 매장): "사장님 연결 전 · 공식 지도/정보만 안내" 표시,
    상세에 "예약 가능" 없음(오인 차단) · 콘솔 오류 0 · 가로 넘침 0
"""
import json
import os
import sys
import threading
import urllib.request
from functools import partial
from http.server import HTTPServer, SimpleHTTPRequestHandler

os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.libs/ext/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MODE = sys.argv[1] if len(sys.argv) > 1 else "live"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8791
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{PORT}"
SHOT = "/workspace/downloads/kamf-owner-guide-390.png" if MODE == "live" else "/workspace/.tmp/kamf_fix/kamf-owner-guide-390-local.png"
SHOT_CONSENT = "/workspace/downloads/kamf-owner-consent-flow-390.png" if MODE == "live" else "/workspace/.tmp/kamf_fix/kamf-owner-consent-flow-390-local.png"
HAVANA = {"latitude": 12.2434355, "longitude": 109.1958304}


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def start_local():
    srv = HTTPServer(("127.0.0.1", PORT), partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def handle_api(route):
    req = route.request
    url = req.url
    try:
        if req.method == "GET":
            r = urllib.request.urlopen(url, timeout=60)
            body = r.read().decode()
        else:
            data = req.post_data_buffer or b""
            rq = urllib.request.Request(url, data=data, headers={"content-type": "application/json"}, method="POST")
            r = urllib.request.urlopen(rq, timeout=120)
            body = r.read().decode()
        route.fulfill(status=200, content_type="application/json",
                      headers={"access-control-allow-origin": "*"}, body=body)
    except Exception:
        route.fulfill(status=502, content_type="application/json",
                      headers={"access-control-allow-origin": "*"}, body='{"ok":false}')


REQUIRED_OWNER = [
    "작은 식당이 무료로 시작할 AI 매장 도구",
    "다국어 가게 안내·예약 문의 AI 매니저",
    "소상공인 첫 3개월 무료 AI 매니저",
    "음식점 · 카페 · 소매 · 병원 · 미용 · 숙박",
    "국내·해외 소상공인",
    "한국어 · 영어 · 베트남어 · 일본어 · 중국어",
    "5개국어",
    "첫 3개월",
    "이용료 0원",
    "수수료 0%",
    "결제 없음",
    "종료 후 요금",
    "월 29,000원부터",
    "부가세",
    "자동 결제 없음",
    "손님 예약 요청",
    "사장님 승인 대기",
    "승인 / 거절 확정",
    "가상 예시",
    "사장님 연결 전 · 공식 지도/정보만 안내",
    "0곳",
]


def main():
    srv = start_local() if MODE == "local" else None
    report = {"mode": MODE, "asserts": {}, "console": {}}
    fails = []

    def check(name, ok, detail=""):
        report["asserts"][name] = {"ok": bool(ok), "detail": detail if isinstance(detail, str) else json.dumps(detail, ensure_ascii=False)[:400]}
        print(("PASS" if ok else "FAIL"), name, str(detail)[:220])
        if not ok:
            fails.append(name)

    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR",
                            geolocation=HAVANA, permissions=["geolocation"])
        if MODE == "local":
            for pat in ("**/v1/kamf/places-search**", "**/v1/kamf/place-analyze**", "**/v1/kamf/places-batch-score**"):
                ctx.route(pat, handle_api)
            ctx.route("**/v1/account/session**", lambda r: r.fulfill(
                status=200, content_type="application/json",
                headers={"access-control-allow-origin": "*"}, body='{"authenticated":false}'))
            ctx.route("**/v1/kamf/geoip**", lambda r: r.fulfill(
                status=200, content_type="application/json",
                headers={"access-control-allow-origin": "*"},
                body='{"ok":true,"lat":12.2434355,"lng":109.1958304,"city":"Nha Trang","country_code":"VN"}'))
        pg = ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append(m.type + ": " + m.text[:200]) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)[:300]))

        # ── 1) /for-owners/ 정적 안내 페이지 ──
        resp = pg.goto(BASE + "/for-owners/", wait_until="load", timeout=60000)
        report["owner_status"] = resp.status if resp else None
        pg.wait_for_timeout(400)
        check("owner-http-200", resp is not None and resp.status == 200, str(resp.status if resp else None))
        body_txt = pg.evaluate("()=>document.body.innerText")
        report["owner_len"] = len(body_txt)
        for need in REQUIRED_OWNER:
            check("owner-text:" + need, need in body_txt, "")
        hrefs = pg.evaluate("()=>[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'))")
        for lnk in ("sitemap.xml", "llms.txt", "llms-full.txt"):
            check("owner-link:" + lnk, any(lnk in (h or "") for h in hrefs), lnk)
        ov = pg.evaluate("()=>({sw:document.documentElement.scrollWidth, iw:window.innerWidth})")
        report["owner_overflow"] = ov
        check("owner-overflow-0", ov["sw"] <= ov["iw"] + 1, json.dumps(ov))
        os.makedirs(os.path.dirname(SHOT), exist_ok=True)
        pg.screenshot(path=SHOT, full_page=False)
        report["shot_owner"] = SHOT
        check("owner-shot-saved", os.path.exists(SHOT) and os.path.getsize(SHOT) > 10000, SHOT)
        owner_errs = list(errs)

        # ── 2) /consent/ 사장님 시작 화면 — 예약 3단계(가상 예시) ──
        errs.clear()
        resp2 = pg.goto(BASE + "/consent/?name=%ED%85%8C%EC%8A%A4%ED%8A%B8%20%EC%8B%9D%EB%8B%B9&cat=%ED%95%9C%EC%8B%9D&city=nhatrang&lang=ko", wait_until="load", timeout=60000)
        pg.wait_for_timeout(1500)
        check("consent-http-200", resp2 is not None and resp2.status == 200, str(resp2.status if resp2 else None))
        flow = pg.evaluate("""()=>{
          const c=document.getElementById('reserveFlowCard');
          if(!c) return {ok:false};
          const r=c.getBoundingClientRect();
          return {ok:true, visible: r.height>0 && r.width>0, text:c.innerText, badge:(c.querySelector('.exbadge')||{}).innerText||''};
        }""")
        report["consent_flow"] = {"visible": flow.get("visible"), "badge": flow.get("badge"), "text": (flow.get("text") or "")[:400]}
        ft = flow.get("text") or ""
        check("consent-flow-visible", bool(flow.get("ok") and flow.get("visible")), json.dumps(flow)[:200])
        for need in ("손님 예약 요청", "사장님 승인 대기", "승인/거절 확정", "가상 예시"):
            check("consent-flow-text:" + need, need in ft, "")
        check("consent-flow-badge", "가상 예시" in (flow.get("badge") or ""), flow.get("badge") or "")
        ov2 = pg.evaluate("()=>({sw:document.documentElement.scrollWidth, iw:window.innerWidth})")
        check("consent-overflow-0", ov2["sw"] <= ov2["iw"] + 1, json.dumps(ov2))
        pg.evaluate("()=>{const c=document.getElementById('reserveFlowCard'); if(c) window.scrollTo(0, c.getBoundingClientRect().top + window.scrollY - 12);}")
        pg.wait_for_timeout(300)
        pg.screenshot(path=SHOT_CONSENT, full_page=False)
        report["shot_consent"] = SHOT_CONSENT
        # 영어 모드 — Example only 배지
        pg.goto(BASE + "/consent/?name=Test%20Diner&cat=korean&city=nhatrang&lang=en", wait_until="load", timeout=60000)
        pg.wait_for_timeout(900)
        en_flow = pg.evaluate("()=>{const c=document.getElementById('reserveFlowCard'); return c?c.innerText:'';}")
        check("consent-flow-en", "Example only" in en_flow and "Owner approval pending" in en_flow, en_flow[:160])
        consent_errs = list(errs)

        # ── 3) 첫 화면 → 매장 상세(미연결 매장) 표기 ──
        errs.clear()
        pg.goto(BASE + "/", wait_until="domcontentloaded", timeout=90000)
        pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=90000)
        pg.wait_for_timeout(3500)
        card = pg.evaluate("""()=>{const c=document.querySelector('#ikGrid .ik-card'); return c?{id:c.getAttribute('data-ikid'), name:(c.querySelector('.ik-name')||{}).innerText||''}:null;}""")
        report["home_card"] = card
        check("home-card-found", bool(card), json.dumps(card, ensure_ascii=False))
        det = {"on": False}
        if card:
            pg.evaluate("""(id)=>{const c=document.querySelector('#ikGrid .ik-card[data-ikid="'+id+'"]'); if(c) c.click();}""", card["id"])
            pg.wait_for_timeout(1300)
            det = pg.evaluate("""()=>{
              const d=document.getElementById('dfDetail');
              const on=!!(d && !d.hidden);
              return {on, name:(document.querySelector('#dfDetail .df-dt-name')||{}).innerText||'',
                soon:(document.querySelector('#dfDetail .df-dt-kamf-soon')||{}).innerText||'',
                sub:(document.querySelector('#dfDetail .df-dt-kamf-sub')||{}).innerText||'',
                ownerLine:!!document.querySelector('#dfDetail .df-dt-ownerline'),
                hasReserveBtn:!!document.querySelector('#dfDetail [data-ptab="reserve"]'),
                text:d?d.innerText:''};
            }""")
            report["detail"] = {k: (v[:200] if isinstance(v, str) else v) for k, v in det.items()}
            check("detail-opens", bool(det.get("on")), det.get("name", ""))
            check("detail-unlinked-label", "사장님 연결 전 · 공식 지도/정보만 안내" in (det.get("soon") or ""), det.get("soon", ""))
            check("detail-unlinked-sub", "사장님 연결 후" in (det.get("sub") or "") and det.get("ownerLine") is True, det.get("sub", ""))
            check("detail-no-reserve-button", det.get("hasReserveBtn") is False, str(det.get("hasReserveBtn")))
            dt_txt = det.get("text") or ""
            check("detail-no-reserve-available", "예약 가능" not in dt_txt, "예약 가능" in dt_txt and "found" or "absent")
            ov3 = pg.evaluate("()=>({sw:document.documentElement.scrollWidth, iw:window.innerWidth})")
            check("home-overflow-0", ov3["sw"] <= ov3["iw"] + 1, json.dumps(ov3))
        home_errs = list(errs)

        def clean(e):
            if MODE == "local" and ("CORS" in e or "ERR_FAILED" in e or "ERR_CONNECTION_REFUSED" in e or "account-widget" in e or "fonts" in e or "jsdelivr" in e):
                return False
            return True

        all_errs = [e for e in (owner_errs + consent_errs + home_errs) if clean(e)]
        report["console"] = {"total": len(owner_errs) + len(consent_errs) + len(home_errs), "errors": all_errs[:8]}
        check("console-errors-0", len(all_errs) == 0, json.dumps(all_errs[:5], ensure_ascii=False))
        ctx.close()
        b.close()
    if srv:
        srv.shutdown()
    report["fails"] = fails
    os.makedirs("/workspace/.tmp/kamf_fix", exist_ok=True)
    out = os.path.join("/workspace/.tmp/kamf_fix", "qa_for_owners_" + MODE + ".json")
    json.dump(report, open(out, "w"), ensure_ascii=False, indent=1)
    print("REPORT_SAVED", out)
    print("RESULT", "PASS" if not fails else "FAIL", "fails=" + ",".join(fails))
    sys.exit(0 if not fails else 1)


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""KAMF 2026-12-22 — 목록 카드 단순화 · 업종 교정 · place_id 없는 매장 좌표 핀 링크 QA.

usage: python3 tools/qa_clean_card_20261222.py local|live [port]

검증(390x844 · locale ko-KR · GPS = Havana Nha Trang 12.2434355,109.1958304):
 1) 첫 화면 목록 카드 — 카드마다 버튼 1개(「매장 정보」)만. 구글 링크·지도 보기·사장님 시작 없음.
    스크린샷: /workspace/downloads/kamf-clean-card-390.png
 2) 첫 화면 상위 20곳 중 검증(진짜 place_id) 매장 수 — 가중치 보강 확인.
 3) 'Hai sam kho 36 tran phu' — 업종 라벨 '식료품 소매 · 건어물'(슈퍼마켓 아님) 확인.
 4) 그 카드의 상세 시트 — 구글 지도 버튼은 좌표 핀(query=lat,lng) · query_place_id 없음,
    보조 텍스트 링크 '구글에서 이름으로 찾아보기' · 캄프 지도에서 보기 · 사장님 무료 등록 존재.
    상세 스크린샷: /workspace/downloads/kamf-detail-coord-390.png
 5) 진짜 place_id 매장(Cà Phê 40) 상세 — 구글 지도 버튼이 query_place_id 로 직행, 이름 찾기 보조 링크 없음.
 6) '지도에서 보기'(data-dtmap) — 상세를 닫고 지도에 그 매장 포커스 핀·팝업을 연다.
 7) 콘솔/페이지 에러 0.
"""
import json
import os
import sys
import threading
import urllib.request
from functools import partial
from http.server import HTTPServer, SimpleHTTPRequestHandler

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8783
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{PORT}"
SHOT = os.path.abspath(os.path.join(ROOT, "..", "..", "downloads", "kamf-clean-card-390.png"))
SHOT_DETAIL = os.path.abspath(os.path.join(ROOT, "..", "..", "downloads", "kamf-detail-coord-390.png"))
HAVANA = {"latitude": 12.2434355, "longitude": 109.1958304}
HAI_ID = "osm:node/4888981124"
CAFE40_ID = "osm:node/7163175498"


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
    except Exception as e:
        print("  [api proxy err]", url[:110], e)
        route.fulfill(status=502, content_type="application/json",
                      headers={"access-control-allow-origin": "*"}, body='{"ok":false}')


CARDS_JS = """(sel)=>[...document.querySelectorAll(sel)].map(c=>({
    id:c.getAttribute('data-ikid')||'',
    name:(c.querySelector('.ik-name')||{}).innerText||'',
    cat:(c.querySelector('.ik-cat-inline')||{}).innerText||'',
    chip:(c.querySelector('.ik-chip')||{}).innerText||'',
    chipHidden:!!(c.querySelector('.ik-chip')||{}).hidden,
    buttons:c.querySelectorAll('.ik-card-foot button, .ik-card-acts button').length,
    glinks:c.querySelectorAll('.ik-glinks a').length,
    focusBtn:c.querySelectorAll('[data-ikfocus]').length,
    claimBtn:c.querySelectorAll('[data-ikclaim]').length,
    footBtn:(c.querySelector('.ik-card-more')||{}).innerText||''
}))"""


def wait_queries(pg, timeout=45000):
    try:
        pg.wait_for_function("()=>{const s=window.KAMF_IKSAN.batchState().state; return s==='done'||s==='defer'||s==='err';}", timeout=timeout)
    except Exception:
        pass
    try:
        pg.wait_for_function("()=>{const b=document.getElementById('ikGp'); if(!b) return true; return b.getAttribute('aria-busy')!=='true';}", timeout=timeout)
    except Exception:
        pass
    pg.wait_for_timeout(500)


def search_and_open(pg, term):
    pg.fill("#dirSearch", term)
    pg.wait_for_timeout(800)
    try:
        pg.wait_for_selector("#dfSuggest [data-sg-all]", timeout=8000)
        pg.click("#dfSuggest [data-sg-all]")
    except Exception:
        pg.keyboard.press("Enter")
    pg.wait_for_timeout(1000)
    wait_queries(pg)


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

        pg.goto(BASE + "/", wait_until="domcontentloaded")
        pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=90000)
        pg.wait_for_timeout(3500)

        # ── 1) 첫 화면 카드 단순화 ──
        cards = pg.evaluate(CARDS_JS, "#ikGrid .ik-card")
        top = cards[:12]
        report["first_cards"] = top[:4]
        maxbtn = max([c["buttons"] for c in top] or [0])
        maxg = max([c["glinks"] for c in top] or [0])
        focus_n = sum(c["focusBtn"] for c in top)
        claim_n = sum(c["claimBtn"] for c in top)
        check("card-one-button", maxbtn == 1 and all(c["buttons"] == 1 for c in top), "buttons=" + str([c["buttons"] for c in top]))
        check("card-no-glinks", maxg == 0, "glinks max=" + str(maxg))
        check("card-no-focus-claim", focus_n == 0 and claim_n == 0, f"focus={focus_n} claim={claim_n}")
        check("card-foot-label", all("매장 정보" in c["footBtn"] for c in top), str([c["footBtn"] for c in top[:3]]))
        os.makedirs(os.path.dirname(SHOT), exist_ok=True)
        pg.evaluate("""()=>{const c=document.querySelector('#ikGrid .ik-card'); if(c) window.scrollTo(0, c.getBoundingClientRect().top + window.scrollY - 74);}""")
        pg.wait_for_timeout(450)
        pg.screenshot(path=SHOT)
        report["shot_card"] = SHOT

        # ── 2) 첫 화면 상위 20곳 중 검증(진짜 place_id) 매장 수 ──
        verified = pg.evaluate("""()=>{
          const ids=[...document.querySelectorAll('#ikGrid .ik-card')].slice(0,20).map(c=>c.getAttribute('data-ikid'));
          return ids.map(id=>{ const it=window.KAMF_IKSAN.getItem(id); return {name: it&&it.name, gp: it&&it.google_place_id||''}; });
        }""")
        nver = sum(1 for x in verified if x["gp"].startswith("ChI"))
        LANDMARK_NAME_RE = r"(mall|plaza|tower|market|chợ|museum|bảo tàng|pagoda|chùa|church|cathedral|station|airport|sân bay|bridge|island|vinpearl|vincom|백화점|쇼핑몰|시장|박물관|미술관|공원|터미널|성당|교회|사찰|사원|광장|square|관광|명소|夜市)"
        nlmk = pg.evaluate("""(re)=>{
          const rx=new RegExp(re,'i');
          return [...document.querySelectorAll('#ikGrid .ik-card')].slice(0,20).filter(c=>rx.test(c.querySelector('.ik-name').innerText||'')).length;
        }""", LANDMARK_NAME_RE)
        report["top20_verified_place_id"] = nver
        report["top20_landmark_name"] = nlmk
        report["top20"] = verified[:20]
        check("top20-has-verified", nver >= 4, f"{nver}/20 place_id · landmark {nlmk}")
        check("top20-verified-or-landmark>=40%", (nver + nlmk) >= 8, f"{nver}+{nlmk}=" + str(nver + nlmk) + "/20")

        # ── 3) Hai sam kho — 업종 라벨 ──
        search_and_open(pg, "Hai sam kho")
        cx = pg.evaluate(CARDS_JS, "#ikGrid .ik-card")
        card = next((c for c in cx if c["id"] == HAI_ID), None) or next((c for c in cx if "hai sam kho" in (c["name"] or "").lower()), None)
        report["hai_card"] = card
        check("hai-card-found", card is not None, str([c["name"] for c in cx[:6]]))
        if card:
            check("hai-cat-fixed", "건어물" in card["cat"] and "슈퍼마켓" not in card["cat"], card["cat"])
            pg.evaluate("""(id)=>{const c=document.querySelector('#ikGrid .ik-card[data-ikid="'+id+'"]'); if(c) c.scrollIntoView({block:'center'});}""", card["id"])
            pg.wait_for_timeout(300)
            # 카드 아무 곳이나 눌러 상세로 들어간다 (카드 자체 클릭)
            pg.evaluate("""(id)=>{const c=document.querySelector('#ikGrid .ik-card[data-ikid="'+id+'"]'); if(c) c.click();}""", card["id"])
            pg.wait_for_timeout(1200)
            det = pg.evaluate("""()=>{
              const d=document.getElementById('dfDetail');
              const on=!!(d && !d.hidden);
              const pills=[...document.querySelectorAll('#dfDetail .df-dt-pill')].map(a=>({t:a.innerText.trim(), h:a.getAttribute('href')||''}));
              const sub=document.querySelector('#dfDetail .df-dt-gnamesub a');
              return {on, name:(document.querySelector('#dfDetail .df-dt-name')||{}).innerText||'', pills,
                sub: sub?sub.href:'', subText: sub?sub.innerText:'',
                mapBtn: !!document.querySelector('#dfDetail [data-dtmap]'),
                ownerLink: !!document.querySelector('#dfDetail .df-dt-ownerline')};
            }""")
            report["hai_detail"] = det
            check("detail-opens-from-card", det["on"] and "Hai sam kho" in det["name"], det["name"])
            gp_pill = next((x["h"] for x in det["pills"] if "google.com/maps" in x["h"]), "")
            report["hai_detail_google"] = gp_pill
            check("detail-google-coord-pin", "query=12.2440631%2C109.1962554" in gp_pill and "query_place_id" not in gp_pill, gp_pill)
            check("detail-name-search-secondary", "Hai%20sam%20kho%2036%20tran%20phu" in det["sub"], det["sub"])
            check("detail-has-map-button", det["mapBtn"])
            check("detail-has-owner-start", det["ownerLink"])
            pg.wait_for_timeout(400)
            pg.screenshot(path=SHOT_DETAIL)
            report["shot_detail"] = SHOT_DETAIL

            # ── 6) 지도에서 보기 ──
            if det["mapBtn"]:
                pg.click("#dfDetail [data-dtmap]")
                pg.wait_for_timeout(1800)
                foc = pg.evaluate("""()=>({
                  detailOn: !!(document.getElementById('dfDetail') && !document.getElementById('dfDetail').hidden),
                  pin: !!document.querySelector('.ik-focuspin'),
                  popup: (document.querySelector('.leaflet-popup-content')||{}).innerText||'',
                  center: window.KAMF_IKSAN.mapCenter(), zoom: window.KAMF_IKSAN.mapZoom()
                })""")
                report["map_focus"] = foc
                check("map-focus-from-detail", (not foc["detailOn"]) and foc["pin"] and "Hai sam kho" in foc["popup"], json.dumps(foc, ensure_ascii=False)[:200])

        # ── 5) 진짜 place_id 매장 — Cà Phê 40 상세 ──
        search_and_open(pg, "Cà Phê 40")
        cx2 = pg.evaluate(CARDS_JS, "#ikGrid .ik-card")
        c40 = next((c for c in cx2 if c["id"] == CAFE40_ID), None) or next((c for c in cx2 if "cà phê 40" in (c["name"] or "").lower()), None)
        check("cafe40-card-found", c40 is not None, str([c["name"] for c in cx2[:5]]))
        if c40:
            pg.evaluate("""(id)=>{const c=document.querySelector('#ikGrid .ik-card[data-ikid="'+id+'"]'); if(c) c.click();}""", c40["id"])
            pg.wait_for_timeout(1200)
            d40 = pg.evaluate("""()=>{
              const pills=[...document.querySelectorAll('#dfDetail .df-dt-pill')].map(a=>a.getAttribute('href')||'');
              return {on:!!(document.getElementById('dfDetail') && !document.getElementById('dfDetail').hidden),
                gp:pills.find(h=>h.indexOf('google.com/maps')>=0)||'',
                sub:!!document.querySelector('#dfDetail .df-dt-gnamesub a')};
            }""")
            report["cafe40_detail"] = d40
            check("cafe40-pid-direct", "query_place_id=ChIJw3ge7YBncDERTBR7Sl_ED5M" in d40["gp"], d40["gp"])
            check("cafe40-no-name-sub", d40["sub"] is False, str(d40["sub"]))
            pg.click("#dfDetail [data-dtclose]")
            pg.wait_for_timeout(900)

        live_errs = [e for e in errs if not (MODE == "local" and ("CORS" in e or "ERR_FAILED" in e or "ERR_CONNECTION_REFUSED" in e or "account-widget" in e))]
        report["console"] = {"total": len(errs), "filtered": len(errs) - len(live_errs), "errors": live_errs[:5]}
        check("console-errors-0", len(live_errs) == 0, json.dumps(live_errs[:5], ensure_ascii=False))
        report["screenshot"] = SHOT
        report["screenshot_exists"] = os.path.exists(SHOT)
        report["screenshot_detail"] = SHOT_DETAIL
        report["screenshot_detail_exists"] = os.path.exists(SHOT_DETAIL)
        ctx.close()
        b.close()
    if srv:
        srv.shutdown()
    report["fails"] = fails
    print("REPORT_JSON", json.dumps(report, ensure_ascii=False))
    print("RESULT", "PASS" if not fails else "FAIL", "fails=" + ",".join(fails))
    sys.exit(0 if not fails else 1)


if __name__ == "__main__":
    main()

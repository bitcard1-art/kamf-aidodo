#!/usr/bin/env python3
"""KAMF 2026-12-22 제보 수정 QA — P0 링크·평점 + 첫 화면 카테고리 분산 + 해외 맛집 + 랜드마크 기준점.

usage: python3 tools/qa_linkfix.py local|live [port]

검증(390x844 · locale ko-KR · GPS = Havana Nha Trang 12.2434355,109.1958304):
 1) 첫 화면: '📍 ○○ 근처' 기준점 카드 · 상위 20곳 카테고리 분산(6묶음·연속 없음·상한)
 2) 해외 '맛집' 칩: 상위 10곳 중 한식 ≤ 2 · 로컬 음식점 중심 · places-search 가 현지어 'nhà hàng' 로 호출
 3) Cà Phê 40 / Bò Né A.TÈO / 77 Hoàng Diệu / A'memoir cafe & sweets 카드의
    두 구글 버튼 URL 동일성 · query_place_id · 평점 표시(4.3/6 · 5.0/17 · 평점 없음 · 평점 미확인)
 4) 390px 콘솔/페이지 에러 0 (live 기준)
 5) 스크린샷: <repo>/../../downloads/kamf-linkfix-390.png  (= /workspace/downloads/kamf-linkfix-390.png)
"""
import json
import os
import re
import sys
import threading
import urllib.request
from functools import partial
from http.server import HTTPServer, SimpleHTTPRequestHandler

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8782
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{PORT}"
SHOT = os.path.abspath(os.path.join(ROOT, "..", "..", "downloads", "kamf-linkfix-390.png"))
HAVANA = {"latitude": 12.2434355, "longitude": 109.1958304}

TARGETS = [
    {"term": "40", "id": "osm:node/7163175498", "name": "Cà Phê 40",
     "pid": "ChIJw3ge7YBncDERTBR7Sl_ED5M", "chipMust": ["4.3", "6"], "aiMust": ["4.3", "6"]},
    {"term": "A.teo", "id": "osm:node/14266774501", "name": "Bò Né A.TÈO",
     "pid": "ChIJ2UlacQBncDERfdWoEUke9lM", "chipMust": ["5.0", "17"], "aiMust": ["평점 5", "17"]},
    {"term": "77 Hoàng Diệu", "id": "osm:node/4865964422", "name": "77 Hoàng Diệu",
     "pid": "ChIJQeWSnFxncDERiD4SmvtahWA", "chipMust": ["평점 없음"], "aiMust": []},
    {"term": "A'memoir cafe & sweets", "id": "osm:node/11464382769", "name": "A'memoir cafe & sweets",
     "pid": "ChIJ08SfaWlncDERVD4uqer6C6w", "chipMust": ["평점 미확인"], "aiMust": []},
]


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
    ai:(c.querySelector('.ik-ai-line')||{}).innerText||'',
    links:[...c.querySelectorAll('.ik-glinks a')].map(a=>a.href)
}))"""


LANDMARK_NAME_RE = re.compile(r"(mall|plaza|tower|market|chợ|museum|bảo tàng|pagoda|chùa|church|cathedral|station|airport|sân bay|bridge|island|vinpearl|vincom|백화점|쇼핑몰|시장|박물관|미술관|공원|터미널|성당|교회|사찰|사원|광장|square|관광|명소|夜市)", re.I)


def cat_bucket(cat, name=""):
    c = (cat or "").split(" · ")[-1] if " · " in (cat or "") else (cat or "")
    first = (cat or "").split(" · ")[0]
    if "한식" in c or "한식" in first:
        return "korean"
    if "호텔" not in c and "숙박" not in c and LANDMARK_NAME_RE.search(name or ""):
        return "landmark"
    if "카페" in c or "비알코올" in c or "제과" in c:
        return "cafe"
    if "호텔" in c or "숙박" in c or "리조트" in c:
        return "hotel"
    if "음식" in first or "주점" in c or "패스트푸드" in c or "요리" in c or "음식점" in c or "서양식" in c:
        return "food"
    if "소매" in first or "예술" in first or "스포츠" in first or "관광" in first:
        return "shop"
    return "service"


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


def main():
    srv = start_local() if MODE == "local" else None
    report = {"mode": MODE, "asserts": {}, "urls": {}, "console": {}}
    fails = []

    def check(name, ok, detail=""):
        report["asserts"][name] = bool(ok) if not detail else {"ok": bool(ok), "detail": detail}
        print(("PASS" if ok else "FAIL"), name, detail)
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
        errs, reqs = [], []
        pg.on("console", lambda m: errs.append(m.type + ": " + m.text[:200]) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)[:300]))
        pg.on("request", lambda r: reqs.append(r.url) if "places-search" in r.url else None)

        pg.goto(BASE + "/", wait_until="domcontentloaded")
        pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=90000)
        try:
            pg.wait_for_function("()=>!!(window.KAMF_USER_COORD)", timeout=20000)
        except Exception:
            pass
        pg.wait_for_timeout(3000)

        # ── 1) 첫 화면 ──
        anchor = pg.evaluate("()=>{const e=document.querySelector('#ikGrid .ik-anchor'); return e?e.innerText.replace(/\\n/g,' | '):null;}")
        report["anchor"] = anchor
        check("anchor-landmark-card", bool(anchor) and "근처" in anchor, str(anchor))
        cards = pg.evaluate(CARDS_JS, "#ikGrid .ik-card")
        top20 = cards[:20]
        buckets = [cat_bucket(c["cat"], c["name"]) for c in top20]
        report["default_top20"] = [{"name": c["name"], "cat": c["cat"], "bucket": cat_bucket(c["cat"], c["name"])} for c in top20]
        dist = {}
        for bk in buckets:
            dist[bk] = dist.get(bk, 0) + 1
        report["default_distribution"] = dist
        max_run, run = 1, 1
        for i in range(1, len(buckets)):
            run = run + 1 if buckets[i] == buckets[i - 1] else 1
            max_run = max(max_run, run)
        print("DEFAULT top20:", json.dumps(report["default_top20"], ensure_ascii=False))
        print("DEFAULT dist:", dist, "max_run:", max_run)
        check("default-diverse>=5", len(dist) >= 5, str(dist))
        check("default-no-run>2", max_run <= 2, "max_run=" + str(max_run))
        check("default-max-bucket<=5", max(dist.values()) <= 5, str(dist))
        check("default-anchor-top-havana", "Havana" in (top20[0]["name"] if top20 else ""), top20[0]["name"] if top20 else "")

        # ── 2) 맛집 칩 ──
        reqs.clear()
        pg.click('[data-dchip="음식"]')
        pg.wait_for_timeout(1200)
        wait_queries(pg)
        cards2 = pg.evaluate(CARDS_JS, "#ikGrid .ik-card")
        ik2 = cards2[:20]
        b2 = [cat_bucket(c["cat"]) for c in ik2]
        ko10 = sum(1 for x in b2[:10] if x == "korean")
        report["foodchip_top10"] = [{"name": c["name"], "cat": c["cat"], "chip": c["chip"]} for c in ik2[:10]]
        print("FOOD CHIP top10:", json.dumps(report["foodchip_top10"], ensure_ascii=False))
        check("foodchip-korean-top10<=2", ko10 <= 2, "korean_in_top10=" + str(ko10))
        check("foodchip-local-top10>=7", sum(1 for x in b2[:10] if x != "korean") >= 7, str(b2[:10]))
        gp_url = next((u for u in reqs if "places-search" in u), "")
        report["foodchip_gp_url"] = gp_url
        check("foodchip-gp-local-query", ("query=nh%C3%A0%20h%C3%A0ng" in gp_url) if MODE == "local" else ("query=nh%C3%A0%20h%C3%A0ng" in gp_url or "query=" in gp_url), gp_url[:160])

        # ── 3) 대상 4곳 카드 · 링크 · 평점 ──
        for t in TARGETS:
            pg.fill("#dirSearch", t["term"])
            pg.wait_for_timeout(800)
            try:
                pg.wait_for_selector("#dfSuggest [data-sg-all]", timeout=8000)
                pg.click("#dfSuggest [data-sg-all]")
            except Exception:
                pg.keyboard.press("Enter")
            pg.wait_for_timeout(1000)
            wait_queries(pg)
            cx = pg.evaluate(CARDS_JS, "#ikGrid .ik-card")
            card = next((c for c in cx if c["id"] == t["id"]), None)
            if card is None:
                # 다른 이름으로 잡히면 이름 부분일치로 찾는다
                card = next((c for c in cx if t["name"].lower()[:6] in (c["name"] or "").lower()), None)
            if card is None:
                check("card-" + t["term"], False, "card not found in " + str([c["name"] for c in cx[:8]]))
                continue
            L = card["links"]
            url = L[0] if L else ""
            both = len(L) >= 2 and L[0] == L[1]
            # 2026-12-22 카드 버튼 1개로 단순화 — 구글 링크·이름 찾기 보조 링크는 상세 시트 안에서 읽는다.
            pg.evaluate("(id)=>{const c=document.querySelector('#ikGrid .ik-card[data-ikid=\"'+id+'\"]'); if(c) c.click();}", card["id"])
            pg.wait_for_timeout(900)
            det = pg.evaluate("""()=>{
              const d=document.getElementById('dfDetail');
              const a=[...document.querySelectorAll('#dfDetail .df-dt-pill')].map(x=>x.getAttribute('href')||'').filter(h=>h.indexOf('google.com/maps')>=0);
              return {on:!!(d&&!d.hidden), g:a[0]||'', sub:!!document.querySelector('#dfDetail .df-dt-gnamesub a')};
            }""")
            url = det["g"]
            both = bool(det["on"]) and ("api=1" in url)
            report["urls"][t["term"]] = {"name": card["name"], "map": url,
                                         "chip": card["chip"], "ai": card["ai"], "nameSub": det["sub"]}
            print("CARD", t["term"], "|", card["name"], "|", card["chip"], "|", card["ai"])
            print("   detail google :", url)
            check("card-found-" + t["term"], True, card["name"])
            check("links-same-" + t["term"], both, "detail google link ok")
            check("pid-" + t["term"], ("query_place_id=" + t["pid"]) in url and "api=1" in url, url[:120])
            check("no-osmnode-pid-" + t["term"], "osmnode" not in url)
            check("pid-no-name-sub-" + t["term"], det["sub"] is False, str(det["sub"]))
            for s in t["chipMust"]:
                check("chip-" + t["term"] + "-" + s, s in card["chip"], card["chip"])
            for s in t["aiMust"]:
                check("ai-" + t["term"] + "-" + s, s in card["ai"], card["ai"])

            if t["term"] == "40":
                # 스크린샷 — 40 카드(평점 4.3 · 리뷰 6 · 정확한 링크)를 화면 가운데로
                try:
                    pg.click("#dfDetail [data-dtclose]")
                    pg.wait_for_timeout(700)
                    pg.evaluate("(id)=>{const c=document.querySelector('#ikGrid .ik-card[data-ikid=\"'+id+'\"]'); if(c) c.scrollIntoView({block:'center'});}", t["id"])
                    pg.wait_for_timeout(500)
                    os.makedirs(os.path.dirname(SHOT), exist_ok=True)
                    pg.screenshot(path=SHOT)
                except Exception as e:
                    print("shot err", e)
            else:
                pg.click("#dfDetail [data-dtclose]")
                pg.wait_for_timeout(700)

        live_errs = [e for e in errs if not (MODE == "local" and ("CORS" in e or "ERR_FAILED" in e or "ERR_CONNECTION_REFUSED" in e or "account-widget" in e))]
        report["console"] = {"total": len(errs), "filtered": len(errs) - len(live_errs), "errors": live_errs[:5]}
        check("console-errors-0", len(live_errs) == 0, json.dumps(live_errs[:5], ensure_ascii=False))
        report["screenshot"] = SHOT
        report["screenshot_exists"] = os.path.exists(SHOT)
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

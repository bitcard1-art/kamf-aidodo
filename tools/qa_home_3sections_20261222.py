#!/usr/bin/env python3
"""KAMF 2026-12-22 (74차) — 첫 화면 3섹션 가로 캐러셀 QA.

usage: python3 tools/qa_home_3sections_20261222.py live|local [port]

검증(390×844 · locale ko-KR · GPS = Havana Nha Trang 12.2434355,109.1958304):
 1) 첫 화면: #dfHome3 보임 · 3섹션(주변 핫플 둘러보기 · 대표 명소 · 숙박시설) · 각 섹션 카드 ≤8 ·
    가로 스크롤(row.scrollWidth > clientWidth) · 섹션별 더보기/모든 호텔 보기 버튼
 2) 전체 목록 미노출: #ikGrid hidden · #dfLandmarks hidden · `.ik-results-head` hidden · 가로 넘침 0
 3) 카드: 상호 · 검증 별점(있을 때만) · 업종/거리 1줄. 핫플/숙박 모두 `★` 있음 · 검증 136곳 반영 확인
 4) 핫플 카드 클릭 → 상세(dfDetail) 열림 → 닫으면 3섹션 첫 화면 그대로
 5) 대표 명소 카드 클릭 → 상세(랜드마크) → 닫기
 6) `더보기 ›` → 기존 전체 목록(#ikGrid) 보임 · 3섹션 숨김
 7) `모든 호텔 보기 ›` → 숙박 칩 활성 · 호텔 목록(head 에 '호텔') · 3섹션 숨김
 8) 콘솔/페이지 에러 0 · 스크린샷 /workspace/downloads/kamf-home-3sections-390.png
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
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8785
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{PORT}"
DL = "/workspace/downloads"
SHOT = os.path.join(DL, "kamf-home-3sections-390.png")
SHOT_TOP = os.path.join(DL, "kamf-home-3sections-top-390.png")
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
    except Exception as e:
        print("  [api proxy err]", url[:110], e)
        route.fulfill(status=502, content_type="application/json",
                      headers={"access-control-allow-origin": "*"}, body='{"ok":false}')


HOME_JS = """()=>{
  const box=document.getElementById('dfHome3');
  const secs=[...document.querySelectorAll('#dfHome3 .df-h3')].map(s=>({
    title:(s.querySelector('.df-h3-h b')||{}).innerText||'',
    sub:(s.querySelector('.df-h3-h span')||{}).innerText||'',
    n:s.querySelectorAll('.df-h3-c').length,
    more:(s.querySelector('.df-h3-more')||{}).innerText||'',
    rowW:(s.querySelector('.df-h3-row')||{}).scrollWidth||0,
    clientW:(s.querySelector('.df-h3-row')||{}).clientWidth||0,
    cards:[...s.querySelectorAll('.df-h3-c')].slice(0,8).map(c=>({
      name:(c.querySelector('.df-h3-n')||{}).innerText||'',
      rate:(c.querySelector('.df-h3-r')||{}).innerText||'',
      sub:(c.querySelector('.df-h3-s')||{}).innerText||'',
      kind:c.getAttribute('data-h3-kind'), idx:c.getAttribute('data-h3-idx'),
      thumb:!!c.querySelector('.df-h3-th img')
    }))
  }));
  return {
    shown: !!(box && !box.hidden),
    secs: secs,
    ikGridHidden: !!(document.getElementById('ikGrid')||{}).hidden,
    lmkHidden: !!(document.getElementById('dfLandmarks')||{}).hidden,
    headHidden: !!document.querySelector('#dirFront .ik-results-head') ? document.querySelector('#dirFront .ik-results-head').hidden : null,
    overflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
    chips: [...document.querySelectorAll('[data-dchip]')].map(b=>({k:b.dataset.dchip, on:b.classList.contains('is-on')}))
  };
}"""


def main():
    srv = start_local() if MODE == "local" else None
    report = {"mode": MODE, "asserts": {}, "console": {}}
    fails = []

    def check(name, ok, detail=""):
        report["asserts"][name] = {"ok": bool(ok), "detail": str(detail)[:500]}
        print(("PASS" if ok else "FAIL"), name, str(detail)[:260])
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
        try:
            pg.wait_for_function("()=>{const b=document.getElementById('dfHome3'); return b && !b.hidden && b.querySelectorAll('.df-h3').length>0;}", timeout=15000)
        except Exception:
            pass
        pg.wait_for_timeout(700)

        home = pg.evaluate(HOME_JS)
        report["home"] = home
        print("HOME:", json.dumps({k: home[k] for k in ("shown", "ikGridHidden", "lmkHidden", "headHidden", "overflow")}, ensure_ascii=False))
        for s in home["secs"]:
            print("  SEC:", s["title"], "|", s["sub"], "| cards", s["n"], "| more:", s["more"], "| rowW", s["rowW"], "clientW", s["clientW"])
            for c in s["cards"][:3]:
                print("     ", c["name"], "|", c["rate"], "|", c["sub"], "|", c["kind"], c["idx"], "thumb" if c["thumb"] else "NO-THUMB")
        titles = [s["title"] for s in home["secs"]]
        nsec = len(home["secs"])
        check("home-shown-3-sections", home["shown"] and nsec == 3, f"n={nsec} {titles}")
        check("home-section-titles", any("핫플" in t for t in titles) and any("명소" in t for t in titles) and any("숙박" in t for t in titles), str(titles))
        check("home-cards<=8-each", all(0 < s["n"] <= 8 for s in home["secs"]), str([s["n"] for s in home["secs"]]))
        check("home-rows-horizontal-scroll", all(s["rowW"] > s["clientW"] for s in home["secs"]), str([(s["rowW"], s["clientW"]) for s in home["secs"]]))
        check("home-more-buttons", all(("더보기" in s["more"]) for s in home["secs"][:2]) and ("모든 호텔 보기" in home["secs"][2]["more"]), str([s["more"] for s in home["secs"]]))
        check("home-list-hidden-default", home["ikGridHidden"] and home["lmkHidden"] and home["headHidden"] is True, f"grid={home['ikGridHidden']} lmk={home['lmkHidden']} head={home['headHidden']}")
        check("home-no-overflow", home["overflow"] == 0, home["overflow"])
        hot = home["secs"][0]["cards"] if nsec > 0 else []
        stay = home["secs"][2]["cards"] if nsec > 2 else []
        lmk = home["secs"][1]["cards"] if nsec > 1 else []
        check("home-hot-has-verified-ratings", all(("★" in c["rate"]) for c in hot) and len(hot) >= 6, str([(c["name"], c["rate"]) for c in hot[:4]]))
        check("home-stay-has-verified-ratings", all(("★" in c["rate"]) for c in stay) and len(stay) >= 6, str([(c["name"], c["rate"]) for c in stay[:4]]))
        check("home-lmk-has-cards", len(lmk) >= 6 and all(c["thumb"] for c in lmk[:3]), str([(c["name"], c["sub"]) for c in lmk[:3]]))
        check("home-cards-have-thumbs", all(c["thumb"] for c in (hot + lmk + stay)), "thumbs")

        pg.evaluate("()=>window.scrollTo(0,0)")
        pg.wait_for_timeout(300)
        os.makedirs(DL, exist_ok=True)
        pg.screenshot(path=SHOT_TOP)
        report["shot_top"] = SHOT_TOP
        # 3섹션이 한 화면에 들어오는 위치로 스크롤해 메인 스크린샷
        pg.evaluate("()=>{const b=document.getElementById('dfHome3'); const r=b.getBoundingClientRect(); window.scrollTo(0, window.scrollY + r.top - 70);}")
        pg.wait_for_timeout(400)
        pg.screenshot(path=SHOT)
        report["shot"] = SHOT
        pg.evaluate("()=>window.scrollTo(0,0)")
        pg.wait_for_timeout(200)

        # ── 카드 클릭 → 상세 → 닫기 → 3섹션 유지 ──
        pg.evaluate("()=>{const c=document.querySelector('#dfHome3 [data-h3-kind=\"hot\"]'); if(c) c.click();}")
        pg.wait_for_timeout(2500)
        det = pg.evaluate("""()=>({on:!!(document.getElementById('dfDetail')&&!document.getElementById('dfDetail').hidden), name:(document.querySelector('#dfDetail .df-dt-name')||{}).innerText||'', rate:(document.querySelector('#dfDetail .df-dt-rate')||{}).innerText||''})""")
        report["hot_detail"] = det
        check("home-hot-card-opens-detail", det["on"] and bool(det["name"]), json.dumps(det, ensure_ascii=False))
        if det["on"]:
            pg.click("#dfDetail [data-dtclose]")
            pg.wait_for_timeout(1200)
        back = pg.evaluate(HOME_JS)
        check("home-returns-after-detail-close", back["shown"] and len(back["secs"]) == 3, f"shown={back['shown']} secs={len(back['secs'])}")

        # ── 대표 명소 카드 클릭 → 상세 → 닫기 ──
        pg.evaluate("()=>{const c=document.querySelector('#dfHome3 [data-h3-kind=\"lmk\"]'); if(c) c.click();}")
        pg.wait_for_timeout(2500)
        det2 = pg.evaluate("""()=>({on:!!(document.getElementById('dfDetail')&&!document.getElementById('dfDetail').hidden), name:(document.querySelector('#dfDetail .df-dt-name')||{}).innerText||''})""")
        report["lmk_detail"] = det2
        check("home-lmk-card-opens-detail", det2["on"] and bool(det2["name"]), json.dumps(det2, ensure_ascii=False))
        if det2["on"]:
            pg.click("#dfDetail [data-dtclose]")
            pg.wait_for_timeout(1200)

        # ── 숙박 카드 → 상세 ──
        pg.evaluate("()=>{const c=document.querySelector('#dfHome3 [data-h3-kind=\"stay\"]'); if(c) c.click();}")
        pg.wait_for_timeout(2500)
        det3 = pg.evaluate("""()=>({on:!!(document.getElementById('dfDetail')&&!document.getElementById('dfDetail').hidden), name:(document.querySelector('#dfDetail .df-dt-name')||{}).innerText||'', rate:(document.querySelector('#dfDetail .df-dt-rate')||{}).innerText||''})""")
        report["stay_detail"] = det3
        check("home-stay-card-opens-detail", det3["on"] and bool(det3["name"]), json.dumps(det3, ensure_ascii=False))
        if det3["on"]:
            pg.click("#dfDetail [data-dtclose]")
            pg.wait_for_timeout(1200)

        # ── 더보기 ›  → 전체 목록 ──
        pg.evaluate("()=>{const b=document.querySelector('#dfHome3 [data-h3-more=\"hot\"]'); if(b) b.click();}")
        pg.wait_for_timeout(1500)
        lst = pg.evaluate("""()=>({
          homeShown: !!(document.getElementById('dfHome3')&&!document.getElementById('dfHome3').hidden),
          gridHidden: !!(document.getElementById('ikGrid')||{}).hidden,
          cards: document.querySelectorAll('#ikGrid .ik-card').length,
          head: (document.querySelector('#dirFront .ik-results-head')||{}).innerText||''
        })""")
        report["after_more"] = lst
        check("home-more-opens-full-list", (not lst["homeShown"]) and (not lst["gridHidden"]) and lst["cards"] > 0, json.dumps(lst, ensure_ascii=False))
        lmk_after = pg.evaluate("()=>!!(document.getElementById('dfLandmarks')&&!document.getElementById('dfLandmarks').hidden)")
        report["after_more_landmarks"] = lmk_after
        check("home-more-restores-landmarks", lmk_after is True, str(lmk_after))

        # ── reload → 모든 호텔 보기 › → 숙박 칩·호텔 목록 ──
        pg.reload(wait_until="domcontentloaded")
        pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=90000)
        pg.wait_for_timeout(3500)
        try:
            pg.wait_for_function("()=>{const b=document.getElementById('dfHome3'); return b && !b.hidden && b.querySelectorAll('.df-h3').length>0;}", timeout=15000)
        except Exception:
            pass
        pg.evaluate("()=>{const b=document.querySelector('#dfHome3 [data-h3-more=\"stay\"]'); if(b) b.click();}")
        pg.wait_for_timeout(2500)
        stay = pg.evaluate("""()=>({
          homeShown: !!(document.getElementById('dfHome3')&&!document.getElementById('dfHome3').hidden),
          gridHidden: !!(document.getElementById('ikGrid')||{}).hidden,
          cards: [...document.querySelectorAll('#ikGrid .ik-card .ik-name')].slice(0,6).map(e=>e.innerText.trim()),
          head: (document.querySelector('#dirFront .ik-results-head')||{}).innerText||'',
          chipOn: [...document.querySelectorAll('[data-dchip].is-on')].map(b=>b.dataset.dchip)
        })""")
        report["all_hotels"] = stay
        check("home-all-hotels-chip-and-list", (not stay["homeShown"]) and (not stay["gridHidden"]) and stay["cards"] and ("숙박" in stay["chipOn"]) and ("호텔" in stay["head"]), json.dumps(stay, ensure_ascii=False)[:300])

        live_errs = [e for e in errs if not (MODE == "local" and ("CORS" in e or "ERR_FAILED" in e or "ERR_CONNECTION_REFUSED" in e or "account-widget" in e or "AbortError" in e))]
        report["console"] = {"total": len(errs), "errors": live_errs[:5]}
        check("console-errors-0", len(live_errs) == 0, json.dumps(live_errs[:5], ensure_ascii=False))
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

#!/usr/bin/env python3
"""KAMF 2026-12-23 — "서울 강남역" 3건 검증 (노란 배너 · 지역명 쪼개짐 · 지도 타일/안내 툴팁).

usage: python3 tools/qa_kamf_gangnam_20261223.py [live|local] [port]

검증 (Playwright 390×844 · ko-KR · 모바일 UA · 터치):
  시나리오 A: GPS 서울시청 / 시나리오 B: GPS 나트랑(실제 제보 당시 기기 상태)
  1) 첫 화면 노란 배너 #plNetNotice hidden
  2) #dirSearch 에 "서울 강남역" 입력 → Enter
     · AI 한 줄 요약: "지하철역 인식: “강남역” → 서울특별시 강남구" · "“강남역” 관련 매장 N곳" (N ≥ 100, 19,094 아님)
     · "“역” 관련 매장" / 19,094 없음 (지역명 강남 + "역" 한 글자 쪼개짐 해소)
     · 통합 검색 결과(ikGp) 카드 ≥ 20 · 지도 강남권 이동 · 타일 정상 로드(깨짐 0)
  3) 노란 배너 0건(검색 중·후 hidden 유지) · 콘솔 error 0 · 실패 API 요청 0 · 4xx/5xx API 0
  4) 지도 첫 탭 안내 툴팁: 2줄 이하·짧은 문구·2.6초 뒤 자동 사라짐
  5) 회귀: /seoul-sikdang/ HTTP 200 · /mcp/public kamf_search_stores "익산 삼겹살집"·"익산 삼겹살" 1등 서울식당
라이브 스크린샷: /workspace/downloads/kamf-gangnam-fixed-390.png
"""
import json
import os
import sys
import time
import urllib.request
import re

os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.libs/ext/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

MODE = sys.argv[1] if len(sys.argv) > 1 else "live"
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{int(sys.argv[2]) if len(sys.argv) > 2 else 8798}"
SHOT = "/workspace/downloads/kamf-gangnam-fixed-390.png"
OUT = "/workspace/.scratch/kamf_gangnam_20261223/qa_live_result.json"
UA = "Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36"
QUERY = "서울 강남역"

SCENARIOS = [
    {"name": "A_seoul_gps", "lat": 37.5665, "lng": 126.9780, "city": "Seoul", "cc": "KR"},
    {"name": "B_nhatrang_gps", "lat": 12.2433, "lng": 109.19619, "city": "Nha Trang", "cc": "VN"},
]

report = {"mode": MODE, "asserts": {}, "scenarios": {}}
fails = []


def check(name, ok, detail=""):
    report["asserts"][name] = {"ok": bool(ok), "detail": str(detail)[:400]}
    print(("PASS" if ok else "FAIL"), name, str(detail)[:220])
    if not ok:
        fails.append(name)


STATE_JS = """() => {
  const ai = document.querySelector('#dfAiNote');
  const n = document.getElementById('plNetNotice');
  const tiles = [...document.querySelectorAll('img.leaflet-tile')];
  const toastEl = document.getElementById('toast');
  return {
    ai: ai ? (ai.innerText || '').split(String.fromCharCode(10)).join(' | ') : '',
    notice: n ? !n.hidden : null,
    region: (window.KAMF_IKSAN && window.KAMF_IKSAN.regionName) ? window.KAMF_IKSAN.regionName() : '',
    code: (window.KAMF_IKSAN && window.KAMF_IKSAN.region) ? window.KAMF_IKSAN.region() : '',
    cards: document.querySelectorAll('#ikGrid .ik-card').length,
    ikCount: (document.getElementById('ikCount') || {}).textContent || '',
    gpHidden: (document.getElementById('ikGp') || {}).hidden,
    gpCards: document.querySelectorAll('#ikGpGrid .ik-card').length,
    gpCount: (document.getElementById('ikGpCount') || {}).textContent || '',
    map: (window.KAMF_MAP_STATE ? window.KAMF_MAP_STATE() : null),
    tiles: tiles.length,
    tilesLoaded: tiles.filter(t => t.complete && t.naturalWidth > 0).length,
    tileBroken: tiles.filter(t => t.complete && t.naturalWidth === 0).length,
    toast: toastEl ? { on: toastEl.classList.contains('on'), text: toastEl.textContent, h: Math.round(toastEl.getBoundingClientRect().height) } : null,
    overflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
  };
}"""


def run_scenario(pw, sc, shot_path=None):
    b = pw.chromium.launch(headless=True, args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", has_touch=True, is_mobile=True,
                        geolocation={"latitude": sc["lat"], "longitude": sc["lng"]}, permissions=["geolocation"], user_agent=UA)
    ip_body = json.dumps({"ok": True, "lat": sc["lat"], "lng": sc["lng"], "city": sc["city"], "country_code": sc["cc"], "source": "ip-api"})
    ctx.route("**/v1/kamf/geoip**", lambda r: r.fulfill(status=200, content_type="application/json",
              headers={"access-control-allow-origin": "*"}, body=ip_body))
    pg = ctx.new_page()
    errs, api, failed = [], [], []
    pg.on("console", lambda m: errs.append(m.text[:200]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)[:200]))

    def on_resp(r):
        if "api.aidodo.kr" in r.url:
            api.append([r.status, r.url.split("/v1/")[-1][:120]])
    pg.on("response", on_resp)
    pg.on("requestfailed", lambda r: failed.append(r.url[:140]) if "api.aidodo.kr" in r.url else None)

    pg.goto(BASE + "/", wait_until="load", timeout=90000)
    pg.wait_for_timeout(3500)
    s0 = pg.evaluate(STATE_JS)
    check(f"{sc['name']}_initial_notice_hidden", s0["notice"] is False, s0["notice"])

    si = pg.locator("#dirSearch:visible").first
    si.click()
    si.type(QUERY, delay=45)
    pg.wait_for_timeout(700)
    t0 = time.time()
    si.press("Enter")
    st = s0
    for _ in range(90):
        time.sleep(0.5)
        try:
            st = pg.evaluate(STATE_JS)
        except Exception:
            continue
        mm = re.search(r"관련 매장\s*([\d,]+)\s*곳", st["ai"] or "")
        nn = int(mm.group(1).replace(",", "")) if mm else 0
        if ("강남역" in st["ai"] and nn >= 100 and st["gpCards"] >= 18
                and st["tilesLoaded"] > 0):
            break
    time.sleep(2.0)
    st = pg.evaluate(STATE_JS)
    elapsed = round(time.time() - t0, 1)
    sc_rec = {"elapsed_s": elapsed, "state": st, "api": api[-10:], "failed": failed[:6], "console": errs[:6]}
    report["scenarios"][sc["name"]] = sc_rec
    print(f"[{sc['name']}] elapsed {elapsed}s region={st['region']}({st['code']}) ai={st['ai'][:140]}")

    check(f"{sc['name']}_ai_station_detected", ("지하철역 인식" in st["ai"] and "강남역" in st["ai"] and "강남구" in st["ai"]), st["ai"][:180])
    check(f"{sc['name']}_no_split_19094", ("19,094" not in st["ai"] and "19094" not in st["ai"] and "“역” 관련" not in st["ai"] and "19,094" not in st["ikCount"]), st["ai"][:160])
    m = re.search(r"관련 매장\s*([\d,]+)\s*곳", st["ai"])
    n_total = int(m.group(1).replace(",", "")) if m else 0
    check(f"{sc['name']}_result_count_reasonable", 100 <= n_total < 5000, n_total)
    check(f"{sc['name']}_region_gangnam", st["code"] == "11680", st["code"])
    check(f"{sc['name']}_gp_list_rendered", (st["gpHidden"] is False and st["gpCards"] >= 20), f"cards={st['gpCards']} cnt={st['gpCount']}")
    mp = st["map"] or {}
    check(f"{sc['name']}_map_moved_to_gangnam", 37.44 <= float(mp.get("lat", 0)) <= 37.54 and 126.95 <= float(mp.get("lng", 0)) <= 127.12 and float(mp.get("zoom", 0)) >= 11, mp)
    check(f"{sc['name']}_tiles_rendered", st["tilesLoaded"] >= 4 and st["tileBroken"] == 0, f"loaded={st['tilesLoaded']}/{st['tiles']} broken={st['tileBroken']}")
    check(f"{sc['name']}_no_net_notice", st["notice"] is False, st["notice"])
    check(f"{sc['name']}_console_error_0", len(errs) == 0, errs[:3])
    check(f"{sc['name']}_api_failed_0", len(failed) == 0 and all(a[0] < 400 for a in api if "geoip" not in a[1] or True), f"failed={failed[:2]} api={[a[0] for a in api[-5:]]}")
    check(f"{sc['name']}_no_horizontal_overflow", st["overflow"] == 0, st["overflow"])

    if shot_path:
        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.wait_for_timeout(700)
        pg.screenshot(path=shot_path)

    # 지도 첫 탭 안내 툴팁 — 2줄 이하 · 짧은 문구 · 2.6초 뒤 자동 사라짐
    pg.evaluate("() => window.scrollTo(0, 0)")
    pg.wait_for_timeout(400)
    box = pg.evaluate("() => { const m = document.getElementById('dfMap'); const r = m.getBoundingClientRect(); return {x:r.x, y:r.y, w:r.width, h:r.height}; }")
    if box["w"] > 0 and box["h"] > 0:
        pg.touchscreen.tap(box["x"] + box["w"] * 0.5, box["y"] + max(20, box["h"] * 0.25))
        pg.wait_for_timeout(250)
        ts = pg.evaluate(STATE_JS)["toast"] or {}
        check(f"{sc['name']}_toast_short", ts.get("on") is True and len(ts.get("text", "")) <= 40 and int(ts.get("h", 999)) <= 44, ts)
        pg.wait_for_timeout(2900)
        ts2 = pg.evaluate(STATE_JS)["toast"] or {}
        check(f"{sc['name']}_toast_autohide", ts2.get("on") is False, ts2)
    b.close()


def mcp_check():
    url = "https://api.aidodo.kr/mcp/public"

    def post(payload, sid=None):
        h = {"Content-Type": "application/json", "Accept": "application/json, text/event-stream"}
        if sid:
            h["Mcp-Session-Id"] = sid
        req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers=h, method="POST")
        with urllib.request.urlopen(req, timeout=120) as r:
            return dict(r.headers), r.read().decode("utf-8", "replace")

    h, _ = post({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "qa", "version": "1.0"}}})
    sid = h.get("Mcp-Session-Id") or h.get("mcp-session-id")
    for i, q in enumerate(["삼겹살집", "삼겹살"]):
        h, body = post({"jsonrpc": "2.0", "id": 20 + i, "method": "tools/call", "params": {"name": "kamf_search_stores", "arguments": {"area": "익산", "query": q, "limit": 5}}}, sid)
        first = ""
        msgs = [json.loads(l[5:].strip()) for l in body.splitlines() if l.startswith("data:") and l[5:].strip()]
        if not msgs and body.strip():
            try:
                msgs = [json.loads(body)]
            except Exception:
                msgs = []
        for m in msgs:
            if "result" in m:
                sts = (m["result"].get("structuredContent") or {}).get("stores") or []
                first = sts[0].get("name", "") if sts else ""
        check(f"mcp_iksan_{q}_first_seoul", first == "서울식당", first)


def main():
    with sync_playwright() as pw:
        for sc in SCENARIOS:
            run_scenario(pw, sc, shot_path=SHOT if sc["name"] == "A_seoul_gps" else None)
    # 회귀: 정적 GEO 페이지 200
    try:
        with urllib.request.urlopen("https://kamf.aidodo.kr/seoul-sikdang/", timeout=30) as r:
            code = r.status
            ln = len(r.read())
    except Exception as e:
        code, ln = 0, 0
    check("seoul_sikdang_http_200", code == 200, f"{code} {ln}b")
    try:
        mcp_check()
    except Exception as e:
        check("mcp_public_regression", False, str(e)[:200])
    report["fails"] = fails
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(report, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("RESULT:", "ALL PASS" if not fails else f"{len(fails)} FAIL: {fails}")
    sys.exit(0 if not fails else 1)


if __name__ == "__main__":
    main()

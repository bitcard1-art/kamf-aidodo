#!/usr/bin/env python3
"""KAMF 첫 화면 '디폴트 현위치' Playwright 검증 (2026-12-21).

usage: python3 tools/qa_geo_default.py local|live [port]

시나리오 × 뷰포트(390×844 · 1440×900)
  nt_gps      — 나트랑 GPS 허용(geolocation=Nha Trang, permission granted) + IP 위치도 나트랑
  nt_prompt   — 나트랑 첫 방문자(prompt: 위치 권한 미부여) + IP 위치 나트랑 → GPS 없이도 나트랑 먼저
  seoul_gps   — 서울 좌표(서울시청) GPS 허용 + IP 위치 서울
  seoul_prompt— 서울 첫 방문자(prompt) + IP 위치 서울
  no_geo      — GPS 거부 + IP 위치 실패 → 마지막 fallback 기본 지역(서울 중구 11140)

IP 위치는 api.aidodo.kr/v1/kamf/geoip 응답을 시나리오 값으로 가로채 한다(실서버 엔드포인트는 별도 실측).
"""
import json
import os
import sys
import threading
import time
from http.server import HTTPServer, SimpleHTTPRequestHandler

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MODE = sys.argv[1] if len(sys.argv) > 1 else "live"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8799
BASE = "https://kamf.aidodo.kr" if MODE == "live" else f"http://127.0.0.1:{PORT}"

NHATRANG = {"lat": 12.2388, "lng": 109.1967}
SEOUL = {"lat": 37.5665, "lng": 126.9780}

SCENARIOS = [
    {"name": "nt_gps", "geo": NHATRANG, "permission": True, "ip": {"ok": True, "lat": 12.2388, "lng": 109.1967, "city": "Nha Trang", "country_code": "VN", "source": "ip-api"}},
    {"name": "nt_prompt", "geo": NHATRANG, "permission": False, "ip": {"ok": True, "lat": 12.2388, "lng": 109.1967, "city": "Nha Trang", "country_code": "VN", "source": "ip-api"}},
    {"name": "seoul_gps", "geo": SEOUL, "permission": True, "ip": {"ok": True, "lat": 37.5665, "lng": 126.978, "city": "Seoul", "country_code": "KR", "source": "ip-api"}},
    {"name": "seoul_prompt", "geo": SEOUL, "permission": False, "ip": {"ok": True, "lat": 37.5665, "lng": 126.978, "city": "Seoul", "country_code": "KR", "source": "ip-api"}},
    {"name": "busan_prompt", "geo": {"lat": 35.1796, "lng": 129.0756}, "permission": False, "ip": {"ok": True, "lat": 35.1796, "lng": 129.0756, "city": "Busan", "country_code": "KR", "source": "ip-api"}},
    {"name": "late_gps", "geo": NHATRANG, "permission": False, "ip": {"ok": True, "lat": 16.0562, "lng": 108.2219, "city": "Da Nang", "country_code": "VN", "source": "ip-api"}, "late_gps_ms": 2600},
    {"name": "no_geo", "geo": SEOUL, "permission": False, "ip": {"ok": False, "error": "lookup_failed"}, "block_public": True},
]


class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def run_scenario(pw, w, h, sc):
    b = pw.chromium.launch(args=["--no-sandbox"])
    ctx_args = {"viewport": {"width": w, "height": h}, "locale": "ko-KR"}
    if sc["permission"]:
        ctx_args["geolocation"] = {"latitude": sc["geo"]["lat"], "longitude": sc["geo"]["lng"]}
        ctx_args["permissions"] = ["geolocation"]
    else:
        # prompt 상태 — 좌표는 있으나 권한은 주지 않는다(브라우저는 prompt → 자동 거부).
        ctx_args["geolocation"] = {"latitude": sc["geo"]["lat"], "longitude": sc["geo"]["lng"]}
    ctx = b.new_context(**ctx_args)

    # IP 위치 응답 가로채기(시나리오 값) — 실패 시나리오는 공개 ipwho.is 도 실패로.
    def route_geo(route):
        route.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps(sc["ip"]))

    def route_ipwho(route):
        route.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps({"success": False}))

    ctx.route("**/v1/kamf/geoip*", route_geo)
    if sc.get("block_public"):
        ctx.route("**/ipwho.is/**", route_ipwho)
    if sc.get("late_gps_ms"):
        # 사용자가 권한 팝업에 늦게 '허용'을 누른 경우 — GPS 가 IP 보다 2.6초 늦게 도착한다.
        ms = sc["late_gps_ms"]
        ctx.add_init_script("""
          (function(){
            var lat = %s, lng = %s;
            try {
              Object.defineProperty(navigator, 'geolocation', {
                configurable: true,
                value: { getCurrentPosition: function(ok){ setTimeout(function(){ ok({ coords: { latitude: lat, longitude: lng, accuracy: 15 } }); }, %d); } }
              });
            } catch (e) {}
          })();
        """ % (sc["geo"]["lat"], sc["geo"]["lng"], ms))

    p = ctx.new_page()
    errs, reqs, data_reqs = [], [], []

    def on_console(m):
        if m.type == "error":
            errs.append(m.text[:200])

    p.on("console", on_console)
    p.on("pageerror", lambda e: errs.append("PAGEERR:" + str(e)[:200]))
    p.on("request", lambda r: (reqs.append(r.url), data_reqs.append(r.url.split("/data/")[1]) if "/data/" in r.url else None))

    t0 = time.time()
    p.goto(BASE + "/", wait_until="domcontentloaded", timeout=60000)
    # 첫 지역이 뜰 때까지(최대 6초) — 11140 은 no_geo 에서만 허용
    deadline = time.time() + 6
    while time.time() < deadline:
        p.wait_for_timeout(200)
        ok = p.evaluate("() => !!(window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready())")
        if ok:
            break
    p.wait_for_timeout(2200)

    out = {"scenario": sc["name"], "viewport": f"{w}x{h}"}
    out["loading"] = p.evaluate("""() => ({
      perm: null,
      region: window.KAMF_IKSAN && window.KAMF_IKSAN.region && KAMF_IKSAN.region(),
      regionName: window.KAMF_IKSAN && window.KAMF_IKSAN.regionName && KAMF_IKSAN.regionName(),
      count: window.KAMF_IKSAN && window.KAMF_IKSAN.count ? KAMF_IKSAN.count() : 0,
      markers: document.querySelectorAll('.leaflet-marker-icon').length,
      clusters: document.querySelectorAll('.marker-cluster').length,
      cards: document.querySelectorAll('#ikGrid .ik-card').length,
      imgs: document.querySelectorAll('#ikGrid img').length,
      thumbsOk: Array.from(document.querySelectorAll('#ikGrid img')).filter(i => i.complete && i.naturalWidth > 0).length,
      meDot: document.querySelectorAll('.df-me-icon').length,
      nearOn: document.querySelectorAll('[data-dnear].is-on').length,
      map: window.KAMF_MAP_STATE ? window.KAMF_MAP_STATE() : null,
      geoState: window.KAMF_GEO_STATE ? JSON.parse(JSON.stringify(window.KAMF_GEO_STATE)) : null,
      geo: (window.KAMF_GEO && window.KAMF_GEO.state) || null,
      geoPromise: !!window.KAMF_GEO_GPS,
      url: location.pathname + location.search
    })""")
    try:
        out["loading"]["perm"] = p.evaluate("async () => { try { const q = await navigator.permissions.query({name:'geolocation'}); return q.state; } catch(e){ return 'err'; } }")
    except Exception:
        pass
    out["dataRequests"] = list(data_reqs)
    out["req11140"] = any("11140.json" in u for u in reqs)
    out["reqNhatrang"] = any("nhatrang-merchants.json" in u for u in reqs)
    out["geoipReq"] = [u for u in reqs if "geoip" in u or "ipwho.is" in u]
    out["regionJsonMs"] = p.evaluate("""() => {
      const e = performance.getEntriesByType('resource').filter(r => /merchants\\.json|regions\\/\\d+\\.json/.test(r.name)).pop();
      return e ? Math.round(e.responseEnd) : null;
    }""")

    # 「내 위치」 버튼 — GPS 허용이면 정확한 지점 유지, prompt(거부)면 IP 기준 유지 토스트
    btn = p.locator("[data-dnear]:visible").first
    if btn.count() and not sc.get("late_gps_ms"):
        try:
            btn.click()
            p.wait_for_timeout(1600)
            out["afterNearClick"] = p.evaluate("""() => ({
              toast: (document.getElementById('toast') && document.getElementById('toast').classList.contains('on')) ? document.getElementById('toast').textContent.slice(0, 120) : '',
              region: KAMF_IKSAN.region(), meDot: document.querySelectorAll('.df-me-icon').length,
              map: window.KAMF_MAP_STATE ? KAMF_MAP_STATE() : null
            })""")
        except Exception as e:
            out["afterNearClick"] = {"err": str(e)[:120]}

    # 목록을 끝까지 훑어 지연 로딩 썸네일까지 모두 받아 온 뒤 100% 정상인지 본다
    out["thumbs"] = p.evaluate("""async () => {
      const imgs = Array.from(document.querySelectorAll('#ikGrid img'));
      for (const im of imgs) { try { im.scrollIntoView({ block: 'center' }); } catch (e) {} await new Promise(r => setTimeout(r, 90)); }
      await new Promise(r => setTimeout(r, 900));
      return {
        total: imgs.length,
        ok: imgs.filter(i => i.complete && i.naturalWidth > 0).length,
        broken: imgs.filter(i => i.complete && i.naturalWidth === 0).length,
        pending: imgs.filter(i => !i.complete).length,
        srcThumb: imgs.filter(i => (i.currentSrc || i.src).includes('thumbs/')).length,
        srcPhoto: imgs.filter(i => !(i.currentSrc || i.src).includes('thumbs/')).length,
        fallback: imgs.filter(i => (i.currentSrc || i.src).includes('thumbs/default')).length
      };
    }""")

    out["errors"] = errs
    if sc.get("late_gps_ms"):
        p.wait_for_timeout(sc["late_gps_ms"])
        out["afterLateGps"] = p.evaluate("""() => ({
          region: KAMF_IKSAN.region(), regionName: KAMF_IKSAN.regionName(), count: KAMF_IKSAN.count(),
          meDot: document.querySelectorAll('.df-me-icon').length, nearOn: document.querySelectorAll('[data-dnear].is-on').length,
          map: window.KAMF_MAP_STATE ? KAMF_MAP_STATE() : null, geo: (window.KAMF_GEO && window.KAMF_GEO.state) || null
        })""")
    if MODE == "local":
        # 로컬(http://127.0.0.1)은 api.aidodo.kr·cloud.aidodo.kr CORS 가 달라 외부 위젯 오류는 제외한다.
        out["errors"] = [e for e in errs if "CORS" not in e and "ERR_FAILED" not in e and "aidodo.kr" not in e and "net::ERR" not in e]
    ctx.close()
    b.close()
    return out


def main():
    srv = None
    if MODE == "local":
        os.chdir(ROOT)
        srv = HTTPServer(("127.0.0.1", PORT), Q)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
    res = []
    with sync_playwright() as pw:
        for sc in SCENARIOS:
            for w, h in ((390, 844), (1440, 900)):
                r = run_scenario(pw, w, h, sc)
                res.append(r)
                print(f"== {r['scenario']} {r['viewport']}")
                L = r["loading"]
                print("   region:", L["region"], L["regionName"], "count:", L["count"], "cards:", L["cards"], f"imgs:{L['thumbsOk']}/{L['imgs']}",
                      "meDot:", L["meDot"], "nearOn:", L["nearOn"], "map:", L["map"], "src:", (L["geo"] or {}).get("src"), "perm:", L.get("perm"))
                print("   11140?", r["req11140"], "nhatrang?", r["reqNhatrang"], "data:", r["dataRequests"], "regionMs:", r["regionJsonMs"], "geoipReq:", len(r["geoipReq"]))
                print("   afterNear:", r.get("afterNearClick"))
                if r.get("afterLateGps"):
                    print("   afterLateGps:", r["afterLateGps"])
                print("   thumbs:", r.get("thumbs"))
                print("   errors:", r["errors"])
    if srv:
        srv.shutdown()
    out_path = os.path.join(ROOT, "tools", f"qa_geo_default_{MODE}.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print("saved", out_path)


if __name__ == "__main__":
    main()

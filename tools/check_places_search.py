#!/usr/bin/env python3
"""구글 Places 실시간 합산 + 피클 만료 없는 통합 토큰 점검 (2026-12-16).

usage: python3 tools/check_places_search.py [TAG] [local|live]
 - local: api.aidodo.kr 를 route 로 대신한다(실제 응답 fixture 사용) — 레이트리밋·비용 없이 화면만 검증
 - live : kamf.aidodo.kr 에서 실제 API 를 그대로 부른다
 - 1440·390: 콘솔/페이지 에러 0, 가로 넘침 0px
 - 디바운스(연속 입력 → 요청 1회), 5분 캐시(같은 검색 재요청 0), 2자 미만 숨김
 - 카드: 이름·평점·리뷰·영업중 배지·구글 지도 링크·캄프 지도 보기(핀 이동)
 - 기존 공공데이터 결과 수(#ikCount) 불변
 - 피클 시트: 발급 요청 body(scopes ['*'] · unlimited true · ttl_hours 0) — local 에서 응답을 대신해 검사
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

os.environ["LD_LIBRARY_PATH"] = "/workspace/.libs/ext/usr/lib/x86_64-linux-gnu"
from playwright.sync_api import sync_playwright  # noqa: E402

CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
OUT = os.path.join(ROOT, "screenshots", "qa-places")
FIX = json.load(open(os.path.join(HERE, "fixtures", "places-masaji-ko.json"), encoding="utf-8"))
TAG = sys.argv[1] if len(sys.argv) > 1 else "check"
MODE = sys.argv[2] if len(sys.argv) > 2 else "local"

GP = "https://api.aidodo.kr/v1/kamf/places-search*"


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()
BASE = "https://kamf.aidodo.kr" if MODE == "live" else "http://127.0.0.1:%d" % httpd.server_address[1]
os.makedirs(OUT, exist_ok=True)
rep, fails = {}, []


def ok(name, cond, detail=None):
    rep[name] = {"ok": bool(cond), "detail": detail}
    if not cond:
        fails.append("%s %s" % (name, detail if detail is not None else ""))
    print(("PASS " if cond else "FAIL ") + name, "" if detail is None else str(detail)[:200], flush=True)


with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--disable-dev-shm-usage"])
    for w, h, mob in [(1440, 900, False), (390, 844, True)]:
        errs, calls = [], []
        c = br.new_context(viewport={"width": w, "height": h}, is_mobile=mob, has_touch=mob,
                           device_scale_factor=2 if mob else 1, locale="ko-KR", permissions=[])
        pg = c.new_page()

        def cons(m):
            if m.type != "error":
                return
            t = m.text[:200]
            if "Failed to load resource" in t:
                return
            if MODE == "local" and ("127.0.0.1" in t or "ERR_FAILED" in t or "CORS policy" in t or "api.aidodo.kr" in t):
                return
            errs.append("console " + t)
        pg.on("console", cons)
        pg.on("pageerror", lambda e: errs.append("pageerror " + str(e)[:200]))

        if MODE == "local":
            def gp_route(route):
                calls.append(route.request.url)
                route.fulfill(status=200, content_type="application/json",
                              body=json.dumps(FIX, ensure_ascii=False))
            pg.route(GP, gp_route)
            pg.route("https://api.aidodo.kr/v1/delegation/tokens", lambda route: route.fulfill(
                status=200, content_type="application/json",
                body=json.dumps({"ok": True, "token": "dt_qa_placeholder",
                                 "grant": {"jti": "qa1", "expires_at": None, "scopes": ["*"]}})))
        pg.goto(BASE + "/?lang=ko", wait_until="networkidle")
        pg.wait_for_timeout(2500)
        tag = "p%d" % w

        # 1) 두 글자 미만은 부르지 않는다
        pg.fill("#dirSearch", "마")
        pg.wait_for_timeout(1600)
        ok(tag + ".short_hidden", pg.evaluate("() => { const e = document.querySelector('#ikGp'); return !e || e.hidden; }"))
        base_calls = len(calls) if MODE == "local" else 0

        # 2) 한 글자씩 빠르게 입력 — 디바운스로 요청이 1회만
        pg.fill("#dirSearch", "")
        pg.wait_for_timeout(200)
        pg.type("#dirSearch", "마사지", delay=70)
        # 첫 구글 호출은 서버가 구글을 읽느라 몇 초 걸린다(live 실측 7.3초)
        pg.wait_for_timeout(12000 if MODE == "live" else 3000)
        if MODE == "live":
            try:
                pg.wait_for_selector("#ikGp .ik-gp-card", timeout=15000)
            except Exception:
                pass
        if MODE == "local":
            ok(tag + ".debounce_once", len(calls) - base_calls <= 1, len(calls) - base_calls)
        g = pg.evaluate("""() => { const box = document.querySelector('#ikGp'); if (!box) return {none: true};
          const cards = box.querySelectorAll('.ik-gp-card');
          const first = cards[0];
          return {hidden: box.hidden, cards: cards.length,
            name: first ? first.querySelector('.ik-name').textContent.trim() : '',
            star: first ? (first.querySelector('.ik-gp-star') || {}).textContent || '' : '',
            open: !!box.querySelector('.ik-gp-open'), google: !!box.querySelector('a[href*="google"]'),
            focusBtn: !!box.querySelector('[data-gp-focus]'),
            note: (document.querySelector('#ikGpNote') || {}).textContent || '',
            count: (document.querySelector('#ikGpCount') || {}).textContent || '',
            ikCount: (document.querySelector('#ikCount') || {}).textContent || '',
            overflow: document.documentElement.scrollWidth - window.innerWidth}; }""")
        ok(tag + ".shown", not g.get("hidden"), g.get("count"))
        ok(tag + ".cards", g.get("cards", 0) >= 1, g.get("cards"))
        ok(tag + ".card_fields", bool(g.get("name")) and ("★" in (g.get("star") or "")) and g.get("google") and g.get("focusBtn"),
           {"name": g.get("name"), "star": g.get("star"), "google": g.get("google"), "focus": g.get("focusBtn")})
        ok(tag + ".open_badge", g.get("open"))
        ok(tag + ".note", ("KAMF" in (g.get("note") or "")) and ("구글" in (g.get("note") or "")), g.get("note")[:80])
        ok(tag + ".no_overflow", g.get("overflow", 0) <= 0, g.get("overflow"))
        ok(tag + ".ik_count_unchanged", "마사지" in (g.get("ikCount") or ""), g.get("ikCount"))

        # 3) 캄프 지도 보기 — 지도 중심이 그 매장으로 이동
        before = pg.evaluate("() => { try { return window.KAMF_IKSAN.mapCenter(); } catch (e) { return null; } }")
        pg.locator("#ikGp [data-gp-focus]").first.click()
        pg.wait_for_timeout(1200)
        after = pg.evaluate("() => { try { return window.KAMF_IKSAN.mapCenter(); } catch (e) { return null; } }")
        target = FIX["stores"][0] if MODE == "local" else None
        if target:
            moved = after and abs(after[0] - target["lat"]) < 0.02 and abs(after[1] - target["lng"]) < 0.02
        else:
            moved = bool(before and after and (abs(after[0] - before[0]) > 1e-6 or abs(after[1] - before[1]) > 1e-6))
        ok(tag + ".focus_moves_map", moved, {"before": before, "after": after})
        if w == 390:
            pg.locator("#ikGp").scroll_into_view_if_needed()
            pg.wait_for_timeout(400)
            pg.screenshot(path="/workspace/downloads/kamf-google-places-390.png")
        else:
            pg.locator("#ikGp").scroll_into_view_if_needed()
            pg.wait_for_timeout(400)
            pg.screenshot(path="/workspace/downloads/kamf-google-places-1440.png")
        pg.screenshot(path=os.path.join(OUT, "%s-%d.png" % (TAG, w)))

        # 4) 5분 캐시 — 같은 검색을 다시 해도 요청이 늘지 않는다(local)
        if MODE == "local":
            n1 = len(calls)
            pg.fill("#dirSearch", "")
            pg.wait_for_timeout(400)
            pg.fill("#dirSearch", "마사지")
            pg.wait_for_timeout(2500)
            ok(tag + ".cache_reused", len(calls) == n1, {"before": n1, "after": len(calls)})

        ok(tag + ".no_errors", not errs, errs[:3])
        c.close()

    # 피클 발급 body — local 은 응답을 대신해 body 만 읽는다
    if MODE == "local":
        bodies = []
        c = br.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR", permissions=[])
        pg = c.new_page()
        pg.route("https://api.aidodo.kr/v1/account/session*", lambda route: route.fulfill(
            status=200, content_type="application/json",
            body=json.dumps({"authenticated": True, "user": {"email": "qa@example.com", "name": "QA"}})))
        pg.route("https://api.aidodo.kr/v1/delegation/tokens", lambda route: (
            bodies.append(route.request.post_data),
            route.fulfill(status=200, content_type="application/json",
                          body=json.dumps({"ok": True, "token": "dt_qa_placeholder",
                                           "grant": {"jti": "qa1", "expires_at": None, "scopes": ["*"]}}))))
        pg.goto(BASE + "/?lang=ko", wait_until="networkidle")
        pg.wait_for_timeout(2000)
        # 로그인 세션을 흉내 낸다 — 위젯 이벤트
        pg.evaluate("""() => document.dispatchEvent(new CustomEvent('aidodo:account',
            {detail: {session: {authenticated: true, user: {email: 'qa@example.com', name: 'QA'}}}}))""")
        pg.wait_for_timeout(500)
        pg.evaluate("() => { const b = document.querySelector('[data-pickle-open]'); if (b) b.click(); }")
        pg.wait_for_timeout(800)
        pg.evaluate("() => { const b = document.querySelector('[data-pickle-issue]'); if (b) b.click(); }")
        pg.wait_for_timeout(1500)
        body = json.loads(bodies[0]) if bodies else {}
        ok("pickle.issue_called", bool(bodies), len(bodies))
        ok("pickle.scopes_star", body.get("scopes") == ["*"], body.get("scopes"))
        ok("pickle.unlimited", body.get("unlimited") is True, body.get("unlimited"))
        ok("pickle.ttl_zero", body.get("ttl_hours") == 0, body.get("ttl_hours"))
        txt = pg.evaluate("() => document.body.innerText")
        ok("pickle.copy_non_expiring", ("만료 없는" in txt) and ("전 사이트" in txt), [l for l in txt.split("\n") if "만료 없는" in l][:2])
        c.close()

    br.close()

jp = os.path.join(OUT, "%s-report.json" % TAG)
json.dump({"tag": TAG, "mode": MODE, "checks": rep, "fails": fails}, open(jp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("\n%d checks · %d fail(s) · %s" % (len(rep), len(fails), jp))
for f in fails:
    print(" -", f)
sys.exit(1 if fails else 0)

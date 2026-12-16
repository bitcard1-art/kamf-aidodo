#!/usr/bin/env python3
"""기업 탭 신청란·연락 맥락 + 앱 설치(PWA) 점검 (2026-12-16).

usage: python3 tools/check_enterprise_apply.py [TAG] [local|live]
 - 콘솔 에러 0 · 페이지 에러 0 · 가로 넘침 0px
 - 1440×900 / 390×844 첫 화면에 신청 폼·연락 맥락이 스크롤 없이 보이는지
 - 미리보기 → [대표 승인 및 정식 연동 신청] → 신청서 회사명 자동 채움
 - 제출(POST api.aidodo.kr/api/rfq) 성공·검증 실패 경로 (local 은 route 로 응답을 대신한다)
 - 앱 설치 버튼(정문·서랍) · beforeinstallprompt 연결 · iOS/PC 안내 모달 · 서비스워커·매니페스트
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
OUT = os.path.join(ROOT, "screenshots", "qa-enterprise-apply")
TAG = sys.argv[1] if len(sys.argv) > 1 else "check"
MODE = sys.argv[2] if len(sys.argv) > 2 else "local"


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


def watch(pg, sink):
    def cons(m):
        if m.type != "error":
            return
        t = m.text[:200]
        # local 모드: 127.0.0.1 오리진에서 api.aidodo.kr 을 부르면 CORS 로 막힌다(실서비스 아님) — 검사에서 제외
        if MODE == "local" and ("127.0.0.1" in t or "ERR_FAILED" in t or "CORS policy" in t):
            return
        sink.append("console " + t)
    pg.on("console", cons)
    pg.on("pageerror", lambda e: sink.append("pageerror " + str(e)[:200]))


FIRST = r"""
() => {
  const b = (s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect();
    return {top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height)}; };
  return {vh: window.innerHeight, scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
    form: b('#dfEntApplyForm'), send: b('#dfEntSend'), who: b('.sec-apply-contact'), apply: b('#secEntApply'),
    fields: ['dfEntCo','dfEntNm','dfEntEm','dfEntTel','dfEntArea','dfEntMsg','dfEntAgree'].filter(id => document.getElementById(id)).length,
    formTag: !!document.querySelector('#dfEntApplyForm')};
}
"""

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--disable-dev-shm-usage"])

    for w, h, mob, shot in [(1440, 900, False, "kamf-enterprise-1440.png"), (390, 844, True, "kamf-enterprise-390.png")]:
        errs = []
        c = b.new_context(viewport={"width": w, "height": h}, is_mobile=mob, has_touch=mob,
                          device_scale_factor=2 if mob else 1, locale="ko-KR", permissions=[])
        pg = c.new_page()
        watch(pg, errs)
        # 제출 테스트는 응답을 대행한다 — 라이브 CRM·TRACE 에 점검용 가짜 접수를 남기지 않기 위해서다.
        # (실제 접수 경로는 별도 1건으로만 확인하고 그 접수번호를 보고한다.)
        pg.route("https://api.aidodo.kr/api/rfq", lambda route: route.fulfill(
            status=200, content_type="application/json", body=json.dumps({"ok": True, "id": "QA-TEST-1"})))
        pg.goto(BASE + "/?lang=ko#sector=enterprise", wait_until="networkidle")
        pg.wait_for_timeout(1200)
        m = pg.evaluate(FIRST)
        tag = "ent%d" % w
        ok(tag + ".form_visible", m["formTag"] and m["fields"] == 7, m["fields"])
        ok(tag + ".form_first_screen", m["form"] and m["form"]["top"] < m["vh"] and m["send"] and m["send"]["bottom"] <= m["vh"],
           {"vh": m["vh"], "form": m["form"], "send": m["send"]})
        # 담당자 연락은 2026-12-16 지시로 섹션 맨 뒤 한 줄로 옮겼다 — 첫 화면이 아니라 「있고 읽히는지」를 본다.
        ok(tag + ".contact_present", bool(m["who"]) and m["who"]["h"] > 0, m["who"])
        inside = pg.evaluate("() => { const el = document.querySelector('#dfEntApplyForm'); const r = el.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth; }")
        ok(tag + ".no_overflow", m["scrollW"] <= m["innerW"] and inside, {"scrollW": m["scrollW"], "innerW": m["innerW"]})

        # 연락 맥락 문구
        txt = pg.inner_text("#secEntApply")
        ok(tag + ".contact_text", ("godori@aidodo.kr" in txt) and ("02-1544-7668" in txt) and ("고도희" in txt) and ("차수빈" in txt), txt[:120].replace("\n", " "))
        ok(tag + ".flow_text", ("TRACE" in txt) and ("1영업일" in txt), "")

        # 미리보기 → 대표 승인 → 신청서 채움
        pg.locator('[data-ent-preset="krsys"]').first.click()
        pg.wait_for_timeout(1500)
        ap = pg.locator('[data-ent-approve]').first
        ok(tag + ".approve_btn", ap.count() > 0)
        ap.scroll_into_view_if_needed()
        ap.click()
        pg.wait_for_timeout(900)
        co = pg.locator("#dfEntCo").input_value()
        ok(tag + ".approve_fills_company", co == "케이알시스", co)
        note = pg.inner_text("#dfEntApplyStatus")
        ok(tag + ".approve_note", "케이알시스" in note, note[:120])

        # 검증: 빈 제출
        pg.fill("#dfEntCo", "")
        pg.locator("#dfEntSend").click()
        pg.wait_for_timeout(400)
        st = pg.inner_text("#dfEntApplyStatus")
        ok(tag + ".validate_company", "회사명" in st, st[:100])
        # 검증: 이메일 없이
        pg.fill("#dfEntCo", "테스트기업")
        pg.locator("#dfEntSend").click()
        pg.wait_for_timeout(400)
        st = pg.inner_text("#dfEntApplyStatus")
        ok(tag + ".validate_email", "이메일" in st, st[:100])
        # 검증: 동의 없이
        pg.fill("#dfEntEm", "qa@example.com")
        pg.fill("#dfEntNm", "QA 담당 · 테스트")
        pg.locator("#dfEntSend").click()
        pg.wait_for_timeout(400)
        st = pg.inner_text("#dfEntApplyStatus")
        ok(tag + ".validate_consent", "동의" in st, st[:100])

        # 정상 제출 — local 은 route 로 응답을 대신한다(실 API 쓰기 없음)
        pg.check("#dfEntAgree")
        pg.locator("#dfEntSend").click()
        pg.wait_for_timeout(1500)
        st = pg.inner_text("#dfEntApplyStatus")
        ok(tag + ".submit_ok", ("접수" in st) and ("QA-TEST-1" in st), st[:160])
        ok(tag + ".submit_resets", pg.locator("#dfEntCo").input_value() == "", pg.locator("#dfEntCo").input_value())

        # 앱 설치 — 정문·서랍 버튼, beforeinstallprompt, 안내 모달
        ok(tag + ".install_gate_btn", pg.locator('.sec-gate-inst [data-appinstall]').count() > 0)
        pg.click("#placeMenuBtn")
        pg.wait_for_timeout(500)
        ok(tag + ".install_drawer_row", pg.locator('#placeDrawerNav [data-appinstall]').count() > 0)
        pg.click("#placeDrawerClose")
        pg.wait_for_timeout(400)

        # beforeinstallprompt 를 흉내 내 설치창이 실제로 호출되는지
        pg.evaluate("""() => { const ev = new Event('beforeinstallprompt'); window.__pwaPrompted = 0;
            ev.prompt = () => { window.__pwaPrompted += 1; };
            ev.userChoice = Promise.resolve({ outcome: 'accepted' });
            window.dispatchEvent(ev); }""")
        pg.wait_for_timeout(200)
        ok(tag + ".pwa_ready_class", pg.evaluate("() => !!document.querySelector('[data-appinstall].is-ready')"))
        pg.click(".sec-gate-inst [data-appinstall]")
        pg.wait_for_timeout(600)
        ok(tag + ".pwa_prompt_called", pg.evaluate("() => window.__pwaPrompted") == 1, pg.evaluate("() => window.__pwaPrompted"))
        # 프롬프트가 없는 브라우저 → 안내 모달
        pg.reload(wait_until="networkidle")
        pg.wait_for_timeout(1000)
        pg.click(".sec-gate-inst [data-appinstall]")
        pg.wait_for_timeout(700)
        ok(tag + ".install_modal", pg.locator("#appInstallModal").is_visible())
        body = pg.inner_text("#appInstallBody")
        ok(tag + ".install_steps", len(body) > 40 and ("설치" in body), body[:120].replace("\n", " "))
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(400)
        ok(tag + ".install_modal_esc", not pg.locator("#appInstallModal").is_visible())

        # 매니페스트·서비스워커
        man = pg.evaluate("async () => { const r = await fetch('/manifest.webmanifest'); const j = await r.json(); return {ok: r.ok, name: j.name, icons: (j.icons||[]).length, display: j.display, start: j.start_url}; }")
        ok(tag + ".manifest", man["ok"] and man["icons"] >= 3 and man["display"] == "standalone", man)
        sw = pg.evaluate("async () => { const r = await navigator.serviceWorker.getRegistration(); return !!r; }")
        ok(tag + ".sw_registered", bool(sw), sw)

        ok(tag + ".no_errors", not errs, errs[:3])
        pg.goto(BASE + "/?lang=ko#sector=enterprise", wait_until="networkidle")
        pg.wait_for_timeout(1200)
        pg.screenshot(path="/workspace/downloads/" + shot)
        c.close()

    b.close()

json.dump(rep, open(os.path.join(OUT, "%s-report.json" % TAG), "w"), ensure_ascii=False, indent=1)
print("\nFAILS:", len(fails))
for f in fails:
    print(" -", f)

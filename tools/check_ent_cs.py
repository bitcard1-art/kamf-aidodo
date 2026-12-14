#!/usr/bin/env python3
"""기업·공공 미리보기의 AI 고객센터(CS)가 실제 cs.aidodo.kr 샘플로 연결되는지 검증 (2026-12-14).

usage: python3 tools/check_ent_cs.py [TAG] [local|live]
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
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OUT = os.path.join(ROOT, "screenshots", "qa-ent-cs")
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
        fails.append("%s %s" % (name, detail if detail else ""))
    print(("PASS " if cond else "FAIL ") + name, "" if detail is None else str(detail)[:220], flush=True)


def watch(pg, sink):
    def cons(m):
        if m.type != "error":
            return
        t = m.text[:200]
        if MODE == "local" and ("127.0.0.1" in t or "ERR_FAILED" in t):
            return
        sink.append(t)
    pg.on("console", cons)
    pg.on("pageerror", lambda e: sink.append("pageerror " + str(e)[:200]))


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])

    # ── 기업 탭: AIDODO 샘플 → CS 카드 실링크 + 인라인 체험
    errs = []
    c = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                      device_scale_factor=2, locale="ko-KR")
    pg = c.new_page()
    watch(pg, errs)
    pg.goto(BASE + "/?lang=ko#sector=enterprise", wait_until="networkidle")
    pg.wait_for_timeout(1200)
    pg.locator('[data-ent-preset="aidodo"]').first.click()
    pg.wait_for_timeout(1800)
    link = pg.locator("[data-ent-cs-open]").first
    ok("cs_link_exists", link.count() > 0)
    href = link.get_attribute("href") if link.count() else ""
    ok("cs_link_url", ("cs.aidodo.kr/sample/" in href) and ("name=AIDODO" in href) and ("type=corp" in href), href)
    ok("cs_link_blank", (link.get_attribute("target") or "") == "_blank", link.get_attribute("target"))
    btn = pg.locator('[data-cs-toggle="dfEntCsLive"]').first
    ok("cs_inline_btn", btn.count() > 0)
    btn.scroll_into_view_if_needed()
    btn.click()
    pg.wait_for_timeout(2500)
    frame = pg.locator("#dfEntCsLive iframe")
    ok("cs_iframe_shown", frame.count() > 0 and frame.first.is_visible())
    src = frame.first.get_attribute("src") if frame.count() else ""
    ok("cs_iframe_src", "cs.aidodo.kr/sample/" in src and "type=corp" in src, src)
    # iframe 안 실제 내용(CS 샘플) 확인
    inner = ""
    if frame.count():
        fr = frame.first.element_handle().content_frame()
        try:
            fr.wait_for_timeout(2500)
            inner = fr.inner_text("body")[:4000]
        except Exception as e:
            inner = "ERR " + str(e)[:120]
    ok("cs_iframe_content", ("AI" in inner) and ("AIDODO" in inner), inner[:160])
    ok("no_errors_ent", not errs, errs[:3])
    pg.locator("#dfEntCsLive").scroll_into_view_if_needed()
    pg.wait_for_timeout(500)
    pg.screenshot(path=os.path.join(OUT, "%s-390-ko-ent-cs.png" % TAG))

    # ── 공공 탭: 기관명 → type=public 새 창
    errs2 = []
    c2 = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                       device_scale_factor=2, locale="ko-KR")
    p2 = c2.new_page()
    watch(p2, errs2)
    p2.goto(BASE + "/?lang=ko#sector=public", wait_until="networkidle")
    p2.wait_for_timeout(1200)
    inp = p2.locator("#dfPubCsInst")
    ok("pub_input_exists", inp.count() > 0)
    ok("pub_input_default", (inp.input_value() if inp.count() else "") == "전주시청", inp.input_value() if inp.count() else "")
    with p2.expect_popup() as pop:
        p2.locator("[data-pub-cs-form] button[type=submit]").first.click()
    popup = pop.value
    purl = popup.url
    ok("pub_popup_url", "cs.aidodo.kr/sample/" in purl and "type=public" in purl, purl)
    try:
        popup.wait_for_load_state("networkidle", timeout=15000)
        pbody = popup.inner_text("body")[:3000]
    except Exception:
        pbody = ""
    ok("pub_popup_content", ("전주" in pbody) and ("AI" in pbody), pbody[:140])
    popup.screenshot(path=os.path.join(OUT, "%s-390-ko-pub-cs-popup.png" % TAG))
    popup.close()
    # 공공 인라인
    p2.locator('[data-cs-toggle="dfPubCsLive"]').first.click()
    p2.wait_for_timeout(2500)
    f2 = p2.locator("#dfPubCsLive iframe")
    ok("pub_iframe_shown", f2.count() > 0 and f2.first.is_visible())
    src2 = f2.first.get_attribute("src") if f2.count() else ""
    ok("pub_iframe_src", "type=public" in src2 and "name=" in src2, src2)
    ok("no_errors_pub", not errs2, errs2[:3])
    p2.locator("#dfPubCsLive").scroll_into_view_if_needed()
    p2.wait_for_timeout(400)
    p2.screenshot(path=os.path.join(OUT, "%s-390-ko-pub-cs.png" % TAG))

    # ── 1440 기업 탭
    c3 = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
    p3 = c3.new_page()
    e3 = []
    watch(p3, e3)
    p3.goto(BASE + "/?lang=ko#sector=enterprise", wait_until="networkidle")
    p3.wait_for_timeout(1000)
    p3.locator('[data-ent-preset="krsys"]').first.click()
    p3.wait_for_timeout(1800)
    btn3 = p3.locator('[data-cs-toggle="dfEntCsLive"]').first
    btn3.scroll_into_view_if_needed()
    btn3.click()
    p3.wait_for_timeout(2200)
    f3 = p3.locator("#dfEntCsLive iframe")
    ok("cs_iframe_1440", f3.count() > 0 and f3.first.is_visible())
    src3 = f3.first.get_attribute("src") if f3.count() else ""
    ok("cs_iframe_1440_name", ("%EC%BC%80%EC%9D%B4%EC%95%8C%EC%8B%9C%EC%8A%A4" in src3) or ("케이알시스" in src3), src3)
    ok("no_errors_1440", not e3, e3[:3])
    p3.locator("#dfEntCsLive").scroll_into_view_if_needed()
    p3.wait_for_timeout(400)
    p3.screenshot(path=os.path.join(OUT, "%s-1440-ko-ent-cs.png" % TAG))

    b.close()

json.dump(rep, open(os.path.join(OUT, "%s-report.json" % TAG), "w"), ensure_ascii=False, indent=1)
print("\nFAILS:", len(fails))
for f in fails:
    print(" -", f)

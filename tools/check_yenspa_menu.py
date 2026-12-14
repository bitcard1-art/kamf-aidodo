#!/usr/bin/env python3
"""옌 스파 실제 메뉴판 17개 코스·시간·가격 반영 검증 (2026-12-14).

usage: python3 tools/check_yenspa_menu.py [TAG] [local|live]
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
OUT = os.path.join(ROOT, "screenshots", "qa-yenspa-menu")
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
rep = {}
fails = []


def ok(name, cond, detail=None):
    rep[name] = {"ok": bool(cond), "detail": detail}
    if not cond:
        fails.append("%s %s" % (name, detail if detail else ""))
    print(("PASS " if cond else "FAIL ") + name, "" if detail is None else str(detail)[:200], flush=True)


def ctx_new(b, w=390, h=844, lang="ko"):
    c = b.new_context(viewport={"width": w, "height": h}, is_mobile=(w < 600), has_touch=(w < 600),
                      device_scale_factor=2, locale="ko-KR")
    return c


def watch(pg, sink):
    def cons(m):
        if m.type != "error":
            return
        t = m.text[:200]
        # 로컬(127.0.0.1)에서만 나는 API CORS 경고는 라이브와 무관하므로 로컬 점검에서는 건너뛴다
        if MODE == "local" and ("127.0.0.1" in t or "ERR_FAILED" in t):
            return
        sink.append(t)
    pg.on("console", cons)
    pg.on("pageerror", lambda e: sink.append("pageerror " + str(e)[:200]))


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])

    # ── 390px 한국어 메뉴 탭
    errs = []
    c = ctx_new(b)
    pg = c.new_page()
    watch(pg, errs)
    pg.goto(BASE + "/?lang=ko#store-yenspa/menu", wait_until="networkidle")
    pg.wait_for_timeout(1200)
    txt = pg.inner_text("body")
    rows = pg.locator(".pl-mi").count()
    heads = pg.locator(".pl-mi-g").count()
    ok("menu_rows_390", rows == 17, rows)
    ok("menu_groups_390", heads == 3, heads)
    for s in ["아로마 오일 마사지", "90분 400,000₫", "120분 530,000₫", "뜨거운 돌 마사지",
              "600,000₫", "뜨거운 돌 발 반사요법", "임산부 마사지", "RELAX COMBO", "FOOT RELAX",
              "메뉴판(2026-12-14)"]:
        ok("has_" + s, s in txt)
    ok("no_errors_390", not errs, errs[:3])
    pg.screenshot(path=os.path.join(OUT, "%s-390-ko-menu.png" % TAG), full_page=False)
    pg.locator(".pl-menu-list").scroll_into_view_if_needed()
    pg.wait_for_timeout(300)
    pg.screenshot(path=os.path.join(OUT, "%s-390-ko-menu-list.png" % TAG), full_page=False)

    # 메뉴 탭 스크롤 전체 캡처(카드 전체)
    box = pg.locator(".pl-panel").first
    try:
        box.screenshot(path=os.path.join(OUT, "%s-390-ko-menu-panel.png" % TAG))
    except Exception as e:
        print("panel shot skip", e)

    # ── 연락처·주소·카톡 (매장 정보 탭)
    pgi = c.new_page()
    pgi.goto(BASE + "/?lang=ko#store-yenspa/info", wait_until="networkidle")
    pgi.wait_for_timeout(900)
    it = pgi.inner_text("body")
    for s2 in ["+84 905 072 018", "132/23 Hùng Vương", "yenspa123"]:
        ok("info_" + s2, s2 in it)
    pgi.close()

    # ── 다국어 5개: 메뉴 탭 코스 수·가격·오류
    for lg in ["en", "vi", "ja", "zh"]:
        e2 = []
        c2 = ctx_new(b)
        p2 = c2.new_page()
        watch(p2, e2)
        p2.goto(BASE + "/?lang=%s#store-yenspa/menu" % lg, wait_until="networkidle")
        p2.wait_for_timeout(900)
        r = p2.locator(".pl-mi").count()
        t = p2.inner_text("body")
        ok("menu_rows_" + lg, r == 17, r)
        ok("price_" + lg, "400,000₫" in t and "530,000₫" in t)
        ok("no_errors_" + lg, not e2, e2[:2])
        p2.locator(".pl-menu-list").scroll_into_view_if_needed()
        p2.wait_for_timeout(200)
        p2.screenshot(path=os.path.join(OUT, "%s-390-%s-menu.png" % (TAG, lg)))
        c2.close()

    # ── AI 매장 매니저: 코스·가격 질문 답변
    c3 = ctx_new(b, 390)
    p3 = c3.new_page()
    e3 = []
    watch(p3, e3)
    p3.goto(BASE + "/?lang=ko#store-yenspa/home", wait_until="networkidle")
    p3.wait_for_timeout(1000)
    p3.locator('[data-plchip="menu"]').first.click()
    p3.wait_for_timeout(900)
    chat = p3.locator('[data-pl-log="home"]').inner_text()
    ok("chat_menu_answer", ("17개" in chat) and ("RELAX COMBO" in chat) and ("250,000₫" in chat), chat[:300])
    p3.locator('[data-plchip="process"]').first.click()
    p3.wait_for_timeout(900)
    chat2 = p3.locator('[data-pl-log="home"]').inner_text()
    ok("chat_process_answer", "입장 설문" in chat2 or "설문" in chat2, chat2[-200:])
    ok("no_errors_chat", not e3, e3[:3])
    p3.screenshot(path=os.path.join(OUT, "%s-390-ko-chat.png" % TAG))

    # ── 1440 데스크톱 메뉴 탭
    c4 = ctx_new(b, 1440, 900)
    p4 = c4.new_page()
    e4 = []
    watch(p4, e4)
    p4.goto(BASE + "/?lang=ko#store-yenspa/menu", wait_until="networkidle")
    p4.wait_for_timeout(900)
    ok("menu_rows_1440", p4.locator(".pl-mi").count() == 17, p4.locator(".pl-mi").count())
    ok("no_errors_1440", not e4, e4[:3])
    p4.locator(".pl-menu-list").scroll_into_view_if_needed()
    p4.wait_for_timeout(300)
    p4.screenshot(path=os.path.join(OUT, "%s-1440-ko-menu.png" % TAG))

    # ── 리뷰 카드: 5점 리뷰 노출
    c5 = ctx_new(b, 390)
    p5 = c5.new_page()
    e5 = []
    watch(p5, e5)
    p5.goto(BASE + "/?lang=ko#store-yenspa/home", wait_until="networkidle")
    p5.wait_for_timeout(2500)
    body = p5.inner_text("body")
    if MODE == "live":
        ok("review_text_live", "힘 있게 마사지 잘합니다." in body, "")
        lst = p5.locator("#plRvwList")
        lt = lst.first.inner_text() if lst.count() else ""
        ok("review_list_header", "★ 5" in lt and "리뷰 1건" in lt, lt[:120])
        ok("review_author", "이영도" in lt, "")
        cell = p5.locator(".ik-ratings .ik-rate.k .ik-rate-v")
        ct = cell.first.inner_text() if cell.count() else ""
        ok("rate_card_kamf", "★ 5" in ct and "1건" in ct, ct)
        lst.first.scroll_into_view_if_needed()
        p5.wait_for_timeout(300)
        lst.first.screenshot(path=os.path.join(OUT, "%s-390-ko-review-list.png" % TAG))
    ok("no_errors_review", not e5, e5[:3])
    p5.screenshot(path=os.path.join(OUT, "%s-390-ko-review.png" % TAG))

    b.close()

json.dump(rep, open(os.path.join(OUT, "%s-report.json" % TAG), "w"), ensure_ascii=False, indent=1)
print("\nFAILS:", len(fails))
for f in fails:
    print(" -", f)

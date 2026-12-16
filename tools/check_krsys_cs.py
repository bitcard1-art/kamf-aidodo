#!/usr/bin/env python3
"""1호 실전 모델 케이알시스 실시간 AI CS — 기업 탭 블록 + 검색 공식 카드 점검 (2026-12-16).

usage: python3 tools/check_krsys_cs.py [TAG] [local|live]
 - 1440×900 · 390×844: 콘솔/페이지 에러 0, 가로 넘침 0px
 - 기업 탭(#sector=enterprise)에서 #secKrsysLive 가 도입 신청 바로 아래에 보이는지
 - [💬 케이알시스 AI CS 바로 열기] → cloud.aidodo.kr/cs/?tenant=krsys (새 창)
   [여기서 바로 열기] → 인라인 iframe 같은 주소, 다시 누르면 닫힘
   [⚡ 영업·자동견적 시뮬레이션] → bpo.aidodo.kr/krsys/
   판크 의장·이동수 이사 명함 링크
 - 검색 「케이알시스」·「KRSYS」 → 결과 맨 위 공식 카드(AI CS·영업/견적·명함 2)·기업 탭 이동, 다른 검색어에서는 숨김
 - 5개국어(ko·en·vi·ja·zh) 문구 전환
 - 스크린샷: downloads/kamf-krsys-cs-390.png · -1440.png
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
OUT = os.path.join(ROOT, "screenshots", "qa-krsys-cs")
DOWNLOADS = "/workspace/downloads"
TAG = sys.argv[1] if len(sys.argv) > 1 else "check"
MODE = sys.argv[2] if len(sys.argv) > 2 else "local"

KRSYS_CS = "https://cloud.aidodo.kr/cs/?tenant=krsys"
KRSYS_BPO = "https://bpo.aidodo.kr/krsys/"
PANC_CHAIR = "https://panc.krsys.net/c/cmvv6c7eb009jnbb2hehlkf2u"
PANC_LS = "https://panc.krsys.net/c/cmvuqlmrt001ktzq5hue8ncpr"


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()
BASE = "https://kamf.aidodo.kr" if MODE == "live" else "http://127.0.0.1:%d" % httpd.server_address[1]
os.makedirs(OUT, exist_ok=True)
os.makedirs(DOWNLOADS, exist_ok=True)
rep, fails = {}, []


def ok(name, cond, detail=None):
    rep[name] = {"ok": bool(cond), "detail": detail}
    if not cond:
        fails.append("%s %s" % (name, detail if detail is not None else ""))
    print(("PASS " if cond else "FAIL ") + name, "" if detail is None else str(detail)[:220], flush=True)


def watch(pg, sink):
    def cons(m):
        if m.type != "error":
            return
        t = m.text[:200]
        if MODE == "local" and ("127.0.0.1" in t or "ERR_FAILED" in t or "CORS policy" in t or "api.aidodo.kr" in t):
            return
        if "Failed to load resource" in t:
            return
        sink.append("console " + t)
    pg.on("console", cons)
    pg.on("pageerror", lambda e: sink.append("pageerror " + str(e)[:200]))


GEOM = """() => {
  const r = (s) => { const el = document.querySelector(s); if (!el) return null;
    const b = el.getBoundingClientRect();
    return {top: Math.round(b.top + window.scrollY), bottom: Math.round(b.bottom + window.scrollY),
            left: Math.round(b.left), right: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height)}; };
  return {vh: window.innerHeight, scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
    krsys: r('#secKrsysLive'), apply: r('#secEntApply'), sample: r('.sec-sample'),
    open: r('#dfKrsysCsOpen'), bpo: r('#dfKrsysBpoOpen'), inline: r('[data-cs-toggle="dfKrsysCsLive"]'),
    links: document.querySelectorAll('#secKrsysLive .sec-krsys-l a').length};
}"""

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--disable-dev-shm-usage"])

    for w, h, mob, shot in [(1440, 900, False, "kamf-krsys-cs-1440.png"), (390, 844, True, "kamf-krsys-cs-390.png")]:
        errs = []
        c = br.new_context(viewport={"width": w, "height": h}, is_mobile=mob, has_touch=mob,
                           device_scale_factor=2 if mob else 1, locale="ko-KR", permissions=[])
        pg = c.new_page()
        watch(pg, errs)
        pg.route(KRSYS_CS, lambda route: route.fulfill(status=200, content_type="text/html; charset=utf-8",
                                                       body="<html><body>KRSYS CS console (QA stub)</body></html>"))
        pg.goto(BASE + "/?lang=ko#sector=enterprise", wait_until="networkidle")
        pg.wait_for_timeout(1500)
        tag = "ent%d" % w
        g = pg.evaluate(GEOM)
        ok(tag + ".block", bool(g["krsys"]) and g["krsys"]["h"] > 120, g["krsys"])
        ok(tag + ".rank_below_apply", bool(g["krsys"] and g["apply"]) and g["krsys"]["top"] >= g["apply"]["bottom"] - 4,
           {"apply": g["apply"], "krsys": g["krsys"]})
        ok(tag + ".before_sample", bool(g["krsys"] and g["sample"]) and g["krsys"]["bottom"] <= g["sample"]["top"] + 2,
           {"krsys": g["krsys"], "sample": g["sample"]})
        ok(tag + ".no_overflow", g["scrollW"] <= g["innerW"] and g["krsys"]["right"] <= g["innerW"] + 1,
           {"scrollW": g["scrollW"], "innerW": g["innerW"], "right": g["krsys"]["right"]})
        ok(tag + ".buttons_visible", all(x and x["w"] > 60 and x["h"] >= 36 for x in [g["open"], g["bpo"], g["inline"]]),
           {"open": g["open"], "bpo": g["bpo"], "inline": g["inline"]})
        ok(tag + ".panc_links", g["links"] == 2, g["links"])
        href = pg.evaluate("() => ({cs: document.querySelector('#dfKrsysCsOpen').href, csT: document.querySelector('#dfKrsysCsOpen').target,"
                           " bpo: document.querySelector('#dfKrsysBpoOpen').href,"
                           " panc: Array.from(document.querySelectorAll('#secKrsysLive .sec-krsys-l a')).map(a => a.href)})")
        ok(tag + ".href_cs", href["cs"] == KRSYS_CS and href["csT"] == "_blank", href["cs"])
        ok(tag + ".href_bpo", href["bpo"] == KRSYS_BPO, href["bpo"])
        ok(tag + ".href_panc", href["panc"] == [PANC_CHAIR, PANC_LS], href["panc"])
        txt = pg.inner_text("#secKrsysLive")
        ok(tag + ".text", ("케이알시스" in txt) and ("1호" in txt) and ("krsys" in txt), txt[:120].replace("\n", " "))

        # 인라인 iframe 토글
        pg.locator('[data-cs-toggle="dfKrsysCsLive"]').first.click()
        pg.wait_for_timeout(900)
        shown = pg.evaluate("() => { const h = document.querySelector('#dfKrsysCsLive'); const f = h && h.querySelector('iframe');"
                            " return {hidden: !h || h.hidden, src: f ? f.getAttribute('src') : '', h: h ? h.getBoundingClientRect().height : 0}; }")
        ok(tag + ".inline_open", (not shown["hidden"]) and shown["src"] == KRSYS_CS and shown["h"] > 200, shown)
        ovf = pg.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        ok(tag + ".inline_no_overflow", ovf <= 0, ovf)
        pg.screenshot(path=os.path.join(OUT, "%s-%d-inline.png" % (TAG, w)), full_page=False)
        pg.locator('[data-cs-toggle="dfKrsysCsLive"]').first.click()
        pg.wait_for_timeout(600)
        ok(tag + ".inline_close", pg.evaluate("() => { const h = document.querySelector('#dfKrsysCsLive'); return !h || h.hidden; }"))

        # 스크린샷(블록이 화면에 오도록 스크롤)
        pg.locator("#secKrsysLive").scroll_into_view_if_needed()
        pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(OUT, "%s-%d.png" % (TAG, w)), full_page=False)
        if w == 390:
            pg.screenshot(path=os.path.join(DOWNLOADS, "kamf-krsys-cs-390.png"))
        else:
            pg.screenshot(path=os.path.join(DOWNLOADS, "kamf-krsys-cs-1440.png"))

        # 검색 — 국내 매장 탭으로
        pg.locator('[data-sector-tab="local"]').first.click()
        pg.wait_for_timeout(900)
        pg.fill("#dirSearch", "케이알시스")
        pg.wait_for_timeout(2200)
        s = pg.evaluate("""() => { const h = document.querySelector('#dfKrsysHit');
          return {hidden: !h || h.hidden, links: h ? Array.from(h.querySelectorAll('a')).map(a => a.href) : [],
            more: !!document.querySelector('#dfKrsysHit [data-sector-go]'),
            emptyHidden: (() => { const e = document.querySelector('#dirEmpty'); return !e || e.hidden; })(),
            count: (document.querySelector('#dirCount') || {}).textContent || '',
            ikCount: (document.querySelector('#ikCount') || {}).textContent || '',
            overflow: document.documentElement.scrollWidth - window.innerWidth}; }""")
        ok(tag + ".search_shown", not s["hidden"], s)
        ok(tag + ".search_links", s["links"][:4] == [KRSYS_CS, KRSYS_BPO, PANC_CHAIR, PANC_LS], s["links"])
        ok(tag + ".search_more_btn", s["more"])
        ok(tag + ".search_empty_hidden", s["emptyHidden"], s["count"])
        ok(tag + ".search_no_overflow", s["overflow"] <= 0, s["overflow"])
        pos = pg.evaluate("""() => { const k = document.querySelector('#dfKrsysHit').getBoundingClientRect();
          const sEl = document.querySelector('#dfSearch, #dirSearch'); const b = sEl.getBoundingClientRect();
          const a = document.querySelector('#dfAiNote');
          return {cardTop: Math.round(k.top), cardBottom: Math.round(k.bottom), searchBottom: Math.round(b.bottom),
            vh: window.innerHeight, aiHidden: !a || a.hidden}; }""")
        ok(tag + ".search_below_input", pos["cardTop"] >= pos["searchBottom"] - 2, pos)
        ok(tag + ".search_first_screen", pos["cardBottom"] <= pos["vh"] * 1.25, pos)
        ok(tag + ".ai_note_hidden", pos["aiHidden"], pos)
        pg.locator("#dfKrsysHit").scroll_into_view_if_needed()
        pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(OUT, "%s-%d-search.png" % (TAG, w)), full_page=False)
        # 다른 검색어에서는 숨김
        pg.fill("#dirSearch", "카페")
        pg.wait_for_timeout(2000)
        ok(tag + ".search_hidden_other", pg.evaluate("() => { const h = document.querySelector('#dfKrsysHit'); return !h || h.hidden; }"))
        pg.fill("#dirSearch", "KRSYS")
        pg.wait_for_timeout(1600)
        ok(tag + ".search_upper", pg.evaluate("() => { const h = document.querySelector('#dfKrsysHit'); return !!h && !h.hidden; }"))
        # 기업 탭 이동 버튼
        pg.locator("#dfKrsysHit [data-sector-go]").first.click()
        pg.wait_for_timeout(1200)
        ok(tag + ".search_more_goes", pg.evaluate("() => location.hash.indexOf('sector=enterprise') >= 0"), pg.evaluate("() => location.hash"))

        ok(tag + ".no_errors", not errs, errs[:3])
        c.close()

    # 5개국어 — 문구가 실제로 번역되는지
    texts = {}
    c = br.new_context(viewport={"width": 1440, "height": 900}, locale="en-US", permissions=[])
    pg = c.new_page()
    pg.route(KRSYS_CS, lambda route: route.fulfill(status=200, content_type="text/html", body="<html>stub</html>"))
    for lg in ["ko", "en", "vi", "ja", "zh"]:
        pg.goto(BASE + "/?lang=%s#sector=enterprise" % lg, wait_until="networkidle")
        pg.wait_for_timeout(1200)
        texts[lg] = pg.inner_text("#secKrsysLive") if pg.locator("#secKrsysLive").count() else ""
        print(lg, texts[lg][:120].replace("\n", " | "), flush=True)
    ok("i18n.ko", "케이알시스" in texts["ko"], texts["ko"][:60])
    ok("i18n.en", "KRSYS" in texts["en"] and "AI help desk" in texts["en"], texts["en"][:60])
    ok("i18n.vi", "KRSYS" in texts["vi"] and "tổng đài" in texts["vi"], texts["vi"][:60])
    ok("i18n.ja", "KRSYS" in texts["ja"] and "AI窓口" in texts["ja"], texts["ja"][:60])
    ok("i18n.zh", "KRSYS" in texts["zh"] and "AI 客服" in texts["zh"], texts["zh"][:60])
    c.close()
    br.close()

jp = os.path.join(OUT, "%s-report.json" % TAG)
json.dump({"tag": TAG, "mode": MODE, "checks": rep, "fails": fails}, open(jp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("\n%d checks · %d fail(s) · report %s" % (len(rep), len(fails), jp))
if fails:
    print("FAILS:")
    for f in fails:
        print(" -", f)
sys.exit(1 if fails else 0)

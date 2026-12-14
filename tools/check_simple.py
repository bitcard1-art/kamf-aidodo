#!/usr/bin/env python3
"""KAMF 첫 화면 심플화 + #store- 딥링크 + 옌스파 사진 + 이용 안내 패널 검증 (2026-12-14).

usage: python3 tools/check_simple.py [TAG] [local|live]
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
OUT = os.path.join(ROOT, "screenshots", "qa-simple")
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
    print(("PASS " if cond else "FAIL ") + name, "" if detail is None else str(detail)[:180], flush=True)


def new_ctx(b, w=390, h=844, mobile=True, locale="ko-KR"):
    return b.new_context(viewport={"width": w, "height": h}, is_mobile=mobile, has_touch=mobile,
                         device_scale_factor=2, locale=locale)


def watch(pg, sink):
    pg.on("console", lambda m: sink.append(m.text[:160]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: sink.append("pageerror " + str(e)[:160]))


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])

    # ── 1. 첫 화면 (390) — 설명 없이 탭·검색·목록
    ctx = new_ctx(b)
    pg = ctx.new_page()
    errs = []
    watch(pg, errs)
    pg.goto(BASE + "/", wait_until="networkidle")
    pg.wait_for_timeout(3500)
    first = pg.evaluate("""() => {
      const y = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top) : null; };
      return {
        gateK: !!document.querySelector('.sec-gate-k'),
        banner: !!document.querySelector('.df-ai-banner'),
        lead: !!document.querySelector('.sec-lead'),
        h1Visible: (() => { const h = document.getElementById('secH1'); if (!h) return null; const r = h.getBoundingClientRect(); return r.width > 2 && r.height > 2; })(),
        tabs: y('.sec-tabs'), search: y('.df-searchbig'), chips: y('.df-quickchips'),
        tools: y('#ikTools'), grid: y('#dirGrid'), map: y('#dfMap'),
        card: (() => { const c = document.querySelector('#ikGrid .ik-card, #ikGrid li, .df-card'); return c ? Math.round(c.getBoundingClientRect().top) : null; })(),
        vh: innerHeight,
        overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)
      };
    }""")
    ok("first.no_explainer", not first["gateK"] and not first["banner"] and not first["lead"], first)
    ok("first.search_top", first["search"] is not None and first["search"] < 220, first["search"])
    ok("first.store_in_view", first["card"] is not None and first["card"] < first["vh"], first["card"])
    ok("first.overflow0", first["overflow"] == 0, first["overflow"])
    # 사장님 로그인 상태(세션 유지) + 매장 딥링크 → 손님 매장 상세
    pg.evaluate("() => { try { sessionStorage.setItem('kamf.mode','owner'); } catch(e){} }")
    pg.goto(BASE + "/?region=NT&lang=vi#store-yenspa", wait_until="networkidle")
    pg.wait_for_timeout(4000)
    deep = pg.evaluate("""() => ({
      ownerHidden: (() => { const o = document.getElementById('ownerApp'); return o ? o.hidden : null; })(),
      guestHidden: (() => { const g = document.getElementById('guestApp'); return g ? g.hidden : null; })(),
      title: (() => { const h = document.querySelector('#place .pl-h1'); return h ? h.innerText.trim() : null; })(),
      photos: [...document.querySelectorAll('#place .pl-photo img')].map(i => i.getAttribute('src')),
      poster: !!document.querySelector('#place .poster'),
      overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)
    })""")
    ok("deep.guest_store", deep["ownerHidden"] is True and deep["guestHidden"] is False, deep["ownerHidden"])
    ok("deep.yenspa_title", bool(deep["title"]) and ("Yen Spa" in deep["title"] or "옌 스파" in deep["title"] or "イエン" in deep["title"] or "Yen" in deep["title"]), deep["title"])
    ok("deep.yenspa_photos", len(deep["photos"]) >= 2 and all("yenspa" in (p or "") for p in deep["photos"]), deep["photos"])
    ok("deep.no_owner_poster", not deep["poster"], deep["poster"])
    ok("deep.overflow0", deep["overflow"] == 0, deep["overflow"])
    pg.screenshot(path=os.path.join(OUT, "%s-store-yenspa-vi.png" % TAG), full_page=False)

    # 매장 카드에 실제 사진 (검색 결과)
    pg.evaluate("() => { try { localStorage.setItem('kamf.lang','ko'); } catch(e){} }")
    pg.goto(BASE + "/", wait_until="networkidle")
    pg.wait_for_timeout(3000)
    pg.fill("#dirSearch", "옌스파")
    pg.press("#dirSearch", "Enter")
    pg.wait_for_timeout(3200)
    card = pg.evaluate("""() => {
      const c = document.querySelector('[data-store="yenspa"]');
      if (!c) return { found: false };
      return { found: true, strip: [...c.querySelectorAll('.ik-strip img')].map(i => i.getAttribute('src')) };
    }""")
    ok("card.yenspa_photos", card.get("found") and len(card.get("strip") or []) >= 2, card)
    pg.screenshot(path=os.path.join(OUT, "%s-card-yenspa.png" % TAG))

    # ── 2. 이용 안내 · AI 상담 패널
    pg.click("#placeMenuBtn")
    pg.wait_for_timeout(600)
    has_help = pg.evaluate("() => !!document.querySelector('#placeDrawerNav [data-help]')")
    ok("drawer.help_item", has_help)
    pg.screenshot(path=os.path.join(OUT, "%s-drawer.png" % TAG))
    pg.click("#placeDrawerNav [data-help]")
    pg.wait_for_timeout(700)
    helpbox = pg.evaluate("""() => {
      const m = document.getElementById('helpModal');
      if (!m || m.hidden) return { open: false };
      return { open: true, chips: document.querySelectorAll('#helpBody .help-chip').length,
               ans: (document.querySelector('#helpAns') || {}).innerText, w: m.getBoundingClientRect().width };
    }""")
    ok("help.opens", helpbox.get("open") and helpbox.get("chips", 0) >= 5, helpbox)
    pg.screenshot(path=os.path.join(OUT, "%s-help.png" % TAG))
    # 칩: AI 비서 연결
    pg.click('#helpBody [data-help-q="ai"]')
    pg.wait_for_timeout(400)
    ans_ai = pg.evaluate("() => (document.querySelector('#helpAns')||{}).innerText || ''")
    ok("help.answer_ai", "AI" in ans_ai and len(ans_ai) > 30, ans_ai[:80])
    # 자유 질문 → 무료 등록
    pg.fill("#helpInput", "사장님 등록 무료인가요?")
    pg.click('#helpBody .help-form button')
    pg.wait_for_timeout(500)
    ans_owner = pg.evaluate("() => (document.querySelector('#helpAns')||{}).innerText || ''")
    ok("help.free_q_owner", "등록비" in ans_owner or "무료" in ans_owner, ans_owner[:80])
    pg.screenshot(path=os.path.join(OUT, "%s-help-owner.png" % TAG))
    ok("help.no_overflow", pg.evaluate("() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)") == 0)
    pg.click("#helpModal .modal-x")
    pg.wait_for_timeout(300)
    ok("help.closed", pg.evaluate("() => document.getElementById('helpModal').hidden"))

    # ── 3. 3단 탭 (기업·지자체·공공)
    pg.click('#secTab-enterprise')
    pg.wait_for_timeout(500)
    ent = pg.evaluate("""() => {
      const s = document.getElementById('secPanel-enterprise');
      const ph = s.querySelector('.sec-ph');
      return { shown: s && !s.hidden, h2: (s.querySelector('.sec-h2')||{}).innerText,
               lead: !!(ph && ph.querySelector('.sec-d')), k: !!(ph && ph.querySelector('.sec-k')),
               details: s.querySelectorAll('details.sec-more').length,
               sample: !!s.querySelector('#dfEntSample, .sec-sample') };
    }""")
    ok("sector.enterprise", ent["shown"] and ent["h2"] and not ent["lead"] and not ent["k"], ent)
    pg.screenshot(path=os.path.join(OUT, "%s-ent.png" % TAG))
    pg.click('#secTab-public')
    pg.wait_for_timeout(500)
    pub = pg.evaluate("""() => {
      const s = document.getElementById('secPanel-public');
      return { shown: s && !s.hidden, h2: (s.querySelector('.sec-h2')||{}).innerText, lead: !!s.querySelector('.sec-d'),
               depts: s.querySelectorAll('[data-pub-dept]').length };
    }""")
    ok("sector.public", pub["shown"] and pub["h2"] and not pub["lead"] and pub["depts"] >= 3, pub)
    pg.click('#secTab-local')
    pg.wait_for_timeout(400)
    ok("sector.back_local", pg.evaluate("() => !document.getElementById('dfLocalBody').hidden"))

    # ── 4. 내 AI 비서 패널 (매장 페이지)
    pg.goto(BASE + "/#store-yenspa", wait_until="networkidle")
    pg.wait_for_timeout(3000)
    pg.click('#place [data-aitalk="yenspa"]')
    pg.wait_for_timeout(900)
    talk = pg.evaluate("""() => {
      const m = document.getElementById('aiTalkModal');
      if (!m || m.hidden) return { open: false };
      const b = document.getElementById('aiTalkBody');
      return { open: true, text: (b.innerText || '').slice(0, 300), copy: !!b.querySelector('[data-aitalk-copy]') };
    }""")
    ok("aitalk.opens", talk.get("open") and talk.get("copy"), talk.get("text", "")[:80])
    pg.screenshot(path=os.path.join(OUT, "%s-aitalk.png" % TAG))

    rep["_errors_390"] = errs[:8]
    ctx.close()

    # ── 4b. 사장님 화면 — AI-to-AI TRACE 시연 (세션 스텁으로 사장님 게이트 통과)
    ctx = new_ctx(b)
    ctx.add_init_script("""
      try { sessionStorage.setItem('aidodo.test.role','owner'); } catch(e) {}
      const sess = { authenticated: true, canTestAllRoles: true, user: { role: 'member' }, roles: [], member: { id: 'test' } };
      const stub = { getSession: () => sess, status: () => 'member', refresh: async () => sess };
      Object.defineProperty(window, 'aidodoAccount', { configurable: true, get: () => stub, set: () => {} });
    """)
    pg = ctx.new_page()
    errs3 = []
    watch(pg, errs3)
    pg.goto(BASE + "/?mode=owner", wait_until="networkidle")
    pg.wait_for_timeout(4000)
    owner = pg.evaluate("""() => ({ mode: document.body.classList.contains('is-owner'),
        ownerHidden: document.getElementById('ownerApp').hidden,
        hasAsk: !!document.getElementById('vAiAsk') })""")
    ok("owner.opens_with_stub", owner["mode"] and not owner["ownerHidden"], owner)
    # 검증 기록(TRACE) 화면 — 사장님 홈의 Verified by KAMF 진입
    vb = pg.query_selector('[data-ow="verified"]')
    if vb:
        vb.click()
        pg.wait_for_timeout(1800)
    tr = pg.evaluate("""() => {
      const v = document.getElementById('view-verified');
      const t = v ? v.innerText : '';
      return { shown: !!(v && !v.hidden), hasTRACE: /TRACE/.test(t), len: t.length };
    }""")
    ok("owner.trace_view", tr["shown"] and tr["hasTRACE"], tr)
    pg.screenshot(path=os.path.join(OUT, "%s-owner-trace.png" % TAG))
    rep["_errors_owner"] = errs3[:6]
    ctx.close()

    # ── 5. PC 1440 — 첫 화면·넘침
    ctx = new_ctx(b, 1440, 900, False)
    pg = ctx.new_page()
    errs2 = []
    watch(pg, errs2)
    pg.goto(BASE + "/", wait_until="networkidle")
    pg.wait_for_timeout(3500)
    pc = pg.evaluate("""() => {
      const y = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top) : null; };
      return { search: y('.df-searchbig'), map: y('#dfMap'), card: (() => { const c = document.querySelector('#ikGrid .ik-card, #ikGrid li, .df-card'); return c ? Math.round(c.getBoundingClientRect().top) : null; })(),
               overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth), vh: innerHeight };
    }""")
    ok("pc.first_screen", pc["search"] < 260 and pc["card"] and pc["card"] < pc["vh"] and pc["overflow"] == 0, pc)
    rep["_errors_1440"] = errs2[:8]
    ctx.close()
    b.close()

open(os.path.join(OUT, "%s-report.json" % TAG), "w").write(json.dumps(rep, ensure_ascii=False, indent=1))
print("\nFAILS:", fails if fails else "none")

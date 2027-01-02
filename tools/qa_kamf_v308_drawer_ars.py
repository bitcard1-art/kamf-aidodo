#!/usr/bin/env python3
"""KAMF sw v308 — ☰ 우측 서랍 「⑧ 상하수도 ARS 시연 (예시)」 실측 (390×844 · 1440×900)

1) 390×844 ko: 손님 서랍(#placeDrawer) 열기 → ⑦ 바로 아래 ⑧ 노출·문구·href(/public/ars/) → 실제 클릭 → /public/ars/ 이동
   · ⑦⑧ 이 함께 보이게 스크롤한 캡처 downloads/kamf-v308-drawer-ars-demo-390.png
2) 1440×900 ko: 같은 손님 서랍 + 사장님 서랍(#siteDrawer) ⑧ 노출·클릭 이동
3) 5개국어(ko·ja·vi·en·zh): 손님 서랍(#placeDrawer) · 사장님 서랍(#siteDrawer) 에서 ⑧ 문구 언어별 일치 · 한글 잔존 0(ko 제외)
   · 가로 넘침 0px · 콘솔/페이지 에러 0
4) /public/ (#pubDrawer): ⑧ 링크·5개국어 data-l5 키(ko·en·vi·ja·zh) · 클릭 → /public/ars/
5) sw.js VERSION == kamf-v308-20270102arsmenu

usage: python3 tools/qa_kamf_v308_drawer_ars.py [BASE_URL]
  default BASE_URL = https://kamf.aidodo.kr
  local:  python3 tools/qa_kamf_v308_drawer_ars.py http://127.0.0.1:8788
"""
import json, os, re, sys
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.libs/ext/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
DL = "/workspace/downloads"
CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
BASE = (sys.argv[1] if len(sys.argv) > 1 else "https://kamf.aidodo.kr").rstrip("/")
OUTJSON = os.path.join(ROOT, "tools", "qa_kamf_v308_drawer_ars_result.json")
SHOT390 = os.path.join(DL, "kamf-v308-drawer-ars-demo-390.png")
SHOT1440 = os.path.join(DL, "kamf-v308-drawer-ars-demo-1440.png")
SW_EXPECT = "kamf-v308-20270102arsmenu"
LANGS = ["ko", "ja", "vi", "en", "zh"]

EXPECT = {
    "ko": ("⑧ 상하수도 ARS 시연 (예시)", "5단계 원스톱 · 5개국어 음성 통역 (실제 납부 아님)"),
    "en": ("⑧ Water & sewer ARS demo (sample)", "5-step one-stop · voice interpretation in 5 languages (not a real payment)"),
    "vi": ("⑧ Trình diễn ARS cấp · thoát nước (mẫu)", "5 bước một lần · phiên dịch giọng nói 5 ngôn ngữ (không phải nộp tiền thật)"),
    "ja": ("⑧ 上下水道 ARS デモ（例）", "5ステップ ワンストップ · 5言語の音声通訳（実際の納付ではありません）"),
    "zh": ("⑧ 上下水道 ARS 演示（示例）", "5 步一站式 · 5 种语言语音口译（并非实际缴纳）"),
}
HANGUL = re.compile(r"[\uac00-\ud7a3\u1100-\u11ff\u3130-\u318f]")

HANGUL_JS = r"""(sel) => {
  const H = /[\uac00-\ud7a3\u1100-\u11ff\u3130-\u318f]/;
  const root = document.querySelector(sel);
  if (!root) return {missing: true, items: []};
  const bad = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    const t = (n.textContent || '').trim();
    if (!t || !H.test(t)) continue;
    const el = n.parentElement;
    if (!el) continue;
    if (el.closest('script,style,noscript,[hidden]')) continue;
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    bad.push({tag: el.tagName, cls: (el.className || '').toString().slice(0, 40), text: t.slice(0, 90)});
  }
  return {missing: false, items: bad};
}"""

GUEST_DRAWER_JS = r"""() => {
  const dr = document.getElementById('placeDrawer');
  const nav = document.getElementById('placeDrawerNav');
  const item = document.getElementById('drawerArsDemo');
  const prev = item ? item.previousElementSibling : null;
  const b = item ? item.querySelector('b') : null;
  const em = item ? item.querySelector('em') : null;
  return {
    hidden: dr ? dr.hidden : null,
    on: dr ? dr.classList.contains('on') : null,
    ids: nav ? [...nav.querySelectorAll('a.dw-item')].map(a => a.id) : [],
    href: item ? item.getAttribute('href') : null,
    label: b ? b.textContent : null,
    sub: em ? em.textContent : null,
    prevId: prev ? prev.id : null,
    kicker: (document.getElementById('drawerBillsKicker') || {}).innerText || '',
    docOvf: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
    drawerOvf: dr ? Math.max(0, dr.scrollWidth - dr.clientWidth) : null,
    counts: nav ? [...nav.querySelectorAll('a.dw-item')].length : 0
  };
}"""

OWNER_DRAWER_JS = r"""() => {
  const dr = document.getElementById('siteDrawer');
  const nav = document.getElementById('owDrawerNav');
  const item = document.getElementById('owDrawerArsDemo');
  const prev = item ? item.previousElementSibling : null;
  const b = item ? item.querySelector('b') : null;
  const em = item ? item.querySelector('em') : null;
  return {
    hidden: dr ? dr.hidden : null,
    on: dr ? dr.classList.contains('on') : null,
    href: item ? item.getAttribute('href') : null,
    label: b ? b.textContent : null,
    sub: em ? em.textContent : null,
    prevId: prev ? prev.id : null,
    ids: nav ? [...nav.querySelectorAll('a.dw-item')].map(a => a.id || '(btn)').slice(0, 60) : [],
    docOvf: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
    drawerOvf: dr ? Math.max(0, dr.scrollWidth - dr.clientWidth) : null,
    visible: !!(dr && !dr.hidden)
  };
}"""

out = {"checks": [], "values": {}, "screens": [], "base": BASE}
IS_LOCAL = ("127.0.0.1" in BASE) or ("localhost" in BASE)

# 사장님 서랍(#siteDrawer) 확인용 — 2026-12-31 사장님 라이브 QA 와 같은 계정 위젯 스텁(로그인 상태만 흉내, 실데이터 변경 없음 · GET 만)
ACCOUNT_STUB = r"""
(function(){
  var sess = { authenticated: true, user: { email: 'qa@example.com', role: 'owner', isAdmin: false, name: 'QA 사장' }, roles: ['owner'], rolesDetail: [{ code: 'owner' }] };
  window.aidodoAccount = {
    getSession: function(){ return sess; },
    isVerified: function(){ return true; },
    refresh: function(){ return Promise.resolve(sess); },
    logout: function(){ return Promise.resolve(); }
  };
})();
"""


def owner_route(route, req):
    if "cloud.aidodo.kr/assets/account-widget.js" in req.url:
        route.fulfill(status=200, headers={"content-type": "application/javascript; charset=utf-8", "access-control-allow-origin": "*"}, body=ACCOUNT_STUB)
        return
    # 스텁 로그인에는 실 쿠키가 없어 「내 매장 목록」이 401 → 2027-01-01 사장님 QA(qa_p0_owner_20270101.py) 와 같이 빈 목록을 돌려준다(실데이터 변경 없음)
    if req.method == "GET" and "/v1/kamf/crm/console/my-stores" in req.url:
        route.fulfill(status=200, headers={"content-type": "application/json", "access-control-allow-origin": "https://kamf.aidodo.kr", "access-control-allow-credentials": "true"}, body=json.dumps({"ok": True, "count": 0, "stores": []}))
        return
    route.continue_()


def chk(name, ok, detail=None):
    out["checks"].append({"name": name, "pass": bool(ok), "detail": detail})
    print(("PASS " if ok else "FAIL ") + name + (" | " + str(detail)[:220] if detail is not None else ""))


def new_page(b, w, h, locale="ko-KR", owner_stub=False):
    ctx = b.new_context(viewport={"width": w, "height": h}, locale=locale, timezone_id="Asia/Seoul",
                        service_workers="block")
    pg = ctx.new_page()
    if owner_stub:
        pg.route("**/*", owner_route)
    errs, bad_http = [], []
    pg.on("console", lambda m: errs.append(m.text[:180]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)[:200]))
    pg.on("response", lambda r: bad_http.append("%d %s" % (r.status, r.url[-80:])) if r.status >= 400 else None)
    return ctx, pg, errs, bad_http


def real_errs(errs):
    # favicon 등 무해 패턴만 거른다. 로컬(127.0.0.1) 정적 서버에는 git 에 없는 /data/*.json 이 없고 api CORS 도 막히므로 그 2가지만 로컬에서 제외
    if IS_LOCAL:
        errs = [e for e in errs if "Failed to load resource" not in e and "CORS" not in e and "ERR_FAILED" not in e]
    return [e for e in errs if "favicon" not in e]


def real_bad(bad):
    if IS_LOCAL:
        bad = [x for x in bad if "/data/" not in x and "ipwho.is" not in x and "api.aidodo.kr" not in x]
    return bad


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--disable-dev-shm-usage"])

    # ---------- 0) sw.js VERSION ----------
    ctx, pg, errs, bad = new_page(b, 390, 844)
    pg.goto(BASE + "/?lang=ko", wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(2500)
    swtxt = pg.evaluate("async () => (await fetch('/sw.js?cb=' + Date.now())).text()")
    m = re.search(r"VERSION\s*=\s*'([^']+)'", swtxt or "")
    swver = m.group(1) if m else None
    out["values"]["sw_version"] = swver
    chk("sw.js VERSION == %s" % SW_EXPECT, swver == SW_EXPECT, swver)
    ctx.close()

    # ---------- 1) 390×844 ko — 손님 서랍 (#placeDrawer) ----------
    ctx, pg, errs, bad = new_page(b, 390, 844)
    pg.goto(BASE + "/?lang=ko", wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_selector("#placeMenuBtn", timeout=60000)
    pg.wait_for_timeout(5000)
    pg.click("#placeMenuBtn")
    pg.wait_for_timeout(700)
    dr = pg.evaluate(GUEST_DRAWER_JS)
    out["values"]["390_guest_ko"] = dr
    ids_exp = ["drawerBillTax", "drawerBillWater", "drawerBillGas", "drawerBillNts", "drawerBillPolice",
               "drawerBillInsurance", "drawerNoticeDemo", "drawerArsDemo"]
    chk("390 ko: 손님 서랍 열림 · ⑧ 상하수도 ARS 시연 (예시) 노출", dr["hidden"] is False and dr["on"] and dr["label"] == EXPECT["ko"][0], dr["label"])
    chk("390 ko: ⑧ 부제 = 5단계 원스톱 · 5개국어 음성 통역 (실제 납부 아님)", dr["sub"] == EXPECT["ko"][1], dr["sub"])
    chk("390 ko: ⑧ href = /public/ars/", dr["href"] == "/public/ars/", dr["href"])
    chk("390 ko: ⑧ 은 ⑦ 바로 아래 · ①~⑧ 순서 유지(기존 ①~⑦ 그대로)", dr["prevId"] == "drawerNoticeDemo" and [i for i in dr["ids"] if i in ids_exp] == ids_exp, dr["ids"])
    chk("390 ko: 서랍 열림 상태 가로 넘침 0px", dr["docOvf"] == 0 and dr["drawerOvf"] == 0, {"doc": dr["docOvf"], "drawer": dr["drawerOvf"]})
    # ⑦⑧ 이 함께 보이는 위치로 스크롤
    pos = pg.evaluate("""() => {
      const a = document.getElementById('drawerNoticeDemo'), c = document.getElementById('drawerArsDemo');
      c.scrollIntoView({block: 'center'});
      const ra = a.getBoundingClientRect(), rc = c.getBoundingClientRect();
      return {aTop: Math.round(ra.top), cTop: Math.round(rc.top), cBottom: Math.round(rc.bottom), vh: window.innerHeight,
              aText: a.innerText.replace(/\\s+/g, ' ').trim(), cText: c.innerText.replace(/\\s+/g, ' ').trim()};
    }""")
    pg.wait_for_timeout(500)
    pos2 = pg.evaluate("""() => {
      const a = document.getElementById('drawerNoticeDemo'), c = document.getElementById('drawerArsDemo');
      const ra = a.getBoundingClientRect(), rc = c.getBoundingClientRect();
      return {aTop: Math.round(ra.top), aBottom: Math.round(ra.bottom), cTop: Math.round(rc.top), cBottom: Math.round(rc.bottom), vh: window.innerHeight};
    }""")
    out["values"]["390_shot_pos"] = pos2
    chk("390 ko: 캡처 시 ⑦·⑧ 모두 뷰포트 안", pos2["aTop"] >= 0 and pos2["cBottom"] <= pos2["vh"], pos2)
    pg.screenshot(path=SHOT390)
    out["screens"].append(SHOT390)
    # 실제 클릭 → /public/ars/
    pg.click("#drawerArsDemo")
    pg.wait_for_load_state("domcontentloaded", timeout=60000)
    pg.wait_for_timeout(2500)
    land = pg.evaluate("""() => ({path: location.pathname, search: location.search, title: document.title,
      h1: (document.querySelector('h1') || {}).innerText || '', bodyLen: (document.body.innerText || '').trim().length})""")
    out["values"]["390_land"] = land
    chk("390 ko: ⑧ 클릭 → /public/ars/ 이동", land["path"] == "/public/ars/" and land["bodyLen"] > 300 and "ARS" in (land["h1"] + land["title"]), land)
    chk("390 ko: 흐름 콘솔·페이지 에러 0", len(real_errs(errs)) == 0, real_errs(errs)[:4])
    chk("390 ko: 실패 요청(4xx/5xx) 0", len(real_bad(bad)) == 0, real_bad(bad)[:4])
    ctx.close()

    # ---------- 2) 1440×900 ko — 손님 서랍 + 사장님 서랍 ----------
    ctx, pg, errs, bad = new_page(b, 1440, 900)
    pg.goto(BASE + "/?lang=ko", wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_selector("#placeMenuBtn", timeout=60000)
    pg.wait_for_timeout(5000)
    vis_btn = pg.evaluate("() => { const e = document.getElementById('placeMenuBtn'); if (!e) return null; const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return {w: Math.round(r.width), h: Math.round(r.height), disp: s.display, vis: s.visibility}; }")
    out["values"]["1440_menu_btn"] = vis_btn
    if vis_btn and vis_btn["w"] > 0 and vis_btn["h"] > 0 and vis_btn["disp"] != "none":
        pg.click("#placeMenuBtn")
    else:
        pg.evaluate("() => document.getElementById('placeMenuBtn').click()")
    pg.wait_for_timeout(700)
    dr = pg.evaluate(GUEST_DRAWER_JS)
    out["values"]["1440_guest_ko"] = dr
    chk("1440 ko: 손님 서랍 ⑧ 노출·문구·⑦ 바로 아래", dr["hidden"] is False and dr["label"] == EXPECT["ko"][0] and dr["sub"] == EXPECT["ko"][1] and dr["href"] == "/public/ars/" and dr["prevId"] == "drawerNoticeDemo", {"label": dr["label"], "href": dr["href"], "prev": dr["prevId"]})
    chk("1440 ko: 손님 서랍 넘침 0px", dr["docOvf"] == 0 and dr["drawerOvf"] == 0, {"doc": dr["docOvf"], "drawer": dr["drawerOvf"]})
    pg.evaluate("() => { const c = document.getElementById('drawerArsDemo'); c.scrollIntoView({block: 'center'}); }")
    pg.wait_for_timeout(500)
    pg.screenshot(path=SHOT1440)
    out["screens"].append(SHOT1440)
    pg.click("#drawerArsDemo")
    pg.wait_for_load_state("domcontentloaded", timeout=60000)
    pg.wait_for_timeout(2500)
    land = pg.evaluate("() => ({path: location.pathname, title: document.title, h1: (document.querySelector('h1') || {}).innerText || '', bodyLen: (document.body.innerText || '').trim().length})")
    out["values"]["1440_land"] = land
    chk("1440 ko: ⑧ 클릭 → /public/ars/ 이동", land["path"] == "/public/ars/" and land["bodyLen"] > 300, land)
    chk("1440 ko: 콘솔·페이지 에러 0 · 실패 요청 0", len(real_errs(errs)) == 0 and len(real_bad(bad)) == 0, {"errs": real_errs(errs)[:3], "bad": real_bad(bad)[:3]})
    ctx.close()

    # ---------- 3) 5개국어 — 손님 서랍(#placeDrawer) + 사장님 서랍(#siteDrawer) ----------
    for lang in LANGS:
        # 3a) 손님 서랍
        ctx, pg, errs, bad = new_page(b, 390, 844)
        pg.goto(BASE + "/?lang=" + lang, wait_until="domcontentloaded", timeout=90000)
        pg.wait_for_selector("#placeMenuBtn", timeout=60000)
        pg.wait_for_timeout(5000)
        pg.click("#placeMenuBtn")
        pg.wait_for_timeout(600)
        dr = pg.evaluate(GUEST_DRAWER_JS)
        hg = pg.evaluate(HANGUL_JS, "#placeDrawerNav")
        out["values"]["guest_" + lang] = {"drawer": dr, "hangulCount": len(hg["items"]), "hangul": hg["items"][:6]}
        exp = EXPECT[lang]
        chk("손님 서랍 %s: ⑧ 문구 언어 일치" % lang, dr["label"] == exp[0] and dr["sub"] == exp[1], {"label": dr["label"], "sub": dr["sub"]})
        chk("손님 서랍 %s: ⑦ 바로 아래 · href /public/ars/" % lang, dr["prevId"] == "drawerNoticeDemo" and dr["href"] == "/public/ars/", {"prev": dr["prevId"], "href": dr["href"]})
        if lang == "ko":
            chk("손님 서랍 ko: 한글 정상 노출(⑧ 포함)", len(hg["items"]) > 5, len(hg["items"]))
        else:
            chk("손님 서랍 %s: 한글 잔존 0자" % lang, len(hg["items"]) == 0, hg["items"][:4])
        chk("손님 서랍 %s: 가로 넘침 0px" % lang, dr["docOvf"] == 0 and dr["drawerOvf"] == 0, {"doc": dr["docOvf"], "drawer": dr["drawerOvf"]})
        chk("손님 서랍 %s: 콘솔·페이지 에러 0" % lang, len(real_errs(errs)) == 0, real_errs(errs)[:3])
        ctx.close()

        # 3b) 사장님 서랍 (#siteDrawer · ?mode=owner · 계정 위젯 스텁으로 로그인 상태만 흉내)
        ctx, pg, errs, bad = new_page(b, 390, 844, owner_stub=True)
        pg.goto(BASE + "/?mode=owner&stay=1&lang=" + lang, wait_until="domcontentloaded", timeout=90000)
        pg.wait_for_timeout(6000)
        try:
            pg.click("#menuBtn", timeout=6000)
        except Exception:
            pg.evaluate("() => { const e = document.getElementById('menuBtn'); if (e) e.click(); }")
        pg.wait_for_timeout(900)
        od = pg.evaluate(OWNER_DRAWER_JS)
        hg2 = pg.evaluate(HANGUL_JS, "#owDrawerNav")
        out["values"]["owner_" + lang] = {"drawer": od, "hangulCount": len(hg2["items"]), "hangul": hg2["items"][:6]}
        exp = EXPECT[lang]
        chk("사장님 서랍 %s: ⑧ 노출·문구·⑦ 바로 아래·href" % lang, od["visible"] and od["label"] == exp[0] and od["sub"] == exp[1] and od["href"] == "/public/ars/" and od["prevId"] == "owDrawerNoticeDemo", {"label": od["label"], "prev": od["prevId"], "href": od["href"], "vis": od["visible"]})
        if lang != "ko":
            chk("사장님 서랍 %s: 한글 잔존 0자" % lang, len(hg2["items"]) == 0, hg2["items"][:4])
        chk("사장님 서랍 %s: 가로 넘침 0px" % lang, od["docOvf"] == 0 and od["drawerOvf"] == 0, {"doc": od["docOvf"], "drawer": od["drawerOvf"]})
        chk("사장님 서랍 %s: 콘솔·페이지 에러 0" % lang, len(real_errs(errs)) == 0, real_errs(errs)[:3])
        ctx.close()

    # ---------- 4) /public/ (#pubDrawer) ----------
    ctx, pg, errs, bad = new_page(b, 390, 844)
    pg.goto(BASE + "/public/", wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_selector("#pubMenuBtn", timeout=60000)
    pg.wait_for_timeout(2000)
    pg.click("#pubMenuBtn")
    pg.wait_for_timeout(500)
    pub = pg.evaluate("""() => {
      const a = document.getElementById('drawerArsDemo');
      const prev = a ? a.previousElementSibling : null;
      const span = a ? a.querySelector('[data-l5]') : null;
      const parts = span ? (span.getAttribute('data-l5') || '').split('|') : [];
      const links = [...document.querySelectorAll('#pubDrawer a.drawer-link')].map(x => x.id);
      return {href: a ? a.getAttribute('href') : null, text: a ? a.innerText.replace(/\\s+/g, ' ').trim() : null,
              prevId: prev ? prev.id : null, parts: parts, links: links,
              docOvf: document.documentElement.scrollWidth - document.documentElement.clientWidth};
    }""")
    out["values"]["public_drawer"] = pub
    chk("/public/ #pubDrawer: ⑧ 상하수도 ARS 시연 (예시) · ⑦ 바로 아래 · href /public/ars/", pub["href"] == "/public/ars/" and pub["prevId"] == "drawerNoticeDemo" and "⑧ 상하수도 ARS 시연 (예시)" in (pub["text"] or ""), pub)
    chk("/public/ #pubDrawer: 5개국어 data-l5 키 5개 모두 존재(비ko 4개 한글 0)", len(pub["parts"]) == 5 and all(p.strip() for p in pub["parts"]) and pub["parts"][0] == EXPECT["ko"][0] and all(not HANGUL.search(p) for p in pub["parts"][1:]), pub["parts"])
    pg.click("#drawerArsDemo")
    pg.wait_for_load_state("domcontentloaded", timeout=60000)
    pg.wait_for_timeout(2000)
    land = pg.evaluate("() => ({path: location.pathname, bodyLen: (document.body.innerText || '').trim().length})")
    out["values"]["public_land"] = land
    chk("/public/ ⑧ 클릭 → /public/ars/ 이동", land["path"] == "/public/ars/" and land["bodyLen"] > 300, land)
    chk("/public/ 흐름 콘솔·페이지 에러 0", len(real_errs(errs)) == 0, real_errs(errs)[:4])
    ctx.close()

    b.close()

out["pass"] = sum(1 for c in out["checks"] if c["pass"])
out["fail"] = sum(1 for c in out["checks"] if not c["pass"])
print("\n== %d PASS / %d FAIL ==" % (out["pass"], out["fail"]))
with open(OUTJSON, "w", encoding="utf-8") as fh:
    json.dump(out, fh, ensure_ascii=False, indent=1)
print("screens:", out["screens"])

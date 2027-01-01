#!/usr/bin/env python3
"""KAMF 2027-01-01 — 4그룹「간단 소개 틀」+ 화면 고정 라이브 눈검수/실측.

usage: python3 tools/qa_enterprise_clinic_20270101.py [live|local]
  live  → https://kamf.aidodo.kr (배포 후)
  local → http://127.0.0.1:8799 (로컬 정적 서버, API 는 라이브)

대상(4그룹):
  hanwoori   한우리세무회계사무소(서울 성동구) — 일반기업 「기업 소개」 틀
  dreamclinic 드림연합소아청소년과의원(경기 군포시) — 병의원 「병원 소개」 틀
  dadam      (주) 다담인테리어(경기 화성시) — 건축·인테리어 「시공·견적 소개」 틀
  seoulsikdang 서울식당(익산) — 소상공인 회귀 0
각각 1440x900 · 390x844 캡처 + 가로 넘침/레이아웃 고정 실측.
"""
import json, mimetypes, os, sys, threading
from urllib.parse import urlparse

os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.libs/ext/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OUT = os.path.join(ROOT, "screenshots", "enterprise-clinic-20270101")
CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
PORT = 8799
MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
os.makedirs(OUT, exist_ok=True)

# local 모드: kamf.aidodo.kr 요청을 로컬 작업트리 파일로 바꿔 끼운다(API·/data/* 는 라이브 그대로).
BASE = "https://kamf.aidodo.kr"


def install_local_route(ctx):
    def handler(route):
        try:
            u = urlparse(route.request.url)
            path = u.path
            if path.startswith("/data/") or path.startswith("/v1/"):
                route.continue_(); return
            fp = os.path.join(ROOT, "index.html" if path in ("", "/") else path.lstrip("/"))
            if os.path.isfile(fp):
                ct = mimetypes.guess_type(fp)[0] or "application/octet-stream"
                if fp.endswith(".js"): ct = "application/javascript"
                route.fulfill(status=200, body=open(fp, "rb").read(), content_type=ct)
            else:
                route.continue_()
        except Exception:
            try: route.continue_()
            except Exception: pass
    ctx.route("https://kamf.aidodo.kr/**", handler)

TARGETS = [
    ("hanwoori", "한우리세무회계사무소", "성동구"),
    ("dreamclinic", "드림연합소아청소년과의원", "군포시"),
    ("dadam", "다담인테리어", "화성시"),
    ("seoulsikdang", "서울식당", "익산"),
]


def probe(page):
    return page.evaluate(r"""() => {
      const de = document.documentElement;
      const q = (s) => document.querySelector(s);
      const dt = q('#dfDetail .df-dt');
      const box = q('#dfDetail');
      const res = q('.df-results');
      const hdr = q('.pl-hdr');
      const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return {l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), t: Math.round(r.top), h: Math.round(r.height)}; };
      const overX = [];
      if (box) document.querySelectorAll('#dfDetail *').forEach(e => { try { const r = e.getBoundingClientRect(); if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1)) overX.push(e.className || e.tagName); } catch (err) {} });
      const badge = q('#dfDetail .df-dt-badge');
      return {
        url: location.pathname + location.search + location.hash,
        vw: window.innerWidth, vh: window.innerHeight,
        docScrollW: de.scrollWidth, bodyScrollW: document.body.scrollWidth,
        detailOpen: !!q('#dirFront.df-detail-on'),
        dtKind: dt ? dt.getAttribute('data-dt-kind') : null,
        badge: badge ? badge.innerText : '',
        detailRect: rect(dt), boxRect: rect(box), resultsRect: rect(res), headerRect: rect(hdr),
        facts: [...document.querySelectorAll('#dfDetail .df-dt-facts > div')].map(d => d.innerText.replace(/\n/g,': ')),
        cardHead: (q('#dfDetail .df-dt-prof-h') || {}).innerText || '',
        cardRows: [...document.querySelectorAll('#dfDetail .df-dt-trow')].map(d => d.innerText.replace(/\n/g,': ')),
        cardLead: (q('#dfDetail .df-dt-prof-lead') || {}).innerText || '',
        cta: (q('#dfDetail .df-dt-ownerline') || {}).innerText || '',
        ctaHref: (q('#dfDetail .df-dt-ownerline') || {}).getAttribute ? (q('#dfDetail .df-dt-ownerline') || {}).getAttribute('href') || '' : '',
        ctaSub: (q('#dfDetail .df-dt-entcta .df-dt-kamf-sub') || q('#dfDetail .df-dt-kamf-sub') || {}).innerText || '',
        smbSoon: (q('#dfDetail .df-dt-kamf-soon') || {}).innerText || '',
        text: dt ? dt.innerText.slice(0, 1800) : (document.body.innerText || '').slice(0, 600),
        overX: overX.slice(0, 8),
        period: (q('#dfDetail .df-dt-about-h') || {}).innerText || ''
      };
    }""")


def run():
    results = {}
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path=CHROME, headless=True, args=["--no-sandbox", "--disable-dev-shm-usage"])
        for vw, vh, vtag in [(1440, 900, "1440"), (390, 844, "390")]:
            ctx = br.new_context(viewport={"width": vw, "height": vh}, locale="ko-KR", timezone_id="Asia/Seoul",
                                 service_workers="block", bypass_csp=True,
                                 geolocation={"latitude": 37.5635, "longitude": 127.0365}, permissions=["geolocation"])
            if MODE == "local":
                install_local_route(ctx)
            for tag, name, hint in TARGETS:
                page = ctx.new_page()
                errs = []
                page.on("console", lambda m: errs.append(m.text[:160]) if m.type == "error" else None)
                page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)[:160]))
                page.goto(BASE + "/?region=11140&lang=ko", wait_until="domcontentloaded", timeout=90000)
                try:
                    page.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=60000)
                except Exception:
                    pass
                page.wait_for_timeout(2500)
                inp = page.locator("#dirSearch:visible").first
                inp.wait_for(state="visible", timeout=30000)
                inp.fill(name)
                try:
                    page.wait_for_function("""(nm)=>{const n=nm.replace(/\\s+/g,'');return [...document.querySelectorAll('#ikGpGrid .ik-gp-card, #ikGrid .ik-card')].some(c=>c.innerText.replace(/\\s+/g,'').includes(n));}""", arg=name, timeout=25000)
                except Exception:
                    pass
                page.wait_for_timeout(1200)
                clicked = False
                # 결과 카드: 통합 검색(ikGpGrid) 우선, 없으면 지역 목록(ikGrid)
                for sel in ["#ikGpGrid .ik-gp-card", "#ikGrid .ik-card", "#dirGrid .df-card"]:
                    cards = page.locator(sel)
                    n = cards.count()
                    for i in range(n):
                        try:
                            t = cards.nth(i).inner_text()
                        except Exception:
                            continue
                        if name.replace(" ", "") in t.replace(" ", "") and hint in t:
                            btn = cards.nth(i).locator("[data-gp-detail], .ik-card-more, button").first
                            try:
                                btn.click(timeout=5000)
                            except Exception:
                                cards.nth(i).click()
                            clicked = True
                            break
                    if clicked:
                        break
                page.wait_for_timeout(500)
                first = page.evaluate("""()=>{const r=(s)=>{const e=document.querySelector(s); if(!e) return null; const b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)];}; return {dt:r('#dfDetail .df-dt'), hdr:r('.pl-hdr'), res:r('.df-results'), sw:document.documentElement.scrollWidth};}""")
                page.wait_for_timeout(2500)
                info = probe(page)
                last = page.evaluate("""()=>{const r=(s)=>{const e=document.querySelector(s); if(!e) return null; const b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)];}; return {dt:r('#dfDetail .df-dt'), hdr:r('.pl-hdr'), res:r('.df-results'), sw:document.documentElement.scrollWidth};}""")
                info["stability"] = {"t0": first, "t3": last,
                    "dtLeftDelta": (first["dt"] and last["dt"]) and (last["dt"][0] - first["dt"][0]) or 0,
                    "dtWidthDelta": (first["dt"] and last["dt"]) and (last["dt"][2] - first["dt"][2]) or 0,
                    "hdrLeftDelta": (first["hdr"] and last["hdr"]) and (last["hdr"][0] - first["hdr"][0]) or 0,
                    "swDelta": last["sw"] - first["sw"]}
                info["clicked"] = clicked
                info["consoleErrors"] = errs[:8]
                shot = os.path.join(OUT, f"{tag}-{vtag}-{MODE}.png")
                page.screenshot(path=shot, full_page=False)
                # 상세 전체 높이도 한 장 더 (스크롤 캡처)
                try:
                    if page.locator("#dfDetail .df-dt").count():
                        page.locator("#dfDetail .df-dt").screenshot(path=os.path.join(OUT, f"{tag}-{vtag}-{MODE}-detail.png"))
                except Exception:
                    pass
                info["shot"] = shot
                results[f"{tag}-{vtag}"] = info
                page.close()
            # 소상공인(smb) 상세 시트 회귀 — 지역 목록 첫 카드(서울 중구)를 앱 상세 시트로 연다
            try:
                page = ctx.new_page()
                errs = []
                page.on("console", lambda m: errs.append(m.text[:160]) if m.type == "error" else None)
                page.goto(BASE + "/?region=11140&lang=ko", wait_until="domcontentloaded", timeout=90000)
                try:
                    page.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=60000)
                except Exception:
                    pass
                page.wait_for_timeout(2500)
                ikid = page.evaluate("()=>{const c=document.querySelector('#ikGrid .ik-card[data-ikid]');return c?c.getAttribute('data-ikid'):'';}")
                if ikid:
                    page.evaluate("(id)=>window.KAMF_STORE_DETAIL_BY_ID(id)", ikid)
                    page.wait_for_timeout(3000)
                info = probe(page)
                info["clicked"] = bool(ikid)
                info["consoleErrors"] = errs[:8]
                shot = os.path.join(OUT, f"smbsheet-{vtag}-{MODE}.png")
                page.screenshot(path=shot, full_page=False)
                info["shot"] = shot
                results[f"smbsheet-{vtag}"] = info
                page.close()
            except Exception as e:
                results[f"smbsheet-{vtag}"] = {"error": str(e)[:200]}
            ctx.close()
        br.close()
    with open(os.path.join(OUT, f"qa-{MODE}.json"), "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=1)
    for k, v in results.items():
        print("==", k, "clicked", v["clicked"], "kind", v["dtKind"], "badge", repr(v["badge"]), "scrollW", v["docScrollW"], "/", v["vw"])
        print("   facts:", v["facts"])
        print("   card:", v["cardHead"], "|", v["cardRows"])
        print("   cta:", repr(v["cta"]), "sub:", repr(v["ctaSub"][:50]))
        print("   overX:", v["overX"][:3], "errs:", v["consoleErrors"][:2])

if __name__ == "__main__":
    run()

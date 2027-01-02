#!/usr/bin/env python3
"""KAMF sw v310 — /public/ars-guide/ (ARS 전화 버튼 + 순서 번역) · /public/ars-directory/ 상단 링크 실측.

검증 (라이브 기본 https://kamf.aidodo.kr, 로컬 인자 가능):
1) 5개 언어(ko·en·vi·ja·zh) × 390×844 / 360×780 / 1440×900:
   가로 넘침 0px · 콘솔/페이지 에러 0 · 카드 8개 · tel: href 8개 정확 · 카드마다 큰 전화 버튼 ≥ 54px
2) 비한국어 4개 언어: 본문(#main) 한글 잔존 0자 · 버튼 라벨 번역
3) 1번 카드(행정안전부 지방세입 ARS 142-211) 보강 내용: 6단계 · 07:00~23:30 · 365일 · 110 · wetax.go.kr · 취소 불가 · 법인 불가
4) 버튼 동작: 시작 → 1단계 on, 다음 단계 → 2단계 on, 자동 진행(8초) → 3단계 on, 처음부터 → 해제
5) /public/ars-directory/ 상단 guide-link: 기존 dial 버튼 258개 유지 · 링크 클릭 → /public/ars-guide/?lang=xx 이동
6) sw.js VERSION == kamf-v310-20270102arsguide
7) 캡처 3장: downloads/kamf-v310-ars-guide-ko-390.png · kamf-v310-ars-guide-vi-390.png · kamf-v310-ars-directory-top-390.png
"""
import json, os, re, sys, urllib.request
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.libs/ext/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
DL = "/workspace/downloads"
CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
BASE = (sys.argv[1] if len(sys.argv) > 1 else "https://kamf.aidodo.kr").rstrip("/")
OUTJSON = os.path.join(ROOT, "tools", "qa_kamf_v310_ars_guide_result.json")
SHOT_KO = os.path.join(DL, "kamf-v310-ars-guide-ko-390.png")
SHOT_VI = os.path.join(DL, "kamf-v310-ars-guide-vi-390.png")
SHOT_DIR = os.path.join(DL, "kamf-v310-ars-directory-top-390.png")
SW_EXPECT = "kamf-v310-20270102arsguide"
URL = BASE + "/public/ars-guide/"
DIRURL = BASE + "/public/ars-directory/"
LANGS = ["ko", "en", "vi", "ja", "zh"]
TEL_EXPECT = ["tel:142211", "tel:03180416900", "tel:15993900", "tel:126",
              "tel:15771000", "tel:123", "tel:182", "tel:15885788"]
CARD_IDS = ["card-tax", "card-water-ansan", "card-water-seoul", "card-nts",
            "card-nhis", "card-kepco", "card-police", "card-gas"]

results = []
def chk(name, ok, detail=""):
    results.append({"name": name, "pass": bool(ok), "detail": str(detail)[:500]})
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)[:240]) if detail else ""))

HANGUL_JS = """() => {
  const H=/[\\uac00-\\ud7a3\\u1100-\\u11ff\\u3130-\\u318f]/;
  const root=document.getElementById('main');
  const tnodes=[]; const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n;
  while((n=w.nextNode())){ const t=(n.textContent||'').trim(); if(t && H.test(t)) tnodes.push(t.slice(0,60)); }
  const attrs=[];
  root.querySelectorAll('[aria-label],[title],[alt]').forEach(e=>{
    ['aria-label','title','alt'].forEach(a=>{ const v=e.getAttribute(a); if(v && H.test(v)) attrs.push(a+':'+v.slice(0,50)); });
  });
  return {text: tnodes.slice(0,10), textCount: tnodes.length, attrs: attrs.slice(0,5), attrsCount: attrs.length};
}"""

ANALYZE_JS = """() => {
  const q=(s)=>document.querySelector(s);
  const cards=[...document.querySelectorAll('#list .card')];
  const calls=cards.map(c=>{ const a=c.querySelector('a.call'); return a?{href:a.getAttribute('href'), text:(a.textContent||'').trim(), h:Math.round(a.getBoundingClientRect().height)}:null; });
  const steps=cards.map(c=>c.querySelectorAll('.step').length);
  const btns=cards.map(c=>['start','next','reset'].map(a=>{ const b=c.querySelector('.btn[data-act="'+a+'"]'); return b?Math.round(b.getBoundingClientRect().height):0; }));
  const text=(e)=>e?e.textContent.trim():'';
  const card1=q('#card-tax');
  return {
    docLang: document.documentElement.lang,
    title: document.title,
    ovf: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
    bodyOvf: Math.max(0, document.body.scrollWidth - document.body.clientWidth),
    nCards: cards.length,
    ids: cards.map(c=>c.id),
    calls, steps, btns,
    h1: text(q('h1.h1')),
    kicker: text(q('.kicker')),
    lead: text(q('.lead')),
    bound: text(q('#notice div:nth-child(1) span:last-child')),
    timing: text(q('#notice div:nth-child(2) span:last-child')),
    timingTag: text(q('#card-tax .gh-s')),
    callLabel: text(q('#card-tax a.call')),
    startLabel: text(q('#card-tax .btn-start')),
    nextLabel: text(q('#card-tax .btn-next')),
    resetLabel: text(q('#card-tax .btn-reset')),
    dirLink: q('#dirLink')?q('#dirLink').getAttribute('href'):'',
    dirText: text(q('#dirLink')),
    arsLink: q('#arsLink')?q('#arsLink').getAttribute('href'):'',
    arsText: text(q('#arsLink')),
    card1: card1 ? {
      title: text(card1.querySelector('.c-title')),
      sub: text(card1.querySelector('.c-sub')),
      steps: [...card1.querySelectorAll('.step .st')].map(e=>e.textContent.trim()),
      notes: [...card1.querySelectorAll('.notes li')].map(e=>e.textContent.trim()),
      links: [...card1.querySelectorAll('.links a')].map(a=>a.getAttribute('href')),
      tel2: card1.querySelector('a.call2') ? card1.querySelector('a.call2').getAttribute('href') : '',
    } : null,
    card2title: text(q('#card-water-ansan .c-title')),
    card2steps: [...document.querySelectorAll('#card-water-ansan .step .st')].map(e=>e.textContent.trim()),
    card8steps: [...document.querySelectorAll('#card-gas .step .st')].map(e=>e.textContent.trim()),
    allText: document.getElementById('main').innerText,
  };
}"""

CARD1_TOKENS = {
    "ko": ["행정안전부", "지방세입", "142-211", "07:00", "23:30", "365", "보이는 ARS", "음성 ARS", "주민등록번호", "전자납부번호", "취소", "법인", "110", "wetax.go.kr", "suwon.go.kr", "110.go.kr"],
    "en": ["Ministry of the Interior", "142-211", "07:00", "23:30", "365", "Visual ARS", "Voice ARS", "resident registration number", "e-payment number", "cancelled", "Corporate", "110", "wetax.go.kr", "suwon.go.kr", "110.go.kr"],
    "vi": ["Bộ Hành chính", "142-211", "07:00", "23:30", "365", "Visual ARS", "Voice ARS", "số đăng ký cư dân", "mã nộp thuế điện tử", "hủy bỏ", "doanh nghiệp", "110", "wetax.go.kr", "suwon.go.kr", "110.go.kr"],
    "ja": ["行政安全部", "142-211", "07:00", "23:30", "365", "見えるARS", "音声ARS", "住民登録番号", "電子納付番号", "取り消せ", "法人", "110", "wetax.go.kr", "suwon.go.kr", "110.go.kr"],
    "zh": ["行政安全部", "142-211", "07:00", "23:30", "365", "可视 ARS", "语音 ARS", "居民登录号", "电子缴纳编号", "取消", "法人", "110", "wetax.go.kr", "suwon.go.kr", "110.go.kr"],
}

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    summary = {}
    for (w, h) in [(390, 844), (360, 780), (1440, 900)]:
        for lang in LANGS:
            pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=2 if w == 390 else 1)
            errs, perr = [], []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            pg.on("pageerror", lambda e: perr.append(str(e)))
            pg.goto(URL + "?lang=" + lang, wait_until="load")
            pg.wait_for_timeout(450)
            a = pg.evaluate(ANALYZE_JS)
            tag = "%dx%d-%s" % (w, h, lang)
            chk("[%s] 가로 넘침 0px" % tag, a["ovf"] == 0 and a["bodyOvf"] == 0, "doc=%s body=%s" % (a["ovf"], a["bodyOvf"]))
            chk("[%s] 콘솔·페이지 에러 0" % tag, len(errs) == 0 and len(perr) == 0, "%s %s" % (errs[:2], perr[:2]))
            chk("[%s] 카드 8개 · id 순서" % tag, a["nCards"] == 8 and a["ids"] == CARD_IDS, a["ids"])
            hrefs = [c["href"] for c in a["calls"] if c]
            chk("[%s] 8개 카드 tel: href 정확" % tag, hrefs == TEL_EXPECT, hrefs)
            chk("[%s] 전화 버튼 높이 ≥54px · 텍스트 있음" % tag,
                all(c and c["h"] >= 54 and c["text"] for c in a["calls"]), [c["h"] if c else None for c in a["calls"]])
            minbtn = min(min(r) for r in a["btns"])
            chk("[%s] 시작/다음/처음 버튼 높이 ≥44px" % tag, minbtn >= 44, minbtn)
            chk("[%s] 카드별 단계 수 ko와 동일 · 1번 카드 6단계" % tag,
                a["steps"] == [6, 5, 6, 5, 4, 4, 4, 4] and a["card1"]["steps"] and len(a["card1"]["steps"]) == 6, a["steps"])
            chk("[%s] dir/ars ?lang 링크" % tag,
                a["dirLink"] == "/public/ars-directory/?lang=" + lang and a["arsLink"] == "/public/ars/?lang=" + lang,
                a["dirLink"] + " | " + a["arsLink"])
            chk("[%s] 1번 카드 142-211 · 110 · wetax 링크" % tag,
                bool(a["card1"]) and a["card1"]["links"] and any("wetax.go.kr" in x for x in a["card1"]["links"])
                and any("110.go.kr" in x for x in a["card1"]["links"]) and a["card1"]["tel2"] == "tel:110",
                a["card1"]["links"] if a["card1"] else None)
            tok = CARD1_TOKENS[lang]
            missing = [t for t in tok if t not in a["allText"]]
            chk("[%s] 1번 카드(행안부 지방세입 ARS) 보강 문구 %d종" % (tag, len(tok)), len(missing) == 0, "missing=%s" % missing)
            if lang == "ko":
                chk("[%s] docLang=ko · 명분 h1" % tag, a["docLang"] == "ko" and "몰라서" in a["h1"] and "안 내는 게" in a["h1"], a["h1"])
            else:
                hg = pg.evaluate(HANGUL_JS)
                chk("[%s] 본문(#main) 한글 잔존 0자" % tag, hg["textCount"] == 0 and hg["attrsCount"] == 0, hg)
                exp_lang = "zh-Hans" if lang == "zh" else lang
                chk("[%s] docLang=%s" % (tag, exp_lang), a["docLang"] == exp_lang, a["docLang"])
                chk("[%s] 버튼 라벨 번역(한글 아님)" % tag,
                    not re.search(r"[\uac00-\ud7a3]", a["callLabel"] + a["startLabel"] + a["nextLabel"] + a["resetLabel"] + a["timingTag"]),
                    [a["callLabel"], a["startLabel"], a["nextLabel"], a["resetLabel"]])
            if w == 390 and lang == "ko":
                summary["ko390"] = {k: a[k] for k in ("docLang", "h1", "kicker", "lead", "bound", "timing", "timingTag",
                                                       "callLabel", "startLabel", "nextLabel", "resetLabel", "dirLink", "dirText", "arsLink", "arsText", "steps")}
                summary["card1_ko"] = a["card1"]
                summary["card2_ko"] = {"title": a["card2title"], "steps": a["card2steps"]}
                summary["card8_ko_steps"] = a["card8steps"]
            if w == 390 and lang != "ko":
                summary[lang] = {"title": a["title"], "h1": a["h1"], "lead": a["lead"], "bound": a["bound"],
                                 "card1title": a["card1"]["title"], "card1steps": a["card1"]["steps"],
                                 "dirText": a["dirText"], "arsText": a["arsText"]}
            pg.close()

    # ── 버튼 동작(ko 390): 시작 → 다음 단계 → 자동 진행(8초) → 처음부터 ────────────
    pg = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    errs, perr = [], []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: perr.append(str(e)))
    pg.goto(URL + "?lang=ko", wait_until="load"); pg.wait_for_timeout(450)
    ST = """() => {
      const c=document.getElementById('card-tax');
      const on=[...c.querySelectorAll('.step')].map((s,i)=>s.classList.contains('on')?i:-1).filter(i=>i>=0);
      const done=[...c.querySelectorAll('.step')].map((s,i)=>s.classList.contains('done')?i:-1).filter(i=>i>=0);
      const nxt=c.querySelector('.btn-next').disabled;
      return {on, done, nxt, status:c.querySelector('.status').textContent.trim(), cur:(c.querySelector('.step.on')||{}).getAttribute?c.querySelector('.step.on').getAttribute('aria-current'):null};
    }"""
    s0 = pg.evaluate(ST)
    chk("버튼: 초기 상태 시작 전(켜진 단계 없음)", s0["on"] == [] and s0["status"] != "" and s0["nxt"] is False, s0)
    pg.click("#card-tax .btn-start"); pg.wait_for_timeout(120)
    s1 = pg.evaluate(ST)
    chk("버튼: [순서 안내 시작] → 1단계 켜짐 + 상태 문구", s1["on"] == [0] and "1" in s1["status"], s1)
    pg.click("#card-tax .btn-next"); pg.wait_for_timeout(120)
    s2 = pg.evaluate(ST)
    chk("버튼: [다음 단계] → 2단계 켜짐 · 1단계 완료 표시", s2["on"] == [1] and s2["done"] == [0], s2)
    pg.wait_for_timeout(3300)
    pg.click("#card-tax .btn-next"); pg.wait_for_timeout(120)
    s3 = pg.evaluate(ST)
    chk("버튼: [다음 단계] → 3단계 켜짐", s3["on"] == [2], s3)
    pg.wait_for_timeout(8200)
    s4 = pg.evaluate(ST)
    chk("자동 진행: 약 8초 뒤 다음 단계(4단계)로 넘어감", s4["on"] == [3], s4)
    pg.click("#card-tax .btn-reset"); pg.wait_for_timeout(120)
    s5 = pg.evaluate(ST)
    chk("버튼: [처음부터] → 단계 해제", s5["on"] == [] and s5["done"] == [], s5)
    # 다음 카드(상하수도 안산) 시작 → 이전 카드 타이머 정리 · 안산 카드 1단계
    pg.click("#card-water-ansan .btn-start"); pg.wait_for_timeout(120)
    s6 = pg.evaluate("() => ({tax:[...document.querySelectorAll('#card-tax .step.on')].length, ansan:[...document.querySelectorAll('#card-water-ansan .step.on')].length})")
    chk("버튼: 다른 카드 시작 시 한 카드만 진행", s6["tax"] == 0 and s6["ansan"] == 1, s6)
    pg.click("#card-water-ansan .btn-reset"); pg.wait_for_timeout(100)
    chk("버튼 동작 중 콘솔·페이지 에러 0", len(errs) == 0 and len(perr) == 0, (errs[:2], perr[:2]))

    # 언어 버튼 클릭 전환 (ko → ja → en → vi → zh → ko) · 링크 lang 갱신
    sw = []
    for l in ["ja", "en", "vi", "zh", "ko"]:
        pg.click('.lang-btn[data-lang="%s"]' % l); pg.wait_for_timeout(200)
        st = pg.evaluate("() => ({lang: document.documentElement.lang, dir: document.getElementById('dirLink').getAttribute('href'), ars: document.getElementById('arsLink').getAttribute('href'), cards: document.querySelectorAll('#list .card').length})")
        sw.append((l, st))
    ok_sw = all(s[1]["dir"] == "/public/ars-directory/?lang=" + s[0] and s[1]["ars"] == "/public/ars/?lang=" + s[0] and s[1]["cards"] == 8 for s in sw)
    chk("언어 버튼 클릭 전환 + ?lang 링크 갱신", ok_sw, sw)
    pg.close()

    # ── 캡처: ars-guide ko 390 (top) · vi 390 (top) ─────────────────────────────
    pg = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    pg.goto(URL + "?lang=ko", wait_until="load"); pg.wait_for_timeout(500)
    pg.screenshot(path=SHOT_KO)
    chk("캡처 저장 ars-guide-ko-390", os.path.exists(SHOT_KO) and os.path.getsize(SHOT_KO) > 15000, os.path.getsize(SHOT_KO) if os.path.exists(SHOT_KO) else 0)
    pg.close()
    pg = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    pg.goto(URL + "?lang=vi", wait_until="load"); pg.wait_for_timeout(500)
    pg.screenshot(path=SHOT_VI)
    chk("캡처 저장 ars-guide-vi-390", os.path.exists(SHOT_VI) and os.path.getsize(SHOT_VI) > 15000, os.path.getsize(SHOT_VI) if os.path.exists(SHOT_VI) else 0)
    pg.close()

    # ── /public/ars-directory/ 상단 링크 + 기존 dial 버튼 258개 유지 ───────────────
    DIR_JS = """() => {
      const q=(s)=>document.querySelector(s);
      const btns=[...document.querySelectorAll('a.dial-btn')];
      const g=q('#arsGuideLink');
      return {
        dials: btns.length,
        missingDial: [...document.querySelectorAll('.bigcard .num, .card .dialrow, .rowcard')].filter(c=>c.querySelector('a[href^="tel:"]') && !c.querySelector('a.dial-btn')).length,
        guide: g ? {href:g.getAttribute('href'), text:g.textContent.trim(), h:Math.round(g.getBoundingClientRect().height), top:Math.round(g.getBoundingClientRect().top + window.scrollY)} : null,
        ovf: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
        flow5: document.querySelectorAll('#arsFlow5 li').length,
        guideBeforeJump: g && q('.jump') ? (g.compareDocumentPosition(q('.jump')) & Node.DOCUMENT_POSITION_FOLLOWING) > 0 : false,
      };
    }"""
    pg = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    errs, perr = [], []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: perr.append(str(e)))
    pg.goto(DIRURL + "?lang=ko", wait_until="load"); pg.wait_for_timeout(500)
    da = pg.evaluate(DIR_JS)
    chk("번호표: 기존 dial 버튼 258개 유지", da["dials"] == 258, da["dials"])
    chk("번호표: 상단 guide-link 존재 · /public/ars-guide/?lang=ko · 높이 ≥44px",
        bool(da["guide"]) and da["guide"]["href"] == "/public/ars-guide/?lang=ko" and da["guide"]["h"] >= 44 and "📞" in da["guide"]["text"] and "순서 번역" in da["guide"]["text"], da["guide"])
    chk("번호표: guide-link가 상단(본문 바로가기 위) · 가로 넘침 0", da["guideBeforeJump"] and da["ovf"] == 0, (da["guideBeforeJump"], da["ovf"]))
    chk("번호표: 5단계 흐름 유지 · 콘솔 에러 0", da["flow5"] == 5 and len(errs) == 0 and len(perr) == 0, (da["flow5"], errs[:2], perr[:2]))
    # 상단 guide-link 가 화면에 보이도록 스크롤해서 캡처(스티키 헤더 아래)
    pg.evaluate("() => { const h=document.querySelector('.head').getBoundingClientRect().height; const r=document.getElementById('arsGuideLink').getBoundingClientRect(); window.scrollTo(0, r.top + window.scrollY - h - 260); }")
    pg.wait_for_timeout(250)
    pg.screenshot(path=SHOT_DIR)
    chk("캡처 저장 ars-directory-top-390", os.path.exists(SHOT_DIR) and os.path.getsize(SHOT_DIR) > 15000, os.path.getsize(SHOT_DIR) if os.path.exists(SHOT_DIR) else 0)
    pg.evaluate("() => window.scrollTo(0,0)")
    pg.wait_for_timeout(150)
    # 링크 클릭 → ars-guide 이동
    pg.click("#arsGuideLink"); pg.wait_for_timeout(700)
    u = pg.url
    chk("번호표 → guide-link 클릭 시 /public/ars-guide/?lang=ko 이동", "/public/ars-guide/" in u and "lang=ko" in u, u)
    chk("이동 후 ars-guide 카드 8개 렌더", pg.evaluate("document.querySelectorAll('#list .card').length") == 8, u)
    # 언어 전환 후 링크 lang 확인
    pg.goto(DIRURL + "?lang=vi", wait_until="load"); pg.wait_for_timeout(450)
    hv = pg.evaluate("document.getElementById('arsGuideLink').getAttribute('href')")
    chk("번호표 ?lang=vi → guide-link href ?lang=vi", hv == "/public/ars-guide/?lang=vi", hv)
    pg.click('.lang-btn[data-lang="en"]'); pg.wait_for_timeout(200)
    he = pg.evaluate("document.getElementById('arsGuideLink').getAttribute('href')")
    txt = pg.evaluate("document.getElementById('arsGuideLink').textContent.trim()")
    chk("번호표 언어 버튼 en → guide-link href ?lang=en · 영문 라벨", he == "/public/ars-guide/?lang=en" and not re.search(r"[\uac00-\ud7a3]", txt), (he, txt))
    pg.close()

    # ── JSON-LD(schema.org) · hreflang · canonical — 4개 공공 ARS 페이지 ────────────
    LD_JS = """() => {
      const lds=[...document.querySelectorAll('script[type="application/ld+json"]')];
      const graphs=[];
      let svc=null, faq=[];
      lds.forEach(s=>{ try{ const d=JSON.parse(s.textContent); const g=d['@graph']||[d]; graphs.push(g.map(x=>x['@type'])); g.forEach(x=>{ if(x['@type']==='GovernmentService') svc=x; if(x['@type']==='FAQPage') faq=(x.mainEntity||[]).map(q=>q.name+' | '+((q.acceptedAnswer||{}).text||'')); }); }catch(e){ graphs.push('PARSE_ERROR:'+e.message); } });
      const cps=svc?(svc.contactPoint||[]).map(c=>({tel:c.telephone||null, langs:c.availableLanguage, hours:c.hoursAvailable?(c.hoursAvailable.opens+'-'+c.hoursAvailable.closes):null, name:c.name})):[];
      return {
        n:lds.length, graphs, faq, cps,
        svcLangs: svc?svc.availableLanguage:null,
        svcName: svc?svc.name:null,
        svcDesc: svc?svc.description:'',
        pay: svc&&svc.potentialAction?{type:svc.potentialAction['@type'], target:svc.potentialAction.target}:null,
        hreflang:[...document.querySelectorAll('link[rel="alternate"][hreflang]')].map(l=>l.getAttribute('hreflang')+'='+l.getAttribute('href')),
        canonical:(()=>{const c=document.querySelector('link[rel="canonical"]'); return c?c.getAttribute('href'):'';})(),
        raw:lds.map(s=>s.textContent).join(' ')
      };
    }"""
    PAGECHK = [
        ("ars-guide", URL, ["142-211", "031-8041-6900", "1599-3900", "126", "1577-1000", "123", "182", "1588-5788", "110", "+82-1588-0560", "033-811-2000"]),
        ("ars-directory", DIRURL, ["142-211", "1599-3900", "126", "1577-1000", "033-811-2000", "1355", "1588-0075", "123", "182", "1301", "1688-2488"]),
        ("ars", BASE + "/public/ars/", ["1599-3900", "142-211"]),
        ("notice", BASE + "/public/notice/", ["142-211", "1599-3900"]),
    ]
    ld_summary = {}
    for name, purl, reqtels in PAGECHK:
        pg = b.new_page(viewport={"width": 390, "height": 844})
        lerr = []
        pg.on("pageerror", lambda e: lerr.append(str(e)))
        pg.goto(purl, wait_until="load"); pg.wait_for_timeout(400)
        l = pg.evaluate(LD_JS)
        types = l["graphs"][0] if l["graphs"] else []
        chk("[JSON-LD %s] 파싱 통과 · WebPage·GovernmentService·FAQPage" % name,
            l["n"] >= 1 and "PARSE_ERROR" not in str(l["graphs"]) and all(t in types for t in ["WebPage", "GovernmentService", "FAQPage"]), l["graphs"])
        chk("[JSON-LD %s] availableLanguage 5개국어" % name, l["svcLangs"] == ["ko", "en", "vi", "ja", "zh"], l["svcLangs"])
        tels = [c["tel"] for c in l["cps"] if c["tel"]]
        missing = [t for t in reqtels if t not in tels]
        chk("[JSON-LD %s] ContactPoint telephone 필수 %d종" % (name, len(reqtels)), len(missing) == 0, "missing=%s have=%s" % (missing, tels))
        chk("[JSON-LD %s] ContactPoint 전화번호 형식 · hoursAvailable 포함" % name,
            all(re.fullmatch(r"[0-9+\-]+", t) for t in tels) and any(c["hours"] for c in l["cps"]),
            [c["hours"] for c in l["cps"]][:20])
        chk("[JSON-LD %s] potentialAction PayAction → 공식 위택스(비수탁)" % name,
            bool(l["pay"]) and l["pay"]["type"] == "PayAction" and l["pay"]["target"] == "https://www.wetax.go.kr", l["pay"])
        chk("[JSON-LD %s] FAQPage 2~3문항" % name, 2 <= len(l["faq"]) <= 3, l["faq"])
        chk("[hreflang %s] ko/en/vi/ja/zh/x-default 5개 + x-default" % name,
            all(any(h.startswith(x + "=") for h in l["hreflang"]) for x in ["ko", "en", "vi", "ja", "zh", "x-default"]),
            l["hreflang"])
        chk("[canonical %s] 자기 URL" % name, l["canonical"] == purl, l["canonical"])
        chk("[JSON-LD %s] 개인 이메일·내부 정보 0 · 페이지 에러 0" % name,
            "bitcard1" not in l["raw"].lower() and "@gmail.com" not in l["raw"].lower() and len(lerr) == 0, lerr[:2])
        if name == "ars-guide":
            faq_all = " ".join(l["faq"])
            chk("[JSON-LD ars-guide] FAQ가 확인된 내용(142-211 07:00~23:30/365일 · 6번 외국어 · 비수탁)만",
                "07:00" in faq_all and "23:30" in faq_all and "365" in faq_all and "6번" in faq_all and "비수탁" in faq_all, faq_all[:200])
            gas = [c for c in l["cps"] if c["tel"] == "1588-5788"]
            chk("[JSON-LD ars-guide] 도시가스 CP hoursAvailable 생략(미확인 정직)", len(gas) == 1 and gas[0]["hours"] is None, gas)
            chk("[JSON-LD ars-guide] FAQ에 미확인 메뉴 확정 없음(2-6-1 법인세는 사실·2-5 법인세 아님)", "2-6-1" not in faq_all and "법인세" not in faq_all)
        ld_summary[name] = {"types": types, "svcName": l["svcName"], "cps": len(l["cps"]), "tels": tels, "faq": l["faq"], "pay": l["pay"], "hreflang": l["hreflang"]}
        pg.close()

    # ── sitemap.xml · llms.txt · llms-full.txt 최신화 ──────────────────────────
    try:
        import xml.etree.ElementTree as ET
        sm = urllib.request.urlopen(BASE + "/sitemap.xml", timeout=30).read().decode("utf-8", "replace")
        ET.fromstring(sm)
        chk("sitemap.xml 파싱 통과 · /public/ars-guide/ 등재", "<loc>https://kamf.aidodo.kr/public/ars-guide/</loc>" in sm, "")
    except Exception as e:
        chk("sitemap.xml 파싱 통과 · /public/ars-guide/ 등재", False, repr(e))
    for fn in ["llms.txt", "llms-full.txt"]:
        try:
            tx = urllib.request.urlopen(BASE + "/" + fn, timeout=30).read().decode("utf-8", "replace")
            ok = ("https://kamf.aidodo.kr/public/ars-guide/" in tx and "guide_url" in tx and "kamf_lookup_public_ars" in tx
                  and "tools/call" in tx and "비수탁" in tx and "142-211" in tx and "031-8041-6900" in tx and "bitcard1" not in tx.lower())
            chk("%s — ars-guide URL · MCP 호출방법 · guide_url · 비수탁 안내" % fn, ok, len(tx))
        except Exception as e:
            chk("%s — ars-guide URL · MCP 호출방법 · guide_url · 비수탁 안내" % fn, False, repr(e))

    # ── 라이브 MCP kamf_lookup_public_ars — guide_url 필드 실호출 ────────────────────
    try:
        def rpc(method, params=None, id=1):
            body = json.dumps({"jsonrpc": "2.0", "id": id, "method": method, "params": params or {}}).encode()
            req = urllib.request.Request("https://api.aidodo.kr/mcp/public", data=body,
                                         headers={"content-type": "application/json", "accept": "application/json", "User-Agent": "aidodo-mcp-verify/1.0"})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.loads(r.read().decode())
        mcp_ok = []
        for lang in LANGS:
            rr = rpc("tools/call", {"name": "kamf_lookup_public_ars", "arguments": {"lang": lang, "query": "지방세"}})
            sc = rr["result"]["structuredContent"]; txt = rr["result"]["content"][0]["text"]
            exp = "https://kamf.aidodo.kr/public/ars-guide/?lang=%s" % lang
            mcp_ok.append(sc.get("guide_url") == exp and exp in txt and "bitcard1" not in txt.lower())
        chk("/mcp/public kamf_lookup_public_ars guide_url 5개국어 실호출", all(mcp_ok), mcp_ok)
    except Exception as e:
        chk("/mcp/public kamf_lookup_public_ars guide_url 5개국어 실호출", False, repr(e))
    b.close()

# sw.js VERSION
try:
    sw = urllib.request.urlopen(BASE + "/sw.js", timeout=30).read().decode("utf-8", "replace")
    m = re.search(r"const VERSION = '([^']+)'", sw)
    chk("sw.js VERSION == " + SW_EXPECT, bool(m) and m.group(1) == SW_EXPECT, m.group(1) if m else "not found")
except Exception as e:
    chk("sw.js VERSION == " + SW_EXPECT, False, repr(e))

# privacy sweep (live page html)
try:
    pg_html = urllib.request.urlopen(URL, timeout=30).read().decode("utf-8", "replace")
    chk("bitcard1/개인 이메일 노출 0", "bitcard1" not in pg_html.lower() and "@gmail.com" not in pg_html.lower(), "")
except Exception as e:
    chk("bitcard1/개인 이메일 노출 0", False, repr(e))

passed = sum(1 for r in results if r["pass"])
total = len(results)
out = {"base": BASE, "pass": passed, "fail": total - passed, "total": total,
       "sw_version": SW_EXPECT, "summary": summary, "jsonld": ld_summary, "results": results,
       "screenshots": [SHOT_KO, SHOT_VI, SHOT_DIR]}
open(OUTJSON, "w", encoding="utf-8").write(json.dumps(out, ensure_ascii=False, indent=1))
print("\nRESULT %d/%d PASS · %s" % (passed, total, OUTJSON))

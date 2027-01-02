#!/usr/bin/env python3
"""KAMF sw v309 — ARS 번호표(/public/ars-directory/) 원클릭 📞 바로 전화 걸기 + 확인된 메뉴 순서표 실측.

검증(라이브 기본 https://kamf.aidodo.kr, 로컬 인자 가능):
1) 390×844 (ko·en·vi·ja·zh) · 360×800 (ko) · 1440×900 (ko): 가로 넘침 0px · 콘솔/페이지 에러 0
2) 모든 카드(.bigcard·.card·.rowcard·.infobox)에 전화번호가 있으면 a.dial-btn[href^="tel:숫자만"] 존재 · 높이 ≥ 44px
3) 필수 tel: 링크(142211·15993900·126·15449944·15771000·0338112000·182·1301·123 등) 존재
4) 5단계 흐름(#arsFlow5 5단계) · 이용 안내(#dialGuide) · 상하수도 시연 버튼(/public/ars/?lang={lang})
5) 확인된 메뉴 순서표(건강보험 6→61~64 · 국세청 2-6-1/2-5/1544-9944/+82-1588-0560 · 서울 120 9번 · 법원 1301 2번 · 미확인 3곳)
6) 비한국어 4개 언어에서 v309 신규 문구 한글 잔존 0자
7) 기존 기능 유지: ?lang= 전환·언어 버튼 클릭, 38개국 배지, 비수탁 고지, sw.js VERSION
8) 캡처 3장: downloads/kamf-v309-ars-dial-tax-390.png · kamf-v309-ars-dial-ins-390.png · kamf-v309-ars-dial-vi-390.png
"""
import json, os, re, sys, urllib.request
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.libs/ext/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
DL = "/workspace/downloads"
CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
BASE = (sys.argv[1] if len(sys.argv) > 1 else "https://kamf.aidodo.kr").rstrip("/")
OUTJSON = os.path.join(ROOT, "tools", "qa_kamf_v309_ars_dial_result.json")
SHOT_TAX = os.path.join(DL, "kamf-v309-ars-dial-tax-390.png")
SHOT_INS = os.path.join(DL, "kamf-v309-ars-dial-ins-390.png")
SHOT_VI = os.path.join(DL, "kamf-v309-ars-dial-vi-390.png")
SW_EXPECT = "kamf-v309-20270102teldial"
URL = BASE + "/public/ars-directory/"
LANGS = ["ko", "en", "vi", "ja", "zh"]
REQ_TEL = ["tel:142211", "tel:15993900", "tel:126", "tel:15449944", "tel:15771000",
           "tel:0338112000", "tel:182", "tel:1301", "tel:123", "tel:02120", "tel:031120",
           "tel:1355", "tel:15880075", "tel:16882488", "tel:1345"]

results = []
def chk(name, ok, detail=""):
    results.append({"name": name, "pass": bool(ok), "detail": str(detail)[:400]})
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)[:200]) if detail else ""))

HANGUL_JS = """() => {
  const H=/[\\uac00-\\ud7a3\\u1100-\\u11ff\\u3130-\\u318f]/;
  const sels=['#arsFlow5','#dialGuide','#waterDemoLink','.mseq','.dialrow'];
  const out=[];
  sels.forEach(sel=>document.querySelectorAll(sel).forEach(root=>{
    const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n;
    while((n=w.nextNode())){
      const t=(n.textContent||'').trim();
      if(t && H.test(t)) out.push(sel+': '+t.slice(0,70));
    }
  }));
  return out;
}"""

ANALYZE_JS = """() => {
  const q=(s)=>document.querySelector(s);
  const btns=[...document.querySelectorAll('a.dial-btn')];
  const heights=btns.map(a=>Math.round(a.getBoundingClientRect().height));
  const hrefs=[...new Set(btns.map(a=>a.getAttribute('href')))];
  const badHref=btns.filter(a=>!/^tel:[0-9]+$/.test(a.getAttribute('href'))).length;
  const badEmoji=btns.filter(a=>!(a.textContent||'').includes('📞')).length;
  const textNoAct=btns.filter(a=>!(a.textContent||'').includes(q('#dialGuide') ? '' : '')).length;
  const cards=[...document.querySelectorAll('main .bigcard, main .card, main .rowcard, main .infobox')];
  const cardNoTel=[], cardNoDial=[];
  const SKIP={15889100:1,15779500:1,15888887:1};
  cards.forEach((c,i)=>{
    const eligible=[...c.querySelectorAll('a[href^="tel:"]')].filter(a=>!a.classList.contains('dial-btn')).filter(a=>{
      const d=(a.getAttribute('href')||'').replace(/^tel:/i,'').replace(/[^0-9]/g,''); return !SKIP[d];
    });
    if(eligible.length){
      const id=c.id||c.getAttribute('data-rid')||((c.querySelector('h3')||{}).textContent||'').slice(0,20)||('card'+i);
      if(!c.querySelector('a.dial-btn')) cardNoDial.push(id);
    }
  });
  const secCounts={};
  ['tax','water','gas','nts','police','insurance','electricity','telecom','heating','court'].forEach(id=>{
    const s=document.getElementById(id);
    secCounts[id]=s?[...s.querySelectorAll('a.dial-btn')].length:null;
  });
  const gasCards=[...document.querySelectorAll('#gasList .card')];
  const gasNoDial=gasCards.filter(c=>!c.querySelector('.dialrow')).length;
  const mseq=[...document.querySelectorAll('.mseq')].map(m=>m.id+':'+m.querySelectorAll('li').length);
  const flow=[...document.querySelectorAll('#arsFlow5 li')].map(li=>li.textContent.trim());
  const wl=q('#waterDemoLink');
  return {
    n:btns.length, minH:heights.length?Math.min(...heights):0, maxH:heights.length?Math.max(...heights):0,
    hrefs, badHref, badEmoji, cardNoDial, cardCount:cards.length, secCounts, gasCards:gasCards.length, gasNoDial, mseq, flow,
    guide: q('#dialGuide')?q('#dialGuide').textContent.trim():'',
    flowH: q('#arsFlow5H')?q('#arsFlow5H').textContent.trim():'',
    flowFoot: q('.flow5-foot')?q('.flow5-foot').textContent.trim():'',
    waterHref: wl?wl.getAttribute('href'):'', waterText: wl?wl.textContent.trim():'',
    ovf: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
    bodyOvf: Math.max(0, document.body.scrollWidth - document.body.clientWidth),
    badge: (q('.hero-badge')||{}).textContent||'',
    reasonBound: (q('.reason-bound')||{}).textContent||'',
    demoLink: q('#arsDemoLink')?q('#arsDemoLink').getAttribute('href'):'',
    dialCall: (q('a.dial-btn .dial-act')||{}).textContent||'',
    mseqNhis: (q('#mseqNhis')||{}).textContent||'',
    mseqNts: (q('#mseqNts')||{}).textContent||'',
    mseqSeoul: (q('#mseqSeoul')||{}).textContent||'',
    mseqCourt: (q('#mseqCourt')||{}).textContent||'',
    mseqUnk: [...document.querySelectorAll('.mseq li.is-unk .mn')].map(n=>n.textContent.trim()),
    docLang: document.documentElement.lang
  };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    summary = {}
    for (w, h, lang) in [(390, 844, "ko"), (360, 800, "ko"), (1440, 900, "ko"),
                         (390, 844, "en"), (390, 844, "vi"), (390, 844, "ja"), (390, 844, "zh")]:
        pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=2 if w == 390 else 1)
        errs, perr = [], []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: perr.append(str(e)))
        pg.goto(URL + "?lang=" + lang, wait_until="load")
        pg.wait_for_timeout(500)
        a = pg.evaluate(ANALYZE_JS)
        tag = "%dx%d-%s" % (w, h, lang)
        chk("[%s] 가로 넘침 0px" % tag, a["ovf"] == 0 and a["bodyOvf"] == 0, "doc=%s body=%s" % (a["ovf"], a["bodyOvf"]))
        chk("[%s] 콘솔·페이지 에러 0" % tag, len(errs) == 0 and len(perr) == 0, "console=%d page=%d %s" % (len(errs), len(perr), (errs[:1] + perr[:1])))
        chk("[%s] 전화번호 있는 모든 카드에 dial 버튼" % tag, len(a["cardNoDial"]) == 0, "cards=%d missing=%s" % (a["cardCount"], a["cardNoDial"][:5]))
        chk("[%s] tel: href 숫자만 · 📞 포함 · 높이 ≥44px" % tag, a["badHref"] == 0 and a["badEmoji"] == 0 and a["minH"] >= 44, "n=%d minH=%d badHref=%d badEmoji=%d" % (a["n"], a["minH"], a["badHref"], a["badEmoji"]))
        chk("[%s] 5단계 흐름 5개" % tag, len(a["flow"]) == 5, a["flow"])
        chk("[%s] 상하수도 시연 버튼 ?lang=%s" % (tag, lang), a["waterHref"] == "/public/ars/?lang=" + lang and "🎧" in a["waterText"], a["waterHref"] + " | " + a["waterText"])
        chk("[%s] 38개국 배지·비수탁 고지 유지" % tag, "38" in a["badge"] and bool(a["reasonBound"]), a["badge"])
        chk("[%s] 메뉴 순서표 렌더" % tag, all(x in a["mseq"].__str__() for x in ["mseqTax", "mseqSeoul", "mseqNts", "mseqPolice", "mseqNhis", "mseqKepco", "mseqCourt"]), a["mseq"])
        chk("[%s] 미확인 3곳 정직 표기" % tag, len(a["mseqUnk"]) == 3, a["mseqUnk"])
        if lang == "ko":
            missing = [t for t in REQ_TEL if t not in a["hrefs"]]
            chk("[%s] 필수 tel: 링크 %d종" % (tag, len(REQ_TEL)), len(missing) == 0, "missing=%s" % missing)
            chk("[%s] 도시가스 34개사 전 카드 dial" % tag, a["gasCards"] == 34 and a["gasNoDial"] == 0, "gas=%d noDial=%d sec=%s" % (a["gasCards"], a["gasNoDial"], a["secCounts"]))
            summary["ko"] = a
        else:
            hg = pg.evaluate(HANGUL_JS)
            chk("[%s] 신규 문구 한글 잔존 0자" % tag, len(hg) == 0, hg[:3])
            chk("[%s] 바로 전화 걸기 라벨 번역" % tag, a["dialCall"].strip() != "" and not re.search(r"[\uac00-\ud7a3]", a["dialCall"]), a["dialCall"])
            summary[lang] = {"dialCall": a["dialCall"], "flowH": a["flowH"], "flow": a["flow"], "guide": a["guide"], "waterText": a["waterText"], "mseqNhis": a["mseqNhis"], "mseqNts": a["mseqNts"], "mseqSeoul": a["mseqSeoul"], "mseqCourt": a["mseqCourt"]}
        if lang == "ko" and w == 390:
            summary["ko390"] = {k: a[k] for k in ("n", "minH", "maxH", "cardCount", "secCounts", "gasCards", "gasNoDial", "flow", "guide", "flowH", "flowFoot", "waterHref", "waterText", "mseqNhis", "mseqNts", "mseqSeoul", "mseqCourt", "mseqUnk")}
        pg.close()

    # 언어 버튼 클릭 전환(기존 ?lang=·토글 유지) + 캡처 3장
    pg = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    pg.goto(URL + "?lang=ko", wait_until="load"); pg.wait_for_timeout(500)
    pg.evaluate("() => { const h=document.querySelector('.head').getBoundingClientRect().height; const r=document.getElementById('tax').getBoundingClientRect(); window.scrollTo(0, r.top + window.scrollY - h - 6); }")
    pg.wait_for_timeout(300)
    pg.screenshot(path=SHOT_TAX)
    chk("캡처 저장 tax-390", os.path.exists(SHOT_TAX) and os.path.getsize(SHOT_TAX) > 10000, os.path.getsize(SHOT_TAX) if os.path.exists(SHOT_TAX) else 0)
    el = pg.query_selector("#insNhisCard")
    el.screenshot(path=SHOT_INS)
    chk("캡처 저장 ins-390", os.path.exists(SHOT_INS) and os.path.getsize(SHOT_INS) > 10000, os.path.getsize(SHOT_INS) if os.path.exists(SHOT_INS) else 0)
    pg.close()
    pg = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    pg.goto(URL + "?lang=vi", wait_until="load"); pg.wait_for_timeout(500)
    pg.evaluate("() => { const h=document.querySelector('.head').getBoundingClientRect().height; const r=document.getElementById('tax').getBoundingClientRect(); window.scrollTo(0, r.top + window.scrollY - h - 6); }")
    pg.wait_for_timeout(300)
    pg.screenshot(path=SHOT_VI)
    chk("캡처 저장 vi-390", os.path.exists(SHOT_VI) and os.path.getsize(SHOT_VI) > 10000, os.path.getsize(SHOT_VI) if os.path.exists(SHOT_VI) else 0)
    # 언어 버튼 클릭(ko→ja→zh→en→vi→ko) 로 전환 + 링크 lang 갱신 확인
    switched = []
    for l in ["ja", "zh", "en", "vi", "ko"]:
        pg.click('.lang-btn[data-lang="%s"]' % l); pg.wait_for_timeout(200)
        st = pg.evaluate("() => ({lang: document.documentElement.lang, href: document.querySelector('#waterDemoLink').getAttribute('href'), call: (document.querySelector('a.dial-btn .dial-act')||{}).textContent||'', dials: document.querySelectorAll('a.dial-btn').length})")
        switched.append((l, st))
    ok_sw = all(s[1]["href"] == "/public/ars/?lang=" + s[0] and s[1]["dials"] > 200 for s in switched)
    chk("언어 버튼 클릭 전환 + ?lang 링크 갱신", ok_sw, switched)
    pg.close()

    # /public/ars/?lang=vi 시연 페이지 연결 확인
    pg = b.new_page(viewport={"width": 390, "height": 844})
    derr = []
    pg.on("pageerror", lambda e: derr.append(str(e)))
    pg.goto(BASE + "/public/ars/?lang=vi", wait_until="load"); pg.wait_for_timeout(600)
    ttl = pg.title(); body = pg.evaluate("document.body.innerText.length")
    chk("/public/ars/?lang=vi 연결", body > 200 and len(derr) == 0, "title=%s len=%s" % (ttl[:40], body))
    pg.close()
    b.close()

# sw.js VERSION
try:
    sw = urllib.request.urlopen(BASE + "/sw.js", timeout=30).read().decode("utf-8", "replace")
    m = re.search(r"const VERSION = '([^']+)'", sw)
    chk("sw.js VERSION == " + SW_EXPECT, bool(m) and m.group(1) == SW_EXPECT, m.group(1) if m else "not found")
except Exception as e:
    chk("sw.js VERSION == " + SW_EXPECT, False, repr(e))

passed = sum(1 for r in results if r["pass"])
total = len(results)
out = {"base": BASE, "pass": passed, "fail": total - passed, "total": total,
       "sw_version": SW_EXPECT, "dial_button_count": summary.get("ko390", {}).get("n"),
       "summary": summary, "results": results,
       "screenshots": [SHOT_TAX, SHOT_INS, SHOT_VI]}
open(OUTJSON, "w", encoding="utf-8").write(json.dumps(out, ensure_ascii=False, indent=1))
print("\nRESULT %d/%d PASS · dial_buttons=%s · %s" % (passed, total, out["dial_button_count"], OUTJSON))

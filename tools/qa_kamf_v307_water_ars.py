#!/usr/bin/env python3
"""KAMF sw v307 — /public/ars/ 상하수도 전용 원스톱 실측 (390×844 · 1440×900)

usage: python3 tools/qa_kamf_v307_water_ars.py [BASE_URL]
  default BASE_URL = https://kamf.aidodo.kr
  local test: python3 tools/qa_kamf_v307_water_ars.py http://127.0.0.1:8765
"""
import json, os, sys, time
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.libs/ext/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
DL = "/workspace/downloads"
CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
BASE = (sys.argv[1] if len(sys.argv) > 1 else "https://kamf.aidodo.kr").rstrip("/")
OUTJSON = os.path.join(ROOT, "tools", "qa_kamf_v307_water_ars_result.json")

BANNED = ["자동차세", "과태료", "187,000", "187.000", "DB_ARS", "PAY_M_SEQ", "ars2_pay_link",
          "reqSeq", "vars2", "김포", "광명", "시흥", "안산", "나이스페이", "헥토파이낸셜",
          "지방세", "세금·요금", "tb_ars_", "SUY_NO", "VICC_ACCOUNT"]
LANGS = ["ko", "vi", "zh", "en", "ja"]
H1 = {
    "ko": "상하수도 요금을 조회·납부",
    "vi": "tiền nước",
    "zh": "上下水道费",
    "en": "water bill",
    "ja": "上下水道料金",
}

ARS_INIT = r"""
(() => {
  window.__log = [];
  const L = (t, d) => window.__log.push({t: Date.now()%100000, k: t, d: d});
  const fake = { speaking:false, pending:false, paused:false,
    getVoices(){ return [{lang:'ja-JP',name:'ja'},{lang:'ko-KR',name:'ko'},{lang:'en-US',name:'en'}]; },
    speak(u){ L('speak',{lang:u.lang,text:(u.text||'').slice(0,20)}); this.speaking=true; },
    cancel(){ L('cancel',{}); this.speaking=false; },
    pause(){}, resume(){} };
  try { Object.defineProperty(window,'speechSynthesis',{value:fake,configurable:true}); } catch(e) {}
  window.SpeechSynthesisUtterance = function(t){ this.text=t; this.lang=''; };
  window.__audios = [];
  const OA = window.Audio;
  window.Audio = function(src){ const a = new OA(src); window.__audios.push(a); return a; };
  const op = HTMLMediaElement.prototype.play, opa = HTMLMediaElement.prototype.pause;
  window.__plays = [];
  HTMLMediaElement.prototype.play = function(){ window.__plays.push({k:'play', src:(this.currentSrc||this.src||'').split('/').pop()}); return op.apply(this, arguments); };
  HTMLMediaElement.prototype.pause = function(){ window.__plays.push({k:'pause', src:(this.currentSrc||this.src||'').split('/').pop()}); return opa.apply(this, arguments); };
})();
"""

out = {"checks": [], "values": {}, "screens": [], "base": BASE}

def chk(name, ok, detail=None):
    out["checks"].append({"name": name, "pass": bool(ok), "detail": detail})

def visible_text(pg):
    return pg.evaluate("() => (document.body.innerText || '')")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME,
                          args=["--no-sandbox", "--disable-dev-shm-usage",
                                "--autoplay-policy=no-user-gesture-required"])

    # ================= A) 390×844 · 5개 언어 로드 =================
    for lang in LANGS:
        ctx = b.new_context(viewport={"width": 390, "height": 844}, locale=("ko-KR" if lang == "ko" else lang), timezone_id="Asia/Seoul")
        ctx.add_init_script(ARS_INIT)
        pg = ctx.new_page()
        errs, bad_http = [], []
        pg.on("console", lambda m: errs.append(m.text[:160]) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.on("response", lambda r: bad_http.append("%d %s" % (r.status, r.url)) if r.status >= 400 else None)
        pg.goto(BASE + "/public/ars/?lang=" + lang, wait_until="domcontentloaded", timeout=90000)
        pg.wait_for_timeout(1200)
        txt = visible_text(pg)
        src = pg.evaluate("() => document.documentElement.outerHTML")
        ov = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        info = pg.evaluate("""() => ({
            lang: document.documentElement.lang, title: document.title,
            h1: (document.querySelector('h1')||{}).innerText || '',
            kicker: (document.querySelector('.kicker')||{}).innerText || '',
            steps: [...document.querySelectorAll('#s1step .lbl')].map(e=>e.innerText),
            langOn: (document.querySelector('.lang-btn.on')||{}).innerText || ''
        })""")
        ban_txt = {w: txt.count(w) for w in BANNED if txt.count(w)}
        ban_src = {w: src.count(w) for w in BANNED if src.count(w)}
        out["values"]["load_" + lang] = {"info": info, "overflow": ov, "banned_text": ban_txt, "banned_src": ban_src,
                                         "errs": errs[:5], "bad_http": bad_http[:5]}
        chk("390 %s: h1에 상하수도 문구(%s)" % (lang, H1[lang]), H1[lang].lower() in info["h1"].lower(), info["h1"])
        chk("390 %s: 금지 문구 0건(렌더 텍스트)" % lang, len(ban_txt) == 0, ban_txt)
        chk("390 %s: 금지 문구 0건(소스 포함)" % lang, len(ban_src) == 0, ban_src)
        chk("390 %s: 가로 넘침 0px" % lang, ov == 0, ov)
        chk("390 %s: 콘솔·페이지 에러 0" % lang, len(errs) == 0, errs[:4])
        chk("390 %s: HTTP 404·오류 0" % lang, len(bad_http) == 0, bad_http[:4])
        chk("390 %s: 스텝 5개 라벨" % lang, len(info["steps"]) == 5 and all(info["steps"]), info["steps"])
        ctx.close()

    # ================= B) 390×844 · vi 기본 — 원스톱 자동 재생(tour) 끝까지 =================
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="vi-VN", timezone_id="Asia/Seoul")
    ctx.add_init_script(ARS_INIT)
    pg = ctx.new_page()
    errs, bad_http, mp3_ok = [], [], []
    pg.on("console", lambda m: errs.append(m.text[:160]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    def on_resp(r):
        if r.status >= 400: bad_http.append("%d %s" % (r.status, r.url))
        if ".mp3" in r.url and r.status in (200, 206): mp3_ok.append(r.url.split("/")[-1].split("?")[0])
    pg.on("response", on_resp)
    pg.goto(BASE + "/public/ars/", wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(1000)
    # 초기 단계1 확인
    s1txt = visible_text(pg)
    chk("vi: 1단계 요청 문구 = '이번 달 상하수도 요금을 확인하고 내고 싶어요'(tiền nước tháng này)",
        ("tiền nước tháng này" in s1txt.lower()) and ("không giỏi tiếng hàn" in s1txt.lower()), s1txt[:160].replace("\n", " "))
    pg.locator("#tourStart").click()
    deadline = time.time() + 120
    shot_mid = False
    tour_done = False
    seen = []
    while time.time() < deadline:
        st = pg.evaluate("() => window.__kamfArsTour()")
        if not seen or seen[-1] != st["cue"]:
            seen.append(st["cue"])
        # 결과 통역 카드가 화면에 뜬 순간 캡처(2단 표시)
        if (not shot_mid) and st["stage"] == 5 and st["cue"] == 8:
            pg.wait_for_timeout(500)
            pg.screenshot(path=os.path.join(DL, "kamf-v307-water-ars-vi-390.png"), full_page=False)
            out["screens"].append(os.path.join(DL, "kamf-v307-water-ars-vi-390.png"))
            shot_mid = True
        if st["phase"] == "done":
            tour_done = True
            break
        pg.wait_for_timeout(400)
    st = pg.evaluate("() => window.__kamfArsTour()")
    st_ars = pg.evaluate("() => window.__kamfArsState()")
    plays = pg.evaluate("() => window.__plays")
    evs = st.get("events", [])
    out["values"]["tour_vi"] = {"done": tour_done, "state": st, "ars": st_ars, "plays": plays, "cues": seen,
                                "mp3": sorted(set(mp3_ok)), "errs": errs[:5], "bad_http": bad_http[:5]}
    chk("vi tour: 자동 재생 끝까지 완료(done)", tour_done, st.get("phase"))
    chk("vi tour: 단계 1→6 진행(큐 10개)", seen and seen[0] == 0 and seen[-1] == 9, seen)
    evtxt = " ".join(str(e.get("ev")) for e in evs)
    chk("vi tour: 연결음·DTMF 1번·DTMF 수용가번호 입력", ("ring" in evtxt) and ("dtmf:1" in evtxt) and ("digits:done" in evtxt), evtxt[-200:])
    need = ["ars-s2-ko.mp3", "ars-s2-vi.mp3", "ars-s3a-ko.mp3", "ars-s3a-vi.mp3", "ars-s3-ko.mp3", "ars-s3-vi.mp3"]
    got = sorted(set(mp3_ok))
    chk("vi tour: 상하수도 새 MP3 6종 재생(ko 원문 + vi 통역)",
        all(n in got for n in need), {"need": need, "got": got})
    chk("vi tour: MP3 404 0건", len([u for u in bad_http if ".mp3" in u]) == 0, bad_http[:5])
    chk("vi tour: 콘솔 에러 0", len(errs) == 0, errs[:4])
    done_card = pg.locator("#tourDoneCard").count()
    chk("vi tour: 완료 카드 표시 + 4단계 승인 선택지(btnYes/btnNo)", done_card == 1 and pg.locator("#btnYes").count() == 1 and pg.locator("#btnNo").count() == 1)
    pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(DL, "kamf-v307-water-ars-vi-full-390.png"), full_page=True)
    out["screens"].append(os.path.join(DL, "kamf-v307-water-ars-vi-full-390.png"))
    # 4단계 가상계좌 선택 → 가상계좌 카드
    pg.locator("#btnNo").click()
    pg.wait_for_timeout(600)
    t_no = visible_text(pg)
    chk("vi 4단계: 가상계좌 선택 시 가상계좌 안내 카드(예시 계좌)",
        ("123-456-789012" in t_no) and ("ảo" in t_no.lower()), t_no[:200].replace("\n", " "))
    pg.screenshot(path=os.path.join(DL, "kamf-v307-water-ars-vi-va-390.png"), full_page=True)
    out["screens"].append(os.path.join(DL, "kamf-v307-water-ars-vi-va-390.png"))
    # 카드 선택 → 본인 승인 버튼 → 5단계 기록
    pg.locator("#btnYes").click()
    pg.wait_for_timeout(500)
    chk("vi 4단계: 카드 선택 시 본인 승인 버튼 표시", pg.locator("#btnApprove").count() == 1)
    pg.locator("#btnApprove").click()
    pg.wait_for_timeout(900)
    t5 = visible_text(pg)
    chk("vi 5단계: '내 납부 기록'에 납부 확인 예시 기록 보관",
        ("Hồ sơ nộp tiền của tôi" in t5) and ("34.800 won" in t5) and ("ví dụ" in t5.lower()),
        t5[-200:].replace("\n", " "))
    ctx.close()

    # ================= C) 390×844 · ko — 2단 표시·금액·언어 전환 음성 폐기 =================
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", timezone_id="Asia/Seoul")
    ctx.add_init_script(ARS_INIT)
    pg = ctx.new_page()
    errs, bad_http = [], []
    pg.on("console", lambda m: errs.append(m.text[:160]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.on("response", lambda r: bad_http.append("%d %s" % (r.status, r.url)) if r.status >= 400 else None)
    pg.goto(BASE + "/public/ars/?lang=ko", wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(1000)
    # 2단계: ARS 메뉴 2단(원문/쉬운 말) + 누른 키 1
    pg.locator('[data-action="step"][data-step="2"]').first.click()
    pg.wait_for_timeout(800)
    t2 = visible_text(pg)
    chk("ko 2단계: 상하수도 ARS 메뉴 5항목(1·2·3·4·0번) 노출",
        all(x in t2 for x in ["상하수도 요금 조회·납부는 1번", "가상계좌 안내는 2번", "이사정산 신청 가능 여부는 3번", "단수 안내는 4번", "상담원 연결은 0번"]))
    chk("ko 2단계: 누른 키 = 1번", pg.locator(".keylog .keycap").first.inner_text().strip() == "1",
        pg.locator(".keylog .keycap").first.inner_text())
    chk("ko 2단계: 한국어 ARS 원문 고정 표시 + AI 쉬운 말 요약 2단",
        pg.locator('.ars2[data-ars="menu"] .ars2-raw-t').count() == 1 and pg.locator('.ars2[data-ars="menu"] .ars2-tr-t').count() == 1,
        pg.locator('.ars2[data-ars="menu"] .ars2-raw-t').first.inner_text()[:60])
    # 3단계: 키패드 자동입력 → 결과 금액
    pg.locator('[data-action="step"][data-step="3"]').first.click()
    pg.wait_for_timeout(3200)
    t3 = visible_text(pg)
    chk("ko 3단계: 요금 조회 = 34,800원 (상수도 19,200원 + 하수도 15,600원, 체납 0원)",
        all(x in t3 for x in ["34,800원", "19,200원", "15,600원", "체납", "0원"]), t3[-260:].replace("\n", " "))
    pg.evaluate("() => { const n = document.querySelector('#s3result .ars2-tr'); if(n) n.scrollIntoView({block:'center'}); }")
    pg.wait_for_timeout(500)
    pg.screenshot(path=os.path.join(DL, "kamf-v307-water-ars-ko-390.png"), full_page=False)
    out["screens"].append(os.path.join(DL, "kamf-v307-water-ars-ko-390.png"))
    pg.screenshot(path=os.path.join(DL, "kamf-v307-water-ars-ko-full-390.png"), full_page=True)
    out["screens"].append(os.path.join(DL, "kamf-v307-water-ars-ko-full-390.png"))
    # 4단계: 비수탁 원칙 문구
    pg.locator('[data-action="step"][data-step="4"]').first.click()
    pg.wait_for_timeout(600)
    t4 = visible_text(pg)
    chk("ko 4단계: 본인 직접 승인(비수탁) 원칙 표시",
        ("최종 결제·인증 승인은 반드시 본인이 직접" in t4) and ("카드로 낼게요" in t4) and ("가상계좌 확인" in t4), t4[:200].replace("\n", " "))
    pg.locator("#btnNo").click()
    pg.wait_for_timeout(500)
    t4b = visible_text(pg)
    chk("ko 4단계: 가상계좌 확인 → 가상계좌 안내 (예시 계좌 123-456-789012)", "123-456-789012" in t4b)
    # 언어 전환 음성 폐기: ja 통역 재생 → ko 전환
    pg.locator('.lang-btn[data-lang="ja"]').first.click()
    pg.wait_for_timeout(600)
    pg.locator('[data-action="step"][data-step="2"]').first.click()
    pg.wait_for_timeout(600)
    pg.locator('.ars2[data-ars="menu"] [data-ars-play="tr"]').first.click()
    pg.wait_for_timeout(900)
    a1 = pg.evaluate("() => window.__kamfArsState()")
    pg.locator('.lang-btn[data-lang="ko"]').first.click()
    pg.wait_for_timeout(600)
    a2 = pg.evaluate("() => window.__kamfArsState()")
    pg.wait_for_timeout(1200)
    a3 = pg.evaluate("() => window.__kamfArsState()")
    audios = pg.evaluate("() => window.__audios.map(a=>({cur:(a.currentSrc||'').split('/').pop(), paused:a.paused}))")
    out["values"]["lang_switch"] = {"ja_play": a1, "after_ko": a2, "settled": a3, "audios": audios}
    chk("음성: ja 통역 = ars-s2-ja.mp3", a1["playing"] == {"key": "menu", "mode": "tr"} and "ars-s2-ja.mp3" in (a1.get("src") or ""), a1)
    chk("음성: ko 전환 직후 ja 재생 상태 0 (playing null·src 빈값)", a2["playing"] is None and (a2.get("src") or "") == "" and a2["tts"] is False, a2)
    chk("음성: 전환 후 1.2초 지나도 정지 유지", a3["playing"] is None, a3)
    pg.locator('.ars2[data-ars="menu"] [data-ars-play="tr"]').first.click()
    pg.wait_for_timeout(900)
    a4 = pg.evaluate("() => window.__kamfArsState()")
    chk("음성: ko 재생 = ars-s2-ko-easy.mp3 (쉬운 말)", a4["playing"] == {"key": "menu", "mode": "tr"} and "ars-s2-ko-easy.mp3" in (a4.get("src") or ""), a4)
    chk("ko: 콘솔 에러 0", len(errs) == 0, errs[:4])
    chk("ko: HTTP 404 0", len(bad_http) == 0, bad_http[:4])
    ctx.close()

    # ================= D) 1440×900 =================
    for lang in ["vi", "ko"]:
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale=("ko-KR" if lang == "ko" else "vi-VN"), timezone_id="Asia/Seoul")
        ctx.add_init_script(ARS_INIT)
        pg = ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append(m.text[:160]) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(BASE + "/public/ars/?lang=" + lang, wait_until="domcontentloaded", timeout=90000)
        pg.wait_for_timeout(1000)
        info = pg.evaluate("""() => {
            const de = document.documentElement, app = document.querySelector('.app');
            const r = app ? app.getBoundingClientRect() : null;
            return {overflow: de.scrollWidth - de.clientWidth, appW: r ? Math.round(r.width) : null,
                    appLeft: r ? Math.round(r.left) : null, textLen: (document.body.innerText||'').length,
                    title: document.title};
        }""")
        txt = visible_text(pg)
        ban = {w: txt.count(w) for w in BANNED if txt.count(w)}
        out["values"]["desktop_" + lang] = {"info": info, "banned": ban, "errs": errs[:4]}
        chk("1440 %s: 가로 넘침 0px · 카드 폭 460px 중앙" % lang, info["overflow"] == 0 and info["appW"] == 460 and info["appLeft"] > 400, info)
        chk("1440 %s: 금지 문구 0" % lang, len(ban) == 0, ban)
        chk("1440 %s: 콘솔 에러 0" % lang, len(errs) == 0, errs[:4])
        pg.screenshot(path=os.path.join(DL, "kamf-v307-water-ars-%s-1440.png" % lang), full_page=False)
        out["screens"].append(os.path.join(DL, "kamf-v307-water-ars-%s-1440.png" % lang))
        ctx.close()

    # ================= E) 18개 MP3 전부 200 확인 =================
    ctx = b.new_context(viewport={"width": 390, "height": 844})
    pg = ctx.new_page()
    pg.goto(BASE + "/public/ars/?lang=vi", wait_until="domcontentloaded", timeout=90000)
    files = ["ars-%s-%s.mp3" % (k, s) for k in ("s2", "s3a", "s3") for s in ("ko", "ko-easy", "vi", "zh", "en", "ja")]
    res = pg.evaluate("""async (files) => {
        const out = {};
        for (const f of files) {
            try { const r = await fetch('audio/' + f + '?v=20270102v307', {method:'HEAD'}); out[f] = r.status; }
            catch(e) { out[f] = 'ERR'; }
        }
        return out;
    }""", files)
    out["values"]["mp3_head"] = res
    chk("MP3 18개 전부 HTTP 200", all(v == 200 for v in res.values()), res)
    ctx.close()
    b.close()

out["pass"] = sum(1 for c in out["checks"] if c["pass"])
out["fail"] = sum(1 for c in out["checks"] if not c["pass"])
print(json.dumps({"pass": out["pass"], "fail": out["fail"],
                  "failures": [c for c in out["checks"] if not c["pass"]]}, ensure_ascii=False, indent=1))
with open(OUTJSON, "w", encoding="utf-8") as fh:
    json.dump(out, fh, ensure_ascii=False, indent=1)
print("screens:", out["screens"])

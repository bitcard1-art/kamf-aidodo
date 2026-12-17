#!/usr/bin/env python3
"""KAMF 메뉴 정리 검증 (2026-12-17).

라이브 https://kamf.aidodo.kr 를 KO/EN × 1440/390, 그리고 VI/JA/ZH 서랍으로 검사한다.
  · 가로 넘침 0px · 콘솔 에러 0 · 페이지 에러 0
  · 제거된 3개 메뉴(무반응 2 · 오류 1)와 빈 「실증 1호 매장」 섹션 부재
  · 손님/사장님 섹션 구분, 매장 등록 입구 1개, 설명서 팝업 입구 이름·도착 일치
  · 요금 표기(무료 2주 무료 체험·기본 등록 / 유료 월 29,000원부터) 일치
  · 이름과 실제 일치(매장 정보 입력·QR 등록 / 홈 화면에 추가·앱 안내 / 지자체·공공 (시범 샘플))
  · 상단 아이콘 4개(피클·안내문 복사·로그인·메뉴)의 이름 라벨 표시
  · EN/VI/JA/ZH 서랍에 한글·미번역(raw key) 없음
스크린샷: downloads/kamf-menu-clean-1440.png, -390.png, -drawer-390.png
"""
import json
import os
import re
import sys

os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.libs/ext/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
BASE = os.environ.get("BASE", "https://kamf.aidodo.kr").rstrip("/")
IGNORE_CORS = os.environ.get("IGNORE_CORS") == "1"

def _cerr(x):
    return (not IGNORE_CORS) or ("CORS" not in x and "ERR_FAILED" not in x)
OUT_DIR = os.environ.get("OUT_DIR", "/workspace/downloads")
WORK_DIR = os.environ.get("WORK_DIR", "/workspace/scratch/kamf-menu-clean")
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(WORK_DIR, exist_ok=True)

REMOVED = {
    "ko": ["AI 비서가 직접 찾는 매장", "내 AI 비서와 대화", "AI가 읽는 정보", "실증 1호 매장"],
    "en": ["Stores your AI assistant finds directly", "Talk with my AI assistant", "What AI reads", "Pilot stores"],
    "vi": ["Quán để trợ lý AI tự tìm", "Trò chuyện với trợ lý AI", "Thông tin AI đọc", "Quán thí điểm"],
    "ja": ["AI秘書が直接見つける店", "自分のAI秘書と話す", "AIが読む情報", "実証1号店"],
    "zh": ["AI 助理直接找到的店家", "與我的 AI 助理對話", "AI 讀取的資訊", "實證店家"],
}
SECTION_GUEST = {"ko": "손님", "en": "Guests", "vi": "Khách", "ja": "お客様", "zh": "顧客"}
SECTION_OWNER = {"ko": "사장님", "en": "Owners", "vi": "Chủ quán", "ja": "オーナー", "zh": "老闆"}
FREE_WORD = {"ko": "무료", "en": "Free", "vi": "Miễn phí", "ja": "無料", "zh": "免費"}
PAID_WORD = {"ko": "유료", "en": "Paid", "vi": "Trả phí", "ja": "有料", "zh": "付費"}
TRIAL_WORD = {"ko": "2주", "en": "2 weeks", "vi": "2 tuần", "ja": "2週間", "zh": "2 週"}
QR_NAME = {"ko": "매장 정보 입력", "en": "Enter store details", "vi": "Nhập thông tin quán", "ja": "店舗情報の入力", "zh": "輸入店家資訊"}
QR_BAD = {"ko": "10초", "en": "10 s", "vi": "10 giây", "ja": "10秒", "zh": "10 秒"}
APP_NAME = {"ko": "홈 화면에 추가", "en": "Add to home screen", "vi": "Thêm vào màn hình chính", "ja": "ホーム画面に追加", "zh": "加到主畫面"}
APP_BAD = {"ko": "앱 설치 · 다운받기", "en": "Install · download", "vi": "Cài · tải ứng dụng", "ja": "アプリを入れる・ダウンロード", "zh": "安裝 · 下載 App"}
PUBLIC_NAME = {"ko": "지자체·공공 (시범 샘플)", "en": "Government · public (sample)", "vi": "Chính quyền · công (bản mẫu)", "ja": "自治体・公共（試作サンプル）", "zh": "地方政府 · 公共（示範樣本）"}
LOGIN_WORD = {"ko": "로그인", "en": "sign-in", "vi": "đăng nhập", "ja": "ログイン", "zh": "登入"}
HANDOFF_WORD = {"ko": "안내문", "en": "Copy", "vi": "Sao chép", "ja": "コピー", "zh": "複製"}

MEASURE_JS = r"""
() => {
  const visText = (el) => Array.from(el.querySelectorAll('span')).filter(s => {
    const r = s.getBoundingClientRect(); const cs = getComputedStyle(s);
    return r.width > 2 && r.height > 2 && cs.position !== 'absolute' && cs.visibility !== 'hidden' && cs.display !== 'none';
  }).map(s => (s.innerText || '').trim()).filter(Boolean).join(' ').trim();
  const hdrIds = ['plPickleBtn','plHandoffBtn','ownerLoginBtn','placeMenuBtn'];
  const hdr = hdrIds.map(id => { const e = document.getElementById(id); if (!e) return {id, missing:true};
    const r = e.getBoundingClientRect(); return {id, label: visText(e), title: e.getAttribute('title')||'', aria: e.getAttribute('aria-label')||'', x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right)}; });
  return { hdr,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
    hdrBottom: Math.round(document.querySelector('.pl-hdr').getBoundingClientRect().bottom),
    brandW: Math.round(document.getElementById('plBrand').getBoundingClientRect().width) };
}
"""

DRAWER_JS = r"""
() => {
  const dr = document.getElementById('placeDrawer');
  const nav = document.getElementById('placeDrawerNav');
  const foot = document.getElementById('placeDrawerFoot');
  const kickers = Array.from(nav.querySelectorAll('.dw-kicker')).map(k => ({
    text: k.innerText.trim(),
    next: k.nextElementSibling ? (k.nextElementSibling.className || k.nextElementSibling.tagName) : null,
    empty: !k.nextElementSibling || /dw-kicker/.test(k.nextElementSibling.className || '')
  }));
  const items = Array.from(nav.querySelectorAll('.dw-item')).map(i => i.innerText.replace(/\n/g,' | ').trim().slice(0,80));
  return {
    title: (document.getElementById('placeDrawerTitle').textContent || '').trim(),
    navText: nav.innerText, footText: foot.innerText,
    kickers, items,
    qrreg: dr.querySelectorAll('[data-qrreg]').length,
    footQrreg: foot.querySelectorAll('[data-qrreg]').length,
    removedHooks: dr.querySelectorAll('[data-aitalk],[data-aidiff],[data-aropen]').length,
    loginEntrances: dr.querySelectorAll('#drawerLogin').length,
    drawerOverflow: dr.scrollWidth - dr.clientWidth,
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    priceText: (dr.querySelector('.dw-price') || {}).innerText || ''
  };
}
"""

FOOTER_JS = r"""
() => {
  const f = document.querySelector('footer.foot');
  const links = Array.from(f.querySelectorAll('.foot-links button, .foot-links a')).filter(e => e.offsetParent !== null).map(e => e.innerText.trim());
  const hiddenOwner = Array.from(f.querySelectorAll('.foot-links .foot-owner')).filter(e => e.offsetParent !== null).length;
  return { links, hiddenOwnerVisible: hiddenOwner,
    email: (f.innerText.match(/godori@aidodo\.kr/g) || []).length,
    llms: (f.innerText.match(/llms\.txt/g) || []).length,
    footPlainLinks: Array.from(f.querySelectorAll('a[href="llms.txt"]')).length };
}
"""


def run():
    results = []
    fails = []
    def check(cond, msg):
        if not cond:
            fails.append(msg)
        return cond

    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])

        # ---------- KO/EN × 1440/390 ----------
        for lang in ("ko", "en"):
            for (w, h, mob) in ((1440, 900, False), (390, 844, True)):
                tag = f"{lang}-{w}"
                ctx = b.new_context(viewport={"width": w, "height": h}, is_mobile=mob, has_touch=mob, device_scale_factor=2 if mob else 1)
                pg = ctx.new_page()
                cerr, perr = [], []
                pg.on("console", lambda m: cerr.append(m.text[:160]) if (m.type == "error" and _cerr(m.text)) else None)
                pg.on("pageerror", lambda e: perr.append(str(e)[:200]))
                pg.goto(BASE + "/?lang=" + lang, wait_until="networkidle", timeout=90000)
                pg.wait_for_function("()=>document.querySelectorAll('#placeDrawerNav .dw-item').length>0", timeout=60000)
                pg.wait_for_timeout(3500)
                r = {"lang": lang, "w": w}
                m = pg.evaluate(MEASURE_JS)
                r["measure"] = m
                check(m["overflow"] == 0, f"[{tag}] 가로 넘침 {m['overflow']}px")
                # 상단 아이콘 라벨
                for bt in m["hdr"]:
                    check(bool(bt.get("label")), f"[{tag}] 상단 아이콘 라벨 없음: {bt['id']}")
                    check(bool(bt.get("title")) or bool(bt.get("aria")), f"[{tag}] 상단 아이콘 title/aria 없음: {bt['id']}")
                # 겹침 없음
                xs = [bt for bt in m["hdr"] if "x" in bt]
                for a, c in zip(xs, xs[1:]):
                    check(a["right"] <= c["x"] + 1, f"[{tag}] 상단 버튼 겹침 {a['id']}→{c['id']}")
                check(xs[-1]["right"] <= w, f"[{tag}] 상단 버튼이 화면 밖 {xs[-1]['right']}")
                # 툴팁/라벨 — 확성기 복사 표기
                hoff = [bt for bt in m["hdr"] if bt["id"] == "plHandoffBtn"][0]
                check(HANDOFF_WORD[lang].lower() in (hoff.get("label","") + " " + hoff.get("aria","") + " " + hoff.get("title","")).lower() or "copy" in (hoff.get("label","")+hoff.get("title","")).lower() or "안내" in hoff.get("label",""), f"[{tag}] 확성기 라벨에 복사 표기 없음: {hoff}")
                login = [bt for bt in m["hdr"] if bt["id"] == "ownerLoginBtn"][0]
                check(LOGIN_WORD[lang].lower() in (login.get("label","")+login.get("title","")).lower() or "로그인" in login.get("label",""), f"[{tag}] 로그인 라벨 없음: {login}")

                if lang == "ko" and w == 1440:
                    pg.screenshot(path=os.path.join(OUT_DIR, "kamf-menu-clean-1440.png"))
                if lang == "ko" and w == 390:
                    pg.screenshot(path=os.path.join(OUT_DIR, "kamf-menu-clean-390.png"))

                # 드로어
                pg.evaluate("()=>document.getElementById('placeMenuBtn').click()")
                pg.wait_for_timeout(650)
                d = pg.evaluate(DRAWER_JS)
                r["drawer"] = d
                check(d["docOverflow"] == 0, f"[{tag}] 드로어 열림 뒤 가로 넘침 {d['docOverflow']}px")
                check(d["drawerOverflow"] <= 1, f"[{tag}] 드로어 내부 넘침 {d['drawerOverflow']}px")
                for bad in REMOVED[lang]:
                    check(bad not in d["navText"] and bad not in d["footText"], f"[{tag}] 제거 대상 메뉴가 남음: {bad}")
                check(d["removedHooks"] == 0, f"[{tag}] 제거 훅 남음 {d['removedHooks']}")
                check(all(not k["empty"] for k in d["kickers"]), f"[{tag}] 빈 섹션 제목: {[k['text'] for k in d['kickers'] if k['empty']]}")
                check(any(SECTION_GUEST[lang].lower() in i["text"].lower() for i in d["kickers"]), f"[{tag}] 손님 섹션 제목 없음")
                check(any(SECTION_OWNER[lang].lower() in i["text"].lower() for i in d["kickers"]), f"[{tag}] 사장님 섹션 제목 없음")
                check(d["qrreg"] == 1, f"[{tag}] 매장 등록 입구 수 {d['qrreg']} (1이어야 함)")
                check(d["footQrreg"] == 0, f"[{tag}] 바로가기에 등록 바로가기 남음")
                check(d["loginEntrances"] == 1, f"[{tag}] 설명서 입구 수 {d['loginEntrances']}")
                pt = d["priceText"]
                check("29,000" in pt or "29.000" in pt, f"[{tag}] 요금 29,000 표기 없음: {pt[:80]}")
                check(FREE_WORD[lang] in pt and PAID_WORD[lang] in pt, f"[{tag}] 무료/유료 구분 표기 없음")
                check(TRIAL_WORD[lang] in pt, f"[{tag}] 2주 무료 체험 표기 없음")
                check(QR_NAME[lang] in d["navText"], f"[{tag}] QR 등록 새 이름 없음")
                check(QR_BAD[lang] not in d["navText"], f"[{tag}] 옛 '10초 등록' 이름 남음")
                check(APP_NAME[lang] in d["navText"], f"[{tag}] 홈 화면에 추가 이름 없음")
                check(APP_BAD[lang] not in d["navText"], f"[{tag}] 옛 '앱 설치·다운받기' 이름 남음")
                check(PUBLIC_NAME[lang] in d["navText"], f"[{tag}] 지자체·공공 (시범 샘플) 표기 없음")
                if lang != "ko":
                    hang = re.findall(r"[가-힣]+", d["navText"] + "\n" + d["footText"] + "\n" + d["title"])
                    check(not hang, f"[{tag}] 서랍에 한글 남음: {hang[:8]}")
                    check(not re.search(r"\b(handoffCta|pickleBtn|footGuide|footOwnerLogin|menuTitle|ariaKMenu)\b", d["navText"]), f"[{tag}] 번역 키(raw key) 노출")
                # 설명서 모달 — 이름과 도착 화면
                pg.click("#drawerLogin")
                pg.wait_for_timeout(600)
                modal = pg.evaluate("""()=>{const m=document.getElementById('loginModal'); return {open:m.classList.contains('open')&&!m.hidden, title:(m.querySelector('#loginTitle').textContent||'').trim(), body:(m.querySelector('#loginBody').innerText||''), ovf:document.documentElement.scrollWidth-document.documentElement.clientWidth};}""")
                r["loginModal"] = modal
                check(modal["open"], f"[{tag}] 사장님 로그인 모달 안 열림")
                check(LOGIN_WORD[lang].lower() in modal["title"].lower() or "로그인" in modal["title"], f"[{tag}] 모달 제목에 로그인 없음: {modal['title']}")
                check("29,000" in modal["body"], f"[{tag}] 모달에 요금 표기 없음")
                check(modal["ovf"] == 0, f"[{tag}] 모달 열림 뒤 가로 넘침 {modal['ovf']}px")
                pg.evaluate("()=>{const m=document.getElementById('loginModal'); m.classList.remove('open'); m.hidden=true; document.body.style.overflow='';}")
                pg.wait_for_timeout(200)

                # 푸터 — 손님 화면에서는 손님 링크만, 개발자 항목은 푸터에 한 번씩
                pg.evaluate("()=>{const d=document.getElementById('placeDrawer'); if(d&&!d.hidden) document.getElementById('placeDrawerClose').click();}")
                pg.wait_for_timeout(400)
                f = pg.evaluate(FOOTER_JS)
                r["footer"] = f
                check(f["hiddenOwnerVisible"] == 0, f"[{tag}] 손님 화면 푸터에 사장님 링크 노출 {f['hiddenOwnerVisible']}")
                check(len(f["links"]) == 3, f"[{tag}] 손님 푸터 링크 수 {len(f['links'])}: {f['links']}")
                check(f["email"] <= 1, f"[{tag}] 푸터 이메일 중복 {f['email']}")
                check(f["llms"] == 1 and f["footPlainLinks"] == 1, f"[{tag}] 푸터 llms.txt 표기 {f['llms']} (링크 {f['footPlainLinks']})")
                check(f["footPlainLinks"] == 1, f"[{tag}] llms.txt 링크 수 {f['footPlainLinks']}")

                r["consoleErrors"] = cerr
                r["pageErrors"] = perr
                check(len(cerr) == 0, f"[{tag}] 콘솔 에러 {len(cerr)}: {cerr[:2]}")
                check(len(perr) == 0, f"[{tag}] 페이지 에러 {len(perr)}: {perr[:2]}")

                if lang == "ko" and w == 390:
                    # 최종 드로어 스크린샷 (열린 상태)
                    pg.evaluate("()=>document.getElementById('placeMenuBtn').click()")
                    pg.wait_for_timeout(650)
                    pg.screenshot(path=os.path.join(OUT_DIR, "kamf-menu-clean-drawer-390.png"))
                if w == 390:
                    pg.evaluate("()=>document.getElementById('placeMenuBtn').click()") if False else None
                results.append(r)
                ctx.close()

        # ---------- VI/JA/ZH 서랍 체크 ----------
        for lang in ("vi", "ja", "zh"):
            ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2)
            pg = ctx.new_page()
            cerr, perr = [], []
            pg.on("console", lambda m: cerr.append(m.text[:160]) if (m.type == "error" and _cerr(m.text)) else None)
            pg.on("pageerror", lambda e: perr.append(str(e)[:200]))
            pg.goto(BASE + "/?lang=" + lang, wait_until="networkidle", timeout=90000)
            pg.wait_for_function("()=>document.querySelectorAll('#placeDrawerNav .dw-item').length>0", timeout=60000)
            pg.wait_for_timeout(3000)
            m = pg.evaluate(MEASURE_JS)
            for bt in m["hdr"]:
                check(bool(bt.get("label")), f"[{lang}-390] 상단 아이콘 라벨 없음: {bt['id']}")
            xs = [bt for bt in m["hdr"] if "x" in bt]
            check(xs[-1]["right"] <= 390, f"[{lang}-390] 상단 버튼이 화면 밖 {xs[-1]['right']}")
            pg.evaluate("()=>document.getElementById('placeMenuBtn').click()"); pg.wait_for_timeout(650)
            d = pg.evaluate(DRAWER_JS)
            check(d["docOverflow"] == 0, f"[{lang}-390] 가로 넘침 {d['docOverflow']}px")
            check(d["drawerOverflow"] <= 1, f"[{lang}-390] 드로어 내부 넘침 {d['drawerOverflow']}px")
            hang = re.findall(r"[가-힣]+", d["navText"] + "\n" + d["footText"] + "\n" + d["title"])
            check(not hang, f"[{lang}-390] 서랍에 한글 남음: {hang[:8]}")
            check(any(SECTION_GUEST[lang].lower() in i["text"].lower() for i in d["kickers"]), f"[{lang}-390] 손님 섹션 제목 없음")
            check(any(SECTION_OWNER[lang].lower() in i["text"].lower() for i in d["kickers"]), f"[{lang}-390] 사장님 섹션 제목 없음")
            check(QR_NAME[lang] in d["navText"], f"[{lang}-390] QR 등록 새 이름 없음")
            check(PUBLIC_NAME[lang] in d["navText"], f"[{lang}-390] 지자체·공공 시범 샘플 표기 없음")
            check(("29,000" in d["priceText"] or "29.000" in d["priceText"]) and FREE_WORD[lang] in d["priceText"] and PAID_WORD[lang] in d["priceText"], f"[{lang}-390] 요금 표기 불일치")
            for bad in REMOVED[lang]:
                check(bad not in d["navText"], f"[{lang}-390] 제거 대상 메뉴가 남음: {bad}")
            pg.screenshot(path=os.path.join(WORK_DIR, f"live-{lang}-390-drawer.png"))
            check(len(cerr) == 0, f"[{lang}-390] 콘솔 에러 {len(cerr)}: {cerr[:2]}")
            check(len(perr) == 0, f"[{lang}-390] 페이지 에러 {len(perr)}: {perr[:2]}")
            results.append({"lang": lang, "w": 390, "measure": m, "drawer": d, "consoleErrors": cerr, "pageErrors": perr})
            ctx.close()

        b.close()

    report = {"base": BASE, "fails": fails, "results": results}
    with open(os.path.join(WORK_DIR, "qa-menu-clean-live.json"), "w", encoding="utf-8") as fh:
        json.dump(report, fh, ensure_ascii=False, indent=1)
    print("FAILS", len(fails))
    for f in fails:
        print(" -", f)
    print("PASS" if not fails else "FAIL")
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(run())

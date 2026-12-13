#!/usr/bin/env python3
"""KAMF 동의 페이지 검증 — work/kamf-aidodo/consent/index.html

usage
  python3 toolS … :
  python3 tools/check_consent.py local 500    # 로컬 서버 + 접수 API 응답 스텁(성공·실패·재방문)
  python3 tools/check_consent.py live 520     # https://kamf.aidodo.kr/consent/ 라이브(접수 전송 없음)

무엇을 보는가
  1. 1440×900 · 390×844 에서 가로 넘침 0, 콘솔/페이지 에러 0
  2. ?city=..&id=..&name=..&lang=.. 로 매장명·도시·상태가 표시되고 언어가 자동 선택된다
  3. 5개 언어 전환(ko·en·vi·ja·zh)에서 화면이 그 언어로 바뀐다
  4. 필수 2항목을 체크해야 「동의하고 …」 버튼이 켜진다 (1클릭 동의 흐름)
  5. (local) 접수 200 → 접수번호·시각·동의항목이 보이고, 재방문 시 완료 상태가 유지된다
  6. (local) 접수 실패 → 오류 화면 + 다시 시도 + 메일 대체 경로
  7. (live) 접수 전송은 하지 않는다 — 렌더·언어·버튼 활성까지만 확인

스크린샷: screenshots/consent-live/
"""
import json
import os
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import quote

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SHOTS = os.path.join(ROOT, "screenshots", "consent-live")
MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
PREFIX = int(sys.argv[2]) if len(sys.argv) > 2 else 500
PORT = int(os.environ.get("PORT", "8791"))
LOCAL = f"http://127.0.0.1:{PORT}"
LIVE = "https://kamf.aidodo.kr"

STORE = {
    "city": "tokyo",
    "id": "n5981208786",
    "name": "麺処 たなか",
    "cat": "ラーメン",
    "addr": "東京都中央区日本橋",
}
Q = (
    f"?city={STORE['city']}&id={STORE['id']}"
    f"&name={quote(STORE['name'])}&cat={quote(STORE['cat'])}&addr={quote(STORE['addr'])}&lang=ja"
)

OVERFLOW_JS = r"""
() => {
  const vw = window.innerWidth, off = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > vw + 1.5 || r.left < -1.5) {
      let clipped = false, p = el.parentElement;
      while (p) { const pc = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(pc.overflowX)) { clipped = true; break; } p = p.parentElement; }
      if (clipped) continue;
      off.push({ tag: el.tagName.toLowerCase(), id: el.id || '', cls: (typeof el.className === 'string' ? el.className : '').slice(0, 40), right: Math.round(r.right) });
    }
  }
  return { vw, docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, offenders: off.slice(0, 6) };
}
"""

STATE_JS = r"""
() => {
  const q = s => document.querySelector(s);
  const vis = s => { const e = q(s); return !!e && !e.classList.contains('hide'); };
  const btn = q('#btn');
  return {
    lang: document.documentElement.getAttribute('data-lang'),
    title: document.title,
    store: (q('#storeName') || {}).textContent,
    meta: (q('#storeMeta') || {}).textContent,
    eyebrow: (q('[data-i="eyebrow"]') || {}).textContent,
    status: [...document.querySelectorAll('.status li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()),
    cb1: (q('[data-i="cb1t"]') || {}).textContent,
    btn: btn ? { text: btn.textContent.trim(), disabled: btn.disabled } : null,
    view: vis('#viewDone') ? 'done' : vis('#viewErr') ? 'error' : vis('#viewBusy') ? 'busy' : 'form',
    code: (q('#rCode') || {}).textContent,
    at: (q('#rAt') || {}).textContent,
    items: (q('#rItems') || {}).textContent,
    err: (q('#errMsg') || {}).textContent,
    withdraw: (q('#withdraw') || {}).getAttribute ? (q('#withdraw') || {}).getAttribute('href') : null,
    map: (q('#mapLink') || {}).getAttribute ? (q('#mapLink') || {}).getAttribute('href') : null,
    activeLang: [...document.querySelectorAll('#langs button')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.getAttribute('data-l')),
  };
}
"""

results = []


def rec(name, ok, detail=""):
    results.append({"check": name, "ok": bool(ok), "detail": detail})
    print(("PASS " if ok else "FAIL ") + name + (" — " + str(detail) if detail else ""))


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


def serve():
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def mailto_has(href, *needles):
    if not href:
        return False
    return all(n in href for n in needles)


def main():
    os.makedirs(SHOTS, exist_ok=True)
    base = LOCAL if MODE == "local" else LIVE
    srv = serve() if MODE == "local" else None
    url = base + "/consent/" + Q
    console = []

    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ── 1. 데스크톱 1440 ───────────────────────────────
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ja-JP")
        page = ctx.new_page()
        page.on("console", lambda m: console.append((m.type, m.text)) if m.type in ("error", "warning") else None)
        page.on("pageerror", lambda e: console.append(("pageerror", str(e))))

        posted = {"n": 0, "body": None}

        def handle(route, request):
            posted["n"] += 1
            try:
                posted["body"] = json.loads(request.post_data or "{}")
            except Exception:
                posted["body"] = None
            route.fulfill(
                status=200,
                content_type="application/json",
                headers={"access-control-allow-origin": "*"},
                body=json.dumps({"ok": True, "id": "7f3a9c21-1234-4bcd-9aaa-000000000001", "duplicate": False, "confirmationSent": True}),
            )

        page.route("**/api/rfq", handle)
        page.goto(url, wait_until="networkidle")
        st = page.evaluate(STATE_JS)
        rec("데스크톱: 매장명 표시", st["store"] == STORE["name"], st["store"])
        rec("데스크톱: 도시·매장 ID 표시", ("東京" in st["meta"] and STORE["id"] in st["meta"]), st["meta"])
        rec("데스크톱: 언어 자동 선택(ja)", st["lang"] == "ja", st["lang"])
        rec("데스크톱: 상태 3줄", len(st["status"]) == 3, st["status"])
        rec("데스크톱: 버튼 잠김(체크 전)", st["btn"]["disabled"] is True, st["btn"])
        ov = page.evaluate(OVERFLOW_JS)
        rec("데스크톱: 가로 넘침 0", ov["docW"] <= ov["clientW"] and not ov["offenders"], ov)
        page.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-local-1440-ja-form.png"), full_page=True)

        # 5개 언어
        for lc, needle in [("ko", "사장님"), ("en", "consent"), ("vi", "Đồng ý"), ("ja", "同意"), ("zh", "同意")]:
            page.click(f'#langs button[data-l="{lc}"]')
            page.wait_for_timeout(150)
            s2 = page.evaluate(STATE_JS)
            blob = (s2["eyebrow"] or "") + (s2["cb1"] or "") + (s2["btn"]["text"] or "")
            rec(f"언어 전환 {lc}", s2["lang"] == lc and s2["activeLang"] == [lc] and needle.lower() in blob.lower(), blob[:60])
            if lc in ("ko", "en", "zh"):
                page.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-local-1440-{lc}-form.png"), full_page=True)
        page.click('#langs button[data-l="ja"]')

        # 체크 → 버튼 활성 → 접수
        page.check("#cb1")
        rec("필수 1개만 체크하면 여전히 잠김", page.is_disabled("#btn"))
        page.check("#cb2")
        rec("필수 2개 체크 → 버튼 활성", page.is_enabled("#btn"))
        page.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-local-1440-ja-ready.png"), full_page=True)
        page.click("#btn")
        page.wait_for_selector("#viewDone:not(.hide)", timeout=8000)
        d = page.evaluate(STATE_JS)
        rec("접수 후 완료 화면", d["view"] == "done", d["view"])
        rec("접수번호 표시", d["code"] == "7F3A9C21", d["code"])
        rec("접수 시각 표시", bool(d["at"]) and "—" not in d["at"], d["at"])
        rec("동의 항목 표시", "AI" in (d["items"] or ""), d["items"])
        rec("철회 링크(mailto)", mailto_has(d["withdraw"], "mailto:ydlee@krsys.net", "KAMF"), (d["withdraw"] or "")[:60])
        rec("지도 링크", "kamf.aidodo.kr/?q=" in (d["map"] or ""), d["map"])
        rec("API 1회 호출", posted["n"] == 1, posted["n"])
        body = posted["body"] or {}
        rec("접수 본문: 매장 ID·동의 항목 포함", STORE["id"] in (body.get("message") or "") and "동의 항목" in (body.get("message") or ""), (body.get("message") or "")[:80])
        rec("접수 본문: 운영자 수신 주소(사장님 주소 아님)", str(body.get("email", "")).endswith("@gmail.com"), body.get("email"))
        page.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-local-1440-ja-done.png"), full_page=True)

        # 재방문 → 완료 상태 유지
        page.goto(url, wait_until="networkidle")
        d2 = page.evaluate(STATE_JS)
        rec("재방문 시 완료 상태 유지", d2["view"] == "done" and d2["code"] == "7F3A9C21", d2["view"])
        page.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-local-1440-ja-revisit.png"), full_page=True)
        ctx.close()

        # ── 2. 모바일 390 ──────────────────────────────────
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, locale="vi-VN", is_mobile=True, has_touch=True)
        page = ctx.new_page()
        page.on("pageerror", lambda e: console.append(("pageerror", str(e))))
        page.route(
            "**/api/rfq",
            lambda route: route.fulfill(
                status=200,
                content_type="application/json",
                headers={"access-control-allow-origin": "*"},
                body=json.dumps({"ok": True, "id": "9b1c2d3e-0000-4000-8000-000000000002"}),
            ),
        )
        murl = base + "/consent/" + Q.replace("lang=ja", "lang=vi")
        page.goto(murl, wait_until="networkidle")
        m = page.evaluate(STATE_JS)
        rec("모바일: 언어 자동 선택(vi)", m["lang"] == "vi", m["lang"])
        ov = page.evaluate(OVERFLOW_JS)
        rec("모바일: 가로 넘침 0", ov["docW"] <= ov["clientW"] and not ov["offenders"], ov)
        btnsize = page.evaluate("() => { const b=document.querySelector('#btn'); const r=b.getBoundingClientRect(); return {h: Math.round(r.height), w: Math.round(r.width)}; }")
        rec("모바일: 주 버튼 높이 ≥ 48px", btnsize["h"] >= 48, btnsize)
        page.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-local-390-vi-form.png"), full_page=True)
        page.check("#cb1")
        page.check("#cb2")
        page.click("#btn")
        page.wait_for_selector("#viewDone:not(.hide)", timeout=8000)
        d3 = page.evaluate(STATE_JS)
        rec("모바일: 접수 완료 화면", d3["view"] == "done", d3["code"])
        ov = page.evaluate(OVERFLOW_JS)
        rec("모바일: 완료 화면 가로 넘침 0", ov["docW"] <= ov["clientW"] and not ov["offenders"], ov)
        page.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-local-390-vi-done.png"), full_page=True)
        ctx.close()

        # ── 3. 실패 경로 (local 전용) ──────────────────────
        if MODE == "local":
            ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="en-US")
            page = ctx.new_page()
            page.route("**/api/rfq", lambda route: route.abort())
            page.goto(base + "/consent/" + Q.replace("lang=ja", "lang=en"), wait_until="networkidle")
            page.check("#cb1")
            page.check("#cb2")
            page.click("#btn")
            page.wait_for_selector("#viewErr:not(.hide)", timeout=8000)
            e = page.evaluate(STATE_JS)
            rec("실패: 오류 화면", e["view"] == "error", (e["err"] or "")[:50])
            rec("실패: 다시 시도 버튼", page.is_visible("#retryBtn"))
            rec("실패: 메일 대체 경로", mailto_has(page.get_attribute("#mailFallback", "href"), "mailto:ydlee@krsys.net"))
            page.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-local-1440-en-error.png"), full_page=True)
            page.click("#retryBtn")
            page.wait_for_selector("#viewForm:not(.hide)", timeout=5000)
            rec("실패: 다시 시도 → 동의 화면", page.evaluate(STATE_JS)["view"] == "form")
            ctx.close()

        # ── 4. 라이브: 접수 전송 없이 렌더만 ────────────────
        if MODE == "live":
            ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ja-JP")
            page = ctx.new_page()
            page.on("console", lambda m: console.append((m.type, m.text)) if m.type == "error" else None)
            page.on("pageerror", lambda e: console.append(("pageerror", str(e))))
            page.goto(url, wait_until="networkidle")
            lv = page.evaluate(STATE_JS)
            rec("라이브: 매장명·도시·ID", lv["store"] == STORE["name"] and "東京" in lv["meta"], lv["meta"])
            rec("라이브: 언어 ja", lv["lang"] == "ja", lv["lang"])
            ov = page.evaluate(OVERFLOW_JS)
            rec("라이브 1440: 넘침 0", ov["docW"] <= ov["clientW"] and not ov["offenders"], ov)
            page.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-live-1440-ja-form.png"), full_page=True)
            page.check("#cb1")
            page.check("#cb2")
            rec("라이브: 체크 후 버튼 활성", page.is_enabled("#btn"))
            # 주의: 라이브에서 #btn 은 누르지 않는다(실제 접수·메일 발송 금지).
            page.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-live-1440-ja-ready.png"), full_page=True)
            ctx.close()

            ctx = browser.new_context(viewport={"width": 390, "height": 844}, locale="zh-TW", is_mobile=True, has_touch=True)
            page = ctx.new_page()
            page.on("pageerror", lambda e: console.append(("pageerror", str(e))))
            page.goto(base + "/consent/" + Q.replace("lang=ja", "lang=zh"), wait_until="networkidle")
            z = page.evaluate(STATE_JS)
            rec("라이브: zh 자동 인식/전환", z["lang"] == "zh", z["eyebrow"][:20] if z["eyebrow"] else "")
            ov = page.evaluate(OVERFLOW_JS)
            rec("라이브 390: 넘침 0", ov["docW"] <= ov["clientW"] and not ov["offenders"], ov)
            page.screenshot(path=os.path.join(SHOTS, f"{PREFIX}-live-390-zh-form.png"), full_page=True)
            ctx.close()

        browser.close()

    if srv:
        srv.shutdown()

    errs = [c for c in console if c[0] in ("error", "pageerror")]
    rec("콘솔·페이지 에러 0", len(errs) == 0, errs[:4])

    summary = {
        "mode": MODE,
        "url": url,
        "passed": sum(1 for r in results if r["ok"]),
        "failed": sum(1 for r in results if not r["ok"]),
        "results": results,
        "console": console[:10],
    }
    out = os.path.join(SHOTS, f"{PREFIX}-consent-{MODE}.json")
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(summary, fh, ensure_ascii=False, indent=2)
    print(f"\n{summary['passed']} passed / {summary['failed']} failed → {out}")
    return 0 if summary["failed"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())

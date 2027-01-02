#!/usr/bin/env python3
"""KAMF 2027-01-02 — 예약 휴무일 서버 방어 + 접수→사장님 승인→고객 반영 왕복 실측 (api.aidodo.kr 직접 HTTP).

· QA 전용 매장(qa-kamf-1220)과 QA 계정(.env)만 사용한다. 실고객 매장(서울식당)에는 예약 행을 만들지 않는다.
· 서울식당 휴무일(일)·브레이크타임 POST 는 서버가 409 로 거절하는지 확인한다(거절 시 저장 행 없음).
· 생성한 QA 테스트 예약은 검증 후 손님 취소(request-cancel)로 정리한다.
· 비밀번호·토큰·세션쿠키 값은 출력·저장하지 않는다.
"""
import json
import os
import sys
import time
from datetime import datetime, timedelta, timezone
import urllib.error
import urllib.request

API = "https://api.aidodo.kr"
ENV = "/workspace/work/kr-ax-cloud/.env"
STORE = "qa-kamf-1220"
ORIGIN = "https://kamf.aidodo.kr"
OUT = "/workspace/.tmp/kamf-booking-fix/qa_booking_api_roundtrip.json"
UA = "Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 QA-Booking-RT"


def read_env(path):
    vals = {}
    for line in open(path, encoding="utf-8"):
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        vals[k.strip()] = v.strip().strip('"').strip("'")
    return vals


def http(method, url, *, body=None, headers=None, timeout=30):
    h = {"accept": "application/json", "user-agent": UA}
    if headers:
        h.update(headers)
    data = None
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        h["content-type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=h, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read().decode("utf-8", "replace")
            hdrs = {k.lower(): v for k, v in r.headers.items()}
            status = r.status
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", "replace")
        hdrs = {k.lower(): v for k, v in e.headers.items()}
        status = e.code
    try:
        js = json.loads(raw) if raw else None
    except Exception:
        js = None
    return status, js, hdrs, raw[:400]


def http_text(url, *, headers=None, timeout=30):
    h = {"user-agent": UA}
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, headers=h, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")


class Session:
    def __init__(self, email, password, sb_url, anon_key):
        self.email = email
        self.password = password
        self.sb_url = sb_url.rstrip("/")
        self.anon_key = anon_key
        self.cookie = None

    def login(self):
        st, js, _, _ = http("POST", f"{self.sb_url}/auth/v1/token?grant_type=password",
                            body={"email": self.email, "password": self.password},
                            headers={"apikey": self.anon_key})
        if st != 200 or not js or not js.get("access_token"):
            raise RuntimeError(f"supabase login failed status={st}")
        access = js["access_token"]
        refresh = js.get("refresh_token") or ""
        st2, js2, hdrs2, _ = http("POST", f"{API}/v1/auth/session",
                                  body={"refresh_token": refresh, "site": "kamf", "label": "QA booking roundtrip"},
                                  headers={"authorization": f"Bearer {access}", "origin": ORIGIN})
        sc = hdrs2.get("set-cookie") or ""
        sid = None
        for part in sc.split(","):
            if "aidodo_sid=" in part:
                sid = part.split("aidodo_sid=", 1)[1].split(";", 1)[0].strip()
        if st2 not in (200, 201) or not sid:
            raise RuntimeError(f"auth/session failed status={st2}")
        self.cookie = "aidodo_sid=" + sid
        return st2

    def call(self, method, path, body=None):
        st, js, hdrs, _raw = http(method, API + path, body=body, headers={"cookie": self.cookie, "origin": ORIGIN})
        return st, js, hdrs

    def logout(self):
        return http("POST", f"{API}/v1/auth/logout", body={}, headers={"cookie": self.cookie, "origin": ORIGIN})


def main():
    E = read_env(ENV)
    owner_email = E.get("QA_KAMF_OWNER_EMAIL") or "qa-kamf-owner-1219@aidodo.kr"
    owner_pw = E.get("QA_KAMF_OWNER_PASSWORD", "")
    worker_email = E.get("QA_KAMF_WORKER_EMAIL") or "qa-kamf-worker-1220@aidodo.kr"
    if not owner_pw:
        raise SystemExit("QA password missing in .env")
    st, cfg, _, _ = http("GET", f"{API}/v1/account/config?site=kamf")
    sb_url = (cfg or {}).get("supabaseUrl") or ""
    anon_key = (cfg or {}).get("supabaseAnonKey") or ""
    if not sb_url or not anon_key:
        raise SystemExit("account config missing supabaseUrl/anonKey")

    R = {"at": time.strftime("%Y-%m-%d %H:%M:%S"), "store": STORE, "checks": [], "steps": {}}
    fails = []

    def check(name, ok, detail=""):
        R["checks"].append({"name": name, "ok": bool(ok), "detail": str(detail)[:700]})
        print(("PASS " if ok else "FAIL ") + name + (" — " + str(detail)[:260] if detail else ""))
        if not ok:
            fails.append(name)
        return bool(ok)

    owner = Session(owner_email, owner_pw, sb_url, anon_key)
    check("사장님 QA 로그인 → 세션 쿠키 발급", owner.login() in (200, 201), {"has_cookie": bool(owner.cookie)})
    st, js, _ = owner.call("GET", "/v1/kamf/crm/console/my-stores")
    stores = [(s or {}).get("store_key") for s in ((js or {}).get("stores") or [])]
    check("사장님 QA 신원: qa-kamf-1220 소유", st == 200 and stores == [STORE], {"status": st, "stores": stores})

    # ── A) 서울식당(공개) 서버 방어: 휴무일·브레이크타임은 409 로 거절되고 저장되지 않는다 ──
    KST = timezone(timedelta(hours=9))
    now_kst = datetime.now(KST)
    sun = now_kst.date()
    while sun.weekday() != 6 or sun <= now_kst.date():
        sun = sun + timedelta(days=1)
    sun_slot = f"{sun.isoformat()}T19:00:00+09:00"
    mon = sun + timedelta(days=1)
    break_slot = f"{mon.isoformat()}T15:00:00+09:00"
    # 서울식당 페이지가 쓰는 store_key 는 'seoul' (동의 프로필 booking_store_key)
    st, js, _, _ = http("POST", f"{API}/v1/kamf/bookings", body={
        "store_key": "seoul", "store_name": "서울식당", "slot_at": sun_slot, "party_size": 2,
        "guest_name": "[테스트] 휴무일 거절 확인", "guest_contact": worker_email,
        "note": "[테스트] 휴무일 409 확인 — 저장되면 안 됨", "idempotency_key": "qa-closed-check-" + sun.isoformat(),
    }, headers={"origin": ORIGIN})
    A1 = {"slot_at": sun_slot, "status": st, "error": (js or {}).get("error"), "message_ko": (js or {}).get("message_ko")}
    R["steps"]["seoul_closed_sunday"] = A1
    check("서울식당 일요일(휴무일) 예약 POST → 409 slot_closed_day", st == 409 and (js or {}).get("error") == "slot_closed_day", A1)

    st, js, _, _ = http("POST", f"{API}/v1/kamf/bookings", body={
        "store_key": "seoul", "store_name": "서울식당", "slot_at": break_slot, "party_size": 2,
        "guest_name": "[테스트] 브레이크타임 거절 확인", "guest_contact": worker_email,
        "note": "[테스트] 브레이크 409 확인 — 저장되면 안 됨", "idempotency_key": "qa-break-check-" + mon.isoformat(),
    }, headers={"origin": ORIGIN})
    A2 = {"slot_at": break_slot, "status": st, "error": (js or {}).get("error"), "message_ko": (js or {}).get("message_ko")}
    R["steps"]["seoul_break_time"] = A2
    check("서울식당 브레이크타임 예약 POST → 409 slot_break_time", st == 409 and (js or {}).get("error") == "slot_break_time", A2)

    # ── B) QA 매장 왕복: 접수 → 손님 조회 → 사장님함 노출 → 사장님 확정 → 손님 반영 → 손님 취소 정리 ──
    rt = {}
    R["steps"]["roundtrip"] = rt
    idem = "qa-booking-rt-" + str(int(time.time()))
    base_day = now_kst + timedelta(days=5)
    created = None
    for attempt in range(0, 5):
        d = (base_day + timedelta(days=attempt)).strftime("%Y-%m-%d")
        slot_try = d + "T11:00:00+09:00"
        st, js, _, _ = http("POST", f"{API}/v1/kamf/bookings", body={
            "store_key": STORE, "slot_at": slot_try, "party_size": 2,
            "guest_name": "[테스트] QA 예약 왕복", "guest_contact": worker_email,
            "note": "[테스트] 2027-01-02 휴무일 차단·확정 왕복 검증 — 종료 후 취소 정리",
            "idempotency_key": idem + f"-{attempt}", "lang": "ko",
        }, headers={"origin": ORIGIN})
        if st == 201 and (js or {}).get("receipt_no"):
            created = (st, js, slot_try)
            break
        rt.setdefault("create_attempts", []).append({"slot_at": slot_try, "status": st, "error": (js or {}).get("error")})
    if not created:
        check("QA 예약 생성 POST → 201", False, rt.get("create_attempts"))
        b_close = True
    else:
        st, js, slot_used = created
        code = js.get("receipt_no")
        gtok = js.get("guest_token") or ""
        cre = {"status": st, "receipt_no": code, "slot_at": slot_used,
               "status_field": js.get("status"), "core_status_key": js.get("core_status_key"),
               "core_status_label_ko": js.get("core_status_label_ko"), "negotiation_state": js.get("negotiation_state"),
               "status_label_ko": js.get("status_label_ko"), "message_ko": js.get("message_ko"),
               "has_guest_token": bool(gtok),
               "receipt_mail": {k: (js.get("receipt_mail") or {}).get(k) for k in ("sent", "status")} if isinstance(js.get("receipt_mail"), dict) else None,
               "owner_notify": {k: (js.get("owner_notify") or {}).get(k) for k in ("sent", "allowed", "skipped", "reason")} if isinstance(js.get("owner_notify"), dict) else None,
               "kakao_notify_consent": js.get("kakao_notify_consent")}
        rt["create"] = cre
        rt["receipt_no"] = code
        check("① 손님 예약 요청 POST → 201 · KMB 발급 · awaiting_approval/접수 상태",
              st == 201 and str(code).startswith("KMB-") and js.get("status") == "awaiting_approval" and js.get("core_status_key") == "received" and bool(gtok), cre)
        check("① 접수 응답 message_ko 에 '접수' 표현 포함", "접수" in str(js.get("message_ko") or ""), js.get("message_ko"))

        # 손님 상태 조회
        st, js, _, _ = http("GET", f"{API}/v1/kamf/bookings/{code}", headers={"origin": ORIGIN})
        g1 = {"status": st, "status_field": (js or {}).get("status"), "core_status_key": (js or {}).get("core_status_key"),
              "status_label_ko": (js or {}).get("status_label_ko"), "party_size": (js or {}).get("party_size"),
              "confirmed_at": (js or {}).get("confirmed_at"), "owner_reply": (js or {}).get("owner_reply")}
        rt["guest_get_after_create"] = g1
        check("② 손님 조회 → awaiting_approval · received · 아직 확정 아님",
              st == 200 and g1["status_field"] == "awaiting_approval" and g1["core_status_key"] == "received" and not g1["confirmed_at"] and not g1["owner_reply"], g1)

        # HTML 상태 페이지 (브라우저 Accept) — 접수 단계에「접수 대기」+ "확정은 매장 확인 후" 안내
        hst, html1 = http_text(f"{API}/v1/kamf/bookings/{code}", headers={"accept": "text/html", "origin": ORIGIN})
        rt["status_page_html_before"] = {"status": hst, "has_received_label": "접수 대기" in html1,
                                          "has_not_confirmed_notice": "접수만으로 확정되지 않습니다" in html1,
                                          "has_confirmed_headline": "확정" in html1}
        check("② 예약 상태 HTML(접수 단계) → 200 · 「접수 대기」+ 접수만으로 확정되지 않음 안내",
              hst == 200 and "접수 대기" in html1 and "접수만으로 확정되지 않습니다" in html1, rt["status_page_html_before"])

        # 사장님함 노출
        st, js, _ = owner.call("GET", f"/v1/kamf/owner/bookings?store_key={STORE}&limit=30")
        rows = (js or {}).get("bookings") or []
        found = next((r for r in rows if r.get("receipt_no") == code), None)
        ol = {"status": st, "found": bool(found), "negotiation_state": (found or {}).get("negotiation_state"),
              "party_size": (found or {}).get("party_size"), "status_public": (found or {}).get("status_public")}
        rt["owner_list_before"] = ol
        check("③ 사장님함 GET → 방금 접수 건 노출(pending_owner)",
              st == 200 and bool(found) and (found or {}).get("negotiation_state") == "pending_owner", ol)

        # 사장님 확정
        st, js, _ = owner.call("POST", f"/v1/kamf/owner/bookings/{code}/decide",
                               {"decision": "confirm", "owner_reply": "[테스트] 사장님 확인 완료 — 예약 확정"})
        dec = {"status": st, "ok": (js or {}).get("ok"), "status_field": (js or {}).get("status"),
               "core_status_key": (js or {}).get("core_status_key"), "negotiation_state": (js or {}).get("negotiation_state"),
               "message_ko": (js or {}).get("message_ko"), "action": (js or {}).get("action")}
        rt["owner_confirm"] = dec
        check("④ 사장님 승인 POST decide confirm → 200 · confirmed",
              st == 200 and dec["ok"] is True and (dec["core_status_key"] == "confirmed" or dec["status_field"] in ("confirmed", "approved")) and dec["negotiation_state"] == "confirmed", dec)

        # 손님 반영 확인
        st, js, _, _ = http("GET", f"{API}/v1/kamf/bookings/{code}", headers={"origin": ORIGIN})
        g2 = {"status": st, "status_field": (js or {}).get("status"), "core_status_key": (js or {}).get("core_status_key"),
              "status_label_ko": (js or {}).get("status_label_ko"), "negotiation_state": (js or {}).get("negotiation_state"),
              "status_label": (js or {}).get("status_label_ko"), "confirmed_at": (js or {}).get("confirmed_at"),
              "decided_at": (js or {}).get("decided_at"), "owner_reply": (js or {}).get("owner_reply")}
        rt["guest_get_after_confirm"] = g2
        check("⑤ 손님 조회 → confirmed · confirmed_at · 사장님 답장 반영",
              st == 200 and g2["status_field"] == "confirmed" and g2["core_status_key"] == "confirmed" and bool(g2["confirmed_at"])
              and (g2["owner_reply"] or "") == "[테스트] 사장님 확인 완료 — 예약 확정" and g2["status_label_ko"] == "확정", g2)

        # HTML 상태 페이지 (브라우저 Accept) — 확정 후 「확정」 머리글 + 사장님 답장
        hst, html2 = http_text(f"{API}/v1/kamf/bookings/{code}", headers={"accept": "text/html", "origin": ORIGIN})
        rt["status_page_html_after"] = {"status": hst, "has_confirmed": "확정" in html2,
                                         "has_owner_reply": "사장님 확인 완료" in html2,
                                         "no_received_headline": "접수 대기</" not in html2}
        check("⑤ 예약 상태 HTML(확정 후) → 200 · 「확정」 + 사장님 답장 반영",
              hst == 200 and "확정" in html2 and "사장님 확인 완료" in html2, rt["status_page_html_after"])

        # 손님 취소로 정리
        st, js, _, _ = http("POST", f"{API}/v1/kamf/bookings/{code}/request-cancel",
                            body={"guest_token": gtok, "reason": "[테스트] 2027-01-02 검증 종료 — 취소 정리"}, headers={"origin": ORIGIN})
        c1 = {"status": st, "ok": (js or {}).get("ok"), "negotiation_state": (js or {}).get("negotiation_state"),
              "core_status_key": (js or {}).get("core_status_key")}
        rt["guest_cancel"] = c1
        check("⑥ 정리: 손님 취소 request-cancel → 200 · cancelled", st == 200 and c1["ok"] is True and (c1["negotiation_state"] == "cancelled" or c1["core_status_key"] == "cancelled"), c1)

        st, js, _, _ = http("GET", f"{API}/v1/kamf/bookings/{code}", headers={"origin": ORIGIN})
        g3 = {"status": st, "status_field": (js or {}).get("status"), "core_status_key": (js or {}).get("core_status_key"),
              "negotiation_state": (js or {}).get("negotiation_state"), "status_label_ko": (js or {}).get("status_label_ko")}
        rt["guest_get_final"] = g3
        check("⑥ 최종 손님 조회 → cancelled · 취소 라벨", st == 200 and g3["core_status_key"] == "cancelled" and g3["negotiation_state"] == "cancelled", g3)

        st, js, _ = owner.call("GET", f"/v1/kamf/owner/bookings?store_key={STORE}&limit=30")
        rows = (js or {}).get("bookings") or []
        found3 = next((r for r in rows if r.get("receipt_no") == code), None)
        of = {"status": st, "found": bool(found3), "negotiation_state": (found3 or {}).get("negotiation_state"),
              "status_public": (found3 or {}).get("status_public"), "counts": (js or {}).get("counts")}
        rt["owner_list_final"] = of
        check("⑥ 사장님함에서도 cancelled 로 정리 확인", st == 200 and (found3 or {}).get("negotiation_state") == "cancelled", of)
        rt["cleanup"] = {"method": "guest request-cancel", "receipt_no": code, "final_state": (found3 or {}).get("negotiation_state"), "deleted": False}

    owner.logout()

    R["fails"] = fails
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(R, f, ensure_ascii=False, indent=1)
    print("SUMMARY", "PASS" if not fails else "FAIL", f"{len(R['checks']) - len(fails)}/{len(R['checks'])}", "fails=", fails)
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())

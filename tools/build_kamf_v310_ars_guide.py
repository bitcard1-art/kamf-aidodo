#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""/public/ars-guide/index.html builder — KAMF sw v310 (2027-01-02).

Output: work/kamf-aidodo/public/ars-guide/index.html
Content: 8 ARS call cards (tel: buttons) + translated step guides in 5 languages
(ko/en/vi/ja/zh) + honest timing note (8s example auto-advance, [Next step] manual).
Build-time guards:
  · 5 languages share the same 8 cards, same tel digits, same step counts
  · non-Korean dictionaries contain ZERO Hangul characters
  · no personal email / internal DB names / forbidden strings
  · tel hrefs must be digits only
"""
import json, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OUT = os.path.join(ROOT, "public", "ars-guide", "index.html")

TEL = ["142211", "03180416900", "15993900", "126", "15771000", "123", "182", "15885788"]
DISP = ["142-211", "031-8041-6900", "1599-3900", "126", "1577-1000", "123", "182", "1588-5788"]
IDS = ["tax", "water-ansan", "water-seoul", "nts", "nhis", "kepco", "police", "gas"]

HANGUL = re.compile(r"[\uac00-\ud7a3\u1100-\u11ff\u3130-\u318f]")
FORBIDDEN = ["bitcard1", "gmail.com", "supabase", "kamf_lookup", "service_role", "sk_live", "sb_secret"]

# ────────────────────────────────────────────────────────────────────────────
# CONTENT
# ────────────────────────────────────────────────────────────────────────────
T = {}

T["ko"] = {
    "docTitle": "ARS 전화 버튼 + 순서 번역 안내 — 공식 8개 번호 | KRSYS × 캄프 공공",
    "brand": "KRSYS × 캄프 공공",
    "backLink": "← 캄프 공공 안내로",
    "langAria": "언어 선택",
    "kicker": "ARS 전화 버튼 · 순서 번역",
    "h1": "안 내는 게 아니에요, 몰라서 못 내는 거예요",
    "lead": "전화 버튼을 누르면 휴대폰 전화 앱이 열립니다. 아래 순서를 내 언어로 보면서 실제 ARS 안내에 맞춰 [다음 단계]로 넘기세요. 입력과 결제 승인은 본인이 직접 합니다.",
    "bound": "본인 입력·결제 경계 — 수용가번호·주민등록번호·전자납부번호·카드번호는 본인이 직접 입력합니다. 캄프는 번호·메뉴·순서 번역만 안내하고 돈을 받지 않습니다(비수탁).",
    "timing": "예시 타이밍 — 휴대폰 전화 앱이 앞으로 오면 자동 진행이 멈추거나 실제 ARS 안내와 어긋날 수 있습니다. 실제 안내 속도에 맞춰 [다음 단계]로 넘기세요. 통화 중 음성을 듣거나 대신 버튼을 누르지 않습니다.",
    "timingTag": "예시 타이밍 · 8초 자동 진행",
    "stepHead": "순서 안내",
    "call": "📞 전화 걸기",
    "start": "▶ 순서 안내 시작",
    "next": "다음 단계",
    "reset": "처음부터",
    "statusReady": "아직 시작 전",
    "statusOn": "지금 {n}단계 / 전체 {t}단계",
    "badgeOk": "✓ 공식 확인",
    "badgePartial": "◐ 부분확인",
    "altCall": "📞 {label} {tel}",
    "dirLink": "지자체 ARS 번호표 보기 (지방세·상하수도 17개 시·도 · 도시가스 34개사) →",
    "arsLink": "상하수도 5단계 예시 보기 →",
    "footNote": "기준일 2027-01-02 · 번호·메뉴·운영시간은 공식 출처로 확인한 내용만 적었고, 확인되지 않은 메뉴는 미확인으로 표시했습니다. 캄프는 세금·요금을 대신 내거나 접수하지 않습니다(비수탁).",
    "footBrand": "KRSYS × 캄프 공공 · ARS 전화 버튼 + 순서 번역 안내 (2027-01-02) · 한국(KR) 우선 오픈",
    "cards": [
        {
            "badge": "ok",
            "title": "행정안전부 지방세입 ARS · 142-211",
            "sub": "서울시 제외 전국 공통 · 07:00 ~ 23:30 / 365일 · 서울시는 1599-3900",
            "steps": [
                "142-211에 전화를 겁니다 (본인 휴대폰으로 직접 다이얼). 서울시는 1599-3900입니다.",
                "보이는 ARS 또는 음성 ARS를 선택합니다.",
                "과세자료 조회 — 본인 주민등록번호 또는 전자납부번호를 직접 입력합니다 (캄프에는 입력하지 않음).",
                "금액·기한·세목을 확인합니다. 보이는 ARS는 납부할 항목을 선택하고, 음성 ARS는 세목별로 납부합니다.",
                "결제수단을 선택하고 본인 승인으로 결제합니다. (보이는 ARS: 신용카드·계좌이체·간편결제, 타인 카드 불가 / 음성 ARS: 신용카드, 타인 카드 가능)",
                "완료 안내를 확인하고 문자를 보관합니다. 납부 완료된 지방세는 결제수단과 관계없이 취소할 수 없습니다.",
            ],
            "notes": [
                "이용 가능: 지방세 · 세외수입 · 환경개선부담금 · 교통유발부담금 · 주정차위반과태료 · 상하수도요금 등 (운영 07:00 ~ 23:30 / 365일).",
                "법인 과세 건과 법인카드는 142-211 ARS로 납부할 수 없습니다.",
                "납부가 끝난 지방세는 결제수단과 관계없이 취소할 수 없습니다.",
                "문의: 정부민원안내콜센터 110 (24시간 365일).",
                "세부 지자체별 키패드 숫자는 지자체·시스템에 따라 다를 수 있어, 위 확인된 흐름대로 안내합니다.",
                "출처: 정부민원안내콜센터(www.110.go.kr) · 수원시 안내(www.suwon.go.kr, 2026-09-29 수정) · 위택스(www.wetax.go.kr)",
            ],
            "tel2": {"label": "문의 전화", "tel": "110"},
            "links": [
                {"label": "공식 웹 위택스 열기 →", "href": "https://www.wetax.go.kr"},
                {"label": "정부민원안내콜센터 110.go.kr", "href": "https://www.110.go.kr"},
                {"label": "수원시 누리집 suwon.go.kr", "href": "https://www.suwon.go.kr"},
            ],
        },
        {
            "badge": "ok",
            "title": "상하수도 요금 ARS (안산시) · 031-8041-6900",
            "sub": "2027-01-02 실제 통화 확인 · 안산시 수도사업소 요금 ARS",
            "steps": [
                "031-8041-6900에 전화를 겁니다 (본인 휴대폰으로 직접 다이얼).",
                "1번 — 개인정보 수집·이용에 동의합니다.",
                "1번 — 요금 조회·납부를 선택합니다.",
                "고지서에 적힌 수용가번호 17자리를 누르고 #을 누릅니다 (본인 직접 입력).",
                "안내되는 금액·기한을 확인하고, 결제는 ARS 안내에 따라 본인이 승인합니다.",
            ],
            "notes": [
                "실제 전화로 확인한 3단계: 1번(개인정보 동의) → 1번(요금 조회·납부) → 수용가번호 17자리 + # (2027-01-02 확인).",
                "상하수도 ARS는 지역마다 번호와 메뉴가 다릅니다. 다른 지역 번호는 아래 번호표에서 확인하세요.",
            ],
            "links": [
                {"label": "지역별 상하수도 ARS 번호표 보기 →", "href": "/public/ars-directory/?lang={lang}#water"},
            ],
        },
        {
            "badge": "ok",
            "title": "상하수도 요금 ARS (서울) · 1599-3900",
            "sub": "서울시 아리수 요금 ARS · 365일 24시간 · 상담 1566-3900",
            "steps": [
                "1599-3900에 전화를 겁니다 (서울시 지방세와 상하수도요금 공통 ARS 번호).",
                "음성 안내에 따라 상하수도 요금 메뉴를 선택합니다. (세부 메뉴 번호는 공식 확인 전이라 미확인)",
                "수용가번호를 본인 직접 입력합니다.",
                "금액·기한을 확인합니다.",
                "결제수단을 선택하고 본인 승인으로 결제합니다 (신용카드·신한은행 즉시출금).",
                "완료 안내를 확인하고 문자를 보관합니다.",
            ],
            "notes": [
                "365일 24시간 운영 · 상담 1566-3900 · 대표 02-120(수도 2번).",
                "1599-3900 ARS의 다국어 지원은 공식 확인이 없어 미확인입니다. 통역이 필요하면 120 다산콜센터 외국어 상담(02-120 → 9번)을 이용하세요.",
            ],
            "links": [
                {"label": "지역별 상하수도 ARS 번호표 보기 →", "href": "/public/ars-directory/?lang={lang}#water"},
            ],
        },
        {
            "badge": "ok",
            "title": "국세상담센터 (국세청) · 126",
            "sub": "평일 09:00 ~ 18:00 · 탈세제보 24시간 · 해외 +82-126 · 유료",
            "steps": [
                "126에 전화를 겁니다 (국번 없이, 유료).",
                "2번 — 세법상담.",
                "6번 — 법인세·국제조세.",
                "1번 — 법인세 (공식 순서 2 → 6 → 1).",
                "상담사와 통화합니다. (2-5는 근로장려금·자녀장려금이라 법인세가 아닙니다.)",
            ],
            "notes": [
                "법인세 상담 메뉴는 2 → 6 → 1로 공식 확인됐습니다. 국제조세는 2 → 6 → 2입니다.",
                "126 ARS 자체에는 외국어 메뉴가 없습니다(미확인). 영어 상담 +82-1588-0560, 그 외 언어는 법무부 1345 → 언어 선택 → 126 3자 통화.",
                "국세 고지·환급금 조회(7번)는 1544-9944로 연결되며 개인만 이용할 수 있습니다. 126·1544-9944 ARS의 신용카드 직접 결제는 미확인입니다.",
                "전화상담은 법적 효력이 있는 유권해석이 아닙니다.",
            ],
            "links": [
                {"label": "국세상담센터 전화상담 안내 열기 →", "href": "https://call.nts.go.kr/call/cm/cntnts/cntntsView.do?cntntsId=7041&mi=2074"},
            ],
        },
        {
            "badge": "ok",
            "title": "국민건강보험공단 (건강보험) · 1577-1000",
            "sub": "평일 09:00 ~ 18:00 · 유료 · 외국어 상담 6번",
            "steps": [
                "1577-1000에 전화를 겁니다 (전국 어디서나, 유료).",
                "6번 — 외국어 상담.",
                "언어 선택: 61 영어 · 62 중국어 · 63 베트남어 · 64 우즈벡어. (7번은 서식 팩스발송·조회이므로 외국어 상담이 아닙니다.)",
                "상담사와 통화합니다. 상담사 연결이 필요하면 0번 → 02(건강보험 자격 및 보험료 납부).",
            ],
            "notes": [
                "외국인 고객 상담 직통 033-811-2000 (1 영어 · 2 중국어 · 3 베트남어 · 4 우즈베크어, 평일 09:00 ~ 18:00).",
                "1577-1000 ARS에서 신용카드 결제는 공식 확인이 없어 미확인입니다. 가상계좌 발급은 3 → 311/312, 고지서 발급은 3 → 321~323입니다.",
            ],
            "tel2": {"label": "외국인 고객 상담 직통", "tel": "0338112000", "disp": "033-811-2000"},
            "links": [
                {"label": "건강보험공단 ARS 안내 열기 →", "href": "https://www.nhis.or.kr/nhis/etc/wbhaze01100m01.do"},
            ],
        },
        {
            "badge": "partial",
            "title": "한국전력공사 (한전) 전기요금 · 123",
            "sub": "연중무휴 24시간 ARS · 휴대전화는 지역번호 + 123 · 발신자 부담",
            "steps": [
                "123에 전화를 겁니다 (휴대전화는 지역번호 + 123, 예: 02-123).",
                "2번 — 요금조회 및 납부.",
                "1번 청구요금 조회 · 3번 신용카드 납부 · 4번 전용계좌 안내.",
                "영어 상담은 7번(English Speaker). 중국어·베트남어 ARS는 공식 근거가 없어 미확인입니다.",
            ],
            "notes": [
                "한전 홈페이지 서비스 점검(2026-12-31 18:00 ~ 2027-01-04 07:00)으로 공식 ARS 안내 원문을 직접 확인하지 못했습니다. 위 메뉴는 공식 표를 인용한 2차 자료 교차 확인(부분확인)이며, 2027-01-04 07:00 점검 종료 후 세부 재확인 예정입니다.",
                "카드 납부 가능 대상: 주택용(아파트 포함) · 주거용 심야전력 · 계약전력 20kW 이하 고객. 자동납부 할인은 적용되지 않습니다.",
                "결제 완료 방식(통화 중 카드 입력 또는 문자 링크)은 미확인입니다.",
            ],
            "links": [
                {"label": "한전 고객센터 안내 열기 →", "href": "https://www.kepcocsc.co.kr/ft/pa/pa01/list.do"},
            ],
        },
        {
            "badge": "partial",
            "title": "경찰청 민원콜센터 (과태료·민원) · 182",
            "sub": "상담 평일 09:00 ~ 18:00 · 교통조회 ARS 365일 24시간 · 해외 +82-182",
            "steps": [
                "182에 전화를 겁니다 (유료). 긴급 범죄신고는 112입니다.",
                "안내에 따라 교통 과태료·민원 조회를 선택합니다. (182 ARS의 현행 메뉴 번호는 공식 확인이 없어 미확인입니다.)",
                "본인 인증 후 과태료 내역을 안내받고 가상계좌를 받습니다.",
                "납부는 이파인(eFINE)에서 하거나 받은 가상계좌로 합니다. (182 ARS 카드 결제 여부는 미확인)",
            ],
            "notes": [
                "과태료 사전납부 20% 감경은 조건부입니다 — 의견제출 기한 내 자진납부이고, 도로교통법 시행규칙 별표 39에 열거된 위반(20km/h 이하 과속·주정차 등)에만 적용됩니다. 신호위반·20km/h 초과 과속은 감경이 없습니다.",
                "범칙금은 납부통고서를 받은 날부터 10일 이내에 내세요. 지나면 다음 날부터 20일 이내에 20%를 더한 금액을 냅니다.",
                "182 외국어 ARS·통역은 미확인입니다. 통역이 필요하면 관광통역 1330 · 다누리 1577-1366 · 법무부 1345를 이용하세요.",
                "지자체 주정차 과태료는 182가 아니라 위택스 142-211(서울 제외) 또는 서울 1599-3900입니다.",
            ],
            "links": [
                {"label": "이파인 교통민원24 열기 →", "href": "https://www.efine.go.kr/main/main.do"},
            ],
        },
        {
            "badge": "partial",
            "title": "도시가스 ARS (서울도시가스 예시) · 1588-5788",
            "sub": "지역마다 도시가스 회사와 ARS 번호가 다릅니다 · 예시: 서울도시가스",
            "steps": [
                "1588-5788에 전화를 겁니다 (서울도시가스 예시 — 다른 지역은 내 지역 도시가스사 번호로 거세요).",
                "음성 안내를 듣고 요금 조회·납부 메뉴를 선택합니다. (메뉴 번호는 회사·시스템마다 다르며, ARS 2번은 공식 확인 전이라 미확인입니다.)",
                "고객번호 등 본인 정보를 직접 입력합니다.",
                "금액·기한을 확인하고 결제·승인은 본인이 합니다.",
            ],
            "notes": [
                "도시가스는 지역마다 회사와 ARS 번호·메뉴가 다릅니다. 아래 번호표에서 내 지역 도시가스사를 확인하세요.",
                "가스 사고·누출 신고는 각 회사의 긴급 번호로 하세요(번호표에 회사별 긴급 번호 표시).",
            ],
            "links": [
                {"label": "도시가스 34개사 번호표 보기 →", "href": "/public/ars-directory/?lang={lang}#gas"},
            ],
        },
    ],
}

T["en"] = {
    "docTitle": "ARS call buttons + step-by-step translated guide — 8 official numbers | KRSYS × KAMF Public",
    "brand": "KRSYS × KAMF Public",
    "backLink": "← KAMF Public guide",
    "langAria": "Choose language",
    "kicker": "ARS call buttons · translated steps",
    "h1": "It’s not that they won’t pay — they can’t because they didn’t know how",
    "lead": "Tap a call button and your phone’s dialer opens. Read the steps below in your language and tap [Next step] to follow the real ARS announcement. You enter your own details and approve any payment yourself.",
    "bound": "Your input, your payment — you enter the customer number, resident registration number, e-payment number and card number yourself. KAMF only explains the numbers, menus and step order and never takes money (non-custodial).",
    "timing": "Example timing — when the phone dialer comes to the front, automatic advance may pause or drift from the real ARS announcement. Tap [Next step] to match the real pace. This page does not listen to the call or press buttons for you.",
    "timingTag": "Example timing · auto-advance every 8 s",
    "stepHead": "Step guide",
    "call": "📞 Call",
    "start": "▶ Start step guide",
    "next": "Next step",
    "reset": "Restart",
    "statusReady": "Not started yet",
    "statusOn": "Step {n} of {t}",
    "badgeOk": "✓ Officially confirmed",
    "badgePartial": "◐ Partly confirmed",
    "altCall": "📞 {label} {tel}",
    "dirLink": "See the local-government ARS list (local tax & water for 17 provinces/cities · 34 city-gas suppliers) →",
    "arsLink": "See the 5-step water ARS example →",
    "footNote": "As of 2027-01-02 · Only numbers, menus and hours confirmed from official sources are listed; unconfirmed menus are marked “Not confirmed”. KAMF never pays or files anything on your behalf (non-custodial).",
    "footBrand": "KRSYS × KAMF Public · ARS call buttons + translated step guide (2027-01-02) · Korea (KR) first",
    "cards": [
        {
            "badge": "ok",
            "title": "Ministry of the Interior and Safety — Local Tax Revenue ARS · 142-211",
            "sub": "Nationwide except Seoul · 07:00–23:30 / 365 days · Seoul: 1599-3900",
            "steps": [
                "Dial 142-211 from your own mobile phone. In Seoul, dial 1599-3900.",
                "Choose Visual ARS or Voice ARS.",
                "Tax record lookup — enter your own resident registration number or e-payment number (never enter it in KAMF).",
                "Check the amount, due date and tax item. Visual ARS lets you pick the item to pay; Voice ARS goes item by item.",
                "Choose the payment method and approve it yourself. (Visual ARS: credit card, bank transfer, easy pay — no one else’s card / Voice ARS: credit card, another person’s card allowed)",
                "Confirm completion and keep the text message. A local tax already paid cannot be cancelled regardless of the payment method.",
            ],
            "notes": [
                "Available for: local tax · non-tax revenue · environmental improvement charge · traffic congestion charge · parking violation fine · water & sewer charges, etc. (07:00–23:30 / 365 days).",
                "Corporate tax assessments and corporate cards cannot be paid through the 142-211 ARS.",
                "A local tax already paid cannot be cancelled regardless of the payment method.",
                "Questions: Government Civil Service Call Center 110 (24 hours / 365 days).",
                "Keypad numbers for a specific municipality may differ by local government or system, so this guide follows the confirmed flow above.",
                "Sources: Government Civil Service Call Center (www.110.go.kr) · Suwon City guide (www.suwon.go.kr, updated 2026-09-29) · Wetax (www.wetax.go.kr)",
            ],
            "tel2": {"label": "Inquiries", "tel": "110"},
            "links": [
                {"label": "Open the official Wetax site →", "href": "https://www.wetax.go.kr"},
                {"label": "Government Civil Service Call Center 110.go.kr", "href": "https://www.110.go.kr"},
                {"label": "Suwon City website suwon.go.kr", "href": "https://www.suwon.go.kr"},
            ],
        },
        {
            "badge": "ok",
            "title": "Water & sewer bill ARS (Ansan) · 031-8041-6900",
            "sub": "Confirmed by an actual call on 2027-01-02 · Ansan City waterworks billing ARS",
            "steps": [
                "Dial 031-8041-6900 from your own mobile phone.",
                "Press 1 — agree to the collection and use of personal information.",
                "Press 1 — bill lookup & payment.",
                "Enter the 17-digit customer number from your bill, then press # (you enter it yourself).",
                "Check the amount and due date announced, and approve the payment yourself following the ARS instructions.",
            ],
            "notes": [
                "3 steps confirmed by an actual call: 1 (privacy consent) → 1 (bill lookup & payment) → 17-digit customer number + # (confirmed 2027-01-02).",
                "Water ARS numbers and menus differ by region. Check the list below for other regions.",
            ],
            "links": [
                {"label": "See the water ARS list by region →", "href": "/public/ars-directory/?lang={lang}#water"},
            ],
        },
        {
            "badge": "ok",
            "title": "Water & sewer bill ARS (Seoul) · 1599-3900",
            "sub": "Seoul Arisu water bill ARS · 24 hours / 365 days · Help 1566-3900",
            "steps": [
                "Dial 1599-3900 (the shared ARS number for Seoul local tax and water & sewer bills).",
                "Follow the voice menu to choose water & sewer charges. (The detailed menu numbers are not confirmed yet — unconfirmed.)",
                "Enter your customer number yourself.",
                "Check the amount and due date.",
                "Choose the payment method and approve it yourself (credit card or Shinhan Bank instant debit).",
                "Confirm completion and keep the text message.",
            ],
            "notes": [
                "24 hours / 365 days · Help 1566-3900 · Main line 02-120 (press 2 for water).",
                "Multilingual support on the 1599-3900 ARS is not confirmed. For interpretation, use the 120 Dasan Call Center foreign-language service (02-120 → 9).",
            ],
            "links": [
                {"label": "See the water ARS list by region →", "href": "/public/ars-directory/?lang={lang}#water"},
            ],
        },
        {
            "badge": "ok",
            "title": "National Tax Service Call Center · 126",
            "sub": "Weekdays 09:00–18:00 · Tax evasion reports 24 h · From abroad +82-126 · Toll call",
            "steps": [
                "Dial 126 (no area code, toll call).",
                "Press 2 — tax law consultation.",
                "Press 6 — corporate tax & international tax.",
                "Press 1 — corporate tax (confirmed official path 2 → 6 → 1).",
                "Talk to the counselor. (2-5 is the Earned Income Tax Credit / Child Tax Credit, not corporate tax.)",
            ],
            "notes": [
                "The corporate tax consultation menu is officially confirmed as 2 → 6 → 1. International tax is 2 → 6 → 2.",
                "The 126 ARS itself has no foreign-language menu (not confirmed). English line +82-1588-0560; for other languages, call Ministry of Justice 1345 → choose language → three-way call with 126.",
                "National tax notice & refund lookup (7) is transferred to 1544-9944 and is for individuals only. Direct card payment on the 126 / 1544-9944 ARS is not confirmed.",
                "Phone consultation is not a legally binding interpretation.",
            ],
            "links": [
                {"label": "Open the NTS phone consultation guide →", "href": "https://call.nts.go.kr/call/cm/cntnts/cntntsView.do?cntntsId=7041&mi=2074"},
            ],
        },
        {
            "badge": "ok",
            "title": "National Health Insurance Service (health insurance) · 1577-1000",
            "sub": "Weekdays 09:00–18:00 · Toll call · Foreign-language menu 6",
            "steps": [
                "Dial 1577-1000 (anywhere in Korea, toll call).",
                "Press 6 — foreign-language consultation.",
                "Choose your language: 61 English · 62 Chinese · 63 Vietnamese · 64 Uzbek. (7 is fax form sending & lookup, not foreign-language consultation.)",
                "Talk to the counselor. For a human agent, press 0 → 02 (health insurance eligibility & premium payment).",
            ],
            "notes": [
                "Direct line for foreign customers: 033-811-2000 (1 English · 2 Chinese · 3 Vietnamese · 4 Uzbek, weekdays 09:00–18:00).",
                "Card payment on the 1577-1000 ARS is not confirmed. Virtual account issue is 3 → 311/312; bill issue is 3 → 321–323.",
            ],
            "tel2": {"label": "Foreign customer direct line", "tel": "0338112000", "disp": "033-811-2000"},
            "links": [
                {"label": "Open the NHIS ARS guide →", "href": "https://www.nhis.or.kr/nhis/etc/wbhaze01100m01.do"},
            ],
        },
        {
            "badge": "partial",
            "title": "KEPCO (Korea Electric Power) electricity bill · 123",
            "sub": "24-hour ARS, all year · From a mobile: area code + 123 · Caller pays",
            "steps": [
                "Dial 123 (from a mobile: area code + 123, e.g. 02-123).",
                "Press 2 — bill lookup & payment.",
                "1 bill lookup · 3 credit card payment · 4 dedicated account info.",
                "For English consultation press 7 (English Speaker). Chinese / Vietnamese ARS is not confirmed.",
            ],
            "notes": [
                "KEPCO’s website is under maintenance (2026-12-31 18:00 – 2027-01-04 07:00), so the official ARS page could not be read directly. The menus above come from cross-checked secondary sources citing the official table (partly confirmed) and will be re-checked after 07:00 on 2027-01-04.",
                "Card payment is available for residential customers (including apartments), residential night-rate customers, and customers with contracted power of 20 kW or less. The automatic payment discount does not apply.",
                "How the payment completes (card entry during the call or an SMS link) is not confirmed.",
            ],
            "links": [
                {"label": "Open the KEPCO customer center guide →", "href": "https://www.kepcocsc.co.kr/ft/pa/pa01/list.do"},
            ],
        },
        {
            "badge": "partial",
            "title": "Korean National Police Agency call center (fines & civil complaints) · 182",
            "sub": "Consultation weekdays 09:00–18:00 · Traffic lookup ARS 24 h / 365 days · From abroad +82-182",
            "steps": [
                "Dial 182 (toll call). For an emergency crime, dial 112.",
                "Follow the announcement to choose traffic fines / civil complaint lookup. (The current 182 ARS menu numbers are not officially published — unconfirmed.)",
                "After identity verification, hear your fine details and receive a virtual account.",
                "Pay via eFINE or the virtual account you were given. (Card payment on the 182 ARS is not confirmed.)",
            ],
            "notes": [
                "The 20% early-payment discount on fines is conditional — you must pay within the deadline for objections and only for violations listed in Annex 39 of the Road Traffic Act Enforcement Rules (speeding of 20 km/h or less, parking, etc.). Red-light running and speeding over 20 km/h get no discount.",
                "Pay penalty notices within 10 days of receiving the notice. After that, you have 20 days from the next day to pay 20% more.",
                "Interpretation on 182 is not confirmed. For interpretation, use Tourist Interpretation 1330 · Danuri 1577-1366 · Ministry of Justice 1345.",
                "Parking fines issued by local governments are not handled by 182 — use Wetax 142-211 (outside Seoul) or Seoul 1599-3900.",
            ],
            "links": [
                {"label": "Open eFINE (traffic civil complaints) →", "href": "https://www.efine.go.kr/main/main.do"},
            ],
        },
        {
            "badge": "partial",
            "title": "City gas ARS (Seoul City Gas example) · 1588-5788",
            "sub": "City gas companies and ARS numbers differ by region · Example: Seoul City Gas",
            "steps": [
                "Dial 1588-5788 (Seoul City Gas example — in another region, dial your local city gas company).",
                "Listen to the voice menu and choose bill lookup / payment. (Menu numbers vary by company and system; ARS option 2 is not confirmed.)",
                "Enter your own details, such as your customer number.",
                "Check the amount and due date, and make and approve the payment yourself.",
            ],
            "notes": [
                "City gas companies and their ARS numbers and menus differ by region. Find your local company in the list below.",
                "For a gas accident or leak, call each company’s emergency number (shown in the list).",
            ],
            "links": [
                {"label": "See the 34 city-gas supplier list →", "href": "/public/ars-directory/?lang={lang}#gas"},
            ],
        },
    ],
}

T["vi"] = {
    "docTitle": "Nút gọi ARS + hướng dẫn dịch từng bước — 8 số chính thức | KRSYS × KAMF Public",
    "brand": "KRSYS × KAMF Public",
    "backLink": "← KAMF Public",
    "langAria": "Chọn ngôn ngữ",
    "kicker": "Nút gọi ARS · dịch thứ tự bước",
    "h1": "Không phải họ không chịu nộp — mà vì không biết nên không nộp được",
    "lead": "Nhấn nút gọi để mở ứng dụng điện thoại. Đọc các bước bên dưới bằng ngôn ngữ của bạn và nhấn [Bước tiếp] theo đúng tốc độ thông báo ARS thật. Bạn tự nhập thông tin và tự phê duyệt thanh toán.",
    "bound": "Giới hạn nhập liệu và thanh toán — mã khách hàng, số đăng ký cư dân, mã nộp thuế điện tử và số thẻ do chính bạn nhập. KAMF chỉ hướng dẫn số điện thoại, menu và thứ tự bước, không thu tiền (không giữ tiền).",
    "timing": "Thời gian chỉ là ví dụ — khi ứng dụng điện thoại hiện lên trước, tiến trình tự động có thể dừng hoặc lệch so với thông báo ARS thật. Hãy nhấn [Bước tiếp] cho khớp. Trang này không nghe cuộc gọi và không bấm nút thay bạn.",
    "timingTag": "Thời gian ví dụ · tự chuyển mỗi 8 giây",
    "stepHead": "Hướng dẫn từng bước",
    "call": "📞 Gọi",
    "start": "▶ Bắt đầu hướng dẫn",
    "next": "Bước tiếp",
    "reset": "Từ đầu",
    "statusReady": "Chưa bắt đầu",
    "statusOn": "Bước {n} / {t}",
    "badgeOk": "✓ Đã xác nhận chính thức",
    "badgePartial": "◐ Xác nhận một phần",
    "altCall": "📞 {label} {tel}",
    "dirLink": "Xem danh sách ARS địa phương (thuế địa phương & nước 17 tỉnh/thành · 34 công ty gas đô thị) →",
    "arsLink": "Xem ví dụ ARS nước 5 bước →",
    "footNote": "Cập nhật 2027-01-02 · Chỉ ghi số, menu và giờ đã xác nhận từ nguồn chính thức; menu chưa xác nhận được ghi “Chưa xác nhận”. KAMF không nộp hay thanh toán thay bạn (không giữ tiền).",
    "footBrand": "KRSYS × KAMF Public · Nút gọi ARS + hướng dẫn dịch từng bước (2027-01-02) · Hàn Quốc (KR) trước",
    "cards": [
        {
            "badge": "ok",
            "title": "ARS thu thuế địa phương — Bộ Hành chính và An toàn · 142-211",
            "sub": "Toàn quốc trừ Seoul · 07:00–23:30 / 365 ngày · Seoul: 1599-3900",
            "steps": [
                "Gọi 142-211 từ điện thoại của chính bạn. Ở Seoul, gọi 1599-3900.",
                "Chọn ARS hiển thị (Visual ARS) hoặc ARS bằng giọng nói (Voice ARS).",
                "Tra cứu hồ sơ thuế — tự nhập số đăng ký cư dân hoặc mã nộp thuế điện tử của bạn (không nhập vào KAMF).",
                "Kiểm tra số tiền, hạn nộp và loại thuế. Visual ARS chọn khoản cần nộp; Voice ARS nộp theo từng loại thuế.",
                "Chọn phương thức thanh toán và tự phê duyệt. (Visual ARS: thẻ tín dụng, chuyển khoản ngân hàng, ví điện tử — không dùng thẻ người khác / Voice ARS: thẻ tín dụng, dùng thẻ người khác được)",
                "Xác nhận hoàn tất và giữ tin nhắn. Thuế địa phương đã nộp xong thì không thể hủy bỏ, bất kể phương thức thanh toán.",
            ],
            "notes": [
                "Áp dụng cho: thuế địa phương · nguồn thu ngoài thuế · phí cải thiện môi trường · phí ùn tắc giao thông · phạt đỗ xe · tiền nước, v.v. (07:00–23:30 / 365 ngày).",
                "Hồ sơ thuế doanh nghiệp và thẻ doanh nghiệp không thể nộp qua ARS 142-211.",
                "Thuế địa phương đã nộp xong không thể hủy bỏ, bất kể phương thức thanh toán.",
                "Hỏi đáp: Tổng đài hướng dẫn dịch vụ công dân 110 (24 giờ / 365 ngày).",
                "Các phím số cụ thể có thể khác nhau theo từng địa phương hoặc hệ thống, nên hướng dẫn này theo đúng luồng đã xác nhận ở trên.",
                "Nguồn: Tổng đài hướng dẫn dịch vụ công dân (www.110.go.kr) · Hướng dẫn của thành phố Suwon (www.suwon.go.kr, cập nhật 2026-09-29) · Wetax (www.wetax.go.kr)",
            ],
            "tel2": {"label": "Hỏi đáp", "tel": "110"},
            "links": [
                {"label": "Mở trang Wetax chính thức →", "href": "https://www.wetax.go.kr"},
                {"label": "Tổng đài 110.go.kr", "href": "https://www.110.go.kr"},
                {"label": "Trang thành phố Suwon suwon.go.kr", "href": "https://www.suwon.go.kr"},
            ],
        },
        {
            "badge": "ok",
            "title": "ARS tiền nước (Ansan) · 031-8041-6900",
            "sub": "Xác nhận qua cuộc gọi thật ngày 2027-01-02 · ARS thu tiền nước của thành phố Ansan",
            "steps": [
                "Gọi 031-8041-6900 từ điện thoại của chính bạn.",
                "Nhấn 1 — đồng ý thu thập và sử dụng thông tin cá nhân.",
                "Nhấn 1 — tra cứu và thanh toán tiền nước.",
                "Nhập mã khách hàng 17 số ghi trên hóa đơn rồi nhấn # (tự nhập).",
                "Kiểm tra số tiền và hạn nộp được thông báo, rồi tự phê duyệt thanh toán theo hướng dẫn của ARS.",
            ],
            "notes": [
                "3 bước xác nhận qua cuộc gọi thật: 1 (đồng ý thông tin cá nhân) → 1 (tra cứu · thanh toán) → mã khách hàng 17 số + # (xác nhận 2027-01-02).",
                "Số và menu ARS nước khác nhau theo từng khu vực. Xem danh sách bên dưới cho khu vực khác.",
            ],
            "links": [
                {"label": "Xem danh sách ARS nước theo khu vực →", "href": "/public/ars-directory/?lang={lang}#water"},
            ],
        },
        {
            "badge": "ok",
            "title": "ARS tiền nước (Seoul) · 1599-3900",
            "sub": "ARS tiền nước Arisu Seoul · 24 giờ / 365 ngày · Hỗ trợ 1566-3900",
            "steps": [
                "Gọi 1599-3900 (số ARS dùng chung cho thuế địa phương và tiền nước của Seoul).",
                "Nghe hướng dẫn để chọn mục tiền nước. (Số menu chi tiết chưa được xác nhận — chưa xác nhận.)",
                "Tự nhập mã khách hàng.",
                "Kiểm tra số tiền và hạn nộp.",
                "Chọn phương thức thanh toán và tự phê duyệt (thẻ tín dụng hoặc trích nợ tức thì ngân hàng Shinhan).",
                "Xác nhận hoàn tất và giữ tin nhắn.",
            ],
            "notes": [
                "Hoạt động 24 giờ / 365 ngày · Hỗ trợ 1566-3900 · Tổng đài 02-120 (nhấn 2 cho nước).",
                "Hỗ trợ đa ngôn ngữ trên ARS 1599-3900 chưa được xác nhận. Cần phiên dịch, hãy dùng dịch vụ ngoại ngữ của Trung tâm 120 Dasan (02-120 → 9).",
            ],
            "links": [
                {"label": "Xem danh sách ARS nước theo khu vực →", "href": "/public/ars-directory/?lang={lang}#water"},
            ],
        },
        {
            "badge": "ok",
            "title": "Trung tâm tư vấn thuế quốc gia (NTS) · 126",
            "sub": "Thứ Hai–Thứ Sáu 09:00–18:00 · Tố giác trốn thuế 24 giờ · Từ nước ngoài +82-126 · Có thu phí",
            "steps": [
                "Gọi 126 (không cần mã vùng, có thu phí).",
                "Nhấn 2 — tư vấn pháp luật thuế.",
                "Nhấn 6 — thuế doanh nghiệp & thuế quốc tế.",
                "Nhấn 1 — thuế doanh nghiệp (luồng chính thức xác nhận 2 → 6 → 1).",
                "Trao đổi với tư vấn viên. (2-5 là trợ cấp khuyến khích việc làm và trợ cấp trẻ em, không phải thuế doanh nghiệp.)",
            ],
            "notes": [
                "Menu tư vấn thuế doanh nghiệp đã được xác nhận chính thức là 2 → 6 → 1. Thuế quốc tế là 2 → 6 → 2.",
                "ARS 126 không có menu ngoại ngữ (chưa xác nhận). Đường dây tiếng Anh +82-1588-0560; ngôn ngữ khác gọi Bộ Tư pháp 1345 → chọn ngôn ngữ → cuộc gọi 3 bên với 126.",
                "Mục tra cứu thông báo và hoàn thuế quốc gia (7) được chuyển sang 1544-9944 và chỉ dùng cho cá nhân. Thanh toán bằng thẻ trực tiếp trên ARS 126 / 1544-9944 chưa được xác nhận.",
                "Tư vấn qua điện thoại không có giá trị giải thích pháp lý ràng buộc.",
            ],
            "links": [
                {"label": "Mở hướng dẫn tư vấn qua điện thoại của NTS →", "href": "https://call.nts.go.kr/call/cm/cntnts/cntntsView.do?cntntsId=7041&mi=2074"},
            ],
        },
        {
            "badge": "ok",
            "title": "Bảo hiểm y tế quốc gia (NHIS) · 1577-1000",
            "sub": "Thứ Hai–Thứ Sáu 09:00–18:00 · Có thu phí · Menu ngoại ngữ số 6",
            "steps": [
                "Gọi 1577-1000 (mọi nơi tại Hàn Quốc, có thu phí).",
                "Nhấn 6 — tư vấn bằng ngoại ngữ.",
                "Chọn ngôn ngữ: 61 tiếng Anh · 62 tiếng Trung · 63 tiếng Việt · 64 tiếng Uzbek. (7 là gửi và tra cứu biểu mẫu qua fax, không phải tư vấn ngoại ngữ.)",
                "Trao đổi với tư vấn viên. Cần gặp nhân viên, nhấn 0 → 02 (điều kiện và đóng phí bảo hiểm y tế).",
            ],
            "notes": [
                "Đường dây trực tiếp cho khách nước ngoài: 033-811-2000 (1 tiếng Anh · 2 tiếng Trung · 3 tiếng Việt · 4 tiếng Uzbek, Thứ Hai–Thứ Sáu 09:00–18:00).",
                "Thanh toán bằng thẻ trên ARS 1577-1000 chưa được xác nhận. Cấp tài khoản ảo: 3 → 311/312; cấp hóa đơn: 3 → 321–323.",
            ],
            "tel2": {"label": "Đường dây trực tiếp khách nước ngoài", "tel": "0338112000", "disp": "033-811-2000"},
            "links": [
                {"label": "Mở hướng dẫn ARS của NHIS →", "href": "https://www.nhis.or.kr/nhis/etc/wbhaze01100m01.do"},
            ],
        },
        {
            "badge": "partial",
            "title": "Tập đoàn điện lực Hàn Quốc (KEPCO) — tiền điện · 123",
            "sub": "ARS 24 giờ, cả năm · Từ điện thoại di động: mã vùng + 123 · Người gọi trả phí",
            "steps": [
                "Gọi 123 (từ điện thoại di động: mã vùng + 123, ví dụ 02-123).",
                "Nhấn 2 — tra cứu và thanh toán tiền điện.",
                "1 tra cứu hóa đơn · 3 thanh toán bằng thẻ tín dụng · 4 thông tin tài khoản riêng.",
                "Cần tư vấn tiếng Anh, nhấn 7 (English Speaker). ARS tiếng Trung / tiếng Việt chưa có căn cứ chính thức — chưa xác nhận.",
            ],
            "notes": [
                "Trang web của KEPCO đang bảo trì (2026-12-31 18:00 – 2027-01-04 07:00) nên chưa đọc trực tiếp được trang ARS chính thức. Các menu trên là từ tài liệu thứ cấp trích bảng chính thức đã đối chiếu (xác nhận một phần) và sẽ kiểm tra lại sau 07:00 ngày 2027-01-04.",
                "Đối tượng được trả bằng thẻ: khách hộ gia đình (kể cả chung cư), khách điện giá đêm cho hộ ở, khách có công suất hợp đồng từ 20 kW trở xuống. Không áp dụng giảm giá trả tự động.",
                "Hình thức hoàn tất thanh toán (nhập thẻ trong cuộc gọi hay nhận liên kết tin nhắn) chưa được xác nhận.",
            ],
            "links": [
                {"label": "Mở hướng dẫn trung tâm khách hàng KEPCO →", "href": "https://www.kepcocsc.co.kr/ft/pa/pa01/list.do"},
            ],
        },
        {
            "badge": "partial",
            "title": "Tổng đài dân sự của Cảnh sát Quốc gia (tiền phạt · kiến nghị) · 182",
            "sub": "Tư vấn Thứ Hai–Thứ Sáu 09:00–18:00 · ARS tra cứu giao thông 24 giờ / 365 ngày · Từ nước ngoài +82-182",
            "steps": [
                "Gọi 182 (có thu phí). Trường hợp phạm tội khẩn cấp, gọi 112.",
                "Nghe hướng dẫn để chọn tra cứu tiền phạt giao thông / kiến nghị dân sự. (Số menu ARS 182 hiện hành không có công bố chính thức — chưa xác nhận.)",
                "Sau khi xác minh danh tính, nghe chi tiết tiền phạt và nhận số tài khoản ảo.",
                "Nộp qua eFINE hoặc tài khoản ảo được cấp. (Thanh toán bằng thẻ trên ARS 182 chưa được xác nhận.)",
            ],
            "notes": [
                "Giảm 20% khi nộp phạt sớm là có điều kiện — phải tự nộp trong thời hạn giải trình và chỉ với vi phạm liệt kê trong Phụ lục 39 Quy tắc thi hành Luật Giao thông đường bộ (quá tốc độ từ 20 km/h trở xuống, đỗ xe, v.v.). Vượt đèn đỏ và quá tốc độ trên 20 km/h không được giảm.",
                "Nộp tiền phạt trong vòng 10 ngày kể từ ngày nhận thông báo. Quá hạn, có 20 ngày kể từ ngày hôm sau để nộp thêm 20%.",
                "Phiên dịch trên 182 chưa được xác nhận. Cần phiên dịch, hãy dùng 1330 · Danuri 1577-1366 · Bộ Tư pháp 1345.",
                "Tiền phạt đỗ xe do địa phương cấp không do 182 xử lý — dùng Wetax 142-211 (ngoài Seoul) hoặc Seoul 1599-3900.",
            ],
            "links": [
                {"label": "Mở eFINE (khiếu nại giao thông) →", "href": "https://www.efine.go.kr/main/main.do"},
            ],
        },
        {
            "badge": "partial",
            "title": "ARS gas đô thị (ví dụ Seoul City Gas) · 1588-5788",
            "sub": "Công ty gas và số ARS khác nhau theo khu vực · Ví dụ: Seoul City Gas",
            "steps": [
                "Gọi 1588-5788 (ví dụ Seoul City Gas — khu vực khác hãy gọi công ty gas địa phương của bạn).",
                "Nghe hướng dẫn và chọn tra cứu / thanh toán tiền gas. (Số menu khác nhau theo công ty và hệ thống; mục 2 trên ARS chưa được xác nhận.)",
                "Tự nhập thông tin của bạn, ví dụ mã khách hàng.",
                "Kiểm tra số tiền và hạn nộp, tự thanh toán và phê duyệt.",
            ],
            "notes": [
                "Công ty gas, số ARS và menu khác nhau theo từng khu vực. Tìm công ty của bạn trong danh sách bên dưới.",
                "Tai nạn hoặc rò rỉ gas, hãy gọi số khẩn cấp của từng công ty (có trong danh sách).",
            ],
            "links": [
                {"label": "Xem danh sách 34 công ty gas đô thị →", "href": "/public/ars-directory/?lang={lang}#gas"},
            ],
        },
    ],
}

T["ja"] = {
    "docTitle": "ARS 電話ボタン＋順番翻訳ガイド — 公式8番号 | KRSYS × KAMF 公共",
    "brand": "KRSYS × KAMF 公共",
    "backLink": "← KAMF 公共案内へ",
    "langAria": "言語を選択",
    "kicker": "ARS 電話ボタン · 順番翻訳",
    "h1": "払わないのではなく、分からないから払えないのです",
    "lead": "電話ボタンを押すとスマートフォンの電話アプリが開きます。下の順序を自分の言語で見ながら、実際のARS音声に合わせて［次のステップ］で進めてください。入力と支払いの承認はご自身で行います。",
    "bound": "本人入力・決済の境界 — お客様番号・住民登録番号・電子納付番号・カード番号はご自身で入力します。KAMFは番号・メニュー・順序の翻訳だけを案内し、お金を受け取りません（非預託）。",
    "timing": "タイミングは目安です — 電話アプリが前面に来ると自動進行が止まったり、実際のARS案内とずれることがあります。実際の案内速度に合わせて［次のステップ］で進めてください。通話中の音声を聞いたり、代わりにボタンを押したりはしません。",
    "timingTag": "目安タイミング · 8秒ごとに自動進行",
    "stepHead": "順番ガイド",
    "call": "📞 電話する",
    "start": "▶ 順番ガイド開始",
    "next": "次のステップ",
    "reset": "最初から",
    "statusReady": "まだ開始前",
    "statusOn": "{n} / {t} ステップ",
    "badgeOk": "✓ 公式確認済み",
    "badgePartial": "◐ 一部確認",
    "altCall": "📞 {label} {tel}",
    "dirLink": "地方自治体のARS番号一覧（地方税・上下水道 17市・道 · 都市ガス34社）を見る →",
    "arsLink": "上下水道 ARS 5ステップ例を見る →",
    "footNote": "基準日 2027-01-02 · 番号・メニュー・営業時間は公式出典で確認した内容だけを記載し、未確認のメニューは「未確認」と表示しています。KAMFは税金・料金の納付や申請を代行しません（非預託）。",
    "footBrand": "KRSYS × KAMF 公共 · ARS 電話ボタン＋順番翻訳ガイド (2027-01-02) · 韓国(KR)優先",
    "cards": [
        {
            "badge": "ok",
            "title": "行政安全部 地方税収入 ARS · 142-211",
            "sub": "ソウルを除く全国共通 · 07:00〜23:30 / 365日 · ソウルは 1599-3900",
            "steps": [
                "142-211 に電話します（ご自身の携帯電話から直接ダイヤル）。ソウルは 1599-3900 です。",
                "画面表示型ARS（見えるARS）または音声ARSを選びます。",
                "課税資料照会 — ご自身の住民登録番号または電子納付番号を入力します（KAMFには入力しません）。",
                "金額・期限・税目を確認します。見えるARSは納付する項目を選び、音声ARSは税目ごとに納付します。",
                "支払い方法を選び、ご自身で承認して支払います。（見えるARS：クレジットカード・口座振替・簡単決済、他人のカード不可 / 音声ARS：クレジットカード、他人のカード可）",
                "完了案内を確認し、SMSを保管します。納付が完了した地方税は、支払い方法にかかわらず取り消せません。",
            ],
            "notes": [
                "利用可能：地方税 · 税外収入 · 環境改善負担金 · 交通誘発負担金 · 駐停車違反過怠金 · 上下水道料金など（07:00〜23:30 / 365日）。",
                "法人課税分と法人カードは 142-211 ARS では納付できません。",
                "納付が完了した地方税は、支払い方法にかかわらず取り消せません。",
                "問い合わせ：政府民願案内コールセンター 110（24時間 / 365日）。",
                "自治体ごとのキーパッド番号は自治体・システムによって異なる場合があるため、上記の確認済みの流れで案内します。",
                "出典：政府民願案内コールセンター(www.110.go.kr) · 水原市案内(www.suwon.go.kr、2026-09-29 更新) · Wetax(www.wetax.go.kr)",
            ],
            "tel2": {"label": "問い合わせ", "tel": "110"},
            "links": [
                {"label": "公式サイト Wetax を開く →", "href": "https://www.wetax.go.kr"},
                {"label": "政府民願案内コールセンター 110.go.kr", "href": "https://www.110.go.kr"},
                {"label": "水原市ホームページ suwon.go.kr", "href": "https://www.suwon.go.kr"},
            ],
        },
        {
            "badge": "ok",
            "title": "上下水道料金 ARS（安山市）· 031-8041-6900",
            "sub": "2027-01-02 実際の通話で確認 · 安山市 水道事業所 料金ARS",
            "steps": [
                "031-8041-6900 に電話します（ご自身の携帯電話から直接ダイヤル）。",
                "1番 — 個人情報の収集・利用に同意します。",
                "1番 — 料金照会・納付を選びます。",
                "請求書に書かれた17桁のお客様番号を押し、# を押します（ご自身で入力）。",
                "案内された金額・期限を確認し、ARSの案内に従ってご自身で支払いを承認します。",
            ],
            "notes": [
                "実際の通話で確認した3ステップ：1番（個人情報の同意）→ 1番（料金照会・納付）→ お客様番号17桁＋#（2027-01-02 確認）。",
                "上下水道ARSは地域ごとに番号とメニューが異なります。他の地域は下の一覧で確認してください。",
            ],
            "links": [
                {"label": "地域別の上下水道ARS番号一覧を見る →", "href": "/public/ars-directory/?lang={lang}#water"},
            ],
        },
        {
            "badge": "ok",
            "title": "上下水道料金 ARS（ソウル）· 1599-3900",
            "sub": "ソウル市アリ水 料金ARS · 24時間 / 365日 · 相談 1566-3900",
            "steps": [
                "1599-3900 に電話します（ソウル市の地方税と上下水道料金の共通ARS番号）。",
                "音声案内に従って上下水道料金のメニューを選びます。（詳細なメニュー番号は未確認です）",
                "お客様番号をご自身で入力します。",
                "金額・期限を確認します。",
                "支払い方法を選び、ご自身で承認して支払います（クレジットカード・新韓銀行即時出金）。",
                "完了案内を確認し、SMSを保管します。",
            ],
            "notes": [
                "24時間 / 365日 稼働 · 相談 1566-3900 · 代表 02-120（水道は2番）。",
                "1599-3900 ARSの多言語対応は公式確認がなく未確認です。通訳が必要な場合は120ダサンコールセンターの外国語相談（02-120 → 9番）をご利用ください。",
            ],
            "links": [
                {"label": "地域別の上下水道ARS番号一覧を見る →", "href": "/public/ars-directory/?lang={lang}#water"},
            ],
        },
        {
            "badge": "ok",
            "title": "国税相談センター（国税庁）· 126",
            "sub": "平日 09:00〜18:00 · 脱税申告 24時間 · 海外 +82-126 · 有料",
            "steps": [
                "126 に電話します（市外局番なし、有料）。",
                "2番 — 税法相談。",
                "6番 — 法人税・国際税。",
                "1番 — 法人税（公式確認済みの順序 2 → 6 → 1）。",
                "相談員と話します。（2-5 は勤労奨励金・児童奨励金で、法人税ではありません。）",
            ],
            "notes": [
                "法人税の相談メニューは 2 → 6 → 1 で公式確認済みです。国際税は 2 → 6 → 2 です。",
                "126 ARS 自体に外国語メニューはありません（未確認）。英語相談 +82-1588-0560、その他の言語は法務部 1345 → 言語選択 → 126 三者通話。",
                "国税の通知・還付金照会（7番）は 1544-9944 に転送され、個人のみ利用できます。126・1544-9944 ARS でのクレジットカード直接決済は未確認です。",
                "電話相談は法的効力のある解釈ではありません。",
            ],
            "links": [
                {"label": "国税相談センター 電話相談案内を開く →", "href": "https://call.nts.go.kr/call/cm/cntnts/cntntsView.do?cntntsId=7041&mi=2074"},
            ],
        },
        {
            "badge": "ok",
            "title": "国民健康保険公団（健康保険）· 1577-1000",
            "sub": "平日 09:00〜18:00 · 有料 · 外国語相談 6番",
            "steps": [
                "1577-1000 に電話します（全国どこからでも、有料）。",
                "6番 — 外国語相談。",
                "言語を選択：61 英語 · 62 中国語 · 63 ベトナム語 · 64 ウズベク語。（7番は書式のFAX送信・照会なので外国語相談ではありません。）",
                "相談員と話します。相談員への接続は 0番 → 02（健康保険の資格・保険料納付）。",
            ],
            "notes": [
                "外国人お客様相談 直通 033-811-2000（1 英語 · 2 中国語 · 3 ベトナム語 · 4 ウズベク語、平日 09:00〜18:00）。",
                "1577-1000 ARS でのクレジットカード決済は公式確認がなく未確認です。仮想口座発行は 3 → 311/312、請求書発行は 3 → 321〜323 です。",
            ],
            "tel2": {"label": "外国人お客様相談 直通", "tel": "0338112000", "disp": "033-811-2000"},
            "links": [
                {"label": "健康保険公団 ARS案内を開く →", "href": "https://www.nhis.or.kr/nhis/etc/wbhaze01100m01.do"},
            ],
        },
        {
            "badge": "partial",
            "title": "韓国電力公社（KEPCO）電気料金 · 123",
            "sub": "年中無休 24時間 ARS · 携帯電話からは市外局番＋123 · 発信者負担",
            "steps": [
                "123 に電話します（携帯電話からは市外局番＋123、例：02-123）。",
                "2番 — 料金照会および納付。",
                "1番 請求料金照会 · 3番 クレジットカード納付 · 4番 専用口座案内。",
                "英語相談は 7番（English Speaker）。中国語・ベトナム語 ARS は公式根拠がなく未確認です。",
            ],
            "notes": [
                "韓国電力のホームページがサービス点検（2026-12-31 18:00 〜 2027-01-04 07:00）のため、公式ARS案内の原文を直接確認できませんでした。上のメニューは公式表を引用した二次資料の照合（一部確認）であり、2027-01-04 07:00 の点検終了後に再確認予定です。",
                "カード納付の対象：住宅用（アパート含む）· 住宅用深夜電力 · 契約電力 20kW 以下のお客様。自動振替割引は適用されません。",
                "決済の完了方法（通話中のカード入力かSMSリンクか）は未確認です。",
            ],
            "links": [
                {"label": "韓国電力 お客様センター案内を開く →", "href": "https://www.kepcocsc.co.kr/ft/pa/pa01/list.do"},
            ],
        },
        {
            "badge": "partial",
            "title": "警察庁 民願コールセンター（過怠金・民願）· 182",
            "sub": "相談 平日 09:00〜18:00 · 交通照会 ARS 24時間 / 365日 · 海外 +82-182",
            "steps": [
                "182 に電話します（有料）。緊急の犯罪通報は 112 です。",
                "案内に従って交通過怠金・民願の照会を選びます。（182 ARS の現行メニュー番号は公式確認がなく未確認です。）",
                "本人認証の後、過怠金の内容を案内され、仮想口座を受け取ります。",
                "納付は eFINE または受け取った仮想口座で行います。（182 ARS のカード決済は未確認）",
            ],
            "notes": [
                "過怠金の事前納付 20% 減額は条件付きです — 意見提出期限までの自主納付で、道路交通法施行規則 別表39 に列挙された違反（20km/h以下の速度超過・駐停車など）に限ります。信号無視・20km/h超の速度超過は減額されません。",
                "反則金は納付通告書を受け取った日から10日以内に納めます。過ぎると翌日から20日以内に20%を加えた金額を納めます。",
                "182 の外国語 ARS・通訳は未確認です。通訳が必要な場合は 観光通訳 1330 · ダヌリ 1577-1366 · 法務部 1345 をご利用ください。",
                "自治体の駐停車過怠金は 182 ではなく、Wetax 142-211（ソウル以外）またはソウル 1599-3900 です。",
            ],
            "links": [
                {"label": "eFINE 交通民願24を開く →", "href": "https://www.efine.go.kr/main/main.do"},
            ],
        },
        {
            "badge": "partial",
            "title": "都市ガス ARS（ソウル都市ガス例）· 1588-5788",
            "sub": "地域ごとに都市ガス会社と ARS 番号が異なります · 例：ソウル都市ガス",
            "steps": [
                "1588-5788 に電話します（ソウル都市ガスの例 — 他の地域はお住まいの都市ガス会社に電話してください）。",
                "音声案内を聞き、料金照会・納付のメニューを選びます。（メニュー番号は会社・システムごとに異なり、ARS の 2番 は公式確認前のため未確認です。）",
                "お客様番号などご自身の情報を入力します。",
                "金額・期限を確認し、支払いと承認はご自身で行います。",
            ],
            "notes": [
                "都市ガスは地域ごとに会社・ARS番号・メニューが異なります。下の一覧でお住まいの会社を確認してください。",
                "ガス事故・漏洩は各会社の緊急番号へ通報してください（一覧に会社ごとの緊急番号を表示）。",
            ],
            "links": [
                {"label": "都市ガス34社の番号一覧を見る →", "href": "/public/ars-directory/?lang={lang}#gas"},
            ],
        },
    ],
}

T["zh"] = {
    "docTitle": "ARS 拨打按钮＋顺序翻译指南 — 8个官方号码 | KRSYS × KAMF 公共",
    "brand": "KRSYS × KAMF 公共",
    "backLink": "← 返回 KAMF 公共指南",
    "langAria": "选择语言",
    "kicker": "ARS 拨打按钮 · 顺序翻译",
    "h1": "不是不缴，而是因为不懂才缴不了",
    "lead": "点击拨打按钮会打开手机拨号应用。请用您的语言看下面的步骤，并按实际 ARS 语音用［下一步］前进。输入信息和付款确认都由您本人完成。",
    "bound": "本人输入·付款边界 — 客户编号、居民登录号、电子缴纳编号和卡号都由您本人输入。KAMF 只提供号码、菜单和顺序的翻译，不收取费用（非托管）。",
    "timing": "时间为示例 — 手机拨号应用切到前台后，自动前进可能暂停或与实际 ARS 语音不同步。请按实际提示速度用［下一步］前进。本页不监听通话，也不替您按键。",
    "timingTag": "示例时间 · 每8秒自动前进",
    "stepHead": "步骤指南",
    "call": "📞 拨打",
    "start": "▶ 开始步骤指南",
    "next": "下一步",
    "reset": "重新开始",
    "statusReady": "尚未开始",
    "statusOn": "第 {n} 步 / 共 {t} 步",
    "badgeOk": "✓ 官方确认",
    "badgePartial": "◐ 部分确认",
    "altCall": "📞 {label} {tel}",
    "dirLink": "查看地方自治团体 ARS 号码表（地方税·上下水 17个市·道 · 城市燃气34家）→",
    "arsLink": "查看上下水 ARS 5步示例 →",
    "footNote": "基准日 2027-01-02 · 只写经官方来源确认的号码、菜单和营业时间，未确认的菜单标为“未确认”。KAMF 不代缴税费，也不代办申请（非托管）。",
    "footBrand": "KRSYS × KAMF 公共 · ARS 拨打按钮＋顺序翻译指南 (2027-01-02) · 韩国(KR)优先",
    "cards": [
        {
            "badge": "ok",
            "title": "行政安全部 地方税收入 ARS · 142-211",
            "sub": "除首尔外全国通用 · 07:00～23:30 / 365天 · 首尔为 1599-3900",
            "steps": [
                "拨打 142-211（用本人手机直接拨号）。首尔为 1599-3900。",
                "选择可视 ARS 或语音 ARS。",
                "课税资料查询 — 请本人输入居民登录号或电子缴纳编号（不输入到 KAMF）。",
                "确认金额、期限和税种。可视 ARS 选择要缴纳的项目，语音 ARS 按税种缴纳。",
                "选择支付方式并本人确认付款。（可视 ARS：信用卡·账户转账·简便支付，不可用他人卡 / 语音 ARS：信用卡，可用他人卡）",
                "确认完成提示并保存短信。已缴纳的地方税，无论使用何种支付方式都无法取消。",
            ],
            "notes": [
                "适用：地方税 · 税外收入 · 环境改善负担金 · 交通诱发负担金 · 违章停车罚款 · 上下水费等（07:00～23:30 / 365天）。",
                "法人课税件和法人卡不能通过 142-211 ARS 缴纳。",
                "已缴纳的地方税，无论使用何种支付方式都无法取消。",
                "咨询：政府民愿案内呼叫中心 110（24小时 / 365天）。",
                "各地方自治团体的按键数字可能因自治体或系统而异，因此按上述已确认的流程说明。",
                "来源：政府民愿案内呼叫中心(www.110.go.kr) · 水原市指南(www.suwon.go.kr，2026-09-29 修订) · Wetax(www.wetax.go.kr)",
            ],
            "tel2": {"label": "咨询", "tel": "110"},
            "links": [
                {"label": "打开官方 Wetax →", "href": "https://www.wetax.go.kr"},
                {"label": "政府民愿案内呼叫中心 110.go.kr", "href": "https://www.110.go.kr"},
                {"label": "水原市网站 suwon.go.kr", "href": "https://www.suwon.go.kr"},
            ],
        },
        {
            "badge": "ok",
            "title": "上下水费 ARS（安山市）· 031-8041-6900",
            "sub": "2027-01-02 实际通话确认 · 安山市水道事业所 费用 ARS",
            "steps": [
                "拨打 031-8041-6900（用本人手机直接拨号）。",
                "按 1 — 同意收集和使用个人信息。",
                "按 1 — 费用查询·缴纳。",
                "输入账单上的17位客户编号，再按 #（本人输入）。",
                "确认提示的金额和期限，并按 ARS 提示本人确认付款。",
            ],
            "notes": [
                "实际通话确认的3个步骤：1（个人信息同意）→ 1（费用查询·缴纳）→ 客户编号17位＋#（2027-01-02 确认）。",
                "上下水 ARS 的号码和菜单因地区而异。其他地区请查看下方列表。",
            ],
            "links": [
                {"label": "查看各地区上下水 ARS 号码表 →", "href": "/public/ars-directory/?lang={lang}#water"},
            ],
        },
        {
            "badge": "ok",
            "title": "上下水费 ARS（首尔）· 1599-3900",
            "sub": "首尔市 阿利水 费用 ARS · 24小时 / 365天 · 咨询 1566-3900",
            "steps": [
                "拨打 1599-3900（首尔市地方税和上下水费的通用 ARS 号码）。",
                "按语音提示选择上下水费菜单。（详细菜单编号尚未确认）",
                "由本人输入客户编号。",
                "确认金额和期限。",
                "选择支付方式并本人确认付款（信用卡·新韩银行即时扣款）。",
                "确认完成提示并保存短信。",
            ],
            "notes": [
                "24小时 / 365天 运行 · 咨询 1566-3900 · 总机 02-120（水费按 2）。",
                "1599-3900 ARS 的多语言支持没有官方确认，属未确认。需要翻译时，请使用 120 茶山呼叫中心外语咨询（02-120 → 9）。",
            ],
            "links": [
                {"label": "查看各地区上下水 ARS 号码表 →", "href": "/public/ars-directory/?lang={lang}#water"},
            ],
        },
        {
            "badge": "ok",
            "title": "国税咨询中心（国税厅）· 126",
            "sub": "工作日 09:00～18:00 · 偷税举报 24小时 · 海外 +82-126 · 收费",
            "steps": [
                "拨打 126（无需区号，收费）。",
                "按 2 — 税法咨询。",
                "按 6 — 法人税·国际税。",
                "按 1 — 法人税（官方确认的顺序 2 → 6 → 1）。",
                "与咨询员通话。（2-5 是劳动奖励金·子女奖励金，不是法人税。）",
            ],
            "notes": [
                "法人税咨询菜单已官方确认为 2 → 6 → 1。国际税为 2 → 6 → 2。",
                "126 ARS 本身没有外语菜单（未确认）。英语咨询 +82-1588-0560，其他语言请拨打法务部 1345 → 选择语言 → 与 126 三方通话。",
                "国税通知·退税款查询（7）会转接到 1544-9944，仅限个人使用。126·1544-9944 ARS 的信用卡直接支付属未确认。",
                "电话咨询不是具有法律效力的解释。",
            ],
            "links": [
                {"label": "打开国税咨询中心电话咨询指南 →", "href": "https://call.nts.go.kr/call/cm/cntnts/cntntsView.do?cntntsId=7041&mi=2074"},
            ],
        },
        {
            "badge": "ok",
            "title": "国民健康保险公团（健康保险）· 1577-1000",
            "sub": "工作日 09:00～18:00 · 收费 · 外语咨询 6",
            "steps": [
                "拨打 1577-1000（全国任何地方，收费）。",
                "按 6 — 外语咨询。",
                "选择语言：61 英语 · 62 中文 · 63 越南语 · 64 乌兹别克语。（7 是表格传真发送·查询，不是外语咨询。）",
                "与咨询员通话。需要转接咨询员时，按 0 → 02（健康保险资格及保险费缴纳）。",
            ],
            "notes": [
                "外国人客户咨询直拨 033-811-2000（1 英语 · 2 中文 · 3 越南语 · 4 乌兹别克语，工作日 09:00～18:00）。",
                "1577-1000 ARS 的信用卡支付没有官方确认，属未确认。虚拟账号发放为 3 → 311/312，账单发放为 3 → 321～323。",
            ],
            "tel2": {"label": "外国人客户咨询直拨", "tel": "0338112000", "disp": "033-811-2000"},
            "links": [
                {"label": "打开健康保险公团 ARS 指南 →", "href": "https://www.nhis.or.kr/nhis/etc/wbhaze01100m01.do"},
            ],
        },
        {
            "badge": "partial",
            "title": "韩国电力公社（KEPCO）电费 · 123",
            "sub": "全年无休 24小时 ARS · 手机拨打为区号＋123 · 主叫方付费",
            "steps": [
                "拨打 123（手机拨打为区号＋123，例：02-123）。",
                "按 2 — 费用查询及缴纳。",
                "1 账单费用查询 · 3 信用卡缴纳 · 4 专用账户指南。",
                "英语咨询按 7（English Speaker）。中文·越南语 ARS 没有官方依据，属未确认。",
            ],
            "notes": [
                "韩国电力网站因服务维护（2026-12-31 18:00 ～ 2027-01-04 07:00）无法直接查看官方 ARS 指南原文。以上菜单来自引用官方表格的二手资料交叉核对（部分确认），将于 2027-01-04 07:00 维护结束后再次确认。",
                "可刷卡支付的对象：住宅用（含公寓）· 住宅用深夜电力 · 合同电力 20kW 以下客户。不适用自动转账折扣。",
                "支付完成方式（通话中输入卡号还是发送短信链接）属未确认。",
            ],
            "links": [
                {"label": "打开韩国电力客户中心指南 →", "href": "https://www.kepcocsc.co.kr/ft/pa/pa01/list.do"},
            ],
        },
        {
            "badge": "partial",
            "title": "警察厅 民愿呼叫中心（罚款·民愿）· 182",
            "sub": "咨询 工作日 09:00～18:00 · 交通查询 ARS 24小时 / 365天 · 海外 +82-182",
            "steps": [
                "拨打 182（收费）。紧急犯罪报警请拨 112。",
                "按提示选择交通罚款·民愿查询。（182 ARS 的现行菜单编号没有官方确认，属未确认。）",
                "本人认证后，听取罚款明细并获得虚拟账号。",
                "通过 eFINE（交通民愿24）或获得的虚拟账号缴纳。（182 ARS 的刷卡支付属未确认）",
            ],
            "notes": [
                "罚款提前缴纳 20% 减免是有条件的 — 须在陈述意见期限内主动缴纳，且仅限《道路交通法施行规则》附表39列出的违规（超速20km/h以下·违章停车等）。闯红灯·超速20km/h以上没有减免。",
                "罚款（反则金）请在收到缴纳通知单之日起10日内缴纳。超过后，从次日起20日内需缴纳加收20%的金额。",
                "182 的外语 ARS·翻译属未确认。需要翻译时，请使用观光翻译 1330 · Danuri 1577-1366 · 法务部 1345。",
                "地方自治团体的违章停车罚款不由 182 处理 — 请使用 Wetax 142-211（除首尔外）或首尔 1599-3900。",
            ],
            "links": [
                {"label": "打开 eFINE 交通民愿24 →", "href": "https://www.efine.go.kr/main/main.do"},
            ],
        },
        {
            "badge": "partial",
            "title": "城市燃气 ARS（首尔城市燃气示例）· 1588-5788",
            "sub": "各地区城市燃气公司和 ARS 号码不同 · 示例：首尔城市燃气",
            "steps": [
                "拨打 1588-5788（首尔城市燃气示例 — 其他地区请拨打当地城市燃气公司）。",
                "听语音提示选择费用查询·缴纳菜单。（菜单编号因公司和系统而异，ARS 的 2 尚未确认。）",
                "本人输入客户编号等信息。",
                "确认金额和期限，付款和确认由本人完成。",
            ],
            "notes": [
                "城市燃气因地区不同，公司和 ARS 号码、菜单也不同。请在下方列表中查找您所在地区的公司。",
                "燃气事故·泄漏请拨打各公司的紧急号码（列表中显示各公司的紧急号码）。",
            ],
            "links": [
                {"label": "查看城市燃气34家号码表 →", "href": "/public/ars-directory/?lang={lang}#gas"},
            ],
        },
    ],
}

# ────────────────────────────────────────────────────────────────────────────
# BUILD-TIME GUARDS
# ────────────────────────────────────────────────────────────────────────────
REQ_KEYS = ["docTitle", "brand", "backLink", "langAria", "kicker", "h1", "lead", "bound", "timing",
            "timingTag", "stepHead", "call", "start", "next", "reset", "statusReady", "statusOn",
            "badgeOk", "badgePartial", "altCall", "dirLink", "arsLink", "footNote", "footBrand"]

def strings_of(v):
    if isinstance(v, str):
        yield v
    elif isinstance(v, dict):
        for k, x in v.items():
            if k in ("tel", "href", "badge", "id"):
                continue
            yield from strings_of(x)
    elif isinstance(v, list):
        for x in v:
            yield from strings_of(x)

assert set(T.keys()) == {"ko", "en", "vi", "ja", "zh"}
ko_cards = T["ko"]["cards"]
assert len(ko_cards) == 8
# canonical id + tel attached per card (tel digits are language-independent)
for d in T.values():
    for i, c in enumerate(d["cards"]):
        c["id"] = IDS[i]
        c["tel"] = TEL[i]
for lang, d in T.items():
    for k in REQ_KEYS:
        assert isinstance(d.get(k), str) and d[k].strip(), f"{lang}: missing key {k}"
    cards = d["cards"]
    assert len(cards) == 8, f"{lang}: card count {len(cards)}"
    for i, c in enumerate(cards):
        kc = ko_cards[i]
        for k in ("badge", "title", "sub", "steps", "notes", "links"):
            assert k in c, f"{lang} card {i}: missing {k}"
        assert c["badge"] == kc["badge"], f"{lang} card {i}: badge mismatch"
        assert len(c["steps"]) == len(kc["steps"]), f"{lang} card {i}: steps {len(c['steps'])} != {len(kc['steps'])}"
        assert len(c["notes"]) == len(kc["notes"]), f"{lang} card {i}: notes mismatch"
        assert len(c["links"]) == len(kc["links"]), f"{lang} card {i}: links mismatch"
        assert ("tel2" in c) == ("tel2" in kc), f"{lang} card {i}: tel2 mismatch"
        for lk in ("links",):
            for a, b in zip(c[lk], kc[lk]):
                assert a["href"] == b["href"], f"{lang} card {i}: link href mismatch"
        if "tel2" in c:
            assert c["tel2"]["tel"] == kc["tel2"]["tel"]
            assert re.fullmatch(r"\d+", c["tel2"]["tel"])
    for s in strings_of(d):
        for bad in FORBIDDEN:
            assert bad.lower() not in s.lower(), f"{lang}: forbidden token {bad} in {s[:60]}"
        if lang != "ko":
            m = HANGUL.search(s)
            assert not m, f"{lang}: Hangul found: {s[:80]}"

# ────────────────────────────────────────────────────────────────────────────
# JSON-LD (schema.org) + hreflang — 2027-01-02 외부 AI 참조 보강
#   모든 값은 페이지에 실제로 적힌 공식 확인 내용만 사용한다(미확인 메뉴 확정 금지).
# ────────────────────────────────────────────────────────────────────────────
ALL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]

def hours(days, opens, closes):
    return {"@type": "OpeningHoursSpecification", "dayOfWeek": days, "opens": opens, "closes": closes}

H_TAX = hours(ALL_DAYS, "07:00", "23:30")
H_247 = hours(ALL_DAYS, "00:00", "23:59")
H_WEEKDAY = hours(WEEKDAYS, "09:00", "18:00")

BASE_PG = "https://kamf.aidodo.kr/public/ars-guide/"
ORG = {"@type": "Organization", "name": "KRSYS × 캄프 공공", "url": "https://kamf.aidodo.kr/public/"}

GUIDE_CONTACTS = [
    {"@type": "ContactPoint", "name": "캄프 공공 ARS 전화 버튼 + 순서 번역 안내 (웹)", "url": BASE_PG,
     "contactType": "안내 페이지", "availableLanguage": ["ko", "en", "vi", "ja", "zh"], "hoursAvailable": H_247,
     "description": "5개국어(한국어·English·Tiếng Việt·日本語·中文) 순서 번역 안내를 24시간 제공하는 웹 페이지입니다. 전화 상담 창구가 아니며 결제·납부를 대행하지 않습니다(비수탁)."},
    {"@type": "ContactPoint", "name": "행정안전부 지방세입 ARS · 142-211 (서울시 제외 전국 공통 · 위택스)",
     "telephone": "142-211", "contactType": "공공 요금 ARS", "availableLanguage": "ko", "hoursAvailable": H_TAX,
     "description": "보이는 ARS 또는 음성 ARS 선택 → 과세자료 조회(본인 주민등록번호 또는 전자납부번호 직접 입력) → 금액·기한·세목 확인 → 결제수단 선택 및 본인 승인 → 완료 확인·문자 보관. 이용 가능: 지방세·세외수입·환경개선부담금·교통유발부담금·주정차위반과태료·상하수도요금 등. 법인 과세 건·법인카드는 납부 불가, 납부 후 취소 불가. 문의 정부민원안내콜센터 110(24시간 365일). ARS 자체 외국어 지원은 공식 확인 없음(미확인)."},
    {"@type": "ContactPoint", "name": "상하수도 요금 ARS (안산시) · 031-8041-6900",
     "telephone": "031-8041-6900", "contactType": "공공 요금 ARS", "availableLanguage": "ko",
     "description": "2027-01-02 실제 통화로 확인한 3단계: 1번(개인정보 수집·이용 동의) → 1번(요금 조회·납부) → 고지서의 수용가번호 17자리 입력 후 #. 운영시간은 공식 확인 전(미확인)."},
    {"@type": "ContactPoint", "name": "상하수도 요금 ARS (서울) · 1599-3900",
     "telephone": "1599-3900", "contactType": "공공 요금 ARS", "availableLanguage": "ko", "hoursAvailable": H_247,
     "description": "서울시 지방세와 상하수도요금 공통 ARS. 365일 24시간 · 상담 1566-3900 · 대표 02-120(수도 2번). 세부 메뉴 번호와 1599-3900의 다국어 지원은 미확인."},
    {"@type": "ContactPoint", "name": "국세상담센터 (국세청) · 126",
     "telephone": "126", "contactType": "세금 상담 ARS", "availableLanguage": "ko", "hoursAvailable": H_WEEKDAY,
     "description": "평일 09:00~18:00 · 탈세제보 24시간 · 해외 +82-126 · 유료. 법인세 상담 공식 순서 2번 → 6번 → 1번(2-5는 근로장려금·자녀장려금이라 법인세 아님). 126 ARS 자체 외국어 메뉴는 미확인."},
    {"@type": "ContactPoint", "name": "국세상담센터 영어 전용 상담 · +82-1588-0560",
     "telephone": "+82-1588-0560", "contactType": "세금 상담 ARS", "availableLanguage": "en", "hoursAvailable": H_WEEKDAY,
     "description": "영어 전용 상담(월~금 09:00~18:00, 11:30~13:00 제외 · 한국 시간). 그 외 언어는 법무부 1345 → 언어 선택 → 126 3자 통화."},
    {"@type": "ContactPoint", "name": "국민건강보험공단 (건강보험) · 1577-1000",
     "telephone": "1577-1000", "contactType": "건강보험 ARS", "availableLanguage": ["ko", "en", "zh", "vi", "uz"], "hoursAvailable": H_WEEKDAY,
     "description": "평일 09:00~18:00 · 유료. 외국어 상담 6번 → 61 영어 · 62 중국어 · 63 베트남어 · 64 우즈벡어(7번은 서식 팩스발송·조회라 외국어 상담이 아님). 상담사 연결 0번 → 02. 1577-1000 ARS 신용카드 결제는 미확인."},
    {"@type": "ContactPoint", "name": "건강보험 외국인 고객 상담 직통 · 033-811-2000",
     "telephone": "033-811-2000", "contactType": "건강보험 ARS", "availableLanguage": ["en", "zh", "vi", "uz"], "hoursAvailable": H_WEEKDAY,
     "description": "1 영어 · 2 중국어 · 3 베트남어 · 4 우즈베크어 · 평일 09:00~18:00."},
    {"@type": "ContactPoint", "name": "한국전력공사 (한전) 전기요금 · 123",
     "telephone": "123", "contactType": "공공 요금 ARS", "availableLanguage": ["ko", "en"], "hoursAvailable": H_247,
     "description": "연중무휴 24시간 ARS · 휴대전화는 지역번호 + 123 · 발신자 부담. 2번 요금조회 및 납부 → 1번 청구요금 조회 · 3번 신용카드 납부 · 4번 전용계좌 안내. 영어 상담 7번(English Speaker), 중국어·베트남어 ARS는 미확인. 한전 홈페이지 점검(2027-01-04 07:00 종료)으로 세부 메뉴는 부분확인이며 점검 종료 후 재확인 예정."},
    {"@type": "ContactPoint", "name": "경찰청 민원콜센터 (과태료·민원) · 182",
     "telephone": "182", "contactType": "민원·과태료 ARS", "availableLanguage": "ko", "hoursAvailable": H_WEEKDAY,
     "description": "상담 평일 09:00~18:00 · 교통조회 ARS 365일 24시간 · 해외 +82-182 · 유료. 긴급 범죄신고는 112. 182 ARS의 현행 메뉴 번호와 외국어 ARS는 미확인."},
    {"@type": "ContactPoint", "name": "도시가스 ARS (서울도시가스 예시) · 1588-5788",
     "telephone": "1588-5788", "contactType": "공공 요금 ARS", "availableLanguage": "ko",
     "description": "지역마다 도시가스 회사와 ARS 번호·메뉴가 다릅니다. 서울도시가스 예시 번호이며 ARS 2번 등 메뉴 번호는 공식 확인 전(미확인)."},
    {"@type": "ContactPoint", "name": "정부민원안내콜센터 · 110 (문의)",
     "telephone": "110", "contactType": "정부 민원 안내", "availableLanguage": "ko", "hoursAvailable": H_247,
     "description": "지방세입 ARS 문의 창구 · 24시간 365일. 공식 웹 안내 110.go.kr."},
]

SCHEMA_GUIDE = {
    "@context": "https://schema.org",
    "@graph": [
        {"@type": "WebPage", "@id": BASE_PG + "#webpage", "url": BASE_PG,
         "name": "ARS 전화 버튼 + 순서 번역 안내 — 공식 8개 번호 | KRSYS × 캄프 공공",
         "description": "안 내는 게 아니에요, 몰라서 못 내는 거예요 — 한국 공식 ARS 8개 번호(행정안전부 지방세입 142-211·상하수도·국세청 126·건강보험 1577-1000·한전 123·경찰청 182·도시가스) 원클릭 전화 버튼과 5개국어 순서 번역 안내. 캄프는 번호·메뉴·순서 번역만 안내하고 돈을 받지 않습니다(비수탁).",
         "inLanguage": "ko", "isPartOf": {"@type": "WebSite", "@id": "https://kamf.aidodo.kr/#website", "name": "KAMF · AIDODO", "url": "https://kamf.aidodo.kr/"},
         "about": {"@id": BASE_PG + "#service"}, "mainEntity": {"@id": BASE_PG + "#service"},
         "datePublished": "2027-01-02", "dateModified": "2027-01-02", "publisher": ORG},
        {"@type": "GovernmentService", "@id": BASE_PG + "#service",
         "name": "캄프 공공 ARS 전화 버튼 + 순서 번역 안내",
         "alternateName": "KAMF Public ARS call buttons + translated step guide",
         "serviceType": "공공·생활 요금 공식 ARS 번호·메뉴 순서 번역 안내 (비수탁 · 대납 없음)",
         "description": "전화 버튼(tel:)으로 공식 ARS에 연결하고 5개국어로 순서를 번역해 안내합니다. 캄프는 번호·메뉴·순서 번역만 안내하고 돈을 받지 않으며, 수용가번호·주민등록번호·전자납부번호·카드번호 입력과 결제 승인은 본인이 직접 합니다. 통화 중 음성을 듣거나 대신 버튼을 누르지 않습니다.",
         "provider": ORG, "areaServed": {"@type": "Country", "name": "South Korea"},
         "availableLanguage": ["ko", "en", "vi", "ja", "zh"],
         "termsOfService": "비수탁(대납·수탁 없음) — 캄프는 세금·요금을 대신 내거나 접수하지 않습니다. 본인 입력·본인 승인만 안내합니다.",
         "potentialAction": {"@type": "PayAction", "name": "지방세·공과금은 공식 창구에서 직접 납부 (캄프는 결제하지 않음 · 비수탁)",
                              "target": "https://www.wetax.go.kr",
                              "description": "공식 납부 창구 위택스로 연결되는 안내 링크입니다. 캄프는 결제를 대행하거나 돈을 받지 않습니다."},
         "contactPoint": GUIDE_CONTACTS},
        {"@type": "FAQPage", "@id": BASE_PG + "#faq",
         "mainEntity": [
             {"@type": "Question", "name": "지방세입 ARS 142-211은 언제 운영하나요?",
              "acceptedAnswer": {"@type": "Answer", "text": "07:00 ~ 23:30 / 365일 운영합니다(서울시 제외 전국 공통, 서울시는 1599-3900). 이용 가능 세목은 지방세·세외수입·환경개선부담금·교통유발부담금·주정차위반과태료·상하수도요금 등입니다."}},
             {"@type": "Question", "name": "캄프가 세금을 대신 내 주나요?",
              "acceptedAnswer": {"@type": "Answer", "text": "아니요. 캄프는 번호·메뉴·순서 번역만 안내하고 돈을 받지 않습니다(비수탁). 수용가번호·주민등록번호·전자납부번호·카드번호는 본인이 직접 입력하고, 결제 승인도 본인이 합니다. 통화 중 음성을 듣거나 대신 버튼을 누르지 않습니다."}},
             {"@type": "Question", "name": "건강보험 1577-1000에서 외국어 상담은 몇 번인가요?",
              "acceptedAnswer": {"@type": "Answer", "text": "6번입니다. 61 영어 · 62 중국어 · 63 베트남어 · 64 우즈벡어이고, 7번은 서식 팩스발송·조회입니다. 외국인 고객 상담 직통 033-811-2000도 있습니다(평일 09:00 ~ 18:00)."}},
         ]},
    ],
}

HREFLANG_GUIDE = ("\n".join(
    ['<link rel="alternate" hreflang="%s" href="%s?lang=%s">' % (l, BASE_PG, l) for l in ["ko", "en", "vi", "ja", "zh"]]
    + ['<link rel="alternate" hreflang="x-default" href="%s">' % BASE_PG]))
JSONLD_GUIDE = '<script type="application/ld+json" id="kamf-ars-guide-jsonld">' + json.dumps(SCHEMA_GUIDE, ensure_ascii=False) + '</script>'
assert "</" not in json.dumps(SCHEMA_GUIDE, ensure_ascii=False)
json.loads(json.dumps(SCHEMA_GUIDE, ensure_ascii=False))  # syntax check
assert len(GUIDE_CONTACTS) >= 8
for _cp in GUIDE_CONTACTS:
    if "telephone" in _cp:
        assert re.fullmatch(r"[0-9+\-]+", _cp["telephone"]), _cp["telephone"]

# ────────────────────────────────────────────────────────────────────────────
# HTML
# ────────────────────────────────────────────────────────────────────────────
CSS = r"""
:root{--navy:#123a7c;--navy-2:#1b55c4;--ink:#14213d;--muted:#5a6b84;--bg:#f2f5fa;--card:#fff;--line:#d7e0ee;--amber:#8a5200;--amber-bg:#fff6e3;--amber-line:#f1cc86;--green:#0f6b4f;--green-bg:#e9f7f0;--green-line:#a9dcc4;--shadow:0 2px 10px rgba(18,58,124,.07),0 1px 2px rgba(18,58,124,.06);}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-padding-top:130px}
body{margin:0;font-family:"Pretendard","Apple SD Gothic Neo","Noto Sans KR",Roboto,"Noto Sans CJK KR","Malgun Gothic","Segoe UI","Liberation Sans","FreeSans",system-ui,-apple-system,Arial,sans-serif;font-size:16px;line-height:1.55;color:var(--ink);background:linear-gradient(180deg,#e6edf8 0%,#dde6f4 100%) fixed;-webkit-font-smoothing:antialiased}
button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
button:focus-visible,a:focus-visible{outline:3px solid #2f80ed;outline-offset:2px}
p{margin:0}h1,h2,h3{margin:0}a{color:inherit}
.app{max-width:760px;margin:0 auto;min-height:100vh;min-height:100dvh;background:var(--bg);position:relative;display:flex;flex-direction:column}
@media(min-width:800px){body{padding:18px 0}.app{min-height:calc(100vh - 36px);border-radius:26px;box-shadow:0 28px 80px rgba(15,40,90,.18),0 0 0 1px rgba(15,40,90,.06)}}
.head{position:sticky;top:0;z-index:50;background:rgba(242,245,250,.96);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
@media(min-width:800px){.head{border-radius:26px 26px 0 0}}
.head-top{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px 5px}
.brand{display:flex;align-items:center;gap:7px;min-width:0;flex:1 1 auto}
.brand-mark{flex:none;width:28px;height:28px;border-radius:9px;background:linear-gradient(145deg,var(--navy) 0%,#2c66c8 100%);color:#fff;font-weight:900;font-size:13px;display:grid;place-items:center}
.brand-name{font-size:13.5px;font-weight:900;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#0f2550}
.head-back{flex:none;margin-left:8px;display:inline-flex;align-items:center;min-height:44px;padding:0 2px;font-size:13px;font-weight:900;color:var(--navy);text-decoration:underline;text-underline-offset:3px;white-space:nowrap}
.langs{display:flex;width:calc(100% - 24px);margin:0 12px 8px;padding:3px;gap:3px;background:#e1e9f5;border-radius:12px}
.lang-btn{flex:1 1 0;min-width:0;min-height:42px;padding:7px 4px;border:0;background:transparent;border-radius:9px;font-size:13.5px;font-weight:900;color:#3a4e6e;white-space:nowrap;text-align:center;line-height:1.1}
.lang-btn.on{background:#fff;color:var(--navy);box-shadow:0 1px 4px rgba(18,58,124,.22)}
@media(max-width:380px){.lang-btn{font-size:12px}.head-back{font-size:12px}}
main{flex:1 1 auto;padding:14px 14px 26px;display:block}
@media(min-width:800px){main{padding:22px 26px 30px}}
.kicker{display:inline-flex;align-items:center;gap:6px;margin:0 0 8px;padding:4px 11px;border-radius:999px;background:var(--navy);color:#fff;font-size:12px;font-weight:900;letter-spacing:.02em}
h1.h1{font-size:21px;line-height:1.32;letter-spacing:-.02em;font-weight:900;color:#0f2550;margin:0 0 7px;overflow-wrap:anywhere}
@media(min-width:800px){h1.h1{font-size:28px}}
.lead{margin:0 0 10px;font-size:14.5px;color:#33475f;line-height:1.6;overflow-wrap:anywhere}
.notice{margin:0 0 14px;padding:12px 13px;border-radius:14px;background:var(--amber-bg);border:1px solid var(--amber-line);color:#5f3d00;font-size:13px;line-height:1.55;overflow-wrap:anywhere;display:flex;flex-direction:column;gap:8px}
.notice div{display:flex;gap:8px;align-items:flex-start}
.notice .ic{flex:none;font-size:15px;line-height:1.3}
.notice b{font-weight:900}
.card{background:#fff;border:1.5px solid var(--line);border-radius:18px;padding:14px;margin:0 0 14px;box-shadow:var(--shadow);display:flex;flex-direction:column;gap:10px;min-width:0}
.card-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.badge{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:900;line-height:1.4}
.badge.ok{background:var(--green-bg);color:var(--green);border:1px solid var(--green-line)}
.badge.partial{background:#fff6e3;color:var(--amber);border:1px solid var(--amber-line)}
.c-title{font-size:19px;font-weight:900;letter-spacing:-.02em;line-height:1.32;color:#0f2550;overflow-wrap:anywhere}
.c-sub{font-size:13px;font-weight:700;color:#41567a;line-height:1.5;overflow-wrap:anywhere}
a.call{display:flex;align-items:center;justify-content:center;gap:8px;min-height:58px;padding:12px 14px;border-radius:14px;background:var(--navy);color:#fff;text-decoration:none;font-size:20px;font-weight:900;text-align:center;box-shadow:0 3px 10px rgba(18,58,124,.24);overflow-wrap:anywhere;line-height:1.2}
.guide-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.guide-head .gh-t{font-size:14px;font-weight:900;color:#0f2550}
.guide-head .gh-s{font-size:11.5px;font-weight:800;color:var(--amber);background:#fff6e3;border:1px solid var(--amber-line);border-radius:999px;padding:2px 8px}
ol.steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.step{display:flex;gap:9px;align-items:flex-start;padding:9px 10px;border-left:4px solid var(--line);border-radius:0 10px 10px 0;line-height:1.5;font-size:14px;overflow-wrap:anywhere}
.step .num{flex:none;width:24px;height:24px;border-radius:50%;background:#e4ecf9;color:var(--navy);font-size:12.5px;font-weight:900;display:grid;place-items:center;margin-top:1px}
.step .st{flex:1 1 auto;min-width:0}
.step.done{border-color:#cfe0d8;color:#5d6c80}
.step.done .num{background:var(--green-bg);color:var(--green)}
.step.on{border-color:var(--navy);background:#eaf1ff;font-weight:800;color:#0f2550}
.step.on .num{background:var(--navy);color:#fff}
.status{font-size:12.5px;font-weight:800;color:var(--muted)}
.ctrl{display:flex;flex-wrap:wrap;gap:8px}
.btn{flex:1 1 auto;min-height:48px;padding:10px 12px;border-radius:12px;border:1.5px solid var(--navy);background:#fff;color:var(--navy);font-size:14.5px;font-weight:900;line-height:1.2;overflow-wrap:anywhere}
.btn-start{background:var(--navy);color:#fff}
.btn:disabled{opacity:.45;cursor:default}
ul.notes{list-style:none;margin:0;padding:10px 12px;border-radius:12px;background:#f6f8fc;border:1px solid var(--line);display:flex;flex-direction:column;gap:6px}
ul.notes li{position:relative;padding-left:14px;font-size:12.8px;line-height:1.55;color:#3c4f6c;overflow-wrap:anywhere}
ul.notes li:before{content:"\2022";position:absolute;left:0;color:var(--navy);font-weight:900}
a.call2{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 14px;border-radius:12px;border:1.5px solid var(--navy);background:#fff;color:var(--navy);font-size:15px;font-weight:900;text-decoration:none;overflow-wrap:anywhere;align-self:flex-start;max-width:100%}
.links{display:flex;flex-wrap:wrap;gap:6px}
.links a{display:inline-flex;align-items:center;min-height:44px;padding:8px 12px;border-radius:12px;background:#fff;border:1.5px solid var(--line);color:var(--navy);font-size:13px;font-weight:900;text-decoration:none;overflow-wrap:anywhere;max-width:100%}
.biglinks{display:flex;flex-direction:column;gap:8px;margin:4px 0 14px}
.biglinks a{display:flex;align-items:center;justify-content:center;gap:6px;min-height:52px;padding:10px 14px;border-radius:14px;background:#0f6b4f;color:#fff;font-size:14.5px;font-weight:900;text-decoration:none;text-align:center;line-height:1.3;overflow-wrap:anywhere;min-width:0;max-width:100%}
.biglinks a.alt{background:var(--navy-2)}
.foot{margin:6px 0 0;display:flex;flex-direction:column;gap:8px}
.foot .fnote{font-size:12px;font-weight:700;color:var(--muted);line-height:1.5;overflow-wrap:anywhere}
.foot .fbrand{font-size:12px;font-weight:800;color:#41567a;overflow-wrap:anywhere}
.foot .back{font-size:13px;font-weight:900;color:var(--navy)}
"""

BODY = r"""<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light">
<meta name="description" content="안 내는 게 아니에요, 몰라서 못 내는 거예요 — 한국 공식 ARS 8개 번호(행정안전부 지방세입 142-211·상하수도·국세청 126·건강보험 1577-1000·한전 123·경찰청 182·도시가스) 원클릭 전화 버튼과 5개국어 순서 번역 안내 | KRSYS × 캄프 공공">
<meta name="robots" content="index,follow">
<title>ARS 전화 버튼 + 순서 번역 안내 — 공식 8개 번호 | KRSYS × 캄프 공공</title>
<link rel="canonical" href="https://kamf.aidodo.kr/public/ars-guide/">
__HREFLANG__
__JSONLD__
<link rel="icon" href="/assets/aidodo-favicon-192.png">
<style>__CSS__</style>
</head>
<body>
<div class="app">
  <header class="head">
    <div class="head-top">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true">K</span>
        <span class="brand-name" data-i18n="brand">KRSYS × 캄프 공공</span>
      </div>
      <a class="head-back" href="/public/" data-i18n="backLink">← 캄프 공공 안내로</a>
    </div>
    <div class="langs" role="group" aria-label="언어 선택" data-i18n-aria="langAria">
      <button type="button" class="lang-btn on" data-lang="ko" lang="ko" aria-pressed="true" aria-label="한국어">한국어</button>
      <button type="button" class="lang-btn" data-lang="en" lang="en" aria-pressed="false" aria-label="English">English</button>
      <button type="button" class="lang-btn" data-lang="vi" lang="vi" aria-pressed="false" aria-label="Tiếng Việt">Tiếng Việt</button>
      <button type="button" class="lang-btn" data-lang="ja" lang="ja" aria-pressed="false" aria-label="日本語">日本語</button>
      <button type="button" class="lang-btn" data-lang="zh" lang="zh-Hans" aria-pressed="false" aria-label="中文">中文</button>
    </div>
  </header>
  <main id="main">
    <section class="hero">
      <span class="kicker" data-i18n="kicker">ARS 전화 버튼 · 순서 번역</span>
      <h1 class="h1" data-i18n="h1">안 내는 게 아니에요, 몰라서 못 내는 거예요</h1>
      <p class="lead" data-i18n="lead">전화 버튼을 누르면 휴대폰 전화 앱이 열립니다. 아래 순서를 내 언어로 보면서 실제 ARS 안내에 맞춰 [다음 단계]로 넘기세요. 입력과 결제 승인은 본인이 직접 합니다.</p>
    </section>
    <div class="notice" id="notice" role="note">
      <div><span class="ic" aria-hidden="true">🔒</span><span data-i18n="bound">본인 입력·결제 경계 — 수용가번호·주민등록번호·전자납부번호·카드번호는 본인이 직접 입력합니다. 캄프는 번호·메뉴·순서 번역만 안내하고 돈을 받지 않습니다(비수탁).</span></div>
      <div><span class="ic" aria-hidden="true">⏱️</span><span data-i18n="timing">예시 타이밍 — 휴대폰 전화 앱이 앞으로 오면 자동 진행이 멈추거나 실제 ARS 안내와 어긋날 수 있습니다. 실제 안내 속도에 맞춰 [다음 단계]로 넘기세요. 통화 중 음성을 듣거나 대신 버튼을 누르지 않습니다.</span></div>
    </div>
    <div id="list"></div>
    <div class="biglinks">
      <a id="dirLink" href="/public/ars-directory/?lang=ko" data-i18n="dirLink">지자체 ARS 번호표 보기 (지방세·상하수도 17개 시·도 · 도시가스 34개사) →</a>
      <a id="arsLink" class="alt" href="/public/ars/?lang=ko" data-i18n="arsLink">상하수도 5단계 예시 보기 →</a>
    </div>
    <div class="foot">
      <p class="fnote" data-i18n="footNote">기준일 2027-01-02 · 번호·메뉴·운영시간은 공식 출처로 확인한 내용만 적었고, 확인되지 않은 메뉴는 미확인으로 표시했습니다. 캄프는 세금·요금을 대신 내거나 접수하지 않습니다(비수탁).</p>
      <p class="fbrand" data-i18n="footBrand">KRSYS × 캄프 공공 · ARS 전화 버튼 + 순서 번역 안내 (2027-01-02) · 한국(KR) 우선 오픈</p>
      <p class="back"><a href="/public/" data-i18n="backLink">← 캄프 공공 안내로</a></p>
    </div>
  </main>
</div>
<script>
(function(){
'use strict';
var T = __T__;
var TELDISP = __DISP__;
var Q=(function(){try{return new URLSearchParams(location.search).get('lang');}catch(e){return null;}})();
var SAVED=(function(){try{return localStorage.getItem('kamf.lang');}catch(e){return null;}})();
var state={lang:(Q&&T[Q])?Q:((SAVED&&T[SAVED])?SAVED:'ko')};
var active=-1, cur=-1, timer=null;

function el(id){ return document.getElementById(id); }
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function clearTimer(){ if(timer){ clearInterval(timer); timer=null; } }

function buildCards(){
  var d=T[state.lang], h='';
  d.cards.forEach(function(c,i){
    var disp=TELDISP[i];
    h+='<section class="card" id="card-'+esc(c.id)+'" data-card="'+i+'">';
    h+='<div class="card-head"><span class="badge '+esc(c.badge)+'">'+esc(c.badge==='ok'?d.badgeOk:d.badgePartial)+'</span></div>';
    h+='<h2 class="c-title">'+esc(c.title)+'</h2>';
    h+='<p class="c-sub">'+esc(c.sub)+'</p>';
    h+='<a class="call" href="tel:'+esc(c.tel)+'" data-act="call">'+esc(d.call)+' · '+esc(disp)+'</a>';
    h+='<div class="guide-head"><span class="gh-t">'+esc(d.stepHead)+'</span><span class="gh-s">'+esc(d.timingTag)+'</span></div>';
    h+='<ol class="steps">';
    c.steps.forEach(function(s,j){ h+='<li class="step"><span class="num">'+(j+1)+'</span><span class="st">'+esc(s)+'</span></li>'; });
    h+='</ol>';
    h+='<p class="status" aria-live="polite"></p>';
    h+='<div class="ctrl"><button type="button" class="btn btn-start" data-act="start">'+esc(d.start)+'</button><button type="button" class="btn btn-next" data-act="next">'+esc(d.next)+'</button><button type="button" class="btn btn-reset" data-act="reset">'+esc(d.reset)+'</button></div>';
    if(c.notes&&c.notes.length){ h+='<ul class="notes">'; c.notes.forEach(function(n){ h+='<li>'+esc(n)+'</li>'; }); h+='</ul>'; }
    if(c.tel2){ h+='<a class="call2" href="tel:'+esc(c.tel2.tel)+'">'+esc(d.altCall.replace('{label}',c.tel2.label).replace('{tel}',c.tel2.disp||c.tel2.tel))+'</a>'; }
    if(c.links&&c.links.length){
      h+='<div class="links">';
      c.links.forEach(function(l){
        var href=l.href.replace('{lang}', state.lang);
        var ext=/^https?:/.test(href);
        h+='<a href="'+esc(href)+'"'+(ext?' target="_blank" rel="noopener noreferrer"':'')+'>'+esc(l.label)+'</a>';
      });
      h+='</div>';
    }
    h+='</section>';
  });
  el('list').innerHTML=h;
  el('dirLink').setAttribute('href','/public/ars-directory/?lang='+state.lang);
  el('arsLink').setAttribute('href','/public/ars/?lang='+state.lang);
}

function paint(){
  var d=T[state.lang];
  var cards=document.querySelectorAll('#list .card');
  cards.forEach(function(c,i){
    var steps=c.querySelectorAll('.step'); var n=steps.length;
    steps.forEach(function(s,j){
      var on=(i===active && j===cur);
      s.classList.toggle('on',on);
      s.classList.toggle('done', i===active && j<cur);
      if(on) s.setAttribute('aria-current','step'); else s.removeAttribute('aria-current');
    });
    var st=c.querySelector('.status');
    st.textContent=(i===active&&cur>=0)? d.statusOn.replace('{n}',cur+1).replace('{t}',n) : d.statusReady;
    c.querySelector('.btn-next').disabled=(i===active && cur>=n-1);
  });
}
function arm(i){
  clearTimer();
  var c=document.querySelectorAll('#list .card')[i];
  var n=c.querySelectorAll('.step').length;
  timer=setInterval(function(){
    if(active!==i) return;
    if(cur<n-1){ cur++; paint(); } else clearTimer();
  },8000);
}
function start(i){ clearTimer(); active=i; cur=0; paint(); arm(i); }
function next(i){
  var cards=document.querySelectorAll('#list .card'); var n=cards[i].querySelectorAll('.step').length;
  if(active!==i){ active=i; cur=0; } else { cur=Math.min(n-1, cur+1); }
  paint();
  if(cur>=n-1) clearTimer(); else arm(i);
}
function reset(i){ if(active===i){ clearTimer(); active=-1; cur=-1; } paint(); }

function apply(){
  var d=T[state.lang];
  document.documentElement.lang=(state.lang==='zh')?'zh-Hans':state.lang;
  document.title=d.docTitle;
  var md=document.querySelector('meta[name="description"]'); if(md) md.setAttribute('content', d.lead);
  document.querySelectorAll('[data-i18n]').forEach(function(n){ var k=n.getAttribute('data-i18n'); if(d[k]!=null) n.textContent=d[k]; });
  document.querySelectorAll('[data-i18n-aria]').forEach(function(n){ var k=n.getAttribute('data-i18n-aria'); if(d[k]!=null) n.setAttribute('aria-label', d[k]); });
  document.querySelectorAll('.lang-btn').forEach(function(b){ var on=b.getAttribute('data-lang')===state.lang; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false'); });
  clearTimer(); active=-1; cur=-1;
  buildCards(); paint();
}
function setLang(l){
  if(!T[l] || l===state.lang) return;
  state.lang=l;
  try{ localStorage.setItem('kamf.lang', l); }catch(e){}
  apply();
}
el('list').addEventListener('click', function(ev){
  var b=ev.target.closest && ev.target.closest('button');
  if(b){
    var card=b.closest('.card'); if(!card) return;
    var i=parseInt(card.getAttribute('data-card'),10);
    var act=b.getAttribute('data-act');
    if(act==='start') start(i); else if(act==='next') next(i); else if(act==='reset') reset(i);
    return;
  }
  var a=ev.target.closest && ev.target.closest('a.call');
  if(a){ var c2=a.closest('.card'); if(c2){ start(parseInt(c2.getAttribute('data-card'),10)); } }
});
document.querySelectorAll('.lang-btn').forEach(function(b){
  b.addEventListener('click', function(){ setLang(b.getAttribute('data-lang')); });
});
apply();
})();
</script>
</body>
</html>
"""

html = BODY.replace("__CSS__", CSS)
html = html.replace("__HREFLANG__", HREFLANG_GUIDE)
html = html.replace("__JSONLD__", JSONLD_GUIDE)
html = html.replace("__T__", json.dumps(T, ensure_ascii=False, separators=(",", ":")))
html = html.replace("__DISP__", json.dumps(DISP, ensure_ascii=False))

# sanity: the embedded JSON parses back
_js = html.split("var T = ", 1)[1].split(";\nvar TELDISP", 1)[0]
Tb = json.loads(_js)
assert len(Tb) == 5 and len(Tb["ko"]["cards"]) == 8
for lang, d in Tb.items():
    for i, c in enumerate(d["cards"]):
        assert c["id"] == IDS[i], (lang, i, c["id"])
        assert c["tel"] == TEL[i], (lang, i, c["tel"])
        assert re.fullmatch(r"\d+", c["tel"])
        if "tel2" in c:
            assert re.fullmatch(r"\d+", c["tel2"]["tel"])

os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, "w", encoding="utf-8").write(html)
print("WROTE", OUT, len(html), "bytes")

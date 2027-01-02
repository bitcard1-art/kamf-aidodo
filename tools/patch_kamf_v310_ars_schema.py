#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""KAMF sw v310 — 외부 AI 참조 보강: JSON-LD(schema.org) + hreflang를 공공 ARS 3개 페이지에 삽입.

대상 (ars-guide 는 tools/build_kamf_v310_ars_guide.py 가 생성):
  · public/ars-directory/index.html
  · public/ars/index.html
  · public/notice/index.html

원칙: 모든 값은 그 페이지에 실제로 적힌 공식 확인 내용만 사용한다.
  · 미확인 메뉴(한전 세부·도시가스 ARS 2번·182 메뉴 번호·126 외국어 등)는 확정하지 않고 '미확인'으로 명시
  · 비수탁(대납·수탁 없음) — potentialAction PayAction 은 공식 창구(위택스)로만 연결
  · 멱등: 이미 삽입된 경우(마커 id) 건너뜀
"""
import json, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
ALL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
def hours(days, opens, closes):
    return {"@type": "OpeningHoursSpecification", "dayOfWeek": days, "opens": opens, "closes": closes}
H_TAX = hours(ALL_DAYS, "07:00", "23:30")
H_247 = hours(ALL_DAYS, "00:00", "23:59")
H_WEEKDAY = hours(WEEKDAYS, "09:00", "18:00")
H_NTS_QUICK = hours(ALL_DAYS, "06:00", "22:00")

ORG = {"@type": "Organization", "name": "KRSYS × 캄프 공공", "url": "https://kamf.aidodo.kr/public/"}
WEBSITE = {"@type": "WebSite", "@id": "https://kamf.aidodo.kr/#website", "name": "KAMF · AIDODO", "url": "https://kamf.aidodo.kr/"}
PAY_ACTION = {
    "@type": "PayAction",
    "name": "지방세·공과금은 공식 창구에서 직접 납부 (캄프는 결제하지 않음 · 비수탁)",
    "target": "https://www.wetax.go.kr",
    "description": "공식 납부 창구(위택스)로 연결되는 안내 링크입니다. 캄프는 결제를 대행하거나 돈을 받지 않습니다.",
}
NON_CUSTODIAL = "비수탁(대납·수탁 없음) — 캄프는 세금·요금을 대신 내거나 접수하지 않습니다. 본인 입력·본인 승인만 안내합니다."

LANGS = ["ko", "en", "vi", "ja", "zh"]

def hreflang_block(base):
    lines = ['<link rel="alternate" hreflang="%s" href="%s?lang=%s">' % (l, base, l) for l in LANGS]
    lines.append('<link rel="alternate" hreflang="x-default" href="%s">' % base)
    return "\n".join(lines)

def web_cp(base, name):
    return {"@type": "ContactPoint", "name": name, "url": base, "contactType": "안내 페이지",
            "availableLanguage": ["ko", "en", "vi", "ja", "zh"], "hoursAvailable": H_247,
            "description": "5개국어(한국어·English·Tiếng Việt·日本語·中文) 안내를 24시간 제공하는 웹 페이지입니다. 전화 상담 창구가 아니며 결제·납부를 대행하지 않습니다(비수탁)."}

# ── 1) /public/ars-directory/ ────────────────────────────────────────────────
DIR = "https://kamf.aidodo.kr/public/ars-directory/"
DIR_CONTACTS = [
    web_cp(DIR, "공공·생활 요금 공식 ARS 번호표 (웹)"),
    {"@type": "ContactPoint", "name": "행정안전부 지방세입 ARS · 142-211 (서울시 제외 전국 공통 · 위택스)",
     "telephone": "142-211", "contactType": "공공 요금 ARS", "availableLanguage": "ko", "hoursAvailable": H_TAX,
     "description": "지방세입 ARS 전국 공통(서울 제외) · 07:00~23:30 / 365일 · 지방세·세외수입·환경개선부담금·교통유발부담금·주정차위반과태료·상하수도요금 등 납부·조회. 법인 납세자 사용 불가는 지자체 안내 기준."},
    {"@type": "ContactPoint", "name": "서울특별시 지방세·상하수도 ARS · 1599-3900",
     "telephone": "1599-3900", "contactType": "공공 요금 ARS", "availableLanguage": "ko", "hoursAvailable": H_247,
     "description": "서울시 지방세와 상하수도요금 공통 ARS · 365일 24시간 · 상담 1566-3900. 120다산콜센터 외국어 상담은 02-120 → 9번."},
    {"@type": "ContactPoint", "name": "국세상담센터 (국세청) · 126",
     "telephone": "126", "contactType": "세금 상담 ARS", "availableLanguage": "ko", "hoursAvailable": H_WEEKDAY,
     "description": "평일 09:00~18:00 · 탈세제보 24시간 · 해외 +82-126 · 유료. 법인세 상담은 2-6-1 (2-5는 근로장려금·자녀장려금으로 법인세 아님). 126 ARS 자체 외국어 메뉴는 미확인."},
    {"@type": "ContactPoint", "name": "국세상담센터 영어 전용 상담 · +82-1588-0560",
     "telephone": "+82-1588-0560", "contactType": "세금 상담 ARS", "availableLanguage": "en", "hoursAvailable": H_WEEKDAY,
     "description": "영어 전용 상담(월~금 09:00~18:00, 11:30~13:00 제외 · 한국 시간)."},
    {"@type": "ContactPoint", "name": "국세고지·환급금 ARS 간편조회 · 1544-9944",
     "telephone": "1544-9944", "contactType": "세금 조회 ARS", "availableLanguage": "ko", "hoursAvailable": H_NTS_QUICK,
     "description": "365일 06:00~22:00 · 개인만(법인 불가) · 조회 후 가상계좌 문자 발송. 126의 7번(국세 고지 및 환급금 조회)에서 연결됨."},
    {"@type": "ContactPoint", "name": "국민건강보험공단 (건강보험·장기요양) · 1577-1000",
     "telephone": "1577-1000", "contactType": "4대보험 ARS", "availableLanguage": ["ko", "en", "zh", "vi", "uz"], "hoursAvailable": H_WEEKDAY,
     "description": "평일 09:00~18:00 · 유료. 외국어 상담 6번(61 영어·62 중국어·63 베트남어·64 우즈벡어), 7번은 서식 팩스발송·조회. 4대보험료 납부·고지·가상계좌는 통합징수(1577-1000). ARS 카드 결제는 미확인."},
    {"@type": "ContactPoint", "name": "건강보험 외국인 고객 상담 · 033-811-2000",
     "telephone": "033-811-2000", "contactType": "4대보험 ARS", "availableLanguage": ["en", "zh", "vi", "uz"], "hoursAvailable": H_WEEKDAY,
     "description": "1 영어 · 2 중국어 · 3 베트남어 · 4 우즈베크어 · 평일 09:00~18:00."},
    {"@type": "ContactPoint", "name": "국민연금공단 · 1355",
     "telephone": "1355", "contactType": "4대보험 ARS", "availableLanguage": "ko", "hoursAvailable": H_WEEKDAY,
     "description": "평일 09:00~18:00 · 해외 +82-63-713-6900. 납부·미납·자동이체는 1577-1000 통합징수. 1355 외국어 상담 메뉴는 미확인."},
    {"@type": "ContactPoint", "name": "근로복지공단 (고용·산재보험) · 1588-0075",
     "telephone": "1588-0075", "contactType": "4대보험 ARS", "availableLanguage": "ko", "hoursAvailable": H_WEEKDAY,
     "description": "평일 09:00~18:00(공휴일·토·일 휴무). 01 가입·보험료 / 02 산재보상·요양·재활 / 03 기타. 베트남어 전담 상담 032-540-4740."},
    {"@type": "ContactPoint", "name": "한국전력공사 (한전) 전기요금 · 123",
     "telephone": "123", "contactType": "공공 요금 ARS", "availableLanguage": ["ko", "en"], "hoursAvailable": H_247,
     "description": "연중무휴 24시간 ARS · 휴대전화는 지역번호+123 · 발신자 부담. 2 요금조회·납부(1 청구요금조회 · 3 신용카드 · 4 전용계좌). 7번 외국인상담은 English Speaker(영어)만 공식 표기, 중국어·베트남어 ARS는 미확인. 2027-01-04 07:00 홈페이지 점검 종료 후 재확인 예정(부분확인)."},
    {"@type": "ContactPoint", "name": "경찰청 민원콜센터 (비긴급 민원·교통조회) · 182",
     "telephone": "182", "contactType": "민원·과태료 ARS", "availableLanguage": "ko", "hoursAvailable": H_WEEKDAY,
     "description": "상담 평일 09:00~18:00 · 교통조회 ARS 365일 24시간 · 해외 +82-182 · 유료. 112는 긴급 범죄신고. 182 ARS 현행 메뉴 번호와 외국어 ARS·통역은 미확인. 과태료 납부는 이파인(efine.go.kr) 또는 가상계좌."},
    {"@type": "ContactPoint", "name": "검찰(공소청) 콜센터 — 벌금·과태료 문의 · 1301",
     "telephone": "1301", "contactType": "법원·검찰 안내", "availableLanguage": "ko", "hoursAvailable": H_WEEKDAY,
     "description": "국번 없이 1301(유료) · 09:00~18:00 · 2번 벌과금 상담 → 1번 벌금액수·납부방법. 해외 +82-2-2092-4400. 법원 사건안내 ARS 1588-9100은 2021-08-23 운영 중단."},
    {"@type": "ContactPoint", "name": "한국지역난방공사 고객상담센터 · 1688-2488",
     "telephone": "1688-2488", "contactType": "공공 요금 ARS", "availableLanguage": "ko",
     "description": "운영시간과 ARS 요금 결제 여부는 공사 공식 페이지에 표기가 없어 미확인입니다."},
]

SCHEMA_DIRECTORY = {
    "@context": "https://schema.org",
    "@graph": [
        {"@type": "WebPage", "@id": DIR + "#webpage", "url": DIR,
         "name": "공공·생활 요금 안내 — 공식 ARS 번호표 | KRSYS × 캄프 공공",
         "description": "안 내는 게 아니라, 몰라서 못 내는 일을 줄입니다 — 한국 지방세(위택스 142-211·서울 1599-3900)·상하수도·도시가스 34개사·국세청 126·경찰청 182·4대보험(건강보험 1577-1000·국민연금 1355·고용·산재 1588-0075)·한전 123·통신 3사·지역난방 1688-2488·법원 1301 공식 ARS 번호 안내 · 한국(KR) 우선 오픈",
         "inLanguage": "ko", "isPartOf": WEBSITE,
         "about": {"@id": DIR + "#service"}, "mainEntity": {"@id": DIR + "#service"},
         "datePublished": "2027-01-02", "dateModified": "2027-01-02", "publisher": ORG},
        {"@type": "GovernmentService", "@id": DIR + "#service",
         "name": "공공·생활 요금 안내 — 공식 ARS 번호표",
         "alternateName": "KAMF Public official ARS number directory",
         "serviceType": "공공·생활 요금 공식 ARS 번호·운영시간·메뉴 안내 (비수탁)",
         "description": "지방세·상하수도·도시가스 34개사·국세청 126·경찰청 182·4대보험·한전 123·통신 3사·지역난방·법원 벌금·과태료의 공식 ARS 번호를 한 곳에 정리한 안내 페이지입니다. 확인되지 않은 번호·메뉴는 미확인으로 표시하고 지어내지 않습니다. 캄프는 대납·수탁하지 않으며 공식 창구 연결과 기록만 제공합니다.",
         "provider": ORG, "areaServed": {"@type": "Country", "name": "South Korea"},
         "availableLanguage": ["ko", "en", "vi", "ja", "zh"],
         "termsOfService": NON_CUSTODIAL,
         "potentialAction": PAY_ACTION,
         "contactPoint": DIR_CONTACTS},
        {"@type": "FAQPage", "@id": DIR + "#faq",
         "mainEntity": [
             {"@type": "Question", "name": "위택스 지방세입 ARS 142-211과 서울 1599-3900은 어떻게 다른가요?",
              "acceptedAnswer": {"@type": "Answer", "text": "142-211은 서울시를 제외한 전국 공통 지방세입 ARS(07:00~23:30 / 365일)이고, 서울시는 1599-3900(365일 24시간, 상담 1566-3900)을 이용합니다."}},
             {"@type": "Question", "name": "국세청 126에서 법인세 상담은 몇 번인가요?",
              "acceptedAnswer": {"@type": "Answer", "text": "2번(세법상담) → 6번(법인세·국제조세) → 1번(법인세)입니다. 2-5는 근로장려금·자녀장려금이라 법인세가 아닙니다."}},
             {"@type": "Question", "name": "건강보험 1577-1000 외국어 상담 메뉴는 몇 번인가요?",
              "acceptedAnswer": {"@type": "Answer", "text": "6번이며 61 영어 · 62 중국어 · 63 베트남어 · 64 우즈벡어입니다. 7번은 서식 팩스발송·조회입니다. 외국인 고객 상담 033-811-2000(1 영어 · 2 중국어 · 3 베트남어 · 4 우즈베크어)도 있습니다."}},
         ]},
    ],
}

# ── 2) /public/ars/ (상하수도 ARS 5단계 예시 시연) ────────────────────────────
ARS = "https://kamf.aidodo.kr/public/ars/"
ARS_CONTACTS = [
    web_cp(ARS, "상하수도 ARS 원스톱 예시 시연 (웹)"),
    {"@type": "ContactPoint", "name": "상하수도 요금 ARS (서울) · 1599-3900 — 공식 번호표 기준",
     "telephone": "1599-3900", "contactType": "공공 요금 ARS", "availableLanguage": "ko", "hoursAvailable": H_247,
     "description": "서울시 상하수도 요금 ARS(365일 24시간 · 상담 1566-3900). 이 페이지는 예시 시연이며 실제 지자체 연동 전입니다."},
    {"@type": "ContactPoint", "name": "행정안전부 지방세입 ARS · 142-211 — 공식 번호표 기준 (서울 제외 · 상하수도요금 납부 가능)",
     "telephone": "142-211", "contactType": "공공 요금 ARS", "availableLanguage": "ko", "hoursAvailable": H_TAX,
     "description": "서울시 제외 전국 공통 지방세입 ARS(07:00~23:30 / 365일)로 상하수도요금도 납부할 수 있습니다. 이 페이지는 예시 시연이며 실제 지자체 연동 전입니다."},
]
SCHEMA_ARS = {
    "@context": "https://schema.org",
    "@graph": [
        {"@type": "WebPage", "@id": ARS + "#webpage", "url": ARS,
         "name": "① 상하수도 ARS 요금 조회·납부 — 외국인이 내 언어로 | KRSYS × 캄프 공공",
         "description": "케이알시스 × 캄프 공공 — 외국인이 내 언어로 한국어 상하수도 ARS 요금 조회·납부를 AI 통역으로 돕는 예시 시연 (실제 납부·발송 아님)",
         "inLanguage": "ko", "isPartOf": WEBSITE,
         "about": {"@id": ARS + "#service"}, "mainEntity": {"@id": ARS + "#service"},
         "datePublished": "2027-01-02", "dateModified": "2027-01-02", "publisher": ORG},
        {"@type": "GovernmentService", "@id": ARS + "#service",
         "name": "상하수도 ARS 요금 조회·납부 — 외국인이 내 언어로 (예시 시연)",
         "alternateName": "Water & sewer ARS one-stop demo in your language",
         "serviceType": "상하수도 ARS 이용 절차 예시 시연 (실제 납부·발송 아님 · 실제 지자체 연동 전)",
         "description": "상하수도 ARS 요금 조회·납부 5단계를 내 언어로 따라 해 보는 예시 시연 페이지입니다. 실제 납부·발송이 아니며 실제 지자체 연동 전이고 금액·번호는 흐름 확인용 예시입니다. 안전선: 결제 승인·비밀번호·본인 인증은 본인이 직접 하며 AI는 보거나 누르지 않습니다.",
         "provider": ORG, "areaServed": {"@type": "Country", "name": "South Korea"},
         "availableLanguage": ["ko", "en", "vi", "ja", "zh"],
         "termsOfService": NON_CUSTODIAL,
         "potentialAction": PAY_ACTION,
         "contactPoint": ARS_CONTACTS},
        {"@type": "FAQPage", "@id": ARS + "#faq",
         "mainEntity": [
             {"@type": "Question", "name": "이 페이지에서 실제로 요금이 납부되나요?",
              "acceptedAnswer": {"@type": "Answer", "text": "아니요. 예시 시연이며 실제 납부·발송이 아닙니다. 실제 지자체 연동 전이고 금액·번호는 흐름 확인용 예시입니다. 실제 납부는 본인이 공식 ARS·공식 창구에서 직접 합니다."}},
             {"@type": "Question", "name": "상하수도 요금은 어떤 공식 번호로 낼 수 있나요?",
              "acceptedAnswer": {"@type": "Answer", "text": "서울시는 1599-3900(365일 24시간 · 상담 1566-3900), 서울시를 제외한 전국 공통 지방세입 ARS 142-211(07:00~23:30 / 365일)에서도 상하수도요금을 낼 수 있습니다. 지역별 상하수도 ARS 번호는 공식 번호표(/public/ars-directory/)에서 확인하세요."}},
         ]},
    ],
}

# ── 3) /public/notice/ (고지서·체납 안내 외국어로 — 예시 시연) ──────────────────
NOTICE = "https://kamf.aidodo.kr/public/notice/"
NOTICE_CONTACTS = [
    web_cp(NOTICE, "고지서·체납 안내 외국어로 예시 시연 (웹)"),
    {"@type": "ContactPoint", "name": "행정안전부 지방세입 ARS · 142-211 — 공식 번호표 기준 (서울 제외 · 위택스)",
     "telephone": "142-211", "contactType": "공공 요금 ARS", "availableLanguage": "ko", "hoursAvailable": H_TAX,
     "description": "서울시 제외 전국 공통 지방세입 ARS(07:00~23:30 / 365일). 이 페이지는 예시 시연이며 실제 납부·발송이 아닙니다."},
    {"@type": "ContactPoint", "name": "서울특별시 ARS · 1599-3900 — 공식 번호표 기준",
     "telephone": "1599-3900", "contactType": "공공 요금 ARS", "availableLanguage": "ko", "hoursAvailable": H_247,
     "description": "서울시 지방세·상하수도 공통 ARS(365일 24시간 · 상담 1566-3900). 이 페이지는 예시 시연이며 실제 납부·발송이 아닙니다."},
]
SCHEMA_NOTICE = {
    "@context": "https://schema.org",
    "@graph": [
        {"@type": "WebPage", "@id": NOTICE + "#webpage", "url": NOTICE,
         "name": "② 고지서·체납 안내 외국어로 — 내 언어로 읽기 | KRSYS × 캄프 공공",
         "description": "케이알시스 × 캄프 공공 — 고지서·체납 안내문을 한국어·베트남어·중국어·영어로 읽고 납부 방법(ARS·위택스·무인수납기)을 고르는 예시 시연 (실제 납부·발송 아님)",
         "inLanguage": "ko", "isPartOf": WEBSITE,
         "about": {"@id": NOTICE + "#service"}, "mainEntity": {"@id": NOTICE + "#service"},
         "datePublished": "2027-01-02", "dateModified": "2027-01-02", "publisher": ORG},
        {"@type": "GovernmentService", "@id": NOTICE + "#service",
         "name": "고지서·체납 안내 외국어로 — 내 언어로 읽기 (예시 시연)",
         "alternateName": "Read bill & overdue notices in your language (demo)",
         "serviceType": "고지서·체납 안내문 외국어 요약·납부 방법 안내 예시 시연 (실제 납부·발송 아님)",
         "description": "알림톡 [외국어로 고지서 보기]를 눌러 고지서·체납 안내·납부기한을 내 언어로 읽고 납부 방법(ARS·위택스·무인수납기)을 고르는 예시 시연입니다. 외국어 요약은 이해를 돕기 위한 예시이며, 세액 확정과 법적 효력은 한국어 원본 고지서와 공식 창구(위택스·지자체)가 기준입니다. 결제 승인·비밀번호·본인 인증은 본인이 직접 합니다.",
         "provider": ORG, "areaServed": {"@type": "Country", "name": "South Korea"},
         "availableLanguage": ["ko", "en", "vi", "ja", "zh"],
         "termsOfService": NON_CUSTODIAL,
         "potentialAction": PAY_ACTION,
         "contactPoint": NOTICE_CONTACTS},
        {"@type": "FAQPage", "@id": NOTICE + "#faq",
         "mainEntity": [
             {"@type": "Question", "name": "이 페이지의 외국어 고지서 내용이 법적 효력이 있나요?",
              "acceptedAnswer": {"@type": "Answer", "text": "아니요. 이해를 돕기 위한 외국어 요약(예시)입니다. 세액 확정과 법적 효력은 한국어 원본 고지서와 공식 창구(위택스·지자체)가 기준입니다."}},
             {"@type": "Question", "name": "고지서 요금은 어떤 방법으로 낼 수 있나요?",
              "acceptedAnswer": {"@type": "Answer", "text": "ARS 전화(위택스 지방세입 ARS 142-211·서울 1599-3900), 위택스 공식 사이트(wetax.go.kr), 행정복지센터 무인수납기 중에서 고릅니다. 결제 승인·비밀번호·본인 인증은 본인이 직접 합니다."}},
         ]},
    ],
}

PAGES = [
    ("public/ars-directory/index.html", "https://kamf.aidodo.kr/public/ars-directory/", SCHEMA_DIRECTORY, "kamf-ars-directory-jsonld"),
    ("public/ars/index.html", "https://kamf.aidodo.kr/public/ars/", SCHEMA_ARS, "kamf-ars-demo-jsonld"),
    ("public/notice/index.html", "https://kamf.aidodo.kr/public/notice/", SCHEMA_NOTICE, "kamf-ars-notice-jsonld"),
]

for rel, base, schema, jid in PAGES:
    p = os.path.join(ROOT, rel)
    s = open(p, encoding="utf-8").read()
    # validation: json parses + no </script> sequence + no forbidden tokens
    js = json.dumps(schema, ensure_ascii=False)
    json.loads(js)
    assert "</" not in js, rel
    for bad in ["bitcard1", "gmail.com", "supabase"]:
        assert bad not in js.lower(), (rel, bad)
    if f'id="{jid}"' in s:
        print("SKIP (already patched)", rel)
        continue
    canon = '<link rel="canonical" href="%s">' % base
    assert s.count(canon) == 1, (rel, "canonical not found/unique")
    block = canon + "\n" + hreflang_block(base) + '\n<script type="application/ld+json" id="%s">%s</script>' % (jid, js)
    s = s.replace(canon, block, 1)
    open(p, "w", encoding="utf-8").write(s)
    print("PATCHED", rel, "jsonld bytes", len(js))

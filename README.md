# kamf.aidodo.kr — KAMF · AIDODO 매장 AI 디렉토리 & AI 매니저

소상공인·글로벌 매장용 **매장 AI 디렉토리 + AI 매니저** 화면 프로토타입 (정적 사이트, GitHub Pages).
3개국어(KO·EN·VI), 인터랙티브 체험존, 매장 디렉토리 14곳(샘플), 1클릭 동의 모달, PANC AI 명함 연동, 도입 신청 폼(실제 접수).

- 라이브: https://kamf.aidodo.kr/ (커스텀 도메인 + Enforce HTTPS)
- 저장소: https://github.com/bitcard1-art/kamf-aidodo
- 운영: 주식회사 케이알시스 (KRSYS Inc.)

## 구조

```
index.html            단일 페이지 (KO 마크업 + data-i18n 키)
assets/styles.css     디자인 시스템 (KAMF 민트/틸, 에코 밴드 골드)
assets/i18n.js        EN·VI 사전 + aria 라벨 + meta
assets/app.js         체험존 상태·디렉토리·동의 모달·RFQ 폼
assets/*.jpg          매장 사진 13장 (생성 이미지, 1200px) + 썸네일(*-thumb.jpg) + og-kamf.jpg
CNAME                 kamf.aidodo.kr
llms.txt / robots.txt / sitemap.xml
screenshots/          01-hero-ko · 02-seoul-restaurant-demo · 03-store-info-panc
```

## 체험존

- 매장 전환: `서울식당` ↔ `나트랑 해변 시푸드` (베트남 매장은 베트남어로 응대 · 배지 표시)
- 왼쪽 메뉴: 대화 · 고객 요청(2) · 예약·일정 · 사업장 정보(PANC 명함 카드) · 결과
- 대화 칩: 주말 홍보물 / 예약 문의 2건 / 주차·차량 안내 / 부가세·매출 요약
- 결과 미리보기: 홍보물(캔버스로 **PNG 실제 다운로드**, 1080×1350) · 예약 확인 카드(확정/보류) · 안내 문구(.txt) · 매출·부가세 표

## PANC AI 명함 연동

- 사업장 정보 패널: `PANC · 자동 조인` 배지 + 사장님 명함 카드 + **PANC 명함 열기** 버튼
  → https://panc.krsys.net/card/cmvv6c7eb009jnbb2hehlkf2u (대표님 실제 PANC 명함)
- 고객 요청 목록의 `PANC ↗`, 동의 모달의 `PANC 명함 보기 ↗` 도 같은 링크
- 안내 문구로 "연동 예시 — 실제 도입 시 사장님 명함으로 연결" 임을 명시

## 매장 디렉토리 (샘플 14곳)

한국 6 (서울식당 · 성수 로스터리 · 광안리 횟집 · 종로 손칼국수 · 판교 점심집 · 제주 흑돼지) ·
베트남 나트랑 4 (Bến Cảng Seafood · Nha Trang Beach Spa · Phở Sớm Mai · Cà Phê Biển Xanh) ·
일본 2 (麺処 たなか · お好み焼き まる) · 대만 2 (牛肉麺 老張 · 珍珠奶茶 小島)
필터: 전체 · 한국 · 베트남 · 일본 · 대만 + 한식 · 카페 · 해산물 · 스파 (검색 병행)

## 도입 신청 폼

`POST https://b2b-aidodo-api.onrender.com/api/rfq` 로 실제 접수합니다.

- 1차 경로: JSON fetch (응답의 접수번호·필드 오류를 그대로 표시)
- 2차 경로: `ALLOWED_ORIGINS` 에 `kamf.aidodo.kr` 이 없어 CORS 로 응답을 읽을 수 없을 때,
  숨은 form POST(application/x-www-form-urlencoded)로 같은 API에 실제 접수 (서버가 이 인코딩을 파싱함을 확인)
- **개선 여지**: Render 의 `ALLOWED_ORIGINS` 에 `https://kamf.aidodo.kr` 을 추가하면 1차 경로로 접수번호까지 화면에 표시됩니다.
- 테스트 제출은 남기지 않았습니다. 검증은 잘못된 본문(400 validation_failed)으로만 수행했습니다.

## 사실 관계

- 체험존 대화·홍보물·정산 요약은 **시안 재현 예시**이며 실제 AI 응답이 아니고 저장·전송되지 않습니다.
- 디렉토리 14곳은 **샘플**입니다(공공데이터 형식 참고). 실제 사업장·동의가 아닙니다.
- 매장 사진은 AI로 생성한 이미지이며 특정 실제 매장의 사진이 아닙니다.

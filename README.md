# kamf.aidodo.kr — KAMF · AIDODO 매장 AI 디렉토리 & AI 매니저

소상공인·글로벌 매장용 **매장 디렉터리(지도 중심) + AI 매장 매니저** 화면 프로토타입 (정적 사이트, GitHub Pages).
5개국어(KO·EN·VI·JA·ZH), 통합 검색(키워드 + 문장) · Leaflet/OpenStreetMap 지도 타겟팅 · AI 한 줄 요약 · 지도 영역 AI 스캔 · 상황 칩, 실증 1호 매장 2곳(서울식당·옌 스파) 플레이스, 사장님 로그인 뒤 관리자 화면(15곳 동의 데모·평점/리뷰 분석·Verified·도입), 홈 화면에 추가(PWA).

- 라이브: https://kamf.aidodo.kr/ (커스텀 도메인 + Enforce HTTPS)
- 저장소: https://github.com/bitcard1-art/kamf-aidodo
- 운영: 주식회사 케이알시스 (KRSYS Inc.)

## 화면 구조 — 지도 중심 공개 디렉터리 + 사장님 관리자 (2026-12-12 8차 개편)

- 첫 화면은 **소상공인 매장 디렉터리**입니다. ① 통합 검색창 하나(키워드 + 문장) + 빠른 칩 4개 + 상황 칩 4개 ② Leaflet·OpenStreetMap 지도(실증 2곳 좌표 핀 + AI 한 줄 말풍선)와 매장 카드 ③ 전국 DB 현황 + B2B(aidodo.kr/directory/) 연결. 지도를 옮기면 `이 지도 안에서 AI 스캔`이 켜져 현재 영역의 매장만 상태 배지로 표시합니다.
- 검색어에 시·군·구 이름(`강남구 맛집`)뿐 아니라 **읍·면·동 이름**(`보라동 맛집`, `신갈동 맛집`)이 들어와도 그 동이 속한 시·군·구로 자동 전환하고 **행정동 필터까지** 걸어 그 동 매장만 보여 줍니다(`data/dong-index.json` 3,941개 동명). 동명이 여러 지역에 겹치면(`중앙동`) 현재 지역에 있을 때만 동 필터를 걸고 함부로 지역을 바꾸지 않습니다. 전환 시 지도는 1.2초 동안 지금 위치에서 그 지역·동으로 날아가며 확대됩니다. 검색·칩을 고르면 결과 상위 12곳을 `POST /v1/kamf/places-batch-score` 로 한 번에 3사 종합 분석해 카드에 `KAMF 추천 ★4.x` 단일 배지와 AI 1줄 평가를 채우고 점수순으로 다시 세웁니다(분석 전 1차 리스트는 즉시 표시, 스크롤·모달 중에는 `[점수순으로 정렬]` 버튼으로 미룸).
- **베트남 나트랑**을 해외 확장 1호 거점으로 추가했습니다. 시·도 목록 끝 `베트남 · 나트랑 (Nha Trang)`을 고르거나 검색어에 `나트랑 맛집`·`나트랑 스파`·`Nha Trang cafe`를 넣으면 그 지역으로 전환되고, OpenStreetMap(ODbL)에서 수집한 1,003곳이 한국 매장과 같은 카드·지도·`KAMF 추천`으로 동작합니다(`data/nhatrang-merchants.json`).
- **일본 도쿄 21,314곳 · 대만 타이베이 17,441곳**을 더했습니다. 시·도 목록의 `일본 · 도쿄 (Tokyo 5구)` · `대만 · 타이베이 (Taipei)` 또는 `도쿄 카페` · `시부야 맛집` · `타이베이 카페` · `중정 카페`처럼 검색하면 전환되고, 구(区·區) 이름만 넣어도 그 구만 걸러 봅니다(`시부야` → 渋谷区, `중정` → 中正區). `?region=JP_TOKYO` · `?region=TW_TAIPEI` 딥링크 지원. 자료는 OpenStreetMap(ODbL)과 대만 관광서 등록값이며, 한국어 상호가 없으면 영어·현지 상호로 표기합니다(`data/tokyo-merchants.json` · `data/taipei-merchants.json`).
- 매장 카드나 핀 팝업의 `매장 페이지 열기`로 **고객용 플레이스**(`#store-seoul`·`#store-yenspa`, 홈·메뉴·예약·문의·정보·AI 매장 매니저·리뷰 초안)에 들어가고, 상단 `← 매장 지도로 돌아가기`로 돌아옵니다.
- 상단 `사장님 로그인` → **관리자 화면**(`#owner`·`#ai`·`#edit`·`#reviews`·`#dir` 동의 데모·`#verified`·`#about`)은 오른쪽 사이드 드로어(`#siteDrawer`)에서 고릅니다.
- 모바일에서는 워크스페이스의 업무 메뉴(고객 요청·예약·검증 기록·사업장 정보·비서 대화·결과 보관함)도 **☰ 업무 드로어**로 접혀 첫 화면은 비서 대화 한 화면만 보입니다.
- 딥링크: `#ai`(기본) · `#directory` · `#verified` · `#about` · `#apply`(소개·도입의 신청 폼)

## 구조

```
index.html            단일 페이지 (KO 마크업 + data-i18n 키)
manifest.webmanifest  PWA 매니페스트 (standalone, start_url /, 아이콘 192·512·maskable)
sw.js                 서비스 워커 (오프라인 셸 + 자산 캐시)
assets/styles.css     디자인 시스템 (KAMF 민트/틸, 에코 밴드 골드)
assets/i18n.js        EN·VI·JA·ZH 사전 + aria 라벨 + meta
assets/app.js         체험존 상태·디렉토리·동의 모달·RFQ 폼·SW 등록
assets/icon-*.png     홈 화면 아이콘 (192·512·maskable 512) + apple-touch-icon 180
assets/*.jpg          매장 사진 (생성 이미지, 1200px) + 썸네일(*-thumb.jpg) + og-kamf.jpg
CNAME                 kamf.aidodo.kr
llms.txt / robots.txt / sitemap.xml
screenshots/          배포 검증 스크린샷
```

## 체험존

- 매장 전환: `서울식당`(전북 익산 신동, 실증 1호) ↔ `옌 스파 Nha Trang`(실증 1호) — 베트남 매장은 베트남어 응대 배지 표시
- 서울식당 실제 정보: 전북특별자치도 익산시 동서로33길 76 · 0507-1340-2450 · 월~토 10:30–22:00(브레이크 14:00–17:00, 라스트오더 21:20) · 일요일 휴무 · 삼겹살 13,000 / 제육볶음 12,000 / 김치찌개 10,000 · 1층 실내 + 2층 야외 루프탑 · 구글 지도 링크
- 왼쪽 메뉴: 고객 요청(2) · 예약·일정 · 검증 기록 · 사업장 정보(PANC 명함 카드) · 비서 대화 · 결과 보관함
- 대화 칩: 주말 홍보물 / 예약 문의 2건 / 위치·영업시간 안내 / 유입·만족도 집계 / 부가세·매출 정리
- 결과 미리보기: 홍보물(캔버스로 **PNG 실제 다운로드**, 1080×1350) · 예약 확인 카드(확정/보류) · 안내 문구(.txt) · 매출·부가세 표

## PWA (홈 화면에 추가)

- `manifest.webmanifest`: `display: standalone`, `start_url: /`, `theme_color #0E5B52`, 아이콘 `192`·`512`·`maskable 512` + `apple-touch-icon 180`
- `sw.js`: 셸(`/`, `index.html`, `styles.css`, `app.js`, `i18n.js`, 아이콘) 사전 캐시, 내비게이션은 네트워크 우선·오프라인 시 셸, 자산은 캐시 우선 + 백그라운드 갱신
- 등록: `assets/app.js`에서 `load` 후 `navigator.serviceWorker.register('/sw.js')`

## PANC AI 명함 연동

- 사업장 정보 패널: `PANC · 사장님 직통` 배지 + 사장님 카드 + **PANC 명함 열기** 버튼
  → https://panc.krsys.net/card/cmvv6c7eb009jnbb2hehlkf2u (대표님 실제 PANC 명함, 연동 예시)
- 고객 요청 목록의 `PANC ↗`, 동의 모달의 `PANC 명함 보기 ↗` 도 같은 링크
- 안내 문구로 "연동 예시 — 실제 도입 시 사장님 명함으로 연결" 임을 명시

## 매장 디렉토리 (15곳)

실증 1호 2곳: 서울식당(전북 익산) · 옌 스파 Nha Trang ·
샘플 13곳: 한국 5(성수 로스터리 · 광안리 횟집 · 종로 손칼국수 · 판교 점심집 · 제주 흑돼지) ·
베트남 나트랑 4(Bến Cảng Seafood · Nha Trang Beach Spa · Phở Sớm Mai · Cà Phê Biển Xanh) ·
일본 2(麺処 たなか · お好み焼き まる) · 대만 2(牛肉麺 老張 · 珍珠奶茶 小島)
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
- 서울식당: 주소·전화·영업시간·휴무·대표 메뉴·루프탑은 매장 확인 정보, 예약·검증 기록·세금 수치는 화면 예시입니다.
- 옌 스파: 주소·영업시간·코스 가격은 매장 확인 정보입니다.
- 나머지 13곳은 **샘플**입니다(공공데이터 형식 참고). 실제 사업장·동의가 아닙니다.
- 매장 사진은 AI로 생성한 이미지이며 특정 실제 매장의 사진이 아닙니다.

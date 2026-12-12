# kamf.aidodo.kr — KAMF · AIDODO 매장 AI 디렉토리 & AI 매니저

소상공인·글로벌 매장용 **매장 AI 디렉토리 + AI 매니저** 화면 프로토타입 (정적 사이트, GitHub Pages).
5개국어(KO·EN·VI·JA·ZH), 인터랙티브 체험존, 매장 디렉토리 15곳(실증 2 + 샘플 13), 1클릭 동의 모달, PANC AI 명함 연동, 도입 신청 폼(실제 접수), 홈 화면에 추가(PWA).

- 라이브: https://kamf.aidodo.kr/ (커스텀 도메인 + Enforce HTTPS)
- 저장소: https://github.com/bitcard1-art/kamf-aidodo
- 운영: 주식회사 케이알시스 (KRSYS Inc.)

## 화면 구조 — 한 화면에 한 뷰 (2026-12-12 6차 개편)

- 첫 화면은 **매장 AI 워크스페이스 하나**입니다. 긴 히어로·체크리스트 없이 한 줄 안내 + 워크스페이스가 바로 뜹니다.
- 상단 헤더는 **브랜드(KAMF) · 언어(KO EN VI JA ZH) · 내 계정 · ☰ 메뉴**만 남겼고, `매장 AI` / `매장 디렉토리` / `Verified 검증` / `소개·도입` 은 **오른쪽 사이드 드로어(`#siteDrawer`)** 에서 고릅니다.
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

# 배포·검증 기록 — kamf.aidodo.kr

## 2026-12-12 (6차) — 쇼케이스형 단일 뷰 개편 (한 화면에 한 뷰 + 사이드 메뉴)

지시(08:51): `"Kamf도 한번에 나열 하니까 복잡해보여"`, **"Showcase 처럼"** → 추가 지시 **"복잡한건 사이드메뉴로"**.

- **첫 화면 = 매장 AI 워크스페이스 하나**
  - 긴 히어로·5개 체크리스트(`demo-note`) 제거 → 한 줄 안내(`매장 AI · 체험존` / `매장 AI 매니저, 지금 눌러 보세요`) + `도입 문의 →` 버튼만 두고 워크스페이스가 화면 위쪽부터 바로 보이게
  - 모바일(390)에서는 안내 문구를 접고 워크스페이스를 `height:min(70vh,660px)`로 잡아 **대화·입력창이 한 화면에** 들어오게
- **한 화면에 한 뷰 (4개)** — `#view-ai`(기본, `#ai`) · `#view-dir`(`#directory`) · `#view-verified`(`#verified`) · `#view-about`(`#about`, 개념 4단계 + PANC 역할 + 도입 신청 폼)
  - 나머지 뷰는 `hidden`, 딥링크·뒤로가기 지원(`#concept`·`#demo`·`#apply`는 기존 링크 호환으로 매핑)
- **상단 헤더 초간단**: 브랜드 `KAMF` · 언어 `KO EN VI JA ZH` · `내 계정` · **`☰ 메뉴`** 만 남기고 인라인 내비(`hdr-nav`) 제거
- **전체 메뉴 = 오른쪽 사이드 드로어**(`#siteDrawer`): `매장 AI` / `매장 디렉토리` / `Verified 검증` / `소개·도입` + 바로가기(도입 신청 · 내 계정 · cs@krsys.net · llms.txt). 배경 veil·ESC·포커스 이동·`aria-expanded` 처리
- **워크스페이스 업무 메뉴도 사이드 메뉴로**: 모바일(≤1000)에서 좌측 레일을 **`☰ 업무` 드로어**로 접어 첫 화면은 비서 대화 한 화면만. 사이드바 그룹 부제(`손님·외부 AI·PANC`, `홍보물·세금·정산`)와 동작 없던 `설정`·`업무 비서` 버튼 제거
- 유지: 5개국어(`i18n.js`, 신규 19키 × EN·VI·JA·ZH), SEO/OG 메타, `manifest.webmanifest`, `sw.js`(v9), 아이콘, `llms.txt`, `README.md`, 실증 1호 서울식당·옌 스파 정보와 체험존 기능(요청·예약·검증·사업장·비서 대화·결과 보관함·PANC·1080×1350 PNG)
- 자산 캐시 `v=20261212aj` · SW `kamf-v9-20261212aj`

### 이번 배포 검증 (라이브 https://kamf.aidodo.kr/)

| 항목 | 결과 |
|---|---|
| Pages 빌드·`/` | 200 · `v=20261212aj` 로드 확인 |
| 첫 화면(1440) | 헤더(브랜드·언어·계정·메뉴) + 한 줄 안내 + 워크스페이스. 세로 나열·체크리스트 없음 |
| 첫 화면(390) | 헤더 + 제목/도입 문의 + 워크스페이스 상단(☰ 업무·매장 전환·미리보기) + 대화·입력창이 한 화면(844)에 |
| 뷰 전환 | `☰ 메뉴` → 드로어에서 4개 뷰 전환·현재 뷰 표시·드로어 자동 닫힘. 딥링크 `#directory`·`#verified`·`#about` 직접 열기 확인 |
| 업무 드로어(390) | `☰ 업무` → 고객 요청·예약·일정·검증 기록·사업장 정보·비서 대화·결과 보관함 + 닫기·veil 닫힘 |
| 5개국어 | KO·EN·VI·JA·ZH 전환 확인(신규 키 포함, JA 스크린샷 35·36) |
| 가로 오버플로 | 390 `documentElement.scrollWidth 376` (뷰 4개 동일) · 1440 없음 |
| h1 | 페이지당 1개(첫 화면) — 소개 히어로는 h2로 내려 위계 정리 |

스크린샷: `24-desktop-1440-ai-ko` ~ `36-mobile-390-menu-drawer-ja` (위 `screenshots/`)

- 남은 일: PANC 명함을 황경현 사장님 본인 명함으로 교체, 주차·예약 규칙 확인 후 반영, 실제 매장 사진·2층 루프탑 사진 교체.

## 2026-12-12 (5차) — 서울식당 실정보(전북 익산 신동) 반영 · 5개국어 동기화 · 홈 화면에 추가(PWA)

- 커밋: `e8b8da5`(서울식당 실정보·PWA), `fa03e57`(검증용 임시 프레임), `40f41a7`(기록·스크린샷, 프레임 삭제), `027dcf8`(디렉토리 지역 라벨 `익산` 번역), `f40c2d0`(자산 네트워크 우선·SW v3)
- **서울식당 실제 정보로 교체**(2026-12-12 Google Maps·다이닝코드·공공데이터 확인)
  - 주소 `전북특별자치도 익산시 동서로33길 76 (신동 811-1)` · 전화 `0507-1340-2450` · 인허가일 2020-06-24
  - 영업 `월~토 10:30–22:00`, 브레이크 `14:00–17:00`, 라스트오더 `21:20`, **매주 일요일 정기휴무**
  - 대표 메뉴 `삼겹살 13,000 · 제육볶음 12,000 · 김치찌개 10,000` · 기본 구성 `계란후라이·밑반찬·김치찌개` · 자리 `1층 실내 + 2층 야외 루프탑`
  - 지도 `https://maps.google.com/?cid=7983640968865421234` — 사업장 정보 패널·디렉토리 카드·안내 문구에 링크 추가
- **확인되지 않은 값 제거**: 주차 3대·30분 무료, 단체 12석, 예약 4인 이상, 창가 자리, `02-000-0000`, 익선동 공영주차장 → 주차는 `매장 문의(0507-1340-2450)`, 주차 안내 칩을 `위치·영업시간 안내`로 교체
- **화면 데이터 정합**: 예약·일정은 일요일 정기휴무 반영(12/13 휴무, 12/14 점심 예약), 고객 요청 2건은 `루프탑 예약`·`브레이크타임/라스트오더 문의`로, PANC 페르소나는 가상 이름(`김서울`) 대신 `사장님`으로 정리
- **5개국어 동기화**: `data-i18n*` 318키 × EN·VI·JA·ZH 누락 0, `STORES`의 5개 언어 배열 누락 0(검사 스크립트로 확인). 디렉토리 카드 `KR · 익산`, `한식·고기 · 전북 익산 신동`, hero 질문(`익산 신동 삼겹살집, 오늘 몇 시까지 해요?`), meta/og/twitter 설명, `llms.txt`·`README` 동시 갱신
- **홈 화면에 추가(PWA)**
  - `manifest.webmanifest`: `display: standalone`, `start_url: /`, `theme_color #0E5B52`, 아이콘 `192`·`512`·`maskable 512`, 바로가기 2개(체험존·디렉토리)
  - `sw.js`: 셸(`/`, `index.html`, `manifest`, `styles.css`, `app.js`, `i18n.js`, 아이콘) 사전 캐시, 내비게이션·자산 모두 **네트워크 우선**·오프라인에서만 캐시 폴백(배포 직후 옛 파일이 보이지 않게). 캐시 버전 `kamf-v3-20261212ad`
  - 아이콘: `assets/icon-192.png`, `assets/icon-512.png`, `assets/icon-maskable-512.png`, `assets/apple-touch-icon.png` (브랜드 4각 별·#0E5B52)
  - `index.html`에 manifest·apple-touch-icon·apple-mobile-web-app 메타, `app.js`에서 `navigator.serviceWorker.register('/sw.js')`
  - 자산 캐시 버전 `v=20261212ad`
- **언어 전환 보정**: 디렉토리 카드 지역 라벨을 `data-region="iksan"` + `REGION.iksan`으로 옮겨 EN·VI·JA·ZH에서도 `Iksan·益山`으로 표시(기존에는 한국어 `익산`이 남았음)

### 이번 배포 검증 (라이브 https://kamf.aidodo.kr/)

| 항목 | 결과 |
|---|---|
| Pages 빌드 | `built` (deploy `e8b8da5`) |
| `/` | 200 · 73,683 bytes |
| `/manifest.webmanifest` | 200 · `application/manifest+json` · 1,570 bytes |
| `/sw.js` | 200 · `application/javascript` |
| `/assets/icon-192.png` · `icon-512.png` · `icon-maskable-512.png` · `apple-touch-icon.png` | 200 · `image/png` (7,575 / 22,549 / 12,418 / 4,052 bytes) |
| 서비스 워커 등록 | scope `https://kamf.aidodo.kr/` · state `activated` |
| manifest 연결 | `link[rel=manifest]`·`apple-touch-icon`·`theme-color #0E5B52` 확인 |
| 서울식당 사업장 정보 | 주소·전화·영업시간(브레이크·LO)·일요일 휴무·자리·예약·주차·대표 메뉴·기본 구성·지도 링크 표시 |
| 디렉토리 카드 | `KR · 익산` / `한식·고기 · 전북 익산 신동` / 삼겹살 13,000 / 브레이크 14–17 / 일요일 휴무 / 지도 링크 |
| 뷰포트 1440 · 390 | 데스크톱 1440×800·모바일 390×844 프레임으로 확인(가로 스크롤·겹침 없음) |
| 5개국어 키 | 누락 0 · 미사용 키 0 |

스크린샷: `19-desktop-1440-seoul-info-ko.png`, `20-desktop-1440-seoul-info-panc-ko.png`, `21-desktop-1440-seoul-directory-ko.png`, `22-mobile-390-seoul-demo-ko.png`, `23-mobile-390-seoul-directory-ko.png`

- 남은 일: PANC 명함을 황경현 사장님 본인 명함으로 교체, 주차·예약 규칙 확인 후 반영, 실제 매장 사진·2층 루프탑 사진 교체.

## 2026-12-12 (4차) — 실증 1호 두 매장(서울식당 ↔ 옌 스파 Nha Trang) · Verified by KAMF · KAMF/PANC 역할 분리

- 커밋: `5841cb1`(Verified by KAMF 1차), `57a988f`(샘플 카드·CJK 줄바꿈), `de28a80`(실증 1호 매장·전환 탭·집계), `ce6b253`(KAMF/PANC 역할 분리), 이후 스크린샷·기록 커밋
- **실증 1호 매장 확정**: 🇰🇷 서울식당 / 🇻🇳 Yen Spa Nha Trang. 체험존 상단 두 개 탭으로 원클릭 전환(`.shop-pill`, `aria-pressed` 동기화). 기존 나트랑 시푸드 가상 매장은 체험존에서 제거.
- **옌 스파 실제 정보 반영**(매장 제공): 주소 `132/23 Hùng Vương · 6T Quân Trấn, Lộc Thọ, Nha Trang, Khánh Hòa`, 영업 `10:00–22:00` 매일, `+84 905 072 018` · 카카오톡 `yenspa123`, 아로마 60분 250,000₫ / 90분 370,000₫ / 120분 480,000₫, 핫스톤 60분 270,000₫ / 90분 400,000₫, 입장 설문 → 마사지 → 요거트·유입/품질 체크.
- **Verified by KAMF 섹션**(#verified, nav `검증`): 조작 리뷰 문제 → 3단계 검증(① AI 비서 예약·QR 체크인 ② 영수증·결제 TRACE 해시 ③ 불만·개선 이력) → 옌 스파 검증 기록 예시 카드(배지 3종·TRACE·피드백/조치 타임라인) → 체험존 CTA.
- **체험존 검증 플로우**: 사이드바 🌐 외부 AI 매니저 그룹에 `검증 기록` 추가. 예약·체크인(·옌 스파는 입장 설문) 증명이 표시되고, 유입 경로(4)·서비스 품질(3)·다과 품질(3)을 모두 선택해야 `Verified by KAMF 기록 만들기`가 활성화 → TRACE 해시가 붙은 검증 기록 카드가 결과 미리보기에 생성(복사·내려받기).
- **내부 AI 비서 확장**: `유입 경로·만족도 집계` 칩 → 7일 검증 기록 집계표(유입 4·만족도 3·조치 완료). 두 매장 모두 제공.
- **역할 분리(KAMF↔PANC)**: 개념 섹션에 `역할 구분 · KAMF와 PANC` 스트립(손님↔매장 KAMF / 사장님·사람↔에이전시·기업 PANC). PANC 버튼은 히어로·대화 헤더·사업장 정보 패널·동의 모달에서 `사장님 직통 · B2B 제휴 (PANC)`로 표기하고, 사업장 패널에 `손님 예약·검증은 KAMF · 여행사·에이전시·B2B 제휴는 PANC` 안내 추가.
- **디렉토리 15곳**: 옌 스파 카드(실제 주소·코스·가격)와 서울식당에 `실증 1호` 배지, 나머지 13곳은 샘플임을 명시.
- **llms.txt**: `Verified by KAMF (Anti-Fake Review / Proof-of-Visit TRACE)`, `실증 1호 매장` 상세, `역할 구분 — KAMF와 PANC` 절 추가.

### 이번 배포 검증 (Chrome, 라이브 https://kamf.aidodo.kr/)

| 항목 | 결과 |
|---|---|
| 5개국어 키 | `data-i18n*` 311키 × 5개 언어 전수 존재(빠짐 0, 안 쓰는 키 0), 모든 항목 4개 번역 보유 |
| KO 섹션·샘플 카드 | 검증 3단계 카드·TRACE 샘플·타임라인·CTA 정상 |
| 실증 매장 전환 | 서울식당 ↔ 옌 스파 원클릭, 상호·채팅 헤더·칩·정보·PANC 라벨 교체 |
| 옌 스파 정보 | 주소·영업시간·연락처·코스 5종 가격·진행 방식 표시 |
| 검증 기록 생성 | 유입/서비스/다과 3택 후 생성 → TRACE `#xxxx-xxxx`·370,000₫·배지 3종·타임라인 카드 |
| PANC 라벨 | 히어로 `사장님 직통 · B2B 제휴 (PANC)`, 대화 헤더 `사장님 직통 · B2B (PANC)`, 사업장 패널 배지 `PANC · 사장님 직통` + 범위 안내 |
| 내부 집계 | `유입 경로·만족도 집계` 칩 → 7일 표(37건/38건) 카드 |
| JA/ZH/VI/EN 전환 | 섹션·역할 스트립·실증 탭·검증 패널·디렉토리·모달 전부 번역, KO 복귀 시 원문 |
| 모바일 390×844 | 헤더 5버튼 유지, 실증 탭 2개·검증 패널·미리보기 시트 정상, 가로 스크롤 없음(scrollWidth 376 = clientWidth 376) |
| 모바일 클릭 | 실증 탭 → 검증 패널 → 칩 3택 → 기록 생성 → 시트 표시까지 실제 클릭으로 확인 |
| 콘솔·레이아웃 | 빈 문자열 0, 겹침 없음(데스크톱 1745×859 · 모바일 390×844) |

스크린샷: `11-desktop-verified-section-ko.png`, `12-desktop-verified-sample-ko.png`, `13-desktop-verified-ja.png`, `14-desktop-yenspa-verification-ko.png`, `15-desktop-yenspa-panc-scope-ko.png`, `16-mobile-390-yenspa-verification-ko.png`, `17-mobile-390-verified-ja.png`, `18-desktop-role-split-ko.png`

- 캐시: 자산 버전 `v=20261212aa`
- 남은 일: 옌 스파 회신용 실제 QR 체크인 발급, 서울식당 실증 정보(메뉴·가격) 확정, PANC 명함을 각 사장님 명함으로 교체.

## 2026-12-12 (3차) — PANC 첫 화면 노출 · 모바일(390×844) 버튼 전수 테스트 · 외부/내부 역할 구분

- 커밋: `53ba96a`(히어로 PANC CTA), `3a06dd4`(대화 헤더 PANC + 헤더 불투명·color-scheme), `c85d984`/`348ffe9`(모바일 탭), `1f4e532`(사이드바 2그룹·칩 배지), `0eb8fc8`(탭 영역 확대), `8e60040`(내 계정 접근성 이름)
- PANC 명함 연결(`https://panc.krsys.net/card/cmvv6c7eb009jnbb2hehlkf2u`)이 **세 곳**에 상시 노출: 히어로 CTA, 비서 대화 헤더 바로 아래, 사업장 정보 패널. 모바일·데스크톱 동일.
- 헤더 겹침: `background:rgba(255,255,255,.93)` → `#fff`(불투명), `color-scheme:only light`로 모바일 강제 다크 반전 차단, 모바일 `scroll-margin-top:66px`
- 사이드바: **🌐 외부 AI 매니저(손님·외부 AI·PANC)** — 고객 요청 / 예약·일정 / 사업장 정보·PANC, **🏠 내부 AI 비서(홍보물·세금·정산)** — 비서 대화 / 결과 보관함. 패널 헤더에 `외부 AI`·`내부 AI` 배지.
- 예시 칩: `[내부]` 주말 홍보물 · `[외부]` 예약 문의 · `[외부]` 주차 안내 · `[내부]` 부가세·종소세·지방세 정리
- 모바일 탭: `width:100%`로 세로로 쌓이던 버그 수정(자동 너비), 아이콘 숨김·여백 축소로 390px에서 탭 5개가 한눈에, 320px은 줄바꼄
- 상단 언어 버튼 탭 영역 24×28px, 계정 버튼은 아이콘만 보이되 접근성 이름 유지

### 모바일 390×844 실제 클릭 테스트 (iframe 뷰포트 프레임)

| 버튼 | 결과 |
|---|---|
| KO / EN / VI / JA / ZH | 5개 모두 전환(제목·히어로·그룹·칩 배지 포함), 주소 `?lang=` 동기화 |
| 내 계정 | https://cloud.aidodo.kr/account/ 새 탭 열림 |
| 고객 요청 · 예약·일정 · 사업장 정보·PANC · 비서 대화 · 결과 보관함 | 5개 모두 패널 전환 |
| 매장 선택 드롭다운 | 열림 → `나트랑 해변 시푸드` 전환(베트남어 응대 배지·대화·칩 교체) |
| 예시 칩 4개(내부/외부 배지) | 대화 응답 + 결과 카드 갱신, 모바일 미리보기 시트 자동 열림 |
| 결과 미리보기 | 시트 열림/닫기 동작, 세금·요금 표 8행 표시 |
| PANC 명함 연결 | 새 탭으로 PANC 열림(로그아웃 상태에서는 panc.krsys.net/login으로 유도됨) |

스크린샷: `screenshots/07-mobile-390-demo-ko.png`, `08-mobile-390-demo-ja.png`, `09-mobile-390-tax-sheet-ko.png`, `10-desktop-demo-grouped-ko.png`

---

## 2026-12-12 (2차) — JA·ZH 5개국어 + KR 파이낸스×케이알시스 지방세 연동


- 커밋: `12fcbef`(5개국어+세금·요금 정리), `106f12d`(aria·주소 lang 동기화), `e583be0`(정적 자산 캐시 버전 v=20261212p)
- 언어: `KO · EN · VI · JA · ZH` 5버튼. `?lang=ja`, `?lang=zh`(zh-TW·zh-Hant 별칭 포함) 딥링크 동작. 언어를 바꾸면 주소의 `lang`도 함께 갱신(공유·뒤로가기 대응), KO는 `lang` 제거.
- 번역 범위: 히어로·4단계 개념·세금 연동 띠·체험존(대화·패널·결과 미리보기)·14곳 디렉토리·동의 모달·도입 폼·에코 밴드·footer·aria-label·`<title>`/description. `data-i18n*` 키 270개 전수 존재 확인(빠진 키 0, 안 쓰는 키 0).
- KR 파이낸스 × 케이알시스 지방세 연동: 개념 ③ 본문과 별도 띠, 체험존 안내 4번째 항목, `부가세·종소세·지방세 정리` 칩 → 결과 카드에 8행 표(매출·과세매출·부가세·종합소득세·지방세(개인분·사업소분)·상하수도요금·이사정산·합계)와 `세무사 최종 검증 전 예상치` 문구. 나트랑 매장은 매출·VAT·POS·전기수도·잔여 예상으로 구성.
- hreflang `ja`·`zh-Hant`, `og:locale:alternate` `ja_JP`·`zh_TW`, JSON-LD `inLanguage`에 `ja`,`zh-Hant` 추가.

### 브라우저 검증 (Chrome, 라이브 https://kamf.aidodo.kr/)

| 항목 | 결과 |
|---|---|
| `?lang=ja` 첫 로드 | 제목·히어로·개념·체험존·디렉토리·폼·footer·aria 전부 일본어, 빈 문자열 0개 |
| `?lang=zh` 첫 로드 | 동일하게 번체 중국어, 빈 문자열 0개 |
| 5버튼 왕복(KO→JA→ZH→KO) | 레이아웃 깨짐 없음, 가로 스크롤 없음(문서 scrollWidth ≤ clientWidth), KO 복귀 시 원문 복원 |
| 일본 매장(お好み焼き まる) 동의 모달 | 모달 제목·항목·버튼·닫기 라벨 일본어 |
| 대만 매장(牛肉麵 老張) 동의 모달 | 번체 중국어, 국가 필터 台灣 → 2곳 |
| 부가세·종소세·지방세 칩 | 대화 응답 + 결과 카드에 세금·요금 표 8행, 세무사 검증 전 문구 표시 |
| 좁은 폭(360·320px) 헤더 | 실측 필요 폭 281px(로고 86 + 언어 5버튼 + 계정 아이콘), 320px에서도 넘침 없음 |

스크린샷: `screenshots/04-hero-ja.png`(JA 상단·5버튼), `05-hero-zh.png`(ZH 상단), `06-tax-sheet-ja.png`(JA 세금·요금 카드)

- 캐시: HTML은 Pages 기본 캐시(약 10분) 때문에 배포 직후에는 이전 `?v=` 자산을 참조할 수 있음 → 자산 버전을 올려 해결.

---

## 2026-12-12 (1차) — 최초 배포

- 배포일: 2026-12-12 (KST)
- 저장소: https://github.com/bitcard1-art/kamf-aidodo (public)
- 커스텀 도메인: kamf.aidodo.kr → bitcard1-art.github.io (사용자가 uhost DNS CNAME 등록)
- Pages: Deploy from a branch · main · /(root) · CNAME 파일 포함 · **Enforce HTTPS 켜짐**

## 확인된 상태

| 항목 | 결과 |
|---|---|
| `https://kamf.aidodo.kr/` | HTTP 200 |
| `https://kamf.aidodo.kr/assets/{styles.css,app.js,i18n.js}` | 200 |
| `https://kamf.aidodo.kr/{llms.txt,robots.txt,sitemap.xml,assets/og-kamf.jpg}` | 200 |
| GitHub Pages API | `status: built`, `cname: kamf.aidodo.kr`, `https_enforced: true`, `https_certificate.state: approved` |
| `https://bitcard1-art.github.io/kamf-aidodo/` | 커스텀 도메인으로 301 |

## 브라우저 검증 (Chrome, 라이브 페이지)

- KO · EN · VI 전환: 제목·본문·체험존·디렉토리·필터·aria 라벨까지 전환, KO 복귀 시 원문 복원 확인
- `?lang=en`, `?lang=vi` 딥링크 동작
- 체험존: 예시 칩 4종 → 대화 말풍선+파일 카드+결과 미리보기 전환, 예약 확인 카드 `수정 요청`/`확정` 동작
- 홍보물 `다운로드` → 1080×1350 PNG 실제 생성(`downloads/seoul-poster-ko.png` 확인)
- 매장 전환 서울식당 ↔ Bến Cảng Seafood (베트남어 응대 배지 표시)
- 디렉토리: 14곳 렌더, 국가 필터 일본 → 2곳, 대만 → 2곳, 검색 동작
- 동의 모달: 사장님 확인·항목 체크 후 카드가 `AI 켜짐`으로 바뀌고 토스트 표시 (저장·전송 없음)
- PANC: 사업장 정보 카드의 `PANC 명함 열기` → https://panc.krsys.net/card/cmvv6c7eb009jnbb2hehlkf2u 새 탭으로 열림 (소유자 로그인 세션이라 PANC 홈으로 랜딩)

스크린샷: `screenshots/01-hero-ko.png`, `02-seoul-restaurant-demo.png`, `03-store-info-panc.png`

## 접수 API 연동 상태

- `OPTIONS /api/rfq` (Origin: kamf.aidodo.kr) → 204, 본문 없음 (ACAO 미허용)
- `OPTIONS /api/rfq` (Origin: bitcard1-art.github.io) → 204 + `access-control-allow-origin: https://bitcard1-art.github.io`
- `POST /api/rfq` `{}` → 400 `validation_failed` (행 생성·메일 없음)
- `POST /api/rfq` urlencoded `company=&email=&message=` → 400 `validation_failed` (파서 동작 확인)
- 결론: JSON fetch 는 CORS 로 막히고, **숨은 form POST 경로로 실제 접수**된다. 접수번호 표시는 `ALLOWED_ORIGINS` 에 `https://kamf.aidodo.kr` 추가 시 가능.
- 테스트 행·테스트 메일은 남기지 않았다(유효 제출을 한 번도 보내지 않음).

## 남은 일 / 참고

- Render `ALLOWED_ORIGINS` 에 `https://kamf.aidodo.kr` 추가 → 1차 JSON 경로 활성화(권장, 선택)
- PANC 명함 링크는 대표님 실제 명함이다. 실제 매장 도입 시 각 사장님 명함으로 교체 필요.

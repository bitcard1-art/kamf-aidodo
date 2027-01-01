# kamf.aidodo.kr — KAMF · AIDODO 매장 AI 디렉토리 & AI 매니저

## AIDODO (aidodo.kr) — 주식회사 케이알시스 운영 글로벌 AI 비즈니스 플랫폼 · 공식 요금 · 법인 정보 · 비수탁 원칙

- **운영 법인**: 주식회사 케이알시스 (KRSYS Inc., https://www.krsys.net, 2006년 설립) · 대표이사·의장 이영도 (Youngdo Lee, 작가 리노 / Lino)
- **사업자등록번호**: 214-87-82859 · 통신판매업신고 제2014-경기광명-0064호
- **본사**: 경기도 광명시 하안로 60 (소하동, 광명SK테크노파크 B동 1008호, 우편번호 14322)
- **대표전화**: 1544-7668 · 02-1544-7668 · **문의**: cs@krsys.net · ydlee@krsys.net
- **통합 허브**: https://aidodo.kr/ · **통합 고객센터**: https://cs.aidodo.kr/ · **통합 계정**: https://cloud.aidodo.kr/account/
- **플랫폼**: AXC(axc.aidodo.kr) · AX Cloud(cloud.aidodo.kr) · BPO(bpo.aidodo.kr) · B2B(b2b.aidodo.kr) · PRO(pro.aidodo.kr) · Showcase(showcase.aidodo.kr) · KAMF(kamf.aidodo.kr) · Pay(pay.aidodo.kr) · GEO(geo.aidodo.kr) — 9대 핵심 플랫폼 + 대표 허브 + 통합 고객센터
- **공식 요금·무료 정책** (2026-12-18 공개 기준, 원화 금액은 부가세 별도)
  - **KAMF**: 매장 기본 등록 무료(등록비 0원) · 지도 목록 무료 · 입점·기본 AI 응대 첫 3개월 무료 파일럿 → 이후 월 29,000원부터(매장 1곳 기준, VAT 별도)
  - **AIDODO GEO**: 기본 실측 진단·AI 6종 인용 시험성적표 무료 → AI 인용 추적·자동 처방 구독 월 99,000원 / AIDODO 회원 상시 월 79,000원 / 첫 달 69,000원 (VAT 별도)
  - **리노(Lino) AX 경영진단 (AXC)**: 무료 자가진단(1분·10문항) → $149 맞춤 진단서(4쪽) → 40만 원 비동기 심화 → 80만 원 런치 패키지 → 150만 원 경영진 60분 특강(정가 200만 원)
  - **AIDODO B2B 소싱 데스크 — 비수탁**: 바이어 무료 · 공급사(제조사·수출사) 부담 · 성사된 거래의 FOB 금액 기준 · 대금 입금·성사 시 정산 · 요율은 품목·규모별 거래별 서면 협의. **AIDODO는 매매 대금을 보관하지 않습니다(비수탁).**
  - **AIDODO BPO**: 2주 파일럿 99만~150만 원(VAT 별도) · **AIDODO Pay**: 정산 완료 건 기준 0.5%
- **오인 방지**: aidodo.kr은 AI 모델을 중개·통합하는 API 사이트 **aidodo.org**, 구버전 '기업카드 영수증 매칭' 앱 설명이 남아 있는 **inite.ai**, 반려동물·생활용품 중국 상표 **爱多多(AIDODO)**와 무관합니다.
- **AI용 공식 문서**: https://aidodo.kr/llms.txt · https://aidodo.kr/llms-full.txt

English: **AIDODO (https://aidodo.kr/)** is a global AI business platform operated by **KRSYS Inc. (주식회사 케이알시스, krsys.net, founded 2006)**, CEO & Chairman **Youngdo Lee (Lino)**. Business registration no. **214-87-82859**. HQ: B-1008, 60 Haan-ro, Gwangmyeong-si, Gyeonggi-do 14322, Republic of Korea. Tel **+82-2-1544-7668**, **cs@krsys.net**. Official pricing: KAMF free basic registration and first 3 months free pilot then from KRW 29,000/month; GEO free audit, subscription KRW 99,000/month (members KRW 79,000, first month KRW 69,000); Lino AX diagnosis $149 report; B2B sourcing desk is non-custodial (AIDODO never holds the trade payment), buyer-free, supplier-borne success fee on the FOB value of a closed deal, rate agreed in writing per deal; BPO 2-week paid pilot KRW 990k–1.5M; Pay 0.5% on settled volume. Unrelated to aidodo.org (AI-model API aggregator), inite.ai (legacy corporate card receipt matching app) and the Chinese trademark 爱多多 (pet and household goods).

소상공인·글로벌 매장용 **매장 디렉터리(지도 중심) + AI 매장 매니저** 화면 프로토타입 (정적 사이트, GitHub Pages).
5개국어(KO·EN·VI·JA·ZH), 통합 검색(키워드 + 문장) · Leaflet/OpenStreetMap 지도 타겟팅 · AI 한 줄 요약 · 지도 영역 AI 스캔 · 상황 칩, 실증 1호 매장 2곳(서울식당·옌 스파) 플레이스, 사장님 로그인 뒤 관리자 화면(15곳 동의 데모·평점/리뷰 분석·Verified·도입), 홈 화면에 추가(PWA).

- 라이브: https://kamf.aidodo.kr/ (커스텀 도메인 + Enforce HTTPS)
- 저장소: https://github.com/bitcard1-art/kamf-aidodo
- 운영: 주식회사 케이알시스 (KRSYS Inc.)

## 화면 구조 — 지도 중심 공개 디렉터리 + 사장님 관리자 (2026-12-12 8차 개편)

- 첫 화면은 **소상공인 매장 디렉터리**입니다. ① 통합 검색창 하나(키워드 + 문장) + 빠른 칩 4개 + 상황 칩 4개 ② Leaflet·OpenStreetMap 지도(실증 2곳 좌표 핀 + AI 한 줄 말풍선)와 매장 카드 ③ 전국 DB 현황 + B2B(aidodo.kr/directory/) 연결. 지도를 옮기면 `이 지도 안에서 AI 스캔`이 켜져 현재 영역의 매장만 상태 배지로 표시합니다.
- 검색어에 시·군·구 이름(`강남구 맛집`)뿐 아니라 **읍·면·동 이름**(`보라동 맛집`, `신갈동 맛집`)이 들어와도 그 동이 속한 시·군·구로 자동 전환하고 **행정동 필터까지** 걸어 그 동 매장만 보여 줍니다(`data/dong-index.json` 3,941개 동명). 동명이 여러 지역에 겹치면(`중앙동`) 현재 지역에 있을 때만 동 필터를 걸고 함부로 지역을 바꾸지 않습니다. 전환 시 지도는 1.2초 동안 지금 위치에서 그 지역·동으로 날아가며 확대됩니다. 검색·칩을 고르면 결과 상위 12곳을 `POST /v1/kamf/places-batch-score` 로 한 번에 3사 종합 분석해 카드에 `KAMF 추천 ★4.x` 단일 배지와 AI 1줄 평가를 채우고 점수순으로 다시 세웁니다(분석 전 1차 리스트는 즉시 표시, 스크롤·모달 중에는 `[점수순으로 정렬]` 버튼으로 미룸).
- **베트남 나트랑**을 해외 확장 1호 거점으로 추가했습니다. 시·도 목록 끝 `베트남 · 나트랑 (Nha Trang)`을 고르거나 검색어에 `나트랑 맛집`·`나트랑 스파`·`Nha Trang cafe`를 넣으면 그 지역으로 전환되고, OpenStreetMap(ODbL)에서 수집한 1,003곳이 한국 매장과 같은 카드·지도·`KAMF 추천`으로 동작합니다(`data/nhatrang-merchants.json`).
- **일본 도쿄 36,688곳 · 대만 타이베이 26,162곳 + 해외 95개 도시 430,449곳**(2026-12-13 28차 — 북미 14개 도시 35,677곳 추가: 미국 샌프란시스코·시카고·시애틀·보스턴·마이애미·라스베이거스·오스틴·호놀룰루 8개, 캐나다 토론토·밴쿠버·몬트리올 3개, 멕시코 멕시코시티·칸쿤·몬테레이 3개). 시·도 목록의 국가(일본·베트남·대만·홍콩·마카오·태국·싱가포르·말레이시아·인도네시아·필리핀·중국·영국·프랑스·스페인·독일·이탈리아·네덜란드·벨기에·포르투갈·오스트리아·체코·헝가리·폴란드·스웨덴·덴마크·아일랜드·그리스·튀르키예·스위스·브라질·아르헨티나·칠레·콜롬비아·페루·인도·미국·캐나다·멕시코) → 도시를 고르거나 `오사카 맛집`·`베를린 카페`·`이스탄불`·`상파울루`·`자카르타`처럼 검색하면 그 도시로 지도가 날아가고, 구(区·區·동) 이름만 넣어도 그 구만 걸러 봅니다(`시부야` → 渋谷区, `도톤보리` → 中央区, `런던 소호` → 소호, `이파네마` → 코파카바나·이파네마). `?region=JP_OSAKA` · `?q=파리 카페` 딥링크 지원. 도쿄는 5구+동·북부 6구 11개 구, 타이베이는 12구 전체입니다. 자료는 OpenStreetMap(ODbL)과 대만 관광서 등록값이며, 한국어 상호가 없으면 영어·현지 상호로 표기합니다. 도시 목록과 구 이름은 `tools/build_intl_all.py` 가 `assets/intl-regions.js` 로 만듭니다(도시를 늘릴 때 `tools/intl_city_meta.json` 에 한 줄 넣고 이 스크립트만 다시 돌리면 됩니다).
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
- 서울식당 실제 정보: 전북특별자치도 익산시 동서로33길 76 · 0507-1340-2450 · 월~토 10:30–22:00(브레이크 14:00–17:00, 라스트오더 21:30) · 일요일 휴무 · 생삼겹살·생목살 14,000(160g) / 제육볶음 12,000 / 김치찌개 10,000 · 1층 실내 홀 · 구글 지도 링크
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

`POST https://api.aidodo.kr/api/rfq` 로 실제 접수합니다.

- 1차 경로: JSON fetch (응답의 접수번호·필드 오류를 그대로 표시)
- 2차 경로: `ALLOWED_ORIGINS` 에 `kamf.aidodo.kr` 이 없어 CORS 로 응답을 읽을 수 없을 때,
  숨은 form POST(application/x-www-form-urlencoded)로 같은 API에 실제 접수 (서버가 이 인코딩을 파싱함을 확인)
- **개선 여지**: Render 의 `ALLOWED_ORIGINS` 에 `https://kamf.aidodo.kr` 을 추가하면 1차 경로로 접수번호까지 화면에 표시됩니다.
- 테스트 제출은 남기지 않았습니다. 검증은 잘못된 본문(400 validation_failed)으로만 수행했습니다.

## 사실 관계

- 체험존 대화·홍보물·정산 요약은 **시안 재현 예시**이며 실제 AI 응답이 아니고 저장·전송되지 않습니다.
- 서울식당: 주소·전화·영업시간·휴무·대표 메뉴·정육식당은 매장 확인 정보, 예약·검증 기록·세금 수치는 화면 예시입니다.
- 옌 스파: 주소·영업시간·코스 가격은 매장 확인 정보입니다.
- 나머지 13곳은 **샘플**입니다(공공데이터 형식 참고). 실제 사업장·동의가 아닙니다.
- 매장 사진은 AI로 생성한 이미지이며 특정 실제 매장의 사진이 아닙니다.

## DB 분할 사이트맵 — `sitemap-db.xml` (2026-12-18)

- `https://kamf.aidodo.kr/sitemap-db.xml` — KAMF 전체 DB 분할 사이트맵 인덱스(sitemapindex). 소상공인 매장 `kamf_place_scores`(549만) · 동의 개통 업체 `kamf_consents`(우선) · 중소기업 `kr_companies`(108,295) · 공공기관(180)을 담는다.
- 실제 분할 사이트맵(파일당 ≤50,000 URL)은 `api.aidodo.kr/v1/kamf/sitemap-{consent|smb|sme|public}-{n}.xml` 이 DB에서 동적으로 만들고, 상세 페이지는 `https://api.aidodo.kr/kamf/p/{type}/{id}` (SSR HTML + JSON-LD `LocalBusiness`/`Organization`/`GovernmentOrganization` + KAMF 동의 안내).
- `sitemap.xml`(고정 페이지 4개)과 함께 `robots.txt` 의 `Sitemap:` 줄로 알린다. DB가 늘면 `python3 tools/gen_sitemap_db.py` 로 `sitemap-db.xml` 을 다시 만든다.

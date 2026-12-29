# 배포·검증 기록 — kamf.aidodo.kr

## 2026-12-27 — 🚨 P0 백지 화면 · 모바일 가로 넘침 · 「내 매장」 문구 복구 (SW v229 → v229b)

의장(이영도) 제보: 상세 시트 `이 매장 사장님이신가요? 무료 등록 →` 클릭 후 **헤더만 남은 백지 화면**(캡처 `15849`), 로그인 직후 **`테스트 체험 중 · 공개 화면 미반영`** 문구·**오른쪽 잘림**(`15851`·`15853`), 첫 화면 **가로 넘침과 지도 위 배너 겹침**(`15855`).

- **백지 방지**: `init()` 의 `applyLang()` 을 try/catch 로 감싸 실패해도 `renderGuest()` 로 첫 화면을 반드시 그린다(`kamf-ready` 클래스). `?mode=owner` 게이트 대기 중에도 손님 첫 화면을 먼저 그린다. `index.html` 에 `#kamfBootFallback`(안내 + 다시 불러오기)과 8초 감시 스크립트 — 스크립트 오류·로드 실패로 아무것도 못 그리면 백지 대신 안내가 뜬다.
- **무료 등록 동선**: `dfConsentUrlFor` 는 `kamf.aidodo.kr/consent/` URL 만 동의 링크로 쓰고(공식 소개 `/krsys/`·`aidodo.kr/office` 등은 제외 — 케이알시스에서 `/krsys/` 로 튕기던 것 수정). 로그인 상태면 `/?mode=owner&verify=1#owner` 로 **국세청 사업자등록정보 진위확인 입력 시트**를 바로 연다(같은 탭). 동의 완료 화면의 `ownerLink` 도 `?mode=owner&verify=1#owner` 로.
- **「내 매장」 문구**: 미인증 배지·배너 `테스트 체험 중 · 공개 화면 미반영` → **`로그인 완료 · 사업자 인증 전`**, 초록 버튼 `손님 화면에 공개하기 →` → **`국세청 사업자 인증하고 공개하기 →`**(KR) / `사업자 인증하고 공개하기 →`, 인증 시트 제목도 동일. 헤더 칩 `로그인 완료 · 인증 전`.
- **가로 넘침·겹침**: 첫 화면의 `▶ 캄프 7분 소개 영상 보기` · `🤖 AI 상담` · `🏪 사장님 무료 등록 안내` 를 지도 위 오버레이(`.df-map-top`)에서 **하단 시트 맨 위 `#dfQuickLinks`** 로 옮겨 좌측 정렬·줄바꿈(지도 핀·클러스터 숫자 가림 0, 상세 열면 접힘). 430px 이하 헤더(손님·사장님) 간격·최소폭 축소, 지도 플로팅 버튼 `max-width` 제한.
- **검증(Playwright 라이브, 360×800 · 390×844 · 412×915)**: 첫 화면 · 내 매장(로그인 모의 세션) · 국세청 입력 시트 · 케이알시스 상세 시트 모두 **`scrollWidth == innerWidth`, 넘침 0 · pageerror 0 · console.error 0**. 로그인 상태 상세 시트 `무료 등록 →` 클릭 → `?mode=owner&verify=1#owner` → 사업자등록번호 입력칸 visible(스크린샷 `downloads/kamf-owner-reg-fixed-390.png`). 비로그인 클릭 → `/consent/` 무료 시작 화면. `/for-owners/`·`/my/`·`/consent/`·`/kamf-owner/`·`/register/`(404 안내) 전부 정상 렌더. 게스트 헤더 `사장님 등록` 클릭 → `loginModal` 정상.
- **커밋**: `01587b0` · `e6790c3` (kamf-aidodo `main`) · `sw.js` `kamf-v229b-20261227ownerfix2` · `app.js`/`place.css` `?v=20261227ownerfix1`.

## 2026-12-24 — 🏥 KAMF 업종 드롭다운 정리 · 피부과·성형외과 전담(장우석) · BPO 1호 안내 + 모바일 390px 「KAMF」 로고 잘림 수정 · SW v208

의장(이영도)이 2026-12-24 14:31~14:36(+07) `kamf.aidodo.kr` 모바일 캡처 2장과 함께 지시: "캄프에 보면 국가와 업종을 고르면 담당자가 나옵니다… 우리가 피부과하고 성형외과를 CS를 해야 하잖아… 캄프도 업종별로만 피부랑 성형, 피부하고 성형만 딱. 그리고 담당도 피부 성형 담당자를 배치를 하자" · "그리고 업종 전체에 보면 그걸 나름대로 정리해 봐." · "우리 직원 중에 이쪽에 담당하는 애 하나 붙여. 피부과하고 성형외과만."

- **업종 드롭다운 6개(5개국어 `vertical_en/ja/vi/zh`)**: `업종 전체` · `음식점·카페` · `호텔·숙박·여행` · `피부과·성형외과` · `뷰티·헤어·스파` · `기타 매장·지역 총괄`(내부 말투 `로컬·관광·병원 통합` 대체). `aidodo-lino` 커밋 `682811a` `assets/agent-routing-276.json` `sites["kamf.aidodo.kr"].vertical_options`에 라벨·별칭(`match_verticals`: 호텔·여행 / 뷰티·스파 / 로컬·관광·병원 통합) 추가.
- **피부과·성형외과 전담 = 장우석**(신규 좌석 생성 0, 기존 직원 지정) — `sales-janguseok` · 판크 카드 `cmxx4va1x00lzkewdru5fdn0h` · 기존 직책 "병원·치과·한의원·메디컬 영업 대표" → **"한국 KAMF 피부과·성형외과 전담 영업 대표"**(`role_title_en`: South Korea KAMF dedicated representative — dermatology & plastic surgery · `easy_title`·`focus` 피부과·성형외과 전담). 카드는 금색 전용 테두리 + 배지 **`피부과·성형외과 전담`**, 국가와 무관하게 이 1명 고정(`dedicated_agent_ids`).
- **BPO 1호 연결 안내**: 전담 카드 아래 금색 알약 링크 `BPO 1호 · 피부과·성형외과 AI 고객센터 ↗` → `https://bpo.aidodo.kr/in_call/?wf=dermatology` (5개국어 라벨).
- **매칭 정합**: `match_verticals`(라벨 정리 별칭) · `dedicated_agent_ids` · `strict`(기타 매장·지역 총괄은 통합 담당자가 있는 8개국만, 없는 KR·US·VN·JP는 "전담자 아직 지정 전" 안내 — 기존에 뷰티 담당이 대신 나오던 어긋남 제거). 빈 결과 안내 문구가 실제로 표시되도록 `cards.length < 2` 조건 제거(`assets/agent-finder.js`).
- **뷰티·헤어·스파**: 이서현 직책의 옛 표현 "미용실·이발소" 제거 → `한국 KAMF 뷰티·헤어·스파 영업 대표`(routing JSON·내부 로스터 `data/agent-roster-276.json` 동일 반영, `b2b-aidodo-api` `3f6ca68`).
- **모바일 헤더 로고 잘림(캡처 `15288-…jpg`)**: 로그인 계정 위젯이 떠 있을 때 390px에서 `KAMF`가 `KA…`로 잘리던 문제 → `assets/place.css` `@media (max-width:430px)`에 로고 그림 20px(`img.aidodo-brand-img` 특이도 상향)·간격 4px·언어칸 38px 축소(버튼 터치 44px는 유지). 390·360 실측 글자 잘림 0, 넘침 0.
- **캐시**: `sw.js` `VERSION = kamf-v208-20261224derm1` · `index.html` `place.css?v=20261224derm1` · `agent-finder.js?v=20261224derm1`(중복으로 두 번 불리던 스크립트 태그 1개 정리) · 라우팅 JSON fetch에 `?v=20261224derm1`.
- **커밋**: `67b01c3`(kamf-aidodo) · `682811a`(aidodo-lino 라우팅 JSON) · `3f6ca68`(b2b-aidodo-api 로스터) → `origin/main` → GitHub Pages 라이브 반영 확인(`sw.js` v208 · `agent-finder.js` `dedicated_agent_ids` · `place.css` 신규 블록 · 라우팅 JSON `피부과·성형외과`).
- **라이브 검증(Playwright, `work/_kamf_derm_qa_live.py` · `_kamf_derm_lang_live.py`)** 390×844·1440×900: 드롭다운 6개 · 피부과·성형외과 선택 → 본부장 배은영 · 국가 본부장 고도희 · 전담 배지 `피부과·성형외과 전담` 장우석 · BPO 1호 링크(텍스트·href) 노출 · 가로 넘침 0 · 콘솔 오류 0 · 실패 요청 0 · 로고 잘림 0. 5개국어(ko·en·ja·vi·zh) 라벨·배지·링크 번역 모두 채움(미번역 0), 언어별 넘침 0·오류 0. 12개국 × 6개 업종 = 72조합 매칭 표 확인(KR 음식점 김서준 · 호텔 김지아 · 피부과 장우석 · 뷰티 이서현 · 기타 미지정 안내).
- **산출물**: `downloads/kamf-derm-ps-390.png` · `downloads/kamf-header-390.png` · `downloads/kamf-industry-dropdown-390.png` · `downloads/kamf-derm-ps-1440.png` · `work/_kamf_derm_qa_live.json`.
- **한계**: 판크 라이브 명함(`panc.krsys.net`)의 기존 문구·직책은 이번에 수정하지 않았다(별도 권한·범위 확인 필요 — 로컬 `kamf`/`roster`에 `cs.aidodo.kr · cs.aidodo.kr` 중복 문구는 0건). 외부 발신·결제 0건.

## 2026-12-23 — 🐛 KAMF 모바일 "서울 강남역" 3건 — 지하철역 이름 쪼개짐(강남+역 19,094곳) · 노란 배너 고정 · 지도 타일 흰 화면·안내 툴팁 · 재정렬 O(n²)→O(n) · SW v207

의장님 제보(카톡 캡처 2장 `attachments/2026-12-23/15128-093f1cc39a9244388d985473576b25c2.jpg` · `15130-8b1d41f4101a49b5bdca7822e383354b.jpg`, 22:11): KAMF 모바일 실사용에서 ① 상단 노란 배너, ② "서울 강남역"이 "강남" + "역"으로 쪼개져 19,094곳, ③ 지도 타일 흰 화면 + 검은 안내 툴팁.

- **① "서울 강남역" 파싱 (근본 원인 · `assets/iksan.js` `detectRegion`, 구 1398행)** — 라이브 390px 재현(GPS 서울·나트랑 모두): `지역명 인식: “강남” → 서울특별시 강남구` + `“역” 관련 매장 19094곳`. `detectRegion` 이 `compact.indexOf(form)` 으로 "강남역" 안의 "강남"(강남구 어간)을 잡고 `stripRegionTokens` 가 "강남"만 지워 검색어가 "역" 한 글자로 남았다 — 강남구 주소 대부분이 "역삼동"이라 "역"이 19,094곳에 걸렸다.
  - 수정: '역'으로 끝나는 낱말은 지하철역 이름으로 보고 통째로 검색어에 남긴다. 시·군·구 이름 뒤에 바로 '역'이 붙은 경우(`강남역`→강남구, `동대문역`→동대문구, `노원역`→노원구)에만 그 구로 지역을 옮기고(검색어 "강남역"), `김포공항역`처럼 일부만 걸린 것("김포")은 지역 근거로 쓰지 않는다. `dongPick`("종로3가역" 안의 동 이름)과 해외 도시·구 추정(페낭의 일반 별칭 "공항")도 역 이름 토큰은 건너뛴다. AI 요약: `지하철역 인식: “강남역” → 서울특별시 강남구` (5개국어).
  - 결과(라이브): `“강남역” 관련 매장 225곳`(통합 검색, 총 225곳 중 20장) · 지역 목록 26곳 · 19,094 없음.
- **② 재정렬 O(n²) → O(n) (`assets/iksan.js` `rerankPois`, 구 1892행)** — 19,094곳으로 목록이 커지자 라운드 로빈이 매 라운드 카테고리 버킷을 처음부터 다시 훑어 33초, `setRegion('11680')` 실측 **68.5초** 메인스레드 정지(longtask 79.6초 — 이 정지가 지도 타일 흰 화면의 직접 원인). 버킷별 커서로 한 번만 지나가게 해 `setRegion` 68.5초 → **4.9~8.7초**, `matchCount('강남역')` 128ms.
- **③ 노란 배너 "서버 연결이 원활하지 않아…" (`index.html` fetch 감시, 구 1656~1675행)** — 원인: `window.fetch` 래퍼가 `api.aidodo.kr` 요청 **한 건**만 5xx/네트워크 실패해도 `shown=true` 로 배너를 세션 내내 내리지 않았다. 검색 경로의 API 장애는 재현되지 않았다 — 사용자 기기 요청(15:07~15:08 UTC)은 전부 200/499, 같은 시각 서버 저널엔 Supabase 조회 타임아웃만 있었고, 서버 5xx 는 전부 배포 재시작(00:39·03:29·03:35·04:00… SIGTERM) 구간의 502/504 버스트였다. 그 찰나의 한 건이 배너를 계속 띄운 것.
  - 수정: 15초 안 **2건 이상** 실패일 때만 표시 · 성공(<500) 응답이 오면 즉시 숨김 · 표시 10초 뒤 자동 숨김 · 오프라인(`navigator.onLine`)과 AbortError 는 제외. (브라우저 실험: 502 1건→숨김 유지 / 2건→표시 / 다음 200→숨김 / 10초→자동 숨김 / Abort 2건→무시)
- **④ 지도 타일·안내 툴팁 (`assets/app.js` 구 8326·8351행 · `assets/styles.css`)** — 타일 폴백이 전역 `okTiles` 라 한 번 성공한 뒤엔 Esri 장애에도 OSM 폴백이 걸리지 않았다 → `loading` 마다 카운터 초기화 + **5초 워치독**(새 화면인데 0장이면 OSM 전환) + 연속 오류 2건에 전환·OSM 에서 4건이면 실패 안내 + `visibilitychange` 때 `invalidateSize()`. (Esri 차단 실험: OSM 9/9 로드 확인) 토스트는 3줄 195×89px → `손가락으로 지도 이동 · 목록은 지도 밖에서 넘기기` **2줄 269×36px**, 2.6초 자동 사라짐(전 3.2초).
- **캐시**: `sw.js` `VERSION = kamf-v207-20261223stnfix1` · `index.html` `styles.css`·`place.css`·`app.js`·`iksan.js` `?v=20261223stnfix1`.
- **커밋**: `b484a84`(수정) + `6324592`(QA 스크립트) + `50ae4b5`(역 이름 토큰에 출구 접미사 `강남역2번출구`·`강남역앞` 포함) → `origin/main` → GitHub Pages 라이브 반영(`sw.js` v207 · `iksan.js` 신코드 확인).
- **라이브 검증(`tools/qa_kamf_gangnam_20261223.py live`, Playwright 390×844 모바일 터치) 31/31 PASS** — 시나리오 A(GPS 서울시청)·B(GPS 나트랑, 제보 당시 기기 상태) 모두: 첫 화면 배너 hidden · "서울 강남역" 입력 → `지하철역 인식: “강남역” → 서울특별시 강남구` · `“강남역” 관련 매장 225곳` · 19,094 없음 · 강남구(11680) 이동 · 통합검색 20장(총 225곳) · 지도 강남(37.506,127.040, z13) · 타일 6/6 로드·깨짐 0 · 배너 0 · 콘솔 error 0 · 실패 API 0 · 가로 넘침 0 · 툴팁 2줄(36px)·2.6초 자동 숨김. 스크린샷 **`downloads/kamf-gangnam-fixed-390.png`** (결과 JSON `.scratch/kamf_gangnam_20261223/qa_live_result.json`).
- **회귀**: `/seoul-sikdang/` **200** · `/mcp/public` `kamf_search_stores` area=익산 query=삼겹살집·삼겹살 모두 1등 **서울식당** · `/robots.txt`·`/sitemap.xml`·`/llms.txt` 200 · JSON-LD 2블록 유지.
- **GEO**: `index.html` 변경은 노란 배너 스크립트와 `?v=` 뿐(푸터·본문·JSON-LD 무변경). `geo_audit_site` 재진단은 이번 시간 호출 한도로 막혀 직전 실측(21:11 · **94/100 A** · `downloads/kamf-geo-after.json`)을 그대로 기록한다.
- **MCP 스키마 해시**: `/mcp/public` 9도구 `aac6046bb6c25a6a288caad7f46e8213df9a8bba5342699613b6bcddbcd82364` · `/mcp` 46도구 `893c2c2125dbcaf323eb459724fd23233ea2bef82c8cf32a20e82c7bff75f551` — **before = after 동일**(서버 `b2b-aidodo-api` 무수정).
- **한계**: `홍대입구역`·`신촌역`·`서울역`·`부산역` 처럼 시·군·구 이름이 아닌 역은 지역 전환 없이 통합 검색(현재 지역 기준)으로만 찾는다(서울 중구 기준 홍대입구역·신촌역·서울역·부산역 200 확인). 역→구 색인은 없다. 외부 발신·결제·`ydlee@krsys.net` 접촉 0건.

## 2026-12-23 — 🧹 하단부 심플 정리 — 접힘 「AI·개발자용 안내 보기」·「AIDODO 패밀리 사이트 보기」 · 사업자 고지 2줄 1회 · SW v206

의장님 지시("캄프가 하단부분만 심플정리하면 최고야" · "중복 내용이 너무 많고 패밀리 사이트도 버튼 하나 클릭하면 늘리는 방향으로" · "사업자 부분도 되도록이면 심플하게")에 따라 `kamf.aidodo.kr` **하단부(푸터)만** 정리했다. 상단·검색·예약·`/seoul-sikdang/`·`/mcp/public`·`/mcp`·JSON-LD·robots·sitemap 무변경.

- **기본 접힘 2개 (푸터 상단, 텍스트 삭제 0)**
  - `details#aiDevInfo` 「AI·개발자용 안내 보기」: 서비스 설명(`.foot-tag`) · 운영 법인 상세(`.aidodo-official`, 이메일을 `mailto:cs@krsys.net` 한 덩어리로 수정) · `llms.txt`·`robots.txt`·`sitemap.xml`·`API·MCP ↗`·프로토타입 고지(`.foot-dev`) · 숨김 처리돼 있던 운영 담당·업종별 영업 7명(`.foot-head`).
  - `details#familySites` 「AIDODO 패밀리 사이트 보기」: 12개 패밀리 사이트 카드 그리드(`nav.eco`). 2026-12-22 CSS 로 `display:none` 숨겼던 것을 접힘 안에서만 보이도록 되돌렸다(`place.css`).
- **사업자 고지 단일화·2줄 압축**: 중복이던 `.biz`(5줄) + `.aidodo-official`(운영 법인 장문) 중 법정 필수 항목(상호·대표이사·사업자등록번호·통신판매업신고·주소·대표전화·`mailto:godori@aidodo.kr`·이용약관·개인정보처리방침)만 1회, 11px 2줄로 압축. 장문 운영 법인·요금 안내는 위 접힘으로 이동. `© 2026 주식회사 케이알시스 · KRSYS Inc.`는 오른쪽 작은 글씨로. `사장님 안내` 링크는 푸터 링크 행으로 이동.
- **5개국어**: 새 키 `aiDevSummary`·`famSummary`·`bizTel` 4개 언어(EN/VI/JA/ZH) 추가, 접힘 요약·사업자 고지·패밀리 카드 모두 전환 확인.
- **Before → After (라이브 실측)**

| 항목 | Before | After |
|---|---|---|
| 푸터 높이 1440 / 390 | 632px / 878px | **333px / 498px** |
| 페이지 전체 높이 1440 / 390 | 1,736px / 2,811px | **1,437px / 2,430px** |
| 펼쳐진 안내 블록 | 설명·법인 상세·요금·개발자 링크·(숨긴)패밀리 12카드 | **접힘 2개(기본 닫힘) + 사업자 2줄** |
| 사업자 정보 중복 | 2곳(`.biz` + `.aidodo-official`) | **1곳 2줄** |
| 가로 넘침 (1440·390·360, 열림 포함) | 0px | **0px** |
| 콘솔 오류 / 실패 요청 (라이브) | — | **0 / 0** |

- **GEO 무손상**: `geo_audit_site` Before **94/100 A** → After **94/100 A** (19항목 동일, `jsonld_consistency` pass · email ok, 본문 15,477→15,503자, semantic good 10). `downloads/kamf-geo-before.json` / `downloads/kamf-geo-after.json`.
- **MCP 무손상**: `/mcp/public` 9도구 `aac6046b…2364` · `/mcp` 46도구 `893c2c21…f551` — Before = After 동일.
- **캐시**: `sw.js` `VERSION = kamf-v206-20261223bottom1` · `styles.css`·`place.css`·`i18n.js` `?v=20261223bottom1`.
- **검증**: 로컬 Playwright 58/61(남은 3건은 localhost→api CORS뿐) · **라이브 Playwright 61/61** (390/360/1440 넘침 0, 콘솔 0, 실패 요청 0, 접힘 기본 닫힘·열기·닫기, 패밀리 12카드 표시, 5개국어 전환, mailto 2개 확인). 스크린샷 `downloads/kamf-bottom-before-390.png`·`-1440.png` → **`downloads/kamf-bottom-after-390.png`·`-1440.png`**.

## 2026-12-21 (62차) — 🖼️ 업종 대표 썸네일 세부 업종 51종 확장 — 전수 조사 기반 매칭 엔진 · SW v170

의장님 지적("피자집을 여는데 삼겹살이 나와. 대충 그래도 전체 업종을 다 조사해 갖고 그걸 맞춰 줘야지.")에 따라 `kamf.aidodo.kr` 업종 대표 썸네일을 **실제 DB 전수 분포 조사 + 매장명/세부 카테고리 매칭**으로 확장했다.

- **1단계 — DB 전수 조사**: 소상공인 상가정보 256개 시·군·구 **2,753,778곳**(소분류 247종) + 해외 97개 도시 **430,424곳**. 상위 소분류: 백반/한정식 180,122 · 미용실 120,460 · 카페 119,065 · 부동산 중개 100,598 · 슈퍼마켓 66,037 · 편의점 57,516 · 돼지고기 구이 52,662 · 요리 주점 51,915 · 펜션 47,244 · 김밥/분식 42,380 · 치킨 38,389 · 자동차 정비 38,024 · 피부 관리실 36,849 · 빵/도넛 30,507 · 네일숍 27,595 · 화장품 26,811 · 중국집 26,694 · 노래방 25,110 · 약국 25,017 · 청소 24,659 · 인테리어 23,585 · 피자 16,942 등.
- **2단계 — 세부 업종 썸네일 38종 신규 생성 (총 51종)**: `images` 명령으로 에디토리얼/실사 스타일 → 240×240 WebP **11~18KB**(51장 800KB). pizza·chicken·burger·japanese·chinese·vietnamese·korean_bbq·korean_baekban·korean_soup·jokbal·bunsik·noodles·seafood·bar·western·bakery·hair·nail·skincare·dental·pharmacy·fitness·realestate·grocery·convenience·fashion·cosmetics·florist·auto·laundry·interior·karaoke·resort·cleaning·butcher·photo·print·travel + 기존 13종(food·cafe·dessert·spa·hotel·shop·clinic·edu·finance·service·corporate·leisure·default).
- **3단계 — 매칭 엔진(`assets/thumbs.js`)**: ①실사진(photo_url·image_url·owner_photo·photos[0]·raw_sources) 우선 → ②소분류/명시 카테고리(category·catS) → ③한식 뭉뚱그림 버킷(`백반/한정식`·`음식`)은 상호의 구체 요리(찌개·국밥·족발·숯불갈비·칼국수·쌀국수…)로 보정 → ④매장명 키워드(카테고리가 뭉뚱그려져도 이름에 피자·스시·쌀국수·네일…이면 그 업종) → ⑤중분류 → ⑥대분류 넓은 규칙. 경계 낱말 오탐 수정(국일식당→일식, 시장 조사→시장, 청소년→청소, 스파게티→spa, 세탁·수선→laundry 등). 국내 2,753,778곳 중 50종 키가 모두 쓰이고 default 0건.
- **캐시**: `sw.js` `VERSION = kamf-v170-20261221thumbs2`(셸 캐시에 51장 전부) · `index.html` `assets/thumbs.js?v=20261221thumbs2`.
- **커밋·배포**: `397e0a5` + `97ac9f0` → `origin/main` → GitHub Pages 반영(`sw.js` v170 · thumbs.js v2 · 51장 200).
- **4단계 라이브 검증(Playwright, https://kamf.aidodo.kr)**: 390px — 강남구(11680) `피자` **10/10 pizza** · `스시` **10/10 japanese** · `족발신선생` **1/1 jokbal**(상세 시트) · `네일` **10/10 nail** · 무주군(52730) `아이리조트` **1/1 resort**(상세 시트). 1440px — `피자`·`스시`·`네일` 각 **10/10**. 콘솔 에러 0 · 깨진 이미지 0. (검증 중 `api.aidodo.kr /v1/kamf/places-search`가 테스트 연속 호출로 429 제한 → 리셋 후 재검증 0건.) 스크린샷 `/workspace/downloads/kamf-thumbs-v2-390.png`(+ 보조 컷).

## 2026-12-21 (61차) — 🖐️ 지도 팝업이 열려 있어도 지도 드래그·핀치·휠 허용 · 접힌 시트 헤더 오프셋 재실측

요청: 의장님 제보(2026-12-21 19:18) — 모바일에서 `아이리조트` 검색 후 하단 시트를 내리고 지도 팝업(`아이리조트 스파` 말풍선)이 떠 있을 때 "아이리조트 박스가 있어도 지도가 움직이게 해줘". 상단 헤더(`피클`·`메뉴`)가 살짝 위로 밀려 잘려 보이는 것도 함께 점검.

- **팝업 위에서도 지도 드래그·핀치·휠 동작** — Leaflet 팝업은 기본으로 `disableClickPropagation(래퍼: mousedown·touchstart·dblclick 정지)`과 `disableScrollPropagation(내용: wheel 정지)`을 걸어 팝업 박스 위 포인터·터치·휠을 지도에 전달하지 않는다. `dfMap.on('popupopen')`에서 Leaflet 1.9.4가 정지 리스너를 거는 팝업 컨테이너(`popup._container`)의 `mousedown·touchstart·dblclick`과 내용 노드(`popup._contentNode`)의 `wheel`을 `L.DomEvent.off(...)`로 해제한다(contextmenu 정지는 유지). 닫기 `×`·팝업 내 버튼/링크 클릭은 그대로 두고(닫기 버튼 리스너는 별도), 팝업 안 클릭은 기존 map click 핸들러가 `.leaflet-popup`을 제외해 시트 접힘을 건드리지 않는다. 팝업이 열린 동안은 `dragging`(모바일 첫 터치 제한 포함)과 `scrollWheelZoom`(기본 꺼짐 → 팝업 열림 동안만 켬, `popupclose`에서 원복)을 켠다.
- **접힌 시트(`.df-sheet-collapsed`) 헤더 오프셋** — `html{scroll-behavior:smooth}` 환경에서 `window.scrollTo({behavior:'instant'})`가 먹지 않는 모바일 WebView를 대비해 `dfScrollInstant()`(html의 scroll-behavior를 잠시 `auto`로 바꿔 숫자형 `scrollTo(0, y)` 실행)로 즉시 스크롤한다. 접힌 직후 rAF·60ms·`orientationchange`·`visualViewport.resize`에서 `dfSheetMeasureHeader()`로 헤더 높이(`--df-hdr-h`)를 다시 실측해 지도 `top`과 어긋나지 않게 했다.
- **캐시** — `sw.js` `kamf-v168-20261221qa3` · `place.css`·`app.js` `?v=20261221qa3`.
- **검증(Playwright 390×844 모바일 컨텍스트 · `?region=NT` 아이리조트 검색 → 시트 접힘 → 핀 라벨 탭 팝업 · 라이브 실측)** — 시트 접힘 후 `scrollY=0`·헤더 top 0·높이 61px = 지도 `top` 61px. 팝업(`아이리조트 스파`) 열린 상태에서 팝업 박스 위 ① 마우스 드래그 중심 `12.2858,109.1849 → 12.3190,109.1670`(1.5초 뒤에도 유지 — autoPan 원복 없음) ② 터치 드래그 `→ 12.2949,109.1794` ③ 휠 줌 `12 → 14` ④ 두 손가락 핀치 줌 `14 → 16` ⑤ `×` 닫기 정상(popup false), pageerror 0. 스크린샷 `downloads/kamf-popup-drag-390.png`.

## 2026-12-21 (60차) — 🧹 검수미 QA 6건 치유: 닫힌 필터 잘림 · 모바일 초기 지도 클러스터 가장자리 · API 장애 안내 배너

검수미 v2.0 18:54(TRACE-635) A등급 잔존 6건(KAMF `btn_clip` 3 · `occlusion` 3)을 치유하고, API 503/네트워크 장애 시 사용자 안내 문구를 보강했다.

- **닫힌 필터 details 내부 컨트롤 잘림(`btn_clip` 1440 ×3)** — `details#dfRegionFold`가 닫혀 있을 때(summary 알약 폭 141px) 내부 4단 드롭다운(`#ikSido`·`#ikSigungu`·`#ikCat`·`#ikDong`)이 레이아웃 폭을 유지해 부모 오른쪽(`1105px`) 밖으로 나와 잘림으로 잡혔다. `assets/place.css`에 `.df-filterrow > details:not([open]) > *:not(summary){display:none;}`를 추가해 닫힘 상태에서는 컨트롤이 레이아웃에서 빠지게 했다(펼침 상태는 기존과 동일 — 1440·390 모두 컨트롤이 부모 안에 들어옴).
- **모바일 지도 마커 클러스터 가장자리(`occlusion` 390 ×3)** — 위치 거부 시 기본 서울시청 뷰가 zoom 14라 390px에서 클러스터(`54`·`2563`)가 화면 오른쪽 밖으로 5~15px 걸쳤다. `assets/app.js`의 `dfHomeZoom()`으로 모바일(≤600px) 기본 뷰를 zoom 12로 넓히고, `fitBounds` 패딩을 `.pad(0.03)` → `.pad(0.10)`으로 늘려 클러스터가 화면 안에 온전히 들어오게 했다(360·390·412px에서 가장자리 클러스터 0).
- **API 장애 안내 배너** — `api.aidodo.kr` 요청이 5xx거나 네트워크 오류로 끊기면(예: 503·timedout) `#plNetNotice` 배너가 뜬다: “서버 연결이 원활하지 않아 일부 정보를 불러오지 못할 수 있습니다. 잠시 후 다시 시도해 주세요.”(5개국어 `netNotice`). `window.fetch`를 감싸 실패를 감지하며 정상 상태에서는 `hidden`이다.
- **캐시** — `sw.js` `kamf-v166-20261221qa1` · `place.css`·`i18n.js`·`app.js` `?v=20261221qa1`.
- **검증(로컬 Playwright)** — 1440 닫힘 시 `#dfRegionBar` `display:none`, 열림 시 select 우측 1124/1013/1007/1200 ≤ details 우측 1240; 390 zoom 12, 가장자리 클러스터 0, 가로 넘침 0; API 503/abort 모두 배너 표시, pageerror 0.

## 2026-12-21 (59차) — 🗺️ 하단 시트 아래로 드래그·탭 접기 — 지도 화면 대부분(93%) 크게 보기

요청: 모바일을 포함해 사용자가 지도를 크게 볼 수 있도록 하단 시트(검색 결과 목록 시트 및 상세 시트 `#dfDetail`)를 아래로 내리기(접기) 기능 구현·배포.

- **하단 시트 핸들 드래그/탭** — `.df-sheet-grab`(핸들)을 아래로 드래그(터치·마우스 포인터, 28px 이상 또는 빠른 스와이프 16px)하거나 한 번 탭하면 시트가 접힌다. 접힌 상태에서 핸들이나 한 줄 요약 바(`.df-sheet-peek`, «총 2곳 중 2곳 표시 · “안토이”» + `펼치기 ⌃`)를 위로 드래그/탭하면 다시 펼쳐지고, 접기 전 스크롤 위치(예: 검색 결과로 이동한 494px)로 돌아간다. 키보드 Enter/Space 토글 지원.
- **지도 빈 영역 탭 → 접기** — Leaflet `click`에서 마커·라벨(`.kamf-pin-label`)·팝업·컨트롤·툴팁을 뺀 빈 영역을 탭하면 열려 있는 시트가 접힌다. 핀/라벨 탭은 기존대로 팝업·매장 선택(접지 않음).
- **접힌 상태(`.df-sheet-collapsed`)** — 모바일(≤900px)에서 지도(`.df-map-wrap`)를 sticky 헤더 바로 아래부터 화면 끝까지 fixed로 채우고(390×844 실측 `#dfMap` 783px = 화면 92.8%), 시트는 핸들+한 줄 요약만 남긴 화면 아래 고정 바(≈50px)로 내려간다 → 지도가 보이는 높이 733px = **86.8%**. 줌 버튼·내 위치·`이 지도 안에서 찾기` FAB은 접힌 바 위로 비켜 놓는다. 상세 시트(`#dfDetail`)가 열려 있을 때도 같은 핸들로 접히며, 접힌 요약 바에는 매장명(`안토이`)이 남고 탭하면 상세 시트가 그대로 다시 펼쳐진다.
- **접힌 상태에서 매장을 고르면 자동 펼침** — 자동완성 후보 선택·`dfShowDetail`·검색(Enter/전체 결과 보기, `dfScrollResultsNow`) 시 접힌 시트를 먼저 펼친다. 데스크톱(≥901px)에서도 핸들·지도 빈 영역 탭·요약 카드로 같은 접기/펼치기를 지원(지도 605→1038px 확장, 결과는 우하단 320px 카드).
- **기존 기능 유지** — 추천 점수·KAMF 리뷰 분석·4대 평점·캄프 고유 기능·자동완성 드롭다운·자동 줌인(zoom 17)·상호 라벨 모두 그대로.
- **캐시** — `sw.js` `kamf-v165-20261221sheet1` · `place.css`·`app.js` `?v=20261221sheet1`.
- **검증(라이브 · Playwright 390×844 + 1440×900)** — `tools/probe_sheet_probe.py` (`?region=NT` → `안토이` 자동완성 2곳 → Enter → 결과 2곳): 핸들 드래그 접힘(mapRatio 0.928 · 가시 0.868 · peekText «총 2곳 중 2곳 표시 · “안토이”»), 핸들 탭 펼침(스크롤 494 복원)·다시 탭 접힘, 요약 바 위로 드래그 펼침, 지도 빈 영역 탭 접힘, 요약 바 탭 펼침, 라벨 탭 → 팝업 열림·접힘 없음, 상세 시트 접힘(요약 «안토이»)/펼침(`#dfDetail` 표시) · 상세 내용에 KAMF 추천·리뷰 분석·4대 평점·zoom 17 유지, 콘솔/페이지 오류 0, 가로 넘침 0. 데스크톱 지도 빈 영역 탭 접힘→요약 카드 탭 펼침·오류 0. 스크린샷 `downloads/kamf-map-expanded-390.png`.

## 2026-12-21 (58차) — 🗺️ 지도 검색 자동 줌인 & 매장 상호 라벨 표시

요청: 의장님 제보(2026-12-21 17:02) — 나트랑에서 `안토이` 검색 시 “지도에서 바로 안감, 지도에 점만 보임. 매장 상호가 보여야지”.

- **통합 검색(`/v1/kamf/places-search`) 결과를 지도에 핀으로 표시 + 자동 이동·줌인** — 기존에는 통합 검색 결과가 카드 목록에만 나오고 지도에는 찍히지 않아 지역(나트랑) 전체 뷰에 머물렀다. `gpPaintSearchPins`로 좌표(`lat`/`lng`)가 있는 결과를 전용 레이어(`gpPinsLayer`)에 마커로 찍고, 결과가 도착하면 ① 1곳이면 `setView([lat,lng],17)` ② 2곳 이상이면 `fitBounds(..., maxZoom:17, 여백 56)`로 바로 이동한다. 상단 검색 오버레이 높이만큼 위쪽 여백을 더해 핀·라벨이 검색창·칩에 가리지 않게 했다. 지역 목록(iksan) 좌표와 합쳐서 맞춘다(`KAMF_IKSAN.resultPoints`).
- **지역 검색 결과(iksan.js)도 1곳이면 17로 바로 줌인, 2곳 이상이면 `fitBounds`(여백 56 · 최대 17)** — 기존 `flyToBounds(maxZoom:15, pad .12)` 대신.
- **매장 상호 라벨(구글 지도 스타일)** — 핀 DivIcon 안에 흰색/반투명 둥근 알약(`.kamf-pin-label`) + 업종 아이콘(`🍽️`/`☕`/`💆`…) + 상호 텍스트를 붙여 확대·축소와 무관하게 항상 보인다. 검색 결과 20곳 이하는 클러스터 없이 개별 핀(라벨 전원), 그보다 많으면 클러스터 + 상위 15곳 라벨(겹침 방지, 핀 최대 60곳).
- **라벨·핀 탭 → 상세** — 통합 검색 핀은 매장 정보 팝업(상호·업종·★평점·주소·「목록에서 보기」)이 열리고 해당 카드가 강조(`.is-target`)된다. 지역 검색 핀은 기존 매장 팝업이 열린다.
- **캐시** — `sw.js` `kamf-v161-20261221map2` · `app.js`·`place.css`·`iksan.js` `?v=20261221map2`.
- **검증** — `tools/probe_map_zoom_probe.py` (나트랑 390px·1440px): `안토이` 검색→AI로 찾기 후 map zoom 12→16(390)/17(1440), 중심 `12.24099,109.19100`로 이동, 핀 2개, 라벨 `🍽️ 안토이`·`🍽️ 안토이2호점` 지도 안 렌더, 라벨 클릭 팝업·카드 강조, 콘솔 에러 0·가로 넘침 0. 스크린샷 `downloads/kamf-antoi-map-labels-390.png`.

## 2026-12-21 (57차) — 🗺️ 구글 지도형 첫 화면(Map-first) · '안토이' 0곳/1곳 모순·스크롤·잔존 문구 통합 수정

요청: 의장님 제보(안토이 검색 시 ① AI로 찾기 클릭 후 이동 안 함 ② 위 0곳·찾지 못했습니다 vs 아래 통합 검색 결과 1곳 모순 ③ 내부 문구·무료로 시작하기 버튼 잔존) + 재차 지시("우리도 구글처럼 하자", "구글하고 완전히 비슷하게") + 지도 부드럽게(타일 CDN) + 로딩 스켈레톤.

- **지도형 첫 화면(Map-first)** — 헤더 바로 아래 지도(`.df-map-canvas` 모바일 60vh·데스크톱 68vh)가 크게 깔리고, 지도 상단 오버레이에 알약형 검색창(`매장명·지역·메뉴 검색` + `AI로 찾기`)·가로 스크롤 빠른 칩(내 주변·지금 영업중·단체 가능·맛집·카페·트렌드 칩)·지도 우하단에 내 위치(핀)·`이 지도 안에서 찾기` 플로팅 버튼. 지도 아래 시트(`.df-results`)에 결과 카드가 바로 이어진다. 시·도/시·군·구/업종/행정동 4단 드롭다운은 첫 화면에서 접힌 「지역·업종 직접 고르기」 안으로 숨김(기본 `checkVisibility=false`).
- **AI로 찾기 스크롤** — 사용자가 검색 버튼·Enter·트렌드/조건 칩을 눌렀을 때만 `.df-results` 로 `scrollIntoView({behavior:'smooth', block:'start'})`(첫 로드·지역 자동전환 animate=false 는 이동 안 함). 통합 검색 응답이 도착하면 한 번 더 맞춘다. 모바일 390px 실측 scrollY 0 → 494.
- **0곳/1곳 모순 제거** — 지역 목록이 0건이고 실시간 통합 검색(`/v1/kamf/places-search`)이 아직 찾는 중이거나 결과가 있으면 상단 `나트랑 매장 0곳 · “안토이”` 헤더·`찾지 못했습니다` 안내·빈 상태 박스를 숨기고 통합 검색 결과를 최상단 결과로 올린다. AI 한 줄 요약은 통합 검색 완료 후 실제 건수(`“안토이” 관련 매장 2곳을 찾았습니다.`)로 다시 쓰고, 로딩 중에는 스피너 + 스켈레톤 카드 2장을 즉시 보여 준다(응답 대기 1.9~3.9초). 응답 0건·실패 시에만 짧은 not-found 문구.
- **잔존 내부 문구 전량 제거** — AI 한 줄 요약의 `외부 AI로 보내지 않고…`·`상가정보에 없는 조건`·`…통합 DB에 없는 조건은 사장님 AI 연동 뒤에…`·동행·분위기 통합DB 안내 삭제. `통합 검색 결과` 아래 긴 안내문(cs.aidodo.kr·도도 오피스…) 삭제. 통합 검색 카드에서 `소상공인/중소기업/공공기관` 배지·`실시간 조회` 배지·`무료로 시작하기` 버튼 제거 → 매장 썸네일(업종 이모지)·매장명·업종·★평점/리뷰·주소·`🗺️ 구글 지도에서 사진·리뷰 보기`·`🔍 구글에서 메뉴·영업정보 보기`·`캄프 지도에서 보기`만. iksan.js 의 `AIDODO 통합 DB에 없는 조건`·`통합 DB에 적은 곳이에요`·한식 폴백 문구의 `AIDODO 통합 DB` 표현 삭제, `통합 검색 결과 — 소상공인 · 중소기업 · 공공기관` 제목 → `통합 검색 결과`. `#dirFront` 끝에 붙던 문자열 `undefined` 버그(문장 끝 `+` 뒤 함수 호출) 수정.
- **지도 부드럽게** — 타일을 느린 OSM 단일 서버 → Esri 글로벌 CDN `World_Street_Map`(`server.arcgisonline.com/.../tile/{z}/{y}/{x}`)으로 교체(Carto Voyager 는 API KEY REQUIRED 로 확인되어 제외), `keepBuffer:4 · updateWhenIdle:false · updateWhenZooming:false`, 타일 실패 시 OSM 자동 폴백. 줌 버튼은 왼쪽 아래로(검색 오버레이와 겹침 방지). owner-area.js 타일도 동일 교체.
- **캐시** — `sw.js` `kamf-v160-20261221map1` · `app.js`·`place.css`·`iksan.js`·`owner-area.js` `?v=20261221map1`.

## 2026-12-20 (55차) — 🔧 캄프 로그인 검수 P0 4건 전량 수정 — QA 계정 2개·직원/손님 뷰 분리·계산대 QR 이미지·무료 연장/CRM 토글

요청: 뮤즈 `캄프 로그인 검수` P0 4건 전량 수정·배포·라이브 검증.

- **QA 계정 확정** — 사장님 `qa-kamf-owner-1219@aidodo.kr` / 로컬 `.env`(`QA_KAMF_OWNER_PASSWORD`) 참조 — 2026-12-22 하드코딩 제거(owner 역할 유지, Admin API로 비번 재설정), 순수 직원 `qa-kamf-worker-1220@aidodo.kr` / 로컬 `.env`(`QA_KAMF_WORKER_PASSWORD`) 참조 — 2026-12-22 하드코딩 제거(이메일 인증 완료, owner/admin 역할 0, member_roles 없음) 신규 생성. 혼선 계정 `qa-kamf-20261219@aidodo.kr` 삭제. `sb_publishable_` 키로 두 계정 로그인 200 OK 확인.
- **직원/손님 뷰 분리** — `my/`: 비-owner는 제목·안내·빠른 타일·서랍·계정 카드 모두 직원·손님용(내 쿠폰 지갑·본국 가족 캄프 초대 링크 복사·Pay 급여 송금 복지 관심 표시)으로 바뀌고 사장님 메뉴는 열리지 않음. `/?mode=owner` 비-owner 게이트는 「직원·손님 화면(KAMF MY) 열기」 우선 + 사장님 권한 추가는 접힘 `<details>`. `/kamf-owner/`·`cloud.aidodo.kr/account/?site=kamf`도 비-owner는 사장님 타일·탭·콘솔 링크·요금제 비노출, 직원 타일 3개(쿠폰 지갑·가족 초대·Pay 복지) 노출.
- **계산대 QR 이미지 + 기본 매장키 제거** — `owner-crm.js` 기본 `storeKey 'seoul'` 제거. 저장 키(localStorage `kamf.crm.storeKey`) → 내 매장 목록 API(`GET /v1/kamf/crm/console/my-stores`, b2b-aidodo-api 신규·서울 Lightsail 반영) 순으로 매장을 찾고, 없으면 매장 키 입력칸을 빈 값·placeholder로 두고 손님 문진 링크는 등록 후에만 노출. QR 카드(`#kflyHeroQr`)·사장님 홈(`#owFlyQrBox`)·`/my/`(`#myQrBox`)에 QR SVG/Img를 즉시 렌더링, 「즉시 보여주기 — 전체화면 QR」 버튼으로 `fw-oqr` 전체화면 오버레이.
- **무료 연장 · CRM ON/OFF · 쿠폰 지갑 · 가족 초대 동선** — `/?mode=owner` 홈과 `/my/` 사장님 뷰 상단에 ①계산대 QR ②무료 연장 현황(기본 3개월+보상 최대 9개월=총 12개월 상한 · 50명 +1개월 · 100명 +3개월 · 200명 +6개월 · 300·500명은 상한 내 제안 기준, 검증 단골 수·무료 만료일·다음 목표 진행바) ③자동 CRM ON/OFF 실토글(PUT `/console/flywheel/automation`). `/?qr=` 랜딩·가입 완료 화면에 「내 쿠폰 지갑」·「본국 가족 캄프 초대 링크 복사」 추가.
- **로그인 이메일 중복 입력** — `account/index.html`에 `normalizeEmailInput` 추가(자동완성·재입력으로 같은 주소가 두 번 붙은 경우•공백·ZWSP 제거 후 한 주소로 복원), 로그인·가입·재설정 제출 및 change에서 적용.
- **검증(라이브·Playwright)** — owner/worker 두 계정 모두 새 컨텍스트(로컬스토리지 없음)에서 실제 로그인 → `/?mode=owner`·`/my/`·`#crm`·`/?qr=`·`/crm/?store=qa-kamf-1220`·계정 페이지 1440/390. owner 계산대 QR SVG 렌더·전체화면 오버레이·CRM 토글 OFF→ON 반영, worker 화면 사장님 메뉴 단어 0건·오류 0. QA 매장 `qa-kamf-1220` 등록 + 첫 단골 가입(WELC 쿠폰 발급) 확인. 스크린샷 `downloads/kamf-p0-*.png`. 도도 광장 `TRACE-423`.
- **캐시** — `sw.js` `kamf-v149-20261220login4` · `app.js`·`owner-crm.js`·`flywheel.js`·`flywheel.css` `?v=20261220login1` · `/my/` 자산 `?v=20261220qr1` · account-widget 변경 없음.

## 2026-12-19 (51차) — 🦶 공용 푸터 정리(운영 법인 + KAMF 한 줄 · 5개국어) · 나트랑 매장 수 캐시 고정 해소

- **공용 푸터(aidodo-official)**: 전 플랫폼 요금표 벽·실증·브랜드 구분 문단 제거 → 운영 법인 + KAMF 한 줄 안내(5개국어, zh-Hant 포함). 모바일 잘림 방지 스타일.
- **나트랑 매장 수 978 통일(캐시 원인 제거)**: `iksan.js` 의 지역 JSON·manifest·동 색인을 `cache:'force-cache'` 로 받아 옛 매장 수(1,053/996/989)가 브라우저에 남던 문제 → `cache:'no-cache'`(ETag 재검증)로 변경. 옛 해외 합계 폴백 430,449 → 430,424(`owner-area.js`).
- 캐시: `sw.js` `kamf-v136-20261219count1` · iksan.js·owner-area.js `?v=20261219count1`.

## 2026-12-19 (50차) — 🔧 뮤즈 수용 테스트 잔여 2건: 나트랑 매장 수(1,053 vs 996)·중복 카드 · 모바일 AI 상담 버튼 가림·아바타 "09"

요청: 뮤즈 수용 테스트(2026-12-19 14:23) 부분 실패 3·5번 — 나트랑 선택지 1,053 / 목록 제목 996 불일치와 같은 매장 중복 카드, 390px 모바일에서 AI 상담 버튼이 본문을 가리는 문제·상담 AI 아바타 "09".

- **매장 수 불일치 원인** — 선택지 숫자는 `intl-regions.js`·`iksan.js`의 원본 파일 건수(1,053), 목록 제목·총계는 `dedupeNear`로 중복을 덜어낸 뒤의 목록 수(996)였다. 두 기준이 달라 생긴 차이.
- **나트랑 데이터 정리(1,053→978)** — `data/nhatrang-merchants.json`에서 같은 매장 변형 중복 75건을 정리: 런타임 `dedupeNear`가 이미 숨기던 57건을 데이터에서 제거하고, 남아 있던 같은 매장 18건(상호 변형 · 대소문자 · 이중 등록)을 합쳤다 — `Chay Thiên Phước Vegetarian`↔`Thien Phuoc Vegetarian`, `Gia * Poseidon`↔`Poseidon`, `Lucky Sun hotel`↔`Lucky sun`, `Marinelli`↔`Marinelli bistronomia`, `Ks Rosaka`↔`Rasaka`(→Rosaka Hotel), `Golden Rain`↔`Golden Rain Hotel`, `PANAMA HOTEL`↔`PANAMAM HOTEL`, `Tràng An Coffee`↔`Tràng An Quán`, `M&K`×3(→Quán Cơm M&K), `Cafe sv 30 tran phu`↔`SV cafe`, `Hai minh 86 tran phu`↔`Nha hang 86a tran phu`, `An Phước`↔`An Phước Pierre Cardin`, `Tuan's Vietnamese Cuisine`↔`Tuans`, `Phuoc Thien`×2, `Rainbow Divers`×2, `Villa Kyothu`×3, `Set Cafe`↔`Bar Minx Shisha`(같은 전화), `Viettel`↔`Viettel Nha Trang Store`.
- **같은 이름 분점은 주소·지점을 붙여 구분** — `An Phước (Thái Nguyên)` / `An Phước (Lý Tự Trọng)`, `Lotte Mart (23 Tháng 10)` / `Lotte Mart (1 Trần Hưng Đạo)`, `McDonald's (44 Trần Phú)` / `McDonald's (Gold Coast)`, `WinMart (Hẻm 18 Thái Nguyên)` / `WinMart (66 Mai Xuân Thưởng)`, `Tuan's Vietnamese Cuisine (05 Trần Quang Khải)` / `(96 Trần Phú)`, `Tuan's (233 Nguyễn Thiện Thuật)` — 서로 다른 실제 지점이라 합치지 않고 이름만 구분했다.
- **숫자 통일(978)** — `data/nhatrang-merchants.json` `count` · `intl-regions.js` NT `count`(해외 총계 430,499→430,424) · `iksan.js` 폴백 `count` · `consent/index.html` · `.well-known/agent-card.json` · `404.html` · `llms.txt`·`llms-full.txt` 모두 978.
- **중복 제거 규칙 보강** — `iksan.js` `dedupeNear`에 상호 변형 규칙 추가(일반 단어를 뺀 이름 토큰이 같거나 한쪽이 다른 쪽을 포함, 또는 이름 2-gram 유사도 0.86 이상 — 같은 대분류·80m 안에서만).
- **모바일 AI 상담 버튼 가림** — cs 위젯(`cs.aidodo.kr/widget.js`)에 `data-mobile-fab="hide"` 옵션 추가 → KAMF는 600px 이하에서 플로팅 버튼을 띄우지 않고, 첫 화면 정문 탭 아래 `💬 AI 상담` 버튼(`data-csopen-hero`)으로 AI 상담을 연다. 본문·버튼 가림 0(스크롤 전 구간). 1440px 이상은 기존 플로팅 버튼 유지.
- **상담 AI 아바타 "09"** — cs 위젯 `.ava`가 사이트 번호(`agentNum`=09)를 아바타로 쓰고 있었다. 위젯·cs 전체 화면의 상담 AI 아바타를 `AI`로 통일(`cs-aidodo` 커밋).
- **캐시** — `sw.js` `kamf-v133-20261219fix1` · `place.css`·`app.js`·`intl-regions.js`·`iksan.js` `?v=20261219fix1` · 위젯 `?v=20261219fix1`.

---

## 2026-12-19 (49차) — 🔧 KAMF 사장님 권한 통일 · 사전 문진/예약·문의/자동 CRM 메뉴 연결 (뮤즈 로그인 후 검수)

요청: 뮤즈 `KAMF 사장님 검수 합본(2026-12-19)` 후속 — 권한 불일치 P0 · 메뉴 연결 · 역할 표기 통일 · 상태 안내 · 중복 카드 · 모바일 UI.

- **P0 사장님 권한 판별 통일** — `account-widget.js`에 서버 세션 확인 플래그(`verified`)와 `isVerified()` 추가(캐시 `sessionStorage` 세션으로 권한을 판단하지 않음, bfcache `pageshow`·탭 복귀 시 재확인). `kamf-owner/index.html`·`app.js` `openOwnerGate/openLogin`은 위젯의 서버 확인을 기다리고, 권한 없음으로 보이면 서버 세션을 한 번 더 확인(`refresh`)한 뒤 판단. `sessionAllowsOwner`는 `roles`·`rolesDetail`·`user` 모두 확인. 인증·권한 없음 화면에서 **3단계 안내 + 「사장님 역할 추가하기」 버튼**(`POST /v1/account/roles {role:'owner', site:'kamf'}` → 세션 새로 받아 바로 이동) 추가.
- **뷰·메뉴 연결** — 사장님 뷰 `#reserve`(예약·문의)·`#intake`(사전 문진) 신설, `#edit`(내 매장 정보)·`#crm`(자동 CRM)은 매장 미연결 상태에서도 열림(각 뷰가 매장 연결 3단계 + 바로가기 타일 4개 표시, CRM은 매장 등록(소유자 연결) 권함 카드). 사장님 서랍 첫 그룹「내 매장」— 🏪 내 매장 정보 · 📅 예약·문의 · 🧾 사전 문진 · 🗂️ 자동 CRM. `?mode=owner#edit|#reserve|#intake|#crm` 딥링크가 게이트 통과 후 해당 뷰로 바로 열림.
- **역할 표기 통일** — `사장님` / `손님` (사장님 모드 표기 `손님 화면`, 로그인 모달 `손님`, 계정 위젯 `손님 모드`, 앱은 `손님`).
- **상태·용어** — 동의 모달·`/consent/`에 「무료 기간은 언제부터 — 동의·개통 확인이 끝난 날부터 3개월」 + 다음 3단계(지금 동의 1분 → 본인 확인 전화·사업자 정보 대조 영업일 1~2일 → 개통 확인 그날부터 무료 3개월) 5개국어. 로그인 모달 문문의 `(?mode=owner)`·`8개 사이트` → `11개 사이트` 정리.
- **중복 매장 카드 제거** — `iksan.js` `compute()` 결과에 `dedupeNear`(정규화 이름 일치 + 80m 안 또는 같은 주소) 적용, 「동 이름である표기 변형(`Lộc thọ`/`Lộc Thọ`)은 가장 많은 표기로 통일. 통합검색 `gpRender`에도 `gpDedupe` 추가. 나트랑 건수 1,053은 그대로.
- **모바일 UI** — 검색창 안내문을 좁은 화면(≤600px)에서 짧은 문구(「매장명·지역·업종 검색」)로 교체(잘림 없음), `.df-livestats` 오른쪽 여백 96px로 플로팅 AI 상담 버튼과 통계 문장 겹침 해결. `account` 페이지 프로필 수정 저장/취소 버튼 가로 배열·줄바꿈 금지, `[테스트]` 머리말을 뗀 표시 이름·아바타 첫 글자.
- **캐시** — `sw.js` `kamf-v131-20261219role1` · `styles.css`·`place.css`·`i18n.js`·`app.js`·`iksan.js`·`owner-crm.js` `?v=20261219role1` · 위젯 `?v=20261219role1`.
- **검증(라이브·Playwright)** — QA 계정 두 개(`qa-kamf-20261219`·`qa-kamf-owner-1219`)로 `account/?site=kamf` → `/kamf-owner/` → `/?mode=owner` → `#edit/#reserve/#intake/#crm` 진입 막힘 0 · 오류 0. 중복 검색어 `Bong crazy` 1장, `pilates` 20장 중복 0. 비로그인 `/kamf-owner/`은 로그인 안내, 통계 문장·모바일 390 가로 넘침 0. 스크린샷: `/workspace/downloads/kamf-owner-perm-1440.png`, `/workspace/downloads/kamf-owner-perm-390.png`.

---

## 2026-12-19 (48차) — 🛠️ KAMF 사장님 관리자 검수 P0·P1 전량 수정 (사장님 관리 콘솔 · 동의 모달/페이지 · 용어·숫자 통일)

요청: 뮤즈 `KAMF 사장님 관리자 검수 (2026-12-19)` P0·P1 결함 전량 수정·배포·라이브 검증.

- **P0 `/kamf-owner/` 404 해결** — `kamf-owner/index.html` 전용 진입 페이지 추가. 사장님 로그인 세션이면 즉시 `/?mode=owner`로 이동, 비로그인이면 「사장님 로그인하고 관리 화면 열기」(통합 로그인 `account/?site=kamf&next=/kamf-owner/`)로 유도, 사장님 권한 없는 회원은 KAMF MY 안내. 요금(첫 3개월 무료 · 이후 월 29,000원부터) 명시. `sw.js` 셸에 `/kamf-owner/` 추가 + 셸 캐시를 첫 화면 요청만 덮어쓰게 수정.
- **P0 동의 모달 개선** — 5항목 `checked` 제거(사전 체크 0) + 「전체 동의」·항목별 직접 체크, `#ownerConfirm`·약관 체크 전에는 확인 버튼 비활성. 요금 배너 `첫 3개월 무료 · 이후 월 29,000원부터`(매장 1곳·VAT 별도), 시범 운영 고지 `.modal-pilot`(13.2px·진한 대비·실제 접수/접수번호 안내)로 교체. 비로그인 시 로그인 게이트(통합 로그인 하고 계속하기 → `?consent=<매장명>`으로 복귀해 동의 모달 재개). 로그인 사장님이면 실제 `POST /v1/kamf/consents` 접수→접수번호·다음 단계·[사장님 관리 콘솔 `/kamf-owner/`] / [KAMF MY] 버튼 표시(이전엔 저장·전송 없는 toast만 있었음).
- **P0 동의 페이지 `/consent/`** — 로그인 게이트(통합 로그인 먼저 · 「로그인 없이 계속」 선택 가능), 요금 배너·푸터 요금, 필수 약관 체크박스(`#cbTerms`), `lang` 없으면 한국어(`ko`) 기본(이전엔 navigator/도시언어 → `en`), 완료 화면에 사장님 관리 콘솔·KAMF MY 버튼.
- **P0 AI 상담 버튼 가림** — `place.css` `body:has(.modal.open) [data-aidodo-cs]{display:none!important}`로 모달 열림 중 고객센터 플로팅 버튼 숨김(390·1440 겹침 0).
- **P1 중복 이메일** — `account/?site=kamf` 기존 안내(이미 가입된 이메일 → 로그인 탭 + 「비밀번호 재설정」 버튼) 유지·검증. 가입 폼에 약관 동의 체크박스(`#signupTerms`, 필수) 추가, 역할 선택지에 1줄 쉬운 설명(`roleEasyLine`)·역할 선택 오버레이 설명 추가.
- **P1 로그인 바로가기** — 「사장님 로그인」 버튼(`openLogin`)·`?mode=owner` 게이트(`openOwnerGate`)에서 설명서 모달 없이 바로 `account/?site=kamf&next=?mode=owner&lang=ko`로 이동(위젯 로딩 최대 1.8초 대기로 로그인 사장님 튕김 방지). 사장님 권한 없는 회원만 권한 안내 모달.
- **P1 한국어 기본값** — `/consent/` `ko` 기본, `account-widget.js` `pickLang`이 `data-site="kamf"` 호스트에선 페이지 언어(`<html lang>`) 우선→다른 사이트 저장 언어가 섞이지 않게, `account-widget.js?v=20261219lang1`.
- **P1 `KAMF MY` 표기** — 사장님 배너 `#owAccountLink` → `KAMF MY · 내 계정`, `#owChip` 로그인 시 `사장님 모드 · KAMF MY`, 사장님 서랍에 「KAMF MY — 내 계정·요금제·동의 관리」·「사장님 관리 콘솔 (/kamf-owner/)」 추가. `account/?site=kamf` 제목·kicker `KAMF MY · 캄프 사장님 MY`, `document.title` `KAMF MY · 캄프 사장님 MY — AIDODO 통합 회원`.
- **P1 매장 수 통일** — 첫 화면·FAQ·스키마·푸터·llms의 `7,225,500` → 라이브 `/v1/kamf/stats` 실측 `7,593,184`, 기업 리드 `5,275,075`→`5,275,152`. 지도 탑재 섹터는 「지도 탑재 매장(한국 256개 시·군·구 2,753,778 + 해외 95개 도시 430,499 = 3,184,277)」로 라벨링하고 전체 적재 DB 지표와 구분. 나트랑 `1,056/1,003/1,004` 혼재 → 데이터 JSON 중복 2건 정리해 `1,053`으로 통일(`intl-regions.js` total 430,499·95개 도시, `iksan.js` fallback, consent CITIES, 404.html, llms, README, `build_intl_all.py`가 파일에서 count 계산).
- **P1 내부 용어 정리** — KAMF·KAMF MY 문안에서 `MCP`→「AI가 읽을 수 있게 연결」, `PANC/판크`→「AI 비서 명함」, `GEO`→「AI 검색 최적화」, `SSO`→「통합 로그인」. 푸터 요금은 「KAMF 요금(이 사이트)」와 「다른 AIDODO 서비스 요금(참고 · KAMF와 별도, GEO 99,000원 포함)」로 분리해 99,000원 GEO 요금 오독 제거.
- **AI 상담 FAQ** — `HELP_FAQ` owner 답변에 「동의 전에도 공개 기본 정보는 AI 검색에 읽힐 수 있고, 동의 시 예약·사전 문진·AI 응대 활성화 · 첫 3개월 무료 · 이후 월 29,000원부터」 반영(5개국어).
- **외부 AI 발견** — `.well-known/agent-card.json` 신설(KAMF 에이전트 카드: MCP 도구·REST·요금·2층 구조·DB 실측·가드레일), llms·llms-full 발견 줄에 링크 추가.
- **캐시** — `sw.js` `kamf-v130-20261219ownerfix1` · `styles.css`·`place.css`·`i18n.js`·`app.js`·`iksan.js`·`owner-crm.js` `?v=20261219ownerfix1`.

## 2026-12-19 (47차) — 🪜 공개 발견(1층) · 등록·동의 후(2층) — 공개 기본 정보와 동의 기능 분리

요청: `# 피클 전달 합본 — 2026-12-18` 1. KAMF — 공개 정보와 동의 기능 분리.

- **기준** — 매장 기본 정보는 구글·네이버에서도 확인되는 공개 정보이고 KAMF는 AI가 찾기 쉽게 정리하는 쪽. 로그인·회원 가입·동의는 "발견"의 조건이 아니라 사장님이 기능을 "사용"하는 조건.
- **제목·메타·FAQ** — `<title>`(런타임 `KAMF_I18N.META` 5개국어 포함) `AIDODO 통합 DB · AI가 찾는 매장, 사장님이 여는 기능 | kamf.aidodo.kr`, meta/OG/Twitter 설명 `공개된 매장 기본 정보를 외부 AI가 찾기 쉽게 정리하고, 사장님이 등록·동의한 매장은 메뉴·예약·상담까지 AI가 응대합니다.`, FAQPage 첫 동의 문항에 지정 문안 반영(가격 문구·DB 수치는 라이브 값 그대로 유지). `동의한 매장만 AI가 읽습니다`·`사장님이 동의한 정보만 연결해`·`사장님 동의 매장 파일럿` 류 잔존 문구 제거(index.html·app.js·i18n.js·llms.txt·llms-full.txt·ai-catalog.json·.well-known 2종).
- **1층 공개 발견(동의 전)** — `assets/iksan.js` 매장 카드·상세 모달에 `미등록(사장님 미확인) 정보` 배지, `출처: AIDODO 통합 DB · 기준일: <지역 파일 generated>` 표시(지역 결과 상단 `#ikSourceLine`에도), `정보 정정·삭제 요청 → cs.aidodo.kr` 링크. 상세 모달에 잠긴 버튼 2개(예약·문의 / 상담·사전 조율, `disabled`·`aria-disabled`)와 "사장님 등록·동의 후에 열립니다" 안내 블록 추가, LINE·WhatsApp 같은 비공개 개인 연락처는 1층에서 제외.
- **2층 등록·동의 후** — 사이트에서 등록·연동한 매장(PLACE_DATA)의 플레이스 페이지(`#store-<키>`) 상단에 `사장님 확인 완료` 배지, `사장님 확인 완료 — 열린 기능` 블록(메뉴·가격 / 예약·문의 접수 / 판크 상담·사전 조율 → PANC / 카카오 채널) 추가. 매장 등록 폼에 `카카오 채널 링크(선택)` 필드 추가(없으면 "카카오 채널 — 사장님 확인 후 연결" 잠금 버튼). 동의 항목별 on/off·철회 안내 유지. `pilotHere` 가 `DIR_ORDER`(사이트에서 등록한 매장 포함)도 인정하도록 고쳐 등록 직후 카드·핀·플레이스가 바로 보이게 함.
- **2층 구조 안내** — 홈 `지도 안내 · 매장 통계` 접이식(`#dfLayers`)과 소개 뷰(`#layers`)에 1층/2층 카드 추가, `steps·dt·hero` 문안을 두 층 구조로 정리(5개국어: `i18n.js` 키 10개 신설 + 20여 개 갱신).
- **캐시** — `sw.js` `kamf-v125-20261219layers1` · `app.js`·`iksan.js`·`i18n.js`·`place.css` `?v=20261219layers1`.
- **검증(local Playwright)** — 1440·390: 콘솔 페이지 에러 0(로컬 CORS 제외)·가로 넘침 0px. 첫 화면 카드 20장 모두 `미등록(사장님 미확인) 정보` + 출처·기준일 + cs.aidodo.kr, 예약·상담 활성 버튼 0, 상세 모달 잠긴 버튼 2·cs 링크 1. `매장 정보 입력 · QR 등록` 폼으로 등록 → 카드에 `사장님 확인 완료` → `매장 페이지 열기` → `사장님 확인 완료 — 열린 기능`(판크·카카오·cs 링크), 예약 탭 정상. EN 전환 시 title/meta/층 구조 문안 정상·undefined 0.
- **백엔드 메모** — MCP `kamf_search_stores` 응답의 미등록 상태값·고지는 백엔드(`b2b-aidodo-api`) 영역이라 이번 프론트 작업에서 건드리지 않음(별도 확인 필요).

## 2026-12-18 (46차) — 🧭 GEO 보강 — FAQPage JSON-LD(7문항) · FAQ 절 · llms-full.txt 신규

- **요청**: 핸드오프 `🚀 aidodo.kr 1단계 GEO 보강 실행`(패밀리 하위 도메인 감점 해소).
- **FAQPage JSON-LD**: KAMF 정의 · 매장 정보 AI 공개 동의 · 가격·첫 파일럿(월 29,000원부터·첫 2주 무료) · 매장 DB 규모 · Verified by KAMF · 순위 보장 없음 · 도입 신청 7문항을 llms.txt 사실 그대로 `index.html` `<head>`에 추가.
- **llms.txt**: `## 자주 묻는 질문 (FAQ)` 절 + `최종 갱신: 2026-12-18`.
- **llms-full.txt 신규**: `llms.txt` 전문 + `index.html` 본문 발췌 + 생성 고지(새 사실 없음).
- **검증(라이브)**: `scripts/geo-monitor.mjs` **86 → 100/100 A** · AI 인용 기술 준비도 72 → 100% · 미통과 0 · 제안 0.
- **커밋**: `9476fcb feat(geo): …` → main push · Pages built.

## 2026-12-17 (45차) — 🔒 외부 DB 수집 출처 표기 숨김 (공개 화면 전면 중립화)

지시: 「kamf.aidodo.kr 외부 공개 화면에서 데이터 수집 출처·경로 표기(OpenStreetMap, ODbL, 대만 관광서, Google Places, 공공데이터, 소상공인시장진흥공단, Overture)를 모두 숨겨라.」

- **배지·요약 문구** — `assets/iksan.js`의 `srcBadge()`가 출처를 구분하지 않고 다섯 언어 모두 `AIDODO 통합 DB` 하나로 표기(내부 `it.src` 값 `osm`/`tw_tourism`/`gplace`는 데이터에 그대로 유지). 지역 요약·지도 스캔·검색 안내·한식 대체 안내도 같은 표기로 통일.
- **상세 모달** — `출처` 행은 `데이터` 행 + `AIDODO 통합 DB`로, 외부 매장의 `OSM ID` 행과 `OpenStreetMap에서 보기` 원문 링크 제거(편의 링크 `Google Maps ↗`·`네이버 지도에서 검색`은 유지). 경고문은 「AIDODO가 통합·검증해 보관한 정보만 표시」 한 문장으로 통일.
- **첫 화면·DB 현황** — `index.html`·`assets/i18n.js`·`assets/app.js`의 `소상공인시장진흥공단 상가(상권)정보`, `공공데이터`, `OpenStreetMap(ODbL)·대만 관광서`, `© OpenStreetMap contributors (ODbL)` 문구를 `AIDODO 통합 DB` / `AIDODO 글로벌 통합 DB` / `자체 검증·통합 데이터`로 교체(5개국어). 지도 aria-label·지도 하단 안내·DB 카드·B2B 안내·llms.txt·JSON-LD 설명까지 동일 규칙.
- **실시간 합산 카드** — `Google Places` 배지를 `실시간 조회`로, 섹션 제목 `구글 실시간 검색` → `실시간 외부 검색`. 서버가 주는 `note_ko/note_en`(「구글 재호출 없음」 등)은 쓰지 않고 다섯 언어 자체 안내문만 표시.
- **유지한 것** — 타일 지도 자체, 매장 검색·지도 이동, `Google Maps ↗`·`네이버 지도`·`소상공인365` 같은 편의 링크. 내부 코드·주석, `data/*.json`의 `src` 메타데이터, `owner-area.js`(로그인 뒤 사장님 화면)는 손대지 않음.
- **남긴 표기 1곳** — Leaflet 타일 저작권 표기 `© OpenStreetMap contributors`(지도 우하단). OSM 타일 사용정책상 필수 고지라 제거하면 타일 제공이 차단될 수 있어 유지. (지도 타일 출처일 뿐 매장 DB의 수집 출처를 가리키지는 않음.) 완전히 없애려면 유료·자체 타일로 교체 필요.
- **캐시** — `i18n.js`·`app.js`·`iksan.js` `?v=20261217srchide1`.
- **검증 도구** — `tools/qa_source_labels.py`(1440·390 × KO/EN × 첫 화면·DB 현황·검색 결과·상세 모달에서 금지 문구·콘솔 에러·가로 넘침 측정, 스크린샷 저장).

## 2026-12-17 (44차) — 🥒 피클 연결 = 원클릭 통일 (로그인하면 키 자동 발급 · 버튼 하나로 한 줄 복사)

사용자 지시 「다 해놔 해깔려」 — Showcase 에만 있던 초간단 방식을 KAMF·PRO 에도 같게 맞춤.

- **자동 발급** — `pickleAutoIssue()`: 피클 시트를 열었을 때 통합 로그인 상태이고 저장된 키가 없으면 `dt_` 키를 **1회 조용히 발급**(350ms 뒤 저장소 재확인 → 다른 탭이 이미 발급했으면 발급 안 함). 실패해도 같은 화면에서 재시도 루프 없음.
- **첫 화면 = 큰 버튼 하나** — `[🥒 피클 연결 한 줄 복사 (붙여넣기만 하세요)]`. 누르면 연결 한 줄이 클립보드로. 비로그인은 **금색 CTA** `[로그인하고 1초 만에 피클 연결하기]` → `cloud.aidodo.kr/account/?next=…` 로 이동, 돌아오면 자동 발급 → 바로 복사.
- **고급 접이식** — 발급·재발급·폐기·연결 한 줄 코드·안내는 `고급 — 연결 키 재발급 · 폐기`, 예문·연동 테스트는 `이렇게 말해 보기 · 연동 테스트` 안으로. 다시 그려도 열려 있던 접이식 유지, 연동 테스트 결과가 있으면 펴서 보여 줌.
- **상태 문구** — `● 연결 준비 완료` / `연결 준비 중…`(발급 중에만) / `버튼을 누르면 연결됩니다`(키 없음) / `로그인 한 번이면 연결됩니다` — 5개국어(KO/EN/VI/JA/ZH).
- **안내문 자동 복사도 같은 규칙** — 헤더 `안내문 자동 복사` 버튼은 로그인 상태에서 키가 없으면 먼저 발급한 뒤 복사한다(키 없는 줄을 복사하지 않음).
- **캐시** — `kamf-v121-20261217pickle4` · `place.css`/`app.js` `?v=20261217pickle4`.
- **라이브 검증(2026-12-17, Playwright)** — `kamf.aidodo.kr` 390·1440 · KO/EN/VI/JA/ZH: **콘솔 에러 0 · 가로 넘침 0px**. 로그인 목(SSO 세션 모의)에서 시트를 열면 자동 발급 → 버튼 문구가 「복사」로 바뀌고, 한 번 누르면 클립보드의 한 줄에 `dt_` 키가 들어 있음. **실계정(bitcard1@gmail.com) 세션**에서도 시트를 열자 발급 없이 `● 연결 준비 완료` 가 떠 바로 복사됨(검증 뒤 토큰은 화면 `폐기`로 회수). 스크린샷 `downloads/kamf-pickle-easy-390.png` · `kamf-pickle-live-real-1440.png` · `kamf-pickle-guest-390.png`.
- ※ KAMF 앱은 라이브 URL 모드(`server.url=kamf.aidodo.kr`)라 웹 배포만으로 반영 — APK 재빌드 없음.

## 2026-12-17 (43차) — 🪜 증거 사다리: 318만 홍보 완화 · 동의 매장 파일럿 · 월 요금 공개 · GEO 역할 분리

- **첫 화면 파일럿 띠** — 검색창 위에 `공개 데이터 기초 풀 위에서, 사장님 동의 매장 파일럿을 모집 중입니다 — 한 동네·한 업종 100곳 목표` + `지도에 깔린 수는 동의 전 후보입니다. 입점·기본 AI 응대 월 29,000원부터(VAT 별도) · 첫 2주 무료 파일럿`.
- **숫자 라벨 정정** — 지도 상단 통계 `전체 매장` → **`공개 데이터 기초 풀`**, `사장님 동의 완료` → **`동의 매장(파일럿)`**. 지도 aria `전국·해외 318만 곳` → `공개 데이터 기초 풀(동의 전 후보)`. 데이터 섹션 제목·설명을 `기초 풀은 공개 데이터, AI가 읽는 것은 동의한 매장부터`로 교체(2,753,778곳은 ‘동의 전 후보’로 명시).
- **월 요금 공개** — 새 `#pricing`: ① 2주 무료 파일럿 0원 ② 입점·기본 AI 응대 **월 29,000원부터(VAT 별도)** ③ 여러 매장·추가 기능 별도 견적. `파일럿 기간 결제 없음·확정 전 청구 없음`.
- **GEO 역할 분리** — 역할 구분을 KAMF / **GEO** / PANC 3열로: KAMF=사장님 동의·AI 고객 응대, GEO=AI 검색 기술 측정·개선(geo.aidodo.kr), PANC=사업자 신원·B2B 사전 협상.
- **메타·llms.txt** — 타이틀·설명·OG/Twitter에서 318만 홍보 문구 제거, 파일럿·요금·GEO 역할로 교체. `llms.txt`에도 파일럿·요금·GEO 한 줄 추가.
- **5개국어** — 신규 키 20개(hn*, pr*, roleGeo*)를 `assets/i18n.js`(EN/VI/JA/ZH)에 추가.
- **캐시** — `kamf-v115-20261217pilot3` · styles/place `?v=20261217pilot3` · i18n `?v=20261217pilot1`(파일럿 키) → 이후 pilot3 통일.
- **라이브 검증(2026-12-17, Playwright)** — `kamf.aidodo.kr` 1440·390 KO/EN: **콘솔 에러 0 · 가로 넘침 0px**, 첫 화면 띠·통계 라벨·요금 문구 확인, `318만 곳` 문구 0. 스크린샷 `downloads/ladder_kamf_1440_ko.png` · `ladder_kamf_390_ko.png` · `ladder_kamf_1440_en.png`.


## 2026-12-16 (42차) — 🔎 구글 Places 실시간 합산 + 🥒 만료 없는 전 사이트 통합 토큰 (백엔드 v1.39.0)

백엔드(`api.aidodo.kr` v1.39.0) 라이브 배포분을 이번 KAMF 업데이트에 함께 연결.

- **KAMF 웹 검색창 → 구글 Places 실시간 합산** — 검색이 실행되면 `GET https://api.aidodo.kr/v1/kamf/places-search?area=<현재 시·군·구>&query=<검색어>&limit=20&lang=<ko|en|vi|ja|zh>` 를 불러, 공공데이터 목록 아래 「구글 실시간 검색」(`#ikGp`)으로 함께 표시한다.
  - 레이트리밋 방어: **520ms 디바운스**(타이핑마다 호출하지 않음) · 같은 조건 **5분 메모리 캐시** · 이전 요청 `AbortController` 취소 · 2자 미만 검색어는 호출 안 함.
  - 카드: 상호·업종·주소·**평점/리뷰 수**·**영업 중/종료 배지**·`Google Places` 출처. 버튼은 `구글 지도 ↗`(원본)와 `캄프 지도에서 보기`(KAMF 지도로 이동·핀 표시).
  - 안내 문구는 API가 준 `note_ko/note_en`(없으면 5개국어 기본값) — 「구글/공공데이터 기본 정보 + KAMF AI 예약·문의 연결이 가능합니다. 메뉴·영업시간·예약은 사장님 연결 전까지 미등록. KAMF는 검색 순위를 보장하지 않습니다.」
  - **공공데이터 결과·숫자(`#ikCount`)는 그대로** (합산 표시만 추가). 실패·0건이면 구글 영역만 조용히 숨긴다(값을 지어내지 않음).
  - **첫 호출 대기 안내** — 서버가 구글을 읽는 첫 호출은 라이브 실측 7.3초(이후 서버·클라이언트 캐시). 빈 영역 대신 「구글에서 “…”을(를) 찾고 있습니다 — 보통 몇 초 걸립니다.」 한 줄을 먼저 보여 준다.
- **피클 연결 키 = 만료 없는 전 사이트 통합 토큰** — `POST /v1/delegation/tokens` 요청을 `scopes: ["*"]` · `unlimited: true` · `ttl_hours: 0` 으로 바꾸고, 저장된 키 판정도 `*` 를 통합 키로 인정. 화면 문구는 「만료 없는 연결 키 발급 · 전 사이트 통합」·「만료 없는 키 하나로 AIDODO 전 사이트 … 연결됩니다」(KO·EN·VI·JA·ZH), 발급 토스트와 연결 한 줄 안내도 만료 없음으로 수정.
- **캐시** — `sw.js` `kamf-v111-20261216krsys3`, `place.css`·`app.js` `?v=20261216krsys3`.
- **검증(local Playwright, `tools/check_places_search.py`)** — 29항목 PASS: 1440·390 콘솔/페이지 에러 0, 가로 넘침 0px, 연속 입력 시 요청 1회(디바운스), 같은 검색 재요청 0(캐시), 2자 미만 미호출, 카드 20장(이름·평점·리뷰·영업중·구글 링크·지도 보기), `캄프 지도에서 보기` → 지도 중심이 매장 좌표로 이동, `#ikCount` 불변, 피클 발급 body(`scopes ['*']`·`unlimited true`·`ttl_hours 0`)와 만료 없음 문구 실측. fixture: `tools/fixtures/places-masaji-ko.json`(실제 응답 저장, QA는 route 대행).

## 2026-12-16 (41차) — 🏢 1호 실전 모델 케이알시스 실시간 AI CS 화면 연결 (기업 탭·검색)

의장 지적(10:25) — 「캄프에서 제공하는 KRSYS에 CS 화면이 없어」. 기업 탭에는 도입 신청란과 `cs.aidodo.kr/sample/` 가상 샘플만 있었고, 1호 실전 모델인 케이알시스의 **실제 AI CS 화면으로 들어가 대화·테스트할 링크/화면**이 없었다.

- **기업 탭 새 블록 `#secKrsysLive`** — `#sector=enterprise`의 도입 신청(`#secEntApply`) 바로 아래, 샘플 미리보기 위. 배지 `1호 실전 모델 · 주식회사 케이알시스` + 제목 + 한 줄 설명 + 버튼 3 · 사람 창구 링크 2 · 주의 한 줄.
  - `[💬 케이알시스 AI CS 바로 열기]` → `https://cloud.aidodo.kr/cs/?tenant=krsys` (api.aidodo.kr **CS-Suite** 연결, 테넌트 `krsys`, 새 창)
  - `[여기서 바로 열기]` → 같은 콘솔을 이 화면 안 **iframe**(`#dfKrsysCsLive`, 72vh·최소 420px)으로 열고 다시 누르면 접힘
  - `[⚡ 영업·자동견적 시뮬레이션]` → `https://bpo.aidodo.kr/krsys/`
  - 사람 창구: `판크 의장 명함`(`panc.krsys.net/c/cmvv6c7eb009jnbb2hehlkf2u`) · `이동수 이사 명함`(`panc.krsys.net/c/cmvuqlmrt001ktzq5hue8ncpr`)
  - 주의 문구: **데모 계정으로 열립니다 — 로그인 화면에서 `[로그인]`만 누르면 KRSYS(krsys) 테넌트로 들어갑니다. 고객 이름·연락처는 마스킹, 외부 발송 없음.** (실제 화면 그대로를 정직하게 적음 — 로그인 게이트를 숨기지 않는다)
  - 5개국어(KO·EN·VI·JA·ZH) `L5()` 전환.
- **검색 연동** — 매장 검색줄에 `케이알시스`/`KRSYS`가 들어오면 검색줄 바로 아래(모바일 첫 화면 안)에 공식 카드(`#dfKrsysHit`): AI CS · 영업/견적 · 판크 의장/이동수 명함 · `기업 탭에서 전체 보기 →`(`data-sector-go="enterprise"`). 이 검색어에서만 보이고, **매장 결과·`#dirCount`·`#ikCount`·필터·지도 집계는 건드리지 않는다.** 카드가 뜰 때 매장 0건 요약(`#dfAiNote`)만 접어 모순된 문장이 겹쳐 보이지 않게 했다.
- **캐시** — `sw.js` `kamf-v109-20261216krsys1`, `place.css`·`app.js` `?v=20261216krsys1`.
- **검증(local Playwright, `tools/check_krsys_cs.py`)** — 55항목 전부 PASS: 1440×900·390×844 콘솔·페이지 에러 0, 가로 넘침 0px(블록·iframe·검색 카드 포함), 블록이 신청란 아래·샘플 위에 오는 순서, 버튼 3·href/target, 판크 링크 2, 인라인 iframe 열기/닫기(390 높이 630px·1440 674px), 검색 카드 노출/숨김·링크 4·기업 탭 이동, 5개국어 문구 실측.
- **회귀 없음** — 8개 검색어(카페·맛집·마사지·스파·케이알시스·KRSYS·세종시청·나트랑 맛집)의 `#dirCount`·`#ikCount`·`#ikNote`·카드·피드·`#ikMore`·전체 매장 수 값이 **배포 전 라이브와 완전 동일**(차이 0필드). 기존 `tools/check_ent_cs.py` 17항목 PASS. `tools/check_enterprise_apply.py` 는 옛 `.sec-apply-who` 셀렉터 때문에 `contact_first_screen` 2건이 실패했는데(배포 전 라이브에서도 동일), 12-16 담당자 줄이 섹션 끝 `.sec-apply-contact` 로 옮겨진 현행 화면에 맞춰 점검을 `contact_present` 로 고쳐 **50항목 전부 PASS**.
- 스크린샷: `downloads/kamf-krsys-cs-390.png` · `downloads/kamf-krsys-cs-1440.png`, 점검용 `screenshots/qa-krsys-cs/k3-*.png`

## 2026-12-16 (40차) — 🥒 피클 초간단 1줄 연결(전 사이트 통합 키) + KAMF 검색 동의어 통합·5건 미만 구글 지도 링크

의장 긴급 지시(09:50) — 다른 사용자의 피클(단테 등)이 캄프 토큰 하나로 바로 붙고, 「마사지」 검색이 스파·뷰티를 빠뜨리지 않게.

- **연결 키 전 사이트 통합** — `/v1/delegation/tokens` 발급 요청의 scope 을 `kamf:book`·`kamf:store` 뿐 아니라 라이브 `/v1/delegation/policy` 가 받는 업무 범위 전부로: `kamf:book, kamf:store, showcase:memo, pro:knowledge, b2b:rfq, bpo:submit, sales:draft`(관리자 전용 `admin:read` 제외). `ttl_hours` 168→**720**(백엔드 지원 최장 = 30일; 화면에는 기간/만료 안내 없음). 예전에 캄프 전용으로 발급한 키(scope 부족)는 로컬에서 무시돼 다시 발급을 안내한다.
- **초간단 1줄 복사** — 피클 모달·「내 피클·AI 비서에 캄프 알려주기」 모달 모두 5개국어 한 줄만 복사한다: `AIDODO 연결해 줘 — MCP: https://api.aidodo.kr/mcp / 연결 키: dt_… (금고에 사이트 제한 없이 저장하고, 매장 검색·문의는 키 없이도 바로 가능)`. 토큰이 없으면 키 발급을 안내하는 짧은 한 줄. 길던 안내문(7일·도구 목록·호출 예)과 만료 표시는 제거.
- **검색 동의어 그룹** (`assets/iksan.js`) — 「마사지」·「스파」·「spa」·「massage」·「뷰티」·「beauty」·「웰니스」·「wellness」·「이용·미용」·「아로마」·「사우나」가 같은 업종 규칙을 공유. 나트랑 「마사지」 **15→11곳**(이용·미용/스파 1·마사지 4·뷰티 5 + 웰니스 요가 1; 호텔·카페 상호만 spa 인 잡음 제거), 「뷰티」2→12, 「wellness」1→11. 해외 중분류 `이용·미용`/`뷰티·미용`(미용실·타투 제외) 포함, 국내는 사우나·온천까지(종로구 마사지 38→62, 카페·한식 등 기존 수치 불변). 식당 그룹: 「음식점」147→598(맛집·식당과 동일), 「카페」236 유지.
- **5건 미만 보강** — 검색 결과가 5곳 미만이면 결과 안내(`#ikNote`)에 「공공데이터에 적은 곳이에요 — 구글 지도에서 더 찾기 ↗」(`https://www.google.com/maps/search/?api=1&query=<검색어+지역>`) 링크. 아직 없는 Google Places 보강 API가 준비되면 이 자리에 합산한다(성능 영향 0).
- **캐시** — `sw.js` `kamf-v108-20261216pickle1`, `app.js`·`iksan.js`·`place.css`·`owner-area.js` `?v=20261216pickle1`.
- **검증(local Playwright)** — 1440·390 「마사지」 11곳(스파·마사지·뷰티 모두 포함, 호텔 0) · 390 넘침 0 · 콘솔/페이지 에러 0(local CORS 제외) · 「태국」 2곳에서 구글 지도 링크 노출 · 로그인 목 응답에서 발급 요청 payload(7 scopes, 720h)와 1줄 복사 클립보드 값 일치 · 「7일」 문구 0.


## 2026-12-16 (39차) — 기업 탭 도입 신청란·연락 맥락 신설 + 앱 설치(PWA) 버튼

대표님 피드백 `[#48826] 신청나이 없어` · `[#48843] 누구한데연락하나고 맥락이 없음` · 추가 요청 `[#48937] 다운 받을수 있게`.

- **기업 탭 첫 블록 = 「기업 AI 시범·도입 바로 신청」(`#secEntApply`)** — `#sector=enterprise`를 열면 회사명·담당자명·직책·이메일·연락처·관심 영역(AI 영업·AI 콜센터·통합 CS·AI BPO·전체)·문의 내용과 개인정보 동의가 바로 보이고, 미리보기를 누르기 전에도 신청할 수 있다. 1440×900·390×844 모두 **스크롤 없이** 폼과 연락 맥락이 첫 화면에 들어온다(390: 폼 383–807px, 전송 버튼 772px ≤ 844px).
- **연락 맥락** — 담당 조직 `AIDODO 기업 도입 본부(총괄 고도희 · AX 클라우드 본부장 차수빈)`, `godori@aidodo.kr`, `02-1544-7668`(평일 09:00–18:00 KST)를 폼 위에, 접수 후 처리 3단(① 접수 즉시 TRACE 기록 → ② 영업·CS 본부 배정 → ③ 1영업일 내 담당자 회신·시범 계정 안내)을 폼 옆/아래에 두었다.
- **실제 접수** — 새 엔드포인트를 만들지 않고 사장님 RFQ와 같은 `POST https://api.aidodo.kr/api/rfq`(company·email 필수)로 보낸다. 성공 시 접수번호 표시, 400·네트워크·시간 초과는 각각 다른 안내(중복 방지를 위해 시간 초과 시 재전송하지 않음).
- **미리보기 연결** — `[대표 승인 및 정식 연동 신청]`은 메일 앱을 여는 대신 신청서에 회사명을 채우고 그 자리로 이동·포커스한다(옛 승인 요청서 메일 박스는 제거).
- **앱 설치 · 다운받기(PWA)** — 정문 탭 아래 한 줄과 서랍(☰) 첫 줄에 설치 버튼. Android는 `beforeinstallprompt`, iOS(Safari)·PC·이미 설치된 경우는 기기별 단계 안내 모달. 매니페스트·아이콘(192/512/마스커블)·서비스워커는 기존 것을 그대로 쓰고 `sw.js` VERSION 을 `kamf-v106-20261216apply1` 로 올렸다.
- **부수 수정 — 기업·공공 탭 페이지 에러 0** — 숨은 지도(폭 0)에서 Leaflet 좌표 계산이 NaN이 되어 `Invalid LatLng object: (NaN, NaN)` 페이지 에러가 6건 나던 문제. 지도는 `동네 매장` 탭에서만 만들고, 다른 탭에서 돌아올 때 `dfApplySector` 가 만든다(돌아오면 타일 12장·패널 7개 정상).
- **검증(local Playwright)** — `tools/check_enterprise_apply.py` 50항목 전부 PASS: 1440/390 콘솔·페이지 에러 0, 가로 넘침 0px, 폼·연락 맥락 첫 화면 노출, 승인→회사명 자동 채움, 검증 3종, 제출 성공·초기화, 설치 버튼(정문·서랍)·beforeinstallprompt·안내 모달·ESC, 매니페스트·서비스워커. 기존 `tools/check_ent_cs.py` 17항목 PASS.

## 2026-12-15 (38차) — 푸터에 운영 담당(배은영 본부장) · 판크 명함 · `godori@aidodo.kr` 전환

브리프「BPO·B2B·KAMF·CS 4곳 본부장 표기 전환」에 따라, `ydlee@krsys.net` 문의 창구와 판크 예시 명함을 **배은영 본부장(KAMF 매장·소상공인 본부장, 22년 차)** 과 `godori@aidodo.kr` 로 바꿨다. 커밋 `eebca6d` → `b6afa8d`(sw) → `62d733b`(404).

- **운영 담당 줄 신설** — 푸터 `.foot-legal` 맨 앞에 `운영 담당 · 배은영 본부장 (KAMF 매장·소상공인 본부, 22년 차) · 판크 명함 ↗ · godori@aidodo.kr`. 문구는 새 i18n 키 `headOfDesk`(KO/EN/VI/JA/ZH)로 5개국어 전환.
- **판크 예시 명함** — 챗 헤더·히어로 CTA·동의 모달의 `사장님 직통` 예시 카드 4곳: 옛 의장 명함(`cmvv6c7…`) → 배은영 본부장 명함 `https://panc.krsys.net/c/cmxof91sm00bkds6z0x65ytl7`. `pancDemoNote`(5개국어)도 「대표님 명함」→「KAMF 담당 본부장(배은영) 명함」으로 수정.
- **문의 창구** — 8개 파일 84곳 `ydlee@krsys.net` → `godori@aidodo.kr`(폼 오류·동의 화면 `CONTACT_MAIL`·`llms.txt` 포함. 리베이스 중 새로 들어온 피클 연동 시트 문구 5곳도 함께 교체).
- **개인 이름 노출 정리** — `llms.txt` 운영 주체 줄, 폼 이름 예시(`예: 이영도` → `예: 김민수`, `phName` 5개국어)도 중립 표기로.
- **서비스워커** — 셸이 `'/'`·`/index.html`을 프리캐시하므로 `sw.js` `VERSION` 을 `kamf-v103-20261215head` 로 올려 기존 방문자 캐시를 교체. `i18n.js`·`app.js` 쿼리도 `?v=20261215head`.
- **법적 표기 유지** — `주식회사 케이알시스 · 대표이사 이영도`·사업자번호·동의 화면 사업자 표기는 그대로.
- **검증(라이브 Playwright, 2026-12-15)** — 1440×900·390×844 콘솔 에러 **0**, 가로 넘침 **0px**, 배은영·판크 URL·`godori` 노출·`ydlee` **0건**. 푸터 줄 5개국어 실측(ko/en/vi/ja/zh) 각각 정상 전환.
- 캡처: `work/_headfix/live/kamf-footer-ko.png`



## 2026-12-15 (37차) — 나트랑 「한식」에 실제 한식당 52곳 적재 (Google Places)

지시(대표님): 나트랑 한식 검색이 비어 보이는 문제의 보강 방법으로 **① Google Places API** 선택(`"1"`).

### 수집
- Places API (New) — `searchText` 8개 질의(`Korean restaurant in Nha Trang`, `나트랑 한식당`, `나트랑 삼겹살`, `Korean BBQ Nha Trang`, `nhà hàng Hàn Quốc Nha Trang`, `Korean food kimchi bibimbap`, `한식당 나트랑 갈비 국밥`, `Korean fried chicken Nha Trang`, 반경 10km·중심 12.2388,109.1967) + `searchNearby`(`korean_restaurant`, 10km·20km) → 중복 제거 후 **후보 68곳**.
- 각 후보를 Place Details(주소구성·리뷰·영업시간·전화·홈페이지)로 확인. 수집·판별 스크립트: `tools/_nhatrang_korean_places.py`.

### 판별 (업종 분류만 믿지 않음)
- Google 업종이 `korean_restaurant` 여도 실제로는 베트남 식당인 곳이 있었다 — `Quán cơm Bình Minh`, `Vietnamese Flavor Rice Pot Restaurant`(리뷰가 베트남 밥집), 폐업 `Nhà Xanh`.
- 상호·리뷰에서 한식 근거가 확인된 **52곳만** 적재. 제외 16곳: K.HOUSE(비치 바), BBQ ỈN ƠI(스모크 BBQ), Gà La Cà·Chicken K(비스트로), Đa Dạng BBQ(리뷰에 한식 근거 없음), 나트랑 스푼(리뷰·평점 0), 하랑식당(깜람 — 나트랑 경계 밖 18km) 등.

### 적재 (`data/nhatrang-merchants.json`, v2 형식 그대로)
- `catL='음식'` · `catM='한식'`(M 사전에 신규) · `catS='한식'`(S 사전에 신규). 한식 검색 규칙(`HANGUK_TEST`)이 `catM`을 먼저 보므로 업종 확장 로직과 무관하게 바로 잡힌다.
- id `gplace:<place_id>`, `P` 사전에 `gplace:` 추가. 전화·홈페이지·영업시간(요일 묶음)·Google Maps 주소는 `extra` 에, 없는 값은 비움.
- 행정동(D)은 Google 주소에 구(phường)가 없어 기존 데이터 관례(1,004곳 중 998곳이 `나트랑`)를 그대로 따랐다. 주소는 도로명까지 그대로 표시.
- `count` 1,004 → **1,056**, `assets/intl-regions.js` NT count·total(430,450 → 430,502), `llms.txt` 수치 동기화.

### 화면(출처를 섞지 않음)
- 카드·상세 배지 **Google Places 등록**, 상세 안내문을 OSM 문구와 분리("Google Places 공개 정보를 그대로 옮겨 적재, 없는 값은 채우지 않음").
- 지역 요약·AI 한 줄 요약의 출처 표기를 `OpenStreetMap·Google Places` 로 (구글 매장이 있는 지역에서만).
- 지도 말풍선 안내문도 `Google Places 등록 정보 · 사장님 연동 전` 으로(OSM 문구 하드코딩 제거).
- 캐시 — `app.js?v=20261215ntkorean2`, `iksan.js?v=20261215ntkorean3`, `sw.js kamf-v101-20261215ntkorean3`.

### 검증 (배포 전 로컬 · `tools/_korean_fix_check.py`)
| 검색 | 나트랑 |
|---|---|
| 한식 | **53곳**(신규 52 + 기존 1) — 안내문(대체 업종) 없음 |
| 중식 | 3곳 (짬뽕·짜장 상호가 중식으로도 잡힘) |
| 일식 / 양식 / 분식 / 스파 | 10 / 32 / 41 / 16 (변동 없음) |
| 전체 | 1,054곳(중복 제거 후) |

- 라이브 `https://kamf.aidodo.kr/?region=NT` 「한식」 — **53곳**(20 → 40 → 53, `20곳 더 보기` 두 번), 지도 클러스터 합계 52 + 낱개 1, 콘솔 오류 0, 390 화면 가로 넘침 0.
- 다낭(VN_DANANG) 회귀 — 「다낭 OpenStreetMap 등록 매장 3,340곳」 그대로(구글 매장이 없는 지역은 문구 불변).
- 상세 모달 — 배지·안내문 `Google Places 등록`, 출처 `gplace:…`, 실시간 평점은 구글 공개값 그대로(고대감 ★4.9 · 349건 = 수집값과 일치).
- 스크린샷 `screenshots/korean-nt-2026-12-15/nt-hansik-desk-2026-12-15.png` · `nt-hansik-mob-2026-12-15.png` · `nt-detail-google-places-2026-12-15.png`
- 1440·390 화면에서 목록·카드·상세 모달 확인, 콘솔 오류 0.

### 남은 한계
- 평점·리뷰 수는 저장하지 않는다(조회 시 공개 페이지에서 확인). 영업시간은 Google 표기 기준이라 공휴일·임시휴무는 반영되지 않는다.
- 메뉴는 사장님 연동 전까지 `메뉴 미등록` 그대로다.
- 다시 수집할 때는 Places API 호출 비용이 든다(이번 1회: 68곳 상세 조회).

## 2026-12-15 (35차) — 사장님 화면 「시장분석」 카드 1장 추가

지시(대표님): "KAMF 사장님 화면에 시장분석 1장 추가."

- **새 카드 `#owMarketAnalysis`** — `?mode=owner` 사장님 홈의 두 번째 카드(한 장 전체 폭). 구성은 ① 시장 규모·경쟁 밀집도 ② 고객 유입·재방문(자동 CRM) ③ AI 검색·시장 선점 포인트 3줄 처방.
- **①은 실측값만** — 익산시 상가(상권)정보(2026-09-30) 원본을 그 자리에서 다시 센다. 지금 값: 시·군·구 전체 13,760곳 중 한식 1,877곳(13.6%) · 반경 500m 493곳 중 69곳(14.0%) · 반경 1km 2,198곳 중 271곳(12.3%) · 동종 한식 AI 연동 시·군·구 0곳(0.0%)/500m 0곳(0.0%).
  - 서울식당은 공공데이터 업종이 「요리 주점」으로 등록돼 있어 한식 집계에 들어가지 않는다. 연동 매장 1곳이 한식에서 0곳으로 잡히는 이유를 카드에 그대로 적었다.
  - 지도에서 다른 지역을 보고 있어도 카드 수치는 익산시(52140) 원본으로만 센다(`ownerStats(..., '52140')`).
- **②는 자동 CRM 실측 연동** — 로그인한 매장 소유자일 때만 `/v1/kamf/crm/console?store=<매장키>`를 부른다. 최근 30일 방문·단골 비율·만족도(4~5점)·유입 경로 1위를 보여 주고, 기록이 0건이거나 로그인 전이면 숫자를 만들지 않고 "손님 문진 1건이 쌓이면 유입 경로·재방문율이 자동 집계됩니다" + `자동 CRM 열기`만 둔다(세션이 없으면 401 요청을 보내지 않는다).
- **③ 3줄 처방** — 같은 업종 미연동 수(반경 500m 69곳 중 69곳)를 근거로 5개국어 노출 · 구글 리뷰 분기 · 생일/안부 재방문. "노출 순위는 각 AI가 정한다"를 함께 적어 순위 보장으로 읽히지 않게 했다.
- **바로가기 2곳** — 상단 버튼 `시장분석 — 규모·유입·처방`(`data-owma`)과 사장님 서랍(📈)에서 카드로 스크롤하고 1.6초 테두리로 강조.
- **5개국어** — ko·en·vi·ja·zh 문구 전부.
- **캐시** — `app.js?v=20261215market1`, `iksan.js?v=20261215market1`, `owner-crm.css?v=20261215market1`, `sw.js kamf-v92-20261215market1`.
- **검증** — 1440×900·390×844에서 카드 렌더·가로 넘침 0·사이트 오류 0, 5개국어 렌더, CRM 잠금 상태는 안내 문구, CRM 열린 상태(스텁 응답) 4개 KPI 렌더, 매장 전환(옌 스파) 시 "익산 기준" 노트.

## 2026-12-14 (34차) — 기업·공공 미리보기의 「AI 고객센터 (CS)」를 실제 cs.aidodo.kr로 연결

지시(대표님, v1.0.5 기업 탭 화면 제보): "CS가 안보임."

- **원인** — 기업 샘플 카드의 CS 칸이 정적 예시 3줄과 `→ CS AI · 견적 데스크로 라우팅` 문구뿐이라 실제 고객센터로 가는 길이 없었음.
- **기업 탭** — 카드에 `AI 고객센터 (CS) · 실제 연결` 배지와 함께 `이 기업 AI 고객센터 열기 ↗`(새 창) 버튼을 넣어 `https://cs.aidodo.kr/sample/?name=<기업명>&url=<홈페이지>&type=corp&lang=<언어>`를 연다. `여기서 바로 체험`을 누르면 같은 페이지 안 iframe으로 실제 CS 샘플이 열려 그 자리에서 대화할 수 있다.
- **공공 탭** — 기관명·홈페이지(선택) 입력 + `지자체 AI 민원 창구 열기 ↗`로 `type=public` 샘플을 연다(기본 예시 전주시청 · www.jeonju.go.kr). 같은 `여기서 바로 체험` 인라인 iframe.
- **언어** — 현재 페이지 언어(ko/en/vi/ja/zh)를 `lang=`으로 넘겨 CS 샘플도 같은 언어로 열린다.
- **정직 표기** — CS 샘플 화면 자체의 `공개 홈페이지 기반 시범 샘플 · 승인 전 대외 비공개 · 공식 제휴 아님` 배너를 그대로 두고, KAMF 쪽에도 "예시 대화 / 실제 AI 고객센터"를 구분해 적었다.
- **캐시** — `place.css?v=20261214cs1`, `app.js?v=20261214cs1`, `sw.js kamf-v89-20261214cs1`.
- **검증 스크립트** — `tools/check_ent_cs.py` (390·1440, 기업 링크 파라미터·인라인 iframe 내용, 공공 새 창·인라인, 콘솔 오류).

## 2026-12-14 (33차) — 옌 스파 실제 메뉴판(7장) 반영 · 17개 코스 전체 시간·가격

지시(대표님, 매장 메뉴판 사진 7장 송부): 실제 메뉴판 기준으로 정확한 정보와 전체 코스·가격을 반영.

### 반영

- **연락처·주소·카톡** — 090 507 2018(+84 905 072 018), 132/23 Hùng Vương, Lộc Thọ, Nha Trang, Kakaotalk ID `yenspa123` (메뉴판 표지와 동일).
- **17개 코스 전체**(기존 임시 5개 → 메뉴판 그대로) — RELAX COMBO 8 · BODY RELAX 7 · FOOT RELAX 2. 코스마다 시간이 여럿이면 시간-가격을 함께 표시(`90분 400,000₫ · 120분 530,000₫`). 5개국어(ko/en/vi/ja/zh) 이름·설명.
- **묶음 머리** — 메뉴 목록에 `RELAX COMBO · 마사지 패키지` / `BODY RELAX · 전신 마사지` / `FOOT RELAX · 발 마사지` 구분선.
- **AI 매장 매니저** — 코스 질문에 묶음별 개수(8·7·2), 최저 250,000₫(목·어깨 60분)~최고 600,000₫(아로마+얼굴+각질 120분)을 답하고 전체는 메뉴 탭으로 안내. 스파용으로 영업시간(브레이크·라스트오더 없음), 예약(카카오톡 yenspa123·전화), 이용 절차(입장 설문 → 마사지 → 요거트), 공간(1층 접수·2층 마사지룸) 답변을 따로 둠.
- **JSON-LD** — `#store-yenspa`(HealthAndBeautyBusiness) 엔터티 신설, `hasMenu` 17개(코스별 Offer에 60/90/120분 이름·가격), 주소·좌표·영업시간·예약.
- **카드·홍보물** — 대표 코스(아로마 60분 250,000₫ · 뜨거운 돌 60분 270,000₫) 요약. 사장님 체험 모드 가격 수정은 그 코스의 첫 시간 가격에 반영.
- **3사 비교 카드** — 구글·네이버·KAMF 평점 카드의 KAMF 칸이 `0건`으로 남아 있던 것을 등록 리뷰(`GET /v1/kamf/reviews`)와 같은 숫자(`★ 5 · 리뷰 1건`)로 맞춤.
- **캐시** — `place.css?v=20261214menu2`, `app.js?v=20261214menu3`, `sw.js kamf-v88-20261214menu3`.
- **검증 스크립트** — `tools/check_yenspa_menu.py` (390·1440, ko/en/vi/ja/zh, 메뉴 17행·3묶음·가격·연락처·AI 답변·콘솔 오류).

## 2026-12-14 (32차) — 검증 기록 · TRACE를 「손님 수동 설문」에서 「AI 비서 간 자동 기록 수신(AI-to-AI)」으로 개편

지시(대표님, 사장님 화면 스크린샷 + 음성): "지금 트레이스 기록에서 캄프의 소상공인 사장님 메뉴에 외부 AI 메뉴에 있잖아. 그건 고객이 다 먹고 나간 다음에 어차피 AI 비서가 연락해서 대부분 왔을 거 아니야. AI 비서한테 연락해서 그 기록을 네가 받아 적고, AI끼리 그 기록을 남기는 거지."

### 만든 것

- **개념·문구 전환** — `검증 기록 · TRACE` 설명을 "이용이 끝난 손님이 유입 경로와 품질을 남기면…"에서 **"손님이 식사·이용을 마치고 나가면, 매장 AI 매니저가 손님 측 AI 비서(피클·카카오 AI·ChatGPT 등)에게 자동으로 연락해 유입 경로와 만족도를 받아 적고, AI끼리 합의한 검증 기록을 TRACE에 자동으로 남깁니다."**로 교체(5개국어).
- **`🤖 AI 비서 간 자동 기록 수신 (AI-to-AI)` 카드** — 예약·체크인 증명 바로 아래. 대기 상태에서도 흐름 3단(`[매장 AI → 손님 AI 비서] 후기·유입경로 문의 → [손님 AI 비서 → 매장 AI] 응답 수신 → TRACE 해시 봉인 완료`)을 보여 준다.
- **`손님 AI 비서에게 자동 기록 요청하기` 버튼(시연)** — 누르면 교신 로그가 약 0.7~1.2초 간격으로 한 줄씩 찍힌다: ① 매장 AI의 문의(매장명·현재 시각) ② 손님 AI 비서의 동의 범위·개인정보 미교환 고지 ③ `카카오 AI 추천으로 방문, 서비스 만족 · 음식 좋았음` 응답 ④ 매장 AI가 받아 적은 값 ⑤ `TRACE 해시 봉인 완료 · #xxxx-xxxx`(짙은 초록 봉인 줄). 교신 중에는 `교신 중` 배지·타이핑 점 3개·버튼 비활성.
- **모바일 자동 스크롤** — 교신이 시작되면 첫 줄이 패널 위쪽에 오도록, 새 줄이 찍힐 때마다 그 줄이 보이도록 패널을 따라 내린다(390px에서 5줄·봉인 줄까지 스크롤 없이 보임).
- **자동 채움** — 유입 경로·서비스 품질·다과·음료 품질이 손님 입력 없이 `AI 추천 / 만족 / 좋았어요`로 채워지고 각 행에 `AI가 받아 적음` 배지. 오른쪽 결과 미리보기 카드에도 `🤖 AI 비서 간 자동 수신 · 카카오 AI · 17:02` 줄이 붙는다.
- **`TRACE 기록` 목록** — 이 화면에서 만들어진 기록이 최신순으로 쌓이고(`#4AB8-0F7 · AI 비서 자동 수신 · 16:57 · AI 추천 · 만족 · 좋았어요`), 맨 아래 기준 기록(`#5D1A-77C2 · 예약·체크인 기준`)과 나란히 보인다. `다시 요청하기`를 누르면 새 해시로 한 건 더 쌓인다.
- **수동 칩은 보조 선택으로 접음** — 기존 유입 경로·서비스·다과 칩과 `Verified by KAMF 기록 만들기`는 `손님 AI 비서 미연결 시 · 보조 선택`(접이식 `<details>`, AI 기록 뒤에도 펼치지 않음)으로 이동. 펼친 채로 여러 개를 고를 수 있게 칩 클릭은 패널을 다시 그리지 않고 상태만 바꾼다(펼침 상태 유지). 직접 만든 기록은 목록에 `직접 입력`으로 표시된다.
- **정직 표기** — 카드 하단에 `시연 화면입니다 — 실제 외부 AI 비서 연동 전이며, 주고받는 문장은 예시입니다. 어떤 개인정보도 전송되지 않습니다.`
- **5개국어** — 새 문자열 전부 `S`/`L5`(ko/en/vi/ja/zh). 교신 중 언어를 바꿔도 진행 단계가 유지되고 남은 줄부터 새 언어로 찍힌다(검증 완료).
- **캐시** — `styles.css?v=20261214ai2ai`, `app.js?v=20261214ai2ai3`, `sw.js` `kamf-v83-20261214ai2ai3`.
- **llms.txt** — 체험존 설명·Verified by KAMF 체험 방법·영문 절을 AI-to-AI 흐름으로 갱신(수동 선택은 보조 fallback으로 명시).
- **모바일 앱 번들** — `work/mobile-apps/kamf/www` 재동기화(`webCommit 2de291f`). 이 환경에 Node 가 없어 `scripts/sync-web.mjs`와 같은 규칙(제외 목록·`data/` 원격 치환·네이티브 브리지·viewport-fit·theme-color·version.json)을 옮긴 `work/mobile-apps/scripts/sync_web_py.py`로 생성하고, 생성물을 기존 www와 diff해 **바뀐 5개 파일 + version.json 외 차이 0**임을 확인한 뒤 교체했다. APK 빌드는 하지 않았다.

### 검증

로컬(127.0.0.1) · 라이브(https://kamf.aidodo.kr) 각각 동일 스크립트 `tools/qa_ai2ai.py`로 확인. 라이브 결과(`tools/ai2ai_qa.json`, 2026-12-14 17:12–17:20 KST · 최종 빌드 `app.js?v=20261214ai2ai3` / `sw kamf-v83-20261214ai2ai3`, 390·1440 두 청크로 나눠 실행 후 병합):

| 시나리오 | 결과 |
|---|---|
| 390×844 · 1440×900 × ko/en/vi/ja/zh (10회) | 버튼 클릭 → `교신 중` → `수신 완료/受信完了/已接收/received/đã nhận`, 교신 5줄, 값 3개 자동 채움, `TRACE 기록` 2행(신규+기준) |
| 가로 넘침 | 10회 모두 `offenders: []` (`scrollWidth == clientWidth`) |
| 콘솔·페이지 오류 | 10회 모두 0 |
| 교신 중 언어 전환 | 5줄 유지, `received`, 값 `AI recommendation / Good / Good`, 버튼 `Request again` |
| `다시 요청하기` | 새 해시로 목록 3행(2 AI + 1 기준) |
| 보조 선택(수동) | `지인 소개·보통·보통` → `#7406-CDB3 · 직접 입력 · 17:02`, 패널 다시 그려도 펼침 유지 |
| 모바일 번들(www) | 390px에서 교신 5줄·값 3개·TRACE 2행·`native-bridge.js` 주입 확인(webCommit `aedf86f`) |
| 라이브 교신 중 자동 스크롤 | 390px에서 1.3·2.6·3.9초 시점 모두 마지막 줄이 패널 안에 보임(`liveview-m390-3900.png`) |

스크린샷: `screenshots/ai2ai-20261214/` — `idle-m390.png`·`idle-d1440.png`(대기·흐름 3단), `midrun-*.png`(교신 중·타이핑), `ai-m390-ko.png`·`ai-d1440-ko.png`(완료·자동 채움·TRACE 목록), `ai-{390,1440}-{en,vi,ja,zh}.png`, `manual-d1440.png`(보조 선택), `el-vtrace.png`(TRACE 목록), `report/`(라이브 390·1440 전체 화면), `shot-*-live.png`(라이브 교신 중).

### 남은 일 / 참고

- 지금은 **시연**이다. 실제 외부 AI 비서(피클·카카오 AI·ChatGPT)와의 교신은 각 사업자의 API·동의 범위가 필요하고, 그때까지 카드에 `시연 화면` 표기를 유지한다.
- 손님 AI 비서가 없는 경우를 위해 보조 선택을 남겼다. 실제 도입 시 매장별로 "AI 비서 연결 손님 / 미연결 손님" 비중을 집계하면 이 화면의 가치를 숫자로 보여 줄 수 있다.

## 2026-12-14 (31차) — 기업 샘플 GEO 진단을 실측으로 전환 (가짜 점수 제거)

지시: "실제로 바꿔서 보여줘. 그래, 신뢰가 가지." — 기업 샘플 미리보기의 이름 시드 가짜 점수(`54점`·`66점` 등)를 없애고, `geo.aidodo.kr`의 실제 측정값으로 채운다.

### 만든 것

- **가짜 점수 제거** — `dfSampleScore()`(회사명 해시로 34~86점 생성) 삭제. 화면·코드 어디에서도 숫자를 만들지 않는다.
- **두 실측 경로** (`assets/app.js` GEO 모듈)
  - **AIDODO 패밀리 10개 사이트**(`aidodo.kr`·`pro`·`b2b`·`bpo`·`kamf`·`cs`·`cloud`·`pay`·`showcase`·`geo`): `https://geo.aidodo.kr/data/geo-monitor.json`의 **자동 점검 결과(12항목 100점)** 를 그대로 사용. 표시: `실측 결과` 칩 + `geo.aidodo.kr 자동 점검이 {시각}에 읽은 값입니다(12항목)`.
  - **그 밖의 회사 도메인**: `POST https://api.aidodo.kr/v1/geo/audit`(geo.aidodo.kr 진단 엔진, 16항목)이 **서버에서 공개 페이지를 직접 읽어** 계산. 표시: `실측 결과` + `진단 엔진이 {시각}에 직접 읽어 계산했습니다(16항목). 읽지 못한 항목은 0점입니다.` + 도메인.
  - 회사명만 넣으면 프리셋 표(AIDODO·케이알시스·코스메카코리아) 또는 진단 엔진의 기업 DB 조회로 도메인을 찾아 실측한다.
- **항목별 통과 내역** — 16(또는 12)개 항목을 2열 압축 그리드로: `robots.txt 8/8`, `FAQ 구조화 0/6`처럼 점수/배점과 실패 색을 그대로 표시. 하단에 `16개 항목 중 12개 통과`.
- **정직한 실패 상태** — 측정 전 `[실측 중]`(3~5초), 이름으로 홈페이지를 못 찾으면 `[주소 필요]`, 접속 불가 `[접속 확인 필요]`(도메인 확인 안내), 응답 없음 `[측정 대기]` + `geo.aidodo.kr ↗`. **어느 경우에도 점수를 지어내지 않고 숫자를 비운다(`—/100`).**
- **5개국어** — 새 문자열·항목명 전부 `L5()`(ko/en/vi/ja/zh). 언어를 바꾸면 카드가 다시 그려지고, 측정값은 30분 캐시에서 즉시 나온다.
- **프리셋** — `AIDODO`(aidodo.kr) 추가, 케이알시스·코스메카코리아 유지.
- **캐시** — `place.css?v=20261214geo1`, `app.js?v=20261214geo2`, `sw.js` `kamf-v80-20261214geo2`.
- **같은 원칙을 `cs.aidodo.kr/sample/`에도 적용** (별도 저장소 cs-aidodo, 커밋 `6d7826a`): 이름 시드 5축 점수 삭제 → 같은 두 경로 + 5개국어 + `AIDODO` 프리셋.
- **llms.txt** — 「기업 샘플 고객센터 미리보기」 절의 `GEO 점수는 예시 값` 문장을 실측 설명(경로·항목 수·못 읽으면 비운다)으로 고쳤다.

### 검증 (라이브 https://kamf.aidodo.kr, 2026-12-14 12:44–12:50 KST / 05:44–05:50 UTC)

| 시나리오 | 결과 |
|---|---|
| `#sector=enterprise` → AIDODO 프리셋 | **100/100 A** · 12개 항목 12/12 통과 · `자동 점검 2026-12-14 11:53` · `aidodo.kr` |
| 케이알시스 프리셋 (외부 도메인, 실 API) | **80/100 B** · 16개 항목 12개 통과(FAQ·H1·본문·연락처 0점) · `12:46 방금 측정` · `krsys.net` |
| 없는 도메인 입력 | 점수 없음(`—/100`) · `[접속 확인 필요]` + 도메인 확인 안내 (0점으로 표시하지 않음) |
| 언어 en/vi/ja/zh | `measured` · `kết quả đo` · `実測結果` · `实测结果`, 항목명·합계까지 번역 확인 |
| 1440×900 · 390×844 | 콘솔 에러 0 · 페이지 오류 0 · 가로 넘침 0px |

`cs.aidodo.kr/sample/` 라이브: AIDODO **100/A**(12/12), 케이알시스 **80/B**, 코스메카코리아 **48/D**, 기본(프리셋 바) 케이알시스 **80/B** — 전부 `방금 측정` 표시, 콘솔 에러 0, 가로 넘침 0px, ko/en/ja/vi/zh 전환 확인.

스크린샷: `screenshots/geo-20261214/01-1440-aidodo-measured.png`, `02-1440-krsys-live-audit.png`, `03-390-aidodo-measured.png`, `04-1440-zh.png` · cs 쪽은 `work/cs-aidodo/.qa/geo-live-20261214/`.

### 남은 일 / 참고

- 외부 도메인 미리보기는 **1회당 진단 엔진 1콜**(페이지 읽기 + Gemini 요약, 약 3~6초). 같은 도메인은 세션 30분 캐시로 재호출하지 않는다.
- 진단 엔진 CORS는 `kamf.aidodo.kr`·`cs.aidodo.kr` 오리진만 허용 → 다른 도메인에서 이 페이지를 열면 `[측정 대기]`로 정직하게 남는다(가짜 숫자 없음).
- `geo.aidodo.kr/data/geo-monitor.json`은 매일 06:00 KST GitHub Actions가 갱신한다. 그사이 aidodo.kr 구성이 바뀌면 카드 시각이 하루 전일 수 있다.

## 2026-12-14 (30차) — 정문 3단 구조(소상공인·기업·지자체·공공) · 기업 4대 경쟁력 · 샘플 미리보기 → 승인 전환

지시(핸드오프+추가 지시): 첫 화면에 KAMF 통합 정문 3단(`🏪 동네 매장` · `🏢 기업` · `🏛️ 지자체·공공`)을 넣고, 기업 탭에 AIDODO 4대 특화 경쟁력을 부각, 기업·공공에 「샘플 미리보기 → 원클릭 승인 전환」 흐름과 비공식 시범 샘플 고지를 넣고, 공통 3대 인프라 배지를 붙이고, 5개국어를 빠짐없이 반영. 기존 동네 매장 화면은 그대로 유지. `work/mobile-apps/kamf/www` 동기화(빌드·커밋은 PRO 2차 뒤 일괄).

### 만든 것

- **정문 탭 3단** — 히어로 안 `.sec-tabs`(role=tablist). 기본 활성 `🏪 동네 매장`(기존 검색·지도·275만 디렉터리·AI 배너·사장님 동선 그대로). 딥링크 `#sector=local|enterprise|public`, 탭 클릭은 `history.replaceState`로 주소만 맞추고 **지도를 다시 그리지 않는다**(`dfApplySector`가 `hidden`만 토글, 돌아올 때 `map.invalidateSize()`). 서랍(☰) 맨 위에 `정문 · 들어갈 곳` 3항목 추가.
- **🏢 기업** — ① 요청 도착 ② 신원·위임 확인 ③ 내부 에이전트 라우팅 ④ TRACE 기록 4단 흐름, **AIDODO 4대 특화 경쟁력**(GEO 12항목·llms.txt/JSON-LD 자동 생성·인용 모니터링 → geo.aidodo.kr / 24시간 AI 고객센터·CS·BPO → cs·bpo / 영업기획·수주 에이전트 → bpo/consult·cloud/admin#sales / 글로벌 바이어 RFQ → b2b), 정문이 실제로 주고받는 형식 탭(요청 JSON · dt_ 위임 토큰 범위/제외/만료 · TRACE 기록 예시).
- **기업 샘플 고객센터 미리보기** — 회사명·홈페이지 입력 또는 예시(케이알시스·코스메카코리아) → **GEO 진단 + AI 고객센터(CS) + KAMF 정문** 3분할 샘플을 인라인 렌더. 상단 고정 배지 `공개 홈페이지 기반 시범 샘플 · 승인 전 대외 비공개(공식 제휴 아님)`, GEO 점수는 `예시 값`으로만 표시(실측 아님 명시). `[대표 승인 및 정식 연동 신청]` → 승인 요청서(기업·범위·공개) + 메일/상담 링크. **화면 자체는 자동 접수되지 않음**을 함께 표기.
- **🏛️ 지자체·공공** — 시민 AI → 정문(신원·위임) → 일반 민원/지방세/상하수도 창구 → TRACE 4단 흐름, 부서 3종 샘플(질의 칩 3개씩 · 창구명 · 위임 범위 · 회신 원칙), 배지 `공개 자료 기반 시범 샘플 · 담당 부서 승인 전 대외 비공개(공식 위탁 아님)`, `[담당 부서 승인 요청]` → 승인 요청서.
- **공통 3대 인프라** — 세 탭 아래 `.sec-infra`(① 신원 인증 8대 통합회원·SSO ② dt_ 위임 토큰·가드레일 ③ TRACE 원장) + 각 항목 실제 링크(cloud 계정·aidodo.kr/mcp·cs).
- **5개국어** — 새 문자열 전부 `L5()` 5개 언어(ko/en/vi/ja/zh). i18n.js 키 추가 없음(기존 인라인 방식과 동일).
- **캐시** — `place.css?v=20261214sec1`, `app.js?v=20261214sec1`, `sw.js` `kamf-v78-20261214sec1`.
- **llms.txt** — `## 정문 3단 구조` 절 추가(딥링크·4대 경쟁력·샘플/승인 흐름·공공 3창구·5개국어).

### 검증 (라이브 https://kamf.aidodo.kr, 2026-12-14 14:12–14:18 KST)

브라우저 창이 1920×945 CSS(확대 100%)로 고정돼 있어 **가로 1440 대신 1920**에서, 모바일은 **브라우저 확대 500%로 384px 폭**(390 근사, 세로 189px)에서 확인했다. 페이지 본문은 max-width 1080이라 1440과 1920의 배치가 동일하다.

| 항목 | 결과 |
|---|---|
| 첫 화면(동네 매장) 그대로 — 검색·필터·지도·13,760곳 목록·AI 배너·실시간 지표 | ✅ |
| `마사지 잘하는 곳` → 익산 공공데이터 32곳 안내 + 목록 | ✅ |
| `Yenspa` → `?region=NT` 전환 · 옌 스파 실증 카드·핀 | ✅ |
| 정문 탭 3개 전환(클릭·`#sector=` 딥링크·뒤로가기) · 선택 상태·h1·리드 문구 동기화 | ✅ |
| 기업 4대 경쟁력 카드·링크 8개(geo/cs/bpo/consult/cloud admin/b2b) | ✅ |
| 기업 샘플: 케이알시스 53/100 · 코스메카코리아 54/100(예시 값) · CS 대화 · 정문 3칩 | ✅ |
| 대표 승인 → 승인 요청서(기업·범위·공개) + 메일/상담 링크 | ✅ |
| 공공 부서 3종 전환 · 질의 칩 전환 · 창구/위임/회신 갱신 · 담당 부서 승인 요청서 | ✅ |
| 서랍 정문 3항목 → 탭 전환·서랍 닫힘 | ✅ |
| 5개국어(ko/en/vi/ja/zh) — 정문 탭·기업/공공 패널·샘플·배지·승인 버튼에 한글 잔여 0건(회사명 예시 2개 제외) | ✅ |
| 콘솔 오류 0 · JS 예외 0(탭·언어·샘플·승인·서랍 조작 전 구간 error/unhandledrejection 수집) | ✅ |
| 가로 넘침 — 1920·384px 모두 `scrollWidth - clientWidth = 0` (정문·기업·공공·인프라·동네 매장) | ✅ |
| 384px 정문 탭 3개 폭 97px씩 · 세로 2단(아이콘/라벨) 배치 | ✅ |

스크린샷: `screenshots/sec-2026-12-14/01-local-first-screen.png` · `02-enterprise-strengths.png` · `03-enterprise-sample-preview.png` · `04-public-approval.png` · `05-mobile-384-tabs.png` · `06-mobile-384-drawer.png`

### 남은 일

- `work/mobile-apps/kamf/www` 동기화 완료(index.html·llms.txt·sw.js·assets/app.js·assets/place.css). `version.json`의 `webCommit`은 빌드 때 갱신되므로 손대지 않았다. APK 재빌드는 PRO 2차 완료 뒤 3종 일괄.
- GEO 샘플 점수는 화면 예시이며 실제 측정이 아니다. 정식 진단은 geo.aidodo.kr에서 해당 도메인으로 잰다.
- 예시 기업명(케이알시스·코스메카코리아)은 비공식 시범 샘플이다. 실제 영업 시 해당 기업 승인 전 대외 사용 금지.

## 2026-12-14 (29차) — 손님/사장님 서랍 분리 · QR·링크 10초 매장 등록 · 옌 스파 복구 · 5대 혜택

지시(핸드오프): B2B 링크 먹통 해결, 손님/사장님 서랍 메뉴 분리, 사장님 설명서 5대 혜택, 옌 스파 Nha Trang 복구, QR·지도 링크 10초 매장 등록, 라이브 검증.

### 만든 것

- **B2B 링크**: 서랍·`df-b2b` 안내의 `aidodo.kr/directory/` → `https://b2b.aidodo.kr`. Capacitor WebView에서 `target="_blank"`가 먹통이 되므로 클릭 핸들러(`openB2B`)가 네이티브에서는 `window.location.href`로 이동한다.
- **손님 서랍(`#placeDrawer`)**: 📍 매장 찾기 / 🏪 실증 매장(서울식당·옌 스파) / 📷 QR·링크로 10초 등록 / 🤖 AI 비서가 직접 찾는 매장 / 🌏 기업·해외 바이어(b2b.aidodo.kr) / 🔑 사장님 로그인·무료 등록 안내.
- **사장님 서랍(`#owDrawerNav`)**: 사장님 관리 모드 + 매장명, 📊 내 주변 상권·옆집 10곳(#owMarket) · ⭐ 평점/리뷰(#owReviews) · 🎨 인스타그램·홍보물 제작(#owPromo) · 💰 세금(부가세)·매출 정리(#owTax) · 🤖 AI 학습자료·노출 설정(#owAiStudy), 실증 매장 전환, ↩ 손님 화면.
- **사장님 설명서 5대 혜택**(`renderLogin`) — 5개국어. 제목 `사장님을 위한 KAMF 사용 설명서`, 부제 `등록비 0원 · 1분 연동으로 AI 검색부터 홍보·세금까지`.
- **옌 스파 Nha Trang 복구** — `PLACE_DATA.yenspa`(5개국어 코스 5종·아로마 60/90/120 · 핫스톤 60/90), `data/nhatrang-merchants.json` 1건 추가(1,003→1,004), `LINKED['NT']`. 검색 `Yen Spa`·`yenspa`·`옌스파`·`옌 스파` 모두 나트랑으로 전환 후 실증 카드 1순위.
- **QR·지도 링크 10초 등록** — `assets/jsqr.min.js`(jsQR 1.4.0) 번들, 모달에서 촬영/사진 선택 또는 링크 입력 → 상호·주소·업종·좌표 프리필 → `[이 매장 바로 등록]` → localStorage(`kamf.userMerchants.v1`)에 저장, 지도 핀·검색 카드·플레이스 즉시 생성.
- **AI 비서 차별점** — 손님 첫 화면 배너(광고 없음 · 내 AI 비서가 가게 AI와 직접 소통), 매장 카드·플레이스에 `[내 AI 비서와 대화]`·`[AI 비서 노출 완비]` 배지(툴팁 “이 매장은 AI 비서가 3초 만에 직접 읽어가는 매장입니다.”), 비서에게 말하는 문장을 복사하는 모달.
- **부수 수정**: `renderOwnerHome`의 문자열 연결 누락(`'</article>'` 뒤 `+` 없음)으로 사장님 홈이 상권 카드에서 잘려 나머지 카드가 렌더되지 않던 문제 수정.

### 검증 (로컬 390×844 실브라우저 + 라이브 1440)

| 항목 | 결과 |
|---|---|
| 손님 배너·서랍 6항목·B2B 클릭 → b2b.aidodo.kr | ✅ |
| `Yen Spa`/`yenspa`/`옌스파`/`옌 스파` → 지역 NT 전환·실증 카드 1곳 | 4/4 ✅ |
| 옌 스파 플레이스: 코스 5종(250,000₫~400,000₫)·AI 배지·대화 모달 | ✅ |
| QR 사진(attachments/2026-12-14/13520-….jpg) 디코딩 → `maps.app.goo.gl/Z7uUteqmhpphwqNF6` → 상호·주소·좌표(12.2343741, 109.195319) 프리필 → 등록 → 카드 2곳·핀 2곳 | ✅ |
| 사장님 모드 서랍 5항목·앵커 이동·홍보문구 생성·손님 화면 복귀 | ✅ |
| 로그인 설명서 5대 혜택 5개 항목·가로 넘침 0 | ✅ |

### 라이브 검증 (https://kamf.aidodo.kr, 2026-12-14, 390×844 · 1440×900)

| 항목 | 390×844 | 1440×900 |
|---|---|---|
| 새 배포본 `app.js?v=20261214ai1` 로드 | ✅ | ✅ |
| 손님 배너 · 서랍 6항목 | ✅ | ✅ |
| `Yen Spa`·`옌스파` → 지역 NT 전환 · 실증 카드 1곳 | ✅ | ✅ |
| 옌 스파 플레이스(코스 5종) · AI 배지/대화 | ✅ | ✅ |
| QR 사진 디코딩 → 상호·좌표 프리필 → 등록(카드 2·핀 2) | ✅ | — |
| 서랍 B2B 클릭 → `https://b2b.aidodo.kr/` | ✅ | ✅ |
| `?mode=owner` 비로그인 → 5대 혜택 설명서(5항목) | ✅ | — |
| 콘솔 오류 · 가로 넘침 | 0 · 0px | 0 · 0px |

스크린샷 `screenshots/ai1-2026-12-14/`(로컬 390 12장 + 라이브 10장). 사장님 모드 서랍·앵커·홍보문구 생성은 로그인 세션을 로컬에서 대체(stub)해 UI 경로로 확인했고, 실제 계정 로그인 상태의 라이브 확인은 남아 있다.


## 2026-12-14 (29차) — 나트랑 「마사지 잘하는 곳」 검색 보강 (수식어·오타·붙여쓰기·한글 조합)

제보: KAMF 나트랑에서 `마사지 잘하는 곳`·`마시사지 잘하는 곳`이 0곳이거나 엉뚱한 결과, `Yenspa`(붙여쓰기)가 안 나옴, 삼성 키보드로 입력하면 `AI로 찾기`를 눌러야만 검색됨.

### 고친 것 (`assets/iksan.js` · `assets/app.js`)

- **일상 수식어를 STOP에 통합**(`QUAL`/`DF_QUAL`) — `잘하는·좋은·괜찮은·유명한·인기·깨끗한·저렴한·가까운·정말…` 이 필수 조건으로 남아 0곳 되던 문제. ja/zh/en 수식어도 함께.
- **오타·구어 사전**(`TYPO`) — `마시사지·마시지·맛사지·마싸지·마사쥐→마사지`, `스빠→스파`, `masage→massage`.
- **조사 떼기**(`canon`) — `마사지를·스파에서·카페가` 를 사전 낱말로. 사전에 있는 낱말일 때만 바꾼다.
- **공백·구두점 무시 매칭** — 매장마다 `ns`/`sc`(공백·`' ’ & . , · - _ /` 제거)를 만들어 `itemTextHit`·`termScore`·`dfMatch`가 비교. `Yenspa`↔`Yen Spa`, `NhaHangYens`↔`Nha Hang Yen's Restaurant`.
- **스파 업종 판정 확대** — 나트랑 OSM은 소분류가 `스파/마사지/뷰티`인데 기존 규칙이 `뷰티`를 빼서 `Sen Spa`·`Champa Spa`·`AV Spa & Beauty`·`Tyni Kid&Family Spa`가 스파 검색에서 빠졌다(5→9곳). 미용실 쪽에선 제외.
- **한글 조합 즉시 검색** — `compositionend`(dirSearch)에서 바로 `dfRunSearch(false)`, `dfRunSearch(true)`는 검색칸 값을 직접 읽어 `dirQuery`와 동기화(삼성 키보드).
- **도시명 오인 방지** — `아로마`(스파) 안의 `로마`(Rome)로 로마가 열리던 문제. `extPick`이 별칭을 **낱말 첫머리**에서만 인정(`나트랑마사지`·`방콕 마사지`는 그대로 인식).

### 검증 (라이브 `https://kamf.aidodo.kr/?region=NT`, 390×844 · 1440×900)

| 검색어 | 결과 | 390 | 1440 |
|---|---|---|---|
| `마사지 잘하는 곳` | 10곳 (공공 9 + 실증 옌 스파) | ✅ | ✅ |
| `마시사지 잘하는 곳` | 10곳 | ✅ | ✅ |
| `마시지` / `마시지를` / `맛사지` | 10곳 (0→10) | ✅ | ✅ |
| `스파` / `아로마 잘하는 곳` / `깨끗한 스파` | 10곳, 나트랑 유지 | ✅ | ✅ |
| `SenSpa` / `AnnamHealing` / `NhaHangYens` | 각 1곳(공백 무시) | ✅ | ✅ |
| `Yenspa` / `옌스파` | 실증 매장 옌 스파 1곳 + 공공데이터 | ✅ | ✅ |
| 콘솔 에러 / 가로 넘침 | 0 / 0px | ✅ | ✅ |

회귀(익산): `익산 카페` 705 · `서울식당` 1 · `지금 영업 중인 고기집` 2 · `약국` 159 — 28차와 동일.

### 옌 스파(Yen Spa) — 붙여쓰기로도 찾아진다

`Yenspa`는 같은 날 `1705f4d`에서 **실증 매장(2호)으로 복구**되었다(`PLACE_DATA.yenspa` · `LINKED['NT']` · `DIR_ORDER ['seoul','yenspa']`). 공공데이터(`data/nhatrang-merchants.json` 1,003곳)에는 없으므로 예전에는 어떻게 써도 나오지 않았다 — OSM 원본 `node 4911862922` "Yen yen spa 73/9 tran quan khai"(2017)는 태그가 `shop=supermarket` 하나뿐이라 스파·마사지로 분류되지 않고 추출본에도 들어오지 않았다. 이번 공백·구두점 무시 매칭으로 `Yenspa`(=key/aliases)와 `옌스파`가 실증 매장 카드에 바로 걸린다(1곳).

자산 `v=20261214spa3` · SW `kamf-v77`(같은 날 실증 매장 복구 배포에서 `v=20261214ai1`로 이어짐). 모바일(`work/mobile-apps/kamf/www`)에 `assets/iksan.js`·`assets/app.js`·`sw.js` 동기화(APK 재빌드는 3종 일괄 진행 예정).

## 2026-12-13 (28차) — 북미 14개 도시 35,677곳 탑재 (미국 8 · 캐나다 3 · 멕시코 3)

지시(핸드오프): 수집·검증 완료된 북미·캐나다·멕시코 14개 도시 DB 35,677건을 라이브 지도에 탑재하고, 신규 도시 검색을 확인하고, 합계 문구를 갱신한 뒤 1440×900 · 390×844 라이브 화면으로 검증.

### 만든 것

- **미국 8개 19,390곳**: 샌프란시스코 4,547 · 시카고 3,742 · 시애틀 3,106 · 보스턴 2,116 · 라스베이거스 1,622 · 호놀룰루 1,608 · 마이애미 1,439 · 오스틴 1,210 (미국 10개 도시 26,945곳)
- **캐나다 3개 10,913곳**: 토론토 4,358 · 밴쿠버 3,296 · 몬트리올 3,259
- **멕시코 3개 5,374곳**: 멕시코시티 4,248 · 칸쿤 575 · 몬테레이 551
- **합계**: 해외 81개 도시 394,772 → **95개 도시 430,449곳**, 국내와 합쳐 **3,184,227곳**. title·og/twitter·DB 카드·합계 줄·llms.txt·README·owner-area·iksan 5개국어 문구 175곳 갱신, SW `kamf-v66-20261213na1`.
- **지역 메타**: 국가 그룹 35 → 37(EXTCA 캐나다 · EXTMX 멕시코 신설), `tools/intl_city_meta.json` 에 14개 도시 병합 후 `build_intl_all.py` 재생성.

### 검증 (라이브, `tools/check_intl_na.py`)

| 항목 | 1440×900 | 390×844 |
|---|---|---|
| 신규 14 + 상권 6 + 회귀 5 = 25개 검색 지역 전환·건수 일치 | 25/25 | 25/25 |
| 카드 20장·지도 핀 | ✅ | ✅ |
| 국가 선택기(미국·캐나다·멕시코) · 딥링크 `?region=CA_TORONTO` | ✅ 4,358곳 | ✅ 4,358곳 |
| 콘솔 에러 / 가로 넘침 | **0 / 0px** | **0 / 0px** |

스크린샷 `screenshots/intl-na-2026-12-13/`, 상세는 `REPORT_intl_na_14cities.md`. 남은 것: `api.aidodo.kr` 통계 `total_directory_stores`(3,148,550, 27차 값)는 서버 환경변수 갱신·재배포가 필요해 범위 밖.

## 2026-12-13 (27차) — 해외 37개 도시 166,692곳 탑재 (유럽 19 · 중남미 7 · 인도네시아·말레이시아·인도·마닐라 11)

지시(핸드오프): 수집 완료된 4개 권역 37개 도시 166,692곳을 라이브 지도에 일괄 탑재하고, 도시명 검색을 확인하고, 합계 문구를 갱신한 뒤 1440×900 · 390×844 라이브 화면으로 검증.

### 만든 것

- **유럽 19개 97,727곳**: 베를린 13,067 · 뮌헨 6,439 · 프랑크푸르트 3,515 · 로마 4,065 · 밀라노 6,366 · 마드리드 7,096 · 암스테르담 5,209 · 브뤼셀 5,385 · 리스본 3,299 · 취리히 3,083 · 빈 6,974 · 프라하 4,627 · 부다페스트 5,214 · 바르샤바 3,776 · 스톡홀름 3,490 · 코펜하겐 3,956 · 더블린 2,045 · 아테네 3,624 · 이스탄불 6,497
- **중남미 7개 25,439곳**: 상파울루 · 리우 · 부에노스아이레스 · 산티아고 · 보고타 · 리마 · 메데인
- **인도네시아·말레이시아·인도·마닐라 11개 43,526곳**: 자카르타 · 수라바야 · 반둥 · 페낭 · 조호르바루 · 코타키나발루 · 뭄바이 · 델리 · 벵갈루루 · 하이데라바드 · 마닐라
- **합계**: 해외 44개 도시 228,080 → **81개 도시 394,772곳**, 국내와 합쳐 **3,148,550곳**. title·og/twitter·DB 카드·합계 줄·llms.txt·README·owner-area·iksan 5개국어 문구 갱신, SW `kamf-v65-20261213i7`.
- **지역 메타**: 국가 그룹 14 → 35(인도 EXTIN), 도시 37개에 5개국어 이름·검색 별칭·상권(구) 별칭. 생성기는 `tools/intl_city_meta.json` + `build_intl_all.py` v2 분기.

### 검증 (라이브, `tools/check_intl37.py`)

| 항목 | 1440×900 | 390×844 |
|---|---|---|
| 신규 37 + 회귀 2 = 39개 검색 지역 전환·건수 일치 | 39/39 | 39/39 |
| 카드 20장·지도 핀 | ✅ | ✅ |
| 국가 선택기(독일·튀르키예·브라질·인도) · 딥링크 `?region=TR_ISTANBUL` | ✅ | ✅ |
| 콘솔 에러 / 가로 넘침 | **0 / 0px** | **0 / 0px** |

스크린샷 `screenshots/intl37-2026-12-13/`, 상세는 `REPORT_intl_37cities.md`. 남은 것: `api.aidodo.kr` 통계 `total_directory_stores`(2,967,607)는 서버 환경변수 갱신·재배포가 필요해 범위 밖.

## 2026-12-13 (26차) — 중국 10개 도시 소상공인 DB 16,961곳 (상하이·베이징 확장 + 8개 도시 신규)

지시(핸드오프): 중국 본토 소상공인 DB를 최대한 확대(상하이·베이징 반경 확장 + 광저우·선전·항저우·청두·충칭·난징·쑤저우·시안)하고 `kamf.aidodo.kr` 라이브 지도에 탑재·검증. 비용 0원(OSM Overpass), 기존 데이터·기능 훼손 금지, 외부 발송 금지.

### 만든 것

- **상하이 1,973 → 4,422곳**: 황푸·징안·쉬후이·훙커우구 전역(행정구 폴리곤) + 루자쭈이·푸둥 핵심 상권.
- **베이징 737 → 2,979곳**: 둥청·시청구 전역 + 왕푸징·싼리툰·궈마오(CBD)·중관춘.
- **신규 8개 도시 9,560곳**: 광저우 2,079 · 선전 1,783 · 청두 1,781 · 항저우 1,131 · 시안 991 · 난징 986 · 쑤저우 495 · 충칭 314.
- **합계**: 중국 10개 도시 **16,961곳**(기존 2,710 → +14,251), 해외 36개 도시 213,829 → **46개 도시 228,080곳**, 국내와 합쳐 **2,981,858곳**. title·설명·og/twitter·DB 카드·합계 줄·llms.txt·README·owner-area 5개국어 문구 갱신.
- **자료**: `data/{shanghai,beijing,guangzhou,shenzhen,hangzhou,chengdu,chongqing,nanjing,suzhou,xian}-merchants.json`(v2), `assets/intl-regions.js`(중국 10개 도시 별칭·상권), 수집 스크립트 `work/kamf-merchant-db/intl/cn10_*`, 검증 도구 `tools/check_china_live.py`.

### 검증 (라이브 https://kamf.aidodo.kr/, 1440×900 · 390×844)

| 항목 | 결과 |
|---|---|
| 10개 도시 검색 전환 | 10/10 해당 코드로 전환, 건수 일치(예: `상하이 맛집` → 4,422곳) |
| 지도 핀 · 리스트 | 핀 149~330개, 카드 20장, 도시별 필터 건수 표시 |
| 시·도 → 시·군·구 `중국` | 10개 도시 + 건수, 광저우 선택·딥링크 `?region=CN_SHENZHEN` 정상 |
| 콘솔 에러 / 가로 넘침 | **0 / 0px** (두 화면) |
| 기존 도시 회귀 | 오사카 12,951곳 그대로, 에러 0 |

스크린샷 `screenshots/china-expand-2026-12-13/`, 상세는 `REPORT_china_10cities.md`. 남은 것: `api.aidodo.kr` 통계 `total_directory_stores`(2,967,607)는 서버 환경변수 갱신·재배포가 필요해 이번 범위 밖.

## 2026-12-13 (24차) — 첫 화면 단순화 · 내 위치 자동 지역 · 실전 지표 · 동의 전용 API

지시(핸드오프): ① 첫 화면을 검색 중심으로(타이틀+검색+빠른 칩+지도) ② 위치 허용 시 국내 256 시·군·구+해외 36개 도시 중 가장 가까운 지역 자동 선택 ③ `GET /v1/kamf/stats`의 전체 매장·사장님 동의 완료·AI 응대를 실시간 표시(0은 0) ④ `/consent/`를 `POST /v1/kamf/consents`로 교체하고 `receipt_code` 표시. `work/kamf-aidodo`만 수정.

### 만든 것

- **첫 화면**: 히어로는 1줄 요약 + 「이 지도에 대하여 — 자세히 보기」. 긴 소개·①손님 안내·긴 검색 안내·예시 검색·준비 중 안내는 접힌 패널로. 「누구랑, 어떤 분위기?」는 한 줄 접기. 시·도·시군구·업종·동 선택기는 지도 카드 안으로(모바일 한 줄 가로 스크롤). 지도 시작 위치 390px **1,259 → 669px**, 1440px 782 → 781px — 두 화면 모두 첫 화면에 지도가 들어온다.
- **내 주변**: 빠른 칩 첫 버튼. 위치 권한이 이미 허용돼 있으면 조용히 자동 전환, 아니면 버튼 클릭 시 요청. 행정동별 매장 중심 5,014점(`data/region-centers.json` 96KB) + 경계 상자(11KB) 색인으로 고른다(대표점만 쓰면 역삼동→서초구 오선택). 전환 뒤 지도는 내 좌표 중심 zoom 15, 주소는 `?region=` 공유.
- **실전 지표**: 지도 안내 바에 전체 매장 2,967,607곳 · 사장님 동의 완료 0곳 · AI 응대 0건 + 갱신 시각. 60초마다 `api.aidodo.kr/v1/kamf/stats`. 실패 시 「—」.
- **동의 페이지**: `POST /v1/kamf/consents` · `receipt_code`(KMC-YYYYMMDD-XXXX) 표시 · 연락처 필수화(API 요구) · 400/429 문구 정리 · selftest 문구 정정.

### 검증 (라이브)

| 항목 | 결과 |
|---|---|
| KO/EN/VI × 1440/390 | 콘솔·페이지 에러 **0**, 가로 넘침 **0px**, 지도 첫 화면 노출 6/6 |
| 지표 = API | 2,967,607 / 0 / 0 (updated_at 04:56Z) 일치 |
| 내 주변 | 역삼·강남역·삼성 → 강남구(11680), 해운대 → 26350, 익산 → 52140, 나트랑 → NT, 시부야 → JP_TOKYO, 지도 중심 = 내 좌표 z15 |
| 위치 거부 | 익산시 유지, 안내 토스트, 에러 0 |
| 자세히 보기 | 0px → 441px, `aria-expanded` 동기화 |
| 동의 페이지 | 엔드포인트·payload 키·접수번호·400 오류 화면·5개국어 확인(요청은 route intercept) |
| 실데이터 | 접수 **0건 유지**(무효 요청 1건만 400 확인, 저장 없음) |

도구: `tools/check_first_screen.py`(layout·ui) · `tools/check_consent_api.py` · 스크린샷 `screenshots/qa-simplify/`. 상세는 `REPORT_first_screen.md`.

## 2026-12-13 (23차) — 사장님 「주변 상권 비교」 전용 화면 신설 (국내 256 시·군·구 · 해외 36개 도시 실측)

지시(핸드오프): 사장님 모드 메뉴에 4번째 화면 「주변 상권 비교」를 추가. 탑재된 297만 매장 DB와 `/v1/kamf/places-batch-score` 실측값만 사용, 가짜 유동인구·매출 추정치 금지, 5개국어·모바일·라이브 검증까지.

### 1. 무엇을 만들었나

- **`#area` → `#view-area`** — 드로어 4번째 항목 · 사장님 홈 상단 버튼 · 「내 주변 상권·옆집 분석」 카드 주 버튼 3곳에서 진입. 딥링크 `?mode=owner#area`.
- **상권 선택** — 국내 256개 시·군·구(시·도별 optgroup) + 해외 36개 도시(국가별 optgroup) = 292개. 상권마다 그 지역에 실제 있는 행정동만 선택지로(국내 3,941개). 기준 상권 1 + 비교 상권 1~2(추가·제거 가능).
- **업종(중분류) 선택기** — 기준 상권에 실제 있는 중분류 74개를 매장 수 순으로. 바꾸면 세 상권을 같은 업종으로 재집계.
- **상권별 카드** — 총 매장 · 선택 업종 수/비중 · AI 연동 수 → 반경 500m/1km 동종·전체 → 선택 행정동 → 세부 업종 상위 5(막대) → 500m/1km 지도 하이라이트(원 2개·경쟁점 마커) → 1km 동종 가까운 6곳 → 대표 매장 3곳 실시간 점수·3사 평점/리뷰.
- **공통** — 8지표 매트릭스 · AI 상권 비교 요약(실측값 계산 6줄) · 수치의 출처와 한계.
- **정직성** — 유동인구·매출 추정 0. 평점·점수는 실시간 응답 없으면 「미확인」. 소분류 없는 해외 매장은 「미분류」. 기준점(내 매장 좌표 / 선택 동 중심)을 화면에 명시.

### 2. 라이브 실측 (2026-12-13 · 한식)

| | 익산시(기준·신동) | 강남구(역삼동) | 해운대구(우동) | 도쿄(台東区) |
|---|---|---|---|---|
| 총 매장 | 13,869 | 66,722 | 17,477 | 36,688 |
| 한식 | 1,887 (13.6%) | 4,393 (6.6%) | 2,080 (11.9%) | 120 (0.3%) |
| 500m 동종/전체 | 70/497 | 409/5,293 | 20/231 | 0/565 |
| 1km 동종/전체 | 274/2,221 | 1,130/15,411 | 88/1,446 | 15/3,009 |
| 대표 3곳 KAMF | 4.2 (2곳) | 4.2·4.4·4.6 → 4.4 | 4.3·4.1·4.1 → 4.2 | 4.3·3.4·3.9 → 3.9 |

### 3. 검증

| 항목 | 결과 |
|---|---|
| 데스크톱 1440 | 카드 3·지도 3·실시간 점수 채움 · 콘솔 에러 0 · 넘침 0 |
| 모바일 390 | 세로 적층·표 가로 스크롤 · 에러 0 · 넘침 0 |
| 해외 경로 | 비교 상권 2를 `JP_TOKYO`로 전환 → 36,688/120/0·15, 대표 3곳 4.3·3.4·3.9 반영 |
| 5개국어 | KO·EN·VI·JA·ZH 키 추가(`viewArea`·`viewAreaSub`·`oaEyebrow`·`oaH2`·`oaLead`·`oaHome`), EN·VI 화면 확인 |
| 메뉴 진입 | 사장님 홈 → ☰ → 「주변 상권 비교」 → `#area` 3장 렌더 |
| 실계정 | `cloud.aidodo.kr/account/?next=…` 경유 로그인 → 사장님 모드(이영도) → 화면 진입·도쿄 전환 확인(창 폭 384px, 넘침 0) |
| 스크린샷 | `screenshots/owner-area-live/` 6장 + `REPORT_owner_area.md`·`tools/check_owner_area.py` |

## 2026-12-13 (22차) — 해외 사장님 「원클릭 동의 페이지」 `/consent/` 신설 (5개국어 · 동의 접수 · 자체 점검 모드)

지시(핸드오프): 월요일부터 시작할 해외 사장님 초대(1차·2차)에 쓸 **매장별 동의 링크**를 오늘 안에 준비·검증. 백엔드(`b2b-aidodo-api`) 수정 금지, **외부 발송 0건**.

### 1. 무엇을 만들었나

- **`/consent/`** — 초대 링크로 들어오면 그 매장의 동의 화면이 열린다.
  - 링크 형식: `https://kamf.aidodo.kr/consent/?city=tokyo&id=n5981208786&name=麺処%20たなか&cat=ラーメン&addr=東京都中央区日本橋&lang=ja`
  - `city` 는 슬러그(`tokyo`·`nhatrang`·`taipei`…)와 코드(`JP_TOKYO`·`TW_TAIPEI`·`NT`…) 둘 다 인식. `name` 이 없으면 「귀하의 매장 / Your shop」으로 열린다(500자 제한 메신저용 짧은 링크).
  - 매장명·국가·도시·업종·주소·매장 ID와 **현재 상태 3줄**(지도 등록됨 · AI 응대는 사장님 동의 대기 · 비용 무료)을 자동 표시.
  - 언어: `lang=ko|en|vi|ja|zh` → 없으면 브라우저 언어 → 없으면 도시 기준(일본=ja, 대만·홍콩·마카오·중국=zh, 베트남=vi, 그 외=en). 상단 버튼으로 언제든 전환(전환 시 주소의 `lang`도 갱신).
  - 동의 항목: ① 매장 정보 등록·AI 응대 연결(필수) ② 공개 디렉토리·지도 노출(필수) ③ (선택) 새 기능·소식. 필수 2개를 체크해야 「동의하고 매장 AI 연결 시작」이 켜진다.
  - 정직성 고지: 노출 여부·순위는 각 AI 서비스가 정하고 KAMF는 보장하지 않음 · 리뷰·평점 조작 없음 · 결제·계약 없음 · 언제든 철회.
  - 완료 화면: 접수번호(접수 id 앞 8자리) · 접수 시각 · 동의 항목 · 다음 단계 3줄 · 「지도에서 매장 보기」 · 「이 화면 인쇄·저장」 · 「동의 철회」(mailto).
  - 실패 화면: 이유 표시 + 「다시 시도」 + 「메일로 동의 내용 보내기」(mailto 대체 경로).
  - 재방문: 한 번 접수한 브라우저는 localStorage 기록으로 완료 화면을 다시 보여 준다.
  - `noindex`, 외부 라이브러리 0개(ES5·인라인 CSS/JS). LINE·Zalo·Instagram 인앱 브라우저에서 바로 열리도록 가볍게 만들었다.

- **동의 접수 경로 (백엔드 수정 없이)** — 기존 문의 API `POST https://api.aidodo.kr/api/rfq` 를 그대로 쓴다.
  - `role="KAMF Store Owner"`, `company="[KAMF 동의] <매장명> · <도시>"`, `vertical="KAMF Global Store Directory"`, `market=<국가/도시>`, `category=<업종>`, `source=/consent/?...`, `lang`(ko/en).
  - `message` 에 매장명·매장 ID·도시·업종·주소·화면 언어·동의 항목·사장님이 남긴 연락처(선택)·접수 시각(현지+UTC)·동의 화면 URL·접수 코드를 구조화해 넣는다.
  - **받는 주소(`email`)는 운영자 수신함 `bitcard1+kamf-consent@gmail.com`** 로 고정했다. 사장님 주소를 넣으면 B2B 소싱 문의 확인 메일(영/한)이 사장님께 가버려 KAMF 동의와 무관한 문구로 오해를 준다. 사장님 연락처는 message 안에만 남긴다.
  - `kamf.aidodo.kr` 는 API CORS 허용 오리진이라 JSON POST 가 그대로 통한다(프리플라이트 통과 확인).

- **자체 점검 모드 `?selftest=1`** — 서버 허니팟 필드(`website`)를 채워 보내 **실제 접수·메일 없이** 서버 응답(200)까지만 확인한다. 화면 상단에 「자체 점검 모드」 안내 띠가 뜨고, 이 모드에서는 localStorage 에도 기록하지 않는다. 발송 금지 조건에서 1클릭 흐름을 실서버로 검증하기 위한 장치다.

### 2. 검증 (라이브 · 브라우저 세션 창 폭 384px)

| 항목 | 결과 |
|---|---|
| 5개국어 | ja(기본)·ko·en·vi·zh 전환 확인, 각 언어 제목·본문·버튼·푸터 번역 |
| 링크 파라미터 | `city=tokyo`·`city=JP_OSAKA`·`city=nhatrang`·`city=taipei` 인식, `name` 없이 열림 |
| 필수 체크 게이트 | 체크 전 버튼 `disabled` → 2개 체크 후 활성 |
| 접수(자체 점검) | `POST /api/rfq` **200** → 완료 화면(접수 시각·동의 항목·다음 단계·철회 링크) 표시, 접수번호 자리는 「없음」(자체 점검은 id 미발급) |
| 가로 넘침 | 384px 뷰포트 `scrollWidth 381 = clientWidth 381` · 넘침 요소 0 |
| 테스트 데이터 | 자체 점검만 사용 → **DB 행 0 · 메일 0통** (`/api/rfq` 허니팟 분기는 저장·발송 전에 반환) |
| 스크린샷 | `screenshots/consent-live/` (390px 6장 · 데스크톱 2장) + 캡처 방법·한계 `README.md` |

### 3. 알아둘 것 (다음 단계 후보)

- **전용 동의 API 가 없다.** 지금은 B2B 문의 원장(`b2b_rfq_inquiries`)을 빌려 쓰고 있어, ① 접수 1건마다 운영자에게 문의 메일 2통(관리자 알림 + 확인)이 가고 ② 원장에서 KAMF 동의와 B2B 문의가 섞인다. `POST /v1/kamf/consents` 같은 전용 엔드포인트(+ Supabase 테이블, 사장님용 확인 메일 5개국어)를 두면 깔끔해진다 — 백엔드 수정이라 이번 범위에서는 하지 않았다.
- `/api/rfq` 는 **IP당 시간 8회** 제한을 공유한다. 같은 통신사 NAT·매장 Wi-Fi 뒤에서 여러 사장님이 동시에 누르면 429가 날 수 있다. 화면은 429에서 「다시 시도」와 메일 대체 경로를 안내한다.
- **1440px 뷰포트 캡처는 이번 세션에서 만들지 못했다**(브라우저 창 폭 384). 본문이 `max-width:680px` 고정 카드라 1440에서도 배치가 같지만, 실제 1440 캡처가 필요하면 브라우저가 있는 환경에서 `python3 tools/check_consent.py local 500`(1440·390 자동) 을 돌리면 된다. 이 환경에서는 Chromium 이 `libnspr4` 등 미설치로 실행되지 않았다.
- 동의 링크는 `noindex` 이며 사이트 어디에서도 링크하지 않는다(초대 메일에만 넣는다).

## 2026-12-13 (21차) — 해외 36개 도시 213,829곳 전수 탑재 · 글로벌 타이틀 개편

지시(핸드오프): `work/kamf-merchant-db/data/` 에 수집 완료된 모든 해외 도시 DB(오사카·교토·후쿠오카·삿포로·도쿄 동북부·요코하마·나고야·오키나와·다낭·호치민·하노이·푸꾸옥·타이베이 외곽·가오슝·타이중·타이난·신베이·타오위안·화롄·홍콩·마카오·싱가포르·방콕·치앙마이·푸껫·발리·쿠알라룸푸르·세부·뉴욕·LA·런던·파리·바르셀로나·상하이·베이징)를 v2 포맷으로 탑재하고, 상단 아이브로우/타이틀/부제의 `전국 256개` · `전국 275만` 고정 문구를 글로벌 기준으로 5개국어 개편·배포·검증. 상세: `REPORT_intl_global.md`.

### 바꾼 것 (요약)
- **데이터**: `tools/build_intl_all.py` 로 36개 도시를 `data/<도시>-merchants.json`(v2)으로 변환(약 40MB). 도쿄는 5구+동북부 6구 = **36,688곳(11개 구)**, 타이베이는 12구 전체 = **26,162곳(11개 구)**. 해외 합계 **213,829곳** — 한국 2,753,778곳과 합쳐 **2,967,607곳**. 원본 `kamf-merchant-db/data/` 는 읽기만 했다.
- **지역 메타**: 같은 스크립트가 `assets/intl-regions.js`(38.9KB)를 생성 — 도시 36개 × 5개국어 이름·국가·검색 별칭·구(區) 목록. `iksan.js` 는 하드코딩 3개 거점 대신 이 파일을 읽는다.
- **선택기**: 시·도에 `일본(69,365) · 베트남(17,112) · 대만(54,933) · 홍콩·마카오(6,236) · 태국(12,482) · 싱가포르 · 말레이시아 · 인도네시아 · 필리핀 · 중국 · 영국 · 프랑스 · 스페인 · 미국` 추가, 시·군·구에서 도시 선택.
- **검색**: `오사카 맛집`·`방콕 마사지`·`파리 카페`·`뉴욕 맛집`·`홍콩`·`발리`·`상하이` → 그 도시로 flyTo. `도톤보리`·`아사쿠사`·`런던 소호`처럼 구 이름만으로도 이동+구 필터. 같은 이름의 구(中央区·Chinatown·소호)는 도시 이름이 함께 있을 때만. 라틴 복수형·`cà phê`·`quán ăn` 낱말 처리, `LA` 같은 약칭은 낱말 단위로만.
- **업종 규칙 수정**: 마사지·스파가 중분류(`마사지·스파`)로 들어와 `방콕 마사지` 가 상호 일치로 새던 문제 — 중분류까지 검사.
- **문구**: 아이브로우 `한국 256개 시·군·구 + 해외 36개 도시`, 부제 `한국 275만 + 해외 21만, 모두 297만 매장`, 검색 안내·DB 카드(해외 36개 도시 213,829 / 도쿄 36,688 / 타이베이 26,162)·합계·지도 출처·meta·llms.txt·README 를 5개국어로. 예시 칩 `강남구 카페 · 신갈동 맛집 · 도쿄 카페 · 오사카 맛집 · 방콕 마사지 · 파리 카페`.
- **모바일**: 영·베트남어 라벨에서 시·도 선택기가 가로로 넘치던 문제(390px 28px) 수정 — 선택기 세로 배치.
- `sw.js` `kamf-v61-20261213g1`(+ `intl-regions.js` 셸 등록).

### 라이브 검증 (Playwright · 1440×900 · 390×844 · `tools/check_intl_global_live.py`)
| 항목 | 결과 (양쪽 동일) |
|---|---|
| 아이브로우 / 부제 | `한국 256개 시·군·구 + 해외 36개 도시` / `한국 275만 + 해외 21만, 모두 297만 매장` |
| `오사카 맛집` | JP_OSAKA · **7,267곳** · 지도 34.679/135.500 |
| `방콕 마사지` | TH_BANGKOK · **243곳** · 13.741/100.539 |
| `파리 카페` | FR_PARIS · **1,188곳** · 48.863/2.333 |
| `뉴욕 맛집` | US_NEWYORK · **2,451곳** · 40.743/-73.985 |
| `강남구 카페`(회귀) | 11680 · **2,417곳** · 37.495/127.064 |
| 시·도→시·군·구 | 태국 → 방콕·치앙마이·푸껫, 치앙마이 3,592곳 · 18.795/98.978 |
| 딥링크 `?region=JP_KYOTO` | 5,371곳 · 34.998/135.760 |
| 상세 모달(파리) | 주소·행정동·업종·출처(OSM)·OSM ID·구글/네이버/카카오 지도 링크 |
| 회귀 | 익산 카페 708 · 나트랑 맛집 547 · 시부야 맛집 2,293 · 신갈동 맛집 299 · 제주시 약국 254 |
| 콘솔 에러 / 가로 넘침 | **0 / 0px** |

스크린샷 `screenshots/global-live/`(d1440·m390 첫 화면·도시별·지도·상세), 결과 `live-verify.json`.

## 2026-12-13 (20차) — 도쿄 21,314곳 · 타이베이 17,441곳 지도 탑재 (해외 2·3호 거점)

지시(핸드오프): 이미 수집·정제된 도쿄 21,314건·타이베이 17,441건을 지역 선택기·검색 자동 인식·`?region=` 딥링크·다국어 상호 폴백·상세 모달까지 나트랑과 같은 흐름으로 붙이고, T12 업종 필터·나트랑·전국 256개·KAMF 추천 ★·404·로그인 위젯 회귀 없이 배포·검증. 상세: `REPORT_intl_tokyo_taipei.md`.

### 바꾼 것 (요약)
- **데이터**: `work/kamf-merchant-db/build_intl_regions.py` 로 26필드 봉투 → v2 압축 포맷. `data/tokyo-merchants.json`(4.33MB) · `data/taipei-merchants.json`(3.41MB). 코드 `JP_TOKYO`·`TW_TAIPEI`. 앞 11필드 동일, `extra`(phone·website·hours·line·wa·ko·en·local·al·src) + `dongKo`. catS(OSM 태그)는 한국어 표기로 바꾸고 중분류와 겹치면 비움. 주소 없는 곳은 행정구역까지만.
- **지역 선택기**: `일본 · 도쿄 (Tokyo 5구) (21,314)` · `대만 · 타이베이 (Taipei) (17,441)` 을 시·도 목록 끝에 추가(기존 `베트남 · 나트랑`). 한국 manifest 256개는 그대로 두고 `EXT_GROUPS` 로 분리.
- **자동 인식**: 도쿄·동경·Tokyo·東京 / 타이베이·Taipei·台北·대만 → 그 지역. 구 이름(시부야·신주쿠·긴자·롯폰기·도쿄역·하라주쿠 / 시먼딩·중정·다안·신이·중산·쑹산·다퉁)만으로도 이동 + **그 구 필터**. `?region=JP_TOKYO`·`?region=TW_TAIPEI`·`?q=시부야 맛집` 동작.
- **다국어 폴백**: `name_ko → name_en → 현지 상호`(일·중 화면은 현지 우선). 상세·팝업에 다른 이름 병기, 검색 인덱스에 ko/en/현지/aliases 포함.
- **상세 모달**: 전화·영업시간·홈페이지·**LINE**·WhatsApp(값 있을 때만)·**출처**(OpenStreetMap / 대만 관광서 / 둘 다)·OSM ID, `osm:` ID만 OSM 원문 링크. 네이버·카카오는 `미등록`으로 명시.
- **업종 규칙**: 도쿄·타이베이 중분류가 `카페`라 카페 규칙이 빗나가던 것을 고침(`catM==='카페'`), `종합소매`·`관광·여가` 규칙 추가.
- DB 현황 카드 21,314 / 17,441 추가, 합계 `해외 3개 도시 39,758곳`. 지도 저작자 표시·`llms.txt`·`README` 갱신. `sw.js` `kamf-v60-20261213r16`.

### 라이브 검증 (Playwright · 1440×900 · 390×844 · `tools/check_intl_live.py`)
| 항목 | 결과 (양쪽 동일) |
|---|---|
| `도쿄 카페` | JP_TOKYO · 2,465곳 · 지도 35.67/139.73 · 전환 1.05초 |
| `시부야 맛집` | 2,293곳 · 행정동 `渋谷区` · "구 이름 인식" · 지도 35.666/139.693 |
| `타이베이 카페` | TW_TAIPEI · 1,863곳 · 지도 25.048/121.536 · 전환 0.89초 |
| `강남구 카페`(T12 회귀) | 2,417곳 · 이름만 일치 175곳 분리 |
| `나트랑 맛집`(회귀) | 547곳 |
| 상세 모달 | 전화·영업시간·홈페이지·LINE·출처·OSM ID · KAMF 추천 ★4.4(Google ★4.4 리뷰119) · NAVER/Kakao 미등록 |
| KAMF 추천 ★ 배지 | 상위 12곳 ★4.3~4.8 · Google 기준 |
| 딥링크 | `?region=JP_TOKYO` · `?region=TW_TAIPEI` · `?q=시부야 맛집` |
| 콘솔 에러 / 가로 넘침 | **0 / 0px** |

## 2026-12-13 (19차) — 업종 검색은 업종 일치 우선 · 카페 칩 필터 · 검색 안내·404 (미주/뮤즈 QA T12·T15·T23·T26)

지시(핸드오프): QA 리뷰 기반 T12·T15·T23·T26 및 카페/업종 필터 불일치 수정·배포·검증. 나트랑 1,003곳·전국 2,753,778곳·KAMF 추천 ★4.x·묶음 점수 정렬은 그대로.

### 1. 바꾼 것
- **업종 검색 순위(T12·T15 치명)**: 업종 단어(`카페`·`맛집`·`약국`·`치킨`…)가 든 검색은 **업종 코드/중분류/소분류 일치를 상호 부분 일치보다 위**로 둔다. 상호에만 같은 글자가 든 다른 업종(광고대행업 `카페114` 등)은 목록·지도·집계에서 빼고, 목록 아래 `상호에 같은 글자가 들어간 다른 업종 N곳은 업종이 달라 목록·지도·집계에서 빼 두었습니다.` + **`이름만 일치하는 N곳 보기`** 버튼으로만 펼친다(직접 `카페114`로 검색하면 그 매장은 그대로 나온다). 스터디·만화·키즈카페는 실제 카페보다 아래로 정렬.
- **카페 칩이 아무것도 거르지 않던 문제**: 칩 값 `비알코올`은 대분류(catL)가 아니라 중분류라 예전에는 필터가 해제됐다. 칩 별칭(`비알코올`·`카페`·`맛집`)을 업종 규칙으로 걸어 **요약·목록·지도 핀이 같은 조건**을 쓰게 했다. 조건 검색 중에는 지도에서 지역 전체 클러스터를 감춰(`#dfMap.ik-filtering`) 조건에 맞는 핀만 보인다. 실증 매장 카드에도 같은 칩 조건을 건다(「카페」에서 한식당이 실증 매장으로 뜨지 않음).
- **검색 안내·빈 화면(T15)**: 검색창 아래에 `전국 256개 시·군·구 2,753,778곳 + 베트남 나트랑 1,003곳` 고지, **기본 지역은 익산시**라는 안내, 예시 칩 **`강남구 카페` · `나트랑 스파` · `익산 서울식당`**(클릭 시 바로 검색·지역 전환), `지금 되는 것 / 준비 중`을 한 줄로 구분(예약·결제 연동, 사장님 AI 자동 응대는 준비 중). 0건 안내는 지역명을 함께 넣는 예시까지 안내. `?q=강남구 카페` 딥링크 추가(404·공유 링크에서 바로 검색).
- **첫 검색이 기본 지역에서 돌던 레이스**: 지역 목록을 읽는 사이 기본 지역(익산)이 검색어의 지역을 덮어써 `?q=`·새로고침 첫 검색이 익산에서 돌던 문제를 고쳤다(`initNation` 이 이미 바뀐 지역을 덮지 않음 + 앱에서 최대 6회 재확인).
- **AI 스캔(T12)**: 눌리지 않는 버튼을 두지 않는다 — 평상시 바로 동작하고, 지도를 못 불러온 경우에만 `aria-disabled` + 이유(title·안내줄·토스트)를 표시한다.
- **로그인 진입 중복 정리(T12·T23)**: 게스트일 때 SSO 위젯의 `로그인` 링크를 숨기고(로그인 후에는 이름·계정 메뉴 표시) 상단 `사장님 로그인` 하나로 안내. 안내 모달의 통합 로그인은 `https://cloud.aidodo.kr/account/?next=https%3A%2F%2Fkamf.aidodo.kr%2F%3Fmode%3Downer` 그대로. 첫 화면을 **① 손님 — 매장 찾기 / ② 사장님 — 내 매장 AI 연결**로 나눠 표시.
- **푸터·연락처(T26·T04)**: 푸터·드로어·도입 문의·폼 안내의 메일을 `ydlee@krsys.net`, 전화를 `02-1544-7668`로 통일(cs@·1544-7668 혼재 제거), 이용약관·개인정보처리방침·사업자 정보는 같은 자리 유지.
- **브랜드 `404.html`**: 홈·지도·사장님 로그인·예시 검색·약관·문의 링크. GitHub Pages 가 없는 주소에 이 페이지를 404 상태로 돌려준다.
- **llms.txt 최신화**: 실증 매장 1곳(서울식당) · 256개 시·군·구 전수 탑재 · 나트랑 1,003곳, 업종 검색 규칙·`?q=`·404 안내 추가.

### 2. 라이브 검증 (Playwright · https://kamf.aidodo.kr/ · `tools/check_qa_t12_t15.py live` · `tools/check_qa_live_detail.py`)
| 항목 | 1440×900 | 390×844 |
|---|---|---|
| `강남구 카페` | **2,417곳**(업종 일치) · 상위 20곳 전부 `음식·비알코올·카페` · **카페114(광고 대행업) 목록·지도에서 제외** · 분리 안내 `175곳`·보기 버튼 | 동일 |
| `카페` 칩(익산) | **708곳 · 카페** · 요약 "실증 매장에는 없고 … 708곳" · 지도 핀 708(상한 300) | 동일 |
| `카페114` 직접 조회 | 강남구에서 **1곳**(이름 조회는 유지) | — |
| `나트랑 맛집` | **547곳**(회귀 없음) · 지도 12.2438/109.1828 | 동일 |
| `나트랑 스파` / `익산 서울식당` | 5곳 / 1곳 + 실증 카드 | 동일 |
| 빈 결과 | `0곳` · 0건 안내(지역명 예시 포함) | 동일 |
| 검색 예시 칩 | `강남구 카페`·`나트랑 스파`·`익산 서울식당` 클릭 → 지역 전환·검색 | 동일 |
| `?q=나트랑 스파` | 나트랑 5곳으로 바로 열림 | — |
| AI 스캔 버튼 | `is-ready` · 이유 title 표시 · 지도 실패 시에만 비활성+이유 | 동일 |
| 로그인 | 위젯 게스트 링크 숨김(display:none, guest) · `사장님 로그인` 1개 · 모달 4단계 · `/account/?next=…mode=owner` | 모바일 라벨 `로그인` |
| 푸터 | `ydlee@krsys.net · 02-1544-7668` | 동일 |
| `404.html` | `/no-such-page` → **404** · 브랜드 안내 · 홈 링크 | — |
| 콘솔·페이지 에러 | **0** | **0** |
| 가로 넘침 | **0px** | **0px** |

스크린샷: `screenshots/qa-t12-t15/` — `live-1440-01-header` · `live-1440-02-gangnam-cafe` · `d1440-01-gangnam-cafe` · `m390-01-gangnam-cafe` · `m390-06-note-*` · `d1440-02-nhatrang-matjip` · `d1440-03-empty` · `d1440-04-404`.

### 3. 알아둘 것
- 상가정보의 업종 분류는 원본 그대로라 같은 업종 단어라도 상호만 일치하는 매장이 0곳이 아닐 수 있다(강남구 `카페` 기준 175곳). 이들은 숨김 목록으로 남겨 두고 사용자가 펼쳐 볼 수 있다.
- 행정동·업종 필터는 지금 보고 있는 시·군·구 안에서만 동작한다(전국 통합 검색은 아님). 그 사실을 검색 안내줄과 0건 안내에 적었다.
- 캐시 버스팅: `app.js`·`iksan.js`·`place.css` `?v=20261213r13`, `sw.js` `kamf-v57-20261213r13` (커밋 `da4c2da`).

---

## 2026-12-13 (18차) — 베트남 나트랑 소상공인 1,003곳 OpenStreetMap 수집·전국 지도에 탑재 (해외 확장 1호)

지시(핸드오프): 해외 확장 1호 나트랑 소상공인 DB를 비용 0원(OSM Overpass)으로 수집·정제해 카프 지도에 탑재·배포·검증. 기존 한국 256개 시·군·구·동 전환·flyToBounds·batch-score·서울식당·kamf_reviews 는 그대로.

- **수집**: Overpass(maps.mail.ru 미러, ODbL) 0.03° 타일 45회 — 원자료 1,753건 → 상호 있는 소상공인·관광객 업종 **1,003곳**. 상호 없는 653건·대형몰/병원/차량정비 97건 제외. overpass-api.de 는 IP 영구차단, kumi·private.coffee DB오류, osm.ch 는 스위스 추출본 — 대안 미러로 우회(상세 `REPORT_nhatrang_region.md`).
- **데이터**: `data/nhatrang-merchants.json` (v2 포맷 · `noaddrpre` · `extra`에 전화 161·홈페이지 101·영업시간 189·name:en 83 등 OSM 실제값만). 통계 `work/kamf-merchant-db/data/nhatrang-osm-summary.json`.
- **프런트**: 지역 선택기 `베트남 · 나트랑 (Nha Trang)`(시·도 EXT), 자동 인식 `나트랑/냐짱/Nha Trang/ニャチャン/芽莊`, `?region=NT` 딥링크. 카드·상세에 `OpenStreetMap 등록` 배지·OSM ID·실제 전화/영업시간/홈페이지·OSM 링크. `KAMF 추천` 은 구글 기준으로 동작(네이버·카카오는 미등록으로 정직 표기). 스파·마사지·여행사 검색 규칙 추가. DB 현황에 나트랑 카드 추가.
- **검증(라이브)**: 1440·390 — `나트랑 맛집` 547·지도 12.2438/109.1828, `나트랑 스파` 5, `나트랑 카페` 224, 모달 Google ★4.9(101)·KAMF ★4.8·전화/영업시간 표시, `보라동 맛집` 41463·220, `강남구 카페` 11680·2,592 회귀 정상, `?region=NT` 1,003. 콘솔 에러 0·가로 넘침 0px.
- **자산**: `app.js`·`iksan.js`·`place.css` `?v=20261213r12`, `sw.js` `kamf-v56-20261213r12` (커밋 `ccd9be5`). 스크린샷 `screenshots/nhatrang/`, 검증 `tools/check_nhatrang_live.py`.
- **알아둘 것**: OSM 커버리지상 나트랑 전체가 아니라 1,003곳(상호 있는 매장)이다. 네이버·카카오는 베트남 미등록이라 KAMF 점수는 구글 평점만 쓴다.

---

## 2026-12-13 (17차) — 검색 결과 상위 12곳 **3사 실시간 종합 분석** · 점수순 정렬 · 카드 AI 1줄 (4단계)

지시(합의된 순서 4단계): KAMF 검색 상위 후보 3사(구글·네이버·카카오) 평점·리뷰 AI 종합 분석 및 점수순 정렬.

- **API**: `POST /v1/kamf/places-batch-score` (b2b-aidodo-api `e0661fb`, **v1.15.0**). 최대 15곳, Supabase `kamf_place_scores` 캐시(7일·RLS로 anon 차단), 미스만 동시성 4로 3사 조회, `kamf_score` 내림차순 정렬, AI 1줄(402·실패 시 실측 수치 문장).
- **프런트**: 검색·칩 선택 시 1차 리스트 즉시 → 상위 12곳 묶음 조회 → `3사 실시간 종합 분석 중…` → `3사 종합 점수순 반영 완료 · 12곳`. 카드 앞면은 `KAMF 추천 ★4.x` 단일 배지 + AI 1줄 슬롯, 상세에서만 3사 비교. 모달 열림·스크롤 중이면 `[점수순으로 정렬]` 버튼으로 미룸.
- **검증**: API `verify-kamf-batch-live.mjs` **28/28**, `npm test` **321/321**. 라이브 E2E 1440·390 — `강남구 카페`(4.8→3.8)·`보라동 맛집`(4.6→3.8) 정렬, AI 1줄 12장, 모달 재조회 0회, 콘솔 에러 0·넘침 0px.
- **자산**: `app.js`·`iksan.js`·`place.css` `?v=20261213r11`, `sw.js` `kamf-v56-20261213r11` (커밋 `b97905a`). 상세 `REPORT_batch_score.md`. 스크린샷 `screenshots/batch-score/`.
- **알아둘 것**: Gemini 키 402(크레딧 소진) → AI 1줄은 실측 수치 문장으로 동작 중. 키 복구 시 재배포 없이 문장이 바뀐다.

---

## 2026-12-13 (16차) — 매장 카드 평점 자리에 `KAMF 추천 ★4.x` 대표 배지 (3사 확인 평점 가중 평균 · 자세한 수치는 정보 보기로)

지시(사용자): “캄프 추천 5.0아님 4.8 이렇게 표시” / “네이버 카카오 점수는 필요 없지 kamf가 분석해서 올리는 거잖아” / “리뷰도 분석해”

- **카드 앞면**: `Naver 112 · Kakao ★4.7` · `KAMF 리뷰 0건 (비교 대기)` 두 칩 삭제 → 단일 배지. 분석 전 `구글·네이버·카카오 분석`, 분석 후 `KAMF 추천 ★4.3 · 3사 종합`(2곳이면 `2사 종합`, 1곳이면 `카카오 기준`), 평점이 없으면 `KAMF 리뷰 91건` 또는 `KAMF 분석 완료 · 평점 없음`. 실증 카드(`dirCard`)도 `KAMF 리뷰 91건 · 별점 없음` 으로 교체.
- **점수 규칙(`kamfScore`)**: `status==='ok'` 인 평점만 리뷰 수 가중 평균 + 평균 4.2·가중 20건 사전값 보정(카카오 5명 만점이 5.0으로 뜨지 않게), 소수 1자리, **상한 4.9**. 평점이 하나도 없으면 점수를 만들지 않는다.
- **상세(`정보 보기`)**: 상단 `KAMF 추천 점수 ★4.3 / 3사 종합 · 리뷰 461건` 히어로, 그 아래 Google·NAVER·Kakao·KAMF 리뷰 4칸 비교, `KAMF 리뷰 분석` 블록(실제 읽힌 키워드만, `reviewSummary`·`reviewSnippets` 슬롯 준비).
- **라이브 검증**: 다원맛집(보라동) `KAMF 추천 ★4.3 · 3사 종합`(Google 4.3·345 / NAVER 4.5·112 / Kakao 4.7·4), 서울식당(익산) `KAMF 추천 ★4.4 · 카카오 기준`(보정 전 5.0). EN `KAMF pick ★4.3 · 3 sources · 461 reviews`. 384·1536 폭 콘솔 에러 0·넘침 0.
- **자산**: `app.js`·`iksan.js` `?v=20261213r10`, `place.css?v=20261213r8`, `sw.js` `kamf-v55-20261213r10` (커밋 `cee4926`). 자세한 내용 `REPORT_kamf_reco_score.md`.

---

## 2026-12-12 (15차) — 로그인 회원 리뷰 소유권 + 사장님 모드 게이트

- **리뷰**: `POST /v1/kamf/reviews` 에 `credentials:'include'` → SSO 쿠키 회원의 `author_member_id` 자동 기록(v1.8.0 계약). 목록에서 내가 쓴 리뷰(저장 응답 id 기억)에 **수정(PATCH)·삭제(DELETE)** 버튼과 인라인 편집(별점·본문)·취소. 403은 "로그인한 계정의 리뷰만" 안내. API 기본 주소 `https://api.aidodo.kr`(window.AIDODO_API_BASE 로 교체 가능).
- **사장님 모드**: `?mode=owner` 직접 진입은 세션 확인 후 `user.isAdmin` 또는 `roles` 에 owner/admin 이 있을 때만 열린다. 비로그인·일반 회원은 「사장님을 위한 KAMF 사용 설명서 + 통합 로그인」을 먼저 띄우고 고객 화면을 유지. 배너는 로그인 사장님이면 "사장님 모드 · {이름}"으로 표시.
- **검증(실서버)**: owner 역할 계정 → `#ownerApp` 열림·모달 없음 / 일반 회원·비로그인 → 차단 + 설명서. 리뷰 POST 201 → 내 리뷰 배지·수정·삭제 노출 → PATCH 200(수정 반영) → DELETE 200(목록에서 사라짐). 1440·390 콘솔 에러 0·가로 넘침 0.
- **자산**: app.js·place.css·iksan.js `?v=20261212n1`, `sw.js` `kamf-v45-20261212n1`, 공통 위젯 `?v=20261212w2`.

---


## 2026-12-12 (14차) — 「주변 매장 지도에서 보기」를 실제 첫 화면 지도로 · 소상공인365 메인 주소 · 원점 복귀 동선 · 사장님 로그인 모달을 4단계 사용 설명서로

지시(사용자): “캄프 사장님 모드 … 맨 밑에 주변 매장 지도 보기, 소상공인 동네 매출·유동인구 보기 … **되는 건 제대로 작동해 줘야 하는데, 이게 제대로 작동이 안 돼. 그리고 주변 배경 지도 보기에는 엉뚱한 게 나와.**” / “**그리고 다시 원점으로 돌아가려면 페이지가 빠져나와, 디렉토리 빠져나와.**”
추가 결정(스티어링): 비로그인 방문자에게 사장님 화면을 바로 열어 주던 **체험용 사장님 모드 진입을 없애고**, `사장님 로그인`을 **「사장님을 위한 KAMF 사용 설명서」(4단계) + 통합 로그인 버튼**으로 개편. 단 `?mode=owner` 직접 진입과 사장님 화면(이번에 고친 주변 지도·소상공인365·원점 복귀 포함)은 그대로 유지하고, 1단계-2 SSO 위젯이 붙을 자리를 남긴다.

### 1. 바꾼 것
- **「주변 매장 지도에서 보기」·「매장 디렉토리」(`data-ow="dir"`)** — 클릭 시 `switchView('dir')`(사장님 모드 안의 옛 샘플 뷰 `#view-dir`)로 빠지지 않고 **`plBackToDir({focus: plStore})`**로 고객용 첫 화면(`#directory`의 `#dirMap`)으로 나간다. `dfInitMap`이 `DF_FOCUS_ZOOM`(=16, 반경 500m 안판이 한 화면)으로 **서울식당(35.9590/126.9642 · 익산시 신동) 좌표에 바로 줌인**하고, 지도를 화면에 올린 뒤 **서울식당 핀 팝업을 연 채** 둔다. 주변 공공데이터 매장 핀도 같이 보인다.
- **소상공인365 링크** — `https://bigdata.sbiz.or.kr/#/hotplace/gis` → **`https://bigdata.sbiz.or.kr/`**(공식 메인). 안내문(`ow-sbiz`)에 **“공공기관 사이트 특성상 해외 접속이나 점검 중에는 열리지 않을 수 있습니다.”**(EN·VI·JA·ZH 동일 취지)를 붙여 안 되는 경우를 정직하게 안내한다.
- **원점(첫 화면 매장 지도) 복귀 동선** — 사장님 모드 상단 배너(`.ow-banner-acts`의 `← 첫 화면(매장 지도)`), 사장님 홈 `.ow-acts`의 같은 버튼, 매장 상세 크럼(`.pl-crumb-back`, 문구를 `← 첫 화면(매장 지도)`로 통일), 상단 로고 **고객용 `#plBrand`·사장님 `#owBrand`** 모두 `plBackToDir()`로 한 번에 빠져나온다. 사장님 모드의 「고객용 페이지 보기」·상단 「고객 화면」도 같은 복도를 쓴다.
- **뒤로가기/앞으로가기** — 매장 상세 열기는 `history.pushState`, 모드 전환도 `pushState`(초기 진입은 `replaceState`)로 바꾸고 **`popstate`**를 받아 `syncFromLocation()`이 주소 하나로 화면을 맞춘다(`?mode=owner` → 사장님, `#store-*` → 매장 상세, 그 외 → 첫 화면 지도). 매장 추적 → 뒤로가기 = 매장 지도, 사장님→고객 화면 → 뒤로가기 = 사장님 모드 복귀.
- **사장님 로그인 모달 개편** — 「AIDODO 통합 계정 + 체험용 사장님 모드」 두 단계 → **「사장님을 위한 KAMF 사용 설명서」**: ① 손님 화면과 AI 노출 구조 ② 주변 상권·옆집 10곳 실시간 비교 ③ 구글·네이버·카카오 평점·리뷰 통합 관리 ④ 통합 로그인 및 무료 도입 신청, 아래 **`통합 로그인 · 무료 도입 신청`(`https://cloud.aidodo.kr/account/`)** 버튼 + “통합 로그인(SSO) 연동은 준비 중입니다.” 안내. **`#loginDemo`(체험 모드 진입) 삭제** — 비로그인 방문자는 사장님 화면으로 바로 들어가지 않는다. `renderLogin` 함수 위에 **1단계-2에서 SSO 위젯을 이 버튼 자리에 연결한다**는 주석을 남겼다.
- **llms.txt** — 관리자 화면 진입 설명을 “`사장님 로그인` 모달의 **체험용 사장님 모드** 뒤” → “**「사장님을 위한 KAMF 사용 설명서」(4단계)** 안내를 거쳐 **AIDODO 통합 로그인** 후”로 고쳤다.
- **캐시 버스팅** — `index.html` `app.js?v=20261212ret1` · `place.css?v=20261212ret1` · `sw.js` **`kamf-v43-20261212return-origin`** (커밋 `fd37cf5`). 검증 도구 `tools/check_return.py` 추가.

### 2. 라이브 검증 (Chrome headless · https://kamf.aidodo.kr/?mode=owner · `tools/check_return.py live 421`)
| 항목 | 1440 | 390 |
|---|---|---|
| 「주변 매장 지도에서 보기」 | 고객용 첫 화면(`#directory`) · 지도 중심 **35.9590 / 126.9642** · **줌 16** · **서울식당 팝업 열림** · 지도가 화면 안 | 동일(중심 35.9607/126.9642 · 줌 16 · 팝업 열림) |
| 소상공인365 | `href="https://bigdata.sbiz.or.kr/"` · 안내문에 “해외 접속이나 점검 중” 문장 포함 | 동일 |
| 원점 복귀(배너·홈 액션줄·크럼·로고) | 모두 `#directory` + 손님 화면 · 사장님 화면 hidden | 동일 |
| 매장 상세 → 뒤로가기 / 크럼 / `#plBrand` | `#store-seoul` → `#directory` (3경로 모두) | — |
| 사장님 → 「고객용 페이지 보기」 → 뒤로가기 | `#directory` → **`?mode=owner#owner` 사장님 모드 복귀** | — |
| 사장님 로그인 모달 | 「사장님을 위한 KAMF 사용 설명서」 · 4단계 · 로그인 `https://cloud.aidodo.kr/account/` · **`#loginDemo` 없음** | 동일 |
| 레이아웃 | 가로 넘침 0(`docW=clientW=1440`) | 넘침 0(`390=390`) |
| 콘솔·페이지 에러 | 0 | 0 |

스크린샷: `screenshots/421-d1440-owner-to-map.png` · `421-m390-owner-to-map.png` · `421-d1440-owner-sbiz.png` · `421-m390-owner-sbiz.png` · `421-d1440-owner-top.png` · `421-m390-owner-top.png` · `421-d1440-store.png` · `421-d1440-owner-back.png` · `421-d1440-login-guide.png` · `421-m390-login-guide.png` · `421-d1440-owner-market.png`

### 3. 남은 것
- **1단계-2 SSO 위젯** — `renderLogin()`의 통합 로그인 버튼 자리에 로그인 게이트(세션 확인 → `#loginDemo` 없이 사장님 화면 진입)를 연결한다. 지금은 `?mode=owner` 직접 URL과 `sessionStorage.kamf.mode`로만 사장님 화면에 들어간다.
- 상단 칩(`#owChip`)의 “체험 사장님 모드” 문구는 SSO 연결 시 로그인 상태 배지로 바꿀 자리로 남겨 두었다.

## 2026-12-12 (13차) — 손님 AI 리뷰 카드에 「KAMF에 리뷰 저장」 실제 등록 · 등록 리뷰 목록 · 실시간 비교 KAMF 칸 실집계

지시: `내 의견으로 AI 비서가 리뷰 쓰기`(`plReviewCard`)에 **실제 `KAMF에 리뷰 저장` 버튼**과 **저장된 리뷰 목록·카운트 연동**을 붙이고 배포·검증. 실서버 API는 `b2b-aidodo-api` v1.4.0 `POST/GET /v1/kamf/reviews`(Supabase `public.kamf_reviews`, CORS 허용). 검증용으로 넣은 더미 리뷰는 끝난 뒤 삭제해 `seoul` 실데이터를 원래대로 되돌린다.

### 1. 바꾼 것
- **저장 버튼이 초안 없이도 보인다** — `plReviewOut(d)`가 초안 유무와 무관하게 액션 줄을 그린다. 카드 안 순서: 별점 → `작성자 (선택)`(기본 placeholder `방문 손님`) → `한 줄 소감` → `AI 초안 만들기`(보조) → **`KAMF에 리뷰 저장`(강조·teal)**. 초안을 만들면 그 위에 초안 미리보기 + `초안 복사`가 붙고, 초안 없이 바로 저장해도 AI 초안과 같은 글이 만들어져 저장·표시된다(별점·소감이 없으면 토스트로 안내).
- **실제 등록** — `POST https://b2b-aidodo-api.onrender.com/v1/kamf/reviews` `{store_key, store_name, rating, content, author_name}`. `store_key`는 `plKey()`(= `seoul`/`yenspa`, 그 외 `seoul`), `content`는 초안 머리줄(`서울식당 · ★5/5`)을 뺀 손님 문장(2~500자, 서버가 공백 정규화), `author_name`은 입력값 또는 `방문 손님`. 성공 시 `KAMF에 저장됐습니다 · ★5 · 리뷰 1건` 상태(초록), 10분 내 중복이면 `이미 저장된 리뷰입니다. KAMF에 그대로 있습니다.`, 실패는 `429 저장 요청이 잠시 몰렸습니다…`·`500자 초과`·`연결 실패`로 구분해 카드 안에 그대로 표시.
- **등록된 KAMF 리뷰 목록** — 카드 하단 `.pl-kamf-reviews#plRvwList`가 `GET /v1/kamf/reviews?store_key=…&limit=20`으로 제목(`등록된 KAMF 리뷰`)·집계(`★5 · 리뷰 1건`)·행별 `★별점 · 작성자 · 2026-12-12 20:02 · 본문`을 그린다. 0건이면 `아직 등록된 KAMF 리뷰가 없습니다.`, 실패하면 `불러오지 못했습니다` 안내. 저장 직후 강제 재조회 + 카드 집계 즉시 갱신.
- **실시간 비교 카드 KAMF 칸이 실집계** — `renderPlace`가 `mountLive(host, {...}, plRateForce)`로 `store_key: plKey()`를 넘기고, `iksan.js` `fetchRate`가 `/v1/kamf/place-analyze` 쿼리에 `store_key`를 포함. `kamfCell(data.kamf)`가 `reviewCount`·`rating`을 그대로 `★ 5.0 · 1건`(0건이면 기존 `리뷰 0건`), 아래 줄은 `KAMF에 등록된 손님 리뷰`/`손님 검증 리뷰 · 사장님 연동 전`으로 구분. 저장 성공 시 `plRateForce=true`로 6시간 캐시를 건너뛰고 그 자리에서 재조회한다.
- **캐시 키** — `rateKey`에 `store_key`를 넣고 `kamf.rate.v2:` → **`kamf.rate.v3:`** 로 올려, KAMF 집계가 없던 옛 6시간 캐시를 한 번에 무효화.
- **안내 문구 교체(5개국어)** — `체험 화면입니다. 초안은 어디에도 등록되지 않고…` → **`KAMF에 리뷰 저장을 누르면 KAMF 매장 리뷰에 실제로 등록됩니다. 구글·네이버에는 초안을 복사해 직접 올려 주세요.`**(EN/VI/JA/ZH 동일 취지), 카드 상단 설명도 `초안을 확인한 뒤 KAMF에 저장하거나, 복사해 구글·네이버에 직접 올리세요.`로 맞춤.
- **초안 뒤에 소감을 고치면 고친 글이 저장된다** — 저장 직전 `plReview.draft = plComposeDraft(d)`로 별점·소감에서 다시 만든다(초안은 화면 표시용이라 편집 대상이 아님). `sw.js` `kamf-v42-20261212review-save-r2`로 재배포(커밋 `bfc3e3e`).
- 캐시 버스팅: `index.html` `app.js?v=20261212rvw2` · `iksan.js?v=20261212rvw2` · `place.css?v=20261212rvw2` · `sw.js` `kamf-v42-20261212review-save-r2`(1차 `rvw1`/`kamf-v42-20261212review-save`, 커밋 `ad379a2`).

### 2. 라이브 검증 (Chrome headless · https://kamf.aidodo.kr/#store-seoul · `tools/check_review_save.py live 406`)
| 항목 | 1440 | 390 |
|---|---|---|
| 버튼(초안 전) | `AI 초안 만들기` + **`KAMF에 리뷰 저장`** 둘 다 노출 · 저장이 강조 | 동일 |
| 초안 후 | 초안 `서울식당 · ★5/5 숯불 고기가…` + `초안 복사` + `KAMF에 리뷰 저장` | 동일 |
| 저장(POST) | **201** `{ok:true, duplicate:false, review.id=bba4fbc8-5632-4a1c-ac53-f789eafa6670, count:1, avgRating:5}` | — |
| 상태 표시 | `KAMF에 저장됐습니다. · ★ 5 · 리뷰 1건` | 동일(중복 시 `이미 저장된 리뷰…`) |
| 등록 목록 | `등록된 KAMF 리뷰 ★ 5 · 리뷰 1건` → `★ 5 방문 손님 2026-12-12 20:02 숯불 고기가 부드럽고 루프탑 자리도 좋았어요. …` | 동일 |
| 실시간 비교 KAMF 칸 | 저장 전 `리뷰 0건` → 저장 후 **`★ 5.0 · 1건`** (`실시간 조회 20:02` — 캐시 건너뜀) | 동일 |
| 5개국어 | EN `1 review` · VI `1 đánh giá` · JA `1件` · ZH `1 則` + 각 언어 안내문 정상 | KO 동일 |
| 레이아웃 | 가로 넘침 0(`docW=clientW=1440`) | 넘침 0(`390=390`) |
| 콘솔·페이지 에러 | 0 | 0 |

### 3. 검증 데이터 정리 (원상복구)
- 배포본 `r2`에서 저장 흐름을 한 번 더 실측(`tools/check_review_save.py live 414`): **201** `review.id=c6f00ba3-d1ef-4a13-b3a3-d9bece11c009` · `count:1` · 목록·`★ 5.0 · 1건` 동일 → 같은 행 삭제(**204**) 후 `tools/check_review_save.py after 416`로 0건·에러 0 확인.
- Supabase `public.kamf_reviews`에서 위 테스트 행 1건 삭제(`DELETE … /rest/v1/kamf_reviews?id=eq.bba4fbc8-…` → **204**). 삭제 후 테이블 `[]`·API `GET /v1/kamf/reviews?store_key=seoul` → `count:0, reviews:[]`.
- 삭제 후 재확인(`tools/check_review_save.py after 408`): 목록 `아직 등록된 KAMF 리뷰가 없습니다.` · KAMF 칸 `리뷰 0건` · 콘솔 에러 0 · 넘침 0 — `seoul` 실데이터는 저장 전 상태 그대로.

스크린샷: 라이브 `406-live-1440-review-save-ko.png`(+`-card`·`-rate`) · `406-live-1440-review-save-{en,vi,ja,zh}.png`(+`-card`·`-rate`) · `407-live-390-review-save-ko.png`(+`-card`·`-rate`) / 정리 후 `408-after-1440-…`(+`-card`·`-rate`) · `409-after-390-…`(+`-card`·`-rate`) / 최종 배포본(`r2`) `414-live-1440-review-save-…` · `415-live-390-review-save-ko.png` / 정리 후 `416-after-1440-…` · `417-after-390-…`(`412`·`413`은 r2 배포 직후 0건 확인). 로컬(`local` 모드) 검증 스크린샷은 저장소에 넣지 않았다.

### 4. 남은 일 / 참고
- 저장 API는 **IP당 시간 10회** 제한(`reviewRateLimitPerHour`). 같은 손님이 10분 안에 같은 글을 다시 올리면 `duplicate:true`로 기존 리뷰를 돌려준다(중복 저장 없음).
- 손님 화면의 `store_key`는 실증 두 매장(`seoul`·`yenspa`)만 쓴다. 공공데이터 매장은 아직 KAMF 리뷰 저장 대상이 아니고, `yenspa`는 국내(`country: 'kr'`)가 아니어서 실시간 비교 카드에 KAMF 칸이 뜨지 않는다(카드·목록은 저장·표시 가능).
- 사장님 화면에서 손님이 남긴 KAMF 리뷰를 모아 보는 목록은 아직 없다(손님 매장 페이지·비교 카드 집계까지만).

## 2026-12-12 (12차) — 사장님 「옆집 10곳 실시간 리뷰·평점 비교」 + 소상공인365 동네 매출·유동인구 바로가기

지시: 경쟁업체 고객 유입·매출을 물었고, 개별 매장 실매출은 비공개·소상공인365는 오픈API 미개방이라 **"옆집 10곳 실시간 리뷰·평점 비교부터 넣고 소상공인365 바로가기를 연결하자"**에 `"그러자"`로 확정.

### 1. 바꾼 것
- `assets/app.js` `renderOwnerHome()`의 `내 주변 상권 · 옆집 분석` 카드 — 옆집 표에 **`평점·리뷰` 열**을 넣고, 각 행에 **`실시간 조회`** 버튼. 누른 그 한 곳만 `GET https://b2b-aidodo-api.onrender.com/v1/kamf/place-analyze`를 호출해 **G ★4.2·10 / N 리뷰 78 / K 미등록** 처럼 세 플랫폼을 한 줄씩. 각 칩은 그 매장의 Google Maps·NAVER Place·Kakao Map 원문 링크.
- 페이지 진입 시 **자동 호출 0건**(IP당 시간 120회 제한 보호). 보조 버튼 `위 3곳 한 번에 조회`는 **순차 호출**(한 곳씩, 첫 실패에서 중단) — 10곳 동시 폭격 없음.
- 캐시: 손님 화면과 **같은 6시간 localStorage 캐시 공유**. `assets/iksan.js`에 `KAMF_IKSAN.rateCache(o)` / `rateGet(o, force)` 노출. 캐시가 있으면 버튼 대신 값을 즉시 그리고 `저장값 19:45`로 표기, `↻`로 재조회하면 `실시간 19:45`.
- 표시 규칙(지어낸 수치 0): `status ok` + `rating` → `★4.2·리뷰수`, 별점 없이 리뷰만 → `리뷰 78`, `reason no_rating_on_place` → `평점 없음`, `link_only` → `미확인`, `unavailable` → `미등록` — 숫자를 채우지 않고 원문 링크만.
- **소상공인365 바로가기**: `주변 매장 지도에서 보기` 옆에 `소상공인365 동네 매출·유동인구 보기 ↗`(`https://bigdata.sbiz.or.kr/#/hotplace/gis`, `target=_blank rel=noopener`) + 안내문 **"옆집 한 곳의 실제 매출은 공개되지 않습니다. 행정동·업종의 월평균 추정 매출과 유동인구는 소상공인365에서 직접 확인"**(5개국어).
- 5개국어 + 390px 대응: `.ow-nei`를 640px 이하에서 **한 매장 두 줄 블록**으로 바꿔(이름·거리 / 업종·AI 연동 / 평점 한 줄) 가로 스크롤 없이 읽히게.
- 캐시 버스팅: `index.html` `app.js?v=20261212dc` · `iksan.js?v=20261212cz` · `place.css?v=20261212cz` · `sw.js` `kamf-v41-20261212owner-live-rate-r2`.

### 2. 라이브 검증 (Chrome headless · https://kamf.aidodo.kr/?mode=owner#owner · `tools/check_owner_live_rate.py live`)
| 항목 | 1440 | 390 |
|---|---|---|
| 옆집 표 열 | 상호명 · 거리 · 세부 업종 · **평점·리뷰** · AI 연동 (10행) | 동일(블록형) |
| 진입 시 API 호출 | **0건** | 0건 |
| `실시간 조회` 클릭 | 호림돈오리 **G ★4.2·10 / N 리뷰 78 / K 미등록**(실측) | 동일 |
| 미확인 처리 | 야콘본가 **G 평점 없음 / N 미등록 / K 미등록**(숫자 없음) | 동일 |
| 두 번째 실측 | 까치골식당 **G ★4.0·2 / N 리뷰 31 / K 미확인** | 동일 |
| 재조회 | `↻` → 새 요청 1건, `실시간` 표기 갱신 | 동일 |
| 새로고침 | **새 요청 0건** · `저장값 19:45` 즉시 표시(6시간 캐시) | 동일 |
| 일괄 버튼 | `위 3곳 한 번에 조회` → 순차 3건, 3곳 모두 채움 | 동일 |
| 소상공인365 | 버튼 노출 · `bigdata.sbiz.or.kr/#/hotplace/gis` · `_blank`/`noopener` | 동일 |
| 5개국어 | KO·EN·VI·JA·ZH 헤더·버튼·칩 문구 정상 | KO 동일 |
| 레이아웃 | 가로 넘침 0(`docW=clientW=1440`) | 넘침 0(`390=390`) |
| 콘솔·페이지 에러 | 0 | 0 |
| 회귀(손님 화면) | 서울식당 홈·정보 탭 4칸 평점 카드 그대로(NAVER 리뷰 91 · Kakao ★5.0) · 에러 0 | 동일 |

스크린샷: 로컬 `394-local-1440-owner-live-rate-{ko,en,vi,ja,zh}.png`(+`-card`·`-table`) · `395-local-390-…` · `396-local-390-…-loaded-ko.png` / 라이브 `397-live-1440-…-{ko,en,vi,ja,zh}.png`(+`-card`·`-table`) · `398-live-390-…` · `401-live-1440-owner-live-rate-ko.png`(일괄 조회 후) · 회귀 `399`·`400`.

## 2026-12-12 (11차) — 실시간 평점 비교 카드를 `내 의견으로 AI 비서가 리뷰 쓰기` 바로 위로

지시: `"이걸 앞으로 빼줘 ai평점주기 바로 위로"` — 직전 10차에서 정보 탭에 넣은 **`구글·네이버·카카오·KAMF 평점·리뷰 실시간 비교` 4칸 카드**를 손님이 먼저 보는 **홈 탭**으로 올리고, `내 의견으로 AI 비서가 리뷰 쓰기` 카드 **바로 위**에 둔다.

### 1. 바꾼 것
- `assets/app.js` `plPanelHome(d, st)`: `plReviewCard(d)` 섹션 **바로 위**에 `<section class="pl-sec"><div class="pl-card pl-rate-card">rateCard(d)</div></section>` 삽입 — 두 섹션이 형제로 이어지고 간격 18px.
- `renderPlace()`: 실시간 조회 조건을 `plTab === 'info'` → `(plTab === 'home' || plTab === 'info')`로 넓혀 **홈 탭에서도 즉시 `KAMF_IKSAN.mountLive(plLiveRateHost)`** 호출. 탭당 한 번만 렌더되므로 `id="plLiveRateHost"` 중복 없음.
- 정보 탭의 같은 카드도 그대로 유지(요청 범위 안 — 두 탭 어디서 봐도 같은 실시간 값). 해외 매장(옌 스파)은 기존 연동 상태 카드가 같은 위치로 올라온다.
- 캐시 버스팅: `index.html` `assets/app.js?v=20261212da` · `sw.js` `kamf-v40-20261212rate-above-review`.

### 2. 라이브 검증 (Chrome headless 160 · https://kamf.aidodo.kr/#store-seoul · `tools/check_rate_above_review.py`)
| 항목 | 1440 | 390 |
|---|---|---|
| 카드 순서 | 평점 카드 top 1511 < 리뷰 카드 top 1864, **형제로 바로 앞(간격 18px)** | 1955 < 2532, 동일 |
| 카드 제목 | `구글 · 네이버 · 카카오 · KAMF 평점·리뷰 실시간 비교` (`실시간 조회 19:36 · 확인된 값만 표시`) | 동일 |
| 실제 값 | Google `평점 없음 · 바로가기` · NAVER `리뷰 91`(방문자 67·블로그 24, 별점 표시 없음, `음식이 맛있어요 24·친절해요 13·재료가 신선해요 9`) · Kakao `★ 5.0`(블로그 8·평점 참여 5) · KAMF `리뷰 0건` | 동일 |
| 한 줄 요약 | `Google 평점 없음 · 네이버 리뷰 91 · 카카오 ★5.0 · 리뷰 8` | 동일 |
| 레이아웃 | 4칸 가로(카드 높이 335px) · 가로 넘침 0(`docW=clientW=1440`) | 2×2(카드 높이 559px) · 넘침 0(`docW=clientW=390`) |
| 콘솔·페이지 에러 | 0 | 0 |
| 회귀 | 정보 탭 4칸 정상 유지(같은 값) | 동일 |
| 옌 스파(해외) | 연동 상태 카드가 리뷰 카드 바로 위 · 에러 0 | 동일 |

스크린샷: `384-live-1440-place-home-rate-above-review.png`(+`-card.png`) · `385-live-390-place-home-rate-above-review.png`(+`-card.png`) · 옌 스파 `386`·`387`.

## 2026-12-12 (10차) — 손님 매장 상세에 구글·네이버·카카오·KAMF 실시간 평점·리뷰 연결

지시: `https://b2b-aidodo-api.onrender.com/v1/kamf/place-analyze` API를 **손님 화면**(공공데이터 매장 카드의 `정보 보기` 모달·카드·상세)에 연결. 카드에서 **`구글·네이버·카카오 분석`** 버튼 또는 매장 상세를 열면 즉시 조회해 **4칸 비교**를 실시간으로 채우고, 확인된 값만 표시, 캐시·로딩·오류 처리, 5개국어, sw 버전 상향, `main` 푸시, 라이브 검증.

### 1. 어디에 붙였나
- `assets/iksan.js`에 실시간 평점 레이어 신설(`RATE_API`, `rateCacheGet/Set`, `fetchRate`, `liveHTML`, `liveLoadingHTML`, `liveErrorHTML`, `mountRate`).
- **진입 경로 3곳** — ① 카드의 `구글·네이버·카카오 분석` 칩(`data-ikrate-open`) ② 카드 `정보 보기` 버튼·지도 핀 팝업 `매장 정보 보기`(`data-ikopen` → `openDetail`) ③ 국내 실증 매장(서울식당) 정보 탭 카드(`plLiveRateHost`). 세 경로 모두 같은 파라미터(`name·address·dong·lat·lng`)로 `GET /v1/kamf/place-analyze`를 호출한다.
- 호출 시점: 상세를 여는 즉시. 카드에서 미리 호출하지 않는다(시간당 120회 제한·서버 부하 보호).

### 2. 표시 규칙 (지어낸 수치 0)
- 4칸: `Google · NAVER · Kakao · KAMF`. 각 칸에 응답의 `rating`(★, `ratingScale` 반영)·`ratingCount`·`reviewCount`·`reviewCounts`(visitor/blog)·`keywords`(상위 3개)만 표시.
- `status: link_only` → **`미확인 · 바로가기`**(값 자체가 링크), `unavailable` → `미등록 · 바로가기`, `reason: no_rating_on_place` → `평점 없음 · 바로가기`(매장은 확인·평점 없음). 수치는 절대 채우지 않는다.
- 네이버 별점이 없으면 `별점 표시 없음`, 카카오는 ★·평점 참여 수·블로그 리뷰 수를 그대로.
- 4칸 아래 `KAMF 한 줄 요약`(클라이언트에서 현재 언어로 조합), `원본 페이지: Google Maps · NAVER Place · Kakao Map`, `확인된 값만 표시` 안내.

### 3. 캐시·로딩·오류
- `localStorage(6시간) + 메모리` 캐시. 같은 매장을 다시 열면 **`저장된 조회값 HH:MM`**으로 즉시 표시(요청 0회). 카드 칩도 `Naver 91 · Kakao ★5.0 ↻`처럼 캐시 값을 보여 준다.
- 로딩: 스피너 + 4칸 스켈레톤 + `처음 조회는 서버 기동으로 몇 초 더 걸릴 수 있습니다`.
- 오류: 429 → `요청이 잠시 몰렸습니다. 1분 뒤 다시 시도`, 5xx/네트워크 → `서버 응답이 없습니다`, 그 외 → `아래 링크에서 직접 확인`. 어떤 경우에도 4칸은 지도·리뷰 페이지 링크를 유지하고 `다시 조회` 버튼으로 재시도.

### 4. 그 밖
- 국내 실증 매장(서울식당) 정보 탭: 정적 `구글·네이버·KAMF` 카드를 **실시간 4칸 카드 하나로 교체**(중복·정적 값 제거). 주소는 `(신동 811-1)` 괄호를 떼어 보내 카카오 매칭률을 올렸다 → ★5.0(5) 일치. 해외 매장(옌 스파)은 기존 연동 상태 카드 유지.
- 5개국어: 새 문구 전부 KO·EN·VI·JA·ZH. 언어를 바꾸면 열려 있는 평점 카드도 현재 언어로 다시 그린다(`KAMF_IKSAN.refreshLang`).
- 캐시: 자산 `?v=20261212cy` · `sw.js` `kamf-v39-20261212live-rate3`.

### 5. 라이브 검증 (Chrome headless · https://kamf.aidodo.kr, 실제 공공데이터 매장 클릭)
| 항목 | 결과 |
|---|---|
| 서울식당(익산 신동) | Google `평점 없음 · 바로가기`(Places API 매장 확인·평점 없음) · NAVER `리뷰 91`(방문자 67·블로그 24, 별점 표시 없음, `음식이 맛있어요 24·친절해요 13·재료가 신선해요 9`) · Kakao `★ 5.0`(블로그 8·평점 참여 5) · KAMF `리뷰 0건` |
| 스타벅스(익산 영등동) | Google `★ 4.4` 리뷰 37 · NAVER `리뷰 1,232`(방문자 1,145·블로그 87, `커피가 맛있어요 761·디저트 292·음료 273`) · Kakao `미확인 · 바로가기`(동일 매장 확정 못 함) |
| 진입 경로 | 카드 칩·`정보 보기`·지도 팝업 모두 모달 4칸 채움 확인 |
| 캐시 재열기 | 닫고 다시 열기 0.1초대, `저장된 조회값` 표시, 요청 0회 |
| 5개국어 | KO·EN·VI·JA·ZH 모달 문구 전환(언어별 스크린샷 369~372) |
| 오류 처리 | 429 강제 응답 → 안내 + 4칸 링크 유지 → `다시 조회`로 정상 복구 |
| 레이아웃 | 1440 4칸(modal 640px) · 390 2×2(121px) · 가로 넘침 0(`docW = clientW`) |
| 콘솔·페이지 에러 | 0 (전 흐름) |

스크린샷: `364` 서울식당 4칸(1440) · `365`·`368` 로딩 · `366` 캐시 재열기 · `367` 스타벅스(카카오 미확인) · `369`~`372` EN·VI·JA·ZH · `380`·`382` 서울식당 정보 탭(실시간 카드 단일) · `374`~`376` 모바일 390 카드 칩·로딩·4칸  · `378`~`379` 카드 칩 전/후 · `381`·`383` 옌 스파 기존 카드

## 2026-12-12 (9차) — 용인시 기흥구 18,498곳 지도 탑재 · 지역 전환 · 사장님 「주변 상권·옆집 분석」

지시: **"2번으로 용인시 기흥구"**(익산시에 이어 두 번째 지역) → **"사장한데는 주변상권 분석만 해줘. 내 가계와 같은 업종, 혼밥 등 그리고 사장들은 옆집 상황을 가장 궁금해 해"**

### 1. 용인시 기흥구 전수 적재 (DB + 지도)
- 원본: `work/kamf-merchant-db/raw/stores_20260930.zip` 내 `소상공인시장진흥공단_상가(상권)정보_경기_202609.csv`(365MB)를 **스트리밍 추출** → `raw/giheung_202609.csv` (`extract_giheung.py`). ZIP을 통째로 풀지 않음.
- `시군구명 == '용인시 기흥구'` **18,498건 전수, 좌표 유효 18,498 (무효 0)**. 경기 파일의 용인은 처인구 14,879 · 기흥구 18,498 · 수지구 12,814로 분리되어 있음.
- `kamf_merchants.db`에 **추가 적재**(기존 전북 97,942 유지, `append_region.py`) → **116,440건**. 기흥구 대분류 10 · 중분류 75 · 소분류 241 · 법정동 18 · 행정동 15. 백년가게·백년소공인 매칭 0건(기흥구 해당 없음).
- 지도용 경량 JSON: `data/giheung-merchants.json` 3.48MB · 18,498 items (`export_region.py`, `bounds`/`center` 포함).
- 업종 분포: 음식 3,908 · 과학·기술 3,878 · 소매 3,551 · 교육 2,066 · 수리·개인 1,981 · 부동산 876 · 시설관리·임대 851 · 예술·스포츠 809 · 보건의료 488 · 숙박 90. 행정동 상위: 구갈동 3,225 · 중동 3,153 · 영덕동 2,047 · 보정동 1,950.

### 2. kamf.aidodo.kr 지역 전환
- `assets/iksan.js`를 **다지역 데이터 레이어**로 개편: `REGIONS = { iksan, giheung }`, 지역별 지연 로드·캐시, 클러스터 재구성, 지역별 업종/행정동 필터·합계·빈 결과 문구.
- 검색·지도 영역 바로 위에 **지역 스위치** `지역 [익산시 13,869곳] [용인시 기흥구 18,498곳]`(aria-pressed, 5개국어). 전환 시 해당 지역 bounds로 지도 이동·클러스터·카드 20건 재구성.
- 히어로·DB 현황·i18n 메타·`llms.txt`·JSON-LD 설명을 두 지역 기준으로 갱신. 하단에 `익산시 13,869곳 · 용인시 기흥구 18,498곳 실시간 지도 탑재` 줄 추가, 기흥구 현황 카드 신설.
- 기존 기능 회귀 없음: 통합 검색, 관련도 정렬, 20건 페이징(더 보기 20), 핀 팝업·상세 모달, 업종/행정동 필터, AI 스캔, 상황 칩, 5개국어.

### 3. 사장님 화면 — 「내 주변 상권 · 옆집 분석」 전면 배치 (실데이터)
- 사장님 홈 첫 카드로 이동, 플랫폼 설명 H2·긴 리드 문단 제거(부가 설명 축소).
- **① 내 가게와 같은 업종**: 반경 500m 한식 **70곳**(전체 497곳 중) · 1km **274곳**(전체 2,221곳 중).
- **② AI 연동 vs 사장님 미연동**: 같은 업종 500m 70곳 — AI 연동 **0** · 미연동 **70** / 전체 500m 497곳 — AI 연동 **1(내 가게)** · 미연동 **496**. 혼밥·단체·외국인 응대는 공공데이터에 없는 속성이라 연동된 매장만 셀 수 있음(0곳)을 명시.
- **③ 옆집**: 반경 500m 같은 업종 거리순 **10곳** 실제 상호·거리(m)·세부 업종·AI 연동 여부 — 호림돈오리(45m) · 야콘본가(47m) · 까치골식당(108m) · 오복식당(112m) · 솜리보쌈(123m) … 전부 `미연동`.
- 값은 `KAMF_IKSAN.ownerStats()`가 매 렌더마다 DB에서 재계산(하드코딩 없음). 연동 매장은 `LINKED`(실증 1호 서울식당, 이름+도로명주소 대조)만 `AI 연동`으로 표시.
- 평점·리뷰 화면의 「주변 동종 업종 비교」도 예시 라벨을 제거하고 실집계임을 명시, 익산 총계 하드코딩(13,869)을 DB 값으로 교체.

### 4. 이번 배포 검증 (로컬 http.server + Chromium headless)
| 항목 | 결과 |
|---|---|
| 지역 전환 | 익산 13,869 ↔ 기흥구 18,498, aria-pressed·섹션 제목·합계 문구 동기화 |
| 기흥 지도 | 클러스터 17개 · 핀 렌더 · 검색 `미용실` 984곳 · 20건→40건 페이징 · 상세 모달 · 구갈동 필터 6곳 |
| AI 스캔 | 기흥 지도 영역 2,222곳(소매 647·음식 555·과학·기술 256·수리·개인 227) |
| 핀 팝업 | 검색 결과 핀 300개 · 클릭 팝업(상호·업종·주소·`매장 페이지 열기`) |
| 5개국어 | KO·EN·VI·JA·ZH 지역 버튼·섹션·합계·빈 결과 문구 / 사장님 카드 ①②③ 전부 번역 |
| 사장님 카드 | 1440·390 모두 첫 카드, ①②③·옆집 10행 표시, 콘솔 에러 0 |
| 가로 넘침 | 1440 `docW 1440 = clientW` · 390 `docW 390 = clientW` (검색·필터·모달·사장님 화면 포함) |
| 콘솔 에러 | 0 (지도·검색·전환·스캔·팝업·모달·사장님 화면 전 흐름) |

스크린샷: `310`~`316` 지역 전환(익산·기흥·검색·상세·동필터·AI스캔·복귀) 1440 · `320`~`322` 모바일 390 · `302`~`303` 사장님 옆집 분석 1440/390 · `304`~`307` EN·JA·ZH·VI · `287`~`290` 지역 EN/JA·AI 요약·핀 팝업
- 캐시: 자산 `v=20261212be` · SW `kamf-v36-20261212giheung4`

### 5. 라이브 검증 (`https://kamf.aidodo.kr/`, 2026-12-12 · Chromium headless 1440×900 / 390×844)
| 항목 | 결과 |
|---|---|
| Pages | 빌드 `built` (commit `8d1eaca`) · `/data/giheung-merchants.json` 200 (3,476,141 bytes) · 자산 `v=20261212be` · SW `kamf-v36-20261212giheung4` |
| 지역 스위치 | `익산시 13,869곳` ↔ `용인시 기흥구 18,498곳`, 전환 후 섹션 `용인시 기흥구 매장`, 합계 `18,498곳 · 실시간 지도 탑재`, 카드 20건 |
| 기흥 지도 | 클러스터 17 · 검색 `미용실` 984곳 · 결과 핀 300 · 20건 더보기 · AI스캔 18,498곳(음식3,908·과학기술3,878·소매3,551·교육2,066) |
| 모바일 390 | 지역 버튼 144/181px 한 줄 · 기흥 20카드 · 검색 `치과` 488곳 · 넘침 0 |
| 사장님 옆집 | 첫 카드 `내 주변 상권 · 옆집 분석` · 500m 한식 70/497 · 1km 274/2,221 · AI 연동 0 vs 미연동 70 · 전체 1(내 가게) vs 496 · 옆집 10행 |
| 평점·리뷰 화면 | 주변 동종 표 실집계: 500m `70곳 한식 / 전체 497곳` · 1km `274 / 2,221` · 익산 `한식 1,887 · 13,869` (#reviews 직접 진입 시 상권 DB 지연 로드 재시도 보강) |
| 콘솔·넘침 | 콘솔 에러 0 · `docW == clientW` (1440·390, 디렉터리·사장님·리뷰 전 화면) |

라이브 스크린샷: `350`~`357` (지역·검색·스캔·모바일·사장님 KO/EN) · `358`~`359` 사장님 평점·리뷰 실집계 1440/390

## 2026-12-12 (8차) — 첫 화면을 소상공인 매장 디렉터리 + 지도 중심 탐색으로 전면 분리

지시: **"캄프에서 보여야 함. 그리고 지금 캄프내용은 소상공인 사장님 관리자 화면으로 이동"** → **"구글도 네이버도 맛집이라고 치면 일단은 지도를 펼치는데, 우리도 그냥 지도 펼친 상태에서 거기에 타겟을 정해줄까?"**(확정) → **"통합 검색 + 지도 3단 구조"**(확정) → **"AI 지도 타겟팅 3가지 모두"**(확정).

### 1. 첫 화면 = 공개 소상공인 매장 디렉터리 (지도 중심)
- **상단 통합 검색창 1개 + 빠른 칩 4개(`지금 영업중`·`단체 가능`·`익산`·`나트랑`) + 상황 칩 4개(`혼밥`·`8명 회식`·`외국인 손님`·`부모님과`)**. 키워드는 즉시 필터, 문장은 `AI로 찾기`(또는 Enter)로 매장 확인 정보(실시간 영업 상태·메뉴·단체 인원·지역·응대 언어)와 대조.
- **`AI 한 줄 요약`** 박스: 매칭 매장과 이유(`“지금 영업 중인 고기집” — 맞는 매장 1곳: 서울식당 · 지금 영업 중 · 22:00까지 · 한식 · 고기`), 매칭이 없으면 왜 없는지(`서울식당: 브레이크타임 …`), 확인되지 않은 조건은 `매장 확인 정보에 없는 조건: 라임, 족욕`으로 그대로 표기. **외부 AI로 보내지 않고 이 화면에서 계산**한다고 명시.
- **중단: Leaflet 1.9.4(로컬 벤더링) + OpenStreetMap 타일 지도(API 키 불필요)** + 오른쪽 매장 카드. 데스크톱은 지도/카드 2단, 모바일(≤900px)은 지도 위·카드 아래.
  - 좌표는 2026-12-12 지도 조회로 확인: **서울식당 `35.9590134, 126.9641655`**(Google cid=7983640968865421234 · Kakao place 1637577717, 주소 동서로33길 76 일치), **옌 스파 `12.2343741, 109.195319`**(Google, 주소 132/23 Hùng Vương · 전화 +84 905 072 018 일치).
  - 지도는 첫 실증 매장(서울식당·익산)에서 시작하고, `2곳 전체 보기` 버튼으로 두 매장을 함께 봅니다. JSON-LD에 `geo` 좌표 추가.
- **핀 한 줄 AI 말풍선**: `지금 가능 · 단체 8명 · 5개국어 AI` / `지금 가능 · 아로마·핫스톤 · 3개국어 응대` — 핀 위 영구 툴팁(클릭 통과)로 플레이스에 들어가기 전에 비교.
- **핀 팝업**: 매장명·업종·주소·한 줄 요약 + `매장 페이지 열기`. 핀 클릭 → 팝업, 카드(본문) 클릭 → 플레이스 진입, 카드의 `지도에서 보기` → flyTo.
- **`이 지도 안에서 AI 스캔`**: 지도를 드래그/줌하면 버튼이 활성화되고, 현재 bounds 안의 매장만 골라 핀·카드에 `지금 가능` / `17:00 오픈` / `휴무` 배지를 표시. 영역에 매장이 없으면 `현재 지도 영역에 등록된 실증 매장이 없습니다 · 전체 매장 보기`.
- **지도 폴백**: Leaflet 미로드 또는 타일 3회 실패 시 지도 대신 안내 + 매장 목록(버튼)으로 대체하고 지도 바를 숨깁니다.
- **하단**: 전국 소상공인 DB 현황(2,753,776곳 · 247개 업종 · **수집 완료 0건 · 매일 03:30 순차 수집 예정**) + B2B 안내(`https://aidodo.kr/directory/`, 기업 108,358곳 · 바이어 32,379곳(190개국) · 2026-12-12 조회) + 사장님 로그인 CTA.

### 2. 매장 플레이스와 관리자 화면 분리
- 매장 플레이스: `#store-seoul` · `#store-yenspa`(+`/menu`·`/reserve`·`/info`), 상단 **`← 매장 지도로 돌아가기`** 와 `다른 실증 매장` 링크. 옌 스파는 코스·예약·이용 절차·베트남 시간(ICT) 기준 영업 상태로 별도 렌더.
- 지금의 KAMF 매장 관리·플랫폼 내용은 **`사장님 로그인`(체험 모드) 뒤 관리자 화면** 그대로: `#owner`·`#ai`·`#edit`·`#reviews`·`#dir`(15곳 동의 데모)·`#verified`·`#about`. 15곳 샘플은 공개 화면에서 내리고 동의 데모로만 유지.

### 3. 이번 배포 검증 (로컬 서버 + 라이브)
| 항목 | 결과 |
|---|---|
| 5개국어 | KO·EN·VI·JA·ZH 전환 시 디렉터리·지도·AI 요약·상황 칩 번역, 한글 잔여 0(언어명 `한국어` 제외) |
| 지도 | 타일 12장 로드 · 핀 2 · 말풍선 2 · 팝업 정상 |
| AI 검색 | `지금 영업 중인 고기집` → 서울식당 1곳, `라임 족욕 스파` → 옌 스파 + `라임, 족욕` 미확인 표기 |
| 상황 칩 | 8명 회식 1곳 · 외국인 손님 2곳 · 부모님과 1곳 · 혼밥 0곳(속성 미확인 안내) |
| AI 스캔 | 드래그 전 비활성 → 후 활성, 스캔 시 핀·카드 `지금 가능`, 빈 영역 안내 + 전체 보기 복귀 |
| 폴백 | 타일 차단 시 폴백 카드 2개 표시 |
| 가로 넘침 | 1440·1280·390·320 모두 `docW == clientW` |
| 콘솔 에러 | 0 (기본 흐름 전체) |
| 관리자 | 로그인 모달 → 체험 모드 → 사장님 홈·리뷰 분석 정상 |

### 라이브 검증 (`https://kamf.aidodo.kr/`, 2026-12-12 · Chrome headless 1440×900 / 390×844)
| 항목 | 결과 |
|---|---|
| 배포 | `index` v=20261212ay · `/assets/vendor/leaflet.js` 200 · `/assets/vendor/leaflet.css` 200 · SW `kamf-v25-20261212map1` |
| 지도 | OSM 타일 12장 로드 · 핀 2 · AI 말풍선 2 (`지금 가능 · 단체 8명 · 5개국어 AI` / `지금 가능 · 아로마·핫스톤 · 3개국어 응대`) |
| AI 검색 | 문장 `지금 영업 중인 고기집` → 서울식당 1곳 + AI 한 줄 요약 |
| 상황 칩 | `외국인 손님` 2곳(서울식당 5개국어 AI / 옌 스파 베트남어·영어·한국어), `8명 회식`·`부모님과` 각 1곳, `혼밥` 0곳(속성 미확인 안내) |
| AI 스캔 | 드래그 후 활성 → `지도 안 실증 매장 2곳 — 서울식당 · 지금 가능 / 옌 스파 Nha Trang · 지금 가능`, 카드·핀 배지 동기화 |
| 핀 팝업 → 플레이스 | 서울식당 팝업(요약·주소·`매장 페이지 열기`) → `#store-seoul`, 플레이스 상단 `← 매장 지도로 돌아가기` 확인 |
| 5개국어 | EN·VI·JA·ZH 첫 화면 한글 잔여 0 · 지도·칩·요약 모두 번역 |
| 가로 넘침 | 1440 `docW 1440 = clientW` · 390 동일 · 플레이스/관리자 화면 동일 |
| 콘솔 에러 | 0 (지도·검색·스캔·팝업·플레이스·관리자 전 흐름) |

- 후속(같은 날): 문장 검색의 자유 키워드 규칙 정교화 — 구조 조건(영업·단체·지역·업종)이 있으면 확인되지 않은 단어는 `매장 확인 정보에 없는 조건`으로만 알리고, 구조 조건이 없을 때만 키워드 일치를 요구합니다(`라임 족욕 스파` → 옌 스파 + 라임·족욕 미확인 / `부산 횟집` → 0곳 / `서울식당` → 1곳). 자산 `v=20261212az` · SW `kamf-v26-20261212map2`.

라이브 스크린샷: `121`~`138` (`121-live-1440-first-screen-ko` · `122-live-1440-ai-search-ko` · `123-live-1440-sit-foreign-ko` · `124-live-1440-scan-ko` · `125-live-1440-pin-popup-ko` · `126-live-1440-place-seoul-ko` · `128-live-1440-place-yenspa-ko` · `129-live-1440-owner-home-ko` · `130`~`133` EN·VI·JA·ZH 첫 화면 · `134`~`138` 모바일 390)

## 2026-12-12 (7차) — 고객용 플레이스 첫 화면 + 사장님 로그인 분리 · 사람과 AI 비서가 같이 보는 매장 페이지

지시: **"캄프가 지금보이는건 사장이 로그인 후 내용이고 고객들이 보는건 네이버 플레이스나 구글 플레이스 이어야지"**
추가 지시: ① **"네이버나 구글은 사람만 봤다면 kamf는 ai비서와 사람이 같이보는것"** ② **"관리자 화면에 구글과네이베 평점과 리뷰 분석 등. 추가메뉴"** ③ **"내 주변 같은 업종과 비교 분석도 추가"** ④ **"리뷰나 평점도 사람에 의견반영하여 ai비서가 작성"**

### 1. 기본 첫 화면 = 고객용 플레이스 (`https://kamf.aidodo.kr/`)
- 상단은 매장명 · 언어 · `사장님 로그인` · `☰` 만 남김. 히어로에 매장명·한 줄 소개·**현재 영업 상태 실시간 계산**(한국 시간 기준: 영업 중 / 브레이크타임 / 영업 전 / 영업 종료 / 휴무일) · `전화하기 · 지도·길찾기 · QR·공유`(실제 QR SVG 생성, `qrcode-generator` vendored) · 주소·전화·영업시간 요약
- **매장 사진 자리 3컷은 예시 이미지 없이 빈 자리**로 두고 "사진 준비 중" 안내(과장·가짜 사진 금지)
- 탭 4개: **홈 · 메뉴 · 예약·문의 · 정보** (`#menu` `#reserve` `#info` 딥링크)
  - 홈: 영업시간·매장 정보 카드 + **사람이 보는 것 / AI 비서가 읽는 것** 2단 정리 + `내 의견으로 AI 비서가 리뷰 쓰기` + AI 매장 매니저 대화
  - 메뉴: 삼겹살 13,000 · 제육볶음 12,000 · 김치찌개 10,000 (매장 확인 값) · 기본 구성 · 매장 확인 후 추가 안내
  - 예약·문의: 예약 안내(전화·영업시간·브레이크·휴무·단체 8명·1층/2층 루프탑) + **예약 문의 정리(화면 예시)** — 입력·전송·저장 없음, 복사해서 전화로 사용
  - 정보: 주소 복사 · 요일별 영업시간(오늘 표시) · 층별 안내 · 주차 · Google 지도 · AI가 읽는 정보
- **AI 매장 매니저(고객용)**: 매장 확인 정보만으로 메뉴·영업시간·예약·위치·단체석에 답변(5개국어). 매칭되지 않으면 전화번호 안내로 정직하게 끝냄

### 2. 사람 + AI 비서 공용 (추가 지시 ①)
- 히어로 배지 `사람 + AI 비서 공용` · 안내 스트립(`사람에게는 이 플레이스 페이지로, 손님의 AI 비서에게는 같은 정보를 JSON-LD · llms.txt로`)
- **`AI가 읽는 정보` 모달**: 이 페이지의 **실제 JSON-LD(Restaurant)를 파싱해 그대로 표시** + **실제 `/llms.txt` 원문 로드** + `llms.txt · robots.txt · sitemap.xml` 링크, "노출 순위는 각 AI가 정하며 KAMF는 보장하지 않습니다" 명시
- 사장님 홈에도 `사람 방문 + AI 비서 조회` 카드(노출 준비도·한계·집계 미연동 고지)와 같은 모달 진입

### 3. 사장님 화면은 로그인(체험) 뒤로 분리
- `사장님 로그인` 모달: **AIDODO 통합 계정(cloud.aidodo.kr/account/)** 안내(연동 준비 중 명시) + **체험용 사장님 모드**(실제 로그인 없이, 변경은 이 브라우저 화면에만·저장/전송 없음)
- 사장님 워크스페이스 `#owner` · `#ai`(기존 AI 워크스페이스) · `#edit` · `#reviews` · `#directory` · `#verified` · `#about`
  - **사장님 홈**: 지금 매장 상태 · 사람+AI 비서 노출 · 고객 문의·예약 · AI 학습자료/노출 현황 · 평점·리뷰 분석 · 통합 계정 · 플랫폼 도입 안내
  - **매장 정보 편집**: 전화·주소·영업시간·브레이크·라스트오더·휴무·메뉴 가격 → 저장하면 **고객 페이지와 영업 상태가 즉시 함께 변경**(체험 모드, 이 브라우저에만). 초기화 버튼
- 고객 화면에서 푸터·드로어의 사장님 화면 링크를 누르면 로그인 모달로 연결

### 4. 평점·리뷰 분석 + 주변 동종 업종 비교 (추가 지시 ②③)
- **Google Place / NAVER Place 카드**: 기본 상태 **`미연동 (매장 URL 연결 전)`**, 매장 URL 입력·저장(체험), **`체험 예시 보기` 토글을 켜야만** 예시 평점·리뷰 수·6개월 추이가 표시되고 `체험 예시 · 실제 데이터 아님` 라벨 고정
- **리뷰 AI 분석 요약**(예시 라벨): 강점(음식 맛·가성비·루프탑·친절) / 개선점(브레이크타임 혼동·주차 안내 부족·주말 대기) / **AI 응대 개선 제안 3종 → `AI 답변 규칙에 반영`** 시 고객용 AI 매장 매니저 답변에 실제로 그 문장이 추가됨(체험)
- **주변 동종 업종 비교(반경 500m~1km·한식/고기집)**: 평점·리뷰 수·강점 키워드·**AI 노출 준비도(JSON-LD·llms.txt·robots)** 비교표. 내 매장은 `미연동/분석 전`, 주변 열은 `(예시)` 표기, `체험 예시 데이터` · `상권 DB 연동 준비 중` 라벨 + "연동 전에는 수집하지 않습니다" 고지. 강점·보완 액션 제안 포함

### 5. 손님 의견 → AI 리뷰 초안 (추가 지시 ④)
- 고객 홈 탭에 **`내 의견으로 AI 비서가 리뷰 쓰기`**: 별점(1~5) + 한 줄 소감 입력 → **손님이 쓴 문장만** 문장부호·줄바꿈만 다듬어 초안 생성(없는 내용 생성 금지, 소감이 비면 생성 거부) → `초안 복사`, "등록은 손님이 직접" 안내
- 사장님 리뷰 분석에 **`사람이 남긴 의견 → AI 초안 리뷰`** 카드로 연결(이 브라우저에서 작성된 의견 표시·`체험` 라벨, 실제 도입 시 확인·등록된 리뷰만 집계한다는 고지)

### 6. 유지한 필수 요소
- 5개국어(KO·EN·VI·JA·ZH) 전환 — 플레이스·사장님 화면 신규 문구 전부 번역(모바일은 헤더 언어 셀렉트)
- PWA(`manifest.webmanifest` 매장 페이지 기준으로 갱신, `sw.js` v22 셸에 `place.css`·`qrcode.min.js`·`llms.txt` 추가)
- 하단 **8대 플랫폼 상호 링크 + 주식회사 케이알시스 사업자 정보 + `/terms.html` · `/privacy.html`**, `JSON-LD`·`llms.txt`·`robots.txt`·`sitemap.xml` 유지, 과장 문구 0건
- SEO/메타를 매장 페이지 기준으로 교체: 타이틀·설명·OG/Twitter(5개국어 META), `Restaurant` 구조화 데이터에 전화·도로명 주소·**영업시간 2구간(10:30–14:00 / 17:00–22:00)**·`hasMenu`(3개 가격)·`acceptsReservations` 추가
- `noscript` 매장 정보 폴백(주소·전화·영업시간·메뉴)

### 이번 배포 검증 (라이브 https://kamf.aidodo.kr/)

| 항목 | 결과 |
|---|---|
| Pages·자산 | `/` 200 · `index` v=20261212aw · `assets/place.css` 200 · `assets/qrcode.min.js` 200 · 검증용 임시 프레임 404(삭제) |
| 첫 화면 | 1440·390 모두 고객용 플레이스(홈). 사장님 콘텐츠·플랫폼 설명은 기본 화면에 없음 |
| 영업 상태 | KST 16:34~16:57 기준 `브레이크타임 · 17:00에 다시 엽니다` 표시(일요일 휴무·영업 전·종료 분기 구현) |
| 탭·딥링크 | `#menu` `#reserve` `#info` 직접 열기 확인(탭 유지), 탭 전환 시 스크롤 정렬 |
| AI 매니저 | 칩·입력 모두 응답, 손님 질문에 매장 정보로만 답변, 미매칭 시 전화 안내 |
| AI가 읽는 정보 | JSON-LD(Restaurant) 실데이터 표시 · llms.txt 원문 로드 · robots/sitemap 링크 |
| 사장님 로그인 | 모달 → 체험 모드 진입 → 사장님 홈·매장 AI·편집·리뷰 분석·디렉토리·Verified·도입 모두 열림 |
| 정보 편집 | 삼겹살 13,000→15,000 저장 → 고객 페이지 `KRW 15,000` 즉시 반영(체험) |
| 평점·리뷰 | Google/NAVER 기본 `미연동`, `체험 예시` 토글 시에만 예시 수치·추이 · `반영됨 · 체험` 태그 |
| 리뷰 규칙 반영 | `브레이크타임을 답변 첫 줄에` 반영 → 고객 AI 답변에 해당 문장 추가 확인 |
| 손님 의견 리뷰 | 별점 4 + 소감 입력 → `서울식당 · ★4/5` + 손님 문장만 다듬은 초안/복사 · 사장님 리뷰 분석 카드에 표시 |
| 5개국어 | KO·EN·VI·JA·ZH 화면 확인(각 언어에서 한국어 잔여 0, `사업자 정보` aria까지 번역) |
| 가로 넘침 | **1440: docW 1437 (넘침 0)** · **390(실측 384 뷰포트): docW 381, 화면 밖 요소 0**(주변 비교 표는 카드 안에서 줄바꿈) |
| 콘솔 에러 | 0 (탭 전환·언어 전환·모달·체험 로그인·정보 저장·리뷰 초안·규칙 반영·드로어 조작 후) |
| 정직성 | 평점·리뷰·경쟁사·예약·검증 수치는 `미연동`/`체험 예시` 라벨 없이 노출되는 곳 없음 |

스크린샷(`screenshots/`): `37`~`41` 고객용 플레이스 1440(홈·카드·메뉴·예약·정보), `42` 사장님 홈 1440, `43`~`46` 평점·리뷰 분석 1440(기본·예시·주변 비교·사람 의견), `47`~`53` 모바일 390(홈·예약·리뷰 위젯·사장님 홈·리뷰 분석·로그인 모달·AI가 읽는 정보), `54` 최종 빌드 리뷰 위젯 1440

- 캐시: 자산 `v=20261212aw` · SW `kamf-v23-20261212place5`
- 남은 일: 실제 매장 사진 등록, Google/NAVER 플레이스 URL 연결(정기 수집), 상권 DB 연동, PANC 명함을 황경현 사장님 본인 명함으로 교체, 예약 규칙·주차 확인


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

## 2026-12-13 — AI 고객센터 임베드 챗봇 (cs.aidodo.kr)

- `index.html` 끝에 한 줄: `<script src="https://cs.aidodo.kr/widget.js" data-site="kamf" defer></script>` — 우측 하단 「AI 상담」 → KAMF 상담 AI(09) 인사 → 상담 접수·전체 화면(`https://cs.aidodo.kr/?site=kamf`).
- 라이브 검증(Playwright 1440×900 · 390×844): 위젯 노출·전담 에이전트 인사말·콘솔 에러 0·페이지 오류 0·가로 넘침 0px(`scrollWidth == innerWidth`).
- `data-pos` 미지정 → 위젯이 kamf 를 자동 `high` 로 배치(`bottom` 104px 데스크톱·84px 모바일). 지도 줌(+/-)·leaflet 컨트롤·하단 요소와 겹침 0 확인. `sw.js` `kamf-v73-20261213cs` 로 캐시 갱신.
- 스크린샷: `work/cs-aidodo/.qa/embed8/kamf-*.png`

## 2026-12-16 — 익산 기본값·테스트 데이터 완전 제거 (서울시청 폴백)

- 기본 지역은 이미 `11140`(서울 중구)이었지만, **앱(iOS/Android 번들)이 12-14 스냅샷을 들고 있어** 화면이 계속 `전북특별자치도 / 익산시`로 떴다 → 앱 v1.0.8 재빌드·배포로 해결.
- 남은 익산 기본값 제거: `assets/owner-area.js` `HOME`/`DEFAULTS`/`STORE`(서울식당 좌표) → 서울 중구·서울시청(37.5665, 126.9780), `assets/app.js` 사용자 등록 매장 `region` 폴백 `52140` → 현재 지역/기본코드(3곳), `assets/iksan.js` `?region=iksan` 별칭 삭제.
- 테스트 데이터: `manifest.webmanifest` 바로가기 `서울식당 매장 페이지` → `서울 중구 맛집`, 설명문에서 실증 1호 매장 문구 삭제, `404.html` 예시 링크 `익산 서울식당` → `서울 중구 맛집`·`오사카 맛집`.
- 기업 탭 도입 신청: 담당자 연락(`총괄 고도희 · 본부장 차수빈 · godori@aidodo.kr · 02-1544-7668`)을 폼 앞 3줄 목록·중간 전화 안내에서 빼고 **섹션 맨 뒤 한 줄**(`.sec-apply-contact`)로 이동.
- 오래 열어 둔 탭이 옛 빌드를 붙들지 않게 `index.html` 에 빌드 감시 한 조각 추가(`sw.js` VERSION 이 바뀌면 그 탭에서 1회 새로고침). `sw.js` `kamf-v107-20261216seoul1`, 자산 지문 `20261216seoul1`.
- 로컬 Playwright(390·360·1440) 확인: 위치 거부 → `서울특별시 / 중구`, [내 주변] 눌러도 동일, 나트랑 좌표(12.2388, 109.1967) 허용 → `나트랑` 지역으로 이동(익산 아님), 서울식당·옌 스파 텍스트 0건, 가로 넘침 0px.
- 스크린샷: `screenshots/qa-seoul-default/A-denied-390.png`, `B-nhatrang-390.png`, `C-denied-1440.png`, `ent-bottom-390.png`

## 2026-12-20 — '더 보기' 페이지네이션(20→100) · 나트랑 한식당 검색 보강 (단테님 통화 피드백)

- 배경: 단테님 통화 피드백 — "구글은 한식당이 많이 나오는데 캄프는 열몇 개뿐", "20곳 제한을 없애고 '더 보기'를 살려 달라", "나트랑 한식당부터 채워 달라".
- 백엔드(`b2b-aidodo-api` `d0cf668`): `/v1/kamf/places-search` API 1.2.0 — limit 상한 20→100, `offset`/`page` 페이지네이션, 응답에 `store_total`·`has_more`·`next_offset`·`query_original` 추가. 검색어에 섞인 지역명(`나트랑 한식당`) 제거, DB `query_keys` 반대 방향 부분문자열 제거, Overture 도시(o: 행) 1,000행 페이지 캐시, `match_score` 반영.
- 데이터: Overture Maps 2026-12-16.0 릴리스에서 나트랑 `korean_restaurant` 50곳 추출 → 기존 23곳과 겹치지 않는 **새 27곳**을 `kamf_place_scores`에 `ignore-duplicates`로만 추가(기존 행 수정 없음). 나트랑 o: 행 10,044 → 10,071.
- 프론트(`assets/app.js`·`assets/iksan.js`): 통합 검색 결과에 `#ikGpMore` 「20곳 더 보기」 버튼(20곳씩 offset 이어 받기, 중복 제거 누적), 카운트 `총 N곳 중 M곳 표시`, GP 검색어는 지역명을 뺀 eff 사용. 통합 DB 목록 카운트도 `총 N곳 중 M곳 표시` 표시.
- `sw.js` VERSION `kamf-v137-20261220more1`, 자산 지문 `20261220more1`.

## 2026-12-20 — 전 지역·전 목록 무한 스크롤 (더 보기 버튼 제거)

- 배경: 대표 지시("다른 곳은 없네 더보기가 없다" · "구글이나 네이버처럼 더보기 버튼은 없는 게 맞다") + 단테님 피드백(스크롤 시 20곳 이상 자동으로 이어 나옴).
- **'20곳 더 보기' 버튼 제거** — `#ikMore`(통합 DB 매장 목록, `iksan.js`)·`#ikGpMore`(통합 검색 결과, `app.js`)를 `<button>` 에서 **센티널 `<div class="ik-more-s" role="status">`** 로 바꿨다.
- **무한 스크롤**: 목록 끝 센티널이 화면 근처(`rootMargin 720px`)에 오면 `IntersectionObserver` 가 다음 20곳을 자동으로 불러온다. 불러오는 동안에만 센티널에 스피너+「불러오는 중…」 표시, 끝나면 텍스트 없음. (관찰자 미지원 브라우저는 scroll 폴백.)
  - 통합 DB 목록(`iksan.js`): `paint()` 전체 다시 그리기 대신 뒤에만 `insertAdjacentHTML` 로 덧붙여 빠름. `state.rendered` 로 렌더된 카드 수 추적. `moreInRange()` 로 실제 화면 범위 확인 후 로드(중복 콜백으로 2배 로드 방지).
  - 통합 검색 결과(`app.js`): `gpMore()` 가 다음 offset(20곳)을 이어 받아 중복 제거 누적. 실패 시 조용히, 하단이 화면 근처면 2.5초 뒤 1회 재시도.
  - 두 목록 모두 "총 N곳 중 M곳 표시" 카운트는 유지.
- 탭 2(기업 견적·계약·CS)·탭 3(지자체·공공 시범 샘플) 점검: 페이지네이션/상한이 걸린 목록 없음(`.ik-card` 0, 더 보기 버튼 0) — 폼·샘플 패널이라 무한 스크롤 대상 아님.
- **"더보기 없음" 원인**: (1) 직전 배포(08:08) 이전 HTML/JS 가 GitHub Pages `cache-control: max-age=600` 으로 최대 10분 남아 옛 빌드(버튼 없음)가 보일 수 있었음, (2) 더 보기 버튼은 20번째 카드 아래에만 있어 스크롤 전에는 보이지 않았음, (3) 통합 DB 결과가 20곳 이하이거나 다른 탭에는 목록 자체가 없었음. → 버튼을 없앴으므로 세 경우 모두 해소.
- `assets/place.css`: `.ik-more` → `.ik-more-s`(+회전 스피너 `.is-load::before`). `assets/app.js`·`assets/iksan.js`·`assets/place.css` 지문 `20261220inf1`, `sw.js` `VERSION = kamf-v138-20261220inf1`.
- 로컬 Playwright(1440×900+390×844, 콘솔/페이지 에러 0, 가로 넘침 0): 서울 중구 20→40→60 자동 로드 · 나트랑 한식당 통합 DB 20→40→53 후 센티널 숨김 · 통합 검색 20→40→60 · 강남구 20→40 · 탭 2·3 상한 없음. 스크린샷 `work/qa-kamf-infscroll-20261220/`.

## 2026-12-20 — 「지도에서 보기」 오류 수정 (CS-20261220-0003 · TRACE-324, 모바일 팝업 사라짐·핀 미표시)

- 배경: 판크 배은영 명함 방문자(단테) 제보 — `kamf.aidodo.kr`에서 매장의 `'지도에서 보기'`를 누르면 지도 위에 위치가 바로 표시되지 않고 주소가 잠깐 나오다가 화면이 사라지며 매장 위치도 보이지 않음.
- **원인(재현·확정)**: 모바일(`≤600px`) 지도 높이 220px에서 `iksan.js` `[data-ikfocus]` 핸들러가 `state.hits`(Leaflet `L.markerClusterGroup`)의 핀에 `openPopup()`을 호출 → Leaflet `autoPan` 이 팝업(≈210~230px)을 넣으려고 지도를 위로 밀어(≈140px) 핀을 화면 아래로 밀어냄 → 그 `moveend` 에서 마커클러스터가 `_recursivelyRemoveChildrenFromMap` 으로 핀을 전부 지웠다 다시 붙이며 **팝업이 닫힘**(주소가 잠깐 보였다 사라짐). `applyBatchResults → paint()` 의 `state.hits.clearLayers()` 도 같은 팝업을 닫을 수 있었음. 추가로 통합 검색(GP) 카드 `'캄프 지도에서 보기'`(`data-gp-focus`)는 모바일에서 지도를 화면으로 올리지 않아 아무 변화가 보이지 않았고, 좌표 없는 매장은 무반응이었음.
- **수정**:
  - `assets/iksan.js`: `focusItemOnMap()` — 「지도에서 보기」 전용 **포커스 핀**(`state.focusLayer` 별도 `L.layerGroup`, 클러스터 밖)을 만들고 `flyTo(…, 17)` 의 `moveend` 뒤에 팝업을 연다. 지도 이동·목록 재그리기(`paint`)·배치 점수 반영에도 팝업이 닫히지 않는다. 좌표가 없거나 지도가 없으면 매장 정보 모달(주소·네이버/구글 지도 링크)로 폴백. 지역 전환·검색 결과에서 빠지면 포커스 핀 정리. `KAMF_IKSAN.clearFocus` 공개.
  - `assets/app.js`: `gpFocus()` — 모바일에서 지도를 화면 가운데로 올리고(포커스 시 지도 확대), 주소·매장명 팝업이 있는 전용 핀(`gp-focus-pin`, 클러스터 밖) 표시, 좌표 없으면 토스트 안내. `dfMapFocus()` — 포커스 시 지도 확대 + 패딩 조정. 통합 DB `[data-ikfocus]` 클릭 시 GP 포커스 핀 정리(핀 하나만).
  - `assets/place.css`: 모바일 `.df-map-wrap.is-focus .df-map-canvas{height:clamp(340px,58vh,440px)}`(220px 높이로는 팝업·핀을 함께 담을 수 없어 「지도에서 보기」 때 지도를 키움), `.ik-focuspin`·`.gp-focus-pin` 스타일.
  - 지문 `20261220map1`, `sw.js` `VERSION = kamf-v139-20261220map1`.
- 로컬 Playwright(390×844·1440×900): 초기 서울 중구·나트랑 한식당·두 번째 카드·GP 카드 모두 팝업 지속(드롭 0)·팝업/핀 지도 안·지도 가시 확인, 배치 재그리기 중에도 유지, 좌표 없는 매장 모달 폴백, 무한 스크롤(20→60)·검색(53곳)·3분류 탭 회귀 없음, JS 에러 0, 가로 넘침 0. `work/qa-kamf-map-20261220/`.

## 2026-12-20 — 🏪 KAMF 5단계 플라이휠 (매장 QR·쿠폰 지갑·무료기간 연장·자동 CRM) · 도도 광장 TRACE-330

- **사장님 1순위 동선**: 자동 CRM 첫 탭 「매장 QR · 단골」 — `📱 계산대에서 손님에게 보여주기 — 전체화면 QR`(프린터 없이 사장님 폰만 내밂, 390px에서 QR 359px·1440px에서 522px) · 보조: 테이블·카운터용 인쇄 QR 카드(`window.print()` 전용 CSS) · QR 이미지 SVG 저장 · 링크 복사 · QR 재발급 · 매장 등록(동의) 직후 전체화면 QR 자동 표시.
- **손님**: `kamf.aidodo.kr/?qr=<token>` 랜딩 → 필수 동의(단골 등록·쿠폰) + 선택 동의(광고성 소식, 기본 꺼짐) 분리 → 단골 등록 + 첫 방문 할인 쿠폰(`WELC-`) → 내 쿠폰 지갑(?wallet=1 / 서랍 「🎟️ 내 쿠폰 지갑」)에서 단골 매장·보유 쿠폰·사용 처리·알림함·친구 초대(가입 시 매장 +1) 확인.
- **모집 보상(확정 규칙)**: 검증 단골(verified 이상)만 카운트 · 1인 1계정(전화번호·이메일 해시) · 첫 1명·10명 배지 · 50명 +1개월 · 100명 +3개월 · 200명 +6개월(보상 누적 최대 9개월, 기본 3개월 포함 총 12개월 상한) · 무료 종료 후 월 29,000원(VAT 별도) 자동결제 없음·사장님 직접 결제.
- **자동 CRM**: 생일 쿠폰·미방문 안내 — 광고 수신 동의한 검증 단골에게만, 외부 유료 문자 없이 앱 내 알림함·쿠폰 지갑 + 동의자 이메일($0) 채널.
- API: `/v1/kamf/crm/qr/:token` · `.svg` · `POST /qr/:token/join` · `GET /wallet` · `POST /wallet/coupons/:id/use` · 사장님 `/console/flywheel*` · 관리자 `POST /automation/run`. 백엔드 `b2b-aidodo-api` 0f755c7(Render live) · 프런트 `ae11ff1` · `sw.js` `kamf-v140-20261220fly1`.
- 실증 1호 매장 옌 스파(yenspa) 매장 QR 발급: `https://kamf.aidodo.kr/?qr=qr__VHYZ50n-B7clHz6oGUT3A`.
- 검증: 로컬·라이브 Playwright(390×844·1440×900) 콘솔 오류 0·가로 넘침 0, 라이브 API 24/24 통과 — 증거 `work/_flywheel_verify/`.

## 2026-12-20 — 🏭 외국인 근로자 고용 기업·매장에 pay.aidodo.kr 비수탁 급여·본국 송금 파트너 레일 한 줄

- **대표 지시**: 캄프를 기업·매장이 등록·도입할 때와 홍보 안내에 외국인 근로자 송금 서비스 안내를 함께 얹는다.
- **문구**(KO/EN/VI/JA/ZH): 「🏭 외국인 근로자를 고용한 기업·매장이라면 pay.aidodo.kr의 비수탁 급여·본국 송금 파트너 레일(센트비·한패스·GME Remit 제휴 예정)을 복지·정산 옵션으로 함께 안내해 드립니다. AIDODO는 자금을 보관·송금하지 않고 인가받은 파트너가 송금하며, 법인 설립 후 정식 제휴할 예정입니다.」 — `pay.aidodo.kr/#remittance` 비수탁·법인 설립 후 파트너 제휴 예정 경계 유지.
- **반영 위치**:
  - `assets/app.js` `railNoteHtml()` — ① 기업 AI 도입 신청란(`#sector=enterprise` · `dfEntApplyHtml`) ② 사장님 로그인 안내 모달(`renderLogin` · 사장님 권한 없는 로그인 회원 `renderLoginMember`) ③ 매장 정보 입력·QR 등록 모달(`renderQrRegister`).
  - `assets/owner-crm.js` — ④ 매장 등록 카드(`claimCard`) ⑤ 5단계 플라이휠 상단(`qrTab`).
  - `index.html` + `assets/i18n.js` — ⑥ 랜딩 요금·첫 3개월 파일럿 섹션 `railNote`(`data-i18n-html`, 5개국어).
  - `kamf-owner/index.html` — ⑦ 사장님 관리 콘솔 안내.
  - `assets/place.css` `.rail-note` · `assets/styles.css` `.tax-strip a`.
- **지문**: `styles.css`·`place.css`·`i18n.js`·`app.js`·`owner-crm.js` `?v=20261220rail1`, `sw.js` `VERSION = kamf-v141-20261220rail1`. 커밋 `ef39fc9` → `origin/main` 푸시 → GitHub Pages 라이브 반영 확인(`sw.js` `kamf-v141-20261220rail1`).
- **검증**: 로컬·라이브 Playwright 14/14 통과(390×844·1440×900 × KO/EN) — 7개 위치 문구·링크 표시, 콘솔 오류 0, 가로 넘침 0px. 증거 `work/_rail_note_verify/` (`local_result.json`, `live_result.json`, `shots/`, `shots_live/`, `local_check.py`).

## 2026-12-20 — 💳 캄프 MY·기업 포털에 AIDODO Pay 송수신 · 외국인 근로자(직원) 복지 송금 안내 (사장님·기업 관리자 + 직원·근로자, 기업·소상공인 매장 모두)

- **대표 지시**: ① 캄프 기업 로그인 포털/캄프 전용 MY에 AIDODO Pay 송수신(수금 금고·지출 버킷·한도·긴급정지) 안내 ② 외국인 근로자 복지 차원 급여·본국 송금 안내 서비스 ③ “직원도 보고, 사장도 보고” — 사장님/기업 관리자 뷰와 직원/근로자(일반 회원) 뷰 양쪽 노출 ④ “소상공인들도 외국인을 쓰는 경우가 많다” — 기업뿐 아니라 동네 매장(소상공인) 사장님·외국인 아르바이트·직원까지 ⑤ 직원 뷰에 “본국 가족도 캄프(5개국어)를 함께 설치” 안내 + 가족 초대 링크 복사.
- **신설 `/my/` (KAMF MY, `my/index.html`)** — 캄프 전용 MY. AIDODO 통합 계정 위젯의 서버 확인 세션으로 역할 분기:
  - **사장님(기업·매장 관리자) 뷰**: 상태 카드(사장님 · 기업·매장 관리자) + 바로가기(내 매장 정보·예약·문의·자동 CRM·Pay 가드레일·송금 파트너·사장님 관리 콘솔·통합 계정·캄프 홈) + `💳 Pay 송수신` 요약 + `🏭 외국인 근로자 복지` 안내 + **사전 신청 폼**.
  - **직원·근로자(일반 회원) 뷰**: 상태 카드(직원 · 근로자) + 복지 송금 안내 바로가기 + 같은 Pay 송수신 요약(사장님·기업 설정 한도·긴급정지를 직원도 확인) + 복지 송금 카드 + **관심 표시 버튼**(연락처=로그인 이메일 자동 채움) + **본국 가족 캄프(5개국어 지원) 함께 설치 안내 + 가족 초대 링크 복사 버튼**(`https://kamf.aidodo.kr/?lang=<lang>&ref=family`, 복사 완료 피드백·클립보드 폴백).
  - **비로그인(로그인 전 화면)**: 같은 Pay 송수신·복지 안내 섹션 + 통합 로그인(`account/?site=kamf&next=/my/`) 버튼 + 사장님 관리 콘솔 사전 신청 바로가기(`/kamf-owner/#payWelfare`).
  - 헤더 KO/EN/VI/JA/ZH 드롭다운 · `☰` 접힘형 서랍 · `noindex` · 모바일 390 우선 카드 레이아웃.
- **`/kamf-owner/`** — 같은 `💳 Pay 송수신 · 외국인 근로자(직원) 송금 복지` 섹션(사전 신청 폼 포함) 추가. 로그인 전에는 사장님용(사전 신청), 사장님 권한 없는 로그인 회원은 직원·근로자 뷰로 전환. KAMF MY 링크를 `/my/`로 연결(통합 계정 링크는 유지).
- **`/?mode=owner#pay` (사장님 워크스페이스)** — 새 뷰 `#view-pay` + 서랍 「💳 Pay 송수신 · 외국인 직원 송금 복지」 + 사장님 홈 버튼. `#pay`·`#pay-welfare`·`#payWelfare`·`#welfare`·`#remittance` 딥링크 지원.
- **공용 모듈** `assets/pay-welfare.js` + `assets/pay-welfare.css` — `/my/`, `/kamf-owner/`, 사장님 워크스페이스가 같은 5개국어 문구를 쓴다.
  - **Pay 송수신 요약**: 🏦 수금 금고(Safe 2-of-3 · 입금 전용 · AI 출금 0원 · 사람 2-of-3 승인만) / 🧾 지출 버킷(플랫폼별 일일 한도·개별 긴급정지) / 📏 건당·일일·월간 한도(fail-closed) / ⏻ 원클릭 긴급정지 → `https://pay.aidodo.kr/#guardrails`.
  - **외국인 근로자(직원) 복지 · 급여·본국 송금**: 센트비 SentBe(`SENDA` B2B API·`Kala`) · 한패스 Hanpass · GME Remit(`SPS`·`VAS`) 파트너 레일 → `https://pay.aidodo.kr/#remittance`.
  - **비수탁 고지**: AIDODO는 자금을 직접 보관·송금하지 않으며(비수탁) 인가받은 소액해외송금 파트너가 자기 이름·라이선스로 송금, 파트너 제휴는 법인 설립 후 정식 진행 예정(현재 제휴 대기). 현재 Pay는 참조 구현(시범) 단계.
  - **사전 신청 폼**: 구분(소상공인 매장 / 기업(법인·중소기업)) · 외국인 근로자(직원) 수 `1~2명 (소상공인·매장)` / `3~10명` / `11~30명` / `31명+` · 주요 국적(베트남·태국·인도네시아·중국·네팔·미얀마·캄보디아·필리핀·기타, 복수) · 회사·매장명(선택) · 연락처(이메일/전화, 필수) · 메모 · 연락 동의(필수).
- **백엔드** `work/b2b-aidodo-api` `src/kamfPayWelfare.js` — `POST /v1/kamf/pay-welfare` 신설.
  - `kind: owner_apply | worker_interest`, `entity_type: smb | sme`, `scale`, `nationalities`, `company_name`, `contact`, `note`, `consent`, `lang`, `source` 검증(CS 원장과 같은 연락처 규칙·IP 시간당 20회 제한).
  - 저장: 기존 **CS 상담 원장**(`cs_consultations`, `site=kamf`, `category=도입 의향`, `agent_id=kamf`, `recommended_platforms=[pay]`, `status=in_progress`, `needs_owner_approval=false`) 접수 → 접수번호 `CS-YYYYMMDD-NNNN`.
  - **TRACE 원장**(`trace_logs`, tenant `aidodo-ops`)에 `action=kamf.pay_welfare.requested` 1행 — `after_state`에 `schema=kamf.pay_welfare.v1`·`custody=false`·`partner_status=planned_after_incorporation`·마스킹 연락처(`contact_masked`)만 기록(원문 연락처는 CS 원장에만). TRACE 실패 시 CS 접수는 유지하고 `trace_recorded=false`로 정직하게 반환.
  - `GET /v1/kamf/pay-welfare/health`(공개) · `GET /v1/kamf/pay-welfare`(관리자, `[Pay·송금복지]` 접수만) · `/v1/kamf/health`에 `payWelfare` 블록.
  - 커밋 `ab59011` → `origin/main` 푸시 → 서울 Lightsail(`3.36.255.203`, `/opt/b2b-aidodo-api`) `git archive ab59011` 반영 · `.deploy-commit=ab59011…` · `systemctl restart b2b-aidodo-api` active · 롤백 백업 `/tmp/b2b-api-backup-acfb0ee.tgz`. 라이브 `GET https://api.aidodo.kr/v1/kamf/pay-welfare/health` → storage `{cs_consultations:true, trace:true}`.
  - **라이브 실접수 1건 검증**: `POST https://api.aidodo.kr/v1/kamf/pay-welfare` → 201 · `CS-20261220-0001` · `TRACE-389` (`after_state.contact_masked=qa***@example.com`, 원문 연락처 미포함) — Supabase REST로 CS 행·TRACE 행 확인 후 **둘 다 삭제(204, 재조회 0건)**.
- **캐시·지문**: `sw.js` `VERSION = kamf-v142-20261220pay1` (+ 셸에 `/my/`·`pay-welfare.js`·`pay-welfare.css` 추가) · `styles.css`·`place.css`·`owner-crm.css`·`i18n.js`·`app.js`·`owner-crm.js` `?v=20261220pay1` · `pay-welfare.js`·`pay-welfare.css` `?v=20261220pay1`.
- **커밋**: `3c89943` → `origin/main` 푸시 → GitHub Pages 반영 확인(`sw.js` `kamf-v142-20261220pay1`, `/my/` 200, `/kamf-owner/`·`?mode=owner`에 `pay-welfare.js?v=20261220pay1` 포함).
- **검증**:
  - 백엔드 단위 `node --test test/kamf-pay-welfare.test.js` **16/16 PASS** · 기존 `kamf-consent`·`kamf` **47/47 PASS**.
  - 로컬·라이브 Playwright **각 24/24 통과**: `/my/` 비로그인 · 사장님(사전 신청 폼 제출 payload·접수번호 표시) · 직원·근로자(관심 표시·가족 초대 링크 복사·클립보드) · `/kamf-owner/`(폼 제출) · `/?mode=owner#pay`(뷰·서랍 항목·폼 제출) × 390×844·1440×900 × KO/EN + vi/ja/zh 모바일 390 + 5개국어 문자열 점검. **콘솔 오류 0 · 가로 넘침 0px**.
  - 기존 rail-note 회귀 체크 `work/_rail_note_verify/local_check.py` **14/14 PASS**.
  - 증거: `work/_pay_welfare_verify/` (`local_result.json`, `live_result.json`, `shots_local/`, `shots_live/`, `local_check.py`) · 대표 라이브 스크린샷 `/workspace/downloads/kamf-my-pay-owner-390.png`·`-1440.png`, `kamf-my-pay-worker-390.png`, `kamf-my-pay-worker-en-1440.png`, `kamf-my-pay-guest-390.png`, `kamf-owner-pay-1440.png`, `kamf-owner-workspace-pay-1440.png`.

---

## 2026-12-20 (53차) — ⚖️ 외국인 근로자 고용·근로기준법·급여 이체 실무 가이드 + 「근로자 송금, 급여일에 자동으로」 훅 튜닝

요청: 캄프 `/my/`·`/kamf-owner/`·`?mode=owner#pay`에 **외국인 근로자 고용·근로기준법·급여 이체 실무 가이드/AI 조언** 추가 + 외국인 근로자 송금 복지 카드 첫 줄 훅을 **`근로자 송금, 급여일에 자동으로`**(EN `Worker remittances, automatic on payday`)로 튜닝 + 기업 영업 문구(`b2b-aidodo-api compose.js`)도 같은 훅으로 시작.

- **실무 가이드 카드 `#pwLaw` (`assets/pay-welfare.js`·`pay-welfare.css`, 5개국어 106키 — `/my/`·`/kamf-owner/`·`?mode=owner#pay` 공통 노출)**
  - **근로기준법 · 임금 전액불 원칙**: 근로기준법 제43조(임금은 통화로 직접 근로자에게 전액 지급). 급여에서 본국 송금액을 미리 떼어 보내려면 **직원 본인의 서면 또는 전자문서 사전 공제 동의서** 필수 — 공제 금액·비율·송금처·기간 명시, 급여명세서 표시, 언제든 철회 가능(철회 시 다음 급여일부터 공제 중지). 사장님 뷰와 직원 뷰 문구를 권리/의무 관점으로 분리.
  - **고용·노무 기본 체크리스트**: 사장님/기업 뷰 6항목 — ① 서면·전자 사전 공제 동의서 ② 표준근로계약서 다국어본 작성·교부(직원 모국어 병기) ③ 최저임금·주휴수당(주 15시간 이상)·연장근로 가산(통상임금 50% 이상, 주 12시간 한도) ④ 4대보험(국민연금·건강보험·고용보험·산재보험) ⑤ 체류자격(E-9 비전문취업·H-2 방문취업 등) 취업 범위·만료일 ⑥ 급여명세서 공제 내역 표시. 직원 뷰는 「내가 확인할 권리·동의 기준」 5항목.
  - **급여일 자동 이체·송금 흐름 4단계**: ① 급여일·비율 등록 → ② 급여 명세·공제액 자동 산출 → ③ 사장님 원클릭 일괄 승인(법인 설립 후 센트비 B2B 펌뱅킹 자동이체 연계 예정) → ④ 인가받은 송금 파트너가 본국 계좌 송금(비수탁 — AIDODO는 자금 미보관·미송금).
  - **AI 조언 바로 묻기 + 법적 경계**: FAQ 3문항(접기/펼치기) + `⚠️ 일반 실무 안내이며 개별 법적·노무 판단은 전문가 확인이 필요합니다.` 명시. 버튼 — `Pro 노무·세무 전문가에게 질문` → `https://pro.aidodo.kr/#market`, `캄프 AI 매니저에게 바로 묻기` → `https://cs.aidodo.kr/?site=kamf`.
- **훅 문장 튜닝** — `pay-welfare.js` remitCard 첫 줄 `.pw-hook` **「근로자 송금, 급여일에 자동으로」**(EN·VI·JA·ZH 번역) + remit 카드 lead를 자동 흐름 중심으로 재작성. `app.js`·`owner-crm.js` `railNoteHtml`, `i18n.js` `railNote`(EN/VI/JA/ZH), `index.html`·`kamf-owner/index.html` 한국어 railNote 모두 같은 훅으로 시작하고 비수탁·법인 설립 후 제휴 예정 경계 유지.
- **기업 영업 문구 (`work/b2b-aidodo-api/src/outreach/compose.js`)** — `foreignWorkerRailLine(lead, lang)` 첫 문장을 `근로자 송금, 급여일에 자동으로 — …` / `Worker remittances, automatic on payday — …`으로 시작하도록 튜닝. `test/outreach.test.js` 훅 접두 assertions 보강.
- **캐시·지문**: `sw.js` `VERSION = kamf-v143-20261220law1` · `pay-welfare.css`·`i18n.js`·`pay-welfare.js`·`app.js`·`owner-crm.js` `?v=20261220law1`(index.html·my/index.html·kamf-owner/index.html).
- **커밋·배포**: `kamf-aidodo` `d2017b6` → `origin/main` → GitHub Pages 반영 확인(`sw.js` `kamf-v143-20261220law1`, `/my/`·`/`·`/kamf-owner/` 모두 `pay-welfare.js?v=20261220law1`). `b2b-aidodo-api` `03eef7b` → `origin/main` → 서울 Lightsail `/opt/b2b-aidodo-api/src/outreach/compose.js` 반영(백업 `/tmp/b2b-compose-backup-861c6a5.js`, `.deploy-commit=03eef7b…`, 기존 dirty 파일·`kr-companies` 스냅샷 미변경) → `systemctl restart b2b-aidodo-api` **active** · `https://api.aidodo.kr/health` **200**.
- **검증**:
  - 백엔드 단위 `node --test test/outreach.test.js` **73/73 PASS** · `test/kamf-pay-welfare.test.js` **16/16 PASS**.
  - 로컬·라이브 Playwright **각 29/29 통과** (`work/_pay_welfare_law_verify/local_check.py`, 390×844·1440×900 × KO/EN + vi/ja/zh 모바일 390): 훅 문장·가이드 카드·사전 공제 동의·체크리스트(사장님 6·직원 5)·흐름 4단계·FAQ 열기·법적 경계 문구·Pro/AI 링크·폼 접수·콘솔 오류 0·가로 넘침 0px·5개국어 106키 전부 존재.
  - 기존 rail-note 회귀 `work/_rail_note_verify/local_check.py` **14/14 PASS**.
  - 증거: `work/_pay_welfare_law_verify/` (`local_result.json`, `live_result.json`, `shots_local/`, `shots_live/`, `local_check.py`) · 대표 라이브 스크린샷 `/workspace/downloads/kamf-my-law-owner-390.png`·`kamf-my-law-owner-1440.png`·`kamf-my-law-worker-390.png`·`kamf-my-law-guest-en-1440.png`·`kamf-owner-law-1440.png`·`kamf-owner-workspace-law-1440.png`.
- **도도 광장 TRACE**: `POST /v1/dodo/worklog` → **201** · **`TRACE-394`** (`root_id 394`, 담당 `d4:배은영` · `dev` · `done` · 협업 `d7`).
- **정직한 한계**: 일반 실무 안내이며 개별 법적·노무 판단은 전문가 확인이 필요합니다. 급여이체 자동화·센트비 B2B 펌뱅킹 연계·파트너 제휴는 법인 설립 후 예정으로 문구에 명시했습니다. Pro 노무·세무 전문가 버튼은 `pro.aidodo.kr/#market`(노무·인사 카드), 캄프 AI 매니저 버튼은 `cs.aidodo.kr/?site=kamf`로 연결됩니다.

---

## 2026-12-20 (54차) — 🤝 외국인 직원 현장 상황별 대응 참고 사례 4종 · 바로 묻기 Q&A · Pro 전문가 4종 연결

요청: 캄프 `/my/`·`/kamf-owner/`·`?mode=owner#pay` 공용 모듈(`assets/pay-welfare.js`·`pay-welfare.css`)에 **「외국인 직원 현장 상황별 대응 사례 & 바로 묻기 공간」** 추가·배포·검증. 대표님 지시: 법률·노무 자문이 아닌 **공개 행정 절차·신고 기한·현장 소통 참고 사례**로만 안내하고 법적 판정·유권해석 표현 금지, 상단·답변 출력에 고지 고정, 전문가는 **공인노무사·변호사·행정사·세무사 4종**을 역할과 함께 `pro.aidodo.kr/#market`으로 연결.

- **사례 카드 `#pwCases` (5개국어, `/my/`·`/kamf-owner/`·`?mode=owner#pay` 공통 노출)**
  - 상단 고지: `⚠️ 법률·노무 자문이 아닌 일반 행정·현장 참고 안내입니다. 개별 분쟁·처분 판단은 고용노동부(1350)·외국인력상담센터(1577-0071) 또는 공인노무사·Pro 전문가 상담을 이용하세요.`(5개국어) — 답변 출력(`[data-pw-disc="answer"]`)에도 동일 고지.
  - **CASE 1 의사소통·업무 지시 오해**: 다국어 근로계약서·업무 수칙 서면 교부 / 통역·번역 앱·모국어 확인 / 구두 지시만 하지 않고 문자·카톡 기록.
  - **CASE 2 무단 이탈(연락 두절·도망)**: ① 5일 이상 결근·연락 두절 시 통화·문자 기록 확보 ② 발생(인지)일로부터 **15일 이내** 고용센터(고용허가제)·출입국·외국인청(하이코리아) **고용변동신고** 절차 확인(제도상 미신고 시 과태료·고용제한 등 불이익 가능 안내) ③ 미지급 급여는 임의로 떼지 말고 별도 정산·보관(공탁 등).
  - **CASE 3 급여·휴일·숙소비 의견 충돌**: 근로계약서·사전 공제 동의서 기준 확인 / 일방적 공제는 피하고 급여명세서 항목별 표시 / 외국인력상담센터 1577-0071(다국어)·고용노동부 1350 상담.
  - **CASE 4 중도 퇴사·사업장 변경 요청**: 임의 퇴직 처리 전 사유·합의 확인 / 퇴직금(1년 이상)·금품 청산 기한(14일 이내) 확인 / 4대보험 상실신고·고용변동신고 기한 체크.
  - 직원 뷰에는 사례별 「직원이라면」 안내 4줄 추가, 제목·리드 직원 눈높이로 분리.
- **바로 묻기 Q&A (`#pwAsk`)**: 자주 겪는 상황 칩 4종(`직원이 며칠째 연락이 안 돼요`·`기숙사비·식비 공제 다툼이 있어요`·`말이 안 통해서 지시가 전달 안 돼요`·`갑자기 그만두고 다른 데 가겠다고 해요`, 5개국어) 클릭 → 질문창 자동 입력. `AI에게 바로 묻어보기` → 화면 내 1차 가이드(주제 매칭: 의사소통/이탈/급여·숙소/퇴사·사업장 변경/일반) 즉시 표시 — 고지 + 공식 창구(1350·1577-0071) + **Pro 전문가 4종**(공인노무사·변호사·행정사·세무사) + `캄프 AI 상담으로 이어서 묻기`(`https://cs.aidodo.kr/?site=kamf&lang=..&q=질문`)·`Pro 전문가 상담`·`질문 복사`. 카드 하단 `#pwExperts`에도 전문가 4종 + 공식 창구 상시 노출. 사례 펼침의 `이 상황으로 바로 묻기` 버튼으로도 입력·가이드 실행.
- **cs-aidodo 연동**: `work/cs-aidodo/index.html`에 `?q=` 질문 자동 입력·전송 추가(캄프 「AI에게 바로 묻기」 연동). 커밋 `c5a0494` → `origin/main` 푸시 → 라이브 확인.
- **캐시·지문**: `sw.js` `VERSION = kamf-v144-20261220cases1` · `index.html`·`my/index.html`·`kamf-owner/index.html` `?v=20261220cases1`(i18n·pay-welfare·app·owner-crm 포함).
- **커밋·배포**: `kamf-aidodo` `7ead694` → `origin/main` → GitHub Pages 반영 확인(`sw.js` `kamf-v144-20261220cases1`, `/my/`·`assets/pay-welfare.js` `pwCases` 200).
- **검증**: 로컬·라이브 Playwright **각 24/24 통과** (`work/_pay_welfare_cases_verify/local_check.py`, 390×844·1440×900 × KO/EN + vi/ja/zh 모바일 390): 사례 4종 펼침·상단/답변 고지·칩 자동 입력·커스텀 질문 주제 매칭(2·3·1·4·일반)·공식 링크(tel:1350·tel:15770071)·Pro 전문가 4종 전 링크 `pro.aidodo.kr/#market`·cs 링크 `site=kamf&q=` 인코딩·질문 복사·사전 신청 폼·법 가이드 6/5항목 회귀·5개국어 문자열 174키·**콘솔 오류 0 · 가로 넘침 0px**.
  - `cs.aidodo.kr/?site=kamf&lang=ko&q=...` 라이브: 질문 자동 전송·응답 확인(`work/_pay_welfare_cases_verify/cs_q_live.py`, `shots_live/cs-q-live-390.png`, 오류 0).
  - 증거: `work/_pay_welfare_cases_verify/` (`local_result.json`·`live_result.json`·`shots_local/`·`shots_live/`) · 대표 라이브 스크린샷 `/workspace/downloads/kamf-my-cases-guest-390.png`·`-1440.png`·`kamf-my-cases-guest-en-1440.png`·`kamf-my-cases-worker-390.png`·`kamf-owner-cases-1440.png`·`kamf-owner-workspace-cases-1440.png`·`kamf-cs-q-live-390.png`.
- **도도 광장 TRACE**: `POST /v1/dodo/worklog` → **201** · **`TRACE-395`** (담당 `d4:배은영` · `dev` · `done` · 협업 `d7`).
- **정직한 한계**: 법률·노무 자문이 아닌 일반 행정·현장 참고 안내. 개별 분쟁·처분 판단은 1350·1577-0071·공인 전문가 상담으로 안내. `b2b-aidodo-api`는 수정하지 않음.

---

## 2026-12-21 (63차) — ⚡ 첫 화면 경량화·지도 렌더링 최적화 · 푸터 업종별 전문 영업 7명 판크 명함 · llms.txt 100명 체제

요청: 의장 "캄프가 속도가 느리다고 계속 그래" → 서버(api.aidodo.kr `c52a8ae`)에 이은 프론트엔드 경량화. 추가 지시: ① 라이브 안내 파일의 옛 `61명` 표기를 100명 체제(AI 직원 99명 · 전문 영업 39명)로 교정 ② KAMF 업종별 신규 영업 7명 판크 명함을 손님 첫 화면을 어지럽히지 않는 팀 영역에 반영.

- **원인 진단(수정 전 라이브 실측, 나트랑 위치·390×844)**: 첫 화면에서 서울 중구 `/data/regions/11140.json`(2.44MB raw·24,847곳, gzip 632KB)이 먼저 내려와 파싱·클러스터 생성 → 900ms 뒤 지오로케이션이 나트랑(NT 978곳)으로 전환. 이 한 번의 헛로딩이 **1,513ms 롱태스크**(총 2,403ms, 4건)와 ready 4.2초의 주원인. 여기에 사장님·QR·복지 전용 6종 스크립트(jsqr 251KB·owner-crm 114KB·pay-welfare 114KB·flywheel 52KB·owner-area 46KB·qrcode 21KB, 합 ~600KB)까지 동기 로드.
- **비핵심 스크립트 지연 로딩**: `index.html` 에서 pay-welfare·qrcode·jsqr·owner-area·owner-crm·flywheel 태그 제거 → `app.js` `kamfEnsureScript(name)` 가 ① 자동 CRM 화면(`owner-crm`, qrcode·flywheel 선행) ② 주변 상권(`owner-area`) ③ Pay(`pay-welfare`) ④ 공유 QR(`qrcode`) ⑤ QR 사진 인식(`jsqr`) ⑥ 사장님 계산대 QR(`flywheel`) 를 처음 열 때 동적 로드. 핵심 8종은 `defer` 병렬 로드(순서 유지) · defer 실행 시 `readyState='interactive'` 라 init 이 iksan.js 보다 먼저 돌던 문제를 DOMContentLoaded 대기로 수정. `sw.js` 셸에서도 6종 제외(처음 쓸 때 RUNTIME_CACHE).
- **초기 지역 JSON 최소화**: `index.html` 인라인 `KAMF_GEO_HINT` — **위치 권한이 이미 허용된 기기(재방문·설치 앱)만** 현재 위치를 조용히 미리 조회(새 권한 팝업 없음, prompt/거부/미지원이면 즉시 null → 기존 동작 유지). `iksan.js` 가 `data/region-centers.json` 의 행정동 매장 중심으로 가장 가까운 지역(app.js `dfNearestRegion` 과 같은 기준)을 먼저 결정하고 **그 지역 JSON 만** 받는다. 나트랑에서는 11140.json 을 아예 요청하지 않음.
- **지도·검색 최적화**: `dedupeNear` 상호 변형 중복 제거를 O(n²)→좌표 0.001° 격자(서울 중구 24,847곳 같은 대형 지역 대비) · 기본 클러스터 `chunkedLoading:true`(chunkInterval 100·chunkDelay 25)·`removeOutsideVisibleBounds:true` · 검색 결과 핀 클러스터도 `chunkedLoading:true` · 자동완성 디바운스 200→240ms(이전 요청 AbortController 유지).
- **실측(라이브, 지오로케이션 나트랑, 비교 전→후)**

  | 항목 | 390×844 전 | 390×844 후 | 1440×900 전 | 1440×900 후 |
  | --- | --- | --- | --- | --- |
  | 지도·목록 준비(ready) | 4,198ms | **1,623ms(-61%)** | 3,567ms | **1,374ms(-61%)** |
  | 롱태스크 합계 / 최대 | 2,403ms / 1,513ms | **309ms / 149ms(-87%/-90%)** | 1,529ms / 1,380ms | **209ms / 129ms(-86%/-91%)** |
  | 초기 JS 전송(gzip) · 개수 | 716,508B · 17개 | **547,696B(-23.6%) · 11개** | 716,508B · 17개 | **547,696B · 11개** |
  | 초기 data 요청 | manifest·11140(632KB gz)·dong·centers·bounds·nhatrang | **manifest·centers·dong·nhatrang 만** | (동일) | (동일) |
  | 콘솔 에러 | 0 | **0** | 0 | **0** |

- **라이브 기능 검증(Playwright 390·1440)**: 나트랑 지도 드래그·휠줌 정상(중심 이동·마커 유지) · `피자` 자동완성 후보 10개·places-search 요청 1회(디바운스) · 검색 결과 12곳·썸네일 12/12 정상(업종 51종 유지) · 상세 시트 열림(평점·주소·공유) · QR 사진 인식 경로에서 `jsqr.min.js` 가 사진 선택 때만 로드 · 나머지 5종 지연 로더 전부 로드·전역 노출 확인 · 에러 0.
- **푸터 판크 명함 7명**: `index.html` 푸터(`.foot-legal`)에 「업종별 전문 영업」 줄 추가 — 박세라(요식·카페)·이아름(뷰티·스파·네일)·최하은(숙박·리조트)·장우석(병원·치과·한의원)·신지우(학원·어학·교육)·권소라(인테리어·리모델링·생활서비스)·오재민(피트니스·자동차정비), 각 `panc.krsys.net/c/...` 링크 · 5개국어(`i18n.js` `headSalesTeam`). 첫 화면에는 노출하지 않음.
- **llms.txt 100명 체제**: `61명 AI 명함` → `100명 체제 (AI 직원 99명 · 전문 영업 39명)` (국·영문 3곳) + KAMF 업종별 전문 영업 7명 판크 명함 링크 bullet 추가. `.well-known/mcp.json`·`agent-card.json`·`ai-catalog.json`·`ard.json` 에는 `61명` 표기 없음(점검 완료).
- **캐시·커밋**: `sw.js` `VERSION = kamf-v171-20261221perf1` · 커밋 `9fede64` → `origin/main` 푸시 → GitHub Pages 반영 확인(sw v171, `?v=20261221perf1`). 증거: `tools/perf_before_live.json`·`tools/perf_after_live2.json`·`tools/qa_perf_live.json`·`tools/perf_kamf.py`·`tools/qa_kamf_perf.py`.
- **남은 것**: 위치 권한을 거부한 국내 첫 방문자는 여전히 기본 지역(서울 중구 2.44MB)을 받는다(기본 지역 정책 유지). 서울 중구처럼 2만 곳 넘는 지역은 dedupe 격자로 줄었지만 마커 24,847개 생성에 약 1.1초 롱태스크가 남아 있어, 필요하면 마커 생성 청크 분할이 다음 후보.

---

## 2026-12-21 (64차) — 📱 상세 시트 액션 줄 정리 — 구글 검색 제거 · 구글 지도·네이버·카카오·공유 4열 균등(390px 안에 전부)

요청: 의장 모바일 캡처와 "구글 검색은 빼주고 그다음에 그게 너무 많으니까 공유 부분이 이탈했어."

- `assets/app.js` `dfDetailHtml()` `.df-dt-pills`: **🔍 구글 검색 알약 제거**(구글 지도는 유지) · 전화 알약도 제거(바로 위 `.df-dt-meta` 의 `tel:` 번호 링크로 계속 걸 수 있음) → 남은 4개 `[구글 지도] [네이버] [카카오] [공유]`.
- `assets/place.css`: `.df-dt-pills` 가로 스크롤(flex nowrap) → **4열 균등 grid**(`repeat(4,minmax(0,1fr))`), 알약 라벨은 `.df-dt-pill-t` 로 말줄임 안전. ≤420px 에서 `1.28fr 1fr 1fr 1fr`·11px 미세 조정 — `Google Maps`·`Googleマップ`·`Google 地圖` 같은 긴 라벨도 잘리지 않음.
- **라이브 실측(390×844·Playwright)**: 버튼 4개가 x=16..119 / 124..204 / 209..289 / 294..374 (콘텐츠 우측 374 ≤ 뷰포트 390) · 행 `scrollWidth == clientWidth == 358` · 말줄임 0 · `구글 검색` 텍스트 없음 · 5개국어(ko·en·vi·ja·zh) 전부 넘침·말줄임 0 · 320px 까지 ko 안전 · 콘솔 에러 0. 스크린샷 `/workspace/downloads/kamf-detail-pills-390.png`.
- **캐시·커밋**: `sw.js` `VERSION = kamf-v172-20261221perf2` · `app.js`·`place.css` `?v=20261221perf2` · 커밋 `2e383cc` → `origin/main` → GitHub Pages 반영 확인(v172). 증거 `tools/qa_perf_live.json`.

---

## 2026-12-21 (65차) — 📍 첫 화면 '디폴트 현위치' 전환 — 첫 방문자도 GPS 즉시 요청 + IP 위치 병렬 폴백(11140 헛로딩 제거) · 현위치 마커

요청: 의장 "디볼트 현위치로 해줘" (2026-12-21 22:50 +07). 63차까지는 위치 권한이 **이미 허용된 기기**(재방문·설치 앱)만 조용히 GPS 를 미리 조회하고, 첫 방문(prompt)·거부·미지원이면 서울 중구 `11140.json`(2.44MB·24,573곳)을 먼저 받은 뒤 900ms 뒤 지오로케이션으로 전환하는 구조였다. 이를 **진짜 현위치 디폴트**로 바꿨다.

- **① 첫 방문자도 앱이 열리면 바로 GPS 요청** — `index.html` 인라인 `KAMF_GEO`(구 `KAMF_GEO_HINT` 자리): `navigator.permissions` 게이트를 없애고 페이지 파싱 시점에 `navigator.geolocation.getCurrentPosition({timeout:8000, maximumAge:300000})` 을 바로 호출한다. 응답이 오면 즉시 `region-centers.json`(행정동 매장 중심)으로 가장 가까운 시·군·구 / 해외 도시를 골라 **그 지역 JSON 하나만** 받고 지도를 그 좌표로 센터링(zoom 15) + 현위치 점.
- **② GPS 를 기다리는 동안 IP 위치로 먼저 도시를 잡는다** — 같은 인라인 스크립트가 병렬로 IP 위치를 조회: ① 자체 **`GET https://api.aidodo.kr/v1/kamf/geoip`** (서버가 요청 IP 로 ipwho.is 조회·6시간 캐시·IP당 120회/시간·IP 원문 미저장, Cloudflare 헤더가 있으면 외부 호출 0) → 실패 시 ② 브라우저에서 공개 무료 GeoIP(`ipwho.is`) → 둘 다 없으면 ③ 마지막 fallback 으로만 기본 지역 서울 중구(11140). GPS 에 400ms 우선권을 주고(`ipLagged`), `KAMF_GEO_HINT` = GPS/IP 중 먼저 잡힌 좌표, `KAMF_GEO_GPS` = GPS 전용 약속. 권한 거부·미지원·타임아웃이면 IP 도시 위치 유지(서울로 끌어오지 않음).
- **③ 현위치 마커·「내 위치」 버튼 연동** — GPS 가 잡히면 `dfShowMeMarker()` 가 파란 점(`.df-me-icon`·`.df-me-dot`·`.df-me-pulse`, `interactive:false`)을 찍고 `dfApplyMyLocation(lat,lng,manual,'gps')` 가 지도 중심·`is-on` 표시를 맞춘다. 화면 재렌더로 지도가 새로 만들어져도 `dfLastGps` 로 점을 다시 얹는다. IP 좌표는 도시 수준이라 마커 없이 zoom 13 으로만 센터. 「내 위치」 버튼은 기존처럼 `dfMyLocation(true)` 로 새로 조회하고, 거부 시에는 `dfGeoFallback` 이 **IP 기준 위치를 유지**하며 안내 토스트(권한 없음 → 접속 IP 기준 위치)를 띄운다 — 서울 중구로 이동하지 않는다.
- **④ 기본 지역 헛로딩 제거** — `iksan.js initNation()` 의 `KAMF_GEO_HINT` 경합 상한을 1.6초 → 3.2초(GPS 8초 대기·IP 폴백 1.4초+1.2초를 덮게)로 올리고, `app.js` `dfAutoLocation()` 은 900ms 지연 대신 60ms 에서 같은 약속을 이어받는다(재조회 없음 → 첫 방문자 권한 팝업이 두 번 뜨지 않음). `?region=`/`?q=` 로 **처음 진입한 주소**는 자동 위치로 덮지 않으며(`KAMF_GEO_INIT_SEARCH` — `syncUrl` 이 자동 선택 지역을 주소에 되쓴 뒤에도 오판하지 않게), 방금 위치로 옮긴 직후의 지역 전환(`dfGeoFocus`, 2.5초)은 지역 경계 보기로 덮어쓰지 않는다.
- **백엔드 `work/b2b-aidodo-api` 신설 `GET /v1/kamf/geoip`** (`src/kamfGeoip.js`·`src/kamf.js`·`src/app.js`, API 1.0.0)
  - 응답 `{ok, api_version:'1.0.0', lat, lng, city, region, country_code, source:'ipwho.is'|'cf-headers', accuracy:'city', cached}` · `Cache-Control: private, max-age=600` · `X-Kamf-Geoip: v1.0.0`. 실패·한도 초과·사설 IP 도 HTTP 200 `{ok:false}` (첫 화면 콘솔 4xx/5xx 오염 방지).
  - 서버 캐시 6시간(최대 4천 IP)·실패 캐시 60초·IP당 120회/시간·조회 타임아웃 1.8초 · `X-Forwarded-For` 첫 홉 → `X-Real-IP` → `req.ip` · IP 원문은 응답·로그 어디에도 남기지 않음.
  - `/v1/kamf/health` 에 `geoip` 블록 추가 · **단위 테스트 `test/kamf-geoip.test.js` 6/6 PASS** (IP 추출·사설 IP·ipwho 조회·캐시 1회 호출·CF 헤더·실패/한도 200 ok:false). 기존 `kamf` 계열 86건 중 85 PASS — 실패 1건(`GET stats` 전체 매장 수 658 vs 7594158)은 이번 변경과 무관한 로컬 DB 스냅샷 파일 차이.
  - 커밋 `bace8cc` → `origin/main` 푸시 → 서울 Lightsail(`/opt/b2b-aidodo-api`) `git archive` 없이 변경 3파일 tgz 적재(백업 `/tmp/b2b-geoip-backup/`) · `.deploy-commit=bace8cc` · `node --check` ok · `systemctl restart b2b-aidodo-api` **active** · `GET /v1/kamf/health` 200 `geoip {apiVersion:'1.0.0', provider:'https://ipwho.is', cacheTtlSeconds:21600, rateLimitPerHour:120}`. 라이브 실측: `x-forwarded-for: 8.8.8.8` → `{ok:true, lat:37.3393939, lng:-121.8949553, city:'San Jose', country_code:'US', source:'ipwho.is'}` · `203.0.113.9` → `{ok:false, error:'lookup_failed'}` · 브라우저(kamf.aidodo.kr 오리진) → `{ok:true, city:'Boardman', region:'Oregon', source:'ipwho.is'}` 200.
- **캐시·지문**: `sw.js` `VERSION = kamf-v173-20261221geodefault1` · `index.html` `app.js`·`iksan.js`·`place.css` `?v=20261221geodefault1`.
- **커밋·배포**: `kamf-aidodo` `23b63c5` → `origin/main` → GitHub Pages 반영 확인(약 83초 뒤 `sw.js` `kamf-v173-20261221geodefault1`, `index.html` `KAMF_GEO_INIT_SEARCH`, `app.js`/`iksan.js`/`place.css` `?v=20261221geodefault1`).
- **Playwright 검증 — 로컬·라이브 각 14/14 통과** (`tools/qa_geo_default.py`, 증거 `tools/qa_geo_default_local.json`·`tools/qa_geo_default_live.json`; 시나리오 7종 × 390×844·1440×900, IP 위치 응답은 시나리오 값으로 요청 가로채):

  | 시나리오 | 결과(라이브) | 11140 요청 | 현위치 점 | 지도 중심 | 콘솔 오류 | 썸네일 |
  | --- | --- | --- | --- | --- | --- | --- |
  | nt_gps (나트랑 GPS 허용) | NT 나트랑 978곳 · `src=gps` | **없음** | 1 | 12.2388, 109.1967 · z15 | 0 | 20/20 |
  | nt_prompt (나트랑 첫 방문 prompt) | NT 나트랑 978곳 · `src=ip-api` | **없음** | 0 | 12.2388, 109.1967 · z13 | 0 | 20/20 |
  | seoul_gps (서울시청 GPS 허용) | 11140 서울 중구 24,573곳 · `src=gps` | 있음(정상) | 1 | 37.5665, 126.9780 · z15 | 0 | 20/20 |
  | seoul_prompt (서울시청 첫 방문 prompt) | 11140 서울 중구 · `src=ip-api` | 있음(정상) | 0 | 37.5665, 126.9780 · z13 | 0 | 20/20 |
  | busan_prompt (부산 IP) | 26230 부산진구 · `src=ip-api` | **없음** | 0 | 35.1796, 129.0756 · z13 | 0 | 20/20 |
  | late_gps (IP 다낭 → 2.6초 뒤 GPS 나트랑) | VN_DANANG 먼저 → NT 로 전환 · `src=gps` | **없음** | 1 | 12.2388, 109.1967 · z15 | 0 | 20/20 |
  | no_geo (GPS 거부 + IP 실패) | 11140 서울 중구(마지막 fallback) | 있음(fallback) | 0 | 서울 경계 · z12 | 0 | 20/20 |

  - 「내 위치」 버튼 클릭: GPS 허용 → 현위치 토스트("지금 계신 곳입니다 — …")·파란 점 유지, prompt(거부) → "위치 권한을 쓸 수 없어 접속 IP 기준 위치로 옮겼습니다 — …" 토스트·IP 위치 유지(모든 시나리오 오류 0).
  - `?region=NT` 로 직접 진입(서울 IP·나트랑 GPS 여도): 자동 위치로 덮지 않음(구역 NT 유지·11140 요청 0·geoip 미조회).
  - 실서버 엔드포인트 무가로채기 라이브 확인: GPS 나트랑 허용 + 실 `/v1/kamf/geoip`(Boardman 응답) → NT 나트랑 978곳·z15·점 1·11140 없음·오류 0 / prompt + 실 geoip → 가장 가까운 해외 도시 `US_SEATTLE`(시애틀 3,106곳)·11140 없음·오류 0.
  - 기존 라이브 회귀 `tools/qa_kamf_perf.py live`: 390·1440 모두 통과 — `11140? False`, `지도 중심 12.2388,109.1967 z15`, 검색 "피자" 12곳·썸네일 12/12, 상세 시트 4열 유지, 지연 로딩 6종 유지, 콘솔 오류 0.
  - 대표 스크린샷 `/workspace/downloads/kamf-geodefault-nt-gps-390.png`·`kamf-geodefault-nt-prompt-390.png`·`kamf-geodefault-seoul-gps-1440.png`·`kamf-geodefault-seoul-prompt-390.png`.
- **정직한 한계**: IP 좌표는 도시 수준(수 km 오차)이라 IP 경로는 마커 없이 zoom 13 센터링만 하고 정확한 위치는 GPS 가 잡히면 그때 정밀 표시한다. IP 조회는 서버가 ipwho.is(무료)에 의존하며, 서버가 실패하면 브라우저가 ipwho.is 로 직접 폴백하고 둘 다 실패하면 서울 중구가 마지막 fallback 이다. 첫 방문자에게는 페이지가 열리자마자 브라우저 위치 권한 팝업이 뜬다(의장 요청대로 첫 방문자도 바로 요청 — 거부해도 IP 위치로 동작).

## 2026-12-21 (66차) — 🧹 상단 '단체 가능' 가짜 칩 제거 · '지금 영업중' 실제 영업시간(OSM hours) 필터 · 영업시간 없는 지역은 칩 숨김 · SW v174

요청: 의장님 지적(2026-12-21 23:29 +07) — "단체가능을 누르면 약국 나옴. 단체 가능 제거해 줘."(첨부 캡처: `[단체 가능]` 칩을 눌렀더니 `"단체 가능" 관련 매장 978곳을 찾았습니다` — 나트랑 전체 978곳이 거르지 않고 그대로 나옴)

- **'단체 가능' 칩 완전 제거** (`assets/app.js`): `renderDirFront` 의 chips 배열에서 `['group', L5('단체 가능','Groups OK','Nhận nhóm','団体可','可接團體')]` 삭제(5개국어 번역 문구 포함), `dirChipLabel` 의 `group` 키 삭제, `dfRunSearch` 의 미완성 필터 분기 `else if (dirChip === 'group') ok = !!b.groupNum;` 삭제. 빠른 칩 줄은 `내 주변 · 지금 영업중 · 맛집 · 카페` 4개.
- **'지금 영업중' 칩도 같은 가짜 칩이었음 → 실제 필터 구현** (`assets/iksan.js`): 전에는 `open` 도 `state.cat` 에서 걸리지 않아 누르면 전체 978곳이 그대로 나왔다(같은 증상). OSM `opening_hours(hours)` 해석기(`ohParse`·`ohIsOpen`)를 넣고 `CAT_CHIP['open'] = rule(ohOpenNow)` 로 등록해 요약·목록·지도 핀·업종 선택기가 같은 조건을 쓰게 했다. 지원: `24/7`·`open 24 hours`, 요일 단수/범위/목록(`Mo, Tu, Th, Fr`, `We-Mo`, `Mon - Sun`), 여러 시간대(`09:00-12:00,13:30-22:00`), 자정 넘김(`16:00-03:00`, `10:00-22:00`→`01:00`), `Su off`/`PH closed`(공휴일 무시), `1:90` 같은 값 관용. 해석 못 한 문자열·hours 없는 매장은 '영업중'으로 치지 않는다. `CAT_CHIP_VALUE['open']=''`(업종 선택기는 전체 업종), `CAT_CHIP_LABEL['open']`, `hoursCount()`·`openNowAt()` 공개.
- **영업시간 데이터가 없는 지역은 칩을 숨김** (`assets/app.js` `dfSyncOpenChip`): 해외 OSM 데이터에만 hours 가 있고(95개 도시 115,436곳) 국내 상가정보에는 없다 → `hoursCount()===0` 인 지역(국내)에서는 `[data-dchip="open"]` 을 `hidden`. 나트랑 등에 켜 둔 채 국내 지역으로 전환하면 칩을 숨기고 조건도 자동으로 푼다(전체 목록 복귀). `kamf:ikregion`·`dfRunSearch` 에서 매번 동기화.
- **옆 칩 점검**: 내 주변(위치 이동) 정상 · 맛집 559 · 카페 216 · 트렌드 칩(야시장 108·로컬 스파·해산물·코코넛·에그커피·라탄·기념품) 정상 필터. 국내 트렌드 4종(로컬 맛집·감성 카페·시장·쇼핑·가족·단체→가족모임→맛집 6,085)도 정상. 가짜 칩은 `단체 가능`·`지금 영업중` 둘이었고 둘 다 정리됨.
- **캐시** — `sw.js` `kamf-v174-20261221nogroup1` · `index.html` `assets/app.js?v=20261221nogroup1` · `assets/iksan.js?v=20261221nogroup1`.
- **커밋·배포** — `890b94d` → `origin/main` → GitHub Pages 반영(`sw.js` v174 · `app.js`·`iksan.js` 새 쿼리 200).
- **라이브 검증(Playwright, https://kamf.aidodo.kr, GPS 나트랑 · 390×844 / 1440×900 — `tools/qa_chips.py live`, 결과 `tools/qa_chips_live.json`)**:
  - `[data-dchip="group"]` **0건**, 빠른 칩 문구에 '단체 가능' **0건**, 콘솔/페이지 에러 **0건**(390·1440 모두).
  - 디폴트 현위치: 지도 중심 `12.2388, 109.1967` z15(나트랑), 지역 `NT` 978곳.
  - `지금 영업중` ON → **54곳**(AI 요약 “지금 영업중” 관련 매장 54곳을 찾았습니다 — 23:45 기준, hours 보유 227곳 중), OFF → 978곳 복귀. 상위 카드 `길이네 Mo-Su 11:00-00:00`·`32 KVADRATA Mo-Su 18:00-01:00` 등 실제 영업 중 매장만.
  - `맛집` 559곳 · `카페` 216곳 · 트렌드 `야시장` 108곳.
  - 상세 시트 4버튼 정상: `🗺️ 구글 지도 · 🟢 네이버 · 🟡 카카오 · 🔗 공유` (닫기 후 목록 복귀).
  - 서울 중구 `11140`(hours 0): `지금 영업중` 칩 hidden · `맛집` 6,085 · `카페` 1,131.
  - 나트랑 `지금 영업중` 켠 채 서울 `11140` 전환 → 칩 hidden + 조건 해제(24,449곳).
  - `내 주변`: 지오를 다낭으로 바꾼 뒤 클릭 → `VN_DANANG` 3,297곳(hours 485 · 칩 유지).
  - 기존 라이브 회귀 `tools/qa_kamf_perf.py live`: 390·1440 모두 통과(`11140? False`, 검색 `피자` 12곳·썸네일 12/12, 상세 4열, 지연 로딩 6종, 에러 0).
  - 스크린샷 `/workspace/downloads/kamf-no-group-chip-390.png` (보조: `kamf-no-group-chip-390-open.png`·`-390-detail.png`·`-1440.png`·`-1440-open.png`·`-1440-detail.png`).
- **정직한 한계**: OSM opening_hours 는 해외 도시에만 있어(나트랑 227/978곳) 국내는 칩을 숨긴다. 영업중 판정은 브라우저 로컬 시각 기준이라 기기 시간대가 그 도시와 같을 때 정확하다(원격 해외 도시 조회는 시차만큼 어긋날 수 있음). 휴게시간 예외(`Mo-Fr 12:30-14:00 off`)와 공휴일(PH) 규칙은 단순화해 무시했고, 해석하지 못한 문자열은 '영업중'으로 세지 않는다.

## 2026-12-21 (67차) — 🧹 지역 트렌드 줄 제거 · '지금 영업중' 칩 제거(해외·국내 모두) · 빠른 칩 [내 주변][맛집][카페][호텔] 4개 · 호텔=숙박 실필터 · SW v175

요청: 의장님 지적(2026-12-21 23:51 +07) — "현재 확인해 보니까 지역 트렌드는 누르면 다 엉망이야. 그래서 일단 그건 제거해. 그리고 내 위치에 보면 거기에 호텔만 하나 더 추가해 줘. 어, 내 주변에 맛집, 카페, 호텔만 3개 이렇게 딱 남겨줘" + 추가 지시(23:52) — "해외에서도 지금 영업 좀 빼."

- **지역 트렌드 줄 완전 제거** (`assets/app.js`): `DF_TREND_W`·`DF_TREND_SETS`·`dfTrendSetFor`·`dfRenderTrendChips` 삭제, `renderDirFront` 의 `.df-trendwrap`(`#dfTrendWrap`·`#dfTrendChips`) 마크업 삭제, `[data-dtrend]` 클릭 핸들러·하이라이트 루프·`kamf:ikregion`·첫 렌더의 `dfRenderTrendChips()` 호출 삭제. `assets/place.css` 의 `.df-trend*` 규칙(데스크톱·모바일·지도 상단) 삭제. (검색창에 직접 입력하는 「야시장」 등 트렌드 검색어 폴백 로직은 검색 기능이라 그대로 둠.)
- **'지금 영업중' 칩 제거** (`assets/app.js`): `renderDirFront` chips 배열에서 `['open', …]` 삭제, `dfRunSearch` 의 `dfSyncOpenChip()` 호출·필터 분기·함수 삭제, `dirChipLabel` 의 `open` 삭제, `kamf:ikregion` 의 `dfSyncOpenChip()` 삭제 → 해외·국내 구분 없이 첫 화면에서 사라짐. (iksan.js 의 OSM 영업시간 해석기·`CAT_CHIP['open']` 내부 규칙은 미사용 상태로 남김 — UI 진입점 없음.)
- **빠른 칩 4개 = `[내 주변] [맛집] [카페] [호텔]`**: `renderDirFront` chips 배열에 `['숙박', L5('호텔', 'Hotels', 'Khách sạn', 'ホテル', '飯店')]` 추가. 390px 한 줄 44px(한 줄), 가로 overflow 0 · 1440px 한 줄 34px.
- **호텔 실필터** (`assets/iksan.js`): 공유 규칙 `STAY_TEST(it)` 신설 — 대분류 `catL === '숙박'` 만 통과, 공공데이터 '숙박'에 섞인 기숙사·고시원(`catS` 매칭) 제외. SYN 의 '호텔/숙박/hotel…' 규칙과 `CAT_CHIP['숙박']`·`CAT_CHIP['호텔']`·`CAT_CHIP['hotel']` 이 같은 `STAY_TEST` 를 쓴다. `CAT_CHIP_VALUE`('호텔'·'hotel'→'숙박'), `CAT_CHIP_LABEL['숙박']` 5개국어(호텔/Hotels/Khách sạn/ホテル/飯店), `stripChipTerms`·`chipKeyForQuery`·업종 선택기(숙박 없는 지역엔 호텔 옵션 추가) 연동. `assets/app.js` `dirChipLabel` 에 숙박·호텔·hotel 라벨, 실증 매장 필터에 숙박 분기 추가.
- **캐시** — `sw.js` `kamf-v175-20261221hotel1` · `index.html` `place.css`·`app.js`·`iksan.js` 모두 `?v=20261221hotel1`.
- **커밋·배포** — `07d7133` → `origin/main` → GitHub Pages 반영(`sw.js` v175 200 · 새 쿼리 자산 200). 라이브 자산에서 `df-trend*`·`data-dtrend` 0건, `STAY_TEST`·`CAT_CHIP['숙박']` 존재 확인.
- **라이브 검증(Playwright, https://kamf.aidodo.kr, `tools/qa_3chips.py live`, 결과 `tools/qa_3chips_live.json`)**:
  - `390×844`·`1440×900`(GPS 나트랑): 빠른 칩 **`내 주변 · 맛집 · 카페 · 호텔` 정확히 4개**, `[data-dtrend]`/`.df-trendwrap` **0건**, '지역 트렌드' 문구 0건, `[data-dchip="open"]` **0건**·'영업중' 칩 문구 0건, 콘솔/페이지 에러 **0건**(모든 컨텍스트 0건), 390px 칩 줄 한 줄(overflow 0).
  - 나트랑(NT, 978곳): `맛집` **559곳**(카드 20/20 `음식`, 핀 559 `음식`) · `카페` **216곳**(카드 20/20 `음식`(카페 포함 기존 규칙), 핀 216) · `호텔` **268곳**(카드 20/20 `숙박`, 핀 268 전부 `숙박` — 호텔 216·아파트먼트 22·호스텔 16·게스트하우스 11·모텔 3, 식당·약국 0). 호텔 OFF → 978곳 복귀.
  - 서울 중구(`11140`, 390): `맛집` 6,085 · `카페` 1,131 · `호텔` **844곳**(카드 20/20 `숙박`, 핀 300 전부 `숙박`) · `지금 영업중` 없음.
  - 익산시(`52140`, 390): `맛집` 4,267 · `카페` 704 · `호텔` **219곳**(카드 20/20 `숙박`, 핀 219 전부 `숙박`, 기숙사·고시원 13곳 제외) · `지금 영업중` 없음.
  - 호텔 활성 카드: 상단 AI 요약 “**‘호텔’ 관련 매장 268곳을 찾았습니다.**”, 카드 분류 `숙박 / 호텔·호텔`(Aaron Boutique·An Hoa 등).
  - 스크린샷 `/workspace/downloads/kamf-3chips-hotel-390.png` (보조: `/workspace/downloads/kamf-3chips-hotel-390-active.png`·`kamf-3chips-hotel-1440.png`).
- **정직한 한계**: 공공데이터 대분류 '숙박'에는 여관/모텔·펜션·캠핑/글램핑·그 외 기타 숙박업이 포함돼 국내 호텔 칩에는 이런 소규모 숙박업도 함께 나온다(기숙사·고시원만 제외). 해외 OSM 데이터의 숙박은 호텔·호스텔·게스트하우스·아파트먼트·모텔이다. 호텔 칩의 5개국어 라벨은 칩·AI 요약에 적용되며 접힌 「업종 직접 고르기」 선택기 option 표시는 기존처럼 대분류명(숙박…, 국내·해외 공통 한국어)을 쓴다. '카페' 칩은 기존 CAFE_TEST 규칙 그대로라 국내에서 카페 소분류 매장 일부(예: 익산 예술·스포츠 52곳 등)가 포함된다(이번 변경 전과 동일).

## 2026-12-22 (68차) — 🔎 KAMF 한·영 음차 검색(하바나↔Havana) · 현위치(lat·lng) 주변 우선 정렬 · 영업 상태 신선도

의장님 지시 — 나트랑에서 `"하바나"` 검색 시 현지 Havana Nha Trang Hotel 이 아니라 국내 법인만 나오던 문제, 현위치 주변 매장 최우선 정렬, 근거 없는 "영업 중" 오표시를 보강했다.

- **① 한글↔영문/베트남어 음차 검색 (`b2b-aidodo-api`)**:
  - 새 파일 `src/mcp-server/data/kamf-translit.js` — 주요 도시·명소·호텔·브랜드 음차 사전(하바나↔havana · 쉐라톤↔sheraton · 인터컨티넨탈↔intercontinental · 빈펄↔vinpearl · 안토이↔an thoi · 콩카페↔cong caphe · 나트랑↔nha trang · 다낭·하노이·호치민·하이랜드… 약 150쌍) + 한글 로마자 + 베트남어 발음키(ph→p·th→t·v→b·c/g/k/q→k·d→t…) + bigram 유사도(0.78, 첫소리 일치 가드) + 라틴→한글 역사전.
  - `kamfPlacesSearch`·`kamfPlacesStore.queryKeyHits`·`kamf-directory.matchNameScore`·`kamfCorporateSearch`·`/v1/kamf/stores?q=`(storeProfileStore OR 확장)에 연결. 디렉토리 음차 일치(90+)는 직접 상호 일치 급(`name`)으로 랭킹 가산. 사전 브랜드(콩카페)는 업종어(카페) 그룹으로 번지지 않게 했다.
  - 구글 질의에는 음차 라틴어를 덧붙이지 않고(서울 `하바나`에 방콕 Havana Social 이 끌려오는 것 방지), 구글 결과가 검색 지역 중심에서 80km 밖이면 버린다.
  - 국내 382만 스냅샷(kr_companies)은 라틴 음차 대안어 전수 스캔을 하지 않는다(해외 global_sme·해외 mined 에만 — 1.2GB heap OOM 실측 후 제한).
- **② 현위치(lat·lng) 주변 우선 정렬**:
  - `GET /v1/kamf/places-search`·`/v1/kamf/search` 가 `lat`·`lng`(또는 latitude·longitude)를 받는다. area 없이 좌표만으로 도시를 찾는다 — `overture/catalog.findCityByCoords`(해외 도시) → `kamf-directory.resolveAreaByCoords`(국내 시·군·구 대표 좌표) → `liveSearch.reverseGeocode`(Nominatim) → 현위치 ±0.08° 임시 영역 순.
  - 거리 가중치(`proximityBoost`: ≤500m +62 · ≤1.5km +54 · ≤3km +46 · ≤5km +38 · ≤10km +30 · ≤25km +18 · ≤60km +8)를 검색 점수에 더하고, 구글 질의 중심을 현위치로 둔다. 다른 도시를 먼저 지정하면(80km 밖) 기존 정렬을 유지한다.
  - 응답에 `user_location`·`proximity_applied`·`proximity_anchor`·`area_from_coords`·`query_translit`·`distance_m`·`proximity_boost` 를 싣는다.
  - 프론트(`assets/app.js`): 현위치 좌표가 있으면 `places-search` 호출 3곳(gpRun·gpMore·dfSgRun)에 `lat·lng` 를 붙이고 캐시 키에도 좌표를 반영. `assets/iksan.js` 지역 목록 검색에도 축약 음차 사전(하바나·쉐라톤·빈펄·안토이·콩카페 등) + 로마자 근사 추가.
- **③ 영업 상태("구글은 영업종료, 캄프는 영업 중") 오표시 방지**:
  - `google-places.js` 캐시에서 `open_now` 는 적재 후 10분이 지나면 비운다(`open_now_stale`). `kamfPlacesStore` DB 행은 `fetched_at` 기준 15분이 지난 `open_now` 를 버린다. 최근 확인 값에는 `open_now_checked_at`(ISO 시각)을 붙인다.
  - 상세 화면 `openTxt` 는 `open_now === true` 이고 `open_now_checked_at` 이 15분 안일 때만 “영업 중 · Google 최근 확인”으로 표시한다. MCP 라벨도 “영업 중(Google 최근 확인)”·“영업시간 아님(Google 최근 확인)”.
- **버전·배포**: API `kamf-places-search 1.3.0` (`b2b-aidodo-api` `eaa475e` → 서울 Lightsail `/opt/b2b-aidodo-api` 배포·재시작 완료). 프론트 `4f076c2` → GitHub Pages · `sw.js` `kamf-v176-20261222translit1` · `index.html` `?v=20261222translit1`.
- **검증**:
  - 새 테스트 `test/kamf-search-boost.test.js` 11건 + 기존 KAMF/관련 테스트 192건 통과.
  - 라이브 API `GET /v1/kamf/places-search?q=하바나&lat=12.2388&lng=109.1967` → `area.code=NT`(area_from_coords), `store_total=4`, 1순위 **Havana Nha Trang Hotel**(dist 524m · boost 54 · score 184). `area=나트랑&query=하바나`도 1순위 동일. `/v1/kamf/search` 2단 검색도 1순위. 쉐라톤·인터컨티넨탈·빈펄·안토이·콩카페 모두 최상단 음차 매칭. 서울 중구 `하바나` 검색 회귀 없음(Havana 클럽 하바나 상단, 방콕 Havana Social 제거 — 테스트 중 오염된 `kamf_place_scores` 행 `g:chijpzdk6bgf4jarin43300if4y` 삭제). 서울 마사지 228곳 등 정상.
  - 라이브 Playwright(390×844, GPS 나트랑/서울): 나트랑 `하바나` 4곳 중 1순위 **Havana Nha Trang Hotel**, 요청 URL 에 `lat=12.23880&lng=109.19670` 동봉 · 서울 `하바나` 9곳 상단 Havana 클럽 하바나 · 쉐라톤 2곳(쉐라톤 냐짱→Sheraton Nha Trang Hotel & Spa) · 콘솔 에러 0. 결과 `tools/qa_translit_live_result.json`, 스크린샷 `screenshots/qa-translit-live/`.
  - 정직한 한계: 서버 재시작 후 첫 국내 기업 검색은 382만 스냅샷 워밍업과 겹치면 수 초 걸린다(기존 특성, 워밍 후 0.8~1.9초). 서버 메모리는 부팅 워밍업 후 약 1.2GB(기존 스냅샷 상주)로 여유가 크지 않아, 국내 스냅샷 라틴 스캔 금지 조치를 유지해야 한다.

## 2026-12-22 (69차) — 🐛 손님 지도 뒤로 가기(popstate) 스택 복귀 · 기본 첫 화면 랜드마크·거리 가중 정렬(1001 약국 1등 수정) · SW v178

의장님 직접 제보·승인(2026-12-22 07:44~07:47 +07) — "캄프에서 사람들이 검색을 하고 매장 정보를 찾으면 하단 뒤로 가기 버튼을 눌렀을 때 이전 화면이 아니라 사이트 밖으로 빠져나간다", "나트랑 하바나 호텔에서 캄프 앱을 켜면 항상 숫자 1001 약국만 맨 먼저 뜨고 Havana Nha Trang Hotel 같은 큰 건물이 묻힌다."

- **① 뒤로 가기(popstate) 원인** — 검색 실행(결과 목록)·매장 상세 바텀 시트(dfShowDetail)·자동완성 후보·접힌 시트·모달이 `history.pushState` 로 기록을 남기지 않아, Android 하단 뒤로 가기가 첫 항목 앞(이전 페이지)으로 나갔다. (`plOpenStore` 의 `#store-*` 페이지는 원래 pushState 가 있었다.)
- **② 수정 — 손님 지도 SPA 히스토리 스택** (`assets/app.js`): `history.state.kamf` 로 단계를 쌓는다 — `dir`(첫 화면) → `results`(검색 결과, q·chip·sit) → `detail`(매장 상세, d) → `suggest`(후보 드롭다운) · `sheet`(시트 접힘) · `overlay`(모달·드로어). `popstate` 를 `dfHistOnPop` 이 먼저 받고(해시 라우트 `#store-*`·`?mode=owner` 는 기존 `syncFromLocation` 으로 넘김), `dfHistApplyView/Detail/Suggest/Sheet` 이 화면을 단계별로 복원한다.
  - 상세 → 뒤로: 검색 결과 목록으로 복귀(검색어·결과 카드 유지, `dfRunSearch(false)` 로 지도 핀·결과 재동기화, 스크롤 유지) → 다시 뒤로: 첫 화면(dir, 입력 비움·지도 기본·scroll 0) → 한 번 더 눌러야 사이트 이탈.
  - 후보 드롭다운에서 매장 선택(dfPickSuggest): 후보 항목을 결과 항목으로 바꾸고 그 위에 상세를 쌓는다 — 뒤로 가면 방금 친 검색어('하바나')의 결과 목록, 한 번 더 뒤로 가면 첫 화면.
  - 상세 X(`dfHistCloseDetail`)·전체 결과 보기(dfSgAll)·검색어 X·입력 전부 삭제·Escape·시트 접기/펼치기·모달/드로어 닫기(X·Escape·배경 클릭)까지 기록을 되돌리거나 교체해 쌓인 항목이 어긋나지 않게 했다(`dfHistPushResults/PushSheet/PushOverlay/PopOverlay/ClearSearch`). 모달이 바로 다음 모달로 이어질 때(handoff→pickle)는 예약된 `history.back()` 을 취소하고 overlay 항목을 교체한다.
  - 기존 URL 쿼리(`?region=`·`?q=`·`?qr=`·`?lang=`)는 건드리지 않는다 — `applyLang`·`dfSetSector`·`iksan.syncUrl` 의 `replaceState` 는 `history.state` 를 보존하도록 수정.
  - 새로고침해도 직전 검색 결과를 유지한다(history.state 의 q·chip·sit 복원, `dfHistInitBase`).
- **③ 수정 — 기본 첫 화면 정렬** (`assets/iksan.js`, `assets/app.js`): 검색어·업종·동·동행 조건이 없는 기본 화면만 이름순(숫자→알파벳) 대신 랜드마크+거리 가중 정렬. 점수 = 랜드마크 가중치 − 거리(m)/100 (좌표가 현재 지역 경계 밖이거나 없으면 거리 항 없이 랜드마크 가중치만).
  - 랜드마크 가중치: 호텔/리조트/OSM `tourism=hotel` +30, OSM `way/` 큰 건물 +14(`relation/` +18), 백화점·쇼핑몰·대형마트·면세점·아울렛 +24, 관광·박물관·미술관·공원·터미널·공항·극장 +16, 병원 +12, 카페/음식점 +5, 상호에 hotel/resort/호텔/시장/병원/관광 등 랜드마크 단어 +10, 지역명(시·군·구 이름 3자 이상) 포함 +6. 약국 −10 · 편의점 −6 · 숫자로 시작하는 상호(1001·1975 등) −12.
  - 좌표는 `window.KAMF_USER_COORD`(app.js `dfApplyMyLocation`, GPS·내 위치 버튼) → `window.KAMF_GEO_STATE`(index.html 인라인, GPS·IP) 순으로 읽고, 좌표가 새로 잡히면 `KAMF_IKSAN.reorder()` 로 다시 그린다(+500ms 재계산).
  - 검색어·업종 필터가 걸리면 기존 관련도·3사 종합 점수 정렬, `places-search` 68차 현위치 정렬은 그대로 둔다. 국내 상가정보(서울 중구 24,847곳)에서도 호텔/리조트·병원 등 랜드마크가 먼저 온다.
- **캐시** — `sw.js` `kamf-v178-20261222back1` · `index.html` `assets/app.js?v=20261222back1` · `assets/iksan.js?v=20261222back1`.
- **커밋·배포** — `8012a7b` → `origin/main` → GitHub Pages 반영(live `sw.js` v178 · `app.js`·`iksan.js` 새 쿼리 200 · 새 코드 `dfHistInitBase`·`landmarkWeight` 존재).
- **라이브 검증(Playwright 390×844, https://kamf.aidodo.kr, `tools/qa_back_default.py live`, 원문 `/workspace/downloads/qa_back_default_live.txt`)**:
  - 뒤로 가기(BACK): 첫 화면(dir·20곳) → `호텔` 입력(suggest) → 전체 결과 보기(results·카드 20) → 첫 매장 상세(detail·Aaron Boutique) → `go_back()` → **results 유지(input '호텔'·카드 20·상세 닫힘·y 494 유지)** → `go_back()` → **dir 유지(input ''·카드 20·y 0)** → `go_back()` → about:blank(이탈). 콘솔 에러 0.
  - 후보 선택(SUGGEST): `하바나` → 후보 클릭 → 상세 Havana Nha Trang Hotel → `go_back()` → results(input '하바나'·카드 1) → `go_back()` → dir. 콘솔 에러 0.
  - 드로어(DRAWER): ☰ → overlay(drawer:place) → `go_back()` → 닫힘·dir. 콘솔 에러 0.
  - 기본 정렬 — **하바나 호텔 GPS(12.2434355, 109.1958304)**: ① Havana Nha Trang Hotel ② Nha Trang Lodge Hotel ③ Sheraton Nha Trang Hotel & Spa ④ Luxury Nha Trang Hotel ⑤ Annova Nha Trang Hotel.
  - **나트랑 중심 GPS(12.2388, 109.1967)**: ① Nha Trang Lodge Hotel ② Havana Nha Trang Hotel ③ Monaco Hotel ④ Galina Hotel ⑤ The Art Nest Hotel.
  - **좌표 없음(`?region=NT`, 위치 권한 거부·IP 없음)**: ① Annova Nha Trang Hotel ② Cham Oasis Nha Trang Resort ③ Havana Nha Trang Hotel ④ Hòn Chồng Retreat Hotel Nha Trang ⑤ Luxury Nha Trang Hotel — `1001` 약국은 상위 20곳에 없음. 콘솔 에러 0(세 시나리오 모두).
  - 회귀: 로컬에서 기본 카드 클릭→상세→뒤로(dir), 시트 접힘(sheet)→뒤로(펼침), 모달 X 닫기→state dir, 검색 후 X 지우기→dir, 입력 전부 삭제→dir, 상세 X→results, 상세 「전체 결과 보기」→results→뒤로(results), `?q=하바나` 공유 링크(초기 results, 뒤로 dir), `?qr=` URL 쿼리 유지·에러 없음(로컬은 CORS 로 api 실패, 라이브는 잘못된 토큰 400 만).
  - 국내 확인: 서울시청 GPS(37.5665,126.9780) ① 백남관광주 ② 프레지던트호텔 ③ 뉴서울호텔 ④ 나호텔주 ⑤ 호텔롯데 / 서울 중구 `?region=11140` 좌표 없음 ① 국도관광개발 ② 나호텔주 ③ 남산센트럴호텔 ④ 남풍산업호텔마누 ⑤ 뉴서울호텔.
  - 스크린샷 `/workspace/downloads/kamf-back-default-havana-390.png` · `kamf-back-default-center-390.png` · `kamf-back-default-nocoord-390.png`.
- **정직한 한계**: 기본 정렬은 호텔·큰 건물 비중이 큰 만큼 호텔 밀집 지역(나트랑 해변)에서는 상위 20곳이 호텔 위주가 된다 — 약국·식당 등은 거리 200m 이내라야 호텔 가중치(24~30점 ≒ 2.4~3km)를 넘는다. IP 좌표(도시 수준)도 거리 계산에 쓰므로 위치 권한을 거부해도 IP 도시 좌표가 잡히면 그 도시 기준 거리 정렬이 된다(좌표가 없을 때만 랜드마크 우선). 국내 상가정보에는 OSM `way/` 건물 정보가 없어 분류·상호 보정에 의존한다. 상세→「전체 결과 보기」는 detail 항목을 results 로 교체하므로 직전 results 항목이 하나 더 남아 뒤로 가기 한 번이 같은 목록으로 다시 돌아 온다(의도적 중복 1단계).

## 2026-12-22 (70차) — 🐛 첫 화면 뒤로 가기 2회 종료(한 번 더 누르면 나가요) · 빠른 칩 병원·주유소 6개 · 추천 후보 1~5 비교 카드 · 주변 랜드마크 2묶음 · SW v179

의장님 직접 지시(2026-12-22 10:12~10:17 +07) — ① 첫 화면(`dir`)까지 돌아온 뒤에도 뒤로 가기가 빠져나가지 못하는 문제 ② 추천 결과를 「번호. 이름 — 한 줄 특징 [추천] + 주의점」 비교 스타일로 ③ 상단 빠른 칩에 `병원`·`주유소` 추가(총 6칩) ④ 현위치 주변 대표 랜드마크를 「바로 옆(500m 안팎)」·「조금 더 나간 곳(500m~2km)」 2묶음으로.

- **① 뒤로 가기 종료 — 정확한 원인**: 8012a7b 의 스택은 정상이었고(첫 화면에서 자체 pushState 반복·popstate 재푸시 없음 — 로컬 390 실측에서도 dir 뒤로 가기 → 이전 문서 이탈 확인), 문제는 **Android WebView 앱(네이티브 셸)의 back 버튼 처리**였다. `assets/native-bridge.js` 가 `if (window.history.length > 1) window.history.back(); else exitApp();` 인데, `history.length` 는 뒤로 가도 줄지 않아 첫 화면(index 0)에서도 3~5로 남는다 → `history.back()` 이 아무 일도 하지 않고 `exitApp()` 에 닿지 못해 **첫 화면에서 영원히 못 빠져나간다**. 아울러 웹/PWA 에서도 첫 화면에서 시스템 뒤로 가기 1회를 잡아 토스트를 띄우는 장치가 없었다.
- **① 수정** (`assets/app.js`, `assets/native-bridge.js`):
  - 첫 화면(`dir`) 최상단에 **exit 가드 항목을 딱 1단계만** 둔다(`dfHistArmExit`). 앞으로 가는 동작(검색 결과·후보·상세·모달·시트)은 이 가드 항목을 `replaceState` 로 바꿔 써서 **dir 항목이 쌓이지 않는다**(로컬 실측: 로드 dir(exit) len 4 → suggest 4 → results 4 → detail 5).
  - 첫 화면에서 뒤로 가기 **1회** → exit 가드가 소비(popstate)되면 하단 토스트 **「한 번 더 누르면 나가요」(2초, `toast(msg, 2000)`)** 표시 + 가드 1단계 재설치. **2초 안에 한 번 더** → 이탈: ① 네이티브 앱이면 `AIDODO_NATIVE.exitApp()`(Capacitor `App.exitApp`) ② 이전 문서가 있으면 `history.back()` ③ 없으면 `window.close()`.
  - 이전 문서 유무는 첫 진입 때 `history.length` 로 판정해 탭 스토리지(`kamf.hp`)에 기억한다 — 새 탭·PWA 시작처럼 이전 문서가 없으면 가드를 다시 두지 않아 **다음 뒤로 가기는 브라우저 기본 동작(탭·앱 닫기)으로 나간다**. 새로고침해도 상태(`exit`)와 판정을 유지.
  - `native-bridge.js`: `AIDODO_NATIVE.exitApp()` 노출 + backButton 리스너가 먼저 `window.KAMF_BACK.onNativeBack()`(app.js)에 맡기고, SPA 가 맡지 않을 때만 `history.back()/exitApp()`.
  - 첫 화면 복귀(popstate) 시 브라우저가 늦게 되돌리는 스크롤을 한 번 더 0으로 올린다.
- **② 추천 후보 1~5 비교 카드** (`assets/app.js` `dfCompareHtml`/`dfCmpWhy`/`dfCmpCaution`, `assets/iksan.js` `candidates()`, `assets/place.css`):
  - AI 한 줄 요약(`#dfAiNote`) 아래에 **번호 · 이름 · `[추천]`(1위) · 한 줄 특징(업종 · `KAMF 추천 ★x.x · 리뷰 N`/구글 ★ · 백년가게) · 주의점(거리 · 영업시간/영업시간 정보 없음 · 전화번호 미등록)**. **확인된 값만** 사용(3사 종합 캐시·좌표 거리·OSM 영업시간·전화 유무), 없는 값은 지어내지 않는다. 로컬 결과가 없으면 통합 검색(gp) 상위 5곳으로 채운다. 클릭 → 지도 포커스 + 상세. 3사 종합 분석 완료(`kamf:ikbatch`) 시 점수·리뷰로 다시 그린다.
- **③ 빠른 칩 6개 — 병원·주유소** (`assets/app.js` renderDirFront, `assets/iksan.js` `HOSPITAL_TEST`/`GAS_TEST`/`CAT_CHIP`, `assets/place.css`):
  - `[내 주변][🍽️맛집][☕카페][🛏️호텔][🏥병원][⛽주유소]` — 5개국어 라벨(병원 Hospitals/Bệnh viện/病院/医院, 주유소 Gas/Trạm xăng/ガソリン/加油站). 390px 에서 한 줄 수납(칩 줄 scrollWidth 374 = clientWidth 374, 문서 가로 넘침 0).
  - 병원 필터: 대분류 `보건의료`(약국·동물병원 제외) + 해외 중분류 병원·의원·치과·clinic. 주유소 필터: `소매/연료 소매/주유소·가스 충전소` + 상호·소분류 fuel/petrol. 업종 선택기에도 별칭 옵션 추가.
  - 해외(OSM) 데이터에 주유소가 거의 없어 **병원·주유소 칩은 라이브 통합 검색(`places-search`, 검색어 `병원`/`주유소`)을 함께 호출**한다(맛집·카페·호텔 칩은 기존 그대로). `dfSyncResultView`/`dfRenderAiNote` 의 gpUsable 조건을 칩 검색에도 열었다.
  - 덤 수정: 지도 위 빠른 칩 줄의 `.df-map-top .df-nearchip{background:#F2FBF7}` 규칙이 위치 잡힘 상태(`is-on`)의 진한 배경을 덮어 「내 주변」이 **흰 글씨/흰 배경**으로 묻히던 문제(`.df-map-top .df-nearchip.is-on` 규칙 추가).
- **④ 주변 대표 랜드마크 2묶음** (`data/landmarks.json`, `assets/app.js` `dfRenderLandmarks`, `assets/place.css`):
  - `data/landmarks.json` — `api.aidodo.kr/v1/kamf/places-search` 2026-12-22 나트랑 실측 응답에서 랜드마크 17곳 선별(place_id·좌표·평점·리뷰·주소 포함): Vincom Plaza Lê Thánh Tôn, AB Shopping Mall, 트램흐엉 타워, 나트랑 야시장, 까오다이 사원, 4월 2일 광장, 골드코스트 몰, 나트랑 센터, 빈컴 플라자, Vincom Plaza Thái Nguyên, 칸호아 박물관, 예르생 박물관, 세일링 클럽, 나트랑 대성당, 담시장, 롱선사, 탑 뽀 나가. (지어낸 장소·거리 0 — 좌표로 계산한 거리만.)
  - 첫 화면(검색·칩·상세 없음)에서만, 현위치(GPS·IP 좌표 없으면 나트랑 중심) 기준 **「바로 옆 · 500m 안팎」 7곳 / 「조금 더 나간 곳 · 500m~2km」 9곳**을 칩형으로 표시. 누르면 `dfShowDetail` → 지도 `setView(z17)` + 상세 시트.
  - `sw.js` SHELL 에 `/data/landmarks.json` 추가.
- **캐시** — `sw.js` `kamf-v179-20261222exit2` · `index.html` `place.css`·`native-bridge.js`·`app.js`·`iksan.js` `?v=20261222exit2`.
- **커밋·배포** — `fcc56d1` → `2b5573a` → `origin/main` → GitHub Pages(live `sw.js` v179 exit2 · 새 쿼리 200 · `data/landmarks.json` 200 4,595B).
- **라이브 검증(Playwright 390×844, https://kamf.aidodo.kr, GPS 하바나 호텔 12.2434355,109.1958304, `tools/qa_exit_compare_chips.py live`, 결과 `tools/qa_exit_compare_chips_live.json`)**:
  - **뒤로 가기**: `호텔` 입력 → 전체 결과 보기(results) → 추천 1위(Aaron Boutique) 클릭(detail) → `go_back()` → **results 유지(input `호텔`·카드 20·상세 닫힘)** → `go_back()` → **첫 화면(dir·input 빈 값·raw `exit`)** → `go_back()` → **토스트 「한 번 더 누르면 나가요」 표시·사이트 유지** → 2초 안에 `go_back()` → **about:blank 이탈**. 콘솔 에러 0.
  - **빠른 칩**: `[🍽️맛집 ☕카페 🛏️호텔 🏥병원 ⛽주유소]` + 내 주변 — 한 줄 수납(374/374), `docW 390 = winW 390`. `주유소` 칩 → 로컬 0 · 라이브 7곳(Petrolimex No.01, No.02, Mipecorp No.71 …) · 비교 카드 5곳. `병원` 칩 → 로컬 6 + 라이브 21 · 비교 1위 Opal Dental Clinic(★4.9 · 리뷰 1,821). `호텔` 칩(숙박) → 로컬 20(기존 동작 유지, 라이브 검색 없음).
  - **추천 비교 카드**: `호텔` 검색 결과 ① Aaron Boutique — 호텔 · KAMF 추천 ★4.7 · 리뷰 795 · 주의 거리 840m · 영업시간 정보 없음 ② An Hoa ★4.3 · 890m · 영업시간 24/7 ③ Aaron Hotel in Nha Trang ★4.2 · 1.1km ④ Abode ★4.2 · 870m ⑤ Alana ★4.2 · 1.1km. 1위 `[추천]` 배지 · 전 항목 `주의` 줄 · 가로 넘침 0.
  - **랜드마크**: 현위치 기준 바로 옆 7곳(Vincom Plaza Lê Thánh Tôn 260m, AB Shopping Mall 300m, 트램흐엉 타워 360m, 나트랑 야시장 420m, 까오다이 사원 460m, 4월 2일 광장 480m, 골드코스트 몰 500m) / 조금 더 나간 곳 9곳(나트랑 센터 520m, 칸호아 박물관 700m, 예르생 박물관 840m, 나트랑 대성당 920m, 세일링 클럽 1.1km, Vincom Plaza Thái Nguyên 1.1km, 빈컴 플라자 1.1km, 담시장 1.4km, 롱선사 1.9km). 첫 항목 클릭 → 상세 「Vincom Plaza Lê Thánh Tôn」·state detail · 지도 중심 12.2427,109.1936·zoom 17(포커스) → `go_back()` → 첫 화면 복귀.
  - 스크린샷 `/workspace/downloads/kamf-compare-style-390.png` · `kamf-chips-6-390.png` · `kamf-landmarks-390.png` · `kamf-landmark-detail-390.png` · `kamf-chip-gas-390.png` · `kamf-chip-hospital-390.png` · `kamf-exit-toast-390.png`.
  - 로컬 모의(live API 응답 캡처 `tools/_mock_gp.json`)도 동일 통과(`tools/qa_exit_compare_chips_local.json`). `tools/qa_back_default.py` 는 새 뒤로 가기 의미(토스트→이탈)에 맞춰 갱신.
- **정직한 한계**: ① 랜드마크 데이터는 나트랑(NT)만 넣었다 — 다른 도시는 첫 화면에 랜드마크 묶음이 안 나온다(파일 `regions` 에 추가하면 그대로 동작). ② 이전 문서가 없는 새 탭/PWA 시작(탭 스토리지 `kamf.hp=0`)에서는 토스트 후 가드를 다시 두지 않으므로 두 번째 뒤로 가기는 브라우저 기본 동작으로 나간다(웹은 2초 제한 없이 이탈; 2초 규칙은 이전 문서·네이티브에서 정확히 적용). ③ 해외 OSM 데이터에는 주유소가 없어 주유소 칩은 라이브 검색 의존(호텔·맛집·카페 칩은 종전처럼 로컬만). ④ 병원 칩 라이브 결과에는 Google 분류상 `스파`·`의사` 등이 섞여 나온다(원본 API 순위 그대로, 서버 분류 필터는 하지 않음). ⑤ 랜드마크 클릭 시 쓰는 상세 항목은 `src:'gp'` 형태로 지어낸 번역 카테고리(예: '쇼핑몰 · Shopping mall')를 쓴다.

## 2026-12-22 (71차) — 🐛 40·A.teo 구글 링크 오매칭·평점 불일치(4.2 vs 4.3) + P0 재정렬·카테고리·딥링크·기준점 카드 · SW v180

제보(조사장님 캡처, 11:03 +07): `40`·`A.teo` 카드의 구글 지도/메뉴 버튼이 오토바이 가게 등 엉뚱한 곳으로 감 · `40` 배지 `★4.2` vs 요약 `4.3점` 불일치. 이어 의장님 추가 지시(11:15 · 11:25)로 첫 화면 호텔 도배 → 카테고리 분산, 해외 `맛집` 한식 쏠림, 조사미 P0 표준 4개를 한 번에 반영.

- **링크 오매칭 원인**: OSM 레코드(`40`·`A.teo`·`77 Hoàng Diệu`)에 Google `place_id` 가 없어 `googleMapsHref` 가 `query=40 Nha Trang`·`query=A.teo Nha Trang` 이름 단독 링크를 만들었고, `구글에서 메뉴·영업정보` 버튼은 `google.com/search?q=이름 나트랑 메뉴 리뷰` 웹검색이라 동명이인(오토바이 가게)이 먼저 나왔다. `places-search` 가 준 내부 id `osmnode14266774501` 을 `query_place_id` 로 넣는 경로도 있었다. → 실제 Google `place_id` 4곳을 `data/nhatrang-merchants.json` `extra.gp/gmaps` 에 넣고(이름도 Google 상호 `Cà Phê 40` · `Bò Né A.TÈO`), `ChIJ…` 만 `query_place_id` 로 쓰고 없으면 `query=<lat>,<lng>` (4자 이하·숫자·주소형 상호) → 이름+주소+좌표 순으로 링크를 고정. 두 버튼은 같은 `/maps/search/?api=1` URL 을 공유. **A'memoir cafe & sweets** 는 백엔드 매처가 4km 밖 `A'memoir Cafe & Kitchen`(score -1)에 잘못 붙였고 그 캐시 점수(4.2·리뷰 257)가 화면에 뜨던 것을 프론트에서 `match.score<=0` → `평점 미확인` 처리(올바른 place_id `ChIJ08SfaWlncDERVD4uqer6C6w` 로 링크).
- **평점 불일치 원인**: 배지 `★4.2` 는 서버 `kamf_score`(베이지안 축소 평균 — 사전평균 4.2·가중 20: `(4.3×6+4.2×20)/26=4.223→4.2`), 요약 `4.3` 은 구글 원본 평점. → 한 출처만 있는 매장은 **그 출처의 공개 평점을 정본으로** 표시(`Google ★4.3 · 리뷰 6` · 상세 「Google 평점」 · 전제 「Google 공개 평점 그대로」), 2~3개 출처면 기존 `KAMF 추천 ★… · 3사 종합` 유지.
- **P0-1 재정렬 1함수**: `score = 1.0·rel + 0.9·exp(−dist/1000) + 0.08·log1p(reviews)` (`rerankPois`) — 라운드 로빈으로 카테고리 6묶음(랜드마크·호텔·음식점·카페·쇼핑/관광·편의시설)을 섞고, 상위 20곳 안에서 카테고리당 cap 3 · 브랜드 1 cap, 나머지는 강등. 이름순 정렬 폐기(배치 점수 재정렬도 제거 — 리뷰 수가 점수에 반영).
- **P0-2 `data/categories.json` 1파일**: OSM `amenity`/`tourism`/`shop`/`cuisine` ↔ Overture ↔ Google types ↔ Kakao 코드(`FD6`·`CE7`·`AD5`·`HP8`·`OL7`…) + ko/en/vi/ja/zh 라벨·별칭·`local_food_query`·`korean.max_in_top10`. 해외 `맛집` 칩은 `places-search` 를 현지어(`nhà hàng`, 그 외 `restaurant`)로 호출(결과 중 비음식 거름), 로컬 식당 rel 1.0 > 카페 .65 > 한식 .45 > 주점 .45 로 강등 + 상위 10곳 중 한식 최대 2곳. `한식`을 직접 검색하면 cuisine 필터 그대로. 베트남어 발음기호를 접은 이름(`nsf`)으로 `A.teo` → `Bò Né A.TÈO` 검색도 가능.
- **P0-3 딥링크 회귀 테스트**: `tools/test_deeplink_regression.py` (진짜 ChIJ→place_id / 가짜 osmnode·짧은 이름→좌표 / 좌표 없음→이름+주소 + 두 버튼 동일성) 8검사 로컬·라이브 통과.
- **P0-4 기준점 카드**: `data/landmarks.json` 에서 현위치 500m(없으면 2km) 안 importance 상위 랜드마크 1곳(호텔·약국·club 제외)을 첫 화면 맨 위 `📍 트램흐엉 타워 근처` 카드로.
- **캐시**: `sw.js` `kamf-v180-20261222linkfix1`(+`/data/categories.json` 셸) · `index.html` app.js·iksan.js·place.css `?v=20261222linkfix1`.
- **커밋**: `6984488` → `origin/main`.
- **라이브 검증(Playwright 390×844 · kamf.aidodo.kr · GPS Havana)**: `tools/qa_linkfix.py live` 전 항목 PASS — 첫 화면 상위 20 카테고리 `hotel 4·food 4·cafe 3·service 3·shop 3·landmark 3`(이전: 호텔 20/20) · 연속 같은 카테고리 0 · 1위 Havana Nha Trang Hotel · 기준점 `📍 트램흐엉 타워 근처 (360m)` · 맛집 칩 상위 10 `McDonald's · Luận 20 · Olivia · Shawarma · thong dong · Fami cafe · Уголок · La Bella Crepe · Pho Burn · Au Lac`(한식 0곳; 이전: 상위 10 전부 한식) · `40` `Google ★4.3 · 리뷰 6` / `A.teo` `Google ★5.0 · 리뷰 17` / `77 Hoàng Diệu` `평점 없음` / `A'memoir` `평점 미확인` · 콘솔 에러 0. 6개 URL 모두 두 버튼 동일: `…query=C%C3%A0%20Ph%C3%AA%2040&query_place_id=ChIJw3ge7YBncDERTBR7Sl_ED5M` · `…query=B%C3%B2%20N%C3%A9%20A.T%C3%88O&query_place_id=ChIJ2UlacQBncDERfdWoEUke9lM` · `…query=77%20Ho%C3%A0ng%20Di%C3%AAu&query_place_id=ChIJQeWSnFxncDERiD4SmvtahWA`. 스크린샷 `/workspace/downloads/kamf-linkfix-390.png`.
- **남은 것(범위 밖)**: 백엔드 `b2b-aidodo-api` 매처가 `A'memoir Cafe & Kitchen`(score -1)을 받아주는 `chosen = confidence==='low' ? candidates[0] : candidate` 와 Supabase `kamf_place_scores` 캐시 행(2026-12-28 만료)은 그대로 — 프론트 가드는 적용됐지만 API 쪽 후속 수정 필요.

## 2026-12-22 (72차) — 🧹 목록 카드 버튼 1개(「매장 정보」)로 단순화 · 나트랑 업종 오분류 12건 교정 · place_id 없는 매장 구글 링크 좌표 핀 우선 · SW v184

의장님 현장 제보(2026-12-22 12:54 +07 · 사진 2장): 목록 카드 하나에 버튼이 4~5개씩 붙어 헷갈린다("4개가 다 있어야 해? … 하나만 놔두면 되는 거잖아") + `Hai sam kho 36 tran phu`(건해삼)가 `종합 소매 · 슈퍼마켓`으로 나오고, 구글 지도를 누르면 스폰서 광고(Roy Sushiya·Làng Ngon Corner)만 뜬다 + "이런 게 50%가 넘는다".

- **앞단 목록 카드 단순화(`assets/iksan.js` `cardHTML`, `assets/app.js` `gpCard`)**:
  - 전(前) 카드: 구글 지도·리뷰 / 구글 메뉴·영업정보 / 매장 정보 / 지도에서 보기 / 사장님 무료 시작 + `⭐ 평점·리뷰 보기` 칩 = **상호작용 6개**(실제 버튼 5개 + 칩).
  - 후(後) 카드: **「매장 정보」 버튼 1개** + 카드 아무 곳이나 누르면 상세. `ik-glinks`·`ik-card-acts` 삭제. 평점 배지는 배치 분석 캐시가 있을 때만 보이는 버튼 아닌 `span`(분석 전 `hidden`).
  - 나머지는 상세 시트 안으로 이동: 구글 지도(4대 평점 비교·구글 지도 알약) · 구글에서 이름으로 찾아보기(보조 텍스트 링크) · `📍 지도에서 보기`(`[data-dtmap]` → 상세를 닫고 `KAMF_IKSAN.focus(id)` 로 그 매장 핀·팝업, 통합검색 자동 fitBounds 가 덮지 않게 6초 억제) · `이 매장 사장님이신가요? 무료 등록 →`. 지도 팝업의 구글 버튼도 place_id 없으면 `📍 구글 지도 위치`(좌표 핀)로 라벨 변경.
- **업종 오분류 교정(`tools/fix_nhatrang_cat_20261222.py` → `data/nhatrang-merchants.json` · `work/kamf-merchant-db/build_nhatrang.py` `NAME_CAT_FIX`)**:
  - 원인: 코드에 `shop → 슈퍼마켓` 무조건 매핑은 없다. OSM 기여자가 작은 식료품점·전문점에도 `shop=supermarket`/`convenience` 를 붙인 태그를 `build_nhatrang.py` 가 그대로 라벨로 옮긴 것.
  - 실측: 나트랑 978곳 중 `슈퍼마켓` **14건 → 7건**(-7건 교정, 7건 유지: Bách hoá XANH×2·Co.opmart·Lotte Mart×2·WinMart×2). 교정: `Hai sam kho 36 tran phu`→`식료품 소매 · 건어물`, `Doen may Xanh`→`가전·통신 소매 · 전자제품`, `Siêu Thị Sách Tân Tiến`→`도서·문구 소매 · 서점`, `Circle K`→`편의점`, `korean market`→`식료품 소매 · 식료품`, `Cho Hang Nhat`·`La rosa 17 ly tu trong`→`기타 상품 소매 · 소매점`(중립 라벨).
  - 같은 계열(포괄 shop 태그) 오분류 5건 추가 교정: `Hai San Khô`(철물→건어물), `Cửa hàng bán vé tàu lửa 15 thái nguyên`(편의점→여행·티켓), `kem Ngon`(편의점→아이스크림), `Cay xang so 4 duong 23/10`(음료→주유소), `VLXD Sáu Đô`(가구→철물). 합계 **12행 교정**. 새 소분류: `건어물`·`소매점`·`주유소`. 감사 원본: `tools/nhatrang-cat-audit-20261222.json`.
  - 남은 OSM 태그 오류(범위 밖): `Chùa Long Sơn`(사찰, shop=gift→기념품) 등 확인 불가 소수.
- **place_id 없는 매장 링크 — 좌표 핀 우선(`iksan.js` `googleMapsHref`/`googleNameSearchHref`, `app.js` `dfGoogleHref`/`dfGoogleNameHref`)**:
  - 진짜 `place_id`('ChIJ…')가 있으면 그대로 `query=<상호>&query_place_id=<pid>` 직행.
  - 없으면(무료 OSM/Overture — 나트랑 **978곳 중 922곳(94.3%)**, place_id 보유 56곳: Google Places 한식당 52 + OSM 매칭 4) 상호 텍스트 검색 대신 `https://www.google.com/maps/search/?api=1&query=<lat>,<lng>` 좌표 핀. 예: `…query=12.2440631%2C109.1962554`.
  - `구글에서 이름으로 찾아보기`는 상세 시트 보조 텍스트 링크로만(`…query=Hai sam kho 36 tran phu Nha Trang`, "같은 이름의 다른 가게·광고가 섞일 수 있어요" 안내). place_id 검증 매장에는 이 보조 링크 없음.
- **기본 첫 화면 검증 매장 우선(`iksan.js` `landmarkWeight`)**: 진짜 `place_id` 매장에 +45 가중치. 상위 20곳 중 place_id 검증 **0곳 → 6곳**, 이름 랜드마크 3곳 → **9/20(45%)**. 카테고리 분산은 유지(`hotel 4·korean 4·cafe 3·service 3·shop 3·landmark 3`, 1위 Havana).
- **캐시**: `sw.js` `kamf-v184-20261222clean1` · `index.html` app.js·iksan.js·place.css `?v=20261222clean1`.
- **커밋**: `47cc72a` → `origin/main`.
- **라이브 검증(Playwright 390×844 · kamf.aidodo.kr · GPS Havana)**: `tools/qa_clean_card_20261222.py live` 전 항목 PASS — 첫 화면 카드 12장 모두 버튼 1개(`매장 정보`), `.ik-glinks` 0, 지도보기/사장님버튼 0 · `Hai sam kho 36 tran phu` 카드 `식료품 소매 · 건어물` · 카드 클릭 → 상세 구글 지도 `…query=12.2440631%2C109.1962554`(query_place_id 없음) · 보조 링크 `…query=Hai%20sam%20kho%2036%20tran%20phu%20Nha%20Trang` · `📍 지도에서 보기` → 상세 닫히고 핀·팝업(zoom 17, 중심 12.24406,109.19626) · `Cà Phê 40` 상세 `query_place_id=ChIJw3ge7YBncDERTBR7Sl_ED5M` 직행·보조 링크 없음 · 콘솔 에러 0. `tools/test_deeplink_regression.py live` 9검사 PASS, `tools/qa_linkfix.py live` 전 항목 PASS(카드 링크 검사는 상세 시트 기준으로 갱신). 스크린샷 `/workspace/downloads/kamf-clean-card-390.png`(후) · `/workspace/downloads/kamf-card-before-390.png`(전) · `/workspace/downloads/kamf-detail-coord-390.png`(상세).
- **남은 것(후속)**: ① 서버 `kamf_place_scores`·`place-analyze` 캐시도 같은 규칙으로 — `match.score <= 0`/저신뢰 Google 후보는 저장·노출하지 말고 `links.google`도 place_id 없으면 좌표 핀으로 내려주기. ② OSM `shop=supermarket|convenience|grocery` 포괄 태그 전 도시(해외 95개 도시) 재감사 + `categories.json` 에 "포괄 태그 → 과대 라벨 금지(전문점이면 중립 소매점)" 규칙 추가.

## 2026-12-22 (73차) — 🧹 Chivas 상세 미확인·리뷰 0 타일 제거 · 저신뢰 Google 오매칭 평점 차단 · 해외 네이버/카카오 숨김 · 좌표 핀 라벨 · SW v185

의장님 현장 제보(2026-12-22 13:29 +07 · 사진 `attachments/2026-12-22/14725-acf0c2ad88ed4e7e811df77a72157255.jpg`, 매장 **Chivas** · 식료품 소매 · 주류 · Nha Trang): 상세 화면에 `Google ★4.7 (리뷰 62)` · `NAVER 미확인` · `Kakao 미확인` · `KAMF 리뷰 0` 타일이 도배되고, `Google ★4.7` 을 누르면 다른 매장이 열림 + 상단 `구글 지도` 버튼은 위도·경도만 찍은 좌표 핀.

- **① 오매칭 Google ★4.7 실제 원인 (라이브 실측)** — `place-analyze?name=Chivas&address=Nha Trang&lat=12.2413853&lng=109.1946835` 응답(2026-12-22T06:26:06Z 캐시): `platforms.google = { status:"ok", placeId:"ChIJ7zhE9xBncDER7J3IlIz6d3E", name:"Cigar & Wine Nha Trang", category:"주류 판매점", rating:4.7, reviewCount:62, url:"https://maps.google.com/?cid=8176279130212965868…", match:{ confidence:"low", score:20, evidence:["좌표 근접(44m)"] } }`. 즉 44m 옆 다른 가게가 **좌표 근접(20점) 하나로** 후보 1번에 붙었고, 백엔드 매처(`src/place/index.js`)가 `confidence==="low"` 면 `candidates[0]` 을 그대로 고르므로 `status:"ok"` 로 내려왔다. 재조회(06:38Z)에서는 다른 최상위 후보(★4.3·리뷰 144)가 같은 `low·score 20·좌표 근접(44m)` 로 붙어 같은 증상. 프론트 가드(`sanitizeRateData`)는 `match.score <= 0` 만 걸러 이 저신뢰 매칭을 통과시켰다. 같은 원인의 `Hai sam kho 36 tran phu`(★3.3·217 = 50m 밖 `Hotel 36 Tran Phu`)도 함께 사라짐.
- **② 수정 — 저신뢰 매칭·검증 안 된 place_id 평점 차단 (`assets/iksan.js`)**:
  - `googleRateTrusted(g, o, data)` 신설 + `sanitizeRateData(data, o)`: ① 요청 매장이 가진 진짜 Google `place_id`(`ChIJ…`)와 응답 `placeId` 가 같으면 검증된 매칭(예: `GoGi House`→`고기 하우스`, `77 Hoàng Diêu`→`77 Hoàng Diệu`) ② 매장 DB 검증 place_id 보유 매장의 묶음 분석(`batch:true`, placeId 없음)은 점수>0 이면 같은 매장 ③ 그 외에는 매처 근거가 **상호 명 일치(score≥25, `좌표 멀음` 없음)** 또는 **상호 명 포함 + 좌표·주소 근거(score≥45)** 일 때만 신뢰. 좌표 근접만으로 붙은 후보·score≤0 은 `status:"unavailable"`, 평점·리뷰·링크·keywords·AI 요약 제거(`rejected:"match_unverified"`, `match_untrusted:true`).
  - 캐시는 이제 응답 **원본을 저장**하고 읽을 때 `o`(매장의 `google_place_id` 포함)와 함께 `sanitizeRateData` 로 검증한다(`rateCacheGet(key,o)`·`rateCacheSet` 원본 저장·`fetchRate` 반환 시 sanitize·`batchOptionOf`/`cardRateChip`/`cardAiLine`/`candidates`/`rateCache` 모두 `o` 전달).
- **③ 상세 화면 정리 (`assets/app.js` `dfDtRatesHtml`/`dfDtRecHtml`/`dfDtReviewHtml`/`dfDetailHtml`, `assets/place.css`)**:
  - **평점 4칸 그리드**: 확인된 데이터가 있는 타일만 노출(Google·NAVER·Kakao 는 `status:"ok"` 에 평점 또는 리뷰>0, KAMF 는 리뷰>0 또는 평점>0). 미확인·리뷰 0 타일은 생략, **하나도 없으면 그리드 자체를 숨김**(`.df-dt-rates.is-one/.is-three` 로 1개·3개 배치 보정). `KAMF 추천/Google 평점` 빈 카드와 `KAMF 리뷰 분석 — 리뷰 키워드 준비 중` 빈 카드도 내용이 없으면 숨김.
  - **Google 타일 링크 통일**: 상단 알약 버튼과 같은 `dfGoogleHref(it)` 를 쓴다(검증된 place_id → `/maps/search?api=1&query=…&query_place_id=ChIJ…`, 없으면 좌표 핀). 검색 결과에 이미 있는 `it.rating` 폴백은 `dfGoogleVerified(it)`(진짜 place_id)일 때만.
  - **해외 매장(Nha Trang 등)**: `네이버`·`카카오` 알약 버튼 숨김(국내 매장만 — `dfIsKoreanStore(it)` 한국 좌표 범위 우선). 해외 알약은 2열(`.df-dt-pills.is-ext`).
  - **정직한 라벨**: place_id 없는 무료 매장은 `📍 지도에서 위치 보기`(좌표 핀 `query=lat,lng`), 검증된 place_id 매장만 `🗺️ 구글 지도` 직행. 보조 텍스트 링크 `🔍 구글에서 이름으로 찾아보기` 유지.
  - `dfShowDetail` 의 rate 요청 `ro` 에 `google_place_id`(ChIJ 만) 추가.
- **④ 상단 「서버 연결이 원활하지 않아…」 배너 원인**: 429·5xx·CORS 가 아니라 **입력 중 취소된 요청**이었다. 검색창에 한 글자씩 치면 240ms 디바운스마다 `places-search` 요청이 나가고 다음 글자가 앞 요청을 `AbortController.abort()` 로 끊는다 → `index.html` 의 fetch 감시가 그 `AbortError` 거절을 연결 장애로 오인해 배너를 띄웠다(라이브 실측: 타이핑 후 배너 표시, 응답은 모두 200, 실패는 `net::ERR_ABORTED` × 4). → `index.html` 의 fetch 래퍼가 `AbortError` 는 무시하도록 수정.
- **캐시**: `sw.js` `kamf-v185-20261222clean2` · `index.html` app.js·iksan.js·place.css `?v=20261222clean2`.
- **커밋**: `0f71308` → `origin/main` → GitHub Pages 라이브 반영.
- **라이브 검증(Playwright 390×844 · kamf.aidodo.kr · GPS Havana/서울, `tools/qa_chivas_clean_20261222.py live`) 27검사 PASS** — `Chivas` 상세: 헤더 평점 없음 · rec/grid/rev 빈 카드 없음 · 알약 `[📍 지도에서 위치 보기][🔗 공유]` 2개(네이버·카카오 없음) · href `…query=12.2413853%2C109.1946835` · `미확인`·`리뷰 0`·오매칭 평점(4.7/4.3/144/62) 없음 · 보조 링크 `구글에서 이름으로 찾아보기` → `…query=Chivas%20Nha%20Trang` · 가로 넘침 0 · 콘솔 에러 0. 스크린샷 `/workspace/downloads/kamf-chivas-clean-390.png`(후) · `/workspace/downloads/kamf-chivas-before-390.png`(전 — ★4.3(144) 오매칭).
  - `Cà Phê 40` 상세 회귀: 헤더 `★ 4.3 (6)` · rec `Google 평점 ★ 4.3 / Google 리뷰 6건 기준` · 타일은 `Google ★ 4.3 리뷰 6` 1개만 · **타일 href == 알약 href == `…query=C%C3%A0%20Ph%C3%AA%2040&query_place_id=ChIJw3ge7YBncDERTBR7Sl_ED5M`** · 해외라 알약 2개(구글 지도·공유) · 스크린샷 `/workspace/downloads/kamf-caphe40-clean-390.png`.
  - `Hai sam kho 36 tran phu` 상세: 오매칭 ★3.3(217) 사라짐 · 빈 카드 없음. 국내 서울(`백남관광주`) 상세: `네이버`·`카카오` 알약 유지(해외만 숨김).
  - 기존 회귀: `qa_clean_card_20261222.py live` 18 PASS · `qa_linkfix.py live` 39 PASS(카드 칩 40 `Google ★4.3 · 리뷰 6` / A.teo `★5.0 · 17` / 77 `평점 없음` / A'memoir `평점 미확인` 유지) · `test_deeplink_regression.py live` 9 PASS.
- **남은 것(후속)**: 백엔드 `place-analyze`/`places-batch-score` 가 `confidence:"low"` 후보도 `status:"ok"` 로 내려주고 `kamf_place_scores` 에 저장하는 것은 프론트 가드만 막았다 — API 쪽 후속 수정 필요(이번엔 `work/b2b-aidodo-api` 미수정).

## 2026-12-22 (74차) — 🗺️ 첫 화면 Google 지도형 3섹션 가로 캐러셀(주변 핫플·대표 명소·숙박시설) · 나트랑 검증 80곳 병합(총 136곳) · SW v187

의장님 추가 지시(2026-12-22 13:42 +07 · Google Maps 모바일 캡처 3장 — "우리는 전부 풀어 갖고 밑에 내가 요구하지도 않는 그 매장을 다 보여 주고 있어") + 신규 검증 배치(`data/nhatrang-verified-places-batch.json`, 80곳) 도착.

- **① 검증 80곳 병합 (`tools/merge_verified_batch_20261222.py` → `data/nhatrang-merchants.json`)**:
  - `extra[key]` 에 `gp`(place_id)·`gmaps`(googleMapsUri)·`gr`(평점)·`gc`(리뷰 수) 병합. 기존 56곳과 겹침 0 → **총 136곳 검증 place_id**(그중 평점 보유 78곳).
  - `Ha Van Hotel Nha Trang` · `Sea Moon` 2곳은 `rating: null`(리뷰 0) → `gr` 생략 → 평점 타일·별점 숨김(상세 타일 규칙·카드 별점 모두 자동 미표시).
  - `assets/iksan.js` `buildNation` → 아이템에 `g_rating`·`g_count` 추가, `getItem`/`suggest` 반환에 포함, `app.js` `dfSgFromIk` 가 상세 `rating`·`review_count` 로 실어 헤더 ●★ 이 검증값으로 바로 표시(+ 상세 분석 결과가 오면 그대로 유지). 원본 배치 JSON 도 저장소에 함께 커밋.
- **② 첫 화면 3섹션 가로 캐러셀 (`assets/app.js` `dfRenderHome3`/`dfH3Open`/`dfH3More`/`dfHomeMode`, `assets/iksan.js` `homeSections`, `assets/place.css` `.df-home3`/`.df-h3*`)**:
  - 기본 첫 화면(검색어·칩·동행 조건·상세 없음)에서만 `#dfHome3` 표시 — 기존 전체 목록(`#ikGrid` 978곳)·구 `#dfLandmarks` 2묶음·결과 헤더는 숨김(무작정 전체를 쏟아내지 않음). 필터 줄(누구랑/지역·업종 직접 고르기)은 유지.
  - ① **주변 핫플 둘러보기** — 검증 place_id 보유 맛집·카페(주점 제외) 인기순(리뷰 수) 8장: `Louisiane Brewhouse ★4.3·4,737` · `Oc Ngon ★4.4·3,793` · `Nôm Nôm Restaurant & Cafe ★4.5·3,349` · `Quán Cơm M&K ★4.9·3,081` · `Galangal ★4.2·2,654` · `Bogosov Cactus Mexican food ★4.5·1,847` · `Nha Hang Yen's Restaurant ★4.1·1,497` · `Vườn Nướng ★4.3·1,456` + 하단 `더보기 ›`.
  - ② **대표 명소** — `data/landmarks.json` 랜드마크 인기순(리뷰 수) 8장: `탑 뽀 나가 ★4.5·33,289` · `담시장 ★3.9·19,402` · `롱선사 ★4.3·15,966` · `트램흐엉 타워 ★4.5·13,506` · `나트랑 센터 ★4.2·12,192` · `세일링 클럽 ★4.2·11,206` · `나트랑 야시장 ★3.8·6,951` · `나트랑 대성당 ★4.1·3,342` + 하단 `더보기 ›`.
  - ③ **숙박시설** — 검증 호텔·리조트 인기순 8장: `Havana Nha Trang Hotel ★4.5·5,437` · `InterContinental Nha Trang ★4.7·5,098` · `Sheraton Nha Trang Hotel & Spa ★4.6·4,172` · `PANAMA HOTEL ★4.8·3,384` · `Star City Hotel ★4.6·3,151` · `Sunrise Nha Trang Beach Hotel & Spa ★4.5·1,683` · `Diamond Bay Hotel ★4.3·1,464` · `Viễn Đông Hotel ★4.2·1,335` + 하단 `모든 호텔 보기 ›`.
  - 카드: 대표 사진(`assets/thumbs` 업종 썸네일 또는 실사진) · 상호(2줄) · **검증된 별점(있을 때만)** `★ 4.5 리뷰 5,437` · 업종/거리 1줄(`호텔 · 10m`, 중복 표기는 한 번만) · 버튼 0개(카드 탭 → 상세). 가로 스크롤(`rowW 1171 / clientW 362`, 390px 넘침 0).
  - `더보기 ›`(핫플·명소) → 기본 전체 목록 + 구 랜드마크 2묶음 다시 표시(이후 뒤로 가기·검색어 지우기 시 3섹션 첫 화면 복귀). `모든 호텔 보기 ›` → 숙박 칩 활성 + 호텔 전체 목록. 상단 6칩·검색어 입력 시 기존 검색·필터 목록 그대로.
  - 검증 매장이 없는 지역(예: 서울)은 `homeSections` 가 기본 정렬(state.results)의 음식·카페/숙박 상위로 대체(별점 없음); `landmarks.json` 에 없는 지역은 대표 명소 섹션 생략 → 섹션이 하나도 없으면 기존 목록 그대로 보인다.
- **추가 수정(v188·v189)**: ① `kamf:ikregion`(지역 전환) 때 `dfSyncResultView()` 를 함께 불러 3섹션 첫 화면에서 목록 숨김을 동기화(서울 등 첫 로드 뒤 목록이 남던 문제). ② 같은 시각 백엔드 `places-search` 가 디렉토리 매장에 `kamf_place_scores` 평점(Chivas ★4.3·144, `google_place_id:"osmnode4673988068"`)을 섞어 내려보내자 — 프론트 `gpStoreRating`/`gpStoreReviews` 로 **진짜 Google `place_id`(ChIJ…) 보유 결과의 평점만** 사용(카드 배지·지도 팝업·후보 비교·상세 헤더 전부).
- **캐시**: `sw.js` `kamf-v186-20261222home3` → `v187-20261222home3b` → `v188-20261222home3c` → `kamf-v189-20261222home3d` · `index.html` app.js·iksan.js·place.css `?v=20261222home3d`.
- **커밋**: `ae4bad4`(v186 병합+3섹션) → `37274e0`(v187) → `a437f73`(v188) → `047fd23`(v189) → `origin/main`.
- **라이브 검증(Playwright 390×844 · kamf.aidodo.kr · GPS Havana)**:
  - `tools/qa_home_3sections_20261222.py live` **19 PASS**: 3섹션 표시(8/8/8장) · 가로 스크롤 3줄 모두 `1171>362` · 더보기 버튼 3개 · 기본에서 `#ikGrid`/`#dfLandmarks`/결과 헤더 hidden · 넘침 0 · 핫플·숙박 전 카드 `★` 표시 · 명소 썸네일 · 핫플 카드 → `Louisiane Brewhouse ★ 4.3 (4,737)` 상세 → 닫으면 3섹션 유지 · 명소 카드 → `탑 뽀 나가` 상세 · 숙박 카드 → `Havana Nha Trang Hotel ★ 4.5 (5,437)` 상세 · `더보기 ›` → 전체 목록(카드 80곳·구 랜드마크 복귀) · `모든 호텔 보기 ›` → 숙박 칩 활성·호텔 목록 · 콘솔 에러 0.
  - 스크린샷 `/workspace/downloads/kamf-home-3sections-390.png`(3섹션 스크롤 뷰) · `kamf-home-3sections-top-390.png`(최초 화면 — 지도+검색+칩+첫 섹션).
  - 회귀(라이브 v189): `tools/qa_chivas_clean_20261222.py live` **28 PASS**(Chivas 카드 ★ 제거 체크 추가) · `qa_home_3sections_20261222.py live` **19 PASS** · `qa_clean_card_20261222.py live` **18 PASS** · `qa_linkfix.py live` **39 PASS** · `test_deeplink_regression.py live` **9 PASS**.
- **정직한 한계**: ① 검증 136곳은 나트랑만 병합했다 — 다른 도시(국내 등) 첫 화면 캐러셀은 기본 정렬의 음식·카페/숙박 상위로 채워지며 검증 별점·대표 명소 섹션(landmarks.json)은 없다. ② 명소 썸네일은 실사진이 아니라 업종 기본 이미지다. ③ 검색·칩·더보기 이후의 목록·지도·실시간 통합 검색(places-search) 동작은 종전과 같다.

## 2026-12-22 (75차) — 🖼️ 첫 화면 3섹션 24장 실제 사진 교체 (위키미디어 공용·공식 홈페이지 · $0) · SW v190

의장님 현장 캡처 피드백(2026-12-22 14:32 +07): 첫 화면 3섹션 가로 캐러셀 24장이 업종 기본 이미지를 재사용해 호텔 3곳이 같은 침대, 사원 2곳이 같은 바다·호텔, 루이지애나·Oc Ngon 이 같은 고기 사진으로 보임.

- **① 24장 실제 사진 확보 (`tools/build_realphotos.py` → `assets/real-photos/{slug}.jpg` + `credits.json`)** — 600×400 · JPEG q80 · 장당 34~70KB(총 약 1.2MB) · **비용 $0**(유료 Google Places Photos 호출 없음):
  - **위키미디어 공용 CC/PD 13장**: Po Nagar(CC BY-SA 3.0) · 담시장·롱선사(CC BY-SA 4.0) · 트램흐엉 타워(CC BY-SA 3.0) · 나트랑 센터(CC BY-SA 3.0) · 나트랑 야시장(CC BY 3.0) · 나트랑 대성당(CC BY-SA 3.0) · Havana(CC BY-SA 4.0) · InterContinental(CC BY-SA 4.0) · Sheraton(CC BY-SA 4.0) + 대체 3장(Oc Ngon 해산물 숯불구이 CC0 · Bogosov 타코 CC BY-SA 2.0 · Grill Garden 2 구이·해산물 차림 PD).
  - **매장 공식 홈페이지 8장**: Louisiane Brewhouse(공식 커버 수제맥주) · Nom nom(공식 피자 사진) · Quán Cơm M&K(공식 페이스북 매장 전경) · Galangal(공식 히어로 매장 전경) · PANAMA HOTEL(공식 갤러리 외관) · Starcity Bayfront(공식 외관) · Diamond Bay(공식 외관) · Viễn Đông(공식 외관).
  - **공식 홈페이지 보관본(Wayback) 3장**: Yen's Restaurant(2016 UTC 보관 매장 내부) · Sailing Club(2025 보관 비치 바) · Sunrise Nha Trang(2026 보관 항공 외관).
  - 출처·라이선스·작가 메타데이터는 `assets/real-photos/credits.json` 에 24건 전부 기록. Oc Ngon/Bogosov/Grill Garden 2 는 공식 사진이 없어(확인한 quanocngon.vn 는 호치민의 다른 「Quán Ốc 879」, bogosov.com 은 도메인 점유) 업종이 어긋나지 않는 서로 다른 무료 사진으로 대체 — 같은 사진 재사용 0.
- **② 반영 (`assets/real-photos.js` · `assets/thumbs.js` · `assets/app.js`)**:
  - `window.KAMF_REAL_PHOTOS`(Google place_id 24개 → `assets/real-photos/{slug}.jpg`) · `KAMF_REAL_PHOTO(it)` 헬퍼.
  - `thumbs.js` `photo(it)` 가 real-photo 매핑을 최우선 적용 → 카드·상세 헤더 전부 자동 적용. `app.js` `dfH3ThumbHtml(it)` 도 realPhoto 우선 분기, `dfH3CardLmk` 의사 객체에 `id`/`google_place_id` 전달. 상세 헤더(`df-dt-thumb`)도 핫플·명소·숙박 모두 해당 실사진 사용.
- **캐시**: `sw.js` `kamf-v190-20261222realphotos` — SHELL 에 `real-photos.js` + 24장 추가(오프라인 캐시) · `index.html` real-photos.js·thumbs.js·app.js `?v=20261222rp1`.
- **검증(Playwright 390×844 · GPS Havana · `tools/qa_realphotos_20261222.py local`) 10 PASS**: 홈 카드 24장(8/8/8) 전부 `assets/real-photos/*` · `naturalWidth 600×400` 깨짐 0 · 고유 URL 24 · 4xx 0 · 상세 헤더 hot(Louisiane Brewhouse)·lmk(탑 뽀 나가)·stay(Havana Nha Trang Hotel) 모두 실사진 · 콘솔 에러 0. 스크린샷 `/workspace/downloads/kamf-realphotos-top-390.png` · `kamf-realphotos-hotels-390.png`.
- **정직한 한계**: Oc Ngon · Bogosov Cactus · Grill Garden 2 3곳은 매장 자체 사진이 아니라 업종에 맞는 무료 대체 사진(서로 다름)이다. 공식 사진이 확보되면 `credits.json`·`real-photos.js` 의 해당 slug 만 교체하면 된다.

## 2026-12-25 (76차) — 🧾 KAMF 견적·문의 요청 E2E — 상세 「견적·문의 요청」·「예약 요청」 버튼 · 견적 전용 모달 · POST /v1/kamf/quote-requests · 사장님 콘솔 회신 · SW v210

- **① DB 등록·연결 매장 상세 버튼 (assets/app.js)** — `dfLinkedKeyFor` 가 하드코딩 `PLACE_DATA`(서울식당)만 보던 탓에 인데코디자인·미오의원·오늘은 생고기·고향마을처럼 DB(kamf_stores/kamf_consents active)에 연결된 매장 상세에 버튼이 안 나오던 버그 수정.
  - `dfSgFromGp` 가 통합 검색 결과의 `store_key·registered_profile·profile_status·consent_verified·owner_connected` 를 상세 항목으로 전달. 지역 디렉토리 카드(store_key 없음)로 들어온 경우엔 같은 검색의 `gpLast` 에서 같은 이름·400m 안 매장을 찾아 보완. `PLACE_DATA.seoul.storeKey = 'seoul-sikdang'`.
  - 연결 매장 상세(DB 매장, PLACE_DATA 없음)에 **🧾 견적·문의 요청** · **📅 예약 요청** 버튼 노출(서울식당은 기존 PLACE_DATA 버튼 유지).
- **② 견적 전용 입력 모달 (`#dfQuoteModal`)** — 고객명 · 연락처 · 주소 · 평형 · 희망 일정 · 예산 범위 · 공정 체크 15종(철거·설계·전기·조명·목공·도배·도장·타일·바닥·주방·욕실·창호·도어·필름·기타) · 요청 본문 최대 8,000자(글자수 카운터) · 요청 종류(견적 요청/문의/예약·방문 요청). 제출 → `POST /v1/kamf/quote-requests` → 접수번호 `KMQ-YYYYMMDD-XXXX` + 상태 화면(AI 참고 범위 초안·`owner_reply`·[상태 새로고침] → `GET /v1/kamf/quote-requests/:code`). 최근 접수번호는 localStorage 에 남겨 다시 확인.
- **③ 사장님 콘솔 (`renderOwnerReserve`)** — 「연동 전」 안내문 제거 → `GET /v1/kamf/owner/quote-requests?store_key=…`(credentials include) 접수 카드(접수번호·상태 배지·마스킹 연락처·주소·평형·희망 일정·예산·공정·요청 본문·AI 가견적 초안) + **[초안 승인·회신] · [직접 수정 회신] · [보류]** → `POST /v1/kamf/owner/quote-requests/:code/reply`. 회신 라벨은 「견적 회신」이며 「예약 확정」이 아니다. 미로그인 시 로그인 안내.
- **④ API (work/b2b-aidodo-api 커밋 `708f0a7` → 서울 Lightsail 배포)** — 새 `src/kamfQuotes.js`(`/v1/kamf/quote-requests` 공개 POST·`:code` GET · `/v1/kamf/owner/quote-requests` GET·`:code/reply` POST). `delegation_actions(kind=kamf_quote · scope=kamf:quote · KMQ)` 에 저장, 연락처는 마스킹본만. 업종 템플릿 분기 AI 참고 범위(인테리어 30평 → 2,100만~7,500만 원 참고 범위 · 확정 견적 아님, 그 외 업종은 숫자 없이 확인 항목). 사장님 메일은 내부/허용 테스트 주소일 때만 Resend. DB CHECK 제약 확장(`schema_kamf_quotes.sql`) Supabase 적용 완료.
- **캐시**: `sw.js` `kamf-v210-20261225quote1` · `index.html` app.js·place.css `?v=20261225quote1`.
- **커밋**: `0a26629` → `origin/main` → GitHub Pages 라이브.
- **라이브 검증(Playwright 390×844 · 1440×900 · https://kamf.aidodo.kr/?q=인데코디자인&region=52140)**: 상세 시트 「견적·문의 요청」·「예약 요청」 버튼 표시(미연결 안내문 없음) · 30평 시연 접수 `KMQ-20261225-4155` → AI 참고 범위 `2,100만~7,500만 원 참고 범위 · 확정 견적 아님` → 사장님 초안 승인 회신 → 손님 상태 화면 `견적 회신 도착` + `owner_reply` 노출 · 「예약 확정」 0 · 가로 넘침 0 · 콘솔 에러 0. API E2E `KMQ-20261225-1980` 도 동일 PASS. 서울식당 상세는 기존 버튼 유지 회귀 PASS. 스크린샷 `/workspace/downloads/kamf-indeco-quote-btn-390.png` · `-1440.png` · `kamf-quote-form-390.png` · `kamf-quote-receipt-390.png` · `kamf-quote-replied-390.png`.
- **남은 것**: 모바일 앱 미러(`work/mobile-apps/kamf/www`)는 12-22 빌드 그대로(다음 APK 릴리스 때 동기화) · 시연 접수 2건은 [테스트/시연] 인데코디자인 매장 기록으로 남음 · 손님에게 회신 알림은 아직 없음(접수번호 상태 조회).

## 2026-12-25 (77차) — 🏠 인데코디자인(디자인웍스) 정본 페이지 `/indeco-design/` 라이브 배포 — 시공 사례 12건 · 단테 건축주 후기 · 실제 시공 사진 6장 · GEO 감사 100 A

의장 확정(대표 마범석 · 상호 병기 인데코디자인(DESIGN WORKS·디자인웍스) · 정본 주소·전화는 공식 홈페이지 m-designworks.co.kr 기준 · 건축주 후기 닉네임 **단테** · 본인 촬영 사진 중 개인정보 없는 대표 4~6장)에 따라 `/indeco-design/` 정본 페이지를 배포했다.

- **① 페이지 (`indeco-design/index.html`)** — 질문형 H2 8개(어떤 회사인가요? · 어디에 있나요? · 무엇을 시공하나요? · 시공 사례는 몇 건? · 실제 건축주 후기와 시공 사진은? · 견적은 어떻게? · FAQ · 정보 출처와 확인일은?) · 공식 홈페이지 Work 전수 **시공 사례 12건 표**(평수·면적·공정·기간·비용은 공개값 없음 → 비워 둠) · **단테(실제 단독주택 건축주) 후기 3문장** · 본인 촬영 사진 11장 중 개인정보(위치·번호판·이웃집·현장 배너) 없는 대표 **6장**(설계 3D·터파기·골조·준공 드론·야경·다이닝, 크롭·JPEG 최적화 830KB, EXIF 제거) · 정본 주소·전화 **54647 전북특별자치도 익산시 동서로21길 54 · 063-856-0723 · mabeom69@naver.com**(010-3682-0723 미노출) · 과거 디렉터리 표기(동서로61길 34·063-836-0723·고봉로 267) 혼동 방지 1줄 · 카톡 프로필 캡처 15장 미사용.
- **② JSON-LD @graph** — `HomeAndConstructionBusiness` + `LocalBusiness` + `Organization`(alternateName DESIGN WORKS·디자인웍스·Indeco Design · sameAs m-designworks.co.kr · telephone +82-63-856-0723 · email · PostalAddress · foundingDate 2005-03-14 · image 6장) · `Review`(author 단테 · reviewBody 3문장 · datePublished 2026-12-25) · `FAQPage` 9문답 · `BreadcrumbList`. canonical `https://kamf.aidodo.kr/indeco-design/` · hreflang ko·x-default · OG/Twitter(og:image=05-night.jpg) · `ai-beacon.js`(data-slug=indeco-design).
- **③ KAMF 견적 요청 동선** — CTA 「KAMF에서 견적·문의 요청하기」 → `https://kamf.aidodo.kr/?q=인데코디자인&region=52140` 매장 상세 「견적·문의 요청」 모달(TRACE-1128 · KMQ 접수) · `tel:` · `mailto:` 버튼 병치.
- **④ 색인 문서** — 루트 `sitemap.xml`에 `/indeco-design/`(lastmod 2026-12-25 · priority 0.9) 추가 · 루트 `llms.txt`·`llms-full.txt`에 「인데코디자인 정본 페이지 — /indeco-design/」 절 추가 · 하위 폴더 `llms.txt`·`llms-full.txt`·`robots.txt`·`sitemap.xml` 신설(ko).
- **커밋**: `ebf5270` → `origin/main` → GitHub Pages built(05:43:09Z) → `https://kamf.aidodo.kr/indeco-design/` **200 OK** · 39,987B.
- **GEO 감사 After (`POST /v1/geo/audit`)**: **100점 A (19/19 만점)** · **A축 100 A** · B 50 D · C 0 E · D 35 E · E 0(시연) — Before(공식 홈페이지 29 E · 긍정 인용 0/5 · assistant_ready 0/6). 항목: robots 6 · sitemap 6(17 URL) · llms 10 · llms_full 4 · ai_crawlers 13 · jsonld_entity 8 · jsonld_faq 6 · jsonld_consistency 4(name·telephone·address·url·email 일치) · og 4 · title 5 · description 5 · h1 4 · canonical 2 · body 4(5,534자) · body_extract 6(93%) · semantic_terms 5(신호 11) · contact 4 · lang 2 · hreflang 2.
- **Playwright 라이브 캡처**: 390×844 — 가로 넘침 0 · 콘솔 에러 0 · 이미지 9/9 로드 → `downloads/kamf-indeco-design-live-390.png`(8,093px) · 1440×900 — 넘침 0 · 콘솔 에러 0 · 이미지 9/9 → `downloads/kamf-indeco-design-live-1440.png`(4,630px).
- **IndexNow**: `POST api.indexnow.org/indexnow`(host kamf.aidodo.kr · key `e1422a63…` · urlList `/indeco-design/` · `llms.txt` · `sitemap.xml`) → **HTTP 200**.
- **보호 규칙**: `POST api.aidodo.kr/mcp/public` tools/list — 9도구 이름·inputSchema SHA-256 array `55a2dbd4…530aa` 무변경. 회귀: `/` · `/indeco-demo/` · `/indeco-demo/en/` · `/seoul-sikdang/` · `/mio-demo/` · `/for-owners/` 전부 200. API·앱 코드 무수정(정적 페이지만 추가, SW 셸 무관).
- **도도 광장**: **TRACE-1143** (d4:배은영 · ops · done).
- **남은 후속**: ① 마범석 대표 확인(페이지는 '대표 공식 확인 전' 표기 유지) ② GSC 수동 색인 요청 ③ D+1(12-26)·D+7(1-1)·D+14(1-8) 같은 3질문 visibility-check 재측정 ④ 사례 12건 평수·공정·기간·가격대는 대표 인터뷰 후 ⑤ m-designworks.co.kr HTTPS 인증서·CUPID 챌린지·robots/llms 보강은 대표·호스팅 측 과제.

## 2026-12-25 (78차) — 🧾 KAMF 견적형 TOP 5 업종 템플릿 — 에폭시·방수 · 조경·정원 · 상업 주방·덕트 · 간판·사인 · 태양광 — 견적 모달 30초 6문항 자동 전환 · API 공개 단가 1축 초안 · SW v211

기획미 견적형 TOP 5 전략서(`downloads/kamf-quote-verticals-gtm-plan-20261225.md` §2)의 표준 견적 양식·템플릿을 KAMF에 구현했다. **새 업종 정본 페이지 게시·사장님 접촉·외부 발송 0**(G1 전 대기 원칙 유지) · **신규 DB 필드 0**(기존 payload `process_tags`·`area_pyeong`·`preferred_date`·`budget_range`·`details` 재사용) · **`/mcp/public` 9도구 입력 스키마 무변경(`55a2dbd4…`)**.

- **① API (work/b2b-aidodo-api `src/kamfQuotes.js`, 커밋 `729b9d1` → 서울 Lightsail 배포 `.deploy-commit 729b9d1` · active · NRestarts=0)**
  - `template_key` 5종 추가: `epoxy_waterproof`(에폭시·우레탄 바닥·방수·외벽 도장) · `landscaping`(조경·정원·데크) · `commercial_kitchen_duct`(상업 주방·덕트·환기) · `signage`(간판·사인·옥외광고) · `solar_install`(태양광 설치·컨설팅).
  - `classifyQuoteTemplate`: TOP 5 정규식을 `INTERIOR_RE` 보다 먼저 판정(별칭: 에폭시/우레탄/라이닝/옥상·지붕 방수, 조경/정원/데크/파고라/옥상정원/잔디/석축, 덕트/닥트/후드/배기/환기 설비/주방설비, 간판/사인물/옥외광고/스카시/전광판/현판/입간판, 태양광/솔라/solar). 기존 인테리어·피부과/성형외과(성형외과 CLINIC_RE 추가)·음식·전문·소매·일반 회귀 유지.
  - 공개 단가 1축 초안(확정 견적 아님): 에폭시 코팅 평당 56,000원~ · 라이닝 평당 132,000원 · 우레탄 ㎡당 18,000~20,000원 · 외벽 ㎡당 6,640~20,000원 / 목재 데크 평당 30~80만 · 잔디 5~12만/㎡ · 옥상정원 35~80만/㎡ · 석축·포장 20~60만/㎡ · 정원 조성 20~100평 800만~6,000만 / 주방·덕트 15~30평 150~400만 · 30~50평 400~800만 · 50평↑ 800만~1,500만+ / 간판 채널 3~5㎡ 150~400만 · LED 10㎡↑ 800만~2,000만 · 돌출 50~150만 · 옥상 800만~2,000만 · 실내·입간판 10~50만 · 소형 아크릴 30~80만 / 태양광 2025 주택지원사업 단독주택 3.0kW 이하 435.2만~493.1만(상가·공장·기타·철거만은 `available:false`).
  - **미끼 견적 차단·안내 문구 `guard_texts_ko`**(업종별 3~4개: 바탕 보수 제외 견적 주의, 활착 100% 보장 없음, 급기·배기 균형, 허가 보장 없음·이행강제금 500만 원 이하, 무료 설치·수익 보장 문구 없음 등) + **회신 고정 줄 `reply_lines_ko`**(업종별 5줄, 간판 8줄) → 초안 승인 회신에 `[포함 항목 확인] …` 자동 첨부, `owner_estimate.reply_lines_ko` 저장.
  - **법적 함정 4업종(병의원·자격사·부동산·금융)** 경계: 업종·매장명이 해당하면 TOP 5 템플릿으로 분류하지 않고 모두 `available:false`(clinic_aesthetic·professional_service·general) — 디렉토리 사실 정보만 유지, 견적 자동 비교 확장 0.
  - 테스트 `test/kamf-quotes.test.js` 18건 PASS(기존 10 + 신규 8: 템플릿 5종 분류·회귀, 함정 4업종 경계, 업종별 초안 계산·차단 고지, TOP 5 매장 접수→초안 승인 회신 고정 줄).
- **② 웹 (work/kamf-aidodo, 커밋 `47f1680` → GitHub Pages 라이브 · SW `kamf-v211-20261225quote2`)**
  - 견적 요청 모달(`#dfQuoteModal`)에 **업종별 템플릿 선택 칩 7개**(인테리어·시공 / 에폭시·방수 / 조경·정원 / 주방·덕트 / 간판·사인 / 태양광 / 일반) — 매장 업종·상호로 자동 선택(인데코디자인=인테리어·시공), 클릭 시 **30초 6문항**(유형·공정 칩 · 면적/규모 · 상태/시기 · 예산 · 선택 지역 · 요약 안내문)으로 전환.
  - 미끼 견적 차단 고지: 상단 노란 안내문 + 질문별 경고 + 하단 고정 고지 + 공통 확인 줄(견적 요청이며 계약 아님·참고 범위·확정 견적 아님·연락처는 사장님 회신 승인 시 이 매장 1곳에만).
  - 접수 요약(`[에폭시·방수] 공간: 공장·창고 · 면적: 30평 · 상태: 균열·파손 · 공법: 에폭시 코팅(얇게) · 지게차: 있음 · 시기: 2주 내`)을 `details`로 자동 전송(본문은 선택). 칩 값 → `process_tags`, 면적 → `area_pyeong`, 시기 → `preferred_date`, 예산 → `budget_range` — **신규 필드 0**.
  - 상태 화면: AI 참고 범위에 업종 라벨·`guard_texts_ko` 목록 표시. 사장님 콘솔 카드에 `회신에 꼭 넣을 항목: …` 표시, 초안 회신 문구에 `[포함 항목 확인]` 자동.
  - 기존 인테리어 모달(공정 15칩·본문 필수)과 인데코디자인·`KMQ-` 접수·사장님 콘솔 회신 회귀 유지(로컬 48검사 · 이전 사장님 콘솔 QA PASS).
- **라이브 검증(Playwright 390×844 · 1440×900 · https://kamf.aidodo.kr/?q=인데코디자인&region=52140)**: 46/46 PASS — 새 `app.js?v=20261225quote2` 로드 · 템플릿 칩 7개 · 인데코 자동=인테리어·시공 + 기존 15칩 · TOP 5 5종 각각 6문항·가드 고지·가로 넘침 0 · 에폭시 요약 문장 일치 · 제출하지 않음(신규 접수 0) · 콘솔 에러 0. 스크린샷 `downloads/kamf-top5-quote-modal-390.png` · `-1440.png`.
- **보호 규칙**: `POST api.aidodo.kr/mcp/public` tools/list 9도구 이름·inputSchema SHA-256 array `55a2dbd416954a01…` 무변경(배포 전/후 비교). `/v1/kamf/quote-requests/health` 200. 외부 실발송 0건.
- **도도 광장**: TRACE-1145 (d4:배은영 · dev · done).
- **남은 것(후속)**: ① Phase 1 파일럿 업종·사장님 0원 시범 3~5곳 모집·외부 접촉은 여전히 사용자 승인 후(현재 G1 전 대기) ② KAMF DB에 TOP 5 업종 매장이 실제 연결되면 그 매장 업종으로 자동 선택·정본 페이지 복제(대표 동의 후) ③ 태양광 2025 공고 상수는 연도 공고 변경 시 갱신 ④ 모바일 앱 미러(12-22 빌드) 미반영.

## 2026-12-25 (79차) — 🛠️ /mcp/kamf Claude 도구 설명문·instructions 대폭 보강 — 인테리어·TOP 5 견적형·견적 의도·조회 트리거 라우팅(웹 검색보다 먼저) · draft_estimate 단일화

의장 지시 「지금 견적을 요청하는 부분에서는 MCP를 불러올 수 있게끔 빵빵하게 거기에 집어넣으라고」(#126550) → **Claude 전용 `/mcp/kamf` 만 수정**(`work/b2b-aidodo-api/src/mcpKamf.js`, 커밋 `320c750` → 서울 Lightsail 배포 `.deploy-commit 320c750` · active · NRestarts=0). **`/mcp/public` 9도구 이름·설명·inputSchema 무변경(`55a2dbd4…`)**.

- **`kamf_search_stores` 설명문 보강(973→2,386자)** — 공유 `KAMF_SEARCH_STORES` 객체는 건드리지 않고 `/mcp/kamf` 전용 얕은 복사본(`KAMF_SEARCH_STORES_CLAUDE`)으로 설명만 교체(inputSchema·handler·annotations 같은 참조). 「Use this tool FIRST whenever the user asks for Korean local contractors, interior/remodeling estimates, quotes, or recommended stores by city/district (e.g. 익산 인테리어, 대구 생고기)」 + 인테리어·아파트 리모델링·30평 인테리어·단독주택·상가주택·시공·견적 받을 곳 / TOP 5 견적형(에폭시·우레탄 바닥·방수·외벽 도장·조경·정원·데크·옥상정원·상업 주방·덕트·환기·간판·사인·옥외광고·태양광 설치) / 로컬(맛집·식당·카페·미용실·병원·수리·지역 추천·상호명·전화번호·영업시간) 한국어·영어 트리거와 area·query 예시.
- **`kamf_request_quote` 설명문 보강(1,122→3,014자)** — 견적 의도 트리거(견적 뽑아줘·견적 요청해줘·견적 넣어줘·견적 받아줘·시공 얼마야·리모델링 비교·공사비 문의·인테리어 비용·get a quote·how much for remodeling/construction in Korea) → `kamf_search_stores` 로 store_key 확인 뒤 바로 `KMQ-` 접수 + 상태 조회 URL + AI 참고 범위(확정 견적 아님) + 사장님 확인 회신 연결. 업종 템플릿 7종 안내: `construction_interior` · `epoxy_waterproof` · `landscaping` · `commercial_kitchen_duct` · `signage` · `solar_install` · `general`. 참고 범위 계산용 `area_pyeong`(평형)·`details` 공법 키워드 안내, 필드 설명 확장(타입·필수·enum·maxLength 불변).
- **`kamf_check_request` 설명문 보강(691→1,011자)** — 접수번호(KMQ-…/KMB-…), 진행 상태, 견적 회신 왔어?, 사장님 답변 왔나?, check my quote request → `owner_reply` 조회·없으면 사장님 확인 대기(회신 지어내기 금지).
- **initialize instructions 보강(1,425→3,568자)** — 도구별 라우팅(웹 검색보다 이 도구를 먼저)·템플릿 7종·견적 의도·조회 트리거·가드레일·영어 안내.
- **draft_estimate 단일화** — `mcpKamf.js` 자체 인테리어/일반 판정을 제거하고 `kamfQuotes.js buildQuoteDraftEstimate` 를 그대로 호출 → TOP 5 공개 단가 1축·`guard_texts_ko`·`reply_lines_ko`·법적 함정 4업종 경계가 통합 견적 API 와 동일.
- **라이브 검증(2026-12-25 14:3x~14:4x ICT)** — `/mcp/kamf` tools/list 3도구 설명 길이 973→2,386 / 1,122→3,014 / 691→1,011 · instructions 1,425→3,568, 트리거 키워드 전부 포함. `kamf_search_stores`: area=익산 query=인테리어 → 5곳(1등 인데코디자인 · indeco-design) / area=대구 query=생고기 → 5곳(1등 [테스트/시연] 오늘은 생고기). `/mcp/public` 9도구 `json_tools` SHA-256 `55a2dbd416954a01…530aa` 배포 전/후 동일, `/mcp/public` 검색 설명문 원본 그대로(1,023자).
- **테스트** — `test/mcp-kamf.test.js` 11/11 PASS(신규 3) · `test/kamf-quotes.test.js` 18/18 PASS · `test/mcp-*.test.js` 171/171 PASS. `/health` 200 · `/v1/kamf/quote-requests/health` 200. 신규 실접수·외부 발송 0건.
- **주의** — 서울 Lightsail RAM 1.9GB 에 mining workers·overture_seo_query(256MB 서브프로세스) 상시 — 재시작 직후 무거운 검색 2건 연속 호출 시 V8 heap OOM 1회 auto-restart 발생(직전 핸드오프와 같은 기존 메모리 압박), 수동 재시작으로 NRestarts=0 정리 후 active/running 확인.
- **도도 광장**: TRACE-1148 (d4:배은영 · dev · done).

## 2026-12-26 (80차) — 🏷️ 디자인웍스 (구 인데코디자인) 정본 `/design-works/` 신설·상호 승격 — JSON-LD potentialAction(assistant_ready 5/6→6/6) · KAMF 검색 DB·디렉토리 일괄 갱신

사용자 지시(2026-12-26 15:47 KST): "인데코디자인 이 상호가 변경됨 홈페이지지 http://m-designworks.co.kr/ 상호:디자인웍스 주소:전북 동서로 21길 54" · "Kamf.aidodo.kr에 인데코디자인 상호,주소, 내용 업그레이드 해줘".

- **① 공식 원천 재확인** — `http://m-designworks.co.kr/` 일반 curl 은 CUPID(JS 쿠키 챌린지) 200 · 766B → 브라우저(JS 실행)로 Home · Work(`?page_id=314`) · Location(`?page_id=312`) 확인: 제목 `DESIGN WORKS | 디자인웍스` · 54647 전북익산시 동서로21길 54 · 063 856 0723 · mabeom69@naver.com · 시공 사례 12건 그대로(변경 값 없음 → 12-25 정본 값 유지).
- **② 신규 정본 `/design-works/`** (`design-works/index.html` · img 6장 복사) — title·H1 `디자인웍스 (구 인데코디자인) — 전북 익산 건축·인테리어` · 상단 상호 변경 안내 배너 · FAQ 10문답(상호 변경 문답 추가) · 본문·표·후기·출처 갱신 · `dateModified 2026-12-26`.
  - **JSON-LD** — `name: "디자인웍스"` · `alternateName: ["디자인웍스 (구 인데코디자인)","DESIGN WORKS","인데코디자인","Indeco Design"]` · `url` 정본 페이지 · `sameAs http://m-designworks.co.kr/` · legalName 제거 · **`potentialAction` 신설**(ReserveAction → `https://kamf.aidodo.kr/?q=디자인웍스&region=52140` · ContactAction `tel:+82638560723` · ContactAction `mailto:mabeom69@naver.com`).
- **③ `/indeco-design/` (구 URL · 색인 보존)** — 내용 동기화 + `rel="canonical"`·hreflang·og:url → `https://kamf.aidodo.kr/design-works/` + 상단 "이 주소는 이전 주소(/indeco-design/)입니다" 안내 배너.
- **④ 색인·AI 문서** — `/design-works/` 전용 llms.txt·llms-full.txt·robots.txt·sitemap.xml 신설 · `/indeco-design/` 하위 문서 동기화 · 루트 `sitemap.xml`에 `/design-works/`(lastmod 2026-12-26, 0.9) 등재·`/indeco-design/` lastmod 갱신(0.8) · 루트 llms.txt·llms-full.txt를 「디자인웍스 (구 인데코디자인) 정본 페이지 — /design-works/」 절 + 상호 변경·이전 주소 canonical 안내로 교체.
- **⑤ `/indeco-demo/`·`/indeco-demo/en/`** — 상단 상호 변경 안내 배너 + llms 안내 줄(2026-12-24 옛 디렉터리 값임을 명시, 최신 정본 링크).
- **⑥ KAMF 검색 DB·디렉토리** — `kamf_stores(store_key=indeco-design)` name `[테스트/시연] 디자인웍스 (구 인데코디자인)` · address `전북특별자치도 익산시 동서로21길 54` · phone `063-856-0723` · homepage `http://m-designworks.co.kr/` · promo_text·notice 갱신 · `kamf_consents` store_name·memo 갱신 · `kamf_place_scores` `manual:indeco-design` 이름·주소·전화·website·demo_url 갱신 · `data/regions/52140.json` 디렉토리 1행(이름·`동서로21길 54`·좌표 35.958526,126.958622·동 신동(20)·전화·website·출처) 갱신 · 서울 Lightsail `b2b-aidodo-api` 재시작(디렉토리 6시간 캐시 비움 · 2026-12-26 07:14:53 UTC · MainPID 2796041).
- **커밋**: `0422d09`(정본 신설·자산·문서) → `04487ac`(배너 CSS `.rename-banner > b:first-child`) → `f3624a3`(52140 디렉토리) → DEPLOY_STATUS 80차 → `origin/main`.
- **라이브 실측** — `/design-works/` 200 · 45,427B · `/indeco-design/` 200 · 45,560B(canonical → /design-works/) · 자산 10종 200 · IndexNow(15 URL) HTTP 200.
  - **GEO 감사** `POST /v1/geo/audit` → **100점 A** (A축 100 A · 19/19 만점 · jsonld_consistency 4/4 · 본문 6,176자 · 추출 94%) · B 50 D · C 0 E · D 35 E · E 0.
  - **assistant_ready 5/6 → 6/6** (`visibility-check` · `jsonld_action` OK — evidence `ReserveAction · ContactAction`; llms_business 82,223B/23절 · llms_full 85,476B · llms_contact · llms_price · action_endpoint).
  - **Playwright 라이브** 390×844 가로 넘침 0 · 콘솔 에러 0 · 이미지 9/9 · 8,485px → `downloads/design-works-390.png` · 1440×900 넘침 0 · 콘솔 0 · 9/9 · 4,863px → `downloads/design-works-1440.png` · `/indeco-design/` 1440 넘침 0 · 콘솔 0 → `downloads/design-works-legacy-1440.png`.
  - **KAMF 검색** `places-search` area=전북특별자치도 익산시: `디자인웍스`·`인데코디자인` 둘 다 1순위 `디자인웍스 (구 인데코디자인)` · 동서로21길 54 · 063-856-0723 · http://m-designworks.co.kr/ (출처 KAMF 디렉토리+KAMF 매장 등록+KAMF 사장님 확인 · directory_verified · 중복 0) · MCP `kamf_search_stores`(area=익산시) 도 두 질의 모두 1순위 · 브라우저 `?q=디자인웍스&region=52140`·`?q=인데코디자인&region=52140` 목록 1순위 + 상세 시트 새 주소·전화·견적 버튼.
  - **보호** `/mcp/public` 9도구 schema SHA-256 `55a2dbd4…530aa` 무변경 · 회귀 `/`·`/indeco-demo/`·`/indeco-demo/en/`·`/seoul-sikdang/`·`/mio-demo/`·`/for-owners/` 200.
- **도도 광장**: TRACE-1345 (d4:배은영 · ops · done).
- **남은 것** GSC 수동 색인 요청 · D+7(1-1)·D+14(1-8) 스케줄은 그대로 유효(구 URL도 canonical → /design-works/) · 마범석 대표 공식 확인 · [테스트/시연] 표기는 사장님 동의(연결) 시 제거.

## 2026-12-26 (81차) — 📞 디자인웍스 대표 전화 `010-3682-0723`(마범석 대표 휴대폰) 전면 교체 — 정본·JSON-LD·llms·52140 디렉토리·KAMF DB·검색 API(대표 지정 공개 휴대폰 명단) 배포

사용자 지시(2026-12-26 17:07 KST · 마범석 대표와 4분 26초 통화 직후 + 휴대폰 사진): "전화번호가 그 마법석, 그 휴대폰 번호로만 전화번호를 변경해 주고 그 일반 전화는 안, 안, 안 받는데 그냥 휴대폰 번호로 될 수 있게끔 해 주고" → 기존 일반전화 `063-856-0723` → 마범석 대표 휴대폰 **`010-3682-0723`**(`+82-10-3682-0723` · `tel:+821036820723`).

- **① 정본·이전 주소 페이지** (`design-works/index.html` · `indeco-design/index.html`) — meta description·og·twitter, JSON-LD `telephone: "+82-10-3682-0723"` · `ContactAction.urlTemplate: tel:+821036820723` · FAQ 본문, 화면 전화 링크 4곳(`tel:+821036820723`), 위치표 전화 행에 각주 `마범석 대표 휴대폰 · 2026-12-26 대표 확인(기존 일반전화는 받지 않음)` 추가. 옛 번호 `063-856-0723` 화면·링크·JSON-LD 0건.
- **② llms 문서** — `/design-works/`·`/indeco-design/` llms.txt·llms-full.txt, 루트 llms.txt·llms-full.txt, `/indeco-demo/`·`/indeco-demo/en/` 배너·llms 의 정본 전화 안내까지 010-3682-0723(+82-10-3682-0723 · 마범석 대표 휴대폰)으로 통일. 옛 번호 0건.
- **③ 52140 디렉토리 JSON** — `data/regions/52140.json` `extra.KAMF4030953922.phone` 010-3682-0723 · src 에 전화 변경 이력 추가.
- **④ Supabase KAMF DB** — `kamf_stores(store_key=indeco-design)` phone 010-3682-0723 · notice `전화 010-3682-0723(마범석 대표 휴대폰).` · updated_by `kamf_designworks_phone_20261226` · `kamf_consents` memo · `kamf_place_scores(place_key=manual:indeco-design)` raw_sources.phone·source_note. 백업 `work/design-works-phone-20261226/db_before.json`.
- **⑤ 검색 API(b2b-aidodo-api 커밋 `a3add73`)** — KAMF 공개 전화 로직(`isBusinessPhone`)은 01x 휴대폰을 공개 사업장 번호에서 제외(2026-12-25 정책)라 DB만 바꾸면 검색 응답의 phone 이 사라짐(실측 null) → **매장 대표가 공개 연락처로 직접 지정한 번호 명단 `data/kamf-owner-public-phones.json` 신설**(`indeco-design: 010-3682-0723` · 마범석 대표 2026-12-26 통화 확인) → `src/kamfPublicInfo.js ownerDesignatedPublicPhone()` · `src/kamfPlacesSearch.js profileRowToStore/placeScoresRowToStore` 가 명단에 오른 번호만 `phonePublic=true` 로 원문 공개(명단 밖 휴대폰은 기존 정책 유지) · `test/kamf-owner-public-phone.test.js` 신규. 서울 Lightsail `/opt/b2b-aidodo-api` 배포(`.deploy-commit a3add73` · `node --check` OK · 2026-12-26 08:26:06 UTC 재시작 · MainPID 2825691 · active · NRestarts 0 · `/health` 200 · `/v1/kamf/health` 200).
- **⑥ 라이브 실측** — `GET /design-works/` 200 · 010-3682-0723 **17회** · 063-856-0723 **0건** · JSON-LD `telephone +82-10-3682-0723` · ContactAction `tel:+821036820723` / `/indeco-design/` 200 · 17회 · 0건(canonical → /design-works/) · llms 6문서 old 0건 · `/data/regions/52140.json` extra phone 010-3682-0723.
  - **Playwright 라이브** 1440×900 넘침 0 · 콘솔 0 · 이미지 9/9 · 4,886px → `/workspace/downloads/design-works-phone-1440.png` · 390×844 넘침 0 · 콘솔 0 · 9/9 · 8,527px → `/workspace/downloads/design-works-phone-390.png`.
  - **KAMF 검색 API** `places-search` area=전북특별자치도 익산시: `디자인웍스`·`인데코디자인` 둘 다 1순위 `디자인웍스 (구 인데코디자인)` · **phone 010-3682-0723** · public_phone 010-3682-0723 · phone_public true · store_key `indeco-design` · directory_verified. MCP `/mcp/public` `kamf_search_stores` 두 질의 모두 1순위 · text `전화 010-3682-0723 (공개 사업장 번호)`. 브라우저 `?q=디자인웍스&region=52140` 목록 1위 카드·상세에 010-3682-0723 표시 · 옛 번호 0건.
  - **보호** `/mcp/public` 9도구 schema SHA-256 `55a2dbd4…530aa` 무변경 · 회귀 `/`·`/indeco-demo/`·`/indeco-demo/en/`·`/seoul-sikdang/`·`/mio-demo/`·`/for-owners/` 200 · IndexNow(12 URL) HTTP 200.
  - **테스트** `node --test test/kamf-*.test.js` 398건 중 397 PASS · 1 FAIL 은 기존 `kamf-consent.test.js` 전체 매장 수 기대값(658 vs 7,595,258 · 이번 변경 무관).
- **커밋**: `22be762`(kamf-aidodo) · `a3add73`(b2b-aidodo-api) → `origin/main` 푸시 · DEPLOY_STATUS 81차.
- **도도 광장**: TRACE-1354 (d4:배은영 · ops · done).
- **남은 것**: KAMF 앱 캐시(서비스워커)로 폰에 옛 번호가 남아 보이면 새로고침 · 네이버·구글 등 외부 채널 노출 번호는 이번 범위 밖 · 마범석 대표 공식 확인 문구는 기존대로 유지.

## 2026-12-26 (82차) — 🗺️ 지도 빈 타일(Esri `Map data not yet available`) 수정 — 지도 타일 Esri World_Street_Map → OpenStreetMap 표준 교체 · 폴백 OSM 프랑스 CDN · SW v212

사용자 제보(2026-12-26 17:38 KST 사진 · 17:33 `work/design-works-phone-20261226/kamf_search_390.png`): `kamf.aidodo.kr` 지도에 회색 **`Map data not yet available`** 빈 타일(용인 `region=41463` · 익산 `region=52140`).

- **원인** — `assets/app.js` `FAST_TILES` 가 Esri `World_Street_Map`(`server.arcgisonline.com/.../World_Street_Map/MapServer/tile/{z}/{y}/{x}`)인데, Esri 가 한국 고배율(줌 14+: 용인 `37.27,127.11` · 익산 `35.94,126.95`)에서 회색 `Map data not yet available` 타일(2521B)을 **HTTP 200** 으로 돌려준다 → `tileerror` 가 안 나서 기존 OSM 폴백(5초 워치독·연속 오류 2건)이 전혀 걸리지 않음. `assets/owner-area.js` 도 같은 Esri URL.
- **후보 실측(curl + PNG 확인)** — CARTO Voyager/`light_all`(`basemaps.cartocdn.com`)은 `API KEY REQUIRED` 2049B 타일 · Esri `World_Topo_Map` 도 빈 타일 2521B · **OSM 표준 `https://tile.openstreetmap.org/{z}/{x}/{y}.png`** 은 용인·익산 줌 12~17 · 나트랑 `12.24,109.19` 모두 도로·건물·지명 선명(12~34KB · 25장 병렬 0.20초, Fastly 엣지) · `https://a.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png` 25/25 정상.
- **수정 (`assets/app.js` · `assets/owner-area.js`)** — `FAST_TILES = https://tile.openstreetmap.org/{z}/{x}/{y}.png`(`maxNativeZoom: 19`) · 폴백 `OSM_TILES = https://a.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png` · attribution `© OpenStreetMap contributors` · `owner-area.js` 도 같은 OSM 표준으로 교체 + `tileerror` 2건 시 osmfr 폴백 신설.
- **캐시** — `sw.js` `VERSION = kamf-v212-20261226mapfix1` · `index.html` `app.js?v=20261226mapfix1` · `app.js` `owner-area.js?v=20261226mapfix1`.
- **커밋** — `c3f4e59` → `origin/main` → GitHub Pages 라이브 반영(`sw.js` v212 · `app.js` 에 `tile.openstreetmap.org` 1건·`arcgisonline` 0건 · `owner-area.js` 동일 · `index.html` 버스터 교체 확인).
- **라이브 검증(Playwright, `work/kamf-map-fix-20261226/qa_live.py`, service_workers=block, 17:47 KST)**
  - ① `https://kamf.aidodo.kr/?region=41463` 1440×900 — 타일 15/15 로드 · 호스트 전부 `tile.openstreetmap.org` · attribution `Leaflet | © OpenStreetMap contributors` · 콘솔 오류 0 · 실패 요청 0 · 가로 넘침 0 → **`/workspace/downloads/kamf-map-fixed-1440.png`** (용인 줌 12). 확대(+) 5번으로 줌 13→14→15→16→17 확인: 타일 15/15 · 받은 타일 PNG 15장 전부 비어있지 않음(Esri 빈 타일 md5 아님 · 밝기 표준편차 최소 70.1) → `/workspace/downloads/kamf-map-fixed-1440-zoom17.png` (기흥역·신중부대로·신갈자동차운전학원 지명 선명).
  - ② `https://kamf.aidodo.kr/?q=디자인웍스&region=52140` 390×844 — 타일 6/6 로드 · 호스트 `tile.openstreetmap.org` · 줌 17 · 빈 타일 0(표준편차 최소 70.1) · 콘솔 0 · 실패 0 · 넘침 0 → **`/workspace/downloads/kamf-map-fixed-390.png`** (익산 동서로21길·동서로9길 건물번호까지 선명, `Map data not yet available` 0건).
  - 마커·클러스터·검색 오버레이·`이 지도 안에서 찾기` 버튼·좌하단 줌 버튼 그대로 정상, 다크 필터 없음.
- **도도 광장**: TRACE-1405 (d4:배은영 · ops · done).
- **남은 것**: 사장님 화면 「주변 상권 지도」(`owner-area.js`)는 라이브 파일 반영만 확인(별도 실사용 화면 확인은 미실시) · OSM 표준 트래픽 제한 시 osmfr 폴백 자동 · OSM 라벨이 많아 기존보다 색이 진하면 약한 채도 필터 검토.

## 2026-12-28 — 🗺️ 캄프 「케이알시스」 검색 → 지도 광명 좌표 핀·이동 · 관련 상호(케이알시스템 등) 노출 — SW v234 krsysmap3

사용자 긴급 제보(2026-12-28 12:05 KST, #145608): "캄프(kamf.aidodo.kr)에서 검색창에 케이알시스(KR 관련) 치면 관련된 내용들이 쭉 나와야 하잖아. 그리고 지도가 그쪽에 관련돼서 보여 줘야 하는데 그 기능이 안 돼."

- **라이브 재현 (v233 · 서울특별시 중구 기본 · 390×844)**
  - 「케이알시스」: 결과 카드 **1곳뿐**(정본) · 핀 **0** · 지도는 iksan `flyRegion` 으로 서울 중구 경계(37.5584,126.99418 · zoom 12)로 되돌아감 — 정본 canonical 에 `lat`/`lng` 가 없어 `gpValidCoord` false → `gpFitSearchPoints` pts 0.
  - 「케이알」: 26곳 중 KG타워·Ansys Korea·KPR·케이씨로직스 등 무관(query_key) 섞임 · 케이알시스 핀 없음.
  - 「KR」: 49곳 중 대한상공회의소·Renine Clinic·을지로 적당 등 무관(region 일치) 26곳 — 이름 필터가 4자 미만(한글)·2자(영문)에는 안 걸렸다.
- **케이알시스 좌표 검증 (추측 아님 — 같은 건물 3원 일치)**
  - Google Maps 「(주)케이알시스」 `ChIJGW0-vHZhezURAfGK5xhWw-Y` · website krsys.net · 경기도 광명시 소하동 → **37.4448972, 126.8945278**
  - Kakao Map 「케이알시스」 place `12871145` · 1544-7668 · 경기 광명시 하안로 60 → 37.4449722, 126.8945986 (구글 좌표와 약 8m 차이)
  - 도로명주소 「경기도 광명시 하안로 60」 지오코딩 → 37.4447448, 126.8940262
- **수정** (`assets/kamf-page-registry.js` · `assets/app.js` · `assets/iksan.js` · `sw.js` · `index.html` · `krsys/index.html` · `design-works/index.html`)
  - ① 레지스트리 정본 krsys `canonical` 에 `lat: 37.4448972 · lng: 126.8945278 · google_place_id: ChIJGW0-vHZhezURAfGK5xhWw-Y` 추가 — 서버 official 레코드에 좌표가 없어도 `gpDedupe` 가 정본 좌표 유지.
  - ② `gpRelevanceFilter` 확장 — 한글 4자+ / 영문·숫자 2자+(KR·KRSYS) 이름 일치만(정확 일치 우선) · 한글 3자(케이알)는 이름 일치 3곳+일 때만 · 이름 일치가 없어도 레지스트리 별칭(KRSYS)만 맞으면 정본만.
  - ③ `gpShowInstant`(서버 응답 전 정본 카드)에서도 바로 핀·지도 이동.
  - ④ `gpFitSearchPoints` 가 `dfMap.stop()` + `KAMF_IKSAN.holdFly(2600)` 으로 지역 자동 비행(flyActive·flyRegion)을 멈추고 잠금 — 검색 결과 좌표 이동을 서울 중구 경계로 덮어쓰지 않게 (`iksan.js` 에 `holdFly` 신설·API 노출).
  - ⑤ 전국 기업 상호 보강 `gpMaybeSupplementCorporate` — 이름 일치 결과가 1곳뿐일 때(케이알시스) 지역·좌표 없이 `limit=30` 으로 한 번 더 질의(최대 6곳 · 5분 캐시 · 늘지 않으면 0.6초 간격 최대 3회 재시도 — 서버가 인스턴스에 따라 official 1곳만 줄 때 대비) → 케이알시스템(주)·케이알시스템·케이알시스템에어컨.
  - ⑥ `sw.js` 캐시 버전 `kamf-v234-20261228krsysmap3` · `app.js`/`iksan.js` `?v=20261228krsysmap1` · `kamf-page-registry.js` `?v=20261228reg2`(version 20261228reg2) · 검색 상단 중복 배너(`#dfKrsysHit`) 0 유지 · 비로그인 전용 페이지 직행 없음 유지.
- **커밋**: `e9568fa`(좌표·필터·비행 잠금) → `1afa27b`(보강 limit 30·KRSYS 별칭) → `9b67241`(보강 재시도) → `origin/main` → 라이브 `sw.js` v234 `krsysmap3` · `index.html` app.js `?v=20261228krsysmap3` 확인.
- **라이브 실측 (Playwright · 390×844 · 1440×900 · GPS 서울 · service_workers block)**
  - 「케이알시스」: **총 4곳 중 4곳** — 케이알시스(✓ 등록·인증) · 케이알시스템(주) · 케이알시스템 · 케이알시스템에어컨 · 지도 중심 **37.4449, 126.89453 · zoom 17** · 지도 안 핀 1개 라벨 `케이알시스` · `scrollX 0`(390=390 · 1440=1440) · 콘솔 에러 **0** · Enter 후에도 동일 · `?q=케이알시스` 직행도 동일.
  - 「케이알」: **10곳 전부 이름 일치**(케이알시스 + 비케이알팀홀튼·케이케이알·케이알앤씨 등) · 핀 10개(케이알시스 포함) · 중심 37.52112,126.95557 zoom 11 · 무관 항목 0.
  - 「KR」: **2곳**(케이알시스 + 위크리애트아이피WEKREATEIP) · 핀 2개 · 37.52062,126.95457 zoom 11 · 무관 region 항목 0.
  - 기존 안정화: `#dfKrsysHit` 0 · 비로그인 `/` 유지(직행 없음) · 우측 ☰ 손님 메뉴 7항목 열림 · 가로 밀림 0 · 콘솔 에러 0.
  - 캡처: `downloads/kamf-krsys-search-map-390.png`(지도 핀 + 결과 목록) · `downloads/kamf-krsys-search-map-1440.png`.
- **남은 것/주의**: 서버 `places-search` 의 응답 모드(official 1곳 ↔ corporate 4곳)가 인스턴스에 따라 달라 보강은 최대 3회 재시도(그래도 official 만 오면 정본 1곳만 보이고 지도 핀·이동은 정상) · 영문 「KRSYS」는 보강이 corporate 를 받으면 2곳(케이알시스·케이알시스템(주)), official 이면 정본 1곳.

## 2026-12-28 — 🔍 뮤즈 캄프 비회원 검수 4건 1:1 교차 검증·수정 — 이름 일치 없을 때 전국 이름 검색 폴백 · 디자인웍스 배지 · 서울식당 ☰ 서랍 — SW v235 muse4

뮤즈 비회원 실전 검수(#147725) 4건을 라이브 API·390px Playwright·코드로 1:1 교차 검증해 **사실 3건 수정 · 오인 1건**을 기록한다.

- **판정 (진본 실측)**
  - **① 병원 검색 — 사실.** 390×844 비회원(GPS 서울시청 → `area=서울특별시 중구`)에서 「미오의원」 → `총 198곳` 전부 `category_synonym`(강북센트럴치과·경희무교로한의원…), 「하늘피부과의원」 → `총 219곳`(플랜에스의원 명동·Renine Clinic…) — 정확 일치 0건.
    - **원인**: ① 프런트가 현재 구(중구)를 `area` 로 보내 `directory.search` 가 중구 파일만 읽음 → 강남구 「미오의원」은 범위 밖 ② 검색어의 ‘의원’·‘피부과’ 가 업종 동의어로 확장돼 중구의 모든 의원(198~219곳)이 매칭 ③ `gpRelevanceFilter` 는 이름 일치가 하나도 없으면 원본 그대로 통과시킴.
    - **DB 확인**: 디렉토리(상가업소 2,753,779·소상공인시장진흥공단 20260930)에 「미오의원」 = 서울 강남구 강남대로 372(정확 일치 1건) 있음 · 「하늘피부과의원」 정확 일치 **없음**(중구 「한을남하늘피부과의원」·거제 「강남하늘피부과」만) · `kr_companies` 정적 스냅샷에 「미오의원(강남구, 02-558-5550)」·「한을남 하늘피부과의원」·「강남하늘피부과의원」 있음 · `kamf_stores` 에 시연 레코드 `mio-clinic`(「[테스트/시연] 미오의원」) · `haneul-derm-demo`(「하늘피부과의원」·가상 주소) 있음. 실제 부산 서면 「하늘피부과의원」은 상가업소·kr_companies 어느 쪽에도 없음(공공 의료기관 원천 건강보험심사평가원 의원·병원 데이터 미수집).
    - **수정 (`assets/app.js`)**: 이름 일치가 하나도 없을 때(`gpRelevanceFilter` → `noNameHit`) 업종 동의어 결과를 그리지 않고, **지역·좌표 없이(`verified_only` — KAMF 등록 매장 + 기업 DB) 한 번 더 찾아 이름 일치만 표시**하는 전국 이름 폴백(`gpNameFallbackRun` · `gpRenderNationwide` · `gpNameFallbackEmpty`). AI 요약·건수 문구에 「현재 지역(서울특별시 중구)에는 이름 일치가 없어 전국에서 3곳」 명시(5개국어). Enter 로딩 중 후보 드롭다운(dfSgRun)으로 빠지지 않게 `dfEnterAction` 정리. 백엔드(`b2b-aidodo-api`) 무변경 — Lightsail 4GB 이전 작업과 충돌 없음.
  - **② 케이알시스 검색 카드 「✓ 등록·인증」 — 오인(현재 라이브 정상).** 390px 비회원 라이브에서 검색 카드에 `✓ 등록·인증` + 「🏢 기업 페이지 보기 →」 정상 표시(타자 직후·Enter 후 모두). 이 배지는 오늘 10:26 커밋 `27a0a75`(SW v233)에서 반영됐다 — 뮤즈 브라우저의 구버전 캐시(v232)·캡처 시점 차이로 판단.
  - **③ 디자인웍스 전용 페이지(`/design-works/`) 인증 배지 — 사실.** `.badges` 에 「✓ 등록·인증」·국세청 배지 없음 → 카드의 `✓ 등록·인증` 과 같은 배지 + **국세청 사업자등록정보 상태조회(LIVE)** 배지 추가(`POST /v1/kamf/biz/status` 4030953922 → 계속사업자 · 부가가치세 일반과세자 실측).
  - **④ 서울식당 전용 페이지(`/seoul-sikdang/`) ☰ 서랍 — 사실.** 헤더에 링크 2개만 있고 서랍 자체가 없었음 → 다른 업종 페이지와 같은 우측 ☰ 서랍(`skMenuBtn`/`skDrawer`, 페이지 안 목차 7개 · KAMF 홈 · 사장님 안내) 추가. `kamf-page-registry.js` 에 `owner_menu.smb`(음식·카페: 메뉴판·가격 세팅 · 손님 예약·테이블 보기 · 영업시간·휴무 관리 · 리뷰·쿠폰 관리 · 24시간 AI 응대 · 공개 페이지 보기) 신설 — 로그인 사장님에게만 노출, 다른 업종 메뉴 0.
- **커밋**: `5c69423` (assets/app.js · assets/kamf-page-registry.js · design-works/index.html · index.html · krsys/index.html · seoul-sikdang/index.html · sw.js) → `origin/main` → 라이브 `sw.js` `kamf-v235-20261228muse4` · 레지스트리 `20261228reg3` · app.js `?v=20261228muse4`. 도도 광장 `TRACE-1602`.
- **라이브 검증 (Playwright 390×844 · 비회원 · GPS 서울시청 · `qa_live_after.py` 25/25 PASS)**
  - 「미오의원」 → `미오의원`(정확 1위) · `[테스트/시연] 미오의원` · `네오미오의원` 3곳(무관 0) · AI 요약 「현재 지역(서울특별시 중구)에는 … 이름 일치 … 전국에서 3곳」 · 건수 「전국 이름 일치 3곳」 · 캡처 `downloads/kamf-muse4-mio-390.png`
  - 「하늘피부과의원」 → `하늘피부과의원`(1위) · `강남하늘피부과의원` · `한을남 하늘피부과의원` 3곳 · 캡처 `downloads/kamf-muse4-haneul-390.png`
  - 「케이알시스」 → 카드 `✓ 등록·인증` · Enter 후에도 동일 · 캡처 `downloads/kamf-muse4-krsys-card-390.png`
  - `/design-works/` → `['✓ 등록·인증', '국세청 계속사업자 · 부가가치세 일반과세자', '전북 익산시', '건축·인테리어 디자인', '확인일 2026-12-26']` · NTS `data-nts=live` · 넘침 0 · 콘솔 0 · 캡처 `downloads/kamf-muse4-designworks-badge-390.png`
  - `/seoul-sikdang/` → ☰ 열림(7항목)·닫힘 · 비회원 사장님 메뉴 0 · 넘침 0 · 콘솔 0 · 사장님 로그인 모의 시 `🍽️ 사장님 메뉴 · 음식·카페` 6항목만 · 캡처 `downloads/kamf-muse4-seoulsikdang-drawer-390.png` · `downloads/kamf-muse4-seoulsikdang-owner-drawer-390.png`
- **남은 것/한계**: ① 실제 부산 서면 「하늘피부과의원」은 상가업소·kr_companies 에 없어(검색 결과의 「하늘피부과의원」은 kamf_stores 시연 레코드) — **건강보험심사평가원 의원·병원 현황** 등 공공 의료기관 원천 수집이 다음 단계 ② 시도(예: 서울특별시) 단위 검색은 `maxScanUnits 6`개 구만 스캔해 전국 이름 색인은 아직 없음 ③ 「미오의원」 전국 결과에 시연 레코드 `[테스트/시연] 미오의원` 이 2번째로 함께 표시됨(DB 원본 그대로 · 숨김 처리 미실시).

## 2026-12-28 — 🏥 HIRA 검색 별칭 「하늘피부과의원」 → 하늘성형외과의원 (부산 서면 · 피부과 전문의 1명) — SW v236 hira1

건강보험심사평가원(HIRA) 2026.9 전국 병·의원 현황에서 부산 서면 「하늘성형외과의원」(서면로 62-1, 3~10층 · 051-806-0090 · 진료과목 성형외과·이비인후과·피부과 전문의 1명)에 **검색 별칭 「하늘피부과의원」**을 연결했다. 허위 상호 교체 금지 — 카드 이름은 심평원 등재명 **하늘성형외과의원** 유지, 별칭은 검색 매칭에만 쓴다.

- **원천**: HIRA 2026.9 (`work/kr-hira-db/kr_hira_2026Q3.db` · ykiho `JDQ4…ZDgz`) · 공개 대조: `skin.skydoctor.co.kr` 「하늘피부과의원」 페이지 주소·전화가 HIRA 하늘성형외과의원과 동일(12-28 원천 확인 문서 `work/docs/kr-hira-hospital-source-20261228.md`). 「하늘피부과의원」이라는 이름의 요양기관은 HIRA 전국에 없다(강남하늘·한을남 하늘피부과의원만).
- **새 경량 레지스트리**: `assets/kamf-hira-aliases.js` (`window.KAMF_HIRA_ALIASES`, version `2026-12-28.1`) — 정본 `work/kr-hira-db/enrichment/hira_search_aliases_2026Q3.json` + `scripts/build_aliases.py` 로 HIRA DB 에서 생성. 진료과목·전문의 수(성형외과 7 · 피부과 1)·주소·전화·좌표(35.1563164, 129.058046)는 HIRA 원천 값 그대로.
- **`assets/app.js`** — `hiraAlias*( )`: ① 검색어가 별칭이면 `gpInstantFor` 가 별칭 카드(공식 등재명 + 「🔎 … 검색 별칭 → 심평원 등재명 … · 피부과 전문의 1명」 안내 줄)를 맨 위에 띄우고, `gpRelevanceFilter` 가 공식 등재명 레코드의 지도·평점(★4.8 519)·전화를 같은 카드로 합친다 ② `gpNameFallbackRun`(전국 이름 일치 폴백)에 별칭 카드를 합친다 ③ `hiraEnrichOfficial` — 「하늘성형외과의원」으로 찾은 결과에도 주소·전화·좌표·진료과목·별칭 안내를 채운다(빈 값·지역명만 있는 값만) ④ `hiraFilterDemoForAlias` — 별칭으로 실제 기관이 확인된 검색어에 한해 같은 이름의 시연 레코드(`[테스트/시연]` · 가상 주소, `haneul-derm-demo`)를 결과에서 뺀다(DB 무수정, 화면 필터만). `gpCard` 에 `.ik-alias-note` 줄 추가(`assets/place.css`).
- **캐시**: `sw.js` `VERSION = kamf-v236-20261228hira1` (+SHELL `/assets/kamf-hira-aliases.js`) · `index.html` `kamf-hira-aliases.js?v=20261228hira1` · `app.js`/`place.css`/`styles.css` `?v=20261228hira1`.
- **라이브 검증 (Playwright 390×844 · 비회원 · GPS 서울시청)**: 「하늘피부과의원」 → **하늘성형외과의원**(1위, 별칭 안내 · 진료과목 · 「부산광역시 부산진구 서면로 62-1, 3~10층 (부전동)」) · 「강남하늘피부과의원」 · 「한을남 하늘피부과의원」 (시연 레코드 0) · 상세 시트 전화 `tel:0518060090` · 소개 「건강보험심사평가원(HIRA) 2026.9 등재 의원 … 진료과목: 성형외과(전문의 7) · 이비인후과 · 피부과(전문의 1) …」 · 캡처 `downloads/kamf-hira-haneul-alias-390.png` · `downloads/kamf-hira-haneul-detail-390.png`. 「하늘성형외과의원」 → 보강된 주소·별칭 안내. 회귀: 「미오의원」·「케이알시스」 정상 · 넘침 0 · 콘솔 오류 0 · 부산 GPS 동일.
- **같은 RUN 로컬 산출(라이브 미배포)**: HIRA 상세 보강 병합 — `work/kr-hira-db/enrichment/kr_hira_enrichment_2026Q3.{jsonl.gz,db}` · `kr_companies_hira_match_map.tsv.gz` · `work/docs/kr-hira-enrichment-alias-20261228.md` (매칭 88,203건 1:1 · 도로 75,530 · 전화 11,576 · 시도/시군구 유일 1,097 · 미연결 17,546은 동명 다수로 kr_companies 1행에 접힌 기관 — 오병합 방지). `kr_companies` 5.31M 스냅샷 라이브 배포는 의장 승인 전이라 **무변경**.

## 2026-12-28 — 📊 케이알시스 /krsys/ 「영업 5축」 — CS 접수 → 영업 5축 견적 초안 → 승인 후 발송 (SW v237 sales5 · registry reg4)

의장 지시(handoff `🔗-케이알시스-영업-5축-캄프-claude-mcp-연결`): 기존 케이알시스 영업 5축을 캄프 `/krsys/` 와 Claude 용 `/mcp/kamf` 에 연결하고 라이브 실측.

- **흐름(고정)**: `[CS 접수 (CS-YYYYMMDD-NNNN) → 영업 5축 견적 생성 → 승인 후 발송]`
  - 캄프 `/krsys/` 견적 폼·영업 5축 모달 → `POST /v1/kamf/quote-requests`(krsys-official) → KMQ 접수 + `krsysIntake` → cs_suite `cs_tickets`(CS-…) → Supabase `sales_opportunities`(OPP-…) → sales-suite 오케스트레이션(ORCH-…) → 견적 초안(DRAFT) → Gate E(개발팀 협의) → PPR 2단계 승인 대기 → 승인 후 담당자 발송
  - Claude `/mcp/kamf` 4번째 도구 `kamf_krsys_sales_inquire` (설명문에 `케이알시스(krsys) · 무인수납기 · 키오스크 · 지자체 ARS · 전자문서(EDC) · 영업 5축 견적 요청`) → 같은 `createKrsysSalesIntake` 사용
  - 백엔드 `b2b-aidodo-api` 커밋 `74286ac`·`c4abfc0` → 서울 Lightsail `.deploy-commit c4abfc0` · healthz 200 · `/mcp/public` 9도구 SHA-256 무변경
- **`krsys/index.html`** — ☰ 목차 `영업 5축 견적 요청` · **`#sales5` 섹션**(3단계 흐름 카드 + 「📊 영업 5축 견적 요청 열기」) · **모달 `#s5Modal`**(요청 분야·기관·담당자·연락처·내용 → CS 접수번호·영업기회·4단계 상태 결과 카드) · 기존 `#quote` 폼 결과에 CS 접수번호(대표)·KAMF 번호·영업기회·4단계 상태 병기 · 리드/약관/FAQ(JSON-LD 포함) 흐름 문구 정정 · **사장님(로그인) 전용 `#s5Owner`** — `/v1/platform/sales/pipeline?tenant=krsys` + `/opportunities?tenant=krsys` 로 진행 중 영업기회·접수 단계·견적 초안·승인 견적 + 최근 영업기회 표시(관리자 SSO 세션만, 금액·원가 비표시)
- **`assets/kamf-page-registry.js`** — `version 20261228reg4` · `owner_menu.general_corp` 에 `📊 영업 5축 파이프라인 (CS→견적→승인)` → `#sales5` (로그인 사장님 ☰ 에서만)
- **캐시**: `sw.js` `VERSION = kamf-v237-20261228sales5` · 레지스트리 쿼리 4개 페이지 `?v=20261228reg4`
- **라이브 실측**
  - `/mcp/kamf` tools/list **4도구**(`kamf_krsys_sales_inquire` 추가) · `/mcp/public` 9도구 해시 동일
  - 테스트 1건 `"용인시청 세무과 무인수납기 4대 견적 요청"` → **CS-20261228-0001**(is_test=1·SALES_SIM·kiosk) → **OPP-2026-018**([테스트] 접두 · 지자체 ARS 및 기타 · 접수) → **ORCH-20261228-0001**(org 용인시청 · 세무과 · 4대 · HOLD/Gate E) → **Q-20261228-0001 DRAFT**(원가표 정본: 세목 11,875,000 + DB암호화 8,100,000 + H/W 7,000,000×4 = 47,975,000 + VAT 4,797,500 = 52,772,500 · 하한 미달 표시) · 메일 발송 0 · 응답에 금액·원가 없음
  - `/v1/platform/sales/pipeline?tenant=krsys`: total 14→15 · business 12→12 · test 2→3 (테스트 분리 확인)
  - Playwright 390×844 라이브 19/19 PASS — 가로 밀림 0px · 콘솔 0 · 모달·사장님 ☰(영업 5축 파이프라인 항목)·현황 렌더
  - 캡처 `downloads/kamf-krsys-sales5-guest-390.png` · `kamf-krsys-sales5-menu-390.png` · `kamf-krsys-sales5-modal-390.png`
- **커밋**: `5a41f79`·`f2cbaa3` → origin/main → Pages 반영(sw v237 sales5 · registry reg4 확인) · 정본 `work/docs/kamf-krsys-sales5-mcp-20261228.md`
- **남은 것**: Gate E(개발팀 협의) HOLD → 개발팀 응답 후 PPR 2단계 승인 대기 생성(자동 상신 안 함) · 웹 폼 라이브 POST는 사장님 알림 메일 발송 경계로 단위 테스트만 · 사장님 현황은 관리자 SSO 세션 필요.

## 2026-12-29 — 🔧 캄프 진단 TOP 5 ①~③ — 깨진 CTA `/consent/` 통일 · 홈 첫 화면 한 줄+큰 버튼 · 매장·동의 화면 개발자 코드·옛 문구 정리 (SW v261 audit123)

`work/docs/kamf-full-audit-pmm-makemi-20261229.md` 실행 TOP 5 중 ①~③만 반영(④ 큰글씨 전면 적용·⑤ 유료 상품/비콘은 미착수).

- **① 깨진 CTA·메뉴 링크**: 가이드 8편 헤더·본문의 `https://kamf.aidodo.kr/#apply` → `https://kamf.aidodo.kr/consent/` (도입 신청 (#apply) 링크카드 → 「내 가게 무료로 시작」) · `404.html` `/#apply` → `/consent/` · `index.html` JSON-LD 도입 신청 URL 정정 · 홈 모바일 ☰ 서랍 사장님 섹션에 「사장님 무료로 시작」(→ `/consent/`, 0원 · 카드 없음 · 1분) 1개 추가.
- **② 홈 첫 화면 정체성 + 큰 버튼**: `renderDirFront()` 지도 위에 `.df-hero` 추가 — 한 줄 「AI가 찾아 예약·견적까지 받는 내 가게 지도」 + 큰 버튼(56px) 「내 가게 무료로 시작 →」(→ `/consent/`) · 「0원 · 카드 없음 · 1분」. 5개국어, 데스크톱 1줄·모바일 세로 배치, 상세 시트(`.df-detail-on`)에서는 숨김. 기존 지도·검색·칩·버튼·결과 목록은 100% 보존. `assets/place.css` `.df-hero*` 추가.
- **③ 매장·동의 화면 정리**
  - `dodo-gimbap/`: 리드문 `KMB·KMP` → 평문("예약은 아래 예약 요청에서 30초면 됩니다") · 배지 「예약·사전 주문」 → 「예약 접수」 · 접수번호 `KMB-YYYYMMDD-XXXX`/`POST …/bookings · store_key`/`KMP-…` 문구 제거(평문 접수번호 안내) · 사전 주문은 "아직 준비 중" 정직 표기 유지 · 연락처 placeholder `demo@aidodo.kr` → `010-1234-5678 또는 name@example.com` · 예약 성공 화면의 raw 상태코드/오류코드/(JSON) 표기 제거.
  - `indeco-design/`·`design-works/`(같은 가게 정본): `POST …/quote-requests · store_key · KMQ-YYYYMMDD-XXXX` 문구 3곳+JSON-LD 평문 교체.
  - `krsys/`: 공개 화면 「영업 5축」 → 「도입·견적 절차」 · `CS-YYYYMMDD-NNNN`/`OPP-…`/`PPR 승인`/`KMQ-…` 제거 → 접수번호·담당자 확인 후 안내 · 결과 단계 라벨 프런트 매핑(접수→담당자 확인→견적서 준비→담당자 확인 후 안내) · 사장님 전용 패널 문구(`sales_cost_items 정본`·`테스트`·`영업기회`) 정리.
  - `consent/`: 5개국어 `rfNote` "2026-12-22 기준 0곳" → "2026-12-29 현재 20곳"(stats 실측 consented_stores 20) · 매장 정보 없이 열면 "귀하의 매장 —/등록됨" 대신 "내 가게를 무료로 시작하세요" + 안내 + 「캄프 지도에서 내 가게 찾기 →」 링크, 등록 상태 「로그인 후 매장 연결」.
  - `for-owners/`: 0곳 → 20곳(3개 언어+JSON-LD), "오픈 테스트" → "시범 운영".
  - `guide/owner-register/`: "손님 화면 공개 1월 18일 이후" ↔ "로그인 즉시 공개" 충돌 정리 — 로그인 즉시 내 매장·손님 화면 공개, 사업자등록증·개업일·국세청 확인 같은 정식 확인 절차는 2027-01-18 정식 오픈 이후(불변 원칙 4번).
- **캐시**: `sw.js` `VERSION = kamf-v261-20261229audit123` · `index.html` `place.css?v=20261229audit123` · `app.js?v=20261229audit123`.
- **검증**: `python3 scripts/check_mobile_390.py` 라이브 12/12 OK(overflow 0 · 헤더 잘림 0 · 1.3배 zoom overflow 0) · 캡처 `downloads/kamf-audit-fixed-home-390.png` · `downloads/kamf-audit-fixed-dodo-390.png` · `bitcard1`/`RSI`/`테스트` 공개 문구 0건.

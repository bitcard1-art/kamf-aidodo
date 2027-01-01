/* ============================================================
   kamf.aidodo.kr — 소상공인 전수 데이터 레이어 (지역 전환)
   - data/regions/manifest.json + data/regions/{시·군·구 코드}.json (256개)
   - 공공데이터포털 상가(상권)정보 20260930 · 지역 선택 시 해당 파일만 지연 로드
   - 옛 지역 버튼(익산·기흥)은 없앴다 — 전국 시·도→시·군·구 선택기 + 지역 검색 하나
   - 검색어에 시·도/시·군·구 이름이 있으면 그 지역으로 자동 전환하고,
     지역명 토큰을 뺀 나머지 의도(맛집·카페·약국…)로 그 지역 매장만 찾는다.
   - Leaflet.markercluster 기반 클러스터 · 검색 · 영역 스캔 · 상세 모달
   - 실증 1호 매장(서울식당)과 섞지 않고 "공공데이터 등록"으로 구분
   - 언어 순서: 0 KO, 1 EN, 2 VI, 3 JA, 4 ZH(繁)
   ============================================================ */
(function () {
  'use strict';

  var ORDER = ['ko', 'en', 'vi', 'ja', 'zh'];
  function curLang() {
    var l = document.documentElement.lang || 'ko';
    if (l === 'zh-Hant' || l === 'zh-hant') return 'zh';
    var i = ORDER.indexOf(l.split('-')[0]);
    return i >= 0 ? l.split('-')[0] : 'ko';
  }
  function TT(a) {
    var i = ORDER.indexOf(curLang());
    return (i >= 0 && a[i] != null) ? a[i] : a[0];
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function nfmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function x_name(v) { return String(v == null ? '' : v).replace(/\s+/g, ''); }

  /* ---------------- 지역 정의 ---------------- */
  /* 기본 지역은 서울 중구(11140, 서울시청 일대) — GPS·IP 위치 둘 다 쓸 수 없을 때의 마지막 안전한 시작점이다.
     첫 화면은 index.html 의 KAMF_GEO 가 페이지 열림 즉시 GPS(첫 방문자는 권한 팝업)와 IP 위치(api.aidodo.kr/v1/kamf/geoip → ipwho.is)를
     병렬로 잡아 지금 계신 곳에서 가장 가까운 시·군·구·해외 도시를 골라 지도·매장 목록을 그 지역으로 맞춘다(app.js dfAutoLocation → dfApplyMyLocation).
     GPS·IP 모두 실패·거부·타임아웃이면 비로소 이 기본 지역(서울시청 37.5665, 126.9780)이 센터가 된다.
     레거시 파일(data/iksan-merchants.json, data/giheung-merchants.json)은 더 읽지 않고,
     전국 시·군·구 256개와 같은 data/regions/{code}.json 을 그대로 쓴다. */
  var DEFAULT_CODE = '11140';
  var ALIAS = { giheung: '41463' };  /* 옛 링크(?region=giheung) 호환 — 익산 별칭은 지웠다(기본 지역으로 쓰이지 않게) */
  var REGIONS = {};
  var REGION_KEYS = [];  /* 옛 지역 버튼 제거 — 전국 선택기 하나로 통일 */

  /* ---------------- 해외 거점(전 세계 95개 도시 430,424곳) ----------------
     한국 256개 시·군·구와 똑같은 v2 포맷(data/<도시>-merchants.json)을 쓴다.
     manifest(한국 256개)는 그대로 두고 이 파일들만 따로 등록한다 — 전국 통계와
     시·군·구 인식이 256이라는 기준을 흔들지 않기 위해서다.
     도시·국가(시·도)·구(區) 이름과 검색 별칭은 tools/build_intl_all.py 가 만든
     assets/intl-regions.js(window.KAMF_INTL)에서 그대로 읽는다 — 도시를 늘릴 때
     이 파일만 다시 만들면 된다. 데이터 출처는 OpenStreetMap(ODbL)·대만 관광서이고,
     있는 값(전화·홈페이지·영업시간)만 보여 준다. */
  var INTL = (typeof window !== 'undefined' && window.KAMF_INTL) || null;
  var EXT = {};
  var EXT_GROUPS = [];
  var EXT_CODES = [];
  if (INTL && INTL.cities) {
    EXT_GROUPS = INTL.groups || [];
    EXT_CODES = EXT_GROUPS.length
      ? EXT_GROUPS.reduce(function (a, g) { return a.concat(g.codes || []); }, [])
      : Object.keys(INTL.cities);
    EXT_CODES.forEach(function (k) { if (INTL.cities[k]) EXT[k] = INTL.cities[k]; });
  }
  /* intl-regions.js 를 못 읽어도 나트랑(?region=NT)은 그대로 열린다. */
  if (!EXT.NT) {
    EXT.NT = {
      code: 'NT', group: 'EXTVN',
      file: 'data/nhatrang-merchants.json', count: 978,
      name: ['나트랑', 'Nha Trang', 'Nha Trang', 'ニャチャン', '芽莊'],
      short: ['나트랑', 'Nha Trang', 'Nha Trang', 'ニャチャン', '芽莊'],
      sign: ['나트랑 (Nha Trang)', 'Nha Trang', 'Nha Trang', 'ニャチャン (Nha Trang)', '芽莊 (Nha Trang)'],
      sido: ['베트남', 'Vietnam', 'Việt Nam', 'ベトナム', '越南'],
      aliases: ['나트랑', '냐짱', 'nhatrang', 'nha trang', 'ニャチャン', '芽莊'],
      sidoAliases: ['베트남', 'vietnam', 'việt nam', 'ベトナム', '越南'],
      center: [12.2388, 109.1967], wards: []
    };
    EXT_CODES.push('NT');
    EXT_GROUPS.push({ key: 'EXTVN', label: ['베트남', 'Vietnam', 'Việt Nam', 'ベトナム', '越南'], codes: ['NT'] });
  }
  var EXT_SIDO = (EXT_GROUPS[0] && EXT_GROUPS[0].label) || [''];
  EXT_CODES.forEach(function (k) {
    var e = EXT[k];
    REGIONS[k] = { key: k, file: e.file, count: e.count, dyn: true, ext: true,
      name: e.name, short: e.short, sign: e.sign, sido: e.sido, center: e.center, group: e.group };
  });

  /* 전국 시·군·구(256개) — data/regions/manifest.json 을 읽어 REGIONS 에 등록한다.
     각 시·군·구는 manifest 의 code 를 키로 data/regions/{code}.json 을 지연 로드한다. */
  var NAT = { manifest: null, loading: null, sido: '', byLabel: {}, err: '' };
  /* 읍·면·동 색인(경량, data/dong-index.json) — 처음 필요할 때 한 번만 읽는다. */
  var DONG = { idx: null, loading: null, err: '', errAt: 0 };

  /* KAMF에 실제로 연동된 매장(실증 1호). 공공데이터 행과 이름·도로명주소로 대조해 표시한다.
     지역 코드별로만 인정한다 — 다른 지역에서는 이 카드가 검색·목록·AI 요약에 나오지 않는다. */
  /* 사장님 연동(공개) 매장 — 테스트 매장 데이터는 모두 걷어냈다. 실제 연동 매장이 생기면
     그 지역 코드에 한 줄씩 추가하면 목록·지도·검색에 "AI 연동"으로 표시된다. */
  var LINKED = {};

  var CAT_COLOR = {
    '음식': '#D9502A', '소매': '#2E6BE0', '수리·개인': '#7C4FD0', '과학·기술': '#0E8A6B',
    '예술·스포츠': '#C43C74', '교육': '#A9761A', '시설관리·임대': '#5A6B66',
    '부동산': '#2C8FA8', '숙박': '#7B5A2E', '보건의료': '#B2352A'
  };

  /* 업종 조건 한 벌 — 검색어(SYN)·칩(CAT_CHIP)·업종 선택기가 **같은 함수**를 써야
     요약·목록·지도 핀·업종 표시가 100% 같아진다. (예전에는 카페 조건이 세 곳에서 미세하게 달랐다) */
  function CAFE_TEST(it) {
    /* 2026-12-27 (뮤즈 P0-3) — 소분류가 '독서실/스터디 카페' 인 독서실이 '카페' 글자 때문에 카페 목록에 섞였다.
       독서실·스터디카페는 음식점이 아니므로 카페 조건에서 먼저 뺀다. */
    if (/독서실|스터디\s*카페/.test(String(it.catS || ''))) return false;
    if (it.catM === '비알코올' || it.catM === '카페') return true;
    if (/카페|커피|제과|제과제빵|베이커리|디저트|아이스크림|버블티|찻집|주스/.test(String(it.catS || ''))) return true;
    /* 해외 데이터는 중분류가 '기타음식'이거나 비어 있어 상호·소분류로 카페를 알아본다(국내 결과 불변). */
    if (!isExt(state.active) || it.catL !== '음식') return false;
    return /카페|커피|제과|베이커리|디저트|cafe|cà\s*phê|ca\s*phe|coffee|espresso|roastery|bakery|tea\s*house|찻집|아이스크림|ice\s*cream|gelato|버블티|bubble\s*tea|주스|juice|도넛|donut|디저트|egg\s*coffee|tráng\s*miệng|trang\s*mieng|sweets?|スイーツ|タピオカ|珍珠奶茶|甜點|甜点|蛋咖啡|boba/i.test(textOf(it));
  }
  function FOOD_TEST(it) { return it.catL === '음식'; }
  /* 호텔 칩 — 공공데이터(국내)·OpenStreetMap(해외) 모두 대분류 '숙박'이 호텔·리조트·모텔·게스트하우스·호스텔·펜션 등 실제 숙박업이다.
     단, 공공데이터 대분류 '숙박'에 섞여 있는 기숙사·고시원은 여행 숙박이 아니라 호텔 칩에서 뺀다. */
  function STAY_TEST(it) {
    if (it.catL !== '숙박') return false;
    if (/기숙사|고시원/.test(String(it.catS || ''))) return false;
    return true;
  }
  /* 병원 칩 (2026-12-22 의장 지시) — 국내 공공데이터는 대분류 '보건의료'(병원·의원/한의원·치과의원 등),
     해외(OSM) 데이터는 대분류 '보건의료'의 병원·의원·치과·기타 의료가 들어온다. 약국·동물병원은 뺀다. */
  function HOSPITAL_TEST(it) {
    var l = String(it.catL || ''), m = String(it.catM || ''), s = String(it.catS || '');
    var cm = m + ' ' + s;
    if (/동물|vet\b|thú y/.test(cm)) return false;
    if (l === '보건의료') {
      /* 해외 도시별 데이터 중에는 중분류가 '약국'·'기타 의료'로 오는 곳이 있다 — 약국은 뺀다. */
      if (/약국|pharmacy|nhà thuốc|tiệm thuốc/i.test(cm)) return false;
      return true;
    }
    if (/약국|pharmacy|nhà thuốc|tiệm thuốc/i.test(cm)) return false;
    return /병원|의원|치과|한의원|clinic|hospital|dental|dentist/i.test(cm);
  }
  /* 주유소 칩 (2026-12-22 의장 지시) — 국내 공공데이터 소매/연료 소매/주유소·가스 충전소.
     해외(OSM) 데이터에는 드물게만 들어 있어(상호·소분류에 fuel·petrol 등) 그 경우도 잡는다.
     해외 도시 대부분은 라이브 통합 검색(places-search '주유소')이 결과를 채운다. */
  function GAS_TEST(it) {
    var m = String(it.catM || ''), s = String(it.catS || ''), n = String(it.name || '');
    var ms = m + ' ' + s;
    if (/연료 소매|주유소|가스 충전소|충전소/.test(ms)) return true;
    if (/주유/.test(n)) return true;
    return /fuel|petrol|gas station|gasstation|trạm xăng|xăng dầu|petrolimex|pvoil/i.test(ms + ' ' + n);
  }
  /* 한식 — 국내 공공데이터는 중분류 '한식'이 있지만, 해외(OpenStreetMap) 데이터에는
     '한식' 중분류가 아예 없는 도시가 있다(나트랑·푸꾸옥 등). 그런 도시에서는 상호·소분류에
     남은 한국어 표기(korean·seoul·김치·삼겹…)나 한글 상호로 한식당을 잡는다.
     국내 지역은 catM '한식'이 그대로 있어 이 확장이 걸리지 않는다(기존 결과 불변). */
  var KOREAN_WORD = /한식|한국|korean|korea|hàn\s*quốc|han quoc|韓国|韓式|kimchi|김치|bibimbap|비빔밥|bulgogi|불고기|삼겹|갈비|gogi|seoul|서울|busan|부산|gangnam|강남|떡볶이|국밥|냉면|분식/;
  function HANGUK_TEST(it) {
    if (it.catM === '한식') return true;
    if (!isExt(state.active) || it.catL !== '음식') return false;
    /* 카페·디저트집은 한식으로 보지 않는다(한글 상호 카페가 "한식"으로 새지 않게) */
    if (it.catM === '비알코올' || it.catM === '카페' || it.catS === '카페') return false;
    return KOREAN_WORD.test(textOf(it)) || /[가-힣]/.test(String(it.name || ''));
  }
  /* 한식 매장이 한 곳도 없는 해외 도시에서 대신 보여 줄 가까운 업종 — 고기구이(BBQ)·아시아 음식.
     인도 요리처럼 결이 다른 아시아 음식과 카페는 뺀다. */
  function KOREAN_NEAR_TEST(it) {
    if (it.catL !== '음식' || it.catM === '비알코올') return false;
    if (it.catM === '아시아 음식') return it.catS !== '인도 요리';
    return /바비큐|바베큐|bbq|구이|숯불|grill/i.test(textOf(it));
  }
  /* 한식 매장이 거의 없는 해외 도시에서 함께 보여 줄 후보 — 한식 등록 매장과 가까운 업종을 한 조건으로 묶는다. */
  function KOREAN_WIDE_TEST(it) { return HANGUK_TEST(it) || KOREAN_NEAR_TEST(it); }
  /* 중국·일본·서양 음식 — 해외 데이터는 중분류가 '일반 음식점'으로만 적힌 경우가 많아
     상호·소분류의 요리 이름으로도 잡는다(국내 지역은 중분류가 세분화돼 있어 그대로). */
  function cuisineTest(cm, re) {
    var cms = typeof cm === 'string' ? [cm] : cm;
    return function (it) {
      if (cms.indexOf(it.catM) >= 0) return true;
      /* 소분류(catS)에 그 요리가 적힌 매장도 같은 업종으로 본다 — 해외 데이터는 중분류가
         '일반 음식점'·'기타음식'으로만 적혀 있고 요리는 소분류·상호에 있다.
         국내 데이터는 중분류가 세분화돼 있어 이 확장을 쓰지 않는다(기존 결과 불변). */
      if (!isExt(state.active) || it.catL !== '음식') return false;
      return re.test(textOf(it));
    };
  }
  /* 상호·소분류·중분류 어디에든 그 요리 이름이 있으면 그 업종 — 해외 데이터 전용(국내 결과 불변). */
  function nameTest(re, catSRe) {
    return function (it) {
      if (it.catL !== '음식') return false;
      if (!isExt(state.active)) return !!(catSRe && catSRe.test(String(it.catS || '') + ' ' + String(it.catM || '')));
      return re.test(textOf(it));
    };
  }

  /* 구체 음식 검색어 — "삼겹살"을 찾았는데 치킨·중식·분식이 전부 나오지 않도록,
     상호·소분류·중분류에 그 음식(고기·구이·갈비…)이 실제로 있는 매장만 먼저 고른다. */
  function textOf(it) { return String(it.name || '') + ' ' + String(it.catS || '') + ' ' + String(it.catM || ''); }
  function MEAT_TEST(it) {
    if (it.catL !== '음식') return false;
    var nm = String(it.name || ''), cs = String(it.catS || '');
    /* 상호에 고기·삼겹·갈비 같은 말이 있으면 그대로 인정 */
    if (/삼겹|고기|갈비|족발|보쌈|숯불|육회|정육|바베큐|bbq|곱창/i.test(nm)) return true;
    /* 해산물구이·치킨처럼 ‘구이’만 같은 다른 음식은 빼고, 고기 구이/찜 업종만 */
    if (/해산물|횟집|회\/초밥|치킨/.test(cs)) return false;
    return /돼지고기|소고기|닭\/오리고기|족발|보쌈|곱창|구이\/찜/.test(cs);
  }
  /* "구이"는 해산물구이도 포함할 수 있게 넓게 — 삼겹살·고기와 구분한다. */
  function GRILL_TEST(it) {
    return it.catL === '음식' && (/구이\/찜/.test(String(it.catS || '')) || /구이|숯불/.test(textOf(it)));
  }
  /* 구체 음식어 하나를 그 낱말로 잡는 규칙 — "부대찌개"를 찾을 때 국·탕·찌개류 전체가 나오지 않게,
     상호·소분류에 그 음식 이름이 실제로 있는 매장만 고른다(없으면 compute()가 한식으로 넓힌다). */
  function dishTest(re) {
    return function (it) { return it.catL === '음식' && re.test(textOf(it)); };
  }
  /* 구체 음식 매장이 한 곳도 없을 때만 한식 전체로 넓히는 fallback */
  var DISH_FALLBACK = {};
  ;['삼겹살', '고기', '구이', '갈비', '족발', '보쌈', '숯불', '육회', '바베큐', 'bbq', '고깃집', '국밥', '순대국', '순댓국', '설렁탕', '곰탕', '해장국', '국수', '칼국수', '찌개', '김치찌개', '된장찌개', '부대찌개', '순두부', '제육', '제육볶음'].forEach(function (w) { DISH_FALLBACK[w] = true; });

  /* 상호에 spa·massage 가 든 매장(소분류가 '뷰티'인 Sen Spa·Champa Spa 등) — 스파·마사지로 본다.
     숙박(호텔)·음식(카페)은 상호에 spa 가 들어가도 스파 매장이 아니므로 중분류 '이용·미용'에서만 적용한다. */
  var SPA_NAME = /spa|massage|массаж|マッサージ|按摩/i;

  /* 구체 요리(피자·파스타·스테이크)는 그 요리 매장이 이 지역에 한 곳도 없을 때만 서양식 전체로 넓힌다 —
     빈 화면 대신 경양식집·이탈리안 식당을 보여 주기 위해서다. */
  var CUISINE_WIDE = { '피자': '양식', '파스타': '양식', '스테이크': '양식', '이탈리안': '양식' };
  /* 검색어 → 업종 조건 (공공데이터 업종 분류에 실제로 있는 값만 사용) */
  var SYN = [
    { match: ['맛집', '밥집', '식당', '음식점', '음식', '먹거리', '한끼', '식사', '점심', '저녁', '레스토랑', 'restaurant', 'food', 'eat', 'meal', 'eatery', 'dining', 'quán ăn', 'quánăn', 'nhàhàng', 'レストラン', '料理', '食事', '餐廳', '美食', 'ローカルグルメ', '在地美食', 'グルメ'],
      test: FOOD_TEST },
    { match: ['삼겹살', '고기', '갈비', '족발', '보쌈', '숯불', '육회', '바베큐', 'bbq', '고깃집'],
      test: MEAT_TEST },
    { match: ['구이'],
      test: GRILL_TEST },
    { match: ['국밥'],
      test: dishTest(/국밥/) },
    { match: ['순대국', '순댓국'],
      test: dishTest(/순대국|순댓국/) },
    { match: ['설렁탕'],
      test: dishTest(/설렁탕/) },
    { match: ['곰탕'],
      test: dishTest(/곰탕/) },
    { match: ['해장국'],
      test: dishTest(/해장국/) },
    { match: ['국수', '칼국수'],
      test: dishTest(/국수|칼국수|냉면|밀면/) },
    { match: ['찌개'],
      test: dishTest(/찌개/) },
    { match: ['김치찌개'],
      test: dishTest(/김치찌개/) },
    { match: ['된장찌개'],
      test: dishTest(/된장찌개/) },
    { match: ['부대찌개'],
      test: dishTest(/부대찌개/) },
    { match: ['순두부'],
      test: dishTest(/순두부/) },
    { match: ['제육', '제육볶음'],
      test: dishTest(/제육/) },
    { match: ['카페', '커피', '디저트', '베이커리', '빵', 'cafe', 'coffee', 'dessert', 'bakery', 'cà phê', 'càphê', 'coffeeshop', 'カフェ', '喫茶', '咖啡', '甜點', '甜点', '버블티', 'bubbletea', 'boba', 'タピオカ', '珍珠奶茶', 'スイーツ', 'brunch', '브런치', '에그커피', 'eggcoffee', 'エッグコーヒー', '蛋咖啡', 'trángmiệng', 'tráng miệng', '雰囲気カフェ', '氛圍咖啡'],
      test: CAFE_TEST },
    { match: ['술집', '주점', '호프', '포차', '맥주', 'bar', 'pub', 'beer', 'quán nhậu', '居酒屋', '술', '바', '펍', 'バー', 'パブ', '酒吧', '夜店', 'bia', 'quánbar'],
      test: function (it) { return it.catM === '주점' || (isExt(state.active) && it.catL === '음식' && /주점|bar|pub|ナイトクラブ|nightclub|居酒屋/i.test(String(it.catS || '') + ' ' + String(it.catM || ''))); } },
    { match: ['한식', 'korean', 'korea', 'hàn quốc', '韓国', '韓式', '한식당', '한식집', '한국음식', '한국요리'],
      test: HANGUK_TEST },
    { match: ['중식', '중국', '짜장', '짬뽕', '마라', '탕수육', 'chinese', 'china', 'trung quốc', '中華', '中餐', '딤섬', 'dim sum', 'dimsum', '훠궈', 'hot pot', '飲茶', '點心', '点心', '饮茶'],
      test: cuisineTest('중식', /중식|중국|중화|china|chinese|trung quốc|中華|中餐|中菜|dim\s*sum|dimsum|딤섬|마라|짜장|짬뽕|탕수육|훠궈|hot\s*pot|만두|dumpling|飲茶|點心|点心/) },
    { match: ['일식', '초밥', '스시', '라멘', '사시미', '회', '이자카야', '우동', '돈카츠', '돈까스', '규동', '소바', 'japanese', 'sushi', 'sashimi', 'ramen', 'izakaya', 'nhật', '日本', '寿司', '日式', 'ラーメン', '居酒屋', '拉麵', '拉面', '和食'],
      test: cuisineTest('일식', /일식|일본|japan|japanese|sushi|스시|초밥|사시미|sashimi|ramen|라멘|nhật|nhật bản|日本|寿司|刺身|udon|우동|돈코츠|돈카츠|돈까스|야키토리|yakitori|izakaya|이자카야|규동|소바|soba|가라아게|ラーメン|居酒屋|拉麵|拉面|和食/) },
    { match: ['피자', 'pizza'],
      test: nameTest(/피자|pizza|pizzeria/i, /피자/) },
    { match: ['파스타', '스파게티', '이탈리안', '리조또', 'pasta', 'spaghetti', 'italian'],
      test: nameTest(/파스타|pasta|spaghetti|스파게티|이탈리안|italian|리조또|risotto/i, /파스타|이탈리아|경양식/) },
    { match: ['스테이크', 'steak'],
      test: nameTest(/스테이크|steak/i, /스테이크/) },
    { match: ['양식', '프렌치', 'western', 'french', 'bistro', 'ý', '洋食', '西餐'],
      test: cuisineTest(['서양식', '양식'], /서양식|양식|western|italian|이탈리안|pasta|파스타|spaghetti|스파게티|리조또|risotto|pizza|피자|steak|스테이크|french|프랑스|burger|버거|american|미국식|러시아|그리스|mexican|멕시코|bistro|비스트로|grill/) },
    { match: ['베트남', '베트남식', '베트남요리', '쌀국수', '분짜', '반미', '월남쌈', 'vietnamese', 'pho', 'phở', 'banh mi', 'bun cha', 'việt'],
      test: cuisineTest(['동남아시아'], /베트남|vietnam|việt|phở|\bpho\b|bún|bun\s*cha|banh\s*mi|반미|분짜|쌀국수|월남쌈/) },
    { match: ['태국', '태국식', '태국요리', '팟타이', '똠얌', '쏨땀', 'thai', 'pad thai', 'padthai', 'thái', 'パッタイ', 'タイ料理', '泰式炒河粉', '泰國菜', '泰国菜'],
      test: cuisineTest([], /태국|thai|thái|팟타이|pad\s*thai|padthai|똠얌|tom\s*yam|쏨땀|쏨탐|パッタイ|タイ料理|泰式|泰國菜|泰国菜/) },
    { match: ['인도', '인도식', '인도요리', '커리', '카레', '인도네시아', 'indian', 'curry'],
      test: function (it) {
        /* '인도'가 '인도네시아'를 잡지 않게 앞뒤를 살핀다. */
        var re = /인도(?!네시아)|indian|india(?!nesian)|커리|카레|curry|탄두리|tandoori/i;
        if (it.catL !== '음식') return false;
        if (re.test(String(it.catS || '') + ' ' + String(it.catM || ''))) return true;
        if (!isExt(state.active)) return false;
        return re.test(textOf(it));
      } },
    { match: ['해산물', '해물', '수산', '횟집', '조개구이', 'seafood', 'hải sản', 'hảisản', 'hai san', 'haisan', 'oyster', 'シーフード', '海鮮', '海鲜'],
      test: nameTest(/해산물|해물|수산|seafood|hải\s*sản|haisan|hai\s*san|fish|조개|굴|oyster|sashimi|회\s*전문|횟집|シーフード|海鮮|海鲜/i, /해산물|해물|수산|횟집|조개|해조/) },
    { match: ['치킨', '닭강정', '프라이드치킨', '통닭', 'chicken', 'fried chicken', 'gà rán', 'karaage', '가라아게'],
      test: nameTest(/치킨|chicken|gà\s*rán|ga\s*ran|karaage|가라아게|닭강정|통닭|치킨집/i, /치킨|통닭|닭강정|닭\/오리고기/) },
    { match: ['분식', '김밥', '떡볶이', '만두', 'snack', 'bánh', 'スナック', '小吃'],
      test: function (it) {
        if (/분식|김밥|떡볶이|만두|패스트푸드|간이/.test(it.catS + ' ' + it.catM)) return true;
        /* 해외 데이터는 상호에만 적힌 김밥·만두집도 있다 */
        return isExt(state.active) && it.catL === '음식' && /분식|김밥|kimbap|떡볶이|만두|dumpling/i.test(textOf(it));
      } },
    { match: ['철물', '공구', '건재', '건설자재', 'hardware', 'tool', 'đinh', '金物', '五金'],
      test: function (it) { return /철물|건설자재|공구|건재/.test(it.catS + ' ' + it.catM); } },
    { match: ['미용실', '헤어', '미용', '이발', '네일', '뷰티', 'hair', 'salon', 'beauty', 'tóc', '美容', '理髮', '美髮'],
      hair: true,   /* 미용실·헤어 규칙 — 「마사지」 같은 스파 검색이 그룹 확장으로 이 규칙까지 끌어오지 않게 표시 */
      test: function (it) {
        var nm = String(it.name || '');
        if (it.catM === '이용·미용' && !/스파|마사지/.test(it.catS + ' ' + it.catM) && !SPA_NAME.test(nm)) return true;
        if (!isExt(state.active)) return false;
        /* 해외 데이터: 중분류가 '뷰티·미용'이고 소분류·상호가 미용실·헤어·네일인 매장 */
        return /이용·미용|뷰티·미용|미용/.test(it.catM) && !SPA_NAME.test(nm) && /미용실|헤어|이발|네일|beauty|hair|salon|nail|barber|타투|tattoo/i.test(textOf(it));
      } },
    /* 스파·마사지 — 한국 상가정보에는 없는 업종이라 해외(나트랑) 데이터에서만 값이 있다. */
    /* 스파·마사지는 해외 데이터에서 중분류(catM) '이용·미용'에 소분류 스파·마사지·뷰티로 들어온다 —
       소분류·중분류를 함께 보고('방콕 마사지'가 상호 일치로 새지 않도록),
       소분류가 '뷰티'여도 상호에 spa·massage 가 있으면 스파·마사지 매장으로 본다(Sen Spa·Champa Spa 등). */
    { match: ['스파', '마사지', '마시지', '마시사지', '맛사지', '마싸지', '마사쥐', '아로마', '아로마테라피', '핫스톤', '타이마사지', '오일마사지', 'spa', 'massage', 'aroma', 'hot stone', 'hotstone', '웰니스', 'wellness', '이용미용', '뷰티', 'beauty', '사우나', 'sauna', '온천', '네일', 'nail', 'массаж', 'マッサージ', 'スパ', '按摩', '香氛', '熱石', 'thaimassage', 'タイマッサージ', '泰式按摩', 'ローカルスパ', '温泉', '溫泉', 'onsen'],
      test: function (it) {
        var nm = String(it.name || '');
        var cs = String(it.catS || ''), cm = String(it.catM || '');
        /* 소분류·중분류가 스파·마사지·사우나·온천이면 바로 스파·마사지 업종 (국내·해외 공통). */
        if (/스파|마사지|사우나|온천/.test(cs + ' ' + cm)) return true;
        if (it.catM === '이용·미용' && SPA_NAME.test(nm)) return true;
        if (!isExt(state.active)) return false;
        /* 해외 데이터: 중분류 '이용·미용'은 상호와 상관없이 스파·마사지·뷰티 업종으로 본다
           (Sen Spa·AV Spa & Beauty·뷰티로만 적힌 마사지숍까지 빠짐없이). 미용실(헤어·바버)은 뺀다. */
        if (it.catM === '이용·미용' && cs !== '미용실') return true;
        /* 방콕 등 해외 데이터의 중분류 '뷰티·미용' — 미용실·타투를 뺀 네일·뷰티·마사지숍. */
        if (it.catM === '뷰티·미용' && cs !== '미용실' && cs !== '타투') return true;
        /* 숙박(호텔)·음식(카페)·소매·의료는 상호에 spa·aroma 가 들어가도 스파 매장이 아니다. */
        if (it.catL === '숙박' || it.catL === '음식' || it.catL === '소매' || it.catL === '보건의료') return false;
        /* 그 밖에는 상호·소분류에 스파·마사지·웰니스·아로마·사우나가 있는 매장만 (예: 요가·웰니스). */
        return /\bspa\b|massage|массаж|マッサージ|按摩|スパ|aroma|아로마|온천|사우나|sauna|wellness|웰니스|hot\s*spring|herbal|foot\s*massage|body\s*massage|thai\s*massage|タイマッサージ|泰式按摩|ローカルスパ|温泉|溫泉|onsen/i.test(textOf(it));
      } },
    { match: ['여행사', '투어', 'travel agency', 'travel_agent', 'tour', 'excursion', 'ツアー', '旅行', '旅行社'],
      test: function (it) { return /여행사|여행·티켓/.test(it.catS); } },
    { match: ['세탁', '빨래', 'laundry', 'giặt', '洗濯', '洗衣'],
      test: function (it) { return it.catM === '세탁'; } },
    { match: ['정비', '카센터', '수리', 'repair', 'sửa chữa', '整備', '修理'],
      test: function (it) { return /수리|정비|세차/.test(it.catM); } },
    { match: ['병원', '의원', '치과', '한의원', 'clinic', 'hospital', 'bệnh viện', '病院', '医院', '醫院'],
      test: function (it) { return it.catL === '보건의료'; } },
    { match: ['약국', 'pharmacy', 'nhà thuốc', 'nhàthuốc', '薬局', '藥局', 'ドラッグストア', '藥妝', '药妆', '드럭스토어', 'drugstore'],
      test: function (it) { return /약국|드럭스토어|drugstore|ドラッグストア|藥妝|药妆/i.test(String(it.catS || '') + ' ' + String(it.catM || '')); } },
    { match: ['마트', '편의점', '슈퍼', 'market', 'mart', 'chợ', 'スーパー', '超市'],
      test: function (it) { return /슈퍼마켓|편의점|마트|종합 소매|종합소매/.test(it.catS + ' ' + it.catM); } },
    { match: ['관광', '명소', '여행지', 'sightseeing', 'attraction', '観光', '観光地', '景點', '景点'],
      test: function (it) { return it.catL === '관광·여가' || /관광지|명소/.test(it.catS); } },
    { match: ['숙박', '호텔', '모텔', '펜션', '여관', 'hotel', 'motel', 'khách sạn', 'ホテル', '旅館', '飯店', '료칸', 'ryokan', '旅馆', '民宿', '리조트', '게스트하우스', '호스텔', 'resort', 'guesthouse', 'hostel'],
      test: STAY_TEST },
    { match: ['학원', '교육', 'academy', 'school', 'giáo dục', '塾', '教育', '補習'],
      test: function (it) { return it.catL === '교육'; } },
    { match: ['부동산', 'real estate', 'bất động sản', '不動産', '房仲'],
      test: function (it) { return it.catL === '부동산'; } },
    { match: ['헬스', '체육', '스포츠', 'gym', 'sport', 'thể thao', 'スポーツ', '運動'],
      test: function (it) { return it.catL === '예술·스포츠'; } },
    { match: ['옷', '의류', '패션', '잡화', '신발', '가방', '부티크', 'clothes', 'clothing', 'fashion', 'apparel', 'boutique', 'quần áo', 'quầnáo', '衣類', '衣服', '服飾', '時尚', '服装'],
      test: function (it) {
        if (it.catM === '섬유·의복·신발 소매' || it.catM === '의류·패션') return true;
        if (/의류|패션|잡화|신발|가방|부티크|의복/.test(String(it.catS || ''))) return true;
        return isExt(state.active) && it.catL === '소매' && /의류|패션|잡화|신발|가방|부티크|clothes|clothing|fashion|apparel|boutique|shoes|handbag/i.test(textOf(it));
      } },
    { match: ['화장품', 'cosmetic', 'mỹ phẩm', '化粧品', '化妝品'],
      test: function (it) { return /화장품/.test(it.catS); } },
    /* ── 지역별 트렌드 칩 + 쇼핑·시장 매칭 (2026-12-19) ─────────────────────────────
       공식 추천 칩에는 절대 쓰지 않는 말(짝퉁·이미테이션·미러급·레플리카·가품 등)을
       사용자가 직접 검색창에 넣은 경우에만, 소매(시장·쇼핑몰·의류·잡화·기념품) 매장으로
       조용히 이어 준다 — 그 말 자체는 화면 문구·추천 칩에 쓰지 않는다. */
    { match: ['야시장', 'nightmarket', 'chợđêm', '夜市', 'ナイトマーケット'],
      test: function (it) {
        if (it.catM === '시장') return true;
        return /야시장|night\s*market|nightmarket|chợ\s*đêm|夜市|ナイトマーケット|night\s*bazaar/i.test(textOf(it));
      } },
    { match: ['쇼핑', '쇼핑몰', '백화점', '아울렛', '면세점', '시장', '재래시장', '전통시장', '소매', '잡화', '상점', 'boutique', '부티크',
              'shopping', 'shoppingmall', 'mall', 'departmentstore', 'outlet', 'dutyfree', 'retail', 'market', 'markets', 'shop', 'shops', 'store', 'stores', 'bazaar',
              'muasam', 'chợ', 'cho', 'trung tâm thương mại', 'chợtruyềnthống',
              'ショッピング', 'ショッピングモール', '百貨店', '市場', 'お買い物', '買い物',
              '購物', '商场', '商場', '百货', '百貨公司', '超市', '市场', '购物',
              '짝퉁', '짝퉁가방', '이미테이션', '미러급', '미러', '레플리카', '레플리카급', '레플', '가품', '이밋', '이밋테이션', '위조품', '복제품', '카피',
              'fake', 'fakes', 'fakegoods', 'imitation', 'imitations', 'replica', 'replicas', 'knockoff', 'knockoffs', 'copy', 'highcopy', 'supercopy', 'aaa',
              'レプリカ', 'レプリカ品', 'コピー品', '仿品', '高仿', '假货', '假貨', 'hàng nhái', 'hàng fake', 'hàng giả'],
      test: function (it) { return it.catL === '소매'; } },
    { match: ['기념품', '선물', '특산품', 'souvenir', 'souvenirs', 'souvenirshop', 'giftshop', 'gift', 'gifts', 'quàlưuniệm', 'quà', 'お土産', '紀念品', '伴手禮', '礼品', '纪念品', '伴手礼'],
      test: function (it) {
        if (it.catM === '선물·기념품') return true;
        if (/기념품|선물|특산품/.test(String(it.catS || ''))) return true;
        return /souvenir|gift\s*shop|quà\s*lưu\s*niệm|기념품|お土産|紀念品|伴手禮/i.test(textOf(it));
      } },
    { match: ['루프탑', 'rooftop', 'skybar', '스카이바', 'ルーフトップ', '露台'],
      test: function (it) { return /rooftop|루프탑|sky\s*bar|스카이바|ルーフトップ|露台/i.test(textOf(it)); } },
    { match: ['코코넛', 'coconut', 'dừa', '椰子', 'ココナッツ'],
      test: function (it) { return /coconut|코코넛|dừa|椰子|ココナッツ/i.test(textOf(it)); } },
    { match: ['라탄', 'rattan', 'ratan', 'mâytre', 'ラタン', '藤編', '藤编'],
      test: function (it) { return /rattan|ratan|라탄|mây tre|ラタン|藤編|藤编/i.test(textOf(it)); } },
    { match: ['우육면', 'beefnoodle', 'mìbò', '牛肉麺', '牛肉麵', '牛肉面', '소고기국수'],
      test: dishTest(/우육면|소고기\s*국수|beef\s*noodle|牛肉|mì\s*bò/i) },
    { match: ['가족모임', 'familydining', '가족식사', '가족외식', '家族での食事', '家庭聚餐'],
      test: FOOD_TEST }
  ];
  /* 트렌드 검색어가 이 지역에 한 곳도 없을 때 빈 화면 대신 넓혀 볼 합법 업종(2026-12-19). */
  var TREND_FALLBACK = (function () {
    var byWord = function (w) {
      for (var i = 0; i < SYN.length; i++) { if (SYN[i].match.indexOf(w) >= 0) return SYN[i]; }
      return null;
    };
    var m = {};
    var shop = { test: function (it) { return it.catL === '소매'; } };
    var cafe = { test: CAFE_TEST };
    var souvenir = byWord('기념품');
    var bar = byWord('주점');
    ['야시장', 'nightmarket', 'chợđêm', '夜市', 'ナイトマーケット'].forEach(function (t) { m[t] = shop; });
    ['코코넛', 'coconut', 'dừa', '椰子', 'ココナッツ'].forEach(function (t) { m[t] = cafe; });
    ['라탄', 'rattan', 'ratan', 'mâytre', 'ラタン', '藤編', '藤编'].forEach(function (t) { if (souvenir) m[t] = souvenir; });
    ['루프탑', 'rooftop', 'skybar', 'スカイバー', 'ルーフトップ', '露台'].forEach(function (t) { if (bar) m[t] = bar; });
    return m;
  })();
  /* ── 동의어 그룹 (2026-12-16) ─────────────────────────────
     같은 뜻의 낱말이 서로 다른 업종 규칙에 흩어져 있어 「마사지」로는 뷰티·웰니스가,
     「뷰티」로는 스파·마사지가, 「음식점」으로는 식당·맛집이 빠지던 문제를 없앤다.
     tokenTest(t) 가 t 의 규칙과 함께 같은 그룹 낱말들의 업종 규칙을 모두 모아 쓴다. */
  var SYN_GROUP_DEFS = [
    ['마사지', '마사지샵', '마사지숍', '마시지', '맛사지', '마싸지', '스파', 'spa', 'massage', '뷰티', 'beauty',
     '웰니스', 'wellness', '이용미용', '이용·미용', '아로마', 'aroma', '아로마테라피', '사우나', 'sauna', '온천',
     '네일', 'nail', '타이마사지', '오일마사지', '핫스톤', 'массаж', 'マッサージ', 'スパ', '按摩', '香氛', '熱石'],
    ['맛집', '식당', '음식점', '음식', '레스토랑', 'restaurant', 'food', 'eat', 'meal', '한끼', '식사', '점심', '저녁',
     'eatery', 'dining', 'quánăn', 'nhàhàng', 'レストラン', '餐廳', '美食']
  ];
  var SYN_GROUP_OF = (function () {
    var m = {};
    SYN_GROUP_DEFS.forEach(function (words, gi) {
      words.forEach(function (w) {
        if (!m[w]) m[w] = [];
        if (m[w].indexOf(gi) < 0) m[w].push(gi);
      });
    });
    return m;
  })();

  /* ── 「지금 영업중」 칩 — OSM opening_hours(hours)로 지금 문을 연 매장만 거른다 (2026-12-21) ──
     해외 OSM 데이터에만 영업시간 문자열이 있다("Mo-Fr 09:00-22:00; Sa 10:00-18:00", "24/7" 등).
     국내 상가정보에는 영업시간이 없어 대상이 없다 — 앱(app.js)이 그 지역에 hours 가 없으면 칩을 숨긴다.
     해석하지 못한 문자열은 '영업중'으로 치지 않는다(지어내지 않는다). */
  var OH_DAY = { mo: 0, tu: 1, we: 2, th: 3, fr: 4, sa: 5, su: 6 };
  var OH_LEAD = /^((?:mo|tu|we|th|fr|sa|su|ph|mon|tue|wed|thu|fri|sat|sun)(?:\s*-\s*(?:mo|tu|we|th|fr|sa|su|mon|tue|wed|thu|fri|sat|sun))?(?:\s+(?:mo|tu|we|th|fr|sa|su|ph|mon|tue|wed|thu|fri|sat|sun)(?:\s*-\s*(?:mo|tu|we|th|fr|sa|su|mon|tue|wed|thu|fri|sat|sun))?)*)\s*/i;
  var OH_RANGE = /(\d{1,2}:\d{1,3})\s*[-–]\s*(\d{1,2}:\d{1,3})/g;
  function ohDayList(s) {
    /* "Mo-Fr", "Mo, Tu, Th-Sa" → [0..]; PH(공휴일)는 요일 판정에서 무시한다. */
    var out = [], saw = false;
    String(s || '').replace(/\s*-\s*/g, '-').split(/[,\s]+/).forEach(function (tok) {
      tok = tok.toLowerCase();
      if (!tok || tok === 'ph') return;
      var mm = /^([a-z]{2,3})-([a-z]{2,3})$/.exec(tok);
      if (mm) {
        var a = OH_DAY[mm[1].slice(0, 2)], b = OH_DAY[mm[2].slice(0, 2)];
        if (a == null || b == null) return;
        saw = true;
        for (var i = a; ; i = (i + 1) % 7) { if (out.indexOf(i) < 0) out.push(i); if (i === b) break; }
        return;
      }
      var d = OH_DAY[tok.slice(0, 2)];
      if (d != null) { saw = true; if (out.indexOf(d) < 0) out.push(d); }
    });
    return saw ? out : null;
  }
  function ohMin(s) {
    var m = /^(\d{1,2}):(\d{1,3})/.exec(String(s || ''));
    if (!m) return null;
    return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);  /* 1:90 같은 값도 분으로 환산해 받아준다 */
  }
  function ohParse(str) {
    var raw = String(str || '').trim();
    if (!raw) return null;
    var low = raw.toLowerCase();
    if (low === '24/7' || /open\s*24\s*hours/.test(low)) return { all: true, days: null };
    if (low === 'off' || low === 'closed') return { all: false, days: [[], [], [], [], [], [], []] };
    var days = [[], [], [], [], [], [], []];
    var any = false;
    var ALL = [0, 1, 2, 3, 4, 5, 6];
    raw.split(';').forEach(function (rule) {
      var cur = ALL, buf = '';
      rule.split(',').forEach(function (piece) {
        var seg = piece.trim();
        if (!seg) return;
        var dm = OH_LEAD.exec(seg);
        var dts = dm ? dm[1] : '';
        var rest = dm ? seg.slice(dm[0].length) : seg;
        var closed = /(?:^|\s)(off|closed)(?:\s|$)/i.test(rest);
        var ranges = rest.match(OH_RANGE);
        var dl = null;
        if (ranges || closed) {
          var joined = dts ? (buf ? buf + ' ' + dts : dts) : buf;
          if (joined) { dl = ohDayList(joined); buf = ''; }
          if (closed) {
            if (!ranges) {
              if (dl) dl.forEach(function (d) { days[d] = []; });              /* "Su off" — 그 요일 휴무 */
              else if (!joined) for (var di = 0; di < 7; di++) days[di] = [];     /* 조건 없는 "off" — 전체 휴무 */
            }
            return;  /* "Mo-Fr 12:30-14:00 off"(휴게시간 예외)는 단순화해 무시 */
          }
          if (dl === null && joined) return;      /* PH(공휴일) 전용 규칙 → 요일 판정에서 무시 */
          if (dl) cur = dl;                        /* 날짜 지정자가 있으면 이 조각부터 그 요일로 바꾼다 */
          var target = cur;
          OH_RANGE.lastIndex = 0;
          var m;
          while ((m = OH_RANGE.exec(rest))) {
            var s = ohMin(m[1]), e = ohMin(m[2]);
            if (s == null || e == null) continue;
            target.forEach(function (d) { days[d].push([s, e]); });
            any = true;
          }
        } else if (dts) {
          buf = buf ? buf + ' ' + dts : dts;      /* "Mo, Tu, Th, Fr 09:00-20:00" 처럼 쉼표로 나뉜 요일을 모아 둔다 */
        }
      });
    });
    if (!any) return null;
    return { all: false, days: days };
  }
  function ohIsOpen(str, now) {
    if (!str) return false;
    var p = ohParse(str);
    var val = false;
    if (p && p.all) val = true;
    else if (p) {
      var today = (now.getDay() + 6) % 7;      /* 0=Mo … 6=Su */
      var m = now.getHours() * 60 + now.getMinutes();
      var t = p.days[today] || [], y = p.days[(today + 6) % 7] || [];
      for (var i = 0; i < t.length; i++) {
        var s = t[i][0], e = t[i][1];
        if (e > s) { if (m >= s && m < e) { val = true; break; } }
        else if (m >= s) { val = true; break; }   /* 자정 넘김: 오늘 시작한 영업(16:00-03:00)의 앞부분 */
      }
      if (!val) {
        for (var j = 0; j < y.length; j++) {
          var s2 = y[j][0], e2 = y[j][1];
          if (e2 <= s2 && m < e2) { val = true; break; }   /* 어제 시작해 자정을 넘긴 영업의 뒷부분 */
        }
      }
    }
    return val;
  }
  function ohOpenNow(it) { return !!(it && it.hours) && ohIsOpen(it.hours, new Date()); }

  /* 첫 화면 칩 이름 → 업종 조건.
     '비알코올'은 대분류(catL)가 아니라 중분류라 예전에는 칩을 눌러도 필터가 걸리지 않았다(카페 필터 불일치).
     대분류 이름은 그대로 catL 로 거르고, 카페·맛집 칩은 SYN 의 업종 규칙으로 거른다 — 요약·목록·지도가 같은 조건을 쓴다. */
  var CAT_CHIP = {};
  (function () {
    function rule(test) { return { test: test }; }
    var cafe = rule(CAFE_TEST);
    var food = rule(FOOD_TEST);
    var stay = rule(STAY_TEST);
    CAT_CHIP['비알코올'] = cafe; CAT_CHIP['카페'] = cafe; CAT_CHIP['커피'] = cafe;
    CAT_CHIP['음식'] = food; CAT_CHIP['맛집'] = food;
    /* 「호텔」 칩 — 대분류 '숙박'만 정확히 거른다(식당·약국 등 다른 업종이 섞이지 않는다). */
    CAT_CHIP['숙박'] = stay; CAT_CHIP['호텔'] = stay; CAT_CHIP['hotel'] = stay;
    /* 「병원」·「주유소」 칩 (2026-12-22) — 대분류가 아니라 중분류·소분류에 기인 별칭이라 전용 규칙을 건다. */
    var hosp = rule(HOSPITAL_TEST);
    var gas = rule(GAS_TEST);
    CAT_CHIP['병원'] = hosp; CAT_CHIP['hospital'] = hosp; CAT_CHIP['clinic'] = hosp;
    CAT_CHIP['주유소'] = gas; CAT_CHIP['gas'] = gas;
    /* 「지금 영업중」 — 영업시간이 지금 시각을 포함하는 매장만 (hours 없는 매장·해석 못한 시간은 제외) */
    CAT_CHIP['open'] = rule(ohOpenNow);
  })();
  /* 업종 선택기 값 — 카페는 대분류가 아니라 중분류(비알코올)라 선택기에도 이 별칭을 넣는다.
     「지금 영업중」은 업종 선택기와 무관하므로 '' (전체 업종)으로 둔다. */
  var CAT_CHIP_VALUE = { '카페': '비알코올', '커피': '비알코올', '맛집': '음식', 'open': '', '호텔': '숙박', 'hotel': '숙박' };
  function catSelValue() {
    var c = state.cat || '';
    return Object.prototype.hasOwnProperty.call(CAT_CHIP_VALUE, c) ? CAT_CHIP_VALUE[c] : c;
  }
  /* 검색어 전체가 한 업종 낱말("카페"·"맛집")이면 그 별칭을 돌려준다 — 업종 선택기와 같은 조건으로 묶기 위해. */
  function chipKeyForQuery(q) {
    var ts = terms(q || '');
    if (!ts.length) return '';
    var keys = Object.keys(CAT_CHIP);
    for (var i = 0; i < keys.length; i++) {
      var test = CAT_CHIP[keys[i]].test, all = true;
      for (var j = 0; j < ts.length; j++) {
        var rules = tokenTest(ts[j]);
        if (!rules || !rules.some(function (r) { return r.test === test; })) { all = false; break; }
      }
      if (all) return keys[i];
    }
    return '';
  }
  /* 업종 낱말만 남은 검색어에서 그 낱말을 덜어낸다 — 선택기를 바꾸면 검색어가 다시 걸리지 않게. */
  function stripChipTerms(q) {
    return terms(q).filter(function (t) {
      var rules = tokenTest(t);
      return !rules || !rules.some(function (r) { return r.test === CAFE_TEST || r.test === FOOD_TEST || r.test === STAY_TEST || r.test === HOSPITAL_TEST || r.test === GAS_TEST; });
    }).join(' ').trim();
  }
  var CAT_CHIP_LABEL = {
    '비알코올': ['카페', 'Cafe', 'Cà phê', 'カフェ', '咖啡'],
    '카페': ['카페', 'Cafe', 'Cà phê', 'カフェ', '咖啡'],
    '커피': ['카페', 'Cafe', 'Cà phê', 'カフェ', '咖啡'],
    '음식': ['맛집', 'Food', 'Món ăn', 'グルメ', '美食'],
    '맛집': ['맛집', 'Food', 'Món ăn', 'グルメ', '美食'],
    '숙박': ['호텔', 'Hotels', 'Khách sạn', 'ホテル', '飯店'],
    '호텔': ['호텔', 'Hotels', 'Khách sạn', 'ホテル', '飯店'],
    'hotel': ['호텔', 'Hotels', 'Khách sạn', 'ホテル', '飯店'],
    '병원': ['병원', 'Hospitals', 'Bệnh viện', '病院', '医院'],
    'hospital': ['병원', 'Hospitals', 'Bệnh viện', '病院', '医院'],
    '주유소': ['주유소', 'Gas', 'Trạm xăng', 'ガソリン', '加油站'],
    'gas': ['주유소', 'Gas', 'Trạm xăng', 'ガソリン', '加油站'],
    'open': ['지금 영업중', 'Open now', 'Đang mở', '営業中', '營業中']
  };
  function catLabel(key) { var a = CAT_CHIP_LABEL[key]; return a ? TT(a) : String(key || ''); }
  /* 동행·분위기 조건 — 상가정보에는 없는 속성이다.
     미연동 매장은 업종·상호로 후보만 추리고(추정), 한계를 화면에 밝힌다. 지어내지 않는다. */
  var SIT_HEUR = {
    solo: /김밥|분식|만두|백반|한정식|국밥|덮밥|패스트푸드|버거|토스트|라면|카페|커피/,
    couple: /카페|커피|양식|파스타|스테이크|일식|초밥|디저트|베이커리|제과|와인|바|주점/,
    friends: /주점|생맥주|요리 주점|호프|고기|구이|치킨|포차|분식/,
    family: /뷔페|구내식당|백반|한정식|돈까스|피자|파스타|카페|제과|베이커리/,
    group: /고기|구이|삼겹|한정식|뷔페|회|초밥|주점|생맥주|요리 주점/,
    foreign: /일식|중식|양식|파스타|스테이크|초밥|쌀국수|베트남|태국|인도|멕시코/,
    pet: /카페|애견|펫|동물/,
    parents: /백반|한정식|국밥|돈까스|카페|커피/
  };
  /* 상호·업종과 무관한 일상 수식어 — 검색어에서 덜어낸다.
     "마사지 잘하는 곳"처럼 형용사가 붙으면 그 낱말이 필수 조건으로 남아 매장이 0곳이 되던 문제. */
  var QUAL = ['잘하는', '잘하는곳', '잘하는데', '잘하고', '잘한', '좋은', '좋은곳', '괜찮은', '괜찮은곳', '유명한', '유명', '인기', '인기있는', '핫플', '깨끗한', '청결한', '위생적인', '저렴한', '싼', '비싼', '최고', '최고의', '맛있는', '추천하는', '가까운', '가까운곳', '제일', '가장', '진짜', '정말', '너무', '아주', '매우', '그냥', '어디', '어딘가', '어떤', '꼭', '한번', '한군데', '아무', '조용히', '깔끔한', '가성비', '친절한',
    'nice', 'great', 'cheap', 'clean', 'quiet', 'comfortable', 'popular', 'famous', 'friendly', 'recommended', 'nearby',
    'おすすめ', '人気', '有名', '静か', '清潔', '安い', '推荐', '推薦', '便宜', '乾淨', '安靜',
    '로컬', 'local', '감성', 'cozy', '在地', 'ローカル', '雰囲気', '氛围', 'đẹp', 'family', 'groups', 'group', 'địa', 'phương'];
  var STOP = ['지금', '영업', '영업중', '중인', '하는', '있는', '매장', '가게', '곳', '좀', '찾아', '줘', '해줘', '알려', '추천', '오늘', '현재', '근처', '주변', '동네',
    '갈', '갈만한', '만한', '할', '수', '있는', '없는', '싶은', '하고', '데', '때', '분위기', '조용히', '조용한', '깔끔한', '가성비', '친절한', '아이랑', '아이와', '애기랑', '어린이랑',
    '마실', '마시러', '마시', '먹을', '먹으러', '혼자', '혼밥', '데이트', '친구', '가족', '아이', '단체', '회식', '외국인', '반려동물', '애견', '강아지', '부모님', '엄마', '아빠',
    'the', 'a', 'an', 'in', 'near', 'around', 'for', 'with', 'and', 'of', 'to', 'any', 'some', 'that', 'where', 'can', 'i', 'my', 'we', 'you', 'is', 'are',
    'store', 'stores', 'shop', 'shops', 'place', 'places', 'now', 'today', 'good', 'best',
    'quán', 'cửa', 'hàng', 'gần', 'đây', 'nào', 'có', 'không',
    '店', 'お店', '近く', 'どこ', '店家', '附近', '哪裡'].concat(QUAL);

  var state = {
    active: DEFAULT_CODE, cache: {}, pending: {}, loading: '', err: '',
    items: null, byDong: null, byCatL: null, meta: null, bounds: null,
    map: null, cluster: null, hits: null, hitPlain: null,
    focusId: '', focusMark: null, focusLayer: null,
    results: [], shown: 20, rendered: 0, key: '', cat: '', dong: '', sit: '', zoomedKey: '',
    flyAt: 0, regionFly: DEFAULT_CODE,
    /* 업종 검색에서 상호만 일치한 다른 업종을 사용자가 직접 펼쳤는지 · 몇 곳이었는지 */
    showNameOnly: false, lastNameOnly: 0, lastCatIntent: false, lastQuery: '',
    mounted: false, mountedHost: null
  };

  /* ---------------- 지역별 문구 ---------------- */
  /* 옛 키(iksan/giheung)·잘못된 키를 지금 코드로 맞춘다.
     2027-01-01 (v293 · P0-4) — `41111undefined` · `undefinedundefined` 처럼 오염된 키는 'undefined' 를 
     더듬어 실제 코드로 살리고, 남는 것이 없으면 빈 문자열로 만든다. */
  function resolveKey(k) {
    var key = String(k || '').replace(/undefined/gi, '').trim();
    if (ALIAS[key]) return ALIAS[key];
    return key;
  }
  function RN(key, i) {
    var r = REGIONS[resolveKey(key)] || REGIONS[DEFAULT_CODE] || {};
    var a = r.name || [];
    return (i >= 0 && a[i] != null) ? a[i] : (a[0] || '');
  }
  /* 행정구(동) 표기 — 해외 데이터는 현지 표기와 한국어 이름을 함께 쓴다.
     (渋谷区 · 시부야구 → 한국어 화면에서는 시부야구, 현지어 화면에서는 渋谷区)
     2027-01-01 (v293) — 해외 데이터에 섞인 한국어 동 이름(예: 나트랑)은 외국어 화면에서 현지·영문 표기로 바꾼다. */
  var DONG_T5 = { '나트랑': ['나트랑', 'Nha Trang', 'Nha Trang', 'ニャチャン', '芽莊'] };
  function dongKoToLocal(s) {
    if (DONG_T5[s]) return TT(DONG_T5[s]);
    var rk = resolveKey(state.active);
    var r = REGIONS[rk] || {};
    if (r.name && r.name.length) return TT(r.name);
    return '';
  }
  function dispDong(it) {
    if (!it) return '';
    if (curLang() === 'ko') return (it.dongKo || it.dong || '');
    var s = it.dong || '';
    if (s && /[가-힣]/.test(s)) return dongKoToLocal(s);
    return s;
  }
  function dongPair(it) {
    if (!it) return '';
    if (curLang() === 'ko') {
      if (it.dongKo && it.dongKo !== it.dong) return it.dongKo + ' (' + it.dong + ')';
      return it.dongKo || it.dong || '';
    }
    return dispDong(it);
  }
  /* 업종 한 줄 — 비어 있는 칸은 빼고 "카페 · 시부야구"처럼 붙인다.
     2027-01-01 (v289) — 업종 이름(catM·catS·catL)은 한국어 데이터라 표시할 때만 app.js 의 kamfCat5 로 5개국어 매핑한다.
     매칭·정렬에 쓰는 원본 it.catM/catS 는 건드리지 않는다. */
  function cat5(s) {
    try {
      if (typeof window !== 'undefined' && typeof window.KAMF_CAT5 === 'function') return window.KAMF_CAT5(s);
    } catch (e) {}
    return s;
  }
  /* 2027-01-01 (sw v294) — 업종 라벨 중복 제거(대소문자 무시): '호텔 · 호텔' · 'Khách sạn · Khách sạn' → 한 번만. */
  function uniqCats(arr) {
    var seen = {}, out = [];
    (arr || []).forEach(function (v) {
      var s = String(v == null ? '' : v).trim();
      if (!s) return;
      var k = s.toLowerCase();
      if (seen[k]) return;
      seen[k] = 1; out.push(s);
    });
    return out;
  }
  function catsCat(a, b) { return uniqCats([cat5(a), cat5(b)]).join(' · '); }
  function catLine(it) {
    return uniqCats([cat5(it.catM), cat5(it.catS), dispDong(it)]).join(' · ');
  }
  /* 필터 목록의 행정동 이름 — 해외 데이터는 현지 표기와 한국어 이름을 같이 적는다. */
  function dongLabel(d) {
    var dk = (state.meta && state.meta.dongKo) || {};
    if (curLang() !== 'ko') {
      if (/[가-힣]/.test(String(d || ''))) return dongKoToLocal(String(d)) || d;
      return d;
    }
    var ko = dk[d];
    return (ko && ko !== d) ? d + ' (' + ko + ')' : d;
  }
  /* 한 지역 안에 구글 플레이스에서 받은 매장이 있는지 — 지역 요약·합계 문구의 출처 표기에 쓴다. */
  function hasGplace() {
    if (!state.items) return false;
    for (var i = 0; i < state.items.length; i++) if (state.items[i].src === 'gplace') return true;
    return false;
  }
  /* 데이터 배지 — 수집 출처·경로는 화면에 드러내지 않고 모두 «AIDODO 통합 DB»로 표기한다.
     내부 구분(it.src: osm / tw_tourism / gplace …)은 데이터에 그대로 두고 표시만 하나로 통일한다. */
  function srcBadge(it, short) {
    return short ? 'AIDODO DB' : TT(['AIDODO 통합 DB', 'AIDODO integrated DB', 'CSDL tích hợp AIDODO', 'AIDODO統合DB', 'AIDODO 整合資料庫']);
  }
  function regionLine(key, kind, n) {
    var ex = isExt(key);
    /* 지역 합계 문구 — 수집 출처는 드러내지 않고 «AIDODO 통합 DB» 하나로 적는다. */
    if (kind === 'total') return [
      RN(key, 0) + ' AIDODO 통합 DB 매장 ' + nfmt(n) + '곳 · 실시간 지도 탑재',
      nfmt(n) + ' stores in ' + RN(key, 1) + ' from the AIDODO integrated DB, live on the map',
      nfmt(n) + ' quán ' + RN(key, 2) + ' trong CSDL tích hợp AIDODO, trên bản đồ',
      RN(key, 3) + 'のAIDODO統合DB店舗 ' + nfmt(n) + '店 · 地図に反映中',
      RN(key, 4) + ' 的 AIDODO 整合資料庫店家 ' + nfmt(n) + ' 家 · 即時上圖'
    ];
    if (kind === 'head') return [
      RN(key, 0) + ' 매장 ' + nfmt(n) + '곳',
      nfmt(n) + ' stores in ' + RN(key, 1),
      nfmt(n) + ' quán ở ' + RN(key, 2),
      RN(key, 3) + ' ' + nfmt(n) + '店',
      RN(key, 4) + ' ' + nfmt(n) + ' 家'
    ];
    if (kind === 'section') return [
      RN(key, 0) + ' 매장',
      'Stores in ' + RN(key, 1),
      'Quán ở ' + RN(key, 2),
      RN(key, 3) + 'の店舗',
      RN(key, 4) + '店家'
    ];
    if (kind === 'empty') return [
      '조건에 맞는 ' + RN(key, 0) + ' 매장이 없습니다. 검색어나 필터를 줄여 보세요.',
      'No store in ' + RN(key, 1) + ' matches. Try removing a condition.',
      'Không có quán ' + RN(key, 2) + ' phù hợp. Hãy bỏ bớt điều kiện.',
      '条件に合う' + RN(key, 3) + 'の店舗がありません。条件を減らしてください。',
      '沒有符合的' + RN(key, 4) + '店家，請減少條件。'
    ];
    if (kind === 'scanEmpty') return [
      '현재 지도 영역에 ' + RN(key, 0) + ' 통합 DB 매장이 없습니다. 지도를 ' + RN(key, 0) + ' 쪽으로 옮겨 보세요.',
      'No ' + RN(key, 1) + ' store from the integrated DB in this map area. Move the map to ' + RN(key, 1) + '.',
      'Không có quán ' + RN(key, 2) + ' trong CSDL tích hợp ở vùng này. Di chuyển bản đồ tới ' + RN(key, 2) + '.',
      'この範囲に' + RN(key, 3) + 'の統合DB店舗はありません。地図を' + RN(key, 3) + 'へ移動してください。',
      '此範圍沒有' + RN(key, 4) + '整合資料庫店家，請將地圖移到' + RN(key, 4) + '。'
    ];
    if (kind === 'count') return [
      nfmt(n) + '곳', nfmt(n) + ' stores', nfmt(n) + ' quán', nfmt(n) + '店', nfmt(n) + ' 家'
    ];
    return [''];
  }

  /* 결과 0건 안내 — 엉뚱한 매장을 대신 띄우지 않고 지역·업종 팁을 준다. */
  function emptyLine() {
    var q = (state.key || '').trim();
    var region = RN(state.active, 0);
    var cond = q ? '“' + q + '”' : (state.dong || (state.cat ? catLabel(state.cat) : ''));
    return [
      '현재 지역(' + region + ')에서 ' + cond + '에 맞는 매장이 없습니다. 다른 지역이나 다른 검색어로 찾아보세요.',
      'No store in ' + RN(state.active, 1) + ' matches ' + (q ? '“' + q + '”' : 'these filters') + '. Try another area or search words.',
      'Không có quán nào ở ' + RN(state.active, 2) + ' phù hợp ' + (q ? '“' + q + '”' : 'bộ lọc này') + '. Hãy thử khu vực hoặc từ khoá khác.',
      RN(state.active, 3) + 'で ' + cond + ' に合う店舗がありません。別の地域や検索語でお試しください。',
      RN(state.active, 4) + '找不到符合 ' + cond + ' 的店家。請換個地區或搜尋字詞再試。'
    ];
  }

  function countOf(key) {
    var c = state.cache[key];
    return c ? c.items.length : (REGIONS[key] ? REGIONS[key].count : 0);
  }

  function isExt(key) {
    var r = REGIONS[resolveKey(key || state.active)];
    return !!(r && r.ext);
  }

  /* ---------------- data ---------------- */
  /* 레코드 집계(동·업종 분포·경계) — 기존 포맷/전국 v2 포맷 공통 */
  function store(key, j, it) {
    var byDong = {}, byCatL = {};
    var minLat = 90, minLng = 180, maxLat = -90, maxLng = -180;
    /* 같은 동 이름의 대소문자·표기 변형(예: "Lộc thọ" vs "Lộc Thọ")을 가장 많은 표기 하나로 통일한다. */
    var dongRaw = {};
    it.forEach(function (x) { dongRaw[x.dong] = (dongRaw[x.dong] || 0) + 1; });
    var dongCanon = {}, dongBest = {};
    Object.keys(dongRaw).forEach(function (d) {
      var k = normKey(d);
      if (!k) { dongCanon[d] = d; return; }
      if (!dongBest[k] || dongRaw[d] > dongRaw[dongBest[k]] || (dongRaw[d] === dongRaw[dongBest[k]] && String(d) < String(dongBest[k]))) dongBest[k] = d;
    });
    Object.keys(dongRaw).forEach(function (d) { var k = normKey(d); dongCanon[d] = k ? dongBest[k] : d; });
    it.forEach(function (x) {
      /* 띄어쓰기·구두점을 무시한 문자열 — "Yenspa"·"Yens"로 붙여 써도 "Yen Spa"·"Yen's" 매장이 걸린다. */
      x.sc = compactQ(x.s);
      x.ns = compactQ([x.name, x.nameLocal, x.nameEn, x.nameKo, x.nameVi].filter(Boolean).join(' '));
      /* 발음기호(베트남어 è·ò…)를 접은 이름 문자열 — 'A.teo' 로 'Bò Né A.TÈO' 를 찾게 한다(2026-12-22). */
      try { x.nsf = compactQ(String([x.name, x.nameLocal, x.nameEn, x.nameKo, x.nameVi].filter(Boolean).join(' ')).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')); } catch (e) { x.nsf = ''; }
      if (dongCanon[x.dong]) x.dong = dongCanon[x.dong];
      byDong[x.dong] = (byDong[x.dong] || 0) + 1;
      byCatL[x.catL] = (byCatL[x.catL] || 0) + 1;
      if (x.lat < minLat) minLat = x.lat;
      if (x.lat > maxLat) maxLat = x.lat;
      if (x.lng < minLng) minLng = x.lng;
      if (x.lng > maxLng) maxLng = x.lng;
    });
    var bounds = (j.bounds && j.bounds.length === 2) ? j.bounds : (it.length ? [[minLat, minLng], [maxLat, maxLng]] : [[35, 127], [36, 128]]);
    /* 중복을 덜어낸 뒤의 실제 매장 수로 지역 라벨을 맞춘다(원본 count 는 중복 행 포함). */
    if (REGIONS[key]) REGIONS[key].count = it.length || j.count || REGIONS[key].count;
    state.cache[key] = { meta: j, items: it, byDong: byDong, byCatL: byCatL, bounds: bounds };
    return it;
  }

  function normKey(s) {
    try { return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\uac00-\ud7a3]/g, ''); }
    catch (e) { return String(s || '').toLowerCase().replace(/[^a-z0-9\uac00-\ud7a3]/g, ''); }
  }
  function distM(a, b) {
    var lat = Number(a.lat), lng = Number(a.lng), blat = Number(b.lat), blng = Number(b.lng);
    if (!isFinite(lat) || !isFinite(lng) || !isFinite(blat) || !isFinite(blng)) return Infinity;
    return Math.hypot((lat - blat) * 111320, (lng - blng) * 111320 * Math.cos(lat * Math.PI / 180));
  }
  /* 검색 결과에서 같은 가게가 두 장으로 보이지 않게 — 이름이 같고(정규화: 대소문자·띄어쓰기·구두점·발음기호 무시)
     80m 안이거나 주소가 같으면 한 장만. 이름 표기만 조금 다른 같은 매장(상호 변형: 'Chay Thiên Phước' ↔
     'Thien Phuoc', 'Lucky Sun hotel' ↔ 'Lucky sun', 'Marinelli' ↔ 'Marinelli bistronomia')도
     같은 대분류이고 80m 안이면 한 장만 남긴다. 80m 밖의 같은 이름 체인·분점(Rainbow Divers 90m,
     Highlands 101m 등)은 따로 남긴다. 2026-12-19 데이터 자체에서도 나트랑 같은 매장 변형 중복을 정리했다(1,053→978). */
  var NAME_GENERIC = { restaurant: 1, hotel: 1, cafe: 1, coffee: 1, quan: 1, nha: 1, hang: 1, khach: 1, san: 1, ks: 1, the: 1, nhatrang: 1, tap: 1, hoa: 1 };
  function nameTokens(s) {
    try {
      return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        .replace(/[^a-z0-9\uac00-\ud7a3]+/g, ' ').trim().split(/\s+/).filter(Boolean);
    } catch (e) {
      return String(s || '').toLowerCase().replace(/[^a-z0-9\uac00-\ud7a3]+/g, ' ').trim().split(/\s+/).filter(Boolean);
    }
  }
  function nameCore(s) { return nameTokens(s).filter(function (t) { return t.length > 1 && !NAME_GENERIC[t]; }).sort(); }
  function bigramDice(a, b) {
    if (a.length < 2 || b.length < 2) return 0;
    var A = {}, B = {}, n = 0, m = 0, hit = 0, i, g;
    for (i = 0; i < a.length - 1; i++) { g = a.slice(i, i + 2); if (!A[g]) { A[g] = 1; n++; } }
    for (i = 0; i < b.length - 1; i++) { g = b.slice(i, i + 2); if (!B[g]) { B[g] = 1; m++; } }
    for (g in A) if (B[g]) hit++;
    return (2 * hit) / (n + m || 1);
  }
  function sameStoreName(a, b) {
    var ca = nameCore(a), cb = nameCore(b);
    if (!ca.length || !cb.length) return false;
    if (ca.join(' ') === cb.join(' ')) return true;
    var small = ca.length <= cb.length ? ca : cb, big = ca.length <= cb.length ? cb : ca;
    if (small.length >= 2 || small[0].length >= 4) {
      if (small.every(function (t) { return big.indexOf(t) >= 0; })) return true;
    }
    return bigramDice(normKey(a), normKey(b)) >= 0.86;
  }
  function dedupeNear(list) {
    /* 2027-01-01 (v293) — 상호가 CONSTRUCTOR·toString 같은 Object 프로토타입 이름인 매장이 있으면
       byName[nk] 가 함수(프로토타입 값)로 잡혀 .some 이 없어 목록 전체가 죽었다(예: CO_MEDELLIN 1,730건 빈 화면).
       프로토타입 없는 빈 사전으로 만든다. */
    var byName = Object.create(null), out = [];
    (list || []).forEach(function (x) {
      var nk = normKey(x.name);
      if (!nk) { out.push(x); return; }
      var seen = byName[nk] || (byName[nk] = []);
      var ak = normKey(x.addr || '');
      var dup = seen.some(function (p) {
        if (ak && ak === normKey(p.addr || '')) return true;
        return distM(x, p) <= 80;
      });
      if (dup) return;
      seen.push(x); out.push(x);
    });
    /* 상호 변형 — 같은 대분류·80m 안에서만. 좌표 0.001°(약 110m) 격자로 후보를 좁혀
       매장 수만 곳(서울 중구 24,847곳)에서도 결과를 그리는 동안 멈칫하지 않게 한다 (2026-12-21). */
    var kept = [];
    var grid = {};
    out.forEach(function (x) {
      var gx = Math.floor(Number(x.lat) * 1000), gy = Math.floor(Number(x.lng) * 1000);
      if (normKey(x.name) && isFinite(gx) && isFinite(gy)) {
        for (var dx = -1; dx <= 1; dx++) {
          for (var dy = -1; dy <= 1; dy++) {
            var arr = grid[(gx + dx) + ',' + (gy + dy)];
            if (!arr) continue;
            for (var i = 0; i < arr.length; i++) {
              var p = arr[i];
              if (x.catL && p.catL && x.catL !== p.catL) continue;
              if (Math.abs(x.lat - p.lat) > 0.001 || Math.abs(x.lng - p.lng) > 0.001) continue;
              if (distM(x, p) <= 80 && sameStoreName(x.name, p.name)) return;
            }
          }
        }
      }
      kept.push(x);
      if (isFinite(gx) && isFinite(gy)) {
        var gk = gx + ',' + gy;
        (grid[gk] || (grid[gk] = [])).push(x);
      }
    });
    return kept;
  }

  /* 같은 매장이 두 번 들어 있는 데이터(상호·주소·업종·좌표가 모두 같음)를 한 번만 보여 준다.
     id 는 달라도 사람에게는 같은 가게다. 업종·좌표가 다르면 같은 건물의 다른 업소일 수 있어 남긴다. */
  function dedupeItems(it) {
    var seen = {}, out = [];
    (it || []).forEach(function (x) {
      var k = [x.name, x.addr, x.catS || '', Math.round((x.lat || 0) * 100000), Math.round((x.lng || 0) * 100000)].join('|');
      if (seen[k]) return;
      seen[k] = 1;
      out.push(x);
    });
    return out;
  }

  function build(j, key) {
    if (j && j.v === 2) return buildNation(j, key);
    var linked = LINKED[key] || [];
    var it = j.items.map(function (r, i) {
      return {
        ei: i, rc: key,
        id: r[0], name: r[1], catL: r[2], catM: r[3], catS: r[4], dong: r[5], addr: r[6],
        lat: r[7], lng: r[8], flags: r[9], floor: r[10] || '',
        ai: linked.some(function (l) { return x_name(r[1]) === l.name && String(r[6]).indexOf(l.road) >= 0; }),
        s: [r[1], r[2], r[3], r[4], r[5], r[6]].join(' ').toLowerCase()
      };
    });
    return store(key, j, dedupeItems(it));
  }

  /* 전국 시·군·구 파일(v2) — 파일 안 사전(L/M/S/D/P)으로 압축된 배열 레코드를 푼다.
     items 레코드: [pidx, idend, name, branch, li, mi, si, di, addr, lat, lng, floor, ho, tags]
     addr 은 "시·도 시·군·구 " 접두가 제거돼 있다(예외는 접두가 붙은 채로 저장). */
  /* v2 파일의 extra 에 담긴 다른 이름·출처를 아이템으로 펼치는 공용 함수.
     해외 데이터는 한국어 이름(name_ko)이 13%뿐이라, 화면 언어에 따라
     name_ko → name_en → 원본(현지어) 순으로 자연스럽게 고른다. */
  function namePick(raw, ex) {
    var lk = curLang();
    if (!ex) return raw;
    if (lk === 'ko') return ex.ko || ex.en || raw;
    if (lk === 'en') return ex.en || raw;
    if (lk === 'ja' || lk === 'zh') return ex.local || ex.en || raw;
    return raw;
  }

  function buildNation(j, key) {
    var L = j.L || [], M = j.M || [], S = j.S || [], D = j.D || [], P = j.P || [];
    var linked = LINKED[key] || [];
    /* 해외 데이터는 주소에 "베트남 나트랑" 접두를 붙이지 않는다(noaddrpre) — OSM 주소 그대로. */
    var pre = j.noaddrpre ? '' : (j.sido + ' ' + j.sigungu + ' ');
    var EX = j.extra || {};
    var DK = j.dongKo || {};
    var it = j.items.map(function (r, i) {
      var a = r[8] || '';
      var addr = j.noaddrpre ? a : (a.indexOf(j.sido) === 0 ? a : pre + a);
      var name0 = r[2];
      var id = (P[r[0]] || '') + r[1];
      var ex = EX[id] || {};
      var name = namePick(name0, ex);
      var catL = L[r[4]] || '', catM = M[r[5]] || '', catS = S[r[6]] || '', dong = D[r[7]] || '';
      return {
        ei: i, rc: key,
        id: id, name: name, nameLocal: name0, branch: r[3] || '',
        catL: catL, catM: catM, catS: catS, dong: dong, dongKo: DK[dong] || '', addr: addr,
        lat: r[9], lng: r[10], flags: r[13] || 0, floor: r[11] || '', ho: r[12] || '',
        sido: j.sido, sigungu: j.sigungu,
        phone: ex.phone || '', website: ex.website || '', hours: ex.hours || '',
        google_place_id: ex.gp || '', google_maps_url: ex.gmaps || '',
        /* 2026-12-22 — 핀셋 검증 배치(80곳) 병합: 구글 평점·리뷰 수(extra.gr/gc, 검증된 place_id 에만).
           Ha Van Hotel Nha Trang·Sea Moon 은 rating null(리뷰 0) → gr 없음(null) → 평점 타일 숨김. */
        g_rating: (ex.gr != null && isFinite(Number(ex.gr)) && Number(ex.gr) > 0) ? Number(ex.gr) : null,
        g_count: (ex.gc != null && isFinite(Number(ex.gc)) && Number(ex.gc) > 0) ? Number(ex.gc) : null,
        nameEn: ex.en || '', nameKo: ex.ko || '', nameVi: ex.vi || '', cuisine: '',
        line: ex.line || '', wa: ex.wa || '', src: ex.src || '', tour: ex.tourism || '',
        ai: linked.some(function (l) { return x_name(name0) === l.name && addr.indexOf(l.road) >= 0; }),
        s: [name, name0, catL, catM, catS, dong, DK[dong] || '', addr, ex.en || '', ex.ko || '', ex.vi || '', ex.al || ''].join(' ').toLowerCase()
      };
    });
    return store(key, j, dedupeItems(it));
  }

  function applyCache(key) {
    var c = state.cache[key];
    if (!c) return false;
    state.items = c.items;
    state.byDong = c.byDong;
    state.byCatL = c.byCatL;
    state.meta = c.meta;
    state.bounds = c.bounds;
    return true;
  }

  /* ── 위치 힌트로 첫 지역 정하기 (2026-12-21 · 디폴트 현위치) ──
     index.html 의 KAMF_GEO_HINT 가 페이지 열림 즉시 GPS(첫 방문자는 권한 팝업)와 IP 위치(자체 api.aidodo.kr/v1/kamf/geoip → ipwho.is)를
     병렬로 조회한다. 그 결과가 정해질 때까지 기본 지역(서울 중구=2.4MB·24,847곳) JSON 을 받지 않고 기다린다 —
     나트랑에 있으면서 서울 중구를 먼저 받으면 첫 화면이 그만큼 늦어지기 때문이다. GPS·IP 둘 다 없을 때만 기본 지역이 마지막 fallback 이다. */
  var START = null;          /* 위치·목록 준비가 끝나 첫 지역을 정하는 동안의 Promise */
  var START_CENTERS = null;  /* 행정동 매장 중심 색인(data/region-centers.json) */
  function loadStartCenters() {
    if (START_CENTERS) return Promise.resolve(START_CENTERS);
    return fetch('data/region-centers.json', { cache: 'force-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { START_CENTERS = (j && j.c) || null; return START_CENTERS; })
      .catch(function () { return null; });
  }
  function nearestStartCode(lat, lng) {
    var best = null;
    var km = function (aLat, aLng, bLat, bLng) {
      var rad = Math.PI / 180;
      var dLat = (bLat - aLat) * rad, dLng = (bLng - aLng) * rad;
      var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
      return 6371 * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
    };
    var consider = function (code, cLat, cLng) {
      if (!REGIONS[code]) return;
      var d = km(lat, lng, cLat, cLng);
      if (!best || d < best.km) best = { km: d, code: code };
    };
    /* ① 행정동 매장 중심 — 가장 촘촘한 색인 (app.js dfNearestRegion 과 같은 기준) */
    if (START_CENTERS) {
      Object.keys(START_CENTERS).forEach(function (code) {
        var pts = START_CENTERS[code] || [];
        for (var i = 0; i < pts.length; i++) consider(code, pts[i][0], pts[i][1]);
      });
    }
    /* ② 시·군·구 대표점 — 색인을 못 읽었을 때의 대안 */
    if (NAT.manifest && NAT.manifest.sido) {
      NAT.manifest.sido.forEach(function (sd) {
        (sd.sigungu || []).forEach(function (sg) {
          if (sg && sg.code && sg.center) consider(sg.code, sg.center[0], sg.center[1]);
        });
      });
    }
    /* ③ 해외 95개 도시 — 더 가까우면 그 도시 */
    EXT_CODES.forEach(function (k) {
      var c = EXT[k];
      if (c && c.center) consider(k, c.center[0], c.center[1]);
    });
    return best ? best.code : '';
  }

  function load(key) {
    var k = resolveKey(key || state.active);
    /* 위치 힌트로 첫 지역을 정하는 동안에는 기본 지역(서울 중구) JSON 을 받지 않고 기다린다. */
    if (START && k === DEFAULT_CODE && !state.cache[k]) {
      var sx = START;
      return sx.then(function () {
        var k2 = resolveKey(state.active);
        return load(k2 || k);
      }, function () { return load(k); });
    }
    if (!REGIONS[k]) {
      /* 아직 manifest 를 읽기 전이면 읽은 뒤 같은 키로 다시 시도한다(한 번만). */
      return ensureManifest().then(function () {
        var k2 = resolveKey(key || state.active);
        return REGIONS[k2] ? load(k2) : [];
      });
    }
    if (state.cache[k]) return Promise.resolve(state.cache[k].items);
    if (state.pending[k]) return state.pending[k];
    state.pending[k] = fetch(REGIONS[k].file, { cache: 'no-cache' })  /* force-cache 였다: 한 번 받은 옛 JSON(옛 매장 수·목록)이 영원히 남아 숫자가 갈렸다(2026-12-19). no-cache 는 ETag 로 재검증만 한다. */
      .then(function (r) { return r.json(); })
      .then(function (j) {
        delete state.pending[k];
        return build(j, k);
      })
      .catch(function () {
        delete state.pending[k];
        state.err = k;
        return [];
      });
    return state.pending[k];
  }

  /* ---------------- 전국 시·군·구 색인(manifest) ---------------- */
  function ensureManifest() {
    if (NAT.manifest) return Promise.resolve(NAT.manifest);
    if (NAT.loading) return NAT.loading;
    NAT.loading = fetch('data/regions/manifest.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('manifest ' + r.status); return r.json(); })
      .then(function (m) {
        NAT.loading = null;
        NAT.err = '';
        registerNation(m);
        return m;
      })
      .catch(function () {
        NAT.loading = null;
        NAT.err = 'manifest';
        return null;
      });
    return NAT.loading;
  }

  /* manifest 의 시·도→시·군·구를 REGIONS 에 등록한다(코드가 키, 파일은 지연 로드). */
  function registerNation(m) {
    NAT.manifest = m;
    var byLabel = {};
    (m.sido || []).forEach(function (sd) {
      (sd.sigungu || []).forEach(function (sg) {
        var full = (sd.name === sg.name) ? sd.name : (sd.name + ' ' + sg.name);
        var nm = [full, full, full, full, full];
        var short = [sg.name, sg.name, sg.name, sg.name, sg.name];
        var sd5 = [sd.name, sd.name, sd.name, sd.name, sd.name];
        REGIONS[sg.code] = {
          key: sg.code, file: sg.file, count: sg.count, dyn: true,
          name: nm, short: short, sido: sd5, catS: 0, catM: 0
        };
        byLabel[sd.name + ' ' + sg.name] = sg.code;
      });
    });
    /* 지역 검색 입력창에서도 해외 도시를 바로 찾을 수 있게 한다 — 도시 이름·국가+도시·영문/일문/중문 이름. */
    EXT_CODES.forEach(function (k) {
      var e = EXT[k] || {};
      var nm = (e.name || [])[0] || k;
      var sd = (e.sido || [])[0] || '';
      byLabel[nm] = k;
      if (sd) byLabel[sd + ' ' + nm] = k;
      (e.name || []).slice(1).forEach(function (v) {
        if (v && !byLabel[v]) byLabel[v] = k;
      });
      (e.aliases || []).forEach(function (a) {
        var t = String(a || '').trim();
        if (t && t.length >= 2 && /[a-zA-Z가-힣]/.test(t) && !byLabel[t]) byLabel[t] = k;
      });
    });
    NAT.byLabel = byLabel;
  }

  /* ---------------- 읍·면·동 색인 ----------------
     시·도 / 시·군·구 이름만 대조하던 지역 인식에 읍·면·동을 더한다.
     "보라동 맛집"처럼 동 이름으로 들어와도 그 동이 속한 시·군·구로 넘어가고
     행정동 필터까지 걸 수 있게 한다. 색인은 79KB짜리 한 파일이라 필요할 때 한 번만 읽는다. */
  function ensureDongIndex() {
    if (DONG.idx) return Promise.resolve(DONG.idx);
    if (DONG.loading) return DONG.loading;
    /* 한 번 실패한 뒤에는 30초 쉬었다 다시 시도한다(검색할 때마다 반복 요청하지 않게). */
    if (DONG.err && (Date.now() - DONG.errAt) < 30000) return Promise.resolve(null);
    DONG.loading = fetch('data/dong-index.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('dong ' + r.status); return r.json(); })
      .then(function (j) {
        DONG.loading = null;
        DONG.err = '';
        DONG.idx = { d: (j && j.d) || {}, r: (j && j.r) || {} };
        return DONG.idx;
      })
      .catch(function () {
        DONG.loading = null;
        DONG.err = 'dong';
        DONG.errAt = Date.now();
        return null;
      });
    return DONG.loading;
  }

  /* 전국 시·도 → 시·군·구 선택기 + 시·군·구 검색 */
  function nationHTML() {
    var m = NAT.manifest;
    var label = TT(['전국 시·군·구', 'Nationwide district', 'Quận/huyện toàn quốc', '全国の市区郡', '全國市郡區']);
    var head = '<span class="ik-nation-k">' + esc(label) + '</span>';
    if (!m) {
      var msg = NAT.err
        ? TT(['시·군·구 목록을 불러오지 못했습니다', 'Could not load the district list', 'Không tải được danh sách quận/huyện', '市区郡リストを読み込めませんでした', '無法載入市郡區清單'])
        : TT(['불러오는 중…', 'Loading…', 'Đang tải…', '読み込み中…', '載入中…']);
      return '<div class="ik-nation" role="group" aria-label="' + esc(label) + '">' + head +
        '<span class="ik-nation-s">' + esc(msg) + '</span></div>';
    }
    var cur = REGIONS[resolveKey(state.active)] || null;
    var sido = NAT.sido || (cur && cur.sido ? cur.sido[0] : '');
    /* 해외 거점은 한국 시·도 목록 뒤에 한 줄로 붙인다 — manifest(256개)는 건드리지 않는다. */
    var extBox = extProvinces();
    var allSido = (m.sido || []).concat(extBox);
    var box = null;
    allSido.forEach(function (s) { if (s.name === sido || s.key === sido) box = s; });
    var sgs = box ? box.sigungu : [];
    var curCode = resolveKey(state.active);
    var sidoOpts = allSido.map(function (s) {
      var v = s.ext ? s.key : s.name;
      return '<option value="' + esc(v) + '"' + ((s.name === sido || s.key === sido) ? ' selected' : '') + '>' +
        esc(s.ext ? TT(s.label) : s.name) +
        ' (' + nfmt(s.count) + ')</option>';
    }).join('');
    var sgOpts = sgs.length
      ? sgs.map(function (sg) {
        var c = state.cache[sg.code];
        return '<option value="' + esc(sg.code) + '"' + (sg.code === curCode ? ' selected' : '') + '>' +
          esc(sg.name) + ' (' + nfmt(c ? c.items.length : sg.count) + ')</option>';
      }).join('')
      : '<option value="">' + TT(['시·도를 먼저 선택', 'Choose a province first', 'Chọn tỉnh trước', 'まず市·道を選択', '請先選市·道']) + '</option>';
    var all = Object.keys(NAT.byLabel).map(function (k) {
      return '<option value="' + esc(k) + '"></option>';
    }).join('');
    return '<div class="ik-nation" role="group" aria-label="' + esc(label) + '">' + head +
      '<label class="ik-sel"><span>' + TT(['시·도', 'Province', 'Tỉnh', '市·道', '市·道']) + '</span>' +
        '<select id="ikSido"><option value="">' + TT(['전체', 'All', 'Tất cả', '全体', '全部']) + '</option>' + sidoOpts + '</select></label>' +
      '<label class="ik-sel"><span>' + TT(['시·군·구', 'District', 'Quận/huyện', '市·郡·区', '市·郡·區']) + '</span>' +
        '<select id="ikSigungu">' + sgOpts + '</select></label>' +
      '<input id="ikNationFind" class="ik-find" type="search" list="ikNationAll" autocomplete="off"' +
        ' placeholder="' + esc(TT(['지역 검색 (예: 강남구)', 'Find a district (e.g. Gangnam-gu)', 'Tìm quận/huyện (vd: Gangnam-gu)', '地域検索（例：江南区）', '地區搜尋（例：江南區）'])) + '"' +
        ' aria-label="' + esc(TT(['시·군·구 검색', 'Search districts', 'Tìm quận/huyện', '市区郡検索', '搜尋市郡區'])) + '">' +
      '<datalist id="ikNationAll">' + all + '</datalist></div>';
  }

  /* 해외 거점을 시·도 선택기에 넣기 위한 가상 시·도 — 한국 시·도와 같은 모양으로 만든다.
     한 나라(시·도) 안에 여러 도시가 들어올 수 있어 묶음별로 만든다. */
  function extProvinces() {
    return EXT_GROUPS.map(function (g) {
      var sgs = g.codes.map(function (k) {
        var e = EXT[k];
        return { code: e.code, count: e.count, file: e.file, ext: true, name: TT(e.sign || e.name) };
      });
      var total = 0;
      sgs.forEach(function (s) { total += s.count || 0; });
      return { key: g.key, name: g.key, label: g.label, ext: true, count: total, sigungu: sgs };
    });
  }

  /* ---------------- 검색어 안의 지역명 인식 ----------------
     "강남구 맛집", "부산 해운대구 카페", "분당 치킨", "제주시 약국" 처럼 시·도나
     시·군·구 이름이 들어오면 manifest 목록과 대조해 그 지역 코드를 찾고,
     지역명 토큰을 뺀 나머지 의도(맛집·카페·약국…)만 검색어로 돌려준다. */
  function compactStr(s) {
    return String(s == null ? '' : s).replace(/\s+/g, '').toLowerCase();
  }
  function sgForms(name) {
    var full = String(name || '');
    var parts = full.split(/\s+/);
    var last = parts[parts.length - 1] || full;
    var stem = last.replace(/[시군구]$/, '');
    var out = [{ form: full, w: 40 + compactStr(full).length }, { form: last, w: 20 + compactStr(last).length }];
    if (stem.length >= 2 && stem !== last) out.push({ form: stem, w: compactStr(stem).length });
    return out;
  }
  function sidoForms(name) {
    var full = String(name || '');
    var stem = full.replace(/(특별자치시|특별자치도|광역시|특별시|시|도)$/, '');
    var out = [{ form: full, w: 30 + compactStr(full).length }];
    if (stem.length >= 2 && stem !== full) out.push({ form: stem, w: 10 + compactStr(stem).length });
    return out;
  }
  function sidoOf(text) {
    var compact = compactStr(text), found = '';
    (NAT.manifest.sido || []).forEach(function (s) {
      if (found) return;
      var forms = sidoForms(s.name);
      for (var i = 0; i < forms.length; i++) {
        if (compact.indexOf(compactStr(forms[i].form)) >= 0) { found = s.name; return; }
      }
    });
    return found;
  }
  /* 동 이름 뒤에 붙는 조사 — "보라동에서", "신갈동은" 같은 입력을 받아 준다. */
  var DONG_JOSA = ['에서', '에게', '으로', '까지', '부터', '에는', '에', '은', '는', '이', '가', '을', '를', '의', '도', '만', '로', '와', '과'];
  /* 동 이름 꼬리 — 주소(…로) 이름 3개를 빼고는 동·읍·면·가로 끝난다. */
  var DONG_TAIL = /[동읍면가]$/;

  /* 동 이름이지만 음식 낱말로 더 자주 쓰이는 것 — "우동"은 해운대구 우동이 아니라 우동(음식)이다. */
  var DONG_WORDS = ['우동'];

  /* 한 문장에서 읍·면·동 이름을 찾는다.
     정확한 토큰(3) > 조사 붙은 토큰(2) > 토큰 안에 든 이름(1) 순으로 보고, 같은 등급이면 긴 이름이 이긴다.
     "보라동맛집"처럼 붙여 쓴 경우도 이름 뒤에 다른 낱말이 남을 때만 인정해 오인을 줄인다. */
  function dongPick(text) {
    if (!DONG.idx) return null;
    var dict = DONG.idx.d;
    var tokens = String(text == null ? '' : text).split(/[\s,.;:!?~·\"'“”‘’()\[\]{}<>\/\\|-]+/);
    var best = null;
    tokens.forEach(function (tk) {
      var c = compactStr(tk);
      if (c.length < 2) return;
      if (c !== '역' && /역$/.test(c)) return;  /* "종로3가역" 같은 지하철역 이름은 동 이름으로 보지 않는다(2026-12-23) */
      if (tokenTest(c)) return;  /* 맛집·카페처럼 업종 낱말이면 동 이름으로 보지 않는다 */
      var hit = '', tier = 0;
      if (dict[c]) { hit = c; tier = 3; }
      if (!hit) {
        for (var i = 0; i < DONG_JOSA.length; i++) {
          var j = DONG_JOSA[i];
          if (c.length > j.length && c.slice(-j.length) === j && dict[c.slice(0, -j.length)]) {
            hit = c.slice(0, -j.length); tier = 2; break;
          }
        }
      }
      if (!hit) {
        for (var s = 0; s < c.length - 1 && !hit; s++) {
          for (var e = c.length - s; e >= 2; e--) {
            var sub = c.substr(s, e);
            if (DONG_TAIL.test(sub) && dict[sub]) { hit = sub; tier = 1; break; }
          }
        }
      }
      if (!hit) return;
      if (DONG_WORDS.indexOf(hit) >= 0) return;
      var w = tier * 100 + hit.length;
      if (!best || w > best.w) best = { name: hit, token: tk, tier: tier, w: w };
    });
    if (!best) return null;
    best.codes = (DONG.idx.d[best.name] || []).slice();
    return best;
  }

  /* 해외 도시 이름(한국어·영어·현지어·일본어·중국어)을 먼저 본다.
     95개 도시로 늘면서 2~3글자 라틴 약칭(LA 등)이 다른 낱말 안에서 걸리는 일이 생겼다 —
     그런 약칭은 낱말 하나로 들어왔을 때만 인정한다("plaza"의 "la" 오인 방지). */
  /* 도시 이름이 다른 낱말 안에 우연히 들어 있는 경우를 걸러낸다 —
     "아로마"(스파) 안의 "로마"(Rome), "카페로마" 같은 상호가 로마로 넘어가던 문제.
     낱말 첫머리에서 시작할 때만 도시명으로 본다("나트랑맛집"·"부산 카페"는 그대로 인식). */
  var WORD_CH = /[0-9a-z\u00c0-\u024f\uac00-\ud7af\u3040-\u30ff\u4e00-\u9fff]/;
  function atTokenStart(rawLow, alias) {
    var a = String(alias == null ? '' : alias).toLowerCase();
    if (!a) return false;
    var i = rawLow.indexOf(a);
    while (i >= 0) {
      if (i === 0 || !WORD_CH.test(rawLow.charAt(i - 1))) return true;
      i = rawLow.indexOf(a, i + 1);
    }
    return false;
  }
  function extPick(text) {
    var raw = String(text == null ? '' : text);
    var rawLow = raw.toLowerCase();
    var c = compactStr(raw), best = null;
    var tokens = rawLow.split(/[^0-9a-z\u00c0-\u024f\uac00-\ud7af\u3040-\u30ff\u4e00-\u9fff]+/)
      .filter(function (t) { return !!t; });
    EXT_CODES.forEach(function (k) {
      var e = EXT[k];
      (e.aliases || []).forEach(function (a) {
        var f = compactStr(a);
        if (!f) return;
        var shortLatin = /^[a-z]{1,3}$/.test(f);
        var hit = shortLatin ? tokens.indexOf(f) >= 0 : (c.indexOf(f) >= 0 && atTokenStart(rawLow, a));
        if (!hit) return;
        if (!best || f.length > best.w) best = { code: k, w: f.length, form: a };
      });
    });
    return best;
  }

  /* 해외 거점 이름을 문장에서 덜어낸다 — "Nha Trang"처럼 띄어 쓴 이름도 통째로 지운다.
     2~3글자 라틴 약칭(LA)은 낱말 경계에서만 지운다("salad" → "sad" 방지). */
  function stripExtName(text, e) {
    var out = String(text == null ? '' : text);
    (e.aliases || []).forEach(function (a) {
      var f = compactStr(a);
      var body = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      var re = /^[a-z]{1,3}$/.test(f) ? new RegExp('\\b' + body + '\\b', 'ig')
        : new RegExp(body, 'ig');
      out = out.replace(re, ' ');
    });
    out = stripRegionTokens(out, [], (e.sidoAliases || []).map(compactStr));
    return out.replace(/\s+/g, ' ').trim();
  }

  /* 해외 도시의 구(행정구) 이름 — "시부야 맛집"처럼 구 이름만으로도 그 도시로 넘어간다.
     도시 이름(도쿄·타이베이)과 함께 들어오면 그 구만 걸러 본다.
     도시를 지정하지 않았을 때는 일반명(中央区·Chinatown·소호…)을 쓰지 않는다 —
     같은 이름이 여러 도시에 있어 엉뚱한 도시로 넘어가기 때문이다. */
  function extWardPick(text, onlyCode) {
    var c = compactStr(text), best = null;
    var codes = onlyCode ? [onlyCode] : EXT_CODES;
    codes.forEach(function (k) {
      var e = EXT[k];
      (e.wards || []).forEach(function (w) {
        if (!onlyCode && w.g) return;
        (w.forms || []).forEach(function (a) {
          var f = compactStr(a);
          if (f.length < 2 || c.indexOf(f) < 0) return;
          if (!best || f.length > best.w) best = { code: k, ward: w, w: f.length, form: a };
        });
      });
    });
    return best;
  }
  function stripWardName(text, ward) {
    var out = String(text == null ? '' : text);
    (ward.forms || []).forEach(function (a) {
      var re = new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig');
      out = out.replace(re, ' ');
    });
    return out.replace(/\s+/g, ' ').trim();
  }

  /* 위조품 관련 낱말(짝퉁·이미테이션·미러급·레플리카·가품…) — 화면 추천 칩에는 절대 쓰지 않고,
     사용자가 직접 검색했을 때만 소매 매장으로 연결한다. 지역 인식에서는 이 낱말을 빼고 본다
     ('이미테이션' 안의 '미테'=Berlin Mitte 처럼 엉뚱한 지역으로 넘어가지 않게). */
  var SHOP_ALIAS_WORDS = ['짝퉁', '짝퉁가방', '이미테이션', '미러급', '미러', '레플리카', '레플리카급', '레플', '가품', '이밋', '이밋테이션', '위조품', '복제품', '카피',
    'fake', 'fakes', 'fakegoods', 'imitation', 'imitations', 'replica', 'replicas', 'knockoff', 'knockoffs', 'copy', 'highcopy', 'supercopy', 'aaa',
    'レプリカ', 'レプリカ品', 'コピー品', '仿品', '高仿', '假货', '假貨', 'hàng nhái', 'hàng fake', 'hàng giả'];
  /* ── 지하철역 이름 — "강남역"·"홍대입구역"·"서울역"(2026-12-23 제보) ──────────
     "서울 강남역"을 지역 "강남" + 검색어 "역"으로 쪼개면 강남구 전체(1.9만 곳)를 긁게 됐다.
     역 이름은 통째로 검색어로 남기고, 시·군·구 이름 뒤에 바로 '역'이 붙은 경우(강남역 → 강남구)에만
     그 구로 지역을 옮긴다. "김포공항역"의 "김포"처럼 이름 일부만 걸린 것은 지역 근거로 쓰지 않는다. */
  var STATION_SPLIT = /[\s,.!?~·・"'“”‘’()\[\]{}<>\/\\|-]+/;
  var STATION_PUNCT = /[,.!?~·・"'“”‘’()\[\]{}<>\/\\|-]+/g;
  var STATION_TAIL = /^(\d+)?(번출구|출구|앞)?$/;
  function stationTokens(text) {
    var out = [];
    String(text == null ? '' : text).split(STATION_SPLIT).forEach(function (tk) {
      var c = compactStr(tk);
      if (c.length < 2) return;
      var k = c.indexOf('역');
      if (k < 1) return;
      /* "강남역" · "강남역2번출구" · "강남역앞" 처럼 역 이름 뒤에 출구가 붙은 것까지 역 이름으로 본다. */
      if (!STATION_TAIL.test(c.slice(k + 1))) return;
      out.push({ raw: tk, c: c, base: c.slice(0, k + 1) });
    });
    return out;
  }
  function detectRegion(q) {
    var text = String(q == null ? '' : q);
    if (/짝퉁|이미테이션|미러급|레플리카|가품|위조품|복제품|レプリカ|コピー品|高仿|假货|假貨|hàng nhái|hàng fake|hàng giả|fake|imitation|replica|knockoff/i.test(text)) {
      text = text.replace(/[,.!?~·・"'“”‘’()\[\]{}]/g, ' ').split(/\s+/)
        .filter(function (w) { return w && SHOP_ALIAS_WORDS.indexOf(w.toLowerCase()) < 0; }).join(' ');
      if (!text) return null;
    }
    /* 지하철역 이름만 들어온 검색("김포공항역" 등)은 해외 도시·구 이름으로 보지 않는다 —
       페낭 조지타운의 일반 별칭 "공항"이 "김포공항역" 안에서 걸리는 오인 방지. */
    var stations = stationTokens(text);
    var stationOnly = stations.length > 0;
    if (stationOnly) {
      var restTxt = String(text).split(/\s+/).filter(function (tk) {
        var c = compactStr(tk).replace(STATION_PUNCT, '');
        if (!c) return false;
        for (var si = 0; si < stations.length; si++) { if (stations[si].c === c) return false; }
        return true;
      }).join(' ').trim();
      if (restTxt) stationOnly = false;
    }
    var ext = stationOnly ? null : extPick(text);
    var ward = stationOnly ? null : (ext ? extWardPick(text, ext.code) : extWardPick(text, null));
    if (ext) {
      var e = EXT[ext.code];
      /* "도쿄역 카페"처럼 구 이름이 도시 이름을 품고 있으면 구 이름을 먼저 덜어낸다. */
      var body = text;
      if (ward && ward.code === ext.code) body = stripWardName(body, ward.ward);
      var out = {
        code: ext.code, name: TT(e.name), sido: TT(e.sido), token: ext.form, ext: true,
        rest: stripExtName(body, e)
      };
      if (ward && ward.code === ext.code) {
        out.dong = ward.ward.dong;
        out.dongKo = ward.ward.ko;
        out.dongToken = ward.form;
      }
      return out;
    }
    if (ward) {
      var e2 = EXT[ward.code];
      return {
        code: ward.code, name: TT(e2.name), sido: TT(e2.sido), token: ward.form, ext: true,
        dong: ward.ward.dong, dongKo: ward.ward.ko, dongToken: ward.form,
        rest: stripWardName(text, ward.ward)
      };
    }
    if (!text.trim() || !NAT.manifest) return null;
    var dong = dongPick(text);
    var plainParts = [];
    String(text).split(/\s+/).forEach(function (tk) {
      if (!tk) return;
      var c = compactStr(tk).replace(STATION_PUNCT, '');
      var isSt = false;
      for (var si = 0; si < stations.length; si++) { if (stations[si].c === c) { isSt = true; break; } }
      if (!isSt) plainParts.push(c);
    });
    var plain = plainParts.join('');
    var hits = [];
    (NAT.manifest.sido || []).forEach(function (sd) {
      (sd.sigungu || []).forEach(function (sg) {
        sgForms(sg.name).forEach(function (f) {
          var form = compactStr(f.form);
          if (form.length < 2) return;
          var inPlain = plain.indexOf(form) >= 0;
          var stHit = null;
          if (!inPlain) {
            for (var si = 0; si < stations.length; si++) {
              if (stations[si].base === form + '역') { stHit = stations[si]; break; }
            }
          }
          if (!inPlain && !stHit) return;
          hits.push({ code: sg.code, name: sg.name, sido: sd.name, form: f.form, w: f.w, station: stHit ? stHit.raw : '' });
        });
      });
    });
    /* 동 이름이 확실한 토큰으로 들어왔는데 시·군·구 이름이 그 동 이름 안에서만 걸린 경우
       (예: "성남동" 안의 "성남")에는 그 시·군·구 후보를 버린다 — 엉뚱한 지역으로 넘어가지 않게. */
    if (dong && dong.tier >= 2) {
      var dc = compactStr(dong.name);
      hits = hits.filter(function (h) { return compactStr(h.form) === dc || dc.indexOf(compactStr(h.form)) < 0; });
    }
    if (!hits.length) return dongOnly(dong, text);
    /* 가장 구체적인(긴) 이름이 이긴다. 같은 무게로 서로 다른 지역이 걸리면(예: 중구)
       시·도 이름이 함께 있는지로 가리고, 그래도 모호하면 지역을 바꾸지 않는다. */
    hits.sort(function (a, b) { return (b.w - a.w) || (b.form.length - a.form.length); });
    var top = hits.filter(function (h) { return h.w === hits[0].w; });
    var codes = [];
    top.forEach(function (h) { if (codes.indexOf(h.code) < 0) codes.push(h.code); });
    var pick = top[0];
    if (codes.length > 1) {
      var sd = sidoOf(text);
      var narrowed = top.filter(function (h) { return h.sido === sd; });
      if (!narrowed.length) return { code: '', rest: text, token: pick.form, ambiguous: true, names: top.map(function (h) { return h.name; }) };
      pick = narrowed[0];
    }
    /* 지역명 토큰을 덜어낸다 — "용인시 기흥구 보라동 맛집"처럼 시·군·구를 나눠 쓴 경우까지
       ("용인시", "기흥구") 지운다. */
    var forms = [];
    String(pick.name).split(/\s+/).forEach(function (p) {
      if (p && forms.indexOf(p) < 0) forms.push(p);
    });
    if (forms.indexOf(pick.form) < 0) forms.push(pick.form);
    var side = sidoForms(pick.sido).map(function (f) { return compactStr(f.form); });
    /* 역 이름은 검색어에서 통째로 남긴다 — "서울 강남역" → 지역 강남구 · 검색어 "강남역". */
    var protect = stations.map(function (st) { return st.c; });
    var out = {
      code: pick.code, name: pick.name, sido: pick.sido,
      token: pick.station ? pick.station : pick.form,
      rest: stripRegionTokens(text, forms.map(compactStr), side, protect)
    };
    if (pick.station) out.station = true;
    /* 같은 문장에 그 시·군·구에 속한 동 이름도 있으면 행정동 필터까지 함께 건다
       ("강남구 역삼동 맛집", "용인시 기흥구 보라동 맛집"). */
    if (dong && dong.codes.indexOf(pick.code) >= 0) {
      out.dong = dong.name;
      out.dongToken = dong.token;
      out.rest = stripDongTokens(out.rest, dong);
    }
    return out;
  }

  /* 시·군·구 이름이 없고 동 이름만 있는 경우 */
  function dongOnly(dong, text) {
    if (!dong) return null;
    if (dong.codes.length === 1) {
      var meta = (DONG.idx.r || {})[dong.codes[0]] || [];
      return {
        code: dong.codes[0], name: meta[1] || '', sido: meta[0] || '',
        token: dong.token, dongToken: dong.token, dong: dong.name, byDong: true,
        rest: stripDongTokens(text, dong)
      };
    }
    /* 여러 시·군·구에 있는 동명(중앙동·신사동…) — 지금 보고 있는 지역에 그 동이 있으면
       지역은 그대로 두고 동 필터만 건다. 없으면 섣불리 바꾸지 않는다(모호성 방지). */
    var cur = resolveKey(state.active);
    if (cur && dong.codes.indexOf(cur) >= 0) {
      var rr = REGIONS[cur] || {};
      return {
        code: cur, name: (rr.short && rr.short[0]) || '', sido: (rr.sido && rr.sido[0]) || '',
        token: dong.token, dongToken: dong.token, dong: dong.name, byDong: true, shared: true,
        rest: stripDongTokens(text, dong)
      };
    }
    return {
      code: '', rest: text, token: dong.token, dong: '', ambiguous: true,
      names: dong.codes.map(function (c) {
        var m = (DONG.idx.r || {})[c] || [];
        var nm = (m[1] || c);
        return (m[0] && m[0] !== nm) ? (m[0] + ' ' + nm) : nm;
      })
    };
  }

  /* 동 이름만 덜어낸다 — "보라동 맛집" → "맛집", "보라동에서 맛집" → "맛집". */
  function stripDongTokens(text, dong) {
    var name = compactStr(dong && dong.name);
    if (!name) return String(text == null ? '' : text).trim();
    var out = [];
    String(text == null ? '' : text).split(/\s+/).forEach(function (tk) {
      if (!tk) return;
      var c = compactStr(tk);
      if (c.indexOf(name) < 0) { out.push(tk); return; }
      c = c.split(name).join('');
      if (!c || DONG_JOSA.indexOf(c) >= 0) return;
      out.push(c);
    });
    return out.join(' ').trim();
  }
  /* 지역명 토큰만 덜어낸다 — "서울식당"처럼 다른 낱말 안에 든 시·도 이름은 건드리지 않는다. */
  function stripRegionTokens(text, forms, sideForms, protect) {
    var out = [];
    String(text == null ? '' : text).split(/\s+/).forEach(function (tk) {
      if (!tk) return;
      var c = compactStr(tk), changed = false;
      /* 지하철역 이름(강남역 등)은 지역명으로 쪼개지 않고 그대로 둔다. */
      if (protect && protect.length && protect.indexOf(c.replace(STATION_PUNCT, '')) >= 0) { out.push(tk); return; }
      forms.forEach(function (f) { if (f && c.indexOf(f) >= 0) { c = c.split(f).join(''); changed = true; } });
      sideForms.forEach(function (f) { if (f && c.indexOf(f) === 0) { c = c.slice(f.length); changed = true; } });
      if (!c) return;
      out.push(changed ? c : tk);
    });
    return out.join(' ').trim();
  }

  /* ---------------- matching ---------------- */
  /* 여러 낱말로 된 업종말(베트남어 cà phê·quán ăn, 영어 hot stone…)은 낱말로 쪼개지기 전에
     한 덩어리로 붙여 둔다 — 쪼개지면 사전에 없는 낱말이 되어 업종 조건이 걸리지 않는다. */
  var PHRASE = [
    [/cà\s+phê/g, 'càphê'], [/quán\s+ăn/g, 'quánăn'], [/nhà\s+hàng/g, 'nhàhàng'],
    [/coffee\s+shops?/g, 'coffeeshop'], [/hot\s+stone/g, 'hotstone'],
    [/이용\s*[·\/]\s*미용/g, '이용미용'], [/\bwellness\b/g, 'wellness'],
    /* 2026-12-19 — 지역 트렌드 칩·쇼핑 검색용 구(句) 표기 */
    [/night\s*market|nightmarket/g, 'nightmarket'], [/night\s*bazaar/g, 'nightmarket'],
    [/egg\s*coffee/g, 'eggcoffee'], [/bubble\s*tea/g, 'bubbletea'], [/beef\s*noodle(\s*soup)?/g, 'beefnoodle'],
    [/pad\s*thái|pad\s*thai/g, 'padthai'], [/dim\s*sum/g, 'dimsum'], [/thai\s*massage/g, '타이마사지'],
    [/massage\s+thái/g, '타이마사지'], [/spa\s+địa\s+phương/g, 'spa'], [/suối\s+nước\s+nóng/g, 'onsen'],
    [/chợ\s+đêm/g, 'chợđêm'], [/hải\s+sản/g, 'hảisản'], [/quà\s+lưu\s+niệm/g, 'quàlưuniệm'],
    [/mây\s+tre/g, 'rattan'], [/tráng\s+miệng/g, 'trángmiệng'], [/trà\s+sữa/g, 'tràsữa'],
    [/mì\s+bò/g, 'mìbò'], [/mua\s+sắm/g, 'muasam'], [/nhà\s+thuốc/g, 'nhàthuốc'],
    [/thai\s+food/g, '태국요리'], [/món\s+thái|ẩm\s+thực\s+thái/g, '태국요리'],
    [/món\s+địa\s+phương/g, 'quánăn'], [/bữa\s+ăn\s+gia\s+đình/g, '가족모임'],
    [/가족\s*[·\/]\s*단체/g, '가족모임'], [/family\s*[·&\/]\s*groups?/g, 'familydining'],
    [/shopping\s+mall/g, 'shoppingmall'], [/department\s+store/g, 'departmentstore'],
    [/duty\s+free/g, 'dutyfree'], [/souvenir\s+shop/g, 'souvenirshop'], [/gift\s*shop/g, 'giftshop'],
    [/drug\s*store/g, 'drugstore'], [/sky\s*bar/g, 'skybar']
  ];
  /* 흔한 오타·구어 표기를 사전 낱말로 되돌린다(마시사지·맛사지→마사지, masage→massage). */
  var TYPO = {
    '마시사지': '마사지', '마시지': '마사지', '마사쥐': '마사지', '맛사지': '마사지', '마싸지': '마사지',
    '마사지이': '마사지', '마사지방': '마사지', '마사지샵': '마사지', '마사지숍': '마사지', '마싸쥐': '마사지',
    '스빠': '스파', '스파샵': '스파', '스파숍': '스파', '스파아': '스파',
    'masage': 'massage', 'masssage': 'massage', 'massge': 'massage', 'mssage': 'massage', 'masaje': 'massage',
    'spaa': 'spa', 'масаж': 'массаж', 'マサージ': 'マッサージ'
  };
  /* 토큰 끝의 조사(마사지를·스파에서·카페가)를 떼어 사전 낱말로 맞춘다 —
     뗀 낱말이 사전(STOP·SYN)에 실제로 있을 때만 바꾸므로 다른 낱말은 건드리지 않는다. */
  var JOSA = ['에서는', '에서도', '에서', '에게', '한테', '으로', '부터', '까지', '이랑', '이나', '하고', '보다', '처럼', '로', '을', '를', '이', '가', '은', '는', '의', '에', '도', '만', '와', '과'];
  function dictHas(t) {
    if (STOP.indexOf(t) >= 0) return true;
    for (var i = 0; i < SYN.length; i++) { if (SYN[i].match.indexOf(t) >= 0) return true; }
    return false;
  }
  function canon(w) {
    if (TYPO[w]) return TYPO[w];
    for (var i = 0; i < JOSA.length; i++) {
      var j = JOSA[i];
      if (w.length <= j.length) continue;
      if (w.slice(-j.length) !== j) continue;
      var b = w.slice(0, -j.length);
      if (TYPO[b]) return TYPO[b];
      if (dictHas(b)) return b;
    }
    return w;
  }
  function terms(q) {
    var low = String(q || '');
    if (low.normalize) low = low.normalize('NFC');
    low = low.toLowerCase();
    PHRASE.forEach(function (r) { low = low.replace(r[0], r[1]); });
    low = low.replace(/[,.!?~·・"'“”‘’()\[\]{}]/g, ' ');
    var raw = low.split(/\s+/);
    var out = [];
    raw.forEach(function (w) {
      if (!w || w.length < 1) return;
      w = canon(w);
      if (STOP.indexOf(w) >= 0) return;
      if (out.indexOf(w) < 0) out.push(w);
    });
    return out;
  }
  /* 라틴 낱말의 복수형(restaurants·cafes·shops)을 업종 사전에 맞춰 준다.
     정확히 맞는 낱말이 없을 때만 시도하므로 기존 한국어 검색 결과는 바뀌지 않는다. */
  function stemLatin(t) {
    var out = [];
    if (!/^[a-z][a-z'-]*$/.test(t)) return out;
    if (/ies$/.test(t)) out.push(t.slice(0, -3) + 'y');
    if (/es$/.test(t)) out.push(t.slice(0, -2));
    if (/s$/.test(t) && !/ss$/.test(t)) out.push(t.slice(0, -1));
    return out;
  }
  function tokenTest(t) {
    var rules = SYN.filter(function (r) { return r.match.indexOf(t) >= 0; });
    /* 동의어 그룹 — t 가 속한 그룹의 모든 낱말이 쓰는 업종 규칙을 함께 모은다.
       (예: 「마사지」 → 스파·마사지·뷰티·웰니스·이용미용 규칙 전부, 「음식점」 → 식당·맛집 규칙) */
    var groups = SYN_GROUP_OF[t];
    if (groups) {
      var selfHair = rules.some(function (r) { return !!r.hair; });
      var words = [];
      groups.forEach(function (gi) { words = words.concat(SYN_GROUP_DEFS[gi]); });
      words.forEach(function (w) {
        SYN.forEach(function (r) {
          if (r.match.indexOf(w) < 0 || rules.indexOf(r) >= 0) return;
          if (r.hair && !selfHair) return;   /* 「마사지」가 미용실·헤어 규칙까지 끌어오면 안 된다 */
          rules.push(r);
        });
      });
    }
    if (rules.length) return rules;
    var stems = stemLatin(t);
    for (var i = 0; i < stems.length; i++) {
      var r2 = SYN.filter(function (r) { return r.match.indexOf(stems[i]) >= 0; });
      if (r2.length) return r2;
    }
    return null;
  }
  function itemTextHit(it, t) {
    if (it.s.indexOf(t) >= 0) return true;
    var c = compactQ(t);
    return !!c && String(it.sc || '').indexOf(c) >= 0;
  }
  /* 검색어·상호를 공백·구두점 없이 비교할 때 쓰는 형태 ("Yen Spa" ↔ "Yenspa", "Yen's" ↔ "Yens"). */
  function compactQ(t) { return String(t == null ? '' : t).toLowerCase().replace(/[\s'’"“”`&.,·\-_/\\]+/g, ''); }
  /* 한글↔영문/베트남어 음차(간단) — "하바나"로 Havana 매장을 지역 목록에서도 찾게 한다(2026-12-22).
     서버(kamf-translit.js)의 전체 규칙 중 대표 예시 사전 + 한글 로마자 근사를 축약해 둔다. */
  var TRANSLIT_DICT = {
    '하바나': ['havana'], '쉐라톤': ['sheraton'], '셰라톤': ['sheraton'],
    '인터컨티넨탈': ['intercontinental'], '인터콘티넨탈': ['intercontinental'],
    '빈펄': ['vinpearl'], '빈펄랜드': ['vinpearlland'], '빈원더스': ['vinwonders'],
    '안토이': ['anthoi', 'antoi'], '콩카페': ['congcaphe', 'kongkape'],
    '나트랑': ['nhatrang'], '냐짱': ['nhatrang'], '다낭': ['danang'], '하노이': ['hanoi'],
    '호치민': ['hochiminh'], '푸꾸옥': ['phuquoc'], '달랏': ['dalat'], '호이안': ['hoian'],
    '하롱': ['halong'], '롱비치': ['longbeach'], '하이랜드': ['highlands'],
    '메리어트': ['marriott'], '힐튼': ['hilton'], '하얏트': ['hyatt'], '노보텔': ['novotel'],
    '소피텔': ['sofitel'], '풀만': ['pullman'], '리젠시': ['regency'], '웨스틴': ['westin'],
    '스타벅스': ['starbucks'], '맥도날드': ['mcdonalds'], '버거킹': ['burgerking'],
    '롯데': ['lotte'], '롯데마트': ['lottemart'], '이마트': ['emart'], '빅씨': ['bigc'],
    '세븐일레븐': ['seveneleven'], '써클케이': ['circlek'], '하이랜드커피': ['highlandscoffee'],
    '쯔엉응우옌': ['trungnguyen'], '네이버': ['naver'], '카카오': ['kakao'], '삼성': ['samsung'],
    '현대': ['hyundai'], '기아': ['kia'], '포스코': ['posco']
  };
  var TR_CHO = ['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'];
  var TR_JUNG = ['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'];
  var TR_JONG = ['','k','k','k','n','n','n','t','l','k','m','p','l','l','p','l','m','p','p','t','t','ng','t','t','k','t','p','h'];
  function translitRomanize(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var code = s.charCodeAt(i);
      if (code >= 0xac00 && code <= 0xd7a3) {
        var idx = code - 0xac00;
        var c = TR_CHO[Math.floor(idx / 588)] || '';
        if (c === 'r' && out.length) c = 'l';
        out += c + (TR_JUNG[Math.floor((idx % 588) / 28)] || '') + (TR_JONG[idx % 28] || '');
      }
    }
    return out;
  }
  var TRANSLIT_CACHE = {};
  function translitVariants(t) {
    var key = String(t || '');
    if (TRANSLIT_CACHE[key]) return TRANSLIT_CACHE[key];
    var out = [];
    if (TRANSLIT_DICT[key]) out = out.concat(TRANSLIT_DICT[key]);
    if (/[가-힣]/.test(key)) {
      var r = translitRomanize(key);
      if (r && r.length >= 2 && out.indexOf(r) < 0) out.push(r);
    }
    TRANSLIT_CACHE[key] = out;
    return out;
  }
  function translitNameHit(it, t) {
    var nm = String(it.name || '').toLowerCase();
    if (!/[a-z]/.test(nm)) return false;
    var vs = translitVariants(t);
    if (!vs.length) return false;
    var compactNm = String(it.ns || nm).replace(/[^a-z0-9]/g, '');
    for (var i = 0; i < vs.length; i++) {
      if (nm.indexOf(vs[i]) >= 0 || (compactNm && compactNm.indexOf(vs[i]) >= 0)) return true;
    }
    return false;
  }
  function nameHit(it, t) {
    var nm = String(it.name || '').toLowerCase();
    if (nm.indexOf(t) >= 0) return true;
    var c = compactQ(t);
    if (!!c && !!it.ns && it.ns.indexOf(c) >= 0) return true;
    if (!!c && it.nsf) {
      var cf = c;
      try { cf = compactQ(String(t).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')); } catch (e) {}
      if (cf && it.nsf.indexOf(cf) >= 0) return true;
    }
    return /[가-힣]/.test(t) ? translitNameHit(it, t) : false;
  }

  function ruleHit(it, rules) {
    if (!rules) return false;
    for (var r = 0; r < rules.length; r++) { if (rules[r].test(it)) return true; }
    return false;
  }

  /* 한 단어가 매장과 얼마나 맞는지(0이면 불일치).
     업종 단어(카페·약국·치킨…)는 **업종 일치를 상호 부분 일치보다 위에** 둔다 —
     상호에만 같은 글자가 든 다른 업종(카페114 광고대행업 등)이 카페보다 위로 올라오던 문제를 막는다.
     업종이 다른 상호 일치는 1점으로 낮추고 compute()가 목록·지도·집계에서 분리한다. */
  function termScore(it, t, rules) {
    var nm = String(it.name || '').toLowerCase();
    var cs = String(it.catS || '').toLowerCase(), cm = String(it.catM || '').toLowerCase();
    var nameOk = nameHit(it, t);
    if (rules) {
      if (ruleHit(it, rules)) {
        /* 스터디카페·만화카페·키즈카페처럼 '카페'가 붙은 다른 성격의 업종은 실제 카페보다 아래에 둔다. */
        var weak = /스터디|독서실|만화|PC방|키즈|아이스크림/.test(String(it.catS || ''));
        return nameOk ? (weak ? 8 : 12) : (weak ? 6 : 10);
      }
      if (cs.indexOf(t) >= 0 || cm.indexOf(t) >= 0) return 9;           /* 업종명에 그 글자가 든 경우 */
      if (nm === t || (it.ns && it.ns === compactQ(t))) return 5;       /* 이름이 정확히 같은 다른 업종 — 직접 조회 */
      if (nameOk) return 1;                                            /* 상호에만 든 다른 업종 — 하위 분리 */
      if (String(it.dong || '').toLowerCase().indexOf(t) >= 0) return 3;
      if (String(it.addr || '').toLowerCase().indexOf(t) >= 0) return 1;
      return 0;
    }
    if (nm === t || (it.ns && it.ns === compactQ(t))) return 9;
    if (nm.indexOf(t) === 0) return 6;
    if (nameOk) return 4;
    if (cs.indexOf(t) >= 0) return 3;
    if (cm.indexOf(t) >= 0) return 2;
    if (String(it.dong || '').toLowerCase().indexOf(t) >= 0) return 3;
    if (String(it.addr || '').toLowerCase().indexOf(t) >= 0) return 1;
    return 0;
  }

  /* ── 기본 첫 화면 정렬 (2026-12-22) ─────────────────────────────
     이름(숫자→알파벳)순으로 앞 20곳을 그대로 보여 주면 '1001' 같은 숫자 상호 소형 점포가 1등이 된다.
     검색어·업종·동·동행 조건이 없는 기본 화면(지역 전체)에서만 아래 랜드마크+거리 가중 정렬을 쓴다.
     · 현위치 좌표가 있으면  점수 = 랜드마크 가중치 − 거리(m)/100
       (같은 반경 안에서는 약국·소형 점포보다 호텔·큰 건물·랜드마크가 먼저, 가까울수록 위로)
     · 좌표가 없으면        점수 = 랜드마크 가중치 (호텔·큰 건물·주요 업종 우선, 숫자 상호는 뒤로)
     검색어·업종 필터가 걸리면 기존 관련도·3사 종합 점수 정렬을 그대로 쓴다. */
  var LANDMARK_NAME_RE = /(hotel|resort|khách sạn|khach san|mall|plaza|center|centre|complex|tower|market|chợ|museum|bảo tàng|pagoda|chùa|church|cathedral|hospital|bệnh viện|university|station|airport|sân bay|bridge|beach|bãi biển|island|vinpearl|vincom|havana|호텔|리조트|백화점|쇼핑몰|시장|병원|박물관|미술관|공원|터미널|성당|교회|사찰|관광)/i;
  function landmarkWeight(it) {
    if (it._lw != null) return it._lw;
    var w = 0, cs = String(it.catS || '') + ' ' + String(it.catM || ''), nm = String(it.name || ''), id = String(it.id || '');
    if (/호텔|리조트/.test(cs) || it.tour === 'hotel') w += 30;
    else if (/게스트하우스|호스텔|모텔|여관|아파트먼트/.test(cs)) w += 10;
    else if (/숙박/.test(cs)) w += 8;
    if (/백화점|쇼핑몰|대형마트|할인점|면세점|아울렛/.test(cs)) w += 24;
    if (/관광|박물관|미술관|사적지|유원지|공원|터미널|기차역|공항|경기장|극장/.test(cs)) w += 16;
    if (/병원/.test(cs) && !/동물/.test(cs)) w += 12;
    if (/약국/.test(cs)) w -= 10;
    if (/편의점/.test(cs)) w -= 6;
    if (/카페|비알코올/.test(cs)) w += 5;
    else if (it.catL === '음식') w += 5;
    if (id.indexOf('osm:way/') === 0) w += 14;
    else if (id.indexOf('osm:relation/') === 0) w += 18;
    if (LANDMARK_NAME_RE.test(nm)) w += 10;
    if (/^\s*\d/.test(nm)) w -= 12;   /* '1001'·'1975 - …' 처럼 숫자로 시작하는 소형 상호 */
    /* 2026-12-22 의장 지시 — 검증된 매장(진짜 Google place_id) 우선.
       기본 첫 화면 추천에서 구글 place_id 로 검증된 매장과 랜드마크를 앞으로 올려
       “동네 소형 점포”가 먼저 뜨는 체감을 없앤다. (거리 가중 0.9·exp(−d/1000) 를 넘도록 충분히 크게) */
    if (googlePlaceId(it)) w += 45;
    it._lw = w;
    return w;
  }
  /* 현위치 좌표 — index.html 의 KAMF_GEO_STATE(GPS·IP) 또는 app.js 가 잡은 GPS(KAMF_USER_COORD).
     좌표가 현재 지역 경계 밖이면(다른 지역을 보고 있을 때) 거리 계산에 쓰지 않는다. */
  function userCoord() {
    var c = null;
    try {
      var u = window.KAMF_USER_COORD;
      if (u && isFinite(Number(u.lat)) && isFinite(Number(u.lng)) && Math.abs(u.lat) <= 90 && Math.abs(u.lng) <= 180 && !(Number(u.lat) === 0 && Number(u.lng) === 0)) c = { lat: Number(u.lat), lng: Number(u.lng) };
      if (!c) {
        var st = window.KAMF_GEO_STATE;
        if (st && st.lat != null && st.lng != null && isFinite(Number(st.lat)) && isFinite(Number(st.lng)) && Math.abs(st.lat) <= 90 && Math.abs(st.lng) <= 180 && !(Number(st.lat) === 0 && Number(st.lng) === 0)) c = { lat: Number(st.lat), lng: Number(st.lng) };
      }
    } catch (e) { c = null; }
    if (!c) return null;
    var b = state.bounds;
    if (b && b.length === 2) {
      var lat0 = Math.min(b[0][0], b[1][0]) - 0.4, lat1 = Math.max(b[0][0], b[1][0]) + 0.4;
      var lng0 = Math.min(b[0][1], b[1][1]) - 0.4, lng1 = Math.max(b[0][1], b[1][1]) + 0.4;
      if (c.lat < lat0 || c.lat > lat1 || c.lng < lng0 || c.lng > lng1) return null;
    }
    return c;
  }
  function cityTokens() {
    var out = [], seen = {};
    try {
      for (var i = 0; i < 2; i++) {
        String(RN(state.active, i) || '').split(/\s+/).forEach(function (t) {
          t = t.trim(); if (t.length >= 3 && !seen[t.toLowerCase()]) { seen[t.toLowerCase()] = 1; out.push(t.toLowerCase()); }
        });
      }
    } catch (e) {}
    return out;
  }
  function defaultRank(it, coord, city) {
    var w = landmarkWeight(it);
    if (city && city.length) {
      var nm = String(it.name || '').toLowerCase();
      for (var i = 0; i < city.length; i++) if (nm.indexOf(city[i]) >= 0) { w += 6; break; }
    }
    if (coord) {
      var plat = Number(it.lat), plng = Number(it.lng);
      if (isFinite(plat) && isFinite(plng)) {
        var dm = Math.hypot((plat - coord.lat) * 111320, (plng - coord.lng) * 111320 * Math.cos(plat * Math.PI / 180));
        w -= dm / 100;
      } else {
        w -= 1000;
      }
    }
    return w;
  }

  /* 번호·주소만 있는 이름(40 · 77 Hoàng Diệu · 43 Phước Huệ)은 OSM에 주소가 상호 자리에 들어온 레코드다.
     점수가 같을 때 이름 알파벳순으로만 줄 세우면 숫자 이름이 카페·패스트푸드 목록 맨 위로 올라온다(2026-12-22 제보).
     같은 관련도 안에서는 실제 상호가 있는 매장을 먼저 보여 준다. */
  function addrLikeName(name) {
    var n = String(name || '').trim();
    if (!n) return true;
    if (/^\d+[A-Za-z]?$/.test(n)) return true;
    return /^\d+[A-Za-z]?\s+[\p{L}]+(?:\s+[\p{L}]+){0,2}$/u.test(n);
  }

  /* ── P0-1 재정렬 1함수 (2026-12-22 의장 지시 · research §3-5 · §11) ─────────────
     score = wr·rel + wd·exp(−dist/1000) + wp·log1p(reviews)
     · rel      검색어 관련도(0~1.2) — 첫 화면은 랜드마크·대표성, 검색은 termScore 정규화
     · dist     현위치(없으면 도시 중심)까지 직선거리(m)
     · reviews  확인된 리뷰 수(묶음 분석 캐시에 있는 값만 — 없는 값은 0, 지어내지 않음)
     라운드 로빈으로 카테고리당 상위 cap(3)곳 · 같은 브랜드 1곳만 앞줄에 두고, 나머지는 점수순으로 강등한다.
     이름순 정렬은 더 이상 쓰지 않는다 — 이름·전화번호 검색어는 termScore 가 rel 로 반영한다.
     '호텔'처럼 카테고리를 명시하면 그 카테고리 안에서만 돌기 때문에 cap 이 사실상 풀린다. */
  var RR_WR = 1.0, RR_WD = 0.9, RR_WP = 0.08, RR_K = 20, RR_CAT_CAP = 3, RR_BRAND_CAP = 1;
  var HOME_RADIUS_M = 3000;
  var HOME_LANDMARK_RE = /(mall|plaza|tower|market|chợ|museum|bảo tàng|pagoda|chùa|church|cathedral|station|airport|sân bay|bridge|island|vinpearl|vincom|백화점|쇼핑몰|시장|박물관|미술관|공원|터미널|성당|교회|사찰|사원|광장|square|관광|명소|夜市)/i;
  function homeBucket(it) {
    var cs = String(it.catS || '') + ' ' + String(it.catM || '');
    var nm = String(it.name || '');
    if (it.catL !== '숙박' && !HANGUK_TEST(it) && HOME_LANDMARK_RE.test(nm)) return 'landmark';
    if (it.catL === '숙박') return 'stay';
    if (/카페|비알코올/.test(cs)) return 'cafe';
    if (it.catL === '음식') return 'food';
    if (it.catL === '소매' || it.catL === '예술·스포츠') return 'shop';
    return 'service';
  }
  function homeCenter(coord) {
    if (coord) return coord;
    var c = state.meta && state.meta.center;
    if (c && c.length === 2 && isFinite(Number(c[0])) && isFinite(Number(c[1]))) return { lat: Number(c[0]), lng: Number(c[1]) };
    if (state.bounds && state.bounds.length === 2) return { lat: (state.bounds[0][0] + state.bounds[1][0]) / 2, lng: (state.bounds[0][1] + state.bounds[1][1]) / 2 };
    return null;
  }
  function homeDistM(it, c) {
    var lat = Number(it.lat), lng = Number(it.lng);
    if (!c || !isFinite(lat) || !isFinite(lng)) return Infinity;
    return Math.hypot((lat - c.lat) * 111320, (lng - c.lng) * 111320 * Math.cos(lat * Math.PI / 180));
  }
  function rrScore(it) {
    var rel = (it._rel != null) ? it._rel : 1;
    var dist = (it._dist != null && isFinite(it._dist)) ? it._dist : 0;
    var rev = (it._rev != null && isFinite(it._rev)) ? it._rev : 0;
    return RR_WR * rel + RR_WD * Math.exp(-dist / 1000) + RR_WP * Math.log(1 + rev);
  }
  /* 같은 브랜드·체인 1곳만 앞줄에 — 괄호 지점명·부호를 떼고 첫 낱말(짧으면 두 낱말)을 브랜드 키로 본다. */
  function brandKeyOf(name) {
    var s = String(name || '').toLowerCase().replace(/[\(\[（【].*?[\)\]）】]/g, ' ').replace(/['’`".,!?&·\/-]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!s) return '';
    var t = s.split(' ');
    return t[0].length >= 4 ? t[0] : t.slice(0, 2).join(' ');
  }
  /* 리뷰 수(홍보 가중) — 묶음 분석 캐시(RATE_MEM)에 실제로 받은 값만. 없으면 0. */
  function rrItemReviews(it) {
    try {
      var e = RATE_MEM[rateKey({ id: it.id, name: it.name, address: it.addr || '' })];
      if (!e || !e.data || !e.at || (Date.now() - e.at) >= RATE_TTL) return 0;
      var sc = kamfScore(e.data);
      if (sc && sc.single && sc.single.reviews) return Number(sc.single.reviews) || 0;
      if (sc && sc.reviews) return Number(sc.reviews) || 0;
    } catch (err) {}
    return 0;
  }
  /* 다시 세우기 — 라운드 로빈: 1라운드에 각 카테고리 1등끼리 점수순, 2라운드에 2등끼리…
     상위 K(20) 안에서는 카테고리당 catCap(3)곳(cap 에 닿으면 그 뒤로는 한 칸씩 늘려감) ·
     같은 브랜드 1곳(RR_BRAND_CAP) · 해외 맛집 브라우즈면 한식은 상위 10곳 중 koCap곳까지.
     상한에 밀린 나머지는 지우지 않고 계속 라운드 로빈으로 뒤에 붙인다(강등). */
  function rerankPois(list, opts) {
    opts = opts || {};
    var K = opts.K || RR_K;
    var catCap = opts.catCap || RR_CAT_CAP;
    var koCap = opts.koCap || 0;
    var bucket = opts.bucket || homeBucket;
    var scored = (list || []).slice();
    scored.forEach(function (x) { x._rr = rrScore(x); });
    scored.sort(function (a, b) { return (b._rr - a._rr) || String(a.name).localeCompare(String(b.name), 'ko'); });
    var buckets = {};
    scored.forEach(function (x) { var c = bucket(x); x._rrCat = c; (buckets[c] || (buckets[c] = [])).push(x); });
    var cats = Object.keys(buckets);
    /* 버킷별 커서 — 매 라운드 버킷을 처음부터 다시 훑으면 결과가 많을 때(강남구 6.7만 곳) O(n²)이 된다.
       2026-12-23 — "역" 한 글자로 1.9만 곳이 걸리자 재정렬에서만 33초 멈춰 섰다. 커서로 한 번만 지나게 한다. */
    var cur = {};
    cats.forEach(function (c) { cur[c] = 0; });
    var catCount = {}, brandCount = {}, picked = [], pickedIds = {}, koInTop = 0;
    for (var round = 0; picked.length < scored.length; round++) {
      var capNow = catCap + Math.max(0, round - catCap + 1);
      var capOn = picked.length < K;
      var heads = [];
      cats.forEach(function (c) {
        if (capOn && (catCount[c] || 0) >= capNow) return;
        var arr = buckets[c];
        var i = cur[c] || 0;
        for (; i < arr.length; i++) {
          var x = arr[i];
          if (pickedIds[x.id]) continue;
          if (capOn) {
            var bk = brandKeyOf(x.name);
            if (bk && (brandCount[bk] || 0) >= RR_BRAND_CAP) continue;
          }
          /* 해외 맛집 브라우즈 — 한식은 상위 10곳 중 koCap곳까지만 (명시 '한식' 검색은 koCap 없음) */
          if (koCap && picked.length < 10 && HANGUK_TEST(x) && koInTop >= koCap) continue;
          heads.push(x);
          break;
        }
        cur[c] = i;
      });
      if (!heads.length) break;
      heads.sort(function (a, b) { return b._rr - a._rr; });
      var progressed = false;
      for (var j = 0; j < heads.length && picked.length < scored.length; j++) {
        var y = heads[j];
        if (pickedIds[y.id]) continue;
        picked.push(y); pickedIds[y.id] = 1; progressed = true;
        catCount[y._rrCat] = (catCount[y._rrCat] || 0) + 1;
        var bk2 = brandKeyOf(y.name);
        if (bk2) brandCount[bk2] = (brandCount[bk2] || 0) + 1;
        if (HANGUK_TEST(y)) koInTop++;
      }
      if (!progressed) break;
    }
    var rest = scored.filter(function (x) { return !pickedIds[x.id]; });
    return picked.concat(rest);
  }

  /* ── P0-4 기준점 카드 — 현위치 500m(없으면 2km) 안 대표 랜드마크 1곳 '📍 ○○ 근처' ──
     data/landmarks.json(places-search 실측에서 선별한 랜드마크)에서 importance(리뷰 수 n) 순.
     호텔·약국·술집(club)은 기준점에서 뺀다. */
  var LMK_BY_REGION = null;
  var LMK_EXCLUDE_K = { club: 1 };
  function ensureLandmarks() {
    if (LMK_BY_REGION !== null) return;
    LMK_BY_REGION = {};
    try {
      fetch('data/landmarks.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        var regs = (j && j.regions) || {};
        Object.keys(regs).forEach(function (k) { LMK_BY_REGION[k] = (regs[k] && regs[k].items) || []; });
        if (state.items) { try { paint(); } catch (e) {} }
      }, function () {});
    } catch (e) {}
  }
  /* P0-2 categories.json — 칩→카테고리 ID · OSM/Overture/Google/Kakao 코드 · 5개 언어 라벨 1파일. */
  var CATEGORIES = null;
  function ensureCategories() {
    if (CATEGORIES !== null) return;
    CATEGORIES = {};
    try {
      fetch('data/categories.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (j && j.categories) CATEGORIES = j;
      }, function () {});
    } catch (e) {}
  }
  function anchorLandmark() {
    if (!LMK_BY_REGION) { ensureLandmarks(); return null; }
    var items = LMK_BY_REGION[state.active] || [];
    if (!items.length) return null;
    var c = homeCenter(userCoord());
    if (!c) return null;
    var pool = items.filter(function (it) {
      if (LMK_EXCLUDE_K[it.k]) return false;
      var nm = String(it.ko || it.en || it.name || '').toLowerCase();
      if (/호텔|hotel|약국|pharmacy|nhà thuốc/.test(nm)) return false;
      return isFinite(Number(it.lat)) && isFinite(Number(it.lng));
    });
    if (!pool.length) return null;
    function pick(maxD) {
      var cands = pool.map(function (it) {
        return { it: it, d: homeDistM({ lat: Number(it.lat), lng: Number(it.lng) }, c) };
      }).filter(function (x) { return x.d <= maxD; });
      if (!cands.length) return null;
      cands.sort(function (a, b) { return (Number(b.it.n || 0) - Number(a.it.n || 0)) || (a.d - b.d); });
      return cands[0];
    }
    return pick(500) || pick(2000);
  }
  function anchorLandmarkHtml() {
    var an = anchorLandmark();
    if (!an) return '';
    var it = an.it;
    var nm = (curLang() === 'ko' ? (it.ko || it.en || it.name) : (it.en || it.ko || it.name)) || '';
    var dTxt = an.d < 1000 ? (Math.round(an.d / 10) * 10) + 'm' : (Math.round(an.d / 100) / 10) + 'km';
    return '<div class="ik-anchor" role="note" data-ikanchor="' + esc(it.id || '') + '">' +
      '<span class="ik-anchor-ico" aria-hidden="true">📍</span>' +
      '<span class="ik-anchor-tx"><b>' + esc(TT(['{n} 근처', 'Near {n}', 'Gần {n}', '{n} 付近', '{n} 附近']).replace('{n}', nm)) + '</b>' +
      '<small>' + esc(TT(['현위치에서 ' + dTxt + ' · 이 주변의 대표 장소', dTxt + ' from you · landmark for this area', 'cách bạn ' + dTxt + ' · địa danh đại diện', '現在地から' + dTxt + ' · この周辺の代表スポット', '距您 ' + dTxt + ' · 這附近的代表地標'])) + '</small></span>' +
    '</div>';
  }

  function compute() {
    var q = state.key;
    var ts = terms(q);
    var out = [];
    var unknown = [];
    var ruleMap = {};
    ts.forEach(function (t) {
      var rules = tokenTest(t);
      if (rules) ruleMap[t] = rules;
    });
    /* 구체 음식어(삼겹살·국밥·찌개)는 그 음식 매장이 이 지역에 한 곳도 없을 때만 한식 전체로 넓힌다. */
    var dishFallback = false;
    ts.forEach(function (t) {
      if (!DISH_FALLBACK[t] || !ruleMap[t]) return;
      var any = (state.items || []).some(function (it) { return ruleHit(it, ruleMap[t]); });
      if (!any) { ruleMap[t] = [{ test: HANGUK_TEST }]; dishFallback = true; }
    });
    /* 피자·파스타·스테이크 — 그 요리 매장이 이 지역에 한 곳도 없으면 서양식 전체로 넓힌다. */
    var wideFallback = '';
    ts.forEach(function (t) {
      if (!CUISINE_WIDE[t] || !ruleMap[t] || wideFallback) return;
      var any = (state.items || []).some(function (it) { return ruleHit(it, ruleMap[t]); });
      if (any) return;
      var target = null;
      for (var wi = 0; wi < SYN.length; wi++) { if (SYN[wi].match.indexOf(CUISINE_WIDE[t]) >= 0) { target = SYN[wi]; break; } }
      if (target) { ruleMap[t] = [target]; wideFallback = t; }
    });
    /* '한식' 검색 — 이 지역에 한식으로 등록된 매장이 거의 없으면(해외 OpenStreetMap 데이터에
       '한식' 업종이 없거나 1~2곳뿐인 도시) 빈 화면·한 줄 대신 바비큐·아시아 음식처럼 결이 가까운
       업종을 함께 보여 준다. 한식 등록 매장은 목록 위에 그대로 남긴다.
       국내 지역은 한식 매장이 수백~수천 곳이라 이 확장이 걸리지 않는다. */
    var cuisineFallback = '';
    var hanCount = 0;
    ts.forEach(function (t) {
      var rules = ruleMap[t];
      if (!rules || cuisineFallback) return;
      if (!rules.some(function (r) { return r.test === HANGUK_TEST; })) return;
      var kcnt = 0;
      (state.items || []).forEach(function (it) { if (HANGUK_TEST(it)) kcnt++; });
      hanCount = kcnt;
      if (kcnt >= 3) return;
      /* 가까운 업종까지 없는 지역이면 종전대로 '결과 없음' 안내만 남긴다. */
      if (!(state.items || []).some(function (it) { return KOREAN_NEAR_TEST(it); })) return;
      ruleMap[t] = [{ test: KOREAN_WIDE_TEST }];
      cuisineFallback = t;
      dishFallback = false;   /* 한식 전체 안내문 대신 가까운 업종 안내문 하나만 보여 준다 */
    });
    /* 트렌드 검색어(야시장·코코넛·라탄·루프탑)가 이 지역에 한 곳도 없으면 빈 화면 대신
       가까운 합법 업종(소매·카페·기념품·주점)으로 넓힌다(2026-12-19). */
    var trendFallback = '';
    ts.forEach(function (t) {
      var fb = TREND_FALLBACK[t];
      if (!fb || !ruleMap[t] || trendFallback) return;
      var any = (state.items || []).some(function (it) { return ruleHit(it, ruleMap[t]); });
      if (any) return;
      ruleMap[t] = [fb];
      trendFallback = t;
    });
    /* 검색어가 전부 업종 단어("카페", "강남구 카페" → "카페")면 업종 검색으로 본다.
       이때 업종이 다른 상호 일치(카페114 등)는 목록·지도·요약에서 빼고 아래에 따로 알린다. */
    var catTerms = ts.filter(function (t) { return ruleMap[t]; });
    var catIntent = ts.length > 0 && catTerms.length === ts.length;
    var items = state.items || [];
    var chipRule = state.cat ? CAT_CHIP[state.cat] : null;
    var sitRule = state.sit ? SIT_HEUR[state.sit] : null;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (state.cat) {
        if (chipRule) { if (!chipRule.test(it)) continue; }
        else if (it.catL !== state.cat) continue;
      }
      if (state.dong && it.dong !== state.dong) continue;
      /* 동행·분위기 조건: 상가정보에 속성이 없으므로 업종·상호로 후보만 추린다(추정). */
      if (sitRule && !sitRule.test(String(it.name || '') + ' ' + String(it.catS || '') + ' ' + String(it.catM || ''))) continue;
      /* 업종 검색이면 업종 조건을 실제로 만족하는지 먼저 본다. */
      var offcat = false;
      if (catIntent) {
        offcat = false;
        for (var ct = 0; ct < catTerms.length; ct++) {
          if (!ruleHit(it, ruleMap[catTerms[ct]])) { offcat = true; break; }
        }
      }
      /* 여러 단어 중 하나라도 실제로 맞으면 결과에 남기고, 많이 맞을수록 위로 올린다.
         (예전에는 한 단어라도 안 맞으면 전부 버려서 자연어 질문이 늘 0건이었다) */
      var hitTerms = 0, score = 0;
      for (var k = 0; k < ts.length; k++) {
        var t = ts[k];
        var sc = termScore(it, t, ruleMap[t]);
        if (sc > 0) { hitTerms += 1; score += sc; }
      }
      if (ts.length && hitTerms === 0) continue;
      if (ts.length) score += hitTerms * 6;
      /* 관련도: 이름 일치 > 업종 일치. 백년가게/소공인은 살짝 우선 */
      if (it.flags & 1) score += 2;
      else if (it.flags & 2) score += 1;
      if (!ts.length) score += 1;
      it._score = score;
      it._offcat = offcat;
      /* 한식이 거의 없는 지역에서 넓혀 보여 줄 때 — 한식 등록 매장을 목록 맨 위에 두기 위한 표시 */
      it._han = cuisineFallback ? HANGUK_TEST(it) : false;
      out.push(it);
    }
    /* P0-1 재정렬 한 함수 — rel·거리·리뷰 점수(rrScore)로 다시 세운다.
       기본 첫 화면은 카테고리 6묶음(랜드마크·호텔·음식점·카페·쇼핑/관광·편의시설)을 라운드 로빈으로 섞고,
       해외 '맛집' 칩·검색은 한식을 상위 10곳 중 최대 2곳으로 강등한다. 이름순 정렬은 쓰지 않는다. */
    var defaultMode = !ts.length && !state.cat && !state.dong && !state.sit;
    var onlyFoodTerms = ts.length > 0 && ts.every(function (t) {
      var rs = ruleMap[t] || [];
      return rs.length > 0 && rs.every(function (r) { return r.test === FOOD_TEST; });
    });
    var foodCatOn = !!(state.cat && CAT_CHIP[state.cat] && CAT_CHIP[state.cat].test === FOOD_TEST);
    var foodBrowseOverseas = isExt(state.active) && !cuisineFallback && (ts.length ? onlyFoodTerms : foodCatOn);
    var dcoord = userCoord();
    var dcenter = homeCenter(dcoord);
    var dcity = cityTokens();
    var maxScore = 0;
    out.forEach(function (x) { if (x._score > maxScore) maxScore = x._score; });
    out.forEach(function (x) {
      x._dist = dcenter ? homeDistM(x, dcenter) : 0;
      if (!isFinite(x._dist)) x._dist = 50000;
      x._rev = rrItemReviews(x);
      if (defaultMode) {
        var dnm = String(x.name || '').toLowerCase(), cb = 0;
        for (var ci = 0; ci < dcity.length; ci++) if (dnm.indexOf(dcity[ci]) >= 0) { cb = 6; break; }
        x._rel = Math.max(0, Math.min(1.2, (landmarkWeight(x) + cb) / 60));
      } else {
        x._rel = maxScore > 0 ? Math.max(0, Math.min(1.2, x._score / maxScore)) : 1;
        if (cuisineFallback && HANGUK_TEST(x)) x._rel += 0.5;   /* 한식 거의 없는 도시의 '한식' 검색 — 한식 등록 매장을 위로 */
        if (foodBrowseOverseas) {
          /* 해외 '맛집' 브라우즈의 관련도 — 로컬 식당(1.0) > 카페(0.65) > 한식(0.55) > 주점·나이트클럽(0.45).
             '맛집'은 식사집이라는 의도(현지 식당 우선 · 한식은 강등 · 주점은 뒤로). */
          var fcs = String(x.catS || '') + ' ' + String(x.catM || '');
          var fmul = HANGUK_TEST(x) ? 0.45 : (/카페|비알코올/.test(fcs) ? 0.65 : (/주점|nightclub|ナイトクラブ|bar|pub/i.test(fcs) ? 0.45 : 1));
          x._rel = x._rel * fmul;
        }
      }
    });
    if (foodBrowseOverseas) {
      out = rerankPois(out, { koCap: (CATEGORIES && CATEGORIES.korean && Number(CATEGORIES.korean.max_in_top10)) || 2, bucket: function () { return 'food'; } });
    } else {
      out = rerankPois(out, { bucket: homeBucket });
    }
    /* 업종 일치가 하나라도 있으면 상호만 같은 다른 업종은 기본으로 숨기고(사용자가 원하면 다시 보이게),
       업종 일치가 전혀 없을 때만 상호 일치 결과를 보여 준다 — "카페"로 찾았는데 다른 업종이 먼저 나오지 않게. */
    var nameOnly = 0;
    if (catIntent) {
      var onCat = out.filter(function (x) { return !x._offcat; });
      var offCat = out.filter(function (x) { return x._offcat; });
      nameOnly = offCat.length;
      if (onCat.length) out = state.showNameOnly ? onCat.concat(offCat) : onCat;
      else state.showNameOnly = false;
    }
    state.lastNameOnly = nameOnly;
    state.lastCatIntent = catIntent;
    out = dedupeNear(out);
    ts.forEach(function (t) {
      if (ruleMap[t]) return;
      var any = items.some(function (it) { return itemTextHit(it, t); });
      if (!any && unknown.indexOf(t) < 0) unknown.push(t);
    });
    return { list: out, terms: ts, unknown: unknown, nameOnly: nameOnly, catIntent: catIntent, dishFallback: dishFallback, cuisineFallback: cuisineFallback, hanCount: hanCount, wideFallback: wideFallback, trendFallback: trendFallback, defaultMode: defaultMode };
  }

  /* ---------------- map ---------------- */
  function pinIcon(color, big, extra) {
    var size = big ? 16 : 13;
    return L.divIcon({
      className: 'ik-pinwrap' + (extra ? ' ' + extra : ''),
      html: '<span class="ik-pin" style="background:' + color + '"></span>',
      iconSize: [size, size], iconAnchor: [size / 2, size / 2],
      popupAnchor: [0, -size / 2 - 2]
    });
  }
  /* 검색 결과 핀 — 구글 지도처럼 핀 옆에 상호 라벨(흰색 알약 + 업종 아이콘)을 붙인다 (2026-12-21).
     라벨을 핀 아이콘(DivIcon) 안에 함께 두면 확대/축소와 무관하게 항상 보이고,
     라벨을 눌러도 마커 클릭으로 이어져 바로 매장 팝업(상세)이 열린다. */
  function searchPinIcon(it, withLabel) {
    var html = '<span class="ik-pin" style="background:' + hitColor(it) + '"></span>' +
      (withLabel
        ? '<span class="kamf-pin-label"><span class="kamf-pin-ico" aria-hidden="true">' + thumbEmoji(it) + '</span><span class="kamf-pin-tx">' + esc(it.name) + '</span></span>'
        : '');
    return L.divIcon({
      className: 'ik-pinwrap ik-hitpin' + (withLabel ? ' has-label' : ''),
      html: html,
      iconSize: [16, 16], iconAnchor: [8, 8], popupAnchor: [0, -10]
    });
  }
  /* 카페(중분류 비알코올)는 대분류가 음식이라 식당과 같은 색으로 찍혔다 — 카페를 찾을 땐 카페 색으로 보여 준다. */
  function hitColor(it) {
    if (it.catM === '비알코올' || it.catM === '카페') return '#8A5A1F';
    return CAT_COLOR[it.catL] || '#0E5B52';
  }

  /* 조건 검색 중에는 조건에 맞는 핀(state.hits)만 보이게 지역 전체 클러스터를 시각적으로 감춘다.
     레이어를 map 에서 빼면 다시 넣을 때 markercluster 내부(_map)가 null 이 되어 오류가 나므로
     레이어는 그대로 두고 지도 컨테이너에 클래스를 걸어 클러스터 아이콘만 숨긴다. */
  function setClusterVisible(v) {
    var host = document.getElementById('dfMap');
    if (!host) return;
    host.classList.toggle('ik-filtering', !v);
  }

  function buildCluster() {    if (state.cluster || !state.items) return;
    var opts = {
      chunkedLoading: true, chunkInterval: 100, chunkDelay: 25,
      disableClusteringAtZoom: 16, maxClusterRadius: 58,
      spiderfyOnMaxZoom: false, showCoverageOnHover: false,
      zoomToBoundsOnClick: true, animate: false,
      /* 뷰포트 밖 마커는 지도에서 떼어 둔다 — 드래그·줌 때 화면 밖 마커까지 움직이지 않게 (기본값 true 명시) */
      removeOutsideVisibleBounds: true
    };
    var g = (L.markerClusterGroup && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches === false)
      ? L.markerClusterGroup(opts)
      : (L.markerClusterGroup ? L.markerClusterGroup(opts) : L.layerGroup());
    var markers = state.items.map(function (it) {
      var m = L.marker([it.lat, it.lng], {
        icon: pinIcon(CAT_COLOR[it.catL] || '#0E5B52', false, 'ik-basepin'),
        keyboard: false, title: it.name, riseOnHover: true
      });
      m.__ik = it.id;
      m.bindPopup(popupHTML(it), {
        maxWidth: 262, minWidth: 200, closeButton: true, autoPan: true,
        autoPanPaddingTopLeft: null, autoPanPaddingBottomRight: null,
        autoPanPadding: [18, 18], keepInView: false
      });
      m.on('click', function () { ensurePopupRoom(m); });
      return m;
    });
    g.addLayers(markers);
    state.cluster = g;
  }
  function ensurePopupRoom(m) {
    if (!state.map) return;
    var p = state.map.latLngToContainerPoint(m.getLatLng());
    var top = 210, bottom = 40;
    var h = state.map.getSize().y;
    if (p.y - top < 0) {
      state.map.panBy([0, p.y - top], { animate: true, duration: .35 });
    } else if (p.y + bottom > h) {
      state.map.panBy([0, h - (p.y + bottom)], { animate: true, duration: .35 });
    }
  }

  function popupHTML(it) {
    var ex = isExt(state.active);
    var flags = [];
    if (it.flags & 1) flags.push(TT(['백년가게', '100-year store', 'quán 100 năm', '百年店', '百年老店']));
    if (it.flags & 2) flags.push(TT(['백년소공인', '100-year small maker', 'cơ sở 100 năm', '百年小工人', '百年小工匠']));
    var alt = [it.nameEn, it.nameKo, it.nameLocal].filter(function (v, i, a) { return v && v !== it.name && a.indexOf(v) === i; }).join(' · ');
    var real = [];
    if (it.phone) real.push(it.phone);
    if (it.hours) real.push(it.hours);
    var gmap = googleMapsHref(it);
    return '<div class="ik-pop">' +
      '<b>' + esc(it.name) + '</b>' +
      (alt ? '<span class="ik-pop-alt">' + esc(alt) + '</span>' : '') +
      '<span class="ik-pop-cat">' + esc(catLine(it)) + '</span>' +
      '<p class="ik-pop-addr">' + esc(it.addr) + (real.length ? '<br>' + esc(real.join(' · ')) : '') + '</p>' +
      (flags.length ? '<p class="ik-pop-flags">' + esc(flags.join(' · ')) + '</p>' : '') +
      '<div class="ik-pop-acts">' +
        '<button type="button" class="ik-btn p" data-ikopen="' + esc(it.id) + '">' + TT(['매장 정보 보기', 'Open store info', 'Xem thông tin quán', '店舗情報を見る', '查看店家資訊']) + '</button>' +
        (googleHasPlaceId(it)
          ? '<a class="ik-btn" href="' + esc(gmap) + '" target="_blank" rel="noopener noreferrer">🗺️ ' + TT(['사진·리뷰', 'Photos · reviews', 'Ảnh · đánh giá', '写真・口コミ', '照片 · 評論']) + '</a>'
          : '<a class="ik-btn" href="' + esc(gmap) + '" target="_blank" rel="noopener noreferrer">📍 ' + TT(['구글 지도 위치', 'Google Maps pin', 'Vị trí trên Google Maps', 'Googleマップの位置', 'Google 地圖位置']) + '</a>') +
      '</div></div>';
  }

  /* ── 「지도에서 보기」 포커스 핀 (2026-12-20) ─────────────────────────
     검색 결과 핀(state.hits)은 마커클러스터 그룹이라 지도가 조금이라도 움직이면(moveend)
     내부에서 핀을 지웠다 다시 붙인다(_recursivelyRemoveChildrenFromMap). 그 순간 열려 있던
     팝업도 함께 닫힌다 — 모바일 지도 높이 220px에서는 팝업이 들어갈 자리가 없어 Leaflet 이
     autoPan 으로 지도를 밀고(핀은 화면 밖으로 밀려남), 그 moveend 가 클러스터 재배치를 불러
     「주소가 잠깐 보였다 사라지고 매장 위치도 보이지 않는」 증상이 났다.
     포커스 핀은 클러스터와 분리된 전용 레이어(state.focusLayer)에 따로 얹어,
     지도가 움직이거나 목록이 다시 그려져도 팝업·핀이 사라지지 않게 한다. */
  function clearFocusMark() {
    if (state.focusMark && state.focusLayer) {
      try { state.focusLayer.removeLayer(state.focusMark); } catch (e) {}
    }
    state.focusMark = null;
    state.focusId = '';
  }
  function ensureFocusLayer() {
    if (!state.map || !window.L) return null;
    if (!state.focusLayer) state.focusLayer = L.layerGroup();
    if (!state.map.hasLayer(state.focusLayer)) {
      try { state.focusLayer.addTo(state.map); } catch (e) {}
    }
    return state.focusLayer;
  }
  function focusItemOnMap(item) {
    if (!item) return;
    var lat = Number(item.lat), lng = Number(item.lng);
    var valid = isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
    /* 지도 인스턴스가 없거나(타일 실패 → 대체 목록) 좌표가 없는 매장은
       주소·네이버/구글 지도 링크가 있는 매장 정보 창으로 안내한다 — 빈 화면·무반응 없음. */
    if (!state.map || !valid) { openDetail(item.id); return; }
    var map = state.map;
    var wrap = document.getElementById('dfMapWrap');
    if (wrap) wrap.classList.add('is-focus'); /* 모바일에서 지도를 키워 팝업·핀이 함께 보이게 */
    try { map.invalidateSize(); } catch (e) {}
    /* 모바일에서는 지도가 목록 위에 있어 flyTo 만 하면 화면은 그대로다.
       지도 칸을 먼저 화면 가운데로 올린 뒤 그 안에서 매장으로 날아가 팝업을 연다. */
    var mapEl = document.getElementById('dfMap') || document.getElementById('ikMap') || document.getElementById('dfMapWrap');
    if (mapEl) {
      try { mapEl.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      catch (e) { try { mapEl.scrollIntoView(); } catch (e2) {} }
    }
    clearFocusMark();
    var layer = ensureFocusLayer();
    if (!layer) { openDetail(item.id); return; }
    state.focusId = item.id;
    var fm = L.marker([lat, lng], {
      icon: pinIcon(hitColor(item), true, 'ik-hitpin ik-focuspin'),
      keyboard: false, title: item.name, zIndexOffset: 1000
    }).bindPopup(popupHTML(item), { maxWidth: 262, minWidth: 200, autoPan: true, autoPanPadding: [16, 16] });
    fm.__ik = item.id;
    fm.addTo(layer);
    state.focusMark = fm;
    var opened = false;
    var openPopup = function () {
      if (opened) return;
      opened = true;
      if (state.focusMark !== fm || state.map !== map) return;
      try { fm.openPopup(); } catch (e) {}
    };
    try {
      /* flyTo 가 끝난 뒤에 팝업을 연다 — 이동 중에 열면 autoPan 이 겹친다. */
      map.once('moveend', function () { setTimeout(openPopup, 40); });
      map.flyTo([lat, lng], 17, { duration: .6 });
    } catch (e) { setTimeout(openPopup, 60); }
    /* flyTo 가 moveend 를 보내지 않는 경우(이미 그 자리)에도 팝업을 연다 */
    setTimeout(openPopup, 900);
  }

  function attach(map) {
    if (!map) return;
    if (state.map && state.map !== map) detach(state.map);
    state.map = map;
    state.zoomedKey = '';
    if (state.hits) { try { state.hits.clearLayers(); } catch (e) {} state.hits = null; }
    /* 조건 핀도 클러스터로 묶어 수백 곳이 겹치지 않게 한다(확대하면 개별 카페 핀).
       기본 클러스터(. marker-cluster)와 구분되는 아이콘 클래스를 써서 필터 클래스의 숨김 규칙에 걸리지 않는다. */
    state.hitPlain = L.layerGroup().addTo(map);
    state.hits = (L.markerClusterGroup) ? L.markerClusterGroup({
      disableClusteringAtZoom: 15, maxClusterRadius: 46, showCoverageOnHover: false,
      spiderfyOnMaxZoom: true, animate: false,
      /* 검색 결과 핀도 한 번에 다 붙이지 않고 프레임을 나눠 붙인다 — 드래그·줌 버벅임 방지 (2026-12-21) */
      chunkedLoading: true, chunkInterval: 100, chunkDelay: 25, removeOutsideVisibleBounds: true,
      iconCreateFunction: function (c) {
        var n = c.getChildCount();
        var size = n < 10 ? 34 : (n < 100 ? 42 : 48);
        return L.divIcon({ html: '<span>' + n + '</span>', className: 'ik-hitcluster' + (n < 10 ? ' sm' : (n < 100 ? ' md' : ' lg')), iconSize: [size, size] });
      }
    }).addTo(map) : L.layerGroup().addTo(map);
    var key = state.active;
    load(key).then(function (items) {
      if (state.map !== map) return;  /* 그 사이 지도가 새로 만들어졌으면 이 콜백은 버린다 */
      if (state.active === key) applyCache(key);
      if (!state.items || !state.items.length) return;
      buildCluster();
      if (state.cluster && !map.hasLayer(state.cluster)) {
        try { state.cluster.addTo(map); } catch (e) {}
      }
      if (!state.mounted) { state.mounted = true; mountTools(); }
      paint();
    });
  }

  /* 지도가 새로 만들어질 때(화면 재렌더) 이전 지도의 클러스터·핀을 정리한다.
     죽은 지도에 클러스터를 다시 붙이면 Leaflet 내부에서 _leaflet_pos 오류가 난다. */
  function detach(map) {
    if (map && state.map && state.map !== map) return;
    clearFocusMark();
    if (state.focusLayer) { try { if (state.map && state.map.hasLayer(state.focusLayer)) state.map.removeLayer(state.focusLayer); } catch (e) {} state.focusLayer = null; }
    if (state.cluster) { try { state.cluster.clearLayers(); } catch (e) {} state.cluster = null; }
    if (state.hits) { try { state.hits.clearLayers(); } catch (e) {} state.hits = null; }
    if (state.hitPlain) { try { if (state.map && state.map.hasLayer(state.hitPlain)) state.map.removeLayer(state.hitPlain); } catch (e) {} state.hitPlain = null; }
    state.map = null;
    state.mounted = false;
    state.zoomedKey = '';
  }

  /* ---------------- tools (지역 전환 · 업종·행정동 필터) ---------------- */
  /* 업종 선택기 옵션 — 대분류(catL) 목록 + 카페(중분류 별칭)를 함께 둔다.
     카페는 catL 이 아니라 catM(비알코올)이라 예전 선택기에는 아예 없었다 → 「익산 카페」에서 전체 업종으로 남던 원인. */
  function catOptionsHTML() {
    var cats = Object.keys(state.byCatL || {}).sort(function (a, b) { return state.byCatL[b] - state.byCatL[a]; });
    var cur = catSelValue();
    var out = '';
    var cafeN = 0;
    (state.items || []).forEach(function (it) { if (CAFE_TEST(it)) cafeN++; });
    if (cats.indexOf('비알코올') < 0) {
      out += '<option value="비알코올"' + (cur === '비알코올' ? ' selected' : '') + '>' + TT(CAT_CHIP_LABEL['카페']) + ' (' + nfmt(cafeN) + ')</option>';
    }
    var stayN = 0;
    (state.items || []).forEach(function (it) { if (STAY_TEST(it)) stayN++; });
    if (cats.indexOf('숙박') < 0) {
      out += '<option value="숙박"' + (cur === '숙박' ? ' selected' : '') + '>' + TT(CAT_CHIP_LABEL['숙박']) + ' (' + nfmt(stayN) + ')</option>';
    }
    /* 병원·주유소 칩 별칭도 업종 선택기에 둔다 — 칩을 눌렀을 때 선택기가 「전체 업종」으로 보이지 않게. */
    var hospN = 0;
    (state.items || []).forEach(function (it) { if (HOSPITAL_TEST(it)) hospN++; });
    if (cats.indexOf('병원') < 0 && hospN > 0) {
      out += '<option value="병원"' + (cur === '병원' ? ' selected' : '') + '>' + TT(CAT_CHIP_LABEL['병원']) + ' (' + nfmt(hospN) + ')</option>';
    }
    var gasN = 0;
    (state.items || []).forEach(function (it) { if (GAS_TEST(it)) gasN++; });
    if (cats.indexOf('주유소') < 0 && gasN > 0) {
      out += '<option value="주유소"' + (cur === '주유소' ? ' selected' : '') + '>' + TT(CAT_CHIP_LABEL['주유소']) + ' (' + nfmt(gasN) + ')</option>';
    }
    cats.forEach(function (c) {
      out += '<option value="' + esc(c) + '"' + (cur === c ? ' selected' : '') + '>' + esc(c) + ' (' + nfmt(state.byCatL[c]) + ')</option>';
    });
    return out;
  }
  function mountTools() {
    var host = document.getElementById('ikTools');
    if (!host) return;
    if (!NAT.manifest && !NAT.loading && !NAT.err) {
      ensureManifest().then(function () { mountTools(); });
    }
    var sec = document.getElementById('ikResultsTitle');
    if (sec) sec.textContent = TT(regionLine(state.active, 'section', 0));
    var cats = Object.keys(state.byCatL || {}).sort(function (a, b) { return state.byCatL[b] - state.byCatL[a]; });
    var dongs = Object.keys(state.byDong || {}).sort(function (a, b) { return String(a).localeCompare(String(b), 'ko'); });
    var total;
    if (state.loading) {
      total = TT(['불러오는 중…', 'Loading…', 'Đang tải…', '読み込み中…', '載入中…']);
    } else if (state.err && state.err === state.active) {
      total = TT(['매장 데이터를 불러오지 못했습니다 — 위 시·도 → 시·군·구에서 지역을 다시 골라 주세요', 'Could not load the store data — choose the district again above', 'Không tải được dữ liệu quán — hãy chọn lại quận/huyện ở trên', '店舗データを読み込めませんでした — 上の市·道→市区郡で地域を選び直してください', '無法載入店家資料 — 請在上方重新選擇市郡區']);
    } else {
      total = TT(regionLine(state.active, 'total', (state.items || []).length));
    }
    /* 옛 지역 버튼(익산시·용인시 기흥구)은 없앴다. 전국 시·도 → 시·군·구 선택기와
       지역 검색 하나로만 바꾸고, 검색어에 지역명이 있으면 자동으로 그 지역으로 넘어간다. */
    host.innerHTML =
      nationHTML() +
      '<div class="ik-filters">' +
        '<label class="ik-sel"><span>' + TT(['업종', 'Category', 'Ngành', '業種', '業別']) + '</span><select id="ikCat">' +
          '<option value="">' + TT(['전체 업종', 'All categories', 'Tất cả ngành', '全業種', '全部業別']) + '</option>' +
          catOptionsHTML() +
        '</select></label>' +
        '<label class="ik-sel"><span>' + TT(['행정동', 'Neighbourhood', 'Phường', '行政洞', '行政區']) + '</span><select id="ikDong">' +
          '<option value="">' + TT(['전체 동', 'All areas', 'Tất cả phường', '全地域', '全部區域']) + '</option>' +
          dongs.map(function (d) {
            return '<option value="' + esc(d) + '"' + (state.dong === d ? ' selected' : '') + '>' + esc(dongLabel(d)) + ' (' + nfmt(state.byDong[d]) + ')</option>';
          }).join('') + '</select></label>' +
      '</div>';
    var selC = document.getElementById('ikCat'), selD = document.getElementById('ikDong');
    if (selC) {
      selC.value = catSelValue();
      selC.addEventListener('change', function () {
        state.cat = selC.value;
        state.shown = 20;
        paint();
        /* 빠른 조건 칩과 같은 상태를 쓰도록 앱에 알린다 — 다음 검색에서도 선택이 유지된다. */
        try { document.dispatchEvent(new CustomEvent('kamf:ikcat', { detail: { cat: selC.value } })); } catch (e) {}
      });
    }
    if (selD) selD.addEventListener('change', function () { state.dong = selD.value; state.shown = 20; paint(); });

    /* 전국 시·도 → 시·군·구 */
    var selS = document.getElementById('ikSido');
    var selG = document.getElementById('ikSigungu');
    var find = document.getElementById('ikNationFind');
    if (selS) selS.addEventListener('change', function () { NAT.sido = selS.value; mountTools(); });
    if (selG) selG.addEventListener('change', function () { if (selG.value) setRegion(selG.value); });
    if (find) find.addEventListener('change', function () {
      var v = (find.value || '').trim();
      var code = v ? NAT.byLabel[v] : '';
      if (!code && v) {
        var hits = Object.keys(NAT.byLabel).filter(function (k) { return k.indexOf(v) >= 0; });
        if (hits.length === 1) code = NAT.byLabel[hits[0]];
      }
      if (code) setRegion(code); else find.value = '';
    });
  }

  /* ---------------- 지역 전환 ---------------- */
  function applyRegion(key) {
    if (!applyCache(key)) return;
    if (state.hits) { try { state.hits.clearLayers(); } catch (e) {} }
    if (state.hitPlain) { try { state.hitPlain.clearLayers(); } catch (e) {} }
    if (state.cluster) {
      try { if (state.map && state.map.hasLayer(state.cluster)) state.map.removeLayer(state.cluster); } catch (e) {}
      try { state.cluster.clearLayers(); } catch (e) {}
      state.cluster = null;
    }
    if (state.map) {
      buildCluster();
      try { state.cluster.addTo(state.map); } catch (e) {}
    }
    mountTools();
    paint();
    /* 지역이 바뀌었음을 앱에 알린다 — 앱은 이때 열린 팝업을 닫고, 실증 매장(익산) 핀을
       새 지역 기준으로 맞추고, 지도가 이전 지역에 남아 있으면 새 지역으로 옮긴다. */
    try { document.dispatchEvent(new CustomEvent('kamf:ikregion', { detail: { code: state.active, pilot: (LINKED[resolveKey(state.active)] || []).length > 0 } })); } catch (e) {}
    /* 지도는 여기서 움직이지 않는다 — paint() 가 결과(또는 동·지역 경계)까지 한 번만 날아간다.
       두 곳에서 각각 flyToBounds 하면 앞 애니메이션이 끊겨 "딱 끊겨 바뀌는" 것처럼 보였다. */
    if (state.map) setTimeout(function () { try { state.map.invalidateSize(); } catch (e) {} }, 260);
  }

  function setRegion(key) {
    var k = resolveKey(key);
    if (!REGIONS[k]) return Promise.resolve([]);
    key = k;
    /* 지역을 바꾸기 전에 지도에 열려 있던 팝업(이전 지역 매장)을 닫는다 —
       새 지역 목록 옆에 이전 지역 매장 팝업이 남지 않게. */
    if (state.map) { try { state.map.closePopup(); } catch (e) {} }
    clearFocusMark();   /* 이전 지역에서 연 「지도에서 보기」 포커스 핀·팝업도 함께 정리 */
    state.active = key;
    ensureLandmarks();
    ensureCategories();
    state.err = '';
    state.loading = '';
    state.dong = '';
    state.shown = 20;
    state.zoomedKey = '';
    var r = REGIONS[key];
    if (r && r.ext) NAT.sido = r.group || 'EXT';
    else if (r && r.sido && r.sido[0]) NAT.sido = r.sido[0];
    syncUrl(key);
    if (state.cache[key]) {
      if (state.cat && !state.cache[key].byCatL[state.cat] && !CAT_CHIP[state.cat]) state.cat = '';
      applyRegion(key);
      return Promise.resolve(state.cache[key].items);
    }
    state.loading = key;
    mountTools();
    return load(key).then(function (items) {
      if (state.active !== key) return items;
      state.loading = '';
      if (!items || !items.length) { mountTools(); return items; }
      if (state.cat && !state.cache[key].byCatL[state.cat] && !CAT_CHIP[state.cat]) state.cat = '';
      applyRegion(key);
      return items;
    });
  }

  /* 1층 공개 발견(동의 전) — 출처·기준일과 정정·삭제 요청 경로 */
  function datasetMetaText() {
    var g = (state.meta && state.meta.generated) ? String(state.meta.generated) : '';
    return g
      ? TT(['출처: AIDODO 통합 DB · 기준일: ' + g, 'Source: AIDODO integrated DB · as of ' + g, 'Nguồn: CSDL tích hợp AIDODO · ngày chuẩn: ' + g, '出典: AIDODO統合DB · 基準日: ' + g, '來源：AIDODO 整合資料庫 · 基準日：' + g])
      : TT(['출처: AIDODO 통합 DB', 'Source: AIDODO integrated DB', 'Nguồn: CSDL tích hợp AIDODO', '出典: AIDODO統合DB', '來源：AIDODO 整合資料庫']);
  }
  function correctionAnchor(label) {
    return '<a href="https://cs.aidodo.kr/" target="_blank" rel="noopener">' + label + '</a>';
  }
  function unregNote() {
    return TT(['미등록(사장님 미확인) 정보 · 예약·상담·조율은 로그인 즉시 무료 시작 후 열립니다.', 'Unregistered (owner-unconfirmed) info · booking, enquiries and coordination open after the owner signs in and starts free.', 'Thông tin chưa đăng ký (chủ quán chưa xác nhận) · đặt chỗ, tư vấn, điều phối mở sau khi chủ quán đăng nhập và bắt đầu miễn phí.', '未登録（オーナー未確認）情報 · 予約・問い合わせ・調整はログイン即時無料開始後に開きます。', '未登錄（老闆未確認）資訊 · 預約、諮詢、協調在老闆登入即免費開始後開放。']);
  }


  /* ── 손님 유입용 구글 링크 — 무료 URL 방식만 쓴다(유료 Google Places API 호출 없음). ──
     · 진짜 Google place_id('ChIJ…')가 있으면 그 매장 1곳으로 고정:
       /maps/search/?api=1&query=<상호>&query_place_id=<place_id>
     · place_id 가 없는 무료 OSM/Overture 매장은 상호 텍스트 검색을 주 링크로 쓰지 않는다 —
       구글이 이름을 못 찾으면 스폰서 광고만 먼저 띄운다(2026-12-22 의장 제보: Hai sam kho).
       대신 실제 좌표 핀(query=<lat>,<lng>)으로 그 자리를 연다.
     · 이름으로 찾기는 보조 텍스트 링크(googleNameSearchHref)로만 내려 둔다. */
  function googlePlaceIdLooksReal(pid) {
    /* 실제 Google place_id는 'ChIJ…' 형태다. 디렉토리 내부 id('osmnode…')·OSM id를 그대로
       query_place_id 에 실으면 구글이 엉뚱한 결과를 낸다. */
    return /^Ch[A-Za-z0-9_-]{10,}$/.test(String(pid || ''));
  }
  function googlePlaceId(it) {
    if (!it) return '';
    var direct = it.place_id || it.google_place_id || it.placeId || '';
    if (direct && googlePlaceIdLooksReal(direct)) return String(direct);
    var u = String(it.google_maps_url || it.googleMapsUrl || it.maps_url || '');
    if (u) {
      var m = u.match(/query_place_id=([^&]+)/) || u.match(/place_id[:=]([A-Za-z0-9_-]+)/);
      if (m) {
        var v = m[1];
        try { v = decodeURIComponent(m[1]); } catch (e) {}
        if (googlePlaceIdLooksReal(v)) return v;
      }
    }
    return '';
  }
  function googleCoordText(it) {
    var lat = Number(it && it.lat), lng = Number(it && it.lng);
    if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return '';
    return lat + ',' + lng;
  }
  function googleHasPlaceId(it) { return !!googlePlaceId(it); }
  function googleMapsHref(it) {
    if (!it) return 'https://www.google.com/maps/search/?api=1&query=';
    var name = String(it.name || '').trim();
    var pid = googlePlaceId(it);
    if (pid) {
      return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(name || pid) + '&query_place_id=' + encodeURIComponent(pid);
    }
    var coord = googleCoordText(it);
    if (coord) return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(coord);
    var addr = String(it.addr || it.address || '').trim();
    var area = dispDong(it) || RN(state.active, 0) || '';
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([name, addr || area].filter(Boolean).join(' ').trim());
  }
  /* 보조 링크 — place_id 가 없는 매장을 '이름'으로 구글 지도에서 찾아본다(같은 이름의 다른 가게·광고가 섞일 수 있음). */
  function googleNameSearchHref(it) {
    if (!it) return 'https://www.google.com/maps/search/?api=1&query=';
    var name = String(it.name || '').trim();
    var addr = String(it.addr || it.address || '').trim();
    var area = dispDong(it) || RN(state.active, 0) || '';
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([name, addr || area].filter(Boolean).join(' ').trim());
  }
  /* 하위 호환 — 두 버튼(지도·리뷰 / 메뉴·영업정보)은 같은 링크를 공유한다. */
  function googleSearchHref(it) {
    return googleMapsHref(it);
  }
  /* 업종 대표 썸네일 — 매장 사진이 아직 없어도 빈 칸 대신 업종 이모지 타일을 보여 준다. */
  function thumbEmoji(it) {
    var L = String((it && it.catL) || '');
    var S = String((it && it.catM) || '') + ' ' + String((it && it.catS) || '');
    if (/카페|커피|다방/.test(S)) return '☕';
    if (/빵|제과|디저트|아이스크림/.test(S)) return '🥐';
    if (/음식/.test(L)) return '🍽️';
    if (/소매/.test(L)) return '🛍️';
    if (/숙박/.test(L)) return '🛏️';
    if (/보건/.test(L)) return '💊';
    if (/교육/.test(L)) return '📚';
    if (/부동산/.test(L)) return '🏠';
    if (/과학/.test(L)) return '💻';
    if (/시설|임대/.test(L)) return '🏢';
    if (/수리|개인/.test(L)) return /미용|이용|헤어|네일/.test(S) ? '✂️' : '🔧';
    if (/예술|스포츠/.test(L)) return '🎨';
    return '📍';
  }
  /* 카드·상세 썸네일 — 실사진 우선, 없으면 업종별 컬러 대표 이미지(assets/thumbs/*.webp, 2026-12-21). */
  function thumbHTML(it, cls) {
    if (window.KAMF_THUMB && window.KAMF_THUMB.html) return window.KAMF_THUMB.html(it, 'ik-thumb ' + (cls || ''));
    return '<div class="ik-thumb ' + (cls || '') + ' thumb-cat" aria-hidden="true"><img src="assets/thumbs/default.webp" alt="" loading="lazy"></div>';
  }

  /* ---------------- results ---------------- */
  /* 손님 목록 카드 — 앞단은 깔끔하게 버튼 1개(「매장 정보」)만.
     2026-12-22 의장 지시: 카드에 구글 지도·구글 검색·매장 정보·지도에서 보기·사장님 무료 시작이
     덕지덕지 붙어 헷갈린다("4개가 다 있어야 해? 하나만 놔두면 되는 거잖아").
     구글 링크·지도에서 보기·사장님 무료 시작은 상세 화면 안으로 옮겼다(2026-12-22).
     카드 아무 곳을 눌러도 상세(매장 정보)가 열린다. */
  function cardHTML(it) {
    var badge = '';
    if (it.flags & 1) badge = '<span class="ik-tag gold">' + TT(['백년가게', '100-yr', '100 năm', '百年店', '百年店']) + '</span>';
    else if (it.flags & 2) badge = '<span class="ik-tag gold">' + TT(['백년소공인', '100-yr maker', 'cơ sở 100 năm', '百年小工人', '百年工匠']) + '</span>';
    return '<article class="ik-card ik-card-one" data-ikid="' + esc(it.id) + '" data-ikopen="' + esc(it.id) + '">' +
      '<div class="ik-card-top">' +
        '<span class="ik-pill">' + esc(cat5(it.catL)) + '</span>' +
        '<span class="ik-pill wait">' + esc(dispDong(it)) + '</span>' +
        badge +
      '</div>' +
      '<div class="ik-lead">' +
        thumbHTML(it, 'ik-thumb-sm') +
        '<div class="ik-lead-body">' +
          '<h3 class="ik-name"><button type="button" class="ik-name-btn" data-ikopen="' + esc(it.id) + '">' + esc(it.name) + '</button></h3>' +
          '<p class="ik-cat-inline">' + esc(catsCat(it.catM, it.catS) || cat5(it.catL)) + '</p>' +
          '<p class="ik-addr">' + esc(it.addr) + ((it.phone || it.hours) ? '<br>' + esc([it.phone, it.hours].filter(Boolean).join(' · ')) : '') + '</p>' +
        '</div>' +
      '</div>' +
      cardAiLine(it) +
      '<div class="ik-card-foot">' +
        cardRateChip(it) +
        '<button type="button" class="ik-btn p ik-card-more" data-ikopen="' + esc(it.id) + '">' + TT(['매장 정보', 'Store info', 'Thông tin quán', '店舗情報', '店家資訊']) + '</button>' +
      '</div></article>';
  }

  /* 2027-01-01 (sw v294) — 해외 건수 기준 한 줄: 정본 원본 430,424곳 → 중복 정리 후 화면 표시 약 427,011곳.
     해외 지역 목록 머리(#ikCount)에 붙여 수치가 어디서 왔는지 밝힌다. */
  function intlBasisText() {
    return TT(['정본 원본 430,424곳 (중복 정리 후 화면 표시 약 427,011곳, 언어·위치별 차이)',
      'Canonical source 430,424 places (about 427,011 shown after de-duplication; varies by language and location)',
      'Nguồn gốc chuẩn 430,424 địa điểm (sau khi lọc trùng, hiển thị khoảng 427,011; khác nhau theo ngôn ngữ và vị trí)',
      '正本原本 430,424店（重複整理後の画面表示 約427,011店、言語・位置により差異あり）',
      '正本原始 430,424 家（去除重複後畫面顯示約 427,011 家，依語言與位置略有差異）']);
  }
  function headText(res) {
    var n = res.list.length;
    var txt = TT(regionLine(state.active, 'head', n));
    if (state.key) txt += ' · “' + state.key + '”';
    if (state.cat) txt += ' · ' + catLabel(state.cat);
    if (state.dong) txt += ' · ' + dongLabel(state.dong);
    if (state.sit) txt += ' · ' + sitLabel(state.sit);
    /* 총 건수·현재 노출 건수 — 스크롤을 내리면 20곳씩 자동으로 이어 붙인다(2026-12-20 무한 스크롤). */
    if (n > state.shown) {
      var shownN = state.shown < n ? state.shown : n;
      txt += ' · ' + TT(['총 ' + nfmt(n) + '곳 중 ' + nfmt(shownN) + '곳 표시', nfmt(shownN) + ' of ' + nfmt(n) + ' shown', 'Hiển thị ' + nfmt(shownN) + '/' + nfmt(n), '全' + nfmt(n) + '店中 ' + nfmt(shownN) + '店を表示', '共 ' + nfmt(n) + ' 家中顯示 ' + nfmt(shownN) + ' 家']);
    }
    if (isExt(state.active)) txt += ' · ' + intlBasisText();
    return txt;
  }
  function sitLabel(k) {
    return {
      solo: TT(['혼밥', 'eating alone', 'ăn một mình', '一人ごはん', '一個人吃']),
      group: TT(['8명 회식', 'group of 8', 'nhóm 8 người', '8名の会食', '8 人聚餐']),
      foreign: TT(['외국인 손님', 'foreign guests', 'khách nước ngoài', '外国人のお客様', '外國客人']),
      parents: TT(['부모님과', 'with parents', 'cùng bố mẹ', '親と一緒', '與父母同行'])
    }[k] || k;
  }

  /* ── 무한 스크롤 (2026-12-20) ───────────────────────────────
     '20곳 더 보기' 버튼을 없앴다. 목록 끝 센티널(#ikMore)이 화면 근처(720px)에 들어오면
     IntersectionObserver 가 다음 20곳을 자동으로 이어 붙인다.
     불러오는 동안에만 센티널에 「불러오는 중…」을 보여 준다. */
  var IK_PAGE = 20;
  var moreIO = null, moreIOEl = null, moreBusy = false, moreTimer = null, moreWatch = null, moreScrollBound = false;

  function moreLoadingText() {
    return TT(['불러오는 중…', 'Loading…', 'Đang tải…', '読み込み中…', '載入中…']);
  }
  function moreShowLoad(el, on) {
    if (!el) return;
    if (on) {
      el.hidden = false;
      el.classList.add('is-load');
      el.textContent = moreLoadingText();
      el.setAttribute('aria-busy', 'true');
    } else {
      el.classList.remove('is-load');
      el.textContent = '';
      el.removeAttribute('aria-busy');
    }
  }
  function moreCanLoad() {
    return !!(state.items && state.items.length && (state.results || []).length > state.shown);
  }
  /* 결과 그리드가 실제로 보일 때만 무한 스크롤을 돌린다 (2026-12-27).
     첫 화면(dfHomeMode)에서는 결과 그리드(#ikGrid)가 숨겨져 있는데도 #ikMore 가 화면에 남아,
     보이지 않는 그리드에 140ms 마다 20곳씩 계속 붙이며 「불러오는 중…」이 수분간 이어졌다
     (실측: 서울 24,453건 — 1초에 140건씩 로딩). 그리드가 숨겨져 있으면 센티널도 숨기고 관찰·로딩하지 않는다. */
  function moreVisible() {
    var grid = document.getElementById('ikGrid');
    if (!grid || grid.hidden) return false;
    try { if (!grid.getClientRects().length) return false; } catch (e) { if (grid.offsetParent === null) return false; }
    return true;
  }
  function moreSync() {
    var el = document.getElementById('ikMore');
    if (!el) return;
    if (moreCanLoad() && moreVisible()) {
      if (!moreBusy) moreShowLoad(el, false);
      el.hidden = false;
      ensureMoreObserver(el);
    } else if (!moreBusy) {
      el.hidden = true;
      moreShowLoad(el, false);
    }
  }
  function ensureMoreObserver(el) {
    if (!el) return;
    if (!window.IntersectionObserver) {
      if (!moreScrollBound) {
        moreScrollBound = true;
        window.addEventListener('scroll', function () { moreMaybeFill(); }, { passive: true });
      }
      return;
    }
    if (!moreIO) {
      moreIO = new IntersectionObserver(function (ents) {
        for (var i = 0; i < ents.length; i++) {
          if (ents[i].isIntersecting) { ikMoreLoad(); break; }
        }
      }, { root: null, rootMargin: '0px 0px 720px 0px', threshold: 0 });
    }
    if (moreIOEl !== el) {
      if (moreIOEl) { try { moreIO.unobserve(moreIOEl); } catch (e) {} }
      moreIOEl = el;
      try { moreIO.observe(el); } catch (e) {}
    }
  }
  function moreInRange() {
    var el = document.getElementById('ikMore');
    if (!el || el.hidden) return false;
    if (!moreVisible()) return false;
    var r = el.getBoundingClientRect();
    if (!r.height && !r.width) return false;
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    return r.bottom > 0 && r.top < vh + 720;
  }
  function moreMaybeFill() {
    if (moreBusy || !moreCanLoad() || !moreInRange()) return;
    ikMoreLoad();
  }
  /* 다음 20곳 — paint() 전체를 다시 그리지 않고 뒤에만 붙인다. */
  function ikMoreLoad() {
    if (moreBusy || !moreCanLoad() || !moreVisible() || !moreInRange()) { moreSync(); return; }
    moreBusy = true;
    moreShowLoad(document.getElementById('ikMore'), true);
    if (moreTimer) clearTimeout(moreTimer);
    /* 안전장치 — 어떤 이유로든 로딩 상태가 3초 넘게 남으면 풀어 준다(스피너 무한 고정 방지) */
    moreWatch = setTimeout(function () {
      if (moreBusy) { moreBusy = false; moreShowLoad(document.getElementById('ikMore'), false); moreSync(); }
    }, 3000);
    moreTimer = setTimeout(function () {
      moreTimer = null;
      if (moreWatch) { clearTimeout(moreWatch); moreWatch = null; }
      var list = state.results || [];
      var host = document.getElementById('ikGrid');
      var cnt = document.getElementById('ikCount');
      var from = Math.min(state.rendered || 0, list.length);
      var to = Math.min(state.shown + IK_PAGE, list.length);
      state.shown = to;
      if (host) {
        if (to > from) {
          host.insertAdjacentHTML('beforeend', list.slice(from, to).map(cardHTML).join(''));
          state.rendered = to;
        }
      } else {
        state.rendered = 0;
      }
      if (cnt) cnt.textContent = headText({ list: list });
      moreBusy = false;
      moreShowLoad(document.getElementById('ikMore'), false);
      moreSync();
      /* 큰 화면이라 20곳을 붙여도 아직 하단이 화면 근처면 이어서 불러온다. */
      try { requestAnimationFrame(moreMaybeFill); } catch (e) { setTimeout(moreMaybeFill, 30); }
    }, 140);
  }

  function paint() {
    if (!state.items || !state.items.length) {
      state.results = []; state.rendered = 0; moreBusy = false;
      if (moreTimer) { clearTimeout(moreTimer); moreTimer = null; }
      if (moreWatch) { clearTimeout(moreWatch); moreWatch = null; }
      moreSync();
      paintBatchNote();
      return;
    }
    if (moreTimer) { clearTimeout(moreTimer); moreTimer = null; }
    if (moreWatch) { clearTimeout(moreWatch); moreWatch = null; }
    moreBusy = false;
    var res = compute();
    /* 묶음 3사 분석이 끝난 매장의 리뷰 수는 compute() 의 재정렬 점수(rrScore)가 이미 반영한다 —
       예전처럼 점수순으로 따로 다시 세우지 않는다(카테고리 cap·브랜드 cap·한식 강등을 지키기 위해 · 2026-12-22). */
    state.results = res.list;
    /* 포커스 핀(「지도에서 보기」)이 새 결과에 없으면 정리한다 — 목록이 바뀌어도 남아 있지 않게. */
    if (state.focusId) {
      var focusAlive = false;
      for (var fi = 0; fi < res.list.length; fi++) { if (res.list[fi].id === state.focusId) { focusAlive = true; break; } }
      if (!focusAlive) clearFocusMark();
    }

    /* 카드 */
    var host = document.getElementById('ikGrid');
    var note = document.getElementById('ikNote');
    var more = document.getElementById('ikMore');
    var cnt = document.getElementById('ikCount');
    if (host) {
      var slice = res.list.slice(0, state.shown);
      /* P0-4 기준점 카드 — 첫 화면(기본 목록) 맨 위에 '📍 ○○ 근처' 1장 */
      var anchorTop = res.defaultMode ? anchorLandmarkHtml() : '';
      host.innerHTML = anchorTop + slice.map(cardHTML).join('');
      state.rendered = slice.length;
      if (cnt) cnt.textContent = headText(res);
      if (note) {
        var bits = [];
        if (res.catIntent && res.nameOnly) bits.push(TT(['상호에 같은 글자가 들어간 다른 업종 ' + nfmt(res.nameOnly) + '곳은 업종이 달라 목록·지도·집계에서 빼 두었습니다.', nfmt(res.nameOnly) + ' shop(s) with the same word in the name but another category are left out of the list, map and count.', nfmt(res.nameOnly) + ' quán có cùng chữ trong tên nhưng khác ngành đã được tách khỏi danh sách, bản đồ và số đếm.', '店名に同じ文字が入る別業種 ' + nfmt(res.nameOnly) + '店は、業種が違うため一覧・地図・集計から外しました。', '店名含相同字詞但業別不同的 ' + nfmt(res.nameOnly) + ' 家，已從清單、地圖與計數中排除。']));
        if (res.dishFallback) bits.push(TT(['이 지역에 “' + (state.key || '') + '” 전용 매장이 없어 한식 매장 전체를 보여 줍니다. 지역을 넓히거나 다른 음식으로 찾아보세요.', 'No dedicated “' + (state.key || '') + '” shop in this area, so all Korean-food shops are shown. Widen the area or try another dish.', 'Không có quán chuyên “' + (state.key || '') + '” ở khu vực này nên hiển thị toàn bộ quán món Hàn. Hãy mở rộng khu vực hoặc thử món khác.', 'この地域に「' + (state.key || '') + '」専門店がないため、韓食店全体を表示します。地域を広げるか別の料理でお試しください。', '此地區沒有「' + (state.key || '') + '」專門店，因此顯示韓式店家全部。請擴大範圍或改找其他料理。']));
        /* 해외 도시에서 '한식' 등록 매장이 없거나 1~2곳뿐일 때 — 가까운 업종을 함께 보여 준 이유를 밝힌다. */
        /* 피자·파스타 전용 매장이 없는 지역 — 서양식 전체로 넓혀 보여 준 이유를 밝힌다. */
        if (res.wideFallback) bits.push(TT(['이 지역에 “' + (res.wideFallback || '') + '” 전용 매장이 없어, 서양식 매장 ' + nfmt(res.list.length) + '곳을 대신 보여 줍니다.',
          'No dedicated “' + (res.wideFallback || '') + '” shop in this area, so ' + nfmt(res.list.length) + ' Western restaurants are shown instead.',
          'Khu vực này không có quán chuyên “' + (res.wideFallback || '') + '”, nên tạm hiển thị ' + nfmt(res.list.length) + ' quán món Âu.',
          'この地域に「' + (res.wideFallback || '') + '」専門店がないため、代わりに洋食 ' + nfmt(res.list.length) + '店を表示します。',
          '此地區沒有「' + (res.wideFallback || '') + '」專門店，因此改為顯示西式店家 ' + nfmt(res.list.length) + ' 家。']));
        if (res.cuisineFallback) {
          var hanN = nfmt(res.hanCount || 0);
          var allN = nfmt(res.list.length);
          bits.push(res.hanCount
            ? TT(['이 지역에 “한식”으로 등록된 매장이 ' + hanN + '곳뿐이라, 바비큐·아시아 음식처럼 결이 가까운 업종도 함께 보여 줍니다(모두 ' + allN + '곳). 실제 한식당은 사장님이 연동하면 이 목록에 올라갑니다.',
                'Only ' + hanN + ' shop in this area is listed as “Korean”, so nearby categories such as BBQ and Asian food are shown as well (' + allN + ' in total). Korean restaurants appear here once their owner connects.',
                'Khu vực này chỉ có ' + hanN + ' quán đăng ký ngành “món Hàn”, nên hiển thị thêm các ngành gần như BBQ và món Á (tổng ' + allN + ' quán). Quán Hàn thật sẽ xuất hiện khi chủ quán liên kết.',
                'この地域で「韓食」業種に登録されているのは ' + hanN + '店だけのため、焼肉（BBQ）・アジア料理など近い業種も合わせて表示します（計 ' + allN + '店）。実際の韓国食堂はオーナー連携後にここへ掲載されます。',
                '此地區只有 ' + hanN + ' 家登記為「韓式」業別，因此一併顯示燒烤、亞洲料理等鄰近業別（共 ' + allN + ' 家）。實際的韓式餐廳會在老闆連結後出現在這裡。'])
            : TT(['이 지역에 “한식”으로 등록된 매장이 없어, 대신 바비큐·아시아 음식처럼 결이 가까운 업종 ' + allN + '곳을 보여 줍니다. 실제 한식당은 사장님이 연동하면 이 목록에 올라갑니다.',
                'No shop is listed under “Korean” in this area, so ' + allN + ' nearby shops such as BBQ and Asian food are shown instead. Korean restaurants appear here once their owner connects.',
                'Khu vực này chưa có quán đăng ký ngành “món Hàn”, nên tạm hiển thị ' + allN + ' quán thuộc ngành gần như BBQ và món Á. Quán Hàn thật sẽ xuất hiện khi chủ quán liên kết.',
                'この地域に「韓食」業種の店舗が登録されていないため、代わりに焼肉（BBQ）・アジア料理など近い業種 ' + allN + '店を表示します。実際の韓国食堂はオーナー連携後にここへ掲載されます。',
                '此地區沒有登記為「韓式」業別的店家，因此改為顯示燒烤、亞洲料理等鄰近業別 ' + allN + ' 家。實際的韓式餐廳會在老闆連結後出現在這裡。']));
        }
        /* 결과가 5곳 미만이면 「구글 지도에서 더 찾기」 — 공공데이터에 적은 지역·업종만 보여 주는 한계를
           숨기지 않고, 지금 바로 더 찾을 수 있는 길을 준다. (Google Places 보강 API가 준비되면 이 자리에 합산) */
        var gmore = !!(state.key && res.list.length < 5);
        note.hidden = !bits.length && !gmore;
        note.innerHTML = bits.map(function (b) { return '<p>' + esc(b) + '</p>'; }).join('');
        if (gmore) {
          var ga = document.createElement('a');
          ga.className = 'ik-gmore';
          ga.setAttribute('data-ikgmore', '');
          ga.target = '_blank';
          ga.rel = 'noopener';
          ga.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([state.key, RN(state.active, 0)].filter(Boolean).join(' '));
          ga.textContent = TT(['구글 지도에서 더 찾기 ↗', 'See more on Google Maps ↗', 'Xem thêm trên Google Maps ↗', 'Googleマップでさらに探す ↗', '在 Google 地圖找更多 ↗']);
          note.appendChild(ga);
        }
        if (res.catIntent && res.nameOnly) {
          var nb = document.createElement('button');
          nb.type = 'button';
          nb.className = 'ik-nameonly-btn';
          nb.setAttribute('data-iknameonly', '');
          nb.textContent = state.showNameOnly
            ? TT(['이름만 일치하는 ' + nfmt(res.nameOnly) + '곳 다시 숨기기', 'Hide the ' + nfmt(res.nameOnly) + ' name-only matches again', 'Ẩn lại ' + nfmt(res.nameOnly) + ' quán chỉ trùng tên', '店名一致のみ ' + nfmt(res.nameOnly) + '店を再び隠す', '再次隱藏僅店名相符的 ' + nfmt(res.nameOnly) + ' 家'])
            : TT(['이름만 일치하는 ' + nfmt(res.nameOnly) + '곳 보기', 'Show the ' + nfmt(res.nameOnly) + ' name-only matches', 'Xem ' + nfmt(res.nameOnly) + ' quán chỉ trùng tên', '店名一致のみ ' + nfmt(res.nameOnly) + '店を見る', '查看僅店名相符的 ' + nfmt(res.nameOnly) + ' 家']);
          note.appendChild(nb);
        }
      }
      moreShowLoad(more, false);
      moreSync();
      /* 업종 선택기 표시를 실제로 걸린 조건과 맞춘다 — "익산 카페"에서 전체 업종으로 남지 않게. */
      var selC = document.getElementById('ikCat');
      if (selC) {
        var wantC = catSelValue(), hasC = !wantC;
        for (var ci = 0; ci < selC.options.length; ci++) { if (selC.options[ci].value === wantC) { hasC = true; break; } }
        selC.value = hasC ? wantC : '';
      }
      /* 검색어에서 동을 인식해 필터를 걸었으면 행정동 선택기도 같은 값으로 맞춘다. */
      var selD = document.getElementById('ikDong');
      if (selD) {
        var want = state.dong || '', has = !want;
        for (var oi = 0; oi < selD.options.length; oi++) { if (selD.options[oi].value === want) { has = true; break; } }
        selD.value = has ? want : '';
        if (!has) state.dong = '';  /* 이 지역 데이터에 없는 동이면 필터도 비운다 */
      }
    }

    /* 지도: 검색 결과 핀 (조건이 있을 때만 — 초기 화면은 클러스터만) */
    var active = !!(state.key || state.cat || state.dong || state.sit);
    /* 조건이 걸리면 지도에는 그 조건에 맞는 핀만 남긴다 — 지역 전체 클러스터를 내려서
       "카페"를 찾았을 때 지도에도 카페만 보이게 한다(요약·목록·지도 동일 조건). */
    setClusterVisible(!active);
    if (state.map && state.hits) {
      state.hits.clearLayers();
      if (state.hitPlain) state.hitPlain.clearLayers();
      /* 결과가 많지 않으면(800곳 이하) 결과 전체를 핀으로 찍어 목록과 핀 수를 맞춘다.
         800곳을 넘으면 지도 성능을 위해 앞 300곳만 찍고, 목록은 더 보기로 이어진다. */
      var capN = active ? (res.list.length <= 800 ? res.list.length : 300) : 0;
      var cap = res.list.slice(0, capN);
      /* 결과가 20곳 이하면 클러스터 없이 개별 핀으로 찍어, 지도 배율과 무관하게
         상호 라벨이 항상 보이게 한다. 그보다 많으면 클러스터로 묶고 라벨은 상위 15곳만. */
      var plainSmall = !!(active && state.hitPlain && res.list.length <= 20);
      var labelCap = plainSmall ? res.list.length : 15;
      cap.forEach(function (it, idx) {
        var withLabel = active && idx < labelCap;
        var m = L.marker([it.lat, it.lng], { icon: active ? searchPinIcon(it, withLabel) : pinIcon(hitColor(it), true, 'ik-hitpin'), keyboard: false, title: it.name })
          .bindPopup(popupHTML(it), { maxWidth: 262, minWidth: 200, autoPan: true, autoPanPadding: [18, 18] });
        m.__ik = it.id;
        m.on('click', function () { ensurePopupRoom(m); });
        if (plainSmall) state.hitPlain.addLayer(m);
        else state.hits.addLayer(m);
      });
      if (active) {
        var zk = state.key + '|' + state.cat + '|' + state.dong;
        if (state.zoomedKey !== zk) {
          state.zoomedKey = zk;
          flyActive();
        }
      } else if (state.regionFly !== state.active) {
        /* 검색어 없이 지역만 바뀌 때(시·도 → 시·군·구, 지역 검색) 그 지역 전체로 부드럽게 이동 */
        state.regionFly = state.active;
        flyRegion();
      }
    }

    /* 목록을 먼저 그리고, 상위 후보의 3사 종합 분석을 비동기로 붙인다. */
    paintBatchNote();
    if (!batchRun.running) scheduleBatch(400);
  }

  /* ---------------- 부드러운 지도 이동 ----------------
     구글 어스처럼 지금 보이는 위치에서 새 지역·동으로 날아가며 확대한다(약 1.2초).
     지도 인스턴스는 그대로 두고 클러스터 레이어만 갈아 끼운 뒤 이 이동만 시킨다. */
  var FLY_MS = 1200;
  /* 통합 검색(gp)이 결과 좌표로 지도를 옮긴 직후에는 지역 자동 비행(flyActive·flyRegion)을 잠시 멈춘다 —
     서울에서 「케이알시스」를 찾으면 지역 결과 0곳이라 서울 중구 경계로 되돌아가
     광명 정본 핀을 가려 버리던 문제 (2026-12-28 #145608). */
  var flyHoldUntil = 0;
  function holdFly(ms) { flyHoldUntil = Date.now() + (ms || 2600); }
  function flyToBounds(b, opts) {
    if (!state.map || !b) return false;
    var o = opts || {};
    try {
      var fo = {
        maxZoom: o.maxZoom || 15,
        duration: (o.duration || FLY_MS) / 1000,
        easeLinearity: 0.22
      };
      if (o.paddingTopLeft) fo.paddingTopLeft = o.paddingTopLeft;
      if (o.paddingBottomRight) fo.paddingBottomRight = o.paddingBottomRight;
      else if (o.padding) fo.padding = o.padding;
      state.map.flyToBounds(b, fo);
      state.flyAt = Date.now();
      return true;
    } catch (e) { return false; }
  }
  /* 결과 핀 전체(없으면 지역 경계)로 이동 — "보라동 맛집"이면 보라동 매장이 꽉 차게.
     2026-12-21 — 결과 1곳이면 그 매장으로 바로 줌인(17), 2곳 이상이면 검색된 매장들이
     한눈에 꽉 차게 fitBounds(상·하·좌·우 여백 56, 최대 17). 상단 검색 오버레이가 있는
     화면에서는 오버레이 높이만큼 위쪽 여백을 더 줘서 핀·라벨이 가리지 않게 한다. */
  function flyActive() {
    if (Date.now() < flyHoldUntil) return false;
    var list = state.results || [];
    if (list.length) {
      var pts = [];
      for (var i = 0; i < list.length && i < 300; i++) {
        var a = Number(list[i].lat), o = Number(list[i].lng);
        if (isFinite(a) && isFinite(o) && Math.abs(a) <= 90 && Math.abs(o) <= 180 && !(a === 0 && o === 0)) pts.push([a, o]);
      }
      if (!pts.length) return flyRegion();
      if (pts.length === 1) {
        try {
          var c = state.map && state.map.getContainer ? state.map.getContainer() : null;
          var vis = !!(c && c.offsetWidth && c.offsetHeight);
          state.map.setView(pts[0], 17, { animate: vis });
          state.flyAt = Date.now();
          return true;
        } catch (e) { return flyRegion(); }
      }
      var topPad = 56;
      try {
        var topEl = document.getElementById('dfMapTop');
        if (topEl && topEl.offsetHeight) topPad = Math.max(56, Math.min(190, topEl.offsetHeight + 14));
      } catch (e) {}
      return flyToBounds(L.latLngBounds(pts), { maxZoom: 17, duration: 800, paddingTopLeft: [56, topPad], paddingBottomRight: [56, 56] });
    }
    return flyRegion();
  }
  function flyRegion() {
    if (Date.now() < flyHoldUntil) return false;
    if (!state.bounds) return false;
    return flyToBounds(L.latLngBounds(state.bounds).pad(0.05), { maxZoom: 14 });
  }

  /* ---------------- scan ---------------- */
  function scan() {
    if (!state.map || !state.items) return null;
    var b;
    try { b = state.map.getBounds(); } catch (e) { return null; }
    if (!b) return null;
    var inb = state.items.filter(function (it) { return b.contains([it.lat, it.lng]); });
    var byCat = {}, byDong = {};
    inb.forEach(function (it) {
      byCat[it.catL] = (byCat[it.catL] || 0) + 1;
      byDong[it.dong] = (byDong[it.dong] || 0) + 1;
    });
    var catTop = Object.keys(byCat).sort(function (a, b2) { return byCat[b2] - byCat[a]; }).slice(0, 4);
    var dongTop = Object.keys(byDong).sort(function (a, b2) { return byDong[b2] - byDong[a]; }).slice(0, 3);
    var box = document.getElementById('ikScan');
    if (box) {
      box.hidden = false;
      box.innerHTML = inb.length
        ? '<div class="ik-scan-h">' + TT(['이 지도 안 통합 DB 매장 ' + nfmt(inb.length) + '곳 · ' + RN(state.active, 0), nfmt(inb.length) + ' integrated-DB stores in this map · ' + RN(state.active, 1), nfmt(inb.length) + ' quán trong CSDL tích hợp ở bản đồ này · ' + RN(state.active, 2), 'この地図内の統合DB店舗 ' + nfmt(inb.length) + '店 · ' + RN(state.active, 3), '此地圖內整合資料庫店家 ' + nfmt(inb.length) + ' 家 · ' + RN(state.active, 4)]) + '</div>' +
          '<p class="ik-scan-l">' + catTop.map(function (c) { return esc(c) + ' ' + nfmt(byCat[c]); }).join(' · ') + '</p>' +
          '<p class="ik-scan-l">' + TT(['동네', 'Areas', 'Phường', '地域', '區域']) + ': ' + dongTop.map(function (d) { return esc(d) + ' ' + nfmt(byDong[d]); }).join(' · ') + '</p>' +
          '<p class="ik-scan-n">' + TT(['AIDODO 통합 DB 기준입니다. 영업시간·메뉴는 사장님 연동 전이라 표시하지 않습니다.', 'Based on the AIDODO integrated DB. Hours and menus are not shown before the owner links the store.', 'Theo CSDL tích hợp AIDODO. Giờ và thực đơn chưa hiển thị trước khi chủ quán liên kết.', 'AIDODO統合DB基準です。営業時間・メニューはオーナー連携前のため表示しません。', '依 AIDODO 整合資料庫。營業時間與菜單在老闆連結前不顯示。']) + '</p>'
        : '<span>' + TT(regionLine(state.active, 'scanEmpty', 0)) + '</span>';
    }
    return { count: inb.length, byCat: byCat, byDong: byDong };
  }

  /* ---------------- store detail modal ---------------- */
  function modal() {
    var el = document.getElementById('ikModal');
    if (el) return el;
    el = document.createElement('div');
    el.className = 'modal ik-modal';
    el.id = 'ikModal';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.hidden = true;
    el.innerHTML = '<div class="modal-veil" data-ikclose></div><div class="modal-card ik-modal-card" role="document">' +
      '<div class="modal-head"><div><h3 id="ikModalTitle"></h3><p id="ikModalSub"></p></div>' +
      '<button type="button" class="modal-x" data-ikclose aria-label="' + TT(['닫기', 'Close', 'Đóng', '閉じる', '關閉']) + '">✕</button></div>' +
      '<div class="modal-body" id="ikModalBody"></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-ikclose]')) closeModal();
    });
    return el;
  }
  function closeModal() {
    var el = document.getElementById('ikModal');
    if (el) { el.hidden = true; el.classList.remove('open'); document.body.style.overflow = ''; }
  }
  function findItem(id) {
    return (state.items || []).filter(function (x) { return x.id === id; })[0];
  }
  function openDetail(id, focusRate) {
    var it = findItem(id);
    if (!it) return;
    /* 2026-12-21 — 다크 모달로 지도를 가리지 않고, 지도 아래 밝은 화이트 바텀 시트(앱)로 연다 */
    if (typeof window.KAMF_STORE_DETAIL_BY_ID === 'function') {
      if (window.KAMF_STORE_DETAIL_BY_ID(id, { focusRate: !!focusRate })) return;
    }
    var ex = isExt(state.active);
    lastOpenedId = id;
    var el = modal();
    document.getElementById('ikModalTitle').textContent = it.name;
    var alt = [it.nameEn, it.nameKo, it.nameVi, it.nameLocal].filter(function (v, i, a) { return v && v !== it.name && a.indexOf(v) === i; }).join(' · ');
    document.getElementById('ikModalSub').textContent = (alt ? alt + ' · ' : '') + catLine(it);
    var flags = [];
    if (it.flags & 1) flags.push(TT(['백년가게', '100-year store', 'quán 100 năm', '百年店', '百年老店']));
    if (it.flags & 2) flags.push(TT(['백년소공인', '100-year small maker', 'cơ sở 100 năm', '百年小工人', '百年小工匠']));
    var waNum = String(it.wa || '').replace(/[^0-9]/g, '');
    var gmap = googleMapsHref(it);
    var gsearch = googleNameSearchHref(it);
    document.getElementById('ikModalBody').innerHTML =
      '<div class="ik-m-hero">' +
        thumbHTML(it, 'ik-thumb-lg') +
        '<div class="ik-m-hero-t">' +
          '<div class="ik-m-badges">' +
            '<span class="ik-pill">' + esc(cat5(it.catL || '')) + '</span>' +
            flags.map(function (f) { return '<span class="ik-tag gold">' + esc(f) + '</span>'; }).join('') +
          '</div>' +
          '<p class="ik-m-addr">' + esc(it.addr) + (it.phone ? ' · ' + esc(it.phone) : '') + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="ik-glinks ik-glinks-modal">' +
        '<a class="ik-gbtn is-map" href="' + esc(gmap) + '" target="_blank" rel="noopener noreferrer">🗺️ ' + TT(['구글 지도에서 보기', 'Open in Google Maps', 'Xem trên Google Maps', 'Googleマップで見る', '在 Google 地圖查看']) + '</a>' +
        (googleHasPlaceId(it) ? '' : '<a class="ik-gbtn ik-gbtn-sub" href="' + esc(gsearch) + '" target="_blank" rel="noopener noreferrer">🔍 ' + TT(['구글에서 이름으로 찾아보기', 'Search on Google by name', 'Tìm trên Google theo tên', 'Googleで名前で探す', '在 Google 依名稱搜尋']) + '</a>') +
        (ex ? '' : '<a class="ik-gbtn" href="https://map.naver.com/p/search/' + encodeURIComponent(it.name + ' ' + it.addr) + '" target="_blank" rel="noopener">' + TT(['네이버', 'Naver', 'Naver', 'ネイバー', 'Naver']) + ' ↗</a>') +
        '<a class="ik-gbtn" href="https://map.kakao.com/?q=' + encodeURIComponent(it.name + ' ' + it.addr) + '" target="_blank" rel="noopener">' + TT(['카카오', 'Kakao', 'Kakao', 'カカオ', 'Kakao']) + ' ↗</a>' +
      '</div>' +
      '<dl class="ik-kv">' +
        '<div><dt>' + TT(['주소', 'Address', 'Địa chỉ', '住所', '地址']) + '</dt><dd>' + esc(it.addr) + '</dd></div>' +
        '<div><dt>' + TT(['행정동', 'Area', 'Phường', '行政洞', '行政區']) + '</dt><dd>' + esc(dongPair(it)) + '</dd></div>' +
        '<div><dt>' + TT(['업종', 'Category', 'Ngành', '業種', '業別']) + '</dt><dd>' + esc(uniqCats([it.catL, it.catM, it.catS].filter(Boolean).map(cat5)).join(' · ')) + '</dd></div>' +
        (it.phone ? '<div><dt>' + TT(['전화', 'Phone', 'Điện thoại', '電話', '電話']) + '</dt><dd>' + esc(it.phone) + '</dd></div>' : '') +
        (it.hours ? '<div><dt>' + TT(['영업시간', 'Hours', 'Giờ mở cửa', '営業時間', '營業時間']) + '</dt><dd>' + esc(it.hours) + '</dd></div>' : '') +
        (it.website ? '<div><dt>' + TT(['홈페이지', 'Website', 'Trang web', 'サイト', '網站']) + '</dt><dd><a href="' + esc(it.website.indexOf('http') === 0 ? it.website : 'http://' + it.website) + '" target="_blank" rel="noopener">' + esc(it.website) + ' ↗</a></dd></div>' : '') +
        (it.floor ? '<div><dt>' + TT(['층', 'Floor', 'Tầng', '階', '樓層']) + '</dt><dd>' + esc(it.floor) + '</dd></div>' : '') +
      '</dl>' +
      '<div class="ik-live-host" id="ikRateHost"></div>' +
      '<div class="ik-m-acts">' +
        '<button type="button" class="ik-btn" data-ikfocus="' + esc(it.id) + '">' + TT(['지도에서 보기', 'Show on map', 'Xem trên bản đồ', '地図で表示', '在地圖顯示']) + '</button>' +
        '<button type="button" class="ik-btn p" data-ikconsent="' + esc(it.name) + '">' + TT(['이 매장 사장님이신가요? 무료 등록', 'Do you own this store? List it free', 'Bạn là chủ quán? Đăng ký miễn phí', 'この店舗のオーナーですか？無料登録', '您是這家店老闆？免費登錄']) + '</button>' +
      '</div>';
    el.hidden = false;
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
    var host = document.getElementById('ikRateHost');
    mountRate(host, { id: it.id, name: it.name, address: it.addr, dong: it.dong, lat: it.lat, lng: it.lng, google_place_id: it.google_place_id || '', catL: it.catL || '', catM: it.catM || '', catS: it.catS || '' }, false);
    if (focusRate && host) {
      setTimeout(function () {
        try { host.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
      }, 80);
    }
  }

  /* 구글·네이버·KAMF 평점 비교 카드 (실증 매장/공공데이터 매장 공용) */
  function LV(v) { return Array.isArray(v) ? TT(v) : v; }
  function ratingBlock(ext) {
    var g = ext && ext.google, n = ext && ext.naver, k = ext && ext.kamf;
    function cell(title, body, foot, cls) {
      return '<article class="ik-rate ' + (cls || '') + '"><p class="ik-rate-h">' + esc(title) + '</p>' + body + (foot ? '<p class="ik-rate-f">' + esc(LV(foot)) + '</p>' : '') + '</article>';
    }
    var pending = '<p class="ik-rate-v">' + TT(['미연동', 'Not linked', 'Chưa liên kết', '未連携', '未連結']) + '</p>';
    var gBody = (g && g.state === 'linked') ? '<p class="ik-rate-v">' + esc(LV(g.value)) + '</p>' + (g.note ? '<p class="ik-rate-n">' + esc(LV(g.note)) + '</p>' : '') : pending;
    var nBody = (n && n.state === 'linked') ? '<p class="ik-rate-v">' + esc(LV(n.value)) + '</p>' + (n.note ? '<p class="ik-rate-n">' + esc(LV(n.note)) + '</p>' : '') : pending;
    var kBody = '<p class="ik-rate-v">' + esc(k ? LV(k.value) : TT(['KAMF 리뷰 0건 (비교 대기)', 'KAMF reviews 0 (awaiting compare)', 'Đánh giá KAMF 0 (chờ so sánh)', 'KAMFレビュー0件（比較待ち）', 'KAMF 評論 0 件（待比較）'])) + '</p>' +
      (k && k.note ? '<p class="ik-rate-n">' + esc(LV(k.note)) + '</p>' : '');
    var links = '';
    if (g && g.url) links += '<a href="' + esc(g.url) + '" target="_blank" rel="noopener">Google Maps ↗</a>';
    if (n && n.url) links += '<a href="' + esc(n.url) + '" target="_blank" rel="noopener">NAVER Place ↗</a>';
    if (ext && ext.kakao) links += '<a href="' + esc(ext.kakao) + '" target="_blank" rel="noopener">Kakao Map ↗</a>';
    return '<section class="ik-ratings">' +
      '<h4>' + TT(['구글 · 네이버 · KAMF 평점·리뷰 비교', 'Google · Naver · KAMF ratings compared', 'So sánh điểm Google · Naver · KAMF', 'Google・Naver・KAMF 評価比較', 'Google · Naver · KAMF 評分比較']) + '</h4>' +
      '<div class="ik-rate-grid">' +
        cell('Google', gBody, g && g.foot, 'g') +
        cell('NAVER', nBody, n && n.foot, 'n') +
        cell('KAMF', kBody, k && k.foot, 'k') +
      '</div>' +
      (links ? '<p class="ik-rate-links">' + TT(['확인한 원본 페이지: ', 'Verified source pages: ', 'Trang nguồn đã kiểm tra: ', '確認した原本ページ: ', '已確認的來源頁面：']) + links + '</p>' : '') +
      '<p class="ik-rate-note">' + TT(['평점·리뷰 숫자는 확인된 값만 표시합니다. 미연동 매장은 사장님이 로그인하시면 AI가 상호·주소 기준으로 구글 지도·네이버 플레이스 URL과 영업정보를 찾아 연결합니다.', 'Only verified rating and review values are shown. For unlinked stores, once the owner signs in, the AI finds the Google Maps and Naver Place URLs and business details by name and address and connects them.', 'Chỉ hiển thị điểm và đánh giá đã xác nhận. Với quán chưa liên kết, khi chủ quán đăng nhập, AI sẽ tìm URL Google Maps và Naver Place cùng thông tin kinh doanh theo tên và địa chỉ để liên kết.', '評価・口コミの数値は確認できた値のみ表示します。未連携の店舗は、オーナーがログインした後にAIが店名・住所でGoogleマップとNaverプレイスのURL、営業情報を探して連携します。', '評分與評論只顯示已確認的值。未連結的店家，老闆登入後 AI 會依店名與地址找出 Google 地圖、Naver Place URL 與營業資訊並連結。']) + '</p>' +
      '</section>';
  }

  /* ---------------- 실시간 평점·리뷰 (b2b-aidodo-api · /v1/kamf/place-analyze) -------------
     손님이 매장 상세를 열면 구글·네이버·카카오를 그 자리에서 조회해 KAMF까지 4칸으로 비교한다.
     원칙: 응답에 있는 확인된 값만 그린다. link_only·unavailable·오류는 수치 없이 “미확인 · 바로가기”.
     같은 매장은 6시간 동안 localStorage·메모리 캐시로 즉시 표시한다. */
  var RATE_API = String(window.AIDODO_API_BASE || 'https://api.aidodo.kr').replace(/\/+$/, '') + '/v1/kamf/place-analyze';
  var RATE_TTL = 6 * 60 * 60 * 1000;
  var RATE_TIMEOUT = 25000;
  var RATE_LS = 'kamf.rate.v3:';
  var RATE_MEM = {}, RATE_INFLIGHT = {}, LIVE_HOSTS = [], lastOpenedId = '';

  function rateKey(o) {
    return [o.id || '', x_name(o.name), x_name(o.address || ''), o.store_key || ''].join('|');
  }
  /* 구글 후보 확정 가드 — 매처()는 근거가 없거나 2km 넘게 떨어진 후보에 score<=0 을 준다.
     예: 'A'memoir cafe & sweets'(81 Nguyễn Thiện Thuật) 에 4km 밖 'A'memoir Cafe & Kitchen'이
     후보 1번으로 붙어 4.2점(257) 평점이 올라왔다(2026-12-22).
     2026-12-22 의장 제보: 'Chivas'(나트랑 식료품·주류) 에 44m 밖 'Cigar & Wine Nha Trang'이
     좌표 근접(44m) 하나로 붙어 4.7점(62) 이 올라왔는데, 매처는 confidence 가 low 면 후보 1번을
     그대로 고르므로(low·score 20·evidence 에 상호 근거 없음) score<=0 가드를 통과했다.
     → 저신뢰 매칭(score<=0 · confidence low · 상호 근거 없음)이나 검증 안 된 place_id 의
     평점·리뷰·링크·AI 요약은 쓰지 않고 '평점 미확인'으로 둔다. */
  function ratePidValid(pid) { return /^Ch[A-Za-z0-9_-]{10,}$/.test(String(pid || '')); }
  function googleRateTrusted(g, o, data) {
    if (!g) return false;
    var qpid = (o && (o.google_place_id || o.place_id)) || '';
    /* ① 함께 가진 진짜 Google place_id 와 응답 placeId 가 같은 구글 장소면 검증된 매칭이다
       (예: 'GoGi House' → 구글 상호 '고기 하우스', '77 Hoàng Diêu' → '77 Hoàng Diệu'). */
    if (ratePidValid(qpid) && g.placeId && String(g.placeId) === String(qpid)) return true;
    var m = g.match;
    if (!m || typeof m.score !== 'number' || !isFinite(m.score) || m.score <= 0) return false;
    /* ② 매장 DB 가 검증한 place_id 보유 매장의 묶음 분석(places-batch-score)은 placeId·name 을
       내려주지 않는다 — 위치 좌표도 구글에서 온 값이므로 점수>0 인 구글 후보는 같은 매장으로 본다
       (예: 'GoGi House' 묶음 결과: 좌표 근접(0m)·score 20·placeId 없음). */
    if (data && data.batch && ratePidValid(qpid) && !g.placeId) return true;
    /* ③ 근거는 상호 일치(40점) 또는 상호 포함(25점)+좌표·주소 근거(≥20점, score≥45)만 인정.
       좌표 근접만으로 붙은 후보(상호 불일치)는 점수가 있어도 차단한다. */
    var ev = (m.evidence && m.evidence.length) ? m.evidence : null;
    if (!ev) return false;
    var exact = false, part = false, far = false;
    for (var i = 0; i < ev.length; i++) {
      var s = String(ev[i] || '');
      if (s.indexOf('상호명 일치') === 0) exact = true;
      else if (s.indexOf('상호명 포함') === 0) part = true;
      if (s.indexOf('좌표 멀음') === 0) far = true;
    }
    if (far) return false;
    if (exact && m.score >= 25) return true;
    if (part && m.score >= 45) return true;
    return false;
  }
  function sanitizeRateData(data, o) {
    if (!data || !data.platforms) return data;
    var g = data.platforms.google;
    if (!g || (g.status !== 'ok' && g.status !== 'link_only')) return data;
    if (googleRateTrusted(g, o, data)) return data;
    var out = {}, k;
    for (k in data) if (Object.prototype.hasOwnProperty.call(data, k)) out[k] = data[k];
    var plats = {};
    for (k in data.platforms) if (Object.prototype.hasOwnProperty.call(data.platforms, k)) plats[k] = data.platforms[k];
    var g2 = {};
    for (k in g) if (Object.prototype.hasOwnProperty.call(g, k)) g2[k] = g[k];
    g2.status = 'unavailable';
    g2.reason = 'no_match';
    g2.url = null;
    g2.rating = null;
    g2.reviewCount = null;
    g2.keywords = [];
    g2.rejected = 'match_unverified';
    plats.google = g2;
    out.platforms = plats;
    out.kamf_score = null;   /* 남은 플랫폼이 있으면 그것만으로 다시 계산한다 */
    var used = (data.score_basis && data.score_basis.used) ? data.score_basis.used.filter(function (x) { return x !== 'google'; }) : [];
    out.score_basis = { used: used, reviews: null, weight: 0 };
    out.ai_summary = '';     /* 잘못 매칭된 매장 수치로 만든 요약은 싣지 않는다 */
    out.match_untrusted = true;
    if (out.links) {
      var lk = {};
      for (k in out.links) if (Object.prototype.hasOwnProperty.call(out.links, k)) lk[k] = out.links[k];
      lk.google = null;
      out.links = lk;
    }
    return out;
  }
  /* 캐시에는 응답 원본을 그대로 저장하고, 매장별 검증(저장 place_id · 상호 일치)은 읽을 때
     o(매장의 google_place_id 포함)와 함께 sanitizeRateData 로 한다 — 같은 캐시라도 불러오는
     매장 정보에 따라 오매칭을 걸러 낼 수 있다(2026-12-22). */
  function rateCacheGet(key, o) {
    var m = RATE_MEM[key];
    if (m && m.at && (Date.now() - m.at) < RATE_TTL) return { at: m.at, live: m.live, data: sanitizeRateData(m.data, o) };
    try {
      var raw = window.localStorage.getItem(RATE_LS + key);
      if (raw) {
        var j = JSON.parse(raw);
        if (j && j.at && j.data && (Date.now() - j.at) < RATE_TTL) { RATE_MEM[key] = j; return { at: j.at, live: j.live, data: sanitizeRateData(j.data, o) }; }
      }
    } catch (e) {}
    return null;
  }
  function rateCacheSet(key, data, live) {
    var j = { at: Date.now(), data: data };
    if (live) j.live = true;
    RATE_MEM[key] = j;
    try {
      var keys = [], i;
      for (i = 0; i < window.localStorage.length; i++) {
        var k = window.localStorage.key(i);
        if (k && k.indexOf(RATE_LS) === 0) keys.push(k);
      }
      if (keys.length > 60) {
        keys.slice(0, keys.length - 60).forEach(function (k) { window.localStorage.removeItem(k); });
      }
      window.localStorage.setItem(RATE_LS + key, JSON.stringify(j));
    } catch (e) {}
  }
  function locCode() {
    return { ko: 'ko-KR', en: 'en-US', vi: 'vi-VN', ja: 'ja-JP', zh: 'zh-TW' }[curLang()] || 'ko-KR';
  }
  function timeText(ms) {
    var d = new Date(ms);
    try {
      return d.toLocaleTimeString(locCode(), { hour: '2-digit', minute: '2-digit', hour12: false });
    } catch (e) { return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  }
  function fallbackLinks(o) {
    var q = String(o.name || '') + ' ' + String(o.address || '');
    var g = googleMapsHref({ name: o.name, addr: o.address, lat: o.lat, lng: o.lng, google_place_id: o.google_place_id || '' });
    return {
      google: g,
      naver: 'https://map.naver.com/p/search/' + encodeURIComponent(q),
      kakao: 'https://map.kakao.com/?q=' + encodeURIComponent(q)
    };
  }

  function fetchRate(o, force) {
    var key = rateKey(o);
    if (RATE_INFLIGHT[key] && !force) return RATE_INFLIGHT[key];
    var qs = [];
    function add(k, v) { if (v != null && v !== '') qs.push(k + '=' + encodeURIComponent(v)); }
    add('name', o.name);
    add('address', o.address);
    add('dong', o.dong);
    add('lat', o.lat);
    add('lng', o.lng);
    add('store_key', o.store_key);
    add('google_place_id', o.google_place_id);
    if (force) add('refresh', '1');
    var url = RATE_API + (qs.length ? '?' + qs.join('&') : '');
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) {} } }, RATE_TIMEOUT);
    var p = fetch(url, { method: 'GET', mode: 'cors', cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        if (!r.ok) { var e = new Error('http_' + r.status); e.status = r.status; throw e; }
        return r.json();
      })
      .then(function (j) {
        if (!j || j.ok !== true) { var e2 = new Error('api_' + ((j && j.error) || 'error')); e2.status = 400; throw e2; }
        rateCacheSet(key, j);
        return sanitizeRateData(j, o);
      });
    p.then(function () { clearTimeout(timer); }, function () { clearTimeout(timer); });
    RATE_INFLIGHT[key] = p;
    p.then(function () { if (RATE_INFLIGHT[key] === p) delete RATE_INFLIGHT[key]; },
           function () { if (RATE_INFLIGHT[key] === p) delete RATE_INFLIGHT[key]; });
    return p;
  }

  var RATE_L = {
    head: ['구글 · 네이버 · 카카오 · KAMF 평점·리뷰 실시간 비교', 'Google · Naver · Kakao · KAMF ratings compared live', 'So sánh trực tiếp điểm Google · Naver · Kakao · KAMF', 'Google・Naver・Kakao・KAMF 評価のリアルタイム比較', 'Google · Naver · Kakao · KAMF 評分即時比較'],
    refresh: ['다시 조회', 'Refresh', 'Làm mới', '再取得', '重新查詢'],
    liveAt: ['실시간 조회 ', 'Live check ', 'Tra cứu trực tiếp ', 'リアルタイム取得 ', '即時查詢 '],
    cacheAt: ['저장된 조회값 ', 'Cached result ', 'Kết quả đã lưu ', '保存した取得値 ', '已存查詢值 '],
    verifiedOnly: [' · 확인된 값만 표시', ' · verified values only', ' · chỉ giá trị đã xác nhận', ' · 確認できた値のみ', ' · 僅顯示已確認值'],
    noRating: ['별점 표시 없음', 'no star score shown', 'không hiện điểm sao', '星評価の表示なし', '未顯示星等'],
    unverified: ['미확인 · 바로가기', 'Unverified · open page', 'Chưa xác nhận · mở trang', '未確認 · ページを開く', '未確認 · 前往頁面'],
    notListed: ['미등록 · 바로가기', 'Not listed · open page', 'Chưa đăng ký · mở trang', '未登録 · ページを開く', '未登錄 · 前往頁面'],
    open: ['바로가기 ↗', 'Open ↗', 'Mở ↗', '開く ↗', '前往 ↗'],
    visitor: ['방문자 리뷰 ', 'visitor ', 'khách ', '訪問者', '訪客'],
    blog: ['블로그 리뷰 ', 'blog ', 'blog ', 'ブログ', '部落格'],
    reviews: ['리뷰 ', 'reviews ', 'đánh giá ', '口コミ', '評論'],
    ratingsN: ['평점 참여 ', 'ratings ', 'lượt chấm ', '評価', '評分'],
    found: ['확인', 'found', 'đã thấy', '確認', '已確認'],
    kamfReview: ['리뷰 0건', '0 reviews', '0 đánh giá', '口コミ0件', '評論 0 件'],
    kamfUnit: ['건', 'reviews', 'đánh giá', '件', '則'],
    kamfNoteN: ['KAMF에 등록된 손님 리뷰', 'guest reviews registered on KAMF', 'đánh giá khách đã đăng trên KAMF', 'KAMFに登録された来店客の口コミ', '已登錄到 KAMF 的客人評論'],
    kamfNote: ['손님 검증 리뷰 · 사장님 연동 전', 'verified guest reviews · owner not linked', 'đánh giá đã xác minh · chưa liên kết', '来店検証レビュー · オーナー未連携', '來店驗證評論 · 老闆未連結'],
    sum: ['KAMF 한 줄 요약', 'KAMF summary', 'Tóm tắt KAMF', 'KAMFの一行要約', 'KAMF 一行摘要'],
    sources: ['원본 페이지: ', 'Source pages: ', 'Trang nguồn: ', '原本ページ: ', '來源頁面：'],
    /* KAMF 추천 점수 — 세 플랫폼에서 확인된 평점만 모아 리뷰 수로 가중 평균한 대표 점수 */
    pick: ['KAMF 추천', 'KAMF pick', 'KAMF gợi ý', 'KAMFおすすめ', 'KAMF 推薦'],
    pickHead: ['KAMF 추천 점수', 'KAMF recommendation', 'Điểm KAMF gợi ý', 'KAMFおすすめスコア', 'KAMF 推薦分數'],
    basis3: ['3사 종합', '3 sources', '3 nguồn', '3サイト総合', '3 家綜合'],
    basis2: ['2사 종합', '2 sources', '2 nguồn', '2サイト総合', '2 家綜合'],
    basisOne: ['{n} 기준', '{n} only', 'chỉ {n}', '{n}のみ', '僅 {n}'],
    analysing: ['분석 중', 'analysing', 'đang phân tích', '分析中', '分析中'],
    doneNoRating: ['KAMF 분석 완료 · 평점 없음', 'KAMF checked · no rating', 'KAMF đã kiểm tra · chưa có điểm', 'KAMF確認済み · 評価なし', 'KAMF 已查 · 無評分'],
    noMatch: ['평점 미확인', 'Rating unverified', 'Chưa xác nhận điểm', '評価未確認', '評分未確認'],
    srcRating: ['{n} 평점', '{n} rating', 'Điểm {n}', '{n}の評価', '{n} 評分'],
    recNote: ['확인된 공개 평점만 리뷰 수로 가중 평균하고, 표본이 적은 매장은 평균(4.2) 쪽으로 보정합니다. 만점(5.0)은 표시하지 않으며, 없는 점수는 만들지 않습니다.', 'A review-weighted average of the public ratings actually read; small samples are pulled toward the average (4.2). A perfect 5.0 is never shown, and no score is invented.', 'Trung bình có trọng số theo số đánh giá của các điểm công khai đọc được; mẫu ít được kéo về mức trung bình (4.2). Không hiển thị điểm tuyệt đối 5.0 và không tạo điểm giả.', '公開ページで確認できた評価のみを口コミ数で加重平均し、件数が少ない店は平均（4.2）側に補正します。満点（5.0）は表示せず、ない点数は作りません。', '僅以實際讀取到的公開評分依評論數加權平均，樣本少的店家會向平均（4.2）校正。不顯示滿分 5.0，也不編造分數。'],
    recBasisRev: ['리뷰 ', 'reviews ', 'đánh giá ', '口コミ', '評論 '],
    recNoRatingYet: ['확인된 리뷰만 있고 별점은 아직 없습니다.', 'Reviews were found but no star score yet.', 'Có đánh giá nhưng chưa có điểm sao.', '口コミは確認できましたが星評価はまだありません。', '已確認評論，但尚無星等。'],
    reviewHead: ['KAMF 리뷰 분석', 'KAMF review analysis', 'Phân tích đánh giá KAMF', 'KAMF口コミ分析', 'KAMF 評論分析'],
    reviewKws: ['리뷰·매장 키워드', 'Review and place keywords', 'Từ khoá đánh giá · quán', '口コミ・店舗キーワード', '評論 · 店家關鍵字'],
    reviewPending: ['공개 페이지에서 확인된 평점·리뷰 수만 반영했습니다. 리뷰 본문 키워드가 수집되면 이 자리에 표시하며, 없는 리뷰를 지어내지 않습니다.', 'Only the ratings and review counts read from the public pages are reflected. Review keywords appear here once collected; no review is invented.', 'Chỉ phản ánh điểm và số đánh giá đọc được từ trang công khai. Từ khoá nội dung đánh giá sẽ hiện ở đây khi thu thập được; không bịa đánh giá.', '公開ページで確認できた評価・口コミ数のみ反映しています。口コミ本文のキーワードは取得でき次第ここに表示し、ない口コミは作りません。', '僅反映公開頁面確認到的評分與評論數。評論本文關鍵字收集後會顯示於此，不編造評論。'],
    kamfOwn: ['KAMF 리뷰', 'KAMF reviews', 'Đánh giá KAMF', 'KAMF口コミ', 'KAMF 評論'],
    note: ['평점·리뷰 수·키워드는 조회 시점에 공개 페이지에서 확인된 값입니다. 확인하지 못한 값은 수치 없이 “미확인”으로 두고, 없는 숫자를 만들지 않습니다.', 'Ratings, review counts and keywords are what the public pages showed at the time of the check. Anything unread stays “unverified” with a link — no number is invented.', 'Điểm, số đánh giá và từ khoá là giá trị đọc được trên trang công khai tại thời điểm tra cứu. Giá trị không đọc được để “chưa xác nhận” kèm liên kết, không tạo số.', '評価・口コミ数・キーワードは取得時点で公開ページから確認できた値です。確認できない値は数値を作らず「未確認」とリンクで示します。', '評分、評論數與關鍵字為查詢當下於公開頁面確認到的值。未確認的項目不編造數字，保留「未確認」與連結。'],
    loading: ['구글·네이버·카카오에서 평점·리뷰를 확인하는 중입니다…', 'Checking ratings and reviews on Google, Naver and Kakao…', 'Đang kiểm tra điểm và đánh giá trên Google, Naver, Kakao…', 'Google・Naver・Kakaoで評価・口コミを確認しています…', '正在 Google、Naver、Kakao 查詢評分與評論…'],
    loadingN: ['처음 조회는 서버 기동으로 몇 초 더 걸릴 수 있습니다.', 'The first check can take a few extra seconds while the server starts.', 'Lần tra cứu đầu có thể lâu hơn vài giây do máy chủ khởi động.', '初回はサーバー起動のため数秒かかることがあります。', '首次查詢因伺服器啟動可能多花幾秒。'],
    errTitle: ['실시간 조회에 실패했습니다', 'The live check failed', 'Tra cứu trực tiếp thất bại', 'リアルタイム取得に失敗しました', '即時查詢失敗'],
    err429: ['요청이 잠시 몰렸습니다. 1분 뒤 다시 시도해 주세요.', 'Too many requests. Try again in a minute.', 'Quá nhiều yêu cầu. Thử lại sau một phút.', 'リクエストが集中しています。1分後に再度お試しください。', '請求過多，請於一分鐘後再試。'],
    errNet: ['서버 응답이 없습니다. 잠시 후 다시 시도해 주세요.', 'No response from the server. Try again shortly.', 'Máy chủ không phản hồi. Thử lại sau.', 'サーバーから応答がありません。しばらくして再度お試しください。', '伺服器無回應，請稍後再試。'],
    errOther: ['값을 읽지 못했습니다. 아래 링크에서 직접 확인하실 수 있습니다.', 'Could not read the values. You can check them on the links below.', 'Không đọc được giá trị. Bạn có thể xem qua liên kết bên dưới.', '値を読み取れませんでした。下のリンクでご確認ください。', '未能讀取值，可透過下方連結確認。'],
    noRatingYet: ['평점 없음 · 바로가기', 'No rating yet · open page', 'Chưa có điểm · mở trang', '評価なし · ページを開く', '尚無評分 · 前往頁面'],
    reasonNoRating: ['매장은 확인했지만 평점·리뷰가 아직 없습니다.', 'The place is confirmed but has no rating or reviews yet.', 'Đã xác nhận quán nhưng chưa có điểm hay đánh giá.', '店舗は確認できましたが、評価・口コミはまだありません。', '已確認店家，但尚無評分或評論。'],
    reasonUpstream: ['플랫폼 응답이 지연되었습니다. 링크에서 확인하세요.', 'The platform responded slowly. Check the link.', 'Nền tảng phản hồi chậm. Xem liên kết.', 'プラットフォームの応答が遅れています。リンクでご確認ください。', '平台回應延遲，請透過連結確認。'],
    reasonNoMatch: ['이 상호·주소로 등록된 매장을 찾지 못했습니다.', 'No place registered under this name and address.', 'Không tìm thấy quán với tên và địa chỉ này.', 'この店名・住所で登録された店舗が見つかりませんでした。', '找不到以此店名與地址登錄的店家。'],
    reasonGoogleKey: ['구글 지도는 서버에서 평점을 읽지 못합니다. 지도에서 직접 확인하세요.', 'Google Maps ratings are not readable server-side. Check them on the map.', 'Máy chủ không đọc được điểm trên Google Maps. Hãy xem trên bản đồ.', 'Googleマップの評価はサーバーから読めません。地図でご確認ください。', '伺服器無法讀取 Google 地圖評分，請在地圖確認。'],
    reasonOther: ['값을 읽지 못했습니다. 링크에서 직접 확인하세요.', 'Could not read a value. Check the linked page.', 'Không đọc được giá trị. Xem trên trang liên kết.', '値を読み取れませんでした。リンク先でご確認ください。', '無法讀取值，請在連結頁面確認。']
  };
  function RL(k) { return TT(RATE_L[k]); }

  function reasonText(p) {
    var r = p && p.reason;
    if (r === 'no_match') return RL('reasonNoMatch');
    if (r === 'google_api_key_missing') return RL('reasonGoogleKey');
    if (r === 'no_rating_on_place') return RL('reasonNoRating');
    if (r === 'upstream_error' || r === 'timeout') return RL('reasonUpstream');
    return RL('reasonOther');
  }
  function countLine(p) {
    var c = (p && p.reviewCounts) || {};
    var bits = [];
    if (c.visitor != null) bits.push(RL('visitor') + nfmt(c.visitor));
    if (c.blog != null) bits.push(RL('blog') + nfmt(c.blog));
    if (!bits.length && p && p.reviewCount != null) bits.push(RL('reviews') + nfmt(p.reviewCount));
    if (p && p.ratingCount != null) bits.push(RL('ratingsN') + nfmt(p.ratingCount));
    return bits.join(' · ');
  }
  function ratingText(r) {
    var n = Number(r);
    if (!isFinite(n)) return String(r);
    return (Math.round(n * 10) / 10).toFixed(1);
  }
  function srcShort(k) {
    if (k === 'naver') return TT(['네이버', 'Naver', 'Naver', 'ネイバー', 'Naver']);
    if (k === 'kakao') return TT(['카카오', 'Kakao', 'Kakao', 'カカオ', 'Kakao']);
    return 'Google';
  }
  /* KAMF 추천 점수 — 구글·네이버·카카오에서 '확인된' 평점만 모아 리뷰 수로 가중 평균한다.
     표본이 적은 매장(카카오 평점 3~5명 등)이 만점 하나로 5.0이 되는 것을 막기 위해
     평균 4.2 · 가중 20건의 사전값으로 보정하고, 만점(5.0)은 표시하지 않는다.
     평점이 하나도 없으면 점수를 만들지 않는다 (가짜 5.0 금지). 확인된 리뷰 수만 돌려준다. */
  var REC_PRIOR_MEAN = 4.2, REC_PRIOR_WEIGHT = 20;
  /* 평점을 읽은 플랫폼이 하나뿐이면 '종합'할 것이 없다 — 평균(4.2) 쪽으로 보정한 KAMF 점수(40: 4.3→4.2)를
     대표값으로 내보내면 바로 아래 AI 요약·4대 평점 칸의 원본 평점(4.3)과 달라 보인다(2026-12-22 제보).
     단일 출처는 그 플랫폼의 실제 평점을 그대로 정본으로 쓰고, 2~3사가 모두 있을 때만 가중 평균 KAMF 점수를 쓴다. */
  function singleSourceOf(data, used) {
    if (!used || used.length !== 1) return null;
    var k = used[0], x = ((data && data.platforms) || {})[k];
    if (!x || x.status !== 'ok') return null;
    var r = (x.rating != null && isFinite(Number(x.rating))) ? Number(x.rating) : NaN;
    if (!isFinite(r) || r <= 0) return null;
    var scale = (x.ratingScale != null && isFinite(Number(x.ratingScale)) && Number(x.ratingScale) > 0) ? Number(x.ratingScale) : 5;
    var r5 = r * 5 / scale;
    if (r5 > 5) r5 = 5;
    var cnt = null;
    if (typeof x.reviewCount === 'number' && x.reviewCount > 0) cnt = x.reviewCount;
    else if (x.reviewCounts && typeof x.reviewCounts.visitor === 'number' && x.reviewCounts.visitor > 0) cnt = x.reviewCounts.visitor;
    return { kind: k, rating: Math.round(r5 * 10) / 10, reviews: cnt };
  }
  function kamfScore(data) {
    /* 묶음 분석(places-batch-score)이 준 점수가 있으면 서버 계산값을 그대로 쓴다 —
       카드 배지와 상세 히어로가 같은 숫자를 쓰게 하기 위해서다. */
    if (data && data.kamf_score != null && isFinite(Number(data.kamf_score))) {
      var b = data.score_basis || {};
      var bu = b.used || [];
      return {
        score: Number(data.kamf_score),
        used: bu,
        single: singleSourceOf(data, bu),
        reviews: (b.reviews != null && isFinite(Number(b.reviews))) ? Number(b.reviews) : null,
        weight: b.weight || 0,
        done: true,
        server: true,
        untrusted: !!(data && data.match_untrusted)
      };
    }
    var p = (data && data.platforms) || {};
    var kinds = ['google', 'naver', 'kakao'];
    var num = 0, den = 0, used = [], reviews = null;
    for (var i = 0; i < kinds.length; i++) {
      var k = kinds[i], x = p[k];
      if (!x || x.status !== 'ok') continue;
      var cnt = 0;
      if (typeof x.reviewCount === 'number' && x.reviewCount > 0) cnt = x.reviewCount;
      else if (x.reviewCounts) {
        if (typeof x.reviewCounts.visitor === 'number' && x.reviewCounts.visitor > 0) cnt += x.reviewCounts.visitor;
        if (typeof x.reviewCounts.blog === 'number' && x.reviewCounts.blog > 0) cnt += x.reviewCounts.blog;
      }
      if (cnt > 0) reviews = (reviews || 0) + cnt;
      var r = (x.rating != null && isFinite(Number(x.rating))) ? Number(x.rating) : NaN;
      if (!isFinite(r) || r <= 0) continue;
      var scale = (x.ratingScale != null && isFinite(Number(x.ratingScale)) && Number(x.ratingScale) > 0) ? Number(x.ratingScale) : 5;
      var r5 = r * 5 / scale;
      if (r5 > 5) r5 = 5;
      var w = cnt > 0 ? cnt : ((typeof x.ratingCount === 'number' && x.ratingCount > 0) ? x.ratingCount : 1);
      num += r5 * w; den += w; used.push(k);
    }
    var out = { score: null, used: used, single: singleSourceOf(data, used), reviews: reviews, weight: den, done: !!data, untrusted: !!(data && data.match_untrusted) };
    if (den > 0) {
      var s = (num + REC_PRIOR_MEAN * REC_PRIOR_WEIGHT) / (den + REC_PRIOR_WEIGHT);
      s = Math.round(s * 10) / 10;
      if (s > 4.9) s = 4.9;   /* 만점 표기는 하지 않는다 */
      if (s < 0.1) s = 0.1;
      out.score = s;
    }
    return out;
  }
  function scoreBasisText(sc) {
    var n = (sc && sc.used) ? sc.used.length : 0;
    if (n >= 3) return RL('basis3');
    if (n === 2) return RL('basis2');
    if (n === 1) return RL('basisOne').replace('{n}', srcShort(sc.used[0]));
    return '';
  }
  /* 카드 앞면·상세 상단 공용 — 'KAMF 추천 ★4.3 · 3사 종합' 같은 대표 표기 하나만 만든다.
     네이버·카카오 수치를 앞면에 직접 노출하지 않기 위한 단일 배지.
     단일 출처(예: Google만)면 보정 점수 대신 그 플랫폼의 실제 평점을 그대로 보여 준다 — 'Google ★4.3 · 리뷰 6'. */
  function recLabel(sc) {
    if (!sc) return '';
    if (sc.untrusted && sc.score == null && sc.reviews == null) return RL('noMatch');
    if (sc.single) {
      var s1 = sc.single;
      return srcShort(s1.kind) + ' ★' + ratingText(s1.rating) + ((s1.reviews != null && s1.reviews > 0) ? ' · ' + RL('reviews') + nfmt(s1.reviews) : '');
    }
    if (sc.score != null) {
      var b = scoreBasisText(sc);
      return RL('pick') + ' ★' + ratingText(sc.score) + (b ? ' · ' + b : '');
    }
    if (sc.reviews != null && sc.reviews > 0) return RL('kamfOwn') + ' ' + kamfCountLabel(sc.reviews);
    if (sc.done) return RL('doneNoRating');
    return '';
  }
  function recBasisLine(sc) {
    if (!sc) return '';
    var bits = [];
    if (scoreBasisText(sc)) bits.push(scoreBasisText(sc));
    if (sc.reviews != null && sc.reviews > 0) bits.push(curLang() === 'ko' ? '리뷰 ' + kamfCountLabel(sc.reviews) : kamfCountLabel(sc.reviews));
    return bits.join(' · ');
  }
  /* 2027-01-01 (sw v294) — AI 한 줄 설명문을 5개국어로 완전 번역.
     ai_summary 는 백엔드가 한국어로 만들어 DB 에 캐시한다(예: "구글 평점 4.7점과 5127개의 리뷰가 있는 호텔입니다.").
     한국어 화면이 아니면 그 한국어 원문을 그대로 쓰지 않고, 응답의 실측 수치(플랫폼 평점·리뷰 수)와 업종으로
     같은 내용을 현재 언어 템플릿으로 다시 쓴다. 수치가 없으면 빈 값(지어내지 않는다). */
  function aiSummaryLocalized(data, it) {
    var p = (data && data.platforms) || {};
    var kinds = ['google', 'naver', 'kakao'];
    var src = '', rating = null, reviews = null;
    for (var i = 0; i < kinds.length; i++) {
      var x = p[kinds[i]];
      if (!x || x.status !== 'ok') continue;
      var r = (x.rating != null && isFinite(Number(x.rating)) && Number(x.rating) > 0) ? Number(x.rating) : null;
      var cc = (x.reviewCount != null && isFinite(Number(x.reviewCount)) && Number(x.reviewCount) > 0) ? Number(x.reviewCount) : null;
      if (r == null && cc == null) continue;
      src = kinds[i]; rating = r; reviews = cc; break;
    }
    if (!src) return '';
    var srcName = { google: 'Google', naver: TT(['네이버', 'Naver', 'Naver', 'ネイバー', 'Naver']), kakao: TT(['카카오', 'Kakao', 'Kakao', 'カカオ', 'Kakao']) }[src];
    var cat = '';
    try {
      cat = catsCat(it && it.catS, it && it.catM) || cat5((it && (it.catS || it.catM || it.catL)) || '');
      if (cat && cat.indexOf(' · ') >= 0) cat = cat.split(' · ')[0];
    } catch (e) { cat = ''; }
    var rt = rating != null ? (Math.round(rating * 10) / 10).toFixed(1) : '';
    var rn = reviews != null ? nfmt(reviews) : '';
    var l = curLang();
    if (l === 'en') {
      if (rt && rn) return srcName + ' rating ' + rt + ' with ' + rn + ' reviews' + (cat ? ' — ' + cat : '') + '.';
      if (rt) return srcName + ' rating ' + rt + (cat ? ' — ' + cat : '') + '.';
      return srcName + ' reviews ' + rn + (cat ? ' — ' + cat : '') + '.';
    }
    if (l === 'vi') {
      if (rt && rn) return (cat ? cat + ' có ' : '') + 'điểm ' + srcName + ' ' + rt + ' với ' + rn + ' đánh giá.';
      if (rt) return (cat ? cat + ' có ' : '') + 'điểm ' + srcName + ' ' + rt + '.';
      return (cat ? cat + ' có ' : '') + srcName + ' ' + rn + ' đánh giá.';
    }
    if (l === 'ja') {
      if (rt && rn) return srcName + '評価' + rt + '・口コミ' + rn + '件' + (cat ? 'の' + cat : '') + 'です。';
      if (rt) return srcName + '評価' + rt + (cat ? 'の' + cat : '') + 'です。';
      return srcName + 'の口コミ' + rn + '件' + (cat ? 'の' + cat : '') + 'です。';
    }
    if (l === 'zh') {
      if (rt && rn) return srcName + ' 評分 ' + rt + '、' + rn + ' 則評論' + (cat ? '的' + cat : '') + '。';
      if (rt) return srcName + ' 評分 ' + rt + (cat ? '的' + cat : '') + '。';
      return srcName + ' ' + rn + ' 則評論' + (cat ? '的' + cat : '') + '。';
    }
    return '';
  }
  /* AI 한 줄 평가 — 묶음 분석이 만든 ai_summary(실측 수치 기반 또는 Gemini). 없으면 빈 값. */
  function aiLine(data, it) {
    if (!data) return '';
    var s = String(data.ai_summary || data.aiSummary || '').trim().slice(0, 300);
    if (curLang() === 'ko') return s;
    return aiSummaryLocalized(data, it);
  }
  function mainValue(p) {
    if (p.rating != null) return '★ ' + ratingText(p.rating) + (p.ratingScale && p.ratingScale !== 5 ? ' / ' + p.ratingScale : '');
    if (p.reviewCount != null) return RL('reviews') + nfmt(p.reviewCount);
    return RL('found');
  }
  function keywordLine(p) {
    var ks = (p && p.keywords) || [], out = [];
    for (var i = 0; i < ks.length && out.length < 3; i++) {
      if (!ks[i] || !ks[i].label) continue;
      out.push(esc(ks[i].label) + (ks[i].count != null ? ' ' + nfmt(ks[i].count) : ''));
    }
    return out.join(' · ');
  }

  function rateCell(kind, p, fbUrl) {
    var label = { google: 'Google', naver: 'NAVER', kakao: 'Kakao' }[kind];
    var cls = 'ik-rate ' + (kind === 'google' ? 'g' : kind === 'naver' ? 'n' : 'kk');
    var url = (p && p.url) || fbUrl;
    if (!p) {
      return '<article class="' + cls + '"><p class="ik-rate-h">' + label + '</p>' +
        '<a class="ik-rate-v await" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(RL('unverified')) + '</a></article>';
    }
    if (p.status !== 'ok') {
      var head = (p.reason === 'no_rating_on_place') ? RL('noRatingYet') : (p.status === 'link_only') ? RL('unverified') : RL('notListed');
      return '<article class="' + cls + '"><p class="ik-rate-h">' + label + '</p>' +
        '<a class="ik-rate-v await" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(head) + '</a></article>';
    }
    var cl = countLine(p), kw = keywordLine(p);
    return '<article class="' + cls + '"><p class="ik-rate-h">' + label + '</p>' +
      '<p class="ik-rate-v">' + esc(mainValue(p)) + '</p>' +
      (cl ? '<p class="ik-rate-n">' + esc(cl) + '</p>' : '') +
      (kw ? '<p class="ik-rate-kw">' + kw + '</p>' : '') +
      '<a class="ik-rate-go" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(RL('open')) + '</a></article>';
  }
  function kamfCountLabel(n) {
    var l = curLang();
    if (l === 'en') return nfmt(n) + (Number(n) === 1 ? ' review' : ' reviews');
    if (l === 'vi') return nfmt(n) + ' đánh giá';
    if (l === 'ja') return nfmt(n) + '件';
    if (l === 'zh') return nfmt(n) + ' 則';
    return nfmt(n) + '건';
  }

  /* KAMF 칸 — place-analyze 의 kamf 실집계(reviewCount·rating)를 그대로 표시한다. */
  function kamfCell(k) {
    var n = (k && typeof k.reviewCount === 'number') ? k.reviewCount : null;
    var r = (k && k.rating != null && isFinite(Number(k.rating))) ? Number(k.rating) : null;
    var body;
    if (!n) body = '<p class="ik-rate-v">' + esc(RL('kamfReview')) + '</p>';
    else body = '<p class="ik-rate-v">' + esc((r != null ? '★ ' + ratingText(r) + ' · ' : '') + kamfCountLabel(n)) + '</p>';
    return '<article class="ik-rate kk"><p class="ik-rate-h">' + esc(RL('kamfOwn')) + '</p>' + body + '</article>';
  }
  function summaryLine(data) {
    var p = (data && data.platforms) || {};
    var names = { google: 'Google', naver: TT(['네이버', 'Naver', 'Naver', 'ネイバー', 'Naver']), kakao: TT(['카카오', 'Kakao', 'Kakao', 'カカオ', 'Kakao']) };
    function part(kind) {
      var x = p[kind], nm = names[kind];
      if (!x) return nm + ' ' + TT(['미확인', 'unverified', 'chưa xác nhận', '未確認', '未確認']);
      if (x.status === 'ok') {
        if (x.rating != null) {
          return nm + ' ★' + ratingText(x.rating) + (x.reviewCount != null ? ' · ' + RL('reviews').trim() + ' ' + nfmt(x.reviewCount) : '');
        }
        if (x.reviewCount != null) return nm + ' ' + RL('reviews').trim() + ' ' + nfmt(x.reviewCount);
        return nm + ' ' + RL('found');
      }
      if (x.reason === 'no_rating_on_place') return nm + ' ' + TT(['평점 없음', 'no rating', 'chưa có điểm', '評価なし', '尚無評分']);
      return nm + ' ' + TT(['미확인', 'unverified', 'chưa xác nhận', '未確認', '未確認']);
    }
    return [part('google'), part('naver'), part('kakao')].join(' · ');
  }

  /* 상세 상단의 대표 배지 — 카드 앞면과 같은 점수를 크게 보여 준다(단일 출처면 그 플랫폼 평점 그대로). */
  function recHeroHTML(sc, data, it) {
    if (!sc) return '';
    var shown = sc.single ? sc.single.rating : sc.score;
    var big = (shown != null) ? '★' + ratingText(shown) : (sc.untrusted ? RL('noMatch') : RL('noRating'));
    var head = sc.single ? RL('srcRating').replace('{n}', srcShort(sc.single.kind)) : RL('pickHead');
    var basis = recBasisLine(sc);
    if (!basis && sc.reviews == null) basis = sc.untrusted ? RL('noMatch') : RL('doneNoRating');
    var ai = aiLine(data, it);
    return '<div class="ik-rec' + (shown != null ? '' : ' none') + '">' +
      '<div class="ik-rec-top"><span class="ik-rec-k">' + esc(head) + '</span>' +
        '<b class="ik-rec-v">' + esc(big) + '</b></div>' +
      (basis ? '<p class="ik-rec-b">' + esc(basis) + '</p>' : '') +
      (ai ? '<p class="ik-rec-ai">' + PL_AI_ICON + '<span>' + esc(ai) + '</span></p>' : '') +
      '</div>';
  }

  /* 리뷰 분석 블록 — 응답에 실제로 있는 값(키워드·요약·스니펫)만 그린다.
     백엔드가 reviewSummary · reviewSnippets 를 내려주면 같은 자리에 그대로 채워진다.
     없으면 수치·키워드를 지어내지 않고, 평점·리뷰 수만 반영했다고 정직하게 적는다. */
  function platformKeywords(data) {
    var p = (data && data.platforms) || {};
    var kinds = ['google', 'naver', 'kakao'], out = [], seen = {};
    for (var i = 0; i < kinds.length; i++) {
      var x = p[kinds[i]];
      if (!x || x.status !== 'ok' || !x.keywords || !x.keywords.length) continue;
      for (var j = 0; j < x.keywords.length; j++) {
        var kw = x.keywords[j];
        var label = (kw && kw.label) ? String(kw.label).trim() : '';
        if (!label) continue;
        var key = label.toLowerCase();
        if (!seen[key]) { seen[key] = { label: label, count: 0, src: [] }; out.push(seen[key]); }
        if (kw.count != null && isFinite(Number(kw.count))) seen[key].count += Number(kw.count);
        if (seen[key].src.indexOf(kinds[i]) < 0) seen[key].src.push(kinds[i]);
      }
    }
    return out.slice(0, 12);
  }
  function reviewAnalysisHTML(data) {
    var kws = platformKeywords(data);
    var summary = (data && (data.reviewSummary || data.review_summary || data.kamf_review_summary)) || '';
    var snippets = (data && (data.reviewSnippets || data.review_snippets)) || [];
    var body = '';
    if (summary) body += '<p class="ik-an-sum">' + esc(String(summary)) + '</p>';
    if (kws.length) {
      body += '<p class="ik-an-k">' + esc(RL('reviewKws')) + '</p><div class="ik-an-kws">' +
        kws.map(function (t) {
          return '<span class="ik-an-kw">' + esc(t.label) +
            (t.count > 0 ? ' <b>' + nfmt(t.count) + '</b>' : '') +
            (t.src.length ? '<i>' + esc(t.src.map(srcShort).join('·')) + '</i>' : '') + '</span>';
        }).join('') + '</div>';
    }
    if (snippets.length) {
      var rows = [];
      for (var i = 0; i < snippets.length && rows.length < 5; i++) {
        var s = snippets[i];
        var txt = (typeof s === 'string') ? s : ((s && (s.text || s.quote)) || '');
        if (!txt) continue;
        var who = (s && s.platform) ? srcShort(String(s.platform)) : '';
        rows.push('<li><q>' + esc(String(txt)) + '</q>' + (who ? '<span>' + esc(who) + '</span>' : '') + '</li>');
      }
      if (rows.length) body += '<ul class="ik-an-sn">' + rows.join('') + '</ul>';
    }
    if (!body) return '';
    return '<div class="ik-analysis"><h5>' + esc(RL('reviewHead')) + '</h5>' + body + '</div>';
  }

  function liveHTML(o, entry) {
    var data = (entry && entry.data) || {};
    var p = data.platforms || {};
    var fb = fallbackLinks(o);
    var fresh = entry && entry.at ? (entry.live ? RL('liveAt') : RL('cacheAt')) + timeText(entry.at) : '';
    var nurl = (p.naver && p.naver.url) || fb.naver;
    var kurl = (p.kakao && p.kakao.url) || fb.kakao;
    return '<section class="ik-ratings ik-live">' +
      '<div class="ik-rate-top"><h4>' + esc(RL('head')) + '</h4>' +
        '<button type="button" class="ik-rate-re" data-ikrate-refresh="' + esc(o.id || '') + '">' + esc(RL('refresh')) + '</button></div>' +
      recHeroHTML(kamfScore(data), data, o) +
      '<div class="ik-rate-grid ik-four">' +
        rateCell('google', p.google, fb.google) +
        rateCell('naver', p.naver, fb.naver) +
        rateCell('kakao', p.kakao, fb.kakao) +
        kamfCell(data.kamf) +
      '</div>' +
      '<p class="ik-rate-sum"><b>' + esc(RL('sum')) + '</b> ' + esc(aiLine(data, o) || summaryLine(data)) + '</p>' +
      reviewAnalysisHTML(data) +
      '<p class="ik-rate-links"><span>' + esc(RL('sources')) + '</span>' +
        '<a href="' + esc((p.google && p.google.url) || fb.google) + '" target="_blank" rel="noopener">Google Maps ↗</a>' +
        '<a href="' + esc(nurl) + '" target="_blank" rel="noopener">NAVER Place ↗</a>' +
        '<a href="' + esc(kurl) + '" target="_blank" rel="noopener">Kakao Map ↗</a></p>' +
      '</section>';
  }

  function liveLoadingHTML() {
    var sk = '';
    for (var i = 0; i < 4; i++) {
      sk += '<article class="ik-rate is-load"><span class="ik-sk"></span><span class="ik-sk short"></span></article>';
    }
    return '<section class="ik-ratings ik-live" aria-busy="true">' +
      '<div class="ik-rate-top"><h4>' + esc(RL('head')) + '</h4></div>' +
      '<p class="ik-rate-load"><span class="ik-spin" aria-hidden="true"></span>' + esc(RL('loading')) + '</p>' +
      '<div class="ik-rate-grid ik-four">' + sk + '</div>' +
      '</section>';
  }

  function liveErrorHTML(o, err) {
    var fb = fallbackLinks(o);
    var msg = (err && err.status === 429) ? RL('err429') : (err && err.status >= 500) ? RL('errNet') : RL('errOther');
    return '<section class="ik-ratings ik-live">' +
      '<div class="ik-rate-top"><h4>' + esc(RL('head')) + '</h4>' +
        '<button type="button" class="ik-rate-re" data-ikrate-refresh="' + esc(o.id || '') + '">' + esc(RL('refresh')) + '</button></div>' +
      '<div class="ik-rate-err"><b>' + esc(RL('errTitle')) + '</b> ' + esc(msg) + '</div>' +
      '<div class="ik-rate-grid ik-four">' +
        rateCell('google', null, fb.google) +
        rateCell('naver', null, fb.naver) +
        rateCell('kakao', null, fb.kakao) +
        kamfCell() +
      '</div>' +
      '</section>';
  }

  function updateChips(o, data) {
    var sc = kamfScore(data);
    var label = recLabel(sc);
    if (!label) return;
    var sel = '[data-ikrate-open="' + (o.id || '').replace(/"/g, '') + '"]';
    var nodes = document.querySelectorAll(sel);
    for (var i = 0; i < nodes.length; i++) {
      if (!nodes[i].classList.contains('ik-chip')) continue;
      nodes[i].textContent = label;
      nodes[i].hidden = false;
      if (sc.score != null) nodes[i].classList.add('score');
    }
  }

  function mountRate(host, o, force) {
    if (!host || !o || !o.name) return;
    host.__rateOpts = o;
    var token = (host.__rateToken || 0) + 1;
    host.__rateToken = token;
    if (LIVE_HOSTS.indexOf(host) < 0) LIVE_HOSTS.push(host);
    var entry = rateCacheGet(rateKey(o), o);
    if (entry) host.innerHTML = liveHTML(o, entry);
    else host.innerHTML = liveLoadingHTML();
    if (entry && !force) return;
    fetchRate(o, force || !entry).then(function (j) {
      if (host.__rateToken !== token || !host.isConnected) return;
      host.innerHTML = liveHTML(o, { at: Date.now(), live: true, data: j });
      updateChips(o, j);
    }, function (err) {
      if (host.__rateToken !== token || !host.isConnected) return;
      host.innerHTML = liveErrorHTML(o, err);
    });
  }

  function refreshLang() {
    paintBatchNote();
    LIVE_HOSTS = LIVE_HOSTS.filter(function (h) { return h && h.isConnected; });
    LIVE_HOSTS.forEach(function (h) {
      var o = h.__rateOpts;
      if (!o) return;
      var entry = rateCacheGet(rateKey(o), o);
      if (entry) h.innerHTML = liveHTML(o, entry);
    });
    var el = document.getElementById('ikModal');
    if (el && !el.hidden && lastOpenedId) openDetail(lastOpenedId, false);
  }

  /* 카드 앞면 평점 자리 — 플랫폼별 수치 대신 KAMF가 3사를 종합한 대표 점수만 보여 준다.
     분석 전에는 빈 자리(hidden) — 카드에는 「매장 정보」 버튼 하나만 둔다(2026-12-22 의장 지시).
     버튼이 아닌 배지(span)라 카드를 누르면 상세로 들어간다. */
  function cardRateChip(it) {
    var o = { id: it.id, name: it.name, address: it.addr, google_place_id: it.google_place_id || '' };
    var entry = rateCacheGet(rateKey(o), o);
    var sc = entry ? kamfScore(entry.data) : null;
    var label = entry ? recLabel(sc) : '';
    var cls = 'ik-chip live' + (label && sc && sc.score != null ? ' score' : '');
    return '<span class="' + cls + '" data-ikrate-open="' + esc(it.id) + '"' + (label ? '' : ' hidden') + '>' + esc(label) + '</span>';
  }

  /* 카드 앞면 AI 한 줄 평가 — 묶음 분석 전에는 자리가 비어 있다(지어내지 않는다). */
  function cardAiLine(it) {
    var o = { id: it.id, name: it.name, address: it.addr, google_place_id: it.google_place_id || '' };
    var entry = rateCacheGet(rateKey(o), o);
    var line = entry ? aiLine(entry.data, it) : '';
    if (!line) return '';
    return '<p class="ik-ai-line">' + PL_AI_ICON + '<span>' + esc(line) + '</span></p>';
  }

  /* ---------------- 검색 결과 묶음 3사 종합 분석 (places-batch-score) ----------------
     지역·검색 결과 상위 12곳을 한 번에 보내 3사(구글·네이버·카카오) 평점·리뷰를 종합한다.
     화면은 먼저 기존 순서로 즉시 그리고, 응답이 오면 카드 배지·AI 1줄을 채우고 점수순으로 정렬한다.
     상세 모달을 연 뒤거나 목록 위쪽을 지나 스크롤한 상태면 화면을 갈아엎지 않고
     안내 문구와 「점수순으로 정렬」 버튼만 보여 준다(화면 튐 최소화). */
  var BATCH_API = String(window.AIDODO_API_BASE || 'https://api.aidodo.kr').replace(/\/+$/, '') + '/v1/kamf/places-batch-score';
  var BATCH_MAX = 12;
  var BATCH_TIMEOUT = 30000;
  var PL_AI_ICON = '<svg class="ik-ai-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 3l1.8 4.4L18 9l-4.2 1.6L12 15l-1.8-4.4L6 9l4.2-1.6z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>';
  var BATCH_L = {
    busy: ['3사 실시간 종합 분석 중…', 'Reading Google, Naver and Kakao live…', 'Đang đọc trực tiếp Google · Naver · Kakao…', 'Google・Naver・Kakaoをリアルタイム分析中…', '正在即時分析 Google、Naver、Kakao…'],
    done: ['3사 종합 점수순 반영 완료', 'Sorted by the KAMF score', 'Đã sắp theo điểm KAMF', 'KAMFスコア順に反映しました', '已依 KAMF 綜合分數排序'],
    defer: ['3사 종합 점수가 도착했습니다.', 'The live scores are ready.', 'Điểm tổng hợp đã về.', '3サイトのスコアが届きました。', '綜合分數已到。'],
    sortNow: ['점수순으로 정렬', 'Sort by score', 'Sắp theo điểm', 'スコア順に並べる', '依分數排序'],
    err: ['3사 분석을 불러오지 못했습니다 · 카드를 열어 다시 조회할 수 있습니다', 'The live check failed — open a card to retry', 'Không tải được phân tích · mở thẻ để thử lại', '分析を取得できません · カードから再取得できます', '未能載入分析 · 可開啟卡片重試'],
    places: ['곳', ' stores', ' quán', '店', ' 家'],
    aiTag: ['AI 1줄 평가 포함', 'with a one-line AI note', 'kèm nhận xét AI', 'AI一行評価付き', '含 AI 一行評價']
  };
  var batchRun = { seq: 0, timer: null, key: '', running: false, scores: {}, done: 0, at: 0, state: 'idle', deferred: false };

  function batchOptionOf(it) {
    return { id: it.id, name: it.name, address: it.addr || it.address || '', google_place_id: it.google_place_id || '' };
  }
  function batchQueryKey() {
    return [state.active, state.key, state.cat, state.dong, state.sit].join('|');
  }
  function batchEntry(it) {
    var o = batchOptionOf(it);
    return rateCacheGet(rateKey(o), o);
  }
  function batchScores() { return batchRun.scores; }
  function hasBatchScores() {
    var s = batchRun.scores;
    for (var k in s) { if (s.hasOwnProperty(k)) return true; }
    return false;
  }
  /* 점수 있는 매장을 점수 내림차순으로, 점수 없는 매장은 기존 순서 그대로 뒤에 둔다. */
  function batchSortList(list) {
    var scored = [], rest = [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      var s = batchRun.scores[it.id];
      if (typeof s === 'number' && isFinite(s)) scored.push(it);
      else rest.push(it);
    }
    scored.sort(function (a, b) {
      var d = batchRun.scores[b.id] - batchRun.scores[a.id];
      if (d) return d;
      return list.indexOf(a) - list.indexOf(b);
    });
    return scored.concat(rest);
  }
  function batchNoteHost() {
    var host = document.getElementById('ikBatchNote');
    if (host && host.isConnected) return host;
    var grid = document.getElementById('ikGrid');
    if (!grid) return null;
    host = document.createElement('div');
    host.id = 'ikBatchNote';
    host.className = 'ik-batchnote';
    host.hidden = true;
    grid.parentNode.insertBefore(host, grid);
    return host;
  }
  function paintBatchNote() {
    var host = batchNoteHost();
    if (!host) return;
    var st = batchRun.state;
    if (st === 'idle' || !state.items || !(state.results || []).length) { host.hidden = true; host.innerHTML = ''; return; }
    host.hidden = false;
    var n = batchRun.done || 0;
    var body = '';
    if (st === 'busy') {
      body = '<span class="ik-spin" aria-hidden="true"></span><span>' + esc(TT(BATCH_L.busy)) + (n ? ' (' + n + TT(BATCH_L.places) + ')' : '') + '</span>';
      host.className = 'ik-batchnote is-busy';
    } else if (st === 'done') {
      body = PL_AI_ICON + '<span>' + esc(TT(BATCH_L.done)) + (n ? ' · ' + n + TT(BATCH_L.places) : '') + '</span>';
      host.className = 'ik-batchnote is-done';
    } else if (st === 'defer') {
      body = '<span>' + esc(TT(BATCH_L.defer)) + ' ' + n + TT(BATCH_L.places) + '</span>' +
        '<button type="button" class="ik-batch-btn" data-ikbatchsort="1">' + esc(TT(BATCH_L.sortNow)) + '</button>';
      host.className = 'ik-batchnote is-defer';
    } else if (st === 'err') {
      body = '<span>' + esc(TT(BATCH_L.err)) + '</span>';
      host.className = 'ik-batchnote is-err';
    }
    host.innerHTML = body;
  }

  /* 화면을 갈아엎어도 되는가 — 모달이 열려 있거나 목록 위쪽을 지나 스크롤했으면 안 된다. */
  function batchCanRerender() {
    var m = document.getElementById('ikModal');
    if (m && !m.hidden) return false;
    var grid = document.getElementById('ikGrid');
    if (!grid) return true;
    var r = grid.getBoundingClientRect();
    return r.top > -180;
  }

  function scheduleBatch(delay) {
    clearTimeout(batchRun.timer);
    batchRun.timer = setTimeout(runBatch, delay == null ? 500 : delay);
  }

  function runBatch() {
    if (!state.items || !(state.results || []).length) { batchRun.state = 'idle'; paintBatchNote(); return; }
    /* 검색어·업종·동·동행 조건이 있을 때만 돈다 — 첫 화면(지역 전체)에서 12곳을 자동 조회하지 않는다. */
    if (!state.key && !state.cat && !state.dong && !state.sit) {
      if (batchRun.state !== 'idle') { batchRun.state = 'idle'; paintBatchNote(); }
      return;
    }
    var key = batchQueryKey();
    /* 조건이 바뀌면 진행 중이던 응답은 버리고, 이전 조건의 점수도 새 목록에 섞지 않는다. */
    if (batchRun.key !== key) { batchRun.seq += 1; batchRun.scores = {}; batchRun.done = 0; }
    /* 같은 조건을 짧은 시간에 다시 검색하면 그대로 둔다(이미 점수·캐시가 있다). */
    if (batchRun.key === key && batchRun.state !== 'err' && (Date.now() - batchRun.at) < 10 * 60 * 1000) {
      paintBatchNote();
      return;
    }
    var list = state.results.slice(0, BATCH_MAX);
    var places = [], seen = {};
    var cachedOnly = true;
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (!it || !it.name || seen[it.id]) continue;
      seen[it.id] = 1;
      places.push({
        key: String(it.id),
        name: it.name,
        address: it.addr || '',
        dong: it.dong || '',
        sigunguCode: state.active,
        category: it.catS || '',
        x: it.lng,
        y: it.lat
      });
      if (!batchEntry(it)) cachedOnly = false;
    }
    if (!places.length) { batchRun.state = 'idle'; paintBatchNote(); return; }

    batchRun.key = key;
    batchRun.done = 0;
    var fresh = [];
    for (var j = 0; j < places.length; j++) {
      var item = findItem(places[j].key);
      if (item && batchEntry(item)) {
        var sc0 = kamfScore(batchEntry(item).data);
        if (sc0 && sc0.score != null) batchRun.scores[item.id] = sc0.score;
        batchRun.done += 1;
      } else fresh.push(places[j]);
    }
    /* 이미 6시간 안에 조회된 값만 있으면 요청 없이 점수순만 반영한다. */
    if (!fresh.length) {
      batchRun.state = batchCanRerender() ? 'done' : 'defer';
      batchRun.at = Date.now();
      if (batchRun.state === 'done') paint(); else paintBatchNote();
      return;
    }

    batchRun.state = 'busy';
    batchRun.at = Date.now();
    paintBatchNote();
    var seq = batchRun.seq;
    batchRun.running = true;

    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) {} } }, BATCH_TIMEOUT);
    fetch(BATCH_API, {
      method: 'POST',
      mode: 'cors',
      cache: 'no-store',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ places: fresh, lang: curLang() }),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (!r.ok) { var e = new Error('http_' + r.status); e.status = r.status; throw e; }
      return r.json();
    }).then(function (json) {
      clearTimeout(timer);
      batchRun.running = false;
      if (seq !== batchRun.seq) return;
      if (!json || json.ok !== true || !json.results) { throw new Error('api_error'); }
      applyBatchResults(json);
    }).catch(function (err) {
      clearTimeout(timer);
      batchRun.running = false;
      if (seq !== batchRun.seq) return;
      batchRun.state = 'err';
      paintBatchNote();
    });
  }

  function applyBatchResults(json) {
    var results = json.results || [], at = Date.now(), got = 0;
    for (var i = 0; i < results.length; i++) {
      var r = results[i];
      var id = r.inputKey || r.key;
      var item = findItem(id) || null;
      if (!item) continue;
      var opt = batchOptionOf(item);
      var data = {
        platforms: r.platforms || {},
        kamf_score: (r.kamf_score == null ? null : r.kamf_score),
        score_basis: r.score_basis || {},
        ai_summary: r.ai_summary || '',
        summary: r.summary || null,
        links: r.links || null,
        batch: true
      };
      rateCacheSet(rateKey(opt), data, true);
      var scb = kamfScore(sanitizeRateData(data, opt));
      if (scb && scb.score != null) batchRun.scores[item.id] = scb.score;
      got += 1;
    }
    batchRun.done = got;
    batchRun.at = at;
    if (!got) { batchRun.state = 'err'; paintBatchNote(); return; }
    if (batchCanRerender()) {
      batchRun.state = 'done';
      paint();
    } else {
      batchRun.deferred = true;
      batchRun.state = 'defer';
      paintBatchNote();
    }
    /* 앱의 AI 요약(추천 후보 비교)도 점수·리뷰가 붙은 상태로 다시 그린다. */
    try { document.dispatchEvent(new CustomEvent('kamf:ikbatch')); } catch (e) {}
  }

  /* 사장님 모드·다른 곳에서 데스크톱 표까지 반영할 때 — 점수만 노출 */
  function batchScoreOf(id) {
    var s = batchRun.scores[id];
    return (typeof s === 'number' && isFinite(s)) ? s : null;
  }

  /* ---------------- owner analytics ---------------- */
  function ownerStats(lat, lng, catM, regionKey) {
    var c = state.cache[resolveKey(regionKey) || DEFAULT_CODE] || state.cache[state.active];
    if (!c) return null;
    var items = c.items;
    var R = 6371000;
    function dist(a, b, c2, d) {
      var φ1 = a * Math.PI / 180, φ2 = c2 * Math.PI / 180, dφ = (c2 - a) * Math.PI / 180, dλ = (d - b) * Math.PI / 180;
      var x = Math.sin(dφ / 2) * Math.sin(dφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ / 2) * Math.sin(dλ / 2);
      return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
    }
    var out = {
      r500: 0, r1000: 0, same500: 0, same1000: 0, sameCat: 0, dong: '신동', dongCats: {}, dongTotal: 0,
      region: regionKey || DEFAULT_CODE, catM: catM, total: items.length,
      aiAll500: 0, aiSame500: 0, aiAll1000: 0, aiSame1000: 0,
      /* 시장분석 카드용 — 시·군·구 전체 동종 업종과 그중 AI 연동 수(비율 계산은 화면에서) */
      aiTotal: 0, aiSameCat: 0, dongSame: 0, dongAiSame: 0,
      own: null, nearest: [], neiDongs: {}
    };
    var near500same = [];
    items.forEach(function (it) {
      var d = dist(lat, lng, it.lat, it.lng);
      var same = it.catM === catM;
      if (d <= 500) {
        out.r500++;
        if (same) out.same500++;
        if (it.ai) { out.aiAll500++; if (same) out.aiSame500++; }
        if (same) near500same.push({ it: it, d: d });
      }
      if (d <= 1000) {
        out.r1000++;
        if (same) out.same1000++;
        if (it.ai) { out.aiAll1000++; if (same) out.aiSame1000++; }
      }
      if (it.ai && d <= 60 && !out.own) out.own = { name: it.name, addr: it.addr, catM: it.catM, catS: it.catS, dong: it.dong, id: it.id };
      if (it.ai) { out.aiTotal++; if (same) out.aiSameCat++; }
      if (same) out.sameCat++;
    });
    /* 옆집: 반경 500m 안 같은 업종(중분류)을 거리순으로 10곳 */
    near500same.sort(function (a, b) { return a.d - b.d; });
    out.nearest = near500same.slice(0, 10).map(function (n) {
      return {
        id: n.it.id, name: n.it.name, dist: Math.round(n.d), catS: n.it.catS, catM: n.it.catM,
        dong: n.it.dong, addr: n.it.addr, ai: !!n.it.ai, floor: n.it.floor || '',
        lat: n.it.lat, lng: n.it.lng
      };
    });
    var near = items.filter(function (it) { return dist(lat, lng, it.lat, it.lng) <= 400; });
    if (near.length) {
      var dc = {};
      near.forEach(function (it) { dc[it.dong] = (dc[it.dong] || 0) + 1; });
      out.dong = Object.keys(dc).sort(function (a, b) { return dc[b] - dc[a]; })[0];
    }
    items.forEach(function (it) {
      if (it.dong !== out.dong) return;
      out.dongTotal++;
      out.dongCats[it.catL] = (out.dongCats[it.catL] || 0) + 1;
      if (it.catM === catM) { out.dongSame++; if (it.ai) out.dongAiSame++; }
    });
    out.nearest.forEach(function (n) { out.neiDongs[n.dong] = (out.neiDongs[n.dong] || 0) + 1; });
    out.radius400 = near.length;
    return out;
  }

  /* ---------------- events ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var rb = t.closest('[data-ikregion]');
    if (rb) { setRegion(rb.getAttribute('data-ikregion')); return; }
    var bs = t.closest('[data-ikbatchsort]');
    if (bs) {
      batchRun.state = 'done';
      batchRun.deferred = false;
      paint();
      var head = document.getElementById('ikResultsTitle');
      if (head) { try { head.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (err) { head.scrollIntoView(); } }
      return;
    }
    var o = t.closest('[data-ikopen]');
    if (o) { openDetail(o.getAttribute('data-ikopen')); return; }
    var ro = t.closest('[data-ikrate-open]');
    if (ro) { openDetail(ro.getAttribute('data-ikrate-open'), true); return; }
    var rr = t.closest('[data-ikrate-refresh]');
    if (rr) {
      var rhost = document.getElementById('ikRateHost');
      if (rhost && rhost.__rateOpts) mountRate(rhost, rhost.__rateOpts, true);
      else if (LIVE_HOSTS.length) {
        LIVE_HOSTS.forEach(function (h) { if (h.__rateOpts) mountRate(h, h.__rateOpts, true); });
      }
      return;
    }
    var c = t.closest('[data-ikclaim]') || t.closest('[data-ikconsent]');
    if (c) {
      var name = c.getAttribute('data-ikconsent') || '';
      var id = c.getAttribute('data-ikclaim');
      if (!name && id) { var it = findItem(id); name = it ? it.name : ''; }
      closeModal();
      if (window.KAMF_OPEN_CONSENT) window.KAMF_OPEN_CONSENT(name || '', id || '');
      return;
    }
    var f = t.closest('[data-ikfocus]');
    if (f) {
      var focusItem = findItem(f.getAttribute('data-ikfocus'));
      closeModal();
      if (focusItem) focusItemOnMap(focusItem);
      return;
    }
    var nb = t.closest('[data-iknameonly]');
    if (nb) {
      state.showNameOnly = !state.showNameOnly;
      state.shown = 20;
      paint();
      return;
    }
  });

  /* ---------------- 주소 연동(?region=) ----------------
     기본 지역(서울 중구·서울시청)은 파라미터 없이 열리고, 다른 시·군·구는 ?region=<키> 로 공유된다.
     2027-01-01 (v293 · P0-4) — 키가 없거나 모르는 값이면 region 파라미터 자체를 지운다(undefined 를 붙이지 않는다).
     이미 붙어 있는 오염값(41111undefined·중복)도 한 번에 정리한다. */
  function syncUrl(key) {
    try {
      var u = new URL(location.href);
      var k = resolveKey(key);
      if (!k || k === DEFAULT_CODE || !REGIONS[k]) u.searchParams.delete('region');
      else u.searchParams.set('region', k);
      var next = u.pathname + u.search + u.hash;
      if (next !== location.pathname + location.search + location.hash) {
        history.replaceState(history.state, '', next);
      }
    } catch (e) {}
  }

  function initNation() {
    var code = '';
    try { code = (new URLSearchParams(location.search).get('region') || '').trim(); } catch (e) {}
    /* P0-4 — 오염된 region(예: 41111undefined·undefinedundefined)은 'undefined' 를 더듬어 유효한 코드만 남긴다 */
    if (/undefined/i.test(code)) {
      code = resolveKey(code);
      try {
        var cu = new URL(location.href);
        if (code) cu.searchParams.set('region', code); else cu.searchParams.delete('region');
        history.replaceState(history.state, '', cu.pathname + cu.search + cu.hash);
      } catch (e) {}
    }
    var target = resolveKey(code) || DEFAULT_CODE;
    /* 해외 거점(?region=NT)은 한국 manifest 를 기다리지 않고 바로 올린다. */
    if (REGIONS[target] && REGIONS[target].ext) {
      setRegion(target);
      ensureManifest();
      ensureDongIndex();
      return;
    }
    /* 위치 힌트(첫 방문자도 GPS 즉시 요청 + IP 위치 병렬) — 위치에 맞는 지역을 먼저 정하고 그 지역 JSON 만 받는다.
       (기본 지역 서울 중구를 먼저 받으면 나트랑 등 다른 도시에서는 2.4MB 를 그냥 버리게 된다)
       KAMF_GEO_HINT 는 GPS 8초 대기·IP 폴백(1.4초+1.2초)까지 기다리므로 상한을 3.2초로 둔다 — 그 뒤에는 기본 지역. */
    var hint = (!code && window.KAMF_GEO_HINT && window.KAMF_GEO_HINT.then) ? window.KAMF_GEO_HINT : null;
    if (hint) {
      START = Promise.all([
        ensureManifest(),
        Promise.race([hint, new Promise(function (r) { setTimeout(function () { r(null); }, 3200); })]),
        loadStartCenters()
      ]).then(function (res) {
        var h = res[1], pick = '';
        try { if (h && isFinite(h.lat) && isFinite(h.lng)) pick = nearestStartCode(h.lat, h.lng); } catch (e) {}
        var t2 = (pick && REGIONS[pick]) ? pick : target;
        START = null;
        if (REGIONS[t2]) { var p = setRegion(t2); ensureDongIndex(); return p; }
        ensureDongIndex();
        return [];
      }).catch(function () {
        START = null;
        if (REGIONS[target]) setRegion(target);
      });
      return;
    }
    /* 지역 목록(manifest)을 먼저 읽고 기본 지역(서울 중구)을 올린다.
       단, 목록을 읽는 사이에 검색어가 지역을 먼저 바꿨다면(=state.active 가 기본이 아니면) 덮어쓰지 않는다. */
    ensureManifest().then(function () {
      if (state.active && state.active !== target && state.active !== DEFAULT_CODE && REGIONS[state.active]) {
        ensureDongIndex();
        return;
      }
      if (REGIONS[target]) setRegion(target);
      else if (REGIONS[DEFAULT_CODE]) setRegion(DEFAULT_CODE);
      /* 동 색인(79KB)은 첫 지역을 올린 뒤 미리 받아 둔다 — 첫 "보라동 맛집" 검색이 바로 인식되도록. */
      ensureDongIndex();
    });
  }

  /* ---------------- public API ---------------- */
  window.KAMF_IKSAN = {
    load: load,
    /* 딥링크 회귀 테스트용(읽기 전용) — P0-3 */
    googleMapsHref: googleMapsHref, googleSearchHref: googleSearchHref, googleNameSearchHref: googleNameSearchHref,
    googleHasPlaceId: googleHasPlaceId, googlePlaceId: googlePlaceId,
    /* 「지도에서 보기」 — 상세 시트에서 돌아와 그 매장으로 지도를 옮기고 핀·팝업을 연다. */
    focus: function (id) {
      var it = findItem(id);
      if (!it) return false;
      focusItemOnMap(it);
      return true;
    },
    /* 상세 시트가 그 매장을 캄프 지도에서 볼 수 있는 항목인지(= 현재 지역 DB 에 있는지) */
    hasItem: function (id) { return !!findItem(id); },
    attach: attach,
    setRegion: setRegion,
    detach: detach,
    /* 「지도에서 보기」 포커스 핀·팝업 정리 — 통합 검색(GP) 포커스를 열 때 앱이 호출한다. */
    clearFocus: clearFocusMark,
    region: function () { return state.active; },
    regionName: function () { return REGIONS[state.active] ? RN(state.active, 0) : ''; },
    /* 현재 지역의 국가·권역 메타 — 지역별 트렌드 칩(app.js)이 쓴다. */
    regionMeta: function () {
      var k = resolveKey(state.active);
      var r = REGIONS[k] || {};
      return { code: k, name: RN(k, 0), sido: (r.sido && r.sido[0]) || '', group: r.group || 'KR', ext: !!r.ext, count: countOf(k) };
    },
    regionKeys: function () { return REGION_KEYS.slice(); },
    /* 검색어에 든 지역명 자동 인식 — {code, name, token, rest} 또는 null */
    detectRegion: detectRegion,
    /* 읍·면·동 색인 — 앱이 먼저 읽어 두고, 아직이면 검색을 한 번 더 돌린다. */
    ensureDongIndex: ensureDongIndex,
    dongReady: function () { return !!DONG.idx; },
    /* 실증 매장이 있는 지역인가(익산시) — 아니면 실증 카드를 검색 결과에 올리지 않는다. */
    pilotHere: function () { return (LINKED[resolveKey(state.active)] || []).length > 0; },
    /* 영업시간 정보가 있는 매장 수 — 앱이 「지금 영업중」 칩 표시 여부를 정할 때 쓴다 (2026-12-21). */
    hoursCount: function () {
      var n = 0;
      (state.items || []).forEach(function (it) { if (it.hours) n++; });
      return n;
    },
    /* 검증용 — 지금 영업중 판정 (2026-12-21) */
    openNowAt: function (hours, d) { return ohIsOpen(hours, d || new Date()); },
    defaultCode: DEFAULT_CODE,
    countOf: countOf,
    /* 구글 플레이스에서 받은 매장이 섞여 있는지 — 화면 문구의 출처 표기에 쓴다. */
    hasGplace: function () { return hasGplace(); },
    /* 업종 낱말만 있는 검색어에서 그 낱말을 빼는 공개 함수(업종 선택기와 함께 쓳) */
    stripCatWords: stripChipTerms,
    run: function (q, cat, dong, sit) {
      state.key = q || '';
      /* 업종 칩은 대분류 이름(catL)이거나 칩 별칭(비알코올·카페·맛집)일 때만 적용하고, 아니면 이전 필터를 지운다.
         별칭을 받아 주지 않으면 「카페」 칩이 아무것도 거르지 않아 요약·목록·지도가 어긋났다. */
      state.cat = (typeof cat === 'string' && cat && ((state.byCatL && state.byCatL[cat]) || CAT_CHIP[cat])) ? cat : '';
      /* "익산 카페"처럼 검색어 전체가 업종 낱말이면 같은 조건을 업종 선택기에도 옮긴다.
         이렇게 해야 목록·지도 핀·업종 표시가 같은 조건으로 남고, 선택기를 바꾸면 검색어가 다시 걸리지 않는다. */
      if (!state.cat) {
        var chipQ = chipKeyForQuery(state.key);
        if (chipQ) { state.cat = chipQ; state.key = stripChipTerms(state.key); }
      }
      if ((q || '') !== state.lastQuery) { state.showNameOnly = false; state.shown = 20; }
      state.lastQuery = q || '';
      /* 검색어에서 인식한 동 이름은 행정동 필터로 바로 건다("보라동 맛집" → 보라동만). */
      state.dong = (typeof dong === 'string') ? dong : '';
      state.sit = sit || '';
      paint();
      var selD = document.getElementById('ikDong');
      if (selD && selD.value !== state.dong) selD.value = state.dong;
    },
    matchCount: function (q, sit, dong, cat) {
      if (!state.items) return 0;
      var saved = { key: state.key, cat: state.cat, dong: state.dong, sit: state.sit, show: state.showNameOnly };
      state.key = q || '';
      state.cat = (typeof cat === 'string' && cat && ((state.byCatL && state.byCatL[cat]) || CAT_CHIP[cat])) ? cat : '';
      state.dong = (typeof dong === 'string') ? dong : '';
      state.sit = sit || '';
      state.showNameOnly = false;
      var n = compute().list.length;
      state.key = saved.key; state.cat = saved.cat; state.dong = saved.dong; state.sit = saved.sit; state.showNameOnly = saved.show;
      return n;
    },
    /* 검색창 자동완성 후보 — 화면을 다시 그리지 않고 현재 지역에서 맞는 매장 상위 N곳만 돌려준다 (2026-12-21).
       state.results·목록·지도 핀은 그대로 둔다(후보만 고르는 단계). */
    suggest: function (q, limit) {
      if (!state.items || !state.items.length || !String(q || '').trim()) return [];
      var saved = { key: state.key, cat: state.cat, dong: state.dong, sit: state.sit, show: state.showNameOnly, lastNo: state.lastNameOnly, lastCat: state.lastCatIntent };
      state.key = q;
      state.cat = '';
      state.dong = '';
      state.sit = '';
      state.showNameOnly = false;
      var res = compute();
      state.key = saved.key; state.cat = saved.cat; state.dong = saved.dong; state.sit = saved.sit; state.showNameOnly = saved.show;
      state.lastNameOnly = saved.lastNo; state.lastCatIntent = saved.lastCat;
      return (res.list || []).slice(0, limit || 5).map(function (it) {
        return { id: it.id, ei: it.ei, rc: it.rc, name: it.name, catL: it.catL || '', catM: it.catM || '', catS: it.catS || '', addr: it.addr || '', lat: it.lat, lng: it.lng, phone: it.phone || '', hours: it.hours || '', website: it.website || '', google_place_id: it.google_place_id || '', google_maps_url: it.google_maps_url || '', g_rating: it.g_rating != null ? it.g_rating : null, g_count: it.g_count != null ? it.g_count : null };
      });
    },
    /* 앱의 1곳 상세 바텀 시트가 현재 지역 매장을 id로 찾을 때 쓴다 (2026-12-21) */
    getItem: function (id) {
      var it = findItem(id);
      if (!it) return null;
      return { id: it.id, ei: it.ei, rc: it.rc, name: it.name, catL: it.catL || '', catM: it.catM || '', catS: it.catS || '', addr: it.addr || '', lat: it.lat, lng: it.lng, phone: it.phone || '', hours: it.hours || '', website: it.website || '', dong: it.dong || '', google_place_id: it.google_place_id || '', google_maps_url: it.google_maps_url || '', g_rating: it.g_rating != null ? it.g_rating : null, g_count: it.g_count != null ? it.g_count : null };
    },
    /* 2026-12-27 — 공공데이터 보강 오버레이(data/enrich/{code}.json, v2) 행 참조.
       items 의 ei(원본 region items 순서)·rc(시군구코드)를 그대로 돌려준다. */
    enrichRef: function (id) {
      var it = findItem(id);
      return (it && it.ei != null) ? { code: it.rc || state.active, ei: it.ei } : null;
    },
    /* 통합검색(GP) 결과처럼 id 가 없는 매장 — 현재 지역 items 에서 이름·좌표로 같은 매장을 찾아 보강 행 참조. */
    matchEnrich: function (name, lat, lng, areaCode) {
      var code = state.active;
      if (areaCode && areaCode !== code) return null;
      var items = state.items || [];
      if (!items.length) return null;
      var nm = String(name || '').toLowerCase().replace(/\(주\)|㈜|주식회사/g, '').replace(/[\s'’"“”`&.,·\-_/\\()]+/g, '');
      if (!nm) return null;
      var la = Number(lat), ln = Number(lng);
      var hasC = isFinite(la) && isFinite(ln) && Math.abs(la) <= 90 && Math.abs(ln) <= 180;
      var best = null, bd = 120;
      for (var i = 0; i < items.length; i++) {
        var x = items[i];
        if (x.ei == null) continue;
        var xn = String(x.name || '').toLowerCase().replace(/\(주\)|㈜|주식회사/g, '').replace(/[\s'’"“”`&.,·\-_/\\()]+/g, '');
        if (xn !== nm && compactQ(x.name || '') !== nm && String(x.ns || '').indexOf(nm) < 0) continue;
        if (hasC) {
          var d = Math.hypot((x.lat - la) * 111320, (x.lng - ln) * 111320 * Math.cos(la * Math.PI / 180));
          if (d < bd) { bd = d; best = x; }
        } else if (!best) best = x;
      }
      return best ? { code: code, ei: best.ei } : null;
    },
    termHit: function (t) {
      if (!state.items) return false;
      var rules = tokenTest(t);
      var hit = state.items.some(function (it) {
        if (it.s.indexOf(t) >= 0) return true;
        if (rules) for (var i = 0; i < rules.length; i++) if (rules[i].test(it)) return true;
        return false;
      });
      if (hit) return true;
      /* compute() 가 트렌드 검색어를 더 넓은 합법 업종으로 넓혀 보여 준 경우(야시장→소매 등)도 '조건 있음'으로 본다. */
      var fb = TREND_FALLBACK[t];
      return !!(fb && state.items.some(function (it) { return fb.test(it); }));
    },
    setFilters: function (cat, dong) { state.cat = cat || ''; state.dong = dong || ''; paint(); },
    /* 현위치 좌표가 새로 잡혔을 때(GPS 도착·내 위치 버튼) 기본 화면 정렬을 다시 계산해 그린다. */
    reorder: function () { if (state.items && state.items.length) paint(); },
    /* AI 한 줄 요약의 「추천 후보 비교」 — 현재 결과 상위 n곳을 확인된 값만 담아 돌려준다(2026-12-22).
       점수·리뷰는 3사 종합 분석 캐시에 있는 값만, 거리는 현위치 좌표에서 계산한 값만 넣는다. */
    candidates: function (n) {
      var out = [];
      var up = userCoord();
      var lim = Math.max(1, Math.min(10, Number(n) || 5));
      (state.results || []).slice(0, lim).forEach(function (it) {
        var cparts = [];
        if (it.catM) cparts.push(it.catM);
        if (it.catS && String(it.catS).toLowerCase() !== String(it.catM || '').toLowerCase()) cparts.push(it.catS);
        var o = { id: it.id, name: it.name, cat: cparts.join(' · ') || it.catL || '', catL: it.catL || '', addr: it.addr || '', lat: it.lat, lng: it.lng, phone: it.phone || '', hours: it.hours || '', website: it.website || '', flag: it.flags || 0, score: null, rating: null, ratingSrc: '', reviews: null, dist: null, src: 'ik' };
        var e = null;
        try { e = rateCacheGet(rateKey({ id: it.id, name: it.name, address: it.addr || '' }), { id: it.id, name: it.name, address: it.addr || '', google_place_id: it.google_place_id || '' }); } catch (err) { e = null; }
        if (e && e.data) {
          var sc = kamfScore(e.data);
          if (sc && sc.single) {
            o.rating = sc.single.rating; o.ratingSrc = sc.single.kind; o.reviews = sc.single.reviews;
          } else if (sc && sc.score != null) {
            o.score = sc.score;
            if (sc.reviews != null) o.reviews = sc.reviews;
          } else if (sc && !sc.untrusted && sc.reviews != null) {
            o.reviews = sc.reviews;
          }
        }
        if (up && isFinite(Number(it.lat)) && isFinite(Number(it.lng))) {
          o.dist = Math.round(Math.hypot((Number(it.lat) - up.lat) * 111320, (Number(it.lng) - up.lng) * 111320 * Math.cos(Number(it.lat) * Math.PI / 180)));
        }
        out.push(o);
      });
      return out;
    },
    /* 첫 화면 3섹션 가로 캐러셀 (2026-12-22 의장 지시 · Google Maps 모바일 참고)
       — 검증된 place_id 보유 매장만 먼저 채운다(오매칭·빈 타일 체감 0).
       · hot: 검증된 맛집·카페(주점 제외) 인기순(리뷰 수) 최대 n곳
       · stay: 검증된 숙박(호텔·리조트) 인기순 최대 n곳
       검증 매장이 없는 지역은 기본 정렬(state.results)의 해당 업종 상위로 대체한다. */
    homeSections: function (n) {
      var lim = Math.max(1, Math.min(12, Number(n) || 8));
      var out = { hot: [], stay: [], verified: 0, total: (state.items || []).length };
      var all = state.items || [];
      if (!all.length) return out;
      var base = userCoord();
      function distM(it) {
        if (!base) return null;
        var la = Number(it.lat), lo = Number(it.lng);
        if (!isFinite(la) || !isFinite(lo)) return null;
        return Math.round(Math.hypot((la - base.lat) * 111320, (lo - base.lng) * 111320 * Math.cos(la * Math.PI / 180)));
      }
      function pack(it) {
        return {
          id: it.id, name: it.name, catL: it.catL || '', catM: it.catM || '', catS: it.catS || '',
          addr: it.addr || '', lat: it.lat, lng: it.lng,
          google_place_id: it.google_place_id || '', google_maps_url: it.google_maps_url || '',
          g_rating: (it.g_rating != null && isFinite(Number(it.g_rating))) ? Number(it.g_rating) : null,
          g_count: (it.g_count != null && isFinite(Number(it.g_count))) ? Number(it.g_count) : null,
          dist: distM(it)
        };
      }
      function isFood(it) {
        /* 2026-12-27 (뮤즈 P0-3) — '독서실/스터디 카페' 소분류가 '카페' 정규식에 걸려 맛집 캐러셀에 섞였다. 뺀다. */
        var cs = String(it.catS || '');
        if (/독서실|스터디\s*카페/.test(cs)) return false;
        return it.catL === '음식' || /카페|커피|비알코올|제과|베이커리/.test(String(it.catM || '') + ' ' + cs);
      }
      function isBar(it) {
        return it.catM === '주점' || /주점|나이트클럽|호프|pub\b|bar\b/i.test(String(it.catS || ''));
      }
      function isStay(it) {
        return it.catL === '숙박' || /호텔|리조트|숙박|게스트하우스|호스텔/.test(String(it.catM || '') + ' ' + String(it.catS || ''));
      }
      function isVer(it) { return googlePlaceIdLooksReal(it && it.google_place_id); }
      function pop(a, b) { return (b.g_count || 0) - (a.g_count || 0) || (b.g_rating || 0) - (a.g_rating || 0); }
      var ver = all.filter(isVer);
      out.verified = ver.length;
      var hot = ver.filter(function (it) { return isFood(it) && !isBar(it) && it.g_rating != null && it.g_count != null; }).sort(pop);
      var stay = ver.filter(function (it) { return isStay(it) && it.g_rating != null && it.g_count != null; }).sort(pop);
      if (!hot.length || !stay.length) {
        var res = (state.results && state.results.length) ? state.results : all;
        if (!hot.length) hot = res.filter(function (it) { return isFood(it) && !isBar(it); }).slice(0, lim);
        if (!stay.length) stay = res.filter(isStay).slice(0, lim);
      }
      out.hot = hot.slice(0, lim).map(pack);
      out.stay = stay.slice(0, lim).map(pack);
      return out;
    },
    /* 현위치 좌표(앱이 읽은 GPS·IP 포함) */
    userCoord: function () { return userCoord(); },
    scan: scan,
    openDetail: openDetail,
    ratingBlock: ratingBlock,
    mountLive: mountRate,
    /* 묶음 3사 종합 분석 상태 — 검증·디버깅용(idle·busy·done·defer·err) */
    batchState: function () { return { state: batchRun.state, done: batchRun.done, key: batchRun.key, scores: batchRun.scores }; },
    /* 사장님 화면 등 다른 곳에서 같은 6시간 캐시로 실시간 조회를 재사용할 때 */
    rateCache: function (o) {
      if (!o || !o.name) return null;
      var e = rateCacheGet(rateKey(o), o);
      return e ? { at: e.at, data: e.data } : null;
    },
    rateGet: function (o, force) {
      if (!o || !o.name) return Promise.reject(new Error('no_name'));
      return fetchRate(o, !!force);
    },
    /* 밝은 상세 시트의 「KAMF 추천 점수」 — 카드 배지·이전 상세와 같은 계산식(확인된 평점만 종합) */
    scoreData: function (data) { return kamfScore(data); },
    /* 해외 거점(나트랑) 여부 — 출처 문구·연동 안내를 바꿀 때 쓴다. */
    isExt: function () { return isExt(state.active); },
    /* 검증용 — 지도 중심·줌(화면에는 영향 없음) */
    mapCenter: function () { return state.map ? [state.map.getCenter().lat, state.map.getCenter().lng] : null; },
    /* 통합 검색(gp)의 결과 좌표 이동이 이긴 뒤 잠시 지역 자동 비행을 멈춘다 (2026-12-28 #145608) */
    holdFly: holdFly,
    mapZoom: function () { return state.map ? state.map.getZoom() : null; },
    /* 검증·내 주변 복귀용 — 현재 지역의 경계 */
    regionBounds: function () { return state.bounds || null; },
    refreshLang: refreshLang,
    ownerStats: ownerStats,
    linkInfo: function (regionKey) { return (LINKED[resolveKey(regionKey) || state.active] || []).length; },
    count: function () { return state.items ? state.items.length : 0; },
    /* 검색 결과 좌표 — 통합 검색(gp)이 지도 이동·핀을 합칠 때 쓴다 (2026-12-21). */
    resultPoints: function () {
      var out = [];
      (state.results || []).slice(0, 300).forEach(function (it) {
        var a = Number(it.lat), o = Number(it.lng);
        if (isFinite(a) && isFinite(o) && Math.abs(a) <= 90 && Math.abs(o) <= 180 && !(a === 0 && o === 0)) out.push([a, o]);
      });
      return out;
    },
    /* 검증용 — 조건 검색 결과 수·상호만 일치해 분리한 다른 업종 수·지도 핀 수 */
    stats: function () {
      var pins = [], pinCats = {};
      try {
        if (state.hits) state.hits.eachLayer(function (l) {
          var it = l.__ik ? findItem(l.__ik) : null;
          if (it) { pins.push(it.name); pinCats[it.catL] = (pinCats[it.catL] || 0) + 1; }
        });
        if (state.hitPlain) state.hitPlain.eachLayer(function (l) {
          var it = l.__ik ? findItem(l.__ik) : null;
          if (it) { pins.push(it.name); pinCats[it.catL] = (pinCats[it.catL] || 0) + 1; }
        });
      } catch (e) {}
      return {
        results: (state.results || []).length,
        shown: document.querySelectorAll('#ikGrid .ik-card').length,
        nameOnly: state.lastNameOnly || 0,
        catIntent: !!state.lastCatIntent,
        cat: state.cat || '',
        catSel: (function () { var s = document.getElementById('ikCat'); return s ? s.value : ''; })(),
        hiddenPins: (state.hits ? state.hits.getLayers().length : 0) + (state.hitPlain ? state.hitPlain.getLayers().length : 0),
        pinCats: pinCats,
        filtering: !!(document.getElementById('dfMap') || {}).classList && document.getElementById('dfMap').classList.contains('ik-filtering')
      };
    },
    ready: function () { return !!(state.items && state.items.length); },
    /* app.js dfSyncResultView 가 목록 표시 상태를 바꾼 뒤 센티널을 다시 판단하게 한다 (2026-12-27) */
    syncMore: moreSync,
    nation: function () { return NAT.manifest; },
    ensureNation: ensureManifest,
    setSido: function (name) { NAT.sido = name || ''; mountTools(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initNation);
  else initNation();
})();

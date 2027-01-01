/* KAMF · AIDODO — 매장 카드·상세 썸네일 헬퍼 (2026-12-29 v4 · 업종 53종 — yoga 분리 · 대표 이미지 33버킷)
   규칙:
     1) 매장 데이터에 실사진(photo_url · image_url · photos[0] · raw_sources 이미지 · 사장님 등록 사진)이
        있으면 그것을 먼저 쓴다. 로딩 실패(onerror)하면 업종 대표 이미지로 자연스럽게 바꾼다.
     2) 실사진이 없으면 assets/thumbs/ 의 세부 업종별 컬러 실사 썸네일(240×240 WebP)을 <img> 로 보여 준다.
   매칭 순서(2026-12-21 전수 조사: 소상공인 상가정보 256개 시·군·구 2,753,778곳 + 해외 97개 도시):
     A. 소분류·명시 카테고리(category · basic_category · catS)에서 구체 업종을 먼저 잡는다.
     B. A가 비거나 뭉뚱그려져 있으면 매장명(name · nameEn · nameKo) 키워드로 구체 업종을 다시 잡는다.
        (예: 카테고리가 그냥 '음식'/'기타 간이' 여도 이름에 피자·Pizza → pizza, 스시·초밥 → japanese,
         쌀국수·Phở → vietnamese, 네일·Nail → nail)
     C. 중분류(catM) — 국내 공공데이터·해외 OSM 의 중분류 낱말.
     D. 대분류(catL)와 넓은 업종 규칙(기존 13종: food·cafe·dessert·spa·hotel·shop·clinic·edu·finance·
        service·corporate·leisure·default)으로 남은 매장을 덮는다.
   유료 Google Places Photos API 호출은 하지 않는다(무료 URL·로컬 에셋만). */
(function () {
  var BASE = 'assets/thumbs/';

  /* 실제 파일이 있는 업종 키 53종 (기존 13 + 세부 38 + gas + yoga) */
  var KEYS = {
    /* 기존 13 */
    food: 1, cafe: 1, dessert: 1, spa: 1, hotel: 1, shop: 1, clinic: 1, edu: 1, finance: 1,
    service: 1, corporate: 1, leisure: 1, default: 1,
    /* 세부 업종 39 (DB 상위 업종 순) */
    korean_baekban: 1, korean_bbq: 1, korean_soup: 1, jokbal: 1, bunsik: 1,
    chicken: 1, pizza: 1, burger: 1, japanese: 1, chinese: 1, vietnamese: 1,
    noodles: 1, seafood: 1, bar: 1, western: 1, bakery: 1,
    hair: 1, nail: 1, skincare: 1, dental: 1, pharmacy: 1, fitness: 1, yoga: 1,
    realestate: 1, grocery: 1, convenience: 1, fashion: 1, cosmetics: 1, florist: 1,
    auto: 1, gas: 1, laundry: 1, interior: 1, karaoke: 1, resort: 1, cleaning: 1,
    butcher: 1, photo: 1, print: 1, travel: 1
  };

  function rawStr(v) { return (typeof v === 'string') ? v.trim() : ''; }

  function urlOk(u) {
    u = rawStr(u);
    if (!u || u.length > 1200) return '';
    if (/^(https?:)?\/\//i.test(u)) return u;
    if (/^data:image\//i.test(u)) return u;
    if (/^\/[^/]/.test(u)) return u;
    if (/^assets\//.test(u) || /^\.\/assets\//.test(u)) return u;
    return '';
  }

  /* 문자열·배열·{src|url|...} 어느 형태로 와도 이미지 URL 하나를 뽑는다. */
  function pick(v) {
    if (!v) return '';
    if (typeof v === 'string') return urlOk(v);
    if (Array.isArray(v)) {
      for (var i = 0; i < v.length; i++) { var r = pick(v[i]); if (r) return r; }
      return '';
    }
    if (typeof v === 'object') {
      var cand = [v.src, v.url, v.href, v.photo_url, v.image_url, v.image, v.photo, v.thumbnail, v.thumb, v.contentUrl, v.picture];
      for (var j = 0; j < cand.length; j++) { var r2 = pick(cand[j]); if (r2) return r2; }
    }
    return '';
  }

  /* raw_sources 안에 섞여 있는 이미지(예: google place photo, owner upload)를 재귀로 찾는다. */
  function fromRaw(src) {
    if (!src || typeof src !== 'object') return '';
    var budget = 80;
    function walk(o, depth) {
      if (!o || depth > 4 || budget <= 0) return '';
      budget--;
      if (Array.isArray(o)) {
        for (var i = 0; i < o.length; i++) { var r = walk(o[i], depth + 1); if (r) return r; }
        return '';
      }
      if (typeof o !== 'object') return '';
      var keys = Object.keys(o), k, v, hit;
      for (k = 0; k < keys.length; k++) {
        if (/^(photo|photo_url|photos|image|image_url|images|thumbnail|thumbnail_url|thumb|picture|picture_url|main_photo|cover|cover_photo|owner_photo)$/i.test(keys[k])) {
          hit = pick(o[keys[k]]);
          if (hit) return hit;
        }
      }
      for (k = 0; k < keys.length; k++) {
        v = o[keys[k]];
        if (v && typeof v === 'object') { hit = walk(v, depth + 1); if (hit) return hit; }
      }
      return '';
    }
    return walk(src, 0);
  }

  /* 실사진 URL — 없으면 ''. */
  function photo(it) {
    if (!it) return '';
    /* 첫 화면 3섹션 24곳 전용 실제 사진(assets/real-photos.js)이 최우선 (2026-12-22). */
    if (window.KAMF_REAL_PHOTO) {
      var rp = window.KAMF_REAL_PHOTO(it);
      if (rp) return rp;
    }
    var direct = [
      it.photo_url, it.image_url, it.owner_photo, it.owner_photo_url, it.ownerPhoto,
      it.registered_photo, it.kamf_photo, it.photo, it.image, it.thumbnail, it.thumb,
      it.picture, it.photos, it.images
    ];
    for (var i = 0; i < direct.length; i++) { var r = pick(direct[i]); if (r) return r; }
    if (it.raw_sources) { var rr = fromRaw(it.raw_sources); if (rr) return rr; }
    if (it.raw) { var r3 = fromRaw(it.raw); if (r3) return r3; }
    return '';
  }

  /* ── 세부 업종 규칙 ─────────────────────────────────────────────────────────────
     위에서부터 먼저 맞는 규칙이 이긴다(구체 → 넓음).
     소분류·카테고리(A), 상호(B), 중분류(C)에 같은 규칙표를 쓴다.
     겹치는 낱말은 반드시 더 구체적인 규칙을 위에 둔다:
       · '해산물 구이/찜' 이 korean_bbq 의 '구이' 보다 seafood 에 먼저 걸리게
       · '일식 회/초밥' 이 seafood 보다 japanese 에 먼저
       · '마라탕' 이 korean_soup 보다 chinese 에 먼저
       · '순대국' 이 bunsik(순대) 보다 korean_soup 에 먼저
       · '일식 면 요리' 가 japanese 보다 noodles 에 먼저
       · '닭/오리고기 구이/찜' 이 korean_bbq 보다 chicken 에 먼저 */
  var RULES = [
    /* 먹거리 — 구체 요리부터 */
    ['pizza',          /피자|pizza|pizzeria/i],
    ['chicken',        /치킨|닭강정|닭\s?\/?\s?오리고기|통닭|chicken|닭\s?구이|닭\s?찜/i],
    ['jokbal',         /족발|보쌈|jokbal|bossam/i],
    ['chinese',        /중국집|(^|[\s·\/&,])중식|중화|마라탕|훠궈|마라|chinese|짬뽕|탕수육|딤섬/i],
    ['korean_soup',    /국\s?\/\s?탕|찌개|국밥|설렁탕|곰탕|해장국|순대국|순댓국|삼계탕|감자탕|수제비|추어탕/i],
    ['bunsik',         /김밥|만두|분식|떡볶이|순대|튀김|kimbap|mandu|snack\s?bar/i],
    ['vietnamese',     /베트남|쌀국수|동남아|phở|pho\b|vietnam|분짜|반미/i],
    ['noodles',        /국수|칼국수|냉면|밀면|우동|소바|라멘|일식\s?면|noodle|ramen|udon|soba/i],
    ['japanese',       /(^|[\s·\/&,])일식|초밥|사시미|스시|sushi|sashimi|돈가스|돈까스|카레|덮밥|오마카세|일본\s?요리|japanese/i],
    ['seafood',        /횟집|해산물|해물|복\s?요리|복어|수산물|건어물|젓갈|생선|조개|오징어|seafood|fish\s?market|회\s?\/\s?초밥/i],
    ['korean_bbq',     /돼지고기|소고기|구이\s?\/\s?찜|구이|곱창|숯불|바비큐|바베큐|bbq|갈비|고기\s?·?\s?구이|고깃집|육회|정육식당/i],
    ['burger',         /버거|햄버거|burger|패스트\s?푸드|fast\s?food/i],
    ['bar',            /주점|생맥주|호프|이자카야|유흥|나이트클럽|칵테일|와인\s?바|펍\b|pub\b|bar\b|wine|(^|\s)바(\s|$)|호프집/i],
    ['western',        /경양식|서양식|파스타|스테이크|패밀리레스토랑|이탈리안|프랑스|american|italian|steak|pasta|western|이태리/i],
    ['bakery',         /빵|제과|제빵|베이커리|도넛|패스트리|페이스트리|베이글|bakery|donut|pastry|bread|croissant|과자\s?·?\s?제과/i],
    ['edu',            /독서실|스터디\s?카페/i],
    ['cafe',           /카페|커피|비알코올|찻집|버블티|다방|cafe|coffee|bubble\s?tea|tea\s?house/i],
    ['dessert',        /디저트|아이스크림|빙수|케이크|떡\s?\/?\s?한과|한과|떡집|초콜릿|젤라토|dessert|ice\s?cream|gelato|cake|chocolate|와플|마카롱/i],
    ['korean_baekban', /백반|한정식|한식|구내식당|뷔페|기타\s?한식|향토\s?음식|향토음식|한국\s?음식|korean/i],

    /* 뷰티·건강 */
    ['nail',           /네일|nail/i],
    /* 2026-12-29 — 피부과의원(보건의료|의원|피부/비뇨기과 의원)은 피부관리실이 아니라 병원(clinic → health)이다.
       피부 관리실·에스테틱·체형/비만 관리만 skincare. */
    ['skincare',       /피부\s?관리|에스테틱|체형|비만|skincare|aesthetic/i],
    ['dental',         /치과|dental/i],
    ['pharmacy',       /약국|약\s?방|건강보조식품|의약|드럭스토어|pharmacy|drug\s?store|drugstore|약사/i],
    ['hair',           /미용실|헤어|바버|살롱|이용\s?·\s?미용|뷰티\s?·\s?미용|이용|미용|hair\s?salon|barber|salon/i],
    /* 2026-12-29 — fitness(헬스장)와 yoga(요가·필라테스) 분리: 요가 스튜디오 사진 유지용 키 */
    ['yoga',           /요가|필라테스|yoga|pilates/i],
    ['fitness',        /헬스\s?장|헬스|피트니스|체력단련|gym|fitness/i],
    ['spa',            /목욕탕|사우나|찜질방|마사지|안마|온천|욕탕|스파|\bspa\b|massage|sauna/i],

    /* 소매 */
    ['service',        /수선업/i],
    ['realestate',     /부동산|공인\s?중개|real\s?estate|realty/i],
    ['butcher',        /정육|육류|butcher|meat\s?shop/i],
    ['florist',        /꽃집|꽃\s?배달|플라워|꽃\s?소매|florist|flower/i],
    ['cosmetics',      /화장품|cosmetic|beauty\s?supply|향수/i],
    ['convenience',    /편의점|convenience/i],
    ['grocery',        /슈퍼\s?마켓|슈퍼|마트|식료품|채소|과일|청과|반찬|곡물|곡분|종합\s?소매|종합소매|시장(?!\s?조사)|델리|grocery|supermarket|\bmart\b|delicatessen/i],
    ['corporate',      /전문\s?디자인|시각\s?디자인|제품\s?디자인|패션\s?\/?\s?섬유/i],
    ['fashion',        /의류|의복|패션|신발|가방|잡화|한복|가발|유아용\s?의류|섬유\s?·\s?의복|boutique|clothing|fashion|apparel/i],

    /* 서비스·여가·숙박 */
    /* 주유소 — 2026-12-29 「임시 대표 이미지」 교체: 주유소·주유소 부설 매장이 auto(정비소) → service(사무실) 사진으로
       뜨던 것을 주유소 전용 대표 이미지(gas)로. 편의점 규칙보다 앞에 두지 않는다(편의점은 편의점 사진, 이름에 주유소가 든
       매장만 key() 맨 위 GAS_NAME 에서 gas 로 보낸다). */
    ['gas',            /주유소|주유\s?점|셀프\s?주유|주유\s?충전|LPG|충전소|연료\s?소매/i],
    ['auto',           /자동차|모터사이클|타이어|오토바이|카센터|정비\s?소|auto\s?repair|car\s?wash|car\s?repair|auto\s?shop/i],
    ['laundry',        /세탁|빨래방|드라이\s?크리닝|크리닝|dry\s?clean|laundry|의류\s?\/\s?이불\s?수선/i],
    ['cleaning',       /청소(?!년)|방제|소독|구충|cleaning|pest\s?control/i],
    ['interior',       /인테리어|건축\s?설계|실내\s?장식|리모델링|interior\s?design|remodel/i],
    ['karaoke',        /노래방|노래\s?연습장|코인\s?노래|karaoke|노래\s?바/i],
    ['leisure',        /만화방|비디오방|PC\s?방|피시방|전자\s?게임장|당구|볼링|골프|수영장|테니스장|탁구장|스쿼시|낚시터|캠핑|글램핑|오락관련|오락장/i],
    ['resort',         /펜션|리조트|콘도|풀\s?빌라|풀빌라|resort|pool\s?villa/i],
    ['photo',          /사진\s?촬영|사진관|포토\s?스튜디오|photo\s?studio/i],
    ['print',          /명함|간판|광고물\s?제작|인쇄|복사|출력|print\s?shop|printing/i],
    ['travel',         /여행사|여행\s?·?\s?예약|travel\s?agency|tour\s?operator|투어/i],
    ['edu',            /학원|학교|교육|독서실|스터디\s?카페|서점|도서|도서관|academy|school|education|library|tutor|book\s?store|bookstore|study\s?cafe/i],
    ['finance',        /은행|금융|보험|증권|핀테크|환전|세무|회계|법무|변호사|법무사|행정사|노무사|변리사|bank|finance|insurance|securities|fintech|tax|law/i],
    ['clinic',         /병원|의원|한의원|한방|의료|보건|요양|유사\s?의료|피부과|피부\s?\/\s?비뇨기과|clinic|hospital|medical|veterinar|동물병원/i],
    ['hotel',          /호텔|숙박|모텔|여관|게스트하우스|게스트\s?하우스|호스텔|아파트먼트|레지던스|기숙사|고시원|hotel|lodging|guesthouse|hostel|apartment|residence/i]
  ];

  /* 카테고리 문자열 조합 (단계별) */
  function catTier(it) {
    return {
      specific: [
        it.category, it.basic_category, it.sub_industry, it.vertical, it.industry, it.catS
      ].filter(Boolean).join(' '),
      mid: [it.catM].filter(Boolean).join(' '),
      major: [it.catL].filter(Boolean).join(' ')
    };
  }
  function nameStr(it) {
    return [it.name, it.nameEn, it.nameKo, it.branch].filter(Boolean).join(' ');
  }

  /* RULES 적용 — 맞는 첫 키 또는 ''. onlyFood 면 먹거리 규칙만 본다(한식 뭉뚱그림 버킷의 상호 보정용). */
  function matchRules(s, onlyFood) {
    if (!s) return '';
    for (var i = 0; i < RULES.length; i++) {
      if (onlyFood && !FOOD_NAME_KEYS[RULES[i][0]]) continue;
      if (RULES[i][1].test(s)) return RULES[i][0];
    }
    return '';
  }

  /* 상호 보정에서 쓰는 먹거리 세부 키 */
  var FOOD_NAME_KEYS = {
    pizza: 1, chicken: 1, jokbal: 1, chinese: 1, korean_soup: 1, bunsik: 1, vietnamese: 1,
    noodles: 1, japanese: 1, seafood: 1, korean_bbq: 1, burger: 1, bar: 1, western: 1,
    bakery: 1, cafe: 1, dessert: 1, korean_baekban: 1
  };
  /* 한식 뭉뚱그림 버킷 키 — 공공데이터 소분류가 '백반/한정식' 하나로 뭉쳐 있어도
     상호에 구체 요리(찌개·국밥·족발·숯불갈비·칼국수·쌀국수…)가 있으면 그쪽 이미지가 더 정확하다. */
  var GENERIC_FOOD_KEYS = { korean_baekban: 1, food: 1 };
  /* 상호에 주유소가 든 매장(예: 씨유풍덕천주유소점 — 주유소 자리의 CU 편의점, 종합 소매 · 편의점)을 gas 로 보내는 이름 규칙 (2026-12-29).
     '가스충전' 은 에어컨 가스충전(중고가전) 매장을 잘못 잡으므로 LPG충전만 본다. */
  var GAS_NAME = /주유소|주유\s?점|셀프\s?주유|LPG\s?충전/;

  /* 매장명 키워드는 업종 결이 맞는 대분류에서만 쓴다(오탐 방지). L 이 없으면(해외·수집 DB 일부) 허용. */
  function nameAllowed(key, L) {
    if (!L) return true;
    if (/^(pizza|chicken|burger|jokbal|chinese|korean_soup|korean_bbq|bunsik|vietnamese|noodles|japanese|seafood|bar|western|bakery|cafe|dessert|korean_baekban)$/.test(key)) {
      return /음식/.test(L);
    }
    if (/^(nail|skincare|dental|pharmacy|hair|fitness|yoga|spa)$/.test(key)) {
      return /수리|개인|보건|의료|미용|이용|소매|예술|스포츠/.test(L);
    }
    if (/^(realestate|grocery|convenience|butcher|florist|cosmetics|fashion|shop)$/.test(key)) {
      return /소매|부동산|사업|과학|기술/.test(L);
    }
    if (key === 'auto') return /수리|개인|소매|운수|과학|기술/.test(L);
    if (key === 'gas') return /수리|개인|소매|운수|과학|기술|음식|숙박/.test(L);
    if (key === 'hotel' || key === 'resort') return /숙박|음식|소매|기타/.test(L);
    if (key === 'edu') return /교육|소매|음식|기타|예술|스포츠/.test(L);
    if (key === 'clinic') return /보건|의료|기타|수리|개인|소매/.test(L);
    if (key === 'laundry' || key === 'cleaning' || key === 'interior' || key === 'karaoke' || key === 'photo' || key === 'print' || key === 'travel' || key === 'service' || key === 'leisure') {
      return /수리|개인|사업|기술|과학|예술|스포츠|시설|임대|교육|소매|기타|관광|여가|숙박|음식/.test(L);
    }
    if (key === 'finance') return /사업|부동산|과학|기술|기타|금융/.test(L);
    if (key === 'corporate') return /사업|기술|과학|시설|임대|기타|교육|소매/.test(L);
    return true;
  }

  /* 넓은 대분류 매핑 — 기존 13종. 세부 규칙에 걸리지 않은 나머지 매장을 덮는다. */
  function broad(it, cat) {
    var L = String(it.catL || '');
    if (!cat) return 'default';
    if (/카페|커피|다방|찻집|버블티|음료점|cafe|coffee|espresso|tea\s?house|teahouse|bubble\s?tea/i.test(cat)) return 'cafe';
    if (/빵|제과|제빵|베이커리|디저트|아이스크림|도넛|케이크|패티세리|bakery|dessert|patisserie|ice\s?cream|donut/i.test(cat)) return 'bakery';
    if (/호텔|숙박|숙소|리조트|모텔|게스트하우스|호스텔|아파트먼트|guesthouse|hostel|hotel|resort|lodging|apartment/i.test(cat)) return 'hotel';
    if (/요가|필라테스|yoga|pilates/i.test(cat)) return 'yoga';
    if (/헬스\s?장|헬스|피트니스|체력단련|gym|fitness/i.test(cat)) return 'fitness';
    if (/스파|마사지|뷰티|미용|헤어|네일|바버|살롱|이용·미용|욕탕|사우나|spa|massage|nail|beauty|hair|salon|barber/i.test(cat)) return 'spa';
    if (/약국|병원|의원|클리닉|치과|한의원|의료|보건|스크리닝|pharmacy|clinic|hospital|dental|medical|health/i.test(cat)) return 'clinic';
    if (/교육|학원|학교|서점|도서|library|school|academy|education|tutor|book/i.test(cat)) return 'edu';
    if (/은행|금융|보험|증권|핀테크|환전|세무|회계|법무|bank|finance|financial|insurance|securities|fintech/i.test(cat)) return 'finance';
    if (/부동산|real\s?estate|realty/i.test(cat)) return 'realestate';
    if (/음식|식당|레스토랑|분식|고기|구이|해산물|쌀국수|국밥|찌개|치킨|피자|버거|주점|펍|푸드코트|한식|중식|일식|양식|외식|요리|스테이크|초밥|바비큐|식료품|restaurant|food|seafood|pho|noodle|bbq|grill|pizza|burger|chicken|sushi|kitchen|eatery/i.test(cat)) return 'food';
    if (/마트|편의점|소매|쇼핑|매장|상점|의류|잡화|슈퍼|기념품|화장품|꽃집|shop|store|market|retail|boutique|mall|fashion|florist/i.test(cat)) return 'shop';
    if (/수리|개인\s?서비스|세탁|이사|청소|용역|repar|laundry|cleaning|service/i.test(cat)) return 'service';
    if (/관광|여가|예술|스포츠|공원|해변|여행|체육|헬스|오락|노래방|당구|골프|수영|캠핑|낚시|tourist|leisure|travel|attraction|sport|gym|art|museum/i.test(cat)) return 'leisure';
    if (/시설|임대|부동산|과학|기술|기업|공공|회사|사업\s?서비스|컨설팅|광고|디자인|엔지니어링|office|corporate|company|public|real\s?estate|tech|agency|consult/i.test(cat)) return 'corporate';
    if (/숙박/.test(L)) return 'hotel';
    if (/교육/.test(L)) return 'edu';
    if (/보건|의료/.test(L)) return 'clinic';
    if (/부동산/.test(L)) return 'realestate';
    if (/음식/.test(L)) return 'food';
    if (/소매/.test(L)) return 'shop';
    if (/수리|개인/.test(L)) return 'service';
    if (/예술|스포츠|관광|여가/.test(L)) return 'leisure';
    if (/과학|기술|시설|임대|사업/.test(L)) return 'corporate';
    return 'default';
  }

  /* 업종 분류 — 카드 · 상세 시트 공용.
     A(소분류·카테고리) → A'(한식 뭉뚱그림 버킷은 상호의 구체 요리로 보정) → B(매장명) → C(중분류) → D(대분류 넓은 규칙) 순. */
  function key(it) {
    if (!it) return 'default';
    var t = catTier(it);
    var L = String(it.catL || '');
    var nm = nameStr(it);
    var k;

    /* 0. 주유소 부설 매장 — 상호에 「주유소」가 든 매장은 업종이 편의점이어도 주유소 대표 이미지(gas).
       씨유풍덕천주유소점(종합 소매 · 편의점, 포은대로 402)처럼 주유소 자리의 편의점은 주유소+편의점 건물이 보이는 사진이 맞다 (2026-12-29). */
    if (GAS_NAME.test(nm) && nameAllowed('gas', L)) return 'gas';

    /* A. 소분류·명시 카테고리 */
    k = matchRules(t.specific);
    if (k && !GENERIC_FOOD_KEYS[k]) return k;

    /* A'. 한식 뭉뚱그림(백반/한정식·음식)이면 상호의 구체 요리를 먼저 본다 */
    if (k) {
      var kn = matchRules(nm, true);
      if (kn && nameAllowed(kn, L)) return kn;
      return k;
    }

    /* B. 매장명 키워드 — 카테고리가 뭉뚱그려져 있을 때 이름이 말해 준다 */
    k = matchRules(nm);
    if (k && nameAllowed(k, L)) return k;

    /* C. 중분류 */
    k = matchRules(t.mid);
    if (k) return k;

    /* D. 대분류·넓은 규칙 */
    var all = [t.specific, t.mid, t.major].filter(Boolean).join(' ');
    return broad(it, all);
  }

  function path(k) { return BASE + (KEYS[k] ? k : 'default') + '.webp'; }

  /* ── 3단계 업종별 기본 대표 썸네일 33종 (640×400 WebP · 2026-12-27 신설 → 2026-12-29 convenience·gas → 2026-12-29 22종 전면 교체) ─────────────
     실제 매장 사진이 없는 매장(/p/ 동적 페이지 · 메인 상세 시트)의 「임시 대표 이미지」.
     53종 키를 업종 결이 맞는 33버킷으로 묶는다.
     · 2026-12-29 — 편의점이 retail(도자기·소품샵) · 주유소가 service(사무실)로 잘못 붙던 것을 각각
       편의점 내부(convenience) · 주유소 전경(gas) 전용 사진으로 분리.
     · 2026-12-29 (2차) — 틀린 22버킷 전용 사진 신설(fashion·realestate·bar·grocery·leisure·skincare·travel·pharmacy·
       bakery·auto·cosmetics·photo·cleaning·nail·fitness·print·florist·laundry·karaoke·butcher·spa·shop).
       yoga(요가·필라테스)는 fitness 와 키를 분리해 기존 요가 스튜디오(yoga.webp)를 유지. 피부과의원은 clinic(health)으로. */
  var CAT_BASE = '/assets/cat-thumbs/';
  var CAT_OF = {
    korean_baekban: 'food', korean_bbq: 'food', korean_soup: 'food', jokbal: 'food', bunsik: 'food',
    chicken: 'food', pizza: 'food', burger: 'food', japanese: 'food', chinese: 'food', vietnamese: 'food',
    noodles: 'food', seafood: 'food', western: 'food', food: 'food',
    bar: 'bar', bakery: 'bakery',
    cafe: 'cafe', dessert: 'cafe',
    hotel: 'stay', resort: 'stay',
    hair: 'beauty', nail: 'nail', skincare: 'skincare', spa: 'spa',
    clinic: 'health', dental: 'health', pharmacy: 'pharmacy',
    interior: 'interior',
    shop: 'shop', grocery: 'grocery', fashion: 'fashion', butcher: 'butcher', florist: 'florist', cosmetics: 'cosmetics',
    convenience: 'convenience', gas: 'gas',
    edu: 'edu',
    yoga: 'yoga', fitness: 'fitness', leisure: 'leisure', karaoke: 'karaoke', travel: 'travel',
    finance: 'service', corporate: 'service', service: 'service', auto: 'auto', laundry: 'laundry',
    photo: 'photo', print: 'print', realestate: 'realestate', cleaning: 'cleaning', default: 'service'
  };
  /* ── kr_companies(531만 기업 DB) 업종 라벨 → 33버킷 (2026-12-30) ─────────────
     /v1/kamf/places-search 의 companies 항목은 사진 필드가 없다. industry(31개 라벨) · sub_industry(KSIC 업종명)로
     cat-thumbs 33버킷 대표 이미지를 고른다.
       순서: ① sub_industry·category 의 구체 업종 낱말(기존 RULES 재사용 — 미용업→beauty, 의원→health, 커피 전문점→cafe …)
             → ② 기업 세부 보조규칙(CO_SUB) → ③ industry 라벨 표(CO_INDUSTRY) → ④ service(사무실, 기본 버킷).
     kr_companies 가 아닌 일반 매장(stores·places)은 이 표를 쓰지 않는다(기존 key()·CAT_OF 그대로). */
  var CO_INDUSTRY = {
    '프랜차이즈·외식': 'food',
    '이커머스·D2C': 'shop', '유통·도매': 'shop', '도매·유통': 'shop',
    '의료기관': 'health', '의료·바이오·클리닉': 'health', '건강기능식품': 'pharmacy',
    '부동산·임대': 'realestate',
    '에듀테크·온라인 교육': 'edu',
    '공공·교육기관': 'service',
    '화장품': 'cosmetics',
    '건설·엔지니어링': 'interior',
    '기타 서비스': 'service', '기타 제조': 'service', '물류·포워딩': 'service',
    '제조·정밀가공': 'service', 'IT·소프트웨어': 'service', '회계·세무·노무': 'service',
    '마케팅·커머스': 'service', '무역·수출입': 'service', '반도체·부품·소재': 'service',
    '법률·회계·컨설팅': 'service', '금융·보험': 'service', '물류·운송·무역': 'service',
    '제조·로봇': 'service', '인증·시험·규제': 'service', 'HR·채용 서비스': 'service',
    '기능성 원료·소재': 'service', '제조·통신장비': 'service', '기업·전문서비스': 'service',
    '제조·공장': 'service'
  };
  /* sub_industry 보조규칙 — 기존 RULES 가 놓친 기업 세부 업종만. 위에서부터 먼저 맞는 규칙이 이긴다. */
  var CO_SUB = [
    [/축산|육류\s?판매|정육점|식육/, 'butcher'],
    [/석유\s?판매|주유|LPG|고압\s?가스|연료\s?소매/, 'gas'],
    [/민박|숙박|모텔|호텔|여관|게스트\s?하우스/, 'stay'],
    [/배관|냉.?난방|전기\s?공사|건축|건설|실내\s?장식|도배|미장|창호|지붕|철근|토목|조경\s?공사|해체/, 'interior'],
    [/출판|인쇄|제본|복사/, 'print'],
    [/게임\s?제공|PC\s?방|피시방|인터넷\s?컴퓨터\s?게임/, 'leisure'],
    [/영화\s?상영|공연|예술|무용|음악단체/, 'leisure'],
    [/체육|태권도|무술|수영|골프|볼링/, 'fitness'],
    [/목욕|사우나|찜질방|온천|마사지/, 'spa'],
    [/청소|위생\s?관리|방제|소독/, 'cleaning'],
    [/여행/, 'travel'],
    [/의약품|건강기능식품|건강보조식품/, 'pharmacy'],
    [/급식/, 'food'],
    [/즉석\s?판매\s?제조|식품\s?제조\s?가공|식품\s?소분/, 'grocery'],
    [/화장품/, 'cosmetics'],
    [/가구|수납|생활용품|안경|시계|귀금속|기념품|완구|문구|도서/, 'shop'],
    [/도매|소매|판매업|판매점|판매소|종합몰|쇼핑/, 'shop']
  ];
  function isCompany(it) {
    return !!(it && (it.db_source === 'kr_companies' || it.kind === 'company'));
  }
  function companyBucket(it) {
    if (!it) return 'service';
    var sub = rawStr(it.sub_industry), ind = rawStr(it.industry);
    if (sub) {
      var k = matchRules(sub);
      if (k) return CAT_OF[k] || 'service';
      for (var i = 0; i < CO_SUB.length; i++) { if (CO_SUB[i][0].test(sub)) return CO_SUB[i][1]; }
    }
    if (ind && CO_INDUSTRY[ind]) return CO_INDUSTRY[ind];
    /* 라벨이 없거나 낯설면 낱말로 한 번 더 */
    var s = [sub, it.category].filter(Boolean).join(' ');
    if (/음식|외식/.test(s)) return 'food';
    if (/소매|판매|유통|도매|쇼핑/.test(s)) return 'shop';
    if (/교육|학원/.test(s)) return 'edu';
    if (/의료|병원|의원/.test(s)) return 'health';
    return 'service';
  }
  function catKey(it) { if (isCompany(it)) return companyBucket(it); return CAT_OF[key(it)] || 'service'; }
  function catPath(it) { return CAT_BASE + catKey(it) + '.webp'; }
  /* 2027-01-01 (sw v294) — 업종별 세부 대표사진 134종(assets/industry-photos · kamf-industry-photos.js).
     기존 cat-thumbs(33버킷)·thumbs(53키) 를 유지한 '세부 업종 레이어'로, 실제 사장 사진이 없을 때만 먼저 쓴다.
     글자 노출 qa_flags 2종(exterior-signage·korean-restaurant)은 매핑에서 빠져 있다. */
  function industryPhoto(it) {
    /* 2027-01-01 (sw v295) — 주유소 브랜드별 대표 이미지 5종(assets/gas-brand). 매칭 없으면 아래 v294 세부 업종 사진으로. */
    if (it && window.KAMF_GAS_BRANDS) { try { var gb = window.KAMF_GAS_BRANDS.match(it); if (gb) return gb; } catch (e) {} }
    var D = window.KAMF_INDUSTRY_PHOTOS;
    if (!D || !it) return '';
    try {
      var u = (typeof D.match === 'function') ? D.match(it) : (D.matchCat(it) || D.matchName(it));
      /* 2027-01-01 (sw v295) — /p/?code=.. 처럼 하위 경로 페이지에서 'assets/...' 상대경로가
         /p/assets/... 로 풀려 404 나던 것 수정: 사이트 루트 절대경로('/assets/...')로 보정한다. */
      u = u ? String(u) : '';
      if (u && u.charAt(0) !== '/' && u.indexOf('assets/') === 0) u = '/' + u;
      return u;
    } catch (e) { return ''; }
  }
  /* ── 2027-01-01 (sw v296) — 중립 플레이스홀더 ───────────────────────────────
     세부 업종 전용 사진(industryPhoto)이 없으면 대분류 사진(소매→의류·스포츠→요가·오락→해변·교육→강의실 …)을
     대신 붙이지 않고, 업종 이름과 아이콘만 있는 중립 SVG 를 보여 준다(틀린 사진 0건).
     목록 카드(html) · 상세 히어로(catHtml) · /p/ · tempHero 가 모두 heroSrc(it) 한 경로를 쓰므로
     같은 매장은 목록과 상세에서 항상 같은 이미지를 쓴다. */
  var PH_CACHE = {};
  function xmlEsc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function phLabel(it) {
    var s = '';
    if (it) s = it.catS || it.category || it.basic_category || it.sub_industry || it.catM || it.catL || '';
    s = String(s || '').replace(/\s+/g, ' ').trim();
    if (!s) return '매장';
    var a = s.split('');
    if (a.length > 14) s = a.slice(0, 13).join('') + '…';
    return s;
  }
  function placeholder(it) {
    var label = phLabel(it);
    var hit = PH_CACHE[label];
    if (hit) return hit;
    var ff = "Pretendard, 'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans CJK KR', sans-serif";
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">' +
      '<rect width="640" height="400" fill="#EEF2F0"/>' +
      '<circle cx="320" cy="164" r="94" fill="#E3EBE7"/>' +
      '<g fill="none" stroke="#9DB1A8" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M258 146 L282 110 H358 L382 146"/>' +
        '<path d="M250 146 H390 V238 H250 Z"/>' +
        '<path d="M302 238 V194 H338 V238"/>' +
        '<rect x="266" y="172" width="20" height="24" rx="2"/>' +
        '<rect x="354" y="172" width="20" height="24" rx="2"/>' +
      '</g>' +
      '<text x="320" y="320" text-anchor="middle" font-family="' + ff + '" font-size="34" font-weight="700" fill="#3E4B46">' + xmlEsc(label) + '</text>' +
      '</svg>';
    hit = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    PH_CACHE[label] = hit;
    return hit;
  }
  /* 매장 대표 이미지의 단일 경로 — 실제 사장 사진은 photo(it), 없으면 세부 업종 사진, 그것도 없으면 중립 플레이스홀더. */
  function heroSrc(it) { return industryPhoto(it) || placeholder(it); }
  /* 상세 히어로·/p/ 히어로의 임시 대표 이미지 URL — 세부 업종 사진 → 없으면 중립 플레이스홀더. */
  function tempHero(it) { return heroSrc(it); }
  /* 「임시 대표 이미지」 배지가 붙은 16:10 대표 이미지 박스 */
  function catHtml(it, wrapClass) {
    var ck = catKey(it);
    var ind = industryPhoto(it);
    var hero = ind || placeholder(it);
    return '<figure class="' + (wrapClass || 'df-dt-hero') + ' cat-thumb">' +
      '<img src="' + escAttr(hero) + '" alt="" loading="lazy" decoding="async" data-cat-thumb="' + escAttr(ck) + '"' + (ind ? ' data-industry="1"' : ' data-placeholder="1"') + ' width="640" height="400">' +
      '<figcaption class="cat-thumb-tag">임시 대표 이미지 (실제 사진 등록 시 교체)</figcaption></figure>';
  }

  function escAttr(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* img 로드 실패 → 같은 매장의 대표 이미지(세부 업종 사진 또는 중립 플레이스홀더)로 한 번만 바꾼다. */
  function fallback(img) {
    if (!img) return;
    img.onerror = null;
    var fb = img.getAttribute('data-fb') || placeholder(null);
    img.src = fb;
    img.setAttribute('data-fallback', '1');
    img.alt = '';
    var box = img.parentNode;
    if (box && box.classList) { box.classList.remove('thumb-photo'); box.classList.add('thumb-cat'); }
  }

  /* 카드/상세 썸네일 HTML. wrapClass 예: 'ik-thumb ik-thumb-sm' · 'ik-thumb ik-thumb-lg' · 'df-dt-thumb'
     2027-01-01 (sw v296) — 실사진이 없으면 목록 카드도 상세 히어로(catHtml)와 똑같이 heroSrc(it) 를 쓴다.
     (예전에는 목록이 assets/thumbs/<key>.webp — leisure=해변 등 — 로 따로 떨어져 목록≠상세 였다.) */
  function html(it, wrapClass) {
    var cls = wrapClass || 'ik-thumb ik-thumb-sm';
    var name = (it && it.name) || '';
    var ck = catKey(it);
    var ind = industryPhoto(it);
    var hero = ind || placeholder(it);
    var p = photo(it);
    if (p) {
      return '<div class="' + cls + ' thumb-photo"><img src="' + escAttr(p) + '" alt="' + escAttr(name) + '" loading="lazy" decoding="async" data-fb="' + escAttr(hero) + '" onerror="KAMF_THUMB.fallback(this)"></div>';
    }
    return '<div class="' + cls + ' thumb-cat" aria-hidden="true"><img src="' + escAttr(hero) + '" alt="" loading="lazy" decoding="async" data-cat="' + escAttr(ck) + '"' +
      (ind ? ' data-industry="1" data-fb="' + escAttr(placeholder(it)) + '" onerror="KAMF_THUMB.fallback(this)"' : ' data-placeholder="1"') + '></div>';
  }

  window.KAMF_THUMB = { key: key, photo: photo, path: path, html: html, fallback: fallback, BASE: BASE, KEYS: KEYS, catKey: catKey, catPath: catPath, catHtml: catHtml, industryPhoto: industryPhoto, heroSrc: heroSrc, placeholder: placeholder, tempHero: tempHero, CAT_BASE: CAT_BASE, companyBucket: companyBucket, isCompany: isCompany, CO_INDUSTRY: CO_INDUSTRY };
})();

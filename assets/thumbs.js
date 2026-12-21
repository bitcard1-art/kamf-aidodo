/* KAMF · AIDODO — 매장 카드·상세 썸네일 헬퍼 (2026-12-21)
   규칙: 1) 매장 데이터에 실사진(photo_url · image_url · photos[0] · raw_sources 이미지 · 사장님 등록 사진)이
            있으면 그것을 먼저 쓴다. 로딩 실패(onerror)하면 업종 대표 이미지로 자연스럽게 바꾼다.
         2) 실사진이 없으면 assets/thumbs/ 의 업종별 컬러 대표 이미지(240×240 WebP)를 <img> 로 보여 준다.
   유료 Google Places Photos API 호출은 하지 않는다(무료 URL·로컬 에셋만). */
(function () {
  var BASE = 'assets/thumbs/';
  var KEYS = { food: 1, cafe: 1, dessert: 1, spa: 1, hotel: 1, shop: 1, clinic: 1, edu: 1, finance: 1, service: 1, corporate: 1, leisure: 1, default: 1 };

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

  /* 업종 분류 — 카드 · 상세 시트 공용. */
  function key(it) {
    var s = [
      it && it.category, it && it.basic_category, it && it.catL, it && it.catM, it && it.catS,
      it && it.industry, it && it.sub_industry, it && it.vertical
    ].filter(Boolean).join(' ');
    if (!s) return 'default';
    if (/카페|커피|다방|찻집|버블티|음료점|cafe|coffee|espresso|tea\s?house|teahouse|bubble\s?tea/i.test(s)) return 'cafe';
    if (/빵|제과|제빵|베이커리|디저트|아이스크림|도넛|케이크|패티세리|bakery|dessert|patisserie|ice\s?cream|donut/i.test(s)) return 'dessert';
    if (/호텔|숙박|숙소|리조트|모텔|게스트하우스|호스텔|아파트먼트|guesthouse|hostel|hotel|resort|lodging|apartment/i.test(s)) return 'hotel';
    if (/스파|마사지|뷰티|미용|헤어|네일|바버|살롱|이용·미용|이용|spa|massage|nail|beauty|hair|salon|barber/i.test(s)) return 'spa';
    if (/약국|병원|의원|클리닉|치과|한의원|의료|보건|스크리닝|pharmacy|clinic|hospital|dental|medical|health/i.test(s)) return 'clinic';
    if (/교육|학원|학교|서점|도서|library|school|academy|education|tutor|book/i.test(s)) return 'edu';
    if (/은행|금융|보험|증권|핀테크|환전|bank|finance|financial|insurance|securities|fintech/i.test(s)) return 'finance';
    if (/음식|식당|레스토랑|분식|고기|구이|해산물|쌀국수|국밥|찌개|치킨|피자|버거|주점|펍|푸드코트|한식|중식|일식|양식|외식|요리|스테이크|초밥|바비큐|식료품|restaurant|food|seafood|pho|noodle|bbq|grill|pizza|burger|chicken|sushi|kitchen|eatery/i.test(s)) return 'food';
    if (/마트|편의점|소매|쇼핑|매장|상점|의류|잡화|슈퍼|기념품|화장품|꽃집|shop|store|market|retail|boutique|mall|fashion|florist/i.test(s)) return 'shop';
    if (/수리|개인\s?서비스|세탁|이사|청소|용역|repar|laundry|cleaning|service/i.test(s)) return 'service';
    if (/관광|여가|예술|스포츠|공원|해변|여행|체육|헬스|tourist|leisure|travel|attraction|sport|gym|art|museum/i.test(s)) return 'leisure';
    if (/시설|임대|부동산|과학|기술|기업|공공|회사|사업\s?서비스|office|corporate|company|public|real\s?estate|tech|agency/i.test(s)) return 'corporate';
    return 'default';
  }

  function path(k) { return BASE + (KEYS[k] ? k : 'default') + '.webp'; }

  function escAttr(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* img 로드 실패 → 업종 대표 이미지로 한 번만 바꾼다. */
  function fallback(img) {
    if (!img) return;
    img.onerror = null;
    var fb = img.getAttribute('data-fb') || (BASE + 'default.webp');
    img.src = fb;
    img.setAttribute('data-fallback', '1');
    img.alt = '';
    var box = img.parentNode;
    if (box && box.classList) { box.classList.remove('thumb-photo'); box.classList.add('thumb-cat'); }
  }

  /* 카드/상세 썸네일 HTML. wrapClass 예: 'ik-thumb ik-thumb-sm' · 'ik-thumb ik-thumb-lg' · 'df-dt-thumb' */
  function html(it, wrapClass) {
    var cls = wrapClass || 'ik-thumb ik-thumb-sm';
    var k = key(it);
    var fb = path(k);
    var p = photo(it);
    var name = (it && it.name) || '';
    if (p) {
      return '<div class="' + cls + ' thumb-photo"><img src="' + escAttr(p) + '" alt="' + escAttr(name) + '" loading="lazy" decoding="async" data-fb="' + fb + '" onerror="KAMF_THUMB.fallback(this)"></div>';
    }
    return '<div class="' + cls + ' thumb-cat" aria-hidden="true"><img src="' + fb + '" alt="" loading="lazy" decoding="async" data-cat="' + k + '"></div>';
  }

  window.KAMF_THUMB = { key: key, photo: photo, path: path, html: html, fallback: fallback, BASE: BASE };
})();

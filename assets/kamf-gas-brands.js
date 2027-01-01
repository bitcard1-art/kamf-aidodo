/* KAMF · 주유소 브랜드별 대표 이미지 5종 — 매핑 스크립트 (sw v295 · 2027-01-01)
   ─────────────────────────────────────────────────────────────────────────────
   · 이미지: assets/gas-brand/gas-{sk,gs,soil,hd,altteul}.webp (960×600 · 30~80KB)
   · 성격  : AI 생성 「임시 대표 이미지」 — 실제 매장 사진 아님 · 실제 브랜드 공식 로고 아님(글자·로고 0건).
             브랜드 이름표(상호)로만 고르는 색조 톤 이미지이며, 사장님이 실제 사진을 올리면 그쪽이 우선한다.
             (기존 thumbs.js 의 camera 우선순위 그대로: photo(it) 이 있으면 이 레이어는 쓰이지 않는다.)
   · 쓰임  : assets/thumbs.js industryPhoto(it) 맨 앞 1줄 훅에서 호출한다.
               if (it && window.KAMF_GAS_BRANDS) { var gb = window.KAMF_GAS_BRANDS.match(it); if (gb) return gb; }
             → 상호가 주유소 브랜드면 v294 세부 업종 사진(gas-station.webp)보다 이 브랜드 톤 이미지를 먼저 쓴다.
             → 브랜드가 없거나 애매하면 '' 를 돌려주므로 v294 세부 업종 사진 → cat-thumbs 버킷 폴백이 그대로 동작한다.
   · 경로  : 반환값은 '/assets/...' 절대경로다. (v294 KAMF_INDUSTRY_PHOTOS.byId 는 'assets/...' 상대경로라
             /p/ 페이지에서 /p/assets/... 로 풀려 404 가 난다 — 실측. 이 파일은 그 함정을 피해 절대경로를 쓴다.)
   · 매칭  : ① 상호(name·nameEn·nameKo)에 공사·현장 표기('/일용/'·'샤힌'·'SHAHEEN'·'공사')가 있으면 매칭 안 함
               ② 강한 토큰(strong) — 브랜드 고유 표기(SK에너지·GS칼텍스·S-OIL·현대오일뱅크·NH-OIL·알뜰주유소…)은 바로 매칭
               ③ 약한 토큰(weak) — 에스케이·지에스·에너지플러스·에쓰오일·오일뱅크·HD현대·알뜰·농협주유소… 는
                  주유소 문맥(업종 catS/catM/catL·category·sub_industry·industry 또는 상호에 주유소·충전소…)일 때만 매칭
               ④ 규칙 순서: sk → gs → soil → hd → altteul (먼저 맞는 하나)
   · 정규식은 mapping.json 의 brands[].match 와 같은 원문이다(한쪽을 고치면 다른 쪽도 같이 고칠 것).
*/
window.KAMF_GAS_BRANDS = {
  "version": "2027-01-01.1",
  "ids": ["sk", "gs", "soil", "hd", "altteul"],
  "byId": {
    "sk": "/assets/gas-brand/gas-sk.webp",
    "gs": "/assets/gas-brand/gas-gs.webp",
    "soil": "/assets/gas-brand/gas-soil.webp",
    "hd": "/assets/gas-brand/gas-hd.webp",
    "altteul": "/assets/gas-brand/gas-altteul.webp"
  },
  "contextRe": "(?:주유소|주유\\s?점|셀프\\s?주유|주유\\s?충전|LPG\\s?충전|가스\\s?충전|충전소|석유\\s?판매|석유\\s?및|석유대체연료|연료\\s?소매|주유소\\s?운영|gas\\s?station|petrol|fuel\\s?station|oil\\s?station)",
  "excludeRe": "(?:\\/일용\\/|샤힌|SHAHEEN|공사|건설\\s?현장)",
  "rules": [
    {
      "id": "sk",
      "ko": "SK에너지",
      "strong": "(?:SK\\s?에너지|SK\\s?엔크린|SK\\s?Energy|SK\\s?Enclean|에스케이\\s?에너지)",
      "weak": "(?:에스케이|SK\\s?주유소|SK[가-힣]{1,6}주유소|SK\\s?[Gg]as\\s?[Ss]tation)"
    },
    {
      "id": "gs",
      "ko": "GS칼텍스",
      "strong": "(?:GS\\s?칼텍스|지에스\\s?칼텍스|GS\\s?Caltex|Caltex)",
      "weak": "(?:지에스|에너지플러스|GS\\s?주유소|GS[가-힣]{1,6}주유소|GS\\s?[Gg]as\\s?[Ss]tation)"
    },
    {
      "id": "soil",
      "ko": "S-OIL",
      "strong": "(?:(?:^|[^A-Za-z])S[\\s-]?OIL(?![A-Za-z]))",
      "weak": "(?:(?:^|[^가-힣])에스\\s?오일|에쓰\\s?-?\\s?오일)"
    },
    {
      "id": "hd",
      "ko": "HD현대오일뱅크",
      "strong": "(?:현대오일\\s?뱅크|HD\\s?현대\\s?오일\\s?뱅크|HD\\s?Oil\\s?Bank|Oil\\s?Bank)",
      "weak": "(?:오일\\s?뱅크|HD\\s?현대|HDO)"
    },
    {
      "id": "altteul",
      "ko": "알뜰주유소",
      "strong": "(?:알뜰\\s?주유소|알뜰\\s?충전소|알뜰\\s?에너지|NH\\s?-?\\s?OIL)",
      "weak": "(?:알뜰|Altteul|Alteul|농협\\s?주유소|축협\\s?주유소|수협\\s?주유소|NH\\s?주유소)"
    }
  ],
  "flags": "i"
};

(function () {
  var D = window.KAMF_GAS_BRANDS;
  if (!D) return;
  var fl = D.flags || 'i';
  D._ctx = new RegExp(D.contextRe, fl);
  D._exc = new RegExp(D.excludeRe, fl);
  D._rules = D.rules.map(function (r) {
    return { id: r.id, s: new RegExp(r.strong, fl), w: new RegExp(r.weak, fl) };
  });
  function nameOf(it) { return [it && it.name, it && it.nameEn, it && it.nameKo].filter(Boolean).join(' '); }
  function ctxOf(it) {
    return [it && it.name, it && it.nameEn, it && it.nameKo, it && it.catS, it && it.catM, it && it.catL,
      it && it.category, it && it.basic_category, it && it.sub_industry, it && it.industry, it && it.kind]
      .filter(Boolean).join(' ');
  }
  /* 상호로만 브랜드 판정 → 절대경로 URL (없거나 애매하면 ''). */
  D.matchBrand = function (it) {
    if (!it) return '';
    var n = nameOf(it);
    if (!n || D._exc.test(n)) return '';
    var gas = D._ctx.test(ctxOf(it));
    for (var i = 0; i < D._rules.length; i++) {
      var r = D._rules[i];
      if (r.s.test(n)) return r.id;
      if (gas && r.w.test(n)) return r.id;
    }
    return '';
  };
  /* 통합 매칭 — 브랜드 id 가 잡히면 그 이미지 URL, 아니면 ''. */
  D.match = function (it) {
    var id = D.matchBrand(it);
    return id ? (D.byId[id] || '') : '';
  };
})();

/* KAMF · AIDODO — 첫 화면 3섹션 캐러셀 24곳 실제 사진 매핑 (2026-12-22 의장 지시)
   사진: assets/real-photos/{slug}.jpg (600×400, JPEG 80, 장당 30~70KB) · 출처: assets/real-photos/credits.json
   비용 $0 · 유료 Google Places Photos 호출 없음 — 위키미디어 공용(CC/PD)·매장 공식 홈페이지 공개 대표 이미지만 사용.
   키: Google place_id (ChIJ…) — 랜드마크는 id 가 place_id, 핫플·숙박은 google_place_id 가 같은 값. */
(function () {
  var MAP = {
    "ChIJxcswvkZncDERQl0fDKfK6EY": "assets/real-photos/louisiane-brewhouse.jpg",  /* hot · Louisiane Brewhouse · official */
    "ChIJ-aq6LbdncDERaqiLFZBjbBw": "assets/real-photos/oc-ngon.jpg",  /* hot · Oc Ngon · fallback */
    "ChIJS2Cia31ncDERJ7Xak7sCnNA": "assets/real-photos/nom-nom.jpg",  /* hot · Nom nom · official */
    "ChIJxSTwX31ncDERoP6zsWeTd0M": "assets/real-photos/quan-com-mk.jpg",  /* hot · Quán Cơm M&K · official */
    "ChIJvQl-ImNncDERhCeoeJVKIuY": "assets/real-photos/galangal.jpg",  /* hot · Galangal · official */
    "ChIJc_VjyWRncDERI0NlC_rsS_w": "assets/real-photos/bogosov-cactus.jpg",  /* hot · Bogosov Cactus Mexican food · fallback */
    "ChIJaSyyimRncDERLwthetmp37Y": "assets/real-photos/yens-restaurant.jpg",  /* hot · Nha Hang Yen's Restaurant · official-archive */
    "ChIJ45eh1PtncDER9ELeVW9qf5Q": "assets/real-photos/grill-garden-2.jpg",  /* hot · Grill Garden 2 (BBQ Buffet) · fallback */
    "ChIJUfK4YYxncDERfB2v8ZdvXxE": "assets/real-photos/po-nagar-towers.jpg",  /* lmk · 탑 뽀 나가 · wikimedia */
    "ChIJjz9TQYZncDERdYcVnKtZn-c": "assets/real-photos/dam-market.jpg",  /* lmk · 담시장 · wikimedia */
    "ChIJ6VnfP3ldcDERHoQBNdIRQhs": "assets/real-photos/long-son-pagoda.jpg",  /* lmk · 롱선사 · wikimedia */
    "ChIJEwTU1HtncDERBl13UGJnQ3Y": "assets/real-photos/tram-huong-tower.jpg",  /* lmk · 트램흐엉 타워 · wikimedia */
    "ChIJn6DURYJncDERMx8H-KRgn-I": "assets/real-photos/nha-trang-center.jpg",  /* lmk · 나트랑 센터 · wikimedia */
    "ChIJix8YGGVncDERjFbduc6Ffrg": "assets/real-photos/sailing-club.jpg",  /* lmk · 세일링 클럽 · official-archive */
    "ChIJ2TBhifdncDER-bv_z5RkrGo": "assets/real-photos/nha-trang-night-market.jpg",  /* lmk · 나트랑 야시장 · wikimedia */
    "ChIJR0Cr4n9dcDERhrCYXyjifKQ": "assets/real-photos/nha-trang-cathedral.jpg",  /* lmk · 나트랑 대성당 · wikimedia */
    "ChIJ_12M_XhncDERZYGVZbFDw9M": "assets/real-photos/havana-nha-trang.jpg",  /* stay · Havana Nha Trang Hotel · wikimedia */
    "ChIJz9GDk3hncDER70e9Z85BVdc": "assets/real-photos/intercontinental-nha-trang.jpg",  /* stay · InterContinental Nha Trang · wikimedia */
    "ChIJFaisupWrNTERG5UmoYkX7E0": "assets/real-photos/sheraton-nha-trang.jpg",  /* stay · Sheraton Nha Trang Hotel & Spa · wikimedia */
    "ChIJ02QwRidncDERUf0BOpjitvs": "assets/real-photos/panama-hotel.jpg",  /* stay · PANAMA HOTEL · official */
    "ChIJdTK9GGVncDERGlSMZM5Qgg8": "assets/real-photos/starcity-bayfront.jpg",  /* stay · Ks Star City 城市星星 · official */
    "ChIJDbDbhINncDERb9NeTWDJ0ww": "assets/real-photos/sunrise-nha-trang.jpg",  /* stay · Sunrise Nha Trang Beach Hotel & Spa · official-archive */
    "ChIJA26eaoJncDERfN44FEnja7k": "assets/real-photos/diamond-bay-hotel.jpg",  /* stay · Diamond Bay Hotel · official */
    "ChIJX3nHOnlncDERb5nPeol-8Us": "assets/real-photos/vien-dong-hotel.jpg",  /* stay · Viễn Đông Hotel · official */
  };
  function realPhoto(it) {
    if (!it) return '';
    var keys = [it.google_place_id, it.place_id, it.gp, it.google_place, it.id];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k && MAP[k]) return MAP[k];
    }
    return '';
  }
  window.KAMF_REAL_PHOTOS = MAP;
  window.KAMF_REAL_PHOTO = realPhoto;
})();

/* KAMF 업종별 세부 대표사진 (sw v297 · 2027-01-02.1)
   - 출처: downloads/kamf-industry-photos-ready (AI 생성 대표 이미지 · 실제 매장 사진 아님)
   - v294: 136종 중 글자 노출 qa_flags 2종(간판·메뉴판 문구) 제외 → 134종
   - v297(P0): downloads/kamf-p0-14photos-ready 의 14종(가구점·서점·안경점·휴대폰 매장·휴대폰 수리·PC방·당구장·볼링장·영화관·장례식장·유치원·어린이집·인쇄소·요양원)을 byId 에 편입 → 148종
   - 기존 cat-thumbs(33버킷)·thumbs(53키) 를 유지한 '세부 업종 레이어'. 실제 사장 사진(photo/it.photo_url 등)이 있으면 그쪽이 우선.
   - 매칭: ① 업종 문자열(category·basic_category·sub_industry·catS·catM·catL·industry)에서 byCat5 라벨(가장 오른쪽·긴 라벨)
           → ② 상호 키워드(keywords) → ③ 기업(kr_companies) byCoIndustry → 없으면 기존 thumbs/cat-thumbs 폴백.
   - 방어: '호프/호프집/생맥주/맥주/치킨호프' → hof-pub · '화장품(소매)' → 없음(기존 cosmetics 버킷) · '기술 서비스' → 없음(기존 service 버킷).
*/
window.KAMF_INDUSTRY_PHOTOS = {
 "version": "2027-01-02.1",
 "base": "assets/industry-photos/",
 /* 2027-01-02 (sw v297) — P0 미매칭 14종 대표사진을 byId 에 편입했다(downloads/kamf-p0-14photos-ready).
    v296 의 GUARDS(상호·업종 라벨 가드)가 그대로 이 14개 id 를 반환하므로 guardHit · matchName 이 자동으로
    /assets/industry-photos/<id>.webp 를 쓴다. 더 이상 pending 이 아니다(자세 검수 접수인만 남김). */
 "guardsOnly": {
  "boxing": "복싱장 (P1 · v297 14종 밖 — 전용 사진 생길 때까지 플레이스홀더)"
 },
 "byId": {
  "galbitang": "assets/industry-photos/galbitang.webp",
  "galchi-jorim": "assets/industry-photos/galchi-jorim.webp",
  "gamjatang": "assets/industry-photos/gamjatang.webp",
  "godeungeo-gui": "assets/industry-photos/godeungeo-gui.webp",
  "gopchang": "assets/industry-photos/gopchang.webp",
  "gukbap": "assets/industry-photos/gukbap.webp",
  "gimbap": "assets/industry-photos/gimbap.webp",
  "kimchi-jjigae": "assets/industry-photos/kimchi-jjigae.webp",
  "naengmyeon": "assets/industry-photos/naengmyeon.webp",
  "dakgalbi": "assets/industry-photos/dakgalbi.webp",
  "donkatsu": "assets/industry-photos/donkatsu.webp",
  "dongtae-tang": "assets/industry-photos/dongtae-tang.webp",
  "doenjang-jjigae": "assets/industry-photos/doenjang-jjigae.webp",
  "tteokbokki-bunsik": "assets/industry-photos/tteokbokki-bunsik.webp",
  "ramen": "assets/industry-photos/ramen.webp",
  "malatang": "assets/industry-photos/malatang.webp",
  "myeongtae-jorim": "assets/industry-photos/myeongtae-jorim.webp",
  "banchan-shop": "assets/industry-photos/banchan-shop.webp",
  "baekban-jeongsik": "assets/industry-photos/baekban-jeongsik.webp",
  "bossam": "assets/industry-photos/bossam.webp",
  "budae-jjigae": "assets/industry-photos/budae-jjigae.webp",
  "buffet": "assets/industry-photos/buffet.webp",
  "brunch-cafe": "assets/industry-photos/brunch-cafe.webp",
  "bibimbap": "assets/industry-photos/bibimbap.webp",
  "samgyeopsal-gui": "assets/industry-photos/samgyeopsal-gui.webp",
  "shabu-shabu": "assets/industry-photos/shabu-shabu.webp",
  "seolleongtang-gomtang": "assets/industry-photos/seolleongtang-gomtang.webp",
  "sundae-guk": "assets/industry-photos/sundae-guk.webp",
  "sundubu-jjigae": "assets/industry-photos/sundubu-jjigae.webp",
  "steak": "assets/industry-photos/steak.webp",
  "pho": "assets/industry-photos/pho.webp",
  "ssambap": "assets/industry-photos/ssambap.webp",
  "agu-jjim": "assets/industry-photos/agu-jjim.webp",
  "ori-jumulleok": "assets/industry-photos/ori-jumulleok.webp",
  "izakaya": "assets/industry-photos/izakaya.webp",
  "indian-curry": "assets/industry-photos/indian-curry.webp",
  "jajangmyeon": "assets/industry-photos/jajangmyeon.webp",
  "jangeo-gui": "assets/industry-photos/jangeo-gui.webp",
  "jokbal": "assets/industry-photos/jokbal.webp",
  "cheonggukjang": "assets/industry-photos/cheonggukjang.webp",
  "sushi": "assets/industry-photos/sushi.webp",
  "chueotang": "assets/industry-photos/chueotang.webp",
  "chicken": "assets/industry-photos/chicken.webp",
  "kalguksu": "assets/industry-photos/kalguksu.webp",
  "kodari-jjim": "assets/industry-photos/kodari-jjim.webp",
  "thai-food": "assets/industry-photos/thai-food.webp",
  "pasta-western": "assets/industry-photos/pasta-western.webp",
  "pizza": "assets/industry-photos/pizza.webp",
  "haemul-jjim": "assets/industry-photos/haemul-jjim.webp",
  "haejangguk": "assets/industry-photos/haejangguk.webp",
  "hamburger": "assets/industry-photos/hamburger.webp",
  "hof-pub": "assets/industry-photos/hof-pub.webp",
  "hoetjip": "assets/industry-photos/hoetjip.webp",
  "family-medicine": "assets/industry-photos/family-medicine.webp",
  "health-checkup": "assets/industry-photos/health-checkup.webp",
  "internal-medicine": "assets/industry-photos/internal-medicine.webp",
  "animal-hospital": "assets/industry-photos/animal-hospital.webp",
  "urology": "assets/industry-photos/urology.webp",
  "obgyn": "assets/industry-photos/obgyn.webp",
  "plastic-surgery": "assets/industry-photos/plastic-surgery.webp",
  "pediatrics": "assets/industry-photos/pediatrics.webp",
  "ophthalmology": "assets/industry-photos/ophthalmology.webp",
  "pharmacy": "assets/industry-photos/pharmacy.webp",
  "ent": "assets/industry-photos/ent.webp",
  "rehab-medicine": "assets/industry-photos/rehab-medicine.webp",
  "psychiatry": "assets/industry-photos/psychiatry.webp",
  "orthopedics": "assets/industry-photos/orthopedics.webp",
  "dentistry": "assets/industry-photos/dentistry.webp",
  "pain-medicine": "assets/industry-photos/pain-medicine.webp",
  "dermatology": "assets/industry-photos/dermatology.webp",
  "korean-medicine-clinic": "assets/industry-photos/korean-medicine-clinic.webp",
  "yoga": "assets/industry-photos/yoga.webp",
  "pilates": "assets/industry-photos/pilates.webp",
  "screen-golf": "assets/industry-photos/screen-golf.webp",
  "ping-pong": "assets/industry-photos/ping-pong.webp",
  "karaoke": "assets/industry-photos/karaoke.webp",
  "laundry": "assets/industry-photos/laundry.webp",
  "skincare": "assets/industry-photos/skincare.webp",
  "hair-salon": "assets/industry-photos/hair-salon.webp",
  "massage": "assets/industry-photos/massage.webp",
  "barbershop": "assets/industry-photos/barbershop.webp",
  "nail-shop": "assets/industry-photos/nail-shop.webp",
  "eyelash": "assets/industry-photos/eyelash.webp",
  "gym": "assets/industry-photos/gym.webp",
  "pt-studio": "assets/industry-photos/pt-studio.webp",
  "swimming-pool": "assets/industry-photos/swimming-pool.webp",
  "sauna-jjimjilbang": "assets/industry-photos/sauna-jjimjilbang.webp",
  "pet-grooming": "assets/industry-photos/pet-grooming.webp",
  "pet-shop": "assets/industry-photos/pet-shop.webp",
  "convenience-store": "assets/industry-photos/convenience-store.webp",
  "supermarket": "assets/industry-photos/supermarket.webp",
  "butcher": "assets/industry-photos/butcher.webp",
  "fish-market": "assets/industry-photos/fish-market.webp",
  "fruit-shop": "assets/industry-photos/fruit-shop.webp",
  "tteok-shop": "assets/industry-photos/tteok-shop.webp",
  "bakery": "assets/industry-photos/bakery.webp",
  "cafe": "assets/industry-photos/cafe.webp",
  "flower-shop": "assets/industry-photos/flower-shop.webp",
  "english-academy": "assets/industry-photos/english-academy.webp",
  "math-academy": "assets/industry-photos/math-academy.webp",
  "piano-academy": "assets/industry-photos/piano-academy.webp",
  "art-academy": "assets/industry-photos/art-academy.webp",
  "taekwondo": "assets/industry-photos/taekwondo.webp",
  "driving-academy": "assets/industry-photos/driving-academy.webp",
  "realestate": "assets/industry-photos/realestate.webp",
  "legal-office": "assets/industry-photos/legal-office.webp",
  "tax-accounting": "assets/industry-photos/tax-accounting.webp",
  "car-center": "assets/industry-photos/car-center.webp",
  "tire-shop": "assets/industry-photos/tire-shop.webp",
  "car-wash": "assets/industry-photos/car-wash.webp",
  "gas-station": "assets/industry-photos/gas-station.webp",
  "hotel": "assets/industry-photos/hotel.webp",
  "motel": "assets/industry-photos/motel.webp",
  "pension": "assets/industry-photos/pension.webp",
  "guesthouse": "assets/industry-photos/guesthouse.webp",
  "camping-site": "assets/industry-photos/camping-site.webp",
  "interior-residential": "assets/industry-photos/interior-residential.webp",
  "interior-commercial": "assets/industry-photos/interior-commercial.webp",
  "interior-bathroom": "assets/industry-photos/interior-bathroom.webp",
  "interior-kitchen": "assets/industry-photos/interior-kitchen.webp",
  "wallpaper-floor": "assets/industry-photos/wallpaper-floor.webp",
  "electric-lighting": "assets/industry-photos/electric-lighting.webp",
  "plumbing-leak": "assets/industry-photos/plumbing-leak.webp",
  "carpentry-furniture": "assets/industry-photos/carpentry-furniture.webp",
  "manufacturing": "assets/industry-photos/manufacturing.webp",
  "it-software": "assets/industry-photos/it-software.webp",
  "logistics-warehouse": "assets/industry-photos/logistics-warehouse.webp",
  "trade-export": "assets/industry-photos/trade-export.webp",
  "construction-corp": "assets/industry-photos/construction-corp.webp",
  "education-corp": "assets/industry-photos/education-corp.webp",
  "legal-tax": "assets/industry-photos/legal-tax.webp",
  "marketing-media": "assets/industry-photos/marketing-media.webp",
  "bio-healthcare": "assets/industry-photos/bio-healthcare.webp",
  "retail": "assets/industry-photos/retail.webp",
  "furniture-store": "assets/industry-photos/furniture-store.webp",
  "bookstore": "assets/industry-photos/bookstore.webp",
  "optical-shop": "assets/industry-photos/optical-shop.webp",
  "mobile-store": "assets/industry-photos/mobile-store.webp",
  "phone-repair": "assets/industry-photos/phone-repair.webp",
  "pc-bang": "assets/industry-photos/pc-bang.webp",
  "billiards": "assets/industry-photos/billiards.webp",
  "bowling": "assets/industry-photos/bowling.webp",
  "cinema": "assets/industry-photos/cinema.webp",
  "funeral-hall": "assets/industry-photos/funeral-hall.webp",
  "kindergarten": "assets/industry-photos/kindergarten.webp",
  "daycare": "assets/industry-photos/daycare.webp",
  "print-shop": "assets/industry-photos/print-shop.webp",
  "nursing-home": "assets/industry-photos/nursing-home.webp"
 },
 "byName": {
  "갈비탕": "assets/industry-photos/galbitang.webp",
  "갈치조림": "assets/industry-photos/galchi-jorim.webp",
  "감자탕": "assets/industry-photos/gamjatang.webp",
  "고등어구이": "assets/industry-photos/godeungeo-gui.webp",
  "곱창": "assets/industry-photos/gopchang.webp",
  "국밥": "assets/industry-photos/gukbap.webp",
  "김밥": "assets/industry-photos/gimbap.webp",
  "김치찌개": "assets/industry-photos/kimchi-jjigae.webp",
  "냉면": "assets/industry-photos/naengmyeon.webp",
  "닭갈비": "assets/industry-photos/dakgalbi.webp",
  "돈가스": "assets/industry-photos/donkatsu.webp",
  "동태탕": "assets/industry-photos/dongtae-tang.webp",
  "된장찌개": "assets/industry-photos/doenjang-jjigae.webp",
  "떡볶이분식": "assets/industry-photos/tteokbokki-bunsik.webp",
  "라멘": "assets/industry-photos/ramen.webp",
  "마라탕": "assets/industry-photos/malatang.webp",
  "명태조림": "assets/industry-photos/myeongtae-jorim.webp",
  "반찬가게": "assets/industry-photos/banchan-shop.webp",
  "백반정식": "assets/industry-photos/baekban-jeongsik.webp",
  "보쌈": "assets/industry-photos/bossam.webp",
  "부대찌개": "assets/industry-photos/budae-jjigae.webp",
  "뷔페": "assets/industry-photos/buffet.webp",
  "브런치카페": "assets/industry-photos/brunch-cafe.webp",
  "비빔밥": "assets/industry-photos/bibimbap.webp",
  "삼겹살구이": "assets/industry-photos/samgyeopsal-gui.webp",
  "샤브샤브": "assets/industry-photos/shabu-shabu.webp",
  "설렁탕곰탕": "assets/industry-photos/seolleongtang-gomtang.webp",
  "순대국": "assets/industry-photos/sundae-guk.webp",
  "순두부찌개": "assets/industry-photos/sundubu-jjigae.webp",
  "스테이크": "assets/industry-photos/steak.webp",
  "쌀국수": "assets/industry-photos/pho.webp",
  "쌈밥": "assets/industry-photos/ssambap.webp",
  "아구찜": "assets/industry-photos/agu-jjim.webp",
  "오리주물럭": "assets/industry-photos/ori-jumulleok.webp",
  "이자카야": "assets/industry-photos/izakaya.webp",
  "인도커리": "assets/industry-photos/indian-curry.webp",
  "자장면": "assets/industry-photos/jajangmyeon.webp",
  "장어구이": "assets/industry-photos/jangeo-gui.webp",
  "족발": "assets/industry-photos/jokbal.webp",
  "청국장": "assets/industry-photos/cheonggukjang.webp",
  "초밥": "assets/industry-photos/sushi.webp",
  "추어탕": "assets/industry-photos/chueotang.webp",
  "치킨": "assets/industry-photos/chicken.webp",
  "칼국수": "assets/industry-photos/kalguksu.webp",
  "코다리찜": "assets/industry-photos/kodari-jjim.webp",
  "태국음식": "assets/industry-photos/thai-food.webp",
  "파스타양식": "assets/industry-photos/pasta-western.webp",
  "피자": "assets/industry-photos/pizza.webp",
  "해물찜": "assets/industry-photos/haemul-jjim.webp",
  "해장국": "assets/industry-photos/haejangguk.webp",
  "햄버거": "assets/industry-photos/hamburger.webp",
  "호프": "assets/industry-photos/hof-pub.webp",
  "횟집": "assets/industry-photos/hoetjip.webp",
  "가정의학과": "assets/industry-photos/family-medicine.webp",
  "건강검진센터": "assets/industry-photos/health-checkup.webp",
  "내과": "assets/industry-photos/internal-medicine.webp",
  "동물병원": "assets/industry-photos/animal-hospital.webp",
  "비뇨의학과": "assets/industry-photos/urology.webp",
  "산부인과": "assets/industry-photos/obgyn.webp",
  "성형외과": "assets/industry-photos/plastic-surgery.webp",
  "소아청소년과": "assets/industry-photos/pediatrics.webp",
  "안과": "assets/industry-photos/ophthalmology.webp",
  "약국": "assets/industry-photos/pharmacy.webp",
  "이비인후과": "assets/industry-photos/ent.webp",
  "재활의학과": "assets/industry-photos/rehab-medicine.webp",
  "정신건강의학과": "assets/industry-photos/psychiatry.webp",
  "정형외과": "assets/industry-photos/orthopedics.webp",
  "치과": "assets/industry-photos/dentistry.webp",
  "통증의학과": "assets/industry-photos/pain-medicine.webp",
  "피부과": "assets/industry-photos/dermatology.webp",
  "한의원": "assets/industry-photos/korean-medicine-clinic.webp",
  "요가": "assets/industry-photos/yoga.webp",
  "필라테스": "assets/industry-photos/pilates.webp",
  "스크린골프": "assets/industry-photos/screen-golf.webp",
  "탁구장": "assets/industry-photos/ping-pong.webp",
  "노래방": "assets/industry-photos/karaoke.webp",
  "세탁소": "assets/industry-photos/laundry.webp",
  "피부관리": "assets/industry-photos/skincare.webp",
  "미용실": "assets/industry-photos/hair-salon.webp",
  "마사지": "assets/industry-photos/massage.webp",
  "이발소": "assets/industry-photos/barbershop.webp",
  "네일샵": "assets/industry-photos/nail-shop.webp",
  "속눈썹": "assets/industry-photos/eyelash.webp",
  "헬스장": "assets/industry-photos/gym.webp",
  "PT스튜디오": "assets/industry-photos/pt-studio.webp",
  "수영장": "assets/industry-photos/swimming-pool.webp",
  "사우나찜질방": "assets/industry-photos/sauna-jjimjilbang.webp",
  "동물미용": "assets/industry-photos/pet-grooming.webp",
  "펫샵": "assets/industry-photos/pet-shop.webp",
  "편의점": "assets/industry-photos/convenience-store.webp",
  "슈퍼마켓": "assets/industry-photos/supermarket.webp",
  "정육점": "assets/industry-photos/butcher.webp",
  "수산시장": "assets/industry-photos/fish-market.webp",
  "과일가게": "assets/industry-photos/fruit-shop.webp",
  "떡집": "assets/industry-photos/tteok-shop.webp",
  "베이커리": "assets/industry-photos/bakery.webp",
  "카페": "assets/industry-photos/cafe.webp",
  "꽃집": "assets/industry-photos/flower-shop.webp",
  "영어학원": "assets/industry-photos/english-academy.webp",
  "수학학원": "assets/industry-photos/math-academy.webp",
  "피아노학원": "assets/industry-photos/piano-academy.webp",
  "미술학원": "assets/industry-photos/art-academy.webp",
  "태권도장": "assets/industry-photos/taekwondo.webp",
  "운전학원": "assets/industry-photos/driving-academy.webp",
  "부동산": "assets/industry-photos/realestate.webp",
  "법무사무소": "assets/industry-photos/legal-office.webp",
  "세무회계사무소": "assets/industry-photos/tax-accounting.webp",
  "카센터": "assets/industry-photos/car-center.webp",
  "타이어샵": "assets/industry-photos/tire-shop.webp",
  "세차장": "assets/industry-photos/car-wash.webp",
  "주유소": "assets/industry-photos/gas-station.webp",
  "호텔": "assets/industry-photos/hotel.webp",
  "모텔": "assets/industry-photos/motel.webp",
  "펜션": "assets/industry-photos/pension.webp",
  "게스트하우스": "assets/industry-photos/guesthouse.webp",
  "캠핑장": "assets/industry-photos/camping-site.webp",
  "주거 인테리어": "assets/industry-photos/interior-residential.webp",
  "상가 인테리어": "assets/industry-photos/interior-commercial.webp",
  "욕실 공사": "assets/industry-photos/interior-bathroom.webp",
  "주방 공사": "assets/industry-photos/interior-kitchen.webp",
  "도배·바닥": "assets/industry-photos/wallpaper-floor.webp",
  "전기·조명": "assets/industry-photos/electric-lighting.webp",
  "설비·누수": "assets/industry-photos/plumbing-leak.webp",
  "목공·가구": "assets/industry-photos/carpentry-furniture.webp",
  "제조": "assets/industry-photos/manufacturing.webp",
  "IT·소프트웨어": "assets/industry-photos/it-software.webp",
  "물류·창고": "assets/industry-photos/logistics-warehouse.webp",
  "무역·수출": "assets/industry-photos/trade-export.webp",
  "건설(기업)": "assets/industry-photos/construction-corp.webp",
  "교육(기업)": "assets/industry-photos/education-corp.webp",
  "법률·세무(기업)": "assets/industry-photos/legal-tax.webp",
  "마케팅·미디어": "assets/industry-photos/marketing-media.webp",
  "바이오·헬스케어": "assets/industry-photos/bio-healthcare.webp",
  "소매점(일반)": "assets/industry-photos/retail.webp"
 },
 "byCat5": {
  "국/탕/찌개류": [
   "assets/industry-photos/galbitang.webp",
   "assets/industry-photos/gamjatang.webp",
   "assets/industry-photos/gukbap.webp",
   "assets/industry-photos/kimchi-jjigae.webp",
   "assets/industry-photos/dongtae-tang.webp",
   "assets/industry-photos/doenjang-jjigae.webp",
   "assets/industry-photos/budae-jjigae.webp",
   "assets/industry-photos/seolleongtang-gomtang.webp",
   "assets/industry-photos/sundae-guk.webp",
   "assets/industry-photos/sundubu-jjigae.webp",
   "assets/industry-photos/cheonggukjang.webp",
   "assets/industry-photos/chueotang.webp",
   "assets/industry-photos/haejangguk.webp"
  ],
  "한식": [
   "assets/industry-photos/bibimbap.webp",
   "assets/industry-photos/ssambap.webp",
   "assets/industry-photos/galbitang.webp",
   "assets/industry-photos/galchi-jorim.webp",
   "assets/industry-photos/gamjatang.webp",
   "assets/industry-photos/godeungeo-gui.webp",
   "assets/industry-photos/gopchang.webp",
   "assets/industry-photos/gukbap.webp",
   "assets/industry-photos/gimbap.webp",
   "assets/industry-photos/kimchi-jjigae.webp",
   "assets/industry-photos/naengmyeon.webp",
   "assets/industry-photos/dakgalbi.webp",
   "assets/industry-photos/dongtae-tang.webp",
   "assets/industry-photos/doenjang-jjigae.webp",
   "assets/industry-photos/tteokbokki-bunsik.webp",
   "assets/industry-photos/myeongtae-jorim.webp",
   "assets/industry-photos/baekban-jeongsik.webp",
   "assets/industry-photos/bossam.webp",
   "assets/industry-photos/budae-jjigae.webp",
   "assets/industry-photos/samgyeopsal-gui.webp",
   "assets/industry-photos/seolleongtang-gomtang.webp",
   "assets/industry-photos/sundae-guk.webp",
   "assets/industry-photos/sundubu-jjigae.webp",
   "assets/industry-photos/agu-jjim.webp",
   "assets/industry-photos/ori-jumulleok.webp",
   "assets/industry-photos/jangeo-gui.webp",
   "assets/industry-photos/jokbal.webp",
   "assets/industry-photos/cheonggukjang.webp",
   "assets/industry-photos/chueotang.webp",
   "assets/industry-photos/kalguksu.webp",
   "assets/industry-photos/kodari-jjim.webp",
   "assets/industry-photos/haemul-jjim.webp",
   "assets/industry-photos/haejangguk.webp"
  ],
  "음식점": [
   "assets/industry-photos/galbitang.webp",
   "assets/industry-photos/galchi-jorim.webp",
   "assets/industry-photos/gamjatang.webp",
   "assets/industry-photos/godeungeo-gui.webp",
   "assets/industry-photos/gopchang.webp",
   "assets/industry-photos/gukbap.webp",
   "assets/industry-photos/gimbap.webp",
   "assets/industry-photos/kimchi-jjigae.webp",
   "assets/industry-photos/naengmyeon.webp",
   "assets/industry-photos/dakgalbi.webp",
   "assets/industry-photos/donkatsu.webp",
   "assets/industry-photos/dongtae-tang.webp",
   "assets/industry-photos/doenjang-jjigae.webp",
   "assets/industry-photos/ramen.webp",
   "assets/industry-photos/myeongtae-jorim.webp",
   "assets/industry-photos/baekban-jeongsik.webp",
   "assets/industry-photos/bossam.webp",
   "assets/industry-photos/budae-jjigae.webp",
   "assets/industry-photos/buffet.webp",
   "assets/industry-photos/bibimbap.webp",
   "assets/industry-photos/samgyeopsal-gui.webp",
   "assets/industry-photos/shabu-shabu.webp",
   "assets/industry-photos/seolleongtang-gomtang.webp",
   "assets/industry-photos/sundae-guk.webp",
   "assets/industry-photos/sundubu-jjigae.webp",
   "assets/industry-photos/steak.webp",
   "assets/industry-photos/ssambap.webp",
   "assets/industry-photos/agu-jjim.webp",
   "assets/industry-photos/ori-jumulleok.webp",
   "assets/industry-photos/jajangmyeon.webp",
   "assets/industry-photos/jangeo-gui.webp",
   "assets/industry-photos/jokbal.webp",
   "assets/industry-photos/cheonggukjang.webp",
   "assets/industry-photos/sushi.webp",
   "assets/industry-photos/chueotang.webp",
   "assets/industry-photos/chicken.webp",
   "assets/industry-photos/kalguksu.webp",
   "assets/industry-photos/kodari-jjim.webp",
   "assets/industry-photos/pasta-western.webp",
   "assets/industry-photos/pizza.webp",
   "assets/industry-photos/haemul-jjim.webp",
   "assets/industry-photos/haejangguk.webp",
   "assets/industry-photos/hamburger.webp",
   "assets/industry-photos/hoetjip.webp"
  ],
  "일반 음식점": [
   "assets/industry-photos/galbitang.webp",
   "assets/industry-photos/galchi-jorim.webp",
   "assets/industry-photos/gamjatang.webp",
   "assets/industry-photos/godeungeo-gui.webp",
   "assets/industry-photos/gopchang.webp",
   "assets/industry-photos/gukbap.webp",
   "assets/industry-photos/kimchi-jjigae.webp",
   "assets/industry-photos/naengmyeon.webp",
   "assets/industry-photos/dakgalbi.webp",
   "assets/industry-photos/doenjang-jjigae.webp",
   "assets/industry-photos/ramen.webp",
   "assets/industry-photos/myeongtae-jorim.webp",
   "assets/industry-photos/baekban-jeongsik.webp",
   "assets/industry-photos/budae-jjigae.webp",
   "assets/industry-photos/buffet.webp",
   "assets/industry-photos/bibimbap.webp",
   "assets/industry-photos/seolleongtang-gomtang.webp",
   "assets/industry-photos/sundae-guk.webp",
   "assets/industry-photos/sundubu-jjigae.webp",
   "assets/industry-photos/steak.webp",
   "assets/industry-photos/ssambap.webp",
   "assets/industry-photos/ori-jumulleok.webp",
   "assets/industry-photos/jajangmyeon.webp",
   "assets/industry-photos/cheonggukjang.webp",
   "assets/industry-photos/chueotang.webp",
   "assets/industry-photos/kalguksu.webp",
   "assets/industry-photos/kodari-jjim.webp",
   "assets/industry-photos/haejangguk.webp",
   "assets/industry-photos/hoetjip.webp"
  ],
  "음식": [
   "assets/industry-photos/galbitang.webp",
   "assets/industry-photos/baekban-jeongsik.webp"
  ],
  "생선 요리": [
   "assets/industry-photos/galchi-jorim.webp",
   "assets/industry-photos/godeungeo-gui.webp",
   "assets/industry-photos/myeongtae-jorim.webp",
   "assets/industry-photos/agu-jjim.webp",
   "assets/industry-photos/jangeo-gui.webp",
   "assets/industry-photos/kodari-jjim.webp",
   "assets/industry-photos/dongtae-tang.webp",
   "assets/industry-photos/haemul-jjim.webp",
   "assets/industry-photos/fish-market.webp"
  ],
  "돼지고기 구이/찜": [
   "assets/industry-photos/gopchang.webp",
   "assets/industry-photos/bossam.webp",
   "assets/industry-photos/samgyeopsal-gui.webp",
   "assets/industry-photos/jokbal.webp"
  ],
  "고기·구이": [
   "assets/industry-photos/dakgalbi.webp",
   "assets/industry-photos/ori-jumulleok.webp",
   "assets/industry-photos/gopchang.webp",
   "assets/industry-photos/bossam.webp",
   "assets/industry-photos/samgyeopsal-gui.webp",
   "assets/industry-photos/shabu-shabu.webp",
   "assets/industry-photos/jokbal.webp",
   "assets/industry-photos/butcher.webp"
  ],
  "김밥/만두/분식": [
   "assets/industry-photos/gimbap.webp",
   "assets/industry-photos/tteokbokki-bunsik.webp"
  ],
  "기타 간이": [
   "assets/industry-photos/gimbap.webp",
   "assets/industry-photos/tteokbokki-bunsik.webp",
   "assets/industry-photos/banchan-shop.webp"
  ],
  "국수": [
   "assets/industry-photos/naengmyeon.webp",
   "assets/industry-photos/kalguksu.webp",
   "assets/industry-photos/jajangmyeon.webp"
  ],
  "돈카쓰": [
   "assets/industry-photos/donkatsu.webp"
  ],
  "일식": [
   "assets/industry-photos/donkatsu.webp",
   "assets/industry-photos/ramen.webp",
   "assets/industry-photos/izakaya.webp",
   "assets/industry-photos/sushi.webp"
  ],
  "양식": [
   "assets/industry-photos/donkatsu.webp",
   "assets/industry-photos/steak.webp",
   "assets/industry-photos/pasta-western.webp",
   "assets/industry-photos/pizza.webp"
  ],
  "튀김 요리": [
   "assets/industry-photos/tteokbokki-bunsik.webp"
  ],
  "라멘": [
   "assets/industry-photos/ramen.webp"
  ],
  "훠궈": [
   "assets/industry-photos/malatang.webp"
  ],
  "중식": [
   "assets/industry-photos/malatang.webp",
   "assets/industry-photos/jajangmyeon.webp"
  ],
  "중국집": [
   "assets/industry-photos/jajangmyeon.webp",
   "assets/industry-photos/malatang.webp"
  ],
  "기타음식": [
   "assets/industry-photos/malatang.webp"
  ],
  "델리": [
   "assets/industry-photos/banchan-shop.webp",
   "assets/industry-photos/tteok-shop.webp"
  ],
  "식료품": [
   "assets/industry-photos/banchan-shop.webp",
   "assets/industry-photos/supermarket.webp",
   "assets/industry-photos/fruit-shop.webp"
  ],
  "식료품점": [
   "assets/industry-photos/banchan-shop.webp",
   "assets/industry-photos/supermarket.webp"
  ],
  "백반/한정식": [
   "assets/industry-photos/baekban-jeongsik.webp",
   "assets/industry-photos/bibimbap.webp",
   "assets/industry-photos/ssambap.webp"
  ],
  "뷔페": [
   "assets/industry-photos/buffet.webp"
  ],
  "구내식당·뷔페": [
   "assets/industry-photos/buffet.webp"
  ],
  "브런치": [
   "assets/industry-photos/brunch-cafe.webp"
  ],
  "카페": [
   "assets/industry-photos/cafe.webp",
   "assets/industry-photos/brunch-cafe.webp"
  ],
  "아침 식사": [
   "assets/industry-photos/brunch-cafe.webp"
  ],
  "비알코올": [
   "assets/industry-photos/brunch-cafe.webp",
   "assets/industry-photos/cafe.webp"
  ],
  "바비큐": [
   "assets/industry-photos/samgyeopsal-gui.webp"
  ],
  "샤브샤브": [
   "assets/industry-photos/shabu-shabu.webp"
  ],
  "스테이크": [
   "assets/industry-photos/steak.webp"
  ],
  "미국 음식": [
   "assets/industry-photos/steak.webp"
  ],
  "쌀국수": [
   "assets/industry-photos/pho.webp"
  ],
  "베트남 음식": [
   "assets/industry-photos/pho.webp"
  ],
  "베트남 요리": [
   "assets/industry-photos/pho.webp"
  ],
  "아시아 음식": [
   "assets/industry-photos/pho.webp",
   "assets/industry-photos/indian-curry.webp",
   "assets/industry-photos/thai-food.webp"
  ],
  "동남아시아": [
   "assets/industry-photos/pho.webp",
   "assets/industry-photos/thai-food.webp"
  ],
  "해산물": [
   "assets/industry-photos/haemul-jjim.webp",
   "assets/industry-photos/agu-jjim.webp",
   "assets/industry-photos/hoetjip.webp",
   "assets/industry-photos/fish-market.webp"
  ],
  "이자카야": [
   "assets/industry-photos/izakaya.webp"
  ],
  "주점": [
   "assets/industry-photos/izakaya.webp",
   "assets/industry-photos/hof-pub.webp"
  ],
  "요리 주점": [
   "assets/industry-photos/izakaya.webp",
   "assets/industry-photos/hof-pub.webp"
  ],
  "인도 음식": [
   "assets/industry-photos/indian-curry.webp"
  ],
  "인도 요리": [
   "assets/industry-photos/indian-curry.webp"
  ],
  "카레": [
   "assets/industry-photos/indian-curry.webp"
  ],
  "장어": [
   "assets/industry-photos/jangeo-gui.webp"
  ],
  "초밥": [
   "assets/industry-photos/sushi.webp"
  ],
  "일식 회/초밥": [
   "assets/industry-photos/hoetjip.webp",
   "assets/industry-photos/sushi.webp"
  ],
  "사시미": [
   "assets/industry-photos/sushi.webp",
   "assets/industry-photos/hoetjip.webp"
  ],
  "치킨": [
   "assets/industry-photos/chicken.webp"
  ],
  "프라이드치킨": [
   "assets/industry-photos/chicken.webp"
  ],
  "패스트푸드": [
   "assets/industry-photos/chicken.webp",
   "assets/industry-photos/pizza.webp",
   "assets/industry-photos/hamburger.webp"
  ],
  "태국 음식": [
   "assets/industry-photos/thai-food.webp"
  ],
  "태국 요리": [
   "assets/industry-photos/thai-food.webp"
  ],
  "이탈리아 음식": [
   "assets/industry-photos/pasta-western.webp"
  ],
  "파스타": [
   "assets/industry-photos/pasta-western.webp"
  ],
  "경양식": [
   "assets/industry-photos/pasta-western.webp"
  ],
  "피자": [
   "assets/industry-photos/pizza.webp"
  ],
  "햄버거": [
   "assets/industry-photos/hamburger.webp"
  ],
  "버거": [
   "assets/industry-photos/hamburger.webp"
  ],
  "펍": [
   "assets/industry-photos/hof-pub.webp"
  ],
  "바": [
   "assets/industry-photos/hof-pub.webp"
  ],
  "주류·음료": [
   "assets/industry-photos/hof-pub.webp"
  ],
  "일반 유흥 주점": [
   "assets/industry-photos/hof-pub.webp"
  ],
  "의원": [
   "assets/industry-photos/family-medicine.webp",
   "assets/industry-photos/health-checkup.webp",
   "assets/industry-photos/internal-medicine.webp",
   "assets/industry-photos/urology.webp",
   "assets/industry-photos/obgyn.webp",
   "assets/industry-photos/plastic-surgery.webp",
   "assets/industry-photos/pediatrics.webp",
   "assets/industry-photos/ophthalmology.webp",
   "assets/industry-photos/ent.webp",
   "assets/industry-photos/rehab-medicine.webp",
   "assets/industry-photos/psychiatry.webp",
   "assets/industry-photos/orthopedics.webp",
   "assets/industry-photos/pain-medicine.webp",
   "assets/industry-photos/dermatology.webp",
   "assets/industry-photos/dentistry.webp",
   "assets/industry-photos/korean-medicine-clinic.webp"
  ],
  "병원": [
   "assets/industry-photos/family-medicine.webp",
   "assets/industry-photos/health-checkup.webp",
   "assets/industry-photos/internal-medicine.webp",
   "assets/industry-photos/urology.webp",
   "assets/industry-photos/obgyn.webp",
   "assets/industry-photos/plastic-surgery.webp",
   "assets/industry-photos/pediatrics.webp",
   "assets/industry-photos/ophthalmology.webp",
   "assets/industry-photos/ent.webp",
   "assets/industry-photos/rehab-medicine.webp",
   "assets/industry-photos/psychiatry.webp",
   "assets/industry-photos/orthopedics.webp",
   "assets/industry-photos/pain-medicine.webp",
   "assets/industry-photos/dermatology.webp"
  ],
  "기타 의료": [
   "assets/industry-photos/family-medicine.webp",
   "assets/industry-photos/health-checkup.webp",
   "assets/industry-photos/urology.webp",
   "assets/industry-photos/pain-medicine.webp"
  ],
  "보건의료": [
   "assets/industry-photos/family-medicine.webp",
   "assets/industry-photos/health-checkup.webp",
   "assets/industry-photos/internal-medicine.webp",
   "assets/industry-photos/animal-hospital.webp",
   "assets/industry-photos/obgyn.webp",
   "assets/industry-photos/plastic-surgery.webp",
   "assets/industry-photos/pediatrics.webp",
   "assets/industry-photos/ophthalmology.webp",
   "assets/industry-photos/pharmacy.webp",
   "assets/industry-photos/ent.webp",
   "assets/industry-photos/psychiatry.webp",
   "assets/industry-photos/orthopedics.webp",
   "assets/industry-photos/dermatology.webp"
  ],
  "내과": [
   "assets/industry-photos/internal-medicine.webp"
  ],
  "동물병원": [
   "assets/industry-photos/animal-hospital.webp"
  ],
  "반려동물": [
   "assets/industry-photos/pet-shop.webp",
   "assets/industry-photos/animal-hospital.webp",
   "assets/industry-photos/pet-grooming.webp"
  ],
  "비뇨의학과": [
   "assets/industry-photos/urology.webp"
  ],
  "산부인과": [
   "assets/industry-photos/obgyn.webp"
  ],
  "성형외과": [
   "assets/industry-photos/plastic-surgery.webp"
  ],
  "소아과": [
   "assets/industry-photos/pediatrics.webp"
  ],
  "안과": [
   "assets/industry-photos/ophthalmology.webp"
  ],
  "약국": [
   "assets/industry-photos/pharmacy.webp"
  ],
  "드럭스토어": [
   "assets/industry-photos/pharmacy.webp"
  ],
  "의약·화장품 소매": [
   "assets/industry-photos/pharmacy.webp"
  ],
  "이비인후과": [
   "assets/industry-photos/ent.webp"
  ],
  "재활": [
   "assets/industry-photos/rehab-medicine.webp"
  ],
  "물리치료": [
   "assets/industry-photos/rehab-medicine.webp",
   "assets/industry-photos/pain-medicine.webp"
  ],
  "정신건강의학과": [
   "assets/industry-photos/psychiatry.webp"
  ],
  "정형외과": [
   "assets/industry-photos/orthopedics.webp"
  ],
  "치과": [
   "assets/industry-photos/dentistry.webp"
  ],
  "치과의원": [
   "assets/industry-photos/dentistry.webp"
  ],
  "피부과": [
   "assets/industry-photos/dermatology.webp"
  ],
  "한의원·중의원": [
   "assets/industry-photos/korean-medicine-clinic.webp"
  ],
  "한약·약초": [
   "assets/industry-photos/korean-medicine-clinic.webp"
  ],
  "침술": [
   "assets/industry-photos/korean-medicine-clinic.webp"
  ],
  "체력단련": [
   "assets/industry-photos/yoga.webp",
   "assets/industry-photos/pilates.webp",
   "assets/industry-photos/gym.webp",
   "assets/industry-photos/pt-studio.webp"
  ],
  "스포츠 서비스": [
   "assets/industry-photos/yoga.webp",
   "assets/industry-photos/pilates.webp",
   "assets/industry-photos/screen-golf.webp",
   "assets/industry-photos/ping-pong.webp",
   "assets/industry-photos/gym.webp",
   "assets/industry-photos/pt-studio.webp",
   "assets/industry-photos/swimming-pool.webp",
   "assets/industry-photos/taekwondo.webp"
  ],
  "스포츠·레저": [
   "assets/industry-photos/screen-golf.webp",
   "assets/industry-photos/ping-pong.webp",
   "assets/industry-photos/swimming-pool.webp",
   "assets/industry-photos/camping-site.webp",
   "assets/industry-photos/yoga.webp"
  ],
  "체육관": [
   "assets/industry-photos/ping-pong.webp",
   "assets/industry-photos/swimming-pool.webp",
   "assets/industry-photos/taekwondo.webp"
  ],
  "노래방": [
   "assets/industry-photos/karaoke.webp"
  ],
  "세탁": [
   "assets/industry-photos/laundry.webp"
  ],
  "드라이클리닝": [
   "assets/industry-photos/laundry.webp"
  ],
  "세탁·수선": [
   "assets/industry-photos/laundry.webp"
  ],
  "피부 관리실": [
   "assets/industry-photos/skincare.webp",
   "assets/industry-photos/eyelash.webp"
  ],
  "뷰티": [
   "assets/industry-photos/skincare.webp",
   "assets/industry-photos/hair-salon.webp",
   "assets/industry-photos/barbershop.webp",
   "assets/industry-photos/nail-shop.webp",
   "assets/industry-photos/eyelash.webp"
  ],
  "기타 개인서비스": [
   "assets/industry-photos/skincare.webp",
   "assets/industry-photos/eyelash.webp"
  ],
  "미용실": [
   "assets/industry-photos/hair-salon.webp",
   "assets/industry-photos/barbershop.webp"
  ],
  "뷰티·미용": [
   "assets/industry-photos/hair-salon.webp",
   "assets/industry-photos/barbershop.webp"
  ],
  "이용·미용": [
   "assets/industry-photos/hair-salon.webp",
   "assets/industry-photos/barbershop.webp"
  ],
  "마사지": [
   "assets/industry-photos/massage.webp"
  ],
  "스파": [
   "assets/industry-photos/massage.webp",
   "assets/industry-photos/sauna-jjimjilbang.webp"
  ],
  "마사지·스파": [
   "assets/industry-photos/massage.webp"
  ],
  "네일숍": [
   "assets/industry-photos/nail-shop.webp"
  ],
  "헬스장": [
   "assets/industry-photos/gym.webp",
   "assets/industry-photos/pt-studio.webp"
  ],
  "사우나": [
   "assets/industry-photos/sauna-jjimjilbang.webp"
  ],
  "목욕탕": [
   "assets/industry-photos/sauna-jjimjilbang.webp"
  ],
  "온천·사우나": [
   "assets/industry-photos/sauna-jjimjilbang.webp"
  ],
  "반려동물 미용": [
   "assets/industry-photos/pet-grooming.webp"
  ],
  "반려동물용품": [
   "assets/industry-photos/pet-shop.webp"
  ],
  "기타 소매": [
   "assets/industry-photos/pet-shop.webp",
   "assets/industry-photos/retail.webp"
  ],
  "편의점": [
   "assets/industry-photos/convenience-store.webp"
  ],
  "슈퍼마켓": [
   "assets/industry-photos/supermarket.webp"
  ],
  "종합 소매": [
   "assets/industry-photos/supermarket.webp"
  ],
  "정육점": [
   "assets/industry-photos/butcher.webp"
  ],
  "수산물": [
   "assets/industry-photos/fish-market.webp"
  ],
  "시장": [
   "assets/industry-photos/fish-market.webp"
  ],
  "청과": [
   "assets/industry-photos/fruit-shop.webp"
  ],
  "과일": [
   "assets/industry-photos/fruit-shop.webp"
  ],
  "반찬": [
   "assets/industry-photos/banchan-shop.webp"
  ],
  "식료품 소매": [
   "assets/industry-photos/fruit-shop.webp"
  ],
  "농산물 직판": [
   "assets/industry-photos/fruit-shop.webp"
  ],
  "디저트": [
   "assets/industry-photos/tteok-shop.webp"
  ],
  "과자·디저트": [
   "assets/industry-photos/tteok-shop.webp"
  ],
  "베이커리": [
   "assets/industry-photos/bakery.webp"
  ],
  "제과점": [
   "assets/industry-photos/bakery.webp"
  ],
  "빵/도넛": [
   "assets/industry-photos/bakery.webp"
  ],
  "제과제빵": [
   "assets/industry-photos/bakery.webp"
  ],
  "과자·제과": [
   "assets/industry-photos/bakery.webp"
  ],
  "커피 전문점": [
   "assets/industry-photos/cafe.webp"
  ],
  "찻집": [
   "assets/industry-photos/cafe.webp"
  ],
  "꽃집": [
   "assets/industry-photos/flower-shop.webp"
  ],
  "원예점": [
   "assets/industry-photos/flower-shop.webp"
  ],
  "선물·기념품": [
   "assets/industry-photos/flower-shop.webp"
  ],
  "입시·교과학원": [
   "assets/industry-photos/english-academy.webp",
   "assets/industry-photos/math-academy.webp",
   "assets/industry-photos/piano-academy.webp",
   "assets/industry-photos/art-academy.webp",
   "assets/industry-photos/taekwondo.webp",
   "assets/industry-photos/driving-academy.webp"
  ],
  "기타 교육": [
   "assets/industry-photos/english-academy.webp",
   "assets/industry-photos/math-academy.webp",
   "assets/industry-photos/piano-academy.webp",
   "assets/industry-photos/art-academy.webp",
   "assets/industry-photos/taekwondo.webp",
   "assets/industry-photos/driving-academy.webp",
   "assets/industry-photos/education-corp.webp"
  ],
  "교육": [
   "assets/industry-photos/education-corp.webp",
   "assets/industry-photos/english-academy.webp",
   "assets/industry-photos/math-academy.webp",
   "assets/industry-photos/piano-academy.webp",
   "assets/industry-photos/art-academy.webp",
   "assets/industry-photos/driving-academy.webp"
  ],
  "악기": [
   "assets/industry-photos/piano-academy.webp"
  ],
  "부동산 중개/대리업": [
   "assets/industry-photos/realestate.webp"
  ],
  "부동산 서비스": [
   "assets/industry-photos/realestate.webp"
  ],
  "부동산": [
   "assets/industry-photos/realestate.webp"
  ],
  "법무사": [
   "assets/industry-photos/legal-office.webp",
   "assets/industry-photos/legal-tax.webp"
  ],
  "법무관련": [
   "assets/industry-photos/legal-tax.webp",
   "assets/industry-photos/legal-office.webp"
  ],
  "세무사": [
   "assets/industry-photos/tax-accounting.webp",
   "assets/industry-photos/legal-tax.webp"
  ],
  "경영 컨설팅업": [
   "assets/industry-photos/tax-accounting.webp",
   "assets/industry-photos/legal-tax.webp"
  ],
  "자동차 수리": [
   "assets/industry-photos/car-center.webp",
   "assets/industry-photos/car-wash.webp",
   "assets/industry-photos/tire-shop.webp"
  ],
  "자동차 부품": [
   "assets/industry-photos/car-center.webp",
   "assets/industry-photos/tire-shop.webp"
  ],
  "자동차": [
   "assets/industry-photos/car-center.webp",
   "assets/industry-photos/car-wash.webp"
  ],
  "타이어": [
   "assets/industry-photos/tire-shop.webp"
  ],
  "주유소": [
   "assets/industry-photos/gas-station.webp"
  ],
  "호텔": [
   "assets/industry-photos/hotel.webp"
  ],
  "일반 숙박": [
   "assets/industry-photos/hotel.webp",
   "assets/industry-photos/motel.webp",
   "assets/industry-photos/pension.webp",
   "assets/industry-photos/guesthouse.webp"
  ],
  "모텔": [
   "assets/industry-photos/motel.webp"
  ],
  "여관/모텔": [
   "assets/industry-photos/motel.webp"
  ],
  "기타 숙박": [
   "assets/industry-photos/motel.webp",
   "assets/industry-photos/pension.webp",
   "assets/industry-photos/guesthouse.webp",
   "assets/industry-photos/camping-site.webp"
  ],
  "펜션": [
   "assets/industry-photos/pension.webp"
  ],
  "게스트하우스": [
   "assets/industry-photos/guesthouse.webp"
  ],
  "관광지": [
   "assets/industry-photos/camping-site.webp"
  ],
  "인테리어": [
   "assets/industry-photos/interior-residential.webp",
   "assets/industry-photos/interior-commercial.webp",
   "assets/industry-photos/interior-bathroom.webp",
   "assets/industry-photos/interior-kitchen.webp",
   "assets/industry-photos/wallpaper-floor.webp",
   "assets/industry-photos/electric-lighting.webp",
   "assets/industry-photos/plumbing-leak.webp",
   "assets/industry-photos/carpentry-furniture.webp",
   "assets/industry-photos/construction-corp.webp"
  ],
  "전문 디자인": [
   "assets/industry-photos/interior-commercial.webp",
   "assets/industry-photos/marketing-media.webp"
  ],
  "욕실용품": [
   "assets/industry-photos/interior-bathroom.webp"
  ],
  "타일": [
   "assets/industry-photos/interior-bathroom.webp",
   "assets/industry-photos/wallpaper-floor.webp"
  ],
  "주방용품": [
   "assets/industry-photos/interior-kitchen.webp"
  ],
  "카펫": [
   "assets/industry-photos/wallpaper-floor.webp"
  ],
  "조명": [
   "assets/industry-photos/electric-lighting.webp"
  ],
  "기술 서비스": [],
  "목공": [
   "assets/industry-photos/carpentry-furniture.webp"
  ],
  "가구": [
   "assets/industry-photos/carpentry-furniture.webp"
  ],
  "명함/간판/광고물 제작": [],
  "광고물 설계/제작업": [],
  "과학·기술": [
   "assets/industry-photos/manufacturing.webp",
   "assets/industry-photos/it-software.webp",
   "assets/industry-photos/construction-corp.webp",
   "assets/industry-photos/bio-healthcare.webp"
  ],
  "컴퓨터": [
   "assets/industry-photos/it-software.webp"
  ],
  "창고 임대": [
   "assets/industry-photos/logistics-warehouse.webp"
  ],
  "도매": [
   "assets/industry-photos/trade-export.webp"
  ],
  "광고": [
   "assets/industry-photos/marketing-media.webp"
  ],
  "광고 대행업": [
   "assets/industry-photos/marketing-media.webp"
  ],
  "영상물": [
   "assets/industry-photos/marketing-media.webp"
  ],
  "의료용품": [
   "assets/industry-photos/bio-healthcare.webp"
  ],
  "소매": [
   "assets/industry-photos/retail.webp"
  ],
  "소매점": [
   "assets/industry-photos/retail.webp"
  ],
  "의류": [
   "assets/industry-photos/retail.webp"
  ],
  "잡화": [
   "assets/industry-photos/retail.webp"
  ],
  "잡화점": [
   "assets/industry-photos/retail.webp"
  ],
  "패션 잡화": [
   "assets/industry-photos/retail.webp"
  ],
  "호프": [
   "assets/industry-photos/hof-pub.webp"
  ],
  "호프집": [
   "assets/industry-photos/hof-pub.webp"
  ],
  "생맥주": [
   "assets/industry-photos/hof-pub.webp"
  ],
  "맥주": [
   "assets/industry-photos/hof-pub.webp"
  ],
  "치킨호프": [
   "assets/industry-photos/hof-pub.webp"
  ],
  "화장품 소매": [],
  "화장품": []
 },
 "byThumbKey": {
  "food": "assets/industry-photos/bibimbap.webp",
  "cafe": "assets/industry-photos/cafe.webp",
  "dessert": "assets/industry-photos/tteok-shop.webp",
  "spa": "assets/industry-photos/massage.webp",
  "hotel": "assets/industry-photos/hotel.webp",
  "shop": "assets/industry-photos/retail.webp",
  "clinic": "assets/industry-photos/internal-medicine.webp",
  "edu": "assets/industry-photos/english-academy.webp",
  "finance": "assets/industry-photos/tax-accounting.webp",
  "service": "assets/industry-photos/legal-office.webp",
  "corporate": "assets/industry-photos/it-software.webp",
  "leisure": "assets/industry-photos/screen-golf.webp",
  "default": null,
  "korean_baekban": "assets/industry-photos/baekban-jeongsik.webp",
  "korean_bbq": "assets/industry-photos/samgyeopsal-gui.webp",
  "korean_soup": "assets/industry-photos/gukbap.webp",
  "jokbal": "assets/industry-photos/jokbal.webp",
  "bunsik": "assets/industry-photos/tteokbokki-bunsik.webp",
  "chicken": "assets/industry-photos/chicken.webp",
  "pizza": "assets/industry-photos/pizza.webp",
  "burger": "assets/industry-photos/hamburger.webp",
  "japanese": "assets/industry-photos/sushi.webp",
  "chinese": "assets/industry-photos/jajangmyeon.webp",
  "vietnamese": "assets/industry-photos/pho.webp",
  "noodles": "assets/industry-photos/kalguksu.webp",
  "seafood": "assets/industry-photos/hoetjip.webp",
  "bar": "assets/industry-photos/hof-pub.webp",
  "western": "assets/industry-photos/steak.webp",
  "bakery": "assets/industry-photos/bakery.webp",
  "hair": "assets/industry-photos/hair-salon.webp",
  "nail": "assets/industry-photos/nail-shop.webp",
  "skincare": "assets/industry-photos/skincare.webp",
  "dental": "assets/industry-photos/dentistry.webp",
  "pharmacy": "assets/industry-photos/pharmacy.webp",
  "fitness": "assets/industry-photos/gym.webp",
  "yoga": "assets/industry-photos/yoga.webp",
  "realestate": "assets/industry-photos/realestate.webp",
  "grocery": "assets/industry-photos/supermarket.webp",
  "convenience": "assets/industry-photos/convenience-store.webp",
  "fashion": "assets/industry-photos/retail.webp",
  "cosmetics": null,
  "florist": "assets/industry-photos/flower-shop.webp",
  "auto": "assets/industry-photos/car-center.webp",
  "gas": "assets/industry-photos/gas-station.webp",
  "laundry": "assets/industry-photos/laundry.webp",
  "interior": "assets/industry-photos/interior-residential.webp",
  "karaoke": "assets/industry-photos/karaoke.webp",
  "resort": "assets/industry-photos/pension.webp",
  "cleaning": null,
  "butcher": "assets/industry-photos/butcher.webp",
  "photo": null,
  "print": null,
  "travel": null
 },
 "byBucket": {
  "food": "assets/industry-photos/baekban-jeongsik.webp",
  "bar": "assets/industry-photos/hof-pub.webp",
  "bakery": "assets/industry-photos/bakery.webp",
  "cafe": "assets/industry-photos/cafe.webp",
  "stay": "assets/industry-photos/hotel.webp",
  "beauty": "assets/industry-photos/hair-salon.webp",
  "nail": "assets/industry-photos/nail-shop.webp",
  "skincare": "assets/industry-photos/skincare.webp",
  "spa": "assets/industry-photos/massage.webp",
  "health": "assets/industry-photos/internal-medicine.webp",
  "pharmacy": "assets/industry-photos/pharmacy.webp",
  "interior": "assets/industry-photos/interior-residential.webp",
  "shop": "assets/industry-photos/retail.webp",
  "grocery": "assets/industry-photos/supermarket.webp",
  "fashion": "assets/industry-photos/retail.webp",
  "butcher": "assets/industry-photos/butcher.webp",
  "florist": "assets/industry-photos/flower-shop.webp",
  "cosmetics": null,
  "convenience": "assets/industry-photos/convenience-store.webp",
  "gas": "assets/industry-photos/gas-station.webp",
  "edu": "assets/industry-photos/english-academy.webp",
  "yoga": "assets/industry-photos/yoga.webp",
  "fitness": "assets/industry-photos/gym.webp",
  "leisure": "assets/industry-photos/screen-golf.webp",
  "karaoke": "assets/industry-photos/karaoke.webp",
  "travel": null,
  "service": "assets/industry-photos/tax-accounting.webp",
  "auto": "assets/industry-photos/car-center.webp",
  "laundry": "assets/industry-photos/laundry.webp",
  "photo": null,
  "print": null,
  "realestate": "assets/industry-photos/realestate.webp",
  "cleaning": null
 },
 "byCoIndustry": {
  "유통·도매": "assets/industry-photos/trade-export.webp",
  "도매·유통": "assets/industry-photos/trade-export.webp",
  "의료·바이오·클리닉": "assets/industry-photos/bio-healthcare.webp",
  "에듀테크·온라인 교육": "assets/industry-photos/education-corp.webp",
  "공공·교육기관": "assets/industry-photos/education-corp.webp",
  "건설·엔지니어링": "assets/industry-photos/construction-corp.webp",
  "기타 제조": "assets/industry-photos/manufacturing.webp",
  "물류·포워딩": "assets/industry-photos/logistics-warehouse.webp",
  "제조·정밀가공": "assets/industry-photos/manufacturing.webp",
  "IT·소프트웨어": "assets/industry-photos/it-software.webp",
  "회계·세무·노무": "assets/industry-photos/legal-tax.webp",
  "마케팅·커머스": "assets/industry-photos/marketing-media.webp",
  "무역·수출입": "assets/industry-photos/trade-export.webp",
  "법률·회계·컨설팅": "assets/industry-photos/legal-tax.webp",
  "물류·운송·무역": "assets/industry-photos/logistics-warehouse.webp",
  "제조·로봇": "assets/industry-photos/manufacturing.webp",
  "기능성 원료·소재": "assets/industry-photos/bio-healthcare.webp",
  "제조·통신장비": "assets/industry-photos/manufacturing.webp",
  "제조·공장": "assets/industry-photos/manufacturing.webp"
 },
 "keywords": {
  "galbitang": [
   "갈비탕",
   "소갈비탕",
   "갈비탕집",
   "탕류"
  ],
  "galchi-jorim": [
   "갈치조림",
   "갈치",
   "조림",
   "생선조림"
  ],
  "gamjatang": [
   "감자탕",
   "뼈탕",
   "뼈다귀탕",
   "감자탕집"
  ],
  "godeungeo-gui": [
   "고등어구이",
   "고등어",
   "생선구이",
   "구이"
  ],
  "gopchang": [
   "곱창",
   "막창",
   "대창",
   "곱창집",
   "구이"
  ],
  "gukbap": [
   "국밥",
   "돼지국밥",
   "소머리국밥",
   "국밥집"
  ],
  "gimbap": [
   "김밥",
   "김밥천국",
   "분식",
   "롤",
   "주먹밥"
  ],
  "kimchi-jjigae": [
   "김치찌개",
   "김치찌게",
   "찌개"
  ],
  "naengmyeon": [
   "냉면",
   "물냉면",
   "비빔냉면",
   "밀면",
   "국수"
  ],
  "dakgalbi": [
   "닭갈비",
   "춘천닭갈비",
   "닭구이",
   "철판"
  ],
  "donkatsu": [
   "돈가스",
   "돈까스",
   "왕돈까스",
   "돈카쓰"
  ],
  "dongtae-tang": [
   "동태탕",
   "동태찌개",
   "생선탕",
   "탕"
  ],
  "doenjang-jjigae": [
   "된장찌개",
   "된장찌게",
   "찌개"
  ],
  "tteokbokki-bunsik": [
   "떡볶이",
   "분식",
   "순대",
   "튀김",
   "라볶이"
  ],
  "ramen": [
   "라멘",
   "일본라멘",
   "돈코츠",
   "소바"
  ],
  "malatang": [
   "마라탕",
   "마라",
   "마라샹궈",
   "훠궈"
  ],
  "myeongtae-jorim": [
   "명태조림",
   "명태",
   "조림",
   "생선조림"
  ],
  "banchan-shop": [
   "반찬",
   "반찬가게",
   "반찬점",
   "델리",
   "집반찬"
  ],
  "baekban-jeongsik": [
   "백반",
   "한정식",
   "가정식",
   "집밥",
   "정식",
   "구내식당"
  ],
  "bossam": [
   "보쌈",
   "수육",
   "보쌈정식",
   "족발"
  ],
  "budae-jjigae": [
   "부대찌개",
   "부대찌게",
   "찌개"
  ],
  "buffet": [
   "뷔페",
   "뷔페식당",
   "부페",
   "구내식당"
  ],
  "brunch-cafe": [
   "브런치",
   "브런치카페",
   "아침식사",
   "카페"
  ],
  "bibimbap": [
   "비빔밥",
   "돌솥비빔밥",
   "비빔밥집"
  ],
  "samgyeopsal-gui": [
   "삼겹살",
   "돼지고기",
   "구이",
   "숯불구이",
   "고깃집",
   "바비큐",
   "오겹살"
  ],
  "shabu-shabu": [
   "샤브샤브",
   "월남쌈",
   "샤브"
  ],
  "seolleongtang-gomtang": [
   "설렁탕",
   "곰탕",
   "사골",
   "곰탕집"
  ],
  "sundae-guk": [
   "순대국",
   "순댓국",
   "순대국밥"
  ],
  "sundubu-jjigae": [
   "순두부",
   "순두부찌개",
   "찌개"
  ],
  "steak": [
   "스테이크",
   "등심",
   "안심",
   "스테이크집"
  ],
  "pho": [
   "쌀국수",
   "베트남",
   "포",
   "분짜",
   "반미",
   "pho"
  ],
  "ssambap": [
   "쌈밥",
   "쌈밥정식",
   "보리밥"
  ],
  "agu-jjim": [
   "아구찜",
   "아귀찜",
   "해물찜",
   "찜"
  ],
  "ori-jumulleok": [
   "오리주물럭",
   "오리고기",
   "오리",
   "주물럭"
  ],
  "izakaya": [
   "이자카야",
   "사케",
   "일본술집",
   "술집",
   "요리주점"
  ],
  "indian-curry": [
   "인도커리",
   "커리",
   "카레",
   "인도음식",
   "탄두리"
  ],
  "jajangmyeon": [
   "자장면",
   "짜장면",
   "중국집",
   "중식",
   "짬뽕"
  ],
  "jangeo-gui": [
   "장어",
   "장어구이",
   "민물장어",
   "바다장어",
   "구이"
  ],
  "jokbal": [
   "족발",
   "족발집",
   "보쌈",
   "냉채족발"
  ],
  "cheonggukjang": [
   "청국장",
   "청국장찌개",
   "된장"
  ],
  "sushi": [
   "초밥",
   "스시",
   "사시미",
   "오마카세",
   "롤"
  ],
  "chueotang": [
   "추어탕",
   "미꾸라지",
   "추어탕집"
  ],
  "chicken": [
   "치킨",
   "후라이드",
   "양념치킨",
   "닭강정",
   "통닭",
   "프라이드치킨"
  ],
  "kalguksu": [
   "칼국수",
   "국수",
   "손칼국수",
   "바지락칼국수"
  ],
  "kodari-jjim": [
   "코다리",
   "코다리찜",
   "코다리조림",
   "찜"
  ],
  "thai-food": [
   "태국음식",
   "태국요리",
   "팟타이",
   "똠얌",
   "쏨땀",
   "태국"
  ],
  "pasta-western": [
   "파스타",
   "양식",
   "이탈리안",
   "이탈리아",
   "스파게티"
  ],
  "pizza": [
   "피자",
   "피자집",
   "pizza"
  ],
  "haemul-jjim": [
   "해물찜",
   "해산물",
   "조개찜",
   "찜"
  ],
  "haejangguk": [
   "해장국",
   "뼈해장국",
   "콩나물국밥",
   "해장"
  ],
  "hamburger": [
   "햄버거",
   "버거",
   "패스트푸드"
  ],
  "hof-pub": [
   "호프",
   "호프집",
   "생맥주",
   "맥주",
   "치킨호프",
   "펍"
  ],
  "hoetjip": [
   "횟집",
   "회",
   "사시미",
   "생선회",
   "모듬회",
   "해산물"
  ],
  "family-medicine": [
   "가정의학과",
   "가정의학",
   "의원",
   "병원"
  ],
  "health-checkup": [
   "건강검진",
   "검진센터",
   "종합검진",
   "건강검진센터"
  ],
  "internal-medicine": [
   "내과",
   "내과의원",
   "소화기내과",
   "심장내과",
   "내분비내과"
  ],
  "animal-hospital": [
   "동물병원",
   "반려동물",
   "동물의료",
   "펫"
  ],
  "urology": [
   "비뇨의학과",
   "비뇨기과",
   "의원"
  ],
  "obgyn": [
   "산부인과",
   "여성의원",
   "산부인과의원"
  ],
  "plastic-surgery": [
   "성형외과",
   "성형",
   "의원"
  ],
  "pediatrics": [
   "소아청소년과",
   "소아과",
   "어린이병원",
   "소아과의원"
  ],
  "ophthalmology": [
   "안과",
   "안과의원",
   "시력",
   "눈"
  ],
  "pharmacy": [
   "약국",
   "약방",
   "조제",
   "처방"
  ],
  "ent": [
   "이비인후과",
   "이비인후과의원",
   "귀",
   "코",
   "목"
  ],
  "rehab-medicine": [
   "재활의학과",
   "재활",
   "물리치료",
   "도수치료",
   "통증"
  ],
  "psychiatry": [
   "정신건강의학과",
   "정신과",
   "심리",
   "상담"
  ],
  "orthopedics": [
   "정형외과",
   "뼈",
   "관절",
   "척추",
   "도수치료"
  ],
  "dentistry": [
   "치과",
   "치과의원",
   "임플란트",
   "충치"
  ],
  "pain-medicine": [
   "통증의학과",
   "마취통증",
   "통증",
   "도수치료"
  ],
  "dermatology": [
   "피부과",
   "피부과의원",
   "레이저",
   "보톡스"
  ],
  "korean-medicine-clinic": [
   "한의원",
   "한방",
   "침",
   "한약",
   "추나"
  ],
  "yoga": [
   "요가",
   "요가원",
   "명상",
   "필라테스"
  ],
  "pilates": [
   "필라테스",
   "요가",
   "재활운동",
   "기구필라테스"
  ],
  "screen-golf": [
   "스크린골프",
   "골프",
   "실내골프",
   "골프연습장"
  ],
  "ping-pong": [
   "탁구",
   "탁구장",
   "탁구클럽"
  ],
  "karaoke": [
   "노래방",
   "코인노래방",
   "노래연습장"
  ],
  "laundry": [
   "세탁소",
   "세탁",
   "드라이",
   "크리닝",
   "빨래방"
  ],
  "skincare": [
   "피부관리",
   "피부관리실",
   "에스테틱",
   "관리실"
  ],
  "hair-salon": [
   "미용실",
   "헤어",
   "헤어살롱",
   "살롱",
   "바버샵"
  ],
  "massage": [
   "마사지",
   "스파",
   "안마",
   "타이마사지",
   "아로마"
  ],
  "barbershop": [
   "이발소",
   "이발",
   "바버",
   "바버샵",
   "남성미용실"
  ],
  "nail-shop": [
   "네일",
   "네일샵",
   "네일아트",
   "젤네일"
  ],
  "eyelash": [
   "속눈썹",
   "속눈썹펌",
   "래쉬",
   "눈썹"
  ],
  "gym": [
   "헬스장",
   "헬스",
   "피트니스",
   "체육관",
   "gym"
  ],
  "pt-studio": [
   "PT",
   "피티",
   "퍼스널트레이닝",
   "PT스튜디오",
   "헬스"
  ],
  "swimming-pool": [
   "수영장",
   "수영",
   "실내수영장"
  ],
  "sauna-jjimjilbang": [
   "사우나",
   "찜질방",
   "목욕탕",
   "온천"
  ],
  "pet-grooming": [
   "동물미용",
   "애견미용",
   "반려동물",
   "미용",
   "펫"
  ],
  "pet-shop": [
   "펫샵",
   "애견샵",
   "반려동물용품",
   "동물용품"
  ],
  "convenience-store": [
   "편의점",
   "CU",
   "GS25",
   "세븐일레븐",
   "이마트24"
  ],
  "supermarket": [
   "슈퍼",
   "슈퍼마켓",
   "마트",
   "동네슈퍼"
  ],
  "butcher": [
   "정육점",
   "정육",
   "고기",
   "소고기",
   "돼지고기"
  ],
  "fish-market": [
   "수산시장",
   "수산물",
   "생선",
   "해산물",
   "시장"
  ],
  "fruit-shop": [
   "과일",
   "과일가게",
   "청과",
   "채소"
  ],
  "tteok-shop": [
   "떡집",
   "떡",
   "한과",
   "떡카페"
  ],
  "bakery": [
   "베이커리",
   "빵집",
   "제과점",
   "빵",
   "케이크"
  ],
  "cafe": [
   "카페",
   "커피",
   "커피숍",
   "커피전문점"
  ],
  "flower-shop": [
   "꽃집",
   "꽃배달",
   "플라워",
   "화훼",
   "꽃"
  ],
  "english-academy": [
   "영어학원",
   "영어",
   "어학원",
   "학원"
  ],
  "math-academy": [
   "수학학원",
   "수학",
   "학원",
   "보습학원"
  ],
  "piano-academy": [
   "피아노",
   "피아노학원",
   "음악학원",
   "피아노교습소"
  ],
  "art-academy": [
   "미술학원",
   "미술",
   "학원",
   "아동미술"
  ],
  "taekwondo": [
   "태권도",
   "태권도장",
   "무술",
   "도장",
   "합기도"
  ],
  "driving-academy": [
   "운전학원",
   "운전면허",
   "자동차운전학원",
   "운전"
  ],
  "realestate": [
   "부동산",
   "공인중개사",
   "부동산중개",
   "매매",
   "전세"
  ],
  "legal-office": [
   "법무사",
   "법무사무소",
   "법률사무소",
   "변호사"
  ],
  "tax-accounting": [
   "세무",
   "회계",
   "세무사",
   "세무회계",
   "회계사",
   "노무"
  ],
  "car-center": [
   "카센터",
   "자동차정비",
   "정비소",
   "엔진오일"
  ],
  "tire-shop": [
   "타이어",
   "타이어샵",
   "타이어교체",
   "휠얼라인먼트"
  ],
  "car-wash": [
   "세차",
   "세차장",
   "자동세차",
   "워시"
  ],
  "gas-station": [
   "주유소",
   "주유",
   "셀프주유",
   "LPG",
   "충전소"
  ],
  "hotel": [
   "호텔",
   "숙박",
   "호텔식"
  ],
  "motel": [
   "모텔",
   "여관",
   "숙박"
  ],
  "pension": [
   "펜션",
   "풀빌라",
   "리조트",
   "숙박"
  ],
  "guesthouse": [
   "게스트하우스",
   "민박",
   "숙소"
  ],
  "camping-site": [
   "캠핑",
   "캠핑장",
   "오토캠핑",
   "글램핑"
  ],
  "interior-residential": [
   "주거",
   "아파트",
   "인테리어",
   "리모델링",
   "시공"
  ],
  "interior-commercial": [
   "상가",
   "상업공간",
   "카페인테리어",
   "매장인테리어",
   "인테리어"
  ],
  "interior-bathroom": [
   "욕실",
   "화장실",
   "욕실공사",
   "리모델링",
   "타일"
  ],
  "interior-kitchen": [
   "주방",
   "주방공사",
   "싱크대",
   "주방인테리어"
  ],
  "wallpaper-floor": [
   "도배",
   "장판",
   "바닥",
   "벽지",
   "타일"
  ],
  "electric-lighting": [
   "전기",
   "조명",
   "전기공사",
   "배선",
   "스위치"
  ],
  "plumbing-leak": [
   "배관",
   "누수",
   "설비",
   "수도",
   "보일러",
   "하수구"
  ],
  "carpentry-furniture": [
   "목공",
   "가구",
   "붙박이장",
   "선반",
   "목수"
  ],
  "manufacturing": [
   "제조",
   "공장",
   "생산",
   "가공",
   "금형",
   "제조업"
  ],
  "it-software": [
   "IT",
   "소프트웨어",
   "앱개발",
   "웹개발",
   "SI",
   "솔루션"
  ],
  "logistics-warehouse": [
   "물류",
   "창고",
   "운송",
   "포워딩",
   "택배"
  ],
  "trade-export": [
   "무역",
   "수출",
   "수입",
   "통관",
   "포워딩"
  ],
  "construction-corp": [
   "건설",
   "시공",
   "토목",
   "건축",
   "현장"
  ],
  "education-corp": [
   "교육",
   "에듀테크",
   "연수",
   "교육기관"
  ],
  "legal-tax": [
   "법률",
   "세무",
   "회계",
   "법무",
   "노무",
   "컨설팅"
  ],
  "marketing-media": [
   "마케팅",
   "광고",
   "영상",
   "미디어",
   "콘텐츠"
  ],
  "bio-healthcare": [
   "바이오",
   "헬스케어",
   "제약",
   "의료기기",
   "연구"
  ],
  "retail": [
   "의류",
   "옷가게",
   "한복",
   "유아용 의류"
  ]
 },
 "flags": {
  "math-academy": [
   "minor_text_board"
  ],
  "taekwondo": [
   "minor_logo_wall"
  ]
 }
};

(function () {
  var D = window.KAMF_INDUSTRY_PHOTOS;
  if (!D) return;
  /* 2027-01-01 (sw v296) — 대분류 대체 금지.
     아래 라벨은 '대분류'라서 그것 하나만으로는 사진을 고르지 않는다.
     (소매→의류 retail, 스포츠 서비스→요가 yoga, 교육·기타 교육→일반 강의실 오매핑의 원인)
     세부 업종 전용 사진이 없는 매장은 '' 를 돌려주고 thumbs.js 가 중립 플레이스홀더로 표시한다. */
  var BROAD_LABELS = {
    '소매': 1, '소매점': 1, '잡화': 1, '잡화점': 1, '기타 소매': 1, '종합 소매': 1,
    '식료품 소매': 1, '식료품': 1, '식료품점': 1,
    '스포츠 서비스': 1, '스포츠·레저': 1, '체력단련': 1, '체육관': 1,
    '교육': 1, '기타 교육': 1,
    '과학·기술': 1, '기타 숙박': 1
  };
  /* 1글자 라벨('바'·'펍')은 다른 낱말 속에서 잘못 걸리므로 제외. 빈 배열([]) 라벨은 '전용 사진 없음' 표지로 남긴다. */
  var LABELS = Object.keys(D.byCat5).filter(function (k) { return k.length >= 2 && !BROAD_LABELS[k]; }).sort(function (a, b) { return b.length - a.length; });
  function badId(id) { return !!(D.flags && D.flags[id] && D.flags[id].some(function (f) { return String(f).indexOf('visible_korean_text') === 0; })); }
  /* 2027-01-01 (sw v295) — 반환 URL 은 항상 사이트 루트 절대경로('/assets/...').
     v294 는 'assets/industry-photos/...' 상대경로라 /p/?code=.. 페이지에서 /p/assets/... 로 풀려 404 가 났다. */
  function abs(u) {
    u = u ? String(u) : '';
    if (u && u.charAt(0) !== '/' && u.indexOf('assets/') === 0) u = '/' + u;
    return u;
  }
  /* 2027-01-01 (sw v295) — 주유·LPG충전·가스충전·가정용 연료 소매업은 '소매' 라벨만 보고 일반 소매(의류 retail) 사진으로
     떨어지던 오매칭(속촌LPG충전소) 수정: 연료 판매 문맥이면 gas-station 으로 먼저 보낸다. 브랜드 상호가 있으면
     thumbs.js industryPhoto 의 KAMF_GAS_BRANDS 훅이 이 함수보다 먼저 본다. */
  var FUEL_RE = /LPG|가스\s?충전|가정용\s?연료|연료\s?소매|석유\s?(?:판매|및|대체연료)|주유\s?소|주유\s?점|셀프\s?주유/i;
  /* 대분류 → 세부 순서로 이어 붙여 '가장 오른쪽 = 가장 세부 라벨' 이 되게 한다(초안은 순서가 반대여서 '음식' 같은 대분류가 뽑혔다). */
  function blob(it) {
    return [it && it.catL, it && it.catM, it && it.catS, it && it.sub_industry, it && it.basic_category, it && it.category, it && it.industry]
      .filter(Boolean).join(' / ');
  }
  function pickLabel(s) {
    var best = '', bestEnd = -1, bestLen = 0;
    for (var i = 0; i < LABELS.length; i++) {
      var lb = LABELS[i], at = s.indexOf(lb);
      while (at >= 0) {
        var end = at + lb.length;
        if (end > bestEnd || (end === bestEnd && lb.length > bestLen)) { best = lb; bestEnd = end; bestLen = lb.length; }
        at = s.indexOf(lb, at + 1);
      }
    }
    return best;
  }
  /* 2027-01-01 (sw v296) — 상호·업종 라벨 키워드 우선 매핑(분류 오류 방어).
     분류가 어긋난 매장(원펀치복싱클럽=당구장, 키스노래방=주점, 프린트카페=카페·복사업 …)도 상호가 말하는 업종으로 먼저 보낸다.
     전용 사진이 아직 없는 업종(예: 복싱장 boxing)은 '' 를 돌려 대분류 엉뚱한 사진으로 빠지지 않게 막는다.
     2027-01-02 (sw v297) — P0 14종 사진 편입에 맞춰 phone-repair 가드에 스마트폰·아이폰·아이패드·폰 수리/리페어·액정 수리/교체·phone repair 를,
     mobile-store 가드에 아이폰·아이패드·iphone·ipad 를 추가했다(휴대폰수리 검색의 아이폰수리 매장이 pho(쌀국수) 사진으로 가던 오매칭 차단). */
  var GUARDS = [
    ['phone-repair', /(?:휴대폰|핸드폰|통신장비|스마트폰|아이폰|아이패드|폰)[\s\/]*(?:수리|수선|리페어)|휴대폰\s?수리|핸드폰\s?수리|액정\s?(?:수리|교체)|i?phone\s*repair/i],
    ['boxing', /복싱/],
    ['pc-bang', /PC\s?방|피씨방|피시방|PC\s?카페/i],
    ['billiards', /당구장|당구/],
    ['bowling', /볼링/],
    ['cinema', /영화관|시네마(?!점)|CGV|메가박스/i],
    ['funeral-hall', /장례식장|장례|상조(?=$|[\s\/]|업|사|용품|서비스)/],
    ['kindergarten', /유치원/],
    ['daycare', /어린이집/],
    ['print-shop', /인쇄소|인쇄|프린트|제본|복사\s?업|복사\s?출력/],
    ['furniture-store', /가구/],
    ['bookstore', /서점|책방/],
    ['optical-shop', /안경원|안경점|안경사|안경(?!주)|콘택트\s?렌즈/],
    ['mobile-store', /휴대폰|핸드폰|모바일|통신|대리점|아이폰|아이패드|iphone|ipad/i],
    ['nursing-home', /요양원|요양병원/],
    ['karaoke', /노래방/]
  ];
  /* 서점 — 수원 장안구에는 '화서점(화서 지점)'처럼 지점·동 이름에 '서점'이 들어가는 매장이 많아
     상호 글자만으로는 서점을 가릴 수 없다(커스텀커피화서점·트레이더스…화서점·화서점기아오토큐 …).
     그래서 서점은 업종 라벨에 '서점/책방'이 있을 때만 키워드로 잡는다. */
  function guardHitCore(it) {
    var isCo = !!(it && (it.db_source === 'kr_companies' || it.kind === 'company'));
    var b = blob(it);
    /* 기업(531만 DB)은 industry 31라벨이 뭉뚱그려 있어(세포씨네인쇄소 industry=법률·회계·컨설팅, sub_industry=t_shirt_printing_service)
       가드 문구에 industry 라벨을 넣지 않고 상호 + sub_industry(KSIC 업종명) 로만 본다. */
    var s = isCo
      ? [it && it.name, it && it.nameEn, it && it.nameKo, it && it.sub_industry].filter(Boolean).join(' / ')
      : [it && it.name, it && it.nameEn, it && it.nameKo, it && it.branch, b].filter(Boolean).join(' / ');
    if (!s) return null;
    for (var i = 0; i < GUARDS.length; i++) {
      var id = GUARDS[i][0];
      if (id === 'bookstore') {
        if (!/서점|책방/.test(isCo ? s : b)) continue;
        return { id: id, url: D.byId[id] ? abs(D.byId[id]) : '' };
      }
      if (!GUARDS[i][1].test(s)) continue;
      /* 통신장비 제조·연구 같은 제조 문맥은 휴대폰 매장이 아니다. */
      if (id === 'mobile-store' && !/휴대폰|핸드폰|모바일|대리점|아이폰|아이패드|iphone|ipad/i.test(s) && /제조|생산|가공|연구|엔지니어링/.test(s)) continue;
      /* 요양원·요양병원: 지역 목록의 병원 분류(보건의료/병원/요양병원)는 기존 병원 대표사진을 유지한다(회귀 0). */
      if (id === 'nursing-home' && /보건의료|병원|의원/.test(b)) return { id: id, allow: true };
      return { id: id, url: D.byId[id] ? abs(D.byId[id]) : '' };
    }
    return null;
  }
  D.guardHit = guardHitCore;
  /* 업종 라벨 → 세부 대표사진 URL (없으면 ''). */
  D.matchCat = function (it) {
    var s = blob(it);
    if (!s) return '';
    /* 주유·LPG·가스 충전·가정용 연료 소매 → gas-station (소매 라벨의 의류/retail 사진으로 떨어지지 않게 먼저) */
    if (FUEL_RE.test(s)) return abs(D.byId['gas-station'] || (D.base + 'gas-station.webp'));
    /* 독서실·스터디 카페는 '카페' 라벨이 걸려 cafe 사진이 되기 쉬움 → 세부 사진 없음으로 두고 상호 보정에 맡긴다 */
    if (/독서실|스터디s?카페/.test(s)) return '';
    var lb = pickLabel(s);
    if (!lb) return '';
    var list = D.byCat5[lb] || [];
    for (var j = 0; j < list.length; j++) {
      var id = list[j].split('/').pop().replace('.webp', '');
      if (!badId(id)) return abs(list[j]);
    }
    return '';
  };
  /* 기업(kr_companies) industry 라벨 → 세부 대표사진 URL (없으면 ''). */
  D.matchCo = function (it) {
    var ind = it && it.industry ? String(it.industry).trim() : '';
    var u = ind && D.byCoIndustry ? D.byCoIndustry[ind] : '';
    if (!u) return '';
    var id = String(u).split('/').pop().replace('.webp', '');
    return badId(id) ? '' : abs(u);
  };
  /* 상호 키워드 → 세부 대표사진 URL (없으면 ''). */
  D.matchName = function (it) {
    var nm = [it && it.name, it && it.nameEn, it && it.nameKo].filter(Boolean).join(' ');
    if (!nm) return '';
    var best = '', bestScore = 0;
    Object.keys(D.keywords).forEach(function (id) {
      if (badId(id)) return;
      D.keywords[id].forEach(function (kw) {
        if (kw && kw.length >= 2 && nm.indexOf(kw) >= 0 && kw.length > bestScore) { best = id; bestScore = kw.length; }
      });
    });
    return best ? abs(D.byId[best] || '') : '';
  };
  /* 통합 매칭 — ① 연료 판매(기업 카드 포함) → ② 상호·업종 키워드 우선(방어) → ③ 기업 라벨(기업 DB) → ④ 세부 업종 라벨 → ⑤ 상호 키워드. */
  D.match = function (it) {
    if (!it) return '';
    var isCo = !!(it.db_source === 'kr_companies' || it.kind === 'company');
    /* 2027-01-02 (sw v297) — 연료 판매 문맥은 기업(kr_companies) 카드에도 먼저 적용한다.
       기업 카드 '민속촌LPG충전소'(industry=물류·포워딩 · sub_industry=운송장비용 기타 가스 충전업)가
       matchCo(물류·포워딩→logistics-warehouse)로 가던 것을 gas-station 으로 (v295 LPG 회귀 유지). */
    if (FUEL_RE.test(blob(it))) return abs(D.byId['gas-station'] || (D.base + 'gas-station.webp'));
    /* ① 상호·업종 키워드 우선(기업 포함) — 분류가 틀려도 상호가 말하는 업종으로 먼저 가고,
       전용 사진이 아직 없으면 '' 로 막아 대분류 사진으로 떨어지지 않게 한다. */
    var g = guardHitCore(it);
    if (g) return g.allow ? (D.matchCat(it) || '') : (g.url || '');
    if (isCo) { var co = D.matchCo(it); if (co) return co; }
    return D.matchCat(it) || D.matchName(it);
  };
})();

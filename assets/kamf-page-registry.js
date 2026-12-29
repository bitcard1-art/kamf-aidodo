/* KAMF 전용 페이지 레지스트리 (2026-12-28 의장 지시 #144721)
   ──────────────────────────────────────────────────────────────
   업종·기업이 늘어나도 코드를 고치지 않고 이 파일 한 곳에만 추가한다.

   pages[] 한 항목 = 전용 공개 페이지 하나
     slug           페이지 식별자 (정적 페이지 폴더 이름과 같게)
     industry_type  industries[] 의 키 — 업종 전용 메뉴·서랍이 이 값으로 갈린다
     page_url       공개 페이지 주소 (손님 카드 버튼 · 사장님 직행 목적지)
     store_key      KAMF 매장 DB(kamf_stores)의 store_key — 검색 결과 카드와 잇는 열쇠
     biz_no         국세청 사업자등록번호(숫자 10자리) — 인증한 사장님을 이 페이지로 직행
     verified       true = 등록·인증된 기업/매장(손님 카드에 「✓ 등록·인증」 배지)
     search_link    true = 손님 검색 결과 카드에서 전용 페이지 버튼을 노출
     names[]        상호 별칭 — store_key 가 없는 결과도 이름으로 잇는다(정확 일치만)
     canonical      서버 응답 전에 먼저 보여 줄 카드 기본값(선택)
     llms_url       AI 검색이 읽는 안내 주소(선택)

   industries{}    industry_type → 업종 전용 메뉴의 갈래(sector 는 app.js KAMF_SECTORS 의 id)
   owner_menu{}    industry_type → 전용 페이지 ☰ 서랍의 「사장님 메뉴」 항목(로그인 상태에서만 노출)

   새 기업/업종 추가:
     1) assets/kamf-page-registry.js — industries 에 업종(없으면), pages 에 페이지 한 항목, owner_menu 에 메뉴 추가
     2) 전용 페이지 폴더(예: /newco/index.html)에 프로필 registry 와 sector-drawer 스크립트 한 줄
   ※ krsys 외에 하드코딩된 매핑은 없다. app.js · dw-owner.js · 전용 페이지가 모두 이 레지스트리를 읽는다. */
window.KAMF_PAGE_REGISTRY = {
  version: '20261229reg10',
  /* 전용 페이지 ☰ 서랍 — 로그인한 사장님에게만 보이는 최상단 제목 (#148266 · #148277) */
  owner_menu_title: ['🏢 사장님 전용 메뉴', '🏢 Owner-only menu', '🏢 Menu riêng chủ quán', '🏢 オーナー専用メニュー', '🏢 老闆專用選單'],
  /* 업종별 사장님 메뉴 제목 — 병의원은 「🏥 원장·실장 전용 메뉴」 (#148452 · /clinic/mio/ kamf-clinic-owner.js) */
  owner_menu_titles: {
    clinic: ['🏥 원장·실장 전용 메뉴', '🏥 Director & manager menu', '🏥 Menu riêng giám đốc · quản lý', '🏥 院長・室長専用メニュー', '🏥 院長・室長專用選單']
  },
  industries: {
    general_corp: { sector: 'corp', emoji: '🏢', label: ['일반 기업', 'Company', 'Doanh nghiệp', '一般企業', '一般企業'] },
    interior: { sector: 'build', emoji: '🏗️', label: ['건축·인테리어·설비', 'Construction · interior · MEP', 'Xây dựng · nội thất · thiết bị', '建築・インテリア・設備', '建築・室內裝修・設備'] },
    clinic: { sector: 'clinic', emoji: '🏥', label: ['병의원', 'Clinic & hospital', 'Bệnh viện · phòng khám', '病院・クリニック', '醫院診所'] },
    vet: { sector: 'vet', emoji: '🐾', label: ['동물병원', 'Animal hospital', 'Bệnh viện thú y', '動物病院', '動物醫院'] },
    smb: { sector: 'food', emoji: '🍽️', label: ['소상공인·동네 가게', 'Local shop', 'Hộ kinh doanh · cửa hàng', '小規模事業者・町の店', '小商家・街坊店'] }
  },
  pages: [
    {
      slug: 'krsys',
      industry_type: 'general_corp',
      page_url: 'https://kamf.aidodo.kr/krsys/',
      llms_url: 'https://kamf.aidodo.kr/krsys/llms.txt',
      store_key: 'krsys-official',
      biz_no: '2148782859',
      verified: true,
      search_link: true,
      names: ['케이알시스', '주식회사 케이알시스', '(주)케이알시스', 'krsys', 'krsys inc'],
      canonical: {
        name: '케이알시스',
        category: 'IT 솔루션 · AI 전환(AX) 기업',
        address: '경기도 광명시 하안로 60 (소하동) 광명테크노파크 B동 7층/10층 (우편번호 14322)',
        /* 좌표 검증 (2026-12-28 #145608 — 추측 아님):
           · Google Maps 「(주)케이알시스」 (ChIJGW0-vHZhezURAfGK5xhWw-Y · website krsys.net · 경기도 광명시 소하동) 37.4448972, 126.8945278
           · Kakao Map 「케이알시스」 (place 12871145 · 1544-7668 · 경기 광명시 하안로 60) 37.4449722, 126.8945986 — 구글 좌표와 약 8m 차이(같은 건물)
           · 도로명주소 「경기도 광명시 하안로 60」 지오코딩 37.4447448, 126.8940262 (같은 부지)
           서버 official 레코드에는 좌표가 비어 있어(gpDedupe 가 정본 값을 유지) 여기 정본 좌표를 지도 핀·이동에 쓴다. */
        lat: 37.4448972,
        lng: 126.8945278,
        google_place_id: 'ChIJGW0-vHZhezURAfGK5xhWw-Y',
        phone: '1544-7668',
        website: 'https://www.krsys.net',
        official_url: 'https://kamf.aidodo.kr/krsys/',
        store_key: 'krsys-official',
        entity_type: 'sme',
        business_type: 'sme',
        badge_key: 'official',
        badge: '중소기업 · 자사 공식',
        kind: 'company',
        route: 'official',
        region: '경기도 광명시',
        city: '광명',
        country: 'KR',
        registered_profile: true,
        description: '2006년 설립 · 공공 IT 20년 · 180여 개 전국 자치단체 운영. 4대 사업: 세금 · EDC · 전자문서 · AI 민원. AIDODO(아이도도) · KAMF(캄프)를 만든 회사(의장 이영도).'
      }
    },
    {
      slug: 'design-works',
      industry_type: 'interior',
      page_url: 'https://kamf.aidodo.kr/design-works/',
      llms_url: 'https://kamf.aidodo.kr/design-works/llms.txt',
      store_key: 'indeco-design',
      biz_no: '4030953922',
      verified: true,
      search_link: true,
      names: ['디자인웍스', '디자인웍스 (구 인데코디자인)', '인데코디자인', '(주)인데코디자인', 'design works'],
      canonical: {
        name: '디자인웍스 (구 인데코디자인)',
        category: '과학·기술 / 전문 디자인 / 인테리어 디자인업',
        address: '전북특별자치도 익산시 동서로21길 54',
        lat: 35.958526,
        lng: 126.958622,
        phone: '010-3682-0723',
        website: 'http://m-designworks.co.kr/',
        store_key: 'indeco-design',
        entity_type: 'smb',
        business_type: 'smb',
        badge_key: 'smb',
        badge: '소상공인',
        kind: 'store',
        route: 'kamf_manager',
        region: '전북특별자치도 익산시',
        city: '전북특별자치도 익산시',
        country: 'KR',
        registered_profile: true,
        consent_verified: true,
        profile_status: 'active',
        promo_text: '전북 익산에서 건축과 인테리어 디자인을 하는 회사입니다. 대표 마범석(경력 30년) · 2005-03-14 개업 · 사업자등록번호 403-09-53922.'
      }
    },
    {
      slug: 'seoul-sikdang',
      industry_type: 'smb',
      page_url: 'https://kamf.aidodo.kr/seoul-sikdang/',
      store_key: 'seoul-sikdang',
      verified: false,
      search_link: true,
      names: ['서울식당']
    },
    {
      slug: 'dodo-gimbap',
      industry_type: 'smb',
      page_url: 'https://kamf.aidodo.kr/dodo-gimbap/',
      llms_url: 'https://kamf.aidodo.kr/dodo-gimbap/llms.txt',
      store_key: 'dodo-gimbap',
      verified: false,
      search_link: true,
      names: ['도도김밥']
    },
    {
      slug: 'clinic-mio',
      industry_type: 'clinic',
      page_url: 'https://kamf.aidodo.kr/clinic/mio/',
      llms_url: 'https://kamf.aidodo.kr/clinic/mio/llms.txt',
      verified: false,
      search_link: false,
      names: ['미오의원']
    },
    {
      slug: 'clinic-hair',
      industry_type: 'clinic',
      page_url: 'https://kamf.aidodo.kr/clinic/hair-demo/',
      verified: false,
      search_link: false,
      names: ['그루모의원']
    },
    {
      slug: 'clinic-vet',
      industry_type: 'vet',
      page_url: 'https://kamf.aidodo.kr/clinic/vet/',
      verified: false,
      search_link: false,
      names: ['고대영동물병원']
    }
  ],
  /* 전용 페이지 ☰ 서랍의 「사장님 메뉴」 — 로그인 상태에서만 노출된다(kamf-sector-drawer.js).
     href 템플릿: {page_url} · {llms_url} · {store_key} · {slug} */
  owner_menu: {
    general_corp: [
      { ico: '📊', label: ['CS·견적 현황', 'CS & quote status', 'Tình hình CS · báo giá', 'CS・見積の状況', 'CS・報價現況'], href: '#ownerDash' },
      { ico: '💰', label: ['품목·단가 관리', 'Items & price list', 'Quản lý hạng mục · đơn giá', '品目・単価の管理', '品項・單價管理'], href: '#ownerCost' },
      { ico: '📈', label: ['영업 5축 파이프라인 (CS→견적→승인)', 'Sales 5-axis pipeline (CS→quote→approval)', 'Pipeline bán hàng 5 trục (CS→báo giá→duyệt)', '営業5軸パイプライン（CS→見積→承認）', '銷售5軸管線（CS→報價→核准）'], href: '#sales5' },
      { ico: '📨', label: ['제품·도입 문의(B2B)', 'Product & adoption inquiries (B2B)', 'Yêu cầu sản phẩm & triển khai (B2B)', '製品・導入の問い合わせ（B2B）', '產品與導入詢問（B2B）'], href: '/?mode=owner&stay=1#reserve' },
      { ico: '🤖', label: ['24시간 AI CS', '24/7 AI customer service', 'CS AI 24/7', '24時間AI顧客対応', '24小時 AI 客服'], href: '/?mode=owner&stay=1#ai' },
      { ico: '🏢', label: ['기업 쇼케이스', 'Company showcase', 'Hồ sơ doanh nghiệp', '企業ショーケース', '企業展示頁'], href: '/?mode=owner&stay=1#edit' },
      { ico: '🪪', label: ['판크 AI 명함', 'PANC AI card', 'Danh thiếp PANC', 'PANC AI名刺', 'PANC AI 名片'], href: 'https://panc.krsys.net/c/cmxof91sm00bkds6z0x65ytl7', ext: true },
      { ico: '📄', label: ['AI 검색이 읽는 내 기업 정보', 'What AI search reads', 'Thông tin AI đọc', 'AI検索が読む情報', 'AI 搜尋讀取的資訊'], href: '{llms_url}', ext: true },
      { ico: '🏠', label: ['내 기업 페이지 보기', 'Open my company page', 'Mở trang doanh nghiệp', '企業ページを開く', '開啟我的企業頁面'], href: '{page_url}' },
      { ico: '💬', label: ['AI 고객센터 열기', 'Open AI help desk', 'Mở tổng đài AI', 'AI窓口を開く', '開啟 AI 客服'], href: 'https://cs.aidodo.kr/?site=kamf', ext: true }
    ],
    interior: [
      { ico: '💰', label: ['단가표·가격 세팅', 'Price settings', 'Cài đặt đơn giá', '単価表・価格設定', '單價表・價格設定'], href: '/?mode=owner&stay=1&store_key={store_key}#dwprice' },
      { ico: '🖼️', label: ['시공 사진·영상 관리', 'Project photos & video', 'Quản lý ảnh · video công trình', '施工写真・動画の管理', '施工照片・影片管理'], href: '/?mode=owner&stay=1&store_key={store_key}#dwmedia' },
      { ico: '📅', label: ['손님 견적·문의 보기', 'Guest quotes & inquiries', 'Xem yêu cầu báo giá · hỏi đáp', 'お客様の見積・問い合わせを見る', '查看客人估價與詢問'], href: '/?mode=owner&stay=1&store_key={store_key}#reserve' },
      { ico: '🏠', label: ['공개 페이지 보기', 'Open public page', 'Mở trang công khai', '公開ページを開く', '開啟公開頁面'], href: '{page_url}' },
      { ico: '📄', label: ['AI 검색이 읽는 내 기업 안내', 'What AI search reads (llms)', 'Thông tin AI đọc (llms)', 'AI検索が読む案内 (llms)', 'AI 搜尋讀取的資訊 (llms)'], href: '{llms_url}', ext: true }
    ],
    clinic: [
      { key: 'aic', ico: '🤖', label: ['24시간 AI CS', '24/7 AI customer service', 'CS AI 24/7', '24時間AI顧客対応', '24小時 AI 客服'], href: '#clinicOwnerAi' },
      { key: 'dash', ico: '📊', label: ['CS·예약 현황', 'CS & booking status', 'Tình hình CS · đặt lịch', 'CS・予約の状況', 'CS・預約現況'], href: '#clinicOwnerDash' },
      { key: 'price', ico: '💰', label: ['시술 항목·단가 관리', 'Treatments & price list', 'Quản lý hạng mục · đơn giá điều trị', '施術項目・単価の管理', '療程項目・單價管理'], href: '#clinicOwnerPrices' },
      { key: 'booking', ico: '📅', label: ['진료·상담 예약', 'Appointments & consults', 'Đặt lịch khám · tư vấn', '診療・相談予約', '門診與諮詢預約'], href: '#clinicOwnerDash' },
      { key: 'lang', ico: '🌐', label: ['다국어 코디', 'Multilingual coordination', 'Điều phối đa ngôn ngữ', '多言語コーディネート', '多語言協調'], href: '#clinicOwnerLang' },
      { key: 'refund', ico: '🧾', label: ['환급 기준·기록', 'Refund policy & records', 'Chính sách hoàn tiền & hồ sơ', '還付基準・記録', '退稅標準與紀錄'], href: '#clinicOwnerRefund' },
      { key: 'page', ico: '🏠', label: ['공개 페이지 보기', 'Open public page', 'Mở trang công khai', '公開ページを開く', '開啟公開頁面'], href: '{page_url}' },
      { key: 'cs', ico: '💬', label: ['AI 고객센터 열기', 'Open AI help desk', 'Mở tổng đài AI', 'AI窓口を開く', '開啟 AI 客服'], href: 'https://cs.aidodo.kr/?site=kamf', ext: true }
    ],
    smb: [
      { ico: '🍽️', label: ['메뉴판·가격 세팅', 'Menu & prices', 'Thực đơn · giá', 'メニュー表・価格設定', '菜單・價格設定'], href: '/?mode=owner&stay=1&store_key={store_key}#edit' },
      { ico: '📅', label: ['손님 예약·테이블 보기', 'Guest bookings & tables', 'Xem đặt chỗ · bàn', 'お客様の予約・テーブルを見る', '查看客人預約與桌位'], href: '/?mode=owner&stay=1&store_key={store_key}#reserve' },
      { ico: '🧺', label: ['사전 주문(픽업) · 주문 관리', 'Pre-orders (pickup)', 'Đặt trước (nhận tại quán)', '事前注文（受取）・注文管理', '預購（取貨）・訂單管理'], href: '/?mode=owner&stay=1&store_key={store_key}#preorder' },
      { ico: '📋', label: ['사업장 행정', 'Business admin', 'Hành chính cơ sở', '事業場の行政', '營業場行政'], href: '/?mode=owner&stay=1&store_key={store_key}#smbadmin' },
      { ico: '🕒', label: ['영업시간·휴무 관리', 'Hours & closed days', 'Giờ mở cửa · ngày nghỉ', '営業時間・定休日の管理', '營業時間與公休管理'], href: '/?mode=owner&stay=1&store_key={store_key}#edit' },
      { ico: '⭐', label: ['리뷰·쿠폰 관리', 'Reviews & coupons', 'Đánh giá · mã giảm giá', 'レビュー・クーポン管理', '評論與優惠券管理'], href: '/?mode=owner&stay=1&store_key={store_key}#reviews' },
      { ico: '🤖', label: ['24시간 AI 응대', '24/7 AI customer replies', 'AI trả lời khách 24/7', '24時間AI応答', '24小時 AI 回應'], href: '/?mode=owner&stay=1&store_key={store_key}#ai' },
      { ico: '🏠', label: ['공개 페이지 보기', 'Open public page', 'Mở trang công khai', '公開ページを開く', '開啟公開頁面'], href: '{page_url}' }
    ],
    vet: [
      { ico: '📅', label: ['진료 예약', 'Appointment booking', 'Đặt lịch khám', '診療予約', '門診預約'], href: '/?mode=owner&stay=1#reserve' },
      { ico: '💉', label: ['예방접종/심장사상충 리콜', 'Vaccine & heartworm recall', 'Nhắc lịch tiêm phòng & giun tim', '予防接種・フィラリアのリコール', '疫苗與心絲蟲回診提醒'], href: '/?mode=owner&stay=1#crm' },
      { ico: '🌙', label: ['야간/응급 안내', 'Night & emergency info', 'Thông tin cấp cứu & ban đêm', '夜間・救急の案内', '夜間與急診資訊'], href: '/?mode=owner&stay=1#intake' },
      { ico: '🏠', label: ['공개 페이지 보기', 'Open public page', 'Mở trang công khai', '公開ページを開く', '開啟公開頁面'], href: '{page_url}' }
    ]
  }
};

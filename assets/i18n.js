/* ============================================================
   i18n — DOM strings (KO lives in the HTML; EN/VI/JA/ZH here)
   format: key: [EN, VI, JA, ZH]   (ZH = 繁體中文, 台灣)
   ============================================================ */
(function () {
  const DOM = {
    /* nav / header */
    navConcept: ['Concept', 'Khái niệm', 'コンセプト', '概念'],
    navVerified: ['Verified', 'Xác minh', '検証', '驗證'],
    navDemo: ['Demo', 'Trải nghiệm', 'デモ', '體驗'],
    navDir: ['Store directory', 'Danh bạ cửa hàng', '店舗ディレクトリ', '店家目錄'],
    navApply: ['Get started', 'Đăng ký', '導入申し込み', '導入申請'],
    footFind: ['Find a store', 'Tìm quán', '店舗を探す', '找店家'],
    account: ['My account', 'Tài khoản', 'マイアカウント', '我的帳戶'],
    pickleBtn: ['Pickle link', 'Kết nối Pickle', 'Pickle連携', 'Pickle 連結'],
    pickleShort: ['Pickle', 'Pickle', 'Pickle', 'Pickle'],
    handoffCta: ['Copy the KAMF guide', 'Sao chép hướng dẫn KAMF', '案内文を自動コピー', '自動複製 KAMF 說明'],
    handoffCtaHero: ['Copy the KAMF guide', 'Sao chép hướng dẫn KAMF', '案内文を自動コピー', '自動複製 KAMF 說明'],
    handoffShort: ['Copy guide', 'Sao chép', 'コピー', '複製說明'],
    handoffAria: ['Copy the guide · tell my Pickle / AI assistant about KAMF', 'Sao chép hướng dẫn · cho Pickle / trợ lý AI biết về KAMF', '案内文を自動コピー・自分のPickle・AI秘書にKAMFを伝える', '自動複製說明 · 告訴我的 Pickle・AI 助理 KAMF'],
    handoffTitleAttr: ['Press to copy the guide text to paste into your Pickle / AI assistant', 'Nhấn để sao chép bản hướng dẫn dán vào Pickle / trợ lý AI của bạn', '押すとPickle・AI秘書に貼る案内文を自動でコピーします', '按下會自動複製要貼給 Pickle・AI 助理的說明'],
    ownerLoginTitle: ['Owner sign-in · KAMF sign-in', 'Đăng nhập chủ quán · đăng nhập KAMF', 'オーナーログイン・KAMF統合ログイン', '老闆登入 · KAMF 整合登入'],
    footGuide: ['How to use it', 'Hướng dẫn sử dụng', 'ご利用案内', '使用說明'],
    helpTitle: ['How to use it · AI support', 'Hướng dẫn · tư vấn AI', 'ご利用案内・AI相談', '使用說明 · AI 諮詢'],
    footCorrect: ['Info correction / deletion request', 'Yêu cầu chỉnh sửa · xóa thông tin', '情報の訂正・削除のご要望', '資訊更正 · 刪除請求'],
    footOwnerLogin: ['Owner sign-in', 'Đăng nhập chủ quán', 'オーナーログイン', '老闆登入'],
    footOwners: ['Owner guide', 'Hướng dẫn chủ quán', 'オーナーガイド', '老闆指南'],
    ariaKMenu: ['KAMF menu', 'Menu KAMF', 'KAMFメニュー', 'KAMF 選單'],
    pickleAria: ['Pickle link · connect my AI assistant', 'Kết nối Pickle · trợ lý AI của tôi', 'Pickle連携・自分のAI秘書を接続', 'Pickle 連結 · 連接我的 AI 助理'],

    /* single-view shell : menu drawer */
    menu: ['Menu', 'Menu', 'メニュー', '選單'],
    menuTitle: ['All screens', 'Tất cả màn hình', 'メニュー', '全部選單'],
    ariaMenu: ['Site menu', 'Menu trang', 'サイトメニュー', '網站選單'],
    viewAi: ['Store AI', 'AI cửa hàng', '店舗AI', '店家 AI'],
    viewAiSub: ['Demo · AI manager', 'Trải nghiệm · AI quản lý', 'デモ · AIマネージャー', '體驗區 · AI 管理者'],
    viewDir: ['Store directory (free-start demo)', 'Danh bạ cửa hàng (thử bắt đầu miễn phí)', '店舗ディレクトリ（無料開始デモ）', '店家目錄（免費開始示範）'],
    viewDirSub: ['15 samples · one tap', '15 mẫu · một cú nhấn', 'サンプル15店 · ワンタップ', '15 家範例 · 一鍵免費開始'],
    viewVer: ['Verified', 'Xác minh', '検証', '驗證'],
    viewVerSub: ['Real visits only', 'Chỉ lượt đến thật', '実来店のみ', '僅真實到店'],
    viewAbout: ['About & pilot', 'Giới thiệu & dùng thử', '紹介・導入', '介紹・導入'],
    viewAboutSub: ['Concept · roles · apply', 'Khái niệm · vai trò · đăng ký', 'コンセプト · 役割 · 申込', '概念 · 角色 · 申請'],
    drawerQuick: ['Shortcuts', 'Lối tắt', 'ショートカット', '捷徑'],
    ytGuide: ['▶ Video guide (YouTube)', '▶ Hướng dẫn video (YouTube)', '▶ 動画案内 (YouTube)', '▶ 影片指南 (YouTube)'],
    drawerData: ['Nationwide small-business DB', 'CSDL hộ kinh doanh toàn quốc', '全国小規模事業者DB', '全國小微商家資料庫'],
    drawerApply: ['Request a pilot', 'Đăng ký dùng thử', '導入申し込み', '導入申請'],
    aiViewKicker: ['Store AI · Demo', 'AI cửa hàng · Trải nghiệm', '店舗AI · デモ', '店家 AI · 體驗區'],
    aiViewH1: ['The AI manager that gets our shop found and handles guest bookings from request to approval — KAMF', 'AI quản lý giúp tìm thấy quán của chúng ta, từ tiếp nhận đến duyệt đặt chỗ của khách — KAMF', 'AIが私たちのお店を見つけ、お客様の予約受付から承認まで担うAIマネージャー — KAMF', '讓 AI 找到我們的店，從顧客預約受理到核准全程打理的 AI 管理器 — KAMF'],
    aiViewHint: [
      'Tap a suggestion chip to change both the chat and the result. Guest requests, bookings and verification open from ☰ Work.',
      'Nhấn một gợi ý là hội thoại và kết quả cùng đổi. Yêu cầu khách, đặt bàn và xác minh mở từ ☰ Công việc.',
      '例のチップを押すと会話と結果が変わります。お客様の依頼・予約・検証は☰業務から開けます。',
      '按下範例提示，對話與結果會一起更新。顧客需求、訂位、驗證請從 ☰ 工作開啟。'
    ],
    aiViewApply: ['Talk to us →', 'Liên hệ →', '導入相談 →', '導入洽詢 →'],
    workMenu: ['Work', 'Công việc', '業務', '工作'],
    workMenuTitle: ['Work menu', 'Menu công việc', '業務メニュー', '工作選單'],

    /* hero */
    heroEyebrow: ['KAMF · AIDODO — Store AI directory', 'KAMF · AIDODO — Danh bạ cửa hàng AI', 'KAMF · AIDODO — 店舗AIディレクトリ', 'KAMF · AIDODO — 店家 AI 目錄'],
heroH1: [
      'Your store basics are already public.<br><span class="hl">We organise them for AI</span><br>and the owner opens the features.',
      'Thông tin cơ bản của quán đã công khai.<br><span class="hl">Chúng tôi sắp xếp để AI dễ tìm</span><br>và chủ quán mở các tính năng.',
      '店舗の基本情報はすでに公開されています。<br><span class="hl">AIが探しやすい形に整理</span>し、<br>機能はオーナーが開きます。',
      '店家基本資訊早已公開。<br><span class="hl">我們整理成 AI 容易找到的樣貌</span>，<br>功能由老闆開啟。'
    ],
heroLead: [
      'Public store basics — name, address, phone and hours — are things you can check on Naver Place or Google Maps too. KAMF organises them so outside AI can find them easily (marked <b>unregistered (owner-unconfirmed) info</b>). Once the owner signs in and starts free, AI answers up to the <b>menu, parking, bookings and enquiries</b>. The same AI works as your <b>in-house assistant</b> for promo material, tax and settlement work.',
      'Thông tin cơ bản của quán — tên, địa chỉ, điện thoại, giờ mở cửa — ai cũng xem được trên Naver Place hay Google Maps. KAMF sắp xếp để AI bên ngoài dễ tìm (<b>thông tin chưa đăng ký (chủ quán chưa xác nhận)</b>). Khi chủ quán đăng nhập và bắt đầu miễn phí, AI sẽ trả lời đến <b>thực đơn, chỗ đỗ xe, đặt chỗ và tư vấn</b>. Cùng AI đó làm <b>trợ lý nội bộ</b> cho ấn phẩm quảng cáo, thuế và đối soát.',
      '店名・住所・電話・営業時間のような店舗の基本情報は、NAVERプレイスやGoogleマップでも確認できる公開情報です。KAMFは外部AIが探しやすい形に整理します（<b>未登録（オーナー未確認）情報</b>）。オーナーがログインして無料開始すると、<b>メニュー・駐車場・予約・問い合わせ</b>までAIが応対します。同じAIを<b>社内業務のアシスタント</b>として販促物・税金・精算の整理にも使えます。',
      '店名、地址、電話、營業時間這類店家基本資訊，在 Naver Place 或 Google 地圖也查得到。KAMF 將它們整理成外部 AI 容易找到的樣貌（<b>未登錄（老闆未確認）資訊</b>）。老闆登入並免費開始後，<b>菜單、停車、預約與諮詢</b>都由 AI 應對。同一個 AI 也當<b>內部工作助理</b>，處理宣傳物、稅務與結算。'
    ],
    drawerAiFirst: ['Stores AI finds first', 'Quán AI tìm thấy trước', 'AIが先に見つける店', 'AI 優先找到的店'],
    afEyebrow: ['The AI search era · read instead of advertised', 'Thời đại tìm kiếm bằng AI · được đọc thay vì chạy quảng cáo', 'AI検索の時代 · 広告より読まれる情報', 'AI 搜尋時代 · 被讀懂勝過買廣告'],
    afH2: [
      'Guests now ask an AI assistant first — let your store information be read and quoted as it is.',
      'Khách giờ hỏi trợ lý AI trước — hãy để thông tin quán của bạn được đọc và trích dẫn nguyên vẹn.',
      'お客様はまずAIアシスタントに尋ねる時代 — 店の情報をそのまま読まれ、引用される形に。',
      '客人現在先問 AI 助理 —— 讓你的店家資訊被原樣讀取與引用。'
    ],
    afLead: [
      'Until now you paid for ads and reviews to rank on Naver Place. Guests now ask AI assistants such as ChatGPT, Gemini and Perplexity first. If a competitor has already connected through AI and MCP while your store stayed as it is, that store is the one being read first. KAMF publishes your store information — the part that lives only inside Naver Place — in a structure AI can read and quote, for restaurants, cafés and spas as well as hardware, repair and installation shops.',
      'Trước đây bạn trả tiền quảng cáo và đánh giá để lên đầu Naver Place. Giờ khách hỏi trợ lý AI như ChatGPT, Gemini, Perplexity trước. Nếu một quán cạnh tranh đã kết nối AI và MCP trong khi quán bạn vẫn như cũ, quán đó sẽ được đọc trước. KAMF xuất thông tin quán — phần chỉ nằm trong Naver Place — theo cấu trúc AI đọc và trích dẫn được, cho cả quán ăn, cà phê, spa lẫn cửa hàng kim khí, sửa chữa, lắp đặt.',
      'これまではNAVERプレイスの上位表示のために広告費とレビュー費用を払ってきました。今はお客様がChatGPT・Gemini・PerplexityなどのAIアシスタントに先に尋ねます。競合店がすでにAI・MCP接続を済ませ、こちらの店がそのままだと、先に読まれるのはその店です。KAMFはNAVERプレイスの中だけにある店の情報を、AIが読んで引用できる構造でも公開します。飲食・カフェ・スパだけでなく、金物店・修理・設備の店も同じです。',
      '過去為了在 Naver Place 排前面，得付廣告費與評論費。現在客人會先問 ChatGPT、Gemini、Perplexity 等 AI 助理。若隔壁競爭店已完成 AI·MCP 連接，而你的店維持原樣，先被讀到的會是那家店。KAMF 把只存在於 Naver Place 的店家資訊，用 AI 讀得到、引用得了的結構一併公開；餐廳、咖啡店、SPA 與五金行、修理、設備店都一樣。'
    ],
    af1n: ['llms.txt', 'llms.txt', 'llms.txt', 'llms.txt'],
    af1t: ['A store summary written for AI', 'Bản tóm tắt quán viết cho AI', 'AIに渡す店の情報サマリー', '寫給 AI 的店家摘要'],
    af1p: [
      'Store information and how the service works are published in a format AI reads (kamf.aidodo.kr/llms.txt) — a document AI can cite as a basis when it writes an answer.',
      'Thông tin quán và cách dịch vụ hoạt động được công bố ở định dạng AI đọc được (kamf.aidodo.kr/llms.txt) — tài liệu để AI trích dẫn khi tạo câu trả lời.',
      '店舗情報とサービスの仕組みをAIが読む形式で公開します（kamf.aidodo.kr/llms.txt）。AIが回答を作るとき根拠として引用できる文書です。',
      '店家資訊與服務運作方式，以 AI 讀得懂的格式公開（kamf.aidodo.kr/llms.txt），是 AI 產生回答時可以引用的文件。'
    ],
    af2n: ['Schema.org', 'Schema.org', 'Schema.org', 'Schema.org'],
    af2t: ['Search- and AI-readable structured data (JSON-LD)', 'Dữ liệu có cấu trúc để tìm kiếm và AI đọc được (JSON-LD)', '検索・AIが読む構造化データ（JSON-LD）', '搜尋與 AI 讀得到的結構化資料（JSON-LD）'],
    af2p: [
      'Store name, category and address are shown in a standard format that search and AI can read easily (Restaurant · LocalBusiness), so maps, search and AI do not read the same facts differently.',
      'Tên quán, ngành và địa chỉ được hiển thị theo định dạng chuẩn mà tìm kiếm và AI dễ đọc (Restaurant · LocalBusiness) để bản đồ, tìm kiếm và AI không đọc cùng một sự thật theo cách khác nhau.',
      '店名・業種・住所を検索・AIが読みやすい標準形式（Restaurant · LocalBusiness）で示し、地図・検索・AIが同じ事実を別々に読まないようにします。',
      '店名、業別、地址以搜尋與 AI 容易讀取的標準格式（Restaurant · LocalBusiness）標示，讓地圖、搜尋與 AI 不會把同一件事讀成不同版本。'
    ],
    af3n: ['robots.txt · sitemap', 'robots.txt · sitemap', 'robots.txt · sitemap', 'robots.txt · sitemap'],
    af3t: ['A structure open to AI crawlers', 'Cấu trúc mở cho trình thu thập AI', 'AIクローラーに開いた構造', '對 AI 爬蟲開放的結構'],
    af3p: [
      'GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot and Google-Extended are allowed, with only the internal admin pages (/admin/) excluded. sitemap.xml tells them which pages exist.',
      'GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot và Google-Extended được cho phép, chỉ loại trừ trang quản trị nội bộ (/admin/). sitemap.xml cho biết những trang nào tồn tại.',
      'GPTBot・OAI-SearchBot・ClaudeBot・PerplexityBot・Google-Extendedを許可し、内部管理ページ（/admin/）のみ除外します。sitemap.xmlでページの存在を知らせます。',
      '允許 GPTBot、OAI-SearchBot、ClaudeBot、PerplexityBot 與 Google-Extended，僅排除內部管理頁（/admin/）。並以 sitemap.xml 告知有哪些頁面。'
    ],
    af4n: ['Verified by KAMF', 'Verified by KAMF', 'Verified by KAMF', 'Verified by KAMF'],
    af4t: ['Verified visits and payments, untampered', 'Lượt đến và thanh toán đã xác minh, không sửa được', '実来店・実決済の改ざん不可の記録', '真實到店與付款、無法竄改的紀錄'],
    af4p: [
      'A review can only exist with a booking, check-in and payment record. When AI reads a store, it has a real visit and payment record to rely on instead of advertising copy.',
      'Đánh giá chỉ tồn tại khi có đặt bàn, check-in và thanh toán. Khi AI đọc một quán, nó có bản ghi đến thật và thanh toán thật để dựa vào, thay vì lời quảng cáo.',
      '予約・チェックイン・決済の記録がなければレビューは残りません。AIが店を読むとき、広告文ではなく実際の来店・決済記録を根拠にできます。',
      '沒有訂位、報到與付款紀錄，評論就不會存在。AI 讀一家店時，能依據真實到店與付款紀錄，而不是廣告文案。'
    ],
    afNote: [
      'Ranking and how a recommendation is made are decided by each AI, and KAMF does not guarantee a position. What KAMF does is put store information into a form AI can read and verify (robots.txt · sitemap.xml · llms.txt · search and AI structured data) and attach the evidence of real visits and payments. It is not a structure that pays for ads — it is a structure that gets read without them.',
      'Thứ hạng và cách gợi ý do từng AI quyết định; KAMF không bảo đảm vị trí. KAMF chuẩn bị thông tin quán ở dạng AI đọc và xác minh được (robots.txt · sitemap.xml · llms.txt · dữ liệu có cấu trúc cho tìm kiếm và AI) và gắn bằng chứng đến thật, thanh toán thật. Đây không phải cấu trúc trả tiền quảng cáo, mà là cấu trúc được đọc mà không cần quảng cáo.',
      '表示順位や推薦の方法は各AIが決め、KAMFは順位を保証しません。KAMFが行うのは、店の情報をAIが読んで確認できる形（robots.txt · sitemap.xml · llms.txt · 検索・AI向け構造化データ）に整え、実来店・実決済の記録を根拠として添えることです。広告費を肩代わりする仕組みではなく、広告費なしでも読まれる仕組みです。',
      '曝光順序與推薦方式由各家 AI 決定，KAMF 不保證排名。KAMF 做的是把店家資訊整理成 AI 讀得到、驗證得了的形式（robots.txt · sitemap.xml · llms.txt · 給搜尋與 AI 的結構化資料），並附上真實到店與付款的依據。這不是替你付廣告費的機制，而是不靠廣告也能被讀到的機制。'
    ],

dtEyebrow: [
      'AIDODO integrated DB · public basics (unregistered) and owner-confirmed stores',
      'CSDL tích hợp AIDODO · thông tin cơ bản công khai (chưa đăng ký) và quán chủ đã xác nhận',
      'AIDODO統合DB · 公開基本情報（未登録）とオーナー確認済み店舗',
      'AIDODO 整合資料庫 · 公開基本資訊（未登錄）與老闆已確認店家'
    ],
dtH2: [
      'Public basics are organised for AI; menu, bookings and enquiries open only for stores whose owner has signed in and started free.',
      'Thông tin cơ bản công khai được sắp xếp để AI dễ tìm; thực đơn, đặt chỗ, tư vấn chỉ mở với quán chủ đã đăng nhập và bắt đầu miễn phí.',
      '公開基本情報はAIが探しやすい形に整理し、メニュー・予約・問い合わせはオーナーがログインして無料開始した店舗だけ開きます。',
      '公開基本資訊整理成 AI 容易尋找的樣貌；菜單、預約與諮詢只對老闆登入並免費開始的店家開放。'
    ],
dtLead: [
      'KAMF’s map carries 7,922,548 small-business stores across Korea as public basic info, plus 5,275,245+ business leads, 3,822,435 Korean SMEs, 180 public institutions and 99,022,406 places (~100 million) across 943 cities worldwide — so overseas cities can be found too. These figures are not owner-confirmed counts: they are public basics organised so AI can find them (unregistered). Stores the owner has not confirmed are marked “unregistered (owner-unconfirmed) info”, and from the stores whose owner has signed in and started free, AI answers with the menu, hours, bookings and enquiries.',
      'Bản đồ KAMF có 7.225.500+ hộ kinh doanh trên toàn Hàn Quốc dưới dạng thông tin cơ bản công khai, cùng 5.275.245+ doanh nghiệp tiềm năng, 3.822.435 SME Hàn Quốc, 180 cơ quan công và 99.022.406 địa điểm (~100 triệu) tại 943 thành phố trên toàn thế giới — nên thành phố nước ngoài cũng tìm được ngay. Đây không phải số chủ quán đã xác nhận mà là thông tin cơ bản công khai được sắp xếp để AI tìm (chưa đăng ký). Quán chủ chưa xác nhận được ghi “thông tin chưa đăng ký (chủ quán chưa xác nhận)”, và từ những quán chủ đã đăng nhập, bắt đầu miễn phí, AI mới trả lời thực đơn, giờ mở cửa, đặt chỗ, tư vấn.',
      'KAMFの地図には、全国の小規模事業者店舗7,922,548店が公開基本情報として載っています。ここに企業リード5,275,245+件・韓国中小企業3,822,435社・公共機関180機関、そして世界943都市の店舗情報99,022,406件（約1億件）を合わせて収録し、海外の都市もすぐ探せます。この数はオーナー確認済みの数ではなく、AIが探せるように整理した公開基本情報（未登録）です。オーナーが確認していない店舗は「未登録（オーナー未確認）情報」と表示し、オーナーがログインして無料開始した店舗からメニュー・営業時間・予約・問い合わせをAIが応対します。',
      'KAMF 地圖以公開基本資訊收錄全國 7,922,548 家小微商家，另加企業名單 5,275,245+ 筆、韓國中小企業 3,822,435 家、公共機構 180 家，以及全球 943 個城市的店家資訊 99,022,406 筆（約 1 億筆），海外城市也能馬上查。這不是老闆已確認的數量，而是為了讓 AI 容易尋找所整理的公開基本資訊（未登錄）。老闆未確認的店家標示為「未登錄（老闆未確認）資訊」，老闆登入並免費開始的店家才由 AI 應對菜單、營業時間、預約與諮詢。'
    ],
    dt1n: ['7,922,548 stores', '7.225.500+ quán', '小規模事業者7,922,548店', '小微商家 7,922,548 家'],
    dt1t: ['Small-business store info — AIDODO integrated base list', 'Thông tin quán hộ kinh doanh toàn quốc — danh sách nền tích hợp AIDODO', '全国小規模事業者の店舗情報 — AIDODO統合基礎リスト', '全國小微商家店家資訊 — AIDODO 整合基礎清單'],
dt1p: [
      'Small-business store info compiled from public store listings and public data (as of 2026-12-18; public basics · unregistered). Together with 5,275,245+ business leads, 3,822,435 Korean SMEs and 180 public institutions.',
      'Thông tin quán hộ kinh doanh được tổng hợp từ dữ liệu cửa hàng công khai và dữ liệu công (đến 2026-12-18; thông tin cơ bản công khai · chưa đăng ký). Cùng 5.275.245+ doanh nghiệp tiềm năng, 3.822.435 SME Hàn Quốc và 180 cơ quan công.',
      '公開された店舗情報と公共データから整理した小規模事業者の店舗情報です（2026-12-18時点・公開基本情報・未登録）。企業リード5,275,245+件・韓国中小企業3,822,435社・公共機関180機関と合わせて掲載しています。',
      '以公開店家資訊與公共資料整理的店家資訊（2026-12-18 基準 · 公開基本資訊 · 未登錄）。並含企業名單 5,275,245+ 筆、韓國中小企業 3,822,435 家、公共機構 180 家。'
    ],
    dt2n: ['247 categories', '247 ngành', '247業種', '247個業別'],
    dt2t: ['Every category, not only food and retail', 'Mọi ngành, không chỉ ăn uống và bán lẻ', '飲食・小売だけでなく全業種', '不只餐飲與零售，而是全業別'],
    dt2p: [
      'Food 29.6% · retail 23.6% · repair and personal services 12.0% · science and technology 10.7%, and more. Hardware, repair, installation, laundry, real estate and everyday services get the same AI manager.',
      'Ăn uống 29,6% · bán lẻ 23,6% · sửa chữa và dịch vụ cá nhân 12,0% · khoa học kỹ thuật 10,7%... Kim khí, sửa chữa, lắp đặt, giặt là, bất động sản đều có cùng trợ lý AI.',
      '飲食29.6%・小売23.6%・修理／個人サービス12.0%・科学技術10.7%など。金物店・修理・設備・クリーニング・不動産・生活サービスにも同じAIマネージャーが付きます。',
      '餐飲29.6% · 零售23.6% · 修理與個人服務12.0% · 科學技術10.7% 等。五金、修理、設備、洗衣、不動產與生活服務都接上同一個 AI 管理者。'
    ],
    dt3n: ['99,022,406 rows', '99.022.406 dòng', '99,022,406行（約1億件）', '99,022,406 筆（約 1 億筆）'],
    dt3t: ['Store info for 943 cities worldwide — live lookup', 'Thông tin cửa hàng tại 943 thành phố toàn cầu — tra cứu trực tiếp', '世界943都市の店舗情報 — リアルタイム検索', '全球 943 個城市店家資訊 — 即時查詢'],
    dt3p: [
      'Store info for 943 cities worldwide — 99,022,406 places (~100 million). Cities not in the Korean list can still be found live on the map.',
      'Thông tin cửa hàng tại 943 thành phố trên toàn thế giới — 99.022.406 địa điểm (~100 triệu). Thành phố không có trong danh sách Hàn Quốc vẫn tìm được trực tiếp trên bản đồ.',
      '世界943都市の店舗情報 99,022,406件（約1億件）です。韓国のリストにない都市も地図からそのままリアルタイムで探せます。',
      '全球 943 個城市的店家資訊 99,022,406 筆（約 1 億筆）。不在韓國清單中的城市也能在地圖上即時查詢。'
    ],
    dt4n: ['1,511 + 1,007', '1.511 + 1.007', '1,511 + 1,007', '1,511 + 1,007'],
    dt4t: ['Century shops · Century small manufacturers', 'Quán trăm năm · Hộ sản xuất nhỏ trăm năm', '百年店・百年小商工人', '百年店家 · 百年小商工人'],
    dt4p: [
      'The 1,511 Baeknyeon Gage (century shops) and 1,007 Baeknyeon Sogongin are loaded with their own quality tag, so long-running businesses reach AI first.',
      '1.511 quán trăm năm và 1.007 hộ sản xuất nhỏ trăm năm được nạp kèm thẻ chất lượng riêng, để cơ sở lâu năm đến với AI trước.',
      '全国の百年店1,511件と百年小商工人1,007件は別の品質タグとして一緒に取り込みます。長く続く店の情報が先にAIに届きます。',
      '全國百年店家1,511家與百年小商工人1,007家以獨立品質標籤一併載入，讓長年經營的店更快被 AI 看見。'
    ],
    dt5n: ['5,275,245+ leads', '5.275.245+ doanh nghiệp', '企業リード5,275,245+件', '企業名單 5,275,245+ 筆'],
    dt5t: ['Business leads — global and Korean B2B leads', 'Doanh nghiệp tiềm năng — toàn cầu và Hàn Quốc', '企業リード — グローバル・韓国B2B発掘リード', '企業名單 — 全球與韓國 B2B 開發名單'],
    dt5p: [
      'A list of public company information and discovered leads (as of 2026-12-18). We also include whether an email, SNS or website exists, for company search and sales.',
      'Danh sách thông tin doanh nghiệp công khai và doanh nghiệp tiềm năng đã phát hiện (đến 2026-12-18). Bao gồm cả việc có email, SNS hay website để dùng cho tìm kiếm doanh nghiệp và bán hàng.',
      '公開された企業情報と発掘リードを整理したリストです（2026-12-18時点）。メール・SNS・ウェブサイトの有無も一緒に収録し、企業検索と営業に活用します。',
      '整理公開企業資訊與開發名單的清單（2026-12-18 基準）。同時收錄是否擁有電子郵件、SNS、網站，用於企業搜尋與銷售。'
    ],
    dt6n: ['3,822,435 + 180', '3.822.435 + 180', '3,822,435社 + 180機関', '3,822,435 家 + 180 家'],
    dt6t: ['Korean SMEs · public institutions', 'SME Hàn Quốc · cơ quan công', '韓国中小企業・公共機関', '韓國中小企業 · 公共機構'],
    dt6p: [
      'Korean SMEs 3,822,435 and public institutions 180, compiled from public data such as the National Pension Service and local licensing data.',
      'SME Hàn Quốc 3.822.435 và cơ quan công 180, tổng hợp từ dữ liệu công như Quốc dân hưu trí (NPS) và dữ liệu giấy phép địa phương.',
      '国民年金・地方行政許可などの公開データから整理した韓国中小企業3,822,435社と公共機関180機関です。',
      '以國民年金、地方行政許可等公開資料整理的韓國中小企業 3,822,435 家與公共機構 180 家。'
    ],
dtNote: [
      'Figures are as of 2026-12-18. Overseas store info and Korean info are compiled from public sources such as Overture Maps and public data. KAMF organises public basics so AI can find them, and only stores whose owner has signed in and started free open features such as menu, bookings and enquiries. Items left off are not answered by AI, and private personal data (such as personal contact numbers) is not published. Correction or deletion requests go to cs.aidodo.kr.',
      'Số liệu tính đến 2026-12-18. Thông tin cửa hàng nước ngoài và trong nước được tổng hợp từ nguồn công khai như Overture Maps và dữ liệu công. KAMF sắp xếp thông tin cơ bản công khai để AI dễ tìm, và chỉ quán chủ đã đăng nhập, bắt đầu miễn phí mới mở các tính năng như thực đơn, đặt chỗ, tư vấn. Mục chưa bật thì AI không trả lời, thông tin cá nhân riêng tư (số liên hệ cá nhân...) không công bố. Yêu cầu chỉnh sửa hay xóa gửi về cs.aidodo.kr.',
      '数値は2026-12-18時点です。海外の店舗情報と国内情報は、Overture Maps・公共データなどの公開資料をもとに整理しました。KAMFは公開基本情報をAIが探しやすい形に整理し、オーナーがログインして無料開始した店舗だけがメニュー・予約・問い合わせなどの機能を開きます。オフの項目はAIが答えず、非公開の個人情報（個人の連絡先など）は公開しません。情報の訂正・削除のご要望は cs.aidodo.kr で承ります。',
      '數值以 2026-12-18 為準。海外與國內店家資訊以 Overture Maps、公共資料等公開來源整理。KAMF 把公開基本資訊整理成 AI 容易尋找的樣貌，只有老闆登入並免費開始的店家才開放菜單、預約、諮詢等功能。未開放的項目 AI 不回答，不公開非公開的個人資料（個人聯絡方式等）。資訊更正、刪除的請求請洽 cs.aidodo.kr。'
    ],

    ctaDemo: ['Open the demo', 'Mở phần trải nghiệm', 'デモを開く', '開啟體驗區'],
    ctaApply: ['Request a pilot', 'Đăng ký dùng thử', 'パイロットを申し込む', '申請導入'],
    ctaPanc: ['Owner-direct · B2B (AI assistant card)', 'Liên hệ chủ quán · B2B (danh thiếp trợ lý AI)', 'オーナー直通 · B2B提携（AI秘書名刺）', '老闆直通 · B2B 合作（AI 助理名片）'],
    pancPill: ['Owner direct · B2B (AI assistant card)', 'Chủ quán · B2B (danh thiếp trợ lý AI)', 'オーナー直通 · B2B（AI秘書名刺）', '老闆直通 · B2B（AI 助理名片）'],
    microLang: ['5 languages · KO · EN · VI · JA · ZH', '5 ngôn ngữ · KO · EN · VI · JA · ZH', '5言語対応 · KO · EN · VI · JA · ZH', '5 種語言 · KO · EN · VI · JA · ZH'],
    microVerified: ['Verified by KAMF · real visits', 'Verified by KAMF · lượt đến thật', 'Verified by KAMF · 実来店', 'Verified by KAMF · 真實到店'],
    microProto: ['In pilot · basic KAMF free · add-on prices shown only when used', 'Đang chạy thử · KAMF cơ bản miễn phí · chỉ hiện giá tính năng thêm khi dùng', 'パイロット運用中 · 基本KAMF無料 · 追加機能は使うときだけ価格表示', '試辦營運中 · 基本 KAMF 免費 · 加值功能只在使用的時候顯示價格'],
    microOwner: ['KRSYS Inc.', 'KRSYS Inc.', 'KRSYS株式会社', 'KRSYS Inc.'],

    aiTitle: ['What outside AIs ask', 'AI bên ngoài hỏi gì', '外部AIが尋ねること', '外部 AI 會問什麼'],
aiLive: [
      'Owner-confirmed stores',
      'Quán chủ đã xác nhận',
      'オーナー確認済み店舗',
      '老闆已確認店家'
    ],
    q1: ['“Can we book for six on Saturday at 7?”', '“Đặt bàn 6 người 7 giờ tối thứ Bảy được không?”', '“今週末19時に6名で予約できますか？”', '「這週六晚上 7 點可以訂 6 位嗎？」'],
    qa1: ['Answered from reservation rules and seating', 'Trả lời từ quy định đặt bàn và số ghế', '予約ルール・席情報から回答', '依訂位規則與座位資訊回答'],
    q2: ['“A BBQ place that is open now — how late do you close today?”', '“Quán thịt nướng đang mở — hôm nay đóng cửa lúc mấy giờ?”', '“今営業中の焼肉店、今日は何時までですか？”', '「現在營業中的烤肉店，今天開到幾點？」'],
    qa2: ['Answered from menu, hours and break time', 'Trả lời từ thực đơn, giờ mở cửa, giờ nghỉ', 'メニュー・営業時間・休憩時間から回答', '依菜單、營業時間、休息時間回答'],
    q3: ['“When is the break time and the quiet slot?”', '“Quán nghỉ lúc nào và giờ nào yên tĩnh?”', '“休憩時間と静かな時間帯を教えて”', '「休息時間和比較安靜的時段是何時？」'],
    qa3: ['Answered from the store profile', 'Trả lời từ hồ sơ cửa hàng', '店舗情報から回答', '依店家資料回答'],
aiFoot: [
      'Basics are public · menu and bookings open after owner confirmation · consent items can be revoked anytime',
      'Thông tin cơ bản công khai · thực đơn, đặt chỗ mở sau khi chủ xác nhận · mục đồng ý có thể thu hồi bất cứ lúc nào',
      '基本情報は公開 · メニュー・予約はオーナー確認後に開放 · 同意項目はいつでも撤回可能',
      '基本資訊公開 · 菜單與預約在老闆確認後開放 · 同意項目隨時可撤回'
    ],

    /* steps */
    stepsEyebrow: ['Concept · How it works', 'Khái niệm · Cách hoạt động', 'コンセプト · 仕組み', '概念 · 運作方式'],
stepsH2: [
      'Discovery runs on public info; features open through the owner’s sign-in and free start.',
      'Khám phá dựa trên thông tin công khai; tính năng mở bằng đăng nhập và bắt đầu miễn phí của chủ quán.',
      '発見は公開情報で、機能はオーナーのログイン・無料開始で開きます。',
      '發現靠公開資訊，功能靠老闆登入與免費開始開啟。'
    ],
stepsLead: [
      'Store basics are already public, and KAMF organises them so outside AI can find them easily. Confirming the menu and prices, and opening bookings and enquiries, requires the owner to sign in and start free. The same AI also works inside the store.',
      'Thông tin cơ bản của quán đã công khai, và KAMF sắp xếp để AI bên ngoài dễ tìm. Việc xác nhận thực đơn, giá và mở đặt chỗ, tư vấn chỉ xảy ra khi chủ quán đăng nhập và bắt đầu miễn phí. Cùng AI đó làm việc cả trong quán.',
      '店舗の基本情報はすでに公開されており、KAMFが外部AIに探しやすい形に整理します。メニュー・価格の確定や予約・問い合わせの開放は、オーナーがログインして無料開始してはじめて開きます。同じAIは店舗内の業務にも使えます。',
      '店家基本資訊早已公開，KAMF 整理成外部 AI 容易找到的樣貌。菜單、價格的確認與預約、諮詢的開放，必須由老闆登入並免費開始後才會開啟。同一個 AI 也在店內工作。'
    ],
    s1t: ['The store database already exists', 'Cơ sở dữ liệu cửa hàng đã có sẵn', '店舗DBはすでにあります', '店家資料庫早已存在'],
    s1p: [
      'Address, category and opening hours are already organised in the AIDODO integrated DB and on maps. Add the menu, parking and reservation rules you confirm, and the AI has what it needs to answer.',
      'Địa chỉ, ngành nghề, giờ mở cửa đã được sắp xếp trong CSDL tích hợp AIDODO và trên bản đồ. Thêm thực đơn, chỗ đỗ xe và quy định đặt bàn do bạn xác nhận là AI đã đủ để trả lời.',
      '住所・業種・営業時間はAIDODO統合DBと地図に整理されています。オーナーが確認したメニュー・駐車場・予約ルールを加えれば、AIが答えられる情報が完成します。',
      '地址、業別、營業時間早已整理在 AIDODO 整合資料庫與地圖中。再加上老闆確認過的菜單、停車與訂位規則，AI 就有足夠資訊可以回答。'
    ],
s2t: [
      'Features open right after sign-in and free start',
      'Tính năng mở ngay sau khi đăng nhập, bắt đầu miễn phí',
      'ログイン・無料開始後に機能が開きます',
      '登入並免費開始後功能才開放'
    ],
s2p: [
      'Outside AI reads and answers only the items the owner has switched on. Items left off are answered as “needs confirmation”, and each consent item can be switched off and withdrawn at any time.',
      'AI bên ngoài chỉ đọc và trả lời các mục chủ quán đã bật. Mục tắt sẽ được trả lời là “cần xác nhận”; từng mục đồng ý có thể tắt và thu hồi bất cứ lúc nào.',
      'オーナーがオンにした項目だけを外部AIが読み、応対します。オフの項目は「確認が必要」と答え、同意項目は項目ごとにオフにでき、いつでも撤回できます。',
      '外部 AI 只讀取並應對老闆開啟的項目。關閉的項目會回答「需再確認」，同意項目可以逐項關閉，隨時撤回。'
    ],
    s3t: ['The same AI works inside the store', 'Cùng một AI làm việc trong quán', '同じAIが店舗の中でも働きます', '同一個 AI 也在店內工作'],
    s3p: [
      'Outside, it answers guests and takes bookings. Inside, it drafts promo material and pulls VAT, income tax, local tax, water and sewer charges and the move-out settlement into one place through the KR Finance × KRSYS local-tax integration (VAT is finally checked by our partner tax accountant), and keeps bookings and the schedule in order.',
      'Bên ngoài, AI trả lời khách và nhận đặt bàn. Bên trong, AI soạn ấn phẩm quảng cáo và gom VAT, thuế thu nhập, thuế địa phương, tiền nước, quyết toán chuyển đi về một nơi qua tích hợp KR Finance × KRSYS (VAT được kế toán đối tác kiểm tra lần cuối), đồng thời sắp xếp đặt bàn và lịch.',
      '外ではお客様の問い合わせに答え、予約を受けます。中では販促物の下書きと、消費税・所得税・地方税・上下水道料金・移転精算の整理（KRファイナンス × KRSYS 地方税連携、消費税は提携税理士が最終確認）、予約・日程の整理まで引き受けます。',
      '對外回答客人詢問、接受訂位；對內草擬宣傳物，並透過 KR Finance × KRSYS 地方稅串接，把營業稅、綜合所得稅、地方稅、上下水道費與遷店結算整理在一處（營業稅由合作會計師最終查核），同時彙整訂位與行程。'
    ],
    s4t: ['An AI assistant card joins in as your direct owner line', 'Danh thiếp trợ lý AI được nối vào làm kênh trực tiếp chủ quán', 'AI秘書名刺がオーナー直通窓口として一緒につながります', 'AI 助理名片一併連結為老闆直通窗口'],
    s4p: ['KAMF handles guest bookings and enquiries to the end. When something needs advance negotiation — a travel agency, an agency deal, a B2B partnership — the AI connects straight to the owner’s AI assistant card, where the business identity is verified. The conversation continues with the owner, not a chatbot.', 'KAMF xử lý đặt chỗ và yêu cầu của khách đến cùng. Khi cần đàm phán trước — đại lý du lịch, hợp đồng đại lý, hợp tác B2B — AI nối thẳng tới danh thiếp trợ lý AI của chủ quán, nơi danh tính doanh nghiệp đã được xác thực. Cuộc trao đổi tiếp tục với chủ quán, không phải chatbot.', 'KAMFはお客様の予約・問い合わせを最後まで処理します。旅行代理店・エージェンシー・B2B提携など事前交渉が必要な件は、AIが実在事業者の身元が保証されたオーナーのAI秘書名刺へ直接つなぎます。チャットボットではなくオーナーとの会話が続きます。', 'KAMF 會把客人預約與詢問處理到底。需要事前協商的案子（旅行社、代理商、B2B 合作），AI 會直接連到經實存商家身分保證的老闆 AI 助理名片。接續的是老闆本人，不是聊天機器人。'],
    taxStrip: [
      '<b>KR Finance × KRSYS local-tax integration</b> — income tax, VAT (finally checked by our partner tax accountant), local tax, water and sewer charges and the move-out settlement, all settled in one place.',
      '<b>Tích hợp KR Finance × KRSYS thuế địa phương</b> — thuế thu nhập, VAT (kế toán đối tác kiểm tra lần cuối), thuế địa phương, tiền nước và quyết toán khi chuyển đi, tất cả ở một nơi.',
      '<b>KRファイナンス × KRSYS 地方税連携</b> — 所得税・消費税（提携税理士の最終確認つき）・地方税・上下水道料金・移転精算まで、一か所でまとめます。',
      '<b>KR Finance × KRSYS 地方稅串接</b> —— 綜合所得稅、營業稅（合作會計師最終查核）、地方稅、上下水道費與遷店結算，全部在同一個地方整理。'
    ],
    railNote: [
      '<span>🏭 <b>In preparation · partnership planned</b> — payroll remittance (pay.aidodo.kr) is not available yet. employing foreign workers? We can also walk you through <a href="https://pay.aidodo.kr/#remittance" target="_blank" rel="noopener">pay.aidodo.kr</a> — non-custodial payroll and home-country remittance orchestrated through licensed partner rails (SentBe, Hanpass and GME Remit partnerships planned) as a welfare and settlement option. Register the payday and ratio → payslip and deduction calculated automatically → the owner approves the batch with one click → the money is sent to the home account. AIDODO does not hold or transfer funds; licensed partners handle the remittance, with partnerships planned after incorporation.</span>',
      '<span>🏭 <b>Đang chuẩn bị · dự kiến hợp tác</b> — dịch vụ chuyển tiền lương (pay.aidodo.kr) chưa sử dụng được. Quán · doanh nghiệp có thuê lao động nước ngoài? Chúng tôi cũng giới thiệu <a href="https://pay.aidodo.kr/#remittance" target="_blank" rel="noopener">pay.aidodo.kr</a> — giải pháp phi lưu ký điều phối lương và chuyển tiền về quê qua đối tác được cấp phép (SentBe, Hanpass, GME Remit — dự kiến hợp tác sau khi thành lập pháp nhân) như một lựa chọn phúc lợi · quyết toán. Đăng ký ngày trả lương · tỷ lệ → tự tính phiếu lương · khoản khấu trừ → chủ quán duyệt hàng loạt một chạm → chuyển về tài khoản ở quê. AIDODO không giữ hay chuyển tiền; đối tác được cấp phép thực hiện.</span>',
      '<span>🏭 <b>準備中・提携予定</b> — 給与・本国送金（pay.aidodo.kr）サービスはまだ利用できません。 外国人労働者を雇用する企業・店舗なら <a href="https://pay.aidodo.kr/#remittance" target="_blank" rel="noopener">pay.aidodo.kr</a> の非預託型 給与・本国送金パートナーレール（SentBe・Hanpass・GME Remit、法人設立後に提携予定）も福利・精算オプションとしてご案内します。給料日・割合を登録 → 給与明細・控除額を自動計算 → オーナーのワンクリック一括承認 → 本国口座へ送金、の流れです。AIDODO は資金を保管・送金せず、免許を持つパートナーが送金します。</span>',
      '<span>🏭 <b>準備中 · 預計合作</b> — 薪資匯款（pay.aidodo.kr）服務目前尚無法使用。 雇用外籍勞工的企業、店家，可一併了解 <a href="https://pay.aidodo.kr/#remittance" target="_blank" rel="noopener">pay.aidodo.kr</a> 的非託管薪資・本國匯款夥伴通道（SentBe、Hanpass、GME Remit，預計法人設立後合作），作為福利·結算選項。登記發薪日與比例 → 自動計算薪資明細與扣款 → 老闆一鍵批次核准 → 匯入本國帳戶。AIDODO 不保管、不匯款，由取得許可的合作夥伴執行。</span>'
    ],

    /* verified by KAMF */
    verEyebrow: ['Verified · The fake-review problem', 'Xác minh · Vấn nạn đánh giá giả', '検証 · やらせレビュー問題', '驗證 · 假評論問題'],
    verH2: [
      'Reviews can be bought. Proof of a real visit cannot.',
      'Đánh giá có thể mua. Bằng chứng đã đến thì không.',
      'レビューは買えても、実来店の記録は買えません。',
      '評論可以買，真實到店的紀錄買不到。'
    ],
    verLead: [
      'Guests ask an AI first, then double-check on Google reviews — but those reviews can be bought and deleted. A record on KAMF exists only when an AI-assistant booking, a door QR check-in and a payment receipt sit behind it. To fake one, you would have to actually walk into the store.',
      'Khách hỏi AI trước, rồi xem lại đánh giá Google — nhưng đánh giá có thể mua và xoá. Bản ghi trên KAMF chỉ ra đời khi có đặt chỗ qua trợ lý AI, check-in QR tại quán và hoá đơn thanh toán. Muốn làm giả thì phải thật sự bước vào quán.',
      'お客様はまずAIに聞き、次にGoogleレビューで確かめます。しかしそのレビューは買えて、消せます。KAMFの記録は、AI秘書の予約・店内QRチェックイン・決済レシートがそろったときだけ生まれます。偽造するには、実際に店へ行くしかありません。',
      '客人先問 AI，再查 Google 評論確認 —— 但那些評論可以買、也能刪。KAMF 的紀錄只有在有 AI 助理預約、現場 QR 打卡與付款收據時才會產生。想造假，就得真的走進店裡。'
    ],
    verP1: ['Guests ask the AI first', 'Khách hỏi AI trước', 'まずAIに聞く', '客人先問 AI'],
    verP2: ['Then check Google reviews', 'Rồi xem lại đánh giá Google', '次にGoogleレビューで確認', '再查 Google 評論'],
    verP3: ['Those reviews can be faked', 'Đánh giá đó có thể bị làm giả', 'そのレビューはやらせが可能', '那些評論可能造假'],
    verP4: ['KAMF keeps real visits only', 'KAMF chỉ giữ lượt đến thật', 'KAMFは実来店だけを残す', 'KAMF 只留真實到店'],
    ver1t: [
      'Proof of visit — AI-assistant booking and check-in',
      'Bằng chứng đến thật — đặt chỗ và check-in qua trợ lý AI',
      'AI秘書の予約・チェックインによる実来店証明',
      'AI 助理預約·打卡的到店證明'
    ],
    ver1p: [
      'A review can be written only with a booking made by the guest’s own AI assistant (Pickle, Muse and others) or a QR check-in at the door. Ghost accounts and paid reviews are blocked at the source.',
      'Chỉ khi có đặt chỗ qua trợ lý AI của khách (Pickle, Muse…) hoặc check-in QR tại quán mới viết được đánh giá. Tài khoản ảo và đánh giá thuê bị chặn từ gốc.',
      'お客様自身のAI秘書（Pickle・Museなど）による予約、または店内QRチェックインの記録がある場合だけ口コミを書けます。幽霊アカウントややらせ口コミは根本から防ぎます。',
      '必須有客人自己的 AI 助理（Pickle、Muse 等）預約，或現場 QR 打卡紀錄，才能寫評論。幽靈帳號與付費評論從源頭被擋下。'
    ],
    ver2t: [
      'Receipt and payment link · TRACE hash',
      'Liên kết hoá đơn · thanh toán · hash TRACE',
      'レシート・決済連携 · TRACEハッシュ',
      '收據·付款串接 · TRACE 雜湊'
    ],
    ver2p: [
      'Only records with a confirmed payment or receipt get the “verified use” badge, sealed with a tamper-proof TRACE hash.',
      'Chỉ giao dịch đã xác nhận thanh toán hoặc hoá đơn mới được gắn huy hiệu “đã dùng thật”, kèm mã hash TRACE không thể sửa.',
      '実際の決済・利用が確認できたものだけに「実利用検証」バッジを付け、改ざんできないTRACEハッシュで記録します。',
      '只有確認付款或收據的紀錄才會有「實用驗證」徽章，並以不可竄改的 TRACE 雜湊封存。'
    ],
    ver3t: [
      'Complaints and fixes shown openly',
      'Công khai phản hồi và việc đã sửa',
      '不満と改善履歴を透明に公開',
      '不滿與改善紀錄公開'
    ],
    ver3p: [
      'Instead of deleting or inflating stars, guest feedback sits next to what the owner actually changed. AI reads that history and recommends stores it can trust first.',
      'Thay vì xoá hay thổi điểm, phản hồi của khách được ghi cạnh việc chủ quán đã thực sự sửa. AI đọc lịch sử đó và ưu tiên gợi ý những quán đáng tin.',
      '星を消したり盛ったりする代わりに、お客様の声とオーナーが実際に行った改善を並べて残します。AIはその履歴を読み、信頼できる店舗を先に勧めます。',
      '不刪星、不灌星，而是把客人回饋與老闆實際做的改善並列保存。AI 會讀這段歷程，優先推薦可信的店家。'
    ],
    verBadgeUse: ['Verified use', 'Đã dùng thật', '実利用検証', '實用驗證'],
    verSampleTitle: [
      'Sample record',
      'Bản ghi mẫu',
      '検証記録の例',
      '驗證紀錄範例'
    ],
    verSampleBook: [
      'AI-assistant booking · Pickle AI 12 Dec 15:30',
      'Đặt chỗ qua trợ lý AI · Pickle AI 12/12 15:30',
      'AI秘書の予約確認 · Pickle AI 12/12 15:30',
      'AI 助理預約確認 · Pickle AI 12/12 15:30'
    ],
    verSampleQr: ['Door QR check-in · 15:41', 'Check-in QR tại quán · 15:41', '店内QRチェックイン · 15:41', '現場 QR 打卡 · 15:41'],
    verSampleTrace: [
      'TRACE #8F3C-2A91 · ₫370,000 payment confirmed',
      'TRACE #8F3C-2A91 · đã xác nhận thanh toán 370.000₫',
      'TRACE #8F3C-2A91 · 決済 370,000₫確認',
      'TRACE #8F3C-2A91 · 已確認付款 370,000₫'
    ],
    verTl1: ['Guest feedback', 'Phản hồi của khách', 'お客様の声', '客人回饋'],
    verTl2: ['Owner’s fix', 'Chủ quán đã sửa', 'オーナーの改善', '老闆的改善'],
    verTl3: ['Fixed · history published', 'Đã xong · công khai lịch sử', '完了 · 履歴を公開', '完成 · 公開歷程'],
    verSampleNote: [
      'A record stays only when all three check out. If one is missing, nothing is published.',
      'Bản ghi chỉ tồn tại khi cả ba điều kiện đều được xác nhận. Thiếu một điều là không được đăng.',
      '3つがすべて確認できたときだけ記録が残ります。1つでも欠けると掲載されません。',
      '三項都確認過才會留下紀錄；缺一項就不會公開。'
    ],
    verSampleFb: [
      '“The 90-minute aroma was a little soft, and I waited 15 minutes afterwards.”',
      '“Aroma 90 phút hơi nhẹ, sau khi xong phải chờ 15 phút.”',
      '「アロマ90分の圧が少し弱めで、終わってから15分待ちました。」',
      '「香氛 90 分鐘力道偏輕，結束後等了 15 分鐘。」'
    ],
    verSampleFix: [
      '“Bookings are spaced 10 minutes apart now, and pressure is re-checked in the first five minutes of the intake survey.”',
      '“Giãn lịch đặt cách 10 phút, và xác nhận lại lực ấn trong 5 phút đầu theo khảo sát.”',
      '「予約間隔を10分に調整し、入店アンケートの最初の5分で圧を再確認します。」',
      '「預約間隔改為 10 分鐘，並在入店問卷後的前 5 分鐘再次確認力道。」'
    ],
    verTl3p: [
      '“The fix stays on record, so AI recommends this store first.”',
      '“Việc sửa được lưu lại, nên AI gợi ý quán này trước.”',
      '「改善の履歴が残るので、AIはこの店を先に勧めます。」',
      '「改善歷程留著，AI 會優先推薦這家店。」'
    ],
    verCta: [
      'Create a verification record in the demo',
      'Tạo bản ghi xác minh trong phần trải nghiệm',
      'デモで検証記録を作ってみる',
      '在體驗區建立驗證紀錄'
    ],
    verNote: [
      'Screen prototype. TRACE hashes, bookings and payments are examples; nothing is stored or sent.',
      'Bản mẫu giao diện. Hash TRACE, đặt chỗ và thanh toán chỉ là ví dụ; không lưu hay gửi dữ liệu.',
      '画面プロトタイプです。TRACEハッシュ・予約・決済の記録は例で、何も保存・送信されません。',
      '畫面原型。TRACE 雜湊、預約與付款紀錄皆為範例，不會儲存或傳送任何資料。'
    ],

    /* demo chrome */
    demoEyebrow: ['Demo · As designed', 'Trải nghiệm · Đúng bản thiết kế', 'デモ · デザインどおり', '體驗區 · 依設計原樣'],
    demoH2: ['Try the store AI manager yourself', 'Tự mình bấm thử AI quản lý cửa hàng', '店舗のAIマネージャーを押して試してください', '親自按按看店家的 AI 管理者'],
    demoLead: [
      'Pick a task on the left, talk in the middle, check the result on the right. Once a store is linked, both the outside-AI side and the in-house assistant side can be tried here for real.',
      'Chọn việc ở cột trái, trò chuyện ở giữa, xem kết quả ở cột phải. Khi quán đã được liên kết, cả phía AI bên ngoài lẫn trợ lý nội bộ đều thử thật được ở đây.',
      '左で業務を選び、中央で会話し、右で結果を確認します。店舗を連携すると、外部AI対応と社内アシスタントの両方をここで実際に試せます。',
      '在左側選擇工作、中間對話、右側查看結果。店家連動後，外部 AI 應對與內部助理工作都能在這裡實際測試。'
    ],
    dnote1: ['Tap a suggestion and both the chat and the result change', 'Nhấn gợi ý là cả hội thoại và kết quả đổi theo', '例のチップを押すと会話と結果が一緒に変わります', '按下範例提示，對話與結果會一起更新'],
    dnote2: ['Posters download as a real PNG', 'Ấn phẩm tải về thành PNG thật', '販促物は実際のPNGでダウンロードできます', '宣傳物可以下載成真正的 PNG'],
    dnote3: ['Guest requests, bookings and the store profile are clickable too', 'Yêu cầu khách, đặt bàn và hồ sơ quán cũng bấm được', 'お客様の依頼・予約・店舗情報も押して見られます', '顧客需求、訂位、店家資料也都可以點開'],
    dnote4: ['VAT, income tax, local tax, utilities and move-out settlement come out on one sheet', 'VAT, thuế thu nhập, thuế địa phương, tiền nước và quyết toán chuyển đi gói trong một bảng', '消費税・所得税・地方税・上下水道料金・移転精算まで1枚にまとまります', '營業稅、所得稅、地方稅、水電費與遷店結算整理成一張表'],
    dnote5: [
      'After a visit, ticking the source and quality creates a Verified by KAMF record',
      'Sau khi dùng, đánh dấu nguồn khách và chất lượng là tạo được bản ghi Verified by KAMF',
      '利用後に流入経路と品質をチェックすると、Verified by KAMFの記録が作られます',
      '用完後勾選來源與品質，就會產生 Verified by KAMF 紀錄'
    ],
    shop1: ['My store', 'Quán của tôi', '自店', '我的店家'],
    pilotBadge: ['Pilot #1', 'Thí điểm số 1', '実証1号', '實證 1 號'],
    ariaPilotSwitch: ['Switch pilot store', 'Chuyển quán thí điểm', '実証店舗の切り替え', '切換實證店家'],
    demoOwner: ['Owner', 'Chủ quán', 'オーナー', '老闆'],
    sideChat: ['Assistant chat', 'Trò chuyện trợ lý', '秘書との会話', '助理對話'],
    sideRequests: ['Guest requests', 'Yêu cầu khách', 'お客様の依頼', '顧客需求'],
    sideCalendar: ['Bookings', 'Đặt bàn', '予約・日程', '訂位 · 行程'],
    sideVisit: ['Verification', 'Bản ghi xác minh', '検証記録', '驗證紀錄'],
    sideInfo: ['Store profile · AI assistant card', 'Hồ sơ quán · Danh thiếp trợ lý AI', '店舗情報 · AI秘書名刺', '店家資料 · AI 助理名片'],
    sideResults: ['Result library', 'Kho kết quả', '結果ボックス', '結果收藏'],
    groupExt: ['🌐 External AI manager', '🌐 AI quản lý bên ngoài', '🌐 外部AIマネージャー', '🌐 外部 AI 管理者'],
    groupExtSub: ['Guests · outside AIs · PANC', 'Khách · AI bên ngoài · PANC', 'お客様 · 外部AI · PANC', '客人 · 外部 AI · PANC'],
    groupInt: ['🏠 Internal AI assistant', '🏠 Trợ lý AI nội bộ', '🏠 内部AI秘書', '🏠 內部 AI 助理'],
    groupIntSub: ['Promo · tax · settlement', 'Ấn phẩm · thuế · đối soát', '販促物 · 税金 · 精算', '宣傳物 · 稅務 · 結算'],
    sideSettings: ['Settings', 'Cài đặt', '設定', '設定'],
    sideAdd: ['Add assistant', 'Thêm trợ lý', '業務アシスタント', '工作助理'],
    pvTitle: ['Result preview', 'Xem trước kết quả', '結果プレビュー', '結果預覽'],
    composer: ['What should I take care of?', 'Bạn muốn tôi làm gì?', 'どんな仕事を任せますか？', '要交辦什麼工作？'],
    protoNote: [
      'This is a screen prototype. The demo chats, posters and settlement summaries reproduce the design and are not real AI answers; nothing is stored or sent. Real submissions only happen in the form under ☰ Menu → About & pilot.',
      'Đây là bản mẫu giao diện. Hội thoại, ấn phẩm và bảng đối soát trong phần trải nghiệm chỉ mô phỏng thiết kế, không phải câu trả lời AI thật và không lưu hay gửi dữ liệu. Việc gửi thật chỉ diễn ra ở biểu mẫu trong ☰ Menu → Giới thiệu & dùng thử.',
      '画面プロトタイプです。デモの会話・販促物・精算サマリーはデザインを再現した例で、実際のAI応答ではなく、どの情報も保存・送信されません。実際の受付は ☰ メニュー → 紹介・導入 の申し込みフォームでのみ行われます。',
      '這是畫面原型。體驗區的對話、宣傳物與結算摘要都是依設計重現的範例，並非真實 AI 回覆，也不會儲存或傳送任何資料。實際受理只在 ☰ 選單 → 介紹・導入 的申請表單進行。'
    ],
    /* directory */
    dirEyebrow: ['Store directory', 'Danh bạ cửa hàng', '店舗ディレクトリ', '店家目錄'],
dirH2: [
      'Public basics organised for AI; features open after the owner signs in and starts free',
      'Thông tin cơ bản công khai được sắp xếp cho AI; tính năng mở ngay sau khi chủ đăng nhập, bắt đầu miễn phí',
      '公開基本情報はAIが探しやすい形に、機能はオーナーのログイン・無料開始後に',
      '公開基本資訊整理給 AI，功能在老闆登入與免費開始後開放'
    ],
dirLead: [
      'Example store cards for Korea, Vietnam, Japan and Taiwan. Real stores are found on the map around your location. Search, then press <b>[Start my store free]</b> — a signed-in owner starts right away, no separate consent.',
      'Thẻ quán ví dụ cho Hàn Quốc, Việt Nam, Nhật Bản và Đài Loan. Quán thật được tìm trên bản đồ quanh vị trí của bạn. Hãy tìm thử rồi nhấn <b>[Bắt đầu miễn phí cho quán tôi]</b> — chủ quán đã đăng nhập sẽ bắt đầu ngay, không cần đồng ý riêng.',
      '韓国・ベトナム・日本・台湾の店舗例カードです。実際の店舗は現在地周辺の地図から探します。検索して、<b>［自店を無料で開始］</b>を押すと、ログイン済みのオーナーは別同意なしですぐ始まります。',
      '韓國、越南、日本、台灣的店家範例卡片。實際店家可在以你所在位置為準的地圖上找。搜尋看看，按下 <b>［免費開始我的店家］</b> —— 已登入的老闆不用另外同意，立即開始。'
    ],
    dirSearch: ['Search by name, area or category', 'Tìm theo tên, khu vực, ngành', '店名・地域・業種で検索', '以店名、地區、業別搜尋'],
    dirSearchShort: ['Search stores', 'Tìm quán', '店舗検索', '搜尋店家'],
    fAll: ['All', 'Tất cả', 'すべて', '全部'],
    fKr: ['Korea', 'Hàn Quốc', '韓国', '韓國'],
    fVn: ['Vietnam', 'Việt Nam', 'ベトナム', '越南'],
    fJp: ['Japan', 'Nhật Bản', '日本', '日本'],
    fTw: ['Taiwan', 'Đài Loan', '台湾', '台灣'],
    fKor: ['Korean', 'Món Hàn', '韓国料理', '韓式料理'],
    fCafe: ['Café', 'Cà phê', 'カフェ', '咖啡'],
    fSea: ['Seafood', 'Hải sản', '海鮮', '海鮮'],
    fSpa: ['Spa', 'Spa', 'スパ', 'SPA'],

    st1name: ['Example store', 'Quán ví dụ', '店舗例', '範例店家'],
    st1cat: ['Korean · BBQ', 'Món Hàn · nướng', '韓国料理・焼肉', '韓式・烤肉'],
    st1area: ['Example area', 'Khu vực ví dụ', '地域例', '範例地區'],
    st1desc: ['An example card shown to explain what a store shares with outside AIs. A real store appears here only after the owner links it.', 'Thẻ ví dụ để giải thích quán chia sẻ gì với AI bên ngoài. Quán thật chỉ hiện ở đây sau khi chủ quán liên kết.', '外部AIに何を公開するかを説明するための例カードです。実際の店舗はオーナーが連携した後にだけ表示されます。', '用來解說店家對外公開哪些資訊的範例卡片。實際店家要在老闆連動後才會出現。'],
    st1f1: ['Samgyeopsal 13,000', 'Ba chỉ 13.000', 'サムギョプサル13,000', '五花肉 13,000'],
    st1f2: ['Break 14–17', 'Nghỉ 14–17', '休憩14–17時', '休息 14–17'],
    st1f3: ['Closed Sundays', 'CN nghỉ', '日曜定休', '週日公休'],
    st1map: ['Open in Google Maps ↗', 'Mở trên Google Maps ↗', 'Googleマップで見る ↗', '在 Google 地圖開啟 ↗'],

    st2name: ['Seongsu Roastery', 'Seongsu Roastery', '聖水ロースタリー', '聖水烘焙坊'],
    st2cat: ['Café', 'Cà phê', 'カフェ', '咖啡'],
    st2area: ['Seongsu-dong, Seoul', 'Seongsu-dong, Seoul', 'ソウル・聖水洞', '首爾聖水洞'],
    st2desc: ['Beans roasted in house and desserts. A neighbourhood café popular with laptop workers.', 'Tự rang cà phê và bánh ngọt. Quán cà phê trong khu, đông khách làm việc với laptop.', '自家焙煎の豆とデザート。ノートPCで長居する客が多い街のカフェです。', '自家烘焙咖啡豆與甜點，是附近許多帶筆電久坐客人的咖啡店。'],
    st2f1: ['Power outlets', 'Ổ cắm điện', 'コンセント', '插座'],
    st2f2: ['Pets welcome', 'Cho mang thú cưng', 'ペット同伴OK', '可帶寵物'],
    st2f3: ['No break time', 'Không nghỉ trưa', '休憩なし', '沒有休息時間'],

    st3name: ['Gwangalli Sashimi House', 'Quán gỏi cá Gwangalli', '広安里刺身店', '廣安里生魚片'],
    st3cat: ['Seafood', 'Hải sản', '海鮮', '海鮮'],
    st3area: ['Gwangalli, Busan', 'Gwangalli, Busan', '釜山・広安里', '釜山廣安里'],
    st3desc: ['A sashimi restaurant by the sea. Many evening bookings and group-seat enquiries.', 'Quán gỏi cá sát biển. Nhiều lượt đặt bàn tối và hỏi bàn nhóm.', '海沿いの刺身店。夜の予約と団体席の問い合わせが多いです。', '海邊的生魚片店，晚上常有訂位與團體座位詢問。'],
    st3f1: ['Valet parking', 'Có valet', 'バレー駐車', '代客停車'],
    st3f2: ['Group table for 20', 'Bàn nhóm 20 chỗ', '団体20席', '團體 20 席'],
    st3f3: ['Booking required', 'Bắt buộc đặt trước', '予約必須', '需事先訂位'],

    st4name: ['Jongno Hand-cut Noodles', 'Mì cắt tay Jongno', '鍾路手打ちカルグクス', '鍾路手工刀削麵'],
    st4cat: ['Noodles', 'Mì · Quán ăn nhẹ', '軽食・麺', '麵食 · 小吃'],
    st4area: ['Jongno, Seoul', 'Jongno, Seoul', 'ソウル・鍾路', '首爾鍾路'],
    st4desc: ['Fast lunch turnover. Dumplings and kimchi come with every bowl.', 'Quán mì trưa quay vòng nhanh. Bánh bao và kimchi dọn kèm mỗi bát.', 'ランチ回転の速いカルグクス店。餃子とキムチが付きます。', '午餐翻桌快的刀削麵店，附餃子與泡菜。'],
    st4f1: ['Takeaway', 'Mang về', 'テイクアウト可', '可外帶'],
    st4f2: ['No parking', 'Không có chỗ đỗ xe', '駐車場なし', '沒有停車場'],
    st4f3: ['11:00–20:00', '11:00–20:00', '11–20時', '11–20 時'],

    st5name: ['Pangyo Lunch House', 'Quán cơm trưa Pangyo', '板橋ランチ食堂', '板橋午餐食堂'],
    st5cat: ['Korean', 'Món Hàn', '韓国料理', '韓式料理'],
    st5area: ['Pangyo, Seongnam', 'Pangyo, Seongnam', '城南・板橋', '城南板橋'],
    st5desc: ['Office lunch sets of rice and side dishes. A queue builds at noon.', 'Cơm trưa văn phòng kèm món phụ. 12 giờ trưa thường phải chờ.', 'オフィス街のランチ定食。12時は待ちが出ます。', '辦公商圈的午餐定食，12 點會需要候位。'],
    st5f1: ['Group table for 8', 'Bàn nhóm 8 chỗ', '団体8席', '團體 8 席'],
    st5f2: ['2 hours parking', 'Đỗ xe 2 giờ', '駐車2時間', '停車 2 小時'],
    st5f3: ['11:00–21:00', '11:00–21:00', '11–21時', '11–21 時'],

    st6name: ['Jeju Black Pork', 'Thịt heo đen Jeju', '済州黒豚', '濟州黑豬'],
    st6cat: ['BBQ', 'Thịt nướng', '焼肉', '燒肉'],
    st6area: ['Seogwipo, Jeju', 'Seogwipo, Jeju', '済州・西帰浦', '濟州西歸浦'],
    st6desc: ['Charcoal-grilled black pork. A popular place for family gatherings.', 'Thịt heo đen nướng than. Nơi được các gia đình chọn để tụ họp.', '炭火の黒豚。家族の集まりの予約が多い店です。', '炭火黑豬肉，是家庭聚會訂位很多的店。'],
    st6f1: ['10 parking spaces', '10 chỗ đỗ xe', '駐車10台', '停車 10 位'],
    st6f2: ['3 private rooms', '3 phòng riêng', '個室3室', '包廂 3 間'],
    st6f3: ['Booking available', 'Có nhận đặt bàn', '予約可', '可訂位'],

    st7name: ['Bến Cảng Seafood', 'Bến Cảng Seafood', 'Bến Cảng Seafood', 'Bến Cảng Seafood'],
    st7cat: ['Seafood', 'Hải sản', '海鮮', '海鮮'],
    st7area: ['Trần Phú, Nha Trang', 'Trần Phú, Nha Trang', 'ニャチャン・チャンフー', '芽莊 陳富'],
    st7desc: ['Seafood facing the beach. Busiest at sunset.', 'Hải sản ngay trước biển. Đông nhất lúc hoàng hôn.', '海辺のシーフード。夕暮れどきに客が集中します。', '海邊的海鮮餐廳，日落時分客人最多。'],
    st7f1: ['Parking 2 min', 'Đỗ xe 2 phút', '駐車2分', '停車 2 分鐘'],
    st7f2: ['Groups welcome', 'Nhận đoàn đông', '団体可', '可接待團體'],
    st7f3: ['10:00–23:00', '10:00–23:00', '10–23時', '10–23 時'],

    st8name: ['Nha Trang Beach Spa', 'Nha Trang Beach Spa', 'Nha Trang Beach Spa', 'Nha Trang Beach Spa'],
    st8cat: ['Spa', 'Spa', 'スパ', 'SPA'],
    st8area: ['Nha Trang', 'Nha Trang', 'ニャチャン', '芽莊'],
    st8desc: ['Beachside spa with couple rooms and pickup service.', 'Spa ven biển có phòng đôi và dịch vụ đón khách.', '海辺のスパ。カップルルームと送迎サービスがあります。', '海邊的 SPA，有雙人房與接送服務。'],
    st8f1: ['Pickup available', 'Có đón khách', '送迎可', '可接送'],
    st8f2: ['By appointment', 'Theo hẹn', '予約制', '採預約制'],
    st8f3: ['09:00–22:00', '09:00–22:00', '9–22時', '9–22 時'],

    st9name: ['Phở Sớm Mai', 'Phở Sớm Mai', 'Phở Sớm Mai', 'Phở Sớm Mai'],
    st9cat: ['Pho', 'Phở', 'フォー', '河粉'],
    st9area: ['Nha Trang market', 'Chợ Nha Trang', 'ニャチャン市場', '芽莊市場'],
    st9desc: ['A morning noodle shop. Busy with local guests before work.', 'Quán phở buổi sáng. Đông khách địa phương trước giờ làm.', '朝の麺専門店。地元客で朝は混みます。', '早餐麵店，以在地客人為主，早上很熱鬧。'],
    st9f1: ['06:00–14:00', '06:00–14:00', '6–14時', '6–14 時'],
    st9f2: ['Takeaway', 'Mang về', 'テイクアウト', '外帶'],
    st9f3: ['No parking', 'Không có chỗ đỗ xe', '駐車場なし', '沒有停車場'],

    st10name: ['Cà Phê Biển Xanh', 'Cà Phê Biển Xanh', 'Cà Phê Biển Xanh', 'Cà Phê Biển Xanh'],
    st10cat: ['Café', 'Cà phê', 'カフェ', '咖啡'],
    st10area: ['Nha Trang', 'Nha Trang', 'ニャチャン', '芽莊'],
    st10desc: ['A café with a sea view. Coconut coffee is the signature.', 'Quán cà phê nhìn ra biển. Cà phê dừa là món đặc trưng.', '海が見えるカフェ。ココナッツコーヒーが看板メニューです。', '看得到海的咖啡店，招牌是椰子咖啡。'],
    st10f1: ['Wi-Fi', 'Wi-Fi', 'Wi-Fi', 'Wi-Fi'],
    st10f2: ['Outdoor seats', 'Chỗ ngồi ngoài trời', 'テラス席', '戶外座位'],
    st10f3: ['07:00–23:00', '07:00–23:00', '7–23時', '7–23 時'],

    st11name: ['Men-dokoro Tanaka', 'Men-dokoro Tanaka', '麺処 たなか', '麵處 田中'],
    st11cat: ['Ramen', 'Mì ramen', 'ラーメン', '拉麵'],
    st11area: ['Asakusa, Tokyo', 'Asakusa, Tokyo', '東京・浅草', '東京淺草'],
    st11desc: ['A ramen counter in a back alley of Asakusa. The queue gets long in the evening.', 'Quán ramen trong hẻm Asakusa. Buổi tối thường xếp hàng dài.', '浅草の路地のラーメン店。夜は行列が長くなります。', '淺草巷內的拉麵店，晚上排隊人潮很長。'],
    st11f1: ['11:00–22:00', '11:00–22:00', '11–22時', '11–22 時'],
    st11f2: ['8 counter seats', '8 ghế quầy', 'カウンター8席', '吧檯 8 席'],
    st11f3: ['Cash only', 'Chỉ tiền mặt', '現金のみ', '僅收現金'],

    st12name: ['Okonomiyaki Maru', 'Okonomiyaki Maru', 'お好み焼き まる', '大阪燒 丸'],
    st12cat: ['Okonomiyaki', 'Okonomiyaki', 'お好み焼き', '大阪燒'],
    st12area: ['Namba, Osaka', 'Namba, Osaka', '大阪・難波', '大阪難波'],
    st12desc: ['Teppan okonomiyaki and takoyaki. There is group seating.', 'Okonomiyaki và takoyaki trên bếp gang. Có bàn nhóm.', '鉄板のお好み焼きとたこ焼き。団体席があります。', '鐵板大阪燒與章魚燒，有團體座位。'],
    st12f1: ['Group table for 10', 'Bàn nhóm 10 chỗ', '団体10席', '團體 10 席'],
    st12f2: ['Booking available', 'Có nhận đặt bàn', '予約可', '可訂位'],
    st12f3: ['17:00–23:00', '17:00–23:00', '17–23時', '17–23 時'],

    st13name: ['Beef Noodle Lao Zhang', 'Mì bò Lão Trương', '牛肉麺 老張', '牛肉麵 老張'],
    st13cat: ['Beef noodle', 'Mì bò', '牛肉麺', '牛肉麵'],
    st13area: ['Zhongshan, Taipei', 'Zhongshan, Taipei', '台北・中山', '台北中山'],
    st13desc: ['A long-standing Taipei beef noodle shop. A queue forms at lunch.', 'Quán mì bò lâu đời ở Đài Bắc. Giờ trưa phải chờ.', '台北の老舗牛肉麺店。ランチは待ちが出ます。', '台北老字號牛肉麵店，中午會需要候位。'],
    st13f1: ['11:00–20:00', '11:00–20:00', '11–20時', '11–20 時'],
    st13f2: ['Takeaway', 'Mang về', 'テイクアウト', '外帶'],
    st13f3: ['No parking', 'Không có chỗ đỗ xe', '駐車場なし', '沒有停車場'],

    st14name: ['Bubble Tea Xiaodao', 'Trà sữa Tiểu Đảo', '珍珠奶茶 小島', '珍珠奶茶 小島'],
    st14cat: ['Bubble tea · café', 'Trà sữa · cà phê', 'タピオカ・カフェ', '手搖飲 · 咖啡'],
    st14area: ['Ximending, Taipei', 'Ximending, Taipei', '台北・西門', '台北西門'],
    st14desc: ['Hand-made bubble tea and desserts. Popular with visitors and students.', 'Trà sữa trân châu thủ công và bánh ngọt. Đông khách du lịch và sinh viên.', '手作りタピオカとデザート。観光客と学生でにぎわいます。', '手作珍珠與甜點，觀光客與學生很多。'],
    st14f1: ['Wi-Fi', 'Wi-Fi', 'Wi-Fi', 'Wi-Fi'],
    st14f2: ['Takeaway', 'Mang về', 'テイクアウト', '外帶'],
    st14f3: ['11:00–22:00', '11:00–22:00', '11–22時', '11–22 時'],

    st15cat: ['Aroma · hot stone massage', 'Massage aroma · đá nóng', 'アロマ・ホットストーン', '香氛 · 熱石按摩'],
    st15desc: [
      'A massage shop at 132/23 Hùng Vương, Lộc Thọ. Aroma and hot stone, an intake survey and yogurt afterwards — all answered to outside AIs.',
      'Quán massage ở 132/23 Hùng Vương, Lộc Thọ. Aroma, đá nóng, khảo sát đầu vào và sữa chua sau buổi — AI bên ngoài trả lời tất cả.',
      '132/23 フン・ヴオン通り、ロック・トーのマッサージ店。アロマ・ホットストーン、入店アンケート、後にヨーグルトまで外部AIが案内します。',
      '位於祿壽 雄王路 132/23 的按摩店。香氛、熱石、入店問卷與結束後的優格，都由外部 AI 回答。'
    ],
    st15f1: ['Aroma 60 min ₫250,000', 'Aroma 60 phút 250.000₫', 'アロマ60分 250,000₫', '香氛 60 分 250,000₫'],
    st15f2: ['Hot stone 90 min ₫400,000', 'Đá nóng 90 phút 400.000₫', 'ホットストーン90分 400,000₫', '熱石 90 分 400,000₫'],
    st15f3: ['10:00–22:00', '10:00–22:00', '10–22時', '10–22 時'],

    stateOn: ['AI on', 'AI đang bật', 'AIオン', 'AI 已開啟'],
    stateWait: ['Awaiting free start', 'Chờ bắt đầu miễn phí', '無料開始待ち', '等待免費開始'],
    consentBtn: ['Start my store free', 'Bắt đầu miễn phí cho quán tôi', '自店を無料で開始', '免費開始我的店家'],
    consentOn: ['AI manager is on', 'AI quản lý đang bật', 'AIマネージャー稼働中', 'AI 管理者已開啟'],
    dirNote: [
      'The cards below are examples that show the free-start screen; they are used only for the search and free-start demo. Real store details appear only after the owner links the store, and the AI never invents a value that has not been confirmed.',
      'Các thẻ bên dưới là ví dụ để xem màn hình bắt đầu miễn phí; chỉ dùng cho phần tìm kiếm và bắt đầu miễn phí mẫu. Thông tin quán thật chỉ hiện sau khi chủ quán liên kết, và AI không tạo ra giá trị chưa được xác nhận.',
      '下のカードは無料開始画面を見せるための例で、検索・無料開始デモにだけ使います。実際の店舗情報はオーナーが連携した後にだけ表示し、確認できない値をAIが作ることはありません。',
      '下方卡片是為了展示免費開始畫面的範例，只用於搜尋與免費開始示範。實際店家資訊要在老闆連動後才顯示，AI 不會編造未確認的值。'
    ],

    /* apply */
    applyEyebrow: ['Get started', 'Đăng ký triển khai', '導入申し込み', '導入申請'],
    applyH2: ['Start with one store, free', 'Bắt đầu với một quán, miễn phí', '店舗1つから、無料で始めます', '從一家店開始，免費使用'],
    applyLead: [
      'Your request goes straight into the AIDODO intake API and a confirmation email follows. After we check the store details, we reply with the scope of what we will set up.',
      'Yêu cầu của bạn được gửi thẳng vào API tiếp nhận của AIDODO và có email xác nhận. Sau khi kiểm tra thông tin quán, chúng tôi phản hồi phạm vi áp dụng.',
      'お申し込みはAIDODOの受付APIにすぐ登録され、ご入力のメールに受付確認メールが届きます。担当者が店舗情報を確認したうえで、適用範囲をご連絡します。',
      '申請會直接送到 AIDODO 受理 API，並寄送確認信到您填寫的電子郵件。負責人確認店家資訊後，會回覆套用範圍。'
    ],
    formTitle: ['Join the beta', 'Đăng ký bản beta', 'ベータ参加のお申し込み', '申請加入 Beta'],
    formLead: ['Leave your store details and contact. We check and reply within business days.', 'Để lại thông tin quán và liên hệ. Chúng tôi sẽ kiểm tra và phản hồi trong ngày làm việc.', '店舗情報とご連絡先をお知らせください。営業日ベースで確認して返信します。', '請留下店家資訊與聯絡方式，我們會在工作日內確認並回覆。'],
    fCompany: ['Store name', 'Tên cửa hàng', '店舗名', '店家名稱'],
    phCompany: ['e.g. KRSYS Inc.', 'VD: KRSYS Inc.', '例：KRSYS', '例：KRSYS'],
    errCompany: ['Please enter the store name.', 'Vui lòng nhập tên cửa hàng.', '店舗名をご入力ください。', '請填寫店家名稱。'],
    fName: ['Contact name', 'Người liên hệ', 'ご担当者名', '聯絡人姓名'],
    phName: ['e.g. Minsu Kim', 'VD: Nguyễn Văn A', '例：キム・ミンス', '例：金民秀'],
    fEmail: ['Email', 'Email', 'メールアドレス', '電子郵件'],
    phEmail: ['you@example.com', 'ban@example.com', 'you@example.com', 'you@example.com'],
    errEmail: ['Please check the email format.', 'Vui lòng kiểm tra định dạng email.', 'メールアドレスの形式をご確認ください。', '請確認電子郵件格式。'],
    fPhone: ['Phone', 'Số điện thoại', '電話番号', '聯絡電話'],
    phPhone: ['+82 10-0000-0000', '+84 90 000 0000', '+81 90-0000-0000', '+886 900-000-000'],
    fMarket: ['Country · city', 'Quốc gia · thành phố', '国・都市', '國家 · 城市'],
    phMarket: ['e.g. Seoul, Korea / Nha Trang, Vietnam', 'VD: Nha Trang, Việt Nam', '例：韓国 ソウル / 日本 東京', '例：韓國 首爾 / 台灣 台北'],
    fCategory: ['Category', 'Ngành', '業種', '業別'],
    cat1: ['Korean · restaurant', 'Món Hàn · nhà hàng', '韓国料理 · 飲食店', '韓式料理 · 餐廳'],
    cat2: ['Café · bakery', 'Cà phê · bánh', 'カフェ · ベーカリー', '咖啡 · 烘焙'],
    cat3: ['Seafood · BBQ', 'Hải sản · thịt nướng', '海鮮 · 焼肉', '海鮮 · 燒肉'],
    cat4: ['Spa · stay · experience', 'Spa · lưu trú · trải nghiệm', 'スパ · 宿泊 · 体験', 'SPA · 住宿 · 體驗'],
    cat5: ['Other store', 'Cửa hàng khác', 'その他の店舗', '其他店家'],
    fSize: ['Number of stores', 'Số cửa hàng', '店舗数', '店家數量'],
    size1: ['One', '1 quán', '1店', '1 家'],
    size2: ['2–5', '2–5 quán', '2〜5店', '2–5 家'],
    size3: ['6–20', '6–20 quán', '6〜20店', '6–20 家'],
    size4: ['20+', 'Trên 20 quán', '20店以上', '20 家以上'],
    fLang: ['Answer languages', 'Ngôn ngữ trả lời', '対応言語', '應對語言'],
    langKo: ['Korean', 'Tiếng Hàn', '韓国語', '韓語'],
    langKoEn: ['Korean + English', 'Hàn + Anh', '韓国語 + 英語', '韓語 + 英語'],
    langAll: ['Korean + English + Vietnamese', 'Hàn + Anh + Việt', '韓国語 + 英語 + ベトナム語', '韓語 + 英語 + 越南語'],
    fMessage: ['What is most painful right now', 'Điều khó chịu nhất hiện nay', 'いま一番困っていること', '目前最困擾的事'],
    phMessage: [
      'e.g. Booking calls keep coming during service so I cannot leave the floor. I also repeat the same parking explanation every day.',
      'VD: Điện thoại hỏi đặt bàn gọi liên tục giờ cao điểm nên tôi không rời sảnh được. Ngày nào cũng phải nhắc lại chỗ đỗ xe.',
      '例：営業中に予約の電話が続いてホールを離れられません。駐車の説明も毎回繰り返しています。',
      '例：營業中訂位電話一直來，沒辦法離開外場。停車說明也要每天重複講。'
    ],
    consentText: [
      'I agree to KRSYS collecting and using the store name, email and phone number to respond to this enquiry. The record is kept only for that purpose, and I can ask for deletion after the reply.',
      'Tôi đồng ý để KRSYS thu thập và sử dụng tên cửa hàng, email, số điện thoại để phản hồi yêu cầu này. Thông tin chỉ lưu cho mục đích đó và tôi có thể yêu cầu xoá sau khi được phản hồi.',
      'お問い合わせ対応のため、店舗名・メールアドレス・電話番号を収集・利用することに同意します。受付記録は対応目的にのみ保管し、返信後に削除を依頼できます。',
      '我同意 KRSYS 為回覆本次洽詢而蒐集與使用店家名稱、電子郵件與電話。紀錄僅用於回覆目的，回覆後可要求刪除。'
    ],
    submitBtn: ['Send request', 'Gửi yêu cầu', '申し込みを送る', '送出申請'],
    formNote: [
      'Sending posts to the AIDODO intake API (b2b-aidodo-api) for real, and a confirmation email goes to the address you enter. Please do not submit test entries.',
      'Gửi là đăng ký thật vào API tiếp nhận AIDODO (b2b-aidodo-api) và email xác nhận sẽ tới địa chỉ bạn nhập. Vui lòng không gửi thử.',
      '送信するとAIDODO受付API（b2b-aidodo-api）に実際に登録され、ご入力のメールに受付確認メールが届きます。テスト送信はお控えください。',
      '送出即會實際登錄到 AIDODO 受理 API（b2b-aidodo-api），並寄送確認信到您填寫的信箱。請勿送出測試資料。'
    ],
    planTitle: ['What happens next', 'Sau khi gửi', '受付後の流れ', '受理後流程'],
    t1t: ['Confirmation', 'Xác nhận', '受付確認', '受理確認'],
    t1p: ['A confirmation email goes out at once and a manager reviews the request.', 'Email xác nhận gửi ngay và người phụ trách xem xét yêu cầu.', 'お申し込みと同時に確認メールが届き、担当者が内容を確認します。', '申請後立即寄出確認信，負責人會確認內容。'],
    t2t: ['Store profile', 'Chuẩn hoá hồ sơ quán', '店舗情報の整理', '整理店家資訊'],
    t2p: ['We confirm menu, parking and reservation rules with you to decide what the AI may read.', 'Chúng tôi xác nhận thực đơn, chỗ đỗ xe, quy định đặt bàn để quyết định AI được đọc gì.', 'メニュー・駐車・予約ルールをオーナーと確認し、AIが読む項目を決めます。', '與老闆確認菜單、停車與訂位規則，決定 AI 可讀取的項目。'],
    t3t: ['Store rollout', 'Áp dụng tại quán', '店舗適用', '店家套用'],
    t3p: ['Guest replies, bookings and promo material run in the real store, then we fix the scope.', 'Trả lời khách, đặt bàn và ấn phẩm chạy thật tại quán, sau đó chốt phạm vi.', 'お客様対応・予約・販促物を実際の店舗で使い、範囲を確定します。', '在實際店家使用顧客應對、訂位與宣傳物，再確定範圍。'],
    contactTitle: ['Talk to us', 'Liên hệ trực tiếp', '直接のお問い合わせ', '直接洽詢'],
    contactHours: ['Weekdays 09:00–18:00 (KST)', 'Ngày làm việc 09:00–18:00 (KST)', '平日 09:00–18:00 (KST)', '平日 09:00–18:00（KST）'],
    linkAccount: ['My account', 'Tài khoản', 'マイアカウント', '我的帳戶'],
    linkLino: ['AIDODO · Lino', 'AIDODO · Lino', 'AIDODO · 作家リノ', 'AIDODO · 作家 Lino'],
    pancCardLink: ['Open the owner-direct line with your AI assistant card ↗', 'Mở kênh trực tiếp chủ quán bằng danh thiếp trợ lý AI ↗', 'AI秘書名刺でオーナー直通窓口を開く ↗', '以 AI 助理名片開啟老闆直通窗口 ↗'],
    pancCardHint: ['sample of an AI assistant card link', 'mẫu liên kết danh thiếp trợ lý AI', 'AI秘書名刺連携の例です', 'AI 助理名片連結範例'],
    microMarkets: ['Seoul · Nha Trang · Tokyo · Taipei', 'Seoul · Nha Trang · Tokyo · Đài Bắc', 'ソウル · ニャチャン · 東京 · 台北', '首爾 · 芽莊 · 東京 · 台北'],
    roleEyebrow: ['Roles · KAMF · AI search optimisation · AI assistant card', 'Vai trò · KAMF · tối ưu tìm kiếm AI · danh thiếp trợ lý AI', '役割 · KAMF・AI検索最適化・AI秘書名刺', '角色分工 · KAMF · AI 搜尋最佳化 · AI 助理名片'],
    roleKamfWho: ['Guest ↔ store', 'Khách ↔ quán', 'お客様 ↔ 店舗', '客人 ↔ 店家'],
roleKamfDesc: [
      'Public basics organised for AI, owner sign-in and free start, and <b>AI customer response</b> — menu, bookings and courses, <b>Verified by KAMF</b> proof of visit, and the owner’s in-house AI assistant',
      'Sắp xếp thông tin cơ bản công khai cho AI, đăng nhập·bắt đầu miễn phí của chủ quán và <b>AI trả lời khách</b> — thực đơn, đặt chỗ, gói dịch vụ, xác minh lượt đến <b>Verified by KAMF</b> và trợ lý AI nội bộ',
      '公開基本情報のAI向け整理とオーナーのログイン・無料開始、<b>AI顧客対応</b> — メニュー・予約・コース案内、<b>Verified by KAMF</b> の実来店検証、社内AI秘書',
      '把公開基本資訊整理給 AI，老闆登入與免費開始，以及 <b>AI 顧客應對</b> — 菜單、預約、課程說明，<b>Verified by KAMF</b> 到店驗證，與內部 AI 助理'
    ],
    roleGeoWho: ['Store ↔ AI search', 'Quán ↔ tìm kiếm AI', '店舗 ↔ AI検索', '店家 ↔ AI 搜尋'],
    roleGeoDesc: ['Technical measurement and improvement of how AI search reads the store — llms.txt, JSON-LD and citation checks (geo.aidodo.kr)', 'Đo và cải thiện kỹ thuật cách AI đọc quán — llms.txt, JSON-LD và kiểm tra trích dẫn (geo.aidodo.kr)', 'AI検索が店舗をどう読むかの<b>技術的な測定・改善</b> — llms.txt・JSON-LD・引用点検（geo.aidodo.kr）', 'AI 搜尋如何讀取店家的<b>技術測量與改善</b> — llms.txt、JSON-LD、引用檢查（geo.aidodo.kr）'],
    rolePancWho: ['Owner and people ↔ agencies, companies', 'Chủ quán và cá nhân ↔ đại lý, doanh nghiệp', 'オーナー・個人 ↔ 代理店・企業', '老闆與個人 ↔ 代理商、企業'],
    rolePancDesc: ['Verified business identity, and a <b>direct line for advance negotiation</b> with travel agencies, agencies and B2B partners', 'Xác thực danh tính doanh nghiệp, và <b>kênh trực tiếp để đàm phán trước</b> với đại lý du lịch, đại lý và đối tác B2B', '実在事業者の身元保証と、旅行代理店・エージェンシー・B2B提携の<b>事前交渉の直通窓口</b>', '實存商家的身分保證，以及與旅行社、代理商、B2B 合作<b>事前協商的直通窗口</b>'],
    /* 2026-12-17 파일럿 · 요금 (증거 사다리) */
hnK: [
      'Now · recruiting owner-registered stores',
      'Hiện tại · tuyển quán chủ đăng ký',
      '現在 · オーナー登録店舗を募集中',
      '目前 · 招募老闆登錄店家'
    ],
hnT: [
      'Built on the AIDODO integrated DB base pool · recruiting an owner sign-in & free start pilot of 100 stores in one neighbourhood and one category',
      'Trên nền CSDL tích hợp AIDODO · đang tuyển thử nghiệm 100 quán chủ đăng nhập và bắt đầu miễn phí trong một khu phố, một ngành',
      'AIDODO統合DBの基礎プールの上で · 一つの街・一つの業種100店のオーナーのログイン無料開始パイロットを募集中',
      '建立在 AIDODO 整合資料庫基礎池上 · 正招募一個街區、一個業別 100 家的老闆登入·免費開始試辦'
    ],
hnD: [
      'The stores on the map are public basic info from the AIDODO integrated DB. Stores the owner has not confirmed are marked “unregistered (owner-unconfirmed) info”; booking, enquiries and coordination open only for stores whose owner has signed in and started free.',
      'Các quán trên bản đồ là thông tin cơ bản công khai từ CSDL tích hợp AIDODO. Quán chủ chưa xác nhận được ghi “thông tin chưa đăng ký (chủ quán chưa xác nhận)”; đặt chỗ, tư vấn, điều phối chỉ mở với quán chủ đã đăng nhập và bắt đầu miễn phí.',
      '地図に載っている店舗はAIDODO統合DBの公開基本情報です。オーナーが確認していない店舗は「未登録（オーナー未確認）情報」と表示し、予約・問い合わせ・調整はオーナーがログインして無料開始した店舗だけ開きます。',
      '地圖上的店家是 AIDODO 整合資料庫的公開基本資訊。老闆未確認的店家標示為「未登錄（老闆未確認）資訊」，預約、諮詢與協調只對老闆登入並免費開始的店家開放。'
    ],
    /* hid 2026-12-31 (원문 보존 · 카메라·시선 센서·음악 리모컨 비노출):
    hnP: ['Basic KAMF free · camera/gaze sensor and music remote basic connection free (pilot in preparation) · prices shown only for add-ons when used', 'KAMF cơ bản miễn phí · camera/cảm biến ánh nhìn và kết nối cơ bản điều khiển nhạc miễn phí (đang chuẩn bị thí điểm) · chỉ hiện giá cho tính năng thêm khi dùng', '基本KAMF無料 · カメラ・視線センサー・音楽リモコンの基本接続無料（試験準備中）· 追加機能のみ使うときに価格表示', '基本 KAMF 免費 · 相機・視線感測器・音樂遙控基本連接免費（試辦準備中）· 只有加值功能在使用時顯示價格'],
    */
    hnP: ['Basic KAMF free · prices shown only for add-ons when used', 'KAMF cơ bản miễn phí · chỉ hiện giá cho tính năng thêm khi dùng', '基本KAMF無料 · 追加機能のみ使うときに価格表示', '基本 KAMF 免費 · 只有加值功能在使用時顯示價格'],
    prEyebrow: ['Pricing · basic KAMF is free', 'Giá · KAMF cơ bản miễn phí', '料金 · 基本KAMF無料', '費用 · 基本 KAMF 免費'],
    prH2: ['Basic KAMF is free; only add-ons show a price when you use them', 'KAMF cơ bản miễn phí; chỉ tính năng thêm mới hiện giá khi bạn dùng', '基本KAMFは無料、追加機能だけ使うときに価格を確認します', '基本 KAMF 免費，只有加值功能在使用時才看價格'],
    /* hid 2026-12-31 (원문 보존 · 카메라·시선 센서·음악 리모컨 비노출):
    prLead: ['Basic KAMF (store registration, map listing, basic AI response in 5 languages, owner AI manager) is free — no payment and no card. The camera/gaze sensor (decided on-device, text only is sent) and the music remote basic connection are also free and are being prepared for pilot. Only cost-bearing add-ons such as detailed GEO analysis, external AI calls, market/competitor reports and message/Alimtalk sending show a per-feature price before you turn them on, and you use them only when you choose. No auto-charge.', 'KAMF cơ bản (đăng ký quán, niêm yết bản đồ, AI trả lời cơ bản 5 ngôn ngữ, trợ lý AI chủ quán) miễn phí — không thanh toán, không cần thẻ. Camera/cảm biến ánh nhìn (xử lý trên thiết bị, chỉ gửi văn bản) và kết nối cơ bản điều khiển nhạc cũng miễn phí và đang chuẩn bị thí điểm. Chỉ các tính năng thêm có chi phí thực như phân tích GEO chi tiết, gọi AI bên ngoài, báo cáo khu vực/đối thủ, gửi tin nhắn/Alimtalk mới hiện giá từng tính năng trước khi bật, và bạn chỉ dùng khi tự chọn. Không tự động trừ tiền.', '基本KAMF（店舗登録・地図掲載・5言語の基本AI応答・オーナーAIマネージャー）は無料で、決済・カード登録はありません。カメラ・視線センサー（オンデバイスで判断しテキストのみ送信）と音楽リモコンの基本接続も無料で、現在試験準備中です。GEO精密分析・外部AI呼び出し・商圏／競合レポート・メッセージ／Alimtalk送信など、原価がかかる追加機能だけ実際に有効にするとき機能別の価格を先に表示し、オーナーが選んだときだけ利用します。自動請求はありません。', '基本 KAMF（店家登錄、地圖列示、五種語言基本 AI 應對、老闆 AI 管理者）免費，不需付款或綁卡。相機・視線感測器（在裝置端判斷、只傳送文字）與音樂遙控基本連接也免費，目前試辦準備中。只有真正耗費成本的加值功能——GEO 精密分析、呼叫外部 AI、商圈／競爭報告、訊息／Alimtalk 發送等——會在開啟前先顯示各功能價格，由您選擇後才使用。不會自動扣款。'],
    */
    prLead: ['Basic KAMF (store registration, map listing, basic AI response in 5 languages, owner AI manager) is free — no payment and no card. Only cost-bearing add-ons such as detailed GEO analysis, external AI calls, market/competitor reports and message/Alimtalk sending show a per-feature price before you turn them on, and you use them only when you choose. No auto-charge.', 'KAMF cơ bản (đăng ký quán, niêm yết bản đồ, AI trả lời cơ bản 5 ngôn ngữ, trợ lý AI chủ quán) miễn phí — không thanh toán, không cần thẻ. Chỉ các tính năng thêm có chi phí thực như phân tích GEO chi tiết, gọi AI bên ngoài, báo cáo khu vực/đối thủ, gửi tin nhắn/Alimtalk mới hiện giá từng tính năng trước khi bật, và bạn chỉ dùng khi tự chọn. Không tự động trừ tiền.', '基本KAMF（店舗登録・地図掲載・5言語の基本AI応答・オーナーAIマネージャー）は無料で、決済・カード登録はありません。GEO精密分析・外部AI呼び出し・商圏／競合レポート・メッセージ／Alimtalk送信など、原価がかかる追加機能だけ実際に有効にするとき機能別の価格を先に表示し、オーナーが選んだときだけ利用します。自動請求はありません。', '基本 KAMF（店家登錄、地圖列示、五種語言基本 AI 應對、老闆 AI 管理者）免費，不需付款或綁卡。只有真正耗費成本的加值功能——GEO 精密分析、呼叫外部 AI、商圈／競爭報告、訊息／Alimtalk 發送等——會在開啟前先顯示各功能價格，由您選擇後才使用。不會自動扣款。'],
    pr1n: ['₩0', '0 KRW', '0ウォン', '0 韓元'],
    pr1t: ['Basic KAMF free', 'KAMF cơ bản miễn phí', '基本KAMF無料', '基本 KAMF 免費'],
    pr1p: ['Store registration and map listing (₩0 setup) · menu, hours and booking rules set up · basic AI response in 5 languages · owner AI manager · no payment or card', 'Đăng ký quán · niêm yết bản đồ (phí đăng ký 0 KRW) · sắp xếp thực đơn, giờ mở, quy tắc đặt chỗ · AI trả lời cơ bản 5 ngôn ngữ · trợ lý AI chủ quán · không thanh toán, không cần thẻ', '店舗登録・地図掲載（登録料0ウォン）· メニュー・営業時間・予約ルールの整理 · 5言語の基本AI応答 · オーナーAIマネージャー · 決済・カード登録なし', '店家登錄・地圖列示（登錄費 0 韓元）· 整理菜單、營業時間、預約規則 · 五種語言基本 AI 應對 · 老闆 AI 管理者 · 不需付款或綁卡'],
    pr2n: ['Free · pilot in preparation', 'Miễn phí · đang chuẩn bị thí điểm', '無料・試験準備中', '免費 · 試辦準備中'],
    /* hid 2026-12-31 (원문 보존 · 카메라·시선 센서·음악 리모컨 비노출):
    pr2t: ['Camera/gaze sensor · music remote basic connection', 'Camera/cảm biến ánh nhìn · kết nối cơ bản điều khiển nhạc', 'カメラ・視線センサー · 音楽リモコン基本接続', '相機・視線感測器 · 音樂遙控基本連接'],
    */
    pr2t: ['Basic connection feature', 'Tính năng kết nối cơ bản', '基本接続機能', '基本連接功能'],
    /* hid 2026-12-31 (원문 보존 · 카메라·시선 센서·음악 리모컨 비노출):
    pr2p: ['The gaze sensor decides on-device and sends text only · the music remote helps switch the owner’s own account · pilot in preparation · free', 'Cảm biến ánh nhìn xử lý trên thiết bị và chỉ gửi văn bản · điều khiển nhạc hỗ trợ chuyển tài khoản của chính chủ quán · đang chuẩn bị thí điểm · miễn phí', '視線センサーはオンデバイスで判断しテキストのみ送信 · 音楽リモコンはオーナーご自身のアカウント切替を補助 · 試験準備中 · 無料', '視線感測器在裝置端判斷並只傳送文字 · 音樂遙控協助切換老闆本人帳號 · 試辦準備中 · 免費'],
    */
    pr2p: ['Pilot in preparation · free', 'Đang chuẩn bị thí điểm · miễn phí', '試験準備中 · 無料', '試辦準備中 · 免費'],
    pr3n: ['Only when used', 'Chỉ khi dùng', '使うときだけ', '使用時才'],
    pr3t: ['Cost-bearing add-ons (optional)', 'Tính năng thêm có chi phí (tùy chọn)', '原価のかかる追加機能（選択）', '耗費成本的加值功能（選用）'],
    pr3p: ['Detailed GEO analysis · external AI calls · market/competitor reports · message/Alimtalk sending — per-feature price shown before switching on · only when the owner chooses · no auto-charge', 'Phân tích GEO chi tiết · gọi AI bên ngoài · báo cáo khu vực/đối thủ · gửi tin nhắn/Alimtalk — hiện giá từng tính năng trước khi bật · chỉ khi chủ quán chọn · không tự động trừ tiền', 'GEO精密分析 · 外部AI呼び出し · 商圏／競合レポート · メッセージ／Alimtalk送信など — 有効にする前に機能別の価格を先に表示 · オーナーが選んだときだけ · 自動請求なし', 'GEO 精密分析 · 呼叫外部 AI · 商圈／競爭報告 · 訊息／Alimtalk 發送等 —— 開啟前先顯示各功能價格 · 只有老闆選擇時 · 不會自動扣款'],
    prNote: ['Add-on prices are shown per feature before you switch them on — for example the separate optional GEO precision product (GEO Monitoring Standard) is KRW 99,000/month (VAT excluded), and free during the Jan–Mar 2027 open test (no auto-charge). Any feature without a set price is confirmed in writing first. KAMF handles the free store start and AI customer response; technical measurement and improvement in AI search is handled by the separate AI search optimisation service (geo.aidodo.kr).', 'Giá tính năng thêm được hiện theo từng tính năng trước khi bật — ví dụ sản phẩm tối ưu GEO riêng (GEO Monitoring Standard) là 99.000 KRW/tháng (chưa gồm VAT) và miễn phí trong thời gian thử nghiệm mở tháng 1–3/2027 (không tự động trừ tiền). Tính năng chưa có giá sẽ được báo trước bằng văn bản. KAMF phụ trách quán bắt đầu miễn phí và AI trả lời khách; đo và cải thiện kỹ thuật trong tìm kiếm AI do dịch vụ tối ưu tìm kiếm AI riêng (geo.aidodo.kr) phụ trách.', '追加機能の価格は有効にする前に機能別に先に表示します — 例：別途のGEO精密最適化商品（GEOモニタリング スタンダード）は月99,000ウォン（VAT別）で、2027年1〜3月のオープンテスト期間は利用料0ウォン・自動請求なしです。価格が未定の機能は先に書面で案内します。KAMFは店舗の無料開始とAI顧客対応を、AI検索での技術測定・改善は別サービスのAI検索最適化（geo.aidodo.kr）が担当します。', '加值功能的價格會在開啟前依功能先行顯示 —— 例如另計的 GEO 精準優化商品（GEO 監測標準版）每月 99,000 韓元（不含 VAT），2027 年 1~3 月開放測試期間使用費 0 元、不會自動扣款；尚未定價的功能會先以書面告知。KAMF 負責店家免費開始與 AI 顧客應對；AI 搜尋的技術測量與改善由另行提供的 AI 搜尋最佳化服務（geo.aidodo.kr）負責。'],
    /* footer */
footTag: [
      'Store basics are already public. KAMF organises them so AI can find them easily, and once the owner signs in and starts free, AI answers up to the menu, bookings and enquiries. It also builds the AI manager that works inside the store.',
      'Thông tin cơ bản của quán đã công khai. KAMF sắp xếp để AI dễ tìm, và khi chủ quán đăng nhập, bắt đầu miễn phí thì AI trả lời đến thực đơn, đặt chỗ, tư vấn. KAMF cũng tạo trợ lý AI làm việc trong quán.',
      '店舗の基本情報はすでに公開されています。KAMFはAIが探しやすい形に整理し、オーナーがログインして無料開始するとメニュー・予約・問い合わせまでAIが応対します。店舗の中で働くAIマネージャーも一緒につくります。',
      '店家基本資訊早已公開。KAMF 整理成 AI 容易找到的樣貌，老闆登入並免費開始後，菜單、預約與諮詢都由 AI 應對。也一併打造在店內工作的 AI 管理者。'
    ],
    ecoKicker: ['Related sites · AIDODO ecosystem', 'Trang liên quan · Hệ sinh thái AIDODO', '関連サイト · AIDODOエコシステム', '相關網站 · AIDODO 生態圈'],
    ecoLead: ['Twelve sites run by the same team and the same engine.', 'Mười hai trang do cùng một đội và cùng một engine vận hành.', '同じチームとエンジンが運営する12のサイトです。', '由同一團隊與同一引擎營運的十二個網站。'],
    ecoAxcN: ['AXC · Hands-on AX consulting', 'AXC · Tư vấn AX thực chiến', 'AXC · 実践AXコンサルティング', 'AXC · 實戰 AX 顧問'],
    ecoAxcR: ['From AX diagnosis to execution — the entry point for a company', 'Từ chẩn đoán AX đến thực thi — cửa vào AX của doanh nghiệp', 'AX経営診断から実行まで — 企業AXの入口', '從 AX 診斷到落地執行 —— 企業 AX 的入口'],
    ecoGeoN: ['AIDODO AI search optimisation · audit', 'AIDODO tối ưu tìm kiếm AI · đo lường', 'AIDODO AI検索最適化・実測', 'AIDODO AI 搜尋最佳化 · 實測'],
    ecoGeoR: ['Does ChatGPT or Gemini read your shop or company? Score and fixes', 'ChatGPT · Gemini có đọc được quán/công ty bạn? Điểm số và cách sửa', 'ChatGPT・Geminiが読めているか実測し、点数と改善策を出す', 'ChatGPT、Gemini 讀得到你的店或公司嗎？實測分數與改善處方'],
    ecoTradeN: ['AIDODO Trade · Global AI trade market', 'AIDODO Trade · Chợ thương mại AI toàn cầu', 'AIDODO Trade · グローバルAI貿易市場', 'AIDODO Trade · 全球 AI 贸易市场'],
    ecoTradeR: ['AI assistants match and negotiate supply offers and RFQs 24/7 — free listing and matching, 2–3% of FOB on a closed deal, non-custodial', 'Trợ lý AI ghép nối·đàm phán chào bán và RFQ 24/7 — đăng ký·ghép nối miễn phí, thành công thu 2–3% FOB không giữ tiền', 'AIアシスタントが24時間オファー・RFQをマッチング・交渉 — 掲載・マッチング無料、成約時FOB 2〜3%非預託', 'AI 助手 24 小时匹配·谈判供应报价与 RFQ — 入驻·匹配免费，成交时 FOB 2~3% 非托管'],
    ecoJobN: ['AIDODO Job · Global work & stay', 'AIDODO Job · Việc làm & lưu trú toàn cầu', 'AIDODO Job · グローバル雇用・滞在', 'AIDODO Job · 全球就业·居留'],
    ecoJobR: ['Country visa, stay and immigration cases and experience reviews — Stage 1 safe open (free)', 'Trường hợp thị thực·lưu trú·xuất nhập cảnh theo quốc gia và đánh giá trải nghiệm — mở an toàn giai đoạn 1 (miễn phí)', '国別のビザ・滞在・入出国事例と体験レビュー — 第1段階の安全公開（無料）', '各国签证·居留·出入境案例与体验评价 — 第一阶段安全开放（免费）'],
    eco1n: ['AIDODO · Lino', 'AIDODO · Lino', 'AIDODO · 作家リノ', 'AIDODO · 作家 Lino'],
    eco1r: ['Unmanned AX diagnosis — one workstream, a 4-page report', 'Chẩn đoán AX tự vận hành — một việc, báo cáo 4 trang', '無人AX経営診断 — 一つの業務を4ページの診断書に', '無人 AX 經營診斷 —— 一項工作變成四頁診斷書'],
    eco2n: ['AIDODO B2B · Global trade', 'AIDODO B2B · Thương mại', 'AIDODO B2B · グローバルトレード', 'AIDODO B2B · 全球貿易'],
    eco2r: ['Cross-border sourcing desk across seven verticals', 'Bàn nguồn hàng xuyên biên giới 7 ngành', '7業種の越境ソーシング・貿易仲介デスク', '七大類跨境採購 · 貿易仲介服務'],
    eco3n: ['AX Cloud', 'AX Cloud', 'AX Cloud', 'AX Cloud'],
    eco3r: ['The same engine inside your company — enterprise AI work infrastructure', 'Cùng engine cho doanh nghiệp bạn — hạ tầng AI', '同じエンジンを自社に — 企業向けAI業務インフラ', '把同一引擎帶進你的公司 —— 企業 AI 工作基礎設施'],
    eco4n: ['AIDODO AI Outsourcing', 'AIDODO AI Outsourcing', 'AIDODO AIアウトソーシング', 'AIDODO AI 委外'],
    eco4r: ['Call centre, CS, trade documents and settlement — AI BPO', 'Tổng đài, CS, chứng từ, đối soát — AI BPO', 'コールセンター・CS・輸出入書類・精算のAI BPO', '客服中心 · CS · 進出口文件 · 結算的 AI BPO'],
    eco5n: ['AIDODO Pay', 'AIDODO Pay', 'AIDODO Pay', 'AIDODO Pay'],
    eco5r: ['Cross-border payment and settlement routing (non-custodial)', 'Định tuyến thanh toán · quyết toán (không giữ tiền)', '海外決済・精算ルーティング（非預託）', '跨境付款 · 結算路由（非託管）'],
    eco6n: ['AIDODO PRO · Expert twin market', 'AIDODO PRO · Chợ bản sao chuyên gia', 'AIDODO PRO · 専門家の分身マーケット', 'AIDODO PRO · 專家分身市集'],
    eco6r: ['Verified experts’ AI assistant cards take the first consultation and pre-arrangement, 24/7 — 5 languages, PWA', 'Danh thiếp trợ lý AI của chuyên gia đã xác minh tư vấn và sắp xếp trước 24/7 — 5 ngôn ngữ, PWA', '検証済み専門家のAI秘書名刺が24時間先に相談・事前調整 — 5言語・PWA', '經認證專家的 AI 助理名片 24 小時先行諮詢與事前協調 — 5 種語言、PWA'],
    eco7n: ['AIDODO Showcase · Life and judgement record', 'AIDODO Showcase · Nhật ký đời sống & phán đoán', 'AIDODO Showcase · 人生と判断の記録', 'AIDODO Showcase · 人生與判斷紀錄'],
    eco7r: ['One line is enough — it is sorted into a record, and judgement cases feed market research and hiring matches', 'Một dòng là đủ — được sắp xếp thành hồ sơ, phán đoán thành dữ liệu thị trường và tuyển dụng', 'メモ一行で整理・記録 — 判断の事例が市場調査・採用マッチングへ', '一行備忘即可整理成紀錄 — 判斷案例連結市場調查與人才媒合'],
    eco8n: ['KAMF · Store AI manager', 'KAMF · Quản lý AI cho quán', 'KAMF · 店舗AIマネージャー', 'KAMF · 店家 AI 管理者'],
    eco8r: ['Guest ↔ store — bookings, guidance, proof of visit · the owner’s SNS and tax assistant', 'Khách ↔ quán — đặt chỗ, hướng dẫn, xác minh ghé thăm · trợ lý SNS và thuế cho chủ quán', 'お客様 ↔ 店舗 — 予約・案内・実来店検証 · オーナーのSNS・税務アシスタント', '顧客 ↔ 店家 —— 預約、指引、實地到訪驗證 · 老闆的 SNS 與稅務助理'],
    ecoBadge: ['Current site', 'Trang hiện tại', '現在のサイト', '目前網站'],
    legalProto: ['In pilot operation — sample screens are marked “example” and kept apart from real data.', 'Đang chạy thử — màn hình ví dụ được ghi rõ “ví dụ” và tách khỏi dữ liệu thật.', 'パイロット運用中 — 例の画面は「例」と明記し、実データと区別します。', '試辦營運中 — 範例畫面會標示「範例」，與真實資料區分。'],

    /* consent modal — 2026-12-21 로그인 = 무료 이용 동의 (체크박스 없음 · 결제 시에만 동의) */
    consentPriceT: ['Sign in and start free — no separate consent · consent only when you pay', 'Đăng nhập là bắt đầu miễn phí — không cần đồng ý riêng · chỉ đồng ý khi thanh toán', 'ログインだけで別同意なしに無料開始・同意は決済のときだけ', '只要登入就免另外同意、免費開始 · 只有付款時才同意'],
    consentPriceD: ['Basic KAMF free · no payment or card · paid add-ons show a price only when you actually turn them on, and only when the owner chooses · no auto-charge', 'KAMF cơ bản miễn phí · không thanh toán hay cần thẻ · tính năng thêm trả phí chỉ hiện giá khi bạn thực sự bật và chỉ khi chủ quán chọn · không tự động trừ tiền', '基本KAMF無料 · 決済・カード登録なし · 有料追加機能は実際に有効にするとき価格を先に表示し、オーナーが選んだときだけ · 自動請求なし', '基本 KAMF 免費 · 不需付款或綁卡 · 付費加值功能只在實際開啟時先顯示價格，且由老闆自行選擇 · 不會自動扣款'],
    consentFreeStartT: ['When does free start? — from the day you sign in and start', 'Miễn phí bắt đầu khi nào? — từ ngày bạn đăng nhập và bắt đầu', '無料はいつから？ — ログインして開始した日から', '免費從何時開始？—— 從登入並開始的當天起'],
    consentFreeStartD: ['Free starts the day you sign in and start your store — not after a staff check. Basic KAMF stays free — no payment and no card.', 'Miễn phí bắt đầu ngày bạn đăng nhập và bắt đầu quán — không chờ nhân viên xác nhận. KAMF cơ bản miễn phí luôn — không thanh toán, không cần thẻ.', 'オーナーアカウントでログインして店舗を開始した日から無料が始まります（担当の確認待ちはありません）。基本KAMFは無料のまま、決済・カード登録はありません。', '從老闆帳號登入並開始店家的當天起，免費立即開始（不用等同仁確認）。基本 KAMF 持續免費，不需付款或綁卡。'],
    consentStep1: ['① Sign-in = free-use consent — a signed-in owner starts basic KAMF free right away, with no extra checkbox.', '① Đăng nhập = đồng ý dùng miễn phí — chủ quán đã đăng nhập bắt đầu ngay KAMF cơ bản miễn phí, không cần tích thêm.', '① ログイン＝無料利用の同意 — ログイン済みのオーナーは追加チェックなしで基本KAMFをすぐ無料開始します。', '① 登入＝免費使用同意 —— 登入的老闆不用再勾選，立即免費開始基本 KAMF。'],
    consentStep2: ['② Starts now — your counter QR, AI replies for bookings and enquiries, regular guest notes and coupons turn on.', '② Bắt đầu ngay — QR tại quầy, AI trả lời đặt chỗ · hỏi đáp, quản lý khách quen và mã giảm giá được bật.', '② すぐ開始 — レジQR・AI応答（予約・問い合わせ）・常連管理・クーポンが開きます。', '② 立即開始 —— 櫃台 QR、AI 預約與詢問應對、常客管理與優惠券都會開啟。'],
    consentStep3: ['③ Consent only for paid add-ons when switched on — when you actually turn on a cost-bearing add-on, its price is shown first and payment consent, Terms and Privacy Policy are collected together at that time.', '③ Chỉ đồng ý với tính năng thêm trả phí khi bật — khi thực sự bật tính năng thêm có chi phí, giá được hiện trước và đồng ý thanh toán, Điều khoản, Chính sách riêng tư được thu cùng lúc.', '③ 有料追加機能は有効にするときだけ同意 — 原価のかかる追加機能を実際に有効にするとき、機能別の価格を先に表示し、決済の同意・利用規約・プライバシーポリシーをそのときまとめて伺います。', '③ 付費加值功能只在開啟時同意 —— 實際開啟耗費成本的加值功能時，先顯示該功能價格，並同時收集付款同意、服務條款與隱私權政策。'],
    consentAllT: ['Agree to all', 'Đồng ý tất cả', 'すべて同意', '全部同意'],
    consentAllD: ['Checks all five items below after you review them. You can still pick items one by one.', 'Chọn cả 5 mục bên dưới sau khi bạn xem. Bạn vẫn có thể chọn từng mục.', '下の5項目をすべて確認してオンにします。項目ごとに選ぶこともできます。', '確認後勾選下方 5 個項目。也可以逐項選擇。'],
    consentTermsT: ['I agree to the Terms of Service and the Privacy Policy (required)', 'Tôi đồng ý Điều khoản dịch vụ và Chính sách riêng tư (bắt buộc)', '利用規約およびプライバシーポリシーに同意します（必須）', '我同意服務條款與隱私權政策（必填）'],
    consentTermsLink1: ['Terms of Service', 'Điều khoản dịch vụ', '利用規約', '服務條款'],
    consentTermsLink2: ['Privacy Policy', 'Chính sách riêng tư', 'プライバシーポリシー', '隱私權政策'],
    modalTitle: ['Start my store free', 'Bắt đầu miễn phí quán của tôi', '自店を無料で開始', '免費開始我的店家'],
    modalLead: ['A signed-in owner starts free right away — no separate consent.', 'Chủ quán đã đăng nhập bắt đầu miễn phí ngay — không cần đồng ý riêng.', 'ログイン済みのオーナーは別同意なしですぐ無料開始します。', '已登入的老闆不用另外同意，立即免費開始。'],
    cb1: ['Basic details', 'Thông tin cơ bản', '基本情報', '基本資料'],
    cb1d: ['Name · address · phone · opening hours', 'Tên · địa chỉ · điện thoại · giờ mở cửa', '店名 · 住所 · 電話 · 営業時間', '店名 · 地址 · 電話 · 營業時間'],
    cb2: ['Menu and prices', 'Thực đơn và giá', 'メニューと価格', '菜單與價格'],
    cb2d: ['Signature dishes · price range · allergen notes', 'Món chính · khoảng giá · lưu ý dị ứng', '看板メニュー · 価格帯 · アレルギー案内', '招牌菜色 · 價位 · 過敏原說明'],
    cb3: ['Parking, transport, facilities', 'Đỗ xe, giao thông, tiện ích', '駐車・交通・設備', '停車 · 交通 · 設施'],
    cb3d: ['Spaces · public transport · child seats · wheelchair access', 'Số chỗ · giao thông công cộng · ghế trẻ em · xe lăn', '駐車台数 · 公共交通 · キッズチェア・車いす', '停車位數 · 大眾運輸 · 兒童椅 · 輪椅'],
    cb4: ['Reservation rules and enquiries', 'Quy định đặt bàn và tiếp nhận yêu cầu', '予約ルールと問い合わせ受付', '訂位規則與洽詢受理'],
    cb4d: ['Minimum party · break time · enquiries forwarded to the store', 'Số người tối thiểu · giờ nghỉ · yêu cầu chuyển tới quán', '予約可能人数 · 休憩時間 · 問い合わせを店舗へ転送', '可訂人數 · 休息時間 · 將洽詢轉給店家'],
    cb5: ['Owner-direct · agency/B2B line (AI assistant card)', 'Kênh trực tiếp chủ quán · đại lý/B2B (danh thiếp trợ lý AI)', 'オーナー直通・代理店/B2B提携窓口（AI秘書名刺）を連携', '連結老闆直通 · 代理商/B2B 窗口（AI 助理名片）'],
    cb5d: ['Travel agency, agency and B2B partnership enquiries connect straight to the owner’s AI assistant card, where the business identity is verified. Guest bookings stay with KAMF.', 'Yêu cầu từ đại lý du lịch, đại lý và đối tác B2B nối thẳng tới danh thiếp trợ lý AI của chủ quán nơi danh tính doanh nghiệp đã xác thực. Đặt chỗ của khách do KAMF xử lý.', '旅行代理店・エージェンシー・B2B提携の問い合わせを、実在事業者の身元が保証されたオーナーのAI秘書名刺へ直接つなぎます。お客様の予約はKAMFが処理します。', '旅行社、代理商與 B2B 合作洽詢會直接接到經實存商家身分保證的老闆 AI 助理名片。客人預約由 KAMF 處理。'],
    cbOwner: ['I am the owner of this store or a person authorised by the owner.', 'Tôi là chủ quán này hoặc người được chủ quán uỷ quyền.', '私はこの事業者のオーナー、またはオーナーから委任された担当者です。', '我是這家店的老闆，或經老闆授權的負責人。'],
    cbOwnerD: ['If not, ask for owner verification through the request form.', 'Nếu không, hãy yêu cầu xác minh chủ quán qua biểu mẫu.', 'そうでない場合は、申し込みフォームからオーナー確認を依頼してください。', '若否，請透過申請表請求老闆確認。'],
    modalNote: ['<b>Your sign-in is the consent.</b> When a signed-in owner starts a store, it is recorded right away with no extra consent checkbox. <b>Basic KAMF is free · no payment or card needed</b>. Only cost-bearing add-ons (detailed GEO analysis, external AI calls, market/competitor reports, message/Alimtalk sending and so on) show a per-feature price before they are turned on, and payment consent, Terms of Service and Privacy Policy are collected together at that time. Consent can be withdrawn at any time.', '<b>Đăng nhập là đồng ý.</b> Khi chủ quán đã đăng nhập bắt đầu quán, nội dung được ghi nhận ngay, không cần tích thêm đồng ý. <b>KAMF cơ bản miễn phí · không cần thanh toán hay thẻ</b>. Chỉ tính năng thêm có chi phí (phân tích GEO chi tiết, gọi AI bên ngoài, báo cáo khu vực/đối thủ, gửi tin nhắn/Alimtalk…) mới hiện giá từng tính năng trước khi bật, và đồng ý thanh toán, Điều khoản, Chính sách riêng tư được thu cùng lúc khi đó. Đồng ý có thể rút lại bất cứ lúc nào.', '<b>ログインがそのまま同意です。</b>ログイン済みのオーナーが店舗を開始すると、追加の同意チェックなしですぐに記録されます。<b>基本KAMFは無料・決済・カード登録なし</b>。原価のかかる追加機能（GEO精密分析・外部AI呼び出し・商圏／競合レポート・メッセージ／Alimtalk送信など）だけ、実際に有効にするとき機能別の価格を先に表示し、決済の同意・利用規約・プライバシーポリシーをそのときまとめて伺います。同意はいつでも撤回できます。', '<b>登入即為同意。</b>已登入的老闆開始店家時，不用再勾選同意就立即記錄。<b>基本 KAMF 免費 · 不需付款或綁卡</b>。只有耗費成本的加值功能（GEO 精密分析、呼叫外部 AI、商圈／競爭報告、訊息／Alimtalk 發送等）會在開啟前先顯示各功能價格，並同時收集付款同意、服務條款與隱私權政策。同意可隨時撤回。'],
    modalCancel: ['Cancel', 'Huỷ', 'キャンセル', '取消'],
    modalConfirm: ['Start free now', 'Bắt đầu miễn phí ngay', '今すぐ無料で開始', '立即免費開始'],

    /* consent modal — AI가 구글·네이버 URL을 찾아 연결 */
    consentLinkT: ['No need to find or type a Google or Naver URL', 'Bạn không cần tìm hay nhập URL Google, Naver', 'Google・NaverのURLを探して入力する必要はありません', '不需自行尋找或輸入 Google、Naver 網址'],
    consentLinkD: ['Once the owner signs in, the AI finds and connects the Google Maps and Naver Place URLs and business details by store name and address. The three fields below can stay empty; fill in only what differs.', 'Khi chủ quán đăng nhập, AI sẽ tìm và liên kết URL Google Maps, Naver Place cùng thông tin kinh doanh theo tên quán và địa chỉ. Ba ô dưới có thể để trống, chỉ điền nếu khác.', 'オーナーがログインすれば、店名・住所をもとにGoogleマップとNaverプレイスのURL、営業情報をAIが探して連携します。下の3項目は空欄で構いません（違う場合だけご記入ください）。', '老闆登入後，AI 會依店名與地址找出 Google 地圖、Naver Place URL 與營業資訊並連結。下方三欄可留空，只需填寫不同之處。'],
    consentName: ['Store name', 'Tên quán', '店名', '店名'],
    consentAddr: ['Address', 'Địa chỉ', '住所', '地址'],
    consentTel: ['Phone', 'Điện thoại', '電話', '電話'],
    'ph:consentName': ['Store name', 'Tên quán', '店名', '店名'],
    'ph:consentAddr': ['Address (optional)', 'Địa chỉ (không bắt buộc)', '住所（任意）', '地址（選填）'],
    'ph:consentTel': ['0507-1340-2450 (optional)', '0507-1340-2450 (không bắt buộc)', '0507-1340-2450（任意）', '0507-1340-2450（選填）'],

    /* aria labels */
    ariaMainNav: ['Main menu', 'Menu chính', 'メインメニュー', '主選單'],
    ariaLang: ['Language', 'Ngôn ngữ', '言語', '語言'],
    skipMain: ['Skip to content', 'Bỏ qua đến nội dung', '本文へスキップ', '跳至主要內容'],
    ariaBrand: ['KAMF AIDODO home', 'Trang chủ KAMF AIDODO', 'KAMF AIDODO ホーム', 'KAMF AIDODO 首頁'],
    ariaAiCard: ['What outside AIs ask', 'Điều AI bên ngoài hỏi', '外部AIが尋ねること', '外部 AI 會問什麼'],
    ariaFilter: ['Filters', 'Bộ lọc', '絞り込み', '篩選'],
    ariaClose: ['Close', 'Đóng', '閉じる', '關閉'],
    ariaWorkNav: ['Store work menu', 'Menu công việc của quán', '店舗業務メニュー', '店家工作選單'],
    ariaChatLog: ['Chat', 'Hội thoại', '会話', '對話'],
    ariaAttach: ['Attach a file', 'Đính kèm tệp', 'ファイル添付', '附加檔案'],
    ariaMic: ['Voice input', 'Nhập bằng giọng nói', '音声入力', '語音輸入'],
    ariaSend: ['Send', 'Gửi', '送信', '送出'],
    ariaSearch: ['Search stores', 'Tìm cửa hàng', '店舗検索', '搜尋店家'],
    ariaFootNav: ['Footer links', 'Liên kết chân trang', 'フッターリンク', '頁尾連結'],
    ariaPreview: ['Result preview', 'Xem trước kết quả', '結果プレビュー', '結果預覽'],
    ariaMessage: ['Message', 'Tin nhắn', 'メッセージ', '訊息'],

    /* 사장님 워크스페이스 (로그인·체험 후) */
    viewOwner: ['Owner home', 'Trang chủ chủ quán', 'オーナーホーム', '老闆首頁'],
    viewOwnerSub: ['Today · people and AI exposure', 'Hôm nay · người và AI', '本日の営業・人とAIへの表示', '今日營運 · 人與 AI 曝光'],
    viewEdit: ['Edit store info', 'Sửa thông tin quán', '店舗情報の編集', '編輯店家資料'],
    viewEditSub: ['Menu · hours · contact', 'Thực đơn · giờ · liên hệ', 'メニュー・営業時間・連絡先', '菜單 · 營業時間 · 聯絡'],
    viewReviews: ['Ratings and review analysis', 'Điểm và phân tích đánh giá', '評価・口コミ分析', '評分 · 評論分析'],
    viewReviewsSub: ['Google · Naver · nearby', 'Google · Naver · lân cận', 'グーグル・ネイバー・周辺', 'Google · Naver · 周邊'],
    viewArea: ['Nearby market compare', 'So sánh khu vực lân cận', '周辺商圏の比較', '周邊商圈比較'],
    viewAreaSub: ['My area vs next town · Korea & abroad', 'Khu tôi vs khu bên cạnh · Hàn Quốc & nước ngoài', '自店周辺 vs 隣町 · 全国・海外', '我的商圈 vs 隔壁商圈 · 全國與海外'],
    oaEyebrow: ['Nearby market compare', 'So sánh khu vực lân cận', '周辺商圏の比較', '周邊商圈比較'],
    oaH2: ['My market next to another town, on the same basis', 'Khu của tôi và khu khác, cùng một tiêu chí', '自店の商圏を他の町と同じ基準で並べます', '把我的商圈與別的商圈用同一基準並排比較'],
    oaLead: ['Pick a base market (your neighbourhood) and one or two markets to compare, then see store counts, category mix and competition density within 500 m and 1 km on the same basis. Any of the 256 Korean districts (3,941 neighbourhoods) or 95 cities abroad can be chosen, and every number is counted again on the spot from the loaded shop register. No foot-traffic or sales estimates are made.', 'Chọn khu gốc (khu của bạn) và một hoặc hai khu để so sánh, rồi xem số quán, cơ cấu ngành và mật độ cạnh tranh trong 500 m và 1 km trên cùng một tiêu chí. Có thể chọn bất kỳ quận/huyện nào trong 256 quận/huyện Hàn Quốc (3.941 phường) hoặc 95 thành phố nước ngoài; mọi con số được đếm lại ngay từ dữ liệu cửa hàng đã nạp. Không tạo số liệu ước tính lưu lượng khách hay doanh thu.', '基準商圏（自店周辺）と比較商圏を1〜2つ選び、店舗数・業種構成・半径500m/1kmの競合密度を同じ基準で比較します。韓国256市区郡（3,941行政区）と海外95都市のどこでも選べ、数値は搭載した商街情報からその場で数え直した実測値です。人流・売上の推計値は作りません。', '選擇基準商圈（我的商圈）與一到兩個比較商圈，以同一基準比較店家數、業別結構與半徑 500 公尺、1 公里的競爭密度。韓國 256 個市郡區（3,941 個行政區）與海外 95 城市皆可選，數值為從已載入商街資料當場重算的實測值，不製作人流或營收推估。'],
    oaHome: ['Owner home', 'Trang chủ chủ quán', 'オーナーホーム', '老闆首頁'],
    owChip: ['Test trial · not shown to guests', 'Đang thử nghiệm · chưa đăng cho khách', 'テスト体験中 · 公開画面は未反映', '測試體驗中 · 公開畫面未反映'],
    owExit: ['Guest view', 'Màn hình khách', 'お客様画面', '顧客畫面'],
    drawerGuest: ['Public view · store directory', 'Màn hình công khai · danh bạ', '公開画面・店舗ディレクトリ', '公開畫面 · 店家目錄'],
    drawerAiRead: ['What AI reads', 'Thông tin AI đọc', 'AIが読む情報', 'AI 讀取的資訊']
  ,
  headOfDesk: ['<b>Desk head</b> · Eunyoung Bae, Head of KAMF Store &amp; Small-Business Division (22 yrs) · <a href="https://panc.krsys.net/c/cmxof91sm00bkds6z0x65ytl7" target="_blank" rel="noopener">AI assistant card ↗</a>', '<b>Phụ trách</b> · Trưởng bộ phận Eunyoung Bae (KAMF · cửa hàng &amp; hộ kinh doanh, 22 năm) · <a href="https://panc.krsys.net/c/cmxof91sm00bkds6z0x65ytl7" target="_blank" rel="noopener">Danh thiếp trợ lý AI ↗</a>', '<b>担当</b> · Bae Eunyoung本部長（KAMF 店舗・小商工人本部、22年目）· <a href="https://panc.krsys.net/c/cmxof91sm00bkds6z0x65ytl7" target="_blank" rel="noopener">AI秘書名刺 ↗</a>', '<b>擔當</b> · 裵恩英本部長（KAMF 店家 · 小商家本部，22 年）· <a href="https://panc.krsys.net/c/cmxof91sm00bkds6z0x65ytl7" target="_blank" rel="noopener">AI 助理名片 ↗</a>'],
  bizName: ["KRSYS Inc. · CEO Youngdo Lee", "KRSYS Inc. · Tổng giám đốc Youngdo Lee", "KRSYS Inc.（韓国法人）· 代表取締役 イ・ヨンド", "KRSYS Inc. · 代表理事 李英道（Youngdo Lee）"],
  bizReg: ["Business registration no. 214-87-82859 · E-commerce registration No. 2014-Gyeonggi-Gwangmyeong-0064", "Mã số doanh nghiệp 214-87-82859 · Đăng ký bán hàng qua mạng số 2014-Gyeonggi-Gwangmyeong-0064", "事業者登録番号 214-87-82859 · 通信販売業申告 第2014-京畿光明-0064号", "营业执照号 214-87-82859 · 通信销售业申报 第2014-京畿光明-0064号"],
  bizAddr: ["47-70, Hanbora 2-ro, Giheung-gu, Yongin-si, Gyeonggi-do 17082, Republic of Korea", "47-70, Hanbora 2-ro, Giheung-gu, Yongin-si, Gyeonggi-do 17082, Republic of Korea", "47-70, Hanbora 2-ro, Giheung-gu, Yongin-si, Gyeonggi-do 17082, Republic of Korea", "47-70, Hanbora 2-ro, Giheung-gu, Yongin-si, Gyeonggi-do 17082, Republic of Korea"],
  bizContact: ["Tel 1544-7668 · godori@aidodo.kr", "ĐT 1544-7668 · godori@aidodo.kr", "代表電話 1544-7668 · godori@aidodo.kr", "代表电话 1544-7668 · godori@aidodo.kr"],
  bizTerms: ["Terms of Service", "Điều khoản sử dụng", "利用規約", "使用条款"],
  bizPrivacy: ["Privacy Policy", "Chính sách quyền riêng tư", "プライバシーポリシー", "隐私政策"],
  bizInfo: ["Business information", "Thông tin doanh nghiệp", "事業者情報", "事业者信息"],

    /* 2026-12-19 공개 발견(1층) · 로그인 즉시 무료 시작 후(2층) */
    layersEyebrow: ['Two layers · public discovery (layer 1) · after sign-in and free start (layer 2)', 'Hai tầng · khám phá công khai (tầng 1) · sau khi đăng nhập, bắt đầu miễn phí (tầng 2)', '2層構造 · 公開発見（1層）・ログイン・無料開始後（2層）', '兩層結構 · 公開發現（1 層）· 登入·免費開始後（2 層）'],
    layersH2: ['Discovery through public info, features through the owner’s sign-in and free start', 'Khám phá bằng thông tin công khai, tính năng bằng đăng nhập và bắt đầu miễn phí của chủ quán', '発見は公開情報で、機能はオーナーのログイン・無料開始で', '發現靠公開資訊，功能靠老闆登入與免費開始'],
    layersLead: ['Store basics are public information you can check on Google or Naver too, and KAMF organises them so outside AI can find them easily. Signing in and signing up are not conditions for discovery — they are conditions for the owner to use the features.', 'Thông tin cơ bản của quán là thông tin công khai, có thể xem trên Google hay Naver; KAMF sắp xếp để AI bên ngoài dễ tìm. Đăng nhập và đăng ký không phải điều kiện để được khám phá — mà là điều kiện để chủ quán dùng các tính năng.', '店舗の基本情報はGoogleやNaverでも確認できる公開情報で、KAMFは外部AIが探しやすい形に整理します。ログイン・会員登録は「発見」の条件ではなく、オーナーが機能を「使う」条件です。', '店家基本資訊是 Google、Naver 也查得到的公開資訊，KAMF 負責整理成外部 AI 容易找到的樣貌。登入與註冊不是「被發現」的條件，而是老闆「使用功能」的條件。'],
    l1n: ['Layer 1 · public discovery (before free start)', 'Tầng 1 · khám phá công khai (trước khi bắt đầu miễn phí)', '1層 · 公開発見（無料開始前）', '1 層 · 公開發現（免費開始前）'],
    l1t: ['Unregistered (owner-unconfirmed) info — organised for AI', 'Thông tin chưa đăng ký (chủ quán chưa xác nhận) — sắp xếp cho AI', '未登録（オーナー未確認）情報 — AIが探しやすい形に整理', '未登錄（老闆未確認）資訊 — 整理成 AI 容易尋找'],
    l1p: ['Only public basics — name, category, address, main phone and opening hours — are organised so AI can find them easily. They are marked “unregistered (owner-unconfirmed) info” with source and as-of date. Booking, enquiry and coordination buttons stay closed, and private personal data is left out. Correction or deletion requests go to cs.aidodo.kr.', 'Chỉ thông tin cơ bản công khai — tên, ngành, địa chỉ, điện thoại chính, giờ mở cửa — được sắp xếp để AI dễ tìm. Ghi “thông tin chưa đăng ký (chủ quán chưa xác nhận)” kèm nguồn và ngày chuẩn. Nút đặt chỗ, tư vấn, điều phối không mở, và không gồm thông tin cá nhân riêng tư. Yêu cầu chỉnh sửa, xóa gửi về cs.aidodo.kr.', '店名・業種・住所・代表電話・営業時間など公開基本情報だけをAIが探しやすい形に整理します。「未登録（オーナー未確認）情報」と表示し、出典・基準日を添えます。予約・問い合わせ・調整ボタンは開かず、非公開の個人情報は除外します。情報の訂正・削除のご要望は cs.aidodo.kr で承ります。', '只把店名、業別、地址、代表電話、營業時間等公開基本資訊整理成 AI 容易尋找的樣貌。標示「未登錄（老闆未確認）資訊」並附來源與基準日。預約、諮詢、協調按鈕不開放，也不含非公開個人資料。資訊更正、刪除請求請洽 cs.aidodo.kr。'],
    l2n: ['Layer 2 · after sign-in and free start', 'Tầng 2 · sau khi đăng nhập và bắt đầu miễn phí', '2層 · ログイン・無料開始後', '2 層 · 登入·免費開始後'],
    l2t: ['Owner-confirmed — menu, bookings and enquiries open', 'Chủ quán đã xác nhận — thực đơn, đặt chỗ, tư vấn mở ra', 'オーナー確認済み — メニュー・予約・問い合わせが開きます', '老闆已確認 — 菜單、預約、諮詢開放'],
    l2p: ['Once the owner signs in and starts free, the menu and prices are confirmed, and parking and amenities, booking rules, enquiry intake, AI assistant card consultation and pre-arrangement, and the Kakao Channel button open. The store is marked “owner-confirmed”, and each consent item can be switched on or off and withdrawn at any time.', 'Khi chủ quán đăng nhập và bắt đầu miễn phí, thực đơn·giá được xác nhận, và chỗ đỗ xe·tiện ích, quy định đặt chỗ, tiếp nhận câu hỏi, tư vấn·sắp xếp trước qua danh thiếp trợ lý AI, nút kênh Kakao mở ra. Ghi “chủ quán đã xác nhận”, từng mục đồng ý có thể bật tắt và thu hồi bất cứ lúc nào.', 'オーナーがログインして無料開始すると、メニュー・価格の確定、駐車場・設備、予約ルール、問い合わせ受付、AI秘書名刺での相談・事前調整、Kakaoチャンネルボタンが開きます。「オーナー確認済み」と表示し、同意項目は項目ごとにオン・オフでき、いつでも撤回できます。', '老闆登入並免費開始後，菜單與價格確認、停車與設施、預約規則、詢問受理、AI 助理名片諮詢與事前協調、Kakao 頻道按鈕都會開放。標示「老闆已確認」，同意項目可逐項開關，隨時撤回。'],
    layersNote: ['To correct or delete layer-1 information, ask at <a href="https://cs.aidodo.kr/">cs.aidodo.kr</a>. Information the owner has not confirmed is marked “unregistered (owner-unconfirmed) info”, and AI does not invent missing values.', 'Muốn chỉnh sửa hay xóa thông tin tầng 1, hãy yêu cầu tại <a href="https://cs.aidodo.kr/">cs.aidodo.kr</a>. Thông tin chủ quán chưa xác nhận được ghi “thông tin chưa đăng ký (chủ quán chưa xác nhận)”, AI không bịa giá trị thiếu.', '1層の情報の訂正・削除は <a href="https://cs.aidodo.kr/">cs.aidodo.kr</a> で承ります。オーナーが確認していない情報は「未登録（オーナー未確認）情報」と表示し、AIが無い値を作ることはありません。', '1 層資訊的更正、刪除請到 <a href="https://cs.aidodo.kr/">cs.aidodo.kr</a> 申請。老闆未確認的資訊標示「未登錄（老闆未確認）資訊」，AI 不會編造缺少的值。']
};

  const en = {}, vi = {}, ja = {}, zh = {};
  Object.keys(DOM).forEach(k => {
    en[k] = DOM[k][0];
    vi[k] = DOM[k][1];
    ja[k] = DOM[k][2];
    zh[k] = DOM[k][3];
  });

  /* meta per language */
  const META = {
    ko: {
      title: 'AI가 우리 가게를 찾고, 손님 예약 접수부터 승인까지 챙겨 주는 AI 매니저 — 캄프 | AIDODO KAMF',
      desc: 'AI가 우리 가게를 찾고, 손님 예약 접수부터 승인까지 챙겨 주는 AI 매니저 — 캄프. 공개된 매장 기본 정보를 외부 AI가 찾기 쉽게 정리하고, 사장님이 로그인해 무료로 시작한 매장은 메뉴·예약·상담까지 AI가 응대합니다. 공개 매장은 누구나 검색하고, 사장님은 기본 무료로 시작합니다.'
    },
    en: {
      title: 'AIDODO integrated DB · Stores AI finds, features the owner opens | kamf.aidodo.kr',
      desc: 'We organise public store basics so outside AI can find them easily, and for stores whose owner has signed in and started free, AI handles the menu, bookings and enquiries.'
    },
    vi: {
      title: 'AIDODO CSDL tích hợp · Quán AI tìm thấy, tính năng do chủ quán mở | kamf.aidodo.kr',
      desc: 'Chúng tôi sắp xếp thông tin cơ bản công khai của quán để AI bên ngoài dễ tìm, và với quán chủ đã đăng nhập, bắt đầu miễn phí, AI tiếp nhận thực đơn, đặt chỗ, tư vấn.'
    },
    ja: {
      title: 'AIDODO統合DB · AIが探す店舗、オーナーが開く機能 | kamf.aidodo.kr',
      desc: '公開された店舗の基本情報を外部AIが探しやすい形に整理し、オーナーがログインして無料開始した店舗はメニュー・予約・問い合わせまでAIが応対します。'
    },
    zh: {
      title: 'AIDODO 整合資料庫 · AI 找得到的店家，老闆開啟的功能 | kamf.aidodo.kr',
      desc: '把公開的店家基本資訊整理成外部 AI 容易尋找的樣貌；老闆登入並免費開始的店家，菜單、預約與諮詢都由 AI 應對。'
    }
  };

  window.KAMF_I18N = { en, vi, ja, zh, META };
})();


/* 2026-12-20 — Pay Hub 링크 (월 구독 정산 · 12개 플랫폼 연결 현황) */
window.KAMF_I18N.en.payHubNote = '💳 <b>AIDODO’s 13 domains and 11 core platforms — connection status</b> in one place at <a href="https://pay.aidodo.kr/#payhub" target="_blank" rel="noopener">AIDODO Pay Hub</a>. Basic KAMF is free; payments for paid add-ons and live remittance rails start after incorporation.';
window.KAMF_I18N.vi.payHubNote = '💳 <b>Tình trạng kết nối 13 tên miền · 11 nền tảng cốt lõi của AIDODO</b> tại một nơi: <a href="https://pay.aidodo.kr/#payhub" target="_blank" rel="noopener">AIDODO Pay Hub</a>. KAMF cơ bản miễn phí; thanh toán tính năng thêm trả phí và chuyển tiền thực tế bắt đầu sau khi thành lập pháp nhân.';
window.KAMF_I18N.ja.payHubNote = '💳 <b>AIDODOの13ドメイン・11大核心プラットフォームの連携状況</b>は <a href="https://pay.aidodo.kr/#payhub" target="_blank" rel="noopener">AIDODO Pay Hub</a> で一覧できます。基本KAMFは無料で、有料追加機能の決済と送金レールの実決済は法人設立後です。';
window.KAMF_I18N.zh.payHubNote = '💳 <b>AIDODO 13 個網域 · 11 大核心平台連接現況</b>可在 <a href="https://pay.aidodo.kr/#payhub" target="_blank" rel="noopener">AIDODO Pay Hub</a> 一目了然。基本 KAMF 免費；付費加值功能付款與匯款通道的實際結算於法人設立後開始。';

/* 2026-12-20 — 계정 링크·푸터 회사 정보 5개국어 + Pay Hub 13개 도메인 기준 */
window.KAMF_I18N.en.footCopy = '© 2027 KRSYS Inc.';
window.KAMF_I18N.vi.footCopy = '© 2027 Công ty KRSYS (KRSYS Inc.)';
window.KAMF_I18N.ja.footCopy = '© 2027 株式会社KRSYS（KRSYS Inc.）';
window.KAMF_I18N.zh.footCopy = '© 2027 KRSYS 股份有限公司（KRSYS Inc.）';

/* 2026-12-21 · API 장애(503·네트워크 끊김) 안내 배너 4개 언어 */
window.KAMF_I18N.en.netNotice = 'The server connection is unstable, so some information may not load. Please try again shortly.';
window.KAMF_I18N.vi.netNotice = 'Kết nối máy chủ không ổn định nên một số thông tin có thể không tải được. Vui lòng thử lại sau ít phút.';
window.KAMF_I18N.ja.netNotice = 'サーバー接続が不安定なため、一部の情報を読み込めない場合があります。しばらくしてからもう一度お試しください。';
window.KAMF_I18N.zh.netNotice = '伺服器連線不穩定，部分資訊可能無法載入。請稍後再試。';

/* 2026-12-21 · 푸터 — KAMF 업종별 전문 영업 7명 판크 AI 명함 (100명 체제 · AI 직원 99명 · 전문 영업 39명) */
window.KAMF_I18N.en.headSalesTeam = '<b>Industry sales desk</b> · <a href="https://panc.krsys.net/c/cmxx4v6d300l8kewdoe1pcwsi" target="_blank" rel="noopener">Park Sera</a> dining &amp; cafés · <a href="https://panc.krsys.net/c/cmxx4v7n200lhkewddvyt3sn1" target="_blank" rel="noopener">Lee Areum</a> beauty · spa · nail · <a href="https://panc.krsys.net/c/cmxx4v8un00lqkewd3m5ywq8u" target="_blank" rel="noopener">Choi Haeun</a> hotels &amp; resorts · <a href="https://panc.krsys.net/c/cmxx4va1x00lzkewdru5fdn0h" target="_blank" rel="noopener">Jang Wooseok</a> clinics · dental · <a href="https://panc.krsys.net/c/cmxx4vba100m8kewdxynas7li" target="_blank" rel="noopener">Shin Jiwoo</a> academies · education · <a href="https://panc.krsys.net/c/cmxx4vch100mhkewdj4w2famj" target="_blank" rel="noopener">Kwon Sora</a> interior · home services · <a href="https://panc.krsys.net/c/cmxx4vdpn00mqkewd2ek3mqwj" target="_blank" rel="noopener">Oh Jaemin</a> fitness · auto repair — PANC AI cards';
window.KAMF_I18N.vi.headSalesTeam = '<b>Kinh doanh theo ngành</b> · <a href="https://panc.krsys.net/c/cmxx4v6d300l8kewdoe1pcwsi" target="_blank" rel="noopener">Park Sera</a> ẩm thực · cà phê · <a href="https://panc.krsys.net/c/cmxx4v7n200lhkewddvyt3sn1" target="_blank" rel="noopener">Lee Areum</a> làm đẹp · spa · nail · <a href="https://panc.krsys.net/c/cmxx4v8un00lqkewd3m5ywq8u" target="_blank" rel="noopener">Choi Haeun</a> khách sạn · resort · <a href="https://panc.krsys.net/c/cmxx4va1x00lzkewdru5fdn0h" target="_blank" rel="noopener">Jang Wooseok</a> phòng khám · nha khoa · <a href="https://panc.krsys.net/c/cmxx4vba100m8kewdxynas7li" target="_blank" rel="noopener">Shin Jiwoo</a> trung tâm · giáo dục · <a href="https://panc.krsys.net/c/cmxx4vch100mhkewdj4w2famj" target="_blank" rel="noopener">Kwon Sora</a> nội thất · dịch vụ đời sống · <a href="https://panc.krsys.net/c/cmxx4vdpn00mqkewd2ek3mqwj" target="_blank" rel="noopener">Oh Jaemin</a> gym · sửa xe — danh thiếp AI PANC';
window.KAMF_I18N.ja.headSalesTeam = '<b>業種別 専門営業</b> · <a href="https://panc.krsys.net/c/cmxx4v6d300l8kewdoe1pcwsi" target="_blank" rel="noopener">Park Sera</a> 飲食・カフェ · <a href="https://panc.krsys.net/c/cmxx4v7n200lhkewddvyt3sn1" target="_blank" rel="noopener">Lee Areum</a> ビューティー・スパ・ネイル · <a href="https://panc.krsys.net/c/cmxx4v8un00lqkewd3m5ywq8u" target="_blank" rel="noopener">Choi Haeun</a> 宿泊・リゾート · <a href="https://panc.krsys.net/c/cmxx4va1x00lzkewdru5fdn0h" target="_blank" rel="noopener">Jang Wooseok</a> 病院・歯科 · <a href="https://panc.krsys.net/c/cmxx4vba100m8kewdxynas7li" target="_blank" rel="noopener">Shin Jiwoo</a> 塾・教育 · <a href="https://panc.krsys.net/c/cmxx4vch100mhkewdj4w2famj" target="_blank" rel="noopener">Kwon Sora</a> インテリア・生活サービス · <a href="https://panc.krsys.net/c/cmxx4vdpn00mqkewd2ek3mqwj" target="_blank" rel="noopener">Oh Jaemin</a> フィットネス・自動車整備 — PANC AI 名刺';
window.KAMF_I18N.zh.headSalesTeam = '<b>各行業專屬業務</b> · <a href="https://panc.krsys.net/c/cmxx4v6d300l8kewdoe1pcwsi" target="_blank" rel="noopener">Park Sera</a> 餐飲・咖啡 · <a href="https://panc.krsys.net/c/cmxx4v7n200lhkewddvyt3sn1" target="_blank" rel="noopener">Lee Areum</a> 美容・SPA・美甲 · <a href="https://panc.krsys.net/c/cmxx4v8un00lqkewd3m5ywq8u" target="_blank" rel="noopener">Choi Haeun</a> 住宿・度假村 · <a href="https://panc.krsys.net/c/cmxx4va1x00lzkewdru5fdn0h" target="_blank" rel="noopener">Jang Wooseok</a> 醫院・牙科 · <a href="https://panc.krsys.net/c/cmxx4vba100m8kewdxynas7li" target="_blank" rel="noopener">Shin Jiwoo</a> 補習班・教育 · <a href="https://panc.krsys.net/c/cmxx4vch100mhkewdj4w2famj" target="_blank" rel="noopener">Kwon Sora</a> 室內設計・生活服務 · <a href="https://panc.krsys.net/c/cmxx4vdpn00mqkewd2ek3mqwj" target="_blank" rel="noopener">Oh Jaemin</a> 健身・汽車維修 — PANC AI 名片';


/* 2026-12-23 · 하단부 심플 정리 — 접힘 요약 2개 · 사업자 고지(대표전화) 4개 언어 */
window.KAMF_I18N.en.aiDevSummary = 'Show notes for AI & developers';
window.KAMF_I18N.vi.aiDevSummary = 'Xem ghi chú cho AI & nhà phát triển';
window.KAMF_I18N.ja.aiDevSummary = 'AI・開発者向けの案内を見る';
window.KAMF_I18N.zh.aiDevSummary = '查看 AI 與開發者說明';
window.KAMF_I18N.en.famSummary = 'AIDODO family sites';
window.KAMF_I18N.vi.famSummary = 'Các trang trong hệ sinh thái AIDODO';
window.KAMF_I18N.ja.famSummary = 'AIDODO ファミリーサイトを見る';
window.KAMF_I18N.zh.famSummary = '查看 AIDODO 家族網站';
window.KAMF_I18N.en.bizTel = 'Tel 1544-7668';
window.KAMF_I18N.vi.bizTel = 'Điện thoại 1544-7668';
window.KAMF_I18N.ja.bizTel = '代表電話 1544-7668';
window.KAMF_I18N.zh.bizTel = '代表電話 1544-7668';

/* 2026-12-27 · 하단 담당 찾기 — KAMF 매장·소상공인 본부장 1명 정적 카드 4개 언어 (검수미 A등급 i18n 치유) */
window.KAMF_I18N.en.afCardKicker = 'KAMF Division';
window.KAMF_I18N.en.afCardTitle = 'Head of KAMF Store & Small-Business Division';
window.KAMF_I18N.en.afCardBadge = 'Division head';
window.KAMF_I18N.en.afCardName = 'Eunyoung Bae';
window.KAMF_I18N.en.afCardRole = 'Head of KAMF Store & Small-Business Division (22 yrs)';
window.KAMF_I18N.en.afCardGo = 'Open PANC card ↗';
window.KAMF_I18N.en.afCardNote = 'Tap a card to open its PANC AI card.';
window.KAMF_I18N.en.afCardAria = 'KAMF division head';
window.KAMF_I18N.vi.afCardKicker = 'Bộ phận KAMF';
window.KAMF_I18N.vi.afCardTitle = 'Trưởng bộ phận KAMF · cửa hàng & hộ kinh doanh';
window.KAMF_I18N.vi.afCardBadge = 'Trưởng bộ phận';
window.KAMF_I18N.vi.afCardName = 'Eunyoung Bae';
window.KAMF_I18N.vi.afCardRole = 'Trưởng bộ phận KAMF · cửa hàng & hộ kinh doanh (22 năm)';
window.KAMF_I18N.vi.afCardGo = 'Mở danh thiếp PANC ↗';
window.KAMF_I18N.vi.afCardNote = 'Nhấn vào thẻ để mở danh thiếp trợ lý AI PANC.';
window.KAMF_I18N.vi.afCardAria = 'Trưởng bộ phận KAMF';
window.KAMF_I18N.ja.afCardKicker = 'KAMF本部';
window.KAMF_I18N.ja.afCardTitle = 'KAMF 店舗・小商工人本部長';
window.KAMF_I18N.ja.afCardBadge = '本部長';
window.KAMF_I18N.ja.afCardName = 'Bae Eunyoung';
window.KAMF_I18N.ja.afCardRole = 'KAMF 店舗・小商工人本部長（22年目）';
window.KAMF_I18N.ja.afCardGo = 'PANC AI 名刺を開く ↗';
window.KAMF_I18N.ja.afCardNote = 'カードを押すと PANC AI 秘書名刺が開きます。';
window.KAMF_I18N.ja.afCardAria = 'KAMF 本部長';
window.KAMF_I18N.zh.afCardKicker = 'KAMF 本部';
window.KAMF_I18N.zh.afCardTitle = 'KAMF 店家 · 小商家本部長';
window.KAMF_I18N.zh.afCardBadge = '本部長';
window.KAMF_I18N.zh.afCardName = '裵恩英';
window.KAMF_I18N.zh.afCardRole = 'KAMF 店家 · 小商家本部長（22 年）';
window.KAMF_I18N.zh.afCardGo = '開啟 PANC AI 名片 ↗';
window.KAMF_I18N.zh.afCardNote = '點擊卡片即可開啟 PANC AI 助理名片。';
window.KAMF_I18N.zh.afCardAria = 'KAMF 本部長';

/* 2026-12-28 — 푸터 1줄 연결: 대량 구매·납품까지 맡길 땐 BUYDESK로 */
window.KAMF_I18N.en.footBuydesk = 'For bulk purchasing and delivery, hand it to <a href="https://trade.aidodo.kr/buydesk/" target="_blank" rel="noopener">BUYDESK →</a>';
window.KAMF_I18N.vi.footBuydesk = 'Khi cần mua sắm và giao nhận số lượng lớn, hãy giao cho <a href="https://trade.aidodo.kr/buydesk/" target="_blank" rel="noopener">BUYDESK →</a>';
window.KAMF_I18N.ja.footBuydesk = '大量購入・納品まで任せたいときは <a href="https://trade.aidodo.kr/buydesk/" target="_blank" rel="noopener">BUYDESK へ →</a>';
window.KAMF_I18N.zh.footBuydesk = '大量採購與交貨都交給 <a href="https://trade.aidodo.kr/buydesk/" target="_blank" rel="noopener">BUYDESK →</a>';

/* 2027-01-02 · 푸터 「사장님 확인 매장 바로가기」 1줄 — 4개국어 (검수미 A등급 i18n 치유 · v298 신규 블록) */
window.KAMF_I18N.en.footStores = 'Owner-confirmed stores: <a href="/seoul-sikdang/">Seoul Sikdang</a> · <a href="/dodo-gimbap/">Dodo Gimbap</a> · <a href="/design-works/">Design Works</a>';
window.KAMF_I18N.vi.footStores = 'Cửa hàng chủ quán đã xác nhận: <a href="/seoul-sikdang/">Seoul Sikdang</a> · <a href="/dodo-gimbap/">Dodo Gimbap</a> · <a href="/design-works/">Design Works</a>';
window.KAMF_I18N.ja.footStores = 'オーナー確認済みの店舗: <a href="/seoul-sikdang/">Seoul Sikdang</a> · <a href="/dodo-gimbap/">Dodo Gimbap</a> · <a href="/design-works/">Design Works</a>';
window.KAMF_I18N.zh.footStores = '老闆已確認的店家: <a href="/seoul-sikdang/">Seoul Sikdang</a> · <a href="/dodo-gimbap/">Dodo Gimbap</a> · <a href="/design-works/">Design Works</a>';

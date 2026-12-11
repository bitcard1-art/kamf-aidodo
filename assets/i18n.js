/* ============================================================
   i18n — DOM strings (KO lives in the HTML; EN/VI here)
   format: key: [EN, VI]
   ============================================================ */
(function () {
  const DOM = {
    /* nav / header */
    navConcept: ['Concept', 'Khái niệm'],
    navDemo: ['Demo', 'Trải nghiệm'],
    navDir: ['Store directory', 'Danh bạ cửa hàng'],
    navApply: ['Get started', 'Đăng ký'],
    account: ['My account', 'Tài khoản'],

    /* hero */
    heroEyebrow: ['KAMF · AIDODO — Store AI directory', 'KAMF · AIDODO — Danh bạ cửa hàng AI'],
    heroH1: [
      'Your store profile already exists.<br><span class="hl">One tap of consent</span><br>and AI comes looking for you.',
      'Thông tin quán của bạn đã có sẵn.<br><span class="hl">Một cú nhấn đồng ý</span><br>là AI tự tìm đến bạn.'
    ],
    heroLead: [
      'Your store is already in a <b>public store database</b> like Naver Place or Google Maps. With <b>one tap of consent</b>, outside AIs such as ChatGPT, Claude and Pickle come to you directly to ask about the <b>menu, parking and bookings</b> — and you use the same AI as your <b>in-house assistant</b> for promo material, tax and settlement work.',
      'Quán của bạn đã nằm trong <b>cơ sở dữ liệu cửa hàng</b> như Naver Place hay Google Maps. Chỉ cần <b>một cú nhấn đồng ý</b>, các AI bên ngoài như ChatGPT, Claude hay Pickle sẽ tự tìm đến hỏi về <b>thực đơn, chỗ đỗ xe và đặt bàn</b>, còn bạn dùng chính AI đó làm <b>trợ lý nội bộ</b> cho ấn phẩm quảng cáo, thuế và đối soát.'
    ],
    ctaDemo: ['Open the demo', 'Mở phần trải nghiệm'],
    ctaApply: ['Request a pilot', 'Đăng ký dùng thử'],
    microLang: ['Answers in 3 languages · KO · EN · VI', 'Trả lời 3 ngôn ngữ · KO · EN · VI'],
    microProto: ['Screen prototype (no real payment)', 'Bản mẫu giao diện (không thanh toán thật)'],
    microOwner: ['KRSYS Inc.', 'KRSYS Inc.'],

    aiTitle: ['What outside AIs ask', 'AI bên ngoài hỏi gì'],
    aiLive: ['Consented fields only', 'Chỉ mục đã đồng ý'],
    q1: ['“Seoul Restaurant — can we book for six on Saturday at 7?”', '“Nhà hàng Seoul — đặt bàn 6 người 7 giờ tối thứ Bảy được không?”'],
    qa1: ['Answered from reservation rules and seating', 'Trả lời từ quy định đặt bàn và số ghế'],
    q2: ['“A Korean place in Ikseon-dong that has parking?”', '“Quán Hàn ở Ikseon-dong có chỗ đỗ xe không?”'],
    qa2: ['Answered from parking, hours and group seating', 'Trả lời từ chỗ đỗ xe, giờ mở cửa, bàn nhóm'],
    q3: ['“When is the break time and the quiet slot?”', '“Quán nghỉ lúc nào và giờ nào yên tĩnh?”'],
    qa3: ['Answered from the store profile', 'Trả lời từ hồ sơ cửa hàng'],
    aiFoot: ['Only fields you approved are read · revoke anytime', 'Chỉ đọc mục bạn đã đồng ý · thu hồi bất cứ lúc nào'],

    /* steps */
    stepsEyebrow: ['Concept · How it works', 'Khái niệm · Cách hoạt động'],
    stepsH2: [
      "You don't gather new information. You attach consent to what already exists.",
      'Không phải thu thập thông tin mới. Chỉ gắn sự đồng ý vào thứ đã có.'
    ],
    stepsLead: [
      'Your store is already on maps and in search. What is missing is your permission for AI to read it and answer. KAMF turns that permission into one tap — and puts the same AI to work inside the store.',
      'Quán của bạn đã có trên bản đồ và công cụ tìm kiếm. Thiếu chỉ là sự cho phép của bạn để AI đọc và trả lời. KAMF biến sự cho phép đó thành một cú nhấn — và dùng chính AI ấy cho công việc trong quán.'
    ],
    s1t: ['The store database already exists', 'Cơ sở dữ liệu cửa hàng đã có sẵn'],
    s1p: [
      'Address, category and opening hours are already organised in public data and maps. Add the menu, parking and reservation rules you confirm, and the AI has what it needs to answer.',
      'Địa chỉ, ngành nghề, giờ mở cửa đã được sắp xếp trong dữ liệu công và bản đồ. Thêm thực đơn, chỗ đỗ xe và quy định đặt bàn do bạn xác nhận là AI đã đủ để trả lời.'
    ],
    s2t: ['One tap for the fields you publish', 'Một cú nhấn cho các mục bạn công khai'],
    s2p: [
      'Outside AIs read only what you switch on. Fields you leave off are answered as “needs confirmation”, and consent can be withdrawn at any time.',
      'AI bên ngoài chỉ đọc mục bạn bật. Mục tắt sẽ được trả lời là “cần xác nhận”, và bạn có thể thu hồi đồng ý bất cứ lúc nào.'
    ],
    s3t: ['The same AI works inside the store', 'Cùng một AI làm việc trong quán'],
    s3p: [
      'Outside, it answers guests and takes bookings. Inside, it drafts promo material, summarises VAT and sales, and keeps bookings and the schedule in order.',
      'Bên ngoài, AI trả lời khách và nhận đặt bàn. Bên trong, AI soạn ấn phẩm quảng cáo, tóm tắt VAT và doanh thu, sắp xếp đặt bàn và lịch.'
    ],
    s4t: ['The owner’s PANC AI card joins in', 'Danh thiếp AI PANC của chủ quán tham gia'],
    s4p: [
      'Group bookings and partnership enquiries do not stop at a reply. The AI joins the owner’s own PANC card, so the conversation moves to the owner — not to a chatbot.',
      'Đặt bàn đoàn và lời mời hợp tác không dừng ở một câu trả lời. AI tự nối vào danh thiếp PANC của chính chủ quán, để cuộc trao đổi chuyển sang chủ quán — không phải chatbot.'
    ],

    /* demo chrome */
    demoEyebrow: ['Demo · As designed', 'Trải nghiệm · Đúng bản thiết kế'],
    demoH2: ['Try the Seoul Restaurant AI manager yourself', 'Tự mình bấm thử AI quản lý Nhà hàng Seoul'],
    demoLead: [
      'Pick a task on the left, talk in the middle, check the result on the right. Switch the store name at the top to Bến Cảng Seafood in Nha Trang and the same flow runs in Vietnamese.',
      'Chọn việc ở cột trái, trò chuyện ở giữa, xem kết quả ở cột phải. Đổi tên quán ở trên thành Bến Cảng Seafood (Nha Trang) để xem cùng quy trình bằng tiếng Việt.'
    ],
    dnote1: ['Tap a suggestion and both the chat and the result change', 'Nhấn gợi ý là cả hội thoại và kết quả đổi theo'],
    dnote2: ['Posters download as a real PNG', 'Ấn phẩm tải về thành PNG thật'],
    dnote3: ['Guest requests, bookings and the store profile are clickable too', 'Yêu cầu khách, đặt bàn và hồ sơ quán cũng bấm được'],
    shop1: ['Seoul Restaurant', 'Nhà hàng Seoul'],
    shop1loc: ['Jongno, Seoul · Korean', 'Jongno, Seoul · Món Hàn'],
    shop2: ['Bến Cảng Seafood', 'Bến Cảng Seafood'],
    shop2loc: ['Nha Trang, Vietnam · Seafood', 'Nha Trang, Việt Nam · Hải sản'],
    demoOwner: ['Owner', 'Chủ quán'],
    sideChat: ['Chat', 'Hội thoại'],
    sideRequests: ['Guest requests', 'Yêu cầu khách'],
    sideCalendar: ['Bookings', 'Đặt bàn'],
    sideInfo: ['Store profile', 'Hồ sơ quán'],
    sideResults: ['Results', 'Kết quả'],
    sideSettings: ['Settings', 'Cài đặt'],
    sideAdd: ['Add assistant', 'Thêm trợ lý'],
    pvTitle: ['Result preview', 'Xem trước kết quả'],
    composer: ['What should I take care of?', 'Bạn muốn tôi làm gì?'],
    protoNote: [
      'This is a screen prototype. The demo chats, posters and settlement summaries reproduce the design and are not real AI answers; nothing is stored or sent. Real submissions only happen in the form below.',
      'Đây là bản mẫu giao diện. Hội thoại, ấn phẩm và bảng đối soát trong phần trải nghiệm chỉ mô phỏng thiết kế, không phải câu trả lời AI thật và không lưu hay gửi dữ liệu. Việc gửi thật chỉ diễn ra ở biểu mẫu bên dưới.'
    ],

    /* directory */
    dirEyebrow: ['Store directory', 'Danh bạ cửa hàng'],
    dirH2: ['The store database is ready — only consent is missing', 'Cơ sở dữ liệu đã sẵn sàng — chỉ còn thiếu sự đồng ý'],
    dirLead: [
      'Six stores in Korea, four in Nha Trang, Vietnam, two in Japan and two in Taiwan — fourteen samples in all. Search, then press <b>[Consent to turn on my store AI]</b> to see which fields are published to outside AIs.',
      'Sáu quán ở Hàn Quốc, bốn ở Nha Trang, Việt Nam, hai ở Nhật Bản và hai ở Đài Loan — tổng cộng mười bốn quán mẫu. Hãy tìm thử rồi nhấn <b>[Đồng ý bật AI cho quán tôi]</b> để xem mục nào được công khai cho AI bên ngoài.'
    ],
    dirSearch: ['Search by name, area or category', 'Tìm theo tên, khu vực, ngành'],
    fAll: ['All', 'Tất cả'],
    fKr: ['Korea', 'Hàn Quốc'],
    fVn: ['Vietnam', 'Việt Nam'],
    fJp: ['Japan', 'Nhật Bản'],
    fTw: ['Taiwan', 'Đài Loan'],
    fKor: ['Korean', 'Món Hàn'],
    fCafe: ['Café', 'Cà phê'],
    fSea: ['Seafood', 'Hải sản'],
    fSpa: ['Spa', 'Spa'],

    st1name: ['Seoul Restaurant', 'Nhà hàng Seoul'],
    st1cat: ['Korean', 'Món Hàn'],
    st1area: ['Ikseon-dong, Seoul', 'Ikseon-dong, Seoul'],
    st1desc: ['A Korean restaurant in Ikseon-dong with a lot of weekend group bookings and parking questions. Menu, parking and reservation rules are linked to the AI.', 'Quán Hàn ở Ikseon-dong, nhiều khách đặt bàn nhóm cuối tuần và hỏi chỗ đỗ xe. Thực đơn, chỗ đỗ xe và quy định đặt bàn đã nối với AI.'],
    st1f1: ['3 parking spaces', '3 chỗ đỗ xe'],
    st1f2: ['Group table for 12', 'Bàn nhóm 12 chỗ'],
    st1f3: ['Booking 4+', 'Đặt bàn từ 4 người'],

    st2name: ['Seongsu Roastery', 'Seongsu Roastery'],
    st2cat: ['Café', 'Cà phê'],
    st2area: ['Seongsu-dong, Seoul', 'Seongsu-dong, Seoul'],
    st2desc: ['Beans roasted in house and desserts. A neighbourhood café popular with laptop workers.', 'Tự rang cà phê và bánh ngọt. Quán cà phê trong khu, đông khách làm việc với laptop.'],
    st2f1: ['Power outlets', 'Ổ cắm điện'],
    st2f2: ['Pets welcome', 'Cho mang thú cưng'],
    st2f3: ['No break time', 'Không nghỉ trưa'],

    st3name: ['Gwangalli Sashimi House', 'Quán gỏi cá Gwangalli'],
    st3cat: ['Seafood', 'Hải sản'],
    st3area: ['Gwangalli, Busan', 'Gwangalli, Busan'],
    st3desc: ['A sashimi restaurant by the sea. Many evening bookings and group-seat enquiries.', 'Quán gỏi cá sát biển. Nhiều lượt đặt bàn tối và hỏi bàn nhóm.'],
    st3f1: ['Valet parking', 'Có valet'],
    st3f2: ['Group table for 20', 'Bàn nhóm 20 chỗ'],
    st3f3: ['Booking required', 'Bắt buộc đặt trước'],

    st4name: ['Jongno Hand-cut Noodles', 'Mì cắt tay Jongno'],
    st4cat: ['Noodles', 'Mì · Quán ăn nhẹ'],
    st4area: ['Jongno, Seoul', 'Jongno, Seoul'],
    st4desc: ['Fast lunch turnover. Dumplings and kimchi come with every bowl.', 'Quán mì trưa quay vòng nhanh. Bánh bao và kimchi dọn kèm mỗi bát.'],
    st4f1: ['Takeaway', 'Mang về'],
    st4f2: ['No parking', 'Không có chỗ đỗ xe'],
    st4f3: ['11:00–20:00', '11:00–20:00'],

    st5name: ['Pangyo Lunch House', 'Quán cơm trưa Pangyo'],
    st5cat: ['Korean', 'Món Hàn'],
    st5area: ['Pangyo, Seongnam', 'Pangyo, Seongnam'],
    st5desc: ['Office lunch sets of rice and side dishes. A queue builds at noon.', 'Cơm trưa văn phòng kèm món phụ. 12 giờ trưa thường phải chờ.'],
    st5f1: ['Group table for 8', 'Bàn nhóm 8 chỗ'],
    st5f2: ['2 hours parking', 'Đỗ xe 2 giờ'],
    st5f3: ['11:00–21:00', '11:00–21:00'],

    st6name: ['Jeju Black Pork', 'Thịt heo đen Jeju'],
    st6cat: ['BBQ', 'Thịt nướng'],
    st6area: ['Seogwipo, Jeju', 'Seogwipo, Jeju'],
    st6desc: ['Charcoal-grilled black pork. A popular place for family gatherings.', 'Thịt heo đen nướng than. Nơi được các gia đình chọn để tụ họp.'],
    st6f1: ['10 parking spaces', '10 chỗ đỗ xe'],
    st6f2: ['3 private rooms', '3 phòng riêng'],
    st6f3: ['Booking available', 'Có nhận đặt bàn'],

    st7name: ['Bến Cảng Seafood', 'Bến Cảng Seafood'],
    st7cat: ['Seafood', 'Hải sản'],
    st7area: ['Trần Phú, Nha Trang', 'Trần Phú, Nha Trang'],
    st7desc: ['Seafood facing the beach. Busiest at sunset.', 'Hải sản ngay trước biển. Đông nhất lúc hoàng hôn.'],
    st7f1: ['Parking 2 min', 'Đỗ xe 2 phút'],
    st7f2: ['Groups welcome', 'Nhận đoàn đông'],
    st7f3: ['10:00–23:00', '10:00–23:00'],

    st8name: ['Nha Trang Beach Spa', 'Nha Trang Beach Spa'],
    st8cat: ['Spa', 'Spa'],
    st8area: ['Nha Trang', 'Nha Trang'],
    st8desc: ['Beachside spa with couple rooms and pickup service.', 'Spa ven biển có phòng đôi và dịch vụ đón khách.'],
    st8f1: ['Pickup available', 'Có đón khách'],
    st8f2: ['By appointment', 'Theo hẹn'],
    st8f3: ['09:00–22:00', '09:00–22:00'],

    st9name: ['Phở Sớm Mai', 'Phở Sớm Mai'],
    st9cat: ['Pho', 'Phở'],
    st9area: ['Nha Trang market', 'Chợ Nha Trang'],
    st9desc: ['A morning noodle shop. Busy with local guests before work.', 'Quán phở buổi sáng. Đông khách địa phương trước giờ làm.'],
    st9f1: ['06:00–14:00', '06:00–14:00'],
    st9f2: ['Takeaway', 'Mang về'],
    st9f3: ['No parking', 'Không có chỗ đỗ xe'],

    st10name: ['Cà Phê Biển Xanh', 'Cà Phê Biển Xanh'],
    st10cat: ['Café', 'Cà phê'],
    st10area: ['Nha Trang', 'Nha Trang'],
    st10desc: ['A café with a sea view. Coconut coffee is the signature.', 'Quán cà phê nhìn ra biển. Cà phê dừa là món đặc trưng.'],
    st10f1: ['Wi-Fi', 'Wi-Fi'],
    st10f2: ['Outdoor seats', 'Chỗ ngồi ngoài trời'],
    st10f3: ['07:00–23:00', '07:00–23:00'],

    st11name: ['Men-dokoro Tanaka', 'Men-dokoro Tanaka'],
    st11cat: ['Ramen', 'Mì ramen'],
    st11area: ['Asakusa, Tokyo', 'Asakusa, Tokyo'],
    st11desc: ['A ramen counter in a back alley of Asakusa. The queue gets long in the evening.', 'Quán ramen trong hẻm Asakusa. Buổi tối thường xếp hàng dài.'],
    st11f1: ['11:00–22:00', '11:00–22:00'],
    st11f2: ['8 counter seats', '8 ghế quầy'],
    st11f3: ['Cash only', 'Chỉ tiền mặt'],

    st12name: ['Okonomiyaki Maru', 'Okonomiyaki Maru'],
    st12cat: ['Okonomiyaki', 'Okonomiyaki'],
    st12area: ['Namba, Osaka', 'Namba, Osaka'],
    st12desc: ['Teppan okonomiyaki and takoyaki. There is group seating.', 'Okonomiyaki và takoyaki trên bếp gang. Có bàn nhóm.'],
    st12f1: ['Group table for 10', 'Bàn nhóm 10 chỗ'],
    st12f2: ['Booking available', 'Có nhận đặt bàn'],
    st12f3: ['17:00–23:00', '17:00–23:00'],

    st13name: ['Beef Noodle Lao Zhang', 'Mì bò Lão Trương'],
    st13cat: ['Beef noodle', 'Mì bò'],
    st13area: ['Zhongshan, Taipei', 'Zhongshan, Taipei'],
    st13desc: ['A long-standing Taipei beef noodle shop. A queue forms at lunch.', 'Quán mì bò lâu đời ở Đài Bắc. Giờ trưa phải chờ.'],
    st13f1: ['11:00–20:00', '11:00–20:00'],
    st13f2: ['Takeaway', 'Mang về'],
    st13f3: ['No parking', 'Không có chỗ đỗ xe'],

    st14name: ['Bubble Tea Xiaodao', 'Trà sữa Tiểu Đảo'],
    st14cat: ['Bubble tea · café', 'Trà sữa · cà phê'],
    st14area: ['Ximending, Taipei', 'Ximending, Taipei'],
    st14desc: ['Hand-made bubble tea and desserts. Popular with visitors and students.', 'Trà sữa trân châu thủ công và bánh ngọt. Đông khách du lịch và sinh viên.'],
    st14f1: ['Wi-Fi', 'Wi-Fi'],
    st14f2: ['Takeaway', 'Mang về'],
    st14f3: ['11:00–22:00', '11:00–22:00'],

    stateOn: ['AI on', 'AI đang bật'],
    stateWait: ['Awaiting consent', 'Chờ đồng ý'],
    consentBtn: ['Consent to turn on my store AI', 'Đồng ý bật AI cho quán tôi'],
    consentOn: ['AI manager is on', 'AI quản lý đang bật'],
    dirNote: [
      'The fourteen stores shown are samples based on public-data formats, not real businesses or real consent. The live directory will only list information confirmed by each owner.',
      'Mười bốn quán hiển thị là mẫu dựa trên định dạng dữ liệu công, không phải cơ sở thật và không có sự đồng ý thật. Danh bạ chính thức chỉ đăng thông tin do chủ quán xác nhận.'
    ],

    /* apply */
    applyEyebrow: ['Get started', 'Đăng ký triển khai'],
    applyH2: ['Start with one store, prove it in a two-week pilot', 'Bắt đầu với một quán, kiểm chứng trong hai tuần'],
    applyLead: [
      'Your request goes straight into the AIDODO intake API and a confirmation email follows. After we check the store details, we reply with the pilot scope.',
      'Yêu cầu của bạn được gửi thẳng vào API tiếp nhận của AIDODO và có email xác nhận. Sau khi kiểm tra thông tin quán, chúng tôi phản hồi phạm vi dùng thử.'
    ],
    formTitle: ['Join the beta', 'Đăng ký bản beta'],
    formLead: ['Leave your store details and contact. We check and reply within business days.', 'Để lại thông tin quán và liên hệ. Chúng tôi sẽ kiểm tra và phản hồi trong ngày làm việc.'],
    fCompany: ['Store name', 'Tên cửa hàng'],
    phCompany: ['e.g. Seoul Restaurant', 'VD: Nhà hàng Seoul'],
    errCompany: ['Please enter the store name.', 'Vui lòng nhập tên cửa hàng.'],
    fName: ['Contact name', 'Người liên hệ'],
    phName: ['e.g. Youngdo Lee', 'VD: Nguyễn Văn A'],
    fEmail: ['Email', 'Email'],
    phEmail: ['you@example.com', 'ban@example.com'],
    errEmail: ['Please check the email format.', 'Vui lòng kiểm tra định dạng email.'],
    fPhone: ['Phone', 'Số điện thoại'],
    phPhone: ['+82 10-0000-0000', '+84 90 000 0000'],
    fMarket: ['Country · city', 'Quốc gia · thành phố'],
    phMarket: ['e.g. Seoul, Korea / Nha Trang, Vietnam', 'VD: Nha Trang, Việt Nam'],
    fCategory: ['Category', 'Ngành'],
    cat1: ['Korean · restaurant', 'Món Hàn · nhà hàng'],
    cat2: ['Café · bakery', 'Cà phê · bánh'],
    cat3: ['Seafood · BBQ', 'Hải sản · thịt nướng'],
    cat4: ['Spa · stay · experience', 'Spa · lưu trú · trải nghiệm'],
    cat5: ['Other store', 'Cửa hàng khác'],
    fSize: ['Number of stores', 'Số cửa hàng'],
    size1: ['One', '1 quán'],
    size2: ['2–5', '2–5 quán'],
    size3: ['6–20', '6–20 quán'],
    size4: ['20+', 'Trên 20 quán'],
    fLang: ['Answer languages', 'Ngôn ngữ trả lời'],
    langKo: ['Korean', 'Tiếng Hàn'],
    langKoEn: ['Korean + English', 'Hàn + Anh'],
    langAll: ['Korean + English + Vietnamese', 'Hàn + Anh + Việt'],
    fMessage: ['What is most painful right now', 'Điều khó chịu nhất hiện nay'],
    phMessage: [
      'e.g. Booking calls keep coming during service so I cannot leave the floor. I also repeat the same parking explanation every day.',
      'VD: Điện thoại hỏi đặt bàn gọi liên tục giờ cao điểm nên tôi không rời sảnh được. Ngày nào cũng phải nhắc lại chỗ đỗ xe.'
    ],
    consentText: [
      'I agree to KRSYS collecting and using the store name, email and phone number to respond to this enquiry. The record is kept only for that purpose, and I can ask for deletion after the reply.',
      'Tôi đồng ý để KRSYS thu thập và sử dụng tên cửa hàng, email, số điện thoại để phản hồi yêu cầu này. Thông tin chỉ lưu cho mục đích đó và tôi có thể yêu cầu xoá sau khi được phản hồi.'
    ],
    submitBtn: ['Send request', 'Gửi yêu cầu'],
    formNote: [
      'Sending posts to the AIDODO intake API (b2b-aidodo-api) for real, and a confirmation email goes to the address you enter. Please do not submit test entries.',
      'Gửi là đăng ký thật vào API tiếp nhận AIDODO (b2b-aidodo-api) và email xác nhận sẽ tới địa chỉ bạn nhập. Vui lòng không gửi thử.'
    ],
    planTitle: ['What happens next', 'Sau khi gửi'],
    t1t: ['Confirmation', 'Xác nhận'],
    t1p: ['A confirmation email goes out at once and a manager reviews the request.', 'Email xác nhận gửi ngay và người phụ trách xem xét yêu cầu.'],
    t2t: ['Store profile', 'Chuẩn hoá hồ sơ quán'],
    t2p: ['We confirm menu, parking and reservation rules with you to decide what the AI may read.', 'Chúng tôi xác nhận thực đơn, chỗ đỗ xe, quy định đặt bàn để quyết định AI được đọc gì.'],
    t3t: ['Two-week pilot', 'Dùng thử hai tuần'],
    t3p: ['Guest replies, bookings and promo material run in the real store, then we fix the scope.', 'Trả lời khách, đặt bàn và ấn phẩm chạy thật tại quán, sau đó chốt phạm vi.'],
    contactTitle: ['Talk to us', 'Liên hệ trực tiếp'],
    contactHours: ['Weekdays 09:00–18:00 (KST)', 'Ngày làm việc 09:00–18:00 (KST)'],
    linkAccount: ['My account', 'Tài khoản'],
    linkLino: ['AIDODO · Lino', 'AIDODO · Lino'],
    pancCardLink: ['Open the PANC card ↗', 'Mở danh thiếp PANC ↗'],
    pancCardHint: ['sample of the PANC link', 'mẫu liên kết PANC'],
    microMarkets: ['Seoul · Nha Trang · Tokyo · Taipei', 'Seoul · Nha Trang · Tokyo · Đài Bắc'],

    /* footer */
    footTag: [
      'A store is already on the map. What is left is the owner’s one tap that lets AI read it. KAMF builds that consent — and the AI manager that works inside the store.',
      'Quán đã có trên bản đồ. Còn lại là một cú nhấn của chủ quán cho phép AI đọc. KAMF tạo ra sự đồng ý đó — và AI quản lý làm việc trong quán.'
    ],
    ecoKicker: ['Related sites · AIDODO ecosystem', 'Trang liên quan · Hệ sinh thái AIDODO'],
    ecoLead: ['Five sites run by the same team and the same engine.', 'Năm trang do cùng một đội và cùng một engine vận hành.'],
    eco1n: ['AIDODO · Lino', 'AIDODO · Lino'],
    eco1r: ['Unmanned AX diagnosis — one workstream, a 4-page report', 'Chẩn đoán AX tự vận hành — một việc, báo cáo 4 trang'],
    eco2n: ['AIDODO B2B · Global trade', 'AIDODO B2B · Thương mại'],
    eco2r: ['Cross-border sourcing desk across seven verticals', 'Bàn nguồn hàng xuyên biên giới 7 ngành'],
    eco3n: ['KR AX Cloud', 'KR AX Cloud'],
    eco3r: ['The same engine inside your company — enterprise AI work infrastructure', 'Cùng engine cho doanh nghiệp bạn — hạ tầng AI'],
    eco4n: ['AIDODO AI Outsourcing', 'AIDODO AI Outsourcing'],
    eco4r: ['Call centre, CS, trade documents and settlement — AI BPO', 'Tổng đài, CS, chứng từ, đối soát — AI BPO'],
    eco5n: ['AIDODO Pay', 'AIDODO Pay'],
    eco5r: ['Cross-border payment and settlement routing (non-custodial)', 'Định tuyến thanh toán · quyết toán (không giữ tiền)'],
    legalProto: ['This page is a screen prototype; the demo and directory contents are examples.', 'Trang này là bản mẫu; nội dung trải nghiệm và danh bạ chỉ là ví dụ.'],

    /* consent modal */
    modalTitle: ['Consent to turn on my store AI', 'Đồng ý bật AI cho quán tôi'],
    modalLead: ['Switch on only the fields you want published. Fields left off are not answered by outside AIs.', 'Chỉ bật những mục bạn muốn công khai. Mục tắt sẽ không được AI bên ngoài trả lời.'],
    cb1: ['Basic details', 'Thông tin cơ bản'],
    cb1d: ['Name · address · phone · opening hours', 'Tên · địa chỉ · điện thoại · giờ mở cửa'],
    cb2: ['Menu and prices', 'Thực đơn và giá'],
    cb2d: ['Signature dishes · price range · allergen notes', 'Món chính · khoảng giá · lưu ý dị ứng'],
    cb3: ['Parking, transport, facilities', 'Đỗ xe, giao thông, tiện ích'],
    cb3d: ['Spaces · public transport · child seats · wheelchair access', 'Số chỗ · giao thông công cộng · ghế trẻ em · xe lăn'],
    cb4: ['Reservation rules and enquiries', 'Quy định đặt bàn và tiếp nhận yêu cầu'],
    cb4d: ['Minimum party · break time · enquiries forwarded to the store', 'Số người tối thiểu · giờ nghỉ · yêu cầu chuyển tới quán'],
    cb5: ['Link the owner’s PANC AI card', 'Liên kết danh thiếp AI PANC của chủ quán'],
    cb5d: ['Group bookings and partnership enquiries connect straight to the owner’s PANC card', 'Đặt bàn đoàn và lời mời hợp tác nối thẳng tới danh thiếp PANC của chủ quán'],
    cbOwner: ['I am the owner of this store or a person authorised by the owner.', 'Tôi là chủ quán này hoặc người được chủ quán uỷ quyền.'],
    cbOwnerD: ['If not, ask for owner verification through the request form.', 'Nếu không, hãy yêu cầu xác minh chủ quán qua biểu mẫu.'],
    modalNote: [
      'This is a prototype. Consent pressed here is not stored or sent; real consent is taken only after the owner is verified.',
      'Đây là bản mẫu. Đồng ý ở đây không được lưu hay gửi; sự đồng ý thật chỉ được lấy sau khi xác minh chủ quán.'
    ],
    modalCancel: ['Cancel', 'Huỷ'],
    modalConfirm: ['Agree and turn on the AI manager', 'Đồng ý và bật AI quản lý'],

    /* aria labels */
    ariaMainNav: ['Main menu', 'Menu chính'],
    ariaLang: ['Language', 'Ngôn ngữ'],
    ariaWorkNav: ['Store work menu', 'Menu công việc của quán'],
    ariaChatLog: ['Chat', 'Hội thoại'],
    ariaAttach: ['Attach a file', 'Đính kèm tệp'],
    ariaMic: ['Voice input', 'Nhập bằng giọng nói'],
    ariaSend: ['Send', 'Gửi'],
    ariaSearch: ['Search stores', 'Tìm cửa hàng'],
    ariaFootNav: ['Footer links', 'Liên kết chân trang'],
    ariaPreview: ['Result preview', 'Xem trước kết quả'],
    ariaMessage: ['Message', 'Tin nhắn']
  };

  const en = {}, vi = {};
  Object.keys(DOM).forEach(k => { en[k] = DOM[k][0]; vi[k] = DOM[k][1]; });

  /* meta per language */
  const META = {
    ko: {
      title: 'KAMF · AIDODO — 매장 AI 디렉토리 & AI 매니저 | kamf.aidodo.kr',
      desc: '이미 깔린 매장 DB에 사장님이 1클릭 동의만 하면, 챗GPT·클로드·피클 같은 외부 AI가 직접 찾아와 메뉴·주차·예약을 묻고, 사장님은 같은 AI 매니저로 홍보물·세금·정산까지 처리합니다. 서울식당·나트랑 해변 시푸드 체험존, 국내·베트남 매장 디렉토리, 베타 도입 신청.'
    },
    en: {
      title: 'KAMF · AIDODO — Store AI directory & AI manager | kamf.aidodo.kr',
      desc: 'Your store already sits in a public store database. One tap of consent and outside AIs such as ChatGPT, Claude and Pickle ask you about the menu, parking and bookings — while the same AI manager handles promo material, tax and settlement. Demo stores in Seoul and Nha Trang, directory, beta sign-up.'
    },
    vi: {
      title: 'KAMF · AIDODO — Danh bạ cửa hàng AI & AI quản lý | kamf.aidodo.kr',
      desc: 'Quán của bạn đã có trong cơ sở dữ liệu công khai. Chỉ một cú nhấn đồng ý, các AI như ChatGPT, Claude hay Pickle sẽ hỏi về thực đơn, chỗ đỗ xe và đặt bàn, còn bạn dùng cùng AI đó cho ấn phẩm, thuế và đối soát. Quán mẫu Seoul · Nha Trang, danh bạ, đăng ký beta.'
    }
  };

  window.KAMF_I18N = { en, vi, META };
})();

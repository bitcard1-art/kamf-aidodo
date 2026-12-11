/* ============================================================
   kamf.aidodo.kr — demo, directory, consent, RFQ form
   language index: 0 = KO, 1 = EN, 2 = VI, 3 = JA, 4 = ZH(繁)
   ============================================================ */
(function () {
  'use strict';

  const LI = { ko: 0, en: 1, vi: 2, ja: 3, zh: 4 };
  let lang = 'ko';
  let T = (v) => (Array.isArray(v) ? v[0] : v);

  /* ---------------- UI strings (5 languages) ---------------- */
  const S = {
    dirCount: [
      (n, all) => `샘플 ${all}곳 중 ${n}곳`,
      (n, all) => `${n} of ${all} sample stores`,
      (n, all) => `${n} trên ${all} quán mẫu`,
      (n, all) => `サンプル${all}店のうち${n}店`,
      (n, all) => `範例 ${all} 家中的 ${n} 家`
    ],
    dirEmpty: ['조건에 맞는 매장이 없습니다.', 'No store matches that search.', 'Không có quán nào phù hợp.', '条件に合う店舗がありません。', '沒有符合條件的店家。'],
    toastConsent: [
      (n) => `${n} · 프로토타입이라 실제 저장·전송은 되지 않습니다.`,
      (n) => `${n} · prototype only, nothing is stored or sent.`,
      (n) => `${n} · chỉ là bản mẫu, không lưu hay gửi dữ liệu.`,
      (n) => `${n} · プロトタイプのため実際の保存・送信は行いません。`,
      (n) => `${n} · 僅為原型，不會實際儲存或傳送。`
    ],
    toastNeedOwner: [
      '사장님 본인 확인에 먼저 동의해 주세요.',
      'Please confirm you are the owner first.',
      'Vui lòng xác nhận bạn là chủ quán trước.',
      'まずオーナー本人であることの確認に同意してください。',
      '請先確認您是這家店的老闆本人。'
    ],
    toastCopied: ['복사했습니다.', 'Copied.', 'Đã sao chép.', 'コピーしました。', '已複製。'],
    toastSaved: ['파일을 내려받았습니다.', 'File downloaded.', 'Đã tải tệp xuống.', 'ファイルをダウンロードしました。', '已下載檔案。'],
    toastEdit: [
      '문구를 다른 톤으로 바꿨습니다. (프로토타입)',
      'Switched to another copy tone. (prototype)',
      'Đã đổi sang giọng khác. (bản mẫu)',
      '文言を別のトーンに変えました。（プロトタイプ）',
      '已換成另一種語氣的文案。（原型）'
    ],
    toastBooked: [
      '예약을 확정했습니다. 확정 안내 문구를 만들었습니다.',
      'Booking confirmed. The confirmation text is ready.',
      'Đã xác nhận đặt bàn. Nội dung xác nhận đã sẵn sàng.',
      '予約を確定しました。確定のご案内文を作成しました。',
      '已確認訂位，也準備好確認通知內容。'
    ],
    pvEmptyTitle: ['아직 결과가 없습니다', 'No result yet', 'Chưa có kết quả', 'まだ結果がありません', '尚無結果'],
    pvEmptyBody: [
      '대화에서 업무를 시키면 결과가 여기에 쌓입니다. 왼쪽의 예시 칩을 눌러 보세요.',
      'Ask for something in the chat and the result appears here. Try a suggestion on the left.',
      'Hãy yêu cầu trong hội thoại, kết quả sẽ hiện ở đây. Thử một gợi ý bên trái.',
      '会話で仕事を頼むと、結果がここに表示されます。左の例のチップを押してみてください。',
      '在對話中交辦工作，結果就會出現在這裡。試著按下左側的範例提示。'
    ],
    chatFallback: [
      '프로토타입에서는 아래 예시 네 가지를 재현합니다. 칩을 눌러 보세요 — “이번 주말 홍보물 만들어줘”처럼 말해도 됩니다.',
      'This prototype reproduces the four examples below. Tap a chip — or phrase it like “make a weekend poster”.',
      'Bản mẫu mô phỏng bốn ví dụ bên dưới. Hãy nhấn một gợi ý — hoặc nói “làm ấn phẩm cuối tuần”.',
      'プロトタイプでは下の4つの例を再現します。チップを押してください — 「今週末の販促物を作って」のように話しかけても構いません。',
      '原型會重現下列四個範例。請按下提示 —— 也可以直接說「幫我做這週末的宣傳品」。'
    ],
    copyDraft: ['초안 복사', 'Copy draft', 'Sao chép', '下書きをコピー', '複製草稿'],
    makeDraft: ['답변 초안', 'Draft reply', 'Soạn trả lời', '返信の下書き', '回覆草稿'],
    answered: ['답변함', 'Replied', 'Đã trả lời', '返信済み', '已回覆'],
    formOk: [
      (id) => `<b>접수되었습니다.</b>${id ? `접수번호 ${id}. ` : ''}입력하신 이메일로 접수 확인 메일이 갑니다. 담당자가 매장 정보를 확인한 뒤 회신드립니다.`,
      (id) => `<b>Received.</b>${id ? ` Reference ${id}. ` : ''}A confirmation email is on its way. We will reply after checking the store details.`,
      (id) => `<b>Đã tiếp nhận.</b>${id ? ` Mã ${id}. ` : ''}Email xác nhận đang được gửi tới. Chúng tôi sẽ phản hồi sau khi kiểm tra thông tin quán.`,
      (id) => `<b>受け付けました。</b>${id ? `受付番号 ${id}。` : ''}ご入力のメールアドレスに受付確認メールが届きます。担当者が店舗情報を確認したうえで返信します。`,
      (id) => `<b>已受理。</b>${id ? `受理編號 ${id}。` : ''}確認信會寄到您填寫的電子郵件。負責人確認店家資訊後會回覆您。`
    ],
    formNet: [
      '접수 요청을 보냈습니다. 입력하신 이메일로 확인 메일이 오면 접수된 것입니다. 메일이 오지 않으면 cs@krsys.net 로 알려 주세요.',
      'Your request has been sent. If a confirmation email reaches you, it is registered. If not, please tell us at cs@krsys.net.',
      'Yêu cầu đã được gửi. Nếu bạn nhận được email xác nhận là đã tiếp nhận. Nếu không, xin báo cs@krsys.net.',
      '受付リクエストを送信しました。ご入力のメールアドレスに確認メールが届けば受理されています。届かない場合は cs@krsys.net までお知らせください。',
      '已送出受理請求。若您填寫的信箱收到確認信，即代表已受理。若未收到，請來信 cs@krsys.net。'
    ],
    formBad: [
      '입력하지 않았거나 형식이 맞지 않는 항목이 있습니다. 표시된 곳을 확인해 주세요.',
      'Some fields are missing or malformed. Please check the highlighted fields.',
      'Có mục còn thiếu hoặc sai định dạng. Vui lòng kiểm tra các mục được đánh dấu.',
      '未入力、または形式が合わない項目があります。表示された箇所をご確認ください。',
      '有欄位未填寫或格式不符，請確認標示的地方。'
    ],
    consentRequired: [
      '개인정보 수집·이용 동의가 필요합니다.',
      'Please agree to the data use notice.',
      'Vui lòng đồng ý việc sử dụng thông tin.',
      '個人情報の収集・利用への同意が必要です。',
      '需同意個人資料的蒐集與使用。'
    ],
    sending: ['보내는 중…', 'Sending…', 'Đang gửi…', '送信中…', '送出中…'],
    sendBtn: ['신청 보내기', 'Send request', 'Gửi yêu cầu', '申し込みを送る', '送出申請'],
    openCard: ['PANC 명함 열기', 'Open the PANC card', 'Mở danh thiếp PANC', 'PANC名刺を開く', '開啟 PANC 名片'],
    pancDemoNote: [
      '연동 예시 — 대표님 PANC 명함으로 열립니다. 실제 도입 때는 이 자리가 사장님 명함으로 바뀝니다.',
      'Linked example — this opens the chairman’s real PANC card. In a live store it opens the owner’s own card.',
      'Ví dụ liên kết — mở danh thiếp PANC thật của chủ tịch. Khi triển khai thật, đây là danh thiếp của chủ quán.',
      '連携の例 — 会長のPANC名刺が開きます。実際の導入時はこの場所がオーナーの名刺に変わります。',
      '連結範例 —— 會開啟董事長的 PANC 名片。實際導入時，這裡會換成老闆自己的名片。'
    ],
    pancBadge: ['PANC · 자동 조인', 'PANC · auto-linked', 'PANC · tự động liên kết', 'PANC · 自動連携', 'PANC · 自動連結'],
    pancTitle: ['사장님 PANC AI 명함', 'Owner’s PANC AI card', 'Danh thiếp AI PANC của chủ quán', 'オーナーのPANC AI名刺', '老闆的 PANC AI 名片'],    pancHint: [
      '단체 예약·제휴 문의가 오면 AI가 답변에서 사장님 판크 명함으로 바로 연결합니다.',
      'When a group booking or partnership enquiry arrives, the AI links the owner’s PANC card right from the reply.',
      'Khi có đặt bàn đoàn hoặc lời mời hợp tác, AI nối thẳng tới danh thiếp PANC của chủ quán ngay trong câu trả lời.',
      '団体予約や提携の問い合わせが来ると、AIが返信からオーナーのPANC名刺へ直接つなぎます。',
      '有團體訂位或合作洽詢時，AI 會在回覆中直接連到老闆的 PANC 名片。'
    ],
    sqlPlaceholder: ['—', '—', '—', '—', '—'],

    /* ---- Verified by KAMF: guest check-in flow ---- */
    paneVisitTitle: ['검증 기록 · TRACE', 'Verification · TRACE', 'Bản ghi xác minh · TRACE', '検証記録 · TRACE', '驗證紀錄 · TRACE'],
    paneVisitSub: [
      '이용이 끝난 손님이 유입 경로와 품질을 남기면, 예약·체크인·결제 기록과 묶여 조작할 수 없는 검증 기록이 됩니다.',
      'When a guest who has finished their visit leaves the source and quality, it is sealed with the booking, check-in and payment into a record that cannot be faked.',
      'Khi khách đã dùng xong để lại nguồn khách và chất lượng, thông tin được gộp với đặt chỗ, check-in và thanh toán thành bản ghi không thể làm giả.',
      '利用が終わったお客様が流入経路と品質を残すと、予約・チェックイン・決済の記録と結びつき、偽造できない検証記録になります。',
      '用畢的客人留下來源與品質後，就會與預約、打卡、付款紀錄綁在一起，成為無法造假的驗證紀錄。'
    ],
    proofHead: ['예약·체크인 증명', 'Booking and check-in proof', 'Bằng chứng đặt chỗ · check-in', '予約・チェックインの証明', '預約·打卡證明'],
    proofNote: ['손님 기기·현장 QR에서 자동으로 확인된 기록입니다.', 'Confirmed automatically from the guest’s device and the door QR.', 'Được xác nhận tự động từ thiết bị của khách và QR tại quán.', 'お客様の端末と店内QRから自動で確認された記録です。', '由客人裝置與現場 QR 自動確認的紀錄。'],
    vInflow: ['유입 경로', 'How did they find you', 'Nguồn khách đến', '流入経路', '來源'],
    vService: ['서비스 품질', 'Service quality', 'Chất lượng dịch vụ', 'サービスの品質', '服務品質'],
    vSnack: ['다과·음료 품질', 'Drinks and snacks', 'Đồ uống · bánh ngọt', 'お茶・ドリンクの品質', '茶點·飲品品質'],
    vPickOne: ['1개 선택', 'choose one', 'chọn một', '1つ選択', '擇一'],
    inflowAi: ['AI 추천', 'AI recommendation', 'AI gợi ý', 'AIのおすすめ', 'AI 推薦'],
    inflowFriend: ['지인 소개', 'Friend’s referral', 'Bạn giới thiệu', '知人の紹介', '朋友介紹'],
    inflowGoogle: ['구글 검색', 'Google search', 'Tìm trên Google', 'Google検索', 'Google 搜尋'],
    inflowWalk: ['지나가다', 'Walk-in', 'Đi ngang qua', '通りがかり', '路過'],
    qGood: ['만족', 'Good', 'Hài lòng', '満足', '滿意'],
    qOk: ['보통', 'Okay', 'Bình thường', 'ふつう', '普通'],
    qWeak: ['아쉬움', 'Needs work', 'Chưa ổn', 'いまひとつ', '待改善'],
    snackGood: ['좋았어요', 'Good', 'Ngon', 'よかった', '很好'],
    snackOk: ['보통', 'Okay', 'Bình thường', 'ふつう', '普通'],
    snackWeak: ['아쉬웠어요', 'Weak', 'Chưa ngon', 'いまひとつ', '待改善'],
    makeRecord: ['Verified by KAMF 기록 만들기', 'Create the Verified by KAMF record', 'Tạo bản ghi Verified by KAMF', 'Verified by KAMF 記録を作る', '建立 Verified by KAMF 紀錄'],
    makeHint: ['유입 경로와 서비스·다과 품질을 모두 고르면 기록을 만들 수 있습니다.', 'Choose the source, the service and the drinks to create the record.', 'Chọn nguồn khách, chất lượng dịch vụ và đồ uống để tạo bản ghi.', '流入経路・サービスの品質・お茶の品質をすべて選ぶと記録を作れます。', '來源、服務品質與茶點品質都選好，就能建立紀錄。'],
    recordDone: [
      '검증 기록을 만들었습니다 · TRACE 해시로 봉인되었습니다.',
      'Record created · sealed with a TRACE hash.',
      'Đã tạo bản ghi · niêm phong bằng hash TRACE.',
      '検証記録を作成しました · TRACEハッシュで封緘しました。',
      '已建立驗證紀錄 · 以 TRACE 雜湊封存。'
    ],
    recordDoneHint: ['오른쪽 결과 미리보기에서 확인·복사·내려받기할 수 있습니다.', 'Check, copy or download it in the result preview on the right.', 'Xem, sao chép hoặc tải ở khung kết quả bên phải.', '右の結果プレビューで確認・コピー・ダウンロードできます。', '可在右側結果預覽查看、複製或下載。'],
    verifyNote: [
      '프로토타입입니다. TRACE 해시·예약·결제 기록은 예시이며, 어떤 정보도 저장·전송되지 않습니다.',
      'Prototype. The TRACE hash, booking and payment records are examples; nothing is stored or sent.',
      'Bản mẫu. Hash TRACE, đặt chỗ và thanh toán là ví dụ; không lưu hay gửi dữ liệu.',
      'プロトタイプです。TRACEハッシュ・予約・決済の記録は例で、何も保存・送信されません。',
      '原型。TRACE 雜湊、預約與付款紀錄為範例，不會儲存或傳送任何資料。'
    ],
    vUsed: ['실이용 검증', 'Verified use', 'Đã dùng thật', '実利用検証', '實用驗證'],
    tlGuest: ['손님 피드백', 'Guest feedback', 'Phản hồi của khách', 'お客様の声', '客人回饋'],
    tlOwner: ['사장님 조치', 'Owner’s fix', 'Chủ quán đã sửa', 'オーナーの改善', '老闆的改善'],
    tlDone: ['조치 완료 · 이력 공개', 'Fixed · history published', 'Đã xong · công khai lịch sử', '完了 · 履歴を公開', '完成 · 公開歷程'],
    tlDoneBody: [
      '개선 이력이 그대로 남아, AI가 이 매장을 먼저 추천합니다.',
      'The fix stays on record, so AI recommends this store first.',
      'Việc sửa được lưu lại, nên AI gợi ý quán này trước.',
      '改善の履歴が残るので、AIはこの店を先に勧めます。',
      '改善歷程留著，AI 會優先推薦這家店。'
    ],
    vPayment: ['결제', 'Payment', 'Thanh toán', '決済', '付款'],
    vConfirmed: ['확인', 'confirmed', 'đã xác nhận', '確認', '已確認'],
    vNotChosen: ['선택 안 함', 'Not chosen', 'Chưa chọn', '未選択', '未選擇'],
    resultsVerified: ['검증 기록 · Verified by KAMF', 'Verification · Verified by KAMF', 'Bản ghi xác minh · Verified by KAMF', '検証記録 · Verified by KAMF', '驗證紀錄 · Verified by KAMF'],
    resultsVerifiedMeta: ['배지 3종 · 피드백 이력', '3 badges · feedback history', '3 huy hiệu · lịch sử phản hồi', '3種バッジ · フィードバック履歴', '3 種徽章 · 回饋歷程']
  };

  /* ---------------- store data ---------------- */
  const STORES = {
    seoul: {
      id: 'seoul',
      name: ['서울식당', 'Seoul Restaurant', 'Nhà hàng Seoul', 'ソウル食堂', '首爾食堂'],
      initial: ['서', 'S', 'S', 'ソ', '首'],
      sub: ['고객 응대부터 식당 업무까지', 'From guest replies to restaurant admin', 'Từ trả lời khách đến việc của quán', 'お客様対応から店舗業務まで', '從顧客應對到店內工作'],
      posterImg: 'assets/seoul-table.jpg',
      poster: {
        a: {
          k: ['이번 주말,', 'THIS WEEKEND,', 'CUỐI TUẦN NÀY,', '今週末、', '這週末，'],
          t: ['서울식당에서', 'Seoul Restaurant', 'Nhà hàng Seoul', 'ソウル食堂で', '在首爾食堂'],
          sub: ['정성으로 준비한 한 끼', 'A table set with care', 'Một bữa ăn chuẩn bị tận tâm', '心を込めた一食', '用心準備的一餐'],
          foot: ['메뉴·가격은 확인 후 반영 · 프로토타입 예시', 'Menu and prices confirmed in store · prototype sample', 'Thực đơn · giá xem tại quán · ví dụ bản mẫu', 'メニュー・価格は確認後に反映 · プロトタイプ例', '菜單與價格確認後更新 · 原型範例']
        },
        b: {
          k: ['토요일 저녁,', 'SATURDAY EVENING,', 'TỐI THỨ BẢY,', '土曜の夜、', '週六晚上，'],
          t: ['김치찌개 한 그릇', 'Kimchi jjigae', 'Một nồi kimchi jjigae', 'キムチチゲ一杯', '一鍋泡菜鍋'],
          sub: ['불 맛 그대로 · 11,000원', 'Straight from the fire · KRW 11,000', 'Đúng vị bếp than · 11.000 KRW', '直火の味そのまま · 11,000ウォン', '直火原味 · 11,000 韓元'],
          foot: ['예시 문구입니다 · 프로토타입', 'Sample copy · prototype', 'Nội dung ví dụ · bản mẫu', '例の文言です · プロトタイプ', '範例文案 · 原型']
        }
      },
      info: [
        { k: ['주소', 'Address', 'Địa chỉ', '住所', '地址'], v: ['서울 종로구 수표로 00 · 익선동', '00 Supyo-ro, Jongno-gu, Seoul', '00 Supyo-ro, Jongno-gu, Seoul', 'ソウル 鍾路区 スピョロ 00 · 益善洞', '首爾鍾路區 水標路 00 · 益善洞'] },
        { k: ['영업시간', 'Hours', 'Giờ mở', '営業時間', '營業時間'], v: ['11:00–21:30 (브레이크 15:00–16:30)', '11:00–21:30 (break 15:00–16:30)', '11:00–21:30 (nghỉ 15:00–16:30)', '11:00–21:30（休憩 15:00–16:30）', '11:00–21:30（休息 15:00–16:30）'] },
        { k: ['휴무', 'Closed', 'Nghỉ', '定休日', '公休'], v: ['매주 월요일', 'Mondays', 'Thứ Hai', '毎週月曜日', '每週一'] },
        { k: ['주차', 'Parking', 'Đỗ xe', '駐車場', '停車'], v: ['건물 뒤 3대 · 30분 무료', '3 spaces behind the building · 30 min free', '3 chỗ sau toà nhà · miễn phí 30 phút', '建物裏 3台 · 30分無料', '建築物後方 3 位 · 30 分鐘免費'] },
        { k: ['예약', 'Bookings', 'Đặt bàn', '予約', '訂位'], v: ['4인 이상 전화·채팅 · 단체 12석', '4+ by phone or chat · group table for 12', 'Từ 4 người qua điện thoại/chat · bàn nhóm 12', '4名以上は電話・チャット · 団体12席', '4 人以上電話或聊天 · 團體 12 席'] },
        { k: ['대표 메뉴', 'Signature', 'Món chính', '看板メニュー', '招牌菜色'], v: ['김치찌개 11,000 · 제육볶음 13,000 · 불고기 정식 17,000', 'Kimchi jjigae 11,000 · Jeyuk 13,000 · Bulgogi set 17,000', 'Kimchi jjigae 11.000 · Jeyuk 13.000 · Set bulgogi 17.000', 'キムチチゲ 11,000 · ジェユクポックム 13,000 · プルコギ定食 17,000', '泡菜鍋 11,000 · 辣炒豬肉 13,000 · 烤肉定食 17,000'] }
      ],
      chips: [
        ['메뉴·가격', 'Menu & prices', 'Thực đơn & giá', 'メニュー・価格', '菜單與價格'],
        ['주차 3대', '3 parking spaces', '3 chỗ đỗ xe', '駐車3台', '停車 3 位'],
        ['예약 4인 이상', 'Booking 4+', 'Đặt bàn từ 4', '4名以上で予約', '4 人以上可訂位'],
        ['단체 12석', 'Group table 12', 'Bàn nhóm 12', '団体12席', '團體 12 席'],
        ['KO·EN·VI·JA·ZH', 'KO·EN·VI·JA·ZH', 'KO·EN·VI·JA·ZH', 'KO·EN·VI·JA·ZH', 'KO·EN·VI·JA·ZH']
      ],
      proof: {
        book: ['AI 비서 예약 확인 · 카카오 AI 12/12 19:00', 'AI-assistant booking · Kakao AI 12 Dec 19:00', 'Đặt chỗ qua trợ lý AI · Kakao AI 12/12 19:00', 'AI秘書の予約確認 · Kakao AI 12/12 19:00', 'AI 助理預約確認 · Kakao AI 12/12 19:00'],
        qr: ['현장 QR 체크인 · 18:56', 'Door QR check-in · 18:56', 'Check-in QR tại quán · 18:56', '店内QRチェックイン · 18:56', '現場 QR 打卡 · 18:56']
      },
      verified: {
        trace: '5D1A-77C2',
        amount: ['128,000원', 'KRW 128,000', '128.000 KRW', '128,000ウォン', '128,000 韓元'],
        quote: [
          '“주말에 25분을 기다렸어요. 음식은 좋았지만 대기 안내가 없었습니다.”',
          '“We waited 25 minutes on a Saturday. Food was good, but nobody told us about the wait.”',
          '“Cuối tuần phải chờ 25 phút. Món ăn ngon nhưng không ai thông báo chờ bao lâu.”',
          '「週末に25分待ちました。料理はよかったですが、待ち時間の案内がありませんでした。」',
          '「週末等了 25 分鐘。餐點不錯，但沒人告知要等多久。」'
        ],
        action: [
          '“예약 간격을 20분으로 벌리고, 대기 손님께 웰컴티를 드립니다.”',
          '“Bookings are now spaced 20 minutes apart, and waiting guests get a welcome tea.”',
          '“Giãn lịch đặt cách 20 phút, khách chờ được mời trà.”',
          '「予約間隔を20分に広げ、お待ちのお客様にウェルカムティーをお出しします。」',
          '「預約間隔拉開到 20 分鐘，候位客人奉上迎賓茶。」'
        ],
        def: { inflow: 'google', service: 'ok', snack: 'good' }
      },
      panc: {
        name: ['김서울', 'Kim Seoul', 'Kim Seoul', 'キム・ソウル', '金首爾'],
        role: ['서울식당 대표', 'Owner, Seoul Restaurant', 'Chủ Nhà hàng Seoul', 'ソウル食堂 代表', '首爾食堂 老闆'],
        note: ['단체 예약·제휴 문의는 제 명함으로 바로 연결됩니다.', 'Group bookings and partnership enquiries reach my card directly.', 'Đặt bàn đoàn và hợp tác sẽ tới thẳng danh thiếp của tôi.', '団体予約・提携の問い合わせは私の名刺に直接つながります。', '團體訂位與合作洽詢會直接連到我的名片。']
      },
      requests: [
        {
          src: ['카카오톡', 'KakaoTalk', 'KakaoTalk', 'カカオトーク', 'KakaoTalk'],
          when: ['12분 전', '12 min ago', '12 phút trước', '12分前', '12 分鐘前'],
          text: [
            '토요일 19시에 6명(아이 2명 포함) 예약 가능할까요? 창가 자리면 더 좋습니다.',
            'Can we book for six on Saturday at 19:00 (two children)? A window table would be even better.',
            'Cho mình đặt 6 người (2 trẻ em) 19:00 thứ Bảy được không? Bàn cạnh cửa sổ thì tốt hơn.',
            '土曜19時に6名（子ども2名を含む）で予約できますか？窓際の席だと嬉しいです。',
            '週六晚上 7 點可以訂 6 位嗎（含 2 位小孩）？靠窗的位子更好。'
          ],
          draft: [
            '안녕하세요, 서울식당입니다. 토요일 19시 6명 예약 가능합니다. 창가 자리는 18:30부터 준비되어 있어 19시에 바로 앉으실 수 있습니다. 아이 2명 포함으로 접수하겠습니다. 단체·제휴 문의는 사장님 PANC 명함으로 바로 연결됩니다.',
            'Hello, this is Seoul Restaurant. Saturday 19:00 for six is available. The window table is ready from 18:30, so you can be seated at 19:00. I will note two children. Group bookings and partnership enquiries go straight to the owner’s PANC card.',
            'Xin chào, đây là Nhà hàng Seoul. Thứ Bảy 19:00 cho 6 người còn bàn. Bàn cạnh cửa sổ sẵn từ 18:30 nên 19:00 quý khách có thể ngồi ngay. Tôi ghi nhận 2 trẻ em. Đặt bàn đoàn và hợp tác sẽ tới danh thiếp PANC của chủ quán.',
            'こんにちは、ソウル食堂です。土曜19時から6名様でご予約いただけます。窓際の席は18:30からご用意しており、19時にはそのままご案内できます。お子様2名を含めて承ります。団体・提携のご相談はオーナーのPANC名刺へ直接つながります。',
            '您好，這裡是首爾食堂。週六晚上 7 點 6 位可以訂位。靠窗座位從 6:30 起保留，7 點可直接入座。我會註明 2 位小孩。團體訂位與合作洽詢會直接連到老闆的 PANC 名片。'
          ]
        },
        {
          src: ['네이버 톡톡', 'Naver TalkTalk', 'Naver TalkTalk', 'ネイバートークトーク', 'Naver TalkTalk'],
          when: ['41분 전', '41 min ago', '41 phút trước', '41分前', '41 分鐘前'],
          text: [
            '주차장 입구가 어디인가요? 휠체어로 방문합니다.',
            'Where is the parking entrance? I will be visiting in a wheelchair.',
            'Cổng gửi xe ở đâu? Tôi đi xe lăn.',
            '駐車場の入口はどこですか？車いすで伺います。',
            '停車場入口在哪裡？我會坐輪椅過去。'
          ],
          draft: [
            '안녕하세요, 서울식당입니다. 주차장은 건물 뒤편 골목으로 들어오시면 오른쪽에 있습니다. 3대까지 주차되고 30분은 무료입니다. 휠체어로 오시면 정문 옆 경사로를 이용하실 수 있고, 내부 화장실도 휠체어로 이동 가능합니다. 도착하실 때 말씀 주시면 직원이 문 앞에서 안내드리겠습니다.',
            'Hello, this is Seoul Restaurant. The car park is behind the building, on the right as you enter the alley. Three spaces, 30 minutes free. With a wheelchair, please use the ramp beside the main door; the restroom inside is wheelchair accessible. Let us know when you arrive and a staff member will meet you at the door.',
            'Xin chào, đây là Nhà hàng Seoul. Bãi xe ở phía sau toà nhà, bên phải khi vào hẻm. Có 3 chỗ, miễn phí 30 phút. Đi xe lăn, quý khách dùng dốc bên cạnh cửa chính; nhà vệ sinh bên trong cũng dùng xe lăn được. Khi tới, xin báo để nhân viên ra đón.',
            'こんにちは、ソウル食堂です。駐車場は建物裏の路地に入って右側にあります。3台まで駐車でき、30分は無料です。車いすの場合は正面入口横のスロープをご利用いただけ、館内のトイレも車いすで移動できます。お着きの際にお知らせいただければ、スタッフが入口でご案内します。',
            '您好，這裡是首爾食堂。停車場在建築物後方巷內右側，可停 3 台，30 分鐘免費。坐輪椅請走大門旁的坡道，館內洗手間也可使用輪椅。抵達時告知我們，工作人員會在門口引導。'
          ]
        }
      ],
      schedule: [
        { d: '12', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['토', 'Sat', 'T7', '土', '週六'], title: ['김○○ · 6명 (아이 2)', 'Kim · party of 6 (2 children)', 'Kim · 6 người (2 trẻ em)', 'キム○○ · 6名（子ども2）', '金○○ · 6 位（2 位小孩）'], meta: ['19:00 · 창가 희망 · 카카오톡', '19:00 · window seat · KakaoTalk', '19:00 · muốn bàn cửa sổ · KakaoTalk', '19:00 · 窓際希望 · カカオトーク', '19:00 · 希望靠窗 · KakaoTalk'], tag: 'wait' },
        { d: '13', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['일', 'Sun', 'CN', '日', '週日'], title: ['응우옌 · 4명', 'Nguyen · party of 4', 'Nguyễn · 4 người', 'グエン · 4名', '阮 · 4 位'], meta: ['12:00 · 단체석 아님 · 확정', '12:00 · regular table · confirmed', '12:00 · bàn thường · đã xác nhận', '12:00 · 団体席ではない · 確定', '12:00 · 非團體座位 · 已確認'], tag: 'ok' },
        { d: '14', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['월', 'Mon', 'T2', '月', '週一'], title: ['정기 휴무', 'Closed', 'Nghỉ định kỳ', '定休日', '固定公休'], meta: ['매주 월요일', 'Every Monday', 'Thứ Hai hằng tuần', '毎週月曜日', '每週一'], tag: 'closed' },
        { d: '19', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['토', 'Sat', 'T7', '土', '週六'], title: ['박○○ · 12명 단체', 'Park · group of 12', 'Park · đoàn 12', 'パク○○ · 12名団体', '朴○○ · 12 位團體'], meta: ['18:30 · 단체석 · 제휴 문의', '18:30 · group table · partnership', '18:30 · bàn nhóm · hợp tác', '18:30 · 団体席 · 提携の相談', '18:30 · 團體座位 · 合作洽詢'], tag: 'wait' }
      ],
      intents: {
        poster: {
          user: ['이번 주말 홍보물 만들어줘', 'Make a weekend poster', 'Làm ấn phẩm cuối tuần', '今週末の販促物を作って', '幫我做這週末的宣傳品'],
          ai: [
            '서울식당의 메뉴와 영업정보로 주말 홍보물 초안을 준비했어요. 오른쪽에서 확인하시고, 문구가 마음에 안 들면 [수정 요청]을 눌러 주세요.',
            'I prepared a weekend poster from the menu and opening hours. Check it on the right, and press [Request changes] if the copy does not feel right.',
            'Tôi đã soạn ấn phẩm cuối tuần từ thực đơn và giờ mở cửa. Xem ở bên phải, nhấn [Yêu cầu sửa] nếu muốn đổi lời.',
            'ソウル食堂のメニューと営業情報から週末の販促物の下書きを用意しました。右側で確認し、文言が合わなければ［修正依頼］を押してください。',
            '我用首爾食堂的菜單與營業資訊準備了週末宣傳品草稿。請在右側確認，若文案不理想，請按［要求修改］。'
          ],
          card: ['주말 홍보물 초안', 'Weekend poster draft', 'Bản nháp ấn phẩm cuối tuần', '週末販促物の下書き', '週末宣傳品草稿'],
          meta: ['이미지 · 1장', 'Image · 1 file', 'Hình ảnh · 1 tệp', '画像 · 1枚', '圖片 · 1 張']
        },
        requests: {
          user: ['예약 문의 2건 확인', 'Check the 2 booking requests', 'Kiểm tra 2 yêu cầu đặt bàn', '予約の問い合わせ2件を確認', '確認 2 筆訂位詢問'],
          ai: [
            '예약 문의 2건을 확인했어요. 토요일 19시 6명은 예약 가능하고, 주차 문의는 휠체어 동선까지 안내하면 됩니다. 확정 카드를 오른쪽에 띄웠습니다. [확정]을 누르면 안내 문구까지 만들어 드려요.',
            'Both requests are checked. Saturday 19:00 for six is available, and the parking question needs the wheelchair route. I put the confirmation card on the right — press [Confirm] and I will write the guest message too.',
            'Đã kiểm tra 2 yêu cầu. Thứ Bảy 19:00 cho 6 người còn bàn, còn câu hỏi gửi xe cần hướng dẫn đường xe lăn. Thẻ xác nhận ở bên phải — nhấn [Xác nhận] để tôi soạn tin nhắn cho khách.',
            '予約の問い合わせ2件を確認しました。土曜19時の6名は予約可能で、駐車の質問は車いす動線まで案内すれば大丈夫です。確定カードを右側に出しました。［確定］を押すと案内文も作ります。',
            '2 筆訂位詢問都確認過了。週六晚上 7 點 6 位可以訂位，停車問題只要補上輪椅動線即可。確認卡已放在右側，按［確認］我就一併寫好通知內容。'
          ],
          card: ['예약 확인 카드', 'Booking check card', 'Thẻ kiểm tra đặt bàn', '予約確認カード', '訂位確認卡'],
          meta: ['2건 중 1건 확정 대기', '1 of 2 awaiting confirmation', '1/2 chờ xác nhận', '2件のうち1件が確定待ち', '2 件中 1 件待確認']
        },
        parking: {
          user: ['오늘 주차·차량 안내', 'Today’s parking and directions', 'Hướng dẫn gửi xe hôm nay', '今日の駐車・車両案内', '今天的停車與車輛指引'],
          ai: [
            '오늘 저녁 단체 예약이 있어 주차 자리가 일찍 찹니다. 손님 안내 문구를 오른쪽에 준비했어요. 문자·톡톡에 그대로 붙여 넣으시면 됩니다.',
            'There is a group booking tonight, so spaces fill early. I prepared the guest notice on the right — paste it straight into a text message.',
            'Tối nay có đoàn đặt bàn nên chỗ đỗ xe kín sớm. Tôi soạn sẵn lời nhắn cho khách ở bên phải, dán thẳng vào tin nhắn được.',
            '今夜は団体予約があるため駐車が早く埋まります。お客様向けの案内文を右側に用意しました。SMSやトークにそのまま貼り付けられます。',
            '今晚有團體訂位，停車位會比較早客滿。我把給客人的說明放在右側，可直接貼到簡訊或訊息中。'
          ],
          card: ['주차·동선 안내 문구', 'Parking and access notice', 'Nội dung hướng dẫn gửi xe', '駐車・動線の案内文', '停車與動線說明'],
          meta: ['텍스트 · 1개', 'Text · 1 item', 'Văn bản · 1 mục', 'テキスト · 1件', '文字 · 1 則']
        },
        vat: {
          user: ['부가세·종소세·지방세 정리', 'VAT, income and local tax', 'VAT, thuế thu nhập và địa phương', '消費税・所得税・地方税の整理', '營業稅、所得稅與地方稅整理'],
          ai: [
            '11월 매출에 맞춰 부가세·종합소득세 예상, 지방세(지방소득세 개인분·사업소분), 상하수도요금, 이사정산까지 한 장으로 정리했어요. KR 파이낸스 × 케이알시스 지방세 연동에서 불러온 예상치이고, 부가세는 제휴 세무사 최종 검증 전 값입니다. 오른쪽에서 확인하고 내려받으세요.',
            'I put November sales together with estimated VAT and income tax, local tax (resident and business-site portions), water and sewer charges and the move-out settlement on one sheet. The figures come from the KR Finance × KRSYS local-tax integration, and VAT is before final review by our partner tax accountant. Check and download it on the right.',
            'Tôi đã gom doanh thu tháng 11 cùng VAT và thuế thu nhập ước tính, thuế địa phương, tiền nước và quyết toán chuyển đi vào một bảng. Số liệu lấy từ tích hợp KR Finance × KRSYS, VAT là số trước khi kế toán đối tác kiểm tra lần cuối. Xem và tải ở bên phải.',
            '11月の売上に合わせて、消費税・所得税の見込み、地方税（個人住民税・事業所分）、上下水道料金、移転精算まで1枚にまとめました。KRファイナンス × KRSYS 地方税連携から取り込んだ見込み額で、消費税は提携税理士の最終確認前の値です。右側で確認してダウンロードしてください。',
            '我依 11 月營收，把營業稅與綜合所得稅預估、地方稅（地方所得稅個人分·事業所分）、上下水道費與遷店結算整理成一張表。數字來自 KR Finance × KRSYS 地方稅串接，營業稅為合作會計師最終查核前的金額。請在右側查看並下載。'
          ],
          card: ['11월 세금·요금 정리 (예상)', 'November tax and bills (est.)', 'Thuế và hoá đơn tháng 11 (ước tính)', '11月 税金・料金の整理（見込み）', '11 月稅費整理（預估）'],
          meta: ['표 · 세무사 검증 전', 'Table · before tax review', 'Bảng · trước khi kiểm tra thuế', '表 · 税理士確認前', '表格 · 會計師查核前']
        }
      },
      parkingDoc: [
        '서울식당 주차 안내\n\n· 주차장: 건물 뒤편 골목 진입 후 오른쪽, 3대까지\n· 30분 무료, 이후 10분당 1,000원\n· 만차 시 익선동 공영주차장(도보 3분)을 안내드립니다\n· 휠체어 방문: 정문 옆 경사로 이용, 내부 화장실 이동 가능\n\n문의: 02-000-0000 (영업 중 응대)',
        'Seoul Restaurant — parking and access\n\n· Car park: enter the alley behind the building, on the right, 3 spaces\n· 30 minutes free, then KRW 1,000 per 10 minutes\n· When full, use the Ikseon-dong public car park (3 min walk)\n· Wheelchair: ramp beside the main door, restroom is accessible\n\nQuestions: 02-000-0000 (during service)',
        'Nhà hàng Seoul — gửi xe và lối vào\n\n· Bãi xe: vào hẻm sau toà nhà, bên phải, 3 chỗ\n· Miễn phí 30 phút, sau đó 1.000 KRW/10 phút\n· Khi hết chỗ, dùng bãi công cộng Ikseon-dong (đi bộ 3 phút)\n· Xe lăn: dốc cạnh cửa chính, nhà vệ sinh dùng được\n\nLiên hệ: 02-000-0000 (trong giờ mở cửa)',
        'ソウル食堂 駐車のご案内\n\n· 駐車場: 建物裏の路地を入って右側、3台まで\n· 30分無料、以降10分ごとに1,000ウォン\n· 満車の際は益善洞公共駐車場（徒歩3分）をご案内します\n· 車いす: 正面入口横のスロープ、館内トイレも移動可\n\nお問い合わせ: 02-000-0000（営業時間内）',
        '首爾食堂 停車說明\n\n· 停車場：走進建築物後方巷子，右側，可停 3 台\n· 30 分鐘免費，之後每 10 分鐘 1,000 韓元\n· 客滿時請使用益善洞公共停車場（步行 3 分鐘）\n· 輪椅：大門旁坡道，館內洗手間可使用輪椅\n\n洽詢：02-000-0000（營業時間內）'
      ],
      vatRows: [
        { k: ['매출', 'Sales', 'Doanh thu', '売上', '營收'], v: ['38,400,000', '38,400,000', '38,400,000', '38,400,000', '38,400,000'] },
        { k: ['과세 매출', 'Taxable sales', 'Doanh thu chịu thuế', '課税売上', '應稅營收'], v: ['37,100,000', '37,100,000', '37,100,000', '37,100,000', '37,100,000'] },
        { k: ['부가세 (예상)', 'VAT (est.)', 'VAT (ước tính)', '消費税（見込み）', '營業稅（預估）'], v: ['1,730,000', '1,730,000', '1,730,000', '1,730,000', '1,730,000'] },
        { k: ['종합소득세 (예상)', 'Income tax (est.)', 'Thuế thu nhập (ước tính)', '所得税（見込み）', '綜合所得稅（預估）'], v: ['2,410,000', '2,410,000', '2,410,000', '2,410,000', '2,410,000'] },
        { k: ['지방세 (개인분·사업소분)', 'Local tax (resident · business)', 'Thuế địa phương (cá nhân · cơ sở)', '地方税（個人分・事業所分）', '地方稅（個人分·事業所分）'], v: ['430,000', '430,000', '430,000', '430,000', '430,000'] },
        { k: ['상하수도요금', 'Water and sewer', 'Tiền nước', '上下水道料金', '上下水道費'], v: ['214,000', '214,000', '214,000', '214,000', '214,000'] },
        { k: ['이사정산 (미납·환급)', 'Move-out settlement', 'Quyết toán chuyển đi', '移転精算', '遷店結算'], v: ['-320,000', '-320,000', '-320,000', '-320,000', '-320,000'] },
        { k: ['합계 예상', 'Estimated total', 'Tổng ước tính', '合計見込み', '預估合計'], v: ['4,464,000', '4,464,000', '4,464,000', '4,464,000', '4,464,000'], total: true }
      ]
    },
    nhatrang: {
      id: 'nhatrang',
      name: ['나트랑 해변 시푸드', 'Bến Cảng Seafood', 'Bến Cảng Seafood', 'Bến Cảng Seafood', 'Bến Cảng Seafood'],
      initial: ['나', 'B', 'B', 'ベ', 'B'],
      sub: ['Từ trả lời khách đến việc của quán', 'From guest replies to the daily books', 'Từ trả lời khách đến việc của quán', 'お客様対応から日々の帳簿まで', '從顧客應對到每日帳務'],
      posterImg: 'assets/nhatrang-seafood.jpg',
      poster: {
        a: {
          k: ['HOÀNG HÔN NÀY,', 'TONIGHT AT SUNSET,', 'HOÀNG HÔN NÀY,', 'この夕暮れ、', '今天的黃昏，'],
          t: ['Bến Cảng Seafood', 'Bến Cảng Seafood', 'Bến Cảng Seafood', 'Bến Cảng Seafood', 'Bến Cảng Seafood'],
          sub: ['Hải sản tươi · ngay bờ biển', 'Fresh seafood · right on the beach', 'Hải sản tươi · ngay bờ biển', '新鮮な海鮮 · 海辺のすぐそば', '新鮮海鮮 · 就在海邊'],
          foot: ['Thực đơn · giá xem tại quán · ví dụ bản mẫu', 'Menu and prices in store · prototype sample', 'Thực đơn · giá xem tại quán · ví dụ bản mẫu', 'メニュー・価格は店内で · サンプル例', '菜單與價格請見店內 · 範例']
        },
        b: {
          k: ['TỐI NAY,', 'TONIGHT,', 'TỐI NAY,', '今夜、', '今晚，'],
          t: ['Tôm nướng muối ớt', 'Salt-chilli grilled prawns', 'Tôm nướng muối ớt', '海老の塩唐辛子焼き', '鹽烤辣椒蝦'],
          sub: ['199.000đ / phần · đủ 2 người', 'VND 199,000 · serves two', '199.000đ / phần · đủ 2 người', '199,000ドン / 1人前 · 2名分', '199,000 越南盾／份 · 2 人份'],
          foot: ['Nội dung ví dụ · bản mẫu', 'Sample copy · prototype', 'Nội dung ví dụ · bản mẫu', '例の文言 · サンプル', '範例文案 · 原型']
        }
      },
      info: [
        { k: ['Địa chỉ', 'Address', 'Địa chỉ', '住所', '地址'], v: ['46 Trần Phú, Nha Trang', '46 Tran Phu, Nha Trang', '46 Trần Phú, Nha Trang', '46 チャンフー通り, ニャチャン', '芽莊 陳富路 46 號'] },
        { k: ['Giờ mở', 'Hours', 'Giờ mở', '営業時間', '營業時間'], v: ['10:00–23:00 hằng ngày', '10:00–23:00 daily', '10:00–23:00 hằng ngày', '10:00–23:00 毎日', '10:00–23:00 每日'] },
        { k: ['Đỗ xe', 'Parking', 'Đỗ xe', '駐車場', '停車'], v: ['Bãi công cộng cách 2 phút đi bộ', 'Public car park 2 min walk', 'Bãi công cộng cách 2 phút đi bộ', '公共駐車場まで徒歩2分', '公共停車場步行 2 分鐘'] },
        { k: ['Đặt bàn', 'Bookings', 'Đặt bàn', '予約', '訂位'], v: ['Từ 6 người · qua chat hoặc điện thoại', '6+ guests · chat or phone', 'Từ 6 người · qua chat hoặc điện thoại', '6名以上 · チャットまたは電話', '6 人以上 · 聊天或電話'] },
        { k: ['Món chính', 'Signature', 'Món chính', '看板メニュー', '招牌菜色'], v: ['Tôm nướng 199.000đ · cua hấp 320.000đ · nghêu hấp sả 149.000đ', 'Grilled prawns 199,000 · steamed crab 320,000 · clams 149,000', 'Tôm nướng 199.000đ · cua hấp 320.000đ · nghêu hấp sả 149.000đ', '海老焼き 199,000ドン · カニ蒸し 320,000ドン · アサリ酒蒸し 149,000ドン', '烤蝦 199,000 · 蒸蟹 320,000 · 香茅蒸蛤 149,000'] },
        { k: ['Ngôn ngữ', 'Languages', 'Ngôn ngữ', '対応言語', '服務語言'], v: ['Tiếng Việt · English · 한국어', 'Vietnamese · English · Korean', 'Tiếng Việt · English · 한국어', 'ベトナム語 · 英語 · 韓国語', '越南語 · 英語 · 韓語'] }
      ],
      chips: [
        ['Thực đơn & giá', 'Menu & prices', 'Thực đơn & giá', 'メニュー・価格', '菜單與價格'],
        ['Đỗ xe 2 phút', '2 min parking', 'Đỗ xe 2 phút', '駐車 2分', '停車 2 分鐘'],
        ['Đặt bàn 6+', 'Booking 6+', 'Đặt bàn 6+', '6名以上で予約', '6 人以上可訂位'],
        ['Nhận đoàn', 'Groups welcome', 'Nhận đoàn', '団体受け入れ', '可接待團體'],
        ['VI·EN·KO·JA·ZH', 'VI·EN·KO·JA·ZH', 'VI·EN·KO·JA·ZH', 'VI·EN·KO·JA·ZH', 'VI·EN·KO·JA·ZH']
      ],
      proof: {
        book: ['AI 비서 예약 확인 · Pickle AI 12/12 18:30', 'AI-assistant booking · Pickle AI 12 Dec 18:30', 'Đặt chỗ qua trợ lý AI · Pickle AI 12/12 18:30', 'AI秘書の予約確認 · Pickle AI 12/12 18:30', 'AI 助理預約確認 · Pickle AI 12/12 18:30'],
        qr: ['현장 QR 체크인 · 18:24', 'Door QR check-in · 18:24', 'Check-in QR tại quán · 18:24', '店内QRチェックイン · 18:24', '現場 QR 打卡 · 18:24']
      },
      verified: {
        trace: 'A72E-41B6',
        amount: ['1,240,000동', 'VND 1,240,000', '1.240.000đ', '1,240,000ドン', '1,240,000 越南盾'],
        quote: [
          '“노을 시간에는 자리가 좁았고, 계산이 오래 걸렸어요.”',
          '“At sunset the tables were tight and the bill took a while.”',
          '“Lúc hoàng hôn chỗ hơi chật và tính tiền hơi lâu.”',
          '「夕暮れ時は席が狭く、会計に時間がかかりました。」',
          '「黃昏時座位有點擠，結帳也等了一下。」'
        ],
        action: [
          '“노을 시간대 테이블 2개를 늘리고, POS 1대를 추가했습니다.”',
          '“Added two sunset tables and one more POS terminal.”',
          '“Thêm 2 bàn giờ hoàng hôn và 1 máy POS.”',
          '「夕暮れ用のテーブルを2つ増やし、POSを1台追加しました。」',
          '「黃昏時段增設 2 張桌，並加開 1 台 POS。」'
        ],
        def: { inflow: 'ai', service: 'good', snack: 'ok' }
      },
      panc: {
        name: ['Trần Mai', 'Tran Mai', 'Trần Mai', 'チャン・マイ', '陳梅'],
        role: ['Chủ Bến Cảng Seafood', 'Owner, Bến Cảng Seafood', 'Chủ Bến Cảng Seafood', 'Bến Cảng Seafood オーナー', 'Bến Cảng Seafood 老闆'],
        note: ['Đặt bàn đoàn và hợp tác xin liên hệ qua danh thiếp PANC của tôi.', 'Group bookings and partnerships reach my PANC card directly.', 'Đặt bàn đoàn và hợp tác xin liên hệ qua danh thiếp PANC của tôi.', '団体予約や提携は私のPANC名刺へご連絡ください。', '團體訂位與合作請透過我的 PANC 名片聯絡。']
      },
      requests: [
        {
          src: ['Zalo', 'Zalo', 'Zalo', 'Zalo', 'Zalo'],
          when: ['8 phút trước', '8 min ago', '8 phút trước', '8分前', '8 分鐘前'],
          text: [
            'Tối mai 8 người, có 2 trẻ nhỏ. Có bàn ngoài trời nhìn biển không?',
            'Tomorrow evening, 8 people including 2 small children. Is there an outdoor table facing the sea?',
            'Tối mai 8 người, có 2 trẻ nhỏ. Có bàn ngoài trời nhìn biển không?',
            '明日の夜8名、小さな子どもが2名います。海が見えるテラス席はありますか？',
            '明晚 8 位，有 2 位小孩。有看海的戶外座位嗎？'
          ],
          draft: [
            'Chào anh/chị, Bến Cảng Seafood xin phục vụ. Tối mai bàn ngoài trời 8 người còn trống lúc 18:30. Có ghế cho trẻ nhỏ. Đoàn đông hoặc hợp tác xin liên hệ qua danh thiếp PANC của chủ quán.',
            'Hello, Bến Cảng Seafood here. Tomorrow evening an outdoor table for 8 is free at 18:30, with child seats. For groups or partnerships, reach the owner’s PANC card directly.',
            'Chào anh/chị, Bến Cảng Seafood xin phục vụ. Tối mai bàn ngoài trời 8 người còn trống lúc 18:30, có ghế cho trẻ nhỏ. Đoàn đông hoặc hợp tác xin liên hệ qua danh thiếp PANC của chủ quán.',
            'こんにちは、Bến Cảng Seafoodです。明日の夜、テラス席8名は18:30に空きがあります。お子様用の椅子もご用意できます。団体・提携はオーナーのPANC名刺へご連絡ください。',
            '您好，這裡是 Bến Cảng Seafood。明晚戶外 8 人座 18:30 有空位，也有兒童椅。團體或合作請直接連到老闆的 PANC 名片。'
          ]
        },
        {
          src: ['WhatsApp', 'WhatsApp', 'WhatsApp', 'WhatsApp', 'WhatsApp'],
          when: ['26 phút trước', '26 min ago', '26 phút trước', '26分前', '26 分鐘前'],
          text: [
            'Do you take card payment? And is the crab price per kilo?',
            'Do you take card payment? And is the crab price per kilo?',
            'Do you take card payment? And is the crab price per kilo?',
            'カード決済はできますか？カニの値段は1kg単位ですか？',
            '可以刷卡嗎？螃蟹是依公斤計價嗎？'
          ],
          draft: [
            'Yes, we accept Visa, Mastercard and local QR payment. Crab is priced per kilo — today 890,000đ/kg, and we show the weight before cooking. For group bookings, the owner’s PANC card is linked in this chat.',
            'Yes, we accept Visa, Mastercard and local QR payment. Crab is priced per kilo — today 890,000đ/kg, and we show the weight before cooking. For group bookings, the owner’s PANC card is linked in this chat.',
            'Yes, we accept Visa, Mastercard and local QR payment. Crab is priced per kilo — today 890,000đ/kg, and we show the weight before cooking. For group bookings, the owner’s PANC card is linked in this chat.',
            'はい、Visa・Mastercard・現地QR決済に対応しています。カニは1kg単位の価格で、本日は1kg 890,000ドンです。調理前に重さをお見せします。団体予約はこのチャットからオーナーのPANC名刺につながります。',
            '可以，我們接受 Visa、Mastercard 與當地 QR 付款。螃蟹以公斤計價，今天每公斤 890,000 越南盾，料理前會先讓您看重量。團體訂位可直接從這個對話連到老闆的 PANC 名片。'
          ]
        }
      ],
      schedule: [
        { d: '12', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['토', 'Sat', 'T7', '土', '週六'], title: ['Trần · 8 người (2 trẻ)', 'Tran · party of 8 (2 children)', 'Trần · 8 người (2 trẻ)', 'チャン · 8名（子ども2）', '陳 · 8 位（2 位小孩）'], meta: ['18:30 · bàn ngoài trời · Zalo', '18:30 · outdoor table · Zalo', '18:30 · bàn ngoài trời · Zalo', '18:30 · テラス席 · Zalo', '18:30 · 戶外座位 · Zalo'], tag: 'wait' },
        { d: '13', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['일', 'Sun', 'CN', '日', '週日'], title: ['Anna · 2 người', 'Anna · party of 2', 'Anna · 2 người', 'アンナ · 2名', 'Anna · 2 位'], meta: ['19:00 · bàn trong · confirmed', '19:00 · indoor table · confirmed', '19:00 · bàn trong · confirmed', '19:00 · 店内席 · 確定', '19:00 · 室內座位 · 已確認'], tag: 'ok' },
        { d: '15', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['화', 'Tue', 'T3', '火', '週二'], title: ['Đoàn tour 24 người', 'Tour group of 24', 'Đoàn tour 24 người', 'ツアー団体 24名', '旅行團 24 位'], meta: ['11:30 · set menu · chờ xác nhận', '11:30 · set menu · awaiting confirmation', '11:30 · set menu · chờ xác nhận', '11:30 · セットメニュー · 確定待ち', '11:30 · 套餐 · 待確認'], tag: 'wait' }
      ],
      intents: {
        poster: {
          user: ['Làm ấn phẩm cuối tuần', 'Make a weekend poster', 'Làm ấn phẩm cuối tuần', '週末の販促物を作って', '做這週末的宣傳品'],
          ai: [
            'Tôi đã soạn ấn phẩm hoàng hôn từ thực đơn và giờ mở cửa. Xem ở bên phải, nhấn [Yêu cầu sửa] nếu muốn đổi lời.',
            'Here is a sunset poster built from the menu and hours. Check it on the right, and press [Request changes] to adjust the copy.',
            'Tôi đã soạn ấn phẩm hoàng hôn từ thực đơn và giờ mở cửa. Xem ở bên phải, nhấn [Yêu cầu sửa] nếu muốn đổi lời.',
            'メニューと営業時間から夕暮れの販促物を作りました。右側で確認し、文言を変えたいときは［修正依頼］を押してください。',
            '我用菜單與營業時間做了黃昏時段的宣傳品。請在右側確認，想改文案請按［要求修改］。'
          ],
          card: ['Ấn phẩm hoàng hôn', 'Sunset poster draft', 'Bản nháp ấn phẩm', '夕暮れの販促物', '黃昏宣傳品'],
          meta: ['Hình ảnh · 1 tệp', 'Image · 1 file', 'Hình ảnh · 1 tệp', '画像 · 1ファイル', '圖片 · 1 個檔案']
        },
        requests: {
          user: ['Kiểm tra 2 yêu cầu đặt bàn', 'Check the 2 booking requests', 'Kiểm tra 2 yêu cầu', '予約の問い合わせ2件を確認', '確認 2 筆訂位詢問'],
          ai: [
            'Đã kiểm tra 2 yêu cầu. Bàn ngoài trời 8 người tối mai còn trống, câu hỏi thanh toán thẻ thì trả lời bằng bảng giá theo kg. Thẻ xác nhận ở bên phải.',
            'Both requests are checked. The outdoor table for 8 is free tomorrow evening, and the card question is answered with the per-kilo price. Confirmation card on the right.',
            'Đã kiểm tra 2 yêu cầu. Bàn ngoài trời 8 người tối mai còn trống, câu hỏi thanh toán thẻ thì trả lời bằng bảng giá theo kg. Thẻ xác nhận ở bên phải.',
            '2件を確認しました。明日の夜のテラス8名は空きがあり、カード決済の質問はkg単位の価格で答えます。確定カードは右側です。',
            '兩筆都確認過了。明晚戶外 8 人座還有空位，刷卡問題用每公斤價格回答。確認卡在右側。'
          ],
          card: ['Thẻ xác nhận đặt bàn', 'Booking confirmation card', 'Thẻ xác nhận đặt bàn', '予約確定カード', '訂位確認卡'],
          meta: ['1/2 chờ xác nhận', '1 of 2 awaiting confirmation', '1/2 chờ xác nhận', '2件のうち1件が確定待ち', '2 件中 1 件待確認']
        },
        parking: {
          user: ['Hướng dẫn gửi xe hôm nay', 'Parking and directions today', 'Hướng dẫn gửi xe hôm nay', '今日の駐車案内', '今天的停車指引'],
          ai: [
            'Bãi công cộng Trần Phú còn chỗ, cách quán 2 phút đi bộ. Lời nhắn cho khách ở bên phải.',
            'The Tran Phu public car park has space, two minutes on foot. Guest message is ready on the right.',
            'Bãi công cộng Trần Phú còn chỗ, cách quán 2 phút đi bộ. Lời nhắn cho khách ở bên phải.',
            'チャンフー公共駐車場に空きがあり、店から徒歩2分です。お客様への案内は右側です。',
            '陳富公共停車場還有位置，從店裡步行 2 分鐘。給客人的說明在右側。'
          ],
          card: ['Lời nhắn gửi xe', 'Parking notice', 'Lời nhắn gửi xe', '駐車の案内文', '停車說明'],
          meta: ['Văn bản · 1 mục', 'Text · 1 item', 'Văn bản · 1 mục', 'テキスト · 1件', '文字 · 1 則']
        },
        vat: {
          user: ['Tóm tắt doanh thu tuần', 'Weekly sales summary', 'Tóm tắt doanh thu tuần', '今週の売上・経費の集計', '本週營收與費用摘要'],
          ai: [
            'Doanh thu tuần, thuế ước tính và tiền điện nước đã xong. Số liệu là ví dụ — cần đối chiếu với sổ sách trước khi kê khai.',
            'Weekly sales, estimated tax and utilities are ready. Figures are examples — reconcile with the books before filing.',
            'Doanh thu tuần, thuế ước tính và tiền điện nước đã xong. Số liệu là ví dụ — cần đối chiếu với sổ sách trước khi kê khai.',
            '今週の売上・税の見込み・電気水道代をまとめました。数値は例です — 申告前に帳簿と照合してください。',
            '本週營收、預估稅額與水電費都整理好了。數字為範例 —— 申報前請與帳簿核對。'
          ],
          card: ['Doanh thu tuần · ước tính', 'Weekly sales · estimate', 'Doanh thu tuần · ước tính', '今週の売上・見込み', '本週營收 · 預估'],
          meta: ['Bảng · số liệu ví dụ', 'Table · sample figures', 'Bảng · số liệu ví dụ', '表 · 例の数値', '表格 · 範例數字']
        }
      },
      parkingDoc: [
        'Bến Cảng Seafood — gửi xe và lối vào\n\n· Bãi công cộng Trần Phú, cách quán 2 phút đi bộ\n· Xe máy đỗ trước quán theo chỉ dẫn của nhân viên\n· Đoàn đông: báo trước để giữ chỗ bãi\n· Lối vào có dốc cho xe lăn\n\nLiên hệ: +84 258 000 0000',
        'Bến Cảng Seafood — parking and access\n\n· Tran Phu public car park, 2 minutes on foot\n· Motorbikes park in front as directed by staff\n· Groups: let us know in advance to hold parking\n· Step-free entrance for wheelchairs\n\nContact: +84 258 000 0000',
        'Bến Cảng Seafood — gửi xe và lối vào\n\n· Bãi công cộng Trần Phú, cách quán 2 phút đi bộ\n· Xe máy đỗ trước quán theo chỉ dẫn của nhân viên\n· Đoàn đông: báo trước để giữ chỗ bãi\n· Lối vào có dốc cho xe lăn\n\nLiên hệ: +84 258 000 0000',
        'Bến Cảng Seafood — 駐車と入り口のご案内\n\n· チャンフー公共駐車場、店から徒歩2分\n· バイクはスタッフの案内に従って店前に駐車\n· 団体: 事前にご連絡いただければ駐車枠を確保します\n· 車いす用のスロープあり\n\nお問い合わせ: +84 258 000 0000',
        'Bến Cảng Seafood — 停車與入口說明\n\n· 陳富公共停車場，距離店裡步行 2 分鐘\n· 機車依工作人員指引停在店前\n· 團體：請事先告知，我們會保留車位\n· 入口有輪椅坡道\n\n洽詢：+84 258 000 0000'
      ],
      vatRows: [
        { k: ['Doanh thu tuần', 'Weekly sales', 'Doanh thu tuần', '今週の売上', '本週營收'], v: ['412,000,000', '412,000,000', '412,000,000', '412,000,000', '412,000,000'] },
        { k: ['VAT 8%', 'VAT 8%', 'VAT 8%', 'VAT 8%', 'VAT 8%'], v: ['30,500,000', '30,500,000', '30,500,000', '30,500,000', '30,500,000'] },
        { k: ['Phí POS', 'POS fees', 'Phí POS', 'POS手数料', 'POS 手續費'], v: ['4,120,000', '4,120,000', '4,120,000', '4,120,000', '4,120,000'] },
        { k: ['Điện · nước', 'Electricity · water', 'Điện · nước', '電気・水道', '水電費'], v: ['6,800,000', '6,800,000', '6,800,000', '6,800,000', '6,800,000'] },
        { k: ['Ước tính còn lại', 'Estimated net', 'Ước tính còn lại', '残りの見込み', '預估剩餘'], v: ['370,580,000', '370,580,000', '370,580,000', '370,580,000', '370,580,000'], total: true }
      ]
    },
    spa: {
      id: 'spa',
      name: ['나트랑 힐링 스파 & 마사지', 'Nha Trang Healing Spa & Massage', 'Nha Trang Healing Spa & Massage', 'ニャチャン・ヒーリングスパ＆マッサージ', '芽莊舒活 SPA & 按摩'],
      initial: ['힐', 'H', 'H', 'ヒ', '舒'],
      sub: ['예약·체크인부터 검증 기록까지', 'From the booking to a verified record', 'Từ đặt chỗ đến bản ghi xác minh', '予約・チェックインから検証記録まで', '從預約、打卡到驗證紀錄'],
      posterImg: 'assets/nhatrang-spa.jpg',
      poster: {
        a: {
          k: ['오늘 저녁,', 'TONIGHT,', 'TỐI NAY,', '今夜、', '今晚，'],
          t: ['90분 힐링 마사지', '90-minute healing massage', 'Massage thư giãn 90 phút', '90分ヒーリングマッサージ', '90 分鐘舒壓按摩'],
          sub: ['풋 스파 · 허브티 포함', 'Foot spa and herbal tea included', 'Kèm foot spa và trà thảo mộc', 'フットスパ・ハーブティー付き', '含足浴與花草茶'],
          foot: ['가격은 매장 확인 · 프로토타입 예시', 'Prices confirmed in store · prototype sample', 'Giá xem tại quán · ví dụ bản mẫu', '価格は店頭確認 · プロトタイプ例', '價格請見店內 · 原型範例']
        },
        b: {
          k: ['예약하고 오시면,', 'BOOK AHEAD,', 'ĐẶT TRƯỚC,', 'ご予約なら、', '事先預約，'],
          t: ['기다리지 않습니다', 'no waiting', 'không phải chờ', '待ちません', '不必等候'],
          sub: ['QR 체크인 · 대기 0분', 'QR check-in · no wait', 'Check-in QR · không chờ', 'QRチェックイン · 待ち時間ゼロ', 'QR 打卡 · 不用等'],
          foot: ['예시 문구입니다 · 프로토타입', 'Sample copy · prototype', 'Nội dung ví dụ · bản mẫu', '例の文言 · プロトタイプ', '範例文案 · 原型']
        }
      },
      info: [
        { k: ['주소', 'Address', 'Địa chỉ', '住所', '地址'], v: ['12 Nguyễn Thiện Thuật, Nha Trang', '12 Nguyen Thien Thuat, Nha Trang', '12 Nguyễn Thiện Thuật, Nha Trang', '12 グエン・ティエン・トゥアット通り, ニャチャン', '芽莊 阮善術路 12 號'] },
        { k: ['영업시간', 'Hours', 'Giờ mở', '営業時間', '營業時間'], v: ['10:00–22:00 매일', '10:00–22:00 daily', '10:00–22:00 hằng ngày', '10:00–22:00 毎日', '10:00–22:00 每日'] },
        { k: ['예약', 'Bookings', 'Đặt chỗ', '予約', '預約'], v: ['90분 코스 · 1시간 전 예약 권장', '90-min course · book one hour ahead', 'Gói 90 phút · nên đặt trước 1 giờ', '90分コース · 1時間前の予約推奨', '90 分鐘課程 · 建議 1 小時前預約'] },
        { k: ['픽업', 'Pickup', 'Đón khách', '送迎', '接送'], v: ['시내 호텔 픽업 (2명 이상)', 'Hotel pickup in town (2+)', 'Đón tại khách sạn nội thành (từ 2 người)', '市内ホテル送迎（2名以上）', '市區飯店接送（2 人以上）'] },
        { k: ['대표 코스', 'Signature', 'Gói chính', '看板コース', '招牌課程'], v: ['힐링 마사지 90분 380,000동 · 풋 스파 60분 250,000동 · 허브 스팀 45분 220,000동', 'Healing massage 90 min 380,000 · foot spa 60 min 250,000 · herbal steam 45 min 220,000', 'Massage thư giãn 90 phút 380.000đ · foot spa 60 phút 250.000đ · xông thảo mộc 45 phút 220.000đ', 'ヒーリングマッサージ90分 380,000ドン · フットスパ60分 250,000ドン · ハーブスチーム45分 220,000ドン', '舒壓按摩 90 分鐘 380,000 · 足浴 60 分鐘 250,000 · 花草蒸氣 45 分鐘 220,000'] },
        { k: ['언어', 'Languages', 'Ngôn ngữ', '対応言語', '服務語言'], v: ['Tiếng Việt · English · 한국어', 'Vietnamese · English · Korean', 'Tiếng Việt · English · 한국어', 'ベトナム語 · 英語 · 韓国語', '越南語 · 英語 · 韓語'] }
      ],
      chips: [
        ['90분 코스', '90-min course', 'Gói 90 phút', '90分コース', '90 分鐘課程'],
        ['시내 픽업', 'Town pickup', 'Đón nội thành', '市内送迎', '市區接送'],
        ['QR 체크인', 'QR check-in', 'Check-in QR', 'QRチェックイン', 'QR 打卡'],
        ['1시간 전 예약', 'Book 1h ahead', 'Đặt trước 1 giờ', '1時間前予約', '1 小時前預約'],
        ['VI·EN·KO·JA·ZH', 'VI·EN·KO·JA·ZH', 'VI·EN·KO·JA·ZH', 'VI·EN·KO·JA·ZH', 'VI·EN·KO·JA·ZH']
      ],
      proof: {
        book: ['AI 비서 예약 확인 · Pickle AI 12/12 15:30', 'AI-assistant booking · Pickle AI 12 Dec 15:30', 'Đặt chỗ qua trợ lý AI · Pickle AI 12/12 15:30', 'AI秘書の予約確認 · Pickle AI 12/12 15:30', 'AI 助理預約確認 · Pickle AI 12/12 15:30'],
        qr: ['현장 QR 체크인 · 15:41', 'Door QR check-in · 15:41', 'Check-in QR tại quán · 15:41', '店内QRチェックイン · 15:41', '現場 QR 打卡 · 15:41']
      },
      verified: {
        trace: '8F3C-2A91',
        amount: ['380,000동', 'VND 380,000', '380.000đ', '380,000ドン', '380,000 越南盾'],
        quote: [
          '“발 마사지 압이 조금 약했고, 대기 15분이 길었어요.”',
          '“The foot massage was a little soft, and the 15-minute wait felt long.”',
          '“Massage chân hơi nhẹ và phải chờ 15 phút, hơi lâu.”',
          '「フットマッサージが少し弱めで、15分の待ちが長く感じました。」',
          '「腳部按摩力道偏輕，等 15 分鐘有點久。」'
        ],
        action: [
          '“예약 간격을 10분으로 조정하고, 첫 5분에 압 조절을 확인합니다.”',
          '“Bookings are now spaced 10 minutes apart, and pressure is checked in the first five.”',
          '“Giãn lịch đặt cách 10 phút, xác nhận lực ấn trong 5 phút đầu.”',
          '「予約間隔を10分に調整し、最初の5分で圧を確認します。」',
          '「預約間隔改為 10 分鐘，前 5 分鐘先確認力道。」'
        ],
        def: { inflow: 'ai', service: 'weak', snack: 'good' }
      },
      panc: {
        name: ['응우옌 란', 'Nguyen Lan', 'Nguyễn Lan', 'グエン・ラン', '阮蘭'],
        role: ['나트랑 힐링 스파 대표', 'Owner, Nha Trang Healing Spa', 'Chủ Nha Trang Healing Spa', 'ニャチャン・ヒーリングスパ 代表', '芽莊舒活 SPA 老闆'],
        note: ['단체 예약·제휴 문의는 제 명함으로 바로 연결됩니다.', 'Group bookings and partnerships reach my card directly.', 'Đặt nhóm và hợp tác sẽ tới thẳng danh thiếp của tôi.', '団体予約・提携の問い合わせは私の名刺に直接つながります。', '團體預約與合作洽詢會直接連到我的名片。']
      },
      requests: [
        {
          src: ['피클 AI 비서', 'Pickle AI assistant', 'Trợ lý AI Pickle', 'Pickle AI秘書', 'Pickle AI 助理'],
          when: ['23분 전', '23 min ago', '23 phút trước', '23分前', '23 分鐘前'],
          text: [
            '제 AI 비서가 12/12 15:30에 90분 힐링 마사지 2명을 예약했어요. 도착하면 입구 QR로 체크인하면 되나요? 다과는 허브티로 부탁드려요.',
            'My AI assistant booked a 90-minute healing massage for two at 15:30 on 12 Dec. Do we just check in with the QR at the entrance? Herbal tea rather than a sweet snack, please.',
            'Trợ lý AI của tôi đã đặt massage thư giãn 90 phút cho 2 người lúc 15:30 ngày 12/12. Đến nơi chỉ cần check-in QR ở cửa phải không? Cho chúng tôi trà thảo mộc thay bánh ngọt nhé.',
            '私のAI秘書が12/12 15:30に90分ヒーリングマッサージを2名で予約しました。到着したら入口のQRでチェックインすればよいですか？お茶はハーブティーでお願いします。',
            '我的 AI 助理預約了 12/12 15:30 的 90 分鐘舒壓按摩 2 位。到場用門口 QR 打卡就可以了嗎？茶點請換成花草茶。'
          ],
          draft: [
            '안녕하세요, 나트랑 힐링 스파입니다. 15:30 90분 힐링 마사지 2명 예약을 확인했습니다. 도착하시면 입구 QR로 체크인해 주세요 — 예약과 자동으로 연결됩니다. 허브티로 준비하겠습니다. 이용 후 유입 경로와 품질을 남겨 주시면 조작할 수 없는 검증 기록이 만들어집니다.',
            'Hello, this is Nha Trang Healing Spa. The 15:30 healing massage for two is confirmed. Please check in with the QR at the entrance — it links to your booking automatically. Herbal tea it is. After your visit, leaving the source and quality creates a verification record that cannot be faked.',
            'Chào anh/chị, Nha Trang Healing Spa đây. Đã xác nhận massage thư giãn 90 phút cho 2 người lúc 15:30. Đến nơi, anh/chị check-in bằng QR ở cửa — hệ thống tự nối với đặt chỗ. Chúng tôi chuẩn bị trà thảo mộc. Sau khi dùng, để lại nguồn khách và chất lượng sẽ tạo bản ghi xác minh không thể làm giả.',
            'こんにちは、ニャチャン・ヒーリングスパです。15:30からの90分ヒーリングマッサージ2名様のご予約を確認しました。お着きになったら入口のQRでチェックインしてください — ご予約と自動で結びつきます。ハーブティーをご用意します。ご利用後に流入経路と品質をお残しいただくと、偽造できない検証記録になります。',
            '您好，這裡是芽莊舒活 SPA。已確認 12/12 15:30 的 90 分鐘舒壓按摩 2 位。到場請用門口 QR 打卡，會自動連結您的預約。我們會準備花草茶。用畢後留下來源與品質，就會產生無法造假的驗證紀錄。'
          ]
        },
        {
          src: ['Zalo', 'Zalo', 'Zalo', 'Zalo', 'Zalo'],
          when: ['41분 전', '41 min ago', '41 phút trước', '41分前', '41 分鐘前'],
          text: [
            '오늘 오후 2명인데 커플룸 있나요? 호텔 픽업도 되나요?',
            'Do you have a couple room for two this afternoon? Can you pick us up at the hotel?',
            'Chiều nay 2 người có phòng đôi không? Đón ở khách sạn được không?',
            '今日の午後2名ですが、カップルルームはありますか？ホテルまでの送迎も可能ですか？',
            '今天下午 2 位，有雙人房嗎？飯店接送也可以嗎？'
          ],
          draft: [
            '안녕하세요, 나트랑 힐링 스파입니다. 오늘 16:30 커플룸 2인 예약 가능하고, 3km 안 호텔은 픽업해 드립니다. 이용 후 유입 경로와 품질을 남겨 주시면 검증 기록이 만들어집니다.',
            'Hello, Nha Trang Healing Spa here. A couple room for two is free today at 16:30, and we pick up from hotels within 3 km. After your visit, leaving the source and quality creates your verification record.',
            'Chào anh/chị, Nha Trang Healing Spa đây. 16:30 hôm nay còn phòng đôi cho 2 người, khách sạn trong bán kính 3 km được đón miễn phí. Sau khi dùng, anh/chị để lại nguồn khách và chất lượng để tạo bản ghi xác minh nhé.',
            'こんにちは、ニャチャン・ヒーリングスパです。本日16:30にカップルルーム2名様のご予約が可能で、3km以内のホテルへお迎えにあがります。ご利用後に流入経路と品質をお残しいただくと検証記録が作られます。',
            '您好，這裡是芽莊舒活 SPA。今天 16:30 雙人房 2 位可以預約，3 公里內飯店可接送。用畢後留下來源與品質，就會產生驗證紀錄。'
          ]
        }
      ],
      schedule: [
        { d: '12', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['토', 'Sat', 'T7', '土', '週六'], title: ['피클 AI · 2명 · 90분', 'Pickle AI · 2 guests · 90 min', 'Pickle AI · 2 người · 90 phút', 'Pickle AI · 2名 · 90分', 'Pickle AI · 2 位 · 90 分鐘'], meta: ['15:30 · 힐링 마사지 · AI 예약', '15:30 · healing massage · AI booking', '15:30 · massage thư giãn · đặt qua AI', '15:30 · ヒーリングマッサージ · AI予約', '15:30 · 舒壓按摩 · AI 預約'], tag: 'wait' },
        { d: '13', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['일', 'Sun', 'CN', '日', '週日'], title: ['Anna · 1 người · 60 phút', 'Anna · 1 guest · 60 min', 'Anna · 1 người · 60 phút', 'アンナ · 1名 · 60分', 'Anna · 1 位 · 60 分鐘'], meta: ['10:00 · 풋 스파 · 확정', '10:00 · foot spa · confirmed', '10:00 · foot spa · đã xác nhận', '10:00 · フットスパ · 確定', '10:00 · 足浴 · 已確認'], tag: 'ok' },
        { d: '13', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['일', 'Sun', 'CN', '日', '週日'], title: ['Chị Hoa · 커플룸', 'Chi Hoa · couple room', 'Chị Hoa · phòng đôi', 'ホアさん · カップルルーム', '花姐 · 雙人房'], meta: ['19:00 · 픽업 요청 · Zalo', '19:00 · pickup requested · Zalo', '19:00 · yêu cầu đón · Zalo', '19:00 · 送迎希望 · Zalo', '19:00 · 需接送 · Zalo'], tag: 'wait' }
      ],
      intents: {
        visit: {
          user: ['이용 끝났어요. 검증 기록 만들어줘', 'Visit finished — make the verification record', 'Đã dùng xong — tạo bản ghi xác minh', '利用が終わりました。検証記録を作って', '用完了 —— 建立驗證紀錄'],
          ai: [
            '예약·QR 체크인·결제 기록이 모두 확인됐어요. 왼쪽 [검증 기록]에서 유입 경로와 서비스·다과 품질을 골라 주세요. 그러면 TRACE 해시로 봉인된 기록이 만들어지고, 손님 피드백과 사장님 조치 이력까지 함께 남습니다.',
            'The booking, the QR check-in and the payment all check out. Choose the source and the service and drinks quality in [Verification] on the left, and it is sealed with a TRACE hash — together with the guest feedback and what the owner fixed.',
            'Đã xác nhận đặt chỗ, check-in QR và thanh toán. Chọn nguồn khách cùng chất lượng dịch vụ và đồ uống ở [Bản ghi xác minh] bên trái — bản ghi sẽ được niêm phong bằng hash TRACE, kèm phản hồi của khách và việc chủ quán đã sửa.',
            '予約・QRチェックイン・決済の記録がすべて確認できました。左の［検証記録］で流入経路とサービス・お茶の品質を選んでください。TRACEハッシュで封緘された記録ができ、お客様の声とオーナーの改善履歴も一緒に残ります。',
            '預約、QR 打卡與付款紀錄都確認過了。請在左側［驗證紀錄］選擇來源與服務、茶點品質，就會產生以 TRACE 雜湊封存的紀錄，並一併留下客人回饋與老闆的改善歷程。'
          ],
          card: ['검증 기록 · Verified by KAMF', 'Verification · Verified by KAMF', 'Bản ghi xác minh · Verified by KAMF', '検証記録 · Verified by KAMF', '驗證紀錄 · Verified by KAMF'],
          meta: ['배지 3종 · TRACE 봉인', '3 badges · TRACE sealed', '3 huy hiệu · niêm phong TRACE', '3種バッジ · TRACE封緘', '3 種徽章 · TRACE 封存']
        },
        poster: {
          user: ['이번 주 홍보물 만들어줘', 'Make a poster for this week', 'Làm ấn phẩm cho tuần này', '今週の販促物を作って', '做這週的宣傳品'],
          ai: [
            '아로마 90분 코스와 허브티로 저녁 홍보물 초안을 만들었어요. 오른쪽에서 확인하시고, 문구가 마음에 안 들면 [수정 요청]을 눌러 주세요.',
            'I drafted an evening poster around the 90-minute aroma course and herbal tea. Check it on the right, and press [Request changes] if the copy does not feel right.',
            'Tôi đã soạn ấn phẩm buổi tối cho gói aroma 90 phút và trà thảo mộc. Xem ở bên phải, nhấn [Yêu cầu sửa] nếu muốn đổi lời.',
            'アロマ90分コースとハーブティーで夜の販促物の下書きを作りました。右側で確認し、文言が合わなければ［修正依頼］を押してください。',
            '我用 90 分鐘香氛課程與花草茶做了晚間宣傳品草稿。請在右側確認，想改文案請按［要求修改］。'
          ],
          card: ['저녁 홍보물 초안', 'Evening poster draft', 'Bản nháp ấn phẩm buổi tối', '夜の販促物の下書き', '晚間宣傳品草稿'],
          meta: ['이미지 · 1장', 'Image · 1 file', 'Hình ảnh · 1 tệp', '画像 · 1枚', '圖片 · 1 張']
        },
        requests: {
          user: ['예약 문의 2건 확인', 'Check the 2 booking requests', 'Kiểm tra 2 yêu cầu đặt chỗ', '予約の問い合わせ2件を確認', '確認 2 筆預約詢問'],
          ai: [
            '예약 문의 2건을 확인했어요. AI 비서 예약 건은 QR 체크인으로 바로 연결되고, 커플룸 건은 픽업 가능 여부까지 안내하면 됩니다. 확정 카드를 오른쪽에 띄웠습니다.',
            'Both requests are checked. The AI-assistant booking links straight to the QR check-in, and the couple room just needs the pickup answer. The confirmation card is on the right.',
            'Đã kiểm tra 2 yêu cầu. Đơn do trợ lý AI đặt nối thẳng với check-in QR, còn phòng đôi chỉ cần trả lời về việc đón khách. Thẻ xác nhận ở bên phải.',
            '予約の問い合わせ2件を確認しました。AI秘書の予約はQRチェックインに直結し、カップルルームは送迎の可否を案内すれば大丈夫です。確定カードを右側に出しました。',
            '兩筆預約詢問都確認過了。AI 助理預約會直接連到 QR 打卡，雙人房那筆只要回覆能否接送。確認卡已放在右側。'
          ],
          card: ['예약 확인 카드', 'Booking check card', 'Thẻ kiểm tra đặt chỗ', '予約確認カード', '預約確認卡'],
          meta: ['2건 중 1건 확정 대기', '1 of 2 awaiting confirmation', '1/2 chờ xác nhận', '2件のうち1件が確定待ち', '2 件中 1 件待確認']
        },
        vat: {
          user: ['이번 주 매출·요금 정리', 'This week’s sales and bills', 'Doanh thu và hoá đơn tuần này', '今週の売上・料金の整理', '本週營收與費用整理'],
          ai: [
            '이번 주 매출, VAT 8%, POS 수수료, 전기·수도요금을 한 장으로 정리했어요. 숫자는 예시이니 신고 전 장부와 대조해 주세요. 오른쪽에서 확인하고 내려받으세요.',
            'Weekly sales, 8% VAT, POS fees and utilities are on one sheet. The numbers are examples — reconcile with the books before filing. Check and download it on the right.',
            'Doanh thu tuần, VAT 8%, phí POS và điện nước đã gom vào một bảng. Số liệu là ví dụ — đối chiếu sổ sách trước khi kê khai. Xem và tải ở bên phải.',
            '今週の売上・VAT 8%・POS手数料・電気水道代を1枚にまとめました。数値は例ですので、申告前に帳簿と照合してください。右側で確認してダウンロードできます。',
            '本週營收、VAT 8%、POS 手續費與水電費整理成一張表。數字為範例，申報前請與帳簿核對。請在右側查看並下載。'
          ],
          card: ['이번 주 매출·요금 (예상)', 'Weekly sales and bills (est.)', 'Doanh thu · hoá đơn tuần (ước tính)', '今週の売上・料金（見込み）', '本週營收·費用（預估）'],
          meta: ['표 · 예시 수치', 'Table · sample figures', 'Bảng · số liệu ví dụ', '表 · 例の数値', '表格 · 範例數字']
        }
      },
      vatRows: [
        { k: ['매출', 'Sales', 'Doanh thu', '売上', '營收'], v: ['268,000,000', '268,000,000', '268,000,000', '268,000,000', '268,000,000'] },
        { k: ['VAT 8%', 'VAT 8%', 'VAT 8%', 'VAT 8%', 'VAT 8%'], v: ['21,440,000', '21,440,000', '21,440,000', '21,440,000', '21,440,000'] },
        { k: ['Phí POS', 'POS fees', 'Phí POS', 'POS手数料', 'POS 手續費'], v: ['2,680,000', '2,680,000', '2,680,000', '2,680,000', '2,680,000'] },
        { k: ['Điện · nước', 'Electricity · water', 'Điện · nước', '電気・水道', '水電費'], v: ['5,400,000', '5,400,000', '5,400,000', '5,400,000', '5,400,000'] },
        { k: ['Ước tính còn lại', 'Estimated net', 'Ước tính còn lại', '残りの見込み', '預估剩餘'], v: ['238,480,000', '238,480,000', '238,480,000', '238,480,000', '238,480,000'], total: true }
      ]
    }
  };

  let storeId = 'seoul';
  let activePanel = 'chat';
  let chatState = [];
  let previewState = { type: 'empty' };
  let answered = {};   // request index -> true
  let confirmed = {};  // schedule index -> true
  let pendingTimeouts = [];
  /* Verified by KAMF — guest flow state */
  let visitPick = { inflow: null, service: null, snack: null };
  let visitRecord = null;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const store = () => STORES[storeId];
  const PANC_URL = 'https://panc.krsys.net/card/cmvv6c7eb009jnbb2hehlkf2u';

  /* ---------------- i18n for the DOM ---------------- */
  const baseline = { text: {}, html: {}, attr: {} };

  function captureBaseline() {
    $$('[data-i18n]').forEach(el => { baseline.text[keyOf(el)] = el.textContent; });
    $$('[data-i18n-html]').forEach(el => { baseline.html[keyOf(el, 'data-i18n-html')] = el.innerHTML; });
    $$('[data-i18n-placeholder]').forEach(el => { baseline.attr['ph:' + keyOf(el, 'data-i18n-placeholder')] = el.getAttribute('placeholder') || ''; });
    $$('[data-i18n-aria]').forEach(el => { baseline.attr['ar:' + keyOf(el, 'data-i18n-aria')] = el.getAttribute('aria-label') || ''; });
  }
  function keyOf(el, attr) {
    const a = attr || 'data-i18n';
    return el.getAttribute(a) || '';
  }

  function applyLang(l) {
    lang = l;
    T = (v) => (Array.isArray(v) ? (v[LI[l]] != null ? v[LI[l]] : v[1]) : v);
    const dict = l === 'ko' ? null : window.KAMF_I18N[l];
    document.documentElement.lang = l === 'zh' ? 'zh-Hant' : l;

    $$('[data-i18n]').forEach(el => {
      const k = keyOf(el);
      const val = dict ? dict[k] : baseline.text[k];
      if (val != null) el.textContent = val;
    });
    $$('[data-i18n-html]').forEach(el => {
      const k = keyOf(el, 'data-i18n-html');
      const val = dict ? dict[k] : baseline.html[k];
      if (val != null) el.innerHTML = val;
    });
    $$('[data-i18n-placeholder]').forEach(el => {
      const k = keyOf(el, 'data-i18n-placeholder');
      const val = dict ? dict[k] : baseline.attr['ph:' + k];
      if (val != null) el.setAttribute('placeholder', val);
    });
    $$('[data-i18n-aria]').forEach(el => {
      const k = keyOf(el, 'data-i18n-aria');
      const val = dict ? dict[k] : baseline.attr['ar:' + k];
      if (val != null) el.setAttribute('aria-label', val);
    });

    const meta = window.KAMF_I18N.META[l];
    if (meta) {
      document.title = meta.title;
      const d = $('meta[name="description"]'); if (d) d.setAttribute('content', meta.desc);
    }

    $$('.lang-btn').forEach(b => {
      const on = b.dataset.lang === l;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    try { localStorage.setItem('kamf.lang', l); } catch (e) {}
    /* 공유·딥링크용으로 주소의 lang을 현재 언어로 맞춘다 */
    try {
      const u = new URL(location.href);
      if (l === 'ko') u.searchParams.delete('lang'); else u.searchParams.set('lang', l);
      history.replaceState(null, '', u.pathname + (u.search || '') + u.hash);
    } catch (e) {}

    renderDirCount();
    renderFlags();
    renderStoreChrome();
    renderChat();
    renderChips();
    renderPanel(activePanel);
    renderPreview();
    syncConsentedStates();
  }

  /* keep the state text of already-consented directory cards after a language switch */
  function syncConsentedStates() {
    $$('.store').forEach(card => {
      if (card.dataset.consented !== '1') return;
      const state = card.querySelector('[data-state]');
      const label = state && state.querySelector('span:last-child');
      if (state) state.classList.add('on');
      if (label) label.textContent = L5('AI 켜짐', 'AI on', 'AI đang bật', 'AIオン', 'AI 已開啟');
      const btn = card.querySelector('[data-consent]');
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5 11-11"/></svg><span>${L5('AI 매니저 켜짐', 'AI manager is on', 'AI quản lý đang bật', 'AIマネージャー稼働中', 'AI 管理者已開啟')}</span>`;
      }
    });
  }

  /* ---------------- toast ---------------- */
  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), 3200);
  }

  /* ---------------- demo: store chrome ---------------- */
  const REGION = {
    seoul: ['서울', 'Seoul', 'Seoul', 'ソウル', '首爾'],
    busan: ['부산', 'Busan', 'Busan', '釜山', '釜山'],
    seongnam: ['성남', 'Seongnam', 'Seongnam', '城南', '城南'],
    jeju: ['제주', 'Jeju', 'Jeju', '済州', '濟州'],
    nhatrang: ['나트랑', 'Nha Trang', 'Nha Trang', 'ニャチャン', '芽莊'],
    tokyo: ['도쿄', 'Tokyo', 'Tokyo', '東京', '東京'],
    osaka: ['오사카', 'Osaka', 'Osaka', '大阪', '大阪'],
    taipei: ['타이베이', 'Taipei', 'Taipei', '台北', '台北']
  };

  function renderFlags() {
    $$('.store-flag').forEach(el => {
      const card = el.closest('.store');
      const code = (card && card.dataset.country ? card.dataset.country : 'kr').toUpperCase();
      const reg = REGION[el.dataset.region];
      if (reg) el.textContent = code + ' · ' + T(reg);
    });
  }

  function renderStoreChrome() {
    const s = store();
    $$('[data-shop-name]').forEach(el => { el.textContent = T(s.name); });
    $$('[data-shop-title]').forEach(el => {
      const nm = T(s.name);
      el.textContent = lang === 'vi' ? `AI quản lý ${nm}` : `${nm} ${L5('AI 매니저', 'AI Manager', 'AI Manager', 'AIマネージャー', 'AI 管理者')}`;
    });
    $$('[data-shop-sub]').forEach(el => { el.textContent = T(s.sub); });
    /* 베트남 매장은 베트남어로 응대한다는 것을 알린다 */
    const head = document.querySelector('.chat-head');
    if (head) {
      let badge = head.querySelector('.chat-lang');
      if (!badge) { badge = document.createElement('p'); badge.className = 'chat-lang'; head.appendChild(badge); }
      if ((storeId === 'nhatrang' || storeId === 'spa') && lang !== 'vi') {
        badge.hidden = false;
        badge.textContent = L5('베트남어로 응대 · VI', 'Answers in Vietnamese · VI', 'Trả lời bằng tiếng Việt · VI', 'ベトナム語で応対 · VI', '以越南語應對 · VI');
      } else {
        badge.hidden = true;
      }
    }
    $$('[data-shop-initial]').forEach(el => { el.textContent = T(s.initial); });
    $('#app').dataset.store = storeId;
  }

  /* ---------------- demo: chat ---------------- */
  function resetDemo() {
    pendingTimeouts.forEach(clearTimeout);
    pendingTimeouts = [];
    chatState = initialChat();
    previewState = { type: 'poster', variant: 0 };
    renderChat();
    renderPreview();
  }

  /* short second AI line, mirrors the design (“예약 문의 2건도 확인이 필요해요.”) */
  const SECOND_LINE = {
    seoul: [
      '예약 문의 2건도 확인이 필요해요.',
      'Two booking requests also need a look.',
      'Hai yêu cầu đặt bàn cũng cần kiểm tra.',
      '予約の問い合わせ2件も確認が必要です。',
      '還有 2 筆訂位詢問需要確認。'
    ],
    nhatrang: [
      'Còn 2 yêu cầu đặt bàn cần kiểm tra.',
      'Two booking requests still need checking.',
      'Còn 2 yêu cầu đặt bàn cần kiểm tra.',
      'まだ確認が必要な予約が2件あります。',
      '還有 2 筆訂位需要確認。'
    ],
    spa: [
      '오늘 검증 기록 1건이 새로 올라왔어요.',
      'One new verification record came in today.',
      'Hôm nay có 1 bản ghi xác minh mới.',
      '本日、検証記録が1件新しく入りました。',
      '今天有 1 筆新的驗證紀錄。'
    ]
  };

  function initialChat() {
    const s = store();
    return [
      { role: 'me', arr: s.intents.poster.user },
      { role: 'ai', arr: s.intents.poster.ai, card: { arr: s.intents.poster.card, metaArr: s.intents.poster.meta, img: s.posterImg, preview: 'poster' } },
      { role: 'ai', arr: SECOND_LINE[storeId] }
    ];
  }

  function renderChat() {
    const log = $('#chatLog');
    if (!log) return;
    log.innerHTML = '';
    chatState.forEach((m, i) => log.appendChild(messageEl(m, i)));
    log.scrollTop = log.scrollHeight;
  }

  function messageEl(m, i) {
    const wrap = document.createElement('div');
    wrap.className = 'msg ' + (m.role === 'me' ? 'msg-me' : 'msg-ai');
    const av = document.createElement('span');
    av.className = 'mav ' + (m.role === 'me' ? 'me' : 'ai');
    if (m.role === 'me') {
      av.textContent = T(store().initial);
    } else {
      av.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6l2.3 6.2 6.2 2.3-6.2 2.3L12 19.6l-2.3-6.2L3.5 11.1l6.2-2.3z"/></svg>';
    }
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    const text = m.textArr ? T(m.textArr) : (m.arr ? T(m.arr) : (m.raw || ''));
    bubble.textContent = text;

    if (m.card) {
      const c = document.createElement('div');
      c.className = 'file-card';
      c.innerHTML = `<img src="${m.card.img}" alt="" width="46" height="46">
        <div><div class="fc-t">${m.card.title || T(m.card.arr)}</div><div class="fc-m">${m.card.meta || T(m.card.metaArr)}</div></div>
        <button type="button" class="fc-b"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2.5 12s3.6-6 9.5-6 9.5 6 9.5 6-3.6 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/></svg><span>${previewWord()}</span></button>`;
      c.querySelector('button').addEventListener('click', () => {
        previewState = { type: m.card.preview, variant: 0 };
        renderPreview();
        openPreviewMobile();
      });
      bubble.appendChild(c);
    }

    if (m.role === 'me') { wrap.appendChild(bubble); wrap.appendChild(av); }
    else { wrap.appendChild(av); wrap.appendChild(bubble); }
    return wrap;
  }

  function previewWord() {
    return { ko: '미리보기', en: 'Preview', vi: 'Xem trước', ja: 'プレビュー', zh: '預覽' }[lang] || 'Preview';
  }

  function pushMe(value) {
    if (Array.isArray(value)) chatState.push({ role: 'me', arr: value });
    else chatState.push({ role: 'me', raw: value });
    renderChat();
  }

  function pushTypingAndReply(intentKey) {
    const log = $('#chatLog');
    const typing = document.createElement('div');
    typing.className = 'msg msg-ai';
    typing.innerHTML = '<span class="mav ai"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6l2.3 6.2 6.2 2.3-6.2 2.3L12 19.6l-2.3-6.2L3.5 11.1l6.2-2.3z"/></svg></span><div class="bubble"><span class="typing"><i></i><i></i><i></i></span></div>';
    log.appendChild(typing);
    log.scrollTop = log.scrollHeight;

    const t = setTimeout(() => {
      typing.remove();
      const it = store().intents[intentKey];
      if (!it) {
        chatState.push({ role: 'ai', textArr: S.chatFallback });
      } else {
        chatState.push({
          role: 'ai', arr: it.ai,
          card: { arr: it.card, metaArr: it.meta, img: previewImgFor(intentKey), preview: previewTypeFor(intentKey) }
        });
        previewState = { type: previewTypeFor(intentKey), variant: 0 };
      }
      renderChat();
      renderPreview();
      openPreviewMobile();
    }, 560);
    pendingTimeouts.push(t);
  }

  function previewTypeFor(k) {
    return { poster: 'poster', requests: 'reservation', parking: 'parking', vat: 'vat', visit: 'verified' }[k] || 'empty';
  }
  function previewImgFor(k) {
    const s = store();
    return k === 'parking' || k === 'vat' || k === 'visit' ? '' : s.posterImg;
  }

  function sendIntent(k) {
    const it = store().intents[k];
    if (!it) return;
    pushMe(it.user);
    pushTypingAndReply(k);
  }

  function matchIntent(text) {
    const t = text.toLowerCase();
    const rules = [
      ['visit', ['검증', '체크인', '이용 끝', '이용했', '후기', 'verify', 'verification', 'check-in', 'check in', 'review', 'xác minh', 'đánh giá', '検証', 'チェックイン', '口コミ', '驗證', '打卡', '評論']],
      ['poster', ['홍보', '포스터', '전단', 'poster', 'promo', 'flyer', 'ấn phẩm', 'quảng cáo', 'ポスター', '販促', 'チラシ', '宣傳', '文宣', '海報']],
      ['requests', ['예약 문의', '요청', '문의', 'booking request', 'requests', 'đặt bàn', 'yêu cầu', '予約', '問い合わせ', '依頼', '訂位', '詢問', '需求']],
      ['parking', ['주차', '차량', 'parking', 'car park', 'đỗ xe', 'gửi xe', '駐車', '車いす', '停車', '車位', '輪椅']],
      ['vat', ['부가세', '매출', '세금', '정산', 'vat', 'tax', 'sales', 'doanh thu', 'thuế', '消費税', '付加価値税', '税', '売上', '營業稅', '稅', '營收', '結算', '水電']]
    ];
    for (const [k, words] of rules) if (words.some(w => t.includes(w))) return k;
    return null;
  }

  /* ---------------- demo: panels ---------------- */
  function renderPanel(name) {
    activePanel = name;
    $$('.side-item[data-panel]').forEach(b => b.classList.toggle('is-on', b.dataset.panel === name));
    $$('.pane').forEach(p => p.classList.toggle('is-on', p.dataset.pane === name));

    if (name === 'requests') renderRequests();
    if (name === 'calendar') renderCalendar();
    if (name === 'visit') renderVisit();
    if (name === 'info') renderInfo();
    if (name === 'results') renderResults();
  }

  function renderRequests() {
    const s = store();
    const pane = $('.pane[data-pane="requests"]');
    const open = s.requests.filter((_, i) => !answered[i]).length;
    pane.innerHTML = `
      <div class="pane-h"><div class="ph-l"><h3>${L5('고객 요청', 'Guest requests', 'Yêu cầu khách', 'お客様の依頼', '顧客需求')}</h3><span class="pane-sc out">${L5('외부 AI', 'External AI', 'AI bên ngoài', '外部AI', '外部 AI')}</span></div><span>${open} / ${s.requests.length}</span></div>
      <p class="pane-sub">${L5('외부 AI와 채팅으로 들어온 요청입니다. 초안을 만들고, 사장님 확인 후 보냅니다.', 'Requests that arrived through outside AIs and chat. Draft, then send after the owner checks.', 'Yêu cầu đến từ AI bên ngoài và chat. Soạn nháp, chủ quán kiểm tra rồi gửi.', '外部AIやチャットから届いた依頼です。下書きを作り、オーナーの確認後に送ります。', '來自外部 AI 與聊天訊息的請求。先寫草稿，老闆確認後再送出。')}</p>
      ${s.requests.map((r, i) => `
        <article class="req" data-i="${i}">
          <div class="req-top"><span class="src">${T(r.src)}</span><span class="when">${T(r.when)}</span></div>
          <p>${T(r.text)}</p>
          <div class="req-acts">
            <button type="button" class="p" data-draft="${i}">${answered[i] ? L5('초안 복사', 'Copy draft', 'Sao chép nháp', '下書きをコピー', '複製草稿') : L5('답변 초안', 'Draft reply', 'Soạn trả lời', '返信の下書き', '回覆草稿')}</button>
            <a class="panc-mini" href="${PANC_URL}" target="_blank" rel="noopener">PANC ↗</a>
          </div>
          <div class="req-draft${answered[i] ? ' on' : ''}" data-draftbox="${i}"><b>${L5('답변 초안', 'Draft reply', 'Bản nháp', '返信の下書き', '回覆草稿')}</b>${T(r.draft)}</div>
        </article>`).join('')}`;

    pane.querySelectorAll('[data-draft]').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = +btn.dataset.draft;
        answered[i] = true;
        const box = pane.querySelector(`[data-draftbox="${i}"]`);
        box.classList.add('on');
        btn.textContent = L5('초안 복사', 'Copy draft', 'Sao chép nháp', '下書きをコピー', '複製草稿');
        copyText(T(store().requests[i].draft));
        updateReqBadge();
        renderRequests();
        toast(T(S.toastCopied) + ' · ' + T(store().requests[i].src));
      });
    });
  }

  function updateReqBadge() {
    const open = store().requests.filter((_, i) => !answered[i]).length;
    const b = $('#reqBadge');
    if (b) { b.textContent = open; b.style.display = open ? '' : 'none'; }
  }

  function renderCalendar() {
    const s = store();
    const pane = $('.pane[data-pane="calendar"]');
    pane.innerHTML = `
      <div class="pane-h"><div class="ph-l"><h3>${L5('예약·일정', 'Bookings', 'Đặt bàn', '予約・日程', '訂位 · 行程')}</h3><span class="pane-sc out">${L5('외부 AI', 'External AI', 'AI bên ngoài', '外部AI', '外部 AI')}</span></div><span>${L5('12월', 'December', 'Tháng 12', '12月', '12 月')}</span></div>
      <p class="pane-sub">${L5('정원 장부와 함께 관리합니다. 확인이 필요한 건은 눌러서 확정하세요.', 'Kept alongside the seat ledger. Press a pending row to confirm.', 'Quản lý cùng sổ chỗ ngồi. Nhấn dòng chờ để xác nhận.', '席の台帳と一緒に管理します。確認が必要な行を押して確定してください。', '與座位帳一併管理。需要確認的項目請按一下確認。')}</p>
      ${s.schedule.map((r, i) => `
        <div class="cal-row" data-i="${i}">
          <div class="cal-date"><b>${r.d}</b><span>${T(r.wd)}</span></div>
          <div class="cal-main"><b>${T(r.title)}</b><span>${T(r.meta)}</span></div>
          <span class="cal-tag ${confirmed[i] ? '' : r.tag}">${confirmed[i] || r.tag === 'ok' ? L5('확정', 'Confirmed', 'Đã xác nhận', '確定', '已確認') : r.tag === 'closed' ? L5('휴무', 'Closed', 'Nghỉ', '休み', '公休') : L5('확인 대기', 'Pending', 'Chờ', '確認待ち', '待確認')}</span>
        </div>`).join('')}`;

    pane.querySelectorAll('.cal-row').forEach(row => {
      row.addEventListener('click', () => {
        const i = +row.dataset.i;
        if (store().schedule[i].tag === 'closed') return;
        confirmed[i] = true;
        renderCalendar();
        toast(L5('예약을 확정했습니다. 확정 안내 카드를 결과에 담았습니다.', 'Booking confirmed. The confirmation card is in Results.', 'Đã xác nhận. Thẻ xác nhận đã vào Kết quả.', '予約を確定しました。確定案内のカードを結果に入れました。', '已確認訂位，確認通知卡已放入結果。'));
        previewState = { type: 'reservation', variant: 0 };
        renderPreview();
      });
    });
  }

  function renderInfo() {
    const s = store();
    const pane = $('.pane[data-pane="info"]');
    pane.innerHTML = `
      <div class="pane-h"><div class="ph-l"><h3>${L5('사업장 정보', 'Store profile', 'Hồ sơ quán', '店舗情報', '店家資料')}</h3><span class="pane-sc out">${L5('외부 AI · PANC', 'External AI · PANC', 'AI bên ngoài · PANC', '外部AI · PANC', '外部 AI · PANC')}</span></div><span>${L5('AI가 읽는 항목', 'AI-readable', 'AI được đọc', 'AIが読む項目', 'AI 可讀取')}</span></div>
      <p class="pane-sub">${L5('사장님이 확인한 정보만 외부 AI가 읽습니다.', 'Outside AIs read only what the owner has confirmed.', 'AI bên ngoài chỉ đọc thông tin chủ quán đã xác nhận.', 'オーナーが確認した情報だけを外部AIが読みます。', '外部 AI 只讀取老闆確認過的資訊。')}</p>
      <dl>${s.info.map(r => `<div class="info-row"><dt>${T(r.k)}</dt><dd>${T(r.v)}</dd></div>`).join('')}</dl>
      <div class="info-chips">${s.chips.map(c => `<span>${T(c)}</span>`).join('')}</div>
      <div class="panc">
        <div class="panc-top"><span class="panc-badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5 11-11"/></svg>${T(S.pancBadge)}</span></div>
        <div class="panc-main">
          <span class="panc-av">${T(s.panc.name).slice(0, 1)}</span>
          <div><b>${T(s.panc.name)}</b><span>${T(s.panc.role)}</span></div>
        </div>
        <p class="panc-note">${T(s.panc.note)}</p>
        <a class="panc-btn" href="${PANC_URL}" target="_blank" rel="noopener">${T(S.openCard)}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg>
        </a>
        <p class="panc-demo">${T(S.pancDemoNote)}</p>
      </div>
      <p class="info-foot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.2-2.9 7.4-7 9-4.1-1.6-7-4.8-7-9V6z"/></svg>${L5('항목별로 켜고 끌 수 있고, 동의는 언제든 철회할 수 있습니다.', 'Each field can be switched on or off, and consent can be withdrawn anytime.', 'Bật/tắt từng mục và thu hồi đồng ý bất cứ lúc nào.', '項目ごとにオン・オフでき、同意はいつでも撤回できます。', '每個項目都可開關，同意隨時可以撤回。')}</p>`;
  }

  function renderResults() {
    const s = store();
    const pane = $('.pane[data-pane="results"]');
    const items = [
      { type: 'verified', t: T(S.resultsVerified), m: T(S.resultsVerifiedMeta) },
      { type: 'poster', t: store().intents.poster.card, m: L5('이미지 · PNG 내려받기', 'Image · download PNG', 'Hình ảnh · tải PNG', '画像 · PNGダウンロード', '圖片 · 下載 PNG'), img: s.posterImg },
      { type: 'reservation', t: L5('예약 확인 카드', 'Booking check card', 'Thẻ kiểm tra đặt bàn', '予約確認カード', '訂位確認卡'), m: L5('표 · 확인 대기 2건', 'Table · 2 pending', 'Bảng · 2 chờ', '表 · 確認待ち2件', '表格 · 2 筆待確認') },
      store().intents.parking ? { type: 'parking', t: store().intents.parking.card, m: L5('텍스트 · 복사 가능', 'Text · copyable', 'Văn bản · sao chép', 'テキスト · コピー可', '文字 · 可複製') } : null,
      store().intents.vat ? { type: 'vat', t: store().intents.vat.card, m: L5('표 · 예시 수치', 'Table · sample figures', 'Bảng · số liệu ví dụ', '表 · 例の数値', '表格 · 範例數字') } : null
    ].filter(Boolean);
    pane.innerHTML = `
      <div class="pane-h"><div class="ph-l"><h3>${L5('결과 보관함', 'Result library', 'Kho kết quả', '結果ボックス', '結果收藏')}</h3><span class="pane-sc in">${L5('내부 AI', 'Internal AI', 'AI nội bộ', '内部AI', '內部 AI')}</span></div><span>${items.length}</span></div>
      <p class="pane-sub">${L5('만든 결과를 다시 열어 확인하고 내려받을 수 있습니다.', 'Reopen, check and download anything you have made.', 'Mở lại, kiểm tra và tải xuống kết quả.', '作った結果を開き直して確認し、ダウンロードできます。', '可重新開啟、查看並下載做好的結果。')}</p>
      <div class="res-grid">${items.map((it, i) => `
        <button type="button" class="res-item" data-type="${it.type}">
          ${it.img ? `<img src="${it.img}" alt="" loading="lazy">` : `<span class="ri-ph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h8.5L19 8v12.5H6z"/><path d="M14 3.5V8h5M9 12h7M9 15.5h5"/></svg></span>`}
          <span class="ri-b"><b>${T(it.t)}</b><span>${it.m}</span></span>
        </button>`).join('')}</div>`;

    pane.querySelectorAll('.res-item').forEach(b => b.addEventListener('click', () => {
      previewState = { type: b.dataset.type, variant: 0 };
      renderPreview();
      openPreviewMobile();
    }));
  }

  /* ---------------- Verified by KAMF: guest flow ---------------- */
  function curVisit() {
    if (visitRecord && visitRecord.store === storeId) return visitRecord;
    const v = store().verified;
    return { store: storeId, trace: v.trace, inflow: v.def.inflow, service: v.def.service, snack: v.def.snack };
  }

  function makeTrace() {
    const h = () => Math.floor(Math.random() * 0x10000).toString(16).toUpperCase().padStart(4, '0');
    return h() + '-' + h();
  }

  function visitLabel(group, val) {
    const map = {
      inflow: { ai: S.inflowAi, friend: S.inflowFriend, google: S.inflowGoogle, walk: S.inflowWalk },
      service: { good: S.qGood, ok: S.qOk, weak: S.qWeak },
      snack: { good: S.snackGood, ok: S.snackOk, weak: S.snackWeak }
    };
    const hit = map[group] && map[group][val];
    return hit ? T(hit) : T(S.vNotChosen);
  }

  const CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5l5 5 11-11"/></svg>';
  const SHIELD_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v6c0 4.2-2.9 7.4-7 9-4.1-1.6-7-4.8-7-9V6z"/><path d="M9.2 12l2 2 3.6-3.8"/></svg>';

  function renderVisit() {
    const s = store();
    const pane = $('.pane[data-pane="visit"]');
    if (!pane) return;
    const groups = [
      { g: 'inflow', head: S.vInflow, items: [['ai', S.inflowAi], ['friend', S.inflowFriend], ['google', S.inflowGoogle], ['walk', S.inflowWalk]] },
      { g: 'service', head: S.vService, items: [['good', S.qGood], ['ok', S.qOk], ['weak', S.qWeak]] },
      { g: 'snack', head: S.vSnack, items: [['good', S.snackGood], ['ok', S.snackOk], ['weak', S.snackWeak]] }
    ];
    const ready = !!(visitPick.inflow && visitPick.service && visitPick.snack);
    const made = visitRecord && visitRecord.store === storeId;
    pane.innerHTML = `
      <div class="pane-h"><div class="ph-l"><h3>${T(S.paneVisitTitle)}</h3><span class="pane-sc out">${L5('손님 · 외부 AI', 'Guest · outside AI', 'Khách · AI bên ngoài', 'お客様・外部AI', '客人 · 外部 AI')}</span></div><b class="vbadge">${SHIELD_SVG}Verified by KAMF</b></div>
      <p class="pane-sub">${T(S.paneVisitSub)}</p>
      <div class="vproof">
        <div class="vproof-h">${CHECK_SVG}<span>${T(S.proofHead)}</span></div>
        <ul>
          <li>${CHECK_SVG}<span>${T(s.proof.book)}</span></li>
          <li>${CHECK_SVG}<span>${T(s.proof.qr)}</span></li>
        </ul>
        <p class="vproof-note">${T(S.proofNote)}</p>
      </div>
      ${groups.map(gr => `
        <div class="vgroup">
          <p class="vgroup-h"><span>${T(gr.head)}</span><em>${T(S.vPickOne)}</em></p>
          <div class="vchips">
            ${gr.items.map(([val, label]) => `<button type="button" class="vchip${visitPick[gr.g] === val ? ' is-on' : ''}" data-vg="${gr.g}" data-vv="${val}" aria-pressed="${visitPick[gr.g] === val ? 'true' : 'false'}">${T(label)}</button>`).join('')}
          </div>
        </div>`).join('')}
      <button type="button" class="btn btn-primary btn-block vmake" id="vMake"${ready ? '' : ' disabled'}>${T(S.makeRecord)}</button>
      <p class="vmake-hint${made ? ' done' : ''}">${made ? T(S.recordDone) + ' ' + T(S.recordDoneHint) : T(S.makeHint)}</p>
      <p class="info-foot vfoot">${SHIELD_SVG}<span>${T(S.verifyNote)}</span></p>`;

    pane.querySelectorAll('.vchip').forEach(b => {
      b.addEventListener('click', () => {
        visitPick[b.dataset.vg] = b.dataset.vv;
        renderVisit();
      });
    });
    const mk = pane.querySelector('#vMake');
    if (mk) mk.addEventListener('click', generateVisit);
  }

  function generateVisit() {
    if (!(visitPick.inflow && visitPick.service && visitPick.snack)) return;
    visitRecord = {
      store: storeId,
      trace: makeTrace(),
      inflow: visitPick.inflow,
      service: visitPick.service,
      snack: visitPick.snack
    };
    previewState = { type: 'verified', variant: 0 };
    renderPreview();
    openPreviewMobile();
    renderVisit();
    toast(T(S.recordDone));
  }

  function verifiedText() {
    const s = store();
    const v = curVisit();
    return [
      'Verified by KAMF — ' + T(s.name),
      'TRACE #' + v.trace + ' · ' + T(S.vPayment) + ' ' + T(s.verified.amount) + ' ' + T(S.vConfirmed),
      T(s.proof.book),
      T(s.proof.qr),
      '',
      T(S.vInflow) + ': ' + visitLabel('inflow', v.inflow),
      T(S.vService) + ': ' + visitLabel('service', v.service),
      T(S.vSnack) + ': ' + visitLabel('snack', v.snack),
      '',
      '[' + T(S.tlGuest) + '] ' + T(s.verified.quote),
      '[' + T(S.tlOwner) + '] ' + T(s.verified.action),
      '[' + T(S.tlDone) + '] ' + T(S.tlDoneBody),
      '',
      T(S.verifyNote)
    ].join('\n');
  }

  /* ---------------- tax scope lines (KR Finance × KRSYS local tax) ---------------- */
  function taxScopeLine() {
    if (storeId === 'seoul') {
      return L5(
        '종합소득세 · 부가세 · 지방세(사업소분·지방소득세) · 상하수도요금 · 이사정산',
        'Income tax · VAT · local tax (business-site and resident portions) · water and sewer charges · move-out settlement',
        'Thuế thu nhập · VAT · thuế địa phương · tiền nước · quyết toán khi chuyển đi',
        '所得税 · 消費税 · 地方税（事業所分・個人住民税） · 上下水道料金 · 移転精算',
        '綜合所得稅 · 營業稅 · 地方稅（事業所分·地方所得稅） · 上下水道費 · 遷店結算'
      );
    }
    return L5(
      '매출 · 부가세 · 전기·수도요금 · 이사정산',
      'Sales · VAT · electricity and water · move-out settlement',
      'Doanh thu · VAT · điện nước · quyết toán khi chuyển đi',
      '売上 · 消費税 · 電気水道 · 移転精算',
      '營收 · 營業稅 · 水電費 · 遷店結算'
    );
  }
  function taxSourceLine() {
    if (storeId === 'seoul') {
      return L5(
        'KR 파이낸스 × 케이알시스 지방세 연동으로 불러온 예상치',
        'Estimates pulled in through KR Finance × KRSYS local-tax integration',
        'Số ước tính lấy qua tích hợp KR Finance × KRSYS',
        'KRファイナンス × KRSYS 地方税連携から取り込んだ見込み額',
        '透過 KR Finance × KRSYS 地方稅串接帶入的預估金額'
      );
    }
    return L5(
      '매출 장부와 요금 고지에서 모은 예상치',
      'Estimates gathered from the sales ledger and utility bills',
      'Số ước tính thu thập từ sổ doanh thu và hoá đơn',
      '売上台帳と料金請求から集めた見込み額',
      '從營收帳與帳單彙整的預估金額'
    );
  }
  function taxVerifyLine() {
    if (storeId === 'seoul') {
      return L5(
        '부가세·지방세는 제휴 세무사의 최종 검증 전 예상치입니다. 신고 전 홈택스·지방세 포털 자료와 대조해 주세요.',
        'VAT and local tax are estimates before final review by our partner tax accountant. Reconcile with Hometax and the local-tax portal before filing.',
        'VAT và thuế địa phương là số ước tính trước khi kế toán đối tác kiểm tra lần cuối. Hãy đối chiếu với Hometax và cổng thuế địa phương trước khi kê khai.',
        '消費税・地方税は提携税理士の最終確認前の見込み額です。申告前にホームタックス・地方税ポータルの資料と照合してください。',
        '營業稅與地方稅為合作會計師最終查核前的預估金額。申報前請與 Hometax 及地方稅入口網資料核對。'
      );
    }
    return L5(
      '예시 수치입니다. 신고 전 회계 장부와 대조해 주세요.',
      'Sample figures. Reconcile with the accounting books before filing.',
      'Số liệu ví dụ. Hãy đối chiếu với sổ sách trước khi kê khai.',
      '例の数値です。申告前に会計帳簿と照合してください。',
      '範例數字。申報前請與會計帳簿核對。'
    );
  }

  /* ---------------- demo: preview ---------------- */
  function renderPreview() {
    const body = $('#pvBody');
    if (!body) return;
    const s = store();

    if (previewState.type === 'empty') {
      body.innerHTML = `<div class="pv-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h8.5L19 8v12.5H6z"/><path d="M14 3.5V8h5"/></svg><b>${T(S.pvEmptyTitle)}</b><br>${T(S.pvEmptyBody)}</div>`;
      return;
    }

    if (previewState.type === 'poster') {
      const v = previewState.variant ? s.poster.b : s.poster.a;
      body.innerHTML = `
        <div class="pv-doc">
          <div class="poster${previewState.variant ? ' dark' : ''}" id="posterEl">
            <div class="poster-top">
              <p class="poster-k">${T(v.k)}</p>
              <p class="poster-t">${T(v.t)}<em></em></p>
              <div class="poster-rule"></div>
              <p class="poster-sub">${T(v.sub)}</p>
            </div>
            <img src="${s.posterImg}" alt="${T(s.name)} poster preview" width="1200" height="960">
            <div class="poster-foot">${T(v.foot)}</div>
          </div>
        </div>
        <p class="pv-meta">${L5('예시 이미지 · 실제 매장 사진으로 교체됩니다', 'Sample image · replaced with your own photo', 'Hình mẫu · sẽ thay bằng ảnh quán', '例の画像 · 実際の店舗写真に差し替わります', '範例圖片 · 會換成店家實際照片')}</p>
        <div class="pv-acts">
          <button type="button" class="btn btn-ghost" id="pvEdit">${L5('수정 요청', 'Request changes', 'Yêu cầu sửa', '修正を依頼', '要求修改')}</button>
          <button type="button" class="btn btn-primary" id="pvDl">${L5('다운로드', 'Download', 'Tải xuống', 'ダウンロード', '下載')}</button>
        </div>`;
      $('#pvEdit').addEventListener('click', () => {
        previewState.variant = previewState.variant ? 0 : 1;
        renderPreview();
        toast(T(S.toastEdit));
      });
      $('#pvDl').addEventListener('click', downloadPoster);
      return;
    }

    if (previewState.type === 'reservation') {
      const r = s.requests[0];
      const booked = confirmed[0] || previewState.confirmed;
      body.innerHTML = `
        <div class="pv-doc rcard">
          <div class="rcard-top"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/></svg>${L5('예약 확인', 'Booking check', 'Kiểm tra đặt bàn', '予約確認', '訂位確認')}</div>
          <h5>${T(s.schedule[0].title)}</h5>
          <dl>
            <dt>${L5('시간', 'Time', 'Giờ', '時間', '時間')}</dt><dd>${L5('12월 12일 (토) 19:00–21:00', 'Sat 12 Dec, 19:00–21:00', 'T7 12/12, 19:00–21:00', '12月12日（土）19:00–21:00', '12 月 12 日（六）19:00–21:00')}</dd>
            <dt>${L5('요청', 'Request', 'Yêu cầu', '希望', '需求')}</dt><dd>${L5('창가 자리 · 아이 2명', 'Window table · 2 children', 'Bàn cửa sổ · 2 trẻ em', '窓際の席 · 子ども2名', '靠窗座位 · 2 位小孩')}</dd>
            <dt>${L5('경로', 'Source', 'Nguồn', '経路', '來源')}</dt><dd>${T(r.src)}</dd>
            <dt>${L5('좌석', 'Seats', 'Chỗ', '席', '座位')}</dt><dd>${L5('단체석 12석 중 6석 · 가능', '6 of 12 group seats · available', '6/12 chỗ nhóm · còn', '団体席12席のうち6席 · 可能', '團體 12 席中的 6 席 · 可安排')}</dd>
          </dl>
          <p class="rcard-note">${L5('확정하면 손님께 보낼 안내 문구를 만들고, 단체·제휴 문의는 사장님 PANC 명함으로 연결합니다.', 'Confirming writes the guest message; group and partnership enquiries link to the owner’s PANC card.', 'Xác nhận sẽ soạn tin cho khách; đặt bàn đoàn và hợp tác nối tới danh thiếp PANC.', '確定するとお客様への案内文を作成し、団体・提携の問い合わせはオーナーのPANC名刺へつなぎます。', '確認後會產生給客人的通知，團體與合作洽詢會連到老闆的 PANC 名片。')}</p>
          <div class="rcard-acts">
            <button type="button" id="rcConfirm" class="p" ${booked ? 'disabled' : ''}>${booked ? L5('확정됨', 'Confirmed', 'Đã xác nhận', '確定済み', '已確認') : L5('확정', 'Confirm', 'Xác nhận', '確定', '確認')}</button>
            <button type="button" id="rcHold">${L5('보류', 'Hold', 'Giữ lại', '保留', '保留')}</button>
          </div>
          <p class="rcard-status">${booked ? L5('확정 안내 문구가 준비되었습니다 · 다운로드 가능', 'Guest message ready · downloadable', 'Tin nhắn cho khách đã sẵn sàng · tải được', '確定の案内文を用意しました · ダウンロード可', '已準備好確認通知 · 可下載') : L5('프로토타입 · 저장되지 않습니다', 'Prototype · nothing is saved', 'Bản mẫu · không lưu dữ liệu', 'プロトタイプ · 保存されません', '原型 · 不會儲存')}</p>
        </div>
        <div class="pv-acts">
          <button type="button" class="btn btn-ghost" id="pvCopyRes">${L5('안내 문구 복사', 'Copy guest message', 'Sao chép tin nhắn', '案内文をコピー', '複製通知內容')}</button>
          <button type="button" class="btn btn-primary" id="pvDl">${L5('다운로드', 'Download', 'Tải xuống', 'ダウンロード', '下載')}</button>
        </div>`;
      const cb = $('#rcConfirm');
      if (cb) cb.addEventListener('click', () => {
        confirmed[0] = true;
        previewState.confirmed = true;
        renderPreview();
        updateReqBadge();
        toast(T(S.toastBooked));
      });
      $('#rcHold').addEventListener('click', () => toast(L5('보류로 표시했습니다 (프로토타입)', 'Marked as hold (prototype)', 'Đã đánh dấu giữ lại (bản mẫu)', '保留にしました（プロトタイプ）', '已標記為保留（原型）')));
      $('#pvCopyRes').addEventListener('click', () => { copyText(reservationText()); toast(T(S.toastCopied)); });
      $('#pvDl').addEventListener('click', () => downloadText(reservationText(), `${storeId}-booking.txt`));
      return;
    }

    if (previewState.type === 'parking') {
      const txt = T(s.parkingDoc);
      body.innerHTML = `
        <div class="pv-doc tdoc">
          <h5>${T(s.intents.parking.card)}</h5>
          <p>${txt}</p>
          <div class="tmeta">${L5('프로토타입 예시 · 실제 매장 정보로 교체됩니다', 'Prototype sample · replaced with real store data', 'Ví dụ bản mẫu · sẽ thay bằng dữ liệu quán', 'プロトタイプの例 · 実際の店舗情報に差し替わります', '原型範例 · 會換成店家實際資訊')}</div>
        </div>
        <div class="pv-acts">
          <button type="button" class="btn btn-ghost" id="pvCopyTxt">${L5('복사', 'Copy', 'Sao chép', 'コピー', '複製')}</button>
          <button type="button" class="btn btn-primary" id="pvDl">${L5('다운로드', 'Download', 'Tải xuống', 'ダウンロード', '下載')}</button>
        </div>`;
      $('#pvCopyTxt').addEventListener('click', () => { copyText(txt); toast(T(S.toastCopied)); });
      $('#pvDl').addEventListener('click', () => downloadText(txt, `${storeId}-parking.txt`));
      return;
    }

    if (previewState.type === 'verified') {
      const v = curVisit();
      body.innerHTML = `
        <div class="pv-doc vcard">
          <div class="vcard-top">${SHIELD_SVG}<span>Verified by KAMF</span><span class="vcard-use">${T(S.vUsed)}</span></div>
          <h5>${T(s.name)}</h5>
          <ul class="vproofs">
            <li>${CHECK_SVG}<span>${T(s.proof.book)}</span></li>
            <li>${CHECK_SVG}<span>${T(s.proof.qr)}</span></li>
            <li>${CHECK_SVG}<span>TRACE #${v.trace} · ${T(S.vPayment)} ${T(s.verified.amount)} ${T(S.vConfirmed)}</span></li>
          </ul>
          <dl class="vdl">
            <dt>${T(S.vInflow)}</dt><dd>${visitLabel('inflow', v.inflow)}</dd>
            <dt>${T(S.vService)}</dt><dd>${visitLabel('service', v.service)}</dd>
            <dt>${T(S.vSnack)}</dt><dd>${visitLabel('snack', v.snack)}</dd>
          </dl>
          <div class="vtl">
            <div class="vtl-row"><span class="vtl-dot" aria-hidden="true"></span><div><b>${T(S.tlGuest)}</b><p>${T(s.verified.quote)}</p></div></div>
            <div class="vtl-row"><span class="vtl-dot" aria-hidden="true"></span><div><b>${T(S.tlOwner)}</b><p>${T(s.verified.action)}</p></div></div>
            <div class="vtl-row done"><span class="vtl-dot" aria-hidden="true"></span><div><b>${T(S.tlDone)}</b><p>${T(S.tlDoneBody)}</p></div></div>
          </div>
          <div class="tmeta">${T(S.verifyNote)}</div>
        </div>
        <div class="pv-acts">
          <button type="button" class="btn btn-ghost" id="pvCopyTxt">${L5('복사', 'Copy', 'Sao chép', 'コピー', '複製')}</button>
          <button type="button" class="btn btn-primary" id="pvDl">${L5('다운로드', 'Download', 'Tải xuống', 'ダウンロード', '下載')}</button>
        </div>`;
      const txt = verifiedText();
      $('#pvCopyTxt').addEventListener('click', () => { copyText(txt); toast(T(S.toastCopied)); });
      $('#pvDl').addEventListener('click', () => downloadText(txt, `${storeId}-verified.txt`));
      return;
    }

    if (previewState.type === 'vat') {
      const rows = s.vatRows;
      body.innerHTML = `
        <div class="pv-doc tdoc">
          <h5>${T(s.intents.vat.card)}</h5>
          <p class="tax-src"><b>${taxSourceLine()}</b><br>${taxScopeLine()}</p>
          <table class="vtable">
            <thead><tr><th>${L5('항목', 'Item', 'Mục', '項目', '項目')}</th><th>${L5('금액', 'Amount', 'Số tiền', '金額', '金額')}</th></tr></thead>
            <tbody>
              ${rows.map(r => `<tr class="${r.total ? 'total' : ''}"><td>${T(r.k)}</td><td>${T(r.v)}</td></tr>`).join('')}
            </tbody>
          </table>
          <div class="tmeta">${taxVerifyLine()}</div>
        </div>
        <div class="pv-acts">
          <button type="button" class="btn btn-ghost" id="pvCopyTxt">${L5('복사', 'Copy', 'Sao chép', 'コピー', '複製')}</button>
          <button type="button" class="btn btn-primary" id="pvDl">${L5('다운로드', 'Download', 'Tải xuống', 'ダウンロード', '下載')}</button>
        </div>`;
      const txt = vatText();
      $('#pvCopyTxt').addEventListener('click', () => { copyText(txt); toast(T(S.toastCopied)); });
      $('#pvDl').addEventListener('click', () => downloadText(txt, `${storeId}-tax.txt`));
    }
  }

  function reservationText() {
    const s = store();
    const r = s.requests[0];
    return [
      T(s.name) + ' — ' + L5('예약 확인', 'Booking', 'Đặt bàn', '予約確認', '訂位確認'),
      '',
      T(s.schedule[0].title),
      L5('12월 12일 (토) 19:00', 'Sat 12 Dec, 19:00', 'T7 12/12, 19:00', '12月12日（土）19:00', '12 月 12 日（六）19:00'),
      L5('요청: 창가 자리 · 아이 2명', 'Request: window table · 2 children', 'Yêu cầu: bàn cửa sổ · 2 trẻ em', '希望: 窓際の席 · 子ども2名', '需求：靠窗座位 · 2 位小孩'),
      L5('경로: ', 'Source: ', 'Nguồn: ', '経路: ', '來源：') + T(r.src),
      '',
      T(r.draft)
    ].join('\n');
  }

  function vatText() {
    const s = store();
    return [T(s.intents.vat.card), '', taxSourceLine(), taxScopeLine(), '']
      .concat(s.vatRows.map(r => `${T(r.k)}: ${T(r.v)}`))
      .concat(['', taxVerifyLine()]).join('\n');
  }

  /* ---------------- downloads ---------------- */
  function downloadText(text, filename) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    toast(T(S.toastSaved));
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
  }

  function downloadPoster() {
    const s = store();
    const v = previewState.variant ? s.poster.b : s.poster.a;
    const W = 1080, H = 1350;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const dark = !!previewState.variant;
    const img = new Image();
    img.onload = () => {
      const bandH = Math.round(H * 0.40);
      // top band
      ctx.fillStyle = dark ? '#0E2B27' : '#F7F0E4';
      ctx.fillRect(0, 0, W, bandH);
      ctx.textAlign = 'center';
      const font = '"Pretendard Variable", Pretendard, -apple-system, sans-serif';
      // kicker
      ctx.fillStyle = dark ? '#BBD6CD' : '#8A7350';
      ctx.font = `600 30px ${font}`;
      try { ctx.letterSpacing = '8px'; } catch (e) {}
      ctx.fillText(T(v.k), W / 2, 118);
      try { ctx.letterSpacing = '0px'; } catch (e) {}
      // title (wrap)
      ctx.fillStyle = dark ? '#FFFFFF' : '#2A2418';
      ctx.font = `800 92px ${font}`;
      wrapText(ctx, T(v.t), W / 2, 240, W - 180, 108);
      // rule
      ctx.strokeStyle = dark ? 'rgba(255,255,255,.35)' : '#C6B695';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 34, 330); ctx.lineTo(W / 2 + 34, 330); ctx.stroke();
      // sub
      ctx.fillStyle = dark ? '#D9EDE6' : '#5F5338';
      ctx.font = `500 36px ${font}`;
      ctx.fillText(T(v.sub), W / 2, 392);
      // image cover
      const iw = img.width, ih = img.height;
      const targetR = W / (H - bandH);
      let sw = iw, sh = ih, sx = 0, sy = 0;
      if (iw / ih > targetR) { sw = ih * targetR; sx = (iw - sw) / 2; }
      else { sh = iw / targetR; sy = (ih - sh) / 2; }
      ctx.drawImage(img, sx, sy, sw, sh, 0, bandH, W, H - bandH);
      // footer bar (matches the on-page poster)
      ctx.fillStyle = dark ? '#0B2320' : '#F1E8D6';
      ctx.fillRect(0, H - 72, W, 72);
      ctx.fillStyle = dark ? '#BBD6CD' : '#6E5D3D';
      ctx.font = `500 24px ${font}`;
      ctx.fillText(T(v.foot), W / 2, H - 30);

      c.toBlob(blob => {
        if (!blob) return toast(L5('이미지를 만들지 못했습니다.', 'Could not build the image.', 'Không tạo được ảnh.', '画像を作成できませんでした。', '無法產生圖片。'));
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${storeId}-poster-${lang}.png`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
        toast(T(S.toastSaved));
      }, 'image/png');
    };
    img.onerror = () => toast(L5('이미지를 불러오지 못했습니다.', 'Could not load the image.', 'Không tải được ảnh.', '画像を読み込めませんでした。', '無法載入圖片。'));
    img.src = s.posterImg;
  }

  function wrapText(ctx, text, x, y, maxW, lh) {
    const words = text.split(' ');
    let line = '', ly = y;
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, ly);
        line = words[i]; ly += lh;
      } else line = test;
    }
    if (line) ctx.fillText(line, x, ly);
  }

  /* ---------------- language helper (KO · EN · VI · JA · ZH) ---------------- */
  function L5(ko, en, vi, ja, zh) {
    return lang === 'en' ? en : lang === 'vi' ? vi : lang === 'ja' ? ja : lang === 'zh' ? zh : ko;
  }

  /* ---------------- mobile preview sheet ---------------- */
  function openPreviewMobile() {
    if (window.matchMedia('(max-width: 1000px)').matches) {
      $('#preview').classList.add('open');
    }
  }
  function closePreview() { $('#preview').classList.remove('open'); }

  /* ---------------- directory ---------------- */
  let filter = 'all';
  let query = '';

  function renderDirCount() {
    const total = $$('.store').length;
    const shown = $$('.store').filter(el => el.style.display !== 'none').length;
    const el = $('#dirCount');
    if (el) el.textContent = T(S.dirCount)(shown, total);
  }

  function applyDirFilter() {
    const q = query.trim().toLowerCase();
    let shown = 0;
    $$('.store').forEach(el => {
      const text = (el.dataset.name + ' ' + el.textContent).toLowerCase();
      const matchQ = !q || text.includes(q);
      const tags = (el.dataset.tags || '') + ' ' + (el.dataset.country || '');
      const matchF = filter === 'all' || tags.split(' ').includes(filter);
      const ok = matchQ && matchF;
      el.style.display = ok ? '' : 'none';
      if (ok) shown++;
    });
    let empty = $('#dirEmpty');
    if (!shown) {
      if (!empty) {
        empty = document.createElement('div');
        empty.id = 'dirEmpty';
        empty.className = 'dir-empty';
        $('#dirGrid').appendChild(empty);
      }
      empty.textContent = T(S.dirEmpty);
      empty.style.display = '';
    } else if (empty) empty.style.display = 'none';
    renderDirCount();
  }

  /* ---------------- consent modal ---------------- */
  let modalStore = null;
  let lastFocus = null;

  function openConsent(name, triggerEl) {
    modalStore = { name, el: triggerEl };
    lastFocus = document.activeElement;
    $('#modalStore').textContent = name;
    const owner = $('#ownerConfirm');
    owner.checked = false;
    $('#consentModal').hidden = false;
    $('#consentModal').classList.add('open');
    document.body.style.overflow = 'hidden';
    $('#ownerConfirm').focus();
  }
  function closeConsent() {
    $('#consentModal').classList.remove('open');
    $('#consentModal').hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  function confirmConsent() {
    if (!$('#ownerConfirm').checked) {
      toast(T(S.toastNeedOwner));
      $('#ownerConfirm').focus();
      return;
    }
    const name = modalStore && modalStore.name;
    const el = modalStore && modalStore.el;
    if (el) {
      const card = el.closest('.store');
      const state = card.querySelector('[data-state]');
      state.classList.add('on');
      state.querySelector('span:last-child').textContent = L5('AI 켜짐', 'AI on', 'AI đang bật', 'AIオン', 'AI 已開啟');
      el.disabled = true;
      el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5 11-11"/></svg><span>${L5('AI 매니저 켜짐', 'AI manager is on', 'AI quản lý đang bật', 'AIマネージャー稼働中', 'AI 管理者已開啟')}</span>`;
      el.dataset.on = '1';
      card.dataset.consented = '1';
    }
    closeConsent();
    toast(T(S.toastConsent)(name));
  }

  /* ---------------- RFQ form ---------------- */
  function fieldError(name, on) {
    const f = $(`.field[data-field="${name}"]`);
    if (f) f.classList.toggle('bad', !!on);
  }

  async function submitRfq(e) {
    e.preventDefault();
    const btn = $('#submitBtn');
    const status = $('#formStatus');
    status.className = 'form-status';
    status.textContent = '';

    const company = $('#fCompany').value.trim();
    const name = $('#fName').value.trim();
    const email = $('#fEmail').value.trim();
    const phone = $('#fPhone').value.trim();
    const market = $('#fMarket').value.trim();
    const category = $('#fCategory').value;
    const quantity = $('#fQuantity').value;
    const answerLang = $('#fLang').value;
    const messageRaw = $('#fMessage').value.trim();
    const consent = $('#fConsent').checked;

    let bad = false;
    if (!company) { fieldError('company', true); bad = true; } else fieldError('company', false);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { fieldError('email', true); bad = true; } else fieldError('email', false);
    if (bad) { status.className = 'form-status err on'; status.innerHTML = `<b>${L5('확인해 주세요', 'Please check', 'Vui lòng kiểm tra', 'ご確認ください', '請確認')}</b>${T(S.formBad)}`; return; }
    if (!consent) {
      status.className = 'form-status err on';
      status.innerHTML = `<b>${L5('확인해 주세요', 'Please check', 'Vui lòng kiểm tra', 'ご確認ください', '請確認')}</b>${T(S.consentRequired)}`;
      return;
    }

    const message = [
      messageRaw,
      phone ? `\n[${L5('연락처', 'Phone', 'Điện thoại', '連絡先', '聯絡電話')}] ${phone}` : '',
      `[${L5('응대 언어', 'Answer languages', 'Ngôn ngữ', '対応言語', '應對語言')}] ${answerLang}`
    ].join('\n').trim();

    const payload = {
      role: '매장 사장님 / store owner',
      company,
      name,
      email,
      market,
      category,
      quantity,
      message,
      vertical: 'KAMF Store AI',
      lang: lang === 'ko' ? 'ko' : 'en',
      source: location.href,
      website: ($('#fWebsite') && $('#fWebsite').value) || '',
      at: new Date().toISOString()
    };

    btn.disabled = true;
    const oldLabel = btn.textContent;
    btn.textContent = T(S.sending);
    try {
      const ctrl = ('AbortController' in window) ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 15000) : null;
      const res = await fetch('https://b2b-aidodo-api.onrender.com/api/rfq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (timer) clearTimeout(timer);
      let data = {};
      try { data = await res.json(); } catch (err) {}
      if (res.ok && data.ok) {
        status.className = 'form-status ok on';
        status.innerHTML = T(S.formOk)(data.id || '');
        $('#rfqForm').reset();
      } else if (res.status === 400) {
        const fields = data.fields || {};
        Object.keys(fields).forEach(k => fieldError(k, true));
        status.className = 'form-status err on';
        status.innerHTML = `<b>${L5('확인해 주세요', 'Please check', 'Vui lòng kiểm tra', 'ご確認ください', '請確認')}</b>${T(S.formBad)}`;
      } else {
        status.className = 'form-status err on';
        status.innerHTML = `<b>${L5('접수하지 못했습니다', 'Not received', 'Chưa tiếp nhận', '受け付けられませんでした', '未能受理')}</b>${T(S.formNet)} <a href="mailto:cs@krsys.net?subject=KAMF%20store%20AI%20pilot">cs@krsys.net</a>`;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        /* 시간 초과: 접수되었는지 알 수 없으므로 다시 보내지 않는다. */
        status.className = 'form-status err on';
        status.innerHTML = `<b>${L5('확인이 필요합니다', 'Please check', 'Cần kiểm tra', '確認が必要です', '需要確認')}</b>${T(S.formNet)} <a href="mailto:cs@krsys.net?subject=KAMF%20store%20AI%20pilot">cs@krsys.net</a>`;
      } else {
        /* CORS·네트워크로 응답을 읽을 수 없을 때: 실제 접수되는 form POST로 한 번 더 보낸다. */
        const sent = await postViaHiddenForm(payload);
        status.className = 'form-status ok on';
        status.innerHTML = `<b>${L5('접수 요청 완료', 'Request sent', 'Đã gửi yêu cầu', '受付リクエスト完了', '已送出受理請求')}</b>${T(S.formNet)} <a href="mailto:cs@krsys.net?subject=KAMF%20store%20AI%20pilot">cs@krsys.net</a>`;
        if (sent) $('#rfqForm').reset();
      }
    } finally {
      btn.disabled = false;
      btn.textContent = oldLabel;
    }
  }

  /* CORS 프리플라이트 없이 실제 접수되는 경로 (application/x-www-form-urlencoded) */
  function postViaHiddenForm(fields) {
    return new Promise((resolve) => {
      const name = 'rfq_sink_' + Date.now();
      const iframe = document.createElement('iframe');
      iframe.name = name;
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;';
      document.body.appendChild(iframe);

      const form = document.createElement('form');
      form.method = 'POST';
      form.action = 'https://b2b-aidodo-api.onrender.com/api/rfq';
      form.target = name;
      form.style.display = 'none';
      Object.keys(fields).forEach(k => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = k;
        input.value = fields[k] == null ? '' : String(fields[k]);
        form.appendChild(input);
      });
      document.body.appendChild(form);

      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        setTimeout(() => { form.remove(); iframe.remove(); }, 1500);
        resolve(true);
      };
      iframe.addEventListener('load', done);
      setTimeout(() => { if (!settled) done(); }, 20000);
      setTimeout(() => { try { form.submit(); } catch (e) { done(); } }, 30);
    });
  }

  /* ---------------- wiring ---------------- */
  function switchStore(id) {
    if (!STORES[id] || id === storeId) {
      if (STORES[id]) {
        const sm0 = $('#shopMenu'); if (sm0) sm0.hidden = true;
        const sb0 = $('#shopBtn'); if (sb0) sb0.setAttribute('aria-expanded', 'false');
      }
      return;
    }
    storeId = id;
    answered = {}; confirmed = {};
    visitPick = { inflow: null, service: null, snack: null };
    visitRecord = null;
    const sm = $('#shopMenu'), sb = $('#shopBtn');
    if (sm) sm.hidden = true;
    if (sb) sb.setAttribute('aria-expanded', 'false');
    renderStoreChrome();
    renderChips();
    resetDemo();
    renderPanel('chat');
    renderResultsIfOpen();
    updateReqBadge();
    toast(L5('매장을 바꿨습니다. 같은 흐름이 그대로 이어집니다.', 'Store switched. The same flow continues.', 'Đã đổi quán. Cùng quy trình vẫn tiếp tục.', '店舗を切り替えました。同じ流れが続きます。', '已切換店家，同一流程繼續。'));
  }

  function wire() {
    // language
    $$('.lang-btn').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang)));

    // store switch
    const shopBtn = $('#shopBtn'), shopMenu = $('#shopMenu');
    shopBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = !shopMenu.hidden;
      shopMenu.hidden = open;
      shopBtn.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
    document.addEventListener('click', () => { shopMenu.hidden = true; shopBtn.setAttribute('aria-expanded', 'false'); });
    $$('#shopMenu [data-shop]').forEach(b => b.addEventListener('click', () => switchStore(b.dataset.shop)));

    // sidebar
    $$('.side-item[data-panel]').forEach(b => b.addEventListener('click', () => {
      renderPanel(b.dataset.panel);
      if (b.dataset.panel !== 'chat') closePreviewIfMobile();
    }));

    // composer
    $('#composer').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#msgInput');
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      pushMe(text);
      const k = matchIntent(text);
      pushTypingAndReply(k);
    });

    // verified-by-KAMF CTA in the section above the demo
    const verCta = $('#verCta');
    if (verCta) verCta.addEventListener('click', () => {
      switchStore('spa');
      renderPanel('visit');
    });

    // preview close
    $('#pvClose').addEventListener('click', closePreview);
    $('#previewBtn').addEventListener('click', () => $('#preview').classList.toggle('open'));

    // directory
    $('#dirSearch').addEventListener('input', (e) => { query = e.target.value; applyDirFilter(); });
    $$('#dirFilters .fbtn').forEach(b => b.addEventListener('click', () => {
      filter = b.dataset.filter;
      $$('#dirFilters .fbtn').forEach(x => x.classList.toggle('is-on', x === b));
      applyDirFilter();
    }));
    $$('.store-btn [data-consent]').forEach(b => {
      if (b.disabled) return;
      b.addEventListener('click', () => openConsent(b.closest('.store').querySelector('.store-name').textContent, b));
    });

    // modal
    $$('#consentModal [data-close]').forEach(b => b.addEventListener('click', closeConsent));
    $('#modalConfirm').addEventListener('click', confirmConsent);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if ($('#consentModal').classList.contains('open')) closeConsent();
        else closePreview();
      }
    });

    // form
    $('#rfqForm').addEventListener('submit', submitRfq);
    ['fCompany', 'fEmail'].forEach(id => {
      const el = $('#' + id);
      if (el) el.addEventListener('input', () => fieldError(id === 'fCompany' ? 'company' : 'email', false));
    });
  }

  function renderChips() {
    const chips = $('#chips');
    if (!chips) return;
    const s = store();
    chips.innerHTML = '';
    /* [내부] 사장님 업무 / [외부] 손님·외부 AI 응대 */
    const SCOPE = { visit: 'out', poster: 'in', vat: 'in', requests: 'out', parking: 'out' };
    ['visit', 'poster', 'requests', 'parking', 'vat'].filter(k => s.intents[k]).forEach(k => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      const sc = SCOPE[k] || 'in';
      const tag = document.createElement('span');
      tag.className = 'chip-sc ' + sc;
      tag.textContent = sc === 'in'
        ? L5('내부', 'Internal', 'Nội bộ', '内部', '內部')
        : L5('외부', 'External', 'Bên ngoài', '外部', '外部');
      b.appendChild(tag);
      b.appendChild(document.createTextNode(T(s.intents[k].user)));
      b.addEventListener('click', () => sendIntent(k));
      chips.appendChild(b);
    });
  }

  function closePreviewIfMobile() {
    if (window.matchMedia('(max-width: 1000px)').matches) closePreview();
  }
  function renderResultsIfOpen() {
    if (activePanel === 'results') renderResults();
  }

  /* ---------------- init ---------------- */
  function init() {
    captureBaseline();
    let saved = null;
    try { saved = localStorage.getItem('kamf.lang'); } catch (e) {}
    const raw = (new URLSearchParams(location.search).get('lang') || '').toLowerCase();
    const urlLang = raw === 'zh-tw' || raw === 'zh-hant' || raw === 'tw' ? 'zh' : (raw === 'jp' || raw === 'ja-jp' ? 'ja' : raw.split('-')[0]);
    const start = (urlLang && LI[urlLang] !== undefined) ? urlLang : (saved && LI[saved] !== undefined ? saved : 'ko');

    chatState = initialChat();
    previewState = { type: 'poster', variant: 0 };
    wire();
    applyLang(start);

    // scroll reveal
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
      $$('.rv').forEach(el => io.observe(el));
    } else {
      $$('.rv').forEach(el => el.classList.add('in'));
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();


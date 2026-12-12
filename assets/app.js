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
      (q, n) => `“${q}” — 이 질문은 ${n} 프로토타입이 아직 매장 정보로 바로 답하지 못합니다. 아래 예시 칩에서 예약·영업시간·홍보물·검증 같은 실제 응대 화면을 보실 수 있고, 원하시면 이 내용을 사장님께 그대로 전달하겠습니다.`,
      (q, n) => `“${q}” — this ${n} prototype cannot answer that one from the store data yet. Tap a chip below to see how bookings, opening hours, promo material or verification are handled — or I can pass your message straight to the owner.`,
      (q, n) => `“${q}” — bản mẫu ${n} chưa trả lời trực tiếp được từ dữ liệu quán. Hãy nhấn một gợi ý bên dưới để xem cách đặt bàn, giờ mở, ấn phẩm hay xác minh được xử lý — hoặc tôi chuyển nguyên văn cho chủ quán.`,
      (q, n) => `「${q}」 — この質問は ${n} のプロトタイプでは店舗情報からすぐには答えられません。下の例のチップで予約・営業時間・販促物・検証の対応画面が見られます。ご希望ならこの内容をそのままオーナーへお伝えします。`,
      (q, n) => `「${q}」 — 這個問題 ${n} 原型還無法直接從店家資料回答。請按下方範例提示，查看訂位、營業時間、宣傳品或驗證的實際應對畫面；也可以由我原樣轉達給老闆。`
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
    openCard: ['사장님 직통 창구 열기 (PANC)', 'Open the owner-direct B2B line (PANC)', 'Mở kênh trực tiếp chủ quán (PANC)', 'オーナー直通窓口を開く（PANC）', '開啟老闆直通窗口（PANC）'],
    pancDemoNote: [
      '연동 예시 — 대표님 PANC 명함으로 열립니다. 손님 예약은 KAMF가 처리하고, 이 자리는 여행사·에이전시·B2B 제휴 사전 협상용 사장님 직통 창구입니다.',
      'Linked example — this opens the chairman’s real PANC card. Guest bookings stay with KAMF; this slot is the owner-direct line for advance negotiation with travel agencies and B2B partners.',
      'Ví dụ liên kết — mở danh thiếp PANC thật của chủ tịch. Đặt chỗ của khách do KAMF xử lý; đây là kênh trực tiếp của chủ quán để đàm phán trước với đại lý du lịch và đối tác B2B.',
      '連携の例 — 会長のPANC名刺が開きます。お客様の予約はKAMFが処理し、この場所は旅行代理店・エージェンシー・B2B提携の事前交渉用のオーナー直通窓口です。',
      '連結範例 —— 會開啟董事長的 PANC 名片。客人預約由 KAMF 處理，這裡是老闆與旅行社、代理商、B2B 合作事前協商用的直通窗口。'
    ],
    pancBadge: ['PANC · 사장님 직통', 'PANC · owner direct', 'PANC · trực tiếp chủ quán', 'PANC · オーナー直通', 'PANC · 老闆直通'],
    pancScope: [
      '손님 예약·검증은 KAMF · 여행사·에이전시·B2B 제휴는 PANC',
      'Guest bookings and verification stay with KAMF · agencies and B2B go to PANC',
      'Đặt chỗ và xác minh của khách thuộc KAMF · đại lý và B2B thuộc PANC',
      'お客様の予約・検証はKAMF · 旅行代理店・B2B提携はPANC',
      '客人預約與驗證由 KAMF · 旅行社與 B2B 由 PANC'
    ],
    pancTitle: ['사장님 직통 창구', 'Owner-direct line', 'Kênh trực tiếp chủ quán', 'オーナー直通窓口', '老闆直通窗口'],    pancHint: [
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
      map: 'https://maps.google.com/?cid=7983640968865421234',
      mapLabel: ['구글 지도에서 보기 ↗', 'Open in Google Maps ↗', 'Mở trên Google Maps ↗', 'Googleマップで見る ↗', '在 Google 地圖開啟 ↗'],
      poster: {
        a: {
          k: ['이번 주말,', 'THIS WEEKEND,', 'CUỐI TUẦN NÀY,', '今週末、', '這週末，'],
          t: ['서울식당에서', 'Seoul Restaurant', 'Nhà hàng Seoul', 'ソウル食堂で', '在首爾食堂'],
          sub: ['삼겹살 한 상 · 13,000원', 'A table of samgyeopsal · KRW 13,000', 'Một mâm ba chỉ nướng · 13.000 KRW', 'サムギョプサル一皿 · 13,000ウォン', '一桌五花肉 · 13,000 韓元'],
          foot: ['월~토 10:30–22:00 · 일요일 휴무 · 가격은 매장 확인', 'Mon–Sat 10:30–22:00 · closed Sundays · prices confirmed', 'T2–T7 10:30–22:00 · Chủ nhật nghỉ · giá đã xác nhận', '月〜土 10:30–22:00 · 日曜定休 · 価格は店頭確認済み', '週一至週六 10:30–22:00 · 週日公休 · 價格已確認']
        },
        b: {
          k: ['토요일 저녁,', 'SATURDAY EVENING,', 'TỐI THỨ BẢY,', '土曜の夜、', '週六晚上，'],
          t: ['2층 루프탑에서', 'On the rooftop', 'Trên sân thượng', '2階ルーフトップで', '在二樓露台'],
          sub: ['제육볶음 12,000원', 'Jeyuk bokkeum · KRW 12,000', 'Jeyuk bokkeum · 12.000 KRW', 'ジェユクポックム 12,000ウォン', '辣炒豬肉 12,000 韓元'],
          foot: ['2층 야외 루프탑 · 브레이크 14:00–17:00 · 홍보물은 화면 예시', 'Outdoor rooftop 2F · break 14:00–17:00 · sample poster', 'Sân thượng tầng 2 · nghỉ 14:00–17:00 · ấn phẩm mẫu', '2階屋上テラス · 休憩14:00–17:00 · 販促物は画面例', '2 樓戶外露台 · 休息 14:00–17:00 · 宣傳品為畫面範例']
        }
      },
      info: [
        { k: ['주소', 'Address', 'Địa chỉ', '住所', '地址'], v: ['전북특별자치도 익산시 동서로33길 76 (신동 811-1)', '76 Dongseo-ro 33-gil, Iksan-si, Jeollabuk-do (Sin-dong 811-1)', '76 Dongseo-ro 33-gil, Iksan, Jeollabuk-do (Sin-dong 811-1)', '全北特別自治道 益山市 東西路33ギル 76（新洞 811-1）', '全北特別自治道 益山市 東西路33街 76（新洞 811-1）'] },
        { k: ['전화', 'Phone', 'Điện thoại', '電話', '電話'], v: ['0507-1340-2450', '0507-1340-2450', '0507-1340-2450', '0507-1340-2450', '0507-1340-2450'] },
        { k: ['영업시간', 'Hours', 'Giờ mở', '営業時間', '營業時間'], v: ['월~토 10:30–22:00 · 브레이크 14:00–17:00 · 라스트오더 21:20', 'Mon–Sat 10:30–22:00 · break 14:00–17:00 · last order 21:20', 'T2–T7 10:30–22:00 · nghỉ 14:00–17:00 · nhận món cuối 21:20', '月〜土 10:30–22:00 · 休憩14:00–17:00 · ラストオーダー21:20', '週一至週六 10:30–22:00 · 休息 14:00–17:00 · 最後點餐 21:20'] },
        { k: ['휴무', 'Closed', 'Nghỉ', '定休日', '公休'], v: ['매주 일요일', 'Sundays', 'Chủ nhật hằng tuần', '毎週日曜日', '每週日'] },
        { k: ['자리', 'Seating', 'Chỗ ngồi', '席', '座位'], v: ['1층 실내 · 2층 야외 루프탑', 'Indoor 1F · outdoor rooftop 2F', 'Tầng 1 trong nhà · sân thượng tầng 2', '1階店内 · 2階屋上テラス', '1 樓室內 · 2 樓戶外露台'] },
        { k: ['예약', 'Bookings', 'Đặt bàn', '予約', '訂位'], v: ['전화 0507-1340-2450', 'By phone · 0507-1340-2450', 'Qua điện thoại · 0507-1340-2450', '電話 0507-1340-2450', '電話 0507-1340-2450'] },
        { k: ['주차', 'Parking', 'Đỗ xe', '駐車場', '停車'], v: ['매장 문의 (0507-1340-2450)', 'Ask the store · 0507-1340-2450', 'Hỏi quán · 0507-1340-2450', '店舗へお問い合わせ · 0507-1340-2450', '請洽店家 · 0507-1340-2450'] },
        { k: ['대표 메뉴', 'Signature', 'Món chính', '看板メニュー', '招牌菜色'], v: ['삼겹살 13,000 · 제육볶음 12,000 · 김치찌개 10,000', 'Samgyeopsal 13,000 · Jeyuk bokkeum 12,000 · Kimchi jjigae 10,000', 'Ba chỉ nướng 13.000 · Jeyuk bokkeum 12.000 · Kimchi jjigae 10.000', 'サムギョプサル 13,000 · ジェユクポックム 12,000 · キムチチゲ 10,000', '五花肉 13,000 · 辣炒豬肉 12,000 · 泡菜鍋 10,000'] },
        { k: ['기본 구성', 'Comes with', 'Kèm theo', '基本構成', '基本附餐'], v: ['계란후라이 · 밑반찬 · 김치찌개', 'Fried egg · side dishes · kimchi jjigae', 'Trứng chiên · banchan · kimchi jjigae', '目玉焼き・おかず・キムチチゲ', '荷包蛋 · 小菜 · 泡菜鍋'] }
      ],
      chips: [
        ['삼겹살 13,000', 'Samgyeopsal 13,000', 'Ba chỉ 13.000', 'サムギョプサル13,000', '五花肉 13,000'],
        ['브레이크 14–17', 'Break 14–17', 'Nghỉ 14–17', '休憩14–17時', '休息 14–17'],
        ['일요일 휴무', 'Closed Sundays', 'CN nghỉ', '日曜定休', '週日公休'],
        ['2층 루프탑', 'Rooftop 2F', 'Sân thượng', '2階テラス', '2 樓露台'],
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
          '“토요일 7시에 25분을 기다렸어요. 고기는 좋았지만 루프탑 자리 안내가 없었습니다.”',
          '“We waited 25 minutes on Saturday at 7. The meat was good, but nobody told us about the rooftop seats.”',
          '“Tối thứ Bảy chờ 25 phút. Thịt ngon nhưng không ai hướng dẫn chỗ ngồi trên sân thượng.”',
          '「土曜の7時に25分待ちました。肉はよかったですが、屋上テラスの案内がありませんでした。」',
          '「週六晚上 7 點等了 25 分鐘。肉不錯，但沒人告知露台座位。」'
        ],
        action: [
          '“예약 간격을 20분으로 벌리고, 루프탑 자리는 예약할 때 함께 안내합니다.”',
          '“Bookings are now spaced 20 minutes apart, and rooftop seats are mentioned when the booking is taken.”',
          '“Giãn lịch đặt cách 20 phút, và khi nhận đặt sẽ nói rõ chỗ sân thượng.”',
          '「予約間隔を20分に広げ、予約時に屋上テラスの席も一緒に案内します。」',
          '「預約間隔拉開到 20 分鐘，訂位時一併說明露台座位。」'
        ],
        def: { inflow: 'google', service: 'ok', snack: 'good' }
      },
      panc: {
        name: ['사장님', 'Owner', 'Chủ quán', 'オーナー', '老闆'],
        role: ['서울식당 대표', 'Owner, Seoul Restaurant', 'Chủ Nhà hàng Seoul', 'ソウル食堂 代表', '首爾食堂 老闆'],
        note: ['단체 예약·제휴 문의는 제 명함으로 바로 연결됩니다.', 'Group bookings and partnership enquiries reach my card directly.', 'Đặt bàn đoàn và hợp tác sẽ tới thẳng danh thiếp của tôi.', '団体予約・提携の問い合わせは私の名刺に直接つながります。', '團體訂位與合作洽詢會直接連到我的名片。']
      },
      requests: [
        {
          src: ['카카오톡', 'KakaoTalk', 'KakaoTalk', 'カカオトーク', 'KakaoTalk'],
          when: ['12분 전', '12 min ago', '12 phút trước', '12分前', '12 分鐘前'],
          text: [
            '토요일 19시에 6명(아이 2명 포함) 예약 가능할까요? 2층 루프탑 자리면 더 좋습니다.',
            'Can we book for six on Saturday at 19:00 (two children)? The 2F rooftop would be even better.',
            'Cho mình đặt 6 người (2 trẻ em) 19:00 thứ Bảy được không? Sân thượng tầng 2 thì tốt hơn.',
            '土曜19時に6名（子ども2名を含む）で予約できますか？2階の屋上テラスだと嬉しいです。',
            '週六晚上 7 點可以訂 6 位嗎（含 2 位小孩）？二樓露台座位更好。'
          ],
          draft: [
            '안녕하세요, 서울식당입니다. 토요일 19시 6명 예약 가능합니다. 2층 루프탑 자리로 요청 남겨 두겠습니다. 아이 2명 포함으로 접수하겠습니다. 단체·제휴 문의는 사장님 PANC 명함으로 바로 연결됩니다.',
            'Hello, this is Seoul Restaurant. Saturday 19:00 for six is available. I will put in a request for the 2F rooftop and note two children. Group bookings and partnership enquiries go straight to the owner’s PANC card.',
            'Xin chào, đây là Nhà hàng Seoul. Thứ Bảy 19:00 cho 6 người còn bàn. Tôi ghi yêu cầu sân thượng tầng 2 và 2 trẻ em. Đặt bàn đoàn và hợp tác sẽ tới danh thiếp PANC của chủ quán.',
            'こんにちは、ソウル食堂です。土曜19時から6名様でご予約いただけます。2階の屋上テラスを希望として承ります。お子様2名を含めて承ります。団体・提携のご相談はオーナーのPANC名刺へ直接つながります。',
            '您好，這裡是首爾食堂。週六晚上 7 點 6 位可以訂位。我會備註希望二樓露台，並註明 2 位小孩。團體訂位與合作洽詢會直接連到老闆的 PANC 名片。'
          ]
        },
        {
          src: ['네이버 톡톡', 'Naver TalkTalk', 'Naver TalkTalk', 'ネイバートークトーク', 'Naver TalkTalk'],
          when: ['41분 전', '41 min ago', '41 phút trước', '41分前', '41 分鐘前'],
          text: [
            '오늘 브레이크 타임이랑 라스트오더가 언제인가요? 일요일은 쉬는지도 궁금합니다.',
            'When is the break time and last order today? Also, are you closed on Sundays?',
            'Hôm nay quán nghỉ lúc nào và nhận món cuối lúc mấy giờ? Chủ nhật quán có nghỉ không?',
            '今日の休憩時間とラストオーダーは何時ですか？日曜日が休みかも知りたいです。',
            '今天休息時間和最後點餐是幾點？也想確認週日是否公休。'
          ],
          draft: [
            '안녕하세요, 서울식당입니다. 월~토 10:30–22:00 영업하고, 브레이크 타임은 14:00–17:00, 라스트오더는 21:20입니다. 매주 일요일은 정기 휴무입니다. 위치는 전북특별자치도 익산시 동서로33길 76이고, 구글 지도 링크를 함께 보내드립니다.',
            'Hello, this is Seoul Restaurant. We are open Mon–Sat 10:30–22:00, with a break from 14:00 to 17:00 and last order at 21:20. We are closed every Sunday. We are at 76 Dongseo-ro 33-gil, Iksan-si, Jeollabuk-do — the Google Maps link is below.',
            'Xin chào, đây là Nhà hàng Seoul. Quán mở T2–T7 10:30–22:00, nghỉ 14:00–17:00, nhận món cuối 21:20. Chủ nhật hằng tuần nghỉ. Địa chỉ: 76 Dongseo-ro 33-gil, Iksan, Jeollabuk-do — kèm link Google Maps bên dưới.',
            'こんにちは、ソウル食堂です。月〜土 10:30–22:00 営業、休憩は14:00–17:00、ラストオーダーは21:20です。毎週日曜日は定休日です。場所は全北特別自治道 益山市 東西路33ギル 76、Googleマップのリンクも併せてお送りします。',
            '您好，這裡是首爾食堂。週一至週六 10:30–22:00 營業，休息時間 14:00–17:00，最後點餐 21:20。每週日固定公休。地址是全北特別自治道益山市東西路33街 76，附上 Google 地圖連結。'
          ]
        }
      ],
      schedule: [
        { d: '12', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['토', 'Sat', 'T7', '土', '週六'], title: ['김○○ · 6명 (아이 2)', 'Kim · party of 6 (2 children)', 'Kim · 6 người (2 trẻ em)', 'キム○○ · 6名（子ども2）', '金○○ · 6 位（2 位小孩）'], meta: ['19:00 · 2층 루프탑 희망 · 카카오톡', '19:00 · 2F rooftop requested · KakaoTalk', '19:00 · muốn sân thượng tầng 2 · KakaoTalk', '19:00 · 2階テラス希望 · カカオトーク', '19:00 · 希望二樓露台 · KakaoTalk'], tag: 'wait' },
        { d: '13', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['일', 'Sun', 'CN', '日', '週日'], title: ['정기 휴무', 'Closed', 'Nghỉ định kỳ', '定休日', '固定公休'], meta: ['매주 일요일', 'Every Sunday', 'Chủ nhật hằng tuần', '毎週日曜日', '每週日'], tag: 'closed' },
        { d: '14', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['월', 'Mon', 'T2', '月', '週一'], title: ['응우옌 · 4명', 'Nguyen · party of 4', 'Nguyễn · 4 người', 'グエン · 4名', '阮 · 4 位'], meta: ['12:00 · 점심 · 확정', '12:00 · lunch · confirmed', '12:00 · trưa · đã xác nhận', '12:00 · ランチ · 確定', '12:00 · 午餐 · 已確認'], tag: 'ok' },
        { d: '19', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['토', 'Sat', 'T7', '土', '週六'], title: ['박○○ · 8명', 'Park · party of 8', 'Park · 8 người', 'パク○○ · 8名', '朴○○ · 8 位'], meta: ['18:30 · 2층 루프탑 · 제휴 문의', '18:30 · 2F rooftop · partnership', '18:30 · sân thượng tầng 2 · hợp tác', '18:30 · 2階テラス · 提携の相談', '18:30 · 二樓露台 · 合作洽詢'], tag: 'wait' }
      ],
      intents: {
        visit: {
          user: ['이용 끝났어요. 검증 기록 만들어줘', 'Visit finished — make the verification record', 'Đã dùng xong — tạo bản ghi xác minh', '利用が終わりました。検証記録を作って', '用完了 —— 建立驗證紀錄'],
          ai: [
            '예약·QR 체크인·결제 128,000원이 모두 확인됐어요. 왼쪽 [검증 기록]에서 유입 경로와 서비스·다과 품질을 골라 주세요. TRACE 해시로 봉인된 기록이 만들어지고, 손님 피드백과 사장님 조치 이력까지 함께 남녹니다.',
            'The booking, the QR check-in and the ₩128,000 payment all check out. Choose the source and the service and snack quality in [Verification] on the left — it is sealed with a TRACE hash, together with the guest feedback and what the owner fixed.',
            'Đã xác nhận đặt bàn, check-in QR và thanh toán 128.000 KRW. Chọn nguồn khách cùng chất lượng dịch vụ và đồ uống ở [Bản ghi xác minh] bên trái — bản ghi được niêm phong bằng hash TRACE, kèm phản hồi của khách và việc chủ quán đã sửa.',
            '予約・QRチェックイン・決済 128,000ウォンがすべて確認できました。左の［検証記録］で流入経路とサービス・お茶の品質を選んでください。TRACEハッシュで封緘された記録ができ、お客様の声とオーナーの改善履歴も一緒に残ります。',
            '預約、QR 打卡與 128,000 韓元付款都確認過了。請在左側［驗證紀錄］選擇來源與服務、茶點品質，就會產生以 TRACE 雜湊封存的紀錄，並留下客人回饋與老闆的改善歷程。'
          ],
          card: ['검증 기록 · Verified by KAMF', 'Verification · Verified by KAMF', 'Bản ghi xác minh · Verified by KAMF', '検証記録 · Verified by KAMF', '驗證紀錄 · Verified by KAMF'],
          meta: ['배지 3종 · TRACE 봉인', '3 badges · TRACE sealed', '3 huy hiệu · niêm phong TRACE', '3種バッジ · TRACE封緘', '3 種徽章 · TRACE 封存']
        },
        insight: {
          user: ['이번 주 유입 경로·만족도 집계', 'This week’s source and satisfaction tally', 'Tổng hợp nguồn khách và mức hài lòng tuần này', '今週の流入経路・満足度の集計', '本週來源與滿意度統計'],
          ai: [
            '이번 주 검증 기록 38건을 집계했어요. 구글 14 · AI 추천 12 · 지인 7 · 지나가다 5, 만족 31 · 보통 6 · 아쉬움 1입니다. 아쉬움 1건은 주말 대기였고, 예약 간격 조정 조치가 등록되어 있습니다. 오른쪽 표에서 확인하세요.',
            'I tallied this week’s 38 verification records: Google 14 · AI recommendation 12 · friend 7 · walk-in 5, and good 31 · okay 6 · needs work 1. The weak point was the weekend wait, and the spacing fix is on record. See the table on the right.',
            'Đã tổng hợp 38 bản ghi xác minh tuần này: Google 14 · AI gợi ý 12 · bạn giới thiệu 7 · đi ngang 5, hài lòng 31 · bình thường 6 · chưa ổn 1. Ca chưa ổn là do chờ cuối tuần, và việc giãn lịch đã được ghi. Xem bảng bên phải.',
            '今週の検証記録38件を集計しました。Google14 · AIのおすすめ12 · 知人7 · 通りがかり5、満足31 · ふつう6 · いまひとつ1です。いまひとつ1件は週末の待ち時間で、予約間隔の調整が記録されています。右の表で確認してください。',
            '本週 38 筆驗證紀錄統計完成：Google 14 · AI 推薦 12 · 朋友 7 · 路過 5，滿意 31 · 普通 6 · 待改善 1。待改善那筆是週末候位，調整預約間隔的改善已記錄。請看右側表格。'
          ],
          card: ['유입 경로·만족도 집계 (7일)', 'Sources and satisfaction (7 days)', 'Nguồn khách · hài lòng (7 ngày)', '流入経路・満足度の集計（7日）', '來源·滿意度統計（7 天）'],
          meta: ['표 · 검증 기록 38건', 'Table · 38 records', 'Bảng · 38 bản ghi', '表 · 検証記録38件', '表格 · 38 筆紀錄']
        },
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
            '예약 문의 2건을 확인했어요. 토요일 19시 6명은 루프탑 자리로 접수하면 되고, 브레이크 타임 문의는 영업시간으로 바로 답할 수 있습니다. 확정 카드를 오른쪽에 띄웠습니다. [확정]을 누르면 안내 문구까지 만들어 드려요.',
            'Both requests are checked. Saturday 19:00 for six can go in with a rooftop request, and the break-time question is answered straight from the opening hours. I put the confirmation card on the right — press [Confirm] and I will write the guest message too.',
            'Đã kiểm tra 2 yêu cầu. Thứ Bảy 19:00 cho 6 người có thể nhận kèm yêu cầu sân thượng, câu hỏi giờ nghỉ trả lời ngay từ giờ mở cửa. Thẻ xác nhận ở bên phải — nhấn [Xác nhận] để tôi soạn tin nhắn cho khách.',
            '予約の問い合わせ2件を確認しました。土曜19時の6名はテラス希望で承ればよく、休憩時間の質問は営業時間からすぐ答えられます。確定カードを右側に出しました。［確定］を押すと案内文も作ります。',
            '2 筆訂位詢問都確認過了。週六晚上 7 點 6 位可備註露台需求，休息時間問題直接依營業時間回答。確認卡已放在右側，按［確認］我就一併寫好通知內容。'
          ],
          card: ['예약 확인 카드', 'Booking check card', 'Thẻ kiểm tra đặt bàn', '予約確認カード', '訂位確認卡'],
          meta: ['2건 중 1건 확정 대기', '1 of 2 awaiting confirmation', '1/2 chờ xác nhận', '2件のうち1件が確定待ち', '2 件中 1 件待確認']
        },
        booking: {
          user: ['내일 저녁 7시에 4명 예약 돼요?', 'Can I book a table for four tomorrow at 7pm?', 'Mai 19 giờ đặt bàn cho 4 người được không?', '明日19時に4名で予約できますか？', '明天晚上 7 點 4 位可以訂位嗎？'],
          ai: [
            '네, 예약 받습니다. 전화 0507-1340-2450 또는 이 대화로 바로 접수하면 됩니다. 영업은 월~토 10:30–22:00이고 브레이크 타임 14:00–17:00·라스트오더 21:20, 매주 일요일은 휴무입니다. 저녁 7시 4명은 2층 야외 루프탑으로 잡아 드릴 수 있고 8명까지 단체도 가능합니다. 확정 카드를 오른쪽에 띄웠습니다.',
            'Yes, we take bookings — by phone at 0507-1340-2450 or right here in this chat. We are open Mon–Sat 10:30–22:00 with a break 14:00–17:00, last order 21:20, and closed every Sunday. Four at 19:00 can sit on the 2F outdoor rooftop, and groups up to eight are fine. The confirmation card is on the right.',
            'Có, quán nhận đặt bàn — qua điện thoại 0507-1340-2450 hoặc ngay trong cuộc trò chuyện này. Quán mở T2–T7 10:30–22:00, nghỉ 14:00–17:00, nhận món cuối 21:20, Chủ nhật hằng tuần nghỉ. 4 người lúc 19:00 có thể ngồi sân thượng tầng 2, nhóm tối đa 8 người. Thẻ xác nhận ở bên phải.',
            'はい、予約を承ります。電話 0507-1340-2450 か、この会話からそのまま受け付けます。営業は月〜土 10:30–22:00、休憩14:00–17:00・ラストオーダー21:20、毎週日曜日は定休日です。19時の4名様は2階屋上テラスでご案内できます。8名様までの団体も承ります。確定カードを右側に出しました。',
            '可以訂位。電話 0507-1340-2450 或直接在這個對話中預約。營業時間週一至週六 10:30–22:00，休息 14:00–17:00、最後點餐 21:20，每週日公休。晚上 7 點 4 位可安排 2 樓戶外露台，8 位以內的團體也可。確認卡已放在右側。'
          ],
          card: ['예약 안내 · 영업시간 포함', 'Booking note · with hours', 'Thông tin đặt bàn · kèm giờ mở', '予約案内 · 営業時間付き', '訂位說明 · 附營業時間'],
          meta: ['예약 채널 · 좌석 · 영업시간', 'Booking channel · seating · hours', 'Kênh đặt bàn · chỗ ngồi · giờ mở', '予約経路・席・営業時間', '訂位方式 · 座位 · 營業時間']
        },
        parking: {
          user: ['가게 위치랑 오늘 영업시간 알려줘', 'Directions and today’s hours', 'Địa chỉ và giờ mở hôm nay', '場所と今日の営業時間を教えて', '店的位置和今天營業時間'],
          ai: [
            '매장 주소와 영업시간을 정리했어요. 전북 익산시 동서로33길 76, 월~토 10:30–22:00(브레이크 14:00–17:00, 라스트오더 21:20), 매주 일요일 휴무입니다. 손님께 보낼 문구를 오른쪽에 준비했어요. 문자·톡톡에 그대로 붙여 넣으시면 됩니다.',
            'I put the address and opening hours together. 76 Dongseo-ro 33-gil, Iksan-si; Mon–Sat 10:30–22:00 (break 14:00–17:00, last order 21:20), closed every Sunday. The guest notice is on the right — paste it straight into a text message.',
            'Tôi đã gom địa chỉ và giờ mở cửa. 76 Dongseo-ro 33-gil, Iksan; T2–T7 10:30–22:00 (nghỉ 14:00–17:00, nhận món cuối 21:20), Chủ nhật hằng tuần nghỉ. Lời nhắn cho khách ở bên phải, dán thẳng vào tin nhắn được.',
            '店舗の住所と営業時間をまとめました。全北特別自治道 益山市 東西路33ギル 76、月〜土 10:30–22:00（休憩14:00–17:00、ラストオーダー21:20）、毎週日曜日は定休日です。お客様向けの案内文を右側に用意しました。SMSやトークにそのまま貼り付けられます。',
            '我把店址與營業時間整理好了。全北特別自治道益山市東西路33街 76，週一至週六 10:30–22:00（休息 14:00–17:00、最後點餐 21:20），每週日固定公休。給客人的說明已放在右側，可直接貼到簡訊或訊息中。'
          ],
          card: ['위치·영업시간 안내 문구', 'Location and hours notice', 'Nội dung địa chỉ · giờ mở', '場所・営業時間の案内文', '位置與營業時間說明'],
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
      insightRows: [
        { k: ['AI 추천', 'AI recommendation', 'AI gợi ý', 'AIのおすすめ', 'AI 推薦'], v: ['12', '12', '12', '12', '12'] },
        { k: ['지인 소개', 'Friend’s referral', 'Bạn giới thiệu', '知人の紹介', '朋友介紹'], v: ['7', '7', '7', '7', '7'] },
        { k: ['구글 검색', 'Google search', 'Tìm trên Google', 'Google検索', 'Google 搜尋'], v: ['14', '14', '14', '14', '14'] },
        { k: ['지나가다', 'Walk-in', 'Đi ngang qua', '通りがかり', '路過'], v: ['5', '5', '5', '5', '5'] },
        { k: ['만족', 'Good', 'Hài lòng', '満足', '滿意'], v: ['31', '31', '31', '31', '31'] },
        { k: ['보통', 'Okay', 'Bình thường', 'ふつう', '普通'], v: ['6', '6', '6', '6', '6'] },
        { k: ['아쉬움', 'Needs work', 'Chưa ổn', 'いまひとつ', '待改善'], v: ['1', '1', '1', '1', '1'] },
        { k: ['조치 완료', 'Fixed', 'Đã sửa', '改善済み', '已改善'], v: ['1', '1', '1', '1', '1'], total: true }
      ],
      parkingDoc: [
        '서울식당 위치·영업 안내\n\n· 주소: 전북특별자치도 익산시 동서로33길 76 (신동 811-1)\n· 영업시간: 월~토 10:30–22:00 · 브레이크 14:00–17:00 · 라스트오더 21:20\n· 휴무: 매주 일요일\n· 자리: 1층 실내 · 2층 야외 루프탑\n· 전화·예약: 0507-1340-2450\n· 주차: 매장으로 문의해 주세요\n· 지도: https://maps.google.com/?cid=7983640968865421234\n\n문의: 0507-1340-2450 (영업 중 응대)',
        'Seoul Restaurant — location and hours\n\n· Address: 76 Dongseo-ro 33-gil, Iksan-si, Jeollabuk-do (Sin-dong 811-1)\n· Hours: Mon–Sat 10:30–22:00 · break 14:00–17:00 · last order 21:20\n· Closed: every Sunday\n· Seating: indoor 1F · outdoor rooftop 2F\n· Phone and bookings: 0507-1340-2450\n· Parking: please ask the store\n· Map: https://maps.google.com/?cid=7983640968865421234\n\nQuestions: 0507-1340-2450 (during service)',
        'Nhà hàng Seoul — địa chỉ và giờ mở\n\n· Địa chỉ: 76 Dongseo-ro 33-gil, Iksan, Jeollabuk-do (Sin-dong 811-1)\n· Giờ mở: T2–T7 10:30–22:00 · nghỉ 14:00–17:00 · nhận món cuối 21:20\n· Nghỉ: Chủ nhật hằng tuần\n· Chỗ ngồi: tầng 1 trong nhà · sân thượng tầng 2\n· Điện thoại · đặt bàn: 0507-1340-2450\n· Đỗ xe: vui lòng hỏi quán\n· Bản đồ: https://maps.google.com/?cid=7983640968865421234\n\nLiên hệ: 0507-1340-2450 (trong giờ mở cửa)',
        'ソウル食堂 場所・営業のご案内\n\n· 住所: 全北特別自治道 益山市 東西路33ギル 76（新洞 811-1）\n· 営業時間: 月〜土 10:30–22:00 · 休憩14:00–17:00 · ラストオーダー21:20\n· 定休日: 毎週日曜日\n· 席: 1階店内 · 2階屋上テラス\n· 電話・予約: 0507-1340-2450\n· 駐車場: 店舗へお問い合わせください\n· 地図: https://maps.google.com/?cid=7983640968865421234\n\nお問い合わせ: 0507-1340-2450（営業時間内）',
        '首爾食堂 位置與營業說明\n\n· 地址：全北特別自治道益山市東西路33街 76（新洞 811-1）\n· 營業時間：週一至週六 10:30–22:00 · 休息 14:00–17:00 · 最後點餐 21:20\n· 公休：每週日\n· 座位：1 樓室內 · 2 樓戶外露台\n· 電話與訂位：0507-1340-2450\n· 停車：請洽店家\n· 地圖：https://maps.google.com/?cid=7983640968865421234\n\n洽詢：0507-1340-2450（營業時間內）'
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

    yenspa: {
      id: 'yenspa',
      name: ['옌 스파 Nha Trang', 'Yen Spa Nha Trang', 'Yen Spa Nha Trang', 'イエン・スパ ニャチャン', 'Yen Spa 芽莊'],
      initial: ['옌', 'Y', 'Y', 'イ', 'Y'],
      sub: ['입장 설문부터 실방문 검증까지', 'From the intake survey to a verified visit', 'Từ khảo sát đầu vào đến xác minh lượt đến', '入店アンケートから実来店検証まで', '從入店問卷到到店驗證'],
      posterImg: 'assets/nhatrang-spa.jpg',
      poster: {
        a: {
          k: ['오늘 저녁,', 'TONIGHT,', 'TỐI NAY,', '今夜、', '今晚，'],
          t: ['아로마 90분', '90-minute aroma massage', 'Aroma 90 phút', 'アロマ90分', '香氛按摩 90 分鐘'],
          sub: ['250,000₫부터 · 후식 요거트', 'From ₫250,000 · yogurt after', 'Từ 250.000₫ · kèm sữa chua', '250,000₫から · 後にヨーグルト', '250,000₫ 起 · 附優格'],
          foot: ['가격은 매장 확인 · 프로토타입 예시', 'Prices confirmed in store · prototype sample', 'Giá xem tại quán · ví dụ bản mẫu', '価格は店頭確認 · プロトタイプ例', '價格請見店內 · 原型範例']
        },
        b: {
          k: ['예약하고 오시면,', 'BOOK AHEAD,', 'ĐẶT TRƯỚC,', 'ご予約なら、', '事先預約，'],
          t: ['기다리지 않습니다', 'no waiting', 'không phải chờ', '待ちません', '不必等候'],
          sub: ['QR 체크인 · 카카오톡 yenspa123', 'QR check-in · KakaoTalk yenspa123', 'Check-in QR · KakaoTalk yenspa123', 'QRチェックイン · カカオトーク yenspa123', 'QR 打卡 · KakaoTalk yenspa123'],
          foot: ['예시 문구입니다 · 프로토타입', 'Sample copy · prototype', 'Nội dung ví dụ · bản mẫu', '例の文言 · プロトタイプ', '範例文案 · 原型']
        }
      },
      info: [
        { k: ['주소', 'Address', 'Địa chỉ', '住所', '地址'], v: ['132/23 Hùng Vương · 6T Quân Trấn, Lộc Thọ, Nha Trang, Khánh Hòa', '132/23 Hùng Vương · 6T Quân Trấn, Lộc Thọ, Nha Trang, Khánh Hòa', '132/23 Hùng Vương · 6T Quân Trấn, Lộc Thọ, Nha Trang, Khánh Hòa', '132/23 フン・ヴオン通り · ロック・トー, ニャチャン', '芽莊 祿壽 雄王路 132/23'] },
        { k: ['영업시간', 'Hours', 'Giờ mở', '営業時間', '營業時間'], v: ['매일 10:00–22:00', 'Daily 10:00–22:00', 'Hằng ngày 10:00–22:00', '毎日 10:00–22:00', '每日 10:00–22:00'] },
        { k: ['연락처', 'Contact', 'Liên hệ', '連絡先', '聯絡'], v: ['+84 905 072 018 · KakaoTalk yenspa123', '+84 905 072 018 · KakaoTalk yenspa123', '+84 905 072 018 · KakaoTalk yenspa123', '+84 905 072 018 · カカオトーク yenspa123', '+84 905 072 018 · KakaoTalk yenspa123'] },
        { k: ['예약', 'Bookings', 'Đặt chỗ', '予約', '預約'], v: ['카카오톡 yenspa123 · 전화 · 현장 QR 체크인', 'KakaoTalk yenspa123 · phone · QR check-in at the door', 'KakaoTalk yenspa123 · điện thoại · check-in QR tại quán', 'カカオトーク yenspa123 · 電話 · 店内QRチェックイン', 'KakaoTalk yenspa123 · 電話 · 現場 QR 打卡'] },
        { k: ['코스·가격', 'Courses · prices', 'Gói · giá', 'コース・価格', '課程 · 價格'], v: ['아로마 60분 250,000₫ · 90분 370,000₫ · 120분 480,000₫ · 핫스톤 60분 270,000₫ · 90분 400,000₫', 'Aroma 60 min ₫250,000 · 90 min ₫370,000 · 120 min ₫480,000 · Hot stone 60 min ₫270,000 · 90 min ₫400,000', 'Aroma 60 phút 250.000₫ · 90 phút 370.000₫ · 120 phút 480.000₫ · Đá nóng 60 phút 270.000₫ · 90 phút 400.000₫', 'アロマ60分 250,000₫ · 90分 370,000₫ · 120分 480,000₫ · ホットストーン60分 270,000₫ · 90分 400,000₫', '香氛 60 分 250,000₫ · 90 分 370,000₫ · 120 分 480,000₫ · 熱石 60 分 270,000₫ · 90 分 400,000₫'] },
        { k: ['진행 방식', 'How it runs', 'Cách làm', '流れ', '流程'], v: ['입장 시 집중 부위·강도 설문 → 마사지 → 요거트와 유입 경로·품질 체크', 'Focus-and-pressure survey on arrival → massage → yogurt and the source-and-quality check', 'Khảo sát vùng tập trung và lực khi vào → massage → sữa chua và ghi nguồn khách, chất lượng', '入店時に重点部位・強さのアンケート → マッサージ → ヨーグルトと流入経路・品質チェック', '入店填寫重點部位與力道 → 按摩 → 優格與來源、品質勾選'] },
        { k: ['언어', 'Languages', 'Ngôn ngữ', '対応言語', '服務語言'], v: ['Tiếng Việt · English · 한국어', 'Vietnamese · English · Korean', 'Tiếng Việt · English · 한국어', 'ベトナム語 · 英語 · 韓国語', '越南語 · 英語 · 韓語'] }
      ],
      chips: [
        ['아로마 60분', 'Aroma 60 min', 'Aroma 60 phút', 'アロマ60分', '香氛 60 分'],
        ['90분 370,000₫', '90 min ₫370,000', '90 phút 370.000₫', '90分 370,000₫', '90 分 370,000₫'],
        ['핫스톤 90분', 'Hot stone 90 min', 'Đá nóng 90 phút', 'ホットストーン90分', '熱石 90 分'],
        ['카카오 yenspa123', 'KakaoTalk yenspa123', 'KakaoTalk yenspa123', 'カカオ yenspa123', 'KakaoTalk yenspa123'],
        ['QR 체크인', 'QR check-in', 'Check-in QR', 'QRチェックイン', 'QR 打卡']
      ],
      proof: {
        book: ['AI 비서 예약 확인 · Pickle AI 12/12 15:30', 'AI-assistant booking · Pickle AI 12 Dec 15:30', 'Đặt chỗ qua trợ lý AI · Pickle AI 12/12 15:30', 'AI秘書の予約確認 · Pickle AI 12/12 15:30', 'AI 助理預約確認 · Pickle AI 12/12 15:30'],
        qr: ['현장 QR 체크인 · 15:41', 'Door QR check-in · 15:41', 'Check-in QR tại quán · 15:41', '店内QRチェックイン · 15:41', '現場 QR 打卡 · 15:41'],
        extra: ['입장 설문 · 목·어깨 집중 / 중간 강도 · 15:43', 'Intake survey · neck and shoulders, medium pressure · 15:43', 'Khảo sát đầu vào · cổ-vai, lực vừa · 15:43', '入店アンケート · 首・肩を重点 / 中程度 · 15:43', '入店問卷 · 肩頸重點／中等力道 · 15:43']
      },
      verified: {
        trace: '8F3C-2A91',
        amount: ['370,000₫', '₫370,000', '370.000₫', '370,000₫', '370,000₫'],
        quote: [
          '“아로마 90분 압이 조금 약했고, 마친 뒤 15분을 기다렸어요. 요거트는 좋았습니다.”',
          '“The 90-minute aroma was a little soft, and I waited 15 minutes afterwards. The yogurt was good.”',
          '“Aroma 90 phút hơi nhẹ, sau khi xong phải chờ 15 phút. Sữa chua thì ngon.”',
          '「アロマ90分の圧が少し弱めで、終わってから15分待ちました。ヨーグルトはよかったです。」',
          '「香氛 90 分鐘力道偏輕，結束後等了 15 分鐘。優格很好。」'
        ],
        action: [
          '“예약 간격을 10분으로 조정하고, 입장 설문 첫 5분에 압 조절을 다시 확인합니다.”',
          '“Bookings are spaced 10 minutes apart now, and pressure is re-checked in the first five minutes of the intake survey.”',
          '“Giãn lịch đặt cách 10 phút, và xác nhận lại lực ấn trong 5 phút đầu theo khảo sát.”',
          '「予約間隔を10分に調整し、入店アンケートの最初の5分で圧を再確認します。」',
          '「預約間隔改為 10 分鐘，並在入店問卷後的前 5 分鐘再次確認力道。」'
        ],
        def: { inflow: 'ai', service: 'weak', snack: 'good' }
      },
      panc: {
        name: ['옌 스파', 'Yen Spa', 'Yen Spa', 'イエン・スパ', 'Yen Spa'],
        role: ['Nha Trang · Lộc Thọ', 'Nha Trang · Lộc Thọ', 'Nha Trang · Lộc Thọ', 'ニャチャン · ロック・トー', '芽莊 · 祿壽'],
        note: ['단체·제휴 문의는 카카오톡 yenspa123으로 바로 연결됩니다.', 'Group and partnership enquiries reach our KakaoTalk yenspa123 directly.', 'Đặt nhóm và hợp tác xin liên hệ KakaoTalk yenspa123.', '団体・提携のお問い合わせはカカオトーク yenspa123へ直接つながります。', '團體與合作洽詢會直接連到 KakaoTalk yenspa123。']
      },
      requests: [
        {
          src: ['피클 AI 비서', 'Pickle AI assistant', 'Trợ lý AI Pickle', 'Pickle AI秘書', 'Pickle AI 助理'],
          when: ['23분 전', '23 min ago', '23 phút trước', '23分前', '23 分鐘前'],
          text: [
            '제 AI 비서가 12/12 15:30에 아로마 90분 2명을 예약했어요. 입장하면 집중 부위 설문부터 하는 게 맞나요? 다과는 요거트로 부탁드려요.',
            'My AI assistant booked a 90-minute aroma massage for two at 15:30 on 12 Dec. Do we fill in the focus-area survey first when we arrive? Yogurt for the snack, please.',
            'Trợ lý AI của tôi đã đặt aroma 90 phút cho 2 người lúc 15:30 ngày 12/12. Vào là điền khảo sát vùng tập trung trước phải không? Cho chúng tôi sữa chua nhé.',
            '私のAI秘書が12/12 15:30にアロマ90分を2名で予約しました。入店したら重点部位のアンケートからで合っていますか？お茶はヨーグルトでお願いします。',
            '我的 AI 助理預約了 12/12 15:30 的香氛 90 分鐘 2 位。入店後先填重點部位問卷嗎？茶點請給優格。'
          ],
          draft: [
            '안녕하세요, 옌 스파 Nha Trang입니다. 15:30 아로마 90분 2명 예약을 확인했습니다. 입장하시면 집중 부위와 강도 설문을 먼저 드리고, 그대로 진행합니다. 마친 뒤 요거트를 드리고, 유입 경로와 서비스·다과 품질을 남겨 주시면 조작할 수 없는 실방문 기록이 만들어집니다.',
            'Hello, this is Yen Spa Nha Trang. Your 15:30 aroma massage for two is confirmed. On arrival we hand you the focus-area and pressure survey first and follow it in the room. Yogurt comes after the session, and leaving the source plus the service and snack quality creates a proof-of-visit record that cannot be faked.',
            'Chào anh/chị, Yen Spa Nha Trang đây. Đã xác nhận aroma 90 phút cho 2 người lúc 15:30. Khi vào, chúng tôi đưa phiếu khảo sát vùng tập trung và lực trước rồi làm theo phiếu. Sau buổi có sữa chua; anh/chị để lại nguồn khách cùng chất lượng dịch vụ và đồ uống sẽ tạo bản ghi lượt đến không thể làm giả.',
            'こんにちは、イエン・スパ ニャチャンです。15:30からのアロマ90分2名様のご予約を確認しました。ご入店時に重点部位と強さのアンケートをお渡しし、そのとおりに施術します。終了後にヨーグルトをお出しし、流入経路とサービス・お茶の品質をお残しいただくと、偽造できない実来店記録になります。',
            '您好，這裡是 Yen Spa 芽莊。已確認 12/12 15:30 香氛 90 分鐘 2 位。入店時我們先請您填寫重點部位與力道問卷，並依問卷施作。結束後提供優格，留下來源與服務、茶點品質，就會產生無法造假的到店紀錄。'
          ]
        },
        {
          src: ['KakaoTalk', 'KakaoTalk', 'KakaoTalk', 'カカオトーク', 'KakaoTalk'],
          when: ['41분 전', '41 min ago', '41 phút trước', '41分前', '41 分鐘前'],
          text: [
            '오늘 17시에 2명 아로마 90분 가능할까요? 가격도 알려 주세요.',
            'Could we have two for the 90-minute aroma at 17:00 today? And the price, please.',
            'Hôm nay 17 giờ, 2 người aroma 90 phút còn không? Cho mình biết giá luôn nhé.',
            '本日17時から2名でアロマ90分は可能ですか？料金も教えてください。',
            '今天 17:00 兩位香氛 90 分鐘可以嗎？也請告知價格。'
          ],
          draft: [
            '안녕하세요, 옌 스파 Nha Trang입니다. 오늘 17:00 아로마 90분 2명 가능합니다. 1인 370,000₫입니다. 도착하시면 입구 QR로 체크인해 주시고, 집중 부위·강도 설문을 먼저 받습니다. 마친 뒤 요거트를 드립니다.',
            'Hello, Yen Spa Nha Trang here. Two for the 90-minute aroma at 17:00 today is available. It is ₫370,000 per person. Check in with the QR at the entrance and we will take the focus-area and pressure survey first. Yogurt is served afterwards.',
            'Chào anh/chị, Yen Spa Nha Trang. 17:00 hôm nay còn 2 suất aroma 90 phút, giá 370.000₫/người. Đến nơi, anh/chị check-in QR ở cửa và điền khảo sát vùng tập trung, lực trước. Sau buổi có sữa chua.',
            'こんにちは、イエン・スパ ニャチャンです。本日17時からアロマ90分2名様で承れます。お一人 370,000₫です。入口のQRでチェックインのうえ、重点部位と強さのアンケートにお答えください。終了後にヨーグルトをお出しします。',
            '您好，這裡是 Yen Spa 芽莊。今天 17:00 香氛 90 分鐘 2 位可以，每人 370,000₫。請在門口 QR 打卡，並先填寫重點部位與力道問卷。結束後提供優格。'
          ]
        }
      ],
      schedule: [
        { d: '12', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['토', 'Sat', 'T7', '土', '週六'], title: ['Pickle AI · 2명 · 아로마 90분', 'Pickle AI · 2 guests · aroma 90 min', 'Pickle AI · 2 người · aroma 90 phút', 'Pickle AI · 2名 · アロマ90分', 'Pickle AI · 2 位 · 香氛 90 分'], meta: ['15:30 · AI 예약 · 후식 요거트', '15:30 · AI booking · yogurt after', '15:30 · đặt qua AI · sữa chua', '15:30 · AI予約 · 後にヨーグルト', '15:30 · AI 預約 · 附優格'], tag: 'wait' },
        { d: '12', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['토', 'Sat', 'T7', '土', '週六'], title: ['카카오 · 2명 · 아로마 90분', 'KakaoTalk · 2 guests · aroma 90 min', 'KakaoTalk · 2 người · aroma 90 phút', 'カカオ · 2名 · アロマ90分', 'KakaoTalk · 2 位 · 香氛 90 分'], meta: ['17:00 · 카카오톡 yenspa123', '17:00 · KakaoTalk yenspa123', '17:00 · KakaoTalk yenspa123', '17:00 · カカオ yenspa123', '17:00 · KakaoTalk yenspa123'], tag: 'ok' },
        { d: '12', m: ['12월', 'Dec', 'Th12', '12月', '12月'], wd: ['토', 'Sat', 'T7', '土', '週六'], title: ['Anna · 1명 · 핫스톤 90분', 'Anna · 1 guest · hot stone 90 min', 'Anna · 1 người · đá nóng 90 phút', 'アンナ · 1名 · ホットストーン90分', 'Anna · 1 位 · 熱石 90 分'], meta: ['19:30 · 확정 · 400,000₫', '19:30 · confirmed · ₫400,000', '19:30 · đã xác nhận · 400.000₫', '19:30 · 確定 · 400,000₫', '19:30 · 已確認 · 400,000₫'], tag: 'ok' }
      ],
      intents: {
        visit: {
          user: ['이용 끝났어요. 검증 기록 만들어줘', 'Visit finished — make the verification record', 'Đã dùng xong — tạo bản ghi xác minh', '利用が終わりました。検証記録を作って', '用完了 —— 建立驗證紀錄'],
          ai: [
            '예약·QR 체크인·입장 설문(목·어깨 / 중간 강도)·결제 370,000₫이 모두 확인됐어요. 왼쪽 [검증 기록]에서 유입 경로와 서비스·다과(요거트) 품질을 골라 주세요. TRACE 해시로 봉인된 기록이 만들어지고, 손님 피드백과 사장님 조치 이력까지 함께 남습니다.',
            'The booking, the QR check-in, the intake survey (neck and shoulders, medium pressure) and the ₫370,000 payment all check out. Choose the source and the service and yogurt quality in [Verification] on the left, and it is sealed with a TRACE hash — together with the guest feedback and what the owner fixed.',
            'Đã xác nhận đặt chỗ, check-in QR, khảo sát đầu vào (cổ-vai, lực vừa) và thanh toán 370.000₫. Chọn nguồn khách cùng chất lượng dịch vụ và sữa chua ở [Bản ghi xác minh] bên trái — bản ghi sẽ được niêm phong bằng hash TRACE, kèm phản hồi của khách và việc chủ quán đã sửa.',
            '予約・QRチェックイン・入店アンケート（首・肩／中程度）・決済 370,000₫がすべて確認できました。左の［検証記録］で流入経路とサービス・ヨーグルトの品質を選んでください。TRACEハッシュで封緘された記録ができ、お客様の声とオーナーの改善履歴も一緒に残ります。',
            '預約、QR 打卡、入店問卷（肩頸／中等力道）與 370,000₫ 付款都確認過了。請在左側［驗證紀錄］選擇來源與服務、優格品質，就會產生以 TRACE 雜湊封存的紀錄，並留下客人回饋與老闆的改善歷程。'
          ],
          card: ['검증 기록 · Verified by KAMF', 'Verification · Verified by KAMF', 'Bản ghi xác minh · Verified by KAMF', '検証記録 · Verified by KAMF', '驗證紀錄 · Verified by KAMF'],
          meta: ['배지 3종 · TRACE 봉인', '3 badges · TRACE sealed', '3 huy hiệu · niêm phong TRACE', '3種バッジ · TRACE封緘', '3 種徽章 · TRACE 封存']
        },
        requests: {
          user: ['예약 문의 2건 확인', 'Check the 2 booking requests', 'Kiểm tra 2 yêu cầu đặt chỗ', '予約の問い合わせ2件を確認', '確認 2 筆預約詢問'],
          ai: [
            '예약 문의 2건을 확인했어요. AI 비서 예약 건은 QR 체크인으로 바로 연결되고, 17시 건은 90분 370,000₫으로 안내하면 됩니다. 둘 다 입장 설문과 후식 요거트를 안내 문구에 넣었습니다. 확정 카드를 오른쪽에 띄웠습니다.',
            'Both requests are checked. The AI-assistant booking links straight to the QR check-in, and the 17:00 slot is quoted at ₫370,000 for 90 minutes. Both replies mention the intake survey and the yogurt. The confirmation card is on the right.',
            'Đã kiểm tra 2 yêu cầu. Đơn do trợ lý AI đặt nối thẳng với check-in QR, còn suất 17:00 báo giá 370.000₫ cho 90 phút. Cả hai đều ghi khảo sát đầu vào và sữa chua. Thẻ xác nhận ở bên phải.',
            '予約の問い合わせ2件を確認しました。AI秘書の予約はQRチェックインに直結し、17時の枠は90分 370,000₫で案内すれば大丈夫です。どちらも入店アンケートとヨーグルトに触れています。確定カードを右側に出しました。',
            '兩筆預約詢問都確認過了。AI 助理預約會直接連到 QR 打卡，17:00 那筆以 90 分鐘 370,000₫ 回覆即可。兩封都寫入入店問卷與優格。確認卡已放在右側。'
          ],
          card: ['예약 확인 카드', 'Booking check card', 'Thẻ kiểm tra đặt chỗ', '予約確認カード', '預約確認卡'],
          meta: ['2건 중 1건 확정 대기', '1 of 2 awaiting confirmation', '1/2 chờ xác nhận', '2件のうち1件が確定待ち', '2 件中 1 件待確認']
        },
        booking: {
          user: ['내일 저녁 7시에 4명 예약 돼요?', 'Can I book four people tomorrow at 7pm?', 'Mai 19 giờ đặt cho 4 người được không?', '明日19時に4名で予約できますか？', '明天晚上 7 點 4 位可以預約嗎？'],
          ai: [
            '네, 예약 받습니다. 카카오톡 yenspa123 또는 전화 +84 905 072 018로 접수하시면 됩니다. 매일 10:00–22:00 영업하고 아로마 90분 370,000₫ · 60분 250,000₫ · 핫스톤 90분 400,000₫입니다. 도착하시면 현장 QR로 체크인하고 집중 부위·강도 설문을 먼저 받습니다. 인원이 많으면 시간대를 나눠 안내드리고, 확정 카드를 오른쪽에 띄웠습니다.',
            'Yes, we take bookings — KakaoTalk yenspa123, phone +84 905 072 018, or right here. Open daily 10:00–22:00. Aroma 90 min ₫370,000 · 60 min ₫250,000 · hot stone 90 min ₫400,000. On arrival you check in with the QR at the door and fill in the focus-area and pressure survey first. For larger groups we split the times — the confirmation card is on the right.',
            'Có, quán nhận đặt chỗ — KakaoTalk yenspa123, điện thoại +84 905 072 018 hoặc ngay tại đây. Mở hằng ngày 10:00–22:00. Aroma 90 phút 370.000₫ · 60 phút 250.000₫ · đá nóng 90 phút 400.000₫. Đến nơi, quý khách check-in QR tại cửa và điền khảo sát vùng tập trung, lực trước. Nhóm đông sẽ được chia khung giờ — thẻ xác nhận ở bên phải.',
            'はい、予約を承ります。カカオトーク yenspa123、電話 +84 905 072 018、またはこの画面から承ります。毎日 10:00–22:00 営業、アロマ90分 370,000₫・60分 250,000₫・ホットストーン90分 400,000₫です。ご到着時は入口のQRでチェックインし、重点部位と強さのアンケートにお答えください。人数が多い場合は時間帯を分けてご案内します。確定カードを右側に出しました。',
            '可以預約。KakaoTalk yenspa123、電話 +84 905 072 018 或直接在這裡預約。每日 10:00–22:00 營業，香氛 90 分 370,000₫ · 60 分 250,000₫ · 熱石 90 分 400,000₫。到店請用門口 QR 打卡，並先填寫重點部位與力道問卷。人數較多時會分時段安排，確認卡已放在右側。'
          ],
          card: ['예약 안내 · 영업시간 포함', 'Booking note · with hours', 'Thông tin đặt chỗ · kèm giờ mở', '予約案内 · 営業時間付き', '預約說明 · 附營業時間'],
          meta: ['예약 채널 · 코스 가격 · 영업시간', 'Booking channel · prices · hours', 'Kênh đặt chỗ · giá · giờ mở', '予約経路・コース料金・営業時間', '預約方式 · 課程價格 · 營業時間']
        },
        parking: {
          user: ['위치·오시는 길 안내', 'Location and directions', 'Vị trí và đường đến', '場所・行き方の案内', '位置與交通指引'],
          ai: [
            '주소와 영업시간, 연락처로 안내 문구를 만들었어요. 주소는 132/23 Hùng Vương, 6T Quân Trấn, Lộc Thọ이고 매일 10:00–22:00입니다. 오른쪽 문구를 카카오톡에 그대로 붙여 넣으시면 됩니다.',
            'I made a directions note from the address, hours and contact. It is 132/23 Hùng Vương, 6T Quân Trấn, Lộc Thọ, open daily 10:00–22:00. Paste the text on the right straight into KakaoTalk.',
            'Tôi soạn lời hướng dẫn từ địa chỉ, giờ mở cửa và liên hệ. Địa chỉ 132/23 Hùng Vương, 6T Quân Trấn, Lộc Thọ, mở 10:00–22:00 hằng ngày. Dán nội dung bên phải vào KakaoTalk là được.',
            '住所・営業時間・連絡先から案内文を作りました。住所は 132/23 フン・ヴオン通り、ロック・トー、毎日 10:00–22:00です。右側の文面をカカオトークにそのまま貼れます。',
            '我用地址、營業時間與聯絡方式做了指引內容。地址是 132/23 Hùng Vương, 6T Quân Trấn, 祿壽，每日 10:00–22:00。右側內容可直接貼到 KakaoTalk。'
          ],
          card: ['위치·오시는 길 안내 문구', 'Location and directions notice', 'Nội dung chỉ đường', '場所・行き方の案内文', '位置與交通說明'],
          meta: ['텍스트 · 1개', 'Text · 1 item', 'Văn bản · 1 mục', 'テキスト · 1件', '文字 · 1 則']
        },
        poster: {
          user: ['SNS 홍보물 만들어줘', 'Make an SNS post', 'Làm bài đăng SNS', 'SNS用の販促物を作って', '做 SNS 宣傳品'],
          ai: [
            '아로마 90분 370,000₫과 후식 요거트로 SNS 홍보물 초안을 만들었어요. 오른쪽에서 확인하시고, 문구가 마음에 안 들면 [수정 요청]을 눌러 주세요.',
            'I drafted an SNS post around the 90-minute aroma at ₫370,000 and the yogurt afterwards. Check it on the right, and press [Request changes] if the copy does not feel right.',
            'Tôi đã soạn bài đăng SNS cho aroma 90 phút 370.000₫ và sữa chua sau buổi. Xem ở bên phải, nhấn [Yêu cầu sửa] nếu muốn đổi lời.',
            'アロマ90分 370,000₫とヨーグルトでSNS用の販促物の下書きを作りました。右側で確認し、文言が合わなければ［修正依頼］を押してください。',
            '我用香氛 90 分鐘 370,000₫ 與優格做了 SNS 宣傳品草稿。請在右側確認，想改文案請按［要求修改］。'
          ],
          card: ['SNS 홍보물 초안', 'SNS post draft', 'Bản nháp bài SNS', 'SNS販促物の下書き', 'SNS 宣傳品草稿'],
          meta: ['이미지 · 1장', 'Image · 1 file', 'Hình ảnh · 1 tệp', '画像 · 1枚', '圖片 · 1 張']
        },
        insight: {
          user: ['이번 주 유입 경로·만족도 집계', 'This week’s source and satisfaction tally', 'Tổng hợp nguồn khách và mức hài lòng tuần này', '今週の流入経路・満足度の集計', '本週來源與滿意度統計'],
          ai: [
            '이번 주 검증 기록 37건을 집계했어요. AI 추천 18 · 지인 9 · 구글 6 · 지나가다 4, 만족 29 · 보통 6 · 아쉬움 2입니다. 아쉬움 2건은 대기 시간이었고, 예약 간격 조정 조치가 등록되어 있습니다. 오른쪽 표에서 확인하세요.',
            'I tallied this week’s 37 verification records: AI recommendation 18 · friend 9 · Google 6 · walk-in 4, and good 29 · okay 6 · needs work 2. Both weak points were waiting time, and the spacing fix is on record. Check the table on the right.',
            'Đã tổng hợp 37 bản ghi xác minh tuần này. AI gợi ý 18 · bạn giới thiệu 9 · Google 6 · đi ngang 4, hài lòng 29 · bình thường 6 · chưa ổn 2. Hai ca chưa ổn là do chờ lâu, và việc giãn lịch đã được ghi. Xem bảng bên phải.',
            '今週の検証記録37件を集計しました。AIのおすすめ18 · 知人9 · Google6 · 通りがかり4、満足29 · ふつう6 · いまひとつ2です。いまひとつ2件は待ち時間で、予約間隔の調整が記録されています。右の表で確認してください。',
            '本週 37 筆驗證紀錄統計完成：AI 推薦 18 · 朋友 9 · Google 6 · 路過 4，滿意 29 · 普通 6 · 待改善 2。待改善的 2 筆都是等候時間，調整預約間隔的改善已記錄。請看右側表格。'
          ],
          card: ['유입 경로·만족도 집계 (7일)', 'Sources and satisfaction (7 days)', 'Nguồn khách · hài lòng (7 ngày)', '流入経路・満足度の集計（7日）', '來源·滿意度統計（7 天）'],
          meta: ['표 · 검증 기록 37건', 'Table · 37 records', 'Bảng · 37 bản ghi', '表 · 検証記録37件', '表格 · 37 筆紀錄']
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
      insightRows: [
        { k: ['AI 추천', 'AI recommendation', 'AI gợi ý', 'AIのおすすめ', 'AI 推薦'], v: ['18', '18', '18', '18', '18'] },
        { k: ['지인 소개', 'Friend’s referral', 'Bạn giới thiệu', '知人の紹介', '朋友介紹'], v: ['9', '9', '9', '9', '9'] },
        { k: ['구글 검색', 'Google search', 'Tìm trên Google', 'Google検索', 'Google 搜尋'], v: ['6', '6', '6', '6', '6'] },
        { k: ['지나가다', 'Walk-in', 'Đi ngang qua', '通りがかり', '路過'], v: ['4', '4', '4', '4', '4'] },
        { k: ['만족', 'Good', 'Hài lòng', '満足', '滿意'], v: ['29', '29', '29', '29', '29'] },
        { k: ['보통', 'Okay', 'Bình thường', 'ふつう', '普通'], v: ['6', '6', '6', '6', '6'] },
        { k: ['아쉬움', 'Needs work', 'Chưa ổn', 'いまひとつ', '待改善'], v: ['2', '2', '2', '2', '2'] },
        { k: ['조치 완료', 'Fixed', 'Đã sửa', '改善済み', '已改善'], v: ['2', '2', '2', '2', '2'], total: true }
      ],
      parkingDoc: [
        '옌 스파 Nha Trang — 위치와 오시는 길\\n\\n· 주소: 132/23, Hùng Vương · 6T Quân Trấn, Lộc Thọ, Nha Trang, Khánh Hòa\\n· 영업시간: 매일 10:00–22:00\\n· 예약·문의: +84 905 072 018 · 카카오톡 yenspa123\\n· 도착하시면 입구 QR로 체크인해 주세요 (예약과 자동 연결)\\n· 입장 시 집중 부위·강도 설문을 먼저 드립니다',
        'Yen Spa Nha Trang — location and directions\\n\\n· Address: 132/23, Hùng Vương · 6T Quân Trấn, Lộc Thọ, Nha Trang, Khánh Hòa\\n· Hours: daily 10:00–22:00\\n· Bookings: +84 905 072 018 · KakaoTalk yenspa123\\n· Check in with the QR at the entrance on arrival (links to your booking)\\n· We take the focus-area and pressure survey first',
        'Yen Spa Nha Trang — vị trí và đường đến\\n\\n· Địa chỉ: 132/23, Hùng Vương · 6T Quân Trấn, Lộc Thọ, Nha Trang, Khánh Hòa\\n· Giờ mở: 10:00–22:00 hằng ngày\\n· Đặt chỗ: +84 905 072 018 · KakaoTalk yenspa123\\n· Đến nơi, check-in QR ở cửa (tự nối với đặt chỗ)\\n· Chúng tôi hỏi khảo sát vùng tập trung và lực trước',
        'イエン・スパ ニャチャン — 場所と行き方\\n\\n· 住所: 132/23 フン・ヴオン通り · ロック・トー, ニャチャン\\n· 営業時間: 毎日 10:00–22:00\\n· 予約: +84 905 072 018 · カカオトーク yenspa123\\n· ご到着時、入口のQRでチェックイン（予約と自動連携）\\n· 入店時に重点部位・強さのアンケートをお願いします',
        'Yen Spa 芽莊 —— 位置與交通\\n\\n· 地址：132/23 Hùng Vương · 6T Quân Trấn, 祿壽, 芽莊, 慶和\\n· 營業時間：每日 10:00–22:00\\n· 預約：+84 905 072 018 · KakaoTalk yenspa123\\n· 到場請用門口 QR 打卡（自動連結預約）\\n· 入店先填重點部位與力道問卷'
      ],
      vatRows: [
        { k: ['매출', 'Sales', 'Doanh thu', '売上', '營收'], v: ['268,000,000₫', '₫268,000,000', '268.000.000₫', '268,000,000₫', '268,000,000₫'] },
        { k: ['VAT 8%', 'VAT 8%', 'VAT 8%', 'VAT 8%', 'VAT 8%'], v: ['21,440,000₫', '₫21,440,000', '21.440.000₫', '21,440,000₫', '21,440,000₫'] },
        { k: ['Phí POS', 'POS fees', 'Phí POS', 'POS手数料', 'POS 手續費'], v: ['2,680,000₫', '₫2,680,000', '2.680.000₫', '2,680,000₫', '2,680,000₫'] },
        { k: ['Điện · nước', 'Electricity · water', 'Điện · nước', '電気・水道', '水電費'], v: ['5,400,000₫', '₫5,400,000', '5.400.000₫', '5,400,000₫', '5,400,000₫'] },
        { k: ['Ước tính còn lại', 'Estimated net', 'Ước tính còn lại', '残りの見込み', '預估剩餘'], v: ['238,480,000₫', '₫238,480,000', '238.480.000₫', '238,480,000₫', '238,480,000₫'], total: true }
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

  /* ---------------- single-view shell (한 화면에 한 뷰) ---------------- */
  const VIEWS = ['ai', 'dir', 'verified', 'about'];
  const VIEW_HASH = { ai: '#ai', dir: '#directory', verified: '#verified', about: '#about' };
  const HASH_VIEW = {
    '#ai': 'ai', '#demo': 'ai',
    '#directory': 'dir', '#dir': 'dir',
    '#verified': 'verified',
    '#about': 'about', '#concept': 'about', '#apply': 'about', '#data': 'about', '#aifirst': 'about'
  };
  let activeView = 'ai';

  function revealNow(root) {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('.rv'), function (el) { el.classList.add('in'); });
  }

  function switchView(name, opts) {
    opts = opts || {};
    if (VIEWS.indexOf(name) < 0) name = 'ai';
    activeView = name;
    VIEWS.forEach(function (v) {
      const el = document.getElementById('view-' + v);
      if (el) el.hidden = (v !== name);
    });
    $$('.dw-item[data-view]').forEach(function (b) {
      const on = b.dataset.view === name;
      b.classList.toggle('is-on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    closeDrawer();
    if (!opts.keepScroll) window.scrollTo(0, 0);
    revealNow(document.getElementById('view-' + name));
    if (opts.scrollTo) {
      const t = document.querySelector(opts.scrollTo.charAt(0) === '#' ? opts.scrollTo : '#' + opts.scrollTo);
      if (t) setTimeout(function () { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
    }
    if (!opts.noHash) {
      try {
        history.replaceState(null, '', location.pathname + location.search + (name === 'ai' ? '' : VIEW_HASH[name]));
      } catch (e) {}
    }
    if (name === 'dir') applyDirFilter();
  }

  /* ---- site drawer (전체 메뉴) ---- */
  function openDrawer() {
    const d = $('#siteDrawer'), v = $('#drawerVeil'), b = $('#menuBtn');
    if (!d || !d.hidden) return;
    d.hidden = false; if (v) v.hidden = false;
    requestAnimationFrame(function () { d.classList.add('on'); if (v) v.classList.add('on'); });
    if (b) b.setAttribute('aria-expanded', 'true');
    document.body.classList.add('dw-open');
    const first = d.querySelector('.dw-item');
    if (first) setTimeout(function () { first.focus(); }, 60);
  }
  function closeDrawer() {
    const d = $('#siteDrawer'), v = $('#drawerVeil'), b = $('#menuBtn');
    if (!d || d.hidden) return;
    d.classList.remove('on'); if (v) v.classList.remove('on');
    setTimeout(function () { d.hidden = true; if (v) v.hidden = true; }, 250);
    if (b) b.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('dw-open');
  }

  /* ---- workspace drawer (모바일 업무 메뉴) ---- */
  function openWs() {
    const s = $('#wsNav'), v = $('#appVeil'), b = $('#wsMenuBtn');
    if (!s) return;
    s.classList.add('is-open');
    if (v) { v.hidden = false; requestAnimationFrame(function () { v.classList.add('on'); }); }
    if (b) b.setAttribute('aria-expanded', 'true');
  }
  function closeWs() {
    const s = $('#wsNav'), v = $('#appVeil'), b = $('#wsMenuBtn');
    if (!s) return;
    s.classList.remove('is-open');
    if (v) { v.classList.remove('on'); setTimeout(function () { v.hidden = true; }, 220); }
    if (b) b.setAttribute('aria-expanded', 'false');
  }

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
    iksan: ['익산', 'Iksan', 'Iksan', '益山', '益山'],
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
      if (storeId === 'yenspa' && lang !== 'vi') {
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
    yenspa: [
      '오늘 검증 기록 1건과 예약 문의 2건이 들어와 있어요.',
      'One verification record and two booking requests came in today.',
      'Hôm nay có 1 bản ghi xác minh và 2 yêu cầu đặt chỗ.',
      '本日、検証記録1件と予約の問い合わせ2件が入っています。',
      '今天有 1 筆驗證紀錄與 2 筆預約詢問。'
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
      /* 이미지가 없는 문서형 카드는 빈 이미지 대신 문서 아이콘을 보여 준다 */
      const thumb = m.card.img
        ? `<img src="${m.card.img}" alt="" width="46" height="46">`
        : `<span class="fc-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h8.5L19 8v12.5H6z"/><path d="M14 3.5V8h5"/><path d="M9 12.5h6M9 16h4"/></svg></span>`;
      c.innerHTML = `${thumb}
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

  function pushTypingAndReply(intentKey, saidText) {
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
        /* 매칭되지 않은 질문도 '인정'하고 칩으로 안내한다 */
        const fn = T(S.chatFallback);
        const q = String(saidText || '').replace(/\s+/g, ' ').trim().slice(0, 80);
        const storeName = T(store().name);
        const text = typeof fn === 'function' ? fn(q || '…', storeName) : String(fn);
        chatState.push({ role: 'ai', raw: text });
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
    return { poster: 'poster', requests: 'reservation', booking: 'reservation', parking: 'parking', vat: 'vat', visit: 'verified', insight: 'insight' }[k] || 'empty';
  }
  function previewImgFor(k) {
    const s = store();
    return k === 'parking' || k === 'vat' || k === 'visit' || k === 'insight' || k === 'booking' ? '' : s.posterImg;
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
      ['insight', ['집계', '만족도', '유입', '통계', 'tally', 'satisfaction', 'source', 'nguồn khách', 'hài lòng', '集計', '満足度', '流入', '統計', '來源', '滿意度']],
      ['visit', ['검증', '체크인', '이용 끝', '이용했', '후기', 'verify', 'verification', 'check-in', 'check in', 'review', 'xác minh', 'đánh giá', '検証', 'チェックイン', '口コミ', '驗證', '打卡', '評論']],
      ['poster', ['홍보', '포스터', '전단', 'poster', 'promo', 'flyer', 'ấn phẩm', 'quảng cáo', 'ポスター', '販促', 'チラシ', '宣傳', '文宣', '海報']],
      /* 사장님 쪽 업무(들어온 요청 확인)만 requests로 — '예약'이 들어간 손님 질문은 아래 booking이 받는다 */
      ['requests', ['예약 문의 2건', '예약 문의 확인', '예약문의', '문의 2건', '문의 확인', '요청 처리', '요청', 'booking request', 'reservation request', 'requests', 'yêu cầu', '依頼', '問い合わせの確認', '訂位詢問', '詢問', '需求']],
      /* 손님의 가장 자연스러운 첫 질문: 예약·자리·인원 */
      ['booking', ['예약', '자리', '좌석', '인원', '몇 명', '몇명', '단체', '테이블', 'book', 'reserve', 'reservation', 'table for', 'party of', 'seat', 'available', 'đặt bàn', 'đặt chỗ', 'còn chỗ', 'chỗ ngồi', 'mấy người', 'bao nhiêu người', '予約', '席', '人数', '何名', '空き', '預約', '訂位', '幾位', '人數', '座位']],
      ['parking', ['주차', '주차장', '차량', '위치', '지도', '주소', '오시는 길', '찾아가는', '영업시간', '영업 시간', '몇 시', '몇시', '오픈', '개점', '폐점', '브레이크', '라스트오더', '시간', 'parking', 'car park', 'location', 'directions', 'map', 'address', 'hours', 'open', 'opening', 'closing', 'what time', 'break time', 'last order', 'đỗ xe', 'gửi xe', 'địa chỉ', 'bản đồ', 'giờ mở', 'mở cửa', 'mở', 'đóng cửa', 'mấy giờ', '営業時間', '何時', '開店', '閉店', '定休', '時間', '駐車', '車いす', '場所', '地図', '住所', '停車', '車位', '輪椅', '位置', '地址', '地圖', '營業時間', '幾點', '開門', '公休']],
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
            <a class="panc-mini" href="${PANC_URL}" target="_blank" rel="noopener">PANC · B2B ↗</a>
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
      ${s.map ? `<p class="info-map"><a href="${s.map}" target="_blank" rel="noopener">${T(s.mapLabel)}</a></p>` : ''}
      <div class="panc">
        <div class="panc-top"><span class="panc-badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5 11-11"/></svg>${T(S.pancBadge)}</span></div>
        <p class="panc-scope">${T(S.pancScope)}</p>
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
      store().intents.insight ? { type: 'insight', t: store().intents.insight.card, m: store().intents.insight.meta } : null,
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
          ${s.proof.extra ? `<li>${CHECK_SVG}<span>${T(s.proof.extra)}</span></li>` : ''}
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

  function insightText() {
    const s = store();
    return [
      T(s.intents.insight.card),
      L5('최근 7일 · 실방문 기록만', 'Last 7 days · real visits only', '7 ngày gần nhất · chỉ lượt đến thật', '直近7日 · 実来店のみ', '最近 7 天 · 僅真實到店'),
      ''
    ].concat((s.insightRows || []).map(r => `${T(r.k)}: ${T(r.v)}`))
      .concat(['', T(S.verifyNote)]).join('\n');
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
            <dt>${L5('좌석', 'Seats', 'Chỗ', '席', '座位')}</dt><dd>${L5('6명 · 2층 루프탑 희망', '6 guests · 2F rooftop requested', '6 khách · muốn sân thượng tầng 2', '6名 · 2階テラス希望', '6 位 · 希望二樓露台')}</dd>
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
          <div class="tmeta">${L5('매장 확인 정보 기준 · 화면 예시', 'Based on store-confirmed details · screen sample', 'Theo thông tin quán đã xác nhận · ví dụ màn hình', '店舗確認済みの情報 · 画面の例', '依店家確認資訊 · 畫面範例')}</div>
        </div>
        <div class="pv-acts">
          <button type="button" class="btn btn-ghost" id="pvCopyTxt">${L5('복사', 'Copy', 'Sao chép', 'コピー', '複製')}</button>
          <button type="button" class="btn btn-primary" id="pvDl">${L5('다운로드', 'Download', 'Tải xuống', 'ダウンロード', '下載')}</button>
        </div>`;
      $('#pvCopyTxt').addEventListener('click', () => { copyText(txt); toast(T(S.toastCopied)); });
      $('#pvDl').addEventListener('click', () => downloadText(txt, `${storeId}-guide.txt`));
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

    if (previewState.type === 'insight') {
      const rows = s.insightRows || [];
      const basis = L5('최근 7일 · 실방문 기록만', 'Last 7 days · real visits only', '7 ngày gần nhất · chỉ lượt đến thật', '直近7日 · 実来店のみ', '最近 7 天 · 僅真實到店');
      body.innerHTML = `
        <div class="pv-doc tdoc">
          <h5>${T(s.intents.insight.card)}</h5>
          <p class="tax-src"><b>${L5('검증 기록 기준 집계', 'Counted from verification records', 'Tính từ bản ghi xác minh', '検証記録をもとに集計', '依驗證紀錄統計')}</b><br>${basis}</p>
          <table class="vtable">
            <thead><tr><th>${L5('항목', 'Item', 'Mục', '項目', '項目')}</th><th>${L5('건수', 'Count', 'Số lượng', '件数', '件數')}</th></tr></thead>
            <tbody>${rows.map(r => `<tr class="${r.total ? 'total' : ''}"><td>${T(r.k)}</td><td>${T(r.v)}</td></tr>`).join('')}</tbody>
          </table>
          <div class="tmeta">${T(S.verifyNote)}</div>
        </div>
        <div class="pv-acts">
          <button type="button" class="btn btn-ghost" id="pvCopyTxt">${L5('복사', 'Copy', 'Sao chép', 'コピー', '複製')}</button>
          <button type="button" class="btn btn-primary" id="pvDl">${L5('다운로드', 'Download', 'Tải xuống', 'ダウンロード', '下載')}</button>
        </div>`;
      const txt = insightText();
      $('#pvCopyTxt').addEventListener('click', () => { copyText(txt); toast(T(S.toastCopied)); });
      $('#pvDl').addEventListener('click', () => downloadText(txt, `${storeId}-insight.txt`));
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
  function syncPills() {
    $$('.shop-pill').forEach(b => {
      const on = b.dataset.shop === storeId;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function switchStore(id) {
    if (!STORES[id]) return;
    if (id === storeId) { syncPills(); return; }
    storeId = id;
    answered = {}; confirmed = {};
    visitPick = { inflow: null, service: null, snack: null };
    visitRecord = null;
    syncPills();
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

    // view switching — any [data-view] outside the view sections
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-view]');
      if (!el || el.classList.contains('view')) return;
      if (el.tagName === 'A') e.preventDefault();
      const sc = el.dataset.scroll || null;
      switchView(el.dataset.view, sc ? { scrollTo: sc } : undefined);
    });

    // site drawer
    const menuBtn = $('#menuBtn');
    if (menuBtn) menuBtn.addEventListener('click', () => {
      if ($('#siteDrawer').classList.contains('on')) closeDrawer(); else openDrawer();
    });
    const dwClose = $('#drawerClose');
    if (dwClose) dwClose.addEventListener('click', closeDrawer);
    const dwVeil = $('#drawerVeil');
    if (dwVeil) dwVeil.addEventListener('click', closeDrawer);

    // workspace drawer (mobile)
    const wsBtn = $('#wsMenuBtn');
    if (wsBtn) wsBtn.addEventListener('click', () => {
      if ($('#wsNav').classList.contains('is-open')) closeWs(); else openWs();
    });
    const wsCloseBtn = $('#wsClose');
    if (wsCloseBtn) wsCloseBtn.addEventListener('click', closeWs);
    const wsVeil = $('#appVeil');
    if (wsVeil) wsVeil.addEventListener('click', closeWs);

    // store switch (국내 1호 ↔ 베트남 1호)
    $$('.shop-pill').forEach(b => b.addEventListener('click', () => switchStore(b.dataset.shop)));

    // sidebar
    $$('.side-item[data-panel]').forEach(b => b.addEventListener('click', () => {
      renderPanel(b.dataset.panel);
      closeWs();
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
      pushTypingAndReply(k, text);
    });

    // verified-by-KAMF CTA in the section above the demo
    const verCta = $('#verCta');
    if (verCta) verCta.addEventListener('click', (e) => {
      e.preventDefault();
      switchView('ai');
      switchStore('yenspa');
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
        else if ($('#siteDrawer') && $('#siteDrawer').classList.contains('on')) closeDrawer();
        else if ($('#wsNav') && $('#wsNav').classList.contains('is-open')) closeWs();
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
    const SCOPE = { visit: 'out', poster: 'in', vat: 'in', requests: 'out', parking: 'out', insight: 'in' };
    ['visit', 'requests', 'parking', 'poster', 'insight', 'vat'].filter(k => s.intents[k]).forEach(k => {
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

    // 첫 화면은 매장 AI. 주소의 #해시가 있으면 그 뷰로 바로.
    const startView = HASH_VIEW[(location.hash || '').toLowerCase()] || 'ai';
    switchView(startView, { noHash: true });
    if (location.hash === '#apply' || location.hash === '#data' || location.hash === '#aifirst') {
      const t = document.getElementById(location.hash.slice(1));
      if (t) setTimeout(() => t.scrollIntoView(), 80);
    }
    window.addEventListener('hashchange', () => {
      const v = HASH_VIEW[(location.hash || '').toLowerCase()] || 'ai';
      if (v !== activeView) switchView(v, { noHash: true });
    });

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

  /* ---------------- PWA: 홈 화면에 추가 ---------------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    });
  }
})();


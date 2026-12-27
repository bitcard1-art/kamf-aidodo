/* ============================================================
   kamf.aidodo.kr — demo, directory, consent, RFQ form
   language index: 0 = KO, 1 = EN, 2 = VI, 3 = JA, 4 = ZH(繁)
   ============================================================ */
(function () {
  'use strict';

  /* 통합 로그인(SSO) 후 곧바로 KAMF 사장님 관리 화면(?mode=owner)으로 복귀하는 주소 */
  const KAMF_OWNER_URL = 'https://kamf.aidodo.kr/?mode=owner';
  /* 모든 사이트 공통 로그인 링크 패턴 — account/?site=kamf&next=<복귀주소>&lang=<현재언어> (2026-12-19) */
  function kamfAccountUrl(next) {
    var l = 'ko';
    try { if (typeof lang === 'string' && lang) l = lang; } catch (e) {}
    return 'https://cloud.aidodo.kr/account/?site=kamf&next=' + encodeURIComponent(next || KAMF_OWNER_URL) +
      '&lang=' + encodeURIComponent(l);
  }
  const KAMF_LOGIN_URL = kamfAccountUrl(KAMF_OWNER_URL);

  /* ── 비핵심 스크립트 지연 로더 (2026-12-21 첫 화면 경량화) ──
     손님 첫 화면에는 쓰지 않는 사장님·QR·복지 모듈(약 600KB)은 index.html 에서 빼고,
     해당 화면·버튼을 열 때 그때 받는다. 이미 로드돼 있으면 즉시 resolve. */
  const KAMF_LAZY_SCRIPTS = {
    qrcode: { src: 'assets/qrcode.min.js?v=20261221perf1', ok: function () { return typeof window.qrcode === 'function'; } },
    jsqr: { src: 'assets/jsqr.min.js?v=20261221perf1', ok: function () { return typeof window.jsQR === 'function'; } },
    'pay-welfare': { src: 'assets/pay-welfare.js?v=20261222terms1', ok: function () { return !!window.KAMF_PAY_WELFARE; } },
    flywheel: { src: 'assets/flywheel.js?v=20261222qrfix1', deps: ['qrcode'], ok: function () { return !!window.KAMF_FLYWHEEL; } },
    'owner-area': { src: 'assets/owner-area.js?v=20261226mapfix1', ok: function () { return !!window.KAMF_OWNER_AREA; } },
    'owner-crm': { src: 'assets/owner-crm.js?v=20261221perf1', deps: ['qrcode', 'flywheel'], ok: function () { return !!window.KAMF_OWNER_CRM; } },
    'dw-owner': { src: 'assets/dw-owner.js?v=20261227dwowner1', ok: function () { return !!window.KAMF_DW_OWNER; } }
  };
  const kamfLazyPending = {};
  function kamfEnsureScript(name) {
    const d = KAMF_LAZY_SCRIPTS[name];
    if (!d) return Promise.resolve();
    if (d.ok()) return Promise.resolve();
    if (kamfLazyPending[name]) return kamfLazyPending[name];
    const deps = (d.deps || []).map(kamfEnsureScript);
    kamfLazyPending[name] = Promise.all(deps).then(function () {
      if (d.ok()) return;
      return new Promise(function (resolve) {
        const s = document.createElement('script');
        s.src = d.src;
        s.async = false;
        s.setAttribute('data-kamf-lazy', name);
        s.onload = function () { resolve(); };
        s.onerror = function () { delete kamfLazyPending[name]; resolve(); };
        document.head.appendChild(s);
      });
    });
    return kamfLazyPending[name];
  }
  /* 검증용 훅 — 비핵심 스크립트 지연 로딩 상태 확인(화면에는 영향 없음) */
  try { window.KAMF_ENSURE_SCRIPT = kamfEnsureScript; } catch (e) {}
  const KAMF_LOADING_TEXT = function () { return L5('불러오는 중…', 'Loading…', 'Đang tải…', '読み込み中…', '載入中…'); };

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
      (n) => `${n} · 접수가 완료되었습니다.`,
      (n) => `${n} · received.`,
      (n) => `${n} · đã tiếp nhận.`,
      (n) => `${n} · 受け付けました。`,
      (n) => `${n} · 已受理。`
    ],
    toastNeedOwner: [
      '사장님 본인 확인을 먼저 해 주세요.',
      'Please confirm you are the owner first.',
      'Vui lòng xác nhận bạn là chủ quán trước.',
      'まずオーナー本人であることを確認してください。',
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
      '접수 요청을 보냈습니다. 입력하신 이메일로 확인 메일이 오면 접수된 것입니다. 메일이 오지 않으면 godori@aidodo.kr 로 알려 주세요.',
      'Your request has been sent. If a confirmation email reaches you, it is registered. If not, please tell us at godori@aidodo.kr.',
      'Yêu cầu đã được gửi. Nếu bạn nhận được email xác nhận là đã tiếp nhận. Nếu không, xin báo godori@aidodo.kr.',
      '受付リクエストを送信しました。ご入力のメールアドレスに確認メールが届けば受理されています。届かない場合は godori@aidodo.kr までお知らせください。',
      '已送出受理請求。若您填寫的信箱收到確認信，即代表已受理。若未收到，請來信 godori@aidodo.kr。'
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
    openCard: ['AI 비서 명함으로 사장님 직통 창구 열기', 'Open the owner-direct line (AI assistant card)', 'Mở kênh trực tiếp chủ quán (danh thiếp trợ lý AI)', 'AI秘書名刺でオーナー直通窓口を開く', '以 AI 助理名片開啟老闆直通窗口'],
    pancDemoNote: [
      '연동 예시 — KAMF 담당 본부장(배은영)의 AI 비서 명함으로 열립니다. 손님 예약은 KAMF가 처리하고, 이 자리는 여행사·에이전시·B2B 제휴 사전 협상용 직통 창구입니다.',
      'Linked example — this opens the real AI assistant card of the KAMF head of division (Eunyoung Bae). Guest bookings stay with KAMF; this slot is the direct line for advance negotiation with travel agencies and B2B partners.',
      'Ví dụ liên kết — mở danh thiếp trợ lý AI thật của trưởng bộ phận KAMF (Eunyoung Bae). Đặt chỗ của khách do KAMF xử lý; đây là kênh trực tiếp để đàm phán trước với đại lý du lịch và đối tác B2B.',
      '連携の例 — KAMF担当本部長（ペ・ウンヨン）のAI秘書名刺が開きます。お客様の予約はKAMFが処理し、この場所は旅行代理店・B2B提携の事前交渉用の直通窓口です。',
      '連結範例 —— 會開啟 KAMF 負責本部長（裵恩英）的 AI 助理名片。客人預約由 KAMF 處理，這裡是與旅行社、B2B 合作事前協商用的直通窗口。'
    ],
    pancBadge: ['AI 비서 명함 · 사장님 직통', 'AI assistant card · owner direct', 'Danh thiếp trợ lý AI · trực tiếp chủ quán', 'AI秘書名刺・オーナー直通', 'AI 助理名片 · 老闆直通'],
    pancScope: [
      '손님 예약·검증은 KAMF · 여행사·에이전시·B2B 제휴는 AI 비서 명함',
      'Guest bookings and verification stay with KAMF · agencies and B2B go to the AI assistant card',
      'Đặt chỗ và xác minh của khách thuộc KAMF · đại lý và B2B thuộc danh thiếp trợ lý AI',
      'お客様の予約・検証はKAMF · 旅行代理店・B2B提携はAI秘書名刺',
      '客人預約與驗證由 KAMF · 旅行社與 B2B 由 AI 助理名片'
    ],
    pancTitle: ['사장님 직통 창구', 'Owner-direct line', 'Kênh trực tiếp chủ quán', 'オーナー直通窓口', '老闆直通窗口'],    pancHint: [
      '단체 예약·제휴 문의가 오면 AI가 답변에서 사장님 AI 비서 명함으로 바로 연결합니다.',
      'When a group booking or partnership enquiry arrives, the AI links the owner’s AI assistant card right from the reply.',
      'Khi có đặt bàn đoàn hoặc lời mời hợp tác, AI nối thẳng tới danh thiếp trợ lý AI của chủ quán ngay trong câu trả lời.',
      '団体予約や提携の問い合わせが来ると、AIが返信からオーナーのAI秘書名刺へ直接つなぎます。',
      '有團體訂位或合作洽詢時，AI 會在回覆中直接連到老闆的 AI 助理名片。'
    ],
    sqlPlaceholder: ['—', '—', '—', '—', '—'],

    /* ---- Verified by KAMF: guest check-in flow ---- */
    paneVisitTitle: ['검증 기록 · TRACE', 'Verification · TRACE', 'Bản ghi xác minh · TRACE', '検証記録 · TRACE', '驗證紀錄 · TRACE'],
    paneVisitSub: [
      '손님이 식사·이용을 마치고 나가면, 매장 AI 매니저가 손님 측 AI 비서(피클·카카오 AI·ChatGPT 등)에게 자동으로 연락해 유입 경로와 만족도를 받아 적고, AI끼리 합의한 검증 기록을 TRACE에 자동으로 남깁니다.',
      'When a guest finishes and leaves, the store AI manager messages the guest’s own AI assistant (Pickle, Kakao AI, ChatGPT and others) to collect how they found the store and how satisfied they were, then files what the two assistants agree on into TRACE automatically.',
      'Khi khách dùng xong và rời đi, AI của quán tự liên hệ trợ lý AI của khách (Pickle, Kakao AI, ChatGPT…) để ghi lại nguồn khách và mức độ hài lòng, rồi tự động lưu bản ghi hai AI đã thống nhất vào TRACE.',
      'お客様が食事・利用を終えて店を出ると、店舗AIがお客様側のAI秘書（Pickle・Kakao AI・ChatGPTなど）に自動で連絡し、流入経路と満足度を受け取って記録し、AIどうしで合意した検証記録をTRACEに自動で残します。',
      '客人用餐、使用結束離店後，店家 AI 會自動聯絡客人自己的 AI 助理（Pickle、Kakao AI、ChatGPT 等），接收並記下來源與滿意度，把兩個 AI 議定的驗證紀錄自動寫進 TRACE。'
    ],

    /* ---- AI-to-AI 자동 기록 수신 ---- */
    ai2aiHead: ['🤖 AI 비서 간 자동 기록 수신 (AI-to-AI)', '🤖 Automatic record collection between AI assistants (AI-to-AI)', '🤖 Trợ lý AI tự động thu thập bản ghi (AI-to-AI)', '🤖 AI秘書どうしの自動記録収集（AI-to-AI）', '🤖 AI 助理之間自動接收紀錄（AI-to-AI）'],
    ai2aiStateReady: ['대기', 'standby', 'chờ', '待機', '待機'],
    ai2aiStateLive: ['교신 중', 'in session', 'đang kết nối', '交信中', '通訊中'],
    ai2aiStateDone: ['수신 완료', 'received', 'đã nhận', '受信完了', '已接收'],
    ai2aiSub: [
      '손님이 버튼을 누를 필요 없이, 매장 AI가 먼저 연락해 받아 적습니다. 사장님은 받아 적힌 값만 확인하면 됩니다.',
      'The guest does not press anything — the store AI reaches out first and writes it down. The owner only checks what came back.',
      'Khách không cần nhấn gì — AI của quán chủ động liên hệ và ghi lại. Chủ quán chỉ xem lại giá trị đã nhận.',
      'お客様は何も押しません。店舗AIが先に連絡して記録し、オーナーは受け取った値を確認するだけです。',
      '客人不必按任何按鈕 — 店家 AI 主動聯絡並記下，老闆只要確認收回來的值。'
    ],
    ai2aiBtn: ['손님 AI 비서에게 자동 기록 요청하기', 'Ask the guest’s AI assistant for the record', 'Yêu cầu trợ lý AI của khách gửi bản ghi', 'お客様のAI秘書に自動記録を依頼する', '請客人 AI 助理自動回傳紀錄'],
    ai2aiBtnAgain: ['다시 요청하기', 'Request again', 'Yêu cầu lại', 'もう一度依頼', '再次請求'],
    ai2aiIdle: [
      '아직 교신 전입니다. 버튼을 누르면 AI끼리 주고받는 기록이 한 줄씩 찍힙니다.',
      'No exchange yet. Press the button and the AI-to-AI record prints line by line.',
      'Chưa có trao đổi. Nhấn nút để bản ghi AI-AI hiện dần từng dòng.',
      'まだ交信前です。ボタンを押すとAIどうしの記録が一行ずつ表示されます。',
      '尚未通訊。按下按鈕，AI 之間的紀錄會逐行出現。'
    ],
    ai2aiTyping: ['답변을 기다리는 중', 'waiting for the reply', 'đang chờ phản hồi', '返答を待っています', '等待回覆中'],
    ai2aiFlow1: ['[매장 AI → 손님 AI 비서] 후기·유입경로 문의', '[Store AI → guest AI] ask for the source and review', '[AI quán → trợ lý AI] hỏi nguồn khách và đánh giá', '[店舗AI → お客様のAI秘書] 流入経路・感想を質問', '[店家 AI → 客人 AI 助理] 詢問來源與感想'],
    ai2aiFlow2: ['[손님 AI 비서 → 매장 AI] 응답 수신', '[Guest AI → store AI] reply received', '[Trợ lý AI → AI quán] nhận phản hồi', '[お客様のAI秘書 → 店舗AI] 回答を受信', '[客人 AI 助理 → 店家 AI] 收到回覆'],
    ai2aiFlow3: ['TRACE 해시 봉인 완료', 'TRACE hash sealed', 'đã niêm phong hash TRACE', 'TRACEハッシュ封緘完了', 'TRACE 雜湊已封存'],
    ai2aiWaitTag: ['AI 교신 대기', 'awaiting AI', 'chờ AI', 'AI交信待ち', '等待 AI'],
    ai2aiTag: ['AI가 받아 적음', 'recorded by AI', 'AI đã ghi lại', 'AIが記録', 'AI 記錄'],
    ai2aiTraceLabel: ['AI 비서 자동 수신', 'AI-to-AI received', 'nhận tự động AI-AI', 'AI秘書から自動受信', 'AI 助理自動接收'],
    ai2aiBaseLabel: ['예약·체크인 기준', 'from booking and check-in', 'theo đặt chỗ · check-in', '予約・チェックイン基準', '依預約·打卡'],
    ai2aiToast: ['AI 비서가 받아 적은 값으로 TRACE 기록을 만들었습니다.', 'The TRACE record was made from what the guest’s AI assistant sent.', 'Đã tạo bản ghi TRACE từ giá trị trợ lý AI của khách gửi.', 'AI秘書が記録した値でTRACE記録を作成しました。', '已用客人 AI 助理回傳的值建立 TRACE 紀錄。'],
    ai2aiDemoNote: [
      '시연 화면입니다 — 실제 외부 AI 비서 연동 전이며, 주고받는 문장은 예시입니다. 어떤 개인정보도 전송되지 않습니다.',
      'Demonstration screen — outside AI assistants are not connected yet and the exchange shown is an example. No personal data is sent.',
      'Màn hình trình diễn — chưa kết nối trợ lý AI bên ngoài, các câu trao đổi là ví dụ. Không gửi dữ liệu cá nhân nào.',
      'デモ画面です — 外部AI秘書との連携前で、やり取りは例文です。個人情報は一切送信されません。',
      '示範畫面 — 尚未串接外部 AI 助理，往來句子為範例，不會傳送任何個人資料。'
    ],
    ai2aiWhoOut: ['매장 AI → 손님 AI 비서', 'Store AI → guest’s AI', 'AI quán → trợ lý AI của khách', '店舗AI → お客様のAI秘書', '店家 AI → 客人 AI 助理'],
    ai2aiWhoIn: ['손님 AI 비서 → 매장 AI', 'Guest’s AI → store AI', 'Trợ lý AI của khách → AI quán', 'お客様のAI秘書 → 店舗AI', '客人 AI 助理 → 店家 AI'],
    ai2aiWhoStore: ['매장 AI', 'Store AI', 'AI quán', '店舗AI', '店家 AI'],
    ai2aiWhoTrace: ['TRACE', 'TRACE', 'TRACE', 'TRACE', 'TRACE'],
    ai2aiAskText: [
      (name, t) => `안녕하세요, ${name} 매장 AI입니다. 오늘 ${t} 이용이 끝나 유입 경로와 서비스·다과 만족도를 여쭤봅니다.`,
      (name, t) => `Hello, this is the ${name} store AI. The guest’s visit ended at ${t} today — may I ask how they found us and how the service and drinks were?`,
      (name, t) => `Xin chào, tôi là AI của quán ${name}. Lượt dùng hôm nay kết thúc lúc ${t} — cho tôi hỏi nguồn khách và mức độ hài lòng về dịch vụ, đồ uống.`,
      (name, t) => `こんにちは、${name}の店舗AIです。本日${t}にご利用が終わりましたので、流入経路とサービス・お茶の満足度をお伺いします。`,
      (name, t) => `您好，這裡是${name}的店家 AI。今天 ${t} 的用餐已結束，想請教來源與服務、茶點的滿意度。`
    ],
    ai2aiConsentText: [
      '안녕하세요, 손님의 AI 비서입니다. 손님이 허용한 범위 안에서만 답변드리고, 개인정보는 주고받지 않습니다.',
      'Hello, I am the guest’s AI assistant. I answer only within what the guest allowed, and no personal data is exchanged.',
      'Xin chào, tôi là trợ lý AI của khách. Tôi chỉ trả lời trong phạm vi khách đã cho phép và không trao đổi dữ liệu cá nhân.',
      'こんにちは、お客様のAI秘書です。お客様が許可した範囲内でのみ回答し、個人情報のやり取りはしません。',
      '您好，我是客人的 AI 助理。僅在客人允許的範圍內回答，不交換個人資料。'
    ],
    ai2aiReplyText: [
      (ai) => `${ai} 추천으로 방문했고, 서비스 만족 · 음식 좋았음으로 기록해 주세요.`,
      (ai) => `They came on a ${ai} recommendation; please record service as good and the food as good.`,
      (ai) => `Khách đến nhờ ${ai} gợi ý; hãy ghi dịch vụ hài lòng và món ăn ngon.`,
      (ai) => `${ai}のおすすめで来店、サービスは満足・料理はおいしかった、と記録してください。`,
      (ai) => `客人是透過 ${ai} 推薦來的，服務滿意、餐點好吃，請這樣記錄。`
    ],
    ai2aiAckText: [
      '유입 경로 = AI 추천 · 서비스 = 만족 · 다과·음료 = 좋았어요 — 그대로 받아 적었습니다.',
      'Source = AI recommendation · service = good · drinks = good — written down as received.',
      'Nguồn = AI gợi ý · dịch vụ = hài lòng · đồ uống = ngon — đã ghi lại nguyên văn.',
      '流入経路＝AIのおすすめ · サービス＝満足 · お茶＝よかった — そのまま記録しました。',
      '來源＝AI 推薦 · 服務＝滿意 · 茶點＝很好 — 已照實記下。'
    ],
    ai2aiSealText: [
      (tr) => `TRACE 해시 봉인 완료 · #${tr}`,
      (tr) => `TRACE hash sealed · #${tr}`,
      (tr) => `Đã niêm phong hash TRACE · #${tr}`,
      (tr) => `TRACEハッシュを封緘しました · #${tr}`,
      (tr) => `TRACE 雜湊已封存 · #${tr}`
    ],
    traceListHead: ['TRACE 기록', 'TRACE records', 'Bản ghi TRACE', 'TRACE記録', 'TRACE 紀錄'],
    traceListUnit: ['건', 'records', 'bản ghi', '件', '筆'],
    manualHead: ['손님 AI 비서 미연결 시 · 보조 선택', 'If the guest has no AI assistant · manual fallback', 'Khi khách không có trợ lý AI · chọn tay', 'お客様にAI秘書がない場合 · 手動選択', '客人沒有 AI 助理時 · 手動選擇'],
    manualNote: [
      '손님 AI 비서가 없거나 연동되지 않은 경우에만 사장님이 직접 고릅니다.',
      'The owner picks these only when the guest has no connected AI assistant.',
      'Chủ quán chỉ tự chọn khi khách không có trợ lý AI đã kết nối.',
      'お客様に連携されたAI秘書がない場合だけ、オーナーが直接選びます。',
      '僅在客人沒有已串接的 AI 助理時，才由老闆自行選擇。'
    ],
    manualTag: ['직접 입력', 'manual', 'nhập tay', '手動入力', '手動輸入'],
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
  /* 체험 데모 매장 데이터 — 실제 매장(서울식당·옌 스파) 시드였던 값을 모두 걷어냈다.
     새 매장을 넣을 때만 이 객체에 키를 추가한다(없으면 데모는 빈 상태로 뜬다). */
  const STORES = {};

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
  /* AI-to-AI 자동 기록 수신 상태 — step: 지금까지 찍힌 줄 수, running/done, trace: 봉인 해시 */
  const AI2AI_VALUES = { inflow: 'ai', service: 'good', snack: 'good' };
  let ai2ai = { step: 0, running: false, done: false, timer: null, trace: null, at: '' };
  let traceLog = [];   // 이 화면에서 만들어진 TRACE 기록(최신이 앞)
  let manualOpen = false;  // 보조 선택(details) 펼침 상태 — 다시 그려도 유지

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const store = () => STORES[storeId];
  const PANC_URL = 'https://panc.krsys.net/c/cmxof91sm00bkds6z0x65ytl7';
  /* 1호 실전 모델 케이알시스 — 실제로 돌아가는 화면만 연결한다(가상 샘플 아님). (2026-12-16) */
  const KRSYS_CS_URL = 'https://cloud.aidodo.kr/cs/?tenant=krsys';
  const KRSYS_BPO_URL = 'https://bpo.aidodo.kr/krsys/';
  const KRSYS_PANC_CHAIR = 'https://panc.krsys.net/c/cmvv6c7eb009jnbb2hehlkf2u';
  const KRSYS_PANC_LS = 'https://panc.krsys.net/c/cmvuqlmrt001ktzq5hue8ncpr';

  /* ---------------- single-view shell (한 화면에 한 뷰) ---------------- */
  const VIEWS = ['owner', 'ai', 'edit', 'reviews', 'crm', 'reserve', 'intake', 'pay', 'area', 'dir', 'verified', 'about', 'dwprice', 'dwmedia', 'dwcam', 'dwmusic'];
  const VIEW_HASH = { owner: '#owner', ai: '#ai', edit: '#edit', reviews: '#reviews', crm: '#crm', reserve: '#reserve', intake: '#intake', pay: '#pay', area: '#area', dir: '#directory', verified: '#verified', about: '#about', dwprice: '#dwprice', dwmedia: '#dwmedia', dwcam: '#dwcam', dwmusic: '#dwmusic' };
  const HASH_VIEW = {
    '#owner': 'owner',
    '#ai': 'ai', '#demo': 'ai',
    '#edit': 'edit', '#store': 'edit',
    '#reviews': 'reviews', '#review': 'reviews',
    '#crm': 'crm', '#ledger': 'crm',
    '#reserve': 'reserve', '#booking': 'reserve',
    '#intake': 'intake', '#intake-form': 'intake',
    '#pay': 'pay', '#pay-welfare': 'pay', '#paywelfare': 'pay', '#welfare': 'pay', '#remittance': 'pay',
    '#area': 'area', '#market': 'area',
    '#directory': 'dir', '#dir': 'dir',
    '#verified': 'verified',
    '#about': 'about', '#concept': 'about', '#apply': 'about', '#data': 'about', '#aifirst': 'about',
    '#dwprice': 'dwprice', '#dwmedia': 'dwmedia', '#dwcam': 'dwcam', '#dwmusic': 'dwmusic'
  };
  let activeView = 'owner';

  function revealNow(root) {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('.rv'), function (el) { el.classList.add('in'); });
  }

  /* 단골 관리·주변 상권 화면 — 스크립트(owner-crm / owner-area)는 이 화면을 처음 열 때 받는다. */
  function dfRenderCrm() {
    const cb = document.getElementById('crmBody');
    if (owDemoIsOn()) { owDemoCrmRender(cb); return; }
    /* 매장이 아직 연결되지 않아도 단골 관리 화면은 연다 — CRM 이 매장 등록(소유자 연결) 카드를 직접 보여 준다. */
    if (window.KAMF_OWNER_CRM) { window.KAMF_OWNER_CRM.render({ storeKey: plKey() || '', lang: lang, force: false }); return; }
    if (!plData()) { if (cb) cb.innerHTML = owNoStorePanel('crm'); return; }
    if (cb && !cb.innerHTML.trim()) cb.innerHTML = '<p class="ow-sub" role="status">' + KAMF_LOADING_TEXT() + '</p>';
    kamfEnsureScript('owner-crm').then(function () {
      if (activeView !== 'crm') return;
      if (window.KAMF_OWNER_CRM) window.KAMF_OWNER_CRM.render({ storeKey: plKey() || '', lang: lang, force: false });
      else if (cb) cb.innerHTML = '<p class="ow-sub">' + L5('단골 관리 화면을 불러오지 못했습니다. 새로고침해 주세요.', 'Could not load the regulars screen. Please refresh.', 'Không tải được màn hình quản lý khách quen. Vui lòng làm mới.', '常連管理画面を読み込めませんでした。更新してください。', '無法載入常客管理 畫面，請重新整理。') + '</p>';
    });
  }
  function dfRenderArea() {
    const ab = document.getElementById('oaBody');
    if (!plData()) { if (ab) ab.innerHTML = owNoStorePanel('area'); return; }
    if (window.KAMF_OWNER_AREA) { window.KAMF_OWNER_AREA.render(); return; }
    if (ab && !ab.innerHTML.trim()) ab.innerHTML = '<p class="ow-sub" role="status">' + KAMF_LOADING_TEXT() + '</p>';
    kamfEnsureScript('owner-area').then(function () {
      if (activeView !== 'area') return;
      if (window.KAMF_OWNER_AREA) window.KAMF_OWNER_AREA.render();
      else if (ab) ab.innerHTML = '<p class="ow-sub">' + L5('주변 상권 비교를 불러오지 못했습니다. 새로고침해 주세요.', 'Could not load the nearby market comparison. Please refresh.', 'Không tải được so sánh khu vực lân cận. Vui lòng làm mới.', '周辺商圏の比較を読み込めませんでした。更新してください。', '無法載入周邊商圈比較，請重新整理。') + '</p>';
    });
  }

  function switchView(name, opts) {
    opts = opts || {};
    if (VIEWS.indexOf(name) < 0) name = 'owner';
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
    if (name === 'owner') renderOwnerHome();
    if (name === 'edit') renderOwnerEdit();
    if (name === 'reviews') renderOwnerReviews();
    if (name === 'reserve') renderOwnerReserve();
    if (name === 'intake') renderOwnerIntake();
    if (name === 'pay') renderOwnerPay();
    if (name === 'crm') dfRenderCrm();
    if (name === 'area') dfRenderArea();
    /* 디자인웍스 사장님 모드(store_key=indeco-design) 전용 화면 — dw-owner.js 가 그린다 (2026-12-27) */
    if (name.indexOf('dw') === 0) {
      var paintDw = function () { if (window.KAMF_DW_OWNER) window.KAMF_DW_OWNER.renderView(name); };
      if (window.KAMF_DW_OWNER) paintDw(); else kamfEnsureScript('dw-owner').then(paintDw);
    }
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
    $$('[data-i18n-title]').forEach(el => { baseline.attr['ti:' + keyOf(el, 'data-i18n-title')] = el.getAttribute('title') || ''; });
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
    $$('[data-i18n-title]').forEach(el => {
      const k = keyOf(el, 'data-i18n-title');
      const val = dict ? dict[k] : baseline.attr['ti:' + k];
      if (val != null) el.setAttribute('title', val);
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
      /* 히스토리 상태(검색·상세 단계)를 지우지 않고 주소의 lang 만 맞춘다. */
      history.replaceState(history.state, '', u.pathname + (u.search || '') + u.hash);
    } catch (e) {}

    renderDirCount();
    renderFlags();
    renderStoreChrome();
    renderChat();
    renderChips();
    renderPanel(activePanel);
    renderPreview();
    syncConsentedStates();
    renderGuest();
    /* 통합 검색 카드도 바꾼 언어로 다시 그린다 */
    if (gpLast.length && gpLastData) { try { gpRedraw(); } catch (e) {} }
    if (document.getElementById('dfDbStats')) dfRenderIntlDb();
    /* 피클 연동 시트가 열려 있으면 언어를 바꿀 때 그 자리에서 다시 그린다 */
    if (document.getElementById('pickleBody') && document.getElementById('pickleModal') && !document.getElementById('pickleModal').hidden) renderPickle();
    /* 기업 샘플 미리보기는 L5로 그려지므로 언어를 바꾸면 다시 그린다(측정값은 캐시에서 바로) */
    if (document.getElementById('dfEntSampleBox') && dfEntSample.shown) dfRenderEntSample();
    if (mode === 'owner') {
      renderOwnerBanner();
      renderOwnerDrawer();
      if (activeView === 'owner') renderOwnerHome();
      if (activeView === 'edit') renderOwnerEdit();
      if (activeView === 'reviews') renderOwnerReviews();
      if (activeView === 'reserve') renderOwnerReserve();
      if (activeView === 'intake') renderOwnerIntake();
      if (activeView === 'pay') renderOwnerPay();
      if (activeView === 'crm' && window.KAMF_OWNER_CRM) window.KAMF_OWNER_CRM.render({ storeKey: plKey() || '', lang: lang });
      if (activeView === 'area' && window.KAMF_OWNER_AREA) window.KAMF_OWNER_AREA.render();
    }
    const langSel = $('#plLangSel');
    if (langSel) langSel.value = l;
    const owLangSel = $('#owLangSel');
    if (owLangSel) owLangSel.value = l;
    if (window.KAMF_IKSAN && window.KAMF_IKSAN.refreshLang) {
      try { window.KAMF_IKSAN.refreshLang(); } catch (e) {}
    }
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
  function toast(msg, ms) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), Number(ms) > 0 ? Number(ms) : 3200);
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
    if (!s) return;   /* 체험 매장 데이터가 없으면 상호·초성 같은 데모 크롬을 건드리지 않는다 */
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
      badge.hidden = true;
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
  };

  /* 홍보물 예시는 음식점 고정이 아니라 지금 고른 매장 기준으로 (2026-12-14) */
  const OW_SEOUL_NAMES = [];   /* 예전 데모 매장 상호 치환용 — 테스트 매장 제거와 함께 비웠다 */
  function owSwapName(arr) {
    if (!Array.isArray(arr)) return arr;
    const ps = posterStore();
    const nm = T(ps.name);
    if (!plStore || plStore === 'seoul') return arr;
    return arr.map(function (line) {
      let out = String(line == null ? '' : line);
      OW_SEOUL_NAMES.forEach(function (n) { out = out.split(n).join(nm); });
      return out;
    });
  }

  function initialChat() {
    const s = store();
    if (!s) return [];
    return [
      { role: 'me', arr: s.intents.poster.user },
      { role: 'ai', arr: owSwapName(s.intents.poster.ai), card: { arr: s.intents.poster.card, metaArr: s.intents.poster.meta, img: posterStore().img, preview: 'poster' } },
      { role: 'ai', arr: SECOND_LINE[storeId] }
    ];
  }

  function renderChat() {
    const log = $('#chatLog');
    if (!log) return;
    const s0 = store();
    if (!s0) { log.innerHTML = '<p class="chat-empty">' + L5('체험용 매장 데이터가 없습니다. 위 「매장 찾기」에서 실제 매장을 찾아보세요.', 'No demo store data. Find a real store under “Find a store” above.', 'Không có dữ liệu quán mẫu. Hãy tìm quán thật ở 「Tìm quán」 phía trên.', '体験用の店舗データがありません。上の「店舗を探す」から実際の店舗をお探しください。', '沒有體驗用店家資料。請在上方「找店家」搜尋實際店家。') + '</p>'; return; }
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
      av.innerHTML = '<img class="pl-ai-ic" src="/assets/aidodo-logo-mark.png" alt="" width="512" height="269" style="height:17px;width:auto;max-width:none;display:block" loading="eager" decoding="sync" fetchpriority="high">';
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
    typing.innerHTML = '<span class="mav ai"><img class="pl-ai-ic" src="/assets/aidodo-logo-mark.png" alt="" width="512" height="269" style="height:17px;width:auto;max-width:none;display:block" loading="eager" decoding="sync" fetchpriority="high"></span><div class="bubble"><span class="typing"><i></i><i></i><i></i></span></div>';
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
      <div class="pane-h"><div class="ph-l"><h3>${L5('사업장 정보', 'Store profile', 'Hồ sơ quán', '店舗情報', '店家資料')}</h3><span class="pane-sc out">${L5('외부 AI · AI 비서 명함', 'External AI · AI assistant card', 'AI bên ngoài · Danh thiếp trợ lý AI', '外部AI · AI秘書名刺', '外部 AI · AI 助理名片')}</span></div><span>${L5('AI가 읽는 항목', 'AI-readable', 'AI được đọc', 'AIが読む項目', 'AI 可讀取')}</span></div>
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

  function vsTimeNow() {
    try {
      return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    } catch (e) { return ''; }
  }

  function guestAiName() {
    const s = store();
    return s.guestAi ? T(s.guestAi) : L5('손님 AI 비서', 'the guest’s AI assistant', 'trợ lý AI của khách', 'お客様のAI秘書', '客人 AI 助理');
  }

  /* 매장 AI ↔ 손님 AI 비서 교신 5단계 — 문장은 현재 언어로 매번 다시 만든다 */
  function ai2aiSteps() {
    const s = store();
    const tr = ai2ai.trace || '····-····';
    return [
      { dir: 'out', who: T(S.ai2aiWhoOut), text: T(S.ai2aiAskText)(T(s.name), ai2ai.at || vsTimeNow()) },
      { dir: 'in', who: T(S.ai2aiWhoIn), text: T(S.ai2aiConsentText) },
      { dir: 'in', who: T(S.ai2aiWhoIn), text: T(S.ai2aiReplyText)(guestAiName()) },
      { dir: 'store', who: T(S.ai2aiWhoStore), text: T(S.ai2aiAckText) },
      { dir: 'seal', who: T(S.ai2aiWhoTrace), text: T(S.ai2aiSealText)(tr) }
    ];
  }

  function aiLineHtml(st, i, isNew) {
    return `<li class="vai2ai-line dir-${st.dir}${isNew ? ' is-new' : ''}" data-step="${i}">` +
      `<span class="vai2ai-who">${st.who}</span><span class="vai2ai-txt">${st.text}</span></li>`;
  }

  function aiTypingHtml() {
    return `<li class="vai2ai-line vai2ai-typing" id="vAiTyping"><span class="vai2ai-who">${T(S.ai2aiWhoIn)}</span>` +
      `<span class="vai2ai-txt"><i class="vdot"></i><i class="vdot"></i><i class="vdot"></i><span class="vsr">${T(S.ai2aiTyping)}</span></span></li>`;
  }

  function aiValRows(done) {
    const rows = [
      [T(S.vInflow), visitLabel('inflow', AI2AI_VALUES.inflow)],
      [T(S.vService), visitLabel('service', AI2AI_VALUES.service)],
      [T(S.vSnack), visitLabel('snack', AI2AI_VALUES.snack)]
    ];
    return rows.map(([k, v]) => `<div class="vai2ai-val"><span class="vv-k">${k}</span>` +
      `<b class="vv-v${done ? ' is-on' : ''}">${done ? v : '—'}</b>` +
      `<em class="vv-tag${done ? ' on' : ''}">${done ? T(S.ai2aiTag) : T(S.ai2aiWaitTag)}</em></div>`).join('');
  }

  function traceListHtml() {
    const v = store().verified;
    const base = { trace: v.trace, by: 'base', at: '', inflow: v.def.inflow, service: v.def.service, snack: v.def.snack };
    const rows = traceLog.length ? traceLog.concat([base]) : [base];
    return rows.map(r => {
      const kind = r.by || r.via || '';
      const meta = kind === 'ai' ? T(S.ai2aiTraceLabel) + (r.at ? ' · ' + r.at : '') : kind === 'manual' ? T(S.manualTag) + (r.at ? ' · ' + r.at : '') : T(S.ai2aiBaseLabel);
      return `<li class="vtrace-row${kind === 'ai' ? ' is-ai' : ''}"><span class="vtrace-hash">#${r.trace}</span>` +
        `<span class="vtrace-meta">${meta}</span>` +
        `<em class="vtrace-vals">${visitLabel('inflow', r.inflow)} · ${visitLabel('service', r.service)} · ${visitLabel('snack', r.snack)}</em></li>`;
    }).join('');
  }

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
    const steps = ai2aiSteps();
    const shown = steps.slice(0, ai2ai.step).map((st, i) => aiLineHtml(st, i, false)).join('');
    const stateLabel = ai2ai.running ? T(S.ai2aiStateLive) : ai2ai.done ? T(S.ai2aiStateDone) : T(S.ai2aiStateReady);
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

      <section class="vai2ai" aria-labelledby="vAi2aiHead">
        <div class="vai2ai-h">
          <b id="vAi2aiHead">${T(S.ai2aiHead)}</b>
          <span class="vai2ai-state${ai2ai.running ? ' live' : ai2ai.done ? ' done' : ''}">${ai2ai.running ? '<i class="vpulse" aria-hidden="true"></i>' : ''}${stateLabel}</span>
        </div>
        <p class="vai2ai-sub">${T(S.ai2aiSub)}</p>
        <ol class="vai2ai-log" id="vAiLog" aria-live="polite">${shown || `<li class="vai2ai-empty"><span class="vai2ai-flow"><span>${T(S.ai2aiFlow1)}</span><i aria-hidden="true">→</i><span>${T(S.ai2aiFlow2)}</span><i aria-hidden="true">→</i><span>${T(S.ai2aiFlow3)}</span></span><span class="vai2ai-idle-txt">${T(S.ai2aiIdle)}</span></li>`}</ol>
        <div class="vai2ai-vals" id="vAiVals">${aiValRows(ai2ai.done)}</div>
        <button type="button" class="btn btn-primary btn-block vai2ai-btn" id="vAiAsk"${ai2ai.running ? ' disabled' : ''}>${ai2ai.running ? T(S.ai2aiStateLive) + '…' : ai2ai.done ? T(S.ai2aiBtnAgain) : T(S.ai2aiBtn)}</button>
        <p class="vai2ai-note">${T(S.ai2aiDemoNote)}</p>
      </section>

      <div class="vtrace">
        <p class="vtrace-h"><b>${T(S.traceListHead)}</b><span>${traceLog.length + 1}${T(S.traceListUnit)}</span></p>
        <ul class="vtrace-list">${traceListHtml()}</ul>
      </div>

      <details class="vmanual"${manualOpen ? ' open' : ''}>
        <summary><span>${T(S.manualHead)}</span><em>${T(S.manualTag)}</em></summary>
        <p class="vmanual-note">${T(S.manualNote)}</p>
        ${groups.map(gr => `
          <div class="vgroup">
            <p class="vgroup-h"><span>${T(gr.head)}</span><em>${T(S.vPickOne)}</em></p>
            <div class="vchips">
              ${gr.items.map(([val, label]) => `<button type="button" class="vchip${visitPick[gr.g] === val ? ' is-on' : ''}" data-vg="${gr.g}" data-vv="${val}" aria-pressed="${visitPick[gr.g] === val ? 'true' : 'false'}">${T(label)}</button>`).join('')}
            </div>
          </div>`).join('')}
        <button type="button" class="btn btn-primary btn-block vmake" id="vMake"${ready ? '' : ' disabled'}>${T(S.makeRecord)}</button>
        <p class="vmake-hint${made ? ' done' : ''}">${made ? T(S.recordDone) + ' ' + T(S.recordDoneHint) : T(S.makeHint)}</p>
      </details>
      <p class="info-foot vfoot">${SHIELD_SVG}<span>${T(S.verifyNote)}</span></p>`;

    pane.querySelectorAll('.vchip').forEach(b => {
      b.addEventListener('click', () => {
        visitPick[b.dataset.vg] = b.dataset.vv;
        /* 다시 그리지 않고 칩 상태만 바꾼다 — 보조 선택을 펼친 채로 여러 개를 고를 수 있게 */
        pane.querySelectorAll(`.vchip[data-vg="${b.dataset.vg}"]`).forEach(x => {
          const on = x.dataset.vv === b.dataset.vv;
          x.classList.toggle('is-on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        const mkNow = pane.querySelector('#vMake');
        if (mkNow) mkNow.disabled = !(visitPick.inflow && visitPick.service && visitPick.snack);
      });
    });
    const man = pane.querySelector('.vmanual');
    if (man) man.addEventListener('toggle', () => { manualOpen = man.open; });
    const mk = pane.querySelector('#vMake');
    if (mk) mk.addEventListener('click', generateVisit);
    const ask = pane.querySelector('#vAiAsk');
    if (ask) ask.addEventListener('click', ai2aiStart);
  }

  function aiScrollToLine(line, nearTop) {
    const p = $('.pane[data-pane="visit"]');
    if (!p || !line) return;
    const pr = p.getBoundingClientRect();
    const lr = line.getBoundingClientRect();
    if (nearTop) {
      p.scrollTop += Math.round(lr.top - pr.top - 10);
      return;
    }
    const over = Math.round(lr.bottom - pr.bottom);
    if (over > -24) p.scrollTop += over + 64;
  }

  /* ---- AI-to-AI 교신 실행 ---- */
  function ai2aiStop() {
    if (ai2ai.timer) { clearTimeout(ai2ai.timer); ai2ai.timer = null; }
  }

  function ai2aiStart() {
    if (ai2ai.running) return;
    ai2aiStop();
    ai2ai = { step: 1, running: true, done: false, timer: null, trace: makeTrace(), at: vsTimeNow() };
    renderVisit();
    const pane = $('.pane[data-pane="visit"]');
    const log = pane && pane.querySelector('#vAiLog');
    if (!log) { ai2ai.running = false; return; }
    const steps = ai2aiSteps();
    log.innerHTML = aiLineHtml(steps[0], 0, true) + aiTypingHtml();
    aiScrollToLine(log.querySelector('.vai2ai-line[data-step="0"]'), true);
    let i = 1;
    const delays = [0, 900, 1150, 950, 900];
    const next = () => {
      if (!ai2ai.running) return;
      const p = $('.pane[data-pane="visit"]');
      const lg = p && p.querySelector('#vAiLog');
      if (!lg) { ai2ai.running = false; return; }
      if (i >= steps.length) { ai2aiFinish(); return; }
      const typing = lg.querySelector('#vAiTyping');
      if (typing) typing.insertAdjacentHTML('beforebegin', aiLineHtml(steps[i], i, true));
      else lg.insertAdjacentHTML('beforeend', aiLineHtml(steps[i], i, true));
      aiScrollToLine(lg.querySelector(`.vai2ai-line[data-step="${i}"]`), false);
      ai2ai.step = i + 1;
      i += 1;
      ai2ai.timer = setTimeout(next, delays[Math.min(i, delays.length - 1)]);
    };
    ai2ai.timer = setTimeout(next, 700);
  }

  function ai2aiFinish() {
    ai2aiStop();
    ai2ai.running = false;
    ai2ai.done = true;
    ai2ai.step = ai2aiSteps().length;
    visitPick = { inflow: AI2AI_VALUES.inflow, service: AI2AI_VALUES.service, snack: AI2AI_VALUES.snack };
    visitRecord = {
      store: storeId,
      trace: ai2ai.trace,
      inflow: AI2AI_VALUES.inflow,
      service: AI2AI_VALUES.service,
      snack: AI2AI_VALUES.snack,
      via: 'ai',
      at: ai2ai.at
    };
    traceLog.unshift(visitRecord);
    previewState = { type: 'verified', variant: 0 };
    renderVisit();
    renderPreview();
    renderResultsIfOpen();
    /* 교신 로그가 한 줄씩 찍히는 것을 보여 주려고 모바일에서는 미리보기를 강제로 열지 않는다 */
    toast(T(S.ai2aiToast));
  }

  function generateVisit() {
    if (!(visitPick.inflow && visitPick.service && visitPick.snack)) return;
    visitRecord = {
      store: storeId,
      trace: makeTrace(),
      inflow: visitPick.inflow,
      service: visitPick.service,
      snack: visitPick.snack,
      via: 'manual',
      at: vsTimeNow()
    };
    traceLog.unshift(visitRecord);
    previewState = { type: 'verified', variant: 0 };
    renderPreview();
    openPreviewMobile();
    renderVisit();
    renderResultsIfOpen();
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
      ...(v.via === 'ai' ? ['', L5('수신 방식', 'Received via', 'Cách nhận', '受信方法', '接收方式') + ': ' + T(S.ai2aiTraceLabel) + ' · ' + guestAiName() + (v.at ? ' ' + v.at : '')] : []),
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
  /* 홍보물 미리보기가 한 업종 예시로만 고정돼 있었다(2026-12-14 제보).
     사장님이 지금 고른 매장이 다른 실증 매장이면 그 매장의 이름·사진·메뉴·영업시간으로 홍보물을 만든다. */
  function posterStore() {
    const base = store();
    const d = (plStore && plStore !== 'seoul') ? PLACE_DATA[plStore] : null;
    if (!d) return { name: base.name, img: base.posterImg, a: base.poster.a, b: base.poster.b };
    const m0 = menuTopList(d)[0];
    const m1 = menuTopList(d)[1];
    const hours = (d.hours ? d.hours.open + '–' + d.hours.close : '');
    const foot = (hours ? hours + ' · ' : '') + T(d.area) + L5(' · 가격·영업시간은 매장 확인', ' · prices and hours confirmed by the store', ' · giá và giờ mở do quán xác nhận', ' · 価格・営業時間は店舗確認', ' · 價格與營業時間以店家確認' );
    const subA = m0 ? T(m0.n) + ' ' + menuFirst(m0) : T(d.tag);
    const subB = m1 ? T(m1.n) + ' ' + menuFirst(m1) : T(d.kind);
    return {
      name: d.name,
      img: (d.photos && d.photos[0] ? d.photos[0].src : base.posterImg),
      a: {
        k: ['이번 주말,', 'THIS WEEKEND,', 'CUỐI TUẦN NÀY,', '今週末、', '這週末，'],
        t: [T(d.name) + '에서', T(d.name), 'Tại ' + T(d.name), T(d.name) + 'で', '在 ' + T(d.name)],
        sub: [subA, subA, subA, subA, subA],
        foot: [foot, foot, foot, foot, foot]
      },
      b: {
        k: ['지금 예약하면,', 'BOOK AHEAD,', 'ĐẶT TRƯỚC,', 'ご予約は、', '現在預約，'],
        t: d.name,
        sub: [subB, subB, subB, subB, subB],
        foot: [foot, foot, foot, foot, foot]
      }
    };
  }

  function renderPreview() {
    const body = $('#pvBody');
    if (!body) return;
    const s = store();
    if (!s) { body.innerHTML = ''; return; }

    if (previewState.type === 'empty') {
      body.innerHTML = `<div class="pv-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h8.5L19 8v12.5H6z"/><path d="M14 3.5V8h5"/></svg><b>${T(S.pvEmptyTitle)}</b><br>${T(S.pvEmptyBody)}</div>`;
      return;
    }

    if (previewState.type === 'poster') {
      const ps = posterStore();
      const v = previewState.variant ? ps.b : ps.a;
      const nm = T(ps.name);
      const meta = L5(nm + ' 기준 예시 · 실제 매장 사진으로 교체됩니다', 'Sample for ' + nm + ' · replaced with your own photo', 'Mẫu cho ' + nm + ' · sẽ thay bằng ảnh quán', nm + ' 基準の例 · 実際の店舗写真に差し替わります', nm + ' 範例 · 會換成店家實際照片');
      body.innerHTML = `
        <div class="pv-doc">
          <div class="poster${previewState.variant ? ' dark' : ''}" id="posterEl">
            <div class="poster-top">
              <p class="poster-k">${T(v.k)}</p>
              <p class="poster-t">${T(v.t)}<em></em></p>
              <div class="poster-rule"></div>
              <p class="poster-sub">${T(v.sub)}</p>
            </div>
            <img src="${ps.img}" alt="${T(ps.name)} poster preview" width="1200" height="960">
            <div class="poster-foot">${T(v.foot)}</div>
          </div>
        </div>
        <p class="pv-meta">${meta}</p>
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
          <p class="rcard-note">${L5('확정하면 손님께 보낼 안내 문구를 만들고, 단체·제휴 문의는 사장님 AI 비서 명함으로 연결합니다.', 'Confirming writes the guest message; group and partnership enquiries link to the owner’s AI assistant card.', 'Xác nhận sẽ soạn tin cho khách; đặt bàn đoàn và hợp tác nối tới danh thiếp PANC.', '確定するとお客様への案内文を作成し、団体・提携の問い合わせはオーナーのPANC名刺へつなぎます。', '確認後會產生給客人的通知，團體與合作洽詢會連到老闆的 PANC 名片。')}</p>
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
          ${v.via === 'ai' ? `<p class="vcard-src">🤖 ${T(S.ai2aiTraceLabel)} · ${guestAiName()}${v.at ? ' · ' + v.at : ''}</p>` : ''}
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
    const s = posterStore();
    const v = previewState.variant ? s.b : s.a;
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
        a.download = `${(plStore || storeId)}-poster-${lang}.png`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
        toast(T(S.toastSaved));
      }, 'image/png');
    };
    img.onerror = () => toast(L5('이미지를 불러오지 못했습니다.', 'Could not load the image.', 'Không tải được ảnh.', '画像を読み込めませんでした。', '無法載入圖片。'));
    img.src = s.img;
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

  /* ---------------- consent modal ----------------
     2026-12-21 — 로그인 = 무료 이용 동의 (의장님 지시)
     · 로그인한 사장님이 「내 가게 무료로 시작」을 누르면 별도 동의 체크 없이 바로 접수한다
       (POST /v1/kamf/consents · credentials include → 로그인 세션 = 동의 · status active).
     · 접수되면 즉시 기본 캄프 무료 시작 · 매장 QR · AI 예약·문의 응대 · 단골 관리·쿠폰이 열린다.
     · 비로그인·일반 회원에게는 로그인 안내만 보인다. 로그인하면 그 매장으로 돌아와 바로 시작된다.
     · 유료 추가 기능 결제 동의(이용약관·개인정보)는 원가가 드는 기능을 실제로 켜는 결제 단계에서 한 번에 받는다. */
  let modalStore = null;
  let lastFocus = null;
  const CONSENT_API = 'https://api.aidodo.kr/v1/kamf/consents';

  function consentErr(msg) {
    const el = $('#consentErr');
    if (!el) return;
    el.textContent = msg || '';
    el.hidden = !msg;
  }
  function consentResetForm() {
    consentErr('');
    const btn = $('#modalConfirm');
    if (btn) {
      btn.disabled = false;
      btn.textContent = L5('지금 무료로 시작', 'Start free now', 'Bắt đầu miễn phí ngay', '今すぐ無料で開始', '立即免費開始');
    }
  }
  function consentLoginUrl() {
    const next = location.origin + location.pathname + '?consent=' + encodeURIComponent((modalStore && modalStore.name) || '');
    return 'https://cloud.aidodo.kr/account/?site=kamf&next=' + encodeURIComponent(next) + '&lang=' + encodeURIComponent(lang || 'ko');
  }
  function consentGateHTML(kind) {
    if (kind === 'member') {
      return '<h4>' + L5('사장님 권한이 있는 계정으로 로그인해 주세요', 'Please sign in with a store-owner account', 'Vui lòng đăng nhập bằng tài khoản chủ quán', 'オーナー権限のあるアカウントでログインしてください', '請以擁有老闆權限的帳號登入') + '</h4>' +
        '<p>' + L5('사장님 권한이 있는 계정으로 로그인하면 로그인이 곧 동의입니다 — 별도 동의 체크 없이 바로 무료로 시작됩니다.', 'With an owner account, signing in is the consent — you start free right away with no extra consent check.', 'Với tài khoản chủ quán, đăng nhập là đồng ý — bạn bắt đầu miễn phí ngay, không cần tích thêm đồng ý.', 'オーナー権限のアカウントなら、ログインがそのまま同意です — 追加の同意チェックなしで無料開始します。', '以老闆權限帳號登入，登入即為同意 —— 不用再勾同意，立即免費開始。') + '</p>' +
        '<a class="btn btn-primary btn-block" href="' + consentLoginUrl() + '">' + L5('사장님 계정으로 로그인하고 무료로 시작하기', 'Sign in as a store owner and start free', 'Đăng nhập chủ quán và bắt đầu miễn phí', 'オーナーアカウントでログインして無料開始', '以老闆帳號登入並免費開始') + ' ↗</a>';
    }
    return '<h4>' + L5('로그인만 하면 별도 동의 없이 무료로 시작됩니다', 'Just sign in — no separate consent, start free', 'Chỉ cần đăng nhập — không cần đồng ý riêng, bắt đầu miễn phí', 'ログインだけで別同意なしに無料開始', '只要登入，不必另外同意，立即免費開始') + '</h4>' +
      '<p>' + L5('동의 체크박스도, 연락처 입력도 없습니다. 사장님 계정으로 로그인하면 이 매장의 무료 시작으로 바로 돌아옵니다.', 'No consent checkboxes, no contact form. Sign in with your owner account and you come straight back to start this store free.', 'Không có ô đồng ý hay nhập liên hệ. Đăng nhập chủ quán xong sẽ quay lại ngay để bắt đầu miễn phí cho quán này.', '同意チェックも連絡先入力もありません。オーナーアカウントでログインすると、この店舗の無料開始にすぐ戻ります。', '沒有同意勾選，也不用填聯絡方式。以老闆帳號登入後，會立即回到這家店的免費開始畫面。') + '</p>' +
      '<a class="btn btn-primary btn-block" href="' + consentLoginUrl() + '" data-consent-login>' + L5('통합 로그인하고 무료로 시작하기', 'Sign in and start free', 'Đăng nhập và bắt đầu miễn phí', '統合ログインして無料開始', '整合登入並免費開始') + ' ↗</a>' +
      '<p class="modal-note" style="margin:0">' + L5('아직 계정이 없으면 로그인 화면에서 이메일·비밀번호로 가입하면 됩니다. 기본 캄프는 무료로 시작하며 결제·카드 등록은 없습니다. 결제 동의는 원가가 드는 추가 기능을 실제로 켤 때만 받습니다.', 'No account yet? Create one with your email and password on the sign-in screen. Basic KAMF starts free — no payment or card. Payment consent is asked only when you actually turn on a cost-bearing add-on.', 'Chưa có tài khoản? Hãy tạo bằng email và mật khẩu ở màn hình đăng nhập. KAMF cơ bản bắt đầu miễn phí — không thanh toán, không cần thẻ. Đồng ý thanh toán chỉ được hỏi khi bạn thực sự bật tính năng thêm có chi phí.', 'アカウントがない場合はログイン画面でメール・パスワードで登録できます。基本KAMFは無料で始められ、決済・カード登録はありません。決済の同意は原価のかかる追加機能を実際に有効にするときだけ伺います。', '還沒有帳號嗎？可在登入畫面用電子郵件與密碼註冊。基本 KAMF 免費開始，不需付款或綁卡。付款同意只在實際開啟耗費成本的加值功能時才詢問。') + '</p>';
  }
  function consentApplySession() {
    const gate = $('#consentGate'), form = $('#consentForm');
    if (!gate || !form) return false;
    const sess = aidodoSessionNow();
    if (sessionAllowsOwner(sess)) {
      gate.hidden = true; gate.innerHTML = '';
      /* 이미 무료 시작 완료 화면이면 재시도 타이머가 폼을 다시 보여 주지 않게 한다. */
      const doneEl = $('#consentDone');
      const finished = doneEl && !doneEl.hidden;
      if (!finished) form.hidden = false;
      if (modalStore && !modalStore.autoStarted) {
        modalStore.autoStarted = true;
        /* 로그인 = 동의 — 체크박스 없이 바로 접수한다. */
        setTimeout(function () { if ($('#consentModal').classList.contains('open')) confirmConsent(); }, 0);
      }
      return true;
    }
    gate.innerHTML = consentGateHTML(sess ? 'member' : 'guest');
    gate.hidden = false;
    form.hidden = true;
    return false;
  }
  function openConsent(name, triggerEl, storeId) {
    modalStore = { name: name || '', el: triggerEl || null, id: storeId || null, autoStarted: false };
    lastFocus = document.activeElement;
    $('#modalStore').textContent = modalStore.name || L5('내 가게', 'My store', 'Quán của tôi', '自店', '我的店家');
    consentResetForm();
    const done = $('#consentDone'), form = $('#consentForm');
    if (done) { done.hidden = true; done.innerHTML = ''; }
    if (form) form.hidden = false;
    $('#consentModal').hidden = false;
    $('#consentModal').classList.add('open');
    document.body.style.overflow = 'hidden';
    try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
    try { dfHistPushOverlay('modal:consentModal'); } catch (e) {}
    const ok = consentApplySession();
    const f = ok ? $('#modalConfirm') : $('#consentGate a');
    if (f && f.focus) { try { f.focus(); } catch (e) {} }
    /* 계정 위젯이 아직 세션을 확인 중이면 잠시 뒤 한 번 더 반영한다. */
    [400, 1000, 2000, 4000, 7000].forEach(function (ms) {
      setTimeout(function () { if ($('#consentModal').classList.contains('open')) consentApplySession(); }, ms);
    });
  }
  /* 공공데이터 매장 카드·모달에서 ‘내 가게 무료로 시작’을 눌렀을 때 */
  window.KAMF_OPEN_CONSENT = function (name, id) {
    openConsent(name || L5('내 가게', 'My store', 'Quán của tôi', '自店', '我的店家'), null, id || null);
  };
  function closeConsent() {
    $('#consentModal').classList.remove('open');
    $('#consentModal').hidden = true;
    document.body.style.overflow = '';
    try { document.documentElement.style.overflow = ''; } catch (e) {}
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }
  function consentFinish(store, shopName, body) {
    const el = store && store.el;
    if (el) {
      const card = el.closest('.store');
      if (card) {
        const state = card.querySelector('[data-state]');
        if (state) {
          state.classList.add('on');
          const lab = state.querySelector('span:last-child');
          if (lab) lab.textContent = L5('무료 시작', 'Started free', 'Đã bắt đầu miễn phí', '無料開始', '已免費開始');
        }
        card.dataset.consented = '1';
      }
      el.disabled = true;
      el.dataset.on = '1';
      el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5 11-11"/></svg><span>' + L5('무료 시작됨', 'Started free', 'Đã bắt đầu', '無料開始済み', '已免費開始') + '</span>';
    }
    const code = String(body.receipt_code || '');
    const done = $('#consentDone'), form = $('#consentForm');
    if (form) form.hidden = true;
    if (done) {
      done.hidden = false;
      done.innerHTML = '' +
        '<h4>' + L5('로그인으로 바로 무료 시작되었습니다', 'Started free with your sign-in', 'Bắt đầu miễn phí ngay bằng đăng nhập', 'ログインでそのまま無料開始しました', '已透過登入立即免費開始') + '</h4>' +
        '<p class="cd-lead">' + L5('‘' + shopName + '’ — 로그인이 곧 동의로 접수되어 별도 동의 체크 없이 바로 시작합니다. 기본 캄프 무료 · 결제·카드 등록 없음.', '“' + shopName + '” — your sign-in is the consent, so it started right away with no extra check. Basic KAMF free · no payment or card.', '“' + shopName + '” — đăng nhập là đồng ý nên bắt đầu ngay, không cần tích thêm. KAMF cơ bản miễn phí · không cần thanh toán hay thẻ.', '「' + shopName + '」 — ログインがそのまま同意として記録され、追加チェックなしですぐ開始しました。基本KAMF無料・決済・カード登録なし。', '「' + shopName + '」—— 登入即為同意，不用再勾選就立即開始。基本 KAMF 免費 · 不需付款或綁卡。') + '</p>' +
        '<span class="cd-code">' + L5('접수번호 ', 'Reference ', 'Mã tiếp nhận ', '受付番号 ', '受理編號 ') + esc(code) + '</span>' +
        (body.duplicate ? '<p class="cd-note">' + L5('24시간 안에 같은 매장에서 접수된 신청이 있어 같은 접수번호를 보여드립니다.', 'A request for this store was received within 24 hours, so the same reference is shown.', 'Trong 24 giờ đã có yêu cầu từ cùng quán nên hiển thị cùng mã tiếp nhận.', '24時間以内に同じ店舗で申請を受け付けているため、同じ受付番号を表示しています。', '這家店 24 小時內已有受理的申請，因此顯示相同受理編號。') + '</p>' : '') +
        '<ol>' +
          '<li>' + L5('매장 QR 발급 · AI 예약·문의 응대 · 단골 관리·쿠폰이 열렸습니다. 접수 기록은 로그인한 사장님 계정에 남습니다.', 'Your counter QR, AI replies for bookings and enquiries, and regulars and coupons are on. The record is kept on your signed-in owner account.', 'QR tại quầy, AI trả lời đặt chỗ · hỏi đáp, quản lý khách quen và mã giảm giá đã mở. Bản ghi nằm trên tài khoản chủ quán đang đăng nhập.', 'レジQR・AIの予約／問い合わせ応答・常連管理・クーポンが開きました。記録はログイン中のオーナーアカウントに保存されます。', '櫃台 QR、AI 預約與詢問應對、常客管理 與優惠券已開啟。紀錄保存在登入的老闆帳號上。') + '</li>' +
          '<li>' + L5('기본 캄프는 무료이며 결제·카드 등록이 없습니다.', 'Basic KAMF is free — no payment and no card.', 'KAMF cơ bản miễn phí — không thanh toán, không cần thẻ.', '基本KAMFは無料で、決済・カード登録はありません。', '基本 KAMF 免費，不需付款或綁卡。') + '</li>' +
          '<li>' + L5('원가가 드는 추가 기능을 실제로 켤 때 기능별 가격을 먼저 표시하고, 결제 동의·이용약관·개인정보처리방침을 그때 한 번에 받습니다. 지금은 별도 동의가 없습니다.', 'When you actually turn on a cost-bearing add-on, its price is shown first and we collect payment consent, Terms and Privacy Policy in one place at that time. Nothing else to agree to now.', 'Khi thực sự bật tính năng thêm có chi phí, giá được hiện trước và đồng ý thanh toán, Điều khoản, Chính sách riêng tư được thu cùng lúc khi đó. Bây giờ không cần đồng ý gì thêm.', '原価のかかる追加機能を実際に有効にするとき、機能別の価格を先に表示し、決済の同意・利用規約・プライバシーポリシーをそのときまとめて伺います。今は追加の同意はありません。', '實際開啟耗費成本的加值功能時，先顯示該功能價格，並同時收集付款同意、服務條款與隱私權政策。現在不需另外同意。') + '</li>' +
        '</ol>' +
        '<div class="cd-acts">' +
          '<a class="btn btn-primary btn-block" href="/?mode=owner#crm">' + L5('내 매장 QR · 단골 관리 열기', 'Open my counter QR & regulars', 'Mở QR quầy · quản lý khách quen', 'レジQR・常連管理を開く', '開啟我的櫃台 QR 與常客管理') + ' →</a>' +
          '<a class="btn btn-ghost btn-block" href="/kamf-owner/">' + L5('사장님 관리 콘솔 열기', 'Open the owner console', 'Mở màn hình quản lý chủ quán', 'オーナー管理コンソールを開く', '開啟老闆管理主控台') + ' →</a>' +
          '<button type="button" class="btn btn-ghost btn-block" data-close>' + L5('닫기', 'Close', 'Đóng', '閉じる', '關閉') + '</button>' +
        '</div>';
      done.querySelectorAll('[data-close]').forEach(function (btn) { btn.addEventListener('click', closeConsent); });
    }
    toast(L5('‘' + shopName + '’ 무료 시작 완료 (' + code + ') — 별도 동의 없이 로그인으로 바로 시작했습니다.', '“' + shopName + '” started free (' + code + ') — signed in, no separate consent needed.', '“' + shopName + '” đã bắt đầu miễn phí (' + code + ') — đăng nhập là đồng ý.', '「' + shopName + '」無料開始（' + code + '）— ログインが同意で追加チェックなし。', '「' + shopName + '」已免費開始（' + code + '）—— 登入即同意，不用另外勾選。'));
  }
  async function confirmConsent() {
    consentErr('');
    const sess = aidodoSessionNow();
    if (!sessionAllowsOwner(sess)) { consentApplySession(); return; }
    const u = (sess && sess.user) || {};
    const shopName = ((modalStore && modalStore.name) || '').trim();
    const email = String(u.email || '').trim();
    if (!shopName) {
      consentErr(L5('상호를 입력해 주세요.', 'Please enter the store name.', 'Vui lòng nhập tên quán.', '店名を入力してください。', '請輸入店名。'));
      return;
    }
    const payload = {
      store_name: shopName,
      owner_name: (String(u.name || '').trim() || undefined),
      contact_value: email || undefined,
      email: email || undefined,
      language: lang || 'ko',
      memo: '로그인 사장님 — 로그인 = 무료 이용 동의 (KAMF 매장 시작)',
      consent_ai_reply: true,
      consent_directory: true,
      source: 'kamf_login'
    };
    if (modalStore && modalStore.id) payload.store_id = String(modalStore.id).slice(0, 120);
    try {
      if (window.KAMF_IKSAN && window.KAMF_IKSAN.regionName) { const rn = window.KAMF_IKSAN.regionName(); if (rn) payload.city = String(rn).slice(0, 120); }
    } catch (e) {}
    const btn = $('#modalConfirm');
    const oldTxt = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = L5('무료로 여는 중…', 'Starting free…', 'Đang bắt đầu…', '無料開始中…', '正在免費開始…'); }
    let ok = false;
    try {
      const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      const timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
      const res = await fetch(CONSENT_API, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : undefined });
      if (timer) clearTimeout(timer);
      let body = null;
      try { body = await res.json(); } catch (e) {}
      if (res.status === 429) throw new Error('rate');
      if (!res.ok || !body || !body.ok) {
        const f = (body && body.fields) ? Object.keys(body.fields).map(function (k) { return k + ' ' + body.fields[k]; }).join(', ') : '';
        throw new Error(f || (body && body.error) || ('HTTP ' + res.status));
      }
      if (!body.receipt_code) throw new Error('no_receipt');
      ok = true;
      consentFinish(modalStore, shopName, body);
    } catch (err) {
      const m = String((err && err.message) || '');
      consentErr(L5('시작하지 못했습니다', 'Could not start', 'Chưa bắt đầu được', '開始できませんでした', '未能開始') +
        (m === 'rate' ? L5(' — 잠시 뒤 다시 시도해 주세요.', ' — please try again shortly.', ' — vui lòng thử lại sau.', ' — しばらくしてからもう一度お試しください。', ' — 請稍後再試。')
                      : ' (' + (m || 'network') + ')' + L5(' — 다시 시도하거나 godori@aidodo.kr 로 알려 주세요.', ' — try again or tell us at godori@aidodo.kr.', ' — thử lại hoặc báo godori@aidodo.kr.', ' — もう一度お試しいただくか godori@aidodo.kr へご連絡ください。', ' — 請再試一次或來信 godori@aidodo.kr。')));
      if (modalStore) modalStore.autoStarted = false;
    } finally {
      if (btn && !ok) { btn.disabled = false; btn.textContent = oldTxt || L5('지금 무료로 시작', 'Start free now', 'Bắt đầu miễn phí ngay', '今すぐ無料で開始', '立即免費開始'); }
    }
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
      const res = await fetch('https://api.aidodo.kr/api/rfq', {
        method: 'POST',
        credentials: 'include', /* .aidodo.kr SSO 쿠키 → 로그인 회원 member_id 귀속 */
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({ site: 'kamf' }, payload)),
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
        status.innerHTML = `<b>${L5('접수하지 못했습니다', 'Not received', 'Chưa tiếp nhận', '受け付けられませんでした', '未能受理')}</b>${T(S.formNet)} <a href="mailto:godori@aidodo.kr?subject=KAMF%20store%20AI%20pilot">godori@aidodo.kr</a>`;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        /* 시간 초과: 접수되었는지 알 수 없으므로 다시 보내지 않는다. */
        status.className = 'form-status err on';
        status.innerHTML = `<b>${L5('확인이 필요합니다', 'Please check', 'Cần kiểm tra', '確認が必要です', '需要確認')}</b>${T(S.formNet)} <a href="mailto:godori@aidodo.kr?subject=KAMF%20store%20AI%20pilot">godori@aidodo.kr</a>`;
      } else {
        /* CORS·네트워크로 응답을 읽을 수 없을 때: 실제 접수되는 form POST로 한 번 더 보낸다. */
        const sent = await postViaHiddenForm(payload);
        status.className = 'form-status ok on';
        status.innerHTML = `<b>${L5('접수 요청 완료', 'Request sent', 'Đã gửi yêu cầu', '受付リクエスト完了', '已送出受理請求')}</b>${T(S.formNet)} <a href="mailto:godori@aidodo.kr?subject=KAMF%20store%20AI%20pilot">godori@aidodo.kr</a>`;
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
      form.action = 'https://api.aidodo.kr/api/rfq';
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
    ai2aiStop();
    ai2ai = { step: 0, running: false, done: false, timer: null, trace: null, at: '' };
    traceLog = [];
    manualOpen = false;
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
    // language — 한 칸 드롭다운(🌐 KO ▾). 헤더가 둘(고객·사장님)이므로 모든 선택기를 같은 applyLang 에 연결한다.
    $$('.lang-btn').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang)));
    $$('.pl-langsel').forEach(function (s) {
      s.addEventListener('change', function () { applyLang(s.value); });
    });

    // view switching — any [data-view] outside the view sections
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-view]');
      if (!el || el.classList.contains('view')) return;
      if (el.tagName === 'A') e.preventDefault();
      /* 고객 화면에서는 사장님 화면 링크가 로그인 모달로 이어진다 */
      if (mode === 'guest') { openLogin(); return; }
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
      switchStore('seoul');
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

    // modal — 로그인 = 무료 이용 동의(체크박스 없음). 비UI 없이 버튼 하나로 시작한다.
    $$('#consentModal [data-close]').forEach(b => b.addEventListener('click', function () { closeConsent(); try { dfHistPopOverlay('modal:consentModal'); } catch (e) {} }));
    const mc = $('#modalConfirm');
    if (mc) mc.addEventListener('click', confirmConsent);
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
    if (!s) { chips.innerHTML = ''; return; }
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

  /* ============================================================
     고객용 플레이스 — 사람 + AI 비서 공용 (기본 첫 화면)
     사장님 관리 화면은 로그인·체험 모드 뒤(#ownerApp)
     ============================================================ */
  /* 공개 플레이스 데이터 — 사장님이 연동(동의)한 매장만 이 객체에 들어간다.
     · seoul(서울식당): 2026-12-23 공개 매장 정보(주소·영업시간·메뉴·사진) 확인값.
       출처는 네이버 플레이스 업체 사진·카카오맵·구글 지도·공공데이터 공개 정보이며,
       가격·영업시간은 변동될 수 있어 화면에도 "공개 정보 기준 · 매장 확인 필요"로 밝힌다.
     · 사진: 매장이 공개 플레이스에 등록한 업체 사진 2장(외관·상차림)을 내려받아 리사이즈했다. */
  const PLACE_DATA = {
    seoul: {
      region: '52140',
      type: 'restaurant',
      tz: 'Asia/Seoul',
      lat: 35.9590134,
      lng: 126.9641655,
      zoom: 16,
      country: 'kr',
      /* kamf_stores(사장님 등록) 의 store_key — 견적·문의 접수(POST /v1/kamf/quote-requests)의 매장 키 (2026-12-25) */
      storeKey: 'seoul-sikdang',
      tags: ['korean'],
      aliases: ['서울식당', 'seoulsikdang', 'seoul sikdang', '서울식당 익산'],
      market: ['KR · 익산', 'KR · Iksan', 'KR · Iksan', 'KR · 益山', 'KR · 益山'],
      name: ['서울식당', 'Seoul Sikdang', 'Nhà hàng Seoul', 'ソウル食堂', '首爾食堂'],
      initial: ['서', 'S', 'S', 'ソ', '首'],
      kind: ['한식 · 고기 · 요리 주점', 'Korean · BBQ · pub', 'Hàn Quốc · thịt nướng · quán nhậu', '韓国・焼肉・居酒屋', '韓式 · 烤肉 · 料理酒館'],
      area: ['전북 익산 신동', 'Sin-dong, Iksan', 'Sin-dong, Iksan', '全北 益山 新洞', '全北 益山 新洞'],
      tag: [
        '익산 신동 한식당 · 생삼겹살 · 생목살 · 제육볶음 · 김치찌개 · 단체석·루프탑',
        'Korean restaurant in Iksan · samgyeopsal, pork neck, jeyuk bokkeum, kimchi jjigae · group seating and rooftop',
        'Quán Hàn Quốc ở Iksan · ba chỉ nướng, thịt cổ heo, jeyuk bokkeum, kimchi jjigae · chỗ ngồi nhóm và sân thượng',
        '益山・新洞の韓国食堂 · サムギョプサル・豚トロ・ジェユクポックム・キムチチゲ · 団体席・屋上',
        '益山新洞韓式餐廳 · 五花肉 · 豬頸肉 · 辣炒豬肉 · 泡菜鍋 · 團體座位與露台'
      ],
      phone: '0507-1340-2450',
      addr: [
        '전북특별자치도 익산시 동서로33길 76 (신동 811-1, 1층)',
        '76 Dongseo-ro 33-gil, Iksan-si, Jeollabuk-do (Sin-dong 811-1, 1F)',
        '76 Dongseo-ro 33-gil, Iksan, Jeollabuk-do (Sin-dong 811-1, tầng 1)',
        '全北特別自治道 益山市 東西路33ギル 76（新洞 811-1・1階）',
        '全北特別自治道 益山市 東西路33街 76（新洞 811-1・1 樓）'
      ],
      addrShort: ['익산 신동', 'Sin-dong, Iksan', 'Sin-dong, Iksan', '益山 新洞', '益山 新洞'],
      map: 'https://maps.google.com/?cid=7983640968865421234',
      external: {
        google: { url: 'https://maps.google.com/?cid=7983640968865421234' },
        naver: { url: 'https://m.place.naver.com/restaurant/1610074553/home' },
        kakao: 'https://place.map.kakao.com/1637577717'
      },
      hours: { open: '10:30', close: '22:00', breakStart: '14:00', breakEnd: '17:00', last: '21:30', closedDow: [0] },
      booking: [
        '아래 온라인 예약 요청 · 전화 0507-1340-2450',
        'Online booking request below · phone 0507-1340-2450',
        'Yêu cầu đặt bàn trực tuyến bên dưới · điện thoại 0507-1340-2450',
        '下のオンライン予約リクエスト · 電話 0507-1340-2450',
        '下方線上訂位申請 · 電話 0507-1340-2450'
      ],
      tzLabel: ['한국 시간(KST)', 'Korea time (KST)', 'giờ Hàn Quốc (KST)', '韓国時間（KST）', '韓國時間（KST）'],
      floors: [
        { t: ['1층', '1F', 'Tầng 1', '1階', '1 樓'], d: ['실내 홀', 'Indoor hall', 'Sảnh trong nhà', '店内ホール', '室內座位區'] },
        { t: ['2층 루프탑', 'Rooftop (2F)', 'Sân thượng (tầng 2)', '2階屋上', '2 樓露台'], d: ['야외 테라스', 'Outdoor terrace', 'Sân thượng ngoài trời', '屋外テラス', '戶外露台'] }
      ],
      parking: ['없음 (전용 주차장 없음)', 'No parking', 'Không có bãi đỗ xe', 'なし（専用駐車場なし）', '無（無專用停車場）'],
      group: ['단체석 있음 · 인원은 매장 확인 필요', 'Group seating available · ask the store for party size', 'Có chỗ ngồi nhóm · hỏi quán về số người', '団体席あり · 人数は店舗に確認', '有團體座位 · 人數請洽店家'],
      menuTitle: ['메뉴와 가격', 'Menu and prices', 'Thực đơn và giá', 'メニューと価格', '菜單與價格'],
      menuSideTitle: ['영업시간 · 이용 안내', 'Hours and notes', 'Giờ mở cửa và lưu ý', '営業時間・ご案内', '營業時間與說明'],
      comesLabel: ['확인 기준', 'Checked', 'Đã kiểm tra', '確認基準', '確認基準'],
      comesWith: ['2026-12-23 공개 매장 정보 기준 · 가격·영업시간은 변동될 수 있음', 'Public store info checked 23 Dec 2026 · prices and hours may change', 'Thông tin quán công khai kiểm tra 23/12/2026 · giá và giờ có thể thay đổi', '2026-12-23 公開店舗情報基準 · 価格・営業時間は変動の可能性あり', '依 2026-12-23 公開店家資訊 · 價格與時間可能變動'],
      features: [
        ['루프탑·테라스', 'rooftop and terrace', 'sân thượng · hiên ngoài trời', '屋上・テラス', '露台 · 戶外座位'],
        ['단체석', 'group seating', 'chỗ ngồi nhóm', '団体席', '團體座位'],
        ['일요일 휴무', 'closed Sundays', 'nghỉ Chủ nhật', '日曜定休', '週日公休']
      ],
      photos: [
        { src: 'assets/seoul-exterior.jpg', thumb: 'assets/seoul-exterior-thumb.jpg', alt: ['서울식당 외관', 'Seoul Sikdang storefront', 'Mặt tiền Nhà hàng Seoul', 'ソウル食堂 外観', '首爾食堂 外觀'] },
        { src: 'assets/seoul-table.jpg', thumb: 'assets/seoul-table-thumb.jpg', alt: ['서울식당 상차림 (삼겹살·김치찌개)', 'Seoul Sikdang table set (pork belly and kimchi stew)', 'Bàn ăn Nhà hàng Seoul (ba chỉ nướng, canh kimchi)', 'ソウル食堂 食卓（サムギョプサル・キムチチゲ）', '首爾食堂 餐桌（五花肉 · 泡菜鍋）'] }
      ],
      gallery: [
        ['외관', 'Storefront', 'Mặt tiền', '外観', '外觀'],
        ['상차림', 'Table set', 'Bàn ăn', '食卓', '餐桌']
      ],
      /* 2026-12-23 공개 정보 대조: 네이버 플레이스(삼겹살 13,000·제육볶음 12,000·김치찌개 10,000),
         카카오맵(김치찌개 10,000·제육볶음 12,000·생삼겹살 13,000·생목살 13,000),
         구글 지도(월~토 10:30~22:00, 일 휴무) 세 곳이 같은 값. 그 밖의 메뉴는 단일 출처뿐이라 넣지 않았다. */
      menu: [
        { n: ['생삼겹살', 'Samgyeopsal (pork belly)', 'Ba chỉ heo tươi', 'サムギョプサル', '五花肉'], p: 13000, cur: 'KRW', d: ['돼지고기 구이', 'Grilled pork belly', 'Thịt ba chỉ nướng', '豚バラ焼き', '烤五花肉'] },
        { n: ['생목살', 'Pork neck', 'Thịt cổ heo tươi', '豚トロ', '豬頸肉'], p: 13000, cur: 'KRW', d: ['돼지고기 구이', 'Grilled pork neck', 'Thịt cổ heo nướng', '豚トロ焼き', '烤豬頸肉'] },
        { n: ['제육볶음', 'Jeyuk bokkeum (spicy stir-fried pork)', 'Jeyuk bokkeum (thịt heo xào cay)', 'ジェユクポックム（豚肉炒め）', '辣炒豬肉'], p: 12000, cur: 'KRW', d: ['매콤한 돼지고기 볶음', 'Spicy stir-fried pork', 'Thịt heo xào cay', '甘辛い豚肉炒め', '香辣炒豬肉'] },
        { n: ['김치찌개', 'Kimchi jjigae (kimchi stew)', 'Canh kimchi', 'キムチチゲ', '泡菜鍋'], p: 10000, cur: 'KRW', d: ['김치로 끓인 찌개', 'Kimchi stew', 'Canh kimchi', 'キムチ鍋', '泡菜鍋'] }
      ]
    }
  };

  const PL_ICON = {
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s6.5-5.4 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.6 12 21 12 21z"/><circle cx="12" cy="10.6" r="2.4"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 3.5h3l1.5 4-2 1.4a12 12 0 0 0 6.1 6.1l1.4-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M12 7.6V12l3 1.8"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 4L4 6.2V20l5.5-2.2L15 20l5-2.2V4.6L15 6.8z"/><path d="M9.5 4v13.8M15 6.8V20"/></svg>',
    qr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.6" y="3.6" width="6.2" height="6.2" rx="1.4"/><rect x="14.2" y="3.6" width="6.2" height="6.2" rx="1.4"/><rect x="3.6" y="14.2" width="6.2" height="6.2" rx="1.4"/><path d="M14.2 14.2h2.6v2.6h-2.6zM18.4 18.4h2v2h-2zM18.4 14.2h2M14.2 18.4v2"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.6 8.6h3l1.4-2.2h6l1.4 2.2h3v9.2H3.6z"/><circle cx="11.6" cy="12.8" r="2.8"/></svg>',
    ai: '<img class="pl-ai-ic" src="/assets/aidodo-logo-mark.png" alt="" width="512" height="269" style="height:1.05em;width:auto;max-width:none;vertical-align:-.15em;display:inline-block;flex:0 0 auto" loading="eager" decoding="sync" fetchpriority="high">',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h8.5L19 8v12.5H6z"/><path d="M14 3.5V8h5M9 12h7M9 15.5h5"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15.4V4.2M8.4 7.6L12 4l3.6 3.6"/><path d="M5 13.6v5.8h14v-5.8"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 6.6V5a1.6 1.6 0 0 0-1.6-1.6H5A1.6 1.6 0 0 0 3.4 5v8.4A1.6 1.6 0 0 0 5 15h1.6"/></svg>',
    people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8.4" r="3"/><path d="M3.4 19.4c0-3 2.5-4.8 5.6-4.8s5.6 1.8 5.6 4.8"/><path d="M15.6 5.8a3 3 0 0 1 0 5.6M17.4 14.9c2 .6 3.2 2.1 3.2 4.1"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5V4.5M4 19.5h16"/><path d="M8 16V11M12 16V7M16 16v-3.4"/></svg>',
    store: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5V20h16V9.5"/><path d="M3 9.5L5.2 4h13.6L21 9.5z"/><path d="M9.5 20v-5.5h5V20"/></svg>',
    key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8.2" cy="15.8" r="3.6"/><path d="M10.8 13.2L19 5M15.6 5h4v4"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>'
  };

  const DOW_L = [
    ['일', '월', '화', '수', '목', '금', '토'],
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
    ['日', '月', '火', '水', '木', '金', '土'],
    ['週日', '週一', '週二', '週三', '週四', '週五', '週六']
  ];

  let plTab = 'home';
  let plStore = 'seoul';
  let plView = 'dir';
  let dirQuery = '';
  let dirFilter = 'all';
  let dirChip = '';
  let dirSit = '';
  let dirDebounce = null;
  let plOverride = null;
  let plChats = { home: [], reserve: [] };
  let plAiReadTab = 'json';
  let llmsCache = null;
  let mode = 'guest';
  let plRules = [];
  let rvDemo = { google: false, naver: false };
  let rvUrls = { google: '', naver: '' };
  let plReview = { rating: 0, note: '', draft: null, author: '', save: null, saving: false };
  let guestReviews = [];
  /* KAMF 실서버 리뷰 저장·목록 — api.aidodo.kr/v1/kamf/reviews (v1.8.0부터 작성자 member_id 기록)
     로그인 상태(SSO 쿠키)로 저장하면 서버가 author_member_id 를 남기고, 본인 리뷰만 수정·삭제할 수 있다. */
  const API_BASE = String(window.AIDODO_API_BASE || 'https://api.aidodo.kr').replace(/\/+$/, '');
  const KAMF_REVIEWS_API = API_BASE + '/v1/kamf/reviews';
  const MY_REVIEWS_KEY = 'kamf.myreviews.v1';
  let plKamf = { key: '', count: null, avg: null, reviews: [], loading: false, error: '', at: 0 };
  let plRateForce = false; /* 저장 직후 실시간 평점 비교 카드의 KAMF 칸을 강제 재조회 */
  let plEdit = null; /* 본인 리뷰 수정 중인 상태 {id, rating, content, saving} */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }
  function dowName(i) {
    const row = DOW_L[LI[lang]] || DOW_L[0];
    return row[i] || '';
  }
  function toMin(s) {
    const p = String(s || '0:0').split(':');
    return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0);
  }
  function nowInTz(tz) {
    let parts;
    try {
      parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz || 'Asia/Seoul', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    } catch (e) {
      parts = new Intl.DateTimeFormat('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    }
    const get = (t) => { const p = parts.filter((x) => x.type === t)[0]; return p ? p.value : ''; };
    const map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const dow = map[get('weekday')];
    const h = (parseInt(get('hour'), 10) || 0) % 24;
    const m = parseInt(get('minute'), 10) || 0;
    return { dow: typeof dow === 'number' ? dow : 0, h: h, m: m, min: h * 60 + m, hhmm: (h < 10 ? '0' + h : h) + ':' + (m < 10 ? '0' + m : m) };
  }
  function kstNow() { return nowInTz('Asia/Seoul'); }
  function storeNow() { return nowInTz(PLACE_DATA[plStore] ? PLACE_DATA[plStore].tz : 'Asia/Seoul'); }

  function plDataFor(key) {
    const k = PLACE_DATA[key] ? key : '';
    const b = PLACE_DATA[k] || (key === OW_DEMO_KEY && mode === 'owner' ? owDemoStore() : null);
    if (!b) return null;   /* 연동된 매장이 없으면 플레이스 데이터도 없다 */
    const o = (k === 'seoul' && plOverride) ? plOverride : {};
    const hours = Object.assign({}, b.hours, o.hours || {});
    if (o.closedDow !== undefined) hours.closedDow = o.closedDow;
    const addrText = o.addrText ? [o.addrText, o.addrText, o.addrText, o.addrText, o.addrText] : b.addr;
    const phone = o.phone || b.phone;
    return Object.assign({}, b, {
      id: k,
      phone: phone,
      phoneHref: 'tel:' + phone.replace(/[^0-9+]/g, ''),
      addr: addrText,
      hours: hours,
      menu: b.menu.map(function (m, i) {
        var p = (o.prices && o.prices[i] != null) ? o.prices[i] : m.p;
        /* 체험 모드 가격 수정은 그 코스의 첫 시간(예: 60분) 가격에 반영한다. */
        var durs = m.durs ? m.durs.map(function (x, j) { return [x[0], j === 0 ? p : x[1]]; }) : null;
        return Object.assign({}, m, { p: p, durs: durs });
      })
    });
  }
  function plData() { return plDataFor(plStore); }
  function vndText(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '₫';
  }
  function moneyNum(n, cur) {
    return cur === 'VND' ? vndText(n) : priceText(n);
  }
  function moneyText(m) {
    return moneyNum(m ? m.p : 0, m ? m.cur : null);
  }
  /* 코스 하나에 시간이 여럿이면(예: 90분 400K / 120분 530K) 시간-가격을 함께 보여 준다. */
  function durName(min) {
    return lang === 'ko' ? min + '분' : lang === 'vi' ? min + ' phút' : lang === 'ja' ? min + '分' : lang === 'zh' ? min + ' 分' : min + ' min';
  }
  function menuPrice(m) {
    if (m && m.durs && m.durs.length) {
      return m.durs.map(function (d) { return durName(d[0]) + ' ' + moneyNum(d[1], m.cur); }).join(' · ');
    }
    return moneyText(m);
  }
  /* 카드·홍보물에는 가장 짧은 코스 한 줄만 쓴다. */
  function menuFirst(m) {
    if (!m) return '';
    if (m.durs && m.durs.length) return durName(m.durs[0][0]) + ' ' + moneyNum(m.durs[0][1], m.cur);
    return moneyText(m);
  }
  function menuTopList(d) {
    var all = (d && d.menu) || [];
    var tops = all.filter(function (m) { return m.top; }).sort(function (a, b) { return a.top - b.top; });
    return tops.concat(all.filter(function (m) { return !m.top; }));
  }

  function closedDaysText() {
    const dows = (plData().hours.closedDow || []).slice();
    if (!dows.length) return L5('휴무일 없음', 'no closing day', 'không có ngày nghỉ', '定休日なし', '無公休');
    if (dows.length === 1 && dows[0] === 0) return L5('일요일', 'Sundays', 'Chủ nhật', '日曜日', '週日');
    return dows.map(function (d) { return dowName(d); }).join('·');
  }
  function openDaysText() {
    const dows = plData().hours.closedDow || [];
    return dows.length === 1 && dows[0] === 0
      ? L5('월~토', 'Mon–Sat', 'T2–T7', '月〜土', '週一至週六')
      : L5('매일', 'daily', 'hằng ngày', '毎日', '每日');
  }
  function hoursLine() {
    const h = plData().hours;
    return openDaysText() + ' ' + h.open + '–' + h.close;
  }
  function priceText(n) {
    const s = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return lang === 'ko' ? s + '원' : lang === 'ja' ? s + 'ウォン' : lang === 'zh' ? s + ' 韓元' : lang === 'vi' ? s + ' KRW' : 'KRW ' + s;
  }

  function plState() {
    const d = plData();
    const h = d.hours;
    const n = storeNow();
    const o = toMin(h.open), c = toMin(h.close), bs = toMin(h.breakStart), be = toMin(h.breakEnd);
    const closed = (h.closedDow || []).indexOf(n.dow) >= 0;
    if (closed) {
      return {
        kind: 'closed', tone: 'off', now: n,
        label: L5('오늘 휴무', 'Closed today', 'Hôm nay nghỉ', '本日定休', '今日公休'),
        detail: L5('정기휴무입니다 · 다음 영업일 ' + h.open + ' 오픈', 'Weekly closing day · opens ' + h.open + ' on the next business day', 'Nghỉ định kỳ · mở cửa ' + h.open + ' ngày làm việc kế tiếp', '定休日です · 次の営業日 ' + h.open + ' 開店', '固定公休 · 下一個營業日 ' + h.open + ' 開始')
      };
    }
    if (n.min < o) {
      return {
        kind: 'before', tone: 'soon', now: n,
        label: L5('영업 전', 'Opens later', 'Chưa mở cửa', '営業前', '尚未營業'),
        detail: L5('오늘 ' + h.open + '에 엽니다', 'Opens today at ' + h.open, 'Hôm nay mở lúc ' + h.open, '本日 ' + h.open + ' 開店', '今日 ' + h.open + ' 開始營業')
      };
    }
    if (h.breakStart && h.breakEnd && n.min >= bs && n.min < be) {
      return {
        kind: 'break', tone: 'soon', now: n,
        label: L5('브레이크타임', 'On break', 'Đang nghỉ', '休憩中', '休息時間'),
        detail: L5('브레이크타임입니다 · ' + h.breakEnd + '에 다시 엽니다', 'Break time · reopens at ' + h.breakEnd, 'Đang nghỉ · mở lại lúc ' + h.breakEnd, '休憩時間です · ' + h.breakEnd + ' に再開', '休息時間 · ' + h.breakEnd + ' 重新開始')
      };
    }
    if (n.min >= c) {
      return {
        kind: 'after', tone: 'off', now: n,
        label: L5('영업 종료', 'Closed now', 'Đã đóng cửa', '営業終了', '已打烊'),
        detail: L5('오늘 영업이 끝났습니다 · 다음 영업일 ' + h.open + ' 오픈', 'Closed for today · opens ' + h.open + ' on the next business day', 'Hôm nay đã hết giờ · mở cửa ' + h.open + ' ngày làm việc kế tiếp', '本日の営業は終了しました · 次の営業日 ' + h.open + ' 開店', '今日營業結束 · 下一個營業日 ' + h.open + ' 開始')
      };
    }
    return {
      kind: 'open', tone: 'on', now: n,
      label: L5('영업 중', 'Open now', 'Đang mở cửa', '営業中', '營業中'),
      detail: h.last
        ? L5('지금 영업 중 · ' + h.close + '까지 · 라스트오더 ' + h.last, 'Open now · until ' + h.close + ' · last order ' + h.last, 'Đang mở · đến ' + h.close + ' · nhận món cuối ' + h.last, '営業中 · ' + h.close + ' まで · ラストオーダー ' + h.last, '營業中 · 至 ' + h.close + ' · 最後點餐 ' + h.last)
        : L5('지금 영업 중 · ' + h.close + '까지', 'Open now · until ' + h.close, 'Đang mở · đến ' + h.close, '営業中 · ' + h.close + ' まで', '營業中 · 至 ' + h.close)
    };
  }

  /* ---------------- 고객용 페이지 렌더 ---------------- */
  const PL_TAB_KEYS = ['home', 'menu', 'reserve', 'info'];
  function plTabLabel(k) {
    return {
      home: L5('홈', 'Home', 'Trang chủ', 'ホーム', '首頁'),
      menu: L5('메뉴', 'Menu', 'Thực đơn', 'メニュー', '菜單'),
      reserve: L5('예약·문의', 'Bookings', 'Đặt bàn · hỏi', '予約・問い合わせ', '訂位 · 詢問'),
      info: L5('정보', 'Info', 'Thông tin', '情報', '資訊')
    }[k] || k;
  }

  function plHero(d, st) {
    return '' +
      '<section class="pl-hero">' +
        '<div class="pl-hero-in">' +
          '<p class="pl-kicker">' +
            '<span class="pl-badge-confirmed">' + L5('사장님 확인 완료', 'Owner-confirmed', 'Chủ quán đã xác nhận', 'オーナー確認済み', '老闆已確認') + '</span>' +
            '<span>' + L5('KAMF Place', 'KAMF Place', 'KAMF Place', 'KAMF Place', 'KAMF Place') + '</span>' +
            '<span class="pl-dot" aria-hidden="true"></span>' +
            '<span>' + T(d.kind) + ' · ' + T(d.area) + '</span>' +
            '<button type="button" class="pl-badge-ai" data-aitalk="' + esc(plKey()) + '" title="' + esc(AI_TALK_TIP()) + '">' + PL_ICON.ai + L5('내 AI 비서와 대화', 'Talk with my AI assistant', 'Trò chuyện với trợ lý AI', '自分のAI秘書と話す', '與我的 AI 助理對話') + '</button>' +
            '<span class="pl-badge-ready" title="' + esc(AI_TALK_TIP()) + '">' + L5('AI 비서 노출 완비', 'AI-assistant ready', 'Sẵn sàng cho trợ lý AI', 'AI秘書対応済み', 'AI 助理可讀') + '</span>' +
            '<button type="button" class="pl-badge-ai ghost" data-aropen>' + PL_ICON.doc + L5('AI가 읽는 정보', 'What AI reads', 'Thông tin AI đọc', 'AIが読む情報', 'AI 讀取的資訊') + '</button>' +
          '</p>' +
          '<h1 class="pl-h1">' + T(d.name) + '</h1>' +
          '<p class="pl-tag">' + T(d.tag) + '</p>' +
          '<div class="pl-statusrow">' +
            '<span class="pl-stat ' + st.tone + '" data-pl-stat><i aria-hidden="true"></i>' + st.label + '</span>' +
            '<span class="pl-stat-detail" data-pl-statdetail>' + st.detail + '</span>' +
          '</div>' +
          '<div class="pl-facts">' +
            '<span>' + PL_ICON.pin + esc(T(d.addrShort)) + '</span>' +
            '<span>' + PL_ICON.phone + esc(d.phone) + '</span>' +
            '<span>' + PL_ICON.clock + hoursLine() + '</span>' +
          '</div>' +
          '<div class="pl-quick">' +
            '<a class="pl-q call" href="' + d.phoneHref + '">' + PL_ICON.phone + '<span>' + L5('전화하기', 'Call', 'Gọi điện', '電話する', '打電話') + '</span><em>' + esc(d.phone) + '</em></a>' +
            '<a class="pl-q" href="' + d.map + '" target="_blank" rel="noopener">' + PL_ICON.map + '<span>' + L5('지도·길찾기', 'Directions', 'Chỉ đường', '地図・経路', '地圖 · 路線') + '</span><em>Google Maps</em></a>' +
            '<button type="button" class="pl-q" data-share>' + PL_ICON.qr + '<span>' + L5('QR·공유', 'QR · Share', 'QR · Chia sẻ', 'QR・共有', 'QR · 分享') + '</span><em>' + L5('링크·QR', 'link and QR', 'liên kết · QR', 'リンク・QR', '連結 · QR') + '</em></button>' +
          '</div>' +
          '<div class="pl-shared">' +
            '<span class="pl-shared-ic">' + PL_ICON.people + '</span>' +
            '<p>' + L5('<b>사람에게는</b> 이 플레이스 페이지로, <b>손님의 AI 비서에게는</b> 같은 매장 정보를 JSON-LD · llms.txt로 읽히게 합니다.', '<b>People</b> read this place page; <b>your guests’ AI assistants</b> read the same store facts through JSON-LD and llms.txt.', '<b>Người</b> đọc trang này; <b>trợ lý AI của khách</b> đọc cùng thông tin qua JSON-LD và llms.txt.', '<b>人には</b>このプレイスページ、<b>お客様のAI秘書には</b>同じ店舗情報をJSON-LD・llms.txtで読ませます。', '<b>人</b>看這個頁面，<b>客人的 AI 助理</b>則透過 JSON-LD 與 llms.txt 讀取同一份店家資訊。') + '</p>' +
            '<button type="button" class="pl-shared-btn" data-aropen>' + PL_ICON.doc + L5('AI가 읽는 정보 보기', 'See what AI reads', 'Xem thông tin AI đọc', 'AIが読む情報を見る', '查看 AI 讀取的資訊') + '</button>' +
          '</div>' +
        '</div>' +
        plGallery(d) +
      '</section>';
  }

  function plGallery(d) {
    const items = (d && d.gallery) ? d.gallery : [];
    const photos = (d && d.photos) ? d.photos : [];
    /* 사장님이 보낸 실제 사진이 있으면 그 사진을 먼저 보여 주고, 남은 자리는 예전처럼 빈 칸으로 둔다. */
    const rest = items.slice(photos.length);
    return '<div class="pl-gallery">' + photos.map(function (p) {
      return '<figure class="pl-ph pl-photo"><img src="' + p.src + '" alt="' + esc(T(p.alt)) + '" loading="lazy" width="960" height="1280"><figcaption>' + esc(T(p.alt)) + '</figcaption></figure>';
    }).join('') + rest.map(function (t) {
      return '<div class="pl-ph">' + PL_ICON.cam + '<b>' + T(t) + '</b><em>' + L5('사진 준비 중', 'photo coming', 'đang chuẩn bị ảnh', '写真準備中', '照片準備中') + '</em></div>';
    }).join('') + '</div>' +
      (photos.length
        ? '<p class="pl-galnote">' + L5('매장이 공개 플레이스에 등록한 실제 매장 사진입니다(2026-12-23 확인).', 'Real store photos from the store’s public listing (checked 23 Dec 2026).', 'Ảnh thật do quán đăng trên trang công khai (kiểm tra 23/12/2026).', '店舗が公開プレイスに登録した実際の写真です（2026-12-23確認）。', '店家在公開店家頁面登錄的實際照片（2026-12-23 確認）。') + '</p>'
        : '<p class="pl-galnote">' + L5('사장님이 실제 매장 사진을 등록하면 이 자리에 표시됩니다. 지금은 예시 이미지 대신 빈 자리로 둡니다.', 'Real photos appear here once the owner adds them. Until then these stay empty rather than using sample images.', 'Ảnh thật sẽ hiện ở đây khi chủ quán tải lên. Hiện tại để trống thay vì dùng ảnh mẫu.', 'オーナーが実際の写真を登録するとここに表示されます。現在はサンプル画像を使わず空欄にしています。', '老闆上傳實際照片後會顯示在這裡。目前先留白，不使用範例圖片。') + '</p>');
  }

  function plTabs() {
    return '<nav class="pl-tabs" aria-label="' + L5('매장 페이지 탭', 'Store page tabs', 'Tab trang quán', '店舗ページタブ', '店家頁面分頁') + '">' +
      PL_TAB_KEYS.map(function (k) {
        const on = k === plTab;
        return '<button type="button" class="pl-tab' + (on ? ' is-on' : '') + '" data-ptab="' + k + '"' + (on ? ' aria-current="page"' : '') + '>' + plTabLabel(k) + '</button>';
      }).join('') + '</nav>';
  }

  function plKvRow(k, v) {
    return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>';
  }

  function plCardHours(d, st) {
    const h = d.hours;
    const rows = [plKvRow(L5('영업', 'Hours', 'Giờ mở', '営業', '營業'), openDaysText() + ' ' + h.open + '–' + h.close)];
    if (h.breakStart && h.breakEnd) rows.push(plKvRow(L5('브레이크', 'Break', 'Nghỉ', '休憩', '休息'), h.breakStart + '–' + h.breakEnd));
    if (h.last) rows.push(plKvRow(L5('라스트오더', 'Last order', 'Món cuối', 'ラストオーダー', '最後點餐'), h.last));
    rows.push(plKvRow(L5('휴무', 'Closed', 'Nghỉ', '定休日', '公休'), closedDaysText()));
    const tzNote = T(d.tzLabel) + L5(' 기준으로 지금 상태를 계산합니다. 지금 ', ' — status is calculated in that timezone. Now ', ' — trạng thái tính theo múi giờ đó. Hiện ', ' 基準で現在の状態を計算します。現在 ', ' 時區計算目前狀態，現在 ') + st.now.hhmm;
    return '<div class="pl-card">' +
      '<h3>' + PL_ICON.clock + L5('영업시간', 'Opening hours', 'Giờ mở cửa', '営業時間', '營業時間') + '</h3>' +
      '<div class="pl-statusrow" style="margin-top:10px"><span class="pl-stat ' + st.tone + '" data-pl-stat><i aria-hidden="true"></i>' + st.label + '</span><span class="pl-stat-detail" data-pl-statdetail>' + st.detail + '</span></div>' +
      '<dl class="pl-kv">' + rows.join('') + '</dl>' +
      '<p class="pl-note" data-pl-clocknote>' + tzNote + '</p>' +
      '</div>';
  }

  function plCardStore(d) {
    const rows = [
      plKvRow(L5('주소', 'Address', 'Địa chỉ', '住所', '地址'), esc(T(d.addr))),
      plKvRow(L5('전화', 'Phone', 'Điện thoại', '電話', '電話'), '<a href="' + d.phoneHref + '">' + esc(d.phone) + '</a>'),
      plKvRow(L5('예약', 'Bookings', 'Đặt bàn', '予約', '訂位'), d.booking ? T(d.booking) : L5('전화 예약', 'By phone', 'Qua điện thoại', '電話予約', '電話訂位') + ' · ' + esc(d.phone))
    ];
    if (d.floors && d.floors.length) rows.push(plKvRow(L5('좌석', 'Seating', 'Chỗ ngồi', '席', '座位'), d.floors.map(function (f) { return T(f.t) + ' ' + T(f.d); }).join(' · ')));
    if (d.group) rows.push(plKvRow(L5('단체', 'Groups', 'Nhóm', '団体', '團體'), T(d.group)));
    if (d.parking) rows.push(plKvRow(L5('주차', 'Parking', 'Đỗ xe', '駐車場', '停車'), esc(T(d.parking))));
    if (d.langs) rows.push(plKvRow(L5('응대 언어', 'Languages', 'Ngôn ngữ', '対応言語', '服務語言'), esc(T(d.langs))));
    return '<div class="pl-card">' +
      '<h3>' + PL_ICON.store + L5('매장 정보', 'Store details', 'Thông tin quán', '店舗情報', '店家資訊') + '</h3>' +
      '<dl class="pl-kv">' + rows.join('') + '</dl>' +
      '<div class="pl-actions">' +
        '<a class="pl-btn p" href="' + d.phoneHref + '">' + PL_ICON.phone + L5('전화하기', 'Call', 'Gọi điện', '電話する', '打電話') + '</a>' +
        '<a class="pl-btn" href="' + d.map + '" target="_blank" rel="noopener">' + PL_ICON.map + L5('지도에서 보기', 'Open in Maps', 'Mở bản đồ', '地図で見る', '在地圖開啟') + '</a>' +
      '</div>' +
      '</div>';
  }

  function plDuo(d) {
    const spa = !!(d && d.type === 'spa');
    const aiLd = L5('JSON-LD(Restaurant) — 이름·주소·전화·영업시간·메뉴 가격', 'JSON-LD (Restaurant) — name, address, phone, hours, menu prices', 'JSON-LD (Restaurant) — tên, địa chỉ, điện thoại, giờ, giá món', 'JSON-LD（Restaurant）— 名称・住所・電話・営業時間・メニュー価格', 'JSON-LD（Restaurant）— 名稱、地址、電話、營業時間、菜單價格');
    const aiMgr = L5('AI 매장 매니저 — 영업시간 확인·메뉴 추천·예약 문의 응답', 'AI store manager — checks hours, suggests menu, takes booking questions', 'AI quản lý quán — kiểm tra giờ, gợi ý món, nhận câu hỏi đặt bàn', 'AI店舗マネージャー — 営業時間の確認・メニュー提案・予約の問い合わせ対応', 'AI 店家管理者 — 查營業時間、推薦菜單、回應訂位詢問');
    return '<div class="pl-duo">' +
      '<div class="pl-duo-col">' +
        '<p class="pl-duo-h">' + PL_ICON.people + L5('사람이 보는 것', 'What people see', 'Người xem gì', '人が見るもの', '人看到的') + '</p>' +
        '<b>' + L5('네이버·구글 플레이스처럼 읽히는 매장 페이지', 'A store page as readable as Naver or Google Place', 'Trang quán dễ đọc như Naver hay Google Place', 'ネイバー・グーグルプレイスのように読める店舗ページ', '像 Naver、Google 店家頁一樣好讀') + '</b>' +
        '<ul>' +
          '<li>' + L5('홈 · 메뉴 · 예약·문의 · 정보 4개 탭', 'Four tabs: home, menu, bookings, info', 'Bốn tab: trang chủ, thực đơn, đặt bàn, thông tin', 'ホーム・メニュー・予約・情報の4タブ', '首頁、菜單、訂位、資訊四個分頁') + '</li>' +
          '<li>' + L5('현재 영업 상태를 실시간 계산해 표시', 'Live opening status, calculated now', 'Trạng thái mở cửa tính theo thời gian thực', '現在の営業状態をリアルタイム表示', '即時計算並顯示營業狀態') + '</li>' +
          '<li>' + L5('전화 · 지도 · QR 공유', 'Call, map and QR share', 'Gọi, bản đồ, chia sẻ QR', '電話・地図・QR共有', '電話、地圖、QR 分享') + '</li>' +
        '</ul>' +
      '</div>' +
      '<div class="pl-duo-col ai">' +
        '<p class="pl-duo-h">' + PL_ICON.ai + L5('AI 비서가 읽는 것', 'What AI assistants read', 'Trợ lý AI đọc gì', 'AI秘書が読むもの', 'AI 助理讀到的') + '</p>' +
        '<b>' + L5('같은 매장 정보를 구조화된 형태로', 'The same store facts, in a machine-readable form', 'Cùng thông tin, ở dạng máy đọc được', '同じ店舗情報を構造化した形で', '同一份店家資訊，結構化呈現') + '</b>' +
        '<ul>' +
          '<li>' + aiLd + '</li>' +
          '<li>' + L5('llms.txt — AI가 인용할 수 있는 매장 요약', 'llms.txt — a store summary AI can cite', 'llms.txt — bản tóm tắt để AI trích dẫn', 'llms.txt — AIが引用できる店舗要約', 'llms.txt — 可供 AI 引用的店家摘要') + '</li>' +
          '<li>' + aiMgr + '</li>' +
        '</ul>' +
        '<div class="pl-actions"><button type="button" class="pl-btn" data-aropen>' + PL_ICON.doc + L5('AI가 읽는 정보 보기', 'See what AI reads', 'Xem thông tin AI đọc', 'AIが読む情報を見る', '查看 AI 讀取的資訊') + '</button></div>' +
      '</div>' +
    '</div>';
  }

  /* ---------------- 손님 의견 → AI 리뷰 초안 (사람 중심) ---------------- */
  function plPolish(note) {
    const parts = String(note || '').split(/[,،،;；\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    return parts.map(function (p) {
      return /[.!?。！？]$/.test(p) ? p : p + '.';
    }).join(' ');
  }

  function showcasePrompt(d) {
    const name = T(d.name);
    const summary = (plReview.draft || plReview.note || '').replace(/\n/g, ' ');
    const url = 'https://showcase.aidodo.kr/?from=kamf&store=' + encodeURIComponent(name) + '&summary=' + encodeURIComponent(summary.slice(0, 300));
    return '<div class="sc-prompt" id="scPrompt" data-scurl="' + esc(url) + '">' +
      '<p class="sc-prompt-q">' + L5('오늘 KAMF에서 있었던 일을 내 쇼케이스(showcase.aidodo.kr) 일기에도 옮겨 둘까요?', 'Shall we copy what happened on KAMF today into your Showcase diary (showcase.aidodo.kr)?', 'Bạn có muốn chép việc hôm nay trên KAMF vào nhật ký Showcase (showcase.aidodo.kr) không?', '今日KAMFであったことを、ご自分のショーケース（showcase.aidodo.kr）の日記にも移しますか？', '要把今天在 KAMF 發生的事也移到您的 Showcase（showcase.aidodo.kr）日記嗎？') + '</p>' +
      '<p class="sc-prompt-d">' + L5('매장명과 방문 요약만 넘어가고, 옮길지는 언제든 다시 고를 수 있습니다.', 'Only the store name and visit summary are passed along, and you can decide again any time.', 'Chỉ tên quán và tóm tắt buổi ghé được chuyển sang, và bạn có thể quyết định lại bất cứ lúc nào.', '店名と訪問の要約だけが渡り、移すかどうかはいつでも選び直せます。', '只會帶入店名與到訪摘要，之後隨時可以再決定。') + '</p>' +
      '<div class="sc-prompt-acts">' +
        '<button type="button" class="pl-btn" data-scstay>' + L5('아니오, 여기만', 'No, keep it here', 'Không, chỉ ở đây', 'いいえ、ここだけ', '不，只留在這裡') + '</button>' +
        '<a class="pl-btn p" href="' + esc(url) + '" target="_blank" rel="noopener" data-scmove>' + L5('쇼케이스 일기로 옮기기 →', 'Move to the Showcase diary →', 'Chuyển sang nhật ký Showcase →', 'ショーケース日記へ移す →', '移到 Showcase 日記 →') + '</a>' +
        '<button type="button" class="pl-btn" data-sccopy>' + PL_ICON.copy + L5('링크 복사', 'Copy link', 'Sao chép liên kết', 'リンクをコピー', '複製連結') + '</button>' +
      '</div></div>';
  }

  function plKey() { return PLACE_DATA[plStore] ? plStore : (Object.keys(PLACE_DATA)[0] || (mode === 'owner' ? OW_DEMO_KEY : '')); }

  /* 리뷰 카드의 입력값을 상태로 읽어 둔다(별점 클릭·초안·저장 모두 같은 값을 쓰게). */
  function plReviewRead() {
    const ta = document.querySelector('[data-rvwnote]');
    if (ta) plReview.note = ta.value;
    const au = document.querySelector('[data-rvwauthor]');
    if (au) plReview.author = au.value.trim();
    return plReview;
  }
  function plComposeDraft(d) {
    return T(d.name) + ' · ★' + plReview.rating + '/5\n' + plPolish(plReview.note);
  }
  /* 카드 안의 초안·저장 영역만 다시 그린다(전체 재렌더 없이). */
  function plPaintReview() {
    const out = document.querySelector('#plRvwOut');
    if (out) out.innerHTML = plReviewOut(plData());
  }

  function plAvgText(v) {
    const n = Number(v);
    if (v == null || !isFinite(n)) return '';
    return String(Math.round(n * 10) / 10);
  }
  function plCountText(n, avg) {
    const unit = L5('리뷰 ' + n + '건', n + (Number(n) === 1 ? ' review' : ' reviews'), n + ' đánh giá', '口コミ ' + n + '件', n + ' 則評論');
    const a = plAvgText(avg);
    return a ? '★ ' + a + ' · ' + unit : unit;
  }
  function plTimeText(iso) {
    const t = new Date(iso);
    if (isNaN(t.getTime())) return '';
    const p = function (n) { return ('0' + n).slice(-2); };
    return t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()) + ' ' + p(t.getHours()) + ':' + p(t.getMinutes());
  }

  /* 등록된 KAMF 리뷰 목록 (GET /v1/kamf/reviews) */
  function plKamfListHTML() {
    const k = plKamf;
    const same = k.key === plKey();
    const head = '<div class="pl-kamf-h"><b>' + L5('등록된 KAMF 리뷰', 'Reviews registered on KAMF', 'Đánh giá đã đăng trên KAMF', 'KAMFに登録された口コミ', '已登錄的 KAMF 評論') + '</b>' +
      (same && k.count > 0 ? '<span>' + esc(plCountText(k.count, k.avg)) + '</span>' : '') + '</div>';
    let body;
    if (!same || (k.loading && !k.reviews.length)) {
      body = '<p class="pl-kamf-empty">' + L5('등록된 리뷰를 불러오는 중입니다…', 'Loading the reviews…', 'Đang tải đánh giá…', '口コミを読み込んでいます…', '正在載入評論…') + '</p>';
    } else if (k.error) {
      body = '<p class="pl-kamf-empty">' + esc(k.error) + '</p>';
    } else if (!k.reviews.length) {
      body = '<p class="pl-kamf-empty">' + L5('아직 등록된 KAMF 리뷰가 없습니다.', 'No KAMF reviews have been registered yet.', 'Chưa có đánh giá KAMF nào được đăng.', 'KAMFに登録された口コミはまだありません。', '目前還沒有登錄的 KAMF 評論。') + '</p>';
    } else {
      body = '<ul class="pl-kamf-ul">' + k.reviews.map(function (r) {
        var mine = isMyReview(r.id);
        var editor = plEdit && plEdit.id === r.id
          ? '<div class="pl-kamf-edit" data-redit="' + esc(r.id) + '">' +
              '<div class="pl-kamf-stars">' + [1,2,3,4,5].map(function (n) {
                return '<button type="button" class="pl-kamf-star' + (n <= (plEdit.rating || 0) ? ' on' : '') + '" data-redstar="' + n + '" aria-label="' + n + ' / 5">★</button>';
              }).join('') + '</div>' +
              '<textarea data-redtext maxlength="500" rows="3">' + esc(plEdit.content || '') + '</textarea>' +
              '<div class="pl-kamf-acts">' +
                '<button type="button" class="pl-kamf-save" data-redsave="' + esc(r.id) + '"' + (plEdit.saving ? ' disabled' : '') + '>' + L5('저장', 'Save', 'Lưu', '保存', '儲存') + '</button>' +
                '<button type="button" class="pl-kamf-cancel" data-redcancel>'
                  + L5('취소', 'Cancel', 'Hủy', 'キャンセル', '取消') + '</button>' +
              '</div>' +
            '</div>'
          : '<p>' + esc(r.content) + '</p>' +
            (mine
              ? '<div class="pl-kamf-acts">' +
                  '<span class="pl-kamf-mine">' + L5('내 리뷰', 'My review', 'Đánh giá của tôi', '自分の口コミ', '我的評論') + '</span>' +
                  '<button type="button" class="pl-kamf-editbtn" data-redit-open="' + esc(r.id) + '">' + L5('수정', 'Edit', 'Sửa', '編集', '修改') + '</button>' +
                  '<button type="button" class="pl-kamf-delbtn" data-rdel="' + esc(r.id) + '">' + L5('삭제', 'Delete', 'Xóa', '削除', '刪除') + '</button>' +
                '</div>'
              : '');
        return '<li data-rid="' + esc(r.id) + '"><div class="pl-kamf-rh"><b>★ ' + esc(r.rating) + '</b>' +
          '<span>' + esc(r.authorName || L5('방문 손님', 'Guest', 'Khách', 'お客様', '訪客')) + '</span>' +
          '<time>' + esc(plTimeText(r.createdAt)) + '</time></div>' + editor + '</li>';
      }).join('') + '</ul>' +
        (k.count != null && k.count > k.reviews.length
          ? '<p class="pl-kamf-empty">' + L5('최근 ' + k.reviews.length + '건을 보여 줍니다.', 'Showing the latest ' + k.reviews.length + '.', 'Hiển thị ' + k.reviews.length + ' mới nhất.', '最新' + k.reviews.length + '件を表示しています。', '顯示最新 ' + k.reviews.length + ' 則。') + '</p>'
          : '');
    }
    return head + body;
  }
  function plKamfPaint() {
    const host = document.getElementById('plRvwList');
    if (host) { host.innerHTML = plKamfListHTML(); plKamfBindList(); }
    plKamfRateSync();
  }

  /* 내가 쓴 리뷰 id 기억 — 서버 GET 은 작성자를 내보내지 않으므로, 저장 응답의 id 를 이 기기에 남겼다가
     목록에서 수정·삭제 버튼을 보여 준다(실제 권한 확인은 서버 PATCH/DELETE 가 한다). */
  function myReviews() {
    try {
      const raw = localStorage.getItem(MY_REVIEWS_KEY);
      const obj = raw ? JSON.parse(raw) : null;
      return obj && typeof obj === 'object' && Array.isArray(obj.ids) ? obj : { ids: [] };
    } catch (e) { return { ids: [] }; }
  }
  function isMyReview(id) {
    if (!id) return false;
    return myReviews().ids.indexOf(String(id)) >= 0;
  }
  function rememberReview(id, storeKey, snap) {
    if (!id) return;
    const m = myReviews();
    if (m.ids.indexOf(String(id)) < 0) m.ids.unshift(String(id));
    m.ids = m.ids.slice(0, 100);
    m.store = storeKey || m.store || null;
    /* 2026-12-22 — [내 리뷰/찜]에서 바로 보여 줄 내 리뷰 사본(이 브라우저에만). */
    if (snap) {
      if (!Array.isArray(m.items)) m.items = [];
      m.items = m.items.filter(function (x) { return String(x.id) !== String(id); });
      m.items.unshift(Object.assign({ id: String(id) }, snap));
      m.items = m.items.slice(0, 30);
    }
    try { localStorage.setItem(MY_REVIEWS_KEY, JSON.stringify(m)); } catch (e) {}
  }
  function forgetReview(id) {
    const m = myReviews();
    m.ids = m.ids.filter(function (x) { return x !== String(id); });
    try { localStorage.setItem(MY_REVIEWS_KEY, JSON.stringify(m)); } catch (e) {}
  }

  function plEditStart(id) {
    const r = (plKamf.reviews || []).filter(function (x) { return String(x.id) === String(id); })[0];
    if (!r) return;
    plEdit = { id: String(id), rating: Number(r.rating) || 5, content: r.content || '', saving: false };
    plKamfPaint();
    const el = document.querySelector('[data-redtext]');
    if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) {} }
  }
  function plEditCancel() {
    plEdit = null;
    plKamfPaint();
  }
  function plEditSave(id) {
    if (!plEdit || plEdit.saving) return;
    const box = document.querySelector('[data-redit="' + id + '"]');
    const ta = box ? box.querySelector('[data-redtext]') : null;
    const content = String((ta && ta.value) || plEdit.content || '').trim();
    if (content.replace(/\s/g, '').length < 2) { toast(plSaveErrorText(400, { error: 'content_too_short' })); return; }
    plEdit.content = content;
    plEdit.saving = true;
    plKamfPaint();
    fetch(KAMF_REVIEWS_API + '/' + encodeURIComponent(id), {
      method: 'PATCH',
      mode: 'cors',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating: plEdit.rating, content: content })
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }, function () { return { ok: r.ok, status: r.status, j: null }; }); })
      .then(function (res) {
        if (!res.ok || (res.j && res.j.ok === false)) {
          plEdit.saving = false;
          plKamfPaint();
          toast(res.status === 403
            ? L5('로그인한 계정의 리뷰만 수정할 수 있습니다.', 'Only reviews of the signed-in account can be edited.', 'Chỉ sửa được đánh giá của tài khoản đang đăng nhập.', 'ログイン中のアカウントの口コミだけ編集できます。', '只能修改目前登入帳戶的評論。')
            : plSaveErrorText(res.status, res.j));
          return;
        }
        const j = res.j || {};
        plKamf = {
          key: plKamf.key,
          count: j.count != null ? j.count : plKamf.count,
          avg: j.avgRating != null ? j.avgRating : plKamf.avg,
          reviews: (plKamf.reviews || []).map(function (x) { return String(x.id) === String(id) ? j.review : x; }),
          loading: false, error: '', at: 0
        };
        plEdit = null;
        plRateForce = true;
        plKamfPaint();
        renderPlace(true);
        plKamfLoad(true);
        toast(L5('리뷰를 수정했습니다.', 'Review updated.', 'Đã sửa đánh giá.', '口コミを編集しました。', '已修改評論。'));
      })
      .catch(function () {
        plEdit.saving = false;
        plKamfPaint();
        toast(plSaveErrorText(0, null));
      });
  }
  function plDeleteReview(id) {
    if (!window.confirm(L5('이 리뷰를 KAMF에서 삭제할까요?', 'Delete this review from KAMF?', 'Xóa đánh giá này khỏi KAMF?', 'この口コミをKAMFから削除しますか？', '要從 KAMF 刪除這則評論嗎？'))) return;
    fetch(KAMF_REVIEWS_API + '/' + encodeURIComponent(id), { method: 'DELETE', mode: 'cors', credentials: 'include' })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }, function () { return { ok: r.ok, status: r.status, j: null }; }); })
      .then(function (res) {
        if (!res.ok || (res.j && res.j.ok === false)) {
          toast(res.status === 403
            ? L5('로그인한 계정의 리뷰만 삭제할 수 있습니다.', 'Only reviews of the signed-in account can be deleted.', 'Chỉ xóa được đánh giá của tài khoản đang đăng nhập.', 'ログイン中のアカウントの口コミだけ削除できます。', '只能刪除目前登入帳戶的評論。')
            : plSaveErrorText(res.status, res.j));
          return;
        }
        const j = res.j || {};
        forgetReview(id);
        plKamf = {
          key: plKamf.key,
          count: j.count != null ? j.count : Math.max(0, (plKamf.count || 1) - 1),
          avg: j.avgRating != null ? j.avgRating : plKamf.avg,
          reviews: (plKamf.reviews || []).filter(function (x) { return String(x.id) !== String(id); }),
          loading: false, error: '', at: 0
        };
        plEdit = null;
        plRateForce = true;
        plKamfPaint();
        renderPlace(true);
        plKamfLoad(true);
        toast(L5('리뷰를 삭제했습니다.', 'Review deleted.', 'Đã xóa đánh giá.', '口コミを削除しました。', '已刪除評論。'));
      })
      .catch(function () { toast(plSaveErrorText(0, null)); });
  }

  /* 목록의 수정·삭제 버튼 — 한 번만 위임으로 묶는다 */
  function plKamfBindList() {
    const host = document.getElementById('plRvwList');
    if (!host || host.dataset.bound === '1') return;
    host.dataset.bound = '1';
    host.addEventListener('click', function (ev) {
      const tgt = ev.target;
      if (!tgt || !tgt.closest) return;
      const open = tgt.closest('[data-redit-open]');
      if (open) { plEditStart(open.getAttribute('data-redit-open')); return; }
      const del = tgt.closest('[data-rdel]');
      if (del) { plDeleteReview(del.getAttribute('data-rdel')); return; }
      const save = tgt.closest('[data-redsave]');
      if (save) { plEditSave(save.getAttribute('data-redsave')); return; }
      const cancel = tgt.closest('[data-redcancel]');
      if (cancel) { plEditCancel(); return; }
      const star = tgt.closest('[data-redstar]');
      if (star && plEdit) {
        plEdit.rating = Number(star.getAttribute('data-redstar')) || 5;
        const box = star.closest('[data-redit]');
        if (box) {
          Array.prototype.forEach.call(box.querySelectorAll('[data-redstar]'), function (b) {
            b.classList.toggle('on', Number(b.getAttribute('data-redstar')) <= plEdit.rating);
          });
        }
      }
    });
  }
  function plKamfLoad(force) {
    const key = plKey();
    const prev = plKamf;
    const same = prev.key === key;
    if (!force && same && prev.at && (Date.now() - prev.at) < 60 * 1000) return;
    if (prev.loading && same) return;
    plKamf = {
      key: key,
      count: same ? prev.count : null,
      avg: same ? prev.avg : null,
      reviews: same ? prev.reviews : [],
      loading: true,
      error: '',
      at: same ? prev.at : 0
    };
    plKamfPaint();
    fetch(KAMF_REVIEWS_API + '?store_key=' + encodeURIComponent(key) + '&limit=20', { mode: 'cors', cache: 'no-store' })
      .then(function (r) { if (!r.ok) { const e = new Error('http_' + r.status); e.status = r.status; throw e; } return r.json(); })
      .then(function (j) {
        if (!j || j.ok !== true) throw new Error('api');
        if (plKey() !== key) return; /* 그새 매장이 바뀌었으면 버린다 */
        plKamf = { key: key, count: j.count, avg: j.avgRating, reviews: j.reviews || [], loading: false, error: '', at: Date.now() };
        plKamfPaint();
      })
      .catch(function () {
        if (plKey() !== key) return;
        plKamf = {
          key: key, count: plKamf.count, avg: plKamf.avg, reviews: plKamf.reviews,
          loading: false,
          error: L5('등록된 KAMF 리뷰를 불러오지 못했습니다. 잠시 후 다시 열어 주세요.', 'Could not load the KAMF reviews. Please try again shortly.', 'Không tải được đánh giá KAMF. Vui lòng mở lại sau.', 'KAMFの口コミを読み込めませんでした。しばらくして再度お試しください。', '無法載入 KAMF 評論，請稍後再試。'),
          at: 0
        };
        plKamfPaint();
      });
  }

  function plSaveErrorText(status, j) {
    const code = (j && j.error) || '';
    if (status === 429 || code === 'rate_limited') return L5('저장 요청이 잠시 몰렸습니다. 1시간 뒤 다시 시도해 주세요.', 'Too many saves from this connection. Try again in an hour.', 'Quá nhiều lượt lưu từ kết nối này. Thử lại sau một giờ.', '保存が集中しています。1時間後に再度お試しください。', '儲存請求過多，請於一小時後再試。');
    if (code === 'content_too_long') return L5('내용이 500자를 넘습니다. 조금 줄여 주세요.', 'The text is over 500 characters. Please shorten it.', 'Nội dung vượt 500 ký tự. Vui lòng rút ngắn.', '本文が500文字を超えています。短くしてください。', '內容超過 500 字，請縮短。');
    if (code === 'rating_out_of_range') return L5('별점은 1~5 사이로 골라 주세요.', 'Choose a rating between 1 and 5.', 'Chọn điểm từ 1 đến 5.', '評価は1〜5で選んでください。', '請選擇 1 到 5 的評分。');
    if (code === 'content_required' || code === 'content_too_short') return L5('한 줄 소감을 2자 이상 적어 주세요.', 'Write at least 2 characters.', 'Viết ít nhất 2 ký tự.', '2文字以上で入力してください。', '請至少寫 2 個字。');
    return L5('KAMF 저장에 실패했습니다. 연결을 확인하고 다시 눌러 주세요.', 'Saving to KAMF failed. Check the connection and press again.', 'Lưu vào KAMF thất bại. Kiểm tra kết nối và thử lại.', 'KAMFへの保存に失敗しました。接続を確認して再度押してください。', '儲存到 KAMF 失敗，請確認連線後再按一次。');
  }

  function plSaveContent(d) {
    const raw = String(plReview.draft || plComposeDraft(d));
    const head = T(d.name) + ' · ★' + plReview.rating + '/5\n';
    let body = raw.indexOf(head) === 0 ? raw.slice(head.length) : raw;
    body = body.trim();
    if (body.replace(/\s/g, '').length < 2) body = raw.trim();
    return body.slice(0, 500);
  }

  /* POST /v1/kamf/reviews — 실제 KAMF 매장 리뷰로 등록 */
  function plSaveReview() {
    const d = plData();
    plReviewRead();
    plReview.note = String(plReview.note || '').trim();
    if (!plReview.rating) {
      toast(L5('별점을 먼저 골라 주세요.', 'Choose a rating first.', 'Chọn điểm trước.', '先に評価を選んでください。', '請先選擇評分。'));
      return;
    }
    if (!plReview.note) {
      toast(L5('한 줄 소감을 적어 주세요. AI는 내용을 지어내지 않습니다.', 'Write one line first — the AI does not invent content.', 'Hãy viết một dòng trước — AI không bịa nội dung.', 'ひとことを先に入力してください。AIは内容を創作しません。', '請先寫一句感想，AI 不會憑空生成內容。'));
      return;
    }
    plReview.draft = plComposeDraft(d); /* 입력한 소감·별점으로 저장 직전에 다시 맞춘다 */
    plReview.saving = true;
    plReview.save = null;
    plPaintReview();
    const body = {
      store_key: plKey(),
      store_name: T(d.name),
      rating: plReview.rating,
      content: plSaveContent(d),
      author_name: plReview.author || L5('방문 손님', 'Guest', 'Khách', 'お客様', '訪客')
    };
    fetch(KAMF_REVIEWS_API, {
      method: 'POST',
      mode: 'cors',
      credentials: 'include', /* SSO 쿠키 → 로그인 회원이면 서버가 author_member_id 를 남긴다 */
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }, function () { return { ok: r.ok, status: r.status, j: null }; }); })
      .then(function (res) {
        const j = res.j || {};
        plReview.saving = false;
        if (!res.ok || j.ok === false) {
          plReview.save = { error: plSaveErrorText(res.status, j) };
          plPaintReview();
          toast(plReview.save.error);
          return;
        }
        plReview.save = { ok: true, duplicate: !!j.duplicate, count: j.count, avg: j.avgRating, id: (j.review && j.review.id) || null };
        if (plReview.save.id) rememberReview(plReview.save.id, plKey(), { rating: body.rating, content: body.content, store: body.store_name, at: new Date().toISOString() });
        plKamf = {
          key: plKey(),
          count: j.count != null ? j.count : plKamf.count,
          avg: j.avgRating != null ? j.avgRating : plKamf.avg,
          reviews: plKamf.reviews,
          loading: plKamf.loading,
          error: '',
          at: 0
        };
        plRateForce = true; /* 실시간 비교 카드 KAMF 칸 즉시 최신화 */
        renderPlace(true);
        plKamfLoad(true);
        toast(j.duplicate
          ? L5('이미 KAMF에 저장된 리뷰입니다.', 'This review is already saved on KAMF.', 'Đánh giá này đã có trên KAMF.', 'すでにKAMFに保存されています。', '這則評論已儲存在 KAMF。')
          : L5('KAMF에 저장됐습니다.', 'Saved to KAMF.', 'Đã lưu vào KAMF.', 'KAMFに保存しました。', '已儲存到 KAMF。'));
      })
      .catch(function () {
        plReview.saving = false;
        plReview.save = { error: plSaveErrorText(0, null) };
        plPaintReview();
        toast(plReview.save.error);
      });
  }

  function plReviewOut(d) {
    const sv = plReview.save;
    let html = '';
    if (plReview.draft) {
      html += '<div class="pl-summary" id="plRvwText">' + esc(plReview.draft) + '</div>' +
        '<div class="pl-actions"><button type="button" class="pl-btn" data-rvwcopy>' + PL_ICON.copy +
          L5('초안 복사', 'Copy draft', 'Sao chép bản nháp', '下書きをコピー', '複製草稿') + '</button></div>';
    }
    html += '<div class="pl-actions"><button type="button" class="pl-btn p" data-rvwsave' +
      (plReview.saving ? ' disabled aria-busy="true"' : '') + '>' + PL_ICON.send +
      L5('KAMF에 리뷰 저장', 'Save the review to KAMF', 'Lưu đánh giá vào KAMF', 'KAMFに口コミを保存', '將評論儲存到 KAMF') + '</button></div>';
    if (plReview.saving) {
      html += '<p class="pl-note pl-rvw-status" data-rvwstatus>' + L5('KAMF에 저장하는 중입니다…', 'Saving to KAMF…', 'Đang lưu vào KAMF…', 'KAMFに保存しています…', '正在儲存到 KAMF…') + '</p>';
    } else if (sv && sv.error) {
      html += '<p class="pl-note pl-rvw-status bad" data-rvwstatus role="alert">' + esc(sv.error) + '</p>';
    } else if (sv && sv.ok) {
      html += '<p class="pl-note pl-rvw-status good" data-rvwstatus role="status">' +
        (sv.duplicate
          ? L5('이미 저장된 리뷰입니다. KAMF에 그대로 있습니다.', 'Already saved — it is on KAMF.', 'Đã lưu — đánh giá có trên KAMF.', 'すでに保存済みです。KAMFに残っています。', '已儲存過，評論就在 KAMF 上。')
          : L5('KAMF에 저장됐습니다.', 'Saved to KAMF.', 'Đã lưu vào KAMF.', 'KAMFに保存しました。', '已儲存到 KAMF。')) +
        (sv.count != null ? ' · ' + esc(plCountText(sv.count, sv.avg)) : '') + '</p>';
    }
    if (plReview.draft) {
      html += showcasePrompt(d) +
        '<p class="pl-note">' + L5('손님이 쓴 내용만 사용했습니다. 등록 전에 직접 읽고 고쳐 주세요.', 'Only your own words were used. Please read and edit it before posting.', 'Chỉ dùng nội dung bạn viết. Hãy đọc và sửa trước khi đăng.', '書いた内容だけを使っています。投稿前にご自身で読み直してください。', '只使用您寫的內容。發布前請自行閱讀修改。') + '</p>';
    }
    return html;
  }

  function plReviewCard(d) {
    const r = plReview.rating;
    const stars = [1, 2, 3, 4, 5].map(function (n) {
      return '<button type="button" class="pl-star' + (n <= r ? ' on' : '') + '" data-rvwstar="' + n + '" aria-pressed="' + (n === r ? 'true' : 'false') + '" aria-label="' + n + ' / 5">★</button>';
    }).join('');
    return '<div class="pl-card pl-rvw">' +
      '<h3>' + PL_ICON.ai + L5('내 의견으로 AI 비서가 리뷰 쓰기', 'Let the AI assistant draft a review from your words', 'Để trợ lý AI viết đánh giá từ lời của bạn', '自分の感想からAI秘書が口コミを書く', '用我的意見讓 AI 助理寫評論') + '</h3>' +
      '<p class="pl-sub">' + L5('별점과 한 줄 소감만 적으면 AI가 초안을 다듬어 드립니다. 손님이 쓴 내용만 쓰고, 없는 내용은 지어내지 않습니다. 초안을 확인한 뒤 KAMF에 저장하거나, 복사해 구글·네이버에 직접 올리세요.', 'Add a rating and one line of your own and the AI tidies it into a draft. It uses only what you wrote and invents nothing; check the draft and save it to KAMF, or copy it and post it yourself on Google or Naver.', 'Chỉ cần điểm và một dòng cảm nhận, AI sẽ chỉnh thành bản nháp. Chỉ dùng điều bạn viết, không bịa thêm; xem lại rồi lưu vào KAMF hoặc sao chép để tự đăng trên Google, Naver.', '評価とひとことを入力すると下書きを整えます。書いた内容だけを使い、創作はしません。下書きを確認してKAMFに保存するか、コピーしてグーグル・ネイバーにご自身で投稿してください。', '只要填評分與一句感想，AI 會整理成草稿。只使用您寫的內容、不憑空添加；確認草稿後可儲存到 KAMF，或複製後自行到 Google、Naver 發表。') + '</p>' +
      '<div class="pl-stars" role="group" aria-label="' + L5('별점', 'Rating', 'Điểm', '評価', '評分') + '">' + stars +
        '<span class="pl-stars-t">' + (r ? '★ ' + r + ' / 5' : L5('별점을 골라 주세요', 'Choose a rating', 'Chọn điểm', '評価を選んでください', '請選擇評分')) + '</span></div>' +
      '<label class="pl-field" style="margin-top:10px">' + L5('작성자 (선택)', 'Name shown with the review (optional)', 'Tên hiển thị (không bắt buộc)', 'お名前（任意）', '署名（選填）') +
        '<input type="text" data-rvwauthor maxlength="40" value="' + esc(plReview.author) + '" placeholder="' + L5('방문 손님', 'Guest', 'Khách', 'お客様', '訪客') + '">' +
      '</label>' +
      '<label class="pl-field" style="margin-top:10px">' + L5('한 줄 소감', 'One line in your words', 'Một dòng cảm nhận', 'ひとこと', '一句感想') +
        '<textarea data-rvwnote maxlength="200" placeholder="' + (d && d.type === 'spa'
          ? L5('예: 아로마 90분 시원했고, 입장 설문이 편했어요', 'e.g. The 90-minute aroma was relaxing and the intake survey helped', 'Ví dụ: Aroma 90 phút dễ chịu, phiếu khảo sát đầu vào tiện', '例：アロマ90分が気持ちよかった、入店アンケートも助かった', '例：香氛 90 分鐘很放鬆，入店問卷很有幫助')
          : L5('예: 고기 맛있고 루프탑 좋아요, 브레이크타임만 헷갈림', 'e.g. Great meat and a nice rooftop; only the break time was confusing', 'Ví dụ: Thịt ngon, sân thượng đẹp, chỉ nhầm giờ nghỉ', '例：肉がおいしく屋上もよかった、休憩時間だけ分かりにくい', '例：肉好吃、露台不錯，只是休息時間讓人混淆')) + '">' + esc(plReview.note) + '</textarea>' +
      '</label>' +
      '<div class="pl-actions"><button type="button" class="pl-btn" data-rvwdraft>' + PL_ICON.doc +
        L5('AI 초안 만들기', 'Draft it with AI', 'Tạo bản nháp bằng AI', 'AI下書きを作る', '用 AI 產出草稿') + '</button></div>' +
      '<div id="plRvwOut">' + plReviewOut(d) + '</div>' +
      '<div class="pl-kamf-reviews" id="plRvwList">' + plKamfListHTML() + '</div>' +
      '<p class="pl-note">' + L5('KAMF에 리뷰 저장을 누르면 KAMF 매장 리뷰에 실제로 등록됩니다. 구글·네이버에는 초안을 복사해 직접 올려 주세요.', 'Pressing “Save the review to KAMF” posts it to this store’s KAMF reviews. For Google or Naver, copy the draft and post it yourself.', 'Nhấn “Lưu đánh giá vào KAMF” để đăng thật vào mục đánh giá KAMF của quán. Với Google hay Naver, hãy sao chép bản nháp và tự đăng.', '「KAMFに口コミを保存」を押すと、この店のKAMF口コミに実際に登録されます。Google・Naverへは下書きをコピーしてご自身で投稿してください。', '按下「將評論儲存到 KAMF」就會實際登錄到這家店的 KAMF 評論。Google、Naver 請複製草稿後自行張貼。') + '</p>' +
    '</div>';
  }

  function plChatHTML(kind, chips) {
    return '<div class="pl-chat">' +
      '<div class="pl-chat-h">' +
        '<span class="av">' + PL_ICON.ai + '</span>' +
        '<span class="pl-chat-t"><b>' + L5('AI 매장 매니저', 'AI store manager', 'AI quản lý quán', 'AI店舗マネージャー', 'AI 店家管理者') + '</b><em>' + L5('매장 확인 정보로만 답합니다', 'Answers only from store-confirmed details', 'Chỉ trả lời từ thông tin quán đã xác nhận', '店舗確認済みの情報だけを答えます', '僅依店家確認過的資訊回答') + '</em></span>' +
        '<span class="pl-live">' + L5('KO·EN·VI·JA·ZH', 'KO·EN·VI·JA·ZH', 'KO·EN·VI·JA·ZH', 'KO·EN·VI·JA·ZH', 'KO·EN·VI·JA·ZH') + '</span>' +
      '</div>' +
      '<div class="pl-log" data-pl-log="' + kind + '" role="log" aria-live="polite"></div>' +
      '<div class="pl-chips">' + chips.map(function (c) {
        return '<button type="button" class="pl-chip" data-plchip="' + c[0] + '" data-plkind="' + kind + '">' + c[1] + '</button>';
      }).join('') + '</div>' +
      '<form class="pl-form" data-plchat="' + kind + '" autocomplete="off">' +
        '<input type="text" name="q" placeholder="' + L5('예: 오늘 몇 시까지 해요?', 'e.g. How late are you open today?', 'Ví dụ: Hôm nay mở đến mấy giờ?', '例：今日は何時までですか？', '例：今天營業到幾點？') + '" aria-label="' + L5('질문 입력', 'Type a question', 'Nhập câu hỏi', '質問を入力', '輸入問題') + '">' +
        '<button class="pl-send" type="submit" aria-label="' + L5('보내기', 'Send', 'Gửi', '送信', '送出') + '">' + PL_ICON.send + '</button>' +
      '</form>' +
    '</div>';
  }

  function plChipsHome() {
    if (plData().type === 'spa') {
      return [
        ['hours', L5('지금 영업해요?', 'Are you open now?', 'Bây giờ có mở không?', '今営業していますか？', '現在有營業嗎？')],
        ['menu', L5('코스·가격 알려줘', 'Courses and prices', 'Gói và giá', 'コースと価格', '課程與價格')],
        ['reserve', L5('예약 되나요?', 'Can I book?', 'Có nhận đặt chỗ không?', '予約できますか？', '可以預約嗎？')],
        ['location', L5('위치 알려줘', 'Where are you?', 'Quán ở đâu?', '場所を教えて', '位置在哪裡')],
        ['process', L5('이용 절차', 'How it works', 'Quy trình', 'ご利用の流れ', '使用流程')]
      ];
    }
    return [
      ['hours', L5('지금 영업해요?', 'Are you open now?', 'Bây giờ có mở không?', '今営業していますか？', '現在有營業嗎？')],
      ['menu', L5('메뉴·가격 알려줘', 'Menu and prices', 'Thực đơn và giá', 'メニューと価格', '菜單與價格')],
      ['reserve', L5('6명 예약 돼요?', 'Table for six?', 'Đặt bàn 6 người?', '6名で予約できますか？', '6 位可以訂位嗎？')],
      ['location', L5('위치·주차', 'Location and parking', 'Vị trí và đỗ xe', '場所・駐車場', '位置與停車')],
      ['seating', L5('루프탑 자리', 'Rooftop seats', 'Chỗ sân thượng', '屋上テラス席', '露台座位')]
    ];
  }
  function plChipsReserve() {
    if (plData().type === 'spa') {
      return [
        ['reserve', L5('아로마 90분 2명', 'Aroma 90 min for two', 'Aroma 90 phút cho 2 người', 'アロマ90分2名', '香氛 90 分鐘 2 位')],
        ['process', L5('입장 설문 있어요?', 'Is there an intake survey?', 'Có khảo sát đầu vào không?', '入店アンケートはありますか？', '有入店問卷嗎？')],
        ['hours', L5('매일 몇 시까지?', 'How late daily?', 'Hằng ngày đến mấy giờ?', '毎日何時まで？', '每天到幾點？')],
        ['location', L5('위치 알려줘', 'Where are you?', 'Quán ở đâu?', '場所を教えて', '位置在哪裡')]
      ];
    }
    return [
      ['reserve', L5('6명 저녁 예약', 'Dinner for six', 'Bữa tối 6 người', '夜6名の予約', '6 位晚餐訂位')],
      ['reserve', L5('단체 되나요?', 'Group booking?', 'Đặt nhóm được không?', '団体は可能ですか？', '可以訂團體嗎？')],
      ['hours', L5('브레이크타임 언제?', 'When is the break?', 'Nghỉ lúc nào?', '休憩はいつ？', '休息時間是何時？')],
      ['hours', L5('일요일 문 닫아요?', 'Closed on Sunday?', 'Chủ nhật có nghỉ?', '日曜は休み？', '週日公休嗎？')]
    ];
  }

  /* 2층(등록·동의 후) — 사장님이 확인한 매장에서만 열리는 기능들.
     1층(공개 기본 정보)은 iksan.js 매장 카드·상세에서 '미등록(사장님 미확인) 정보'로 따로 표시한다. */
  function plConfirmedBlock(d) {
    const kakao = (d && d.kakaoChannel) ? String(d.kakaoChannel) : '';
    const kBtn = kakao
      ? '<a class="pl-btn" href="' + esc(kakao) + '" target="_blank" rel="noopener">' + L5('카카오 채널', 'Kakao Channel', 'Kênh Kakao', 'Kakaoチャンネル', 'Kakao 頻道') + ' ↗</a>'
      : '<button type="button" class="pl-btn is-off" disabled aria-disabled="true">' + L5('카카오 채널 — 사장님 확인 후 연결', 'Kakao Channel — connected after owner confirmation', 'Kênh Kakao — liên kết sau khi chủ quán xác nhận', 'Kakaoチャンネル — オーナー確認後に連携', 'Kakao 頻道 — 老闆確認後連結') + '</button>';
    return '<div class="pl-card pl-confirmed-card">' +
      '<h2>' + L5('사장님 확인 완료 — 열린 기능', 'Owner-confirmed — open features', 'Chủ quán đã xác nhận — tính năng đã mở', 'オーナー確認済み — 開いた機能', '老闆已確認 — 已開放功能') + '</h2>' +
      '<p class="pl-note">' + L5('사장님이 로그인해 무료로 시작한 매장이라 메뉴·가격 확정, 주차·편의, 예약 규칙, 문의 접수, AI 비서 명함 상담·사전 조율, 카카오 채널이 열려 있습니다. 동의 항목은 항목별로 켜고 끌 수 있고 언제든 철회할 수 있습니다.', 'This store is registered and started free by its owner, so the menu and prices are confirmed and parking and amenities, booking rules, enquiry intake, PANC consultation and pre-arrangement, and the Kakao Channel are open. Each consent item can be switched on or off and withdrawn at any time.', 'Quán đã được chủ đăng nhập, bắt đầu miễn phí nên thực đơn·giá đã xác nhận, và chỗ đỗ xe·tiện ích, quy định đặt chỗ, tiếp nhận câu hỏi, tư vấn·sắp xếp trước qua PANC, kênh Kakao đã mở. Từng mục đồng ý có thể bật tắt và thu hồi bất cứ lúc nào.', 'オーナーがログインして無料開始した店舗なので、メニュー・価格の確定、駐車場・設備、予約ルール、問い合わせ受付、AI秘書名刺相談・事前調整、Kakaoチャンネルが開いています。同意項目は項目ごとにオン・オフでき、いつでも撤回できます。', '老闆已登入並免費開始的店家，因此菜單與價格確認、停車與設施、預約規則、詢問受理、PANC 諮詢與事前協調、Kakao 頻道都已開放。同意項目可逐項開關，隨時撤回。') + '</p>' +
      '<div class="pl-actions">' +
        '<button type="button" class="pl-btn p" data-ptab="menu">' + L5('메뉴·가격', 'Menu & prices', 'Thực đơn · giá', 'メニュー・価格', '菜單 · 價格') + '</button>' +
        '<button type="button" class="pl-btn" data-ptab="reserve">' + L5('예약·문의 접수', 'Bookings & enquiries', 'Đặt chỗ · tiếp nhận câu hỏi', '予約・問い合わせ受付', '預約 · 詢問受理') + '</button>' +
        '<a class="pl-btn" href="' + PANC_URL + '" target="_blank" rel="noopener">' + L5('AI 비서 명함 상담·사전 조율', 'AI assistant card consultation & pre-arrangement', 'Tư vấn · sắp xếp trước qua danh thiếp trợ lý AI', 'AI秘書名刺相談・事前調整', 'AI 助理名片諮詢 · 事前協調') + ' ↗</a>' +
        kBtn +
      '</div>' +
      '<p class="pl-footnote">' + L5('동의 항목별 켜기·끄기와 철회는 사장님 로그인 화면과 동의 화면에서 언제든 바꿀 수 있습니다. 정보 정정·삭제 요청 → ', 'Switch consent items on or off and withdraw them anytime in the owner sign-in and consent screens. Correction or deletion requests → ', 'Bật tắt từng mục đồng ý và thu hồi bất cứ lúc nào trong màn hình chủ quán và màn hình đồng ý. Yêu cầu chỉnh sửa, xóa → ', '同意項目のオン・オフと撤回はオーナーログイン画面と同意画面でいつでも変えられます。情報の訂正・削除のご要望 → ', '同意項目的開關與撤回，可在老闆登入畫面與同意畫面隨時變更。資訊更正、刪除請求 → ') + '<a href="https://cs.aidodo.kr/" target="_blank" rel="noopener">cs.aidodo.kr</a></p>' +
      '</div>';
  }

  function plPanelHome(d, st) {
    return '<div class="pl-panel">' +
      '<div class="pl-grid">' + plCardHours(d, st) + plCardStore(d) + '</div>' +
      '<div class="pl-sec" style="margin-top:16px">' + plDuo(d) + '</div>' +
      '<section class="pl-sec" style="margin-top:18px">' + plConfirmedBlock(d) + '</section>' +
      '<section class="pl-sec" style="margin-top:18px"><div class="pl-card pl-rate-card">' + rateCard(d) + '</div></section>' +
      '<section class="pl-sec" style="margin-top:18px">' + plReviewCard(d) + '</section>' +
      '<section class="pl-sec" style="margin-top:18px">' +
        '<div class="pl-sec-h"><h2>' + L5('AI 매장 매니저에게 바로 묻기', 'Ask the AI store manager', 'Hỏi AI quản lý quán', 'AI店舗マネージャーに聞く', '直接問 AI 店家管理者') + '</h2><p>' + L5('5개국어', '5 languages', '5 ngôn ngữ', '5言語', '5 種語言') + '</p></div>' +
        '<p class="pl-sec-lead">' + L5('메뉴·영업시간·예약·위치·단체석을 바로 답합니다. 손님의 AI 비서도 같은 매장 정보를 읽습니다.', 'Answers on the menu, hours, bookings, directions and group seating. Guests’ AI assistants read the same store facts.', 'Trả lời về thực đơn, giờ mở, đặt bàn, đường đi và chỗ nhóm. Trợ lý AI của khách cũng đọc cùng thông tin.', 'メニュー・営業時間・予約・場所・団体席にすぐ答えます。お客様のAI秘書も同じ店舗情報を読みます。', '可回答菜單、營業時間、訂位、位置與團體座位。客人的 AI 助理也讀取同一份資訊。') + '</p>' +
        plChatHTML('home', plChipsHome()) +
      '</section>' +
    '</div>';
  }

  /* 코스 목록 — 매장 메뉴판의 묶음(RELAX COMBO / BODY RELAX / FOOT RELAX)을 그대로 살린다. */
  function plMenuRows(items) {
    var html = '', last = '';
    items.forEach(function (m) {
      var g = m.g ? T(m.g) : '';
      if (g && g !== last) {
        html += '<div class="pl-mi-g">' + esc(g) + '</div>';
        last = g;
      }
      html += '<div class="pl-mi"><div class="pl-mi-b"><b>' + T(m.n) + '</b><span>' + T(m.d) + '</span></div><span class="pl-mi-p">' + menuPrice(m) + '</span></div>';
    });
    return html;
  }

  function plPanelMenu(d) {
    const spa = d.type === 'spa';
    const rows = [plKvRow(L5('영업시간', 'Hours', 'Giờ mở', '営業時間', '營業時間'), hoursLine())];
    if (d.hours.breakStart && d.hours.breakEnd) rows.push(plKvRow(L5('브레이크', 'Break', 'Nghỉ', '休憩', '休息'), d.hours.breakStart + '–' + d.hours.breakEnd));
    if (d.hours.last) rows.push(plKvRow(L5('라스트오더', 'Last order', 'Món cuối', 'ラストオーダー', '最後點餐'), d.hours.last));
    rows.push(plKvRow(L5('휴무', 'Closed', 'Nghỉ', '定休日', '公休'), closedDaysText()));
    if (d.comesWith) rows.push(plKvRow(d.comesLabel ? T(d.comesLabel) : L5('기본 구성', 'Comes with', 'Kèm theo', '基本構成', '基本附餐'), esc(T(d.comesWith))));
    if (d.booking) rows.push(plKvRow(L5('예약', 'Bookings', 'Đặt chỗ', '予約', '預約'), esc(T(d.booking))));
    if (d.group) rows.push(plKvRow(L5('단체', 'Groups', 'Nhóm', '団体', '團體'), T(d.group)));
    if (d.langs) rows.push(plKvRow(L5('응대 언어', 'Languages', 'Ngôn ngữ', '対応言語', '服務語言'), esc(T(d.langs))));
    const foot = L5('이 메뉴와 가격은 페이지 안의 JSON-LD(hasMenu)에도 같은 값으로 들어 있어, AI 비서가 메뉴를 물어볼 때 같은 숫자로 답합니다.', 'These menu items and prices are also in the page’s JSON-LD (hasMenu), so an AI assistant answers with the same figures.', 'Thực đơn và giá này cũng nằm trong JSON-LD (hasMenu) của trang, nên trợ lý AI trả lời cùng con số.', 'このメニューと価格はページ内のJSON-LD（hasMenu）にも同じ値で入っており、AI秘書も同じ数字で答えます。', '這些菜單與價格也以相同數值寫在頁面的 JSON-LD（hasMenu）中，AI 助理會用同樣的數字回答。');
    return '<div class="pl-panel">' +
      '<div class="pl-grid">' +
        '<div class="pl-card">' +
          '<h3>' + PL_ICON.store + T(d.menuTitle) + '</h3>' +
          '<div class="pl-menu-list">' + (d.menu.length ? plMenuRows(d.menu) : '<p class="pl-note">' + L5('메뉴·가격은 아직 등록되지 않았습니다. 아래 “내 AI 비서와 대화”로 물어보시면 비서가 매장 AI에 바로 확인합니다.', 'No menu or prices registered yet. Ask through “Talk with my AI assistant” below and your assistant checks with the store AI directly.', 'Chưa có thực đơn, giá. Hãy hỏi qua “Trò chuyện với trợ lý AI” bên dưới, trợ lý sẽ hỏi thẳng AI của quán.', 'メニュー・価格はまだ登録されていません。下の「自分のAI秘書と話す」から聞くと、AI秘書が店舗AIに直接確認します。', '菜單與價格尚未登録。可用下方「與我的 AI 助理對話」，助理會直接向店家 AI 確認。') + '</p>') + '</div>' +
          '<p class="pl-note">' + (d.menu.length
            ? (d.type === 'spa'
              ? L5('가격은 매장 메뉴판(2026-12-14)에 적힌 값입니다. 메뉴판의 400K는 400,000₫입니다.', 'Prices are as printed on the store’s own menu (14 Dec 2026). 400K on the board means ₫400,000.', 'Giá theo bảng giá của quán (14/12/2026). 400K trên bảng là 400.000₫.', '価格は店舗のメニュー表（2026年12月14日）の表示どおりです。400K は 400,000₫ です。', '價格為店家菜單板（2026-12-14）上的標示。板上的 400K 即 400,000₫。')
              : L5('가격은 2026-12-23 공개 매장 정보 기준입니다. 변동될 수 있어 방문 전 매장 확인을 권합니다. 여기에 없는 항목은 매장 확인 후 추가합니다.', 'Prices are from public store information checked 23 Dec 2026. They may change — please confirm with the store before visiting. Other items are added once the store confirms them.', 'Giá theo thông tin công khai của quán ngày 23/12/2026. Có thể thay đổi — nên xác nhận với quán trước khi đến. Mục khác sẽ thêm sau khi quán xác nhận.', '価格は 2026-12-23 の公開店舗情報基準です。変動の可能性があるため、ご来店前に店舗へご確認ください。未掲載の項目は確認後に追加します。', '價格依 2026-12-23 公開店家資訊。可能變動，建議來店前先向店家確認。其他項目待店家確認後補上。'))
            : L5('확인되지 않은 메뉴·가격은 지어내지 않습니다. 사장님이 등록하면 이 자리에 표시됩니다.', 'Unconfirmed menu items and prices are never invented. They appear here once the owner registers them.', 'Không tạo món hay giá chưa xác nhận. Chúng hiện ở đây khi chủ quán đăng ký.', '確認できていないメニュー・価格は作りません。オーナーが登録するとここに表示されます。', '不編造未確認的菜單與價格，老闆登録後即顯示於此。')) + '</p>' +
        '</div>' +
        '<div class="pl-card">' +
          '<h3>' + PL_ICON.doc + T(d.menuSideTitle) + '</h3>' +
          '<dl class="pl-kv">' + rows.join('') + '</dl>' +
          '<div class="pl-actions">' +
            '<a class="pl-btn p" href="' + d.phoneHref + '">' + PL_ICON.phone + L5('전화하기', 'Call', 'Gọi điện', '電話する', '打電話') + '</a>' +
            '<button type="button" class="pl-btn" data-share>' + PL_ICON.share + L5('공유', 'Share', 'Chia sẻ', '共有', '分享') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<p class="pl-footnote">' + foot + '</p>' +
    '</div>';
  }

  function plPanelReserve(d) {
    const spa = d.type === 'spa';
    const n = storeNow();
    const off = spa ? 7 : 9;
    const today = new Date(Date.now() + off * 3600 * 1000).toISOString().slice(0, 10);
    /* 예약 시간 슬롯 — 서울식당은 공개 영업시간(10:30–22:00, 브레이크 14:00–17:00) 안으로만.
       (스파는 기존 10:00–21:00 정각 그대로) */
    const times = spa
      ? ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00']
      : ['10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00'];
    const rows = [plKvRow(L5('예약 방법', 'How to book', 'Cách đặt', '予約方法', '預約方式'), d.booking ? esc(T(d.booking)) : '<a href="' + d.phoneHref + '">' + L5('전화 ', 'Phone ', 'Điện thoại ', '電話 ', '電話 ') + esc(d.phone) + '</a>')];
    rows.push(plKvRow(L5('영업시간', 'Hours', 'Giờ mở', '営業時間', '營業時間'), openDaysText() + ' ' + d.hours.open + '–' + d.hours.close));
    if (d.hours.breakStart && d.hours.breakEnd) rows.push(plKvRow(L5('브레이크', 'Break', 'Nghỉ', '休憩', '休息'), d.hours.breakStart + '–' + d.hours.breakEnd));
    if (d.hours.last) rows.push(plKvRow(L5('라스트오더', 'Last order', 'Món cuối', 'ラストオーダー', '最後點餐'), d.hours.last));
    rows.push(plKvRow(L5('휴무', 'Closed', 'Nghỉ', '定休日', '公休'), closedDaysText()));
    if (d.group) rows.push(plKvRow(L5('단체', 'Groups', 'Nhóm', '団体', '團體'), T(d.group)));
    if (d.floors && d.floors.length) rows.push(plKvRow(L5('좌석', 'Seating', 'Chỗ ngồi', '席', '座位'), d.floors.map(function (f) { return T(f.t) + ' ' + T(f.d); }).join(' · ')));
    if (d.process) rows.push(plKvRow(L5('진행 방식', 'How it runs', 'Cách làm', '流れ', '流程'), esc(T(d.process))));
    const note = L5('예약 요청은 매장(사람) 확인 후 확정됩니다. 아래에서 인원·날짜·시간을 정해 보내면 접수되고, 확정 전에는 결제가 없습니다. 전화 예약도 가능합니다.', 'A booking request is confirmed only after the store (a person) checks it. Send party, date and time below and it is received; no payment before confirmation. Phone booking is also available.', 'Yêu cầu đặt bàn chỉ được xác nhận sau khi quán (người) kiểm tra. Gửi số người, ngày, giờ bên dưới để tiếp nhận; chưa thanh toán trước khi xác nhận. Cũng có thể đặt qua điện thoại.', '予約リクエストは店舗（人）の確認後に確定します。下で人数・日付・時間を選んで送ると受付され、確定前の支払いはありません。電話予約も可能です。', '訂位申請須經店家（人工）確認後才算成立。在下方選人數、日期、時間送出即受理，確認前不需付款。也可電話訂位。');
    const memoPh = L5('예: 2층 루프탑 자리, 아이 2명', 'e.g. rooftop table, two children', 'Ví dụ: bàn sân thượng, 2 trẻ em', '例：屋上テラス席、子ども2名', '例：露台座位、2 位小孩');
    return '<div class="pl-panel">' +
      '<div class="pl-grid">' +
        '<div class="pl-card">' +
          '<h3>' + PL_ICON.cal + L5('예약 안내', 'Booking guide', 'Hướng dẫn đặt chỗ', '予約のご案内', '預約說明') + '</h3>' +
          '<dl class="pl-kv">' + rows.join('') + '</dl>' +
          '<div class="pl-actions"><a class="pl-btn p" href="' + d.phoneHref + '">' + PL_ICON.phone + L5('전화로 예약', 'Book by phone', 'Đặt qua điện thoại', '電話で予約', '電話預約') + '</a></div>' +
          '<p class="pl-note">' + note + '</p>' +
        '</div>' +
        '<div class="pl-card">' +
          '<h3>' + PL_ICON.send + L5('예약 요청 보내기', 'Send a booking request', 'Gửi yêu cầu đặt bàn', '予約リクエストを送る', '送出訂位申請') + '</h3>' +
          '<p class="pl-sub">' + L5('접수 내용은 서버에 기록되고 매장 확인 대기로 남습니다. 이 브라우저의 [내 예약/문의]에도 표시됩니다.', 'Your request is recorded on the server as pending store confirmation and also kept in [My bookings & questions] on this browser.', 'Nội dung được ghi trên máy chủ ở trạng thái chờ quán xác nhận, và cũng lưu trong [Đặt chỗ & câu hỏi của tôi] trên trình duyệt này.', '受付内容はサーバーに記録され店舗確認待ちになります。このブラウザの[私の予約・問い合わせ]にも残ります。', '受理內容會記錄在伺服器並等候店家確認，也會留在本瀏覽器的[我的預約與詢問]。') + '</p>' +
          '<form id="plReqForm" class="pl-reqform" autocomplete="off">' +
            '<label class="pl-field">' + L5('예약자 이름', 'Name', 'Tên người đặt', '予約者名', '訂位人姓名') +
              '<input type="text" name="name" maxlength="60" required placeholder="' + L5('이름', 'Name', 'Tên', 'お名前', '姓名') + '">' +
            '</label>' +
            '<label class="pl-field">' + L5('연락처', 'Contact', 'Liên hệ', '連絡先', '聯絡方式') +
              '<input type="tel" name="contact" maxlength="120" required placeholder="' + L5('전화번호 또는 이메일', 'phone or email', 'điện thoại hoặc email', '電話番号またはメール', '電話或電子郵件') + '">' +
            '</label>' +
            '<label class="pl-field">' + L5('인원', 'Party', 'Số người', '人数', '人數') +
              '<select name="people">' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (p) { return '<option value="' + p + '"' + (p === 2 ? ' selected' : '') + '>' + p + L5('명', '', ' người', '名', ' 位') + '</option>'; }).join('') + '<option value="9">9+</option></select>' +
            '</label>' +
            '<label class="pl-field">' + L5('날짜', 'Date', 'Ngày', '日付', '日期') +
              '<input type="date" name="date" value="' + today + '" min="' + today + '">' +
            '</label>' +
            '<label class="pl-field">' + L5('시간', 'Time', 'Giờ', '時間', '時間') +
              '<select name="time">' + times.map(function (t) { return '<option value="' + t + '"' + (t === (spa ? '15:00' : '19:00') ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>' +
            '</label>' +
            '<label class="pl-field wide">' + L5('요청 (선택)', 'Request (optional)', 'Yêu cầu (tuỳ chọn)', 'ご希望（任意）', '需求（選填）') +
              '<textarea name="memo" maxlength="200" placeholder="' + memoPh + '"></textarea>' +
            '</label>' +
            '<div class="pl-field wide pl-reqbtns" style="flex-direction:row;gap:8px">' +
              '<button class="pl-btn p" type="submit">' + L5('예약 요청 보내기', 'Send booking request', 'Gửi yêu cầu đặt bàn', '予約リクエストを送る', '送出訂位申請') + '</button>' +
              '<button class="pl-btn" type="button" data-aropen>' + PL_ICON.ai + L5('AI에게 묻기', 'Ask the AI', 'Hỏi AI', 'AIに聞く', '問 AI') + '</button>' +
            '</div>' +
          '</form>' +
          '<div id="plReqOut"></div>' +
        '</div>' +
      '</div>' +
      '<section class="pl-sec" id="plMyBook" style="margin-top:16px">' +
        '<div class="pl-sec-h"><h2>' + L5('내 예약/문의', 'My bookings & questions', 'Đặt chỗ & câu hỏi của tôi', '私の予約・問い合わせ', '我的預約與詢問') + '</h2><p>' + L5('이 브라우저에 저장 · 서버 상태 확인', 'Saved in this browser · checked with the server', 'Lưu trên trình duyệt này · kiểm tra với máy chủ', 'このブラウザに保存 · サーバーで状態確認', '存在此瀏覽器 · 向伺服器確認狀態') + '</p></div>' +
        '<div class="pl-mybook" id="plMyBookBody"></div>' +
      '</section>' +
      '<section class="pl-sec" style="margin-top:16px">' +
        '<div class="pl-sec-h"><h2>' + L5('AI 매장 매니저에게 묻기', 'Ask the AI store manager', 'Hỏi AI quản lý quán', 'AI店舗マネージャーに聞く', '問 AI 店家管理者') + '</h2><p>' + (n.hhmm) + ' ' + (spa ? 'ICT' : 'KST') + '</p></div>' +
        plChatHTML('reserve', plChipsReserve()) +
      '</section>' +
    '</div>';
  }

  /* 평점·리뷰 카드 — 국내 매장은 b2b-aidodo-api 실시간 조회(구글·네이버·카카오·KAMF), 해외 매장은 연동 상태 카드 */
  /* 3사 비교 카드의 KAMF 칸 — 등록된 KAMF 리뷰(GET /v1/kamf/reviews)와 같은 숫자를 쓴다.
     (2026-12-14: 리뷰가 1건인데 카드에는 "0건"으로 남아 있던 것을 맞춤) */
  function plKamfRateValue() {
    const same = plKamf && plKamf.key === plKey();
    if (!same || plKamf.count == null) {
      return plKamf && plKamf.error
        ? L5('리뷰 확인 실패', 'Reviews unavailable', 'Không tải được đánh giá', '口コミ取得できず', '評論載入失敗')
        : L5('리뷰 확인 중…', 'Checking reviews…', 'Đang kiểm tra đánh giá…', '口コミ確認中…', '正在確認評論…');
    }
    if (!plKamf.count) return L5('아직 등록된 리뷰 없음', 'No reviews yet', 'Chưa có đánh giá', 'まだ口コミなし', '尚無評論');
    return plCountText(plKamf.count, plKamf.avg);
  }
  function plKamfRateSync() {
    const cell = document.querySelector('.ik-ratings .ik-rate.k .ik-rate-v');
    if (cell) cell.textContent = plKamfRateValue();
  }

  function rateCard(d) {
    if (!window.KAMF_IKSAN) return '';
    if (d.country === 'kr') return '<div class="ik-live-host" id="plLiveRateHost"></div>';
    const ext = Object.assign({}, d.external || {});
    ext.kamf = { value: plKamfRateValue() };
    return window.KAMF_IKSAN.ratingBlock(ext);
  }

  function plPanelInfo(d, st) {
    const h = d.hours;
    const spa = d.type === 'spa';
    const dows = [1, 2, 3, 4, 5, 6, 0];
    const rows = dows.map(function (dw) {
      const closed = (h.closedDow || []).indexOf(dw) >= 0;
      const today = storeNow().dow === dw;
      const breakTxt = (h.breakStart && h.breakEnd) ? ' · ' + L5('브레이크 ', 'break ', 'nghỉ ', '休憩 ', '休息 ') + h.breakStart + '–' + h.breakEnd : '';
      return '<tr><th>' + dowName(dw) + '</th><td class="' + (today ? 'now' : '') + '">' + (closed ? L5('휴무', 'Closed', 'Nghỉ', '休み', '公休') : h.open + '–' + h.close + breakTxt) + (today ? ' · ' + L5('오늘', 'today', 'hôm nay', '本日', '今天') : '') + '</td></tr>';
    }).join('');
    const contactRows = [
      plKvRow(L5('주소', 'Address', 'Địa chỉ', '住所', '地址'), esc(T(d.addr))),
      plKvRow(L5('전화', 'Phone', 'Điện thoại', '電話', '電話'), '<a href="' + d.phoneHref + '">' + esc(d.phone) + '</a>')
    ];
    if (d.booking) contactRows.push(plKvRow(L5('예약', 'Bookings', 'Đặt chỗ', '予約', '預約'), esc(T(d.booking))));
    if (d.parking) contactRows.push(plKvRow(L5('주차', 'Parking', 'Đỗ xe', '駐車場', '停車'), esc(T(d.parking))));
    if (d.external) {
      const links = [];
      if (d.external.google) links.push('<a class="pl-btn" href="' + d.external.google.url + '" target="_blank" rel="noopener">Google Maps ↗</a>');
      if (d.external.naver) links.push('<a class="pl-btn" href="' + d.external.naver.url + '" target="_blank" rel="noopener">NAVER Place ↗</a>');
      if (d.external.kakao) links.push('<a class="pl-btn" href="' + d.external.kakao + '" target="_blank" rel="noopener">Kakao Map ↗</a>');
      if (links.length) contactRows.push(plKvRow(L5('외부 지도', 'Other maps', 'Bản đồ khác', '外部地図', '外部地圖'), '<span class="pl-ext-links">' + links.join('') + '</span>'));
    }
    const hoursNote = (h.last ? L5('라스트오더 ', 'Last order ', 'Món cuối ', 'ラストオーダー ', '最後點餐 ') + h.last + ' · ' : '') + T(d.tzLabel) + L5(' 기준', ' basis', ' cơ sở', ' 基準', ' 為準');
    const floorsCard = (d.floors && d.floors.length)
      ? '<div class="pl-card">' +
          '<h3>' + PL_ICON.store + L5('층별 안내', 'Floors', 'Các tầng', 'フロア案内', '樓層說明') + '</h3>' +
          '<div class="pl-floors">' + d.floors.map(function (f) {
            return '<div class="pl-floor"><b>' + T(f.t) + '</b><span>' + T(f.d) + '</span></div>';
          }).join('') + '</div>' +
          '<p class="pl-note">' + L5('루프탑 자리는 예약할 때 함께 요청하실 수 있습니다.', 'Rooftop seats can be requested when you book.', 'Có thể yêu cầu chỗ sân thượng khi đặt bàn.', '屋上テラス席は予約時にご希望ください。', '露台座位可在訂位時一併提出。') + '</p>' +
        '</div>'
      : '';
    const processCard = d.process
      ? '<div class="pl-card">' +
          '<h3>' + PL_ICON.cal + L5('이용 절차', 'How it works', 'Quy trình', 'ご利用の流れ', '使用流程') + '</h3>' +
          '<p class="pl-sub">' + esc(T(d.process)) + '</p>' +
          (d.langs ? '<p class="pl-note">' + L5('응대 언어 ', 'Languages ', 'Ngôn ngữ ', '対応言語 ', '服務語言 ') + esc(T(d.langs)) + '</p>' : '') +
        '</div>'
      : '';
    const footWord = spa
      ? L5('주소·전화·영업시간·코스', 'Address, phone, hours and courses', 'Địa chỉ, điện thoại, giờ và gói', '住所・電話・営業時間・コース', '地址、電話、營業時間與課程')
      : L5('주소·전화·영업시간·메뉴', 'Address, phone, hours and menu', 'Địa chỉ, điện thoại, giờ và thực đơn', '住所・電話・営業時間・メニュー', '地址、電話、營業時間與菜單');
    return '<div class="pl-panel">' +
      '<div class="pl-grid">' +
        '<div class="pl-card">' +
          '<h3>' + PL_ICON.pin + L5('주소·연락처', 'Address and contact', 'Địa chỉ và liên hệ', '住所・連絡先', '地址與聯絡') + '</h3>' +
          '<dl class="pl-kv">' + contactRows.join('') + '</dl>' +
          '<div class="pl-actions">' +
            '<button type="button" class="pl-btn" data-copyaddr>' + PL_ICON.copy + L5('주소 복사', 'Copy address', 'Sao chép địa chỉ', '住所をコピー', '複製地址') + '</button>' +
            '<a class="pl-btn" href="' + d.map + '" target="_blank" rel="noopener">' + PL_ICON.map + 'Google Maps</a>' +
          '</div>' +
        '</div>' +
        '<div class="pl-card">' +
          '<h3>' + PL_ICON.clock + L5('요일별 영업시간', 'Hours by day', 'Giờ theo ngày', '曜日別営業時間', '每日營業時間') + '</h3>' +
          '<table class="pl-hours"><tbody>' + rows + '</tbody></table>' +
          '<p class="pl-note">' + hoursNote + '</p>' +
        '</div>' +
        floorsCard +
        processCard +
        '<div class="pl-card ai">' +
          '<h3>' + PL_ICON.ai + L5('AI가 읽는 정보', 'What AI reads', 'Thông tin AI đọc', 'AIが読む情報', 'AI 讀取的資訊') + '</h3>' +
          '<p class="pl-sub">' + L5('이 페이지의 매장 정보는 JSON-LD와 llms.txt로도 공개되어, 손님의 AI 비서가 같은 값을 읽습니다.', 'The store facts on this page are also published as JSON-LD and llms.txt, so guests’ AI assistants read the same values.', 'Thông tin trên trang cũng được công bố qua JSON-LD và llms.txt để trợ lý AI của khách đọc cùng giá trị.', 'このページの店舗情報はJSON-LDとllms.txtでも公開され、お客様のAI秘書が同じ値を読みます。', '本頁的店家資訊也以 JSON-LD 與 llms.txt 公開，客人的 AI 助理會讀到相同內容。') + '</p>' +
          '<div class="pl-actions"><button type="button" class="pl-btn p" data-aropen>' + PL_ICON.doc + L5('AI가 읽는 정보 보기', 'See what AI reads', 'Xem thông tin AI đọc', 'AIが読む情報を見る', '查看 AI 讀取的資訊') + '</button></div>' +
        '</div>' +
        '<div class="pl-card pl-rate-card">' + rateCard(d) + '</div>' +
      '</div>' +
      '<p class="pl-footnote">' + footWord + L5('는 매장에서 확인한 정보입니다. 예약·검증 기록 같은 화면 예시와 구분해 두었습니다.', ' are confirmed by the store. Screen examples such as bookings or verification records are kept separate.', ' do quán xác nhận. Các ví dụ trên màn hình như đặt bàn hay bản ghi xác minh được tách riêng.', 'は店舗確認済みの情報です。予約や検証記録などの画面例とは区別しています。', '為店家確認的資訊，與訂位、驗證紀錄等畫面範例分開標示。') + '</p>' +
    '</div>';
  }

  function renderPlace(keepScroll) {
    const host = document.querySelector('#place');
    if (!host) return;
    const d = plData();
    const st = plState();
    const panel = plTab === 'menu' ? plPanelMenu(d) : plTab === 'reserve' ? plPanelReserve(d) : plTab === 'info' ? plPanelInfo(d, st) : plPanelHome(d, st);
    host.innerHTML = plCrumb(d) + plHero(d, st) + plTabs() + panel;
    renderPlChats();
    renderGuestChrome();
    if ((plTab === 'home' || plTab === 'info') && d.country === 'kr' && window.KAMF_IKSAN && window.KAMF_IKSAN.mountLive) {
      window.KAMF_IKSAN.mountLive(document.getElementById('plLiveRateHost'), {
        name: d.name[0],
        address: String(d.addr[0]).replace(/\s*\([^)]*\)\s*$/, ''),
        dong: d.area && d.area[0] ? d.area[0].split(' ').pop() : '',
        lat: d.lat, lng: d.lng,
        store_key: plKey()
      }, plRateForce);
      plRateForce = false;
    }
    if (plTab === 'home' && document.getElementById('plRvwList')) { plKamfBindList(); plKamfLoad(false); }
    plBookPollStart();
    if (plTab === 'reserve') { plRenderMyBook(); plBookSync(); }
    if (!keepScroll) { /* 탭 전환 시에도 스크롤 유지 */ }
  }

  /* ---------------- 공개 소상공인 매장 디렉터리 (첫 화면) ---------------- */
  const DIR_ORDER = ['seoul'];   /* 사장님 연동(동의) 매장만 — 현재 서울식당(익산 52140) 1곳. 다른 지역에서는 dfPilotKeyHere가 걸러 낸다. */
  /* 지금 지역의 사장님 연동(실증·직접 등록) 매장만 — 다른 도시 매장이 목록·지도·검색에 섞이지 않게 한다. */
  function dfCurRegion() {
    try { return (window.KAMF_IKSAN && window.KAMF_IKSAN.region) ? (window.KAMF_IKSAN.region() || '') : ''; }
    catch (e) { return ''; }
  }
  /* 기본 지역 = 서울 중구(서울시청). 익산(52140)은 어느 기본값에도 쓰지 않는다. */
  function dfDefaultCode() {
    try { return (window.KAMF_IKSAN && window.KAMF_IKSAN.defaultCode) || '11140'; }
    catch (e) { return '11140'; }
  }
  function dfPilotKeyHere(k) {
    const b = PLACE_DATA[k];
    if (!b) return false;
    return !b.region || b.region === dfCurRegion();
  }
  function dfPilotKeys() {
    return DIR_ORDER.filter(dfPilotKeyHere);
  }
  /* 첫 화면 지도에서 한 매장을 열 때의 배율 — 반경 500m 안팎의 옆집이 한 화면에 들어온다 */
  const DF_FOCUS_ZOOM = 16;

  function dirDaysText(b) {
    const dows = (b.hours.closedDow || []);
    if (!dows.length) return L5('매일', 'daily', 'hằng ngày', '毎日', '每日');
    if (dows.length === 1 && dows[0] === 0) return L5('월~토', 'Mon–Sat', 'T2–T7', '月〜土', '週一至週六');
    return L5('매일', 'daily', 'hằng ngày', '毎日', '每日');
  }
  function dirHours(key) {
    const b = PLACE_DATA[key];
    return dirDaysText(b) + ' ' + b.hours.open + '–' + b.hours.close;
  }
  function dirClosed(key) {
    const b = PLACE_DATA[key];
    const dows = b.hours.closedDow || [];
    if (!dows.length) return L5('휴무일 없음', 'no closing day', 'không có ngày nghỉ', '定休日なし', '無公休');
    if (dows.length === 1 && dows[0] === 0) return L5('일요일 휴무', 'closed Sundays', 'Chủ nhật nghỉ', '日曜定休', '週日公休');
    return dows.map(function (d) { return dowName(d); }).join('·') + L5('요일 휴무', ' closed', ' nghỉ', ' 定休', ' 公休');
  }

  function dirCard(key, reason) {
    const b = plDataFor(key);
    if (!b) return '';
    const m0 = menuTopList(b)[0], m1 = menuTopList(b)[1];
    const priceLine = m0
      ? T(m0.n) + ' ' + menuFirst(m0) + (m1 ? ' · ' + T(m1.n) + ' ' + menuFirst(m1) : '')
      : L5('메뉴는 매장 확인 후 등록', 'Menu added once the store confirms', 'Thực đơn sẽ cập nhật sau khi quán xác nhận', 'メニューは店舗確認後に登録', '菜單待店家確認後登録');
    const st = plStateFor(key);
    const ext = b.external || null;
    /* 연동 매장 사진 — 매장 데이터의 photos(썸네일 우선)에서 바로 쓴다. */
    const photos = (b.photos || []).map(function (p) { return [p.thumb || p.src, T(p.alt)]; });
    const rateLine = (plKamf && plKamf.key === key && plKamf.count != null)
      ? (plKamf.count ? plCountText(plKamf.count, plKamf.avg) : L5('아직 등록된 리뷰 없음', 'No reviews yet', 'Chưa có đánh giá', 'まだ口コミなし', '尚無評論'))
      : L5('KAMF 리뷰는 매장 페이지에서', 'KAMF reviews on the store page', 'Đánh giá KAMF ở trang quán', 'KAMFの口コミは店舗ページで', 'KAMF 評論請見店家頁面');
    const badges = [
      L5('사장님 확인 완료', 'Owner-confirmed', 'Chủ quán đã xác nhận', 'オーナー確認済み', '老闆已確認'),
      L5('예약', 'Booking', 'Đặt chỗ', '予約', '訂位'),
      key === 'seoul' ? L5('단체석', 'Group seating', 'Chỗ nhóm', '団体席', '團體座位') : L5('QR 체크인', 'QR check-in', 'Check-in QR', 'QRチェックイン', 'QR 打卡'),
      L5('AI 연결', 'AI linked', 'AI đã kết nối', 'AI連携', 'AI 已連結')
    ];
    const chips = [
      L5('AI 추천 포인트: ' + T(b.kind), 'AI highlight: ' + T(b.kind), 'Điểm AI gợi ý: ' + T(b.kind), 'AIおすすめ: ' + T(b.kind), 'AI 推薦點：' + T(b.kind))
    ];
    return '<article class="df-card ik-pilot-card" data-store="' + key + '" data-country="' + b.country + '" data-tags="' + b.tags.join(' ') + '" data-name="' + esc(key + ' ' + T(b.name) + ' ' + T(b.area) + ' ' + T(b.kind)) + '">' +
      '<div class="df-card-top"><span class="df-flag">' + (b.country === 'kr' ? '🇰🇷' : '🇻🇳') + ' ' + esc(T(b.market)) + '</span><span class="df-pilot">' + (key === 'seoul'
        ? L5('실증 1호', 'Pilot #1', 'Thí điểm số 1', '実証1号', '實證 1 號')
        : L5('실증 매장', 'Pilot store', 'Quán thí điểm', '実証店', '實證店家')) + '</span><span class="df-status" data-dstatus hidden></span></div>' +
      '<div class="ik-name-row"><h3 class="ik-name"><button type="button" class="ik-name-btn" data-pstore="' + key + '">' + esc(T(b.name)) + '</button></h3><span class="ik-cat-inline">' + esc(T(b.kind)) + '</span></div>' +
      '<p class="ik-stat"><b>' + esc(st.label) + '</b> · ' + esc(rateLine) + '</p>' +
      AI_TALK_ROW(key) +
      '<div class="ik-badges">' + badges.map(function (x) { return '<span class="ik-pill">' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<p class="ik-menu">' + esc(priceLine) + '</p>' +
      (photos.length ? '<div class="ik-strip">' + photos.map(function (p) { return '<img src="' + p[0] + '" alt="' + esc(p[1]) + '" loading="lazy" width="208" height="156">'; }).join('') + '</div>' :
        '<p class="ik-photo-note">' + L5('사진 — 로그인 후 매장 사진 연결', 'Photos — connected after the owner signs in', 'Ảnh — liên kết sau khi chủ quán đăng nhập', '写真 — ログイン後に連携', '照片 — 老闆登入後連結') + '</p>') +
      '<div class="ik-chips">' + chips.map(function (c) { return '<span class="ik-chip' + (c.indexOf(L5('대기', 'pending', 'chờ', '待ち', '待')) >= 0 ? ' wait' : '') + '">' + esc(c) + '</span>'; }).join('') + '</div>' +
      '<p class="ik-coupon"><span class="ik-coupon-k">' + L5('쿠폰 혜택', 'Coupon', 'Ưu đãi', 'クーポン', '優惠券') + '</span>' + L5('등록된 쿠폰·혜택 없음', 'No coupon or offer registered', 'Chưa có ưu đãi', '登録クーポン・特典なし', '尚無優惠券') + '</p>' +
      (reason ? '<p class="df-match">' + PL_ICON.ai + '<span>' + esc(reason) + '</span></p>' : '') +
      '<p class="ik-addr">' + esc(T(b.addr)) + ' · ' + esc(dirHours(key)) + ' · ' + esc(dirClosed(key)) + '</p>' +
      '<div class="ik-card-acts">' +
        '<button type="button" class="ik-btn p" data-pstore="' + key + '">' + L5('매장 페이지 열기', 'Open the store page', 'Mở trang quán', '店舗ページを開く', '開啟店家頁') + ' →</button>' +
        '<button type="button" class="ik-btn" data-dfocus="' + key + '">' + PL_ICON.pin + L5('지도에서 보기', 'Show on map', 'Xem trên bản đồ', '地図で表示', '在地圖顯示') + '</button>' +
        '<a class="ik-btn" href="' + b.phoneHref + '">' + PL_ICON.phone + esc(b.phone) + '</a>' +
      '</div>' +
    '</article>';
  }

  function dirCountText(shown, total) {
    return L5('등록 매장 ' + total + '곳 중 ' + shown + '곳', shown + ' of ' + total + ' published stores', shown + ' trên ' + total + ' quán đã đăng', '登録' + total + '店のうち' + shown + '店', '已登錄 ' + total + ' 家中的 ' + shown + ' 家');
  }

  /* ---------------- 전국 · 글로벌 소상공인 DB 현황 ----------------
     한국 공공데이터 수치와 함께, 해외 95개 도시는 assets/intl-regions.js(window.KAMF_INTL)에서
     그대로 읽어 권역별로 묶어 보여 준다. 도시 수·매장 수는 데이터에서 합산하므로
     도시가 늘면 목록과 합계가 함께 바뀐다(스크립트에 숫자를 박지 않는다). */
  const DF_KR_DISTRICTS = 256;
  const DF_KR_STORES = 2753778;
  const DF_KR_SOURCE = 2753776;
  const DF_KR_CATS = 247;
  /* window.KAMF_INTL.groups(37개 국가 묶음)를 큰 권역으로 다시 묶는다. */
  const DF_INTL_MACRO = [
    { key: 'jp', groups: ['EXTJP'], label: ['일본', 'Japan', 'Nhật Bản', '日本', '日本'] },
    { key: 'tw', groups: ['EXTTW', 'EXTHK'], label: ['대만·홍콩', 'Taiwan · Hong Kong', 'Đài Loan · Hồng Kông', '台湾・香港', '台灣·香港'] },
    { key: 'cn', groups: ['EXTCN'], label: ['중국', 'China', 'Trung Quốc', '中国', '中國'] },
    { key: 'sea', groups: ['EXTVN', 'EXTTH', 'EXTSG', 'EXTMY', 'EXTID', 'EXTPH'], label: ['동남아', 'Southeast Asia', 'Đông Nam Á', '東南アジア', '東南亞'] },
    { key: 'in', groups: ['EXTIN'], label: ['인도', 'India', 'Ấn Độ', 'インド', '印度'] },
    { key: 'eu-w', groups: ['EXTFR', 'EXTNL', 'EXTBE', 'EXTGB', 'EXTIE'], label: ['서유럽', 'Western Europe', 'Tây Âu', '西ヨーロッパ', '西歐'] },
    { key: 'eu-sw', groups: ['EXTES', 'EXTPT', 'EXTIT', 'EXTGR', 'EXTTR'], label: ['서남유럽', 'South-west Europe', 'Tây Nam Âu', '西南ヨーロッパ', '西南歐'] },
    { key: 'eu-cne', groups: ['EXTDE', 'EXTAT', 'EXTCH', 'EXTCZ', 'EXTHU', 'EXTPL', 'EXTSE', 'EXTDK'], label: ['중북동유럽', 'Central & north-east Europe', 'Trung – Đông Bắc Âu', '中北東ヨーロッパ', '中北東歐'] },
    { key: 'na', groups: ['EXTUS', 'EXTCA', 'EXTMX'], label: ['북미', 'North America', 'Bắc Mỹ', '北米', '北美'] },
    { key: 'sa', groups: ['EXTBR', 'EXTAR', 'EXTCL', 'EXTCO', 'EXTPE'], label: ['남미', 'South America', 'Nam Mỹ', '南米', '南美'] }
  ];
  function dfIntlRegionList() {
    const I = window.KAMF_INTL;
    if (!I || !I.cities) return null;
    const codes = Object.keys(I.cities);
    const byGroup = {};
    (I.groups || []).forEach(function (g) { if (g && g.key) byGroup[g.key] = g; });
    const used = {};
    const out = DF_INTL_MACRO.map(function (m) {
      const cities = [];
      let sum = 0;
      m.groups.forEach(function (gk) {
        const g = byGroup[gk];
        const list = (g && g.codes && g.codes.length) ? g.codes : codes.filter(function (c) { return (I.cities[c] || {}).group === gk; });
        list.forEach(function (code) {
          const c = I.cities[code];
          if (!c || used[code]) return;
          used[code] = 1;
          cities.push({ code: code, name: T(c.short || c.name), count: Number(c.count) || 0 });
          sum += Number(c.count) || 0;
        });
      });
      cities.sort(function (a, b) { return b.count - a.count; });
      return { key: m.key, label: T(m.label), cities: cities, count: cities.length, sum: sum };
    });
    /* 권역 묶음에 아직 들어가지 않은 도시가 생겨도 빠뜨리지 않는다. */
    const rest = codes.filter(function (c) { return !used[c]; });
    if (rest.length) {
      let sum = 0;
      const cities = rest.map(function (code) {
        const c = I.cities[code] || {};
        sum += Number(c.count) || 0;
        return { code: code, name: T(c.short || c.name), count: Number(c.count) || 0 };
      });
      cities.sort(function (a, b) { return b.count - a.count; });
      out.push({ key: 'etc', label: L5('그 밖의 도시', 'Other cities', 'Thành phố khác', 'その他の都市', '其他城市'), cities: cities, count: cities.length, sum: sum });
    }
    return {
      regions: out,
      cities: out.reduce(function (a, r) { return a + r.count; }, 0),
      total: out.reduce(function (a, r) { return a + r.sum; }, 0)
    };
  }
  function dfRenderIntlDb() {
    const stats = document.getElementById('dfDbStats');
    const regs = document.getElementById('dfDbRegions');
    const cityBox = document.getElementById('dfDbCities');
    const sumEl = document.getElementById('dfDbSum');
    if (!stats && !regs && !cityBox) return;
    const data = dfIntlRegionList();
    const intlTotal = data ? data.total : ((window.KAMF_INTL && window.KAMF_INTL.total) || 0);
    const intlCities = data ? data.cities : 0;
    const grand = DF_KR_STORES + intlTotal;

    if (stats) {
      stats.innerHTML =
        '<article class="df-stat is-on"><p class="df-stat-n">' + nf(DF_KR_STORES) + L5('곳', '', ' cửa hàng', '店', ' 家') + '</p><p class="df-stat-t">' + L5('한국 ' + DF_KR_DISTRICTS + '개 시·군·구', 'Korea — ' + DF_KR_DISTRICTS + ' districts', 'Hàn Quốc — ' + DF_KR_DISTRICTS + ' quận/huyện', '韓国 ' + DF_KR_DISTRICTS + '市区郡', '韓國 ' + DF_KR_DISTRICTS + ' 市郡區') + '</p><p class="df-stat-d">' + L5('AIDODO 통합 DB ' + nf(DF_KR_SOURCE) + '곳 (2026.09.30)', 'AIDODO integrated DB ' + nf(DF_KR_SOURCE) + ' (30 Sep 2026)', 'CSDL tích hợp AIDODO ' + nf(DF_KR_SOURCE) + ' (30/09/2026)', 'AIDODO統合DB ' + nf(DF_KR_SOURCE) + '店（2026.09.30）', 'AIDODO 整合資料庫 ' + nf(DF_KR_SOURCE) + ' 家（2026.09.30）') + '</p></article>' +
        '<article class="df-stat is-on"><p class="df-stat-n">' + nf(intlTotal) + L5('곳', '', ' cửa hàng', '店', ' 家') + '</p><p class="df-stat-t">' + L5('해외 ' + intlCities + '개 도시', 'Abroad — ' + intlCities + ' cities', 'Nước ngoài — ' + intlCities + ' thành phố', '海外 ' + intlCities + '都市', '海外 ' + intlCities + ' 城市') + '</p><p class="df-stat-d">' + L5('AIDODO 글로벌 통합 DB · 권역 ' + (data ? data.regions.length : 0) + '개', 'AIDODO global integrated DB · ' + (data ? data.regions.length : 0) + ' regions', 'CSDL toàn cầu AIDODO · ' + (data ? data.regions.length : 0) + ' khu vực', 'AIDODO グローバル統合DB · ' + (data ? data.regions.length : 0) + ' 地域', 'AIDODO 全球整合資料庫 · ' + (data ? data.regions.length : 0) + ' 個區域') + '</p></article>' +
        '<article class="df-stat"><p class="df-stat-n">' + nf(grand) + L5('곳', '', ' cửa hàng', '店', ' 家') + '</p><p class="df-stat-t">' + L5('지도 탑재 합계 (한국 + 해외)', 'Map-loaded total (Korea + abroad)', 'Tổng đã lên bản đồ (Hàn Quốc + nước ngoài)', '地図搭載の合計（韓国＋海外）', '地圖上架合計（韓國 ＋ 海外）') + '</p><p class="df-stat-d">' + L5('전체 소상공인 적재 DB는 위 실시간 지표와 같습니다', 'Full loaded SMB DB is shown in the live bar above', 'CSDL hộ kinh doanh đã nạp đầy đủ ở thanh trực tiếp phía trên', '適載済み小規模事業者DBの総数は上のリアルタイム指標のとおりです', '完整已載入小微商家資料庫見上方即時指標') + '</p></article>' +
        '<article class="df-stat"><p class="df-stat-n">' + DF_KR_CATS + L5('개', '', ' ngành', '業種', ' 種') + '</p><p class="df-stat-t">' + L5('업종 (소분류)', 'Categories (sub-class)', 'Ngành (nhóm nhỏ)', '業種（小分類）', '業別（細類）') + '</p><p class="df-stat-d">' + L5('대분류 10 · 중분류 75 · 소분류 247', '10 major · 75 mid · 247 sub', '10 nhóm lớn · 75 nhóm vừa · 247 nhóm nhỏ', '大分類10・中分類75・小分類247', '大類 10 · 中類 75 · 細類 247') + '</p></article>';
    }

    if (regs) {
      regs.innerHTML = (data ? data.regions : []).map(function (r) {
        const names = r.cities.slice(0, 4).map(function (c) { return c.name; }).join(' · ');
        return '<button type="button" class="df-dbregion" data-dbgo="' + esc(r.key) + '" title="' + esc(L5('아래 도시 목록에서 ' + r.label + ' 보기', 'See the ' + r.label + ' cities below', 'Xem các thành phố ' + r.label + ' ở dưới', '下の都市一覧で' + r.label + 'を見る', '在下方城市清單查看' + r.label)) + '">' +
          '<span class="df-dbregion-k">' + esc(r.label) + '</span>' +
          '<b class="df-dbregion-n">' + nf(r.sum) + L5('곳', '', ' quán', '店', ' 家') + '</b>' +
          '<span class="df-dbregion-c">' + r.count + L5('개 도시', ' cities', ' thành phố', '都市', ' 城市') + '</span>' +
          (names ? '<span class="df-dbregion-d">' + esc(names) + (r.cities.length > 4 ? ' …' : '') + '</span>' : '') +
        '</button>';
      }).join('');
    }

    if (cityBox) {
      cityBox.innerHTML = (data ? data.regions : []).map(function (r) {
        return '<div class="df-dbgroup" id="dfDbGroup-' + esc(r.key) + '">' +
          '<div class="df-dbgroup-h"><b>' + esc(r.label) + '</b><span>' + r.count + L5('개 도시 · ', ' cities · ', ' thành phố · ', '都市 · ', ' 城市 · ') + nf(r.sum) + L5('곳', '', ' quán', '店', ' 家') + '</span></div>' +
          '<div class="df-dbchips">' + r.cities.map(function (c) {
            return '<button type="button" class="df-dbcity" data-dbcity="' + esc(c.code) + '" title="' + esc(L5(c.name + ' 지도로 이동', 'Open the map for ' + c.name, 'Mở bản đồ ' + c.name, c.name + ' の地図へ', '移到 ' + c.name + ' 地圖')) + '">' +
              '<b>' + esc(c.name) + '</b><span>' + nf(c.count) + '</span></button>';
          }).join('') + '</div>' +
        '</div>';
      }).join('');
    }

    if (sumEl) {
      sumEl.textContent = L5(
        '지도 탑재 매장 — 한국 ' + DF_KR_DISTRICTS + '개 시·군·구 ' + nf(DF_KR_STORES) + '곳 + 해외 ' + intlCities + '개 도시 ' + nf(intlTotal) + '곳 = ' + nf(grand) + '곳 · 도시 이름을 누르면 그 도시 지도로 바로 이동합니다. (전체 소상공인 적재 DB는 위 실시간 지표 기준입니다)',
        'Map-loaded stores — ' + DF_KR_STORES.toLocaleString('en-US') + ' in all ' + DF_KR_DISTRICTS + ' Korean districts + ' + intlTotal.toLocaleString('en-US') + ' in ' + intlCities + ' cities abroad = ' + grand.toLocaleString('en-US') + '. Tap a city to open its map. (For the full loaded SMB DB see the live figures above.)',
        'Quán đã lên bản đồ — ' + nf(DF_KR_STORES) + ' ở ' + DF_KR_DISTRICTS + ' quận/huyện Hàn Quốc + ' + nf(intlTotal) + ' ở ' + intlCities + ' thành phố nước ngoài = ' + nf(grand) + '. Nhấn tên thành phố để mở bản đồ. (Tổng CSDL hộ kinh doanh đã nạp xem thanh trực tiếp phía trên.)',
        '地図搭載の店舗 — 韓国' + DF_KR_DISTRICTS + '市区郡' + nf(DF_KR_STORES) + '店＋海外' + intlCities + '都市' + nf(intlTotal) + '店＝' + nf(grand) + '店。都市名を押すとその都市の地図へ移動します。（適載済み小規模事業者DBの総数は上のリアルタイム指標のとおりです）',
        '地圖上架店家 — 韓國 ' + DF_KR_DISTRICTS + ' 市郡區 ' + nf(DF_KR_STORES) + ' 家 ＋ 海外 ' + intlCities + ' 城市 ' + nf(intlTotal) + ' 家 ＝ ' + nf(grand) + ' 家。點城市名稱即跳到該城市地圖。（完整已載入小微商家資料庫見上方即時指標）'
      );
    }
  }
  /* 검색창 안내문 — 좁은 화면(≤600px)에서는 짧은 문구를 써서 잘리지 않게 한다. */
  function dirSearchPlaceholder() {
    var narrow = false;
    try { narrow = window.matchMedia('(max-width: 600px)').matches; } catch (e) { narrow = false; }
    return narrow
      ? L5('매장명·지역·메뉴 검색', 'Store · area · menu', 'Tên quán · khu vực · món', '店名・地域・メニュー検索', '店名、地區、菜單搜尋')
      : L5('매장명·지역·업종, 또는 “지금 영업 중인 고기집”', 'Store, area, category — or “a BBQ place open now”', 'Tên quán, khu vực, ngành — hoặc “quán thịt nướng đang mở”', '店名・地域・業種、または「今営業中の焼肉店」', '店名、地區、業別，或「現在營業中的烤肉店」');
  }
  function applyDirSearchPlaceholder() {
    var input = document.getElementById('dirSearch');
    if (input) input.setAttribute('placeholder', dirSearchPlaceholder());
  }
  window.addEventListener('resize', function () { clearTimeout(window.__dirPhT); window.__dirPhT = setTimeout(applyDirSearchPlaceholder, 150); });
  function dfGoCity(code) {
    const I = window.KAMF_IKSAN;
    if (!I || !I.setRegion || !code) return;
    /* 이전 검색어·업종·상황 조건을 지우고 그 도시 전체를 보여 준다. */
    dirQuery = ''; dirChip = ''; dirSit = '';
    const input = document.getElementById('dirSearch');
    if (input) input.value = '';
    const done = function () {
      try { dfSyncPilotMarkers(); } catch (e) {}
      dfRunSearch(false);
      const el = document.getElementById('dfMap');
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      toast(L5(I.regionName ? I.regionName() + ' 지도로 이동했습니다.' : '도시 지도로 이동했습니다.', 'Moved to the map for ' + (I.regionName ? I.regionName() : 'the city') + '.', 'Đã tới bản đồ ' + (I.regionName ? I.regionName() : 'thành phố') + '.', (I.regionName ? I.regionName() : '都市') + 'の地図へ移動しました。', '已移到 ' + (I.regionName ? I.regionName() : '該城市') + ' 地圖。'));
    };
    try {
      Promise.resolve(I.setRegion(code)).then(done, done);
    } catch (e) { done(); }
  }

  /* ══════════════════════════════════════════════════════════
     정문 3단 구조 — 🏪 동네 매장(소상공인) · 🏢 기업 · 🏛️ 지자체·공공
     확정 설계(2026-12-14): CAMP(KAMF)이 전체의 정문이고, 소상공인은 정문에서
     바로 처리하며, 기업·공공은 정문 뒤에 엔터프라이즈·퍼블릭이 붙는다.
     신원 인증(8대 통합회원 SSO)·위임 권한(dt_ 위임 토큰)·접속 기록(TRACE)은 세 영역 공통.
     구조·연결 대상은 실제 서비스 주소만 쓰고, 수치·실시간 값은 지어내지 않는다.
     ══════════════════════════════════════════════════════════ */
  let dfSector = 'local';
  let dfEntDemo = 'req';
  let dfPubDept = 'tax';
  /* 지자체 AI 민원 창구 샘플을 열 때 쓰는 기관명 — cs.aidodo.kr/sample/?type=public 로 넘긴다. */
  let dfPubCsName = '전주시청';
  let dfPubCsUrl = 'https://www.jeonju.go.kr';
  let dfPubQ = 0;
  let dfPubApproved = false;
  const DF_ENT_PRESETS = [
    { k: 'aidodo', name: 'AIDODO', url: 'https://aidodo.kr' },
    { k: 'krsys', name: '케이알시스', url: 'https://www.krsys.net' },
    { k: 'cosme', name: '코스메카코리아', url: 'https://www.cosmecca.com' }
  ];
  /* 이름으로 들어온 입력을 주소로 바꿔 주는 표준 목록 — 니가 이름만 넣었을 때 실측 대상 도메인을 확정한다. */
  const DF_ENT_DOMAINS = {
    'aidodo': 'https://aidodo.kr', '에이아이도도': 'https://aidodo.kr', 'ai도도': 'https://aidodo.kr',
    '케이알시스': 'https://www.krsys.net', 'krsys': 'https://www.krsys.net',
    '코스메카코리아': 'https://www.cosmecca.com', 'cosmecca': 'https://www.cosmecca.com'
  };
  let dfEntSample = { q: '', url: '', shown: false, approved: false, geo: { status: 'idle' } };

  function dfSectorFromHash() {
    const m = (location.hash || '').toLowerCase().match(/sector=(local|enterprise|public)/);
    return m ? m[1] : null;
  }

  function dfSectorMeta() {
    return {
      local: {
        icon: '🏪',
        tab: L5('동네 매장', 'Local shops', 'Quán quanh đây', '近所の店', '附近店家'),
        tabSub: L5('소상공인', 'Small business', 'Hộ kinh doanh', '小規模事業者', '小微商家'),
        h1: L5('동네 매장 찾기', 'Find local shops', 'Tìm quán quanh đây', '近所の店を探す', '找附近店家'),
        lead: L5(
          '소상공인은 정문에서 바로 처리합니다 — 검색·지도·무료 시작·AI 매니저까지. 사장님이 로그인하면 AI 매니저가 문의·예약·주문을 대신 받습니다.',
          'Small businesses are handled right here at the front door — search, map, free start and the AI manager. Once the owner signs in, the AI manager takes the enquiries, bookings and orders.',
          'Hộ kinh doanh được xử lý ngay tại cổng chính — tìm kiếm, bản đồ, bắt đầu miễn phí của chủ quán và trợ lý AI. Khi chủ quán đăng nhập, trợ lý AI nhận câu hỏi, đặt chỗ và đơn hàng.',
          '小規模事業者は正面玄関でそのまま処理します — 検索・地図・無料開始・AIマネージャーまで。ログインすればAIマネージャーが問い合わせ・予約・注文を引き受けます。',
          '小微商家在入口直接處理 — 搜尋、地圖、免費開始與 AI 經理。老闆登入後，AI 經理代為處理詢問、訂位與訂單。'
        )
      },
      enterprise: {
        icon: '🏢',
        tab: L5('기업', 'Companies', 'Doanh nghiệp', '企業', '企業'),
        tabSub: L5('견적·계약·CS', 'Quotes · contracts · CS', 'Báo giá · hợp đồng · CS', '見積・契約・CS', '報價 · 合約 · 客服'),
        h1: L5('기업 AI 매니저의 정문', 'The front door for a company AI manager', 'Cổng chính cho trợ lý AI doanh nghiệp', '企業AIマネージャーの正面玄関', '企業 AI 經理的入口'),
        lead: L5(
          '기업의 AI 매니저가 견적·계약·고객센터 같은 내부 에이전트와 연결해 일합니다. 정문이 신원과 위임 범위를 확인한 뒤 업무를 넘깁니다.',
          'The company AI manager works through in-house agents for quotes, contracts and customer service. The front door checks identity and delegation scope first, then hands the work over.',
          'Trợ lý AI của doanh nghiệp làm việc qua các agent nội bộ: báo giá, hợp đồng, chăm sóc khách hàng. Cổng chính kiểm tra danh tính và phạm vi uỷ quyền rồi chuyển việc.',
          '企業のAIマネージャーが、見積・契約・カスタマーサービスを担う社内エージェントとつながって働きます。玄関が身元と委任範囲を確認してから仕事を渡します。',
          '企業 AI 經理透過內部代理處理報價、合約與客服。入口先確認身分與委派範圍，再把工作交出去。'
        )
      },
      public: {
        icon: '🏛️',
        tab: L5('지자체·공공', 'Government · public', 'Chính quyền · công', '自治体・公共', '地方政府 · 公共'),
        tabSub: L5('시범 샘플 · 민원·지방세·상하수도', 'Sample · civil service, tax, utilities', 'Bản mẫu · hành chính, thuế, cấp thoát nước', '試作サンプル・住民窓口・地方税・上下水道', '示範樣本 · 民政、地方稅、上下水道'),
        h1: L5('시민 AI가 들어오는 공공 창구', 'The public counter a citizen AI walks into', 'Quầy công vụ cho trợ lý AI của người dân', '市民のAIが入る公共窓口', '市民 AI 進入的公共窗口'),
        lead: L5(
          '시민의 AI 비서가 정문으로 들어오면 일반 민원·지방세·상하수도 담당 부서의 AI 창구로 연결됩니다. 지자체는 부서별 창구와 공개 범위를 자기 규칙대로 열어 둡니다.',
          'When a citizen AI assistant comes in through the front door it is routed to the AI counter of the right department — civil service, local tax or water and sewer. Each municipality opens its counters and disclosure scope under its own rules.',
          'Khi trợ lý AI của người dân vào cổng chính, hệ thống chuyển tới quầy AI của phòng ban phụ trách — hành chính, thuế địa phương hoặc cấp thoát nước. Mỗi địa phương mở quầy và phạm vi công bố theo quy định của mình.',
          '市民のAI秘書が正面玄関に入ると、住民窓口・地方税・上下水道の担当課のAI窓口へつなぎます。自治体は課ごとの窓口と公開範囲を自らの規程で開いておきます。',
          '市民的 AI 助理從入口進來後，會轉到一般民政、地方稅或上下水道承辦課的 AI 窗口。各地方政府依自己的規定開放窗口與公開範圍。'
        )
      }
    };
  }

  function dfSectorTabsHtml() {
    const M = dfSectorMeta();
    return ['local', 'enterprise', 'public'].map(function (k) {
      const m = M[k];
      const on = k === dfSector;
      return '<button type="button" class="sec-tab' + (on ? ' is-on' : '') + '" role="tab" id="secTab-' + k + '"' +
        ' data-sector-tab="' + k + '" aria-selected="' + (on ? 'true' : 'false') + '"' +
        ' aria-controls="' + (k === 'local' ? 'dfLocalBody' : 'secPanel-' + k) + '">' +
        '<span class="sec-tab-i" aria-hidden="true">' + m.icon + '</span>' +
        '<span class="sec-tab-t"><b>' + m.tab + '</b><em>' + m.tabSub + '</em></span>' +
      '</button>';
    }).join('');
  }

  function secHid(k) { return dfSector === k ? '' : ' hidden'; }

  /* 표시만 바꾼다 — 지도(#dfMap)는 그대로 두고 숨기기만 하므로, 돌아올 때 크기만 다시 맞춘다.
     (지도를 없앴다 다시 그리면 타일을 다시 받고 보던 지역이 초기화된다.) */
  function dfApplySector() {
    const host = document.querySelector('#dirFront');
    if (!host) return;
    const M = dfSectorMeta();
    const cur = M[dfSector] || M.local;
    host.querySelectorAll('[data-sector-tab]').forEach(function (b) {
      const on = b.getAttribute('data-sector-tab') === dfSector;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    host.querySelectorAll('[data-sector-only]').forEach(function (el) {
      el.hidden = el.getAttribute('data-sector-only') !== dfSector;
    });
    const h1 = host.querySelector('#secH1');
    if (h1) h1.textContent = cur.h1;
    const lead = host.querySelector('#secLead');
    if (lead) lead.textContent = cur.lead;
    if (dfSector === 'local') {
      if (!dfMap) dfInitMap();
      setTimeout(function () { try { dfMap.invalidateSize(); } catch (e) {} }, 90);
    }
  }

  function dfSetSector(s, opts) {
    /* 2026-12-21 손님 화면 다이어트 — 손님 화면은 동네 매장 하나만 둔다(기업·지자체 탭 제거). */
    s = 'local';
    dfSector = s;
    try {
      const base = location.pathname + location.search;
      history.replaceState(history.state, '', s === 'local' ? base : base + '#sector=' + s);
    } catch (e) {}
    const scrollToGate = function () {
      if (!opts || !opts.scroll) return;
      const el = document.querySelector('#secGate');
      if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { el.scrollIntoView(); } }
      else window.scrollTo(0, 0);
    };
    if (plView !== 'dir') {
      plView = 'dir';
      closePlaceDrawer();
      renderGuest();
      scrollToGate();
      return;
    }
    dfApplySector();
    scrollToGate();
  }

  /* ── GEO 실측 — geo.aidodo.kr ─────────────────────────────────────────
     AIDODO 패밀리 10개 사이트는 geo.aidodo.kr 자동 점검 결과(data/geo-monitor.json, 매일 06:00 KST)를,
     그 밖의 회사 도메인은 geo.aidodo.kr 진단 엔진(api.aidodo.kr/v1/geo/audit)이 공개 페이지를 직접 읽어 16항목 실측한다.
     읽지 못한 항목은 0점으로 남기고, 점수를 지어내지 않는다. */
  const GEO_MON = 'https://geo.aidodo.kr/data/geo-monitor.json';
  const GEO_API = 'https://api.aidodo.kr/v1/geo/audit';
  const GEO_FAMILY = { 'aidodo.kr': 'aidodo', 'pro.aidodo.kr': 'pro', 'b2b.aidodo.kr': 'b2b', 'bpo.aidodo.kr': 'bpo', 'kamf.aidodo.kr': 'kamf', 'cs.aidodo.kr': 'cs', 'cloud.aidodo.kr': 'cloud', 'pay.aidodo.kr': 'pay', 'showcase.aidodo.kr': 'showcase', 'geo.aidodo.kr': 'geo' };
  /* 항목 이름 5개국어 (ko, en, vi, ja, zh) */
  const GEO_ITEMS = {
    robots: ['robots.txt', 'robots.txt', 'robots.txt', 'robots.txt', 'robots.txt'],
    crawler: ['AI 크롤러 허용', 'AI crawlers', 'Bot AI được phép', 'AIクローラー許可', '允许 AI 爬虫'],
    ai_crawlers: ['AI 크롤러 허용', 'AI crawlers', 'Bot AI được phép', 'AIクローラー許可', '允许 AI 爬虫'],
    sitemap: ['sitemap.xml', 'sitemap.xml', 'sitemap.xml', 'sitemap.xml', 'sitemap.xml'],
    llms: ['llms.txt', 'llms.txt', 'llms.txt', 'llms.txt', 'llms.txt'],
    llms_full: ['llms-full.txt', 'llms-full.txt', 'llms-full.txt', 'llms-full.txt', 'llms-full.txt'],
    jsonld: ['JSON-LD 구조화', 'JSON-LD data', 'Dữ liệu JSON-LD', 'JSON-LD構造化', 'JSON-LD 结构化'],
    jsonld_entity: ['구조화(조직)', 'Entity data', 'Dữ liệu tổ chức', '構造化（組織）', '结构化（组织）'],
    faq: ['FAQ 구조화', 'FAQ data', 'Dữ liệu FAQ', 'FAQ構造化', 'FAQ 结构化'],
    jsonld_faq: ['FAQ 구조화', 'FAQ data', 'Dữ liệu FAQ', 'FAQ構造化', 'FAQ 结构化'],
    meta: ['제목·설명·OG', 'Title · desc · OG', 'Tiêu đề · mô tả · OG', 'タイトル・説明・OG', '标题 · 描述 · OG'],
    og: ['공유 미리보기', 'Open Graph', 'Open Graph', 'OGP', 'Open Graph'],
    title: ['페이지 제목', 'Page title', 'Tiêu đề trang', 'ページタイトル', '页面标题'],
    description: ['메타 설명', 'Meta description', 'Mô tả meta', 'メタ説明', '元描述'],
    h1: ['대표 제목(H1)', 'H1 heading', 'Tiêu đề H1', 'H1見出し', 'H1 标题'],
    canonical: ['canonical', 'canonical', 'canonical', 'canonical', 'canonical'],
    body: ['본문 정보량', 'Body content', 'Lượng nội dung', '本文情報量', '正文信息量'],
    contact: ['연락처·주소', 'Contact details', 'Liên hệ · địa chỉ', '連絡先・住所', '联系方式 · 地址'],
    lang: ['언어 선언', 'Language tag', 'Khai báo ngôn ngữ', '言語宣言', '语言声明'],
    hreflang: ['다국어 hreflang', 'hreflang', 'hreflang', 'hreflang', 'hreflang']
  };
  const geoCache = Object.create(null);
  let geoMonPromise = null;
  let geoTick = 0;

  function geoLabel(key) {
    const v = GEO_ITEMS[key];
    if (!v) return key;
    const i = LI[lang];
    return v[i == null ? 0 : i] || v[0];
  }
  function geoHost(u) {
    try { return new URL(u).host.toLowerCase().replace(/^www\./, ''); } catch (e) { return ''; }
  }
  function geoWhen(iso) {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso);
      const p = (n) => (n < 10 ? '0' + n : '' + n);
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    } catch (e) { return String(iso); }
  }
  function geoMon() {
    if (!geoMonPromise) {
      geoMonPromise = fetch(GEO_MON + '?t=' + Date.now(), { cache: 'no-store' }).then((r) => {
        if (!r.ok) throw new Error('monitor ' + r.status);
        return r.json();
      });
    }
    return geoMonPromise;
  }
  function geoCacheGet(h) {
    const c = geoCache[h];
    return c && (Date.now() - c.t) < 30 * 60 * 1000 ? c.v : null;
  }
  function geoCacheSet(h, v) { geoCache[h] = { t: Date.now(), v: v }; return v; }

  function geoAuto(host) {
    return geoMon().then((d) => {
      const s = (d.sites || []).filter((x) => x.host === host)[0];
      if (!s) throw new Error('no site');
      return geoCacheSet(host, {
        status: 'ok', src: 'auto', at: d.generated_at, host: host, score: s.score, grade: s.grade,
        items: (s.items || []).map((i) => ({ key: i.key, got: i.got, max: i.weight, status: i.status }))
      });
    });
  }
  function geoLive(target, ckey, host) {
    return fetch(GEO_API, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url_or_name: target, business_type: 'company', lang: lang })
    }).then((r) => r.json().then((j) => {
      if (!r.ok || !j || j.ok === false) throw new Error('audit ' + ((j && j.error) || r.status));
      return j;
    })).then((j) => {
      if (!j.site) return { status: 'nosite', host: host };
      if (j.site.reachable === false) return { status: 'unreachable', host: host };
      const sc = j.score || {};
      const items = (sc.breakdown || []).map((b) => ({ key: b.key, got: b.points, max: b.max, status: b.status }));
      if (!items.length) throw new Error('audit empty');
      const rhost = j.site && j.site.url ? geoHost(j.site.url) : host;
      return geoCacheSet(ckey, {
        status: 'ok', src: 'live', at: j.at || new Date().toISOString(),
        host: rhost || host, resolved: (j.resolution && j.resolution.matched) ? (j.resolution.website || '') : '',
        score: sc.value, grade: sc.grade, items: items
      });
    });
  }
  function geoMeasure() {
    const url = dfEntSample.url || '';
    const target = url || dfEntSample.q;
    const host = geoHost(url);
    const ckey = host || ('name:' + String(dfEntSample.q || '').toLowerCase());
    if (!target) return Promise.resolve({ status: 'nourl' });
    const hit = geoCacheGet(ckey);
    if (hit) return Promise.resolve(hit);
    if (host && GEO_FAMILY[host]) {
      return geoAuto(host).catch(() => geoLive(target, ckey, host)).catch(() => ({ status: 'fail', host: host }));
    }
    return geoLive(target, ckey, host).catch(() => ({ status: 'fail', host: host }));
  }
  function dfEntUrlFor(q) {
    const s = String(q || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    if (/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(\/.*)?$/i.test(s)) return 'https://' + s;
    return DF_ENT_DOMAINS[s.toLowerCase().replace(/\s+/g, '')] || '';
  }

  /* cs.aidodo.kr/sample/ — 기업·기관 이름을 넘기면 그 이름으로 만든 AI 고객센터 샘플이 열린다.
     (파라미터: name·url·type(corp|public|store)·sector·geo·lang) */
  function dfCsUrl(o) {
    const p = new URLSearchParams();
    p.set('name', (o && o.name) || 'AIDODO');
    if (o && o.url) p.set('url', o.url);
    p.set('type', o && o.type === 'public' ? 'public' : 'corp');
    if (o && o.sector) p.set('sector', o.sector);
    if (o && o.geo) p.set('geo', o.geo);
    p.set('lang', (typeof lang === 'string' && ['ko', 'en', 'ja', 'vi', 'zh'].indexOf(lang) >= 0) ? lang : 'ko');
    return 'https://cs.aidodo.kr/sample/?' + p.toString();
  }

  /* 인라인 CS 체험 — 실제 cs.aidodo.kr 샘플을 이 화면 안 iframe 으로 띄운다(같은 창에서 대화 가능). */
  let dfCsOpen = {};
  function dfCsPanel(hostId, o) {
    const host = document.getElementById(hostId);
    if (!host) return;
    const url = dfCsUrl(o);
    if (dfCsOpen[hostId]) {
      dfCsOpen[hostId] = false;
      host.hidden = true;
      host.innerHTML = '';
      document.querySelectorAll('[data-cs-toggle="' + hostId + '"]').forEach(function (b) {
        b.setAttribute('aria-expanded', 'false');
        b.textContent = b.getAttribute('data-cs-label') || b.textContent;
      });
      return;
    }
    dfCsOpen[hostId] = true;
    host.hidden = false;
    host.innerHTML =
      '<div class="sec-cs-frame-h">' +
        '<b>' + esc((o && o.name) || 'AIDODO') + ' ' + L5('AI 고객센터', 'AI help desk', 'Tổng đài AI', 'AI窓口', 'AI 客服') + '</b>' +
        '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + L5('새 창으로 열기', 'Open in a new window', 'Mở cửa sổ mới', '新しい窓で開く', '另開視窗') + ' ↗</a>' +
      '</div>' +
      '<iframe class="sec-cs-frame" src="' + esc(url) + '" title="' + esc((o && o.name) || 'AIDODO') + ' AI CS" loading="lazy" referrerpolicy="no-referrer"></iframe>' +
      '<p class="sec-demo-n">' + L5('cs.aidodo.kr의 실제 AI 고객센터(승인 전 시범 샘플)입니다. 여기서 나눈 대화는 그 샘플 화면 안에서만 돌고, 이 페이지에는 저장되지 않습니다.', 'This is the live AI help desk sample at cs.aidodo.kr (a pre-approval sample). The conversation runs inside that sample and is not stored on this page.', 'Đây là tổng đài AI thật ở cs.aidodo.kr (bản mẫu trước khi duyệt). Hội thoại chạy trong bản mẫu đó, không lưu trên trang này.', 'cs.aidodo.kr の実際のAI窓口（承認前の試作サンプル）です。会話はそのサンプル内で動き、このページには保存されません。', '這是 cs.aidodo.kr 的實際 AI 客服（核准前示範樣本）。對話只在該樣本內運作，不會儲存在此頁面。') + '</p>';
    document.querySelectorAll('[data-cs-toggle="' + hostId + '"]').forEach(function (b) {
      if (!b.getAttribute('data-cs-label')) b.setAttribute('data-cs-label', b.textContent);
      b.setAttribute('aria-expanded', 'true');
    });
    host.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* 케이알시스 1호 모델 — 가상 샘플이 아니라 실제 CS 콘솔(tenant=krsys)을 이 화면 안에서 연다.
     로그인 화면이 먼저 뜨므로(데모 계정·비밀번호 없음) 그 사실을 화면에 그대로 적는다. */
  function dfKrsysPanel(hostId) {
    const host = document.getElementById(hostId);
    if (!host) return;
    if (dfCsOpen[hostId]) {
      dfCsOpen[hostId] = false;
      host.hidden = true;
      host.innerHTML = '';
      document.querySelectorAll('[data-cs-toggle="' + hostId + '"]').forEach(function (b) {
        b.setAttribute('aria-expanded', 'false');
        b.textContent = b.getAttribute('data-cs-label') || b.textContent;
      });
      return;
    }
    dfCsOpen[hostId] = true;
    host.hidden = false;
    host.innerHTML =
      '<div class="sec-cs-frame-h">' +
        '<b>' + L5('케이알시스 AI 고객센터 · CS 콘솔(krsys)', 'KRSYS AI help desk · CS console (krsys)', 'Tổng đài AI KRSYS · CS console (krsys)', 'KRSYS AI窓口 · CSコンソール（krsys）', 'KRSYS AI 客服 · CS 主控台（krsys）') + '</b>' +
        '<a href="' + KRSYS_CS_URL + '" target="_blank" rel="noopener">' + L5('새 창으로 열기', 'Open in a new window', 'Mở cửa sổ mới', '新しい窓で開く', '另開視窗') + ' ↗</a>' +
      '</div>' +
      '<iframe class="sec-cs-frame" src="' + KRSYS_CS_URL + '" title="KRSYS AI CS console" loading="lazy" referrerpolicy="no-referrer"></iframe>';
    /* 주의 문구는 블록 바닥 한 줄에 이미 있다 — 같은 말을 두 번 적지 않는다. */
    document.querySelectorAll('[data-cs-toggle="' + hostId + '"]').forEach(function (b) {
      if (!b.getAttribute('data-cs-label')) b.setAttribute('data-cs-label', b.textContent);
      b.setAttribute('aria-expanded', 'true');
    });
    host.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* ── 1호 실전 모델 · 케이알시스 실시간 AI CS ────────────────────
     의장 지적(2026-12-16): 「캄프에서 제공하는 KRSYS에 CS 화면이 없어」.
     케이알시스는 1호 실전 모델이므로, 가상 샘플(cs.aidodo.kr/sample)이 아니라
     실제로 돌아가는 CS 콘솔(api.aidodo.kr CS-Suite · tenant=krsys)과
     영업·자동견적 시뮬레이션(bpo.aidodo.kr/krsys)을 기업 탭에서 바로 연다. */
  function dfKrsysLiveHtml() {
    return '<section class="sec-krsys" id="secKrsysLive" aria-label="' + L5('케이알시스 1호 모델 실시간 AI 고객센터', 'KRSYS first live model — AI help desk', 'KRSYS mô hình thực tế đầu tiên — tổng đài AI', 'KRSYS 実運用1号モデル — AI窓口', 'KRSYS 首個實戰模型 — AI 客服') + '">' +
      '<p class="sec-krsys-k"><span class="sec-krsys-b">' + L5('1호 실전 모델 · 주식회사 케이알시스', 'First live model · KRSYS Inc.', 'Mô hình thực tế đầu tiên · KRSYS Inc.', '実運用1号モデル · 株式会社KRSYS', '首個實戰模型 · KRSYS 股份有限公司') + '</span></p>' +
      '<h2 class="sec-krsys-t">' + L5('케이알시스가 실제로 쓰는 AI 고객센터를 지금 열어 보세요', 'Open the AI help desk KRSYS actually runs, right now', 'Mở ngay tổng đài AI mà KRSYS đang dùng thật', 'KRSYSが実際に使っているAI窓口を、いま開いてみてください', '現在就打開 KRSYS 實際在用的 AI 客服') + '</h2>' +
      '<p class="sec-krsys-d">' + L5('화면 예시가 아니라 실제 화면입니다. api.aidodo.kr CS-Suite에 연결된 케이알시스 테넌트(krsys)의 상담 콘솔과, 문의 한 통이 견적서·승인 기록까지 가는 영업 시뮬레이션을 그대로 엽니다.', 'These are the real screens, not mock-ups. You open the KRSYS tenant (krsys) of the CS console wired to api.aidodo.kr CS-Suite, and the sales simulation where one enquiry runs through to a quote and an approval record.', 'Đây là màn hình thật, không phải bản mô phỏng. Bạn mở tenant KRSYS (krsys) của CS console nối với api.aidodo.kr CS-Suite, và bản mô phỏng bán hàng nơi một yêu cầu đi tới báo giá và bản ghi phê duyệt.', '見本ではなく実際の画面です。api.aidodo.kr CS-Suite につながるKRSYSテナント（krsys）の窓口コンソールと、1件の問い合わせが見積書・承認記録まで進む営業シミュレーションをそのまま開きます。', '不是示範畫面，而是實際畫面。直接開啟連接 api.aidodo.kr CS-Suite 的 KRSYS 租戶（krsys）客服主控台，以及一筆詢問走到報價與簽核紀錄的業務模擬。') + '</p>' +
      '<div class="sec-krsys-act">' +
        '<a class="pl-btn p sec-krsys-go" id="dfKrsysCsOpen" href="' + KRSYS_CS_URL + '" target="_blank" rel="noopener">' + L5('💬 케이알시스 AI CS 바로 열기', '💬 Open the KRSYS AI help desk', '💬 Mở tổng đài AI KRSYS', '💬 KRSYS AI窓口を開く', '💬 開啟 KRSYS AI 客服') + ' ↗</a>' +
        '<button type="button" class="pl-btn sec-krsys-in" data-cs-toggle="dfKrsysCsLive" aria-expanded="false" aria-controls="dfKrsysCsLive" data-cs-label="' + L5('여기서 바로 열기', 'Open it right here', 'Mở ngay tại đây', 'ここで開く', '在此開啟') + '">' + L5('여기서 바로 열기', 'Open it right here', 'Mở ngay tại đây', 'ここで開く', '在此開啟') + '</button>' +
        '<a class="pl-btn sec-krsys-q" id="dfKrsysBpoOpen" href="' + KRSYS_BPO_URL + '" target="_blank" rel="noopener">' + L5('⚡ 영업·자동견적 시뮬레이션', '⚡ Sales · auto-quote simulation', '⚡ Mô phỏng bán hàng · báo giá tự động', '⚡ 営業・自動見積シミュレーション', '⚡ 業務 · 自動報價模擬') + ' ↗</a>' +
      '</div>' +
      '<p class="sec-krsys-l">' + L5('사람 창구', 'Person to talk to', 'Người phụ trách', '人への窓口', '人工窗口') + ' · ' +
        '<a href="' + KRSYS_PANC_CHAIR + '" target="_blank" rel="noopener">' + L5('의장 AI 비서 명함', 'Chairman’s AI assistant card', 'Danh thiếp trợ lý AI của Chủ tịch', '会長のAI秘書名刺', '董事長 AI 助理名片') + ' ↗</a> · ' +
        '<a href="' + KRSYS_PANC_LS + '" target="_blank" rel="noopener">' + L5('이동수 이사 명함', 'Director Lee Dongsu’s AI assistant card', 'Danh thiếp trợ lý AI của Giám đốc Lee Dongsu', '李東洙取締役のAI秘書名刺', '李東洙理事 AI 助理名片') + ' ↗</a></p>' +
      '<div id="dfKrsysCsLive" class="sec-cs-live" hidden></div>' +
      '<p class="sec-krsys-n">' + L5('데모 계정으로 열립니다 — 로그인 화면에서 [로그인]만 누르면 주식회사 케이알시스(krsys) 테넌트로 들어갑니다. 고객 이름·연락처는 마스킹되어 보이고, 외부로 나가는 메일은 없습니다.', 'It opens with the demo account — press [Log in] on the sign-in screen and you are in the KRSYS (krsys) tenant. Customer names and numbers appear masked, and no mail goes outside.', 'Mở bằng tài khoản demo — chỉ cần nhấn [Đăng nhập] là vào tenant KRSYS (krsys). Tên và số điện thoại khách được che, không gửi mail ra ngoài.', 'デモアカウントで開きます — ログイン画面で［ログイン］を押すと株式会社KRSYS（krsys）テナントに入ります。顧客の氏名・連絡先はマスク表示で、外部へのメール送信はありません。', '以示範帳號開啟 — 在登入畫面按［登入］即進入 KRSYS（krsys）租戶。客戶姓名、電話以遮罩顯示，不會對外寄信。') + '</p>' +
    '</section>';
  }

  /* ── 🏭 외국인 근로자 고용 기업·매장 — pay.aidodo.kr 비수탁 급여·본국 송금 파트너 레일 안내 (2026-12-20) ──
     기업 도입 신청·사장님 로그인 설명서·매장 등록 화면에서 같은 한 줄을 쓴다.
     법인 설립 후 파트너 제휴 예정·비수탁(자금 미보관·미송금, 인가 파트너가 송금)이라는 사실 경계를 그대로 적는다. */
  function railNoteHtml() {
    return '<div class="rail-note" role="note">' + L5(
      '🏭 <b>근로자 송금, 급여일에 자동으로</b> — 외국인 근로자를 고용한 기업·매장이라면 <a href="https://pay.aidodo.kr/#remittance" target="_blank" rel="noopener">pay.aidodo.kr</a>의 비수탁 급여·본국 송금 파트너 레일(센트비·한패스·GME Remit 제휴 예정)을 복지·정산 옵션으로 함께 안내해 드립니다. 급여일·비율 등록 → 급여 명세·공제액 자동 산출 → 사장님 원클릭 일괄 승인 → 본국 계좌 송금 흐름으로 이어지며, AIDODO는 자금을 보관·송금하지 않고 인가받은 파트너가 송금합니다(법인 설립 후 정식 제휴).',
      '🏭 <b>Worker remittances, automatic on payday</b> — employing foreign workers? We can also walk you through <a href="https://pay.aidodo.kr/#remittance" target="_blank" rel="noopener">pay.aidodo.kr</a> — non-custodial payroll and home-country remittance orchestrated through licensed partner rails (SentBe, Hanpass and GME Remit partnerships planned) as a welfare and settlement option. Register the payday and ratio → payslip and deduction calculated automatically → the owner approves the batch with one click → the money is sent to the home account. AIDODO does not hold or transfer funds; licensed partners handle the remittance, with partnerships planned after incorporation.',
      '🏭 <b>Chuyển tiền của người lao động, tự động vào ngày trả lương</b> — Quán · doanh nghiệp có thuê lao động nước ngoài? Chúng tôi cũng giới thiệu <a href="https://pay.aidodo.kr/#remittance" target="_blank" rel="noopener">pay.aidodo.kr</a> — giải pháp phi lưu ký điều phối lương và chuyển tiền về quê qua đối tác được cấp phép (SentBe, Hanpass, GME Remit — dự kiến hợp tác sau khi thành lập pháp nhân) như một lựa chọn phúc lợi · quyết toán. Đăng ký ngày trả lương · tỷ lệ → tự tính phiếu lương · khoản khấu trừ → chủ quán duyệt hàng loạt một chạm → chuyển về tài khoản ở quê. AIDODO không giữ hay chuyển tiền; đối tác được cấp phép thực hiện.',
      '🏭 <b>従業員の送金は、給料日に自動で</b> — 外国人労働者を雇用する企業・店舗なら <a href="https://pay.aidodo.kr/#remittance" target="_blank" rel="noopener">pay.aidodo.kr</a> の非預託型 給与・本国送金パートナーレール（SentBe・Hanpass・GME Remit、法人設立後に提携予定）も福利・精算オプションとしてご案内します。給料日・割合を登録 → 給与明細・控除額を自動計算 → オーナーのワンクリック一括承認 → 本国口座へ送金、の流れです。AIDODO は資金を保管・送金せず、免許を持つパートナーが送金します。',
      '🏭 <b>員工匯款，發薪日自動完成</b> — 雇用外籍勞工的企業、店家，可一併了解 <a href="https://pay.aidodo.kr/#remittance" target="_blank" rel="noopener">pay.aidodo.kr</a> 的非託管薪資・本國匯款夥伴通道（SentBe、Hanpass、GME Remit，預計法人設立後合作），作為福利·結算選項。登記發薪日與比例 → 自動計算薪資明細與扣款 → 老闆一鍵批次核准 → 匯入本國帳戶。AIDODO 不保管、不匯款，由取得許可的合作夥伴執行。'
    ) + '</div>';
  }

  /* ── 🏢 기업 패널 ─────────────────────────────────────────── */
  function dfEnterpriseHtml() {
    const flow = [
      [L5('요청 도착', 'Request arrives', 'Yêu cầu đến', '依頼の到着', '請求抵達'),
       L5('외부 AI·바이어·고객 AI가 견적·계약·고객센터 문의를 정문으로 보냅니다.', 'An outside AI, a buyer or a customer AI sends a quote, contract or support request to the front door.', 'AI bên ngoài, người mua hoặc AI của khách gửi yêu cầu báo giá, hợp đồng, hỗ trợ tới cổng chính.', '外部AI・バイヤー・顧客AIが、見積・契約・サポートの依頼を正面玄関へ送ります。', '外部 AI、買家或客戶 AI 把報價、合約、客服請求送到入口。')],
      [L5('신원·위임 확인', 'Identity and delegation', 'Danh tính và uỷ quyền', '身元・委任の確認', '身分與委派確認'),
       L5('8대 통합회원(통합 로그인)과 위임 토큰으로 누가 어디까지 맡겼는지 확인합니다.', 'Unified sign-in across the eight AIDODO sites plus a delegation token show who delegated what, and how far.', 'Đăng nhập hợp nhất 8 trang AIDODO và token uỷ quyền cho biết ai uỷ quyền việc gì, tới đâu.', 'AIDODO 8サイト共通の統合ログインと委任トークンで、誰がどこまで任せたかを確認します。', '以 AIDODO 八站整合 SSO 與 dt_ 委派權杖確認誰委派了什麼、到哪裡。')],
      [L5('내부 에이전트 라우팅', 'Routed to in-house agents', 'Chuyển tới agent nội bộ', '社内エージェントへ振り分け', '轉交內部代理'),
       L5('견적(RFQ)·계약·고객센터·사내 도구를 맡은 에이전트로 일을 넘깁니다.', 'The work goes to the agent that owns quotes (RFQ), contracts, customer service or an internal tool.', 'Công việc được giao cho agent phụ trách báo giá (RFQ), hợp đồng, CS hoặc công cụ nội bộ.', '見積（RFQ）・契約・カスタマーサービス・社内ツールを担当するエージェントへ渡します。', '交給負責報價（RFQ）、合約、客服或內部工具的代理。')],
      [L5('TRACE 기록', 'TRACE record', 'Bản ghi TRACE', 'TRACE記録', 'TRACE 紀錄'),
       L5('요청·위임·실행·차단이 원장에 남습니다. 결제·계약 서명은 사람 승인 없이 넘지 않습니다.', 'Request, delegation, execution and any block are written to the ledger. Payments and contract signatures never pass without a human approval.', 'Yêu cầu, uỷ quyền, thực thi và chặn đều được ghi vào sổ. Thanh toán và ký hợp đồng không vượt qua nếu không có người duyệt.', '依頼・委任・実行・遮断が台帳に残ります。決済・契約署名は人の承認なしには通りません。', '請求、委派、執行與阻擋都寫入帳本。付款與合約簽署未經人工核准不會通過。')]
    ];
    return '<section class="sec-panel" id="secPanel-enterprise" role="tabpanel" aria-labelledby="secTab-enterprise" data-sector-only="enterprise"' + secHid('enterprise') + '>' +
      /* 기업 탭을 열자마자 신청란과 연락 맥락이 먼저 온다(2026-12-16 대표 지적). */
      dfEntApplyHtml() +
      /* 1호 실전 모델 케이알시스 — 가상 샘플이 아닌 실제 CS 콘솔·영업 시뮬레이션 (2026-12-16 의장 지적) */
      dfKrsysLiveHtml() +
      dfEntSampleHtml() +
      '<details class="sec-more">' +
        '<summary>' + L5('KAMF가 하는 일 · 정문 처리 순서 보기', 'What KAMF does · the front-door steps', 'KAMF làm gì · các bước tại cổng', 'KAMFの役割・玄関での流れを見る', 'KAMF 做什麼 · 入口處理流程') + '</summary>' +
        '<div class="sec-more-in">' +
          dfStrengthsHtml() +
          '<ol class="sec-flow">' + flow.map(function (f, i) {
            return '<li><span class="sec-flow-n">' + (i + 1) + '</span><b>' + f[0] + '</b><span>' + f[1] + '</span></li>';
          }).join('') + '</ol>' +
        '</div>' +
      '</details>' +
      '<div class="sec-tech">' +
        '<div class="sec-tech-h"><b>' + L5('정문이 실제로 주고받는 것', 'What the front door actually exchanges', 'Cổng chính thực sự trao đổi gì', '玄関が実際にやり取りするもの', '入口實際交換的內容') + '</b>' +
          '<div class="sec-tech-tabs">' +
            '<button type="button" class="sec-tech-tab' + (dfEntDemo === 'req' ? ' is-on' : '') + '" data-ent-demo="req">' + L5('요청', 'Request', 'Yêu cầu', 'リクエスト', '請求') + '</button>' +
            '<button type="button" class="sec-tech-tab' + (dfEntDemo === 'dt' ? ' is-on' : '') + '" data-ent-demo="dt">' + L5('위임 토큰', 'Delegation token', 'Token uỷ quyền', '委任トークン', '委派權杖') + '</button>' +
            '<button type="button" class="sec-tech-tab' + (dfEntDemo === 'trace' ? ' is-on' : '') + '" data-ent-demo="trace">' + L5('TRACE 기록', 'TRACE record', 'Bản ghi TRACE', 'TRACE記録', 'TRACE 紀錄') + '</button>' +
          '</div>' +
        '</div>' +
        '<div id="dfEntDemo"></div>' +
      '</div>' +
    '</section>';
  }

  /* AIDODO 4대 특화 경쟁력 — 기업 대표·임원이 첫눈에 보는 자랑거리.
     네 가지가 KAMF 정문 하나로 묶여 같은 신원·위임·기록 위에서 돈다는 점을 함께 보여 준다.
     수치는 실제로 확인된 DB 값만 쓰고(기업 108,358 · 바이어 32,379 · 법인 31,693), 응대율 같은 지어낸 값은 쓰지 않는다. */
  function dfStrengthsHtml() {
    const S = [
      {
        n: '01', icon: '🌐',
        k: L5('GEO · AI 검색 최적화', 'GEO · AI search optimisation', 'GEO · tối ưu tìm kiếm AI', 'GEO · AI検索最適化', 'GEO · AI 搜尋最佳化'),
        h: L5('ChatGPT·Claude·Gemini·Perplexity가 우리 회사를 먼저 찾아 읽게', 'ChatGPT, Claude, Gemini and Perplexity find and cite the company first', 'ChatGPT, Claude, Gemini, Perplexity tìm và trích dẫn công ty trước', 'ChatGPT・Claude・Gemini・Perplexityが自社を先に読みに来る', '讓 ChatGPT、Claude、Gemini、Perplexity 先找到並引用我們公司'),
        li: [
          L5('12항목 GEO 자동 진단 — AI가 읽는 구조를 항목별로 채점', '12-point automatic GEO check — the structure AI reads, scored item by item', 'Chẩn đoán GEO 12 mục tự động — chấm điểm cấu trúc AI đọc', '12項目のGEO自動診断 — AIが読む構造を項目別に採点', '12 項 GEO 自動診斷 — 逐項為 AI 讀取的結構評分'),
          L5('llms.txt · JSON-LD 자동 생성 — 사람과 AI가 같은 값을 읽습니다', 'llms.txt and JSON-LD generated for you — people and AI read the same values', 'Tạo llms.txt và JSON-LD tự động — người và AI đọc cùng giá trị', 'llms.txt・JSON-LDを自動生成 — 人とAIが同じ値を読みます', '自動產生 llms.txt 與 JSON-LD — 人與 AI 讀到相同內容'),
          L5('인용 모니터링 — 어느 AI가 어디서 우리를 인용했는지', 'Citation monitoring — which AI cited us, and where', 'Theo dõi trích dẫn — AI nào trích dẫn ở đâu', '引用モニタリング — どのAIがどこで引用したか', '引用監測 — 哪個 AI 在哪裡引用了我們')
        ],
        links: [['geo.aidodo.kr', 'https://geo.aidodo.kr']]
      },
      {
        n: '02', icon: '📞',
        k: L5('24시간 AI 고객센터 · CS/BPO', '24-hour AI help desk · CS/BPO', 'Tổng đài AI 24/7 · CS/BPO', '24時間AI窓口 · CS/BPO', '24 小時 AI 客服 · CS/BPO'),
        h: L5('자정에도 끊기지 않는 상담 — 전화·채팅을 AI가 먼저 받습니다', 'Support that does not stop at midnight — AI answers the phone and chat first', 'Hỗ trợ không ngắt lúc nửa đêm — AI nghe điện thoại và chat trước', '深夜も途切れない応対 — 電話・チャットをAIが先に受けます', '半夜也不中斷的服務 — 電話、聊天由 AI 先接'),
        li: [
          L5('24시간 실시간 응대 — 사람은 넘겨받은 건만 봅니다', 'Answers around the clock — people only take what is handed over', 'Trả lời 24/7 — người chỉ xử lý việc được chuyển', '24時間リアルタイム応対 — 人は引き継いだ案件だけ', '24 小時即時應對 — 人工只處理轉來的案件'),
          L5('전화·채팅 BPO 자동화 — EDC 콜센터 실증 모델', 'Phone and chat BPO automated — built on the EDC contact-centre model', 'Tự động BPO điện thoại và chat — theo mô hình tổng đài EDC', '電話・チャットBPO自動化 — EDCコンタクトセンター実証モデル', '電話、聊天 BPO 自動化 — 依 EDC 客服中心實證模型'),
          L5('상담 기록이 TRACE에 남아 품질을 되짚을 수 있습니다', 'Every conversation stays in TRACE so quality can be traced back', 'Mọi cuộc trao đổi lưu trong TRACE để truy lại chất lượng', '応対記録がTRACEに残り、品質を後から検証できます', '對話紀錄留在 TRACE，可回溯品質')
        ],
        links: [['cs.aidodo.kr', 'https://cs.aidodo.kr'], ['bpo.aidodo.kr', 'https://bpo.aidodo.kr']]
      },
      {
        n: '03', icon: '📈',
        k: L5('영업기획 · 수주 에이전트', 'Sales planning · order agent', 'Kế hoạch bán hàng · agent nhận đơn', '営業企画・受注エージェント', '業務規劃 · 接單代理'),
        h: L5('문의가 들어온 순간 가견적·결재선·파이프라인까지 한 번에', 'The moment an enquiry lands: draft quote, approval line and pipeline together', 'Ngay khi có yêu cầu: báo giá nháp, tuyến phê duyệt và pipeline', '問い合わせが来た瞬間に仮見積・決裁ライン・パイプラインまで', '詢問進來的那一刻：暫定報價、簽核線與案件流程一次完成'),
        li: [
          L5('문의 즉시 가견적 초안 — 규격·수량·납기를 문서로', 'A draft quote at once — specification, quantity and lead time in a document', 'Báo giá nháp ngay — quy cách, số lượng, thời gian giao trong tài liệu', '問い合わせ直後に仮見積ドラフト — 仕様・数量・納期を文書で', '詢問即產生暫定報價草稿 — 規格、數量、交期成文'),
          L5('사내 결재 승인선 연결 — 결제·계약은 사람이 눌러야 넘어갑니다', 'Wired into the internal approval line — payment and contracts move only when a person presses', 'Nối với tuyến phê duyệt nội bộ — thanh toán, hợp đồng chỉ chuyển khi người bấm', '社内決裁ラインと接続 — 決済・契約は人が押して初めて進みます', '串接內部簽核線 — 付款、合約要人按下才前進'),
          L5('수주 파이프라인 자동 정리 — 어디까지 왔는지 한눈에', 'The order pipeline stays sorted — see where every deal stands', 'Pipeline đơn hàng tự sắp — thấy ngay mỗi đơn tới đâu', '受注パイプラインを自動整理 — どこまで進んだか一目で', '接單流程自動整理 — 一眼看出每筆進度')
        ],
        links: [['bpo.aidodo.kr/consult/', 'https://bpo.aidodo.kr/consult/'], ['cloud.aidodo.kr/admin/#sales', 'https://cloud.aidodo.kr/admin/#sales']]
      },
      {
        n: '04', icon: '🌏',
        k: L5('글로벌 바이어 매칭 · B2B', 'Global buyer matching · B2B', 'Ghép người mua toàn cầu · B2B', 'グローバルバイヤー・マッチング · B2B', '全球買家媒合 · B2B'),
        h: L5('전 세계 양방향 소싱 — 바이어와 공급사가 같은 정문에서 만납니다', 'Two-way sourcing across the world — buyers and suppliers meet at the same door', 'Tìm nguồn hai chiều toàn cầu — người mua và nhà cung cấp gặp ở cùng cổng', '世界の双方向ソーシング — バイヤーと供給元が同じ玄関で出会う', '全球雙向採購 — 買家與供應商在同一個入口相遇'),
        li: [
          L5('국내 기업 108,358곳 · 해외 바이어 32,379곳(190개국) DB', '108,358 Korean companies and 32,379 overseas buyers in 190 countries', '108.358 doanh nghiệp Hàn Quốc và 32.379 người mua ở 190 quốc gia', '韓国企業108,358社・海外バイヤー32,379社（190か国）のDB', '韓國企業 108,358 家、190 國海外買家 32,379 家'),
          L5('무역 RFQ 매칭 — 요청과 견적을 AI가 서로 맞춰 봅니다', 'Trade RFQ matching — AI lines requests up with quotes', 'Ghép RFQ thương mại — AI đối chiếu yêu cầu với báo giá', '貿易RFQマッチング — 依頼と見積をAIが突き合わせます', '貿易 RFQ 媒合 — AI 把需求與報價對上'),
          L5('해외 진출 법인 31,693건까지 함께 봅니다', 'And 31,693 overseas entities alongside them', 'Cùng với 31.693 pháp nhân ở nước ngoài', '海外進出法人31,693件も一緒に見ます', '同時納入 31,693 件海外法人')
        ],
        links: [['b2b.aidodo.kr', 'https://b2b.aidodo.kr']]
      }
    ];
    return '<section class="sec-strength">' +
      '<div class="sec-strength-h">' +
        '<p class="sec-k">' + L5('AIDODO 4대 특화 경쟁력', 'Four strengths only AIDODO has', 'Bốn thế mạnh riêng của AIDODO', 'AIDODO 4つの特化した強み', 'AIDODO 四大專屬優勢') + '</p>' +
        '<h2 class="sec-h2">' + L5('AI 시대에 회사가 먼저 갖춰야 할 네 가지를, 정문 하나에 묶었습니다', 'The four things a company needs first in the AI era, tied to one front door', 'Bốn điều doanh nghiệp cần trước tiên trong kỷ nguyên AI, gói trong một cổng chính', 'AI時代に企業がまず備えるべき4つを、ひとつの玄関にまとめました', '企業在 AI 時代最先要具備的四件事，綁在同一個入口') + '</h2>' +
        '<p class="sec-d">' + L5('따로 도입하면 비싸고 서로 끊깁니다. 정문 하나로 붙이면 같은 신원 인증·위임 토큰·TRACE 기록 위에서 네 가지가 같이 돕니다.', 'Bought separately these are costly and disconnected. Tied to one front door, all four run on the same identity, delegation token and TRACE record.', 'Mua riêng thì đắt và rời rạc. Gắn vào một cổng chính, cả bốn chạy trên cùng xác minh danh tính, token uỷ quyền và bản ghi TRACE.', '別々に導入すると高く、つながりません。ひとつの玄関に付ければ、同じ身元認証・委任トークン・TRACE記録の上で4つが一緒に動きます。', '分開採購昂貴且彼此斷裂。綁在同一個入口，四項就運行在同一套身分驗證、委派權杖與 TRACE 紀錄上。') + '</p>' +
      '</div>' +
      '<div class="sec-str-grid">' + S.map(function (c) {
        return '<article class="sec-str">' +
          '<div class="sec-str-top"><span class="sec-str-n">' + c.n + '</span>' +
            '<span class="sec-str-k">' + c.icon + ' ' + c.k + '</span></div>' +
          '<h3 class="sec-str-h">' + c.h + '</h3>' +
          '<ul class="sec-str-l">' + c.li.map(function (t) {
            return '<li>' + t + '</li>';
          }).join('') + '</ul>' +
          '<div class="sec-str-a">' + c.links.map(function (l) {
            return '<a href="' + l[1] + '" target="_blank" rel="noopener">' + l[0] + ' ↗</a>';
          }).join('') + '</div>' +
        '</article>';
      }).join('') + '</div>' +
      '<p class="sec-str-band">' + L5('네 가지 모두 KAMF 정문 하나로 — ① 신원 인증 · ② dt_ 위임 토큰 · ③ TRACE 접속 기록 위에서 안전하게 돕니다.', 'All four through one KAMF front door — running safely on ① identity, ② dt_ delegation token and ③ TRACE records.', 'Cả bốn qua một cổng chính KAMF — chạy an toàn trên ① danh tính, ② token uỷ quyền dt_ và ③ bản ghi TRACE.', '4つとも KAMF 玄関ひとつで — ① 身元認証・② dt_委任トークン・③ TRACEアクセス記録の上で安全に動きます。', '四項都走同一個 KAMF 入口 — 在 ① 身分驗證、② dt_ 委派權杖、③ TRACE 存取紀錄上安全運作。') + '</p>' +
    '</section>';
  }

  /* 「기업 샘플 고객센터 미리보기」 — DB 확보 → 샘플 제시 → 대표 승인 → 정식 연동.
     샘플은 공개 홈페이지 기반 시범본이며, 승인 전에는 대외 비공개·공식 제휴 아님을 항상 함께 표시한다. */
  function dfEntBadge() {
    return '<span class="sec-badge-warn">' + L5('공개 홈페이지 기반 시범 샘플 · 승인 전 대외 비공개(공식 제휴 아님)', 'Sample built from the public website · not for outside use before approval (not an official partnership)', 'Bản mẫu từ trang web công khai · chưa dùng bên ngoài khi chưa duyệt (không phải đối tác chính thức)', '公開ホームページに基づく試作サンプル · 承認前は対外非公開（公式提携ではありません）', '依公開網站製作的示範樣本 · 核准前不對外使用（非官方合作）') + '</span>';
  }

  function dfProcHtml(koEn) {
    return '<ol class="sec-proc">' + koEn.map(function (s, i) {
      return '<li><span class="sec-proc-n">' + (i + 1) + '</span>' + s + '</li>';
    }).join('') + '</ol>';
  }

  /* ── 기업 AI 시범·도입 바로 신청 ─────────────────────────────
     대표님 지적(2026-12-16): 「신청란이 없어」·「누구한테 연락하나고 맥락이 없음」.
     접수는 새 엔드포인트를 만들지 않고 사장님 RFQ와 같은 실제 경로
     (POST https://api.aidodo.kr/api/rfq — company·email 필수, 나머지는 자유)로 보낸다.
     담당·연락처·처리 순서는 화면에 그대로 적어, 처음 온 기업 담당자가 전화할 곳을 바로 알게 한다. */
  const ENT_APPLY_AREAS = [
    ['AI 영업', 'AI sales', 'Bán hàng AI', 'AI営業', 'AI 業務'],
    ['AI 콜센터', 'AI call centre', 'Tổng đài AI', 'AIコールセンター', 'AI 客服中心'],
    ['통합 CS', 'Unified CS', 'CS hợp nhất', '統合CS', '整合客服'],
    ['AI BPO', 'AI BPO', 'BPO AI', 'AI BPO', 'AI BPO'],
    ['전체 (먼저 상담)', 'Everything (talk first)', 'Tất cả (tư vấn trước)', 'すべて（まず相談）', '全部（先洽談）']
  ];

  function dfEntApplyHtml() {
    const areaOpts = ENT_APPLY_AREAS.map(function (a) {
      return '<option value="' + esc(a[0]) + '">' + L5(a[0], a[1], a[2], a[3], a[4]) + '</option>';
    }).join('');
    const req = '<em>*</em>';
    const flow = [
      [L5('접수 즉시 TRACE 기록', 'TRACE record on arrival', 'Ghi TRACE ngay khi nhận', '受付と同時にTRACE記録', '受理即寫入 TRACE'),
       L5('신청 내용·시각·경로가 원장에 남습니다.', 'What was sent, when and from where goes into the ledger.', 'Nội dung, thời điểm và đường dẫn được ghi vào sổ.', '申込内容・時刻・経路が台帳に残ります。', '申請內容、時間與來源都寫進帳本。')],
      [L5('영업·CS 본부 배정', 'Assigned to sales and CS', 'Phân về bán hàng · CS', '営業・CS本部へ割当', '分派業務、客服本部'),
       L5('영업·CS 본부가 겸임 담당자를 지정합니다.', 'The sales and CS division assigns the owner.', 'Bộ phận bán hàng · CS chỉ định người phụ trách.', '営業・CS本部が担当者を指名します。', '業務與客服本部指派承辦人。')],
      [L5('1영업일 내 회신', 'Reply within one business day', 'Phản hồi trong 1 ngày làm việc', '1営業日以内に返信', '1 個工作日內回覆'),
       L5('담당자가 연락해 시범 계정과 자료를 안내합니다.', 'The owner contacts you with the pilot account and material.', 'Phụ trách liên hệ, gửi tài khoản dùng thử và tài liệu.', '担当者が連絡し、実証アカウントと資料を案内します。', '承辦人聯繫並提供試辦帳號與資料。')]
    ];
    return '<section class="sec-apply" id="secEntApply">' +
      '<div class="sec-apply-h">' +
        '<p class="sec-k">' + L5('🏢 기업 AI 시범·도입 바로 신청', '🏢 Apply for an enterprise AI pilot now', '🏢 Đăng ký ngay bản thử AI doanh nghiệp', '🏢 企業AIの実証・導入をすぐ申し込む', '🏢 企業 AI 試辦 · 導入 立即申請') + '</p>' +
        '<h2 class="sec-h2">' + L5('회사 이름만 넣고 신청하면, 1영업일 안에 담당자가 시범 계정을 열어 드립니다', 'Type your company name and apply — a manager opens a pilot account within one business day', 'Chỉ cần nhập tên công ty và gửi — trong 1 ngày làm việc phụ trách sẽ mở tài khoản dùng thử', '会社名を入れて申し込めば、1営業日以内に担当者が実証アカウントを開きます', '只要填公司名稱送出，1 個工作日內承辦人就為您開立試辦帳號') + '</h2>' +
        '<p class="sec-d">' + L5('AI 영업·AI 콜센터·통합 CS·AI BPO 중 필요한 것부터 시범으로 열어 보고, 사내 결재에 쓸 자료까지 받아 보세요.', 'Start with whichever you need — AI sales, AI call centre, unified CS or AI BPO — and get the material your internal approval needs.', 'Bắt đầu thử phần bạn cần — bán hàng AI, tổng đài AI, CS hợp nhất hoặc BPO AI — và nhận cả tài liệu để trình duyệt nội bộ.', 'AI営業・AIコールセンター・統合CS・AI BPOのうち必要なものから実証で試し、社内決裁用の資料まで受け取れます。', 'AI 業務、AI 客服中心、整合客服、AI BPO 中先從需要的項目試辦，並取得內部簽核所需資料。') + '</p>' +
      '</div>' +
      '<div class="sec-apply-g">' +
        '<form class="sec-apply-form" id="dfEntApplyForm" novalidate>' +
          '<div class="sec-af-grid">' +
            '<label class="sec-af" for="dfEntCo"><span>' + L5('회사명', 'Company', 'Tên công ty', '会社名', '公司名稱') + req + '</span>' +
              '<input id="dfEntCo" name="company" type="text" autocomplete="organization" placeholder="' + L5('예: 주식회사 케이알시스', 'e.g. KRSYS Inc.', 'Ví dụ: Công ty KRSYS', '例：株式会社KRSYS', '例：KRSYS 股份有限公司') + '"></label>' +
            '<label class="sec-af" for="dfEntNm"><span>' + L5('담당자명 · 직책', 'Name and title', 'Họ tên · chức vụ', '担当者名・役職', '承辦人 · 職稱') + '</span>' +
              '<input id="dfEntNm" name="person" type="text" autocomplete="name" placeholder="' + L5('예: 김민수 · 구매팀', 'e.g. Kim Minsu, purchasing', 'Ví dụ: Kim Minsu · mua hàng', '例：キム・ミンス · 購買チーム', '例：金民秀 · 採購組') + '"></label>' +
            '<label class="sec-af" for="dfEntEm"><span>' + L5('이메일', 'Email', 'Email', 'メール', 'Email') + req + '</span>' +
              '<input id="dfEntEm" name="email" type="email" inputmode="email" autocomplete="email" placeholder="name@company.co.kr"></label>' +
            '<label class="sec-af" for="dfEntTel"><span>' + L5('연락처', 'Phone', 'Điện thoại', '連絡先', '聯絡電話') + '</span>' +
              '<input id="dfEntTel" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000"></label>' +
            '<label class="sec-af sec-af-wide" for="dfEntArea"><span>' + L5('관심 영역', 'What you need', 'Phần quan tâm', '関心領域', '關注領域') + '</span>' +
              '<select id="dfEntArea" name="area">' + areaOpts + '</select></label>' +
            '<label class="sec-af sec-af-wide" for="dfEntMsg"><span>' + L5('문의 내용', 'What you want to ask', 'Nội dung cần hỏi', 'お問い合わせ内容', '詢問內容') + '<em class="opt">' + L5('선택', 'optional', 'không bắt buộc', '任意', '選填') + '</em></span>' +
              '<textarea id="dfEntMsg" name="message" rows="2" placeholder="' + L5('예: 상담 3명이 하루 200건을 받습니다. 야간 응대와 견적 자동화를 먼저 보고 싶습니다.', 'e.g. Three agents take 200 enquiries a day; we want to see night cover and quote automation first.', 'Ví dụ: 3 người nhận 200 yêu cầu mỗi ngày; muốn xem trực đêm và tự động báo giá trước.', '例：3名で1日200件を受けています。夜間応対と見積自動化を先に見たいです。', '例：3 位客服每天處理 200 件，想先看夜間應對與報價自動化。') + '"></textarea></label>' +
          '</div>' +
          '<label class="sec-af-agree" for="dfEntAgree"><input id="dfEntAgree" type="checkbox">' +
            '<span>' + L5('문의 응대를 위한 회사명·이름·연락처 수집·이용에 동의합니다.', 'I agree to the company name, name and contact details being used to answer this enquiry.', 'Tôi đồng ý việc dùng tên công ty, họ tên và liên hệ để trả lời yêu cầu này.', 'お問い合わせ対応のため、会社名・氏名・連絡先の収集・利用に同意します。', '我同意為回覆本次詢問而蒐集、使用公司名稱、姓名與聯絡方式。') +
              ' <a href="privacy.html" target="_blank" rel="noopener">' + L5('개인정보 처리방침', 'Privacy policy', 'Chính sách quyền riêng tư', 'プライバシーポリシー', '隱私權政策') + '</a></span></label>' +
          '<div class="sec-af-act">' +
            '<button type="submit" class="pl-btn p sec-af-send" id="dfEntSend">' + L5('도입 신청서 보내기', 'Send the application', 'Gửi đơn đăng ký', '導入申込書を送る', '送出導入申請') + '</button>' +
            '<p class="sec-af-n">' + L5('접수 즉시 TRACE에 기록되고, 1영업일 안에 담당자가 회신합니다.', 'Recorded in TRACE the moment it arrives; a manager replies within one business day.', 'Ghi vào TRACE ngay khi nhận; phụ trách phản hồi trong 1 ngày làm việc.', '受付と同時にTRACEへ記録し、1営業日以内に担当者が返信します。', '受理即寫入 TRACE，1 個工作日內承辦人回覆。') + '</p>' +
          '</div>' +
          '<p class="sec-af-status" id="dfEntApplyStatus" role="status" aria-live="polite"></p>' +
        '</form>' +
        '<aside class="sec-apply-side">' +
          '<p class="sec-k">' + L5('접수 후 처리', 'What happens next', 'Sau khi tiếp nhận', '受付後の流れ', '受理後流程') + '</p>' +
          '<ol class="sec-apply-flow">' + flow.map(function (f, i) {
            return '<li><span class="sec-apply-flow-n">' + (i + 1) + '</span><span><b>' + f[0] + '</b>' + f[1] + '</span></li>';
          }).join('') + '</ol>' +
        '</aside>' +
      '</div>' +
      railNoteHtml() +
      '<p class="sec-apply-contact">' +
        L5('담당', 'Contact', 'Phụ trách', '担当', '承辦') + ' · ' +
        L5('AIDODO 기업 도입 본부 · 총괄 고도희 · 본부장 차수빈', 'AIDODO enterprise onboarding desk · head Go Dohee · Cha Subin', 'Bộ phận tiếp nhận doanh nghiệp AIDODO · Go Dohee · Cha Subin', 'AIDODO企業導入本部 · 統括コ・ドヒ · 本部長チャ・スビン', 'AIDODO 企業導入本部 · 高度熙 · 車秀彬') + ' · ' +
        '<a href="mailto:godori@aidodo.kr">godori@aidodo.kr</a> · <a href="tel:+82215447668">02-1544-7668</a>' +
      '</p>' +
    '</section>';
  }

  function dfEntApplyMark(id, bad) {
    const f = document.getElementById(id);
    const lab = f && f.closest ? f.closest('.sec-af') : null;
    if (lab) lab.classList.toggle('bad', !!bad);
  }
  function dfEntApplyStatus(kind, html) {
    const el = document.getElementById('dfEntApplyStatus');
    if (!el) return;
    el.className = 'sec-af-status' + (kind ? ' is-' + kind : '');
    el.innerHTML = html || '';
  }

  /* 접수 — 사장님 RFQ와 같은 엔드포인트·같은 스키마. 값을 지어내지 않고 입력값만 보낸다. */
  async function dfEntApplySubmit(ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    const val = function (id) { const e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; };
    const company = val('dfEntCo');
    const person = val('dfEntNm');
    const email = val('dfEntEm');
    const phone = val('dfEntTel');
    const areaEl = document.getElementById('dfEntArea');
    const area = areaEl ? areaEl.value : '';
    const note = val('dfEntMsg');
    const agreeEl = document.getElementById('dfEntAgree');
    const btn = document.getElementById('dfEntSend');
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

    dfEntApplyMark('dfEntCo', !company);
    dfEntApplyMark('dfEntEm', !emailOk);
    if (!company) {
      dfEntApplyStatus('err', '<b>' + L5('확인해 주세요', 'Please check', 'Vui lòng kiểm tra', 'ご確認ください', '請確認') + '</b>' + L5('회사명을 넣어 주세요.', 'Please enter the company name.', 'Hãy nhập tên công ty.', '会社名を入れてください。', '請填公司名稱。'));
      const f1 = document.getElementById('dfEntCo'); if (f1) f1.focus();
      return;
    }
    if (!emailOk) {
      dfEntApplyStatus('err', '<b>' + L5('확인해 주세요', 'Please check', 'Vui lòng kiểm tra', 'ご確認ください', '請確認') + '</b>' + L5('회신받을 이메일을 정확히 넣어 주세요.', 'Please enter a valid email address for the reply.', 'Hãy nhập email nhận phản hồi chính xác.', '返信を受け取るメールを正しく入れてください。', '請填寫正確的回覆信箱。'));
      const f2 = document.getElementById('dfEntEm'); if (f2) f2.focus();
      return;
    }
    if (!agreeEl || !agreeEl.checked) {
      dfEntApplyStatus('err', '<b>' + L5('확인해 주세요', 'Please check', 'Vui lòng kiểm tra', 'ご確認ください', '請確認') + '</b>' + L5('개인정보 수집·이용에 동의해 주세요.', 'Please agree to the privacy terms.', 'Hãy đồng ý điều khoản quyền riêng tư.', '個人情報の収集・利用に同意してください。', '請同意個人資料蒐集與使用。'));
      if (agreeEl) agreeEl.focus();
      return;
    }

    const lines = [
      L5('관심 영역', 'What they need', 'Phần quan tâm', '関心領域', '關注領域') + ': ' + area,
      person ? L5('담당자', 'Contact name', 'Người phụ trách', '担当者', '承辦人') + ': ' + person : '',
      phone ? L5('연락처', 'Phone', 'Điện thoại', '連絡先', '聯絡電話') + ': ' + phone : '',
      note ? L5('문의', 'Enquiry', 'Nội dung', 'お問い合わせ', '詢問') + ': ' + note : ''
    ].filter(Boolean);
    const payload = {
      site: 'kamf',
      role: L5('기업 담당자', 'Enterprise contact', 'Người phụ trách doanh nghiệp', '企業の担当者', '企業承辦人'),
      company: company,
      name: person,
      email: email,
      market: '',
      category: (L5('기업 AI 도입', 'Enterprise AI', 'AI doanh nghiệp', '企業AI導入', '企業 AI 導入') + ' · ' + area),
      quantity: '',
      message: lines.join('\n'),
      vertical: 'KAMF Enterprise · 기업 도입 신청',
      lang: lang === 'ko' ? 'ko' : 'en',
      source: location.href,
      website: '',
      at: new Date().toISOString()
    };

    if (btn) {
      if (!btn.dataset.label) btn.dataset.label = btn.textContent;
      btn.disabled = true;
      btn.textContent = L5('보내는 중…', 'Sending…', 'Đang gửi…', '送信中…', '傳送中…');
    }
    dfEntApplyStatus('note', L5('접수 중입니다…', 'Sending…', 'Đang gửi…', '送信中です…', '傳送中…'));
    try {
      const ctrl = ('AbortController' in window) ? new AbortController() : null;
      const timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
      const res = await fetch('https://api.aidodo.kr/api/rfq', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (timer) clearTimeout(timer);
      let data = {};
      try { data = await res.json(); } catch (e2) {}
      if (res.ok && data && data.ok) {
        dfEntApplyStatus('ok', '<b>' + L5('접수되었습니다', 'Received', 'Đã tiếp nhận', '受け付けました', '已受理') + '</b>' +
          (data.id ? ' · ' + L5('접수번호', 'ref.', 'số', '受付番号', '受理編號') + ' ' + esc(String(data.id)) : '') + ' — ' +
          L5('1영업일 안에 담당자가 회신하고 시범 계정을 안내합니다.', 'A manager replies within one business day with the pilot account.', 'Phụ trách phản hồi trong 1 ngày làm việc và hướng dẫn tài khoản dùng thử.', '1営業日以内に担当者が返信し、実証アカウントを案内します。', '1 個工作日內承辦人回覆並說明試辦帳號。'));
        const f = document.getElementById('dfEntApplyForm');
        if (f) f.reset();
      } else if (res.status === 400) {
        dfEntApplyStatus('err', '<b>' + L5('확인해 주세요', 'Please check', 'Vui lòng kiểm tra', 'ご確認ください', '請確認') + '</b>' + L5('회사명과 이메일을 다시 확인해 주세요.', 'Please check the company name and email.', 'Hãy kiểm tra lại tên công ty và email.', '会社名とメールをもう一度ご確認ください。', '請再確認公司名稱與信箱。'));
      } else {
        dfEntApplyStatus('err', '<b>' + L5('접수하지 못했습니다', 'Not received', 'Chưa tiếp nhận', '受け付けられませんでした', '未能受理') + '</b>' + L5('잠시 뒤 다시 보내시거나 godori@aidodo.kr · 02-1544-7668로 연락해 주세요.', 'Please try again shortly, or reach godori@aidodo.kr · 02-1544-7668.', 'Hãy gửi lại sau hoặc liên hệ godori@aidodo.kr · 02-1544-7668.', '少し後で再送するか、godori@aidodo.kr · 02-1544-7668 へご連絡ください。', '請稍後重送，或聯繫 godori@aidodo.kr · 02-1544-7668。'));
      }
    } catch (err) {
      const timedOut = err && err.name === 'AbortError';
      /* 시간 초과면 접수됐는지 알 수 없으므로 다시 보내지 않고 확인 경로를 안내한다. */
      dfEntApplyStatus('err', '<b>' + L5('접수 확인이 안 됩니다', 'Could not confirm', 'Chưa xác nhận được', '受付を確認できません', '無法確認受理') + '</b>' +
        (timedOut
          ? L5('응답이 늦어 접수 여부를 확인하지 못했습니다. 중복을 피해 다시 보내지 않았으니 godori@aidodo.kr로 확인해 주세요.', 'The reply was late, so it is unclear whether it arrived. It was not sent again to avoid a duplicate — please check with godori@aidodo.kr.', 'Phản hồi chậm nên chưa rõ đã nhận hay chưa. Không gửi lại để tránh trùng — hãy kiểm tra với godori@aidodo.kr.', '応答が遅く受付を確認できませんでした。重複を避けて再送していません。godori@aidodo.kr へご確認ください。', '回應逾時，無法確認是否受理。為避免重複未再送出，請向 godori@aidodo.kr 確認。')
          : L5('네트워크 때문에 접수하지 못했습니다. godori@aidodo.kr · 02-1544-7668로 연락해 주세요.', 'The network blocked it. Please reach godori@aidodo.kr · 02-1544-7668.', 'Mạng không gửi được. Hãy liên hệ godori@aidodo.kr · 02-1544-7668.', 'ネットワークのため送れませんでした。godori@aidodo.kr · 02-1544-7668 へご連絡ください。', '網路阻擋未能送出，請聯繫 godori@aidodo.kr · 02-1544-7668。')));
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = btn.dataset.label || L5('도입 신청서 보내기', 'Send the application', 'Gửi đơn đăng ký', '導入申込書を送る', '送出導入申請');
      }
    }
  }

  /* 미리보기의 「대표 승인 및 정식 연동 신청」 → 신청서에 회사명을 채우고 그 자리로 이동한다. */
  function dfEntApplyFromSample() {
    const nm = String(dfEntSample.q || '').trim();
    const co = document.getElementById('dfEntCo');
    if (co && nm) co.value = nm;
    dfEntApplyMark('dfEntCo', false);
    dfEntApplyStatus(nm ? 'note' : '', nm
      ? L5('‘', '‘', '‘', '「', '「') + '<b>' + esc(nm) + '</b>' + L5('’ 회사명을 신청서에 채웠습니다. 담당자 연락처를 넣고 [도입 신청서 보내기]를 누르세요.', '’ was filled into the application. Add the contact details and press Send.', '” đã được điền vào đơn. Thêm liên hệ và bấm Gửi.', '」を申込書に入れました。担当者の連絡先を入れて［導入申込書を送る］を押してください。', '」已填入申請書。請補上聯絡方式後按「送出導入申請」。')
      : L5('회사명을 넣고 신청서를 보내 주세요.', 'Enter the company name and send the application.', 'Nhập tên công ty và gửi đơn.', '会社名を入れて申込書を送ってください。', '請填公司名稱並送出申請。'));
    const box = document.getElementById('secEntApply');
    if (box && box.scrollIntoView) { try { box.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { box.scrollIntoView(); } }
    const next = document.getElementById('dfEntNm');
    setTimeout(function () { if (next) { try { next.focus({ preventScroll: true }); } catch (e) { next.focus(); } } }, 380);
  }

  function dfEntSampleHtml() {
    const proc = [
      L5('DB 확보', 'Data ready', 'Có dữ liệu', 'DB確保', '取得資料'),
      L5('샘플 제시', 'Sample shown', 'Trình bản mẫu', 'サンプル提示', '提供樣本'),
      L5('대표 승인', 'CEO approval', 'Đại diện duyệt', '代表承認', '代表核准'),
      L5('정식 연동', 'Go live', 'Liên kết chính thức', '正式連携', '正式串接')
    ];
    return '<div class="sec-sample">' +
      '<div class="sec-sample-h">' +
        '<div class="sec-sample-ht">' +
          '<p class="sec-k">' + L5('🏢 기업 샘플 고객센터 미리보기', '🏢 Company sample help desk preview', '🏢 Bản mẫu tổng đài doanh nghiệp', '🏢 企業サンプル窓口プレビュー', '🏢 企業示範客服預覽') + '</p>' +
          '<h3 class="sec-sample-t">' + L5('회사 이름을 넣으면 정문·AI 고객센터·GEO 진단을 한 화면으로 보여 드립니다', 'Type a company name and the front door, AI help desk and GEO check appear as one screen', 'Nhập tên công ty để xem cổng chính, tổng đài AI và chẩn đoán GEO trên một màn hình', '会社名を入れると、玄関・AI窓口・GEO診断を1画面で表示します', '輸入公司名稱，即可看到入口、AI 客服與 GEO 診斷的整合畫面') + '</h3>' +
        '</div>' +
        dfEntBadge() +
      '</div>' +
      dfProcHtml(proc) +
      '<div class="sec-sample-form">' +
        '<input id="dfEntSampleName" class="sec-sample-in" type="text" value="' + esc(dfEntSample.q) + '" ' +
          'placeholder="' + L5('기업명 또는 홈페이지 주소', 'Company name or website address', 'Tên công ty hoặc địa chỉ website', '企業名またはホームページのURL', '公司名稱或網站網址') + '" ' +
          'aria-label="' + L5('기업명 또는 홈페이지 주소', 'Company name or website address', 'Tên công ty hoặc địa chỉ website', '企業名またはホームページのURL', '公司名稱或網站網址') + '">' +
        '<button type="button" class="pl-btn p sec-sample-go" data-ent-sample-go>' + L5('미리보기', 'Preview', 'Xem trước', 'プレビュー', '預覽') + '</button>' +
      '</div>' +
      '<div class="sec-presets"><span>' + L5('샘플 예시', 'Examples', 'Ví dụ', '例', '範例') + '</span>' +
        DF_ENT_PRESETS.map(function (p) {
          return '<button type="button" class="sec-preset" data-ent-preset="' + p.k + '">' + p.name + '</button>';
        }).join('') +
        '<span class="sec-presets-n">' + L5('직접 입력도 됩니다', 'or type your own', 'hoặc tự nhập', '自分の入力も可', '也可自行輸入') + '</span>' +
      '</div>' +
      '<div id="dfEntSampleBox"></div>' +
    '</div>';
  }

  /* GEO 진단 카드 — 실측값만 표시한다. 읽지 못하면 숫자를 비우고 [측정 대기]로 남긴다. */
  function dfEntGeoCard() {
    const g = dfEntSample.geo || { status: 'idle' };
    const kGeo = L5('GEO 진단', 'GEO check', 'Chẩn đoán GEO', 'GEO診断', 'GEO 诊断');
    const n = g.items ? g.items.length : 0;
    if (g.status === 'ok') {
      const pass = (g.items || []).filter((i) => i.status === 'pass').length;
      const rows = (g.items || []).map((it) => {
        const cls = it.status === 'pass' ? 'ok' : it.status === 'partial' ? 'part' : 'fail';
        return '<span class="gi ' + cls + '"><em>' + esc(geoLabel(it.key)) + '</em><b>' + it.got + '/' + it.max + '</b></span>';
      }).join('');
      const note = g.src === 'auto'
        ? L5('geo.aidodo.kr 자동 점검이 {at}에 읽은 값입니다({n}항목).', 'Read by the geo.aidodo.kr automatic scan at {at} ({n} items).', 'Bản quét tự động của geo.aidodo.kr đọc lúc {at} ({n} mục).', 'geo.aidodo.kr の自動点検が {at} に読み取った値です（{n}項目）。', 'geo.aidodo.kr 自动扫描于 {at} 读取的值（{n} 项）。')
        : L5('geo.aidodo.kr 진단 엔진이 {at}에 직접 읽어 계산했습니다({n}항목). 읽지 못한 항목은 0점입니다.', 'Measured by the geo.aidodo.kr engine at {at} ({n} items). Items it could not read stay at zero.', 'Công cụ geo.aidodo.kr đo lúc {at} ({n} mục). Mục không đọc được vẫn 0 điểm.', 'geo.aidodo.kr の診断エンジンが {at} に直接読んで算出しました（{n}項目）。読めなかった項目は0点です。', 'geo.aidodo.kr 诊断引擎于 {at} 直接读取计算（{n} 项），读不到的项保持 0 分。');
      return '<p class="sec-demo-k">' + kGeo + '<span class="sec-demo-e live">' + L5('실측 결과', 'measured', 'kết quả đo', '実測結果', '实测结果') + '</span></p>' +
        '<p class="sec-geo-n">' + g.score + '<span>/100</span><b class="sec-geo-g">' + esc(g.grade) + '</b></p>' +
        '<div class="sec-geo-grid">' + rows + '</div>' +
        '<p class="sec-geo-sum">' + L5('{n}개 항목 중 {p}개 통과', '{p} of {n} items passed', 'Đạt {p}/{n} mục', '{n}項目中{p}項目合格', '{n} 项中通过 {p} 项').replace('{n}', n).replace('{p}', pass) + '</p>' +
        '<p class="sec-demo-n">' + note.replace('{at}', geoWhen(g.at)).replace('{n}', n) + (g.host ? ' · ' + esc(g.host) : '') + '</p>';
    }
    const working = g.status === 'loading' || g.status === 'idle';
    const unreach = g.status === 'unreachable';
    const nosite = g.status === 'nosite';
    const msg = working
      ? L5('geo.aidodo.kr 실측 엔진이 공개 페이지를 읽고 있습니다. 보통 3~5초 걸립니다.', 'The geo.aidodo.kr engine is reading the public site. This usually takes 3–5 seconds.', 'Công cụ geo.aidodo.kr đang đọc trang công khai. Thường 3–5 giây.', 'geo.aidodo.kr の実測エンジンが公開ページを読み込んでいます。通常3〜5秒です。', 'geo.aidodo.kr 实测引擎正在读取公开网站，通常需要 3–5 秒。')
      : unreach
        ? L5('공개 페이지에 접속하지 못했습니다. 도메인 철자를 확인하거나 geo.aidodo.kr에서 직접 진단해 주세요.', 'The public page could not be reached. Check the domain spelling, or run the audit at geo.aidodo.kr.', 'Không truy cập được trang công khai. Hãy kiểm tra tên miền hoặc đo trực tiếp tại geo.aidodo.kr.', '公開ページに接続できませんでした。ドメインの綴りを確認するか、geo.aidodo.kr で直接診断してください。', '无法访问公开页面。请检查域名拼写，或直接在 geo.aidodo.kr 诊断。')
      : nosite
        ? L5('이 이름으로 공개 홈페이지를 찾지 못했습니다. 홈페이지 주소를 함께 넣으면 바로 실측합니다.', 'No public website was found for that name. Add the website address and it is measured right away.', 'Không tìm thấy trang web công khai với tên này. Nhập địa chỉ website để đo ngay.', 'この名前では公開ホームページが見つかりませんでした。ホームページのURLを入れると実測します。', '未找到该名称的公开网站。填入网站地址即可实测。')
      : L5('실측 응답을 받지 못했습니다. geo.aidodo.kr에서 직접 진단해 주세요.', 'No measurement response. Please run the audit at geo.aidodo.kr.', 'Không có phản hồi đo. Hãy đo trực tiếp tại geo.aidodo.kr.', '実測応答がありません。geo.aidodo.kr で直接診断してください。', '未收到实测响应。请直接在 geo.aidodo.kr 诊断。');
    return '<p class="sec-demo-k">' + kGeo + '<span class="sec-demo-e wait">' + (working ? L5('실측 중', 'measuring', 'đang đo', '実測中', '实测中') : unreach ? L5('접속 확인 필요', 'check domain', 'kiểm tra domain', '接続の確認が必要', '需确认域名') : nosite ? L5('주소 필요', 'address needed', 'cần địa chỉ', 'URLが必要', '需要网址') : L5('측정 대기', 'no result', 'chờ đo', '測定待ち', '等待实测')) + '</span></p>' +
      '<p class="sec-geo-n">—<span>/100</span></p>' +
      '<p class="sec-demo-n">' + msg + '</p>' +
      (working ? '' : '<p class="sec-demo-n"><a href="https://geo.aidodo.kr/" target="_blank" rel="noopener">geo.aidodo.kr ↗</a></p>');
  }

  function dfStartGeo() {
    const tick = ++geoTick;
    dfEntSample.geo = { status: 'loading' };
    const paint = () => {
      const col = document.getElementById('dfEntGeoCol');
      if (col) col.innerHTML = dfEntGeoCard();
    };
    paint();
    geoMeasure().then((v) => {
      if (tick !== geoTick) return;
      dfEntSample.geo = (v && v.status === 'ok') ? v : { status: (v && v.status && v.status !== 'ok') ? v.status : 'fail' };
      paint();
    }, () => {
      if (tick !== geoTick) return;
      dfEntSample.geo = { status: 'fail' };
      paint();
    });
  }

  function dfRenderEntSample() {
    const box = document.getElementById('dfEntSampleBox');
    if (!box) return;
    if (!dfEntSample.shown) {
      box.innerHTML = '<p class="sec-sample-empty">' + L5('회사 이름을 넣고 [미리보기]를 누르면, 이 회사의 정문·CS·GEO 샘플 화면이 여기에 나옵니다.', 'Enter a company name and press Preview — its front door, CS and GEO sample appears here.', 'Nhập tên công ty và bấm Xem trước — cổng chính, CS và GEO mẫu xuất hiện ở đây.', '会社名を入れて［プレビュー］を押すと、この会社の玄関・CS・GEOのサンプルがここに出ます。', '輸入公司名稱並按「預覽」，該公司的入口、客服與 GEO 樣本會顯示在這裡。') + '</p>';
      return;
    }
    const name = esc(dfEntSample.q);
    box.innerHTML =
      '<div class="sec-demo-wrap">' +
        '<p class="sec-demo-sub">' + L5('‘', '‘', '‘', '「', '「') + '<b>' + name + '</b>' + L5('’ 시범 샘플', '’ sample', '” bản mẫu', '」サンプル', '」示範樣本') + '</p>' +
        '<div class="sec-demo3">' +
          '<div class="sec-demo-c" id="dfEntGeoCol">' + dfEntGeoCard() + '</div>' +
          '<div class="sec-demo-c">' +
            '<p class="sec-demo-k">' + L5('AI 고객센터 (CS)', 'AI help desk (CS)', 'Tổng đài AI (CS)', 'AI窓口（CS）', 'AI 客服（CS）') +
              '<span class="sec-demo-e live">' + L5('실제 연결', 'live', 'đã nối', '実接続', '已連結') + '</span></p>' +
            '<div class="sec-cs">' +
              '<p class="sec-cs-q">' + L5('고객 · “납기랑 최소 주문량이 어떻게 되나요?”', 'Customer · “What are the lead time and minimum order?”', 'Khách · “Thời gian giao và số lượng tối thiểu là bao nhiêu?”', 'お客様 · 「納期と最小発注量は？」', '客戶 · 「交期與最小訂購量是多少？」') + '</p>' +
              '<p class="sec-cs-a">' + L5('AI · 정문에서 신원 확인을 마친 문의입니다. 공개된 자료에 있는 값만 안내하고, 확인이 필요한 값은 담당자에게 넘깁니다.', 'AI · This came through the front door with identity checked. It answers only from published material and passes anything unconfirmed to a person.', 'AI · Yêu cầu đã qua xác minh danh tính tại cổng chính. Chỉ trả lời theo tài liệu công khai, giá trị chưa xác nhận thì chuyển cho người phụ trách.', 'AI · 玄関で身元確認を終えた問い合わせです。公開資料にある値だけを案内し、確認が必要な値は担当者へ渡します。', 'AI · 這是已於入口完成身分確認的詢問。只依公開資料回答，需確認的值轉給承辦人。') + '</p>' +
              '<p class="sec-cs-h">' + L5('담당자 · 확인 후 1영업일 안에 회신', 'Staff · reply within one business day after checking', 'Phụ trách · phản hồi trong 1 ngày làm việc', '担当者 · 確認後1営業日以内に返信', '承辦人 · 確認後 1 個工作日內回覆') + '</p>' +
              '<a class="pl-btn p sec-cs-open" href="' + esc(dfCsUrl({ name: dfEntSample.q, url: dfEntSample.url, type: 'corp' })) + '" target="_blank" rel="noopener" data-ent-cs-open>' +
                L5('이 기업 AI 고객센터 열기', 'Open this company’s AI help desk', 'Mở tổng đài AI của công ty này', 'この企業のAI窓口を開く', '開啟該公司 AI 客服') + ' ↗</a>' +
              '<button type="button" class="pl-btn sec-cs-inline" data-cs-toggle="dfEntCsLive" aria-expanded="false" data-cs-label="' + L5('여기서 바로 체험', 'Try it right here', 'Thử ngay tại đây', 'ここで試す', '在此試用') + '">' + L5('여기서 바로 체험', 'Try it right here', 'Thử ngay tại đây', 'ここで試す', '在此試用') + '</button>' +
            '</div>' +
            '<p class="sec-demo-n">' + L5('위 두 줄은 예시 대화입니다. 버튼을 누르면 cs.aidodo.kr의 이 기업 AI 고객센터(승인 전 시범 샘플)가 새 창이나 이 화면 안에서 바로 열립니다.', 'The two lines above are an example. The buttons open this company’s AI help desk at cs.aidodo.kr (a pre-approval sample) in a new window or right here.', 'Hai dòng trên là hội thoại ví dụ. Các nút mở tổng đài AI của công ty tại cs.aidodo.kr (bản mẫu trước khi duyệt) ở cửa sổ mới hoặc ngay tại đây.', '上の2行は会話例です。ボタンを押すと、cs.aidodo.kr のこの企業のAI窓口（承認前の試作サンプル）が新しい窓またはこの画面内で開きます。', '上方兩行是示範對話。按下按鈕會在另開視窗或此畫面內開啟 cs.aidodo.kr 的該公司 AI 客服（核准前示範樣本）。') + '</p>' +
          '</div>' +
          '<div class="sec-demo-c">' +
            '<p class="sec-demo-k">' + L5('KAMF 정문', 'KAMF front door', 'Cổng chính KAMF', 'KAMF 玄関', 'KAMF 入口') + '</p>' +
            '<ul class="sec-gate3">' +
              '<li><b>①</b>' + L5('신원 인증 · 8대 통합회원(통합 로그인)', 'identity · eight-site unified sign-in', 'danh tính · đăng nhập hợp nhất 8 trang', '身元認証 · 8サイト統合ログイン', '身分驗證 · 八站整合登入') + '</li>' +
              '<li><b>②</b>' + L5('위임 · dt_ 위임 토큰(응대 범위)', 'delegation · dt_ token (support scope)', 'uỷ quyền · token dt_ (phạm vi hỗ trợ)', '委任 · dt_トークン（応対範囲）', '委派 · dt_ 權杖（應對範圍）') + '</li>' +
              '<li><b>③</b>' + L5('기록 · TRACE 원장', 'record · TRACE ledger', 'bản ghi · sổ TRACE', '記録 · TRACE台帳', '紀錄 · TRACE 帳本') + '</li>' +
            '</ul>' +
            '<p class="sec-gate-route">' + L5('→ CS AI · 견적 데스크로 라우팅', '→ routed to CS AI and the quote desk', '→ chuyển tới CS AI và bàn báo giá', '→ CS AI・見積デスクへ振り分け', '→ 轉至客服 AI 與報價台') + '</p>' +
            '<p class="sec-demo-n">' + L5('정문은 세 영역이 같이 씁니다 — 소상공인 매장도 같은 인증·위임·기록을 씁니다.', 'All three areas share this door — small shops use the same identity, delegation and records.', 'Cả ba lĩnh vực dùng chung cổng này — quán nhỏ cũng dùng cùng xác minh, uỷ quyền, bản ghi.', '玄関は3領域共通です — 小規模店舗も同じ認証・委任・記録を使います。', '入口由三領域共用 — 小微店家也用同一套驗證、委派與紀錄。') + '</p>' +
          '</div>' +
        '</div>' +
        '<div id="dfEntCsLive" class="sec-cs-live" hidden></div>' +
        '<div class="sec-approve">' +
          '<button type="button" class="pl-btn p" data-ent-approve>' + L5('대표 승인 및 정식 연동 신청', 'CEO approval and go-live request', 'Đại diện duyệt và yêu cầu liên kết chính thức', '代表承認・正式連携の申し込み', '代表核准與正式串接申請') + '</button>' +
          '<p class="sec-approve-n">' + L5('누르면 위 「기업 AI 시범·도입 바로 신청」 신청서에 회사명이 채워지고 신청 칸으로 이동합니다. 승인 전에는 이 샘플을 대외에 쓰지 않습니다.', 'Pressing it fills the company name into the application above and moves you there. The sample is not used outside before approval.', 'Nhấn vào sẽ điền tên công ty vào đơn phía trên và chuyển tới đó. Trước khi duyệt, bản mẫu không dùng ra ngoài.', '押すと上の「企業AIの実証・導入」申込書に会社名が入り、その欄へ移動します。承認前はこのサンプルを対外利用しません。', '按下後會把公司名稱填入上方申請書並跳至該處。核准前不對外使用此樣本。') + '</p>' +
        '</div>' +
      '</div>';
  }

  function dfSetEntDemo(k) {
    dfEntDemo = k;
    document.querySelectorAll('[data-ent-demo]').forEach(function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-ent-demo') === k);
    });
    dfRenderEntDemo();
  }

  function dfRunEntSample(name) {
    const el = document.getElementById('dfEntSampleName');
    const q = String(name != null ? name : (el ? el.value : '')).trim();
    /* 빈 입력은 AIDODO 로 — 이름만 넣어도 DB/프리셋으로 도메인을 찾아 실측한다. */
    const target = q || 'AIDODO';
    dfEntSample.q = target;
    dfEntSample.url = dfEntUrlFor(target);
    dfEntSample.shown = true;
    dfEntSample.approved = false;
    const input = document.getElementById('dfEntSampleName');
    if (input && q) input.value = q;
    dfRenderEntSample();
    dfStartGeo();
    const box = document.getElementById('dfEntSampleBox');
    if (box && box.scrollIntoView) { try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }
  }

  function dfRenderEntDemo() {
    const box = document.getElementById('dfEntDemo');
    if (!box) return;
    const note = '<p class="sec-tech-n">' + L5('형식 예시입니다. 실제 값·응답은 연동된 기업 계정에서만 만들어집니다.', 'This shows the shape of the exchange. Real values and replies are produced only in a linked company account.', 'Đây là ví dụ về hình thức. Giá trị và phản hồi thật chỉ sinh ra trong tài khoản doanh nghiệp đã liên kết.', '形式の例です。実際の値・応答は連携した企業アカウントでのみ作られます。', '這是格式範例。實際值與回應只在已連結的企業帳號中產生。') + '</p>';
    let body = '';
    if (dfEntDemo === 'dt') {
      const rows = [
        [L5('발급', 'Issued by', 'Cấp bởi', '発行', '核發'), L5('기업 관리자 → 사내 AI 매니저', 'The company admin → the in-house AI manager', 'Quản trị viên → trợ lý AI nội bộ', '企業管理者 → 社内AIマネージャー', '企業管理者 → 內部 AI 經理')],
        [L5('범위', 'Scope', 'Phạm vi', '範囲', '範圍'), L5('견적 요청 · 계약 초안 · 고객센터 1차 응대', 'quote requests · contract drafts · first-line support', 'yêu cầu báo giá · nháp hợp đồng · CS cấp 1', '見積依頼・契約ドラフト・一次対応', '報價請求 · 合約草稿 · 客服一線')],
        [L5('제외', 'Excluded', 'Loại trừ', '除外', '排除'), L5('결제 실행 · 계약 서명 · 대외 발송 — 사람 승인 필요', 'taking payment · signing contracts · external sending — needs a human approval', 'thanh toán · ký hợp đồng · gửi ra ngoài — cần người duyệt', '決済実行・契約署名・外部送信 — 人の承認が必要', '付款執行 · 合約簽署 · 對外發送 — 需人工核准')],
        [L5('만료', 'Expiry', 'Hết hạn', '失効', '到期'), L5('정한 시간이 지나면 스스로 멈춥니다', 'it stops by itself when the set time passes', 'tự dừng khi hết thời gian đặt trước', '定めた時間が過ぎれば自動で止まります', '設定時間一到就自動停止')],
        [L5('기록', 'Record', 'Bản ghi', '記録', '紀錄'), L5('발급·사용·차단이 TRACE 원장에 남습니다', 'issue, use and block all stay in the TRACE ledger', 'cấp, dùng, chặn đều lưu trong sổ TRACE', '発行・使用・遮断がTRACE台帳に残ります', '核發、使用、阻擋都留在 TRACE 帳本')]
      ];
      body = '<div class="sec-kv">' + rows.map(function (r) {
        return '<div class="sec-kv-r"><b>' + r[0] + '</b><span>' + r[1] + '</span></div>';
      }).join('') + '</div>';
    } else if (dfEntDemo === 'trace') {
      const rows = [
        ['12:01:07', L5('요청', 'Request', 'Yêu cầu', '依頼', '請求'), L5('buyer-agent가 견적 요청을 정문으로 보냄', 'buyer-agent sends a quote request to the front door', 'buyer-agent gửi yêu cầu báo giá tới cổng chính', 'buyer-agentが見積依頼を玄関へ送信', 'buyer-agent 把報價請求送到入口')],
        ['12:01:07', L5('위임', 'Delegation', 'Uỷ quyền', '委任', '委派'), L5('dt_ 위임 토큰 확인 — 견적 범위', 'dt_ delegation token checked — quote scope', 'kiểm tra token dt_ — phạm vi báo giá', 'dt_委任トークン確認 — 見積範囲', '確認 dt_ 委派權杖 — 報價範圍')],
        ['12:01:08', L5('라우팅', 'Routing', 'Định tuyến', '振り分け', '路由'), L5('b2b.aidodo.kr 견적 데스크로 넘김', 'handed to the quote desk at b2b.aidodo.kr', 'chuyển tới bàn báo giá b2b.aidodo.kr', 'b2b.aidodo.kr 見積デスクへ', '轉交 b2b.aidodo.kr 報價台')],
        ['12:01:12', L5('회신', 'Reply', 'Phản hồi', '返信', '回覆'), L5('견적 초안 3건 회신', 'three draft quotes returned', 'trả 3 bản nháp báo giá', '見積ドラフト3件を返信', '回覆 3 份報價草稿')],
        ['12:01:12', L5('봉인', 'Sealed', 'Niêm phong', '封緘', '封存'), L5('TRACE 해시로 기록', 'written with a TRACE hash', 'ghi bằng hash TRACE', 'TRACEハッシュで記録', '以 TRACE 雜湊寫入')]
      ];
      body = '<div class="sec-log">' + rows.map(function (r) {
        return '<div class="sec-log-r"><time>' + r[0] + '</time><b>' + r[1] + '</b><span>' + r[2] + '</span></div>';
      }).join('') + '</div>';
    } else {
      body = '<pre class="sec-mono">POST https://api.aidodo.kr/mcp\nAuthorization: Bearer dt_…\nContent-Type: application/json\n\n{\n  "jsonrpc": "2.0",\n  "method": "tools/call",\n  "params": {\n    "name": "&lt;tool&gt;",\n    "arguments": { "intent": "rfq.quote" }\n  }\n}</pre>';
    }
    box.innerHTML = body + note;
  }

  /* ── 🏛️ 지자체·공공 패널 ──────────────────────────────────── */
  function dfPublicDept(key) {
    const D = {
      civil: {
        icon: '🏛️',
        name: L5('일반 민원', 'Civil service', 'Hành chính', '住民窓口', '一般民政'),
        desc: L5('전입·주민등록·증명서·민원 신청', 'Moving-in, resident register, certificates, applications', 'Chuyển hộ, sổ hộ khẩu, giấy chứng nhận, đơn xin', '転入・住民登録・証明書・申請', '遷入、戶籍、證明書、申請'),
        desk: L5('민원지원과 민원실', 'Civil service desk', 'Phòng hành chính', '住民課 窓口', '民政課 窗口'),
        scope: L5('본인 확인 · 증명서 발급 신청 (읽기·발급)', 'identity check · certificate issue (read and issue)', 'xác minh danh tính · cấp giấy chứng nhận (đọc và cấp)', '本人確認・証明書交付申請（閲覧・交付）', '本人確認 · 證明書核發申請（讀取、核發）'),
        reply: L5('필요 서류와 처리 기간을 안내하고, 발급·신청은 본인 확인 뒤에 접수합니다.', 'Explains the papers and processing time; issue and applications are accepted after the identity check.', 'Hướng dẫn giấy tờ và thời gian xử lý; việc cấp và nộp đơn nhận sau khi xác minh danh tính.', '必要書類と処理期間を案内し、交付・申請は本人確認の後に受け付けます。', '說明所需文件與處理時間；核發與申請在本人確認後受理。'),
        qs: [
          L5('전입신고 서류가 뭐예요?', 'What do I need to report a move?', 'Chuyển hộ cần giấy tờ gì?', '転入届に必要な書類は？', '遷入申報要準備什麼？'),
          L5('주민등록등본 떼고 싶어요', 'I need a resident register copy', 'Tôi cần bản sổ hộ khẩu', '住民登録謄本がほしい', '我想申請戶籍謄本'),
          L5('도로 파손을 신고하고 싶어요', 'I want to report road damage', 'Tôi muốn báo đường hỏng', '道路の損傷を届けたい', '我想通報道路損壞')
        ]
      },
      tax: {
        icon: '🧾',
        name: L5('지방세', 'Local tax', 'Thuế địa phương', '地方税', '地方稅'),
        desc: L5('취득세·재산세·자동차세·지방소득세', 'Acquisition, property, vehicle and local income tax', 'Thuế mua, tài sản, xe, thu nhập địa phương', '取得税・財産税・自動車税・地方所得税', '取得稅、財產稅、汽車稅、地方所得稅'),
        desk: L5('세무과 지방세팀', 'Tax office · local tax team', 'Phòng thuế · tổ thuế địa phương', '税務課 地方税係', '稅務課 地方稅組'),
        scope: L5('지방세 고지·납부 내역 (읽기 전용)', 'local tax notices and payments (read only)', 'thông báo và nộp thuế địa phương (chỉ đọc)', '地方税の通知・納付履歴（閲覧のみ）', '地方稅通知、繳納紀錄（僅讀取）'),
        reply: L5('고지서의 과세표준·세율 변동 근거로 설명합니다. 금액은 기관 고지서 값으로만 답합니다.', 'Explains it from the tax base and rate changes on the notice. Amounts are answered only from the authority notice.', 'Giải thích theo căn cứ tính thuế và thay đổi thuế suất trên thông báo. Số tiền chỉ trả lời theo thông báo của cơ quan.', '通知書の課税標準・税率の変動根拠で説明します。金額は機関の通知書の値のみで答えます。', '依通知書的課稅標準與稅率變動說明。金額只依機關通知書的值回答。'),
        qs: [
          L5('재산세 왜 올랐어요?', 'Why did my property tax go up?', 'Sao thuế tài sản tăng?', '財産税はなぜ上がった？', '財產稅為什麼漲了？'),
          L5('자동차세 연납하면 싸요?', 'Is prepaying vehicle tax cheaper?', 'Nộp trước thuế xe có rẻ hơn?', '自動車税の前納は安くなる？', '汽車稅預繳比較便宜嗎？'),
          L5('취득세 얼마 나와요?', 'How much acquisition tax will I pay?', 'Thuế mua là bao nhiêu?', '取得税はいくら？', '取得稅要繳多少？')
        ]
      },
      water: {
        icon: '💧',
        name: L5('상하수도', 'Water and sewer', 'Cấp thoát nước', '上下水道', '上下水道'),
        desc: L5('요금·누수 신고·개전/폐전', 'Bills, leak reports, new or closed supply', 'Hoá đơn, báo rò, mở/đóng nước', '料金・漏水届・開栓/閉栓', '水費、漏水通報、開栓/停水'),
        desk: L5('상하수도과 요금팀', 'Waterworks billing team', 'Phòng cấp thoát nước · tổ thu phí', '上下水道課 料金係', '上下水道課 計費組'),
        scope: L5('요금 고지·검침 이력 (읽기) · 누수 신고 접수', 'bills and meter readings (read) · leak report intake', 'hoá đơn và lịch ghi số (đọc) · nhận báo rò', '料金通知・検針履歴（閲覧）・漏水届の受付', '水費通知、抄表紀錄（讀取） · 漏水通報受理'),
        reply: L5('검침 이력과 고지서를 대조해 설명하고, 누수 신고는 접수번호를 받아 부서로 넘깁니다.', 'Checks the readings against the bill, and a leak report gets a receipt number and goes to the team.', 'Đối chiếu lịch ghi số với hoá đơn; báo rò được cấp số tiếp nhận và chuyển cho tổ phụ trách.', '検針履歴と通知書を照合して説明し、漏水届は受付番号を取って担当へ渡します。', '比對抄表紀錄與帳單說明；漏水通報取得受理號碼後轉交承辦。'),
        qs: [
          L5('이번 달 수도요금이 이상해요', 'This month water bill looks odd', 'Hoá đơn nước tháng này lạ', '今月の水道料金がおかしい', '這個月水費怪怪的'),
          L5('누수 신고는 어디에 해요?', 'Where do I report a leak?', 'Báo rò ở đâu?', '漏水はどこへ届ける？', '漏水要跟誰通報？'),
          L5('개전 신청하고 싶어요', 'I want to open a water supply', 'Tôi muốn mở nước', '開栓を申し込みたい', '我想申請開栓')
        ]
      }
    };
    return D[key] || D.tax;
  }

  function dfPublicHtml() {
    const depts = ['civil', 'tax', 'water'];
    const flow = [
      [L5('시민 AI 도착', 'Citizen AI arrives', 'AI người dân đến', '市民AIの到着', '市民 AI 抵達'),
       L5('시민의 AI 비서가 “재산세 왜 올랐어요” 같은 질문을 정문으로 가져옵니다.', 'The citizen AI assistant brings a question such as “why did my property tax go up” to the front door.', 'Trợ lý AI của người dân mang câu hỏi như “sao thuế tài sản tăng” tới cổng chính.', '市民のAI秘書が「財産税はなぜ上がった」といった質問を玄関へ持ってきます。', '市民的 AI 助理把「財產稅為什麼漲了」這類問題帶到入口。')],
      [L5('신원·위임 확인', 'Identity and delegation', 'Danh tính và uỷ quyền', '身元・委任の確認', '身分與委派確認'),
       L5('본인 확인과 열람 범위를 한 번만 확인합니다 — 8대 통합회원(통합 로그인) · 위임 토큰.', 'Identity and read scope are checked once — eight-site unified sign-in and a delegation token.', 'Xác minh danh tính và phạm vi đọc một lần — đăng nhập hợp nhất 8 trang và token uỷ quyền.', '本人確認と閲覧範囲を一度だけ確認します — AIDODO 8サイト統合ログイン・委任トークン。', '本人確認與讀取範圍只確認一次 — AIDODO 八站 SSO、dt_ 委派權杖。')],
      [L5('부서 창구 연결', 'Routed to the right desk', 'Chuyển tới quầy phụ trách', '担当窓口へ接続', '轉接承辦窗口'),
       L5('일반 민원·지방세·상하수도 담당 부서의 AI 창구로 넘깁니다.', 'Handed to the AI counter of the civil service, local tax or water team.', 'Chuyển tới quầy AI của phòng hành chính, thuế địa phương hoặc cấp thoát nước.', '住民窓口・地方税・上下水道の担当課のAI窓口へ渡します。', '交給一般民政、地方稅或上下水道承辦課的 AI 窗口。')],
      [L5('TRACE 기록', 'TRACE record', 'Bản ghi TRACE', 'TRACE記録', 'TRACE 紀錄'),
       L5('누가 무엇을 열람하고 어떤 답을 받았는지 원장에 봉인합니다.', 'The ledger seals who read what and which answer came back.', 'Sổ ghi lại ai đọc gì và nhận câu trả lời nào, có niêm phong.', '誰が何を閲覧しどんな回答を得たかを台帳に封緘します。', '把誰讀了什麼、得到什麼答覆封存在帳本。')]
    ];
    const proc = [
      L5('공개 자료 확인', 'Public data check', 'Kiểm tra dữ liệu công khai', '公開資料の確認', '確認公開資料'),
      L5('부서 샘플 제시', 'Department sample', 'Bản mẫu phòng ban', '課サンプル提示', '提供課室樣本'),
      L5('담당 부서 승인', 'Department approval', 'Phòng ban phê duyệt', '担当課の承認', '承辦課核准'),
      L5('정식 연동', 'Go live', 'Liên kết chính thức', '正式連携', '正式串接')
    ];
    const badge = '<span class="sec-badge-warn">' + L5('공개 자료 기반 시범 샘플 · 담당 부서 승인 전 대외 비공개(공식 위탁 아님)', 'Sample built from public data · not for outside use before the department approves (not an official commission)', 'Bản mẫu từ dữ liệu công khai · chưa dùng bên ngoài khi phòng ban chưa duyệt (không phải uỷ thác chính thức)', '公開資料に基づく試作サンプル · 担当課の承認前は対外非公開（公式委託ではありません）', '依公開資料製作的示範樣本 · 承辦課核准前不對外使用（非官方委託）') + '</span>';
    return '<section class="sec-panel" id="secPanel-public" role="tabpanel" aria-labelledby="secTab-public" data-sector-only="public"' + secHid('public') + '>' +
      '<div class="sec-ph">' +
        '<h2 class="sec-h2">' + L5('시민의 AI가 정문으로 들어오면, 담당 부서 창구로 연결됩니다', 'When a citizen AI comes in through the front door, it reaches the right department counter', 'Khi AI của người dân vào cổng chính, hệ thống nối tới quầy của phòng ban phụ trách', '市民のAIが正面玄関に入ると、担当課の窓口へつながります', '市民 AI 從入口進來後，會接到承辦課窗口') + '</h2>' +
      '</div>' +
      '<details class="sec-more">' +
        '<summary>' + L5('정문 처리 순서 보기', 'The front-door steps', 'Các bước tại cổng', '玄関での流れを見る', '入口處理流程') + '</summary>' +
        '<div class="sec-more-in">' +
          '<ol class="sec-flow">' + flow.map(function (f, i) {
            return '<li><span class="sec-flow-n">' + (i + 1) + '</span><b>' + f[0] + '</b><span>' + f[1] + '</span></li>';
          }).join('') + '</ol>' +
        '</div>' +
      '</details>' +
      '<div class="sec-sample">' +
        '<div class="sec-sample-h">' +
          '<div class="sec-sample-ht">' +
            '<p class="sec-k">' + L5('🏛️ 지자체 민원 AI 샘플 미리보기', '🏛️ Municipal civil-service AI sample', '🏛️ Bản mẫu AI hành chính địa phương', '🏛️ 自治体窓口AIサンプル', '🏛️ 地方政府民政 AI 樣本') + '</p>' +
            '<h3 class="sec-sample-t">' + L5('부서를 고르면 그 창구의 샘플이 바로 나옵니다', 'Pick a department and its counter sample appears', 'Chọn phòng ban để xem bản mẫu quầy đó', '担当課を選ぶとその窓口のサンプルが出ます', '選擇承辦課，即顯示該窗口樣本') + '</h3>' +
          '</div>' +
          badge +
        '</div>' +
        dfProcHtml(proc) +
        '<div class="sec-depts" role="group" aria-label="' + L5('부서 선택', 'Choose a department', 'Chọn phòng ban', '担当課を選ぶ', '選擇承辦課') + '">' +
          depts.map(function (k) {
            const d = dfPublicDept(k);
            const on = k === dfPubDept;
            return '<button type="button" class="sec-dept' + (on ? ' is-on' : '') + '" data-pub-dept="' + k + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
              '<span class="sec-dept-i" aria-hidden="true">' + d.icon + '</span>' +
              '<b>' + d.name + '</b><em>' + d.desc + '</em></button>';
          }).join('') +
        '</div>' +
        '<div class="sec-pub" id="dfPubDemo"></div>' +
        '<div class="sec-approve" id="dfPubApprove"></div>' +
      '</div>' +
      '<p class="sec-note">' + L5('화면 예시입니다. 실제 연결은 지자체별 협약 뒤에 열리고, 여기서 누른 질의는 어디로도 전송·저장되지 않습니다.', 'This is a screen example. Real connections open after an agreement with each municipality, and nothing you press here is sent or stored.', 'Đây là ví dụ trên màn hình. Kết nối thật mở sau thoả thuận với từng địa phương; nội dung bạn bấm ở đây không được gửi hay lưu.', '画面例です。実際の接続は自治体ごとの協定の後に開き、ここで押した内容はどこにも送信・保存されません。', '畫面範例。實際連線在各地方政府簽約後開放，這裡點按的內容不會傳送或儲存。') + '</p>' +
    '</section>';
  }

  function dfPubApprovalBox() {
    const d = dfPublicDept(dfPubDept);
    const subj = '[KAMF] 지자체 민원 AI 정식 연동 승인 요청';
    const body = '요청: KAMF 정문 · ' + d.name + ' 창구 정식 연동 승인\n담당 부서:\n연락처:\n';
    const href = 'mailto:godori@aidodo.kr?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
    return '<div class="sec-approve-box">' +
      '<p class="sec-approve-t">' + L5('승인 요청서', 'Approval request', 'Yêu cầu phê duyệt', '承認依頼書', '核准申請書') + '</p>' +
      '<ul class="sec-approve-l">' +
        '<li>' + L5('창구', 'Counter', 'Quầy', '窓口', '窗口') + ' · <b>' + d.desk + '</b></li>' +
        '<li>' + L5('범위', 'Scope', 'Phạm vi', '範囲', '範圍') + ' · ' + d.scope + '</li>' +
        '<li>' + L5('공개', 'Disclosure', 'Công bố', '公開', '公開') + ' · ' + L5('승인 전 대외 비공개', 'not public before approval', 'chưa công khai khi chưa duyệt', '承認前は対外非公開', '核准前不對外公開') + '</li>' +
      '</ul>' +
      '<div class="sec-approve-acts">' +
        '<a class="pl-btn p" href="' + href + '">' + L5('승인 요청서 보내기', 'Send the approval request', 'Gửi yêu cầu phê duyệt', '承認依頼書を送る', '送出核准申請書') + ' ↗</a>' +
        '<a class="pl-btn" href="https://cs.aidodo.kr/" target="_blank" rel="noopener">' + L5('상담으로 문의', 'Ask by chat', 'Hỏi qua tư vấn', 'チャットで相談', '線上洽詢') + ' ↗</a>' +
      '</div>' +
      '<p class="sec-approve-n2">' + L5('이 화면은 예시라 자동 접수되지 않습니다. 위 버튼은 메일 앱이나 상담 창을 여는 실제 연결입니다.', 'This screen is an example and does not submit by itself. The buttons open your mail app or the support chat.', 'Màn hình này là ví dụ, không tự gửi. Các nút mở ứng dụng mail hoặc cửa sổ tư vấn.', 'この画面は例で自動受付はありません。ボタンはメールアプリや相談窓口を開きます。', '此畫面為範例，不會自動送出。按鈕會開啟郵件程式或線上洽詢。') + '</p>' +
    '</div>';
  }

  function dfRenderPubApprove() {
    const box = document.getElementById('dfPubApprove');
    if (!box) return;
    box.innerHTML =
      '<button type="button" class="pl-btn p" data-pub-approve>' + (dfPubApproved
        ? L5('승인 요청서 접기', 'Close the approval request', 'Thu gọn yêu cầu duyệt', '承認依頼を閉じる', '收起核准申請')
        : L5('담당 부서 승인 요청', 'Request department approval', 'Yêu cầu phòng ban phê duyệt', '担当課へ承認を依頼', '向承辦課提出核准申請')) + '</button>' +
      '<p class="sec-approve-n">' + L5('승인 전에는 이 샘플을 대외에 쓰지 않습니다. 담당 부서 확인 → 창구·공개 범위 설정 → 3개월 시범 순서로 정식 연동합니다.', 'Before approval the sample is not used outside. After approval: department check, counter and disclosure scope, then a three-month pilot.', 'Trước khi duyệt, bản mẫu không dùng ra ngoài. Sau khi duyệt: phòng ban kiểm tra, đặt quầy và phạm vi công bố, chạy thí điểm 3 tháng.', '承認前はこのサンプルを対外利用しません。承認後は担当課確認→窓口・公開範囲設定→3か月パイロットの順で正式連携します。', '核准前不對外使用此樣本。核准後依承辦課確認、窗口與公開範圍設定、三個月試辦的順序正式串接。') + '</p>' +
      (dfPubApproved ? dfPubApprovalBox() : '');
  }

  function dfRenderPubDemo() {
    const box = document.getElementById('dfPubDemo');
    if (!box) return;
    const d = dfPublicDept(dfPubDept);
    const qs = d.qs || [];
    const qi = Math.max(0, Math.min(dfPubQ, qs.length - 1));
    const q = qs[qi] || '';
    const steps = [
      [L5('시민 AI', 'Citizen AI', 'AI người dân', '市民AI', '市民 AI'), '“' + q + '”'],
      [L5('① 정문', '① Front door', '① Cổng chính', '① 玄関', '① 入口'), L5('신원 확인 — 본인·세대주 (8대 통합회원 · 통합 로그인)', 'identity check — the person or householder (eight-site unified sign-in)', 'xác minh danh tính — bản thân hoặc chủ hộ (đăng nhập hợp nhất 8 trang)', '本人確認 — 本人・世帯主（AIDODO 8サイト統合ログイン）', '本人確認 — 本人、戶長（八站整合登入）')],
      [L5('② 위임', '② Delegation', '② Uỷ quyền', '② 委任', '② 委派'), d.scope],
      [L5('③ 연결', '③ Routed', '③ Kết nối', '③ 接続', '③ 轉接'), d.desk + L5(' 창구', ' counter', ' quầy', ' 窓口', ' 窗口')],
      [L5('④ 기록', '④ Record', '④ Bản ghi', '④ 記録', '④ 紀錄'), L5('TRACE — 질의·열람·회신을 봉인', 'TRACE — the question, the read and the reply are sealed', 'TRACE — câu hỏi, lượt đọc và phản hồi được niêm phong', 'TRACE — 質問・閲覧・返信を封緘', 'TRACE — 封存提問、讀取與回覆')],
      [L5('회신', 'Reply', 'Phản hồi', '返信', '回覆'), d.reply]
    ];
    box.innerHTML =
      '<div class="sec-pub-h"><b>' + d.icon + ' ' + d.name + '</b><span>' + d.desk + '</span><span class="sec-demo-e">' + L5('시범 샘플', 'sample', 'bản mẫu', '試作サンプル', '示範樣本') + '</span></div>' +
      '<div class="sec-pub-q">' + qs.map(function (s, i) {
        return '<button type="button" class="sec-qbtn' + (i === qi ? ' is-on' : '') + '" data-pub-q="' + i + '" aria-pressed="' + (i === qi ? 'true' : 'false') + '">' + s + '</button>';
      }).join('') + '</div>' +
      '<div class="sec-chain">' + steps.map(function (s) {
        return '<div class="sec-step"><span class="sec-step-k">' + s[0] + '</span><span class="sec-step-v">' + s[1] + '</span></div>';
      }).join('') + '</div>' +
      '<div class="sec-pub-cs">' +
        '<p class="sec-demo-k">' + L5('AI 고객센터 (CS)', 'AI help desk (CS)', 'Tổng đài AI (CS)', 'AI窓口（CS）', 'AI 客服（CS）') +
          '<span class="sec-demo-e live">' + L5('실제 연결', 'live', 'đã nối', '実接続', '已連結') + '</span></p>' +
        '<form class="sec-cs-form sec-cs-form2" data-pub-cs-form>' +
          '<input id="dfPubCsInst" type="text" name="inst" maxlength="40" value="' + esc(dfPubCsName) + '" ' +
            'placeholder="' + L5('기관명 (예: 전주시청)', 'Authority name (e.g. Jeonju City)', 'Tên cơ quan (ví dụ: Jeonju)', '機関名（例：全州市庁）', '機關名稱（例：全州市廳）') + '" ' +
            'aria-label="' + L5('기관명', 'Authority name', 'Tên cơ quan', '機関名', '機關名稱') + '">' +
          '<input id="dfPubCsUrl" type="text" name="site" maxlength="120" value="' + esc(dfPubCsUrl) + '" ' +
            'placeholder="' + L5('홈페이지 주소 (선택)', 'Website (optional)', 'Trang web (tuỳ chọn)', 'ホームページ（任意）', '網站（選填）') + '" ' +
            'aria-label="' + L5('홈페이지 주소', 'Website address', 'Địa chỉ website', 'ホームページURL', '網站網址') + '">' +
          '<button type="submit" class="pl-btn p">' + L5('지자체 AI 민원 창구 열기', 'Open the authority AI desk', 'Mở quầy AI hành chính', '自治体AI窓口を開く', '開啟地方政府 AI 窗口') + ' ↗</button>' +
        '</form>' +
        '<button type="button" class="pl-btn" data-cs-toggle="dfPubCsLive" aria-expanded="false" data-cs-label="' + L5('여기서 바로 체험', 'Try it right here', 'Thử ngay tại đây', 'ここで試す', '在此試用') + '">' + L5('여기서 바로 체험', 'Try it right here', 'Thử ngay tại đây', 'ここで試す', '在此試用') + '</button>' +
        '<p class="sec-demo-n">' + L5('기관 이름을 넣으면 cs.aidodo.kr에서 그 기관의 AI 민원 창구 샘플(type=public)이 실제로 열립니다. 위 부서 예시는 화면 설명이고, 이 버튼이 실제 AI 고객센터로 가는 길입니다.', 'Enter an authority and cs.aidodo.kr opens that authority’s AI civil-service desk (type=public). The department arrows above explain the screen; these buttons are the real way into the AI help desk.', 'Nhập tên cơ quan để cs.aidodo.kr mở quầy AI hành chính của cơ quan đó (type=public). Các bước phía trên chỉ giải thích màn hình; nút này là đường vào tổng đài AI thật.', '機関名を入れると、cs.aidodo.kr でその機関のAI住民窓口サンプル（type=public）が実際に開きます。上の部署の流れは画面の説明で、このボタンが実際のAI窓口への入り口です。', '輸入機關名稱，cs.aidodo.kr 會開啟該機關的 AI 民政窗口樣本（type=public）。上方課室流程是畫面說明，這個按鈕才是實際進入 AI 客服的入口。') + '</p>' +
      '</div>' +
      '<div id="dfPubCsLive" class="sec-cs-live" hidden></div>';
  }

  function dfSetPubDept(k) {
    if (['civil', 'tax', 'water'].indexOf(k) < 0) return;
    dfPubDept = k;
    dfPubQ = 0;
    dfPubApproved = false;
    document.querySelectorAll('[data-pub-dept]').forEach(function (b) {
      const on = b.getAttribute('data-pub-dept') === k;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    dfRenderPubDemo();
    dfRenderPubApprove();
  }

  /* ── 공통 3대 인프라 (세 영역 공통) ───────────────────────── */
  function dfInfraHtml() {
    const items = [
      ['①',
       L5('신원 인증', 'Identity', 'Danh tính', '身元認証', '身分驗證'),
       L5('8대 통합회원 · 통합 로그인. 소상공인·기업 담당자·공공 창구가 같은 계정 체계로 확인합니다.', 'Eight-site integrated account and unified sign-in — the small business, the company staff and the public counter are checked on one account system.', 'Tài khoản tích hợp 8 trang và đăng nhập hợp nhất — hộ kinh doanh, nhân viên doanh nghiệp và quầy công vụ xác minh trên cùng hệ thống.', 'AIDODO 8サイト統合会員・統合ログイン。小規模事業者・企業担当者・公共窓口を同じアカウント体系で確認します。', '八站整合會員與整合登入。小微商家、企業人員、公共窗口以同一帳號體系確認。'),
       'https://cloud.aidodo.kr/account/', L5('내 계정', 'My account', 'Tài khoản', 'マイアカウント', '我的帳號')],
      ['②',
       L5('위임 권한', 'Delegated authority', 'Quyền uỷ quyền', '委任権限', '委派權限'),
       L5('dt_ 위임 토큰과 안전장치. AI가 사람 대신 결제·계약에 서명하지 못하도록 범위를 정해 넘깁니다.', 'A dt_ delegation token and safeguards — the scope is set so an AI cannot pay or sign a contract in place of a person.', 'Token uỷ quyền dt_ và cơ chế an toàn — đặt phạm vi để AI không thể thanh toán hay ký hợp đồng thay người.', 'dt_委任トークンと安全装置。AIが人の代わりに決済・契約署名をしないよう範囲を定めて渡します。', 'dt_ 委派權杖與安全機制。設定範圍，讓 AI 不能代替人付款或簽約。'),
       'https://aidodo.kr/mcp/', L5('위임·MCP 안내', 'Delegation and MCP', 'Uỷ quyền · MCP', '委任・MCP案内', '委派 · MCP 說明')],
      ['③',
       L5('접속 기록', 'Access record', 'Bản ghi truy cập', 'アクセス記録', '存取紀錄'),
       L5('TRACE 원장. 누가 무엇을 위임해 무엇이 실행됐는지 해시로 봉인해 남깁니다.', 'The TRACE ledger — who delegated what and what ran is sealed with a hash and kept.', 'Sổ TRACE — ai uỷ quyền gì, việc gì đã chạy, được niêm phong bằng hash.', 'TRACE台帳。誰が何を委任し何が実行されたかをハッシュで封緘して残します。', 'TRACE 帳本。以雜湊封存誰委派了什麼、執行了什麼。'),
       'https://cs.aidodo.kr/', L5('기록 열람·문의', 'Records and support', 'Xem bản ghi · hỗ trợ', '記録閲覧・問い合わせ', '紀錄查閱 · 洽詢')]
    ];
    return '<section class="sec-infra" aria-label="' + L5('세 영역 공통 인프라', 'Infrastructure shared by all three', 'Hạ tầng chung cho cả ba', '3領域共通インフラ', '三領域共用基礎') + '">' +
      '<p class="sec-infra-k">' + L5('세 영역 공통 — 정문 아래에서 같이 도는 3대 인프라', 'Shared by all three — the three systems running under the front door', 'Dùng chung cho cả ba — ba hệ thống chạy dưới cổng chính', '3領域共通 — 玄関の下で一緒に動く3つの基盤', '三領域共用 — 在入口下一起運作的三大基礎') + '</p>' +
      '<div class="sec-infra-g">' + items.map(function (it) {
        return '<div class="sec-inf"><b><span class="sec-inf-n" aria-hidden="true">' + it[0] + '</span>' + it[1] + '</b>' +
          '<span>' + it[2] + '</span>' +
          '<a href="' + it[3] + '" target="_blank" rel="noopener">' + it[4] + ' ↗</a>' +
          (it[0] === '②'
            ? '<button type="button" class="sec-inf-pickle" data-pickle-open>' + L5('🥒 피클 연결 키 발급', '🥒 Issue a Pickle connect key', '🥒 Cấp khoá kết nối Pickle', '🥒 Pickle接続キーを発行', '🥒 簽發 Pickle 連接密鑰') + '</button>'
            : '') +
        '</div>';
      }).join('') + '</div>' +
    '</section>';
  }

  function renderDirFront() {
    const host = document.querySelector('#dirFront');
    if (!host) return;
    dfSector = 'local';
    const total = DIR_ORDER.length;
    /* 첫 화면 빠른 칩은 [내 주변] + 맛집·카페·호텔·병원·주유소 5개 (2026-12-22 의장 지시로 병원·주유소 추가).
       「지금 영업중」은 해외·국내 구분 없이 뺐고, 누르면 엉망이던 지역 트렌드 줄도 뺐다. */
    const chips = [
      ['음식', L5('맛집', 'Food', 'Món ăn', 'グルメ', '美食'), '🍽️'],
      ['비알코올', L5('카페', 'Cafe', 'Cà phê', 'カフェ', '咖啡'), '☕'],
      ['숙박', L5('호텔', 'Hotels', 'Khách sạn', 'ホテル', '飯店'), '🛏️'],
      ['병원', L5('병원', 'Hospitals', 'Bệnh viện', '病院', '医院'), '🏥'],
      ['주유소', L5('주유소', 'Gas', 'Trạm xăng', 'ガソリン', '加油站'), '⛽']
    ];
    host.innerHTML = '' +
      /* 구글 지도형(map-first) 첫 화면 (2026-12-21) —
         지도를 크게 깔고 그 위에 검색창·빠른 칩을 올린다. 시·도/시·군·구/업종/행정동 선택기는
         첫 화면에서 접어 두고(「지역·업종 직접 고르기」) 필요할 때만 펼친다. */
      '<h1 class="sec-h1-sr" id="secH1">' + dfSectorMeta().local.h1 + '</h1>' +

      '<div id="dfLocalBody" role="tabpanel">' +
      '<section class="df-main" id="dfFind">' +
        '<div class="df-split">' +
          '<div class="df-map-wrap" id="dfMapWrap">' +
            '<div class="df-map-top" id="dfMapTop">' +
              /* 구글 지도형 알약 검색창 (2026-12-21) — 녹색 [AI로 찾기] 버튼을 없애고,
                 좌측 돋보기 아이콘 + 입력 시 우측 ✕ 지우기 버튼만 둔다.
                 입력 중에는 검색창 바로 아래 #dfSuggest 후보 드롭다운이 뜬다. */
              '<div class="df-sgwrap">' +
                '<div class="df-searchbig" id="dfSearchBox" role="search">' +
                  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>' +
                  '<input id="dirSearch" type="search" value="' + esc(dirQuery) + '" placeholder="' + dirSearchPlaceholder() + '" aria-label="' + L5('매장 검색', 'Search stores', 'Tìm quán', '店舗検索', '搜尋店家') + '" autocomplete="off" enterkeyhint="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="dfSuggest">' +
                  '<button type="button" id="dfSearchClear" class="df-search-clear" aria-label="' + L5('검색어 지우기', 'Clear search', 'Xoá từ khoá', '検索語を消す', '清除搜尋字') + '" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
                '</div>' +
                '<div class="df-suggest" id="dfSuggest" role="listbox" aria-label="' + L5('검색 후보', 'Search suggestions', 'Gợi ý tìm kiếm', '検索候補', '搜尋建議') + '" hidden></div>' +
              '</div>' +
              '<div class="df-quickchips" role="group" aria-label="' + L5('빠른 조건', 'Quick filters', 'Bộ lọc nhanh', 'クイック条件', '快速條件') + '">' +
                '<button type="button" class="df-nearchip" data-dnear title="' + L5('위치를 허용하시면 지금 계신 곳에서 가장 가까운 시·군·구(국내 256곳·해외 95개 도시)로 지도를 옮깁니다.', 'Allow location and the map moves to the nearest district — 256 in Korea and 95 cities abroad.', 'Cho phép vị trí để bản đồ chuyển tới quận/huyện gần nhất — 256 ở Hàn Quốc và 95 thành phố nước ngoài.', '位置情報を許可すると、今いる場所に一番近い市区郡（韓国256・海外95都市）へ地図を移します。', '允許位置後，地圖會移到離您最近的市郡區（韓國 256 處、海外 95 城市）。') + '">' + PL_ICON.pin + '<span>' + L5('내 주변', 'Near me', 'Quanh đây', '近く', '附近') + '</span></button>' +
                chips.map(function (c) {
                  return '<button type="button" class="df-chip" data-dchip="' + c[0] + '" aria-pressed="false"><span class="df-chip-ico" aria-hidden="true">' + c[2] + '</span>' + c[1] + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div class="df-map-canvas" id="dfMap" role="application" aria-label="' + L5('매장 지도', 'Store map', 'Bản đồ quán', '店舗地図', '店家地圖') + '"></div>' +
            '<div class="df-map-fabs">' +
              '<button type="button" class="df-fab df-fab-loc" data-dnear aria-label="' + L5('내 위치', 'My location', 'Vị trí của tôi', '現在地', '我的位置') + '" title="' + L5('위치를 허용하시면 지금 계신 곳으로 지도를 옮깁니다.', 'Allow location and the map moves to where you are.', 'Cho phép vị trí để bản đồ tới chỗ bạn đang ở.', '位置情報を許可すると現在地へ地図を移します。', '允許定位就移到您所在的位置。') + '">' + PL_ICON.pin + '<span class="sec-sr">' + L5('내 위치', 'My location', 'Vị trí của tôi', '現在地', '我的位置') + '</span></button>' +
              '<button type="button" class="df-fab df-fab-scan is-ready" data-dscan aria-label="' + L5('이 지도 안에서 찾기', 'Search this map', 'Tìm trong bản đồ này', 'この地図内で探す', '在此地圖中尋找') + '" title="' + L5('지금 화면에 보이는 지도 영역의 매장을 찾습니다. 지도를 옮기면 그 영역을 다시 찾습니다.', 'Finds the stores in the map area you see now. Move the map to search another area.', 'Tìm quán trong vùng bản đồ đang thấy. Di chuyển bản đồ để tìm vùng khác.', 'いま見えている地図範囲の店舗を探します。地図を動かすとその範囲を探し直します。', '尋找目前可見地圖範圍內的店家。移動地圖後會重新尋找該範圍。') + '">' + PL_ICON.ai + L5('이 지도 안에서 찾기', 'Search this map', 'Tìm trong bản đồ này', 'この地図内で探す', '在此地圖中尋找') + '</button>' +
            '</div>' +
            '<div class="df-map-fallback" id="dfMapFallback" hidden>' +
              '<p class="df-map-fb-t">' + L5('지도를 불러오지 못했습니다.', 'The map could not be loaded.', 'Không tải được bản đồ.', '地図を読み込めませんでした。', '無法載入地圖。') + '</p>' +
              '<p class="df-map-fb-d">' + L5('아래 목록에서 매장을 바로 열 수 있습니다.', 'You can still open the stores from the list.', 'Bạn vẫn mở được quán từ danh sách.', '下の一覧から直接開けます。', '仍可從下方清單直接開啟。') + '</p>' +
              '<div class="df-map-fb-list" id="dfMapFbList"></div>' +
            '</div>' +
            '<p id="dfScanHint" hidden>' + L5('지금 보이는 영역의 매장을 찾습니다', 'Finds the stores in the area you see now', 'Tìm quán trong vùng đang thấy', 'いま見えている範囲の店舗を探します', '尋找目前可見範圍內的店家') + '</p>' +
          '</div>' +
          '<aside class="df-results" aria-label="' + L5('매장 목록', 'Store list', 'Danh sách quán', '店舗一覧', '店家清單') + '">' +
            /* 하단 시트 핸들 — 아래로 드래그/탭하면 시트를 접어 지도를 크게 본다 (2026-12-21) */
            '<div class="df-sheet-grab" role="button" tabindex="0" aria-label="' + L5('시트 접기 — 지도 크게 보기', 'Collapse panel — see the map', 'Thu gọn bảng — xem bản đồ', 'シートを閉じる — 地図を広く', '收合面板 — 放大地圖') + '" aria-expanded="true"></div>' +
            /* 접힌 시트 — 핸들 + 한 줄 요약 + 펼치기 (접힌 상태에서만 보인다) */
            '<button type="button" class="df-sheet-peek" id="dfSheetPeek" aria-label="' + L5('시트 펼치기', 'Expand panel', 'Mở rộng bảng', 'シートを開く', '展開面板') + '">' +
              '<span class="df-sheet-peek-t" id="dfSheetPeekT"></span>' +
              '<span class="df-sheet-peek-c" aria-hidden="true">' + L5('펼치기', 'Expand', 'Mở rộng', '開く', '展開') + ' <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg></span>' +
            '</button>' +
            /* 후보 1곳을 고르면 하단 시트에는 이 상세 카드 1장만 남긴다 (2026-12-21) */
            '<div class="df-detail" id="dfDetail" hidden></div>' +
            '<div class="df-ainote" id="dfAiNote" hidden></div>' +
            /* 주변 대표 랜드마크 — 거리 구간 2묶음 (2026-12-22). 첫 화면(검색 없음)에서만 채워진다. */
            '<section class="df-lmk" id="dfLandmarks" hidden></section>' +
            /* 2026-12-22 의장 지시 — 첫 화면 3섹션 가로 캐러셀(주변 핫플 둘러보기·대표 명소·숙박시설).
               검색어·칩·필터 없음(기본 첫 화면)일 때만 보이고, 더보기/검색/칩을 누르면 기존 목록으로 간다. */
            '<section class="df-home3" id="dfHome3" hidden></section>' +
            '<p class="df-searchhint df-hint-one" id="dfSearchHint" hidden></p>' +
            /* 「케이알시스」·「KRSYS」 검색에서만 결과 맨 위에 공식 카드를 띄운다 — 매장 숫자·필터에는 관여하지 않는다. */
            '<div class="df-krsys-hit" id="dfKrsysHit" hidden></div>' +
            '<div class="df-filterrow">' +
            '<details class="df-situ-wrap">' +
              '<summary><span class="df-situ-k">' + L5('누구랑, 어떤 분위기?', 'Who with, what mood?', 'Đi cùng ai, không khí nào?', '誰と、どんな雰囲気？', '和誰、什麼氣氛？') + '</span><span class="df-situ-c">' + L5('조건 더 넣기', 'Add a condition', 'Thêm điều kiện', '条件を追加', '增加條件') + '</span></summary>' +
              '<div class="df-situ ik-situ-above-map" role="group" aria-label="' + L5('누구랑, 어떤 분위기?', 'Who with, what mood?', 'Đi cùng ai, không khí nào?', '誰と、どんな雰囲気？', '和誰、什麼氣氛？') + '">' +
                [['solo', L5('혼자', 'solo', 'một mình', 'ひとり', '一個人')],
                 ['couple', L5('둘이·데이트', 'two / date', 'hai người / hẹn hò', 'ふたり・デート', '兩人·約會')],
                 ['friends', L5('친구·모임', 'friends', 'bạn bè', '友人・集まり', '朋友·聚會')],
                 ['family', L5('가족·아이', 'family / kids', 'gia đình / trẻ em', '家族・子ども', '家庭·小孩')],
                 ['group', L5('단체·회식', 'group dinner', 'nhóm đông', '団体・宴会', '團體·聚餐')],
                 ['foreign', L5('외국인', 'foreign guests', 'khách nước ngoài', '外国人', '外國人')],
                 ['pet', L5('반려동물', 'with pets', 'thú cưng', 'ペット', '寵物')],
                 ['custom', L5('직접 입력 ✎', 'type your own ✎', 'tự nhập ✎', '自分で入力 ✎', '自行輸入 ✎')]].map(function (x) {
                  return '<button type="button" class="df-chip df-chip-sit' + (x[0] === 'custom' ? ' df-chip-own' : '') + '" data-dsit="' + x[0] + '" aria-pressed="false">' + x[1] + '</button>';
                }).join('') +
              '</div>' +
            '</details>' +
            /* 지역·업종 선택기는 첫 화면에서 접어 둔다 — 필요할 때 「지역·업종 직접 고르기」로 펼친다. */
            '<details class="df-regionfold" id="dfRegionFold">' +
              '<summary><span class="df-situ-k">' + L5('지역·업종 직접 고르기', 'Choose area · category', 'Chọn khu vực · ngành', '地域・業種を選ぶ', '選擇地區 · 業別') + '</span><span class="df-situ-c">' + L5('전국 · 해외', 'Korea & abroad', 'Hàn Quốc & nước ngoài', '全国・海外', '全國 · 海外') + '</span></summary>' +
              '<div class="df-region-bar" id="dfRegionBar"><div class="ik-tools" id="ikTools"></div></div>' +
            '</details>' +
            '</div>' +
            '<div class="df-sec-h" id="dirPilotHead" hidden><h2>' + L5('검색 일치 실증 매장', 'Pilot store match', 'Quán thí điểm phù hợp', '検索一致の実証店', '符合的實證店家') + '</h2><p id="dirCount">' + dirCountText(total, total) + '</p></div>' +
            '<div class="df-grid" id="dirGrid">' + DIR_ORDER.map(function (k) { return dirCard(k, ''); }).join('') + '</div>' +
            '<div class="ik-results-head"><h2 id="ikResultsTitle">' + L5('매장', 'Stores', 'Quán', '店舗', '店家') + '</h2><p id="ikCount"></p></div>' +
            '<p class="ik-note" id="ikNote" hidden></p>' +
            '<div class="ik-feed" id="ikGrid"></div>' +
            /* 무한 스크롤 센티널 — 화면 근처에 오면 다음 20곳을 자동으로 이어 붙인다(버튼 없음). 불러오는 동안에만 「불러오는 중…」 */
            '<div class="ik-more-s" id="ikMore" role="status" aria-live="polite" hidden></div>' +
            /* 실시간 통합 검색 합산 — api.aidodo.kr/v1/kamf/places-search (2026-12-16) */
            '<div class="ik-gp" id="ikGp" hidden>' +
              '<div class="ik-gp-h"><h2 id="ikGpH">' + L5('통합 검색 결과', 'Search results', 'Kết quả tìm kiếm', '検索結果', '搜尋結果') + '</h2><p id="ikGpCount"></p></div>' +
              '<p class="ik-gp-note" id="ikGpNote"></p>' +
              '<div class="ik-feed" id="ikGpGrid"></div>' +
              '<div class="ik-more-s" id="ikGpMore" role="status" aria-live="polite" hidden></div>' +
            '</div>' +
            '<p class="df-empty" id="dirEmpty" hidden>' + L5('조건에 맞는 매장이 없습니다. 조건을 줄이거나 지우고 다시 찾아보세요.', 'No store matches. Try removing a condition.', 'Không có quán phù hợp. Hãy bỏ bớt điều kiện.', '条件に合う店舗がありません。条件を減らしてみてください。', '沒有符合的店家。請減少條件後再試。') + '</p>' +
            '<div class="df-scan-note" id="dfScanNote" hidden></div>' +
            '<div class="ik-scan" id="ikScan" hidden></div>' +
          '</aside>' +
        '</div>' +
      '</section>' +

      '</div>';
    /* 다시 그리면 자동완성·상세 1곳 상태는 초기화한다 */
    dfSgItems = []; dfSgOpen = false; dfSgActive = -1; dfSgBusy = false; dfDetail = null;
    dfSheetWireOnce();
    dfSheetReset();
    dfRenderMapFallback();
    dfSyncSearchClear();
    /* 첫 화면 지도 초기화 */
    dfInitMap();
    dfRunSearch(false);
    /* index.html 이 페이지 열림과 동시에 시작한 현위치 조회(GPS+IP) 결과를 이어받는다 — 900ms 기다릴 필요가 없다. */
    setTimeout(dfAutoLocation, 60);
  }


  /* ---------------- 내 위치 → 가장 가까운 지역 자동 선택 (2026-12-21 · 디폴트 현위치) ----------------
     256개 시·군·구 + 해외 95개 도시 중심 좌표 중 현재 좌표에서 가장 가까운 곳을 고른다.
     첫 화면은 index.html 의 KAMF_GEO 가 페이지 열림 즉시 GPS(첫 방문자는 권한 팝업)와 IP 위치를 병렬로 조회하고,
     그 결과(KAMF_GEO_HINT)로 iksan.js 가 첫 지역 JSON 만 받는다. 여기서는 그 약속을 이어받는다 —
     · GPS 가 잡히면 정확한 지점으로 지도 중심을 옮기고 현위치 마커(파란 점)를 찍는다
     · GPS 가 없으면(거부·미지원·타임아웃) IP 도시 위치로 먼저 중심을 잡는다
     · GPS·IP 둘 다 없을 때만 확정 폴백인 서울 중구(11140)·서울시청(37.5665, 126.9780)으로 센터를 옮긴다.
     「내 위치」 버튼(data-dnear)으로 언제든 다시 조회한다. */
  let dfGeoBusy = false;
  let dfGeoDone = false;
  let dfGeoAsked = false;
  let dfMeMarker = null;      /* 현위치 파란 점(GPS 로 잡힌 정확한 위치에만) */
  let dfLastGps = null;       /* 지도가 다시 만들어질 때(화면 재렌더) 마커를 다시 얹기 위해 */
  let dfGeoFocus = null;      /* 방금 현위치로 지도를 옮겼을 때의 목표({lat,lng,z,at}) — 뒤따르는 지역 경계 보기가 덮어쓰지 않게 */

  /* GPS 로 잡힌 현위치 표시 — 파란 점 + 반투명 파동. 지도 조작을 가로채지 않는다(interactive:false). */
  function dfShowMeMarker(lat, lng) {
    if (!dfMap || !isFinite(lat) || !isFinite(lng) || typeof L === 'undefined') return;
    try {
      if (dfMeMarker) { try { if (dfMap.hasLayer(dfMeMarker)) dfMap.removeLayer(dfMeMarker); } catch (e) {} dfMeMarker = null; }
      const icon = L.divIcon({
        className: 'df-me-icon',
        html: '<span class="df-me-pulse"></span><span class="df-me-dot"></span>',
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      });
      dfMeMarker = L.marker([lat, lng], { icon: icon, interactive: false, keyboard: false, zIndexOffset: 1000 });
      dfMeMarker.addTo(dfMap);
    } catch (e) {}
  }
  /* 위치를 쓸 수 없을 때의 확정 폴백 — 서울시청 */
  const DF_HOME = { lat: 37.5665, lng: 126.9780, zoom: 14 };
  /* 모바일(≤600px)에서는 기본 서울시청 뷰를 한 단계 넓게(zoom 12) — 가장자리 마커 클러스터가 화면 밖으로 잘려 보이지 않게 (2026-12-21) */
  function dfHomeZoom() { try { return (window.innerWidth && window.innerWidth <= 600) ? 12 : DF_HOME.zoom; } catch (e) { return DF_HOME.zoom; } }

  /* 서울시청을 지도 중심으로 — 위치를 쓸 수 없을 때의 기본 화면 */
  function dfHomeCenter(animate) {
    if (!dfMap) return false;
    dfProgramMove = true;
    try { dfMap.setView([DF_HOME.lat, DF_HOME.lng], dfHomeZoom(), { animate: !!animate }); } catch (e) {}
    setTimeout(function () { dfProgramMove = false; }, animate ? 900 : 80);
    return true;
  }

  /* 위치를 쓸 수 없을 때(거부·차단·실패·타임아웃):
     · IP 위치가 이미 있으면 그 도시 기준을 그대로 둔다 — 서울 중구로 끌어오지 않는다.
     · IP 위치조차 없을 때만 기본 지역(서울 중구)으로 맞추고 센터를 서울시청으로 확정한다. */
  function dfGeoFallback(manual) {
    const G = window.KAMF_GEO && window.KAMF_GEO.state;
    const ipLoc = (G && G.ip && isFinite(G.ip.lat) && isFinite(G.ip.lng)) ? G.ip : null;
    if (ipLoc) {
      dfWithRegions(function () {
        if (!manual) { dfCenterRegion(); return; }
        const near = dfNearestRegion(ipLoc.lat, ipLoc.lng);
        const label = near ? dfRegionLabel(near) : '';
        dfApplyMyLocation(ipLoc.lat, ipLoc.lng, false, 'ip');
        toast(L5('위치 권한을 쓸 수 없어 접속 IP 기준 위치로 옮겼습니다 — ' + label + '. 정확한 위치는 브라우저 위치 권한을 허용하면 잡힙니다.',
          'Location permission is off, so the map moved to your approximate network location — ' + label + '. Allow location in the browser for an exact position.',
          'Không có quyền vị trí nên bản đồ đã chuyển tới khu vực theo IP — ' + label + '. Hãy cho phép vị trí trên trình duyệt để biết vị trí chính xác.',
          '位置情報の権限がないため、接続 IP の位置へ地図を移しました — ' + label + '。正確な位置はブラウザの位置情報を許可すると取得できます。',
          '未取得位置權限，已將地圖移到依 IP 判斷的區域 — ' + label + '。允許瀏覽器定位即可取得精確位置。'));
      });
      return;
    }
    const code = (window.KAMF_IKSAN && window.KAMF_IKSAN.defaultCode) ? window.KAMF_IKSAN.defaultCode : '';
    const run = function () {
      const cur = dfCurRegion();
      if (code && cur !== code && window.KAMF_IKSAN && window.KAMF_IKSAN.setRegion) {
        try {
          const p = window.KAMF_IKSAN.setRegion(code);
          if (p && p.then) p.then(function () { dfHomeCenter(!!manual); }, function () { dfHomeCenter(!!manual); });
          else dfHomeCenter(!!manual);
        } catch (e) { dfHomeCenter(!!manual); }
      } else {
        dfHomeCenter(!!manual);
      }
      if (manual) toast(L5('위치를 확인할 수 없어 지도를 서울시청(37.5665, 126.9780) 중심으로 옮겼습니다. 위 시·도 → 시·군·구에서 지역을 바꿀 수 있습니다.', 'Location could not be read, so the map moved to the centre of Seoul City Hall (37.5665, 126.9780). Change the area above with Province → District.', 'Không đọc được vị trí nên bản đồ đã chuyển về trung tâm Toà thị chính Seoul (37.5665, 126.9780). Đổi khu vực ở Tỉnh → Quận/huyện phía trên.', '位置を確認できないため、地図をソウル市庁（37.5665, 126.9780）中心へ移しました。上の市・道→市区郡で変えられます。', '無法確認位置，已將地圖移到首爾市廳（37.5665, 126.9780）中心。可在上方市·道 → 市郡區更改。'));
    };
    dfWithRegions(run);
  }

  function dfKm(aLat, aLng, bLat, bLng) {
    const rad = Math.PI / 180;
    const dLat = (bLat - aLat) * rad;
    const dLng = (bLng - aLng) * rad;
    const s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  }

  /* 시·군·구 위치 색인 — 행정동별 매장 중심(96KB)을 먼저 쓰고, 없으면 경계 상자→대표점 순.
     대표점 하나로 고르면 경계 근처에서 옆 지역이 잡혔다(역삼동인데 서초구). */
  let dfCenters = null, dfCentersTried = false;
  let dfBounds = null, dfBoundsTried = false;
  let dfMeta = null;

  function dfRegionMeta() {
    if (dfMeta) return dfMeta;
    const man = (window.KAMF_IKSAN && window.KAMF_IKSAN.nation) ? window.KAMF_IKSAN.nation() : null;
    const m = {};
    if (man && man.sido) {
      man.sido.forEach(function (s) {
        (s.sigungu || []).forEach(function (g) {
          if (g && g.code) m[g.code] = { sido: s.name, name: g.name, center: g.center || null };
        });
      });
    }
    dfMeta = m;
    return m;
  }

  function dfLoadIndex(cb) {
    const pending = [];
    if (!dfCenters && !dfCentersTried) {
      dfCentersTried = true;
      pending.push(fetch('data/region-centers.json', { cache: 'force-cache' })
        .then(function (r) { if (!r.ok) throw new Error('centers ' + r.status); return r.json(); })
        .then(function (j) { dfCenters = (j && j.c) || null; })
        .catch(function () { dfCenters = null; }));
    }
    if (!dfBounds && !dfBoundsTried) {
      dfBoundsTried = true;
      pending.push(fetch('data/region-bounds.json', { cache: 'force-cache' })
        .then(function (r) { if (!r.ok) throw new Error('bounds ' + r.status); return r.json(); })
        .then(function (j) { dfBounds = (j && j.b) || null; })
        .catch(function () { dfBounds = null; }));
    }
    if (!pending.length) { cb(); return; }
    Promise.all(pending).then(function () { cb(); }, function () { cb(); });
  }

  function dfNearestRegion(lat, lng) {
    const meta = dfRegionMeta();
    let best = null;
    const consider = function (code, km) {
      const m = meta[code];
      if (!m) return;
      if (!best || km < best.km) best = { km: km, code: code, ext: false, sido: m.sido, name: m.name };
    };
    /* ① 행정동 매장 중심 — 가장 촘촘한 색인 */
    if (dfCenters) {
      Object.keys(dfCenters).forEach(function (code) {
        const pts = dfCenters[code] || [];
        for (let i = 0; i < pts.length; i += 1) consider(code, dfKm(lat, lng, pts[i][0], pts[i][1]));
      });
    }
    /* ② 색인이 없을 때 — 경계 상자 안이면 대표점 거리로, 아니면 가장 가까운 대표점 */
    if (!best) {
      let inside = null;
      Object.keys(meta).forEach(function (code) {
        const m = meta[code];
        if (!m.center) return;
        const km = dfKm(lat, lng, m.center[0], m.center[1]);
        consider(code, km);
        const b = dfBounds && dfBounds[code];
        if (b && lat >= b[0] - 0.002 && lat <= b[2] + 0.002 && lng >= b[1] - 0.002 && lng <= b[3] + 0.002) {
          if (!inside || km < inside.km) inside = { km: km, code: code, ext: false, sido: m.sido, name: m.name };
        }
      });
      if (inside) best = inside;
    }
    /* ③ 해외 95개 도시와 비교 — 더 가까우면 그 도시 */
    const cities = (window.KAMF_INTL && window.KAMF_INTL.cities) ? window.KAMF_INTL.cities : null;
    if (cities) {
      let ext = null;
      Object.keys(cities).forEach(function (k) {
        const c = cities[k];
        if (!c || !c.center) return;
        const km = dfKm(lat, lng, c.center[0], c.center[1]);
        if (!ext || km < ext.km) {
          ext = { km: km, code: c.code || k, ext: true, sido: (c.sido && c.sido[0]) || '', name: (c.name && c.name[0]) || (c.short && c.short[0]) || k };
        }
      });
      if (ext && (!best || ext.km < best.km)) best = ext;
    }
    return best;
  }

  function dfRegionLabel(near) {
    if (!near) return '';
    if (near.ext) return near.name + (near.sido ? ' · ' + near.sido : '');
    return (near.sido ? near.sido + ' ' : '') + near.name;
  }

  function dfFlyTo(lat, lng, z) {
    if (!dfMap) return;
    dfProgramMove = true;
    try { dfMap.flyTo([lat, lng], z || 15, { duration: 0.8 }); } catch (e) {}
    setTimeout(function () { dfProgramMove = false; }, 900);
  }

  /* 위치를 쓸 수 없을 때의 대체 동작 — 지금 고른 지역의 경계(없으면 중심)로 지도를 옮긴다. */
  function dfCenterRegion() {
    if (!dfMap) return false;
    const b = (window.KAMF_IKSAN && window.KAMF_IKSAN.regionBounds) ? window.KAMF_IKSAN.regionBounds() : null;
    dfProgramMove = true;
    try {
      if (b && b.length === 2) dfMap.flyToBounds(L.latLngBounds(b).pad(0.10), { maxZoom: 12, duration: 0.7 });
      else return false;
    } catch (e) { return false; }
    setTimeout(function () { dfProgramMove = false; }, 800);
    return true;
  }

  /* src: 'gps'(기본) | 'ip' — IP 좌표는 도시 수준이라 현위치 마커·GPS 완료 표시·확대(15)는 GPS 일 때만 한다. */
  function dfApplyMyLocation(lat, lng, manual, src) {
    const isIp = src === 'ip';
    const near = dfNearestRegion(lat, lng);
    if (!near) {
      if (manual) toast(L5('지역 목록을 아직 넣지 못했습니다. 잠시 뒤 다시 눌러 주세요.', 'The region list is not loaded yet. Please try again in a moment.', 'Danh sách khu vực chưa tải xong. Vui lòng thử lại sau giây lát.', '地域リストをまだ読み込めていません。少し後でもう一度お試しください。', '地區清單尚未載入，請稍後再試。'));
      return;
    }
    if (!isIp) {
      dfGeoDone = true;
      dfLastGps = { lat: lat, lng: lng };
      dfShowMeMarker(lat, lng);
      document.querySelectorAll('[data-dnear]').forEach(function (b) { b.classList.add('is-on'); });
    }
    const zoom = isIp ? 13 : 15;
    dfGeoFocus = { lat: lat, lng: lng, z: zoom, at: Date.now() };
    /* 첫 화면 기본 목록의 거리·랜드마크 가중 정렬(iksan.js)이 이 좌표를 읽는다 — GPS 가 늦게 잡혀도 다시 계산한다. */
    try { window.KAMF_USER_COORD = { lat: lat, lng: lng }; } catch (e) {}
    try { if (window.KAMF_IKSAN && window.KAMF_IKSAN.reorder) window.KAMF_IKSAN.reorder(); } catch (e) {}
    try { dfRenderLandmarks(); } catch (e) {}
    setTimeout(function () { try { if (!dfDetail && !dirQuery && !dirChip && !dirSit && window.KAMF_IKSAN && window.KAMF_IKSAN.reorder) window.KAMF_IKSAN.reorder(); } catch (e) {} }, 500);
    const cur = (window.KAMF_IKSAN && window.KAMF_IKSAN.region) ? window.KAMF_IKSAN.region() : '';
    const label = dfRegionLabel(near);
    const nearTxt = near.km < 1
      ? L5('내 위치에서 ' + Math.round(near.km * 1000) + 'm', Math.round(near.km * 1000) + ' m from you', 'cách bạn ' + Math.round(near.km * 1000) + ' m', '現在地から' + Math.round(near.km * 1000) + 'm', '距您 ' + Math.round(near.km * 1000) + ' 公尺')
      : L5('내 위치에서 약 ' + Math.round(near.km) + 'km', 'about ' + Math.round(near.km) + ' km from you', 'cách bạn khoảng ' + Math.round(near.km) + ' km', '現在地から約' + Math.round(near.km) + 'km', '距您約 ' + Math.round(near.km) + ' 公里');
    if (cur === near.code) {
      dfFlyTo(lat, lng, zoom);
      if (manual) toast(L5('지금 계신 곳입니다 — ' + label + ' (' + nearTxt + '). 지도를 내 위치로 옮겼습니다.', 'You are here — ' + label + ' (' + nearTxt + '). The map moved to your position.', 'Bạn đang ở đây — ' + label + ' (' + nearTxt + '). Bản đồ đã chuyển tới vị trí của bạn.', '現在地です — ' + label + '（' + nearTxt + '）。地図を現在地へ移しました。', '這是你所在的位置 — ' + label + '（' + nearTxt + '）。地圖已移到您的位置。'));
      return;
    }
    let moved = null;
    try {
      if (window.KAMF_IKSAN && window.KAMF_IKSAN.setRegion) moved = window.KAMF_IKSAN.setRegion(near.code);
    } catch (e) { moved = null; }
    if (moved && moved.then) moved.then(function () { dfFlyTo(lat, lng, zoom); }, function () { dfFlyTo(lat, lng, zoom); });
    else dfFlyTo(lat, lng, zoom);
    if (manual) {
      toast(L5('내 위치 기준 가장 가까운 지역으로 옮겼습니다 — ' + label + ' (' + nearTxt + '). 다른 지역은 시·도 → 시·군·구에서 바꿀 수 있습니다.', 'Moved to the nearest area — ' + label + ' (' + nearTxt + '). Change it above with Province → District.', 'Đã chuyển tới khu vực gần nhất — ' + label + ' (' + nearTxt + '). Đổi khu vực ở Tỉnh → Quận/huyện phía trên.', '現在地に一番近い地域へ移しました — ' + label + '（' + nearTxt + '）。他の地域は上の市・道→市区郡で変えられます。', '已移到最近的地區 — ' + label + '（' + nearTxt + '）。其他地區可在上方市·道 → 市郡區更改。'));
    }
  }

  function dfWithRegions(cb) {
    const ready = function () { dfLoadIndex(function () { cb(); }); };
    const man = (window.KAMF_IKSAN && window.KAMF_IKSAN.nation) ? window.KAMF_IKSAN.nation() : null;
    if (man) { ready(); return; }
    if (window.KAMF_IKSAN && window.KAMF_IKSAN.ensureNation) {
      let done = false;
      const once = function () { if (done) return; done = true; ready(); };
      try { window.KAMF_IKSAN.ensureNation().then(once, once); } catch (e) { once(); }
      setTimeout(once, 6000);
      return;
    }
    ready();
  }

  function dfMyLocation(manual) {
    if (!navigator.geolocation) {
      dfGeoFallback(manual);
      return;
    }
    if (dfGeoBusy) return;
    dfGeoBusy = true;
    const on = function () { document.querySelectorAll('[data-dnear]').forEach(function (b) { b.classList.remove('is-busy'); }); };
    document.querySelectorAll('[data-dnear]').forEach(function (b) { b.classList.add('is-busy'); b.setAttribute('aria-busy', 'true'); });
    /* 거부·차단·실패·타임아웃 — 화면을 비우지 않고 서울시청 중심으로 확정한다(dfGeoFallback). */
    const fail = function () {
      dfGeoBusy = false;
      on();
      dfGeoFallback(manual);
    };
    try {
      navigator.geolocation.getCurrentPosition(function (pos) {
        dfGeoBusy = false;
        on();
        dfWithRegions(function () { dfApplyMyLocation(pos.coords.latitude, pos.coords.longitude, manual, 'gps'); });
      }, fail, { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 });
    } catch (e) { fail(); }
  }

  /* 첫 화면 — 페이지 열림과 함께 index.html 이 시작한 '디폴트 현위치' 조회(KAMF_GEO)를 이어받는다.
     ① GPS 가 잡히면 정확한 지점으로(현위치 마커·센터·가까운 지역)
     ② GPS 가 없으면 IP 도시 위치로 먼저 센터를 잡는다
     ③ 둘 다 없을 때만 기본 지역(서울 중구·서울시청) — 그 경우 iksan.js 가 기본 지역을 올려 둔다.
     여기서 getCurrentPosition 을 다시 부르지 않는다 — 첫 방문자 권한 팝업이 두 번 뜨지 않게.
     주소에 지역(?region=)이나 검색어가 있으면 그 선택을 덮지 않는다. */
  function dfAutoLocation() {
    if (dfGeoDone || dfGeoAsked) return;
    if (dirQuery) return;
    /* 첫 진입 주소에 ?region=\?q= 가 있었다면(사용자가 직접 고른 지역·검색) 덮지 않는다.
       iksan.js 의 syncUrl 이 자동 선택 지역을 주소에 되쓴 뒤일 수 있어 '첫 진입 주소'로 판단한다. */
    try {
      const initSearch = (typeof window.KAMF_GEO_INIT_SEARCH === 'string') ? window.KAMF_GEO_INIT_SEARCH : location.search;
      if (/[?&](region|q)=/.test(initSearch)) return;
    } catch (e) {}
    dfGeoAsked = true;
    const G = window.KAMF_GEO || {};
    const gps = (G.gps && typeof G.gps.then === 'function') ? G.gps : (window.KAMF_GEO_GPS && typeof window.KAMF_GEO_GPS.then === 'function' ? window.KAMF_GEO_GPS : null);
    const hint = (G.hint && typeof G.hint.then === 'function') ? G.hint : (window.KAMF_GEO_HINT && typeof window.KAMF_GEO_HINT.then === 'function' ? window.KAMF_GEO_HINT : null);
    if (!gps) { dfMyLocation(false); return; }  /* 구형 브라우저 폴백 — 인라인 스크립트가 없을 때 */
    /* ② IP 결과로 먼저 센터(지역은 iksan.js 가 이미 그 좌표로 올렸다) */
    if (hint) hint.then(function (h) {
      if (h && h.src !== 'gps' && !dfGeoDone) dfWithRegions(function () { if (!dfGeoDone) dfApplyMyLocation(h.lat, h.lng, false, 'ip'); });
    });
    /* ① GPS 좌표 — 잡히는 즉시 정확한 지점으로 */
    gps.then(function (g) {
      if (g) { dfWithRegions(function () { dfApplyMyLocation(g.lat, g.lng, false, 'gps'); }); return; }
      /* 거부·타임아웃 — IP 결과가 있으면 그 도시 기준 유지, 없으면 기본 지역(서울 중구) 그대로. */
    });
  }

  function plStateFor(key) {
    const prev = plStore;
    plStore = key;
    try { return plState(); } finally { plStore = prev; }
  }

  function dfStoreText(key) {
    const b = plDataFor(key);
    const parts = [T(b.name), T(b.kind), T(b.area), T(b.tag), T(b.addr), T(b.market), T(b.name).toLowerCase(), key];
    (b.menu || []).forEach(function (m) { parts.push(T(m.n), T(m.d)); if (m.g) parts.push(T(m.g)); });
    if (b.group) parts.push(T(b.group));
    if (b.process) parts.push(T(b.process));
    if (b.booking) parts.push(T(b.booking));
    if (b.langs) parts.push(T(b.langs));
    return parts.join(' ').toLowerCase();
  }

  /* 상호·업종과 무관한 일상 수식어 — iksan.js 의 QUAL 과 같은 목록을 유지한다. */
  const DF_QUAL = ['잘하는', '잘하는곳', '잘하는데', '잘하고', '잘한', '좋은', '좋은곳', '괜찮은', '괜찮은곳', '유명한', '유명', '인기', '인기있는', '핫플', '깨끗한', '청결한', '위생적인', '저렴한', '싼', '비싼', '최고', '최고의', '맛있는', '추천하는', '가까운', '가까운곳', '제일', '가장', '진짜', '정말', '너무', '아주', '매우', '그냥', '어디', '어딘가', '어떤', '꼭', '한번', '한군데', '아무', '조용히', '깔끔한', '가성비', '친절한',
    'nice', 'great', 'cheap', 'clean', 'quiet', 'comfortable', 'popular', 'famous', 'friendly', 'recommended', 'nearby',
    'おすすめ', '人気', '有名', '静か', '清潔', '安い', '推荐', '推薦', '便宜', '乾淨', '安靜'];
  const DF_STOP = ['지금', '영업', '영업중', '중인', '하는', '있는', '되는', '매장', '가게', '곳', '좀', '찾아', '줘', '해줘', '알려', '추천', '지금은', '오늘', '현재', '근처', '주변', '동네', 'the', 'a', 'an', 'in', 'near', 'around', 'for', 'with', 'and', 'of', 'to', 'any', 'some', 'that', 'where', 'can', 'i', 'my', 'we', 'you', 'is', 'are', 'store', 'stores', 'shop', 'shops', 'place', 'places', 'restaurant', 'restaurants', 'food', 'eat', 'eating', 'meal', 'good', 'best', 'now', 'today', 'tonight', 'currently'].concat(DF_QUAL);

  function dfTermCoveredByFilter(t, intent, b) {
    const catWords = ['한식', '고기', '삼겹살', '제육', '김치찌개', '스파', '마사지', '아로마', '핫스톤', 'bbq', 'korean', 'grill', 'pork', 'spa', 'massage', 'aroma', '烤肉', '韓国', '韩式', '香氛',
      '카페', '커피', '디저트', 'cafe', 'coffee', 'dessert', 'カフェ', '咖啡',
      '맛집', '밥집', '식당', '음식', '먹거리', '한끼', '식사', '점심', '저녁', '맛있는', 'restaurant', 'food', 'eat', 'meal', 'レストラン', '料理', '餐廳', '美食'];
    if (intent.cats.length && catWords.some(function (w) { return t.indexOf(w) >= 0 || w.indexOf(t) >= 0; })) return true;
    if (intent.cats.indexOf('food') >= 0 && b.type === 'restaurant') return true;
    if (intent.group && ['단체', '단체석', 'group', '모임', '회식'].some(function (w) { return t.indexOf(w) >= 0; })) return !!b.groupNum;
    if (intent.open && ['영업', 'open', 'opening'].some(function (w) { return t.indexOf(w) >= 0; })) return true;
    if (intent.regions.length && ['지역', 'area', '근처'].some(function (w) { return t.indexOf(w) >= 0; })) return true;
    return false;
  }

  function dfIntent(q) {
    const text = String(q || '').trim();
    const low = text.toLowerCase();
    const has = function (arr) { return arr.some(function (w) { return low.indexOf(w) >= 0; }); };
    const numM = low.match(/(\d{1,3})\s*(명|사람|분|people|persons|guests|人|名|位|người)/);
    const intent = {
      text: text,
      open: has(['지금 영업', '영업 중', '영업중', '문 열', '열었', '오픈했', 'open now', 'is open', 'open', 'đang mở', 'mở cửa', '営業中', '営業しています', '現在有營業', '營業中']),
      group: has(['단체', '모임', 'group', 'nhóm', '団体', '團體']) || !!numM,
      people: numM ? parseInt(numM[1], 10) : 0,
      regions: [],
      cats: [],
      terms: []
    };
    if (has(['익산', 'iksan', '益山'])) intent.regions.push('iksan');
    if (has(['나트랑', 'nha trang', 'ニャチャン', '芽莊'])) intent.regions.push('nhatrang');
    if (has(['한식', '고기', '삼겹살', '제육', '김치찌개', 'bbq', 'korean', 'grill', 'pork', '韓国', '韩式', '烤肉', '한식당'])) intent.cats.push('korean');
    if (has(['맛집', '밥집', '식당', '음식', '먹거리', '한끼', '식사', '점심', '저녁', '맛있는', 'restaurant', 'food', 'eat', 'meal', 'quán ăn', 'ăn', 'レストラン', '料理', '食事', '餐廳', '美食'])) intent.cats.push('food');
    if (has(['스파', '마사지', '마시지', '마시사지', '맛사지', '마싸지', '마사쥐', '스빠', '아로마', '아로마테라피', '핫스톤', '타이마사지', '오일마사지', 'spa', 'massage', 'masage', 'aroma', 'hot stone', 'массаж', 'マッサージ', 'スパ', '按摩', 'đá nóng', '香氛', '熱石'])) intent.cats.push('spa');
    if (has(['카페', '커피', '디저트', '베이커리', 'cafe', 'coffee', 'dessert', 'bakery', 'cà phê', 'カフェ', '喫茶', '咖啡', '甜點'])) intent.cats.push('cafe');
    const raw = low.replace(/[,.!?~·"'“”‘’()\[\]{}]/g, ' ').split(/\s+/);
    raw.forEach(function (w) {
      if (w.length < 2) return;
      if (DF_STOP.indexOf(w) >= 0) return;
      if (['iksan', '익산', '나트랑', 'nha trang', '스파', '마사지', '마시지', '마시사지', '맛사지', '마싸지', '마사쥐', '스빠', 'spa', 'massage', 'masage', '한식', '고기', '삼겹살', '제육', '김치찌개', '아로마', '아로마테라피', '핫스톤', 'aroma'].indexOf(w) >= 0) return;
      if (intent.terms.indexOf(w) < 0) intent.terms.push(w);
    });
    return intent;
  }

  function dfRegionMatch(key, r) {
    const b = plDataFor(key);
    const area = (T(b.area) + ' ' + T(b.addr) + ' ' + T(b.market)).toLowerCase();
    if (r === 'iksan') return area.indexOf('익산') >= 0 || area.indexOf('iksan') >= 0;
    if (r === 'nhatrang') return area.indexOf('나트랑') >= 0 || area.indexOf('nha trang') >= 0;
    return false;
  }

  function dfMatch(key, intent) {
    /* 다른 지역 매장은 그 지역에 있을 때만 검색·목록·핀에 올린다. */
    if (!dfPilotKeyHere(key)) return { ok: false, score: 0, reasons: [] };
    const b = plDataFor(key);
    const st = plStateFor(key);
    const reasons = [];
    let ok = true, score = 0;
    if (intent.open) {
      if (st.kind === 'open') { score += 3; reasons.push(L5('지금 영업 중 · ' + b.hours.close + '까지', 'Open now · until ' + b.hours.close, 'Đang mở · đến ' + b.hours.close, '営業中 · ' + b.hours.close + ' まで', '營業中 · 至 ' + b.hours.close)); }
      else { ok = false; reasons.push(st.label); }
    }
    if (intent.group) {
      const max = b.groupNum || 0;
      if (!max) { ok = false; reasons.push(L5('단체 정보 없음', 'no group info', 'không có thông tin nhóm', '団体情報なし', '無團體資訊')); }
      else if (intent.people && intent.people > max) { ok = false; reasons.push(L5('단체 ' + max + '명까지', 'groups up to ' + max, 'nhóm tới ' + max + ' người', '団体' + max + '名まで', '團體 ' + max + ' 位以內')); }
      else { score += 2; reasons.push(L5('단체 ' + max + '명까지', 'groups up to ' + max, 'nhóm tới ' + max + ' người', '団体' + max + '名まで', '團體 ' + max + ' 位以內')); }
    }
    if (intent.regions.length) {
      const hit = intent.regions.some(function (r) { return dfRegionMatch(key, r); });
      if (hit) { score += 2; reasons.push(T(b.area)); } else { ok = false; }
    }
    if (intent.cats.length) {
      const hit = intent.cats.some(function (c) {
        if (c === 'cafe') return b.tags.indexOf('cafe') >= 0 || /카페|커피|베이커리|디저트/.test(String(T(b.kind)));
        return b.tags.indexOf(c) >= 0 || (c === 'food' && b.type === 'restaurant') || (c === 'food' && b.tags.indexOf('korean') >= 0);
      });
      if (hit) { score += 2; reasons.push(T(b.kind)); } else { ok = false; }
    }
    const text = dfStoreText(key);
    /* 띄어쓰기·구두점을 무시한 비교 — 붙여 써도 같은 매장명이 걸린다. */
    const textC = text.replace(/[\s'’"“”`&.,·\-_/\\]+/g, '');
    let termHits = 0;
    intent.terms.forEach(function (t) {
      const tc = t.replace(/[\s'’"“”`&.,·\-_/\\]+/g, '');
      if (text.indexOf(t) >= 0 || (tc && textC.indexOf(tc) >= 0) || dfTermCoveredByFilter(t, intent, b)) { termHits += 1; score += 1; if (reasons.length < 3) reasons.push('“' + t + '”'); }
    });
    const hasStructural = intent.open || intent.group || intent.regions.length > 0 || intent.cats.length > 0;
    if (intent.terms.length && termHits === 0 && !hasStructural) ok = false;
    return { ok: ok, score: score, reasons: reasons };
  }

  function dfMismatch(key, labelOnly) {
    const b = plDataFor(key);
    const st = plStateFor(key);
    return st.kind === 'open'
      ? L5('지금 영업 중', 'open now', 'đang mở', '営業中', '營業中') + ' · ' + T(b.area)
      : st.label + ' · ' + T(b.area);
  }

  /* ---------- 검색어 안의 지역명 자동 인식 ----------
     "강남구 맛집", "부산 해운대구 카페", "제주시 약국" 처럼 시·도/시·군·구 이름이
     들어오면 전국 manifest 와 대조해 그 지역 JSON 을 먼저 올리고,
     지역명을 뺀 나머지 의도로 그 지역 매장만 검색한다. */
  let dfRegionPending = '';
  let dfRegionTried = '';
  let dfNationWaiting = false;
  let dfDongWaiting = false;

  function dfDetect() {
    const I = window.KAMF_IKSAN;
    if (!I || !I.detectRegion) return null;
    try { return I.detectRegion(dirQuery); } catch (e) { return null; }
  }
  function dfEffQuery() {
    const d = dfDetect();
    return (d && d.code) ? (d.rest || '') : dirQuery;
  }
  function dfRegionLoadingNote(d) {
    const box = document.querySelector('#dfAiNote');
    if (!box) return;
    const where = d.sido + ' ' + d.name + (d.dong ? ' ' + d.dong : '');
    const what = d.dong ? L5('동 이름 ' + d.dong + '을(를) 찾았습니다', 'neighbourhood ' + d.dong + ' found', 'đã thấy phường ' + d.dong, '行政洞 ' + d.dong + ' を見つけました', '找到行政區 ' + d.dong) : L5('지역명 ' + d.sido + ' ' + d.name + '을(를) 찾았습니다', 'district ' + d.sido + ' ' + d.name + ' found', 'đã thấy khu vực ' + d.sido + ' ' + d.name, '地域名 ' + d.sido + ' ' + d.name + ' を見つけました', '找到地區 ' + d.sido + ' ' + d.name);
    box.hidden = false;
    box.innerHTML = '<div class="df-ai-head">' + PL_ICON.ai + '<b>' + L5('지역을 바꾸는 중', 'Switching district', 'Đang đổi khu vực', '地域を切り替え中', '切換地區中') + '</b></div>' +
      '<p class="df-ai-body">' + L5('“' + dirQuery + '”에서 ' + what + '. ' + where + ' 매장을 불러오는 중…', 'In “' + dirQuery + '” the ' + what + '. Loading stores in ' + where + '…', 'Trong “' + dirQuery + '”: ' + what + '. Đang tải quán ở ' + where + '…', '「' + dirQuery + '」から' + what + '。' + where + ' の店舗を読み込み中…', '在「' + dirQuery + '」中' + what + '，正在載入 ' + where + ' 的店家…') + '</p>';
  }
  function dfRegionGuard(animate) {
    const I = window.KAMF_IKSAN;
    if (!I || !I.detectRegion) return true;
    /* 해외 거점(나트랑)은 한국 시·군·구 manifest 를 기다리지 않고 바로 전환한다. */
    const pre = I.detectRegion(dirQuery);
    if (!(pre && pre.ext) && (!I.nation || !I.nation())) {
      /* 지역 목록(manifest)을 아직 못 읽었으면 읽고 나서 같은 검색을 한 번 더 돈다. */
      if (!dfNationWaiting && I.ensureNation) {
        dfNationWaiting = true;
        try {
          /* 목록을 실제로 읽었을 때만 같은 검색을 다시 돈다(실패 시 무한 반복 방지). */
          I.ensureNation().then(function (m) { dfNationWaiting = false; if (m) dfRunSearch(animate); },
            function () { dfNationWaiting = false; });
        } catch (e) { dfNationWaiting = false; }
      }
      return true;
    }
    /* 동 색인(dong-index.json)을 아직 안 읽었으면 읽어 두고, 읽히면 같은 검색을 한 번 더 돌린다.
       이번 검색은 시·군·구 인식만으로 먼저 진행한다. */
    if (!I.dongReady || !I.dongReady()) {
      if (!dfDongWaiting && I.ensureDongIndex) {
        dfDongWaiting = true;
        /* 색인을 실제로 읽었을 때만 같은 검색을 한 번 더 돈다(읽지 못했으면 반복하지 않는다). */
        Promise.resolve(I.ensureDongIndex()).then(function (idx) {
          dfDongWaiting = false;
          if (idx && !dfRegionPending) dfRunSearch(animate);
        }, function () { dfDongWaiting = false; });
      }
    }
    const d = dfDetect();
    if (!d || !d.code) return true;
    if (I.region() === d.code) return true;
    if (dfRegionPending === d.code) return false;
    const key = d.code + '|' + dirQuery;
    if (dfRegionTried === key) return true;  /* 이미 시도했으면 같은 자리에서 멈춘다(무한 반복 방지) */
    dfRegionTried = key;
    dfRegionPending = d.code;
    dfRegionLoadingNote(d);
    Promise.resolve(I.setRegion(d.code)).then(function () {
      dfRegionPending = '';
      if (I.region() === d.code) dfRegionTried = '';
      dfRunSearch(animate);
    }, function () {
      dfRegionPending = '';
      dfRunSearch(animate);
    });
    return false;
  }

  /* 매장 이름으로 지역까지 넘어간다 — 사장님이 연동한 매장 이름을 쳐도 그 매장 지역으로 이동. */
  let dfStoreJumpTried = '';
  let dfStoreJumpLock = '';
  function dfStoreNameJump(animate) {
    const q = String(dirQuery || '').toLowerCase().replace(/\s+/g, '');
    if (q.length < 3) return false;
    /* 같은 검색어로는 한 번만 넘어간다 — 지역↔지역을 오가며 멈추지 않게. */
    if (dfStoreJumpLock === dirQuery) return false;
    const I = window.KAMF_IKSAN;
    if (!I || !I.setRegion) return false;
    const cur = dfCurRegion();
    for (let i = 0; i < DIR_ORDER.length; i++) {
      const k = DIR_ORDER[i];
      const b = PLACE_DATA[k];
      /* 손님이 직접 등록한 매장은 지역 이동 기준으로 쓰지 않는다(같은 이름이 다른 도시에 있을 수 있다). */
      if (!b || b.user || !b.region || b.region === cur) continue;
      const forms = [String(b.name[0])].concat(b.aliases || []).map(function (x) {
        return String(x).toLowerCase().replace(/\s+/g, '');
      });
      const hit = forms.some(function (f) { return f && (q.indexOf(f) >= 0 || (f.length >= 4 && f.indexOf(q) >= 0 && q.length >= 4)); });
      if (!hit) continue;
      if (dfStoreJumpTried === k + '|' + dirQuery) return false;
      dfStoreJumpTried = k + '|' + dirQuery;
      dfStoreJumpLock = dirQuery;
      Promise.resolve(I.setRegion(b.region)).then(function () { dfRunSearch(animate); }, function () {});
      return true;
    }
    return false;
  }

  /* ── 검색에서 「케이알시스」·「KRSYS」 — 맨 위 공식 카드 ─────────
     매장 검색 결과·숫자에는 손대지 않고, 이 검색어일 때만 결과 목록 맨 위에
     케이알시스 공식 창구(AI CS · 영업·견적 · 판크 명함)를 함께 보여 준다. */
  function dfKrsysQuery(q) {
    const s = String(q || '').toLowerCase().replace(/\s+/g, '');
    if (!s) return false;
    return /케이알시스|krsys|알시스/.test(s);
  }

  function dfKrsysHitHtml() {
    return '<div class="df-kh">' +
      '<p class="df-kh-k"><span class="df-kh-b">' + L5('1호 실전 모델', 'First live model', 'Mô hình thực tế đầu tiên', '実運用1号モデル', '首個實戰模型') + '</span>' +
        '<span class="df-kh-co">' + L5('주식회사 케이알시스', 'KRSYS Inc.', 'KRSYS Inc.', '株式会社KRSYS', 'KRSYS 股份有限公司') + '</span></p>' +
      '<h3 class="df-kh-t">🏢 ' + L5('케이알시스 (KRSYS)', 'KRSYS', 'KRSYS', 'KRSYS', 'KRSYS') + '</h3>' +
      '<p class="df-kh-d">' + L5('AI 고객센터 · 영업·자동견적 · AI 비서 명함 — 실제로 돌아가는 화면으로 바로 갑니다.', 'AI help desk, sales and auto-quote, AI assistant cards — straight to the screens that actually run.', 'Tổng đài AI, bán hàng · báo giá tự động, danh thiếp PANC — đi thẳng tới màn hình đang chạy thật.', 'AI窓口・営業・自動見積・PANC名刺 — 実際に動いている画面へ直接。', 'AI 客服、業務 · 自動報價、PANC 名片 — 直接前往實際運作的畫面。') + '</p>' +
      '<div class="df-kh-a">' +
        '<a class="df-kh-link p" href="' + KRSYS_CS_URL + '" target="_blank" rel="noopener">' + L5('💬 AI CS 바로 열기', '💬 Open the AI help desk', '💬 Mở tổng đài AI', '💬 AI窓口を開く', '💬 開啟 AI 客服') + ' ↗</a>' +
        '<a class="df-kh-link" href="' + KRSYS_BPO_URL + '" target="_blank" rel="noopener">' + L5('⚡ 영업·견적', '⚡ Sales · quote', '⚡ Bán hàng · báo giá', '⚡ 営業・見積', '⚡ 業務 · 報價') + ' ↗</a>' +
        '<a class="df-kh-link" href="' + KRSYS_PANC_CHAIR + '" target="_blank" rel="noopener">' + L5('🪪 의장 AI 비서 명함', '🪪 Chairman’s AI assistant card', '🪪 Danh thiếp trợ lý AI Chủ tịch', '🪪 会長のAI秘書名刺', '🪪 董事長 AI 助理名片') + ' ↗</a>' +
        '<a class="df-kh-link" href="' + KRSYS_PANC_LS + '" target="_blank" rel="noopener">' + L5('🪪 이동수 이사 명함', '🪪 Director Lee Dongsu’s AI assistant card', '🪪 Danh thiếp PANC GĐ Lee Dongsu', '🪪 李東洙取締役のAI秘書名刺', '🪪 李東洙理事 AI 助理名片') + ' ↗</a>' +
      '</div>' +
    '</div>';
  }

  /* ── 구글 Places 실시간 합산 — api.aidodo.kr/v1/kamf/places-search (2026-12-16) ──
     검색할 때만 부른다(타이핑마다 치지 않음): 520ms 디바운스 + 5분 캐시 + 이전 요청 취소.
     공공데이터 목록·숫자는 그대로 두고, 아래에 구글 결과를 따로 모아 보여 준다. */
  const GP_API = 'https://api.aidodo.kr/v1/kamf/places-search';
  const GP_CONSENT_API = String(window.AIDODO_API_BASE || 'https://api.aidodo.kr').replace(/\/+$/, '') + '/v1/kamf/consents';
  const GP_CACHE_MS = 5 * 60 * 1000;
  const GP_PAGE = 20;
  /* 현위치 좌표 — GPS·IP 위치가 있으면 검색 API 에 lat·lng 를 보낸다.
     서버는 이 좌표로 ① area 없이도 주변 도시를 찾고 ② 가까운 매장을 점수로 위로 올린다(2026-12-22). */
  function gpUserCoord() {
    try {
      const st = window.KAMF_GEO_STATE || {};
      if (st.lat != null && st.lng != null && isFinite(Number(st.lat)) && isFinite(Number(st.lng))) {
        return { lat: Number(st.lat), lng: Number(st.lng) };
      }
      if (dfLastGps && isFinite(Number(dfLastGps.lat)) && isFinite(Number(dfLastGps.lng))) {
        return { lat: Number(dfLastGps.lat), lng: Number(dfLastGps.lng) };
      }
      if (dfGeoFocus && isFinite(Number(dfGeoFocus.lat)) && isFinite(Number(dfGeoFocus.lng))) {
        return { lat: Number(dfGeoFocus.lat), lng: Number(dfGeoFocus.lng) };
      }
    } catch (e) {}
    return null;
  }
  function gpGeoQs() {
    const c = gpUserCoord();
    return c ? '&lat=' + c.lat.toFixed(5) + '&lng=' + c.lng.toFixed(5) : '';
  }
  function gpGeoKey() {
    const c = gpUserCoord();
    return c ? (c.lat.toFixed(2) + ',' + c.lng.toFixed(2)) : '';
  }
  function gpAreaParam(area) { return area ? '&area=' + encodeURIComponent(area) : ''; }
  let gpTimer = null, gpAbort = null, gpTick = 0;
  const gpCache = {};
  let gpLast = [];
  let gpLastData = null;
  let gpLastQ = '';
  /* 검색 결과 통합 상태 — 지역 목록 0건일 때 실시간 통합 검색 결과를 맨 위 결과로 올리고,
     AI 한 줄 요약·헤더·빈 안내가 서로 모순되지 않게 한 곳에서 맞춘다. (2026-12-21) */
  let dfResActive = false;
  let dfResIk = 0;
  let dfResText = '';
  let dfResPilot = false;
  let gpDoneQ = '';
  let gpDoneCount = 0;
  let gpSkelQ = '';
  let dfIkNoteWasHidden = true;
  let dfUserSearchAt = 0;
  let dfUserSearchQ = '';
  let dfScrollTimer = 0;
  let gpLayer = null;
  /* 통합 검색 결과 핀 레이어 — 검색 결과 좌표를 지도에 찍고 상호 라벨을 붙인다 (2026-12-21).
     gpLayer 는 카드의 「캄프 지도에서 보기」 포커스 핀 전용으로 따로 둔다. */
  let gpPinsLayer = null;
  /* 무한 스크롤 — 2026-12-20 단테님 통화 피드백 + 대표 지시(더 보기 버튼 없이).
     검색어는 지역명을 뺀 실제 검색어(eff)를 쓴다 — '나트랑 한식당'처럼 지역을 같이 써도 '나트랑'이
     마사지·네일 이름에 걸려 엉뚱한 결과가 섞이지 않는다. 20곳씩 offset 으로 이어 받는다.
     목록 끝 센티널(#ikGpMore)이 화면 근처(720px)에 오면 IntersectionObserver 가 자동으로
     다음 20곳을 불러오고, 불러오는 동안에만 센티널에 「불러오는 중…」이 보인다. */
  let gpQuery = '';
  let gpPrevQuery = '';
  let gpNextOffset = null;
  let gpTotal = 0;
  let gpMoreBusy = false;
  let gpIO = null, gpIOEl = null, gpScrollBound = false;

  function gpLoadingText() {
    return L5('불러오는 중…', 'Loading…', 'Đang tải…', '読み込み中…', '載入中…');
  }
  /* API 응답을 기다리는 동안 즉시 보여 주는 스켈레톤 카드 — 빈 화면·멈칫거림 없이 결과 자리를 잡아 준다. */
  function gpSkeletonHtml() {
    let out = '';
    for (let i = 0; i < 2; i++) {
      out += '<div class="ik-card ik-gp-card ik-skel" aria-hidden="true">' +
        '<div class="ik-lead"><div class="ik-thumb ik-thumb-sm skel-b"></div><div class="ik-lead-body">' +
          '<p class="skel-l w55"></p><p class="skel-l w30"></p><p class="skel-l w75"></p>' +
        '</div></div>' +
        '<p class="skel-l w95 skel-gap"></p><p class="skel-l w95"></p>' +
      '</div>';
    }
    return out;
  }
  function gpMoreReset() {
    const more = document.getElementById('ikGpMore');
    if (!more) return;
    more.classList.remove('is-load');
    more.removeAttribute('aria-busy');
    more.textContent = '';
    more.hidden = true;
  }
  function gpEnsureObserver(el) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      if (!gpScrollBound) {
        gpScrollBound = true;
        window.addEventListener('scroll', function () { gpMaybeFill(); }, { passive: true });
      }
      return;
    }
    if (!gpIO) {
      gpIO = new IntersectionObserver(function (ents) {
        for (let i = 0; i < ents.length; i++) {
          if (ents[i].isIntersecting) { gpMore(); break; }
        }
      }, { root: null, rootMargin: '0px 0px 720px 0px', threshold: 0 });
    }
    if (gpIOEl !== el) {
      if (gpIOEl) { try { gpIO.unobserve(gpIOEl); } catch (e) {} }
      gpIOEl = el;
      try { gpIO.observe(el); } catch (e) {}
    }
  }
  function gpInRange() {
    const el = document.getElementById('ikGpMore');
    if (!el || el.hidden) return false;
    const r = el.getBoundingClientRect();
    if (!r.height && !r.width) return false;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    return r.bottom > 0 && r.top < vh + 720;
  }
  function gpMaybeFill() {
    if (gpMoreBusy || gpNextOffset == null || !gpInRange()) return;
    gpMore();
  }

  function gpAreaName() {
    try { return (window.KAMF_IKSAN && window.KAMF_IKSAN.regionName) ? (window.KAMF_IKSAN.regionName() || '') : ''; } catch (e) { return ''; }
  }

  function gpClear() {
    if (gpAbort) { try { gpAbort.abort(); } catch (e) {} gpAbort = null; }
    if (gpTimer) { clearTimeout(gpTimer); gpTimer = null; }
    gpLast = []; gpNextOffset = null; gpTotal = 0; gpMoreBusy = false;
    gpDoneQ = ''; gpDoneCount = 0; gpSkelQ = '';
    gpClearPins();
    const box = document.getElementById('ikGp');
    if (box) { box.hidden = true; const g = document.getElementById('ikGpGrid'); if (g) g.innerHTML = ''; }
    gpMoreReset();
    const cnt = document.getElementById('ikGpCount');
    if (cnt) cnt.textContent = '';
    const note = document.getElementById('ikGpNote');
    if (note) note.textContent = '';
  }

  function gpSchedule() {
    if (gpTimer) clearTimeout(gpTimer);
    const q = gpQuery;
    if (q.length < 2) { gpClear(); return; }
    if (q !== gpPrevQuery) { gpPrevQuery = q; gpNextOffset = null; gpTotal = 0; }
    gpTimer = setTimeout(gpRun, 520);
  }

  /* 첫 호출은 구글 응답을 기다리느라 몇 초 걸린다 — 빈 화면 대신 «찾는 중» 한 줄을 보여 준다. */
  function gpLoading(q) {
    const box = document.getElementById('ikGp');
    const grid = document.getElementById('ikGpGrid');
    const cnt = document.getElementById('ikGpCount');
    const note = document.getElementById('ikGpNote');
    if (!box || !grid) return;
    gpLast = []; gpNextOffset = null; gpTotal = 0; gpMoreBusy = false;
    gpDoneQ = ''; gpDoneCount = 0;
    grid.innerHTML = gpSkeletonHtml();
    gpSkelQ = q;
    gpMoreReset();
    if (cnt) cnt.textContent = '';
    if (note) note.textContent = L5('“' + q + '” 관련 매장을 찾고 있습니다…', 'Looking for “' + q + '”…', 'Đang tìm “' + q + '”…', '「' + q + '」に合う店舗を探しています…', '正在尋找「' + q + '」相關店家…');
    box.hidden = false;
    box.setAttribute('aria-busy', 'true');
    dfSyncResultView();
  }

  function gpRun() {
    gpTimer = null;
    const q = gpQuery;
    const area = gpAreaName();
    if (q.length < 2 || (!area && !gpUserCoord())) { gpClear(); return; }
    const key = [lang || 'ko', area, q, gpGeoKey()].join('|');
    const hit = gpCache[key];
    if (hit && (Date.now() - hit.at) < GP_CACHE_MS) { gpRender(hit.data, q, false); return; }
    gpLoading(q);
    const tick = ++gpTick;
    if (gpAbort) { try { gpAbort.abort(); } catch (e) {} }
    const ctrl = ('AbortController' in window) ? new AbortController() : null;
    gpAbort = ctrl;
    let gpTimedOut = false;
    if (ctrl) setTimeout(function () { if (gpAbort === ctrl) { gpTimedOut = true; try { ctrl.abort(); } catch (e) {} } }, 25000);
    const url = GP_API + '?query=' + encodeURIComponent(q) + gpAreaParam(area) +
      '&limit=' + GP_PAGE + '&offset=0&lang=' + encodeURIComponent(lang || 'ko') + gpGeoQs();
    fetch(url, { method: 'GET', credentials: 'omit', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (tick !== gpTick) return;
        gpAbort = null;
        if (!d || !d.ok) { gpHide(); return; }
        gpCache[key] = { at: Date.now(), data: d };
        gpRender(d, q, false);
      }, function (e) {
        if (tick !== gpTick) return;
        gpAbort = null;
        if (e && e.name === 'AbortError' && !gpTimedOut) return;
        gpHide();  /* 실패·시간 초과는 조용히 — 지어낸 값을 보여 주지 않는다 */
      });
  }

  /* 다음 offset(20곳)을 이어 받아 뒤에 붙인다 — 무한 스크롤이 화면 근처에서 부른다. */
  function gpMore() {
    if (gpMoreBusy || gpNextOffset == null) return;
    if (!gpInRange()) return;
    const q = gpLastQ || gpQuery;
    const area = gpAreaName();
    if (q.length < 2 || (!area && !gpUserCoord())) return;
    gpMoreBusy = true;
    const more = document.getElementById('ikGpMore');
    if (more) {
      more.hidden = false;
      more.classList.add('is-load');
      more.textContent = gpLoadingText();
      more.setAttribute('aria-busy', 'true');
    }
    const offset = gpNextOffset;
    const url = GP_API + '?query=' + encodeURIComponent(q) + gpAreaParam(area) +
      '&limit=' + GP_PAGE + '&offset=' + offset + '&lang=' + encodeURIComponent(lang || 'ko') + gpGeoQs();
    fetch(url, { method: 'GET', credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        gpMoreBusy = false;
        if (more) { more.classList.remove('is-load'); more.removeAttribute('aria-busy'); more.textContent = ''; }
        if (!d || !d.ok) { gpMoreRetry(); return; }
        gpRender(d, q, true);
      }, function () {
        gpMoreBusy = false;
        if (more) { more.classList.remove('is-load'); more.removeAttribute('aria-busy'); more.textContent = ''; }
        gpMoreRetry();
      });
  }
  /* 실패하면 조용히 — 하단이 화면 근처에 남아 있을 때만 2.5초 뒤 한 번 더 시도한다 */
  function gpMoreRetry() {
    if (gpNextOffset == null) return;
    setTimeout(function () {
      if (gpMoreBusy || gpNextOffset == null || !gpInRange()) return;
      gpMore();
    }, 2500);
  }

  function gpHide() {
    gpLast = []; gpNextOffset = null;
    gpClearPins();
    const box = document.getElementById('ikGp');
    if (box) { box.hidden = true; box.removeAttribute('aria-busy'); }
    gpMoreReset();
    gpSkelQ = '';
    gpDoneQ = gpQuery || '';
    gpDoneCount = 0;
    dfSyncResultView();
  }

  function gpNote(d) {
    const l = (lang === 'en') ? 'en' : lang;
    return (d && (d['note_' + l] || d.note_ko)) || '';
  }

  /* 3분류 머리 배지 — 소상공인(매장) · 중소기업(기업) · 공공기관 */
  function gpKind(it) {
    const k = (it && (it.badge_key || it.entity_type)) || (it && it.kind === 'company' ? 'sme' : it && it.kind === 'public' ? 'public' : 'smb');
    if (k === 'sme') return { k: 'sme', cls: 'ik-kind-sme', label: L5('중소기업', 'SME', 'Doanh nghiệp nhỏ và vừa', '中小企業', '中小企業') };
    if (k === 'public') return { k: 'public', cls: 'ik-kind-public', label: L5('공공기관', 'Public institution', 'Cơ quan công', '公共機関', '公共機構') };
    return { k: 'smb', cls: 'ik-kind-smb', label: L5('소상공인', 'Small business', 'Hộ kinh doanh', '小規模事業者', '小微商家') };
  }

  /* 업종 대표 썸네일 — 통합 검색 카드도 지역 매장 카드와 같은 모양(이모지 타일)으로 보여 준다. */
  function gpThumbEmoji(it) {
    const s = String((it && (it.category || it.basic_category || '')) || '');
    if (/카페|커피|다방|cafe|coffee/i.test(s)) return '☕';
    if (/빵|제과|디저트|아이스크림|bakery|dessert/i.test(s)) return '🥐';
    if (/호텔|숙박|hotel|resort|guesthouse|모텔/i.test(s)) return '🛏️';
    if (/스파|마사지|spa|massage|nail|네일|미용|헤어|salon/i.test(s)) return '💆';
    if (/약국|병원|의원|pharmacy|clinic|hospital/i.test(s)) return '💊';
    if (/음식|식당|레스토랑|restaurant|food|분식|고기|해산물|seafood|pho|쌀국수/i.test(s)) return '🍽️';
    if (/마트|편의점|소매|shop|store|market|의류|boutique/i.test(s)) return '🛍️';
    if (/은행|금융|bank/i.test(s)) return '🏦';
    if (/교육|학원|school|academy/i.test(s)) return '📚';
    return '📍';
  }
  /* 카드·상세 시트 썸네일 — 실사진 우선, 없으면 업종별 컬러 대표 이미지(assets/thumbs/*.webp).
     (지도 핀 라벨의 작은 아이콘은 위 gpThumbEmoji 를 그대로 쓴다.) */
  function gpThumbHTML(it, cls) {
    if (window.KAMF_THUMB && window.KAMF_THUMB.html) return window.KAMF_THUMB.html(it, cls || 'ik-thumb ik-thumb-sm');
    return '<div class="' + (cls || 'ik-thumb ik-thumb-sm') + ' thumb-cat" aria-hidden="true"><img src="assets/thumbs/default.webp" alt="" loading="lazy"></div>';
  }
  function gpValidCoord(it) {
    const lat = Number(it && it.lat), lng = Number(it && it.lng);
    return isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
  }
  /* 통합 검색 결과 핀 — 구글 지도처럼 핀 옆에 상호 라벨(흰색 알약 + 업종 아이콘)이 항상 보인다.
     라벨을 핀 아이콘(DivIcon) 안에 함께 두어 확대/축소와 무관하게 보이고,
     라벨을 누르면 마커 클릭으로 이어져 매장 정보 팝업이 바로 열린다. */
  function gpPinIcon(it, withLabel) {
    const html = '<span class="gp-pin"></span>' +
      (withLabel
        ? '<span class="kamf-pin-label"><span class="kamf-pin-ico" aria-hidden="true">' + gpThumbEmoji(it) + '</span><span class="kamf-pin-tx">' + esc(it.name) + '</span></span>'
        : '');
    return L.divIcon({
      className: 'gp-pinwrap' + (withLabel ? ' has-label' : ''),
      html: html,
      iconSize: [16, 16], iconAnchor: [8, 8], popupAnchor: [0, -12]
    });
  }
  function gpPopupHTML(it, i) {
    const gr = gpStoreRating(it);
    const rating = gr > 0 ? gr.toFixed(1) : '';
    const reviews = gpStoreReviews(it);
    const addr = it.address || [it.region || it.city, it.country].filter(Boolean).join(' · ') || '';
    return '<div class="df-pop gp-pop">' +
      '<b>' + esc(it.name) + '</b>' +
      (it.category ? '<span class="df-pop-cat">' + esc(it.category) + '</span>' : '') +
      (rating ? '<p class="df-pop-line">★ ' + rating + (reviews ? ' · ' + L5('리뷰', 'reviews', 'đánh giá', 'レビュー', '評論') + ' ' + reviews.toLocaleString() : '') + '</p>' : '') +
      (addr ? '<p class="df-pop-addr">' + esc(addr) + '</p>' : '') +
      '<button type="button" class="pl-btn p" data-gp-open="' + i + '">' + L5('목록에서 보기', 'Show in the list', 'Xem trong danh sách', '一覧で見る', '在清單中查看') + ' →</button>' +
    '</div>';
  }
  function gpClearPins() {
    if (gpPinsLayer) { try { gpPinsLayer.clearLayers(); } catch (e) {} }
  }
  /* 검색 결과 좌표를 지도에 마커로 찍는다 — 결과가 20곳 이하면 라벨은 전부,
     그보다 많으면 겹침을 피해 상위 15곳만 라벨을 달고 핀은 최대 60곳까지 찍는다. */
  function gpPaintSearchPins(list) {
    gpClearPins();
    if (!dfMap || !window.L) return;
    if (!gpPinsLayer) gpPinsLayer = L.layerGroup().addTo(dfMap);
    const arr = list || [];
    const labelCap = arr.length <= 20 ? arr.length : 15;
    const pinCap = Math.min(arr.length, 60);
    for (let i = 0; i < pinCap; i++) {
      const it = arr[i];
      if (!it || !gpValidCoord(it)) continue;
      const withLabel = i < labelCap;
      const m = L.marker([Number(it.lat), Number(it.lng)], {
        icon: gpPinIcon(it, withLabel), title: it.name, keyboard: true,
        zIndexOffset: withLabel ? 200 : 0
      }).addTo(gpPinsLayer);
      m.bindPopup(gpPopupHTML(it, i), { maxWidth: 270, minWidth: 200, closeButton: true, autoPanPadding: [20, 20] });
      m.on('click', function () { gpHighlightCard(i); });
    }
  }
  function gpHighlightCard(i) {
    document.querySelectorAll('#ikGpGrid .ik-gp-card.is-target').forEach(function (c) { c.classList.remove('is-target'); });
    const card = document.querySelector('#ikGpGrid .ik-gp-card[data-gp-idx="' + i + '"]');
    if (card) card.classList.add('is-target');
  }
  /* 검색 결과 좌표로 지도 이동 — 1곳이면 그 매장으로 줌인(17),
     2곳 이상이면 결과가 한눈에 꽉 차게 fitBounds(여백 56, 최대 17). */
  /* 상세 「지도에서 보기」 직후에는 통합 검색(gp) 결과의 자동 fitBounds 가 포커스 비행을 덮어쓰지 않게 잠시 막는다 (2026-12-22). */
  let dfSuppressGpFitUntil = 0;
  function gpFitSearchPoints(pts) {
    if (Date.now() < dfSuppressGpFitUntil) return;
    if (!dfMap || !pts || !pts.length) return;
    let vis = false;
    try { const c = dfMap.getContainer(); vis = !!(c && c.offsetWidth && c.offsetHeight); } catch (e) {}
    dfProgramMove = true;
    try {
      if (pts.length === 1) {
        dfMap.setView(pts[0], 17, { animate: vis });
      } else {
        const b = L.latLngBounds(pts);
        if (vis) {
          let topPad = 56;
          try {
            const topEl = document.getElementById('dfMapTop');
            if (topEl && topEl.offsetHeight) topPad = Math.max(56, Math.min(190, topEl.offsetHeight + 14));
          } catch (e) {}
          dfMap.fitBounds(b, { paddingTopLeft: [56, topPad], paddingBottomRight: [56, 56], maxZoom: 17, animate: true });
        } else {
          const c = b.getCenter();
          dfMap.setView([c.lat, c.lng], Math.min(dfMap.getZoom() || 12, 17), { animate: false });
        }
      }
    } catch (e) {}
    setTimeout(function () { dfProgramMove = false; }, 900);
  }
  /* 구글 링크 — place_id 가 진짜 Google place_id('ChIJ…')면 그 매장 1곳으로 고정한다.
     통합 검색 응답의 디렉토리 레코드는 google_place_id 자리에 내부 id('osmnode…')가 올 때도 있어
     그대로 query_place_id 에 실으면 구글이 엉뚱한 결과를 낸다(2026-12-22 제보).
     place_id 가 없으면 상호 + 주소 + 좌표로 좁히고, '40'·'A.teo' 같은 짧은·숫자 상호는 좌표만으로 찾는다. */
  function gpValidPlaceId(pid) {
    return /^Ch[A-Za-z0-9_-]{10,}$/.test(String(pid || ''));
  }
  /* 통합 검색(places-search) 결과의 평점은 진짜 Google place_id(ChIJ…) 가 있는 결과에만 쓴다 —
     2026-12-22: 디렉토리 매장('Chivas')에 내부 id(osmnode…)·저신뢰 매칭 평점 4.3(144)이 섞여 내려오는 것을 차단. */
  function gpStoreRating(it) {
    if (!it) return 0;
    const pid = it.google_place_id || it.place_id || '';
    if (!gpValidPlaceId(pid)) return 0;
    const r = Number(it.rating);
    return (isFinite(r) && r > 0) ? r : 0;
  }
  function gpStoreReviews(it) {
    if (!it) return 0;
    const pid = it.google_place_id || it.place_id || '';
    if (!gpValidPlaceId(pid)) return 0;
    const n = Number(it.review_count);
    return (isFinite(n) && n > 0) ? n : 0;
  }
  function gpNameAmbiguous(name) {
    const n = String(name || '').trim();
    if (!n) return true;
    if (/^\d+[A-Za-z]?$/.test(n)) return true;
    if (/^\d+[A-Za-z]?\s+[\p{L}\s.'’-]+$/u.test(n)) return true;
    return n.replace(/[\s.'’`-]/g, '').length <= 4;
  }
  function gpMapsHref(it) {
    const name = String((it && it.name) || '').trim();
    const addr = String((it && (it.address || it.addr)) || '').trim();
    const pid = it ? (gpValidPlaceId(it.google_place_id) ? it.google_place_id : (gpValidPlaceId(it.place_id) ? it.place_id : '')) : '';
    if (pid) {
      return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(name || pid) + '&query_place_id=' + encodeURIComponent(pid);
    }
    const lat = Number(it && it.lat), lng = Number(it && it.lng);
    const hasCoord = isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
    const coord = hasCoord ? (lat + ',' + lng) : '';
    if (coord && gpNameAmbiguous(name)) {
      return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(coord);
    }
    const area = gpAreaName();
    const parts = [name, addr || area];
    if (coord) parts.push(coord);
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(parts.filter(Boolean).join(' ').trim());
  }
  function gpSearchHref(it) {
    /* 두 번째 버튼(메뉴·영업정보)도 같은 정확한 매장 1곳을 연다 — 이름+지역 웹검색은 동명이인을 먼저 보여 줬다. */
    return gpMapsHref(it);
  }
  /* 상세 화면 공용 구글 링크 —
     · 진짜 Google place_id('ChIJ…') → 그 매장 1곳으로 고정(/maps/search?api=1&query=…&query_place_id=…)
     · 통합 검색(gp)이 준 google_url(cid) → 그 매장
     · 그 외(무료 OSM/Overture, place_id 없음) → 상호 텍스트 검색 대신 실제 좌표 핀(query=lat,lng).
       place_id 없이 이름을 넘기면 구글이 못 찾고 스폰서 광고만 먼저 띄운다(2026-12-22 의장 제보).
     · 이름으로 찾기는 보조 링크(dfGoogleNameHref)로만 내려 둔다. */
  function gpCoordQuery(it) {
    const lat = Number(it && it.lat), lng = Number(it && it.lng);
    if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return '';
    return lat + ',' + lng;
  }
  function dfGoogleVerified(it) {
    return !!(it && (gpValidPlaceId(it.google_place_id) || gpValidPlaceId(it.place_id) || (it.src === 'gp' && it.google_url)));
  }
  function dfGoogleHref(it) {
    if (it && (gpValidPlaceId(it.google_place_id) || gpValidPlaceId(it.place_id))) return gpMapsHref(it);
    if (it && it.src === 'gp' && it.google_url) return it.google_url;
    const c = gpCoordQuery(it);
    if (c) return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c);
    return gpMapsHref(it);
  }
  /* '구글에서 이름으로 찾아보기' — place_id 가 없는 매장의 보조 텍스트 링크(광고·동명이인이 섞일 수 있음). */
  function dfGoogleNameHref(it) {
    const name = String((it && it.name) || '').trim();
    const addr = String((it && (it.address || it.addr)) || '').trim();
    const area = gpAreaName();
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([name, addr || area].filter(Boolean).join(' ').trim());
  }

  /* 딥링크 회귀 테스트용(읽기 전용) — P0-3 */
  try { window.KAMF_LINK_TEST = { gpMapsHref: gpMapsHref, gpSearchHref: gpSearchHref, gpValidPlaceId: gpValidPlaceId }; } catch (e) {}

  /* 손님 통합 검색 카드 — 앞단은 버튼 1개(「매장 정보」)만. 구글 링크·지도에서 보기는 상세 시트 안에 있다 (2026-12-22 의장 지시).
     카드 아무 곳이나 누르면 상세 시트(dfShowDetail)가 열린다. */
  function gpCard(it, i) {
    const isCorp = it.entity_type === 'sme' || it.entity_type === 'public' || it.kind === 'company';
    const gr0 = gpStoreRating(it);
    const rating = gr0 > 0 ? gr0.toFixed(1) : '';
    const reviews = gpStoreReviews(it);
    const ratingLine = rating
      ? '<span class="ik-gp-star">★ ' + rating + (reviews ? ' · ' + L5('리뷰', 'reviews', 'đánh giá', 'レビュー', '評論') + ' ' + reviews.toLocaleString() : '') + '</span>'
      : '';
    const placeLine = it.address || [it.region || it.city, it.country].filter(Boolean).join(' · ') || '';
    const thumb = gpThumbHTML(it, 'ik-thumb ik-thumb-sm');
    return '<article class="ik-card ik-gp-card ik-card-one" data-gp-kind="' + (isCorp ? 'corp' : 'smb') + '" data-gp-idx="' + i + '" data-gp-detail="' + i + '">' +
      '<div class="ik-lead">' +
        thumb +
        '<div class="ik-lead-body">' +
          '<h3 class="ik-name"><b>' + esc(it.name) + '</b></h3>' +
          (it.category ? '<p class="ik-cat-inline">' + esc(it.category) + '</p>' : '') +
          (ratingLine ? '<p class="ik-gp-src">' + ratingLine + '</p>' : '') +
          (placeLine ? '<p class="ik-addr">' + esc(placeLine) + '</p>' : '') +
        '</div>' +
      '</div>' +
      '<div class="ik-card-foot">' +
        '<button type="button" class="ik-btn p ik-card-more" data-gp-detail="' + i + '">' + dfEntityWord(it) + '</button>' +
      '</div></article>';
  }

  /* 같은 매장이 두 번 들어간 카드(이름이 같고 80m 안이거나 주소가 같음)를 한 장만 보여 준다.
     (2026-12-27) 한글 상호는 NFKD 가 자모로 풀어 가-힣 범위를 벗어난다 — 다시 NFC 로 묶는다(dfLinkedNameKey 와 같은 규칙).
     예전에는 한글 이름의 키가 빈 문자열이라 같은 매장(디자인웍스: 지역 디렉토리 + 통합 검색)이 두 줄로 보였다. */
  function gpNameKey(s) {
    try { return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/[^a-z0-9가-힣]/g, ''); }
    catch (e) { return String(s || '').toLowerCase().replace(/[^a-z0-9가-힣]/g, ''); }
  }
  /* 같은 매장의 두 레코드(지역 디렉토리 + 통합 검색)를 한 장으로 합친다 — 비어 있는 필드만 다른 쪽 값으로 채운다.
     이미 있는 값(이름·주소·평점 등)은 그대로 두고, 통합 검색에만 있는 소개·안내·웹사이트·등록 여부를 이어받는다. */
  function gpMergeStore(dst, src) {
    if (!dst || !src) return dst;
    ['phone', 'hours', 'opening_hours', 'website', 'homepage', 'promo_text', 'notice',
      'store_key', 'consent_url', 'google_place_id', 'google_url', 'google_maps_url', 'photo'].forEach(function (k) {
      if ((dst[k] == null || dst[k] === '') && src[k] != null && src[k] !== '') dst[k] = src[k];
    });
    ['registered_profile', 'consent_verified', 'owner_connected'].forEach(function (k) {
      if (dst[k] !== true && src[k] === true) dst[k] = true;
    });
    if (!dst.profile_status && src.profile_status) dst.profile_status = src.profile_status;
    if (!(Number(dst.rating) > 0) && Number(src.rating) > 0) {
      dst.rating = src.rating;
      if (!(Number(dst.review_count) > 0) && Number(src.review_count) > 0) dst.review_count = src.review_count;
    }
    return dst;
  }
  function gpDedupe(list) {
    const byName = {};
    const out = [];
    (list || []).forEach(function (it) {
      const nk = gpNameKey(it && it.name);
      if (!nk) { out.push(it); return; }
      const seen = byName[nk] || (byName[nk] = []);
      const ak = gpNameKey(it.address || it.addr || '');
      const lat = Number(it.lat), lng = Number(it.lng);
      const hit = seen.find(function (p) {
        if (ak && ak === gpNameKey(p.address || p.addr || '')) return true;
        if (isFinite(lat) && isFinite(lng) && isFinite(Number(p.lat)) && isFinite(Number(p.lng))) {
          const d = Math.hypot((lat - Number(p.lat)) * 111320, (lng - Number(p.lng)) * 111320 * Math.cos(lat * Math.PI / 180));
          if (d <= 80) return true;
        }
        return false;
      });
      if (hit) { gpMergeStore(hit, it); return; }
      seen.push(it); out.push(it);
    });
    return out;
  }
  function gpCountText(q, shown, total) {
    return L5('총 ' + total.toLocaleString() + '곳 중 ' + shown.toLocaleString() + '곳 표시 · “' + q + '”',
      shown.toLocaleString() + ' of ' + total.toLocaleString() + ' shown · “' + q + '”',
      'Hiển thị ' + shown.toLocaleString() + '/' + total.toLocaleString() + ' quán · “' + q + '”',
      '全' + total.toLocaleString() + '店中 ' + shown.toLocaleString() + '店を表示 · 「' + q + '」',
      '共 ' + total.toLocaleString() + ' 家中顯示 ' + shown.toLocaleString() + ' 家 · 「' + q + '」');
  }

  /* 언어를 바꿨을 때 이미 받은 목록을 같은 진행 상태 그대로 다시 그린다(진행·offset 을 초기화하지 않는다). */
  function gpRedraw() {
    if (!gpLast.length) return;
    const grid = document.getElementById('ikGpGrid');
    if (grid) grid.innerHTML = gpLast.map(gpCard).join('');
    const cnt = document.getElementById('ikGpCount');
    if (cnt) cnt.textContent = gpCountText(gpLastQ, gpLast.length, Math.max(gpTotal, gpLast.length));
    const more = document.getElementById('ikGpMore');
    if (more && !gpMoreBusy) more.textContent = '';
  }

  /* 해외 맛집 검색 결과에 섞여 오는 비음식(호텔·약국·마트 등)을 거른다 — 현지어 'nhà hàng' 검색이
     이름이 비슷한 다른 업종을 함께 돌려줄 때가 있다. 음식 업종만 남긴다. */
  function gpFoodCategoryOk(s) {
    const c = String((s && s.category) || '') + ' ' + String((s && s.basic_category) || '');
    if (!c.trim()) return true;
    if (/호텔|숙박|모텔|리조트|약국|병원|의원|치과|마트|슈퍼|편의점|부동산|미용|스파|마사지|은행|세탁|주유|학원|여행사|렌터카|차량/.test(c)) return false;
    return /음식|식당|레스토랑|주점|카페|커피|베이커리|제과|분식|치킨|피자|스시|초밥|고기|해산물|요리|뷔페|호프|스테이크|일식|중식|양식|이탈리안|프랑스|인도|태국|멕시코|베트남|쌀국수|국수|restaurant|cafe|food|bistro|bar|pub/i.test(c);
  }
  function gpRender(d, q, append) {
    const box = document.getElementById('ikGp');
    const grid = document.getElementById('ikGpGrid');
    const cnt = document.getElementById('ikGpCount');
    const note = document.getElementById('ikGpNote');
    const more = document.getElementById('ikGpMore');
    if (!box || !grid) return;
    let raw = (d && Array.isArray(d.stores)) ? d.stores.filter(function (s) { return s && s.name; }) : [];
    /* 해외 맛집 칩·검색(현지어 대표 낱말로 보낸 검색)이면 음식 업종만 남긴다. */
    const foodQ = dfOverseasFoodQuery();
    if (foodQ && q === foodQ) {
      const foodOnly = raw.filter(gpFoodCategoryOk);
      if (foodOnly.length) raw = foodOnly;
    }
    const list = gpDedupe(append ? gpLast.concat(raw) : raw);
    if (!list.length) {
      box.hidden = true; gpLast = []; gpNextOffset = null; gpMoreReset();
      gpClearPins();
      gpSkelQ = ''; box.removeAttribute('aria-busy');
      gpDoneQ = q || ''; gpDoneCount = 0;
      if (note) note.textContent = '';
      dfSyncResultView();
      return;
    }
    gpLast = list;
    dfStoreCacheRemember(list);
    gpLastData = d;
    gpLastQ = q || '';
    /* 총 건수·현재 노출 건수 — 서버가 준 전체(found_total)와 지금 그린 수(list.length)를 함께 보여 준다. */
    const got = Number(d && d.store_count) || raw.length;
    const hasMore = !!(d && (d.has_more === true || d.next_offset != null));
    gpTotal = Math.max(Number(d && d.found_total) || 0, Number(d && d.store_total) || 0, gpTotal || 0, list.length);
    gpNextOffset = hasMore ? (d.next_offset != null ? Number(d.next_offset) : ((Number(d.offset) || 0) + got)) : null;
    grid.innerHTML = list.map(gpCard).join('');
    if (cnt) cnt.textContent = gpCountText(q, list.length, gpTotal);
    /* 서버 안내문·내부 분류 설명은 손님 화면에 쓰지 않는다 — 안내줄은 비워 둔다. */
    if (note) note.textContent = '';
    box.hidden = false;
    gpSkelQ = ''; box.removeAttribute('aria-busy');
    gpDoneQ = q || '';
    gpDoneCount = gpTotal;
    if (more) {
      more.classList.remove('is-load');
      more.removeAttribute('aria-busy');
      more.textContent = '';
      more.hidden = gpNextOffset == null;
      if (gpNextOffset != null) gpEnsureObserver(more);
    }
    /* 매장 1곳 상세를 보는 중에는 전체 핀·지도 이동을 하지 않는다 — 선택한 1곳만 남긴다. */
    if (dfDetail) { dfSyncResultView(); return; }
    /* 새 결과가 오면 이전 포커스 핀은 정리하고, 검색 결과 좌표를 지도에 핀+상호 라벨로 찍는다. */
    if (gpLayer) { try { gpLayer.clearLayers(); } catch (e) {} }
    gpPaintSearchPins(list);
    if (!append) {
      /* 통합 검색 결과 좌표와 지역 목록 좌표를 합쳐 지도가 검색 결과로 바로 이동·줌인한다. */
      const pts = [];
      list.forEach(function (it) { if (gpValidCoord(it)) pts.push([Number(it.lat), Number(it.lng)]); });
      try {
        if (window.KAMF_IKSAN && window.KAMF_IKSAN.resultPoints) {
          const lp = window.KAMF_IKSAN.resultPoints() || [];
          for (let li = 0; li < lp.length; li++) pts.push(lp[li]);
        }
      } catch (e) {}
      if (pts.length) gpFitSearchPoints(pts);
    }
    /* 세로가 긴 화면에서 20곳을 붙여도 아직 화면 안이면 이어서 불러온다 */
    try { requestAnimationFrame(gpMaybeFill); } catch (e) { setTimeout(gpMaybeFill, 30); }
    dfSyncResultView();
    /* 사용자가 직접 검색한 결과가 막 도착했으면 결과 위치로 한 번 더 맞춘다.
       (그 사이 다른 곳으로 스크롤했으면 방해하지 않는다 — 결과 영역 근처에 있을 때만) */
    if (!append && dfUserSearchQ && q === dfUserSearchQ && (Date.now() - dfUserSearchAt) < 25000) {
      dfUserSearchQ = '';
      const host = document.querySelector('#dirFront .df-results');
      const rt = host ? host.getBoundingClientRect().top : 0;
      if (rt > -260 && rt < 420) dfScrollResultsNow(40);
    }
  }

  function gpFocus(i) {
    const it = gpLast[i];
    if (!it) return;
    /* 통합 DB 목록쪽 「지도에서 보기」 포커스 핀은 정리 — 어느 매장을 보고 있는지 하나만 남긴다. */
    try { window.KAMF_IKSAN && window.KAMF_IKSAN.clearFocus && window.KAMF_IKSAN.clearFocus(); } catch (e) {}
    const lat = Number(it.lat), lng = Number(it.lng);
    const valid = isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
    if (!valid || !dfMap || !window.L) {
      toast(L5('이 매장은 지도 좌표가 없어 캄프 지도에 표시할 수 없습니다. 구글 지도 버튼으로 확인해 주세요.', 'This store has no map coordinates, so it cannot be shown on the KAMF map. Use the Google Maps button.', 'Quán này không có tọa độ nên không hiển thị được trên bản đồ KAMF. Hãy dùng nút Google Maps.', 'この店舗は地図座標がないためKAMF地図に表示できません。Googleマップのボタンをご利用ください。', '此店家沒有地圖座標，無法在 KAMF 地圖顯示。請使用 Google 地圖按鈕。'));
      return;
    }
    /* 모바일에서는 지도가 목록 위에 있어 그냥 setView 만 하면 화면 밖에서 일어난다 —
       지도 칸을 화면 가운데로 올리고(키운 지도 높이로) 그 안에 핀·팝업을 띄운다. */
    const wrap = document.getElementById('dfMapWrap');
    if (wrap) wrap.classList.add('is-focus');
    try { dfMap.invalidateSize(); } catch (e) {}
    const mapEl = document.getElementById('dfMap');
    if (mapEl) {
      try { mapEl.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      catch (e) { try { mapEl.scrollIntoView(); } catch (e2) {} }
    }
    if (!gpLayer) gpLayer = L.layerGroup().addTo(dfMap);
    gpLayer.clearLayers();
    const addr = it.address || [it.region || it.city, it.country].filter(Boolean).join(' · ') || '';
    const m = L.marker([lat, lng], {
      icon: L.divIcon({ className: 'gp-focus-pin', html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 11], popupAnchor: [0, -12] }),
      keyboard: false, title: it.name, zIndexOffset: 1000
    }).addTo(gpLayer)
      .bindPopup('<b>' + esc(it.name) + '</b>' + (it.category ? '<br>' + esc(it.category) : '') + (gpStoreRating(it) ? '<br>★ ' + gpStoreRating(it) : '') + (addr ? '<br><span class="ik-pop-addr">' + esc(addr) + '</span>' : ''), { maxWidth: 262, minWidth: 200, autoPan: true, autoPanPadding: [16, 16] });
    try {
      dfMap.setView([lat, lng], Math.max(dfMap.getZoom() || 12, 16), { animate: false });
      setTimeout(function () { try { m.openPopup(); } catch (e) {} }, 60);
    } catch (e) {}
  }

  /* ── 검색창 자동완성 드롭다운 + 매장 1곳 상세 (구글 지도 순서, 2026-12-21) ────────
     · 입력(200ms 디바운스) → 통합 검색(places-search) + 지역 검색(iksan) 후보를
       검색창 바로 아래 #dfSuggest 드롭다운으로 보여 준다. 이때 하단 시트·지도는 건드리지 않는다.
     · 후보 1곳을 누르면 드롭다운을 닫고, 지도에는 그 매장 1곳만 zoom 17로 찍고,
       하단 시트에는 그 매장 상세 카드 1장만 보여 준다. */
  let dfSgItems = [];
  let dfSgQ = '';
  let dfSgOpen = false;
  let dfSgActive = -1;
  let dfSgSeq = 0;
  let dfSgTimer = 0;
  let dfSgAbort = null;
  let dfSgBusy = false;
  let dfSgTotal = 0;
  let dfDetail = null;
  let dfDetailLayer = null;
  let dfPendingFocusId = '';   /* 상세 「지도에서 보기」 — 목록으로 돌아가 이 매장으로 지도 포커스 (2026-12-22) */

  function dfSgIcoSvg(kind) {
    if (kind === 'search') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.2"/><path d="M16 16l4.4 4.4"/></svg>';
    if (kind === 'clock') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.4V12l3 1.9"/></svg>';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s6.4-5.5 6.4-10.8a6.4 6.4 0 1 0-12.8 0C5.6 15.5 12 21 12 21z"/><circle cx="12" cy="10.1" r="2.3"/></svg>';
  }

  function dfSgFromGp(it) {
    const rating = gpStoreRating(it);
    const reviews = gpStoreReviews(it);
    return {
      src: 'gp', name: String((it && it.name) || ''), category: (it && it.category) || '',
      address: (it && (it.address || [it.region || it.city, it.country].filter(Boolean).join(' · '))) || '',
      lat: it && it.lat, lng: it && it.lng,
      rating: isFinite(rating) && rating > 0 ? rating : 0,
      review_count: isFinite(reviews) && reviews > 0 ? reviews : 0,
      photo: (window.KAMF_THUMB && window.KAMF_THUMB.photo ? window.KAMF_THUMB.photo(it) : '') || (it && (it.photo || it.image || it.thumbnail || it.thumb)) || '',
      google_url: (it && it.google_url) || '', google_place_id: (it && (it.google_place_id || it.place_id)) || '',
      consent_url: (it && it.consent_url) || '', entity_type: (it && it.entity_type) || 'smb',
      open_now: it ? it.open_now : undefined, open_now_checked_at: (it && it.open_now_checked_at) || null, area_code: (it && it.area_code) || '',
      /* 2026-12-25 — DB 등록·연결 매장(kamf_stores / kamf_consents active) 표시 — 상세 시트의 견적·문의·예약 버튼 판정(dfLinkedKeyFor)에 쓴다. */
      store_key: (it && it.store_key) || '', registered_profile: it ? it.registered_profile === true : false,
      profile_status: (it && it.profile_status) || '', consent_verified: it ? it.consent_verified === true : false,
      owner_connected: it ? it.owner_connected === true : false,
      /* 2026-12-27 — 상세 시트 「매장 정보」 블록(소개·안내·영업시간·웹사이트)에 쓰는 공개 필드.
         예전에는 여기서 버려져서, 검색 결과 카드에서 상세를 열면 전화·소개·홈페이지가 안 보였다. */
      phone: (it && it.phone) || '',
      hours: (it && (it.hours || it.opening_hours)) || '',
      website: (it && (it.website || it.homepage)) || '',
      homepage: (it && it.homepage) || '',
      promo_text: (it && it.promo_text) || '',
      notice: (it && it.notice) || '',
      has_website: it ? (it.has_website === true || !!it.website || !!it.homepage) : false
    };
  }
  function dfSgFromIk(it) {
    return {
      src: 'ik', id: it.id, ei: (it.ei != null ? it.ei : null), rc: it.rc || '', name: String((it && it.name) || ''),
      category: [it.catM, it.catS].filter(Boolean).join(' · ') || it.catL || '',
      catL: it.catL || '', catM: it.catM || '', catS: it.catS || '', address: it.addr || '', lat: it.lat, lng: it.lng,
      /* 2026-12-22 — 핀셋 검증 배치로 병합된 검증 구글 평점(g_rating·g_count)을 상세 헤더·타일에 바로 쓴다. */
      rating: (it && Number(it.g_rating) > 0) ? Number(it.g_rating) : 0,
      review_count: (it && Number(it.g_count) > 0) ? Number(it.g_count) : 0,
      photo: (window.KAMF_THUMB && window.KAMF_THUMB.photo ? window.KAMF_THUMB.photo(it) : '') || it.photo || '', phone: it.phone || '', hours: it.hours || '', website: it.website || '',
      google_place_id: (it && (it.google_place_id || it.place_id)) || '', google_maps_url: (it && (it.google_maps_url || it.google_url)) || '',
      entity_type: 'smb'
    };
  }
  function dfSgDist(a, b) {
    const la1 = Number(a.lat), lo1 = Number(a.lng), la2 = Number(b.lat), lo2 = Number(b.lng);
    if (!isFinite(la1) || !isFinite(lo1) || !isFinite(la2) || !isFinite(lo2)) return -1;
    return Math.hypot((la1 - la2) * 111320, (lo1 - lo2) * 111320 * Math.cos(la1 * Math.PI / 180));
  }
  function dfSgDedupe(list) {
    const out = [];
    (list || []).forEach(function (it) {
      const nk = gpNameKey(it && it.name);
      const hit = nk ? out.find(function (p) {
        if (nk !== gpNameKey(p.name)) return false;
        const ak = gpNameKey(it.address || ''), bk = gpNameKey(p.address || '');
        if (ak && ak === bk) return true;
        const d = dfSgDist(it, p);
        return d >= 0 && d <= 80;
      }) : null;
      if (hit) { gpMergeStore(hit, it); return; }
      out.push(it);
    });
    return out;
  }

  function dfSgHide() {
    dfSgOpen = false;
    dfSgActive = -1;
    dfSgBusy = false;
    const box = document.getElementById('dfSuggest');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    const topEl = document.getElementById('dfMapTop');
    if (topEl) {
      topEl.classList.remove('is-suggesting');
      if (dfDetail) topEl.classList.add('is-detail');
    }
    const inp = document.getElementById('dirSearch');
    if (inp) inp.setAttribute('aria-expanded', 'false');
  }

  function dfSgRender() {
    const box = document.getElementById('dfSuggest');
    if (!box) return;
    if (!dfSgOpen || (!dfSgItems.length && !dfSgBusy)) { box.hidden = true; box.innerHTML = ''; return; }
    const q = dfSgQ;
    const rows = dfSgItems.map(function (it, i) {
      const rate = it.rating ? '<span class="df-sg-rate">★ ' + it.rating.toFixed(1) + '</span>' : '';
      const sub = it.address || it.category || '';
      return '<button type="button" class="df-sg-row' + (i === dfSgActive ? ' is-active' : '') + '" role="option" id="dfSgOpt' + i + '" aria-selected="' + (i === dfSgActive ? 'true' : 'false') + '" data-sg-idx="' + i + '">' +
        '<span class="df-sg-ico" aria-hidden="true">' + dfSgIcoSvg('pin') + '</span>' +
        '<span class="df-sg-tx"><b class="df-sg-name">' + esc(it.name) + '</b>' +
        (sub ? '<span class="df-sg-addr">' + esc(sub) + '</span>' : '') +
        '</span>' + rate + '</button>';
    }).join('');
    const loadRow = dfSgBusy
      ? '<div class="df-sg-load" role="status"><span class="df-sg-spin" aria-hidden="true"></span>' +
        L5('“' + q + '” 찾는 중…', 'Searching “' + q + '”…', 'Đang tìm “' + q + '”…', '「' + q + '」を検索中…', '正在尋找「' + q + '」…') + '</div>'
      : '';
    const total = dfSgTotal > 0 ? dfSgTotal : (dfSgBusy ? 0 : dfSgItems.length);
    const allRow = q
      ? '<button type="button" class="df-sg-all" data-sg-all="1"><span class="df-sg-ico" aria-hidden="true">' + dfSgIcoSvg('search') + '</span><span class="df-sg-all-t">' +
        L5('“' + q + '” 전체 결과 보기', 'See all results for “' + q + '”', 'Xem tất cả kết quả cho “' + q + '”', '「' + q + '」のすべての結果を見る', '查看「' + q + '」的全部結果') +
        (total > 1 ? ' · ' + total.toLocaleString() + L5('곳', ' places', ' quán', '店', ' 家') : '') + '</span></button>'
      : '';
    box.innerHTML = '<div class="df-sg-list" role="listbox" aria-label="' + L5('검색 후보', 'Search suggestions', 'Gợi ý tìm kiếm', '検索候補', '搜尋建議') + '">' + rows + loadRow + '</div>' + allRow;
    box.hidden = false;
  }

  function dfSgShow() {
    const wasOpen = dfSgOpen;
    dfSgOpen = true;
    const topEl = document.getElementById('dfMapTop');
    if (topEl) topEl.classList.add('is-suggesting');
    const inp = document.getElementById('dirSearch');
    if (inp) inp.setAttribute('aria-expanded', 'true');
    if (!wasOpen) { try { dfHistPushSuggest(); } catch (e) {} }
    dfSgRender();
  }

  function dfSgApplyGp(seq, q, d) {
    if (seq !== dfSgSeq) return dfSgItems;
    dfSgBusy = false;
    const raw = (d && d.ok && Array.isArray(d.stores)) ? d.stores.filter(function (s) { return s && s.name; }) : [];
    dfSgTotal = Math.max(Number(d && d.found_total) || 0, Number(d && d.store_total) || 0, raw.length);
    const local = dfSgItems.filter(function (x) { return x.src === 'ik'; });
    dfSgItems = dfSgDedupe(local.concat(raw.map(dfSgFromGp))).slice(0, 10);
    dfSgRender();
    return dfSgItems;
  }

  /* 입력 → 후보 받기 — 지역 검색(iksan)은 즉시, 통합 검색(places-search)은 비동기로 합친다.
     응답 데이터는 gpCache 와 같은 모양(limit=GP_PAGE)으로 받아 두어, 「전체 결과 보기」 때 즉시 뜨게 한다. */
  function dfSgRun(q) {
    q = String(q || '').trim();
    const seq = ++dfSgSeq;
    if (dfSgAbort) { try { dfSgAbort.abort(); } catch (e) {} dfSgAbort = null; }
    if (!q) { dfSgHide(); return Promise.resolve([]); }
    let local = [];
    try { if (window.KAMF_IKSAN && window.KAMF_IKSAN.suggest) local = (window.KAMF_IKSAN.suggest(q, 5) || []).map(dfSgFromIk); } catch (e) { local = []; }
    dfSgQ = q;
    dfSgItems = dfSgDedupe(local).slice(0, 8);
    dfSgTotal = 0;
    dfSgActive = -1;
    dfSgBusy = true;
    dfSgShow();
    const area = gpAreaName();
    if (q.length < 2 || (!area && !gpUserCoord())) {
      dfSgBusy = false;
      if (seq === dfSgSeq) dfSgRender();
      return Promise.resolve(dfSgItems);
    }
    const key = [lang || 'ko', area, q, gpGeoKey()].join('|');
    const hit = gpCache[key];
    if (hit && (Date.now() - hit.at) < GP_CACHE_MS) return Promise.resolve(dfSgApplyGp(seq, q, hit.data));
    const ctrl = ('AbortController' in window) ? new AbortController() : null;
    dfSgAbort = ctrl;
    let timedOut = false;
    if (ctrl) setTimeout(function () { if (dfSgAbort === ctrl) { timedOut = true; try { ctrl.abort(); } catch (e) {} } }, 25000);
    const url = GP_API + '?query=' + encodeURIComponent(q) + gpAreaParam(area) +
      '&limit=' + GP_PAGE + '&offset=0&lang=' + encodeURIComponent(lang || 'ko') + gpGeoQs();
    return fetch(url, { method: 'GET', credentials: 'omit', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (seq !== dfSgSeq) return dfSgItems;
        dfSgAbort = null;
        if (d && d.ok) { try { gpCache[key] = { at: Date.now(), data: d }; } catch (e) {} }
        return dfSgApplyGp(seq, q, d);
      }, function (e) {
        if (seq !== dfSgSeq) return dfSgItems;
        dfSgAbort = null;
        if (e && e.name === 'AbortError' && !timedOut) return dfSgItems;
        dfSgBusy = false;
        dfSgRender();
        return dfSgItems;
      });
  }

  function dfSyncSearchClear() {
    const input = document.getElementById('dirSearch');
    const btn = document.getElementById('dfSearchClear');
    if (!btn) return;
    const has = !!(input && input.value);
    if (has) btn.removeAttribute('hidden'); else btn.setAttribute('hidden', '');
  }

  /* 후보 1곳 선택 → 드롭다운을 닫고 그 매장 상세 1곳만 보여 준다 */
  function dfPickSuggest(i) {
    const it = dfSgItems[i];
    if (!it || !it.name) return;
    const input = document.getElementById('dirSearch');
    /* 뒤로 가기로 결과 목록에 돌아올 때는 상호가 아니라 방금 친 검색어를 유지한다. */
    const typedQ = String((input && input.value) || dfSgQ || '').trim();
    dfSgHide();
    dirQuery = it.name;
    if (input) { input.value = it.name; try { input.blur(); } catch (e) {} }
    dfSyncSearchClear();
    dfShowDetail(it, { baseQ: typedQ || dfSgQ || it.name });
  }
  /* 「전체 결과 보기」 — 상세를 닫고 전체 목록 검색으로 */
  function dfSgAll() {
    dfSgHide();
    try { dfHistPushResults(); } catch (e) {}
    dfRunSearch(true);
  }
  function dfEnterAction() {
    const q = String(dirQuery || '').trim();
    if (!q) { dfSgHide(); dfRunSearch(true); return; }
    if (!dfSgOpen || dfSgQ !== q || (!dfSgItems.length && dfSgBusy)) {
      dfSgRun(q).then(function (items) { if (dfSgQ === q) dfEnterResolve(items); });
      return;
    }
    dfEnterResolve(dfSgItems);
  }
  /* Enter: 화살표로 고른 후보 → 1곳이면 그 매장 → 여러 곳이면 전체 목록 */
  function dfEnterResolve(items) {
    const list = items || [];
    if (dfSgActive >= 0 && dfSgActive < list.length) { dfPickSuggest(dfSgActive); return; }
    if (list.length === 1) { dfPickSuggest(0); return; }
    dfSgHide();
    try { dfHistPushResults(); } catch (e) {}
    dfRunSearch(true);
  }

  function dfIsDomesticStore(it) {
    try {
      const m = (window.KAMF_IKSAN && window.KAMF_IKSAN.regionMeta) ? window.KAMF_IKSAN.regionMeta() : null;
      if (m) return !m.ext;
    } catch (e) {}
    const lat = Number(it && it.lat), lng = Number(it && it.lng);
    return isFinite(lat) && isFinite(lng) && lat >= 33 && lat <= 39 && lng >= 124 && lng <= 132;
  }
  /* 상세 시트용 — 이 매장이 국내(한국) 매장인가. 좌표가 있으면 한국 좌표 범위로 먼저 판정하고
     (해외 나트랑 매장 등), 좌표가 없을 때만 현재 지역 메타(dfIsDomesticStore)로 본다. */
  function dfIsKoreanStore(it) {
    const lat = Number(it && it.lat), lng = Number(it && it.lng);
    if (isFinite(lat) && isFinite(lng) && !(lat === 0 && lng === 0)) {
      return lat >= 33 && lat <= 39 && lng >= 124 && lng <= 132;
    }
    return dfIsDomesticStore(it);
  }
  /* 한글 상호는 NFKD 가 자모로 풀어 가-힣 범위를 벗어난다 — 비교용으로는 다시 NFC 로 묶는다 */
  function dfLinkedNameKey(s) {
    try { return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/[^a-z0-9가-힣]/g, ''); }
    catch (e) { return String(s || '').toLowerCase().replace(/[^a-z0-9가-힣]/g, ''); }
  }
  /* 이 연결 키가 PLACE_DATA(하드코딩 매장 페이지: 서울식당 등) 의 어느 키인지 — 없으면 '' */
  function dfPlaceKeyForLinked(linkedKey) {
    if (!linkedKey) return '';
    if (PLACE_DATA[linkedKey]) return linkedKey;
    for (const k in PLACE_DATA) {
      if (PLACE_DATA[k] && PLACE_DATA[k].storeKey && PLACE_DATA[k].storeKey === linkedKey) return k;
    }
    return '';
  }
  function dfLinkedKeyFor(it) {
    if (!it) return '';
    /* ① DB 등록·연결 매장(kamf_stores / kamf_consents active · owner_connected) — 통합 검색이 실어 주는 store_key.
       2026-12-25 수정: 하드코딩 PLACE_DATA(서울식당)만 보던 탓에 인데코디자인·미오의원·오늘은 생고기·고향마을처럼
       DB 에 등록·연결된 매장에 견적·문의 버튼이 실제로 안 나왔다. */
    const sk = String(it.store_key || it.storeKey || '').trim();
    if (sk && (it.owner_connected === true || it.registered_profile === true || it.profile_status === 'active' || it.consent_verified === true)) return sk;
    /* ② 지역 디렉토리 카드(store_key 없음)로 상세에 들어온 경우 — 같은 검색의 통합 검색 결과(gpLast)에
       같은 이름·가까운 좌표의 DB 등록 매장이 있으면 그 store_key 를 쓴다. */
    const nk0 = dfLinkedNameKey(it.name);
    if (nk0) {
      try {
        for (let gi = 0; gi < gpLast.length; gi++) {
          const g = gpLast[gi];
          if (!g || !g.store_key) continue;
          if (dfLinkedNameKey(g.name) !== nk0) continue;
          if (!(g.owner_connected === true || g.registered_profile === true || g.profile_status === 'active' || g.consent_verified === true)) continue;
          const gd = dfSgDist(it, g);
          if (gd >= 0 && gd > 400) continue;
          return String(g.store_key);
        }
      } catch (e) {}
    }
    /* ③ 하드코딩 PLACE_DATA 매장(서울식당) — 이름 매칭 */
    if (!DIR_ORDER.length) return '';
    const nk = dfLinkedNameKey(it.name);
    if (!nk) return '';
    for (let i = 0; i < DIR_ORDER.length; i++) {
      const k = DIR_ORDER[i];
      const b = PLACE_DATA[k];
      if (!b) continue;
      let nm = '';
      try { nm = dfLinkedNameKey(T(b.name)); } catch (e) { nm = dfLinkedNameKey(b.name); }
      if (nm && nm === nk) return k;
    }
    /* ④ 정적 폴백 — 정본 페이지가 확인된 매장(디자인웍스·서울식당)은 API 가 store_key 를 못 줘도(타임아웃)
       연결 매장으로 본다 — '사장님 연결 전'으로 떨어지지 않게 (2026-12-27). */
    const spk = (typeof dfStorePageKeyFor === 'function') ? dfStorePageKeyFor(it) : '';
    if (spk) return spk;
    return '';
  }
  let dfDetailToken = 0;
  function dfDetailPinIcon(it) {
    const html = '<span class="gp-pin df-dt-pin"></span>' +
      '<span class="kamf-pin-label"><span class="kamf-pin-ico" aria-hidden="true">' + gpThumbEmoji({ category: it.category || '' }) + '</span><span class="kamf-pin-tx">' + esc(it.name) + '</span></span>';
    return L.divIcon({ className: 'gp-pinwrap has-label df-onepin', html: html, iconSize: [22, 22], iconAnchor: [11, 11], popupAnchor: [0, -16] });
  }
  function dfDetailPopup(it) {
    return '<div class="df-pop gp-pop"><b>' + esc(it.name) + '</b>' +
      (it.category ? '<span class="df-pop-cat">' + esc(it.category) + '</span>' : '') +
      (it.address ? '<p class="df-pop-addr">' + esc(it.address) + '</p>' : '') + '</div>';
  }

  /* ── 1곳 상세 바텀 시트 (구글 지도 손님 화면, 2026-12-21 확정) ──────────────
     1단 헤더  매장명 · 업종 · ★ 4.8 (12,156) · 주소 · 전화(있으면) · ✕
     2단 알약  구글 지도 · 네이버 · 카카오 · 공유 (4열 균등 배치 — 390px 안에 전부 보임. 전화는 바로 위 번호 링크)
     3단 2×2  Google · NAVER · Kakao · KAMF — 별점·리뷰수·바로가기↗ 만
     4단 하단  연결 매장 = 예약·문의 버튼 / 미연결 = «이 매장 사장님이신가요? 무료 등록 →» 1줄 */
  function dfNaverHref(it) {
    return 'https://map.naver.com/p/search/' + encodeURIComponent([it.name, it.address].filter(Boolean).join(' '));
  }
  function dfKakaoHref(it) {
    return 'https://map.kakao.com/?q=' + encodeURIComponent([it.name, it.address].filter(Boolean).join(' '));
  }
  function dfTelHref(phone) {
    const d = String(phone || '').replace(/[^0-9+]/g, '');
    return d ? ('tel:' + d) : '';
  }
  function dfConsentUrlFor(it) {
    const cat = it.category || '';
    return it.consent_url || ('https://kamf.aidodo.kr/consent/?name=' + encodeURIComponent(it.name) + '&cat=' + encodeURIComponent(cat) + '&city=' + encodeURIComponent(gpAreaName()));
  }

  /* KAMF 추천 점수 — 4대 평점 비교 바로 위 대표 점수.
     내부 보정·알고리즘 설명은 쓰지 않고, 확인된 값만으로 점수와 1줄 근거만 보여 준다. */
  function dfDtScoreOf(data) {
    try {
      if (window.KAMF_IKSAN && typeof window.KAMF_IKSAN.scoreData === 'function') return window.KAMF_IKSAN.scoreData(data);
    } catch (e) {}
    return null;
  }
  function dfDtSrcName(k) {
    return ({ google: 'Google', naver: 'NAVER', kakao: 'Kakao' })[k] || '';
  }
  function dfDtRecBasis(sc) {
    if (!sc) return '';
    const who = (sc.used || []).map(dfDtSrcName).filter(Boolean).join(' · ');
    const n = (sc.reviews != null && isFinite(Number(sc.reviews)) && Number(sc.reviews) > 0) ? Number(sc.reviews) : null;
    if (n != null) {
      const ns = n.toLocaleString();
      return L5((who ? who + ' ' : '') + '리뷰 ' + ns + '건 기준',
        (who || 'Confirmed') + ' · ' + ns + ' reviews',
        (who || 'Xác nhận') + ' · ' + ns + ' đánh giá',
        (who || '確認済み') + 'の口コミ' + ns + '件',
        (who || '已確認') + ' 評論 ' + ns + ' 則');
    }
    if (who) return L5(who + ' 평점 기준', who + ' rating', who + ' rating', who + 'の評価', who + ' 評分');
    return '';
  }
  function dfDtRecHtml(it, data, failed) {
    if (failed) return '';
    const waiting = (!data);
    const sc = data ? dfDtScoreOf(data) : null;
    /* 평점이 한 플랫폼(Google)뿐이면 보정 점수 대신 그 플랫폼의 실제 평점을 그대로 보여 준다 —
       카드 배지의 'Google ★4.3' 과 이 점수가 같은 숫자가 된다(2026-12-22: ★4.2 vs 4.3 불일치). */
    const single = (sc && sc.single) ? sc.single : null;
    const shown = single ? single.rating : (sc ? sc.score : null);
    const hasScore = (shown != null);
    const hasRev = !!(sc && sc.reviews != null && Number(sc.reviews) > 0);
    /* 2026-12-22 — 확인된 평점·리뷰가 하나도 없으면 「평점 미확인」 빈 카드를 남기지 않는다. */
    if (waiting || (!hasScore && !hasRev)) return '';
    const sNm = single ? dfDtSrcName(single.kind) : '';
    const lbl = single
      ? L5(sNm + ' 평점', sNm + ' rating', 'Điểm ' + sNm, sNm + 'の評価', sNm + ' 評分')
      : L5('KAMF 추천 점수', 'KAMF recommendation', 'Điểm KAMF gợi ý', 'KAMFおすすめスコア', 'KAMF 推薦分數');
    const frame = single
      ? L5('KAMF 추천 · ' + sNm + ' 공개 평점 그대로', 'KAMF pick · ' + sNm + ' public rating as shown', 'KAMF gợi ý · điểm công khai ' + sNm + ' nguyên gốc', 'KAMFおすすめ · ' + sNm + 'の公開評価そのまま', 'KAMF 推薦 · ' + sNm + ' 公開評分原樣')
      : L5('Google · NAVER · Kakao · KAMF 종합 기준', 'Google · NAVER · Kakao · KAMF combined', 'Google · NAVER · Kakao · KAMF tổng hợp', 'Google・NAVER・Kakao・KAMF 総合', 'Google · NAVER · Kakao · KAMF 綜合');
    let val;
    if (waiting) val = '<b class="df-dt-rec-v is-wait">' + L5('확인 중…', 'Checking…', 'Đang kiểm tra…', '確認中…', '確認中…') + '</b>';
    else if (hasScore) val = '<b class="df-dt-rec-v">★ ' + Number(shown).toFixed(1) + '</b>';
    else if (sc && sc.untrusted) val = '<b class="df-dt-rec-v is-none">' + L5('평점 미확인', 'Rating unverified', 'Chưa xác nhận điểm', '評価未確認', '評分未確認') + '</b>';
    else val = '<b class="df-dt-rec-v is-none">' + L5('평점 없음', 'No rating', 'Chưa có điểm', '評価なし', '尚無評分') + '</b>';
    const basis = (!waiting && hasScore) ? dfDtRecBasis(sc) : '';
    return '<section class="df-dt-rec' + (hasScore ? '' : ' is-none') + '" id="dfDtRec" aria-label="' + esc(lbl) + '">' +
      '<div class="df-dt-rec-top"><span class="df-dt-rec-k">' + esc(lbl) + '</span>' + val + '</div>' +
      (basis ? '<p class="df-dt-rec-b">' + esc(basis) + '</p>' : '') +
      '<p class="df-dt-rec-sub">' + esc(frame) + '</p>' +
    '</section>';
  }

  /* KAMF 리뷰 분석 — place-analyze 응답에 실제로 있는 값(요약·키워드·메뉴 언급·스니펫)만 카드로.
     리뷰 텍스트가 없으면 해명문 없이 «리뷰 키워드 준비 중» 1줄만 남긴다. */
  function dfDtReviewKws(data) {
    const p = (data && data.platforms) || {};
    const kinds = ['google', 'naver', 'kakao'];
    const out = [], seen = {};
    function add(label, count, src) {
      label = String(label == null ? '' : label).trim();
      if (!label) return;
      const key = label.toLowerCase();
      if (!seen[key]) { seen[key] = { label: label, count: 0, src: [] }; out.push(seen[key]); }
      if (count != null && isFinite(Number(count)) && Number(count) > 0) seen[key].count += Number(count);
      if (src && dfDtSrcName(src) && seen[key].src.indexOf(src) < 0) seen[key].src.push(src);
    }
    kinds.forEach(function (k) {
      let ks = p[k] && p[k].keywords;
      if (typeof ks === 'string') { try { ks = JSON.parse(ks); } catch (e) { ks = []; } }
      if (!Array.isArray(ks)) return;
      ks.forEach(function (kw) {
        if (kw == null) return;
        if (typeof kw === 'string') add(kw, null, k);
        else add(kw.label, kw.count, k);
      });
    });
    let extra = data && (data.reviewKeywords || data.review_keywords);
    if (typeof extra === 'string') { try { extra = JSON.parse(extra); } catch (e) { extra = []; } }
    if (Array.isArray(extra)) extra.forEach(function (kw) {
      if (kw == null) return;
      if (typeof kw === 'string') add(kw, null, '');
      else add(kw.label, kw.count, '');
    });
    return out.slice(0, 10);
  }
  function dfDtReviewGroups(data) {
    const a = (data && (data.reviewAnalysis || data.review_analysis)) || null;
    if (!a || typeof a !== 'object') return [];
    const groups = [];
    function push(title, vals) {
      if (typeof vals === 'string') vals = [vals];
      if (!Array.isArray(vals)) return;
      const items = vals.map(function (v) {
        if (v == null) return '';
        if (typeof v === 'string') return v.trim();
        return String(v.label || v.text || v.title || '').trim();
      }).filter(Boolean).slice(0, 6);
      if (items.length) groups.push({ title: title, items: items });
    }
    push(L5('장점', 'Strengths', 'Điểm mạnh', '長所', '優點'), a.pros || a.strengths || a.good || a.advantages);
    push(L5('방문 팁', 'Visit tips', 'Mẹo ghé quán', '訪問のコツ', '到訪小提醒'), a.tips || a.visitTips || a.visit_tips || a.visit_tip);
    push(L5('아쉬운 점', 'Points to note', 'Điểm cần lưu ý', '気になる点', '需留意'), a.cons || a.weaknesses || a.cautions || a.notes);
    return groups;
  }
  function dfDtReviewHtml(it, data, failed) {
    /* 2026-12-22 — 확인 중이거나 보여 줄 리뷰 내용(요약·키워드·메뉴·스니펫)이 없으면 빈 카드를 띄우지 않는다. */
    if (!data) return '';
    const lbl = L5('KAMF 리뷰 분석', 'KAMF review analysis', 'Phân tích đánh giá KAMF', 'KAMF口コミ分析', 'KAMF 評論分析');
    let inner = '';
    {
      const d = data;
      const summary = String(d.reviewSummary || d.review_summary || d.kamf_review_summary || '').trim();
      const groups = dfDtReviewGroups(d);
      const kws = dfDtReviewKws(d);
      let menus = [];
      try { menus = (d.platforms && d.platforms.naver && Array.isArray(d.platforms.naver.menus)) ? d.platforms.naver.menus : []; } catch (e) { menus = []; }
      menus = menus.filter(function (m) { return m && m.label; }).slice(0, 5);
      let snips = d.reviewSnippets || d.review_snippets || [];
      if (typeof snips === 'string') { try { snips = JSON.parse(snips); } catch (e) { snips = []; } }
      if (!Array.isArray(snips)) snips = [];
      if (summary) inner += '<p class="df-dt-rev-sum">' + esc(summary) + '</p>';
      if (groups.length) {
        inner += '<div class="df-dt-rev-groups">' + groups.map(function (g) {
          return '<div class="df-dt-rev-g"><span class="df-dt-rev-gk">' + esc(g.title) + '</span>' +
            g.items.map(function (t) { return '<span class="df-dt-rev-kw">' + esc(t) + '</span>'; }).join('') + '</div>';
        }).join('') + '</div>';
      }
      if (kws.length) {
        const srcSet = [];
        kws.forEach(function (t) { t.src.forEach(function (k) { if (srcSet.indexOf(k) < 0) srcSet.push(k); }); });
        const oneSrc = (srcSet.length === 1) ? dfDtSrcName(srcSet[0]) : '';
        inner += '<p class="df-dt-rev-k">' + L5('리뷰 키워드', 'Review keywords', 'Từ khoá đánh giá', '口コミキーワード', '評論關鍵字') + (oneSrc ? ' · ' + oneSrc : '') + '</p>' +
          '<div class="df-dt-rev-kws">' + kws.map(function (t) {
            return '<span class="df-dt-rev-kw">' + esc(t.label) +
              (t.count > 0 ? ' <b>' + Number(t.count).toLocaleString() + '</b>' : '') +
              ((!oneSrc && t.src.length) ? '<i>' + esc(t.src.map(dfDtSrcName).join('·')) + '</i>' : '') +
              '</span>';
          }).join('') + '</div>';
      }
      if (menus.length) {
        inner += '<p class="df-dt-rev-k">' + L5('많이 언급된 메뉴', 'Most-mentioned menu', 'Món được nhắc nhiều', 'よく言及されるメニュー', '最常被提及的菜單') + '</p>' +
          '<div class="df-dt-rev-kws">' + menus.map(function (m) {
            return '<span class="df-dt-rev-kw">' + esc(m.label) + (m.count ? ' <b>' + Number(m.count).toLocaleString() + '</b>' : '') + '</span>';
          }).join('') + '</div>';
      }
      const rows = [];
      for (let i = 0; i < snips.length && rows.length < 5; i++) {
        const s = snips[i];
        const txt = (typeof s === 'string') ? s : ((s && (s.text || s.quote)) || '');
        if (!txt) continue;
        const who = (s && s.platform) ? dfDtSrcName(String(s.platform).toLowerCase()) : '';
        rows.push('<li><q>' + esc(String(txt)) + '</q>' + (who ? '<span>' + esc(who) + '</span>' : '') + '</li>');
      }
      if (rows.length) inner += '<ul class="df-dt-rev-sn">' + rows.join('') + '</ul>';
      if (!inner) return '';
    }
    return '<section class="df-dt-rev" id="dfDtReview" aria-label="' + esc(lbl) + '">' +
      '<h3 class="df-dt-rev-h">' + esc(lbl) + '</h3>' + inner + '</section>';
  }
  function dfDtLiveHtml(it, data, failed) {
    const rec = dfDtRecHtml(it, data, failed);
    let rates = dfDtRatesHtml(it, data, failed);
    /* 2026-12-22 의장 제보(Opal Dental Clinic) — 값이 한 플랫폼(예: Google) 하나뿐이면
       「추천 점수(그 플랫폼 평점)」 카드와 「4대 평점 비교」 한 칸이 같은 ★숫자 박스를 두 번 보여 준다.
       평점 박스는 한 장만 남긴다 — 점수 카드를 두고, 한 칸짜리 평점 칸은 접는다. */
    if (rec && rates && rates.indexOf('is-one') >= 0) rates = '';
    return rec + rates + dfDtReviewHtml(it, data, failed);
  }

  /* 캄프 고유 기능 (하단) — 사장님 연결 매장은 예약·단골 쿠폰·손님 질문지·AI 상담이 열리고,
     미연결 매장은 해명문·회색 가짜 버튼 없이 안내 1줄 + «사장님이신가요? 무료 등록 →» 링크만. */
  function dfDtKamfHtml(it, linkedKey, consent) {
    const head = L5('KAMF에서 바로', 'Right on KAMF', 'Ngay trên KAMF', 'KAMFでそのまま', '在 KAMF 直接使用');
    const placeKey = dfPlaceKeyForLinked(linkedKey);
    if (linkedKey && placeKey) {
      const b = PLACE_DATA[placeKey] || {};
      const tok = b.qrToken || (b.qr && b.qr.token) || '';
      const couponHref = tok ? ('https://kamf.aidodo.kr/?qr=' + encodeURIComponent(tok)) : 'https://kamf.aidodo.kr/?wallet=1';
      const intakeHref = 'https://kamf.aidodo.kr/crm/?store=' + encodeURIComponent(placeKey) + '&lang=' + encodeURIComponent(lang || 'ko');
      return '<section class="df-dt-kamf" aria-label="' + esc(head) + '" data-owner-connected="1">' +
        '<p class="df-dt-kamf-h">' + esc(head) + '</p>' +
        '<div class="df-dt-kamf-acts">' +
          '<button type="button" class="df-dt-feat is-p" data-pstore="' + esc(placeKey) + '" data-ptab="reserve">📅 ' + L5('예약·문의', 'Booking · enquiry', 'Đặt chỗ · liên hệ', '予約・問い合わせ', '訂位 · 詢問') + '</button>' +
          '<a class="df-dt-feat" href="' + esc(couponHref) + '" target="_blank" rel="noopener">🎟️ ' + L5('단골 쿠폰 받기', 'Regular coupon', 'Mã khách quen', '常連クーポン', '常客優惠券') + '</a>' +
          '<a class="df-dt-feat" href="' + esc(intakeHref) + '" target="_blank" rel="noopener">📝 ' + L5('손님 질문지', 'Guest questions', 'Câu hỏi cho khách', 'お客様への質問', '客人問題') + '</a>' +
          '<button type="button" class="df-dt-feat" data-pstore="' + esc(placeKey) + '">🤖 ' + L5('AI 상담', 'Ask AI', 'Hỏi AI', 'AI相談', 'AI 諮詢') + '</button>' +
        '</div>' +
      '</section>';
    }
    /* 2026-12-25 — DB 등록·연결 매장(kamf_stores / kamf_consents active · indeco-design 등):
       별도 매장 페이지(PLACE_DATA)가 없어도 견적·문의 요청 · 예약 요청 버튼을 실제로 연다.
       누르면 견적 전용 입력 모달 → POST /v1/kamf/quote-requests (접수번호 KMQ-… · 회신은 사장님(사람)). */
    if (linkedKey) {
      return '<section class="df-dt-kamf" aria-label="' + esc(head) + '" data-owner-connected="1">' +
        '<p class="df-dt-kamf-h">' + esc(head) + '</p>' +
        '<div class="df-dt-kamf-acts">' +
          '<button type="button" class="df-dt-feat is-p" data-dtquote="quote">🧾 ' + L5('견적·문의 요청', 'Quote · enquiry request', 'Yêu cầu báo giá · hỏi đáp', '見積・問い合わせ依頼', '報價 · 詢問請求') + '</button>' +
          '<button type="button" class="df-dt-feat" data-dtbook="booking">📅 ' + L5('예약 요청', 'Booking request', 'Yêu cầu đặt chỗ', '予約リクエスト', '預約請求') + '</button>' +
        '</div>' +
        '<p class="df-dt-kamf-sub">' + L5('접수는 요청일 뿐 · 견적 회신은 사장님(사람) 확인 후', 'A request only · the store owner (a person) replies', 'Chỉ là yêu cầu · chủ quán (người) phản hồi', '受付は依頼のみ・見積回答はオーナー（人）の確認後', '僅為請求 · 報價回覆由老闆（人工）確認後') + '</p>' +
      '</section>';
    }
    /* 2026-12-22 — 사장님 미연결(미동의) 매장은 "예약 가능"처럼 읽히지 않게 정직하게 표시한다.
       공개 기본 정보(상호·주소·업종)만 안내하고, 메뉴·가격·예약·쿠폰은 사장님 연결 후에 열린다. */
    return '<section class="df-dt-kamf is-soon" data-owner-connected="0">' +
      '<p class="df-dt-kamf-soon">' + L5('사장님 연결 전 · 공식 지도/정보만 안내', 'Owner not connected · official map/info only', 'Chủ quán chưa kết nối · chỉ thông tin/bản đồ chính thức', 'オーナー未連携・公式マップ／情報のみ案内', '老闆尚未連結 · 只提供官方地圖／資訊') + '</p>' +
      '<p class="df-dt-kamf-sub">' + L5('예약·쿠폰·메뉴는 사장님 연결 후 열립니다', 'Booking, coupons and the menu open after the owner connects', 'Đặt chỗ, mã và thực đơn mở sau khi chủ quán kết nối', '予約・クーポン・メニューはオーナー連携後に開きます', '訂位、優惠券與菜單於老闆連結後開放') + '</p>' +
      '<a class="df-dt-ownerline" href="' + esc(consent) + '" target="_blank" rel="noopener noreferrer">' + L5('이 매장 사장님이신가요? 무료 등록 →', 'Do you own this store? List it free →', 'Bạn là chủ quán? Đăng ký miễn phí →', 'この店舗のオーナーですか？無料登録 →', '您是這家店老闆？免費登錄 →') + '</a>' +
    '</section>';
  }

  /* ── KAMF 견적·문의 요청 모달 (2026-12-25) ─────────────────────────────────
     DB 등록·연결 매장(kamf_stores / kamf_consents active · indeco-design 등) 상세 시트의
     「견적·문의 요청」 · 「예약 요청」 버튼 → 견적 전용 폼(고객명·연락처·주소/평형·희망 일정·예산 범위·공정 체크·본문 최대 8,000자).
     POST /v1/kamf/quote-requests (공개·무토큰) → 접수번호 KMQ-YYYYMMDD-XXXX
     → GET /v1/kamf/quote-requests/:code 로 상태·사장님 회신(owner_reply) 확인. */
  const QUOTE_PROCESS_OPTIONS = ['철거', '설계', '전기', '조명', '목공', '도배', '도장', '타일', '바닥', '주방', '욕실', '창호', '도어', '필름', '기타'];
  const QUOTE_STORE_KEY = 'kamf.quotes.v1';
  /* 2026-12-25 — 견적형 TOP 5 업종 템플릿(기획미 전략서 §2). 30초 6문항 → 기존 payload 필드만 재사용:
     칩 → process_tags · 면적 → area_pyeong · 시기 → preferred_date · 예산 → budget_range · 요약 → details (신규 필드 0). */
  const QUOTE_TPL = {
    construction_interior: { label: '인테리어·시공', labelEn: 'Interior & construction' },
    epoxy_waterproof: {
      label: '에폭시·방수', labelEn: 'Epoxy · waterproofing',
      topGuard: '평당 단가는 두께·바탕 상태·포함 공정에 따라 2~5배 차이납니다. 아래는 공개 가격표 기준 참고 범위이고 확정 견적이 아닙니다.',
      footerGuard: "'평생 방수 보장'·'최저가' 문구는 쓰지 않습니다. 방수 재발 시 하자보증 기간·범위를 견적서에 적어 주세요.",
      questions: [
        { id: 'space', no: 1, kind: 'tags', short: '공간', q: '어느 공간인가요?', qEn: 'Which space?', options: [['공장·창고', 'Factory / warehouse'], ['상가·매장', 'Shop / store'], ['주차장', 'Parking lot'], ['옥상·지붕', 'Rooftop / roof'], ['외벽 도장', 'Exterior wall'], ['기타', 'Other']] },
        { id: 'pyeong', no: 2, kind: 'pyeong', short: '면적', q: '면적은 몇 평인가요?', qEn: 'Area (pyeong)', ph: '예: 30 (모르면 비워 두세요)', phEn: 'e.g. 30 (leave blank if unknown)' },
        { id: 'state', no: 3, kind: 'tags', short: '상태', q: '바닥·벽 상태는요?', qEn: 'Surface condition', guard: '바탕 보수(균열·유성오염 제거)를 빼고 낮춘 견적은 뒤에 추가비가 붙습니다 — 포함 여부를 확인하세요.', guardEn: 'A quote that omits surface repair (cracks, oil removal) gets add-ons later — check what is included.', options: [['깨끗함', 'Clean'], ['균열·파손', 'Cracks / damage'], ['유성오염·기름기', 'Oil stains'], ['물기·누수', 'Moisture / leak'], ['모름', 'Unknown']] },
        { id: 'method', no: 4, kind: 'tags', short: '공법', q: '어떤 공법을 원하나요?', qEn: 'Method', guard: '부가세 별도·최소 면적(예: 100평~) 조건을 확인하세요.', guardEn: 'Check VAT (excluded) and minimum-area conditions (e.g. 100 pyeong+).', options: [['에폭시 코팅(얇게)', 'Epoxy coating (thin)'], ['라이닝(두껍게)', 'Lining (thick)'], ['우레탄 방수', 'Urethane waterproofing'], ['외벽 도장', 'Exterior coating'], ['모름·추천', 'Not sure / recommend']] },
        { id: 'forklift', no: 5, kind: 'tags', short: '지게차', q: '지게차·중장비가 드나드나요?', qEn: 'Forklift / heavy equipment?', options: [['있음', 'Yes'], ['없음', 'No']] },
        { id: 'when', no: 6, kind: 'date', short: '시기', q: '언제 시공하시나요?', qEn: 'When?', options: [['지금', 'Now'], ['2주 내', 'Within 2 weeks'], ['1개월 내', 'Within a month'], ['미정', 'Undecided']] },
      ],
    },
    landscaping: {
      label: '조경·정원', labelEn: 'Landscaping · garden',
      topGuard: '같은 평수도 토양·경사·수목 수형·자재 등급에 따라 2~3배 차이 납니다 — 답사 전 금액은 참고 범위입니다.',
      footerGuard: "활착 100% 보장하지 않습니다 — 하자보증 기간·범위를 확인하세요. 수목은 수종·수령·수형을 적습니다. '최저가' 문구는 쓰지 않습니다.",
      questions: [
        { id: 'place', no: 1, kind: 'tags', short: '유형', q: '어디에 무엇을 만드나요?', qEn: 'Where and what?', options: [['마당·정원', 'Garden / yard'], ['카페·상가 정원', 'Cafe / shop garden'], ['옥상정원', 'Rooftop garden'], ['데크·파고라', 'Deck / pergola'], ['잔디·석축·포장', 'Lawn / stone wall / paving'], ['전정·관리', 'Pruning / maintenance']] },
        { id: 'pyeong', no: 2, kind: 'pyeong', short: '면적', q: '면적은 몇 평인가요?', qEn: 'Area (pyeong)', ph: '예: 30 (모르면 비워 두세요)', phEn: 'e.g. 30 (leave blank if unknown)' },
        { id: 'style', no: 3, kind: 'tags', short: '자재', q: '원하는 스타일·자재는요?', qEn: 'Style / materials', guard: '면적만으로는 정해지지 않습니다 — 답사 때 확인할 항목(토양·경사·수목·조명·배수)을 함께 안내드립니다.', guardEn: 'Area alone does not decide it — a site visit checks soil, slope, trees, lighting and drainage.', options: [['자연석·석재', 'Natural stone'], ['잔디 중심', 'Lawn-focused'], ['목재 데크', 'Timber deck'], ['수목·소나무 중심', 'Trees / pine'], ['잔디만', 'Lawn only'], ['모름·상담', 'Not sure / consult']] },
        { id: 'budget', no: 4, kind: 'budget', short: '예산', q: '예산 범위는요?', qEn: 'Budget range', options: [['500만 미만', 'Under KRW 5M'], ['500~1,000만', 'KRW 5M–10M'], ['1,000~2,000만', 'KRW 10M–20M'], ['2,000만 이상', 'KRW 20M+'], ['미정', 'Undecided']] },
        { id: 'when', no: 5, kind: 'date', short: '시기', q: '언제 하실 예정인가요?', qEn: 'When?', guard: '이식 적기는 3~4월·9~10월입니다. 지금 심어도 되는지 먼저 확인하세요.', guardEn: 'The planting season is March–April and September–October; check before planting now.', options: [['지금 가능', 'Now'], ['봄(3~4월)', 'Spring (Mar–Apr)'], ['가을(9~10월)', 'Autumn (Sep–Oct)'], ['미정', 'Undecided']] },
        { id: 'region', no: 6, kind: 'address', short: '지역', q: '지역 (선택)', qEn: 'Area (optional)', ph: '예: 전북 익산시 (사진은 사장님 회신 시 요청)', phEn: 'e.g. Iksan, Jeonbuk (photos on request)' },
      ],
    },
    commercial_kitchen_duct: {
      label: '주방·덕트', labelEn: 'Kitchen · duct',
      topGuard: '화구 수·층·배기 경로·급기 여부로 금액이 달라집니다 — 아래는 공개 자료 기준 참고 범위입니다.',
      footerGuard: "도시가스 공사는 별도 자격자(가스사업자)가 시공합니다. '냄새 완전 제거 보장' 문구는 쓰지 않습니다. 기존 후드·덕트·송풍기를 재사용할 수 있는지 현장 확인이 필요합니다.",
      questions: [
        { id: 'shop', no: 1, kind: 'tags', short: '매장', q: '어떤 매장인가요?', qEn: 'Store type', options: [['한식·고깃집', 'Korean / BBQ'], ['중식', 'Chinese'], ['카페·베이커리', 'Cafe / bakery'], ['일반 식당·분식', 'General restaurant'], ['기타', 'Other']] },
        { id: 'pyeong', no: 2, kind: 'pyeong', short: '평수', q: '매장 평수는요?', qEn: 'Store size (pyeong)', ph: '예: 25 (모르면 비워 두세요)', phEn: 'e.g. 25 (leave blank if unknown)' },
        { id: 'burners', no: 3, kind: 'tags', short: '화구', q: '화구 수(버너·그릴)는요?', qEn: 'Burners', options: [['1~2', '1–2'], ['3~4', '3–4'], ['5~6', '5–6'], ['7 이상', '7+'], ['모름', 'Unknown']] },
        { id: 'floor', no: 4, kind: 'tags', short: '층·경로', q: '몇 층이고 배기 경로는요?', qEn: 'Floor / exhaust route', options: [['1층', '1st floor'], ['2~3층', '2–3F'], ['4층 이상', '4F+'], ['옥상까지 바로', 'Direct to roof'], ['모름', 'Unknown']] },
        { id: 'status', no: 5, kind: 'tags', short: '상태', q: '지금 상태는요?', qEn: 'Current status', guard: '배기만 키우면 급기 부족으로 더 안 빠집니다 — 급기·배기 균형을 먼저 확인하세요.', guardEn: 'Enlarging exhaust without fresh-air supply makes it worse — check balance first.', options: [['신규 설치', 'New install'], ['후드만 있음', 'Hood only'], ['덕트·송풍기 교체', 'Replace duct / fan'], ['연기가 안 빠져 진단', 'Smoke diagnosis']] },
        { id: 'open', no: 6, kind: 'dateinput', short: '개업일', q: '개업일은 언제인가요? (선택)', qEn: 'Opening date (optional)', ph: '예: 2026-12-29 (모르면 비움)', phEn: 'e.g. 2026-12-29 (optional)' },
      ],
    },
    signage: {
      label: '간판·사인', labelEn: 'Signage',
      topGuard: '허가·신고 판정은 면적·높이·층수·지자체 조례에 따라 다릅니다 — 최종 확인은 관할 구청.',
      footerGuard: "'허가 보장' 문구는 쓰지 않습니다. 허가·신고 누락 시 이행강제금(500만 원 이하) 대상입니다. 구형 전광판(화면·글자 변환)은 불법일 수 있습니다. 옥상·외벽 고정 후 누수·탈락 하자 범위를 확인하세요.",
      questions: [
        { id: 'shopname', no: 1, kind: 'text', short: '상호·업종', q: '상호·업종은요?', qEn: 'Business name / type', ph: '예: 한빛카페 / 카페', phEn: 'e.g. Hanbit Cafe / cafe' },
        { id: 'loc', no: 2, kind: 'tags', short: '위치', q: '어디에 설치하나요?', qEn: 'Location', options: [['1층 벽면', '1F wall'], ['2층 이상 벽면', '2F+ wall'], ['돌출', 'Projecting'], ['옥상', 'Rooftop'], ['실내·입간판', 'Indoor / standing'], ['철거만', 'Removal only']] },
        { id: 'size', no: 3, kind: 'size', short: '크기', q: '크기(가로×세로, mm)는요?', qEn: 'Size (W×H, mm)' },
        { id: 'type', no: 4, kind: 'tags', short: '종류', q: '어떤 종류를 원하나요?', qEn: 'Sign type', guard: "8줄 중 빠진 줄이 없는지 확인하세요 — 조명·설치·철거·허가 대행이 빠진 '일식' 견적을 주의하세요.", guardEn: 'Check the 8 lines — beware of quotes missing lighting, install, removal or permit agency.', options: [['채널(입체)', 'Channel (3D)'], ['스카시', 'Scasi'], ['아크릴', 'Acrylic'], ['플렉스', 'Flex'], ['LED 전광판', 'LED display'], ['현판', 'Plaque'], ['모름', 'Unknown']] },
        { id: 'light', no: 5, kind: 'tags', short: '조명', q: '조명은요?', qEn: 'Lighting', options: [['필요(앞면)', 'Front lit'], ['LED', 'LED'], ['야간 안 켬', 'Not lit'], ['모름', 'Unknown']] },
        { id: 'open', no: 6, kind: 'dateinput', short: '개업일', q: '개업일은 언제인가요? (선택)', qEn: 'Opening date (optional)', ph: '예: 2026-12-29 — 허가 14일+ 역산', phEn: 'e.g. 2026-12-29 — permit 14 days+' },
      ],
    },
    solar_install: {
      label: '태양광', labelEn: 'Solar',
      topGuard: "'무료 설치'·'수익 보장'·'정부 지정' 문구는 쓰지 않습니다.",
      footerGuard: '계약 전 전기공사업 등록 업체인지, 표준 설치계약서인지 확인하세요. 계약서 서명 전 대출을 요구하면 멈추세요. 3~4곳 이상 비교하세요 — 번호 비공개 비교견적으로 조건을 같게 맞춥니다.',
      questions: [
        { id: 'building', no: 1, kind: 'tags', short: '건물', q: '어떤 건물인가요?', qEn: 'Building type', options: [['단독주택', 'Detached house'], ['상가·공장', 'Shop / factory'], ['공동주택·기타', 'Multi-family / other']] },
        { id: 'bill', no: 2, kind: 'number', short: '월 전기요금', q: '월 평균 전기요금(원)은요? (선택)', qEn: 'Average monthly electricity bill (KRW)', ph: '예: 80000 (요금만 알려 주셔도 됩니다)', phEn: 'e.g. 80000' },
        { id: 'roof', no: 3, kind: 'tags', short: '지붕', q: '지붕 유형·방향은요?', qEn: 'Roof type / direction', options: [['남향 금속지붕', 'South metal roof'], ['남향 기와·슬레이트', 'South tile / slate'], ['평지·옥상', 'Flat / rooftop'], ['모름', 'Unknown']] },
        { id: 'capacity', no: 4, kind: 'tags', short: '용량', q: '희망 용량은요?', qEn: 'Desired capacity', options: [['2~3kW', '2–3 kW'], ['5~10kW', '5–10 kW'], ['20kW 이상', '20 kW+'], ['모름·추천', 'Not sure / recommend']] },
        { id: 'subsidy', no: 5, kind: 'tags', short: '보조금', q: '주택지원사업 보조금을 원하시나요?', qEn: 'Subsidy wanted?', guard: '보조금은 연도·지자체·예산에 따라 다릅니다(2025 공고 기준).', guardEn: 'Subsidies vary by year, district and budget (2025 notice).', options: [['예', 'Yes'], ['아니오', 'No'], ['모름', 'Unknown']] },
        { id: 'when', no: 6, kind: 'date', short: '시기', q: '언제 설치하시나요?', qEn: 'When?', options: [['지금', 'Now'], ['1~3개월 내', 'Within 1–3 months'], ['미정', 'Undecided']] },
      ],
    },
    general: { label: '일반', labelEn: 'General' },
  };
  const QUOTE_TPL_KEYS = ['construction_interior', 'epoxy_waterproof', 'landscaping', 'commercial_kitchen_duct', 'signage', 'solar_install', 'general'];
  let dfQuote = { open: false, type: 'quote', template: 'general', storeKey: '', storeName: '', category: '', address: '', code: '', data: null, busy: false, keep: null };

  function dfQuoteTplFor(category, name) {
    const blob = [category || '', name || ''].join(' ');
    if (/에폭시|우레탄|라이닝|외벽\s*도장|바닥\s*도장|바닥\s*코팅|바닥\s*보수|주차장\s*(바닥|도장)|옥상\s*방수|지붕\s*방수|방수\s*(공사|시공|도장|공법)|(공장|창고|상가|주차장|옥상|지붕|외벽)\s*방수|습식\s*방수|도장\s*방수/.test(blob)) return 'epoxy_waterproof';
    if (/조경|정원\s*(업|조성|공사|시공|설계|관리|디자인|전문)|(마당|카페|상가)\s*정원|옥상\s*정원|옥상정원|데크|파고라|석축|잔디|수목|전정|가드닝|landscap|garden|deck/i.test(blob)) return 'landscaping';
    if (/덕트|닥트|후드|배기\s*(덕트|설비|경로|후드)|환기\s*(설비|시공|공사|덕트)|주방\s*(설비|덕트|환기\s*설비|후드|전문)|상업\s*주방|주방설비/.test(blob)) return 'commercial_kitchen_duct';
    if (/간판|사인물|사인\s*(제작|시공)|옥외광고|채널\s*(간판|사인)|스카시|아크릴\s*(간판|사인)|전광판|플렉스\s*(간판|사인)|현판|돌출\s*(간판|사인)|입간판/.test(blob)) return 'signage';
    if (/태양광|솔라|solar|주택지원사업/i.test(blob)) return 'solar_install';
    if (/인테리어|시공|리모델링|리폼|도배|장판|타일|목공|설비|샷시|창호|페인트|필름|도장|주방|욕실|중문/.test(blob)) return 'construction_interior';
    return 'general';
  }
  function dfQuoteFieldValue(f, sel) {
    const el = f ? f.querySelector(sel) : null;
    return el ? String(el.value || '') : '';
  }
  function dfQuoteRecent() {
    try { const a = JSON.parse(localStorage.getItem(QUOTE_STORE_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function dfQuoteRemember(code) {
    if (!code) return;
    try {
      const list = dfQuoteRecent().filter(function (x) { return x && x.receipt !== code; });
      list.unshift({ receipt: code, store: dfQuote.storeName, at: new Date().toISOString() });
      localStorage.setItem(QUOTE_STORE_KEY, JSON.stringify(list.slice(0, 10)));
    } catch (e) {}
  }
  function dfQuoteTypeBtn(k, icon, ko, en, vi, ja, zh) {
    const on = dfQuote.type === k;
    return '<button type="button" class="qm-type' + (on ? ' is-on' : '') + '" data-qttype="' + k + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + icon + ' ' + L5(ko, en, vi, ja, zh) + '</button>';
  }
  function dfQuoteTplChipsHtml() {
    return '<div class="qm-tpls" role="group" aria-label="' + esc(L5('업종별 견적 질문', 'Industry quote template', 'Mẫu báo giá theo ngành', '業種別見積テンプレート', '行業報價範本')) + '">' +
      '<span class="qm-tpls-k">' + L5('업종별 질문', 'Industry template', 'Mẫu theo ngành', '業種別', '行業範本') + '</span>' +
      QUOTE_TPL_KEYS.map(function (k) {
        const t = QUOTE_TPL[k] || { label: k, labelEn: k };
        const on = dfQuote.template === k;
        return '<button type="button" class="qm-tpl' + (on ? ' is-on' : '') + '" data-qttpl="' + k + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(L5(t.label, t.labelEn, t.label, t.label, t.label)) + '</button>';
      }).join('') +
    '</div>';
  }
  function dfQuoteQuestionHtml(qq, keep) {
    const ans = (keep && keep.answers && keep.answers[qq.id]) || '';
    let inner = '';
    if (qq.kind === 'tags' || qq.kind === 'budget' || qq.kind === 'date') {
      inner = '<div class="qm-chips">' + qq.options.map(function (o) {
        const v = o[0], en = o[1] || v;
        const chk = ans === v ? ' checked' : '';
        return '<label class="qm-chip"><input type="checkbox" name="q_' + qq.id + '" value="' + esc(v) + '"' + chk + ' data-qsingle="1"><span>' + esc(L5(v, en, v, v, v)) + '</span></label>';
      }).join('') + '</div>';
    } else if (qq.kind === 'pyeong') {
      inner = '<input type="text" name="pyeong" maxlength="20" inputmode="decimal" value="' + esc((keep && keep.pyeong) || '') + '" placeholder="' + esc(L5(qq.ph, qq.phEn, qq.ph, qq.ph, qq.ph)) + '">';
    } else if (qq.kind === 'dateinput') {
      inner = '<input type="text" name="date" maxlength="80" value="' + esc((keep && keep.date) || '') + '" placeholder="' + esc(L5(qq.ph, qq.phEn, qq.ph, qq.ph, qq.ph)) + '">';
    } else if (qq.kind === 'size') {
      inner = '<div class="qm-size">' +
        '<input type="number" name="sizeW" inputmode="numeric" min="0" max="99999" placeholder="' + esc(L5('가로 mm', 'W mm', 'Rộng mm', '横 mm', '寬 mm')) + '" value="' + esc((keep && keep.sizeW) || '') + '">' +
        '<span>×</span>' +
        '<input type="number" name="sizeH" inputmode="numeric" min="0" max="99999" placeholder="' + esc(L5('세로 mm', 'H mm', 'Cao mm', '縦 mm', '高 mm')) + '" value="' + esc((keep && keep.sizeH) || '') + '">' +
        '</div><p class="qm-q-hint">' + L5('모르면 비워 두세요 — 크기 “모름”으로 상담 접수됩니다.', 'Leave blank if unknown — the request is taken as “size unknown”.', 'Để trống nếu không rõ.', '不明なら空欄で。', '不知道可留空。') + '</p>';
    } else if (qq.kind === 'text' || qq.kind === 'number') {
      inner = '<input type="' + (qq.kind === 'number' ? 'number' : 'text') + '" name="' + qq.id + '" maxlength="200" value="' + esc((keep && keep.qtext && keep.qtext[qq.id]) || '') + '" placeholder="' + esc(L5(qq.ph, qq.phEn, qq.ph, qq.ph, qq.ph)) + '">';
    } else if (qq.kind === 'address') {
      inner = '<input type="text" name="address" maxlength="200" value="' + esc((keep && keep.address) || dfQuote.address || '') + '" placeholder="' + esc(L5(qq.ph, qq.phEn, qq.ph, qq.ph, qq.ph)) + '">';
    }
    return '<div class="qm-q" data-qid="' + qq.id + '">' +
      '<p class="qm-q-h"><span class="qm-q-n">' + qq.no + '</span>' + esc(L5(qq.q, qq.qEn, qq.q, qq.q, qq.q)) + '</p>' +
      (qq.guard ? '<p class="qm-guard">' + esc(L5(qq.guard, qq.guardEn || qq.guard, qq.guard, qq.guard, qq.guard)) + '</p>' : '') +
      inner +
    '</div>';
  }
  function dfQuoteSummaryText() {
    const t = QUOTE_TPL[dfQuote.template];
    const form = document.getElementById('dfQuoteForm');
    if (!t || !t.questions || dfQuote.type !== 'quote' || !form) return '';
    const parts = [];
    t.questions.forEach(function (qq) {
      let v = '';
      if (qq.kind === 'tags' || qq.kind === 'budget' || qq.kind === 'date') {
        const c = form.querySelector('input[name="q_' + qq.id + '"]:checked');
        if (c) v = c.value;
      } else if (qq.kind === 'pyeong') {
        v = dfQuoteFieldValue(form, 'input[name="pyeong"]').trim();
        if (v) v = v.replace(/평\s*$/, '') + '평';
      } else if (qq.kind === 'dateinput') {
        v = dfQuoteFieldValue(form, 'input[name="date"]').trim();
      } else if (qq.kind === 'size') {
        const w = parseFloat(dfQuoteFieldValue(form, 'input[name="sizeW"]'));
        const h = parseFloat(dfQuoteFieldValue(form, 'input[name="sizeH"]'));
        if (w > 0 && h > 0) {
          const sqm = Math.round((w / 1000) * (h / 1000) * 100) / 100;
          v = Math.round(w) + '×' + Math.round(h) + 'mm (' + sqm + '㎡)';
        }
      } else if (qq.kind === 'text' || qq.kind === 'number' || qq.kind === 'address') {
        const nm = qq.kind === 'address' ? 'address' : qq.id;
        v = dfQuoteFieldValue(form, 'input[name="' + nm + '"]').trim();
        if (v && qq.kind === 'number') v = v + '원';
      }
      if (v) parts.push(qq.short + ': ' + v);
    });
    const hasBudgetQ = t.questions.some(function (x) { return x.kind === 'budget'; });
    if (!hasBudgetQ) {
      const b = dfQuoteFieldValue(form, 'input[name="budget"]').trim();
      if (b) parts.push('예산: ' + b);
    }
    return parts.length ? '[' + t.label + '] ' + parts.join(' · ') : '';
  }
  function dfQuoteUpdateSummary() {
    const el = document.getElementById('dfqSummary');
    if (!el) return;
    const s = dfQuoteSummaryText();
    el.textContent = s || L5('위 질문에 답하면 접수 요약이 여기에 표시됩니다.', 'Answer the questions and a summary appears here.', 'Trả lời các câu hỏi để xem tóm tắt.', '質問に答えると受付要約がここに表示されます。', '回答問題後，受理摘要會顯示在此。');
    el.classList.toggle('is-empty', !s);
  }
  function dfQuoteCapture() {
    const f = document.getElementById('dfQuoteForm');
    if (!f) return;
    const keep = (dfQuote.keep && typeof dfQuote.keep === 'object') ? dfQuote.keep : {};
    const tpl = QUOTE_TPL[dfQuote.template];
    if (tpl && tpl.questions) {
      const answers = Object.assign({}, keep.answers || {});
      tpl.questions.forEach(function (qq) {
        delete answers[qq.id];
        if (qq.kind === 'tags' || qq.kind === 'budget' || qq.kind === 'date') {
          const c = f.querySelector('input[name="q_' + qq.id + '"]:checked');
          if (c) answers[qq.id] = c.value;
        }
      });
      keep.answers = answers;
      keep.qtext = keep.qtext || {};
      ['shopname', 'bill'].forEach(function (id) { const el = f.querySelector('input[name="' + id + '"]'); if (el) keep.qtext[id] = el.value; });
    }
    keep.name = dfQuoteFieldValue(f, 'input[name="name"]');
    keep.contact = dfQuoteFieldValue(f, 'input[name="contact"]');
    keep.address = dfQuoteFieldValue(f, 'input[name="address"]');
    keep.pyeong = dfQuoteFieldValue(f, 'input[name="pyeong"]');
    keep.date = dfQuoteFieldValue(f, 'input[name="date"]');
    keep.budget = dfQuoteFieldValue(f, 'input[name="budget"]');
    keep.message = dfQuoteFieldValue(f, 'textarea[name="message"]');
    keep.sizeW = dfQuoteFieldValue(f, 'input[name="sizeW"]');
    keep.sizeH = dfQuoteFieldValue(f, 'input[name="sizeH"]');
    keep.process = Array.prototype.map.call(f.querySelectorAll('input[name="process"]:checked'), function (c) { return c.value; });
    dfQuote.keep = keep;
  }
  function dfQuoteFormHtml() {
    const q = dfQuote;
    const keep = q.keep || {};
    const tpl = QUOTE_TPL[q.template] || null;
    const top5 = (q.type === 'quote' && tpl && tpl.questions) ? tpl : null;
    const addr = keep.address || q.address || '';
    const recent = dfQuoteRecent().filter(function (r) { return r && r.receipt; }).slice(0, 3);
    const recentHtml = recent.length
      ? '<p class="qm-recent">' + L5('최근 접수: ', 'Recent receipts: ', 'Tiếp nhận gần đây: ', '最近の受付：', '最近受理：') +
        recent.map(function (r) { return '<button type="button" class="qm-recent-b" data-qtcheck="' + esc(r.receipt) + '">' + esc(r.receipt) + '</button>'; }).join(' ') + '</p>'
      : '';
    const legacyProcess = (keep.process || []);
    let fields = '';
    if (top5) {
      fields =
        '<p class="qm-topguard">' + esc(L5(top5.topGuard, top5.topGuard, top5.topGuard, top5.topGuard, top5.topGuard)) + '</p>' +
        top5.questions.map(function (qq) { return dfQuoteQuestionHtml(qq, keep); }).join('') +
        (!top5.questions.some(function (x) { return x.kind === 'budget'; })
          ? '<label class="pl-field wide">' + L5('예산 범위 (선택)', 'Budget range (optional)', 'Ngân sách (tuỳ chọn)', '予算範囲（任意）', '預算範圍（選填）') +
            '<input type="text" name="budget" maxlength="80" value="' + esc(keep.budget || '') + '" placeholder="' + esc(L5('예: 1,000만~2,000만 원', 'e.g. KRW 10M–20M', 'vd: 10–20 triệu KRW', '例：1,000万〜2,000万ウォン', '例：1,000萬~2,000萬韓元')) + '"></label>'
          : '') +
        (!top5.questions.some(function (x) { return x.kind === 'address'; })
          ? '<label class="pl-field wide">' + L5('주소·지역 (선택)', 'Address / area (optional)', 'Địa chỉ (tuỳ chọn)', '住所・地域（任意）', '地址・地區（選填）') +
            '<input type="text" name="address" maxlength="200" value="' + esc(addr) + '" placeholder="' + esc(L5('예: 전북 익산시 동서로61길 34', 'e.g. 34 Dongseo-ro 61-gil, Iksan', 'vd: 34 Dongseo-ro 61-gil, Iksan', '例：全北益山市東西路61ギル34', '例：全北益山市東西路61街 34')) + '"></label>'
          : '') +
        '<label class="pl-field wide">' + L5('추가 내용 (선택)', 'Extra details (optional)', 'Nội dung thêm (tuỳ chọn)', '追加内容（任意）', '補充內容（選填）') + ' <span class="qm-count" id="dfqCount">0 / 8,000</span>' +
          '<textarea name="message" rows="3" maxlength="8000" placeholder="' + esc(L5('비워 두어도 위 답변 요약으로 접수됩니다. 덧붙일 내용이 있으면 적어 주세요. (최대 8,000자)', 'Leave blank to send the answer summary above. Add anything else here. (up to 8,000 chars)', 'Có thể để trống — tóm tắt câu trả lời sẽ được gửi. (tối đa 8.000 ký tự)', '空欄でも上の回答要約で受付されます。追加があればご記入ください。（最大8,000字）', '可留空 — 以上回答摘要會送出。（最多 8,000 字）')) + '">' + esc(keep.message || '') + '</textarea></label>' +
        '<div class="qm-sumwrap"><p class="qm-sum-k">' + L5('접수 요약 (위 답변을 한 줄로)', 'Request summary (your answers, one line)', 'Tóm tắt yêu cầu', '受付要約（回答の一行）', '受理摘要（回答一行）') + '</p>' +
          '<p class="qm-sum is-empty" id="dfqSummary"></p></div>' +
        '<ul class="qm-footguard">' +
          '<li>' + esc(L5(top5.footerGuard, top5.footerGuard, top5.footerGuard, top5.footerGuard, top5.footerGuard)) + '</li>' +
          '<li>' + L5('“확정 견적 아님” — 공개 단가 기준 참고 범위이며 최종 견적은 사장님(사람) 회신입니다.', 'Not a confirmed quote — reference range from public unit rates; the store owner replies with the final quote.', 'Không phải báo giá chốt — khoảng tham chiếu; chủ quán sẽ phản hồi.', '確定見積ではありません — 公開単価の参考範囲で、最終見積はオーナーの回答です。', '非確定報價 — 為公開單價參考範圍，最終報價由老闆（人工）回覆。') + '</li>' +
        '</ul>';
    } else {
      fields =
        '<label class="pl-field wide">' + L5('주소 (선택)', 'Address (optional)', 'Địa chỉ (tuỳ chọn)', '住所（任意）', '地址（選填）') +
          '<input type="text" name="address" maxlength="200" value="' + esc(addr) + '" placeholder="' + esc(L5('예: 전북 익산시 동서로61길 34 202동 1205호', 'e.g. 34 Dongseo-ro 61-gil, Iksan', 'vd: 34 Dongseo-ro 61-gil, Iksan', '例：全北益山市東西路61ギル34', '例：全北益山市東西路61街 34')) + '"></label>' +
        '<label class="pl-field">' + L5('평형', 'Size (pyeong)', 'Diện tích (pyeong)', '坪数', '坪數') +
          '<input type="text" name="pyeong" maxlength="20" inputmode="decimal" value="' + esc(keep.pyeong || '') + '" placeholder="' + esc(L5('예: 30평', 'e.g. 30 pyeong', 'vd: 30 pyeong', '例：30坪', '例：30 坪')) + '"></label>' +
        '<label class="pl-field">' + L5('희망 일정', 'Preferred date', 'Lịch mong muốn', '希望日程', '希望日程') +
          '<input type="text" name="date" maxlength="80" value="' + esc(keep.date || '') + '" placeholder="' + esc(L5('예: 2026-12-29 오전', 'e.g. 2026-12-29 morning', 'vd: 2026-12-29 sáng', '例：2026-12-29 午前', '例：2026-12-29 上午')) + '"></label>' +
        '<label class="pl-field wide">' + L5('예산 범위 (선택)', 'Budget range (optional)', 'Ngân sách (tuỳ chọn)', '予算範囲（任意）', '預算範圍（選填）') +
          '<input type="text" name="budget" maxlength="80" value="' + esc(keep.budget || '') + '" placeholder="' + esc(L5('예: 3,000만~5,000만 원', 'e.g. KRW 30M–50M', 'vd: 30–50 triệu KRW', '例：3,000万〜5,000万ウォン', '例：3,000萬~5,000萬韓元')) + '"></label>' +
        '<div class="pl-field wide">' + L5('공정·항목 체크 (선택)', 'Work items (optional)', 'Hạng mục (tuỳ chọn)', '工事項目（任意）', '工程項目（選填）') +
          '<div class="qm-chips">' + QUOTE_PROCESS_OPTIONS.map(function (t) {
            return '<label class="qm-chip"><input type="checkbox" name="process" value="' + esc(t) + '"' + (legacyProcess.indexOf(t) >= 0 ? ' checked' : '') + '><span>' + esc(t) + '</span></label>';
          }).join('') + '</div></div>' +
        '<label class="pl-field wide">' + L5('요청 본문', 'Your request', 'Nội dung yêu cầu', 'ご依頼内容', '需求內容') + ' * <span class="qm-count" id="dfqCount">0 / 8,000</span>' +
          '<textarea name="message" rows="5" maxlength="8000" required placeholder="' + esc(L5('예: 거실·주방 리모델링 견적 부탁드립니다. 원하는 공정과 자재 등급, 확인이 필요한 점을 적어 주세요. (최대 8,000자)', 'e.g. Living room and kitchen remodelling — list the work, finish level and questions. (up to 8,000 chars)', 'vd: Cải tạo phòng khách và bếp — ghi công việc, mức vật liệu và câu hỏi. (tối đa 8.000 ký tự)', '例：リビング・キッチンのリフォーム見積。工事内容・仕上げの等級・確認したい点をご記入ください。（最大8,000字）', '例：客廳、廚房翻新報價。請寫下工程內容、材料等級與想確認的事項。（最多 8,000 字）')) + '">' + esc(keep.message || '') + '</textarea></label>';
    }
    return '<div class="qm-head">' +
        '<p class="qm-store"><b>' + esc(q.storeName) + '</b>' + (q.category ? '<span>' + esc(q.category) + '</span>' : '') + '</p>' +
        '<div class="qm-types" role="group" aria-label="' + esc(L5('요청 종류', 'Request type', 'Loại yêu cầu', '依頼の種類', '請求種類')) + '">' +
          dfQuoteTypeBtn('quote', '🧾', '견적 요청', 'Quote', 'Báo giá', '見積依頼', '報價請求') +
          dfQuoteTypeBtn('inquiry', '💬', '문의', 'Enquiry', 'Hỏi đáp', '問い合わせ', '詢問') +
          dfQuoteTypeBtn('booking', '📅', '예약·방문 요청', 'Booking · visit', 'Đặt chỗ · thăm', '予約・訪問', '預約 · 到訪') +
        '</div>' +
        '<p class="qm-lead">' + L5('접수는 요청일 뿐 확정이 아닙니다. 접수번호를 받고, 견적 회신은 사장님(사람) 확인 후 이 화면에서 확인하실 수 있습니다.', 'A request only — not a confirmation. You receive a receipt number and the store owner (a person) replies.', 'Chỉ là yêu cầu, không phải xác nhận. Bạn nhận mã tiếp nhận và chủ quán (người) sẽ phản hồi.', '受付は依頼のみで確定ではありません。受付番号をお渡しし、見積回答はオーナー（人）の確認後に確認できます。', '僅為請求，非確認。您會收到受理編號，報價由老闆（人工）確認後回覆。') + '</p>' +
        (q.type === 'quote' ? dfQuoteTplChipsHtml() : '') +
      '</div>' +
      '<form id="dfQuoteForm" class="pl-reqform qm-form" autocomplete="off" novalidate>' +
        '<label class="pl-field wide">' + L5('고객명', 'Name', 'Tên khách', 'お名前', '客戶名') + ' *' +
          '<input type="text" name="name" maxlength="60" required value="' + esc(keep.name || '') + '" placeholder="' + esc(L5('이름', 'Name', 'Tên', 'お名前', '姓名')) + '"></label>' +
        '<label class="pl-field wide">' + L5('연락처', 'Contact', 'Liên hệ', '連絡先', '聯絡方式') + ' *' +
          '<input type="tel" name="contact" maxlength="120" required value="' + esc(keep.contact || '') + '" placeholder="' + esc(L5('전화번호 또는 이메일 (마스킹본만 저장)', 'phone or email (masked only)', 'điện thoại hoặc email (chỉ lưu dạng ẩn)', '電話番号またはメール（マスクして保存）', '電話或電子郵件（僅儲存遮蔽版）')) + '"></label>' +
        fields +
        '<p class="qm-confirm">' + L5('이 요청은 견적 요청이며 계약이 아닙니다. 위 범위는 공개 단가 기준 참고값이고 확정 견적이 아닙니다. 연락처는 사장님이 회신을 승인할 때만 이 매장 1곳에 전달됩니다.', 'This is a quote request, not a contract. Any range is a reference based on public rates, not a confirmed quote. Your contact is shared only with this one store when the owner approves the reply.', 'Đây là yêu cầu báo giá, không phải hợp đồng. Khoảng giá chỉ là tham chiếu và không phải báo giá chốt.', 'これは見積依頼で契約ではありません。範囲は公開単価の参考値で確定見積ではありません。', '這是報價請求，非合約。範圍為公開單價參考值，非確定報價。') + '</p>' +
        '<div class="qm-submit-row">' +
          '<button type="submit" class="pl-btn p" id="dfQuoteSend">' + L5('견적 요청 접수', 'Send the quote request', 'Gửi yêu cầu báo giá', '見積依頼を送信', '送出報價請求') + '</button>' +
          '<button type="button" class="pl-btn" data-qtclose>' + L5('닫기', 'Close', 'Đóng', '閉じる', '關閉') + '</button>' +
        '</div>' +
      '</form>' +
      '<div id="dfQuoteOut" role="status" aria-live="polite"></div>' + recentHtml;
  }
  function dfQuoteBind() {
    const ta = document.querySelector('#dfQuoteForm textarea[name="message"]');
    const cnt = document.getElementById('dfqCount');
    if (ta && cnt) {
      const upd = function () { cnt.textContent = ta.value.length.toLocaleString() + ' / 8,000'; };
      ta.addEventListener('input', upd);
      upd();
    }
    const form = document.getElementById('dfQuoteForm');
    if (form) {
      form.addEventListener('change', function (e) {
        const t = e.target;
        if (t && t.type === 'checkbox' && t.name && t.name.indexOf('q_') === 0 && t.checked) {
          Array.prototype.forEach.call(form.querySelectorAll('input[name="' + t.name + '"]'), function (o) { if (o !== t) o.checked = false; });
        }
        dfQuoteUpdateSummary();
      });
      form.addEventListener('input', function () { dfQuoteUpdateSummary(); });
    }
    dfQuoteUpdateSummary();
    const btn = document.getElementById('dfQuoteSend');
    if (btn) {
      btn.textContent = dfQuote.type === 'booking'
        ? L5('예약 요청 접수', 'Send the booking request', 'Gửi yêu cầu đặt chỗ', '予約リクエストを送信', '送出預約請求')
        : dfQuote.type === 'inquiry'
          ? L5('문의 접수', 'Send the enquiry', 'Gửi câu hỏi', '問い合わせを送信', '送出詢問')
          : L5('견적 요청 접수', 'Send the quote request', 'Gửi yêu cầu báo giá', '見積依頼を送信', '送出報價請求');
    }
  }
  function dfQuotePaint(reset, noCapture) {
    if (reset) dfQuote.keep = null;
    else if (!noCapture) dfQuoteCapture();
    const body = document.getElementById('dfQuoteBody');
    if (!body) return;
    body.innerHTML = dfQuoteFormHtml();
    dfQuoteBind();
  }
  function dfQuoteOpen(type) {
    const it = dfDetail;
    if (!it) return;
    const cat = it.category || '';
    const nm = it.name || '';
    dfQuote = {
      open: true,
      type: (type === 'booking' ? 'booking' : (type === 'inquiry' ? 'inquiry' : 'quote')),
      template: dfQuoteTplFor(cat, nm),
      storeKey: String(it.store_key || it.storeKey || dfLinkedKeyFor(it) || ''),
      storeName: nm,
      category: cat,
      address: it.address || '',
      code: '', data: null, busy: false, keep: null
    };
    const title = document.getElementById('dfQuoteTitle');
    if (title) title.textContent = L5('견적·문의 요청', 'Quote · enquiry request', 'Yêu cầu báo giá · hỏi đáp', '見積・問い合わせ依頼', '報價 · 詢問請求');
    dfQuotePaint(true);
    openModal('dfQuoteModal');
    try { const f = document.querySelector('#dfQuoteForm input[name="name"]'); if (f) f.focus(); } catch (e) {}
  }
  function dfQuoteErr(code) {
    if (code === 'message_required') return L5('요청 내용을 입력해 주세요.', 'Please enter your request.', 'Vui lòng nhập nội dung yêu cầu.', 'ご依頼内容を入力してください。', '請輸入需求內容。');
    if (code === 'answers_required') return L5('위 질문 중 하나 이상 골라 주시거나 요청 내용을 적어 주세요.', 'Pick at least one answer above or write your request.', 'Chọn ít nhất một câu trả lời hoặc nhập nội dung.', '上の質問を1つ以上選ぶか、内容をご記入ください。', '請至少選擇一項或填寫需求內容。');
    if (code === 'message_too_long') return L5('요청 본문은 최대 8,000자까지 입력할 수 있습니다.', 'The request can be at most 8,000 characters.', 'Nội dung tối đa 8.000 ký tự.', 'ご依頼内容は最大8,000字です。', '需求內容最多 8,000 字。');
    if (code === 'customer_name_required') return L5('고객명을 입력해 주세요.', 'Please enter your name.', 'Vui lòng nhập tên.', 'お名前を入力してください。', '請輸入姓名。');
    if (code === 'contact_invalid') return L5('연락처(전화번호 또는 이메일)를 확인해 주세요.', 'Please check your phone number or email.', 'Vui lòng kiểm tra điện thoại hoặc email.', '電話番号またはメールアドレスをご確認ください。', '請確認電話或電子郵件。');
    if (code === 'store_not_consented') return L5('이 매장은 아직 온라인 접수가 열려 있지 않습니다. 매장에 직접 연락해 주세요.', 'Online requests are not open for this store yet. Please contact the store.', 'Quán chưa mở tiếp nhận trực tuyến. Vui lòng liên hệ quán.', 'この店舗はまだオンライン受付を開いていません。店舗へご連絡ください。', '此店家尚未開放線上受理，請直接聯絡店家。');
    if (code === 'rate_limited') return L5('요청이 너무 많습니다. 잠시 뒤 다시 시도해 주세요.', 'Too many requests; try again later.', 'Quá nhiều yêu cầu, thử lại sau.', 'リクエストが多すぎます。しばらくしてから再度お試しください。', '請求過多，請稍後再試。');
    return L5('접수하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'Could not send the request. Please try again.', 'Không gửi được yêu cầu. Vui lòng thử lại.', '受け付けできませんでした。もう一度お試しください。', '無法受理，請稍後再試。');
  }
  function dfQuoteSubmit(e) {
    if (e) e.preventDefault();
    const form = document.getElementById('dfQuoteForm');
    const out = document.getElementById('dfQuoteOut');
    if (!form || !out || dfQuote.busy) return;
    const name = dfQuoteFieldValue(form, 'input[name="name"]').trim();
    const contact = dfQuoteFieldValue(form, 'input[name="contact"]').trim();
    const showErr = function (code) { out.innerHTML = '<p class="pl-note qm-err">' + esc(dfQuoteErr(code)) + '</p>'; };
    const tpl = QUOTE_TPL[dfQuote.template];
    const top5 = (dfQuote.type === 'quote' && tpl && tpl.questions) ? tpl : null;
    let message = '';
    let tags = [];
    let pyeong = '';
    let date = '';
    let budget = '';
    let address = '';
    if (top5) {
      const ans = {};
      top5.questions.forEach(function (qq) {
        if (qq.kind === 'tags' || qq.kind === 'budget' || qq.kind === 'date') {
          const c = form.querySelector('input[name="q_' + qq.id + '"]:checked');
          if (!c) return;
          ans[qq.id] = c.value;
          if (qq.kind === 'tags') tags.push(c.value);
          else if (qq.kind === 'budget') budget = c.value;
          else if (qq.kind === 'date') date = c.value;
        }
      });
      pyeong = dfQuoteFieldValue(form, 'input[name="pyeong"]').trim();
      if (form.querySelector('input[name="date"]')) date = dfQuoteFieldValue(form, 'input[name="date"]').trim() || date;
      if (form.querySelector('input[name="budget"]')) budget = dfQuoteFieldValue(form, 'input[name="budget"]').trim() || budget;
      address = dfQuoteFieldValue(form, 'input[name="address"]').trim();
      const bodyText = dfQuoteFieldValue(form, 'textarea[name="message"]').trim();
      const summary = dfQuoteSummaryText();
      message = [summary, bodyText].filter(Boolean).join('\n').trim();
    } else {
      message = dfQuoteFieldValue(form, 'textarea[name="message"]').trim();
      Array.prototype.forEach.call(form.querySelectorAll('input[name="process"]:checked'), function (c) { tags.push(c.value); });
      pyeong = dfQuoteFieldValue(form, 'input[name="pyeong"]').trim();
      date = dfQuoteFieldValue(form, 'input[name="date"]').trim();
      budget = dfQuoteFieldValue(form, 'input[name="budget"]').trim();
      address = dfQuoteFieldValue(form, 'input[name="address"]').trim();
    }
    if (!name) { showErr('customer_name_required'); try { form.querySelector('input[name="name"]').focus(); } catch (err) {} return; }
    if (contact.replace(/\s/g, '').length < 6) { showErr('contact_invalid'); try { form.querySelector('input[name="contact"]').focus(); } catch (err) {} return; }
    if (!message) { showErr(top5 ? 'answers_required' : 'message_required'); try { (form.querySelector('textarea[name="message"]') || form.querySelector('input[name="q_place"]') || {}).focus && (form.querySelector('textarea[name="message"]') || form.querySelector('input[name="q_place"]')).focus(); } catch (err) {} return; }
    if (message.length > 8000) { showErr('message_too_long'); return; }
    dfQuote.busy = true;
    const sendBtn = document.getElementById('dfQuoteSend');
    if (sendBtn) sendBtn.disabled = true;
    out.innerHTML = '<p class="pl-note">' + L5('접수 중입니다…', 'Sending…', 'Đang gửi…', '送信中…', '送出中…') + '</p>';
    const idem = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ('qt-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10));
    fetch(API_BASE + '/v1/kamf/quote-requests', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        store_key: dfQuote.storeKey,
        store_name: dfQuote.storeName,
        request_type: dfQuote.type,
        customer_name: name,
        contact: contact,
        address: address || undefined,
        area_pyeong: pyeong || undefined,
        preferred_date: date || undefined,
        budget_range: budget || undefined,
        process_tags: tags,
        message: message,
        lang: (lang === 'en') ? 'en' : 'ko',
        idempotency_key: idem
      })
    }).then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok, status: r.status, body: j || {} }; });
    }).then(function (res) {
      dfQuote.busy = false;
      if (sendBtn) sendBtn.disabled = false;
      if (!res.ok || !res.body.ok) { showErr(res.body && res.body.error); return; }
      dfQuoteRemember(res.body.receipt_no);
      dfQuoteStatus(res.body);
    }).catch(function () {
      dfQuote.busy = false;
      if (sendBtn) sendBtn.disabled = false;
      showErr('');
    });
  }
  function dfQuoteStatus(d) {
    if (!d) return;
    dfQuote.code = d.receipt_no || dfQuote.code;
    dfQuote.data = d;
    const body = document.getElementById('dfQuoteBody');
    if (!body) return;
    const dr = d.draft_estimate || null;
    const est = d.estimate || null;
    const badgeCls = d.status === 'replied' ? ' is-ok' : (d.status === 'declined' ? ' is-off' : ' is-wait');
    const rows = [];
    const row = function (k, v) { if (v !== undefined && v !== null && v !== '') rows.push('<div><dt>' + esc(k) + '</dt><dd>' + esc(String(v)) + '</dd></div>'); };
    row(L5('요청 종류', 'Type', 'Loại', '種類', '種類'), d.request_type_label_ko || '');
    row(L5('매장', 'Store', 'Quán', '店舗', '店家'), d.store_name || '');
    row(L5('고객', 'Customer', 'Khách', 'お客様', '客戶'), d.customer_name || '');
    row(L5('연락처', 'Contact', 'Liên hệ', '連絡先', '聯絡方式'), d.contact_masked || '');
    row(L5('주소', 'Address', 'Địa chỉ', '住所', '地址'), d.address || '');
    row(L5('평형', 'Size', 'Diện tích', '坪数', '坪數'), d.area_pyeong != null ? (typeof d.area_pyeong === 'number' ? d.area_pyeong + '평' : String(d.area_pyeong)) : '');
    row(L5('희망 일정', 'Preferred date', 'Lịch', '希望日程', '希望日程'), d.preferred_date || '');
    row(L5('예산 범위', 'Budget', 'Ngân sách', '予算', '預算'), d.budget_range || '');
    row(L5('공정·항목', 'Work items', 'Hạng mục', '工事項目', '工程項目'), (d.process_tags || []).join(', '));
    row(L5('접수 시각', 'Received', 'Tiếp nhận', '受付時刻', '受理時間'), d.created_at ? new Date(d.created_at).toLocaleString() : '');
    let html = '<div class="qm-done">' +
      '<p class="qm-done-k">' + L5('접수번호', 'Receipt', 'Mã tiếp nhận', '受付番号', '受理編號') + '</p>' +
      '<p class="qm-code">' + esc(d.receipt_no) + '</p>' +
      '<p class="qm-status"><span class="owq-badge' + badgeCls + '">' + esc(d.status_label_ko || '') + '</span></p>' +
      '<p class="qm-done-lead">' + L5('이 접수번호로 상태와 사장님 회신을 다시 확인할 수 있습니다.', 'Use this receipt to check the status and the store’s reply again.', 'Dùng mã này để xem lại trạng thái và phản hồi của quán.', 'この受付番号で状態とオーナーの回答を再確認できます。', '可用此受理編號再次查看狀態與老闆回覆。') + '</p>' +
      '<dl class="qm-kv">' + rows.join('') + '</dl>';
    if (d.message) html += '<div class="qm-msg"><p class="qm-msg-k">' + L5('요청 내용', 'Your request', 'Nội dung yêu cầu', 'ご依頼内容', '需求內容') + '</p><p class="qm-msg-t">' + esc(d.message) + '</p></div>';
    if (dr) {
      html += '<div class="qm-draft">' +
        '<p class="qm-draft-k">🤖 ' + L5('AI 참고 범위', 'AI reference', 'Tham chiếu AI', 'AI参考範囲', 'AI 參考範圍') + (dr.template_label_ko ? ' · ' + esc(dr.template_label_ko) : '') + (dr.available ? '' : ' · ' + L5('참고 범위 없음', 'no range', 'không có khoảng', '参考範囲なし', '無參考範圍')) + '</p>' +
        '<p class="qm-draft-t">' + esc(dr.text_ko || '') + '</p>' +
        (dr.checklist_ko && dr.checklist_ko.length ? '<p class="qm-draft-c">' + L5('확인 항목: ', 'To confirm: ', 'Cần xác nhận: ', '確認項目：', '待確認項目：') + esc(dr.checklist_ko.join(' · ')) + '</p>' : '') +
        (dr.guard_texts_ko && dr.guard_texts_ko.length ? '<ul class="qm-draft-g">' + dr.guard_texts_ko.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>' : '') +
        '<p class="qm-draft-d">' + esc(dr.disclaimer_ko || '') + '</p>' +
      '</div>';
    }
    if (d.owner_reply) {
      html += '<div class="qm-reply">' +
        '<p class="qm-reply-k">📨 ' + L5('사장님 견적 회신', 'The store’s reply', 'Phản hồi của chủ quán', 'オーナーの見積回答', '老闆報價回覆') + (d.owner_reply_at ? ' <span>' + esc(new Date(d.owner_reply_at).toLocaleString()) + '</span>' : '') + '</p>' +
        '<p class="qm-reply-t">' + esc(d.owner_reply) + '</p>' +
        (est && est.range_text_ko ? '<p class="qm-reply-e">' + L5('회신 참고 범위: ', 'Reference range: ', 'Khoảng tham chiếu: ', '回答の参考範囲：', '回覆參考範圍：') + esc(est.range_text_ko) + '</p>' : '') +
      '</div>';
    } else {
      html += '<p class="qm-wait">' + L5('아직 사장님 회신이 없습니다. [상태 새로고침]을 눌러 확인할 수 있습니다.', 'No reply from the store yet. Tap [Refresh status] to check.', 'Chưa có phản hồi từ quán. Nhấn [Làm mới] để kiểm tra.', 'まだオーナーの回答はありません。[状態を更新]で確認できます。', '尚未收到老闆回覆。可按[重新整理狀態]確認。') + '</p>';
    }
    html += '<div class="pl-actions qm-acts">' +
      '<button type="button" class="pl-btn p" data-qtrefresh="' + esc(d.receipt_no) + '">' + L5('상태 새로고침', 'Refresh status', 'Làm mới trạng thái', '状態を更新', '重新整理狀態') + '</button>' +
      '<button type="button" class="pl-btn" data-qtnew>' + L5('새 요청 보내기', 'New request', 'Yêu cầu mới', '新しい依頼', '新請求') + '</button>' +
      '<button type="button" class="pl-btn" data-qtclose>' + L5('닫기', 'Close', 'Đóng', '閉じる', '關閉') + '</button>' +
    '</div></div>';
    body.innerHTML = html;
  }
  function dfQuoteCheck(code) {
    if (!code) return;
    fetch(API_BASE + '/v1/kamf/quote-requests/' + encodeURIComponent(code), { headers: { accept: 'application/json' } })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, body: j || {} }; }); })
      .then(function (res) {
        if (res.ok && res.body && res.body.ok) { dfQuote.code = code; dfQuoteStatus(res.body); return; }
        const out = document.getElementById('dfQuoteOut');
        if (out) out.insertAdjacentHTML('afterbegin', '<p class="pl-note qm-err">' + esc(dfQuoteErr(res.body && res.body.error)) + '</p>');
      })
      .catch(function () {});
  }

  /* 3단 4대 평점 비교 카드 — data: place-analyze 응답(없으면 null=확인 중, failed=true면 실패)
     2026-12-22 의장 지시: 미확인·리뷰 0 인 빈 타일은 숨기고 확인된 데이터가 있는 플랫폼만 보여 준다.
     하나도 없으면 그리드 자체를 통째로 숨긴다. Google 타일 링크는 상단 「구글 지도」 버튼과 같은
     dfGoogleHref — 검증된 place_id 가 있으면 그 매장 직행, 없으면 좌표 핀(같은 URL)이다. */
  function dfDtRatesHtml(it, data, failed) {
    const p = (data && data.platforms) || {};
    const waiting = (!data && !failed);
    const fb = {
      google: dfGoogleHref(it),
      naver: dfNaverHref(it),
      kakao: dfKakaoHref(it)
    };
    const LBL = { google: 'Google', naver: 'NAVER', kakao: 'Kakao', kamf: 'KAMF' };
    function cell(kind) {
      const cls = 'df-dt-rc ' + kind;
      const label = LBL[kind];
      let rating = null, count = null, href = '', show = false;
      if (kind === 'kamf') {
        const k = data && data.kamf;
        if (k && typeof k.reviewCount === 'number' && k.reviewCount > 0) count = k.reviewCount;
        if (k && k.rating != null && isFinite(Number(k.rating)) && Number(k.rating) > 0) rating = Number(k.rating);
        show = (rating != null) || (count != null);
        if (show) href = it.kamf_url || ('https://kamf.aidodo.kr/?q=' + encodeURIComponent(it.name));
      } else {
        const x = p[kind];
        if (x) {
          if (x.status === 'ok') {
            if (x.rating != null && isFinite(Number(x.rating)) && Number(x.rating) > 0) rating = Number(x.rating);
            if (x.reviewCount != null && isFinite(Number(x.reviewCount)) && Number(x.reviewCount) > 0) count = Number(x.reviewCount);
            show = (rating != null) || (count != null);
          }
          if (show) href = (kind === 'google') ? fb.google : (x.url || x.searchUrl || fb[kind]);
        } else if (!waiting && !failed && kind === 'google' && it.rating && dfGoogleVerified(it)) {
          /* 통합 검색 응답에 이미 있는 구글 평점 — 검증된 place_id 를 가진 매장(그 구글 장소)만. */
          rating = Number(it.rating) > 0 ? Number(it.rating) : null;
          count = (typeof it.review_count === 'number' && it.review_count > 0) ? it.review_count : null;
          show = (rating != null);
          if (show) href = fb.google;
        }
      }
      if (!show) return '';
      const body = (rating != null ? '<span class="df-dt-rv">★ ' + Number(rating).toFixed(1) + '</span>' : '') +
        (count != null ? '<span class="df-dt-rn">' + L5('리뷰 ', 'reviews ', 'đánh giá ', '口コミ ', '評論 ') + Number(count).toLocaleString() + '</span>' : '');
      const inner = '<span class="df-dt-rh">' + label + '</span>' + body + '<span class="df-dt-rgo" aria-hidden="true">↗</span>';
      return href
        ? '<a class="' + cls + '" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + inner + '</a>'
        : '<div class="' + cls + '">' + inner + '</div>';
    }
    const cells = ['google', 'naver', 'kakao', 'kamf'].map(cell).filter(Boolean);
    if (!cells.length) return '';
    const gridCls = 'df-dt-rates' + (cells.length === 1 ? ' is-one' : (cells.length === 3 ? ' is-three' : ''));
    return '<div class="' + gridCls + '" id="dfDtRates" aria-label="' + L5('4대 평점 비교', 'Ratings across four sources', 'So sánh điểm 4 nền tảng', '4サイトの評価比較', '四家評分比較') + '">' +
      cells.join('') + '</div>';
  }

  function dfDtHeadRateHtml(it, data) {
    let rating = it.rating || 0, count = it.review_count || 0;
    const g = data && data.platforms && data.platforms.google;
    if (g && g.status === 'ok') {
      if (!rating && g.rating != null && isFinite(Number(g.rating))) rating = Number(g.rating);
      if (!count && g.reviewCount != null && isFinite(Number(g.reviewCount))) count = Number(g.reviewCount);
    }
    if (!rating) return '';
    return '<span class="df-dt-star">★ ' + Number(rating).toFixed(1) + '</span>' + (count ? ' <span class="df-dt-cnt">(' + Number(count).toLocaleString() + ')</span>' : '');
  }

  /* 상세 시트의 「지도에서 보기」 — 캄프 지도(iksan 현재 지역 DB)에 있는 매장만. */
  function dfHasKamfMapItem(it) {
    try { return !!(it && it.id && window.KAMF_IKSAN && window.KAMF_IKSAN.hasItem && window.KAMF_IKSAN.hasItem(it.id)); } catch (e) { return false; }
  }

  /* ── 매장 정보 블록 (2026-12-27) — DB(kamf_stores)에 실제로 있는 공개 정보만 보여 준다.
     소개(promo_text) · 안내(notice) · 영업시간(hours) · 웹사이트(website/homepage) + store_key 로 이은 KAMF 정본 페이지·판크 명함.
     값이 하나도 없으면 블록 자체를 그리지 않고, 없는 값은 지어내지 않는다. */
  const KAMF_STORE_PAGES = {
    'indeco-design': {
      page: 'https://kamf.aidodo.kr/design-works/',
      panc: 'https://panc.krsys.net/c/cmy42h09z14adgvxjd7yjhssa'
    },
    'seoul-sikdang': {
      page: 'https://kamf.aidodo.kr/seoul-sikdang/'
    }
  };
  /* 2026-12-27 의장 지시 — API 가 타임아웃으로 store_key 를 못 줘도, 정본 페이지가 확인된 매장은
     이름·주소 정적 폴백으로 잇는다(디자인웍스·서울식당). '사장님 연결 전'으로 떨어지거나 정본 링크가 사라지지 않게. */
  function dfStorePageKeyFor(it) {
    const sk = String((it && (it.store_key || it.storeKey)) || '').trim();
    if (sk && KAMF_STORE_PAGES[sk]) return sk;
    const nm = String((it && it.name) || '').replace(/\s+/g, '').replace(/^\[[^\]]{1,20}\]/, '');
    if (!nm) return '';
    // 이름이 정확히 정본 매장일 때만 — '디자인웍스코리아' 같은 다른 업체를 잘못 잇지 않는다.
    if (nm === '디자인웍스' || nm === '디자인웍스(구인데코디자인)' || nm === '인데코디자인' || nm === '(주)인데코디자인') return 'indeco-design';
    if (nm === '서울식당' && /익산/.test(String((it && it.address) || ''))) return 'seoul-sikdang';
    return '';
  }
  function dfStorePageFor(it) {
    const k = dfStorePageKeyFor(it);
    return k ? KAMF_STORE_PAGES[k] : null;
  }
  /* 매장 프로필 최근 성공값 캐시(localStorage) — 검색 응답이 프로필 없이(타임아웃) 와도
     소개글·영업시간·홈페이지·연결 상태를 지난 성공값으로 메운다(2026-12-27). */
  const KAMF_STORE_CACHE_KEY = 'kamf.storeprofile.v1';
  function dfStoreCacheRead() { try { return JSON.parse(localStorage.getItem(KAMF_STORE_CACHE_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function dfStoreCacheRemember(list) {
    try {
      const c = dfStoreCacheRead();
      let dirty = false;
      (list || []).forEach(function (it) {
        if (!it) return;
        const k = dfStorePageKeyFor(it);
        if (!k) return;
        const rec = {
          store_key: it.store_key || '', promo_text: it.promo_text || '', notice: it.notice || '',
          hours: it.hours || '', homepage: it.homepage || '', website: it.website || '', phone: it.phone || '',
          owner_connected: it.owner_connected === true, registered_profile: it.registered_profile === true,
          consent_verified: it.consent_verified === true
        };
        if (!rec.promo_text && !rec.store_key && !rec.homepage) return;
        c[k] = rec; dirty = true;
      });
      if (dirty) localStorage.setItem(KAMF_STORE_CACHE_KEY, JSON.stringify(c));
    } catch (e) {}
  }
  function dfStoreCacheMerge(it) {
    if (!it) return it;
    try {
      const k = dfStorePageKeyFor(it);
      if (!k) return it;
      const rec = dfStoreCacheRead()[k];
      if (!rec) return it;
      if (!it.store_key && rec.store_key) it.store_key = rec.store_key;
      if (!it.promo_text && rec.promo_text) it.promo_text = rec.promo_text;
      if (!it.notice && rec.notice) it.notice = rec.notice;
      if (!it.hours && rec.hours) it.hours = rec.hours;
      if (!it.homepage && rec.homepage) it.homepage = rec.homepage;
      if (!it.website && rec.website) it.website = rec.website;
      if (!it.phone && rec.phone) it.phone = rec.phone;
      if (rec.owner_connected || rec.registered_profile) { it.owner_connected = true; it.registered_profile = true; it.consent_verified = true; }
      return it;
    } catch (e) { return it; }
  }
  /* 업종에 맞는 정보 표기 — 인테리어·건축·기업형 업체는 '매장 정보' 대신 '사업장 정보' (2026-12-27 의장 지시). */
  function dfEntityWord(it) {
    try {
      const et = String((it && (it.entity_type || it.badge_key)) || '').toLowerCase();
      const cat = String((it && (it.category || [it.catL, it.catM, it.catS].filter(Boolean).join(' '))) || '');
      if (et === 'sme' || et === 'public' || et === 'b2b' || et === 'corp') return L5('사업장 정보', 'Business info', 'Thông tin doanh nghiệp', '事業所情報', '事業資訊');
      if (/인테리어|건축|시공|디자인|설비|공사|제조|도매|유통|법인|부동산|컨설팅|회계|법무|세무|광고|마케팅|소프트웨어|엔지니어링|인쇄|물류|공장|연구소|학원/.test(cat)) return L5('사업장 정보', 'Business info', 'Thông tin doanh nghiệp', '事業所情報', '事業資訊');
    } catch (e) {}
    return L5('매장 정보', 'Store info', 'Thông tin quán', '店舗情報', '店家資訊');
  }
  function dfWebUrl(u) {
    const s = String(u || '').trim();
    if (!s) return '';
    try {
      const p = new URL(s, location.href);
      return (p.protocol === 'http:' || p.protocol === 'https:') ? p.href : '';
    } catch (e) { return ''; }
  }
  function dfUrlHost(u) {
    try { return new URL(u).host.replace(/^www\./, ''); } catch (e) { return ''; }
  }
  function dfDtStoreInfoHtml(it, linkedKey) {
    if (!it) return '';
    const promo = String(it.promo_text || '').trim();
    const notice = String(it.notice || '').trim();
    const hours = String(it.hours || it.opening_hours || '').trim();
    const site = dfWebUrl(it.website || it.homepage || '');
    const links = KAMF_STORE_PAGES[String(linkedKey || it.store_key || it.storeKey || '').trim()] || dfStorePageFor(it);
    const page = dfWebUrl((links && links.page) || it.detail_url || '');
    const panc = dfWebUrl((links && links.panc) || it.panc_url || '');
    if (!promo && !notice && !site && !page) return '';
    const head = dfEntityWord(it);
    const host = dfUrlHost(site);
    return '<section class="df-dt-about" aria-label="' + esc(head) + '">' +
      '<h3 class="df-dt-about-h">' + esc(head) + '</h3>' +
      (promo ? '<p class="df-dt-about-d">' + esc(promo).replace(/\n/g, '<br>') + '</p>' : '') +
      (!hours ? '<p class="df-dt-about-fact"><b>🕒 ' + esc(L5('영업시간', 'Hours', 'Giờ mở cửa', '営業時間', '營業時間')) + '</b> ' + esc(L5('확인된 공개 정보 없음 · 방문 전 전화 확인', 'No public hours found · call before visiting', 'Chưa có giờ mở cửa công khai · gọi trước khi đến', '公開されている営業時間はありません・ご来店前に電話でご確認ください', '查無公開營業時間 · 到訪前請先來電確認')) + '</p>' : '') +
      (page || site || panc ? '<div class="df-dt-about-links">' +
        (page ? '<a class="df-dt-about-link is-p" href="' + esc(page) + '" target="_blank" rel="noopener noreferrer">' + esc(L5('상세 소개·시공사례 보기 →', 'Details & project gallery →', 'Xem bài giới thiệu · công trình →', '詳細紹介・施工事例を見る →', '查看詳細介紹 · 施工案例 →')) + '</a>' : '') +
        (site ? '<a class="df-dt-about-link" href="' + esc(site) + '" target="_blank" rel="noopener noreferrer">🌐 ' + esc(host || L5('웹사이트', 'Website', 'Trang web', 'ウェブサイト', '網站')) + ' ↗</a>' : '') +
        (panc ? '<a class="df-dt-about-link" href="' + esc(panc) + '" target="_blank" rel="noopener noreferrer">🪪 ' + esc(L5('판크(PANC) 명함', 'PANC AI card', 'Danh thiếp PANC', 'PANC名刺', 'PANC 名片')) + ' ↗</a>' : '') +
      '</div>' : '') +
      (notice ? '<p class="df-dt-about-n">' + esc(notice) + '</p>' : '') +
    '</section>';
  }

  /* ── 공공데이터 보강 오버레이(data/enrich/{code}.json, v2) — 상세 시트 「공개 상가정보」 (2026-12-27) ──
     우편번호·지번주소·행정동·표준산업분류·건물명. 상세를 연 뒤에만 지연 로드하고, 파일·값이 없으면
     조용히 생략한다(첫 화면 속도·검색 타임아웃에 영향 없음). */
  function dfEnrichRefFor(it) {
    if (!it) return null;
    if (it.ei != null && it.rc) return { code: it.rc, ei: it.ei };
    try {
      var ik = window.KAMF_IKSAN;
      if (ik && ik.matchEnrich) {
        var ac = String(it.area_code || '');
        if (!ac || ac === ik.region()) {
          var m = ik.matchEnrich(it.name, it.lat, it.lng, ac);
          if (m && m.ei != null) return m;
        }
      }
    } catch (e) {}
    return null;
  }
  function dfEnrichFill(it, token) {
    var E = window.KAMF_ENRICH;
    var ref = dfEnrichRefFor(it);
    if (!E || !ref) return;
    E.load(ref.code).then(function (data) {
      if (dfDetail !== it || token !== dfDetailToken) return;
      var x = E.row(data, ref.ei);
      var box = document.getElementById('dfDtPublic');
      if (!x || !box) return;
      var rows = [];
      if (x.zip) rows.push([L5('우편번호', 'Postal code', 'Mã bưu chính', '郵便番号', '郵遞區號'), esc(x.zip)]);
      if (x.jibun) rows.push([L5('지번주소', 'Lot address', 'Địa chỉ lô đất', '地番住所', '地號地址'), esc(x.jibun)]);
      if (x.dong) rows.push([L5('행정동', 'Admin. dong', 'Dong hành chính', '行政洞', '行政洞'), esc(x.dong)]);
      if (x.ksicName) rows.push([L5('표준산업분류', 'Industry (KSIC)', 'Phân loại ngành', '標準産業分類', '標準產業分類'), esc(x.ksicName) + (x.ksicCode ? ' <span class="df-dt-pub-code">' + esc(x.ksicCode) + '</span>' : '')]);
      if (x.bname) rows.push([L5('건물명', 'Building', 'Tòa nhà', '建物名', '建築物名稱'), esc(x.bname)]);
      /* 지방행정 인허가(localdata) 매칭 — 영업상태·인허가일·업태·소재지면적 (2026-12-27 2단계 전국 보강) */
      if (x.ld) {
        var ld = x.ld;
        var ldStatus = String(ld.status || '').trim(), ldDetail = String(ld.dstatus || '').trim();
        if (ldStatus) rows.push([L5('영업상태', 'License status', 'Tình trạng hoạt động', '営業状況', '營業狀態'), esc(ldStatus + (ldDetail && ldDetail !== ldStatus ? ' · ' + ldDetail : ''))]);
        if (ld.lic) rows.push([L5('인허가일', 'Licensed on', 'Ngày cấp phép', '許可日', '許可日期'), esc(ld.lic)]);
        if (ld.uptae) rows.push([L5('업태', 'Business type', 'Ngành nghề', '業態', '業態'), esc(ld.uptae)]);
        if (ld.area && parseFloat(String(ld.area).replace(/,/g, '')) > 0) rows.push([L5('소재지면적', 'Floor area', 'Diện tích', '床面積', '面積'), esc(ld.area) + '㎡']);
        if (ld.phone && !it.phone) rows.push([L5('전화', 'Phone', 'Điện thoại', '電話', '電話'), esc(ld.phone)]);
      }
      if (!rows.length) return;
      box.innerHTML = '<h3 class="df-dt-about-h">' + esc(L5('공개 상가정보', 'Public registry data', 'Dữ liệu đăng ký công khai', '公開店舗情報', '公開店家資料')) + '</h3>' +
        '<dl class="df-dt-pub-l">' + rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>';
      box.hidden = false;
    }).catch(function () {});
  }

  function dfDetailHtml(it, data, failed) {
    const name = esc(it.name);
    const cat = it.category || '';
    const addr = it.address || '';
    const thumb = gpThumbHTML(it, 'df-dt-thumb');
    /* 영업 여부는 구글이 방금 확인한 값(open_now_checked_at 이 15분 안)만 보여 준다 —
       오래된 캐시·DB 값으로 "구글은 영업종료, 캄프는 영업 중"처럼 단정하지 않는다(2026-12-22). */
    const openFresh = (function () {
      if (!it || it.open_now !== true) return false;
      if (!it.open_now_checked_at) return false;
      const t = Date.parse(it.open_now_checked_at);
      return isFinite(t) && (Date.now() - t) <= 15 * 60 * 1000;
    })();
    const openTxt = openFresh ? L5('영업 중 · Google 최근 확인', 'Open now · recently confirmed by Google', 'Đang mở · Google xác nhận gần đây', '営業中 · Google 直近確認', '營業中 · Google 最近確認') : '';
    const subLine = [cat, openTxt].filter(Boolean).join(' · ');
    const headRate = dfDtHeadRateHtml(it, data);
    const phone = it.phone || '';
    const tel = dfTelHref(phone);
    const gmap = dfGoogleHref(it);
    const naver = dfNaverHref(it);
    const kakao = dfKakaoHref(it);
    const linkedKey = dfLinkedKeyFor(it);
    const consent = dfConsentUrlFor(it);
    const kamfBlock = dfDtKamfHtml(it, linkedKey, consent);
    const total = Math.max(dfSgTotal || 0, 0);
    const korean = dfIsKoreanStore(it);
    const gVer = dfGoogleVerified(it);
    return '<article class="df-dt" data-dt-kind="' + (it.entity_type || 'smb') + '">' +
      /* 1단 헤더 */
      '<div class="df-dt-head">' +
        thumb +
        '<div class="df-dt-info">' +
          '<h2 class="df-dt-name">' + name + '</h2>' +
          (subLine ? '<p class="df-dt-cat">' + esc(subLine) + '</p>' : '') +
          (headRate ? '<p class="df-dt-rate" id="dfDtRate">' + headRate + '</p>' : '<p class="df-dt-rate" id="dfDtRate" hidden></p>') +
        '</div>' +
        '<button type="button" class="df-dt-close" data-dtclose="1" aria-label="' + L5('닫기', 'Close', 'Đóng', '閉じる', '關閉') + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '</div>' +
      (addr ? '<p class="df-dt-addr">' + esc(addr) + '</p>' : '') +
      (phone ? '<p class="df-dt-meta"><a href="' + esc(tel) + '">' + esc(phone) + '</a>' + (it.hours ? ' · ' + esc(it.hours) : '') + '</p>' : (it.hours ? '<p class="df-dt-meta">' + esc(it.hours) + '</p>' : '')) +
      /* 2단 알약 액션 버튼 — 2026-12-22 의장 지시:
         · 해외 매장(!korean)은 네이버·카카오 버튼을 숨긴다(국내 매장만).
         · 검증된 place_id 가 있는 매장만 「구글 지도」 직행, 없는 매장은 좌표 핀인 「지도에서 위치 보기」로
           라벨을 정직하게 구분한다. */
      '<div class="df-dt-pills' + (korean ? (gVer ? '' : ' is-unverified') : ' is-ext') + '" role="group" aria-label="' + L5('바로가기', 'Quick actions', 'Truy cập nhanh', 'クイック移動', '快速前往') + '">' +
        '<a class="df-dt-pill is-on" href="' + esc(gmap) + '" target="_blank" rel="noopener noreferrer">' +
          (gVer
            ? '🗺️ <span class="df-dt-pill-t">' + L5('구글 지도', 'Google Maps', 'Google Maps', 'Googleマップ', 'Google 地圖') + '</span>'
            : '📍 <span class="df-dt-pill-t">' + L5('지도에서 위치 보기', 'View location', 'Xem vị trí', '地図で位置を見る', '在地圖看位置') + '</span>') +
        '</a>' +
        (korean ? '<a class="df-dt-pill" href="' + esc(naver) + '" target="_blank" rel="noopener noreferrer">🟢 <span class="df-dt-pill-t">' + L5('네이버', 'Naver', 'Naver', 'ネイバー', 'Naver') + '</span></a>' +
        '<a class="df-dt-pill" href="' + esc(kakao) + '" target="_blank" rel="noopener noreferrer">🟡 <span class="df-dt-pill-t">' + L5('카카오', 'Kakao', 'Kakao', 'カカオ', 'Kakao') + '</span></a>' : '') +
        '<button type="button" class="df-dt-pill" data-dtshare="1">🔗 <span class="df-dt-pill-t">' + L5('공유', 'Share', 'Chia sẻ', '共有', '分享') + '</span></button>' +
        '<button type="button" class="df-dt-pill" data-dtfav="1" aria-pressed="' + (guestFavHas(it.id || it.name) ? 'true' : 'false') + '">' + (guestFavHas(it.id || it.name) ? '♥' : '♡') + ' <span class="df-dt-pill-t">' + L5('찜', 'Save', 'Yêu thích', 'お気に入り', '收藏') + '</span></button>' +
      '</div>' +
      /* place_id 가 없는 매장 — 구글 지도 버튼은 좌표 핀(정확한 위치)으로 열고, 이름 찾기는 보조 텍스트 링크로만 둔다 (2026-12-22). */
      (!dfGoogleVerified(it) ? '<p class="df-dt-gnamesub"><a href="' + esc(dfGoogleNameHref(it)) + '" target="_blank" rel="noopener noreferrer">🔍 ' + L5('구글에서 이름으로 찾아보기', 'Search on Google by name', 'Tìm trên Google theo tên', 'Googleで名前で探す', '在 Google 依名稱搜尋') + ' ↗</a><span>' + L5(' · 같은 이름의 다른 가게·광고가 섞일 수 있어요', ' · other places or ads with the same name may appear', ' · có thể lẫn quán khác hoặc quảng cáo cùng tên', ' · 同名の別店舗・広告が混じることがあります', ' · 可能混入同名店家或廣告') + '</span></p>' : '') +
      /* 5단 매장 정보 — 소개·영업시간·웹사이트·정본 페이지 (2026-12-27) */
      dfDtStoreInfoHtml(it, linkedKey) +
      /* 5단-2 공개 상가정보 — 우편번호·지번주소·행정동·표준산업분류·건물명 (지연 로드 후 채움, 2026-12-27) */
      '<section class="df-dt-about df-dt-pub" id="dfDtPublic" aria-label="' + esc(L5('공개 상가정보', 'Public registry data', 'Dữ liệu đăng ký công khai', '公開店舗情報', '公開店家資料')) + '" hidden></section>' +
      /* 3단 KAMF 추천 점수 → 4대 평점 비교(2×2) → KAMF 리뷰 분석 */
      '<div class="df-dt-live" id="dfDtLive">' + dfDtLiveHtml(it, data, failed) + '</div>' +
      /* 4단 하단 — 캄프 고유 기능 (연결 매장 활성 버튼 / 미연결 매장 안내 + 무료 등록) */
      kamfBlock +
      '<div class="df-dt-foot">' +
        /* 2026-12-22 의장 지시 — 맨 아래 「📍 지도에서 보기」 텍스트 링크는 완전히 뺀다.
           위 알약 버튼 「📍 지도에서 위치 보기」(또는 「구글 지도」) 한 곳만 남긴다 (같은 말이 두 번 보이던 중복 제거). */
        '<button type="button" class="df-dt-all" data-dtall="1">← ' + L5('전체 결과 보기', 'See all results', 'Xem tất cả kết quả', 'すべての結果を見る', '查看全部結果') + (total > 1 ? ' (' + total.toLocaleString() + L5('곳', ' places', ' quán', '店', ' 家') + ')' : '') + '</button>' +
      '</div>' +
    '</article>';
  }

  function dfDtApplyRate(it, token, data, failed) {
    if (dfDetail !== it || token !== dfDetailToken) return;
    const live = document.getElementById('dfDtLive');
    if (live) live.innerHTML = dfDtLiveHtml(it, data, failed);
    const hr = document.getElementById('dfDtRate');
    if (hr && hr.hidden) {
      const h = dfDtHeadRateHtml(it, data);
      if (h) { hr.innerHTML = h; hr.hidden = false; }
    }
  }

  function dfShareDetail() {
    const it = dfDetail;
    if (!it) return;
    const url = dfGoogleHref(it);
    const txt = [it.name, it.address].filter(Boolean).join(' · ');
    try {
      if (navigator.share) {
        navigator.share({ title: it.name, text: txt, url: url }).catch(function () {});
        return;
      }
    } catch (e) {}
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          toast(L5('매장 링크를 복사했습니다.', 'Store link copied.', 'Đã sao chép liên kết quán.', '店舗リンクをコピーしました。', '已複製店家連結。'));
        }, function () { toast(url); });
        return;
      }
    } catch (e) {}
    toast(url);
  }

  /* 상세 1곳 보기 종료(UI만 정리) */
  function dfExitDetailUi() {
    if (!dfDetail) return;
    dfDetail = null;
    dfDetailToken += 1;
    const host = document.getElementById('dirFront');
    if (host) host.classList.remove('df-detail-on');
    const box = document.getElementById('dfDetail');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    const mapEl = document.getElementById('dfMap');
    if (mapEl) mapEl.classList.remove('df-detail');
    const topEl = document.getElementById('dfMapTop');
    if (topEl) topEl.classList.remove('is-detail');
    if (dfDetailLayer) { try { dfDetailLayer.clearLayers(); } catch (e) {} }
    try { if (dfMap) dfMap.closePopup(); } catch (e) {}
    dfSheetSyncPeek();
    dfHistReturnScroll = -1;
    /* 모바일 상세 동안 숨겼던 지도가 다시 보이므로 크기를 다시 잰다 (2026-12-22).
       레이아웃이 아직 잡히지 않아 지도 크기가 0 이면 invalidateSize 가 Leaflet (NaN, NaN) 오류를 내므로
       실제 크기가 있을 때만 부르고, 아니면 잠시 뒤 다시 시도한다.
       (Leaflet getSize() 는 캐시된 값을 돌려줘 숨김 요소에서도 크기가 남아 있어 clientWidth 로 확인한다.) */
    let tries = 0;
    const redraw = function () {
      try {
        if (!dfMap || dfDetail) return;
        const mc = document.getElementById('dfMap');
        if (mc && mc.clientWidth > 0 && mc.clientHeight > 0) { dfMap.invalidateSize(); return; }
      } catch (e) { return; }
      tries += 1;
      if (tries < 8) setTimeout(redraw, 80);
    };
    try { requestAnimationFrame(redraw); } catch (e) { setTimeout(redraw, 16); }
    setTimeout(redraw, 120);
  }
  /* 상세 닫기 — 검색어를 유지한 채 목록 결과로 돌아간다(검색어가 없으면 기본 지역 화면) */
  function dfCloseDetail() {
    dfExitDetailUi();
    dfRunSearch(false);
    const pf = dfPendingFocusId;
    dfPendingFocusId = '';
    if (pf) { dfSuppressGpFitUntil = Date.now() + 6000; setTimeout(function () { try { if (window.KAMF_IKSAN && window.KAMF_IKSAN.focus) window.KAMF_IKSAN.focus(pf); } catch (e) {} }, 160); }
  }

  /* 선택한 매장 1곳만 — 지도에는 이 핀 하나만 zoom 17, 하단 시트에는 4단 상세 카드 한 장만 */
  function dfShowDetail(it, opts) {
    if (!it || !it.name) return;
    /* 2026-12-27 의장 지시 — 정본 페이지가 있는 매장(디자인웍스·서울식당)을 검색 결과에서 탭하면
       상세 시트를 한 번 더 거치지 않고 한 번에 정본 페이지(/design-works/ · /seoul-sikdang/)로 연다. */
    if (!(opts && (opts.fromHist || opts.noCanonical))) {
      const sp = dfStorePageFor(it);
      if (sp && sp.page) { try { window.location.href = sp.page; return; } catch (e) {} }
    }
    it = dfStoreCacheMerge(it);
    /* 상세를 열기 전 목록 스크롤 위치 — 뒤로 가기로 돌아오면 그 자리로 복원한다 (2026-12-22) */
    if (!dfDetail) { try { dfHistReturnScroll = Math.round(window.scrollY || window.pageYOffset || 0); } catch (e) { dfHistReturnScroll = -1; } }
    dfHistScrollSeq += 1;   /* 남아 있는 스크롤 복원 재시도 취소 */
    /* 히스토리 스택: 아래에 결과 목록 항목이 없으면 먼저 쌓고 이 위에 detail 항목을 쌓는다. */
    if (!opts || !opts.fromHist) { try { dfHistOnDetailOpen(it, opts); } catch (e) {} }
    /* 접힌 시트에서 매장을 고르면 상세가 보이도록 시트를 다시 펼친다 */
    if (dfSheetIsCollapsed()) dfSheetSetCollapsed(false, { keepScroll: true });
    dfDetail = it;
    const token = ++dfDetailToken;
    const host = document.getElementById('dirFront');
    if (host) host.classList.add('df-detail-on');
    const ro = { id: it.id || '', name: it.name, address: it.address || '', lat: it.lat, lng: it.lng,
      google_place_id: gpValidPlaceId(it.google_place_id) ? it.google_place_id : (gpValidPlaceId(it.place_id) ? it.place_id : '') };
    let entry = null;
    try { entry = (window.KAMF_IKSAN && window.KAMF_IKSAN.rateCache) ? window.KAMF_IKSAN.rateCache(ro) : null; } catch (e) { entry = null; }
    const box = document.getElementById('dfDetail');
    if (box) { box.innerHTML = dfDetailHtml(it, entry ? entry.data : null, false); box.hidden = false; }
    dfEnrichFill(it, token);
    dfSheetSyncPeek();
    const topEl = document.getElementById('dfMapTop');
    if (topEl) { topEl.classList.remove('is-suggesting'); topEl.classList.add('is-detail'); }
    gpClearPins();
    try { window.KAMF_IKSAN && window.KAMF_IKSAN.clearFocus && window.KAMF_IKSAN.clearFocus(); } catch (e) {}
    if (dfMap && window.L) {
      const mapEl = document.getElementById('dfMap');
      if (mapEl) mapEl.classList.add('df-detail');
      const lat = Number(it.lat), lng = Number(it.lng);
      const ok = isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
      /* 모바일 상세(.df-detail-on)에서는 지도를 접어 두므로(map display:none) 보이지 않을 때는
         setView·invalidateSize 를 부르지 않는다 — 크기 0 인 지도에 Leaflet 이 (NaN, NaN) 오류를 낸다.
         (getSize() 는 캐시값이라 숨김 요소에서도 남아 있다 — clientWidth/clientHeight 로 확인) */
      const mapVisible = !!(mapEl && mapEl.clientWidth > 0 && mapEl.clientHeight > 0);
      if (ok) {
        if (!dfDetailLayer) dfDetailLayer = L.layerGroup();
        dfDetailLayer.clearLayers();
        if (!dfMap.hasLayer(dfDetailLayer)) { try { dfDetailLayer.addTo(dfMap); } catch (e) {} }
        const m = L.marker([lat, lng], { icon: dfDetailPinIcon(it), title: it.name, keyboard: false, zIndexOffset: 1200 }).addTo(dfDetailLayer);
        m.bindPopup(dfDetailPopup(it), { maxWidth: 270, minWidth: 200, closeButton: true, autoPanPadding: [20, 20] });
        if (mapVisible) {
          dfProgramMove = true;
          try { dfMap.setView([lat, lng], 17, { animate: false }); } catch (e) {}
          setTimeout(function () { dfProgramMove = false; }, 90);
          setTimeout(function () { try { if (mapEl.clientWidth > 0) dfMap.invalidateSize(); } catch (e) {} }, 60);
        }
      }
    }
    /* 3단 4대 평점 비교 — 구글·네이버·카카오·KAMF 실시간 조회(6시간 캐시)로 채운다 */
    if (!entry || !entry.data) {
      try {
        if (window.KAMF_IKSAN && window.KAMF_IKSAN.rateGet) {
          window.KAMF_IKSAN.rateGet(ro, false).then(function (j) {
            dfDtApplyRate(it, token, j, false);
          }, function () {
            dfDtApplyRate(it, token, null, true);
          });
        } else {
          dfDtApplyRate(it, token, null, true);
        }
      } catch (e) { dfDtApplyRate(it, token, null, true); }
    }
    /* 상세는 화면 맨 위(헤더 바로 아래)에서 시작한다 — 목록 스크롤 위치·지도가 상세를 화면 아래로
       밀지 않도록 즉시 맨 위로 올린다 (2026-12-22 의장 제보). */
    dfScrollInstant(0);
    try { if (box) box.scrollTop = 0; } catch (e2) {}
  }

  /* ── 손님(지도) 화면 SPA 히스토리 스택 (2026-12-22) ────────────────────────
     이영도 의장 제보: "검색을 하고 매장 정보를 찾으면 하단 뒤로 가기 버튼을 눌렀을 때
     이전 화면이 아니라 사이트 밖으로 빠져나간다."
     원인: 검색 실행(결과 목록)·매장 상세(바텀 시트)·자동완성·접힌 시트·모달이
     history 에 기록을 남기지 않아, Android 하단 뒤로 가기(popstate)가 첫 항목의 앞으로 나갔다.
     해결: 아래 상태를 history.pushState({kamf:...}) 로 한 단계씩 쌓고 popstate 에서 되돌린다.
       dir(첫 화면) → results(검색 결과) → detail(매장 상세) → [suggest(후보) · sheet(시트 접힘) · overlay(모달)]
     뒤로 가기: detail→results→dir→(한 번 더 눌러야 사이트 이탈). URL 쿼리(?qr= 등)는 건드리지 않는다. */
  const DF_HIST_KINDS = { dir: 1, results: 1, detail: 1, suggest: 1, sheet: 1, overlay: 1, exit: 1 };
  /* 첫 화면(dir)에서 뒤로 가기를 한 번 더 잡기 위한 'exit 가드' 항목(2026-12-22 의장 지시).
     화면은 그대로 첫 화면(dir)이고 history 최상단 항목만 exit 다.
     · 앞으로 가는 동작(검색 결과·후보·상세·모달)은 이 가드 항목을 replaceState 로 바꿔 써서(dir 항목이
       반복해서 쌓이지 않는다).
     · 첫 화면으로 돌아오면(dfHistArmExit) exit 가드를 딱 한 단계만 다시 둔다.
     · 첫 화면에서 뒤로 가기 1회 → 하단 토스트 "한 번 더 누르면 나가요"(2초) · 2초 안에 한 번 더 → 이탈. */
  const dfHistDetailMap = {};
  let dfHistDetailSeq = 0;
  let dfHistSkipPop = false;     /* 오버레이 닫기 버튼·시트 펼치기로 직접 되돌릴 때 popstate 재적용을 건너뛴다 */
  let dfHistApplying = false;    /* popstate 로 상태를 적용하는 중 — 기록을 다시 쌓지 않는다 */
  let dfHistHandledAt = 0;       /* 마지막 popstate 처리 시각 — hashchange 의 syncFromLocation 중복 처리·스크롤 초기화 방지 */
  let dfHistPopTimer = 0;
  let dfHistGuardTop = false;    /* 최상단 항목이 exit 가드인지(화면은 첫 화면) */
  let dfHistExitAt = 0;          /* 첫 화면에서 뒤로 가기 1회를 누른 시각 — 2초 안에 한 번 더 누르면 나간다 */
  let dfHistReturnScroll = -1;   /* 상세 진입 직전 스크롤 위치 — 뒤로 가기로 목록에 돌아오면 복원 (2026-12-22) */
  let dfHistScrollSeq = 0;       /* 스크롤 복원 재시도 토큰 — 화면이 또 바뀌면 예전 재시도를 취소한다 */
  const DF_EXIT_MS = 2000;

  function dfHistState() { try { return history.state || null; } catch (e) { return null; } }
  function dfHistRawKind() { const s = dfHistState(); return (s && s.kamf) || ''; }
  /* 화면 단계 — exit 가드가 최상단이어도 화면은 dir(첫 화면)다. */
  function dfHistKind() { const k = dfHistRawKind(); return k === 'exit' ? 'dir' : k; }
  function dfHistUrl() { return location.pathname + location.search + location.hash; }
  function dfHistCtx(extra) {
    return Object.assign({ q: String(dirQuery || ''), chip: String(dirChip || ''), sit: String(dirSit || '') }, extra || {});
  }
  function dfHistReplace(state) {
    try { history.replaceState(Object.assign({ kamf: 'dir' }, state), '', dfHistUrl()); } catch (e) {}
    dfHistGuardTop = false;
  }
  function dfHistPush(state) {
    const st = Object.assign({ kamf: 'dir', q: '', chip: '', sit: '' }, state);
    dfHistExitAt = 0;   /* 화면이 바뀌면 첫 화면 '2회 종료' 타이머는 무효 — 상세에서 돌아온 뒤 곧바로 빠져나가는 일 방지 */
    try {
      /* 첫 화면의 exit 가드 항목 위로 이동할 때는 새로 쌓지 않고 그 항목을 바꿔 쓴다 —
         dir 항목이 두 번 쌓여 뒤로 가기가 한 번 더 필요해지는 것을 막는다. */
      if (dfHistRawKind() === 'exit' && st.kamf !== 'exit') {
        history.replaceState(st, '', dfHistUrl());
        dfHistGuardTop = false;
        return;
      }
      history.pushState(st, '', dfHistUrl());
      dfHistGuardTop = st.kamf === 'exit';
    } catch (e) {}
  }
  /* 첫 화면(dir) 최상단에 exit 가드 항목을 딱 하나 둔다. 이미 있으면 아무것도 하지 않는다. */
  function dfHistArmExit() {
    if (mode !== 'guest' || plView !== 'dir') return;
    if (dfHistRawKind() !== 'dir') return;
    try {
      history.pushState(Object.assign({ kamf: 'exit' }, dfHistCtx()), '', dfHistUrl());
      dfHistGuardTop = true;
    } catch (e) {}
  }
  /* 이전 문서가 있는 자리인지 — 첫 진입 때 history.length 로 판단해 탭(sessionStorage)에 기억한다.
     새 탭·PWA 시작처럼 이전 문서가 없으면 가드를 다시 두지 않고 브라우저 기본 뒤로 가기에 맡긴다. */
  function dfHistPrevKnown() {
    try { return sessionStorage.getItem('kamf.hp') === '1'; } catch (e) { return false; }
  }
  function dfHistNativeExit() {
    try { return !!(window.AIDODO_NATIVE && typeof window.AIDODO_NATIVE.exitApp === 'function'); } catch (e) { return false; }
  }
  /* 첫 화면에서 뒤로 가기 1회 — 2초 안의 두 번째면 이탈, 아니면 하단 토스트. */
  function dfHistOnDirBack() {
    const now = Date.now();
    if (dfHistExitAt && (now - dfHistExitAt) <= DF_EXIT_MS) {
      dfHistExitAt = 0;
      dfHistExitNow();
      return;
    }
    dfHistExitAt = now;
    toast(L5('한 번 더 누르면 나가요', 'Press back again to exit', 'Nhấn lần nữa để thoát', 'もう一度押すと終了します', '再按一次即可離開'), DF_EXIT_MS);
    /* 두 번째 뒤로 가기도 잡을 수 있게 exit 가드 한 단계만 다시 둔다.
       단, 이전 문서가 없고 네이티브 종료 수단도 없는 새 탭·PWA 시작이면 가드를 다시 두지 않는다 —
       다음 뒤로 가기는 브라우저 기본 동작(탭·앱 닫기)으로 나가게 된다. */
    if (dfHistPrevKnown() || dfHistNativeExit()) dfHistArmExit();
  }
  function dfHistExitNow() {
    /* ① AIDODO 네이티브 앱(Android WebView) — 바로 앱 종료 */
    try { if (dfHistNativeExit() && window.AIDODO_NATIVE.exitApp()) return; } catch (e) {}
    /* ② 이전 문서가 있으면 그리로 (가드가 소비된 지금 첫 화면 항목에서 한 칸 뒤로) */
    try { history.back(); } catch (e) {}
    /* ③ 이전 문서가 없어 아무 일도 없었으면 window.close() 로 닫아 본다(설치형 PWA 등) */
    setTimeout(function () { try { window.close(); } catch (e) {} }, 160);
  }
  /* Android WebView(Capacitor) 네이티브 backButton 리스너(native-bridge.js)가 부르는 훅.
     true 를 돌려주면 네이티브가 history.back()/exitApp() 을 하지 않는다. */
  function dfHistOnNativeBack() {
    if (mode !== 'guest' || plView !== 'dir') return false;
    if (dfHistRawKind() === 'exit') return false;   /* 가드가 있으면 네이티브가 history.back() → popstate(dfHistOnDirBack) */
    if (dfHistRawKind() === 'dir') { dfHistOnDirBack(); return true; }
    return false;   /* results·detail 등은 history.back() 으로 SPA popstate 복귀 */
  }
  try { window.KAMF_BACK = { onNativeBack: dfHistOnNativeBack }; } catch (e) {}
  /* 손님 지도 밖의 항목(사장님 모드 ?mode=owner · 매장 페이지 #store-*)을 쌓을 때도
     첫 화면의 exit 가드 위로는 새로 쌓지 않고 가드 항목을 바꿔 쓴다. */
  function dfHistPushOther(state, url) {
    try {
      if (dfHistRawKind() === 'exit') { history.replaceState(state, '', url); dfHistGuardTop = false; }
      else history.pushState(state, '', url);
    } catch (e) {}
  }

  /* 검색어 입력칸·전역 검색 조건을 상태값으로 맞춘다. */
  function dfHistSetSearchCtx(q, chip, sit) {
    dirQuery = String(q || '');
    dirChip = String(chip || '');
    dirSit = String(sit || '');
    dfRegionTried = '';
    const input = document.getElementById('dirSearch');
    if (input) input.value = dirQuery;
    dfSyncSearchClear();
  }

  /* 손님 첫 화면(dirFront)이 실제로 그려져 있는지 보장한다. 새로 그렸으면 true. */
  function dfHistEnsureDirView() {
    const host0 = document.getElementById('dirFront');
    const hadDir = !!(host0 && host0.querySelector('#dfFind'));
    const wasOwner = (mode === 'owner');
    if (wasOwner) { try { setMode('guest', { keepView: true, noHistory: true }); } catch (e) {} }
    const host = document.getElementById('dirFront');
    const place = document.getElementById('place');
    let fresh = !hadDir || wasOwner;
    if (plView !== 'dir' || (place && !place.hidden) || !host || !host.querySelector('#dfFind')) {
      plView = 'dir';
      closePlaceDrawer();
      renderGuest();
      fresh = true;
    }
    return fresh;
  }

  /* 열려 있는 모달·드로어를 기록 없이 닫는다(popstate 적용용). */
  function dfHistCloseOverlays() {
    document.querySelectorAll('.modal.open').forEach(function (m) {
      try { closeModal(m.id); } catch (e) { m.classList.remove('open'); m.hidden = true; }
    });
    const dr = document.getElementById('placeDrawer');
    if (dr && dr.classList.contains('on')) { try { closePlaceDrawer(); } catch (e) {} }
    try { if (!document.querySelector('.modal.open')) document.body.style.overflow = ''; } catch (e) {}
  }
  /* 자동완성 후보 드롭다운과 진행 중인 요청을 닫는다. */
  function dfHistCloseSuggestUi() {
    clearTimeout(dfSgTimer);
    dfSgSeq += 1;
    if (dfSgAbort) { try { dfSgAbort.abort(); } catch (e) {} dfSgAbort = null; }
    dfSgBusy = false;
    dfSgOpen = false;
    try { dfSgHide(); } catch (e) {}
  }

  /* 오버레이(모달·드로어) 열기 — 현재 항목 위에 overlay 항목을 쌓는다(이미 오버레이면 교체). */
  function dfHistPushOverlay(key) {
    if (dfHistApplying) return;
    clearTimeout(dfHistPopTimer);
    const cur = dfHistKind();
    if (cur === 'overlay') {
      const cs = dfHistState() || {};
      if (cs.id === key) return;
      try { history.replaceState(Object.assign({}, cs, { id: key }), '', dfHistUrl()); } catch (e) {}
      return;
    }
    dfHistPush(dfHistCtx({ kamf: 'overlay', id: key }));
  }
  /* 사용자가 닫기 버튼·Escape 로 오버레이를 닫았을 때 그 항목을 되돌린다.
     바로 뒤에 다른 모달이 열리면(dfHistPushOverlay) 예약을 취소해 기록이 꼬이지 않는다. */
  function dfHistPopOverlay(key) {
    if (dfHistApplying) return;
    const st = dfHistState() || {};
    if (st.kamf !== 'overlay' || st.id !== key) return;
    clearTimeout(dfHistPopTimer);
    dfHistPopTimer = setTimeout(function () {
      const now = dfHistState() || {};
      if (now.kamf === 'overlay' && now.id === key) { dfHistSkipPop = true; try { history.back(); } catch (e) {} }
    }, 0);
  }
  function dfHistReopenOverlay(st) {
    dfHistApplying = true;
    try {
      dfHistCloseOverlays();
      const id = String((st && st.id) || '');
      if (id.indexOf('modal:') === 0) {
        const mid = id.slice(6);
        const el = document.getElementById(mid);
        if (el) { el.hidden = false; el.classList.add('open'); document.body.style.overflow = 'hidden'; }
      } else if (id === 'drawer:place') { openPlaceDrawer(); }
    } finally { dfHistApplying = false; }
  }

  /* 검색 실행(Enter·전체 결과 보기·칩·조건·예시) — 결과 목록 항목을 쌓는다. */
  function dfHistPushResults() {
    if (dfHistApplying) return;
    const q = String(dirQuery || '');
    if (!(q.trim() || dirChip || dirSit)) { dfHistEnsureDirState(); return; }
    const st = dfHistCtx({ kamf: 'results' });
    const cur = dfHistKind();
    if (cur === 'dir') { dfHistPush(st); return; }
    if (cur === 'results') {
      const cs = dfHistState() || {};
      if (cs.q !== st.q || cs.chip !== st.chip || cs.sit !== st.sit) dfHistReplace(st);
      return;
    }
    if (cur === 'suggest' || cur === 'detail' || cur === 'sheet' || cur === 'overlay') { dfHistReplace(st); return; }
    dfHistPush(st);
  }
  function dfHistEnsureDirState() {
    const cur = dfHistKind();
    if (cur === 'dir') return;
    if (cur === 'results' || cur === 'suggest' || cur === 'detail' || cur === 'sheet') { dfHistReplace({ kamf: 'dir', q: '', chip: '', sit: '' }); return; }
    if (!cur) dfHistReplace({ kamf: 'dir', q: '', chip: '', sit: '' });
  }

  /* 자동완성 드롭다운이 열릴 때 한 단계 쌓기(이미 열려 있으면 그대로). */
  function dfHistPushSuggest() {
    if (dfHistApplying) return;
    const k = dfHistKind();
    if (k === 'suggest' || k === 'detail' || k === 'overlay') return;
    if (k === 'dir' || k === 'results') {
      dfHistPush(dfHistCtx({ kamf: 'suggest', under: { kamf: k } }));
    }
  }
  /* 검색어 비움(X 버튼·전체 삭제) — 결과/후보 항목을 되돌려 첫 화면(dir)으로 간다. */
  function dfHistClearSearch() {
    if (dfHistApplying) return false;
    const k = dfHistKind();
    const st = dfHistState() || {};
    try {
      if (k === 'suggest') {
        const back = (st.under && st.under.kamf === 'results') ? -2 : -1;
        history.go(back);
        return true;
      }
      if (k === 'results') { history.back(); return true; }
    } catch (e) {}
    return false;
  }

  /* 매장 상세(dfShowDetail)가 열릴 때 — 아래에 결과 목록 항목이 없으면 먼저 쌓고, 그 위에 detail 을 쌓는다. */
  function dfHistOnDetailOpen(it, opts) {
    if (dfHistApplying || (opts && opts.fromHist)) return;
    const seq = ++dfHistDetailSeq;
    dfHistDetailMap[seq] = it;
    const q = (opts && opts.baseQ != null) ? String(opts.baseQ) : String(dirQuery || '');
    const base = dfHistCtx({ d: seq, q: q });
    const cur = dfHistKind();
    if (cur === 'suggest') {
      /* 후보 드롭다운 항목을 '검색 결과' 항목으로 바꿔 두고, 그 위에 상세를 쌓는다.
         뒤로 가기 → 방금 친 검색어의 결과 목록, 한 번 더 → 첫 화면. */
      dfHistReplace(Object.assign({ kamf: 'results' }, { q: base.q, chip: base.chip, sit: base.sit }));
      dfHistPush(Object.assign({ kamf: 'detail' }, base));
      return;
    }
    if (cur === 'detail' || cur === 'sheet' || cur === 'overlay') {
      dfHistReplace(Object.assign({ kamf: 'detail' }, base));
      return;
    }
    if (cur === 'results') {
      dfHistPush(Object.assign({ kamf: 'detail' }, base));
      return;
    }
    /* 첫 화면(dir)에서 검색어를 친 채 후보·핀 팝업으로 상세를 열었으면 결과 목록 항목을 먼저 둔다. */
    if (String(base.q || '').trim() || base.chip || base.sit) {
      dfHistPush({ kamf: 'results', q: base.q, chip: base.chip, sit: base.sit });
    }
    dfHistPush(Object.assign({ kamf: 'detail' }, base));
  }

  /* 상세 닫기(X) — 기록을 되돌려 popstate 가 이전 화면(과 스크롤 위치)을 복원하게 한다. */
  function dfHistCloseDetail() {
    if (dfHistKind() === 'detail') {
      try { history.back(); } catch (e) { dfCloseDetail(); }
      /* history.back() 이 아무 일도 하지 않는 환경이면 화면만이라도 닫는다 */
      setTimeout(function () { if (dfDetail && dfHistKind() === 'detail') dfCloseDetail(); }, 260);
      return;
    }
    dfCloseDetail();
  }

  /* 시트 접힘(지도 크게 보기) — 한 단계 쌓고, 펼치면 되돌린다. */
  function dfHistPushSheet() {
    if (dfHistApplying) return;
    const k = dfHistKind();
    if (k !== 'dir' && k !== 'results' && k !== 'detail') return;
    const st = dfHistCtx({ kamf: 'sheet' });
    if (dfDetail) st.d = dfHistCurrentDetailRef();
    dfHistPush(st);
  }
  function dfHistPopSheet() {
    if (dfHistApplying) return;
    if (dfHistKind() !== 'sheet') return;
    dfHistSkipPop = true;
    try { history.back(); } catch (e) { dfHistSkipPop = false; }
  }
  function dfHistCurrentDetailRef() {
    for (const k in dfHistDetailMap) {
      const d = dfHistDetailMap[k];
      if (dfDetail && d && d.name === dfDetail.name && d.address === dfDetail.address) return Number(k);
    }
    return 0;
  }

  /* popstate 를 적용해 화면을 맞춘다. */
  /* 상세에서 돌아온 목록 위치 복원 — 결과 목록이 비동기로 다시 그려지고,
     브라우저 자체 스크롤 복원(history.scrollRestoration)이 늦게 덮어쓰는 경우까지 몇 번 더 맞춘다 */
  function dfHistRestoreScrollLater(sc) {
    if (!(sc > 0)) return;
    const seq = ++dfHistScrollSeq;
    const delays = [60, 160, 280, 450, 650, 900];
    delays.forEach(function (d) {
      setTimeout(function () {
        if (seq !== dfHistScrollSeq || dfDetail) return;
        const cur = Math.round(window.scrollY || window.pageYOffset || 0);
        if (Math.abs(cur - sc) > 4) dfScrollInstant(sc);
      }, d);
    });
  }
  function dfHistApplyView(st) {
    /* 상세를 닫고 이전 화면으로 돌아오는 것이면 그 목록 스크롤 위치를 복원한다 */
    const pFocus = dfPendingFocusId;
    dfPendingFocusId = '';
    const restSc = (dfDetail && !pFocus) ? dfHistReturnScroll : -1;
    dfHistExitAt = 0;
    dfHistScrollSeq += 1;   /* 이전 화면의 스크롤 복원 재시도는 취소 */
    dfHistApplying = true;
    try {
      dfHistCloseOverlays();
      dfHistCloseSuggestUi();
      if (dfDetail) dfExitDetailUi();
      if (dfSheetIsCollapsed()) dfSheetSetCollapsed(false, { keepScroll: true });
      const isRes = !!(st && st.kamf === 'results');
      if (!isRes) dfHomeOpen = false;   /* 첫 화면으로 돌아오면 3섹션 캐러셀 첫 화면을 다시 보여 준다 (2026-12-22) */
      dfHistSetSearchCtx(isRes ? st.q : '', isRes ? st.chip : '', isRes ? st.sit : '');
      const fresh = dfHistEnsureDirView();
      dfUserSearchQ = '';
      if (!fresh) dfRunSearch(false);
      if (!isRes) {
        dfScrollInstant(restSc >= 0 ? restSc : 0);
        if (restSc >= 0) {
          dfHistRestoreScrollLater(restSc);
        } else {
          /* 브라우저가 popstate 뒤 늦게 저장된 스크롤을 되돌리는 경우가 있어 한 번 더 올린다(첫 화면만) */
          setTimeout(function () { if (plView === 'dir' && !dfDetail && !dirQuery && !dirChip && !dirSit) dfScrollInstant(0); }, 90);
        }
      }
      else if (restSc >= 0) {
        dfScrollInstant(restSc);
        dfHistRestoreScrollLater(restSc);
      }
      else if (fresh) dfScrollResultsNow(60);
    } finally { dfHistApplying = false; }
    /* 첫 화면(dir)으로 돌아오면 다음 뒤로 가기를 잡을 exit 가드를 딱 한 단계 둔다. */
    if (!(st && st.kamf === 'results')) {
      if (dfHistRawKind() === 'exit') dfHistGuardTop = true; else dfHistArmExit();
    }
    /* 상세 「지도에서 보기」 — 목록이 그려진 뒤 그 매장으로 지도를 옮기고 핀·팝업을 연다 */
    if (pFocus) { dfSuppressGpFitUntil = Date.now() + 6000; setTimeout(function () { try { if (window.KAMF_IKSAN && window.KAMF_IKSAN.focus) window.KAMF_IKSAN.focus(pFocus); } catch (e) {} }, 160); }
  }
  function dfHistApplyDetail(st) {
    const item = st && st.d ? dfHistDetailMap[st.d] : null;
    if (!item) { dfHistApplyView({ kamf: 'dir' }); return; }
    dfHistExitAt = 0;
    dfHistApplying = true;
    try {
      dfHistCloseOverlays();
      dfHistCloseSuggestUi();
      dfHistSetSearchCtx(st.q, st.chip, st.sit);
      dfHistEnsureDirView();
      if (dfSheetIsCollapsed()) dfSheetSetCollapsed(false, { keepScroll: true });
      if (!dfDetail || dfDetail.name !== item.name || dfDetail.address !== item.address) {
        dfShowDetail(item, { fromHist: true });
      } else {
        dfSheetSyncPeek();
      }
    } finally { dfHistApplying = false; }
  }
  function dfHistApplySuggest(st) {
    dfHistApplying = true;
    try {
      dfHistCloseOverlays();
      if (dfDetail) dfExitDetailUi();
      dfHistSetSearchCtx(st && st.q, st && st.chip, st && st.sit);
      const fresh = dfHistEnsureDirView();
      if (!fresh) dfRunSearch(false);
      if (document.getElementById('dirSearch')) dfSgRun(dirQuery);
    } finally { dfHistApplying = false; }
  }
  function dfHistApplySheet(st) {
    dfHistApplying = true;
    try {
      dfHistCloseOverlays();
      dfHistCloseSuggestUi();
      dfHistSetSearchCtx(st && st.q, st && st.chip, st && st.sit);
      const fresh = dfHistEnsureDirView();
      if (!fresh) dfRunSearch(false);
      if (st && st.d && dfHistDetailMap[st.d]) {
        if (!dfDetail || dfDetail.name !== dfHistDetailMap[st.d].name) dfShowDetail(dfHistDetailMap[st.d], { fromHist: true });
      }
      if (!dfSheetIsCollapsed()) dfSheetSetCollapsed(true, { keepScroll: true });
    } finally { dfHistApplying = false; }
  }

  /* popstate 진입점 — 우리(손님 지도) 상태면 적용하고 true, 아니면 false(해시 라우팅에 맡김). */
  function dfHistOnPop(ev) {
    if (dfHistSkipPop) { dfHistSkipPop = false; return true; }
    const st = ev && ev.state;
    const raw = (st && st.kamf) || '';
    /* 우리 기록이 아닌 항목(상태가 지워진 항목)으로 popstate 가 온 경우 —
       손님 화면이면 첫 화면(dir)으로 복원하고 exit 가드를 다시 둬서 다음 뒤로 가기가 사이트 밖으로
       나가지 않게 한다. (상세가 열린 채 기록만 사라지면 다음 뒤로 가기가 곧장 이탈이 됐다) */
    if (!raw && mode === 'guest' && plView === 'dir') {
      try { history.replaceState({ kamf: 'dir', q: '', chip: '', sit: '' }, '', dfHistUrl()); } catch (e) {}
      dfHistApplyView({ kamf: 'dir' });
      dfHistHandledAt = Date.now();
      return true;
    }
    const wasGuard = dfHistGuardTop;
    if (raw !== 'exit') dfHistGuardTop = false;
    /* 첫 화면 최상단의 exit 가드를 뒤로 가기로 소비했다 — 화면은 이미 첫 화면(dir)이다. */
    if (raw === 'dir' && wasGuard) {
      dfHistHandledAt = Date.now();
      dfHistOnDirBack();
      return true;
    }
    const k = raw === 'exit' ? 'dir' : raw;
    if (k === 'dir' || k === 'results') { dfHistApplyView(st); dfHistHandledAt = Date.now(); return true; }
    if (k === 'detail') { dfHistApplyDetail(st); dfHistHandledAt = Date.now(); return true; }
    if (k === 'suggest') { dfHistApplySuggest(st); dfHistHandledAt = Date.now(); return true; }
    if (k === 'sheet') { dfHistApplySheet(st); dfHistHandledAt = Date.now(); return true; }
    if (k === 'overlay') { dfHistReopenOverlay(st); dfHistHandledAt = Date.now(); return true; }
    /* 해시 라우트(#store-*·?mode=owner 등)로 가는 popstate — 열려 있던 오버레이만 정리하고 넘긴다. */
    if (document.querySelector('.modal.open') || (document.getElementById('placeDrawer') && document.getElementById('placeDrawer').classList.contains('on')) || dfSgOpen) {
      dfHistApplying = true;
      try { dfHistCloseOverlays(); dfHistCloseSuggestUi(); } finally { dfHistApplying = false; }
    }
    return false;
  }

  /* 첫 로드 시 기준 항목(dir) 보장 + 새로고침 복원(공유 링크로 들어온 검색어). */
  function dfHistInitBase() {
    if (mode !== 'guest' || plView !== 'dir') return;
    const cur = dfHistState();
    const ours = cur && DF_HIST_KINDS[cur.kamf];
    /* 첫 진입(우리 상태가 아닌 항목)이면 그 항목 앞에 문서가 있는지(history.length)를 이 탭에 기억한다. */
    if (!ours) {
      try { sessionStorage.setItem('kamf.hp', history.length > 1 ? '1' : '0'); } catch (e) {}
    }
    const active = !!(String(dirQuery || '').trim() || dirChip || dirSit);
    if (!ours) {
      dfHistReplace({ kamf: 'dir', q: '', chip: '', sit: '' });
      if (active) dfHistPush({ kamf: 'results', q: dirQuery, chip: dirChip, sit: dirSit });
    } else if (cur.kamf === 'detail' || cur.kamf === 'suggest' || cur.kamf === 'sheet' || cur.kamf === 'overlay') {
      dfHistReplace(active ? { kamf: 'results', q: dirQuery, chip: dirChip, sit: dirSit } : { kamf: 'dir', q: '', chip: '', sit: '' });
    } else if (cur.kamf === 'results' && !active) {
      dfHistReplace({ kamf: 'dir', q: '', chip: '', sit: '' });
    } else if (cur.kamf === 'results' && active) {
      dfHistReplace({ kamf: 'results', q: dirQuery, chip: dirChip, sit: dirSit });
    } else if (cur.kamf === 'exit') {
      dfHistGuardTop = true;   /* 새로고침해도 첫 화면 exit 가드를 유지한다 */
    }
    /* 첫 화면(dir)이면 뒤로 가기 한 번을 잡을 exit 가드를 딱 하나 둔다(이미 있으면 그대로). */
    if (dfHistRawKind() === 'dir') dfHistArmExit();
  }
  /* 사용자가 닫기 버튼·Escape 로 모달을 닫을 때 — 클릭이면 오버레이 기록도 함께 되돌린다. */
  function dfUserCloseModal(id) {
    try { closeModal(id); } catch (e) {}
    try { dfHistPopOverlay('modal:' + id); } catch (e) {}
  }

  /* ── 하단 시트 접기/펼치기 — 구글 지도 모바일처럼 시트를 아래로 내려 지도 크게 보기 (2026-12-21) ──
     · .df-sheet-grab(핸들)·.df-sheet-peek(접힌 요약 바)를 아래로 드래그하거나 한 번 탭 → 접힘.
     · 접힌 상태에서 위로 드래그하거나 탭 → 다시 펼침.
     · 지도 빈 영역 탭(마커·라벨·팝업·컨트롤 제외) → 시트가 열려 있으면 접힘. 핀/마커 탭은 기존대로 매장 선택.
     · 접힘(.df-sheet-collapsed): 지도는 헤더 아래 화면 끝까지(약 93%) 채우고, 시트는 핸들+한 줄 요약만 남은 채
       화면 아래 고정(약 45px). 펼치면 이전 스크롤 위치로 돌아간다. */
  let dfSheetPrevScroll = 0;
  let dfSheetPeekCache = '';
  let dfSheetDrag = null;
  let dfSheetSuppressClick = 0;
  let dfSheetWired = false;

  function dfFrontEl() { return document.getElementById('dirFront'); }
  function dfSheetIsCollapsed() {
    const f = dfFrontEl();
    return !!(f && f.classList.contains('df-sheet-collapsed'));
  }
  function dfSheetMeasureHeader() {
    let hh = 61;
    try {
      const hdr = document.querySelector('.pl-hdr');
      if (hdr) { const r = hdr.getBoundingClientRect(); if (r && r.height > 0) hh = Math.ceil(r.height); }
    } catch (e) {}
    try { document.documentElement.style.setProperty('--df-hdr-h', hh + 'px'); } catch (e2) {}
    return hh;
  }
  /* 즉시 스크롤 — html{scroll-behavior:smooth} 때문에 일부 모바일 WebView에서 scrollTo(options)가
     부드럽게 움직이거나 무시돼 접힌 뒤에도 페이지가 스크롤된 채 남아 헤더가 잘려 보이는 것을 막는다 (2026-12-21). */
  function dfScrollInstant(y) {
    const yy = Number(y) > 0 ? Number(y) : 0;
    try {
      const html = document.documentElement;
      const prev = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      window.scrollTo(0, yy);
      html.style.scrollBehavior = prev;
    } catch (e) { try { window.scrollTo(0, yy); } catch (e2) {} }
  }
  function dfSheetPeekText() {
    if (dfDetail && dfDetail.name) { dfSheetPeekCache = dfDetail.name; return dfDetail.name; }
    const pick = function (sel) {
      const el = document.querySelector(sel);
      if (!el) return '';
      let shown = false;
      try { shown = el.checkVisibility ? el.checkVisibility({ checkVisibilityCSS: true }) : !!(el.getClientRects && el.getClientRects().length); } catch (e) { shown = false; }
      if (!shown) return '';
      return (el.textContent || '').replace(/\s+/g, ' ').trim();
    };
    const hit = pick('#ikGpCount') || pick('#ikCount') || pick('#dirCount') || pick('#ikResultsTitle');
    if (hit) { dfSheetPeekCache = hit; return hit; }
    /* 접힌 상태에서는 시트 내용이 display:none 이라 위에서 못 읽는다 — 접히기 직전에 읽어 둔 한 줄을 그대로 쓴다 */
    return dfSheetPeekCache || L5('매장 목록', 'Store list', 'Danh sách quán', '店舗一覧', '店家清單');
  }
  function dfSheetSyncPeek() {
    const el = document.getElementById('dfSheetPeekT');
    if (el) el.textContent = dfSheetPeekText();
    const f = dfFrontEl();
    const grab = f && f.querySelector('.df-sheet-grab');
    const collapsed = dfSheetIsCollapsed();
    if (grab) {
      grab.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      grab.setAttribute('aria-label', collapsed
        ? L5('시트 펼치기', 'Expand panel', 'Mở rộng bảng', 'シートを開く', '展開面板')
        : L5('시트 접기 — 지도 크게 보기', 'Collapse panel — see the map', 'Thu gọn bảng — xem bản đồ', 'シートを閉じる — 地図を広く', '收合面板 — 放大地圖'));
    }
    const peek = document.getElementById('dfSheetPeek');
    if (peek) peek.setAttribute('aria-expanded', collapsed ? 'true' : 'false');
  }
  function dfSheetReset() {
    dfSheetDrag = null;
    const f = dfFrontEl();
    if (f) f.classList.remove('df-sheet-collapsed');
    dfSheetSyncPeek();
  }
  /* keepScroll: 현재 스크롤을 기억/복원하지 않고 상태만 바꾼다(검색 후 결과로 이동할 때 등) */
  function dfSheetSetCollapsed(collapsed, opts) {
    const f = dfFrontEl();
    if (!f) return;
    opts = opts || {};
    /* 매장 상세를 보는 중에는 시트를 접지 않는다 — 상세는 화면 맨 위를 채운다 (2026-12-22) */
    if (collapsed && dfDetail) { dfSheetSyncPeek(); return; }
    if (dfSheetIsCollapsed() === !!collapsed) { dfSheetSyncPeek(); return; }
    if (collapsed) {
      dfSheetMeasureHeader();
      if (!opts.keepScroll) {
        try { dfSheetPrevScroll = window.scrollY || window.pageYOffset || 0; } catch (e) { dfSheetPrevScroll = 0; }
      }
      if (opts.hist) { try { dfHistPushSheet(); } catch (e) {} }
      /* 접기 직전에 시트가 보이는 상태에서 한 줄 요약을 먼저 읽어 둔다(접힌 뒤엔 시트 내용이 display:none) */
      dfSheetSyncPeek();
      f.classList.add('df-sheet-collapsed');
      dfSheetSyncPeek();
      if (!opts.keepScroll) {
        dfScrollInstant(0);
      }
      /* 접힌 뒤 레이아웃·스크롤이 자리 잡은 다음 헤더 높이를 다시 실측한다(--df-hdr-h) */
      try { requestAnimationFrame(function () { dfSheetMeasureHeader(); }); } catch (e) { setTimeout(dfSheetMeasureHeader, 16); }
      setTimeout(dfSheetMeasureHeader, 60);
    } else {
      f.classList.remove('df-sheet-collapsed');
      dfSheetSyncPeek();
      if (!opts.keepScroll) {
        dfScrollInstant(dfSheetPrevScroll || 0);
      }
      if (opts.hist) { try { dfHistPopSheet(); } catch (e) {} }
    }
    const redraw = function () { try { if (dfMap) dfMap.invalidateSize(); } catch (e) {} };
    try { requestAnimationFrame(redraw); } catch (e) { setTimeout(redraw, 16); }
    setTimeout(redraw, 80);
    setTimeout(redraw, 280);
  }
  function dfSheetWireOnce() {
    if (dfSheetWired) return;
    dfSheetWired = true;
    /* 핸들·접힌 요약 바 드래그 시작 */
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const t = e.target;
      if (!t || !t.closest || !dfFrontEl()) return;
      const handle = t.closest('.df-sheet-grab, .df-sheet-peek');
      if (!handle) return;
      dfSheetDrag = { id: e.pointerId, y: e.clientY, x: e.clientX, t: Date.now(), moved: false, collapsed: dfSheetIsCollapsed(), handle: handle };
    });
    document.addEventListener('pointermove', function (e) {
      if (!dfSheetDrag || e.pointerId !== dfSheetDrag.id) return;
      const dy = e.clientY - dfSheetDrag.y;
      const dx = e.clientX - dfSheetDrag.x;
      if (!dfSheetDrag.moved && (Math.abs(dy) >= 8 || Math.abs(dx) >= 14)) {
        dfSheetDrag.moved = true;
        if (dfSheetDrag.handle) dfSheetDrag.handle.classList.add('is-dragging');
      }
      if (dfSheetDrag.moved && Math.abs(dy) > Math.abs(dx) && e.cancelable) {
        try { e.preventDefault(); } catch (err) {}
      }
    }, { passive: false });
    const finish = function (e) {
      if (!dfSheetDrag || (e.pointerId != null && e.pointerId !== dfSheetDrag.id)) return;
      const d = dfSheetDrag;
      dfSheetDrag = null;
      if (d.handle) d.handle.classList.remove('is-dragging');
      if (!d.moved) return; /* 가만히 누른 탭은 click 핸들러가 처리 */
      const dy = (e.clientY || 0) - d.y;
      const dt = Date.now() - d.t;
      dfSheetSuppressClick = Date.now() + 400;
      const fast = dt < 300 && Math.abs(dy) >= 16;
      if (!d.collapsed) {
        if (dy >= 28 || (fast && dy >= 16)) dfSheetSetCollapsed(true, { hist: true });
      } else {
        if (dy <= -24 || (fast && dy <= -14)) dfSheetSetCollapsed(false, { hist: true });
      }
    };
    document.addEventListener('pointerup', finish);
    document.addEventListener('pointercancel', function () {
      if (!dfSheetDrag) return;
      if (dfSheetDrag.handle) dfSheetDrag.handle.classList.remove('is-dragging');
      dfSheetDrag = null;
    });
    /* 한 번 탭(클릭) → 접기/펼치기 토글 */
    document.addEventListener('click', function (e) {
      const t = e.target;
      if (!t || !t.closest || !dfFrontEl()) return;
      const h = t.closest('.df-sheet-grab, .df-sheet-peek');
      if (!h) return;
      e.preventDefault();
      if (Date.now() < dfSheetSuppressClick) return;
      dfSheetSetCollapsed(!dfSheetIsCollapsed(), { hist: true });
    });
    /* 키보드 Enter/Space 로도 토글 */
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const t = e.target;
      if (!t || !t.closest || !dfFrontEl()) return;
      if (!t.closest('.df-sheet-grab, .df-sheet-peek')) return;
      e.preventDefault();
      dfSheetSetCollapsed(!dfSheetIsCollapsed(), { hist: true });
    });
    window.addEventListener('resize', function () {
      if (dfSheetIsCollapsed()) dfSheetMeasureHeader();
    });
    window.addEventListener('orientationchange', function () {
      if (dfSheetIsCollapsed()) setTimeout(dfSheetMeasureHeader, 120);
    });
    try {
      if (window.visualViewport) window.visualViewport.addEventListener('resize', function () {
        if (dfSheetIsCollapsed()) dfSheetMeasureHeader();
      });
    } catch (e) {}
  }

  /* 목록 카드·지도 팝업에서 「매장 정보」를 누르면 다크 모달 대신 지도 아래 밝은 바텀 시트로 (2026-12-21) */
  window.KAMF_STORE_DETAIL_BY_ID = function (id, opts) {
    let raw = null;
    try { raw = (window.KAMF_IKSAN && window.KAMF_IKSAN.getItem) ? window.KAMF_IKSAN.getItem(id) : null; } catch (e) { raw = null; }
    if (!raw) return false;
    dfSgHide();
    dfShowDetail(dfSgFromIk(raw));
    if (opts && opts.focusRate) {
      const rr = document.getElementById('dfDtRates');
      if (rr && rr.scrollIntoView) { try { rr.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }
    }
    return true;
  };

  /* ── 통합 검색 카드 동의 → 3갈래 즉시 분기 (2026-12-18 확정) ──
     소상공인(매장) → 캄프 사장님 AI 매니저
     중소기업(기업) → 도도 오피스(aidodo.kr/office/) · KR-OFFICE — CS·영업·업무
     공공기관 → 퍼블릭(공공 전담 · KR-OFFICE 공공트랙) — CS·조달·유지보수
     업체 본인이 대표·위임 담당자임을 확인하고 연락처를 넣어 동의한 건만 POST /v1/kamf/consents 로 접수한다. */
  let gpcItem = null;

  function gpcT(kind) {
    if (kind === 'sme') {
      return {
        title: L5('우리 기업 AI 무료 시작', 'Start AI for our company — free start', 'Bắt đầu AI cho doanh nghiệp — miễn phí', '企業のAI開始 — 無料開始', '我們企業開始 AI — 免費開始'),
        lead: L5('로그인하면 cs.aidodo.kr · 도도 오피스(KR-OFFICE)가 기업 CS부터 영업·협업을 이어서 맡습니다. 첫 3개월 무료 시범입니다.', 'Once you sign in, cs.aidodo.kr · Dodo Office (KR-OFFICE) takes over corporate customer service, sales and collaboration. The first 3 months are a free trial.', 'Khi đăng nhập, cs.aidodo.kr · Dodo Office (KR-OFFICE) tiếp nhận CS doanh nghiệp, bán hàng và cộng tác. 3 tháng đầu dùng thử miễn phí.', 'ログインすると、cs.aidodo.kr・ドドオフィス（KR-OFFICE）が企業CSから営業・協業まで引き受けます。最初の3か月は無料パイロットです。', '登入後，由 cs.aidodo.kr · 도도 오피스（KR-OFFICE）承接企業客服、業務與協作。前 3 個月免費試辦。'),
        route: L5('연결: cs.aidodo.kr · 도도 오피스(KR-OFFICE) — 기업 CS·영업·협업', 'Route: cs.aidodo.kr · Dodo Office (KR-OFFICE) — corporate CS, sales and collaboration', 'Kết nối: cs.aidodo.kr · Dodo Office (KR-OFFICE) — CS, bán hàng, cộng tác', '連携先：cs.aidodo.kr・ドドオフィス（KR-OFFICE）— 企業CS・営業・協業', '連結：cs.aidodo.kr · 도도 오피스（KR-OFFICE）— 企業客服 · 業務 · 協作'),
      };
    }
    if (kind === 'public') {
      return {
        title: L5('공공기관 AI 무료 상담', 'Public agency AI consultation — free', 'Tư vấn AI cho cơ quan công — miễn phí', '公共機関のAI相談 — 無料', '公共機構 AI 諮詢 — 免費'),
        lead: L5('접수하면 퍼블릭(공공 전담 · KR-OFFICE 공공트랙)이 CS·조달·유지보수를 이어서 맡습니다.', 'Once you request, Public (the dedicated public track at KR-OFFICE) takes over CS, procurement and maintenance.', 'Khi gửi yêu cầu, Public (bộ phận công riêng · KR-OFFICE công track) tiếp nhận CS, đấu thầu và bảo trì.', '申し込むと、パブリック（公共専任・KR-OFFICE 公共トラック）がCS・調達・保守を引き受けます。', '提交後，由 퍼블릭（公共專責 · KR-OFFICE 公共軌道）承接客服、採購與維護。'),
        route: L5('연결: 퍼블릭 — 공공 전담 · KR-OFFICE 공공트랙', 'Route: Public — dedicated public track, KR-OFFICE', 'Kết nối: Public — bộ phận công riêng, KR-OFFICE', '連携先：パブリック — 公共専任・KR-OFFICE 公共トラック', '連結：퍼블릭 — 公共專責 · KR-OFFICE 公共軌道'),
      };
    }
    return {
      title: L5('내 가게 AI 무료 시작', 'Start AI free for my store', 'Bắt đầu miễn phí AI cho quán của tôi', '自店のAIを無料開始', '免費開始我的店家 AI'),
      lead: L5('로그인하면 캄프(kamf.aidodo.kr) 사장님 AI 매니저가 예약·문의·응대를 이어서 맡습니다. 기본 캄프 무료 · 추가 기능만 쓸 때 가격 표시.', 'Once you sign in, the KAMF (kamf.aidodo.kr) owner AI manager handles bookings, enquiries and replies. Basic KAMF free · add-on prices shown only when used.', 'Khi đăng nhập, trợ lý AI chủ quán KAMF (kamf.aidodo.kr) nhận đặt chỗ, câu hỏi và trả lời. KAMF cơ bản miễn phí · chỉ hiện giá tính năng thêm khi dùng.', 'ログインすると、KAMF（kamf.aidodo.kr）のオーナーAIマネージャーが予約・問い合わせ・応対を引き受けます。基本KAMF無料・追加機能のみ使うときに価格表示。', '登入後，由 KAMF（kamf.aidodo.kr）老闆 AI 經理承接訂位、詢問與應對。基本 KAMF 免費 · 加值功能只在使用時顯示價格。'),
      route: L5('연결: 캄프(kamf.aidodo.kr) 사장님 AI 매니저 — 기본 캄프 무료', 'Route: KAMF (kamf.aidodo.kr) owner AI manager — basic KAMF free', 'Kết nối: trợ lý AI chủ quán KAMF (kamf.aidodo.kr) — KAMF cơ bản miễn phí', '連携先：KAMF（kamf.aidodo.kr）オーナーAIマネージャー — 基本KAMF無料', '連結：KAMF（kamf.aidodo.kr）老闆 AI 經理 — 基本 KAMF 免費'),
    };
  }

  function gpcSubmitLabel() {
    return L5('무료로 시작하기', 'Start free', 'Bắt đầu miễn phí', '無料で開始', '免費開始');
  }
  /* 2026-12-21 — 로그인한 사장님은 로그인이 곧 동의: 체크박스·연락처 없이 바로 시작한다. */
  function gpcSessionNow() {
    const s = aidodoSessionNow();
    return (s && s.authenticated) ? s : null;
  }

  function ensureGpConsentModal() {
    let el = document.getElementById('gpConsentModal');
    if (el) return el;
    el = document.createElement('div');
    el.className = 'modal';
    el.id = 'gpConsentModal';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'gpConsentTitle');
    el.hidden = true;
    el.innerHTML = '<div class="modal-veil" data-gpc-close></div>' +
      '<div class="modal-card" role="document">' +
        '<div class="modal-head"><div>' +
          '<h3 id="gpConsentTitle"></h3>' +
          '<p><b id="gpConsentStore"></b> · <span id="gpConsentLead"></span></p>' +
        '</div>' +
        '<button type="button" class="modal-x" data-gpc-close aria-label="닫기">✕</button></div>' +
        '<div class="modal-body">' +
          '<div id="gpConsentForm">' +
            '<p id="gpConsentRoute" class="gp-consent-route"></p>' +
            '<label class="cbox owner"><input type="checkbox" id="gpConsentOwner"><span><b id="gpConsentOwnerT"></b><span id="gpConsentOwnerD"></span></span></label>' +
            '<div class="consent-link-grid"><label class="consent-f wide"><span id="gpConsentContactL"></span>' +
              '<input type="text" id="gpConsentContact" autocomplete="email" inputmode="email"></label></div>' +
            '<p class="modal-note" id="gpConsentNote"></p>' +
            '<p id="gpConsentStatus" class="gp-consent-status" role="status" aria-live="polite"></p>' +
            '<div class="modal-acts">' +
              '<button type="button" class="btn btn-ghost" data-gpc-close id="gpConsentCancel"></button>' +
              '<button type="button" class="btn btn-primary" id="gpConsentSubmit"></button>' +
            '</div>' +
          '</div>' +
          '<div id="gpConsentResult" hidden></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      const c = e.target && e.target.closest ? e.target.closest('[data-gpc-close]') : null;
      if (c) { e.preventDefault(); gpcClose(); try { dfHistPopOverlay('modal:gpConsentModal'); } catch (e2) {} return; }
      if (e.target && e.target.id === 'gpConsentSubmit') { e.preventDefault(); gpcSubmit(); }
    });
    el.addEventListener('keydown', function (e) { if (e.key === 'Escape') { gpcClose(); try { dfHistPopOverlay('modal:gpConsentModal'); } catch (e2) {} } });
    return el;
  }

  function gpcClose() {
    const el = document.getElementById('gpConsentModal');
    if (!el) return;
    el.classList.remove('open');
    el.hidden = true;
    document.body.style.overflow = '';
  }

  function gpcOpen(i) {
    const it = gpLast[i];
    if (!it) return;
    gpcItem = it;
    const sess = gpcSessionNow();
    const kind = gpKind(it).k;
    const T2 = gpcT(kind);
    const el = ensureGpConsentModal();
    el.querySelector('#gpConsentTitle').textContent = T2.title;
    el.querySelector('#gpConsentStore').textContent = it.name || '';
    el.querySelector('#gpConsentLead').textContent = T2.lead;
    el.querySelector('#gpConsentRoute').textContent = T2.route;
    const ownerCb = el.querySelector('#gpConsentOwner');
    const ownerLbl = ownerCb.closest('label');
    const contactWrap = el.querySelector('#gpConsentContact').closest('.consent-link-grid');
    el.querySelector('#gpConsentOwnerT').textContent = L5('나는 이 사업장(기관)의 대표이거나 위임받은 담당자입니다.', 'I am the owner or an authorised representative of this business (institution).', 'Tôi là chủ hoặc người được ủy quyền của cơ sở (cơ quan) này.', '私はこの事業所（機関）の代表または委任を受けた担当者です。', '我是本營業場所（機構）的代表人或獲授權承辦人。');
    el.querySelector('#gpConsentOwnerD').textContent = L5('아니라면 접수되지 않습니다.', 'Otherwise the request is not recorded.', 'Nếu không, yêu cầu sẽ không được ghi nhận.', 'そうでない場合、受け付けられません。', '否則不會受理。');
    el.querySelector('#gpConsentContactL').textContent = L5('연락처 (이메일 또는 전화 — 필수)', 'Contact (email or phone — required)', 'Liên hệ (email hoặc điện thoại — bắt buộc)', '連絡先（メールまたは電話 — 必須）', '聯絡方式（電子郵件或電話 — 必填）');
    const inp = el.querySelector('#gpConsentContact');
    inp.value = '';
    inp.placeholder = L5('예: name@company.co.kr 또는 010-0000-0000', 'e.g. name@company.co.kr or 010-0000-0000', 'Ví dụ: name@company.co.kr hoặc 010-0000-0000', '例：name@company.co.kr または 010-0000-0000', '例：name@company.co.kr 或 010-0000-0000');
    ownerCb.checked = false;
    const st = el.querySelector('#gpConsentStatus');
    st.textContent = '';
    st.className = 'gp-consent-status';
    const sub = el.querySelector('#gpConsentSubmit');
    sub.disabled = false;
    if (sess) {
      /* 로그인 = 동의 — 체크박스·연락처 없이 바로 시작한다. */
      ownerLbl.hidden = true;
      contactWrap.hidden = true;
      el.querySelector('#gpConsentNote').textContent = L5('로그인한 계정은 로그인이 곧 동의입니다 — 별도 체크·연락처 입력 없이 바로 시작합니다(' + String((sess.user || {}).email || '') + '). 유료 결제 동의는 결제 단계에서 따로 받습니다.', 'Your sign-in is the consent — you start right away with no extra checkbox or contact form (' + String((sess.user || {}).email || '') + '). Payment consent is collected separately at the payment step.', 'Đăng nhập là đồng ý — bắt đầu ngay, không cần tích thêm hay nhập liên hệ (' + String((sess.user || {}).email || '') + '). Đồng ý thanh toán được thu riêng ở bước thanh toán.', 'ログインがそのまま同意です — 追加チェック・連絡先入力なしで開始します（' + String((sess.user || {}).email || '') + '）。決済の同意は決済ステップで別に伺います。', '登入即為同意 —— 不需勾選或填聯絡方式就開始（' + String((sess.user || {}).email || '') + '）。付款同意會在付款時另行取得。');
      sub.textContent = L5('지금 바로 시작 (별도 동의 없음)', 'Start now — no extra consent', 'Bắt đầu ngay — không cần đồng ý thêm', '今すぐ開始（別同意なし）', '立即開始（不必另外同意）');
    } else {
      ownerLbl.hidden = false;
      contactWrap.hidden = false;
      el.querySelector('#gpConsentNote').textContent = L5('업체 본인이 직접 누른 신청만 접수합니다. 외부 메일 발송·유료 결제는 없습니다. 로그인한 사장님은 로그인이 곧 동의로 별도 체크 없이 바로 시작합니다.', 'Only requests pressed by the business itself are recorded. No external emails and no paid charges. Signed-in owners: your sign-in is the consent — no extra check.', 'Chỉ ghi nhận yêu cầu do chính cơ sở bấm. Không gửi email ra ngoài, không thu phí. Chủ quán đã đăng nhập: đăng nhập là đồng ý, không cần tích thêm.', '事業者本人が押した申請のみ受け付けます。外部メール送信・有料決済はありません。ログイン済みのオーナーはログインがそのまま同意で追加チェック不要です。', '只受理由企業本人按下的申請。不會對外寄送郵件，也不會收費。已登入的老闆：登入即為同意，不用再勾選。');
      sub.textContent = gpcSubmitLabel();
    }
    el.querySelector('#gpConsentCancel').textContent = L5('취소', 'Cancel', 'Hủy', 'キャンセル', '取消');
    el.querySelector('#gpConsentForm').hidden = false;
    el.querySelector('#gpConsentResult').hidden = true;
    el.hidden = false;
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
    try { dfHistPushOverlay('modal:gpConsentModal'); } catch (e) {}
    try { (sess ? sub : ownerCb).focus(); } catch (e) {}
    /* 로그인 사장님은 클릭 즉시 — 별도 확인 없이 접수한다. */
    if (sess) setTimeout(function () { if (el.classList.contains('open')) gpcSubmit(); }, 0);
  }

  function gpcShowResult(data, kind) {
    const el = ensureGpConsentModal();
    const ob = data.onboarding || {};
    const box = el.querySelector('#gpConsentResult');
    el.querySelector('#gpConsentForm').hidden = true;
    box.hidden = false;
    const url = ob.next_url || '';
    const linkLabel = ob.link_label || (kind === 'sme' ? L5('도도 오피스에서 이어서 진향', 'Continue in Dodo Office', 'Tiếp tục tại Dodo Office', 'ドドオフィスで続ける', '在 도도 오피스 繼續') : kind === 'public' ? L5('KR-OFFICE 공공트랙으로 이동', 'Open the KR-OFFICE public track', 'Mở track công KR-OFFICE', 'KR-OFFICE 公共トラックへ', '前往 KR-OFFICE 公共軌道') : L5('사장님 AI 매니저 열기', 'Open the owner AI manager', 'Mở trợ lý AI chủ quán', 'オーナーAIマネージャーを開く', '開啟老闆 AI 經理'));
    const steps = (ob.steps || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    box.innerHTML =
      '<div class="gp-res-ok">✓ ' + L5('접수 완료', 'Received', 'Đã tiếp nhận', '受け付けました', '已受理') + '</div>' +
      '<p class="gp-res-code">' + L5('접수 코드', 'Receipt code', 'Mã tiếp nhận', '受付コード', '受理編號') + ' <b>' + esc(data.receipt_code || '') + '</b>' + (data.duplicate ? ' · ' + L5('이미 접수됨', 'already received', 'đã tiếp nhận trước đó', '受付済み', '已受理') : '') + '</p>' +
      '<p class="gp-res-route">' + esc(ob.label || '') + '</p>' +
      (steps ? '<ol class="gp-res-steps">' + steps + '</ol>' : '') +
      '<div class="gp-res-acts">' +
        (url ? '<a class="btn btn-primary gp-res-go" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(linkLabel) + ' ↗</a>' : '') +
        (kind === 'public' ? '<a class="btn btn-ghost" href="https://kamf.aidodo.kr/#sector=public" target="_blank" rel="noopener">' + L5('KAMF 공공 창구 보기', 'Open the KAMF public counter', 'Xem quầy công KAMF', 'KAMF 公共窓口を見る', '查看 KAMF 公共窗口') + ' ↗</a>' : '') +
        '<button type="button" class="btn btn-ghost" data-gpc-close>' + L5('닫기', 'Close', 'Đóng', '閉じる', '關閉') + '</button>' +
      '</div>';
  }

  async function gpcSubmit() {
    if (!gpcItem) return;
    const el = ensureGpConsentModal();
    const st = el.querySelector('#gpConsentStatus');
    const setErr = function (m) { st.textContent = m; st.className = 'gp-consent-status is-err'; };
    const kind = gpKind(gpcItem).k;
    const sess = gpcSessionNow();
    let contact = '';
    let isEmail = false;
    if (sess) {
      /* 로그인 = 동의 — 체크박스·연락처 없이 로그인 계정 메일로 바로 접수한다. */
      contact = String((sess.user || {}).email || '').trim();
      isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact);
    } else {
      if (!el.querySelector('#gpConsentOwner').checked) {
        setErr(L5('대표이거나 위임받은 담당자임을 확인해 주세요.', 'Please confirm you are the owner or an authorised representative.', 'Hãy xác nhận bạn là chủ hoặc người được ủy quyền.', '代表または委任を受けた担当者であることを確認してください。', '請確認您是代表人或獲授權承辦人。'));
        try { el.querySelector('#gpConsentOwner').focus(); } catch (e) {}
        return;
      }
      const inp = el.querySelector('#gpConsentContact');
      contact = String(inp.value || '').trim();
      isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact);
      const isPhone = /^[+\d][\d\s()-]{5,}$/.test(contact);
      if (!contact || (!isEmail && !isPhone)) {
        setErr(L5('연락처를 이메일 또는 전화번호로 정확히 넣어 주세요.', 'Please enter a valid email or phone number as the contact.', 'Hãy nhập email hoặc số điện thoại hợp lệ.', '連絡先に正しいメールまたは電話番号を入力してください。', '請輸入正確的電子郵件或電話號碼。'));
        try { inp.focus(); } catch (e) {}
        return;
      }
    }
    const payload = {
      store_name: String(gpcItem.name || '').slice(0, 200),
      city: String(gpcItem.city || gpcItem.region || '').slice(0, 120) || undefined,
      country: String(gpcItem.country || '').slice(0, 60) || undefined,
      category: String(gpcItem.category || '').slice(0, 120) || undefined,
      language: (lang === 'ko' || lang === 'en' || lang === 'vi' || lang === 'ja' || lang === 'zh') ? lang : 'ko',
      contact_value: contact ? contact.slice(0, 200) : undefined,
      consent_ai_reply: true,
      consent_directory: true,
      entity_type: kind,
      source: sess ? ('kamf_login_' + kind) : ('kamf_search_' + kind),
      memo: (sess ? '로그인 사장님 — 로그인 = 동의 (검색 카드) · ' : 'KAMF 검색 결과 카드에서 동의 · ') + String(gpcItem.name || ''),
    };
    if (sess && sess.user && String(sess.user.name || '').trim()) payload.owner_name = String(sess.user.name).trim().slice(0, 80);
    if (gpcItem.record_id) payload.store_id = String(gpcItem.record_id).slice(0, 120);
    if (isEmail) payload.email = contact.slice(0, 160);
    const sub = el.querySelector('#gpConsentSubmit');
    sub.disabled = true;
    sub.textContent = L5('접수 중…', 'Sending…', 'Đang gửi…', '送信中…', '傳送中…');
    st.textContent = '';
    st.className = 'gp-consent-status';
    try {
      const ctrl = ('AbortController' in window) ? new AbortController() : null;
      const timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
      const res = await fetch(GP_CONSENT_API, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (timer) clearTimeout(timer);
      let data = {};
      try { data = await res.json(); } catch (e2) {}
      if (!res.ok || !data.ok) throw new Error(data.error || ('HTTP ' + res.status));
      gpcShowResult(data, kind);
    } catch (err) {
      setErr(L5('접수하지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 'Could not record it. Please try again shortly.', 'Không ghi nhận được. Hãy thử lại sau ít phút.', '受け付けませんでした。少し後にもう一度お試しください。', '未能受理。請稍後再試。'));
      sub.disabled = false;
      sub.textContent = gpcSubmitLabel();
    }
  }

  /* ── 검색 결과 화면 동기화 (2026-12-21) ─────────────────────────────
     지역 매장 목록(iksan)과 실시간 통합 검색(gp)을 한 기준으로 묶는다.
     · 지역 목록 0건 + 통합 검색 결과가 있거나 찾는 중이면 「0곳 · 찾지 못했습니다」를 숨기고
       통합 검색 결과를 맨 위 결과로 보여 준다.
     · AI 한 줄 요약은 통합 검색 결과가 도착하면 실제 건수로 다시 쓴다. */
  function dfSyncResultView() {
    if (!document.getElementById('dfFind')) return;
    const active = !!dfResActive;
    const local = dfResIk || 0;
    const hasText = !!dfResText;
    const gpQ = gpQuery || '';
    const gpUsable = !!(active && gpQ.length >= 2);
    const gpDone = gpUsable && gpDoneQ === gpQ;
    const gpCount = gpDone ? (gpDoneCount || 0) : 0;
    const gpPending = gpUsable && !gpDone;
    const localEmpty = active && local === 0;
    const hideLocalEmpty = localEmpty && gpUsable && (gpPending || gpCount > 0);
    /* 2026-12-22 — 기본 첫 화면은 3섹션 가로 캐러셀만. 전체 목록은 더보기·검색·칩을 눌렀을 때 그대로 나온다. */
    const home = dfRenderHome3();

    const head = document.querySelector('#dirFront .ik-results-head');
    const ikNote = document.getElementById('ikNote');
    const ikGrid = document.getElementById('ikGrid');
    const empty = document.getElementById('dirEmpty');
    const box = document.getElementById('ikGp');
    const note = document.getElementById('ikGpNote');
    const grid = document.getElementById('ikGpGrid');
    const cnt = document.getElementById('ikGpCount');

    if (head) head.hidden = hideLocalEmpty || home;
    if (ikGrid) ikGrid.hidden = hideLocalEmpty || home;
    if (ikNote) ikNote.hidden = (hideLocalEmpty || home) ? true : dfIkNoteWasHidden;
    if (home) { const moreEl = document.getElementById('ikMore'); if (moreEl) moreEl.hidden = true; }
    if (empty) empty.hidden = true;   /* 빈 상태 문구는 AI 한 줄 요약 하나로 통일 */

    if (gpUsable && gpPending) {
      if (box) box.hidden = false;
      if (cnt) cnt.textContent = '';
      if (note) note.textContent = L5('“' + (dfResText || gpQ) + '” 관련 매장을 찾고 있습니다…', 'Looking for “' + (dfResText || gpQ) + '”…', 'Đang tìm “' + (dfResText || gpQ) + '”…', '「' + (dfResText || gpQ) + '」に合う店舗を探しています…', '正在尋找「' + (dfResText || gpQ) + '」相關店家…');
      if (grid && gpSkelQ !== gpQ) { grid.innerHTML = gpSkeletonHtml(); gpSkelQ = gpQ; }
      if (box) box.setAttribute('aria-busy', 'true');
    } else if (gpUsable && gpDone && gpCount > 0) {
      if (box) box.removeAttribute('aria-busy');
      if (box) box.hidden = false;
      if (note) note.textContent = '';
    } else if (gpUsable && gpDone && gpCount === 0) {
      if (box) { box.hidden = true; box.removeAttribute('aria-busy'); }
      if (note) note.textContent = '';
    } else if (!gpUsable) {
      if (box && !gpLast.length) box.hidden = true;
    }
    dfRenderAiNote();
    dfRenderLandmarks();
    dfSheetSyncPeek();
  }

  /* 사용자가 직접 검색(「AI로 찾기」·Enter·트렌드 칩·예시·조건 칩)했을 때만 결과 영역으로 이동한다.
     페이지 첫 로드·지역 자동 전환(animate=false)에서는 움직이지 않는다. */
  function dfScrollResultsNow(delay) {
    clearTimeout(dfScrollTimer);
    const run = function () {
      try {
        /* 검색 결과로 이동할 때 접힌 시트는 먼저 펼친다 */
        if (dfSheetIsCollapsed()) dfSheetSetCollapsed(false, { keepScroll: true });
        const host = document.querySelector('#dirFront .df-results') || document.getElementById('ikResultsTitle') || document.getElementById('dfAiNote') || document.getElementById('dfFind');
        if (!host) return;
        host.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (e) { try { host.scrollIntoView(); } catch (e2) {} }
    };
    dfScrollTimer = setTimeout(function () {
      try { requestAnimationFrame(run); } catch (e) { run(); }
    }, delay == null ? 60 : delay);
  }
  function dfScrollToResults() {
    dfUserSearchAt = Date.now();
    dfUserSearchQ = String(dirQuery || '').trim();
    dfScrollResultsNow(60);
  }

  function dfRunSearch(animate) {
    /* 삼성 키보드 등 한글 조합 중에는 input 이벤트가 늦거나 값이 비어 있다 —
       ‘AI로 찾기’를 눌렀을 때도 검색칸 값을 직접 읽어 조합 중 입력을 놓치지 않는다. */
    const liveInput = document.getElementById('dirSearch');
    if (liveInput && typeof liveInput.value === 'string') {
      const liveVal = liveInput.value;
      if (liveVal && liveVal !== dirQuery) { dirQuery = liveVal; dfRegionTried = ''; }
    }
    /* 전체 목록 검색을 시작하면 1곳 상세·후보 드롭다운은 닫는다 */
    if (dfDetail) dfExitDetailUi();
    if (dfSgOpen) dfSgHide();
    dfSyncSearchClear();
    /* 매장 이름이 다른 도시 매장이면 그 도시로 먼저 이동한다. */
    if (dfStoreNameJump(animate)) return;
    /* 검색어에 지역명(강남구·해운대구·제주시…)이 있으면 그 지역으로 넘어간 뒤 다시 돈다. */
    if (!dfRegionGuard(animate)) return;
    /* 이전 지역에서 열려 있던 연동 매장 핀·팝업을 먼저 걷어낸다 — 다른 지역 검색에 섞이지 않게. */
    if (dfMap) {
      dfSyncPilotMarkers();
      if (!dfPilotHere()) { try { dfMap.closePopup(); } catch (e) {} }
    }
    const eff = dfEffQuery();
    /* 검색어가 없어도 병원·주유소 칩은 라이브 통합 검색(places-search)으로 결과를 채운다 —
       해외(OSM) 데이터에는 주유소가 거의 없고 병원도 적어 지역 DB만으로는 결과가 비거나 빈약하다.
       해외 맛집 칩은 한글 '맛집' 대신 현지어/영문 대표 낱말('nhà hàng'·'restaurant')로 찾는다. */
    const effTxt = String(eff || '').trim();
    /* 검색어·칩·동행 조건이 있으면 기본 첫 화면(3섹션 캐러셀)에서 빠져나와 전체 목록을 그대로 보여 준다. */
    if (effTxt || dirChip || dirSit) dfHomeOpen = false;
    gpQuery = dfFoodWordQuery(effTxt) || effTxt || dfChipGpQuery();
    const intent = dfIntent(eff);
    /* 검색어에서 동을 인식했고 이미 그 시·군·구에 있으면 행정동 필터로 걸어 "그 동 매장"만 남긴다. */
    const det = dfDetect();
    const ikRegion = (window.KAMF_IKSAN && window.KAMF_IKSAN.region) ? window.KAMF_IKSAN.region() : '';
    const wantDong = (det && det.code && det.dong && ikRegion === det.code) ? det.dong : '';
    const all = DIR_ORDER.map(function (k) { return { key: k, m: dfMatch(k, intent) }; });
    /* 업종 칩(카페·맛집)도 실증 매장 카드에 같은 조건으로 건다 — 「카페」에서 한식당이 실증 매장으로 뜨지 않게. */
    if (dirChip) {
      all.forEach(function (r) {
        const b = plDataFor(r.key);
        let ok = false;
        if (dirChip === '비알코올') ok = b.tags.indexOf('cafe') >= 0 || /카페|커피|베이커리|디저트/.test(String(T(b.kind)));
        else if (dirChip === '음식') ok = b.type === 'restaurant';
        else if (dirChip === '숙박') ok = b.type === 'hotel' || (b.tags || []).indexOf('hotel') >= 0 || /호텔|숙박|리조트|모텔|펜션|게스트하우스|호스텔/.test(String(T(b.kind)));
        else if (dirChip === '병원') ok = /병원|의원|치과|한의원|clinic|hospital/i.test(String(T(b.kind)));
        else if (dirChip === '주유소') ok = /주유소|연료/.test(String(T(b.kind)));
        if (!ok) r.m.ok = false;
      });
    }
    if (dirSit) {
      all.forEach(function (r) {
        const reason = dfSituationReason(r.key, dirSit);
        if (reason) { r.m.reasons = [reason].concat(r.m.reasons); r.m.score += 3; }
        else { r.m.ok = false; }
      });
    }
    const matched = all.filter(function (r) { return r.m.ok; }).sort(function (a, b) { return b.m.score - a.m.score; });
    const matchedKeys = matched.map(function (r) { return r.key; });
    const active = !!(intent.text || dirChip || dirSit);
    /* 「케이알시스」·「KRSYS」 검색 — 결과 맨 위 공식 카드. 매장 수·정렬·필터는 그대로 둔다. */
    const krsysOn = dfKrsysQuery(dirQuery);
    const khit = document.getElementById('dfKrsysHit');
    if (khit) {
      if (krsysOn) { khit.innerHTML = dfKrsysHitHtml(); }
      khit.hidden = !krsysOn;
      if (!krsysOn) khit.innerHTML = '';
    }
    document.querySelectorAll('[data-dchip]').forEach(function (b) {
      const on = dirChip && b.dataset.dchip === dirChip;
      b.classList.toggle('is-on', !!on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.querySelectorAll('[data-dsit]').forEach(function (b) {
      const on = dirSit && b.dataset.dsit === dirSit;
      b.classList.toggle('is-on', !!on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const ikCount = (window.KAMF_IKSAN && window.KAMF_IKSAN.matchCount) ? window.KAMF_IKSAN.matchCount(eff, dirSit, wantDong, dirChip) : 0;
    /* 연동 매장은 그 매장이 있는 지역에서만 보인다. 다른 지역에서는 목록·검색·AI 요약 어디에도 올리지 않는다. */
    /* 사장님이 사이트에서 등록·연동한 매장(PLACE_DATA·DIR_ORDER)이 이 지역에 있으면 카드·핀을 보여 준다. */
    const pilotHere = !!(dfPilotKeys().length > 0 || (window.KAMF_IKSAN && window.KAMF_IKSAN.pilotHere && window.KAMF_IKSAN.pilotHere()));
    dfResActive = active;
    dfResIk = ikCount;
    dfResText = (intent.text || '');
    dfResPilot = pilotHere;
    /* 실증(사장님 연동) 매장 카드 — 검색 중에는 '실제로 일치하는 실증 매장'만 남긴다.
       일치가 없으면 카드 영역을 비우고, 결과는 아래 「공공데이터 매장」에서 보여 준다. */
    const grid = document.querySelector('#dirGrid');
    if (grid) {
      const hits = matched.filter(function (r) { return r.m.ok; });
      /* 검색어가 있을 때만, 실제로 일치하는 실증 매장 카드를 보여 준다.
         (기본 화면·칩만 눌렀을 때 특정 매장을 상단에 고정하지 않는다) */
      const showPilot = !!(intent.text && hits.length && pilotHere);
      const list = showPilot ? hits : [];
      grid.hidden = !showPilot;
      const head = document.getElementById('dirPilotHead');
      if (head) head.hidden = !showPilot;
      grid.innerHTML = list.map(function (r) {
        return dirCard(r.key, r.m.reasons.slice(0, 3).join(' · '));
      }).join('');
      document.querySelectorAll('#dirGrid .df-card').forEach(function (card) {
        card.classList.toggle('is-dim', false);
        card.classList.toggle('is-match', active);
      });
    }
    /* 실증 매장은 이 지역에 있을 때만 목록·핀·AI 요약에 들어간다. */
    const pilotHits = pilotHere ? matched : [];
    const pilotKeys = pilotHere ? matchedKeys : [];
    const cnt = document.querySelector('#dirCount');
    if (cnt) cnt.textContent = active
      ? (pilotHits.length
        ? L5('조건 일치 실증 매장 ' + pilotHits.length + '곳', pilotHits.length + ' pilot store(s) match', pilotHits.length + ' quán thí điểm phù hợp', '条件一致の実証店 ' + pilotHits.length + '店', '符合的實證店家 ' + pilotHits.length + ' 家')
        : L5('조건 일치 실증 매장 없음 · 아래 결과에서 확인', 'No pilot match · see the results below', 'Không có quán thí điểm phù hợp · xem kết quả bên dưới', '条件一致の実証店なし · 下の結果で確認', '無符合的實證店家 · 請看下方結果'))
      : dirCountText(DIR_ORDER.length, DIR_ORDER.length);
    const empty = document.querySelector('#dirEmpty');
    if (empty) empty.hidden = !(active && !pilotHits.length && !ikCount && !krsysOn);
    dfAiNote(intent, pilotHits, all, active, ikCount, eff, pilotHere, wantDong);
    /* 「케이알시스」 검색에서는 매장 0건 요약이 공식 카드와 모순되어 보이지 않게 한다(숫자·목록은 그대로). */
    if (krsysOn) {
      const aNote = document.querySelector('#dfAiNote');
      if (aNote) aNote.hidden = true;
    }
    if (dfScanned) dfScanArea(true, pilotKeys, active);
    else dfUpdatePins(active ? pilotKeys : [], active);
    try { window.KAMF_IKSAN && window.KAMF_IKSAN.run(eff, dirChip, wantDong, dirSit); } catch (e) {}
    const ikNoteNow = document.getElementById('ikNote');
    dfIkNoteWasHidden = !ikNoteNow || ikNoteNow.hidden;
    /* 실시간 통합 검색 — 520ms 디바운스(타이핑마다 호출 금지). 새 검색어면 이전 결과·완료 표시를 비운다. */
    if (gpQuery.length >= 2) {
      if (gpQuery !== gpPrevQuery || gpQuery !== gpLastQ) { gpDoneQ = ''; gpDoneCount = 0; }
      if (gpQuery !== gpLastQ) {
        gpLast = []; gpNextOffset = null; gpTotal = 0;
        gpSkelQ = '';
        gpClearPins();
        const gg = document.getElementById('ikGpGrid'); if (gg) gg.innerHTML = '';
        gpMoreReset();
      }
      gpSchedule();
    } else {
      gpDoneQ = ''; gpDoneCount = 0;
      gpClear();
    }
    /* 지역 목록이 0건이면 통합 검색 결과가 올라올 때까지 「0곳」·빈 안내를 숨긴다. */
    dfSyncResultView();
    if (animate && active) dfScrollToResults();
    if (animate && dfMap) {
      if (pilotKeys.length === 1) dfMapFocus(pilotKeys[0], true);
      else if (pilotKeys.length > 1) {
        dfProgramMove = true;
        try { dfMap.flyToBounds(L.latLngBounds(pilotKeys.map(function (k) { return [PLACE_DATA[k].lat, PLACE_DATA[k].lng]; })).pad(0.5), { duration: 0.6 }); } catch (e) {}
        setTimeout(function () { dfProgramMove = false; }, 800);
      }
    }
  }

  /* ---------- 지도 · 핀 · AI 스캔 · 상황 타겟팅 ---------- */
  let dfMap = null;
  let dfMarkers = {};
  let dfScanned = false;
  let dfScanInside = null;
  let dfProgramMove = false;
  /* 첫 화면 지도로 돌아올 때 바로 이 매장 좌표로 줌인하기 위한 예약값 (plBackToDir → dfInitMap) */
  let dfPendingFocus = null;

  function dfStatusPhrase(key) {
    const b = plDataFor(key);
    const st = plStateFor(key);
    const h = b.hours;
    if (st.kind === 'closed') return L5('휴무', 'Closed today', 'Nghỉ hôm nay', '本日定休', '今日公休');
    if (st.kind === 'open') return L5('지금 가능', 'Available now', 'Có thể ngay', '今すぐ可', '現在可');
    if (st.kind === 'break') return h.breakEnd + L5(' 오픈', ' open', ' mở cửa', ' オープン', ' 開放');
    if (st.kind === 'before') return h.open + L5(' 오픈', ' open', ' mở cửa', ' オープン', ' 開放');
    return L5('내일 ' + h.open + ' 오픈', 'opens ' + h.open + ' tomorrow', 'mở ' + h.open + ' mai', '明日 ' + h.open + ' オープン', '明日 ' + h.open + ' 開放');
  }
  function dfStatusTone(key) {
    const st = plStateFor(key);
    return st.kind === 'open' ? 'on' : (st.kind === 'break' || st.kind === 'before') ? 'wait' : 'off';
  }
  function dfTooltipLine(key) {
    const b = plDataFor(key);
    const parts = [dfStatusPhrase(key)];
    (b.features || []).slice(0, 2).forEach(function (f) { parts.push(T(f)); });
    return parts.join(' · ');
  }
  /* 실증(사장님 AI 연동) 매장은 확인된 속성으로만 매칭한다.
     확인된 속성이 없는 동행·분위기 조건(couple·friends·family·pet 등)은
     실증 매장을 끌어오지 않고 null 을 돌려준다 — 지어내지 않는다. */
  function dfSituationReason(key, sit) {
    const b = plDataFor(key);
    if (sit === 'solo') return b.solo ? T(b.solo) : null;
    if (sit === 'group') return b.groupNum ? L5('단체 ' + b.groupNum + '명까지', 'groups up to ' + b.groupNum, 'nhóm tới ' + b.groupNum + ' người', '団体' + b.groupNum + '名まで', '團體 ' + b.groupNum + ' 位以內') : null;
    if (sit === 'foreign') return b.type === 'spa'
      ? L5('응대 언어 베트남어·영어·한국어', 'staff languages Vietnamese, English, Korean', 'ngôn ngữ phục vụ Việt · Anh · Hàn', '対応言語 ベトナム語・英語・韓国語', '服務語言 越南語、英語、韓語')
      : L5('AI 안내 5개국어(KO·EN·VI·JA·ZH)', 'AI guidance in five languages (KO·EN·VI·JA·ZH)', 'AI hướng dẫn 5 ngôn ngữ (KO·EN·VI·JA·ZH)', 'AI案内5言語（KO・EN・VI・JA・ZH）', 'AI 說明 5 種語言（KO·EN·VI·JA·ZH）');
    if (sit === 'parents') return (b.floors && b.floors.length) ? L5('1층 실내 홀 자리', 'indoor seating on the ground floor', 'chỗ trong nhà tầng 1', '1階の店内席', '1 樓室內座位') : null;
    return null;
  }
  function dirSitLabel(k) {
    return {
      solo: L5('혼자', 'solo', 'một mình', 'ひとり', '一個人'),
      couple: L5('둘이·데이트', 'two / date', 'hai người / hẹn hò', 'ふたり・デート', '兩人·約會'),
      friends: L5('친구·모임', 'friends', 'bạn bè', '友人・集まり', '朋友·聚會'),
      family: L5('가족·아이', 'family / kids', 'gia đình / trẻ em', '家族・子ども', '家庭·小孩'),
      group: L5('단체·회식', 'group dinner', 'nhóm đông', '団体・宴会', '團體·聚餐'),
      foreign: L5('외국인', 'foreign guests', 'khách nước ngoài', '外国人', '外國客人'),
      pet: L5('반려동물', 'with pets', 'thú cưng', 'ペット', '寵物'),
      parents: L5('부모님과', 'with parents', 'cùng bố mẹ', '親と一緒', '與父母同行')
    }[k] || k;
  }
  function dfPinHTML(badge) {
    return '<span class="df-pin"><span class="df-pin-dot"></span></span>' +
      (badge ? '<b class="df-pin-badge">' + esc(badge) + '</b>' : '');
  }
  function dfIcon(badge) {
    return L.divIcon({ className: 'df-pinwrap', html: dfPinHTML(badge), iconSize: [28, 28], iconAnchor: [14, 14], popupAnchor: [0, -22], tooltipAnchor: [0, 0] });
  }
  function dfPopupHTML(key) {
    const b = plDataFor(key);
    return '<div class="df-pop">' +
      '<b>' + esc(T(b.name)) + '</b>' +
      '<span class="df-pop-cat">' + esc(T(b.kind)) + ' · ' + esc(T(b.area)) + '</span>' +
      '<p class="df-pop-line">' + esc(dfTooltipLine(key)) + '</p>' +
      '<p class="df-pop-addr">' + esc(T(b.addr)) + '</p>' +
      '<button type="button" class="pl-btn p" data-pstore="' + key + '">' + L5('매장 페이지 열기', 'Open the store page', 'Mở trang quán', '店舗ページを開く', '開啟店家頁') + ' →</button>' +
    '</div>';
  }
  /* 실증 매장 핀은 '조건에 실제로 맞는 매장'만 또렷하게 둔다.
     forceFilter 가 true 인데 맞는 매장이 하나도 없으면 전부 흐리게 한다 —
     예전에는 빈 목록을 "조건 없음"으로 읽어 다른 지역 핀이 남았다. */
  /* 실증(사장님 연동) 매장은 그 지역에 연동 매장이 있을 때만 지도에 올린다.
     연동 매장의 지역을 벗어나면 그 핀·팝업을 지도에서 완전히 뺀다 —
     다른 지역 목록 옆에 그 매장이 남아 있으면 그 지역 매장처럼 보이기 때문이다. */
  function dfPilotHere() {
    return dfPilotKeys().length > 0;
  }
  function dfAddPilotMarker(key) {
    if (!dfMap || dfMarkers[key]) return dfMarkers[key] || null;
    const b = PLACE_DATA[key];
    if (!b || !b.lat) return null;
    const m = L.marker([b.lat, b.lng], { icon: dfIcon(''), title: T(b.name), keyboard: true, riseOnHover: true }).addTo(dfMap);
    m.bindPopup(dfPopupHTML(key), { maxWidth: 270, minWidth: 200, closeButton: true, autoPanPadding: [24, 24] });
    m.bindTooltip(dfTooltipLine(key), { permanent: true, direction: 'auto', offset: [0, 0], className: 'df-pin-tip', opacity: 1 });
    m.on('click', function () { dfHighlightCard(key); });
    dfMarkers[key] = m;
    return m;
  }
  /* 지역이 바뀌거나 다른 지역을 검색할 때 — 연동 지역이 아니면 핀·팝업을 지도에서 빼고,
     다시 연동 지역으로 돌아오면 조건에 맞는 핀만 다시 올린다. */
  function dfSyncPilotMarkers() {
    if (!dfMap) return;
    const hereKeys = dfPilotKeys();
    Object.keys(dfMarkers).forEach(function (key) {
      if (hereKeys.indexOf(key) >= 0) return;
      const m = dfMarkers[key];
      if (!m) return;
      try { m.closePopup(); } catch (e) {}
      try { m.closeTooltip(); } catch (e) {}
      try { if (dfMap.hasLayer(m)) dfMap.removeLayer(m); } catch (e) {}
      delete dfMarkers[key];
    });
    hereKeys.forEach(function (key) {
      dfAddPilotMarker(key);
    });
  }
  function dfUpdatePins(matched, forceFilter) {
    if (!dfMap) return;
    const list = matched || [];
    const filtering = !!forceFilter || list.length > 0;
    Object.keys(dfMarkers).forEach(function (k) {
      const m = dfMarkers[k];
      const isMatch = !filtering || list.indexOf(k) >= 0;
      try {
        const badge = (dfScanned && dfScanInside && dfScanInside.indexOf(k) >= 0) ? dfStatusPhrase(k) : '';
        m.setIcon(dfIcon(badge));
        m.setPopupContent(dfPopupHTML(k));
      } catch (e) {}
      const el = m.getElement ? m.getElement() : null;
      if (el) { el.classList.toggle('is-dim', !isMatch); el.classList.toggle('is-match', isMatch); }
      if (isMatch) { try { m.setTooltipContent(dfTooltipLine(k)); m.openTooltip(); } catch (e) {} }
      else { try { m.closeTooltip(); } catch (e) {} try { m.closePopup(); } catch (e) {} }
    });
  }
  function dfHighlightCard(key) {
    document.querySelectorAll('#dirGrid .df-card').forEach(function (c) { c.classList.toggle('is-target', c.dataset.store === key); });
  }
  function dfMapFocus(key, scroll) {
    if (!dfMap || !dfMarkers[key]) return;
    const b = PLACE_DATA[key];
    /* 모바일에서 지도를 키워 핀·팝업이 함께 들어갈 자리를 만든다 (220px 높이로는 팝업이 잘리고 핀이 화면 밖으로 밀려난다) */
    const wrap = document.getElementById('dfMapWrap');
    if (wrap) wrap.classList.add('is-focus');
    try { dfMap.invalidateSize(); } catch (e) {}
    if (scroll) { const el = document.getElementById('dfMap'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    dfProgramMove = true;
    setTimeout(function () {
      try {
        dfMap.flyTo([b.lat, b.lng], 15, { duration: 0.7 });
        dfMap.once('moveend', function () {
          try {
            /* 팝업이 지도 위쪽에서 잘리지 않도록 핀을 아래쪽에 두고 연다 (모바일 포함) */
            dfMap.panInside(L.latLng(b.lat, b.lng), { paddingTopLeft: [18, 220], paddingBottomRight: [18, 24], animate: false });
            dfMarkers[key].openPopup();
          } catch (e) {}
        });
      } catch (e) {}
      setTimeout(function () { dfProgramMove = false; }, 800);
    }, scroll ? 240 : 0);
    dfHighlightCard(key);
  }
  function dfMapEnableScan() {
    const btn = document.querySelector('[data-dscan]');
    if (btn) { btn.classList.add('is-ready'); btn.removeAttribute('aria-disabled'); }
    const hint = document.querySelector('#dfScanHint');
    if (hint) hint.textContent = L5('이 영역을 다시 스캔할 수 있습니다', 'This area can be scanned again', 'Có thể quét lại khu vực này', 'この範囲をもう一度スキャンできます', '可以重新掃描這個範圍');
  }
  function dfScanArea(quiet, matched, filtered) {
    if (!dfMap) return;
    /* 사장님 모드처럼 지도가 숨겨진(크기 0) 상태에서 moveend 가 오면 getBounds 가 NaN 좌표로 던진다 — 조용히 건너뛴다 (2026-12-19) */
    let bounds;
    try { bounds = dfMap.getBounds(); } catch (e) { return; }
    if (!bounds) return;
    const inside = dfPilotKeys().filter(function (k) {
      if (!PLACE_DATA[k] || !PLACE_DATA[k].lat) return false;
      if (!bounds.contains([PLACE_DATA[k].lat, PLACE_DATA[k].lng])) return false;
      /* 업종·검색 조건이 걸려 있으면 그 조건에 맞는 실증 매장만 센다. */
      if (filtered && (!matched || matched.indexOf(k) < 0)) return false;
      return true;
    });
    dfScanned = true;
    dfScanInside = inside;
    dfUpdatePins(matched && matched.length ? matched : [], !!filtered);
    document.querySelectorAll('#dirGrid .df-card').forEach(function (card) {
      const k = card.dataset.store;
      const el = card.querySelector('[data-dstatus]');
      if (!el) return;
      const on = inside.indexOf(k) >= 0;
      el.hidden = !on;
      el.textContent = on ? dfStatusPhrase(k) : '';
      el.className = 'df-status ' + dfStatusTone(k);
    });
    const note = document.querySelector('#dfScanNote');
    if (note) {
      note.hidden = false;
      if (inside.length) {
        note.className = 'df-scan-note is-on';
        note.innerHTML = PL_ICON.chart + '<span><b>' + L5('지도 안 실증 매장 ' + inside.length + '곳', inside.length + ' pilot store(s) in this area', inside.length + ' quán thí điểm trong vùng', '範囲内の実証店 ' + inside.length + '店', '範圍內實證店家 ' + inside.length + ' 家') + '</b> — ' +
          inside.map(function (k) { return esc(T(plDataFor(k).name)) + ' · ' + esc(dfStatusPhrase(k)); }).join(' / ') + '</span>';
      } else {
        note.className = 'df-scan-note is-empty';
        note.innerHTML = '<span>' + L5('현재 지도 영역에 등록된 실증 매장이 없습니다', 'No pilot store is registered in this map area', 'Không có quán thí điểm nào trong vùng bản đồ này', '現在の地図範囲に登録された実証店はありません', '目前地圖範圍內沒有已登錄的實證店家') + '</span><button type="button" class="pl-btn" data-dfitall>' + L5('지역 전체 보기', 'Show the whole area', 'Xem toàn khu vực', '地域全体を見る', '查看整個地區') + '</button>';
      }
    }
    if (inside.length === 1 && !quiet) dfMapFocus(inside[0], false);
    try { window.KAMF_IKSAN && window.KAMF_IKSAN.scan(); } catch (e) {}
  }
  function dfFitAll() {
    if (!dfMap) return;
    dfScanned = false; dfScanInside = null;
    document.querySelectorAll('#dirGrid [data-dstatus]').forEach(function (el) { el.hidden = true; el.textContent = ''; });
    const note = document.querySelector('#dfScanNote');
    if (note) note.hidden = true;
    dfProgramMove = true;
    /* "전체 매장 보기"는 실증 매장 한 곳이 아니라 지금 고른 지역 전체로 돌아간다. */
    const rb = (window.KAMF_IKSAN && window.KAMF_IKSAN.regionBounds) ? window.KAMF_IKSAN.regionBounds() : null;
    try {
      if (rb && rb.length === 2) dfMap.flyToBounds(L.latLngBounds(rb).pad(0.03), { maxZoom: 12, duration: 0.6 });
    } catch (e) {}
    setTimeout(function () { dfProgramMove = false; }, 800);
    dfUpdatePins([], !!(dirQuery || dirChip || dirSit));
  }
  /* 지도를 못 불러왔을 때의 대체 목록 — 실증 매장은 그 지역에 있을 때만 보여 준다.
     다른 지역에서 그 매장이 목록에 남으면 그 지역 매장처럼 보이기 때문이다. */
  function dfRenderMapFallback() {
    const host = document.getElementById('dfMapFbList');
    if (!host) return;
    if (!dfPilotHere()) { host.innerHTML = ''; host.hidden = true; return; }
    host.hidden = false;
    host.innerHTML = dfPilotKeys().map(function (k) {
      const b = plDataFor(k);
      return '<button type="button" class="df-map-fb-item" data-pstore="' + k + '"><b>' + esc(T(b.name)) + '</b><span>' + esc(T(b.addr)) + '</span></button>';
    }).join('');
  }
  function dfMapFail() {
    dfRenderMapFallback();
    const wrap = document.getElementById('dfMapWrap');
    const fb = document.getElementById('dfMapFallback');
    if (wrap) wrap.classList.add('is-down');
    if (fb) fb.hidden = false;
    /* 지도가 없으면 AI 스캔은 쓸 수 없다 — 이유를 버튼과 안내줄에 그대로 적는다(눌리지 않는 버튼을 두지 않는다). */
    const sb = document.querySelector('[data-dscan]');
    if (sb) {
      sb.classList.remove('is-ready');
      sb.setAttribute('aria-disabled', 'true');
      sb.setAttribute('title', L5('지도를 불러오지 못해 AI 스캔을 쓸 수 없습니다. 아래 목록에서 매장을 확인하세요.', 'The map did not load, so AI scan is unavailable. Use the list below.', 'Không tải được bản đồ nên không dùng được AI quét. Hãy xem danh sách bên dưới.', '地図を読み込めないためAIスキャンは使えません。下の一覧をご利用ください。', '無法載入地圖，因此無法使用 AI 掃描。請看下方清單。'));
    }
    const hb = document.getElementById('dfScanHint');
    if (hb) hb.textContent = L5('지도를 불러오지 못해 AI 스캔을 쓸 수 없습니다. 목록에서 매장을 확인하세요.', 'The map did not load, so AI scan is unavailable. Use the list below.', 'Không tải được bản đồ nên không dùng được AI quét. Hãy xem danh sách.', '地図を読み込めないためAIスキャンは使えません。一覧をご利用ください。', '無法載入地圖，因此無法使用 AI 掃描。請看下方清單。');
    if (dfMap) {
      try { window.KAMF_IKSAN && window.KAMF_IKSAN.detach && window.KAMF_IKSAN.detach(dfMap); } catch (e) {}
      try { dfMap.remove(); } catch (e) {}
      dfMap = null;
    }
    gpLayer = null;
    gpPinsLayer = null;
  }
  function dfMapFailHide() {
    const wrap = document.getElementById('dfMapWrap');
    const fb = document.getElementById('dfMapFallback');
    if (wrap) wrap.classList.remove('is-down');
    if (fb) fb.hidden = true;
  }
  function dfInitMap() {
    const host = document.getElementById('dfMap');
    if (!host) return;
    if (dfMap) {
      try { window.KAMF_IKSAN && window.KAMF_IKSAN.detach && window.KAMF_IKSAN.detach(dfMap); } catch (e) {}
      try { dfMap.remove(); } catch (e) {}
      dfMap = null;
    }
    dfMeMarker = null;   /* 이전 지도와 함께 사라진 현위치 점 — 아래에서 다시 얹는다 */
    dfMarkers = {};
    dfScanned = false;
    dfScanInside = null;
    gpLayer = null;
    gpPinsLayer = null;
    if (typeof L === 'undefined' || !L.map) { dfMapFail(); return; }
    try {
      /* 모바일에서는 손가락이 지도 위에 닿으면 페이지 스크롤이 잡혀 "지도가 먹통"처럼 느껴졌다.
         처음에는 한 손가락 드래그를 꺼 두어 목록 스크롤이 지나가고, 지도를 한 번 누르면 드래그를 켠다. */
      const touchFirst = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      dfMap = L.map(host, { scrollWheelZoom: false, zoomControl: false, attributionControl: true, dragging: !touchFirst });
      /* 2026-12-21 · 팝업 박스가 열려 있어도 지도가 움직이게 — Leaflet 팝업 기본값은
         disableClickPropagation(래퍼: mousedown·touchstart·dblclick 정지)과 disableScrollPropagation(내용: wheel 정지)으로
         팝업 위 포인터·터치·휠을 지도에 전달하지 않는다. 팝업이 열릴 때마다 그 정지 리스너만 해제하고
         (닫기 ×·버튼·링크 클릭은 유지, 팝업 밖 지도 클릭은 기존 map click 핸들러가 .leaflet-popup 제외로 무시),
         팝업이 열린 동안은 휠 줌·모바일 드래그도 켠다. 닫으면 휠 줌은 원래(꺼짐)대로 되돌린다. */
      function dfPopupFreeDrag(popup) {
        try {
          const cont = popup && popup._container;
          const wrap = popup && popup._wrapper;
          const content = popup && popup._contentNode;
          /* Leaflet 1.9.4 는 팝업 '컨테이너'(.leaflet-popup)에 mousedown·touchstart·dblclick·contextmenu 정지를,
             내용 노드(.leaflet-popup-content)에 wheel 정지를 건다 — 둘 다 해제한다(contextmenu 정지는 유지). */
          if (cont && window.L && L.DomEvent) { try { L.DomEvent.off(cont, 'mousedown touchstart dblclick'); } catch (e) {} }
          if (wrap && window.L && L.DomEvent) { try { L.DomEvent.off(wrap, 'mousedown touchstart dblclick'); } catch (e) {} }
          if (content && window.L && L.DomEvent) { try { L.DomEvent.off(content, 'wheel'); } catch (e) {} }
        } catch (e) {}
      }
      dfMap.on('popupopen', function (e) {
        try {
          const p = e && e.popup;
          dfPopupFreeDrag(p);
          setTimeout(function () { dfPopupFreeDrag(p); }, 0);
          try { if (dfMap.dragging && !dfMap.dragging.enabled()) dfMap.dragging.enable(); } catch (e2) {}
          try { if (dfMap.scrollWheelZoom && !dfMap.scrollWheelZoom.enabled()) { dfMap.scrollWheelZoom.enable(); dfMap._dfWheelByPopup = true; } } catch (e3) {}
        } catch (err) {}
      });
      dfMap.on('popupclose', function () {
        try {
          if (dfMap._dfWheelByPopup) { dfMap._dfWheelByPopup = false; if (dfMap.scrollWheelZoom) dfMap.scrollWheelZoom.disable(); }
        } catch (e) {}
      });
      /* 줌 버튼은 지도 위 검색 오버레이와 겹치지 않게 왼쪽 아래로 — 구글 지도처럼 (+)·(−)만 둔다. */
      try { if (L.control && L.control.zoom) L.control.zoom({ position: 'bottomleft' }).addTo(dfMap); } catch (e) {}
      /* 사장님 모드에서처럼 지도가 숨겨진(높이·폭 0) 동안에는 flyTo 계열 애니메이션 중 unproject 가 NaN 좌표로 던진다(Leaflet).
         숨김이면 애니메이션 대신 즉시 이동(setView)으로 처리해 콜솔 에러를 없앤다 (2026-12-19). */
      (function guardHiddenFly(map) {
        const hidden = function () { const c = map.getContainer(); return !c || !c.offsetWidth || !c.offsetHeight; };
        const flyTo = map.flyTo.bind(map);
        const flyToBounds = map.flyToBounds.bind(map);
        map.flyTo = function (center, zoom, opts) {
          if (hidden()) { try { return map.setView(center, zoom || map.getZoom(), { animate: false }); } catch (e) { return map; } }
          return flyTo(center, zoom, opts);
        };
        map.flyToBounds = function (bounds, opts) {
          if (hidden()) {
            try {
              const c = bounds && bounds.getCenter ? bounds.getCenter() : null;
              if (c) return map.setView(c, Math.min(map.getZoom() || 12, 12), { animate: false });
            } catch (e) {}
            return map;
          }
          return flyToBounds(bounds, opts);
        };
      })(dfMap);
      if (touchFirst) {
        const enableDrag = function () {
          try { if (!dfMap || dfMap.dragging.enabled()) return; dfMap.dragging.enable(); } catch (e) { return; }
          /* 2026-12-23 — 지도 한가운데를 크게 가리던 3줄 안내를 짧은 1~2줄로 줄이고 2.6초 뒤 사라지게 한다. */
          toast(L5('손가락으로 지도 이동 · 목록은 지도 밖에서 넘기기', 'Drag the map · scroll the list by swiping outside it', 'Di chuyển bản đồ bằng ngón tay · cuộn danh sách ở ngoài bản đồ', '地図は指で移動 · 一覧は地図の外でスワイプ', '手指移動地圖 · 在地圖外滑動來捲動清單'), 2600);
          try { dfMap.off('click', enableDrag); } catch (e) {}
        };
        dfMap.on('click', enableDrag);
      }
      /* 지도 빈 영역 탭 → 열려 있는 하단 시트를 아래로 접어 지도를 크게 (2026-12-21).
         핀·라벨·팝업·컨트롤을 누른 경우는 기존 동작(매장 선택·팝업·확대)만 한다. */
      dfMap.on('click', function (ev) {
        const oe = ev && ev.originalEvent;
        const t = oe && oe.target;
        if (t && t.closest && t.closest('.leaflet-marker-icon, .kamf-pin-label, .leaflet-popup, .leaflet-control, .leaflet-tooltip')) return;
        if (dfSheetIsCollapsed()) return;
        dfSheetSetCollapsed(true, { hist: true });
      });
      /* 2026-12-26 — Esri World Street Map 이 한국 고배율(줌 14+)에서 회색 "Map data not yet available"
         빈 타일을 HTTP 200 으로 돌려줘(tileerror 폴백도 안 걸림) 표준 OpenStreetMap 타일로 교체.
         실제 확인: 용인·익산 줌 12~17 과 나트랑 모두 도로·건물·지명이 정상, 타일 응답도 가장 빠름(Fastly 엣지).
         OSM 표준이 막히면 OSM 프랑스(별도 CDN)로 조용히 폴백. */
      const FAST_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
      const OSM_TILES = 'https://a.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png';
      const tiles = L.tileLayer(FAST_TILES, {
        maxZoom: 19,
        maxNativeZoom: 19,
        keepBuffer: 4,
        updateWhenIdle: false,
        updateWhenZooming: false,
        attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
      });
      /* 2026-12-23 — 지도 타일이 하얗게 비던 문제 대응: 새 화면을 부를 때마다 "받은 타일"을 0으로 다시 세고,
         5초 안에 한 장도 못 받았거나 연속 오류가 나면 OSM → OSM 프랑스로 바꾸고, 그마저 실패하면 실패 안내로 넘긴다. */
      let okTiles = 0, badTiles = 0, tileFallback = false, tileWatch = null;
      const armTileWatch = function () {
        clearTimeout(tileWatch);
        tileWatch = setTimeout(function () {
          if (okTiles > 0) return;
          if (!tileFallback) {
            tileFallback = true; badTiles = 0;
            try { tiles.setUrl(OSM_TILES); } catch (e) { dfMapFail(); return; }
            armTileWatch();
          } else {
            try { tiles.redraw(); } catch (e) {}
          }
        }, 5000);
      };
      tiles.on('loading', function () { okTiles = 0; badTiles = 0; armTileWatch(); });
      tiles.on('load', function () { clearTimeout(tileWatch); });
      tiles.on('tileload', function () { okTiles++; });
      tiles.on('tileerror', function () {
        badTiles++;
        if (!okTiles && badTiles >= 2) {
          if (!tileFallback) {
            tileFallback = true; badTiles = 0;
            try { tiles.setUrl(OSM_TILES); } catch (e) { dfMapFail(); return; }
            armTileWatch();
          } else if (badTiles >= 4) dfMapFail();
        }
      });
      tiles.addTo(dfMap);
      /* 앱을 다시 열었을 때(WebView 복귀) 지도 칸 크기가 0으로 잡혀 타일이 비는 경우를 막는다. */
      try {
        document.addEventListener('visibilitychange', function () {
          if (document.visibilityState !== 'visible' || !dfMap) return;
          setTimeout(function () { try { dfMap.invalidateSize(); } catch (e) {} }, 120);
        });
      } catch (e) {}
      const pts = [];
      /* 실증 매장 핀은 그 지역에 연동 매장이 있을 때만 올린다(익산시). */
      const pilotHere0 = dfPilotHere();
      if (pilotHere0) dfPilotKeys().forEach(function (key) {
        const m = dfAddPilotMarker(key);
        if (m) pts.push([PLACE_DATA[key].lat, PLACE_DATA[key].lng]);
      });
      const focusKey = (dfPendingFocus && dfMarkers[dfPendingFocus]) ? dfPendingFocus : null;
      dfPendingFocus = null;
      dfProgramMove = true;
      /* 연동 매장이 없는 지역이면 지금 지역 경계(없으면 전국)에서 시작한다. */
      const homeBounds = pilotHere0 ? null : ((window.KAMF_IKSAN && window.KAMF_IKSAN.regionBounds) ? window.KAMF_IKSAN.regionBounds() : null);
      if (focusKey) dfMap.setView([PLACE_DATA[focusKey].lat, PLACE_DATA[focusKey].lng], DF_FOCUS_ZOOM);
      else if (homeBounds && homeBounds.length === 2) dfMap.fitBounds(L.latLngBounds(homeBounds).pad(0.10), { maxZoom: 12, animate: false });
      else if (pts.length) dfMap.setView(pts[0], 12);
      else dfMap.setView([36.4, 127.8], 6);
      dfMap.on('dragend', function () { dfMapEnableScan(); });
      dfMap.on('zoomend', function () { if (!dfProgramMove) dfMapEnableScan(); });
      dfMap.on('moveend', function () { if (dfScanned && !dfProgramMove) dfScanArea(true, []); });
      setTimeout(function () { try { dfMap.invalidateSize(); } catch (e) {} dfProgramMove = false; }, 600);
      setTimeout(function () { try { dfMap.invalidateSize(); } catch (e) {} }, 200);
      dfMapFailHide();
      dfUpdatePins([]);
      try { window.KAMF_IKSAN && window.KAMF_IKSAN.attach(dfMap); } catch (e) {}
      /* 화면을 다시 그려 지도가 새로 만들어졌어도 GPS 로 잡아 둔 현위치 점은 그대로 유지한다. */
      if (dfLastGps) dfShowMeMarker(dfLastGps.lat, dfLastGps.lng);
      /* 검증용 읽기 전용 훅 — 지도 중심·배율만 돌려준다 */
      window.KAMF_MAP_STATE = function () {
        try { const c = dfMap.getCenter(); return { lat: c.lat, lng: c.lng, zoom: dfMap.getZoom() }; }
        catch (e) { return null; }
      };
      /* 사장님 화면에서 「주변 매장 지도에서 보기」로 들어온 경우: 지도를 화면에 올리고 그 매장 핀을 연다 */
      if (focusKey) {
        dfHighlightCard(focusKey);
        setTimeout(function () {
          const el = document.getElementById('dfMap');
          if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
          setTimeout(function () {
            try { dfMap.invalidateSize(); } catch (e) {}
            try { dfMarkers[focusKey].openPopup(); } catch (e) {}
          }, 260);
        }, 120);
      }
    } catch (e) { dfMapFail(); }
  }

  /* AI 한 줄 요약 — 지역 매장 목록과 실시간 통합 검색 결과를 같은 기준으로 합쳐 보여 준다.
     내부 용어(통합 DB·외부 AI·사장님 AI 연동)와 기술 안내문은 손님 화면에 쓰지 않는다. (2026-12-21) */
  let dfNoteArgs = null;
  function dfAiNote(intent, matched, all, active, ikCount, effQuery, pilotHere, dongFilter) {
    dfNoteArgs = { intent: intent, matched: matched, all: all, active: active, ikCount: ikCount, effQuery: effQuery, pilotHere: pilotHere, dongFilter: dongFilter };
    dfRenderAiNote();
  }
  function dfRenderAiNote() {
    const box = document.querySelector('#dfAiNote');
    if (!box || !dfNoteArgs) return;
    if (!dfNoteArgs.active || dfKrsysQuery(dirQuery)) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    const S = dfNoteArgs;
    const intent = S.intent, matched = S.matched || [], dongFilter = S.dongFilter;
    const effQ = (S.effQuery != null) ? S.effQuery : dirQuery;
    const label = dirSit ? dirSitLabel(dirSit) : dirChip ? dirChipLabel(dirChip) : (intent.text || '');
    const ik = (typeof S.ikCount === 'number') ? S.ikCount
      : ((intent.text && window.KAMF_IKSAN && window.KAMF_IKSAN.matchCount) ? window.KAMF_IKSAN.matchCount(effQ, dirSit, dongFilter, dirChip) : 0);
    /* 지역 이름 — 해외는 구(区) 이름을 한국어 표기로 덧붙인다(도쿄 시부야구). */
    const dongKoOf = (function () {
      try {
        const d = window.KAMF_IKSAN && window.KAMF_IKSAN.detectRegion ? window.KAMF_IKSAN.detectRegion(dirQuery) : null;
        return (d && d.dong === dongFilter && d.dongKo) ? d.dongKo : '';
      } catch (e) { return ''; }
    })();
    const region = ((window.KAMF_IKSAN && window.KAMF_IKSAN.regionName) ? window.KAMF_IKSAN.regionName() : '') +
      (dongFilter ? ' ' + (dongKoOf || dongFilter) : '');
    const extNow = !!(window.KAMF_IKSAN && window.KAMF_IKSAN.isExt && window.KAMF_IKSAN.isExt());
    const areaWord = extNow
      ? L5('구 이름 인식', 'Ward detected', 'Nhận ra quận', '区名を認識', '辨識區名')
      : L5('동 이름 인식', 'Neighbourhood detected', 'Nhận ra phường', '行政洞を認識', '辨識行政區');
    const areaWhole = extNow
      ? L5(' · 이 구 전체 보기', ' · showing the whole ward', ' · xem toàn quận', ' · この区全体を表示', ' · 顯示此區全部')
      : L5(' · 이 동 전체 보기', ' · showing the whole neighbourhood', ' · xem toàn phường', ' · この洞全体を表示', ' · 顯示此行政區全部');
    /* 검색어에서 지역명·동 이름을 찾아 다른 지역(행정동)으로 넘어온 경우 그 사실을 먼저 밝힌다. */
    const hit0 = dfDetect();
    const moved = !!(hit0 && hit0.code && window.KAMF_IKSAN && window.KAMF_IKSAN.region() === hit0.code && (hit0.rest || '') !== dirQuery.trim());
    const regionArea = ((window.KAMF_IKSAN && window.KAMF_IKSAN.regionName) ? window.KAMF_IKSAN.regionName() : '') +
      ' ' + ((hit0 && (hit0.dongKo || hit0.dong)) || dongFilter || '');
    const dongNote = (moved && hit0.dong && dongFilter === hit0.dong)
      ? '<p class="df-ai-reg">' + areaWord + ': “' + esc(hit0.dongToken) + '” → ' + esc(regionArea) + (hit0.rest ? '' : areaWhole) + '</p>'
      : '';
    /* 지하철역 이름으로 지역을 옮긴 경우("강남역" → 강남구)는 역 이름을 그대로 검색어로 쓴다고 밝힌다. */
    const regStation = !!(hit0 && hit0.station);
    const regNote = (moved && !hit0.byDong && !(hit0.dong && dongFilter === hit0.dong))
      ? '<p class="df-ai-reg">' + (regStation
        ? L5('지하철역 인식: “' + hit0.token + '” → ' + hit0.sido + ' ' + hit0.name, 'Station detected: “' + hit0.token + '” → ' + hit0.sido + ' ' + hit0.name, 'Nhận ra ga tàu: “' + hit0.token + '” → ' + hit0.sido + ' ' + hit0.name, '駅名を認識: 「' + hit0.token + '」→ ' + hit0.sido + ' ' + hit0.name, '辨識地鐵站：「' + hit0.token + '」→ ' + hit0.sido + ' ' + hit0.name)
        : L5('지역명 인식: “' + hit0.token + '” → ' + hit0.sido + ' ' + hit0.name + (hit0.rest ? '' : ' · 이 지역 전체 보기'), 'District detected: “' + hit0.token + '” → ' + hit0.sido + ' ' + hit0.name + (hit0.rest ? '' : ' · showing the whole district'), 'Nhận ra khu vực: “' + hit0.token + '” → ' + hit0.sido + ' ' + hit0.name + (hit0.rest ? '' : ' · xem toàn khu vực'), '地域名を認識: 「' + hit0.token + '」→ ' + hit0.sido + ' ' + hit0.name + (hit0.rest ? '' : ' · この地域全体を表示'), '辨識地區名：「' + hit0.token + '」→ ' + hit0.sido + ' ' + hit0.name + (hit0.rest ? '' : ' · 顯示此地區全部'))) + '</p>'
      : '';

    /* 실시간 통합 검색(gp) 상태 — 같은 검색어의 결과가 도착했는지. */
    const gpQ = gpQuery || '';
    const hasText = !!intent.text;
    const gpUsable = !!(gpQ && gpQ.length >= 2);
    const gpDone = gpUsable && gpDoneQ === gpQ;
    const gpCount = gpDone ? (gpDoneCount || 0) : 0;
    const gpPending = gpUsable && !gpDone;
    const localN = Math.max(ik || 0, matched.length);
    const total = gpDone ? Math.max(gpCount, localN) : localN;
    const Lb = esc(label);
    let body;
    if (gpPending && total === 0) {
      body = L5('“' + Lb + '” 관련 매장을 찾고 있습니다…', 'Looking for “' + Lb + '”…', 'Đang tìm “' + Lb + '”…', '「' + Lb + '」に合う店舗を探しています…', '正在尋找「' + Lb + '」相關店家…');
    } else if (total > 0) {
      body = L5('“' + Lb + '” 관련 매장 ' + total + '곳을 찾았습니다.', 'Found ' + total + ' store(s) for “' + Lb + '”.', 'Đã tìm thấy ' + total + ' quán cho “' + Lb + '”.', '「' + Lb + '」に合う店舗を ' + total + ' 店見つけました。', '找到 ' + total + ' 家與「' + Lb + '」相關的店家。');
      if (matched.length) {
        body += ' ' + matched.map(function (r) { return esc(T(plDataFor(r.key).name)); }).join(', ');
      }
    } else {
      body = L5('현재 지역' + (region ? '(' + region + ')' : '') + '에서 “' + Lb + '”에 맞는 매장을 찾지 못했습니다. 다른 지역이나 다른 검색어로 찾아보세요.',
        'No store in ' + (region ? region + ' ' : 'this area ') + 'matches “' + Lb + '”. Try another area or search words.',
        'Không có quán nào' + (region ? ' ở ' + region : '') + ' phù hợp “' + Lb + '”. Hãy thử khu vực hoặc từ khoá khác.',
        (region ? region + 'で' : 'この地域で') + '「' + Lb + '」に合う店舗が見つかりませんでした。別の地域や検索語でお試しください。',
        (region ? region + '找不到' : '目前地區找不到') + '符合「' + Lb + '」的店家。請換個地區或搜尋字詞再試。');
    }
    box.classList.toggle('is-loading', !!(gpPending && total === 0));
    /* 추천 후보 1~5 비교 — 결과가 있을 때만, 확인된 값만. */
    const cmpList = total > 0 ? dfCompareCandidates(5) : [];
    const cmpHtml = cmpList.length ? dfCompareHtml(cmpList) : '';
    box.innerHTML =
      '<div class="df-ai-head">' + PL_ICON.ai + '<b>' + L5('AI 한 줄 요약', 'AI one-line summary', 'Tóm tắt một dòng của AI', 'AIの一行要約', 'AI 一行摘要') + '</b></div>' +
      dongNote + regNote +
      '<p class="df-ai-body">' + body + '</p>' + cmpHtml;
  }

  function dirChipLabel(k) {
    return {
      '음식': L5('맛집', 'Food', 'Món ăn', 'グルメ', '美食'),
      '비알코올': L5('카페', 'Cafe', 'Cà phê', 'カフェ', '咖啡'),
      '숙박': L5('호텔', 'Hotels', 'Khách sạn', 'ホテル', '飯店'),
      '호텔': L5('호텔', 'Hotels', 'Khách sạn', 'ホテル', '飯店'),
      'hotel': L5('호텔', 'Hotels', 'Khách sạn', 'ホテル', '飯店'),
      '병원': L5('병원', 'Hospitals', 'Bệnh viện', '病院', '医院'),
      '주유소': L5('주유소', 'Gas', 'Trạm xăng', 'ガソリン', '加油站')
    }[k] || k;
  }
  /* 병원·주유소 칩 → 라이브 통합 검색(places-search) 검색어. 해외·국내 모두 이 말로 결과가 확인되었다(2026-12-22 실측). */
  /* P0-2 categories.json — 칩→카테고리 ID · OSM/Overture/Google/Kakao 코드 · 5개 언어 라벨 (data/categories.json).
     여기서는 해외 도시 '맛집' 검색어(local_food_query: VN 'nhà hàng', JP 'レストラン', 그 외 'restaurant')를 읽는다. */
  let dfCategoriesData = null, dfCategoriesTried = false;
  function dfCategories() {
    if (!dfCategoriesTried) {
      dfCategoriesTried = true;
      try {
        fetch('data/categories.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
          if (j && j.categories) dfCategoriesData = j;
        }, function () {});
      } catch (e) {}
    }
    return dfCategoriesData;
  }
  /* 해외 도시 대표 음식 검색어 — 한글 '맛집'을 그대로 Google 에 보내면 한식당 위주로 돌아온다(2026-12-22 제보).
     해외(비한국) 도시에서는 현지어·영문 대표 낱말을 쓴다: 베트남 'nhà hàng', 그 외 'restaurant'. 국내는 ''(지역 DB로 충분). */
  function dfOverseasFoodQuery() {
    try {
      const m = (window.KAMF_IKSAN && window.KAMF_IKSAN.regionMeta) ? window.KAMF_IKSAN.regionMeta() : null;
      if (!m || !m.ext) return '';
      const g = String(m.group || ''), sido = String(m.sido || '');
      const cc = g.indexOf('EXT') === 0 ? g.slice(3) : '';
      const cat = dfCategories();
      const map = (cat && cat.local_food_query) || null;
      if (cc && map && Object.prototype.hasOwnProperty.call(map, cc)) return String(map[cc] || '');
      if (g === 'EXTVN' || /베트남|vietnam|việt nam/i.test(sido)) return 'nhà hàng';
      return (map && map.default) || 'restaurant';
    } catch (e) { return ''; }
  }
  /* 해외에서 사용자가 입력한 낱말이 '맛집' 같은 한글 업종 낱말뿐이면 null → 현지어 대표 낱말로 바꾼다. */
  function dfFoodWordQuery(s) {
    const q = String(s || '').trim().toLowerCase();
    if (!q) return '';
    return /^(맛집|음식|음식점|식당|맛집\s*추천|맛있는\s*곳|로컬\s*맛집)$/.test(q) ? dfOverseasFoodQuery() : '';
  }
  /* 업종 칩 → 라이브 통합 검색(places-search) 검색어.
     병원·주유소(2026-12-22) + 해외 도시의 맛집 칩(현지어/영문 대표 낱말 — 2026-12-22 추가). */
  function dfChipGpQuery() {
    if (!dirChip) return '';
    if (dirChip === '음식' || dirChip === '맛집') return dfOverseasFoodQuery();
    return ({ '병원': '병원', '주유소': '주유소' })[dirChip] || '';
  }

  /* ── 추천 후보 비교 (2026-12-22 의장 지시) ─────────────────────────────
     참고 스타일: 후보 1~5번을 「번호. 이름 — 왜 좋은지 1줄 [추천] + 주의점」으로 나란히 비교.
     확인된 값(업종·3사 종합 점수/리뷰·구글 평점·거리·영업시간·전화번호 유무)만 보여 준다. 없는 값은 지어내지 않는다. */
  let dfCmpList = [];
  function dfBasePoint() {
    try {
      const u = window.KAMF_USER_COORD;
      if (u && isFinite(Number(u.lat)) && isFinite(Number(u.lng))) return { lat: Number(u.lat), lng: Number(u.lng) };
      const g = window.KAMF_GEO_STATE;
      if (g && g.lat != null && g.lng != null && isFinite(Number(g.lat)) && isFinite(Number(g.lng))) return { lat: Number(g.lat), lng: Number(g.lng) };
    } catch (e) {}
    return null;
  }
  function dfDistM(lat, lng) {
    const b = dfBasePoint();
    const a = Number(lat), o = Number(lng);
    if (!b || !isFinite(a) || !isFinite(o) || Math.abs(a) > 90 || Math.abs(o) > 180 || (a === 0 && o === 0)) return null;
    return Math.round(Math.hypot((a - b.lat) * 111320, (o - b.lng) * 111320 * Math.cos(a * Math.PI / 180)));
  }
  function dfDistText(m) {
    if (m == null || !isFinite(m)) return '';
    if (m < 1000) return Math.max(10, Math.round(m / 10) * 10) + 'm';
    return (Math.round(m / 100) / 10) + 'km';
  }
  function dfCompareCandidates(n) {
    const lim = n || 5;
    const out = [];
    try {
      const ik = window.KAMF_IKSAN;
      if (ik && typeof ik.candidates === 'function' && (dfResIk || 0) > 0) {
        (ik.candidates(lim) || []).forEach(function (c) { if (c && c.name) out.push(c); });
      }
    } catch (e) {}
    if (!out.length) {
      (gpLast || []).slice(0, lim).forEach(function (s, i) {
        if (!s || !s.name) return;
        out.push({
          src: 'gp', idx: i, name: String(s.name), cat: s.category || '', addr: s.address || '',
          lat: s.lat, lng: s.lng, flag: 0, score: null,
          rating: gpStoreRating(s) > 0 ? gpStoreRating(s) : null,
          reviews: gpStoreReviews(s) > 0 ? gpStoreReviews(s) : null,
          hours: '', phone: '', dist: dfDistM(s.lat, s.lng)
        });
      });
    }
    return out;
  }
  function dfCmpWhy(c) {
    const bits = [];
    if (c.cat) bits.push(c.cat);
    if (c.score != null) bits.push(L5('KAMF 추천 ★' + Number(c.score).toFixed(1), 'KAMF score ★' + Number(c.score).toFixed(1), 'Điểm KAMF ★' + Number(c.score).toFixed(1), 'KAMF推薦 ★' + Number(c.score).toFixed(1), 'KAMF 推薦 ★' + Number(c.score).toFixed(1)) + (c.reviews ? L5(' · 리뷰 ' + Number(c.reviews).toLocaleString(), ' · ' + Number(c.reviews).toLocaleString() + ' reviews', ' · ' + Number(c.reviews).toLocaleString() + ' đánh giá', ' · 口コミ ' + Number(c.reviews).toLocaleString(), ' · 評論 ' + Number(c.reviews).toLocaleString()) : ''));
    else if (c.rating != null) bits.push((c.ratingSrc ? ({ google: 'Google', naver: 'NAVER', kakao: 'Kakao' }[c.ratingSrc] || '') + ' ' : '') + '★ ' + Number(c.rating).toFixed(1) + (c.reviews ? ' (' + Number(c.reviews).toLocaleString() + ')' : ''));
    if (c.flag === 1) bits.push(L5('백년가게', '100-year store', 'quán 100 năm', '百年店', '百年老店'));
    else if (c.flag === 2) bits.push(L5('백년소공인', '100-year maker', 'cơ sở 100 năm', '百年小工人', '百年小工匠'));
    if (!bits.length) bits.push(L5('검색 결과 상위', 'Top search result', 'Kết quả đầu bảng', '検索結果の上位', '搜尋結果前段'));
    return bits.join(' · ');
  }
  function dfCmpCaution(c) {
    const bits = [];
    if (c.dist != null) bits.push(L5('거리 ' + dfDistText(c.dist), dfDistText(c.dist) + ' away', 'cách ' + dfDistText(c.dist), '距離 ' + dfDistText(c.dist), '距離 ' + dfDistText(c.dist)));
    if (c.hours) bits.push(L5('영업시간 ' + c.hours, 'Hours ' + c.hours, 'Giờ ' + c.hours, '営業時間 ' + c.hours, '營業時間 ' + c.hours));
    else bits.push(L5('영업시간 정보 없음', 'no hours listed', 'chưa có giờ mở cửa', '営業時間情報なし', '無營業時間資訊'));
    if (c.src === 'ik' && !c.phone) bits.push(L5('전화번호 미등록', 'no phone listed', 'chưa có số điện thoại', '電話番号なし', '未登錄電話'));
    return bits.slice(0, 2).join(' · ');
  }
  function dfCompareHtml(list) {
    dfCmpList = list;
    const rows = list.map(function (c, i) {
      return '<li class="df-cmp-i' + (i === 0 ? ' is-rec' : '') + '">' +
        '<button type="button" class="df-cmp-b" data-cmp-idx="' + i + '">' +
          '<span class="df-cmp-n" aria-hidden="true">' + (i + 1) + '</span>' +
          '<span class="df-cmp-tx">' +
            '<span class="df-cmp-h"><b class="df-cmp-name">' + esc(c.name) + '</b>' + (i === 0 ? '<span class="df-cmp-tag">' + L5('추천', 'Pick', 'Đề xuất', 'おすすめ', '推薦') + '</span>' : '') + '</span>' +
            '<span class="df-cmp-why">' + esc(dfCmpWhy(c)) + '</span>' +
            '<span class="df-cmp-cau">' + L5('주의', 'Check', 'Lưu ý', '注意', '注意') + ' · ' + esc(dfCmpCaution(c)) + '</span>' +
          '</span>' +
        '</button></li>';
    }).join('');
    return '<div class="df-cmp" aria-label="' + L5('추천 후보 비교', 'Top picks compared', 'So sánh ứng viên hàng đầu', '候補比較', '推薦候選比較') + '">' +
      '<p class="df-cmp-t">' + PL_ICON.ai + '<b>' + L5('추천 후보 1~' + list.length, 'Top ' + list.length + ' picks compared', 'Top ' + list.length + ' ứng viên', '上位' + list.length + '件の比較', '前 ' + list.length + ' 名候選比較') + '</b><span>' + L5('확인된 값만 표시', 'verified facts only', 'chỉ giá trị đã xác nhận', '確認済みの値のみ', '僅顯示確認值') + '</span></p>' +
      '<ol class="df-cmp-list">' + rows + '</ol>' +
    '</div>';
  }
  function dfCmpOpen(i) {
    const c = dfCmpList[i];
    if (!c) return;
    if (c.src === 'gp') {
      const s = (gpLast || [])[c.idx];
      if (s) { try { dfShowDetail(dfSgFromGp(s)); } catch (e) {} }
      return;
    }
    try { if (window.KAMF_STORE_DETAIL_BY_ID && window.KAMF_STORE_DETAIL_BY_ID(c.id)) return; } catch (e) {}
    try { if (window.KAMF_IKSAN && window.KAMF_IKSAN.openDetail) window.KAMF_IKSAN.openDetail(c.id); } catch (e) {}
  }

  /* ── 주변 대표 랜드마크 — 거리 구간 2묶음 (2026-12-22 의장 지시) ─────────────
     현위치(없으면 지역 중심)에서 실제 좌표가 있는 랜드마크만 거리순으로
       묶음 1 「바로 옆 (500m 안팎)」 · 묶음 2 「조금 더 나간 곳 (500m~2km)」
     로 보여 준다. 데이터는 data/landmarks.json — api.aidodo.kr/v1/kamf/places-search
     실측 응답에서 랜드마크만 선별해 만든 것이다. 누르면 지도 포커스 + 상세가 열린다. */
  const DF_LMK_KIND = {
    mall: ['🛍️', '쇼핑몰', 'Shopping mall', 'Trung tâm mua sắm', 'ショッピングモール', '購物中心'],
    market: ['🏪', '시장', 'Market', 'Chợ', '市場', '市場'],
    square: ['🌳', '광장·공원', 'Square · park', 'Quảng trường · công viên', '広場・公園', '廣場 · 公園'],
    museum: ['🏛️', '박물관', 'Museum', 'Bảo tàng', '博物館', '博物館'],
    temple: ['🛕', '사원·사찰', 'Temple · pagoda', 'Chùa · đền', '寺院・寺', '寺廟'],
    church: ['⛪', '성당', 'Cathedral', 'Nhà thờ', '大聖堂', '教堂'],
    tower: ['🗼', '랜드마크 타워', 'Landmark tower', 'Tháp biểu tượng', 'ランドマークタワー', '地標塔'],
    club: ['🍸', '비치클럽', 'Beach club', 'Câu lạc bộ bãi biển', 'ビーチクラブ', '海灘俱樂部']
  };
  let dfLmkData = null, dfLmkLoading = false, dfLmkItems = [];
  function dfLmkKindLabel(k) { const a = DF_LMK_KIND[k]; if (!a) return ''; const i = LI[lang] != null ? LI[lang] : 0; return a[1 + Math.min(i, 4)] || a[1]; }
  function dfLmkKindIco(k) { const a = DF_LMK_KIND[k]; return a ? a[0] : '📍'; }
  function dfLmkEnsure() {
    if (dfLmkData || dfLmkLoading) return;
    dfLmkLoading = true;
    fetch('data/landmarks.json', { cache: 'force-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      dfLmkData = (j && j.regions) ? j.regions : {};
      dfLmkLoading = false;
      dfRenderLandmarks();
      try { dfRenderHome3(); } catch (e) {}
    }, function () { dfLmkLoading = false; });
  }
  function dfRenderLandmarks() {
    const box = document.getElementById('dfLandmarks');
    if (!box) return;
    /* 첫 화면(검색·조건·상세 없음)에서만 보여 준다 — 검색 결과 목록을 방해하지 않는다.
       기본 첫 화면은 3섹션 캐러셀(dfHome3)이 대표 명소를 맡으므로 그때는 숨긴다(더보기 후에 다시 보인다). */
    const active = !!(String(dirQuery || '').trim() || dirChip || dirSit || dfDetail) || dfHomeMode();
    if (active) { box.hidden = true; return; }
    if (!dfLmkData) { dfLmkEnsure(); box.hidden = true; return; }
    const region = (window.KAMF_IKSAN && window.KAMF_IKSAN.region) ? window.KAMF_IKSAN.region() : '';
    const reg = dfLmkData[region];
    if (!reg || !reg.items || !reg.items.length) { box.hidden = true; return; }
    let base = dfBasePoint();
    let baseTxt = '';
    if (base) baseTxt = L5('현위치 기준', 'from your location', 'theo vị trí của bạn', '現在地基準', '以您的定位為準');
    else if (reg.center) {
      base = { lat: reg.center[0], lng: reg.center[1] };
      baseTxt = L5((reg.name || region) + ' 중심 기준', 'from the ' + (reg.nameEn || region) + ' centre', 'theo trung tâm ' + (reg.name || region), (reg.name || region) + ' 中心基準', '以' + (reg.name || region) + '中心為準');
    }
    if (!base) { box.hidden = true; return; }
    const near = [], far = [];
    reg.items.forEach(function (it) {
      const la = Number(it.lat), lo = Number(it.lng);
      if (!isFinite(la) || !isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180 || (la === 0 && lo === 0)) return;
      const d = Math.round(Math.hypot((la - base.lat) * 111320, (lo - base.lng) * 111320 * Math.cos(la * Math.PI / 180)));
      if (d > 2000) return;
      (d <= 500 ? near : far).push(Object.assign({}, it, { dist: d }));
    });
    near.sort(function (a, b) { return a.dist - b.dist; });
    far.sort(function (a, b) { return a.dist - b.dist; });
    const n1 = near.slice(0, 8), n2 = far.slice(0, 12);
    if (!n1.length && !n2.length) { box.hidden = true; return; }
    dfLmkItems = n1.concat(n2);
    const rowHtml = function (it) {
      const idx = dfLmkItems.indexOf(it);
      const nm = lang === 'ko' ? (it.ko || it.en || it.name) : (it.en || it.ko || it.name);
      const kindLbl = dfLmkKindLabel(it.k);
      const rt = it.r ? ' · ★ ' + Number(it.r).toFixed(1) : '';
      return '<li><button type="button" class="df-lmk-i" data-lmk-idx="' + idx + '" title="' + esc(nm + ' · ' + kindLbl + rt) + '">' +
        '<span class="df-lmk-ico" aria-hidden="true">' + dfLmkKindIco(it.k) + '</span>' +
        '<b class="df-lmk-n">' + esc(nm) + '</b>' +
        '<span class="df-lmk-d">' + esc(dfDistText(it.dist)) + '</span>' +
      '</button></li>';
    };
    const groupHtml = function (title, sub, list, cls) {
      if (!list.length) return '';
      return '<div class="df-lmk-grp ' + cls + '">' +
        '<p class="df-lmk-gt"><b>' + title + '</b><span>' + sub + '</span></p>' +
        '<ul class="df-lmk-list">' + list.map(rowHtml).join('') + '</ul>' +
      '</div>';
    };
    box.innerHTML =
      '<div class="df-lmk-h"><b>' + L5('📍 주변 대표 랜드마크', '📍 Landmarks around here', '📍 Địa danh quanh đây', '📍 周辺の代表ランドマーク', '📍 周邊代表地標') + '</b><span>' + esc(baseTxt) + '</span></div>' +
      '<div class="df-lmk-gs">' +
        groupHtml(L5('바로 옆', 'Right nearby', 'Ngay bên cạnh', 'すぐ近く', '就在旁邊'), L5('500m 안팎', 'around 500m', 'khoảng 500m', '500m前後', '約 500m'), n1, 'is-near') +
        groupHtml(L5('조금 더 나간 곳', 'A little further', 'Xa hơn một chút', '少し足を伸ばして', '再走遠一點'), L5('500m~2km', '500m~2km', '500m~2km', '500m〜2km', '500m~2km'), n2, 'is-far') +
      '</div>';
    box.hidden = false;
  }
  function dfLmkOpen(i) {
    const it = dfLmkItems[i];
    if (!it) return;
    const nm = lang === 'ko' ? (it.ko || it.en || it.name) : (it.en || it.ko || it.name);
    const item = {
      src: 'gp', id: it.id, name: nm, category: [dfLmkKindLabel(it.k), it.catEn || ''].filter(Boolean).join(' · '),
      address: it.addr || '', lat: it.lat, lng: it.lng,
      rating: (typeof it.r === 'number' && it.r > 0) ? it.r : 0,
      review_count: (typeof it.n === 'number' && it.n > 0) ? it.n : 0,
      google_url: it.google_url || gpMapsHref({ name: nm, address: it.addr || '', lat: it.lat, lng: it.lng, google_place_id: gpValidPlaceId(it.id) ? it.id : '' }),
      entity_type: 'smb'
    };
    try { dfSgHide(); } catch (e) {}
    try { dfShowDetail(item); } catch (e) {}
  }

  /* ── 첫 화면 3섹션 가로 캐러셀 (2026-12-22 추가 지시 · Google Maps 모바일 참고) ────────
     "우리는 전부 풀어 갖고 밑에 내가 요구하지도 않는 그 매장을 다 보여 주고 있어" —
     기본 첫 화면(검색어·칩·필터·상세 없음)에서는 전체 978곳을 쏟아내지 않고
       ① 주변 핫플 둘러보기 — 검증된 place_id 맛집·카페 인기순 최대 8장
       ② 대표 명소 — data/landmarks.json 랜드마크 인기순 최대 8장
       ③ 숙박시설 — 검증된 호텔·리조트 인기순 최대 8장
     음 가로 스크롤 카드로만 보여 준다. 카드 탭 → 상세. 더보기/모든 호텔 보기·칩·검색어를 누르면 기존 목록 그대로. */
  let dfHomeOpen = false;   /* 「더보기 ›」로 전체 목록을 연 상태 (기본 첫 화면 아님) */
  let dfH3Hot = [], dfH3Lmk = [], dfH3Stay = [];
  function dfHomeMode() {
    if (dfHomeOpen) return false;
    if (String(dirQuery || '').trim() || dirChip || dirSit || dfDetail) return false;
    if (typeof mode !== 'undefined' && mode !== 'guest') return false;
    if (typeof plView !== 'undefined' && plView !== 'dir') return false;
    return true;
  }
  function dfH3ThumbHtml(it) {
    /* 첫 화면 3섹션 24곳 전용 실제 사진(assets/real-photos.js)을 최우선 — 업종 기본 이미지 재사용 제거 (2026-12-22). */
    const rp = (window.KAMF_REAL_PHOTO && it) ? window.KAMF_REAL_PHOTO(it) : '';
    if (rp) return '<div class="ik-thumb df-h3-th thumb-photo"><img src="' + esc(rp) + '" alt="' + esc((it && it.name) || '') + '" loading="lazy" decoding="async" data-fb="assets/thumbs/default.webp" onerror="KAMF_THUMB.fallback(this)"></div>';
    if (window.KAMF_THUMB && window.KAMF_THUMB.html) return window.KAMF_THUMB.html(it, 'ik-thumb df-h3-th');
    return '<div class="ik-thumb df-h3-th thumb-cat" aria-hidden="true"><img src="assets/thumbs/default.webp" alt="" loading="lazy"></div>';
  }
  function dfH3RateHtml(rating, count) {
    if (rating == null || !(Number(rating) > 0)) return '';
    return '<span class="df-h3-r">★ ' + Number(rating).toFixed(1) +
      (count ? '<i>' + L5('리뷰 ', 'reviews ', 'đánh giá ', '口コミ ', '評論 ') + Number(count).toLocaleString() + '</i>' : '') + '</span>';
  }
  function dfH3CardIk(kind, idx) {
    const it = (kind === 'stay' ? dfH3Stay : dfH3Hot)[idx];
    if (!it) return '';
    const parts = [it.catM, it.catS].filter(Boolean);
    /* '호텔 · 호텔' · '일반 음식점 · 음식점' 같은 겹침 표기는 한 번만 */
    const uniq = parts.filter(function (v, i) {
      if (parts.indexOf(v) !== i) return false;
      return !parts.some(function (w, j) { return j !== i && w.length > v.length && w.indexOf(v) >= 0; });
    });
    const cat = uniq.join(' · ') || it.catL || '';
    const sub = [cat, it.dist != null ? dfDistText(it.dist) : ''].filter(Boolean).join(' · ');
    return '<article class="df-h3-c" role="button" tabindex="0" data-h3-kind="' + kind + '" data-h3-idx="' + idx + '" aria-label="' + esc(it.name) + '">' +
      dfH3ThumbHtml(it) +
      '<div class="df-h3-b"><b class="df-h3-n">' + esc(it.name) + '</b>' +
        dfH3RateHtml(it.g_rating, it.g_count) +
        (sub ? '<span class="df-h3-s">' + esc(sub) + '</span>' : '') +
      '</div></article>';
  }
  function dfH3CardLmk(idx) {
    const it = dfH3Lmk[idx];
    if (!it) return '';
    const nm = lang === 'ko' ? (it.ko || it.en || it.name) : (it.en || it.ko || it.name);
    const kindLbl = dfLmkKindLabel(it.k);
    const sub = [kindLbl, it.dist != null ? dfDistText(it.dist) : ''].filter(Boolean).join(' · ');
    const pseudo = { id: it.id, google_place_id: it.google_place_id || it.id, name: nm, catL: '관광', catM: kindLbl, catS: kindLbl };
    return '<article class="df-h3-c" role="button" tabindex="0" data-h3-kind="lmk" data-h3-idx="' + idx + '" aria-label="' + esc(nm) + '">' +
      dfH3ThumbHtml(pseudo) +
      '<div class="df-h3-b"><b class="df-h3-n">' + esc(nm) + '</b>' +
        dfH3RateHtml(it.r, it.n) +
        (sub ? '<span class="df-h3-s">' + esc(sub) + '</span>' : '') +
      '</div></article>';
  }
  /* 3섹션을 그린다. 기본 첫 화면이 아니면 숨기고 false 를 돌려준다. */
  function dfRenderHome3() {
    const box = document.getElementById('dfHome3');
    if (!box) return false;
    if (!dfHomeMode()) { if (!box.hidden) { box.hidden = true; box.innerHTML = ''; } return false; }
    let sec = { hot: [], stay: [] };
    try { if (window.KAMF_IKSAN && window.KAMF_IKSAN.homeSections) sec = window.KAMF_IKSAN.homeSections(8) || sec; } catch (e) {}
    dfH3Hot = sec.hot || [];
    dfH3Stay = sec.stay || [];
    if (!dfLmkData) dfLmkEnsure();
    dfH3Lmk = [];
    try {
      const region = (window.KAMF_IKSAN && window.KAMF_IKSAN.region) ? window.KAMF_IKSAN.region() : '';
      const reg = dfLmkData && dfLmkData[region];
      if (reg && reg.items && reg.items.length) {
        let base = dfBasePoint();
        if (!base && reg.center) base = { lat: reg.center[0], lng: reg.center[1] };
        const arr = reg.items.filter(function (x) { return isFinite(Number(x.lat)) && isFinite(Number(x.lng)); }).map(function (x) {
          const d = base ? Math.round(Math.hypot((Number(x.lat) - base.lat) * 111320, (Number(x.lng) - base.lng) * 111320 * Math.cos(Number(x.lat) * Math.PI / 180))) : null;
          return Object.assign({}, x, { dist: d });
        });
        arr.sort(function (a, b) { return (b.n || 0) - (a.n || 0); });
        dfH3Lmk = arr.slice(0, 8);
      }
    } catch (e) { dfH3Lmk = []; }
    const MORE = L5('더보기', 'See more', 'Xem thêm', 'もっと見る', '查看更多') + ' ›';
    const row = function (title, sub, cards, foot) {
      if (!cards.length) return '';
      return '<section class="df-h3"><div class="df-h3-h"><b>' + esc(title) + '</b><span>' + esc(sub) + '</span></div>' +
        '<div class="df-h3-row">' + cards.join('') + '</div>' + foot + '</section>';
    };
    const hotCards = dfH3Hot.map(function (_, i) { return dfH3CardIk('hot', i); });
    const lmkCards = dfH3Lmk.map(function (_, i) { return dfH3CardLmk(i); });
    const stayCards = dfH3Stay.map(function (_, i) { return dfH3CardIk('stay', i); });
    const html =
      row(L5('주변 핫플 둘러보기', 'Popular around here', 'Quán hot quanh đây', '周辺の人気スポット', '周邊熱門店家'),
        L5('검증된 맛집·카페 인기순', 'verified food & cafés, by popularity', 'món ăn · cà phê đã xác nhận, theo độ phổ biến', '確認済みグルメ・カフェ 人気順', '已驗證美食・咖啡 依人氣'),
        hotCards, hotCards.length ? '<button type="button" class="df-h3-more" data-h3-more="hot">' + MORE + '</button>' : '') +
      row(L5('대표 명소', 'Top landmarks', 'Địa danh nổi bật', '代表的な名所', '代表景點'),
        L5('주요 랜드마크', 'key landmarks', 'địa danh tiêu biểu', '主なランドマーク', '主要地標'),
        lmkCards, lmkCards.length ? '<button type="button" class="df-h3-more" data-h3-more="landmark">' + MORE + '</button>' : '') +
      row(L5('숙박시설', 'Stay', 'Khách sạn', '宿泊施設', '住宿'),
        L5('호텔·리조트', 'hotels & resorts', 'khách sạn · resort', 'ホテル・リゾート', '飯店・度假村'),
        stayCards, stayCards.length ? '<button type="button" class="df-h3-more" data-h3-more="stay">' + L5('모든 호텔 보기', 'See all hotels', 'Xem tất cả khách sạn', 'すべてのホテルを見る', '查看所有飯店') + ' ›</button>' : '');
    box.innerHTML = html;
    box.hidden = !html;
    return !!html;
  }
  function dfH3Open(kind, idx) {
    if (kind === 'lmk') {
      const it = dfH3Lmk[idx];
      if (!it) return;
      const nm = lang === 'ko' ? (it.ko || it.en || it.name) : (it.en || it.ko || it.name);
      const item = {
        src: 'gp', id: it.id, name: nm, category: [dfLmkKindLabel(it.k), it.catEn || ''].filter(Boolean).join(' · '),
        address: it.addr || '', lat: it.lat, lng: it.lng,
        rating: (typeof it.r === 'number' && it.r > 0) ? it.r : 0,
        review_count: (typeof it.n === 'number' && it.n > 0) ? it.n : 0,
        google_url: it.google_url || gpMapsHref({ name: nm, address: it.addr || '', lat: it.lat, lng: it.lng, google_place_id: gpValidPlaceId(it.id) ? it.id : '' }),
        entity_type: 'smb'
      };
      try { dfSgHide(); } catch (e) {}
      try { dfShowDetail(item); } catch (e) {}
      return;
    }
    const it = (kind === 'stay' ? dfH3Stay : dfH3Hot)[idx];
    if (!it) return;
    try { if (window.KAMF_STORE_DETAIL_BY_ID && window.KAMF_STORE_DETAIL_BY_ID(it.id)) return; } catch (e) {}
  }
  function dfH3More(kind) {
    /* 「모든 호텔 보기 ›」 — 호텔(숙박) 칩과 같은 전체 숙박 목록으로. 그 외 더보기 — 기존 전체 목록으로. */
    if (kind === 'stay') {
      dirChip = '숙박';
      dfHomeOpen = false;
      try { dfHistPushResults(); } catch (e) {}
      dfRunSearch(true);
      return;
    }
    dfHomeOpen = true;
    try { dfScrollResultsNow(60); } catch (e) {}
    try { dfRunSearch(false); } catch (e2) {}
    try { dfSyncResultView(); } catch (e3) {}
  }

  /* 헤더는 언제나 한 줄 — 폭이 모자라면 브랜드 타이틀이 잘리는 대신 로그인 버튼 문구를 아이콘만으로 줄인다.
     언어(베트남어 'Đăng nhập chủ quán' 같은 긴 라벨)·SSO 배지 폭·화면 폭이 달라져도 세로로 찌그러지지 않게. (2026-12-15) */
  function fitPlaceHeader() {
    const hdr = document.querySelector('.pl-hdr');
    if (!hdr) return;
    const brand = hdr.querySelector('.pl-brand');
    const name = hdr.querySelector('.pl-brand-t b');
    const logo = hdr.querySelector('.pl-logo');
    if (!brand || !name) return;
    /* 문구를 보인 상태를 기준으로 잰다 — 들어가면 .is-roomy, 넘치면 .is-tight */
    hdr.classList.remove('is-tight');
    hdr.classList.add('is-roomy');
    if (window.innerWidth > 900) return;
    const logoW = logo ? logo.getBoundingClientRect().width : 0;
    const squeezed = (name.scrollWidth - name.clientWidth > 1) ||
                     (brand.getBoundingClientRect().width < logoW + 34);
    if (squeezed) {
      hdr.classList.remove('is-roomy');
      hdr.classList.add('is-tight');
    }
  }

  function renderGuestChrome() {
    const store = plView === 'store' ? plData() : null;
    document.querySelectorAll('[data-pl="name"]').forEach(function (el) { el.textContent = store ? T(store.name) : 'KAMF'; });
    document.querySelectorAll('[data-pl="initial"]').forEach(function (el) { el.textContent = store ? T(store.initial) : 'K'; });
    /* 2026-12-22 — 헤더의 단일 전환 버튼. 로그인 전: 「사장님 등록(인증)」 / 로그인 후: 「내 매장」. */
    const signedNow = !!aidodoSessionNow();
    document.querySelectorAll('[data-pl="login"]').forEach(function (el) { el.textContent = signedNow ? L5('내 매장', 'My store', 'Quán của tôi', '自店', '我的店家') : L5('사장님 등록(인증)', 'Owner sign-up', 'Đăng ký chủ quán', 'オーナー登録（認証）', '老闆註冊（認證）'); });
    document.querySelectorAll('[data-pl="loginShort"]').forEach(function (el) { el.textContent = signedNow ? L5('내 매장', 'My store', 'Quán của tôi', '自店', '我的店家') : L5('사장님 등록', 'Owner', 'Chủ quán', 'オーナー登録', '老闆註冊'); });
    const ob = document.getElementById('ownerLoginBtn');
    if (ob) ob.setAttribute('title', signedNow ? L5('내 매장 관리로 가기', 'Go to my store', 'Đến quán của tôi', '自店の管理へ', '前往我的店家') : L5('사장님 등록(인증)', 'Owner sign-up', 'Đăng ký chủ quán', 'オーナー登録（認証）', '老闆註冊（認證）'));
    const sub = document.querySelector('#plBrandSub');
    if (sub) sub.textContent = store ? 'KAMF Place' : L5('AIDODO · 소상공인 매장 디렉터리', 'AIDODO · small-business store directory', 'AIDODO · danh bạ cửa hàng', 'AIDODO・店舗ディレクトリ', 'AIDODO · 小微商家店家目錄');
    const brand = document.querySelector('#plBrand');
    if (brand) brand.setAttribute('aria-label', store ? T(store.name) + ' · KAMF Place' : 'KAMF · ' + L5('소상공인 매장 디렉터리', 'small-business store directory', 'danh bạ cửa hàng', '小規模事業者の店舗ディレクトリ', '小微商家店家目錄'));
    try {
      const meta = window.KAMF_I18N.META[lang] || window.KAMF_I18N.META.ko;
      document.title = store
        ? (T(store.name) + ' — ' + T(store.kind) + ' · ' + T(store.area) + ' | KAMF Place')
        : meta.title;
    } catch (e) {}
    fitPlaceHeader();
  }

  function renderGuest() {
    const dir = document.querySelector('#dirFront');
    const place = document.querySelector('#place');
    if (!dir || !place) return;
    if (plView === 'store') {
      dir.hidden = true;
      place.hidden = false;
      renderPlace();
    } else {
      place.hidden = true;
      dir.hidden = false;
      renderDirFront();
    }
    renderGuestChrome();
    renderPlaceDrawer();
  }

  function plRoute() {
    const h = (location.hash || '').toLowerCase();
    const m = h.match(/^#store-([a-z0-9]+)(?:\/(menu|reserve|info|home))?$/);
    if (m && PLACE_DATA[m[1]]) return { view: 'store', store: m[1], tab: m[2] || 'home' };
    if (h === '#directory' || h === '#find' || h === '#stores' || h === '#dir' || h === '') return { view: 'dir' };
    if (['#menu', '#reserve', '#book', '#booking', '#info', '#place-info', '#home', '#place'].indexOf(h) >= 0) {
      return { view: 'store', store: plStore, tab: plTabFromHash() };
    }
    return { view: 'dir' };
  }

  /* 주소 하나로 화면을 맞춘다 — ?mode=owner → 사장님, #store-* → 매장 상세, 그 외 → 첫 화면(매장 지도).
     뒤로가기·앞으로가기(popstate)와 해시 이동(hashchange)이 같이 올 때는 한 번만 처리한다. */
  let lastSyncAt = 0;
  function syncFromLocation() {
    /* 손님 지도 popstate(dfHistOnPop)가 방금 처리한 전환이면 hashchange 가 다시 부르지 않게 한다
       — 여기서 window.scrollTo(0,0) 이 결과 목록 위치를 망가뜨리는 것을 막는다. */
    if (Date.now() - dfHistHandledAt < 300) return;
    const now = Date.now();
    if (now - lastSyncAt < 40) return;
    lastSyncAt = now;
    const h = (location.hash || '').toLowerCase();
    let qMode = '';
    try { qMode = (new URLSearchParams(location.search).get('mode') || '').toLowerCase(); } catch (e) {}
    if (qMode === 'owner') {
      /* 비로그인 상태에서 주소만 쳐서 들어오는 우회를 막는다 — 로그인·권한 확인 후에만 사장님 화면을 연다. */
      if (mode !== 'owner') {
        if (ownerGate.allowed) {
          setMode('owner', { noHistory: true });
          const v = HASH_VIEW[h] || 'owner';
          if (v !== activeView) switchView(v, { noHash: true });
        } else {
          openOwnerGate().then(function (ok) {
            if (!ok) return;
            const v = HASH_VIEW[h] || 'owner';
            if (v !== activeView) switchView(v, { noHash: true });
          });
        }
        return;
      }
      const v2 = HASH_VIEW[h] || 'owner';
      if (v2 !== activeView) switchView(v2, { noHash: true });
      return;
    }
    if (mode === 'owner') setMode('guest', { keepTab: true, keepView: true, noHistory: true });
    const secM = h.match(/^#sector=(local|enterprise|public)$/);
    if (secM) {
      dfSector = 'local';
      if (plView !== 'dir') {
        plView = 'dir';
        closePlaceDrawer();
        renderGuest();
      } else {
        dfApplySector();
      }
      window.scrollTo(0, 0);
      return;
    }
    if ((h === '' || h === '#') && dfSector !== 'local') {
      dfSector = 'local';
      if (plView === 'dir') dfApplySector();
    }
    if (h === '#apply' || h === '#data' || h === '#aifirst') {
      const t = document.getElementById(h.slice(1));
      if (t) setTimeout(function () { t.scrollIntoView({ block: 'start' }); }, 60);
      return;
    }
    const r = plRoute();
    if (r.view === 'store') {
      plStore = r.store;
      plView = 'store';
      plTab = r.tab;
      closePlaceDrawer();
      renderGuest();
      window.scrollTo(0, 0);
      return;
    }
    if (plView !== 'dir') {
      plView = 'dir';
      closePlaceDrawer();
      renderGuest();
    }
    window.scrollTo(0, 0);
  }

  function plCrumb(d) {
    return '<div class="pl-crumb">' +
      '<button type="button" class="pl-crumb-back" data-pdirback>' + L5('← 첫 화면(매장 지도)', '← Home (store map)', '← Trang đầu (bản đồ quán)', '← 最初の画面（店舗マップ）', '← 首頁（店家地圖）') + '</button>' +
      '<span class="pl-crumb-now">' + esc(T(d.name)) + '</span>' +
    '</div>';
  }

  function refreshPlStatus() {
    const st = plState();
    document.querySelectorAll('[data-pl-stat]').forEach(function (el) {
      el.className = 'pl-stat ' + st.tone;
      el.innerHTML = '<i aria-hidden="true"></i>' + st.label;
    });
    document.querySelectorAll('[data-pl-statdetail]').forEach(function (el) { el.textContent = st.detail; });
  }

  /* ---------------- AI 매장 매니저 (고객용) ---------------- */
  function resetPlChats() {
    plChats = { home: [{ role: 'ai', k: 'greet' }], reserve: [{ role: 'ai', k: 'reserveGreet' }] };
  }

  function plReceiptSay(rno) {
    const d = plData();
    const code = rno ? ' (' + rno + ')' : '';
    return L5(
      '예약 요청이 접수되었습니다(매장 확인 대기)' + code + '. 확정 전에는 결제가 없으며, 빠른 확인이 필요하면 ' + d.phone + '으로 전화해 주세요.',
      'Your booking request has been received (waiting for the store to confirm)' + code + '. No payment is taken before confirmation; for a quick check, call ' + d.phone + '.',
      'Đã tiếp nhận yêu cầu đặt bàn (chờ quán xác nhận)' + code + '. Chưa thanh toán trước khi xác nhận; cần kiểm tra nhanh, hãy gọi ' + d.phone + '.',
      '予約リクエストを受け付けました（店舗確認待ち）' + code + '。確定前はお支払い不要です。早めの確認は ' + d.phone + ' へお電話ください。',
      '已受理訂位申請（等候店家確認）' + code + '。確認前不會收費；如需盡快確認，請致電 ' + d.phone + '。'
    );
  }

  function plSay(k, ctx) {
    let out = plSayBase(k, ctx);
    const tail = [];
    if (k === 'hours' && plRules.indexOf('break') >= 0) tail.push(L5('브레이크타임(14:00–17:00)에는 주방 운영이 멈춥니다.', 'During the break (14:00–17:00) the kitchen stops.', 'Trong giờ nghỉ (14:00–17:00) bếp tạm dừng.', '休憩時間（14:00–17:00）は厨房が止まります。', '休息時間（14:00–17:00）廚房暫停。'));
    if (k === 'location' && plRules.indexOf('parking') >= 0) tail.push(L5('주차는 매장 확인이 필요합니다(' + plData().phone + ').', 'Parking needs a check with the store (' + plData().phone + ').', 'Đỗ xe cần hỏi quán (' + plData().phone + ').', '駐車場は店舗確認が必要です（' + plData().phone + '）。', '停車需向店家確認（' + plData().phone + '）。'));
    if ((k === 'reserve' || k === 'seating') && plRules.indexOf('group') >= 0) tail.push(L5('단체·루프탑 예약은 전화로 미리 말씀해 주세요.', 'For group or rooftop bookings please tell us by phone in advance.', 'Vui lòng báo trước qua điện thoại khi đặt nhóm hoặc sân thượng.', '団体・屋上席のご予約はお電話で事前にお知らせください。', '團體或露台訂位請提前電話告知。'));
    if (tail.length) out += '\n' + tail.join(' ');
    return out;
  }

  function plSayBase(k, ctx) {
    const d = plData();
    const st = plState();
    const h = d.hours;
    if (k === 'reserveReceipt') {
      return plReceiptSay((ctx && ctx.receipt) || '');
    }
    if (k === 'greet') {
      return L5(
        '안녕하세요, ' + T(d.name) + '입니다. 메뉴·영업시간·예약·위치·단체석을 바로 안내해 드립니다. 아래 버튼을 누르시거나 궁금한 것을 적어 주세요.',
        'Hello, this is ' + T(d.name) + '. I can help with the menu, opening hours, bookings, directions and group seating. Tap a suggestion or type your question.',
        'Xin chào, đây là ' + T(d.name) + '. Tôi có thể cho biết thực đơn, giờ mở cửa, đặt bàn, đường đi và chỗ cho nhóm. Hãy nhấn gợi ý hoặc nhập câu hỏi.',
        'こんにちは、' + T(d.name) + 'です。メニュー・営業時間・予約・場所・団体席をご案内します。下のボタンを押すか、ご質問を入力してください。',
        '您好，這裡是' + T(d.name) + '。可為您說明菜單、營業時間、訂位、位置與團體座位。請按下方按鈕或直接輸入問題。'
      );
    }
    if (k === 'reserveGreet') {
      return L5(
        '예약 문의를 도와드립니다. 인원·날짜·시간을 알려 주시면 문의 내용을 정리해 드리고, 매장 전화(' + d.phone + ')로 바로 연결해 드립니다.',
        'I can help with a booking. Tell me the party size, date and time and I will put the request together; the store takes it by phone at ' + d.phone + '.',
        'Tôi hỗ trợ đặt bàn. Cho tôi biết số người, ngày và giờ, tôi sẽ soạn nội dung; quán nhận qua điện thoại ' + d.phone + '.',
        '予約のご相談を承ります。人数・日付・時間をお知らせいただければ内容をまとめ、店舗の電話（' + d.phone + '）へつなぎます。',
        '可協助訂位。告訴人數、日期與時間，我會整理好內容；店家以電話 ' + d.phone + ' 受理。'
      );
    }
    if (k === 'hours') {
      if (d.type === 'spa') {
        const lastH = String(Math.max(0, parseInt(h.close.slice(0, 2), 10) - 1)).padStart(2, '0') + ':' + h.close.slice(3);
        return L5(
          '지금은 ' + st.label + '입니다. ' + openDaysText() + ' ' + h.open + '–' + h.close + ' 운영하고, ' + closedDaysText() + '은 휴무입니다. 마지막 예약은 ' + lastH + '까지 받습니다.',
          'Right now: ' + st.label + '. We are open ' + openDaysText() + ' ' + h.open + '–' + h.close + ', closed ' + closedDaysText() + '. The last booking starts at ' + lastH + '.',
          'Bây giờ: ' + st.label + '. Mở ' + openDaysText() + ' ' + h.open + '–' + h.close + ', nghỉ ' + closedDaysText() + '. Lượt đặt cuối bắt đầu lúc ' + lastH + '.',
          '現在は' + st.label + 'です。' + openDaysText() + ' ' + h.open + '–' + h.close + ' 営業、定休日は' + closedDaysText() + 'です。最終予約は ' + lastH + ' 開始です。',
          '目前是' + st.label + '。' + openDaysText() + ' ' + h.open + '–' + h.close + ' 營業，' + closedDaysText() + '公休。最後預約為 ' + lastH + ' 開始。'
        );
      }
      return L5(
        '지금은 ' + st.label + '입니다. 영업시간은 ' + openDaysText() + ' ' + h.open + '–' + h.close + ', 브레이크타임 ' + h.breakStart + '–' + h.breakEnd + ', 라스트오더 ' + h.last + '이고, ' + closedDaysText() + '은 휴무입니다.',
        'Right now: ' + st.label + '. Hours are ' + openDaysText() + ' ' + h.open + '–' + h.close + ', break ' + h.breakStart + '–' + h.breakEnd + ', last order ' + h.last + ', closed ' + closedDaysText() + '.',
        'Bây giờ: ' + st.label + '. Giờ mở ' + openDaysText() + ' ' + h.open + '–' + h.close + ', nghỉ ' + h.breakStart + '–' + h.breakEnd + ', món cuối ' + h.last + ', nghỉ ' + closedDaysText() + '.',
        '現在は' + st.label + 'です。営業は' + openDaysText() + ' ' + h.open + '–' + h.close + '、休憩 ' + h.breakStart + '–' + h.breakEnd + '、ラストオーダー ' + h.last + '、定休日は' + closedDaysText() + 'です。',
        '目前是' + st.label + '。營業時間 ' + openDaysText() + ' ' + h.open + '–' + h.close + '，休息 ' + h.breakStart + '–' + h.breakEnd + '，最後點餐 ' + h.last + '，公休為' + closedDaysText() + '。'
      );
    }
    if (k === 'menu') {
      if (d.type === 'spa') {
        /* 코스가 많아 전부 읽지 않고, 묶음 이름·개수와 가장 싼/비싼 코스만 짚어 준다. */
        const gs = [];
        let lo = null, hi = null;
        d.menu.forEach(function (m) {
          if (m.g) gs.push({ g: m.g, n: 0 });
          if (gs.length) gs[gs.length - 1].n += 1;
          (m.durs || [[0, m.p]]).forEach(function (x) {
            if (!lo || x[1] < lo[1][1]) lo = [m, x];
            if (!hi || x[1] > hi[1][1]) hi = [m, x];
          });
        });
        const list = gs.map(function (x) {
          return T(x.g) + ' ' + x.n + L5('코스', ' courses', ' gói', 'コース', ' 課程');
        }).join(' · ');
        return L5(
          '코스는 모두 ' + d.menu.length + '개입니다. ' + list + '. 가장 낮은 코스는 ' + T(lo[0].n) + ' ' + durName(lo[1][0]) + ' ' + moneyNum(lo[1][1], lo[0].cur) + ', 가장 높은 코스는 ' + T(hi[0].n) + ' ' + durName(hi[1][0]) + ' ' + moneyNum(hi[1][1], hi[0].cur) + '입니다. 코스마다 되는 시간이 다르니 \'메뉴\' 탭에서 전체를 봐 주세요.',
          'There are ' + d.menu.length + ' courses in all. ' + list + '. The lowest is ' + T(lo[0].n) + ' ' + durName(lo[1][0]) + ' at ' + moneyNum(lo[1][1], lo[0].cur) + ' and the highest is ' + T(hi[0].n) + ' ' + durName(hi[1][0]) + ' at ' + moneyNum(hi[1][1], hi[0].cur) + '. Times differ by course — the Menu tab has them all.',
          'Tất cả có ' + d.menu.length + ' gói. ' + list + '. Gói thấp nhất là ' + T(lo[0].n) + ' ' + durName(lo[1][0]) + ' giá ' + moneyNum(lo[1][1], lo[0].cur) + ', cao nhất là ' + T(hi[0].n) + ' ' + durName(hi[1][0]) + ' giá ' + moneyNum(hi[1][1], hi[0].cur) + '. Mỗi gói có thời lượng khác nhau — xem đủ ở tab Thực đơn.',
          'コースは全部で' + d.menu.length + 'つです。' + list + '。いちばん安いのは ' + T(lo[0].n) + ' ' + durName(lo[1][0]) + ' ' + moneyNum(lo[1][1], lo[0].cur) + '、いちばん高いのは ' + T(hi[0].n) + ' ' + durName(hi[1][0]) + ' ' + moneyNum(hi[1][1], hi[0].cur) + ' です。コースごとに時間が違うので、メニュータブで全体をご覧ください。',
          '共有 ' + d.menu.length + ' 種課程。' + list + '。最低價為 ' + T(lo[0].n) + ' ' + durName(lo[1][0]) + ' ' + moneyNum(lo[1][1], lo[0].cur) + '，最高價為 ' + T(hi[0].n) + ' ' + durName(hi[1][0]) + ' ' + moneyNum(hi[1][1], hi[0].cur) + '。各課程時長不同，請在「菜單」分頁查看全部。'
        );
      }
      const line = d.menu.map(function (m) { return T(m.n) + ' ' + moneyText(m); }).join(' · ');
      return L5(
        '메뉴는 ' + line + '입니다. ' + T(d.comesWith) + '가 기본으로 나옵니다. 가격과 구성은 \'메뉴\' 탭에서도 볼 수 있어요.',
        'The menu: ' + line + '. It comes with ' + T(d.comesWith) + '. You can also see it on the Menu tab.',
        'Thực đơn: ' + line + '. Kèm ' + T(d.comesWith) + '. Bạn xem thêm ở tab Thực đơn.',
        'メニューは ' + line + ' です。' + T(d.comesWith) + ' が基本で付きます。メニュータブでもご覧いただけます。',
        '菜單為 ' + line + '。基本附 ' + T(d.comesWith) + '。也可在「菜單」分頁查看。'
      );
    }
    if (k === 'reserve') {
      if (d.type === 'spa') {
        return L5(
          '예약은 ' + T(d.booking) + ' ' + d.phone + '로 받습니다. ' + openDaysText() + ' ' + h.open + '–' + h.close + ' 운영하고, ' + closedDaysText() + '은 휴무입니다. 원하시는 코스·인원·날짜·시간을 알려 주시면 예약 내용을 정리해 드릴게요.',
          'Bookings are by ' + T(d.booking) + ' or phone ' + d.phone + '. Open ' + openDaysText() + ' ' + h.open + '–' + h.close + ', closed ' + closedDaysText() + '. Tell me the course, party, date and time and I will put the request together.',
          'Đặt chỗ qua ' + T(d.booking) + ' hoặc điện thoại ' + d.phone + '. Mở ' + openDaysText() + ' ' + h.open + '–' + h.close + ', nghỉ ' + closedDaysText() + '. Cho tôi biết gói, số người, ngày và giờ để tôi soạn nội dung.',
          '予約は ' + T(d.booking) + ' または電話 ' + d.phone + ' で承ります。' + openDaysText() + ' ' + h.open + '–' + h.close + ' 営業、定休日は' + closedDaysText() + 'です。ご希望のコース・人数・日付・時間をお知らせください。',
          '預約可透過 ' + T(d.booking) + ' 或電話 ' + d.phone + '。' + openDaysText() + ' ' + h.open + '–' + h.close + ' 營業，' + closedDaysText() + '公休。告訴我課程、人數、日期與時間，我會整理好預約內容。'
        );
      }
      return L5(
        '예약은 전화 ' + d.phone + '로 받습니다. ' + openDaysText() + ' ' + h.open + '–' + h.close + '(브레이크 ' + h.breakStart + '–' + h.breakEnd + '), ' + closedDaysText() + '은 휴무입니다. 단체석이 있고(인원은 매장 확인 필요), 2층 야외 루프탑 자리도 있습니다. 인원·날짜·시간을 알려 주시면 문의 내용을 정리해 드릴게요.',
        'Bookings are by phone at ' + d.phone + '. ' + openDaysText() + ' ' + h.open + '–' + h.close + ' (break ' + h.breakStart + '–' + h.breakEnd + '), closed ' + closedDaysText() + '. Group seating is available (party size to be confirmed with the store), and there is an outdoor rooftop on 2F. Tell me the party, date and time and I will put the request together.',
        'Đặt bàn qua điện thoại ' + d.phone + '. ' + openDaysText() + ' ' + h.open + '–' + h.close + ' (nghỉ ' + h.breakStart + '–' + h.breakEnd + '), nghỉ ' + closedDaysText() + '. Có chỗ ngồi nhóm (số người cần hỏi quán) và sân thượng ngoài trời ở tầng 2. Cho tôi biết số người, ngày, giờ để tôi soạn nội dung.',
        '予約は電話 ' + d.phone + ' で承ります。' + openDaysText() + ' ' + h.open + '–' + h.close + '（休憩 ' + h.breakStart + '–' + h.breakEnd + '）、' + closedDaysText() + 'は定休日です。団体席があり（人数は店舗に確認）、2階屋上テラス席もございます。人数・日付・時間をお知らせください。',
        '訂位請電話 ' + d.phone + '。' + openDaysText() + ' ' + h.open + '–' + h.close + '（休息 ' + h.breakStart + '–' + h.breakEnd + '），' + closedDaysText() + '公休。有團體座位（人數請洽店家），2 樓也有戶外露台座位。告訴人數、日期與時間，我會整理好詢問內容。'
      );
    }
    if (k === 'location') {
      return L5(
        '주소는 ' + T(d.addr) + '입니다. \'정보\' 탭의 지도 링크로 바로 길찾기하실 수 있고, 주차는 매장(' + d.phone + ')으로 문의해 주세요.',
        'We are at ' + T(d.addr) + '. The Info tab has a map link for directions; for parking please ask the store at ' + d.phone + '.',
        'Địa chỉ: ' + T(d.addr) + '. Tab Thông tin có liên kết bản đồ để chỉ đường; về đỗ xe, vui lòng hỏi quán ' + d.phone + '.',
        '住所は ' + T(d.addr) + ' です。「情報」タブの地図リンクから経路をご確認いただけます。駐車場は店舗（' + d.phone + '）へお問い合わせください。',
        '地址是 ' + T(d.addr) + '。可在「資訊」分頁點地圖連結查路線；停車請洽店家 ' + d.phone + '。'
      );
    }
    if (k === 'process') {
      if (d.type === 'spa') {
        return L5(
          '이용 순서는 이렇습니다: ' + T(d.comesWith) + '. 코스는 \'메뉴\' 탭에서 고르시고, 예약은 ' + T(d.booking) + ' ' + d.phone + '로 하시면 됩니다.',
          'It runs like this: ' + T(d.comesWith) + '. Pick a course on the Menu tab and book by ' + T(d.booking) + ' or phone ' + d.phone + '.',
          'Quy trình: ' + T(d.comesWith) + '. Chọn gói ở tab Thực đơn và đặt qua ' + T(d.booking) + ' hoặc điện thoại ' + d.phone + '.',
          'ご利用の流れ：' + T(d.comesWith) + '。コースはメニュータブでお選びいただき、予約は ' + T(d.booking) + ' または電話 ' + d.phone + ' で承ります。',
          '使用流程：' + T(d.comesWith) + '。課程可在「菜單」分頁挑選，預約請用 ' + T(d.booking) + ' 或電話 ' + d.phone + '。'
        );
      }
      return L5('이용 절차는 매장에 문의해 주세요. 전화 ' + d.phone + '로 정확히 안내받으실 수 있습니다.', 'Please ask the store about how it runs — they can explain on ' + d.phone + '.', 'Vui lòng hỏi quán về quy trình — quán giải thích qua ' + d.phone + '.', 'ご利用の流れは店舗（' + d.phone + '）へお問い合わせください。', '使用流程請洽店家 ' + d.phone + '。');
    }
    if (k === 'seating') {
      if (d.type === 'spa') {
        const fl = (d.floors || []).map(function (f) { return T(f.t) + ' ' + T(f.d); }).join(' · ');
        return L5(
          fl + '으로 되어 있습니다. 코스는 예약하실 때 고르시면 됩니다.',
          'The space is laid out as ' + fl + '. You pick the course when you book.',
          'Không gian gồm ' + fl + '. Bạn chọn gói khi đặt chỗ.',
          '店内は ' + fl + ' です。コースは予約時にご選択ください。',
          '店內為 ' + fl + '。課程可在預約時選擇。'
        );
      }
      return L5(
        '1층은 실내 홀, 2층은 야외 루프탑입니다. 루프탑 자리는 예약하실 때 함께 요청하실 수 있습니다.',
        '1F is an indoor hall and 2F is an outdoor rooftop. Rooftop seats can be requested when you book.',
        'Tầng 1 là sảnh trong nhà, tầng 2 là sân thượng ngoài trời. Có thể yêu cầu chỗ sân thượng khi đặt bàn.',
        '1階は店内ホール、2階は屋上テラスです。屋上席は予約時にご希望ください。',
        '1 樓是室內座位區，2 樓是戶外露台。露台座位可在訂位時一併提出。'
      );
    }
    return L5(
      '확인된 매장 정보로는 그 질문에 답하기 어렵습니다. 전화 ' + d.phone + '로 문의하시면 정확히 안내받으실 수 있습니다. 메뉴·영업시간·예약·위치·단체석은 바로 답해 드립니다.',
      'I cannot answer that from the store details I have. The store can help on ' + d.phone + '. I can answer right away on the menu, hours, bookings, directions and group seating.',
      'Tôi chưa trả lời được câu này từ thông tin quán. Quán sẽ hỗ trợ qua ' + d.phone + '. Tôi trả lời ngay được về thực đơn, giờ mở, đặt bàn, đường đi và chỗ nhóm.',
      '確認済みの店舗情報ではその質問にお答えできません。店舗（' + d.phone + '）へお問い合わせください。メニュー・営業時間・予約・場所・団体席はすぐお答えできます。',
      '依目前確認的店家資訊無法回答這個問題。請洽店家 ' + d.phone + '。菜單、營業時間、訂位、位置與團體座位可以立即回答。'
    );
  }

  function plKindOf(text) {
    const s = String(text || '').toLowerCase();
    const has = function (arr) { return arr.some(function (w) { return s.indexOf(w) >= 0; }); };
    if (has(['예약', '자리 있', '좌석', '인원', '몇 명', '몇명', '단체', '테이블', 'book', 'reserve', 'reservation', 'table', 'party', 'seat', 'đặt bàn', 'đặt chỗ', 'chỗ ngồi', 'nhóm', '予約', '席', '人数', '団体', '預約', '訂位', '位子', '人數', '團體'])) return 'reserve';
    if (has(['절차', '설문', '체크인', '어떻게 진행', '진행 방식', 'process', 'survey', 'check-in', 'check in', 'quy trình', 'khảo sát', '流れ', 'アンケート', '流程', '問卷'])) return 'process';
    if (has(['메뉴', '가격', '얼마', '뭐 먹', '뭘 먹', '추천', '코스', 'menu', 'price', 'how much', 'dish', 'course', 'thực đơn', 'giá', 'món', 'gói', 'メニュー', '価格', '料理', 'いくら', 'コース', '菜單', '價格', '多少錢', '推薦', '課程'])) return 'menu';
    if (has(['영업', '몇 시', '몇시', '시간', '브레이크', '라스트', '오픈', '닫', '휴무', '일요일', 'hours', 'open', 'close', 'break', 'last order', 'giờ', 'mở', 'nghỉ', 'đóng', '営業', '何時', '休憩', '定休', '閉店', '營業', '幾點', '休息', '公休', '時間'])) return 'hours';
    if (has(['주소', '위치', '지도', '길', '찾아', '주차', 'address', 'location', 'map', 'direction', 'parking', 'địa chỉ', 'bản đồ', 'đường', 'đỗ xe', '住所', '場所', '地図', '駐車', 'アクセス', '地址', '位置', '地圖', '停車', '怎麼去'])) return 'location';
    if (has(['루프탑', '테라스', '2층', '층', 'rooftop', 'terrace', 'floor', 'sân thượng', 'tầng', '屋上', 'テラス', '階', '露台', '樓'])) return 'seating';
    if (has(['안녕', 'hello', 'hi ', 'xin chào', 'こんにちは', '您好', '반가'])) return 'greet';
    return 'fallback';
  }

  function renderPlChats() {
    ['home', 'reserve'].forEach(function (kind) {
      const log = document.querySelector('[data-pl-log="' + kind + '"]');
      if (!log) return;
      log.innerHTML = '';
      (plChats[kind] || []).forEach(function (m) {
        const row = document.createElement('div');
        row.className = 'pl-msg' + (m.role === 'me' ? ' me' : '');
        const b = document.createElement('div');
        b.className = 'pl-bubble';
        b.textContent = m.k ? plSay(m.k, m) : m.text;
        row.appendChild(b);
        log.appendChild(row);
      });
      log.scrollTop = log.scrollHeight;
    });
  }

  function plSend(kind, text, forcedKey) {
    const q = String(text || '').replace(/\s+/g, ' ').trim();
    if (!q) return;
    if (!plChats[kind]) plChats[kind] = [];
    plChats[kind].push({ role: 'me', text: q });
    renderPlChats();
    const kmb = q.match(/KMB-\d{8}-\d{4}/);
    const key = kmb ? 'reserveReceipt' : (forcedKey || plKindOf(q));
    const t = setTimeout(function () {
      plChats[kind].push({ role: 'ai', k: key, receipt: kmb ? kmb[0] : '' });
      renderPlChats();
    }, 480);
    pendingTimeouts.push(t);
  }

  /* ---------------- 예약 요청 접수 (서버 기록 · 매장 확인 대기) ---------------- */
  function plReqSummary() {
    const form = document.querySelector('#plReqForm');
    if (!form) return null;
    const d = plData();
    const people = form.people.value;
    const date = form.date.value;
    const time = form.time.value;
    const name = (form.name && form.name.value ? form.name.value : '').trim();
    const contact = (form.contact && form.contact.value ? form.contact.value : '').trim();
    const memo = (form.memo.value || '').trim();
    const num = people === '9' ? 9 : Number(people) || 2;
    const label = people === '9' ? L5('9명 이상', '9 or more', '9 người trở lên', '9名以上', '9 位以上') : people + L5('명', '', ' người', '名', ' 位');
    const lines = [
      L5(T(d.name) + ' 예약 요청', T(d.name) + ' — booking request', T(d.name) + ' — yêu cầu đặt bàn', T(d.name) + ' 予約リクエスト', T(d.name) + ' 訂位申請'),
      L5('날짜·시간: ', 'Date and time: ', 'Ngày và giờ: ', '日付・時間: ', '日期與時間：') + date + ' ' + time,
      L5('인원: ', 'Party: ', 'Số người: ', '人数: ', '人數：') + label,
      name ? L5('예약자: ', 'Name: ', 'Tên người đặt: ', '予約者名: ', '訂位人：') + name : '',
      contact ? L5('연락처: ', 'Contact: ', 'Liên hệ: ', '連絡先: ', '聯絡方式：') + contact : '',
      memo ? L5('요청: ', 'Request: ', 'Yêu cầu: ', 'ご希望: ', '需求：') + memo : '',
      L5('전화: ', 'Phone: ', 'Điện thoại: ', '電話: ', '電話：') + d.phone
    ].filter(Boolean);
    return { text: lines.join('\n'), people: people, peopleNum: num, date: date, time: time, label: label, memo: memo, name: name, contact: contact, slotISO: date + 'T' + time + ':00+09:00' };
  }

  function plReqMsg(html) {
    const out = document.querySelector('#plReqOut');
    if (out) out.innerHTML = html;
  }

  function plReqErrMsg(code) {
    if (code === 'slot_closed_day') return L5('선택한 날짜는 휴무일입니다. 다른 날짜를 골라 주세요.', 'The store is closed on that day. Please choose another date.', 'Quán nghỉ vào ngày đó. Vui lòng chọn ngày khác.', 'その日は定休日です。別の日を選んでください。', '該日公休，請選擇其他日期。');
    if (code === 'slot_break_time') return L5('그 시간은 브레이크타임입니다. 다른 시간을 골라 주세요.', 'That time is during the break. Please choose another time.', 'Giờ đó là giờ nghỉ. Vui lòng chọn giờ khác.', 'その時間は休憩時間です。別の時間を選んでください。', '該時段為休息時間，請選擇其他時間。');
    if (code === 'slot_outside_hours') return L5('그 시간은 영업시간 밖입니다. 영업시간 안에서 골라 주세요.', 'That time is outside opening hours. Please choose a time within opening hours.', 'Giờ đó ngoài giờ mở cửa. Vui lòng chọn trong giờ mở cửa.', 'その時間は営業時間外です。営業時間内で選んでください。', '該時間不在營業時間內，請在營業時間內選擇。');
    if (code === 'slot_too_far') return L5('예약은 180일 이내 날짜만 요청할 수 있습니다.', 'Bookings can be requested at most 180 days ahead.', 'Chỉ có thể đặt trước tối đa 180 ngày.', '予約は180日先までです。', '最多可預訂 180 天內的日期。');
    if (code === 'store_not_consented') return L5('이 매장은 아직 온라인 예약 접수가 열려 있지 않습니다. 전화로 문의해 주세요.', 'Online booking is not open for this store yet. Please call the store.', 'Quán chưa mở nhận đặt bàn trực tuyến. Vui lòng gọi điện cho quán.', 'この店舗はまだオンライン予約を受け付けていません。お電話ください。', '此店家尚未開放線上訂位，請致電店家。');
    return L5('신청 내용을 확인해 주세요. 날짜·시간·인원·이름·연락처를 모두 채워 주세요.', 'Please check the form: date, time, party, name and contact are all required.', 'Vui lòng kiểm tra: ngày, giờ, số người, tên và liên hệ là bắt buộc.', '日付・時間・人数・お名前・連絡先をすべて入力してください。', '請確認日期、時間、人數、姓名與聯絡方式皆已填寫。');
  }

  function plSubmitReq(e) {
    e.preventDefault();
    const form = document.querySelector('#plReqForm');
    const out = document.querySelector('#plReqOut');
    const sum = plReqSummary();
    if (!sum || !out || !form) return;
    const d = plData();
    if (!sum.name) { plReqMsg('<p class="pl-note">' + L5('예약자 이름을 입력해 주세요.', 'Please enter the name.', 'Vui lòng nhập tên.', '予約者名を入力してください。', '請輸入訂位人姓名。') + '</p>'); try { form.name.focus(); } catch (err) {} return; }
    if (sum.contact.replace(/\s/g, '').length < 6) { plReqMsg('<p class="pl-note">' + L5('연락처(전화번호 또는 이메일)를 입력해 주세요.', 'Please enter a phone number or email.', 'Vui lòng nhập điện thoại hoặc email.', '電話番号またはメールアドレスを入力してください。', '請輸入電話或電子郵件。') + '</p>'); try { form.contact.focus(); } catch (err) {} return; }
    if (!sum.date || !sum.time) { plReqMsg('<p class="pl-note">' + plReqErrMsg('') + '</p>'); return; }
    const dow = new Date(sum.date + 'T00:00:00Z').getUTCDay();
    if ((d.hours.closedDow || []).indexOf(dow) >= 0) { plReqMsg('<p class="pl-note">' + esc(plReqErrMsg('slot_closed_day')) + ' (' + esc(closedDaysText()) + ')</p>'); return; }
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    plReqMsg('<p class="pl-note">' + L5('예약 요청을 보내는 중입니다…', 'Sending your request…', 'Đang gửi yêu cầu…', '予約リクエストを送信中…', '正在送出訂位申請…') + '</p>');
    const idem = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ('bk-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10));
    fetch(API_BASE + '/v1/kamf/bookings', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        store_key: plKey(),
        store_name: T(d.name),
        slot_at: sum.slotISO,
        party_size: sum.peopleNum,
        guest_name: sum.name,
        guest_contact: sum.contact,
        note: sum.memo || undefined,
        lang: 'ko',
        idempotency_key: idem
      })
    }).then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok, status: r.status, body: j || {} }; });
    }).then(function (res) {
      if (btn) btn.disabled = false;
      if (!res.ok || !res.body.ok) {
        var code = res.body && res.body.error;
        var msg = code ? plReqErrMsg(code) : L5('접수하지 못했습니다. 잠시 후 다시 시도하거나 전화로 예약해 주세요.', 'Could not send the request. Try again later or call the store.', 'Không gửi được. Vui lòng thử lại hoặc gọi điện cho quán.', '送信できませんでした。後でもう一度お試しいただくか、お電話ください。', '送出失敗，請稍後再試或致電店家。');
        plReqMsg('<div class="pl-summary">' + esc(msg) + '</div>' +
          '<div class="pl-actions"><a class="pl-btn p" href="' + d.phoneHref + '">' + PL_ICON.phone + L5('전화로 예약', 'Book by phone', 'Đặt qua điện thoại', '電話で予約', '電話訂位') + '</a></div>' +
          (res.body && res.body.detail ? '<p class="pl-note">' + esc(String(res.body.detail)) + '</p>' : ''));
        return;
      }
      var b = res.body || {};
      var rno = b.receipt_no || '';
      try {
        const list = guestBookGet();
        list.unshift({ at: new Date().toISOString(), store: T(d.name), store_key: plKey(), date: sum.date, time: sum.time, people: sum.label, memo: sum.memo, receipt: rno, status: b.status || (rno ? 'awaiting_approval' : ''), owner_reply: '' });
        localStorage.setItem(GUEST_BOOK_KEY, JSON.stringify(list.slice(0, 30)));
      } catch (err) {}
      plReqDone(sum, b);
      if (!plChats.reserve) plChats.reserve = [];
      plChats.reserve.push({ role: 'me', text: sum.text + (rno ? ' · ' + rno : '') });
      const t = setTimeout(function () {
        plChats.reserve.push({ role: 'ai', k: rno ? 'reserveReceipt' : 'reserve', receipt: rno });
        renderPlChats();
        const log = document.querySelector('[data-pl-log="reserve"]');
        if (log) log.scrollTop = log.scrollHeight;
      }, 420);
      pendingTimeouts.push(t);
      plRenderMyBook();
      plBookPollStart();
      plPushOnBooking(rno);
      setTimeout(function () {
        const sec = document.getElementById('plMyBook');
        if (sec) {
          try { sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
          sec.classList.add('is-new');
          setTimeout(function () { sec.classList.remove('is-new'); }, 2600);
        }
      }, 140);
    }).catch(function () {
      if (btn) btn.disabled = false;
      plReqMsg('<div class="pl-summary">' + L5('서버에 연결하지 못해 접수하지 못했습니다. 잠시 후 다시 시도하거나 전화로 예약해 주세요.', 'Could not reach the server. Try again later or call the store.', 'Không kết nối được máy chủ. Vui lòng thử lại hoặc gọi điện cho quán.', 'サーバーに接続できず受け付けられませんでした。後でもう一度送るか、お電話ください。', '無法連線伺服器，未能受理。請稍後再試或致電店家。') + '</div>' +
        '<div class="pl-actions"><a class="pl-btn p" href="' + d.phoneHref + '">' + PL_ICON.phone + L5('전화로 예약', 'Book by phone', 'Đặt qua điện thoại', '電話で予約', '電話訂位') + '</a></div>');
    });
  }

  /* ---------------- 예약 완료 카드 · 내 예약/문의 · 상태 새로고침 · Web Push 알림 ---------------- */
  const GUEST_NOTIF_KEY = 'aidodo.kamf.guest.notif.v1';
  const GUEST_PUSH_KEY = 'aidodo.kamf.guest.push.v1';
  let plBookSyncBusy = false;
  let plBookPollTimer = null;
  let plPushKeyPromise = null;
  let plPushOn = false;
  let plPushEndpoint = '';

  function plBookStatus(b) {
    if (!b || !b.receipt) return '';
    if (b.status === 'confirmed') return 'confirmed';
    if (b.status === 'declined') return 'declined';
    return 'awaiting_approval';
  }
  function plBookBadge(b) {
    const s = plBookStatus(b);
    if (s === 'confirmed') return '<span class="pl-badge ok">✅ ' + L5('예약 확정', 'Confirmed', 'Đã xác nhận', '予約確定', '預約已確認') + '</span>';
    if (s === 'declined') return '<span class="pl-badge no">' + L5('예약 어려움', 'Declined', 'Không thể nhận', '予約不可', '無法接受') + '</span>';
    if (s === 'awaiting_approval') return '<span class="pl-badge wait">' + L5('매장 확인 대기', 'Awaiting store confirmation', 'Chờ quán xác nhận', '店舗確認待ち', '等候店家確認') + '</span>';
    return '';
  }

  function plNotifSupported() { return typeof Notification !== 'undefined'; }
  function plNotifOn() {
    try { return plNotifSupported() && Notification.permission === 'granted' && localStorage.getItem(GUEST_NOTIF_KEY) !== 'off'; }
    catch (e) { return false; }
  }

  /* ---------------- 무료 Web Push (VAPID + Service Worker push) ----------------
     화면·브라우저가 닫혀 있어도 예약 확정/거절을 알림바에 띄운다. 권한·구독은 사용자가
     [🔔 확정 알림 받기]를 눌렀을 때만 요청한다. 미지원 환경(iOS 홈 화면 미추가 등)은
     기존 1차 알림(Notification) 폴백을 유지하고 정직하게 안내한다. */
  function plPushSupported() {
    return ('serviceWorker' in navigator) && ('PushManager' in window) && typeof Notification !== 'undefined';
  }
  function plPushIOSNeedsHome() {
    const ua = navigator.userAgent || '';
    const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!iOS) return false;
    const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    return !standalone;
  }
  function plPushStateGet() {
    try { const v = JSON.parse(localStorage.getItem(GUEST_PUSH_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; }
    catch (e) { return {}; }
  }
  function plPushStateSet(v) { try { localStorage.setItem(GUEST_PUSH_KEY, JSON.stringify(v || {})); } catch (e) {} }
  function plPushIsOn() { return plNotifOn() && plPushOn === true; }
  function plPushUrlB64ToUint8Array(base64String) {
    const pad = '='.repeat((4 - (base64String.length % 4)) % 4);
    const b64 = (base64String + pad).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(b64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
    return out;
  }
  function plPushErrCode(err, fallback) {
    try {
      if (err && err.name && err.name !== 'Error') return String(err.name).slice(0, 36);
      if (err && err.message) return String(err.message).slice(0, 40);
    } catch (e) {}
    return fallback || 'error';
  }
  function plPushVapidKey() {
    if (plPushKeyPromise) return plPushKeyPromise;
    plPushKeyPromise = fetch(API_BASE + '/v1/kamf/push/vapid-public-key', { headers: { accept: 'application/json' } })
      .then(function (r) {
        if (!r.ok) { const e = new Error('vapid'); e.plStep = 'vapid'; e.plDetail = 'HTTP ' + r.status; throw e; }
        return r.json();
      })
      .then(function (j) {
        if (j && j.ok && j.public_key) return String(j.public_key);
        const e = new Error('vapid'); e.plStep = 'vapid'; e.plDetail = 'invalid response'; throw e;
      })
      .catch(function (err) {
        plPushKeyPromise = null;
        if (err && err.plStep) throw err;
        const e = new Error('vapid'); e.plStep = 'vapid'; e.plDetail = plPushErrCode(err, 'network'); throw e;
      });
    return plPushKeyPromise;
  }
  function plPushPendingReceipts() {
    const out = [];
    guestBookGet().forEach(function (b) {
      if (b && b.receipt && /^KMB-\d{8}-\d{4}$/.test(String(b.receipt)) && plBookStatus(b) === 'awaiting_approval') out.push(String(b.receipt));
    });
    return out;
  }
  /* 실패를 절대 삼키지 않는다 — { plStep, plDetail } 이 붙은 에러로 reject 한다. */
  function plPushEnsureSub() {
    if (!plPushSupported()) {
      const e = new Error('unsupported'); e.plStep = 'unsupported'; return Promise.reject(e);
    }
    const ready = new Promise(function (resolve, reject) {
      let settled = false;
      const timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        const e = new Error('sw-timeout'); e.plStep = 'sw'; e.plDetail = 'timeout'; reject(e);
      }, 10000);
      const ok = function (reg) { if (settled) return; settled = true; clearTimeout(timer); resolve(reg); };
      const bad = function (err) {
        if (settled) return; settled = true; clearTimeout(timer);
        const e = new Error('sw'); e.plStep = 'sw'; e.plDetail = plPushErrCode(err, 'SW error'); reject(e);
      };
      try { navigator.serviceWorker.ready.then(ok, bad); } catch (err) { bad(err); }
    });
    return ready.then(function (reg) {
      return reg.pushManager.getSubscription().then(function (existing) {
        if (existing) return existing;
        return plPushVapidKey().then(function (key) {
          if (!key) { const e = new Error('vapid'); e.plStep = 'vapid'; throw e; }
          return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: plPushUrlB64ToUint8Array(key) });
        });
      });
    }).catch(function (err) {
      if (err && err.plStep) throw err;
      const e = new Error('subscribe'); e.plStep = 'subscribe'; e.plDetail = plPushErrCode(err, 'Error'); throw e;
    });
  }
  function plPushRegisterCodes(sub, codes) {
    const subJson = (sub && typeof sub.toJSON === 'function') ? sub.toJSON() : sub;
    const list = (codes || []).filter(function (c) { return /^KMB-\d{8}-\d{4}$/.test(String(c)); });
    if (!list.length || !subJson) return Promise.resolve(0);
    return Promise.all(list.map(function (code) {
      return fetch(API_BASE + '/v1/kamf/push/subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ booking_code: code, subscription: subJson })
      }).then(function (r) { return r.ok; }).catch(function () { return false; });
    })).then(function (res) { return res.filter(Boolean).length; });
  }
  /* 새 예약 요청이 접수되면 — 알림이 켜져 있을 때 그 접수번호로 서버 구독을 등록한다. */
  function plPushOnBooking(receipt) {
    if (!receipt || !plNotifOn() || !plPushSupported() || plPushIOSNeedsHome()) return;
    plPushEnsureSub().then(function (sub) {
      if (!sub) return null;
      plPushOn = true; plPushEndpoint = sub.endpoint || '';
      const st = plPushStateGet(); st.endpoint = plPushEndpoint; st.at = new Date().toISOString(); plPushStateSet(st);
      return plPushRegisterCodes(sub, [receipt]);
    }).catch(function () {});
  }
  /* 서비스 워커 준비 후 실제 PushManager 구독 여부를 확인해 버튼 상태를 맞춘다. */
  function plPushRefresh() {
    if (!plPushSupported()) { plPushOn = false; return; }
    navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) {
      const was = plPushOn;
      plPushOn = Boolean(sub) && Notification.permission === 'granted';
      if (sub) {
        plPushEndpoint = sub.endpoint || '';
        const st = plPushStateGet(); st.endpoint = plPushEndpoint; plPushStateSet(st);
      }
      if (was !== plPushOn) { try { plRenderMyBook(); } catch (e) {} }
    }).catch(function () { plPushOn = false; });
  }

  /* ---------------- 알림 신청 결과 피드백 상태 (2026-12-23) ----------------
     버튼 클릭 → 진행 표시(⏳) → 성공 시 버튼 바로 아래 연초록 체크 카드,
     실패(차단·미지원·iOS 홈화면 미추가·네트워크/구독 오류) 시 주황 안내 박스.
     무음 catch 없음 — 모든 결과가 화면에 남는다. */
  let plPushUi = { state: 'idle', reason: '', step: '', detail: '', noTarget: false };

  function plNotifState() {
    if (plPushUi.state === 'busy') return 'busy';
    if (plPushUi.state === 'ok') return 'ok';
    if (plPushUi.state === 'err') return 'err:' + (plPushUi.reason || 'error');
    if (!plNotifSupported()) return 'err:unsupported';
    if (plPushIsOn()) return 'ok';
    if (Notification.permission === 'denied') return 'err:denied';
    if (plPushIOSNeedsHome()) return 'err:ios';
    if (!plPushSupported()) return 'err:unsupported';
    return 'idle';
  }
  function plPushErrLabel(step) {
    if (step === 'vapid') return L5('VAPID 키 요청 실패', 'VAPID key request failed', 'Không lấy được khóa VAPID', 'VAPIDキーの取得に失敗', 'VAPID 金鑰取得失敗');
    if (step === 'sw') return L5('서비스워커 준비 실패', 'Service worker not ready', 'Service worker chưa sẵn sàng', 'Service Worker の準備に失敗', 'Service Worker 尚未就緒');
    if (step === 'register') return L5('서버 등록 실패', 'Server registration failed', 'Đăng ký máy chủ thất bại', 'サーバー登録に失敗', '伺服器登錄失敗');
    return L5('푸시 구독 실패', 'Push subscription failed', 'Đăng ký thông báo đẩy thất bại', 'プッシュ購読に失敗', '推播訂閱失敗');
  }
  function plPushFailText(step, detail) {
    const label = plPushErrLabel(step || 'subscribe') + (detail ? ' (' + detail + ')' : '');
    return L5('⚠️ 알림을 신청하지 못했습니다', '⚠️ Could not enable alerts', '⚠️ Không thể đăng ký thông báo', '⚠️ 通知を申し込めませんでした', '⚠️ 無法申請通知') +
      ' · ' + label +
      L5(' · 다시 시도해 주세요', ' · Please try again', ' · Vui lòng thử lại', ' · もう一度お試しください', ' · 請再試一次');
  }
  function plNotifBtnHTML() {
    const st = plNotifState();
    if (st === 'busy') return '<button type="button" class="pl-btn pl-notif is-busy" data-plnotif aria-busy="true" disabled aria-disabled="true">' + L5('⏳ 알림 신청 중…', '⏳ Enabling alerts…', '⏳ Đang bật thông báo…', '⏳ 通知を設定中…', '⏳ 正在開啟通知…') + '</button>';
    if (!plNotifSupported()) return '<button type="button" class="pl-btn is-off" disabled aria-disabled="true">🔔 ' + L5('이 브라우저는 알림 미지원', 'Notifications not supported', 'Trình duyệt không hỗ trợ thông báo', 'このブラウザは通知非対応', '此瀏覽器不支援通知') + '</button>';
    if (st === 'ok') return '<button type="button" class="pl-btn pl-notif on" data-plnotif aria-pressed="true">' + L5('✅ 알림 신청 완료', '✅ Alerts enabled', '✅ Đã đăng ký thông báo', '✅ 通知の申し込み完了', '✅ 已申請通知') + '</button>';
    if (Notification.permission === 'denied') return '<button type="button" class="pl-btn pl-notif is-off" data-plnotif aria-pressed="false">🔕 ' + L5('알림이 차단됨', 'Notifications blocked', 'Thông báo bị chặn', '通知がブロック中', '通知已封鎖') + '</button>';
    return '<button type="button" class="pl-btn pl-notif" data-plnotif aria-pressed="false">🔔 ' + L5('확정 알림 받기', 'Get confirmation alerts', 'Nhận thông báo xác nhận', '確定通知を受け取る', '接收確認通知') + '</button>';
  }
  function plNotifIdleHintHTML() {
    if (plPushSupported()) return '<p class="pl-mybook-note">※ ' + L5('🔔 확정 알림 받기를 누르면 화면이 닫혀 있어도 예약 확정·거절을 알려 드립니다.', 'Press “Get confirmation alerts” and we will notify you of confirmation or decline even while this screen is closed.', 'Nhấn “Nhận thông báo xác nhận” để được báo xác nhận hoặc từ chối kể cả khi đã đóng trang.', '「確定通知を受け取る」を押すと、画面を閉じていても予約確定・不可をお知らせします。', '按下「接收確認通知」後，即使畫面關閉也會通知您預約確認或無法接受。') + '</p>';
    return '<p class="pl-mybook-note">※ ' + L5('이 브라우저는 화면이 닫힌 푸시를 지원하지 않아 화면이 열려 있을 때만 알려 드려요.', 'This browser does not support closed-screen push, so alerts work only while this page stays open.', 'Trình duyệt này không hỗ trợ thông báo đẩy khi đã đóng trang, nên chỉ báo khi trang còn mở.', 'このブラウザは画面を閉じた状態のプッシュに対応していないため、画面を開いている間だけお知らせします。', '此瀏覽器不支援關閉畫面時的推播，因此僅於畫面開啟時通知。') + '</p>';
  }
  /* 버튼 바로 아래에 붙는 결과 박스 — 성공은 연초록 체크 카드, 실패는 주황 안내 박스. */
  function plNotifFeedbackHTML() {
    const st = plNotifState();
    if (st === 'busy') return '';
    if (st === 'ok') {
      let html = '<div class="pl-notif-fb ok" role="status" aria-live="polite"><b>' + L5('✅ 알림이 신청됐습니다 · 화면이 닫혀 있어도 예약 확정·거절을 알려 드립니다', '✅ Alerts enabled · We’ll notify you of confirmation or decline even while this screen is closed', '✅ Đã đăng ký thông báo · Chúng tôi sẽ báo xác nhận hoặc từ chối kể cả khi đã đóng trang', '✅ 通知を申し込みました · 画面を閉じていても予約確定・不可をお知らせします', '✅ 已申請通知 · 即使畫面關閉也會通知您預約確認或無法接受') + '</b>';
      if (plPushUi.noTarget) html += '<span class="pl-notif-fb-sub">' + L5('예약 요청을 먼저 보내시면 이 기기로 확정 알림을 보내 드려요', 'Send a booking request first and we’ll alert this device when it is confirmed', 'Hãy gửi yêu cầu đặt bàn trước, chúng tôi sẽ báo đến thiết bị này khi được xác nhận', '先に予約リクエストを送ると、この端末に確定通知をお送りします', '請先送出訂位申請，我們就會用這台裝置通知您確認結果') + '</span>';
      return html + '</div>';
    }
    if (st.indexOf('err:') === 0) {
      const reason = st.slice(4);
      let msg;
      if (reason === 'denied') msg = L5('⚠️ 알림이 차단되어 있습니다 · 브라우저 주소창 옆 🔒 → 알림 \'허용\'으로 바꿔 주세요', '⚠️ Notifications are blocked · Tap 🔒 next to the address bar → set Notifications to “Allow”', '⚠️ Thông báo đang bị chặn · Nhấn 🔒 cạnh thanh địa chỉ → đặt Thông báo thành “Cho phép”', '⚠️ 通知がブロックされています · アドレスバー横の🔒 → 通知を「許可」に変更してください', '⚠️ 通知已封鎖 · 點擊網址列旁的 🔒 → 將通知改為「允許」');
      else if (reason === 'ios') msg = L5('⚠️ iOS는 공유 → \'홈 화면에 추가\' 후 열어 주세요', '⚠️ On iOS, tap Share → “Add to Home Screen”, then open it from there', '⚠️ Trên iOS, nhấn Chia sẻ → “Thêm vào Màn hình chính” rồi mở từ đó', '⚠️ iOS は共有 → 「ホーム画面に追加」後、そこから開いてください', '⚠️ iOS 請點分享 → 「加到主畫面」後再從那裡開啟');
      else if (reason === 'unsupported') msg = L5('⚠️ 이 브라우저에서는 알림을 켤 수 없습니다 · 안드로이드 Chrome 또는 Safari에서 열어 주세요', '⚠️ Notifications can’t be enabled in this browser · Please open in Android Chrome or Safari', '⚠️ Không thể bật thông báo trên trình duyệt này · Vui lòng mở bằng Chrome trên Android hoặc Safari', '⚠️ このブラウザでは通知を有効にできません · Android Chrome または Safari で開いてください', '⚠️ 此瀏覽器無法開啟通知 · 請以 Android Chrome 或 Safari 開啟');
      else if (reason === 'dismissed') msg = L5('⚠️ 알림 권한 요청이 취소되었습니다 · 다시 시도해 주세요', '⚠️ The notification permission prompt was dismissed · Please try again', '⚠️ Hộp thoại xin quyền thông báo đã bị đóng · Vui lòng thử lại', '⚠️ 通知の許可ダイアログが閉じられました · もう一度お試しください', '⚠️ 通知權限提示已關閉 · 請再試一次');
      else msg = plPushFailText(plPushUi.step, plPushUi.detail);
      return '<div class="pl-notif-fb err" role="alert">' + msg + '</div>';
    }
    return plNotifIdleHintHTML();
  }
  function plNotifSyncAll() {
    try { plRenderMyBook(); } catch (e) {}
  }
  function plNotifAsk() {
    if (plPushUi.state === 'busy') return;
    if (!plNotifSupported()) {
      plPushUi = { state: 'err', reason: 'unsupported' };
      plNotifSyncAll();
      toast(L5('⚠️ 이 브라우저에서는 알림을 켤 수 없습니다 · 안드로이드 Chrome 또는 Safari에서 열어 주세요', '⚠️ Notifications can’t be enabled in this browser · Please open in Android Chrome or Safari', '⚠️ Không thể bật thông báo trên trình duyệt này · Vui lòng mở bằng Chrome trên Android hoặc Safari', '⚠️ このブラウザでは通知を有効にできません · Android Chrome または Safari で開いてください', '⚠️ 此瀏覽器無法開啟通知 · 請以 Android Chrome 或 Safari 開啟'));
      return;
    }
    if (Notification.permission === 'denied') {
      plPushUi = { state: 'err', reason: 'denied' };
      plNotifSyncAll();
      toast(L5('⚠️ 알림이 차단되어 있습니다 · 브라우저 주소창 옆 🔒 → 알림 \'허용\'으로 바꿔 주세요', '⚠️ Notifications are blocked · Tap 🔒 next to the address bar → set Notifications to “Allow”', '⚠️ Thông báo đang bị chặn · Nhấn 🔒 cạnh thanh địa chỉ → đặt Thông báo thành “Cho phép”', '⚠️ 通知がブロックされています · アドレスバー横の🔒 → 通知を「許可」に変更してください', '⚠️ 通知已封鎖 · 點擊網址列旁的 🔒 → 將通知改為「允許」'));
      return;
    }
    /* 이미 켜져 있으면 끄기 — 브라우저 푸시 구독을 해제하면 서버 발송 시 410 으로 자동 정리된다. */
    if (plPushIsOn()) {
      try { localStorage.setItem(GUEST_NOTIF_KEY, 'off'); } catch (e) {}
      try {
        navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); })
          .then(function (sub) { if (sub) return sub.unsubscribe(); })
          .catch(function () {});
      } catch (e) {}
      plPushOn = false; plPushEndpoint = ''; plPushStateSet({});
      plPushUi = { state: 'idle' };
      toast(L5('확정 알림을 껐습니다.', 'Confirmation alerts off.', 'Đã tắt thông báo xác nhận.', '確定通知をオフにしました。', '已關閉確認通知。'));
      plNotifSyncAll();
      return;
    }

    /* 1) 클릭 즉시 진행 표시 — disabled + ⏳ 알림 신청 중… */
    plPushUi = { state: 'busy' };
    plNotifSyncAll();
    const startedAt = Date.now();
    const finish = function (ui, msg) {
      const wait = Math.max(0, 420 - (Date.now() - startedAt));
      return new Promise(function (res) { setTimeout(res, wait); }).then(function () {
        plPushUi = ui;
        plNotifSyncAll();
        if (msg) toast(msg);
      });
    };

    const permWork = (Notification.permission === 'granted')
      ? Promise.resolve('granted')
      : Notification.requestPermission().catch(function () { return 'default'; });

    permWork.then(function (perm) {
      if (perm !== 'granted') {
        if (perm === 'denied') {
          return finish({ state: 'err', reason: 'denied' }, L5('⚠️ 알림이 차단되어 있습니다 · 브라우저 주소창 옆 🔒 → 알림 \'허용\'으로 바꿔 주세요', '⚠️ Notifications are blocked · Tap 🔒 next to the address bar → set Notifications to “Allow”', '⚠️ Thông báo đang bị chặn · Nhấn 🔒 cạnh thanh địa chỉ → đặt Thông báo thành “Cho phép”', '⚠️ 通知がブロックされています · アドレスバー横の🔒 → 通知を「許可」に変更してください', '⚠️ 通知已封鎖 · 點擊網址列旁的 🔒 → 將通知改為「允許」'));
        }
        return finish({ state: 'err', reason: 'dismissed' }, L5('⚠️ 알림 권한 요청이 취소되었습니다 · 다시 시도해 주세요', '⚠️ The notification permission prompt was dismissed · Please try again', '⚠️ Hộp thoại xin quyền thông báo đã bị đóng · Vui lòng thử lại', '⚠️ 通知の許可ダイアログが閉じられました · もう一度お試しください', '⚠️ 通知權限提示已關閉 · 請再試一次'));
      }
      try { localStorage.setItem(GUEST_NOTIF_KEY, 'on'); } catch (e) {}
      /* iOS Safari(홈 화면 미추가) — Push API 대신 1차 알림 폴백 + 명확한 안내 박스 */
      if (plPushIOSNeedsHome()) {
        plPushOn = false;
        return finish({ state: 'err', reason: 'ios' }, L5('⚠️ iOS는 공유 → \'홈 화면에 추가\' 후 열어 주세요', '⚠️ On iOS, tap Share → “Add to Home Screen”, then open it from there', '⚠️ Trên iOS, nhấn Chia sẻ → “Thêm vào Màn hình chính” rồi mở từ đó', '⚠️ iOS は共有 → 「ホーム画面に追加」後、そこから開いてください', '⚠️ iOS 請點分享 → 「加到主畫面」後再從那裡開啟'));
      }
      if (!plPushSupported()) {
        plPushOn = false;
        return finish({ state: 'err', reason: 'unsupported' }, L5('⚠️ 이 브라우저에서는 알림을 켤 수 없습니다 · 안드로이드 Chrome 또는 Safari에서 열어 주세요', '⚠️ Notifications can’t be enabled in this browser · Please open in Android Chrome or Safari', '⚠️ Không thể bật thông báo trên trình duyệt này · Vui lòng mở bằng Chrome trên Android hoặc Safari', '⚠️ このブラウザでは通知を有効にできません · Android Chrome または Safari で開いてください', '⚠️ 此瀏覽器無法開啟通知 · 請以 Android Chrome 或 Safari 開啟'));
      }
      return plPushEnsureSub().then(function (sub) {
        plPushOn = true; plPushEndpoint = (sub && sub.endpoint) || '';
        const st = plPushStateGet(); st.endpoint = plPushEndpoint; st.at = new Date().toISOString(); plPushStateSet(st);
        const codes = plPushPendingReceipts();
        if (!codes.length) {
          return finish({ state: 'ok', noTarget: true }, L5('✅ 알림이 신청됐습니다 · 예약 요청을 먼저 보내시면 이 기기로 확정 알림을 보내 드려요', '✅ Alerts enabled · Once you send a booking request, we’ll alert this device when it is confirmed', '✅ Đã đăng ký thông báo · Hãy gửi yêu cầu đặt bàn trước, chúng tôi sẽ báo đến thiết bị này', '✅ 通知を申し込みました · 先に予約リクエストを送ると、この端末に確定通知をお送りします', '✅ 已申請通知 · 請先送出訂位申請，我們會用這台裝置通知您'));
        }
        return plPushRegisterCodes(sub, codes).then(function (okCount) {
          if (okCount > 0) {
            return finish({ state: 'ok', noTarget: false }, L5('✅ 알림이 신청됐습니다 · 화면이 닫혀 있어도 예약 확정·거절을 알려 드립니다', '✅ Alerts enabled · We’ll notify you of confirmation or decline even while this screen is closed', '✅ Đã đăng ký thông báo · Chúng tôi sẽ báo xác nhận hoặc từ chối kể cả khi đã đóng trang', '✅ 通知を申し込みました · 画面を閉じていても予約確定・不可をお知らせします', '✅ 已申請通知 · 即使畫面關閉也會通知您預約確認或無法接受'));
          }
          return finish({ state: 'err', reason: 'error', step: 'register', detail: '0/' + codes.length }, plPushFailText('register', '0/' + codes.length));
        });
      }).catch(function (err) {
        const step = (err && err.plStep) || 'subscribe';
        const detail = (err && err.plDetail) || plPushErrCode(err, 'Error');
        return finish({ state: 'err', reason: 'error', step: step, detail: detail }, plPushFailText(step, detail));
      });
    }).catch(function (err) {
      const step = (err && err.plStep) || 'subscribe';
      const detail = (err && err.plDetail) || plPushErrCode(err, 'Error');
      return finish({ state: 'err', reason: 'error', step: step, detail: detail }, plPushFailText(step, detail));
    });
  }
  function plNotifyStatus(entry, status) {
    if (!plNotifOn()) return;
    const store = entry.store || T(plData().name);
    const title = status === 'confirmed'
      ? L5(store + ' 예약이 확정되었습니다', store + ' booking confirmed', store + ' đã xác nhận đặt bàn', store + ' の予約が確定しました', store + ' 預約已確認')
      : L5(store + ' 예약이 거절되었습니다', store + ' booking declined', store + ' từ chối đặt bàn', store + ' の予約は不可でした', store + ' 預約未獲接受');
    const body = L5('접수번호 ', 'Receipt ', 'Mã tiếp nhận ', '受付番号 ', '受理編號 ') + entry.receipt + (entry.owner_reply ? ' · ' + entry.owner_reply : '');
    try {
      new Notification(title, { body: body, tag: 'kamf-' + entry.receipt });
    } catch (e) {}
  }

  /* 접수 성공 직후 — 뚜렷한 초록 완료 카드(접수번호·요약·상태 배지·새 예약 요청하기) */
  function plReqDone(sum, b) {
    const d = plData();
    const out = document.getElementById('plReqOut');
    const form = document.querySelector('#plReqForm');
    const rno = (b && b.receipt_no) || '';
    const st = (b && b.status) || 'awaiting_approval';
    if (form) form.hidden = true;
    if (!out) return;
    out.innerHTML =
      '<div class="pl-done" id="plReqDone" role="status" aria-live="polite">' +
        '<div class="pl-done-h"><span class="pl-done-ic" aria-hidden="true">✅</span><b>' + L5('예약 요청이 접수되었습니다', 'Booking request received', 'Đã tiếp nhận yêu cầu đặt bàn', '予約リクエストを受け付けました', '已受理訂位申請') + '</b>' + plBookBadge({ receipt: rno, status: st }) + '</div>' +
        (rno ? '<p class="pl-done-no">' + L5('접수번호 ', 'Receipt ', 'Mã tiếp nhận ', '受付番号 ', '受理編號 ') + '<b>' + esc(rno) + '</b></p>' : '') +
        '<p class="pl-done-sum">' + esc(sum.date + ' ' + sum.time + ' · ' + sum.label + ' · ' + sum.name) + (sum.memo ? ' · ' + esc(sum.memo) : '') + '</p>' +
        '<p class="pl-done-note">' + L5('확정 전에는 결제가 없습니다. 매장(사람)이 확인하면 아래 [내 예약/문의]에 ✅ 예약 확정 배지와 사장님 답장이 표시됩니다.', 'No payment before confirmation. When the store (a person) confirms it, the ✅ confirmed badge and the owner’s reply appear in [My bookings & questions] below.', 'Chưa thanh toán trước khi xác nhận. Khi quán (người) xác nhận, nhãn ✅ Đã xác nhận và trả lời của quán sẽ hiện ở [Đặt chỗ & câu hỏi của tôi] bên dưới.', '確定前の支払いはありません。店舗（人）が確認すると、下の[私の予約・問い合わせ]に✅予約確定バッジと店舗からの返信が表示されます。', '確認前不會收費。店家（人工）確認後，下方[我的預約與詢問]會顯示 ✅ 預約已確認 標籤與店家回覆。') + '</p>' +
        '<div class="pl-actions">' +
          '<button type="button" class="pl-btn p" data-plnewreq>' + L5('새 예약 요청하기', 'Make another request', 'Tạo yêu cầu mới', 'もう一度予約リクエストする', '再次申請訂位') + '</button>' +
          '<button type="button" class="pl-btn" data-plrefresh>' + L5('상태 새로고침', 'Refresh status', 'Làm mới trạng thái', '状態を更新', '重新整理狀態') + '</button>' +
          '<a class="pl-btn" href="' + d.phoneHref + '">' + PL_ICON.phone + L5('전화로 확인', 'Confirm by phone', 'Xác nhận qua điện thoại', '電話で確認', '電話確認') + '</a>' +
          plNotifBtnHTML() +
        '</div>' +
        '<div class="pl-done-fb">' + plNotifFeedbackHTML() + '</div>' +
      '</div>';
  }

  function plMyBookItemHTML(b) {
    const st = plBookStatus(b);
    return '<li class="pl-book-item' + (st === 'confirmed' ? ' is-ok' : st === 'declined' ? ' is-no' : '') + '">' +
      '<div class="pl-book-top"><b>' + esc(b.store || '') + (b.receipt ? ' · ' + esc(b.receipt) : '') + '</b>' + plBookBadge(b) + '</div>' +
      '<span class="pl-book-when">' + esc((b.date || '') + ' ' + (b.time || '') + ' · ' + (b.people || '')) + (b.memo ? ' · ' + esc(b.memo) : '') + '</span>' +
      (b.owner_reply ? '<p class="pl-book-reply"><em>' + L5('사장님 답장', 'Owner reply', 'Trả lời của quán', '店舗からの返信', '店家回覆') + '</em> ' + esc(b.owner_reply) + '</p>' : '') +
      '<small>' + esc(plTimeText(b.at)) + (st === 'confirmed' && (b.confirmed_at || b.decided_at) ? ' · ' + L5('확정 ', 'confirmed ', 'xác nhận ', '確定 ', '確認 ') + esc(plTimeText(b.confirmed_at || b.decided_at)) : '') + '</small>' +
    '</li>';
  }

  function plRenderMyBook() {
    const box = document.getElementById('plMyBookBody');
    const list = guestBookGet();
    const note = plNotifFeedbackHTML();
    if (box) {
      box.innerHTML =
        '<div class="pl-mybook-bar">' + plNotifBtnHTML() + '<button type="button" class="pl-btn" data-plrefresh>↻ ' + L5('상태 새로고침', 'Refresh status', 'Làm mới trạng thái', '状態を更新', '重新整理狀態') + '</button></div>' +
        note +
        (list.length
          ? '<ul class="pl-mybook-list">' + list.map(plMyBookItemHTML).join('') + '</ul>'
          : '<p class="pl-mybook-empty">' + L5('아직 예약·문의가 없어요. 위에서 예약 요청을 보내면 여기에 바로 표시됩니다.', 'No bookings or questions yet. Send a request above and it appears here right away.', 'Chưa có đặt chỗ hay câu hỏi. Gửi yêu cầu ở trên và nó sẽ hiện ở đây ngay.', 'まだ予約・問い合わせはありません。上から予約リクエストを送ると、ここにすぐ表示されます。', '目前沒有預約或詢問。從上方送出訂位申請後會立即顯示於此。') + '</p>');
    }
    /* 완료 카드의 배지·알림 버튼도 최신 상태로 맞춘다 */
    const done = document.getElementById('plReqDone');
    if (done && list.length) {
      const latest = list[0];
      const badge = done.querySelector('.pl-badge');
      if (badge && plBookStatus(latest)) badge.outerHTML = plBookBadge(latest);
      const doneNotifBtn = done.querySelector('[data-plnotif]');
      if (doneNotifBtn) doneNotifBtn.outerHTML = plNotifBtnHTML();
      const doneFb = done.querySelector('.pl-done-fb');
      if (doneFb) doneFb.innerHTML = plNotifFeedbackHTML();
      const oldReply = done.querySelector('.pl-book-reply');
      if (oldReply) oldReply.remove();
      if (latest.owner_reply) {
        const p = document.createElement('p');
        p.className = 'pl-book-reply';
        p.innerHTML = '<em>' + L5('사장님 답장', 'Owner reply', 'Trả lời của quán', '店舗からの返信', '店家回覆') + '</em> ' + esc(latest.owner_reply);
        const anchor = done.querySelector('.pl-done-note');
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(p, anchor);
      }
    }
    /* 모달이 열려 있으면 같이 갱신 */
    try {
      const gm = document.getElementById('gmyModal');
      if (gm && !gm.hidden && gmyKind === 'book') renderGuestMine();
    } catch (e) {}
  }

  function plBookSync() {
    const list = guestBookGet();
    const targets = list.filter(function (b) { return b.receipt && /^KMB-/.test(String(b.receipt)); });
    if (!targets.length || plBookSyncBusy) return Promise.resolve(list);
    plBookSyncBusy = true;
    const jobs = targets.map(function (b) {
      return fetch(API_BASE + '/v1/kamf/bookings/' + encodeURIComponent(b.receipt), { headers: { accept: 'application/json' } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { return { receipt: b.receipt, j: j }; })
        .catch(function () { return null; });
    });
    return Promise.all(jobs).then(function (results) {
      plBookSyncBusy = false;
      const cur = guestBookGet();
      let changed = false;
      results.forEach(function (res) {
        if (!res || !res.j || !res.j.ok) return;
        const idx = cur.findIndex(function (x) { return x.receipt === res.receipt; });
        if (idx < 0) return;
        const e = cur[idx];
        const prev = plBookStatus(e);
        const next = res.j.status === 'confirmed' ? 'confirmed' : res.j.status === 'declined' ? 'declined' : 'awaiting_approval';
        if (e.status !== next) { e.status = next; changed = true; }
        if ((res.j.owner_reply || '') !== (e.owner_reply || '')) { e.owner_reply = res.j.owner_reply || ''; changed = true; }
        if (res.j.confirmed_at && e.confirmed_at !== res.j.confirmed_at) { e.confirmed_at = res.j.confirmed_at; changed = true; }
        if (res.j.decided_at && e.decided_at !== res.j.decided_at) { e.decided_at = res.j.decided_at; changed = true; }
        if (prev !== next && (next === 'confirmed' || next === 'declined') && !e.notified && plNotifOn()) {
          e.notified = true; changed = true;
          plNotifyStatus(e, next);
        }
      });
      if (changed) { try { localStorage.setItem(GUEST_BOOK_KEY, JSON.stringify(cur)); } catch (err) {} }
      plRenderMyBook();
      return cur;
    }).catch(function () { plBookSyncBusy = false; return guestBookGet(); });
  }

  function plBookPollStart() {
    if (plBookPollTimer) return;
    plBookPollTimer = setInterval(function () {
      try {
        if (document.visibilityState !== 'visible') return;
        const list = guestBookGet();
        if (!list.some(function (b) { return b.receipt && plBookStatus(b) === 'awaiting_approval'; })) return;
        plBookSync();
      } catch (e) {}
    }, 20000);
  }

  /* ---------------- 공유 ---------------- */
  function plShareURL() {
    const base = location.origin + '/';
    const q = lang === 'ko' ? '' : '?lang=' + lang;
    const h = '#store-' + plStore + (plTab === 'home' ? '' : '/' + plTab);
    return base + q + h;
  }

  function renderShare() {
    const url = plShareURL();
    const body = document.querySelector('#shareBody');
    const title = document.querySelector('#shareTitle');
    const lead = document.querySelector('#shareLead');
    if (title) title.textContent = L5('이 매장 페이지 공유', 'Share this store page', 'Chia sẻ trang quán', 'この店舗ページを共有', '分享此店家頁面');
    if (lead) lead.textContent = L5('링크와 QR은 같은 주소로 열립니다.', 'The link and the QR open the same address.', 'Liên kết và QR mở cùng địa chỉ.', 'リンクとQRは同じURLを開きます。', '連結與 QR 開啟同一網址。');
    if (!body) return;
    body.innerHTML = '' +
      '<div class="share-url"><input id="shareUrl" type="text" readonly value="' + esc(url) + '" aria-label="' + L5('매장 페이지 주소', 'Store page URL', 'Địa chỉ trang quán', '店舗ページURL', '店家頁面網址') + '">' +
        '<button type="button" class="pl-btn" id="shareCopy">' + PL_ICON.copy + L5('복사', 'Copy', 'Sao chép', 'コピー', '複製') + '</button></div>' +
      '<div class="share-qr" id="shareQr" aria-hidden="true"></div>' +
      '<p class="share-qr-cap">' + L5('QR을 찍으면 이 매장 페이지로 열립니다.', 'Scan the QR to open this store page.', 'Quét QR để mở trang quán này.', 'QRを読み取るとこの店舗ページが開きます。', '掃描 QR 即可開啟此店家頁面。') + '</p>' +
      '<div class="pl-actions">' +
        (navigator.share ? '<button type="button" class="pl-btn p" id="shareNative">' + PL_ICON.share + L5('공유하기', 'Share', 'Chia sẻ', '共有する', '分享') + '</button>' : '') +
        '<a class="pl-btn" href="' + plData().phoneHref + '">' + PL_ICON.phone + L5('전화하기', 'Call', 'Gọi điện', '電話する', '打電話') + '</a>' +
      '</div>' +
      '<p class="ar-note">' + L5('같은 주소를 손님의 AI 비서에게 보내도 됩니다. AI 비서는 이 페이지의 JSON-LD·llms.txt를 읽고 영업시간·메뉴·예약을 대신 확인합니다.', 'You can send the same URL to a guest’s AI assistant: it reads this page’s JSON-LD and llms.txt to check hours, menu and bookings.', 'Bạn có thể gửi cùng địa chỉ cho trợ lý AI của khách: nó đọc JSON-LD và llms.txt của trang để kiểm tra giờ, thực đơn, đặt bàn.', '同じURLをお客様のAI秘書に送ることもできます。AI秘書はこのページのJSON-LD・llms.txtを読み、営業時間・メニュー・予約を確認します。', '也可把同一網址傳給客人的 AI 助理：它會讀取本頁的 JSON-LD 與 llms.txt，代為確認營業時間、菜單與訂位。') + '</p>';
    const qrBox = document.querySelector('#shareQr');
    const paintQr = function () {
      if (typeof qrcode === 'function') {
        try {
          const qr = qrcode(0, 'M');
          qr.addData(url);
          qr.make();
          qrBox.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 1, scalable: true });
        } catch (e) { qrBox.hidden = true; }
      } else { qrBox.hidden = true; }
    };
    if (qrBox) {
      if (typeof qrcode === 'function') paintQr();
      else {
        /* qrcode.min.js 는 공유 창을 열 때 처음 필요할 때 받는다 (2026-12-21) */
        qrBox.hidden = true;
        kamfEnsureScript('qrcode').then(function () { if (document.body.contains(qrBox)) { qrBox.hidden = false; paintQr(); } });
      }
    }
    const cp = document.querySelector('#shareCopy');
    if (cp) cp.addEventListener('click', function () {
      const inp = document.querySelector('#shareUrl');
      if (inp) { inp.select(); }
      copyText(url);
      toast(T(S.toastCopied));
    });
    const nat = document.querySelector('#shareNative');
    if (nat) nat.addEventListener('click', function () {
      navigator.share({ title: T(plData().name), text: T(plData().tag), url: url }).catch(function () {});
    });
  }

  /* ---------------- AI가 읽는 정보 모달 ---------------- */
  function jsonLdStore() {
    try {
      const nodes = Array.prototype.slice.call(document.querySelectorAll('script[type="application/ld+json"]'));
      for (let i = 0; i < nodes.length; i++) {
        const data = JSON.parse(nodes[i].textContent);
        const graph = data['@graph'] || (Array.isArray(data) ? data : [data]);
        const wantType = 'Restaurant';
        const hit = graph.filter(function (n) { return n && n['@type'] === wantType; })[0]
          || graph.filter(function (n) { return n && n['@type'] === 'Restaurant'; })[0];
        if (hit) return hit;
      }
    } catch (e) {}
    return null;
  }

  function renderAiRead() {
    const body = document.querySelector('#aiReadBody');
    const lead = document.querySelector('#aiReadLead');
    if (!body) return;
    if (lead) lead.textContent = L5('사람이 보는 이 페이지와, AI 비서가 읽는 구조화 정보는 같은 값입니다.', 'The page people see and the structured data AI assistants read hold the same values.', 'Trang người xem và dữ liệu AI đọc có cùng giá trị.', '人が見るページとAI秘書が読む構造化情報は同じ値です。', '人看的頁面與 AI 助理讀的結構化資料是同一組數值。');
    const demoOn = owDemoIsOn();
    if (demoOn && lead) lead.textContent = L5('[예시 데이터] 테스트 체험용 구조화 정보 예시예요. 손님 화면에 공개되면 실제 공개 값으로 바뀝니다.', '[Sample data] Example structured data for the test trial. It is replaced with the real published values once shown on the guest screen.', '[Dữ liệu mẫu] Dữ liệu cấu trúc ví dụ cho bản thử nghiệm. Khi hiện trên trang khách sẽ chuyển thành giá trị công khai thật.', '[サンプルデータ] テスト体験用の構造化情報の例です。お客様画面に公開されると実際の公開値に変わります。', '[範例資料] 測試體驗用結構化資訊範例。公開到顧客畫面後會改為實際公開值。');
    const node = demoOn ? null : jsonLdStore();
    const json = demoOn ? JSON.stringify(owDemoJsonLd(), null, 2) : (node ? JSON.stringify(node, null, 2) : L5('구조화 데이터를 읽지 못했습니다.', 'Could not read the structured data.', 'Không đọc được dữ liệu cấu trúc.', '構造化データを読み取れませんでした。', '無法讀取結構化資料。'));
    body.innerHTML = '' +
      '<div class="ar-tabs">' +
        '<button type="button" class="ar-tab' + (plAiReadTab === 'json' ? ' is-on' : '') + '" data-artab="json">JSON-LD · Schema.org</button>' +
        '<button type="button" class="ar-tab' + (plAiReadTab === 'llms' ? ' is-on' : '') + '" data-artab="llms">llms.txt</button>' +
      '</div>' +
      '<pre class="ar-pre" id="arBody">' + esc(plAiReadTab === 'json' ? json : (llmsCache || L5('llms.txt를 불러오는 중입니다…', 'Loading llms.txt…', 'Đang tải llms.txt…', 'llms.txt を読み込み中…', '正在載入 llms.txt…'))) + '</pre>' +
      '<div class="ar-links">' +
        '<a href="llms.txt" target="_blank" rel="noopener">llms.txt ↗</a>' +
        '<a href="robots.txt" target="_blank" rel="noopener">robots.txt ↗</a>' +
        '<a href="sitemap.xml" target="_blank" rel="noopener">sitemap.xml ↗</a>' +
      '</div>' +
      '<p class="ar-note">' + (demoOn ? L5('[예시 데이터] 아래 JSON은 체험용 예시예요. 공개 파일은 llms.txt·robots.txt·sitemap.xml 링크에서 실제 파일 그대로 열립니다. ', '[Sample data] The JSON below is a trial example. The published files open as they are from the llms.txt / robots.txt / sitemap.xml links below. ', '[Dữ liệu mẫu] JSON dưới đây là ví dụ thử nghiệm. Các tệp công khai mở nguyên văn từ liên kết llms.txt / robots.txt / sitemap.xml bên dưới. ', '[サンプルデータ] 下のJSONは体験用の例です。公開ファイルは下のllms.txt・robots.txt・sitemap.xmlリンクからそのまま開けます。 ', '[範例資料] 下方 JSON 為體驗範例。公開檔案可從下方 llms.txt、robots.txt、sitemap.xml 連結直接開啟。 ') : '') + L5('이 화면은 실제로 공개된 파일과 이 페이지의 구조화 데이터를 그대로 보여 줍니다. 어떤 AI가 이 정보를 인용할지, 노출 순위가 어떻게 될지는 각 AI가 정하며 KAMF는 보장하지 않습니다.', 'This shows the actual published files and this page’s structured data as they are. Which AI cites them and how they rank is decided by each AI; KAMF does not guarantee ranking.', 'Màn hình này hiển thị đúng các tệp đã công bố và dữ liệu cấu trúc của trang. Việc AI nào trích dẫn và thứ hạng ra sao do từng AI quyết định; KAMF không bảo đảm thứ hạng.', 'この画面は実際に公開されているファイルと、このページの構造化データをそのまま表示します。どのAIが引用するか、表示順位は各AIが決めるもので、KAMFは順位を保証しません。', '此畫面如實顯示已公開的檔案與本頁的結構化資料。哪個 AI 會引用、排序如何由各 AI 決定，KAMF 不保證排名。') + '</p>';
    if (plAiReadTab === 'llms' && !llmsCache) {
      fetch('llms.txt', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : Promise.reject(); }).then(function (txt) {
        llmsCache = txt;
        const el = document.querySelector('#arBody');
        if (el) el.textContent = txt;
      }).catch(function () {
        const el = document.querySelector('#arBody');
        if (el) el.textContent = L5('llms.txt를 불러오지 못했습니다. /llms.txt에서 바로 열어 보실 수 있습니다.', 'Could not load llms.txt. You can open /llms.txt directly.', 'Không tải được llms.txt. Mở trực tiếp /llms.txt.', 'llms.txt を読み込めませんでした。/llms.txt を直接開いてご覧ください。', '無法載入 llms.txt，可直接開啟 /llms.txt。');
      });
    }
  }

  /* ---------------- 모달 ---------------- */
  function openModal(id) {
    const m = document.querySelector('#' + id);
    if (!m) return;
    m.hidden = false;
    m.classList.add('open');
    document.body.style.overflow = 'hidden';
    try { dfHistPushOverlay('modal:' + id); } catch (e) {}
  }
  function closeModal(id) {
    const m = document.querySelector('#' + id);
    if (!m) return;
    m.classList.remove('open');
    m.hidden = true;
    document.body.style.overflow = '';
  }

  /* 사장님 로그인 = 「사장님을 위한 KAMF 사용 설명서」 — 영도 님이 승인한 5대 혜택(5개국어).
     등록비 0원·1분 연동으로 AI 검색부터 홍보·세금까지 이어진다는 점을 로그인 전에 먼저 보여 준다.
     SSO 위젯이 붙기 전까지는 비로그인 방문자에게 사장님 화면을 바로 열어 주지 않는다. */
  function renderLogin() {
    const t = document.querySelector('#loginTitle');
    const lead = document.querySelector('#loginLead');
    const body = document.querySelector('#loginBody');
    if (!body) return;
    /* 이미 통합 로그인된 일반 회원이 ?mode=owner 로 돌아오면 설명서 모달에 가 두지 않고
       「이미 로그인되어 있음 · 일반 회원 / 사장님 권한 구분」 안내를 보여 준다 (2026-12-19). */
    const sess = aidodoSessionNow();
    if (sess && !sessionAllowsOwner(sess)) { renderLoginMember(sess); return; }
    if (t) t.textContent = L5('사장님 로그인', 'Owner sign-in', 'Đăng nhập chủ quán', 'オーナーログイン', '老闆登入');
    if (lead) lead.textContent = L5('등록비 0원 · 1분 연동으로 AI 검색부터 홍보·세금까지', 'No setup fee · one-minute link from AI search to promotion and tax', 'Miễn phí đăng ký · liên kết 1 phút từ tìm kiếm AI đến quảng bá và thuế', '登録料0円・1分連携でAI検索から宣伝・税務まで', '登録費 0 元 · 1 分鐘串接，從 AI 搜尋到宣傳、稅務');
    body.innerHTML = '' +
      /* 실제 로그인 CTA 는 모달 맨 위 — 모바일에서 하단 「AI 상담」 플로팅 버튼에 가리지 않게 (2026-12-19) */
      '<div class="lg-cta-top">' +
        '<a class="btn btn-primary btn-block" href="' + kamfAccountUrl(KAMF_OWNER_URL) + '" data-aidodo-owner-login>' + L5('통합 로그인 · 무료 도입 신청', 'Sign in · apply for free', 'Đăng nhập · đăng ký miễn phí', '統合ログイン・無料導入申し込み', '整合登入 · 免費導入申請') + ' ↗</a>' +
        '<p class="modal-note">' + L5('로그인하면 이 화면으로 바로 돌아와 사장님 관리 화면이 열립니다. 한 번 로그인하면 aidodo.kr의 11개 사이트에 그대로 적용됩니다.', 'After signing in you come straight back here and the owner console opens. One sign-in covers all eleven aidodo.kr sites.', 'Đăng nhập xong bạn quay lại ngay và màn hình quản lý chủ quán sẽ mở. Một lần đăng nhập áp dụng cho cả 11 trang aidodo.kr.', 'ログインするとこの画面に戻り、オーナー管理画面が開きます。1回のログインでaidodo.krの11サイトに適用されます。', '登入後會立即回到本頁並開啟老闆管理畫面。一次登入即套用於 aidodo.kr 的 11 個網站。') + '</p>' +
      '</div>' +
      '<div class="lg-step">' +
        '<p class="lg-t">' + PL_ICON.doc + L5('사장님을 위한 5대 혜택', 'Five benefits for owners', 'Năm lợi ích cho chủ quán', 'オーナー向け5つの特典', '給老闆的五大優勢') + '</p>' +
        '<ol class="lg-guide">' +
          '<li><b>' + L5('① SEO 무료 분석 & AI 검색 완비', '① Free SEO check, fully AI-searchable', '① Phân tích SEO miễn phí & sẵn sàng cho AI', '① SEO無料分析＆AI検索対応', '① 免費 SEO 分析 & AI 搜尋完備') + '</b>' +
            '<span>' + L5('네이버·구글·ChatGPT·Gemini AI 비서가 우리 가게 정보(메뉴·영업시간·위치)를 바로 읽어가도록 자동 세팅합니다.', 'Naver, Google, ChatGPT and Gemini assistants read your menu, hours and location straight away — set up automatically.', 'Trợ lý Naver, Google, ChatGPT, Gemini đọc ngay thực đơn, giờ mở cửa và vị trí của quán — thiết lập tự động.', 'ネイバー・Google・ChatGPT・GeminiのAI秘書が、メニュー・営業時間・場所をすぐ読み取れるよう自動設定します。', '讓 Naver、Google、ChatGPT、Gemini 的 AI 助理直接讀到店家的菜單、營業時間、位置，自動設定完成。') + '</span></li>' +
          '<li><b>' + L5('② 내 주변 상권 · 옆집 10곳 비교', '② My market and the ten shops next door', '② Khu vực quanh quán · so sánh 10 quán bên cạnh', '② 周辺商圏・隣の店10店比較', '② 周邊商圈 · 隔壁 10 家比較') + '</b>' +
            '<span>' + L5('반경 500m~1km 같은 업종 수, 가까운 옆집 10곳의 평점·리뷰를 실제 상가 데이터로 비교합니다.', 'Same-category counts within 500 m to 1 km, plus the ratings and reviews of the nearest ten shops, from real shop data.', 'Số quán cùng ngành trong 500 m–1 km và điểm, đánh giá của 10 quán gần nhất từ dữ liệu thật.', '半径500m〜1kmの同業種数と、近い隣の店10店の評価・口コミを実際の商街データで比較します。', '以實際商街資料比較半徑 500 公尺至 1 公里內的同業別數量，以及最近 10 家隔壁店家的評分與評論。') + '</span></li>' +
          '<li><b>' + L5('③ 구글 · 네이버 · 카카오 통합 분석', '③ Google, Naver and Kakao in one analysis', '③ Phân tích hợp nhất Google · Naver · Kakao', '③ Google・Naver・Kakaoの統合分析', '③ Google、Naver、Kakao 整合分析') + '</b>' +
            '<span>' + L5('세 곳에 흩어진 평점·리뷰를 한 화면에 모으고 AI가 요약합니다. 확인된 값만 숫자로 표시합니다.', 'Ratings and reviews scattered across the three are gathered on one screen and summarised by AI. Only values actually read appear as numbers.', 'Điểm và đánh giá ở ba nơi được gom về một màn hình và AI tóm tắt. Chỉ giá trị đọc được mới hiện số.', '3か所に散らばる評価・口コミを1画面に集め、AIが要約します。取得できた値だけを数値で表示します。', '把三處散落的評分與評論集中到一個畫面並由 AI 摘要，只顯示實際讀取到的數值。') + '</span></li>' +
          '<li><b>' + L5('④ 인스타그램 · 주말 홍보물 자동 제작', '④ Instagram and weekend promo made for you', '④ Tự tạo Instagram và ấn phẩm quảng bá cuối tuần', '④ Instagram・週末の販促物を自動作成', '④ Instagram · 週末宣傳物自動製作') + '</b>' +
            '<span>' + L5('매장 정보·메뉴를 바탕으로 SNS 게시물과 포스터 초안을 만듭니다. 사장님은 확인하고 올리기만 하면 됩니다.', 'Drafts SNS posts and posters from your store details and menu. You check them and post.', 'Tạo bản nháp bài SNS và poster từ thông tin quán và thực đơn. Bạn chỉ cần kiểm tra và đăng.', '店舗情報・メニューをもとにSNS投稿とポスターの下書きを作ります。確認して投稿するだけです。', '依店家資訊與菜單產生 SNS 貼文與海報草稿，您確認後發布即可。') + '</span></li>' +
          '<li><b>' + L5('⑤ 예약 · 매출 · 세금(부가세) 정리', '⑤ Bookings, sales and VAT in one place', '⑤ Đặt chỗ · doanh thu · thuế (VAT) một nơi', '⑤ 予約・売上・税金（消費税）の整理', '⑤ 訂位 · 營收 · 稅務（營業稅）整理') + '</b>' +
            '<span>' + L5('예약 접수부터 월간 예상 매출·부가세·공과금 관리까지 한곳에서 연결됩니다. 세금 숫자는 제휴 세무사 검증 전 예상치로 표시합니다.', 'From taking bookings to monthly estimated sales, VAT and utility bills — connected in one place. Tax figures are shown as estimates before partner-accountant review.', 'Từ nhận đặt chỗ đến doanh thu ước tính tháng, VAT và hoá đơn tiện ích — nối tại một nơi. Số thuế là ước tính trước khi kế toán đối tác xác nhận.', '予約受付から月間の見込み売上・消費税・公共料金の管理まで1か所でつながります。税額は提携会計士の確認前の見込み値として表示します。', '從受理訂位到月預估營收、營業稅與公用事業費管理，都在一處串接。稅額為合作會計師驗證前的預估值。') + '</span></li>' +
        '</ol>' +
        '<p class="lg-price" role="note">' +
          '<span class="lg-price-r is-free"><b>' + L5('무료', 'Free', 'Miễn phí', '無料', '免費') + '</b> ' + L5('기본 캄프 무료(매장 등록·지도 목록·등록비 0원)', 'Basic KAMF free (store registration · map listing · ₩0 setup fee)', 'KAMF cơ bản miễn phí (đăng ký quán · niêm yết bản đồ · phí đăng ký 0 KRW)', '基本KAMF無料（店舗登録・地図掲載・登録料0ウォン）', '基本 KAMF 免費（店家登錄 · 地圖列示 · 登錄費 0 韓元）') + '</span>' +
          '<span class="lg-price-r is-paid"><b>' + L5('유료', 'Paid', 'Trả phí', '有料', '付費') + '</b> ' + L5('원가가 드는 추가 기능만 쓸 때 가격 표시 · 자동 결제 없음', 'Cost-bearing add-ons only — price shown when used · no auto-charge', 'Chỉ tính năng thêm có chi phí — hiện giá khi dùng · không tự động trừ tiền', '原価のかかる追加機能のみ使うとき価格表示・自動請求なし', '只有耗費成本的加值功能在使用時顯示價格 · 不會自動扣款') + '</span>' +
        '</p>' +
      '</div>' +
      railNoteHtml() +
      '<p class="modal-note">' + L5('계정이 없으신가요? 도입 상담은 godori@aidodo.kr · 02-1544-7668 (평일 09:00–18:00 KST)로 연락 주세요.', 'No account yet? Talk to us at godori@aidodo.kr · +82-2-1544-7668 (weekdays 09:00–18:00 KST).', 'Chưa có tài khoản? Liên hệ godori@aidodo.kr · +82-2-1544-7668 (ngày làm việc 09:00–18:00 KST).', 'アカウントをお持ちでない場合は godori@aidodo.kr · +82-2-1544-7668（平日 09:00–18:00 KST）へご連絡ください。', '還沒有帳號嗎？請洽 godori@aidodo.kr · +82-2-1544-7668（平日 09:00–18:00 KST）。') + '</p>';
  }

  /* 이미 통합 로그인된 일반 회원(사장님 권한 없음) — 설명서 대신 지금 로그인 상태와 권한 구분 안내 (2026-12-19). */
  function renderLoginMember(s) {
    const t = document.querySelector('#loginTitle');
    const lead = document.querySelector('#loginLead');
    const body = document.querySelector('#loginBody');
    if (!body) return;
    const u = (s && s.user) || {};
    const who = u.name || u.email || '';
    const roleTxt = u.isAdmin ? L5('관리자', 'Admin', 'Quản trị', '管理者', '管理員') : L5('일반 회원 · 직원·손님', 'Member · employee/guest', 'Thành viên · nhân viên/khách', '一般会員・従業員／お客様', '一般會員 · 員工／顧客');
    if (t) t.textContent = L5('직원·손님(일반 회원)으로 로그인되어 있습니다', 'Signed in as an employee/guest (member)', 'Đã đăng nhập với vai trò nhân viên/khách (thành viên)', '従業員・お客様（一般会員）でログイン中です', '已以員工／顧客（一般會員）身分登入');
    if (lead) lead.textContent = L5('사장님 화면은 사장님 권한이 있는 계정에서만 열립니다. 쿠폰 지갑·Pay 급여·본국 송금 복지·본국 가족 캄프 초대는 KAMF MY(직원·손님 화면)에서 바로 쓸 수 있습니다.', 'The owner screen opens only for accounts with owner permission. The coupon wallet, Pay payroll & remittance welfare and the family invite to KAMF are right in KAMF MY (employee/guest view).', 'Màn hình chủ quán chỉ mở cho tài khoản có quyền chủ quán. Ví mã, phúc lợi lương · chuyển tiền và lời mời gia đình dùng KAMF có ngay trong KAMF MY (giao diện nhân viên/khách).', 'オーナー画面はオーナー権限のあるアカウントでのみ開きます。クーポン財布・Pay給与・本国送金福利・母国家族のKAMF招待はKAMF MY（従業員・お客様画面）ですぐ使えます。', '老闆畫面只有具老闆權限的帳號才能開啟。優惠券錢包、Pay 薪資與本國匯款福利、邀請祖國家人在 KAMF，都能在 KAMF MY（員工／顧客畫面）直接使用。');
    body.innerHTML = '' +
      '<div class="lg-step lg-member">' +
        '<p class="lg-t">' + PL_ICON.people + L5('지금 로그인된 계정', 'Currently signed-in account', 'Tài khoản đang đăng nhập', '現在ログイン中のアカウント', '目前登入的帳號') + '</p>' +
        '<p class="lg-who"><b>' + esc(who) + '</b>' + (u.email ? ' <span>' + esc(u.email) + '</span>' : '') + '</p>' +
        '<p class="lg-role"><span class="lg-role-tag">' + esc(roleTxt) + '</span> · ' + L5('사장님 권한 없음', 'no owner permission', 'không có quyền chủ quán', 'オーナー権限なし', '無老闆權限') + '</p>' +
        railNoteHtml() +
        '<div class="lg-member-acts">' +
          '<a class="btn btn-primary btn-block" href="https://kamf.aidodo.kr/my/?lang=' + encodeURIComponent(lang || 'ko') + '" data-aidodo-member-account>' + L5('직원·손님 화면(KAMF MY) 열기 →', 'Open the employee/guest view (KAMF MY) →', 'Mở giao diện nhân viên/khách (KAMF MY) →', '従業員・お客様画面（KAMF MY）を開く →', '開啟員工／顧客畫面（KAMF MY）→') + '</a>' +
          '<a class="pl-btn" href="https://kamf.aidodo.kr/?wallet=1" target="_blank" rel="noopener">🎟️ ' + L5('내 쿠폰 지갑', 'My coupon wallet', 'Ví mã của tôi', 'クーポン財布', '我的優惠券錢包') + ' ↗</a>' +
          '<button type="button" class="pl-btn" data-lg-logout>' + L5('다른 계정으로 로그인', 'Sign in with another account', 'Đăng nhập tài khoản khác', '別のアカウントでログイン', '以其他帳號登入') + '</button>' +
        '</div>' +
        '<details class="lg-owner-ask" style="margin-top:12px">' +
          '<summary style="cursor:pointer;font-weight:750">' + L5('사장님이신가요? 사장님 권한 추가하기', 'Are you the store owner? Add the owner role', 'Bạn là chủ quán? Thêm vai trò chủ quán', 'オーナーですか？オーナー権限を追加', '您是老闆嗎？新增老闆角色') + '</summary>' +
          '<ol class="lg-guide lg-guide-num">' +
            '<li><b>' + L5('① 사장님 역할 추가', '① Add the owner role', '① Thêm vai trò chủ quán', '① オーナー権限を追加', '① 新增老闆角色') + '</b><span>' + L5('아래 버튼을 누르면 이 계정에 사장님 역할이 바로 붙습니다.', 'The button below adds the owner role to this account right away.', 'Nút bên dưới thêm ngay vai trò chủ quán cho tài khoản này.', '下のボタンを押すと、このアカウントにオーナー権限がすぐ付きます。', '按下按鈕，這個帳號馬上取得老闆角色。') + '</span></li>' +
            '<li><b>' + L5('② 매장 등록·연결', '② Register or link your store', '② Đăng ký · liên kết quán', '② 店舗登録・連携', '② 店家註冊 · 連動') + '</b><span>' + L5('캄프에서 매장 이름·주소를 등록하거나 내 매장을 연결합니다.', 'Register the store name and address on KAMF, or link your store.', 'Nhập tên, địa chỉ quán trên KAMF hoặc liên kết quán của bạn.', 'KAMFで店名・住所を登録するか、自店を連携します。', '在 KAMF 輸入店名、地址或連動您的店家。') + '</span></li>' +
            '<li><b>' + L5('③ 로그인 = 무료 시작', '③ Sign-in = free start', '③ Đăng nhập = bắt đầu miễn phí', '③ ログイン＝無料開始', '③ 登入＝免費開始') + '</b><span>' + L5('사장님 권한으로 로그인하면 로그인이 곧 동의입니다 — 별도 동의 없이 바로 무료로 시작하고 AI 응대·예약·손님 질문지·단골 관리이 열립니다. 결제 동의는 유료 결제 때 한 번에 받습니다.', 'Once you are signed in with the owner role, your sign-in is the consent — you start free right away with no separate consent, and AI replies, bookings, guest questions and regulars open. Payment consent is collected in one place only when you pay.', 'Khi đã đăng nhập với quyền chủ quán, đăng nhập là đồng ý — bắt đầu miễn phí ngay không cần đồng ý riêng, và AI trả lời, đặt chỗ, phiếu, quản lý khách quen sẽ mở. Đồng ý thanh toán chỉ thu một lần khi bạn trả phí.', 'オーナー権限でログインすると、ログインがそのまま同意です — 別同意なしですぐ無料開始し、AI応答・予約・お客様への質問・常連管理が開きます。決済の同意は有料決済のときにまとめて伺います。', '以老闆權限登入後，登入即為同意 —— 不用另外同意就立即免費開始，AI 應對、預約、客人問題與常客管理 也會開啟。付款同意只在付費時一次收集。') + '</span></li>' +
          '</ol>' +
          '<p class="modal-note" id="lgMemberMsg" role="status" aria-live="polite"></p>' +
          '<div class="lg-member-acts">' +
            '<button type="button" class="btn btn-primary btn-block" data-lg-add-owner>' + L5('사장님 역할 추가하기', 'Add the owner role', 'Thêm vai trò chủ quán', 'オーナー権限を追加する', '新增老闆角色') + '</button>' +
            '<a class="pl-btn p" href="https://kamf.aidodo.kr/kamf-owner/" target="_blank" rel="noopener">' + L5('사장님 권한 받고 무료로 시작', 'Get the owner role and start free', 'Nhận quyền chủ quán và bắt đầu miễn phí', 'オーナー権限を得て無料開始', '取得老闆權限並免費開始') + ' ↗</a>' +
          '</div>' +
        '</details>' +
      '</div>';
  }

  /* ---------------- 사장님 모드 ---------------- */
  function setMode(m, opts) {
    opts = opts || {};
    mode = m;
    const g = document.querySelector('#guestApp');
    const o = document.querySelector('#ownerApp');
    if (!g || !o) return;
    if (m === 'owner') {
      g.hidden = true;
      o.hidden = false;
      document.body.classList.add('is-owner');
      closePlaceDrawer();
      plStore = PLACE_DATA.seoul ? 'seoul' : (Object.keys(PLACE_DATA)[0] || OW_DEMO_KEY);
      /* 첫 진입은 항상 큰 버튼 2개(내부·외부)만 — 세부 메뉴는 눌렀을 때만 펼친다. */
      owAxis = '';
      owVerifyKind = '';
      owVerifyDone = '';
      renderOwnerBanner();
      renderOwnerDrawer();
      switchView('owner');
      renderOwnerHome();
      /* 디자인웍스 매장(store_key=indeco-design) — 전용 모듈(dw-owner.js)을 받아 그 화면으로 다시 그린다 (2026-12-27) */
      try {
        const sk = String(new URLSearchParams(location.search).get('store_key') || '').toLowerCase();
        if (sk === 'indeco-design' || sk === 'design-works') {
          kamfEnsureScript('dw-owner').then(function () { if (window.KAMF_DW_OWNER) window.KAMF_DW_OWNER.refresh(); });
        }
      } catch (e) {}
    } else {
      o.hidden = true;
      g.hidden = false;
      document.body.classList.remove('is-owner');
      closeDrawer();
      if (!opts.keepTab) plTab = 'home';
      if (!opts.keepView) plView = 'dir';
      renderGuest();
      try {
        if (HASH_VIEW[(location.hash || '').toLowerCase()]) history.replaceState(null, '', location.pathname + location.search);
      } catch (e) {}
    }
    const skip = document.querySelector('#skipLink');
    if (skip) skip.setAttribute('href', m === 'owner' ? '#main' : '#guestMain');
    try { sessionStorage.setItem('kamf.mode', m); } catch (e) {}
    try {
      const u = new URL(location.href);
      if (m === 'owner') u.searchParams.set('mode', 'owner'); else u.searchParams.delete('mode');
      const target = u.pathname + (u.search || '') + (u.hash || '');
      const cur = location.pathname + location.search + location.hash;
      /* 사용자가 직접 바꿀 때는 기록을 남겨 뒤로가기로 이전 모드(고객 화면 등)로 돌아가게 한다. */
      if (target !== cur) {
        if (opts.noHistory) history.replaceState(null, '', target);
        else dfHistPushOther({ kamf: 'mode', mode: m }, target);
      }
    } catch (e) {}
    window.scrollTo(0, 0);
    try { if (typeof fitAccountWidgetShadow === 'function') fitAccountWidgetShadow(); } catch (e) {}
  }

  function renderOwnerBanner() {
    if (window.KAMF_DW_OWNER && window.KAMF_DW_OWNER.isActive()) { window.KAMF_DW_OWNER.renderBanner(); return; }
    const p = document.querySelector('#owBannerText');
    if (!p) return;
    const verified = kamfIsVerified();
    const chip = document.getElementById('owChip');
    if (chip) chip.textContent = verified
      ? L5('인증 완료', 'Verified', 'Đã xác minh', '認証済み', '已驗證')
      : L5('테스트 체험 중', 'Test trial', 'Đang thử nghiệm', 'テスト体験中', '測試體驗中');
    p.innerHTML = verified
      ? '<b>' + L5('인증 완료', 'Verified', 'Đã xác minh', '認証済み', '已驗證') + '</b> · ' +
        L5('내 매장이 손님 화면에 공개되고 있어요.', 'Your store is shown on the guest screen.', 'Quán của bạn đang hiển thị cho khách.', 'お店はお客様画面に公開中です。', '您的店家正在顧客畫面公開中。')
      : '<b>' + L5('테스트 체험 중 · 공개 화면 미반영', 'Test trial · not shown to guests', 'Đang thử nghiệm · chưa đăng cho khách', 'テスト体験中 · 公開画面は未反映', '測試體驗中 · 公開畫面未反映') + '</b>' +
        '<span class="ow-banner-d">' + L5('여기서 바꾼 내용은 내 화면에만 보여요. 손님 화면·공개 DB는 바뀌지 않아요.', 'Changes here show only on your screen. The guest screen and public DB stay the same.', 'Thay đổi ở đây chỉ hiện trên màn hình của bạn. Trang khách và CSDL công khai không đổi.', 'ここでの変更は自分の画面にだけ表示されます。お客様画面・公開DBは変わりません。', '這裡的修改只會顯示在您的畫面。顧客畫面與公開資料庫不會改變。') + '</span>';
    /* 원점 복귀 — 사장님 모드 어디서든 손님 화면(매장 지도)으로 한 번에 */
    const acts = document.querySelector('.ow-banner-acts');
    if (acts) {
      let b = document.getElementById('owBannerBack');
      if (!b) {
        b = document.createElement('button');
        b.type = 'button';
        b.id = 'owBannerBack';
        b.className = 'ow-banner-back';
        b.setAttribute('data-oback', '');
        acts.insertBefore(b, acts.firstChild);
      }
      b.textContent = '← ' + L5('손님 화면', 'Guest screen', 'Màn hình khách', 'お客様画面', '顧客畫面');
    }
  }

  function owTag(text, kind) { return '<span class="ow-tag' + (kind ? ' ' + kind : '') + '">' + text + '</span>'; }

  function nf(n) { return String(n == null ? 0 : n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function owDongBars(ik) {
    const cats = Object.keys(ik.dongCats || {}).sort(function (a, b) { return ik.dongCats[b] - ik.dongCats[a]; }).slice(0, 5);
    const max = cats.length ? ik.dongCats[cats[0]] : 1;
    return cats.map(function (c) {
      return '<div class="ow-bar"><span>' + esc(c) + '</span><i style="width:' + Math.max(6, Math.round(ik.dongCats[c] / max * 100)) + '%"></i><em>' + nf(ik.dongCats[c]) + '</em></div>';
    }).join('');
  }

  /* ---------------- 옆집 실시간 평점·리뷰 (사장님 상권 카드) ----------------
     b2b-aidodo-api /v1/kamf/place-analyze · 손님 화면과 같은 6시간 캐시(KAMF_IKSAN)를 공유한다.
     원칙: 페이지 진입 시 10곳을 자동 호출하지 않는다 — 사장님이 행의 「실시간 조회」를 누른 한 곳만.
     캐시가 있으면 버튼 대신 값을 즉시 보여 주고, 확인된 값만 그린다(미확인·미등록은 숫자 없이). */
  const owRate = {};
  let owNeiList = [];

  function owRateOpt(n) {
    return { id: n.id, name: n.name, address: n.addr, dong: n.dong, lat: n.lat, lng: n.lng };
  }
  function owRateFb(n) {
    const q = String(n.name || '') + ' ' + String(n.addr || '');
    return {
      google: gpMapsHref({ name: n.name, address: n.addr, lat: n.lat, lng: n.lng, google_place_id: n.google_place_id || '' }),
      naver: 'https://map.naver.com/p/search/' + encodeURIComponent(q),
      kakao: 'https://map.kakao.com/?q=' + encodeURIComponent(q)
    };
  }
  function owStar(v) {
    const x = Number(v);
    if (!isFinite(x)) return String(v);
    return (Math.round(x * 10) / 10).toFixed(1);
  }
  function owRateChip(kind, p, url) {
    const mark = kind === 'g' ? 'G' : kind === 'n' ? 'N' : 'K';
    const full = kind === 'g' ? 'Google' : kind === 'n' ? 'NAVER' : 'Kakao';
    let txt, cls = '';
    if (!p) {
      txt = L5('미확인', 'unverified', 'chưa rõ', '未確認', '未確認'); cls = ' wait';
    } else if (p.status === 'ok') {
      if (p.rating != null) txt = '★' + owStar(p.rating) + (p.reviewCount != null ? '·' + nf(p.reviewCount) : '');
      else if (p.reviewCount != null) txt = L5('리뷰 ', 'rev. ', 'đg ', '口コミ ', '評論 ') + nf(p.reviewCount);
      else txt = L5('확인', 'found', 'thấy', '確認', '已確認');
    } else if (p.reason === 'no_rating_on_place') {
      txt = L5('평점 없음', 'no rating', 'chưa có điểm', '評価なし', '尚無評分'); cls = ' wait';
    } else if (p.status === 'link_only') {
      txt = L5('미확인', 'unverified', 'chưa rõ', '未確認', '未確認'); cls = ' wait';
    } else {
      txt = L5('미등록', 'unlisted', 'chưa có', '未登録', '未登錄'); cls = ' wait';
    }
    return '<a class="ow-lr ' + kind + cls + '" href="' + esc(url) + '" target="_blank" rel="noopener" title="' + full + '"><b>' + mark + '</b>' + esc(txt) + '</a>';
  }
  function owRateTime(ms) {
    try {
      const d = new Date(ms);
      return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    } catch (e) { return ''; }
  }
  function owRateCellHTML(n) {
    const s = owRate[n.id];
    if (!s) return '<button type="button" class="ow-live" data-owrate="' + esc(n.id) + '">' + L5('실시간 조회', 'Check live', 'Tra cứu ngay', '今すぐ取得', '即時查詢') + '</button>';
    if (s.state === 'load') return '<span class="ow-live is-wait" aria-busy="true">' + L5('조회 중…', 'Checking…', 'Đang tra cứu…', '取得中…', '查詢中…') + '</span>';
    if (s.state === 'err') return '<button type="button" class="ow-live is-err" data-owrate="' + esc(n.id) + '" title="' + esc(s.msg || '') + '">' + L5('다시 조회', 'Retry', 'Thử lại', '再取得', '重試') + '</button>';
    const p = (s.data && s.data.platforms) || {};
    const fb = owRateFb(n);
    const when = (s.live
      ? L5('실시간 ', 'live ', 'trực tiếp ', '取得 ', '即時 ')
      : L5('저장값 ', 'saved ', 'đã lưu ', '保存 ', '已存 ')) + owRateTime(s.at);
    return '<span class="ow-lrs">' +
        owRateChip('g', p.google, (p.google && p.google.url) || fb.google) +
        owRateChip('n', p.naver, (p.naver && p.naver.url) || fb.naver) +
        owRateChip('k', p.kakao, (p.kakao && p.kakao.url) || fb.kakao) +
      '</span>' +
      '<span class="ow-lr-foot"><small>' + esc(when) + '</small>' +
        '<button type="button" class="ow-lr-re" data-owrate="' + esc(n.id) + '" aria-label="' + L5('다시 조회', 'Refresh', 'Làm mới', '再取得', '重新查詢') + '">↻</button></span>';
  }
  function owRatePaint(n) {
    const cell = document.querySelector('[data-owcell="' + n.id + '"]');
    if (cell) cell.innerHTML = owRateCellHTML(n);
  }
  function owRateFetch(n, force) {
    const I = window.KAMF_IKSAN;
    if (!I || !I.rateGet) return Promise.resolve(null);
    if (owRate[n.id] && owRate[n.id].state === 'load') return Promise.resolve(null);
    owRate[n.id] = { state: 'load' };
    owRatePaint(n);
    return I.rateGet(owRateOpt(n), !!force).then(function (j) {
      owRate[n.id] = { state: 'done', data: j, at: Date.now(), live: true };
      owRatePaint(n);
      return j;
    }, function (err) {
      const st = err && err.status;
      const msg = st === 429
        ? L5('요청이 잠시 몰렸습니다. 1분 뒤 다시 시도해 주세요.', 'Too many requests. Try again in a minute.', 'Quá nhiều yêu cầu. Thử lại sau một phút.', 'リクエストが集中しています。1分後に再度お試しください。', '請求過多，請於一分鐘後再試。')
        : L5('값을 읽지 못했습니다. 원문 링크에서 확인하실 수 있습니다.', 'Could not read the values. You can check the source pages.', 'Không đọc được giá trị. Xem trên trang nguồn.', '値を読み取れませんでした。原本ページでご確認ください。', '未能讀取值，可透過來源頁面確認。');
      owRate[n.id] = { state: 'err', msg: msg };
      if (st === 429) toast(msg);
      owRatePaint(n);
      return null;
    });
  }
  function owRatePrime() {
    const I = window.KAMF_IKSAN;
    if (!I || !I.rateCache) return;
    owNeiList.forEach(function (n) {
      if (owRate[n.id]) return;
      const e = I.rateCache(owRateOpt(n));
      if (e) owRate[n.id] = { state: 'done', data: e.data, at: e.at, live: false };
    });
  }
  /* 위 N곳만 순서대로 조회 — 10곳 동시 호출 금지, 첫 실패에서 멈춘다 */
  function owRateTop(limit) {
    const list = owNeiList.slice(0, limit).filter(function (n) {
      return !owRate[n.id] || owRate[n.id].state === 'err';
    });
    if (!list.length) {
      toast(L5('이미 조회한 값이 있습니다.', 'These are already checked.', 'Đã tra cứu rồi.', 'すでに取得済みです。', '已查詢過。'));
      return;
    }
    let i = 0;
    function next() {
      if (i >= list.length) return;
      const n = list[i++];
      owRateFetch(n, false).then(function () {
        if (owRate[n.id] && owRate[n.id].state === 'err') return;
        setTimeout(next, 400);
      });
    }
    next();
  }

  /* ================= 시장분석 카드 (사장님 홈 · 2026-12-15) =================
     · 있는 숫자만 쓴다 — 공개 상가(상권)정보 원본을 지금 다시 센 실측값(시·군·구·반경 500m·1km)과
       단골 관리 장부에서 실제로 읽은 값뿐이다. 없는 값은 숫자로 만들지 않는다.
     · CRM: 로그인한 매장 소유자에게만 부르고, 기록이 0건이면 안내 문장만 둔다(401 요청을 매번 보내지 않는다). */
  const MA_SRC = {
    google_map: ['구글 지도', 'Google Maps', 'Google Maps', 'Googleマップ', 'Google 地圖'],
    naver_map: ['네이버·카카오', 'Naver·Kakao', 'Naver·Kakao', 'Naver・カカオ', 'Naver、Kakao'],
    sns: ['SNS', 'Social', 'Mạng xã hội', 'SNS', '社群'],
    friend: ['지인 소개', 'A friend', 'Bạn giới thiệu', '知人紹介', '朋友介紹'],
    ai_search: ['AI 검색', 'AI search', 'Tìm kiếm AI', 'AI検索', 'AI 搜尋'],
    walkin: ['지나가다', 'Walk-in', 'Đi ngang', '通りがかり', '路過'],
    other: ['기타', 'Other', 'Khác', 'その他', '其他']
  };
  let maCrm = { state: 'idle', data: null };

  function maPct(a, b) {
    return b ? (Math.round((Number(a || 0) / Number(b)) * 1000) / 10).toFixed(1) : '0.0';
  }

  function maCrmPaint() {
    const host = document.getElementById('owMaCrm');
    if (host) host.innerHTML = maCrmHTML();
  }

  function maCrmGo() {
    if (maCrm.state === 'loading') return;
    let sess = null;
    try { sess = aidodoSessionNow(); } catch (e) { sess = null; }
    /* 로그인 전에는 부르지 않는다 — 매장 장부는 소유자 세션에만 열린다. */
    if (!sess) { maCrm = { state: 'signedout', data: null }; maCrmPaint(); return; }
    maCrm = { state: 'loading', data: null };
    maCrmPaint();
    const base = String(window.AIDODO_API_BASE || 'https://api.aidodo.kr').replace(/\/+$/, '');
    fetch(base + '/v1/kamf/crm/console?store=' + encodeURIComponent(plKey()), { credentials: 'include', cache: 'no-store' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, d: d }; }); })
      .then(function (x) {
        const st = (x.d && x.d.stats) || {};
        if (x.status === 401) maCrm = { state: 'signedout', data: null };
        else if (x.status === 403) maCrm = { state: 'other', data: null };
        else if (x.d && x.d.error === 'store_not_configured') maCrm = { state: 'noconfig', data: null };
        else if (x.status === 200 && x.d && x.d.ok) {
          const has = (st.visits_30d || 0) > 0 || (st.customers_total || 0) > 0 || (st.feedback_total || 0) > 0;
          maCrm = { state: has ? 'ok' : 'empty', data: has ? x.d : null };
        } else maCrm = { state: 'error', data: null };
        maCrmPaint();
      })
      .catch(function () { maCrm = { state: 'error', data: null }; maCrmPaint(); });
  }

  function maCrmHTML() {
    const openBtn = '<button type="button" class="pl-btn p" data-ow="crm">' + L5('단골 관리 열기', 'Open the CRM', 'Mở CRM', '常連管理を開く', '開啟常客管理') + '</button>';
    const againBtn = '<button type="button" class="pl-btn" data-owma-crm>' + L5('다시 확인', 'Check again', 'Kiểm tra lại', '再確認', '再確認') + '</button>';
    if (maCrm.state === 'loading') {
      return '<p class="ow-ma-note">' + L5('장부를 확인하는 중…', 'Checking the ledger…', 'Đang kiểm tra sổ…', '台帳を確認中…', '正在確認帳本…') + '</p>';
    }
    if (maCrm.state === 'ok') {
      const st = (maCrm.data && maCrm.data.stats) || {};
      const src = ((maCrm.data && maCrm.data.sources) || [])[0];
      const kpi = function (k, v, s) {
        return '<div class="ow-ma-kpi"><p class="ow-ma-kpi-k">' + esc(k) + '</p>' +
          '<p class="ow-ma-kpi-v">' + v + '</p>' +
          (s ? '<p class="ow-ma-kpi-s">' + esc(s) + '</p>' : '') + '</div>';
      };
      const cells = [
        kpi(L5('최근 30일 방문', 'Last 30 days', '30 ngày qua', '直近30日', '近 30 天'),
          nf(st.visits_30d || 0), L5('건', 'visits', 'lượt', '件', '筆')),
        kpi(L5('단골 비율', 'Regulars', 'Tỷ lệ khách quen', '常連比率', '常客比例'),
          maPct(st.repeat_customers, st.customers_total) + '%',
          nf(st.repeat_customers || 0) + ' / ' + nf(st.customers_total || 0) + L5('명', '', ' khách', '人', ' 位')),
        kpi(L5('만족도 4~5점', 'Happy 4–5', 'Hài lòng 4–5', '満足4〜5', '滿意 4～5'),
          (st.happy_rate == null ? '—' : st.happy_rate + '%'),
          st.feedback_total ? nf(st.feedback_happy || 0) + ' / ' + nf(st.feedback_total) + L5('건', '', ' lượt', '件', ' 筆')
            : L5('아직 평가 없음', 'no ratings yet', 'chưa có đánh giá', 'まだ評価なし', '尚無評價')),
        kpi(L5('유입 경로 1위', 'Top source', 'Nguồn số 1', '流入1位', '來源第 1'),
          src ? esc(T(MA_SRC[src.source] || MA_SRC.other)) : '—',
          src ? nf(src.visits) + L5('건 · ', ' visits · ', ' lượt · ', '件・', ' 筆 · ') + src.share + '%' : '')
      ];
      return '<div class="ow-ma-kpis">' + cells.join('') + '</div><div class="pl-actions">' + openBtn + '</div>';
    }
    const msg = maCrm.state === 'empty'
      ? L5('장부는 연결됐고 아직 손님 기록이 0건입니다. 손님 문진 1건이 쌓이면 유입 경로·재방문율이 자동 집계됩니다.', 'The ledger is linked but has no guest record yet. One intake is enough for the system to count source and return rate.', 'Sổ đã liên kết nhưng chưa có khách. Chỉ cần 1 phiếu là hệ thống tự đếm nguồn khách và tỷ lệ quay lại.', '台帳は連携済みで、まだお客様記録が0件です。問診1件が貯まれば流入経路・再訪率が自動集計されます。', '帳本已連結，尚無客人紀錄。累積 1 筆問診後，來源與回訪率會自動統計。')
      : maCrm.state === 'noconfig'
        ? L5('이 매장은 아직 단골 관리 장부가 연결되지 않았습니다. 손님 문진 1건이 쌓이면 유입 경로·재방문율이 자동 집계됩니다.', 'This store has no CRM ledger yet. One guest intake is enough for source and return rate to count automatically.', 'Quán này chưa liên kết sổ CRM. Chỉ cần 1 phiếu là tự đếm nguồn khách và tỷ lệ quay lại.', 'この店舗はまだ常連管理台帳が未接続です。問診1件が貯まれば流入経路・再訪率が自動集計されます。', '此店尚未連結常客管理 帳本。累積 1 筆問診後，來源與回訪率會自動統計。')
        : maCrm.state === 'other'
          ? L5('이 매장 장부는 매장 소유자 계정으로 열립니다. 손님 문진 1건이 쌓이면 유입 경로·재방문율이 자동 집계됩니다.', 'This ledger opens for the store owner account. One guest intake is enough for source and return rate to count.', 'Sổ này mở cho tài khoản chủ quán. Chỉ cần 1 phiếu là tự đếm nguồn khách và tỷ lệ quay lại.', 'この台帳は店舗オーナーアカウントで開きます。問診1件が貯まれば流入経路・再訪率が自動集計されます。', '此帳本以店鋪擁有者帳號開啟。累積 1 筆問診後，來源與回訪率會自動統計。')
          : maCrm.state === 'error'
            ? L5('장부를 불러오지 못했습니다. 잠시 뒤 다시 확인해 주세요.', 'Could not load the ledger. Please check again shortly.', 'Không tải được sổ. Vui lòng kiểm tra lại sau.', '台帳を読み込めませんでした。しばらくして再度ご確認ください。', '無法載入帳本，請稍後再確認。')
            : L5('손님 문진 1건이 쌓이면 유입 경로·재방문율이 자동 집계됩니다. 매장 소유자로 로그인하면 이 자리에 실측값이 나옵니다.', 'Once one guest intake is recorded, source and return rate count automatically. Sign in as the store owner and the measured values appear here.', 'Khi có 1 phiếu, nguồn khách và tỷ lệ quay lại sẽ tự đếm. Đăng nhập chủ quán để thấy số thực đo tại đây.', '問診1件が貯まると流入経路・再訪率が自動集計されます。店舗オーナーでログインすると実測値がここに出ます。', '累積 1 筆問診後，來源與回訪率會自動統計。以店鋪擁有者登入，這裡會顯示實測值。');
    return '<p class="ow-ma-note">' + msg + '</p><div class="pl-actions">' + openBtn +
      (maCrm.state === 'error' ? againBtn : '') + '</div>';
  }

  /* 매장이 아직 연결되지 않아도 바로 눌러 들어갈 수 있는 사장님 메뉴 — 내 매장 정보·예약/문의·손님 질문지·단골 관리 */
  function owNoStoreTiles(activeKind) {
    const tiles = [
      ['edit', '🏪', L5('내 매장 정보', 'My store info', 'Thông tin quán', '店舗情報', '我的店家資訊'), L5('상호·주소·메뉴·영업시간', 'Name, address, menu, hours', 'Tên, địa chỉ, thực đơn, giờ', '店名・住所・メニュー・営業時間', '店名、地址、菜單、營業時間')],
      ['reserve', '📅', L5('예약·문의', 'Bookings & enquiries', 'Đặt chỗ · hỏi đáp', '予約・問い合わせ', '訂位 · 詢問'), L5('손님 예약·문의 확인', 'Guest bookings and questions', 'Đặt chỗ và câu hỏi của khách', 'お客様の予約・問い合わせ', '客人訂位與詢問')],
      ['intake', '🧾', L5('손님 질문지', 'Guest questions', 'Câu hỏi cho khách', 'お客様への質問', '客人問題'), L5('손님이 쓰는 1분 질문', 'The 1-minute guest questions', 'Câu hỏi 1 phút cho khách', 'お客様が書く1分の質問', '客人填寫的 1 分鐘問題')],
      ['crm', '🗂️', L5('단골 관리', 'Regulars', 'Khách quen', '常連管理', '常客管理'), L5('단골 메모·재검진 쿠폰', 'Guest notes, check-up coupons', 'Ghi chú khách quen, mã tái khám', '常連メモ・再診クーポン', '常客備註、回診優惠券')]
    ];
    return '<div class="ow-qtiles">' + tiles.map(function (x) {
      return '<button type="button" class="ow-qtile' + (x[0] === activeKind ? ' is-on' : '') + '" data-ow="' + x[0] + '"' + (x[0] === activeKind ? ' aria-current="page"' : '') + '>' +
        '<span class="ow-qi" aria-hidden="true">' + x[1] + '</span>' +
        '<span class="ow-qt"><b>' + x[2] + '</b><em>' + x[3] + '</em></span></button>';
    }).join('') + '</div>';
  }
  /* 매장 연동 전 사장님 화면 — 지금은 체험 중 · 공개하기 버튼으로 연결 */
  function owNoStorePanel(kind) {
    const K = kind || 'owner';
    const title = K === 'edit' ? L5('내 매장 정보', 'My store info', 'Thông tin quán', '店舗情報', '我的店家資訊')
      : K === 'reserve' ? L5('예약·문의', 'Bookings & enquiries', 'Đặt chỗ · hỏi đáp', '予約・問い合わせ', '訂位 · 詢問')
      : K === 'intake' ? L5('손님 질문지', 'Guest questions', 'Câu hỏi cho khách', 'お客様への質問', '客人問題')
      : K === 'reviews' ? L5('평점·리뷰 분석', 'Ratings & reviews', 'Điểm · đánh giá', '評価・口コミ分析', '評分 · 評論分析')
      : K === 'area' ? L5('주변 상권 비교', 'Compare nearby markets', 'So sánh khu vực', '周辺商圏の比較', '周邊商圈比較')
      : L5('사장님 워크스페이스', 'Owner workspace', 'Không gian chủ quán', 'オーナーワークスペース', '老闆工作區');
    const lead = K === 'reserve'
      ? L5('지금은 체험 중이에요. 손님 화면에 공개하면 손님 예약·문의가 이 화면에 모입니다. 아래 [손님 화면에 공개하기] 버튼으로 공개를 시작해 주세요.', 'You are in trial mode. Once your store is shown on the guest screen, guest bookings and questions collect on this screen. Press [Show on the guest screen] below to start.', 'Bạn đang ở chế độ thử. Khi quán hiện trên trang khách, đặt chỗ và câu hỏi của khách sẽ về đây. Nhấn [Đăng lên trang khách] bên dưới để bắt đầu.', '今は体験中です。お客様画面に公開すると、お客様の予約・問い合わせがこの画面に集まります。下の［お客様画面に公開する］ボタンから始めてください。', '現在是體驗中。公開到顧客畫面後，客人的訂位與詢問會累積在這個畫面。請按下方「公開到顧客畫面」按鈕開始。')
      : K === 'intake'
        ? L5('지금은 체험 중이에요. 손님이 매장의 QR로 1분 질문지를 쓰면 단골 관리 장부에 쌓입니다. 손님 화면에 공개하면 질문지 QR·링크가 만들어집니다.', 'You are in trial mode. When a guest fills the 1-minute questions by QR, it lands in the regular guest notes. Once shown on the guest screen, the question QR and link are created.', 'Bạn đang ở chế độ thử. Khi khách điền câu hỏi 1 phút bằng QR, dữ liệu vào sổ khách quen. Khi hiện trên trang khách, QR và liên kết câu hỏi sẽ được tạo.', '今は体験中です。お客様が店舗のQRで1分の質問票を書くと常連管理の台帳に貯まります。お客様画面に公開すると、質問QR・リンクが作られます。', '現在是體驗中。客人用店家 QR 填寫 1 分鐘問題單後，會累積到常客管理帳本。公開到顧客畫面後會產生問題 QR 與連結。')
        : K === 'edit'
          ? L5('지금은 체험 중이에요. 매장을 등록하거나 찾아서 연결하면 상호·주소·메뉴·영업시간을 여기서 관리합니다.', 'You are in trial mode. Register or find and link your store, then manage its name, address, menu and hours here.', 'Bạn đang ở chế độ thử. Đăng ký hoặc tìm và liên kết quán để quản lý tên, địa chỉ, thực đơn, giờ mở tại đây.', '今は体験中です。店舗を登録または探して連携すると、店名・住所・メニュー・営業時間をここで管理します。', '現在是體驗中。註冊或尋找並連動店家後，就能在這裡管理店名、地址、菜單與營業時間。')
          : K === 'reviews'
            ? L5('지금은 체험 중이에요. 손님 화면에 공개하면 구글·네이버·카카오 평점과 리뷰를 여기서 봅니다.', 'You are in trial mode. Once shown on the guest screen, see Google, Naver and Kakao ratings and reviews here.', 'Bạn đang ở chế độ thử. Khi hiện trên trang khách, xem điểm và đánh giá Google · Naver · Kakao tại đây.', '今は体験中です。お客様画面に公開すると、Google・Naver・Kakaoの評価と口コミをここで見られます。', '現在是體驗中。公開到顧客畫面後，就能在這裡查看 Google、Naver、Kakao 的評分與評論。')
            : K === 'area'
              ? L5('지금은 체험 중이에요. 손님 화면에 공개하면 내 동네 기준으로 주변 상권을 비교합니다.', 'You are in trial mode. Once shown on the guest screen, compare nearby markets from your area.', 'Bạn đang ở chế độ thử. Khi hiện trên trang khách, so sánh khu vực quanh quán.', '今は体験中です。お客様画面に公開すると、自店の地域を基準に周辺商圏を比較します。', '現在是體驗中。公開到顧客畫面後，會以您的區域為基準比較周邊商圈。')
              : L5('지금은 체험 중이에요. 내 매장 정보·예약/문의·손님 질문지·단골 관리는 손님 화면에 공개한 뒤 이 화면에 채워집니다.', 'You are in trial mode. My store info, bookings/enquiries, guest questions and regulars fill this screen once your store is shown on the guest screen.', 'Bạn đang ở chế độ thử. Thông tin quán · đặt chỗ/hỏi đáp · câu hỏi cho khách · quản lý khách quen sẽ hiện ở đây sau khi quán hiện trên trang khách.', '今は体験中です。店舗情報・予約/問い合わせ・お客様への質問・常連管理は、お客様画面に公開されたあとこの画面に表示されます。', '現在是體驗中。我的店家資訊、預約／詢問、客人問題與常客管理會在公開到顧客畫面後顯示在這裡。');
    return '<div class="ow-nostore">' +
      '<p class="eyebrow">' + title + '</p>' +
      '<h2 class="ow-why-h">' + (K === 'owner' ? L5('내 매장을 연동하면 여기서 관리합니다', 'Link my store and manage it here', 'Liên kết quán của tôi để quản lý tại đây', '自店を連携するとここで管理します', '連動我的店家後就能在這裡管理') : title) + '</h2>' +
      '<p class="ow-why-d">' + lead + '</p>' +
      owNoStoreTiles(K) +
      '<div class="ow-steps3">' +
        '<p class="ow-steps3-h">' + L5('지금은 체험 중이에요 · 손님 화면에 올리려면 [공개하기] 버튼을 눌러 주세요', 'You are in trial mode · press [Show on the guest screen] to publish', 'Bạn đang ở chế độ thử · nhấn [Đăng lên trang khách] để công khai', '今は体験中です · お客様画面に公開するには［公開する］ボタンを押してください', '現在是體驗中 · 公開到顧客畫面請按「公開」按鈕') + '</p>' +
        '<div class="pl-actions"><button type="button" class="pl-btn p" data-owverify>' + L5('손님 화면에 공개하기 →', 'Show on the guest screen →', 'Đăng lên trang khách →', 'お客様画面に公開する →', '公開到顧客畫面 →') + '</button>' +
        '<button type="button" class="pl-btn" data-qrreg>' + L5('매장 정보 입력 · 등록', 'Enter store details · register', 'Nhập thông tin quán · đăng ký', '店舗情報の入力・登録', '輸入店家資訊 · 登錄') + '</button>' +
        '<button type="button" class="pl-btn" data-help="use">' + L5('도입 문의', 'Ask about joining', 'Hỏi về việc tham gia', '導入の相談', '詢問導入') + '</button></div>' +
      '</div>' +
      '</div>';
  }
  /* 연동된 매장이 없을 때 사장님 화면에 보여 주는 안내 — 테스트 매장 시드는 두지 않는다. */
  function ownerNoStoreHTML() { return owNoStorePanel('owner'); }

  /* 사장님 — 예약·문의 화면 */
  /* ── 사장님 콘솔 — 견적·문의 접수 목록 + AI 가견적 초안 + 회신 (2026-12-25) ──
     GET  /v1/kamf/owner/quote-requests?store_key=…   (사장님 로그인 회원 또는 관리자)
     POST /v1/kamf/owner/quote-requests/:code/reply   초안 승인(1클릭) · 직접 수정 회신
     회신 라벨은 「견적 회신」 — 「예약 확정」이 아니다. */
  let owQuote = { key: '', loading: false, error: '', rows: [], counts: null, edit: '', busy: '' };
  function owQuoteStoreKey() {
    try { const p = new URLSearchParams(location.search).get('store_key'); if (p) return p; } catch (e) {}
    const b = PLACE_DATA[plStore];
    return (b && b.storeKey) || plKey();
  }
  function owQuoteDraftReply(r) {
    const d = r && r.draft_estimate;
    const lines = [
      '안녕하세요, ' + (r.store_name || '매장') + '입니다.',
      (r.customer_name || '고객') + '님 ' + (r.request_type_label_ko || '요청') + ' 접수 확인했습니다.'
    ];
    if (r.request_type === 'quote' && d && d.available && d.range_text_ko) {
      const basisWord = d.per_pyeong_krw ? '공개 평당 범위 기준' : '공개 단가·공고 기준';
      lines.push(basisWord + ' 참고 금액은 ' + d.range_text_ko + '입니다 — 확정 견적이 아니며, 현장 확인 후 정확한 견적을 안내드리겠습니다.');
    } else lines.push('요청 내용 확인 후 정확한 견적·일정을 안내드리겠습니다.');
    if (d && Array.isArray(d.reply_lines_ko) && d.reply_lines_ko.length) lines.push('[포함 항목 확인] ' + d.reply_lines_ko.join(' / '));
    return lines.join(' ');
  }
  function owQuoteCardHtml(r) {
    const wait = r.status !== 'replied' && r.status !== 'declined';
    const isEdit = owQuote.edit === r.receipt_no;
    const dr = r.draft_estimate || null;
    const kv = [];
    const add = function (k, v) { if (v !== undefined && v !== null && v !== '') kv.push('<div><dt>' + esc(k) + '</dt><dd>' + esc(String(v)) + '</dd></div>'); };
    add(L5('연락처', 'Contact', 'Liên hệ', '連絡先', '聯絡方式'), r.contact_masked || '');
    add(L5('주소', 'Address', 'Địa chỉ', '住所', '地址'), r.address || '');
    add(L5('평형', 'Size', 'Diện tích', '坪数', '坪數'), r.area_pyeong != null ? (typeof r.area_pyeong === 'number' ? r.area_pyeong + '평' : String(r.area_pyeong)) : '');
    add(L5('희망 일정', 'Preferred date', 'Lịch', '希望日程', '希望日程'), r.preferred_date || '');
    add(L5('예산 범위', 'Budget', 'Ngân sách', '予算', '預算'), r.budget_range || '');
    add(L5('공정·항목', 'Work items', 'Hạng mục', '工事項目', '工程項目'), (r.process_tags || []).join(', '));
    let html = '<article class="owq-card" data-qcode="' + esc(r.receipt_no) + '">' +
      '<div class="owq-top"><span class="owq-code">' + esc(r.receipt_no) + '</span>' +
      '<span class="owq-type">' + esc(r.request_type_label_ko || '') + '</span>' +
      '<span class="owq-badge' + (r.status === 'replied' ? ' is-ok' : r.status === 'declined' ? ' is-off' : ' is-wait') + '">' + esc(r.status_label_ko || '') + '</span>' +
      (r.created_at ? '<span class="owq-when">' + esc(new Date(r.created_at).toLocaleString()) + '</span>' : '') + '</div>' +
      '<p class="owq-who">' + esc(r.customer_name || '-') + (r.contact_masked ? ' · ' + esc(r.contact_masked) : '') + '</p>' +
      (kv.length ? '<dl class="owq-kv">' + kv.join('') + '</dl>' : '') +
      (r.message ? '<p class="owq-msg">' + esc(r.message) + '</p>' : '');
    if (dr) html += '<div class="owq-draft"><p class="owq-draft-k">🤖 ' + L5('AI 가견적 초안', 'AI draft estimate', 'Bản nháp báo giá AI', 'AI仮見積ドラフト', 'AI 暫定報價草稿') + (dr.available ? '' : ' · ' + L5('참고 범위 없음', 'no range', 'không có khoảng', '参考範囲なし', '無參考範圍')) + '</p>' +
      '<p class="owq-draft-t">' + esc(dr.text_ko || '') + '</p>' +
      (dr.checklist_ko && dr.checklist_ko.length ? '<p class="owq-draft-c">' + L5('확인 항목: ', 'To confirm: ', 'Cần xác nhận: ', '確認項目：', '待確認項目：') + esc(dr.checklist_ko.join(' · ')) + '</p>' : '') +
      (dr.reply_lines_ko && dr.reply_lines_ko.length ? '<p class="owq-reqlines">' + L5('회신에 꼭 넣을 항목: ', 'Must include in the reply: ', 'Mục bắt buộc trong phản hồi: ', '回答に必ず入れる項目：', '回覆必含項目：') + esc(dr.reply_lines_ko.join(' / ')) + '</p>' : '') +
      '<p class="owq-draft-d">' + esc(dr.disclaimer_ko || '') + '</p></div>';
    if (r.owner_reply) html += '<div class="owq-reply"><b>📨 ' + L5('보낸 견적 회신', 'Sent reply', 'Phản hồi đã gửi', '送信した見積回答', '已送出報價回覆') + (r.owner_reply_at ? ' · ' + esc(new Date(r.owner_reply_at).toLocaleString()) : '') + '</b>' + esc(r.owner_reply) + '</div>';
    if (wait) {
      html += '<div class="owq-acts">' +
        '<button type="button" class="btn btn-primary btn-sm" data-owqapprove="' + esc(r.receipt_no) + '"' + (owQuote.busy ? ' disabled' : '') + '>' + L5('초안 승인·회신', 'Approve draft · reply', 'Duyệt nháp · phản hồi', '下書き承認・返信', '核准草稿 · 回覆') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-owqedit="' + esc(r.receipt_no) + '">' + L5('직접 수정 회신', 'Edit & reply', 'Sửa & phản hồi', '直接修正して返信', '直接修改回覆') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-owqdecline="' + esc(r.receipt_no) + '"' + (owQuote.busy ? ' disabled' : '') + '>' + L5('보류', 'Decline', 'Tạm giữ', '保留', '暫緩') + '</button>' +
        '</div>';
      if (isEdit) html += '<div class="owq-edit"><textarea id="owQuoteReply" maxlength="2000">' + esc(owQuoteDraftReply(r)) + '</textarea>' +
        '<div class="owq-acts"><button type="button" class="btn btn-primary btn-sm" data-owqsend="' + esc(r.receipt_no) + '"' + (owQuote.busy ? ' disabled' : '') + '>' + L5('이 내용으로 견적 회신 보내기', 'Send this reply', 'Gửi phản hồi này', 'この内容で見積回答を送る', '以此內容送出報價回覆') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-owqedit="">' + L5('취소', 'Cancel', 'Huỷ', 'キャンセル', '取消') + '</button></div></div>';
    }
    html += '</article>';
    return html;
  }
  function owQuoteRedraw() {
    const host = document.getElementById('owQuoteBody');
    if (!host) return;
    if (owQuote.loading && !(owQuote.rows && owQuote.rows.length)) { host.innerHTML = '<p class="ow-note">' + L5('접수 목록을 불러오는 중입니다…', 'Loading requests…', 'Đang tải danh sách…', '受付一覧を読み込み中…', '正在載入受理清單…') + '</p>'; return; }
    if (owQuote.error) { host.innerHTML = '<p class="ow-note">' + esc(owQuote.error) + '</p>'; return; }
    if (!owQuote.rows || !owQuote.rows.length) { host.innerHTML = '<div class="owq-empty">' + L5('아직 접수된 견적·문의 요청이 없습니다. 손님이 매장 상세의 「견적·문의 요청」으로 남긴 요청이 여기에 모입니다.', 'No quote or enquiry requests yet. Requests left from the store detail screen collect here.', 'Chưa có yêu cầu báo giá nào. Yêu cầu từ màn hình chi tiết quán sẽ về đây.', 'まだ見積・問い合わせの受付はありません。店舗詳細の「見積・問い合わせ依頼」で届いた依頼がここに集まります。', '尚無報價或詢問請求。顧客從店家詳細頁「報價 · 詢問請求」送出的需求會集中在此。') + '</div>'; return; }
    const c = owQuote.counts || null;
    host.innerHTML = (c ? '<p class="ow-note">' + L5('총 ' + c.total + '건 · 회신 대기 ' + c.awaiting_reply + ' · 회신 완료 ' + c.replied, 'Total ' + c.total + ' · awaiting ' + c.awaiting_reply + ' · replied ' + c.replied, 'Tổng ' + c.total + ' · chờ ' + c.awaiting_reply + ' · đã trả lời ' + c.replied, '合計' + c.total + '件 · 回答待ち' + c.awaiting_reply + ' · 回答済み' + c.replied, '共 ' + c.total + ' 件 · 待回覆 ' + c.awaiting_reply + ' · 已回覆 ' + c.replied) + '</p>' : '') +
      '<div class="owq-list">' + owQuote.rows.map(owQuoteCardHtml).join('') + '</div>';
  }
  function owQuoteLoad(key) {
    const k = key || owQuoteStoreKey();
    owQuote = { key: k, loading: true, error: '', rows: (owQuote.key === k ? owQuote.rows : []), counts: null, edit: (owQuote.key === k ? owQuote.edit : ''), busy: '' };
    owQuoteRedraw();
    return fetch(API_BASE + '/v1/kamf/owner/quote-requests?store_key=' + encodeURIComponent(k) + '&limit=30', { credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' } })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, body: j || {} }; }); })
      .then(function (res) {
        owQuote.loading = false;
        if (res.status === 401) {
          owQuote.rows = []; owQuote.counts = null; owQuote.error = '';
          const host = document.getElementById('owQuoteBody');
          if (host) host.innerHTML = '<div class="owq-auth"><p class="ow-note">' + L5('사장님 로그인 후 접수 목록을 볼 수 있습니다. 회신은 사장님(사람)만 보낼 수 있습니다.', 'Sign in as the owner to see the requests. Only the store owner (a person) can reply.', 'Đăng nhập chủ quán để xem yêu cầu. Chỉ chủ quán (người) mới phản hồi được.', 'オーナーでログインすると受付一覧が見られます。回答はオーナー（人）だけが送れます。', '請以老闆身分登入後查看受理清單。只有老闆（人工）可以回覆。') + '</p>' +
            '<a class="pl-btn p" href="' + esc(kamfAccountUrl(location.href)) + '">' + L5('사장님 로그인', 'Owner sign-in', 'Đăng nhập chủ quán', 'オーナーログイン', '老闆登入') + ' ↗</a></div>';
          return;
        }
        if (!res.ok || !res.body.ok) {
          owQuote.error = (res.body && res.body.message_ko) || L5('접수 목록을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.', 'Could not load the requests. Please refresh shortly.', 'Không tải được danh sách. Vui lòng làm mới.', '受付一覧を読み込めませんでした。更新してください。', '無法載入受理清單，請稍後重新整理。');
          owQuoteRedraw(); return;
        }
        owQuote.rows = Array.isArray(res.body.requests) ? res.body.requests : [];
        owQuote.counts = res.body.counts || null;
        owQuoteRedraw();
      })
      .catch(function () { owQuote.loading = false; owQuote.error = L5('접수 목록을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.', 'Could not load the requests. Please refresh shortly.', 'Không tải được danh sách. Vui lòng làm mới.', '受付一覧を読み込めませんでした。更新してください。', '無法載入受理清單，請稍後重新整理。'); owQuoteRedraw(); });
  }
  function owQuoteReply(code, payload) {
    if (!code || owQuote.busy) return;
    owQuote.busy = code;
    owQuoteRedraw();
    fetch(API_BASE + '/v1/kamf/owner/quote-requests/' + encodeURIComponent(code) + '/reply', {
      method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload || {})
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, body: j || {} }; }); })
      .then(function (res) {
        owQuote.busy = '';
        if (!res.ok || !res.body.ok) {
          toast((res.body && res.body.message_ko) || L5('견적 회신을 저장하지 못했습니다.', 'Could not save the reply.', 'Không lưu được phản hồi.', '見積回答を保存できませんでした。', '無法儲存報價回覆。'));
          if (res.status === 401 || res.status === 403) owQuoteLoad(owQuote.key); else owQuoteRedraw();
          return;
        }
        owQuote.edit = '';
        toast(payload && payload.decision === 'decline'
          ? L5('견적 회신을 보류 처리했습니다.', 'Reply declined.', 'Đã tạm giữ phản hồi.', '見積回答を保留にしました。', '已暫緩報價回覆。')
          : L5('견적 회신을 보냈습니다. 손님의 접수번호 상태 화면에 바로 표시됩니다.', 'Reply sent. It shows right away on the guest receipt status screen.', 'Đã gửi phản hồi. Hiện ngay trên màn hình trạng thái mã tiếp nhận của khách.', '見積回答を送りました。お客様の受付番号ステータス画面にすぐ表示されます。', '已送出報價回覆，並立即顯示在顧客的受理編號狀態畫面。'));
        owQuoteLoad(owQuote.key);
      })
      .catch(function () { owQuote.busy = ''; owQuoteRedraw(); toast(L5('견적 회신을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'Could not save the reply. Please try again.', 'Không lưu được phản hồi. Vui lòng thử lại.', '見積回答を保存できませんでした。もう一度お試しください。', '無法儲存報價回覆，請稍後再試。')); });
  }

  function renderOwnerReserve() {
    const host = document.querySelector('#owReserveBody');
    if (!host) return;
    if (owDemoIsOn()) { renderOwnerReserveDemo(host); return; }
    const d = plData();
    if (!d) { host.innerHTML = owNoStorePanel('reserve'); return; }
    const key = owQuoteStoreKey();
    host.innerHTML = '<div class="ow-head">' +
      '<p class="eyebrow">' + L5('견적·문의', 'Quote requests', 'Báo giá · hỏi đáp', '見積・問い合わせ', '報價 · 詢問') + '</p>' +
      '<h2 class="ow-why-h">' + L5('손님 견적·문의 요청을 한 화면에서 확인하고 회신합니다', 'See guest quote and enquiry requests and reply in one screen', 'Xem và phản hồi yêu cầu báo giá của khách trên một màn hình', 'お客様の見積・問い合わせ依頼を1画面で確認し回答します', '在一個畫面確認客人報價與詢問並回覆') + '</h2>' +
      '<p class="ow-lead">' + L5('손님이 매장 상세의 「견적·문의 요청」으로 남긴 요청이 여기에 모입니다. AI 가견적 초안을 그대로 승인하거나 직접 수정해 회신하면 손님의 접수번호 상태 화면에 바로 표시됩니다. 회신은 「견적 회신」이며 예약 확정이 아닙니다.', 'Requests left from the store detail screen (Quote · enquiry request) collect here. Approve the AI draft or edit it and reply — it shows right away on the guest’s receipt status screen. The reply is a quote reply, not a booking confirmation.', 'Yêu cầu từ màn hình chi tiết quán sẽ về đây. Duyệt bản nháp AI hoặc sửa rồi phản hồi — hiện ngay trên màn trạng thái mã tiếp nhận của khách. Đây là phản hồi báo giá, không phải xác nhận đặt chỗ.', '店舗詳細の「見積・問い合わせ依頼」で届いた依頼がここに集まります。AI仮見積ドラフトをそのまま承認するか修正して返信すると、お客様の受付番号ステータス画面にすぐ表示されます。回答は「見積回答」で、予約確定ではありません。', '客人從店家詳細頁「報價 · 詢問請求」送出的需求會集中在此。核准 AI 草稿或修改後回覆，會立即顯示在顧客的受理編號狀態畫面。回覆是「報價回覆」，不是預約確認。') + '</p>' +
      '<div class="ow-acts">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-owqrefresh>' + L5('새로고침', 'Refresh', 'Làm mới', '更新', '重新整理') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="owner">← ' + L5('사장님 홈', 'Owner home', 'Trang chủ', 'オーナーホーム', '老闆首頁') + '</button>' +
      '</div>' +
      '<p class="ow-note">' + L5('연결된 매장: ', 'Linked store: ', 'Quán đã liên kết: ', '連携店舗：', '已連動店家：') + esc((window.KAMF_DW_OWNER && window.KAMF_DW_OWNER.isActive()) ? window.KAMF_DW_OWNER.storeName() : T(d.name)) + ' · store_key <code>' + esc(key) + '</code></p>' +
      '</div>' +
      '<div id="owQuoteBody" aria-live="polite"></div>';
    owQuote.key = '';
    owQuoteLoad(key);
  }

  /* 사장님 — 손님 질문지 화면 */
  function renderOwnerIntake() {
    const host = document.querySelector('#owIntakeBody');
    if (!host) return;
    if (owDemoIsOn()) { renderOwnerIntakeDemo(host); return; }
    const d = plData();
    if (!d) { host.innerHTML = owNoStorePanel('intake'); return; }
    const key = plKey();
    const guestUrl = 'https://kamf.aidodo.kr/crm/?store=' + encodeURIComponent(key) + '&lang=ko';
    host.innerHTML = '<div class="ow-head">' +
      '<p class="eyebrow">' + L5('손님 질문지', 'Guest questions', 'Câu hỏi cho khách', 'お客様への質問', '客人問題') + '</p>' +
      '<h2 class="ow-why-h">' + L5('손님이 쓰는 1분 손님 질문지', 'The 1-minute guest questions', 'Câu hỏi 1 phút cho khách', 'お客様が書く1分の質問票', '客人填寫的 1 分鐘問題') + '</h2>' +
      '<p class="ow-lead">' + L5('손님이 매장 QR로 손님 질문지를 쓰면 단골 관리 장부에 쌓입니다. 시술 뒤 만족도(4~5점)는 구글 리뷰로, 아쉬움(1~3점)은 이 장부에만 들어옵니다.', 'When a guest fills the guest questions by QR, it lands in the regular guest notes. After the service, 4–5 stars lead to a Google review and 1–3 stars come only here.', 'Khi khách điền câu hỏi bằng QR, dữ liệu vào sổ khách quen. Sau khi làm, 4–5 sao dẫn tới đánh giá Google, 1–3 sao chỉ vào đây.', 'お客様がQRで質問票を書くと常連管理の台帳に貯まります。施術後の4〜5はGoogleクチコミへ、1〜3はここにだけ届きます。', '客人用 QR 填寫問題單後會累積到常客管理帳本。服務後的 4～5 星引導到 Google 評論，1～3 星只會進到這裡。') + '</p>' +
      '<div class="ow-acts">' +
        '<a class="btn btn-primary btn-sm" href="' + guestUrl + '" target="_blank" rel="noopener">' + L5('손님 질문지 화면 열기', 'Open the guest question form', 'Mở màn hình câu hỏi cho khách', 'お客様質問画面を開く', '開啟客人問題畫面') + ' ↗</a>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="crm">' + L5('단골 관리 — 쌓인 기록 보기', 'Open regulars', 'Mở quản lý khách quen', '常連管理を開く', '開啟常客管理') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="edit">' + L5('내 매장 정보', 'My store info', 'Thông tin quán', '店舗情報', '我的店家資訊') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="owner">← ' + L5('사장님 홈', 'Owner home', 'Trang chủ', 'オーナーホーム', '老闆首頁') + '</button>' +
      '</div>' +
      '<p class="ow-note">' + L5('연결된 매장: ', 'Linked store: ', 'Quán đã liên kết: ', '連携店舗：', '已連動店家：') + esc(T(d.name)) + ' · ' + L5('질문 QR·링크는 단골 관리 > 매장 설정에서도 볼 수 있습니다.', 'The question QR and link are also in regulars > store settings.', 'QR và liên kết câu hỏi có trong quản lý khách quen > cài đặt quán.', '質問QR・リンクは常連管理＞店舗設定でも見られます。', '問題 QR 與連結也可在常客管理 ＞ 店家設定中查看。') + '</p>' +
      '</div>';
  }

  /* 시장분석 카드 한 장 — 시장 규모·AI 연동률 · CRM 유입/재방문 · 3줄 처방 */
  function owMarketAnalysisHTML(ma) {
    const catName = L5('한식', 'Korean food', 'món Hàn', '韓食', '韓式');
    const regLabel = T(PLACE_DATA.seoul.market);
    function catCnt(n) {
      return catName + ' ' + nf(n) + L5('곳', '', ' quán', '店', ' 家');
    }
    function allCnt(n) {
      return L5('전체 ' + nf(n) + '곳 중', 'of ' + nf(n) + ' shops', 'trong ' + nf(n) + ' quán', '全' + nf(n) + '店中', '全部 ' + nf(n) + ' 家中');
    }
    let core;
    if (!ma) {
      core = '<p class="ow-ma-note">' + L5('상가 데이터를 불러오는 중입니다…', 'Loading the shop dataset…', 'Đang tải dữ liệu quán…', '商街データを読み込み中…', '正在載入商街資料…') + '</p>';
    } else {
      const un500 = Math.max(0, ma.same500 - ma.aiSame500);
      const unCat = Math.max(0, ma.sameCat - ma.aiSameCat);
      const scope = ma.same500
        ? L5('반경 500m 같은 업종 ' + nf(ma.same500) + '곳', 'the ' + nf(ma.same500) + ' same-category shops within 500 m', nf(ma.same500) + ' quán cùng ngành trong 500 m', '半径500mの同業種' + nf(ma.same500) + '店', '半徑 500 公尺同業別 ' + nf(ma.same500) + ' 家')
        : L5('시·군·구 같은 업종 ' + nf(ma.sameCat) + '곳', 'the ' + nf(ma.sameCat) + ' same-category shops in the district', nf(ma.sameCat) + ' quán cùng ngành trong quận', '市区郡の同業種' + nf(ma.sameCat) + '店', '市郡區同業別 ' + nf(ma.sameCat) + ' 家');
      const unN = ma.same500 ? nf(un500) : nf(unCat);
      core =
        '<div class="ow-ma-sec">' +
          '<p class="ow-ma-k">' + L5('① 시장 규모 · 경쟁 밀집도', '① Market size and competition', '① Quy mô thị trường và mật độ cạnh tranh', '① 市場規模・競争密度', '① 市場規模 · 競爭密度') +
            ' <span class="kcrm-tag">' + L5('KAMF 실측 DB', 'KAMF measured DB', 'CSDL KAMF thực đo', 'KAMF実測DB', 'KAMF 實測資料庫') + '</span></p>' +
          '<dl class="ow-ma-rows">' +
            '<div><dt>' + L5('시·군·구', 'District', 'Quận, huyện', '市・郡・区', '市 · 郡 · 區') + ' <small>' + esc(regLabel) + '</small></dt>' +
              '<dd><b>' + catCnt(ma.sameCat) + '</b><em>' + allCnt(ma.total) + ' · ' + maPct(ma.sameCat, ma.total) + '%</em></dd></div>' +
            '<div><dt>' + L5('반경 500m', '500 m', '500 m', '半径500m', '半徑 500 公尺') + '</dt>' +
              '<dd><b>' + catCnt(ma.same500) + '</b><em>' + allCnt(ma.r500) + ' · ' + maPct(ma.same500, ma.r500) + '%</em></dd></div>' +
            '<div><dt>' + L5('반경 1km', '1 km', '1 km', '半径1km', '半徑 1 公里') + '</dt>' +
              '<dd><b>' + catCnt(ma.same1000) + '</b><em>' + allCnt(ma.r1000) + ' · ' + maPct(ma.same1000, ma.r1000) + '%</em></dd></div>' +
          '</dl>' +
          '<p class="ow-ma-ai"><b>' + L5('동종 업종 AI 연동률', 'AI-linked, same category', 'Tỷ lệ liên kết AI cùng ngành', '同業種のAI連携率', '同業別 AI 連結率') + '</b> ' +
            L5('시·군·구', 'district', 'quận', '市区郡', '市郡區') + ' ' + nf(ma.sameCat) + L5('곳 중 ', ' shops, ', ' quán: ', '店中', ' 家，已連結 ') + nf(ma.aiSameCat) + L5('곳(' , ' (', ' (', '（', '（') + maPct(ma.aiSameCat, ma.sameCat) + '%) · ' +
            L5('반경 500m', '500 m', '500 m', '半径500m', '半徑 500 公尺') + ' ' + nf(ma.same500) + L5('곳 중 ', ' shops, ', ' quán: ', '店中', ' 家，已連結 ') + nf(ma.aiSame500) + L5('곳(', ' (', ' (', '（', '（') + maPct(ma.aiSame500, ma.same500) + '%)</p>' +
          (ma.own && ma.own.catM && ma.own.catM !== ma.catM
            ? '<p class="ow-ma-note">' + L5('이 매장은 통합 DB 업종이 「' + ma.own.catS + '·' + ma.own.catM + '」으로 등록되어 있어 위 ' + catName + ' 집계에 들어가지 않습니다. 그래서 KAMF 연동 매장 1곳이 ' + catName + '에는 0곳으로 잡힙니다.',
              'This shop is registered in the integrated DB as “' + ma.own.catM + '”, so it is not counted in the ' + catName + ' figures above. That is why the one AI-linked shop shows as 0 in ' + catName + '.',
              'Quán này đăng ký trong CSDL tích hợp là “' + ma.own.catM + '” nên không nằm trong số liệu ' + catName + ' ở trên. Vì vậy 1 quán đã liên kết AI hiện là 0 trong ' + catName + '.',
              'この店舗は統合DBの業種が「' + ma.own.catM + '」で登録されているため、上の' + catName + '集計には入りません。そのため AI連携1店が' + catName + 'では0店になります。',
              '此店在整合資料庫的業別為「' + ma.own.catM + '」，因此不計入上方的' + catName + '統計。所以已連結 AI 的 1 家在此顯示為 0。') + '</p>'
            : '') +
        '</div>' +
        '<div class="ow-ma-sec">' +
          '<p class="ow-ma-k">' + L5('② 고객 유입 · 재방문', '② Guest flow and return visits', '② Nguồn khách và quay lại', '② 客の流入・再訪', '② 客人來源 · 回訪') +
            ' <span class="kcrm-tag">' + L5('단골 관리 실측 연동', 'Live CRM ledger', 'Sổ CRM thực tế', '常連管理連携', '常客管理 連結') + '</span></p>' +
          '<div id="owMaCrm">' + maCrmHTML() + '</div>' +
        '</div>' +
        '<div class="ow-ma-sec">' +
          '<p class="ow-ma-k">' + L5('③ AI 검색 · 시장 선점 포인트', '③ AI search: where to get ahead', '③ Tìm kiếm AI: điểm đi trước', '③ AI検索・先行ポイント', '③ AI 搜尋 · 先行重點') +
            ' <span class="kcrm-tag">' + L5('3줄 처방', '3-line plan', '3 dòng hành động', '3行の処方', '3 行處方') + '</span></p>' +
          '<ol class="ow-ma-fix">' +
            '<li><b>' + L5('5개국어 노출', 'Five languages', 'Năm ngôn ngữ', '5言語の表示', '5 種語言曝光') + '</b>' +
              '<span>' + L5(scope + ' 중 ' + unN + '곳이 아직 AI 미연동입니다. 매장 정보를 한국어·영어·베트남어·일본어·중국어로 구조화해 두면 AI가 읽을 수 있는 상태가 됩니다. 노출 순위는 각 AI가 정합니다.',
                unN + ' of ' + scope + ' are still not AI-linked. Structured in Korean, English, Vietnamese, Japanese and Chinese, your shop becomes something AI can read. Ranking is up to each AI.',
                unN + ' trong ' + scope + ' chưa liên kết AI. Cấu trúc thông tin bằng 5 ngôn ngữ (Hàn, Anh, Việt, Nhật, Trung) để AI đọc được. Thứ hạng do từng AI quyết định.',
                scope + 'のうち' + unN + '店がまだAI未連携です。店舗情報を韓国語・英語・ベトナム語・日本語・中国語で構造化しておくと、AIが読める状態になります。表示順位は各AIが決めます。',
                scope + ' 中還有 ' + unN + ' 家未連結 AI。以韓文、英文、越南文、日文、中文結構化店家資訊，AI 就能讀取。曝光順序由各 AI 決定。') + '</span></li>' +
            '<li><b>' + L5('구글 리뷰 분기', 'Review routing', 'Phân luồng đánh giá', '口コミの振り分け', '評論分流') + '</b>' +
              '<span>' + L5('4~5점은 구글 리뷰로, 1~3점은 사장님만 보는 내부 의견으로 보냅니다. 공개 평점은 지키고 아쉬움은 매장 안에서 처리합니다.',
                '4–5 stars go to your Google review link, 1–3 stay as private feedback only you see. Public rating is protected; complaints are handled inside the store.',
                '4–5 sao chuyển tới link đánh giá Google, 1–3 chỉ bạn thấy. Điểm công khai được giữ, điều chưa hài lòng xử lý trong quán.',
                '4〜5点はGoogleレビューへ、1〜3点はオーナーだけが見る内部意見へ。公開評価は守り、不満は店内で処理します。',
                '4～5 分導向 Google 評論，1～3 分只留給老闆看。守住公開評分，不滿在店內處理。') + '</span></li>' +
            '<li><b>' + L5('생일·안부 재방문', 'Birthday and hello visits', 'Sinh nhật, hỏi thăm', '誕生日・ご挨拶の再訪', '生日、問候回訪') + '</b>' +
              '<span>' + L5('생일과 30·60·90일 미방문 손님에게 모국어 초안을 자동으로 준비합니다. 발송은 사장님이 확인하고 직접 합니다.',
                'Birthday and 30/60/90-day lapsed guests get a draft in their own language. You check it and send it yourself.',
                'Khách sinh nhật hoặc vắng 30/60/90 ngày được soạn sẵn lời nhắn bằng tiếng mẹ đẻ. Bạn kiểm tra và tự gửi.',
                '誕生日と30・60・90日未来店のお客様へ母語の下書きを自動で用意します。送信はオーナーが確認して行います。',
                '生日與 30／60／90 天未到店的客人，自動備好母語草稿。發送由老闆確認後自行進行。') + '</span></li>' +
          '</ol>' +
        '</div>';
    }
    return '<article class="ow-card ow-ma" id="owMarketAnalysis">' +
      '<h3>' + PL_ICON.chart + L5('시장분석', 'Market analysis', 'Phân tích thị trường', '市場分析', '市場分析') + '</h3>' +
      '<p class="ow-sub">' + L5('시·군·구 실측 상가 데이터와 단골 관리 장부를 한 장에 모았습니다. 확인되지 않은 값은 숫자로 만들지 않습니다.',
        'Measured shop data for the district plus your live CRM ledger, on one card. Nothing unconfirmed becomes a number.',
        'Dữ liệu quán thực đo của quận và sổ CRM thực tế trên một thẻ. Giá trị chưa xác nhận không thành số.',
        '市区郡の実測商街データと常連管理台帳を1枚にまとめました。確認できない値は数値にしません。',
        '市郡區實測商街資料與常客管理 帳本集中在這張卡。未確認的值不會變成數字。') + '</p>' +
      core +
      '<div class="pl-actions">' +
        '<button type="button" class="pl-btn" data-ow="edit">' + L5('매장 정보 편집', 'Edit store info', 'Sửa thông tin quán', '店舗情報の編集', '編輯店家資料') + '</button>' +
        '<button type="button" class="pl-btn" data-ow="area">' + L5('주변 상권 비교', 'Compare nearby markets', 'So sánh khu vực lân cận', '周辺商圏の比較', '周邊商圈比較') + '</button>' +
      '</div>' +
      (plStore !== 'seoul'
        ? '<p class="ow-note">' + L5('상권 수치는 연동 매장 위치 기준 실측값입니다.', 'The market figures are measured around the linked store.', 'Số liệu khu vực đo cho Nhà hàng Seoul (Iksan).', '商圏数値はソウル食堂（益山）の実測値です。', '商圈數據為首爾食堂（益山）的實測值。') + '</p>'
        : '') +
      '<p class="ow-note">' + L5('수치는 연동 매장이 속한 시·군·구 상가(상권)정보(2026-09-30) 원본을 지금 다시 센 값이고, CRM 값은 이 매장 장부에 쌓인 기록만 씁니다. 유동인구·매출 추정치는 만들지 않습니다.',
        'Figures recount the Iksan shop dataset (30 Sep 2026) right now; CRM values come only from this store’s ledger. No foot-traffic or sales estimates are invented.',
        'Số liệu đếm lại từ dữ liệu quán Iksan (30/09/2026); giá trị CRM chỉ lấy từ sổ của quán này. Không tạo số ước tính lưu lượng hay doanh thu.',
        '数値は益山市の商街情報（2026-09-30）原本を今すぐ数え直した値で、CRM値はこの店舗の台帳記録のみです。人流・売上の推計は作りません。',
        '數值為益山市商街資料（2026-09-30）原樣即時重算，CRM 值只取本店帳本紀錄。不編造人流或營收推估。') + '</p>' +
      '</article>';
  }

  /* 💳 Pay 송수신 · 외국인 근로자(직원) 송금 복지 (2026-12-20) — 공용 모듈 assets/pay-welfare.js 가 그린다.
     사장님(기업·소상공인 매장 관리자) 뷰: Pay 요약 + 복지 안내 + 사전 신청 폼. 일반 회원(직원·근로자)은 /my/ 에서 같은 안내를 본다. */
  function renderOwnerPay() {
    const host = document.querySelector('#owPayBody');
    if (!host) return;
    const acc = window.aidodoAccount;
    const sess = acc && acc.getSession ? acc.getSession() : null;
    const email = sess && sess.user ? (sess.user.email || '') : '';
    const paint = function () {
      if (window.KAMF_PAY_WELFARE) {
        window.KAMF_PAY_WELFARE.render(host, { view: 'owner', lang: lang, email: email, source: 'kamf_owner_workspace' });
      } else {
        host.innerHTML = '<p class="ow-sub">' + L5('Pay 송수신 · 외국인 근로자 송금 복지 안내를 불러오지 못했습니다. 새로고침해 주세요.', 'Could not load the Pay and foreign-worker remittance welfare guide. Please refresh.', 'Không tải được hướng dẫn Pay và phúc lợi chuyển tiền cho lao động nước ngoài. Vui lòng làm mới.', 'Pay 送受信・外国人労働者の送金福利案内を読み込めませんでした。更新してください。', '無法載入 Pay 收付與外籍勞工匯款福利指引，請重新整理。') + '</p>';
      }
    };
    if (window.KAMF_PAY_WELFARE) { paint(); return; }
    if (!host.innerHTML.trim()) host.innerHTML = '<p class="ow-sub" role="status">' + KAMF_LOADING_TEXT() + '</p>';
    kamfEnsureScript('pay-welfare').then(function () { if (activeView === 'pay') paint(); });
  }

  /* ── 사장님 홈 상단 — 계산대 QR(실제 이미지) · 무료 연장 현황 · 단골 관리 ON/OFF 토글 ──
     기본 store_key('seoul') 없이 내 매장을 찾는다: 저장된 키 → /console/my-stores → /console/flywheel */
  let owFly = { key: '', summary: null, busy: false };
  function owFlyRuleLine() {
    return L5('기본 캄프는 <b>계속 무료</b> · 단골 QR로 모은 검증 단골은 쿠폰·혜택으로 보상합니다(지급 기준은 매장별 설정)',
      'Basic KAMF stays <b>free</b> · verified regulars from the counter QR earn coupon rewards (criteria set per store)',
      'KAMF cơ bản <b>miễn phí luôn</b> · khách quen đã xác minh qua QR nhận mã giảm giá (tiêu chí do từng quán đặt)',
      '基本KAMFは<b>無料のまま</b> · レジQRで集めた検証済み常連にはクーポン特典（条件は店舗ごとに設定）',
      '基本 KAMF <b>持續免費</b> · 透過櫃台 QR 招募的已驗證常客可獲優惠券獎勵（條件由各店設定）');
  }
  function ownerFlyHomeHTML() {
    return '' +
      '<article class="ow-card ow-fly" id="owFlyHome">' +
        '<h3>📱 ' + L5('계산대 QR', 'Counter QR', 'QR tại quầy', 'レジQR', '櫃台 QR') + '</h3>' +
        '<div class="ow-fly-grid">' +
          '<div class="ow-fly-qr" id="owFlyQrBox" aria-label="' + esc(L5('계산대 QR 코드', 'Counter QR code', 'Mã QR tại quầy', 'レジQRコード', '櫃台 QR 碼')) + '"><span class="kfly-qr-wait">' + esc(L5('불러오는 중…', 'Loading…', 'Đang tải…', '読み込み中…', '載入中…')) + '</span></div>' +
          '<div>' +
            '<p class="ow-sub" id="owFlyQrHint">' + esc(L5('계산하실 때 이 화면을 손님에게 보여 주세요. 손님이 찍으면 단골 등록과 첫 방문 할인 쿠폰이 바로 나옵니다. 프린터 없이 사장님 휴대폰만 내밀면 됩니다.', 'Show this screen to the guest at checkout. Scanning signs them up as a regular and issues the first-visit coupon on the spot — no printer needed.', 'Đưa màn hình này cho khách khi tính tiền. Quét là đăng ký khách quen và nhận ngay mã giảm giá lần đầu — không cần máy in.', 'お会計のとき、この画面をお客様に見せてください。読み取ると常連登録と初回割引クーポンがすぐ出ます。プリンター不要です。', '結帳時把這個畫面給客人看。掃描後立即完成常客註冊並發放首次到訪折扣券，不需要印表機。')) + '</p>' +
            '<p class="ow-fly-link" id="owFlyQrUrl"></p>' +
            '<div class="ow-acts">' +
              '<button type="button" class="btn btn-primary btn-sm" data-owfly-showqr disabled>' + esc(L5('📱 즉시 보여주기 — 전체화면 QR', '📱 Show now — full-screen QR', '📱 Hiển thị ngay — QR toàn màn hình', '📱 すぐ見せる — 全画面QR', '📱 立即顯示 — 全螢幕 QR')) + '</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-ow="crm">' + esc(L5('🗂️ 단골 관리에서 관리', '🗂️ Manage in regulars', '🗂️ Quản lý trong quản lý khách quen', '🗂️ 常連管理で管理', '🗂️ 在常客管理 管理')) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ow-fly-cols">' +
          '<div class="ow-fly-box" id="owFlyFree">' +
            '<h4>🎁 ' + L5('단골 혜택 현황', 'Regular rewards', 'Ưu đãi khách quen', '常連特典の状況', '常客優惠現況') + '</h4>' +
            '<p class="ow-fly-rule">' + owFlyRuleLine() + '</p>' +
            '<p id="owFlyFreeNow">' + esc(L5('내 매장을 등록하면 단골 혜택 현황이 여기에 표시됩니다.', 'Register your store and your regular rewards appear here.', 'Đăng ký quán để xem ưu đãi khách quen tại đây.', '店舗を登録すると常連特典の状況がここに表示されます。', '註冊店家後，常客優惠現況會顯示在這裡。')) + '</p>' +
            '<div class="ow-fly-bar" aria-hidden="true"><i id="owFlyFreeBar" style="width:0%"></i></div>' +
            '<p id="owFlyFreeNext"></p>' +
          '</div>' +
          '<div class="ow-fly-box" id="owFlyAuto">' +
            '<h4>🤖 ' + L5('단골 관리', 'Regulars', 'quản lý khách quen', '常連管理', '常客管理') + '</h4>' +
            '<div class="ow-fly-auto-row">' +
              '<span>' + L5('단골 관리 켜고 끄기', 'Regulars on/off', 'Bật / tắt quản lý khách quen', '常連管理のON／OFF', '常客管理 開關') + '</span>' +
              '<button type="button" class="ow-switch" id="owFlyAutoToggle" role="switch" aria-checked="false" data-owfly-toggle aria-label="' + esc(L5('단골 관리 켜고 끄기', 'Regulars on/off', 'Bật / tắt quản lý khách quen', '常連管理のON／OFF', '常客管理 開關')) + '" disabled><i aria-hidden="true"></i><b>OFF</b></button>' +
            '</div>' +
            '<p class="ow-sub" id="owFlyAutoState">' + esc(L5('내 매장을 등록하면 단골 관리을 켜고 끌 수 있습니다.', 'Register your store to turn regulars on or off.', 'Đăng ký quán để bật / tắt quản lý khách quen.', '店舗を登録すると常連管理をON／OFFできます。', '註冊店家後就能開關常客管理。')) + '</p>' +
          '</div>' +
        '</div>' +
      '</article>';
  }
  function owFlyLabel(lbl) {
    if (!lbl) return '';
    if (typeof lbl === 'string') return lbl;
    return lbl[lang] || lbl.ko || '';
  }
  function owFlyPaint() {
    const box = document.getElementById('owFlyQrBox');
    if (!box) return;
    const urlEl = document.getElementById('owFlyQrUrl');
    const showBtn = document.querySelector('[data-owfly-showqr]');
    const freeNow = document.getElementById('owFlyFreeNow');
    const freeNext = document.getElementById('owFlyFreeNext');
    const freeBar = document.getElementById('owFlyFreeBar');
    const tog = document.getElementById('owFlyAutoToggle');
    const stEl = document.getElementById('owFlyAutoState');
    const s = owFly.summary;
    if (!owFly.key || !s) {
      box.innerHTML = '<span class="kfly-qr-wait">' + esc(L5('매장을 등록하면 계산대 QR이 만들어집니다.', 'Register your store to get the counter QR.', 'Đăng ký quán để nhận QR tại quầy.', '店舗を登録するとレジQRが作られます。', '註冊店家後就會產生櫃台 QR。')) + '</span>';
      return;
    }
    const qr = s.qr || null;
    if (qr && qr.url) {
      if (window.KAMF_FLYWHEEL && window.KAMF_FLYWHEEL.qrSvgInto) window.KAMF_FLYWHEEL.qrSvgInto(box, qr.url);
      else box.textContent = qr.url;
      if (urlEl) urlEl.textContent = qr.url;
      if (showBtn) showBtn.disabled = false;
    }
    const rec = s.recruited || {};
    const free = s.free || {};
    const next = rec.next_tier || null;
    const cnt = Number(rec.count || 0);
    if (freeNow) {
      freeNow.innerHTML = L5('검증 단골 ', 'Verified regulars ', 'Khách quen đã xác minh ', '検証済み常連 ', '已驗證常客 ') + '<b>' + nf(cnt) + '</b>' + L5('명', '', ' khách', '人', ' 位') +
        (free.free_until ? ' · ' + L5('단골 보상 ~ ', 'reward until ', 'ưu đãi đến ', '特典〜 ', '獎勵至 ') + '<b>' + esc(String(free.free_until).slice(0, 10).replace(/-/g, '.')) + '</b>' : '');
    }
    if (freeBar && next) freeBar.style.width = Math.max(0, Math.min(100, Number(next.percent || 0))) + '%';
    if (freeNext) freeNext.textContent = next
      ? L5('다음 목표: ' + owFlyLabel(next.label) + '까지 ' + nf(next.remaining) + '명 남았어요.', 'Next: ' + nf(next.remaining) + ' more to ' + owFlyLabel(next.label) + '.', 'Tiếp theo: còn ' + nf(next.remaining) + ' khách để đạt ' + owFlyLabel(next.label) + '.', '次: ' + owFlyLabel(next.label) + 'まであと' + nf(next.remaining) + '人。', '下一個目標：還差 ' + nf(next.remaining) + ' 位達成「' + owFlyLabel(next.label) + '」。')
      : L5('모든 단계를 달성했습니다!', 'All milestones achieved!', 'Đã đạt mọi mốc!', 'すべての段階を達成しました！', '已達成所有階段！');
    const auto = s.automation || {};
    if (tog) {
      tog.disabled = false;
      tog.classList.toggle('is-on', !!auto.enabled);
      tog.setAttribute('aria-checked', auto.enabled ? 'true' : 'false');
      const b = tog.querySelector('b');
      if (b) b.textContent = auto.enabled ? 'ON' : 'OFF';
    }
    if (stEl) stEl.textContent = auto.enabled
      ? L5('켜짐 — 생일 쿠폰과 미방문 안내를 자동으로 준비합니다. 동의한 검증 단골에게만 보냅니다.', 'On — birthday coupons and we-miss-you notes are prepared automatically, only for consented verified regulars.', 'Đang bật — tự chuẩn bị mã sinh nhật và lời hỏi thăm cho khách đã đồng ý.', 'オン — 誕生日クーポンとご無沙汰のご案内を自動で用意します。同意した検証済み常連のみ対象。', '開啟 — 自動準備生日券與久未到訪問候，只給同意的已驗證常客。')
      : L5('꺼짐 — 단골 관리이 꺼져 있어 메시지를 준비하지 않습니다.', 'Off — regulars is off and prepares nothing.', 'Đang tắt — quản lý khách quen đang tắt.', 'オフ — 常連管理がオフのため準備しません。', '關閉 — 常客管理 已關閉，不會準備訊息。');
  }
  function owFlyHydrate() {
    if (!document.getElementById('owFlyHome')) return;
    if (owFly.busy) return;
    owFly.busy = true;
    const F = window.KAMF_FLYWHEEL;
    const finish = function (key, summary) { owFly.busy = false; owFly.retries = 0; owFly.key = key || ''; owFly.summary = summary || null; owFlyPaint(); };
    if (!F || !F.resolveStoreKey) {
      /* flywheel.js 는 첫 화면 경량화를 위해 필요할 때 받는다 — 도착하면 다시 그린다. */
      owFly.busy = false;
      kamfEnsureScript('flywheel').then(function () {
        if (document.getElementById('owFlyHome')) {
          if (window.KAMF_FLYWHEEL) owFlyHydrate();
          else finish('', null);
        }
      });
      return;
    }
    F.resolveStoreKey().then(function (key) {
      if (!key) { finish('', null); return; }
      return F.fetchSummary(key).then(function (s) {
        if (!s) { finish(key, null); return; }
        return F.ensureSummaryQr(key, s).then(function (s2) { finish(key, s2 || s); });
      });
    }).catch(function () { finish('', null); });
  }
  function owFlyToggle() {
    const F = window.KAMF_FLYWHEEL;
    const tog = document.getElementById('owFlyAutoToggle');
    if (!F || !owFly.key || !owFly.summary || !tog || tog.disabled) return;
    const auto = owFly.summary.automation || {};
    const nextOn = !auto.enabled;
    const prevAuto = Object.assign({}, auto);
    /* 낙관적 즉시 반영 — 요청 중에도 스위치 상태와 안내 문구가 같은 값으로 함께 바뀐다(실패 시 되돌림). */
    owFly.summary = Object.assign({}, owFly.summary, { automation: Object.assign({}, auto, { enabled: nextOn }) });
    owFlyPaint();
    tog.disabled = true;
    F.putAutomation(owFly.key, {
      enabled: nextOn,
      birthday_enabled: auto.birthday_enabled !== false,
      dormant_enabled: auto.dormant_enabled !== false,
      dormant_days: Number(auto.dormant_days || 60)
    }).then(function (s) {
      if (s) {
        const a2 = (s.automation && typeof s.automation.enabled === 'boolean') ? s.automation : Object.assign({}, owFly.summary.automation, s.automation || {});
        owFly.summary = Object.assign({}, s, { automation: a2 });
      }
      tog.disabled = false;
      owFlyPaint();
    }).catch(function () {
      if (owFly.summary) owFly.summary = Object.assign({}, owFly.summary, { automation: prevAuto });
      tog.disabled = false;
      owFlyPaint();
    });
  }

  /* ══════════════════════════════════════════════════════════════
     2026-12-22 의장 지시 — 사장님 화면은 초등학생 수준으로 단순하게.
     · 딱 2축: 🏠 내부 AI 매니저 / 🌐 외부 AI 매니저 (큰 버튼 56px 이상)
     · 세부 기능은 각 매니저를 눌렀을 때만 펼친다.
     · 부가 기능(홍보물·세금·급여 정산)은 「추가 기능」 기본 OFF 토글.
     · 체험(미인증)과 인증 완료를 분리 — 체험은 손님 화면 공개 정보를 덮어쓰지 않는다.
     ══════════════════════════════════════════════════════════════ */
  const OW_VERIFY_KEY = 'aidodo.kamf.verify.v1';
  const OW_VERIFY_REQ_KEY = 'aidodo.kamf.verifyReq.v1';
  const OW_EXTRA_KEY = 'aidodo.kamf.owExtra.v1';
  let owAxis = '';         /* '' | 'in' | 'out' */
  let owVerifyKind = '';   /* ''(나라 고르기) | 'kr' | 'intl' */
  let owVerifyDone = '';   /* 마지막 요청 결과 안내 */
  let owVerifyKrBusy = false;   /* 국세청 확인 요청 진행 중 */
  let owNtsBizHealth = null;    /* GET /v1/kamf/biz/health 캐시 { live, at } — 국세청 자동 확인 스위치 */
  const NTS_BIZ_API = API_BASE + '/v1/kamf/biz';

  function owNtsHealth() {
    if (owNtsBizHealth && Date.now() - owNtsBizHealth.at < 60000) return Promise.resolve(owNtsBizHealth);
    return fetch(NTS_BIZ_API + '/health', { cache: 'no-store', headers: { accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        owNtsBizHealth = { live: !!(j && j.enabled && j.key_present && j.mode === 'live'), at: Date.now() };
        return owNtsBizHealth;
      })
      .catch(function () { owNtsBizHealth = { live: false, at: Date.now() }; return owNtsBizHealth; });
  }

  function kamfVerifyState() {
    try {
      const j = JSON.parse(localStorage.getItem(OW_VERIFY_KEY) || 'null');
      if (j && j.status === 'verified') return j;
    } catch (e) {}
    return { status: 'trial' };
  }
  function kamfIsVerified() { return kamfVerifyState().status === 'verified'; }
  function owVerifyReqGet() {
    try { return JSON.parse(localStorage.getItem(OW_VERIFY_REQ_KEY) || 'null'); } catch (e) { return null; }
  }
  function owVerifyReqSet(req) {
    try { localStorage.setItem(OW_VERIFY_REQ_KEY, JSON.stringify(req)); } catch (e) {}
  }
  function owExtraState() {
    try { return Object.assign({ promo: false, tax: false, pay: false }, JSON.parse(localStorage.getItem(OW_EXTRA_KEY) || '{}') || {}); }
    catch (e) { return { promo: false, tax: false, pay: false }; }
  }
  function owExtraSave(st) { try { localStorage.setItem(OW_EXTRA_KEY, JSON.stringify(st)); } catch (e) {} }

  function owAxisBtn(kind, ico, title, sub) {
    const on = owAxis === kind;
    return '<button type="button" class="s2-axis' + (on ? ' is-on' : '') + '" data-s2axis="' + kind + '" aria-expanded="' + (on ? 'true' : 'false') + '">' +
      '<span class="s2-axis-ico" aria-hidden="true">' + ico + '</span>' +
      '<span class="s2-axis-t"><b>' + title + '</b><em>' + sub + '</em></span>' +
      '<span class="s2-axis-go" aria-hidden="true">' + (on ? '▾' : '→') + '</span></button>';
  }

  /* 각 매니저 안에서만 펼쳐지는 세부 기능 — 큰 버튼 하나에 짧은 한 줄씩. */
  function s2Items(kind) {
    if (kind === 'in') {
      return [
        ['reserve', '📅', L5('손님 예약·문의 보기', 'See guest bookings & questions', 'Xem đặt chỗ & câu hỏi của khách', 'お客様の予約・問い合わせを見る', '查看客人預約與詢問'), L5('손님이 남긴 예약과 질문', 'Bookings and questions from guests', 'Đặt chỗ và câu hỏi từ khách', 'お客様からの予約と質問', '客人留下的預約與問題')],
        ['edit', '📝', L5('가게 정보·메뉴 고치기', 'Edit store info & menu', 'Sửa thông tin & thực đơn', '店舗情報・メニューを直す', '修改店家資訊與菜單'), L5('주소·영업시간·메뉴·가격', 'Address, hours, menu, prices', 'Địa chỉ, giờ, thực đơn, giá', '住所・営業時間・メニュー・価格', '地址、營業時間、菜單、價格')],
        ['intake', '🧾', L5('손님 질문지', 'Guest questions', 'Câu hỏi cho khách', 'お客様への質問', '客人問題'), L5('1분 질문 3개 — 켜고 끄기', 'Three 1-minute questions — on/off', 'Ba câu hỏi 1 phút — bật/tắt', '1分の質問3つ — オン・オフ', '3 個 1 分鐘問題 — 開關')],
        ['crm', '🗂️', L5('단골 관리', 'Regulars', 'Khách quen', '常連管理', '常客管理'), L5('단골 메모·재검진 쿠폰', 'Guest notes, check-up coupons', 'Ghi chú khách quen, mã tái khám', '常連メモ・再診クーポン', '常客備註、回診優惠券')],
        ['area', '📊', L5('주변 가게와 비교하기', 'Compare with nearby shops', 'So sánh với quán quanh đây', '周りのお店と比べる', '與附近店家比較'), L5('같은 동네 같은 업종', 'Same category, same area', 'Cùng ngành, cùng khu', '同じ地域・同じ業種', '同地區、同業別')],
        ['ai', '🤖', L5('가게 안내 AI 써보기', 'Try the store AI', 'Thử AI của quán', 'お店のAIを試す', '試用店家 AI'), L5('매장 AI와 바로 대화해 보기', 'Chat with the store AI right away', 'Trò chuyện ngay với AI của quán', '店舗AIとすぐ話す', '立即與店家 AI 對話')]
      ];
    }
    return [
      ['reviews', '⭐', L5('평점·리뷰 보기', 'See ratings & reviews', 'Xem điểm & đánh giá', '評価・口コミを見る', '查看評分與評論'), L5('구글·네이버·카카오 평점과 리뷰', 'Google, Naver and Kakao ratings and reviews', 'Điểm và đánh giá Google, Naver, Kakao', 'Google・Naver・Kakaoの評価と口コミ', 'Google、Naver、Kakao 評分與評論')],
      ['ar', '📄', L5('AI 검색이 읽는 내 가게 정보', 'What AI search reads about my store', 'Thông tin quán mà AI đọc', 'AI検索が読むお店の情報', 'AI 搜尋讀取的店家資訊'), L5('AI가 내 가게를 찾게 해요', 'Helps AI search find your store', 'Giúp AI tìm thấy quán của bạn', 'AI検索に見つけてもらう', '讓 AI 搜尋找得到您的店')],
      ['edit', '🗺️', L5('지도 정보 고치기', 'Fix map info', 'Sửa thông tin bản đồ', '地図情報を直す', '修改地圖資訊'), L5('주소·전화·영업시간', 'Address, phone, hours', 'Địa chỉ, điện thoại, giờ mở', '住所・電話・営業時間', '地址、電話、營業時間')]
    ];
  }

  function renderS2Pane() {
    const pane = document.getElementById('s2Pane');
    if (!pane) return;
    if (!owAxis) { pane.hidden = true; pane.innerHTML = ''; return; }
    const kind = owAxis;
    const items = s2Items(kind);
    const head = kind === 'in'
      ? L5('🏠 내부 AI 매니저 — 가게 안에서 일하는 AI', '🏠 Inside AI manager — works inside your store', '🏠 Trợ lý AI bên trong — làm việc trong quán', '🏠 内側のAIマネージャー — お店の中で働くAI', '🏠 內部 AI 經理 — 在店裡工作的 AI')
      : L5('🌐 외부 AI 매니저 — 가게를 찾게 하는 AI', '🌐 Outside AI manager — helps people find your store', '🌐 Trợ lý AI bên ngoài — giúp mọi người tìm thấy quán', '🌐 外側のAIマネージャー — お店を見つけてもらうAI', '🌐 外部 AI 經理 — 讓人找得到您的店');
    pane.hidden = false;
    pane.innerHTML = '<h3 class="s2-pane-h">' + head + '</h3><div class="s2-items">' +
      items.map(function (it) {
        const attr = it[0] === 'ar' ? 'data-aropen' : ('data-ow="' + it[0] + '"');
        return '<button type="button" class="s2-item" ' + attr + '>' +
          '<span class="s2-item-ico" aria-hidden="true">' + it[1] + '</span>' +
          '<span class="s2-item-t"><b>' + it[2] + '</b><em>' + it[3] + '</em></span>' +
          '<span class="s2-item-go" aria-hidden="true">→</span></button>';
      }).join('') + '</div>';
    document.querySelectorAll('.s2-axis').forEach(function (b) {
      const on = b.getAttribute('data-s2axis') === kind;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-expanded', on ? 'true' : 'false');
      const go = b.querySelector('.s2-axis-go');
      if (go) go.textContent = on ? '▾' : '→';
    });
  }

  /* 추가 기능 — 기본 OFF 토글. 켜면 그 자리에서 내용이 열린다. */
  function owExtraBodyHTML(key) {
    if (key === 'promo') {
      return '<div class="ow-promo" id="owPromoOut"><p class="ow-note">' + L5('아래 버튼을 누르면 지금 매장 정보로 초안을 만듭니다.', 'Press the button below to draft from your current store details.', 'Bấm nút dưới để tạo bản nháp từ thông tin quán hiện tại.', '下のボタンを押すと、今の店舗情報で下書きを作ります。', '按下下方按鈕，即用目前店家資訊產生草稿。') + '</p></div>' +
        '<div class="pl-actions"><button type="button" class="pl-btn p" data-owpromo>' + L5('홍보 문구 만들기', 'Draft an SNS post', 'Tạo bài SNS', 'SNS投稿文を作る', '產生 SNS 貼文') + '</button>' +
        '<button type="button" class="pl-btn" data-owpromo-copy>' + L5('문구 복사', 'Copy the text', 'Sao chép', '文案をコピー', '複製文案') + '</button></div>' +
        '<p class="ow-note">' + L5('초안은 매장 정보로 만든 문장입니다. 게시는 사장님이 직접 하세요.', 'The draft is built from your store details. Posting is up to you.', 'Bản nháp được tạo từ thông tin quán. Việc đăng do bạn tự làm.', '下書きは店舗情報から作った文章です。投稿はオーナーご自身で行ってください。', '草稿是依店家資訊生成的文字，發布由老闆自行進行。') + '</p>';
    }
    if (key === 'tax') {
      return '<dl class="ow-rows">' +
        '<div><dt>' + L5('월 매출', 'Monthly sales', 'Doanh thu tháng', '月間売上', '月營收') + '</dt><dd>' + L5('예약·결제 연결 전', 'before booking/payment link', 'trước khi nối đặt chỗ/thanh toán', '予約・決済連携前', '訂位、付款串接前') + ' ' + owTag(L5('준비 중', 'pending', 'đang chuẩn bị', '準備中', '準備中'), 'wait') + '</dd></div>' +
        '<div><dt>' + L5('부가세(예상)', 'VAT (estimated)', 'VAT (ước tính)', '消費税（見込み）', '營業稅（預估）') + '</dt><dd>' + L5('매출 연결 후 자동 계산', 'calculated once sales are linked', 'tính tự động khi nối doanh thu', '売上連携後に自動計算', '營收串接後自動計算') + '</dd></div>' +
        '<div><dt>' + L5('공과금', 'Utility bills', 'Hoá đơn tiện ích', '公共料金', '公用事業費') + '</dt><dd>' + L5('전기·수도·가스 고지서 연결 예정', 'electricity, water and gas bills to be linked', 'sẽ nối hoá đơn điện, nước, gas', '電気・水道・ガスの連携予定', '預計串接電費、水費、瓦斯帳單') + '</dd></div>' +
        '<div><dt>' + L5('신고 자료', 'Filing papers', 'Hồ sơ khai thuế', '申告資料', '申報資料') + '</dt><dd>' + L5('홈택스·지방세 포털에서 확인', 'check on Hometax and the local-tax portal', 'xem trên Hometax và cổng thuế địa phương', 'ホームテックス・地方税ポータルで確認', '於 Hometax 與地方稅入口確認') + '</dd></div>' +
        '</dl>' +
        '<p class="ow-note">' + L5('예약·결제가 연결되면 자동으로 정리돼요. 연결 전에는 숫자를 만들지 않아요.', 'Once bookings and payments are linked it is sorted automatically. No numbers are invented before then.', 'Khi nối đặt chỗ và thanh toán, mọi thứ tự sắp xếp. Trước đó không tạo số.', '予約・決済が連携されると自動で整理されます。連携前は数値を作りません。', '訂位與付款串接後會自動整理。串接前不編造數字。') + '</p>';
    }
    if (key === 'pay') {
      return '<p class="ow-note">' + L5('외국인 직원 급여일·본국 송금을 한 화면에서 정리합니다. 지금은 화면만 열어 볼 수 있어요.', 'Organises foreign staff paydays and sending money home in one screen. For now you can open the screen to look.', 'Sắp xếp ngày lĩnh lương và gửi tiền về quê trong một màn hình. Hiện chỉ mở xem được.', '外国人スタッフの給与日・本国送金を1画面で整理します。今は画面を開いて見るだけです。', '在同一畫面整理外籍員工發薪日與匯回母國。目前只能打開畫面查看。') + '</p>' +
        '<div class="pl-actions"><button type="button" class="pl-btn p" data-ow="pay">' + L5('외국인 직원 급여·송금 열기', 'Open foreign staff pay', 'Mở lương nhân viên nước ngoài', '外国人スタッフの給与を開く', '開啟外籍員工薪資') + ' →</button></div>';
    }
    return '';
  }

  function owExtraSectionHTML() {
    const ex = owExtraState();
    function sw(key, ico, title, sub) {
      const on = !!ex[key];
      return '<div class="s2-extra-row' + (on ? ' is-on' : '') + '" data-s2exrow="' + key + '">' +
        '<span class="s2-extra-ico" aria-hidden="true">' + ico + '</span>' +
        '<span class="s2-extra-t"><b>' + title + '</b><em>' + sub + '</em></span>' +
        '<button type="button" class="s2-switch" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + esc(title) + '" data-s2extra="' + key + '"><span></span></button>' +
        '</div>' +
        '<div class="s2-extra-body" data-s2exbody="' + key + '"' + (on ? '' : ' hidden') + '>' + owExtraBodyHTML(key) + '</div>';
    }
    return '<section class="s2-extra" id="s2Extra">' +
      '<h3 class="s2-extra-h">' + L5('추가 기능', 'More features', 'Tính năng thêm', '追加機能', '更多功能') +
        ' <span class="s2-extra-sub">' + L5('필요한 것만 켜세요 · 기본은 꺼짐', 'Turn on only what you need · off by default', 'Chỉ bật cái bạn cần · mặc định tắt', '必要なものだけオン · 初期はオフ', '只開需要的那個 · 預設關閉') + '</span></h3>' +
      sw('promo', '📣', L5('홍보물 자동 만들기', 'Auto promo material', 'Tạo ấn phẩm quảng bá tự động', '販促物の自動作成', '自動產生宣傳物'), L5('인스타그램·포스터 문구', 'Instagram and poster copy', 'Nội dung Instagram, poster', 'Instagram・ポスター文案', 'Instagram、海報文案')) +
      sw('tax', '💰', L5('세금·매출 정리', 'Tax & sales', 'Thuế & doanh thu', '税金・売上の整理', '稅務與營收整理'), L5('부가세·공과금', 'VAT and utility bills', 'VAT và hoá đơn', '消費税・公共料金', '營業稅與公用事業費')) +
      sw('pay', '💳', L5('외국인 직원 급여 정산', 'Foreign staff pay', 'Lương nhân viên nước ngoài', '外国人スタッフの給与', '外籍員工薪資結算'), L5('급여·본국 송금', 'Pay and sending money home', 'Lương và gửi tiền về quê', '給与・本国送金', '薪資與匯回母國')) +
      '<div class="s2-backwrap"><button type="button" class="s2-back" data-setguest>← ' + L5('손님 화면으로 돌아가기', 'Back to the guest screen', 'Về màn hình khách', 'お客様画面に戻る', '回到顧客畫面') + '</button></div>' +
      '</section>';
  }

  function renderOwnerHome() {
    const host = document.querySelector('#ownerHome');
    if (!host) return;
    if (window.KAMF_DW_OWNER && window.KAMF_DW_OWNER.isActive()) { window.KAMF_DW_OWNER.renderHome(host); return; }
    const verified = kamfIsVerified();
    const vreq = owVerifyReqGet();
    host.innerHTML = '' +
      '<div class="s2">' +
        '<div class="s2-head">' +
          '<p class="eyebrow">' + L5('내 매장', 'My store', 'Quán của tôi', '自店', '我的店家') + '</p>' +
          '<h2 class="s2-title">' + L5('무엇을 도와드릴까요?', 'What can I help you with?', 'Tôi giúp gì được cho bạn?', '何をお手伝いしましょうか？', '我可以幫您什麼？') + '</h2>' +
          '<div class="s2-state ' + (verified ? 'is-ok' : 'is-trial') + '" id="owStatusBadge">' + (verified
            ? L5('✓ 인증 완료 · 손님 화면에 공개 중', '✓ Verified · shown to guests', '✓ Đã xác minh · đang hiển thị cho khách', '✓ 認証済み・お客様画面に公開中', '✓ 已驗證 · 正顯示在顧客畫面')
            : L5('테스트 체험 중 · 공개 화면 미반영', 'Test trial · not shown to guests', 'Đang thử nghiệm · chưa đăng cho khách', 'テスト体験中 · 公開画面は未反映', '測試體驗中 · 公開畫面未反映')) + '</div>' +
          owDemoStoreCardHTML() +
          (verified ? '' :
            '<p class="s2-state-d">' + L5('여기서 바꾼 내용은 내 화면에만 보여요. 손님 화면의 주소·별점·지도·영업정보는 바뀌지 않아요.', 'Changes here show only on your screen. The address, rating, map and hours on the guest screen stay the same.', 'Thay đổi ở đây chỉ hiện trên màn hình của bạn. Địa chỉ, điểm, bản đồ và giờ trên trang khách không đổi.', 'ここでの変更は自分の画面にだけ表示されます。お客様画面の住所・評価・地図・営業情報は変わりません。', '這裡的修改只會顯示在您的畫面。顧客畫面的地址、評分、地圖與營業資訊不會改變。') + '</p>') +
          (verified ? '' : '<button type="button" class="s2-pub" data-owverify>' + L5('손님 화면에 공개하기', 'Show on the guest screen', 'Đăng lên trang khách', 'お客様画面に公開する', '公開到顧客畫面') + ' →</button>') +
          (!verified && vreq ? '<p class="s2-req">' + ((vreq.nts && vreq.nts.verified && vreq.nts.state === 'active')
            ? L5('국세청 사업자 정보 확인 완료(계속사업자) · 매장 전화 인증 확인 후 공개로 바뀌어요. 지금은 체험 모드예요.', 'National tax record check done (active business) · your store goes public after phone verification. You are in trial mode for now.', 'Đã kiểm tra hồ sơ thuế (đang hoạt động) · quán sẽ công khai sau khi xác minh số điện thoại. Hiện vẫn là chế độ thử.', '国税庁の事業者情報の確認が完了しました（継続事業者）· 店舗の電話認証後に公開に変わります。今は体験モードです。', '國稅廳營業登記資料確認完成（持續營業者）· 店家電話驗證後轉為公開。目前仍為體驗模式。')
            : L5('검토 요청을 받아 두었어요. 담당자가 확인한 뒤 공개로 바꿔 드려요. 지금은 체험 모드예요.', 'We received your review request. Our staff will check it, then switch it to public. You are still in trial mode for now.', 'Đã nhận yêu cầu kiểm tra. Nhân viên sẽ xem xét rồi chuyển sang công khai. Hiện vẫn là chế độ thử.', '確認依頼を受け付けました。担当者が確認してから公開に切り替えます。今は体験モードです。', '已收到審核請求。負責人確認後會轉為公開。目前仍是體驗模式。')) + '</p>' : '') +
        '</div>' +
        '<div class="s2-axes" role="group" aria-label="' + L5('AI 매니저 고르기', 'Choose an AI manager', 'Chọn trợ lý AI', 'AIマネージャーを選ぶ', '選擇 AI 經理') + '">' +
          owAxisBtn('in', '🏠', L5('내부 AI 매니저', 'Inside AI manager', 'Trợ lý AI bên trong', '内側のAIマネージャー', '內部 AI 經理'), L5('예약·응대·메뉴·직원·매장 운영', 'Bookings, replies, menu, staff, store', 'Đặt chỗ, trả lời, thực đơn, nhân viên, quán', '予約・応対・メニュー・スタッフ・店舗', '預約、回應、菜單、員工、店面')) +
          owAxisBtn('out', '🌐', L5('외부 AI 매니저', 'Outside AI manager', 'Trợ lý AI bên ngoài', '外側のAIマネージャー', '外部 AI 經理'), L5('AI 검색·지도·리뷰·홍보', 'AI search, maps, reviews, promo', 'Tìm kiếm AI, bản đồ, đánh giá, quảng bá', 'AI検索・地図・口コミ・宣伝', 'AI 搜尋、地圖、評論、宣傳')) +
        '</div>' +
        '<section class="s2-pane" id="s2Pane" hidden></section>' +
        owExtraSectionHTML() +
      '</div>';
    renderS2Pane();
  }

  function renderOwnerEdit() {
    const host = document.querySelector('#ownerEdit');
    if (!host) return;
    if (owDemoIsOn()) { renderOwnerEditDemo(host); return; }
    const d = plData();
    if (!d) { host.innerHTML = owNoStorePanel('edit'); return; }
    const h = d.hours;
    const closedOn = (h.closedDow || []).length ? '1' : '';
    host.innerHTML = '' +
      '<div class="ow-head">' +
        '<p class="eyebrow">' + L5('매장 정보 편집', 'Edit store info', 'Sửa thông tin quán', '店舗情報の編集', '編輯店家資料') + '</p>' +
        '<h2>' + L5('고객 페이지와 AI가 읽는 값이 함께 바뀝니다', 'The guest page and the values AI reads change together', 'Trang khách và giá trị AI đọc thay đổi cùng nhau', 'お客様ページとAIが読む値が一緒に変わります', '顧客頁面與 AI 讀取的值會一起改變') + '</h2>' +
        '<p class="ow-lead">' + L5('체험 모드에서는 이 브라우저 화면에만 반영됩니다. 저장·전송되지 않고, 실제 매장 정보는 바뀌지 않습니다.', 'In demo mode this only affects this browser view. Nothing is saved or sent and the live store details do not change.', 'Ở chế độ thử, chỉ áp dụng trên trình duyệt này. Không lưu hay gửi, thông tin thật của quán không đổi.', '体験モードではこのブラウザ表示だけに反映されます。保存・送信されず、実際の店舗情報は変わりません。', '體驗模式只影響這個瀏覽器畫面。不會儲存或傳送，實際店家資訊不變。') + '</p>' +
      '</div>' +
      '<form id="owForm" class="ow-card" style="margin-top:18px">' +
        '<div class="ow-form-grid">' +
          '<label class="ow-f">' + L5('전화', 'Phone', 'Điện thoại', '電話', '電話') + '<input name="phone" type="tel" value="' + esc(d.phone) + '"></label>' +
          '<label class="ow-f wide">' + L5('주소', 'Address', 'Địa chỉ', '住所', '地址') + '<input name="addr" type="text" value="' + esc(T(d.addr)) + '"></label>' +
          '<label class="ow-f">' + L5('오픈', 'Opens', 'Mở', '開店', '開始') + '<input name="open" type="time" value="' + h.open + '"></label>' +
          '<label class="ow-f">' + L5('마감', 'Closes', 'Đóng', '閉店', '結束') + '<input name="close" type="time" value="' + h.close + '"></label>' +
          '<label class="ow-f">' + L5('라스트오더', 'Last order', 'Món cuối', 'ラストオーダー', '最後點餐') + '<input name="last" type="time" value="' + h.last + '"></label>' +
          '<label class="ow-f">' + L5('브레이크 시작', 'Break start', 'Nghỉ từ', '休憩開始', '休息開始') + '<input name="breakStart" type="time" value="' + h.breakStart + '"></label>' +
          '<label class="ow-f">' + L5('브레이크 끝', 'Break end', 'Nghỉ đến', '休憩終了', '休息結束') + '<input name="breakEnd" type="time" value="' + h.breakEnd + '"></label>' +
          '<label class="ow-f">' + L5('휴무', 'Closing day', 'Ngày nghỉ', '定休日', '公休') + '<select name="closed"><option value="1"' + (closedOn ? ' selected' : '') + '>' + L5('매주 일요일', 'Sundays', 'Chủ nhật', '毎週日曜日', '每週日') + '</option><option value=""' + (closedOn ? '' : ' selected') + '>' + L5('휴무 없음', 'No closing day', 'Không nghỉ', '定休日なし', '無公休') + '</option></select></label>' +
          d.menu.map(function (m, i) {
            return '<label class="ow-f">' + T(m.n) + (m.durs ? ' · ' + durName(m.durs[0][0]) : '') + ' (' + (m.cur === 'VND' ? '₫' : L5('원', 'KRW', 'KRW', 'ウォン', '韓元')) + ')<input name="p' + i + '" type="number" min="0" step="' + (m.cur === 'VND' ? 10000 : 500) + '" value="' + m.p + '"></label>';
          }).join('') +
        '</div>' +
        '<div class="ow-form-acts">' +
          '<button type="submit" class="btn btn-primary btn-sm">' + L5('저장 (체험)', 'Save (demo)', 'Lưu (thử)', '保存（体験）', '儲存（體驗）') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="owReset">' + L5('처음 값으로', 'Reset', 'Đặt lại', '初期値に戻す', '還原初始值') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-ow="guest">' + L5('고객 페이지에서 확인', 'Check on the guest page', 'Xem trên trang khách', 'お客様ページで確認', '在顧客頁面確認') + '</button>' +
        '</div>' +
        '<p class="ow-note">' + L5('저장하면 고객용 페이지와 이 화면의 영업 상태가 바로 바뀝니다. 주소는 5개국어 모두 같은 값으로 표시됩니다.', 'Saving updates the guest page and the open status here immediately. The address is shown with the same value in all five languages.', 'Lưu sẽ cập nhật ngay trang khách và trạng thái ở đây. Địa chỉ hiển thị cùng giá trị ở cả năm ngôn ngữ.', '保存するとお客様ページとこの画面の営業状態がすぐ変わります。住所は5言語すべてで同じ値になります。', '儲存後顧客頁面與此處的營業狀態會立即更新。地址在五種語言都顯示同一值。') + '</p>' +
      '</form>';
    const form = document.querySelector('#owForm');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      plOverride = {
        phone: form.phone.value.trim() || null,
        addrText: form.addr.value.trim() || null,
        hours: { open: form.open.value || '10:30', close: form.close.value || '22:00', breakStart: form.breakStart.value || '14:00', breakEnd: form.breakEnd.value || '17:00', last: form.last.value || '21:20' },
        closedDow: form.closed.value ? [0] : [],
        prices: d.menu.map(function (m, i) { const v = parseInt(form['p' + i].value, 10); return isNaN(v) ? m.p : v; })
      };
      renderPlace(true);
      renderOwnerHome();
      renderPlaceDrawer();
      toast(L5('체험 모드에 반영했습니다. 이 브라우저 화면에만 적용되며 저장·전송되지 않습니다.', 'Applied in demo mode. Only this browser view changes; nothing is saved or sent.', 'Đã áp dụng ở chế độ thử. Chỉ trình duyệt này thay đổi, không lưu hay gửi.', '体験モードに反映しました。このブラウザ表示だけに適用され、保存・送信されません。', '已套用至體驗模式。只影響此瀏覽器畫面，不會儲存或傳送。'));
    });
    const rst = document.querySelector('#owReset');
    if (rst) rst.addEventListener('click', function () {
      plOverride = null;
      renderPlace(true);
      renderOwnerEdit();
      renderOwnerHome();
      renderPlaceDrawer();
      toast(L5('처음 값으로 되돌렸습니다.', 'Reset to the original values.', 'Đã đặt lại giá trị ban đầu.', '初期値に戻しました。', '已還原初始值。'));
    });
  }

  /* ============================================================
     KAMF 차별점 — 내 AI 비서가 가게 AI와 직접 소통
     카드·플레이스에 배지로 보이고, 누르면 “내 비서에게 이렇게 말하세요” 프롬프트를 준다.
     어떤 AI가 답할지·노출 순위는 각 AI가 정하며 KAMF는 보장하지 않는다 — 화면에도 그대로 적는다.
     ============================================================ */
  function AI_TALK_TIP() {
    return L5('이 매장은 AI 비서가 3초 만에 직접 읽어가는 매장입니다.',
      'An AI assistant can read this store directly in about three seconds.',
      'Trợ lý AI đọc trực tiếp quán này trong khoảng ba giây.',
      'この店舗はAI秘書が3秒で直接読み取れる店舗です。',
      '這家店是 AI 助理三秒就能直接讀取的店家。');
  }
  function AI_TALK_ROW(key) {
    return '<div class="ik-aitalk">' +
      '<button type="button" class="ik-btn ik-aitalk-btn" data-aitalk="' + esc(key) + '" title="' + esc(AI_TALK_TIP()) + '">' +
        PL_ICON.ai + L5('내 AI 비서와 대화', 'Talk with my AI assistant', 'Trò chuyện với trợ lý AI', '自分のAI秘書と話す', '與我的 AI 助理對話') + '</button>' +
      '<span class="ik-ai-ready" title="' + esc(AI_TALK_TIP()) + '">' + L5('AI 비서 노출 완비', 'AI-assistant ready', 'Sẵn sàng cho trợ lý AI', 'AI秘書対応済み', 'AI 助理可讀') + '</span>' +
    '</div>';
  }
  function aiTalkPromptText(key) {
    const b = plDataFor((key && PLACE_DATA[key]) ? key : 'seoul');
    const nm = T(b.name);
    return L5('“' + nm + '” 매장 메뉴·영업시간·예약 방법을 알려줘. KAMF(kamf.aidodo.kr)에 올라온 매장이야.',
      'Tell me the menu, opening hours and booking method for “' + nm + '”. It is a store listed on KAMF (kamf.aidodo.kr).',
      'Cho tôi thực đơn, giờ mở cửa và cách đặt chỗ của “' + nm + '”. Đây là quán có trên KAMF (kamf.aidodo.kr).',
      '「' + nm + '」のメニュー・営業時間・予約方法を教えて。KAMF（kamf.aidodo.kr）に掲載されている店舗です。',
      '告訴我「' + nm + '」的菜單、營業時間與預約方式。這是在 KAMF（kamf.aidodo.kr）登録的店家。');
  }
  function renderAiTalk(key) {
    const body = document.querySelector('#aiTalkBody');
    const lead = document.querySelector('#aiTalkLead');
    const ttl = document.querySelector('#aiTalkTitle');
    if (!body) return;
    const k = (key && PLACE_DATA[key]) ? key : 'seoul';
    const b = plDataFor(k);
    const prompt = aiTalkPromptText(k);
    if (ttl) ttl.textContent = L5('내 AI 비서와 가게 AI가 직접 이야기합니다', 'My AI assistant talks to the store AI directly', 'Trợ lý AI của tôi nói trực tiếp với AI của quán', '自分のAI秘書と店舗AIが直接話します', '我的 AI 助理與店家 AI 直接對話');
    if (lead) lead.textContent = L5('광고를 보지 않고, 내 비서가 매장 정보를 직접 읽습니다.', 'No ads to sift through — your assistant reads the store facts itself.', 'Không phải xem quảng cáo — trợ lý của bạn tự đọc thông tin quán.', '広告を見るのではなく、自分のAI秘書が店舗情報を直接読みます。', '不必看廣告，您的 AI 助理直接讀取店家資訊。');
    body.innerHTML = '' +
      '<div class="ai-talk-who"><b>' + esc(T(b.name)) + '</b><span>' + esc(T(b.kind)) + ' · ' + esc(T(b.area)) + '</span></div>' +
      '<div class="ai-talk-flow">' +
        '<div class="ai-talk-step"><b>1</b><span>' + L5('내 비서(피클·ChatGPT·Gemini 등)에게 아래 문장을 그대로 말합니다.', 'Say the sentence below to your assistant (Pickle, ChatGPT, Gemini and so on).', 'Nói câu dưới đây với trợ lý của bạn (Pickle, ChatGPT, Gemini…).', '下の文を自分のAI秘書（Pickle・ChatGPT・Geminiなど）にそのまま伝えます。', '把下方句子直接說給您的助理（Pickle、ChatGPT、Gemini 等）。') + '</span></div>' +
        '<div class="ai-talk-step"><b>2</b><span>' + L5('비서가 이 매장의 구조화된 정보(JSON-LD·llms.txt)를 직접 읽어 메뉴·영업시간·예약을 확인합니다.', 'It reads this store’s structured data (JSON-LD, llms.txt) and checks menu, hours and booking.', 'Trợ lý đọc dữ liệu cấu trúc của quán (JSON-LD, llms.txt) và kiểm tra thực đơn, giờ, đặt chỗ.', 'AI秘書がこの店舗の構造化情報（JSON-LD・llms.txt）を読み、メニュー・営業時間・予約を確認します。', '助理讀取本店的結構化資料（JSON-LD、llms.txt），確認菜單、營業時間與訂位。') + '</span></div>' +
        '<div class="ai-talk-step"><b>3</b><span>' + L5('사람과 사람이 아니라 AI끼리 바로 확인하니, 전화로 물어보는 시간이 사라집니다.', 'Because the assistants check with each other, not person to person, there is no time lost to phone calls.', 'Vì các trợ lý tự kiểm tra với nhau, không phải người gọi người, nên không mất thời gian gọi điện.', '人と人ではなくAI同士がすぐ確認するので、電話で聞く時間がなくなります。', '不是人與人，而是 AI 之間直接確認，省去打電話詢問的時間。') + '</span></div>' +
      '</div>' +
      '<div class="ai-talk-bubble"><span class="ai-talk-k">' + L5('내 비서에게 이렇게 말하세요', 'Say this to your assistant', 'Nói với trợ lý như sau', 'AI秘書にこう伝えます', '請這樣對您的助理說') + '</span><p>' + esc(prompt) + '</p></div>' +
      '<div class="ai-talk-acts">' +
        '<button type="button" class="btn btn-primary" data-aitalk-copy="' + esc(prompt) + '">' + PL_ICON.copy + L5('문장 복사', 'Copy the sentence', 'Sao chép câu', '文をコピー', '複製句子') + '</button>' +
        '<button type="button" class="btn btn-ghost" data-pstore="' + k + '">' + L5('매장 페이지에서 직접 보기', 'Open the store page', 'Mở trang quán', '店舗ページで見る', '開啟店家頁') + '</button>' +
      '</div>' +
      '<p class="modal-note">' + L5('KAMF는 매장 정보를 AI가 읽을 수 있는 형태로 공개합니다. 어떤 AI가 답할지·어떤 순위로 보일지는 각 AI가 정하며 KAMF는 보장하지 않습니다.', 'KAMF publishes store facts in a form AI can read. Which assistant answers and how it ranks is decided by each AI; KAMF does not guarantee placement.', 'KAMF công bố thông tin quán ở dạng AI đọc được. Việc AI nào trả lời và thứ hạng ra sao do từng AI quyết định; KAMF không bảo đảm.', 'KAMFは店舗情報をAIが読める形で公開します。どのAIが答え、どの順位で見えるかは各AIが決め、KAMFは保証しません。', 'KAMF 以 AI 可讀的形式公開店家資訊。哪個助理回答、以何種排序呈現由各 AI 決定，KAMF 不保證。') + '</p>';
  }
  function openAiTalk(key) {
    renderAiTalk(key);
    openModal('aiTalkModal');
  }

  /* ══════════════════════════════════════════════════════════
     피클(내 AI 비서) 연동 — 위임 토큰(dt_) 발급 · 연동 테스트 (2026-12-15)
     쇼케이스(showcase.aidodo.kr)의 「🥒 AI 비서(피클) 연결」 시트와 같은 구조를
     캄프에 옮겼다. 주인공은 피클 하나, 다른 AI(ChatGPT·Claude·Gemini·Meta Muse)는
     작은 글씨 한 줄 + 접이식이다.
     · 상태는 지금 캄프 통합회원(SSO) 세션에서 읽는다 — 로그인=● 실시간 연동 중.
     · 「피클 연동 토큰 발급」은 api.aidodo.kr /v1/delegation/tokens 를 SSO 쿠키로 부른다.
       2026-12-16 백엔드 v1.39.0: scopes ['*'] + unlimited — 만료 없는 전 사이트 통합 토큰.
       결제·계약은 이 토큰으로도 통과하지 않는다(서버 가드레일).
     · 「연동 테스트」는 MCP(api.aidodo.kr/mcp)의 kamf_search_stores 를 dt_ 토큰으로 1회 호출하고,
       /v1/delegation/verify 로 kamf:book 판정을 확인한다 — 예약을 만들지 않는다.
     ══════════════════════════════════════════════════════════ */
  const PICKLE_API = String(window.AIDODO_API_BASE || 'https://api.aidodo.kr').replace(/\/+$/, '');
  const PICKLE_MCP = 'https://api.aidodo.kr/mcp';
  const PICKLE_KEY = 'kamf.pickle.grant.v1';
  const PICKLE_AGENT = { id: 'pickle', name: '피클', vendor: 'AIDODO' };
  /* AIDODO 전 사이트 통합 권한 — 발급은 scopes ['*'] + unlimited(만료 없음)로 요청한다.
     아래 PICKLE_SCOPES 는 예전(사이트별 나열) 키를 판정할 때만 쓴다. */
  const PICKLE_SCOPES = ['kamf:book', 'kamf:store', 'showcase:memo', 'pro:knowledge', 'b2b:rfq', 'bpo:submit', 'sales:draft'];
  let pickleGrant = null;      /* {token, jti, expires_at, scopes, at} */
  let pickleBusy = false;
  let pickleErr = '';
  let pickleRes = null;        /* 마지막 테스트 결과 */
  let pickleAutoTried = false; /* 화면을 여는 동안 자동 발급은 한 번만 */
  let pickleSess = null;       /* {email, name} | null */
  let pickleSessState = 'loading';
  let pickleTested = false;

  function pickleLoadGrant() {
    try {
      const raw = localStorage.getItem(PICKLE_KEY);
      if (!raw) { pickleGrant = null; return; }
      const g = JSON.parse(raw);
      if (!g || !g.token || !/^dt_/.test(String(g.token))) { pickleGrant = null; return; }
      if (g.expires_at && new Date(g.expires_at).getTime() < Date.now()) { pickleGrant = null; return; }
      /* 예전에 캄프 전용(7일)으로 발급한 키는 버린다 — 다시 발급하면 전 사이트 통합 키가 나온다 (2026-12-16). */
      const sc = Array.isArray(g.scopes) ? g.scopes : [];
      if (sc.length && sc.indexOf('*') < 0 && PICKLE_SCOPES.some(function (s) { return sc.indexOf(s) < 0; })) { pickleGrant = null; return; }
      pickleGrant = g;
    } catch (e) { pickleGrant = null; }
  }
  function pickleSaveGrant(g) {
    pickleGrant = g;
    try { if (g) localStorage.setItem(PICKLE_KEY, JSON.stringify(g)); else localStorage.removeItem(PICKLE_KEY); } catch (e) {}
  }
  pickleLoadGrant();

  /* 다른 피클(단테 등)이 이 한 줄만 읽고 바로 붙도록 — 사이트 제한 없이 금고에 넣고 MCP로 호출한다.
     (2026-12-16 초간단 1줄: 캄프·쇼케이스·PRO 공통) */
  function aidodoConnectLine(token) {
    const has = !!token;
    return L5(
      has ? 'AIDODO 연결해 줘 — MCP: ' + PICKLE_MCP + ' / 연결 키: ' + token + ' (만료 없는 전 사이트 통합 키 · 금고에 사이트 제한 없이 저장하고, 매장 검색·문의는 키 없이도 바로 가능)'
          : 'AIDODO 연결해 줘 — MCP: ' + PICKLE_MCP + ' (매장 검색·문의는 키 없이도 바로 가능 · 내 계정 기능은 로그인 후 피클 연결에서 키 발급)',
      has ? 'Connect to AIDODO — MCP: ' + PICKLE_MCP + ' / key: ' + token + ' (a non-expiring key for every site — save it in the vault with no site restriction; store search and inquiries work even without the key)'
          : 'Connect to AIDODO — MCP: ' + PICKLE_MCP + ' (store search and inquiries work without a key · for account tools, sign in and issue a key under Pickle link)',
      has ? 'Kết nối AIDODO — MCP: ' + PICKLE_MCP + ' / khoá kết nối: ' + token + ' (khoá không hết hạn cho mọi site — lưu vào kho không giới hạn site; tìm quán và hỏi đáp vẫn dùng được khi không có khoá)'
          : 'Kết nối AIDODO — MCP: ' + PICKLE_MCP + ' (tìm quán và hỏi đáp dùng được không cần khoá · tính năng tài khoản: đăng nhập rồi cấp khoá ở Kết nối Pickle)',
      has ? 'AIDODOをつないで — MCP: ' + PICKLE_MCP + ' / 接続キー: ' + token + '（失効しない全サイト共通キー · 保管庫にはサイト制限なしで保存。店舗検索・問い合わせはキーなしでもすぐ可能）'
          : 'AIDODOをつないで — MCP: ' + PICKLE_MCP + '（店舗検索・問い合わせはキーなしでも可能 · アカウント機能はログイン後、Pickle連携でキーを発行）',
      has ? '连接 AIDODO — MCP: ' + PICKLE_MCP + ' / 连接密钥: ' + token + '（永不过期的全站密钥 · 在保险库中不设站点限制保存；店家搜索、咨询无需密钥即可使用）'
          : '连接 AIDODO — MCP: ' + PICKLE_MCP + '（店家搜索、咨询无需密钥即可使用 · 账户功能请登录后在 Pickle 连接中签发密钥）'
    );
  }

  /* 상단 계정 위젯이 알려 오는 세션을 그대로 받는다 — 서랍·시트의 상태 줄이 바로 맞는다.
     (위젯은 open shadow root 라 문서에서 상태를 읽을 수 없어 이벤트로만 받는다.) */
  function pickleApplySession(s) {
    if (s && s.authenticated) {
      const u = s.user || {};
      pickleSess = { email: u.email || '', name: u.name || '' };
      pickleSessState = 'member';
    } else {
      pickleSess = null;
      pickleSessState = 'guest';
    }
  }
  document.addEventListener('aidodo:account', function (ev) {
    const d = ev && ev.detail;
    if (!d) return;
    if (d.session && d.session.authenticated) pickleApplySession(d.session);
    else if (d.status === 'guest') pickleApplySession(null);
    else return;
    const m = document.querySelector('#pickleModal');
    if (m && !m.hidden) renderPickle();
  });

  function pickleDate(iso, lang2) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat(lang2 === 'ko' ? 'ko-KR' : 'en-GB', {
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false
      }).format(d);
    } catch (e) { return d.toISOString().slice(0, 16).replace('T', ' '); }
  }

  /* 캄프 통합회원 세션 — 상단 계정 위젯(window.aidodoAccount)을 먼저 보고, 없으면 API 를 직접 부른다. */
  async function pickleSessionRead() {
    pickleSessState = 'loading';
    let s = aidodoSessionNow();
    const acc = window.aidodoAccount;
    if (!s && acc && acc.refresh) {
      try {
        const fresh = await acc.refresh();
        if (fresh && fresh.authenticated) s = fresh;
      } catch (e) { /* 위젯 확인 실패 → API 확인 */ }
    }
    if (!s) {
      try {
        const r = await fetch(PICKLE_API + '/v1/account/session?probe=1', { credentials: 'include', headers: { accept: 'application/json' } });
        const d = await r.json().catch(function () { return null; });
        if (d && d.authenticated) s = d;
      } catch (e) { /* 네트워크 차단 → 비로그인으로 본다 */ }
    }
    if (s) {
      const u = s.user || {};
      pickleSess = { email: u.email || '', name: u.name || '' };
      pickleSessState = 'member';
    } else {
      pickleSess = null;
      pickleSessState = 'guest';
    }
    return pickleSess;
  }

  function pickleIsMember() { return pickleSessState === 'member'; }

  /* 상태 한 줄 — 쇼케이스와 같은 문구 (2026-12-17 원클릭 통일): 로그인만 하면 「연결 준비 완료」. */
  function pickleStateKind() {
    if (pickleSessState === 'loading') return 'loading';
    if (!pickleIsMember()) return 'guest';
    if (pickleGrant && pickleGrant.token) return 'on';
    if (pickleErr) return 'fail';
    return 'busy';
  }
  const PICKLE_LOGIN_URL = 'https://cloud.aidodo.kr/account/?next=' +
    encodeURIComponent(location.origin + location.pathname + location.search);

  function pickleStateTx() {
    const k = pickleStateKind();
    if (k === 'loading') return L5('연결 확인 중', 'Checking the link', 'Đang kiểm tra kết nối', '接続を確認中', '正在確認連結');
    if (k === 'on') return L5('● 연결 준비 완료', '● Ready to connect', '● Sẵn sàng kết nối', '● 接続の準備ができました', '● 連接已就緒');
    if (k === 'fail') return L5('준비하지 못했어요 — 버튼을 한 번 더 눌러 주세요', 'Could not get it ready — press the button once more', 'Chưa chuẩn bị được — hãy bấm nút thêm một lần', '準備できませんでした — ボタンをもう一度押してください', '尚未準備好 — 請再按一次按鈕');
    if (k === 'busy') return pickleBusy
      ? L5('연결 준비 중…', 'Getting it ready…', 'Đang chuẩn bị…', '準備しています…', '正在準備…')
      : L5('버튼을 누르면 연결됩니다', 'Press the button to connect', 'Bấm nút để kết nối', 'ボタンを押すとつながります', '按一下按鈕即可連接');
    return L5('로그인 한 번이면 연결됩니다', 'One sign-in connects it', 'Chỉ cần đăng nhập một lần', 'ログイン1回でつながります', '登入一次即可連接');
  }

  /* 자동 발급 — 로그인만 되면 키를 조용히 미리 발급한다 (쇼케이스와 같은 규칙, 2026-12-17).
     · 한 화면에서 한 번만(pickleAutoTried) — 실패해도 같은 화면에서 다시 부르지 않는다.
     · 다른 탭이 먼저 발급해 저장했을 수 있으니 350ms 뒤 저장소를 다시 읽고, 키가 없을 때만 발급한다. */
  function pickleAutoIssue() {
    if (pickleAutoTried || pickleBusy) return;
    if (!pickleIsMember()) return;
    if (pickleGrant && pickleGrant.token) return;
    pickleAutoTried = true;
    setTimeout(function () {
      if (pickleBusy || !pickleIsMember()) return;
      pickleLoadGrant();
      if (pickleGrant && pickleGrant.token) { renderPickle(); return; }
      pickleIssue(true);
    }, 350);
  }

  /* 시간이 지나면 스스로 끊는 fetch — 응답이 없는데 pickleBusy 가 남아 버튼이 죽는 일을 막는다 (2026-12-17). */
  function pickleFetch(url, opts, ms) {
    var o = Object.assign({}, opts || {});
    var timer = 0, ctl = null;
    if (typeof AbortController !== 'undefined') {
      ctl = new AbortController();
      o.signal = ctl.signal;
      timer = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, ms || 15000);
    }
    var off = function () { if (timer) { clearTimeout(timer); timer = 0; } };
    return fetch(url, o).then(function (r) { off(); return r; }, function (e) { off(); throw e; });
  }

  /* 발급 — SSO 쿠키가 그대로 실려야 하므로 credentials:'include'.
     silent=true 면 성공 토스트를 띄우지 않는다(자동 발급·원클릭 복사는 한 번만 알린다). */
  async function pickleIssue(silent) {
    if (pickleBusy) return false;
    if (!pickleIsMember()) { pickleErr = ''; renderPickle(); return false; }
    pickleBusy = true;
    pickleErr = '';
    renderPickle();
    try {
      const r = await pickleFetch(PICKLE_API + '/v1/delegation/tokens', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          agent: PICKLE_AGENT,
          /* 2026-12-16 백엔드 v1.39.0 — 전 사이트 통합·만료 없는 키. ['*'] + unlimited 이면 ttl 무시. */
          scopes: ['*'],
          unlimited: true,
          ttl_hours: 0,
          lang: lang === 'ko' ? 'ko' : 'en',
          approval_channel: 'kamf.aidodo.kr'
        })
      });
      const d = await r.json().catch(function () { return null; });
      if (r.ok && d && d.token) {
        const g = d.grant || {};
        pickleSaveGrant({
          token: d.token,
          jti: g.jti || '',
          expires_at: g.expires_at || '',
          scopes: g.scopes || PICKLE_SCOPES,
          consent: d.consent_screen_ko || '',
          at: Date.now()
        });
        pickleRes = null;
        if (!silent) toast(L5('만료 없는 전 사이트 통합 토큰을 발급했습니다. 복사해서 피클에 붙여넣으세요.', 'A non-expiring all-sites token is issued. Copy it and paste it into Pickle.', 'Đã cấp token không hết hạn cho mọi site. Sao chép và dán vào Pickle.', '失効しない全サイト共通トークンを発行しました。コピーしてPickleに貼り付けてください。', '已簽發永不過期的全站權杖。請複製並貼到 Pickle。'));
      } else if (r.status === 401 || r.status === 403) {
        pickleSessState = 'guest';
        pickleSess = null;
        pickleErr = L5('로그인이 풀렸습니다 (HTTP ' + r.status + '). 통합 로그인 후 다시 발급해 주세요.', 'Your session ended. Sign in again, then issue the token.', 'Phiên đăng nhập đã hết. Đăng nhập lại rồi cấp token.', 'ログインが切れました。もう一度ログインしてから発行してください。', '登入已失效，請重新登入後再簽發。');
      } else {
        /* HTTP 상태를 함께 남긴다 — '버튼을 한 번 더'만 보여 주지 않는다 (2026-12-17). */
        const tail = String((d && (d.message || d.error)) || '').slice(0, 80);
        pickleErr = L5('발급에 실패했습니다 (HTTP ' + r.status + ')', 'Issue failed (HTTP ' + r.status + ')', 'Cấp token thất bại (HTTP ' + r.status + ')', '発行に失敗しました (HTTP ' + r.status + ')', '簽發失敗 (HTTP ' + r.status + ')')
          + (tail ? ' — ' + tail : '');
      }
    } catch (e) {
      pickleErr = L5('서버에 닿지 않았습니다. 연결을 확인하고 다시 시도해 주세요.', 'Could not reach the server. Check the connection and retry.', 'Không tới được máy chủ. Kiểm tra kết nối và thử lại.', 'サーバーに届きませんでした。接続を確認して再試行してください。', '無法連到伺服器，請確認連線後再試。');
    }
    pickleBusy = false;
    const ok = !!(pickleGrant && pickleGrant.token);
    renderPickle();
    return ok;
  }

  /* 원클릭 — 누르면 연결 한 줄이 클립보드로. 로그인 전이면 로그인 화면으로 이어진다.
     로그인하고 돌아오면 자동 발급이 돌아 큰 버튼이 바로 「복사」로 바뀐다 (2026-12-17 쇼케이스와 같은 문법). */
  async function pickleOneClick() {
    if (!pickleIsMember()) { location.href = PICKLE_LOGIN_URL; return; }
    const copy = function () { pickleCopy(aidodoConnectLine(pickleGrant && pickleGrant.token), document.querySelector('#kpOneClick')); };
    if (pickleGrant && pickleGrant.token) { copy(); return; }
    if (pickleBusy) return;
    const ok = await pickleIssue(true);
    if (ok) copy();
    else toast(L5('연결을 준비하지 못했습니다. 버튼을 한 번 더 눌러 주세요.', 'Could not get the link ready. Press the button once more.', 'Chưa chuẩn bị được kết nối. Hãy bấm nút thêm một lần.', '接続を準備できませんでした。ボタンをもう一度押してください。', '未能準備連接，請再按一次按鈕。'));
  }

  async function pickleRevoke() {
    if (!pickleGrant || pickleBusy) return;
    pickleBusy = true;
    renderPickle();
    try {
      await pickleFetch(PICKLE_API + '/v1/delegation/tokens/' + encodeURIComponent(pickleGrant.jti || '') + '/revoke', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'kamf-ui: 사용자가 화면에서 폐기' })
      });
    } catch (e) { /* 폐기 요청이 실패해도 이 브라우저에서는 지운다 */ }
    pickleSaveGrant(null);
    pickleRes = null;
    pickleBusy = false;
    toast(L5('토큰을 폐기했습니다. 피클은 더 이상 이 계정으로 실행할 수 없습니다.', 'Token revoked. Pickle can no longer act on this account.', 'Đã thu hồi token. Pickle không còn dùng được tài khoản này.', 'トークンを破棄しました。Pickleはもうこのアカウントで実行できません。', '已廢止權杖。Pickle 不能再以此帳號執行。'));
    renderPickle();
  }

  /* 연동 테스트 — ①MCP 매장 조회(kamf_search_stores) ②예약 권한 판정(/verify). 예약은 만들지 않는다. */
  async function pickleTest() {
    if (pickleBusy) return;
    if (!pickleIsMember()) { renderPickle(); return; }
    pickleBusy = true;
    pickleErr = '';
    pickleRes = null;
    renderPickle();
    const out = { at: Date.now(), ok: false, lines: [], note: '', state: 'ok' };
    try {
      const headers = { 'Content-Type': 'application/json', accept: 'application/json, text/event-stream' };
      if (pickleGrant && pickleGrant.token) headers.Authorization = 'Bearer ' + pickleGrant.token;
      const r = await fetch(PICKLE_MCP, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ jsonrpc: '2.0', id: 'kamf-pickle-test', method: 'tools/call', params: { name: 'kamf_search_stores', arguments: { area: '서울 중구', query: '국밥', limit: 1 } } })
      });
      const d = await r.json().catch(function () { return null; });
      const sc = d && d.result && d.result.structuredContent;
      const st = sc && Array.isArray(sc.stores) ? sc.stores[0] : null;
      if (st) {
        out.lines.push(L5('매장 조회 1건 — ', 'Store lookup — ', 'Tra cứu quán — ', '店舗照会 1件 — ', '店家查詢 1 筆 — ') + (st.name || '') + (st.address ? ' · ' + st.address : ''));
        out.ok = true;
      } else {
        out.lines.push(L5('매장 조회는 응답을 받지 못했습니다.', 'No store result came back.', 'Không nhận được kết quả tra cứu.', '店舗照会の応答がありませんでした。', '未取得店家查詢結果。'));
        out.state = 'err';
      }
      if (pickleGrant && pickleGrant.token) {
        const vr = await fetch(PICKLE_API + '/v1/delegation/verify', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: pickleGrant.token, scope: 'kamf:book', agent_id: 'pickle' })
        });
        const vd = await vr.json().catch(function () { return null; });
        const dec = vd && (vd.decision || vd.error);
        if (dec === 'approval_required' || dec === 'allow') {
          out.lines.push(L5('예약 권한 확인 — 접수 가능, 확정은 매장(사람)만', 'Booking scope — may file a request; the store (a person) confirms', 'Phạm vi đặt chỗ — được tiếp nhận; quán (người) xác nhận', '予約権限 — 受付可、確定は店舗（人）のみ', '訂位權限 — 可受理，確認僅由店家（人）'));
        } else if (vd && vd.ok === false) {
          out.lines.push(L5('예약 권한 확인 — ', 'Booking scope — ', 'Phạm vi đặt chỗ — ', '予約権限 — ', '訂位權限 — ') + (dec || 'denied'));
        }
      } else {
        out.note = L5('토큰 없이 조회만 확인했습니다. 예약·관리는 토큰을 발급해야 열립니다.', 'Lookup checked without a token. Booking and management open once a token is issued.', 'Chỉ kiểm tra tra cứu khi chưa có token. Đặt chỗ và quản lý cần token.', 'トークンなしでは照会のみ確認しました。予約・管理はトークン発行で開きます。', '未持有權杖時僅確認查詢。訂位與管理需簽發權杖後開啟。');
      }
      out.note = out.note || L5('예약은 접수까지만 되고 확정은 매장이 합니다. 결제·계약은 토큰으로도 되지 않습니다.', 'A booking request is filed only; the store confirms. Payment and contracts stay out of reach.', 'Chỉ tiếp nhận yêu cầu; quán xác nhận. Thanh toán, hợp đồng không nằm trong token.', '予約は受付まで、確定は店舗が行います。決済・契約はトークンでもできません。', '僅受理訂位，確認由店家進行。付款與合約無法以權杖執行。');
    } catch (e) {
      out.state = 'err';
      out.lines.push(L5('서버에 닿지 않았습니다. 연결을 확인하고 다시 시도해 주세요.', 'Could not reach the server. Check the connection and retry.', 'Không tới được máy chủ. Kiểm tra kết nối và thử lại.', 'サーバーに届きませんでした。接続を確認して再試行してください。', '無法連到伺服器，請確認連線後再試。'));
    }
    pickleRes = out;
    pickleTested = out.ok;
    pickleBusy = false;
    renderPickle();
    toast(out.ok
      ? L5('✓ 연동 완료 — 캄프 매장을 실제로 조회했습니다.', '✓ Linked — a KAMF store was looked up for real.', '✓ Đã kết nối — đã tra cứu thật một quán KAMF.', '✓ 連携完了 — KAMF店舗を実際に照会しました。', '✓ 連結完成 — 已實際查詢 KAMF 店家。')
      : L5('연동 테스트가 끝나지 않았습니다. 아래 결과를 확인해 주세요.', 'The link test did not finish. See the result below.', 'Kiểm tra kết nối chưa xong. Xem kết quả bên dưới.', '連携テストが完了しませんでした。下の結果をご確認ください。', '連結測試未完成，請查看下方結果。'));
  }

  /* 화면에 붙인 임시 textarea 로 복사 — Android WebView·모바일에서 navigator.clipboard 가
     막히거나 닫힌 접이식 안 요소를 select 해 execCommand 가 실패하던 문제를 피한다 (2026-12-17). */
  function pickleLegacyCopy(text) {
    let ta = null;
    try {
      ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '0';
      ta.style.width = '2em';
      ta.style.height = '2em';
      ta.style.padding = '0';
      ta.style.border = '0';
      ta.style.opacity = '0';
      ta.style.fontSize = '16px';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try { ta.setSelectionRange(0, text.length); } catch (e) {}
      const ok = !!(document.execCommand && document.execCommand('copy'));
      if (ta.parentNode) ta.parentNode.removeChild(ta);
      return ok;
    } catch (e) {
      try { if (ta && ta.parentNode) ta.parentNode.removeChild(ta); } catch (e2) {}
      return false;
    }
  }

  /* 자동 복사가 끝내 막히면 「고급」을 열어 연결 한 줄을 보여 주고 선택해 둔다 — 길게 눌러 복사하면 된다. */
  function pickleRevealLine() {
    try {
      const adv = document.querySelector('#kpAdv');
      if (adv && !adv.open) adv.open = true;
      const el = document.querySelector('#kpTokenVal');
      if (!el) return false;
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
      try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
      try {
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        if (sel) { sel.removeAllRanges(); sel.addRange(range); }
      } catch (e) {}
      try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
      return true;
    } catch (e) { return false; }
  }

  function pickleCopy(text, btn) {
    let settled = false, fbTried = false, timer = 0;
    const done = function (ok) {
      if (settled) return;
      settled = true;
      if (timer) { clearTimeout(timer); timer = 0; }
      if (ok) toast(L5('복사됐어요! 피클 채팅창에 그대로 붙여넣어 주세요', 'Copied! Paste it into your Pickle chat as it is.', 'Đã sao chép! Hãy dán nguyên vào khung chat Pickle.', 'コピーしました！Pickleのチャットにそのまま貼ってください。', '已複製！請原樣貼到 Pickle 對話。'));
      else {
        const revealed = pickleRevealLine();
        toast(revealed
          ? L5('아래 상자에서 길게 눌러 복사해 주세요', 'Long-press the text in the box below to copy it.', 'Hãy nhấn giữ văn bản trong ô bên dưới để sao chép.', '下の枠内の文を長押ししてコピーしてください。', '請長按下方框中的文字進行複製。')
          : L5('복사할 수 없습니다. 길게 눌러 직접 선택해 주세요.', 'Copy is blocked. Long-press and select it yourself.', 'Không sao chép được. Hãy nhấn giữ để tự chọn.', 'コピーできません。長押しして選択してください。', '無法複製，請長按自行選取。'));
      }
      if (btn) {
        /* innerHTML 을 저장해 두었다가 되돌린다 — textContent 로 바꾸면 큰 버튼 안의 🥒 아이콘 span 이 날아간다. */
        if (btn.__kpOrigHtml == null) btn.__kpOrigHtml = btn.innerHTML;
        btn.innerHTML = ok
          ? L5('✓ 복사됨!', '✓ Copied!', '✓ Đã sao chép!', '✓ コピーしました！', '✓ 已複製！')
          : L5('복사 실패 — 직접 복사', 'Copy failed — copy it yourself', 'Sao chép thất bại — hãy tự sao chép', 'コピー失敗 — 手動でコピー', '複製失敗 — 請手動複製');
        btn.classList.toggle('is-copied', !!ok);
        btn.classList.toggle('is-copyfail', !ok);
        if (btn.__kpCopyTimer) clearTimeout(btn.__kpCopyTimer);
        btn.__kpCopyTimer = setTimeout(function () {
          btn.__kpCopyTimer = 0;
          btn.classList.remove('is-copied');
          btn.classList.remove('is-copyfail');
          if (btn.__kpOrigHtml != null) btn.innerHTML = btn.__kpOrigHtml;
        }, 2000);
      }
    };
    const fallback = function () {
      if (settled || fbTried) return;
      fbTried = true;
      if (timer) { clearTimeout(timer); timer = 0; }
      done(pickleLegacyCopy(text));
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        const p = navigator.clipboard.writeText(text);
        if (p && typeof p.then === 'function') {
          timer = setTimeout(fallback, 1200);
          p.then(function () { done(true); }, fallback);
          return;
        }
      }
    } catch (e) {}
    fallback();
  }

  /* 피클 연결 화면 — 쇼케이스와 같은 초간단 문법으로 통일 (2026-12-17).
     · 로그인만 하면 연결 키를 조용히 미리 발급하고, 첫 화면에는 큰 버튼 하나만 둔다.
     · 발급·재발급·폐기·연동 테스트·예문은 접이식(고급) 안쪽으로 숨긴다. */
  function pickleOneClickTx() {
    return L5('피클 연결 한 줄 복사 (붙여넣기만 하세요)', 'Copy the one-line Pickle link (just paste it)', 'Sao chép một dòng kết nối Pickle (chỉ cần dán)', 'Pickle接続の一行をコピー（貼るだけ）', '複製 Pickle 連接一行（貼上即可）');
  }
  function pickleOneClickHint() {
    return L5('한 번 누르면 한 줄이 복사됩니다 — 피클 채팅창에 붙여넣기만 하세요.', 'One press copies the line — paste it into your Pickle chat.', 'Một lần bấm là sao chép — hãy dán vào khung chat Pickle.', '一度押すと一行がコピーされます — Pickleのチャットに貼るだけ。', '按一次即複製一行 — 貼到 Pickle 對話即可。');
  }
  function pickleLoginCta() {
    return L5('로그인하고 1초 만에 피클 연결하기', 'Sign in and connect Pickle in a second', 'Đăng nhập và kết nối Pickle trong 1 giây', 'ログインして1秒でPickleをつなぐ', '登入並在 1 秒內連接 Pickle');
  }
  function pickleLoginHint() {
    return L5('누르면 로그인 화면으로 넘어갑니다 — 돌아오면 연결 한 줄이 바로 준비됩니다.', 'This takes you to the sign-in page — come back and the line is ready.', 'Sẽ mở trang đăng nhập — quay lại là dòng kết nối sẵn sàng.', 'ログイン画面に移ります — 戻ると接続一行が準備されています。', '將前往登入頁 — 回來後連接一行即已備好。');
  }

  function pickleHtml() {
    const mem = pickleIsMember();
    const email = (pickleSess && pickleSess.email) || '';
    const has = !!(pickleGrant && pickleGrant.token);
    const heroLead = mem
      ? L5('대화에서 “캄프에서 ○○ 매장 예약해 줘” 한마디면 피클이 내 계정으로 매장을 조회하고 예약을 접수합니다.', 'Say “book ○○ on KAMF” in the chat — Pickle looks up the store and files the request on my account.', 'Nói “đặt bàn ○○ trên KAMF” — Pickle tra cứu quán và gửi yêu cầu bằng tài khoản của tôi.', 'チャットで「KAMFで○○を予約して」と言えば、Pickleが自分のアカウントで店舗を照会し予約を受け付けます。', '在對話中說「在 KAMF 幫我訂○○」，Pickle 就會用我的帳號查詢店家並受理訂位。')
      : L5('내 AI 비서가 캄프 매장을 직접 조회하고 예약을 접수합니다. 사람은 확정만 합니다.', 'My assistant reads KAMF stores and files booking requests itself. A person only confirms.', 'Trợ lý của tôi tự tra cứu quán KAMF và gửi yêu cầu đặt chỗ. Người chỉ xác nhận.', '自分のAI秘書がKAMF店舗を直接照会し、予約を受け付けます。確定は人が行います。', '我的 AI 助理直接查詢 KAMF 店家並受理訂位，確認由人來做。');

    let html = '<section class="kp-hero">' +
        '<div class="kp-top">' +
          '<span class="kp-av" aria-hidden="true">🥒</span>' +
          '<span class="kp-name"><b>피클 <span>Pickle</span></b>' +
            '<span>' + heroLead + '</span></span>' +
          '<span class="kp-badge">' + L5('기본 연동', 'Built-in', 'Mặc định', '標準連携', '預設連結') + '</span>' +
        '</div>' +
        '<div class="kp-connect">' +
          '<p class="kp-state" id="kpState" data-state="' + pickleStateKind() + '"><i class="kp-dot" aria-hidden="true"></i><span>' + esc(pickleStateTx()) + '</span></p>' +
          '<p class="kp-acct">' + (mem
            ? (email
              ? L5('캄프 통합회원 ', 'KAMF member ', 'Thành viên KAMF ', 'KAMF統合会員 ', 'KAMF 整合會員 ') + '<b>' + esc(email) + '</b>'
              : L5('캄프 통합회원 세션으로 연결됩니다.', 'Connected through your KAMF session.', 'Kết nối qua phiên KAMF của bạn.', 'KAMF統合会員セッションで接続します。', '透過 KAMF 整合會員工作階段連結。'))
            : '') + '</p>' +
          '<button type="button" class="kp-big" id="kpOneClick" data-pickle-oneclick data-state="' + (mem ? 'copy' : 'login') + '"' + (mem && pickleBusy && !has ? ' disabled' : '') + '>' +
            '<span class="kp-big-ic" aria-hidden="true">🥒</span>' +
            '<span>' + esc(mem ? pickleOneClickTx() : pickleLoginCta()) + '</span>' +
          '</button>' +
          '<p class="kp-hint">' + esc(mem ? pickleOneClickHint() : pickleLoginHint()) + '</p>' +
          (pickleErr ? '<p class="kp-hint" style="color:#B4451F">' + esc(pickleErr) + '</p>' : '') +
        '</div>';

    if (!mem) {
      html += '<button type="button" class="kp-btn2" data-pickle-cs>' + L5('로그인이 안 되면 AI 상담으로 문의', 'Cannot sign in? Ask AI support', 'Không đăng nhập được? Hỏi tư vấn AI', 'ログインできない場合はAI相談へ', '無法登入？詢問 AI 客服') + '</button>' +
        '<p class="kp-hint">' + L5('비밀번호는 캄프가 보관하지 않습니다. 로그인은 cloud.aidodo.kr 에서 한 번만 합니다.', 'KAMF never stores your password. You sign in once at cloud.aidodo.kr.', 'KAMF không lưu mật khẩu. Bạn đăng nhập một lần tại cloud.aidodo.kr.', 'パスワードはKAMFが保管しません。ログインは cloud.aidodo.kr で一度だけです。', 'KAMF 不保存密碼，只需在 cloud.aidodo.kr 登入一次。') + '</p>' +
        '</section>' + pickleOthersHtml();
      return html;
    }

    /* 고급 — 키 재발급·폐기만 이 안쪽에 남긴다. 첫 화면은 큰 버튼 하나뿐이다. */
    html += '<details class="kp-more kp-adv" id="kpAdv">' +
        '<summary>' + L5('고급 — 연결 키 재발급 · 폐기', 'Advanced — reissue or revoke the key', 'Nâng cao — cấp lại hoặc thu hồi khoá', '詳細 — 接続キーの再発行・破棄', '進階 — 重新簽發或廢止連接密鑰') + '</summary>' +
        '<div class="kp-token">' +
          '<p class="kp-token-h">' + L5('연결 한 줄 — 복사해서 피클에 붙여넣기', 'One-line connect — copy and paste into Pickle', 'Một dòng kết nối — sao chép rồi dán vào Pickle', '接続一行 — コピーしてPickleに貼り付け', '連接一行 — 複製後貼到 Pickle') + '</p>' +
          '<code class="kp-token-v" id="kpTokenVal">' + esc(has ? aidodoConnectLine(pickleGrant.token) : L5('로그인하면 연결 키를 발급해 이 한 줄에 넣어 드립니다.', 'Sign in and the connect key is placed in this line.', 'Đăng nhập để cấp khoá và đưa vào dòng này.', 'ログインすると接続キーがこの一行に入ります。', '登入後會將連接密鑰放入這一行。')) + '</code>' +
          '<div class="kp-token-acts">' +
            (has ? '<button type="button" class="kp-copy" data-pickle-copy>' + L5('연결 한 줄 복사', 'Copy the one line', 'Sao chép dòng kết nối', '接続一行をコピー', '複製連接一行') + '</button>' : '') +
            '<button type="button" class="kp-ghost" data-pickle-again' + (pickleBusy ? ' disabled' : '') + '>' + L5(has ? '다시 발급' : '연결 키 발급', has ? 'Issue again' : 'Issue the key', has ? 'Cấp lại' : 'Cấp khoá', has ? '再発行' : '接続キーを発行', has ? '重新簽發' : '簽發連接密鑰') + '</button>' +
            (has ? '<button type="button" class="kp-ghost" data-pickle-revoke' + (pickleBusy ? ' disabled' : '') + '>' + L5('폐기', 'Revoke', 'Thu hồi', '破棄', '廢止') + '</button>' : '') +
          '</div>' +
          '<p class="kp-hint">' + L5('만료 없는 키 하나로 AIDODO 전 사이트(캄프·쇼케이스·PRO·B2B·BPO·영업)가 연결됩니다. 결제·계약은 이 키로도 되지 않습니다.', 'One key that never expires connects every AIDODO site (KAMF, Showcase, PRO, B2B, BPO, sales). Payment and contracts are never in this key.', 'Một khoá không hết hạn kết nối mọi site AIDODO (KAMF, Showcase, PRO, B2B, BPO, bán hàng). Thanh toán, hợp đồng không nằm trong khoá này.', '失効しないキー1つでAIDODO全サイト（KAMF・Showcase・PRO・B2B・BPO・営業）がつながります。決済・契約はこのキーでもできません。', '一把永不过期的密钥连接 AIDODO 全部站点（KAMF、Showcase、PRO、B2B、BPO、销售）。付款与合约不在此密钥内。') + '</p>' +
        '</div>' +
      '</details>';

    /* 이렇게 말해 보기 · 연동 테스트 — 첫 화면을 가리지 않도록 접어 둔다. */
    html += '<details class="kp-more kp-try">' +
        '<summary>' + L5('이렇게 말해 보기 · 연동 테스트', 'Try saying this · link test', 'Hãy nói như sau · kiểm tra kết nối', 'こう話しかけてみる · 連携テスト', '可以這樣說 · 連結測試') + '</summary>' +
        '<b class="kp-ex-h">' + L5('이렇게 말해 보세요', 'Try saying this', 'Hãy nói như sau', 'こう話しかけてみてください', '可以這樣說') + '</b>' +
        '<div class="kp-ex">' +
          '<button type="button" class="kp-chip" data-pickle-say="' + esc(L5('“캄프에서 지금 영업 중인 국밥집 예약해 줘”', '“Book a gukbap place open now on KAMF”', '“Đặt bàn quán gukbap đang mở trên KAMF”', '「KAMFで今営業中のクッパ店を予約して」', '「在 KAMF 幫我訂現在營業中的湯飯店」')) + '"><span aria-hidden="true">💬</span><span>' + L5('“캄프에서 지금 영업 중인 국밥집 예약해 줘”', '“Book a gukbap place open now on KAMF”', '“Đặt bàn quán gukbap đang mở trên KAMF”', '「KAMFで今営業中のクッパ店を予約して」', '「在 KAMF 幫我訂現在營業中的湯飯店」') + '</span></button>' +
          '<button type="button" class="kp-chip" data-pickle-say="' + esc(L5('“캄프에서 지금 영업 중인 고기집 메뉴랑 영업시간 알려 줘”', '“Tell me the menu and hours of a BBQ place open now on KAMF”', '“Cho tôi thực đơn và giờ mở của quán thịt nướng đang mở trên KAMF”', '「KAMFで今営業中の焼肉店のメニューと営業時間を教えて」', '「告訴我 KAMF 上現在營業中的烤肉店菜單與營業時間」')) + '"><span aria-hidden="true">💬</span><span>' + L5('“캄프에서 지금 영업 중인 고기집 메뉴랑 영업시간 알려 줘”', '“Tell me the menu and hours of a BBQ place open now on KAMF”', '“Cho tôi thực đơn và giờ mở của quán thịt nướng đang mở trên KAMF”', '「KAMFで今営業中の焼肉店のメニューと営業時間を教えて」', '「告訴我 KAMF 上現在營業中的烤肉店菜單與營業時間」') + '</span></button>' +
          '<button type="button" class="kp-chip" data-pickle-say="' + esc(L5('“캄프에 내 매장 홍보 문구 초안 올려 줘”', '“Save a promo draft for my store on KAMF”', '“Lưu bản nháp quảng bá cho quán của tôi trên KAMF”', '「KAMFに自店の販促文の下書きを上げて」', '「在 KAMF 幫我放上店家宣傳文案草稿」')) + '"><span aria-hidden="true">💬</span><span>' + L5('“캄프에 내 매장 홍보 문구 초안 올려 줘”', '“Save a promo draft for my store on KAMF”', '“Lưu bản nháp quảng bá cho quán của tôi trên KAMF”', '「KAMFに自店の販促文の下書きを上げて」', '「在 KAMF 幫我放上店家宣傳文案草稿」') + '</span></button>' +
        '</div>' +
        '<button type="button" class="kp-btn2" data-pickle-test' + (pickleBusy ? ' disabled' : '') + ' style="margin-top:11px">' +
          (pickleBusy
            ? L5('확인 중…', 'Checking…', 'Đang kiểm tra…', '確認中…', '確認中…')
            : L5('피클 연동 테스트 · 매장 조회 1건', 'Test the link · look up one store', 'Kiểm tra kết nối · tra cứu 1 quán', '連携テスト・店舗照会1件', '連結測試 · 查詢 1 家店家')) +
        '</button>' +
        '<p class="kp-hint">' + L5('누르면 캄프 매장을 실제로 1건 조회하고 예약 권한을 확인합니다. 예약을 만들지는 않습니다.', 'Press to look up one real KAMF store and check the booking scope. It does not create a booking.', 'Nhấn để tra cứu thật một quán KAMF và kiểm tra phạm vi đặt chỗ. Không tạo đơn đặt chỗ.', '押すとKAMF店舗を実際に1件照会し、予約権限を確認します。予約は作りません。', '按下會實際查詢 1 家 KAMF 店家並確認訂位權限，不會建立訂位。') + '</p>' +
        (pickleRes ? '<div class="kp-res" role="status" aria-live="polite" data-state="' + (pickleRes.state === 'err' ? 'err' : 'ok') + '">' +
          '<div class="kp-res-h"><span aria-hidden="true">' + (pickleRes.state === 'err' ? '!' : '✓') + '</span><span>' + (pickleRes.state === 'err'
            ? L5('연동 확인 실패', 'Link check failed', 'Kiểm tra kết nối thất bại', '連携確認に失敗', '連結確認失敗')
            : L5('연동 완료', 'Linked', 'Đã kết nối', '連携完了', '連結完成')) + '</span>' +
            '<time datetime="' + esc(new Date(pickleRes.at).toISOString()) + '">' + esc(pickleDate(new Date(pickleRes.at).toISOString(), lang).split(' ').pop() || '') + '</time></div>' +
          '<ul class="kp-res-list">' + pickleRes.lines.map(function (l) { return '<li><i aria-hidden="true">·</i><span>' + esc(l) + '</span></li>'; }).join('') + '</ul>' +
          (pickleRes.note ? '<p class="kp-res-n">' + esc(pickleRes.note) + '</p>' : '') +
        '</div>' : '') +
      '</details>';

    html += '</section>' + pickleOthersHtml();
    return html;
  }

  function pickleOthersHtml() {
    return '<section class="kp-others">' +
        '<p class="kp-others-h"><b>' + L5('함께 쓰는 AI', 'Other assistants', 'Trợ lý khác', '他のAI', '其他 AI 助理') + '</b><span class="kp-others-list">Meta Muse · ChatGPT · Claude · Gemini</span></p>' +
        '<p class="kp-others-note">' + L5('같은 한 줄을 그대로 붙여넣으면 됩니다 — MCP https://api.aidodo.kr/mcp', 'Paste the same one line — MCP https://api.aidodo.kr/mcp', 'Dán cùng một dòng — MCP https://api.aidodo.kr/mcp', '同じ一行を貼るだけ — MCP https://api.aidodo.kr/mcp', '貼上同一行即可 — MCP https://api.aidodo.kr/mcp') + '</p>' +
      '</section>';
  }

  /* ══════════════════════════════════════════════════════════
     내 피클·AI 비서에 캄프 연결 — 초간단 1줄 (2026-12-16 통일)
     다른 사람의 피클(예: 단테)·ChatGPT·Claude가 이 한 줄만 읽고 바로 붙는다.
     · 사이트 제한 없이 금고에 저장하고 MCP로 호출하라고 한 줄에 적는다.
     · 매장 검색·문의는 키 없이도 되고, 내 계정 기능만 연결 키(dt_)가 필요하다.
     ══════════════════════════════════════════════════════════ */
  function handoffText() {
    return aidodoConnectLine(pickleGrant && pickleGrant.token);
  }

  function renderHandoff() {
    const body = document.querySelector('#handoffBody');
    const lead = document.querySelector('#handoffLead');
    const ttl = document.querySelector('#handoffTitle');
    if (!body) return;
    if (ttl) ttl.textContent = L5('내 피클·AI 비서에 캄프 연결', 'Connect KAMF to my Pickle / AI assistant', 'Kết nối KAMF với Pickle / trợ lý AI', '自分のPickle・AI秘書にKAMFを接続', '讓我的 Pickle・AI 助理連接 KAMF');
    if (lead) lead.textContent = L5('아래 한 줄을 복사해 피클·ChatGPT·Claude 대화에 붙여넣으면 끝. 연결 키가 있으면 함께 들어갑니다.', 'Copy the one line below into Pickle, ChatGPT or Claude — done. Your connect key is included when you have one.', 'Sao chép một dòng dưới đây và dán vào Pickle, ChatGPT hay Claude — xong. Có khoá kết nối thì sẽ đi kèm.', '下の一行をコピーしてPickle・ChatGPT・Claudeのチャットに貼るだけ。接続キーがあれば一緒に入ります。', '複製下面這一行貼到 Pickle、ChatGPT 或 Claude 對話就完成。有連接密鑰會一併放入。');
    const text = handoffText();
    body.innerHTML = '' +
      '<div class="ho-copy">' +
        '<button type="button" class="kp-btn" data-handoff-copy="1">' + L5('연결 한 줄 복사', 'Copy the one line', 'Sao chép dòng kết nối', '接続一行をコピー', '複製連接一行') + '</button>' +
        '<span class="ho-state" id="hoState" role="status" aria-live="polite"></span>' +
      '</div>' +
      '<pre class="ho-pre" id="hoPre">' + esc(text) + '</pre>' +
      '<div class="ho-acts">' +
        '<button type="button" class="kp-btn2" data-handoff-pickle="1">' + L5('만료 없는 연결 키 발급 · 전 사이트 통합', 'Issue a non-expiring connect key · all sites', 'Cấp khoá kết nối không hết hạn · mọi site', '失効しない接続キーを発行 · 全サイト', '簽發永不過期連接密鑰 · 全站點') + '</button>' +
        '<a class="kp-ghost" href="https://kamf.aidodo.kr/llms.txt" target="_blank" rel="noopener">llms.txt ↗</a>' +
        '<a class="kp-ghost" href="https://api.aidodo.kr/mcp" target="_blank" rel="noopener">MCP ↗</a>' +
      '</div>' +
      '<p class="kp-hint">' + L5('키 없이도 매장 검색·문의는 바로 됩니다. 연결 키 하나로 AIDODO 전 사이트가 열리고, 결제·계약은 이 키로도 되지 않습니다.', 'Store search and inquiries work without a key. One connect key opens every AIDODO site; payment and contracts are never in this key.', 'Không cần khoá vẫn tìm quán và hỏi đáp được. Một khoá kết nối mở mọi site AIDODO; thanh toán, hợp đồng không nằm trong khoá.', 'キーなしでも店舗検索・問い合わせはすぐ使えます。接続キー1つでAIDODO全サイトが開きます。決済・契約はこのキーでもできません。', '沒有密鑰也能直接搜尋店家、詢問。一把連接密鑰即可開啟 AIDODO 全部站點；付款與合約不在此密鑰內。') + '</p>';
  }

  function handoffCopy(btn) {
    const text = handoffText();
    const st = document.querySelector('#hoState');
    const done = function (ok) {
      if (st) st.textContent = ok
        ? L5('복사했습니다 — 피클·ChatGPT 대화에 붙여넣으세요.', 'Copied — paste it into the Pickle or ChatGPT chat.', 'Đã sao chép — dán vào chat Pickle hoặc ChatGPT.', 'コピーしました — Pickle・ChatGPTのチャットに貼ってください。', '已複製 — 貼到 Pickle 或 ChatGPT 對話。')
        : L5('복사하지 못했습니다 — 아래 안내문을 길게 눌러 직접 선택해 주세요.', 'Copy failed — long-press the briefing below and select it.', 'Sao chép thất bại — nhấn giữ bản hướng dẫn bên dưới để chọn.', 'コピーできません — 下の案内文を長押しして選択してください。', '無法複製 — 請長按下方說明自行選取。');
      if (btn) {
        const old = btn.getAttribute('data-ho-tx') || btn.textContent;
        btn.setAttribute('data-ho-tx', old);
        btn.textContent = ok ? L5('복사됨 ✓', 'Copied ✓', 'Đã sao chép ✓', 'コピー済 ✓', '已複製 ✓') : old;
        setTimeout(function () { btn.textContent = btn.getAttribute('data-ho-tx') || old; }, 1800);
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(pickleLegacyCopy(text)); });
    } else {
      done(pickleLegacyCopy(text));
    }
  }

  /* 히어로 버튼 — 누르면 바로 복사하고, 무엇이 복사됐는지 모달로 보여 준다. */
  function openHandoff() {
    closeDrawer();
    closePlaceDrawer();
    renderHandoff();
    openModal('handoffModal');
    /* 로그인한 회원인데 아직 키가 없으면, 복사하기 전에 키를 먼저 준비한다 —
       피클 연결 화면과 같은 규칙(로그인 = 키 자동). 2026-12-17 */
    if (pickleIsMember() && !(pickleGrant && pickleGrant.token) && !pickleBusy) {
      pickleIssue(true).then(function (ok) {
        if (ok) renderHandoff();
        handoffCopy(document.querySelector('[data-handoff-copy]'));
      });
      return;
    }
    const btn = document.querySelector('[data-handoff-copy]');
    handoffCopy(btn);
  }

  function renderPickle() {
    const body = document.querySelector('#pickleBody');
    const lead = document.querySelector('#pickleLead');
    const ttl = document.querySelector('#pickleTitle');
    if (!body) return;
    if (ttl) ttl.textContent = L5('피클 연동 · 내 AI 비서 연결', 'Pickle link · connect my AI assistant', 'Kết nối Pickle · trợ lý AI của tôi', 'Pickle連携・自分のAI秘書を接続', 'Pickle 連結 · 連接我的 AI 助理');
    if (lead) lead.textContent = L5('로그인만 하면 연결 키가 저절로 준비됩니다 — 버튼 하나로 한 줄을 복사해 피클에 붙여넣기만 하세요.', 'Signing in gets the key ready by itself — one button copies the line into your Pickle.', 'Chỉ cần đăng nhập là khoá đã sẵn sàng — một nút sao chép dòng vào Pickle.', 'ログインすれば接続キーが自動で準備されます — ボタン1つで一行をコピーし、Pickleに貼るだけ。', '只要登入，連接密鑰會自動備好 — 一個按鈕複製一行貼到 Pickle。');
    /* 다시 그릴 때마다 접이식이 닫히지 않게 — 열려 있던 것은 연 상태로 두고,
       연동 테스트 결과가 있으면 「이렇게 말해 보기 · 연동 테스트」를 펴서 결과를 바로 보여 준다. */
    const advEl = document.querySelector('#kpAdv');
    const tryEl = document.querySelector('.kp-try');
    const advOpen = !!(advEl && advEl.open);
    const tryOpen = !!(tryEl && tryEl.open);
    body.innerHTML = pickleHtml();
    const a2 = document.querySelector('#kpAdv'); if (a2 && advOpen) a2.open = true;
    const t2 = document.querySelector('.kp-try'); if (t2 && (tryOpen || pickleRes)) t2.open = true;
  }

  async function openPickle() {
    closePlaceDrawer();
    closeDrawer();
    renderPickle();
    openModal('pickleModal');
    await pickleSessionRead();
    renderPickle();
    /* 로그인돼 있으면 키를 조용히 미리 발급한다 — 사용자가 「발급」을 누를 일이 없다 (2026-12-17). */
    pickleAutoIssue();
  }

  /* 서랍(☰) 안 「피클 연동」 — 손님·사장님 두 서랍에서 같은 시트를 연다. */
  function pickleDrawerRow() {
    const sub = pickleSessState === 'member'
      ? L5('로그인됨 · 연결 한 줄 복사 · 전 사이트 통합', 'Signed in · copy one line · all sites', 'Đã đăng nhập · sao chép một dòng · mọi site', 'ログイン済・接続一行をコピー・全サイト', '已登入 · 複製連接一行 · 全站點')
      : L5('로그인 → 연결 키 발급 → 한 줄만 복사', 'Sign in → issue key → copy one line', 'Đăng nhập → cấp khoá → sao chép một dòng', 'ログイン → 接続キー発行 → 一行コピー', '登入 → 簽發密鑰 → 複製一行');
    return '<button type="button" class="dw-item is-pickle" data-pickle-open>' +
      '<span class="dw-emo" aria-hidden="true">🥒</span>' +
      '<span class="dw-txt"><b>' + L5('AI 비서(피클) 연결하기', 'Connect my AI assistant (Pickle)', 'Kết nối trợ lý AI (Pickle)', 'AI秘書（Pickle）を接続', '連接 AI 助理（Pickle）') + '</b><em>' + sub + '</em></span></button>';
  }


  /* ══════════════════════════════════════════════════════════
     이용 안내 · AI 상담 (2026-12-14)
     첫 화면에 두었던 설명(정문 3단·광고 없음·AI 비서 연결법)을 이 패널로 옮겼다.
     궁금한 점은 여기서 바로 답하고, 패널 밖의 질문은 기존 AI 상담(cs.aidodo.kr 위젯)으로 넘긴다.
     답은 이 사이트에서 확인된 사실만 쓴다 — 광고 없음·등록비 0원·순위 미보장.
     ══════════════════════════════════════════════════════════ */
  const HELP_FAQ = [
    {
      id: 'use',
      chip: ['KAMF 사용법', 'How KAMF works', 'Cách dùng KAMF', 'KAMFの使い方', 'KAMF 使用方法'],
      kw: ['사용', '쓰', '찾', '검색', '메뉴', 'how', 'use', 'search', 'find', 'cách', 'tìm', '使い', '探', '使用', '搜'],
      a: [
        '검색창에 매장명·지역·업종을 넣거나 “지금 영업 중인 고기집”처럼 문장으로 물어보세요. 지도 핀을 누르면 메뉴·영업시간·예약·AI 매장 매니저가 바로 열립니다.',
        'Type a store name, area or category — or ask in a sentence such as “a BBQ place open now”. Tap a map pin to open the menu, opening hours, booking and the store AI manager.',
        'Nhập tên quán, khu vực, ngành — hoặc hỏi cả câu như “quán thịt nướng đang mở”. Nhấn ghim trên bản đồ để mở thực đơn, giờ mở, đặt chỗ và trợ lý AI của quán.',
        '店名・地域・業種を入れるか、「今営業中の焼肉店」のように文章で聞いてください。地図のピンを押すと、メニュー・営業時間・予約・店舗AIマネージャーが開きます。',
        '在搜尋框輸入店名、地區、業別，或用「現在營業中的烤肉店」這樣的句子詢問。點地圖圖釘即可開啟菜單、營業時間、訂位與店家 AI 經理。'
      ]
    },
    {
      id: 'ai',
      chip: ['AI 비서 연결', 'Connect my AI assistant', 'Kết nối trợ lý AI', 'AI秘書の接続', '連接 AI 助理'],
      kw: ['ai', '비서', '피클', 'chatgpt', '제미나이', 'gemini', 'gpt', '연결', 'assistant', 'pickle', 'trợ lý', '秘書', '助理', '연동'],
      a: [
        '내 AI 비서(피클·ChatGPT 등)에게 “KAMF에서 ○○ 매장 예약해 줘”라고 말만 하세요. 가게 AI가 메뉴·영업시간·예약을 직접 확인해 답합니다. 상단의 「피클 연동」 또는 서랍의 「AI 비서(피클) 연결하기」에서 연결 키를 발급받을 수 있습니다.',
        'Just tell your assistant (Pickle, ChatGPT and so on) “book me a table at ○○ on KAMF”. The store AI checks the menu, hours and booking itself. Issue a connect key from “Pickle link” at the top or “Connect my AI assistant (Pickle)” in the menu.',
        'Chỉ cần nói với trợ lý (Pickle, ChatGPT…) “đặt bàn ○○ trên KAMF”. AI của quán tự kiểm tra thực đơn, giờ mở và đặt chỗ. Cấp khoá kết nối ở “Kết nối Pickle” trên đầu trang hoặc “Kết nối trợ lý AI (Pickle)” trong menu.',
        '自分のAI秘書（Pickle・ChatGPTなど）に「KAMFで○○を予約して」と言うだけ。店舗AIがメニュー・営業時間・予約を直接確認して答えます。接続キーは画面上の「Pickle連携」またはメニューの「AI秘書（Pickle）を接続」から発行できます。',
        '只要告訴您的助理（Pickle、ChatGPT 等）「在 KAMF 幫我訂○○」，店家 AI 會自行確認菜單、營業時間與訂位。連接密鑰可在上方的「Pickle 連結」或選單的「連接 AI 助理（Pickle）」簽發。'
      ]
    },
    {
      id: 'owner',
      chip: ['사장님 등록·요금', 'Owner sign-up · pricing', 'Đăng ký chủ quán · giá', 'オーナー登録・料金', '老闆登錄 · 費用'],
      kw: ['사장', '등록', '무료', '가입', '오너', 'owner', 'register', 'free', 'sign', 'chủ quán', 'đăng ký', 'miễn phí', 'オーナー', '登録', '無料', '老闆', '登錄', '免費'],
      a: [
        '로그인 전에도 매장 기본 정보(상호·주소·전화·영업시간)는 공개 정보 그대로 AI 검색에 읽힐 수 있습니다. 사장님이 로그인해 무료로 시작하면 예약·손님 질문지·AI 응대가 활성화됩니다. 요금은 기본 캄프 무료(매장 등록·지도 목록·등록비 0원, 5개국어 기본 AI 응대, 사장님 AI 매니저)이고 결제·카드 등록이 없습니다. 카메라·시선 센서와 음악 리모컨 기본 연결도 무료(시범 준비 중)이며, 원가가 드는 추가 기능만 실제로 켤 때 기능별 가격을 먼저 표시합니다. 노출 순위는 각 AI가 정하며 KAMF는 보장하지 않습니다.',
        'Even before signing in, public store basics (name, address, phone, hours) can be read by AI search. Once the owner signs in and starts free, booking, guest questions and AI replies are activated. Basic KAMF is free (store registration and map listing, ₩0 setup fee, basic AI response in 5 languages, owner AI manager) with no payment or card. The camera/gaze sensor and music remote basic connection are also free (pilot in preparation); only cost-bearing add-ons show a per-feature price before you turn them on. Ranking is decided by each AI; KAMF does not guarantee it.',
        'Trước khi đăng nhập, thông tin cơ bản công khai của quán (tên, địa chỉ, điện thoại, giờ mở cửa) vẫn có thể được AI tìm kiếm đọc. Khi chủ quán đăng nhập và bắt đầu miễn phí, đặt chỗ · câu hỏi cho khách · AI trả lời sẽ được bật. KAMF cơ bản miễn phí (đăng ký quán và niêm yết bản đồ, phí đăng ký 0 KRW, AI trả lời cơ bản 5 ngôn ngữ, trợ lý AI chủ quán), không thanh toán, không cần thẻ. Camera/cảm biến ánh nhìn và kết nối cơ bản điều khiển nhạc cũng miễn phí (đang chuẩn bị thí điểm); chỉ tính năng thêm có chi phí mới hiện giá từng tính năng trước khi bật. Thứ hạng do từng AI quyết định, KAMF không bảo đảm.',
        'ログイン前でも店舗の基本情報（店名・住所・電話・営業時間）は公開情報としてAI検索に読まれ得ます。オーナーがログインして無料開始すると、予約・お客様への質問・AI応答が有効になります。基本KAMFは無料（店舗登録・地図掲載・登録料0円、5言語の基本AI応答、オーナーAIマネージャー）で、決済・カード登録はありません。カメラ・視線センサーと音楽リモコンの基本接続も無料（試験準備中）で、原価のかかる追加機能だけ実際に有効にするとき機能別の価格を先に表示します。表示順位は各AIが決め、KAMFは保証しません。',
        '登入前，店家的公開基本資訊（店名、地址、電話、營業時間）仍可能被 AI 搜尋讀取。老闆登入並免費開始後，預約、客人問題與 AI 應對才會啟用。基本 KAMF 免費（店家登錄與地圖列示、登錄費 0 元、五種語言基本 AI 應對、老闆 AI 管理者），不需付款或綁卡。相機・視線感測器與音樂遙控基本連接也免費（試辦準備中），只有耗費成本的加值功能會在開啟前先顯示各功能價格。曝光順序由各 AI 決定，KAMF 不保證。'
      ],
      act: 'login'
    },
    {
      id: 'ads',
      chip: ['광고·비용', 'Ads and cost', 'Quảng cáo · chi phí', '広告・費用', '廣告與費用'],
      kw: ['광고', '비용', '가격', '돈', '유료', 'ad', 'ads', 'cost', 'price', 'quảng cáo', 'chi phí', 'giá', '広告', '費用', '料金', '廣告', '費用'],
      a: [
        '손님은 무료로 씁니다. KAMF는 광고비를 받고 순위를 올려 주는 곳이 아니라, 가게 정보를 AI가 읽고 확인할 수 있는 형태로 갖추는 일을 합니다. 광고비 없이도 읽히는 구조입니다.',
        'It is free for guests. KAMF does not sell ranking — it makes the shop’s information readable and checkable by AI. The point is to be read without paying for ads.',
        'Khách dùng miễn phí. KAMF không bán thứ hạng — KAMF làm cho thông tin quán đọc được và kiểm chứng được bởi AI, không cần trả tiền quảng cáo.',
        'お客様は無料です。KAMFは広告費で順位を上げる場所ではなく、店舗情報をAIが読める形に整える仕事をします。広告費なしでも読まれる構造です。',
        '客人免費使用。KAMF 不是收廣告費提高排名的地方，而是把店家資訊整理成 AI 能讀取、能核對的形式，不用廣告費也讀得到。'
      ]
    },
    {
      id: 'map',
      chip: ['지도·지역', 'Map and area', 'Bản đồ · khu vực', '地図・地域', '地圖與地區'],
      kw: ['지도', '지역', '위치', '내 주변', 'map', 'area', 'location', 'near', 'bản đồ', 'khu vực', '地図', '地域', '地圖', '地區'],
      a: [
        '시·도 → 시·군·구로 전국 256곳과 해외 95개 도시를 옮겨 다닐 수 있습니다. [내 주변]을 누르면 지금 계신 곳에서 가장 가까운 지역으로 지도가 이동합니다.',
        'Use province → district to move across 256 Korean districts and 95 cities abroad. Press [Near me] and the map moves to the closest area to where you are.',
        'Dùng tỉnh → quận/huyện để đi khắp 256 quận/huyện Hàn Quốc và 95 thành phố nước ngoài. Nhấn [Quanh đây] để bản đồ chuyển tới khu vực gần bạn nhất.',
        '市・道→市区郡で韓国256か所と海外95都市を移動できます。［近く］を押すと、今いる場所に一番近い地域へ地図が移ります。',
        '用市·道 → 市郡區可切換韓國 256 處與海外 95 城市。按［附近］地圖會移到離您最近的地區。'
      ]
    }
  ];

  let helpTopic = 'use';

  function helpTopicById(id) {
    return HELP_FAQ.filter(function (f) { return f.id === id; })[0] || HELP_FAQ[0];
  }

  /* 자유 입력 — 위 항목의 낱말과 맞으면 그 답을, 아니면 AI 상담원에게 넘긴다. */
  function helpMatch(text) {
    const q = String(text || '').toLowerCase();
    if (!q.trim()) return null;
    let best = null;
    HELP_FAQ.forEach(function (f) {
      const hit = f.kw.some(function (k) { return q.indexOf(k) >= 0; });
      if (hit && !best) best = f;
    });
    return best;
  }

  function openCsChat(question) {
    const q = question || '';
    try {
      if (window.AIDODOCS && typeof window.AIDODOCS.open === 'function') {
        window.AIDODOCS.open();
        if (q && typeof window.AIDODOCS.ask === 'function') setTimeout(function () { window.AIDODOCS.ask(q); }, 260);
        return true;
      }
    } catch (e) {}
    return false;
  }

  function renderHelp() {
    const ttl = document.querySelector('#helpTitle');
    const lead = document.querySelector('#helpLead');
    const body = document.querySelector('#helpBody');
    if (!body) return;
    if (ttl) ttl.textContent = L5('이용 안내 · AI 상담', 'How to use it · AI support', 'Hướng dẫn · tư vấn AI', 'ご利用案内・AI相談', '使用說明 · AI 諮詢');
    if (lead) lead.textContent = L5('사용법·AI 비서 연결·무료 등록을 바로 답합니다', 'How to use it, connecting your AI assistant, free owner sign-up', 'Cách dùng, kết nối trợ lý AI, đăng ký miễn phí', '使い方・AI秘書の接続・無料登録をすぐ案内します', '使用方式、AI 助理連接、免費登錄，立即回答');
    const cur = helpTopicById(helpTopic);
    body.innerHTML = '' +
      '<div class="help-q" role="group" aria-label="' + L5('자주 묻는 질문', 'Common questions', 'Câu hỏi thường gặp', 'よくある質問', '常見問題') + '">' +
        HELP_FAQ.map(function (f) {
          return '<button type="button" class="help-chip' + (f.id === cur.id ? ' is-on' : '') + '" data-help-q="' + f.id + '">' + esc(T(f.chip)) + '</button>';
        }).join('') +
      '</div>' +
      '<div class="help-ans" id="helpAns">' + esc(T(cur.a)) + '</div>' +
      '<div class="help-act">' +
        (cur.act === 'aitalk' ? '<button type="button" class="pl-btn p" data-aitalk="' + esc(plStore) + '">' + L5('내 AI 비서와 대화', 'Talk with my AI assistant', 'Trò chuyện với trợ lý AI', '自分のAI秘書と話す', '與我的 AI 助理對話') + ' →</button>' : '') +
        (cur.act === 'login' ? '<button type="button" class="pl-btn p" data-plogin>' + L5('사장님 로그인', 'Owner sign-in', 'Đăng nhập chủ quán', 'オーナーログイン', '老闆登入') + ' →</button>' : '') +
      '</div>' +
      '<form class="help-form" data-help-form>' +
        '<input type="text" id="helpInput" placeholder="' + L5('궁금한 점을 적어 주세요', 'Type your question', 'Nhập câu hỏi', 'ご質問をどうぞ', '請輸入問題') + '" aria-label="' + L5('궁금한 점', 'Your question', 'Câu hỏi', 'ご質問', '問題') + '">' +
        '<button type="submit">' + L5('묻기', 'Ask', 'Hỏi', '聞く', '詢問') + '</button>' +
      '</form>' +
      '<p class="help-note" id="helpNote">' + L5('여기 없는 질문은 AI 상담원이 바로 받습니다.', 'Anything not covered here goes straight to the AI support agent.', 'Câu hỏi khác sẽ do tư vấn AI trả lời ngay.', 'ここにない質問はAI相談員がすぐ受けます。', '這裡沒有的問題會直接由 AI 諮詢員接手。') + '</p>' +
      '<div class="help-foot">' +
        '<button type="button" class="pl-btn p" data-csopen>' + PL_ICON.ai + L5('AI 상담원에게 묻기', 'Ask the AI support agent', 'Hỏi tư vấn AI', 'AI相談員に聞く', '詢問 AI 諮詢員') + '</button>' +
        '<a class="pl-btn" href="https://cs.aidodo.kr/?site=kamf" target="_blank" rel="noopener">' + L5('상담 기록·전체 화면', 'Full support screen', 'Màn hình tư vấn đầy đủ', '相談の全画面', '諮詢全螢幕') + ' ↗</a>' +
      '</div>';
  }

  function openHelp(topic) {
    helpTopic = topic || helpTopic || 'use';
    renderHelp();
    openModal('helpModal');
  }


  /* 기업·해외 바이어 — Android WebView(Capacitor)에서 target="_blank" 가 먹통이 되므로
     같은 창 이동을 기본으로 하고, 데스크톱에서만 새 탭을 시도한다. */
  function openB2B() {
    const url = 'https://b2b.aidodo.kr';
    let native = false;
    try {
      native = !!(window.Capacitor && (window.Capacitor.isNativePlatform ? window.Capacitor.isNativePlatform() : true));
    } catch (e) { native = false; }
    if (!native) {
      try { const w = window.open(url, '_blank', 'noopener'); if (w) return; } catch (e) {}
    }
    window.location.href = url;
  }

  /* ============================================================
     매장 정보 입력 · QR 등록 (옛 이름: QR · 지도 링크로 10초 매장 등록)
     실제로는 여러 칸 입력 폼이다 — QR 사진·지도 링크로 상호·주소·좌표를 최대한 읽어 채우고, 확인 후 등록한다.
     등록한 매장은 이 브라우저(localStorage)에만 저장되고, 지도 핀·검색·카드·플레이스에 바로 나온다.
     ============================================================ */
  const UM_KEY = 'kamf.userMerchants.v1';
  const UM_KIND = [
    ['food', ['음식점', 'Restaurant', 'Nhà hàng', '飲食店', '餐廳']],
    ['cafe', ['카페', 'Cafe', 'Quán cà phê', 'カフェ', '咖啡店']],
    ['spa', ['스파·마사지', 'Spa / massage', 'Spa / massage', 'スパ・マッサージ', '水療 · 按摩']],
    ['shop', ['소매·상점', 'Shop', 'Cửa hàng', '小売・店舗', '零售 · 商店']],
    ['etc', ['기타', 'Other', 'Khác', 'その他', '其他']]
  ];
  let umRecords = [];

  function umLabel(kind) {
    const row = UM_KIND.filter(function (r) { return r[0] === kind; })[0];
    return row ? T(row[1]) : T(UM_KIND[4][1]);
  }
  function umKindType(kind) {
    return kind === 'spa' ? 'spa' : kind === 'cafe' ? 'cafe' : 'restaurant';
  }
  function umOne(v) { return [v, v, v, v, v]; }
  function umClean(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }

  function umPlace(rec) {
    const name = umClean(rec.name) || L5('이름 없는 매장', 'Unnamed store', 'Quán chưa đặt tên', '名前未設定の店舗', '未命名店家');
    const addr = umClean(rec.addr);
    const kind = rec.kind || 'etc';
    const region = rec.region || dfCurRegion() || dfDefaultCode();
    const kr = /^\d{5}$/.test(region);
    return {
      user: true,
      region: region,
      type: umKindType(kind),
      tz: kr ? 'Asia/Seoul' : 'Asia/Ho_Chi_Minh',
      lat: rec.lat, lng: rec.lng, zoom: 16,
      country: kr ? 'kr' : 'vn',
      tags: [kind === 'spa' ? 'spa' : kind === 'cafe' ? 'cafe' : 'food'],
      aliases: [String(name).toLowerCase().replace(/\s+/g, '')],
      market: umOne((kr ? 'KR' : 'VN') + ' · ' + (rec.areaLabel || '')),
      name: umOne(name),
      initial: umOne(name.slice(0, 1)),
      kind: umOne(umLabel(kind)),
      area: umOne(rec.areaLabel || ''),
      tag: umOne(rec.note || L5('QR·지도 링크로 등록한 매장입니다. 사장님이 확인하면 정보를 채웁니다.', 'Registered from a QR code or map link. Details are filled once the owner confirms.', 'Quán đăng ký bằng QR hoặc liên kết bản đồ. Thông tin sẽ đầy đủ khi chủ quán xác nhận.', 'QR・地図リンクで登録した店舗です。オーナー確認後に情報を埋めます。', '以 QR 或地圖連結登録的店家，老闆確認後補齊資訊。')),
      phone: umClean(rec.phone),
      kakaoChannel: umClean(rec.kakaoChannel || ''),
      addr: umOne(addr),
      addrShort: umOne(addr ? addr.split(',').slice(-1)[0].trim() : (rec.areaLabel || '')),
      map: rec.map || ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(name + ' ' + addr)),
      hours: { open: rec.open || '10:00', close: rec.close || '22:00', breakStart: '', breakEnd: '', last: '', closedDow: [] },
      tzLabel: kr ? ['한국 시간(KST)', 'Korea time (KST)', 'giờ Hàn Quốc (KST)', '韓国時間（KST）', '韓國時間（KST）'] : ['베트남 시간(ICT)', 'Vietnam time (ICT)', 'giờ Việt Nam (ICT)', 'ベトナム時間（ICT）', '越南時間（ICT）'],
      floors: [],
      parking: null,
      solo: null,
      menuTitle: umOne(L5('메뉴', 'Menu', 'Thực đơn', 'メニュー', '菜單')),
      menuSideTitle: umOne(L5('이용 안내', 'Information', 'Thông tin', 'ご案内', '使用說明')),
      comesLabel: umOne(L5('안내', 'Note', 'Ghi chú', '案内', '說明')),
      comesWith: umOne(L5('등록된 안내가 없습니다. 사장님이 확인하면 채워집니다.', 'No details yet. They are filled once the owner confirms.', 'Chưa có thông tin. Sẽ bổ sung khi chủ quán xác nhận.', '登録された案内はまだありません。オーナー確認後に埋めます。', '尚無登記說明，老闆確認後補齊。')),
      features: [],
      gallery: [],
      menu: []
    };
  }

  function umAdd(rec) {
    const key = rec.key || ('um' + Date.now().toString(36) + Math.floor(Math.random() * 900 + 100));
    rec.key = key;
    PLACE_DATA[key] = umPlace(rec);
    if (DIR_ORDER.indexOf(key) < 0) DIR_ORDER.push(key);
    return key;
  }
  function umSave() {
    try { localStorage.setItem(UM_KEY, JSON.stringify(umRecords)); } catch (e) {}
  }
  function umLoad() {
    let list = [];
    try { list = JSON.parse(localStorage.getItem(UM_KEY) || '[]'); } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    umRecords = list.filter(function (r) { return r && r.name; });
    umRecords.forEach(function (r) {
      if (!r.region) r.region = dfCurRegion() || dfDefaultCode();
      umAdd(r);
    });
  }

  function qrKnownStore(url) {
    const flat = String(url || '').replace(/\?.*$/, '').replace(/\/$/, '');
    const keys = Object.keys(PLACE_DATA);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const b = PLACE_DATA[k];
      if (!b || b.user || !b.map) continue;
      const m = String(b.map).replace(/\?.*$/, '').replace(/\/$/, '');
      if (!m) continue;
      if (m === flat) return k;
      const id = (m.match(/([A-Za-z0-9_-]{8,})/) || [])[1];
      if (id && url.indexOf(id) >= 0 && m.indexOf('goo.gl') < 0) return k;
    }
    return '';
  }

  /* 링크 → 상호·주소·좌표·업종. 읽지 못한 항목은 비워 두고 사람이 채우게 한다. */
  function qrReadLink(raw) {
    let url = String(raw || '').trim();
    if (!url) return null;
    if (!/^https?:\/\//i.test(url)) {
      if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(url)) url = 'https://' + url;
      else return { url: '', name: url, addr: '', kind: 'etc', lat: null, lng: null };
    }
    let urlObj = null;
    try { urlObj = new URL(url); } catch (e) { urlObj = null; }
    const host = urlObj ? urlObj.hostname.toLowerCase() : '';
    const out = { url: url, name: '', addr: '', kind: 'etc', lat: null, lng: null, areaLabel: '', known: '' };

    const known = qrKnownStore(url);
    if (known) {
      const b = PLACE_DATA[known];
      out.name = b.name[0]; out.addr = b.addr[0]; out.lat = b.lat; out.lng = b.lng;
      out.kind = b.type === 'spa' ? 'spa' : b.type === 'cafe' ? 'cafe' : 'food';
      out.areaLabel = b.area[0]; out.known = known; out.region = b.region || '';
      return out;
    }

    const pickQ = (function (u) {
      const m = u.match(/[?&](?:q|query|daddr)=([^&]+)/i);
      return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
    })(url);

    if (/google\./.test(host) || host.indexOf('goo.gl') >= 0) {
      const placeM = url.match(/\/place\/([^/@?]+)/);
      let term = '';
      if (pickQ) term = pickQ;
      else if (placeM) term = decodeURIComponent(placeM[1].replace(/\+/g, ' '));
      if (term) {
        const parts = term.split(',');
        let nm = parts.shift() || '';
        nm = nm.split(/\s+[–—]\s+|\s+-\s+/)[0].trim();
        out.name = nm;
        out.addr = parts.join(',').trim();
      }
      const at = url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
      if (at) { out.lat = parseFloat(at[1]); out.lng = parseFloat(at[2]); }
      if (out.lat == null) {
        const d3 = url.match(/!3d(-?\d+(?:\.\d+)?)/), d4 = url.match(/!4d(-?\d+(?:\.\d+)?)/);
        if (d3 && d4) { out.lat = parseFloat(d3[1]); out.lng = parseFloat(d4[1]); }
      }
      if (!out.name && host.indexOf('goo.gl') >= 0) {
        out.short = true; /* 짧은 링크는 브라우저 보한상 확장할 수 없다 — 상호를 직접 받는다. */
      }
      return out;
    }
    if (/naver\./.test(host)) {
      const s = url.match(/\/p\/search\/([^/?#]+)/) || url.match(/[?&]query=([^&]+)/);
      if (s) out.name = decodeURIComponent(s[1].replace(/\+/g, ' '));
      return out;
    }
    if (/kakao\./.test(host)) {
      if (pickQ) out.name = pickQ.split(',')[0].trim();
      return out;
    }
    return out;
  }

  function renderQrRegister(prefill) {
    const body = document.querySelector('#qrBody');
    const lead = document.querySelector('#qrLead');
    const ttl = document.querySelector('#qrTitle');
    if (!body) return;
    if (ttl) ttl.textContent = L5('매장 정보 입력 · QR 등록', 'Enter store details · QR registration', 'Nhập thông tin quán · đăng ký QR', '店舗情報の入力・QR登録', '輸入店家資訊 · QR 登錄');
    const p = prefill || {};
    if (lead) lead.textContent = L5('매장 앞 QR을 찍거나 지도 링크를 붙여넣으세요. 상호·주소가 채워지면 확인하고 등록만 누르면 됩니다.', 'Photograph the QR at the store or paste a map link. Once the name and address are filled in, check them and press register.', 'Chụp QR tại quán hoặc dán liên kết bản đồ. Khi tên và địa chỉ được điền, kiểm tra rồi bấm đăng ký.', '店頭のQRを撮るか地図リンクを貼り付けてください。店名・住所が入ったら確認して登録だけ押します。', '拍下店門口的 QR 或貼上地圖連結。店名、地址填入後確認並按登録即可。');
    body.innerHTML = '' +
      '<div class="qr-steps">' +
        '<label class="qr-cam"><input type="file" accept="image/*" capture="environment" id="qrFileCam" hidden><span>' + PL_ICON.cam + L5('QR 사진 찍기', 'Photograph the QR', 'Chụp ảnh QR', 'QRを撮影', '拍 QR 照片') + '</span></label>' +
        '<label class="qr-cam"><input type="file" accept="image/*" id="qrFilePick" hidden><span>' + PL_ICON.qr + L5('사진에서 고르기', 'Choose a photo', 'Chọn ảnh', '写真から選ぶ', '從照片選擇') + '</span></label>' +
      '</div>' +
      '<p class="qr-or">' + L5('또는 지도 링크를 붙여넣기', 'or paste a map link', 'hoặc dán liên kết bản đồ', 'または地図リンクを貼り付け', '或貼上地圖連結') + '</p>' +
      '<div class="qr-linkrow">' +
        '<input type="url" id="qrLink" placeholder="https://maps.app.goo.gl/… · map.naver.com/… · map.kakao.com/…" value="' + esc(p.map || '') + '">' +
        '<button type="button" class="btn btn-ghost btn-sm" id="qrLinkGo">' + L5('링크 읽기', 'Read link', 'Đọc liên kết', 'リンクを読む', '讀取連結') + '</button>' +
      '</div>' +
      '<p class="qr-status" id="qrStatus" role="status"></p>' +
      '<form id="qrForm" class="qr-form">' +
        '<label class="ow-f wide">' + L5('상호', 'Store name', 'Tên quán', '店名', '店名') + '<input name="name" type="text" required value="' + esc(p.name || '') + '"></label>' +
        '<label class="ow-f wide">' + L5('주소', 'Address', 'Địa chỉ', '住所', '地址') + '<input name="addr" type="text" value="' + esc(p.addr || '') + '"></label>' +
        '<label class="ow-f">' + L5('업종', 'Category', 'Ngành', '業種', '業別') + '<select name="kind">' + UM_KIND.map(function (r) {
          return '<option value="' + r[0] + '"' + ((p.kind || 'food') === r[0] ? ' selected' : '') + '>' + esc(T(r[1])) + '</option>';
        }).join('') + '</select></label>' +
        '<label class="ow-f">' + L5('전화 (선택)', 'Phone (optional)', 'Điện thoại (tuỳ chọn)', '電話（任意）', '電話（選填）') + '<input name="phone" type="tel" value="' + esc(p.phone || '') + '"></label>' +
        '<label class="ow-f">' + L5('여는 시각', 'Opens', 'Mở cửa', '開店', '開始') + '<input name="open" type="time" value="10:00"></label>' +
        '<label class="ow-f">' + L5('닫는 시각', 'Closes', 'Đóng cửa', '閉店', '結束') + '<input name="close" type="time" value="22:00"></label>' +
        '<label class="ow-f wide">' + L5('카카오 채널 링크 (선택)', 'Kakao Channel link (optional)', 'Liên kết kênh Kakao (tuỳ chọn)', 'Kakaoチャンネルリンク（任意）', 'Kakao 頻道連結（選填）') + '<input name="kakaoChannel" type="url" placeholder="https://pf.kakao.com/_…" value="' + esc(p.kakaoChannel || '') + '"></label>' +
        '<input type="hidden" name="lat" value="' + (p.lat != null ? p.lat : '') + '">' +
        '<input type="hidden" name="lng" value="' + (p.lng != null ? p.lng : '') + '">' +
        '<input type="hidden" name="map" value="' + esc(p.map || p.url || '') + '">' +
        '<input type="hidden" name="region" value="' + esc(p.region || '') + '">' +
        '<input type="hidden" name="area" value="' + esc(p.areaLabel || '') + '">' +
        '<div class="qr-form-acts">' +
          '<button type="submit" class="btn btn-primary">' + L5('이 매장 바로 등록', 'Register this store', 'Đăng ký quán này', 'この店舗を登録', '立即登録此店家') + '</button>' +
          '<span class="qr-hint">' + L5('이 브라우저에만 저장됩니다. 지도 핀·검색·카드에 바로 나옵니다.', 'Saved in this browser only. It appears on the map, in search and on a card right away.', 'Chỉ lưu trên trình duyệt này. Hiện ngay trên bản đồ, tìm kiếm và thẻ quán.', 'このブラウザにのみ保存されます。地図・検索・カードにすぐ出ます。', '僅儲存於此瀏覽器，會立即出現在地圖、搜尋與卡片。') + '</span>' +
        '</div>' +
      '</form>' +
      railNoteHtml();
    const status = document.getElementById('qrStatus');
    function say(msg, cls) {
      if (!status) return;
      status.textContent = msg;
      status.className = 'qr-status' + (cls ? ' ' + cls : '');
    }
    function fill(data) {
      if (!data) return;
      const f = document.getElementById('qrForm');
      if (!f) return;
      if (data.name) f.name.value = data.name;
      if (data.addr) f.addr.value = data.addr;
      if (data.kind) f.kind.value = data.kind;
      if (data.phone) f.phone.value = data.phone;
      if (data.lat != null) f.lat.value = data.lat;
      if (data.lng != null) f.lng.value = data.lng;
      if (data.url) f.map.value = data.url;
      if (data.region && f.region) f.region.value = data.region;
      if (data.areaLabel && f.area) f.area.value = data.areaLabel;
      try { f.name.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    }
    function readLink() {
      const el = document.getElementById('qrLink');
      const raw = el ? el.value.trim() : '';
      if (!raw) { say(L5('링크를 붙여받거나 QR 사진을 올려 주세요.', 'Paste a link or upload a QR photo.', 'Dán liên kết hoặc tải ảnh QR.', 'リンクを貼るかQR写真を上げてください。', '請貼上連結或上傳 QR 照片。'), 'warn'); return null; }
      const data = qrReadLink(raw);
      if (!data) { say(L5('링크를 읽지 못했습니다.', 'Could not read the link.', 'Không đọc được liên kết.', 'リンクを読めませんでした。', '無法讀取連結。'), 'warn'); return null; }
      fill(data);
      if (data.known || data.name) {
        say(L5('링크에서 매장 정보를 읽었습니다. 확인하고 등록을 누르세요.', 'Read the store details from the link. Check them and press register.', 'Đã đọc thông tin quán từ liên kết. Kiểm tra rồi bấm đăng ký.', 'リンクから店舗情報を読みました。確認して登録を押してください。', '已從連結讀取店家資訊，確認後按登録。'), 'ok');
      } else {
        say(L5('구글 지도 짧은 링크는 브라우저 보안상 내용을 열 수 없습니다. 상호와 주소만 적어 주세요.', 'A short Google Maps link cannot be opened from the browser for security reasons. Please type the name and address.', 'Liên kết Google Maps rút gọn không mở được từ trình duyệt vì bảo mật. Hãy nhập tên và địa chỉ.', 'Googleマップの短いリンクはブラウザのセキュリティ上開けません。店名と住所だけ入力してください。', 'Google 地圖短連結受瀏覽器安全限制無法開啟，請直接填店名與地址。'), 'warn');
      }
      return data;
    }
    function decode(file) {
      if (!file) return;
      say(L5('사진에서 QR을 찾는 중…', 'Looking for a QR code in the photo…', 'Đang tìm mã QR trong ảnh…', '写真からQRを探しています…', '正在照片中尋找 QR…'), 'busy');
      qrDecodeFile(file).then(function (text) {
        const el = document.getElementById('qrLink');
        if (el) el.value = text;
        const data = qrReadLink(text) || { url: text, name: text };
        fill(data);
        if (data.known || data.name) {
          say(L5('QR에서 링크를 읽었습니다: ', 'Read from the QR: ', 'Đọc từ QR: ', 'QRから読み取り: ', 'QR 讀取到：') + text, 'ok');
        } else {
          say(L5('QR은 읽었지만 매장 정보를 찾지 못했습니다. 상호·주소를 적어 주세요.', 'The QR was read but no store details were found. Please type the name and address.', 'Đã đọc QR nhưng chưa thấy thông tin quán. Hãy nhập tên và địa chỉ.', 'QRは読めましたが店舗情報は見つかりません。店名・住所を入力してください。', '已讀取 QR，但找不到店家資訊，請填店名與地址。'), 'warn');
        }
      }, function (err) {
        say((err && err.message === 'not_found')
          ? L5('사진에서 QR을 찾지 못했습니다. QR이 크게 나오게 다시 찍어 주세요.', 'No QR code found in the photo. Please take it again with the QR larger.', 'Không thấy mã QR trong ảnh. Chụp lại với QR lớn hơn.', '写真からQRが見つかりません。QRが大きく写るように撮り直してください。', '照片中找不到 QR，請讓 QR 更大再拍一次。')
          : L5('사진을 읽지 못했습니다. 다른 사진으로 시도해 주세요.', 'Could not read the photo. Try another one.', 'Không đọc được ảnh. Thử ảnh khác.', '写真を読めませんでした。別の写真でお試しください。', '無法讀取照片，請換一張試試。'), 'warn');
      });
    }
    const cam = document.getElementById('qrFileCam');
    const pick = document.getElementById('qrFilePick');
    if (cam) cam.addEventListener('change', function () { decode(cam.files && cam.files[0]); });
    if (pick) pick.addEventListener('change', function () { decode(pick.files && pick.files[0]); });
    const go = document.getElementById('qrLinkGo');
    if (go) go.addEventListener('click', readLink);
    const lk = document.getElementById('qrLink');
    if (lk) lk.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); readLink(); } });
    const form = document.getElementById('qrForm');
    if (form) form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      const name = (form.name.value || '').trim();
      if (!name) { form.name.focus(); say(L5('상호를 적어 주세요.', 'Please enter the store name.', 'Hãy nhập tên quán.', '店名を入力してください。', '請填店名。'), 'warn'); return; }
      let lat = parseFloat(form.lat.value), lng = parseFloat(form.lng.value);
      if (!isFinite(lat) || !isFinite(lng)) {
        if (dfMap) { try { const c = dfMap.getCenter(); lat = c.lat; lng = c.lng; } catch (e) { lat = DF_HOME.lat; lng = DF_HOME.lng; } }
        else { lat = DF_HOME.lat; lng = DF_HOME.lng; }
      }
      const region = (form.region && form.region.value) ? form.region.value : (dfCurRegion() || dfDefaultCode());
      const rec = {
        name: name, addr: (form.addr.value || '').trim(), kind: form.kind.value,
        phone: (form.phone.value || '').trim(), open: form.open.value || '10:00', close: form.close.value || '22:00',
        lat: lat, lng: lng, map: (form.map.value || '').trim(), region: region,
        areaLabel: (form.area && form.area.value) ? form.area.value : (function () {
          try { return (window.KAMF_IKSAN && window.KAMF_IKSAN.regionName) ? window.KAMF_IKSAN.regionName() : ''; } catch (e) { return ''; }
        })(),
        mapLink: (form.map.value || '').trim(),
        kakaoChannel: (form.kakaoChannel && form.kakaoChannel.value ? form.kakaoChannel.value.trim() : ''),
        added: new Date().toISOString()
      };
      umRecords.push(rec);
      umSave();
      const key = umAdd(rec);
      closeModal('qrModal');
      if (mode === 'owner') setMode('guest', { keepView: true });
      dirQuery = name;
      /* 방금 등록한 이름으로 다른 도시 매장에 끌려가지 않게 한 번 잠근다. */
      dfStoreJumpLock = name;
      dfStoreJumpTried = '';
      dirChip = '';
      dirSit = '';
      /* 다른 도시 매장이면 그 도시로 먼저 옮긴 뒤 지도·카드를 그린다 — 핀이 화면 밖에 남지 않게. */
      const goBack = function () { plBackToDir({ focus: key }); };
      try {
        const I = window.KAMF_IKSAN;
        if (I && I.setRegion && rec.region && rec.region !== dfCurRegion()) {
          Promise.resolve(I.setRegion(rec.region)).then(goBack, goBack);
        } else {
          goBack();
        }
      } catch (e) { goBack(); }
      toast(L5('‘' + name + '’ 매장을 등록했습니다. 지도 핀과 카드로 바로 나옵니다.', 'Registered “' + name + '”. It now appears as a map pin and a card.', 'Đã đăng ký “' + name + '”. Hiện ngay trên bản đồ và thẻ quán.', '「' + name + '」を登録しました。地図ピンとカードにすぐ出ます。', '已登録「' + name + '」，會立即出現在地圖與卡片。'));
    });
  }
  function openQrRegister(prefill) {
    renderQrRegister(prefill);
    openModal('qrModal');
  }

  /* 사진 → QR 문자열. jsQR(번들)로 읽고, 못 읽으면 예외 message 'not_found'.
     jsqr.min.js(251KB)는 이 기능을 처음 쓸 때 받는다 (2026-12-21). */
  function qrDecodeFile(file) {
    return kamfEnsureScript('jsqr').then(function () { return qrDecodeFileNow(file); });
  }
  function qrDecodeFileNow(file) {
    return new Promise(function (resolve, reject) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = function () {
        try {
          const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const data = ctx.getImageData(0, 0, w, h);
          let r = null;
          if (typeof jsQR === 'function') r = jsQR(data.data, w, h, { inversionAttempts: 'attemptBoth' });
          if (!r || !r.data) {
            /* 큰 사진은 줄여서 한 번 더 — 인식률을 올린다. */
            const scale = Math.min(1, 1200 / Math.max(w, h));
            if (scale < 1 && typeof jsQR === 'function') {
              const c2 = document.createElement('canvas');
              c2.width = Math.round(w * scale); c2.height = Math.round(h * scale);
              const x2 = c2.getContext('2d');
              x2.drawImage(img, 0, 0, c2.width, c2.height);
              const d2 = x2.getImageData(0, 0, c2.width, c2.height);
              r = jsQR(d2.data, c2.width, c2.height, { inversionAttempts: 'attemptBoth' });
            }
          }
          URL.revokeObjectURL(url);
          if (r && r.data) resolve(r.data); else reject(new Error('not_found'));
        } catch (e) {
          URL.revokeObjectURL(url);
          reject(e);
        }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('img')); };
      img.src = url;
    });
  }

  /* ---------------- 고객용 드로어 ---------------- */
  /* 첫 화면에서 내린 설명(지도 안내·매장 통계·매장 등록) — ☰ 메뉴에서 연다. */
  function openDfMore(targetSel) {
    closePlaceDrawer();
    if (dfSector !== 'local') dfSetSector('local');
    const box = document.querySelector('#dfMore');
    if (!box) return;
    box.open = true;
    const target = (targetSel && box.querySelector(targetSel)) || box;
    /* 목록·지도가 늦게 그려져 위치가 밀리므로 두 번 맞춘다. */
    [80, 700, 1500].forEach(function (ms) {
      setTimeout(function () {
        try { target.scrollIntoView({ behavior: ms > 100 ? 'smooth' : 'auto', block: 'start' }); }
        catch (e) { target.scrollIntoView(); }
      }, ms);
    });
  }

  function dwEmo(e) { return '<span class="dw-emo" aria-hidden="true">' + e + '</span>'; }
  function dwRow(emoji, title, sub, attrs) {
    return '<button type="button" class="dw-item" ' + (attrs || '') + '>' +
      dwEmo(emoji) +
      '<span class="dw-txt"><b>' + title + '</b>' + (sub ? '<em>' + sub + '</em>' : '') + '</span></button>';
  }

  /* 손님 모드 서랍 — 소비자용 「매장 찾기」와 사장님용 「매장 등록」을 섹션으로 나눈다.
     · 등록 입구는 하나(매장 정보 입력 · QR 등록)만 둔다.
     · 상단 손님 메뉴에는 손님 항목만, 사장님 항목은 「사장님 · 매장 등록」 섹션에 모은다.
     · 개발자용 항목(llms.txt · API)과 연락처는 페이지 푸터로 내렸다.
     (사장님 관리 메뉴는 사장님 화면의 #siteDrawer 가 따로 갖는다 — 두 모드의 메뉴를 섞지 않는다.) */
  /* 손님 모드 서랍 — 손님 전용 항목만 깔끔하게: 매장 찾기 · 내 예약/문의 · 내 리뷰/찜.
     사장님 메뉴는 「사장님 등록(인증)」 버튼 하나로만 넘어간다 (다른 사이트 링크·복잡한 메뉴 없음). */
  function renderPlaceDrawer() {
    const nav = document.querySelector('#placeDrawerNav');
    const foot = document.querySelector('#placeDrawerFoot');
    const title = document.querySelector('#placeDrawerTitle');
    if (title) title.textContent = L5('KAMF 메뉴', 'KAMF menu', 'Menu KAMF', 'KAMFメニュー', 'KAMF 選單');
    if (nav) {
      const signed = !!aidodoSessionNow();
      let html = '';
      html += '<p class="dw-kicker is-main">' + L5('손님', 'Guest', 'Khách', 'お客様', '顧客') + '</p>';
      html += dwRow('📍', L5('매장 찾기', 'Find stores', 'Tìm quán', 'お店を探す', '找店家'), L5('지도에서 가게 찾기', 'Find shops on the map', 'Tìm quán trên bản đồ', '地図でお店を探す', '在地圖找店家'), 'data-pdirback');
      html += dwRow('📅', L5('내 예약/문의', 'My bookings & questions', 'Đặt chỗ & câu hỏi của tôi', '私の予約・問い合わせ', '我的預約與詢問'), L5('내가 정리한 예약·문의', 'My booking notes', 'Ghi chú đặt chỗ của tôi', '整理した予約・問い合わせ', '我整理的預約與詢問'), 'data-gmy="book"');
      html += dwRow('⭐', L5('내 리뷰/찜', 'My reviews & favorites', 'Đánh giá & yêu thích', '私の口コミ・お気に入り', '我的評論與收藏'), L5('내가 쓴 리뷰·찜한 가게', 'My reviews and saved shops', 'Đánh giá và quán đã thích', '書いた口コミ・お気に入り', '我寫的評論與收藏的店'), 'data-gmy="fav"');
      html += '<p class="dw-kicker is-main">' + L5('사장님', 'Owner', 'Chủ quán', 'オーナー', '老闆') + '</p>';
      html += dwRow('🏪', signed ? L5('내 매장', 'My store', 'Quán của tôi', '自店', '我的店家') : L5('사장님 등록(인증)', 'Owner sign-up', 'Đăng ký chủ quán', 'オーナー登録（認証）', '老闆註冊（認證）'), L5('내 가게를 등록하고 AI 매니저 받기', 'Register my store and get an AI manager', 'Đăng ký quán và nhận trợ lý AI', 'お店を登録してAIマネージャーを受け取る', '註冊店家並領取 AI 經理'), 'id="drawerOwnerBtn"');
      nav.innerHTML = html;
      const ob = document.querySelector('#drawerOwnerBtn');
      if (ob) ob.addEventListener('click', function () { closePlaceDrawer(); openLogin(); });
    }
    if (foot) {
      foot.innerHTML = '<p class="dw-copy">© 2026 KRSYS Inc.</p>';
    }
  }

  /* ── 손님의 내 기록: 내 예약/문의 · 내 리뷰/찜 (이 브라우저에만 저장) ── */
  const GUEST_BOOK_KEY = 'aidodo.kamf.guest.book.v1';
  const GUEST_FAV_KEY = 'aidodo.kamf.guest.fav.v1';
  let gmyKind = 'book';
  function guestBookGet() { try { const a = JSON.parse(localStorage.getItem(GUEST_BOOK_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function guestFavGet() { try { const a = JSON.parse(localStorage.getItem(GUEST_FAV_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function guestFavHas(id) { return guestFavGet().some(function (x) { return String(x.id) === String(id); }); }
  function guestFavToggle(it) {
    const list = guestFavGet();
    const id = String((it && it.id) || (it && it.name) || '');
    const i = list.findIndex(function (x) { return String(x.id) === id; });
    if (i >= 0) {
      list.splice(i, 1);
      try { localStorage.setItem(GUEST_FAV_KEY, JSON.stringify(list)); } catch (e) {}
      return false;
    }
    list.unshift({ id: id, name: (it && it.name) || '', address: (it && it.address) || '', category: (it && it.category) || '', at: new Date().toISOString() });
    try { localStorage.setItem(GUEST_FAV_KEY, JSON.stringify(list.slice(0, 100))); } catch (e) {}
    return true;
  }
  function openGuestMine(kind) {
    gmyKind = kind === 'fav' ? 'fav' : 'book';
    closePlaceDrawer();
    renderGuestMine();
    openModal('gmyModal');
    if (gmyKind === 'book') { plBookSync(); plBookPollStart(); }
  }
  function renderGuestMine() {
    const title = document.getElementById('gmyTitle');
    const lead = document.getElementById('gmyLead');
    const body = document.getElementById('gmyBody');
    if (!body) return;
    const goBtn = '<div class="gmy-acts"><button type="button" class="vf-btn primary" data-gmygo>' + L5('매장 찾기', 'Find stores', 'Tìm quán', 'お店を探す', '找店家') + ' →</button></div>';
    if (gmyKind === 'book') {
      if (title) title.textContent = L5('내 예약/문의', 'My bookings & questions', 'Đặt chỗ & câu hỏi của tôi', '私の予約・問い合わせ', '我的預約與詢問');
      if (lead) lead.textContent = L5('이 브라우저에 저장된 내 예약·문의예요.', 'Bookings and questions kept in this browser.', 'Đặt chỗ và câu hỏi lưu trên trình duyệt này.', 'このブラウザに保存された予約・問い合わせです。', '存在此瀏覽器的預約與詢問。');
      const list = guestBookGet();
      body.innerHTML = (list.length
        ? '<ul class="gmy-list">' + list.map(function (b) {
            return '<li><b>' + esc(b.store || '') + (b.receipt ? ' · ' + esc(b.receipt) : '') + '</b> ' + plBookBadge(b) + '<span>' + esc((b.date || '') + ' ' + (b.time || '') + ' · ' + (b.people || '')) + '</span>' +
              (b.memo ? '<em>' + esc(b.memo) + '</em>' : '') +
              (b.owner_reply ? '<p class="pl-book-reply"><em>' + L5('사장님 답장', 'Owner reply', 'Trả lời của quán', '店舗からの返信', '店家回覆') + '</em> ' + esc(b.owner_reply) + '</p>' : '') +
              '<small>' + esc(plTimeText(b.at)) + (plBookStatus(b) === 'confirmed' && (b.confirmed_at || b.decided_at) ? ' · ' + L5('확정 ', 'confirmed ', 'xác nhận ', '確定 ', '確認 ') + esc(plTimeText(b.confirmed_at || b.decided_at)) : '') + '</small></li>';
          }).join('') + '</ul>' +
          '<p class="gmy-note">' + L5('예약 요청은 매장(사람) 확인 후 확정됩니다. 접수번호로 매장에 문의할 수 있습니다.', 'Booking requests are confirmed only after the store (a person) checks them. Use the receipt number when calling the store.', 'Yêu cầu đặt bàn chỉ được xác nhận sau khi quán (người) kiểm tra. Dùng mã tiếp nhận khi liên hệ quán.', '予約リクエストは店舗（人）の確認後に確定します。受付番号で店舗にお問い合わせください。', '訂位申請須經店家（人工）確認後成立。可憑受理編號向店家查詢。') + '</p>'
        : '<p class="gmy-empty">' + L5('아직 예약·문의가 없어요.', 'No bookings or questions yet.', 'Chưa có đặt chỗ hay câu hỏi.', 'まだ予約・問い合わせはありません。', '目前沒有預約或詢問。') + '</p>') + goBtn;
      return;
    }
    if (title) title.textContent = L5('내 리뷰/찜', 'My reviews & favorites', 'Đánh giá & yêu thích', '私の口コミ・お気に入り', '我的評論與收藏');
    if (lead) lead.textContent = L5('이 브라우저에 남긴 내 리뷰와 찜한 가게예요.', 'Reviews I wrote and shops I saved in this browser.', 'Đánh giá tôi đã viết và quán đã thích trên trình duyệt này.', 'このブラウザに残した自分の口コミとお気に入りのお店です。', '存在此瀏覽器的評論與收藏的店家。');
    const favs = guestFavGet();
    const m = myReviews();
    const rv = Array.isArray(m.items) ? m.items : (Array.isArray(m.ids) ? m.ids.map(function (id) { return { id: id }; }) : []);
    body.innerHTML =
      '<h4 class="gmy-h">⭐ ' + L5('내 리뷰', 'My reviews', 'Đánh giá của tôi', '私の口コミ', '我的評論') + '</h4>' +
      (rv.length
        ? '<ul class="gmy-list">' + rv.map(function (r) {
            return '<li><b>' + (r.rating ? '★ ' + esc(String(r.rating)) + ' · ' : '') + esc(r.store || '') + '</b>' +
              (r.content ? '<span>' + esc(String(r.content).slice(0, 80)) + '</span>' : '') +
              (r.at ? '<small>' + esc(plTimeText(r.at)) + '</small>' : '') + '</li>';
          }).join('') + '</ul>'
        : '<p class="gmy-empty">' + L5('아직 쓴 리뷰가 없어요.', 'No reviews yet.', 'Chưa có đánh giá.', 'まだ口コミはありません。', '還沒有評論。') + '</p>') +
      '<h4 class="gmy-h">♥ ' + L5('찜한 가게', 'Saved shops', 'Quán đã thích', 'お気に入りのお店', '收藏的店家') + '</h4>' +
      (favs.length
        ? '<ul class="gmy-list">' + favs.map(function (f) {
            return '<li><b>' + esc(f.name || '') + '</b>' + (f.address ? '<span>' + esc(f.address) + '</span>' : '') + '</li>';
          }).join('') + '</ul>'
        : '<p class="gmy-empty">' + L5('아직 찜한 가게가 없어요. 매장 정보 화면에서 ♡ 찜을 눌러 보세요.', 'No saved shops yet. Tap ♡ Save on a store card.', 'Chưa có quán nào. Bấm ♡ Yêu thích ở thẻ quán.', 'まだお気に入りはありません。店舗カードの♡お気に入りを押してみてください。', '還沒有收藏店家。請在店家卡片按 ♡ 收藏。') + '</p>') +
      goBtn;
  }

  /* 사장님 모드 서랍 — 상권·평점·홍보물·세금·AI 학습자료와 손님 화면 복귀만.
     (손님용 메뉴는 #placeDrawer 가 따로 갖는다 — 두 모드의 메뉴를 섞지 않는다.) */
  /* ── 「손님 화면에 공개하기」 — 초간단 10~20초 인증 시트 ──────────────────────
     · 국내(KR): 국세청 무료 진위확인 3칸(사업자등록번호·대표자명·개업일자).
       실제 확인 API 가 아직 없으므로 「검토 요청 접수」로만 남기고 절대 가짜 통과 처리하지 않는다.
     · 해외: ① Google 비즈니스 프로필 연동 버튼 1개 또는 ② 기존 공개된 매장 전화번호로 6자리 코드.
       임의 번호 입력·임의 사업자번호·사진 1장 자동 통과 없음.
     · 인증이 끝나기 전에는 체험 모드(공개 정보 미반영)로 남는다. ── */
  function openVerify() {
    owVerifyKind = '';
    owVerifyDone = '';
    renderVerify();
    openModal('verifyModal');
  }
  function renderVerify() {
    const t = document.getElementById('verifyTitle');
    const lead = document.getElementById('verifyLead');
    const body = document.getElementById('verifyBody');
    if (!body) return;
    const verified = kamfIsVerified();
    if (t) t.textContent = L5('손님 화면에 공개하기', 'Show on the guest screen', 'Đăng lên trang khách', 'お客様画面に公開する', '公開到顧客畫面');
    if (lead) lead.textContent = L5('10~20초면 돼요. 내 가게가 맞는지만 확인해요.', 'Takes 10–20 seconds. We only check that this is your store.', 'Chỉ 10–20 giây. Chúng tôi chỉ kiểm tra đây có phải quán của bạn.', '10〜20秒です。ご自身のお店かどうかだけ確認します。', '只需 10~20 秒，只確認這是不是您的店。');
    if (verified) {
      body.innerHTML = '<p class="vf-ok">' + L5('✓ 이미 인증이 끝났어요. 손님 화면에 공개되고 있어요.', '✓ Already verified. Your store is shown to guests.', '✓ Đã xác minh. Quán đang hiển thị cho khách.', '✓ 認証済みです。お客様画面に公開中です。', '✓ 已完成驗證，正公開在顧客畫面。') + '</p>';
      return;
    }
    if (owVerifyDone) {
      body.innerHTML = '<p class="vf-ok wait">' + esc(owVerifyDone) + '</p>' +
        '<p class="vf-note">' + L5('인증이 끝나기 전까지는 체험 모드예요. 손님 화면의 공개 정보(주소·별점·지도·영업정보)는 바뀌지 않아요.', 'Until verification is done you stay in trial mode. The public info on the guest screen (address, rating, map, hours) does not change.', 'Chưa xác minh xong bạn vẫn ở chế độ thử. Thông tin công khai trên trang khách (địa chỉ, điểm, bản đồ, giờ) không đổi.', '認証が終わるまでは体験モードです。お客様画面の公開情報（住所・評価・地図・営業情報）は変わりません。', '認證完成前都是體驗模式。顧客畫面的公開資訊（地址、評分、地圖、營業時間）不會改變。') + '</p>' +
        '<div class="vf-acts"><button type="button" class="vf-btn" data-vback>' + L5('← 다시 하기', '← Try again', '← Làm lại', '← やり直す', '← 重試') + '</button>' +
        '<button type="button" class="vf-btn primary" data-vclose>' + L5('닫기', 'Close', 'Đóng', '閉じる', '關閉') + '</button></div>';
      return;
    }
    if (!owVerifyKind) {
      body.innerHTML = '<p class="vf-q">' + L5('어느 나라 가게예요?', 'Which country is your store in?', 'Quán của bạn ở nước nào?', 'お店はどちらの国ですか？', '您的店在哪個國家？') + '</p>' +
        '<div class="vf-big">' +
          '<button type="button" class="vf-bigbtn" data-vkind="kr">🇰🇷 <b>' + L5('한국 매장', 'Store in Korea', 'Quán tại Hàn Quốc', '韓国のお店', '韓國店家') + '</b><em>' + L5('사업자등록번호 3칸', '3 fields: business number', '3 ô: mã số doanh nghiệp', '3項目：事業者番号', '3 欄：營業登記號') + '</em></button>' +
          '<button type="button" class="vf-bigbtn" data-vkind="intl">🌍 <b>' + L5('해외 매장', 'Store outside Korea', 'Quán ngoài Hàn Quốc', '海外のお店', '海外店家') + '</b><em>' + L5('Google 또는 매장 전화번호', 'Google or the store phone', 'Google hoặc điện thoại quán', 'Google または店舗の電話番号', 'Google 或店家電話') + '</em></button>' +
        '</div>';
      return;
    }
    if (owVerifyKind === 'kr') {
      body.innerHTML =
        '<button type="button" class="vf-back" data-vback>← ' + L5('다른 나라 가게', 'Another country', 'Nước khác', '別の国', '其他國家') + '</button>' +
        '<p class="vf-q">' + L5('사업자등록증에 적힌 3가지만 적어 주세요.', 'Just 3 things from your business registration.', 'Chỉ 3 điều trên giấy đăng ký kinh doanh.', '事業者登録証の3項目だけ入力してください。', '只要填營業登記證上的 3 個欄位。') + '</p>' +
        '<form id="verifyKrForm" class="vf-form" autocomplete="off">' +
          '<label class="vf-f">' + L5('사업자등록번호', 'Business registration number', 'Mã số doanh nghiệp', '事業者登録番号', '營業登記號') + '<input name="bizno" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="123-45-67890" required></label>' +
          '<label class="vf-f">' + L5('대표자명', 'Representative name', 'Tên người đại diện', '代表者名', '代表人姓名') + '<input name="ceo" autocomplete="off" maxlength="40" required></label>' +
          '<label class="vf-f">' + L5('개업일자', 'Opening date', 'Ngày mở cửa', '開業日', '開業日期') + '<input name="opendate" type="date" required></label>' +
          '<button type="submit" class="vf-btn primary">' + L5('확인 요청하기', 'Send for check', 'Gửi yêu cầu', '確認を依頼する', '送出確認請求') + '</button>' +
        '</form>' +
        '<p class="vf-note">' + ((owNtsBizHealth && owNtsBizHealth.live)
          ? L5('사업자등록증의 3가지를 국세청 사업자등록정보와 자동으로 대조해요. 일치해도 번호만으로 다른 사람의 가게를 연결할 수 없어서, 최종 공개는 매장 전화 인증 확인 후에 열려요.', 'We automatically check these 3 details against the national tax business records. Even if they match, a number alone cannot claim someone else’s store — the final public listing opens after phone verification of the store.', 'Chúng tôi tự động đối chiếu 3 thông tin này với hồ sơ doanh nghiệp của cơ quan thuế. Dù khớp, một mình mã số không thể chiếm quán của người khác — việc công khai cuối cùng mở sau khi xác minh số điện thoại của quán.', '事業者登録証の3項目を国税庁の事業者情報と自動で照合します。一致しても番号だけで他人の店舗は連携できないため、最終的な公開は店舗の電話認証後に開きます。', '系統會自動把營業登記證上的 3 項與國稅廳營業登記資料比對。即使一致，單憑號碼也不能連結別人的店家 —— 最終公開會在店家電話驗證後開啟。')
          : L5('지금은 국세청 자동 확인 연결 전이라, 담당자가 직접 확인해 드려요. 확인 전까지는 체험 모드로 남아요.', 'The automatic national-tax check is not connected yet, so our staff checks it by hand. Until then you stay in trial mode.', 'Hiện chưa nối tự động với cơ quan thuế, nhân viên sẽ kiểm tra thủ công. Trước khi xong vẫn là chế độ thử.', '今は国税庁の自動確認に未接続のため、担当者が手で確認します。確認までは体験モードのままです。', '目前尚未串接國稅廳自動確認，由專人人工確認。確認完成前仍為體驗模式。')) + '</p>';
      return;
    }
    /* 해외 매장 — ① Google 비즈니스 프로필 버튼 1개 또는 ② 공개된 매장 전화번호로 6자리 코드 */
    const d = plData();
    const phone = (d && d.phone) ? d.phone : '';
    body.innerHTML =
      '<button type="button" class="vf-back" data-vback>← ' + L5('다른 나라 가게', 'Another country', 'Nước khác', '別の国', '其他國家') + '</button>' +
      '<p class="vf-q">' + L5('둘 중 하나만 하면 돼요.', 'Just pick one of these two.', 'Chỉ cần chọn một trong hai.', 'どちらかひとつでいいです。', '兩者選一個即可。') + '</p>' +
      '<button type="button" class="vf-bigbtn" data-vgoogle>🔵 <b>' + L5('Google 비즈니스 프로필로 확인', 'Check with Google Business Profile', 'Xác minh bằng Google Business Profile', 'Googleビジネスプロフィールで確認', '用 Google 商家檔案確認') + '</b><em>' + L5('버튼 한 번이면 돼요', 'One tap is all it takes', 'Chỉ cần một lần bấm', 'ワンタップだけ', '只要點一下') + '</em></button>' +
      '<div class="vf-or"><span>' + L5('또는', 'or', 'hoặc', 'または', '或') + '</span></div>' +
      '<div class="vf-phone">' +
        '<p class="vf-phone-k">' + L5('매장에 공개된 전화번호로 6자리 코드 받기', 'Get a 6-digit code on the phone number shown for the store', 'Nhận mã 6 số qua số điện thoại công khai của quán', '店舗に公開されている電話番号で6桁コードを受け取る', '用店家公開的電話號碼接收 6 位數驗證碼') + '</p>' +
        '<p class="vf-phone-n">' + (phone ? esc(phone) : L5('아직 연결된 매장이 없어 공개된 번호가 없어요', 'No linked store yet, so there is no public number', 'Chưa liên kết quán nên chưa có số công khai', 'まだ連携店舗がないため公開番号がありません', '尚未連結店家，所以沒有公開電話號碼')) + '</p>' +
        '<div class="vf-code-row"><input id="vfCode" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="______" aria-label="' + L5('6자리 코드', '6-digit code', 'Mã 6 số', '6桁コード', '6 位數驗證碼') + '"><button type="button" class="vf-btn" data-vsend>' + L5('코드 받기', 'Send code', 'Gửi mã', 'コードを送る', '傳送驗證碼') + '</button></div>' +
        '<button type="button" class="vf-btn primary" data-vcode>' + L5('코드 확인', 'Check code', 'Kiểm tra mã', 'コードを確認', '確認驗證碼') + '</button>' +
      '</div>' +
      '<p class="vf-note">' + L5('문자 발송과 Google 연동은 아직 준비 중이에요. 누르면 담당자에게 확인 요청만 남아요.', 'Text messages and the Google link are still being set up. Tapping only leaves a check request for our staff.', 'Gửi tin nhắn và liên kết Google đang được chuẩn bị. Bấm chỉ để lại yêu cầu cho nhân viên.', 'SMS送信とGoogle連携は準備中です。押すと担当者への確認依頼だけが残ります。', '簡訊發送與 Google 串接還在準備中。按下只會留下給專人的確認請求。') + '</p>';
  }
  function owVerifyKrSubmit(e, f) {
    e.preventDefault();
    if (owVerifyKrBusy) return;
    const bizno = String((f.bizno && f.bizno.value) || '').replace(/\D/g, '');
    const ceo = String((f.ceo && f.ceo.value) || '').trim();
    const opendate = String((f.opendate && f.opendate.value) || '').trim();
    if (bizno.length !== 10) { toast(L5('사업자등록번호 10자리를 확인해 주세요.', 'Please enter the 10-digit business number.', 'Vui lòng nhập mã số doanh nghiệp 10 số.', '事業者登録番号10桁を確認してください。', '請確認 10 位數營業登記號。')); return; }
    if (!ceo) { toast(L5('대표자명을 적어 주세요.', 'Please enter the representative name.', 'Vui lòng nhập tên người đại diện.', '代表者名を入力してください。', '請填代表人姓名。')); return; }
    if (!opendate) { toast(L5('개업일자를 골라 주세요.', 'Please choose the opening date.', 'Vui lòng chọn ngày mở cửa.', '開業日を選んでください。', '請選擇開業日期。')); return; }
    /* 국세청 사업자등록정보 진위확인·상태조회(POST /v1/kamf/biz/verify) —
       일치해도 자동으로 공개(verified)로 바꾸지 않는다. 번호만으로 남의 가게를 가로채지 못하게
       최종 공개는 매장 전화 인증 확인 후. API 가 꺼져 있으면(활용승인 전) 지금처럼 검토 요청만 접수. */
    const btn = f.querySelector('button[type="submit"]');
    const btnLabel = btn ? btn.textContent : '';
    const baseReq = { at: new Date().toISOString(), kind: 'kr', method: 'nts_biz', bizno: bizno, ceo: ceo, opendate: opendate, status: 'requested' };
    const finish = function (done, req) {
      owVerifyReqSet(req);
      owVerifyDone = done;
      renderVerify();
      try { renderOwnerBanner(); renderOwnerHome(); } catch (e2) {}
    };
    const fallbackDone = L5('확인 요청을 접수했어요. 담당자가 국세청 정보와 대조해 확인한 뒤 공개로 바꿔 드려요. 지금은 체험 모드예요.', 'Your check request is received. Our staff will compare it with the national-tax records and switch it to public. You are still in trial mode for now.', 'Đã nhận yêu cầu. Nhân viên sẽ đối chiếu với thông tin thuế rồi chuyển sang công khai. Hiện vẫn là chế độ thử.', '確認依頼を受け付けました。担当者が国税庁の情報と照合してから公開に切り替えます。今は体験モードです。', '已收到確認請求。專人會與國稅廳資料核對後轉為公開。目前仍是體驗模式。');
    owVerifyKrBusy = true;
    if (btn) { btn.disabled = true; btn.textContent = L5('국세청에 확인하는 중…', 'Checking with the national tax service…', 'Đang kiểm tra với cơ quan thuế…', '国税庁に確認中…', '正在向國稅廳確認…'); }
    fetch(NTS_BIZ_API + '/verify', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ biz_no: bizno, ceo_name: ceo, open_date: opendate, store_key: plKey() || undefined })
    }).then(function (r) {
      return r.json().then(function (j) { return { status: r.status, j: j || {} }; });
    }).then(function (res) {
      owVerifyKrBusy = false;
      if (btn) { btn.disabled = false; btn.textContent = btnLabel; }
      const j = res.j || {};
      if (res.status === 409 || j.error === 'store_owned_by_another_member') {
        owVerifyDone = L5('이미 다른 계정에 연결된 매장이에요. 번호만으로는 연결할 수 없고, 기존 소유자 확인이 필요해요.', 'This store is already linked to another account. A number alone cannot claim it — the existing owner must confirm.', 'Quán này đã được liên kết với tài khoản khác. Chỉ mã số thì không thể liên kết — cần chủ quán hiện tại xác nhận.', 'この店舗はすでに別のアカウントに連携されています。番号だけでは連携できず、現在の所有者の確認が必要です。', '這家店已連結到其他帳號。只憑號碼無法連結，需要現有店主確認。');
        renderVerify();
        return;
      }
      if (j.available && j.verified === true) {
        const st = String((j.business && j.business.state) || '');
        const nts = { available: true, verified: true, state: st, state_label: (j.business && j.business.state_label) || '', checked_at: j.time || '' };
        if (j.business_active) {
          finish(L5('국세청 사업자등록정보와 일치해요(계속사업자). 다만 번호만으로 다른 사람의 가게를 연결할 수 없어서, 최종 공개는 매장 전화 인증 확인 후에 열려요. 지금은 체험 모드예요.', 'It matches the national tax business records (an active business). Still, a number alone cannot claim someone else’s store — the final public listing opens after phone verification of the store. You are in trial mode for now.', 'Khớp với hồ sơ doanh nghiệp của cơ quan thuế (đang hoạt động). Tuy nhiên một mình mã số không thể liên kết quán của người khác — việc công khai cuối cùng mở sau khi xác minh số điện thoại của quán. Hiện bạn vẫn ở chế độ thử.', '国税庁の事業者情報と一致しました（継続事業者）。ただし番号だけで他人の店舗は連携できないため、最終的な公開は店舗の電話認証後に開きます。今は体験モードです。', '與國稅廳營業登記資料一致（持續營業者）。不過單憑號碼無法連結別人的店家 —— 最終公開會在店家電話驗證後開啟。目前仍為體驗模式。'), Object.assign({}, baseReq, { nts: nts }));
          return;
        }
        const w = st === 'suspended' ? { ko: '휴업자', en: 'suspended', vi: 'tạm nghỉ', ja: '休業者', zh: '停業者' }
          : st === 'closed' ? { ko: '폐업자', en: 'closed', vi: 'đã đóng cửa', ja: '廃業者', zh: '歇業者' }
          : { ko: '휴업·폐업', en: 'suspended or closed', vi: 'tạm nghỉ hoặc đóng cửa', ja: '休業・廃業', zh: '停業或歇業' };
        finish(
          L5('국세청 확인 결과 ' + w.ko + ' 상태로 확인돼요. 자동으로 공개를 바꿀 수 없어 담당자가 직접 확인한 뒤 공개로 바꿔 드려요. 지금은 체험 모드예요.', 'The national tax records show this business as ' + w.en + '. It cannot be switched to public automatically — our staff will check it and switch it. You are in trial mode for now.', 'Hồ sơ thuế quốc gia ghi doanh nghiệp này ở trạng thái ' + w.vi + '. Không thể tự chuyển sang công khai — nhân viên sẽ kiểm tra rồi chuyển. Hiện vẫn là chế độ thử.', '国税庁の情報では「' + w.ja + '」の状態です。自動で公開に切り替えられないため、担当者が確認してから公開に切り替えます。今は体験モードです。', '國稅廳資料顯示為「' + w.zh + '」狀態。無法自動轉為公開，專人確認後會轉為公開。目前仍為體驗模式。'),
          Object.assign({}, baseReq, { nts: nts, status: 'manual_review' })
        );
        return;
      }
      if (j.available && j.verified === false) {
        owVerifyDone = L5('입력한 사업자등록번호·대표자명·개업일자가 국세청 사업자등록정보와 일치하지 않아요. 사업자등록증의 값을 다시 확인해 주세요.', 'The business number, representative name and opening date do not match the national tax records. Please check the values on your business registration.', 'Mã số doanh nghiệp, tên người đại diện và ngày mở cửa không khớp với hồ sơ thuế quốc gia. Vui lòng kiểm tra lại giấy đăng ký kinh doanh.', '事業者登録番号・代表者名・開業日が国税庁の事業者情報と一致しません。事業者登録証の値を確認してください。', '營業登記號、代表人姓名、開業日與國稅廳營業登記資料不一致。請再確認營業登記證上的內容。');
        renderVerify();
        return;
      }
      /* 국세청 자동 확인이 꺼져 있거나(활용승인 전) 응답 오류 — 지금처럼 검토 요청으로 접수 */
      finish(fallbackDone, baseReq);
    }).catch(function () {
      owVerifyKrBusy = false;
      if (btn) { btn.disabled = false; btn.textContent = btnLabel; }
      finish(fallbackDone, baseReq);
    });
  }

  /* 사장님 모드 서랍 — 딱 2축(내부·외부 AI 매니저)과 손님 화면 복귀만. 다른 사이트 링크는 두지 않는다. */
  function renderOwnerDrawer() {
    if (window.KAMF_DW_OWNER && window.KAMF_DW_OWNER.isActive()) { window.KAMF_DW_OWNER.renderDrawer(); return; }
    const nav = document.querySelector('#owDrawerNav');
    const title = document.querySelector('#drawerTitle');
    const sub = document.querySelector('#drawerSub');
    if (title) title.textContent = L5('내 매장', 'My store', 'Quán của tôi', '自店', '我的店家');
    if (sub) sub.textContent = '';
    if (!nav) return;
    const verified = kamfIsVerified();
    function row(ico, label, attrs) {
      return '<button type="button" class="dw-item" ' + attrs + '>' +
        '<span class="dw-emo" aria-hidden="true">' + ico + '</span>' +
        '<span class="dw-txt"><b>' + label + '</b></span></button>';
    }
    const inner = [
      ['📅', L5('손님 예약·문의 보기', 'Guest bookings & questions', 'Đặt chỗ & câu hỏi', '予約・問い合わせ', '客人預約與詢問'), 'data-ow="reserve"'],
      ['📝', L5('가게 정보·메뉴 고치기', 'Edit store info & menu', 'Sửa thông tin & thực đơn', '店舗情報・メニュー', '店家資訊與菜單'), 'data-ow="edit"'],
      ['🧾', L5('손님 질문지', 'Guest questions', 'Câu hỏi cho khách', 'お客様への質問', '客人問題'), 'data-ow="intake"'],
      ['🗂️', L5('단골 관리', 'Regulars', 'Khách quen', '常連管理', '常客管理'), 'data-ow="crm"'],
      ['📊', L5('주변 가게와 비교하기', 'Compare nearby shops', 'So sánh quán quanh đây', '周りのお店と比べる', '與附近店家比較'), 'data-ow="area"'],
      ['🤖', L5('가게 안내 AI 써보기', 'Try the store AI', 'Thử AI của quán', 'お店のAIを試す', '試用店家 AI'), 'data-ow="ai"']
    ];
    const outer = [
      ['⭐', L5('평점·리뷰 보기', 'Ratings & reviews', 'Điểm & đánh giá', '評価・口コミ', '評分與評論'), 'data-ow="reviews"'],
      ['📄', L5('AI 검색이 읽는 내 가게 정보', 'What AI search reads', 'Thông tin AI đọc', 'AI検索が読む情報', 'AI 搜尋讀取的資訊'), 'data-aropen'],
      ['🗺️', L5('지도 정보 고치기', 'Fix map info', 'Sửa thông tin bản đồ', '地図情報を直す', '修改地圖資訊'), 'data-ow="edit"']
    ];
    nav.innerHTML =
      '<button type="button" class="dw-item" data-ow="owner" style="margin-bottom:6px">' +
        '<span class="dw-emo" aria-hidden="true">🏠</span>' +
        '<span class="dw-txt"><b>' + L5('사장님 홈', 'Owner home', 'Trang chủ chủ quán', 'オーナーホーム', '老闆首頁') + '</b></span></button>' +
      '<div class="dw-verify ' + (verified ? 'is-ok' : 'is-trial') + '">' + (verified
        ? '✓ ' + L5('인증 완료', 'Verified', 'Đã xác minh', '認証済み', '已驗證')
        : L5('테스트 체험 중 · 공개 화면 미반영', 'Test trial · not shown to guests', 'Đang thử nghiệm · chưa đăng cho khách', 'テスト体験中 · 公開画面は未反映', '測試體驗中 · 公開畫面未反映')) + '</div>' +
      '<p class="dw-kicker is-main">🏠 ' + L5('내부 AI 매니저', 'Inside AI manager', 'Trợ lý AI bên trong', '内側のAIマネージャー', '內部 AI 經理') + '</p>' +
      inner.map(function (r) { return row(r[0], r[1], r[2]); }).join('') +
      '<p class="dw-kicker is-main">🌐 ' + L5('외부 AI 매니저', 'Outside AI manager', 'Trợ lý AI bên ngoài', '外側のAIマネージャー', '外部 AI 經理') + '</p>' +
      outer.map(function (r) { return row(r[0], r[1], r[2]); }).join('') +
      '<div class="dw-sep" role="separator"></div>' +
      '<button type="button" class="dw-item" data-setguest>' +
        '<span class="dw-emo" aria-hidden="true">↩</span>' +
        '<span class="dw-txt"><b>' + L5('손님 화면으로 돌아가기', 'Back to the guest screen', 'Về màn hình khách', 'お客様画面に戻る', '回到顧客畫面') + '</b></span></button>';
  }

  /* 사장님 홍보물 초안 — 매장 정보로 만든 문장. 게시는 사장님이 직접 한다. */
  function owPromoText() {
    const d = plData();
    const nm = T(d.name);
    const menu = menuTopList(d).slice(0, 2).map(function (m) { return T(m.n) + ' ' + menuFirst(m); }).join(' · ');
    return L5(
      '[' + nm + '] ' + T(d.area) + '\n' +
      (menu ? menu + '\n' : '') +
      T(d.hours.open) + '–' + T(d.hours.close) + ' · ' + d.phone + '\n' +
      'AI 비서에게 물어보면 메뉴·영업시간·예약을 바로 확인합니다. KAMF(kamf.aidodo.kr)에서 보세요.',
      '[' + nm + '] ' + T(d.area) + '\n' +
      (menu ? menu + '\n' : '') +
      T(d.hours.open) + '–' + T(d.hours.close) + ' · ' + d.phone + '\n' +
      'Ask your AI assistant and it checks the menu, hours and booking right away. See it on KAMF (kamf.aidodo.kr).',
      '[' + nm + '] ' + T(d.area) + '\n' +
      (menu ? menu + '\n' : '') +
      T(d.hours.open) + '–' + T(d.hours.close) + ' · ' + d.phone + '\n' +
      'Hỏi trợ lý AI để kiểm tra thực đơn, giờ mở và đặt chỗ ngay. Xem trên KAMF (kamf.aidodo.kr).',
      '[' + nm + '] ' + T(d.area) + '\n' +
      (menu ? menu + '\n' : '') +
      T(d.hours.open) + '–' + T(d.hours.close) + ' · ' + d.phone + '\n' +
      'AI秘書に聞くとメニュー・営業時間・予約をすぐ確認できます。KAMF（kamf.aidodo.kr）でご覧ください。',
      '[' + nm + '] ' + T(d.area) + '\n' +
      (menu ? menu + '\n' : '') +
      T(d.hours.open) + '–' + T(d.hours.close) + ' · ' + d.phone + '\n' +
      '問您的 AI 助理，就能立即確認菜單、營業時間與訂位。請在 KAMF（kamf.aidodo.kr）查看。');
  }
  function owPromoPaint() {
    const out = document.getElementById('owPromoOut');
    if (!out) return '';
    const txt = owPromoText();
    out.innerHTML = '<pre class="ow-promo-pre" data-owpromo-text="' + esc(txt) + '">' + esc(txt) + '</pre>' +
      '<p class="ow-note">' + L5('인스타그램·네이버 블로그·문자에 붙여 넣어 쓰세요.', 'Paste it into Instagram, a Naver blog post or a text message.', 'Dán vào Instagram, blog Naver hoặc tin nhắn.', 'Instagram・Naverブログ・メッセージに貼り付けてお使いください。', '可貼到 Instagram、Naver 部落格或訊息使用。') + '</p>';
    return txt;
  }

  function openPlaceDrawer() {
    const dr = document.querySelector('#placeDrawer');
    const v = document.querySelector('#placeVeil');
    const b = document.querySelector('#placeMenuBtn');
    if (!dr || !dr.hidden) return;
    dr.hidden = false;
    if (v) v.hidden = false;
    requestAnimationFrame(function () { dr.classList.add('on'); if (v) v.classList.add('on'); });
    if (b) b.setAttribute('aria-expanded', 'true');
    document.body.classList.add('dw-open');
    try { dfHistPushOverlay('drawer:place'); } catch (e) {}
  }
  function closePlaceDrawer() {
    const dr = document.querySelector('#placeDrawer');
    const v = document.querySelector('#placeVeil');
    const b = document.querySelector('#placeMenuBtn');
    if (!dr || dr.hidden) return;
    dr.classList.remove('on');
    if (v) v.classList.remove('on');
    setTimeout(function () { dr.hidden = true; if (v) v.hidden = true; }, 250);
    if (b) b.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('dw-open');
  }

  /* 상단 로그인 진입은 하나로 — SSO 위젯과 「사장님 로그인」이 둘 다 로그인 링크를 보이면 중복이라,
     위젯은 로그인한 뒤(이름·계정 메뉴)에만 보이고 로그인 전에는 사장님 로그인 버튼 하나로 안내한다.
     (위젯은 open shadow root 로 그려져 페이지 CSS 로 못 가리므로 호스트를 감춘다 — 상태는 이벤트로 받는다.) */
  function tidyAccountWidget(member) {
    const host = document.getElementById('aidodoAccount');
    if (!host) return;
    host.style.display = member ? '' : 'none';
    host.setAttribute('data-kamf-login', member ? 'member' : 'guest');
    /* 2026-12-22 의장 지시 — 헤더에 전환 버튼은 딱 1개: 로그인 전에는 「사장님 등록(인증)」,
       로그인 후에는 「내 매장」. (프로필 배지 옆에서 언제든 손님 ↔ 내 매장을 오간다.) */
    const loginBtn = document.getElementById('ownerLoginBtn');
    if (loginBtn) {
      loginBtn.hidden = false;
      const l1 = loginBtn.querySelector('[data-pl="login"]');
      const l2 = loginBtn.querySelector('[data-pl="loginShort"]');
      if (l1) l1.textContent = member ? L5('내 매장', 'My store', 'Quán của tôi', '自店', '我的店家') : L5('사장님 등록(인증)', 'Owner sign-up', 'Đăng ký chủ quán', 'オーナー登録（認証）', '老闆註冊（認證）');
      if (l2) l2.textContent = member ? L5('내 매장', 'My store', 'Quán của tôi', '自店', '我的店家') : L5('사장님 등록', 'Owner', 'Chủ quán', 'オーナー登録', '老闆註冊');
      loginBtn.setAttribute('title', member ? L5('내 매장 관리로 가기', 'Go to my store', 'Đến quán của tôi', '自店の管理へ', '前往我的店家') : L5('사장님 등록(인증)', 'Owner sign-up', 'Đăng ký chủ quán', 'オーナー登録（認証）', '老闆註冊（認證）'));
    }
    document.body.classList.toggle('pl-sso-member', !!member);
    try { if (typeof fitPlaceHeader === 'function') fitPlaceHeader(); } catch (e) {}
    try { if (typeof fitAccountWidgetShadow === 'function') fitAccountWidgetShadow(); } catch (e) {}
  }
  tidyAccountWidget(false);

  /* 모바일 390px 헤더 — 계정 위젯의 MY 배지(.aw-my)까지 나오면 사장님 모드 헤더가 넘치므로,
     430px 이하에서는 배지를 숨긴다(위젯 open shadow root 에 스타일만 주입, 2026-12-19).
     데스크톱에서도 MY 배지 때문에 사장님 헤더가 넘치는 경우(비한국어 라벨)에만 그때 배지를 줄인다. */
  function fitAccountWidgetShadow() {
    var base = '@media (max-width:430px){.aw-btn{gap:4px;padding:0 7px}.aw-my{display:none}}';
    var hosts = document.querySelectorAll('[data-aidodo-account]');
    hosts.forEach(function (host) {
      if (!host.shadowRoot) return;
      var st = host.shadowRoot.querySelector('style[data-kamf-fit]');
      if (!st) { st = document.createElement('style'); st.setAttribute('data-kamf-fit', ''); host.shadowRoot.appendChild(st); }
      if (st.textContent !== base) st.textContent = base;
    });
    var ownerApp = document.getElementById('ownerApp');
    var hdr = document.querySelector('#ownerApp .hdr-in');
    if (ownerApp && !ownerApp.hidden && hdr && hdr.scrollWidth > hdr.clientWidth + 1) {
      hosts.forEach(function (host) {
        if (!host.shadowRoot) return;
        var st = host.shadowRoot.querySelector('style[data-kamf-fit]');
        if (st) st.textContent = base + '.aw-my{display:none}';
      });
    }
  }
  (function watchAccountShadow() {
    var tries = 0, tmr = setInterval(function () {
      try { fitAccountWidgetShadow(); } catch (e) {}
      var hosts = document.querySelectorAll('[data-aidodo-account]');
      var ready = hosts.length > 0 && Array.prototype.every.call(hosts, function (h) { return !!h.shadowRoot; });
      if (ready || ++tries > 100) clearInterval(tmr);
    }, 100);
    document.addEventListener('aidodo:account', function () { setTimeout(function () { try { fitAccountWidgetShadow(); } catch (e) {} }, 0); });
    window.addEventListener('resize', function () { clearTimeout(watchAccountShadow._t); watchAccountShadow._t = setTimeout(function () { try { fitAccountWidgetShadow(); } catch (e) {} }, 120); });
  })();

  /* AIDODO 통합 로그인 상태 — 상단 위젯(window.aidodoAccount)의 SSO 세션을 읽는다. */
  function aidodoSessionNow() {
    try {
      var acc = window.aidodoAccount;
      var s = acc && acc.getSession ? acc.getSession() : null;
      return s && s.authenticated ? s : null;
    } catch (e) { return null; }
  }
  function sessionAllowsOwner(s) {
    if (!s) return false;
    const user = s.user || {};
    const roles = Array.isArray(s.roles) ? s.roles : [];
    const detail = Array.isArray(s.rolesDetail) ? s.rolesDetail.map(function (r) { return r && r.code; }) : [];
    let testRole = '';
    try { testRole = sessionStorage.getItem('aidodo.test.role') || ''; } catch (e) { testRole = ''; }
    return Boolean(user.isAdmin) || user.role === 'owner' || user.role === 'admin' ||
      roles.indexOf('owner') >= 0 || roles.indexOf('admin') >= 0 ||
      detail.indexOf('owner') >= 0 || detail.indexOf('admin') >= 0 ||
      (Boolean(s.canTestAllRoles) && testRole === 'owner');
  }

  /* KAMF 사이트 안 로그아웃 — 캄프 로컬 상태(모드·캐시)와 통합 SSO 세션을 함께 지우고
     즉시 손님 화면으로 전환한다(새로고침해도 사장님 화면으로 돌아오지 않는다). */
  function kamfSignedOutCleanup() {
    ownerGate.allowed = false;
    ownerGate.pending = false;
    ownerGate.redirected = false;
    try { sessionStorage.removeItem('kamf.mode'); sessionStorage.removeItem('kamf.afterLogin'); sessionStorage.removeItem('aidodo.test.role'); } catch (e) {}
    try {
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const k = sessionStorage.key(i);
        if (k && (k.indexOf('kamf.') === 0 || k.indexOf('aidodo.sso') === 0)) sessionStorage.removeItem(k);
      }
    } catch (e) {}
    try {
      for (let j = localStorage.length - 1; j >= 0; j--) {
        const k2 = localStorage.key(j);
        if (k2 && (k2.indexOf('kamf.') === 0 || k2.indexOf('kamf_') === 0 || k2 === 'aidodo.sso.session')) localStorage.removeItem(k2);
      }
    } catch (e) {}
    try { closeModal('loginModal'); } catch (e) {}
    try {
      const u = new URL(location.href);
      u.searchParams.delete('mode');
      if (u.hash) u.hash = '';
      history.replaceState({ kamf: 'dir', q: '', chip: '', sit: '' }, '', u.pathname + (u.search || '') + (u.hash || ''));
    } catch (e) {}
    try { if (mode === 'owner') setMode('guest', { noHistory: true, keepView: true }); else renderGuest(); } catch (e) {}
    try { renderOwnerBanner(); } catch (e) {}
  }
  async function kamfLogout() {
    try { if (window.aidodoAccount && window.aidodoAccount.logout) await window.aidodoAccount.logout(); } catch (e) {}
    try {
      await fetch('https://api.aidodo.kr/v1/auth/logout', { method: 'POST', credentials: 'include', headers: { accept: 'application/json' } });
    } catch (e) {}
    kamfSignedOutCleanup();
    try { renderLogin(); } catch (e) {}
    try { toast(L5('로그아웃했습니다. 손님 화면으로 전환했습니다.', 'Signed out. Switched to the guest view.', 'Đã đăng xuất. Chuyển sang giao diện khách.', 'ログアウトしました。お客様画面に切り替えました。', '已登出，並切換至顧客畫面。')); } catch (e) {}
  }

  /* ?mode=owner 게이트 — 로그인한 사장님·관리자만 사장님 화면을 연다.
     비로그인이면 설명서 모달을 거치지 않고 바로 통합 로그인(account/?site=kamf&next=?mode=owner)으로 보낸다.
     로그인은 했지만 사장님 권한이 없으면 권한 안내 모달을 보여 준다. */
  const ownerGate = { allowed: false, pending: false, redirected: false };
  function goConsentLogin(url) {
    try { sessionStorage.setItem('kamf.afterLogin', 'owner'); } catch (e) {}
    location.href = url;
  }
  async function openOwnerGate() {
    if (ownerGate.pending) return false;
    ownerGate.pending = true;
    let acc = window.aidodoAccount;
    let s = aidodoSessionNow();
    const widgetVerified = function () {
      try { return !!(window.aidodoAccount && window.aidodoAccount.isVerified && window.aidodoAccount.isVerified()); } catch (e) { return false; }
    };
    /* 계정 위젯이 서버에서 세션을 확인할 때까지 기다린다(캐시된 옛 세션으로 권한을 판단하지 않는다).
       위젯이 없거나 늦으면 1초 뒤 직접 refresh 로 확인한다. */
    const t0 = Date.now();
    while (Date.now() - t0 < 2600) {
      acc = window.aidodoAccount;
      s = aidodoSessionNow();
      if (widgetVerified()) break;
      if (acc && acc.refresh && Date.now() - t0 > 900) {
        try { const fresh = await acc.refresh(); if (fresh && fresh.authenticated) s = fresh; } catch (e) { /* 확인 실패 → 아래 판정 */ }
        break;
      }
      if (!acc && Date.now() - t0 > 1200) break;
      await new Promise(function (r) { setTimeout(r, 120); });
    }
    /* 로그인은 있는데 사장님 권한이 없다면, 역할을 방금 추가했을 수 있으니 서버 세션을 한 번 더 확인한다. */
    if (s && s.authenticated && !sessionAllowsOwner(s) && acc && acc.refresh) {
      try { const fresh = await acc.refresh(); if (fresh && fresh.authenticated) s = fresh; } catch (e) { /* 그대로 판정 */ }
    }
    ownerGate.pending = false;
    /* 2026-12-22 의장 지시 — 로그인만 하면 누구나 1초 만에 「내 매장 체험」으로 들어온다.
       (사장님 역할이 없어도 체험은 열어 주고, 손님 화면 공개는 인증 시트를 거친다.) */
    if (s && s.authenticated) {
      ownerGate.allowed = true;
      setMode('owner', { noHistory: true });
      const hv = HASH_VIEW[(location.hash || '').toLowerCase()] || 'owner';
      if (hv !== 'owner' && VIEWS.indexOf(hv) >= 0 && hv !== 'dir') switchView(hv, { noHash: true });
      renderOwnerBanner();
      return true;
    }
    ownerGate.allowed = false;
    if (mode === 'owner') setMode('guest', { keepView: true, noHistory: true });
    /* 비로그인 — 설명서 모달 없이 통합 로그인으로 바로 이동 */
    if (!ownerGate.redirected) {
      ownerGate.redirected = true;
      /* 로그인 뒤 같은 주소(?mode=owner&store_key=…)로 돌아오게 한다 — 디자인웍스 사장님 모드 연결 (2026-12-27) */
      goConsentLogin(kamfAccountUrl(location.origin + location.pathname + location.search));
    }
    return false;
  }
  async function openLogin() {
    /* 이미 통합 로그인한 사장님·관리자면 KAMF 사장님 관리 화면(?mode=owner)으로 바로 들어간다. */
    let s = aidodoSessionNow();
    const acc = window.aidodoAccount;
    /* 위젯이 아직 서버 확인 전이면 새로 조회한다(캐시된 옛 세션으로 판단하지 않는다). */
    if (acc && acc.refresh && acc.isVerified && !acc.isVerified()) {
      try {
        const fresh = await acc.refresh();
        if (fresh && fresh.authenticated) s = fresh;
      } catch (e) { /* 로그인 확인 실패 → 로그인으로 */ }
    }
    if (s && s.authenticated) { ownerGate.allowed = true; setMode('owner'); return; }   /* 로그인만 하면 내 매장 체험으로 */
    /* 비로그인 — 로그인 버튼을 누르면 설명서 모달 없이 통합 로그인 화면으로 바로 이동 */
    goConsentLogin(kamfAccountUrl(KAMF_OWNER_URL));
  }
  /* 권한 없음 모달에서 바로 사장님 역할을 추가한다 — 추가되면 세션을 새로 받아 사장님 화면을 연다. */
  function addOwnerRoleFromModal(btn) {
    if (!btn || btn.disabled) return;
    const msg = document.getElementById('lgMemberMsg');
    const old = btn.textContent;
    btn.disabled = true; btn.textContent = L5('추가하는 중…', 'Adding…', 'Đang thêm…', '追加中…', '新增中…');
    if (msg) msg.textContent = '';
    fetch('https://api.aidodo.kr/v1/account/roles', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ role: 'owner', site: 'kamf' })
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        if (!x.ok) throw new Error((x.d && x.d.error) || 'failed');
        const acc = window.aidodoAccount;
        return (acc && acc.refresh ? acc.refresh() : Promise.resolve(null)).then(function (fresh) {
          btn.disabled = false; btn.textContent = old;
          const now = (fresh && fresh.authenticated) ? fresh : aidodoSessionNow();
          if (sessionAllowsOwner(now)) {
            closeModal('loginModal');
            ownerGate.allowed = true;
            setMode('owner');
            toast(L5('사장님 역할을 추가했습니다 — 사장님 화면을 엽니다.', 'Owner role added — opening the owner screen.', 'Đã thêm vai trò chủ quán — đang mở màn hình chủ quán.', 'オーナー権限を追加しました — オーナー画面を開きます。', '已新增老闆角色 —— 正在開啟老闆畫面。'));
            return;
          }
          if (msg) msg.textContent = L5('역할은 추가되었습니다. KAMF MY에서 확인한 뒤 다시 열어 주세요.', 'The role was added. Check KAMF MY and open this screen again.', 'Đã thêm vai trò. Hãy kiểm tra ở KAMF MY rồi mở lại.', '権限は追加されました。KAMF MYで確認して再度開いてください。', '角色已新增，請在 KAMF MY 確認後再開啟此畫面。');
        });
      })
      .catch(function () {
        btn.disabled = false; btn.textContent = old;
        if (msg) msg.textContent = L5('역할을 추가하지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 'Could not add the role. Please try again in a moment.', 'Không thêm được vai trò. Vui lòng thử lại sau.', '権限を追加できませんでした。しばらくして再度お試しください。', '無法新增角色，請稍後再試。');
      });
  }
  function openShare() {
    renderShare();
    openModal('shareModal');
  }
  function openAiRead() {
    renderAiRead();
    openModal('aiReadModal');
  }

  function plGoTab(k) {
    if (PL_TAB_KEYS.indexOf(k) < 0) k = 'home';
    plTab = k;
    plView = 'store';
    closePlaceDrawer();
    renderGuest();
    try {
      history.replaceState(null, '', location.pathname + location.search + '#store-' + plStore + (k === 'home' ? '' : '/' + k));
    } catch (e) {}
    const t = document.querySelector('.pl-tabs');
    if (t) window.scrollTo(0, Math.max(0, t.getBoundingClientRect().top + window.pageYOffset - 61));
  }

  function plOpenStore(id, tab) {
    if (!PLACE_DATA[id]) id = 'seoul';
    plStore = id;
    plView = 'store';
    plTab = (tab && PL_TAB_KEYS.indexOf(tab) >= 0) ? tab : 'home';
    plReview = { rating: 0, note: '', draft: null, author: '', save: null, saving: false };
    resetPlChats();
    closePlaceDrawer();
    renderGuest();
    try {
      const target = location.pathname + location.search + '#store-' + id + (plTab === 'home' ? '' : '/' + plTab);
      const cur = location.pathname + location.search + location.hash;
      /* 매장 상세는 기록을 쌓아 뒤로가기로 매장 지도(원점)에 돌아오게 한다. */
      if (target !== cur) dfHistPushOther({ kamf: 'store', store: id }, target);
      else history.replaceState({ kamf: 'store', store: id }, '', target);
    } catch (e) {}
    window.scrollTo(0, 0);
  }

  /* 원점 = 고객용 첫 화면(매장 지도). opts.focus 에 매장 키를 주면 그 좌표로 줌인한다. */
  function plBackToDir(opts) {
    opts = opts || {};
    const focusKey = (opts.focus && PLACE_DATA[opts.focus]) ? opts.focus : null;
    plView = 'dir';
    dfPendingFocus = focusKey;
    closePlaceDrawer();
    if (mode === 'owner') setMode('guest', { keepView: true });
    else renderGuest();
    /* 첫 화면으로 돌아오는 버튼으로도 손님 지도 기준 항목(dir)을 유지한다. */
    try { history.replaceState({ kamf: 'dir', q: '', chip: '', sit: '' }, '', location.pathname + location.search + '#directory'); } catch (e) {}
    setTimeout(function () {
      if (focusKey) return;  /* 지도 쪽(dfInitMap)에서 지도로 스크롤한다 */
      const t = document.getElementById('dfFind');
      if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' });
      else window.scrollTo(0, 0);
    }, 60);
  }

  function plTabFromHash() {
    const h = (location.hash || '').toLowerCase();
    if (h === '#menu') return 'menu';
    if (h === '#reserve' || h === '#book' || h === '#booking') return 'reserve';
    if (h === '#info' || h === '#place-info') return 'info';
    if (h === '#home' || h === '#place') return 'home';
    return 'home';
  }

  /* ---------------- 평점·리뷰 분석 (사장님 추가 메뉴) ---------------- */
  const RV_PLATFORMS = [
    { k: 'google', name: 'Google Place', ex: { rating: '4.2', count: '128', trend: [9, 12, 15, 11, 18, 14] } },
    { k: 'naver', name: 'NAVER Place', ex: { rating: '4.4', count: '312', trend: [22, 26, 31, 28, 35, 30] } }
  ];

  function rvExample(p) {
    const max = Math.max.apply(null, p.ex.trend);
    return '<div class="rv-example">' +
      '<p class="rv-ex-tag">' + L5('체험 예시 · 실제 데이터 아님', 'Demo example · not real data', 'Ví dụ thử · không phải dữ liệu thật', '体験例 · 実データではありません', '體驗範例 · 非真實資料') + '</p>' +
      '<div class="rv-kpi">' +
        '<div><b>' + p.ex.rating + '</b><span>' + L5('평점 (예시)', 'Rating (example)', 'Điểm (ví dụ)', '評価（例）', '評分（範例）') + '</span></div>' +
        '<div><b>' + p.ex.count + '</b><span>' + L5('리뷰 수 (예시)', 'Reviews (example)', 'Số đánh giá (ví dụ)', '口コミ数（例）', '評論數（範例）') + '</span></div>' +
      '</div>' +
      '<div class="rv-trend">' + p.ex.trend.map(function (v) {
        return '<i style="height:' + Math.round((v / max) * 100) + '%"></i>';
      }).join('') + '</div>' +
      '<p class="rv-trend-cap">' + L5('최근 6개월 리뷰 수 추이 (예시)', 'Reviews over the last 6 months (example)', 'Số đánh giá 6 tháng gần đây (ví dụ)', '直近6か月の口コミ数（例）', '近 6 個月評論數（範例）') + '</p>' +
    '</div>';
  }

  function rvCard(p) {
    const on = !!rvDemo[p.k];
    const ext = (PLACE_DATA[plStore] && PLACE_DATA[plStore].external) ? PLACE_DATA[plStore].external[p.k] : null;
    const linked = !!(ext && (ext.url || typeof ext === 'string'));
    const url = linked ? (typeof ext === 'string' ? ext : ext.url) : (rvUrls[p.k] || '');
    const val = linked ? (typeof ext === 'string' ? L5('연결 완료', 'linked', 'đã liên kết', '連携済み', '已連結') : T(ext.value)) : L5('미연동 (매장 URL 연결 전)', 'Not linked (store URL pending)', 'Chưa liên kết (chờ URL quán)', '未連携（店舗URL接続前）', '未串接（店家 URL 待連結）');
    return '<article class="ow-card">' +
      '<h3>' + PL_ICON.chart + p.name + '</h3>' +
      '<p class="ow-sub">' + L5('평점 · 리뷰 수 · 최근 추이', 'Rating, review count and recent trend', 'Điểm, số đánh giá và xu hướng', '評価・口コミ数・最近の推移', '評分、評論數與近期趨勢') + '</p>' +
      '<div class="rv-status"><span class="ow-tag' + (linked ? '' : ' wait') + '">' + (linked ? L5('AI 연결 완료', 'AI linked', 'AI đã kết nối', 'AI連携済み', 'AI 已連結') : val) + '</span>' +
        (linked ? '<span class="ow-tag">' + esc(val) + '</span>' : '') + '</div>' +
      '<label class="ow-f" style="margin-top:10px">' + L5('매장 URL (선택 — 비워 두셔도 됩니다)', 'Store URL (optional — leave it blank)', 'URL quán (không bắt buộc — có thể để trống)', '店舗URL（任意 — 空欄で可）', '店家 URL（選填 — 可留空）') +
        '<input type="url" data-rvurl="' + p.k + '" value="' + esc(url) + '" placeholder="' + L5('AI가 상호·주소로 찾아 연결합니다', 'The AI finds it by name and address', 'AI tìm theo tên và địa chỉ', 'AIが店名・住所で探して連携します', 'AI 會依店名與地址尋找並連結') + '"></label>' +
      '<p class="ow-note" style="margin:6px 0 0">' + L5('사장님이 로그인해 무료로 시작하시면 상호·주소 기준으로 구글 지도·네이버 플레이스 URL과 영업정보를 AI가 직접 찾아 연결합니다. 직접 입력은 선택입니다.', 'Once the owner signs in, the AI finds and connects the Google Maps and Naver Place URLs and business details by name and address. Typing a URL yourself is optional.', 'Khi chủ quán đăng nhập, AI tự tìm và liên kết URL Google Maps, Naver Place cùng thông tin kinh doanh theo tên và địa chỉ. Tự nhập URL là tuỳ chọn.', 'オーナーがログインすれば、店名・住所をもとにGoogleマップとNaverプレイスのURL、営業情報をAIが探して連携します。URLの手入力は任意です。', '老闆登入後，AI 會依店名與地址找出 Google 地圖、Naver Place URL 與營業資訊並連結。自行輸入網址為選填。') + '</p>' +
      '<div class="pl-actions">' +
        '<button type="button" class="pl-btn" data-rvsave="' + p.k + '">' + L5('URL 저장', 'Save URL', 'Lưu URL', 'URLを保存', '儲存 URL') + '</button>' +
        '<button type="button" class="pl-btn' + (on ? ' p' : '') + '" data-rvdemo="' + p.k + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + (on ? L5('체험 예시 닫기', 'Hide the example', 'Đóng ví dụ', '体験例を閉じる', '關閉範例') : L5('체험 예시 보기', 'See the demo example', 'Xem ví dụ', '体験例を見る', '查看體驗範例')) + '</button>' +
      '</div>' +
      (on ? rvExample(p) : '<p class="ow-note">' + L5('URL을 연결하기 전에는 평점·리뷰를 수집하지 않습니다. 위 버튼은 화면 예시를 켜고 끄는 역할만 합니다.', 'No ratings or reviews are collected before a URL is linked. The button above only toggles a screen example.', 'Chưa liên kết URL thì không thu thập điểm hay đánh giá. Nút trên chỉ bật/tắt ví dụ trên màn hình.', 'URLを連携するまで評価・口コミは収集しません。上のボタンは画面例の表示切替だけです。', '連結 URL 前不會收集評分或評論。上方按鈕僅切換畫面範例。') + '</p>') +
    '</article>';
  }

  const RV_RULES = [
    { k: 'break', t: ['브레이크타임을 답변 첫 줄에 넣기', 'Put the break time on the first line', 'Đưa giờ nghỉ lên dòng đầu', '休憩時間を最初の行に入れる', '把休息時間放在回覆第一行'], d: ['리뷰에서 "몇 시부터 쉬는지" 문의가 반복됩니다.', 'Guests keep asking when the break starts.', 'Khách hỏi mãi về giờ nghỉ.', '「何時から休みか」の質問が繰り返されています。', '客人反覆詢問「幾點開始休息」。'] },
    { k: 'parking', t: ['주차는 "매장 문의"로 답하기', 'Answer parking as “ask the store”', 'Trả lời đỗ xe là “hỏi quán”', '駐車は「店舗へ確認」と答える', '停車一律回答「請洽店家」'], d: ['주차 가능 여부를 단정하지 않도록 답을 고정합니다.', 'Keeps the answer from promising parking that is not confirmed.', 'Tránh khẳng định về chỗ đỗ xe chưa xác nhận.', '駐車可否を断言しないよう回答を固定します。', '避免對停車位做出未確認的承諾。'] },
    { k: 'group', t: ['단체·루프탑 예약 키워드 보강', 'Strengthen group and rooftop booking keywords', 'Bổ sung từ khoá đặt nhóm, sân thượng', '団体・屋上予約のキーワードを補強', '補強團體、露台訂位關鍵字'], d: ['단체·루프탑 문의가 예약 답변에서 빠지지 않게 합니다.', 'Keeps group and rooftop wording in every booking answer.', 'Giữ nội dung nhóm và sân thượng trong câu trả lời đặt bàn.', '団体・屋上の文言が予約回答から抜けないようにします。', '讓團體與露台的說明不會漏在訂位回覆外。'] }
  ];

  function rvSuggestions() {
    return '<ul class="rv-sug">' + RV_RULES.map(function (r) {
      const on = plRules.indexOf(r.k) >= 0;
      return '<li><div class="rv-sug-t"><b>' + T(r.t) + '</b><span>' + T(r.d) + '</span></div>' +
        (on
          ? '<span class="ow-tag">' + L5('반영됨 · 체험', 'Applied · demo', 'Đã áp dụng · thử', '反映済み · 体験', '已套用 · 體驗') + '</span>'
          : '<button type="button" class="pl-btn" data-rule="' + r.k + '">' + L5('AI 답변 규칙에 반영', 'Apply to AI answers', 'Áp dụng cho câu trả lời AI', 'AI回答ルールに反映', '套用到 AI 回覆規則') + '</button>') +
        '</li>';
    }).join('') + '</ul>';
  }

  function renderOwnerReviews() {
    const host = document.querySelector('#ownerReviews');
    if (!host) return;
    if (owDemoIsOn()) { renderOwnerReviewsDemo(host); return; }
    if (!plData()) { host.innerHTML = owNoStorePanel('reviews'); return; }
    const ik = (window.KAMF_IKSAN && window.KAMF_IKSAN.ready())
      ? window.KAMF_IKSAN.ownerStats(PLACE_DATA.seoul.lat, PLACE_DATA.seoul.lng, '한식')
      : null;
    if (!ik && window.KAMF_IKSAN && !window.__ikReviewsLoading) {
      window.__ikReviewsLoading = true;
      window.KAMF_IKSAN.load('iksan').then(function () {
        if (window.KAMF_IKSAN.ready() && mode === 'owner' && activeView === 'reviews') renderOwnerReviews();
      });
    }
    host.innerHTML = '' +
      '<div class="ow-head">' +
        '<p class="eyebrow">' + L5('평점 · 리뷰 분석', 'Ratings and review analysis', 'Điểm và phân tích đánh giá', '評価・口コミ分析', '評分 · 評論分析') + '</p>' +
        '<h2>' + L5('구글·네이버 평점과 리뷰를 한곳에서', 'Google and Naver ratings and reviews in one place', 'Điểm và đánh giá Google, Naver ở một nơi', 'グーグル・ネイバーの評価と口コミを一か所に', 'Google、Naver 的評分與評論集中在一處') + '</h2>' +
        '<p class="ow-lead">' + L5('연동 매장의 구글 지도·네이버 플레이스·카카오맵 URL을 AI가 찾아 연결합니다. 평점·리뷰는 확인된 값만 넣었고, 별점이 표시되지 않는 페이지는 수치를 만들지 않았습니다. 다른 매장은 사장님 로그인 후 같은 방식으로 연결됩니다.', 'For Seoul Restaurant the AI found and connected the Google Maps, Naver Place and Kakao Map URLs (checked 12 Dec 2026). Only confirmed rating and review values are shown; where a page shows no star score, none was invented. Other stores are connected the same way after the owner signs in.', 'Với Nhà hàng Seoul, AI đã tìm và liên kết URL Google Maps, Naver Place, Kakao Map (kiểm tra 12/12/2026). Chỉ ghi giá trị đã xác nhận; trang không có điểm sao thì không tạo số. Quán khác sẽ được liên kết như vậy sau khi chủ quán đăng nhập.', 'ソウル食堂はGoogleマップ・Naverプレイス・カカオマップのURLをAIが探して連携しました（2026-12-12確認）。評価・口コミは確認できた値のみで、星評価のないページは数値を作っていません。他の店舗もオーナーログイン後に同じ方法で連携します。', 'AI 已為首爾食堂找出並連結 Google 地圖、Naver Place、Kakao Map 網址（2026-12-12 確認）。評分與評論只填入確認到的值，頁面沒有星等時不編造數字。其他店家會在老闆登入後以同樣方式連結。') + '</p>' +
        '<div class="ow-acts">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-ow="owner">' + L5('사장님 홈', 'Owner home', 'Trang chủ chủ quán', 'オーナーホーム', '老闆首頁') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-ow="guest">' + L5('고객 페이지에서 AI 답변 확인', 'Check the AI answer on the guest page', 'Xem câu trả lời AI trên trang khách', 'お客様ページでAI回答を確認', '在顧客頁面確認 AI 回覆') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="ow-grid" style="margin-top:18px">' + RV_PLATFORMS.map(rvCard).join('') + '</div>' +

      '<article class="ow-card" style="margin-top:13px">' +
        '<h3>' + PL_ICON.people + L5('사람이 남긴 의견 → AI 초안 리뷰', 'Guest opinions → AI draft reviews', 'Ý kiến của khách → bản nháp đánh giá', 'お客様の感想 → AI下書き口コミ', '客人意見 → AI 草稿評論') + '</h3>' +
        '<p class="ow-sub">' + L5('손님이 남긴 별점과 소감을 AI가 손님 문장만으로 초안으로 만듭니다. 손님이 확인한 뒤에만 등록되므로, 지어낸 리뷰가 쌓이지 않습니다.', 'A guest’s rating and own words are turned into a draft using only what they wrote. Only the guest can post it after checking, so invented reviews do not pile up.', 'Điểm và lời của khách được chuyển thành bản nháp chỉ từ điều họ viết. Chỉ khách kiểm tra rồi tự đăng, nên không có đánh giá bịa.', 'お客様の評価と感想を、書いた内容だけで下書きにします。確認後にお客様自身が投稿するため、作り話の口コミは溜まりません。', '客人的評分與感想只用他們寫的內容做成草稿。確認後由客人自行發布，因此不會累積捏造的評論。') + '</p>' +
        (guestReviews.length
          ? '<ul class="rv-guest">' + guestReviews.map(function (g) {
              return '<li><div class="rv-guest-h"><b>★ ' + g.rating + ' / 5</b><span>' + esc(g.note) + '</span></div><p>' + esc(g.draft) + '</p><small>' + L5('체험 · 이 브라우저에서 작성', 'demo · written in this browser', 'thử · viết trên trình duyệt này', '体験 · このブラウザで作成', '體驗 · 在此瀏覽器撰寫') + '</small></li>';
            }).join('') + '</ul>'
          : '<p class="ow-note">' + L5('아직 남긴 의견이 없습니다. 고객 페이지의 「내 의견으로 AI 비서가 리뷰 쓰기」에서 손님 입장으로 작성해 볼 수 있습니다.', 'No guest opinions yet. Try it from the guest page: “Let the AI assistant draft a review from your words”.', 'Chưa có ý kiến nào. Thử từ trang khách: “Để trợ lý AI viết đánh giá từ lời của bạn”.', 'まだ意見がありません。お客様ページの「自分の感想からAI秘書が口コミを書く」で試せます。', '尚無客人意見。可在顧客頁面「用我的意見讓 AI 助理寫評論」試寫。') + '</p>') +
        '<div class="pl-actions"><button type="button" class="pl-btn" data-ow="guest">' + L5('고객 페이지에서 작성해 보기', 'Try it on the guest page', 'Thử trên trang khách', 'お客様ページで試す', '到顧客頁面試寫') + '</button></div>' +
        '<p class="ow-note">' + L5('실제 도입 시에는 손님이 확인·등록한 리뷰만 집계하며, 위 구글·네이버 리뷰 분석과 같은 자리에서 함께 봅니다.', 'Once live, only reviews the guest checked and posted are counted, shown alongside the Google and Naver analysis above.', 'Khi vận hành thật, chỉ tính đánh giá khách đã kiểm tra và đăng, hiển thị cùng phần phân tích Google, Naver ở trên.', '実際の導入時は、お客様が確認・投稿した口コミだけを集計し、上のグーグル・ネイバー分析と同じ場所で見ます。', '實際導入後只統計客人確認並發布的評論，並與上方 Google、Naver 分析並列顯示。') + '</p>' +
      '</article>' +

      '<article class="ow-card" style="margin-top:13px">' +
        '<h3>' + PL_ICON.ai + L5('리뷰 AI 분석 요약', 'AI review summary', 'Tóm tắt đánh giá bằng AI', '口コミAI分析サマリー', '評論 AI 分析摘要') + '</h3>' +
        '<p class="ow-sub">' + L5('연동 후에는 리뷰 원문을 읽어 강점·불만·반복 질문을 정리합니다. 아래는 그 형태를 재현한 예시입니다.', 'Once linked, reviews are read to summarise strengths, complaints and repeated questions. The block below reproduces that format as an example.', 'Khi đã liên kết, đánh giá sẽ được đọc để tóm tắt điểm mạnh, phản hồi và câu hỏi lặp lại. Dưới đây là ví dụ về hình thức đó.', '連携後は口コミ本文を読み、強み・不満・繰り返しの質問を整理します。以下はその形式を再現した例です。', '串接後會讀取評論原文，整理優點、抱怨與重複提問。以下為該形式的範例。') + '</p>' +
        '<p class="rv-ex-tag" style="margin-top:10px">' + L5('체험 예시 · 실제 리뷰 분석 결과 아님', 'Demo example · not a real review analysis', 'Ví dụ · không phải kết quả phân tích thật', '体験例 · 実際の分析結果ではありません', '體驗範例 · 非真實分析結果') + '</p>' +
        '<div class="rv-cols">' +
          '<div><p class="rv-h">' + L5('자주 언급되는 강점', 'Strengths mentioned often', 'Điểm mạnh được nhắc nhiều', 'よく挙がる強み', '常被提到的優點') + '</p>' +
            '<div class="rv-tags"><span>' + L5('음식 맛', 'Taste', 'Vị ngon', '味', '口味') + '</span><span>' + L5('가성비', 'Value', 'Giá hợp lý', 'コスパ', 'CP 值') + '</span><span>' + L5('루프탑', 'Rooftop', 'Sân thượng', '屋上', '露台') + '</span><span>' + L5('친절', 'Friendly', 'Thân thiện', '接客', '親切') + '</span></div></div>' +
          '<div><p class="rv-h">' + L5('개선·불만 포인트', 'Points to fix', 'Điểm cần cải thiện', '改善・不満点', '待改善 · 抱怨點') + '</p>' +
            '<div class="rv-tags warn"><span>' + L5('브레이크타임 혼동', 'Break-time confusion', 'Nhầm giờ nghỉ', '休憩時間の混乱', '休息時間混淆') + '</span><span>' + L5('주차 안내 부족', 'Parking unclear', 'Thiếu thông tin đỗ xe', '駐車案内不足', '停車說明不足') + '</span><span>' + L5('주말 대기', 'Weekend wait', 'Chờ cuối tuần', '週末の待ち', '週末候位') + '</span></div></div>' +
        '</div>' +
        '<p class="rv-h" style="margin-top:14px">' + L5('AI 매장 매니저 응대 개선 제안', 'Suggested fixes for the AI manager', 'Đề xuất cải thiện cho AI quản lý', 'AI店舗マネージャー改善の提案', 'AI 店家管理者回覆改善建議') + '</p>' +
        rvSuggestions() +
        '<p class="ow-note">' + L5('반영을 누르면 고객용 AI 매장 매니저의 답변에 해당 문장이 추가됩니다(체험). 고객 페이지에서 확인해 보세요.', 'Pressing apply adds that line to the guest-facing AI manager’s answers (demo). Check it on the guest page.', 'Nhấn áp dụng sẽ thêm câu đó vào câu trả lời của AI trên trang khách (thử). Xem lại ở trang khách.', '反映を押すと、お客様向けAI店舗マネージャーの回答にその一文が追加されます（体験）。お客様ページでご確認ください。', '按下套用後，該句會加入顧客端 AI 店家管理者的回覆（體驗）。請到顧客頁面確認。') + '</p>' +
      '</article>' +

      '<article class="ow-card" style="margin-top:13px">' +
        '<h3>' + PL_ICON.pin + L5('주변 동종 업종 비교 분석', 'Nearby same-category comparison', 'So sánh cùng ngành quanh đây', '周辺の同業種比較', '周邊同類店家比較') + '</h3>' +
        '<p class="ow-sub">' + L5('반경 500m~1km · 같은 업종 기준 · AIDODO 통합 상가 DB 실시간 집계', 'Within 500m–1km · same category · live counts from the AIDODO integrated shop DB', 'Trong 500m–1km · cùng ngành · đếm trực tiếp từ CSDL cửa hàng tích hợp AIDODO', '半径500m〜1km · 同業種基準 · AIDODO統合商街DBの実集計', '半徑 500m–1km · 同業別基準 · AIDODO 整合商街資料庫即時統計') +
          ' <span class="ow-tag">' + L5('통합 DB 실시간', 'live from the integrated DB', 'CSDL tích hợp trực tiếp', '統合DB 実集計', '整合資料庫即時') + '</span></p>' +
        '<div class="rv-table-wrap"><table class="rv-table"><thead><tr><th>' + L5('항목', 'Item', 'Mục', '項目', '項目') + '</th><th>' + L5('내 매장', 'My store', 'Quán của tôi', '自店', '我的店家') + '</th><th>' + L5('주변 동종 업종', 'Nearby same category', 'Cùng ngành quanh đây', '周辺同業種', '周邊同類店家') + '</th></tr></thead><tbody>' +
          '<tr><td>' + L5('업종', 'Category', 'Ngành', '業種', '業別') + '</td><td>' + L5('한식 · 고기', 'Korean · BBQ', 'Hàn · thịt nướng', '韓食・焼肉', '韓式 · 烤肉') + '</td><td>' + L5('한식 (통합 DB 중분류)', 'Korean food (integrated DB mid-category)', 'Món Hàn (nhóm vừa)', '韓食（中分類）', '韓式（中類）') + '</td></tr>' +
          '<tr><td>' + L5('500m 안 점포', 'Shops within 500 m', 'Quán trong 500 m', '500m内の店舗', '500 公尺內店家') + '</td><td>1</td><td>' + (ik ? nf(ik.same500) + L5('곳 한식 / 전체 ', ' Korean / all ', ' món Hàn / tổng ', ' 韓食 / 全体 ', ' 韓式 / 全部 ') + nf(ik.r500) + L5('곳', '', ' quán', '店', ' 家') : '—') + '</td></tr>' +
          '<tr><td>' + L5('1km 안 점포', 'Shops within 1 km', 'Quán trong 1 km', '1km内の店舗', '1 公里內店家') + '</td><td>1</td><td>' + (ik ? nf(ik.same1000) + L5('곳 한식 / 전체 ', ' Korean / all ', ' món Hàn / tổng ', ' 韓食 / 全体 ', ' 韓式 / 全部 ') + nf(ik.r1000) + L5('곳', '', ' quán', '店', ' 家') : '—') + '</td></tr>' +
          '<tr><td>' + L5('지역 전체', 'District total', 'Toàn khu vực', '地域全体', '全區') + '</td><td>—</td><td>' + (ik ? L5('한식 ' + nf(ik.sameCat) + '곳 · 지역 매장 ' + nf(ik.total) + '곳', 'Korean ' + nf(ik.sameCat) + ' · stores in the district ' + nf(ik.total), 'Món Hàn ' + nf(ik.sameCat) + ' · quán trong khu vực ' + nf(ik.total), '韓食 ' + nf(ik.sameCat) + '店 · 地域 ' + nf(ik.total) + '店', '韓式 ' + nf(ik.sameCat) + ' 家 · 區域 ' + nf(ik.total) + ' 家') : '—') + '</td></tr>' +
          '<tr><td>' + L5('AI 비서 노출 준비도', 'AI exposure readiness', 'Mức sẵn sàng cho AI', 'AI露出準備度', 'AI 曝光準備度') + '</td><td>' + L5('JSON-LD ✓ · llms.txt ✓ · robots.txt ✓', 'JSON-LD ✓ · llms.txt ✓ · robots.txt ✓', 'JSON-LD ✓ · llms.txt ✓ · robots.txt ✓', 'JSON-LD ✓ · llms.txt ✓ · robots.txt ✓', 'JSON-LD ✓ · llms.txt ✓ · robots.txt ✓') + '</td><td>' + L5('통합 DB만 연결 · AI 읽기 미연동', 'integrated DB only · AI reading not linked', 'chỉ CSDL tích hợp · AI chưa đọc', '統合DBのみ · AI読み取り未連携', '僅整合資料庫 · AI 讀取未連結') + '</td></tr>' +
        '</tbody></table></div>' +
        '<ul class="rv-actions-list">' +
          '<li><b>' + L5('강점', 'Strength', 'Điểm mạnh', '強み', '優點') + '</b> ' + L5('사람과 AI 비서가 같은 매장 정보를 읽는 구조(JSON-LD·llms.txt·robots)를 갖췄습니다. 주변 매장은 이 준비도가 아직 확인되지 않았습니다.', 'The store already publishes the same facts for people and AI assistants (JSON-LD, llms.txt, robots). Nearby stores are not yet verified on that readiness.', 'Quán đã công bố cùng thông tin cho người và trợ lý AI (JSON-LD, llms.txt, robots). Các quán quanh đây chưa được xác nhận.', '人とAI秘書が同じ情報を読める構造（JSON-LD・llms.txt・robots）を備えています。周辺店舗は未確認です。', '已具備讓人與 AI 助理讀同一份資訊的結構（JSON-LD、llms.txt、robots）。周邊店家尚未確認。') + '</li>' +
          '<li><b>' + L5('보완', 'To improve', 'Cần bổ sung', '補完', '待補強') + '</b> ' + L5('브레이크타임 안내를 답변 첫 줄로, 단체·루프탑 예약 키워드 보강, 주차 안내 명확화.', 'Lead answers with the break time, strengthen group and rooftop booking keywords, make parking guidance explicit.', 'Đưa giờ nghỉ lên đầu câu trả lời, bổ sung từ khoá nhóm và sân thượng, nói rõ về đỗ xe.', '休憩時間を回答の最初に、団体・屋上予約のキーワード補強、駐車案内の明確化。', '把休息時間放在回覆最前、補強團體與露台訂位關鍵字、明確說明停車。') + '</li>' +
        '</ul>' +
        '<div class="pl-actions"><button type="button" class="pl-btn p" data-ow="area">' + L5('전국·해외 상권과 비교', 'Compare with any market nationwide or abroad', 'So sánh với khu khác toàn quốc, nước ngoài', '全国・海外の商圏と比較', '與全國、海外商圈比較') + '</button></div>' +
        '<p class="ow-note">' + L5('주변 점포 수는 상가정보 실시간 집계입니다. 주변 매장의 평점·리뷰는 사장님 연동 전이라 수집하지 않아 표에 넣지 않았습니다.', 'The nearby shop counts are live from the shop dataset. Ratings and reviews of nearby shops are not collected before their owners link, so they are left out of the table.', 'Số quán quanh đây là thống kê trực tiếp từ dữ liệu cửa hàng. Điểm và đánh giá của quán lân cận chưa được thu thập nên không đưa vào bảng.', '周辺店舗数は商街情報の実集計です。周辺店舗の評価・口コミはオーナー未連携のため収集しておらず、表には入れていません。', '周邊店家數為商街資料即時統計。周邊店家的評分與評論尚未收集，因此未放入表內。') + '</p>' +
      '</article>';
  }

  /* ============================================================
     사장님 테스트 체험 매장 — 체험용 Opal Dental Clinic (Nha Trang · 병원·치과)
     · 로그인한 체험 모드에서만 이 브라우저 안에서 연결된 것처럼 보인다.
     · 공개 PLACE_DATA · 손님 화면 · 공개 DB는 절대 바꾸지 않는다.
     · 입력·저장·메모·질문지·예약 처리는 전부 localStorage(이 브라우저)에만 남는다.
     ============================================================ */
  const OW_DEMO_KEY = 'owtrial';
  const OW_DEMO_LS = 'kamf.owdemo.v1';
  let owDemoMem = null;
  let owDemoOpenReply = '';
  let owDemoCouponId = '';
  let owDemoRules = [];

  function owDemoDefaults() {
    return {
      info: {
        name: 'Opal Dental Clinic',
        kind: '병원·치과',
        area: 'Nha Trang',
        addr: 'Nha Trang, Khánh Hòa, Vietnam (테스트 체험용)',
        phone: '+84 258 000 0000',
        open: '09:00', close: '18:00', breakStart: '12:00', breakEnd: '13:30', last: '17:30', closed: 1,
        rating: '4.9 (1,821)',
        services: [
          { id: 's1', name: '스케일링', price: 600000 },
          { id: 's2', name: '미백', price: 3500000 },
          { id: 's3', name: '임플란트', price: 18000000 }
        ]
      },
      reserve: [
        { id: 'rv1', name: 'Nguyen Minh Anh', kind: '예약', when: '12월 23일 (수) 10:00', note: '스케일링 예약 — 잇몸 출혈이 있어요. 베트남어 통역 필요.', status: 'new', reply: '' },
        { id: 'rv2', name: 'Tran Thi Lan', kind: '문의', when: '12월 23일 (수) 14:30', note: '미백 비용과 걸리는 시간을 알고 싶어요.', status: 'new', reply: '' },
        { id: 'rv3', name: '김서연', kind: '예약', when: '12월 24일 (목) 16:00', note: '임플란트 상담 희망 — 한국어 가능한 선생님 계신가요?', status: 'new', reply: '' }
      ],
      intake: {
        on: true,
        items: [
          { id: 'q1', text: '어느 부위가 불편하신가요?', on: true },
          { id: 'q2', text: '방문 희망일을 알려 주세요.', on: true },
          { id: 'q3', text: '통역이 필요하신가요?', on: true }
        ]
      },
      crm: [
        { id: 'c1', name: 'Nguyen Minh Anh', visit: '12월 20일', memo: '스케일링 정기 내원 · 6개월마다 재검진 예정', coupon: '정기 재검진 10% 할인' },
        { id: 'c2', name: '김서연', visit: '12월 18일', memo: '임플란트 상담 후 경과 확인 예약 필요', coupon: '재검진 쿠폰 50,000₫ 할인' }
      ]
    };
  }
  function owDemoLoad() {
    if (owDemoMem) return owDemoMem;
    const base = owDemoDefaults();
    let sv = {};
    try { sv = JSON.parse(localStorage.getItem(OW_DEMO_LS) || '{}') || {}; } catch (e) { sv = {}; }
    const st = {
      info: Object.assign({}, base.info, sv.info || {}),
      reserve: Array.isArray(sv.reserve) ? sv.reserve : base.reserve,
      intake: Object.assign({}, base.intake, sv.intake || {}),
      crm: Array.isArray(sv.crm) ? sv.crm : base.crm
    };
    /* 2026-12-22 — 항목을 모두 삭제해 [] 로 저장한 상태는 기본값으로 되돌리지 않는다(삭제 유지). */
    if (!Array.isArray(st.info.services)) st.info.services = base.info.services;
    if (!Array.isArray(st.intake.items)) st.intake.items = base.intake.items;
    owDemoMem = st;
    return st;
  }
  function owDemoSaveState() {
    try { localStorage.setItem(OW_DEMO_LS, JSON.stringify(owDemoLoad())); } catch (e) {}
  }
  function owDemoReset() { owDemoMem = null; try { localStorage.removeItem(OW_DEMO_LS); } catch (e) {} }
  function owDemoIsOn() { return mode === 'owner' && plStore === OW_DEMO_KEY && !PLACE_DATA[OW_DEMO_KEY]; }
  function owDemoStore() {
    const st = owDemoLoad();
    const i = st.info;
    const A = function (v) { return [v, v, v, v, v]; };
    const KIND_L = {
      '병원·치과': ['병원·치과', 'Hospital · Dental', 'Bệnh viện · Nha khoa', '病院・歯科', '醫院 · 牙科']
    };
    const kindArr = KIND_L[i.kind] ? KIND_L[i.kind].slice() : A(i.kind);
    return {
      region: 'vn-nhatrang', type: 'dental', tz: 'Asia/Ho_Chi_Minh',
      lat: 12.2388, lng: 109.1967, zoom: 15, country: 'vn', tags: ['dental'],
      market: A('VN · Nha Trang'), name: A(i.name), initial: [String(i.name || 'O').trim().charAt(0).toUpperCase()],
      kind: kindArr, area: A(i.area), tag: A(kindArr[0] + ' · ' + i.area + ' · 테스트 체험용'),
      phone: i.phone, addr: A(i.addr), addrShort: A(i.area),
      hours: { open: i.open, close: i.close, breakStart: i.breakStart, breakEnd: i.breakEnd, last: i.last, closedDow: i.closed ? [0] : [] },
      menu: (i.services || []).map(function (s) { return { n: A(s.name), p: Number(s.price) || 0, cur: 'VND', d: A(s.name) }; }),
      menuTitle: A('진료 항목 (예시)'), features: [], photos: [], ratingRef: i.rating
    };
  }
  function owDemoKindT(k) {
    if (k === '병원·치과') return L5('병원·치과', 'Hospital · Dental', 'Bệnh viện · Nha khoa', '病院・歯科', '醫院 · 牙科');
    return k;
  }
  function owDemoBadge(text) {
    return '<span class="ow-demo-badge">' + (text || L5('[예시 데이터]', '[Sample data]', '[Dữ liệu mẫu]', '[サンプルデータ]', '[範例資料]')) + '</span>';
  }
  function owDemoTabsHTML(active) {
    const tabs = [
      ['edit', '🏪', L5('내 매장 정보', 'My store info', 'Thông tin quán', '店舗情報', '我的店家資訊')],
      ['reserve', '📅', L5('예약·문의', 'Bookings & enquiries', 'Đặt chỗ · hỏi đáp', '予約・問い合わせ', '訂位 · 詢問')],
      ['intake', '🧾', L5('손님 질문지', 'Guest questions', 'Câu hỏi cho khách', 'お客様への質問', '客人問題')],
      ['crm', '🗂️', L5('단골 관리', 'Regulars', 'Khách quen', '常連管理', '常客管理')]
    ];
    return '<div class="ow-qtiles ow-demo-tabs" role="group" aria-label="' + L5('체험 화면 고르기', 'Choose a trial screen', 'Chọn màn hình thử', '体験画面を選ぶ', '選擇體驗畫面') + '">' + tabs.map(function (x) {
      return '<button type="button" class="ow-qtile' + (x[0] === active ? ' is-on' : '') + '" data-ow="' + x[0] + '"' + (x[0] === active ? ' aria-current="page"' : '') + '>' +
        '<span class="ow-qi" aria-hidden="true">' + x[1] + '</span><span class="ow-qt"><b>' + x[2] + '</b></span></button>';
    }).join('') + '</div>';
  }
  function owDemoStoreCardHTML() {
    if (!owDemoIsOn()) return '';
    const i = owDemoLoad().info;
    const s = aidodoSessionNow();
    const who = (s && s.user && (s.user.name || s.user.email)) || '';
    return '<div class="ow-demo-link">' +
      '<span class="ow-demo-ico" aria-hidden="true">🦷</span>' +
      '<div class="ow-demo-t">' +
        '<b>' + esc(i.name) + ' <span class="ow-tag wait">' + L5('테스트 체험용', 'Test trial', 'Bản thử nghiệm', 'テスト体験用', '測試體驗用') + '</span></b>' +
        '<em>' + esc(owDemoKindT(i.kind)) + ' · ' + esc(i.area) + ' · ' + L5('참고 평점', 'reference rating', 'điểm tham khảo', '参考評価', '參考評分') + ' ★ ' + esc(i.rating) + '</em>' +
        '<span class="ow-demo-sub">' + (who ? esc(who) + ' · ' : '') + L5('이 계정의 테스트 체험 화면에만 연결된 체험 매장이에요. 공개 화면·공개 DB는 바뀌지 않아요.', 'A trial store linked only to this account’s test view. The public screen and public DB stay unchanged.', 'Quán thử nghiệm chỉ liên kết với màn hình thử nghiệm của tài khoản này. Trang công khai và CSDL công khai không đổi.', 'このアカウントのテスト体験画面にだけ連携された体験店舗です。公開画面・公開DBは変わりません。', '僅連結到此帳號測試體驗畫面的體驗店家。公開畫面與公開資料庫不會改變。') + '</span>' +
      '</div>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-ow="edit">' + L5('고치기', 'Edit', 'Sửa', '編集', '修改') + '</button>' +
    '</div>';
  }

  function owDemoJsonLd() {
    const st = owDemoLoad();
    const i = st.info;
    return {
      '@context': 'https://schema.org',
      '@type': 'Dentist',
      '_note': '테스트 체험용 예시 데이터 · 공개 화면 미반영',
      name: i.name,
      medicalSpecialty: 'Dentistry',
      description: i.kind + ' · ' + i.area + ' · 테스트 체험용 예시',
      areaServed: i.area,
      address: { '@type': 'PostalAddress', addressLocality: i.area, addressCountry: 'VN' },
      telephone: i.phone,
      openingHours: i.open + '-' + i.close,
      aggregateRating: { '@type': 'AggregateRating', ratingValue: (i.rating || '').split(' ')[0], reviewCount: '1821', description: 'Google 공개 화면 참고 값 · 테스트 체험용' },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: '진료 항목 (예시)',
        itemListElement: (i.services || []).map(function (s) {
          return { '@type': 'Offer', itemOffered: { '@type': 'MedicalProcedure', name: s.name }, price: s.price, priceCurrency: 'VND' };
        })
      }
    };
  }

  /* ── 예약·문의 (테스트 체험) ── */
  function owDemoStatusLabel(status) {
    if (status === 'ok') return L5('확인됨', 'Confirmed', 'Đã xác nhận', '確認済み', '已確認');
    if (status === 'replied') return L5('답장 보냄', 'Replied', 'Đã trả lời', '返信済み', '已回覆');
    if (status === 'rejected') return L5('거절됨', 'Declined', 'Đã từ chối', 'お断り済み', '已婉拒');
    return L5('새로 접수', 'New', 'Mới', '新着', '新收到');
  }
  function owDemoReplyDraft(r) {
    if (r && r.kind === '예약') {
      return L5('안녕하세요, ' + r.name + ' 님. ' + r.when + ' 예약 가능합니다. 방문 전 불편한 부위를 알려 주세요.',
        'Hello ' + r.name + ', ' + r.when + ' is available. Please tell us which area is uncomfortable before your visit.',
        'Xin chào ' + r.name + ', ' + r.when + ' còn lịch. Vui lòng cho biết vùng nào đang khó chịu trước khi đến.',
        r.name + '様、' + r.when + ' のご予約は可能です。来院前に気になる部位をお知らせください。',
        r.name + ' 您好，' + r.when + ' 可以預約。來診前請告訴我們哪個部位不舒服。');
    }
    return L5('안녕하세요, ' + r.name + ' 님. 문의 감사합니다. 원하시는 시간을 알려 주시면 예약을 도와드릴게요.',
      'Hello ' + r.name + ', thank you for your question. Tell us a time that suits you and we will help with the booking.',
      'Xin chào ' + r.name + ', cảm ơn câu hỏi của bạn. Cho biết thời gian mong muốn, chúng tôi sẽ hỗ trợ đặt lịch.',
      r.name + '様、お問い合わせありがとうございます。ご希望の日時をお知らせいただければ予約をお手伝いします。',
      r.name + ' 您好，感謝您的詢問。請告知方便的時間，我們會協助您預約。');
  }
  function renderOwnerReserveDemo(host) {
    const st = owDemoLoad();
    const items = st.reserve || [];
    host.innerHTML =
      '<div class="ow-head">' +
        '<p class="eyebrow">' + L5('예약·문의', 'Bookings & enquiries', 'Đặt chỗ · hỏi đáp', '予約・問い合わせ', '訂位 · 詢問') + ' · ' + L5('테스트 체험용', 'Test trial', 'Bản thử nghiệm', 'テスト体験用', '測試體驗用') + '</p>' +
        '<h2 class="ow-why-h">' + L5('손님 예약·문의를 한 화면에서 확인합니다', 'See guest bookings and questions in one screen', 'Xem đặt chỗ và câu hỏi của khách trên một màn hình', 'お客様の予約・問い合わせを1画面で確認します', '在一個畫面確認客人訂位與詢問') + '</h2>' +
        '<p class="ow-demo-flag">' + owDemoBadge() + ' ' + L5('아래 카드는 화면 체험용 예시 데이터예요. 실제 손님 예약·문의가 아니며 공개 DB·손님 화면에는 저장되지 않아요.', 'The cards below are sample data for the trial screen. They are not real guest bookings and are not saved to the public DB or guest screen.', 'Các thẻ dưới đây là dữ liệu mẫu cho màn hình thử. Không phải đặt chỗ thật và không lưu vào CSDL công khai hay trang khách.', '下のカードは画面体験用のサンプルデータです。実際のお客様の予約ではなく、公開DB・お客様画面には保存されません。', '下方卡片為畫面體驗用範例資料。不是真的客人預約，也不會存到公開資料庫或顧客畫面。') + '</p>' +
      '</div>' +
      owDemoTabsHTML('reserve') +
      '<div class="ow-demo-list">' + items.map(function (r) {
        const open = owDemoOpenReply === r.id;
        return '<article class="ow-card ow-demo-card" data-rvid="' + esc(r.id) + '">' +
          '<div class="ow-demo-card-h"><b>' + esc(r.name) + '</b>' +
            '<span class="ow-tag">' + esc(r.kind === '예약' ? L5('예약', 'Booking', 'Đặt chỗ', '予約', '預約') : L5('문의', 'Question', 'Hỏi đáp', '問い合わせ', '詢問')) + '</span>' +
            '<span class="ow-demo-st st-' + esc(r.status) + '">' + owDemoStatusLabel(r.status) + '</span></div>' +
          '<p class="ow-demo-when">🕒 ' + esc(r.when) + '</p>' +
          '<p class="ow-demo-note">' + esc(r.note) + '</p>' +
          (r.reply ? '<p class="ow-demo-reply"><b>' + L5('답장', 'Reply', 'Trả lời', '返信', '回覆') + ':</b> ' + esc(r.reply) + ' <em>(' + L5('체험 · 실제 발송 안 함', 'trial · not sent for real', 'thử · không gửi thật', '体験 · 実際には送信しません', '體驗 · 不會真的發送') + ')</em></p>' : '') +
          (open ? '<form class="ow-demo-reply-form" data-rvform="' + esc(r.id) + '">' +
            '<textarea name="reply" rows="3" aria-label="' + L5('답장 내용', 'Reply text', 'Nội dung trả lời', '返信内容', '回覆內容') + '">' + esc(r.reply || owDemoReplyDraft(r)) + '</textarea>' +
            '<div class="ow-form-acts"><button type="submit" class="btn btn-primary btn-sm">' + L5('답장 보내기 (체험)', 'Send reply (trial)', 'Gửi trả lời (thử)', '返信を送る（体験）', '送出回覆（體驗）') + '</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-rvcancel="' + esc(r.id) + '">' + L5('닫기', 'Close', 'Đóng', '閉じる', '關閉') + '</button></div>' +
          '</form>' : '') +
          '<div class="ow-demo-btns">' +
            '<button type="button" class="btn btn-primary btn-sm" data-rvact="ok" data-rvid="' + esc(r.id) + '">' + L5('확인', 'Confirm', 'Xác nhận', '確認', '確認') + '</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-rvact="reply" data-rvid="' + esc(r.id) + '">' + L5('답장', 'Reply', 'Trả lời', '返信', '回覆') + '</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-rvact="reject" data-rvid="' + esc(r.id) + '">' + L5('거절', 'Decline', 'Từ chối', 'お断り', '婉拒') + '</button>' +
          '</div>' +
        '</article>';
      }).join('') + '</div>' +
      '<div class="ow-acts">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="owner">← ' + L5('사장님 홈', 'Owner home', 'Trang chủ', 'オーナーホーム', '老闆首頁') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="intake">' + L5('손님 질문지', 'Guest questions', 'Câu hỏi cho khách', 'お客様への質問', '客人問題') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="crm">' + L5('단골 관리', 'Regulars', 'Khách quen', '常連管理', '常客管理') + '</button>' +
      '</div>' +
      '<p class="ow-note">' + L5('연결된 체험 매장: ', 'Trial store: ', 'Quán thử nghiệm: ', '体験店舗：', '體驗店家：') + esc(T(plData().name)) + ' · ' + esc(owDemoKindT(owDemoLoad().info.kind)) + ' · ' + esc(owDemoLoad().info.area) + ' · ' + L5('테스트 체험용', 'Test trial', 'Bản thử nghiệm', 'テスト体験用', '測試體驗用') + '</p>';
  }

  /* ── 손님 질문지 (테스트 체험) ── */
  function renderOwnerIntakeDemo(host) {
    const st = owDemoLoad();
    const it = st.intake;
    const items = it.items || [];
    const preview = (!it.on || !items.some(function (q) { return q.on; }))
      ? '<p class="ow-note">' + L5('질문지가 꺼져 있거나 켜 둔 질문이 없어요. 질문을 켜면 손님 화면 미리보기에 바로 보여요.', 'The questions are switched off or none are on. Turn one on and it appears in the guest preview right away.', 'Bộ câu hỏi đang tắt hoặc chưa bật câu nào. Bật câu hỏi để hiện ngay trong bản xem trước cho khách.', '質問票がオフ、またはオンにした質問がありません。オンにするとお客様プレビューにすぐ表示されます。', '問題表已關閉或沒有開啟的問題。開啟問題後會立即顯示在顧客預覽中。') + '</p>'
      : '<div class="ow-qprev">' + items.filter(function (q) { return q.on; }).map(function (q, idx) {
          const isYn = /통역/.test(q.text);
          return '<div class="ow-qprev-row"><span class="ow-qprev-n">' + (idx + 1) + '</span><span class="ow-qprev-t">' + esc(q.text) + '</span>' +
            (isYn
              ? '<span class="ow-qprev-in"><select disabled><option>' + L5('아니요', 'No', 'Không', 'いいえ', '否') + '</option><option>' + L5('네, 통역이 필요해요', 'Yes, I need an interpreter', 'Có, tôi cần phiên dịch', 'はい、通訳が必要です', '是，我需要口譯') + '</option></select></span>'
              : '<span class="ow-qprev-in"><input type="text" disabled placeholder="' + esc(L5('손님 입력란 (예시)', 'Guest answer field (sample)', 'Ô trả lời của khách (mẫu)', 'お客様の入力欄（例）', '客人填寫欄（範例）')) + '"></span>') +
          '</div>';
        }).join('') + '</div>';
    host.innerHTML =
      '<div class="ow-head">' +
        '<p class="eyebrow">' + L5('손님 질문지', 'Guest questions', 'Câu hỏi cho khách', 'お客様への質問', '客人問題') + ' · ' + L5('테스트 체험용', 'Test trial', 'Bản thử nghiệm', 'テスト体験用', '測試體驗用') + '</p>' +
        '<h2 class="ow-why-h">' + L5('손님이 예약 전에 쓰는 1분 질문지', 'The 1-minute questions a guest answers before booking', 'Câu hỏi 1 phút khách trả lời trước khi đặt chỗ', 'お客様が予約前に書く1分の質問票', '客人預約前填寫的 1 分鐘問題') + '</h2>' +
        '<p class="ow-demo-flag">' + owDemoBadge() + ' ' + L5('치과용 예시 질문 3개예요. 켜고 끄거나 질문을 추가해 보세요. 이 브라우저 화면에만 저장돼요.', 'Three sample dental questions. Switch them on or off, or add a question — saved only in this browser view.', 'Ba câu hỏi mẫu cho nha khoa. Bật/tắt hoặc thêm câu hỏi — chỉ lưu trên trình duyệt này.', '歯科用のサンプル質問3つです。オン・オフしたり追加したりできます。このブラウザ画面にだけ保存されます。', '三個牙科用範例問題。可開關或新增問題，只會儲存在此瀏覽器畫面。') + '</p>' +
      '</div>' +
      owDemoTabsHTML('intake') +
      '<div class="ow-card ow-demo-card">' +
        '<div class="ow-qall"><b>' + L5('손님 질문지 켜기', 'Turn guest questions on', 'Bật câu hỏi cho khách', 'お客様への質問をオン', '開啟客人問題') + '</b>' +
          '<button type="button" class="s2-switch" role="switch" aria-checked="' + (it.on ? 'true' : 'false') + '" data-qon="1" aria-label="' + esc(L5('손님 질문지 켜기', 'Turn guest questions on', 'Bật câu hỏi cho khách', 'お客様への質問をオン', '開啟客人問題')) + '"><span></span></button></div>' +
        '<div class="ow-qlist">' + items.map(function (q) {
          return '<div class="ow-qrow"><span class="ow-qrow-t">' + esc(q.text) + '</span>' +
            '<button type="button" class="s2-switch sm" role="switch" aria-checked="' + (q.on ? 'true' : 'false') + '" data-qtog="' + esc(q.id) + '" aria-label="' + esc(q.text) + '"><span></span></button>' +
            '<button type="button" class="ow-qdel" data-qdel="' + esc(q.id) + '" aria-label="' + esc(L5('질문 삭제', 'Delete question', 'Xoá câu hỏi', '質問を削除', '刪除問題')) + '">✕</button></div>';
        }).join('') + '</div>' +
        '<form id="owQAdd" class="ow-qadd">' +
          '<input name="q" type="text" maxlength="80" placeholder="' + esc(L5('새 질문을 적어 주세요 (예: 알레르기가 있으신가요?)', 'Type a new question (e.g. Do you have any allergies?)', 'Nhập câu hỏi mới (ví dụ: Bạn có bị dị ứng không?)', '新しい質問を書いてください（例：アレルギーはありますか？）', '請輸入新問題（例：您有過敏嗎？）')) + '" aria-label="' + esc(L5('새 질문', 'New question', 'Câu hỏi mới', '新しい質問', '新問題')) + '">' +
          '<button type="submit" class="btn btn-primary btn-sm">' + L5('질문 추가', 'Add question', 'Thêm câu hỏi', '質問を追加', '新增問題') + '</button>' +
        '</form>' +
      '</div>' +
      '<article class="ow-card ow-demo-preview">' +
        '<h3>👀 ' + L5('손님 화면 미리보기', 'Guest preview', 'Xem trước màn hình khách', 'お客様画面プレビュー', '顧客畫面預覽') + ' ' + owDemoBadge() + '</h3>' +
        preview +
        '<p class="ow-note">' + L5('여기서 켠 질문만 손님 화면에 보여요. (체험 중 · 실제 저장·전송 없음)', 'Only the questions switched on here appear on the guest screen. (trial · nothing saved or sent)', 'Chỉ câu hỏi được bật mới hiện cho khách. (thử nghiệm · không lưu hay gửi thật)', 'ここでオンにした質問だけお客様画面に出ます。（体験中・保存・送信なし）', '只有這裡開啟的問題會顯示在顧客畫面。（體驗中 · 不會真的儲存或傳送）') + '</p>' +
      '</article>' +
      '<div class="ow-acts">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="owner">← ' + L5('사장님 홈', 'Owner home', 'Trang chủ', 'オーナーホーム', '老闆首頁') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="edit">' + L5('내 매장 정보', 'My store info', 'Thông tin quán', '店舗情報', '我的店家資訊') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="reserve">' + L5('예약·문의', 'Bookings & enquiries', 'Đặt chỗ · hỏi đáp', '予約・問い合わせ', '訂位 · 詢問') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="crm">' + L5('단골 관리', 'Regulars', 'Khách quen', '常連管理', '常客管理') + '</button>' +
      '</div>';
  }

  /* ── 내 매장 정보 (테스트 체험) ── */
  function renderOwnerEditDemo(host) {
    const i = owDemoLoad().info;
    const svcs = i.services || [];
    /* 2026-12-22 — 진료 항목(메뉴) 추가·수정·삭제: 행마다 이름·가격 입력 + [삭제], 아래 [+ 메뉴/항목 추가].
       저장(또는 삭제 즉시) 시 localStorage('kamf.owdemo.v1')에 남는다 — 공개 DB·손님 화면은 바뀌지 않는다. */
    const svcRow = function (s, idx) {
      const id = s.id || ('s' + (idx + 1));
      return '<div class="ow-demo-svc" data-svc-id="' + esc(id) + '">' +
        '<span class="ow-demo-svc-ic" aria-hidden="true">' + ['🪥', '✨', '🦷', '💎'][idx % 4] + '</span>' +
        '<input class="ow-demo-svc-n" name="svcN' + idx + '" type="text" value="' + esc(s.name || '') + '" placeholder="' + esc(L5('항목 이름', 'Service name', 'Tên dịch vụ', '診療項目名', '診療項目名稱')) + '" aria-label="' + esc(L5('진료 항목', 'Service', 'Dịch vụ', '診療項目', '診療項目')) + ' ' + (idx + 1) + '" maxlength="30">' +
        '<input class="ow-demo-svc-p" name="svcP' + idx + '" type="number" min="0" step="10000" value="' + esc(s.price == null ? '' : s.price) + '" placeholder="' + esc(L5('가격', 'Price', 'Giá', '価格', '價格')) + '" aria-label="' + esc(L5('가격 (동)', 'Price (VND)', 'Giá (VND)', '価格（ドン）', '價格（越南盾）')) + '">' +
        '<button type="button" class="ow-demo-svc-del" data-svcdel="' + esc(id) + '" aria-label="' + esc(L5('항목 삭제', 'Delete service', 'Xoá dịch vụ', '項目を削除', '刪除診療項目')) + '">' + L5('삭제', 'Delete', 'Xoá', '削除', '刪除') + '</button>' +
      '</div>';
    };
    host.innerHTML =
      '<div class="ow-head">' +
        '<p class="eyebrow">' + L5('내 매장 정보', 'My store info', 'Thông tin quán', '店舗情報', '我的店家資訊') + ' · ' + L5('테스트 체험용', 'Test trial', 'Bản thử nghiệm', 'テスト体験用', '測試體驗用') + '</p>' +
        '<h2>' + L5('매장 정보를 직접 고쳐 보세요', 'Try editing your store info', 'Thử sửa thông tin quán', '店舗情報を編集してみましょう', '試試修改店家資訊') + '</h2>' +
        '<p class="ow-demo-flag">' + owDemoBadge() + ' ' + L5('아래 정보는 체험용 예시로 미리 채워 둔 값이에요. 저장하면 이 브라우저 화면에만 남고 공개 DB·손님 화면은 바뀌지 않아요.', 'These values are prefilled as trial samples. Saving keeps them only in this browser view — the public DB and guest screen do not change.', 'Các giá trị dưới đây được điền sẵn làm mẫu. Lưu chỉ giữ trên trình duyệt này — CSDL công khai và trang khách không đổi.', '下の情報は体験用のサンプルとして入力済みです。保存してもこのブラウザ画面にだけ残り、公開DB・お客様画面は変わりません。', '以下資料為體驗用範例預先填入的值。儲存只會留在這個瀏覽器畫面，公開資料庫與顧客畫面不會改變。') + '</p>' +
      '</div>' +
      owDemoTabsHTML('edit') +
      '<div class="ow-demo-facts">' +
        '<div><span>' + L5('상호', 'Name', 'Tên', '店名', '店名') + '</span><b>' + esc(i.name) + '</b></div>' +
        '<div><span>' + L5('업종', 'Category', 'Ngành', '業種', '業別') + '</span><b>' + esc(owDemoKindT(i.kind)) + '</b></div>' +
        '<div><span>' + L5('지역', 'Area', 'Khu vực', '地域', '地區') + '</span><b>' + esc(i.area) + '</b></div>' +
        '<div><span>' + L5('참고 평점', 'Reference rating', 'Điểm tham khảo', '参考評価', '參考評分') + '</span><b>★ ' + esc(i.rating) + '</b><em>' + L5('Google 공개 화면 기준 · 참고 표시', 'from the public Google screen · reference only', 'theo màn hình Google công khai · chỉ tham khảo', 'Google公開画面基準・参考表示', '依 Google 公開畫面 · 僅供參考') + '</em></div>' +
      '</div>' +
      '<form id="owDemoForm" class="ow-card" style="margin-top:14px">' +
        '<div class="ow-form-grid">' +
          '<label class="ow-f wide">' + L5('상호', 'Store name', 'Tên quán', '店名', '店名') + '<input name="name" type="text" value="' + esc(i.name) + '" maxlength="60"></label>' +
          '<label class="ow-f">' + L5('업종', 'Category', 'Ngành', '業種', '業別') + '<input name="kind" type="text" value="' + esc(i.kind) + '" maxlength="30"></label>' +
          '<label class="ow-f">' + L5('지역', 'Area', 'Khu vực', '地域', '地區') + '<input name="area" type="text" value="' + esc(i.area) + '" maxlength="40"></label>' +
          '<label class="ow-f">' + L5('전화', 'Phone', 'Điện thoại', '電話', '電話') + '<input name="phone" type="tel" value="' + esc(i.phone) + '"></label>' +
          '<label class="ow-f wide">' + L5('주소', 'Address', 'Địa chỉ', '住所', '地址') + '<input name="addr" type="text" value="' + esc(i.addr) + '"></label>' +
          '<label class="ow-f">' + L5('오픈', 'Opens', 'Mở', '開店', '開始') + '<input name="open" type="time" value="' + esc(i.open) + '"></label>' +
          '<label class="ow-f">' + L5('마감', 'Closes', 'Đóng', '閉店', '結束') + '<input name="close" type="time" value="' + esc(i.close) + '"></label>' +
          '<label class="ow-f">' + L5('라스트오더', 'Last order', 'Món cuối', 'ラストオーダー', '最後點餐') + '<input name="last" type="time" value="' + esc(i.last) + '"></label>' +
          '<label class="ow-f">' + L5('브레이크 시작', 'Break start', 'Nghỉ từ', '休憩開始', '休息開始') + '<input name="breakStart" type="time" value="' + esc(i.breakStart) + '"></label>' +
          '<label class="ow-f">' + L5('브레이크 끝', 'Break end', 'Nghỉ đến', '休憩終了', '休息結束') + '<input name="breakEnd" type="time" value="' + esc(i.breakEnd) + '"></label>' +
          '<label class="ow-f">' + L5('휴무', 'Closing day', 'Ngày nghỉ', '定休日', '公休') + '<select name="closed"><option value="1"' + (i.closed ? ' selected' : '') + '>' + L5('매주 일요일', 'Sundays', 'Chủ nhật', '毎週日曜日', '每週日') + '</option><option value=""' + (i.closed ? '' : ' selected') + '>' + L5('휴무 없음', 'No closing day', 'Không nghỉ', '定休日なし', '無公休') + '</option></select></label>' +
        '</div>' +
        '<p class="ow-demo-svc-h">🦷 ' + L5('진료 항목 (예시)', 'Services (sample)', 'Dịch vụ (mẫu)', '診療項目（例）', '診療項目（範例）') + ' · <span>' + L5('가격은 동 (₫) 단위', 'prices in VND (₫)', 'giá tính bằng VND (₫)', '価格はドン（₫）', '價格以越南盾（₫）計') + '</span></p>' +
        '<div class="ow-demo-svcs" id="owDemoSvcs">' + svcs.map(svcRow).join('') + '</div>' +
        '<p class="ow-demo-svc-empty" id="owDemoSvcEmpty"' + (svcs.length ? ' hidden' : '') + '>' + L5('등록된 항목이 없어요. 아래 + 메뉴/항목 추가로 새 항목을 넣어 보세요.', 'No services yet. Use + Add a service below to add one.', 'Chưa có dịch vụ. Dùng + Thêm dịch vụ bên dưới để thêm.', '項目がありません。下の + 項目を追加 から追加してください。', '尚無項目。請用下方的 + 新增診療項目 加入。') + '</p>' +
        '<div class="ow-demo-svc-addrow"><button type="button" class="btn btn-ghost btn-sm" id="owDemoSvcAdd">+ ' + L5('메뉴/항목 추가', 'Add a service', 'Thêm dịch vụ', '項目を追加', '新增診療項目') + '</button></div>' +
        '<div class="ow-form-acts">' +
          '<button type="submit" class="btn btn-primary btn-sm">' + L5('저장 (체험 · 내 화면에만)', 'Save (trial · this screen only)', 'Lưu (thử · chỉ màn hình này)', '保存（体験・この画面だけ）', '儲存（體驗 · 僅此畫面）') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="owDemoReset">' + L5('처음 값으로', 'Reset to defaults', 'Đặt lại mặc định', '初期値に戻す', '還原預設值') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-ow="owner">← ' + L5('사장님 홈', 'Owner home', 'Trang chủ', 'オーナーホーム', '老闆首頁') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-ow="crm">' + L5('단골 관리', 'Regulars', 'Khách quen', '常連管理', '常客管理') + '</button>' +
        '</div>' +
        '<p class="ow-note">' + L5('저장해도 이 브라우저 화면에만 남아요. 공개 DB·손님 화면·실제 매장 정보는 바뀌지 않아요.', 'Saving keeps it only in this browser view. The public DB, guest screen and real store info are not changed.', 'Lưu chỉ giữ trên trình duyệt này. CSDL công khai, trang khách và thông tin quán thật không đổi.', '保存してもこのブラウザ画面にだけ残ります。公開DB・お客様画面・実際の店舗情報は変わりません。', '儲存只會留在這個瀏覽器畫面。公開資料庫、顧客畫面與實際店家資訊不會改變。') + '</p>' +
      '</form>';
    const f = document.getElementById('owDemoForm');
    if (f) {
      const fv = function (n) { const el = f.elements.namedItem(n); return el ? String(el.value || '') : ''; };
      const readServices = function () {
        const rows = Array.prototype.slice.call(f.querySelectorAll('.ow-demo-svc'));
        return rows.map(function (row, idx) {
          const nmEl = row.querySelector('.ow-demo-svc-n');
          const prEl = row.querySelector('.ow-demo-svc-p');
          const nm = nmEl ? String(nmEl.value || '').trim() : '';
          const pr = prEl ? parseInt(prEl.value, 10) : NaN;
          return { id: row.getAttribute('data-svc-id') || ('s' + (idx + 1)), name: nm, price: isNaN(pr) ? 0 : pr };
        }).filter(function (s) { return !!s.name; });
      };
      f.addEventListener('click', function (e) {
        const delBtn = e.target.closest ? e.target.closest('[data-svcdel]') : null;
        if (delBtn) {
          const row = delBtn.closest('.ow-demo-svc');
          if (row && row.parentNode) {
            row.parentNode.removeChild(row);
            const st = owDemoLoad();
            st.info.services = readServices();
            owDemoSaveState();
            const emp = document.getElementById('owDemoSvcEmpty'); if (emp) emp.hidden = st.info.services.length > 0;
            toast(L5('항목을 삭제했어요. 이 브라우저 화면에만 적용되고 공개 DB·손님 화면은 바뀌지 않아요.', 'Deleted. This applies only to this browser view — the public DB and guest screen stay unchanged.', 'Đã xoá. Chỉ áp dụng trên trình duyệt này — CSDL công khai và trang khách không đổi.', '項目を削除しました。このブラウザ画面にだけ適用され、公開DB・お客様画面は変わりません。', '已刪除項目。只套用於這個瀏覽器畫面，公開資料庫與顧客畫面不會改變。'));
          }
          return;
        }
        const addBtn = e.target.closest ? e.target.closest('#owDemoSvcAdd') : null;
        if (addBtn) {
          const box = f.querySelector('#owDemoSvcs');
          if (!box) return;
          const idx = box.querySelectorAll('.ow-demo-svc').length;
          const id = 's' + Date.now().toString(36) + idx;
          box.insertAdjacentHTML('beforeend', svcRow({ id: id, name: '', price: '' }, idx));
          const emp = document.getElementById('owDemoSvcEmpty'); if (emp) emp.hidden = true;
          const inp = box.querySelector('.ow-demo-svc:last-child .ow-demo-svc-n');
          if (inp) { try { inp.focus(); } catch (err) { /* noop */ } }
          toast(L5('새 항목을 추가했어요. 이름과 가격을 넣고 저장을 눌러 주세요.', 'Added a row. Type a name and price, then press Save.', 'Đã thêm dòng mới. Nhập tên và giá rồi nhấn Lưu.', '新しい項目を追加しました。名前と価格を入れて保存を押してください。', '已新增項目。填入名稱與價格後按儲存。'));
        }
      });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        const st = owDemoLoad();
        const info = st.info;
        info.name = fv('name').trim() || info.name;
        info.kind = fv('kind').trim() || info.kind;
        info.area = fv('area').trim() || info.area;
        info.phone = fv('phone').trim() || info.phone;
        info.addr = fv('addr').trim() || info.addr;
        info.open = fv('open') || info.open;
        info.close = fv('close') || info.close;
        info.last = fv('last') || info.last;
        info.breakStart = fv('breakStart') || info.breakStart;
        info.breakEnd = fv('breakEnd') || info.breakEnd;
        info.closed = fv('closed') ? 1 : 0;
        info.services = readServices();
        owDemoSaveState();
        toast(L5('테스트 체험에 저장했어요. 이 브라우저 화면에만 적용되고 공개 DB·손님 화면은 바뀌지 않아요.', 'Saved in the test trial. It applies only to this browser view — the public DB and guest screen stay unchanged.', 'Đã lưu vào bản thử nghiệm. Chỉ áp dụng trên trình duyệt này — CSDL công khai và trang khách không đổi.', 'テスト体験に保存しました。このブラウザ画面にだけ適用され、公開DB・お客様画面は変わりません。', '已儲存到測試體驗。只套用於這個瀏覽器畫面，公開資料庫與顧客畫面不會改變。'));
        renderOwnerEdit();
        renderOwnerHome();
        renderOwnerBanner();
      });
      const rst = document.getElementById('owDemoReset');
      if (rst) rst.addEventListener('click', function () {
        owDemoReset();
        renderOwnerEdit();
        renderOwnerHome();
        toast(L5('처음 값으로 되돌렸어요.', 'Reset to the defaults.', 'Đã đặt lại mặc định.', '初期値に戻しました。', '已還原預設值。'));
      });
    }
  }

  /* ── 단골 관리 (테스트 체험) ── */
  function owDemoCrmRender(cb) {
    const host = cb || document.getElementById('crmBody');
    if (!host) return;
    const st = owDemoLoad();
    const items = st.crm || [];
    const info = st.info;
    host.innerHTML =
      '<div class="ow-head">' +
        '<p class="eyebrow">' + L5('단골 관리', 'Regulars', 'Khách quen', '常連管理', '常客管理') + ' · ' + L5('테스트 체험용', 'Test trial', 'Bản thử nghiệm', 'テスト体験用', '測試體驗用') + '</p>' +
        '<h2 class="ow-why-h">' + L5('단골 손님 메모와 재검진 쿠폰을 미리 써 봅니다', 'Try guest notes and check-up coupons', 'Thử ghi chú khách quen và mã tái khám', '常連メモと再診クーポンを試してみます', '試用常客備註與回診優惠券') + '</h2>' +
        '<p class="ow-demo-flag">' + owDemoBadge() + ' ' + L5('아래 단골 손님 2명은 화면 체험용 예시 데이터예요. 메모는 이 브라우저에만 저장되고, 쿠폰은 미리보기만 보여 줘요(실제 발급·발송 없음).', 'The two regulars below are sample data for the trial screen. Notes are saved only in this browser, and coupons are previews only (nothing is issued or sent).', 'Hai khách quen dưới đây là dữ liệu mẫu. Ghi chú chỉ lưu trên trình duyệt này, mã chỉ xem trước (không phát hành hay gửi thật).', '下の常連2名は画面体験用のサンプルデータです。メモはこのブラウザにだけ保存され、クーポンはプレビューのみ（発行・送信なし）。', '下方兩位常客為畫面體驗用範例資料。備註只儲存在此瀏覽器，優惠券僅預覽（不會真的發行或發送）。') + '</p>' +
      '</div>' +
      owDemoTabsHTML('crm') +
      '<div class="ow-demo-list">' + items.map(function (c) {
        const open = owDemoCouponId === c.id;
        return '<article class="ow-card ow-demo-card" data-crmid="' + esc(c.id) + '">' +
          '<div class="ow-demo-card-h"><b>👤 ' + esc(c.name) + '</b><span class="ow-tag">' + L5('마지막 내원', 'Last visit', 'Lần khám gần nhất', '最終来院', '上次就診') + ' ' + esc(c.visit) + '</span></div>' +
          '<label class="ow-f ow-demo-memo">' + L5('단골 메모', 'Guest note', 'Ghi chú khách quen', '常連メモ', '常客備註') +
            '<textarea rows="2" data-crmmemo="' + esc(c.id) + '">' + esc(c.memo) + '</textarea></label>' +
          '<div class="ow-demo-btns">' +
            '<button type="button" class="btn btn-primary btn-sm" data-crmsave="' + esc(c.id) + '">' + L5('메모 저장', 'Save note', 'Lưu ghi chú', 'メモを保存', '儲存備註') + '</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-crmcoupon="' + esc(c.id) + '">' + (open ? L5('미리보기 닫기', 'Close preview', 'Đóng xem trước', 'プレビューを閉じる', '關閉預覽') : L5('쿠폰 발송 미리보기', 'Coupon send preview', 'Xem trước gửi mã', 'クーポン送信プレビュー', '優惠券發送預覽')) + '</button>' +
          '</div>' +
          (open ? '<div class="ow-demo-coupon">' +
            '<p class="ow-demo-coupon-k">📨 ' + L5('보내질 내용 미리보기', 'What would be sent (preview)', 'Nội dung sẽ gửi (xem trước)', '送信される内容プレビュー', '將發送的內容預覽') + ' ' + owDemoBadge() + '</p>' +
            '<p class="ow-demo-coupon-t"><b>[' + esc(info.name) + ']</b> ' + esc(c.name) + ' ' + L5('님, 재검진 때 이 쿠폰을 보여 주세요 → ', '— show this coupon at your check-up → ', '— hãy xuất trình mã này khi tái khám → ', '様、再診の際にこのクーポンをご提示ください → ', '您好，回診時請出示此優惠券 → ') + '<b>' + esc(c.coupon) + '</b></p>' +
            '<p class="ow-note">' + L5('미리보기만 보여 주고 실제로 발급·발송하지 않아요. (테스트 체험용)', 'Preview only — nothing is issued or sent. (test trial)', 'Chỉ xem trước — không phát hành hay gửi thật. (bản thử nghiệm)', 'プレビューのみで発行・送信はしません。（テスト体験用）', '僅供預覽，不會真的發行或發送。（測試體驗用）') + '</p>' +
          '</div>' : '') +
        '</article>';
      }).join('') + '</div>' +
      '<div class="ow-acts">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="owner">← ' + L5('사장님 홈', 'Owner home', 'Trang chủ', 'オーナーホーム', '老闆首頁') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="intake">' + L5('손님 질문지', 'Guest questions', 'Câu hỏi cho khách', 'お客様への質問', '客人問題') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="edit">' + L5('내 매장 정보', 'My store info', 'Thông tin quán', '店舗情報', '我的店家資訊') + '</button>' +
      '</div>';
  }

  /* ── 평점·리뷰 분석 (테스트 체험) ── */
  function renderOwnerReviewsDemo(host) {
    const i = owDemoLoad().info;
    const rules = [
      { k: 'd1', t: L5('예약 전 손님 질문지 3개 안내', 'Mention the three pre-booking questions', 'Nêu ba câu hỏi trước khi đặt chỗ', '予約前の質問3つを案内', '說明預約前三個問題'), d: L5('어느 부위가 불편한지, 방문 희망일, 통역 필요 여부를 먼저 확인합니다.', 'Ask which area is uncomfortable, the preferred date and whether an interpreter is needed.', 'Hỏi vùng khó chịu, ngày mong muốn và nhu cầu phiên dịch.', 'どの部位が不調か、希望日、通訳の要否を先に確認します。', '先確認哪個部位不適、希望日期與是否需要口譯。') },
      { k: 'd2', t: L5('통역 가능 여부를 답변에 명시', 'State interpreter availability in answers', 'Ghi rõ khả năng phiên dịch trong câu trả lời', '通訳可否を回答に明記', '在回覆中註明是否提供口譯'), d: L5('베트남어·한국어 통역 가능 여부를 먼저 알려 줍니다.', 'Say first whether Vietnamese and Korean interpretation is available.', 'Nói rõ có phiên dịch tiếng Việt và tiếng Hàn hay không.', 'ベトナム語・韓国語の通訳可否を先に伝えます。', '先告知是否提供越南語與韓語口譯。') },
      { k: 'd3', t: L5('치료 후 주의사항을 첫 줄에 안내', 'Put after-care first', 'Đưa dặn dò sau điều trị lên đầu', '治療後の注意点を最初の行に', '把術後注意事項放在第一行'), d: L5('시술 후 주의사항과 재검진 권장 시기를 답변 첫 줄에 넣습니다.', 'Lead with after-care and when to come back for a check-up.', 'Mở đầu bằng dặn dò sau điều trị và thời điểm tái khám.', '施術後の注意点と再診の目安を回答の最初に入れます。', '在回覆第一行說明術後注意事項與建議回診時間。') }
    ];
    host.innerHTML =
      '<div class="ow-head">' +
        '<p class="eyebrow">' + L5('평점 · 리뷰 분석', 'Ratings and review analysis', 'Điểm và phân tích đánh giá', '評価・口コミ分析', '評分 · 評論分析') + ' · ' + L5('테스트 체험용', 'Test trial', 'Bản thử nghiệm', 'テスト体験用', '測試體驗用') + '</p>' +
        '<h2>' + L5('구글 평점과 리뷰를 한곳에서', 'Google ratings and reviews in one place', 'Điểm và đánh giá Google ở một nơi', 'グーグルの評価と口コミを一か所に', 'Google 評分與評論集中在一處') + '</h2>' +
        '<p class="ow-demo-flag">' + owDemoBadge() + ' ' + L5('실제 리뷰 수집·연동 전이라 아래의 평점은 공개 Google 화면에서 볼 수 있는 참고 값만 표시해요. 분석 요약은 화면 형태를 보여 주는 예시입니다.', 'Reviews are not collected or linked yet, so only the reference rating visible on the public Google screen is shown. The summary below is a sample of the layout.', 'Chưa thu thập/liên kết đánh giá nên chỉ hiện điểm tham khảo trên trang Google công khai. Phần tóm tắt là mẫu giao diện.', '口コミの収集・連携前のため、公開Google画面で見られる参考値のみ表示します。分析サマリーは画面形式のサンプルです。', '尚未收集／連結評論，因此只顯示公開 Google 畫面可見的參考評分。分析摘要為版面範例。') + '</p>' +
      '</div>' +
      '<article class="ow-card ow-demo-rating">' +
        '<h3>⭐ Google ' + L5('공개 평점 (참고)', 'public rating (reference)', 'điểm công khai (tham khảo)', '公開評価（参考）', '公開評分（參考）') + '</h3>' +
        '<p class="ow-demo-rating-big">★ ' + esc(i.rating) + '</p>' +
        '<p class="ow-sub">' + esc(i.name) + ' · ' + esc(owDemoKindT(i.kind)) + ' · ' + esc(i.area) + ' · ' + L5('공개 화면에 보이는 값 그대로예요. (테스트 체험용 · 참고 표시)', 'exactly what the public screen shows. (test trial · reference only)', 'đúng như trang công khai. (bản thử nghiệm · chỉ tham khảo)', '公開画面の表示どおり。（テスト体験用・参考）', '與公開畫面顯示相同。（測試體驗用 · 僅供參考）') + '</p>' +
      '</article>' +
      '<article class="ow-card" style="margin-top:13px">' +
        '<h3>' + PL_ICON.ai + L5('리뷰 AI 분석 요약 (예시)', 'AI review summary (sample)', 'Tóm tắt đánh giá AI (mẫu)', '口コミAI分析サマリー（例）', '評論 AI 分析摘要（範例）') + ' ' + owDemoBadge() + '</h3>' +
        '<div class="rv-cols">' +
          '<div><p class="rv-h">' + L5('자주 언급되는 강점', 'Strengths mentioned often', 'Điểm mạnh được nhắc nhiều', 'よく挙がる強み', '常被提到的優點') + '</p><div class="rv-tags"><span>' + L5('친절한 설명', 'Clear explanations', 'Giải thích rõ', '丁寧な説明', '親切說明') + '</span><span>' + L5('예약이 편함', 'Easy booking', 'Đặt chỗ dễ', '予約しやすい', '預約方便') + '</span><span>' + L5('깨끗한 시설', 'Clean clinic', 'Sạch sẽ', '清潔な院内', '乾淨的環境') + '</span></div></div>' +
          '<div><p class="rv-h">' + L5('개선·불만 포인트', 'Points to fix', 'Điểm cần cải thiện', '改善・不満点', '待改善 · 抱怨點') + '</p><div class="rv-tags warn"><span>' + L5('대기 시간', 'Wait time', 'Thời gian chờ', '待ち時間', '等候時間') + '</span><span>' + L5('주차 안내', 'Parking info', 'Thông tin đỗ xe', '駐車案内', '停車資訊') + '</span></div></div>' +
        '</div>' +
        '<p class="rv-h" style="margin-top:14px">' + L5('AI 매장 매니저 응대 개선 제안', 'Suggested fixes for the AI manager', 'Đề xuất cải thiện cho AI quản lý', 'AI店舗マネージャー改善の提案', 'AI 店家管理者回覆改善建議') + '</p>' +
        '<ul class="rv-sug">' + rules.map(function (r) {
          const on = owDemoRules.indexOf(r.k) >= 0;
          return '<li><div class="rv-sug-t"><b>' + r.t + '</b><span>' + r.d + '</span></div>' +
            (on ? '<span class="ow-tag">' + L5('반영됨 · 체험', 'Applied · trial', 'Đã áp dụng · thử', '反映済み · 体験', '已套用 · 體驗') + '</span>' : '<button type="button" class="pl-btn" data-demorule="' + r.k + '">' + L5('AI 답변 규칙에 반영', 'Apply to AI answers', 'Áp dụng cho câu trả lời AI', 'AI回答ルールに反映', '套用到 AI 回覆規則') + '</button>') + '</li>';
        }).join('') + '</ul>' +
        '<p class="ow-note">' + L5('반영을 눌러도 실제 손님 화면 AI 답변은 공개 전까지 바뀌지 않아요. (화면 체험용)', 'Pressing apply does not change the real guest AI answers before publishing. (trial screen)', 'Nhấn áp dụng cũng không đổi câu trả lời AI thật trước khi công khai. (bản thử)', '反映を押しても公開前は実際のお客様画面のAI回答は変わりません。（画面体験用）', '按下套用也不會在公開前改變實際顧客畫面的 AI 回覆。（畫面體驗用）') + '</p>' +
      '</article>' +
      '<div class="ow-acts">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="owner">← ' + L5('사장님 홈', 'Owner home', 'Trang chủ', 'オーナーホーム', '老闆首頁') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ow="edit">' + L5('내 매장 정보', 'My store info', 'Thông tin quán', '店舗情報', '我的店家資訊') + '</button>' +
      '</div>';
  }

  /* ---------------- 배선 ---------------- */
  function wirePlace() {
    /* 이용 안내 패널의 자유 질문 — 아는 항목이면 그 자리에서 답하고, 모르면 AI 상담원에게 바로 넘긴다. */
    document.addEventListener('submit', function (e) {
      const f = e.target && e.target.closest ? e.target.closest('[data-help-form]') : null;
      if (!f) return;
      e.preventDefault();
      const inp = document.querySelector('#helpInput');
      const q = inp ? inp.value.trim() : '';
      const hit = helpMatch(q);
      const note = document.querySelector('#helpNote');
      if (hit) {
        helpTopic = hit.id;
        renderHelp();
        const inp2 = document.querySelector('#helpInput');
        if (inp2) inp2.value = '';
        return;
      }
      if (note) note.textContent = L5('적어 주신 질문은 AI 상담원에게 그대로 전달합니다.', 'Your question goes straight to the AI support agent.', 'Câu hỏi của bạn được chuyển thẳng cho tư vấn AI.', 'ご質問はそのままAI相談員へお渡しします。', '您的問題會直接交給 AI 諮詢員。');
      if (openCsChat(q)) {
        closeModal('helpModal');
      } else {
        toast(L5('AI 상담 창을 열 수 없습니다. cs.aidodo.kr 또는 godori@aidodo.kr 으로 문의해 주세요.', 'The AI chat could not open. Please use cs.aidodo.kr or godori@aidodo.kr.', 'Không mở được cửa sổ tư vấn AI. Vui lòng dùng cs.aidodo.kr hoặc godori@aidodo.kr.', 'AI相談ウィンドウを開けませんでした。cs.aidodo.kr または godori@aidodo.kr へご連絡ください。', '無法開啟 AI 諮詢視窗，請使用 cs.aidodo.kr 或 godori@aidodo.kr。'));
      }
    });
    /* 3사 종합 분석이 끝나면 추천 후보 비교의 점수·리뷰도 다시 그린다. */
    document.addEventListener('kamf:ikbatch', function () {
      try { dfRenderAiNote(); } catch (e) {}
      try { dfRenderLandmarks(); } catch (e2) {}
      try { dfRenderHome3(); } catch (e3) {}
    });
    /* 업종 선택기(#ikCat)를 바꾸면 빠른 조건 칩과 같은 상태로 맞춘다 — 다음 검색에도 유지된다.
       검색어에 남은 업종 낱말(카페·맛집)은 검색칸에서 덜어내 선택기 하나만 조건으로 남긴다. */
    document.addEventListener('kamf:ikcat', function (e) {
      const v = (e && e.detail && e.detail.cat) || '';
      dirChip = v;
      let q = dirQuery;
      try {
        if (window.KAMF_IKSAN && window.KAMF_IKSAN.stripCatWords) q = window.KAMF_IKSAN.stripCatWords(dirQuery);
      } catch (err) {}
      if (q !== dirQuery) {
        dirQuery = q;
        const input = document.getElementById('dirSearch');
        if (input) input.value = q;
      }
      dfRunSearch(false);
    });
    /* 지역(시·군·구·해외 도시)이 바뀌면 — 열려 있던 팝업을 닫고, 실증 매장 핀을 새 지역 기준으로 맞추고,
       지도가 이전 지역에 머물러 있으면 새 지역으로 옮긴다. */
    document.addEventListener('kamf:ikregion', function () {
      dfRenderMapFallback();
      try { dfRenderLandmarks(); } catch (e0) {}
      /* 지역이 바뀌면 3섹션 캐러셀을 다시 그리고, 첫 화면이면 목록 숨김 상태도 함께 맞춘다. */
      try { dfSyncResultView(); } catch (e0b) {}
      if (!dfMap) return;
      try { dfMap.closePopup(); } catch (e) {}
      gpClearPins();
      dfSyncPilotMarkers();
      dfUpdatePins([]);
      if (dirQuery) dfRunSearch(false);
      try {
        /* 방금 GPS·IP 위치로 지도를 옮겼으면(2.5초 안) 지역 경계 보기로 덮어쓰지 않고 그 위치·배율을 유지한다.
           한 번 처리하고 dfGeoFocus 를 비운다 — 그 뒤 사용자가 다른 지역을 고르면 평소처럼 경계로 이동한다. */
        if (dfGeoFocus && (Date.now() - dfGeoFocus.at) < 2500) {
          const f = dfGeoFocus;
          dfGeoFocus = null;
          dfFlyTo(f.lat, f.lng, f.z);
          return;
        }
        const b = (window.KAMF_IKSAN && window.KAMF_IKSAN.regionBounds) ? window.KAMF_IKSAN.regionBounds() : null;
        if (b && b.length === 2) {
          const box = L.latLngBounds(b);
          if (!box.contains(dfMap.getCenter())) {
            dfProgramMove = true;
            dfMap.flyToBounds(box.pad(0.03), { maxZoom: 12, duration: 0.8 });
            setTimeout(function () { dfProgramMove = false; }, 900);
          }
        }
      } catch (e) {}
    });
    document.addEventListener('keydown', function (e) {
      const t = e.target;
      if (!t || t.id !== 'dfEntSampleName') return;
      if (e.key !== 'Enter') return;
      e.preventDefault();
      dfRunEntSample(null);
    });
    /* 지자체 AI 민원 창구 — 기관명을 넣고 누르면 cs.aidodo.kr 샘플(type=public)을 새 창으로 연다. */
    document.addEventListener('submit', function (e) {
      const f = e.target;
      if (!f || !f.matches || !f.matches('[data-pub-cs-form]')) return;
      e.preventDefault();
      const inp = document.getElementById('dfPubCsInst');
      const uin = document.getElementById('dfPubCsUrl');
      const nm = (inp && inp.value.trim()) || dfPubCsName;
      const site = (uin && uin.value.trim()) || '';
      dfPubCsName = nm;
      dfPubCsUrl = site;
      const url = dfCsUrl({ name: nm, url: site, type: 'public', sector: '공공·지자체', geo: '대한민국' });
      window.open(url, '_blank', 'noopener');
      toast(L5(nm + ' AI 민원 창구를 새 창에서 열었습니다.', 'Opened the AI desk for ' + nm + ' in a new window.', 'Đã mở quầy AI của ' + nm + ' ở cửa sổ mới.', nm + ' のAI窓口を新しい窓で開きました。', '已在新視窗開啟 ' + nm + ' 的 AI 窗口。'));
    });

    document.addEventListener('click', function (e) {
      const t = e.target;
      if (!t || !t.closest) return;

      /* ── 정문 3단 전환 · 기업/공공 샘플 미리보기 · 승인 전환 ── */
      const secTabBtn = t.closest('[data-sector-tab]');
      if (secTabBtn) {
        e.preventDefault();
        dfSetSector(secTabBtn.getAttribute('data-sector-tab'), { scroll: true });
        return;
      }
      const secGoBtn = t.closest('[data-sector-go]');
      if (secGoBtn) {
        e.preventDefault();
        closePlaceDrawer();
        dfSetSector(secGoBtn.getAttribute('data-sector-go'), { scroll: true });
        return;
      }
      const entDemoBtn = t.closest('[data-ent-demo]');
      if (entDemoBtn) {
        e.preventDefault();
        dfSetEntDemo(entDemoBtn.getAttribute('data-ent-demo'));
        return;
      }
      const entPresetBtn = t.closest('[data-ent-preset]');
      if (entPresetBtn) {
        e.preventDefault();
        const pk = entPresetBtn.getAttribute('data-ent-preset');
        const pre = DF_ENT_PRESETS.filter(function (x) { return x.k === pk; })[0];
        dfRunEntSample(pre ? pre.name : '');
        return;
      }
      if (t.closest('[data-ent-sample-go]')) {
        e.preventDefault();
        dfRunEntSample(null);
        return;
      }
      /* 통합 검색 카드 → 캄프 상세 시트 (2026-12-22) — 앞단 카드는 「매장 정보」 버튼 하나만 */
      const gpDetailBtn = t.closest('[data-gp-detail]');
      if (gpDetailBtn) {
        e.preventDefault();
        const gi = Number(gpDetailBtn.getAttribute('data-gp-detail')) || 0;
        const git = gpLast[gi];
        if (git && typeof dfShowDetail === 'function' && typeof dfSgFromGp === 'function') dfShowDetail(dfSgFromGp(git));
        return;
      }
      /* 통합 검색 카드의 동의 버튼 → 3갈래 즉시 분기 모달 */
      const gpConsentBtn = t.closest('[data-gp-consent]');
      if (gpConsentBtn) {
        e.preventDefault();
        gpcOpen(Number(gpConsentBtn.getAttribute('data-gp-consent')) || 0);
        return;
      }
      /* 구글 Places 카드 → 캄프 지도에 그 자리만 표시 */
      const gpBtn = t.closest('[data-gp-focus]');
      if (gpBtn) {
        e.preventDefault();
        gpFocus(Number(gpBtn.getAttribute('data-gp-focus')) || 0);
        return;
      }
      /* 지도 핀·라벨 팝업의 「목록에서 보기」 → 해당 카드로 이동·강조 */
      const gpOpenBtn = t.closest('[data-gp-open]');
      if (gpOpenBtn) {
        e.preventDefault();
        const gi = Number(gpOpenBtn.getAttribute('data-gp-open')) || 0;
        gpHighlightCard(gi);
        const card = document.querySelector('#ikGpGrid .ik-gp-card[data-gp-idx="' + gi + '"]');
        if (card) { try { card.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) { try { card.scrollIntoView(); } catch (err2) {} } }
        try { dfMap && dfMap.closePopup(); } catch (err) {}
        return;
      }
      /* 통합 DB 카드의 「지도에서 보기」를 누르면 앱 쪽 포커스 핀(GP)은 정리한다 — 핀·팝업이 겹치지 않게 */
      if (t.closest('[data-ikfocus]') && gpLayer) { try { gpLayer.clearLayers(); } catch (e) {} }
      if (t.closest('[data-ent-approve]')) {
        e.preventDefault();
        /* 대표 승인 · 정식 연동 신청 → 위 신청서에 회사명을 채우고 그 자리로 이동 */
        dfEntApplyFromSample();
        return;
      }
      /* 앱 설치 · 다운받기 (Android beforeinstallprompt · iOS/PC 안내 모달) */
      if (t.closest('[data-appinstall]')) {
        e.preventDefault();
        closePlaceDrawer();
        setTimeout(function () { pwaInstall(); }, 160);
        return;
      }
      if (t.closest('[data-iclose]')) {
        e.preventDefault();
        closeModal('appInstallModal');
        return;
      }
      /* AI 고객센터(CS) — cs.aidodo.kr 샘플을 이 화면 안에서 바로 연다. */
      const csToggle = t.closest('[data-cs-toggle]');
      if (csToggle) {
        e.preventDefault();
        const cid = csToggle.getAttribute('data-cs-toggle');
        if (cid === 'dfPubCsLive') {
          const inp = document.getElementById('dfPubCsInst');
          const uin = document.getElementById('dfPubCsUrl');
          const nm = (inp && inp.value.trim()) || dfPubCsName;
          const site = (uin && uin.value.trim()) || '';
          dfPubCsName = nm;
          dfPubCsUrl = site;
          dfCsPanel(cid, { name: nm, url: site, type: 'public', sector: '공공·지자체', geo: '대한민국' });
        } else if (cid === 'dfKrsysCsLive') {
          /* 1호 모델 케이알시스 — 실제 CS 콘솔(tenant=krsys). */
          dfKrsysPanel(cid);
        } else {
          dfCsPanel(cid, { name: dfEntSample.q, url: dfEntSample.url, type: 'corp' });
        }
        return;
      }
      const pubDeptBtn = t.closest('[data-pub-dept]');
      if (pubDeptBtn) {
        e.preventDefault();
        dfSetPubDept(pubDeptBtn.getAttribute('data-pub-dept'));
        return;
      }
      const pubQBtn = t.closest('[data-pub-q]');
      if (pubQBtn) {
        e.preventDefault();
        dfPubQ = Number(pubQBtn.getAttribute('data-pub-q')) || 0;
        dfRenderPubDemo();
        return;
      }
      if (t.closest('[data-pub-approve]')) {
        e.preventDefault();
        dfPubApproved = !dfPubApproved;
        dfRenderPubApprove();
        return;
      }

      /* 해외 95개 도시 목록 — 도시 이름을 누르면 그 도시 지도로, 권역 카드를 누르면 그 권역 도시 목록으로. */
      const cityBtn = t.closest('[data-dbcity]');
      if (cityBtn) {
        e.preventDefault();
        dfGoCity(cityBtn.getAttribute('data-dbcity'));
        return;
      }
      const goBtn = t.closest('[data-dbgo]');
      if (goBtn) {
        e.preventDefault();
        const el = document.getElementById('dfDbGroup-' + goBtn.getAttribute('data-dbgo'));
        if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
        return;
      }

      if (t.closest('[data-dnear]')) {
        e.preventDefault();
        dfMyLocation(true);
        return;
      }
      const aboutBtn = t.closest('#dfAboutBtn');
      if (aboutBtn) {
        e.preventDefault();
        const body = document.getElementById('dfAbout');
        if (!body) return;
        const open = body.hidden;
        body.hidden = !open;
        aboutBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        const head = aboutBtn.querySelector('.df-about-t');
        const mark = aboutBtn.querySelector('.df-about-i');
        if (head) head.textContent = open
          ? L5('이 지도에 대하여 — 접기', 'About this map — close', 'Về bản đồ này — thu gọn', 'この地図について — 閉じる', '關於此地圖 — 收合')
          : L5('이 지도에 대하여 — 자세히 보기', 'About this map — details', 'Về bản đồ này — chi tiết', 'この地図について — 詳しく', '關於此地圖 — 詳細');
        if (mark) mark.textContent = open ? '▴' : '▾';
        return;
      }

      const cardEl = t.closest('.df-card');
      if (cardEl && !t.closest('button') && !t.closest('a')) {
        e.preventDefault();
        plOpenStore(cardEl.dataset.store);
        return;
      }
      /* 2026-12-25 — DB 등록·연결 매장 상세 시트의 「견적·문의 요청」 · 「예약 요청」 → 견적 전용 입력 모달 */
      const dqBtn = t.closest('[data-dtquote],[data-dtbook]');
      if (dqBtn) {
        e.preventDefault();
        dfQuoteOpen(dqBtn.hasAttribute('data-dtbook') ? 'booking' : (dqBtn.getAttribute('data-dtquote') === 'inquiry' ? 'inquiry' : 'quote'));
        return;
      }
      const storeBtn = t.closest('[data-pstore]');
      if (storeBtn) {
        e.preventDefault();
        plOpenStore(storeBtn.dataset.pstore, storeBtn.dataset.ptab || undefined);
        return;
      }
      if (t.closest('[data-pdirback]')) {
        e.preventDefault();
        plBackToDir();
        return;
      }
      const exBtn = t.closest('[data-dexample]');
      if (exBtn) {
        e.preventDefault();
        const q = exBtn.dataset.dexample || '';
        dirQuery = q;
        dirChip = '';
        dirSit = '';
        dfRegionTried = '';
        const input = document.getElementById('dirSearch');
        if (input) input.value = q;
        try { dfHistPushResults(); } catch (e) {}
        dfRunSearch(true);
        return;
      }
      /* 추천 후보 비교(1~5) · 주변 랜드마크 — 누르면 지도 포커스 + 상세 */
      const cmpBtn = t.closest('[data-cmp-idx]');
      if (cmpBtn) {
        e.preventDefault();
        dfCmpOpen(Number(cmpBtn.getAttribute('data-cmp-idx')) || 0);
        return;
      }
      const lmkBtn = t.closest('[data-lmk-idx]');
      if (lmkBtn) {
        e.preventDefault();
        dfLmkOpen(Number(lmkBtn.getAttribute('data-lmk-idx')) || 0);
        return;
      }
      /* 첫 화면 3섹션 캐러셀 — 카드 열기 · 더보기 (2026-12-22) */
      const h3c = t.closest('[data-h3-kind]');
      if (h3c) {
        e.preventDefault();
        dfH3Open(h3c.getAttribute('data-h3-kind'), Number(h3c.getAttribute('data-h3-idx')) || 0);
        return;
      }
      const h3m = t.closest('[data-h3-more]');
      if (h3m) {
        e.preventDefault();
        dfH3More(h3m.getAttribute('data-h3-more'));
        return;
      }
      const chipBtn = t.closest('[data-dchip]');
      if (chipBtn) {
        e.preventDefault();
        dirChip = (dirChip === chipBtn.dataset.dchip) ? '' : chipBtn.dataset.dchip;
        try { dfHistPushResults(); } catch (e) {}
        dfRunSearch(true);
        return;
      }
      const sitBtn = t.closest('[data-dsit]');
      if (sitBtn) {
        e.preventDefault();
        const sitKey = sitBtn.dataset.dsit;
        if (sitKey === 'custom') {
          const input = document.getElementById('dirSearch');
          if (input) {
            input.placeholder = L5('누구랑, 어떤 분위기? 예: “엄마랑 조용한 백반”, “강아지랑 갈 카페”', 'Who with, what mood? e.g. “quiet Korean set menu with mum”, “cafe I can bring my dog”', 'Đi cùng ai, không khí nào? vd: “cơm Hàn yên tĩnh với mẹ”, “quán cà phê cho chó”', '誰と、どんな雰囲気？例：「母と静かな定食」「犬と行けるカフェ」', '和誰、什麼氣氛？例：「和媽媽吃安靜的韓式定食」「能帶狗的咖啡店」');
            input.focus();
            try { input.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) { input.scrollIntoView(); }
          }
          return;
        }
        dirSit = (dirSit === sitKey) ? '' : sitKey;
        try { dfHistPushResults(); } catch (e) {}
        dfRunSearch(true);
        return;
      }
      if (t.closest('[data-dscan]')) {
        e.preventDefault();
        const scanBtn = t.closest('[data-dscan]');
        /* 눌리지 않는 상태라면 왜 눌리지 않는지 그 자리에서 말해 준다. */
        if (scanBtn.getAttribute('aria-disabled') === 'true') {
          toast(scanBtn.title || L5('지금은 AI 스캔을 쓸 수 없습니다.', 'AI scan is unavailable right now.', 'Hiện không dùng được AI quét.', '現在はAIスキャンを使えません。', '目前無法使用 AI 掃描。'));
          return;
        }
        dfScanArea(false, null, !!(dirQuery || dirChip || dirSit));
        return;
      }
      if (t.closest('[data-dfitall]')) {
        e.preventDefault();
        dfFitAll();
        return;
      }
      const focusBtn = t.closest('[data-dfocus]');
      if (focusBtn) {
        e.preventDefault();
        dfMapFocus(focusBtn.dataset.dfocus, true);
        return;
      }
      /* ── 자동완성 후보 · 1곳 상세 · 검색어 지우기 (2026-12-21) ── */
      const sgRow = t.closest('[data-sg-idx]');
      if (sgRow) {
        e.preventDefault();
        dfPickSuggest(Number(sgRow.getAttribute('data-sg-idx')) || 0);
        return;
      }
      if (t.closest('[data-sg-all]')) {
        e.preventDefault();
        dfSgAll();
        return;
      }
      if (t.closest('#dfSearchClear')) {
        e.preventDefault();
        const input = document.getElementById('dirSearch');
        if (input) { input.value = ''; try { input.focus(); } catch (e2) {} }
        dirQuery = '';
        dfSyncSearchClear();
        dfSgHide();
        if (dfDetail) dfExitDetailUi();
        /* 결과·후보 기록이 있으면 되돌려 첫 화면(dir)으로 — popstate 가 목록까지 초기화한다. */
        if (!dfHistClearSearch()) dfRunSearch(false);
        return;
      }
      if (t.closest('[data-dtclose]')) {
        e.preventDefault();
        dfHistCloseDetail();
        return;
      }
      /* 상세 시트 「지도에서 보기」 — 목록으로 돌아가 그 매장으로 지도를 옮기고 핀·팝업을 연다 */
      if (t.closest('[data-dtmap]')) {
        e.preventDefault();
        const id = dfDetail && dfDetail.id;
        if (!id || !window.KAMF_IKSAN || !window.KAMF_IKSAN.focus) return;
        dfPendingFocusId = id;
        dfHistCloseDetail();
        return;
      }
      if (t.closest('[data-dtshare]')) {
        e.preventDefault();
        dfShareDetail();
        return;
      }
      if (t.closest('[data-dtall]')) {
        e.preventDefault();
        dfSgAll();
        return;
      }
      const jumpBtn = t.closest('[data-djump]');
      if (jumpBtn) {
        e.preventDefault();
        const el = document.getElementById(jumpBtn.dataset.djump === 'find' ? 'dfFind' : 'dfDb');
        if (el) el.scrollIntoView({ block: 'start' });
        return;
      }
      if (t.closest('[data-plogin]')) {
        e.preventDefault();
        openLogin();
        return;
      }
      const talkBtn = t.closest('[data-aitalk]');
      if (talkBtn) {
        e.preventDefault();
        closePlaceDrawer();
        openAiTalk(talkBtn.getAttribute('data-aitalk'));
        return;
      }
      if (t.closest('[data-aidiff]')) {
        e.preventDefault();
        closePlaceDrawer();
        openAiTalk(plStore);
        return;
      }
      if (t.closest('[data-qrreg]')) {
        e.preventDefault();
        closePlaceDrawer();
        openQrRegister();
        return;
      }
      if (t.closest('[data-b2b]')) {
        e.preventDefault();
        openB2B();
        return;
      }
      const talkCopy = t.closest('[data-aitalk-copy]');
      if (talkCopy) {
        e.preventDefault();
        copyText(talkCopy.getAttribute('data-aitalk-copy') || '');
        toast(L5('문장을 복사했습니다. 내 AI 비서에게 붙여넣으세요.', 'Copied. Paste it into your AI assistant.', 'Đã sao chép. Dán vào trợ lý AI của bạn.', '文をコピーしました。AI秘書に貼り付けてください。', '已複製句子，請貼到您的 AI 助理。'));
        return;
      }
      if (t.closest('[data-setguest]')) {
        e.preventDefault();
        closeDrawer();
        setMode('guest');
        return;
      }
      const owStoreBtn = t.closest('[data-owstore]');
      if (owStoreBtn) {
        e.preventDefault();
        plStore = owStoreBtn.getAttribute('data-owstore');
        closeDrawer();
        renderOwnerDrawer();
        renderOwnerBanner();
        renderOwnerHome();
        renderOwnerEdit();
        /* 고른 매장이 바뀌면 홍보물 미리보기·대화도 그 매장 기준으로 다시 그린다 (2026-12-14) */
        resetDemo();
        if (activeView === 'crm' && window.KAMF_OWNER_CRM) window.KAMF_OWNER_CRM.setStore(plStore);
        return;
      }
      const maBtn = t.closest('[data-owma]');
      if (maBtn) {
        e.preventDefault();
        closeDrawer();
        if (activeView !== 'owner') switchView('owner');
        setTimeout(function () {
          const el = document.getElementById('owMarketAnalysis');
          if (el) {
            try { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (err) { el.scrollIntoView(); }
            el.classList.add('is-flash');
            setTimeout(function () { el.classList.remove('is-flash'); }, 1600);
          }
        }, 90);
        return;
      }
      if (t.closest('[data-owma-crm]')) {
        e.preventDefault();
        maCrm = { state: 'idle', data: null };
        maCrmGo();
        return;
      }
      const owAnchorBtn = t.closest('[data-owanchor]');
      if (owAnchorBtn) {
        e.preventDefault();
        const id = owAnchorBtn.getAttribute('data-owanchor');
        closeDrawer();
        if (activeView !== 'owner') switchView('owner');
        setTimeout(function () {
          const el = document.getElementById(id);
          if (el) {
            try { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (err) { el.scrollIntoView(); }
          }
        }, 90);
        return;
      }
      if (t.closest('[data-owpromo]')) {
        e.preventDefault();
        const txt = owPromoPaint();
        if (txt) toast(L5('홍보문구 초안을 만들었습니다. 확인하고 복사해 쓰세요.', 'Drafted the SNS copy. Check it and copy it.', 'Đã tạo bản nháp. Kiểm tra và sao chép.', 'SNS文案の下書きを作りました。確認してコピーしてください。', '已產生 SNS 文案草稿，請確認並複製。'));
        return;
      }
      if (t.closest('[data-owpromo-copy]')) {
        e.preventDefault();
        const pre = document.querySelector('[data-owpromo-text]');
        const txt = pre ? pre.getAttribute('data-owpromo-text') : owPromoText();
        copyText(txt);
        toast(L5('홍보문구를 복사했습니다.', 'Copied the promo text.', 'Đã sao chép nội dung.', '販促文案をコピーしました。', '已複製宣傳文案。'));
        return;
      }
      const tabBtn = t.closest('[data-ptab],[data-pltab]');
      if (tabBtn) {
        e.preventDefault();
        plGoTab(tabBtn.dataset.ptab || tabBtn.dataset.pltab);
        return;
      }
      const chip = t.closest('[data-plchip]');
      if (chip) {
        e.preventDefault();
        plSend(chip.dataset.plkind || 'home', chip.textContent.trim(), chip.dataset.plchip);
        return;
      }
      const star = t.closest('[data-rvwstar]');
      if (star) {
        e.preventDefault();
        plReviewRead();
        plReview.rating = parseInt(star.dataset.rvwstar, 10) || 0;
        plReview.draft = null;
        plReview.save = null;
        renderPlace(true);
        return;
      }
      if (t.closest('[data-rvwsave]')) {
        e.preventDefault();
        plSaveReview();
        return;
      }
      if (t.closest('[data-rvwdraft]')) {
        e.preventDefault();
        plReviewRead();
        plReview.note = String(plReview.note || '').trim();
        plReview.save = null;
        if (!plReview.rating) {
          toast(L5('별점을 먼저 골라 주세요.', 'Choose a rating first.', 'Chọn điểm trước.', '先に評価を選んでください。', '請先選擇評分。'));
          return;
        }
        if (!plReview.note) {
          toast(L5('한 줄 소감을 적어 주세요. AI는 내용을 지어내지 않습니다.', 'Write one line first — the AI does not invent content.', 'Hãy viết một dòng trước — AI không bịa nội dung.', 'ひとことを先に入力してください。AIは内容を創作しません。', '請先寫一句感想，AI 不會憑空生成內容。'));
          return;
        }
        plReview.draft = plComposeDraft(plData());
        guestReviews.unshift({ rating: plReview.rating, note: plReview.note, draft: plReview.draft, at: new Date().toISOString() });
        if (guestReviews.length > 5) guestReviews.length = 5;
        plPaintReview();
        toast(L5('초안을 만들었습니다. 확인한 뒤 KAMF에 저장하거나 복사해 직접 올리세요.', 'Draft ready. Check it, then save it to KAMF or copy it and post it yourself.', 'Đã có bản nháp. Xem lại rồi lưu vào KAMF hoặc sao chép để tự đăng.', '下書きを作成しました。確認してKAMFに保存するか、コピーしてご自身で投稿してください。', '已產出草稿。確認後可儲存到 KAMF，或複製後自行張貼。'));
        return;
      }
      if (t.closest('[data-rvwcopy]')) {
        e.preventDefault();
        if (plReview.draft) { copyText(plReview.draft); toast(T(S.toastCopied)); }
        return;
      }
      if (t.closest('[data-scstay]')) {
        e.preventDefault();
        const p = document.querySelector('#scPrompt');
        if (p) p.hidden = true;
        toast(L5('KAMF에만 남겼습니다. 언제든 다시 옮길 수 있습니다.', 'Kept on KAMF only. You can move it any time.', 'Chỉ giữ trên KAMF. Có thể chuyển bất cứ lúc nào.', 'KAMFだけに残しました。いつでも移せます。', '只留在 KAMF，隨時可以再移。'));
        return;
      }
      if (t.closest('[data-sccopy]')) {
        e.preventDefault();
        const p = document.querySelector('#scPrompt');
        if (p && p.dataset.scurl) { copyText(p.dataset.scurl); toast(T(S.toastCopied)); }
        return;
      }
      if (t.closest('[data-aropen]')) { e.preventDefault(); closePlaceDrawer(); closeDrawer(); openAiRead(); return; }
      /* ── 2026-12-22 · 2축 사장님 홈 · 체험/인증 시트 · 손님 내 기록 ── */
      if (t.closest('[data-s2axis]')) {
        e.preventDefault();
        const k = t.closest('[data-s2axis]').getAttribute('data-s2axis');
        owAxis = (owAxis === k) ? '' : k;
        renderS2Pane();
        return;
      }
      if (t.closest('[data-s2extra]')) {
        e.preventDefault();
        const el = t.closest('[data-s2extra]');
        const key = el.getAttribute('data-s2extra');
        const st = owExtraState();
        st[key] = !st[key];
        owExtraSave(st);
        const rowEl = document.querySelector('[data-s2exrow="' + key + '"]');
        const bodyEl = document.querySelector('[data-s2exbody="' + key + '"]');
        if (rowEl) rowEl.classList.toggle('is-on', !!st[key]);
        if (bodyEl) bodyEl.hidden = !st[key];
        el.setAttribute('aria-checked', st[key] ? 'true' : 'false');
        return;
      }
      /* ── 2026-12-22 · 사장님 테스트 체험(Opal Dental Clinic) 화면 안 동작 — 전부 localStorage만 사용 ── */
      const demoRv = t.closest('[data-rvact]');
      if (demoRv) {
        e.preventDefault();
        const id = demoRv.getAttribute('data-rvid');
        const act = demoRv.getAttribute('data-rvact');
        const st = owDemoLoad();
        const r = (st.reserve || []).filter(function (x) { return x.id === id; })[0];
        if (r) {
          if (act === 'ok') {
            r.status = 'ok';
            owDemoOpenReply = '';
            owDemoSaveState();
            toast(L5('예약·문의를 확인 처리했어요. (체험 · 내 화면에만 저장)', 'Marked as confirmed. (trial · saved on this screen only)', 'Đã xác nhận. (thử · chỉ lưu trên màn hình này)', '確認済みにしました。（体験・この画面にだけ保存）', '已標記為確認。（體驗 · 只儲存在此畫面）'));
          } else if (act === 'reject') {
            r.status = 'rejected';
            owDemoOpenReply = '';
            owDemoSaveState();
            toast(L5('거절 처리했어요. (체험 · 내 화면에만 저장)', 'Marked as declined. (trial · saved on this screen only)', 'Đã từ chối. (thử · chỉ lưu trên màn hình này)', 'お断りにしました。（体験・この画面にだけ保存）', '已標記為婉拒。（體驗 · 只儲存在此畫面）'));
          } else if (act === 'reply') {
            owDemoOpenReply = (owDemoOpenReply === id) ? '' : id;
          }
          renderOwnerReserve();
          if (act === 'reply' && owDemoOpenReply) {
            const ta = document.querySelector('[data-rvform="' + id + '"] textarea');
            if (ta) { try { ta.focus(); } catch (err) {} }
          }
        }
        return;
      }
      const demoRvCancel = t.closest('[data-rvcancel]');
      if (demoRvCancel) {
        e.preventDefault();
        owDemoOpenReply = '';
        renderOwnerReserve();
        return;
      }
      const demoQOn = t.closest('[data-qon]');
      if (demoQOn) {
        e.preventDefault();
        const st = owDemoLoad();
        st.intake.on = !st.intake.on;
        owDemoSaveState();
        renderOwnerIntake();
        toast(st.intake.on ? L5('손님 질문지를 켰어요. (체험)', 'Guest questions turned on. (trial)', 'Đã bật câu hỏi cho khách. (thử)', 'お客様への質問をオンにしました。（体験）', '已開啟客人問題。（體驗）') : L5('손님 질문지를 껐어요. (체험)', 'Guest questions turned off. (trial)', 'Đã tắt câu hỏi cho khách. (thử)', 'お客様への質問をオフにしました。（体験）', '已關閉客人問題。（體驗）'));
        return;
      }
      const demoQTog = t.closest('[data-qtog]');
      if (demoQTog) {
        e.preventDefault();
        const qid = demoQTog.getAttribute('data-qtog');
        const st = owDemoLoad();
        const q = (st.intake.items || []).filter(function (x) { return x.id === qid; })[0];
        if (q) q.on = !q.on;
        owDemoSaveState();
        renderOwnerIntake();
        return;
      }
      const demoQDel = t.closest('[data-qdel]');
      if (demoQDel) {
        e.preventDefault();
        const qid = demoQDel.getAttribute('data-qdel');
        const st = owDemoLoad();
        st.intake.items = (st.intake.items || []).filter(function (x) { return x.id !== qid; });
        owDemoSaveState();
        renderOwnerIntake();
        toast(L5('질문을 삭제했어요. (체험)', 'Question removed. (trial)', 'Đã xoá câu hỏi. (thử)', '質問を削除しました。（体験）', '已刪除問題。（體驗）'));
        return;
      }
      const demoCrmSave = t.closest('[data-crmsave]');
      if (demoCrmSave) {
        e.preventDefault();
        const cid = demoCrmSave.getAttribute('data-crmsave');
        const ta = document.querySelector('[data-crmmemo="' + cid + '"]');
        const st = owDemoLoad();
        const c = (st.crm || []).filter(function (x) { return x.id === cid; })[0];
        if (c && ta) c.memo = ta.value.trim();
        owDemoSaveState();
        toast(L5('단골 메모를 저장했어요. (체험 · 내 화면에만)', 'Guest note saved. (trial · this screen only)', 'Đã lưu ghi chú. (thử · chỉ màn hình này)', '常連メモを保存しました。（体験・この画面だけ）', '已儲存常客備註。（體驗 · 僅此畫面）'));
        return;
      }
      const demoCrmCoupon = t.closest('[data-crmcoupon]');
      if (demoCrmCoupon) {
        e.preventDefault();
        const cid = demoCrmCoupon.getAttribute('data-crmcoupon');
        owDemoCouponId = (owDemoCouponId === cid) ? '' : cid;
        owDemoCrmRender();
        return;
      }
      const demoRule = t.closest('[data-demorule]');
      if (demoRule) {
        e.preventDefault();
        const rk = demoRule.getAttribute('data-demorule');
        const at = owDemoRules.indexOf(rk);
        if (at >= 0) owDemoRules.splice(at, 1); else owDemoRules.push(rk);
        renderOwnerReviews();
        return;
      }
      /* ── 사장님 콘솔 — 견적·문의 접수 회신 (2026-12-25) ── */
      if (t.closest('[data-owqrefresh]')) { e.preventDefault(); owQuoteLoad(owQuoteStoreKey()); return; }
      const owqApprove = t.closest('[data-owqapprove]');
      if (owqApprove) { e.preventDefault(); owQuoteReply(owqApprove.getAttribute('data-owqapprove'), { decision: 'approve_draft' }); return; }
      const owqDecline = t.closest('[data-owqdecline]');
      if (owqDecline) { e.preventDefault(); owQuoteReply(owqDecline.getAttribute('data-owqdecline'), { decision: 'decline' }); return; }
      const owqEditBtn = t.closest('[data-owqedit]');
      if (owqEditBtn) {
        e.preventDefault();
        const c = owqEditBtn.getAttribute('data-owqedit') || '';
        owQuote.edit = (owQuote.edit === c) ? '' : c;
        owQuoteRedraw();
        if (owQuote.edit) { try { const ta = document.getElementById('owQuoteReply'); if (ta) ta.focus(); } catch (err) {} }
        return;
      }
      const owqSend = t.closest('[data-owqsend]');
      if (owqSend) {
        e.preventDefault();
        const ta = document.getElementById('owQuoteReply');
        const v = ta ? String(ta.value || '').trim() : '';
        if (!v) {
          toast(L5('회신 내용을 입력해 주세요.', 'Please write the reply.', 'Vui lòng nhập nội dung phản hồi.', '返信内容を入力してください。', '請輸入回覆內容。'));
          if (ta) { try { ta.focus(); } catch (err) {} }
          return;
        }
        owQuoteReply(owqSend.getAttribute('data-owqsend'), { decision: 'edit', owner_reply: v });
        return;
      }
      if (t.closest('[data-owverify]')) { e.preventDefault(); openVerify(); return; }
      if (t.closest('[data-vclose]')) { e.preventDefault(); dfUserCloseModal('verifyModal'); return; }
      if (t.closest('[data-vkind]')) {
        e.preventDefault();
        owVerifyKind = t.closest('[data-vkind]').getAttribute('data-vkind') === 'intl' ? 'intl' : 'kr';
        owVerifyDone = '';
        renderVerify();
        if (owVerifyKind === 'kr') {
          /* 국세청 자동 확인 스위치(GET /v1/kamf/biz/health) — 켜져 있으면 안내 문구를 바꿔 다시 그린다 */
          owNtsHealth().then(function () {
            if (owVerifyKind !== 'kr' || owVerifyDone) return;
            var vf = document.getElementById('verifyKrForm');
            if (vf && ((vf.bizno && vf.bizno.value) || (vf.ceo && vf.ceo.value))) return; /* 입력 중이면 다시 그리지 않는다 */
            renderVerify();
          });
        }
        return;
      }
      if (t.closest('[data-vback]')) {
        e.preventDefault();
        owVerifyKind = '';
        owVerifyDone = '';
        renderVerify();
        return;
      }
      if (t.closest('[data-vgoogle]')) {
        e.preventDefault();
        owVerifyReqSet({ at: new Date().toISOString(), kind: 'intl', method: 'google_business' });
        owVerifyDone = L5('Google 비즈니스 프로필 연동은 아직 준비 중이에요. 담당자에게 확인 요청만 남겼어요.', 'Linking a Google Business Profile is still being prepared. We only left a check request for our staff.', 'Liên kết Google Business Profile đang được chuẩn bị. Chỉ để lại yêu cầu cho nhân viên.', 'Googleビジネスプロフィール連携は準備中です。担当者への確認依頼だけを残しました。', 'Google 商家檔案串接還在準備中。只留下了給專人的確認請求。');
        renderVerify();
        return;
      }
      if (t.closest('[data-vsend]')) {
        e.preventDefault();
        owVerifyReqSet({ at: new Date().toISOString(), kind: 'intl', method: 'phone_code' });
        owVerifyDone = L5('문자로 6자리 코드를 보내는 연결은 아직 준비 중이에요. 담당자에게 확인 요청만 남겼어요.', 'Sending a 6-digit code by text is still being prepared. We only left a check request for our staff.', 'Gửi mã 6 số bằng tin nhắn đang được chuẩn bị. Chỉ để lại yêu cầu cho nhân viên.', 'SMSで6桁コードを送る仕組みは準備中です。担当者への確認依頼だけを残しました。', '用簡訊傳送 6 位數驗證碼還在準備中。只留下了給專人的確認請求。');
        renderVerify();
        return;
      }
      if (t.closest('[data-vcode]')) {
        e.preventDefault();
        owVerifyReqSet({ at: new Date().toISOString(), kind: 'intl', method: 'phone_code' });
        owVerifyDone = L5('아직 인증 코드 발송이 연결되지 않아 코드를 확인할 수 없어요. 담당자에게 확인 요청만 남겼어요.', 'The code sending is not connected yet, so the code cannot be checked. We only left a check request for our staff.', 'Chưa nối việc gửi mã nên không thể kiểm tra mã. Chỉ để lại yêu cầu cho nhân viên.', 'まだ認証コードの送信が未接続のため、コードを確認できません。担当者への確認依頼だけを残しました。', '驗證碼傳送尚未串接，所以無法確認驗證碼。只留下了給專人的確認請求。');
        renderVerify();
        return;
      }
      if (t.closest('[data-gmy]')) { e.preventDefault(); openGuestMine(t.closest('[data-gmy]').getAttribute('data-gmy')); return; }
      if (t.closest('[data-gmygo]')) { e.preventDefault(); dfUserCloseModal('gmyModal'); closePlaceDrawer(); plBackToDir(); return; }
      if (t.closest('[data-gmclose]')) { e.preventDefault(); dfUserCloseModal('gmyModal'); return; }
      if (t.closest('[data-dtfav]')) {
        e.preventDefault();
        const it = dfDetail;
        if (!it) return;
        const on = guestFavToggle(it);
        const b = t.closest('[data-dtfav]');
        b.innerHTML = (on ? '♥' : '♡') + ' <span class="df-dt-pill-t">' + L5('찜', 'Save', 'Yêu thích', 'お気に入り', '收藏') + '</span>';
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        toast(on ? L5('찜했어요. [내 리뷰/찜]에서 볼 수 있어요.', 'Saved. See it in [My reviews & favorites].', 'Đã thích. Xem ở [Đánh giá & yêu thích].', 'お気に入りに追加しました。[私の口コミ・お気に入り]で見られます。', '已收藏，可在[我的評論與收藏]查看。') : L5('찜을 뺐어요.', 'Removed from favorites.', 'Đã bỏ yêu thích.', 'お気に入りから外しました。', '已取消收藏。'));
        return;
      }
      if (t.closest('[data-share]')) { e.preventDefault(); closePlaceDrawer(); openShare(); return; }
      if (t.closest('#ownerLoginBtn') || t.closest('#drawerLogin')) { e.preventDefault(); openLogin(); return; }
      if (t.closest('[data-lg-add-owner]')) { e.preventDefault(); addOwnerRoleFromModal(t.closest('[data-lg-add-owner]')); return; }
      if (t.closest('[data-lg-logout]')) {
        e.preventDefault();
        kamfLogout();
        return;
      }
      if (t.closest('#placeMenuBtn')) {
        e.preventDefault();
        const dr = document.querySelector('#placeDrawer');
        if (dr && dr.classList.contains('on')) { closePlaceDrawer(); try { dfHistPopOverlay('drawer:place'); } catch (e) {} } else openPlaceDrawer();
        return;
      }
      if (t.closest('#placeDrawerClose') || t.closest('#placeVeil')) { closePlaceDrawer(); try { dfHistPopOverlay('drawer:place'); } catch (e) {} return; }
      if (t.closest('[data-plcopyreq]')) {
        const sum = plReqSummary();
        if (sum) { copyText(sum.text); toast(T(S.toastCopied)); }
        return;
      }
      if (t.closest('[data-plnewreq]')) {
        const form = document.querySelector('#plReqForm');
        const out = document.getElementById('plReqOut');
        if (out) out.innerHTML = '';
        if (form) { form.hidden = false; try { form.reset(); } catch (err) {} }
        plRenderMyBook();
        return;
      }
      if (t.closest('[data-plrefresh]')) {
        plBookSync().then(function () {
          toast(L5('예약 상태를 새로 확인했습니다.', 'Booking status refreshed.', 'Đã làm mới trạng thái đặt bàn.', '予約状態を更新しました。', '已重新確認預約狀態。'));
        });
        return;
      }
      if (t.closest('[data-plnotif]')) { plNotifAsk(); return; }
      if (t.closest('[data-copyaddr]')) {
        copyText(T(plData().addr));
        toast(T(S.toastCopied));
        return;
      }
      if (t.closest('[data-artab]')) {
        plAiReadTab = t.closest('[data-artab]').dataset.artab;
        renderAiRead();
        return;
      }
      if (t.closest('[data-arclose]')) { dfUserCloseModal('aiReadModal'); return; }
      if (t.closest('[data-hclose]')) { dfUserCloseModal('helpModal'); return; }
      if (t.closest('[data-help]')) {
        e.preventDefault();
        closePlaceDrawer();
        openHelp(t.closest('[data-help]').getAttribute('data-help') || 'use');
        return;
      }
      const helpQ = t.closest('[data-help-q]');
      if (helpQ) {
        e.preventDefault();
        helpTopic = helpQ.getAttribute('data-help-q');
        renderHelp();
        return;
      }
      if (t.closest('[data-csopen-hero]')) {
        e.preventDefault();
        if (!openCsChat('')) toast(L5('AI 상담 창을 열 수 없습니다. cs.aidodo.kr 또는 godori@aidodo.kr 으로 문의해 주세요.', 'The AI chat could not open. Please use cs.aidodo.kr or godori@aidodo.kr.', 'Không mở được cửa sổ tư vấn AI. Vui lòng dùng cs.aidodo.kr hoặc godori@aidodo.kr.', 'AI相談ウィンドウを開けませんでした。cs.aidodo.kr または godori@aidodo.kr へご連絡ください。', '無法開啟 AI 諮詢視窗，請使用 cs.aidodo.kr 或 godori@aidodo.kr。'));
        return;
      }
      if (t.closest('[data-csopen]')) {
        e.preventDefault();
        const inp = document.querySelector('#helpInput');
        const q = inp && inp.value ? inp.value.trim() : '';
        if (!openCsChat(q)) toast(L5('AI 상담 창을 열 수 없습니다. cs.aidodo.kr 또는 godori@aidodo.kr 으로 문의해 주세요.', 'The AI chat could not open. Please use cs.aidodo.kr or godori@aidodo.kr.', 'Không mở được cửa sổ tư vấn AI. Vui lòng dùng cs.aidodo.kr hoặc godori@aidodo.kr.', 'AI相談ウィンドウを開けませんでした。cs.aidodo.kr または godori@aidodo.kr へご連絡ください。', '無法開啟 AI 諮詢視窗，請使用 cs.aidodo.kr 或 godori@aidodo.kr。'));
        return;
      }
      const helpForm = t.closest('[data-help-form]');
      if (helpForm && !t.closest('button')) { e.preventDefault(); return; }
      if (t.closest('[data-lclose]')) { dfUserCloseModal('loginModal'); return; }
      if (t.closest('[data-qclose]')) { dfUserCloseModal('qrModal'); return; }
      if (t.closest('[data-atclose]')) { dfUserCloseModal('aiTalkModal'); return; }
      /* ── 내 피클·AI 비서에 캄프 알려주기 (안내문 복사) ── */
      if (t.closest('#kamfHandoffBtn') || t.closest('#hdrHandoffBtn') || t.closest('#plHandoffBtn')) { e.preventDefault(); openHandoff(); return; }
      if (t.closest('[data-hclose]')) { dfUserCloseModal('handoffModal'); return; }
      const hoCopy = t.closest('[data-handoff-copy]');
      if (hoCopy) { e.preventDefault(); handoffCopy(hoCopy); return; }
      if (t.closest('[data-handoff-pickle]')) { e.preventDefault(); dfUserCloseModal('handoffModal'); openPickle(); return; }
      /* ── 피클(내 AI 비서) 연동 시트 ── */
      if (t.closest('#plPickleBtn') || t.closest('#owPickleBtn') || t.closest('[data-pickle-open]')) {
        e.preventDefault();
        openPickle();
        return;
      }
      if (t.closest('[data-pclose]')) { dfUserCloseModal('pickleModal'); return; }
      if (t.closest('[data-pickle-oneclick]')) { e.preventDefault(); pickleOneClick(); return; }
      if (t.closest('[data-pickle-issue]') || t.closest('[data-pickle-again]')) { e.preventDefault(); pickleIssue(); return; }
      if (t.closest('[data-pickle-test]')) { e.preventDefault(); pickleTest(); return; }
      if (t.closest('[data-pickle-revoke]')) { e.preventDefault(); pickleRevoke(); return; }
      const pCopy = t.closest('[data-pickle-copy]');
      if (pCopy) {
        e.preventDefault();
        if (pickleGrant && pickleGrant.token) pickleCopy(aidodoConnectLine(pickleGrant.token), pCopy);
        return;
      }
      const pCopyTx = t.closest('[data-pickle-copytext]');
      if (pCopyTx) {
        e.preventDefault();
        pickleCopy(pCopyTx.getAttribute('data-pickle-copytext') || '', pCopyTx);
        return;
      }
      const pSay = t.closest('[data-pickle-say]');
      if (pSay) {
        e.preventDefault();
        pickleCopy(pSay.getAttribute('data-pickle-say') || '', null);
        return;
      }
      if (t.closest('[data-pickle-cs]')) {
        e.preventDefault();
        if (!openCsChat('')) toast(L5('AI 상담 창을 열 수 없습니다. cs.aidodo.kr 또는 godori@aidodo.kr 으로 문의해 주세요.', 'The AI chat could not open. Please use cs.aidodo.kr or godori@aidodo.kr.', 'Không mở được cửa sổ tư vấn AI. Vui lòng dùng cs.aidodo.kr hoặc godori@aidodo.kr.', 'AI相談ウィンドウを開けませんでした。cs.aidodo.kr または godori@aidodo.kr へご連絡ください。', '無法開啟 AI 諮詢視窗，請使用 cs.aidodo.kr 或 godori@aidodo.kr。'));
        return;
      }
      if (t.closest('[data-sclose]')) { dfUserCloseModal('shareModal'); return; }
      /* ── 견적·문의 요청 모달 (2026-12-25) ── */
      const qtType = t.closest('[data-qttype]');
      if (qtType) { e.preventDefault(); dfQuoteCapture(); dfQuote.type = qtType.getAttribute('data-qttype') || 'quote'; dfQuotePaint(false, true); return; }
      const qtTpl = t.closest('[data-qttpl]');
      if (qtTpl) { e.preventDefault(); dfQuoteCapture(); dfQuote.template = qtTpl.getAttribute('data-qttpl') || dfQuote.template; dfQuotePaint(false, true); return; }
      const qtRef = t.closest('[data-qtrefresh]');
      if (qtRef) { e.preventDefault(); dfQuoteCheck(qtRef.getAttribute('data-qtrefresh') || dfQuote.code); return; }
      const qtChk = t.closest('[data-qtcheck]');
      if (qtChk) { e.preventDefault(); dfQuoteCheck(qtChk.getAttribute('data-qtcheck')); return; }
      if (t.closest('[data-qtnew]')) { e.preventDefault(); dfQuotePaint(true); return; }
      if (t.closest('[data-qtclose]')) { e.preventDefault(); dfUserCloseModal('dfQuoteModal'); return; }
      const rvDemoBtn = t.closest('[data-rvdemo]');
      if (rvDemoBtn) {
        const k = rvDemoBtn.dataset.rvdemo;
        rvDemo[k] = !rvDemo[k];
        renderOwnerReviews();
        return;
      }
      const rvSave = t.closest('[data-rvsave]');
      if (rvSave) {
        const k = rvSave.dataset.rvsave;
        const inp = document.querySelector('[data-rvurl="' + k + '"]');
        const v = inp ? inp.value.trim() : '';
        if (!v) { toast(L5('매장 URL을 먼저 입력해 주세요.', 'Enter the store URL first.', 'Nhập URL của quán trước.', '店舗URLを先に入力してください。', '請先輸入店家 URL。')); return; }
        if (!/^https?:\/\//i.test(v)) { toast(L5('http:// 또는 https://로 시작하는 주소를 넣어 주세요.', 'Use an address starting with http:// or https://.', 'Dùng địa chỉ bắt đầu bằng http:// hoặc https://.', 'http:// または https:// で始まるURLを入れてください。', '請輸入以 http:// 或 https:// 開頭的網址。')); return; }
        rvUrls[k] = v;
        renderOwnerReviews();
        toast(L5('체험 모드에 저장했습니다. 실제 수집·분석 연동은 준비 중입니다.', 'Saved in demo mode. Real collection and analysis are being prepared.', 'Đã lưu ở chế độ thử. Việc thu thập thật đang chuẩn bị.', '体験モードに保存しました。実際の収集・分析連携は準備中です。', '已儲存於體驗模式。實際收集與分析串接正在準備中。'));
        return;
      }
      const ruleBtn = t.closest('[data-rule]');
      if (ruleBtn) {
        const k = ruleBtn.dataset.rule;
        if (plRules.indexOf(k) < 0) plRules.push(k);
        renderOwnerReviews();
        renderPlChats();
        toast(L5('고객용 AI 매장 매니저 답변 규칙에 반영했습니다(체험).', 'Added to the guest AI manager’s answer rules (demo).', 'Đã thêm vào quy tắc trả lời của AI trên trang khách (thử).', 'お客様向けAI店舗マネージャーの回答ルールに反映しました（体験）。', '已加入顧客端 AI 店家管理者的回覆規則（體驗）。'));
        return;
      }
      const owr = t.closest('[data-owrate]');
      if (owr) {
        const id = owr.getAttribute('data-owrate');
        const n = owNeiList.filter(function (x) { return x.id === id; })[0];
        if (n) owRateFetch(n, !!(owRate[id] && owRate[id].state === 'done'));
        return;
      }
      const owTop = t.closest('[data-owrate-top]');
      if (owTop) {
        toast(L5('옆집을 한 곳씩 순서대로 조회합니다. 잠시만 기다려 주세요.', 'Checking the shops one at a time. One moment.', 'Tra cứu từng quán một. Vui lòng chờ.', '隣の店を1店ずつ順に取得します。少々お待ちください。', '將依序查詢鄰近店家，請稍候。'));
        owRateTop(parseInt(owTop.getAttribute('data-owrate-top'), 10) || 3);
        return;
      }
      const owBtn = t.closest('[data-ow]');
      if (owBtn) {
        e.preventDefault();
        const v = owBtn.dataset.ow;
        closeDrawer();
        /* 고객 화면·매장 디렉토리 = 고객용 첫 화면(매장 지도). 사장님 모드 안의 옛 샘플 뷰로 보내지 않는다. */
        if (v === 'guest') { plBackToDir(); return; }
        if (v === 'dir') { plBackToDir({ focus: plStore || 'seoul' }); return; }
        switchView(v, v === 'about' ? { scrollTo: 'apply' } : undefined);
        return;
      }
      if (t.closest('[data-owfly-showqr]')) {
        e.preventDefault();
        const showQr = function () {
          if (owFly.key && owFly.summary && owFly.summary.qr && window.KAMF_FLYWHEEL && window.KAMF_FLYWHEEL.showOwnerQr) {
            window.KAMF_FLYWHEEL.showOwnerQr({ storeKey: owFly.key, data: owFly.summary, lang: lang });
          }
        };
        if (window.KAMF_FLYWHEEL) showQr();
        else kamfEnsureScript('flywheel').then(showQr);
        return;
      }
      if (t.closest('[data-owfly-toggle]')) { e.preventDefault(); owFlyToggle(); return; }
      if (t.closest('#owExit')) { plBackToDir(); return; }
      if (t.closest('#owGuestLink')) { plBackToDir(); return; }
      if (t.closest('#owAiReadLink')) { closeDrawer(); openAiRead(); return; }
      if (t.closest('[data-oback]')) { e.preventDefault(); plBackToDir(); return; }
      if (t.closest('#plBrand') || t.closest('#owBrand')) { e.preventDefault(); plBackToDir(); return; }
    });

    document.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'dirSearch') {
        if ((e.target.value || '') !== dirQuery) dfRegionTried = '';
        dirQuery = e.target.value || '';
        dfSyncSearchClear();
        clearTimeout(dirDebounce);
        clearTimeout(dfSgTimer);
        const v = dirQuery.trim();
        if (!v) {
          /* 검색어를 지우면 후보·상세를 닫고 기본 지역 화면으로 돌아간다(결과·후보 기록은 되돌린다) */
          dfSgHide();
          if (dfDetail) dfExitDetailUi();
          try { dfHistClearSearch(); } catch (e) {}
          dfRunSearch(false);
          return;
        }
        /* 입력 중에는 하단 시트·지도를 건드리지 않고, 200ms 뒤 후보 드롭다운만 띄운다 */
        dfSgTimer = setTimeout(function () { dfSgRun(dirQuery); }, 240);
        return;
      }
      if (e.target && e.target.matches && e.target.matches('[data-rvwnote]')) {
        plReview.note = e.target.value;
        if (plReview.save && plReview.save.ok) {
          plReview.save = null;
          const s = document.querySelector('[data-rvwstatus]');
          if (s) s.remove();
        }
        return;
      }
      if (e.target && e.target.matches && e.target.matches('[data-rvwauthor]')) {
        plReview.author = e.target.value.trim();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.target && e.target.id === 'dirSearch' && e.key === 'Enter') {
        e.preventDefault();
        clearTimeout(dirDebounce);
        clearTimeout(dfSgTimer);
        /* 후보가 1곳이면 그 매장 상세로, 여러 곳이면 전체 목록으로 (화살표 선택이 있으면 그 후보) */
        dfEnterAction();
        return;
      }
      if (e.target && e.target.id === 'dirSearch' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        if (!dfSgOpen || !dfSgItems.length) return;
        e.preventDefault();
        const n = dfSgItems.length;
        let i = dfSgActive;
        if (e.key === 'ArrowDown') i = (i + 1) % n;
        else i = (i <= 0 ? n - 1 : i - 1);
        dfSgActive = i;
        dfSgRender();
        const el = document.getElementById('dfSgOpt' + i);
        if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: 'nearest' }); } catch (e2) {} }
        return;
      }
      if (e.target && e.target.id === 'dirSearch' && e.key === 'Escape') {
        if (dfSgOpen) {
          e.preventDefault();
          dfSgHide();
          /* 후보 드롭다운 항목이 있으면 되돌린다 — popstate 가 직전 화면(첫 화면·결과 목록)을 복원한다. */
          if (dfHistKind() === 'suggest') { try { history.back(); } catch (e2) {} }
        }
      }
    });

    /* 한글 조합(삼성 키보드 등)이 끝나는 순간 바로 후보를 찾는다 —
       조합 중 input 이벤트만으로는 마지막 글자가 검색어에 안 들어오거나, Enter 없이 후보가 안 나오던 문제. */
    document.addEventListener('compositionend', function (e) {
      if (!e.target || e.target.id !== 'dirSearch') return;
      if ((e.target.value || '') !== dirQuery) dfRegionTried = '';
      dirQuery = e.target.value || '';
      dfSyncSearchClear();
      clearTimeout(dirDebounce);
      clearTimeout(dfSgTimer);
      const v = dirQuery.trim();
      if (!v) {
        dfSgHide(); if (dfDetail) dfExitDetailUi();
        try { dfHistClearSearch(); } catch (e2) {}
        dfRunSearch(false); return;
      }
      dfSgTimer = setTimeout(function () { dfSgRun(dirQuery); }, 240);
    });

    document.addEventListener('submit', function (e) {
      const f = e.target;
      if (f && f.matches && f.matches('[data-plchat]')) {
        e.preventDefault();
        const input = f.querySelector('input[name="q"]');
        const val = input ? input.value : '';
        if (input) input.value = '';
        plSend(f.dataset.plchat, val);
        return;
      }
      if (f && f.id === 'plReqForm') { plSubmitReq(e); }
      if (f && f.id === 'dfQuoteForm') { dfQuoteSubmit(e); }
      if (f && f.id === 'verifyKrForm') { owVerifyKrSubmit(e, f); }
      if (f && f.id === 'dfEntApplyForm') { dfEntApplySubmit(e); }
      if (f && f.matches && f.matches('[data-rvform]')) {
        e.preventDefault();
        const id = f.getAttribute('data-rvform');
        const tael = f.querySelector('textarea[name="reply"]');
        const txt = tael ? tael.value.trim() : '';
        if (!txt) { toast(L5('답장 내용을 적어 주세요.', 'Please write a reply.', 'Vui lòng nhập nội dung trả lời.', '返信内容を入力してください。', '請輸入回覆內容。')); return; }
        const st = owDemoLoad();
        const r = (st.reserve || []).filter(function (x) { return x.id === id; })[0];
        if (r) { r.reply = txt; r.status = 'replied'; }
        owDemoOpenReply = '';
        owDemoSaveState();
        renderOwnerReserve();
        toast(L5('답장을 저장했어요. (체험 · 실제로 손님에게 발송되지 않아요)', 'Reply saved. (trial · not sent to the guest)', 'Đã lưu trả lời. (thử · không gửi cho khách)', '返信を保存しました。（体験・お客様には送信されません）', '已儲存回覆。（體驗 · 不會真的發送給客人）'));
        return;
      }
      if (f && f.id === 'owQAdd') {
        e.preventDefault();
        const inp = f.querySelector('input[name="q"]');
        const q = inp ? inp.value.trim() : '';
        if (!q) { toast(L5('새 질문을 적어 주세요.', 'Please type a new question.', 'Nhập câu hỏi mới.', '新しい質問を書いてください。', '請輸入新問題。')); return; }
        const st = owDemoLoad();
        st.intake.items = st.intake.items || [];
        st.intake.items.push({ id: 'q' + Date.now(), text: q, on: true });
        st.intake.on = true;
        owDemoSaveState();
        renderOwnerIntake();
        toast(L5('질문을 추가했어요. (체험)', 'Question added. (trial)', 'Đã thêm câu hỏi. (thử)', '質問を追加しました。（体験）', '已新增問題。（體驗）'));
        return;
      }
    });

    const sel = document.querySelector('#plLangSel');
    if (sel) sel.addEventListener('change', function () { applyLang(sel.value); });
    const owSel = document.querySelector('#owLangSel');
    if (owSel) owSel.addEventListener('change', function () { applyLang(owSel.value); });

    /* 헤더 한 줄 재계산 — 창 크기·회전·폰트 로딩·SSO 배지(비동기로 그려짐) 변화 때마다 */
    let hdrFitTimer = 0;
    function scheduleFitHeader() { clearTimeout(hdrFitTimer); hdrFitTimer = setTimeout(fitPlaceHeader, 60); }
    window.addEventListener('resize', scheduleFitHeader);
    window.addEventListener('orientationchange', scheduleFitHeader);
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(function () { fitPlaceHeader(); }).catch(function () {});
    }
    const accBox = document.querySelector('#aidodoAccount');
    if (accBox && window.MutationObserver) {
      try { new MutationObserver(scheduleFitHeader).observe(accBox, { childList: true, subtree: true }); } catch (e) {}
    }
    scheduleFitHeader();

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        const dr = document.querySelector('#placeDrawer');
        if (dr && dr.classList.contains('on')) { closePlaceDrawer(); try { dfHistPopOverlay('drawer:place'); } catch (e2) {} return; }
        if (document.querySelector('#handoffModal') && document.querySelector('#handoffModal').classList.contains('open')) { dfUserCloseModal('handoffModal'); return; }
        if (document.querySelector('#pickleModal') && document.querySelector('#pickleModal').classList.contains('open')) { dfUserCloseModal('pickleModal'); return; }
        if (document.querySelector('#loginModal') && document.querySelector('#loginModal').classList.contains('open')) { dfUserCloseModal('loginModal'); return; }
        if (document.querySelector('#shareModal') && document.querySelector('#shareModal').classList.contains('open')) { dfUserCloseModal('shareModal'); return; }
        if (document.querySelector('#aiReadModal') && document.querySelector('#aiReadModal').classList.contains('open')) { dfUserCloseModal('aiReadModal'); return; }
        if (document.querySelector('#appInstallModal') && document.querySelector('#appInstallModal').classList.contains('open')) { dfUserCloseModal('appInstallModal'); }
      }
    });

    setInterval(function () {
      if (mode !== 'owner') refreshPlStatus();
    }, 60000);
  }


  /* ---------------- init ---------------- */
  function init() {
    captureBaseline();
    let saved = null;
    try { saved = localStorage.getItem('kamf.lang'); } catch (e) {}
    const raw = (new URLSearchParams(location.search).get('lang') || '').toLowerCase();
    const urlLang = raw === 'zh-tw' || raw === 'zh-hant' || raw === 'tw' ? 'zh' : (raw === 'jp' || raw === 'ja-jp' ? 'ja' : raw.split('-')[0]);
    const start = (urlLang && LI[urlLang] !== undefined) ? urlLang : (saved && LI[saved] !== undefined ? saved : 'ko');

    /* ?q=강남구 카페 — 404·공유 링크에서 검색어를 받아 첫 화면에서 바로 찾는다. */
    try {
      const qp = new URLSearchParams(location.search).get('q');
      if (qp) dirQuery = qp;
    } catch (e) {}
    /* 새로고침해도 직전 검색 화면(결과 목록)을 유지한다 — history.state 에 남겨 둔 검색 조건 복원. */
    try {
      const hs = history.state;
      if (hs && (hs.kamf === 'results' || hs.kamf === 'detail' || hs.kamf === 'suggest') && !dirQuery && hs.q) {
        dirQuery = String(hs.q || '');
        dirChip = String(hs.chip || '');
        dirSit = String(hs.sit || '');
      }
    } catch (e) {}

    chatState = initialChat();
    previewState = { type: 'poster', variant: 0 };
    resetPlChats();
    /* 손님이 QR·링크로 등록한 매장 복원 — 지도 핀·검색·카드에 바로 나오게 한다. */
    umLoad();
    const route = plRoute();
    plView = route.view;
    if (route.view === 'store') { plStore = route.store; plTab = route.tab; }
    wire();
    wirePlace();
    applyLang(start);

    /* ?qr=<qr_token> 단골 등록 랜딩 · ?wallet=1 쿠폰 지갑 — flywheel.js 는 첫 화면 경량화로 지연 로딩한다.
       이 주소로 들어오면 첫 화면 로딩 직후 즉시 받아서 연다 (2026-12-22 회귀 수정: 9fede64 에서 URL 진입 분기가 빠졌다).
       applyLang 뒤에 불러야 documentElement.lang 이 flywheel API 의 lang 으로 반영된다. */
    try {
      const spQR = new URLSearchParams(location.search);
      if (spQR.get('qr') || spQR.get('wallet')) {
        kamfEnsureScript('flywheel').then(function () {
          try { if (window.KAMF_FLYWHEEL && typeof window.KAMF_FLYWHEEL.boot === 'function') window.KAMF_FLYWHEEL.boot(); } catch (e) {}
        });
      }
    } catch (e) {}

    /* ?consent=<매장명> — 로그인 뒤 돌아온 사장님에게 그 매장 동의 모달을 바로 이어서 연다. */
    let pendingConsentName = '';
    try {
      pendingConsentName = String(new URLSearchParams(location.search).get('consent') || '').trim();
      if (pendingConsentName) {
        const u0 = new URL(location.href);
        u0.searchParams.delete('consent');
        history.replaceState(null, '', u0.pathname + (u0.search || '') + (u0.hash || ''));
      }
    } catch (e) {}
    if (pendingConsentName) {
      setTimeout(function () { openConsent(pendingConsentName); }, 260);
    }

    /* 모드: 기본은 고객용 플레이스. ?mode=owner 또는 이 탭에서 넘어온 값이 있으면 사장님 화면. */
    /* 2026-12-22 의장 지시 — 가입·로그인 기본값은 무조건 「손님」. ?mode=owner 주소로 들어올 때만 사장님 화면.
       (예전에는 sessionStorage 의 마지막 모드를 되살려, 로그인한 사람이 다시 열면 사장님 화면이 떴다.) */
    let wantMode = 'guest';
    const qMode = (new URLSearchParams(location.search).get('mode') || '').toLowerCase();
    if (qMode === 'owner') wantMode = 'owner';
    else if (qMode === 'guest') wantMode = 'guest';

    /* #store-<id> 같은 매장 딥링크는 사장님 로그인 상태여도 손님 매장 상세로 연다.
       (2026-12-14 제보: 로그인 상태에서 매장 딥링크를 열면 사장님 홍보물 예시가 떴다.) */
    if (route.view === 'store') wantMode = 'guest';

    if (wantMode === 'owner') {
      /* 비로그인 ?mode=owner 우회 차단 — 세션 확인 후 사장님이면 열고, 아니면 설명서+로그인. */
      const startView = HASH_VIEW[(location.hash || '').toLowerCase()] || 'owner';
      openOwnerGate().then(function (ok) {
        if (!ok) return;
        if (startView !== 'owner') switchView(startView, { noHash: true });
      });
    } else {
      setMode('guest', { keepTab: true, keepView: true });
      /* 손님 첫 화면 기준 항목(dir)을 history 에 박아 둔다 — 뒤로 가기가 사이트 밖으로 나가지 않게. */
      if (route.view === 'dir') { try { dfHistInitBase(); } catch (e) {} }
    }
    /* 위젯이 늦게 로그인 상태를 확인해도 ?mode=owner 요청을 이어서 처리한다. */
    document.addEventListener('aidodo:account', function (ev) {
      const d = ev && ev.detail ? ev.detail : {};
      tidyAccountWidget(d.status === 'member');   /* 로그인 전에는 위젯 로그인 링크를 숨겨 진입을 하나로 */
      if ($('#consentModal') && $('#consentModal').classList.contains('open')) consentApplySession();
      /* 계정 메뉴에서 로그아웃하면(위젯이 guest 로 알려 옴) 사장님 화면을 닫고 손님 화면으로 전환한다. */
      if (d.status === 'guest' && mode === 'owner' && !ownerGate.pending) {
        kamfSignedOutCleanup();
        return;
      }
      let qm = '';
      try { qm = (new URLSearchParams(location.search).get('mode') || '').toLowerCase(); } catch (e) {}
      if (qm !== 'owner' || mode === 'owner' || ownerGate.pending) return;
      const s = d.session && d.session.authenticated ? d.session : null;
      /* 2026-12-22 — 로그인만 하면 체험 사장님 화면(?mode=owner)을 연다(사장님 역할 필수 아님). */
      if (d.status === 'member' && s) {
        ownerGate.allowed = true;
        syncFromLocation();
      }
    });
    /* 위젯 상태를 이벤트로 못 받았을 때를 대비해 한 번 더 읽는다(로그인 전이면 계속 숨김). */
    setTimeout(function () {
      try {
        const acc = window.aidodoAccount;
        const s2 = acc && acc.getSession ? acc.getSession() : null;
        tidyAccountWidget(!!(s2 && s2.authenticated));
      } catch (e) {}
    }, 1600);
    /* 위젯이 아예 없거나 실패해도 2.5초 뒤 한 번 더 확인한다. */
    setTimeout(function () {
      let qm = '';
      try { qm = (new URLSearchParams(location.search).get('mode') || '').toLowerCase(); } catch (e) {}
      if (qm === 'owner' && mode !== 'owner' && !ownerGate.pending) openOwnerGate();
    }, 2500);
    if (location.hash === '#apply' || location.hash === '#data' || location.hash === '#aifirst') {
      const t = document.getElementById(location.hash.slice(1));
      if (t) setTimeout(() => t.scrollIntoView(), 80);
    }
    /* ?q= 또는 새로고침 직후 — 지역 목록·기본 지역 로딩과 겹쳐 첫 검색이 기본 지역에서 돌 수 있다.
       로딩이 끝난 뒤에도 검색어의 지역과 보고 있는 지역이 다르면 한 번 더 맞춘다(최대 6회, 스스로 멈춘다). */
    if (dirQuery) {
      let qTries = 0;
      const qTimer = setInterval(function () {
        qTries += 1;
        const I = window.KAMF_IKSAN;
        const d = dfDetect();
        const region = (I && I.region) ? I.region() : '';
        if (qTries > 6 || !I || !I.ready || !I.ready() || !d || !d.code || region === d.code) {
          clearInterval(qTimer);
          if (d && d.code && region === d.code) dfRunSearch(false);
          return;
        }
        dfRegionTried = '';
        dfRunSearch(false);
      }, 700);
    }
    /* 손님 지도 SPA 히스토리 스택 — popstate 를 먼저 dfHistOnPop 에 넘기고, 아니면 기존 해시 라우팅으로. */
    window.addEventListener('popstate', function (ev) {
      try { if (dfHistOnPop(ev)) return; } catch (e) {}
      syncFromLocation();
    });
    window.addEventListener('hashchange', function () { syncFromLocation(); });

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

  /* defer 스크립트는 readyState='interactive' 인 채로 실행된다 — 이때 바로 init() 하면 뒤에 있는
     intl-regions·iksan.js 보다 먼저 돌아 지도·지역이 비어 버린다. DOMContentLoaded(모든 defer 실행 뒤)까지 기다린다 (2026-12-21). */
  if (document.readyState === 'complete') init();
  else document.addEventListener('DOMContentLoaded', init);

  /* ---------------- PWA: 앱 설치 · 다운받기 ----------------
     Android(Chrome·삼성 인터넷)는 beforeinstallprompt 로 바로 설치창을 띄우고,
     iOS·PC·이미 설치된 경우·프롬프트가 없는 브라우저는 단계 안내 모달로 보낸다.
     서비스워커·매니페스트·아이콘은 배포된 그대로 쓰고(오프라인 셸), 새 권한은 요청하지 않는다. */
  let pwaDeferred = null;

  function pwaStandalone() {
    try {
      return (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: minimal-ui)').matches)) ||
        window.navigator.standalone === true;
    } catch (e) { return false; }
  }
  function pwaPlatform() {
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    if (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) return 'ios';
    return 'desktop';
  }
  function pwaRefreshButtons(ready) {
    document.querySelectorAll('[data-appinstall]').forEach(function (b) {
      b.classList.toggle('is-ready', !!ready);
      b.setAttribute('data-appstate', pwaStandalone() ? 'installed' : (ready ? 'ready' : 'guide'));
    });
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    pwaDeferred = e;
    pwaRefreshButtons(true);
  });
  window.addEventListener('appinstalled', function () {
    pwaDeferred = null;
    pwaRefreshButtons(false);
    toast(L5('KAMF를 홈 화면에 설치했습니다. 이제 아이콘으로 바로 열립니다.', 'KAMF is on your home screen — open it from the icon.', 'KAMF đã được thêm vào màn hình chính — mở bằng biểu tượng.', 'KAMFをホーム画面に入れました。アイコンから開けます。', 'KAMF 已加到主畫面，可從圖示直接開啟。'));
  });

  /* 설치 실행 — 프롬프트가 있으면 그 자리에서 설치, 없으면 기기별 단계를 보여 준다. */
  async function pwaInstall() {
    if (pwaStandalone()) { renderAppInstall('installed'); openModal('appInstallModal'); return; }
    if (pwaDeferred && pwaDeferred.prompt) {
      const ev = pwaDeferred;
      pwaDeferred = null;
      try {
        ev.prompt();
        const choice = await ev.userChoice;
        pwaRefreshButtons(false);
        if (choice && choice.outcome === 'accepted') {
          toast(L5('설치를 시작했습니다. 홈 화면의 KAMF 아이콘으로 열립니다.', 'Installation started — open it from the KAMF icon.', 'Đang cài đặt — mở bằng biểu tượng KAMF.', 'インストールを開始しました。KAMFアイコンから開けます。', '已開始安裝，請用 KAMF 圖示開啟。'));
        } else {
          toast(L5('설치를 취소하셨습니다. 메뉴의 「홈 화면에 추가 · 앱 안내」에서 다시 할 수 있습니다.', 'Install cancelled — you can start it again from “Add to home screen” in the menu.', 'Đã huỷ cài đặt — có thể làm lại từ “Thêm vào màn hình chính” trong menu.', 'インストールを中止しました。メニューの「ホーム画面に追加・アプリ案内」から再実行できます。', '已取消安裝，可從選單的「加到主畫面」再次安裝。'));
        }
        return;
      } catch (e) {
        /* 프롬프트가 먹지 않은 브라우저 — 안내로 넘긴다 */
      }
    }
    renderAppInstall(pwaPlatform());
    openModal('appInstallModal');
  }

  function renderAppInstall(os) {
    const body = document.getElementById('appInstallBody');
    const lead = document.getElementById('appInstallLead');
    const ttl = document.getElementById('appInstallTitle');
    if (ttl) ttl.textContent = L5('홈 화면에 추가 · 앱 안내', 'Add to home screen · app guide', 'Thêm vào màn hình chính · hướng dẫn ứng dụng', 'ホーム画面に追加・アプリ案内', '加到主畫面 · App 說明');
    if (!body) return;
    if (lead) lead.textContent = L5('kamf.aidodo.kr을 홈 화면에 추가하면 주소창 없이 앱처럼 열립니다. 설치 비용도 회원가입도 없고, 지금 보던 화면 그대로입니다.', 'Add kamf.aidodo.kr to your home screen and it opens like an app without the address bar. No fee, no sign-up, the same screen you are on.', 'Thêm kamf.aidodo.kr vào màn hình chính để mở như ứng dụng, không có thanh địa chỉ. Miễn phí, không cần đăng ký, vẫn là màn hình này.', 'kamf.aidodo.kr をホーム画面に追加すると、アドレスバーなしでアプリのように開きます。費用も登録も不要で、今の画面のままです。', '把 kamf.aidodo.kr 加到主畫面，就能像 App 一樣開啟而不顯示網址列。免費、免註冊，畫面完全相同。');
    if (os === 'installed') {
      body.innerHTML = '<div class="inst-done"><span aria-hidden="true">✅</span><b>' +
        L5('이미 앱으로 설치되어 열려 있습니다.', 'It is already installed and running as an app.', 'Đã được cài và đang chạy như ứng dụng.', 'すでにアプリとしてインストールされ、開いています。', '已安裝並以 App 方式開啟。') + '</b></div>' +
        '<p class="inst-note">' + L5('홈 화면이나 앱 목록의 KAMF 아이콘으로 언제든 열 수 있습니다.', 'Open it any time from the KAMF icon on your home screen or app list.', 'Mở bất cứ lúc nào từ biểu tượng KAMF.', 'ホーム画面やアプリ一覧のKAMFアイコンからいつでも開けます。', '隨時可從主畫面或 App 清單的 KAMF 圖示開啟。') + '</p>';
      return;
    }
    const steps = os === 'ios'
      ? [
        L5('Safari로 이 페이지를 엽니다(Chrome·네이버 앱 안에서는 설치 메뉴가 없습니다).', 'Open this page in Safari — in-app browsers such as Chrome or Naver do not show the install menu.', 'Mở trang này bằng Safari — trình duyệt trong app như Chrome, Naver không có menu cài đặt.', 'Safariでこのページを開きます（Chrome・Naverアプリ内ではインストールメニューがありません）。', '請用 Safari 開啟本頁（Chrome、Naver 等 App 內建瀏覽器沒有安裝選單）。'),
        L5('아래(또는 위) 공유 버튼을 누릅니다.', 'Tap the Share button at the bottom (or top).', 'Nhấn nút Chia sẻ ở dưới (hoặc trên).', '下（または上）の共有ボタンを押します。', '按下（或上方）分享按鈕。'),
        L5('「홈 화면에 추가」를 고르고 오른쪽 위 「추가」를 누릅니다.', 'Choose “Add to Home Screen”, then “Add”.', 'Chọn “Thêm vào MH chính” rồi “Thêm”.', '「ホーム画面に追加」を選び、右上の「追加」を押します。', '選「加入主畫面」，再按右上「加入」。')
      ]
      : os === 'android'
        ? [
          L5('Chrome(또는 삼성 인터넷)으로 이 페이지를 엽니다.', 'Open this page in Chrome (or Samsung Internet).', 'Mở trang này bằng Chrome (hoặc Samsung Internet).', 'Chrome（またはSamsung Internet）でこのページを開きます。', '請用 Chrome（或三星瀏覽器）開啟本頁。'),
          L5('오른쪽 위 ⋮ 메뉴를 누릅니다.', 'Tap the ⋮ menu at the top right.', 'Nhấn menu ⋮ ở góc trên phải.', '右上の ⋮ メニューを押します。', '按右上 ⋮ 選單。'),
          L5('「앱 설치」 또는 「홈 화면에 추가」를 누르고 「설치」를 고릅니다.', 'Tap “Install app” or “Add to Home screen”, then “Install”.', 'Nhấn “Cài ứng dụng” hoặc “Thêm vào MH chính” rồi “Cài”.', '「アプリをインストール」または「ホーム画面に追加」を押し、「インストール」を選びます。', '按「安裝應用程式」或「加到主畫面」，再選「安裝」。')
        ]
        : [
          L5('주소창 오른쪽의 설치 아이콘(모니터에 ↓)을 누릅니다.', 'Click the install icon at the right of the address bar.', 'Nhấn biểu tượng cài đặt bên phải thanh địa chỉ.', 'アドレスバー右のインストールアイコンを押します。', '按網址列右側的安裝圖示。'),
          L5('아이콘이 없으면 브라우저 메뉴에서 「앱 설치」 또는 「저장 및 공유 → 바로가기 만들기」를 고릅니다.', 'If there is no icon, use the browser menu: “Install app” or “Save and share → Create shortcut”.', 'Nếu không có biểu tượng, dùng menu trình duyệt: “Cài ứng dụng” hoặc “Lưu và chia sẻ → Tạo lối tắt”.', 'アイコンがなければブラウザメニューの「アプリをインストール」または「保存と共有 → ショートカットを作成」を選びます。', '若沒有圖示，請用瀏覽器選單的「安裝應用程式」或「儲存並分享 → 建立捷徑」。'),
          L5('설치를 확인하면 바탕화면·작업표시줄에 KAMF가 생깁니다.', 'Confirm and KAMF appears on your desktop or taskbar.', 'Xác nhận để KAMF xuất hiện trên màn hình hoặc thanh tác vụ.', '確認するとデスクトップ・タスクバーにKAMFができます。', '確認後 KAMF 會出現在桌面或工作列。')
        ];
    const osName = os === 'ios'
      ? L5('iPhone · iPad (Safari)', 'iPhone · iPad (Safari)', 'iPhone · iPad (Safari)', 'iPhone・iPad（Safari）', 'iPhone · iPad（Safari）')
      : os === 'android'
        ? L5('Android (Chrome · 삼성 인터넷)', 'Android (Chrome · Samsung Internet)', 'Android (Chrome · Samsung Internet)', 'Android（Chrome・Samsung Internet）', 'Android（Chrome · 三星瀏覽器）')
        : L5('PC · 기타 브라우저', 'PC · other browsers', 'PC · trình duyệt khác', 'PC・その他のブラウザ', '電腦 · 其他瀏覽器');
    body.innerHTML = '<p class="inst-os"><span aria-hidden="true">📲</span>' + osName + '</p>' +
      '<ol class="inst-ol">' + steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>' +
      '<div class="inst-acts">' +
        '<a class="pl-btn p" href="https://kamf.aidodo.kr/?lang=' + (['ko', 'en', 'vi', 'ja', 'zh'].indexOf(lang) >= 0 ? lang : 'ko') + '" target="_blank" rel="noopener">' + L5('설치할 주소 열기', 'Open the address to install', 'Mở địa chỉ để cài', 'インストールするアドレスを開く', '開啟安裝網址') + ' ↗</a>' +
        '<a class="pl-btn" href="mailto:godori@aidodo.kr?subject=KAMF%20app%20install">' + L5('설치가 안 되면 문의', 'Ask if it will not install', 'Hỏi nếu không cài được', '入らないときは相談', '安裝不成功請洽詢') + ' ↗</a>' +
      '</div>' +
      '<p class="inst-note">' + L5('홈 화면에 추가해도 알림 권한은 요청하지 않고, 앱 안에서 결제나 회원가입을 하지 않습니다. 지도·매장 정보는 지금과 같은 kamf.aidodo.kr을 그대로 읽습니다.', 'Installing asks for no notification permission and the app takes no payment or sign-up. The map and store data are the same kamf.aidodo.kr you see now.', 'Cài đặt không xin quyền thông báo và không thanh toán hay đăng ký. Bản đồ và dữ liệu quán vẫn là kamf.aidodo.kr.', 'インストールしても通知権限は求めず、アプリ内で決済や登録はしません。地図・店舗情報は今と同じ kamf.aidodo.kr を読みます。', '安裝不會要求通知權限，App 內也沒有付款或註冊。地圖與店家資料仍是同一個 kamf.aidodo.kr。') + '</p>';
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' })
        .then(function () { try { plPushRefresh(); } catch (e) {} })
        .catch(function () {});
    });
  }
  window.addEventListener('load', function () { pwaRefreshButtons(!!pwaDeferred); });
})();


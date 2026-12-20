/* ============================================================
   KAMF — 💳 Pay 송수신 · 외국인 근로자(직원) 복지 (공용 UI 모듈)
   ------------------------------------------------------------
   쓰는 곳: /my/ (KAMF MY — 사장님·기업 관리자 / 직원·근로자 / 비로그인)
            /kamf-owner/ (사장님 관리 콘솔 입구)
            /?mode=owner#pay (사장님 워크스페이스 뷰)
   원칙
     · AIDODO 는 자금을 보관·송금하지 않는다(비수탁). 인가받은 파트너가 송금하며
       파트너 제휴는 법인 설립 후 정식 진행 예정이다.
     · 5개국어(ko·en·vi·ja·zh) 정합 — 페이지 언어를 따라간다.
     · 사전 신청·관심 접수: POST https://api.aidodo.kr/v1/kamf/pay-welfare
       (CS 상담 원장 cs_consultations 접수 + TRACE 원장 trace_logs 기록)
   ============================================================ */
(function () {
  'use strict';

  var ORDER = ['ko', 'en', 'vi', 'ja', 'zh'];
  var lang = 'ko';

  function normLang(l) {
    var s = String(l || 'ko').toLowerCase();
    if (s === 'zh-hant' || s === 'zh-hant-tw') s = 'zh';
    s = s.split('-')[0];
    return ORDER.indexOf(s) >= 0 ? s : 'ko';
  }
  function setLang(l) { lang = normLang(l); }
  function curLang() { return lang; }

  /* 문자열 5개국어 — [ko, en, vi, ja, zh] */
  function L(a) {
    var i = ORDER.indexOf(lang);
    return a[i >= 0 && a[i] != null ? i : 0];
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function fmt(s, vars) {
    return String(s).replace(/\{(\w+)\}/g, function (_, k) { return vars && vars[k] != null ? vars[k] : ''; });
  }

  var SCALES = [
    ['1-2', ['1~2명 (소상공인·매장)', '1–2 (small business / store)', '1–2 (hộ kinh doanh / cửa hàng)', '1〜2名（小規模事業者・店舗）', '1～2 位（小微商家・店家）']],
    ['3-10', ['3~10명', '3–10', '3–10', '3〜10名', '3～10 位']],
    ['11-30', ['11~30명', '11–30', '11–30', '11〜30名', '11～30 位']],
    ['31+', ['31명+', '31+', '31+', '31名+', '31 位以上']]
  ];
  var NATS = [
    ['vn', ['베트남', 'Vietnam', 'Việt Nam', 'ベトナム', '越南']],
    ['th', ['태국', 'Thailand', 'Thái Lan', 'タイ', '泰國']],
    ['id', ['인도네시아', 'Indonesia', 'Indonesia', 'インドネシア', '印尼']],
    ['cn', ['중국', 'China', 'Trung Quốc', '中国', '中國']],
    ['np', ['네팔', 'Nepal', 'Nepal', 'ネパール', '尼泊爾']],
    ['mm', ['미얀마', 'Myanmar', 'Myanmar', 'ミャンマー', '緬甸']],
    ['kh', ['캄보디아', 'Cambodia', 'Campuchia', 'カンボジア', '柬埔寨']],
    ['ph', ['필리핀', 'Philippines', 'Philippines', 'フィリピン', '菲律賓']],
    ['other', ['기타', 'Other', 'Khác', 'その他', '其他']]
  ];

  function T() {
    return {
      payKicker: L(['AIDODO Pay · 비수탁 결제 오케스트레이션', 'AIDODO Pay · non-custodial payment orchestration', 'AIDODO Pay · điều phối thanh toán phi lưu ký', 'AIDODO Pay・非預託決済オーケストレーション', 'AIDODO Pay · 非託管支付協調']),
      payH: L(['💳 Pay 송수신 — 들어오는 돈과 나가는 돈을 분리해 통제합니다', '💳 Pay in & out — incoming and outgoing money, separated and controlled', '💳 Pay thu & chi — tách bạch tiền vào và tiền ra để kiểm soát', '💳 Pay 送受信 — 入るお金と出るお金を分けて統制します', '💳 Pay 收付 — 將收入與支出分開控管']),
      payLead: L([
        '들어오는 돈(수금 금고 · Safe 2-of-3)과 AI가 쓰는 돈(지출 버킷)을 나누고, 건당 · 일일 · 월간 한도와 원클릭 긴급정지로 막습니다. AIDODO는 자금을 보관·송금하지 않는 비수탁 구조이며, 현재는 참조 구현(시범) 단계입니다.',
        'Incoming money (Treasury · Safe 2-of-3) is separated from what AI spends (spending buckets), blocked by per-transaction, daily and monthly limits and a one-click emergency freeze. AIDODO is non-custodial and does not hold or transfer funds; this is currently a reference implementation (pilot).',
        'Tiền thu vào (Két thu · Safe 2-of-3) được tách khỏi tiền AI chi (ngân sách theo nền tảng), chặn bởi hạn mức mỗi giao dịch, mỗi ngày, mỗi tháng và nút dừng khẩn cấp một chạm. AIDODO không giữ và không chuyển tiền (phi lưu ký); hiện là bản tham chiếu (thí điểm).',
        '入るお金（収金金庫・Safe 2-of-3）とAIが使うお金（支出バケット）を分け、1件・1日・月間の上限とワンクリック緊急停止で止めます。AIDODO は資金を保管・送金しない非預託構造で、現在は参照実装（パイロット）段階です。',
        '把收入的錢（收款金庫・Safe 2-of-3）與 AI 花費的錢（支出桶）分開，以每筆、每日、每月上限與一鍵緊急凍結攔阻。AIDODO 不保管、不匯款（非託管），目前為參考實作（試辦）階段。'
      ]),
      pay1t: L(['🏦 수금 금고 (Safe 2-of-3)', '🏦 Treasury (Safe 2-of-3)', '🏦 Két thu (Safe 2-of-3)', '🏦 収金金庫（Safe 2-of-3）', '🏦 收款金庫（Safe 2-of-3）']),
      pay1d: L(['입금 전용 — AI(에이전트) 출금 0원 · 사람 2-of-3 승인만', 'Deposit only — AI (agent) withdrawal ₩0 · human 2-of-3 approval only', 'Chỉ nhận tiền — AI (agent) rút 0 · chỉ người duyệt 2-of-3', '入金専用 — AI（エージェント）出金 0・人による 2-of-3 承認のみ', '僅限收款 — AI（代理）提領 0 · 僅人工 2-of-3 核准']),
      pay2t: L(['🧾 지출 버킷 (플랫폼별)', '🧾 Spending buckets (per platform)', '🧾 Ngân sách chi (theo nền tảng)', '🧾 支出バケット（プラットフォーム別）', '🧾 支出桶（依平台）']),
      pay2d: L(['플랫폼별 일일 한도 · 개별 긴급정지 — 하나를 멈춰도 나머지는 그대로', 'Per-platform daily limit and its own emergency freeze — freezing one leaves the rest intact', 'Hạn mức ngày và dừng khẩn cấp riêng cho từng nền tảng — dừng một cái không ảnh hưởng cái khác', 'プラットフォーム別の1日上限・個別緊急停止 — 一つ止めても他はそのまま', '各平台每日上限與個別緊急凍結 — 凍結一個，其餘不受影響']),
      pay3t: L(['📏 건당 · 일일 · 월간 한도', '📏 Per-transaction, daily, monthly limits', '📏 Hạn mức mỗi giao dịch · ngày · tháng', '📏 1件・1日・月間の上限', '📏 每筆、每日、每月上限']),
      pay3d: L(['하나라도 걸리면 서명 자체를 만들지 않습니다(fail-closed)', 'If any limit is hit, no signature is created at all (fail-closed)', 'Chỉ cần chạm một giới hạn là không tạo chữ ký (fail-closed)', '一つでも引っかかれば署名自体を作りません（fail-closed）', '任一項觸發就不產生簽章（fail-closed）']),
      pay4t: L(['⏻ 원클릭 긴급정지', '⏻ One-click emergency freeze', '⏻ Dừng khẩn cấp một chạm', '⏻ ワンクリック緊急停止', '⏻ 一鍵緊急凍結']),
      pay4d: L(['모든 에이전트 서명·결제를 즉시 차단 — 다시 누르면 해제', 'Instantly blocks every agent signature and payment — press again to release', 'Chặn ngay mọi chữ ký và thanh toán của agent — nhấn lại để mở lại', 'すべてのエージェント署名・決済を即時遮断 — もう一度押すと解除', '立即封鎖所有代理簽章與付款 — 再按一次解除']),
      guardLink: L(['pay.aidodo.kr에서 가드레일 · 한도 보기 ↗', 'See guardrails & limits on pay.aidodo.kr ↗', 'Xem hàng rào an toàn & hạn mức trên pay.aidodo.kr ↗', 'pay.aidodo.kr でガードレール・上限を見る ↗', '在 pay.aidodo.kr 查看防護機制與上限 ↗']),
      workerPayNote: L(['사장님·기업이 설정한 한도와 긴급정지는 직원도 같은 화면에서 확인할 수 있습니다.', 'Employees can check the limits and emergency freeze set by the owner/company on the same screen.', 'Nhân viên cũng xem được hạn mức và nút dừng khẩn cấp do chủ quán/công ty đặt trên cùng màn hình.', 'オーナー・企業が設定した上限と緊急停止は、従業員も同じ画面で確認できます。', '員工也能在同一畫面查看老闆／企業設定的上限與緊急凍結。']),
      ownerPayNote: L(['내 매장·기업의 수금·지출 한도와 긴급정지는 pay.aidodo.kr에서 확인·시험할 수 있습니다.', 'You can check and try your store/company’s treasury and spending limits and emergency freeze on pay.aidodo.kr.', 'Bạn có thể xem và thử hạn mức thu/chi và dừng khẩn cấp của quán/công ty trên pay.aidodo.kr.', '自店・企業の収金・支出上限と緊急停止は pay.aidodo.kr で確認・試せます。', '可在 pay.aidodo.kr 查看並試用店家／企業的收款、支出上限與緊急凍結。']),

      remKicker: L(['글로벌 급여 · 송금 파트너 레일 · 비수탁', 'Global payroll · remittance partner rails · non-custodial', 'Lương toàn cầu · kênh đối tác chuyển tiền · phi lưu ký', 'グローバル給与・送金パートナーレール・非預託', '全球薪資 · 匯款夥伴通道 · 非託管']),
      remHOwner: L(['🏭 외국인 근로자 복지 차원 — 급여·본국 송금 안내 서비스', '🏭 Foreign-worker welfare — payroll & home-country remittance guidance', '🏭 Phúc lợi lao động nước ngoài — hướng dẫn lương & chuyển tiền về quê', '🏭 外国人労働者の福利 — 給与・本国送金案内サービス', '🏭 外籍勞工福利 — 薪資與本國匯款指引服務']),
      remHWorker: L(['🏭 우리 회사·매장 복지 — 외국인 근로자 급여·본국 송금 안내', '🏭 Our company/store welfare — payroll & home-country remittance for foreign workers', '🏭 Phúc lợi công ty · cửa hàng — hướng dẫn lương & chuyển tiền về quê cho lao động nước ngoài', '🏭 当社・店舗の福利 — 外国人労働者の給与・本国送金案内', '🏭 我們公司／店家的福利 — 外籍勞工薪資與本國匯款指引']),
      remLeadOwner: L([
        '외국인 근로자(직원)를 고용한 기업·소상공인 매장이라면 급여와 본국 송금 안내를 복지·정산 옵션으로 함께 제공하실 수 있습니다. 베트남·태국·인도네시아 등 주요 국적의 직원과 가족이 함께 쓸 수 있습니다.',
        'If you employ foreign workers — a company or a neighbourhood store — you can offer payroll and home-country remittance guidance as a welfare and settlement option. It works for employees and families from Vietnam, Thailand, Indonesia and more.',
        'Doanh nghiệp · cửa hàng (hộ kinh doanh) có thuê lao động nước ngoài có thể cung cấp hướng dẫn lương và chuyển tiền về quê như một lựa chọn phúc lợi · quyết toán. Phù hợp cho nhân viên và gia đình từ Việt Nam, Thái Lan, Indonesia…',
        '外国人労働者（従業員）を雇用する企業・小規模店舗なら、給与と本国送金の案内を福利・精算オプションとして一緒に提供できます。ベトナム・タイ・インドネシアなど主要国籍の従業員と家族が使えます。',
        '雇用外籍勞工（員工）的企業與小微店家，可將薪資與本國匯款指引作為福利・結算選項一併提供。越南、泰國、印尼等主要國籍的員工與家屬都能使用。'
      ]),
      remLeadWorker: L([
        '외국인 근로자(직원)를 고용한 회사·매장에서 급여와 본국 송금 안내를 복지 차원에서 함께 볼 수 있습니다. 베트남·태국·인도네시아 등 주요 국적의 직원과 가족이 함께 씁니다.',
        'Companies and stores employing foreign workers can offer payroll and home-country remittance guidance as part of welfare. It works for employees and families from Vietnam, Thailand, Indonesia and more.',
        'Công ty · cửa hàng có thuê lao động nước ngoài có thể xem hướng dẫn lương và chuyển tiền về quê như một phần phúc lợi. Phù hợp cho nhân viên và gia đình từ Việt Nam, Thái Lan, Indonesia…',
        '外国人労働者（従業員）を雇用する会社・店舗では、給与と本国送金の案内を福利として一緒に見られます。ベトナム・タイ・インドネシアなど主要国籍の従業員と家族が使えます。',
        '雇用外籍勞工的公司與店家，可將薪資與本國匯款指引作為福利一併查看。越南、泰國、印尼等主要國籍的員工與家屬都能使用。'
      ]),
      rail1t: L(['SentBe 센트비', 'SentBe', 'SentBe', 'SentBe セントビー', 'SentBe 센트비']),
      rail1d: L(['SENDA B2B API · Kala — 대량 급여 정산(최대 174개국 · 31개 통화) · x402 연계', 'SENDA B2B API · Kala — bulk payroll (up to 174 countries, 31 currencies) · x402 link', 'SENDA B2B API · Kala — chi lương hàng loạt (tối đa 174 quốc gia, 31 tiền tệ) · liên kết x402', 'SENDA B2B API・Kala — 大量給与精算（最大174か国・31通貨）・x402 連携', 'SENDA B2B API · Kala — 大量薪資結算（最多 174 國 · 31 種貨幣）· x402 串接']),
      rail2t: L(['Hanpass 한패스', 'Hanpass', 'Hanpass', 'Hanpass ハンパス', 'Hanpass 韓pass']),
      rail2d: L(['해외송금 API — 베트남 100+ 은행 · 평균 3분 · 캐시픽업', 'Remittance API — 100+ banks in Vietnam · ~3 min on average · cash pickup', 'API chuyển tiền — 100+ ngân hàng Việt Nam · trung bình 3 phút · nhận tiền mặt', '海外送金 API — ベトナム 100+ 銀行・平均3分・キャッシュピックアップ', '海外匯款 API — 越南 100+ 銀行 · 平均 3 分鐘 · 現金領取']),
      rail3t: L(['GME Remit', 'GME Remit', 'GME Remit', 'GME Remit', 'GME Remit']),
      rail3d: L(['SPS · VAS B2B API — 24/7 크로스보더 지급 · 베트남 현지 은행', 'SPS · VAS B2B APIs — 24/7 cross-border payout · local Vietnamese banks', 'SPS · VAS B2B API — chi trả xuyên biên giới 24/7 · ngân hàng Việt Nam', 'SPS・VAS B2B API — 24/7 越境支払・ベトナム現地銀行', 'SPS · VAS B2B API — 24/7 跨境支付 · 越南當地銀行']),
      custNote: L([
        'AIDODO는 자금을 직접 보관·송금하지 않습니다(비수탁). 인가받은 소액해외송금 파트너가 자기 이름과 라이선스로 송금하며, 파트너 제휴는 법인 설립 후 정식 진행 예정입니다(현재 제휴 대기).',
        'AIDODO does not hold or transfer funds (non-custodial). A licensed small-sum overseas remittance partner sends funds under its own name and licence; partnerships are planned after incorporation (currently pending).',
        'AIDODO không giữ hay chuyển tiền (phi lưu ký). Đối tác chuyển tiền nhỏ xuyên biên giới được cấp phép thực hiện bằng tên và giấy phép của họ; hợp tác chính thức dự kiến sau khi thành lập pháp nhân (hiện đang chờ).',
        'AIDODO は資金を保管・送金しません（非預託）。免許を持つ少額海外送金パートナーが自らの名義・免許で送金し、提携は法人設立後に正式予定です（現在提携待ち）。',
        'AIDODO 不保管、不匯款（非託管）。由取得許可的小額海外匯款夥伴以自身名義與執照匯款，正式合作預計於法人設立後進行（目前洽談中）。'
      ]),
      remLink: L(['pay.aidodo.kr에서 파트너 레일 자세히 보기 ↗', 'See partner rails on pay.aidodo.kr ↗', 'Xem chi tiết kênh đối tác trên pay.aidodo.kr ↗', 'pay.aidodo.kr でパートナーレールを見る ↗', '在 pay.aidodo.kr 查看夥伴通道 ↗']),

      applyH: L(['📝 외국인 근로자 복지 · 급여·본국 송금 안내 사전 신청', '📝 Foreign-worker welfare · payroll & home-country remittance pre-application', '📝 Phúc lợi lao động nước ngoài · đăng ký trước hướng dẫn lương & chuyển tiền về quê', '📝 外国人労働者の福利・給与・本国送金案内の事前申請', '📝 外籍勞工福利 · 薪資與本國匯款指引事前申請']),
      applyLead: L(['규모와 주요 국적을 남기면 담당자가 복지·송금 안내 가능 여부를 확인해 연락드립니다. 지금은 사전 접수만 하며 결제는 없습니다.', 'Leave your size and main nationalities — our staff will check availability and contact you. This is a pre-application only; no payment is taken.', 'Để lại quy mô và quốc tịch chính — nhân viên sẽ kiểm tra khả năng và liên hệ. Đây chỉ là đăng ký trước, không thanh toán.', '規模と主な国籍を記入すると、担当者が福利・送金案内の可否を確認して連絡します。今は事前受付のみで決済はありません。', '填寫規模與主要國籍後，承辦人會確認可提供性並與您聯絡。目前僅為事前登記，不會收費。']),
      fEntity: L(['구분', 'Type', 'Loại hình', '区分', '類型']),
      entSmb: L(['소상공인 매장', 'Small business / store', 'Hộ kinh doanh · cửa hàng', '小規模店舗', '小微店家']),
      entSme: L(['기업(법인·중소기업)', 'Company (SME)', 'Doanh nghiệp (SME)', '企業（法人・中小企業）', '企業（法人・中小企業）']),
      fScale: L(['외국인 근로자(직원) 수', 'Number of foreign workers', 'Số lao động nước ngoài', '外国人労働者（従業員）の人数', '外籍勞工（員工）人數']),
      fScalePh: L(['선택해 주세요', 'Select', 'Chọn', '選択してください', '請選擇']),
      fNat: L(['주요 국적 (복수 선택)', 'Main nationalities (choose any)', 'Quốc tịch chính (chọn nhiều)', '主な国籍（複数選択可）', '主要國籍（可複選）']),
      fCompany: L(['회사·매장명 (선택)', 'Company / store name (optional)', 'Tên công ty · cửa hàng (không bắt buộc)', '会社・店舗名（任意）', '公司／店家名稱（選填）']),
      fContact: L(['연락처 (이메일 또는 전화)', 'Contact (email or phone)', 'Liên hệ (email hoặc điện thoại)', '連絡先（メールまたは電話）', '聯絡方式（電子郵件或電話）']),
      phContact: L(['이메일 또는 전화번호', 'Email or phone number', 'Email hoặc số điện thoại', 'メールまたは電話番号', '電子郵件或電話號碼']),
      fNote: L(['추가로 궁금한 점 (선택)', 'Anything else you want to ask (optional)', 'Câu hỏi thêm (không bắt buộc)', '追加のご質問（任意）', '其他想詢問的事（選填）']),
      fConsent: L(['AIDODO가 이 내용으로 복지·송금 안내를 위해 연락하는 것에 동의합니다.', 'I agree that AIDODO may contact me using these details for welfare and remittance guidance.', 'Tôi đồng ý để AIDODO liên hệ theo thông tin này để hướng dẫn phúc lợi · chuyển tiền.', 'AIDODO がこの内容で福利・送金案内のために連絡することに同意します。', '我同意 AIDODO 依此內容就福利與匯款指引與我聯絡。']),
      submit: L(['복지 송금 안내 사전 신청하기', 'Submit the pre-application', 'Gửi đăng ký trước hướng dẫn', '福利送金案内を事前申請する', '送出福利匯款指引事前申請']),
      sending: L(['접수 중…', 'Sending…', 'Đang gửi…', '送信中…', '送出中…']),
      okMsg: L(['접수되었습니다 — 접수번호 {receipt}. 담당자가 확인 후 연락드립니다.', 'Received — receipt {receipt}. Our staff will review and contact you.', 'Đã nhận — mã tiếp nhận {receipt}. Nhân viên sẽ kiểm tra và liên hệ.', '受付しました — 受付番号 {receipt}。担当者が確認して連絡します。', '已受理 — 受理編號 {receipt}。承辦人確認後會與您聯絡。']),
      okMsgTrace: L(['접수되었습니다 — 접수번호 {receipt} · 기록 {trace}.', 'Received — receipt {receipt} · record {trace}.', 'Đã nhận — mã {receipt} · bản ghi {trace}.', '受付しました — 受付番号 {receipt}・記録 {trace}。', '已受理 — 受理編號 {receipt} · 紀錄 {trace}。']),
      errFields: L(['외국인 근로자 수 · 연락처 · 동의를 확인해 주세요.', 'Please check the number of foreign workers, contact and consent.', 'Vui lòng kiểm tra số lao động nước ngoài, liên hệ và đồng ý.', '外国人労働者数・連絡先・同意をご確認ください。', '請確認外籍勞工人數、聯絡方式與同意。']),
      errContact: L(['이메일 또는 전화번호 형식을 확인해 주세요.', 'Please check the email or phone number format.', 'Vui lòng kiểm tra định dạng email hoặc số điện thoại.', 'メールまたは電話番号の形式をご確認ください。', '請確認電子郵件或電話號碼格式。']),
      errGeneric: L(['접수하지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 'Could not submit. Please try again in a moment.', 'Không gửi được. Vui lòng thử lại sau ít phút.', '受付できませんでした。しばらくして再度お試しください。', '無法送出，請稍後再試。']),
      applySmall: L(['직원·근로자는 KAMF MY에서 복지 안내 · 관심 표시 · 가족 초대 링크를 볼 수 있습니다.', 'Employees and workers can see the welfare guide, mark interest and copy the family invite link in KAMF MY.', 'Nhân viên có thể xem hướng dẫn phúc lợi, bày tỏ quan tâm và sao chép liên kết mời gia đình trong KAMF MY.', '従業員は KAMF MY で福利案内・関心表示・家族招待リンクを見られます。', '員工可在 KAMF MY 查看福利指引、表達興趣並複製家人邀請連結。']),
      myLink: L(['KAMF MY 열기 →', 'Open KAMF MY →', 'Mở KAMF MY →', 'KAMF MY を開く →', '開啟 KAMF MY →']),

      workH: L(['🎁 우리 회사·매장 복지 — 급여·본국 송금 안내에 관심 있어요', '🎁 Our company/store welfare — payroll & home-country remittance guidance', '🎁 Phúc lợi công ty · cửa hàng — hướng dẫn lương & chuyển tiền về quê', '🎁 当社・店舗の福利 — 給与・本国送金案内', '🎁 我們公司／店家的福利 — 薪資與本國匯款指引']),
      workLead: L(['관심을 남기면 우리 회사·매장에 맞는 급여·본국 송금 복지 안내가 준비됐을 때 알려 드립니다. 연락처는 로그인한 이메일로 자동으로 채워집니다.', 'Leave your interest and we will tell you when the payroll and home-country remittance welfare guide for your company/store is ready. Your signed-in email is filled in automatically.', 'Để lại quan tâm, chúng tôi sẽ báo khi có hướng dẫn phúc lợi lương và chuyển tiền về quê phù hợp với công ty · cửa hàng. Email đăng nhập được điền sẵn.', '関心を残すと、当社・店舗に合った給与・本国送金の福利案内が用意できたときに知らせます。連絡先はログイン中のメールが自動で入ります。', '留下興趣，當適合我們公司／店家的薪資與本國匯款福利指引準備好時會通知您。聯絡方式會自動填入登入的電子郵件。']),
      interestBtn: L(['관심 있어요 — 복지 안내 받고 싶어요', 'I am interested — send me the welfare guide', 'Tôi quan tâm — muốn nhận hướng dẫn phúc lợi', '関心があります — 福利案内を受け取りたい', '我有興趣 — 想收到福利指引']),
      interestBusy: L(['보내는 중…', 'Sending…', 'Đang gửi…', '送信中…', '送出中…']),
      interestOk: L(['관심을 남겼습니다 — 접수번호 {receipt}. 감사합니다!', 'Interest noted — receipt {receipt}. Thank you!', 'Đã ghi nhận quan tâm — mã {receipt}. Cảm ơn bạn!', '関心を記録しました — 受付番号 {receipt}。ありがとうございます！', '已記錄您的興趣 — 受理編號 {receipt}。謝謝！']),
      familyLine: L(['👨‍👩‍👧 본국 가족도 캄프(5개국어 지원)를 함께 설치해 수취·생활 안내를 같이 볼 수 있어요.', '👨‍👩‍👧 Your family back home can install KAMF too (5 languages) and check receiving and daily-life guidance together.', '👨‍👩‍👧 Gia đình ở quê cũng có thể cài KAMF (hỗ trợ 5 ngôn ngữ) để cùng xem hướng dẫn nhận tiền và sinh hoạt.', '👨‍👩‍👧 母国の家族も KAMF（5言語対応）を一緒にインストールして、受け取り・生活案内を一緒に見られます。', '👨‍👩‍👧 本國家人也能一起安裝 KAMF（支援 5 種語言），一起查看收款與生活指南。']),
      familyBtn: L(['가족 초대 링크 복사', 'Copy family invite link', 'Sao chép liên kết mời gia đình', '家族招待リンクをコピー', '複製家人邀請連結']),
      familyCopied: L(['복사됨 ✓ — 본국 가족에게 보내 보세요', 'Copied ✓ — send it to your family back home', 'Đã sao chép ✓ — hãy gửi cho gia đình ở quê', 'コピーしました ✓ — 母国の家族に送ってみましょう', '已複製 ✓ — 請傳給本國家人']),
      familyCopiedBtn: L(['복사됨 ✓', 'Copied ✓', 'Đã sao chép ✓', 'コピー済み ✓', '已複製 ✓']),
      errCopy: L(['링크를 복사하지 못했습니다 — 주소를 길게 눌러 복사해 주세요.', 'Could not copy — please long-press the link to copy.', 'Không sao chép được — hãy nhấn giữ liên kết để sao chép.', 'コピーできませんでした — リンクを長押ししてコピーしてください。', '無法複製 — 請長按連結複製。']),
      familyShare: L([
        '캄프(KAMF)는 베트남·태국·인도네시아 등 5개국어로 매장·생활 안내를 볼 수 있어요. 함께 설치해서 수취·생활 안내를 같이 봐요!',
        'KAMF shows store and daily-life guidance in 5 languages (Vietnamese, Thai, Indonesian and more). Install it together and check receiving and daily-life guidance.',
        'KAMF có hướng dẫn cửa hàng và đời sống bằng 5 ngôn ngữ (Việt, Thái, Indonesia…). Cài cùng nhau để xem hướng dẫn nhận tiền và sinh hoạt nhé!',
        'KAMF はベトナム語・タイ語・インドネシア語など5言語で店舗・生活案内を見られます。一緒にインストールして、受け取り・生活案内を確認しましょう！',
        'KAMF 可用越南語、泰語、印尼語等 5 種語言查看店家與生活指南。一起安裝，一起查看收款與生活指南吧！'
      ]),

      guestH: L(['🔐 로그인하면 내 역할에 맞춰 열립니다', '🔐 Sign in — it opens for your role', '🔐 Đăng nhập — mở theo vai trò của bạn', '🔐 ログインすると役割に合わせて開きます', '🔐 登入後會依您的角色開啟']),
      guestLead: L(['사장님(기업 관리자)은 Pay 설정 확인과 사전 신청, 직원·근로자는 복지 안내 · 관심 표시 · 가족 초대 링크를 쓸 수 있습니다.', 'Owners (company managers) can check Pay settings and pre-apply; employees and workers can see the welfare guide, mark interest and copy the family invite link.', 'Chủ quán (quản lý) xem cài đặt Pay và đăng ký trước; nhân viên xem hướng dẫn phúc lợi, bày tỏ quan tâm và sao chép liên kết mời gia đình.', 'オーナー（企業管理者）は Pay 設定の確認と事前申請、従業員・労働者は福利案内・関心表示・家族招待リンクを使えます。', '老闆（企業管理者）可查看 Pay 設定並事前申請；員工與勞工可查看福利指引、表達興趣並複製家人邀請連結。']),
      guestLogin: L(['로그인하고 이어서 하기 →', 'Sign in and continue →', 'Đăng nhập và tiếp tục →', 'ログインして続ける →', '登入後繼續 →']),
      guestApplyLink: L(['로그인 없이 사장님 관리 콘솔에서 사전 신청하기 →', 'Pre-apply from the owner console without signing in →', 'Đăng ký trước tại bảng chủ quán không cần đăng nhập →', 'ログインせずオーナー管理コンソールから事前申請する →', '不登入，直接到老闆管理主控台事前申請 →']),
      guestNote: L(['사장님 관리 콘솔(/kamf-owner/)에서도 같은 Pay 송수신 · 복지 안내를 볼 수 있습니다.', 'The same Pay and welfare guide is also on the owner console (/kamf-owner/).', 'Hướng dẫn Pay và phúc lợi cũng có trên bảng điều khiển chủ quán (/kamf-owner/).', 'オーナー管理コンソール（/kamf-owner/）でも同じ Pay 送受信・福利案内を見られます。', '在老闆管理主控台（/kamf-owner/）也能看到相同的 Pay 收付與福利指引。']),
      newWin: L(['새 창에서 열림', 'opens in a new window', 'mở trong cửa sổ mới', '新しいウィンドウで開きます', '會在新視窗開啟'])
    };
  }

  function payCard(view) {
    var t = T();
    var note = view === 'worker' ? t.workerPayNote : (view === 'owner' ? t.ownerPayNote : t.custNote);
    return '' +
      '<article class="pw-card pw-pay" id="pwPay">' +
        '<header class="pw-head">' +
          '<span class="pw-kicker">' + esc(t.payKicker) + '</span>' +
          '<h2>' + esc(t.payH) + '</h2>' +
          '<p class="pw-lead">' + esc(t.payLead) + '</p>' +
        '</header>' +
        '<div class="pw-grid4">' +
          '<div class="pw-mini"><span class="pw-ico" aria-hidden="true">🏦</span><b>' + esc(t.pay1t.replace('🏦 ', '')) + '</b><p>' + esc(t.pay1d) + '</p></div>' +
          '<div class="pw-mini"><span class="pw-ico" aria-hidden="true">🧾</span><b>' + esc(t.pay2t.replace('🧾 ', '')) + '</b><p>' + esc(t.pay2d) + '</p></div>' +
          '<div class="pw-mini"><span class="pw-ico" aria-hidden="true">📏</span><b>' + esc(t.pay3t.replace('📏 ', '')) + '</b><p>' + esc(t.pay3d) + '</p></div>' +
          '<div class="pw-mini"><span class="pw-ico" aria-hidden="true">⏻</span><b>' + esc(t.pay4t.replace('⏻ ', '')) + '</b><p>' + esc(t.pay4d) + '</p></div>' +
        '</div>' +
        '<div class="pw-acts">' +
          '<a class="pw-btn pw-btn-primary" href="https://pay.aidodo.kr/#guardrails" target="_blank" rel="noopener" data-pw-link="guardrails">' + esc(t.guardLink) + '</a>' +
        '</div>' +
        '<p class="pw-small">' + esc(note) + '</p>' +
      '</article>';
  }

  function remitCard(view) {
    var t = T();
    var worker = view === 'worker';
    return '' +
      '<article class="pw-card pw-remit" id="pwRemit">' +
        '<header class="pw-head">' +
          '<span class="pw-kicker">' + esc(t.remKicker) + '</span>' +
          '<h2>' + esc(worker ? t.remHWorker : t.remHOwner) + '</h2>' +
          '<p class="pw-lead">' + esc(worker ? t.remLeadWorker : t.remLeadOwner) + '</p>' +
        '</header>' +
        '<div class="pw-rails">' +
          '<div class="pw-rail"><span class="pw-rail-tag">1</span><b>' + esc(t.rail1t) + '</b><p>' + esc(t.rail1d) + '</p></div>' +
          '<div class="pw-rail"><span class="pw-rail-tag">2</span><b>' + esc(t.rail2t) + '</b><p>' + esc(t.rail2d) + '</p></div>' +
          '<div class="pw-rail"><span class="pw-rail-tag">3</span><b>' + esc(t.rail3t) + '</b><p>' + esc(t.rail3d) + '</p></div>' +
        '</div>' +
        '<p class="pw-note" role="note">' + esc(t.custNote) + '</p>' +
        '<div class="pw-acts">' +
          '<a class="pw-btn" href="https://pay.aidodo.kr/#remittance" target="_blank" rel="noopener" data-pw-link="remittance">' + esc(t.remLink) + '</a>' +
        '</div>' +
      '</article>';
  }

  function ownerFormCard() {
    var t = T();
    var scaleOpts = '<option value="">' + esc(t.fScalePh) + '</option>' + SCALES.map(function (s) {
      return '<option value="' + s[0] + '">' + esc(s[1][ORDER.indexOf(lang)] || s[1][0]) + '</option>';
    }).join('');
    var natBoxes = NATS.map(function (n) {
      return '<label class="pw-check"><input type="checkbox" name="pwNat" value="' + n[0] + '"><span>' + esc(n[1][ORDER.indexOf(lang)] || n[1][0]) + '</span></label>';
    }).join('');
    return '' +
      '<article class="pw-card pw-apply" id="pwApply">' +
        '<h3>' + esc(t.applyH) + '</h3>' +
        '<p class="pw-lead">' + esc(t.applyLead) + '</p>' +
        '<form class="pw-form" id="pwForm" novalidate>' +
          '<div class="pw-frow">' +
            '<label class="pw-field"><span>' + esc(t.fEntity) + '</span>' +
              '<select name="entity_type" id="pwEntity">' +
                '<option value="smb">' + esc(t.entSmb) + '</option>' +
                '<option value="sme">' + esc(t.entSme) + '</option>' +
              '</select>' +
            '</label>' +
            '<label class="pw-field"><span>' + esc(t.fScale) + ' *</span>' +
              '<select name="scale" id="pwScale" required>' + scaleOpts + '</select>' +
            '</label>' +
          '</div>' +
          '<fieldset class="pw-field pw-fieldset"><legend>' + esc(t.fNat) + '</legend><div class="pw-checks">' + natBoxes + '</div></fieldset>' +
          '<div class="pw-frow">' +
            '<label class="pw-field"><span>' + esc(t.fCompany) + '</span>' +
              '<input type="text" name="company_name" id="pwCompany" maxlength="200" autocomplete="organization">' +
            '</label>' +
            '<label class="pw-field"><span>' + esc(t.fContact) + ' *</span>' +
              '<input type="text" name="contact" id="pwContact" maxlength="320" required placeholder="' + esc(t.phContact) + '" autocomplete="email">' +
            '</label>' +
          '</div>' +
          '<label class="pw-field"><span>' + esc(t.fNote) + '</span>' +
            '<textarea name="note" id="pwNote" rows="2" maxlength="1000"></textarea>' +
          '</label>' +
          '<label class="pw-check pw-consent"><input type="checkbox" name="consent" id="pwConsent" required><span>' + esc(t.fConsent) + '</span></label>' +
          '<div class="pw-acts">' +
            '<button type="submit" class="pw-btn pw-btn-primary" id="pwSubmit">' + esc(t.submit) + '</button>' +
          '</div>' +
          '<p class="pw-msg" id="pwMsg" role="status" aria-live="polite"></p>' +
        '</form>' +
        '<p class="pw-small">' + esc(t.applySmall) + ' <a href="/my/#pay-welfare">' + esc(t.myLink) + '</a></p>' +
      '</article>';
  }

  function workerCard() {
    var t = T();
    return '' +
      '<article class="pw-card pw-worker" id="pwWorker">' +
        '<h3>' + esc(t.workH) + '</h3>' +
        '<p class="pw-lead">' + esc(t.workLead) + '</p>' +
        '<div class="pw-frow">' +
          '<label class="pw-field"><span>' + esc(t.fContact) + ' *</span>' +
            '<input type="text" name="contact" id="pwWorkerContact" maxlength="320" placeholder="' + esc(t.phContact) + '" autocomplete="email">' +
          '</label>' +
        '</div>' +
        '<div class="pw-acts">' +
          '<button type="button" class="pw-btn pw-btn-primary" id="pwInterest">' + esc(t.interestBtn) + '</button>' +
          '<button type="button" class="pw-btn" id="pwFamilyCopy">' + esc(t.familyBtn) + '</button>' +
        '</div>' +
        '<p class="pw-msg" id="pwInterestMsg" role="status" aria-live="polite"></p>' +
        '<div class="pw-family">' +
          '<p>' + esc(t.familyLine) + '</p>' +
          '<p class="pw-msg" id="pwFamilyMsg" role="status" aria-live="polite"></p>' +
        '</div>' +
      '</article>';
  }

  function guestCard(opts) {
    var t = T();
    var next = 'https://kamf.aidodo.kr/my/';
    var login = 'https://cloud.aidodo.kr/account/?site=kamf&next=' + encodeURIComponent(next) + '&lang=' + encodeURIComponent(lang);
    return '' +
      '<article class="pw-card pw-guest" id="pwGuest">' +
        '<h3>' + esc(t.guestH) + '</h3>' +
        '<p class="pw-lead">' + esc(t.guestLead) + '</p>' +
        '<div class="pw-acts">' +
          '<a class="pw-btn pw-btn-primary" href="' + login + '" data-pw-login>' + esc(t.guestLogin) + '</a>' +
          '<a class="pw-btn" href="/kamf-owner/#payWelfare" data-pw-apply-link>' + esc(t.guestApplyLink) + '</a>' +
        '</div>' +
        '<p class="pw-small">' + esc(t.guestNote) + '</p>' +
      '</article>';
  }

  /* ---------------- 클립보드 ---------------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) resolve(); else reject(new Error('copy_failed'));
      } catch (e) { reject(e); }
    });
  }
  function familyInviteText() {
    var t = T();
    var link = 'https://kamf.aidodo.kr/?lang=' + encodeURIComponent(lang) + '&ref=family';
    return t.familyShare + '\n' + link;
  }
  function postJson(url, body) {
    return fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, status: r.status, data: d }; });
    });
  }

  function apiBase(opts) {
    return String((opts && opts.apiBase) || window.AIDODO_API_BASE || 'https://api.aidodo.kr').replace(/\/+$/, '');
  }

  /* ---------------- 렌더 ---------------- */
  function render(host, opts) {
    if (!host) return;
    opts = opts || {};
    if (opts.lang) setLang(opts.lang);
    var view = opts.view === 'owner' || opts.view === 'worker' ? opts.view : 'guest';
    var t = T();
    var html = '<section class="pw-wrap" data-pw-view="' + view + '" aria-label="AIDODO Pay · 외국인 근로자 복지">' +
      payCard(view) + remitCard(view);
    if (view === 'owner') html += ownerFormCard();
    else if (view === 'worker') html += workerCard();
    else html += guestCard(opts);
    html += '</section>';
    host.innerHTML = html;
    host.setAttribute('data-pw-ready', '1');

    var base = apiBase(opts);
    var api = base + '/v1/kamf/pay-welfare';
    var email = opts.email || '';
    var source = opts.source || ('kamf_my_' + view);

    /* owner form */
    var form = host.querySelector('#pwForm');
    if (form) {
      var contact = host.querySelector('#pwContact');
      if (contact && email && !contact.value) contact.value = email;
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var msg = host.querySelector('#pwMsg');
        var btn = host.querySelector('#pwSubmit');
        var scale = host.querySelector('#pwScale').value;
        var cval = String(host.querySelector('#pwContact').value || '').trim();
        var consent = host.querySelector('#pwConsent').checked;
        var company = String(host.querySelector('#pwCompany').value || '').trim();
        var note = String(host.querySelector('#pwNote').value || '').trim();
        var entity = host.querySelector('#pwEntity').value;
        var nats = Array.prototype.slice.call(host.querySelectorAll('input[name="pwNat"]:checked')).map(function (x) { return x.value; });
        function say(text, cls) { if (msg) { msg.textContent = text; msg.className = 'pw-msg' + (cls ? ' ' + cls : ''); } }
        if (!scale) { say(t.errFields, 'err'); host.querySelector('#pwScale').focus(); return; }
        if (!cval) { say(t.errFields, 'err'); host.querySelector('#pwContact').focus(); return; }
        if (!consent) { say(t.errFields, 'err'); host.querySelector('#pwConsent').focus(); return; }
        if (btn) { btn.disabled = true; btn.textContent = t.sending; }
        say('', '');
        postJson(api, {
          kind: 'owner_apply', entity_type: entity, scale: scale, nationalities: nats,
          company_name: company || null, contact: cval, note: note || null,
          consent: true, lang: lang, source: source
        }).then(function (r) {
          if (btn) { btn.disabled = false; btn.textContent = t.submit; }
          if (r.ok && r.data && r.data.ok) {
            var txt = r.data.trace_ref
              ? fmt(t.okMsgTrace, { receipt: r.data.receipt_no || '—', trace: r.data.trace_ref })
              : fmt(t.okMsg, { receipt: r.data.receipt_no || '—' });
            say(txt, 'ok');
            host.setAttribute('data-pw-receipt', r.data.receipt_no || '');
            host.setAttribute('data-pw-trace', r.data.trace_ref || '');
            if (form.dataset && form) { try { form.reset(); if (email) host.querySelector('#pwContact').value = email; } catch (e) {} }
          } else if (r.data && r.data.fields && r.data.fields.contact === 'invalid') {
            say(t.errContact, 'err');
          } else {
            say(t.errGeneric, 'err');
          }
        }).catch(function () {
          if (btn) { btn.disabled = false; btn.textContent = t.submit; }
          say(t.errGeneric, 'err');
        });
      });
    }

    /* worker interest + family invite */
    var interest = host.querySelector('#pwInterest');
    if (interest) {
      var wc = host.querySelector('#pwWorkerContact');
      if (wc) wc.value = email || '';
      interest.addEventListener('click', function () {
        var msg = host.querySelector('#pwInterestMsg');
        var cval = String((wc && wc.value) || '').trim();
        function say(text, cls) { if (msg) { msg.textContent = text; msg.className = 'pw-msg' + (cls ? ' ' + cls : ''); } }
        if (!cval) { say(t.errFields, 'err'); if (wc) wc.focus(); return; }
        interest.disabled = true; interest.textContent = t.interestBusy;
        say('', '');
        postJson(api, { kind: 'worker_interest', contact: cval, consent: true, lang: lang, source: source, nationalities: opts.nationalities || [] })
          .then(function (r) {
            interest.disabled = false; interest.textContent = t.interestBtn;
            if (r.ok && r.data && r.data.ok) {
              say(fmt(t.interestOk, { receipt: r.data.receipt_no || '—' }), 'ok');
              host.setAttribute('data-pw-receipt', r.data.receipt_no || '');
              host.setAttribute('data-pw-trace', r.data.trace_ref || '');
            } else if (r.data && r.data.fields && r.data.fields.contact === 'invalid') {
              say(t.errContact, 'err');
            } else {
              say(t.errGeneric, 'err');
            }
          }).catch(function () {
            interest.disabled = false; interest.textContent = t.interestBtn;
            say(t.errGeneric, 'err');
          });
      });
    }
    var fam = host.querySelector('#pwFamilyCopy');
    if (fam) {
      fam.addEventListener('click', function () {
        var msg = host.querySelector('#pwFamilyMsg');
        copyText(familyInviteText()).then(function () {
          if (msg) { msg.textContent = t.familyCopied; msg.className = 'pw-msg ok'; }
          fam.textContent = t.familyCopiedBtn;
          host.setAttribute('data-pw-family-copied', '1');
          setTimeout(function () { fam.textContent = t.familyBtn; }, 2400);
        }).catch(function () {
          if (msg) { msg.textContent = t.errCopy; msg.className = 'pw-msg err'; }
        });
      });
    }
  }

  window.KAMF_PAY_WELFARE = {
    version: '1.0.0',
    render: render,
    setLang: setLang,
    getLang: curLang,
    familyInviteText: familyInviteText,
    _T: T
  };
})();

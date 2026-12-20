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
  /* **굵게** 표시만 허용 — 나머지는 esc() 로 그대로 이스케이프한다. */
  function rich(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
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
      remHook: L(['근로자 송금, 급여일에 자동으로', 'Worker remittances, automatic on payday', 'Chuyển tiền của người lao động, tự động vào ngày trả lương', '従業員の送金は、給料日に自動で', '員工匯款，發薪日自動完成']),
      remHOwner: L(['🏭 외국인 근로자 복지 차원 — 급여·본국 송금 안내 서비스', '🏭 Foreign-worker welfare — payroll & home-country remittance guidance', '🏭 Phúc lợi lao động nước ngoài — hướng dẫn lương & chuyển tiền về quê', '🏭 外国人労働者の福利 — 給与・本国送金案内サービス', '🏭 外籍勞工福利 — 薪資與本國匯款指引服務']),
      remHWorker: L(['🏭 우리 회사·매장 복지 — 외국인 근로자 급여·본국 송금 안내', '🏭 Our company/store welfare — payroll & home-country remittance for foreign workers', '🏭 Phúc lợi công ty · cửa hàng — hướng dẫn lương & chuyển tiền về quê cho lao động nước ngoài', '🏭 当社・店舗の福利 — 外国人労働者の給与・本国送金案内', '🏭 我們公司／店家的福利 — 外籍勞工薪資與本國匯款指引']),
      remLeadOwner: L([
        '급여일과 본국 송금 비율을 한 번 등록해 두면 급여 명세·공제액을 자동으로 정리하고, 사장님 원클릭 승인으로 직원 본국 계좌 송금까지 이어집니다. 외국인 근로자(직원)를 고용한 기업·소상공인 매장의 복지·정산 옵션입니다. 베트남·태국·인도네시아 등 주요 국적의 직원과 가족이 함께 쓸 수 있습니다.',
        'Register the payday and home-country remittance ratio once — the payslip and deduction are calculated automatically, and one click by the owner approves the transfer to the employee’s home account. It is a welfare and settlement option for companies and neighbourhood stores employing foreign workers, for employees and families from Vietnam, Thailand, Indonesia and more.',
        'Chỉ cần đăng ký một lần ngày trả lương và tỷ lệ chuyển tiền về quê — phiếu lương và khoản khấu trừ được tính tự động, chủ quán duyệt một chạm là tiền được chuyển tới tài khoản ở quê của nhân viên. Đây là lựa chọn phúc lợi · quyết toán cho doanh nghiệp, hộ kinh doanh thuê lao động nước ngoài, dành cho nhân viên và gia đình từ Việt Nam, Thái Lan, Indonesia…',
        '給料日と本国送金の割合を一度登録すれば、給与明細・控除額を自動で計算し、オーナーのワンクリック承認で従業員の本国口座への送金までつながります。外国人労働者（従業員）を雇用する企業・小規模店舗の福利・精算オプションです。ベトナム・タイ・インドネシアなど主要国籍の従業員と家族が使えます。',
        '登記一次發薪日與本國匯款比例，薪資明細與扣款金額便自動計算，老闆一鍵核准後即連到員工本國帳戶匯款。這是雇用外籍勞工（員工）的企業與小微店家的福利・結算選項，越南、泰國、印尼等主要國籍的員工與家屬都能使用。'
      ]),
      remLeadWorker: L([
        '급여일과 본국 송금 비율을 등록해 두면 급여 명세·공제액이 자동으로 계산되고, 사장님 승인 뒤 본국 계좌로 송금됩니다. 외국인 근로자(직원)를 고용한 회사·매장의 복지 안내입니다. 베트남·태국·인도네시아 등 주요 국적의 직원과 가족이 함께 씁니다.',
        'Once the payday and home-country remittance ratio are registered, your payslip and deduction are calculated automatically, and after the owner approves, the money is sent to your home account. This is the welfare guide for companies and stores employing foreign workers — for employees and families from Vietnam, Thailand, Indonesia and more.',
        'Khi ngày trả lương và tỷ lệ chuyển tiền về quê được đăng ký, phiếu lương và khoản khấu trừ sẽ được tính tự động, và sau khi chủ quán duyệt, tiền được chuyển về tài khoản ở quê. Đây là hướng dẫn phúc lợi của công ty · cửa hàng có thuê lao động nước ngoài, dành cho nhân viên và gia đình từ Việt Nam, Thái Lan, Indonesia…',
        '給料日と本国送金の割合を登録しておくと、給与明細・控除額が自動で計算され、オーナーの承認後に本国口座へ送金されます。外国人労働者（従業員）を雇用する会社・店舗の福利案内です。ベトナム・タイ・インドネシアなど主要国籍の従業員と家族が使えます。',
        '登記發薪日與本國匯款比例後，薪資明細與扣款金額會自動計算，老闆核准後即匯入本國帳戶。這是雇用外籍勞工（員工）的公司與店家的福利指引，越南、泰國、印尼等主要國籍的員工與家屬都能使用。'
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

      /* ── 외국인 근로자 고용 · 근로기준법 · 급여 이체 실무 가이드 (2026-12-20) ── */
      lawKicker: L(['근로기준법 · 급여 이체 실무 가이드', 'Labor Standards Act · payroll transfer guide', 'Luật Tiêu chuẩn lao động · hướng dẫn chuyển lương', '労働基準法・給与振込 実務ガイド', '勞動基準法 · 薪資匯款實務指南']),
      lawHOwner: L(['📋 외국인 근로자 고용 · 근로기준법 · 급여 이체 실무 가이드', '📋 Employing foreign workers — Labor Standards Act & payroll transfer checklist', '📋 Thuê lao động nước ngoài — Luật Tiêu chuẩn lao động & checklist chuyển lương', '📋 外国人労働者の雇用 — 労働基準法・給与振込チェックリスト', '📋 雇用外籍勞工 — 勞動基準法與薪資匯款檢查清單']),
      lawHWorker: L(['📋 내 급여 · 본국 송금 — 꼭 알아야 할 권리와 동의 기준', '📋 Your pay & home-country remittance — rights and consent rules', '📋 Lương & chuyển tiền về quê — quyền lợi và điều kiện đồng ý', '📋 給与・本国送金 — 知っておきたい権利と同意の基準', '📋 我的薪資與本國匯款 — 必知的權利與同意標準']),
      lawRuleT: L(['근로기준법 · 임금 전액불 원칙', 'Labor Standards Act · wages paid in full', 'Luật Tiêu chuẩn lao động · nguyên tắc trả đủ lương', '労働基準法・賃金全額払いの原則', '勞動基準法 · 薪資全額給付原則']),
      lawRuleOwner: L([
        '근로기준법은 임금을 통화로 직접 근로자에게 전액 지급하도록 정하고 있습니다(제43조). 급여에서 본국 송금액을 미리 떼어 보내려면 **직원 본인의 서면 또는 전자문서 사전 공제 동의서**가 필수입니다. 동의서에는 공제 금액·비율·송금처·기간을 적고, 급여명세서에 공제 내역을 표시하세요. 동의는 언제든 철회할 수 있으며, 철회하면 다음 급여일부터 공제를 멈춥니다.',
        'The Labor Standards Act requires wages to be paid in full, in currency, directly to the worker (Article 43). To deduct a home-country remittance from pay in advance, **the employee’s own written or electronic prior deduction consent** is required. State the deduction amount, ratio, destination and period in the consent, and show the deduction on the payslip. Consent can be withdrawn at any time, and the deduction stops from the next payday.',
        'Luật Tiêu chuẩn lao động quy định lương phải được trả đầy đủ, bằng tiền, trực tiếp cho người lao động (Điều 43). Muốn khấu trừ trước khoản chuyển tiền về quê từ lương thì **bắt buộc phải có văn bản hoặc điện tử đồng ý khấu trừ trước của chính nhân viên**. Ghi rõ số tiền, tỷ lệ, nơi nhận và thời hạn khấu trừ trong văn bản đồng ý, và thể hiện khoản khấu trừ trên phiếu lương. Có thể rút lại đồng ý bất cứ lúc nào; khi rút lại, việc khấu trừ dừng từ ngày trả lương kế tiếp.',
        '労働基準法は、賃金を通貨で労働者本人に直接その全額を支払うよう定めています（第43条）。給与から本国送金額をあらかじめ差し引いて送るには、**従業員本人の書面または電子的な事前控除同意書**が必須です。同意書に控除額・割合・送金先・期間を記載し、給与明細に控除内訳を表示してください。同意はいつでも撤回でき、撤回すると次の給料日から控除を止めます。',
        '勞動基準法規定薪資應以通貨全額直接給付給勞工（第43條）。若要從薪資中預先扣除本國匯款金額代為匯出，**必須取得員工本人的書面或電子事前扣款同意書**。同意書應載明扣款金額、比例、匯款對象與期間，並在薪資明細上顯示扣款內容。同意可隨時撤回，撤回後自下一個發薪日起停止扣款。'
      ]),
      lawRuleWorker: L([
        '급여는 원칙적으로 전액 나에게 지급되어야 합니다(근로기준법 제43조). 회사가 본국 송금을 대신 떼어 보내려면 **내 서면·전자 사전 동의**가 있어야 하며, 동의 없이 공제할 수 없습니다. 공제 금액·비율은 급여명세서에서 확인할 수 있고, 언제든 철회할 수 있습니다.',
        'In principle your wages must be paid to you in full (Labor Standards Act, Article 43). For the company to deduct and send a home-country remittance for you, **your own written or electronic prior consent** is required — no deduction without it. You can check the amount and ratio on your payslip, and withdraw your consent at any time.',
        'Về nguyên tắc, lương phải được trả đầy đủ cho chính bạn (Luật Tiêu chuẩn lao động, Điều 43). Để công ty khấu trừ và chuyển tiền về quê thay bạn, **bạn phải có văn bản hoặc điện tử đồng ý trước**. Bạn có thể xem số tiền, tỷ lệ khấu trừ trên phiếu lương và rút lại đồng ý bất cứ lúc nào.',
        '賃金は原則としてあなた本人に全額支払われなければなりません（労働基準法第43条）。会社が本国送金を代わりに差し引いて送るには、**あなた自身の書面・電子的な事前同意**が必要で、同意なしに控除はできません。控除額・割合は給与明細で確認でき、いつでも撤回できます。',
        '薪資原則上應全額給付給你本人（勞動基準法第43條）。公司若要代為扣除並匯出本國匯款，必須有**你本人的書面或電子事前同意**，沒有同意不得扣款。扣款金額與比例可在薪資明細上查看，且可隨時撤回。'
      ]),
      lawChkOwnerT: L(['고용·노무 기본 체크리스트 (사장님)', 'Employment & labor checklist (owner)', 'Checklist nhân sự · lao động (chủ quán)', '雇用・労務 基本チェックリスト（オーナー）', '雇用與勞務基本檢查清單（老闆）']),
      lawChkOwner1: L(['서면·전자 사전 공제 동의서 — 공제 금액·비율·송금처·기간 명시, 언제든 철회 가능', 'Written or electronic prior deduction consent — amount, ratio, destination and period; withdrawable anytime', 'Văn bản hoặc điện tử đồng ý khấu trừ trước — ghi rõ số tiền, tỷ lệ, nơi nhận, thời hạn; có thể rút lại bất cứ lúc nào', '書面・電子的な事前控除同意書 — 控除額・割合・送金先・期間を明記、いつでも撤回可', '書面或電子事前扣款同意書 — 載明金額、比例、匯款對象、期間，可隨時撤回']),
      lawChkOwner2: L(['표준근로계약서 다국어본 작성·교부 — 직원 모국어 병기, 임금·근로시간·휴일 명시', 'Standard employment contract in multiple languages — employee’s language alongside Korean; state pay, hours and holidays', 'Hợp đồng lao động mẫu đa ngôn ngữ — kèm tiếng mẹ đẻ của nhân viên; ghi rõ lương, giờ làm, ngày nghỉ', '標準労働契約書の多言語版を作成・交付 — 従業員の母国語を併記し、賃金・労働時間・休日を明記', '標準勞動契約書多語版 — 附員工母語，載明薪資、工時與例假日']),
      lawChkOwner3: L(['최저임금 이상 · 주휴수당(주 15시간 이상) · 연장근로 가산수당(통상임금의 50% 이상, 주 12시간 한도) 확인', 'At least the minimum wage · weekly holiday pay (15+ hours a week) · overtime premium (50%+ of ordinary wage, 12-hour weekly cap)', 'Tối thiểu bằng lương tối thiểu · lương ngày nghỉ tuần (từ 15 giờ/tuần) · phụ trội làm thêm giờ (từ 50% lương thường, giới hạn 12 giờ/tuần)', '最低賃金以上・週休手当（週15時間以上）・時間外労働の割増賃金（通常賃金の50%以上、週12時間上限）を確認', '不低於最低工資 · 週休津貼（每週 15 小時以上）· 加班加成（通常工資 50% 以上，每週上限 12 小時）']),
      lawChkOwner4: L(['4대보험(국민연금·건강보험·고용보험·산재보험) 가입·신고 확인', 'Check enrolment and reporting for the four social insurances (pension, health, employment, industrial accident)', 'Kiểm tra việc tham gia, khai báo 4 bảo hiểm (hưu trí, y tế, thất nghiệp, tai nạn lao động)', '4大保険（国民年金・健康保険・雇用保険・労災保険）の加入・届出を確認', '確認四大保險（國民年金、健康保險、就業保險、工傷保險）加保與申報']),
      lawChkOwner5: L(['체류자격(E-9 비전문취업 · H-2 방문취업 등) 취업 가능 범위와 체류 만료일 확인', 'Check the visa status (E-9 non-professional employment, H-2 working visit, etc.) — permitted work scope and expiry date', 'Kiểm tra diện cư trú (E-9 làm việc phi chuyên môn, H-2 thăm thân làm việc…) — phạm vi được phép làm việc và ngày hết hạn', '在留資格（E-9 非専門就業・H-2 訪問就業など）の就労可能範囲と在留期限を確認', '確認停留資格（E-9 非專業就業、H-2 訪問就業等）可工作範圍與居留到期日']),
      lawChkOwner6: L(['급여명세서에 실지급액과 본국 송금 공제 내역을 구분해 표시', 'Show net pay and the home-country remittance deduction separately on the payslip', 'Ghi tách bạch lương thực lĩnh và khoản khấu trừ chuyển tiền về quê trên phiếu lương', '給与明細に手取り額と本国送金控除の内訳を分けて表示', '薪資明細上分開列示實領金額與本國匯款扣款內容']),
      lawChkWorkerT: L(['내가 확인할 권리 · 동의 기준', 'Your rights & consent checklist', 'Quyền lợi & điều kiện đồng ý của bạn', 'あなたが確認する権利・同意の基準', '你要確認的權利與同意標準']),
      lawChkWorker1: L(['동의 없이 급여에서 본국 송금액을 공제할 수 없어요 — 서면·전자 사전 동의가 있어야 합니다.', 'No one may deduct a home-country remittance from your pay without your written or electronic prior consent.', 'Không ai được khấu trừ tiền chuyển về quê từ lương của bạn khi chưa có văn bản hoặc điện tử đồng ý trước.', '書面・電子的な事前同意がなければ、給与から本国送金額を控除できません。', '沒有你的書面或電子事前同意，不得從薪資扣除本國匯款金額。']),
      lawChkWorker2: L(['공제 금액·비율·송금처·기간이 동의서와 급여명세서에 적혀 있는지 확인하세요.', 'Check that the amount, ratio, destination and period appear on your consent and payslip.', 'Kiểm tra số tiền, tỷ lệ, nơi nhận và thời hạn có ghi trên văn bản đồng ý và phiếu lương không.', '控除額・割合・送金先・期間が同意書と給与明細に記載されているか確認しましょう。', '確認扣款金額、比例、匯款對象與期間是否載明於同意書與薪資明細。']),
      lawChkWorker3: L(['동의는 언제든 철회할 수 있고, 철회하면 다음 급여일부터 공제가 멈춥니다.', 'You can withdraw your consent at any time; the deduction stops from the next payday.', 'Bạn có thể rút lại đồng ý bất cứ lúc nào; việc khấu trừ dừng từ ngày trả lương kế tiếp.', '同意はいつでも撤回でき、撤回すると次の給料日から控除が止まります。', '同意可隨時撤回，撤回後自下一個發薪日起停止扣款。']),
      lawChkWorker4: L(['최저임금·주휴수당·연장수당과 4대보험 가입 여부를 확인할 수 있습니다.', 'You can check the minimum wage, weekly holiday pay, overtime pay and your four social insurances.', 'Bạn có thể kiểm tra lương tối thiểu, lương ngày nghỉ tuần, phụ trội làm thêm và việc tham gia 4 bảo hiểm.', '最低賃金・週休手当・時間外手当と4大保険の加入を確認できます。', '你可以確認最低工資、週休津貼、加班費與四大保險加保情形。']),
      lawChkWorker5: L(['체류자격(E-9·H-2 등)에서 허용된 취업 범위와 체류 만료일을 확인하세요.', 'Check the work scope permitted by your visa status (E-9, H-2, etc.) and your expiry date.', 'Kiểm tra phạm vi làm việc được phép theo diện cư trú (E-9, H-2…) và ngày hết hạn cư trú.', '在留資格（E-9・H-2など）で認められた就労範囲と在留期限を確認しましょう。', '確認停留資格（E-9、H-2 等）允許的工作範圍與居留到期日。']),
      lawFlowT: L(['급여일 자동 이체·송금 흐름', 'Payday auto-transfer & remittance flow', 'Luồng chuyển lương · chuyển tiền tự động ngày trả lương', '給料日の自動振込・送金の流れ', '發薪日自動轉帳與匯款流程']),
      lawStep1t: L(['급여일·비율 등록', 'Register payday & ratio', 'Đăng ký ngày trả lương · tỷ lệ', '給料日・割合を登録', '登記發薪日與比例']),
      lawStep1d: L(['직원별 급여일과 본국 송금 비율을 등록합니다.', 'Enter each employee’s payday and home-country remittance ratio.', 'Nhập ngày trả lương và tỷ lệ chuyển tiền về quê của từng nhân viên.', '従業員ごとの給料日と本国送金の割合を登録します。', '登記每位員工的發薪日與本國匯款比例。']),
      lawStep2t: L(['급여 명세·공제액 자동 산출', 'Payslip & deduction calculated', 'Tự tính phiếu lương · khoản khấu trừ', '給与明細・控除額を自動計算', '自動計算薪資明細與扣款']),
      lawStep2d: L(['동의한 공제액과 실지급액을 급여명세서로 자동 계산합니다.', 'The consented deduction and net pay are calculated automatically on the payslip.', 'Khoản khấu trừ đã đồng ý và lương thực lĩnh được tính tự động trên phiếu lương.', '同意済みの控除額と手取り額を給与明細として自動計算します。', '依同意內容自動計算扣款金額與實領金額並產生薪資明細。']),
      lawStep3t: L(['사장님 원클릭 일괄 승인', 'One-click batch approval by the owner', 'Chủ quán duyệt hàng loạt một chạm', 'オーナーのワンクリック一括承認', '老闆一鍵批次核准']),
      lawStep3d: L(['한 번 승인하면 일괄 처리합니다. 법인 설립 후 센트비 B2B 펌뱅킹 자동이체와 연계 예정입니다.', 'One approval processes the batch. After incorporation, it will connect to SentBe B2B firm-banking auto-transfer.', 'Duyệt một lần là xử lý hàng loạt. Sau khi thành lập pháp nhân sẽ liên kết chuyển khoản tự động ngân hàng doanh nghiệp SentBe B2B.', '一度承認すれば一括処理します。法人設立後、SentBe B2B ファームバンキング自動振込と連携予定です。', '核准一次即批次處理。法人設立後將串接 SentBe B2B 企業網銀自動轉帳。']),
      lawStep4t: L(['본국 계좌 송금', 'Sent to home-country account', 'Chuyển về tài khoản ở quê', '本国口座へ送金', '匯入本國帳戶']),
      lawStep4d: L(['인가받은 송금 파트너가 직원 본국 계좌로 송금합니다(비수탁 — AIDODO는 자금을 보관·송금하지 않음).', 'A licensed remittance partner sends the money to the employee’s home account (non-custodial — AIDODO does not hold or transfer funds).', 'Đối tác chuyển tiền được cấp phép chuyển vào tài khoản ở quê của nhân viên (phi lưu ký — AIDODO không giữ hay chuyển tiền).', '免許を持つ送金パートナーが従業員の本国口座へ送金します（非預託 — AIDODO は資金を保管・送金しません）。', '由取得許可的匯款夥伴匯入員工本國帳戶（非託管 — AIDODO 不保管、不匯款）。']),
      lawFaqT: L(['자주 묻는 질문 — AI에게 바로 묻기', 'Quick answers — ask the AI right away', 'Hỏi nhanh — hỏi AI ngay', 'よくある質問 — AIにすぐ聞く', '常見問題 — 立即問 AI']),
      lawFaq1q: L(['본국 송금액을 급여에서 미리 공제할 수 있나요?', 'Can a home-country remittance be deducted from pay in advance?', 'Có thể khấu trừ trước tiền chuyển về quê từ lương không?', '本国送金額を給与からあらかじめ控除できますか？', '可以從薪資預先扣除本國匯款金額嗎？']),
      lawFaq1a: L(['직원 본인의 서면 또는 전자문서 사전 공제 동의가 있을 때만 가능합니다. 동의서에 금액·비율·송금처·기간을 적고 급여명세서에 표시하세요. 동의는 언제든 철회할 수 있습니다.', 'Only with the employee’s own written or electronic prior deduction consent. State amount, ratio, destination and period in the consent, and show it on the payslip. Consent can be withdrawn at any time.', 'Chỉ được khi có văn bản hoặc điện tử đồng ý khấu trừ trước của chính nhân viên. Ghi số tiền, tỷ lệ, nơi nhận, thời hạn trong văn bản đồng ý và thể hiện trên phiếu lương. Có thể rút lại bất cứ lúc nào.', '従業員本人の書面・電子的な事前控除同意がある場合のみ可能です。同意書に金額・割合・送金先・期間を記載し、給与明細に表示してください。同意はいつでも撤回できます。', '僅在有員工本人的書面或電子事前扣款同意時方可。同意書應載明金額、比例、匯款對象與期間，並於薪資明細顯示。同意可隨時撤回。']),
      lawFaq2q: L(['외국인 근로자도 주휴수당·연장수당이 적용되나요?', 'Do foreign workers also get weekly holiday pay and overtime pay?', 'Lao động nước ngoài có được lương ngày nghỉ tuần và phụ trội làm thêm không?', '外国人労働者にも週休手当・時間外手当は適用されますか？', '外籍勞工也適用週休津貼與加班費嗎？']),
      lawFaq2a: L(['네. 국적이나 체류자격과 관계없이 근로기준법이 적용됩니다. 주 15시간 이상 일하면 주휴수당, 연장근로에는 통상임금의 50% 이상 가산(주 12시간 한도) 기준을 확인하세요.', 'Yes. The Labor Standards Act applies regardless of nationality or visa status. For 15+ hours a week check weekly holiday pay, and for overtime check the 50%+ premium (12-hour weekly cap).', 'Có. Luật Tiêu chuẩn lao động áp dụng không phụ thuộc quốc tịch hay diện cư trú. Làm từ 15 giờ/tuần thì có lương ngày nghỉ tuần; làm thêm giờ cần kiểm tra mức phụ trội từ 50% (giới hạn 12 giờ/tuần).', 'はい。国籍や在留資格に関係なく労働基準法が適用されます。週15時間以上なら週休手当、時間外労働は通常賃金の50%以上の割増（週12時間上限）を確認してください。', '是。不論國籍或停留資格，勞動基準法都適用。每週工作 15 小時以上有週休津貼；加班則須確認 50% 以上加成（每週上限 12 小時）。']),
      lawFaq3q: L(['4대보험과 체류자격은 어떻게 확인하나요?', 'How do I check the four social insurances and visa status?', 'Kiểm tra 4 bảo hiểm và diện cư trú thế nào?', '4大保険と在留資格はどう確認しますか？', '如何確認四大保險與停留資格？']),
      lawFaq3a: L(['국민연금·건강보험·고용보험·산재보험 가입 대상과 신고 여부를 확인하고, 체류자격(E-9·H-2 등)별 취업 가능 범위와 체류 만료일을 확인하세요. 세부 판단은 전문가에게 확인하는 것이 안전합니다.', 'Check enrolment and reporting for the national pension, health, employment and industrial-accident insurances, and check the permitted work scope and expiry date for each visa status (E-9, H-2, etc.). For individual cases, confirm with a professional.', 'Kiểm tra đối tượng và việc khai báo 4 bảo hiểm (hưu trí, y tế, thất nghiệp, tai nạn lao động), đồng thời kiểm tra phạm vi làm việc được phép và ngày hết hạn theo từng diện cư trú (E-9, H-2…). Trường hợp cụ thể nên xác nhận với chuyên gia.', '国民年金・健康保険・雇用保険・労災保険の加入対象と届出を確認し、在留資格（E-9・H-2など）ごとの就労可能範囲と在留期限を確認してください。個別の判断は専門家に確認するのが安全です。', '確認國民年金、健康保險、就業保險、工傷保險的加保對象與申報情形，並確認各停留資格（E-9、H-2 等）可工作範圍與居留到期日。個別情形建議向專家確認。']),
      lawDisc: L(['⚠️ 일반 실무 안내이며 개별 법적·노무 판단은 전문가 확인이 필요합니다.', '⚠️ This is general practical guidance; individual legal or labor decisions need expert confirmation.', '⚠️ Đây là hướng dẫn thực hành chung; quyết định pháp lý · lao động cụ thể cần chuyên gia xác nhận.', '⚠️ 一般的な実務案内であり、個別の法的・労務判断は専門家の確認が必要です。', '⚠️ 本為一般實務指引，個別法律與勞務判斷需由專家確認。']),
      lawBtnPro: L(['🤖 Pro 노무·세무 전문가에게 질문 ↗', '🤖 Ask a Pro labor & tax expert ↗', '🤖 Hỏi chuyên gia lao động · thuế Pro ↗', '🤖 Pro 労務・税務の専門家に聞く ↗', '🤖 向 Pro 勞務與稅務專家提問 ↗']),
      lawBtnAi: L(['💬 캄프 AI 매니저에게 바로 묻기 ↗', '💬 Ask the KAMF AI manager right now ↗', '💬 Hỏi ngay trợ lý AI KAMF ↗', '💬 KAMF AIマネージャーにすぐ聞く ↗', '💬 立即問 KAMF AI 經理 ↗']),
      lawBtnNote: L(['Pro 노무·세무 전문가 상담은 pro.aidodo.kr, 캄프 AI 상담은 cs.aidodo.kr 에서 열립니다.', 'Pro labor & tax expert consultation opens on pro.aidodo.kr; KAMF AI chat opens on cs.aidodo.kr.', 'Tư vấn chuyên gia lao động · thuế Pro mở tại pro.aidodo.kr; tư vấn AI KAMF mở tại cs.aidodo.kr.', 'Pro 労務・税務の専門家相談は pro.aidodo.kr、KAMF AI 相談は cs.aidodo.kr で開きます。', 'Pro 勞務與稅務專家諮詢在 pro.aidodo.kr，KAMF AI 諮詢在 cs.aidodo.kr 開啟。']),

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
          '<p class="pw-hook">' + esc(t.remHook) + '</p>' +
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

  /* 🏛 외국인 근로자 고용 · 근로기준법 · 급여 이체 실무 가이드 + AI 조언 (2026-12-20)
     사장님/기업 뷰: 핵심 체크리스트 · 직원 뷰: 권리/동의 기준.
     일반 실무 안내이며 개별 법적·노무 판단은 전문가 확인이 필요하다는 경계를 항상 함께 적는다. */
  function legalCard(view) {
    var t = T();
    var worker = view === 'worker';
    var heading = worker ? t.lawHWorker : t.lawHOwner;
    var rule = worker ? t.lawRuleWorker : t.lawRuleOwner;
    var chks = worker
      ? [t.lawChkWorker1, t.lawChkWorker2, t.lawChkWorker3, t.lawChkWorker4, t.lawChkWorker5]
      : [t.lawChkOwner1, t.lawChkOwner2, t.lawChkOwner3, t.lawChkOwner4, t.lawChkOwner5, t.lawChkOwner6];
    var chkTitle = worker ? t.lawChkWorkerT : t.lawChkOwnerT;
    var steps = [
      [t.lawStep1t, t.lawStep1d], [t.lawStep2t, t.lawStep2d],
      [t.lawStep3t, t.lawStep3d], [t.lawStep4t, t.lawStep4d]
    ];
    var faqs = [[t.lawFaq1q, t.lawFaq1a], [t.lawFaq2q, t.lawFaq2a], [t.lawFaq3q, t.lawFaq3a]];
    return '' +
      '<article class="pw-card pw-law" id="pwLaw">' +
        '<header class="pw-head">' +
          '<span class="pw-kicker">' + esc(t.lawKicker) + '</span>' +
          '<h2>' + esc(heading) + '</h2>' +
        '</header>' +
        '<div class="pw-rule" role="note">' +
          '<p class="pw-rule-t">⚖️ ' + esc(t.lawRuleT) + '</p>' +
          '<p class="pw-rule-d">' + rich(rule) + '</p>' +
        '</div>' +
        '<h3 class="pw-law-h">✅ ' + esc(chkTitle) + '</h3>' +
        '<ul class="pw-chk">' + chks.map(function (c) { return '<li>' + rich(c) + '</li>'; }).join('') + '</ul>' +
        '<h3 class="pw-law-h">🔄 ' + esc(t.lawFlowT) + '</h3>' +
        '<ol class="pw-flow">' + steps.map(function (s, i) {
          return '<li class="pw-step"><span class="pw-step-n" aria-hidden="true">' + (i + 1) + '</span><div><b>' + esc(s[0]) + '</b><p>' + esc(s[1]) + '</p></div></li>';
        }).join('') + '</ol>' +
        '<h3 class="pw-law-h">🤖 ' + esc(t.lawFaqT) + '</h3>' +
        '<div class="pw-faq">' + faqs.map(function (f) {
          return '<details class="pw-faq-it"><summary>' + esc(f[0]) + '</summary><p>' + esc(f[1]) + '</p></details>';
        }).join('') + '</div>' +
        '<p class="pw-disc" role="note">' + esc(t.lawDisc) + '</p>' +
        '<div class="pw-acts pw-law-acts">' +
          '<a class="pw-btn pw-btn-primary" href="https://pro.aidodo.kr/#market" target="_blank" rel="noopener" data-pw-link="pro-labor">' + esc(t.lawBtnPro) + '</a>' +
          '<a class="pw-btn" href="https://cs.aidodo.kr/?site=kamf" target="_blank" rel="noopener" data-pw-link="kamf-ai">' + esc(t.lawBtnAi) + '</a>' +
        '</div>' +
        '<p class="pw-small">' + esc(t.lawBtnNote) + '</p>' +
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
      payCard(view) + remitCard(view) + legalCard(view);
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
    version: '1.1.0',
    render: render,
    setLang: setLang,
    getLang: curLang,
    familyInviteText: familyInviteText,
    _T: T
  };
})();

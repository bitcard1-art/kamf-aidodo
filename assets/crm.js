/* ============================================================
   KAMF · 손님 사전 문진 (/crm/) — 5개 언어
   ------------------------------------------------------------
   화면
     · 기본      : ① 사전 문진(신체 부위·강도 / 업종별 요청) ② 유입 경로
                   ③ (선택) 이름·연락처·생일·안부 수신 동의 → 전송
     · ?visit=   : 이용 후 만족도 — 4~5점은 구글 리뷰, 1~3점은 사장님께만
     · ?coupon=  : 생일 할인 쿠폰을 매장에 보여 주는 화면
   원칙
     · 저장은 api.aidodo.kr /v1/kamf/crm — 매장(store_key)별 격리.
     · 연락처·생일은 비워도 된다. 필수는 '오늘 내용 보관 동의' 하나뿐.
     · 없는 값을 만들지 않는다 — 매장이 등록하지 않은 리뷰 링크는 구글 지도 검색으로 안내.
   ============================================================ */
(function () {
  'use strict';

  var API = String(window.AIDODO_API_BASE || 'https://api.aidodo.kr').replace(/\/+$/, '') + '/v1/kamf/crm';
  var LS_LANG = 'kamf.crm.lang';
  var LANGS = ['ko', 'en', 'vi', 'ja', 'zh'];

  function qs(name) {
    try { return new URLSearchParams(location.search).get(name); } catch (e) { return null; }
  }
  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function pickLang(l) {
    var base = String(l || '').toLowerCase().split('-')[0];
    return LANGS.indexOf(base) >= 0 ? base : 'ko';
  }

  /* ---------------- 문구 (5개 언어) ---------------- */
  var S = {
    ko: {
      loading: '불러오는 중…', tapNext: '다음', tapPrev: '이전', submit: '문진 보내기',
      step1of3: '1 / 3 · 사전 문진', step2of3: '2 / 3 · 유입 경로', step3of3: '3 / 3 · 안부·생일 (선택)',
      q1: '오늘 어디가 불편하세요?',
      q1General: '오늘 미리 알려 주실 게 있나요?',
      q1Lead: '아픈 부위를 눌러 주세요. 여러 곳을 고를 수 있고, 부위마다 강도를 정할 수 있습니다.',
      q1LeadGeneral: '미리 알려 주시면 준비해 두겠습니다. 아래에 편하게 적어 주세요.',
      front: '앞면', back: '뒷면', bmHint: '인체 그림의 부위를 누르면 선택됩니다.',
      picked: '선택한 부위', remove: '빼기', level: '강도',
      service: '받으실 코스 (선택)', servicePh: '예) 아로마 60분',
      requests: '요청·주의사항 (선택)', requestsPh: '예) 임신 중이에요 / 알레르기가 있어요 / 세게 해 주세요',
      queueNote: '앞사람이 아직 안 끝났어요. 그동안 1분이면 끝납니다.',
      q2: '오늘 이 매장을 어떻게 알게 되셨어요?',
      q2Lead: '하나만 골라 주세요. 사장님이 어디에 힘을 쓸지 정하는 데 쓰입니다.',
      sourceDetail: '어디서 보셨어요? (선택)', sourceDetailPh: '예) 인스타그램 릴스',
      q3: '다음에 더 편하게 모시려면',
      q3Lead: '비워 두셔도 됩니다. 적어 주시면 사장님이 손님을 기억하고, 생일·안부 인사를 보내 드립니다.',
      name: '이름 (선택)', namePh: '이름 또는 호칭',
      contact: '연락처 (선택)', contactPh: '전화번호 또는 메일',
      birthday: '생일 (선택)', country: '사는 곳 (선택)', month: '월', day: '일',
      consentVisit: '오늘 작성한 내용을 이 매장이 보관하는 데 동의합니다. (필수)',
      consentGreeting: '생일 축하와 안부 인사를 받겠습니다. (선택)',
      consentCoupon: '생일 할인 쿠폰도 함께 받겠습니다. (선택)',
      privacyNote: '작성한 내용은 이 매장 사장님만 봅니다. 마음이 바뀌면 매장에 말해 바로 지울 수 있습니다.',
      needVisitConsent: '보관 동의에 체크해 주세요. 이 한 가지가 필수입니다.',
      badContact: '연락처는 전화번호나 메일 주소 형식으로 적어 주세요.',
      sending: '보내는 중…',
      doneTitle: '접수했습니다', doneText: '사장님이 미리 확인하고 준비하겠습니다. 시술이 끝나면 아래 버튼으로 1분 만에 만족도를 남겨 주세요.',
      doneCouponTitle: '생일 쿠폰 안내',
      doneCouponText: '생일이 가까우면 사장님이 생일 할인 쿠폰을 보내 드립니다. 받으신 쿠폰은 매장에서 이 화면으로 보여 주세요.',
      doneNote: '이 화면을 즐겨찾기나 캡처해 두시면 나중에 바로 열 수 있습니다.',
      feedbackCta: '이용 후 만족도 남기기',
      fbEyebrow: '이용 후 만족도', fbTitle: '오늘 어떠셨어요?',
      fbLead: '별 하나만 눌러 주세요. 4~5점은 구글 리뷰로, 1~3점은 사장님께만 조용히 전달됩니다.',
      fbLeadVisit: '', starHint: '별을 누르면 바로 전달됩니다.',
      internalLabel: '어떤 점이 아쉬우셨나요? (선택)', internalPh: '사장님께만 전달됩니다. 공개 리뷰로 올라가지 않습니다.',
      internalSend: '사장님께 보내기',
      reviewTitle: '고맙습니다! 한 가지만 더', reviewText: '구글 리뷰에 오늘 느끼신 점을 남겨 주시면 이 동네 다른 분들이 매장을 찾는 데 큰 도움이 됩니다.',
      reviewBtn: '구글 리뷰 남기기', reviewNote: '구글 계정으로 로그인되어 있어야 합니다.',
      fbDoneReview: '리뷰 링크를 열었습니다. 남겨 주셔서 고맙습니다!',
      fbDoneInternal: '사장님께 전달했습니다. 고맙습니다!',
      fbAlready: '이미 만족도를 남기셨습니다.',
      fbSaved: '전달되었습니다. 고맙습니다!',
      couponEyebrow: '생일 할인 쿠폰', couponTitle: '매장에 이 화면을 보여 주세요',
      couponUse: '사용 가능', couponUsed: '사용 완료', couponExpired: '기간 지남',
      couponUntil: '유효기간', couponNote: '이 화면을 매장에서 보여 주세요. 사장님이 사용 처리하면 다시 쓸 수 없습니다.',
      couponNotFound: '쿠폰을 찾을 수 없습니다. 매장에 문의해 주세요.',
      storeMissing: '매장을 찾을 수 없습니다', storeMissingText: '이 매장은 아직 KAMF 자동 CRM을 켜지 않았습니다. 매장에 문의해 주세요.',
      back: '돌아가기', store: '매장', rating: '만족도', visitOn: '방문일',
      footBuilt: 'KAMF 자동 CRM · 주식회사 케이알시스', footHome: '매장 찾기', footPrivacy: '개인정보',
      countryNone: '선택 안 함', countryKR: '대한민국', countryVN: '베트남', countryJP: '일본', countryCN: '중국', countryTW: '대만', countryUS: '미국', countryOther: '그 외',
      reqGeneral: '요청·주의사항 (선택)', reqGeneralPh: '예) 단체 6명 / 유아 의자 필요 / 주차 문의',
      srcGoogle: '구글 지도', srcNaver: '네이버·카카오 지도', srcSns: 'SNS(인스타·틱톡)', srcFriend: '지인 소개', srcAi: 'AI 검색(피클·ChatGPT)', srcWalk: '지나가다', srcOther: '기타',
      errNet: '연결이 잠시 안 됩니다. 잠시 뒤 다시 눌러 주세요.'
    },
    en: {
      loading: 'Loading…', tapNext: 'Next', tapPrev: 'Back', submit: 'Send intake',
      step1of3: '1 / 3 · Before we start', step2of3: '2 / 3 · How you found us', step3of3: '3 / 3 · Birthday & hello (optional)',
      q1: 'Where does it hurt today?',
      q1General: 'Anything we should know before you come?',
      q1Lead: 'Tap the areas that bother you. You can pick several and set how strong each one is.',
      q1LeadGeneral: 'Tell us in advance and we will be ready. Write anything we should know below.',
      front: 'Front', back: 'Back', bmHint: 'Tap a part of the body to select it.',
      picked: 'Selected areas', remove: 'Remove', level: 'Strength',
      service: 'Course you booked (optional)', servicePh: 'e.g. Aroma 60 min',
      requests: 'Requests & cautions (optional)', requestsPh: 'e.g. I am pregnant / I have an allergy / firmer please',
      queueNote: 'The person before you is still finishing. This takes about a minute.',
      q2: 'How did you find this place today?',
      q2Lead: 'Pick one. It helps the owner decide where to put their effort.',
      sourceDetail: 'Where did you see it? (optional)', sourceDetailPh: 'e.g. Instagram reel',
      q3: 'To make your next visit easier',
      q3Lead: 'All of this is optional. If you fill it in, the owner can remember you and send birthday and hello messages.',
      name: 'Name (optional)', namePh: 'Name or how to call you',
      contact: 'Contact (optional)', contactPh: 'Phone number or email',
      birthday: 'Birthday (optional)', country: 'Where you live (optional)', month: 'Month', day: 'Day',
      consentVisit: 'I agree that this store may keep what I wrote today. (required)',
      consentGreeting: 'I would like birthday and hello messages. (optional)',
      consentCoupon: 'I would also like a birthday discount coupon. (optional)',
      privacyNote: 'Only this store’s owner sees what you wrote. If you change your mind, tell the store and it will be deleted.',
      needVisitConsent: 'Please tick the consent box — it is the only required item.',
      badContact: 'Please enter a phone number or an email address.',
      sending: 'Sending…',
      doneTitle: 'All set', doneText: 'The owner will check this before you start. After your treatment, tap the button below to leave feedback in a minute.',
      doneCouponTitle: 'About the birthday coupon',
      doneCouponText: 'If your birthday is near, the owner will send you a birthday discount coupon. Show that message or its code at the store.',
      doneNote: 'Bookmark or capture this screen to open it later.',
      feedbackCta: 'Leave feedback after your visit',
      fbEyebrow: 'After your visit', fbTitle: 'How was it today?',
      fbLead: 'Tap one star. 4–5 stars go to Google reviews; 1–3 stars go quietly to the owner only.',
      fbLeadVisit: '', starHint: 'Tapping a star sends it right away.',
      internalLabel: 'What was not good? (optional)', internalPh: 'Only the owner sees this. It is never posted publicly.',
      internalSend: 'Send to the owner',
      reviewTitle: 'Thank you! One more thing', reviewText: 'A short Google review helps other people nearby find this place.',
      reviewBtn: 'Write a Google review', reviewNote: 'You need to be signed in to Google.',
      fbDoneReview: 'The review page is open. Thank you!',
      fbDoneInternal: 'Sent to the owner. Thank you!',
      fbAlready: 'You have already left feedback.',
      fbSaved: 'Sent. Thank you!',
      couponEyebrow: 'Birthday discount coupon', couponTitle: 'Show this screen at the store',
      couponUse: 'Valid', couponUsed: 'Used', couponExpired: 'Expired',
      couponUntil: 'Valid until', couponNote: 'Show this screen at the store. Once the owner marks it used, it cannot be used again.',
      couponNotFound: 'Coupon not found. Please ask the store.',
      storeMissing: 'Store not found', storeMissingText: 'This store has not turned on the KAMF CRM yet. Please ask the store.',
      back: 'Go back', store: 'Store', rating: 'Rating', visitOn: 'Visit',
      footBuilt: 'KAMF CRM · KRSYS Inc.', footHome: 'Find a store', footPrivacy: 'Privacy',
      countryNone: 'Not set', countryKR: 'Korea', countryVN: 'Vietnam', countryJP: 'Japan', countryCN: 'China', countryTW: 'Taiwan', countryUS: 'United States', countryOther: 'Other',
      reqGeneral: 'Requests & cautions (optional)', reqGeneralPh: 'e.g. party of 6 / baby chair needed / parking question',
      srcGoogle: 'Google Maps', srcNaver: 'Naver · Kakao map', srcSns: 'Social media', srcFriend: 'A friend', srcAi: 'AI search', srcWalk: 'Walked past', srcOther: 'Other',
      errNet: 'Connection hiccup. Please try again in a moment.'
    },
    vi: {
      loading: 'Đang tải…', tapNext: 'Tiếp', tapPrev: 'Quay lại', submit: 'Gửi phiếu',
      step1of3: '1 / 3 · Trước khi bắt đầu', step2of3: '2 / 3 · Bạn biết quán từ đâu', step3of3: '3 / 3 · Sinh nhật & lời hỏi thăm (không bắt buộc)',
      q1: 'Hôm nay bạn đau ở đâu?',
      q1General: 'Bạn có điều gì muốn báo trước không?',
      q1Lead: 'Hãy chạm vào vùng khó chịu. Có thể chọn nhiều vùng và chỉnh lực cho từng vùng.',
      q1LeadGeneral: 'Cho quán biết trước để chuẩn bị. Bạn ghi ở dưới nhé.',
      front: 'Mặt trước', back: 'Mặt sau', bmHint: 'Chạm vào một vùng trên hình để chọn.',
      picked: 'Vùng đã chọn', remove: 'Bỏ', level: 'Lực',
      service: 'Gói bạn đặt (không bắt buộc)', servicePh: 'ví dụ: Aroma 60 phút',
      requests: 'Yêu cầu & lưu ý (không bắt buộc)', requestsPh: 'ví dụ: đang mang thai / bị dị ứng / làm mạnh hơn',
      queueNote: 'Khách trước chưa xong. Chỉ mất khoảng một phút.',
      q2: 'Hôm nay bạn biết quán này qua đâu?',
      q2Lead: 'Chọn một mục. Quán dùng để biết nên tập trung vào đâu.',
      sourceDetail: 'Bạn thấy ở đâu? (không bắt buộc)', sourceDetailPh: 'ví dụ: reel Instagram',
      q3: 'Để lần sau bạn thoải mái hơn',
      q3Lead: 'Có thể bỏ trống. Nếu điền, quán sẽ nhớ bạn và gửi lời chúc sinh nhật, lời hỏi thăm.',
      name: 'Tên (không bắt buộc)', namePh: 'Tên hoặc cách gọi',
      contact: 'Liên hệ (không bắt buộc)', contactPh: 'Số điện thoại hoặc email',
      birthday: 'Sinh nhật (không bắt buộc)', country: 'Nơi ở (không bắt buộc)', month: 'Tháng', day: 'Ngày',
      consentVisit: 'Tôi đồng ý để quán lưu nội dung tôi ghi hôm nay. (bắt buộc)',
      consentGreeting: 'Tôi muốn nhận lời chúc sinh nhật và lời hỏi thăm. (không bắt buộc)',
      consentCoupon: 'Tôi cũng muốn nhận mã giảm giá sinh nhật. (không bắt buộc)',
      privacyNote: 'Chỉ chủ quán này thấy nội dung bạn ghi. Nếu đổi ý, hãy nói với quán để xoá.',
      needVisitConsent: 'Vui lòng tích vào ô đồng ý — đây là mục bắt buộc duy nhất.',
      badContact: 'Vui lòng nhập số điện thoại hoặc email.',
      sending: 'Đang gửi…',
      doneTitle: 'Đã gửi', doneText: 'Chủ quán sẽ xem trước khi bắt đầu. Sau khi làm xong, hãy chạm nút dưới đây để đánh giá trong một phút.',
      doneCouponTitle: 'Về mã giảm giá sinh nhật',
      doneCouponText: 'Nếu sinh nhật gần, chủ quán sẽ gửi mã giảm giá sinh nhật. Hãy đưa mã đó cho quán.',
      doneNote: 'Hãy lưu hoặc chụp màn hình này để mở lại sau.',
      feedbackCta: 'Đánh giá sau khi làm',
      fbEyebrow: 'Sau khi làm', fbTitle: 'Hôm nay bạn thấy thế nào?',
      fbLead: 'Chạm một ngôi sao. 4–5 sao sẽ dẫn tới đánh giá Google; 1–3 sao chỉ chủ quán thấy.',
      fbLeadVisit: '', starHint: 'Chạm vào sao là gửi ngay.',
      internalLabel: 'Điều gì chưa hài lòng? (không bắt buộc)', internalPh: 'Chỉ chủ quán thấy. Không đăng công khai.',
      internalSend: 'Gửi cho chủ quán',
      reviewTitle: 'Cảm ơn bạn! Thêm một việc nhỏ', reviewText: 'Một đánh giá ngắn trên Google giúp người quanh đây tìm thấy quán.',
      reviewBtn: 'Viết đánh giá Google', reviewNote: 'Bạn cần đăng nhập Google.',
      fbDoneReview: 'Đã mở trang đánh giá. Cảm ơn bạn!',
      fbDoneInternal: 'Đã gửi cho chủ quán. Cảm ơn bạn!',
      fbAlready: 'Bạn đã gửi đánh giá rồi.',
      fbSaved: 'Đã gửi. Cảm ơn bạn!',
      couponEyebrow: 'Mã giảm giá sinh nhật', couponTitle: 'Đưa màn hình này cho quán',
      couponUse: 'Còn hiệu lực', couponUsed: 'Đã dùng', couponExpired: 'Hết hạn',
      couponUntil: 'Hiệu lực đến', couponNote: 'Đưa màn hình này cho quán. Sau khi quán đánh dấu đã dùng, mã không dùng lại được.',
      couponNotFound: 'Không tìm thấy mã. Vui lòng hỏi quán.',
      storeMissing: 'Không tìm thấy quán', storeMissingText: 'Quán này chưa bật KAMF CRM. Vui lòng hỏi quán.',
      back: 'Quay lại', store: 'Quán', rating: 'Đánh giá', visitOn: 'Ngày đến',
      footBuilt: 'KAMF CRM · KRSYS Inc.', footHome: 'Tìm quán', footPrivacy: 'Quyền riêng tư',
      countryNone: 'Không chọn', countryKR: 'Hàn Quốc', countryVN: 'Việt Nam', countryJP: 'Nhật Bản', countryCN: 'Trung Quốc', countryTW: 'Đài Loan', countryUS: 'Hoa Kỳ', countryOther: 'Khác',
      reqGeneral: 'Yêu cầu & lưu ý (không bắt buộc)', reqGeneralPh: 'ví dụ: nhóm 6 người / cần ghế em bé / hỏi chỗ đỗ xe',
      srcGoogle: 'Google Maps', srcNaver: 'Naver · Kakao', srcSns: 'Mạng xã hội', srcFriend: 'Bạn giới thiệu', srcAi: 'Tìm kiếm AI', srcWalk: 'Đi ngang qua', srcOther: 'Khác',
      errNet: 'Kết nối gián đoạn. Vui lòng thử lại.'
    },
    ja: {
      loading: '読み込み中…', tapNext: '次へ', tapPrev: '戻る', submit: '問診を送る',
      step1of3: '1 / 3 · 施術前の問診', step2of3: '2 / 3 · 来店のきっかけ', step3of3: '3 / 3 · 誕生日とご挨拶（任意）',
      q1: '今日はどこがつらいですか？',
      q1General: '事前にお伝えいただきたいことはありますか？',
      q1Lead: 'つらい部位を押してください。複数選べて、部位ごとに強さを決められます。',
      q1LeadGeneral: '事前にお知らせいただければ準備します。下にご記入ください。',
      front: '前面', back: '背面', bmHint: '人体図の部位を押すと選択できます。',
      picked: '選択した部位', remove: '外す', level: '強さ',
      service: 'ご予約のコース（任意）', servicePh: '例）アロマ60分',
      requests: 'ご要望・注意事項（任意）', requestsPh: '例）妊娠中です／アレルギーがあります／強めでお願いします',
      queueNote: '前のお客様がまだ施術中です。その間に1分で終わります。',
      q2: '今日このお店をどこで知りましたか？',
      q2Lead: '1つだけ選んでください。お店が力を入れる場所を決めるのに使います。',
      sourceDetail: 'どこで見ましたか？（任意）', sourceDetailPh: '例）Instagramのリール',
      q3: '次回もっと楽にご案内するために',
      q3Lead: '空欄でも大丈夫です。ご記入いただければ、オーナーがお客様を覚えて誕生日やご挨拶をお送りします。',
      name: 'お名前（任意）', namePh: 'お名前・呼び方',
      contact: 'ご連絡先（任意）', contactPh: '電話番号またはメール',
      birthday: '誕生日（任意）', country: 'お住まい（任意）', month: '月', day: '日',
      consentVisit: '本日記入した内容をお店が保管することに同意します。（必須）',
      consentGreeting: '誕生日のお祝いとご挨拶を受け取ります。（任意）',
      consentCoupon: '誕生日割引クーポンも受け取ります。（任意）',
      privacyNote: '記入内容はこのお店のオーナーだけが見ます。気が変わったらお店に伝えれば削除できます。',
      needVisitConsent: '保管への同意にチェックしてください。必須はこの1つだけです。',
      badContact: '電話番号かメールアドレスの形式でご記入ください。',
      sending: '送信中…',
      doneTitle: '受け付けました', doneText: 'オーナーが事前に確認して準備します。施術が終わったら下のボタンから1分で感想を送れます。',
      doneCouponTitle: '誕生日クーポンについて',
      doneCouponText: '誕生日が近いと、オーナーから誕生日割引クーポンが届きます。届いたコードをお店でご提示ください。',
      doneNote: 'この画面をブックマークかスクリーンショットしておくと後ですぐ開けます。',
      feedbackCta: '施術後の感想を送る',
      fbEyebrow: '施術後の感想', fbTitle: '今日はいかがでしたか？',
      fbLead: '星を1つ押してください。4〜5はGoogleクチコミへ、1〜3はオーナーだけに静かに届きます。',
      fbLeadVisit: '', starHint: '星を押すとすぐ送信されます。',
      internalLabel: 'どんな点が残念でしたか？（任意）', internalPh: 'オーナーだけが見ます。公開クチコミにはなりません。',
      internalSend: 'オーナーに送る',
      reviewTitle: 'ありがとうございます！もう1つだけ', reviewText: 'Googleクチコミに今日の感想を書いていただけると、近くの方がお店を見つけやすくなります。',
      reviewBtn: 'Googleクチコミを書く', reviewNote: 'Googleにログインしている必要があります。',
      fbDoneReview: 'クチコミ画面を開きました。ありがとうございます！',
      fbDoneInternal: 'オーナーに送りました。ありがとうございます！',
      fbAlready: 'すでに感想を送信済みです。',
      fbSaved: '送信しました。ありがとうございます！',
      couponEyebrow: '誕生日割引クーポン', couponTitle: 'この画面をお店でご提示ください',
      couponUse: '利用できます', couponUsed: '使用済み', couponExpired: '期限切れ',
      couponUntil: '有効期限', couponNote: 'この画面をお店でご提示ください。使用済みになると再利用できません。',
      couponNotFound: 'クーポンが見つかりません。お店にお問い合わせください。',
      storeMissing: '店舗が見つかりません', storeMissingText: 'この店舗はまだKAMF CRMを有効にしていません。お店にお問い合わせください。',
      back: '戻る', store: '店舗', rating: '評価', visitOn: '来店日',
      footBuilt: 'KAMF CRM · KRSYS Inc.', footHome: '店舗を探す', footPrivacy: 'プライバシー',
      countryNone: '選択しない', countryKR: '韓国', countryVN: 'ベトナム', countryJP: '日本', countryCN: '中国', countryTW: '台湾', countryUS: 'アメリカ', countryOther: 'その他',
      reqGeneral: 'ご要望・注意事項（任意）', reqGeneralPh: '例）6名の団体／ベビーチェア希望／駐車場について',
      srcGoogle: 'Googleマップ', srcNaver: 'Naver・カカオ地図', srcSns: 'SNS（インスタ・TikTok）', srcFriend: '知人の紹介', srcAi: 'AI検索', srcWalk: '通りがかり', srcOther: 'その他',
      errNet: '接続が一時的に不安定です。少し後でもう一度お試しください。'
    },
    zh: {
      loading: '載入中…', tapNext: '下一步', tapPrev: '上一步', submit: '送出問卷',
      step1of3: '1 / 3 · 服務前問卷', step2of3: '2 / 3 · 從哪裡知道', step3of3: '3 / 3 · 生日與問候（選填）',
      q1: '今天哪裡不舒服？',
      q1General: '有什麼需要事先告訴我們的嗎？',
      q1Lead: '請點選不舒服的部位。可以選多個，並分別設定力道。',
      q1LeadGeneral: '先告訴我們，我們會準備好。請在下方填寫。',
      front: '正面', back: '背面', bmHint: '點選人體圖上的部位即可選擇。',
      picked: '已選部位', remove: '移除', level: '力道',
      service: '預約的課程（選填）', servicePh: '例如：香氛 60 分鐘',
      requests: '需求與注意事項（選填）', requestsPh: '例如：懷孕中／有過敏／請大力一點',
      queueNote: '前一位客人還在進行，這段時間約 1 分鐘就能完成。',
      q2: '今天從哪裡知道這家店？',
      q2Lead: '請選一個。這會用來決定老闆要把力氣放在哪裡。',
      sourceDetail: '在哪裡看到的？（選填）', sourceDetailPh: '例如：Instagram 短片',
      q3: '為了讓下次更舒服',
      q3Lead: '全部可以不填。填了，老闆就能記得您，並送上生日與問候。',
      name: '姓名（選填）', namePh: '姓名或稱呼',
      contact: '聯絡方式（選填）', contactPh: '電話或 Email',
      birthday: '生日（選填）', country: '居住地（選填）', month: '月', day: '日',
      consentVisit: '我同意本店保存我今天填寫的內容。（必填）',
      consentGreeting: '我願意收到生日祝福與問候。（選填）',
      consentCoupon: '我也願意收到生日折扣券。（選填）',
      privacyNote: '只有這家店的老闆看得到您填的內容。若改變心意，告訴店家即可刪除。',
      needVisitConsent: '請勾選保存同意，這是唯一必填項。',
      badContact: '請填寫電話號碼或 Email 格式。',
      sending: '送出中…',
      doneTitle: '已送出', doneText: '老闆會先確認並準備。服務結束後，請按下方按鈕，用一分鐘留下滿意度。',
      doneCouponTitle: '關於生日折扣券',
      doneCouponText: '生日接近時，老闆會送上生日折扣券。收到後請在店裡出示。',
      doneNote: '可以將此畫面加入書籤或截圖，之後就能快速打開。',
      feedbackCta: '服務後留下滿意度',
      fbEyebrow: '服務後滿意度', fbTitle: '今天覺得如何？',
      fbLead: '按一顆星即可。4～5 星會引導到 Google 評論；1～3 星只會安靜地傳給老闆。',
      fbLeadVisit: '', starHint: '按下星星就會立即送出。',
      internalLabel: '哪裡覺得不夠好？（選填）', internalPh: '只有老闆看得到，不會公開。',
      internalSend: '傳給老闆',
      reviewTitle: '謝謝您！還有一件事', reviewText: '在 Google 留下簡短評論，能幫助附近的人找到這家店。',
      reviewBtn: '寫 Google 評論', reviewNote: '需要先登入 Google。',
      fbDoneReview: '已開啟評論頁面。謝謝您！',
      fbDoneInternal: '已傳給老闆。謝謝您！',
      fbAlready: '您已經留下滿意度了。',
      fbSaved: '已送出。謝謝您！',
      couponEyebrow: '生日折扣券', couponTitle: '請在店裡出示這個畫面',
      couponUse: '可使用', couponUsed: '已使用', couponExpired: '已過期',
      couponUntil: '有效期限', couponNote: '請在店裡出示這個畫面。老闆標記使用後就不能再次使用。',
      couponNotFound: '找不到優惠券，請洽店家。',
      storeMissing: '找不到店家', storeMissingText: '這家店尚未啟用 KAMF CRM，請洽店家。',
      back: '返回', store: '店家', rating: '滿意度', visitOn: '到店日',
      footBuilt: 'KAMF CRM · KRSYS Inc.', footHome: '找店家', footPrivacy: '隱私',
      countryNone: '不選', countryKR: '韓國', countryVN: '越南', countryJP: '日本', countryCN: '中國', countryTW: '台灣', countryUS: '美國', countryOther: '其他',
      reqGeneral: '需求與注意事項（選填）', reqGeneralPh: '例如：6 人同行／需要兒童椅／詢問停車',
      srcGoogle: 'Google 地圖', srcNaver: 'Naver、Kakao 地圖', srcSns: '社群媒體', srcFriend: '朋友介紹', srcAi: 'AI 搜尋', srcWalk: '路過', srcOther: '其他',
      errNet: '連線暫時不穩，請稍後再試。'
    }
  };

  /* 신체 부위 이름 — [ko, en, vi, ja, zh] */
  var PARTS = {
    head: ['머리', 'Head', 'Đầu', '頭', '頭'],
    face: ['얼굴', 'Face', 'Mặt', '顔', '臉'],
    neck: ['목 앞', 'Front of neck', 'Cổ trước', '首の前', '前頸'],
    neck_back: ['목 뒤', 'Back of neck', 'Cổ sau', '首の後ろ', '後頸'],
    shoulder_l: ['어깨 (왼)', 'Shoulder (L)', 'Vai (trái)', '肩（左）', '肩（左）'],
    shoulder_r: ['어깨 (오른)', 'Shoulder (R)', 'Vai (phải)', '肩（右）', '肩（右）'],
    chest: ['가슴', 'Chest', 'Ngực', '胸', '胸'],
    abdomen: ['배', 'Abdomen', 'Bụng', 'お腹', '腹部'],
    upper_back: ['등 위쪽', 'Upper back', 'Lưng trên', '背中上部', '上背'],
    mid_back: ['등 가운데', 'Mid back', 'Lưng giữa', '背中中部', '中背'],
    lower_back: ['허리', 'Lower back', 'Thắt lưng', '腰', '腰部'],
    hip_l: ['엉덩이 (왼)', 'Hip (L)', 'Mông (trái)', '腰まわり（左）', '臀部（左）'],
    hip_r: ['엉덩이 (오른)', 'Hip (R)', 'Mông (phải)', '腰まわり（右）', '臀部（右）'],
    arm_l: ['팔 (왼)', 'Arm (L)', 'Tay (trái)', '腕（左）', '手臂（左）'],
    arm_r: ['팔 (오른)', 'Arm (R)', 'Tay (phải)', '腕（右）', '手臂（右）'],
    arm_l_back: ['팔 뒤 (왼)', 'Arm back (L)', 'Tay sau (trái)', '腕の後ろ（左）', '手臂後側（左）'],
    arm_r_back: ['팔 뒤 (오른)', 'Arm back (R)', 'Tay sau (phải)', '腕の後ろ（右）', '手臂後側（右）'],
    hand_l: ['손 (왼)', 'Hand (L)', 'Bàn tay (trái)', '手（左）', '手（左）'],
    hand_r: ['손 (오른)', 'Hand (R)', 'Bàn tay (phải)', '手（右）', '手（右）'],
    thigh_l: ['허벅지 (왼)', 'Thigh (L)', 'Đùi (trái)', '太もも（左）', '大腿（左）'],
    thigh_r: ['허벅지 (오른)', 'Thigh (R)', 'Đùi (phải)', '太もも（右）', '大腿（右）'],
    thigh_l_back: ['허벅지 뒤 (왼)', 'Back thigh (L)', 'Đùi sau (trái)', '太もも裏（左）', '大腿後側（左）'],
    thigh_r_back: ['허벅지 뒤 (오른)', 'Back thigh (R)', 'Đùi sau (phải)', '太もも裏（右）', '大腿後側（右）'],
    knee_l: ['무릎 (왼)', 'Knee (L)', 'Đầu gối (trái)', '膝（左）', '膝（左）'],
    knee_r: ['무릎 (오른)', 'Knee (R)', 'Đầu gối (phải)', '膝（右）', '膝（右）'],
    shin_l: ['정강이 (왼)', 'Shin (L)', 'Ống quyết (trái)', 'すね（左）', '小腿前側（左）'],
    shin_r: ['정강이 (오른)', 'Shin (R)', 'Ống quyết (phải)', 'すね（右）', '小腿前側（右）'],
    calf_l: ['종아리 (왼)', 'Calf (L)', 'Bắp chân (trái)', 'ふくらはぎ（左）', '小腿（左）'],
    calf_r: ['종아리 (오른)', 'Calf (R)', 'Bắp chân (phải)', 'ふくらはぎ（右）', '小腿（右）'],
    foot_l: ['발 (왼)', 'Foot (L)', 'Bàn chân (trái)', '足（左）', '腳（左）'],
    foot_r: ['발 (오른)', 'Foot (R)', 'Bàn chân (phải)', '足（右）', '腳（右）'],
    foot_l_back: ['발 뒤 (왼)', 'Heel (L)', 'Gót chân (trái)', 'かかと（左）', '腳跟（左）'],
    foot_r_back: ['발 뒤 (오른)', 'Heel (R)', 'Gót chân (phải)', 'かかと（右）', '腳跟（右）']
  };

  var SOURCES = [
    { id: 'google_map', ico: '📍', label: 'srcGoogle' },
    { id: 'naver_map', ico: '🗺️', label: 'srcNaver' },
    { id: 'sns', ico: '📱', label: 'srcSns' },
    { id: 'friend', ico: '🤝', label: 'srcFriend' },
    { id: 'ai_search', ico: '🤖', label: 'srcAi' },
    { id: 'walkin', ico: '🚶', label: 'srcWalk' },
    { id: 'other', ico: '➕', label: 'srcOther' }
  ];

  var PART_ORDER = ['ko', 'en', 'vi', 'ja', 'zh'];

  var state = {
    lang: 'ko',
    storeKey: (qs('store') || '').toLowerCase(),
    store: null,
    kind: 'spa',
    step: 1,
    side: 'front',
    parts: { front: {}, back: {} },
    source: '',
    sourceDetail: '',
    visitToken: qs('visit'),
    couponCode: qs('coupon'),
    mode: 'checkin',
    rating: 0,
    busy: false
  };

  function t(key) {
    var dict = S[state.lang] || S.ko;
    var v = dict[key];
    return v == null ? (S.ko[key] != null ? S.ko[key] : key) : v;
  }
  function partName(id) {
    var arr = PARTS[id];
    if (!arr) return id;
    var i = PART_ORDER.indexOf(state.lang);
    return arr[i >= 0 ? i : 0];
  }

  /* ---------------- 언어 ---------------- */
  function initLangs() {
    var saved = null;
    try { saved = localStorage.getItem(LS_LANG); } catch (e) {}
    var fromUrl = qs('lang');
    var nav = (navigator.language || 'ko');
    state.lang = pickLang(fromUrl || saved || nav);
  }

  function applyLang(l) {
    state.lang = pickLang(l);
    try { localStorage.setItem(LS_LANG, state.lang); } catch (e) {}
    document.documentElement.lang = state.lang === 'zh' ? 'zh-Hant' : state.lang;
    try {
      var u = new URL(location.href);
      if (state.lang === 'ko') u.searchParams.delete('lang'); else u.searchParams.set('lang', state.lang);
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (n) {
      var k = n.getAttribute('data-i18n');
      var v = S[state.lang] && S[state.lang][k];
      if (v != null) n.textContent = v;
    });
    paintStaticLabels();
    $$('.kc-langs button').forEach(function (b) {
      var on = b.getAttribute('data-lang') === state.lang;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (state.store) paintStoreLine();
    paintFigure();
    paintPicked();
    paintSources();
    paintCountryOptions();
    if (state.mode === 'feedback' && state.feedbackStore) paintFeedbackHead();
    if (state.mode === 'coupon' && state.coupon) paintCoupon();
    document.title = state.store ? state.store.name + ' · ' + t('step1of3').split('·').pop().trim() : 'KAMF · ' + t('submit');
  }

  function paintStaticLabels() {
    var map = {
      kcStepper: 'step1of3', kcStepper2: 'step2of3', kcStepper3: 'step3of3',
      kcStep1Title: state.kind === 'spa' || state.kind === 'beauty' ? 'q1' : 'q1General',
      kcStep1Lead: state.kind === 'spa' || state.kind === 'beauty' ? 'q1Lead' : 'q1LeadGeneral',
      kcTabFront: 'front', kcTabBack: 'back', kcBmHint: 'bmHint', kcPickedTitle: 'picked',
      kcServiceLabel: 'service', kcRequestLabel: 'requests',
      kcStep2Title: 'q2', kcStep2Lead: 'q2Lead', kcSourceDetailLabel: 'sourceDetail',
      kcStep3Title: 'q3', kcStep3Lead: 'q3Lead', kcNameLabel: 'name', kcContactLabel: 'contact',
      kcBirthdayLabel: 'birthday', kcCountryLabel: 'country',
      kcConsentVisitLabel: 'consentVisit', kcConsentGreetingLabel: 'consentGreeting', kcConsentCouponLabel: 'consentCoupon',
      kcPrivacyNote: 'privacyNote', kcDoneTitle: 'doneTitle', kcDoneText: 'doneText',
      kcDoneCouponTitle: 'doneCouponTitle', kcDoneCouponText: 'doneCouponText', kcDoneNote: 'doneNote',
      kcFeedbackLink: 'feedbackCta', kcFeedbackEyebrow: 'fbEyebrow', kcFeedbackTitle: 'fbTitle',
      kcInternalLabel: 'internalLabel', kcInternalSend: 'internalSend', kcReviewTitle: 'reviewTitle',
      kcReviewText: 'reviewText', kcReviewBtn: 'reviewBtn', kcReviewNote: 'reviewNote',
      kcCouponEyebrow: 'couponEyebrow', kcCouponTitle: 'couponTitle', kcCouponNote: 'couponNote',
      kcFootBuilt: 'footBuilt', kcFootHome: 'footHome', kcFootPrivacy: 'footPrivacy',
      kcNext1: 'tapNext', kcNext2: 'tapNext', kcBack2: 'tapPrev', kcBack3: 'tapPrev', kcSubmit: 'submit',
      kcStarHint: 'starHint', kcLoading: 'loading', kcQueueNote: 'queueNote',
      kcErrorTitle: 'storeMissing', kcErrorBack: 'back'
    };
    Object.keys(map).forEach(function (id) {
      var n = document.getElementById(id);
      if (n && S[state.lang][map[id]] != null) n.textContent = S[state.lang][map[id]];
    });
    var svc = document.getElementById('kcService');
    if (svc) svc.placeholder = t('servicePh');
    var req = document.getElementById('kcRequests');
    if (req) req.placeholder = state.kind === 'spa' || state.kind === 'beauty' ? t('requestsPh') : t('reqGeneralPh');
    var sd = document.getElementById('kcSourceDetail');
    if (sd) sd.placeholder = t('sourceDetailPh');
    var nm = document.getElementById('kcName');
    if (nm) nm.placeholder = t('namePh');
    var ct = document.getElementById('kcContact');
    if (ct) ct.placeholder = t('contactPh');
    var it = document.getElementById('kcInternalText');
    if (it) it.placeholder = t('internalPh');
    var bs = document.getElementById('kcErrorBack');
    if (bs) bs.textContent = t('back');
  }

  /* ---------------- 인체 그림 ---------------- */
  /* 인체 실루엣 — 그림의 형태(클릭 대상 아님). 부위 핫스팟은 FIGURE. */
  var SILHOUETTE = {
    front: [
      { tag: 'ellipse', cx: 100, cy: 24, rx: 17, ry: 19 },
      { tag: 'rect', x: 91, y: 38, w: 18, h: 14, rx: 6 },
      { tag: 'rect', x: 74, y: 50, w: 52, h: 78, rx: 22 },
      { tag: 'ellipse', cx: 74, cy: 58, rx: 11, ry: 11 },
      { tag: 'ellipse', cx: 126, cy: 58, rx: 11, ry: 11 },
      { tag: 'rect', x: 52, y: 62, w: 15, h: 82, rx: 7 },
      { tag: 'rect', x: 133, y: 62, w: 15, h: 82, rx: 7 },
      { tag: 'ellipse', cx: 59.5, cy: 150, rx: 8, ry: 10 },
      { tag: 'ellipse', cx: 140.5, cy: 150, rx: 8, ry: 10 },
      { tag: 'rect', x: 78, y: 116, w: 44, h: 26, rx: 12 },
      { tag: 'rect', x: 82, y: 128, w: 17, h: 62, rx: 8 },
      { tag: 'rect', x: 101, y: 128, w: 17, h: 62, rx: 8 },
      { tag: 'rect', x: 83, y: 194, w: 15, h: 60, rx: 7 },
      { tag: 'rect', x: 102, y: 194, w: 15, h: 60, rx: 7 },
      { tag: 'ellipse', cx: 90.5, cy: 258, rx: 10, ry: 7 },
      { tag: 'ellipse', cx: 109.5, cy: 258, rx: 10, ry: 7 }
    ],
    back: [
      { tag: 'ellipse', cx: 100, cy: 24, rx: 17, ry: 19 },
      { tag: 'rect', x: 91, y: 38, w: 18, h: 14, rx: 6 },
      { tag: 'rect', x: 74, y: 50, w: 52, h: 78, rx: 22 },
      { tag: 'ellipse', cx: 74, cy: 58, rx: 11, ry: 11 },
      { tag: 'ellipse', cx: 126, cy: 58, rx: 11, ry: 11 },
      { tag: 'rect', x: 52, y: 62, w: 15, h: 82, rx: 7 },
      { tag: 'rect', x: 133, y: 62, w: 15, h: 82, rx: 7 },
      { tag: 'ellipse', cx: 59.5, cy: 150, rx: 8, ry: 10 },
      { tag: 'ellipse', cx: 140.5, cy: 150, rx: 8, ry: 10 },
      { tag: 'rect', x: 78, y: 116, w: 44, h: 26, rx: 12 },
      { tag: 'rect', x: 82, y: 128, w: 17, h: 62, rx: 8 },
      { tag: 'rect', x: 101, y: 128, w: 17, h: 62, rx: 8 },
      { tag: 'rect', x: 83, y: 194, w: 15, h: 60, rx: 7 },
      { tag: 'rect', x: 102, y: 194, w: 15, h: 60, rx: 7 },
      { tag: 'ellipse', cx: 90.5, cy: 258, rx: 10, ry: 7 },
      { tag: 'ellipse', cx: 109.5, cy: 258, rx: 10, ry: 7 }
    ]
  };

  /* 클릭 부위(핫스팟) — 실루엣 위에 얹는다. 중심이 겹치지 않게 배치. */
  var FIGURE = {
    front: [
      { id: 'chest', tag: 'rect', x: 76, y: 52, w: 48, h: 32, rx: 14 },
      { id: 'abdomen', tag: 'rect', x: 78, y: 86, w: 44, h: 30, rx: 12 },
      { id: 'shoulder_l', tag: 'rect', x: 66, y: 46, w: 18, h: 18, rx: 9 },
      { id: 'shoulder_r', tag: 'rect', x: 116, y: 46, w: 18, h: 18, rx: 9 },
      { id: 'arm_l', tag: 'rect', x: 52, y: 66, w: 15, h: 74, rx: 7 },
      { id: 'arm_r', tag: 'rect', x: 133, y: 66, w: 15, h: 74, rx: 7 },
      { id: 'hand_l', tag: 'ellipse', cx: 59.5, cy: 150, rx: 8, ry: 10 },
      { id: 'hand_r', tag: 'ellipse', cx: 140.5, cy: 150, rx: 8, ry: 10 },
      { id: 'thigh_l', tag: 'rect', x: 82, y: 128, w: 17, h: 60, rx: 8 },
      { id: 'thigh_r', tag: 'rect', x: 101, y: 128, w: 17, h: 60, rx: 8 },
      { id: 'knee_l', tag: 'ellipse', cx: 90.5, cy: 193, rx: 9, ry: 8 },
      { id: 'knee_r', tag: 'ellipse', cx: 109.5, cy: 193, rx: 9, ry: 8 },
      { id: 'shin_l', tag: 'rect', x: 83, y: 198, w: 15, h: 54, rx: 7 },
      { id: 'shin_r', tag: 'rect', x: 102, y: 198, w: 15, h: 54, rx: 7 },
      { id: 'foot_l', tag: 'ellipse', cx: 90.5, cy: 256, rx: 10, ry: 7 },
      { id: 'foot_r', tag: 'ellipse', cx: 109.5, cy: 256, rx: 10, ry: 7 },
      { id: 'neck', tag: 'rect', x: 90, y: 36, w: 20, h: 12, rx: 5 },
      { id: 'head', tag: 'ellipse', cx: 100, cy: 24, rx: 17, ry: 19 }
    ],
    back: [
      { id: 'upper_back', tag: 'rect', x: 76, y: 50, w: 48, h: 26, rx: 12 },
      { id: 'mid_back', tag: 'rect', x: 78, y: 78, w: 44, h: 22, rx: 11 },
      { id: 'lower_back', tag: 'rect', x: 78, y: 102, w: 44, h: 20, rx: 10 },
      { id: 'shoulder_l_back', tag: 'rect', x: 66, y: 46, w: 18, h: 18, rx: 9 },
      { id: 'shoulder_r_back', tag: 'rect', x: 116, y: 46, w: 18, h: 18, rx: 9 },
      { id: 'arm_l_back', tag: 'rect', x: 52, y: 66, w: 15, h: 74, rx: 7 },
      { id: 'arm_r_back', tag: 'rect', x: 133, y: 66, w: 15, h: 74, rx: 7 },
      { id: 'hip_l', tag: 'rect', x: 80, y: 124, w: 18, h: 20, rx: 9 },
      { id: 'hip_r', tag: 'rect', x: 102, y: 124, w: 18, h: 20, rx: 9 },
      { id: 'thigh_l_back', tag: 'rect', x: 82, y: 146, w: 17, h: 44, rx: 8 },
      { id: 'thigh_r_back', tag: 'rect', x: 101, y: 146, w: 17, h: 44, rx: 8 },
      { id: 'calf_l', tag: 'rect', x: 83, y: 192, w: 15, h: 60, rx: 7 },
      { id: 'calf_r', tag: 'rect', x: 102, y: 192, w: 15, h: 60, rx: 7 },
      { id: 'foot_l_back', tag: 'ellipse', cx: 90.5, cy: 254, rx: 10, ry: 7 },
      { id: 'foot_r_back', tag: 'ellipse', cx: 109.5, cy: 254, rx: 10, ry: 7 },
      { id: 'neck_back', tag: 'rect', x: 90, y: 36, w: 20, h: 12, rx: 5 },
      { id: 'head_back', tag: 'ellipse', cx: 100, cy: 24, rx: 17, ry: 19 }
    ]
  };

  // 신체 부위 id → 그림 위의 부위 id (back 전용 이름 정리)
  var PART_TO_SHAPE = {
    head: 'head', face: 'head', neck: 'neck',
    head_back: 'head_back', neck_back: 'neck_back'
  };

  function paintFigure() {
    var g = document.getElementById('kcFigureBody');
    if (!g) return;
    var shapes = FIGURE[state.side] || FIGURE.front;
    var sil = SILHOUETTE[state.side] || SILHOUETTE.front;
    var picked = state.parts[state.side] || {};
    var order = Object.keys(picked);
    var out = '';

    // ① 실루엣 — 몸의 형태
    out += '<g aria-hidden="true">';
    sil.forEach(function (s) {
      var common = ' fill="#E1EEEA"';
      if (s.tag === 'ellipse') {
        out += '<ellipse cx="' + s.cx + '" cy="' + s.cy + '" rx="' + s.rx + '" ry="' + s.ry + '"' + common + '/>';
      } else {
        out += '<rect x="' + s.x + '" y="' + s.y + '" width="' + s.w + '" height="' + s.h + '" rx="' + s.rx + '"' + common + '/>';
      }
    });
    out += '</g>';

    // ② 클릭 부위 — 실루엣 위의 반투명 핫스팟
    for (var i = 0; i < shapes.length; i += 1) {
      var s = shapes[i];
      var on = Object.prototype.hasOwnProperty.call(picked, s.id);
      var common = ' class="kc-part' + (on ? ' sel' : '') + '" data-part="' + s.id + '" tabindex="0" role="button" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(partName(s.id)) + '" fill="' + (on ? 'rgba(18,120,108,0.82)' : 'rgba(18,120,108,0.07)') + '" stroke="' + (on ? '#0B4A43' : 'rgba(18,120,108,0.16)') + '" stroke-width="' + (on ? '1.4' : '1') + '" stroke-linejoin="round"';
      if (s.tag === 'ellipse') {
        out += '<ellipse cx="' + s.cx + '" cy="' + s.cy + '" rx="' + s.rx + '" ry="' + s.ry + '"' + common + '/>';
      } else {
        out += '<rect x="' + s.x + '" y="' + s.y + '" width="' + s.w + '" height="' + s.h + '" rx="' + s.rx + '"' + common + '/>';
      }
      if (on) {
        var idx = order.indexOf(s.id) + 1;
        out += '<text class="kc-bm-badge" x="' + shapeCx(s) + '" y="' + (shapeCy(s) + 3.6) + '" text-anchor="middle">' + idx + '</text>';
      }
    }
    g.innerHTML = out;
    $$('#kcFigureBody .kc-part').forEach(function (node) {
      node.addEventListener('click', function () { togglePart(node.getAttribute('data-part')); });
      node.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); togglePart(node.getAttribute('data-part')); }
      });
    });
  }

  function shapeCx(s) { return s.tag === 'ellipse' ? s.cx : s.x + s.w / 2; }
  function shapeCy(s) { return s.tag === 'ellipse' ? s.cy : s.y + s.h / 2; }

  function togglePart(id) {
    var bucket = state.parts[state.side];
    if (Object.prototype.hasOwnProperty.call(bucket, id)) delete bucket[id];
    else bucket[id] = 3;
    paintFigure();
    paintPicked();
  }

  function paintPicked() {
    var wrap = document.getElementById('kcPicked');
    var list = document.getElementById('kcPickedList');
    if (!wrap || !list) return;
    var items = [];
    ['front', 'back'].forEach(function (side) {
      Object.keys(state.parts[side]).forEach(function (id) {
        items.push({ side: side, id: id, intensity: state.parts[side][id] });
      });
    });
    if (!items.length) { wrap.hidden = true; list.innerHTML = ''; return; }
    wrap.hidden = false;
    list.innerHTML = '';
    items.forEach(function (it) {
      var li = el('li');
      var name = el('span', 'kc-pname', partName(it.id) + (state.lang === 'ko' ? (it.side === 'back' ? ' · 뒷면' : '') : ' · ' + t(it.side === 'back' ? 'back' : 'front')));
      li.appendChild(name);
      var lvl = el('div', 'kc-lvl');
      lvl.setAttribute('role', 'group');
      lvl.setAttribute('aria-label', t('level'));
      for (var i = 1; i <= 5; i += 1) {
        (function (n) {
          var b = el('button', it.intensity === n ? 'on' : '', String(n));
          b.type = 'button';
          b.setAttribute('aria-label', t('level') + ' ' + n);
          b.addEventListener('click', function () {
            state.parts[it.side][it.id] = n;
            paintPicked();
          });
          lvl.appendChild(b);
        })(i);
      }
      li.appendChild(lvl);
      var x = el('button', 'kc-px', '✕');
      x.type = 'button';
      x.setAttribute('aria-label', t('remove') + ' ' + partName(it.id));
      x.addEventListener('click', function () {
        delete state.parts[it.side][it.id];
        paintFigure();
        paintPicked();
      });
      li.appendChild(x);
      list.appendChild(li);
    });
  }

  function paintSources() {
    var host = document.getElementById('kcSources');
    if (!host) return;
    host.innerHTML = '';
    SOURCES.forEach(function (s) {
      var b = el('button', state.source === s.id ? 'on' : '');
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', state.source === s.id ? 'true' : 'false');
      b.innerHTML = '<span class="kc-src-ico" aria-hidden="true">' + s.ico + '</span><span>' + esc(t(s.label)) + '</span>';
      b.addEventListener('click', function () {
        state.source = s.id;
        paintSources();
        var det = document.getElementById('kcSourceDetailField');
        if (det) det.hidden = !(s.id === 'sns' || s.id === 'other' || s.id === 'naver_map');
      });
      host.appendChild(b);
    });
  }

  function paintCountryOptions() {
    var sel = document.getElementById('kcCountry');
    if (!sel) return;
    var cur = sel.value;
    var opts = [
      ['', t('countryNone')], ['KR', t('countryKR')], ['VN', t('countryVN')], ['JP', t('countryJP')],
      ['CN', t('countryCN')], ['TW', t('countryTW')], ['US', t('countryUS')], ['OTHER', t('countryOther')]
    ];
    sel.innerHTML = opts.map(function (o) {
      return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>';
    }).join('');
    sel.value = cur || '';
    var m = document.getElementById('kcBirthMonth');
    var d = document.getElementById('kcBirthDay');
    if (m && !m.options.length) {
      var mo = '<option value="">' + esc(t('month')) + '</option>';
      for (var i = 1; i <= 12; i += 1) mo += '<option value="' + String(i).padStart(2, '0') + '">' + i + (state.lang === 'ko' || state.lang === 'ja' || state.lang === 'zh' ? '월' : '') + '</option>';
      m.innerHTML = mo;
      var dd = '<option value="">' + esc(t('day')) + '</option>';
      for (var j = 1; j <= 31; j += 1) dd += '<option value="' + String(j).padStart(2, '0') + '">' + j + (state.lang === 'ko' || state.lang === 'ja' || state.lang === 'zh' ? '일' : '') + '</option>';
      d.innerHTML = dd;
    } else if (m) {
      m.options[0].textContent = t('month');
      d.options[0].textContent = t('day');
    }
  }

  /* ---------------- 화면 전환 ---------------- */
  function showStep(n) {
    state.step = n;
    var loading = document.getElementById('kcLoading');
    if (loading) loading.hidden = true;
    ['1', '2', '3'].forEach(function (k) {
      var s = document.getElementById('kcStep' + k);
      if (s) s.hidden = String(n) !== k;
    });
    document.getElementById('kcDone').hidden = true;
    document.getElementById('kcFeedback').hidden = true;
    document.getElementById('kcCoupon').hidden = true;
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  function showSection(id) {
    ['kcStep1', 'kcStep2', 'kcStep3', 'kcDone', 'kcFeedback', 'kcCoupon', 'kcError', 'kcLoading'].forEach(function (k) {
      var n = document.getElementById(k);
      if (n) n.hidden = (k !== id);
    });
    if (id !== 'kcLoading') window.scrollTo(0, 0);
  }

  /* ---------------- API ---------------- */
  function api(path, opts) {
    var o = opts || {};
    var headers = { 'content-type': 'application/json' };
    return fetch(API + path, {
      method: o.method || 'GET',
      headers: headers,
      body: o.body ? JSON.stringify(o.body) : undefined,
      cache: 'no-store'
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { status: res.status, data: data };
      });
    });
  }

  /* ---------------- 매장 카드 ---------------- */
  function paintStoreLine() {
    var line = document.getElementById('kcStoreLine');
    var name = document.getElementById('kcStoreName');
    var meta = document.getElementById('kcStoreMeta');
    if (!line || !state.store) return;
    line.hidden = false;
    name.textContent = state.store.name || state.storeKey;
    var bits = [];
    if (state.store.city) bits.push(state.store.city);
    if (state.store.kind) bits.push(kindLabel(state.store.kind));
    meta.textContent = bits.join(' · ');
  }

  function kindLabel(kind) {
    var map = { spa: ['스파 · 마사지', 'Spa · massage', 'Spa · massage', 'スパ・マッサージ', '水療 · 按摩'], beauty: ['미용 · 네일', 'Beauty', 'Làm đẹp', '美容', '美容'], food: ['음식점', 'Restaurant', 'Nhà hàng', '飲食店', '餐飲'], retail: ['판매', 'Shop', 'Cửa hàng', '販売', '零售'], etc: ['매장', 'Store', 'Quán', '店舗', '店家'] };
    var arr = map[kind] || map.etc;
    var i = PART_ORDER.indexOf(state.lang);
    return arr[i >= 0 ? i : 0];
  }

  /* ---------------- 문진 제출 ---------------- */
  function readForm() {
    var m = document.getElementById('kcBirthMonth').value;
    var d = document.getElementById('kcBirthDay').value;
    var bday = m && d ? m + '-' + d : null;
    var bodyMap = { front: [], back: [] };
    ['front', 'back'].forEach(function (side) {
      Object.keys(state.parts[side]).forEach(function (id) {
        bodyMap[side].push({ part: id, intensity: state.parts[side][id] });
      });
    });
    var country = document.getElementById('kcCountry').value;
    return {
      store_key: state.storeKey,
      lang: state.lang,
      name: document.getElementById('kcName').value.trim(),
      contact: document.getElementById('kcContact').value.trim(),
      birthday_md: bday,
      country: country === 'OTHER' ? '' : country,
      segment: country && country !== 'KR' ? 'foreign' : 'domestic',
      service: document.getElementById('kcService').value.trim(),
      requests: document.getElementById('kcRequests').value.trim(),
      body_map: state.kind === 'spa' || state.kind === 'beauty' ? bodyMap : { front: [], back: [] },
      source: state.source || 'other',
      source_detail: (document.getElementById('kcSourceDetail').value || '').trim(),
      consent_privacy: document.getElementById('kcConsentVisit').checked,
      consent_greeting: document.getElementById('kcConsentGreeting').checked,
      consent_coupon: document.getElementById('kcConsentCoupon').checked
    };
  }

  function alertBox(id, msg) {
    var n = document.getElementById(id);
    if (!n) return;
    n.textContent = msg || '';
    n.hidden = !msg;
  }

  function submitCheckin() {
    if (state.busy) return;
    var payload = readForm();
    if (!payload.consent_privacy) { alertBox('kcFormAlert', t('needVisitConsent')); return; }
    if (payload.contact && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.contact) && !/^[+()\d][\d\s().-]{5,24}$/.test(payload.contact)) {
      alertBox('kcFormAlert', t('badContact')); return;
    }
    alertBox('kcFormAlert', '');
    state.busy = true;
    var btn = document.getElementById('kcSubmit');
    var label = btn.textContent;
    btn.disabled = true;
    btn.textContent = t('sending');
    api('/checkins', { method: 'POST', body: payload }).then(function (r) {
      state.busy = false;
      btn.disabled = false;
      btn.textContent = label;
      if (r.status !== 201 || !r.data.ok) {
        var fields = r.data && r.data.fields ? Object.keys(r.data.fields) : [];
        var msg = r.data && r.data.error === 'validation_failed' ? t('needVisitConsent') : t('errNet');
        if (fields.indexOf('contact') >= 0) msg = t('badContact');
        alertBox('kcFormAlert', msg);
        return;
      }
      state.result = r.data;
      var link = document.getElementById('kcFeedbackLink');
      if (link) {
        var href = (r.data.links && r.data.links.feedback) || (location.pathname + '?store=' + encodeURIComponent(payload.store_key) + '&visit=' + encodeURIComponent(r.data.visit.token) + '#feedback');
        try {
          // 같은 사이트에서 열리도록 현재 출처 기준으로 다시 만든다(스테이징·로컬 검증 포함).
          var pu = new URL(href);
          href = location.origin + pu.pathname + pu.search + pu.hash;
        } catch (e) {}
        link.href = href;
      }
      var couponBox = document.getElementById('kcDoneCoupon');
      if (couponBox) couponBox.hidden = !payload.consent_coupon;
      showSection('kcDone');
      if (r.data.visit && r.data.visit.token) state.visitToken = r.data.visit.token;
    }).catch(function () {
      state.busy = false;
      btn.disabled = false;
      btn.textContent = label;
      alertBox('kcFormAlert', t('errNet'));
    });
  }

  /* ---------------- 만족도 ---------------- */
  function paintStars() {
    var host = document.getElementById('kcStars');
    if (!host) return;
    host.innerHTML = '';
    for (var i = 1; i <= 5; i += 1) {
      (function (n) {
        var b = el('button', state.rating >= n ? 'on' : '', '★');
        b.type = 'button';
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', state.rating === n ? 'true' : 'false');
        b.setAttribute('aria-label', n + ' / 5');
        b.addEventListener('click', function () { onStar(n); });
        host.appendChild(b);
      })(i);
    }
  }

  function paintFeedbackHead() {
    var lead = document.getElementById('kcFeedbackLead');
    if (!lead || !state.feedbackVisit) return;
    var bits = [];
    if (state.feedbackStore && state.feedbackStore.name) bits.push(state.feedbackStore.name);
    if (state.feedbackVisit.service) bits.push(state.feedbackVisit.service);
    if (state.feedbackVisit.created_at) {
      try {
        var d = new Date(state.feedbackVisit.created_at);
        bits.push(d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate());
      } catch (e) {}
    }
    lead.textContent = bits.join(' · ') + ' — ' + t('fbLead');
  }

  function onStar(n) {
    if (state.busy) return;
    state.rating = n;
    paintStars();
    if (n >= 4) {
      sendFeedback(n, '');
    } else {
      var box = document.getElementById('kcInternal');
      if (box) box.hidden = false;
      var hint = document.getElementById('kcStarHint');
      if (hint) hint.textContent = t('internalLabel');
    }
  }

  function sendFeedback(rating, comment) {
    if (state.busy) return;
    state.busy = true;
    var starHint = document.getElementById('kcStarHint');
    api('/checkins/' + encodeURIComponent(state.visitToken) + '/feedback', { method: 'POST', body: { rating: rating, comment: comment } })
      .then(function (r) {
        state.busy = false;
        if (r.status === 409) {
          if (starHint) starHint.textContent = t('fbAlready');
          return;
        }
        if (!r.data.ok) {
          if (starHint) starHint.textContent = t('errNet');
          return;
        }
        var internal = document.getElementById('kcInternal');
        if (internal) internal.hidden = true;
        if (r.data.route === 'review') {
          var box = document.getElementById('kcReview');
          if (box) box.hidden = false;
          var btn = document.getElementById('kcReviewBtn');
          if (btn && r.data.review && r.data.review.url) btn.href = r.data.review.url;
          var note = document.getElementById('kcReviewNote');
          if (note) note.textContent = (r.data.review && r.data.review.note ? r.data.review.note + ' ' : '') + t('reviewNote');
          if (starHint) starHint.textContent = t('fbSaved');
          var fb = document.getElementById('kcFeedbackTitle');
          if (fb) fb.textContent = t('reviewTitle');
        } else {
          if (starHint) starHint.textContent = t('fbDoneInternal');
          var fb2 = document.getElementById('kcFeedbackTitle');
          if (fb2) fb2.textContent = t('fbSaved');
        }
      })
      .catch(function () {
        state.busy = false;
        if (starHint) starHint.textContent = t('errNet');
      });
  }

  function initFeedback() {
    showSection('kcLoading');
    api('/checkins/' + encodeURIComponent(state.visitToken) + (state.storeKey ? '?store=' + encodeURIComponent(state.storeKey) : ''))
      .then(function (r) {
        if (r.status !== 200 || !r.data.ok) { showError(); return; }
        state.feedbackStore = r.data.store;
        state.feedbackVisit = r.data.visit;
        state.store = r.data.store;
        state.storeKey = r.data.store ? r.data.store.store_key : state.storeKey;
        paintStoreLine();
        paintFeedbackHead();
        paintStars();
        if (r.data.visit && r.data.visit.rating) {
          state.rating = r.data.visit.rating;
          paintStars();
          var hint = document.getElementById('kcStarHint');
          if (hint) hint.textContent = t('fbAlready');
          if (r.data.visit.feedback_route === 'review') {
            var box = document.getElementById('kcReview');
            if (box) box.hidden = false;
          }
        }
        showSection('kcFeedback');
      })
      .catch(function () { showError(true); });
  }

  /* ---------------- 쿠폰 ---------------- */
  /* 쿠폰 할인 표기 — 서버는 값만 주고, 라벨은 손님 언어로 붙인다. */
  function discountLabel(c) {
    if (!c) return '';
    var v = Number(c.value) || 0;
    var num = (Math.round(v * 100) / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    var money = { KRW: '원', VND: '₫', JPY: '円', USD: '$', CNY: '元', TWD: 'NT$' }[String(c.currency || '').toUpperCase()] || (' ' + (c.currency || ''));
    if (c.kind === 'percent') {
      return { ko: num + '% 할인', en: num + '% off', vi: 'Giảm ' + num + '%', ja: num + '% 割引', zh: num + '% 折扣' }[state.lang] || (num + '%');
    }
    var amount = String(c.currency || '').toUpperCase() === 'USD' ? '$' + num : num + money;
    return { ko: amount + ' 할인', en: amount + ' off', vi: 'Giảm ' + amount, ja: amount + ' 割引', zh: amount + ' 折扣' }[state.lang] || amount;
  }

  function paintCoupon() {
    var c = state.coupon;
    if (!c) return;
    document.getElementById('kcCouponStore').textContent = (state.couponStore && state.couponStore.name) || '';
    document.getElementById('kcCouponCode').textContent = c.code;
    document.getElementById('kcCouponValue').textContent = discountLabel(c);
    document.getElementById('kcCouponUntil').textContent = t('couponUntil') + ' · ' + c.valid_until;
    document.getElementById('kcCouponTerms').textContent = c.terms || '';
    var st = document.getElementById('kcCouponStatus');
    var label = c.status === 'redeemed' ? t('couponUsed') : c.status === 'expired' ? t('couponExpired') : t('couponUse');
    st.textContent = label;
    var card = document.getElementById('kcCouponCard');
    if (card) card.classList.toggle('is-redeemed', c.status !== 'issued');
    document.getElementById('kcCouponNote').textContent = t('couponNote');
    var title = document.getElementById('kcCouponTitle');
    if (title) title.textContent = t('couponTitle');
    var eye = document.getElementById('kcCouponEyebrow');
    if (eye) eye.textContent = t('couponEyebrow');
    document.title = c.code + ' · ' + ((state.couponStore && state.couponStore.name) || 'KAMF');
  }

  function initCoupon() {
    showSection('kcLoading');
    var code = String(state.couponCode || '').toUpperCase();
    var store = state.storeKey;
    if (!store) { showError(false, t('couponNotFound')); return; }
    api('/coupons/' + encodeURIComponent(code) + '?store=' + encodeURIComponent(store) + '&lang=' + state.lang)
      .then(function (r) {
        if (r.status !== 200 || !r.data.ok) { showError(false, t('couponNotFound')); return; }
        state.coupon = r.data.coupon;
        state.couponStore = r.data.store;
        if (r.data.store) { state.store = r.data.store; paintStoreLine(); }
        paintCoupon();
        showSection('kcCoupon');
      })
      .catch(function () { showError(true); });
  }

  /* ---------------- 오류 ---------------- */
  function showError(network, message) {
    var box = document.getElementById('kcError');
    if (!box) return;
    document.getElementById('kcErrorTitle').textContent = t('storeMissing');
    document.getElementById('kcErrorText').textContent = message || (network ? t('errNet') : t('storeMissingText'));
    showSection('kcError');
  }

  /* ---------------- 시작 ---------------- */
  function loadStore() {
    if (!state.storeKey) {
      var n = qs('n');
      if (n) {
        state.store = { store_key: '', name: n, kind: pickLang(qs('kind')) || 'etc' };
        return Promise.resolve(state.store);
      }
      return Promise.resolve(null);
    }
    return api('/store/' + encodeURIComponent(state.storeKey) + '?lang=' + state.lang).then(function (r) {
      if (r.status !== 200 || !r.data.ok) return null;
      return r.data.store;
    }).catch(function () { return null; });
  }

  function initCheckin() {
    var kind = pickLang(qs('kind'));
    loadStore().then(function (store) {
      if (!store) { showError(); return; }
      state.store = store;
      state.kind = store.kind || 'spa';
      state.storeKey = store.store_key || state.storeKey;
      paintStoreLine();
      var bm = document.getElementById('kcBodyMap');
      if (bm) bm.hidden = !(state.kind === 'spa' || state.kind === 'beauty');
      if (!(state.kind === 'spa' || state.kind === 'beauty')) {
        var note = document.getElementById('kcQueueNote');
        if (note) note.hidden = true;
        var svc = document.getElementById('kcServiceField');
        if (svc) svc.hidden = false;
      }
      var svcInput = document.getElementById('kcService');
      if (svcInput) svcInput.placeholder = t('servicePh');
      paintFigure();
      paintSources();
      paintCountryOptions();
      paintStaticLabels();
      showStep(1);
      var consentG = document.getElementById('kcConsentGreeting');
      var consentC = document.getElementById('kcConsentCoupon');
      if (consentG && consentC) {
        consentG.addEventListener('change', function () {
          consentC.disabled = !consentG.checked;
          if (!consentG.checked) consentC.checked = false;
        });
      }
    });
  }

  function wire() {
    var langs = document.getElementById('kcLangs');
    if (langs) {
      LANGS.forEach(function (l) {
        var b = el('button', '', l === 'zh' ? '繁' : l.toUpperCase());
        b.type = 'button';
        b.setAttribute('data-lang', l);
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () { applyLang(l); });
        langs.appendChild(b);
      });
    }
    $$('.kc-bm-tabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        state.side = b.getAttribute('data-side');
        $$('.kc-bm-tabs button').forEach(function (x) {
          var on = x === b;
          x.classList.toggle('on', on);
          x.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        paintFigure();
      });
    });
    document.getElementById('kcNext1').addEventListener('click', function () {
      state.service = document.getElementById('kcService').value;
      showStep(2);
    });
    document.getElementById('kcBack2').addEventListener('click', function () { showStep(1); });
    document.getElementById('kcNext2').addEventListener('click', function () {
      state.sourceDetail = document.getElementById('kcSourceDetail').value;
      showStep(3);
    });
    document.getElementById('kcBack3').addEventListener('click', function () { showStep(2); });
    document.getElementById('kcSubmit').addEventListener('click', submitCheckin);
    document.getElementById('kcInternalSend').addEventListener('click', function () {
      sendFeedback(state.rating || 2, document.getElementById('kcInternalText').value.trim());
    });
  }

  function start() {
    initLangs();
    wire();
    applyLang(state.lang);
    /* 완료 화면의 「이용 후 만족도」는 같은 주소에 #feedback 만 붙는다 — 그때 만족도 화면으로 넘어간다. */
    window.addEventListener('hashchange', function () {
      if (String(location.hash || '').toLowerCase() !== '#feedback') return;
      if (state.mode === 'checkin' && state.visitToken) { state.mode = 'feedback'; initFeedback(); }
    });
    if (state.visitToken) { state.mode = 'feedback'; initFeedback(); return; }
    if (state.couponCode) { state.mode = 'coupon'; initCoupon(); return; }
    state.mode = 'checkin';
    initCheckin();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

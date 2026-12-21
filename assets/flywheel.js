/* ============================================================
   KAMF 5단계 플라이휠 — 손님 QR 랜딩 · 내 쿠폰 지갑 · 사장님 계산대 전체화면 QR
   ------------------------------------------------------------
   결로 (사용자 지시 2026-12-20):
     · 사장님은 계산할 때 휴대폰 화면(전체화면 QR)을 손님에게 그대로 내민다 — 프린터 없이.
     · 나중에 테이블·카운터에 붙일 인쇄 카드·QR 이미지(SVG) 저장은 보조 버튼.
     · 손님은 QR을 찍으면 바로 단골 등록 + 첫 방문 할인 쿠폰 → 내 쿠폰 지갑.
     · 지갑에서 친구에게 쿠폰 공유(초대) — 친구 가입도 매장 모집 수 +1.
   API: https://api.aidodo.kr/v1/kamf/crm (qr/:token · wallet · ...)
   ============================================================ */
(function () {
  'use strict';

  var ORDER = ['ko', 'en', 'vi', 'ja', 'zh'];
  function curLang() {
    var l = document.documentElement.lang || 'ko';
    if (l === 'zh-Hant' || l === 'zh-hant') return 'zh';
    var i = ORDER.indexOf(String(l).split('-')[0]);
    return i >= 0 ? String(l).split('-')[0] : 'ko';
  }
  function L5(ko, en, vi, ja, zh) {
    var a = [ko, en, vi, ja, zh];
    var i = ORDER.indexOf(curLang());
    return (i >= 0 && a[i] != null) ? a[i] : ko;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function fmtDay(iso) { return String(iso || '').slice(0, 10).replace(/-/g, '.'); }

  var API_ROOT = String(window.AIDODO_API_BASE || 'https://api.aidodo.kr').replace(/\/+$/, '');
  var API = API_ROOT + '/v1/kamf/crm';
  var LS_WALLET = 'kamf.wallet_token';
  var LS_STORE = 'kamf.crm.storeKey';

  function api(path, opts) {
    var o = opts || {};
    return fetch(API + path, {
      method: o.method || 'GET',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: o.body ? JSON.stringify(o.body) : undefined,
      cache: 'no-store'
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { status: res.status, data: data };
      });
    });
  }

  function getWalletToken() {
    try { return localStorage.getItem(LS_WALLET) || ''; } catch (e) { return ''; }
  }
  function setWalletToken(t) {
    try { if (t) localStorage.setItem(LS_WALLET, t); } catch (e) {}
  }
  function getSavedStoreKey() {
    try { return localStorage.getItem(LS_STORE) || ''; } catch (e) { return ''; }
  }
  function saveStoreKey(k) {
    try { if (k) localStorage.setItem(LS_STORE, k); } catch (e) {}
  }

  /* 로그인한 사장님의 내 매장 목록 — 기본 store_key('seoul') 없이도 내 매장을 찾는다. */
  function listMyStores() {
    return fetch(API_ROOT + '/v1/kamf/crm/console/my-stores', {
      credentials: 'include', headers: { 'content-type': 'application/json' }, cache: 'no-store'
    }).then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (d) { return (d && d.ok && Array.isArray(d.stores)) ? d.stores : []; })
      .catch(function () { return []; });
  }
  /* 저장된 매장 키 → 없으면 내 매장 목록의 첫 매장 */
  function resolveStoreKey() {
    var saved = getSavedStoreKey();
    if (saved) return Promise.resolve(saved);
    return listMyStores().then(function (list) {
      var k = list && list[0] ? String(list[0].store_key || '') : '';
      if (k) saveStoreKey(k);
      return k;
    });
  }
  function fetchSummary(storeKey) {
    if (!storeKey) return Promise.resolve(null);
    return api('/console/flywheel?store=' + encodeURIComponent(storeKey)).then(function (r) {
      return (r.status === 200 && r.data && r.data.ok) ? r.data : null;
    }).catch(function () { return null; });
  }
  /* QR 이 없으면 발급(멱등) — 요약 반환 */
  function ensureSummaryQr(storeKey, summary) {
    if (!storeKey) return Promise.resolve(null);
    if (summary && summary.qr) return Promise.resolve(summary);
    return api('/console/flywheel/qr?store=' + encodeURIComponent(storeKey), { method: 'POST', body: {} }).then(function (r) {
      if (r.status === 200 && r.data && r.data.ok) return r.data;
      return summary || null;
    }).catch(function () { return summary || null; });
  }
  function putAutomation(storeKey, patch) {
    if (!storeKey) return Promise.resolve(null);
    return api('/console/flywheel/automation?store=' + encodeURIComponent(storeKey), { method: 'PUT', body: patch || {} }).then(function (r) {
      return (r.status === 200 && r.data && r.data.ok) ? r.data : null;
    }).catch(function () { return null; });
  }
  function familyInviteLink() {
    return 'https://kamf.aidodo.kr/?lang=' + encodeURIComponent(curLang()) + '&ref=family';
  }
  function familyInviteText() {
    try {
      if (window.KAMF_PAY_WELFARE && typeof window.KAMF_PAY_WELFARE.familyInviteText === 'function') {
        window.KAMF_PAY_WELFARE.setLang && window.KAMF_PAY_WELFARE.setLang(curLang());
        return window.KAMF_PAY_WELFARE.familyInviteText();
      }
    } catch (e) {}
    return L5('KAMF(캄프)에서 본국 가족도 함께 써 보세요!', 'Family back home can use KAMF too!', 'Gia đình ở quê cũng dùng KAMF nhé!', '本国のご家族もKAMFを使ってみてください！', '在祖國の家人也一起使用 KAMF 吧！') + '\n' + familyInviteLink();
  }

  function copyText(text, btn, doneLabel) {
    function done() {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = doneLabel || L5('복사했습니다', 'Copied', 'Đã chép', 'コピーしました', '已複製');
      setTimeout(function () { btn.textContent = old; }, 1700);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy');
        document.body.removeChild(ta); done();
      } catch (e) { window.prompt(L5('아래 링크를 복사하세요', 'Copy this link', 'Sao chép liên kết', 'リンクをコピー', '請複製連結'), text); }
    }
  }

  function shareLink(link, btn) {
    if (navigator.share) {
      navigator.share({ title: 'KAMF', text: L5('첫 방문 할인 쿠폰 받으러 오세요!', 'Come get a first-visit discount coupon!', 'Nhận mã giảm giá lần đầu ghé quán!', '初回割引クーポンを取りに来てください！', '來領首次到訪折扣券！'), url: link })
        .catch(function () { copyText(link, btn, L5('초대 링크를 복사했습니다', 'Invite link copied', 'Đã chép liên kết mời', '招待リンクをコピーしました', '已複製邀請連結')); });
    } else {
      copyText(link, btn, L5('초대 링크를 복사했습니다', 'Invite link copied', 'Đã chép liên kết mời', '招待リンクをコピーしました', '已複製邀請連結'));
    }
  }

  function qrSvgInto(container, url) {
    if (!container) return;
    container.innerHTML = '';
    if (typeof window.qrcode === 'function') {
      try {
        var qr = window.qrcode(0, 'M');
        qr.addData(url); qr.make();
        container.innerHTML = qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
        return;
      } catch (e) { /* 텍스트 폴백 */ }
    }
    container.textContent = url;
  }

  /* ---------------- 공통 오버레이 ---------------- */
  var overlay = null;
  function ensureOverlay() {
    if (overlay && document.body.contains(overlay)) return overlay;
    overlay = document.getElementById('fwOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'fwOverlay';
      overlay.className = 'fw-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      document.body.appendChild(overlay);
    }
    document.body.style.overflow = 'hidden';
    return overlay;
  }
  function closeOverlay(stripParams) {
    if (overlay) { overlay.innerHTML = ''; overlay.style.display = 'none'; }
    document.body.style.overflow = '';
    if (stripParams !== false) {
      try {
        var u = new URL(location.href);
        if (u.searchParams.has('qr') || u.searchParams.has('wallet') || u.searchParams.has('ref')) {
          u.searchParams.delete('qr'); u.searchParams.delete('ref'); u.searchParams.delete('wallet');
          history.replaceState(null, '', u.pathname + (u.search ? u.search : '') + (u.hash || ''));
        }
      } catch (e) {}
    }
  }
  function showOverlay(inner) {
    var ov = ensureOverlay();
    ov.style.display = 'block';
    ov.innerHTML = '<div class="fw-shell">' + inner + '</div>';
    ov.scrollTop = 0;
  }
  function topbar() {
    return '<div class="fw-topbar">' +
      '<span class="fw-brand"><i></i>KAMF</span>' +
      '<button type="button" class="fw-x" data-fw-close aria-label="' + esc(L5('닫기', 'Close', 'Đóng', '閉じる', '關閉')) + '">✕</button>' +
      '</div>';
  }

  /* ============================================================
     손님 — QR 랜딩 (?qr=<token>)
     ============================================================ */
  var qrState = null;

  function openQrLanding(token, ref) {
    qrState = { token: token, ref: ref || null, data: null, result: null };
    showOverlay(topbar() + '<div class="fw-card"><div class="fw-msg"><div class="fw-spin"></div>' + esc(L5('매장 정보를 불러오는 중…', 'Loading the store…', 'Đang tải thông tin quán…', '店舗情報を読み込み中…', '正在載入店家資訊…')) + '</div></div>');
    api('/qr/' + encodeURIComponent(token) + '?lang=' + curLang()).then(function (r) {
      if (r.status === 200 && r.data && r.data.ok) {
        qrState.data = r.data;
        renderQrLanding();
        return;
      }
      renderQrError(r);
    }).catch(function () { renderQrError({ status: 0, data: {} }); });
  }

  function renderQrError(r) {
    var code = r && r.data && r.data.error;
    var msg = code === 'qr_revoked'
      ? L5('재발급된 QR입니다. 매장의 새 QR을 찍어 주세요.', 'This QR was reissued. Please scan the store’s new QR.', 'Mã QR này đã được cấp lại. Hãy quét mã QR mới của quán.', '再発行されたQRです。店舗の新しいQRを読み取ってください。', '這是已重新發行的 QR，請掃描店家的新 QR。')
      : code === 'qr_not_found'
        ? L5('QR을 찾을 수 없습니다. 매장에 문의해 주세요.', 'QR not found. Please ask the store.', 'Không tìm thấy mã QR. Hãy hỏi quán.', 'QRが見つかりません。店舗にお問い合わせください。', '找不到 QR，請向店家洽詢。')
        : L5('연결이 잠시 안 됩니다. 잠시 뒤 다시 열어 주세요.', 'Cannot connect right now. Please try again shortly.', 'Tạm thời không kết nối được. Vui lòng thử lại sau.', 'ただいま接続できません。しばらくして再度お試しください。', '目前無法連線，請稍後再試。');
    showOverlay(topbar() + '<div class="fw-card"><h1>' + esc(L5('매장 QR 안내', 'Store QR', 'QR của quán', '店舗QR', '店家 QR')) + '</h1><p class="fw-err">' + esc(msg) + '</p></div>');
  }

  function offerHtml(offer) {
    if (!offer) return '';
    return '<div class="fw-offer">' +
      '<span class="fw-offer-big">' + esc(offer.discount_text || '') + '</span>' +
      '<span class="fw-offer-t"><b>' + esc(offer.label || '첫 방문 할인 쿠폰') + '</b>' +
      '<em>' + esc(L5('단골 등록하면 바로 발급 · 유효 ' + (offer.valid_days || 30) + '일', 'Issued right after you join · valid ' + (offer.valid_days || 30) + ' days', 'Cấp ngay khi đăng ký · hiệu lực ' + (offer.valid_days || 30) + ' ngày', '登録ですぐ発行・有効' + (offer.valid_days || 30) + '日', '註冊後立即發放 · 有效 ' + (offer.valid_days || 30) + ' 天')) + '</em></span>' +
      '</div>' + (offer.terms ? '<p class="fw-note">' + esc(offer.terms) + '</p>' : '');
  }

  function renderQrLanding() {
    var d = qrState.data;
    var s = d.store || {};
    var inviter = qrState.ref;
    var html = topbar() +
      '<div class="fw-card">' +
        '<p class="fw-eyebrow">' + esc(L5('KAMF 단골 쿠폰', 'KAMF regular coupon', 'Mã khách quen KAMF', 'KAMF 常連クーポン', 'KAMF 常客優惠券')) + '</p>' +
        '<h1>' + esc(s.name || '') + '</h1>' +
        (s.city ? '<p class="fw-store">' + esc(s.city) + '</p>' : '') +
        offerHtml(d.offer) +
        (inviter ? '<p class="fw-note">' + esc(L5('친구가 보낸 초대입니다. 가입하면 이 매장 단골이 한 명 더 늘어나요.', 'A friend invited you. Joining adds one more regular to this store.', 'Bạn được bạn bè mời. Khi đăng ký, quán có thêm một khách quen.', '友達からの招待です。登録するとこの店の常連が1人増えます。', '這是朋友傳來的邀請。註冊後，這家店會多一位常客。')) + '</p>' : '') +
        '<form class="fw-form" id="fwJoinForm" novalidate>' +
          '<label class="fw-field"><span>' + esc(L5('이름 (선택)', 'Name (optional)', 'Tên (không bắt buộc)', 'お名前（任意）', '姓名（選填）')) + '</span>' +
            '<input type="text" id="fwName" maxlength="40" autocomplete="name" placeholder="' + esc(L5('이름 또는 호칭', 'Name or nickname', 'Tên hoặc biệt danh', '名前・呼び名', '姓名或暱稱')) + '"></label>' +
          '<label class="fw-field"><span>' + esc(L5('연락처 (선택 · 전화 또는 메일)', 'Contact (optional · phone or email)', 'Liên hệ (không bắt buộc · điện thoại hoặc email)', '連絡先（任意・電話またはメール）', '聯絡方式（選填 · 電話或電子郵件）')) + '</span>' +
            '<input type="text" id="fwContact" maxlength="120" autocomplete="tel" placeholder="' + esc(L5('전화번호 또는 메일', 'Phone number or email', 'Số điện thoại hoặc email', '電話番号またはメール', '電話號碼或電子郵件')) + '"></label>' +
          '<div class="fw-field"><span>' + esc(L5('생일 (선택 · 생일 쿠폰 받기)', 'Birthday (optional · for a birthday coupon)', 'Sinh nhật (không bắt buộc)', '誕生日（任意・誕生日クーポン用）', '生日（選填 · 領生日券用）')) + '</span>' +
            '<div class="fw-row2">' +
              '<input type="number" id="fwBdayM" min="1" max="12" inputmode="numeric" placeholder="' + esc(L5('월', 'Month', 'Tháng', '月', '月')) + '" aria-label="month">' +
              '<input type="number" id="fwBdayD" min="1" max="31" inputmode="numeric" placeholder="' + esc(L5('일', 'Day', 'Ngày', '日', '日')) + '" aria-label="day">' +
            '</div></div>' +
          '<label class="fw-consent"><input type="checkbox" id="fwConsent"> <span>' + esc(L5('(필수) 이 매장의 단골로 등록되고 첫 방문 할인 쿠폰을 받는 데 동의합니다. (단골 등록·쿠폰 발급을 위한 개인정보 수집·이용)', '(Required) I agree to be registered as a regular of this store and to receive the first-visit discount coupon. (Personal data for registration and coupon issuance)', '(Bắt buộc) Tôi đồng ý trở thành khách quen của quán và nhận mã giảm giá lần đầu. (Dữ liệu cá nhân để đăng ký và cấp mã)', '（必須）この店の常連として登録され、初回割引クーポンを受け取ることに同意します。（常連登録・クーポン発行のための個人情報の収集・利用）', '（必填）我同意成為此店家的常客並領取首次到訪折扣券。（為常客註冊與發放優惠券而收集、使用個人資料）')) + '</span></label>' +
          '<label class="fw-consent"><input type="checkbox" id="fwMarketing"> <span>' + esc(L5('(선택) 생일 쿠폰·안부 등 혜택 소식(광고성 정보)을 앱 알림·이메일로 받겠습니다. 동의하지 않아도 단골 등록과 첫 방문 할인 쿠폰은 그대로 받습니다.', '(Optional) I agree to receive benefit news such as birthday coupons and hellos (advertising messages) via in-app notices and email. You still get the regular registration and first-visit coupon without agreeing.', '(Không bắt buộc) Tôi đồng ý nhận tin ưu đãi như mã sinh nhật, lời hỏi thăm (tin quảng cáo) qua thông báo trong ứng dụng và email. Không đồng ý vẫn nhận đăng ký khách quen và mã giảm lần đầu.', '（任意）誕生日クーポンやご挨拶などのお得な情報（広告性情報）をアプリ通知・メールで受け取ります。同意しなくても常連登録と初回割引クーポンはそのまま受け取れます。', '（選填）我同意透過 App 通知、電子郵件收到生日券、問候等優惠消息（廣告性資訊）。不同意的話，仍可完成常客註冊並領取首次到訪折扣券。')) + '</span></label>' +
          '<p class="fw-err" id="fwJoinErr" hidden></p>' +
          '<button type="submit" class="fw-btn fw-btn-1 fw-btn-big" id="fwJoinBtn">' + esc(L5('단골 등록하고 첫 방문 할인 받기', 'Join and get my first-visit discount', 'Đăng ký khách quen và nhận giảm giá lần đầu', '常連登録して初回割引を受け取る', '註冊常客並領取首次到訪折扣')) + '</button>' +
          '<p class="fw-note">' + esc(L5('작성한 내용은 이 매장 사장님만 봅니다. 단골 수는 매장의 무료 이용 기간 연장에 쓰입니다.', 'Only this store’s owner sees what you write. Your sign-up counts toward the store’s free-period extension.', 'Chỉ chủ quán thấy nội dung bạn điền. Lượt đăng ký được tính để gia hạn thời gian miễn phí cho quán.', '入力内容はこの店のオーナーだけが見ます。登録は店舗の無料期間延長に反映されます。', '只有店家老闆會看到你填的內容。你的註冊會計入店家的免費期間延長。')) + '</p>' +
        '</form>' +
        '<div class="fw-acts" style="margin-top:10px">' +
          '<a class="fw-btn" href="/?wallet=1" target="_blank" rel="noopener">🎟️ ' + esc(L5('내 쿠폰 지갑', 'My coupon wallet', 'Ví mã của tôi', 'クーポン財布', '我的優惠券錢包')) + '</a>' +
          '<button type="button" class="fw-btn" data-fw-family>✉️ ' + esc(L5('본국 가족 캄프 초대', 'Invite family back home to KAMF', 'Mời gia đình ở quê dùng KAMF', '母国の家族をKAMFに招待', '邀請祖國家人在 KAMF 使用')) + '</button>' +
        '</div>' +
      '</div>';
    showOverlay(html);
    var form = document.getElementById('fwJoinForm');
    if (form) form.addEventListener('submit', submitJoin);
  }

  function submitJoin(ev) {
    ev.preventDefault();
    var err = document.getElementById('fwJoinErr');
    var btn = document.getElementById('fwJoinBtn');
    var consent = !!(document.getElementById('fwConsent') || {}).checked;
    if (!consent) {
      if (err) { err.textContent = L5('동의에 체크해 주세요. 이 한 가지가 필수입니다.', 'Please tick the consent box — it is the only required item.', 'Hãy tích vào ô đồng ý — đây là mục bắt buộc duy nhất.', '同意にチェックを入れてください。必須項目はこれだけです。', '請勾選同意，這是唯一必填的項目。'); err.hidden = false; }
      return;
    }
    var m = Number((document.getElementById('fwBdayM') || {}).value);
    var dd = Number((document.getElementById('fwBdayD') || {}).value);
    var birthdayMd = (m >= 1 && m <= 12 && dd >= 1 && dd <= 31) ? (pad(m) + '-' + pad(dd)) : '';
    var body = {
      name: ((document.getElementById('fwName') || {}).value || '').trim(),
      contact: ((document.getElementById('fwContact') || {}).value || '').trim(),
      birthday_md: birthdayMd,
      lang: curLang(),
      consent_privacy: true,
      consent_marketing: !!(document.getElementById('fwMarketing') || {}).checked
    };
    var own = getWalletToken();
    if (own) body.wallet_token = own;
    if (qrState.ref) body.ref = qrState.ref;
    if (err) err.hidden = true;
    if (btn) { btn.disabled = true; btn.textContent = L5('등록 중…', 'Joining…', 'Đang đăng ký…', '登録中…', '註冊中…'); }
    api('/qr/' + encodeURIComponent(qrState.token) + '/join', { method: 'POST', body: body }).then(function (r) {
      if (btn) { btn.disabled = false; btn.textContent = L5('단골 등록하고 첫 방문 할인 받기', 'Join and get my first-visit discount', 'Đăng ký khách quen và nhận giảm giá lần đầu', '常連登録して初回割引を受け取る', '註冊常客並領取首次到訪折扣'); }
      if ((r.status === 201 || r.status === 200) && r.data && r.data.ok) {
        setWalletToken(r.data.wallet_token);
        qrState.result = r.data;
        renderJoinSuccess();
        return;
      }
      var f = r.data && r.data.fields ? r.data.fields : {};
      var msg = f.consent ? L5('동의에 체크해 주세요.', 'Please tick the consent box.', 'Hãy tích vào ô đồng ý.', '同意にチェックを入れてください。', '請勾選同意。')
        : f.contact ? L5('연락처는 전화번호나 메일 주소 형식으로 적어 주세요.', 'Please enter a phone number or email address.', 'Hãy nhập số điện thoại hoặc email.', '連絡先は電話番号かメールで入力してください。', '請輸入電話號碼或電子郵件。')
        : f.birthday_md ? L5('생일은 월·일을 정확히 적어 주세요.', 'Please enter a valid birthday month and day.', 'Hãy nhập tháng/ngày sinh hợp lệ.', '誕生日の月・日を正しく入力してください。', '請正確填寫生日月、日。')
        : L5('등록하지 못했습니다. 잠시 뒤 다시 눌러 주세요.', 'Could not register. Please try again shortly.', 'Không đăng ký được. Vui lòng thử lại sau.', '登録できませんでした。しばらくして再度お試しください。', '無法註冊，請稍後再試。');
      if (err) { err.textContent = msg; err.hidden = false; }
    }).catch(function () {
      if (btn) { btn.disabled = false; btn.textContent = L5('단골 등록하고 첫 방문 할인 받기', 'Join and get my first-visit discount', 'Đăng ký khách quen và nhận giảm giá lần đầu', '常連登録して初回割引を受け取る', '註冊常客並領取首次到訪折扣'); }
      if (err) { err.textContent = L5('연결이 잠시 안 됩니다. 잠시 뒤 다시 눌러 주세요.', 'Cannot connect right now. Please try again shortly.', 'Tạm thời không kết nối được. Vui lòng thử lại sau.', 'ただいま接続できません。しばらくして再度お試しください。', '目前無法連線，請稍後再試。'); err.hidden = false; }
    });
  }

  function couponTicketHtml(c, opts) {
    opts = opts || {};
    var used = c.status === 'redeemed';
    var expired = c.status === 'expired';
    var tag = used ? '<span class="fw-tag used">' + esc(L5('사용 완료', 'Used', 'Đã dùng', '使用済み', '已使用')) + '</span>'
      : expired ? '<span class="fw-tag expired">' + esc(L5('기간 지남', 'Expired', 'Hết hạn', '期限切れ', '已過期')) + '</span>'
      : '<span class="fw-tag">' + esc(L5('사용 가능', 'Available', 'Dùng được', '利用可能', '可使用')) + '</span>';
    return '<div class="fw-ticket' + (used || expired ? ' is-used' : '') + '">' +
      '<span class="fw-ticket-big">' + esc(c.discount_text || '') + '</span>' +
      '<span class="fw-ticket-code">' + esc(c.code || '') + '</span>' +
      '<span class="fw-ticket-meta">' + esc(L5('유효기간', 'Valid until', 'Hết hạn', '有効期限', '有效期限')) + ' ' + esc(fmtDay(c.valid_until)) + (c.terms ? ' · ' + esc(c.terms) : '') + '</span>' +
      tag +
      (opts.showUse && !used && !expired
        ? '<button type="button" class="fw-btn fw-btn-1 fw-btn-big" style="margin-top:8px" data-fw-use="' + esc(c.id) + '">' + esc(L5('매장에서 사용 처리', 'Mark as used at the store', 'Đánh dấu đã dùng tại quán', '店舗で使用済みにする', '在店內標記為已使用')) + '</button>'
        : '') +
      '</div>';
  }

  function renderJoinSuccess() {
    var d = qrState.result;
    var s = d.store || {};
    var c = d.coupon;
    var coupons = d.coupons && d.coupons.length ? d.coupons : (c ? [c] : []);
    var unlocked = (d.rewards && d.rewards.unlocked) || [];
    var ext = unlocked.filter(function (u) { return u.kind === 'extension'; })[0];
    var banner = '';
    if (d.already_regular) {
      banner = '<p class="fw-ok">' + esc(L5('이미 이 매장의 단골입니다. 보유 쿠폰을 확인해 주세요.', 'You are already a regular of this store. Here are your coupons.', 'Bạn đã là khách quen của quán này. Đây là các mã của bạn.', 'すでにこの店の常連です。お持ちのクーポンをご確認ください。', '你已是這家店的常客，以下是你的優惠券。')) + '</p>';
    } else {
      banner = '<p class="fw-ok">' + esc(L5('단골 등록 완료! 첫 방문 할인 쿠폰이 지갑에 담겼습니다.', 'You are in! Your first-visit discount coupon is in your wallet.', 'Đăng ký xong! Mã giảm giá lần đầu đã vào ví của bạn.', '常連登録完了！初回割引クーポンが財布に入りました。', '常客註冊完成！首次到訪折扣券已存入你的錢包。')) + '</p>';
    }
    if (ext) banner += '<p class="fw-ok">' + esc(L5('🎉 이 매장 단골이 ' + ext.count + '명이 되어 무료 이용 기간이 ' + ext.bonus_months + '개월 연장되었어요!', '🎉 This store reached ' + ext.count + ' regulars — its free period was extended by ' + ext.bonus_months + ' month(s)!', '🎉 Quán đạt ' + ext.count + ' khách quen — thời gian miễn phí được gia hạn thêm ' + ext.bonus_months + ' tháng!', '🎉 この店の常連が' + ext.count + '人に！無料期間が' + ext.bonus_months + 'か月延長されました！', '🎉 這家店常客達到 ' + ext.count + ' 位，免費期間延長了 ' + ext.bonus_months + ' 個月！')) + '</p>';
    else if (unlocked.length) banner += '<p class="fw-ok">' + esc(L5('🎉 이 매장의 ' + d.rewards.recruited_count + '번째 단골이 되었어요!', '🎉 You are regular #' + d.rewards.recruited_count + ' of this store!', '🎉 Bạn là khách quen thứ ' + d.rewards.recruited_count + ' của quán!', '🎉 この店の' + d.rewards.recruited_count + '人目の常連になりました！', '🎉 你成為這家店第 ' + d.rewards.recruited_count + ' 位常客！')) + '</p>';

    var first = c && !d.already_regular ? couponTicketHtml(c) : (coupons[0] ? couponTicketHtml(coupons[0]) : '');
    var stageNote = '';
    if (d.regular && d.regular.stage === 'candidate') {
      stageNote = '<p class="fw-note">' + esc(L5('지금은 단골 후보(candidate) 상태입니다. 전화번호나 이메일을 남기면 검증 단골(verified)로 인정됩니다.', 'You are a regular candidate for now. Add a phone number or email to become a verified regular.', 'Hiện bạn là khách quen ứng viên. Hãy thêm số điện thoại hoặc email để thành khách quen đã xác minh.', 'いまは常連候補（candidate）です。電話番号かメールを登録すると検証済み常連（verified）として認められます。', '目前是常客候選（candidate）。留下電話號碼或電子郵件就會成為已驗證常客（verified）。')) + '</p>';
    }
    var html = topbar() +
      '<div class="fw-card">' +
        '<p class="fw-eyebrow">' + esc(L5('KAMF 단골 쿠폰', 'KAMF regular coupon', 'Mã khách quen KAMF', 'KAMF 常連クーポン', 'KAMF 常客優惠券')) + '</p>' +
        '<h1>' + esc(s.name || '') + '</h1>' +
        banner +
        stageNote +
        first +
        (d.coupons && d.coupons.length > 1 ? '<p class="fw-note">' + esc(L5('이 매장에서 받은 쿠폰 ' + d.coupons.length + '장은 내 쿠폰 지갑에서 모두 볼 수 있습니다.', 'All ' + d.coupons.length + ' coupons from this store are in your wallet.', 'Tất cả ' + d.coupons.length + ' mã từ quán này đều có trong ví.', 'この店で受け取った' + d.coupons.length + '枚はクーポン財布で確認できます。', '這家店的 ' + d.coupons.length + ' 張優惠券都在你的錢包裡。')) + '</p>' : '') +
        '<p class="fw-note">' + esc(L5('계산할 때 이 화면을 사장님께 보여 주세요.', 'Show this screen to the owner when you pay.', 'Hãy đưa màn hình này cho chủ quán khi thanh toán.', 'お会計の際にこの画面をオーナーに見せてください。', '結帳時請把這個畫面給老闆看。')) + '</p>' +
        '<div class="fw-acts">' +
          '<a class="fw-btn" href="/?wallet=1" target="_blank" rel="noopener">🎟️ ' + esc(L5('내 쿠폰 지갑 보기', 'My coupon wallet', 'Ví mã của tôi', 'クーポン財布を見る', '查看我的優惠券錢包')) + '</a>' +
          (d.invite_link ? '<button type="button" class="fw-btn" data-fw-share="' + esc(d.invite_link) + '">' + esc(L5('친구에게 공유(초대)', 'Share with a friend (invite)', 'Chia sẻ cho bạn bè (mời)', '友達に共有（招待）', '分享給朋友（邀請）')) + '</button>' : '') +
          '<button type="button" class="fw-btn" data-fw-family>✉️ ' + esc(L5('본국 가족 캄프 초대 링크 복사', 'Copy the family invite link', 'Sao chép liên kết mời gia đình', '母国家族の招待リンクをコピー', '複製本國家人邀請連結')) + '</button>' +
        '</div>' +
        '<p class="fw-note">' + esc(L5('친구가 이 초대 링크로 가입하면 이 매장 단골이 한 명 더 늘어나요.', 'When a friend joins through your invite link, this store gains one more regular.', 'Khi bạn bè đăng ký qua liên kết mời, quán có thêm một khách quen.', '友達が招待リンクから登録すると、この店の常連が1人増えます。', '朋友透過你的邀請連結註冊，這家店就會多一位常客。')) + '</p>' +
      '</div>';
    showOverlay(html);
  }

  /* ============================================================
     손님 — 내 쿠폰 지갑 (?wallet=1)
     ============================================================ */
  /* 쿠폰 지갑은 로그인한 통합회원에게만 연다 — 비로그인은 빈 지갑 대신 로그인 유도 게이트. */
  function walletLoginUrl() {
    var back = 'https://kamf.aidodo.kr/?wallet=1';
    return 'https://cloud.aidodo.kr/account/?site=kamf&next=' + encodeURIComponent(back) + '&lang=' + encodeURIComponent(curLang());
  }
  function renderWalletGate() {
    showOverlay(topbar() +
      '<div class="fw-card" id="fwWalletGate">' +
        '<p class="fw-eyebrow">' + esc(L5('내 쿠폰 지갑', 'My coupon wallet', 'Ví mã của tôi', 'マイクーポン財布', '我的優惠券錢包')) + '</p>' +
        '<h1>' + esc(L5('로그인하고 내 쿠폰 지갑을 여세요', 'Sign in to open your coupon wallet', 'Đăng nhập để mở ví mã của tôi', 'ログインしてクーポン財布を開く', '登入後開啟我的優惠券錢包')) + '</h1>' +
        '<p class="fw-lead">' + esc(L5('AIDODO 통합회원(이메일 또는 Google)으로 로그인하면 내 쿠폰 지갑이 열립니다. 로그인 전에는 쿠폰 지갑이 열리지 않습니다.', 'Sign in with your AIDODO account (email or Google) to open your coupon wallet. The wallet does not open before sign-in.', 'Đăng nhập tài khoản AIDODO (email hoặc Google) để mở ví mã của tôi. Ví không mở trước khi đăng nhập.', 'AIDODO 統合会員（メールまたは Google）でログインするとクーポン財布が開きます。ログイン前は開きません。', '使用 AIDODO 統一會員（信箱或 Google）登入後即可開啟我的優惠券錢包。登入前不會開啟錢包。')) + '</p>' +
        '<div class="fw-acts">' +
          '<a class="fw-btn" id="fwWalletLogin" href="' + esc(walletLoginUrl()) + '">' + esc(L5('통합회원으로 로그인 →', 'Sign in with your AIDODO account →', 'Đăng nhập tài khoản AIDODO →', '統合会員でログイン →', '用統一會員登入 →')) + '</a>' +
          '<button type="button" class="fw-btn fw-btn-1" data-fw-close>' + esc(L5('닫기', 'Close', 'Đóng', '閉じる', '關閉')) + '</button>' +
        '</div>' +
      '</div>');
  }
  function walletSignedIn() {
    return new Promise(function (resolve) {
      var probe = function () {
        fetch('https://api.aidodo.kr/v1/account/session?probe=1', { credentials: 'include', headers: { accept: 'application/json' } })
          .then(function (r) { return r.json().catch(function () { return null; }); })
          .then(function (d) { resolve(Boolean(d && d.authenticated)); })
          .catch(function () { resolve(false); });
      };
      try {
        var acc = window.aidodoAccount;
        var cur = acc && acc.getSession ? acc.getSession() : null;
        if (cur && cur.authenticated) { resolve(true); return; }
        if (acc && acc.refresh && acc.isVerified && !acc.isVerified()) {
          acc.refresh().then(function (s) { resolve(Boolean(s && s.authenticated)); }).catch(probe);
          return;
        }
      } catch (e) {}
      probe();
    });
  }
  async function openWallet() {
    var token = getWalletToken();
    showOverlay(topbar() + '<div class="fw-card"><div class="fw-msg"><div class="fw-spin"></div>' + esc(L5('쿠폰 지갑을 불러오는 중…', 'Loading your wallet…', 'Đang tải ví…', 'クーポン財布を読み込み中…', '正在載入錢包…')) + '</div></div>');
    var signed = await walletSignedIn();
    if (!signed) { renderWalletGate(); return; }
    if (!token) { renderWalletEmpty(); return; }
    api('/wallet?token=' + encodeURIComponent(token) + '&lang=' + curLang()).then(function (r) {
      if (r.status === 200 && r.data && r.data.ok) { renderWallet(r.data); return; }
      if (r.status === 404) { renderWalletEmpty(); return; }
      renderWalletEmpty(L5('지갑을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.', 'Could not load your wallet. Please try again shortly.', 'Không tải được ví. Vui lòng thử lại sau.', '財布を読み込めませんでした。しばらくして再度お試しください。', '無法載入錢包，請稍後再試。'));
    }).catch(function () {
      renderWalletEmpty(L5('연결이 잠시 안 됩니다. 잠시 뒤 다시 열어 주세요.', 'Cannot connect right now. Please try again shortly.', 'Tạm thời không kết nối được. Vui lòng thử lại sau.', 'ただいま接続できません。しばらくして再度お試しください。', '目前無法連線，請稍後再試。'));
    });
  }

  function renderWalletEmpty(msg) {
    showOverlay(topbar() +
      '<div class="fw-card">' +
        '<p class="fw-eyebrow">' + esc(L5('내 쿠폰 지갑', 'My coupon wallet', 'Ví mã của tôi', 'マイクーポン財布', '我的優惠券錢包')) + '</p>' +
        '<h1>' + esc(L5('아직 모은 쿠폰이 없어요', 'No coupons yet', 'Chưa có mã nào', 'まだクーポンがありません', '還沒有收集到優惠券')) + '</h1>' +
        '<p class="fw-lead">' + esc(msg || L5('매장 계산대의 QR을 찍고 단골 등록하면 첫 방문 할인 쿠폰이 여기에 담깁니다.', 'Scan the QR at the counter and join as a regular — your first-visit discount coupon lands here.', 'Quét QR tại quầy và đăng ký khách quen — mã giảm giá lần đầu sẽ vào đây.', 'レジのQRを読み取って常連登録すると、初回割引クーポンがここに入ります。', '掃描櫃台的 QR 並註冊常客，首次到訪折扣券就會出現在這裡。')) + '</p>' +
      '</div>');
  }

  function renderWallet(data) {
    var w = data.wallet || {};
    var stores = w.stores || [];
    var notices = w.notices || [];
    var noticesHtml = '';
    if (notices.length) {
      noticesHtml = '<div class="fw-card"><p class="fw-eyebrow">' + esc(L5('알림함', 'Inbox', 'Hộp thông báo', 'お知らせ', '通知匣')) + '</p>' +
        notices.map(function (n) {
          return '<div class="fw-notice">' +
            '<div class="fw-notice-h"><b>' + esc(n.title || n.store_name || '') + '</b><em>' + esc(fmtDay(n.created_at)) + '</em></div>' +
            (n.coupon_code ? '<p class="fw-notice-code"><span class="fw-tag gold">' + esc(L5('쿠폰', 'Coupon', 'Mã', 'クーポン', '優惠券')) + '</span> <code>' + esc(n.coupon_code) + '</code></p>' : '') +
            '<p class="fw-notice-b">' + esc(n.body || '') + '</p>' +
            '</div>';
        }).join('') + '</div>';
    }
    var html = topbar() +
      '<div class="fw-card">' +
        '<p class="fw-eyebrow">' + esc(L5('내 쿠폰 지갑', 'My coupon wallet', 'Ví mã của tôi', 'マイクーポン財布', '我的優惠券錢包')) + '</p>' +
        '<h1>' + esc(L5('단골 매장 ' + stores.length + '곳 · 쓸 수 있는 쿠폰 ' + (w.coupon_active || 0) + '장', stores.length + ' regular store(s) · ' + (w.coupon_active || 0) + ' usable coupon(s)', stores.length + ' quán khách quen · ' + (w.coupon_active || 0) + ' mã dùng được', '常連店舗' + stores.length + '店 · 使えるクーポン' + (w.coupon_active || 0) + '枚', '常客店家 ' + stores.length + ' 家 · 可用優惠券 ' + (w.coupon_active || 0) + ' 張')) + '</h1>' +
        '<p class="fw-lead">' + esc(L5('계산할 때 쿠폰을 눌러 매장에 보여 주세요. 매장에서 사용 처리하면 다시 쓸 수 없습니다.', 'When you pay, show the coupon to the store. Once marked as used, it cannot be used again.', 'Khi thanh toán, hãy đưa mã cho quán. Sau khi đánh dấu đã dùng, mã không dùng lại được.', 'お会計の際にクーポンを提示してください。使用済みにすると再利用できません。', '結帳時請出示優惠券。標記為已使用後就無法再次使用。')) + '</p>' +
      '</div>' +
      noticesHtml;
    if (!stores.length) {
      html += '<div class="fw-card"><p class="fw-msg">' + esc(L5('아직 단골 매장이 없습니다. 매장 QR을 찍어 단골이 되어 보세요.', 'No regular stores yet. Scan a store QR to join.', 'Chưa có quán khách quen. Hãy quét QR của quán để đăng ký.', 'まだ常連店舗がありません。店舗のQRを読み取って登録しましょう。', '還沒有常客店家，請掃描店家 QR 加入。')) + '</p></div>';
    }
    stores.forEach(function (st) {
      var s = st.store || {};
      var regular = st.regular || {};
      var coupons = st.coupons || [];
      var active = coupons.filter(function (c) { return c.status === 'issued'; });
      var rest = coupons.filter(function (c) { return c.status !== 'issued'; });
      var cHtml = '';
      if (active.length) {
        cHtml += active.map(function (c) {
          return '<div class="fw-wcoupon">' +
            '<div class="fw-wcoupon-h"><b>' + esc(c.discount_text || '') + '</b><code>' + esc(c.code || '') + '</code></div>' +
            '<p class="fw-wcoupon-m"><span class="fw-tag">' + esc(L5('사용 가능', 'Available', 'Dùng được', '利用可能', '可使用')) + '</span><span>' + esc(L5('유효기간', 'Valid until', 'Hết hạn', '有効期限', '有效期限')) + ' ' + esc(fmtDay(c.valid_until)) + '</span>' + (c.terms ? '<span>' + esc(c.terms) + '</span>' : '') + '</p>' +
            '<div class="fw-wcoupon-acts"><button type="button" class="fw-btn fw-btn-1" data-fw-use="' + esc(c.id) + '">' + esc(L5('사용 처리', 'Mark as used', 'Đánh dấu đã dùng', '使用済みにする', '標記為已使用')) + '</button></div>' +
            '</div>';
        }).join('');
      } else {
        cHtml += '<p class="fw-note">' + esc(L5('지금 쓸 수 있는 쿠폰이 없습니다.', 'No usable coupons right now.', 'Hiện không có mã dùng được.', 'いま使えるクーポンはありません。', '目前沒有可用的優惠券。')) + '</p>';
      }
      if (rest.length) {
        cHtml += rest.map(function (c) {
          var used = c.status === 'redeemed';
          return '<div class="fw-wcoupon is-used">' +
            '<div class="fw-wcoupon-h"><b>' + esc(c.discount_text || '') + '</b><code>' + esc(c.code || '') + '</code></div>' +
            '<p class="fw-wcoupon-m"><span class="fw-tag ' + (used ? 'used' : 'expired') + '">' + esc(used ? L5('사용 완료', 'Used', 'Đã dùng', '使用済み', '已使用') : L5('기간 지남', 'Expired', 'Hết hạn', '期限切れ', '已過期')) + '</span><span>' + esc(L5('유효기간', 'Valid until', 'Hết hạn', '有効期限', '有效期限')) + ' ' + esc(fmtDay(c.valid_until)) + '</span></p>' +
            '</div>';
        }).join('');
      }
      html += '<div class="fw-card fw-wcard">' +
        '<div class="fw-wstore"><b>' + esc(s.name || s.store_key || '') + '</b><em>' + esc(L5('단골 가입', 'Regular since', 'Khách quen từ', '常連登録', '成為常客')) + ' ' + esc(fmtDay(regular.joined_at)) + '</em></div>' +
        (s.city ? '<p class="fw-note" style="margin-top:0">' + esc(s.city) + (s.phone ? ' · ' + esc(s.phone) : '') + '</p>' : '') +
        cHtml +
        (st.invite_link ? '<div class="fw-invite"><span>' + esc(L5('친구에게 쿠폰 공유(초대) — 친구가 가입하면 이 매장 단골 +1', 'Invite a friend — each sign-up adds one regular to this store', 'Mời bạn bè — mỗi lượt đăng ký thêm một khách quen', '友達を招待 — 登録ごとに常連が1人増えます', '邀請朋友 — 每成功註冊就為店家 +1 位常客')) + (regular.invited_by_me ? ' · ' + esc(L5('초대 ' + regular.invited_by_me + '명', regular.invited_by_me + ' invited', 'đã mời ' + regular.invited_by_me, '招待' + regular.invited_by_me + '人', '已邀請 ' + regular.invited_by_me + ' 位')) : '') + '</span>' +
          '<button type="button" class="fw-btn" data-fw-share="' + esc(st.invite_link) + '">' + esc(L5('친구에게 공유', 'Share', 'Chia sẻ', '共有', '分享')) + '</button></div>' : '') +
        '</div>';
    });
    showOverlay(html);
  }

  /* ============================================================
     사장님 — 계산대 전체화면 QR (1순위 기본 동선)
     ============================================================ */
  function closeOwnerQr() {
    var el = document.getElementById('fwOwnerQr');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function showOwnerQr(opts) {
    opts = opts || {};
    var d = opts.data || {};
    if (!d.qr) return false;
    closeOwnerQr();
    var s = d.store || {};
    var offer = d.offer || {};
    var storeName = s.name || opts.storeKey || '';
    var svgUrl = API + '/qr/' + encodeURIComponent(d.qr.token) + '.svg?download=1';
    var el = document.createElement('div');
    el.className = 'fw-oqr';
    el.id = 'fwOwnerQr';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', L5('계산대 QR', 'Counter QR', 'QR tại quầy', 'レジQR', '櫃台 QR'));
    el.innerHTML =
      '<div class="fw-oqr-top">' +
        '<span class="fw-oqr-brand">KAMF · ' + esc(L5('계산대 QR', 'Counter QR', 'QR tại quầy', 'レジQR', '櫃台 QR')) + '</span>' +
        '<button type="button" class="fw-x" data-fw-oqr-close aria-label="' + esc(L5('닫기', 'Close', 'Đóng', '閉じる', '關閉')) + '">✕</button>' +
      '</div>' +
      '<p class="fw-oqr-name">' + esc(storeName) + '</p>' +
      '<p class="fw-oqr-offer">' + esc((offer.label || L5('첫 방문 할인 쿠폰', 'First-visit discount coupon', 'Mã giảm giá lần đầu', '初回来店割引クーポン', '首次到訪折扣券')) + ' ' + (offer.discount_text || '')) +
        '<small>' + esc(L5('단골 등록하면 바로 발급 · 유효 ' + (offer.valid_days || 30) + '일', 'Issued right after joining · valid ' + (offer.valid_days || 30) + ' days', 'Cấp ngay khi đăng ký · hiệu lực ' + (offer.valid_days || 30) + ' ngày', '登録ですぐ発行・有効' + (offer.valid_days || 30) + '日', '註冊後立即發放 · 有效 ' + (offer.valid_days || 30) + ' 天')) + '</small>' +
      '</p>' +
      '<div class="fw-oqr-qr" id="fwOqrBox"></div>' +
      '<p class="fw-oqr-hint">' + esc(L5('계산하실 때 이 화면을 손님에게 보여 주세요. 찍으면 단골 등록과 첫 방문 할인 쿠폰이 바로 나옵니다.', 'Show this screen to the guest at checkout. Scanning it signs them up as a regular and issues the first-visit coupon right away.', 'Khi thanh toán, hãy đưa màn hình này cho khách. Quét là đăng ký khách quen và nhận ngay mã giảm giá lần đầu.', 'お会計のとき、この画面をお客様に見せてください。読み取ると常連登録と初回割引クーポンがすぐに発行されます。', '結帳時請把這個畫面給客人看。掃描後就會立即完成常客註冊並發放首次到訪折扣券。')) + '</p>' +
      '<div class="fw-oqr-acts">' +
        '<button type="button" class="fw-btn" data-fw-oqr-print>' + esc(L5('인쇄용 QR 카드', 'Printable QR card', 'Thẻ QR để in', '印刷用QRカード', '列印用 QR 卡')) + '</button>' +
        '<a class="fw-btn" href="' + esc(svgUrl) + '" target="_blank" rel="noopener">' + esc(L5('QR 이미지 저장', 'Save QR image', 'Lưu ảnh QR', 'QR画像を保存', '儲存 QR 圖片')) + '</a>' +
      '</div>' +
      '<p class="fw-oqr-url">' + esc(d.qr.url) + '</p>';
    document.body.appendChild(el);
    qrSvgInto(el.querySelector('#fwOqrBox'), d.qr.url);
    return true;
  }

  /* 사장님 — 테이블·카운터용 인쇄 카드 */
  function openPrintCard(opts) {
    opts = opts || {};
    var d = opts.data || {};
    if (!d.qr) return;
    var s = d.store || {};
    var offer = d.offer || {};
    var svgUrl = API + '/qr/' + encodeURIComponent(d.qr.token) + '.svg?download=1';
    var inner =
      '<div class="fw-print-hide" style="display:flex;justify-content:space-between;gap:8px;align-items:center">' +
        '<button type="button" class="fw-btn" data-fw-close>' + esc(L5('← 돌아가기', '← Back', '← Quay lại', '← 戻る', '← 返回')) + '</button>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button type="button" class="fw-btn fw-btn-1" data-fw-do-print>' + esc(L5('인쇄하기', 'Print', 'In', '印刷する', '列印')) + '</button>' +
          '<a class="fw-btn" href="' + esc(svgUrl) + '" target="_blank" rel="noopener">' + esc(L5('이미지 저장', 'Save image', 'Lưu ảnh', '画像保存', '儲存圖片')) + '</a>' +
        '</div>' +
      '</div>' +
      '<div class="fw-print-card">' +
        '<p class="fw-eyebrow" style="margin:0">KAMF</p>' +
        '<h2>' + esc(s.name || opts.storeKey || '') + '</h2>' +
        '<div class="fw-pqr" id="fwPrintQr"></div>' +
        '<p class="fw-poffer">' + esc(L5('QR 찍고 단골 등록하면 첫 방문 할인 ' + (offer.discount_text || '') + ' 쿠폰!', 'Scan and join — first-visit ' + (offer.discount_text || '') + ' off coupon!', 'Quét QR và đăng ký — mã giảm ' + (offer.discount_text || '') + ' cho lần đầu!', 'QRを読み取って常連登録で初回割引' + (offer.discount_text || '') + 'クーポン！', '掃描 QR 並註冊常客，領首次到訪 ' + (offer.discount_text || '') + ' 折扣券！')) + '</p>' +
        '<p class="fw-note" style="margin:0">' + esc(L5('계산 전에 찍어 주세요 · 사장님이 확인합니다', 'Scan before you pay · the owner will confirm', 'Hãy quét trước khi thanh toán · chủ quán xác nhận', 'お会計前に読み取ってください・オーナーが確認します', '請在結帳前掃描 · 由老闆確認')) + '</p>' +
        '<p class="fw-purl">' + esc(d.qr.url) + '</p>' +
      '</div>';
    showOverlay(inner);
    qrSvgInto(document.getElementById('fwPrintQr'), d.qr.url);
  }

  /* ---------------- 전역 클릭·키 이벤트 ---------------- */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;

    if (t.closest('[data-fw-wallet]')) {
      var dr = document.getElementById('placeDrawerClose');
      if (dr) dr.click();
      openWallet();
      return;
    }
    if (t.closest('[data-fw-close]')) { closeOverlay(true); return; }
    if (t.closest('[data-fw-oqr-close]')) { closeOwnerQr(); return; }
    if (t.closest('[data-fw-oqr-print]')) {
      if (window.KAMF_FLYWHEEL._lastOwner) {
        closeOwnerQr();
        openPrintCard(window.KAMF_FLYWHEEL._lastOwner);
      }
      return;
    }
    if (t.closest('[data-fw-do-print]')) {
      document.body.classList.add('fw-printing');
      try { window.print(); } catch (e) {}
      setTimeout(function () { document.body.classList.remove('fw-printing'); }, 800);
      return;
    }
    if (t.closest('[data-fw-open-wallet]')) { openWallet(); return; }
    var famBtn = t.closest('[data-fw-family]');
    if (famBtn) { copyText(familyInviteText(), famBtn, L5('가족 초대 링크를 복사했습니다', 'Family invite link copied', 'Đã chép liên kết mời gia đình', '家族招待リンクをコピーしました', '已複製家人邀請連結')); return; }
    var shareBtn = t.closest('[data-fw-share]');
    if (shareBtn) { shareLink(shareBtn.getAttribute('data-fw-share'), shareBtn); return; }
    var useBtn = t.closest('[data-fw-use]');
    if (useBtn) {
      var token = getWalletToken();
      if (!token) return;
      useBtn.disabled = true;
      api('/wallet/coupons/' + encodeURIComponent(useBtn.getAttribute('data-fw-use')) + '/use', { method: 'POST', body: { wallet_token: token } })
        .then(function () { openWallet(); })
        .catch(function () { useBtn.disabled = false; });
      return;
    }
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { closeOwnerQr(); if (overlay && overlay.style.display !== 'none') closeOverlay(true); }
  });
  window.addEventListener('afterprint', function () { document.body.classList.remove('fw-printing'); });

  /* ---------------- 공개 API (owner-crm.js·app.js·/my/ 가 호출) ---------------- */
  window.KAMF_FLYWHEEL = {
    openQrLanding: openQrLanding,
    openWallet: openWallet,
    showOwnerQr: function (opts) {
      window.KAMF_FLYWHEEL._lastOwner = opts || null;
      return showOwnerQr(opts);
    },
    openPrintCard: function (opts) {
      window.KAMF_FLYWHEEL._lastOwner = opts || null;
      openPrintCard(opts);
    },
    closeAll: function () { closeOwnerQr(); closeOverlay(false); },
    apiBase: API,
    apiRoot: API_ROOT,
    qrSvgInto: qrSvgInto,
    getSavedStoreKey: getSavedStoreKey,
    saveStoreKey: saveStoreKey,
    listMyStores: listMyStores,
    resolveStoreKey: resolveStoreKey,
    fetchSummary: fetchSummary,
    ensureSummaryQr: ensureSummaryQr,
    putAutomation: putAutomation,
    familyInviteLink: familyInviteLink,
    familyInviteText: familyInviteText
  };

  /* flywheel.js 는 첫 화면 경량화로 필요할 때 지연 로딩된다 — app.js init() 이 ?qr=·?wallet=1 주소를 보면
     이 스크립트를 받아 오고, 로드 직후(또는 명시 호출 시) boot() 가 한 번만 랜딩·지갑을 연다. */
  var booted = false;
  function boot() {
    if (booted) return;
    booted = true;
    try {
      var p = new URLSearchParams(location.search);
      var qr = p.get('qr');
      if (qr) { openQrLanding(qr, p.get('ref')); return; }
      if (p.get('wallet')) { openWallet(); return; }
    } catch (e) {}
  }
  window.KAMF_FLYWHEEL.boot = boot;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

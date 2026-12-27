/* ============================================================
   kamf.aidodo.kr — 사장님 「자동 CRM」 (5번째 전용 화면, #view-crm)
   ------------------------------------------------------------
   · 손님 장부 : 방문·문진 이력, 선호/주의 메모, 유입 경로 통계
   · 만족도    : 4~5점은 구글 리뷰로, 1~3점은 여기(내부 피드백)에만
   · 안부 인사 : 국내 30·60·90일 + 생일 / 외국인 연 2회(생일+반기)
                 → 모국어 초안 자동 생성 → 미리보기·승인 (발송은 사장님이)
   · 생일 쿠폰 : 생일 초안에 BDAY-XXXXX 자동 발급, 매장에서 사용(Redeem) 처리
   · 매장 격리 : 통합 로그인(SSO) 회원 = 그 매장 소유자일 때만 열린다.
   API: https://api.aidodo.kr/v1/kamf/crm (쿠키 세션 · credentials: include)
   ============================================================ */
(function () {
  'use strict';

  var ORDER = ['ko', 'en', 'vi', 'ja', 'zh'];
  function curLang() {
    var l = document.documentElement.lang || 'ko';
    if (l === 'zh-Hant' || l === 'zh-hant') return 'zh';
    var i = ORDER.indexOf(String(l).split('-')[0]);
    return i >= 0 ? l.split('-')[0] : 'ko';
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
  function nf(n) { return String(n == null ? 0 : n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* 🏭 외국인 근로자 고용 매장 — pay.aidodo.kr 비수탁 급여·본국 송금 파트너 레일 한 줄 (2026-12-20).
     매장 등록(claimCard)과 5단계 플라이휠 상단(qrTab)에서 같은 문구를 쓴다. 법인 설립 후 파트너 제휴 예정·비수탁 경계 유지. */
  function railNoteHtml() {
    return '<div class="rail-note" role="note">' + L5(
      '🏭 <b>근로자 송금, 급여일에 자동으로</b> — 외국인 근로자를 고용한 매장이라면 <a href="https://pay.aidodo.kr/#remittance" target="_blank" rel="noopener">pay.aidodo.kr</a>의 비수탁 급여·본국 송금 파트너 레일(센트비·한패스·GME Remit 제휴 예정)을 복지·정산 옵션으로 함께 안내해 드립니다. 급여일·비율 등록 → 급여 명세·공제액 자동 산출 → 사장님 원클릭 일괄 승인 → 본국 계좌 송금 흐름으로 이어지며, AIDODO는 자금을 보관·송금하지 않고 인가받은 파트너가 송금합니다(법인 설립 후 정식 제휴).',
      '🏭 <b>Worker remittances, automatic on payday</b> — employing foreign workers? We can also walk you through <a href="https://pay.aidodo.kr/#remittance" target="_blank" rel="noopener">pay.aidodo.kr</a> — non-custodial payroll and home-country remittance orchestrated through licensed partner rails (SentBe, Hanpass and GME Remit partnerships planned) as a welfare and settlement option. Register the payday and ratio → payslip and deduction calculated automatically → the owner approves the batch with one click → the money is sent to the home account. AIDODO does not hold or transfer funds; licensed partners handle the remittance, with partnerships planned after incorporation.',
      '🏭 <b>Chuyển tiền của người lao động, tự động vào ngày trả lương</b> — Quán · doanh nghiệp có thuê lao động nước ngoài? Chúng tôi cũng giới thiệu <a href="https://pay.aidodo.kr/#remittance" target="_blank" rel="noopener">pay.aidodo.kr</a> — giải pháp phi lưu ký điều phối lương và chuyển tiền về quê qua đối tác được cấp phép (SentBe, Hanpass, GME Remit — dự kiến hợp tác sau khi thành lập pháp nhân) như một lựa chọn phúc lợi · quyết toán. Đăng ký ngày trả lương · tỷ lệ → tự tính phiếu lương · khoản khấu trừ → chủ quán duyệt hàng loạt một chạm → chuyển về tài khoản ở quê. AIDODO không giữ hay chuyển tiền; đối tác được cấp phép thực hiện.',
      '🏭 <b>従業員の送金は、給料日に自動で</b> — 外国人労働者を雇用する企業・店舗なら <a href="https://pay.aidodo.kr/#remittance" target="_blank" rel="noopener">pay.aidodo.kr</a> の非預託型 給与・本国送金パートナーレール（SentBe・Hanpass・GME Remit、法人設立後に提携予定）も福利・精算オプションとしてご案内します。給料日・割合を登録 → 給与明細・控除額を自動計算 → オーナーのワンクリック一括承認 → 本国口座へ送金、の流れです。AIDODO は資金を保管・送金せず、免許を持つパートナーが送金します。',
      '🏭 <b>員工匯款，發薪日自動完成</b> — 雇用外籍勞工的企業、店家，可一併了解 <a href="https://pay.aidodo.kr/#remittance" target="_blank" rel="noopener">pay.aidodo.kr</a> 的非託管薪資・本國匯款夥伴通道（SentBe、Hanpass、GME Remit，預計法人設立後合作），作為福利·結算選項。登記發薪日與比例 → 自動計算薪資明細與扣款 → 老闆一鍵批次核准 → 匯入本國帳戶。AIDODO 不保管、不匯款，由取得許可的合作夥伴執行。'
    ) + '</div>';
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function pad(n) { return String(n).padStart(2, '0'); }

  var API = String(window.AIDODO_API_BASE || 'https://api.aidodo.kr').replace(/\/+$/, '') + '/v1/kamf/crm';
  var GUEST_BASE = 'https://kamf.aidodo.kr/crm/';

  var SRC_LABEL = {
    google_map: ['구글 지도', 'Google Maps', 'Google Maps', 'Googleマップ', 'Google 地圖'],
    naver_map: ['네이버·카카오', 'Naver·Kakao', 'Naver·Kakao', 'Naver・カカオ', 'Naver、Kakao'],
    sns: ['SNS', 'Social', 'Mạng xã hội', 'SNS', '社群'],
    friend: ['지인 소개', 'A friend', 'Bạn giới thiệu', '知人紹介', '朋友介紹'],
    ai_search: ['AI 검색', 'AI search', 'Tìm kiếm AI', 'AI検索', 'AI 搜尋'],
    walkin: ['지나가다', 'Walk-in', 'Đi ngang', '通りがかり', '路過'],
    other: ['기타', 'Other', 'Khác', 'その他', '其他']
  };
  var RULE_LABEL = {
    birthday: ['생일', 'Birthday', 'Sinh nhật', '誕生日', '生日'],
    dn30: ['30일 안부', '30-day', '30 ngày', '30日', '30 天'],
    dn60: ['60일 안부', '60-day', '60 ngày', '60日', '60 天'],
    dn90: ['90일 안부', '90-day', '90 ngày', '90日', '90 天'],
    semiannual: ['반기 안부', 'Half-year', 'Nửa năm', '半期', '半年'],
    revisit: ['재방문', 'Come back', 'Quay lại', '再訪', '回訪']
  };
  var PART_LABEL_KO = {
    head: '머리', face: '얼굴', neck: '목 앞', neck_back: '목 뒤', shoulder_l: '어깨(왼)', shoulder_r: '어깨(오른)',
    chest: '가슴', abdomen: '배', upper_back: '등 위', mid_back: '등 가운데', lower_back: '허리',
    hip_l: '엉덩이(왼)', hip_r: '엉덩이(오른)', arm_l: '팔(왼)', arm_r: '팔(오른)',
    arm_l_back: '팔 뒤(왼)', arm_r_back: '팔 뒤(오른)', hand_l: '손(왼)', hand_r: '손(오른)',
    thigh_l: '허벅지(왼)', thigh_r: '허벅지(오른)', thigh_l_back: '허벅지 뒤(왼)', thigh_r_back: '허벅지 뒤(오른)',
    knee_l: '무릎(왼)', knee_r: '무릎(오른)', shin_l: '정강이(왼)', shin_r: '정강이(오른)',
    calf_l: '종아리(왼)', calf_r: '종아리(오른)', foot_l: '발(왼)', foot_r: '발(오른)',
    foot_l_back: '발 뒤(왼)', foot_r_back: '발 뒤(오른)'
  };

  var LS_STORE = 'kamf.crm.storeKey';
  function savedStoreKey() { try { return localStorage.getItem(LS_STORE) || ''; } catch (e) { return ''; } }
  function saveStoreKey(k) { try { if (k) localStorage.setItem(LS_STORE, k); } catch (e) {} }
  function myStores() {
    return fetch(String(window.AIDODO_API_BASE || 'https://api.aidodo.kr').replace(/\/+$/, '') + '/v1/kamf/crm/console/my-stores', {
      credentials: 'include', headers: { 'content-type': 'application/json' }, cache: 'no-store'
    }).then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (d) { return (d && d.ok && Array.isArray(d.stores)) ? d.stores : []; })
      .catch(function () { return []; });
  }

  var state = {
    storeKey: '',
    lang: 'ko',
    tab: 'qr',
    data: null,
    fly: null,
    autoShowQr: false,
    loading: false,
    error: null,
    notice: null,
    selectedCustomer: null,
    detail: null,
    editStore: false,
    busy: false
  };

  function t5(arr) {
    var i = ORDER.indexOf(curLang());
    return arr[i >= 0 ? i : 0];
  }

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

  function qStore() { return 'store=' + encodeURIComponent(state.storeKey); }

  /* 매장 키 결정 — 기본값('seoul')을 두지 않는다. 저장된 키 → 내 매장 목록 순서로 찾는다. */
  function resolveStore() {
    if (state.storeKey) return Promise.resolve(state.storeKey);
    var saved = savedStoreKey();
    if (saved) { state.storeKey = saved; return Promise.resolve(saved); }
    return myStores().then(function (list) {
      var k = list && list[0] ? String(list[0].store_key || '') : '';
      if (k) { state.storeKey = k; saveStoreKey(k); }
      return k;
    });
  }

  /* 5단계 플라이휠 현황 — 매장 QR·모집 수·무료 기간·자동 CRM (별도 라우트 /console/flywheel) */
  function loadFly() {
    if (!state.storeKey) return Promise.resolve();
    return api('/console/flywheel?' + qStore())
      .then(function (r) {
        if (r.status === 200 && r.data && r.data.ok) {
          state.fly = r.data;
          if (!r.data.qr) {
            return api('/console/flywheel/qr?' + qStore(), { method: 'POST', body: {} }).then(function (r2) {
              if (r2.status === 200 && r2.data && r2.data.ok) state.fly = r2.data;
            });
          }
        }
      })
      .catch(function () {});
  }

  function openOwnerQr() {
    if (!state.fly || !state.fly.qr) return;
    if (window.KAMF_FLYWHEEL && window.KAMF_FLYWHEEL.showOwnerQr) {
      window.KAMF_FLYWHEEL.showOwnerQr({ storeKey: state.storeKey, data: state.fly, lang: curLang() });
    }
  }

  /* 매장 QR 탭의 「계산대 QR」 카드에 실제 QR 이미지(SVG)를 즉시 그린다. */
  function paintHeroQr() {
    var box = document.getElementById('kflyHeroQr');
    if (!box) return;
    var qr = state.fly && state.fly.qr;
    if (!qr || !qr.url) {
      box.innerHTML = '<span class="kfly-qr-wait">' + esc(L5('QR을 준비하고 있습니다…', 'Preparing your QR…', 'Đang chuẩn bị QR…', 'QRを準備中…', '正在準備 QR…')) + '</span>';
      return;
    }
    box.innerHTML = '';
    if (typeof window.qrcode === 'function') {
      try {
        var q = window.qrcode(0, 'M');
        q.addData(qr.url); q.make();
        box.innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
        return;
      } catch (e) { /* 아래 이미지 폴백 */ }
    }
    var img = document.createElement('img');
    img.src = API + '/qr/' + encodeURIComponent(qr.token) + '.svg';
    img.alt = L5('계산대 QR 코드', 'Counter QR code', 'Mã QR tại quầy', 'レジQRコード', '櫃台 QR 碼');
    img.className = 'kfly-qr-img';
    box.appendChild(img);
  }

  function openPrintCard() {
    if (!state.fly || !state.fly.qr) return;
    if (window.KAMF_FLYWHEEL && window.KAMF_FLYWHEEL.openPrintCard) {
      window.KAMF_FLYWHEEL.openPrintCard({ storeKey: state.storeKey, data: state.fly, lang: curLang() });
    }
  }

  /* ---------------- 데이터 ---------------- */
  function load(silent) {
    if (state.loading) return Promise.resolve();
    state.loading = true;
    if (!silent) { state.error = null; render(); }
    return resolveStore().then(function (key) {
      if (!key) {
        state.loading = false;
        state.error = null;
        state.fly = null;
        state.data = {
          claimed: false, needs_registration: true, store: { store_key: '' }, settings: {},
          stats: {}, sources: [], focus_parts: [], recent_visits: [], customers: [],
          internal_feedback: [], greetings: [], coupons: []
        };
        render();
        return;
      }
      state.storeKey = key;
      return api('/console?' + qStore())
        .then(function (r) {
          state.loading = false;
          if (r.status === 401) { state.error = 'login'; state.data = null; render(); return; }
          if (r.status === 403) { state.error = 'other_owner'; state.data = null; render(); return; }
          if (r.status !== 200 || !r.data.ok) { state.error = 'failed'; render(); return; }
          state.error = null;
          state.data = r.data;
          if (r.data.claimed) {
            saveStoreKey(state.storeKey);
            loadFly().then(function () {
              render();
              if (state.autoShowQr && state.fly && state.fly.qr) {
                state.autoShowQr = false;
                openOwnerQr();
              }
            });
          } else {
            render();
          }
        })
        .catch(function () {
          state.loading = false;
          state.error = 'network';
          render();
        });
    });
  }

  function act(path, opts) {
    if (state.busy) return Promise.resolve(null);
    state.busy = true;
    return api(path, opts).then(function (r) {
      state.busy = false;
      if (r.data && r.data.notice) state.notice = r.data.notice;
      else if (r.data && r.data.error) state.notice = errText(r.data.error);
      return r;
    }).catch(function () {
      state.busy = false;
      state.notice = L5('연결이 잠시 안 됩니다. 다시 시도해 주세요.', 'Connection hiccup. Please try again.', 'Kết nối gián đoạn. Vui lòng thử lại.', '接続が不安定です。もう一度お試しください。', '連線不穩，請再試一次。');
      return null;
    });
  }

  function errText(code) {
    var map = {
      store_owned_by_another_member: L5('다른 계정이 소유한 매장입니다.', 'This store belongs to another account.', 'Quán này thuộc tài khoản khác.', '別のアカウントの店舗です。', '此店屬於其他帳號。'),
      coupon_expired: L5('기간이 지난 쿠폰입니다.', 'This coupon has expired.', 'Mã đã hết hạn.', '期限切れのクーポンです。', '優惠券已過期。'),
      already_redeemed: L5('이미 사용 처리된 쿠폰입니다.', 'This coupon is already used.', 'Mã đã được dùng.', '使用済みのクーポンです。', '此券已使用。'),
      not_authenticated: L5('로그인이 필요합니다.', 'Please sign in.', 'Cần đăng nhập.', 'ログインが必要です。', '需要登入。'),
      validation_failed: L5('입력값을 확인해 주세요.', 'Please check the values.', 'Vui lòng kiểm tra lại.', '入力値を確認してください。', '請確認輸入值。')
    };
    return map[code] || code;
  }

  /* ---------------- 공통 조각 ---------------- */
  function kpi(label, value, sub) {
    return '<div class="kcrm-kpi"><p class="kcrm-kpi-k">' + esc(label) + '</p>' +
      '<p class="kcrm-kpi-v">' + value + '</p>' +
      (sub ? '<p class="kcrm-kpi-s">' + esc(sub) + '</p>' : '') + '</div>';
  }

  function fmtDate(iso, withTime) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    var base = d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
    return withTime ? base + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) : base;
  }
  function fmtDay(value) {
    if (!value) return '—';
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
    return m ? m[1] + '.' + m[2] + '.' + m[3] : String(value);
  }
  function bdayText(md) {
    if (!md) return L5('미등록', 'not set', 'chưa có', '未登録', '未填');
    var p = String(md).split('-');           // md = 'MM-DD'
    var m = String(Number(p[0])), d = String(Number(p[1]));
    return L5(m + '월 ' + d + '일', d + '/' + m, d + '/' + m, m + '月' + d + '日', m + '月' + d + '日');
  }
  function partsText(map) {
    if (!map) return '';
    var out = [];
    ['front', 'back'].forEach(function (side) {
      (map[side] || []).forEach(function (p) {
        out.push((PART_LABEL_KO[p.part] || p.part) + ' ' + (p.intensity || 3));
      });
    });
    return out.join(' · ');
  }
  function greetingCta() {
    return '<a class="kcrm-btn ghost" href="' + esc(GUEST_BASE + '?store=' + encodeURIComponent(state.storeKey) + '&lang=' + curLang()) + '" target="_blank" rel="noopener">' +
      L5('손님 문진 화면 열기', 'Open the guest form', 'Mở trang khách', 'お客様フォームを開く', '開啟顧客表單') + ' ↗</a>';
  }

  /* ---------------- 화면 ---------------- */
  function render() {
    var host = document.getElementById('crmBody');
    if (!host) return;
    var d = state.data;
    var head = '' +
      '<div class="ow-head kcrm-head">' +
        '<p class="eyebrow">' + L5('자동 CRM', 'Automatic CRM', 'CRM tự động', '自動CRM', '自動 CRM') + '</p>' +
        '<h2>' + L5('매장 QR로 단골을 모으고 — 문진·만족도·쿠폰·안부를 자동으로', 'Grow regulars with your store QR — intake, reviews, coupons and hellos on autopilot', 'Thu khách quen bằng QR quán — phiếu khám, đánh giá, mã giảm giá và hỏi thăm tự động', '店舗QRで常連を集め、問診・満足度・クーポン・ご挨拶まで自動で', '用店家 QR 招募常客 — 問診、滿意度、優惠券、問候全自動') + '</h2>' +
        '<p class="ow-lead">' + L5(
          '계산대에서 손님에게 매장 QR을 보여 주면 단골 등록과 첫 방문 할인 쿠폰이 바로 나옵니다. 손님이 QR로 사전 문진을 쓰면 이 화면에 쌓이고, 시술 뒤 만족도(4~5점)는 구글 리뷰로, 아쉬움(1~3점)은 여기로만 들어옵니다. 생일·미방문 안내는 광고 수신에 동의한 검증 단골에게만 준비됩니다.',
          'Show the store QR at the counter and the guest signs up as a regular with a first-visit coupon on the spot. QR intake fills this ledger; after the service, 4–5 stars lead to a Google review while 1–3 stars come only here. Birthday and we-miss-you notes are prepared only for verified regulars who consented to marketing messages.',
          'Đưa QR của quán tại quầy — khách đăng ký khách quen và nhận ngay mã giảm giá lần đầu. Phiếu QR đổ về sổ này; sau khi làm, 4–5 sao dẫn tới đánh giá Google, 1–3 sao chỉ vào đây. Mã sinh nhật và lời hỏi thăm chỉ được chuẩn bị cho khách quen đã xác minh và đồng ý nhận tin.',
          'レジで店舗QRを見せると、常連登録と初回割引クーポンがすぐに出ます。QR問診はこの台帳に貯まり、施術後の4〜5はGoogleクチコミへ、1〜3はここにだけ届きます。誕生日・ご無沙汰のご案内は、広告受信に同意した検証済み常連にだけ用意します。',
          '在櫃台出示店家 QR，客人就會立即完成常客註冊並拿到首次到訪折扣券。QR 問卷會累積到這本帳本；服務後 4～5 星導向 Google 評論，1～3 星只會進到這裡。生日與久未到訪問候只對同意接收廣告訊息的已驗證常客準備。'
        ) + '</p>' +
        '<div class="ow-acts kcrm-acts">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-crm-go="owner">← ' + L5('사장님 홈', 'Owner home', 'Trang chủ', 'オーナーホーム', '老闆首頁') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-crm-refresh>' + L5('새로고침', 'Refresh', 'Làm mới', '更新', '重新整理') + '</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-crm-gen>' + L5('안부 초안 만들기', 'Create hello drafts', 'Tạo lời hỏi thăm', 'ご挨拶の下書きを作る', '建立問候草稿') + '</button>' +
          (d && d.claimed ? greetingCta() : '') +
        '</div>' +
      '</div>';

    var body = '';
    if (state.error === 'login') {
      body = '<article class="ow-card kcrm-empty"><h3>' + L5('로그인이 필요합니다', 'Please sign in', 'Cần đăng nhập', 'ログインが必要です', '需要登入') + '</h3>' +
        '<p class="ow-sub">' + L5('통합 로그인 후 이 화면으로 돌아오면 사장님 매장의 장부가 열립니다.', 'Sign in with the AIDODO account and come back — your store ledger opens.', 'Đăng nhập AIDODO rồi quay lại — sổ của quán sẽ mở.', 'AIDODOにログインして戻ると、店舗の台帳が開きます。', '登入 AIDODO 後回來，就會開啟店家的帳本。') + '</p>' +
        '<a class="btn btn-primary btn-sm" href="https://cloud.aidodo.kr/account/?site=kamf&next=' + encodeURIComponent('https://kamf.aidodo.kr/?mode=owner#crm') + '&lang=' + encodeURIComponent(curLang()) + '">' + L5('통합 로그인', 'Sign in', 'Đăng nhập', 'ログイン', '登入') + '</a></article>';
    } else if (state.error === 'other_owner') {
      body = '<article class="ow-card kcrm-empty"><h3>' + L5('다른 계정이 소유한 매장입니다', 'This store belongs to another account', 'Quán này thuộc tài khoản khác', '別のアカウントの店舗です', '此店屬於其他帳號') + '</h3>' +
        '<p class="ow-sub">' + L5('매장 소유자 계정으로 로그인해야 손님 정보(연락처·생일)를 볼 수 있습니다.', 'Sign in with the store owner account to see guest details.', 'Đăng nhập bằng tài khoản chủ quán để xem thông tin khách.', '店舗オーナーのアカウントでログインするとお客様情報が見られます。', '請用店家擁有者帳號登入才能查看客人資料。') + '</p></article>';
    } else if (state.error) {
      body = '<article class="ow-card kcrm-empty"><h3>' + L5('장부를 불러오지 못했습니다', 'Could not load the ledger', 'Không tải được sổ', '台帳を読み込めませんでした', '無法載入帳本') + '</h3>' +
        '<p class="ow-sub">' + L5('잠시 뒤 새로고침을 눌러 주세요.', 'Please press refresh in a moment.', 'Vui lòng làm mới sau ít phút.', 'しばらくして更新してください。', '請稍後按重新整理。') + '</p>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-crm-refresh>' + L5('새로고침', 'Refresh', 'Làm mới', '更新', '重新整理') + '</button></article>';
    } else if (state.loading && !d) {
      body = '<article class="ow-card kcrm-empty"><p class="ow-sub">' + L5('장부를 불러오는 중…', 'Loading the ledger…', 'Đang tải sổ…', '台帳を読み込み中…', '正在載入帳本…') + '</p></article>';
    } else if (d && d.claimed === false) {
      body = claimCard(d.needs_registration ? { store_key: state.storeKey, langs: ['ko', 'en', 'vi'] } : d);
    } else if (d) {
      body = tabs(d) + '<!--tab-->' + tabBody(d);
    }

    host.innerHTML = head + (state.notice ? '<p class="kcrm-notice" role="status">' + esc(state.notice) + '</p>' : '') + body;
    if (state.notice) setTimeout(function () { var n = $('.kcrm-notice'); if (n) n.textContent = ''; }, 4200);
    state.notice = null;
    if (state.selectedCustomer && state.detail) host.insertAdjacentHTML('beforeend', detailModal());
    if (d && d.claimed && state.tab === 'qr') paintHeroQr();
  }

  function claimCard(d) {
    var s = (d && (d.store || d)) || {};
    return '' +
      '<article class="ow-card kcrm-claim">' +
        '<h3>' + L5('이 매장을 내 매장으로 등록', 'Register this store to my account', 'Đăng ký quán này cho tài khoản của tôi', 'この店舗を私のアカウントに登録', '將此店登記到我的帳號') + '</h3>' +
        '<p class="ow-sub">' + L5(
          '아직 연결된 매장이 없어, 자동 CRM에 매장을 먼저 등록합니다. 아래 매장 정보를 저장하면 이 계정이 소유자로 연결되고, 손님 장부·안부·쿠폰을 쓸 수 있습니다.',
          'No store is linked yet, so register your store for the automatic CRM first. Saving the details below links this account as the owner and unlocks the guest ledger, hello drafts and coupons.',
          'Chưa liên kết quán nên hãy đăng ký quán cho CRM tự động trước. Lưu thông tin bên dưới để liên kết tài khoản này làm chủ quán và mở sổ khách, lời hỏi thăm, mã giảm giá.',
          '連携された店舗がないため、まず自動CRMに店舗を登録します。下の店舗情報を保存すると、このアカウントがオーナーとして紐づき、台帳・ご挨拶・クーポンが使えます。',
          '尚未連動店家，請先為自動 CRM 登記您的店家。儲存下方店家資料後，這個帳號會成為擁有者，即可使用客人帳本、問候與優惠券。'
        ) + '</p>' +
        '<p class="ow-sub kcrm-claim-hint">' + L5('매장 키(store key)는 이 매장을 가리키는 영문·숫자 값입니다. 이미 쓰는 키가 있으면 그대로 넣고, 없으면 기억하기 쉬운 값(예: nhatrang-myshop)으로 정하세요. 매장 키는 나중에 매장 설정에서 바꿀 수 있습니다.', 'The store key is the short English/number code for this store. If you already use one, keep it; otherwise pick something you remember (e.g. nhatrang-myshop). You can change it later in store settings.', 'Khoá quán là mã chữ·số ngắn của quán này. Nếu đã có thì giữ nguyên; nếu chưa, hãy chọn mã dễ nhớ (ví dụ nhatrang-myshop). Có thể đổi sau trong cài đặt quán.', '店舗キーはこの店舗を指す英数字の短いコードです。すでに使っているキーがあればそのまま、なければ覚えやすい値（例：nhatrang-myshop）にしてください。後から店舗設定で変えられます。', '店家代碼是代表這家店的簡短英文、數字代碼。已有就照填，沒有就選個好記的（例如 nhatrang-myshop）。之後可在店家設定變更。') + '</p>' +
        storeForm(s, true) +
        railNoteHtml() +
        '<p class="ow-sub">' + L5('매장을 등록하면 로그인이 곧 동의로 바로 기본 캄프 무료 시작 · 매장 QR 발급 · AI 예약·쿠폰이 열립니다. <a href="https://kamf.aidodo.kr/my/" target="_blank" rel="noopener">KAMF MY ↗</a>', 'Once registered, your sign-in is the consent and it starts free right away — basic KAMF free, counter QR, AI bookings and coupons. <a href="https://kamf.aidodo.kr/my/" target="_blank" rel="noopener">KAMF MY ↗</a>', 'Sau khi đăng ký, đăng nhập là đồng ý và bắt đầu miễn phí ngay — KAMF cơ bản miễn phí, QR quầy, AI đặt chỗ và mã giảm giá. <a href="https://kamf.aidodo.kr/my/" target="_blank" rel="noopener">KAMF MY ↗</a>', '店舗を登録するとログインがそのまま同意となり、基本KAMF無料・レジQR・AI予約・クーポンがすぐ始まります。 <a href="https://kamf.aidodo.kr/my/" target="_blank" rel="noopener">KAMF MY ↗</a>', '註冊店家後，登入即為同意並立即免費開始 —— 基本 KAMF 免費、櫃台 QR、AI 預約與優惠券。 <a href="https://kamf.aidodo.kr/my/" target="_blank" rel="noopener">KAMF MY ↗</a>') + '</p>' +
      '</article>';
  }

  function tabs(d) {
    var items = [
      ['qr', L5('매장 QR · 단골', 'Store QR · regulars', 'QR quán · khách quen', '店舗QR・常連', '店家 QR · 常客')],
      ['ledger', L5('장부 요약', 'Ledger', 'Tổng quan', '台帳サマリー', '帳本摘要')],
      ['customers', L5('손님 장부', 'Guests', 'Khách', 'お客様', '客人')],
      ['greetings', L5('안부 · 쿠폰', 'Hello & coupons', 'Hỏi thăm · Mã', 'ご挨拶・クーポン', '問候 · 優惠券')],
      ['settings', L5('매장 설정', 'Store settings', 'Cài đặt quán', '店舗設定', '店家設定')]
    ];
    var pending = (d.stats && d.stats.greetings_draft) || 0;
    var internal = (d.stats && d.stats.feedback_internal) || 0;
    var recruited = (state.fly && state.fly.recruited && state.fly.recruited.count) || 0;
    return '<div class="kcrm-tabs" role="tablist">' + items.map(function (it) {
      var badge = '';
      if (it[0] === 'qr' && recruited) badge = '<em class="kcrm-badge">' + nf(recruited) + '</em>';
      if (it[0] === 'greetings' && pending) badge = '<em class="kcrm-badge">' + nf(pending) + '</em>';
      if (it[0] === 'ledger' && internal) badge = '<em class="kcrm-badge warn">' + nf(internal) + '</em>';
      return '<button type="button" role="tab" data-crm-tab="' + it[0] + '" class="' + (state.tab === it[0] ? 'is-on' : '') + '" aria-selected="' + (state.tab === it[0] ? 'true' : 'false') + '">' + esc(it[1]) + badge + '</button>';
    }).join('') + '</div>';
  }

  function tabBody(d) {
    if (state.tab === 'qr') return qrTab(d);
    if (state.tab === 'customers') return customersTab(d);
    if (state.tab === 'greetings') return greetingsTab(d);
    if (state.tab === 'settings') return settingsTab(d);
    return ledgerTab(d);
  }

  /* ── 매장 QR · 단골 (5단계 플라이휠 1순위 기본 동선) ── */
  function tLabel(lbl) {
    if (!lbl) return '';
    if (typeof lbl === 'string') return lbl;
    var i = ORDER.indexOf(curLang());
    return lbl[ORDER[i >= 0 ? i : 0]] || lbl.ko || '';
  }
  function maybeQr(b) { return b.bonus_months ? ' · +' + b.bonus_months + L5('개월', 'mo', ' tháng', 'か月', ' 個月') : ''; }

  function qrTab(d) {
    var f = state.fly;
    if (!f) {
      return '<article class="ow-card kcrm-empty"><p class="ow-sub">' + L5('매장 QR 정보를 불러오는 중…', 'Loading your store QR…', 'Đang tải QR của quán…', '店舗QRを読み込み中…', '正在載入店家 QR…') + '</p></article>';
    }
    var qr = f.qr || {};
    var offer = f.offer || {};
    var rec = f.recruited || { count: 0, tiers: [] };
    var free = f.free || {};
    var auto = f.automation || {};
    var apiBase = String(window.AIDODO_API_BASE || 'https://api.aidodo.kr').replace(/\/+$/, '') + '/v1/kamf/crm';
    var svgHref = qr.token ? apiBase + '/qr/' + encodeURIComponent(qr.token) + '.svg?download=1' : '#';
    var next = rec.next_tier;
    var nextLine = next
      ? L5('다음 목표: ' + tLabel(next.label) + '까지 ' + nf(next.remaining) + '명 남았어요.', 'Next: ' + nf(next.remaining) + ' more to ' + tLabel(next.label) + '.', 'Tiếp theo: còn ' + nf(next.remaining) + ' khách để đạt ' + tLabel(next.label) + '.', '次: ' + tLabel(next.label) + 'まであと' + nf(next.remaining) + '人。', '下一個目標：還差 ' + nf(next.remaining) + ' 位達成「' + tLabel(next.label) + '」。')
      : L5('모든 단계를 달성했습니다!', 'All milestones achieved!', 'Đã đạt mọi mốc!', 'すべての段階を達成しました！', '已達成所有階段！');
    var pct = next ? next.percent : 100;
    var tiersHtml = (rec.tiers || []).map(function (t) {
      var icon = t.achieved ? (t.kind === 'extension' ? '🎁' : '🏅') : '⭐';
      return '<div class="kfly-tier' + (t.achieved ? ' is-on' : '') + '">' +
        '<div class="kfly-tier-ico" aria-hidden="true">' + icon + '</div>' +
        '<b>' + esc(tLabel(t.label)) + '</b>' +
        '<em>' + nf(t.count) + L5('명', ' regulars', ' khách', '人', ' 位') + maybeQr(t) + '</em>' +
        '<small>' + (t.achieved ? L5('달성 ✓', 'Achieved ✓', 'Đạt ✓', '達成 ✓', '已達成 ✓') : t.percent + '%') + '</small>' +
        '</div>';
    }).join('');
    var extHist = (free.extensions || []).map(function (e) {
      return '<li>🎁 +' + esc(e.months) + L5('개월 · ', ' month(s) · ', ' tháng · ', 'か月・', ' 個月 · ') + esc(fmtDay(e.before)) + ' → ' + esc(fmtDay(e.after)) + ' (' + esc(String(e.granted_at || '').slice(0, 10)) + ')</li>';
    }).join('');
    var qRows = (auto.recent || []).map(function (q) {
      var kind = q.kind === 'birthday_coupon' ? L5('생일 쿠폰', 'Birthday coupon', 'Mã sinh nhật', '誕生日クーポン', '生日優惠券') : L5('미방문 안내', 'We miss you', 'Hỏi thăm', 'ご無沙汰', '久未到訪問候');
      return '<li><b>' + esc(q.customer_name || L5('손님', 'Guest', 'Khách', 'お客様', '客人')) + '</b><span>' + esc(kind) + '</span>' + (q.coupon_code ? '<span class="kcrm-code">' + esc(q.coupon_code) + '</span>' : '') + '<em>' + esc(fmtDay(q.due_on)) + '</em></li>';
    }).join('');
    var regs = (f.regulars_preview || []).map(function (r) {
      var via = r.via === 'invite' ? L5('친구 초대', 'Friend invite', 'Được mời', '友達の招待', '朋友邀請') : L5('QR 가입', 'QR join', 'Quét QR', 'QR登録', 'QR 註冊');
      var stage = r.stage || 'candidate';
      var stageLbl = stage === 'regular' ? L5('정식 단골', 'regular', 'khách quen chính thức', '正式常連', '正式常客') : stage === 'verified' ? L5('검증 단골', 'verified', 'đã xác minh', '検証済み', '已驗證') : L5('후보', 'candidate', 'ứng viên', '候補', '候選');
      var verifyBtn = stage === 'candidate' ? ' <button type="button" class="btn btn-ghost btn-sm" data-fw-verify="' + esc(r.id) + '">' + L5('단골 확인', 'Verify', 'Xác minh', '確認', '確認') + '</button>' : '';
      return '<li><b>' + esc(r.name || L5('이름 없음', 'No name', 'Không tên', '名前なし', '未填姓名')) + '</b><em>' + esc(via) + ' · ' + esc(fmtDay(r.joined_at)) + ' · ' + esc(stageLbl) + '</em>' + verifyBtn + '</li>';
    }).join('');
    var billing = f.billing || {};
    var candidateNote = rec.candidate_count ? L5(' · 후보 ' + nf(rec.candidate_count) + '명(검증 전)', ' · ' + nf(rec.candidate_count) + ' candidate(s) pending verification', ' · ' + nf(rec.candidate_count) + ' ứng viên chờ xác minh', ' · 候補' + nf(rec.candidate_count) + '人（検証前）', ' · ' + nf(rec.candidate_count) + ' 位候選待驗證') : '';
    var freeUntil = free.free_until ? fmtDay(free.free_until) : '—';

    return '' +
      '<article class="kfly-hero">' +
        '<h3>' + L5('계산대에서 손님에게 이 화면을 보여 주세요', 'Show this screen to the guest at checkout', 'Hãy đưa màn hình này cho khách khi tính tiền', 'お会計のとき、この画面をお客様に見せてください', '結帳時把這個畫面給客人看') + '</h3>' +
        '<p>' + L5('프린터 없이 사장님 휴대폰만 내밀면 됩니다. 손님이 찍으면 단골 등록과 첫 방문 할인 쿠폰이 바로 나옵니다.', 'No printer needed — just hold up your phone. Scanning signs the guest up as a regular and issues the first-visit discount coupon on the spot.', 'Không cần máy in — chỉ đưa điện thoại ra. Khách quét là đăng ký khách quen và nhận ngay mã giảm giá lần đầu.', 'プリンター不要、オーナーのスマホを差し出すだけ。読み取ると常連登録と初回割引クーポンがすぐ出ます。', '不用印表機，拿老闆的手機給客人看就好。掃描後立即完成常客註冊並發放首次到訪折扣券。') + '</p>' +
        '<div class="kfly-hero-qr" id="kflyHeroQr" aria-label="' + esc(L5('계산대 QR 코드', 'Counter QR code', 'Mã QR tại quầy', 'レジQRコード', '櫃台 QR 碼')) + '"><span class="kfly-qr-wait">' + esc(L5('QR을 준비하고 있습니다…', 'Preparing your QR…', 'Đang chuẩn bị QR…', 'QRを準備中…', '正在準備 QR…')) + '</span></div>' +
        '<button type="button" class="kfly-primary" data-fw-show-qr>' + L5('📱 즉시 보여주기 — 전체화면 QR', '📱 Show now — full-screen QR', '📱 Hiển thị ngay — QR toàn màn hình', '📱 すぐ見せる — 全画面QR', '📱 立即顯示 — 全螢幕 QR') + '</button>' +
        '<p class="kfly-hero-sub">' + L5('첫 방문 할인 ', 'First-visit ', 'Giảm giá lần đầu ', '初回割引 ', '首次到訪折扣 ') + esc(offer.discount_text || '') + ' · ' + esc(offer.label || '') + '</p>' +
        '<div class="kfly-subacts">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-fw-print-card>' + L5('🖨️ 테이블·카운터용 인쇄 QR 카드', '🖨️ Printable QR card for tables & counter', '🖨️ Thẻ QR in cho bàn · quầy', '🖨️ テーブル・カウンター用印刷QRカード', '🖨️ 桌子・櫃台用列印 QR 卡') + '</button>' +
          '<a class="btn btn-ghost btn-sm" href="' + esc(svgHref) + '" target="_blank" rel="noopener">' + L5('⬇️ QR 이미지 저장 (SVG)', '⬇️ Save QR image (SVG)', '⬇️ Lưu ảnh QR (SVG)', '⬇️ QR画像を保存 (SVG)', '⬇️ 儲存 QR 圖片 (SVG)') + '</a>' +
        '</div>' +
        (qr.url ? '<div class="kfly-linked"><span class="kfly-link" id="kflyQrUrl">' + esc(qr.url) + '</span>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-fw-copy-qr>' + L5('링크 복사', 'Copy link', 'Sao chép liên kết', 'リンクをコピー', '複製連結') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-fw-rotate-qr>' + L5('QR 재발급', 'Reissue QR', 'Cấp lại QR', 'QR再発行', '重新發行 QR') + '</button></div>' : '') +
        railNoteHtml() +
      '</article>' +

      '<div class="kfly-row">' +
        '<article class="ow-card kcrm-card"><h3>' + L5('단골 모집 현황', 'Regulars recruited', 'Khách quen đã mời', '常連の募集状況', '常客招募現況') + ' <span class="kcrm-count">' + nf(rec.count) + '</span></h3>' +
          '<div class="kfly-count"><b>' + nf(rec.count) + '</b><span>' + L5('명 검증 단골 · 무료 이용 기간', ' verified regular(s) · free period', ' khách quen đã xác minh · thời gian miễn phí', '人（検証済み常連）・無料期間', ' 位已驗證常客 · 免費期間') + ' ' + esc(freeUntil) + L5('까지', '', '', 'まで', '止') + esc(candidateNote) + '</span></div>' +
          '<p class="kfly-next">' + esc(nextLine) + '</p>' +
          '<div class="kfly-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>' +
          '<div class="kfly-tiers">' + tiersHtml + '</div>' +
          '<p class="kfly-free"><b>' + L5('단골 혜택 기준', 'Regular rewards', 'Ưu đãi khách quen', '常連特典の条件', '常客優惠條件') + ':</b> ' + L5('기본 캄프는 <b>계속 무료</b>', 'Basic KAMF stays <b>free</b>', 'KAMF cơ bản <b>miễn phí luôn</b>', '基本KAMFは<b>無料のまま</b>', '基本 KAMF <b>持續免費</b>') + '<br>' +
            '<b>' + L5('검증 단골에게는 쿠폰·혜택으로 보상합니다 (지급 기준은 매장별 설정)', 'Verified regulars earn coupon rewards (criteria set per store)', 'Khách quen đã xác minh nhận mã giảm giá (tiêu chí do từng quán đặt)', '検証済み常連にはクーポン特典（条件は店舗ごとに設定）', '已驗證常客可獲優惠券獎勵（條件由各店設定）') + '<br>' +
            ' ' + L5('검증 단골(verified 이상)만 집계', 'verified regulars only', 'chỉ tính khách đã xác minh', '検証済み常連のみ集計', '僅計已驗證常客') +
            (extHist ? '<ul class="kfly-hist">' + extHist + '</ul>' : '') + '</p>' +
          '<p class="kfly-free">' + L5('유료 추가 기능', 'Paid add-ons', 'Tính năng thêm trả phí', '有料追加機能', '付費加值功能') + ': ' + esc(billing.note || L5('원가가 드는 추가 기능만 실제로 켤 때 기능별 가격을 먼저 표시 — 자동결제 없음 · 사장님이 선택할 때만', 'Only cost-bearing add-ons show a per-feature price before switching on — no auto-charge, only when the owner chooses', 'Chỉ tính năng thêm có chi phí mới hiện giá từng tính năng trước khi bật — không tự động trừ tiền · chỉ khi chủ quán chọn', '原価のかかる追加機能のみ有効にする前に機能別価格を表示 — 自動請求なし・オーナーが選んだときだけ', '只有耗費成本的加值功能會在開啟前先顯示各功能價格 — 無自動扣款 · 只在老闆選擇時')) + '</p>' +
          '<p class="kfly-payconsent">' + (billing.consent
            ? L5('✓ 결제 동의 저장됨 (' + fmtDay(billing.consent.at) + ') — 결제는 사장님이 직접 진행할 때만 시작됩니다(자동결제 없음).', '✓ Payment consent saved (' + fmtDay(billing.consent.at) + ') — payment starts only when you pay yourself (no automatic billing).', '✓ Đã lưu đồng ý thanh toán (' + fmtDay(billing.consent.at) + ') — chỉ thanh toán khi bạn tự thực hiện (không tự động trừ tiền).', '✓ 決済の同意を保存済み（' + fmtDay(billing.consent.at) + '）— 決済はオーナー様がご自身で行うときだけです（自動請求なし）。', '✓ 已儲存付款同意（' + fmtDay(billing.consent.at) + '）—— 只在老闆自行付款時開始（無自動扣款）。')
            : L5('원가가 드는 추가 기능을 실제로 켤 때 기능별 가격을 먼저 표시하고 결제 동의·이용약관·개인정보처리방침을 그때 한 번에 받습니다.', 'When you actually turn on a cost-bearing add-on, its per-feature price is shown first and payment consent, Terms, Privacy Policy are collected together at that time.', 'Khi thực sự bật tính năng thêm có chi phí, giá từng tính năng được hiện trước và đồng ý thanh toán, Điều khoản, Chính sách riêng tư được thu cùng lúc.', '原価のかかる追加機能を実際に有効にするとき、機能別の価格を先に表示し、決済の同意・利用規約・プライバシーポリシーをそのときまとめて伺います。', '實際開啟耗費成本的加值功能時，先顯示該功能價格，並同時收集付款同意、服務條款與隱私權政策。') + ' <button type="button" class="btn btn-ghost btn-sm" data-fw-payconsent>' + L5('결제 동의 보기', 'View payment consent', 'Xem đồng ý thanh toán', '決済の同意を見る', '查看付款同意') + '</button>') + '</p>' +
        '</article>' +

        '<article class="ow-card kcrm-card"><h3>' + L5('자동 CRM — 생일 쿠폰 · 미방문 안내', 'Auto CRM — birthday coupons & dormant guests', 'CRM tự động — mã sinh nhật · khách lâu không đến', '自動CRM — 誕生日クーポン・ご無沙汰', '自動 CRM — 生日券 · 久未到訪問候') + ' <span class="kcrm-tag ' + (auto.enabled ? '' : 'off') + '">' + (auto.enabled ? L5('켜짐 ON', 'On', 'Bật', 'オン', '開啟') : L5('꺼짐 OFF', 'Off', 'Tắt', 'オフ', '關閉')) + '</span></h3>' +
          '<div class="kfly-auto-toggle">' +
            '<span>' + L5('자동 CRM 켜고 끄기', 'Turn automatic CRM on/off', 'Bật / tắt CRM tự động', '自動CRMのON／OFF', '自動 CRM 開關') + '</span>' +
            '<button type="button" class="kfly-switch' + (auto.enabled ? ' is-on' : '') + '" role="switch" aria-checked="' + (auto.enabled ? 'true' : 'false') + '" data-fw-toggle-auto aria-label="' + esc(L5('자동 CRM 켜고 끄기', 'Turn automatic CRM on/off', 'Bật / tắt CRM tự động', '自動CRMのON／OFF', '自動 CRM 開關')) + '"><i aria-hidden="true"></i><b>' + (auto.enabled ? 'ON' : 'OFF') + '</b></button>' +
          '</div>' +
          '<div class="kcrm-form">' +
            '<label class="kfly-auto-opt"><input type="checkbox" id="fwAutoOn"' + (auto.enabled ? ' checked' : '') + '><span>' + L5('자동 CRM 켜기', 'Enable automatic CRM', 'Bật CRM tự động', '自動CRMをオン', '開啟自動 CRM') + '<small>' + L5('광고성 CRM 수신에 동의한 검증 단골에게만 생일 쿠폰·안내를 준비합니다. 외부 유료 문자 없이 앱 내 알림함·쿠폰 지갑 + 동의자 이메일($0)로만 보냅니다.', 'Only verified regulars who consented to marketing CRM get birthday coupons and notes. No paid SMS — in-app inbox and coupon wallet, plus email for consenting guests ($0).', 'Chỉ khách quen đã xác minh và đồng ý nhận tin quảng cáo mới có mã sinh nhật và lời nhắn. Không SMS trả phí — hộp thông báo, ví mã trong ứng dụng và email ($0) cho người đồng ý.', '広告性CRM受信に同意した検証済み常連にだけ誕生日クーポン・ご案内を用意します。有料SMSなしで、アプリ内お知らせ・クーポン財布＋同意者のメール（$0）のみ。', '僅對同意廣告性 CRM 的已驗證常客準備生日券與問候。不使用付費簡訊，只透過 App 通知匣、優惠券錢包與同意者電子郵件（$0）。') + '</small></span></label>' +
            '<label class="kfly-auto-opt"><input type="checkbox" id="fwAutoBirthday"' + (auto.birthday_enabled ? ' checked' : '') + '><span>' + L5('생일 쿠폰 자동 발급', 'Issue birthday coupons automatically', 'Tự cấp mã sinh nhật', '誕生日クーポンを自動発行', '自動發放生日優惠券') + '</span></label>' +
            '<label class="kfly-auto-opt"><input type="checkbox" id="fwAutoDormant"' + (auto.dormant_enabled ? ' checked' : '') + '><span>' + L5('미방문 단골 안내', 'We-miss-you note for dormant regulars', 'Lời hỏi thăm khách lâu không đến', 'ご無沙汰の常連へのご挨拶', '久未到訪常客問候') + '</span></label>' +
            '<label class="kfly-days">' + L5('미방문 기준', 'Dormant after', 'Sau', 'ご無沙汰の基準', '久未到訪基準') + ' <input type="number" id="fwAutoDays" min="7" max="365" value="' + esc(auto.dormant_days || 60) + '"> ' + L5('일', 'days', 'ngày', '日', '天') + '</label>' +
            '<div class="kfly-auto-acts">' +
              '<button type="button" class="btn btn-primary btn-sm" data-fw-save-auto>' + L5('설정 저장', 'Save settings', 'Lưu cài đặt', '設定を保存', '儲存設定') + '</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-fw-run-auto>' + L5('지금 실행', 'Run now', 'Chạy ngay', '今すぐ実行', '立即執行') + '</button>' +
            '</div>' +
            '<p class="ow-note">' + esc(L5('마지막 실행', 'Last run', 'Lần chạy cuối', '最終実行', '上次執行')) + ': ' + esc(auto.last_run_at ? String(auto.last_run_at).replace('T', ' ').slice(0, 16) : L5('아직 없음', 'not yet', 'chưa có', 'まだなし', '尚未執行')) + ' · ' + esc(L5('준비된 메시지 ' + (auto.queued_count || 0) + '건', (auto.queued_count || 0) + ' prepared', (auto.queued_count || 0) + ' lời nhắn sẵn sàng', '準備済み ' + (auto.queued_count || 0) + '件', '已準備 ' + (auto.queued_count || 0) + ' 則')) + '</p>' +
            (qRows ? '<div class="kfly-queue"><h4>' + L5('최근 준비된 메시지', 'Recently prepared', 'Mới chuẩn bị', '最近の準備分', '最近準備的訊息') + '</h4><ul class="kfly-qlist">' + qRows + '</ul></div>' : '') +
          '</div></article>' +
      '</div>' +

      '<article class="ow-card kcrm-card kcrm-wide"><h3>' + L5('최근 단골', 'Recent regulars', 'Khách quen mới', '最近の常連', '最近加入的常客') + (regs ? ' <span class="kcrm-count">' + nf(rec.count) + '</span>' : '') + '</h3>' +
        (regs ? '<ul class="kfly-regs">' + regs + '</ul>' : '<p class="ow-sub">' + L5('아직 단골이 없습니다. 계산대에서 QR을 보여 주면 첫 단골이 여기에 들어옵니다.', 'No regulars yet. Show the QR at the counter and your first regular lands here.', 'Chưa có khách quen. Hãy đưa QR tại quầy để có khách đầu tiên.', 'まだ常連がいません。レジでQRを見せると最初の常連がここに入ります。', '還沒有常客。在櫃台出示 QR，第一位常客就會出現在這裡。') + '</p>') +
      '</article>';
  }

  /* ── 장부 요약 ── */
  function ledgerTab(d) {
    var s = d.stats || {};
    var src = d.sources || [];
    var maxSrc = src.reduce(function (m, x) { return Math.max(m, x.visits); }, 1);
    var kpis = '<div class="kcrm-kpis">' +
      kpi(L5('오늘 방문', 'Today', 'Hôm nay', '本日の来店', '今日到店'), nf(s.visits_today || 0)) +
      kpi(L5('최근 30일', 'Last 30 days', '30 ngày', '直近30日', '近 30 天'), nf(s.visits_30d || 0)) +
      kpi(L5('단골 (2회+)', 'Regulars (2+)', 'Khách quen (2+)', '常連（2回以上）', '常客（2 次以上）'), nf(s.repeat_customers || 0) + '<small> / ' + nf(s.customers_total || 0) + '</small>') +
      kpi(L5('만족도 (4~5점)', 'Happy (4–5)', 'Hài lòng (4–5)', '満足（4〜5）', '滿意（4～5）'), (s.happy_rate == null ? '—' : s.happy_rate + '%'), (s.feedback_total ? nf(s.feedback_happy) + ' / ' + nf(s.feedback_total) : L5('아직 평가 없음', 'no ratings yet', 'chưa có đánh giá', 'まだ評価なし', '尚無評價'))) +
      kpi(L5('수신 동의 손님', 'Consented', 'Đã đồng ý', '受信同意', '已同意'), nf(s.consented_customers || 0), L5('안부를 보낼 수 있는 손님', 'guests we may greet', 'khách có thể nhận', 'ご挨拶できるお客様', '可發問候的客人')) +
      '</div>';

    var srcRows = src.length
      ? src.map(function (x) {
          return '<li><span class="kcrm-src-n">' + esc(t5(SRC_LABEL[x.source] || SRC_LABEL.other)) + '</span>' +
            '<span class="kcrm-src-bar"><i style="width:' + Math.max(4, Math.round((x.visits / maxSrc) * 100)) + '%"></i></span>' +
            '<b>' + nf(x.visits) + '</b><em>' + x.share + '%</em></li>';
        }).join('')
      : '<li class="kcrm-none">' + L5('아직 문진이 없습니다. 손님께 QR을 보여 주세요.', 'No intake yet. Show the QR to a guest.', 'Chưa có phiếu. Hãy đưa QR cho khách.', 'まだ問診がありません。QRをお客様に。', '尚無問診。請讓客人掃 QR。') + '</li>';

    var visits = (d.recent_visits || []).slice(0, 12);
    var visitRows = visits.length
      ? '<div class="rv-table-wrap"><table class="rv-table kcrm-table"><thead><tr>' +
        '<th>' + L5('일시', 'When', 'Thời gian', '日時', '時間') + '</th>' +
        '<th>' + L5('손님', 'Guest', 'Khách', 'お客様', '客人') + '</th>' +
        '<th>' + L5('문진', 'Intake', 'Phiếu', '問診', '問診') + '</th>' +
        '<th>' + L5('유입', 'Source', 'Nguồn', '流入', '來源') + '</th>' +
        '<th>' + L5('만족도', 'Rating', 'Đánh giá', '満足度', '滿意度') + '</th>' +
        '</tr></thead><tbody>' + visits.map(function (v) {
          var rate = v.rating ? '★ ' + v.rating : '—';
          var fb = v.feedback_route === 'internal' ? '<span class="kcrm-tag warn">' + L5('내부', 'internal', 'nội bộ', '内部', '內部') + '</span>' : v.feedback_route === 'review' ? '<span class="kcrm-tag">' + L5('리뷰', 'review', 'review', 'クチコミ', '評論') + '</span>' : '';
          return '<tr>' +
            '<td class="kcrm-nowrap">' + fmtDate(v.created_at, true) + '</td>' +
            '<td><b>' + esc(v.customer_name || L5('이름 없음', 'unnamed', 'không tên', '名前なし', '未具名')) + '</b>' + (v.service ? '<small>' + esc(v.service) + '</small>' : '') + '</td>' +
            '<td class="kcrm-intake">' + esc(partsText(v.body_map) || v.requests || '—') + '</td>' +
            '<td>' + esc(t5(SRC_LABEL[v.source] || SRC_LABEL.other)) + '</td>' +
            '<td class="kcrm-nowrap">' + rate + ' ' + fb + '</td>' +
            '</tr>';
        }).join('') + '</tbody></table></div>'
      : '<p class="ow-note">' + L5('아직 방문 기록이 없습니다.', 'No visits yet.', 'Chưa có lượt đến.', 'まだ来店記録がありません。', '尚無到店紀錄。') + '</p>';

    var internal = d.internal_feedback || [];
    var internalBox = '<article class="ow-card kcrm-card">' +
      '<h3>' + L5('아쉬움 의견 (공개 리뷰 아님)', 'Unhappy feedback (not public)', 'Ý kiến chưa hài lòng (không công khai)', '残念な声（公開されません）', '不滿意見（不會公開）') + '</h3>' +
      '<p class="ow-sub">' + L5('1~3점은 구글 리뷰로 보내지 않고 이곳에만 남깁니다. 연락해서 회복할 기회입니다.', '1–3 stars are not sent to Google — they stay here, a chance to win the guest back.', '1–3 sao không lên Google mà ở lại đây — cơ hội để giành lại khách.', '1〜3はGoogleに行かず、ここにだけ残ります。取り戻す機会です。', '1～3 星不會上 Google，只留在這裡，是挽回客人的機會。') + '</p>' +
      (internal.length
        ? '<ul class="kcrm-fb">' + internal.map(function (f) {
            var handled = Boolean(f.handled_at);
            return '<li class="' + (handled ? 'done' : '') + '">' +
              '<div class="kcrm-fb-h"><b>★ ' + f.rating + '</b><span>' + esc(f.customer_name || L5('이름 없음', 'unnamed', 'không tên', '名前なし', '未具名')) + '</span><em>' + fmtDate(f.created_at, true) + '</em></div>' +
              '<p>' + esc(f.comment || L5('(의견 없이 별점만)', '(rating only)', '(chỉ chấm điểm)', '（評価のみ）', '（僅評分）')) + '</p>' +
              (handled
                ? '<small class="kcrm-ok">' + L5('처리 완료', 'handled', 'đã xử lý', '対応済み', '已處理') + '</small>'
                : '<button type="button" class="btn btn-ghost btn-sm" data-crm-handled="' + esc(f.visit_id) + '">' + L5('처리 완료로 표시', 'Mark handled', 'Đánh dấu đã xử lý', '対応済みにする', '標記為已處理') + '</button>') +
              '</li>';
          }).join('') + '</ul>'
        : '<p class="ow-note">' + L5('아직 아쉬움 의견이 없습니다.', 'No unhappy feedback yet.', 'Chưa có ý kiến chưa hài lòng.', 'まだ残念な声はありません。', '尚無不滿意見。') + '</p>') +
      '</article>';

    var focus = d.focus_parts || [];
    var focusBox = focus.length
      ? '<article class="ow-card kcrm-card"><h3>' + L5('많이 아파하는 부위', 'Most-mentioned areas', 'Vùng hay đau', 'よく挙がる部位', '常被提到的部位') + '</h3>' +
        '<div class="kcrm-chips">' + focus.map(function (f) {
          return '<span class="kcrm-chip"><b>' + esc(PART_LABEL_KO[f.part] || f.part) + '</b> ' + nf(f.count) + L5('회', '', ' lần', '回', ' 次') + (f.max_intensity ? ' · ' + L5('강도 최대 ', 'max ', 'lực tối đa ', '強さ最大', '力道最大 ') + f.max_intensity : '') + '</span>';
        }).join('') + '</div></article>'
      : '';

    return kpis +
      '<div class="kcrm-grid2">' +
        '<article class="ow-card kcrm-card"><h3>' + L5('유입 경로', 'How guests arrive', 'Nguồn khách', '流入経路', '客人來源') + '</h3>' +
          '<p class="ow-sub">' + L5('문진 때 손님이 고른 답입니다. 어디에 힘을 쓸지 정하는 데 쓰세요.', 'What guests picked in the intake — use it to decide where to put effort.', 'Khách chọn trong phiếu — dùng để quyết định đầu tư ở đâu.', '問診でお客様が選んだ答えです。力を入れる場所を決めるのに。', '問診時客人選的答案，用來決定該投入在哪裡。') + '</p>' +
          '<ul class="kcrm-src">' + srcRows + '</ul>' +
        '</article>' +
        (focusBox || '<article class="ow-card kcrm-card"><h3>' + L5('많이 아파하는 부위', 'Most-mentioned areas', 'Vùng hay đau', 'よく挙がる部位', '常被提到的部位') + '</h3><p class="ow-note">' + L5('스파·마사지 매장에서 손님이 고른 부위가 여기에 쌓입니다.', 'For spa and massage stores the areas guests pick appear here.', 'Với spa, vùng khách chọn sẽ hiện ở đây.', 'スパ・マッサージ店では選ばれた部位がここに貯まります。', '水療、按摩店的客人選項會累積在這裡。') + '</p></article>') +
      '</div>' +
      '<article class="ow-card kcrm-card kcrm-wide"><h3>' + L5('최근 방문·문진', 'Recent visits and intake', 'Lượt đến gần đây', '最近の来店・問診', '最近到店與問診') + '</h3>' + visitRows + '</article>' +
      internalBox;
  }

  /* ── 손님 장부 ── */
  function customersTab(d) {
    var list = d.customers || [];
    if (!list.length) {
      return '<article class="ow-card kcrm-empty"><h3>' + L5('아직 손님 장부가 비어 있습니다', 'The guest ledger is empty', 'Sổ khách còn trống', 'お客様台帳はまだ空です', '客人帳本還是空的') + '</h3>' +
        '<p class="ow-sub">' + L5('손님이 QR로 문진을 쓰면 연락처·생일·선호가 여기에 쌓입니다.', 'When a guest fills the QR intake, contact, birthday and preferences appear here.', 'Khi khách điền QR, liên hệ, sinh nhật và sở thích sẽ hiện ở đây.', 'QRで問診を書くと連絡先・誕生日・好みがここに貯まります。', '客人用 QR 填寫後，聯絡方式、生日與偏好會累積在這裡。') + '</p>' +
        greetingCta() + '</article>';
    }
    var rows = list.map(function (c) {
      var consents = [];
      if (c.consent_greeting) consents.push('<span class="kcrm-tag">' + L5('안부', 'hello', 'hỏi thăm', 'ご挨拶', '問候') + '</span>');
      if (c.consent_coupon) consents.push('<span class="kcrm-tag gold">' + L5('쿠폰', 'coupon', 'mã', 'クーポン', '優惠券') + '</span>');
      var focus = (c.prefs && c.prefs.focus ? c.prefs.focus : []).slice(0, 3).map(function (p) { return PART_LABEL_KO[p.part] || p.part; }).join(', ');
      return '<tr data-crm-customer="' + esc(c.id) + '">' +
        '<td><b>' + esc(c.display_name || L5('이름 없음', 'unnamed', 'không tên', '名前なし', '未具名')) + '</b>' +
          (c.contact_value ? '<small>' + esc(c.contact_value) + '</small>' : '') + '</td>' +
        '<td class="kcrm-nowrap">' + (c.visits_count || 1) + L5('회', '', '', '回', ' 次') + '<small>' + fmtDate(c.last_visit_at) + '</small></td>' +
        '<td>' + esc(focus || '—') + '</td>' +
        '<td class="kcrm-nowrap">' + bdayText(c.birthday_md) + '</td>' +
        '<td>' + (consents.join(' ') || '<span class="kcrm-tag off">' + L5('미동의', 'no', 'không', '未同意', '未同意') + '</span>') + '</td>' +
        '<td class="kcrm-nowrap"><button type="button" class="btn btn-ghost btn-sm" data-crm-customer="' + esc(c.id) + '">' + L5('보기', 'Open', 'Xem', '見る', '查看') + '</button></td>' +
        '</tr>';
    }).join('');
    return '<article class="ow-card kcrm-card kcrm-wide">' +
      '<h3>' + L5('손님 장부 ', 'Guest ledger ', 'Sổ khách ', 'お客様台帳 ', '客人帳本 ') + '<span class="kcrm-count">' + nf(list.length) + '</span></h3>' +
      '<p class="ow-sub">' + L5('연락처를 주신 손님만 이름·생일과 함께 쌓입니다. 연락처 없이 온 방문은 위 「최근 방문」에만 남습니다.', 'Only guests who left a contact are listed with name and birthday. Visits without a contact appear only in Recent visits.', 'Chỉ khách để lại liên hệ mới có tên và sinh nhật. Lượt không có liên hệ chỉ nằm ở Lượt đến gần đây.', '連絡先をくれたお客様だけが名前・誕生日とともに残ります。連絡先なしの来店は「最近の来店」にのみ残ります。', '只有留下聯絡方式的客人才會連同姓名、生日記錄。未留聯絡的到店只出現在「最近到店」。') + '</p>' +
      '<div class="rv-table-wrap"><table class="rv-table kcrm-table"><thead><tr>' +
      '<th>' + L5('손님', 'Guest', 'Khách', 'お客様', '客人') + '</th>' +
      '<th>' + L5('방문', 'Visits', 'Lượt', '来店', '到店') + '</th>' +
      '<th>' + L5('선호 부위', 'Focus', 'Vùng ưa thích', '好み部位', '偏好部位') + '</th>' +
      '<th>' + L5('생일', 'Birthday', 'Sinh nhật', '誕生日', '生日') + '</th>' +
      '<th>' + L5('수신', 'Consent', 'Đồng ý', '受信', '接收') + '</th>' +
      '<th></th></tr></thead><tbody>' + rows + '</tbody></table></div></article>';
  }

  function detailModal() {
    var c = state.detail && state.detail.customer;
    var vis = (state.detail && state.detail.visits) || [];
    var grt = (state.detail && state.detail.greetings) || [];
    var cps = (state.detail && state.detail.coupons) || [];
    if (!c) return '';
    var cautions = (c.cautions && c.cautions.items) ? c.cautions.items : [];
    return '<div class="kcrm-modal" role="dialog" aria-modal="true" aria-label="' + esc(c.display_name || 'guest') + '">' +
      '<div class="kcrm-modal-veil" data-crm-close></div>' +
      '<div class="kcrm-modal-card">' +
        '<button type="button" class="kcrm-modal-x" data-crm-close aria-label="' + L5('닫기', 'Close', 'Đóng', '閉じる', '關閉') + '">✕</button>' +
        '<h3>' + esc(c.display_name || L5('이름 없음', 'unnamed', 'không tên', '名前なし', '未具名')) + '</h3>' +
        '<p class="kcrm-modal-meta">' + [c.contact_value, bdayText(c.birthday_md), (c.visits_count || 1) + L5('회 방문', ' visits', ' lần', '回', ' 次')].filter(Boolean).join(' · ') + '</p>' +
        '<p class="kcrm-modal-consent">' +
          (c.consent_greeting ? '<span class="kcrm-tag">' + L5('안부 수신 동의', 'hello consent', 'đồng ý hỏi thăm', 'ご挨拶 同意', '問候同意') + '</span>' : '<span class="kcrm-tag off">' + L5('안부 미동의', 'no hello consent', 'không đồng ý', 'ご挨拶 未同意', '未同意問候') + '</span>') + ' ' +
          (c.consent_coupon ? '<span class="kcrm-tag gold">' + L5('쿠폰 동의', 'coupon consent', 'đồng ý mã', 'クーポン同意', '優惠券同意') + '</span>' : '') +
        '</p>' +
        '<div class="kcrm-modal-grid">' +
          '<div><p class="kcrm-h4">' + L5('방문·문진 이력', 'Visits and intake', 'Lượt và phiếu', '来店・問診履歴', '到店與問診紀錄') + '</p>' +
            (vis.length ? '<ul class="kcrm-tl">' + vis.map(function (v) {
              return '<li><b>' + fmtDate(v.created_at, true) + '</b>' +
                (v.service ? ' · ' + esc(v.service) : '') +
                (v.rating ? ' · ★' + v.rating : '') +
                '<em>' + esc(partsText(v.body_map) || v.requests || '') + '</em></li>';
            }).join('') + '</ul>' : '<p class="ow-note">—</p>') +
            (cps.length ? '<p class="kcrm-h4">' + L5('쿠폰', 'Coupons', 'Mã', 'クーポン', '優惠券') + '</p><ul class="kcrm-tl">' + cps.map(function (x) {
              return '<li><b>' + esc(x.code) + '</b> · ' + esc(x.discount_text) + ' · ' + (x.status === 'redeemed' ? L5('사용', 'used', 'đã dùng', '使用済', '已使用') : x.status === 'expired' ? L5('기간 지남', 'expired', 'hết hạn', '期限切れ', '已過期') : L5('사용 가능', 'valid', 'còn hiệu lực', '利用可', '可使用')) + '<em>' + fmtDay(x.valid_until) + '</em></li>';
            }).join('') + '</ul>' : '') +
            (grt.length ? '<p class="kcrm-h4">' + L5('안부 초안', 'Hello drafts', 'Lời hỏi thăm', 'ご挨拶の下書き', '問候草稿') + '</p><ul class="kcrm-tl">' + grt.slice(0, 5).map(function (x) {
              return '<li><b>' + esc(t5(RULE_LABEL[x.rule] || [x.rule])) + '</b> · ' + esc(statusLabel(x.status)) + '<em>' + fmtDay(x.due_on) + '</em></li>';
            }).join('') + '</ul>' : '') +
          '</div>' +
          '<div>' +
            '<label class="kcrm-field"><span>' + L5('사장님 메모 (선호·응대)', 'Owner memo', 'Ghi chú của chủ quán', 'オーナーメモ', '老闆備註') + '</span>' +
              '<textarea id="crmMemo" rows="4" maxlength="600">' + esc(c.memo || '') + '</textarea></label>' +
            '<label class="kcrm-field"><span>' + L5('주의사항 (한 줄에 하나)', 'Cautions (one per line)', 'Lưu ý (mỗi dòng một ý)', '注意事項（1行に1つ）', '注意事項（一行一項）') + '</span>' +
              '<textarea id="crmCautions" rows="3" maxlength="300">' + esc(cautions.join('\n')) + '</textarea></label>' +
            '<div class="kcrm-mod-row">' +
              '<label class="kcrm-check"><input type="checkbox" id="crmConsentG"' + (c.consent_greeting ? ' checked' : '') + '> <span>' + L5('안부 수신 동의', 'hello consent', 'đồng ý hỏi thăm', 'ご挨拶同意', '問候同意') + '</span></label>' +
              '<label class="kcrm-check"><input type="checkbox" id="crmConsentC"' + (c.consent_coupon ? ' checked' : '') + '> <span>' + L5('쿠폰 동의', 'coupon consent', 'đồng ý mã', 'クーポン同意', '優惠券同意') + '</span></label>' +
            '</div>' +
            '<button type="button" class="btn btn-primary btn-sm" data-crm-save-customer="' + esc(c.id) + '">' + L5('저장', 'Save', 'Lưu', '保存', '儲存') + '</button>' +
          '</div>' +
        '</div>' +
      '</div></div>';
  }

  function statusLabel(st) {
    var map = {
      draft: [L5('초안', 'draft', 'nháp', '下書き', '草稿')],
      approved: [L5('승인됨', 'approved', 'đã duyệt', '承認済み', '已核准')],
      sent: [L5('보냄', 'sent', 'đã gửi', '送信済み', '已送出')],
      skipped: [L5('보내지 않음', 'skipped', 'bỏ qua', '送らない', '不送出')]
    };
    return (map[st] || [st])[0];
  }

  /* ── 안부 · 쿠폰 ── */
  function greetingsTab(d) {
    var drafts = (d.greetings || []).filter(function (g) { return g.status === 'draft'; });
    var others = (d.greetings || []).filter(function (g) { return g.status !== 'draft'; });
    var coupons = d.coupons || [];
    var settings = d.settings || {};

    function greetCard(g, live) {
      var coupon = (d.coupons || []).filter(function (c) { return c.id === g.coupon_id; })[0];
      return '<li class="kcrm-greet ' + esc(g.status) + '">' +
        '<div class="kcrm-greet-h">' +
          '<b>' + esc(g.customer_name || L5('이름 없음', 'unnamed', 'không tên', '名前なし', '未具名')) + '</b>' +
          '<span class="kcrm-tag">' + esc(t5(RULE_LABEL[g.rule] || [g.rule])) + '</span>' +
          '<span class="kcrm-tag lang">' + esc(String(g.lang || 'ko').toUpperCase()) + '</span>' +
          (g.due_on ? '<em>' + fmtDay(g.due_on) + '</em>' : '') +
          '<em>' + esc(statusLabel(g.status)) + '</em>' +
        '</div>' +
        (coupon ? '<p class="kcrm-greet-coupon">🎂 ' + L5('생일 쿠폰', 'birthday coupon', 'mã sinh nhật', '誕生日クーポン', '生日優惠券') + ' <b>' + esc(coupon.code) + '</b> · ' + esc(coupon.discount_text) + ' · ' + fmtDay(coupon.valid_until) + ' ' + (coupon.status === 'redeemed' ? L5('(사용됨)', '(used)', '(đã dùng)', '（使用済）', '（已使用）') : '') + '</p>' : '') +
        '<pre class="kcrm-body">' + esc(g.body) + '</pre>' +
        '<div class="kcrm-greet-acts">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-crm-copy="' + esc(g.id) + '">' + L5('문구 복사', 'Copy text', 'Sao chép', '文面をコピー', '複製文字') + '</button>' +
          (g.contact_value ? '<span class="kcrm-contact">' + esc(g.contact_value) + '</span>' : '<span class="kcrm-contact">' + L5('연락처 없음', 'no contact', 'không có liên hệ', '連絡先なし', '無聯絡方式') + '</span>') +
          (live
            ? '<button type="button" class="btn btn-primary btn-sm" data-crm-approve="' + esc(g.id) + '">' + L5('승인', 'Approve', 'Duyệt', '承認', '核准') + '</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-crm-skip="' + esc(g.id) + '">' + L5('보내지 않음', 'Do not send', 'Không gửi', '送らない', '不送出') + '</button>'
            : (g.status === 'approved' ? '<button type="button" class="btn btn-ghost btn-sm" data-crm-sent="' + esc(g.id) + '">' + L5('보낸 것으로 표시', 'Mark as sent', 'Đánh dấu đã gửi', '送信済みにする', '標記已送出') + '</button>' : '')) +
        '</div>' +
      '</li>';
    }

    var pending = drafts.length
      ? '<ul class="kcrm-greets">' + drafts.map(function (g) { return greetCard(g, true); }).join('') + '</ul>'
      : '<p class="ow-note">' + L5('대기 중인 초안이 없습니다. 「안부 초안 만들기」를 누르면 생일·30·60·90일·외국인 반기 조건에 맞는 손님의 초안이 만들어집니다.', 'No drafts waiting. Press Create hello drafts to build them for birthdays, 30/60/90 days and foreign half-year rules.', 'Không có bản nháp. Nhấn Tạo lời hỏi thăm để tạo theo sinh nhật, 30/60/90 ngày và nửa năm cho khách nước ngoài.', '待機中の下書きはありません。「ご挨拶の下書きを作る」を押すと誕生日・30・60・90日・外国人半期の条件で作られます。', '沒有待處理的草稿。按「建立問候草稿」會依生日、30／60／90 天、外國客半年規則產生。') + '</p>';

    var couponRows = coupons.length
      ? '<div class="rv-table-wrap"><table class="rv-table kcrm-table"><thead><tr>' +
        '<th>' + L5('코드', 'Code', 'Mã', 'コード', '代碼') + '</th>' +
        '<th>' + L5('손님', 'Guest', 'Khách', 'お客様', '客人') + '</th>' +
        '<th>' + L5('할인', 'Discount', 'Giảm', '割引', '折扣') + '</th>' +
        '<th>' + L5('유효기간', 'Valid until', 'Hiệu lực đến', '有効期限', '有效期限') + '</th>' +
        '<th>' + L5('상태', 'Status', 'Trạng thái', '状態', '狀態') + '</th>' +
        '<th></th></tr></thead><tbody>' + coupons.map(function (c) {
          var st = c.status === 'redeemed' ? '<span class="kcrm-tag off">' + L5('사용', 'used', 'đã dùng', '使用済', '已使用') + '</span>'
            : c.status === 'expired' ? '<span class="kcrm-tag warn">' + L5('기간 지남', 'expired', 'hết hạn', '期限切れ', '已過期') + '</span>'
            : '<span class="kcrm-tag gold">' + L5('사용 가능', 'valid', 'còn hiệu lực', '利用可', '可使用') + '</span>';
          return '<tr><td><b class="kcrm-code">' + esc(c.code) + '</b></td>' +
            '<td>' + esc(c.customer_name || '—') + '</td>' +
            '<td class="kcrm-nowrap">' + esc(c.discount_text || '') + '</td>' +
            '<td class="kcrm-nowrap">' + fmtDay(c.valid_until) + '</td>' +
            '<td>' + st + '</td>' +
            '<td class="kcrm-nowrap">' + (c.status === 'issued'
              ? '<button type="button" class="btn btn-ghost btn-sm" data-crm-redeem="' + esc(c.id) + '">' + L5('사용 처리', 'Redeem', 'Đánh dấu dùng', '使用処理', '使用處理') + '</button>'
              : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<p class="ow-note">' + L5('아직 발급된 쿠폰이 없습니다. 생일 초안을 만들면 자동으로 발급됩니다.', 'No coupons yet — they are issued with birthday drafts.', 'Chưa có mã — sẽ phát khi tạo bản nháp sinh nhật.', 'まだクーポンはありません。誕生日の下書きを作ると自動発行されます。', '尚無優惠券。建立生日草稿時會自動發行。') + '</p>';

    var sentList = others.length
      ? '<ul class="kcrm-greets">' + others.slice(0, 8).map(function (g) { return greetCard(g, false); }).join('') + '</ul>'
      : '';

    return '<div class="kcrm-grid2">' +
        '<article class="ow-card kcrm-card"><h3>' + L5('안부 인사 초안 ', 'Hello drafts ', 'Lời hỏi thăm ', 'ご挨拶の下書き ', '問候草稿 ') + '<span class="kcrm-count">' + nf(drafts.length) + '</span></h3>' +
          '<p class="ow-sub">' + L5(
            '국내 단골은 미방문 ' + (settings.domestic_windows || [30, 60, 90]).join('·') + '일과 생일, 외국인 손님은 연 ' + (settings.foreign_per_year || 2) + '회(생일 + 안부)입니다. 수신에 동의한 손님에게만 모국어로 만듭니다.',
            'Regulars: ' + (settings.domestic_windows || [30, 60, 90]).join('/') + ' days without a visit and their birthday. Foreign guests: ' + (settings.foreign_per_year || 2) + ' a year (birthday + hello). Only for guests who consented, in their language.',
            'Khách quen: ' + (settings.domestic_windows || [30, 60, 90]).join('/') + ' ngày không đến và sinh nhật. Khách nước ngoài: ' + (settings.foreign_per_year || 2) + ' lần/năm. Chỉ khách đã đồng ý, bằng tiếng của họ.',
            '常連：未来店' + (settings.domestic_windows || [30, 60, 90]).join('・') + '日と誕生日。外国のお客様：年' + (settings.foreign_per_year || 2) + '回（誕生日＋ご挨拶）。同意したお客様にだけ母語で作ります。',
            '常客：未到店 ' + (settings.domestic_windows || [30, 60, 90]).join('／') + ' 天與生日。外國客：一年 ' + (settings.foreign_per_year || 2) + ' 次（生日＋問候）。只對已同意的客人以母語產生。'
          ) + '</p>' +
          '<div class="pl-actions"><button type="button" class="pl-btn p" data-crm-gen>' + L5('안부 초안 만들기', 'Create drafts', 'Tạo bản nháp', '下書きを作る', '建立草稿') + '</button></div>' +
          pending + '</article>' +
        '<article class="ow-card kcrm-card"><h3>' + L5('생일 할인 쿠폰 장부 ', 'Birthday coupon ledger ', 'Sổ mã sinh nhật ', '誕生日クーポン台帳 ', '生日優惠券帳本 ') + '<span class="kcrm-count">' + nf(coupons.length) + '</span></h3>' +
          '<p class="ow-sub">' + L5(
            '생일 초안에 코드가 들어가고, 손님이 매장에서 보여 주면 여기서 「사용 처리」를 누릅니다. 같은 코드는 두 번 쓸 수 없습니다.',
            'The code goes into the birthday draft; when the guest shows it, press Redeem here. A code cannot be used twice.',
            'Mã nằm trong bản nháp sinh nhật; khi khách đưa, nhấn Đánh dấu dùng. Mã không dùng lại được.',
            '誕生日の下書きにコードが入り、お客様が提示したらここで「使用処理」を押します。同じコードは2回使えません。',
            '代碼會寫進生日草稿；客人出示時在這裡按「使用處理」。同一代碼不能重複使用。'
          ) + '</p>' +
          couponRows +
          (sentList ? '<p class="kcrm-h4">' + L5('승인·발송 기록', 'Approved and sent', 'Đã duyệt và gửi', '承認・送信履歴', '已核准與送出') + '</p>' + sentList : '') +
        '</article>' +
      '</div>';
  }

  /* ── 매장 설정 ── */
  function storeForm(s, claim) {
    s = s || {};
    var kinds = [['spa', '스파 · 마사지', 'Spa · massage'], ['beauty', '미용 · 네일', 'Beauty'], ['food', '음식점', 'Restaurant'], ['retail', '판매', 'Shop'], ['etc', '기타', 'Other']];
    var kindOpts = kinds.map(function (k) {
      return '<option value="' + k[0] + '"' + ((s.kind || 'etc') === k[0] ? ' selected' : '') + '>' + esc(t5([k[1], k[2], k[2], k[1], k[1]])) + '</option>';
    }).join('');
    var langs = ['ko', 'en', 'vi', 'ja', 'zh'];
    var langChecks = langs.map(function (l) {
      var on = !s.langs || s.langs.indexOf(l) >= 0;
      return '<label class="kcrm-check"><input type="checkbox" data-crm-lang="' + l + '"' + (on ? ' checked' : '') + '> <span>' + (l === 'zh' ? '繁' : l.toUpperCase()) + '</span></label>';
    }).join('');
    return '<div class="kcrm-form">' +
      '<div class="kcrm-form-row">' +
        '<label class="kcrm-field"><span>' + L5('매장 키 (주소에 쓰는 값)', 'Store key (used in the link)', 'Khoá quán (dùng trong liên kết)', '店舗キー（リンクに使う値）', '店家代碼（連結用）') + '</span>' +
          '<input id="crmStoreKey" type="text" value="' + esc(s.store_key || state.storeKey || '') + '"' + (claim ? '' : ' readonly') + ' maxlength="80" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(L5('예: nhatrang-myshop', 'e.g. nhatrang-myshop', 'ví dụ: nhatrang-myshop', '例：nhatrang-myshop', '例如：nhatrang-myshop')) + '"></label>' +
        '<label class="kcrm-field"><span>' + L5('매장 이름', 'Store name', 'Tên quán', '店舗名', '店家名稱') + '</span>' +
          '<input id="crmStoreName" type="text" value="' + esc(s.name || '') + '" maxlength="80"></label>' +
      '</div>' +
      '<div class="kcrm-form-row">' +
        '<label class="kcrm-field"><span>' + L5('업종 유형 (문진 방식)', 'Business type (intake form)', 'Loại hình (phiếu)', '業種タイプ（問診）', '業別（問診方式）') + '</span>' +
          '<select id="crmStoreKind">' + kindOpts + '</select></label>' +
        '<label class="kcrm-field"><span>' + L5('도시', 'City', 'Thành phố', '都市', '城市') + '</span>' +
          '<input id="crmStoreCity" type="text" value="' + esc(s.city || '') + '" maxlength="60"></label>' +
      '</div>' +
      '<div class="kcrm-form-row">' +
        '<label class="kcrm-field"><span>' + L5('국가 코드 (예: KR·VN)', 'Country code (e.g. KR, VN)', 'Mã nước (KR, VN)', '国コード（KR・VN）', '國家代碼（KR、VN）') + '</span>' +
          '<input id="crmStoreCountry" type="text" value="' + esc(s.country || '') + '" maxlength="8"></label>' +
        '<label class="kcrm-field"><span>' + L5('매장 전화 (안부 서명에 표시)', 'Store phone (in the signature)', 'Điện thoại quán (chữ ký)', '店舗電話（署名）', '店家電話（署名）') + '</span>' +
          '<input id="crmStorePhone" type="text" value="' + esc(s.phone || '') + '" maxlength="40"></label>' +
      '</div>' +
      '<label class="kcrm-field"><span>' + L5('구글 리뷰 링크 (4~5점 손님에게 안내)', 'Google review link (shown to 4–5 star guests)', 'Liên kết đánh giá Google (cho khách 4–5 sao)', 'Googleクチコミリンク（4〜5のお客様へ）', 'Google 評論連結（給 4～5 星客人）') + '</span>' +
        '<input id="crmStoreReview" type="text" value="' + esc(s.review_url || '') + '" placeholder="https://maps.app.goo.gl/…" maxlength="300"></label>' +
      '<div class="kcrm-field"><span>' + L5('손님 화면 언어', 'Guest form languages', 'Ngôn ngữ cho khách', 'お客様フォームの言語', '顧客表單語言') + '</span>' +
        '<div class="kcrm-langs-row">' + langChecks + '</div></div>' +
      '<button type="button" class="btn btn-primary btn-sm" data-crm-save-store>' + L5('매장 설정 저장', 'Save store settings', 'Lưu cài đặt quán', '店舗設定を保存', '儲存店家設定') + '</button>' +
      '<p class="ow-note">' + L5('저장한 값은 손님 문진 화면·안부 문구·리뷰 안내에 그대로 쓰입니다. 구글 리뷰 링크를 비우면 손님에게 구글 지도 검색으로 안내합니다.', 'These values are used on the guest form, in hello messages and the review step. If the review link is empty, guests are sent to a Google Maps search instead.', 'Các giá trị này dùng cho phiếu khách, lời hỏi thăm và bước đánh giá. Nếu trống, khách sẽ được dẫn tới tìm kiếm Google Maps.', '保存した値はお客様フォーム・ご挨拶文・クチコミ案内にそのまま使われます。クチコミリンクが空ならGoogleマップ検索へ案内します。', '儲存的值會用在顧客表單、問候文字與評論引導。評論連結若留空，會引導到 Google 地圖搜尋。') + '</p>' +
    '</div>';
  }

  function settingsTab(d) {
    var s = d.settings || {};
    var store = d.store || {};
    var qr = GUEST_BASE + '?store=' + encodeURIComponent(state.storeKey) + '&lang=' + curLang();
    var windows = (s.domestic_windows || [30, 60, 90]).join(',');
    return '<div class="kcrm-grid2">' +
        '<article class="ow-card kcrm-card"><h3>' + L5('매장 정보', 'Store details', 'Thông tin quán', '店舗情報', '店家資料') + '</h3>' + storeForm(store, false) + '</article>' +
        '<article class="ow-card kcrm-card"><h3>' + L5('생일 쿠폰 · 안부 주기', 'Birthday coupon and rhythm', 'Mã sinh nhật và nhịp hỏi thăm', '誕生日クーポン・ご挨拶周期', '生日優惠券與問候週期') + '</h3>' +
          '<div class="kcrm-form">' +
            '<label class="kcrm-check"><input type="checkbox" id="crmCouponOn"' + (s.birthday_coupon_enabled ? ' checked' : '') + '> <span>' + L5('생일 손님에게 할인 쿠폰을 자동 발급', 'Issue a birthday discount coupon automatically', 'Tự phát mã giảm giá sinh nhật', '誕生日のお客様に割引クーポンを自動発行', '自動發給生日客人折扣券') + '</span></label>' +
            '<div class="kcrm-form-row">' +
              '<label class="kcrm-field"><span>' + L5('할인 방식', 'Discount type', 'Kiểu giảm', '割引の種類', '折扣方式') + '</span>' +
                '<select id="crmCouponKind"><option value="percent"' + (s.coupon_kind === 'percent' ? ' selected' : '') + '>' + L5('정률 (%)', 'Percent (%)', 'Phần trăm (%)', '定率（%）', '百分比（%）') + '</option>' +
                '<option value="amount"' + (s.coupon_kind === 'amount' ? ' selected' : '') + '>' + L5('정액', 'Fixed amount', 'Số tiền', '定額', '定額') + '</option></select></label>' +
              '<label class="kcrm-field"><span>' + L5('할인 값', 'Discount value', 'Giá trị', '割引値', '折扣值') + '</span>' +
                '<input id="crmCouponValue" type="number" min="0" step="1" value="' + esc(s.coupon_value != null ? s.coupon_value : 10) + '"></label>' +
            '</div>' +
            '<div class="kcrm-form-row">' +
              '<label class="kcrm-field"><span>' + L5('통화', 'Currency', 'Tiền tệ', '通貨', '幣別') + '</span>' +
                '<select id="crmCouponCurrency">' + ['KRW', 'VND', 'JPY', 'USD', 'CNY', 'TWD'].map(function (c) {
                  return '<option value="' + c + '"' + ((s.coupon_currency || 'KRW') === c ? ' selected' : '') + '>' + c + '</option>';
                }).join('') + '</select></label>' +
              '<label class="kcrm-field"><span>' + L5('유효기간 (일)', 'Valid for (days)', 'Hiệu lực (ngày)', '有効期間（日）', '有效期（天）') + '</span>' +
                '<input id="crmCouponDays" type="number" min="1" max="365" value="' + esc(s.coupon_valid_days || 30) + '"></label>' +
            '</div>' +
            '<label class="kcrm-field"><span>' + L5('최소 결제 금액 (선택)', 'Minimum spend (optional)', 'Chi tiêu tối thiểu (không bắt buộc)', '最低利用額（任意）', '最低消費（選填）') + '</span>' +
              '<input id="crmCouponMin" type="number" min="0" step="1000" value="' + esc(s.coupon_min_spend == null ? '' : s.coupon_min_spend) + '"></label>' +
            '<label class="kcrm-field"><span>' + L5('사용 조건 안내 (쿠폰 본문에 그대로)', 'Terms shown on the coupon', 'Điều kiện hiển thị trên mã', '利用条件（クーポン本文に表示）', '使用條件（顯示於優惠券）') + '</span>' +
              '<input id="crmCouponTerms" type="text" maxlength="200" value="' + esc(s.coupon_terms || '') + '" placeholder="' + L5('예) 타 할인 중복 불가 · 현금 결제 시', 'e.g. not with other discounts · cash only', 'ví dụ: không cộng dồn · chỉ tiền mặt', '例）他の割引と併用不可・現金のみ', '例如：不可與其他折扣併用、限現金') + '"></label>' +
            '<div class="kcrm-form-row">' +
              '<label class="kcrm-field"><span>' + L5('국내 단골 안부 (일)', 'Regular hello (days)', 'Hỏi thăm khách quen (ngày)', '常連のご挨拶（日）', '常客問候（天）') + '</span>' +
                '<input id="crmWindows" type="text" value="' + esc(windows) + '" placeholder="30,60,90"></label>' +
              '<label class="kcrm-field"><span>' + L5('외국인 연 횟수', 'Foreign guests per year', 'Khách nước ngoài/năm', '外国のお客様 年回数', '外國客每年次數') + '</span>' +
                '<input id="crmForeign" type="number" min="1" max="4" value="' + esc(s.foreign_per_year || 2) + '"></label>' +
            '</div>' +
            '<label class="kcrm-field"><span>' + L5('생일 미리보기 (일 전)', 'Birthday lead (days)', 'Báo trước sinh nhật (ngày)', '誕生日の事前日数', '生日提前（天）') + '</span>' +
              '<input id="crmLead" type="number" min="0" max="60" value="' + esc(s.greeting_lead_days == null ? 14 : s.greeting_lead_days) + '"></label>' +
            '<button type="button" class="btn btn-primary btn-sm" data-crm-save-settings>' + L5('설정 저장', 'Save settings', 'Lưu cài đặt', '設定を保存', '儲存設定') + '</button>' +
            '<p class="ow-note">' + L5('바꾼 조건은 다음에 만드는 초안부터 적용됩니다. 이미 만든 초안·쿠폰은 그대로 둡니다.', 'New conditions apply to drafts created from then on. Existing drafts and coupons stay as they are.', 'Điều kiện mới áp dụng cho bản nháp tạo sau đó. Bản nháp và mã đã tạo giữ nguyên.', '変更した条件は次に作る下書きから適用されます。既存の下書き・クーポンはそのままです。', '變更後的條件從下次建立的草稿開始套用，既有草稿與優惠券維持不變。') + '</p>' +
          '</div></article>' +
      '</div>' +
      '<article class="ow-card kcrm-card kcrm-wide"><h3>' + L5('손님 문진 QR · 링크', 'Guest intake QR and link', 'QR và liên kết phiếu khách', 'お客様問診QR・リンク', '顧客問診 QR 與連結') + '</h3>' +
        '<p class="ow-sub">' + L5('계산대에 붙여 두면 손님이 기다리는 동안 1분으로 끝냅니다. 언어를 바꾼 링크도 함께 만들 수 있습니다.', 'Put it at the counter — guests finish in a minute while waiting. You can make links for each language.', 'Dán ở quầy — khách hoàn thành trong một phút khi chờ. Có thể tạo liên kết theo ngôn ngữ.', 'レジに貼っておくと、待ち時間に1分で終わります。言語別のリンクも作れます。', '貼在櫃台，客人等候時一分鐘就能完成。也可建立各語言連結。') + '</p>' +
        '<div class="kcrm-qr"><div class="kcrm-qr-box" id="crmQrBox"></div>' +
          '<div class="kcrm-qr-side"><code id="crmQrLink">' + esc(qr) + '</code>' +
            '<div class="kcrm-qr-acts"><button type="button" class="btn btn-ghost btn-sm" data-crm-copy-link>' + L5('링크 복사', 'Copy link', 'Sao chép liên kết', 'リンクをコピー', '複製連結') + '</button>' +
            '<a class="btn btn-ghost btn-sm" href="' + esc(qr) + '" target="_blank" rel="noopener">' + L5('미리보기', 'Preview', 'Xem trước', 'プレビュー', '預覽') + '</a></div>' +
            '<div class="kcrm-qr-langs">' + ['ko', 'en', 'vi', 'ja', 'zh'].map(function (l) {
              var u = GUEST_BASE + '?store=' + encodeURIComponent(state.storeKey) + '&lang=' + l;
              return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + (l === 'zh' ? '繁' : l.toUpperCase()) + '</a>';
            }).join('') + '</div>' +
          '</div></div></article>';
  }

  function paintQr() {
    var box = document.getElementById('crmQrBox');
    if (!box) return;
    var link = document.getElementById('crmQrLink');
    var url = link ? link.textContent : '';
    if (!url) return;
    box.innerHTML = '';
    if (typeof window.qrcode === 'function') {
      try {
        var qr = window.qrcode(0, 'M');
        qr.addData(url);
        qr.make();
        box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 1, scalable: true });
        return;
      } catch (e) { /* 아래 텍스트 폴백 */ }
    }
    var a = document.createElement('a');
    a.href = url;
    a.textContent = 'QR';
    a.target = '_blank';
    a.rel = 'noopener';
    a.className = 'kcrm-qr-fallback';
    box.appendChild(a);
  }

  /* ── 유료 전환 · 결제 동의 (2026-12-21) ──
     무료 시작은 로그인이 곧 동의다. 원가가 드는 유료 추가 기능을 실제로 켤 때만
     결제 동의·이용약관·개인정보처리방침을 한 번에 받는다. */
  function ensurePayConsentModal() {
    var el = document.getElementById('payConsentModal');
    if (el) return el;
    el = document.createElement('div');
    el.className = 'modal';
    el.id = 'payConsentModal';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'payConsentTitle');
    el.hidden = true;
    el.innerHTML = '<div class="modal-veil" data-pc-close></div>' +
      '<div class="modal-card" role="document">' +
        '<div class="modal-head"><div>' +
          '<h3 id="payConsentTitle"></h3>' +
          '<p><b id="payConsentStore"></b> · <span id="payConsentLead"></span></p>' +
        '</div>' +
        '<button type="button" class="modal-x" data-pc-close aria-label="닫기">✕</button></div>' +
        '<div class="modal-body">' +
          '<div class="consent-price" role="note"><b id="payConsentPriceT"></b><span id="payConsentPriceD"></span></div>' +
          '<label class="cbox all"><input type="checkbox" id="payConsentAll"><span><b id="payConsentAllT"></b></span></label>' +
          '<label class="cbox"><input type="checkbox" id="payConsentPayment"><span><b id="payConsentPayT"></b><em id="payConsentPayD"></em></span></label>' +
          '<label class="cbox"><input type="checkbox" id="payConsentTerms"><span><b id="payConsentTermsT"></b><em><a id="payConsentTermsLink" href="https://kamf.aidodo.kr/terms.html" target="_blank" rel="noopener" onclick="event.stopPropagation()"></a></em></span></label>' +
          '<label class="cbox"><input type="checkbox" id="payConsentPrivacy"><span><b id="payConsentPrivacyT"></b><em><a id="payConsentPrivacyLink" href="https://kamf.aidodo.kr/privacy.html" target="_blank" rel="noopener" onclick="event.stopPropagation()"></a></em></span></label>' +
          '<p class="modal-note" id="payConsentNote"></p>' +
          '<p class="consent-err" id="payConsentErr" role="alert" hidden></p>' +
          '<div class="modal-acts">' +
            '<button type="button" class="btn btn-ghost" data-pc-close id="payConsentCancel"></button>' +
            '<button type="button" class="btn btn-primary" id="payConsentSubmit" disabled></button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('[data-pc-close]')) { e.preventDefault(); closePayConsent(); return; }
      if (e.target && e.target.id === 'payConsentSubmit') { e.preventDefault(); submitPayConsent(); }
    });
    el.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'payConsentAll') {
        ['payConsentPayment', 'payConsentTerms', 'payConsentPrivacy'].forEach(function (x) { var c = document.getElementById(x); if (c) c.checked = !!e.target.checked; });
      }
      syncPayConsent();
    });
    return el;
  }
  function syncPayConsent() {
    var ids = ['payConsentPayment', 'payConsentTerms', 'payConsentPrivacy'];
    var allOn = ids.every(function (x) { var c = document.getElementById(x); return c && c.checked; });
    var all = document.getElementById('payConsentAll'); if (all) all.checked = allOn;
    var sub = document.getElementById('payConsentSubmit'); if (sub) sub.disabled = !allOn;
  }
  function closePayConsent() {
    var el = document.getElementById('payConsentModal');
    if (!el) return;
    el.classList.remove('open'); el.hidden = true; document.body.style.overflow = '';
  }
  function openPayConsent() {
    var el = ensurePayConsentModal();
    var store = (state.data && state.data.store) || {};
    var storeName = store.name || (store.name_i18n && store.name_i18n.ko) || state.storeKey || '';
    el.querySelector('#payConsentTitle').textContent = L5('유료 추가 기능 · 결제 동의', 'Paid add-on · payment consent', 'Tính năng thêm trả phí · đồng ý thanh toán', '有料追加機能・決済の同意', '付費加值功能・付款同意');
    el.querySelector('#payConsentStore').textContent = storeName;
    el.querySelector('#payConsentLead').textContent = L5('기본 캄프는 무료입니다. 원가가 드는 추가 기능을 실제로 켤 때 기능별 가격을 먼저 표시하고 아래 동의를 한 번에 받습니다.', 'Basic KAMF is free. When you actually turn on a cost-bearing add-on, its per-feature price is shown first and the consents below are collected together.', 'KAMF cơ bản miễn phí. Khi thực sự bật tính năng thêm có chi phí, giá từng tính năng được hiện trước và các đồng ý dưới đây được thu cùng lúc.', '基本KAMFは無料です。原価のかかる追加機能を実際に有効にするとき、機能別の価格を先に表示し、下の同意をまとめて伺います。', '基本 KAMF 免費。實際開啟耗費成本的加值功能時，先顯示該功能價格，並一次收集下方同意。');
    el.querySelector('#payConsentPriceT').textContent = L5('기능별 가격은 켜기 전에 표시 · 자동결제 없음 · 사장님이 선택할 때만', 'Per-feature price shown before switching on · no auto-charge · only when the owner chooses', 'Giá từng tính năng hiện trước khi bật · không tự động trừ tiền · chỉ khi chủ quán chọn', '機能別の価格は有効にする前に表示 · 自動請求なし · オーナーが選んだときだけ', '各功能價格於開啟前顯示 · 無自動扣款 · 只在老闆選擇時');
    el.querySelector('#payConsentPriceD').textContent = L5('원가가 드는 추가 기능(GEO 정밀 분석·외부 AI 호출·상권·경쟁 리포트·메시지·알림톡 발송 등)에만 적용됩니다. 가격이 정해지지 않은 기능은 먼저 글로 안내합니다.', 'Applies only to cost-bearing add-ons (detailed GEO analysis, external AI calls, market/competitor reports, message/Alimtalk sending and so on). Any feature without a set price is confirmed in writing first.', 'Chỉ áp dụng cho tính năng thêm có chi phí (phân tích GEO chi tiết, gọi AI bên ngoài, báo cáo khu vực/đối thủ, gửi tin nhắn/Alimtalk…). Tính năng chưa có giá sẽ được báo trước bằng văn bản.', '原価のかかる追加機能（GEO精密分析・外部AI呼び出し・商圏／競合レポート・メッセージ／Alimtalk送信など）にのみ適用されます。価格未定の機能は先に書面で案内します。', '只適用於耗費成本的加值功能（GEO 精密分析、呼叫外部 AI、商圈／競爭報告、訊息／Alimtalk 發送等）。尚未定價的功能會先以書面告知。');
    el.querySelector('#payConsentAllT').textContent = L5('전체 동의 (아래 3개 항목)', 'Agree to all (3 items below)', 'Đồng ý tất cả (3 mục dưới)', 'すべて同意（下の3項目）', '全部同意（下方 3 項）');
    el.querySelector('#payConsentPayT').textContent = L5('(필수) 유료 추가 기능 이용료 결제 — 켜기 전 기능별 가격 표시 · 자동결제 없음', '(Required) Paid add-on fee — per-feature price shown before switching on · no auto-charge', '(Bắt buộc) Phí tính năng thêm trả phí — giá từng tính năng hiện trước khi bật · không tự động trừ tiền', '（必須）有料追加機能の利用料 — 有効にする前に機能別価格を表示・自動請求なし', '（必填）付費加值功能使用費 —— 開啟前顯示各功能價格 · 無自動扣款');
    el.querySelector('#payConsentPayD').textContent = L5('기능을 켤 때 표시된 가격으로만 청구됩니다. 자동 결제 없이 사장님이 직접 결제할 때만 시작하며, 청구 전에 별도로 안내합니다.', 'Charged only at the price shown when you switch the feature on. No automatic billing — it starts only when the owner pays, with notice before any charge.', 'Chỉ tính phí theo giá hiển thị khi bật tính năng. Không tự động trừ tiền — chỉ bắt đầu khi chủ quán tự thanh toán, có báo trước khi tính phí.', '機能を有効にするときに表示された価格でのみ請求されます。自動請求はなく、オーナーご自身が支払うときだけ開始し、請求前に別途ご案内します。', '只在開啟功能時以顯示的價格收費。無自動扣款，只有老闆自行付款時才開始，收費前會另行通知。');
    el.querySelector('#payConsentTermsT').textContent = L5('(필수) 이용약관 동의', '(Required) Terms of Service', '(Bắt buộc) Điều khoản dịch vụ', '（必須）利用規約への同意', '（必填）同意服務條款');
    el.querySelector('#payConsentTermsLink').textContent = L5('이용약관 보기', 'View Terms of Service', 'Xem Điều khoản dịch vụ', '利用規約を見る', '查看服務條款');
    el.querySelector('#payConsentPrivacyT').textContent = L5('(필수) 개인정보처리방침 동의', '(Required) Privacy Policy', '(Bắt buộc) Chính sách riêng tư', '（必須）プライバシーポリシーへの同意', '（必填）同意隱私權政策');
    el.querySelector('#payConsentPrivacyLink').textContent = L5('개인정보처리방침 보기', 'View Privacy Policy', 'Xem Chính sách riêng tư', 'プライバシーポリシーを見る', '查看隱私權政策');
    el.querySelector('#payConsentNote').textContent = L5('이 동의는 유료 추가 기능을 켤 때만 받습니다. 기본 캄프 무료 시작에는 별도 동의가 없습니다.', 'This consent is collected only when you turn on a paid add-on. No separate consent at the free basic KAMF start.', 'Đồng ý này chỉ thu khi bật tính năng thêm trả phí. Khi bắt đầu KAMF cơ bản miễn phí không có đồng ý riêng.', 'この同意は有料追加機能を有効にするときだけ伺います。基本KAMFの無料開始では別同意はありません。', '這項同意只在開啟付費加值功能時收集。免費開始基本 KAMF 不需另外同意。');
    el.querySelector('#payConsentCancel').textContent = L5('취소', 'Cancel', 'Hủy', 'キャンセル', '取消');
    el.querySelector('#payConsentSubmit').textContent = L5('동의하고 결제 동의 저장', 'Agree and save payment consent', 'Đồng ý và lưu đồng ý thanh toán', '同意して決済同意を保存', '同意並儲存付款同意');
    var err = el.querySelector('#payConsentErr'); err.hidden = true; err.textContent = '';
    ['payConsentPayment', 'payConsentTerms', 'payConsentPrivacy', 'payConsentAll'].forEach(function (x) { var c = document.getElementById(x); if (c) c.checked = false; });
    syncPayConsent();
    el.hidden = false; el.classList.add('open'); document.body.style.overflow = 'hidden';
    try { el.querySelector('#payConsentAll').focus(); } catch (e) {}
  }
  function submitPayConsent() {
    var err = document.getElementById('payConsentErr');
    var sub = document.getElementById('payConsentSubmit');
    if (!document.getElementById('payConsentPayment').checked || !document.getElementById('payConsentTerms').checked || !document.getElementById('payConsentPrivacy').checked) return;
    sub.disabled = true;
    sub.textContent = L5('저장 중…', 'Saving…', 'Đang lưu…', '保存中…', '儲存中…');
    act('/console/flywheel/payment-consent?' + qStore(), { method: 'POST', body: { payment: true, terms: true, privacy: true } }).then(function (r) {
      if (r && r.status === 200 && r.data && r.data.ok) {
        state.fly = r.data;
        state.notice = r.data.notice || L5('결제 동의를 저장했습니다.', 'Payment consent saved.', 'Đã lưu đồng ý thanh toán.', '決済の同意を保存しました。', '已儲存付款同意。');
        closePayConsent();
        render();
        return;
      }
      if (err) { err.textContent = L5('저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 'Could not save. Please try again shortly.', 'Chưa lưu được. Vui lòng thử lại sau.', '保存できませんでした。しばらくして再試行してください。', '未能儲存，請稍後再試。'); err.hidden = false; }
      sub.disabled = false;
      sub.textContent = L5('동의하고 결제 동의 저장', 'Agree and save payment consent', 'Đồng ý và lưu đồng ý thanh toán', '同意して決済同意を保存', '同意並儲存付款同意');
    });
  }

  /* ---------------- 이벤트 ---------------- */
  function customerDetail(id) {
    state.selectedCustomer = id;
    api('/console/customers/' + encodeURIComponent(id) + '?' + qStore())
      .then(function (r) {
        if (r.status === 200 && r.data.ok) { state.detail = r.data; render(); }
      })
      .catch(function () {});
  }

  function collectStore() {
    var langs = [];
    $$('[data-crm-lang]').forEach(function (c) { if (c.checked) langs.push(c.getAttribute('data-crm-lang')); });
    return {
      store_key: String((document.getElementById('crmStoreKey') || {}).value || state.storeKey || '').trim().toLowerCase(),
      name: (document.getElementById('crmStoreName') || {}).value || '',
      kind: (document.getElementById('crmStoreKind') || {}).value || 'etc',
      city: (document.getElementById('crmStoreCity') || {}).value || '',
      country: (document.getElementById('crmStoreCountry') || {}).value || '',
      phone: (document.getElementById('crmStorePhone') || {}).value || '',
      review_url: (document.getElementById('crmStoreReview') || {}).value || '',
      langs: langs.length ? langs : ['ko']
    };
  }

  function collectSettings() {
    return {
      birthday_coupon_enabled: (document.getElementById('crmCouponOn') || {}).checked,
      coupon_kind: (document.getElementById('crmCouponKind') || {}).value,
      coupon_value: Number((document.getElementById('crmCouponValue') || {}).value),
      coupon_currency: (document.getElementById('crmCouponCurrency') || {}).value,
      coupon_valid_days: Number((document.getElementById('crmCouponDays') || {}).value),
      coupon_min_spend: (document.getElementById('crmCouponMin') || {}).value === '' ? null : Number((document.getElementById('crmCouponMin') || {}).value),
      coupon_terms: (document.getElementById('crmCouponTerms') || {}).value || '',
      domestic_windows: String((document.getElementById('crmWindows') || {}).value || '').split(',').map(Number).filter(Boolean),
      foreign_per_year: Number((document.getElementById('crmForeign') || {}).value),
      greeting_lead_days: Number((document.getElementById('crmLead') || {}).value)
    };
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var host = document.getElementById('crmBody');
    if (!host || !host.contains(t)) return;

    if (t.closest('[data-crm-refresh]')) { load(); return; }
    if (t.closest('[data-crm-go]')) {
      var v = t.closest('[data-crm-go]').getAttribute('data-crm-go');
      var btn = document.querySelector('[data-ow="' + v + '"]');
      if (btn) btn.click();
      return;
    }
    var tab = t.closest('[data-crm-tab]');
    if (tab) {
      state.tab = tab.getAttribute('data-crm-tab');
      state.detail = null;
      state.selectedCustomer = null;
      render();
      if (state.tab === 'settings') paintQr();
      return;
    }
    var gen = t.closest('[data-crm-gen]');
    if (gen) {
      gen.disabled = true;
      act('/console/greetings/generate?' + qStore(), { method: 'POST', body: {} }).then(function () {
        if (gen) gen.disabled = false;
        load(true);
      });
      return;
    }
    var ap = t.closest('[data-crm-approve]');
    if (ap) {
      act('/console/greetings/' + encodeURIComponent(ap.getAttribute('data-crm-approve')) + '/approve?' + qStore(), { method: 'POST', body: {} }).then(function () { load(true); });
      return;
    }
    var sk = t.closest('[data-crm-skip]');
    if (sk) {
      act('/console/greetings/' + encodeURIComponent(sk.getAttribute('data-crm-skip')) + '/skip?' + qStore(), { method: 'POST', body: {} }).then(function () { load(true); });
      return;
    }
    var st = t.closest('[data-crm-sent]');
    if (st) {
      act('/console/greetings/' + encodeURIComponent(st.getAttribute('data-crm-sent')) + '/sent?' + qStore(), { method: 'POST', body: {} }).then(function () { load(true); });
      return;
    }
    var rd = t.closest('[data-crm-redeem]');
    if (rd) {
      act('/console/coupons/' + encodeURIComponent(rd.getAttribute('data-crm-redeem')) + '/redeem?' + qStore(), { method: 'POST', body: {} }).then(function () { load(true); });
      return;
    }
    var hd = t.closest('[data-crm-handled]');
    if (hd) {
      act('/console/visits/' + encodeURIComponent(hd.getAttribute('data-crm-handled')) + '/handled?' + qStore(), { method: 'POST', body: {} }).then(function () { load(true); });
      return;
    }
    var cu = t.closest('[data-crm-customer]');
    if (cu) { customerDetail(cu.getAttribute('data-crm-customer')); return; }
    if (t.closest('[data-crm-close]')) { state.selectedCustomer = null; state.detail = null; render(); return; }
    var sv = t.closest('[data-crm-save-store]');
    if (sv) {
      var cs = collectStore();
      if (!cs.store_key) {
        state.notice = L5('매장 키를 입력해 주세요. (예: nhatrang-myshop)', 'Please enter a store key (e.g. nhatrang-myshop).', 'Hãy nhập khoá quán (ví dụ: nhatrang-myshop).', '店舗キーを入力してください（例：nhatrang-myshop）。', '請輸入店家代碼（例如 nhatrang-myshop）。');
        render();
        var kInp = document.getElementById('crmStoreKey');
        if (kInp) kInp.focus();
        return;
      }
      act('/console/store', { method: 'PUT', body: cs }).then(function (r) {
        if (r && r.status === 200) {
          state.storeKey = cs.store_key;
          saveStoreKey(cs.store_key);
          state.fly = null;
          /* 매장 등록(동의·소유자 연결) 직후 → 매장 QR 탭으로, 전체화면 계산대 QR을 바로 띄운다 */
          if (r.data && r.data.created) {
            state.tab = 'qr';
            state.autoShowQr = true;
            state.notice = L5('매장 등록 완료! 계산대에서 보여 줄 QR 화면을 바로 열었습니다.', 'Store registered! Your counter QR screen is open now.', 'Đã đăng ký quán! Màn hình QR tại quầy vừa mở.', '店舗登録完了！レジで見せるQR画面をすぐ開きました。', '店家註冊完成！已立即開啟櫃台 QR 畫面。');
          }
        }
        load(true);
      });
      return;
    }
    if (t.closest('[data-fw-toggle-auto]')) {
      var tgBtn = t.closest('[data-fw-toggle-auto]');
      var curAuto = (state.fly && state.fly.automation) || {};
      var nextOn = !curAuto.enabled;
      var prevAuto = Object.assign({}, curAuto);
      /* 낙관적 즉시 반영 — 스위치·체크박스·안내 문구가 요청 중에도 같은 값으로 함께 바뀐다(실패 시 되돌림). */
      tgBtn.disabled = true;
      tgBtn.classList.toggle('is-on', nextOn);
      tgBtn.setAttribute('aria-checked', nextOn ? 'true' : 'false');
      var tgB = tgBtn.querySelector('b'); if (tgB) tgB.textContent = nextOn ? 'ON' : 'OFF';
      var tgCb = document.getElementById('fwAutoOn'); if (tgCb) tgCb.checked = nextOn;
      if (state.fly) state.fly = Object.assign({}, state.fly, { automation: Object.assign({}, curAuto, { enabled: nextOn }) });
      act('/console/flywheel/automation?' + qStore(), {
        method: 'PUT',
        body: {
          enabled: nextOn,
          birthday_enabled: curAuto.birthday_enabled !== false,
          dormant_enabled: curAuto.dormant_enabled !== false,
          dormant_days: Number(curAuto.dormant_days || 60)
        }
      }).then(function (r) {
        if (r && r.status === 200 && r.data && r.data.ok) {
          state.fly = r.data;
          state.notice = nextOn
            ? L5('자동 CRM을 켰습니다.', 'Automatic CRM is on.', 'Đã bật CRM tự động.', '自動CRMをオンにしました。', '已開啟自動 CRM。')
            : L5('자동 CRM을 껐습니다.', 'Automatic CRM is off.', 'Đã tắt CRM tự động.', '自動CRMをオフにしました。', '已關閉自動 CRM。');
        } else {
          if (state.fly) state.fly = Object.assign({}, state.fly, { automation: prevAuto });
        }
        load(true);
      }).catch(function () {
        if (state.fly) state.fly = Object.assign({}, state.fly, { automation: prevAuto });
        load(true);
      });
      return;
    }
    var fwShow = t.closest('[data-fw-show-qr]');
    if (fwShow) {
      if (!state.fly) { loadFly().then(function () { openOwnerQr(); }); }
      else openOwnerQr();
      return;
    }
    if (t.closest('[data-fw-print-card]')) { openPrintCard(); return; }
    if (t.closest('[data-fw-payconsent]')) { openPayConsent(); return; }
    var vf = t.closest('[data-fw-verify]');
    if (vf) {
      vf.disabled = true;
      act('/console/flywheel/regulars/' + encodeURIComponent(vf.getAttribute('data-fw-verify')) + '/stage?' + qStore(), {
        method: 'POST',
        body: { stage: 'verified', owner_confirmed: true }
      }).then(function () { load(true); });
      return;
    }
    if (t.closest('[data-fw-copy-qr]')) {
      var qrEl = document.getElementById('kflyQrUrl');
      if (qrEl) copyText(qrEl.textContent, t.closest('[data-fw-copy-qr]'), L5('복사했습니다', 'Copied', 'Đã chép', 'コピーしました', '已複製'));
      return;
    }
    if (t.closest('[data-fw-rotate-qr]')) {
      if (!window.confirm(L5('새 QR을 발급하면 예전에 인쇄한 QR은 더 이상 열리지 않습니다. 계속할까요?', 'Reissuing makes previously printed QR codes stop working. Continue?', 'Cấp lại QR sẽ làm mã QR đã in cũ không dùng được nữa. Tiếp tục?', '再発行すると印刷済みの旧QRは開けなくなります。続けますか？', '重新發行後，先前列印的 QR 將無法使用。要繼續嗎？'))) return;
      act('/console/flywheel/qr/rotate?' + qStore(), { method: 'POST', body: {} }).then(function (r) {
        if (r && r.status === 200 && r.data) { state.fly = r.data; state.notice = r.data.notice || L5('QR을 재발급했습니다.', 'QR reissued.', 'Đã cấp lại QR.', 'QRを再発行しました。', '已重新發行 QR。'); }
        load(true);
      });
      return;
    }
    if (t.closest('[data-fw-save-auto]')) {
      act('/console/flywheel/automation?' + qStore(), {
        method: 'PUT',
        body: {
          enabled: (document.getElementById('fwAutoOn') || {}).checked,
          birthday_enabled: (document.getElementById('fwAutoBirthday') || {}).checked,
          dormant_enabled: (document.getElementById('fwAutoDormant') || {}).checked,
          dormant_days: Number((document.getElementById('fwAutoDays') || {}).value)
        }
      }).then(function () { load(true); });
      return;
    }
    if (t.closest('[data-fw-run-auto]')) {
      var rb = t.closest('[data-fw-run-auto]');
      if (rb) rb.disabled = true;
      act('/console/flywheel/automation/run?' + qStore(), { method: 'POST', body: {} }).then(function (r) {
        if (rb) rb.disabled = false;
        if (r && r.status === 200 && r.data && r.data.ok) {
          if (r.data.run && r.data.run.skipped === 'automation_disabled') state.notice = L5('자동 CRM이 꺼져 있어 실행하지 않았습니다.', 'Automatic CRM is off — nothing was run.', 'CRM tự động đang tắt — chưa chạy.', '自動CRMがオフのため実行していません。', '自動 CRM 已關閉，因此沒有執行。');
          else if (r.data.run) state.notice = L5('준비된 메시지 ' + (r.data.run.created || 0) + '건 (생일 쿠폰 ' + (r.data.run.birthday || 0) + ' · 미방문 안내 ' + (r.data.run.dormant || 0) + ')', (r.data.run.created || 0) + ' prepared (birthday ' + (r.data.run.birthday || 0) + ' · dormant ' + (r.data.run.dormant || 0) + ')', 'Đã chuẩn bị ' + (r.data.run.created || 0) + ' lời nhắn', '準備済み ' + (r.data.run.created || 0) + '件（誕生日' + (r.data.run.birthday || 0) + '・ご無沙汰' + (r.data.run.dormant || 0) + '）', '已準備 ' + (r.data.run.created || 0) + ' 則（生日 ' + (r.data.run.birthday || 0) + ' · 久未到訪 ' + (r.data.run.dormant || 0) + '）');
          state.fly = r.data;
        }
        load(true);
      });
      return;
    }
    var ss = t.closest('[data-crm-save-settings]');
    if (ss) {
      act('/console/settings?' + qStore(), { method: 'PUT', body: collectSettings() }).then(function () { load(true); });
      return;
    }
    var sc = t.closest('[data-crm-save-customer]');
    if (sc) {
      var cautions = String((document.getElementById('crmCautions') || {}).value || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      act('/console/customers/' + encodeURIComponent(sc.getAttribute('data-crm-save-customer')) + '?' + qStore(), {
        method: 'PATCH',
        body: {
          memo: (document.getElementById('crmMemo') || {}).value || '',
          cautions: cautions,
          consent_greeting: (document.getElementById('crmConsentG') || {}).checked,
          consent_coupon: (document.getElementById('crmConsentC') || {}).checked
        }
      }).then(function (r) {
        if (r && r.status === 200) {
          state.notice = L5('저장했습니다.', 'Saved.', 'Đã lưu.', '保存しました。', '已儲存。');
          var id = state.selectedCustomer;
          load(true).then(function () { if (id) customerDetail(id); });
        }
      });
      return;
    }
    var cp = t.closest('[data-crm-copy]');
    if (cp) {
      var gid = cp.getAttribute('data-crm-copy');
      var g = (state.data && state.data.greetings || []).filter(function (x) { return x.id === gid; })[0];
      if (g) copyText(g.body, cp, L5('복사했습니다', 'Copied', 'Đã chép', 'コピーしました', '已複製'));
      return;
    }
    if (t.closest('[data-crm-copy-link]')) {
      var link = document.getElementById('crmQrLink');
      if (link) copyText(link.textContent, t.closest('[data-crm-copy-link]'), L5('복사했습니다', 'Copied', 'Đã chép', 'コピーしました', '已複製'));
      return;
    }
  });

  function copyText(text, btn, doneLabel) {
    function done() {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = doneLabel;
      setTimeout(function () { btn.textContent = old; }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
  }

  /* ---------------- 공개 API ---------------- */
  window.KAMF_OWNER_CRM = {
    render: function (opts) {
      opts = opts || {};
      if (opts.storeKey && opts.storeKey !== state.storeKey) {
        state.storeKey = opts.storeKey;
        saveStoreKey(opts.storeKey);
        state.fly = null;
        state.data = null;
      }
      var host = document.getElementById('crmBody');
      if (!host) return;
      if (state.tab === 'settings') setTimeout(paintQr, 30);
      if (!state.data || opts.force) load();
      else render();
    },
    setStore: function (key) {
      if (key && key !== state.storeKey) {
        state.storeKey = key;
        saveStoreKey(key);
        state.data = null;
        state.fly = null;
        state.detail = null;
        state.selectedCustomer = null;
        load();
      }
    },
    state: state
  };
})();

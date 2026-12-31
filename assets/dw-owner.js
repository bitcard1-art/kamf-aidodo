/* ══════════════════════════════════════════════════════════════════════
   디자인웍스 사장님 모드 — KAMF 사장님 화면(내부·외부 AI 매니저) 연결 (2026-12-27)
   · 매장 키: indeco-design (디자인웍스 · 구 인데코디자인)
   · 사장님 화면 ?mode=owner&store_key=indeco-design 으로 들어오면 이 모듈이
     사장님 홈·서랍을 디자인웍스 전용으로 그리고, 아래 4개 화면을 붙인다.
       dwprice  단가표·가격 세팅        → PUT /v1/kamf/design-works/indeco-design/config  (실제 저장 · 공개 가견적 반영)
       dwmedia  시공 사진·영상 관리     → PUT config / POST media / DELETE media/:id       (실제 저장 · 공개 페이지 반영)
       dwcam    현장 카메라·시선 센서   → 설정 미리보기만 저장 (시범 준비 중 · 설정 미리보기)
       dwmusic  음악 리모컨             → 설정 미리보기만 저장 (시범 준비 중 · 설정 미리보기)
   · 공개 읽기(설정·미디어)는 /design-works/quote-calc.js · dw-live.js 가 같은 API 를 읽는다.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.KAMF_DW_OWNER) return; /* 두 경로(index.html 인라인 로더 · app.js 지연 로더)에서 한 번만 실행 */
  var STORE_KEY = 'indeco-design';
  /* 2026-12-31 — 현장 카메라·시선 센서 / 음악 리모컨 비노출 플래그. 아래 구현·화면 코드는 그대로 두고,
     다시 켤 때 이 값만 true 로 바꾼다(메뉴·홈·라우팅이 함께 열린다). */
  var ENABLE_CAM_MUSIC = false;
  var API = String(window.AIDODO_API_BASE || 'https://api.aidodo.kr').replace(/\/+$/, '');
  var CFG_URL = API + '/v1/kamf/design-works/' + STORE_KEY + '/config';
  var MEDIA_URL = API + '/v1/kamf/design-works/' + STORE_KEY + '/media';
  var STORE_URL = API + '/v1/kamf/stores/' + STORE_KEY;
  var RULES_URL = '/design-works/quote-rules.json';
  var PUBLIC_URL = '/design-works/';

  var st = {
    loading: false, loaded: false, error: '', cfg: null, updated_at: null, store: null, rules: null,
    axis: '', view: '', busy: false, editMode: 'confirm', editMusic: null, editCam: null
  };

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function nf(n) { return String(n == null ? 0 : n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function man(n) {
    var v = Math.round(Number(n) / 10000);
    if (!isFinite(v)) return '0만';
    if (v >= 10000) { var e = Math.floor(v / 10000), r = v % 10000; return e + '억' + (r ? ' ' + nf(r) + '만' : ''); }
    return nf(v) + '만';
  }
  function stamp(iso) {
    if (!iso) return '';
    try {
      var d = new Date(iso);
      var p = function (x) { return String(x).padStart(2, '0'); };
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    } catch (e) { return ''; }
  }
  function toastMsg(msg) {
    try { if (typeof window.toast === 'function') { window.toast(msg); return; } } catch (e) {}
    try {
      var el = document.getElementById('dwToast');
      if (!el) {
        el = document.createElement('div'); el.id = 'dwToast';
        el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:300;max-width:calc(100vw - 32px);padding:11px 16px;border-radius:12px;background:#123D36;color:#fff;font-size:13.5px;font-weight:750;line-height:1.5;box-shadow:0 8px 30px rgba(0,0,0,.25)';
        document.body.appendChild(el);
      }
      el.textContent = msg; el.hidden = false;
      clearTimeout(el._t); el._t = setTimeout(function () { el.hidden = true; }, 3200);
    } catch (e2) {}
  }

  function activeStoreKey() {
    try {
      var sp = new URLSearchParams(location.search);
      var k = String(sp.get('store_key') || '').trim().toLowerCase();
      if (k === 'indeco-design' || k === 'design-works') return STORE_KEY;
    } catch (e) {}
    return null;
  }
  function isActive() { return activeStoreKey() === STORE_KEY; }
  function storeName() {
    if (st.store && st.store.name) return st.store.name;
    return '디자인웍스 (구 인데코디자인)';
  }

  // ── 기본값 (공개 페이지의 정적 내용과 같은 값) ─────────────────────
  function defaultMedia() {
    return {
      photos: [
        { id: 'p-design3d', title: '1. 설계 3D 모델링', caption: '시공 전 입면·매스 설계안', alt: '디자인웍스 시공 단독주택 3D 설계 모델링', src: '/design-works/img/01-design-3d.jpg', visible: true },
        { id: 'p-excavation', title: '2. 터파기·굴착', caption: '현장 드론 촬영', alt: '디자인웍스 시공 현장 터파기 드론 촬영', src: '/design-works/img/02-excavation.jpg', visible: true },
        { id: 'p-frame', title: '3. 골조 공사', caption: '현장 드론 촬영', alt: '디자인웍스 시공 현장 골조 공사 드론 촬영', src: '/design-works/img/03-frame.jpg', visible: true },
        { id: 'p-complete', title: '4. 준공', caption: '완공 드론 촬영 — 안뜰과 외벽', alt: '디자인웍스 준공 단독주택 드론 촬영', src: '/design-works/img/04-complete.jpg', visible: true },
        { id: 'p-night', title: '5. 야경 외관', caption: '담장 조명과 외관', alt: '디자인웍스 시공 단독주택 야경', src: '/design-works/img/05-night.jpg', visible: true },
        { id: 'p-dining', title: '6. 다이닝룸', caption: '원목 식탁과 큰 창', alt: '디자인웍스 시공 단독주택 다이닝룸', src: '/design-works/img/06-dining.jpg', tall: true, visible: true }
      ],
      videos: [
        { id: 'v-buildrecord', title: '우리 집 짓는 기록 — 시공 사례 예시 영상 (3분 16초)', caption: '부지 항공 사진 → 손으로 그린 평면 → 외관 디자인 → 굴착·골조·외관 공사 → 내부 마감 → 완성된 집·야경 (이영도 의장 실제 건축 사진 기반 예시 영상)', src: '/design-works/img/build-record.mp4', poster: '/design-works/img/build-record-poster.jpg', visible: true }
      ]
    };
  }
  function defaultCamera() {
    return {
      enabled: false,
      sites: [
        { name: '익산시 덕기동 상가주택 신축현장', zone: 'work', camera: 'usb', signals: { progress: true, material: true, delay: true } },
        { name: '전북 완주 주택', zone: 'entrance', camera: 'poe', signals: { progress: true, material: false, delay: true } }
      ]
    };
  }
  var MUSIC_SIGNALS = [
    ['quiet', '조용함', '한산한 시간 — 차분한 배경음', false],
    ['peak', '피크타임', '손님이 몰릴 때 — 리듬 있는 곡', false],
    ['rain', '비 오는 날', '비 오는 날 — 잔잔한 플레이리스트', false],
    ['birthday', '생일 축하 (케이크·촛불 감지)', '케이크·촛불을 시선 센서가 감지 (사진 저장 0)', true]
  ];
  var MUSIC_SERVICES = [['youtube', '유튜브 뮤직'], ['genie', '지니'], ['spotify', '스포티파이'], ['other', '기타']];
  function defaultMusic() {
    return {
      mode: 'confirm',
      signals: {
        quiet: { service: 'youtube', playlist: '' },
        peak: { service: 'youtube', playlist: '' },
        rain: { service: 'youtube', playlist: '' },
        birthday: { service: 'youtube', playlist: '' }
      }
    };
  }
  function mediaNow() {
    if (st.cfg && st.cfg.media && Array.isArray(st.cfg.media.photos)) return st.cfg.media;
    return defaultMedia();
  }
  function cameraNow() {
    var c = st.cfg && st.cfg.camera;
    if (!c || typeof c !== 'object') return defaultCamera();
    return { enabled: !!c.enabled, sites: Array.isArray(c.sites) ? c.sites : [] };
  }
  function musicNow() {
    var m = st.cfg && st.cfg.music;
    var d = defaultMusic();
    if (!m || typeof m !== 'object') return d;
    var out = { mode: m.mode === 'auto' ? 'auto' : 'confirm', signals: {} };
    MUSIC_SIGNALS.forEach(function (s) {
      var src = (m.signals && m.signals[s[0]]) || {};
      out.signals[s[0]] = { service: src.service || 'youtube', playlist: src.playlist || '' };
    });
    return out;
  }
  function priceNow() {
    var rules = st.rules;
    var out = { range_pct: (rules && rules.calc && rules.calc.range_pct) || 10, types: [] };
    if (!rules || !Array.isArray(rules.types)) return out;
    var ov = (st.cfg && st.cfg.pricing) || null;
    if (ov && ov.range_pct) out.range_pct = ov.range_pct;
    out.types = rules.types.map(function (t) {
      var o = (ov && ov.types && ov.types[t.id]) || {};
      return {
        id: t.id, label: t.label, base_py: t.base_py,
        base_per_py: t.reported_per_py,
        per_py: o.per_py || t.reported_per_py,
        window_per_py: o.window_per_py || (t.options && t.options.window && t.options.window.per_py) || 0,
        bathroom_unit: o.bathroom_unit || (t.options && t.options.bathroom && t.options.bathroom.unit_amount) || 0,
        has_window: !!(t.options && t.options.window),
        has_bath: t.id !== 'house_newbuild' && !!(t.options && t.options.bathroom),
        overridden: !!o.per_py
      };
    });
    return out;
  }

  // ── API ───────────────────────────────────────────────────────────
  function apiJson(res) { return res.json().catch(function () { return {}; }).then(function (j) { return { ok: res.ok, status: res.status, body: j || {} }; }); }
  function apiGet(url) {
    return fetch(url, { credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' } }).then(apiJson);
  }
  function saveConfig(patch) {
    return fetch(CFG_URL, {
      method: 'PUT', credentials: 'include',
      headers: { 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(patch)
    }).then(apiJson).then(function (res) {
      if (res.ok && res.body && res.body.ok) {
        st.cfg = res.body.config || st.cfg;
        st.updated_at = res.body.updated_at || st.updated_at;
        return { ok: true, body: res.body };
      }
      var msg = res.status === 401 ? '로그인이 필요합니다. 캄프 로그인 후 다시 시도해 주세요.'
        : res.status === 403 ? '이 매장(디자인웍스)의 소유자 계정으로 로그인해야 저장할 수 있습니다.'
        : res.status === 429 ? '저장 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.'
        : '저장하지 못했습니다. (' + (res.body && res.body.error ? res.body.error : res.status) + ')';
      return { ok: false, status: res.status, msg: msg };
    }).catch(function () { return { ok: false, msg: '네트워크 오류로 저장하지 못했습니다.' }; });
  }
  function postMedia(payload) {
    var isForm = typeof FormData !== 'undefined' && payload instanceof FormData;
    return fetch(MEDIA_URL, {
      method: 'POST', credentials: 'include',
      headers: isForm ? { accept: 'application/json' } : { 'Content-Type': 'application/json', accept: 'application/json' },
      body: isForm ? payload : JSON.stringify(payload)
    }).then(apiJson);
  }
  function deleteMedia(id) {
    return fetch(MEDIA_URL + '/' + encodeURIComponent(id), { method: 'DELETE', credentials: 'include', headers: { accept: 'application/json' } }).then(apiJson);
  }

  function load() {
    if (st.loadingPromise) return st.loadingPromise;
    st.loading = true;
    st.loadingPromise = Promise.all([
      apiGet(CFG_URL).catch(function () { return { ok: false, status: 0, body: {} }; }),
      apiGet(STORE_URL).catch(function () { return { ok: false, status: 0, body: {} }; }),
      fetch(RULES_URL, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (arr) {
      st.loading = false; st.loaded = true;
      st.error = arr[0].ok ? '' : '';
      st.cfg = arr[0].ok && arr[0].body.config ? arr[0].body.config : null;
      st.updated_at = arr[0].ok ? arr[0].body.updated_at : null;
      st.store = arr[1].ok ? arr[1].body.store : null;
      st.rules = arr[2] || null;
      st.loadingPromise = null;
      return st;
    });
    return st.loadingPromise;
  }

  // ── 사장님 배너 ───────────────────────────────────────────────────
  function renderBanner() {
    var p = document.getElementById('owBannerText');
    if (p) {
      p.innerHTML = '<b>디자인웍스 사장님 모드</b> <span class="ow-banner-d">마범석 대표님 · 내부 AI 매니저에서 단가표·시공 사진·영상을 바꾸면 공개 페이지와 자동 가견적에 바로 반영됩니다.</span>';
    }
    var chip = document.getElementById('owChip');
    if (chip) chip.textContent = '인증 완료';
    var acts = document.querySelector('.ow-banner-acts');
    if (acts) {
      var b = document.getElementById('owBannerBack');
      if (!b) {
        b = document.createElement('button'); b.type = 'button'; b.id = 'owBannerBack'; b.className = 'ow-banner-back';
        b.setAttribute('data-oback', ''); acts.insertBefore(b, acts.firstChild);
      }
      b.textContent = '← 손님 화면';
    }
  }

  // ── 사장님 서랍 ───────────────────────────────────────────────────
  function renderDrawer() {
    var nav = document.querySelector('#owDrawerNav');
    var title = document.querySelector('#drawerTitle');
    var sub = document.querySelector('#drawerSub');
    if (title) title.textContent = '디자인웍스 사장님 모드';
    if (sub) sub.textContent = '';
    if (!nav) return;
    function row(ico, label, attrs, badge) {
      return '<button type="button" class="dw-item" ' + attrs + '>' +
        '<span class="dw-emo" aria-hidden="true">' + ico + '</span>' +
        '<span class="dw-txt"><b>' + label + '</b>' + (badge ? '<em>' + badge + '</em>' : '') + '</span></button>';
    }
    function link(ico, label, href) {
      return '<a class="dw-item" href="' + href + '" target="_blank" rel="noopener">' +
        '<span class="dw-emo" aria-hidden="true">' + ico + '</span>' +
        '<span class="dw-txt"><b>' + label + ' ↗</b></span></a>';
    }
    nav.innerHTML =
      '<button type="button" class="dw-item" data-ow="owner" style="margin-bottom:6px">' +
        '<span class="dw-emo" aria-hidden="true">🏠</span><span class="dw-txt"><b>사장님 홈</b></span></button>' +
      '<div class="dw-verify is-ok">✓ 공개 중 · 디자인웍스 (구 인데코디자인)</div>' +
      '<p class="dw-kicker is-main">🏠 내부 AI 매니저</p>' +
      row('💰', '단가표·가격 세팅', 'data-ow="dwprice"', '평당 기준 단가 4종') +
      row('🖼️', '시공 사진·영상 관리', 'data-ow="dwmedia"', '사진·영상 추가·숨김·순서') +
      (ENABLE_CAM_MUSIC
        ? row('🎥', '현장 카메라·시선 센서 (저장 0)', 'data-ow="dwcam"', '시범 준비 중 · 설정 미리보기') +
          row('🎵', '음악 리모컨', 'data-ow="dwmusic"', '시범 준비 중 · 설정 미리보기')
        : '') +
      row('📅', '손님 견적·문의 보기', 'data-ow="reserve"', 'KAMF 견적 접수함') +
      '<p class="dw-kicker is-main">🌐 외부 AI 매니저</p>' +
      link('🔗', '공개 페이지 보기', PUBLIC_URL) +
      link('🗺️', 'KAMF 매장 카드', '/?q=' + encodeURIComponent('디자인웍스') + '&amp;region=52140') +
      link('📄', 'AI 검색이 읽는 안내 (llms.txt)', '/design-works/llms.txt') +
      '<div class="dw-sep" role="separator"></div>' +
      '<a class="dw-item" href="/?view=home"><span class="dw-emo" aria-hidden="true">🌐</span><span class="dw-txt"><b>KAMF 홈 · 검색</b></span></a>' +
      '<button type="button" class="dw-item" data-setguest><span class="dw-emo" aria-hidden="true">↩</span><span class="dw-txt"><b>손님 화면으로 돌아가기</b></span></button>' +
      '<button type="button" class="dw-item" data-kamflogout><span class="dw-emo" aria-hidden="true">🚪</span><span class="dw-txt"><b>로그아웃</b></span></button>';
  }

  // ── 사장님 홈 ─────────────────────────────────────────────────────
  function axisBtn(kind, ico, title, sub) {
    var on = st.axis === kind;
    return '<button type="button" class="s2-axis' + (on ? ' is-on' : '') + '" data-dwaxis="' + kind + '" aria-expanded="' + (on ? 'true' : 'false') + '">' +
      '<span class="s2-axis-ico" aria-hidden="true">' + ico + '</span>' +
      '<span class="s2-axis-t"><b>' + title + '</b><em>' + sub + '</em></span>' +
      '<span class="s2-axis-go" aria-hidden="true">' + (on ? '▾' : '→') + '</span></button>';
  }
  var IN_ITEMS = [
    ['dwprice', '💰', '단가표·가격 세팅', '평당 기준 단가 4종 — 저장하면 자동 가견적에 바로 반영', ''],
    ['dwmedia', '🖼️', '시공 사진·영상 관리', '공개 사진 6장 · 영상 1편 — 추가·숨김·순서', ''],
    ['dwcam', '🎥', '현장 카메라·시선 센서 (저장 0)', '현장별 카메라·감지 신호 — 설정 미리보기', '시범 준비 중 · 설정 미리보기'],
    ['dwmusic', '🎵', '음악 리모컨', '상황 신호별 재생목록 · 자동/1탭 확인 — 설정 미리보기', '시범 준비 중 · 설정 미리보기'],
    ['reserve', '📅', '손님 견적·문의 보기', 'KAMF 견적 접수함 · AI 가견적 초안 회신', '']
  ];
  function renderHome(host) {
    if (!host) return;
    var updated = st.updated_at ? ('최근 저장 ' + stamp(st.updated_at)) : '아직 저장된 설정 없음 — 지금은 실제 견적서 4종 기준 기본값';
    host.innerHTML =
      '<div class="s2">' +
        '<div class="s2-head">' +
          '<p class="eyebrow">내 매장 · 디자인웍스 (구 인데코디자인)</p>' +
          '<h2 class="s2-title">디자인웍스 사장님 모드</h2>' +
          '<div class="s2-state is-ok" id="owStatusBadge">✓ 공개 중 · 손님 화면과 AI 검색에 공개되고 있어요</div>' +
          '<p class="s2-state-d">마범석 대표님 — 이 화면에서 바꾼 <b>단가표·시공 사진·영상</b>은 저장하면 공개 페이지(<b>kamf.aidodo.kr/design-works/</b>)와 <b>자동 가견적 계산기</b>에 바로 반영됩니다.</p>' +
          '<p class="dw-ow-meta">' + esc(storeName()) + (st.store && st.store.phone ? ' · ' + esc(st.store.phone) : ' · 010-3682-0723') + (st.store && st.store.address ? ' · ' + esc(st.store.address) : '') + '<br>' + esc(updated) + '</p>' +
          '<div class="dw-ow-ext">' +
            '<a href="' + PUBLIC_URL + '" target="_blank" rel="noopener">공개 페이지 보기 ↗</a>' +
            '<a href="/?q=' + encodeURIComponent('디자인웍스') + '&amp;region=52140" target="_blank" rel="noopener">KAMF 매장 카드 ↗</a>' +
          '</div>' +
        '</div>' +
        '<div class="s2-axes" role="group" aria-label="AI 매니저 고르기">' +
          axisBtn('in', '🏠', '내부 AI 매니저', ENABLE_CAM_MUSIC ? '단가표·가격 세팅 · 시공 사진·영상 · 현장 카메라·음악' : '단가표·가격 세팅 · 시공 사진·영상') +
          axisBtn('out', '🌐', '외부 AI 매니저', '공개 페이지 · AI 검색(GEO) · 자동 가견적 반영') +
        '</div>' +
        '<section class="s2-pane" id="dwS2Pane"' + (st.axis ? '' : ' hidden') + '></section>' +
        (ENABLE_CAM_MUSIC
          ? '<p class="ow-note">※ 사장님 화면의 단가표·사진·영상은 실제로 저장되어 공개 페이지에 반영됩니다. 현장 카메라(시선 센서)와 음악 리모컨은 아직 하드웨어·구독 연동 전이라 「시범 준비 중 · 설정 미리보기」로 표시합니다. 얼굴·음성·영상은 저장하지 않습니다.</p>'
          : '<p class="ow-note">※ 사장님 화면의 단가표·사진·영상은 실제로 저장되어 공개 페이지에 반영됩니다.</p>') +
      '</div>';
    renderPane();
  }
  function renderPane() {
    var pane = document.getElementById('dwS2Pane');
    if (!pane) return;
    if (!st.axis) { pane.hidden = true; pane.innerHTML = ''; return; }
    pane.hidden = false;
    if (st.axis === 'in') {
      var cardItems = ENABLE_CAM_MUSIC ? IN_ITEMS : IN_ITEMS.filter(function (it) { return it[0] !== 'dwcam' && it[0] !== 'dwmusic'; });
      pane.innerHTML = '<h3 class="s2-pane-h">🏠 내부 AI 매니저 — 가게 안에서 일하는 AI</h3><div class="s2-items">' +
        cardItems.map(function (it) {
          return '<button type="button" class="s2-item" data-ow="' + it[0] + '">' +
            '<span class="s2-item-ico" aria-hidden="true">' + it[1] + '</span>' +
            '<span class="s2-item-t"><b>' + it[2] + (it[4] ? ' <span class="dw-ow-mini">' + it[4] + '</span>' : '') + '</b><em>' + it[3] + '</em></span>' +
            '<span class="s2-item-go" aria-hidden="true">→</span></button>';
        }).join('') + '</div>';
    } else {
      pane.innerHTML = '<h3 class="s2-pane-h">🌐 외부 AI 매니저 — 가게를 찾게 하는 AI</h3>' +
        '<div class="s2-items">' +
          '<a class="s2-item" href="' + PUBLIC_URL + '" target="_blank" rel="noopener">' +
            '<span class="s2-item-ico" aria-hidden="true">🔗</span>' +
            '<span class="s2-item-t"><b>공개 페이지 (/design-works/)</b><em>지금 손님·AI가 보는 디자인웍스 정본 페이지</em></span>' +
            '<span class="s2-item-go" aria-hidden="true">↗</span></a>' +
          '<a class="s2-item" href="/?q=' + encodeURIComponent('디자인웍스') + '&amp;region=52140" target="_blank" rel="noopener">' +
            '<span class="s2-item-ico" aria-hidden="true">🗺️</span>' +
            '<span class="s2-item-t"><b>KAMF 매장 카드</b><em>검색·지도에 보이는 내 매장</em></span>' +
            '<span class="s2-item-go" aria-hidden="true">↗</span></a>' +
          '<a class="s2-item" href="/design-works/llms.txt" target="_blank" rel="noopener">' +
            '<span class="s2-item-ico" aria-hidden="true">📄</span>' +
            '<span class="s2-item-t"><b>AI 검색이 읽는 안내 (llms.txt)</b><em>AI 비서가 읽는 디자인웍스 공개 정보</em></span>' +
            '<span class="s2-item-go" aria-hidden="true">↗</span></a>' +
        '</div>' +
        '<div class="dw-ow-card"><h3>📈 저장하면 바로 반영되는 곳</h3>' +
        '<ul class="dw-ow-rules">' +
          '<li><b>공개 페이지</b> — 시공 사진 갤러리와 시공 영상 섹션에 바로 반영됩니다.</li>' +
          '<li><b>자동 가견적 계산기</b> — 단가표(평당·옵션 단가·범위)를 바꾸면 예상 가견적이 새 단가로 다시 계산됩니다.</li>' +
          '<li><b>AI 검색(GEO)·llms</b> — 공개 페이지 내용을 AI 비서가 읽습니다. (llms.txt 정적 문서는 별도 갱신)</li>' +
        '</ul>' +
        '<p class="ow-note">현재 반영 상태: ' + esc(st.updated_at ? ('최근 저장 ' + stamp(st.updated_at)) : '기본값 (아직 대표님 저장 없음)') + '</p></div>';
    }
  }

  // ── 공통: 머리글 ─────────────────────────────────────────────────
  function viewHead(eyebrow, h2, lead, extra) {
    return '<div class="ow-head"><p class="eyebrow">' + eyebrow + '</p><h2>' + h2 + '</h2>' +
      (lead ? '<p class="ow-lead">' + lead + '</p>' : '') +
      '<div class="ow-acts"><button type="button" class="btn btn-ghost btn-sm" data-ow="owner">← 사장님 홈</button>' + (extra || '') + '</div>' +
      '</div>';
  }

  // ── 1) 단가표·가격 세팅 ───────────────────────────────────────────
  function renderPrice() {
    var host = document.getElementById('dwPriceBody');
    if (!host) return;
    if (!st.rules) {
      host.innerHTML = viewHead('💰 단가표 · 가격 세팅', '단가표를 불러오는 중입니다…', '') + (st.loading || !st.loaded ? '<p class="ow-note">잠시만 기다려 주세요.</p>' : '<p class="ow-note">기본 단가 규칙을 불러오지 못했습니다. 새로고침해 주세요.</p>');
      if (!st.loading && !st.loaded) load().then(function () { if (st.view === 'dwprice') renderPrice(); });
      return;
    }
    var p = priceNow();
    var rows = p.types.map(function (t) {
      return '<article class="dw-ow-type" data-dwtype="' + esc(t.id) + '">' +
        '<div class="dw-ow-type-h"><b>' + esc(t.label) + '</b><span>기준 ' + t.base_py + '평 · 실제 견적서 ' + nf(t.base_per_py) + '원/평' + (t.overridden ? ' · 대표님 설정 반영 중' : '') + '</span></div>' +
        '<div class="ow-form-grid dw-ow-grid">' +
          '<label class="ow-f">평당 기준 단가 (원)<input type="number" inputmode="numeric" min="1000" step="10000" data-dwper="' + esc(t.id) + '" value="' + t.per_py + '"></label>' +
          (t.has_window ? '<label class="ow-f">창호/샷시 교체 평당 단가 (원)<input type="number" inputmode="numeric" min="0" step="10000" data-dwwin="' + esc(t.id) + '" value="' + t.window_per_py + '"></label>' : '') +
          (t.has_bath ? '<label class="ow-f">화장실 1개소 단가 (원)<input type="number" inputmode="numeric" min="0" step="100000" data-dwbath="' + esc(t.id) + '" value="' + t.bathroom_unit + '"></label>' : '') +
        '</div>' +
        '<p class="dw-ow-eg" data-dweg="' + esc(t.id) + '">' + t.base_py + '평 기준 약 ' + man(t.per_py * t.base_py) + ' 원 (VAT 별도)</p>' +
      '</article>';
    }).join('');
    host.innerHTML = viewHead('💰 단가표 · 가격 세팅',
        '평당 기준 단가와 옵션 단가 — 저장하면 공개 가견적에 바로 반영됩니다',
        '실제 시공 견적서 4종에서 뽑은 기준 단가입니다. 여기서 고친 <b>평당 단가·옵션 단가·가견적 범위</b>는 공개 페이지(<b>/design-works/</b>)의 <b>자동 가견적 계산기</b>가 읽는 값을 덮어씁니다.',
        '<a class="btn btn-ghost btn-sm" href="' + PUBLIC_URL + '#quote" target="_blank" rel="noopener">공개 가견적 보기 ↗</a>') +
      '<p class="dw-ow-status' + (st.updated_at ? ' is-ok' : '') + '" id="dwPriceState">' + (st.updated_at ? ('저장 상태: ' + stamp(st.updated_at) + ' 저장 · 공개 가견적에 반영 중') : '아직 대표님 저장 없음 — 지금은 실제 견적서 4종 기준 기본값입니다.') + '</p>' +
      '<form id="dwPriceForm" class="dw-ow-card" novalidate>' +
        '<label class="ow-f dw-ow-range">가견적 범위 ±(%) <input id="dwRangePct" type="number" inputmode="numeric" min="1" max="30" step="1" value="' + esc(p.range_pct) + '"> <span>기본 10 = ±10% 범위로 표시</span></label>' +
        '<div id="dwPriceRows">' + rows + '</div>' +
        '<div class="dw-ow-acts">' +
          '<button type="submit" class="btn btn-primary">저장 → 공개 가견적 반영</button>' +
          '<button type="button" class="btn btn-ghost" data-dwprice-reset>실제 견적서 기본값으로 되돌리기</button>' +
        '</div>' +
        '<p class="ow-note">※ 단가는 실측 전 참고용 가견적 기준입니다. 최종 견적은 현장 실측·구조·층수·자재 선택에 따라 달라지며 마범석 대표 확인 후 확정됩니다. 모든 금액 VAT 별도·십만 원 단위 절사.</p>' +
      '</form>';
  }
  function readPriceForm() {
    var form = document.getElementById('dwPriceForm');
    if (!form) return null;
    var pricing = { range_pct: parseInt(form.querySelector('#dwRangePct').value, 10) || 10, types: {} };
    var seen = {};
    Array.prototype.forEach.call(form.querySelectorAll('[data-dwper]'), function (inp) {
      var id = inp.getAttribute('data-dwper');
      if (seen[id]) return; seen[id] = 1;
      var t = {};
      var per = parseInt(inp.value, 10); if (isFinite(per) && per > 0) t.per_py = per;
      var w = form.querySelector('[data-dwwin="' + id + '"]'); if (w && parseInt(w.value, 10) > 0) t.window_per_py = parseInt(w.value, 10);
      var b = form.querySelector('[data-dwbath="' + id + '"]'); if (b && parseInt(b.value, 10) > 0) t.bathroom_unit = parseInt(b.value, 10);
      if (Object.keys(t).length) pricing.types[id] = t;
    });
    return pricing;
  }
  function updatePriceEg() {
    var form = document.getElementById('dwPriceForm');
    if (!form) return;
    Array.prototype.forEach.call(form.querySelectorAll('[data-dwper]'), function (inp) {
      var id = inp.getAttribute('data-dwper');
      var eg = form.querySelector('[data-dweg="' + id + '"]');
      var art = inp.closest('[data-dwtype]');
      if (!eg || !art) return;
      var m = /기준 (\d+)평/.exec((art.querySelector('.dw-ow-type-h span') || {}).textContent || '');
      var py = m ? parseInt(m[1], 10) : 0;
      var per = parseInt(inp.value, 10) || 0;
      eg.textContent = py + '평 기준 약 ' + man(per * py) + ' 원 (VAT 별도)';
    });
  }
  function submitPrice(e) {
    if (e) e.preventDefault();
    if (st.busy) return;
    var pricing = readPriceForm();
    if (!pricing) return;
    st.busy = true;
    var btn = document.querySelector('#dwPriceForm [type=submit]');
    if (btn) { btn.disabled = true; btn.textContent = '저장 중…'; }
    saveConfig({ pricing: pricing }).then(function (r) {
      st.busy = false;
      if (btn) { btn.disabled = false; btn.textContent = '저장 → 공개 가견적 반영'; }
      if (!r.ok) { toastMsg(r.msg || '저장하지 못했습니다.'); return; }
      renderPrice();
      toastMsg('단가표를 저장했습니다. 공개 가견적 계산기에 바로 반영됩니다.');
    });
  }

  // ── 2) 시공 사진·영상 관리 ────────────────────────────────────────
  function mediaItemHtml(kind, it, idx, len) {
    var isPhoto = kind === 'photo';
    var thumb = isPhoto
      ? '<span class="dw-ow-mi-th"><img src="' + esc(it.src) + '" alt="" loading="lazy"></span>'
      : '<span class="dw-ow-mi-th" aria-hidden="true">🎬</span>';
    return '<div class="dw-ow-mi' + (it.visible === false ? ' is-hidden' : '') + '" data-dwmi="' + esc(it.id) + '" data-dwmk="' + kind + '">' +
      thumb +
      '<div class="dw-ow-mi-b">' +
        '<input type="text" maxlength="120" data-dwmi-title="' + esc(it.id) + '" value="' + esc(it.title || '') + '" placeholder="제목" aria-label="제목">' +
        '<input type="text" maxlength="240" data-dwmi-caption="' + esc(it.id) + '" value="' + esc(it.caption || '') + '" placeholder="설명" aria-label="설명">' +
        '<span class="dw-ow-mi-src">' + esc(it.src) + '</span>' +
        '<div class="dw-ow-mi-ctl">' +
          '<button type="button" class="dw-ow-mini-btn" data-dwmi-up="' + esc(it.id) + '" data-dwmk="' + kind + '"' + (idx === 0 ? ' disabled' : '') + ' aria-label="위로">↑ 위로</button>' +
          '<button type="button" class="dw-ow-mini-btn" data-dwmi-down="' + esc(it.id) + '" data-dwmk="' + kind + '"' + (idx === len - 1 ? ' disabled' : '') + ' aria-label="아래로">↓ 아래로</button>' +
          '<button type="button" class="dw-ow-mini-btn' + (it.visible !== false ? ' is-on' : '') + '" data-dwmi-vis="' + esc(it.id) + '" data-dwmk="' + kind + '">' + (it.visible !== false ? '공개 중' : '숨김') + '</button>' +
          '<button type="button" class="dw-ow-mini-btn is-danger" data-dwmi-del="' + esc(it.id) + '" data-dwmk="' + kind + '">삭제</button>' +
        '</div>' +
      '</div></div>';
  }
  function renderMedia() {
    var host = document.getElementById('dwMediaBody');
    if (!host) return;
    var m = mediaNow();
    var photos = (m.photos || []).map(function (it, i, a) { return mediaItemHtml('photo', it, i, a.length); }).join('') || '<p class="ow-note">공개 사진이 없습니다. 아래에서 사진을 추가해 주세요.</p>';
    var videos = (m.videos || []).map(function (it, i, a) { return mediaItemHtml('video', it, i, a.length); }).join('') || '<p class="ow-note">공개 영상이 없습니다. 아래에서 영상을 추가해 주세요.</p>';
    host.innerHTML = viewHead('🖼️ 시공 사진 · 영상 관리',
        '공개 페이지에 보이는 시공 사진과 시공 영상을 여기서 관리합니다',
        '추가·숨김·순서·제목을 바꾸면 저장 즉시 공개 페이지(<b>/design-works/</b>)의 <b>시공 사진 갤러리</b>와 <b>시공 기록 영상</b> 섹션에 반영됩니다.',
        '<a class="btn btn-ghost btn-sm" href="' + PUBLIC_URL + '#photo" target="_blank" rel="noopener">공개 사진 보기 ↗</a>') +
      '<p class="dw-ow-status' + (st.updated_at ? ' is-ok' : '') + '">' + (st.updated_at ? ('저장 상태: ' + stamp(st.updated_at) + ' 저장 · 공개 페이지에 반영 중') : '지금은 공개 페이지의 정적 기본 사진 6장 · 영상 1편을 쓰고 있습니다.') + '</p>' +
      '<h3 class="dw-ow-sec-title">📷 시공 사진 <span class="dw-ow-mini">공개 ' + (m.photos || []).filter(function (x) { return x.visible !== false; }).length + ' / 전체 ' + (m.photos || []).length + '장</span></h3>' +
      '<div class="dw-ow-mlist" id="dwPhotoList">' + photos + '</div>' +
      '<div class="dw-ow-card">' +
        '<h3>➕ 사진 추가</h3>' +
        '<form class="dw-ow-addrow" id="dwPhotoUrlForm" data-dwadd="photo-url">' +
          '<input type="url" name="src" placeholder="사진 주소 (https://… 또는 /design-works/img/…)" aria-label="사진 주소">' +
          '<input type="text" name="title" maxlength="120" placeholder="제목 (예: 7. 익산 상가주택 준공)" aria-label="제목">' +
          '<input type="text" name="caption" maxlength="240" placeholder="설명 (예: 2026년 완공)" aria-label="설명">' +
          '<button type="submit" class="btn btn-ghost btn-sm">주소로 사진 추가</button>' +
        '</form>' +
        '<form class="dw-ow-addrow" id="dwPhotoUpForm" data-dwadd="photo-upload">' +
          '<label class="ow-f">사진 파일 업로드 <small>(JPEG·PNG·WebP · 최대 6MB)</small><input type="file" name="file" accept="image/jpeg,image/png,image/webp"></label>' +
          '<input type="text" name="title" maxlength="120" placeholder="제목 (비우면 파일 이름)" aria-label="제목">' +
          '<input type="text" name="caption" maxlength="240" placeholder="설명" aria-label="설명">' +
          '<button type="submit" class="btn btn-ghost btn-sm">파일 올려서 사진 추가</button>' +
        '</form>' +
      '</div>' +
      '<h3 class="dw-ow-sec-title">🎬 시공 영상 <span class="dw-ow-mini">공개 ' + (m.videos || []).filter(function (x) { return x.visible !== false; }).length + ' / 전체 ' + (m.videos || []).length + '편</span></h3>' +
      '<div class="dw-ow-mlist" id="dwVideoList">' + videos + '</div>' +
      '<div class="dw-ow-card">' +
        '<h3>➕ 영상 추가</h3>' +
        '<form class="dw-ow-addrow" id="dwVideoUrlForm" data-dwadd="video-url">' +
          '<input type="url" name="src" placeholder="영상 파일 주소 (MP4 · https://…/video.mp4)" aria-label="영상 주소">' +
          '<input type="text" name="title" maxlength="120" placeholder="제목" aria-label="제목">' +
          '<input type="text" name="caption" maxlength="240" placeholder="설명" aria-label="설명">' +
          '<input type="url" name="poster" placeholder="포스터 이미지 주소 (선택 · https://…/poster.jpg)" aria-label="포스터 주소">' +
          '<button type="submit" class="btn btn-ghost btn-sm">주소로 영상 추가</button>' +
        '</form>' +
        '<form class="dw-ow-addrow" id="dwVideoUpForm" data-dwadd="video-upload">' +
          '<label class="ow-f">영상 파일 업로드 <small>(MP4·WebM · 최대 40MB)</small><input type="file" name="file" accept="video/mp4,video/webm"></label>' +
          '<input type="text" name="title" maxlength="120" placeholder="제목" aria-label="제목">' +
          '<input type="text" name="caption" maxlength="240" placeholder="설명" aria-label="설명">' +
          '<button type="submit" class="btn btn-ghost btn-sm">파일 올려서 영상 추가</button>' +
        '</form>' +
        '<p class="ow-note">※ 공개 페이지 영상은 MP4/WebM 파일 주소만 바로 재생됩니다(유튜브 주소는 아직 재생되지 않습니다). 사진·영상은 공개 게시를 전제로 올려 주세요 — 올린 파일은 공개 URL 로 열립니다.</p>' +
      '</div>';
  }
  function findMedia(kind, id) {
    var m = mediaNow();
    var arr = kind === 'video' ? (m.videos || []) : (m.photos || []);
    return { arr: arr, idx: arr.findIndex(function (x) { return x.id === id; }) };
  }
  function setMediaState(media) {
    st.cfg = Object.assign({}, st.cfg || {}, { media: media });
  }
  function persistMedia(media) {
    return saveConfig({ media: media }).then(function (r) {
      if (!r.ok) toastMsg(r.msg || '저장하지 못했습니다.');
      return r;
    });
  }
  function mediaMove(kind, id, dir) {
    var m = mediaNow();
    var arr = (kind === 'video' ? m.videos : m.photos).slice();
    var i = arr.findIndex(function (x) { return x.id === id; });
    var j = i + dir;
    if (i < 0 || j < 0 || j >= arr.length) return;
    var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    var next = Object.assign({}, m); if (kind === 'video') next.videos = arr; else next.photos = arr;
    setMediaState(next);
    persistMedia(next).then(function (r) { if (r.ok) renderMedia(); else renderMedia(); });
  }
  function mediaToggle(kind, id) {
    var m = mediaNow();
    var arr = (kind === 'video' ? m.videos : m.photos).map(function (x) { return x.id === id ? Object.assign({}, x, { visible: x.visible === false }) : x; });
    var next = Object.assign({}, m); if (kind === 'video') next.videos = arr; else next.photos = arr;
    setMediaState(next);
    persistMedia(next).then(function (r) { renderMedia(); if (r.ok) toastMsg('저장했습니다.'); });
  }
  function mediaDelete(kind, id) {
    if (!window.confirm('이 ' + (kind === 'video' ? '영상' : '사진') + '을 공개 페이지에서 내릴까요? (올린 파일이면 저장소에서도 지웁니다)')) return;
    deleteMedia(id).then(function (res) {
      if (res.ok && res.body && res.body.ok) {
        st.cfg = Object.assign({}, st.cfg || {}, { media: res.body.media, });
        renderMedia(); toastMsg('삭제했습니다. 공개 페이지에 반영됩니다.');
      } else {
        toastMsg('삭제하지 못했습니다. (' + (res.body && res.body.error ? res.body.error : res.status) + ')');
      }
    }).catch(function () { toastMsg('네트워크 오류로 삭제하지 못했습니다.'); });
  }
  function mediaSaveText(id, field, value) {
    var m = mediaNow();
    var patch = function (x) { return x.id === id ? Object.assign({}, x, field === 'title' ? { title: value } : { caption: value }) : x; };
    var next = Object.assign({}, m, { photos: (m.photos || []).map(patch), videos: (m.videos || []).map(patch) });
    setMediaState(next);
    persistMedia(next).then(function (r) { if (r.ok) toastMsg('저장했습니다. 공개 페이지에 반영됩니다.'); });
  }
  function submitMediaAdd(form) {
    var kind = form.getAttribute('data-dwadd');
    var fd = new FormData(form);
    var isUpload = kind.indexOf('upload') >= 0;
    var mediaKind = kind.indexOf('video') === 0 ? 'video' : 'photo';
    if (isUpload) {
      var file = fd.get('file');
      if (!file || !file.name || !file.size) { toastMsg('올릴 파일을 골라 주세요.'); return; }
      var maxB = mediaKind === 'video' ? 40 * 1024 * 1024 : 6 * 1024 * 1024;
      if (file.size > maxB) { toastMsg('파일이 너무 큽니다. ' + (mediaKind === 'video' ? '영상 40MB' : '사진 6MB') + ' 이하로 올려 주세요.'); return; }
      var out = new FormData();
      out.append('file', file);
      var title = (fd.get('title') || '').toString().trim() || file.name.replace(/\.[a-z0-9]+$/i, '');
      out.append('title', title);
      out.append('caption', (fd.get('caption') || '').toString().trim());
      var btn = form.querySelector('[type=submit]');
      if (btn) { btn.disabled = true; btn.textContent = '올리는 중…'; }
      postMedia(out).then(function (res) {
        if (btn) { btn.disabled = false; btn.textContent = mediaKind === 'video' ? '파일 올려서 영상 추가' : '파일 올려서 사진 추가'; }
        if (res.ok && res.body && res.body.ok) {
          st.cfg = Object.assign({}, st.cfg || {}, { media: res.body.media });
          renderMedia();
          toastMsg((mediaKind === 'video' ? '영상' : '사진') + '을 올려 공개 페이지에 반영했습니다.');
        } else {
          toastMsg(res.status === 413 ? '파일이 너무 큽니다.' : res.status === 403 ? '이 매장의 소유자 계정으로 로그인해야 저장할 수 있습니다.' : res.status === 401 ? '로그인이 필요합니다.' : '올리지 못했습니다. (' + (res.body && res.body.error ? res.body.error : res.status) + ')');
        }
      }).catch(function () { if (btn) { btn.disabled = false; btn.textContent = mediaKind === 'video' ? '파일 올려서 영상 추가' : '파일 올려서 사진 추가'; } toastMsg('네트워크 오류로 올리지 못했습니다.'); });
    } else {
      var src = (fd.get('src') || '').toString().trim();
      if (!src) { toastMsg('주소를 넣어 주세요.'); return; }
      if (mediaKind === 'video' && /youtube\.com|youtu\.be/i.test(src)) { toastMsg('유튜브 주소는 아직 공개 페이지에서 바로 재생되지 않습니다 — MP4 파일 주소를 넣어 주세요.'); return; }
      var payload = { kind: mediaKind, src: src, title: (fd.get('title') || '').toString().trim(), caption: (fd.get('caption') || '').toString().trim() };
      if (fd.get('poster')) payload.poster = (fd.get('poster') || '').toString().trim();
      postMedia(payload).then(function (res) {
        if (res.ok && res.body && res.body.ok) {
          st.cfg = Object.assign({}, st.cfg || {}, { media: res.body.media });
          renderMedia(); toastMsg('추가했습니다. 공개 페이지에 반영됩니다.');
        } else {
          toastMsg(res.status === 400 ? '주소를 확인해 주세요 (http:// 또는 https://로 시작해야 합니다).' : '추가하지 못했습니다. (' + (res.body && res.body.error ? res.body.error : res.status) + ')');
        }
      }).catch(function () { toastMsg('네트워크 오류로 추가하지 못했습니다.'); });
    }
  }

  // ── 3) 현장 카메라 · 시선 센서 (저장 0) — 설정 미리보기 ────────────
  var CAM_ZONES = [['entrance', '현장 입구'], ['work', '작업 공정'], ['material', '자재 적치장'], ['other', '기타']];
  var CAM_TYPES = [['usb', 'USB 웹캠 1대 (입문)'], ['poe', 'PoE 실외 카메라 (보안 우선)'], ['rtsp', '기존 CCTV RTSP (게이트웨이 경유)']];
  var CAM_SIGS = [['progress', '작업 시작·종료 · 공정 진행'], ['material', '자재 입고·부족'], ['delay', '일정 지연 의심']];
  function camDraft() {
    if (!st.editCam) st.editCam = JSON.parse(JSON.stringify(cameraNow()));
    return st.editCam;
  }
  function renderCam() {
    var host = document.getElementById('dwCamBody');
    if (!host) return;
    var c = camDraft();
    var sites = (c.sites || []).map(function (s, i) {
      var sigs = CAM_SIGS.map(function (g) {
        var on = s.signals && s.signals[g[0]];
        return '<label><input type="checkbox" data-dwcam-sig="' + i + ':' + g[0] + '"' + (on ? ' checked' : '') + '> ' + g[1] + '</label>';
      }).join('');
      return '<article class="dw-ow-site" data-dwcam-site="' + i + '">' +
        '<div class="dw-ow-site-h"><b>현장 ' + (i + 1) + '</b><button type="button" class="dw-ow-mini-btn is-danger" data-dwcam-delsite="' + i + '">삭제</button></div>' +
        '<div class="ow-form-grid dw-ow-grid2">' +
          '<label class="ow-f wide">현장 이름<input type="text" maxlength="80" data-dwcam-name="' + i + '" value="' + esc(s.name || '') + '" placeholder="예: 익산시 덕기동 상가주택 신축현장"></label>' +
          '<label class="ow-f">관찰 구역<select data-dwcam-zone="' + i + '">' + CAM_ZONES.map(function (z) { return '<option value="' + z[0] + '"' + (s.zone === z[0] ? ' selected' : '') + '>' + z[1] + '</option>'; }).join('') + '</select></label>' +
          '<label class="ow-f">카메라 종류<select data-dwcam-type="' + i + '">' + CAM_TYPES.map(function (t) { return '<option value="' + t[0] + '"' + (s.camera === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label>' +
        '</div>' +
        '<div class="dw-ow-sig">감지 신호:' + sigs + '</div>' +
      '</article>';
    }).join('') || '<p class="ow-note">아직 등록한 현장이 없습니다. “+ 현장 추가”로 시공 현장을 넣어 보세요.</p>';

    host.innerHTML = viewHead('🎥 현장 카메라 · 시선 센서 (저장 0)',
        '녹화 CCTV가 아니라, 잠깐 보고 바로 잊는 시선 센서입니다',
        '현장마다 카메라 한 대를 두면 내부 매니저가 <b>작업 시작·공정 진행·자재 입고·일정 지연</b>을 봅니다. 대표님이 현장마다 매일 가지 않아도 동선이 현장 수만큼 넓어집니다. 고객이 “오늘 어디까지 됐어요?”라고 물으면 외부 매니저가 이 신호로 답합니다.',
        '') +
      '<p class="dw-ow-preview-badge">🧪 시범 준비 중 · 설정 미리보기 — 실제 카메라·게이트웨이 연결 전입니다</p>' +
      '<div class="dw-ow-card"><h3>🔒 저장 0 · 얼굴·음성 미저장 원칙</h3><ul class="dw-ow-rules">' +
        '<li><b>저장 0</b> — 디스크·SD카드·클라우드 어디에도 영상·사진 파일을 저장하지 않습니다.</li>' +
        '<li><b>메모리 안에서만</b> — 게이트웨이 RAM에 잠깐 올려 상태 신호만 뽑고 몇 초 안에 지웁니다.</li>' +
        '<li><b>얼굴·음성 미저장</b> — 누가 왔는지·무슨 말을 했는지는 기록하지 않습니다.</li>' +
        '<li><b>1탭 킬스위치</b> — 언제든 즉시 끌 수 있습니다.</li>' +
      '</ul></div>' +
      '<form id="dwCamForm" class="dw-ow-card" novalidate>' +
        '<h3>📷 현장별 카메라 · 감지 신호 <span class="dw-ow-mini">설정 미리보기</span></h3>' +
        '<label class="dw-ow-switch"><input type="checkbox" id="dwCamEnabled"' + (c.enabled ? ' checked' : '') + '> 현장 카메라 사용 (시범 준비 중)</label>' +
        '<div id="dwCamSites">' + sites + '</div>' +
        '<div class="dw-ow-acts"><button type="button" class="btn btn-ghost btn-sm" data-dwcam-addsite>+ 현장 추가</button>' +
        '<span class="dw-ow-mini">1회 페어링 코드 · 게이트웨이 설치 후 발급 (시범 준비 중)</span></div>' +
        '<div class="dw-ow-acts">' +
          '<button type="submit" class="btn btn-primary">미리보기 설정 저장</button>' +
          '<button type="button" class="btn btn-ghost" data-dwcam-reset>기본값으로</button>' +
        '</div>' +
        '<p class="ow-note">지금은 설정만 미리 저장됩니다. 실제 카메라 영상은 게이트웨이 설치·1회 페어링 전까지 받지 않으며, 받더라도 저장하지 않습니다.</p>' +
      '</form>' +
      '<div class="dw-ow-card dw-ow-sample"><h3>👀 감지 신호 미리보기 <span class="dw-ow-mini">화면 예시 — 실제 감지 아님</span></h3><ul>' +
        '<li><b>오늘 작업 시작 감지</b><time>08:12 · 익산시 덕기동 상가주택</time></li>' +
        '<li><b>자재 입고 감지</b><time>어제 14:40 · 목재 3팔레트</time></li>' +
        '<li><b>일정 지연 의심</b><time>외벽 공정 2일째 변화 없음 → 대표님 승인 요청</time></li>' +
      '</ul><p class="ow-note">※ 실제 연결 후에는 이런 신호가 내부 매니저 → 외부 매니저(고객 응대) → 마범석 대표님 판크(일정 변경·추가 비용 승인)로 이어집니다.</p></div>';
  }
  function readCamForm() {
    var form = document.getElementById('dwCamForm');
    if (!form) return null;
    var sites = [];
    Array.prototype.forEach.call(form.querySelectorAll('[data-dwcam-site]'), function (art) {
      var i = art.getAttribute('data-dwcam-site');
      var nameEl = form.querySelector('[data-dwcam-name="' + i + '"]');
      var zoneEl = form.querySelector('[data-dwcam-zone="' + i + '"]');
      var typeEl = form.querySelector('[data-dwcam-type="' + i + '"]');
      var sig = {};
      CAM_SIGS.forEach(function (g) { var cb = form.querySelector('[data-dwcam-sig="' + i + ':' + g[0] + '"]'); sig[g[0]] = !!(cb && cb.checked); });
      sites.push({ name: nameEl ? nameEl.value.trim() : '', zone: zoneEl ? zoneEl.value : 'work', camera: typeEl ? typeEl.value : 'usb', signals: sig });
    });
    return { enabled: !!(form.querySelector('#dwCamEnabled') && form.querySelector('#dwCamEnabled').checked), sites: sites.slice(0, 8) };
  }
  function syncCamDraft() { var c = readCamForm(); if (c) st.editCam = c; }
  function submitCam(e) {
    if (e) e.preventDefault();
    var cam = readCamForm(); if (!cam) return;
    st.busy = true;
    saveConfig({ camera: cam }).then(function (r) {
      st.busy = false;
      if (!r.ok) { toastMsg(r.msg || '저장하지 못했습니다.'); return; }
      st.editCam = null; renderCam();
      toastMsg('미리보기 설정을 저장했습니다. (시범 준비 중 — 실제 카메라 연결 전)');
    });
  }

  // ── 4) 음악 리모컨 — 설정 미리보기 ────────────────────────────────
  function musicDraft() {
    if (!st.editMusic) st.editMusic = JSON.parse(JSON.stringify(musicNow()));
    return st.editMusic;
  }
  function musicModeNote(mode) {
    return mode === 'auto'
      ? '자동 모드 — 신호가 감지되면 알림 없이 <b>바로</b> 재생목록이 바뀝니다. 오탐(다른 케이크 등)이 있으면 원치 않는 곡이 나올 수 있어요.'
      : '1탭 확인 모드 — 신호가 감지되면 사장님 폰·판크로 <b>“생일 축하 곡 틀까요?”</b> 같은 알림을 보내고, 사장님이 <b>1탭으로 확인</b>해야 전환합니다. 오탐을 막아 줍니다.';
  }
  function renderMusic() {
    var host = document.getElementById('dwMusicBody');
    if (!host) return;
    var m = musicDraft();
    var rows = MUSIC_SIGNALS.map(function (s) {
      var v = (m.signals && m.signals[s[0]]) || { service: 'youtube', playlist: '' };
      return '<div class="dw-ow-signal" data-dwmusig="' + s[0] + '">' +
        '<div class="dw-ow-signal-h"><b>' + s[1] + '</b><em>' + s[2] + '</em>' + (s[3] ? '<span class="dw-ow-sensor">🧿 시선 센서 감지</span>' : '') + '</div>' +
        '<div class="dw-ow-signal-f">' +
          '<label>서비스<select data-dwmusic-service="' + s[0] + '">' + MUSIC_SERVICES.map(function (o) { return '<option value="' + o[0] + '"' + (v.service === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
          '<label>재생목록 이름 또는 주소<input type="text" maxlength="300" data-dwmusic-playlist="' + s[0] + '" value="' + esc(v.playlist || '') + '" placeholder="예: 매장 조용한 플레이리스트 (링크 붙여넣기)"></label>' +
        '</div></div>';
    }).join('');
    host.innerHTML = viewHead('🎵 음악 리모컨',
        '상황 신호에 맞춰 사장님 구독 음악의 재생목록을 바꿉니다',
        '사장님이 이미 구독해 둔 계정(유튜브 뮤직·지니·스포티파이 등)의 <b>리모컨 역할</b>만 합니다. 음원을 제공하거나 판매하지 않습니다.',
        '') +
      '<p class="dw-ow-preview-badge">🧪 시범 준비 중 · 설정 미리보기 — 구독 OAuth·기기 연결 전입니다</p>' +
      '<form id="dwMusicForm" class="dw-ow-card" novalidate>' +
        '<h3>🔀 전환 방식</h3>' +
        '<div class="dw-ow-seg" role="group" aria-label="전환 방식">' +
          '<button type="button" data-dwmusic-mode="auto" aria-pressed="' + (m.mode === 'auto' ? 'true' : 'false') + '"><b>자동 모드</b><em>신호가 감지되면 바로 전환합니다.</em></button>' +
          '<button type="button" data-dwmusic-mode="confirm" aria-pressed="' + (m.mode !== 'auto' ? 'true' : 'false') + '"><b>1탭 확인 모드</b><em>오탐 방지를 위해 사장님 폰/판크로 “생일 축하 곡 틀까요?” 알림 후 1탭 확인해야 전환합니다.</em></button>' +
        '</div>' +
        '<p class="ow-note" id="dwMusicModeNote">' + musicModeNote(m.mode) + '</p>' +
        '<h3 style="margin-top:16px">🎼 상황 신호별 재생목록 연결</h3>' +
        '<div id="dwMusicSignals">' + rows + '</div>' +
        '<div class="dw-ow-phone">📲 판크·폰 알림 예시 (1탭 확인 모드) — <b>“생일 축하 곡 틀까요?”</b><span class="dw-ow-phone-btn">틀기</span><span class="dw-ow-phone-btn ghost">아니요</span></div>' +
        '<div class="dw-ow-acts">' +
          '<button type="submit" class="btn btn-primary">미리보기 설정 저장</button>' +
          '<button type="button" class="btn btn-ghost" data-dwmusic-reset>기본값으로</button>' +
        '</div>' +
        '<p class="ow-note">🔒 <b>저장 0 · 얼굴·음성 미저장</b> — 시선 센서가 본 것은 저장하지 않습니다. 저장되는 것은 이 설정(신호별 재생목록 연결·전환 방식)뿐입니다.</p>' +
        '<p class="ow-note">약관: 음원 제공이 아니라 사장님 본인 계정의 전환을 보조하며, 매장 상업용 이용권(공연권)은 각 서비스 약관을 따릅니다.</p>' +
      '</form>';
  }
  function readMusicForm() {
    var form = document.getElementById('dwMusicForm');
    if (!form) return null;
    var draft = musicDraft();
    var out = { mode: draft.mode === 'auto' ? 'auto' : 'confirm', signals: {} };
    MUSIC_SIGNALS.forEach(function (s) {
      var sv = form.querySelector('[data-dwmusic-service="' + s[0] + '"]');
      var pl = form.querySelector('[data-dwmusic-playlist="' + s[0] + '"]');
      out.signals[s[0]] = { service: sv ? sv.value : 'youtube', playlist: pl ? pl.value.trim() : '' };
    });
    return out;
  }
  function syncMusicDraft() { var m = readMusicForm(); if (m) st.editMusic = m; }
  function submitMusic(e) {
    if (e) e.preventDefault();
    var music = readMusicForm(); if (!music) return;
    st.busy = true;
    saveConfig({ music: music }).then(function (r) {
      st.busy = false;
      if (!r.ok) { toastMsg(r.msg || '저장하지 못했습니다.'); return; }
      st.editMusic = null; renderMusic();
      toastMsg('음악 리모컨 미리보기 설정을 저장했습니다. (시범 준비 중 — 실제 재생 연결 전)');
    });
  }

  // ── 화면 렌더 진입 ───────────────────────────────────────────────
  function renderView(name) {
    /* 2026-12-31 — 비노출 화면(dwcam·dwmusic) 직접 요청은 사장님 홈으로 돌린다 */
    if (!ENABLE_CAM_MUSIC && (name === 'dwcam' || name === 'dwmusic')) {
      st.view = 'owner';
      var homeEl = document.getElementById('ownerHome');
      if (homeEl) renderHome(homeEl);
      return;
    }
    st.view = name;
    if (name === 'dwprice') renderPrice();
    else if (name === 'dwmedia') renderMedia();
    else if (name === 'dwcam') renderCam();
    else if (name === 'dwmusic') renderMusic();
    if (!st.loaded && !st.loading) load().then(function () { if (st.view === name) renderView(name); });
    else if (st.loading) load().then(function () { if (st.view === name) renderView(name); });
  }
  function rerender() {
    if (!isActive()) return;
    var owner = document.getElementById('ownerApp');
    if (!owner || owner.hidden) return;
    var home = document.getElementById('ownerHome');
    renderBanner();
    renderDrawer();
    if (home) renderHome(home);
    if (st.view && st.view.indexOf('dw') === 0) renderView(st.view);
  }
  function isOwnerVisible() {
    var o = document.getElementById('ownerApp');
    return !!(o && !o.hidden);
  }

  // ── 이벤트 ───────────────────────────────────────────────────────
  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var ax = t.closest('[data-dwaxis]');
    if (ax) {
      e.preventDefault();
      var k = ax.getAttribute('data-dwaxis');
      st.axis = st.axis === k ? '' : k;
      var host = document.getElementById('ownerHome');
      if (host) renderHome(host);
      return;
    }
    var modeBtn = t.closest('[data-dwmusic-mode]');
    if (modeBtn) {
      e.preventDefault();
      var mm = musicDraft(); mm.mode = modeBtn.getAttribute('data-dwmusic-mode') === 'auto' ? 'auto' : 'confirm';
      var note = document.getElementById('dwMusicModeNote');
      if (note) note.innerHTML = musicModeNote(mm.mode);
      Array.prototype.forEach.call(document.querySelectorAll('[data-dwmusic-mode]'), function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-dwmusic-mode') === mm.mode ? 'true' : 'false');
      });
      return;
    }
    if (t.closest('[data-dwprice-reset]')) {
      e.preventDefault();
      if (!window.confirm('실제 견적서 4종 기준 기본 단가로 되돌릴까요? 저장하면 공개 가견적도 기본값으로 돌아갑니다.')) return;
      saveConfig({ pricing: { range_pct: null, types: {} } }).then(function (r) {
        if (!r.ok) { toastMsg(r.msg || '저장하지 못했습니다.'); return; }
        st.cfg = Object.assign({}, st.cfg || {}, { pricing: null });
        renderPrice(); toastMsg('기본값으로 되돌렸습니다.');
      });
      return;
    }
    var up = t.closest('[data-dwmi-up]'); if (up) { e.preventDefault(); mediaMove(up.getAttribute('data-dwmk'), up.getAttribute('data-dwmi-up'), -1); return; }
    var dn = t.closest('[data-dwmi-down]'); if (dn) { e.preventDefault(); mediaMove(dn.getAttribute('data-dwmk'), dn.getAttribute('data-dwmi-down'), 1); return; }
    var vis = t.closest('[data-dwmi-vis]'); if (vis) { e.preventDefault(); mediaToggle(vis.getAttribute('data-dwmk'), vis.getAttribute('data-dwmi-vis')); return; }
    var del = t.closest('[data-dwmi-del]'); if (del) { e.preventDefault(); mediaDelete(del.getAttribute('data-dwmk'), del.getAttribute('data-dwmi-del')); return; }
    if (t.closest('[data-dwcam-addsite]')) {
      e.preventDefault(); syncCamDraft();
      var c = camDraft(); if ((c.sites || []).length >= 8) { toastMsg('현장은 최대 8곳까지 넣을 수 있습니다.'); return; }
      c.sites = (c.sites || []).concat([{ name: '', zone: 'work', camera: 'usb', signals: { progress: true, material: true, delay: true } }]);
      renderCam(); return;
    }
    var ds = t.closest('[data-dwcam-delsite]');
    if (ds) {
      e.preventDefault(); syncCamDraft();
      var c2 = camDraft(); var idx = parseInt(ds.getAttribute('data-dwcam-delsite'), 10);
      c2.sites = (c2.sites || []).filter(function (x, i) { return i !== idx; });
      renderCam(); return;
    }
    if (t.closest('[data-dwcam-reset]')) {
      e.preventDefault();
      if (!window.confirm('현장 카메라 설정 미리보기를 기본값으로 되돌릴까요?')) return;
      st.editCam = null; renderCam(); toastMsg('기본값으로 되돌렸습니다. (저장하려면 “미리보기 설정 저장”)'); return;
    }
    if (t.closest('[data-dwmusic-reset]')) {
      e.preventDefault();
      if (!window.confirm('음악 리모컨 설정 미리보기를 기본값(1탭 확인 모드)으로 되돌릴까요?')) return;
      st.editMusic = null; renderMusic(); toastMsg('기본값으로 되돌렸습니다. (저장하려면 “미리보기 설정 저장”)'); return;
    }
  }
  function onSubmit(e) {
    var f = e.target;
    if (!f || !f.id) return;
    if (f.id === 'dwPriceForm') { submitPrice(e); return; }
    if (f.id === 'dwCamForm') { submitCam(e); return; }
    if (f.id === 'dwMusicForm') { submitMusic(e); return; }
    if (f.getAttribute && f.getAttribute('data-dwadd')) { e.preventDefault(); submitMediaAdd(f); return; }
  }
  function onChange(e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    if (t.hasAttribute('data-dwmi-title') || t.hasAttribute('data-dwmi-caption')) {
      var id = t.getAttribute('data-dwmi-title') || t.getAttribute('data-dwmi-caption');
      var field = t.hasAttribute('data-dwmi-title') ? 'title' : 'caption';
      mediaSaveText(id, field, t.value.trim());
    }
  }
  function onInput(e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    if (t.hasAttribute('data-dwper')) updatePriceEg();
  }

  window.KAMF_DW_OWNER = {
    isActive: isActive,
    storeKey: function () { return STORE_KEY; },
    storeName: storeName,
    renderHome: renderHome,
    renderDrawer: renderDrawer,
    renderBanner: renderBanner,
    renderView: renderView,
    refresh: rerender,
    load: load,
    _state: st
  };

  if (!isActive()) return;
  document.addEventListener('click', onClick, false);
  document.addEventListener('submit', onSubmit, false);
  document.addEventListener('change', onChange, false);
  document.addEventListener('input', onInput, false);
  load().then(function () { if (isOwnerVisible()) rerender(); });
  setTimeout(function () { if (isActive() && isOwnerVisible() && st.loaded) rerender(); else if (isActive() && isOwnerVisible()) load().then(rerender); }, 400);
})();

/* KAMF 전용 페이지 ☰ 서랍 — 업종 전용 「사장님 메뉴」 (2026-12-28 의장 지시 #144721)
   ──────────────────────────────────────────────────────────────
   · 전용 페이지(/krsys/ · /design-works/ …)의 ☰ 서랍 안 [data-kmf-owner-menu] 에
     pages[].industry_type 에 맞는 사장님 메뉴(owner_menu)를 그린다.
   · 메뉴는 로그인 상태에서만 보인다 — 비로그인 손님에게는 공개 홍보 화면 + 손님용 CTA만.
     (GET https://api.aidodo.kr/v1/account/session?probe=1 · credentials include)
   · 같은 페이지의 [data-kmf-owner-only] 요소(대표님 관리 화면 링크 등)도 로그인일 때만 연다.
   · 새 업종/기업은 assets/kamf-page-registry.js 에만 추가하면 이 스크립트가 그대로 읽는다.
   · 페이지 삽입 예:
       <script src="/assets/kamf-page-registry.js?v=20261228reg1"></script>
       …서랍 안: <div data-kmf-owner-menu hidden></div>
       <script src="/assets/kamf-sector-drawer.js?v=20261228reg1" data-slug="krsys" defer></script> */
(function () {
  'use strict';
  var reg = window.KAMF_PAGE_REGISTRY;
  if (!reg || !Array.isArray(reg.pages)) return;
  var cs = document.currentScript || document.querySelector('script[data-slug][src*="kamf-sector-drawer"]');
  var slug = (cs && cs.getAttribute('data-slug')) || '';
  var page = null;
  for (var i = 0; i < reg.pages.length; i++) { if (reg.pages[i] && reg.pages[i].slug === slug) { page = reg.pages[i]; break; } }
  if (!page) return;
  var ind = (reg.industries && reg.industries[page.industry_type]) || {};
  var menu = (reg.owner_menu && reg.owner_menu[page.industry_type]) || [];

  function langIdx() {
    try {
      var l = (document.documentElement.lang || 'ko').toLowerCase();
      if (l.indexOf('en') === 0) return 1;
      if (l.indexOf('vi') === 0) return 2;
      if (l.indexOf('ja') === 0 || l.indexOf('jp') === 0) return 3;
      if (l.indexOf('zh') === 0) return 4;
    } catch (e) {}
    return 0;
  }
  function lab(arr) {
    if (!arr) return '';
    if (typeof arr === 'string') return arr;
    return arr[langIdx()] || arr[0] || '';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function tpl(h) {
    return String(h || '')
      .replace(/\{page_url\}/g, page.page_url || '')
      .replace(/\{llms_url\}/g, page.llms_url || ((page.page_url || '') + 'llms.txt'))
      .replace(/\{store_key\}/g, page.store_key || '')
      .replace(/\{slug\}/g, page.slug || '');
  }
  function menuHtml() {
    var h = '<p class="drk dwk">' + esc((ind.emoji || '🏢') + ' ' + lab(['사장님 메뉴 · ', 'Owner menu · ', 'Menu chủ quán · ', 'オーナーメニュー · ', '老闆選單 · ']) + lab(ind.label)) + '</p>';
    for (var j = 0; j < menu.length; j++) {
      var it = menu[j] || {};
      var href = tpl(it.href);
      if (!href) continue;
      var isExt = !!it.ext || /^https?:\/\//i.test(href);
      var label = lab(it.label);
      h += '<a href="' + esc(href) + '"' + (isExt ? ' target="_blank" rel="noopener"' : '') + '>' +
        '<span>' + esc((it.ico ? it.ico + ' ' : '') + label) + '</span>' +
        '<span aria-hidden="true">' + (isExt ? '↗' : '→') + '</span></a>';
    }
    h += '<p class="drk dwk">KAMF</p>';
    h += '<a href="/?view=home"><span>🌐 ' + esc(lab(['KAMF 홈 · 매장·기업 찾기', 'KAMF home · find stores', 'Trang chủ KAMF · tìm quán', 'KAMFホーム・店舗を探す', 'KAMF 首頁 · 找店家'])) + '</span><span aria-hidden="true">→</span></a>';
    h += '<a href="#" data-kmf-logout><span>🚪 ' + esc(lab(['로그아웃', 'Sign out', 'Đăng xuất', 'ログアウト', '登出'])) + '</span><span aria-hidden="true">→</span></a>';
    return h;
  }
  function apply(authenticated) {
    var hosts = document.querySelectorAll('[data-kmf-owner-menu]');
    for (var k = 0; k < hosts.length; k++) {
      var host = hosts[k];
      if (authenticated) {
        host.innerHTML = menuHtml();
        host.hidden = false;
      } else {
        host.innerHTML = '';
        host.hidden = true;
      }
    }
    var only = document.querySelectorAll('[data-kmf-owner-only]');
    for (var m = 0; m < only.length; m++) only[m].hidden = !authenticated;
    try { document.dispatchEvent(new CustomEvent('kmf:owner', { detail: { authenticated: !!authenticated, slug: slug, industry_type: page.industry_type } })); } catch (e) {}
  }
  function bindLogout() {
    if (bindLogout.done) return;
    bindLogout.done = true;
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-kmf-logout]') : null;
      if (!t) return;
      e.preventDefault();
      try {
        fetch('https://api.aidodo.kr/v1/auth/logout', { method: 'POST', credentials: 'include', headers: { accept: 'application/json' } }).catch(function () {});
      } catch (err) {}
      try {
        for (var j = localStorage.length - 1; j >= 0; j--) {
          var k2 = localStorage.key(j);
          if (k2 && (k2.indexOf('kamf.') === 0 || k2.indexOf('kamf_') === 0 || k2 === 'aidodo.sso.session')) localStorage.removeItem(k2);
        }
        sessionStorage.clear();
      } catch (err2) {}
      location.href = '/?view=home';
    });
  }
  /* 로그인 확인 — 실패·오프라인이면 메뉴를 열지 않는다(기본 숨김) */
  try {
    fetch('https://api.aidodo.kr/v1/account/session?probe=1', { credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var ok = !!(j && j.authenticated);
        apply(ok);
        if (ok) bindLogout();
      })
      .catch(function () { apply(false); });
  } catch (e) { apply(false); }
})();

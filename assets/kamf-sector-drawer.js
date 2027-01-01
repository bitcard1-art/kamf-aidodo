/* KAMF 전용 페이지 ☰ 서랍 — 업종 전용 「사장님 메뉴」 (2026-12-28 의장 지시 #144721 · #148266)
   ──────────────────────────────────────────────────────────────
   · 전용 페이지(/krsys/ · /design-works/ …)의 ☰ 서랍 안 [data-kmf-owner-menu] 에
     pages[].industry_type 에 맞는 사장님 메뉴(owner_menu)를 그린다.
   · 메뉴는 로그인 상태에서만 보인다 — 비로그인 손님에게는 공개 홍보 화면 + 손님용 목차만.
     (GET https://api.aidodo.kr/v1/account/session?probe=1 · credentials include)
   · 사장님(로그인)이 서랍을 열면 (2026-12-28 #148266 — "사장이 볼 때는 손님이 보는 메뉴는 필요 없지"):
       ① 사장님 메뉴를 서랍 맨 위(첫 화면)로 옮겨 크게 띄우고
       ② 손님용 페이지 목차(nav)는 접지 않고 아예 숨긴다(display:none)
       ③ 서랍 제목·상단 헤더에 「사장님 모드」 배지를 붙여 손님 화면과 구분한다.
   · 같은 페이지의 [data-kmf-owner-only] 요소(대표님 관리 화면 등)도 로그인일 때만 연다.
   · 새 업종/기업은 assets/kamf-page-registry.js 에만 추가하면 이 스크립트가 그대로 읽는다.
   · 페이지 삽입 예:
       <script src="/assets/kamf-page-registry.js?v=20261228reg5"></script>
       …서랍 안: <div data-kmf-owner-menu hidden></div>
       <script src="/assets/kamf-sector-drawer.js?v=20261228own1" data-slug="krsys" defer></script> */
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
  var ownerTitle = reg.owner_menu_title || ['🏢 사장님 전용 메뉴', '🏢 Owner-only menu', '🏢 Menu riêng chủ quán', '🏢 オーナー専用メニュー', '🏢 老闆專用選單'];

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

  /* 사장님 모드 스타일 — 모든 전용 페이지 공통(스크립트가 한 번만 주입) */
  function injectStyle() {
    if (document.getElementById('kmfOwnStyle')) return;
    var st = document.createElement('style');
    st.id = 'kmfOwnStyle';
    st.textContent = [
      '.kmf-own-nav{display:flex;flex-direction:column;gap:6px;padding:10px 0 6px}',
      '.kmf-own-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 2px 0}',
      '.kmf-own-title{margin:0;font-size:17px;font-weight:850;letter-spacing:-.02em;color:#0e2643;line-height:1.3}',
      '.kmf-own-badge{display:inline-flex;align-items:center;font-size:10.5px;font-weight:850;letter-spacing:.02em;color:#fff;background:#0E5B52;border-radius:999px;padding:2px 8px;white-space:nowrap}',
      '.kmf-own-ind{margin:2px 2px 6px;font-size:11.5px;font-weight:750;color:#5B6B66}',
      '.kmf-own-nav a{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:52px;padding:11px 12px;border-radius:12px;border:1px solid #CFE3DB;background:#F2F9F6;color:#123D36;font-size:15px;font-weight:820;text-decoration:none;letter-spacing:-.01em;line-height:1.3}',
      '.kmf-own-nav a:hover{background:#E6F4EE}',
      '.kmf-own-nav a span:first-child{min-width:0;word-break:keep-all;overflow-wrap:anywhere}',
      '.kmf-own-nav a span:last-child{color:#5B6B66;font-weight:800;flex:none}',
      '.kmf-own-nav a.kmf-own-logout{border-color:#E3E8E6;background:#fff;color:#5B6B66;font-size:13.5px;font-weight:750;min-height:44px}',
      '.kmf-own-nav a.kmf-own-logout:hover{background:#F4F9F6}',
      '.kmf-mode-badge{display:inline-flex;align-items:center;width:max-content;font-size:10.5px;font-weight:850;color:#fff;background:#0E5B52;border-radius:999px;padding:2px 9px;margin:0 0 4px;letter-spacing:.02em}',
      '.kmf-mode-title{display:block}',
      '.kmf-owner-pill{display:inline-flex;align-items:center;gap:4px;flex:none;height:28px;padding:0 9px;border-radius:999px;background:#0E5B52;color:#fff;font-size:11px;font-weight:850;letter-spacing:-.01em;white-space:nowrap}',
      '.kmf-owner-drawer{border-left:3px solid #0E5B52}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  function drawerOf(host) {
    return (host.closest && (host.closest('aside') || host.closest('[role="dialog"]'))) || host.parentNode;
  }

  function setOwnerChrome(authenticated) {
    try { document.documentElement.setAttribute('data-kmf-owner', authenticated ? '1' : '0'); } catch (e) {}
    /* ① 서랍 제목에 「🏢 사장님 모드」 배지 */
    var titles = document.querySelectorAll('[id$="DrawerTitle"]');
    for (var t = 0; t < titles.length; t++) {
      var el = titles[t];
      if (!el) continue;
      if (el.getAttribute('data-kmf-orig') === null) el.setAttribute('data-kmf-orig', el.innerHTML);
      if (authenticated) {
        if (!el.querySelector('.kmf-mode-badge')) {
          el.innerHTML = '<span class="kmf-mode-badge">' + esc(lab(['🏢 사장님 모드', '🏢 Owner mode', '🏢 Chế độ chủ quán', '🏢 オーナーモード', '🏢 老闆模式'])) + '</span>' +
            '<span class="kmf-mode-title">' + el.getAttribute('data-kmf-orig') + '</span>';
        }
      } else {
        el.innerHTML = el.getAttribute('data-kmf-orig');
      }
    }
    /* ② 상단 헤더에 「🏢 사장님 모드」 알약 배지 (손님 화면과 한눈에 구분) */
    var hdr = document.querySelector('header .hdr-in') || document.querySelector('.hdr-in');
    if (hdr) {
      var pill = hdr.querySelector('.kmf-owner-pill');
      if (authenticated) {
        if (!pill) {
          pill = document.createElement('span');
          pill.className = 'kmf-owner-pill';
          pill.textContent = lab(['🏢 사장님 모드', '🏢 Owner', '🏢 Chủ quán', '🏢 オーナー', '🏢 老闆']);
          var mbtn = hdr.querySelector('button[aria-controls], .menu-btn');
          if (mbtn && mbtn.parentNode === hdr) hdr.insertBefore(pill, mbtn);
          else hdr.appendChild(pill);
        }
      } else if (pill && pill.parentNode) {
        pill.parentNode.removeChild(pill);
      }
    }
  }

  function menuHtml() {
    var h = '<div class="kmf-own-head">' +
      '<span class="kmf-own-title">' + esc(lab(ownerTitle)) + '</span>' +
      '<span class="kmf-own-badge">' + esc(lab(['사장님 모드', 'Owner mode', 'Chế độ chủ quán', 'オーナーモード', '老闆模式'])) + '</span>' +
      '</div>';
    h += '<p class="kmf-own-ind">' + esc((ind.emoji || '🏢') + ' ' + lab(ind.label)) + '</p>';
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
    h += '<a href="#" data-kmf-logout class="kmf-own-logout"><span>🚪 ' + esc(lab(['로그아웃', 'Sign out', 'Đăng xuất', 'ログアウト', '登出'])) + '</span><span aria-hidden="true">→</span></a>';
    return h;
  }

  function apply(authenticated) {
    injectStyle();
    var hosts = document.querySelectorAll('[data-kmf-owner-menu]');
    for (var k = 0; k < hosts.length; k++) {
      var host = hosts[k];
      var drawer = drawerOf(host);
      if (authenticated) {
        /* 사장님 메뉴를 서랍 맨 위(헤더 바로 아래)로 옮긴다 */
        if (drawer && host.parentNode !== drawer) {
          var first = drawer.firstElementChild;
          if (first && first.nextSibling) drawer.insertBefore(host, first.nextSibling);
          else drawer.insertBefore(host, drawer.firstChild);
        }
        host.className = 'kmf-own-nav';
        host.innerHTML = menuHtml();
        host.hidden = false;
        if (drawer && drawer.classList) drawer.classList.add('kmf-owner-drawer');
        /* 손님용 페이지 목차는 숨긴다(접힘으로 남기지 않는다 — #148266) */
        if (drawer) {
          var navs = drawer.querySelectorAll('nav');
          for (var n = 0; n < navs.length; n++) {
            navs[n].hidden = true;
            navs[n].style.display = 'none';
            navs[n].setAttribute('aria-hidden', 'true');
          }
          var gl = drawer.querySelectorAll('a[href="/for-owners/"]');
          for (var g = 0; g < gl.length; g++) gl[g].style.display = 'none';
        }
      } else {
        host.innerHTML = '';
        host.hidden = true;
        host.className = '';
        if (drawer && drawer.classList) drawer.classList.remove('kmf-owner-drawer');
        if (drawer) {
          var navs2 = drawer.querySelectorAll('nav');
          for (var n2 = 0; n2 < navs2.length; n2++) {
            navs2[n2].hidden = false;
            navs2[n2].style.display = '';
            navs2[n2].removeAttribute('aria-hidden');
          }
          var gl2 = drawer.querySelectorAll('a[href="/for-owners/"]');
          for (var g2 = 0; g2 < gl2.length; g2++) gl2[g2].style.display = '';
        }
      }
    }
    setOwnerChrome(authenticated);
    var only = document.querySelectorAll('[data-kmf-owner-only]');
    for (var m = 0; m < only.length; m++) only[m].hidden = !authenticated;
    try { window.KMF_OWNER_AUTH = !!authenticated; } catch (e) {}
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
  /* 사장님 권한 확인 (2027-01-01 P0 — 뮤즈 검수 TOP5/보안 구멍) —
     단순 로그인(authenticated)만으로는 사장님 메뉴를 열지 않는다. owner/admin 역할이 있어야만 연다.
     (일반 회원에게는 [data-kmf-owner-only]·사장님 메뉴를 노출하지 않는다.) */
  function isOwnerSession(j) {
    if (!j || !j.authenticated) return false;
    var u = j.user || {};
    var roles = Array.isArray(j.roles) ? j.roles : [];
    var det = Array.isArray(j.rolesDetail) ? j.rolesDetail.map(function (r) { return r && r.code; }) : [];
    var testRole = '';
    try { testRole = sessionStorage.getItem('aidodo.test.role') || ''; } catch (e) { testRole = ''; }
    return !!(u.isAdmin === true || u.role === 'owner' || u.role === 'admin' ||
      roles.indexOf('owner') >= 0 || roles.indexOf('admin') >= 0 ||
      det.indexOf('owner') >= 0 || det.indexOf('admin') >= 0 ||
      (j.canTestAllRoles === true && testRole === 'owner'));
  }
  try {
    fetch('https://api.aidodo.kr/v1/account/session?probe=1', { credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var ok = isOwnerSession(j);
        apply(ok);
        if (ok) bindLogout();
      })
      .catch(function () { apply(false); });
  } catch (e) { apply(false); }
})();

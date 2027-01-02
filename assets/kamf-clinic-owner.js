/* KAMF 병의원(도도의원 시연) — 원장·실장 전용 ☰ 서랍 분리 + CS·예약 현황 + 시술 항목·단가 관리
   ──────────────────────────────────────────────────────────────────────────────
   (2026-12-28 의장 지시 #148452 · #148479 · #148531)

   · 로그인 확인: GET https://api.aidodo.kr/v1/account/session?probe=1 (credentials: include)
     — 로그인 + 사장님(owner) 역할 또는 관리자(isAdmin)일 때만 「원장·실장 모드」.
   · 로그인(원장·실장) 시:
       ① ☰ 서랍 맨 위(스크롤 0)에 「🏥 원장·실장 전용 메뉴」만 — 손님용 목차(nav.drnav)는
          접지 않고 아예 숨긴다(display:none · 미렌더).
       ② 본문 맨 위에 원장·실장 패널: 숫자 카드 + 일자별 CS·예약 현황(필터 칩 · 일자 묶음 ·
          한 줄 요약 → 누르면 상세 · 처리 버튼) + 시술 항목·단가 관리(단가 조정 · 신규 추가) +
          24시간 AI CS · 다국어 코디 · 환급 기준·기록.
   · 비회원(손님) 시: 손님용 목차만. 원장 메뉴·수정 폼·내부 건수는 DOM 에 만들지 않는다(0건).
   · 손님 접수(예약 요청·사전 문진·24시간 AI CS 질문)는 POST /v1/clinic/requests 로 실제 저장되고
     원장·실장 화면에 바로 나타난다. (이름·연락처는 서버에서 마스킹본만 저장)
   · 의존: /assets/kamf-page-registry.js (owner_menu.clinic 5개국어) */
(function () {
  'use strict';
  var API = 'https://api.aidodo.kr';
  var reg = window.KAMF_PAGE_REGISTRY || {};
  var page = null;
  for (var pi = 0; pi < (reg.pages || []).length; pi++) {
    if (reg.pages[pi] && reg.pages[pi].slug === 'clinic-mio') { page = reg.pages[pi]; break; }
  }
  var ownerMenu = (reg.owner_menu && reg.owner_menu.clinic) || [];
  var ownerTitle = (reg.owner_menu_titles && reg.owner_menu_titles.clinic) ||
    ['🏥 원장·실장 전용 메뉴', '🏥 Director & manager menu', '🏥 Menu riêng giám đốc · quản lý', '🏥 院長・室長専用メニュー', '🏥 院長・室長專用選單'];

  var isOwner = false;
  var built = false;
  var state = {
    overview: null,
    days: [],
    cards: null,
    filter: 'all',      /* all | wait | done | declined */
    kind: 'all',        /* all | booking | precheck | cs */
    open: {},           /* item id → true */
    openDays: {},       /* date → true/false */
    trt: null,
    trtGroup: null,
    busy: false
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(n) { var v = Number(n); return isFinite(v) ? v : 0; }
  function won(n) { return n === null || n === undefined || n === '' ? '단가 미설정' : Number(n).toLocaleString('ko-KR') + '원'; }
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
  function lab(arr) { if (!arr) return ''; if (typeof arr === 'string') return arr; return arr[langIdx()] || arr[0] || ''; }
  function tpl(h) {
    return String(h || '')
      .replace(/\{page_url\}/g, (page && page.page_url) || 'https://kamf.aidodo.kr/clinic/mio/')
      .replace(/\{llms_url\}/g, (page && page.llms_url) || 'https://kamf.aidodo.kr/clinic/mio/llms.txt')
      .replace(/\{store_key\}/g, (page && page.store_key) || 'mio-clinic')
      .replace(/\{slug\}/g, (page && page.slug) || 'clinic-mio');
  }
  function api(path, opts) {
    var o = opts || {};
    var init = { method: o.method || 'GET', credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' } };
    if (o.body !== undefined) { init.headers['content-type'] = 'application/json'; init.body = JSON.stringify(o.body); }
    return fetch(API + path, init).then(function (r) {
      return r.text().then(function (t) {
        var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
        return { ok: r.ok, status: r.status, body: j || {} };
      });
    });
  }
  function postPublic(path, body) {
    return fetch(API + path, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { accept: 'application/json', 'content-type': 'application/json' }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; } return { ok: r.ok, status: r.status, body: j || {} }; }); });
  }

  /* ══════════════ 스타일 (원장 모드에서만 주입) ══════════════ */
  function injectStyle() {
    if ($('clinicOwnerStyle')) return;
    var st = document.createElement('style');
    st.id = 'clinicOwnerStyle';
    st.textContent = [
      /* 서랍 — 원장 모드 */
      '.cown-nav{display:flex;flex-direction:column;gap:6px;padding:10px 0 6px}',
      '.cown-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 2px 0}',
      '.cown-title{margin:0;font-size:17px;font-weight:850;letter-spacing:-.02em;color:var(--teal-ink);line-height:1.3}',
      '.cown-badge{display:inline-flex;align-items:center;font-size:10.5px;font-weight:850;letter-spacing:.02em;color:#fff;background:var(--teal);border-radius:999px;padding:2px 8px;white-space:nowrap}',
      '.cown-ind{margin:2px 2px 6px;font-size:11.5px;font-weight:750;color:var(--muted)}',
      '.cown-nav a{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:52px;padding:11px 12px;border-radius:12px;border:1px solid var(--mint-2);background:#F2F9F6;color:var(--teal-ink);font-size:15px;font-weight:820;text-decoration:none;letter-spacing:-.01em;line-height:1.3}',
      '.cown-nav a:hover{background:#E6F4EE}',
      '.cown-nav a span:first-child{min-width:0;word-break:keep-all;overflow-wrap:anywhere}',
      '.cown-nav a span:last-child{color:var(--muted);font-weight:800;flex:none}',
      '.cown-nav a.cown-logout{border-color:var(--line);background:#fff;color:var(--muted);font-size:13.5px;font-weight:750;min-height:44px}',
      '.cown-pill{display:inline-flex;align-items:center;gap:4px;flex:none;height:28px;padding:0 9px;border-radius:999px;background:var(--teal);color:#fff;font-size:11px;font-weight:850;letter-spacing:-.01em;white-space:nowrap}',
      '.cown-dtitle{display:block}',
      /* 원장·실장 패널 */
      '.cw-home{margin:10px 0 14px;border:1px solid var(--mint-2);border-radius:16px;background:linear-gradient(180deg,#F2F9F6,#fff);padding:12px 12px 14px;min-width:0}',
      '.cw-head{display:flex;flex-direction:column;gap:4px;margin-bottom:6px}',
      '.cw-k{display:inline-flex;width:max-content;align-items:center;gap:4px;font-size:10.5px;font-weight:850;color:#fff;background:var(--teal);border-radius:999px;padding:2px 9px}',
      '.cw-head h2{margin:2px 0 0;font-size:18px;font-weight:850;letter-spacing:-.02em;color:var(--ink);line-height:1.3}',
      '.cw-lead{margin:0;font-size:12px;color:var(--muted);line-height:1.55;word-break:keep-all}',
      '.cw-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0 0}',
      '.cw-card{border:1px solid var(--line);border-radius:14px;background:#fff;padding:11px 12px;min-width:0}',
      '.cw-card .ol{display:block;font-size:11.5px;font-weight:800;color:var(--muted)}',
      '.cw-card b{display:block;font-size:26px;font-weight:850;color:var(--teal-ink);line-height:1.15;font-variant-numeric:tabular-nums}',
      '.cw-card b small{font-size:12px;font-weight:750;color:var(--muted-2);margin-left:2px}',
      '.cw-card .os{display:block;margin-top:3px;font-size:11.3px;font-weight:700;color:#3B4D48;line-height:1.45;word-break:keep-all}',
      '.cw-sec{margin:12px 0 0;border-top:1px dashed var(--line);padding-top:10px;min-width:0}',
      '.cw-sec h3{margin:0 0 8px;font-size:15px;font-weight:850;color:var(--ink);display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
      '.cw-sec h3 small{font-size:11px;font-weight:750;color:var(--muted-2)}',
      '.cw-note{margin:0 0 8px;font-size:11.8px;color:var(--muted);line-height:1.5;word-break:keep-all}',
      '.cw-msg{margin:8px 0 0;font-size:12px;font-weight:750;color:var(--warn)}',
      '.cw-fils{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 6px}',
      '.cw-fil{border:1px solid var(--line);background:#fff;border-radius:999px;padding:6px 11px;font-family:inherit;font-size:12px;font-weight:800;color:#33443F;cursor:pointer;white-space:nowrap}',
      '.cw-fil b{font-weight:850;color:var(--teal-ink);margin-left:2px;font-variant-numeric:tabular-nums}',
      '.cw-fil.on{background:var(--teal);border-color:var(--teal);color:#fff}',
      '.cw-fil.on b{color:#fff}',
      '.cw-fil.kind{padding:4px 10px;font-size:11.5px;background:#F4F9F6}',
      '.cw-fil.kind.on{background:var(--teal);border-color:var(--teal);color:#fff}',
      '.cw-day{border:1px solid var(--line);border-radius:12px;background:#fff;margin:6px 0 0;overflow:hidden}',
      '.cw-day > summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 11px;font-weight:800}',
      '.cw-day > summary::-webkit-details-marker{display:none}',
      '.cw-day-d{font-size:12.5px;color:var(--ink);min-width:0;font-variant-numeric:tabular-nums}',
      '.cw-day-d b{color:var(--teal-ink);font-weight:850}',
      '.cw-day-d small{font-size:11px;color:var(--muted);font-weight:750;margin-left:1px}',
      '.cw-day-x{color:var(--muted-2);transition:transform .2s;flex:none}',
      '.cw-day[open] .cw-day-x{transform:rotate(180deg)}',
      '.cw-day-body{padding:5px 7px 7px;border-top:1px solid var(--line);display:grid;gap:5px}',
      '.cw-it{border:1px solid var(--line);border-radius:10px;background:#FBFDFC;min-width:0}',
      '.cw-it[open]{background:#fff;border-color:var(--mint-2)}',
      '.cw-it > summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:5px;flex-wrap:wrap;row-gap:2px;padding:8px 9px;min-width:0}',
      '.cw-it > summary::-webkit-details-marker{display:none}',
      '.cw-it-time{flex:none;font-size:11.5px;font-weight:850;color:var(--muted);font-variant-numeric:tabular-nums}',
      '.cw-it-who{flex:1 1 60px;min-width:0;font-size:12.3px;font-weight:820;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.cw-it-kind{flex:none;font-size:10px;font-weight:850;border-radius:6px;padding:1px 5px;background:#E7F2EE;color:var(--teal-ink);white-space:nowrap}',
      '.cw-it-kind.is-b{background:#EAF4FD;color:#0b4a6f}',
      '.cw-it-kind.is-p{background:#F3EDFB;color:#4b2a7a}',
      '.cw-it-kind.is-c{background:#FDF2EF;color:#8a3a12}',
      '.cw-it-no{flex:none;font-size:10.5px;font-weight:750;color:var(--muted-2);white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.cw-it-b{flex:none;font-size:10.5px;font-weight:850;border-radius:999px;padding:1px 7px;border:1px solid var(--line);background:#fff;color:#33443F;white-space:nowrap}',
      '.cw-it-b.wait{color:#8A4B12;border-color:#E7C9A0;background:#FBF7F1}',
      '.cw-it-b.done{color:#0b5a47;border-color:#A9E3C8;background:#DDF6EA}',
      '.cw-it-b.off{color:#5B6B66;border-color:#C9D5D1;background:#F2F6F4}',
      '.cw-it-d{padding:8px 9px 10px;border-top:1px dashed var(--line)}',
      '.cw-kv{margin:0;display:grid;gap:4px}',
      '.cw-kv > div{display:grid;grid-template-columns:66px minmax(0,1fr);gap:6px}',
      '.cw-kv dt{margin:0;font-size:11px;font-weight:800;color:var(--muted)}',
      '.cw-kv dd{margin:0;font-size:12.2px;font-weight:650;color:var(--ink);line-height:1.55;word-break:keep-all;overflow-wrap:anywhere}',
      '.cw-kv dd b{font-weight:820}',
      '.cw-acts{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}',
      '.cw-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:38px;padding:0 12px;border-radius:10px;border:1px solid var(--line);background:#fff;color:var(--ink);font-family:inherit;font-size:12.5px;font-weight:800;text-decoration:none;cursor:pointer;white-space:nowrap}',
      '.cw-btn:hover{border-color:var(--mint-2);background:#F6FBF9}',
      '.cw-btn.p{border-color:var(--teal);background:var(--teal);color:#fff}',
      '.cw-btn.p:hover{background:var(--teal-2)}',
      '.cw-btn:disabled{opacity:.55;cursor:default}',
      '.cw-noteinput{display:flex;gap:6px;margin-top:7px}',
      '.cw-noteinput input{flex:1;min-width:0;height:38px;border:1px solid var(--line);border-radius:10px;padding:0 10px;font-family:inherit;font-size:12.5px;font-weight:700;color:var(--ink);background:#fff}',
      '.cw-st{margin:6px 0 0;font-size:11.5px;font-weight:750;color:var(--muted)}',
      '.cw-st.ok{color:#0b5a47}',
      '.cw-st.err{color:var(--red)}',
      '.cw-tabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 6px;-webkit-overflow-scrolling:touch}',
      '.cw-tab{flex:none;border:1px solid var(--line);background:#fff;border-radius:999px;padding:7px 11px;font-family:inherit;font-size:12.3px;font-weight:800;color:#33443F;cursor:pointer;white-space:nowrap}',
      '.cw-tab.on{background:var(--teal);border-color:var(--teal);color:#fff}',
      '.cw-tab span{font-weight:800;opacity:.8;margin-left:3px}',
      '.cw-list{display:flex;flex-direction:column;gap:8px;margin:4px 0 0}',
      '.cw-ti{border:1px solid var(--line);border-radius:13px;background:#fff;padding:10px 11px;min-width:0}',
      '.cw-ti-h{display:flex;align-items:baseline;justify-content:space-between;gap:8px}',
      '.cw-ti-h b{font-size:13.6px;font-weight:820;color:var(--ink);line-height:1.4;word-break:keep-all;overflow-wrap:anywhere}',
      '.cw-ti-h span{flex:none;font-size:11px;font-weight:750;color:var(--muted-2)}',
      '.cw-ti-cur{margin:2px 0 6px;font-size:12px;font-weight:750;color:var(--teal-ink);font-variant-numeric:tabular-nums}',
      '.cw-ti-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:6px}',
      '.cw-f{display:block;min-width:0}',
      '.cw-f span{display:block;font-size:10.5px;font-weight:800;color:var(--muted);margin:0 0 2px}',
      '.cw-f input,.cw-add input,.cw-add select{width:100%;min-width:0;height:40px;border:1px solid var(--line);border-radius:10px;padding:0 10px;font-family:inherit;font-size:13.5px;font-weight:700;color:var(--ink);background:#fff}',
      '.cw-ti-bot{display:flex;gap:6px;margin-top:6px;align-items:flex-end}',
      '.cw-ti-note{flex:1;min-width:0}',
      '.cw-ti-note span{display:block;font-size:10.5px;font-weight:800;color:var(--muted);margin:0 0 2px}',
      '.cw-save{flex:none;height:40px;padding:0 14px;border-radius:10px;border:1px solid var(--teal);background:var(--teal);color:#fff;font-family:inherit;font-size:13px;font-weight:820;cursor:pointer}',
      '.cw-save:disabled{opacity:.55}',
      '.cw-add{margin:10px 0 0;border:1px dashed var(--mint-2);border-radius:13px;padding:10px 11px;background:#FBFDFC}',
      '.cw-add h4{margin:0 0 6px;font-size:13.5px;font-weight:850;color:var(--ink)}',
      '.cw-add-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px}',
      '.cw-add .cw-f{margin-bottom:6px}',
      '.cw-add-btn{width:100%;height:44px;border-radius:11px;border:1px solid var(--teal);background:var(--teal);color:#fff;font-family:inherit;font-size:13.5px;font-weight:820;cursor:pointer;margin-top:2px}',
      '.cw-langs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}',
      '.cw-lang{font-size:11.6px;font-weight:800;border:1px solid var(--line);border-radius:999px;padding:3px 10px;background:#fff;color:#33443F}',
      '.cw-lang b{color:var(--teal-ink);margin-left:3px}',
      '.cw-lite{margin:0;padding-left:16px;font-size:12px;color:#33443F;line-height:1.6;word-break:keep-all}',
      '@media (max-width:359px){.cw-cards{grid-template-columns:minmax(0,1fr)}}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  /* ══════════════ ☰ 서랍 — 원장·실장 전용 메뉴 ══════════════ */
  function menuHtml() {
    var h = '<div class="cown-head"><span class="cown-title">' + esc(lab(ownerTitle)) + '</span>' +
      '<span class="cown-badge">' + esc(lab(['원장·실장 모드', 'Director mode', 'Chế độ giám đốc', '院長・室長モード', '院長・室長模式'])) + '</span></div>' +
      '<p class="cown-ind">🏥 ' + esc(lab((reg.industries && reg.industries.clinic && reg.industries.clinic.label) || ['병의원', 'Clinic & hospital', 'Bệnh viện · phòng khám', '病院・クリニック', '醫院診所'])) + ' · 도도의원 (시연)</p>';
    for (var j = 0; j < ownerMenu.length; j++) {
      var it = ownerMenu[j] || {};
      var href = tpl(it.href);
      if (!href) continue;
      var isExt = !!it.ext || /^https?:\/\//i.test(href);
      h += '<a href="' + esc(href) + '" data-cown-item="' + esc(it.key || '') + '"' + (isExt ? ' target="_blank" rel="noopener"' : '') + '>' +
        '<span>' + esc((it.ico ? it.ico + ' ' : '') + lab(it.label)) + '</span>' +
        '<span aria-hidden="true">' + (isExt ? '↗' : '→') + '</span></a>';
    }
    h += '<a href="#" data-cown-logout class="cown-logout"><span>🚪 ' + esc(lab(['로그아웃', 'Sign out', 'Đăng xuất', 'ログアウト', '登出'])) + '</span><span aria-hidden="true">→</span></a>';
    return h;
  }

  function applyOwner(flag) {
    isOwner = !!flag;
    injectStyle();
    try { document.documentElement.setAttribute('data-clinic-owner', isOwner ? '1' : '0'); } catch (e) {}
    var drawer = $('drawer');
    var titleEl = $('drawerTitle');
    var host = $('clinicOwnerMenu');
    if (isOwner) {
      if (drawer) {
        if (!host) {
          host = document.createElement('div');
          host.id = 'clinicOwnerMenu';
          host.className = 'cown-nav';
          var drh = drawer.querySelector('.drh');
          if (drh && drh.nextSibling) drawer.insertBefore(host, drh.nextSibling);
          else drawer.insertBefore(host, drawer.firstChild);
        }
        host.innerHTML = menuHtml();
        host.hidden = false;
        /* 손님용 목차는 접지 않고 아예 숨긴다 (#148266 · #148452) */
        var navs = drawer.querySelectorAll('nav');
        for (var n = 0; n < navs.length; n++) {
          navs[n].hidden = true;
          navs[n].style.display = 'none';
          navs[n].setAttribute('aria-hidden', 'true');
        }
      }
      if (titleEl && !titleEl.getAttribute('data-cown-orig')) {
        titleEl.setAttribute('data-cown-orig', titleEl.innerHTML);
        titleEl.innerHTML = '<span class="cown-badge">' + esc(lab(['🏥 원장·실장 모드', '🏥 Director mode', '🏥 Chế độ giám đốc', '🏥 院長・室長モード', '🏥 院長・室長模式'])) + '</span>' +
          '<span class="cown-dtitle">도도의원 원장·실장 메뉴</span>';
      }
      var hdr = document.querySelector('.hdr-in');
      if (hdr && !hdr.querySelector('.cown-pill')) {
        var pill = document.createElement('span');
        pill.className = 'cown-pill';
        pill.textContent = '🏥 원장·실장';
        var mb = hdr.querySelector('#menuBtn, .menu-btn');
        if (mb && mb.parentNode === hdr) hdr.insertBefore(pill, mb); else hdr.appendChild(pill);
      }
      startPanel();
    } else {
      if (host) { host.innerHTML = ''; host.hidden = true; if (host.parentNode) host.parentNode.removeChild(host); }
      if (drawer) {
        var navs2 = drawer.querySelectorAll('nav');
        for (var k = 0; k < navs2.length; k++) { navs2[k].hidden = false; navs2[k].style.display = ''; navs2[k].removeAttribute('aria-hidden'); }
      }
      if (titleEl && titleEl.getAttribute('data-cown-orig') !== null) titleEl.innerHTML = titleEl.getAttribute('data-cown-orig');
      var pill2 = document.querySelector('.hdr-in .cown-pill');
      if (pill2 && pill2.parentNode) pill2.parentNode.removeChild(pill2);
      stopPanel();
    }
    try { document.dispatchEvent(new CustomEvent('clinic:owner', { detail: { authenticated: isOwner } })); } catch (e) {}
  }

  function bindLogout() {
    if (bindLogout.done) return;
    bindLogout.done = true;
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-cown-logout]') : null;
      if (!t) return;
      e.preventDefault();
      try { fetch(API + '/v1/auth/logout', { method: 'POST', credentials: 'include', headers: { accept: 'application/json' } }).catch(function () {}); } catch (err) {}
      setTimeout(function () { location.reload(); }, 250);
    });
  }

  /* ══════════════ 원장·실장 패널 ══════════════ */
  function buildPanel() {
    if (built) return;
    built = true;
    var root = $('clinicOwnerHome');
    if (!root) return;
    root.hidden = false;
    root.innerHTML =
      '<div class="cw-head">' +
        '<span class="cw-k">🏥 원장·실장 전용 · 로그인 확인됨</span>' +
        '<h2>원장·실장 화면 — CS·예약 현황과 시술 항목·단가 관리</h2>' +
        '<p class="cw-lead">손님 화면에서 들어온 예약 요청 · 사전 문진 · 24시간 AI CS 문의가 여기에 바로 쌓입니다. 이 화면은 원장·실장(사장님) 로그인에서만 열리고, 손님 화면·비로그인에는 나오지 않습니다.</p>' +
      '</div>' +
      '<div class="cw-cards" id="cwCards">' +
        '<div class="cw-card"><span class="ol">📅 예약 요청</span><b>…</b></div>' +
        '<div class="cw-card"><span class="ol">📝 사전 문진</span><b>…</b></div>' +
        '<div class="cw-card"><span class="ol">🤖 24시간 AI CS</span><b>…</b></div>' +
        '<div class="cw-card"><span class="ol">💰 시술 항목</span><b>…</b></div>' +
      '</div>' +
      /* ① CS·예약 현황 — 일자별 목록 (#148531 통일 패턴) */
      '<div class="cw-sec" id="clinicOwnerDash">' +
        '<h3>📊 CS·예약 현황 <small>일자별 · 누르면 상세</small></h3>' +
        '<div class="cw-fils" id="cwFilters" role="tablist" aria-label="상태 필터"></div>' +
        '<div class="cw-fils" id="cwKindFilters" role="tablist" aria-label="유형 필터"></div>' +
        '<div id="cwDaily"><p class="cw-msg">불러오는 중…</p></div>' +
      '</div>' +
      /* ② 시술 항목·단가 관리 */
      '<div class="cw-sec" id="clinicOwnerPrices">' +
        '<h3>💰 시술 항목·단가 관리 <small>시연 기준가 기준 · 부가세 별도</small></h3>' +
        '<p class="cw-note">단가를 고치고 [저장]을 누르면 바로 저장됩니다. 새 시술 항목은 맨 아래에서 추가합니다.</p>' +
        '<div class="cw-tabs" id="cwTabs" role="tablist" aria-label="시술 구분"></div>' +
        '<div class="cw-list" id="cwList"><p class="cw-msg">불러오는 중…</p></div>' +
        '<form class="cw-add" id="cwAddForm" novalidate>' +
          '<h4>➕ 신규 시술 항목 추가</h4>' +
          '<div class="cw-add-row">' +
            '<label class="cw-f"><span>구분</span><select id="cwAddCat"></select></label>' +
            '<label class="cw-f"><span>단위</span><input id="cwAddUnit" type="text" value="1회" maxlength="20"></label>' +
          '</div>' +
          '<label class="cw-f"><span>시술명 (필수)</span><input id="cwAddName" type="text" maxlength="80" placeholder="예: 피코토닝"></label>' +
          '<div class="cw-add-row">' +
            '<label class="cw-f"><span>단가(원) (선택)</span><input id="cwAddPrice" type="number" inputmode="numeric" min="0" step="1000" placeholder="0"></label>' +
            '<label class="cw-f"><span>비고 (선택)</span><input id="cwAddNote" type="text" maxlength="200" placeholder="예: 시작가 · 도도의원 시연 기준가 (예시)"></label>' +
          '</div>' +
          '<button type="submit" class="cw-add-btn" id="cwAddBtn">신규 시술 항목 추가 저장</button>' +
          '<p class="cw-st" id="cwAddMsg" role="status" aria-live="polite"></p>' +
        '</form>' +
      '</div>' +
      /* ③ 24시간 AI CS */
      '<div class="cw-sec" id="clinicOwnerAi">' +
        '<h3>🤖 24시간 AI CS <small>병원이 승인한 안내문 안에서만 답합니다</small></h3>' +
        '<div class="cw-cards" id="cwAiCards">' +
          '<div class="cw-card"><span class="ol">🤖 AI CS 문의</span><b>…</b></div>' +
          '<div class="cw-card"><span class="ol">🙋 사람 이관 대기</span><b>…</b></div>' +
        '</div>' +
        '<p class="cw-note">AI는 운영시간·위치·가격 범위·회복 기간·언어 안내만 하고, 진단·처방·수술 여부·가격 확정은 하지 않습니다. 위험 증상·민원·의료 판단 요청은 사람에게 이관합니다. 손님 화면의 24시간 AI 상담 창에서 들어온 질문이 그대로 기록됩니다.</p>' +
        '<div class="cw-acts">' +
          '<button type="button" class="cw-btn" data-cs-open>🤖 손님 24시간 AI 상담 창 미리보기</button>' +
          '<button type="button" class="cw-btn" data-cw-kind="cs">AI CS 문의만 보기</button>' +
          '<a class="cw-btn" href="https://cs.aidodo.kr/?site=kamf" target="_blank" rel="noopener">AI 고객센터 열기 ↗</a>' +
        '</div>' +
      '</div>' +
      /* ④ 다국어 코디 */
      '<div class="cw-sec" id="clinicOwnerLang">' +
        '<h3>🌐 다국어 코디 <small>손님 응대 언어 · 언어별 접수</small></h3>' +
        '<div class="cw-langs" id="cwLangs"></div>' +
        '<p class="cw-note">응대 언어: 한국어 · English · 日本語 — 가상 원장 4명 모두 영어 상담, 박지민 원장 일본어 응대. 그 외 언어는 실측·승인 후 확대합니다.</p>' +
        '<div class="cw-acts"><a class="cw-btn" href="/?mode=owner&stay=1#edit">KAMF 사장님 콘솔에서 다국어 설정 열기 →</a></div>' +
      '</div>' +
      /* ⑤ 환급 기준·기록 */
      '<div class="cw-sec" id="clinicOwnerRefund">' +
        '<h3>🧾 환급 기준·기록 <small>상담 기록 보관</small></h3>' +
        '<ul class="cw-lite">' +
          '<li><b>환급·취소 기준 사전 고지 저장</b> — 선납 패키지 대상·금액·기간·환급 기준 안내문을 버전으로 보관하고 상담 시 고지 기록을 남깁니다.</li>' +
          '<li><b>상담 이력·동의·안내 기록 유지</b> — 사전 문진·예약 요청·AI CS 답변 근거·이관 기록을 담당자 개인 계정이 아닌 병원 기록으로 보관합니다.</li>' +
          '<li><b>실장 변경·이탈 시에도 조회</b> — 권한은 병원이 부여(원장 전체 · 실장 운영 · 직원 읽기)합니다.</li>' +
          '<li><b>환불·법적 요구 → 즉시 사람 이관</b> — AI는 환급 여부를 판단하지 않습니다.</li>' +
          '<li><b>해지 시 기록 병원 소유·내보내기 가능</b></li>' +
        '</ul>' +
        '<div class="cw-acts"><a class="cw-btn" href="/?mode=owner&stay=1#pay">환급 기준·기록 관리 열기 →</a></div>' +
      '</div>';
    bindPanel();
  }
  function stopPanel() {
    built = false;
    var root = $('clinicOwnerHome');
    if (root) { root.hidden = true; root.innerHTML = ''; }
    state.overview = null; state.days = []; state.cards = null; state.trt = null; state.open = {}; state.openDays = {};
  }

  function bindPanel() {
    var root = $('clinicOwnerHome');
    if (!root) return;
    root.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button') : null;
      if (b) {
        if (b.hasAttribute('data-cw-f')) { state.filter = b.getAttribute('data-cw-f'); renderDaily(); return; }
        if (b.hasAttribute('data-cw-k')) { state.kind = b.getAttribute('data-cw-k'); renderDaily(); return; }
        if (b.hasAttribute('data-cw-kind')) { state.kind = b.getAttribute('data-cw-kind'); renderDaily(); var d = $('clinicOwnerDash'); if (d && d.scrollIntoView) { try { d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) {} } return; }
        if (b.hasAttribute('data-cw-act')) { actRequest(b); return; }
        if (b.hasAttribute('data-cw-g')) { state.trtGroup = b.getAttribute('data-cw-g'); renderTrt(); return; }
        if (b.hasAttribute('data-cw-save')) { saveTreatment(b); return; }
        if (b.hasAttribute('data-cw-note')) { saveNote(b); return; }
      }
    });
    root.addEventListener('toggle', function (e) {
      var t = e.target;
      if (!t || !t.matches) return;
      if (t.matches('details.cw-it')) state.open[t.getAttribute('data-key')] = t.open;
      else if (t.matches('details.cw-day')) state.openDays[t.getAttribute('data-date')] = t.open;
    }, true);
    var addForm = $('cwAddForm');
    if (addForm) addForm.addEventListener('submit', function (e) { e.preventDefault(); addTreatment(); });
  }

  /* ── 데이터 로드 ── */
  function loadOverview() {
    api('/v1/clinic/owner/overview').then(function (r) {
      if (!r.ok || !r.body || !r.body.ok) {
        var box = $('cwDaily'); if (box) box.innerHTML = '<p class="cw-msg">' + esc(r.status === 401 || r.status === 403 ? '원장·실장(사장님) 로그인 세션에서만 열립니다.' : '현황을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.') + '</p>';
        return;
      }
      state.overview = r.body;
      state.cards = r.body.cards || {};
      state.days = r.body.days || [];
      renderCards(); renderDaily(); renderAi(); renderLang();
    }).catch(function () {
      var box = $('cwDaily'); if (box) box.innerHTML = '<p class="cw-msg">현황을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>';
    });
  }
  function loadTreatments() {
    api('/v1/clinic/owner/treatments').then(function (r) {
      if (!r.ok || !r.body || !r.body.ok) { var l = $('cwList'); if (l) l.innerHTML = '<p class="cw-msg">' + esc(r.status === 401 || r.status === 403 ? '원장·실장(사장님) 로그인 세션에서만 열립니다.' : '시술 항목을 불러오지 못했습니다.') + '</p>'; return; }
      state.trt = r.body;
      renderTrt();
    }).catch(function () { var l = $('cwList'); if (l) l.innerHTML = '<p class="cw-msg">시술 항목을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>'; });
  }

  function renderCards() {
    var c = state.cards || {};
    var cards = [
      '<div class="cw-card"><span class="ol">📅 예약 요청</span><b>' + esc(num(c.booking && c.booking.total)) + '<small>건</small></b><span class="os">대기 ' + esc(num(c.booking && c.booking.new)) + '건</span></div>',
      '<div class="cw-card"><span class="ol">📝 사전 문진</span><b>' + esc(num(c.precheck && c.precheck.total)) + '<small>건</small></b><span class="os">대기 ' + esc(num(c.precheck && c.precheck.new)) + '건</span></div>',
      '<div class="cw-card"><span class="ol">🤖 24시간 AI CS</span><b>' + esc(num(c.cs && c.cs.total)) + '<small>건</small></b><span class="os">대기 ' + esc(num(c.cs && c.cs.new)) + ' · 이관 ' + esc(num(c.needs_human)) + '</span></div>',
      '<div class="cw-card"><span class="ol">💰 시술 항목</span><b>' + esc(num(c.treatments_active)) + '<small>개</small></b><span class="os">구분 ' + esc(num(c.treatments_categories)) + ' · 전체 ' + esc(num(c.treatments_total)) + '</span></div>'
    ].join('');
    var box = $('cwCards'); if (box) box.innerHTML = cards;
  }

  function renderAi() {
    var c = state.cards || {};
    var box = $('cwAiCards'); if (!box) return;
    box.innerHTML =
      '<div class="cw-card"><span class="ol">🤖 AI CS 문의</span><b>' + esc(num(c.cs && c.cs.total)) + '<small>건</small></b><span class="os">대기 ' + esc(num(c.cs && c.cs.new)) + '건</span></div>' +
      '<div class="cw-card"><span class="ol">🙋 사람 이관 대기</span><b>' + esc(num(c.needs_human)) + '<small>건</small></b><span class="os">위험 증상·민원·의료 판단 → 즉시 이관</span></div>';
  }

  function renderLang() {
    var box = $('cwLangs'); if (!box) return;
    var all = [];
    (state.days || []).forEach(function (d) { (d.items || []).forEach(function (it) { all.push(it); }); });
    var cnt = { ko: 0, en: 0, ja: 0 };
    all.forEach(function (it) { if (cnt[it.lang] !== undefined) cnt[it.lang] += 1; });
    box.innerHTML =
      '<span class="cw-lang">한국어<b>' + cnt.ko + '</b></span>' +
      '<span class="cw-lang">English<b>' + cnt.en + '</b></span>' +
      '<span class="cw-lang">日本語<b>' + cnt.ja + '</b></span>' +
      '<span class="cw-lang">전체 접수<b>' + all.length + '</b></span>';
  }

  /* ── 상태·유형 표기 ── */
  function statusBadge(st) {
    if (st === 'new') return ['대기', 'wait'];
    if (st === 'confirmed') return ['확정', 'done'];
    if (st === 'done') return ['완료', 'done'];
    if (st === 'declined') return ['보류', 'off'];
    return [st || '-', ''];
  }
  function kindShort(k) { return k === 'booking' ? '예약' : k === 'precheck' ? '사전문진' : k === 'cs' ? 'AI CS' : k; }
  function kindCls(k) { return k === 'booking' ? 'is-b' : k === 'precheck' ? 'is-p' : 'is-c'; }
  function isWait(x) { return x.status === 'new'; }
  function fmtKst(iso) {
    try { return new Date(iso).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }); } catch (e) { return String(iso || ''); }
  }
  function fmtDayHead(date) {
    try {
      var wd = ['일', '월', '화', '수', '목', '금', '토'][new Date(date + 'T12:00:00+09:00').getDay()] || '';
      return date + (wd ? ' (' + wd + ')' : '');
    } catch (e) { return date; }
  }
  function kv(k, v) { if (v === null || v === undefined || v === '') return ''; return '<div><dt>' + esc(k) + '</dt><dd>' + v + '</dd></div>'; }

  function detailHtml(x) {
    var sb = statusBadge(x.status);
    var hope = [x.hope_date, x.slot].filter(Boolean).join(' ');
    return '<dl class="cw-kv">' +
      kv('접수번호', esc(x.receipt_no || '-')) +
      kv('상태', '<b>' + esc(sb[0]) + '</b>' + (x.needs_human ? ' · 사람 이관 대기' : '')) +
      kv('유형', esc(x.kind_label || kindShort(x.kind))) +
      kv('환자/문의자', esc(x.name_masked || '-')) +
      kv('연락처', esc(x.contact_masked || '-')) +
      kv('언어', esc(x.lang_label || '-')) +
      kv('희망 일시', esc(hope || '-')) +
      kv('내용', esc(x.topic || x.summary || '-')) +
      (x.detail ? kv('상세 내용', esc(x.detail)) : '') +
      kv('접수 시각', esc(fmtKst(x.created_at))) +
      (x.handled_at ? kv('처리 시각', esc(fmtKst(x.handled_at))) : '') +
      (x.owner_note ? kv('처리 메모', esc(x.owner_note)) : '') +
      '</dl>' +
      '<div class="cw-acts">' +
        '<button type="button" class="cw-btn p" data-cw-act="confirmed" data-id="' + esc(x.id) + '">확정 처리</button>' +
        '<button type="button" class="cw-btn" data-cw-act="done" data-id="' + esc(x.id) + '">완료 처리</button>' +
        '<button type="button" class="cw-btn" data-cw-act="declined" data-id="' + esc(x.id) + '">보류</button>' +
        '<button type="button" class="cw-btn" data-cw-act="new" data-id="' + esc(x.id) + '">대기로 되돌리기</button>' +
      '</div>' +
      '<div class="cw-noteinput"><input type="text" maxlength="300" data-cw-noteinput="' + esc(x.id) + '" placeholder="처리 메모 (선택, 예: 12-30 오전 확정 안내)" value="' + esc(x.owner_note || '') + '">' +
        '<button type="button" class="cw-btn" data-cw-note="' + esc(x.id) + '">메모 저장</button></div>' +
      '<p class="cw-st" data-cw-st="' + esc(x.id) + '" role="status" aria-live="polite"></p>';
  }

  function rowHtml(x) {
    var sb = statusBadge(x.status);
    var open = !!state.open[x.id];
    var who = x.name_masked || (x.kind === 'cs' ? 'AI 상담' : '익명');
    return '<details class="cw-it" data-key="' + esc(x.id) + '" data-kind="' + esc(x.kind) + '"' + (open ? ' open' : '') + '>' +
      '<summary>' +
        '<span class="cw-it-time">' + esc(x.time || '') + '</span>' +
        '<span class="cw-it-who">' + esc(who) + '</span>' +
        '<span class="cw-it-kind ' + kindCls(x.kind) + '">' + esc(kindShort(x.kind)) + (x.lang_label ? ' · ' + esc(x.lang_label) : '') + '</span>' +
        '<span class="cw-it-no">' + esc(x.receipt_no || '') + '</span>' +
        '<span class="cw-it-b ' + sb[1] + '">' + esc(sb[0]) + '</span>' +
      '</summary>' +
      '<div class="cw-it-d">' + detailHtml(x) + '</div></details>';
  }

  function renderDaily() {
    var box = $('cwDaily'); if (!box) return;
    var entries = [];
    (state.days || []).forEach(function (day) {
      (day.items || []).forEach(function (x) { entries.push(x); });
    });
    /* 필터 칩(건수 포함) — 상태: 전체/대기/완료/보류 */
    var cnt = { all: entries.length, wait: 0, done: 0, declined: 0 };
    var kcnt = { all: entries.length, booking: 0, precheck: 0, cs: 0 };
    entries.forEach(function (x) {
      if (isWait(x)) cnt.wait += 1; else if (x.status === 'declined') cnt.declined += 1; else cnt.done += 1;
      if (kcnt[x.kind] !== undefined) kcnt[x.kind] += 1;
    });
    var fbox = $('cwFilters');
    if (fbox) {
      fbox.innerHTML = [['all', '전체', cnt.all], ['wait', '대기', cnt.wait], ['done', '완료', cnt.done], ['declined', '보류', cnt.declined]].map(function (c) {
        return '<button type="button" role="tab" class="cw-fil' + (state.filter === c[0] ? ' on' : '') + '" data-cw-f="' + c[0] + '" aria-selected="' + (state.filter === c[0] ? 'true' : 'false') + '">' + c[1] + ' <b>' + c[2] + '</b></button>';
      }).join('');
    }
    var kbox = $('cwKindFilters');
    if (kbox) {
      kbox.innerHTML = [['all', '전체 유형', kcnt.all], ['booking', '📅 예약', kcnt.booking], ['precheck', '📝 사전문진', kcnt.precheck], ['cs', '🤖 AI CS', kcnt.cs]].map(function (c) {
        return '<button type="button" role="tab" class="cw-fil kind' + (state.kind === c[0] ? ' on' : '') + '" data-cw-k="' + c[0] + '" aria-selected="' + (state.kind === c[0] ? 'true' : 'false') + '">' + c[1] + ' <b>' + c[2] + '</b></button>';
      }).join('');
    }
    if (!entries.length) {
      box.innerHTML = '<p class="cw-msg" style="color:var(--muted)">아직 접수된 예약·사전 문진·AI CS 문의가 없습니다. 손님 화면의 예약 요청·사전 문진·24시간 AI 상담에서 접수되면 여기에 일자별로 쌓입니다.</p>';
      return;
    }
    var list = entries.filter(function (x) {
      var okStatus = state.filter === 'all' ? true : state.filter === 'wait' ? isWait(x) : state.filter === 'done' ? (!isWait(x) && x.status !== 'declined') : state.filter === 'declined' ? x.status === 'declined' : true;
      var okKind = state.kind === 'all' ? true : x.kind === state.kind;
      return okStatus && okKind;
    });
    if (!list.length) { box.innerHTML = '<p class="cw-msg" style="color:var(--muted)">이 필터에 해당하는 접수 건이 없습니다.</p>'; return; }
    var byDay = {}, order = [];
    list.forEach(function (x) { if (!byDay[x.date]) { byDay[x.date] = []; order.push(x.date); } byDay[x.date].push(x); });
    order.sort(function (a, b) { return a < b ? 1 : a > b ? -1 : 0; });
    box.innerHTML = order.map(function (date, idx) {
      var arr = byDay[date].slice().sort(function (a, b) { return new Date(b.created_at).getTime() - new Date(a.created_at).getTime(); });
      var cBook = arr.filter(function (x) { return x.kind === 'booking'; }).length;
      var cPre = arr.filter(function (x) { return x.kind === 'precheck'; }).length;
      var cCs = arr.filter(function (x) { return x.kind === 'cs'; }).length;
      var sub = [cBook ? '예약 ' + cBook : '', cPre ? '사전문진 ' + cPre : '', cCs ? 'AI CS ' + cCs : ''].filter(Boolean).join(' · ');
      var dayOpen = state.openDays[date] === undefined ? (idx === 0) : !!state.openDays[date];
      return '<details class="cw-day" data-date="' + esc(date) + '"' + (dayOpen ? ' open' : '') + '>' +
        '<summary><span class="cw-day-d">' + esc(fmtDayHead(date)) + ' · 총 <b>' + arr.length + '건</b> <small>(' + esc(sub) + ')</small></span>' +
          '<span class="cw-day-x" aria-hidden="true">▾</span></summary>' +
        '<div class="cw-day-body">' + arr.map(rowHtml).join('') + '</div></details>';
    }).join('');
  }

  function findItem(id) {
    var hit = null;
    (state.days || []).forEach(function (d) { (d.items || []).forEach(function (x) { if (x.id === id) hit = x; }); });
    return hit;
  }
  function patchLocal(item) {
    var old = findItem(item.id);
    if (old) { for (var k in item) if (Object.prototype.hasOwnProperty.call(item, k)) old[k] = item[k]; }
  }
  function actRequest(btn) {
    var id = btn.getAttribute('data-id');
    var status = btn.getAttribute('data-cw-act');
    var noteEl = document.querySelector('[data-cw-noteinput="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
    var note = noteEl ? noteEl.value.trim() : undefined;
    var stEl = document.querySelector('[data-cw-st="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
    btn.disabled = true;
    var body = { status: status };
    if (note !== undefined) body.ownerNote = note;
    api('/v1/clinic/owner/requests/' + encodeURIComponent(id), { method: 'PATCH', body: body }).then(function (r) {
      btn.disabled = false;
      if (!r.ok || !r.body || !r.body.ok) { if (stEl) { stEl.textContent = (r.body && r.body.message) || '처리하지 못했습니다.'; stEl.className = 'cw-st err'; } return; }
      var it = r.body.item || {};
      patchLocal(it);
      if (stEl) { stEl.textContent = '저장됨 ✓ 상태: ' + (it.status_label || it.status); stEl.className = 'cw-st ok'; }
      renderCards(); renderDaily();
    }).catch(function () { btn.disabled = false; if (stEl) { stEl.textContent = '처리하지 못했습니다. 잠시 후 다시 시도해 주세요.'; stEl.className = 'cw-st err'; } });
  }
  function saveNote(btn) {
    var id = btn.getAttribute('data-cw-note');
    var noteEl = document.querySelector('[data-cw-noteinput="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
    var stEl = document.querySelector('[data-cw-st="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
    var note = noteEl ? noteEl.value.trim() : '';
    btn.disabled = true;
    api('/v1/clinic/owner/requests/' + encodeURIComponent(id), { method: 'PATCH', body: { ownerNote: note } }).then(function (r) {
      btn.disabled = false;
      if (!r.ok || !r.body || !r.body.ok) { if (stEl) { stEl.textContent = (r.body && r.body.message) || '메모를 저장하지 못했습니다.'; stEl.className = 'cw-st err'; } return; }
      patchLocal(r.body.item || {});
      if (stEl) { stEl.textContent = '메모 저장됨 ✓'; stEl.className = 'cw-st ok'; }
      renderDaily();
    }).catch(function () { btn.disabled = false; if (stEl) { stEl.textContent = '메모를 저장하지 못했습니다.'; stEl.className = 'cw-st err'; } });
  }

  /* ── 시술 항목·단가 관리 ── */
  function renderTrt() {
    var t = state.trt; if (!t) return;
    var items = t.items || [], cats = t.categories || [];
    if (!state.trtGroup || !cats.some(function (g) { return g.key === state.trtGroup; })) {
      state.trtGroup = (cats[0] || {}).key || null;
    }
    var tabs = $('cwTabs');
    if (tabs) {
      tabs.innerHTML = cats.map(function (g) {
        return '<button type="button" role="tab" class="cw-tab' + (g.key === state.trtGroup ? ' on' : '') + '" data-cw-g="' + esc(g.key) + '" aria-selected="' + (g.key === state.trtGroup ? 'true' : 'false') + '">' + esc(g.label) + '<span>' + esc(g.count) + '</span></button>';
      }).join('');
    }
    var sel = $('cwAddCat');
    if (sel && sel.options.length !== cats.length) {
      sel.innerHTML = cats.map(function (g) { return '<option value="' + esc(g.key) + '">' + esc(g.label) + '</option>'; }).join('');
    }
    if (sel && state.trtGroup) sel.value = state.trtGroup;
    var list = items.filter(function (it) { return it.category === state.trtGroup; });
    var box = $('cwList');
    if (!box) return;
    if (!list.length) { box.innerHTML = '<p class="cw-msg" style="color:var(--muted)">이 구분에 시술 항목이 없습니다. 맨 아래에서 추가할 수 있습니다.</p>'; return; }
    box.innerHTML = list.map(function (it) {
      var priceVal = it.priceKrw === null || it.priceKrw === undefined ? '' : String(it.priceKrw);
      return '<div class="cw-ti" data-id="' + esc(it.id) + '">' +
        '<div class="cw-ti-h"><b>' + esc(it.name) + '</b><span>단위 ' + esc(it.unit || '1회') + '</span></div>' +
        '<p class="cw-ti-cur" data-cur>현재 단가 <b>' + esc(won(it.priceKrw)) + '</b>' + (it.note ? ' · ' + esc(it.note) : '') + '</p>' +
        '<div class="cw-ti-row">' +
          '<label class="cw-f"><span>단가(원)</span><input type="number" inputmode="numeric" min="0" step="1000" data-f="price" value="' + esc(priceVal) + '" placeholder="미설정" aria-label="' + esc(it.name) + ' 단가(원)"></label>' +
          '<label class="cw-f"><span>시술명</span><input type="text" maxlength="80" data-f="name" value="' + esc(it.name) + '" aria-label="' + esc(it.name) + ' 시술명"></label>' +
        '</div>' +
        '<div class="cw-ti-bot">' +
          '<label class="cw-ti-note"><span>비고</span><input type="text" maxlength="200" data-f="note" value="' + esc(it.note || '') + '" placeholder="비고"></label>' +
          '<button type="button" class="cw-save" data-cw-save>저장</button>' +
        '</div>' +
        '<p class="cw-st" data-st role="status" aria-live="polite"></p>' +
      '</div>';
    }).join('');
  }

  function saveTreatment(btn) {
    var row = btn.closest('.cw-ti'); if (!row) return;
    var id = row.getAttribute('data-id');
    var priceEl = row.querySelector('[data-f="price"]'), nameEl = row.querySelector('[data-f="name"]'), noteEl = row.querySelector('[data-f="note"]');
    var st = row.querySelector('[data-st]');
    var priceRaw = priceEl ? String(priceEl.value).replace(/,/g, '').trim() : '';
    var price = priceRaw === '' ? null : Number(priceRaw);
    if (price !== null && (!isFinite(price) || price < 0)) { if (st) { st.textContent = '단가(원)를 0 이상 숫자로 입력해 주세요.'; st.className = 'cw-st err'; } return; }
    var name = nameEl ? String(nameEl.value).trim() : '';
    if (!name) { if (st) { st.textContent = '시술명을 입력해 주세요.'; st.className = 'cw-st err'; } return; }
    var note = noteEl ? String(noteEl.value).trim() : '';
    btn.disabled = true; if (st) { st.textContent = '저장 중…'; st.className = 'cw-st'; }
    api('/v1/clinic/owner/treatments/' + encodeURIComponent(id), { method: 'PATCH', body: { priceKrw: price, name: name, note: note } }).then(function (r) {
      btn.disabled = false;
      if (!r.ok || !r.body || !r.body.ok) { if (st) { st.textContent = (r.body && r.body.message) || '저장하지 못했습니다.'; st.className = 'cw-st err'; } return; }
      var it = r.body.item || {};
      var list = (state.trt && state.trt.items) || [];
      for (var i = 0; i < list.length; i++) if (list[i].id === id) { list[i] = it; break; }
      var cur = row.querySelector('[data-cur]');
      if (cur) cur.innerHTML = '현재 단가 <b>' + esc(won(it.priceKrw)) + '</b>' + (it.note ? ' · ' + esc(it.note) : '');
      if (st) { st.textContent = '저장됨 ✓'; st.className = 'cw-st ok'; }
    }).catch(function () { btn.disabled = false; if (st) { st.textContent = '저장하지 못했습니다. 잠시 후 다시 시도해 주세요.'; st.className = 'cw-st err'; } });
  }

  function addTreatment() {
    var name = ($('cwAddName') && $('cwAddName').value || '').trim();
    var category = $('cwAddCat') ? $('cwAddCat').value : '';
    var priceRaw = String($('cwAddPrice') && $('cwAddPrice').value || '').replace(/,/g, '').trim();
    var unit = ($('cwAddUnit') && $('cwAddUnit').value || '').trim() || '1회';
    var note = ($('cwAddNote') && $('cwAddNote').value || '').trim();
    var msg = $('cwAddMsg'), btn = $('cwAddBtn');
    function fail(t) { if (msg) { msg.textContent = t; msg.className = 'cw-st err'; } }
    if (!name) { fail('시술명을 입력해 주세요.'); return; }
    if (!category) { fail('구분을 선택해 주세요.'); return; }
    if (priceRaw !== '' && (!isFinite(Number(priceRaw)) || Number(priceRaw) < 0)) { fail('단가(원)를 0 이상 숫자로 입력해 주세요.'); return; }
    var body = { category: category, name: name, unit: unit };
    if (priceRaw !== '') body.priceKrw = Math.round(Number(priceRaw));
    if (note) body.note = note;
    btn.disabled = true; if (msg) { msg.textContent = '추가 저장 중…'; msg.className = 'cw-st'; }
    api('/v1/clinic/owner/treatments', { method: 'POST', body: body }).then(function (r) {
      btn.disabled = false;
      if (!r.ok || !r.body || !r.body.ok) { fail((r.body && r.body.message) || '추가하지 못했습니다.'); return; }
      if (msg) { msg.textContent = '추가됨 ✓ 「' + name + '」 ' + won(body.priceKrw) + ' — 시술 항목·단가 목록에 저장되었습니다.'; msg.className = 'cw-st ok'; }
      $('cwAddName').value = ''; $('cwAddPrice').value = ''; $('cwAddNote').value = '';
      state.trtGroup = category;
      loadTreatments();
      if (state.cards) { state.cards.treatments_active = num(state.cards.treatments_active) + 1; state.cards.treatments_total = num(state.cards.treatments_total) + 1; renderCards(); }
    }).catch(function () { btn.disabled = false; fail('추가하지 못했습니다. 잠시 후 다시 시도해 주세요.'); });
  }

  function startPanel() {
    buildPanel();
    if (!built) return;
    loadOverview();
    loadTreatments();
  }

  /* ══════════════ 손님 접수 → 실제 저장 (/v1/clinic/requests) ══════════════ */
  function setOut(out, html) { if (out) out.innerHTML = html; }
  function doneHtml(kindLabel, code, badge, lines) {
    return '<div class="done"><p class="done-k">' + esc(kindLabel) + '</p>' +
      '<p class="done-code">' + esc(code) + '</p>' +
      '<p><span class="done-badge">' + esc(badge) + '</span> <span class="demo-chip">원장·실장 화면에 접수됨</span></p>' +
      lines + '</div>';
  }
  function judgeLangFromText(t, fallback) {
    var s = String(t || '');
    if (/[\u3040-\u30ff]/.test(s)) return 'ja';
    if (/[\u4e00-\u9fff]/.test(s) && !/[가-힣]/.test(s)) return 'ja';
    if (/[A-Za-z]/.test(s) && !/[가-힣]/.test(s)) return 'en';
    return fallback || 'ko';
  }
  var recentCs = {};
  function recordCs(text, needsHuman) {
    var msg = String(text || '').trim();
    if (!msg) return;
    var key = msg.slice(0, 80);
    var nowMs = Date.now();
    if (recentCs[key] && nowMs - recentCs[key] < 4000) return; /* 같은 질문 연타 중복 방지 */
    recentCs[key] = nowMs;
    postPublic('/v1/clinic/requests', {
      kind: 'cs',
      lang: judgeLangFromText(msg, (document.documentElement.lang || 'ko').slice(0, 2)),
      topic: msg.slice(0, 120),
      summary: msg.slice(0, 200),
      needsHuman: !!needsHuman
    }).catch(function () {});
  }

  function submitBooking(form) {
    var out = $('bkOut');
    var date = $('bkDate'), slot = $('bkSlot'), name = $('bkName'), contact = $('bkContact'), lang = $('bkLang'), agree = $('bkAgree');
    if (!date || !date.value) return setOut(out, '<p class="err">희망 날짜를 선택해 주세요.</p>');
    if (!name.value.trim()) return setOut(out, '<p class="err">성함을 입력해 주세요.</p>');
    if (contact.value.replace(/\s/g, '').length < 6) return setOut(out, '<p class="err">연락처를 다시 확인해 주세요. (국제번호 형식 가능)</p>');
    if (!agree.checked) return setOut(out, '<p class="err">예약 요청 접수에 대한 동의를 체크해 주세요.</p>');
    var btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    postPublic('/v1/clinic/requests', {
      kind: 'booking', lang: lang ? lang.value : '한국어',
      hopeDate: date.value, slot: slot ? slot.value : '',
      name: name.value.trim(), contact: contact.value.trim()
    }).then(function (r) {
      if (btn) btn.disabled = false;
      if (!r.ok || !r.body || !r.body.ok) { setOut(out, '<p class="err">접수하지 못했습니다. 잠시 후 다시 시도해 주세요.</p>'); return; }
      setOut(out, doneHtml('예약 요청 접수번호', r.body.receipt_no, '접수 완료 · 원장·실장 확인 대기',
        '<p>예약 요청이 접수되었습니다. <b>병원 확인 후 확정 안내를 드립니다.</b> (이 화면은 예약 확정이 아닙니다)</p>' +
        '<p class="note">희망 ' + esc(date.value) + ' ' + esc(slot ? slot.value : '') + ' · ' + esc(lang ? lang.value : '') + ' · 시연 데모입니다 — 접수 내용은 원장·실장 화면에 저장되며, 실제 병원 예약·확정은 없습니다.</p>'));
      try { out.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
    }).catch(function () { if (btn) btn.disabled = false; setOut(out, '<p class="err">접수하지 못했습니다. 잠시 후 다시 시도해 주세요.</p>'); });
  }

  function submitPrecheck(form) {
    var out = $('pcOut');
    var langSel = $('pcLang'), purpose = $('pcPurpose'), dateEl = $('pcDate'), slot = $('pcSlot'),
        interest = $('pcInterest'), cond = $('pcCond'), memo = $('pcMemo'),
        a1 = $('pcAgree1'), a2 = $('pcAgree2');
    if (!a1.checked || !a2.checked) return setOut(out, '<p class="err">동의 2종(개인정보 수집·이용 / 건강정보 민감정보)을 모두 체크해야 제출할 수 있습니다.</p>');
    var btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    var detail = [cond && cond.value.trim() ? '기저질환·복용약: ' + cond.value.trim() : '', memo && memo.value.trim() ? '미리 여쭐 내용: ' + memo.value.trim() : ''].filter(Boolean).join(' / ');
    postPublic('/v1/clinic/requests', {
      kind: 'precheck', lang: langSel ? langSel.value : '한국어',
      hopeDate: dateEl && dateEl.value ? dateEl.value : null,
      slot: slot ? slot.value : '',
      topic: (purpose ? purpose.value : '') + (interest && interest.value.trim() ? ' · ' + interest.value.trim() : ''),
      detail: detail || null
    }).then(function (r) {
      if (btn) btn.disabled = false;
      if (!r.ok || !r.body || !r.body.ok) { setOut(out, '<p class="err">접수하지 못했습니다. 잠시 후 다시 시도해 주세요.</p>'); return; }
      setOut(out, doneHtml('사전 문진 접수번호', r.body.receipt_no, '접수 완료 · 원장·실장 확인 대기',
        '<p>사전 문진이 접수되었습니다. 이어서 <b>예약 요청</b>을 남겨 주시면 병원 확인 후 확정 안내를 드립니다. (확정 아님)</p>' +
        '<p class="note">접수 내용: ' + esc(langSel ? langSel.value : '') + ' · ' + esc(purpose ? purpose.value : '') + ' · 희망 ' + esc(dateEl && dateEl.value ? dateEl.value : '일정 미정') + ' ' + esc(slot ? slot.value : '') + ' · 시연 데모라 접수 내용은 원장·실장 화면에 저장되며 실제 병원 전송은 없습니다.</p>'));
      try { out.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
    }).catch(function () { if (btn) btn.disabled = false; setOut(out, '<p class="err">접수하지 못했습니다. 잠시 후 다시 시도해 주세요.</p>'); });
  }

  /* 손님 접수 가로채기(캡처 단계) — demo.js 의 시연 처리보다 먼저 실행한다.
     · 예약 요청·사전 문진: 실제 저장 후 결과 표시, demo.js 처리 중단(stopPropagation).
     · 24시간 AI CS: 질문을 저장만 하고 demo.js 답변은 그대로 진행. */
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || !form.id) return;
    if (form.id === 'bkForm') { e.preventDefault(); e.stopPropagation(); submitBooking(form); return; }
    if (form.id === 'pcForm') { e.preventDefault(); e.stopPropagation(); submitPrecheck(form); return; }
    if (form.id === 'csForm') {
      var inp = $('csInput');
      var txt = inp ? inp.value : '';
      recordCs(txt, /사람|직원|실장|상담원|연결|콜백|전화해|전화 주|사람에게/.test(txt));
    }
  }, true);

  document.addEventListener('click', function (e) {
    var ask = e.target && e.target.closest ? e.target.closest('[data-cs-ask]') : null;
    if (ask) {
      var q = ask.getAttribute('data-cs-ask') || '';
      recordCs(q, /사람에게|연결/.test(q));
    }
  }, true);

  /* 원장 메뉴 클릭 — 유형 필터(예: 진료·상담 예약 → 예약만 보기) */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('#clinicOwnerMenu a[data-cown-item]') : null;
    if (!a) return;
    var key = a.getAttribute('data-cown-item');
    if (key === 'dash') { state.filter = 'all'; state.kind = 'all'; renderDaily(); }
    else if (key === 'booking') { state.filter = 'all'; state.kind = 'booking'; renderDaily(); }
    else if (key === 'aic') { state.filter = 'all'; state.kind = 'cs'; renderDaily(); }
  });

  /* ══════════════ 로그인 확인 — 원장·실장(owner/admin)만 원장 모드 ══════════════ */
  try {
    fetch(API + '/v1/account/session?probe=1', { credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var ok = false;
        if (j && j.authenticated) {
          var roles = Array.isArray(j.roles) ? j.roles : [];
          var isAdmin = !!(j.user && j.user.isAdmin) || roles.indexOf('admin') >= 0;
          ok = isAdmin || roles.indexOf('owner') >= 0;
        }
        applyOwner(ok);
        if (ok) bindLogout();
      })
      .catch(function () { applyOwner(false); });
  } catch (e) { applyOwner(false); }
})();

/* 🏛️ KAMF 공공 안내 — 전국 지자체(243 + 부록 일반구 39) 공통 반응형 페이지 (2027-01-01)
   · 데이터: https://api.aidodo.kr/v1/kamf/public (offices · offices/{id} · biz-notices · issues)
   · 특정 지자체 하드코딩 0 — 어느 지자체든 같은 코드가 같은 방식으로 동작한다.
   · 상태 표기는 접수(캄프) → 공식 창구 안내됨 → 전달 시도 기록 → 시민 처리 확인 뿐 — 행정 접수로 읽히는 표현을 쓰지 않는다.
   · 금지선: 접수 대행·자동 민원 제출이 아니다 — 캄프는 공식 창구 안내와 민원 초안만 만든다. */
(function () {
  'use strict';

  var API = 'https://api.aidodo.kr/v1/kamf/public';
  var APPENDIX_URL = './appendix-general-gu.json';
  var PAGE_LIMIT = 30;
  var CATEGORIES = ['누수', '하수역류', '빗물받이', '포트홀', '가로등', '쓰레기'];
  var CAT_EMOJI = { '누수': '💧', '하수역류': '🚿', '빗물받이': '🌧️', '포트홀': '🕳️', '가로등': '💡', '쓰레기': '🗑️' };
  var CHECKDATE = '2027-01-01';
  var BADGE = '기관 미확인';

  /* brief 고정 문장 — 그대로 쓴다 */
  var NO_PROXY = '접수 대행·자동 민원 제출이 아닙니다. 실제 민원 접수는 국민신문고·안전신문고·정부24 또는 지자체 공식 창구로 직접 진행해 주세요.';
  var GUARDRAILS = [
    '캄프 접수번호(PUB-…)는 캄프 접수(정리) 번호입니다 — 공식 기관이 발급한 접수번호가 아니며, 두 번호는 다른 칸입니다.',
    '자격·수급·감면·승인·허가 가능 여부를 단정하지 않습니다 — 준비 → 공식 신청 → 담당 확인 후 확정입니다.',
    '주민등록번호·소득·재산 등 민감정보는 수집·보관하지 않습니다 — 공식 창구 링크로만 연결합니다.',
    '긴급·위기 상황은 112·119·129 등 공식 긴급 연결을 먼저 이용하세요.',
    '캄프는 공공기관이 아닙니다 — \'기관 미확인\' 배지·출처·확인일 고정, 혜택알리미·정책자금 등 사칭에 주의하세요.'
  ];
  var STATUS_FLOW = ['접수(캄프)', '공식 창구 안내됨', '전달 시도 기록', '시민 처리 확인'];
  var DISCLAIMER = '공개 발간물 기준 정보입니다. 기관 확인 전이며, 자격·수급·접수 확정은 공식 기관 몫입니다.';
  var BOUNDARY = '캄프는 기관에 대신 접수·전달하지 않으며, 공식 창구 안내만 합니다.';

  var S = {
    booted: false,
    appendix: [],
    appendixErr: null,
    sidos: [],
    counts: { metro: null, basic: null, appendix: null },
    q: '', sido: '', level: '',
    offset: 0, total: 0, hasMore: false, results: [], listSeq: 0, listLoading: false, listErr: null, listReady: false,
    detail: null, officeSeq: 0, currentRef: '',
    form: { cat: '' },
    draft: null, draftBusy: false, draftErr: null,
    issues: null, issuesSeq: 0, issuesBusy: false, issuesErr: null, issuesLimit: 20,
    biz: { open: false, busy: false, loaded: false, data: null, err: null }
  };

  var $ = function (id) { return document.getElementById(id); };
  var viewHome = $('viewHome');
  var viewDetail = $('viewDetail');

  /* ── 작은 도구 ─────────────────────────────────────────── */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(n) {
    if (n == null || isNaN(Number(n))) return '—';
    try { return Number(n).toLocaleString('ko-KR'); } catch (e) { return String(n); }
  }
  function norm(v) { return String(v == null ? '' : v).replace(/\s+/g, '').toLowerCase(); }
  function safeUrl(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; }
  function kst(iso) {
    if (!iso) return '';
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
    } catch (e) { return ''; }
  }
  function toast(msg) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 3200);
  }

  function apiGet(path, timeoutMs) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, timeoutMs || 15000) : null;
    return fetch(API + path, { method: 'GET', headers: { accept: 'application/json' }, cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) {
        return r.text().then(function (txt) {
          var j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { j = null; }
          return { status: r.status, ok: r.ok, data: j };
        });
      })
      .catch(function (e) {
        return { status: 0, ok: false, data: null, error: (e && e.name === 'AbortError') ? 'timeout' : 'network' };
      })
      .then(function (out) { if (timer) clearTimeout(timer); return out; });
  }

  function apiPost(path, body, timeoutMs) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, timeoutMs || 20000) : null;
    return fetch(API + path, { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined })
      .then(function (r) {
        return r.text().then(function (txt) {
          var j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { j = null; }
          return { status: r.status, ok: r.ok, data: j };
        });
      })
      .catch(function (e) {
        return { status: 0, ok: false, data: null, error: (e && e.name === 'AbortError') ? 'timeout' : 'network' };
      })
      .then(function (out) { if (timer) clearTimeout(timer); return out; });
  }

  function errText(r) {
    if (!r) return '알 수 없는 오류';
    if (r.status === 0) return r.error === 'timeout' ? '서버 응답이 늦어 시간이 지났습니다(timeout).' : '서버에 연결하지 못했습니다(network).';
    var code = (r.data && (r.data.error || r.data.message_ko)) || r.error || '';
    return 'HTTP ' + r.status + (code ? ' · ' + code : '');
  }

  /* ── 부록 일반구 목록(데이터 파일) ───────────────────── */
  function loadAppendix() {
    return fetch(APPENDIX_URL, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (j && Array.isArray(j.items)) { S.appendix = j.items; S.counts.appendix = j.items.length; }
        else S.appendixErr = '목록 파일을 읽지 못했습니다.';
      })
      .catch(function () { S.appendixErr = '목록 파일을 읽지 못했습니다.'; });
  }

  /* ── 처음 데이터: 시·도 칩 + 건수 ───────────────────── */
  function loadMeta() {
    return apiGet('/offices?level=metropolitan&limit=50').then(function (r) {
      if (r.ok && r.data && r.data.ok) {
        var list = r.data.results || [];
        S.sidos = list.map(function (o) { return o.sido; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; });
        if (typeof r.data.total === 'number') S.counts.metro = r.data.total;
      } else S.sidos = [];
    }).then(function () {
      return apiGet('/offices?level=basic&limit=1').then(function (r) {
        if (r.ok && r.data && r.data.ok && typeof r.data.total === 'number') S.counts.basic = r.data.total;
      });
    });
  }

  /* ── 본문 머리/꼬리 ──────────────────────────────────── */
  function renderFoot() {
    var f = $('pubFoot'); if (!f) return;
    f.innerHTML =
      '<p>' + esc(DISCLAIMER) + '</p>' +
      '<p>' + esc(BOUNDARY) + '</p>' +
      '<p>캄프는 공공기관이 아닙니다 — \'' + esc(BADGE) + '\' 배지·출처·확인일(' + esc(CHECKDATE) + ') 고정, 혜택알리미·정책자금 등 사칭에 주의하세요.</p>' +
      '<p>© 2026 KRSYS Inc. · AIDODO (aidodo.kr) · b2b@aidodo.kr · <a href="/" target="_blank" rel="noopener">캄프 홈</a></p>';
  }

  /* ══════════════════════════════════════════════════════
     홈 — 전국 지자체 찾기 + 소상공인24 지원사업
     ══════════════════════════════════════════════════════ */
  function renderHomeShell() {
    viewHome.innerHTML =
      '<div class="hero">' +
        '<p class="kicker">KAMF 공공 안내 · ' + esc(BADGE) + ' · 확인일 ' + esc(CHECKDATE) + '</p>' +
        '<h1 id="homeTitle">전국 지자체 공식 창구 찾기</h1>' +
        '<p id="homeLead">전국 지방자치단체와 부록 일반구를 한 곳에서 찾습니다. 지자체를 고르면 공식 창구와 생활불편 민원 초안·소상공인24 공고를 볼 수 있습니다.</p>' +
      '</div>' +
      '<div class="card search-card">' +
        '<form class="search-row" id="searchForm" role="search" novalidate>' +
          '<label class="sr-only" for="qInput">지자체 이름으로 찾기</label>' +
          '<input id="qInput" name="q" type="search" inputmode="search" autocomplete="off" enterkeyhint="search" placeholder="지자체 이름을 적어 주세요 (옛 이름도 됩니다)" aria-label="지자체 이름으로 찾기">' +
          '<button type="submit" class="btn btn-primary" id="searchBtn">찾기</button>' +
        '</form>' +
        '<div class="chip-row" id="sidoChips" role="group" aria-label="시·도 고르기"></div>' +
        '<div class="chip-row" id="levelChips" role="group" aria-label="구분 고르기"></div>' +
      '</div>' +
      '<div class="result-meta" id="resultMeta" aria-live="polite"></div>' +
      '<div id="listNotice"></div>' +
      '<ul class="office-list" id="officeList"></ul>' +
      '<div id="listMore"></div>' +
      '<section class="card" id="bizSection" aria-labelledby="bizTitle">' +
        '<details class="biz" id="bizDetails">' +
          '<summary id="bizTitle"><span>📢 소상공인24 최신 지원사업 <span id="bizCount"></span></span><span class="caret" aria-hidden="true">▶</span></summary>' +
          '<div id="bizBody"></div>' +
        '</details>' +
      '</section>';
  }

  function renderChips() {
    var sc = $('sidoChips'); var lc = $('levelChips');
    if (sc) {
      var b = '<button type="button" class="chip" data-kind="sido" data-val="" aria-pressed="' + (S.sido === '' ? 'true' : 'false') + '">전체</button>';
      S.sidos.forEach(function (sd) {
        b += '<button type="button" class="chip" data-kind="sido" data-val="' + esc(sd) + '" aria-pressed="' + (S.sido === sd ? 'true' : 'false') + '">' + esc(sd) + '</button>';
      });
      sc.innerHTML = '<p class="lbl">지역(시·도)</p><div class="chip-scroll">' + b + '</div>';
    }
    if (lc) {
      var m = S.counts.metro != null ? ' ' + S.counts.metro : '';
      var bb = S.counts.basic != null ? ' ' + S.counts.basic : '';
      var a = S.counts.appendix != null ? ' ' + S.counts.appendix : '';
      var h2 = '<button type="button" class="chip" data-kind="level" data-val="" aria-pressed="' + (S.level === '' ? 'true' : 'false') + '">전체</button>';
      h2 += '<button type="button" class="chip" data-kind="level" data-val="metropolitan" aria-pressed="' + (S.level === 'metropolitan' ? 'true' : 'false') + '">광역' + m + '</button>';
      h2 += '<button type="button" class="chip" data-kind="level" data-val="basic" aria-pressed="' + (S.level === 'basic' ? 'true' : 'false') + '">기초' + bb + '</button>';
      h2 += '<button type="button" class="chip" data-kind="level" data-val="appendix" aria-pressed="' + (S.level === 'appendix' ? 'true' : 'false') + '">부록 일반구' + a + '</button>';
      lc.innerHTML = '<p class="lbl">구분</p><div class="chip-scroll">' + h2 + '</div>';
    }
  }

  function renderLead() {
    var el = $('homeLead'); if (!el) return;
    var parts = [];
    if (S.counts.metro != null || S.counts.basic != null) {
      parts.push('전국 ' + num(S.counts.metro) + '개 광역 + ' + num(S.counts.basic) + '개 기초');
    } else {
      parts.push('전국 지방자치단체');
    }
    var lead = parts[0];
    if (S.counts.appendix != null) lead += ' · 부록 일반구 ' + num(S.counts.appendix) + '곳';
    lead += '을 같은 방식으로 찾습니다. 지자체를 고르면 공식 창구와 생활불편 민원 초안·소상공인24 공고를 볼 수 있습니다.';
    el.textContent = lead;
  }

  function officeCard(o, isAppendix) {
    var alias = [];
    if (o.former_name) alias.push('옛 이름: ' + o.former_name);
    if (Array.isArray(o.aliases) && o.aliases.length) alias.push('다른 이름: ' + o.aliases.slice(0, 4).join(', '));
    var sub = [];
    if (o.sido) sub.push(o.sido);
    sub.push(o.level || (isAppendix ? '일반구' : '지자체'));
    if (isAppendix || o.appendix) sub.push('부록 일반구 · 243 집계 제외' + (o.parent_name ? ' · 상위 ' + o.parent_name : ''));
    sub.push('확인일 ' + (o.checked_at || CHECKDATE));
    return '<li><a class="office-card' + (isAppendix || o.appendix ? ' is-appendix' : '') + '" href="?office=' + encodeURIComponent(o.id) + '" data-office="' + esc(o.id) + '">' +
      '<span class="oc-top"><span class="oc-name">' + esc(o.name || '') + '</span>' +
      '<span class="badge badge-warn">' + esc(o.verify_badge || BADGE) + '</span>' +
      (o.appendix || isAppendix ? '<span class="badge badge-plain">일반구(부록)</span>' : '') + '</span>' +
      '<p class="oc-sub">' + esc(sub.join(' · ')) + '</p>' +
      (alias.length ? '<p class="oc-alias">' + esc(alias.join(' · ')) + '</p>' : '') +
      '</a></li>';
  }

  function appendixMatches() {
    var q = norm(S.q);
    return S.appendix.filter(function (a) {
      if (S.sido && a.sido !== S.sido) return false;
      if (!q) return true;
      return norm(a.name).indexOf(q) >= 0 || norm(a.short_name).indexOf(q) >= 0 || norm(a.parent_name).indexOf(q) >= 0 || norm(a.sido).indexOf(q) >= 0;
    });
  }

  function renderList() {
    var meta = $('resultMeta'); var list = $('officeList'); var more = $('listMore'); var notice = $('listNotice');
    if (!meta || !list || !more || !notice) return;
    var filtered = !!(S.q || S.sido || S.level);

    if (S.listLoading && !S.results.length) {
      meta.innerHTML = '<b>찾는 중…</b>';
      notice.innerHTML = '';
      list.innerHTML = '<li><div class="loading-line"><span class="spinner dark" aria-hidden="true"></span>지자체 목록을 불러오고 있습니다…</div></li>';
      more.innerHTML = '';
      return;
    }
    if (S.listErr) {
      meta.innerHTML = '<b>목록을 불러오지 못했습니다</b>';
      notice.innerHTML = '';
      list.innerHTML = '';
      more.innerHTML = '<div class="notice notice-danger"><p>지자체 목록을 불러오지 못했습니다. (' + esc(S.listErr) + ')</p>' +
        '<p style="margin-top:10px"><button type="button" class="btn btn-primary btn-sm" data-act="retry-list">다시 불러오기</button></p></div>';
      return;
    }

    var appList = [];
    if (S.level === 'appendix') {
      appList = S.results;
      meta.innerHTML = '<b>부록 일반구 ' + num(appList.length) + '곳</b><span>자치구·기초자치단체가 아닌 일반구 — 243개 정본 집계에는 들어가지 않습니다.</span>';
    } else if (S.level !== '' ) {
      meta.innerHTML = '<b>' + (filtered ? '조건에 맞는 곳 ' + num(S.total) + '곳' : '전국 ' + num(S.total) + '곳') + '</b><span>' + (filtered ? '검색·선택한 조건의 결과입니다.' : '') + '</span>';
    } else {
      if (!S.hasMore && !S.listLoading) appList = appendixMatches().filter(function (a) { return !S.results.some(function (r) { return r.id === a.id; }); });
      meta.innerHTML = '<b>' + (S.listReady ? (filtered ? '조건에 맞는 곳 ' + num(S.total) + '곳' : '전국 ' + num(S.total) + '곳 중 ' + num(S.results.length) + '곳 표시') : '찾는 중…') + '</b>' +
        '<span>' + (appList.length ? ' + 부록 일반구 ' + num(appList.length) + '곳' : '') + '</span>';
    }

    /* 옛 이름 안내 — 검색어가 다른 이름(별칭)과 같고 이름은 다르면 */
    var hint = '';
    var qn = norm(S.q);
    if (qn && S.level !== 'appendix') {
      var hit = null;
      for (var i = 0; i < S.results.length; i++) {
        var o = S.results[i];
        if (norm(o.name) === qn) continue;
        var al = Array.isArray(o.aliases) ? o.aliases : [];
        if (al.some(function (a) { return norm(a) === qn; })) { hit = o; break; }
      }
      if (hit) {
        hint += '<div class="notice notice-info" style="margin-top:10px"><p>‘' + esc(S.q) + '’은(는) 옛 이름·다른 이름입니다 → <b>' + esc(hit.name) + '</b>(' + esc(hit.sido || '') + ')로 안내합니다.</p>' +
          '<p style="margin-top:8px"><a class="btn btn-primary btn-sm" href="?office=' + encodeURIComponent(hit.id) + '" data-office="' + esc(hit.id) + '">' + esc(hit.name) + ' 상세 열기 →</a></p></div>';
      }
    }
    if (S.appendixErr) hint += '<div class="notice notice-warn" style="margin-top:10px"><p>부록 일반구 목록을 읽지 못했습니다. (' + esc(S.appendixErr) + ')</p></div>';
    notice.innerHTML = hint;

    var html = '';
    if (S.level === 'appendix') {
      html = appList.map(function (a) {
        return officeCard({ id: a.id, name: a.name, sido: a.sido, level: '일반구', aliases: a.short_name && a.short_name !== a.name ? [a.short_name] : [], appendix: 'general_gu', parent_name: a.parent_name, verify_badge: BADGE, checked_at: CHECKDATE }, true);
      }).join('');
    } else {
      html = S.results.map(function (o) { return officeCard(o, false); }).join('');
      if (appList.length) {
        html += '<li style="margin-top:8px"><h2 class="sec" style="margin:6px 2px 2px">부록 일반구 ' + num(appList.length) + '곳</h2><p class="hint" style="margin:0 2px 6px">자치구·기초자치단체가 아닌 일반구입니다(243개 정본 집계 제외).</p></li>';
        html += appList.map(function (a) {
          return officeCard({ id: a.id, name: a.name, sido: a.sido, level: '일반구', aliases: a.short_name && a.short_name !== a.name ? [a.short_name] : [], appendix: 'general_gu', parent_name: a.parent_name, verify_badge: BADGE, checked_at: CHECKDATE }, true);
        }).join('');
      }
    }
    if (!html) {
      html = '<li><div class="notice"><p>찾는 지자체가 없습니다. 이름을 줄여서 다시 찾아보세요. (예: ‘OO구’, ‘OO시’처럼 뒤쪽 이름만)</p>' +
        '<p style="margin-top:8px"><button type="button" class="btn btn-quiet btn-sm" data-act="clear-filters">검색 조건 지우기</button></p></div></li>';
    }
    list.innerHTML = html;
    more.innerHTML = (S.level !== 'appendix' && S.hasMore) ?
      '<div class="copy-row" style="margin-top:12px"><button type="button" class="btn btn-ghost btn-block" id="moreBtn" data-act="more">' + (S.listLoading ? '불러오는 중…' : '더 보기 (' + num(S.results.length) + ' / ' + num(S.total) + ')') + '</button></div>'
      : (S.listLoading ? '<div class="loading-line"><span class="spinner dark" aria-hidden="true"></span>더 불러오고 있습니다…</div>' : '');
  }

  function loadList(append) {
    var seq = ++S.listSeq;
    var prev = append ? S.results.slice() : [];
    S.listErr = null;
    if (!append) { S.results = []; S.offset = 0; S.listReady = false; }

    if (S.level === 'appendix') {
      S.results = appendixMatches();
      S.total = S.results.length; S.hasMore = false; S.listLoading = false; S.listReady = true;
      renderList();
      return Promise.resolve();
    }

    S.listLoading = true;
    renderList();
    var p = new URLSearchParams();
    p.set('limit', String(PAGE_LIMIT));
    p.set('offset', String(S.offset));
    if (S.q) p.set('q', S.q);
    if (S.sido) p.set('sido', S.sido);
    if (S.level) p.set('level', S.level);
    return apiGet('/offices?' + p.toString()).then(function (r) {
      if (seq !== S.listSeq) return;
      S.listLoading = false;
      if (!r.ok || !r.data || r.data.ok === false) {
        S.listErr = errText(r);
        if (append) S.results = prev;
        renderList();
        return;
      }
      var list = Array.isArray(r.data.results) ? r.data.results : [];
      S.results = append ? prev.concat(list) : list;
      if (typeof r.data.total === 'number') { S.total = r.data.total; }
      S.hasMore = !!r.data.has_more;
      S.listReady = true;
      renderList();
    });
  }

  function setListParams(patch) {
    if (patch.q !== undefined) S.q = patch.q;
    if (patch.sido !== undefined) S.sido = patch.sido;
    if (patch.level !== undefined) S.level = patch.level;
    S.offset = 0;
    renderChips();
    loadList(false);
  }

  /* ── 소상공인24 최신 지원사업 ────────────────────────── */
  function renderBiz() {
    var body = $('bizBody'); var cnt = $('bizCount'); var det = $('bizDetails');
    if (!body) return;
    if (det) det.open = !!S.biz.open;
    if (cnt) cnt.textContent = (S.biz.data && typeof S.biz.data.total === 'number') ? '(' + num(S.biz.data.total) + '건)' : '';
    if (S.biz.busy) { body.innerHTML = '<div class="loading-line"><span class="spinner dark" aria-hidden="true"></span>소상공인24 공고를 불러오고 있습니다…</div>'; return; }
    if (S.biz.err) {
      body.innerHTML = '<div class="notice notice-danger"><p>소상공인24 공고를 지금 불러오지 못했습니다. (' + esc(S.biz.err) + ')</p>' +
        '<p style="margin-top:10px"><button type="button" class="btn btn-primary btn-sm" data-act="biz-retry">다시 불러오기</button></p></div>';
      return;
    }
    var d = S.biz.data;
    if (!d) { body.innerHTML = ''; return; }
    var items = Array.isArray(d.notices) ? d.notices : [];
    var h = '<p class="hint">' + esc(d.source || '소상공인24 공고목록') + '에서 최신 ' + num(items.length) + '건을 그대로 안내합니다. 신청·접수는 소상공인24 공식 창구에서 직접 하세요.</p>';
    if (!items.length) {
      h += '<div class="notice" style="margin-top:10px"><p>지금 표시할 공고가 없습니다.</p></div>';
    } else {
      h += '<ul class="notice-list">' + items.map(function (n) {
        var bp = n.business_period || {}; var rp = n.receipt_period || {};
        var meta = [];
        if (n.business_type) meta.push(n.business_type);
        if (bp.from || bp.to) meta.push('사업기간 ' + (bp.from || '—') + ' ~ ' + (bp.to || '—'));
        if (rp.from || rp.to) meta.push('접수기간 ' + (rp.from || '—') + ' ~ ' + (rp.to || '—'));
        var due = '';
        if (typeof n.deadline_days === 'number') {
          if (n.deadline_days < 0) due = '<span class="badge badge-plain due">접수기간이 지났습니다 (D+' + Math.abs(n.deadline_days) + ')</span>';
          else if (n.deadline_days === 0) due = '<span class="badge badge-warn due">오늘 마감 (D-0)</span>';
          else due = '<span class="badge badge-ok due">마감까지 D-' + n.deadline_days + '</span>';
        }
        return '<li class="notice-item"><b>' + esc(n.title || '') + '</b>' +
          (meta.length ? '<div class="meta">' + esc(meta.join(' · ')) + '</div>' : '') + due + '</li>';
      }).join('') + '</ul>';
    }
    h += '<div class="copy-row" style="margin-top:12px">' +
      '<a class="btn btn-ghost btn-block" href="' + esc(safeUrl(d.official_list_url) || 'https://www.sbiz24.kr') + '" target="_blank" rel="noopener">소상공인24 공고 목록에서 전체 보기 ↗</a>' +
      '<button type="button" class="btn btn-quiet" data-act="biz-retry">새로 고침</button></div>' +
      '<p class="src">' + esc(d.boundary || '') + '</p>' +
      '<p class="src">출처: ' + esc(d.source || '') + ' · 확인 ' + esc(d.checked_at || '') + '</p>';
    body.innerHTML = h;
  }

  function loadBiz() {
    if (S.biz.busy) return Promise.resolve();
    S.biz.busy = true; S.biz.err = null; S.biz.open = true;
    renderBiz();
    return apiGet('/biz-notices?limit=10').then(function (r) {
      S.biz.busy = false;
      if (!r.ok || !r.data || r.data.ok === false) {
        S.biz.err = errText(r);
        S.biz.data = null;
      } else {
        S.biz.data = r.data; S.biz.loaded = true;
      }
      renderBiz();
    });
  }

  function onHomeClick(ev) {
    var t = ev.target.closest ? ev.target.closest('[data-kind],[data-act],a[data-office]') : null;
    if (!t) return;
    if (t.matches('a[data-office]')) {
      ev.preventDefault();
      openOffice(t.getAttribute('data-office'), true);
      return;
    }
    var kind = t.getAttribute('data-kind');
    if (kind === 'sido') { setListParams({ sido: t.getAttribute('data-val') || '' }); return; }
    if (kind === 'level') { setListParams({ level: t.getAttribute('data-val') || '' }); return; }
    var act = t.getAttribute('data-act');
    if (act === 'more') {
      if (S.listLoading || !S.hasMore) return;
      S.offset += PAGE_LIMIT;
      loadList(true);
      return;
    }
    if (act === 'retry-list') { loadList(false); return; }
    if (act === 'clear-filters') {
      var qi = $('qInput'); if (qi) qi.value = '';
      setListParams({ q: '', sido: '', level: '' });
      return;
    }
    if (act === 'biz-retry') { loadBiz(); return; }
  }

  function onHomeSubmit(ev) {
    if (ev.target && ev.target.id === 'searchForm') {
      ev.preventDefault();
      var qi = $('qInput');
      setListParams({ q: qi ? qi.value.trim() : '' });
    }
  }

  /* ══════════════════════════════════════════════════════
     상세 — 지자체 1곳
     ══════════════════════════════════════════════════════ */
  function portalTile(key, p) {
    var url = safeUrl(p && p.url); if (!url) return '';
    return '<a class="tile tile-primary" href="' + esc(url) + '" target="_blank" rel="noopener"><span>' + esc((p && p.name) || key) + '</span><small>공식 창구 열기 ↗</small></a>';
  }
  function portalTiles(links) {
    if (!links || typeof links !== 'object') return '';
    return Object.keys(links).map(function (k) { return portalTile(k, links[k]); }).join('');
  }

  var KIND_KO = { gu: '구', gun: '군', si: '시', 'si_with_gu': '시(일반구 있음)', general_gu: '일반구' };
  function kindLabel(k) {
    var s = String(k == null ? '' : k).trim();
    return KIND_KO[s] || s;
  }

  function renderDetail() {
    var d = S.detail;
    var titleEl = $('detailTitle');

    if (!d) { viewDetail.innerHTML = '<div class="detail-top"><button type="button" class="btn btn-quiet btn-sm" data-act="home">← 지자체 목록</button></div>'; return; }

    if (d.loading) {
      viewDetail.innerHTML = '<div class="detail-top"><button type="button" class="btn btn-quiet btn-sm" data-act="home">← 지자체 목록</button></div>' +
        '<div class="card"><div class="loading-line"><span class="spinner dark" aria-hidden="true"></span>지자체 정보를 불러오고 있습니다…</div></div>';
      return;
    }
    if (d.error === 'ambiguous') {
      var cs = (d.candidates || []).map(function (c) {
        return '<li><a class="office-card" href="?office=' + encodeURIComponent(c.id) + '" data-office="' + esc(c.id) + '"><span class="oc-top"><span class="oc-name">' + esc(c.name || '') + '</span><span class="badge badge-warn">' + esc(BADGE) + '</span></span><p class="oc-sub">' + esc((c.sido || '') + ' · ' + (c.level || '지자체')) + '</p></a></li>';
      }).join('');
      viewDetail.innerHTML = '<div class="detail-top"><button type="button" class="btn btn-quiet btn-sm" data-act="home">← 지자체 목록</button></div>' +
        '<h1 class="detail-title" id="detailTitle">이름이 같은 지자체가 여러 곳입니다</h1>' +
        '<p class="detail-sido">‘' + esc(d.ref || '') + '’ — 아래에서 고르세요.</p>' +
        '<ul class="office-list" style="margin-top:14px">' + cs + '</ul>';
      return;
    }
    if (d.error) {
      var msg = d.error === 'not_found' ? '지자체를 찾지 못했습니다. 이름을 다시 확인해 주세요.' : '지자체 정보를 불러오지 못했습니다.';
      var sub = d.data && d.data.message_ko ? '<p class="hint">' + esc(d.data.message_ko) + '</p>' : '';
      viewDetail.innerHTML = '<div class="detail-top"><button type="button" class="btn btn-quiet btn-sm" data-act="home">← 지자체 목록</button></div>' +
        '<div class="card"><h1 class="detail-title" id="detailTitle">' + esc(msg) + '</h1>' + sub +
        '<p class="hint">찾은 이름: ' + esc(d.ref || '') + '</p>' +
        '<p style="margin-top:12px"><button type="button" class="btn btn-primary" data-act="home">지자체 목록으로 돌아가기</button></p></div>';
      return;
    }

    var o = d.office || {};
    var data = d.data || {};
    var badge = data.verify_badge || o.verify_badge || BADGE;
    var checkedAt = data.checked_at || o.checked_at || CHECKDATE;
    var isAppendix = o.appendix === 'general_gu' || o.in_243 === false;
    var homeUrl = safeUrl(o.homepage);
    var homeCheck = o.homepage_check || null;
    var portals = data.official_portal_links || o.official_portal_links || {};
    var bizPortals = data.business_portal_links || o.business_portal_links || {};
    var bizCount = data.biz_notice_count;
    var issueCount = data.issue_count;

    var h = '';
    h += '<div class="detail-top"><button type="button" class="btn btn-quiet btn-sm" data-act="home">← 지자체 목록</button></div>';
    h += '<p class="kicker">지자체 상세 · ' + esc(badge) + ' · 확인일 ' + esc(checkedAt) + '</p>';
    h += '<h1 class="detail-title" id="detailTitle">' + esc(o.name || '') + '</h1>';
    var subParts = [];
    [o.sido || '', o.level || '', kindLabel(o.kind)].filter(Boolean).forEach(function (x) { if (subParts.indexOf(x) < 0) subParts.push(x); });
    h += '<p class="detail-sido">' + esc(subParts.join(' · ')) + '</p>';
    h += '<div class="detail-top">' +
      '<span class="badge badge-warn">' + esc(badge) + '</span>' +
      '<span class="badge badge-plain">확인일 ' + esc(checkedAt) + '</span>' +
      (isAppendix ? '<span class="badge badge-plain">부록 일반구 · 243 집계 제외</span>' : '<span class="badge badge-info">243개 정본</span>') +
      '</div>';

    /* 기본 정보 */
    h += '<div class="card">';
    h += '<h2 class="sec" style="margin-top:0">기본 정보</h2>';
    var kv = '';
    if (o.address) kv += '<div><dt>주소</dt><dd>' + esc(o.address) + (o.address_postal ? '<span class="small">우편번호 ' + esc(o.address_postal) + '</span>' : '') + '</dd></div>';
    if (o.phone) kv += '<div><dt>대표전화</dt><dd><a class="tel" href="tel:' + esc(String(o.phone).replace(/[^0-9+]/g, '')) + '">' + esc(o.phone) + '</a></dd></div>';
    if (homeUrl) {
      var chk = '';
      if (homeCheck && homeCheck.ok === true) chk = '<span class="small">' + esc(homeCheck.checked_at || checkedAt) + ' 누리집 연결 확인(HTTP ' + esc(homeCheck.status || 200) + ')</span>';
      else if (homeCheck && homeCheck.ok === false) chk = '<span class="small">' + esc(homeCheck.checked_at || checkedAt) + ' 연결 확인 실패(실측) — 공개 발간물에 실린 주소를 그대로 둡니다. 열리지 않으면 아래 공식 창구를 쓰세요.</span>';
      kv += '<div><dt>누리집</dt><dd><a href="' + esc(homeUrl) + '" target="_blank" rel="noopener">' + esc(o.homepage) + ' ↗</a>' + chk + '</dd></div>';
    }
    if (Array.isArray(o.extra_offices) && o.extra_offices.length) {
      kv += '<div><dt>추가 청사</dt><dd>' + o.extra_offices.map(function (x) { return esc([x.address, x.postal, x.phone, x.homepage].filter(Boolean).join(' · ')); }).join('<br>') + '</dd></div>';
    }
    if (kv) h += '<dl class="kv">' + kv + '</dl>';
    if (!o.address && !o.phone && !homeUrl) {
      h += '<div class="notice" style="margin-top:8px"><p>주소·대표전화·누리집은 이 목록에 없어 <b>미확인</b>입니다. 아래 공식 창구나 상위 지자체로 확인해 주세요.</p></div>';
    }
    var aliases = [];
    if (o.former_name) aliases.push(o.former_name);
    if (Array.isArray(o.aliases)) o.aliases.forEach(function (a) { if (a && aliases.indexOf(a) < 0) aliases.push(a); });
    if (aliases.length) h += '<p class="hint">옛 이름·다른 이름: ' + esc(aliases.join(', ')) + '</p>';
    if (o.note) h += '<div class="notice" style="margin-top:8px"><p>' + esc(o.note) + '</p></div>';
    if (o.parent_office && o.parent_office.id) {
      var po = o.parent_office;
      h += '<div class="notice notice-info" style="margin-top:10px"><p><b>상위 지자체: ' + esc(po.name || o.parent_name || '') + '</b>' +
        (po.phone ? ' · ' + esc(po.phone) : '') + '</p>' +
        (po.address ? '<p>' + esc(po.address) + '</p>' : '') +
        '<p style="margin-top:8px"><a class="btn btn-ghost btn-sm" href="?office=' + encodeURIComponent(po.id) + '" data-office="' + esc(po.id) + '">' + esc(po.name || '상위 지자체') + ' 상세 열기 →</a></p></div>';
    }
    h += '</div>';

    /* 지금 할 수 있는 것 */
    h += '<div class="card">' +
      '<h2 class="sec" style="margin-top:0">지금 할 수 있는 것</h2>' +
      '<div class="copy-row">' +
        '<a class="btn btn-primary" href="#report" data-act="goto-report">✍️ 생활불편 제보 · 민원 초안 만들기</a>' +
        '<a class="btn btn-ghost" href="#issues" data-act="goto-issues">📋 이 지역 최근 제보 보기</a>' +
        '<a class="btn btn-quiet" href="./?biz=1">📢 소상공인24 최신 지원사업</a>' +
      '</div>' +
      '</div>';

    /* 공식 창구 6곳 */
    h += '<section class="card" aria-labelledby="portalsTitle">' +
      '<h2 class="sec" style="margin-top:0" id="portalsTitle">공식 창구 — 실제 민원·신청은 여기서</h2>' +
      '<p class="hint">민원·신청·자격 확인은 공식 창구에서 직접 진행합니다. 캄프는 대신 접수·전달하지 않습니다.</p>' +
      '<div class="tile-grid">' + portalTiles(portals) + '</div>' +
      '<p class="hint">공식 창구 6곳은 ' + esc(CHECKDATE) + ' 직접 연결(200)을 확인했습니다.</p>' +
      '</section>';

    if (Object.keys(bizPortals).length) {
      h += '<section class="card" aria-labelledby="bizPortalsTitle">' +
        '<h2 class="sec" style="margin-top:0" id="bizPortalsTitle">사업자·소상공인 포털</h2>' +
        '<div class="tile-grid">' + portalTiles(bizPortals) + '</div>' +
        '</section>';
    }

    /* 숫자 */
    h += '<div class="stat-grid">' +
      '<div class="stat"><b>' + (typeof bizCount === 'number' ? num(bizCount) : '—') + '</b><span>소상공인24 지원사업 공고(전국)</span></div>' +
      '<div class="stat"><b id="statIssues">' + (typeof issueCount === 'number' ? num(issueCount) : '—') + '</b><span>이 지역 공개 제보</span></div>' +
      '</div>';
    if (bizCount === null) h += '<p class="hint">소상공인24 공고 수는 지금 읽지 못했습니다(원천 응답 없음) — 아래 ‘소상공인24 최신 지원사업’에서 다시 확인해 주세요.</p>';
    if (issueCount === null) h += '<p class="hint">이 지역 공개 제보 수는 지금 읽지 못했습니다.</p>';

    /* 제보 · 민원 초안 */
    h += '<section class="card" id="report" aria-labelledby="reportTitle">' +
      '<h2 class="sec" style="margin-top:0" id="reportTitle">생활불편 제보 · 민원 초안 만들기</h2>' +
      '<p class="hint">' + esc(o.name || '') + '에 낼 민원 <b>초안</b>을 만들어 드립니다. 캄프는 대신 제출하지 않습니다.</p>' +
      '<div class="notice notice-warn" style="margin-top:10px"><p class="no-proxy">' + esc(NO_PROXY) + '</p></div>' +
      '<form id="draftForm" novalidate>' +
        '<div class="form-field">' +
          '<span class="flabel" id="catLabel">1. 어떤 불편인가요? (하나만 고르세요)</span>' +
          '<div class="cat-grid" id="catGrid" role="radiogroup" aria-labelledby="catLabel">' +
            CATEGORIES.map(function (c) {
              return '<button type="button" class="cat" role="radio" aria-checked="' + (S.form.cat === c ? 'true' : 'false') + '" data-cat="' + esc(c) + '"><span class="e" aria-hidden="true">' + esc(CAT_EMOJI[c] || '') + '</span>' + esc(c) + '</button>';
            }).join('') +
          '</div>' +
          '<div class="field-err" id="errCat" hidden></div>' +
        '</div>' +
        '<div class="form-field">' +
          '<label for="locInput">2. 위치 (선택 — 최대 120자)</label>' +
          '<input class="form-input" id="locInput" type="text" maxlength="120" autocomplete="off" placeholder="예: OO로 12 앞 인도">' +
          '<div class="field-err" id="errLoc" hidden></div>' +
        '</div>' +
        '<div class="form-field">' +
          '<label for="sumInput">3. 어떤 불편인지 적어 주세요 (최대 300자)</label>' +
          '<textarea class="form-textarea" id="sumInput" maxlength="300" placeholder="예: 인도에 구멍이 생겨 지나가다 넘어질 뻔했습니다."></textarea>' +
          '<div class="counter" id="sumCount">0 / 300자</div>' +
          '<div class="field-err" id="errSum" hidden></div>' +
        '</div>' +
        '<div class="notice"><p>이름·전화번호·이메일·주민등록번호는 받지 않습니다. 문장에 적어도 저장 전에 가려집니다.</p></div>' +
        '<div class="form-field">' +
          '<button type="submit" class="btn btn-primary btn-block" id="draftSubmit">민원 초안 만들기</button>' +
        '</div>' +
        '<div id="draftError" role="alert"></div>' +
      '</form>' +
      '<div id="draftResult" aria-live="polite"></div>' +
      '<details style="margin-top:14px"><summary><b>꼭 지키는 선 5가지 보기</b></summary><ul class="guard-list">' + GUARDRAILS.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></details>' +
      '</section>';

    /* 최근 제보 */
    h += '<section class="card" id="issues" aria-labelledby="issuesTitle">' +
      '<h2 class="sec" style="margin-top:0" id="issuesTitle">이 지역 최근 공개 제보</h2>' +
      '<div id="issuesBody"></div>' +
      '</section>';

    /* 출처·안내 */
    h += '<div class="card">' +
      '<p>' + esc(data.disclaimer || DISCLAIMER) + '</p>' +
      '<p>' + esc(data.boundary || BOUNDARY) + '</p>' +
      (data.source ? '<p class="src">출처: ' + esc(data.source) + '</p>' : '') +
      (o.source ? '<p class="src">지자체 정보 출처: ' + esc(o.source) + '</p>' : '') +
      '</div>';

    viewDetail.innerHTML = h;

    var cb = $('catGrid');
    if (cb) {
      Array.prototype.forEach.call(cb.querySelectorAll('.cat'), function (b) {
        if (b.getAttribute('data-cat') === S.form.cat) b.setAttribute('aria-checked', 'true');
      });
    }
    bindDetailForm();
    renderDraft();
    renderIssues();
  }

  function bindDetailForm() {
    var form = $('draftForm'); if (!form) return;
    form.addEventListener('submit', function (ev) { ev.preventDefault(); submitDraft(); });
    var ta = $('sumInput'); var cnt = $('sumCount');
    if (ta && cnt) {
      var upd = function () { cnt.textContent = ta.value.length + ' / 300자'; };
      ta.addEventListener('input', upd); upd();
    }
    var cg = $('catGrid');
    if (cg) {
      cg.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('.cat') : null; if (!b) return;
        S.form.cat = b.getAttribute('data-cat') || '';
        Array.prototype.forEach.call(cg.querySelectorAll('.cat'), function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
        var e = $('errCat'); if (e) e.hidden = true;
      });
      cg.addEventListener('keydown', function (ev) {
        if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft' && ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
        var btns = Array.prototype.slice.call(cg.querySelectorAll('.cat'));
        var i = btns.indexOf(document.activeElement); if (i < 0) return;
        ev.preventDefault();
        var next = btns[(i + (ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? 1 : btns.length - 1)) % btns.length];
        next.focus(); next.click();
      });
    }
  }

  function fieldMsg(d) {
    switch (d) {
      case 'required': return '꼭 적어 주세요.';
      case 'too_long': return '글자 수가 너무 깁니다.';
      case 'invalid_category': return '유형을 다시 골라 주세요.';
      case 'invalid_type': return '형식이 올바르지 않습니다.';
      default: return '확인해 주세요. (' + d + ')';
    }
  }

  function submitDraft() {
    if (S.draftBusy) return;
    var o = S.detail && S.detail.office; if (!o) return;
    var ta = $('sumInput'); var loc = $('locInput');
    var summary = ta ? ta.value.trim() : '';
    var locText = loc ? loc.value.trim() : '';
    var cat = S.form.cat;
    var eCat = $('errCat'), eSum = $('errSum'), eLoc = $('errLoc');
    if (eCat) { eCat.hidden = true; eCat.textContent = ''; }
    if (eSum) { eSum.hidden = true; eSum.textContent = ''; }
    if (eLoc) { eLoc.hidden = true; eLoc.textContent = ''; }
    var bad = false;
    if (!cat) { if (eCat) { eCat.textContent = '어떤 불편인지 하나 골라 주세요.'; eCat.hidden = false; } bad = true; }
    if (!summary) { if (eSum) { eSum.textContent = '어떤 불편인지 적어 주세요.'; eSum.hidden = false; } bad = true; }
    else if (summary.length > 300) { if (eSum) { eSum.textContent = '300자 이내로 적어 주세요.'; eSum.hidden = false; } bad = true; }
    if (locText.length > 120) { if (eLoc) { eLoc.textContent = '120자 이내로 적어 주세요.'; eLoc.hidden = false; } bad = true; }
    if (bad) {
      var first = viewDetail.querySelector('.field-err:not([hidden])');
      if (first && first.scrollIntoView) first.scrollIntoView({ block: 'center' });
      return;
    }

    var btn = $('draftSubmit');
    S.draftBusy = true; S.draftErr = null; S.draft = null;
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> 초안을 만들고 있습니다…'; }
    renderDraft();
    var body = { office_id: o.id, category: cat, summary: summary };
    if (locText) body.location_text = locText;

    apiPost('/issues', body).then(function (r) {
      S.draftBusy = false;
      if (btn) { btn.disabled = false; btn.textContent = '민원 초안 만들기'; }
      if (r.status === 201 && r.data && r.data.ok) {
        S.draft = r.data; S.draftErr = null;
        renderDraft();
        var dr = $('draftResult');
        if (dr && dr.scrollIntoView) setTimeout(function () { dr.scrollIntoView({ block: 'start' }); }, 30);
        loadIssues();
        return;
      }
      var err = { status: r.status, text: errText(r), fields: (r.data && r.data.fields) || null, message: r.data && r.data.message_ko };
      S.draftErr = err;
      if (r.data && r.data.fields) {
        var f = r.data.fields;
        if (f.category && eCat) { eCat.textContent = '유형: ' + fieldMsg(f.category); eCat.hidden = false; }
        if (f.summary && eSum) { eSum.textContent = '내용: ' + fieldMsg(f.summary); eSum.hidden = false; }
        if (f.location_text && eLoc) { eLoc.textContent = '위치: ' + fieldMsg(f.location_text); eLoc.hidden = false; }
      }
      renderDraft();
    });
  }

  function renderDraft() {
    var box = $('draftResult'); if (!box) return;
    var h = '';
    if (S.draftBusy) {
      h = '<div class="card"><div class="loading-line"><span class="spinner dark" aria-hidden="true"></span>민원 초안을 만들고 있습니다…</div></div>';
    } else if (S.draftErr) {
      h = '<div class="notice notice-danger" style="margin-top:14px"><p><b>민원 초안을 만들지 못했습니다.</b></p>' +
        '<p>' + esc(S.draftErr.text) + '</p>' +
        (S.draftErr.message ? '<p>' + esc(S.draftErr.message) + '</p>' : '') +
        '<p style="margin-top:6px">잠시 후 다시 시도해 주세요.</p></div>';
    } else if (S.draft) {
      var d = S.draft;
      var flow = Array.isArray(d.status_flow) && d.status_flow.length ? d.status_flow : STATUS_FLOW;
      var cur = d.status || flow[0];
      var guards = Array.isArray(d.guardrails) && d.guardrails.length ? d.guardrails : GUARDRAILS;
      var portals = d.official_portal_links || (S.detail && S.detail.data && S.detail.data.official_portal_links) || {};
      var officeCh = d.office_channels || {};
      var officeName = (d.office && d.office.name) || (S.detail && S.detail.office && S.detail.office.name) || '';
      var quick = ['epeople', 'safetyreport', 'gov24'].map(function (k) { return portals[k] ? portalTile(k, portals[k]) : ''; }).join('');
      var homeUrl = safeUrl(officeCh.homepage);
      if (homeUrl) quick += '<a class="tile tile-primary" href="' + esc(homeUrl) + '" target="_blank" rel="noopener"><span>' + esc(officeName) + ' 누리집</span><small>공식 창구 열기 ↗</small></a>';

      h = '<div class="card draft-result" style="margin-top:14px">' +
        '<h3 class="sub">민원 초안이 만들어졌습니다</h3>' +
        '<div class="receipt-box"><span class="receipt-no" id="draftReceipt">' + esc(d.receipt_no || '') + '</span><span class="badge badge-info">' + esc(cur) + '</span></div>' +
        '<p class="hint">' + esc(d.receipt_label || '') + '</p>' +
        '<p class="hint">공식 기관 접수번호: 아직 없음 — ' + esc(d.official_receipt_no_note || '') + '</p>' +
        '<ol class="steps" aria-label="처리 단계">' + flow.map(function (s) { return '<li' + (s === cur ? ' class="is-now" aria-current="step"' : '') + '>' + esc(s) + '</li>'; }).join('') + '</ol>' +
        (d.status_note ? '<p class="hint">' + esc(d.status_note) + '</p>' : '') +
        '<h3 class="sub" style="margin-top:16px">민원 초안 (공식 창구에 붙여넣을 글)</h3>' +
        '<pre class="draft-text" id="draftText" tabindex="0">' + esc(d.draft_text || '') + '</pre>' +
        '<div class="copy-row">' +
          '<button type="button" class="btn btn-primary" data-act="copy-draft">📋 민원 초안 복사</button>' +
          '<button type="button" class="btn btn-quiet" data-act="scroll-form">↑ 입력 칸으로</button>' +
        '</div>' +
        (d.draft_note ? '<p class="hint">' + esc(d.draft_note) + '</p>' : '') +
        '<h3 class="sub" style="margin-top:16px">이제 공식 창구에서 직접 제출하세요</h3>' +
        '<p class="hint">초안을 복사해 아래 공식 창구에 붙여넣고, 안내에 따라 직접 제출합니다. 제출 뒤 공식 창구가 발급하는 번호가 <b>공식 기관 접수번호</b>입니다.</p>' +
        '<div class="tile-grid">' + quick + '</div>' +
        '<div class="notice notice-warn" style="margin-top:12px"><p class="no-proxy">' + esc(d.no_proxy_notice || NO_PROXY) + '</p></div>' +
        '<ul class="guard-list">' + guards.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>' +
        (Array.isArray(d.masked_types) && d.masked_types.length ? '<div class="notice notice-info" style="margin-top:10px"><p>문장에 있던 ' + esc(d.masked_types.join(', ')) + ' 는 저장 전에 가렸습니다. 원문은 저장되지 않습니다.</p></div>' : '') +
        (d.pii_notice ? '<p class="hint">' + esc(d.pii_notice) + '</p>' : '') +
        (d.persisted === false ? '<div class="notice notice-danger" style="margin-top:10px"><p>지금은 기록이 서버에 저장되지 않았습니다(임시 보관). 이 화면을 닫기 전에 민원 초안을 꼭 복사해 두세요.</p></div>' : '') +
        '</div>';
    }
    box.innerHTML = h;
  }

  function renderIssues() {
    var box = $('issuesBody'); if (!box) return;
    if (S.issuesBusy && !S.issues) {
      box.innerHTML = '<div class="loading-line"><span class="spinner dark" aria-hidden="true"></span>최근 제보를 불러오고 있습니다…</div>';
      return;
    }
    if (S.issuesErr) {
      box.innerHTML = '<div class="notice notice-danger"><p>최근 제보를 불러오지 못했습니다. (' + esc(S.issuesErr) + ')</p>' +
        '<p style="margin-top:10px"><button type="button" class="btn btn-primary btn-sm" data-act="issues-retry">다시 불러오기</button></p></div>';
      return;
    }
    var d = S.issues; if (!d) { box.innerHTML = ''; return; }
    var sum = Array.isArray(d.category_summary) ? d.category_summary : [];
    var issues = Array.isArray(d.issues) ? d.issues : [];
    var h = '<p class="hint">공개 제보 <b>' + num(d.issue_count != null ? d.issue_count : issues.length) + '건</b>. 테스트 표시 기록은 공개 건수에서 빠집니다.</p>';
    h += '<ul class="cat-summary" aria-label="유형별 건수">' + sum.map(function (c) {
      return '<li class="' + (Number(c.count) ? '' : 'is-zero') + '"><span>' + esc(c.category) + '</span><b>' + num(c.count) + '</b></li>';
    }).join('') + '</ul>';
    if (!issues.length) {
      h += '<div class="notice" style="margin-top:10px"><p>아직 공개된 제보가 없습니다. 위 <b>생활불편 제보</b>에서 첫 민원 초안을 만들어 보세요.</p></div>';
    } else {
      h += '<ul class="issue-list">' + issues.map(function (it) {
        var meta = [];
        if (it.location_text) meta.push('위치: ' + it.location_text);
        if (it.created_at) meta.push(kst(it.created_at));
        if (it.receipt_no) meta.push(it.receipt_no);
        return '<li class="issue"><div class="issue-top"><span class="badge badge-info">' + esc(it.category || '') + '</span><span class="badge badge-plain">' + esc(it.status || '') + '</span></div>' +
          '<p>' + esc(it.summary || '') + '</p>' +
          '<div class="meta">' + esc(meta.join(' · ')) + '</div></li>';
      }).join('') + '</ul>';
      if (d.has_more) h += '<div class="copy-row" style="margin-top:10px"><button type="button" class="btn btn-quiet btn-sm btn-block" data-act="issues-more">제보 더 보기</button></div>';
    }
    box.innerHTML = h;
    var stat = $('statIssues');
    if (stat && d.issue_count != null) stat.textContent = num(d.issue_count);
  }

  function loadIssues() {
    var o = S.detail && S.detail.office; if (!o) return Promise.resolve();
    var seq = ++S.issuesSeq;
    S.issuesBusy = true; S.issuesErr = null;
    renderIssues();
    return apiGet('/issues?office_id=' + encodeURIComponent(o.id) + '&limit=' + S.issuesLimit).then(function (r) {
      if (seq !== S.issuesSeq) return;
      S.issuesBusy = false;
      if (!r.ok || !r.data || r.data.ok === false) { S.issuesErr = errText(r); S.issues = null; }
      else S.issues = r.data;
      renderIssues();
    });
  }

  function copyDraft() {
    var d = S.draft; if (!d || !d.draft_text) return;
    var text = d.draft_text;
    var done = function (ok) { toast(ok ? '민원 초안을 복사했습니다. 공식 창구에 붙여넣어 제출하세요.' : '복사하지 못했습니다. 초안 글을 길게 눌러 직접 복사해 주세요.'); };
    if (navigator.clipboard && window.isSecureContext && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
    } else done(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy'); document.body.removeChild(ta); return ok;
    } catch (e) { return false; }
  }

  function onDetailClick(ev) {
    var t = ev.target.closest ? ev.target.closest('[data-act],a[data-office]') : null;
    if (!t) return;
    if (t.matches('a[data-office]')) { ev.preventDefault(); openOffice(t.getAttribute('data-office'), true); return; }
    var act = t.getAttribute('data-act');
    if (act === 'home') { ev.preventDefault(); goHome(true); return; }
    if (act === 'copy-draft') { copyDraft(); return; }
    if (act === 'scroll-form') { var f = $('report'); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'start' }); var ta = $('sumInput'); if (ta) ta.focus({ preventScroll: true }); return; }
    if (act === 'issues-retry') { loadIssues(); return; }
    if (act === 'issues-more') {
      if (S.issuesBusy) return;
      S.issuesLimit = Math.min(50, S.issuesLimit + 20);
      loadIssues(); return;
    }
    if (act === 'goto-report' || act === 'goto-issues') {
      /* 기본 앵커 이동을 그대로 두고 해시만 맞춘다 */
      return;
    }
  }

  /* ── 화면 전환 ───────────────────────────────────────── */
  function showView(name) {
    viewHome.hidden = name !== 'home';
    viewDetail.hidden = name !== 'detail';
  }

  function goHome(push) {
    S.officeSeq++;
    S.detail = null; S.draft = null; S.draftErr = null; S.issues = null; S.issuesErr = null; S.form.cat = '';
    showView('home');
    if (push) {
      var u = new URL(location.href); u.search = ''; u.hash = '';
      history.pushState({ view: 'home' }, '', u.pathname + u.search);
    }
    window.scrollTo(0, 0);
  }

  function openOffice(ref, push) {
    ref = String(ref || '').trim();
    if (!ref) { goHome(false); return; }
    var seq = ++S.officeSeq;
    S.currentRef = ref;
    S.detail = { loading: true, ref: ref };
    S.draft = null; S.draftErr = null; S.draftBusy = false; S.issues = null; S.issuesErr = null; S.form.cat = '';
    showView('detail');
    renderDetail();
    window.scrollTo(0, 0);
    if (push) {
      var u = new URL(location.href); u.search = ''; u.searchParams.set('office', ref); u.hash = '';
      history.pushState({ office: ref }, '', u.pathname + u.search);
    }
    apiGet('/offices/' + encodeURIComponent(ref)).then(function (r) {
      if (seq !== S.officeSeq) return;
      if (r.status === 409 && r.data && r.data.error === 'ambiguous_office') {
        S.detail = { error: 'ambiguous', candidates: r.data.candidates || [], ref: ref, data: r.data };
        renderDetail(); return;
      }
      if (r.status === 404 || !r.ok || !r.data || r.data.ok === false || !r.data.office) {
        S.detail = { error: (r.status === 404 || (r.data && r.data.error === 'office_not_found')) ? 'not_found' : (errText(r)), ref: ref, data: r.data };
        renderDetail(); return;
      }
      S.detail = { office: r.data.office, data: r.data, ref: ref };
      renderDetail();
      loadIssues();
    });
  }

  function renderRoute() {
    var sp = new URLSearchParams(location.search);
    var office = sp.get('office');
    if (office) { openOffice(office, false); return; }
    S.officeSeq++;
    showView('home');
    if (!S.booted) return;
    if (sp.get('biz') === '1') {
      S.biz.open = true;
      renderBiz();
      if (!S.biz.loaded || S.biz.err) loadBiz();
      setTimeout(function () { var b = $('bizSection'); if (b && b.scrollIntoView) b.scrollIntoView({ block: 'start' }); }, 120);
    }
  }

  /* ── 서랍 ───────────────────────────────────────────── */
  function openDrawer() {
    $('pubDrawer').hidden = false; $('drawerVeil').hidden = false;
    $('pubMenuBtn').setAttribute('aria-expanded', 'true');
    $('drawerClose').focus();
  }
  function closeDrawer() {
    $('pubDrawer').hidden = true; $('drawerVeil').hidden = true;
    $('pubMenuBtn').setAttribute('aria-expanded', 'false');
    $('pubMenuBtn').focus();
  }

  /* ── 시작 ───────────────────────────────────────────── */
  function boot() {
    renderFoot();
    renderHomeShell();
    viewHome.addEventListener('click', onHomeClick);
    viewHome.addEventListener('submit', onHomeSubmit);
    viewDetail.addEventListener('click', onDetailClick);
    viewDetail.addEventListener('submit', function (ev) { if (ev.target && ev.target.id === 'draftForm') ev.preventDefault(); });

    $('pubMenuBtn').addEventListener('click', openDrawer);
    $('drawerClose').addEventListener('click', closeDrawer);
    $('drawerVeil').addEventListener('click', closeDrawer);
    Array.prototype.forEach.call(document.querySelectorAll('#pubDrawer a'), function (a) {
      a.addEventListener('click', function () { $('pubDrawer').hidden = true; $('drawerVeil').hidden = true; $('pubMenuBtn').setAttribute('aria-expanded', 'false'); });
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !$('pubDrawer').hidden) closeDrawer();
    });
    window.addEventListener('popstate', renderRoute);

    var det = $('bizDetails');
    if (det) det.addEventListener('toggle', function () {
      S.biz.open = det.open;
      if (det.open && (!S.biz.loaded || S.biz.err) && !S.biz.busy) loadBiz();
    });

    /* 첫 화면: 부록 목록 + 시·도/건수 + 첫 목록을 함께 불러온다 */
    Promise.all([loadAppendix(), loadMeta()]).then(function () {
      S.booted = true;
      renderChips(); renderLead();
      showView('home');
      loadList(false).then(function () { renderRoute(); });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

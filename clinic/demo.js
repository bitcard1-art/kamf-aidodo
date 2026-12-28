/* KAMF · AIDODO — 병의원 템플릿 시연 데모 공통 스크립트
   /clinic/mio/ · /clinic/hair-demo/ 공용. 페이지에서 window.CLINIC_CFG 를 먼저 정의합니다.
   시연용이며 실제 병원 전송·발신·결제는 없습니다.
   ※ /clinic/mio/ 에서는 assets/kamf-clinic-owner.js 가 예약 요청·사전 문진·24시간 AI CS 질문을
     POST /v1/clinic/requests 로 실제 저장(시연 데모 원장·실장 화면)으로 보냅니다. */
(function () {
  'use strict';
  var CFG = window.CLINIC_CFG || {};
  var DEMO_TOAST = '시연 데모입니다. 실제 병원 전송·확정은 없습니다.';
  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.getElementById('toast');
      if (!toastEl) { toastEl = document.createElement('div'); toastEl.id = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); document.body.appendChild(toastEl); }
    }
    toastEl.textContent = msg || DEMO_TOAST;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2600);
  }
  window.__clinicToast = toast;

  /* ── ☰ 접힘형 서랍 ───────────────────────────────────────── */
  var menuBtn = document.getElementById('menuBtn'), drawer = document.getElementById('drawer'),
      veil = document.getElementById('veil'), drawerX = document.getElementById('drawerClose');
  function openDrawer() {
    if (!drawer) return;
    drawer.hidden = false; if (veil) veil.hidden = false;
    requestAnimationFrame(function () { drawer.classList.add('on'); if (veil) veil.classList.add('on'); });
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }
  function closeDrawer() {
    if (!drawer || drawer.hidden) return;
    drawer.classList.remove('on'); if (veil) veil.classList.remove('on');
    setTimeout(function () { drawer.hidden = true; if (veil) veil.hidden = true; }, 250);
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function () { if (drawer.hidden) openDrawer(); else closeDrawer(); });
    if (drawerX) drawerX.addEventListener('click', closeDrawer);
    if (veil) veil.addEventListener('click', closeDrawer);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !drawer.hidden) closeDrawer(); });
  }

  /* ── 환자 화면 ↔ 원장·실장 콘솔 미리보기 탭 ──────────────── */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.viewtab'));
  var panels = { patient: document.getElementById('panel-patient'), console: document.getElementById('panel-console') };
  function showView(view, doScroll) {
    if (!panels[view]) view = 'patient';
    Object.keys(panels).forEach(function (k) { if (panels[k]) panels[k].hidden = (k !== view); });
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-view') === view;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
    });
    try { document.documentElement.setAttribute('data-view', view); } catch (e) {}
    if (doScroll) {
      var anchor = document.getElementById('viewSwitch');
      if (anchor && anchor.scrollIntoView) { try { anchor.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e2) {} }
    }
  }
  tabs.forEach(function (t) {
    t.addEventListener('click', function () { showView(t.getAttribute('data-view'), true); });
  });
  /* 서랍 안 이동 링크: 다른 화면의 섹션이면 화면 전환 후 스크롤 */
  if (drawer) {
    drawer.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#"], button[data-jump]') : null;
      if (!a) return;
      var gotoView = a.getAttribute('data-view');
      var target = a.getAttribute('data-jump') || (a.getAttribute('href') || '').replace('#', '');
      var cur = document.documentElement.getAttribute('data-view') || 'patient';
      var isBtn = a.tagName === 'BUTTON';
      if ((gotoView && gotoView !== cur) || isBtn) {
        e.preventDefault();
        closeDrawer();
        setTimeout(function () {
          if (gotoView) showView(gotoView, false);
          var el = document.getElementById(target);
          if (el && el.scrollIntoView) { try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e2) {} }
        }, 80);
        return;
      }
      if (a.tagName === 'A') { closeDrawer(); }
    });
  }
  /* 홈에서 콘솔 탭으로 바로 오는 링크 (#panel-console) */
  function applyHashView() {
    if (location.hash === '#console') showView('console', false);
    if (location.hash === '#patient') showView('patient', false);
  }
  window.addEventListener('hashchange', applyHashView);
  applyHashView();

  /* ── 접수번호 ─────────────────────────────────────────────── */
  function kstDate() {
    try {
      var f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
      return f.format(new Date()).replace(/-/g, '');
    } catch (e) {
      var d = new Date();
      return String(d.getFullYear()) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    }
  }
  function newCode() {
    var n = Math.floor(Math.random() * 9000) + 1000;
    return 'KMA-' + kstDate() + '-' + n;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function nowHHMM() {
    try {
      var parts = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
      return parts;
    } catch (e) { return ''; }
  }

  /* ── 콘솔 미리보기: 오늘의 접수 · 긴급 이관함에 데모 행 추가 ── */
  function consoleCount(id, delta) {
    var el = document.getElementById(id);
    if (!el) return;
    var n = parseInt(el.getAttribute('data-n') || el.textContent.replace(/[^0-9]/g, ''), 10) || 0;
    n += delta;
    el.setAttribute('data-n', String(n));
    el.textContent = (id === 'escCount') ? String(n) : String(n);
  }
  function addConsoleRequest(opts) {
    var list = document.getElementById('c1List');
    if (!list) return;
    var li = document.createElement('li');
    li.setAttribute('data-new', '1');
    li.innerHTML = '<span><span class="who">' + esc(opts.who) + '</span>' +
      '<span class="meta">' + esc(opts.meta) + '</span></span>' +
      '<span class="pill wait">실장 확인 대기</span>';
    list.insertBefore(li, list.firstChild);
    consoleCount('c1Count', 1);
    consoleCount('c1Wait', 1);
    toast('콘솔 미리보기 「오늘의 접수」에 시연 행이 추가되었습니다 (실제 저장 없음)');
  }
  function addEscalation(opts) {
    var list = document.getElementById('escList');
    if (!list) return;
    var box = document.createElement('div');
    box.className = 'esc';
    box.setAttribute('data-new', '1');
    box.innerHTML = '<div class="t"><span>' + esc(opts.tag || '긴급 이관') + '</span>' +
      '<span class="pill red">' + esc(opts.lang || '') + '</span><span class="pill red">경과 00:00</span></div>' +
      '<p>' + esc(opts.summary || '') + '</p>' +
      '<div class="act"><button type="button" class="btn sm" data-demo-toast="긴급 콜백 요청을 기록했습니다 (시연 데모)">실장 긴급 콜백</button>' +
      '<button type="button" class="btn sm" data-demo-toast="119 안내 문구를 확인했습니다 (시연 데모)">응급 시 119 안내</button></div>';
    list.insertBefore(box, list.firstChild);
    consoleCount('escCount', 1);
  }
  /* 데모 전용 버튼 토스트 */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-demo-toast]') : null;
    if (!t) return;
    e.preventDefault();
    toast(t.getAttribute('data-demo-toast') || DEMO_TOAST);
  });

  /* ── 24시간 AI CS 시연 패널 ──────────────────────────────── */
  var csPanel = document.getElementById('csPanel'), csLog = document.getElementById('csLog'),
      csForm = document.getElementById('csForm'), csInput = document.getElementById('csInput'),
      csClose = document.getElementById('csClose'), csOpened = false;
  var A = CFG.a || {};
  function msgEl(role, text, small) {
    var d = document.createElement('div');
    d.className = 'msg ' + role;
    d.appendChild(document.createTextNode(text));
    if (small) { var s = document.createElement('small'); s.textContent = small; d.appendChild(s); }
    return d;
  }
  var AI_FOOT = '이 답변은 AI가 병원이 승인한 안내문을 바탕으로 생성했습니다. 진단·처방이 아닙니다. · 근거: 병원 공개 안내 v3 (2026-12-27)';
  var NOTICE = '이 상담은 AI가 진행하며, 필요 시 직원이 연결됩니다. AI 답변은 일반 안내이며 의료진의 진단·처방이 아닙니다.';
  function initChat() {
    if (csOpened || !csLog) return;
    csOpened = true;
    csLog.appendChild(msgEl('ai', NOTICE, '24시간 AI 상담 · 시연 데모(질문은 원장·실장 확인 화면에 기록) · 상담 내용은 응대 기록용으로 저장되며 보관 기간 후 파기됩니다.'));
  }
  function pushMsg(role, text, small) {
    if (!csLog) return null;
    var el = msgEl(role, text, small);
    csLog.appendChild(el);
    csLog.scrollTop = csLog.scrollHeight;
    return el;
  }
  function openCs() {
    if (!csPanel) { window.open('https://cs.aidodo.kr/?site=kamf', '_blank', 'noopener'); return; }
    initChat();
    csPanel.hidden = false;
    document.body.classList.add('chat-open');
    Array.prototype.forEach.call(document.querySelectorAll('.fab'), function (f) { f.hidden = true; });
    setTimeout(function () { try { if (csInput && window.innerWidth > 640) csInput.focus(); } catch (e) {} }, 60);
  }
  function closeCs() {
    if (csPanel) csPanel.hidden = true;
    document.body.classList.remove('chat-open');
    Array.prototype.forEach.call(document.querySelectorAll('.fab'), function (f) { f.hidden = false; });
  }
  if (csClose) csClose.addEventListener('click', closeCs);
  document.addEventListener('click', function (e) {
    var open = e.target && e.target.closest ? e.target.closest('[data-cs-open]') : null;
    if (open) { e.preventDefault(); openCs(); return; }
    var ask = e.target && e.target.closest ? e.target.closest('[data-cs-ask]') : null;
    if (ask) { e.preventDefault(); openCs(); sendUser(ask.getAttribute('data-cs-ask') || ''); }
  });

  function answerFor(raw) {
    var t = String(raw || '').toLowerCase().replace(/\s+/g, ' ');
    /* 1) 위험 증상 → 즉시 이관 + 대표번호·119 */
    if (/(흉통|가슴 (통증|답답)|호흡곤란|호흡이 (안|힘)|숨이 (안|힘)|고열|심한 출혈|출혈이 (심|많)|피가 (멈|많)|의식|쓰러|심한 통증|통증이 (심|너무)|부기 악화|붓기가 (심|더)|알레르기|발열|어지러)/.test(t)) {
      addEscalation({ tag: '🔴 위험 증상 신호', lang: 'ko', summary: '위험 증상 키워드 감지 — "' + raw.slice(0, 40) + '" · 실장 긴급 콜백 + 응급 시 119 안내' });
      return { text: '지금 바로 병원 대표번호 ' + (CFG.phone || '') + '로 연락 주세요. 응급 상황이면 119로 연락해 주세요. 상담 내용은 담당자(실장)에게 긴급 이관으로 기록했습니다.', human: true };
    }
    /* 2) 사람 연결 요청 */
    if (/(사람|직원|실장|상담원|연결|콜백|전화해|전화 주|사람에게)/.test(t) && !/(전화번호|대표번호)/.test(t)) {
      addEscalation({ tag: '🟠 담당자 연결 요청', lang: 'ko', summary: '채팅에서 "사람에게 연결" 요청 — 운영시간에 담당자 확인·회신 대기' });
      return { text: '담당자 연결 요청을 접수했습니다. 운영시간에 담당자가 확인해 회신드립니다. (원장·실장 화면에 이관 대기로 기록 · 시연 데모 — 실제 병원 전송 없음)', human: true };
    }
    /* 3) 의료 판단(진단·수술 권유·효과) → 고정 대체 문구 */
    var rxMed = new RegExp('진단|무슨 병|무슨병|병인가|여드름인가|탈모인가|탈모 (몇|단계)|수술해야|수술 (가능|필요)|어떤 시술|뭐가 좋|추천|효과|완' + '치|낫나요|치료법|약 (먹|바)');
    if (rxMed.test(t)) {
      return { text: '정확한 진단은 의료진 진료 후 안내드립니다. ' + (CFG.kind === 'hair' ? '상담 내용을 담당자에게 전달해 드릴게요.' : '사진·상담 내용을 담당자에게 전달해 드릴게요.'), human: true };
    }
    /* 4) 할인·이벤트·후기 → 차단 문구 */
    if (/(할인|이벤트|쿠폰|프로모션|저렴하게|깎아)/.test(t)) {
      return { text: '할인·이벤트 안내는 이 상담에서 제공하지 않습니다. 원내 공개 가격표 기준으로 안내드리며, 확정 금액은 상담 후 안내됩니다.' };
    }
    var rxRev = new RegExp('후기|리뷰|별점|평점|체험' + '단');
    if (rxRev.test(t)) {
      return { text: '개인 후기·평점 안내는 제공하지 않습니다. 진료 후 불편하신 점은 담당자에게 말씀해 주세요.' };
    }
    /* 5) 가격 */
    if (/(가격|비용|얼마|견적|가격표|비급여)/.test(t)) {
      return { text: A.price || '공개 가격표 기준 예상 범위로 안내드리며, 부가세 별도·확정 금액은 상담 후 안내됩니다.' };
    }
    /* 6) 운영시간 · 접수마감 */
    if (/(운영 ?시간|진료 ?시간|언제|몇 시|몇시|접수 ?마감|마감|일요일|토요일|공휴일|휴진|영업)/.test(t)) {
      return { text: A.hours || '' };
    }
    /* 7) 위치 · 주소 · 주차 */
    if (/(위치|주소|어디|출구|역 |역은|주차|길|오시는|찾아)/.test(t)) {
      return { text: A.location || '' };
    }
    /* 8) 언어 */
    if (/(영어|일본어|중국어|통역|language|english|日本語|japanese|외국)/.test(t)) {
      return { text: A.language || '' };
    }
    /* 8-1) 비대면 사진 문진 */
    if (/(사진|문진|비대면)/.test(t)) {
      return { text: A.photo || '이 상담에서는 사진 접수를 받지 않습니다. 사전 문진·예약 요청 폼을 이용해 주세요.' };
    }
    /* 9) 사후관리 · 회복 */
    if (/(사후|경과|회복|붓기|부기|관리|암흑기|쇼크|재촬영|추적|캘린더)/.test(t)) {
      return { text: A.aftercare || '' };
    }
    /* 10) 측정기 */
    if (/(측정|측정기|두피 측정|피부 분석|스캔)/.test(t)) {
      return { text: A.measure || '' };
    }
    /* 11) 예약 */
    if (/(예약|잡아|방문|내원|가능한 시간|시간대)/.test(t)) {
      return { text: A.booking || '' };
    }
    /* 12) 인사 */
    if (/(안녕|hello|hi|こんにちは|你好)/.test(t)) {
      return { text: '안녕하세요. ' + (CFG.name || '') + ' 24시간 AI 상담입니다. 운영시간·위치·가격 범위·회복 기간 등 일반 안내를 도와드립니다. 진단·처방은 의료진이 직접 안내합니다.' };
    }
    return { text: '승인된 안내문에서 확인되지 않는 내용입니다. 담당자에게 전달해 드릴게요. 운영시간 안내는 ' + (CFG.hoursShort || '') + ' 이며, 자세한 문의는 ' + (CFG.phone || '') + '로 확인하실 수 있습니다.' };
  }
  function sendUser(text) {
    text = String(text || '').trim();
    if (!text) return;
    pushMsg('me', text, null);
    if (csInput) csInput.value = '';
    setTimeout(function () {
      var r = answerFor(text);
      pushMsg('ai', r.text, AI_FOOT);
      if (r.human) toast('질문은 원장·실장 화면에 기록되었습니다 (시연 데모 — 실제 병원 전송 없음)');
    }, 380);
  }
  if (csForm) {
    csForm.addEventListener('submit', function (e) { e.preventDefault(); if (csInput) sendUser(csInput.value); });
  }

  /* ── 측정 안내 페이지 데모 토글 ──────────────────────────── */
  var mBtn = document.getElementById('measureBtn'), mBox = document.getElementById('measureDemo');
  if (mBtn && mBox) {
    mBtn.addEventListener('click', function () {
      mBox.hidden = !mBox.hidden;
      mBtn.setAttribute('aria-expanded', mBox.hidden ? 'false' : 'true');
      mBtn.textContent = mBox.hidden ? (mBtn.getAttribute('data-label') || '측정 안내 페이지 데모 보기') : '측정 안내 데모 닫기';
    });
  }

  /* ── 모발: 사진 선택(로컬 미리보기만 · 전송 없음) ─────────── */
  var ph = document.getElementById('pcPhoto'), phList = document.getElementById('pcPhotoList');
  if (ph && phList) {
    ph.addEventListener('change', function () {
      var files = Array.prototype.slice.call(ph.files || []).slice(0, 4);
      phList.innerHTML = '';
      if (!files.length) return;
      files.forEach(function (f) {
        var li = document.createElement('li');
        li.textContent = '📎 ' + f.name + ' (' + Math.round(f.size / 1024) + ' KB) — 로컬 선택만 · 전송 안 됨';
        phList.appendChild(li);
      });
      var extra = document.getElementById('pcPhotoNote');
      if (extra) extra.textContent = '사진 ' + files.length + '장을 이 화면에서만 확인했습니다. 시연 데모에서는 어떤 파일도 서버로 전송되지 않습니다.';
    });
  }

  /* ── 사전 문진 접수 (시연) ───────────────────────────────── */
  function showErr(out, msg) { out.innerHTML = '<p class="err">' + esc(msg) + '</p>'; }
  function doneHtml(kindLabel, code, badge, lines) {
    return '<div class="done"><p class="done-k">' + esc(kindLabel) + '</p>' +
      '<p class="done-code">' + esc(code) + '</p>' +
      '<p><span class="done-badge">' + esc(badge) + '</span> <span class="demo-chip">시연 모드 · 실제 전송 없음</span></p>' +
      lines + '</div>';
  }
  var pcForm = document.getElementById('pcForm'), pcOut = document.getElementById('pcOut');
  if (pcForm && pcOut) {
    pcForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var langSel = document.getElementById('pcLang'), purpose = document.getElementById('pcPurpose');
      var dateEl = document.getElementById('pcDate'), slot = document.getElementById('pcSlot');
      var a1 = document.getElementById('pcAgree1'), a2 = document.getElementById('pcAgree2');
      if (!a1.checked || !a2.checked) { showErr(pcOut, '동의 2종(개인정보 수집·이용 / 건강정보 민감정보)을 모두 체크해야 제출할 수 있습니다.'); return; }
      var code = newCode();
      var lang = langSel ? langSel.value : '한국어';
      var pp = purpose ? purpose.value : '';
      var dt = dateEl && dateEl.value ? dateEl.value : '일정 미정';
      var sl = slot ? slot.value : '';
      pcOut.innerHTML = doneHtml('사전 문진 접수번호', code, '접수 완료 · 병원 확인 대기',
        '<p>사전 문진이 접수되었습니다. 이어서 <b>예약 요청</b>을 남겨 주시면 병원 확인 후 확정 안내를 드립니다. (확정 아님)</p>' +
        '<p class="note">접수 내용: ' + esc(lang) + ' · ' + esc(pp) + ' · 희망 ' + esc(dt) + ' ' + esc(sl) + ' · 시연 데모라 실제로 전송·저장되지 않습니다.</p>');
      addConsoleRequest({ who: '문진 접수 · ' + lang, meta: '사전 문진 · ' + pp + ' · 희망 ' + dt + ' ' + sl + ' · ' + nowHHMM() });
      try { pcOut.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e2) {}
    });
  }

  /* ── 예약 요청 접수 (시연) ───────────────────────────────── */
  var bkForm = document.getElementById('bkForm'), bkOut = document.getElementById('bkOut');
  if (bkForm && bkOut) {
    bkForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var date = document.getElementById('bkDate'), slot = document.getElementById('bkSlot'),
          name = document.getElementById('bkName'), contact = document.getElementById('bkContact'),
          lang = document.getElementById('bkLang'), agree = document.getElementById('bkAgree');
      if (!date.value) { showErr(bkOut, '희망 날짜를 선택해 주세요.'); return; }
      if (!name.value.trim()) { showErr(bkOut, '성함을 입력해 주세요.'); return; }
      if (contact.value.replace(/\s/g, '').length < 6) { showErr(bkOut, '연락처를 다시 확인해 주세요. (국제번호 형식 가능)'); return; }
      if (!agree.checked) { showErr(bkOut, '예약 요청 접수에 대한 동의를 체크해 주세요.'); return; }
      var code = newCode();
      var lg = lang ? lang.value : '한국어';
      bkOut.innerHTML = doneHtml('예약 요청 접수번호', code, '접수 완료 · 병원 확인 후 확정',
        '<p>예약 요청이 접수되었습니다. <b>병원 확인 후 확정 안내를 드립니다.</b> (이 화면은 예약 확정이 아닙니다)</p>' +
        '<p class="note">희망 ' + esc(date.value) + ' ' + esc(slot.value) + ' · ' + esc(lg) + ' · 시연 데모라 실제로 전송·예약되지 않습니다.</p>');
      addConsoleRequest({ who: name.value.trim().slice(0, 1) + '○ · ' + lg, meta: '예약 요청 · 희망 ' + date.value + ' ' + slot.value + ' · ' + nowHHMM() });
      try { bkOut.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e3) {}
    });
  }

  /* ── 콘솔: 처리 완료 데모 버튼 ───────────────────────────── */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-console-done]') : null;
    if (!b) return;
    var li = b.closest('li');
    if (!li) return;
    var pill = li.querySelector('.pill');
    if (pill) { pill.className = 'pill ok'; pill.textContent = '확인 완료'; }
    b.disabled = true; b.textContent = '확인 완료 ✓';
    toast('시연 데모 — 실제 처리 기록은 없습니다');
  });

  /* ── 날짜 최소값 = 오늘(KST) ──────────────────────────────── */
  try {
    var today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    ['pcDate', 'bkDate'].forEach(function (id) { var el = document.getElementById(id); if (el && !el.value) el.value = today; });
  } catch (e) {}

  /* 기본 화면: 환자 화면 */
  showView(document.documentElement.getAttribute('data-view') || 'patient', false);
})();

/* KAMF · AIDODO — 동물병원 시연 데모 (/clinic/vet/) 전용 스크립트
   톤앤매너는 /clinic/demo.js 와 같으며, 동물병원 전용 흐름만 담았습니다.
   · 접수번호 KMV-YYYYMMDD-####
   · 응급 증상(호흡곤란·발작·독극물 섭취·심한 출혈 등) → 대표번호 + 24시간 응급 동물병원 + 원장 긴급 콜백
   · 반려동물 사전 문진(종·나이·체중·증상·알레르기·복용약)
   모든 동작은 시연용이며 실제 전송·발신·저장이 없습니다. */
(function () {
  'use strict';
  var CFG = window.CLINIC_CFG || {};
  var DEMO_TOAST = '시연 데모에서는 실제로 전송·발신하지 않습니다.';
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

  /* ── 보호자 화면 ↔ 원장·실장 콘솔 미리보기 탭 ─────────────── */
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
  /* 바로 오는 링크 (#console / #patient) */
  function applyHashView() {
    if (location.hash === '#console') showView('console', false);
    if (location.hash === '#patient') showView('patient', false);
  }
  window.addEventListener('hashchange', applyHashView);
  applyHashView();

  /* ── 접수번호 (KMV) ──────────────────────────────────────── */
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
    return 'KMV-' + kstDate() + '-' + n;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function nowHHMM() {
    try {
      return new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    } catch (e) { return ''; }
  }

  /* ── 콘솔 미리보기: 오늘의 접수 · 응급 이관함에 데모 행 추가 ── */
  function consoleCount(id, delta) {
    var el = document.getElementById(id);
    if (!el) return;
    var n = parseInt(el.getAttribute('data-n') || el.textContent.replace(/[^0-9]/g, ''), 10) || 0;
    n += delta;
    el.setAttribute('data-n', String(n));
    el.textContent = String(n);
  }
  function addConsoleRequest(opts) {
    var list = document.getElementById('c1List');
    if (!list) return;
    var li = document.createElement('li');
    li.setAttribute('data-new', '1');
    li.innerHTML = '<span><span class="who">' + esc(opts.who) + '</span>' +
      '<span class="meta">' + esc(opts.meta) + '</span></span>' +
      '<span class="pill wait">원장 확인 대기</span>';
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
      '<div class="act"><button type="button" class="btn sm" data-demo-toast="원장 긴급 콜백 요청을 기록했습니다 (시연 데모)">원장 긴급 콜백</button>' +
      '<button type="button" class="btn sm" data-demo-toast="24시간 응급 동물병원 안내 문구를 확인했습니다 (시연 데모)">24시 응급 병원 안내</button></div>';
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
  var EMG_LINE = '24시간 응급 동물병원 — 24시 온누리동물메디컬센터 031-487-7500 (안산시 단원구 안산천서로 23) · 안산24시 아프리카동물병원 031-486-7533 (안산시 단원구 원포공원2로 35)';
  function msgEl(role, text, small) {
    var d = document.createElement('div');
    d.className = 'msg ' + role;
    d.appendChild(document.createTextNode(text));
    if (small) { var s = document.createElement('small'); s.textContent = small; d.appendChild(s); }
    return d;
  }
  var AI_FOOT = '이 답변은 AI가 공개 정보 기반 시연 안내문을 바탕으로 생성했습니다. 수의학적 진단·처방이 아닙니다. · 근거: 시연 안내문 v1 (2026-12-27)';
  var NOTICE = '이 상담은 AI가 진행하며, 필요 시 직원이 연결됩니다. AI 답변은 일반 안내이며 수의사 진단·처방이 아닙니다.';
  function initChat() {
    if (csOpened || !csLog) return;
    csOpened = true;
    csLog.appendChild(msgEl('ai', NOTICE, '24시간 AI 상담 · 시연 데모(로컬 시뮬레이션 · 실제 전송·저장 없음) · 응급 증상은 대표번호와 24시간 응급 동물병원을 안내합니다.'));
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

  var RX_EMG = /(호흡곤란|호흡이 (안|힘)|숨을 (못|안|힘)|숨이 (안|힘)|헐떡|발작|경련|독극물|중독|초콜릿|양파|포도|자일리톨|부동액|쓰러|의식|심한 출혈|출혈이 (심|많)|피가 (멈|많)|교통사고|추락|익사|기절|청색증|잇몸이 (하얗|창백))/;

  function answerFor(raw) {
    var t = String(raw || '').toLowerCase().replace(/\s+/g, ' ');
    /* 1) 응급 증상 → 즉시 이관 + 대표번호 + 24시간 응급 동물병원 */
    if (RX_EMG.test(t)) {
      addEscalation({ tag: '🔴 응급 증상 신호', lang: 'ko', summary: '응급 증상 키워드 감지 — "' + raw.slice(0, 40) + '" · 대표번호 ' + (CFG.phone || '') + ' + 24시간 응급 동물병원 안내 · 원장 긴급 콜백' });
      return { text: '지금 바로 병원 대표번호 ' + (CFG.phone || '') + '로 전화해 주세요. 진료시간 외 응급 상황은 ' + EMG_LINE + ' 으로 연락해 주세요. 응급 이관으로 기록하고 원장 긴급 콜백을 요청했습니다. (시연 데모 — 실제 전송 없음)', human: true };
    }
    /* 2) 사람 연결 요청 */
    if (/(사람|직원|원장|선생님|실장|상담원|연결|콜백|전화해|전화 주|사람에게)/.test(t) && !/(전화번호|대표번호)/.test(t)) {
      addEscalation({ tag: '🟠 담당자 연결 요청', lang: 'ko', summary: '채팅에서 "사람에게 연결" 요청 — 운영시간에 원장·담당자 확인·회신 대기' });
      return { text: '담당자 연결 요청을 접수했습니다. 운영시간에 담당자가 확인해 회신드립니다. (시연 데모 — 실제 전송 없음)', human: true };
    }
    /* 3) 할인·이벤트 → 차단 */
    if (/(할인|이벤트|쿠폰|프로모션|저렴하게|깎아)/.test(t)) {
      return { text: '할인·이벤트 안내는 이 상담에서 제공하지 않습니다. 진료비는 병원 직접 확인 후 안내됩니다.' };
    }
    /* 4) 후기·평점 → 차단 */
    if (/(후기|리뷰|별점|평점|체험단)/.test(t)) {
      return { text: '개인 후기·평점 안내는 제공하지 않습니다. 진료 후 불편하신 점은 담당자에게 말씀해 주세요.' };
    }
    /* 5) 가격 */
    if (/(가격|비용|얼마|견적|가격표|진료비|접종비|검진비)/.test(t)) {
      return { text: A.price || '' };
    }
    /* 6) 운영시간 */
    if (/(운영 ?시간|진료 ?시간|진료시간|문 여|문 열|몇 시|몇시|접수 ?마감|마감|일요일|토요일|공휴일|휴진|휴무|영업)/.test(t)) {
      return { text: A.hours || '' };
    }
    /* 7) 위치·주차 */
    if (/(위치|주소|어디|주차|길|오시는|찾아|지하철|버스|교통)/.test(t)) {
      return { text: A.location || '' };
    }
    /* 8) 동물등록 */
    if (/(동물 ?등록|등록 대행|등록증|내장형|마이크로칩)/.test(t)) {
      return { text: A.register || '' };
    }
    /* 9) 예방접종·심장사상충·정기검진·리콜 */
    if (/(예방 ?접종|예방 ?주사|접종|심장사상충|정기 ?검진|건강 ?검진|리콜|d-day|디데이|검진 주기)/.test(t)) {
      return { text: A.vaccine || '' };
    }
    /* 10) 응급·야간 일반 문의 */
    if (/(응급|야간|밤에|밤에도|24시|24시간|새벽|휴일|일요일에 아파)/.test(t)) {
      return { text: A.emergency || '' };
    }
    /* 11) 의료 판단(진단·처방·약·수술·효과) → 고정 안내 */
    if (/(진단|무슨 병|무슨병|병인가|치료법|약 (먹|용량|양|복용)|수술해야|수술 (가능|필요)|어떤 (약|치료)|뭐가 좋|추천|효과|완치|낫나요|아픈가요|괜찮을까|어디가 아파)/.test(t)) {
      return { text: '정확한 진단·처방·약 용량은 수의사 진료 후 안내드립니다. 수의사법에 따라 진료·처방은 수의사가 직접 합니다. 상담 내용을 담당자에게 전달해 드릴게요. (시연 데모)', human: true };
    }
    /* 12) 사전 문진 */
    if (/(사진|문진|비대면)/.test(t)) {
      return { text: A.precheck || '' };
    }
    /* 13) 사후관리·리콜 */
    if (/(사후|경과|관리|추적|캘린더|재방문|알림)/.test(t)) {
      return { text: A.aftercare || '' };
    }
    /* 14) 예약 */
    if (/(예약|잡아|방문|내원|가능한 시간|시간대)/.test(t)) {
      return { text: A.booking || '' };
    }
    /* 15) 인사 */
    if (/(안녕|hello|hi|こんにちは|你好)/.test(t)) {
      return { text: '안녕하세요. ' + (CFG.name || '') + ' 24시간 AI 상담입니다. 진료시간·위치·주차·동물등록·예방접종 안내를 도와드립니다. 진단·처방은 수의사가 직접 안내합니다.' };
    }
    return { text: '승인된 안내문에서 확인되지 않는 내용입니다. 담당자에게 전달해 드릴게요. 진료시간은 ' + (CFG.hoursShort || '') + ' 이며, 자세한 문의는 ' + (CFG.phone || '') + '로 확인하실 수 있습니다.' };
  }
  function sendUser(text) {
    text = String(text || '').trim();
    if (!text) return;
    pushMsg('me', text, null);
    if (csInput) csInput.value = '';
    setTimeout(function () {
      var r = answerFor(text);
      pushMsg('ai', r.text, AI_FOOT);
      if (r.human) toast('시연 데모 — 실제 이관·전송은 없습니다');
    }, 380);
  }
  if (csForm) {
    csForm.addEventListener('submit', function (e) { e.preventDefault(); if (csInput) sendUser(csInput.value); });
  }

  /* ── 사전 문진 접수 (시연) ───────────────────────────────── */
  function showErr(out, msg) { out.innerHTML = '<p class="err">' + esc(msg) + '</p>'; }
  function doneHtml(kindLabel, code, badge, lines) {
    return '<div class="done"><p class="done-k">' + esc(kindLabel) + '</p>' +
      '<p class="done-code">' + esc(code) + '</p>' +
      '<p><span class="done-badge">' + esc(badge) + '</span> <span class="demo-chip">시연 모드 · 실제 전송 없음</span></p>' +
      lines + '</div>';
  }
  var EMG_HTML = '<div class="vet-emg"><b>🚨 응급 가능성이 있는 증상이 입력되었습니다</b><p>사전 문진을 기다리지 말고 지금 바로 <a href="tel:0314138275">031-413-8275</a>로 전화해 주세요. 진료시간 외에는 24시간 응급 동물병원(<a href="tel:0314877500">24시 온누리 031-487-7500</a> · <a href="tel:0314867533">안산24시 아프리카 031-486-7533</a>)으로 연락해 주세요. (시연 데모 — 실제 전송 없음)</p></div>';
  var pcForm = document.getElementById('pcForm'), pcOut = document.getElementById('pcOut');
  if (pcForm && pcOut) {
    pcForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var species = document.getElementById('pcSpecies'), age = document.getElementById('pcAge'),
          breed = document.getElementById('pcBreed'), weight = document.getElementById('pcWeight'),
          reason = document.getElementById('pcReason'), symptom = document.getElementById('pcSymptom'),
          dateEl = document.getElementById('pcDate'), slot = document.getElementById('pcSlot'),
          a1 = document.getElementById('pcAgree1'), a2 = document.getElementById('pcAgree2');
      if (!a1.checked || !a2.checked) { showErr(pcOut, '동의 2종(개인정보 수집·이용 / 건강정보 민감정보)을 모두 체크해야 제출할 수 있습니다.'); return; }
      var sym = symptom ? symptom.value.trim() : '';
      var isEmg = RX_EMG.test(sym);
      var code = newCode();
      var sp = species ? species.value : '';
      var ag = age ? age.value : '';
      var br = breed && breed.value.trim() ? breed.value.trim() : '';
      var wt = weight && weight.value.trim() ? weight.value.trim() + 'kg' : '체중 미입력';
      var rs = reason ? reason.value : '';
      var dt = dateEl && dateEl.value ? dateEl.value : '일정 미정';
      var sl = slot ? slot.value : '';
      pcOut.innerHTML = (isEmg ? EMG_HTML : '') + doneHtml('반려동물 사전 문진 접수번호', code, '접수 완료 · 병원 확인 대기',
        '<p>사전 문진이 접수되었습니다. 이어서 <b>예약 요청</b>을 남겨 주시면 병원 확인 후 확정 안내를 드립니다. (확정 아님)</p>' +
        '<p class="note">접수 내용: ' + esc(sp) + (br ? ' · ' + esc(br) : '') + ' · ' + esc(ag) + ' · ' + esc(wt) + ' · ' + esc(rs) + ' · 희망 ' + esc(dt) + ' ' + esc(sl) + ' · 시연 데모라 실제로 전송·저장되지 않습니다.</p>');
      addConsoleRequest({ who: '문진 · ' + sp + (br ? '(' + br.slice(0, 8) + ')' : ''), meta: '사전 문진 · ' + ag + ' · ' + wt + ' · ' + rs + ' · 희망 ' + dt + ' ' + sl + ' · ' + nowHHMM() });
      if (isEmg) addEscalation({ tag: '🔴 응급 가능 문진', lang: 'ko', summary: '사전 문진 증상에 응급 키워드 — "' + sym.slice(0, 40) + '" · 대표번호 + 24시간 응급 동물병원 안내 · 원장 긴급 콜백' });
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
          pet = document.getElementById('bkPet'), item = document.getElementById('bkItem'),
          agree = document.getElementById('bkAgree');
      if (!date.value) { showErr(bkOut, '희망 날짜를 선택해 주세요.'); return; }
      if (!name.value.trim()) { showErr(bkOut, '보호자 성함을 입력해 주세요.'); return; }
      if (contact.value.replace(/\s/g, '').length < 6) { showErr(bkOut, '연락처를 다시 확인해 주세요.'); return; }
      if (!agree.checked) { showErr(bkOut, '예약 요청 접수에 대한 동의를 체크해 주세요.'); return; }
      var code = newCode();
      var pt = pet ? pet.value.trim() : '';
      var it = item ? item.value : '';
      bkOut.innerHTML = doneHtml('예약 요청 접수번호', code, '접수 완료 · 병원 확인 후 확정',
        '<p>예약 요청이 접수되었습니다. <b>병원 확인 후 확정 안내를 드립니다.</b> (이 화면은 예약 확정이 아닙니다)</p>' +
        '<p class="note">희망 ' + esc(date.value) + ' ' + esc(slot.value) + ' · ' + esc(it) + (pt ? ' · ' + esc(pt) : '') + ' · 시연 데모라 실제로 전송·예약되지 않습니다.</p>');
      addConsoleRequest({ who: name.value.trim().slice(0, 1) + '○' + (pt ? ' · ' + pt.slice(0, 10) : ''), meta: '예약 요청 · ' + it + ' · 희망 ' + date.value + ' ' + slot.value + ' · ' + nowHHMM() });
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

  /* 기본 화면: 보호자 화면 */
  showView(document.documentElement.getAttribute('data-view') || 'patient', false);
})();

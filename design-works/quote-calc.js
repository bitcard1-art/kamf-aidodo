/* 디자인웍스 자동 가견적 계산기 — 실제 견적서 4종 파싱 규칙(quote-rules.json) 기반 (2026-12-26)
   · 입력: 공사 유형(4종) · 평수 · 화장실 수 · 창호/샷시 교체 · 주방/수납 포함
   · 출력: 예상 가견적 범위(±10%, 십만 원 단위 절사, VAT 별도) · 공정별 내역 · 기성 조건 · 별도 제외 · 예외선 배지
   · 고객 개인정보·동호수·지번 없음 */
(function () {
  'use strict';
  var RULES_URL = '/design-works/quote-rules.json';
  /* 대표님이 KAMF 사장님 모드에서 저장한 단가표(선택) — 있으면 위 기본 규칙에 덮어쓴다 (2026-12-27) */
  var OWNER_CONFIG_URL = 'https://api.aidodo.kr/v1/kamf/design-works/indeco-design/config';
  var ownerCfg = null;
  var KAMF_URL = 'https://kamf.aidodo.kr/?q=%EB%94%94%EC%9E%90%EC%9D%B8%EC%9B%8D%EC%8A%A4&region=52140';
  var TEL = 'tel:+821036820723';
  var MAIL = 'mabeom69@naver.com';
  var PANC_URL = 'https://panc.krsys.net/c/cmy42h09z14adgvxjd7yjhssa';
  var rules = null;
  var currentId = 'apt_basic';

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function typeById(id) {
    for (var i = 0; i < rules.types.length; i++) if (rules.types[i].id === id) return rules.types[i];
    return rules.types[0];
  }
  /* 만원 단위 표기: 3,690만 / 4억 2,900만 */
  function fmtAmt(won) {
    var man = Math.round(won / 10000);
    if (man >= 10000) {
      var eok = Math.floor(man / 10000);
      var rest = man % 10000;
      return eok.toLocaleString('ko-KR') + '억' + (rest ? ' ' + rest.toLocaleString('ko-KR') + '만' : '');
    }
    return man.toLocaleString('ko-KR') + '만';
  }
  function floor100k(won) { return Math.floor(Math.round(won) / 100000) * 100000; }

  function compute(type, pyeong, bath, winOn, kitchenOn) {
    var scale = pyeong / type.base_py;
    var k = type.reported_total / type.computed_total;
    var kitchenKey = type.options.kitchen.process_key;
    var direct = 0;
    var rows = [];
    type.processes.forEach(function (pr) {
      if (!kitchenOn && pr.key === kitchenKey) return;
      var amt = pr.amount * scale * k;
      direct += amt;
      rows.push({ label: pr.label, amount: amt });
    });
    var oh = direct * (type.overhead.rate_pct / 100);
    var profit = (direct + oh) * (type.profit.rate_pct / 100);
    var adjustments = [];
    var bathDelta = (bath - type.base_bathrooms) * type.options.bathroom.unit_amount;
    if (bathDelta !== 0) {
      var diff = bath - type.base_bathrooms;
      adjustments.push({
        label: diff > 0 ? '화장실 추가 ' + diff + '개소' : '화장실 ' + (-diff) + '개소 제외',
        amount: bathDelta
      });
    }
    if (winOn !== type.options.window.included) {
      adjustments.push({
        label: winOn ? '창호/샷시 교체 추가' : '창호/샷시 교체 제외',
        amount: (winOn ? 1 : -1) * type.options.window.per_py * pyeong
      });
    }
    var adjSum = 0;
    adjustments.forEach(function (a) { adjSum += a.amount; });
    var gross = direct + oh + profit + adjSum;
    var pct = rules.calc.range_pct || 10;
    var estimate = floor100k(gross);
    var low = floor100k(gross * (1 - pct / 100));
    var high = floor100k(gross * (1 + pct / 100));
    var exception = estimate >= rules.exceptions.threshold_krw || rules.exceptions.types.indexOf(type.id) >= 0;
    rows.forEach(function (r) { r.share = (r.amount / gross) * 100; });
    return {
      rows: rows,
      overhead: oh,
      profit: profit,
      overheadShare: (oh / gross) * 100,
      profitShare: (profit / gross) * 100,
      adjustments: adjustments,
      gross: gross,
      estimate: estimate,
      low: low,
      high: high,
      perPy: Math.round(estimate / pyeong),
      exception: exception
    };
  }

  function state() {
    return {
      type: typeById(currentId),
      pyeong: parseInt($('aqPyeong').value, 10),
      bath: parseInt($('aqBath').value, 10),
      win: $('aqWindow').checked,
      kitchen: $('aqKitchen').checked
    };
  }

  function mailtoHref(st, res) {
    var t = st.type;
    var subj = '[디자인웍스 가견적 문의] ' + t.label + ' ' + st.pyeong + '평';
    var lines = [
      '디자인웍스 자동 가견적 계산기에서 나온 조건으로 견적을 요청합니다.',
      '(실측 전 참고용 가견적임을 알고 문의드립니다.)',
      '',
      '· 공사 유형: ' + t.label + ' — ' + t.summary,
      '· 평수: ' + st.pyeong + '평',
      '· 화장실: ' + st.bath + '개소',
      '· 창호/샷시 교체: ' + (st.win ? '포함' : '미포함'),
      '· 주방/수납: ' + (st.kitchen ? '포함' : '미포함'),
      '· 예상 가견적: ' + fmtAmt(res.low) + ' ~ ' + fmtAmt(res.high) + ' 원 (기준 약 ' + fmtAmt(res.estimate) + ' 원, VAT 별도)',
      '',
      '연락처: ',
      '현장 주소: ',
      '요청사항: '
    ];
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(lines.join('\n'));
  }

  function render() {
    if (!rules) return;
    var out = $('aqOut');
    var hint = $('aqHint');
    var type = typeById(currentId);
    var st = state();

    if (isNaN(st.pyeong) || st.pyeong < rules.calc.min_py || st.pyeong > rules.calc.max_py) {
      hint.textContent = '평수는 ' + rules.calc.min_py + '~' + rules.calc.max_py + '평 사이의 숫자로 입력해 주세요.';
      out.innerHTML = '<p class="aq-warn">평수를 올바르게 입력하면 예상 가견적이 계산됩니다.</p>';
      return;
    }
    if (isNaN(st.bath) || st.bath < 0) { st.bath = 0; $('aqBath').value = 0; }
    if (st.bath > 20) { st.bath = 20; $('aqBath').value = 20; }

    hint.textContent = type.base_py_source + ' · 기준 ' + fmtAmt(type.reported_per_py) + '원/평 (VAT 별도)' + (type.ownerOverride ? ' · 대표님 설정 단가 반영' : '');
    var r = compute(type, st.pyeong, st.bath, st.win, st.kitchen);
    var h = '';

    h += '<div class="aq-result">';
    h += '<div class="aq-range-label">예상 가견적 범위 (VAT 별도)</div>';
    h += '<div class="aq-range" id="aqRange">' + fmtAmt(r.low) + ' ~ ' + fmtAmt(r.high) + ' 원</div>';
    h += '<div class="aq-sub" id="aqSub">기준 약 ' + fmtAmt(r.estimate) + ' 원 · 평당 ' + fmtAmt(r.perPy) + ' 원 · ' + esc(type.label) + ' ' + st.pyeong + '평</div>';
    h += '<ul class="aq-tags"><li>실측 전 참고용 가견적</li><li>VAT 별도</li><li>십만 원 단위 절사</li>' +
      (r.exception ? '<li class="warn">' + esc(rules.exceptions.badge) + '</li>' : '') + '</ul>';
    if (r.exception) h += '<p class="aq-warn">⚠ ' + esc(rules.exceptions.reason) + '</p>';
    h += '</div>';

    h += '<h4 class="aq-h4">공정별 예상 내역</h4>';
    h += '<div class="tblwrap"><table class="aq-tbl"><thead><tr><th>공정</th><th class="r">비중</th><th class="r">예상 금액</th></tr></thead><tbody>';
    r.rows.forEach(function (row) {
      h += '<tr><td>' + esc(row.label) + '</td><td class="sh">' + row.share.toFixed(1) + '%</td><td class="r">' + fmtAmt(row.amount) + ' 원</td></tr>';
    });
    h += '<tr><td>' + esc(type.overhead.label) + '</td><td class="sh">' + r.overheadShare.toFixed(1) + '%</td><td class="r">' + fmtAmt(r.overhead) + ' 원</td></tr>';
    h += '<tr><td>' + esc(type.profit.label) + '</td><td class="sh">' + r.profitShare.toFixed(1) + '%</td><td class="r">' + fmtAmt(r.profit) + ' 원</td></tr>';
    r.adjustments.forEach(function (a) {
      h += '<tr><td>' + esc(a.label) + '</td><td class="sh">—</td><td class="r">' + (a.amount >= 0 ? '+' : '−') + fmtAmt(Math.abs(a.amount)) + ' 원</td></tr>';
    });
    h += '<tr class="tot"><td>합계 (VAT 별도 · 십만 원 단위 절사)</td><td class="sh">—</td><td class="r">' + fmtAmt(r.estimate) + ' 원</td></tr>';
    h += '</tbody></table></div>';

    h += '<h4 class="aq-h4">기성 조건 — ' + esc(type.payment.label) + '</h4>';
    h += '<ol class="aq-pay">';
    type.payment.steps.forEach(function (s) {
      h += '<li><b>' + s.pct + '%</b>' + esc(s.when) + '</li>';
    });
    h += '</ol>';

    h += '<h4 class="aq-h4">별도 제외 항목</h4>';
    h += '<ul class="aq-chips">' + type.exclusions.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>';

    h += '<ul class="aq-notes">' + type.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>';
    h += '<p class="aq-foot">※ ' + esc(rules.calc.disclaimer) + '</p>';

    h += '<div class="aq-cta">';
    h += '<a class="btn p" id="aqMail" href="' + esc(mailtoHref(st, r)) + '">이 조건으로 견적 요청하기</a>';
    h += '<a class="btn" href="' + TEL + '">전화 010-3682-0723</a>';
    h += '<a class="btn" href="' + KAMF_URL + '" target="_blank" rel="noopener">KAMF 견적·문의 요청 ↗</a>';
    h += '<a class="btn panc" id="aqPanc" href="' + PANC_URL + '" target="_blank" rel="noopener">판크(PANC) AI 명함 상담 ↗</a>';
    h += '</div>';

    out.innerHTML = h;
  }

  function applyType(id, keepInputs) {
    currentId = id;
    var t = typeById(id);
    if (!keepInputs) {
      $('aqPyeong').value = t.defaults ? t.defaults.py || t.base_py : t.base_py;
      $('aqBath').value = t.defaults && typeof t.defaults.bathrooms === 'number' ? t.defaults.bathrooms : t.base_bathrooms;
      $('aqWindow').checked = !!(t.defaults ? t.defaults.window : t.options.window.included);
      $('aqKitchen').checked = !(t.defaults && t.defaults.kitchen === false);
    }
    var bathWrap = $('aqBathWrap');
    if (bathWrap) bathWrap.hidden = id === 'house_newbuild';
    render();
  }

  function init() {
    var sel = $('aqType');
    rules.types.forEach(function (t) {
      var o = document.createElement('option');
      o.value = t.id;
      o.textContent = t.label + ' — 기준 ' + t.base_py + '평 · ' + fmtAmt(t.reported_total) + '원';
      sel.appendChild(o);
    });
    sel.value = currentId;
    sel.addEventListener('change', function () { applyType(sel.value, false); });
    ['aqPyeong', 'aqBath'].forEach(function (id) {
      $(id).addEventListener('input', render);
    });
    ['aqWindow', 'aqKitchen'].forEach(function (id) {
      $(id).addEventListener('change', render);
    });
    applyType(currentId, false);
  }

  /* 대표님 설정 단가(사장님 모드 저장값)를 기본 규칙에 반영 — 평당 기준 단가를 바꾸면 공정·옵션 금액도 같은 비율로 다시 계산한다. */
  function applyOwnerPricing(cfg) {
    if (!cfg || !cfg.pricing) return;
    var p = cfg.pricing;
    if (p.range_pct && isFinite(p.range_pct) && p.range_pct > 0 && p.range_pct <= 30) rules.calc.range_pct = p.range_pct;
    rules.types.forEach(function (t) {
      var o = p.types && p.types[t.id];
      if (!o) return;
      var per = Number(o.per_py);
      if (!(isFinite(per) && per > 0) || !t.reported_total) return;
      var factor = (per * t.base_py) / t.reported_total;
      t.reported_per_py = Math.round(per);
      t.reported_total = Math.round(per * t.base_py);
      t.computed_total = Math.round(t.computed_total * factor);
      (t.processes || []).forEach(function (pr) { pr.amount = Math.round(pr.amount * factor); });
      if (t.overhead && t.overhead.amount) t.overhead.amount = Math.round(t.overhead.amount * factor);
      if (t.profit && t.profit.amount) t.profit.amount = Math.round(t.profit.amount * factor);
      if (t.options && t.options.bathroom) {
        var bu = Number(o.bathroom_unit);
        if (isFinite(bu) && bu > 0) t.options.bathroom.unit_amount = Math.round(bu);
        else if (t.options.bathroom.unit_amount) t.options.bathroom.unit_amount = Math.round(t.options.bathroom.unit_amount * factor);
      }
      if (t.options && t.options.window) {
        var wp = Number(o.window_per_py);
        if (isFinite(wp) && wp > 0) t.options.window.per_py = Math.round(wp);
        else if (t.options.window.per_py) t.options.window.per_py = Math.round(t.options.window.per_py * factor);
      }
      t.ownerOverride = true;
    });
  }

  function boot() {
    fetch(RULES_URL, { cache: 'no-store' })
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
      .then(function (json) {
        rules = json;
        return fetch(OWNER_CONFIG_URL, { cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) { ownerCfg = j && j.config ? j.config : null; })
          .catch(function () { ownerCfg = null; });
      })
      .then(function () { if (ownerCfg) applyOwnerPricing(ownerCfg); init(); })
      .catch(function () {
        var out = $('aqOut');
        if (out) out.innerHTML = '<p class="aq-warn">가견적 규칙 데이터를 불러오지 못했습니다. 전화 010-3682-0723 또는 이메일 mabeom69@naver.com으로 문의해 주세요.</p>';
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

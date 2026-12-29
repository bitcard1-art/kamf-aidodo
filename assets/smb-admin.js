/* KAMF 소상공인 📋 사업장 행정 — 내부 AI 매니저 보고형 (2026-12-29)
   ──────────────────────────────────────────────────────────────
   · app.js renderSmbAdmin() → window.KAMF_SMB_ADMIN.render({ host, storeKey, storeName, lang, apiBase })
   · API: GET/POST /v1/kamf/smb-admin/items · PATCH /items/:id · POST /test-notice · /test-notice/clear · /webhook-token
   · 8종 템플릿 정본: work/kamf-public/data/smb_admin_checklist_v0.json (아래 DATA 에 같은 내용 임베드)
   · 화면 문구 원칙: 어려운 기술 용어를 쓰지 않고 쉬운 말로만.
     메일 자동 전달은 아직 준비 중 — 가짜 주소를 만들지 않는다. 사진 자동 읽기도 준비 중임을 숨기지 않는다.
   · 실제 쓰기는 모두 서버(사장님 로그인 세션)로만 — 이 파일은 화면 렌더와 API 호출만 한다. */
(function () {
  'use strict';

  var CHECKLIST = {"schema": "kamf.smb.admin.checklist.v0", "version": "v0", "created_at": "2026-12-29", "title": "캄프 사장님 ☰ 사업장 행정 캘린더 v0 — 소상공인 핵심 8종", "menu_path": "소상공인(smb) 사장님 화면 → ☰ 사장님 전용 서랍 → 📋 사업장 행정", "audience": {"industry_type": "smb", "sectors": ["food"], "industries": ["음식", "카페", "베이커리", "미용", "소매"], "exposed_only_to_smb": true, "blocked_surfaces": ["/krsys/ (general_corp)", "/clinic/ (clinic)", "/design-works/ (interior)", "/?mode=owner (일반 기업)"]}, "caveat": "외부 알림 자동 수신 없음 — 사장님이 만료일을 직접 입력하는 v0", "boundary": ["외부 정부 시스템 자동 수신·연계 없음 (v0는 사장님 수동 입력만)", "대신 신청·대신 납부하지 않음 — 공식 창구는 링크로만 이동", "사업장 정보·직원 정보는 사장님 기기에만 저장 (localStorage v0, 서버 전송 없음)"], "status_bucket_formula": "days_left = ceil((due_date - today) / 86400000), 날짜는 Asia/Seoul(YYYY-MM-DD) 기준. done=true 이면 ok. 날짜 미입력은 계산 전 nodate(별도 표시, 3분류 제외).", "status_buckets": {"urgent": {"label": "급함", "emoji": "🔴", "rule": "days_left <= 14 (기한 지남 포함)"}, "upcoming": {"label": "다가옴", "emoji": "🟡", "rule": "15 <= days_left <= 45"}, "ok": {"label": "완료·여유", "emoji": "🟢", "rule": "days_left >= 46 또는 완료(done)"}}, "remind_offsets_days_default": [30, 7, 1], "cycle_types": ["annual", "monthly", "expiry_date", "event"], "items": [{"id": "smb_admin_01_health_certificate", "order": 1, "name": "건강진단결과서(구 보건증) 만료일", "short_name": "보건증 만료", "category": "위생·보건", "industries": ["음식", "카페", "베이커리"], "cycle_type": "expiry_date", "cycle_note": "직원별 검사일 기준 만료일 — 유효기간은 관할 보건소 안내 확인", "remind_offsets_days": [30, 7, 1], "status_bucket": {"urgent": "days_left <= 14 (기한 지남 포함)", "upcoming": "15 <= days_left <= 45", "ok": "days_left >= 46 또는 완료(done)"}, "steps": ["직원별 건강진단결과서 만료일 확인 (검사일 기준 유효기간은 보건소 안내 확인)", "만료 전 보건소 건강진단 실시 — 정부24 안내 기준 결과 판정까지 약 5일 내외", "정부24·e보건소에서 결과서 발급 후 보관 (점검 시 제시)"], "official_url": "https://www.gov.kr/portal/service/serviceInfo/135200000129", "official_label": "정부24 — 건강진단결과서(보건증) 발급", "secondary_urls": [{"label": "공공보건포털 e보건소 — 건강진단결과서(구 보건증)", "url": "https://www.e-health.go.kr/gh/caSrvcGud/selectScrtfIssGud.do?menuId=200022&prfDocClCd=01"}], "url_status": "verified", "to_verify": "", "caveat": "외부 알림 자동 수신 없음 — 사장님이 만료일을 직접 입력하는 v0", "source_notice": "국민비서 「건강진단결과서(구 보건증) 만료일 안내」 (캡처 16013)", "memo": "정부24 안내: 보건소 방문·신청서 작성 후 검사, 결과 판정까지 약 5일 내외. 온라인 발급은 공공보건포털(e보건소)·정부24."}, {"id": "smb_admin_02_food_hygiene_education", "order": 2, "name": "식품위생교육 (연 1회 보수교육)", "short_name": "식품위생교육", "category": "위생·보건", "industries": ["음식", "카페", "베이커리"], "cycle_type": "annual", "cycle_note": "기존영업자 매년 1회 — 해당 연도 안에 이수", "remind_offsets_days": [30, 7, 1], "status_bucket": {"urgent": "days_left <= 14 (기한 지남 포함)", "upcoming": "15 <= days_left <= 45", "ok": "days_left >= 46 또는 완료(done)"}, "steps": ["영업신고증의 업종 확인 (일반음식점·휴게음식점·제과점은 지정 교육기관이 다름)", "업종별 지정 교육기관에서 기존영업자 온라인 위생교육 수강 (매년 1회)", "수료증 출력·보관 (점검 시 제시)"], "official_url": "https://www.foodsafetykorea.go.kr/portal/board/boardDetail.do?bbs_no=bbs1021&menu_grp=MENU_NEW04&menu_no=3504", "official_label": "식품안전나라 — 영업자 4대 준수사항 (식품위생교육)", "secondary_urls": [{"label": "한국외식업중앙회 식품위생교육 (일반음식점)", "url": "https://www.ifoodedu.or.kr/"}, {"label": "한국휴게음식업중앙회 (휴게음식점·카페)", "url": "https://www.efaedu.or.kr/"}, {"label": "대한제과협회 온라인 위생교육 (제과점·베이커리)", "url": "https://www.bakery.or.kr/certRegister"}, {"label": "한국식품산업협회 온라인 식품위생교육 (식품제조·가공업 등)", "url": "https://www.kfia21.or.kr/"}], "url_status": "verified", "to_verify": "회원 여부·지역에 따라 지정 교육기관이 다를 수 있어(한국외식산업협회·한국프랜차이즈산업협회 등) 수강 전 식품안전나라·관할 보건소에서 확인 필요", "caveat": "외부 알림 자동 수신 없음 — 사장님이 만료일을 직접 입력하는 v0", "source_notice": "국민비서 「식품위생교육 알림」·「수입식품 위생교육 알림」·「위생용품 위생교육 알림」 (캡처 16014)", "memo": "식품안전나라: 기존영업자는 매년 식품위생교육(3시간)을 받아야 하며, 미이수 시 시정명령·과태료(1차 20만 원) 안내."}, {"id": "smb_admin_03_fire_self_inspection", "order": 3, "name": "소방시설 자체점검", "short_name": "소방 자체점검", "category": "소방·안전", "industries": ["음식", "카페", "베이커리", "미용", "소매"], "cycle_type": "annual", "cycle_note": "건물 규모·사용승인일·소방안전관리대상 여부에 따라 점검 시기·종류(작동/종합)가 달라짐", "remind_offsets_days": [30, 7, 1], "status_bucket": {"urgent": "days_left <= 14 (기한 지남 포함)", "upcoming": "15 <= days_left <= 45", "ok": "days_left >= 46 또는 완료(done)"}, "steps": ["소방민원센터·관할 소방서에서 우리 사업장 점검 대상·시기 확인", "자체점검 실시 (작동점검 또는 종합점검)", "실시결과 보고서 제출·점검기록표 게시, 증빙 보관"], "official_url": "https://www.safeland.go.kr/somin/index.do", "official_label": "소방민원센터 — 소방시설등 자체점검 실시결과 보고서 작성", "secondary_urls": [], "url_status": "verified", "to_verify": "점검 시기·주기(작동점검/종합점검)는 건물 규모·사용승인일·소방안전관리대상물 여부에 따라 달라 사장님 사업장 기준으로 관할 소방서 확인 필요", "caveat": "외부 알림 자동 수신 없음 — 사장님이 만료일을 직접 입력하는 v0", "source_notice": "국민비서 「소방시설 자체점검 이행 안내」 [법적알림] (캡처 16012)"}, {"id": "smb_admin_04_social_insurance", "order": 4, "name": "4대 사회보험료 고지·납부", "short_name": "4대 사회보험료", "category": "세금·보험", "industries": ["음식", "카페", "베이커리", "미용", "소매"], "cycle_type": "monthly", "due_day": 10, "due_rule": "매월 10일까지 (토요일·공휴일이면 다음 날)", "cycle_note": "매월 고지 — 납부기한은 다음 달 10일", "remind_offsets_days": [7, 3, 1], "status_bucket": {"urgent": "days_left <= 14 (기한 지남 포함)", "upcoming": "15 <= days_left <= 45", "ok": "days_left >= 46 또는 완료(done)"}, "steps": ["4대사회보험 정보연계센터에서 이번 달 고지 내역 확인", "매월 10일까지 납부 (토요일·공휴일이면 다음 날)", "납부확인서·완납증명서 보관"], "official_url": "https://www.4insure.or.kr/", "official_label": "4대사회보험 정보연계센터", "secondary_urls": [], "url_status": "verified", "to_verify": "", "caveat": "외부 알림 자동 수신 없음 — 사장님이 만료일을 직접 입력하는 v0", "source_notice": "국민비서 「4대 사회보험료 고지」 [법적알림] (캡처 16011)", "memo": "사회보험통합징수포털 안내: 4대 사회보험료(건강·연금·고용·산재)는 매월 10일까지 납부, 납부마감일이 토요일·공휴일이면 그 다음날이 납부기한."}, {"id": "smb_admin_05_payroll_report", "order": 5, "name": "고용·산재 보수총액 신고", "short_name": "보수총액 신고", "category": "세금·보험", "industries": ["음식", "카페", "베이커리", "미용", "소매"], "cycle_type": "annual", "default_due_month_day": "03-15", "due_rule": "법정 신고기한 매년 3월 15일 (주말·공휴일이면 다음 영업일)", "cycle_note": "전년도 귀속 보수총액을 매년 3월 15일까지 신고", "remind_offsets_days": [30, 7, 1], "status_bucket": {"urgent": "days_left <= 14 (기한 지남 포함)", "upcoming": "15 <= days_left <= 45", "ok": "days_left >= 46 또는 완료(done)"}, "steps": ["전년도 근로자별 보수총액 정리", "고용·산재보험 토탈서비스에서 전자신고 (대표자 공동인증서·간편인증)", "신고 결과·납부 내역 보관"], "official_url": "https://total.comwel.or.kr/", "official_label": "근로복지공단 고용·산재보험 토탈서비스", "secondary_urls": [{"label": "고용노동부 보도자료 — 고용·산재보험 보수총액 신고 안내", "url": "https://www.moel.go.kr/news/enews/report/enewsView.do?news_seq=19013"}], "url_status": "verified", "to_verify": "", "caveat": "외부 알림 자동 수신 없음 — 사장님이 만료일을 직접 입력하는 v0", "source_notice": "국민비서 「고용·산재 보험료 및 보수총액 신고 안내」 (캡처 16011)", "memo": "고용보험법 제16조의10: 사업주는 전년도 지급 보수총액을 매년 3월 15일까지 신고. 10명 미만 사업은 문서 신고 가능(시행령 제19조의8)."}, {"id": "smb_admin_06_disaster_insurance", "order": 6, "name": "재난안전의무보험 만기", "short_name": "재난안전의무보험", "category": "소방·안전", "industries": ["음식", "카페", "베이커리", "미용", "소매"], "cycle_type": "expiry_date", "cycle_note": "보험증권에 적힌 만기일 — 보험사·공제사 갱신 일정", "remind_offsets_days": [30, 7, 1], "status_bucket": {"urgent": "days_left <= 14 (기한 지남 포함)", "upcoming": "15 <= days_left <= 45", "ok": "days_left >= 46 또는 완료(done)"}, "steps": ["재난보험24에서 내 사업장에 해당하는 재난안전의무보험 확인 (재난배상책임·다중이용업소 화재배상책임 등)", "보험 만기 전 갱신·가입 (보험사·공제사)", "보험증권·가입관리코드 보관"], "official_url": "https://www.ins24.go.kr/main.do", "official_label": "재난보험24 — 재난안전의무보험 종합정보시스템 (행정안전부)", "secondary_urls": [], "url_status": "verified", "to_verify": "사업장 업종·면적·층수에 따라 해당되는 의무보험 종류(64종 중)가 달라 재난보험24 대상 조회로 확인 필요", "caveat": "외부 알림 자동 수신 없음 — 사장님이 만료일을 직접 입력하는 v0", "source_notice": "국민비서 「재난안전의무보험 만기안내」 (캡처 16008)"}, {"id": "smb_admin_07_policy_support", "order": 7, "name": "소상공인 정책지원사업·손실보상 공고 확인", "short_name": "정책지원사업·손실보상", "category": "지원사업", "industries": ["음식", "카페", "베이커리", "미용", "소매"], "cycle_type": "event", "cycle_note": "공고가 수시로 올라옴 — 신청 마감일이 있는 공고만 날짜 입력", "remind_offsets_days": [30, 7, 1], "status_bucket": {"urgent": "days_left <= 14 (기한 지남 포함)", "upcoming": "15 <= days_left <= 45", "ok": "days_left >= 46 또는 완료(done)"}, "steps": ["소상공인24에서 공고 조회 (소진공·지방정부·유관기관)", "내 사업장 자격·신청기간 확인 후 공고문 확인", "공고별 온라인 신청·접수"], "official_url": "https://www.sbiz24.kr/", "official_label": "소상공인24 — 소상공인 지원사업 통합 플랫폼 (소상공인시장진흥공단)", "secondary_urls": [{"label": "소상공인시장진흥공단", "url": "https://www.semas.or.kr/"}], "url_status": "verified", "to_verify": "손실보상 등 개별 사업의 전용 신청 화면·접수기간은 공고마다 달라 소상공인24 공고 상세에서 확인 필요", "caveat": "외부 알림 자동 수신 없음 — 사장님이 만료일을 직접 입력하는 v0", "source_notice": "국민비서 「소상공인 정책지원사업 처리과정 알림」·「소상공인 손실보상」 [법적알림] (캡처 16012)"}, {"id": "smb_admin_08_safety_hygiene_check", "order": 8, "name": "사업장 필수 안전·위생 점검 (업종별 선택)", "short_name": "안전·위생 자체점검", "category": "소방·안전", "industries": ["음식", "카페", "베이커리", "미용", "소매"], "cycle_type": "annual", "cycle_note": "업종별로 점검표·창구가 달라 사장님이 항목을 선택해 사용", "remind_offsets_days": [30, 7, 1], "status_bucket": {"urgent": "days_left <= 14 (기한 지남 포함)", "upcoming": "15 <= days_left <= 45", "ok": "days_left >= 46 또는 완료(done)"}, "steps": ["업종별 필수 자율점검표 확인 (식품: 식품안전나라 자율점검 보고서 / 미용·소매: 관할 지자체 위생 점검표)", "점검표에 따라 사업장 자체 점검·기록", "점검 기록·결과 보관"], "official_url": "", "official_label": "", "secondary_urls": [], "url_status": "to_verify", "to_verify": "업종별 공식 점검 창구가 달라 대표 URL 1개로 묶지 않음 — 식품은 식품안전나라 자율점검 보고서, 소방은 소방민원센터, 미용·소매는 관할 지자체 위생과에서 확인 필요", "caveat": "외부 알림 자동 수신 없음 — 사장님이 만료일을 직접 입력하는 v0", "source_notice": "전략서 축 ② 소상공인·사업장 행정 38개 중 업종별 선택 점검 항목 (국민비서 「식품등 회수·판매중지 알림」·「화학3법 민원 처리 결과 안내」 인접)"}]};

  var ITEM_BY_ID = {};
  (function () {
    var items = (CHECKLIST && CHECKLIST.items) || [];
    for (var i = 0; i < items.length; i++) ITEM_BY_ID[items[i].id] = items[i];
  })();

  var HINTS = {
    smb_admin_01_health_certificate: '만료 전에 보건소에서 건강진단을 받으시고, 다녀오시면 <b>완료 표시</b>만 눌러 주세요.',
    smb_admin_02_food_hygiene_education: '업종별 지정 교육기관에서 온라인으로 들을 수 있어요. 마치시면 <b>완료 표시</b>만 눌러 주세요.',
    smb_admin_03_fire_self_inspection: '건물 규모에 따라 점검 종류가 달라요. 소방민원센터에서 대상·시기부터 확인해 보세요.',
    smb_admin_04_social_insurance: '마감일이 토·공휴일이면 다음 날까지예요. 납부하시면 <b>완료 표시</b>만 눌러 주세요.',
    smb_admin_05_payroll_report: '근로복지공단 토탈서비스에서 전자신고를 하시고, 신고하시면 <b>완료 표시</b>만 눌러 주세요.',
    smb_admin_06_disaster_insurance: '보험사·공제사에서 만기 전에 갱신하시고, 가입하시면 <b>완료 표시</b>만 눌러 주세요.',
    smb_admin_07_policy_support: '소상공인24에서 공고 내용과 신청 기간을 확인해 보세요.',
    smb_admin_08_safety_hygiene_check: '업종별 점검표로 한 번 점검하시고, 기록해 두시면 <b>완료 표시</b>만 눌러 주세요.'
  };

  var S = {
    host: null, storeKey: '', storeName: '', lang: 'ko', apiBase: 'https://api.aidodo.kr',
    data: null, loading: false, error: '', errorStatus: 0,
    role: 'internal',
    setupOpen: false, guideOpen: false, allOpen: false,
    open: {}, busy: '', token: '', tokenHint: '',
    tokenBusy: false, quickText: '', quickMsg: '', quickBusy: false,
    toastTimer: null
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function kstToday() { return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); }
  function toUTC(s) { var p = String(s || '').split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function daysLeftFrom(due, today) { return Math.round((toUTC(due) - toUTC(today)) / 86400000); }
  function weekdayKo(s) {
    var p = String(s || '').split('-');
    if (p.length !== 3) return '';
    return '일월화수목금토'[new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay()];
  }
  function fmtShort(s) { var p = String(s || '').split('-'); return p.length === 3 ? (+p[1]) + '/' + (+p[2]) : ''; }
  function fmtKoDate(s) { return fmtShort(s) + '(' + weekdayKo(s) + ')'; }
  function ddayText(d) { return d < 0 ? ('D+' + (-d)) : ('D-' + d); }
  function kstShift(iso) { var t = Date.parse(iso); return isNaN(t) ? null : new Date(t + 9 * 3600 * 1000); }
  function fmtTimeKst(iso) {
    var d = kstShift(iso); if (!d) return '';
    return (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' ' + pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes());
  }
  function todayStr() { return (S.data && S.data.today) || kstToday(); }
  function activeData() { return S.data || null; }

  /* ── API ── */
  function api(path, opts) {
    opts = opts || {};
    var url = S.apiBase + path;
    var init = { method: opts.method || 'GET', credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' } };
    if (opts.body !== undefined) { init.headers['content-type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
    return fetch(url, init).then(function (r) {
      return r.text().then(function (txt) {
        var j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { j = null; }
        return { ok: r.ok, status: r.status, body: j || {} };
      });
    });
  }

  function load() {
    if (!S.storeKey) { S.error = 'store_key_missing'; S.loading = false; paint(); return; }
    S.loading = true; S.error = ''; S.errorStatus = 0;
    if (!S.data) paint();
    api('/v1/kamf/smb-admin/items?store_key=' + encodeURIComponent(S.storeKey))
      .then(function (res) {
        S.loading = false;
        if (!res.ok || !res.body.ok) {
          S.errorStatus = res.status || 0;
          S.error = (res.body && res.body.message_ko) || '사업장 행정을 불러오지 못했어요.';
          paint(); return;
        }
        S.data = res.body;
        S.quickMsg = '';
        paint();
      })
      .catch(function () { S.loading = false; S.errorStatus = 0; S.error = '사업장 행정을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'; paint(); });
  }

  /* ── 토스트 ── */
  function toast(msg) {
    var t = document.getElementById('smbaToast');
    if (!t) return;
    t.textContent = String(msg || '').slice(0, 160);
    t.classList.add('on');
    clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(function () { t.classList.remove('on'); }, 2600);
  }

  function copyText(txt, okMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { toast(okMsg || '복사했어요.'); }, function () { fallbackCopy(txt, okMsg); });
        return;
      }
    } catch (e) {}
    fallbackCopy(txt, okMsg);
  }
  function fallbackCopy(txt, okMsg) {
    try {
      var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
      toast(okMsg || '복사했어요.');
    } catch (e) { toast('복사하지 못했어요 — 길게 눌러 복사해 주세요.'); }
  }

  /* ── 문구 ── */
  function pillText(it) {
    if (it.done) return '✅ 완료';
    if (it.bucket === 'nodate') return '⚪ 날짜 미입력';
    if (it.bucket === 'urgent') return it.days_left < 0 ? ('🔴 ' + ddayText(it.days_left) + ' · 기한 지남') : ('🔴 ' + ddayText(it.days_left) + ' · 급함');
    if (it.bucket === 'upcoming') return '🟡 ' + ddayText(it.days_left) + ' · 다가옴';
    return '🟢 ' + ddayText(it.days_left) + ' · 여유';
  }
  function rowBadge(it) {
    if (it.done) return '✅ 완료';
    if (it.bucket === 'nodate') return '⚪ 미입력';
    var mark = it.bucket === 'urgent' ? '🔴 ' : (it.bucket === 'upcoming' ? '🟡 ' : '🟢 ');
    return mark + ddayText(it.days_left);
  }
  function sayFor(it) {
    var hint = HINTS[it.item_id] || '';
    var when = it.days_left < 0
      ? '<b>' + esc(it.short_name || it.name) + '</b> 기한이 <b>' + fmtKoDate(it.due_date) + ' · ' + (-it.days_left) + '일 지났어요</b>. '
      : '사장님, <b>' + esc(it.short_name || it.name) + '</b> 기한이 <b><span class="smba-nw">' + esc(fmtKoDate(it.due_date)) + '</span> · <span class="smba-nw">' + esc(ddayText(it.days_left)) + '</span></b>이에요. ';
    var base = it.days_left < 0 ? when : when;
    if (it.due_source === 'monthly_default' && it.due_day) base += '매월 ' + it.due_day + '일이 기한이에요. ';
    return base + hint;
  }

  /* ── 화면 조각 ── */
  function roleTabs() {
    var ext = S.role === 'external', intl = !ext;
    return '<div class="smba-roles" role="tablist" aria-label="AI 매니저 역할">' +
      '<button type="button" class="smba-role' + (ext ? ' on' : '') + '" role="tab" aria-selected="' + (ext ? 'true' : 'false') + '" data-smba-role="external">' +
        '<span class="smba-role-top"><span class="smba-role-ic" aria-hidden="true">💬</span><b>외부 AI 매니저</b></span>' +
        '<small>손님 응대 · 예약·주문·문의</small></button>' +
      '<button type="button" class="smba-role' + (intl ? ' on' : '') + '" role="tab" aria-selected="' + (intl ? 'true' : 'false') + '" data-smba-role="internal">' +
        '<span class="smba-role-top"><span class="smba-role-ic" aria-hidden="true">🤖</span><b>내부 AI 매니저</b></span>' +
        '<small>가게 행정 · 기한·마감·서류</small></button>' +
    '</div>';
  }

  function setupCard(wh) {
    var url = (wh && wh.url) || (S.apiBase + '/v1/kamf/smb-admin/notice-webhook');
    var hasTok = !!(wh && wh.has_token);
    var tokHint = (wh && wh.token_hint) || '';
    return '<section class="smba-setup" id="smbaSetup">' +
      '<button type="button" class="smba-setup-head" data-smba-toggle="setup" aria-expanded="' + (S.setupOpen ? 'true' : 'false') + '">' +
        '<span><b>📥 알림 받는 3가지 방법</b><small>어렵지 않아요 — 눌러서 자세히 보기</small></span>' +
        '<span class="smba-chev" aria-hidden="true">▶</span></button>' +
      '<ol class="smba-setup-3">' +
        '<li><b>① 📱 카톡·문자 알림 자동 받기</b><span>안드로이드 · 1분</span></li>' +
        '<li><b>② 📧 고지서 메일로 받기</b><span class="smba-soon">준비 중</span></li>' +
        '<li><b>③ 📷 사진 찍기 · 한 줄 말하기</b><span>맨 아래 입력창</span></li>' +
      '</ol>' +
      '<div class="smba-setup-more" ' + (S.setupOpen ? '' : 'hidden') + '>' +
        '<p class="smba-setup-note"><b>① 안드로이드</b> — 카톡·문자가 오면 캄프가 자동으로 받아 챙겨 드려요. 아래 이용가이드 1번을 그대로 따라 하시면 1분이면 끝나요.</p>' +
        '<p class="smba-setup-note"><b>② 메일로 받기</b> — 준비 중이에요. 지금은 고지서에 적힌 날짜를 ③ 한 줄로 적어 주세요. (없는 메일 주소를 만들어 드리지 않아요.)</p>' +
        '<p class="smba-setup-note"><b>③ 아이폰·PC에서도</b> — 맨 아래 입력창에 「보건증 1월 5일 만료야」처럼 한 줄만 적으면 내부 AI 매니저가 알아서 등록해요.</p>' +
      '</div>' +
      '<div style="padding:0 11px 11px">' +
        '<button type="button" class="smba-guide-btn" data-smba-guide-open aria-expanded="' + (S.guideOpen ? 'true' : 'false') + '">📖 사장님 1장 이용가이드 — 이렇게만 하시면 돼요!</button>' +
      '</div>' +
    '</section>';
  }

  function guideCard(wh) {
    var url = (wh && wh.url) || (S.apiBase + '/v1/kamf/smb-admin/notice-webhook');
    var hasTok = !!(wh && wh.has_token);
    var tokHint = (wh && wh.token_hint) || '';
    var tokenHtml;
    if (S.token) {
      tokenHtml = '<span class="smba-code" id="smbaTokenOut">' + esc(S.token) + '</span> ' +
        '<button type="button" class="smba-btn b-copy" data-smba-copy="token">복사</button> ' +
        '<span style="width:100%;font-size:10px;color:#8a5a00">지금 이 화면에서만 보여요 — 안전한 곳에 적어 두세요.</span>';
    } else if (hasTok) {
      tokenHtml = '<span style="font-weight:800">이미 만들어져 있어요 (끝 4자리 ' + esc(tokHint) + ')</span> ' +
        '<button type="button" class="smba-btn b-copy" data-smba-token-issue>' + (S.tokenBusy ? '만드는 중…' : '새로 만들기') + '</button>';
    } else {
      tokenHtml = '<span style="color:#5b6675">아직 없어요</span> ' +
        '<button type="button" class="smba-btn b-copy" data-smba-token-issue>' + (S.tokenBusy ? '만드는 중…' : '내 연결 열쇠 만들기') + '</button>';
    }
    return '<section class="smba-guide" id="smbaGuide" aria-label="사장님 1장 이용가이드">' +
      '<div class="smba-guide-head"><b>📖 사장님 1장 이용가이드</b><span>이렇게만 하시면 돼요!</span></div>' +
      '<ol class="smba-gsteps">' +
        '<li class="smba-gstep"><span class="smba-gnum">1</span><div class="smba-gbody">' +
          '<h4>📱 카톡·문자 알림 자동으로 받기 <em>안드로이드 · 1분</em></h4>' +
          '<p>① 안드로이드 폰에서 알림을 캄프로 보내 주는 앱을 한 번만 켜요.</p>' +
          '<p>② 「알림 읽기 허용」을 눌러 주세요.</p>' +
          '<p>③ 아래 버튼을 눌러 잘 받아지는지 확인해요.</p>' +
          '<button type="button" class="smba-btn b-test" data-smba-test>' + (S.busy === 'test' ? '보내는 중…' : '🧪 테스트 알림 받아 보기') + '</button>' +
          '<details class="smba-adv" id="smbaAdv"><summary>고급 설정 보기</summary>' +
            '<div class="smba-adv-body">' +
              '<p class="smba-adv-note">안드로이드 알림 전달 앱에 아래 주소와 열쇠를 한 번만 넣어요. 이 주소·열쇠는 다른 사람에게 알려 주지 마세요.</p>' +
              '<div class="smba-adv-row"><b>자동 연결 주소</b><code class="smba-code" id="smbaHookUrl">' + esc(url) + '</code> <button type="button" class="smba-btn b-copy" data-smba-copy="url">복사</button></div>' +
              '<div class="smba-adv-row"><b>내 연결 열쇠</b>' + tokenHtml + '</div>' +
              '<div class="smba-adv-row"><b>내 매장 키</b><code class="smba-code">' + esc(S.storeKey) + '</code></div>' +
            '</div>' +
          '</details>' +
        '</div></li>' +
        '<li class="smba-gstep"><span class="smba-gnum">2</span><div class="smba-gbody">' +
          '<h4>📷 우편·종이 고지서, 말로 알려 주기 <em>아이폰·PC 포함 누구나</em></h4>' +
          '<p>고지서·증명서에 적힌 날짜를 맨 아래 입력창에 한 줄로 적어요.</p>' +
          '<p class="smba-gex">예: 「보건증 1월 5일 만료야」 · 「위생교육 1월 20일」</p>' +
          '<p>[↑]를 누르면 끝! 내부 AI 매니저가 알아서 등록해서 챙겨 드려요.</p>' +
        '</div></li>' +
        '<li class="smba-gstep"><span class="smba-gnum">3</span><div class="smba-gbody">' +
          '<h4>✅ 알림이 오면 버튼 한 번만!</h4>' +
          '<p><b>공식 창구 열기 ↗</b> — 신청·납부는 공식 창구에서 사장님이 직접 하세요.</p>' +
          '<p><b>완료 표시</b> — 다녀오시면 한 번만 누르면 끝.</p>' +
          '<p><b>나중에 알려 줘</b> — 오늘 18:00에 다시 알려 드려요.</p>' +
        '</div></li>' +
      '</ol>' +
      '<p class="smba-gsafe">🔒 금액·주민번호·원문 전체는 저장하지 않고, 항목과 마감일만 챙겨 드려요.</p>' +
    '</section>';
  }

  function feedCard(it) {
    var due = it.due_date;
    var open = it.official_url
      ? '<a class="smba-btn b-open" href="' + esc(it.official_url) + '" target="_blank" rel="noopener" title="' + esc(it.official_label || '') + '">공식 창구 열기 ↗</a>'
      : '<span class="smba-btn b-open off" title="' + esc(it.to_verify || '공식 창구 확인 필요') + '">공식 창구 확인 필요</span>';
    var doneBtn = it.done
      ? '<button type="button" class="smba-btn b-done is-done" data-smba-done="' + esc(it.item_id) + '" aria-pressed="true">✓ 완료됨</button>'
      : '<button type="button" class="smba-btn b-done" data-smba-done="' + esc(it.item_id) + '" aria-pressed="false">완료 표시</button>';
    var snzOn = !!it.snooze_until && !it.done;
    var snz = it.done ? '' : '<button type="button" class="smba-btn b-snooze" data-smba-snooze="' + esc(it.item_id) + '" aria-pressed="' + (snzOn ? 'true' : 'false') + '">' + (snzOn ? '알림 취소' : '나중에 알려 줘') + '</button>';
    var snzNote = snzOn ? '<div class="smba-snz"><span>⏰ ' + esc(fmtTimeKst(it.snooze_until)) + '에 다시 알려 드릴게요</span></div>' : '';
    var src = [];
    if (it.source_app) src.push(esc(it.source_app));
    if (it.received_at) src.push(esc(fmtTimeKst(it.received_at)));
    if (!src.length) src.push('내부 AI 매니저');
    var srcTxt = src.join(' · ');
    return '<article class="smba-msg b-' + esc(it.bucket) + '" data-smba-card="' + esc(it.item_id) + '" data-bucket="' + esc(it.bucket) + '">' +
      '<div class="smba-ava" aria-hidden="true">🤖</div>' +
      '<div class="smba-bub">' +
        '<div class="smba-btop"><span class="smba-pill p-' + esc(it.bucket) + '">' + esc(pillText(it)) + '</span>' +
          '<span class="smba-src">' + srcTxt + '</span></div>' +
        '<h3>' + esc(it.name) + (it.is_test ? '<span class="smba-testchip">테스트</span>' : '') + '</h3>' +
        '<p class="smba-say">' + sayFor(it) + '</p>' +
        '<div class="smba-acts">' + open + doneBtn + snz + '</div>' +
        snzNote +
      '</div>' +
    '</article>';
  }

  function internalHTML() {
    var d = activeData();
    var out = setupCard(d && d.webhook);
    if (S.guideOpen) out += guideCard(d && d.webhook);

    if (S.loading && !d) {
      out += '<div class="smba-state"><b>불러오는 중…</b><p>사업장 행정을 내부 AI 매니저가 챙겨 오고 있어요.</p></div>';
      return out;
    }
    if (S.error) {
      var title = '잠시 문제가 생겼어요';
      var body = esc(S.error);
      if (S.errorStatus === 401) { title = '사장님 로그인 후에 볼 수 있어요'; body = '사장님 계정으로 로그인하면 내 매장의 사업장 행정을 받아 볼 수 있어요.'; }
      else if (S.errorStatus === 403) { title = '이 매장의 사장님 계정이 아니에요'; }
      out += '<div class="smba-state" data-smba-error="' + esc(S.errorStatus) + '"><b>' + esc(title) + '</b><p>' + body + '</p>' +
        (S.errorStatus === 401 ? '<a class="smba-btn b-open" href="https://cloud.aidodo.kr/account/?site=kamf&next=' + encodeURIComponent(location.pathname + location.search + '#smbadmin') + '">사장님 로그인</a> ' : '') +
        '<button type="button" class="smba-btn b-ghost" data-smba-reload>다시 불러오기</button></div>';
      return out;
    }
    if (!d) return out;

    var today = d.today || kstToday();
    var tp = today.split('-');
    out += '<div class="smba-dayline"><span>오늘 · ' + (+tp[1]) + '월 ' + (+tp[2]) + '일 (' + weekdayKo(today) + ')</span></div>';
    var feed = d.feed || [];
    out += '<p class="smba-lead">' + (feed.length
      ? '사장님, 오늘 먼저 챙겨 드릴 것 <b>' + feed.length + '가지</b> 보고드려요.'
      : '지금 급하게 챙길 항목은 없어요. 아래에서 전체 8종을 확인해 보세요.') + '</p>';

    var testCount = (d.recent_notices || []).filter(function (n) { return n.is_test; }).length + (d.items || []).filter(function (x) { return x.is_test; }).length;
    if (testCount > 0) {
      out += '<div class="smba-testbar"><span>🧪 테스트로 들어온 알림이 있어요 — 실제 알림과 섞이지 않게 <b>테스트</b> 표시를 붙였어요.</span>' +
        '<button type="button" class="smba-btn b-ghost b-sm" data-smba-testclear>테스트 지우기</button></div>';
    }

    out += '<div class="smba-feed" id="smbaFeed">';
    if (feed.length) {
      for (var i = 0; i < feed.length; i++) out += feedCard(feed[i]);
    } else {
      out += '<div class="smba-empty"><b>보고드릴 기한이 아직 없어요</b>맨 아래 입력창에 「보건증 1월 5일 만료야」처럼 한 줄로 알려 주시면 제가 챙겨 드릴게요. 또는 [전체 8종 현황 보기]에서 날짜를 넣어 주세요.</div>';
    }
    out += '</div>';

    // 최근 받은 알림 로그
    var notices = d.recent_notices || [];
    out += '<section class="smba-log" id="smbaLog">' +
      '<div class="smba-log-h"><b>📨 최근 받은 알림</b><span>' + notices.length + '건</span></div>';
    if (!notices.length) {
      out += '<div class="smba-logempty" id="smbaLogEmpty">아직 받은 알림이 없어요. 위 [📖 사장님 1장 이용가이드]를 펼쳐 보시면 1번 알림 받기와 테스트 알림 버튼이 있어요.</div>';
    } else {
      out += '<div class="smba-log-list">';
      for (var k = 0; k < notices.length; k++) {
        var n = notices[k];
        out += '<div class="smba-logrow" data-smba-notice="' + esc(n.item_id) + '">' +
          '<span class="smba-logtag">' + esc(n.source_app || '알림') + '</span>' +
          '<b>' + esc(n.short_name) + '</b>' +
          '<span class="smba-logdue">' + (n.due_date ? esc(fmtShort(n.due_date)) + ' 마감' : '날짜 없음') + '</span>' +
          (n.is_test ? '<span class="smba-testchip">테스트</span>' : '') +
          '<time>' + esc(fmtTimeKst(n.received_at || n.created_at)) + '</time></div>';
      }
      out += '</div>';
    }
    out += '</section>';

    // 접힌 전체 8종 현황
    var counts = d.counts || {};
    out += '<section class="smba-allbox" id="smbaAll">' +
      '<button type="button" class="smba-all-toggle" data-smba-toggle="all" aria-expanded="' + (S.allOpen ? 'true' : 'false') + '">' +
        '<span class="smba-all-l"><span class="smba-chev" aria-hidden="true">▶</span><b>전체 8종 현황 보기</b></span>' +
        '<span class="smba-all-count">🔴 ' + (counts.urgent || 0) + ' · 🟡 ' + (counts.upcoming || 0) + ' · 🟢 ' + (counts.ok || 0) + ' · ⚪ ' + (counts.nodate || 0) + '</span>' +
      '</button>' +
      '<div class="smba-all-list" id="smbaAllList" ' + (S.allOpen ? '' : 'hidden') + '>';
    var items = (d.items || []).slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    for (var r = 0; r < items.length; r++) {
      var it = items[r];
      var isOpen = !!S.open[it.item_id];
      out += '<div class="smba-row" data-smba-row="' + esc(it.item_id) + '">' +
        '<button type="button" class="smba-rowbtn" data-smba-rowtoggle="' + esc(it.item_id) + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
          '<span class="smba-rb p-' + esc(it.bucket) + '">' + esc(rowBadge(it)) + '</span>' +
          '<span class="smba-rowname">' + esc(it.short_name || it.name) + '</span>' +
          '<span class="smba-rowdate">' + (it.due_date ? esc(fmtShort(it.due_date)) : '—') + '</span>' +
          '<span class="smba-chev" aria-hidden="true">▶</span>' +
        '</button>' +
        '<div class="smba-rowdetail" ' + (isOpen ? '' : 'hidden') + '>';
      if (it.steps && it.steps.length) {
        out += '<ol class="smba-steps">' + it.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
      }
      out += '<div class="smba-rowacts">' +
        '<input type="date" class="smba-datein" data-smba-dateinput="' + esc(it.item_id) + '" value="' + esc(it.due_date || '') + '" aria-label="' + esc(it.short_name) + ' 마감일">' +
        '<button type="button" class="smba-btn b-ghost b-sm" data-smba-datesave="' + esc(it.item_id) + '">날짜 저장</button>' +
        '<button type="button" class="smba-btn b-done b-sm' + (it.done ? ' is-done' : '') + '" data-smba-done="' + esc(it.item_id) + '" aria-pressed="' + (it.done ? 'true' : 'false') + '">' + (it.done ? '✓ 완료됨' : '완료 표시') + '</button>' +
        (it.official_url
          ? '<a class="smba-btn b-open b-sm" href="' + esc(it.official_url) + '" target="_blank" rel="noopener" title="' + esc(it.official_label || '') + '">공식 창구 ↗</a>'
          : '<span class="smba-btn b-open off b-sm">공식 창구 확인 필요</span>') +
      '</div>';
      if (it.to_verify) out += '<p class="smba-verify">확인 필요 · ' + esc(it.to_verify) + '</p>';
      if (it.cycle_note || it.due_rule) out += '<p class="smba-cycle">' + esc([it.cycle_note, it.due_rule].filter(Boolean).join(' · ')) + '</p>';
      var meta = [];
      if (it.summary) meta.push(esc(it.summary));
      if (it.source_app) meta.push(esc(it.source_app));
      if (it.received_at) meta.push(esc(fmtTimeKst(it.received_at)));
      if (it.is_test) meta.push('테스트');
      if (meta.length) out += '<p class="smba-meta">' + meta.join(' · ') + '</p>';
      out += '</div></div>';
    }
    out += '<div class="smba-all-note">알림 원문·금액·주민번호는 저장하지 않아요 — 항목과 마감일만 챙겨 드려요. 공식 창구로 이동해 신청·납부는 사장님이 직접 하세요.</div>';
    out += '</div></section>';
    return out;
  }

  function externalHTML() {
    var pageUrl = '';
    try {
      var reg = window.KAMF_PAGE_REGISTRY;
      if (reg && Array.isArray(reg.pages)) {
        for (var i = 0; i < reg.pages.length; i++) {
          if (reg.pages[i] && reg.pages[i].store_key === S.storeKey) { pageUrl = reg.pages[i].page_url || ''; break; }
        }
      }
    } catch (e) {}
    return '<div class="smba-ext">' +
      '<div class="smba-dayline"><span>외부 AI 매니저 · 손님 응대</span></div>' +
      '<article class="smba-msg b-ext"><div class="smba-ava ext" aria-hidden="true">💬</div>' +
        '<div class="smba-bub">' +
          '<div class="smba-btop"><span class="smba-pill p-ext">손님 응대</span><span class="smba-src">외부 AI 매니저</span></div>' +
          '<h3>손님 응대는 외부 AI 매니저가 맡아요</h3>' +
          '<p class="smba-say">손님 예약·사전 주문·문의는 <b>외부 AI 매니저</b>가 맡고, 사장님 가게 안 행정(기한·마감·서류)은 <b>내부 AI 매니저</b>가 따로 챙겨서 보고드려요.</p>' +
          '<div class="smba-ext-links">' +
            '<button type="button" class="smba-btn b-ghost" data-ow="reserve">📅 예약·문의 보기</button>' +
            '<button type="button" class="smba-btn b-ghost" data-ow="preorder">🧺 사전 주문(픽업) 관리</button>' +
            (pageUrl ? '<a class="smba-btn b-ghost" href="' + esc(pageUrl) + '" target="_blank" rel="noopener">🏠 공개 페이지 보기 ↗</a>' : '') +
          '</div>' +
        '</div></article>' +
      '<p class="smba-lead">위 <b>내부 AI 매니저</b> 탭을 누르면 사장님께 보고하는 사업장 행정 화면으로 돌아와요.</p>' +
    '</div>';
  }

  function quickbar() {
    var hidden = S.role === 'external';
    return '<div class="smba-quick" id="smbaQuick"' + (hidden ? ' hidden' : '') + '>' +
      '<div class="smba-quick-in">' +
        '<div class="smba-qb-msg" id="smbaQuickMsg">' + esc(S.quickMsg || '') + '</div>' +
        '<div class="smba-qb-hint">예: 「보건증 1월 5일 만료야」 · 「위생교육 1월 20일」 → <b>내부 AI가 알아서 등록해요</b></div>' +
        '<form class="smba-qb-form" id="smbaQuickForm" autocomplete="off">' +
          '<button type="button" class="smba-qb-ic" data-smba-mic aria-label="말로 알려 주기">🎤</button>' +
          '<input type="text" id="smbaQuickInput" value="' + esc(S.quickText || '') + '" placeholder="한 줄로 알려 주기 — 보건증 1월 5일 만료야" aria-label="내부 AI 매니저에게 한 줄로 알리기">' +
          '<button type="button" class="smba-qb-ic" data-smba-photo aria-label="사진으로 알려 주기">📷</button>' +
          '<button type="submit" class="smba-qb-send" id="smbaQuickSend" aria-label="보내기"' + (S.quickBusy ? ' disabled' : '') + '>↑</button>' +
        '</form>' +
      '</div>' +
    '</div>';
  }

  function viewHTML() {
    var d = activeData();
    var storeLabel = S.storeName || S.storeKey || '내 매장';
    var h = '<div class="smba" id="smbaRoot">' +
      '<div class="smba-top">' +
        '<div class="smba-top-ic" aria-hidden="true">📋</div>' +
        '<div class="smba-top-t"><b>사업장 행정</b><small>' + esc(storeLabel) + ' · ' + (S.role === 'external' ? '외부 AI 매니저' : '내부 AI 매니저') + '</small></div>' +
        '<button type="button" class="smba-icbtn" data-smba-guide-open aria-expanded="' + (S.guideOpen ? 'true' : 'false') + '">📖 이용가이드</button>' +
        '<button type="button" class="smba-icbtn" data-smba-reload aria-label="새로고침">↻</button>' +
      '</div>' +
      roleTabs() +
      (S.role === 'external' ? externalHTML() : internalHTML()) +
    '</div>' +
    quickbar();
    return h;
  }

  function ensureToast() {
    if (document.getElementById('smbaToast')) return;
    var t = document.createElement('div');
    t.className = 'smba-toast';
    t.id = 'smbaToast';
    t.setAttribute('role', 'status');
    t.setAttribute('aria-live', 'polite');
    document.body.appendChild(t);
  }

  function paint() {
    if (!S.host) return;
    var scrollY = window.scrollY;
    S.host.innerHTML = viewHTML();
    /* 펼침(guide·all) 상태가 바뀐 뒤 전체 재렌더로 스크롤이 튀지 않도록 위치 복원 */
    try { window.scrollTo(0, scrollY); } catch (e) {}
    // 안내문구(고급 설정 details) 열림 상태 유지
    var adv = document.getElementById('smbaAdv');
    if (adv && S.advOpen) adv.open = true;
  }

  /* ── 동작 ── */
  function findItem(itemId) {
    var d = activeData();
    if (!d || !Array.isArray(d.items)) return null;
    for (var i = 0; i < d.items.length; i++) if (d.items[i].item_id === itemId) return d.items[i];
    return null;
  }

  function patchItem(itemId, body) {
    if (S.busy) return;
    S.busy = itemId;
    api('/v1/kamf/smb-admin/items/' + encodeURIComponent(itemId) + '?store_key=' + encodeURIComponent(S.storeKey), { method: 'PATCH', body: body })
      .then(function (res) {
        S.busy = '';
        if (!res.ok || !res.body.ok) { toast((res.body && res.body.message_ko) || '저장하지 못했어요.'); load(); return; }
        toast(res.body.message_ko || '저장했어요.');
        load();
      })
      .catch(function () { S.busy = ''; toast('저장하지 못했어요. 잠시 후 다시 시도해 주세요.'); });
  }

  function snoozeUntilIso() {
    var now = new Date();
    var kstNow = new Date(now.getTime() + 9 * 3600 * 1000);
    var y = kstNow.getUTCFullYear(), m = kstNow.getUTCMonth(), d = kstNow.getUTCDate(), hh = kstNow.getUTCHours();
    var target;
    if (hh < 18) target = Date.UTC(y, m, d, 18, 0, 0) - 9 * 3600 * 1000;
    else target = Date.UTC(y, m, d + 1, 9, 0, 0) - 9 * 3600 * 1000;
    return new Date(target).toISOString();
  }

  function runTestNotice() {
    if (S.busy === 'test') return;
    S.busy = 'test'; paint();
    api('/v1/kamf/smb-admin/test-notice', { method: 'POST', body: { store_key: S.storeKey } })
      .then(function (res) {
        S.busy = '';
        if (!res.ok || !res.body.ok) { toast((res.body && res.body.message_ko) || '테스트 알림을 보내지 못했어요.'); load(); return; }
        toast(res.body.message_ko || '테스트 알림을 받았어요.');
        load();
      })
      .catch(function () { S.busy = ''; toast('테스트 알림을 보내지 못했어요.'); load(); });
  }

  function clearTest() {
    api('/v1/kamf/smb-admin/test-notice/clear', { method: 'POST', body: { store_key: S.storeKey } })
      .then(function (res) {
        if (!res.ok || !res.body.ok) { toast((res.body && res.body.message_ko) || '정리하지 못했어요.'); return; }
        toast(res.body.message_ko || '테스트 알림을 정리했어요.');
        load();
      })
      .catch(function () { toast('정리하지 못했어요.'); });
  }

  function issueToken() {
    if (S.tokenBusy) return;
    S.tokenBusy = true; paint();
    api('/v1/kamf/smb-admin/webhook-token?store_key=' + encodeURIComponent(S.storeKey), { method: 'POST', body: {} })
      .then(function (res) {
        S.tokenBusy = false;
        if (!res.ok || !res.body.ok || !res.body.webhook || !res.body.webhook.token) { toast((res.body && res.body.message_ko) || '열쇠를 만들지 못했어요.'); load(); return; }
        S.token = res.body.webhook.token;
        S.tokenHint = res.body.webhook.token_hint || '';
        toast('내 연결 열쇠를 만들었어요 — 지금 이 화면에서만 보여요.');
        load();
      })
      .catch(function () { S.tokenBusy = false; toast('열쇠를 만들지 못했어요.'); load(); });
  }

  function submitQuick() {
    var inp = document.getElementById('smbaQuickInput');
    var text = (inp ? inp.value : S.quickText || '').trim();
    if (!text) { toast('알려 주실 내용을 먼저 적어 주세요.'); if (inp) inp.focus(); return; }
    if (S.quickBusy) return;
    S.quickBusy = true; S.quickText = ''; S.quickMsg = '';
    var btn = document.getElementById('smbaQuickSend'); if (btn) btn.disabled = true;
    api('/v1/kamf/smb-admin/items', { method: 'POST', body: { store_key: S.storeKey, text: text } })
      .then(function (res) {
        S.quickBusy = false;
        if (!res.ok || !res.body.ok) {
          S.quickMsg = (res.body && res.body.message_ko) || '등록하지 못했어요.';
          S.quickText = text;   // 다시 고칠 수 있게 남긴다
          paint(); toast(S.quickMsg);
          var el = document.getElementById('smbaQuickInput'); if (el) el.focus();
          return;
        }
        S.quickMsg = '';
        toast(res.body.message_ko || '등록했어요.');
        load();
      })
      .catch(function () { S.quickBusy = false; S.quickText = text; paint(); toast('등록하지 못했어요. 잠시 후 다시 시도해 주세요.'); });
  }

  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var roleBtn = t.closest('[data-smba-role]');
    if (roleBtn) {
      var rv = roleBtn.getAttribute('data-smba-role');
      if (rv && rv !== S.role) { S.role = rv === 'external' ? 'external' : 'internal'; paint(); }
      return;
    }
    if (t.closest('[data-smba-reload]')) { e.preventDefault(); load(); return; }
    var toggle = t.closest('[data-smba-toggle]');
    if (toggle) {
      e.preventDefault();
      var k = toggle.getAttribute('data-smba-toggle');
      if (k === 'setup') S.setupOpen = !S.setupOpen;
      else if (k === 'all') S.allOpen = !S.allOpen;
      paint(); return;
    }
    if (t.closest('[data-smba-guide-open]')) {
      e.preventDefault();
      S.guideOpen = !S.guideOpen;
      paint();
      if (S.guideOpen) {
        var g = document.getElementById('smbaGuide');
        if (g && g.scrollIntoView) { try { g.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) {} }
      }
      return;
    }
    var doneBtn = t.closest('[data-smba-done]');
    if (doneBtn) {
      e.preventDefault();
      var id = doneBtn.getAttribute('data-smba-done');
      var it = findItem(id);
      if (!it) return;
      patchItem(id, { done: !it.done });
      return;
    }
    var snzBtn = t.closest('[data-smba-snooze]');
    if (snzBtn) {
      e.preventDefault();
      var sid = snzBtn.getAttribute('data-smba-snooze');
      var sit = findItem(sid);
      if (!sit) return;
      patchItem(sid, { snooze_until: sit.snooze_until ? null : snoozeUntilIso() });
      return;
    }
    if (t.closest('[data-smba-test]')) { e.preventDefault(); runTestNotice(); return; }
    if (t.closest('[data-smba-testclear]')) { e.preventDefault(); clearTest(); return; }
    if (t.closest('[data-smba-token-issue]')) { e.preventDefault(); issueToken(); return; }
    var copyBtn = t.closest('[data-smba-copy]');
    if (copyBtn) {
      e.preventDefault();
      var ck = copyBtn.getAttribute('data-smba-copy');
      if (ck === 'url') copyText((activeData() && activeData().webhook && activeData().webhook.url) || (S.apiBase + '/v1/kamf/smb-admin/notice-webhook'), '주소를 복사했어요.');
      else if (ck === 'token' && S.token) copyText(S.token, '내 연결 열쇠를 복사했어요.');
      return;
    }
    var rowBtn = t.closest('[data-smba-rowtoggle]');
    if (rowBtn) {
      e.preventDefault();
      var rid = rowBtn.getAttribute('data-smba-rowtoggle');
      if (S.open[rid]) delete S.open[rid]; else S.open[rid] = true;
      paint(); return;
    }
    var saveBtn = t.closest('[data-smba-datesave]');
    if (saveBtn) {
      e.preventDefault();
      var did = saveBtn.getAttribute('data-smba-datesave');
      var inp = document.querySelector('[data-smba-dateinput="' + did + '"]');
      var val = inp ? String(inp.value || '') : '';
      patchItem(did, { due_date: val || null });
      return;
    }
    if (t.closest('[data-smba-mic]')) {
      e.preventDefault();
      startVoice(); return;
    }
    if (t.closest('[data-smba-photo]')) {
      e.preventDefault();
      toast('사진 자동 읽기는 아직 준비 중이에요 — 고지서에 적힌 날짜를 한 줄로 적어 주세요.');
      return;
    }
  }

  function onSubmit(e) {
    var f = e.target && e.target.closest ? e.target.closest('#smbaQuickForm') : null;
    if (!f) return;
    e.preventDefault();
    submitQuick();
  }

  function startVoice() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('말로 입력은 이 브라우저에서 안 돼요 — 한 줄로 적어 주세요.'); return; }
    try {
      var rec = new SR();
      rec.lang = 'ko-KR'; rec.interimResults = false; rec.maxAlternatives = 1;
      rec.onresult = function (ev) {
        try {
          var txt = ev.results[0][0].transcript || '';
          var inp = document.getElementById('smbaQuickInput');
          if (inp) { inp.value = txt; S.quickText = txt; inp.focus(); }
          toast('들었어요: ' + txt.slice(0, 40) + ' — 맞으면 [↑]를 눌러 주세요.');
        } catch (err) {}
      };
      rec.onerror = function () { toast('잘 안 들렸어요 — 한 줄로 적어 주세요.'); };
      rec.start();
      toast('무엇을 알려 주실지 말씀해 주세요…');
    } catch (err) { toast('말로 입력을 켜지 못했어요 — 한 줄로 적어 주세요.'); }
  }

  function bind(host) {
    host.addEventListener('click', onClick);
    host.addEventListener('submit', onSubmit);
    host.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'smbaQuickInput') S.quickText = e.target.value;
    });
    host.addEventListener('toggle', function (e) {
      if (e.target && e.target.id === 'smbaAdv') S.advOpen = !!e.target.open;
    }, true);
  }

  function render(opts) {
    opts = opts || {};
    if (!opts.host) return;
    var hostChanged = S.host !== opts.host;
    S.host = opts.host;
    S.storeKey = String(opts.storeKey || '');
    S.storeName = String(opts.storeName || '');
    S.lang = opts.lang || 'ko';
    S.apiBase = String(opts.apiBase || 'https://api.aidodo.kr').replace(/\/+$/, '');
    if (hostChanged) {
      S.role = 'internal'; S.setupOpen = false; S.guideOpen = false; S.allOpen = false; S.open = {};
      S.token = ''; S.tokenHint = ''; S.quickText = ''; S.quickMsg = ''; S.advOpen = false;
      S.host.dataset.smbaBound = '';
    }
    if (S.host.dataset.smbaBound !== '1') { bind(S.host); S.host.dataset.smbaBound = '1'; }
    ensureToast();
    S.data = null; S.error = ''; S.errorStatus = 0;
    load();
  }

  window.KAMF_SMB_ADMIN = { render: render, refresh: load, _state: S };
})();

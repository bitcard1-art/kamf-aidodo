/* ============================================================
   kamf.aidodo.kr — 공공데이터 보강 오버레이(data/enrich/{시군구}.json, v2) 로더·해석기
   - v2: 열(배열)·사전(index) 압축. 시군구당 1파일, 매장 상세를 열 때만 지연 로드(lazy)한다.
   - 원천: 소상공인시장진흥공단 상가(상권)정보 20260930 (전국 2,753,778곳 100% 매칭)
           + 행정안전부 지방행정 인허가(localdata) 전국 255개 시군구 매칭 981,182곳 · 전화 446,175곳 (강남구 13,249곳은 1단계 파일럿 값 유지)
           ld = {phone, status, dstatus, lic, area, uptae, zip} (방 index 키)
   - 행 순서는 data/regions/{시군구}.json 의 items 와 1:1 (같은 index).
   - 파일이 없거나 값이 비면 null/빈 문자열을 돌려주고, 화면에서는 조용히 생략한다.
   ============================================================ */
(function () {
  'use strict';
  var cache = {};   // code -> { promise, data }

  function load(code) {
    code = String(code || '');
    if (!/^\d{5}$/.test(code)) return Promise.reject(new Error('bad code'));
    if (cache[code]) return cache[code].promise;
    var rec = { promise: null, data: null };
    rec.promise = fetch('/data/enrich/' + code + '.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('enrich ' + r.status); return r.json(); })
      .then(function (j) { rec.data = j; return j; })
      .catch(function (e) { delete cache[code]; throw e; });
    cache[code] = rec;
    return rec.promise;
  }

  function pad(x, n) {
    var s = String(x == null ? 0 : x);
    while (s.length < n) s = '0' + s;
    return s;
  }

  /* v2 파일에서 i번째 행을 펼쳐 돌려준다. 범위 밖·잘못된 파일이면 null. */
  function row(e, i) {
    if (!e || e.v !== 2 || !e.c || i == null) return null;
    var n = Math.floor(Number(i));
    if (!(n >= 0) || n >= e.n) return null;
    var f = e.f, c = e.c;
    var pi = c.par[n];
    if (!(pi >= 0)) return null;   /* 원천 상가정보에 없는 행(예: 익산 디자인웍스) — 표시할 공개 상가정보 없음 */
    var par = e.p[pi] || [0, 0, 0, 0, 0];
    var pl = f.place[par[0]] || '';
    var bjd = f.bjd[par[1]] || '';
    var gubun = par[2] | 0, bon = par[3] | 0, bu = par[4] | 0;
    var jibun, pnu;
    if (gubun === 0) {
      jibun = pl;
      pnu = par[5] || '';
    } else if (bon) {
      jibun = (e.sido + ' ' + e.sigungu + ' ' + pl + ' ' + bon + (bu ? '-' + bu : '')).replace(/\s+/g, ' ').trim();
      pnu = bjd + gubun + pad(bon, 4) + pad(bu, 4);
    } else {
      jibun = (e.sido + ' ' + e.sigungu + ' ' + pl).replace(/\s+/g, ' ').trim();
      pnu = bjd + gubun + '0000';
    }
    var ks = f.ksic[c.ksic[n]] || ['', ''];
    var bs = c.bs[n] | 0;
    var bmgmt = '';
    if (bs) {
      var bp = c.bp[n];
      bmgmt = (bp > 0 ? (f.bm[bp] || pnu) : pnu) + pad(bs, 6);
    }
    var ld = null;
    if (e.ld) {
      var lv = e.ld[String(n)];
      if (lv) {
        var lf = e.ldf || [];
        ld = {};
        for (var k = 0; k < lf.length; k++) ld[lf[k]] = lv[k] || '';
      }
    }
    return {
      zip: f.zip[c.zip[n]] || '',
      jibun: jibun,
      dong: f.dong[c.dong[n]] || '',
      ksicCode: ks[0] || '',
      ksicName: ks[1] || '',
      bname: f.bname[c.bn[n]] || '',
      road: f.road[c.rd[n]] || '',
      pnu: pnu,
      bmgmt: bmgmt,
      ld: ld
    };
  }

  window.KAMF_ENRICH = {
    load: load,
    row: row,
    cached: function (code) { return (cache[code] && cache[code].data) || null; }
  };
})();

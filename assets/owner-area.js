/* ============================================================
   kamf.aidodo.kr — 사장님 「주변 상권 비교」 (4번째 전용 화면, #view-area)
   ------------------------------------------------------------
   · 기준 상권(내 동네) + 비교 상권 1~2곳을 같은 기준으로 나란히 비교
   · 선택 범위: 국내 256개 시·군·구(3,941개 행정동) · 해외 95개 도시(상권/구)
   · 매장 수·업종 구성 = data/regions/*.json · data/<도시>-merchants.json 실측 집계
     (window.KAMF_IKSAN.load(code) 로 탑재된 원본을 그대로 읽는다)
   · KAMF 추천 점수·구글/네이버/카카오 평점·리뷰 = /v1/kamf/places-batch-score 실시간 응답만 사용
   · 유동인구·매출 추정치는 만들지 않는다 — 소상공인365 안내로 대체
   ============================================================ */
(function () {
  'use strict';

  var ORDER = ['ko', 'en', 'vi', 'ja', 'zh'];
  function curLang() {
    var l = document.documentElement.lang || 'ko';
    if (l === 'zh-Hant' || l === 'zh-hant') return 'zh';
    var i = ORDER.indexOf(l.split('-')[0]);
    return i >= 0 ? l.split('-')[0] : 'ko';
  }
  function LT(ko, en, vi, ja, zh) {
    var a = [ko, en, vi, ja, zh];
    var i = ORDER.indexOf(curLang());
    return (i >= 0 && a[i] != null) ? a[i] : ko;
  }
  function T(a) {
    if (!a) return '';
    var i = ORDER.indexOf(curLang());
    return (i >= 0 && a[i] != null) ? a[i] : (a[0] || '');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function nf(n) { return String(n == null ? 0 : n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function subName(n) { return n || LT('미분류', 'uncategorized', 'chưa phân loại', '未分類', '未分類'); }
  function pct(n, d) { return d ? (Math.round(n / d * 1000) / 10).toFixed(1) + '%' : '—'; }
  function one(n) { return String(Math.round(n * 10) / 10); }
  function q(n) { return nf(Math.round(n)); }

  var API = String(window.AIDODO_API_BASE || 'https://api.aidodo.kr').replace(/\/+$/, '') + '/v1/kamf/places-batch-score';
  /* 기본 상권 = 서울 중구(서울시청). 매장이 정해지기 전까지는 서울시청을 기준점으로 쓴다. */
  var HOME = '11140';
  var DEFAULTS = ['11140', '11680', '26350'];
  var REP_N = 3;                            /* 상권별 실시간 조회 대표 매장 수 */
  var STORE = { lat: 37.5665, lng: 126.9780 };  /* 서울시청 — 매장 미지정 시 기준점 */

  var oa = {
    codes: DEFAULTS.slice(),
    catM: '한식',
    dongs: {},
    items: {},
    loading: {},
    cols: [],
    res: {},
    maps: [],
    mapBy: {},
    markers: {},
    seq: 0,
    batchSeq: 0,
    batchState: 'idle'
  };

  /* ---------------- 상권 이름·목록 ---------------- */
  function nation() {
    var ik = window.KAMF_IKSAN;
    try { return (ik && ik.nation) ? ik.nation() : null; } catch (e) { return null; }
  }
  function meta(code) {
    var li = ORDER.indexOf(curLang());
    var m = nation();
    if (m && m.sido) {
      for (var i = 0; i < m.sido.length; i++) {
        var sd = m.sido[i], sgs = sd.sigungu || [];
        for (var j = 0; j < sgs.length; j++) {
          if (sgs[j].code === code) {
            var sg = sgs[j];
            return {
              code: code, ext: false, count: sg.count, center: sg.center,
              name: (sd.name === sg.name) ? sd.name : sd.name + ' ' + sg.name,
              short: sg.name, sido: sd.name
            };
          }
        }
      }
    }
    var I = window.KAMF_INTL;
    if (I && I.cities && I.cities[code]) {
      var c = I.cities[code];
      var g = null;
      (I.groups || []).forEach(function (x) { if (x.key === c.group) g = x; });
      var city = (c.short && (c.short[li] || c.short[0])) || (c.name && c.name[0]) || code;
      var sido = g ? T(g.label) : ((c.sido && (c.sido[li] || c.sido[0])) || '');
      return { code: code, ext: true, count: c.count, center: c.center, name: (sido + ' ' + city).trim(), short: city, sido: sido };
    }
    return { code: code, ext: false, count: 0, center: null, name: code, short: code, sido: '' };
  }

  function optionsHTML(sel) {
    var m = nation(), I = window.KAMF_INTL, out = '', found = false;
    if (m && m.sido) {
      m.sido.forEach(function (sd) {
        out += '<optgroup label="' + esc(sd.name) + '">';
        (sd.sigungu || []).forEach(function (sg) {
          var on = sg.code === sel;
          if (on) found = true;
          out += '<option value="' + esc(sg.code) + '"' + (on ? ' selected' : '') + '>' +
            esc(sg.name) + ' · ' + nf(sg.count) + '</option>';
        });
        out += '</optgroup>';
      });
    }
    if (I && I.cities) {
      (I.groups || []).forEach(function (g) {
        out += '<optgroup label="' + esc(T(g.label)) + '">';
        (g.codes || []).forEach(function (code) {
          var c = I.cities[code];
          if (!c) return;
          var on = code === sel;
          if (on) found = true;
          out += '<option value="' + esc(code) + '"' + (on ? ' selected' : '') + '>' +
            esc(T(c.short || c.name)) + ' · ' + nf(c.count) + '</option>';
        });
        out += '</optgroup>';
      });
    }
    if (sel && !found) out = '<option value="' + esc(sel) + '" selected>' + esc(sel) + '</option>' + out;
    return out;
  }

  /* ---------------- 데이터 로드·집계 ---------------- */
  function load(code) {
    if (oa.items[code]) return Promise.resolve(oa.items[code]);
    if (oa.loading[code]) return oa.loading[code];
    var ik = window.KAMF_IKSAN;
    if (!ik) return Promise.resolve(null);
    var ready = ik.ensureNation ? ik.ensureNation() : Promise.resolve();
    oa.loading[code] = ready.then(function () {
      return ik.load(code);
    }).then(function (items) {
      delete oa.loading[code];
      oa.items[code] = (items && items.length) ? items : null;
      return oa.items[code];
    }).catch(function () {
      delete oa.loading[code];
      oa.items[code] = null;
      return null;
    });
    return oa.loading[code];
  }

  function hav(a, b, c, d) {
    var R = 6371000;
    var p1 = a * Math.PI / 180, p2 = c * Math.PI / 180;
    var dp = (c - a) * Math.PI / 180, dl = (d - b) * Math.PI / 180;
    var x = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }

  function ownerDong(items) {
    var best = null, bd = 401;
    for (var i = 0; i < items.length; i++) {
      var d = hav(STORE.lat, STORE.lng, items[i].lat, items[i].lng);
      if (d < bd) { bd = d; best = items[i]; }
    }
    return best ? best.dong : '';
  }

  function centroid(items, dong) {
    var la = 0, ln = 0, n = 0;
    for (var i = 0; i < items.length; i++) {
      if (items[i].dong !== dong) continue;
      la += items[i].lat; ln += items[i].lng; n++;
    }
    return n ? { lat: la / n, lng: ln / n } : null;
  }

  function dongLabelOf(items, dong) {
    if (!dong) return '';
    for (var i = 0; i < items.length; i++) {
      if (items[i].dong === dong) return items[i].dongKo ? dong + ' (' + items[i].dongKo + ')' : dong;
    }
    return dong;
  }

  function catList(items) {
    var m = {};
    for (var i = 0; i < items.length; i++) {
      var k = items[i].catM;
      if (k) m[k] = (m[k] || 0) + 1;
    }
    return Object.keys(m).sort(function (a, b) { return m[b] - m[a]; })
      .map(function (k) { return { name: k, count: m[k] }; });
  }

  /* 한 상권 계산 — 1차: 동·업종 분포, 2차: 기준점 반경 500m/1km */
  function computeCol(i) {
    var code = oa.codes[i];
    var items = oa.items[code] || [];
    var catM = oa.catM;
    var mt = meta(code);
    var dongCount = {}, sub = {}, cat = 0, ai = 0;
    for (var k = 0; k < items.length; k++) {
      var it = items[k];
      dongCount[it.dong] = (dongCount[it.dong] || 0) + 1;
      if (it.catM === catM) {
        cat++;
        var s = it.catS || '';
        sub[s] = (sub[s] || 0) + 1;
      }
      if (it.ai) ai++;
    }
    var dongs = Object.keys(dongCount).sort(function (a, b) { return dongCount[b] - dongCount[a]; });
    var ownD = i === 0 ? ownerDong(items) : '';
    var dong = (oa.dongs[i] && dongCount[oa.dongs[i]]) ? oa.dongs[i] : (ownD || dongs[0] || '');
    oa.dongs[i] = dong;
    var own = i === 0 && !!ownD && dong === ownD;
    var ref = own ? { lat: STORE.lat, lng: STORE.lng } : (centroid(items, dong) || {
      lat: (mt.center && mt.center[0]) || 0, lng: (mt.center && mt.center[1]) || 0
    });

    var r500 = 0, s500 = 0, r1000 = 0, s1000 = 0, dongTotal = 0, dongCat = 0, ai500 = 0;
    var near = [];
    for (var j = 0; j < items.length; j++) {
      var x = items[j];
      if (x.dong === dong) { dongTotal++; if (x.catM === catM) dongCat++; }
      var d = hav(ref.lat, ref.lng, x.lat, x.lng);
      if (d <= 500) { r500++; if (x.ai) ai500++; }
      if (d <= 1000) r1000++;
      if (d <= 1000 && x.catM === catM) {
        if (d <= 500) s500++;
        s1000++;
        near.push({ id: x.id, name: x.name, catS: x.catS || '', dong: x.dong, addr: x.addr || '', lat: x.lat, lng: x.lng, d: d });
      }
    }
    near.sort(function (a, b) { return a.d - b.d; });
    var subs = Object.keys(sub).map(function (n2) { return { name: n2, n: sub[n2] }; })
      .sort(function (a, b) { return b.n - a.n; });

    var reps = near.filter(function (n2) { return n2.d <= 500; }).slice(0, REP_N);
    if (reps.length < REP_N) {
      var add = near.filter(function (n2) { return n2.d > 500; });
      for (var q2 = 0; q2 < add.length && reps.length < REP_N; q2++) reps.push(add[q2]);
    }
    return {
      i: i, code: code, meta: mt, catM: catM, total: items.length, cat: cat, sub: subs,
      ai: ai, dong: dong, dongLabel: dongLabelOf(items, dong), dongs: dongs, dongCount: dongCount,
      dongTotal: dongTotal, dongCat: dongCat, own: own, ref: ref,
      r500: r500, s500: s500, r1000: r1000, s1000: s1000, ai500: ai500,
      near: near.slice(0, 6), nearMap: near.slice(0, 40), reps: reps
    };
  }

  /* ---------------- 실시간 점수 조회 ---------------- */
  function colAvg(c) {
    var ks = [], rs = [], n = 0, rev = 0;
    c.reps.forEach(function (r) {
      var x = oa.res[c.code + ':' + r.id];
      if (!x) return;
      n++;
      if (x.kamf_score != null && isFinite(Number(x.kamf_score))) ks.push(Number(x.kamf_score));
      var p = x.platforms || {};
      ['google', 'naver', 'kakao'].forEach(function (k) {
        var z = p[k];
        if (!z || z.status !== 'ok' || z.rating == null || !isFinite(Number(z.rating))) return;
        var scale = (z.ratingScale != null && isFinite(Number(z.ratingScale)) && Number(z.ratingScale) > 0) ? Number(z.ratingScale) : 5;
        var v = Number(z.rating) * 5 / scale;
        if (v > 5) v = 5;
        if (v > 0) rs.push(v);
      });
      ['google', 'naver', 'kakao'].forEach(function (k) {
        var z = p[k];
        if (!z) return;
        if (typeof z.reviewCount === 'number' && z.reviewCount > 0) rev += z.reviewCount;
        else if (z.reviewCounts) {
          if (typeof z.reviewCounts.visitor === 'number' && z.reviewCounts.visitor > 0) rev += z.reviewCounts.visitor;
          if (typeof z.reviewCounts.blog === 'number' && z.reviewCounts.blog > 0) rev += z.reviewCounts.blog;
        }
      });
    });
    function mean(a) { var s = 0; a.forEach(function (v) { s += v; }); return a.length ? s / a.length : null; }
    return { n: n, kamf: mean(ks), rating: mean(rs), reviews: rev, kCount: ks.length, rCount: rs.length };
  }

  function runBatch() {
    var key = oa.cols.map(function (c) { return c.code + '|' + c.catM + '|' + c.dong; }).join('~');
    if (oa.batchKey === key && oa.batchAt && (Date.now() - oa.batchAt) < 600000 && oa.batchState === 'done') {
      paintScores();
      return;
    }
    var places = [];
    oa.cols.forEach(function (c) {
      c.reps.forEach(function (r) {
        places.push({
          key: c.code + ':' + r.id, name: r.name, address: r.addr || '',
          dong: r.dong || '', sigunguCode: c.code,
          category: r.catS || c.catM, x: r.lng, y: r.lat
        });
      });
    });
    if (!places.length) { oa.batchState = 'empty'; paintScores(); return; }
    var seq = ++oa.batchSeq;
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) {} } }, 30000);
    oa.batchState = 'busy';
    paintScores();
    fetch(API, {
      method: 'POST', mode: 'cors', cache: 'no-store',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ places: places.slice(0, 12), lang: curLang() }),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (!r.ok) { var e = new Error('http_' + r.status); e.status = r.status; throw e; }
      return r.json();
    }).then(function (json) {
      clearTimeout(timer);
      if (seq !== oa.batchSeq) return;
      if (!json || json.ok !== true || !json.results) throw new Error('api');
      json.results.forEach(function (r) {
        var k = r.inputKey || r.key;
        if (k) oa.res[k] = r;
      });
      oa.batchState = 'done';
      oa.batchKey = key;
      oa.batchAt = Date.now();
      paintScores();
      paintMatrix();
      paintSummary();
    }).catch(function () {
      clearTimeout(timer);
      if (seq !== oa.batchSeq) return;
      oa.batchState = 'err';
      paintScores();
    });
  }

  function platCell(p) {
    var un = '<span class="oa-na">' + esc(LT('미확인', 'n/a', 'chưa rõ', '未確認', '未確認')) + '</span>';
    if (!p) return un;
    var rc = 0;
    if (typeof p.reviewCount === 'number' && p.reviewCount > 0) rc = p.reviewCount;
    else if (p.reviewCounts) {
      if (typeof p.reviewCounts.visitor === 'number' && p.reviewCounts.visitor > 0) rc += p.reviewCounts.visitor;
      if (typeof p.reviewCounts.blog === 'number' && p.reviewCounts.blog > 0) rc += p.reviewCounts.blog;
    }
    if (p.rating == null || !isFinite(Number(p.rating))) {
      if (rc) return '<span class="oa-na">' + LT('리뷰 ' + nf(rc) + ' · 별점 미표시', 'reviews ' + nf(rc) + ' · no star', 'đánh giá ' + nf(rc) + ' · không sao', '口コミ' + nf(rc) + ' · 星なし', '評論 ' + nf(rc) + ' · 無星等') + '</span>';
      return un;
    }
    var scale = (p.ratingScale != null && isFinite(Number(p.ratingScale)) && Number(p.ratingScale) > 0) ? Number(p.ratingScale) : 5;
    var v = Number(p.rating) * 5 / scale;
    if (v > 5) v = 5;
    return '<b class="oa-star">★ ' + (Math.round(v * 10) / 10).toFixed(1) + '</b>' + (rc ? '<small>' + nf(rc) + '</small>' : '');
  }

  function paintScores() {
    if (!document.querySelector('#oaBody')) return;
    var rows = document.querySelectorAll('[data-oa-rep]');
    Array.prototype.forEach.call(rows, function (tr) {
      var k = tr.getAttribute('data-oa-rep');
      var r = oa.res[k];
      var busy = LT('조회 중…', 'reading…', 'đang đọc…', '取得中…', '讀取中…');
      var un = '<span class="oa-na">' + esc(LT('미확인', 'n/a', 'chưa rõ', '未確認', '未確認')) + '</span>';
      var sCell = tr.querySelector('[data-oa-s]');
      var gCell = tr.querySelector('[data-oa-g]');
      var nCell = tr.querySelector('[data-oa-n]');
      var kCell = tr.querySelector('[data-oa-k]');
      if (!r) {
        var v = (oa.batchState === 'busy') ? busy : un;
        if (sCell) sCell.innerHTML = v;
        [gCell, nCell, kCell].forEach(function (c) { if (c) c.innerHTML = v; });
        return;
      }
      var p = r.platforms || {};
      if (sCell) {
        sCell.innerHTML = (r.kamf_score != null && isFinite(Number(r.kamf_score)))
          ? '<b class="oa-score">' + one(Number(r.kamf_score)) + '</b>'
          : un;
      }
      if (gCell) gCell.innerHTML = platCell(p.google);
      if (nCell) nCell.innerHTML = platCell(p.naver);
      if (kCell) kCell.innerHTML = platCell(p.kakao);
    });
    var note = document.getElementById('oaBatchNote');
    if (note) {
      var msg = '';
      if (oa.batchState === 'busy') msg = LT('3사 평점·리뷰를 실시간으로 읽는 중입니다…', 'Reading Google, Naver and Kakao live…', 'Đang đọc trực tiếp Google · Naver · Kakao…', 'Google・Naver・Kakaoをリアルタイムで読み込み中…', '正在即時讀取 Google、Naver、Kakao…');
      else if (oa.batchState === 'err') msg = LT('실시간 조회에 실패했습니다 — 값은 「미확인」으로 둡니다.', 'The live check failed — values stay as “n/a”.', 'Truy vấn trực tiếp thất bại — giữ “chưa rõ”.', 'リアルタイム取得に失敗 — 「未確認」のままにします。', '即時查詢失敗 — 值保留為「未確認」。');
      else if (oa.batchState === 'done') msg = LT('실시간 조회 완료 · 확인되지 않은 값은 만들지 않습니다.', 'Live check done · nothing unconfirmed is invented.', 'Đã tra cứu · không tạo giá trị chưa xác nhận.', '取得完了 · 未確認の値は作りません。', '已完成查詢 · 不編造未確認的值。');
      note.textContent = msg;
      note.hidden = !msg;
    }
  }

  /* ---------------- 렌더 ---------------- */
  function destroy() {
    oa.maps.forEach(function (m) { try { m.remove(); } catch (e) {} });
    oa.maps = [];
    oa.mapBy = {};
    oa.markers = {};
  }

  function loadingHTML(codes) {
    return '<div class="oa-loadingpanel">' +
      '<span class="ik-spin" aria-hidden="true"></span>' +
      '<p>' + esc(LT('상권 데이터를 불러오고 있습니다 — 탑재된 시·군·구·도시 파일을 그대로 읽습니다…',
        'Loading market data — reading the loaded district and city files…',
        'Đang tải dữ liệu khu vực — đọc nguyên các tệp quận/huyện và thành phố…',
        '商圏データを読み込み中 — 搭載した市区郡・都市ファイルをそのまま読みます…',
        '正在載入商圈資料 — 直接讀取已搭載的市郡區與城市檔案…')) + '</p>' +
      '<ul>' + codes.map(function (c) {
        return '<li data-oa-wait="' + esc(c) + '">' + esc(meta(c).name) + '</li>';
      }).join('') + '</ul></div>';
  }

  function barHTML(cats) {
    return '<div class="oa-bar">' +
      '<label class="ow-f oa-catf"><span>' + esc(LT('업종(중분류)', 'Category (mid-level)', 'Ngành (nhóm vừa)', '業種（中分類）', '業別（中類）')) + '</span>' +
      '<select id="oaCat">' + cats.map(function (c) {
        return '<option value="' + esc(c.name) + '"' + (c.name === oa.catM ? ' selected' : '') + '>' + esc(c.name) + ' · ' + nf(c.count) + '</option>';
      }).join('') + '</select></label>' +
      '<p class="oa-bar-n">' + esc(LT('업종을 바꾸면 세 상권을 그 업종으로 다시 셉니다. 매장 수·비중은 기준 상권에 실제로 있는 중분류만 고를 수 있습니다.',
        'Changing the category recounts all three markets for it. Only mid-level categories that actually exist in the base market can be chosen.',
        'Đổi ngành sẽ đếm lại cả ba khu theo ngành đó. Chỉ chọn được nhóm vừa thực có ở khu gốc.',
        '業種を変えると3商圏をその業種で数え直します。基準商圏に実在する中分類だけ選べます。',
        '變更業別會以該業別重新計算三個商圈。僅能選擇基準商圈實際存在的中類。')) + '</p>' +
      (oa.codes[2] ? '' : '<button type="button" class="oa-addbtn" data-oa-add="1">＋ ' + esc(LT('비교 상권 추가', 'Add a market', 'Thêm khu so sánh', '比較商圏を追加', '新增比較商圈')) + '</button>') +
      '</div>';
  }

  function colHTML(c) {
    var catM = oa.catM;
    var badge = c.i === 0
      ? LT('기준 상권', 'Base market', 'Khu gốc', '基準商圏', '基準商圈')
      : LT('비교 상권 ' + c.i, 'Compare ' + c.i, 'So sánh ' + c.i, '比較商圏' + c.i, '比較商圈 ' + c.i);
    var refNote = c.own
      ? LT('기준점: 내 매장 위치(' + c.meta.short + ' ' + c.dong + ') — 이 점에서 반경 500m·1km를 셉니다.',
        'Reference: my store (' + c.dong + ', ' + c.meta.short + ') — 500 m and 1 km are counted from here.',
        'Mốc: vị trí quán tôi (' + c.meta.short + ' ' + c.dong + ') — đếm 500 m và 1 km từ đây.',
        '基準点：自店の位置（' + c.meta.short + ' ' + c.dong + '）— ここから半径500m・1kmを数えます。',
        '基準點：我的店家位置（' + c.meta.short + ' ' + c.dong + '）— 以此點計算半徑 500 公尺、1 公里。')
      : LT('기준점: ' + c.dongLabel + ' 중심(매장 좌표 평균) — 이 점에서 반경 500m·1km를 셉니다.',
        'Reference: centre of ' + c.dongLabel + ' (mean of store coordinates) — counted from here.',
        'Mốc: tâm ' + c.dongLabel + ' (trung bình toạ độ quán) — đếm từ đây.',
        '基準点：' + c.dongLabel + ' の中心（店舗座標の平均）— ここから数えます。',
        '基準點：' + c.dongLabel + ' 中心（店家座標平均）— 以此點計算。');

    var dongOpts = '<option value="">' + esc(LT('행정동 선택', 'Neighbourhood', 'Chọn phường', '行政区を選ぶ', '選擇行政區')) + '</option>' +
      c.dongs.map(function (d) {
        return '<option value="' + esc(d) + '"' + (d === c.dong ? ' selected' : '') + '>' +
          esc(dongLabelOf(oa.items[c.code] || [], d)) + ' · ' + nf(c.dongCount[d]) + '</option>';
      }).join('');

    var subMax = c.sub.length ? c.sub[0].n : 1;
    var bars = c.sub.slice(0, 5).map(function (s) {
      return '<div class="oa-bar-row"><span>' + esc(subName(s.name)) + '</span>' +
        '<i style="width:' + Math.max(3, Math.round(s.n / subMax * 100)) + '%"></i><b>' + nf(s.n) + '</b></div>';
    }).join('');

    var nearHTML = c.near.length
      ? '<ul class="oa-near">' + c.near.map(function (n) {
        return '<li><button type="button" data-oa-focus="' + c.i + ':' + esc(n.id) + '">' +
          '<b>' + esc(n.name) + '</b><span>' + q(n.d) + 'm · ' + esc(n.catS || catM) + '</span></button></li>';
      }).join('') + '</ul>'
      : '<p class="ow-note">' + esc(LT('반경 1km에 같은 업종 매장이 없습니다.', 'No same-category shop within 1 km.', 'Không có quán cùng ngành trong 1 km.', '半径1kmに同業種の店舗はありません。', '半徑 1 公里內沒有同業別店家。')) + '</p>';

    var repHTML = c.reps.length
      ? '<div class="rv-table-wrap"><table class="rv-table oa-rep"><thead><tr>' +
        '<th>' + esc(LT('매장', 'Store', 'Quán', '店舗', '店家')) + '</th><th>KAMF</th><th>Google</th><th>NAVER</th><th>Kakao</th>' +
        '</tr></thead><tbody>' + c.reps.map(function (r) {
          return '<tr data-oa-rep="' + esc(c.code + ':' + r.id) + '">' +
            '<td class="oa-rep-n"><b>' + esc(r.name) + '</b><small>' + q(r.d) + 'm</small></td>' +
            '<td data-oa-s>—</td><td data-oa-g>—</td><td data-oa-n>—</td><td data-oa-k>—</td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<p class="ow-note">' + esc(LT('이 업종에 대표 매장이 없어 실시간 조회를 하지 않습니다.', 'No representative store for this category, so nothing is queried.', 'Không có quán đại diện cho ngành này nên không tra cứu.', 'この業種に代表店がなく、リアルタイム取得はしません。', '此業別沒有代表店家，因此不進行即時查詢。')) + '</p>';

    return '<article class="ow-card oa-col" data-oa-col="' + c.i + '">' +
      '<div class="oa-col-h">' +
        '<span class="oa-badge' + (c.i === 0 ? ' base' : '') + '">' + esc(badge) + '</span>' +
        (c.i === 2 ? '<button type="button" class="oa-x" data-oa-rm="2" aria-label="' + esc(LT('비교 상권 2 빼기', 'Remove compare market 2', 'Bỏ khu so sánh 2', '比較商圏2を外す', '移除比較商圈 2')) + '">✕</button>' : '') +
      '</div>' +
      '<select class="oa-reg" data-oa-reg="' + c.i + '" aria-label="' + esc(LT('상권 선택', 'Choose a market', 'Chọn khu vực', '商圏を選ぶ', '選擇商圈')) + '">' + optionsHTML(c.code) + '</select>' +
      '<select class="oa-dong" data-oa-dong="' + c.i + '" aria-label="' + esc(LT('행정동 선택', 'Choose a neighbourhood', 'Chọn phường', '行政区を選ぶ', '選擇行政區')) + '">' + dongOpts + '</select>' +
      '<p class="oa-ref">' + esc(refNote) + '</p>' +
      '<div class="oa-kpis">' +
        '<div class="oa-kpi"><span>' + esc(LT('총 매장', 'Stores', 'Tổng quán', '店舗数', '總店家')) + '</span><b>' + nf(c.total) + '</b><em>' + esc(c.meta.sido) + '</em></div>' +
        '<div class="oa-kpi"><span>' + esc(catM) + '</span><b>' + nf(c.cat) + '</b><em>' + pct(c.cat, c.total) + '</em></div>' +
        '<div class="oa-kpi"><span>AI ' + esc(LT('연동', 'linked', 'liên kết', '連携', '連結')) + '</span><b>' + nf(c.ai) + '</b><em>' + pct(c.ai, c.total) + '</em></div>' +
      '</div>' +
      '<div class="oa-r2">' +
        '<div><span>500m</span><b>' + nf(c.s500) + esc(LT('곳', '', ' quán', '店', ' 家')) + '</b><em>' + esc(LT('전체 ' + nf(c.r500) + '곳 중', 'of ' + nf(c.r500), 'trong ' + nf(c.r500), '全' + nf(c.r500) + '店中', '全部 ' + nf(c.r500) + ' 家中')) + '</em></div>' +
        '<div><span>1km</span><b>' + nf(c.s1000) + esc(LT('곳', '', ' quán', '店', ' 家')) + '</b><em>' + esc(LT('전체 ' + nf(c.r1000) + '곳 중', 'of ' + nf(c.r1000), 'trong ' + nf(c.r1000), '全' + nf(c.r1000) + '店中', '全部 ' + nf(c.r1000) + ' 家中')) + '</em></div>' +
      '</div>' +
      '<p class="oa-dongline">' + esc(LT('선택 행정동', 'Neighbourhood', 'Phường đã chọn', '選択行政区', '已選行政區')) + ' <b>' + esc(c.dongLabel || '—') + '</b> · ' + nf(c.dongTotal) + esc(LT('곳', '', ' quán', '店', ' 家')) + ' · ' + esc(catM) + ' ' + nf(c.dongCat) + esc(LT('곳', '', ' quán', '店', ' 家')) + '</p>' +
      '<h4 class="oa-h4">' + esc(LT('세부 업종 상위 5', 'Top sub-categories', 'Top 5 ngành nhỏ', '小分類 上位5', '細類前 5')) + '</h4>' +
      (bars || '<p class="ow-note">' + esc(LT('이 업종 매장이 없습니다.', 'No store in this category.', 'Không có quán ngành này.', 'この業種の店舗はありません。', '此業別沒有店家。')) + '</p>') +
      '<h4 class="oa-h4">' + esc(LT('반경 500m·1km 하이라이트', '500 m / 1 km highlight', 'Điểm nổi bật 500 m·1 km', '半径500m・1kmハイライト', '半徑 500 公尺、1 公里亮點')) + '</h4>' +
      '<div class="oa-map" id="oaMap' + c.i + '" role="application" aria-label="' + esc(LT('상권 지도', 'Market map', 'Bản đồ khu vực', '商圏マップ', '商圈地圖')) + '"></div>' +
      '<p class="oa-mapleg"><i class="r"></i>500m · <i class="g"></i>1km · <i class="p"></i>' + esc(LT('기준점', 'reference', 'mốc', '基準点', '基準點')) + '</p>' +
      '<h4 class="oa-h4">' + esc(LT('반경 1km 같은 업종 · 가까운 순', 'Same category within 1 km, nearest first', 'Cùng ngành trong 1 km, gần nhất', '半径1kmの同業種・近い順', '半徑 1 公里同業別 · 由近到遠')) + '</h4>' +
      nearHTML +
      '<h4 class="oa-h4">' + esc(LT('대표 매장 3곳 실시간 점수', 'Live score, 3 representative stores', 'Điểm trực tiếp 3 quán đại diện', '代表3店のリアルタイム評価', '代表 3 家即時分數')) + '</h4>' +
      '<p class="oa-batchnote" id="oaBatchNote" hidden></p>' +
      repHTML +
      '<p class="oa-rep-note">' + esc(LT('기준점에서 가까운 같은 업종 매장입니다. 확인되지 않은 값은 「미확인」으로 두고 숫자를 만들지 않습니다.',
        'Shops of the same category nearest the reference point. Anything unconfirmed stays “n/a”; no number is invented.',
        'Quán cùng ngành gần mốc nhất. Giá trị chưa xác nhận để “chưa rõ”, không tạo số.',
        '基準点に近い同業種の店舗です。確認できない値は「未確認」とし、数値を作りません。',
        '基準點附近同業別店家。未確認的值保留「未確認」，不編造數字。')) + '</p>' +
      '</article>';
  }

  function matrixInner() {
    var cols = oa.cols;
    if (!cols.length) return '';
    var head = '<tr><th>' + esc(LT('항목', 'Item', 'Mục', '項目', '項目')) + '</th>' +
      cols.map(function (c) { return '<th>' + esc(c.meta.short) + '</th>'; }).join('') + '</tr>';
    function row(label, fn) {
      return '<tr><td>' + label + '</td>' + cols.map(function (c, j) {
        return '<td>' + fn(c, colAvg(c), j) + '</td>';
      }).join('') + '</tr>';
    }
    var un = '<span class="oa-na">' + esc(LT('미확인', 'n/a', 'chưa rõ', '未確認', '未確認')) + '</span>';
    return '<div class="rv-table-wrap"><table class="rv-table oa-mtx"><thead>' + head + '</thead><tbody>' +
      row(esc(LT('총 매장', 'Total stores', 'Tổng quán', '店舗数', '總店家')), function (c) { return nf(c.total); }) +
      row(esc(oa.catM) + ' ' + esc(LT('매장', 'stores', 'quán', '店', '家')), function (c) {
        return nf(c.cat) + ' <em class="oa-pc">' + pct(c.cat, c.total) + '</em>';
      }) +
      row(esc(LT('선택 행정동', 'Neighbourhood', 'Phường', '選択行政区', '行政區')), function (c) {
        return nf(c.dongTotal) + ' <em class="oa-pc">' + esc(oa.catM) + ' ' + nf(c.dongCat) + '</em>';
      }) +
      row(esc(LT('500m 동종 / 전체', '500 m same / all', '500 m cùng ngành / tổng', '500m同業種 / 全体', '500 公尺同業 / 全部')), function (c) {
        return nf(c.s500) + ' / ' + nf(c.r500);
      }) +
      row(esc(LT('1km 동종 / 전체', '1 km same / all', '1 km cùng ngành / tổng', '1km同業種 / 全体', '1 公里同業 / 全部')), function (c) {
        return nf(c.s1000) + ' / ' + nf(c.r1000);
      }) +
      row('AI ' + esc(LT('연동', 'linked', 'liên kết', '連携', '連結')), function (c) {
        return nf(c.ai) + ' <em class="oa-pc">' + pct(c.ai, c.total) + '</em>';
      }) +
      row('KAMF ' + esc(LT('점수 평균', 'score avg', 'điểm TB', 'スコア平均', '分數平均')), function (c, a) {
        return a.kamf == null ? un : '<b class="oa-score">' + one(a.kamf) + '</b> <em class="oa-pc">' + a.kCount + esc(LT('곳', '', ' quán', '店', ' 家')) + '</em>';
      }) +
      row(esc(LT('평균 평점', 'Rating avg', 'Điểm sao TB', '平均評価', '平均評分')), function (c, a) {
        return a.rating == null ? un : '<b class="oa-star">★ ' + one(a.rating) + '</b> <em class="oa-pc">' + a.rCount + esc(LT('건', '', ' lượt', '件', ' 筆')) + '</em>';
      }) +
      '</tbody></table></div>';
  }

  function summaryInner() {
    var cols = oa.cols;
    if (!cols.length) return '';
    var base = cols[0];
    var out = [];

    out.push('<li><b>' + esc(LT('지역 전체 매장', 'Stores in the district', 'Tổng quán toàn khu', '地域全体の店舗', '區域全部店家')) + '</b><span>' +
      cols.map(function (c) { return esc(c.meta.short) + ' ' + nf(c.total); }).join(' · ') + '</span></li>');

    var topPct = cols.slice().sort(function (a, b) { return (b.cat / (b.total || 1)) - (a.cat / (a.total || 1)); })[0];
    out.push('<li><b>' + esc(oa.catM) + ' ' + esc(LT('비중', 'share', 'tỷ trọng', '比率', '比重')) + '</b><span>' +
      cols.map(function (c) { return esc(c.meta.short) + ' ' + pct(c.cat, c.total); }).join(' · ') + '</span>' +
      (topPct ? '<em>' + esc(LT('가장 높음', 'highest', 'cao nhất', '最も高い', '最高')) + ' · ' + esc(topPct.meta.short) + '</em>' : '') + '</li>');

    var dens = cols.slice().sort(function (a, b) { return b.s500 - a.s500; })[0];
    var ratio = base.s500 ? (dens.s500 / base.s500) : null;
    out.push('<li><b>' + esc(LT('반경 500m 같은 업종', 'Same category within 500 m', 'Cùng ngành trong 500 m', '半径500mの同業種', '半徑 500 公尺同業別')) + '</b><span>' +
      cols.map(function (c) { return esc(c.meta.short) + ' ' + nf(c.s500) + esc(LT('곳', '', ' quán', '店', ' 家')); }).join(' · ') + '</span>' +
      (dens && dens.s500 && ratio != null ? '<em>' + esc(LT('가장 조밀', 'most dense', 'dày nhất', '最も密集', '最密集')) + ' · ' + esc(dens.meta.short) + (dens.i === 0 ? '' : ' ×' + one(ratio)) + '</em>' : '') + '</li>');

    var topSub = cols.map(function (c) {
      return { c: c, s: c.sub[0] || null };
    });
    out.push('<li><b>' + esc(LT('세부 업종 1위', 'Top sub-category', 'Ngành nhỏ số 1', '小分類1位', '細類第一')) + '</b><span>' +
      topSub.map(function (x) {
        if (!x.s) return esc(x.c.meta.short) + ' —';
        return esc(x.c.meta.short) + ' ' + esc(subName(x.s.name)) +
          (x.s.name ? ' ' + pct(x.s.n, x.c.cat) : ' ' + nf(x.s.n) + esc(LT('곳', '', ' quán', '店', ' 家')));
      }).join(' · ') + '</span></li>');

    var aiTop = cols.slice().sort(function (a, b) { return (b.ai / (b.total || 1)) - (a.ai / (a.total || 1)); })[0];
    out.push('<li><b>AI ' + esc(LT('연동 비중', 'link share', 'tỷ lệ liên kết', '連携比率', '連結比重')) + '</b><span>' +
      cols.map(function (c) { return esc(c.meta.short) + ' ' + nf(c.ai) + esc(LT('곳', '', ' quán', '店', ' 家')) + ' · ' + pct(c.ai, c.total); }).join(' · ') + '</span>' +
      (aiTop && aiTop.ai > 0 ? '<em>' + esc(LT('가장 높음', 'highest', 'cao nhất', '最も高い', '最高')) + ' · ' + esc(aiTop.meta.short) + '</em>' : '') + '</li>');

    var avgs = cols.map(colAvg);
    var rated = cols.filter(function (c, j) { return avgs[j].rating != null; });
    if (rated.length) {
      out.push('<li><b>' + esc(LT('조회된 대표 매장 평균 평점', 'Rating avg of checked stores', 'Điểm TB của quán đã tra', '取得した代表店の平均評価', '已查詢代表店平均評分')) + '</b><span>' +
        cols.map(function (c, j) {
          return esc(c.meta.short) + ' ' + (avgs[j].rating == null ? LT('미확인', 'n/a', 'chưa rõ', '未確認', '未確認') : '★ ' + one(avgs[j].rating) + ' (' + avgs[j].rCount + ')');
        }).join(' · ') + '</span></li>');
    } else {
      out.push('<li><b>' + esc(LT('조회된 대표 매장 평균 평점', 'Rating avg of checked stores', 'Điểm TB của quán đã tra', '取得した代表店の平均評価', '已查詢代表店平均評分')) + '</b><span>' +
        esc(LT('실시간 조회에서 확인된 평점이 없어 점수 비교는 하지 않았습니다.', 'No rating could be confirmed live, so no score comparison is made.', 'Không xác nhận được điểm nào nên không so sánh điểm.', 'リアルタイム取得で確認できた評価がないため、スコア比較はしません。', '即時查詢未確認到評分，因此不做分數比較。')) + '</span></li>');
    }

    return '<ul class="oa-sums">' + out.join('') + '</ul>';
  }

  function notesHTML() {
    var m = nation();
    var kr = (m && m.total) ? nf(m.total) : '2,753,778';
    var I = window.KAMF_INTL;
    var ext = (I && I.total) ? nf(I.total) : '430,424';
    return '<article class="ow-card oa-notes">' +
      '<h3>' + esc(LT('수치의 출처와 한계', 'Where the numbers come from', 'Nguồn số liệu và giới hạn', '数値の出所と限界', '數字來源與限制')) + '</h3>' +
      '<ul>' +
      '<li>' + esc(LT('매장 수·업종 구성: 탑재된 상가(상권)정보 원본(국내 ' + kr + '곳 · 256개 시·군·구, 해외 ' + ext + '곳 · 95개 도시)을 이 화면에서 다시 센 값입니다. 행정동은 국내 3,941개입니다.',
        'Store counts and category mix are recounted here from the loaded shop register (Korea: ' + kr + ' shops in 256 districts; abroad: ' + ext + ' in 95 cities). Korea has 3,941 neighbourhoods.',
        'Số quán và cơ cấu ngành được đếm lại từ dữ liệu gốc (Hàn Quốc ' + kr + ' quán · 256 quận/huyện; nước ngoài ' + ext + ' · 95 thành phố). Hàn Quốc có 3.941 phường.',
        '店舗数・業種構成は搭載した商街情報の原本（韓国 ' + kr + '店・256市区郡、海外 ' + ext + '店・95都市）からこの画面で数え直した値です。韓国の行政区は3,941です。',
        '店家數與業別結構為在本畫面從已載入的商街資料原樣（韓國 ' + kr + ' 家 · 256 個市郡區、海外 ' + ext + ' 家 · 95 城市）重算的值。韓國行政區共 3,941 個。')) + '</li>' +
      '<li>' + esc(LT('KAMF 점수·3사 평점·리뷰: 대표 매장 3곳씩 /v1/kamf/places-batch-score로 실시간 조회한 응답만 표시합니다. 확인되지 않은 값은 숫자 없이 「미확인」입니다.',
        'KAMF score and Google/Naver/Kakao ratings: only the live response from /v1/kamf/places-batch-score for three representative stores per market. Anything unconfirmed stays “n/a” with no number.',
        'Điểm KAMF và điểm/đánh giá 3 nền tảng: chỉ hiển thị phản hồi trực tiếp từ /v1/kamf/places-batch-score cho 3 quán đại diện mỗi khu. Giá trị chưa xác nhận để “chưa rõ”.',
        'KAMFスコア・3サイトの評価・口コミ：各商圏3店を /v1/kamf/places-batch-score でリアルタイム取得した応答のみ表示します。未確認の値は数値なしで「未確認」です。',
        'KAMF 分數與三平台評分、評論：僅顯示每個商圈 3 家代表店透過 /v1/kamf/places-batch-score 即時查詢的回應。未確認的值不給數字，標示「未確認」。')) + '</li>' +
      '<li>' + esc(LT('유동인구·매출은 이 화면에서 추정하지 않습니다. 행정동·업종의 월평균 추정 매출과 유동인구는 소상공인365에서 직접 확인하실 수 있습니다.',
        'Foot traffic and sales are not estimated here. Monthly average estimated sales by district and category, and foot traffic, are on SBIZ 365.',
        'Lưu lượng khách và doanh thu không được ước tính ở đây. Doanh thu ước tính theo phường, ngành và lưu lượng khách có trên SBIZ 365.',
        '人流・売上はここでは推計しません。行政区・業種の月平均推計売上と人流はSBIZ365で確認できます。',
        '人流與營收不在此推估。行政區、業別的月平均推估營收與人流可在 SBIZ 365 確認。')) +
      ' <a href="https://bigdata.sbiz.or.kr/" target="_blank" rel="noopener">소상공인365 ↗</a></li>' +
      '<li>' + esc(LT('AI 연동 수는 KAMF에 실제로 연동된 매장 수입니다. 공공데이터만 있는 매장은 연동으로 세지 않습니다.',
        'The AI-linked count is stores actually linked to KAMF. Stores known only from the public dataset are not counted as linked.',
        'Số liên kết AI là số quán thực sự liên kết KAMF. Quán chỉ có trong dữ liệu công khai không tính là đã liên kết.',
        'AI連携数はKAMFに実際に連携された店舗数です。公共データのみの店舗は連携に数えません。',
        'AI 連結數為實際連結 KAMF 的店家數。僅有公共資料的店家不計入連結。')) + '</li>' +
      '</ul></article>';
  }

  function paint(host) {
    host = host || document.querySelector('#oaBody');
    if (!host) return;
    destroy();
    var base = oa.items[oa.codes[0]];
    if (!base) {
      host.innerHTML = '<p class="ow-note">' + esc(LT('상권 데이터를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
        'Could not load the market data. Please try again in a moment.',
        'Không tải được dữ liệu khu vực. Hãy thử lại sau.',
        '商圏データを読み込めませんでした。しばらくして再試行してください。',
        '無法載入商圈資料，請稍後再試。')) + '</p>';
      return;
    }
    var cats = catList(base);
    var hasCat = cats.some(function (c) { return c.name === oa.catM; });
    if (!hasCat && cats.length) oa.catM = cats[0].name;
    if (!cats.some(function (c) { return c.name === oa.catM; })) cats.unshift({ name: oa.catM, count: 0 });

    oa.cols = [];
    oa.codes.forEach(function (code, i) { if (code) oa.cols.push(computeCol(i)); });

    host.innerHTML = barHTML(cats) +
      '<div class="oa-grid">' + oa.cols.map(colHTML).join('') + '</div>' +
      '<article class="ow-card oa-mtx-card"><h3>' + esc(LT('같은 기준 한 표로 보기', 'One table, same basis', 'Một bảng, cùng tiêu chí', '同じ基準で一表に', '同一基準一表看')) + '</h3>' +
      '<div id="oaMatrix">' + matrixInner() + '</div></article>' +
      '<article class="ow-card oa-sum-card"><h3>' + esc(LT('AI 상권 비교 요약', 'Market comparison summary', 'Tóm tắt so sánh khu vực', '商圏比較サマリー', '商圈比較摘要')) + '</h3>' +
      '<p class="ow-sub">' + esc(LT('아래 문장은 실측 매장 수·업종 비중·평점 차이에서 바로 계산한 값만 씁니다. 추정·전망은 넣지 않습니다.',
        'Each line below uses only values calculated from measured store counts, category shares and rating differences. No estimates or forecasts.',
        'Mỗi dòng dưới đây chỉ dùng giá trị tính trực tiếp từ số quán, tỷ trọng ngành và chênh lệch điểm. Không có ước tính hay dự báo.',
        '以下の各行は実測の店舗数・業種比率・評価差から直接計算した値だけを使います。推計・見通しは入れません。',
        '以下每行只使用由實測店家數、業別比重與評分差異直接計算的值，不含推估或預測。')) + '</p>' +
      '<div id="oaSummary">' + summaryInner() + '</div></article>' +
      notesHTML();

    buildMaps();
    runBatch();
  }

  function paintMatrix() {
    var el = document.getElementById('oaMatrix');
    if (el) el.innerHTML = matrixInner();
  }
  function paintSummary() {
    var el = document.getElementById('oaSummary');
    if (el) el.innerHTML = summaryInner();
  }

  /* ---------------- 지도 (상권별 500m·1km 하이라이트) ---------------- */
  function buildMaps() {
    if (typeof L === 'undefined' || !L.map) return;
    oa.cols.forEach(function (c) {
      var el = document.getElementById('oaMap' + c.i);
      if (!el) return;
      var map;
      try {
        map = L.map(el, { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
      } catch (e) { return; }
      /* 2026-12-26 — Esri World Street Map 은 한국 고배율에서 "Map data not yet available" 회색 빈 타일(HTTP 200)을
         돌려주므로 표준 OSM 타일로 교체, 실패하면 OSM 프랑스 CDN 으로 폴백. */
      var tl = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, maxNativeZoom: 19, keepBuffer: 4, updateWhenIdle: false, updateWhenZooming: false,
        attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
      }).addTo(map);
      var oaTileBad = 0, oaTileFb = false;
      tl.on('tileerror', function () {
        oaTileBad++;
        if (oaTileFb || oaTileBad < 2) return;
        oaTileFb = true;
        try { tl.setUrl('https://a.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png'); } catch (e) {}
      });
      L.circle([c.ref.lat, c.ref.lng], {
        radius: 1000, color: '#0E5B52', weight: 1, opacity: .75, dashArray: '4 5', fill: false
      }).addTo(map);
      L.circle([c.ref.lat, c.ref.lng], {
        radius: 500, color: '#D9502A', weight: 1.4, fillColor: '#D9502A', fillOpacity: .08
      }).addTo(map);
      L.circleMarker([c.ref.lat, c.ref.lng], {
        radius: 6, color: '#fff', weight: 2, fillColor: '#0E5B52', fillOpacity: 1
      }).addTo(map).bindPopup(esc(LT('기준점', 'Reference point', 'Mốc', '基準点', '基準點')));
      var mk = {};
      c.nearMap.forEach(function (n) {
        var m = L.circleMarker([n.lat, n.lng], {
          radius: n.d <= 500 ? 5 : 3.6, color: '#fff', weight: 1.1,
          fillColor: n.d <= 500 ? '#D9502A' : '#7C8B86', fillOpacity: .95
        }).addTo(map);
        m.bindPopup('<b>' + esc(n.name) + '</b><br>' + q(n.d) + 'm · ' + esc(n.catS || oa.catM));
        mk[n.id] = m;
      });
      oa.markers[c.i] = mk;
      var b = L.latLng(c.ref.lat, c.ref.lng).toBounds(2300);
      try { map.fitBounds(b); } catch (e) {}
      oa.maps.push(map);
      oa.mapBy[c.i] = map;
    });
  }

  /* ---------------- 화면 그리기 ---------------- */
  function render() {
    var host = document.querySelector('#oaBody');
    if (!host) return;
    destroy();
    var seq = ++oa.seq;
    var codes = oa.codes.filter(Boolean);
    host.innerHTML = loadingHTML(codes);
    Promise.all(codes.map(function (c) {
      return load(c).then(function (items) {
        var el = host.querySelector('[data-oa-wait="' + c + '"]');
        if (el) el.className = items ? 'is-ok' : 'is-err';
        return items;
      });
    })).then(function () {
      if (seq !== oa.seq) return;
      paint(host);
    });
  }

  /* ---------------- 이벤트 ---------------- */
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || !t.matches) return;
    if (t.id === 'oaCat') {
      oa.catM = t.value;
      oa.dongs = {};
      paint();
      return;
    }
    if (t.matches('[data-oa-reg]')) {
      var i = +t.getAttribute('data-oa-reg');
      if (!t.value) return;
      oa.codes[i] = t.value;
      oa.dongs[i] = '';
      render();
      return;
    }
    if (t.matches('[data-oa-dong]')) {
      var j = +t.getAttribute('data-oa-dong');
      oa.dongs[j] = t.value;
      paint();
    }
  });

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var rm = t.closest('[data-oa-rm]');
    if (rm) {
      var i = +rm.getAttribute('data-oa-rm');
      oa.codes[i] = '';
      oa.dongs[i] = '';
      paint();
      return;
    }
    var add = t.closest('[data-oa-add]');
    if (add) {
      var used = oa.codes.filter(Boolean);
      var pool = ['26350', '11680', '50110', '41135', '27260', '11440', '11110', '11140'];
      var pick = '';
      for (var k = 0; k < pool.length; k++) { if (used.indexOf(pool[k]) < 0) { pick = pool[k]; break; } }
      if (pick) { oa.codes[2] = pick; oa.dongs[2] = ''; render(); }
      return;
    }
    var f = t.closest('[data-oa-focus]');
    if (f) {
      var key = String(f.getAttribute('data-oa-focus') || '').split(':');
      var map = oa.mapBy[+key[0]];
      var m = (oa.markers[+key[0]] || {})[key[1]];
      if (map && m) {
        try {
          map.panTo(m.getLatLng());
          m.openPopup();
          if (map.getContainer) map.getContainer().scrollIntoView({ block: 'center', behavior: 'smooth' });
        } catch (err) {}
      }
    }
  });

  window.KAMF_OWNER_AREA = { render: render, destroy: destroy };
})();

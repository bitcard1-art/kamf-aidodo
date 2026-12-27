/* 디자인웍스 공개 페이지 — 대표님이 KAMF 사장님 모드에서 저장한 시공 사진·영상 설정 반영 (2026-12-27)
   · GET https://api.aidodo.kr/v1/kamf/design-works/indeco-design/config — 공개 읽기 전용
   · 설정이 없거나 실패하면 페이지의 정적 기본 내용(사진 6장·영상 1편)을 그대로 둔다.
   · 사진·영상 파일 자체는 저장하지 않는다 — 주소(URL)만 반영한다. */
(function () {
  'use strict';
  var CONFIG_URL = 'https://api.aidodo.kr/v1/kamf/design-works/indeco-design/config';
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ymd(iso) {
    if (!iso) return '';
    try { var d = new Date(iso); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    catch (e) { return ''; }
  }
  function apply(cfg) {
    if (!cfg) return;
    var m = cfg.media;
    if (m && Array.isArray(m.photos) && m.photos.length) {
      var g = document.querySelector('.gallery');
      if (g) {
        var vis = m.photos.filter(function (p) { return p && p.visible !== false && p.src; });
        if (vis.length) {
          g.innerHTML = vis.map(function (p) {
            return '<figure' + (p.tall ? ' class="tall"' : '') + '><img src="' + esc(p.src) + '" alt="' + esc(p.alt || p.title || '') + '" loading="lazy" decoding="async">' +
              '<figcaption><b>' + esc(p.title || '') + '</b>' + esc(p.caption || '') + '</figcaption></figure>';
          }).join('');
        }
      }
    }
    if (m && Array.isArray(m.videos)) {
      var sec = document.getElementById('video');
      var old = sec ? sec.querySelector('.vcase') : null;
      var visv = m.videos.filter(function (v) { return v && v.visible !== false && v.src; });
      if (old) {
        if (visv.length) {
          old.outerHTML = visv.map(function (v) {
            return '<figure class="vcase"><video controls playsinline preload="none" poster="' + esc(v.poster || '') + '" width="960" height="540" aria-label="' + esc(v.title || '') + '">' +
              '<source src="' + esc(v.src) + '" type="video/mp4">브라우저가 영상을 재생하지 못하면 <a href="' + esc(v.src) + '">영상 파일(MP4)을 내려받아</a> 볼 수 있습니다.</video>' +
              '<figcaption><b>' + esc(v.title || '') + '</b>' + esc(v.caption || '') + '</figcaption></figure>';
          }).join('');
        } else {
          old.parentNode.removeChild(old);
        }
      }
    }
    var at = ymd(cfg.updated_at);
    if (at && !document.getElementById('dwOwnerUpdated')) {
      var src = document.getElementById('photo');
      if (src) {
        var p = document.createElement('p');
        p.className = 'note';
        p.id = 'dwOwnerUpdated';
        p.textContent = '※ 시공 사진·영상 설정 최신 반영일 ' + at + ' (디자인웍스 대표님 관리 화면 저장값)';
        src.appendChild(p);
      }
    }
  }
  function boot() {
    fetch(CONFIG_URL, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (j && j.config) apply(Object.assign({}, j.config, { updated_at: j.updated_at || (j.config && j.config.updated_at) || null }));
      })
      .catch(function () { /* 설정 없음 — 정적 기본 내용 유지 */ });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

/**
 * AIDODO 네이티브 셸 브리지 (Showcase · KAMF · PRO 공통 템플릿)
 * ─────────────────────────────────────────────────────────────
 * 웹 저장소는 건드리지 않는다. 이 파일은 `scripts/sync-web.mjs` 가 앱의 www/ 로
 * 복사할 때 kamf / https://api.aidodo.kr / https://kamf.aidodo.kr 자리표시자를 실제 값으로 바꿔 넣는다.
 *
 * 설계 원칙
 *  1) 웹 코드가 Capacitor 를 몰라도 동작한다. (없으면 그냥 웹)
 *  2) 네이티브일 때만 window.AIDODO_NATIVE 로 기능을 노출한다. (옵트인)
 *  3) 외부 링크는 앱 안 Custom Tab(@capacitor/browser)으로, 결제·인증·법적 고지는
 *     시스템 브라우저로 보낸다. (스토어 심사: 앱 안에서 결제 UI 를 흉내내지 않는다)
 *  4) 푸시 토큰은 SSO access_token(Bearer)으로 API 에 등록한다.
 *     쿠키(aidodo_sid, SameSite=Lax)는 앱 오리진에서 전송되지 않으므로 쓰지 않는다.
 */
(function () {
  'use strict';

  var APP = 'kamf';
  var API_BASE = 'https://api.aidodo.kr';
  var WEB_ORIGIN = 'https://kamf.aidodo.kr';
  var SCHEME = 'aidodo-kamf';
  var TOPICS = ["owner_booking","owner_review","owner_consent"]; // 예: ["reminder","weekly"]
  var REMOTE_PREFIXES = ["data/"]; // 번들에서 빼고 원본 사이트에서 읽는 경로 (예: ["data/"])
  var STATUS_STYLE = 'DARK';     // 'DARK'(밝은 배경+어두운 글자) | 'LIGHT'
  var STATUS_BG = '#FFFFFF';           // 페이지 배경과 맞춰 색 띠가 보이지 않게

  var Cap = window.Capacitor;
  var isNative = !!(Cap && typeof Cap.isNativePlatform === 'function' && Cap.isNativePlatform());
  var P = (Cap && Cap.Plugins) || {};

  // ── 1. 웹 코드가 쓰는 전역 값 ────────────────────────────────
  window.AIDODO_API_BASE = window.AIDODO_API_BASE || API_BASE;
  window.AIDODO_NATIVE = isNative
    ? { app: APP, plugin: true, version: (Cap.getPlatform && Cap.getPlatform()) || 'native',
        /* 앱 종료 — 손님 지도(KAMF) 첫 화면에서 뒤로 가기 2회(2초 안)일 때 app.js 가 부른다. */
        exitApp: function () { try { if (P.App && P.App.exitApp) { P.App.exitApp(); return true; } } catch (e) {} return false; } }
    : null;

  if (!isNative) return; // 이하 네이티브 전용

  // ── 1b. 번들에서 뺀 큰 데이터(data/ 등)는 원본 사이트에서 읽는다 ──
  //     kamf data/*.json 처럼 데이터 안에 다시 상대경로가 들어 있는 경우까지 잡기 위해
  //     fetch / XHR 수준에서 접두사만 절대 URL 로 바꾼다.
  if (REMOTE_PREFIXES && REMOTE_PREFIXES.length) {
    var mapUrl = function (u) {
      if (typeof u !== 'string' || !u || /^[a-z]+:/i.test(u) || u.indexOf('//') === 0) return u;
      for (var i = 0; i < REMOTE_PREFIXES.length; i++) {
        var p = REMOTE_PREFIXES[i];
        if (u.indexOf('/' + p) === 0) return WEB_ORIGIN + u;
        if (u.indexOf(p) === 0) return WEB_ORIGIN + '/' + u;
      }
      return u;
    };
    var origFetch = window.fetch;
    if (origFetch) {
      window.fetch = function (input, init) {
        try {
          if (typeof input === 'string') input = mapUrl(input);
          else if (input && input.url) {
            var mapped = mapUrl(input.url);
            if (mapped !== input.url) input = new Request(mapped, input);
          }
        } catch (e) { /* noop */ }
        return origFetch.call(this, input, init);
      };
    }
    var origOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url) {
      try { arguments[1] = mapUrl(url); } catch (e) { /* noop */ }
      return origOpen.apply(this, arguments);
    };
  }

  // ── 2. 안전영역 · 키보드 · 상태바 ────────────────────────────
  var isAndroid = (Cap.getPlatform && Cap.getPlatform()) === 'android';
  document.documentElement.classList.add('aidodo-native', 'aidodo-native-' + APP);
  if (isAndroid) document.documentElement.classList.add('aidodo-android');
  var css = document.createElement('style');
  css.textContent = [
    ':root{--safe-top:env(safe-area-inset-top,0px);--safe-bottom:env(safe-area-inset-bottom,0px);}',
    '.aidodo-native body{padding-bottom:calc(var(--safe-bottom));}',
    '.aidodo-native.aidodo-native-kamf body{padding-bottom:calc(var(--safe-bottom));}',
    /* 안드로이드: 상태바·내비게이션바가 헤더/푸터를 덮지 않게 한다.
       네이티브(adjustMarginsForEdgeToEdge)가 이미 여백을 주므로 env() 가 0 이면 아무 일도 없다. */
    '.aidodo-android body{padding-top:env(safe-area-inset-top,0px);}',
    '.aidodo-android .hdr,.aidodo-android .site-header{top:env(safe-area-inset-top,0px);}',
    /* 하단 고정 바가 있는 화면은 이 클래스를 붙이면 자동으로 안전영역만큼 띄운다 */
    '.aidodo-native .aidodo-bottom-bar{bottom:calc(var(--safe-bottom) + 8px) !important;}',
    '.aidodo-native input, .aidodo-native textarea{font-size:max(16px,1em);}', // iOS 확대 방지
  ].join('\n');
  document.head.appendChild(css);

  try {
    if (P.StatusBar) {
      // style: 'DARK' = 어두운 글자(밝은 배경에) / 'LIGHT' = 밝은 글자
      P.StatusBar.setStyle({ style: STATUS_STYLE });
      P.StatusBar.setBackgroundColor && P.StatusBar.setBackgroundColor({ color: STATUS_BG });
    }
    if (P.Keyboard) P.Keyboard.setResizeMode && P.Keyboard.setResizeMode({ mode: 'native' });
  } catch (e) { /* 플러그인 미설치 시 무시 */ }

  // ── 3. 뒤로가기 (안드로이드) ─────────────────────────────────
  if (P.App && P.App.addListener) {
    P.App.addListener('backButton', function () {
      /* 손님 지도(KAMF) SPA 뒤로 가기 스택과 협조 (2026-12-22) —
         history.length 는 뒤로 가도 줄지 않아 첫 화면(index 0)에서도 >1 로 남는다.
         그래서 첫 화면에서 가드 소비 후에는 "한 번 더 누르면 나가요" 토스트·이탈을 SPA (app.js) 가 처리하고,
         여기서는 SPA 가 맡지 않을 때만 history.back()/exitApp() 을 한다. */
      try { if (window.KAMF_BACK && typeof window.KAMF_BACK.onNativeBack === 'function' && window.KAMF_BACK.onNativeBack()) return; } catch (e) {}
      if (window.history.length > 1) window.history.back();
      else if (P.App.exitApp) P.App.exitApp();
    });

    // 로그인 복귀 — 앱 안 WebView 는 Google OAuth 를 직접 열면 disallowed_useragent 로 막히므로
    // OAuth 는 외부 브라우저에서 끝나고, cloud.aidodo.kr/account/ 가 앱 스킴
    // (aidodo-kamf://auth-return?to=<콜백 주소>)으로 토큰 주소를 넘긴다. 그 주소를 WebView 에서 다시 연다.
    var tryAuthReturn = function (url) {
      try {
        var au = new URL(url);
        if (au.protocol === SCHEME + ':' && (au.host === 'auth-return' || au.pathname === '/auth-return')) {
          var to = au.searchParams.get('to') || '';
          if (/^https:\/\/cloud\.aidodo\.kr\/account\//i.test(to)) { location.href = to; return true; }
        }
      } catch (e) { /* noop */ }
      return false;
    };

    // 딥링크: aidodo-showcase://memo?x=1  또는 https://showcase.aidodo.kr/#memo
    P.App.addListener('appUrlOpen', function (ev) {
      var url = ev && ev.url;
      if (!url || tryAuthReturn(url)) return;
      var path = '';
      try {
        var u = new URL(url);
        var hash = u.hash || '';
        var rest = (u.pathname && u.pathname !== '/') ? u.pathname : '';
        path = (rest + hash + (u.search || '')).replace(/^\/+/, '');
        if (u.protocol === SCHEME + ':') path = (u.host || '') + (u.pathname || '') + hash;
      } catch (e) { path = ''; }
      if (path) location.hash = path.indexOf('#') === 0 ? path : '#' + path;
    });
    // 앱이 종료된 상태에서 로그인 복귀 딥링크로 열린 경우
    try {
      if (P.App.getLaunchUrl) P.App.getLaunchUrl().then(function (r) { if (r && r.url) tryAuthReturn(r.url); }).catch(function () {});
    } catch (e) { /* noop */ }
  }

  // ── 4. 외부 링크 라우팅 ─────────────────────────────────────
  //    앱 안(Custom Tab): aidodo.kr 생태계 문서·매장·블로그
  //    시스템 브라우저: 결제(pay.aidodo.kr) · 법적 고지 · 메일 링크 · 지도
  var EXTERNAL_IN_SYSTEM = /(^|\.)(pay\.aidodo\.kr)$/i;
  var FORCE_BROWSER = /\.(pdf)$/i;

  function isInternal(href) {
    try {
      var u = new URL(href, location.href);
      if (u.origin === location.origin) return true;
      var h = u.hostname.toLowerCase();
      // 앱이 감싼 사이트 자신 + aidodo 생태계는 앱 안에서 연다
      // 로그인·내 계정은 같은 쿠키 저장소를 써야 하므로 WebView 안에서 연다.
      if (/(^|\.)cloud\.aidodo\.kr$/.test(h)) return true;
      return /(^|\.)aidodo\.kr$/.test(h) || h === 'localhost';
    } catch (e) { return true; }
  }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#' || href.indexOf('javascript:') === 0) return;
    if (a.target === '_blank' || a.hasAttribute('download')) {
      // target=_blank 은 WebView 가 새 창을 못 열어 먹통이 되는 대표 사례 → 직접 처리
      e.preventDefault();
      openExternal(a.href);
      return;
    }
    if (isInternal(a.href)) return;
    e.preventDefault();
    openExternal(a.href);
  }, true);

  function openExternal(url) {
    var system = EXTERNAL_IN_SYSTEM.test(new URL(url).hostname) || FORCE_BROWSER.test(url);
    if (P.Browser && P.Browser.open && !system) {
      P.Browser.open({ url: url, presentationStyle: 'popover', toolbarColor: STATUS_BG });
    } else if (P.App && P.App.openUrl) {
      P.App.openUrl({ url: url });
    } else {
      location.href = url;
    }
  }
  window.AIDODO_OPEN_EXTERNAL = openExternal;

  // ── 5. 오프라인 배너 ────────────────────────────────────────
  function banner(show, text) {
    var el = document.getElementById('aidodo-native-banner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'aidodo-native-banner';
      el.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483000;background:#B03A2E;color:#fff;' +
        'font:600 13px/1.4 -apple-system,"Noto Sans KR",sans-serif;text-align:center;padding:calc(env(safe-area-inset-top,0px) + 8px) 12px 8px;' +
        'transform:translateY(-110%);transition:transform .25s ease;';
      document.body.appendChild(el);
    }
    el.textContent = text || '오프라인 상태입니다. 연결되면 자동으로 다시 불러옵니다.';
    el.style.transform = show ? 'translateY(0)' : 'translateY(-110%)';
  }
  if (P.Network && P.Network.addListener) {
    P.Network.addListener('networkStatusChange', function (s) { banner(!s.connected); });
  }

  // ── 6. 공유 · 햅틱 (웹 코드가 부를 수 있는 작은 API) ────────
  window.AidodoNative = {
    async share(opts) {
      opts = opts || {};
      if (P.Share) return P.Share.share({ title: opts.title || document.title, text: opts.text || '', url: opts.url || location.href, dialogTitle: opts.dialogTitle });
      return null;
    },
    async haptic(kind) {
      if (P.Haptics) return kind === 'heavy' ? P.Haptics.impact({ style: 'HEAVY' }) : P.Haptics.impact({ style: 'MEDIUM' });
    },
    async openBrowser(url) { openExternal(url); },
    isNative: true,
    app: APP,
  };

  // ── 7. 푸시 알림 ────────────────────────────────────────────
  //    서버 등록: POST {API}/v1/push/register  { platform, token, app, topics, locale }
  //    로그아웃 시: DELETE {API}/v1/push/register { token }
  var PUSH_TOKEN_KEY = 'aidodo.push.token';
  var SESSION_KEY = 'aidodo.sso.session'; // cloud.aidodo.kr/account/ 와 같은 키

  function readSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
  }

  async function registerTokenToServer(token) {
    var s = readSession();
    if (!s || !s.access_token) return false;
    try {
      var res = await fetch(API_BASE + '/v1/push/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token },
        body: JSON.stringify({
          platform: Cap.getPlatform(),
          token: token,
          app: APP,
          topics: TOPICS,
          locale: (document.documentElement.lang || 'ko').slice(0, 2),
          app_version: (window.__AIDODO_APP_VERSION__ || '1.0.0'),
        }),
      });
      return res.ok;
    } catch (e) { return false; }
  }

  async function initPush() {
    if (!P.PushNotifications) return;
    // 권한은 첫 실행에서 조용히 요청하지 않는다 — 사용자가 알림을 켤 때만
    // window.AidodoNative.enablePush() 를 부른다. 다만 KAMF 사장님·PRO 상담은
    // 로그인 직후 1회 안내 배너를 띄우는 것을 권장한다(웹 코드에서 제어).
    try {
      P.PushNotifications.addListener('registration', function (t) {
        if (!t || !t.value) return;
        localStorage.setItem(PUSH_TOKEN_KEY, t.value);
        registerTokenToServer(t.value);
      });
      P.PushNotifications.addListener('registrationError', function (err) {
        console.warn('[aidodo] push registration error', err);
      });
      P.PushNotifications.addListener('pushNotificationActionPerformed', function (ev) {
        var data = (ev && ev.notification && ev.notification.data) || {};
        if (data.url) location.href = data.url;
        else if (data.path) location.hash = data.path;
      });
    } catch (e) { /* noop */ }
  }

  window.AidodoNative.enablePush = async function () {
    if (!P.PushNotifications) return { ok: false, reason: 'plugin_missing' };
    var perm = await P.PushNotifications.requestPermissions();
    if (perm.receive !== 'granted') return { ok: false, reason: 'denied' };
    await P.PushNotifications.register();
    var token = localStorage.getItem(PUSH_TOKEN_KEY);
    if (token) registerTokenToServer(token);
    return { ok: true };
  };

  window.AidodoNative.disablePush = async function () {
    if (P.PushNotifications && P.PushNotifications.removeAllListeners) P.PushNotifications.removeAllListeners();
    var s = readSession();
    var token = localStorage.getItem(PUSH_TOKEN_KEY);
    if (token && s && s.access_token) {
      try {
        await fetch(API_BASE + '/v1/push/register', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token },
          body: JSON.stringify({ token: token }),
        });
      } catch (e) { /* noop */ }
    }
    return { ok: true };
  };

  initPush();

  // ── 8. 스플래시 숨김 (첫 페인트 후) ─────────────────────────
  function hideSplash() {
    if (P.SplashScreen && P.SplashScreen.hide) {
      P.SplashScreen.hide().catch(function () {});
    }
  }
  if (document.readyState === 'complete') setTimeout(hideSplash, 150);
  else window.addEventListener('load', function () { setTimeout(hideSplash, 150); });

  // ── 9. 서비스워커는 네이티브에서 끈다 ───────────────────────
  //    번들 자산은 이미 로컬이고, SW 캐시가 업데이트를 가로막는 사고를 막는다.
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(function (rs) {
      rs.forEach(function (r) { r.unregister(); });
    }).catch(function () {});
  }
})();

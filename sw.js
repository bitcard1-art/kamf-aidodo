/* KAMF · AIDODO — service worker (offline shell + runtime cache)
   Bump VERSION whenever the shell files change so old caches are dropped. */
const VERSION = 'kamf-v301-20270102footstores1';
/* 2026-12-28 — 뒤로 가기·재방문에서 옛 화면(v230 등)이 다시 뜨지 않게: 이전 셸·런타임 캐시는
   activate 에서 전부 지운다. */
const SHELL_CACHE = VERSION + '-shell';
const RUNTIME_CACHE = VERSION + '-runtime';

const SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/assets/styles.css',
  '/assets/place.css',
  '/assets/vendor/leaflet.css',
  '/assets/vendor/leaflet.js',
  '/assets/vendor/leaflet.markercluster.js',
  '/assets/vendor/MarkerCluster.css',
  '/assets/vendor/MarkerCluster.Default.css',
  /* qrcode·jsqr·owner-area·owner-crm·pay-welfare·flywheel 은 첫 화면 경량화로 필요할 때 로드한다
     (2026-12-21) — 셸 install 에서 미리 받지 않고, 처음 쓸 때 RUNTIME_CACHE 에 캐시된다. */
  /* 첫 화면 3섹션 24곳 실제 사진 (2026-12-22) — 출처 assets/real-photos/credits.json, $0 위키미디어·공식 홈페이지 */
  '/assets/real-photos.js',
  '/assets/real-photos/louisiane-brewhouse.jpg',
  '/assets/real-photos/oc-ngon.jpg',
  '/assets/real-photos/nom-nom.jpg',
  '/assets/real-photos/quan-com-mk.jpg',
  '/assets/real-photos/galangal.jpg',
  '/assets/real-photos/bogosov-cactus.jpg',
  '/assets/real-photos/yens-restaurant.jpg',
  '/assets/real-photos/grill-garden-2.jpg',
  '/assets/real-photos/po-nagar-towers.jpg',
  '/assets/real-photos/dam-market.jpg',
  '/assets/real-photos/long-son-pagoda.jpg',
  '/assets/real-photos/tram-huong-tower.jpg',
  '/assets/real-photos/nha-trang-center.jpg',
  '/assets/real-photos/sailing-club.jpg',
  '/assets/real-photos/nha-trang-night-market.jpg',
  '/assets/real-photos/nha-trang-cathedral.jpg',
  '/assets/real-photos/havana-nha-trang.jpg',
  '/assets/real-photos/intercontinental-nha-trang.jpg',
  '/assets/real-photos/sheraton-nha-trang.jpg',
  '/assets/real-photos/panama-hotel.jpg',
  '/assets/real-photos/starcity-bayfront.jpg',
  '/assets/real-photos/sunrise-nha-trang.jpg',
  '/assets/real-photos/diamond-bay-hotel.jpg',
  '/assets/real-photos/vien-dong-hotel.jpg',
  /* 서울식당(익산) 매장 사진 — 매장 공개 플레이스 업체 사진 2장 리사이즈 (2026-12-23) */
  '/assets/seoul-exterior.jpg',
  '/assets/seoul-exterior-thumb.jpg',
  '/assets/seoul-table.jpg',
  '/assets/seoul-table-thumb.jpg',
  '/assets/thumbs.js',
  '/assets/kamf-industry-photos.js',
  '/assets/kamf-gas-brands.js',
  '/assets/gas-brand/gas-sk.webp',
  '/assets/gas-brand/gas-gs.webp',
  '/assets/gas-brand/gas-soil.webp',
  '/assets/gas-brand/gas-hd.webp',
  '/assets/gas-brand/gas-altteul.webp',
  '/assets/thumbs/auto.webp',
  '/assets/thumbs/bakery.webp',
  '/assets/thumbs/bar.webp',
  '/assets/thumbs/bunsik.webp',
  '/assets/thumbs/burger.webp',
  '/assets/thumbs/butcher.webp',
  '/assets/thumbs/cafe.webp',
  '/assets/thumbs/chicken.webp',
  '/assets/thumbs/chinese.webp',
  '/assets/thumbs/cleaning.webp',
  '/assets/thumbs/clinic.webp',
  '/assets/thumbs/convenience.webp',
  '/assets/thumbs/corporate.webp',
  '/assets/thumbs/cosmetics.webp',
  '/assets/thumbs/default.webp',
  '/assets/thumbs/dental.webp',
  '/assets/thumbs/dessert.webp',
  '/assets/thumbs/edu.webp',
  '/assets/thumbs/fashion.webp',
  '/assets/thumbs/finance.webp',
  '/assets/thumbs/fitness.webp',
  '/assets/thumbs/florist.webp',
  '/assets/thumbs/food.webp',
  '/assets/thumbs/grocery.webp',
  '/assets/thumbs/hair.webp',
  '/assets/thumbs/hotel.webp',
  '/assets/thumbs/interior.webp',
  '/assets/thumbs/japanese.webp',
  '/assets/thumbs/jokbal.webp',
  '/assets/thumbs/karaoke.webp',
  '/assets/thumbs/korean_baekban.webp',
  '/assets/thumbs/korean_bbq.webp',
  '/assets/thumbs/korean_soup.webp',
  '/assets/thumbs/laundry.webp',
  '/assets/thumbs/leisure.webp',
  '/assets/thumbs/nail.webp',
  '/assets/thumbs/noodles.webp',
  '/assets/thumbs/pharmacy.webp',
  '/assets/thumbs/photo.webp',
  '/assets/thumbs/pizza.webp',
  '/assets/thumbs/print.webp',
  '/assets/thumbs/realestate.webp',
  '/assets/thumbs/resort.webp',
  '/assets/thumbs/seafood.webp',
  '/assets/thumbs/service.webp',
  '/assets/thumbs/shop.webp',
  '/assets/thumbs/skincare.webp',
  '/assets/thumbs/spa.webp',
  '/assets/thumbs/travel.webp',
  '/assets/thumbs/vietnamese.webp',
  '/assets/thumbs/western.webp',
  '/assets/app.js',
  '/assets/kamf-page-registry.js',
  '/assets/kamf-hira-aliases.js',
  '/assets/kamf-sector-drawer.js',
  '/assets/kamf-clinic-owner.js',
  '/assets/enrich.js',
  '/assets/dw-owner.js',
  '/assets/dw-owner.css',
  '/assets/intl-regions.js',
  '/assets/iksan.js',
  '/assets/owner-crm.css',
  '/assets/flywheel.css',
  '/assets/crm.js',
  '/assets/crm.css',
  '/assets/i18n.js',
  '/assets/aidodo-brand.js?v=20261221b',
  '/assets/aidodo-logo-mark.png',
  '/assets/aidodo-logo-full.png',
  '/assets/pay-welfare.css',
  '/assets/native-bridge.js',
  '/assets/icon-192.png',
  '/assets/icon-512.png',
  '/assets/apple-touch-icon.png',
  '/llms.txt',
  '/for-owners/',
  '/start/',
  '/start/qr-kamf-start.png',
  '/kamf-owner/',
  '/my/',
  '/data/dong-index.json',
  '/data/landmarks.json',
  '/data/categories.json'
];

const OFFLINE = () => new Response('', { status: 504, statusText: 'Offline' });

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== SHELL_CACHE && k !== RUNTIME_CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
      .then(() => {
        /* 열려 있는 탭의 옛 셸(index.html)도 즉시 새로 받게 한다 — 재방문·뒤로 가기에서 옛 화면이 뜨지 않게 */
        return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
          list.forEach((c) => { try { c.postMessage({ type: 'kamf-sw-updated', version: VERSION }); } catch (e) {} });
        });
      })
  );
});

/* cache key without the ?v= cache-busting query, so a new build reuses the same slot */
function cacheKey(url) {
  const u = new URL(url);
  return u.origin + u.pathname;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // fonts/CDN go straight to the network

  /* navigations: network first, offline falls back to the cached shell */
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        /* 셸 캐시(/index.html)는 첫 화면 요청만 덮어쓴다 — /kamf-owner/ 등 다른 문서가 셸을 대신하지 않게 */
        if (res && res.ok && (url.pathname === '/' || url.pathname === '/index.html')) {
          const copy = res.clone();
          const cache = await caches.open(SHELL_CACHE);
          cache.put('/index.html', copy).catch(() => {});
        }
        return res;
      } catch (e) {
        return (await caches.match('/index.html')) || (await caches.match('/')) || OFFLINE();
      }
    })());
    return;
  }

  /* same-origin assets: network first so a deploy shows up immediately, cache when offline */
  event.respondWith((async () => {
    const key = cacheKey(req.url);
    const cache = await caches.open(RUNTIME_CACHE);
    try {
      const res = await fetch(req);
      if (res && res.status === 200) cache.put(key, res.clone()).catch(() => {});
      return res;
    } catch (e) {
      return (await cache.match(key)) || (await caches.match(key)) || OFFLINE();
    }
  })());
});

/* ── 🔔 Web Push (VAPID) — 예약 확정/거절을 화면·브라우저가 닫혀 있어도 알림바에 띄운다 (2026-12-23) ──
   서버(/v1/admin/kamf/bookings/:code/decide → web-push)가 보내는 JSON 페이로드:
   { title, body, booking_code, status, url, icon, badge, tag } */
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    try { data = { body: event.data ? event.data.text() : '' }; } catch (e2) { data = {}; }
  }
  const d = data && typeof data === 'object' ? data : {};
  const code = d.booking_code || '';
  const title = d.title || ('KAMF 예약 알림' + (code ? ' · ' + code : ''));
  const options = {
    body: d.body || '',
    icon: d.icon || '/assets/icon-192.png',
    badge: d.badge || '/assets/icon-192.png',
    tag: d.tag || (code ? 'kamf-' + code : 'kamf-push'),
    renotify: true,
    data: {
      url: d.url || '/#store-seoul/reserve',
      booking_code: code,
      status: d.status || ''
    }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification && event.notification.data ? event.notification.data : {};
  const target = data.url || '/#store-seoul/reserve';
  let url;
  try { url = new URL(target, self.location.origin).href; } catch (e) { url = self.location.origin + '/#store-seoul/reserve'; }
  event.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url && c.url.indexOf(self.location.origin) === 0) {
        try {
          await c.focus();
          if ('navigate' in c) { try { await c.navigate(url); } catch (e) {} }
          return;
        } catch (e) {}
      }
    }
    if (clients.openWindow) await clients.openWindow(url);
  })());
});

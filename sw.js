/* KAMF · AIDODO — service worker (offline shell + runtime cache)
   Bump VERSION whenever the shell files change so old caches are dropped. */
const VERSION = 'kamf-v169-20261221thumbs1';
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
  '/assets/qrcode.min.js',
  '/assets/jsqr.min.js',
  '/assets/thumbs.js',
  '/assets/thumbs/food.webp',
  '/assets/thumbs/cafe.webp',
  '/assets/thumbs/dessert.webp',
  '/assets/thumbs/spa.webp',
  '/assets/thumbs/hotel.webp',
  '/assets/thumbs/shop.webp',
  '/assets/thumbs/clinic.webp',
  '/assets/thumbs/edu.webp',
  '/assets/thumbs/finance.webp',
  '/assets/thumbs/service.webp',
  '/assets/thumbs/corporate.webp',
  '/assets/thumbs/leisure.webp',
  '/assets/thumbs/default.webp',
  '/assets/app.js',
  '/assets/intl-regions.js',
  '/assets/iksan.js',
  '/assets/owner-area.js',
  '/assets/owner-crm.js',
  '/assets/owner-crm.css',
  '/assets/flywheel.js',
  '/assets/flywheel.css',
  '/assets/crm.js',
  '/assets/crm.css',
  '/assets/i18n.js',
  '/assets/aidodo-brand.js?v=20261221b',
  '/assets/aidodo-logo-mark.png',
  '/assets/aidodo-logo-full.png',
  '/assets/pay-welfare.js',
  '/assets/pay-welfare.css',
  '/assets/native-bridge.js',
  '/assets/icon-192.png',
  '/assets/icon-512.png',
  '/assets/apple-touch-icon.png',
  '/llms.txt',
  '/kamf-owner/',
  '/my/',
  '/data/dong-index.json'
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

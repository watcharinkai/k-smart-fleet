const CACHE_NAME = 'k-smart-fleet-v2.1.0';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/analytics.js',
  './js/emergency.js',
  './js/stations77.js',
  './js/app.js',
  './data/backup-template.json',
  './data/live-stations.json',
  './data/thailand-stations.json',
  './icons/icon-192.svg',
  './icons/icon-512.svg'
];

const CDN_ORIGINS = [
  'https://cdn.tailwindcss.com',
  'https://unpkg.com',
  'https://cdn.jsdelivr.net',
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Live Cloud Promo/Mega-Hub JSON: Strict Network-First (bypass HTTP cache) with canonical offline fallback
  if (url.origin === self.location.origin && url.pathname.endsWith('/data/live-stations.json')) {
    const canonicalUrl = `${url.origin}${url.pathname}`;
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(canonicalUrl, copy));
          }
          return response;
        })
        .catch(() => caches.match(canonicalUrl).then((cached) => cached || caches.match('./data/live-stations.json')))
    );
    return;
  }

  // Same-origin static assets: Network-First so GitHub Pages updates appear immediately,
  // with seamless Cache Fallback for 100% offline use.
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('./index.html')))
    );
    return;
  }

  // CDN assets (Tailwind, Leaflet, Chart.js, Fonts): Stale-While-Revalidate
  if (CDN_ORIGINS.some((origin) => url.origin.startsWith(origin))) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const fetchPromise = fetch(request)
          .then((response) => {
            if (response && (response.ok || response.type === 'opaque')) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || fetchPromise;
      })
    );
  }
});

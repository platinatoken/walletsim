// Bump this when shipping so old caches get dropped.
const CACHE_NAME = 'trust-wallet-v3';

// Absolute paths: the app is served from a subpath, so ./ resolves wrongly
// on deep links.
const PRECACHE = ['/walletsim/', '/walletsim/manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // API + cross-origin calls always go to the network.
  if (url.origin !== self.location.origin || url.pathname.includes('/api/')) {
    return;
  }
  if (event.request.method !== 'GET') return;

  // Network first: a new deploy is picked up immediately, cache is offline fallback.
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});

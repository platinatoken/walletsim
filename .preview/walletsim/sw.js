const CACHE_NAME = 'trust-wallet-v4';

// CACHE_NAME is stamped with the commit sha at build time so every deploy drops
// the previous cache. Without that, phones keep serving an old build.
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

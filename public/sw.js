const CACHE_NAME = 'websoln-guest-offline-v1';
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/src/assets/images/dish_paneer_tikka_1795245300265.jpg',
  '/src/assets/images/dish_chicken_seekh_1795245299900.jpg',
  '/src/assets/images/dish_veg_biryani_1795245300737.jpg',
  '/src/assets/images/dish_dal_makhani_1795245303432.jpg',
  '/src/assets/images/dish_tandoori_roti_1795245299901.jpg',
  '/src/assets/images/dish_french_fries_1795245300763.jpg',
  '/src/assets/images/dish_spring_roll_1795245300825.jpg',
  '/src/assets/images/dish_veg_pakora_1795245300333.jpg',
  '/src/assets/images/dish_choco_lava_1795245301177.jpg',
  '/src/assets/images/dish_fresh_lime_1795245300186.jpg',
  '/src/assets/images/dish_cold_coffee_1795245300327.jpg',
  '/src/assets/images/dish_mango_lassi_1795245300171.jpg',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url)))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws')) return;

  // Navigation requests: network first, fall back to cached shell when offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || (await caches.match('/')) || (await caches.match('/index.html'));
        })
    );
    return;
  }

  // Static assets & dish images: cache-first or network with cache update
  if (
    url.pathname.startsWith('/src/assets/') ||
    url.pathname.startsWith('/assets/') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.jpg') ||
    url.pathname.endsWith('.png')
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});

const CACHE_NAME = 'alerta-tecnico-shell-v5';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/styles.css',
  '/app.js',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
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
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never cache API calls or cross-origin requests; always fetch live data
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
    if (url.pathname.startsWith('/api/')) {
      event.respondWith(
        fetch(request).catch(
          () =>
            new Response(
              JSON.stringify({ error: 'Sem conexão com a internet. Verifique sua rede e tente novamente.' }),
              { status: 503, headers: { 'Content-Type': 'application/json; charset=utf-8' } }
            )
        )
      );
    }
    return;
  }

  // Network-first for app shell so updates arrive immediately while keeping offline shell support
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match('/index.html')))
  );
});

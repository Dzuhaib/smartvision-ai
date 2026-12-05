const CACHE_NAME = 'smart-vision-pwa-v4';
const PRECACHE_ASSETS = [
  '/manifest.webmanifest',
  '/smart-vision-logo.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Always bypass cache for POST, PUT, PATCH, DELETE, and any non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Always bypass cache for cross-origin APIs (Supabase REST/Auth/Edge Functions, Groq, Gemini, OpenRouter)
  if (url.origin !== self.location.origin) {
    return;
  }
  if (
    url.hostname.includes('supabase.co') ||
    url.hostname.includes('supabase.in') ||
    url.pathname.startsWith('/functions/') ||
    url.pathname.startsWith('/rest/') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname.startsWith('/api/')
  ) {
    return;
  }

  // Never intercept MP4 video streams, audio files, or HTTP Range requests
  if (
    request.headers.has('range') ||
    url.pathname.startsWith('/video/') ||
    url.pathname.startsWith('/audio/') ||
    url.pathname.endsWith('.mp4') ||
    url.pathname.endsWith('.mp3') ||
    url.pathname.endsWith('.mpeg') ||
    url.pathname.endsWith('.wav') ||
    url.pathname.endsWith('.ogg')
  ) {
    return;
  }

  // Network-First for static UI assets so updates deploy cleanly while remaining installable
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === 'basic'
        ) {
          const responseClone = networkResponse.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(request, responseClone))
            .catch(() => undefined);
        }
        return networkResponse;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;
          if (request.mode === 'navigate') {
            return caches.match('/').then((home) => home || Response.error());
          }
          return Response.error();
        })
      )
  );
});
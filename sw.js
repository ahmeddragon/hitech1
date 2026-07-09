// âœ… CACHE VERSION â€” ÙŠØªØºÙŠØ± ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ù…Ø¹ ÙƒÙ„ deploy
// Ø¢Ø®Ø± build: 2026-06-29 20:48:16
const CACHE_VERSION = 'v202600We221923';
const CACHE_NAME    = `hi-tech-${CACHE_VERSION}`;
const MAX_ITEMS     = 60;

// Ù…Ù„ÙØ§Øª ØªÙÙƒØ§Ø´ Ù…Ø±Ø© ÙˆØ§Ø­Ø¯Ø© (CDN Ø®Ø§Ø±Ø¬ÙŠ â€” Ø¨ØªØºÙŠØ±Ø´)
const STATIC_EXTERNAL = [
  'https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore-compat.js',
  'https://accounts.google.com/gsi/client'
];

// Ù…Ù„ÙØ§Øª Ø§Ù„ØªØ·Ø¨ÙŠÙ‚ â€” Network First (Ø¯Ø§ÙŠÙ…Ø§Ù‹ Ù†Ø¬ÙŠØ¨ Ø§Ù„Ø£Ø­Ø¯Ø«)
const APP_FILES = [
  './',
  './index.html',
  './assets/css/app.css',
  './assets/js/app.js',
  './assets/js/sw-register.js',
  './manifest.json'
];

// =========================================================
// INSTALL â€” ÙƒØ§Ø´ Ø§Ù„Ù€ CDN Ø§Ù„Ø®Ø§Ø±Ø¬ÙŠ Ø¨Ø³
// =========================================================
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      // ÙƒØ§Ø´ CDN Ø§Ù„Ø®Ø§Ø±Ø¬ÙŠ ÙÙ‚Ø· (Firebase)
      return Promise.allSettled(
        STATIC_EXTERNAL.map(url =>
          fetch(url, { mode: 'cors', cache: 'force-cache' })
            .then(r => r.ok ? cache.put(url, r) : null)
            .catch(() => null)
        )
      );
    }).then(() => self.skipWaiting())
  );
});

// =========================================================
// ACTIVATE â€” Ø§Ù…Ø³Ø­ ÙƒÙ„ Ø§Ù„Ù€ caches Ø§Ù„Ù‚Ø¯ÙŠÙ…Ø© ÙÙˆØ±Ø§Ù‹
// =========================================================
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.map(k => k !== CACHE_NAME ? caches.delete(k) : null))
    ).then(() => self.clients.claim())
  );
});

// =========================================================
// MESSAGE
// =========================================================
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data?.type === 'CLEAR_CACHE') {
    caches.keys().then(keys => Promise.all(keys.map(k => caches.delete(k))));
  }
});

// =========================================================
// FETCH â€” Ø§Ø³ØªØ±Ø§ØªÙŠØ¬ÙŠØ© Ø°ÙƒÙŠØ© Ø­Ø³Ø¨ Ù†ÙˆØ¹ Ø§Ù„Ù…Ù„Ù
// =========================================================
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // CDN Ø®Ø§Ø±Ø¬ÙŠ â€” Cache First (Ù…Ø´ Ø¨ØªØªØºÙŠØ±)
  if (STATIC_EXTERNAL.some(u => req.url.startsWith(u.split('/gsi')[0]) || req.url === u)) {
    event.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(r => {
        if (r.ok) caches.open(CACHE_NAME).then(c => c.put(req, r.clone()));
        return r;
      }))
    );
    return;
  }

  // Ù…Ù„ÙØ§Øª Ø§Ù„ØªØ·Ø¨ÙŠÙ‚ â€” Network First Ø¯Ø§ÙŠÙ…Ø§Ù‹
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then(r => {
          if (r.ok && req.mode === 'navigate') {
            // ÙƒØ§Ø´ Ù„Ù„Ù€ fallback Ø£ÙˆÙÙ„Ø§ÙŠÙ† Ø¨Ø³
            caches.open(CACHE_NAME).then(c => c.put(req, r.clone()));
          }
          return r;
        })
        .catch(() => {
          // Ø£ÙˆÙÙ„Ø§ÙŠÙ† â€” Ø§Ø±Ø¬Ø¹ Ù„Ù„Ù€ cache
          return caches.match(req) || caches.match('./index.html');
        })
    );
    return;
  }
});

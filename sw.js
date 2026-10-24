const STATIC_CACHE = 'loouis-static-v23';
const API_CACHE = 'loouis-api-v1';
const STATIC_PREFIX = 'loouis-static-';
const API_LIMIT = 80;

const CORE = [
  '/', '/index.html', '/styles.css', '/app.js', '/manifest.webmanifest', '/logo.png', '/icon.svg', '/icon-192.png', '/icon-512.png',
  '/app-common.css', '/app-common.js',
  '/legal.css', '/legal/', '/legal/index.html', '/privacy/', '/privacy/index.html', '/cookies/', '/cookies/index.html', '/terms/', '/terms/index.html',
  '/travel-tools.css', '/productivity-tools.css', '/sport-tools.css', '/house-tools.css',
  '/tripcheck/', '/tripcheck/index.html', '/tripcheck/styles.css', '/tripcheck/app.js', '/tripcheck/tools.js', '/tripcheck/icon.svg',
  '/packcheck/', '/packcheck/index.html', '/packcheck/app.js',
  '/weatherpack/', '/weatherpack/index.html', '/weatherpack/app.js',
  '/hotelcheck/', '/hotelcheck/index.html', '/hotelcheck/app.js',
  '/homecheck/', '/homecheck/index.html', '/homecheck/app.js',
  '/traveldocs/', '/traveldocs/index.html', '/traveldocs/app.js',
  '/citystarter/', '/citystarter/index.html', '/citystarter/app.js',
  '/onedaycheck/', '/onedaycheck/index.html', '/onedaycheck/app.js',
  '/focustimer/', '/focustimer/index.html', '/focustimer/app.js',
  '/taskflow/', '/taskflow/index.html', '/taskflow/app.js',
  '/dayplan/', '/dayplan/index.html', '/dayplan/app.js',
  '/habitcheck/', '/habitcheck/index.html', '/habitcheck/app.js',
  '/weekplan/', '/weekplan/index.html', '/weekplan/app.js',
  '/pacecalc/', '/pacecalc/index.html', '/pacecalc/app.js',
  '/splitcheck/', '/splitcheck/index.html', '/splitcheck/app.js',
  '/raceplan/', '/raceplan/index.html', '/raceplan/app.js',
  '/tracktimer/', '/tracktimer/index.html', '/tracktimer/app.js',
  '/trainingcheck/', '/trainingcheck/index.html', '/trainingcheck/app.js',
  '/meetcheck/', '/meetcheck/index.html', '/meetcheck/app.js',
  '/warmup/', '/warmup/index.html', '/warmup/app.js',
  '/recoverycheck/', '/recoverycheck/index.html', '/recoverycheck/app.js',
  '/racebag/', '/racebag/index.html', '/racebag/app.js',
  '/grocerycheck/', '/grocerycheck/index.html', '/grocerycheck/app.js',
  '/fridgecheck/', '/fridgecheck/index.html', '/fridgecheck/app.js',
  '/cleanplan/', '/cleanplan/index.html', '/cleanplan/app.js',
  '/choreflow/', '/choreflow/index.html', '/choreflow/app.js',
  '/stockcheck/', '/stockcheck/index.html', '/stockcheck/app.js',
  '/movecheck/', '/movecheck/index.html', '/movecheck/app.js',
  '/housereset/', '/housereset/index.html', '/housereset/app.js'
];

const API_ORIGINS = new Set([
  'https://api.open-meteo.com',
  'https://geocoding-api.open-meteo.com',
  'https://restcountries.com'
]);

async function warmCoreCache() {
  const cache = await caches.open(STATIC_CACHE);
  await Promise.allSettled(CORE.map(async (url) => {
    const request = new Request(url, { cache: 'reload' });
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response);
    } catch {
      // Une ressource indisponible ne doit pas empêcher les autres apps d'être installées hors ligne.
    }
  }));
}

async function trimCache(cacheName, limit) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  while (keys.length > limit) {
    const oldest = keys.shift();
    if (oldest) await cache.delete(oldest);
  }
}

async function matchNavigation(cache, request) {
  const exact = await cache.match(request, { ignoreSearch: true });
  if (exact) return exact;

  const url = new URL(request.url);
  const path = url.pathname;
  const candidates = path.endsWith('/')
    ? [`${path}index.html`]
    : [`${path}/`, `${path}/index.html`];

  for (const candidate of candidates) {
    const match = await cache.match(candidate, { ignoreSearch: true });
    if (match) return match;
  }
  return null;
}

async function handleNavigation(event) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await matchNavigation(cache, event.request);

  const update = (async () => {
    try {
      const preload = await event.preloadResponse;
      const fresh = preload || await fetch(event.request);
      if (fresh && fresh.ok) await cache.put(event.request, fresh.clone());
      return fresh || null;
    } catch {
      return null;
    }
  })();

  if (cached) {
    event.waitUntil(update);
    return cached;
  }

  const fresh = await update;
  if (fresh) return fresh;
  return (await cache.match('/')) || Response.error();
}

async function handleStatic(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  try {
    const fresh = await fetch(request);
    if (fresh.ok) await cache.put(request, fresh.clone());
    return fresh;
  } catch {
    return Response.error();
  }
}

async function handleApi(request) {
  const cache = await caches.open(API_CACHE);
  const cached = await cache.match(request);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);

  try {
    const fresh = await fetch(request, { signal: controller.signal });
    clearTimeout(timeout);
    if (fresh.ok) {
      await cache.put(request, fresh.clone());
      await trimCache(API_CACHE, API_LIMIT);
    }
    return fresh;
  } catch {
    clearTimeout(timeout);
    return cached || Response.error();
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(warmCoreCache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(STATIC_PREFIX) && key !== STATIC_CACHE)
      .map((key) => caches.delete(key)));

    if ('navigationPreload' in self.registration) {
      try { await self.registration.navigationPreload.enable(); } catch {}
    }

    await warmCoreCache();
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  if (API_ORIGINS.has(url.origin)) {
    event.respondWith(handleApi(event.request));
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(handleNavigation(event));
    return;
  }

  event.respondWith(handleStatic(event.request));
});

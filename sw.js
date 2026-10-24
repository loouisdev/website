const CACHE = 'loouis-launcher-v22';
const CORE = [
  '/', '/index.html', '/styles.css', '/app.js', '/manifest.webmanifest', '/logo.png', '/icon.svg', '/icon-192.png', '/icon-512.png',
  '/app-common.css', '/app-common.js',
  '/legal.css', '/legal/', '/legal/index.html', '/privacy/', '/privacy/index.html', '/cookies/', '/cookies/index.html', '/terms/', '/terms/index.html',
  '/travel-tools.css', '/productivity-tools.css', '/sport-tools.css',
  '/house-tools.css',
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

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (event.request.mode === 'navigate') {
      try {
        const fresh = await fetch(event.request);
        if (fresh.ok) await cache.put(event.request, fresh.clone());
        return fresh;
      } catch {
        return (await cache.match(event.request)) || (await cache.match('/')) || Response.error();
      }
    }
    const cached = await cache.match(event.request);
    if (cached) return cached;
    try {
      const fresh = await fetch(event.request);
      if (fresh.ok) await cache.put(event.request, fresh.clone());
      return fresh;
    } catch {
      return (await cache.match('/')) || Response.error();
    }
  })());
});
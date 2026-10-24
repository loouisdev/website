const CACHE = 'loouis-launcher-v20';
const CORE = [
  '/', '/index.html', '/styles.css', '/app.js', '/manifest.webmanifest', '/logo.png', '/icon.svg', '/icon-192.png', '/icon-512.png',
  '/legal.css', '/legal/', '/legal/index.html', '/privacy/', '/privacy/index.html', '/cookies/', '/cookies/index.html', '/terms/', '/terms/index.html',
  '/travel-tools.css', '/productivity-tools.css', '/sport-tools.css',
  '/tripcheck/', '/tripcheck/index.html', '/tripcheck/styles.css', '/tripcheck/app.js', '/tripcheck/tools.js', '/tripcheck/icon.svg',
  '/packcheck/', '/packcheck/index.html',
  '/weatherpack/', '/weatherpack/index.html',
  '/hotelcheck/', '/hotelcheck/index.html',
  '/homecheck/', '/homecheck/index.html',
  '/traveldocs/', '/traveldocs/index.html',
  '/citystarter/', '/citystarter/index.html',
  '/onedaycheck/', '/onedaycheck/index.html',
  '/focustimer/', '/focustimer/index.html',
  '/taskflow/', '/taskflow/index.html',
  '/dayplan/', '/dayplan/index.html',
  '/habitcheck/', '/habitcheck/index.html',
  '/weekplan/', '/weekplan/index.html',
  '/pacecalc/', '/pacecalc/index.html',
  '/splitcheck/', '/splitcheck/index.html',
  '/raceplan/', '/raceplan/index.html',
  '/tracktimer/', '/tracktimer/index.html',
  '/trainingcheck/', '/trainingcheck/index.html',
  '/meetcheck/', '/meetcheck/index.html',
  '/warmup/', '/warmup/index.html',
  '/recoverycheck/', '/recoverycheck/index.html',
  '/racebag/', '/racebag/index.html'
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

// Retires the earlier broad-scope launcher worker without touching other site caches.
self.addEventListener("install", event => {
  event.waitUntil(self.skipWaiting());
});
self.addEventListener("activate", event => {
  event.waitUntil(self.registration.unregister());
});
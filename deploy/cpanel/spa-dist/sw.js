// Minimal service worker: it makes the admin installable. It does not cache
// anything, so visitors always get the latest files from the server.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});

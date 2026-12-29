// Network first, so a new version shows at once; the saved copy only opens the screen when offline. Data is never cached.
const NAME = "yl-desk-1", FILES = ["./", "app.js", "store.js", "config.js", "supabase.js", "art.jpg", "icon-192.png", "manifest.webmanifest"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES))) });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== NAME).map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(NAME).then(x => x.put(e.request, c))) } return r }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

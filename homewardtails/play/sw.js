// Homeward Tails web sürümü: internetsiz oynama. Bu dosya tools/oyunu-guncelle.js ile üretilir.
const CACHE = "ht-55ee83fe98", FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ht-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const key = e.request.mode === "navigate" ? "index.html" : e.request;
  const net = caches.open(CACHE).then(c => fetch(e.request).then(r => { if (r.ok) c.put(key, r.clone()); return r; }));
  e.waitUntil(net.catch(() => {}));
  e.respondWith(caches.match(key, { ignoreSearch: true }).then(hit => hit || net));
});

// Homeward Tails web sürümü: internetsiz oynama. Bu dosya tools/oyunu-guncelle.js ile üretilir.
const CACHE = "ht-6a731253c1", FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ht-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const page = e.request.mode === "navigate", key = page ? "index.html" : e.request;
  const net = caches.open(CACHE).then(c => fetch(page ? new Request(u.href, { cache: "no-cache" }) : e.request).then(r => { if (r.ok) c.put(key, r.clone()); return r; }));
  e.waitUntil(net.catch(() => {}));
  const cached = () => caches.match(key, { ignoreSearch: true });
  if (page) e.respondWith(Promise.race([net, new Promise((_, no) => setTimeout(no, 4000))]).then(r => r.ok ? r : cached().then(h => h || r)).catch(() => cached().then(h => h || net)));
  else e.respondWith(cached().then(hit => hit || net));
});

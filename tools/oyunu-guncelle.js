// Oyunun web sürümünü siteye kopyalar ve "uygulama gibi yükle" (PWA) parçalarını ekler. Oyunun kendi dosyası değişmez.
// Kullanım: PATI=../pati-yolu node tools/oyunu-guncelle.js   (oyun her güncellendiğinde çalıştır, sonra commit)
// Not: oyuncunun kaydı tarayıcıda (localStorage "patiyolu_v1") durur; bu adres (omsu-labs.github.io/homewardtails/play/) hiç değişmemeli,
// yoksa web oyuncularının ilerlemesi yeni adreste görünmez.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { execFileSync } = require("child_process");
const PATI = path.resolve(process.env.PATI || path.join(__dirname, "..", "..", "pati-yolu"));
const OUT = path.join(__dirname, "..", "homewardtails", "play"); fs.mkdirSync(OUT, { recursive: true });
let html = fs.readFileSync(path.join(PATI, "index.html"), "utf8");
const ver = crypto.createHash("sha1").update(html).digest("hex").slice(0, 10);
let commit = ""; try { commit = execFileSync("git", ["-C", PATI, "rev-parse", "--short", "HEAD"]).toString().trim(); } catch (e) {}
let HEAD = `<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png" type="image/png">
<meta name="description" content="Homeward Tails (Pati Yolu): turn the path tiles and bring cute friends home. A cozy puzzle by Omsu Labs.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Omsu Labs">
<meta property="og:title" content="Homeward Tails (Pati Yolu): play free in your browser">
<meta property="og:description" content="Turn the path tiles and bring cute friends home. A cozy puzzle by Omsu Labs.">
<meta property="og:image" content="https://omsu-labs.github.io/assets/img/og-homewardtails-en.png">
<meta property="og:url" content="https://omsu-labs.github.io/homewardtails/play/">
<meta name="twitter:card" content="summary_large_image">
<script>/* iPhone Ana Ekran adı: Türkçe cihazda "Pati Yolu", diğerlerinde "Homeward Tails" */
if (!/^tr\\b/i.test(navigator.language || "")) { var m = document.querySelector('meta[name="apple-mobile-web-app-title"]'); if (m) m.content = "Homeward Tails"; }</script>
`;
const BODY = `<script>/* internetsiz oynama ve kaydın korunması (site sürümü ${ver}${commit ? ", oyun " + commit : ""}) */
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(function () {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});</script>
`;
// Tadımlık sınır: web'de ilk WEB_LAST bölüm (build.js) oynanır, sonrası için oyun Google Play'e yönlendirir (telefon uygulaması etkilenmez).
// Play bağlantısı build.js'teki PLAY_URL'den okunur; boşken bitiş ekranı "yakında Google Play'de" der. PLAY_URL değişince bu araç da yeniden çalıştırılır.
const BUILD = fs.readFileSync(path.join(__dirname, "build.js"), "utf8");
const WEB_LAST = +(BUILD.match(/^const WEB_LAST = (\d+);/m) || [])[1];
const PLAY_URL = (BUILD.match(/^const PLAY_URL = "([^"]*)";/m) || [])[1] || "";
if (!(WEB_LAST >= 1)) throw new Error("build.js içinde WEB_LAST bulunamadı");
HEAD += `<script>window.WEB_TRIAL = ${JSON.stringify({ last: WEB_LAST, play: PLAY_URL })};</script>\n`;
if (!html.includes("</head>") || !html.includes("</body>")) throw new Error("index.html beklenen yapıda değil");
html = html.replace("</head>", HEAD + "</head>").replace(/<\/body>(?![\s\S]*<\/body>)/, BODY + "</body>");
fs.writeFileSync(path.join(OUT, "index.html"), html);
fs.writeFileSync(path.join(OUT, "manifest.webmanifest"), JSON.stringify({
  name: "Homeward Tails", short_name: "Homeward Tails", description: "A cozy path puzzle: turn the tiles and bring cute friends home.",
  id: "/homewardtails/play/", start_url: "./", scope: "./", display: "standalone", orientation: "portrait",
  background_color: "#bfe9cf", theme_color: "#8fd3a8", lang: "en", categories: ["games", "kids", "puzzle"],
  icons: [{ src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" }, { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
  translations: { tr: { name: "Pati Yolu", short_name: "Pati Yolu", description: "Sevimli yol bulmacası: karoları çevir, dostlarını evine ulaştır." } },
}, null, 2) + "\n");
// servis çalışanı: oyun sayfası önce internetten istenir (güncelleme hemen gelsin; 16 Ara ömer eski sürümü gördü: önbellek bir açılış geride kalıyordu),
// 4 sn'de gelmezse ya da internet yoksa önbellekten açılır. Simgeler vb. önbellekten, arkada yenilenir.
fs.writeFileSync(path.join(OUT, "sw.js"), `// Homeward Tails web sürümü: internetsiz oynama. Bu dosya tools/oyunu-guncelle.js ile üretilir.
const CACHE = "ht-${ver}", FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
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
`);
for (const [src, dst, size] of [["assets/icon-512.png", "icon-512.png", 512], ["assets/icon-512.png", "icon-192.png", 192]])
  execFileSync("convert", [path.join(PATI, src), "-resize", `${size}x${size}`, "-strip", path.join(OUT, dst)]);
console.log("oyun kopyalandı: sürüm " + ver + (commit ? " (oyun " + commit + ")" : ""));

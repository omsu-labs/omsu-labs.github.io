// Sitenin ekran görüntülerini alır ve hataları yazar: NODE_PATH=$(npm root -g) node tools/ekran.js
// Sunucu açmadan: istekler doğrudan klasördeki dosyalardan cevaplanır (GitHub Pages gibi: klasör → index.html, yoksa 404.html).
const { chromium } = require("playwright"); const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "tmp", "ekran"), B = "http://site.test/";
const TYPES = { html: "text/html; charset=utf-8", css: "text/css", js: "text/javascript", webp: "image/webp", png: "image/png", svg: "image/svg+xml", mp4: "video/mp4", webmanifest: "application/manifest+json", json: "application/json", zip: "application/zip", xml: "application/xml", txt: "text/plain" };
const PAGES = [["", "studio-en"], ["tr/", "studio-tr"], ["homewardtails/", "ht-en"], ["homewardtails/tr/", "ht-tr"], ["nope/", "404"], ["homewardtails/play/", "play"]];
const only = process.argv.slice(2);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(); let errs = 0;
  for (const [vw, vh, dpr, tag] of [[1280, 800, 1, "pc"], [390, 844, 2, "tel"]]) for (const [u, n] of PAGES) {
    if (only.length && !only.includes(n)) continue;
    const ctx = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dpr, locale: "en-US" });
    await ctx.route("http://site.test/**", r => { const u = decodeURIComponent(new URL(r.request().url()).pathname); let f = path.join(ROOT, u);
      if (u.endsWith("/")) f = path.join(f, "index.html"); let st = 200; if (!fs.existsSync(f)) { f = path.join(ROOT, "404.html"); st = 404; }
      r.fulfill({ status: st, body: fs.readFileSync(f), contentType: TYPES[path.extname(f).slice(1)] || "application/octet-stream" }); });
    const p = await ctx.newPage();
    p.on("pageerror", e => { errs++; console.log("SAYFA HATASI", n, e.message); });
    p.on("response", r => { if (r.status() >= 400 && !r.url().includes("nope")) { errs++; console.log("EKSİK", r.status(), r.url()); } });
    await p.goto(B + u, { waitUntil: "networkidle" });
    if (n !== "play") { for (let y = 0; y < 14000; y += 500) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(60); } await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1500); }
    else await p.waitForTimeout(4000);
    await p.screenshot({ path: path.join(OUT, `${tag}-${n}.png`), fullPage: n !== "play" }); await ctx.close();
  }
  await b.close(); console.log("bitti, hata:", errs);
})();

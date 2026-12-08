// Instagram/TikTok için durağan görseller: sabitlenecek tanıtım gönderileri (1080x1440, 3:4), storyler (1080x1920) ve öne çıkan kapakları.
// Dostlar oyunun kendi çizim koduyla büyük boyda çizilir (kopya çizim yok). Ekran kesitleri tools/tiktok.js kayıtlarından alınır.
// Kullanım: önce node tools/tiktok.js 1-cozebilir-misin, sonra PATI=../pati-yolu NODE_PATH=$(npm root -g) node tools/sosyal-gorsel.js [çıktı-klasörü]
const { chromium } = require("playwright"); const path = require("path"), fs = require("fs"), { execFileSync } = require("child_process");
const PATI = path.resolve(process.env.PATI || path.join(__dirname, "..", "..", "pati-yolu"));
const OUT = path.resolve(process.argv[2] || path.join(__dirname, "..", "tmp", "sosyal")); fs.mkdirSync(OUT, { recursive: true });
const TMP = path.join(__dirname, "..", "tmp", "sosyal-ham"); fs.mkdirSync(TMP, { recursive: true });
const b64 = f => "data:image/" + (f.endsWith(".png") ? "png" : f.endsWith(".svg") ? "svg+xml" : "jpeg") + ";base64," + fs.readFileSync(f).toString("base64");
// "nasıl oynanır" için üç kesit: dağınık, yol bağlanıyor, dost eve yürüyor
const FR = path.join(__dirname, "..", "tmp", "tiktok", "1-cozebilir-misin");
const CROPS = ["00080", "00180", "00262"].map(n => { const o = path.join(TMP, "k" + n + ".jpg");
  execFileSync("convert", [path.join(FR, n + ".jpg"), "-crop", "1080x840+0+640", "+repage", "-quality", "92", o]); return b64(o); });
const ICON = b64(path.join(PATI, "assets", "icon-512.png"));
const LOGO = b64(path.join(__dirname, "..", "assets", "img", "logo", "omsu-labs-yatay.svg"));

const CSS = `*{box-sizing:border-box;margin:0}#art{position:fixed;inset:0;z-index:999999;overflow:hidden;font-family:"Trebuchet MS","Segoe UI",system-ui,sans-serif;color:#3d2c1e;
 background:linear-gradient(#d8f3e1,#a8e0bd);display:flex;flex-direction:column;align-items:center;text-align:center}
 .h{font-weight:900;font-size:34px;line-height:1.08} .s{font-weight:800;font-size:17px;line-height:1.3} .pill{display:inline-block;background:#fff;border:3px solid #3d2c1e;border-radius:18px;padding:7px 14px;font-weight:800;font-size:15px;box-shadow:0 4px 0 rgba(61,44,30,.25)}
 .tag{display:inline-block;background:#3d2c1e;color:#fff;border-radius:12px;padding:4px 10px;font-weight:800;font-size:13px;letter-spacing:.5px}
 .card{background:#fffaf0;border:3px solid #3d2c1e;border-radius:22px;box-shadow:0 6px 0 rgba(61,44,30,.25)}
 .icon{border-radius:26px;border:3px solid #3d2c1e;box-shadow:0 6px 0 rgba(61,44,30,.3)}
 .pets{display:flex;align-items:flex-end;justify-content:center} .pets img{display:block}
 .dots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.55) 2px,transparent 2.5px);background-size:22px 22px;opacity:.7;z-index:-1}`;
const pets = (ids, h, gap = -8) => `<div class="pets" style="gap:0">${ids.map((i, k) => `<img src="{{P${i}}}" style="height:${h}px;margin:0 ${gap}px;${k % 2 ? "transform:translateY(-4px)" : ""}">`).join("")}</div>`;

// Her görsel: ad, CSS boyutu (x3 = gerçek piksel), içerik
const ITEMS = [
  // --- sabitlenecek 3 gönderi (3:4) ---
  ["gonderi-1-merhaba", 360, 480, `<div class="dots"></div><div style="margin-top:34px"><span class="tag">HELLO, WORLD</span></div>
    <img class="icon" src="${ICON}" style="width:112px;margin-top:18px"><div class="h" style="margin-top:14px">Meet<br>Homeward Tails</div>
    <div class="s" style="margin-top:8px;padding:0 30px">A cozy path puzzle for everyone.<br>Turn the tiles, bring cute friends home.</div>
    <div style="margin-top:auto">${pets([1, 0, 16, 2, 3], 66, 2)}</div><div style="background:#fffaf0;border-top:3px solid #3d2c1e;width:100%;padding:12px 0 16px;font-weight:800;font-size:15px">Coming soon to Google Play</div>`],
  ["gonderi-2-nasil-oynanir", 360, 480, `<div class="dots"></div><div class="h" style="margin-top:22px;font-size:30px">How to play</div>
    ${[["1", "Tap a tile to turn it", 0], ["2", "Connect the path", 1], ["3", "Watch them run home!", 2]].map(([n, txt, i]) => `
    <div class="card" style="width:316px;margin-top:10px;display:flex;align-items:center;gap:10px;padding:6px 10px 6px 6px;text-align:left">
      <img src="${CROPS[i]}" style="width:150px;height:117px;object-fit:cover;border-radius:14px;border:2px solid #3d2c1e">
      <div><div style="width:30px;height:30px;border-radius:50%;background:#ffb347;border:3px solid #3d2c1e;font-weight:900;font-size:16px;display:flex;align-items:center;justify-content:center">${n}</div>
      <div style="font-weight:900;font-size:17px;margin-top:5px;line-height:1.15">${txt}</div></div></div>`).join("")}
    <div class="s" style="margin-top:10px;font-size:14px">No timers. No rush. Just you and the path.</div>`],
  ["gonderi-3-biz-kimiz", 360, 480, `<div class="dots"></div><img src="${LOGO}" style="width:190px;margin-top:30px">
    <div class="h" style="margin-top:14px;font-size:27px">A tiny indie studio<br>making cozy games</div>
    <div class="card" style="width:300px;margin-top:16px;padding:12px 16px;text-align:left;font-weight:800;font-size:15px;line-height:1.75">
      <div>✓ No lives or energy timers</div><div>✓ No "pay to continue"</div><div>✓ Ads only if you choose to watch</div><div>✓ A story, 17 friends, 4 worlds</div></div>
    <div style="margin-top:auto;margin-bottom:-6px">${pets([4, 5, 6], 62, 6)}</div>
    <div style="background:#fffaf0;border-top:3px solid #3d2c1e;width:100%;padding:12px 0 16px;font-weight:800;font-size:15px">Follow along while we build it!</div>`],
  // --- storyler (9:16). Üst 70 ve alt 110 CSS piksel boş: Instagram yazıları oraya biner. Anket/bağlantı çıkartması için yer bırakıldı. ---
  ["story-1-merhaba", 360, 640, `<div class="dots"></div><div class="h" style="margin-top:120px;font-size:34px;padding:0 24px">Hi! We're new here</div>
    <div class="s" style="margin-top:10px;padding:0 34px">We're making a cozy puzzle game where you bring cute friends home.</div>
    <div style="margin-top:40px">${pets([0, 1, 2], 92, 6)}</div><img class="icon" src="${ICON}" style="width:96px;margin-top:34px"><div class="h" style="font-size:24px;margin-top:10px">Homeward Tails</div>`],
  ["story-2-anket", 360, 640, `<div class="dots"></div><div class="h" style="margin-top:120px;font-size:36px">Who would you<br>bring home first?</div>
    <div style="display:flex;gap:26px;margin-top:40px;align-items:flex-end">${[0, 1].map(i => `<div><img src="{{P${i}}}" style="height:130px;display:block;margin:0 auto"><div class="pill" style="margin-top:6px">{{N${i}}}</div></div>`).join("")}</div>
    `],
  ["story-3-yakinda", 360, 640, `<div class="dots"></div><span class="tag" style="margin-top:96px">COMING SOON</span><img class="icon" src="${ICON}" style="width:120px;margin-top:16px">
    <div class="h" style="margin-top:16px;font-size:36px">Homeward Tails</div><div class="s" style="margin-top:6px">on Google Play</div>
    <div style="margin-top:22px">${pets([16, 3, 7], 70, 6)}</div>
    <div class="card" style="margin-top:14px;width:290px;padding:12px"><div style="font-weight:900;font-size:19px">Can't wait?</div><div class="s" style="font-size:15px;margin-top:4px">Play free in your browser now.<br>Tap the link below!</div></div>
    `],
];
// öne çıkan kapakları: 9:16, Instagram ortadaki daireyi gösterir
const COVERS = [["kapak-oyun", "tile"], ["kapak-dostlar", 0], ["kapak-yakinda", "star"], ["kapak-hikaye", 16]];

(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 })).newPage();
  p.on("pageerror", e => console.log("HATA: " + e.message));
  await p.addInitScript(() => localStorage.setItem("patiyolu_v1", JSON.stringify({ v: 7, lang: "en", birthYear: 1990, sound: false, music: false })));
  await p.goto("file://" + path.join(PATI, "index.html")); await p.waitForTimeout(1500);
  const P = await p.evaluate(() => PETS.map((pet, i) => { const W = 520, H = 560, c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d"); drawCritter(g, W / 2, H - 30, 300, pet, i % 2 ? "happy" : "idle", 1000, 0);
    // boş kenarları kırp (yükseklik = dostun gerçek boyu olsun)
    const d = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const o = document.createElement("canvas"); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext("2d").drawImage(c, -x0, -y0);
    return { url: o.toDataURL("image/png"), en: pet.en }; }));
  const fill = h => h.replace(/\{\{P(\d+)\}\}/g, (_, i) => P[i].url).replace(/\{\{N(\d+)\}\}/g, (_, i) => P[i].en);
  await p.addStyleTag({ content: CSS });
  for (const [name, w, h, html] of ITEMS) {
    await p.setViewportSize({ width: w, height: h });
    await p.evaluate(([html]) => { let d = document.getElementById("art"); if (!d) { d = document.createElement("div"); d.id = "art"; document.body.appendChild(d); } d.innerHTML = html; }, [fill(html)]);
    await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, name + ".png") }); console.log(name);
  }
  // kapaklar: tuval üstünde çizilir
  await p.setViewportSize({ width: 360, height: 640 });
  for (const [name, what] of COVERS) {
    await p.evaluate(([what, pu]) => { const d = document.getElementById("art"); d.innerHTML = ""; d.style.background = "#a8e0bd";
      const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; c.style.cssText = "width:360px;height:640px"; d.appendChild(c); const g = c.getContext("2d");
      const cx = 540, cy = 960, R = 400; g.fillStyle = "#a8e0bd"; g.fillRect(0, 0, 1080, 1920); g.fillStyle = "#fffaf0"; g.strokeStyle = "#3d2c1e"; g.lineWidth = 22;
      g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.stroke();
      const done = () => {};
      if (what === "tile") {   // oyundaki gibi yol karosu (köşe dönüşü)
        g.save(); g.translate(cx, cy); g.rotate(-0.12); g.fillStyle = "#9bdcb2"; g.lineWidth = 18; g.beginPath(); g.roundRect(-210, -210, 420, 420, 70); g.fill(); g.save(); g.clip();
        g.strokeStyle = "#3d2c1e"; g.lineWidth = 150; g.lineCap = "butt"; g.beginPath(); g.moveTo(-210, 0); g.arc(-210, -210, 210, Math.PI / 2, 0, true); g.stroke();
        g.strokeStyle = "#f1dcb6"; g.lineWidth = 118; g.beginPath(); g.moveTo(-210, 0); g.arc(-210, -210, 210, Math.PI / 2, 0, true); g.stroke(); g.restore();
        g.strokeStyle = "#3d2c1e"; g.lineWidth = 18; g.beginPath(); g.roundRect(-210, -210, 420, 420, 70); g.stroke(); g.restore(); }
      else if (what === "star") { g.fillStyle = "#ffc94d"; g.lineWidth = 18; g.lineJoin = "round"; g.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 105 : 240; g.lineTo(cx + Math.cos(a) * r, cy + 15 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }
      else { const im = new Image(); im.onload = () => { const s = 560 / im.height; g.save(); g.beginPath(); g.arc(cx, cy, R - 11, 0, 7); g.clip(); g.drawImage(im, cx - im.width * s / 2, cy - 250, im.width * s, im.height * s); g.restore(); g.lineWidth = 22; g.strokeStyle = "#3d2c1e"; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); }; im.src = pu; }
    }, [what, typeof what === "number" ? P[what].url : null]);
    await p.waitForTimeout(400);
    const url = await p.evaluate(() => document.querySelector("#art canvas").toDataURL("image/png"));
    fs.writeFileSync(path.join(OUT, name + ".png"), Buffer.from(url.split(",")[1], "base64")); console.log(name);
  }
  await b.close();
})();

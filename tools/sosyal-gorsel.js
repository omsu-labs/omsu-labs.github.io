// Instagram/TikTok için durağan görseller: sabitlenecek tanıtım gönderileri (1080x1350, 4:5; Instagram profil ızgarası bu oranı kesmeden gösterir), storyler (1080x1920) ve öne çıkan kapakları.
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
 .safe{position:absolute;left:28px;right:28px;top:58px;bottom:58px;display:flex;flex-direction:column;align-items:center;justify-content:center}
 .ssafe{position:absolute;left:20px;right:20px;top:96px;bottom:126px;display:flex;flex-direction:column;align-items:center;justify-content:center}
 .dots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.55) 2px,transparent 2.5px);background-size:22px 22px;opacity:.7;z-index:-1}`;
const pets = (ids, h, gap = -8) => `<div class="pets" style="gap:0">${ids.map((i, k) => `<img src="{{P${i}}}" style="height:${h}px;margin:0 ${gap}px;${k % 2 ? "transform:translateY(-4px)" : ""}">`).join("")}</div>`;

// Her görsel: ad, CSS boyutu (x3 = gerçek piksel), içerik
// GÜVENLİ ALAN KURALI (Instagram, 2026): gönderiler 4:5 (1080x1350) üretilir. Yüklemede kare (1:1) kesilebilir, profil ızgarası 3:4 keser.
// Üçünün kesişimi: yanlardan 34 px, üst/alttan 135 px (CSS'te 12 ve 45) dışı kesilebilir. Yazı, logo ve dostlar SADECE .safe kutusunun içinde.
// Story: üstte ~250 px (profil adı), altta ~340 px (yanıt çubuğu) arayüz altında kalır (CSS'te 84 ve 114); içerik .ssafe içinde.
const SAFE = (inner, bottom = "") => `<div class="dots"></div>${bottom}<div class="safe">${inner}</div>`;
const SSAFE = inner => `<div class="dots"></div><div class="ssafe">${inner}</div>`;
const ITEMS = [
  // --- sabitlenecek 3 gönderi (4:5) ---
  ["gonderi-1-merhaba", 360, 450, SAFE(`<span class="tag">HELLO, WORLD</span>
    <img class="icon" src="${ICON}" style="width:74px;margin-top:10px;border-radius:20px"><div class="h" style="margin-top:8px;font-size:27px">Meet Homeward Tails</div>
    <div class="s" style="margin-top:6px;font-size:14px">A cozy path puzzle for everyone.<br>Turn the tiles, bring cute friends home.</div>
    <div style="margin-top:12px">${pets([1, 0, 16, 2, 3], 52, 3)}</div><div class="pill" style="margin-top:12px;font-size:13px">Coming soon to Google Play</div>`)],
  ["gonderi-2-nasil-oynanir", 360, 450, SAFE(`<div class="h" style="font-size:25px">How to play</div>
    ${[["1", "Tap a tile<br>to turn it", 0], ["2", "Connect<br>the path", 1], ["3", "Watch them<br>run home!", 2]].map(([n, txt, i]) => `
    <div class="card" style="width:290px;margin-top:8px;display:flex;align-items:center;gap:10px;padding:5px 8px 5px 5px;text-align:left;border-radius:18px;box-shadow:0 4px 0 rgba(61,44,30,.25)">
      <img src="${CROPS[i]}" style="width:118px;height:84px;object-fit:cover;border-radius:12px;border:2px solid #3d2c1e">
      <div style="width:28px;height:28px;flex:none;border-radius:50%;background:#ffb347;border:3px solid #3d2c1e;font-weight:900;font-size:15px;display:flex;align-items:center;justify-content:center">${n}</div>
      <div style="font-weight:900;font-size:16px;line-height:1.15">${txt}</div></div>`).join("")}`)],
  ["gonderi-3-biz-kimiz", 360, 450, SAFE(`<img src="${LOGO}" style="width:140px">
    <div class="h" style="margin-top:10px;font-size:23px">A tiny indie studio<br>making cozy games</div>
    <div class="card" style="width:280px;margin-top:12px;padding:9px 14px;text-align:left;font-weight:800;font-size:14px;line-height:1.7;border-radius:18px">
      <div>✓ No lives or energy timers</div><div>✓ No "pay to continue"</div><div>✓ Ads only if you choose to watch</div><div>✓ A story, 17 friends, 4 worlds</div></div>
    <div style="margin-top:10px">${pets([4, 5, 6], 46, 6)}</div><div class="s" style="font-size:13px;margin-top:6px">Follow along while we build it!</div>`)],
  // --- storyler (9:16) ---
  ["story-1-merhaba", 360, 640, SSAFE(`<div class="h" style="font-size:32px">Hi! We're new here</div>
    <div class="s" style="margin-top:10px;padding:0 14px">We're making a cozy puzzle game where you bring cute friends home.</div>
    <div style="margin-top:28px">${pets([0, 1, 2], 88, 6)}</div><img class="icon" src="${ICON}" style="width:84px;margin-top:28px;border-radius:22px"><div class="h" style="font-size:22px;margin-top:8px">Homeward Tails</div>`)],
  ["story-2-anket", 360, 640, SSAFE(`<div class="h" style="font-size:32px">Who would you<br>bring home first?</div>
    <div style="display:flex;gap:26px;margin-top:26px;align-items:flex-end">${[0, 1].map(i => `<div><img src="{{P${i}}}" style="height:120px;display:block;margin:0 auto"><div class="pill" style="margin-top:6px">{{N${i}}}</div></div>`).join("")}</div>
    <div style="height:110px"></div>`)],
  ["story-3-yakinda", 360, 640, SSAFE(`<span class="tag">COMING SOON</span><img class="icon" src="${ICON}" style="width:100px;margin-top:12px;border-radius:24px">
    <div class="h" style="margin-top:10px;font-size:32px">Homeward Tails</div><div class="s" style="margin-top:4px">on Google Play</div>
    <div style="margin-top:14px">${pets([16, 3, 7], 60, 6)}</div>
    <div class="card" style="margin-top:12px;width:280px;padding:10px"><div style="font-weight:900;font-size:18px">Can't wait?</div><div class="s" style="font-size:14px;margin-top:3px">Play free in your browser now.<br>Tap the link below!</div></div>
    <div style="height:62px"></div>`)],
];
// ---------- Hafta 2 (HAFTA=2) ----------
const Q = (f, crop) => { const o = path.join(TMP, path.basename(path.dirname(f)) + "-" + path.basename(f));
  execFileSync("convert", [f, "-crop", crop, "+repage", "-quality", "92", o]); return b64(o); };
const SON = path.join(__dirname, "..", "tmp", "tiktok", "h2-2-son-dokunus", "00040.jpg");
const quad = ids => SAFE(`<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%">${ids.map(i => `
  <div class="card" style="padding:8px 6px 7px;border-radius:16px;box-shadow:0 4px 0 rgba(61,44,30,.22)"><img src="{{P${i}}}" style="height:70px;display:block;margin:0 auto">
  <div style="font-weight:900;font-size:15px;margin-top:4px">{{N${i}}}</div><div style="font-weight:700;font-size:10.5px;line-height:1.25;margin-top:2px">{{S${i}}}</div></div>`).join("")}</div>`);
const ITEMS2 = [
  ["gonderi-dostlar-1-kapak", 360, 450, SAFE(`<span class="tag">SWIPE →</span><div class="h" style="margin-top:10px;font-size:30px">Meet the friends</div>
    <div class="s" style="margin-top:6px;font-size:14px">17 little friends are waiting<br>for a path home.</div>
    <div style="margin-top:14px">${pets([0, 1, 2, 3], 62, 2)}</div><div style="margin-top:2px">${pets([4, 5, 16, 10], 62, 2)}</div>`)],
  ["gonderi-dostlar-2", 360, 450, quad([0, 1, 2, 3])],
  ["gonderi-dostlar-3", 360, 450, quad([4, 5, 6, 7])],
  ["gonderi-dostlar-4", 360, 450, quad([8, 9, 10, 11])],
  ["gonderi-dostlar-5", 360, 450, quad([12, 13, 14, 15])],
  ["gonderi-dostlar-6-sen", 360, 450, SAFE(`<div class="h" style="font-size:24px">...and Breezy!</div><img src="{{P16}}" style="height:120px;margin-top:10px">
    <div class="s" style="font-size:13px;margin-top:4px;padding:0 20px">{{S16}}</div>
    <div class="card" style="margin-top:14px;padding:10px 16px;font-weight:900;font-size:18px">Which one are you?</div><div class="s" style="font-size:13px;margin-top:8px">Tell us in the comments!</div>`)],
  ["story-h2-1-gece-gunduz", 360, 640, SSAFE(`<div class="h" style="font-size:32px">Day or night?</div><div class="s" style="margin-top:6px">How do you like your puzzles?</div>
    <div style="display:flex;gap:16px;margin-top:22px"><div class="card" style="width:140px;padding:10px;background:linear-gradient(#bfe9ff,#fff6d0)"><img src="{{P0}}" style="height:90px"><div style="font-weight:900;font-size:16px;margin-top:4px">Sunny day</div></div>
    <div class="card" style="width:140px;padding:10px;background:linear-gradient(#1f2a4d,#3b4a7a);color:#fff"><img src="{{P6}}" style="height:90px"><div style="font-weight:900;font-size:16px;margin-top:4px">Starry night</div></div></div>
    <div style="height:110px"></div>`)],
  ["story-h2-2-bilmece", 360, 640, SSAFE(`<span class="tag">QUIZ</span><div class="h" style="font-size:28px;margin-top:8px">One tap left.<br>Which tile?</div>
    <img src="${Q(SON, "1080x900+0+600")}" style="width:300px;margin-top:12px;border-radius:18px;border:3px solid #3d2c1e">
    <div class="s" style="margin-top:8px;font-size:13px">Answer in our latest video!</div><div style="height:70px"></div>`)],
  ["story-h2-3-yakinda", 360, 640, SSAFE(`<img class="icon" src="${ICON}" style="width:96px;border-radius:24px"><div class="h" style="font-size:30px;margin-top:10px">We're getting close!</div>
    <div class="s" style="margin-top:6px;padding:0 10px">Homeward Tails is coming to Google Play soon. Follow along!</div>
    <div style="margin-top:16px">${pets([1, 0, 2], 70, 6)}</div><div style="height:90px"></div>`)],
];
const LIST = process.env.HAFTA === "2" ? ITEMS2 : ITEMS;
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
    return { url: o.toDataURL("image/png"), en: pet.en, st: pet.storyEn }; }));
  const fill = h => h.replace(/\{\{P(\d+)\}\}/g, (_, i) => P[i].url).replace(/\{\{N(\d+)\}\}/g, (_, i) => P[i].en).replace(/\{\{S(\d+)\}\}/g, (_, i) => P[i].st);
  await p.addStyleTag({ content: CSS });
  for (const [name, w, h, html] of LIST) {
    await p.setViewportSize({ width: w, height: h });
    await p.evaluate(([html]) => { let d = document.getElementById("art"); if (!d) { d = document.createElement("div"); d.id = "art"; document.body.appendChild(d); } d.innerHTML = html; }, [fill(html)]);
    await p.waitForTimeout(300);
    // denetim: görünen her öğe güvenli alanın içinde mi? (gönderi: kesişim alanı, story: arayüz dışı alan)
    const bad = await p.evaluate(([w, h]) => { const story = h > 600, z = story ? { l: 8, r: w - 8, t: 84, b: h - 114 } : { l: 12, r: w - 12, t: 45, b: h - 45 }, out = [];
      document.querySelectorAll("#art .safe *, #art .ssafe *").forEach(e => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return;
        if (r.left < z.l - 0.5 || r.right > z.r + 0.5 || r.top < z.t - 0.5 || r.bottom > z.b + 0.5) out.push(e.tagName + " " + (e.textContent || "").slice(0, 30) + " " + [r.left, r.top, r.right, r.bottom].map(Math.round)); });
      return out; }, [w, h]);
    if (bad.length) { console.log("GÜVENLİ ALAN DIŞI:", name, bad); process.exitCode = 1; }
    await p.screenshot({ path: path.join(OUT, name + ".png") }); console.log(name, bad.length ? "SORUNLU" : "güvenli alan tamam");
  }
  // kapaklar: tuval üstünde çizilir
  await p.setViewportSize({ width: 360, height: 640 });
  for (const [name, what] of (process.env.HAFTA === "2" ? [] : COVERS)) {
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

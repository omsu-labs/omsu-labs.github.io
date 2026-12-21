// Paylaşım görselleri (og-*.png, 1200x630) ve küçük ikonları üretir: NODE_PATH=$(npm root -g) node tools/gorseller.js
const { chromium } = require("playwright"); const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, ".."), A = "file://" + ROOT + "/assets/";
const svg = fs.readFileSync(path.join(ROOT, "assets/img/favicon.svg"), "utf8");
const word = fs.readFileSync(path.join(ROOT, "assets/img/logo/omsu-labs-yatay.svg"), "utf8").replace("<svg ", '<svg style="width:330px;height:auto" ');
const square = fs.readFileSync(path.join(ROOT, "assets/img/logo/omsu-simge-kare.svg"), "utf8");
const card = (title, sub, icon, pets, shot) => `<!DOCTYPE html><html><head><link rel="stylesheet" href="${A}css/site.css"><style>
body{margin:0;width:1200px;height:630px;overflow:hidden;background:linear-gradient(180deg,#c9f0ff,#dff6ea);position:relative}
.t{position:absolute;left:70px;top:70px;width:700px}.t h1{font-size:76px;margin:0 0 18px}.t p{font-size:28px;color:#6b5848;font-weight:700;margin:0}
.b{display:flex;align-items:center;gap:16px;font-weight:900;font-size:34px;margin-bottom:34px}.b svg,.b img{width:70px;height:70px}.b img{border-radius:18px;border:3px solid #3d2c1e}
.h{position:absolute;left:-40px;right:-40px;bottom:-120px;height:260px;border-radius:50%;background:#8fd3a8;border-top:4px solid #3d2c1e}
.p{position:absolute;right:40px;bottom:36px;display:flex;align-items:flex-end}.p img{width:160px;margin-left:-24px}.p img:nth-child(2){width:190px}
.ph{position:absolute;right:150px;top:44px;width:250px;height:470px;border:9px solid #3d2c1e;border-radius:38px;overflow:hidden;transform:rotate(5deg);box-shadow:0 10px 0 rgba(61,44,30,.25);background:#fde7d4}.ph img{width:100%;height:100%;object-fit:cover}
.withshot .p{right:20px}.withshot .p img{width:130px}.withshot .p img:nth-child(2){width:150px}
</style></head><body class="${shot ? "withshot" : ""}"><div class="h"></div>${shot ? `<div class="ph"><img src="${A}${shot}"></div>` : ""}<div class="t"><div class="b">${icon}</div><h1>${title}</h1><p>${sub}</p></div>
<div class="p">${pets.map(i => `<img src="${A}img/dostlar/${i}.webp">`).join("")}</div></body></html>`;
const OG = {
  "studio-en": ["Small games with big hearts.", "Cozy, relaxing games for everyone.", word, [1, 6, 3]],
  "studio-tr": ["Küçük oyunlar, kocaman kalpler.", "Herkes için sevimli, rahatlatıcı oyunlar.", word, [1, 6, 3]],
  "homewardtails-en": ["Turn the path. Bring them home.", "A cozy, satisfying puzzle. Play free in your browser.", `<img src="${A}img/homewardtails-icon.webp"><span>Homeward Tails</span>`, [2, 12, 9], "img/oyun-koy-en.webp"],
  "homewardtails-tr": ["Yolu çevir, dostunu evine ulaştır.", "Keyifli bir bulmaca. Tarayıcıda ücretsiz oyna.", `<img src="${A}img/homewardtails-icon.webp"><span>Pati Yolu</span>`, [2, 12, 9], "img/oyun-koy-tr.webp"],
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [k, [t, s, ic, pets, shot]] of Object.entries(OG)) { fs.writeFileSync(path.join(ROOT, "assets/_og.html"), card(t, s, ic, pets, shot)); await p.goto(A + "_og.html");
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);   // başlık yazı tipi (Baloo 2) yüklenmeden çekilirse düz yazı tipiyle çıkıyordu
    await p.screenshot({ path: path.join(ROOT, `assets/img/og-${k}.png`) }); }
  for (const [n, size, bg] of [["favicon-32.png", 32, "transparent"], ["apple-touch-icon.png", 180, "#fff7ef"]]) {
    const q = await b.newPage({ viewport: { width: size, height: size } }); const src = bg === "transparent" ? svg : square;
    await q.setContent(`<body style="margin:0;background:${bg}">${src.replace("<svg ", `<svg width="${size}" height="${size}" style="display:block" `)}</body>`);
    await q.screenshot({ path: path.join(ROOT, "assets/img", n), omitBackground: bg === "transparent" }); await q.close(); }
  fs.rmSync(path.join(ROOT, "assets/_og.html"), { force: true }); await b.close(); console.log("görseller hazır");
})();

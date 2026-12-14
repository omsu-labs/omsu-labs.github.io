// Oyundaki tüm dostları şeffaf PNG olarak çizer (oyunun kendi çizim kodu kullanılır, kopya çizim yok).
// Siteye yeni dost eklerken: convert N.png -trim +repage -resize x240 -background none -gravity south -extent 240x250 -quality 90 N.webp (eski webp'ler aynı kalır, png'ler silinir)
// Kullanım: PATI=../pati-yolu NODE_PATH=$(npm root -g) node tools/dostlar.js
const { chromium } = require("playwright"); const path = require("path"), fs = require("fs");
const PATI = path.resolve(process.env.PATI || path.join(__dirname, "..", "..", "pati-yolu"));
const OUT = path.join(__dirname, "..", "assets", "img", "dostlar");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.addInitScript(() => localStorage.setItem("patiyolu_v1", JSON.stringify({ v: 5, lang: "en", birthYear: 1990, sound: false, music: false })));
  await p.goto("file://" + path.join(PATI, "index.html")); await p.waitForTimeout(1500);
  const list = await p.evaluate(() => PETS.map((pet, i) => { const W = 520, H = 560, c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d"); drawCritter(g, W / 2, H - 30, 300, pet, i % 4 === 1 ? "happy" : "idle", 1000, 0);
    return { i, kind: pet.kind, tr: pet.name, en: pet.en, storyTr: pet.story, storyEn: pet.storyEn, url: c.toDataURL("image/png") }; }));
  fs.mkdirSync(OUT, { recursive: true });
  for (const d of list) fs.writeFileSync(path.join(OUT, `${d.i + 1}.png`), Buffer.from(d.url.split(",")[1], "base64"));
  fs.writeFileSync(path.join(__dirname, "dostlar.json"), JSON.stringify(list.map(({ url, ...r }) => r), null, 1));
  console.log(list.length + " dost çizildi"); await b.close();
})();

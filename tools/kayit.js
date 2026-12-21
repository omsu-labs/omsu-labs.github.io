// Oyundan site için kısa kesitler (video) ve görseller kaydeder.
// Kullanım: PATI=../pati-yolu NODE_PATH=$(npm root -g) node tools/kayit.js [tr|en]
// Çıktı: tmp/ham/*.webm (ham kayıt). Sonra tools/kesit-isle.sh mp4/webp'ye çevirir.
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const PATI = path.resolve(process.env.PATI || path.join(__dirname, "..", "..", "pati-yolu"));
const FILE = "file://" + path.join(PATI, "index.html");
const OUT = path.join(__dirname, "..", "tmp", "ham"); fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.argv.slice(2);
const W = 390, H = 720, FPS = 30;
const SAVE = lang => JSON.stringify({ v: 5, lang, best: 64, treats: 240, birthYear: 1990, sound: false, music: false, vibrate: false, seenRegion: 9,
  stars: Object.fromEntries(Array.from({ length: 63 }, (_, i) => [i + 1, i % 7 === 3 ? 2 : 3])), login: { last: 999999, n: 3 },
  daily: { last: 999999, streak: 6, days: 12, best: 6 }, stickers: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  village: { items: ["fence", "flowers", "mushrooms", "bench", "lamp", "pond", "tree", "swing", "balloon", "windmill", "fountain", "rainbow"], spent: 0, love: { 0: 5, 1: 3 } },
  hats: { owned: ["bow", "party", "winter", "flower", "crown"], on: { 0: "party", 2: "bow" } }, helpers: { trail: 2, lantern: 2, gift: { trail: 1, lantern: 1 } } });
// videoda parmak dokunuşu görünsün diye küçük halka (sadece kayıtta)
const TAP = `window.__tap=(x,y)=>{const d=document.createElement('div');d.style.cssText='position:fixed;z-index:99999;pointer-events:none;left:'+(x-22)+'px;top:'+(y-22)+'px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid rgba(61,44,30,.55);transition:transform .35s ease-out,opacity .35s ease-out';document.body.appendChild(d);requestAnimationFrame(()=>{d.style.transform='scale(1.5)';d.style.opacity='0'});setTimeout(()=>d.remove(),450)};`;
const quiet = "document.getElementById('toast').style.display='none';";

async function tap(p, x, y, wait = 380) { await p.evaluate(([x, y]) => window.__tap(x, y), [x, y]); await p.mouse.click(x, y); await p.step(wait); }
// bölümdeki yanlış karoları gerçek dokunuşlarla çevirir. Dokunuş sırası, yol ancak son dokunuşta tamamlanacak
// ve tüm ödüller yola bağlı kalacak biçimde seçilir (yoksa dost erken yola çıkıp ödül kaçırabiliyor).
// tapTime verilirse dokunuş arası, toplam dokunuş süresi tapTime ms olacak şekilde ayarlanır.
async function solveByTaps(p, wait, tapTime) {
  const taps = await p.evaluate(() => { const r = cv.getBoundingClientRect();
    const todo = [];
    for (const [rr, cc] of L.path) { const t = L.grid[rr][cc]; if (FIXED[t.type]) continue;
      const save = t.k; let k = 0; while (maskOf(t) !== t.sol && k < 4) { t.k++; k++; } t.k = save; L._tr = null;
      if (k % 4) todo.push({ rr, cc, k: k % 4, treat: !!t.treat }); }
    const ok = order => { const saves = order.map(o => L.grid[o.rr][o.cc].k); const seq = order.flatMap(o => Array(o.k).fill(o)); let good = true;
      seq.forEach((o, i) => { if (!good) return; L.grid[o.rr][o.cc].k++; L._tr = null; const tr = traceC(L);
        if (i < seq.length - 1 && tr.route) good = false;
        if (i === seq.length - 1) { let got = 0; L.grid.forEach((row, a) => row.forEach((t, b) => { if (t.treat && tr.conn.has(a * L.n + b)) got++; })); if (!tr.route || got !== L.treats) good = false; } });
      order.forEach((o, i) => { L.grid[o.rr][o.cc].k = saves[i]; }); L._tr = null; return good; };
    const tries = [todo, [...todo].reverse(), [...todo.filter(o => o.treat), ...todo.filter(o => !o.treat)], [...todo.filter(o => o.treat), ...todo.filter(o => !o.treat).reverse()]];
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 200; i++) tries.push([...todo].sort(() => rnd() - 0.5));
    const best = tries.find(ok) || todo;
    const out = []; for (const o of best) { const [x, y] = cellCenter(o.rr, o.cc); for (let i = 0; i < o.k; i++) out.push([r.left + x, r.top + y]); }
    return out; });
  if (tapTime) wait = Math.round(tapTime / taps.length);
  for (const [x, y] of taps) await tap(p, x, y, wait);
}
const CLIPS = {
  // 1) bir bölümü dokunarak çözmek, dost eve yürür
  cozum: async p => { await p.evaluate(quiet + "hideAll();startLevel(27)"); await p.step(1200); await solveByTaps(p, 420, 5880); await p.step(5200); },
  // 2) zor bölüm: köprü ve taşlar
  kopru: async p => { await p.evaluate(quiet + "hideAll();startLevel(44)"); await p.step(1200); await solveByTaps(p, 330, 10370); await p.step(5000); },
  // 3) dostların köyü
  koy: async p => { await p.evaluate("openVillage()"); await p.step(6500); },
  // 4) dünya haritası kaydırma
  harita: async p => { await p.evaluate("openWorld()"); await p.step(1200); await p.mouse.move(W / 2, H / 2);
    for (let i = 0; i < 40; i++) { await p.mouse.wheel(0, -40); await p.step(60); } await p.step(800); },
  // 5) şapka dolabı
  sapka: async p => { await p.evaluate("openWardrobe(1)"); await p.step(900);
    for (let k = 0; k < 5; k++) { const pts = await p.evaluate(() => [...document.querySelectorAll("#hatGrid .shopItem")].filter(b => /✓/.test(b.textContent))
        .map(b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
      const q = pts[k % pts.length]; if (q) await tap(p, q[0], q[1], 1100); } await p.step(600); },
  // 6) ana ekran
  menu: async p => { await p.evaluate("show('menu')"); await p.step(6000); },
};
(async () => {
  const b = await chromium.launch();
  for (const lang of ["tr", "en"]) for (const [name, fn] of Object.entries(CLIPS)) {
    if (ONLY.length && !ONLY.includes(name) && !ONLY.includes(lang)) continue;
    const dir = path.join(OUT, lang + "-" + name); fs.rmSync(dir, { recursive: true, force: true });
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, locale: lang === "tr" ? "tr-TR" : "en-US" });
    const p = await ctx.newPage(); p.on("pageerror", e => console.log("HATA: " + e.message));
    await p.addInitScript(s => localStorage.setItem("patiyolu_v1", s), SAVE(lang)); await p.addInitScript(TAP);
    // sahte saat: oyun zamanı kare kare ilerletilir, her kare 2x çözünürlükte çekilir (akıcı 30 kare/sn video)
    await p.clock.install(); await p.goto(FILE); await p.clock.runFor(3600); await p.waitForTimeout(200);
    fs.mkdirSync(dir, { recursive: true }); let n = 0;
    p.step = async ms => { for (let t = 0; t < ms; t += 1000 / FPS) { await p.clock.runFor(1000 / FPS);
      await p.screenshot({ path: path.join(dir, String(n++).padStart(5, "0") + ".png") }); } };
    await fn(p); await p.screenshot({ path: path.join(OUT, `${lang}-${name}-son.png`) }); await ctx.close();
    console.log("kaydedildi", lang, name, n, "kare", (n / FPS).toFixed(1), "sn");
  }
  await b.close();
})();

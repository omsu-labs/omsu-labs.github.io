// TikTok / Reels / Shorts için dikey (1080x1920) kısa videolar kaydeder: oyunun kendi görüntüsü VE kendi sesi.
// Kullanım: PATI=../pati-yolu NODE_PATH=$(npm root -g) node tools/tiktok.js [video-adı ...]
// Çıktı: tmp/tiktok/<ad>/kareler (jpg) + <ad>.wav. Sonra: sh tools/tiktok-isle.sh  → tmp/tiktok/<ad>.mp4
//
// Nasıl çalışır:
// - Sahte saat: oyun zamanı kare kare ilerletilir, her kare çekilir (akıcı 30 kare/sn, bilgisayar yavaş olsa bile).
// - Ses: oyun sesleri cihazda üretiliyor (Web Audio). Gerçek ses kartı yerine "çevrim dışı" bir ses bağlamı veriyoruz,
//   saatini sahte saate bağlıyoruz; kayıt bitince bütün ses tek seferde WAV olarak üretilir. Böylece ses görüntüyle birebir eşleşir.
// - Yazılar (kanca, kapanış kartı) sayfaya geçici olarak eklenir; oyunun dosyası değişmez.
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const PATI = path.resolve(process.env.PATI || path.join(__dirname, "..", "..", "pati-yolu"));
const FILE = "file://" + path.join(PATI, "index.html");
const OUT = path.join(__dirname, "..", "tmp", "tiktok"); fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.argv.slice(2);
const W = 360, H = 640, DPR = 3, FPS = 30, AUDIO_SEC = 50;
const ICON = "data:image/png;base64," + fs.readFileSync(path.join(PATI, "assets", "icon-512.png")).toString("base64");

const SAVE = (lang, best, extra = {}) => JSON.stringify(Object.assign({ v: 7, lang, best, treats: 180, birthYear: 1990, sound: true, music: true, vibrate: false,
  sfxVol: 80, musicVol: 55, seenRegion: 9, stars: Object.fromEntries(Array.from({ length: best - 1 }, (_, i) => [i + 1, 3])), login: { last: 999999, n: 3 },
  daily: { last: 999999, streak: 4, days: 6, best: 4 }, story: { seen: [0, 10, 30, 60, 90, 120] }, coach: { seen: ["hint", "lantern", "trail", "tile_stone", "tile_bridge", "tile_twin", "tile_block", "tile_arrow"] },
  helpers: { trail: 2, lantern: 2, gift: { trail: 1, lantern: 1 } } }, extra));

// sayfaya eklenen yardımcılar: dokunuş halkası, kanca yazısı, kapanış kartı, sahte-saatli ses
const INIT = `(() => {
  window.__tap = (x, y) => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;z-index:99999;pointer-events:none;left:' + (x - 22) + 'px;top:' + (y - 22) + 'px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid rgba(61,44,30,.55);transition:transform .35s ease-out,opacity .35s ease-out'; document.body.appendChild(d); requestAnimationFrame(() => { d.style.transform = 'scale(1.5)'; d.style.opacity = '0' }); setTimeout(() => d.remove(), 450) };
  window.__cap = (txt, top, now) => { let d = document.getElementById('__cap'); if (!txt) { if (d) { d.style.opacity = 0; d.style.transform = 'translateX(-50%) scale(.9)'; } return; }
    if (!d) { d = document.createElement('div'); d.id = '__cap'; document.body.appendChild(d); }
    d.style.cssText = 'position:fixed;z-index:99998;pointer-events:none;left:50%;top:' + (top || 13) + '%;transform:translateX(-50%) scale(.85);opacity:0;width:86%;text-align:center;font:900 27px/1.15 "Trebuchet MS","Segoe UI",system-ui,sans-serif;color:#fff;background:rgba(61,44,30,.82);border:3px solid #fff;border-radius:22px;padding:12px 14px;box-shadow:0 6px 0 rgba(61,44,30,.35);transition:transform .25s cubic-bezier(.3,1.6,.5,1),opacity .2s';
    d.textContent = txt; if (now) { d.style.transition = 'none'; d.style.opacity = 1; d.style.transform = 'translateX(-50%) scale(1)'; return; }   // now: ilk karede tam görünür (açılış yazısı)
    requestAnimationFrame(() => { d.style.opacity = 1; d.style.transform = 'translateX(-50%) scale(1)'; }); };
  window.__end = (l1, l2, l3, l4) => { const d = document.createElement('div'); d.id = '__endCard'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:linear-gradient(#bfe9cf,#8fd3a8);opacity:0;transition:opacity .35s;font-family:"Trebuchet MS","Segoe UI",system-ui,sans-serif;color:#3d2c1e;text-align:center;padding:0 30px;padding-bottom:90px';
    d.innerHTML = '<img src="${ICON}" style="width:150px;height:150px;border-radius:34px;border:4px solid #3d2c1e;box-shadow:0 8px 0 rgba(61,44,30,.3);transform:scale(.6);transition:transform .45s cubic-bezier(.3,1.6,.5,1)"><div style="font-weight:900;font-size:36px;margin-top:10px">' + l1 + '</div><div style="font-weight:800;font-size:21px">' + l2 + '</div><div style="font-weight:700;font-size:17px;background:#fff;border:3px solid #3d2c1e;border-radius:16px;padding:8px 14px;margin-top:8px">' + l3 + '</div>' + (l4 ? '<div style="font-weight:800;font-size:16px;margin-top:14px;opacity:.85">' + l4 + '</div>' : '');
    document.body.appendChild(d); requestAnimationFrame(() => { d.style.opacity = 1; d.querySelector('img').style.transform = 'scale(1)'; }); };
  // ses: gerçek ses kartı yerine çevrim dışı bağlam; saati sahte saate bağlı
  const Off = window.OfflineAudioContext;
  function Fake() { const ctx = new Off(2, 44100 * ${AUDIO_SEC}, 44100), t0 = performance.now();
    Object.defineProperty(ctx, 'currentTime', { get: () => (performance.now() - t0) / 1000 });
    Object.defineProperty(ctx, 'state', { get: () => 'running' }); ctx.resume = () => Promise.resolve();
    window.__ac = { ctx, t0 }; return ctx; }
  window.AudioContext = Fake; window.webkitAudioContext = Fake;
})();`;

// Kamera (14 Ara, açılış araştırması: ilk karede dostun yüzü büyük olsun, üst menü görünmesin).
// #app'e dönüşüm uygulanır; hedefler her karede yeniden hesaplanır, yani yürüyen dostu takip eder. Yazılar ve kapanış kartı #app dışında, etkilenmez.
const CAM = `(() => {
  let cur = null, mv = null;
  const ID = () => ({ s: 1, f: [innerWidth / 2, innerHeight / 2], c: [innerWidth / 2, innerHeight / 2] });
  const tgt = n => { const r = { left: cv.offsetLeft, top: cv.offsetTop }, Wd = innerWidth, H = innerHeight, c = layout.cell;
    const petP = () => { let x = cellCenter(L.start, layout.petX)[0], y = cellCenter(L.start, -0.5)[1];
      if (walker) { const P = walker.pts, i = Math.min(walker.i, P.length - 1), a = P[i], b = P[Math.min(i + 1, P.length - 1)], k = i >= P.length - 1 ? 0 : walker.f; x = a[0] + (b[0] - a[0]) * k; y = a[1] + (b[1] - a[1]) * k; }
      return [r.left + x, r.top + y + c * 0.15]; };
    if (n === 'pet') return { s: 2.5, f: petP(), c: [Wd / 2, H * 0.56] };
    if (n === 'home') { const [ex, ey] = cellCenter(L.end, L.n + 0.12); return { s: 2.3, f: [r.left + ex - c * 0.3, r.top + ey], c: [Wd / 2, H * 0.56] }; }
    // tahta: ölçek 1 (oyunun dokunuş hesabı yakınlaştırmayı bilmiyor; ölçek 1'de dokunuşlar doğru kareye gider), üst menü gizli
    return ID(); };
  const apply = v => { const a = document.getElementById('app'), Wd = innerWidth, H = innerHeight; let tx = v.c[0] - v.s * v.f[0], ty = v.c[1] - v.s * v.f[1];
    tx = Math.min(0, Math.max(Wd - v.s * Wd, tx)); ty = Math.min(0, Math.max(H - v.s * H, ty));   // #app dışı (boş arka plan) asla görünmesin
    a.style.transformOrigin = '0 0'; a.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + v.s + ')'; };
  const lerp = (a, b, k) => ({ s: a.s + (b.s - a.s) * k, f: [a.f[0] + (b.f[0] - a.f[0]) * k, a.f[1] + (b.f[1] - a.f[1]) * k], c: [a.c[0] + (b.c[0] - a.c[0]) * k, a.c[1] + (b.c[1] - a.c[1]) * k] });
  const loop = () => { if (!mv) return; const k0 = Math.min(1, (performance.now() - mv.t0) / mv.d), k = k0 < 0.5 ? 2 * k0 * k0 : 1 - Math.pow(-2 * k0 + 2, 2) / 2;
    cur = lerp(mv.from, tgt(mv.n), k); apply(cur); requestAnimationFrame(loop); };
  // tahtadaki bir hücrenin ekrandaki yeri (kamera yakınlaştırmışsa da doğru: dokunuşlar yanlış kareye gitmesin)
  window.__cellXY = (r, c) => { const R = cv.getBoundingClientRect(), k = R.width / cv.clientWidth, [x, y] = cellCenter(r, c); return [R.left + x * k, R.top + y * k]; };
  window.__cam = (n, ms) => { ['bar', 'helpers'].forEach(i => document.getElementById(i).style.visibility = n ? 'hidden' : '');
    if (!n) { mv = null; cur = null; document.getElementById('app').style.transform = ''; return; }
    const run = !mv; mv = { n, from: cur || ID(), t0: performance.now(), d: Math.max(1, ms || 0) }; if (!ms) { cur = tgt(n); apply(cur); } if (run) requestAnimationFrame(loop); };
})();`;
const cam = (p, n, ms = 0) => p.evaluate(([n, ms]) => window.__cam(n, ms), [n, ms]);

async function tap(p, x, y, wait = 380) { await p.evaluate(([x, y]) => window.__tap(x, y), [x, y]); await p.mouse.click(x, y); await p.step(wait); }
// bölümdeki yanlış karoları gerçek dokunuşlarla çevirir
async function tapsToSolve(p) {
  return p.evaluate(() => { const r = cv.getBoundingClientRect(), out = [];
    for (const [rr, cc] of L.path) { const t = L.grid[rr][cc]; if (FIXED[t.type]) continue; let k = 0;
      const save0 = t.k; while (maskOf(t) !== t.sol && k < 4) { t.k++; k++; } t.k = save0; L._tr = null;
      const [x, y] = window.__cellXY(rr, cc); for (let i = 0; i < (k % 4); i++) out.push([x, y]); }
    return out; });
}
// İkiz karolar birbirini döndürdüğü için tek tur yetmeyebilir (13 Ara: lunapark videosu 2 karo eksik bitti); bölüm bitene kadar tekrar.
const playing = p => p.evaluate(() => state === "play");
async function solve(p, wait) { for (let r = 0; r < 4 && await playing(p); r++) for (const [x, y] of await tapsToSolve(p)) { if (!await playing(p)) break; await tap(p, x, y, wait); } }
// insan gibi sakin çözüm: dokunuşlar arası ~0,45-0,55 sn, her 4 dokunuşta bir kısa "düşünme" molası (sabit desen, her kayıtta aynı)
// kazanma penceresi açılmadan bekle (dost varsın, konfeti görünsün; ardından kapanış kartı gelecek)
async function stepNoWin(p, ms) { for (let t = 0; t < ms; t += 100) { await p.evaluate(() => clearTimeout(winT)); await p.step(Math.min(100, ms - t)); } }
// Dost evine varana kadar bekle (sabit süre bazen yetmiyordu: karlı 2. ve 3. günde dost eve varmadan sahne kesiliyordu), sonra konfeti için kısa bekleme
async function stepArrive(p, extra = 1000, max = 9000) { for (let t = 0; t < max; t += 100) { if (await p.evaluate(() => state === "won" || !walker || walker.i >= walker.pts.length - 1)) break; await stepNoWin(p, 100); } await stepNoWin(p, extra); }
const CALM = [460, 420, 520, 850, 480, 440, 500, 760];
async function solveCalm(p, wait0 = 450) { await p.step(wait0); let i = 0; for (let r = 0; r < 4 && await playing(p); r++) for (const [x, y] of await tapsToSolve(p)) { if (!await playing(p)) break; await tap(p, x, y, CALM[i++ % CALM.length]); } }
// bölüm kartı olmadan doğrudan bölüm; geçiş/ipucu yazısı söner diye 0,7 sn kayıtsız bekler (ilk kare temiz olsun)
const go = async (p, l) => { await p.evaluate(l => { toast = () => {}; clearTimeout(winT); __cap(null); hideToast(); hideAll(); startLevel(l); hideToast(); }, l); await p.clock.runFor(700); };

// hikaye sahnesi: oyunun kendi hikaye çizimi (dostlar, arka plan, eşya) ile yeni kısa sahneler; her kare kendi süresinde geçer.
// Yazı kutusu kayıtta üste alınır (TikTok/Shorts'un alt yazı ve düğmeleri altta, kapatmasın); "Geç" düğmesi ve noktalar gizlenir.
const STORY_CSS = "#bStorySkip,#storyDots{display:none!important}#storyBox{bottom:auto!important;top:10.5%!important;padding:12px 16px 10px!important;border:3px solid #3d2c1e}#storyCap{font-size:23px!important;margin:0!important}";
async function story(p, panels, durs) {
  await p.addStyleTag({ content: STORY_CSS });
  await p.evaluate(P => { toast = () => {}; clearTimeout(winT); __cap(null); hideToast(); hideAll(); playStory({ at: -99, panels: P }, () => {}); }, panels);
  await p.clock.runFor(450);   // menüden geçiş ve ilk beyaz parlama kayda girmesin
  for (const d of durs) { await p.step(d); await p.evaluate(() => document.getElementById("storyScr").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))); }
}

// ---------- Sonraki video ipucu + after-credit (13 Ara, ömer) ----------
// Sıra (ömer 13 Ara): asıl video → after-credit (kısa komik an) → logo kartı (kısa, altta "bekle" notu) → en sonda "sıradaki video" ipucu (~2 sn).
// İpucu: sıradaki videonun kendi sahnesinden kısa bir bakış + "Next video:" yazısı (çoğu zaman payoff() ile varış anı).
// After-credit: logo kartı kalkar, oyunun hikaye çiziminde kısa komik an. Sahne süreleri kısa tutulur (izleyici zaten kaydırmak üzere).
// Kayıt sayfasına özel iki ek (oyunun dosyası değişmez): "dizzy" eşyası (başın üstünde dönen yıldızlar) ve sallanan dost.
const AC_PATCH = () => { if (window.__acp) return; window.__acp = 1;
  const prop0 = storyProp; storyProp = function (c, w, h, prop, t, el) {
    const parts = String(prop || "").split("+"); parts.filter(q => q !== "dizzy").forEach(q => prop0(c, w, h, q, t, el));
    if (parts.includes("dizzy") && window.__dz) { const [fx, fy] = window.__dz, cx = fx * w, cy = fy * h; c.save(); c.lineWidth = 2; c.strokeStyle = "#3d2c1e";
      for (let i = 0; i < 4; i++) { const a = t / 260 + i * Math.PI / 2, x = cx + Math.cos(a) * w * 0.085, y = cy + Math.sin(a) * w * 0.03;
        c.fillStyle = ["#ffd36b", "#ff8fb1", "#6aa9ff", "#fff"][i]; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 5.5 : 12, b = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } c.closePath(); c.fill(); c.stroke(); }
      c.restore(); } };
  const dc0 = drawCritter; drawCritter = function (c, x, y, size, pet, mood, t, walk, live) {
    if (window.__wob != null && pet === PETS[window.__wob]) { c.save(); c.translate(x, y); c.rotate(Math.sin(t / 170) * 0.16); dc0(c, 0, 0, size, pet, mood, t, walk, live); c.restore(); return; }
    return dc0(c, x, y, size, pet, mood, t, walk, live); }; };
async function afterCredit(p, panels, durs, opt = {}) {
  await p.evaluate(o => { const e = document.getElementById("__endCard"); if (e) e.remove(); window.__dz = o.dz || null; window.__wob = o.wob != null ? o.wob : null; }, opt);
  await p.evaluate(AC_PATCH);
  await story(p, panels, durs);
}

// Logo kartı (+ "wait, there's more" notu, ardından ipucu geldiği için) ve en sonda sıradaki video ipucu.
// hideAll yok: kart son karenin (hikaye ya da bölüm) üstüne yumuşakça gelir.
async function outro(p, l2, next, hide) {
  await p.evaluate(([l2, h, n]) => { __cap(null); if (h) hideAll(); __end("Homeward Tails", l2, "Coming soon to Google Play", n ? "wait, there's more 👀" : ""); }, [l2, !!hide, !!next]); await p.step(next ? 2000 : 2500);
  // önceki bölümün gecikmeli kutlama penceresi ipucunun üstüne açılmasın (karlı 2. gün → şapka ipucunda oluyordu): bekleyen kutlamayı ve yürüyen dostu bırak
  if (next) { await p.evaluate(() => { const e = document.getElementById("__endCard"); if (e) e.remove(); clearTimeout(winT); walker = null; L = Object.assign({}, L); }); await NEXT[next](p); }
}
const cap0 = (p, c) => p.evaluate(c => __cap(c, 13, true), c);
// "Son dokunuş": bölümü tek dokunuş kalacak hale getirir, son karonun ekran yerini döndürür
const nearlySolved = p => p.evaluate(() => { const r = cv.getBoundingClientRect(); let lastCell = null;
      for (const [rr, cc] of L.path) { const t = L.grid[rr][cc]; if (FIXED[t.type]) continue; let k = 0; const s0 = t.k; while (maskOf(t) !== t.sol && k < 4) { t.k++; k++; } t.k = s0; if (k % 4) lastCell = [rr, cc, k % 4]; }
      // sonuncusu hariç hepsini çöz; sonuncuyu tek dokunuş kalacak hale getir
      for (const [rr, cc] of L.path) { const t = L.grid[rr][cc]; if (FIXED[t.type]) continue; if (lastCell && rr === lastCell[0] && cc === lastCell[1]) continue; let k = 0; while (maskOf(t) !== t.sol && k < 4) { t.k++; k++; } }
      const t = L.grid[lastCell[0]][lastCell[1]]; let k = 0; while (maskOf(t) !== t.sol && k < 4) { t.k++; k++; } t.k += 3; L._tr = null; lastConnCount = traceC(L).conn.size;
      const [x, y] = cellCenter(lastCell[0], lastCell[1]); return [r.left + x, r.top + y]; });
// Sıradaki video ipuçları (~2,2 sn). Takvim sırasına göre: TAKVIM.md değişirse ipucu da değişmeli.
const NEXT = {
  "son-dokunus": async p => { await go(p, 22); await nearlySolved(p); await p.clock.runFor(900); await cap0(p, "Next video: one tap wins. Which tile? 🤔"); await stepNoWin(p, 2200); },
  "karli-1": p => payoff(p, 101, 7, "Next video: Snowy Paths, Day 1 ❄️", 2300),
  "gece-fener": async p => { await go(p, 61); await cap0(p, "Next video: can you solve it in the dark? 🔦"); await p.step(500);
    const b = await p.evaluate(() => { const r = document.getElementById("bLantern").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await tap(p, b[0], b[1], 1700); },
  "karli-2": p => payoff(p, 91, 10, "Next video: Snowy Paths, Day 2 🐧", 2300),
  "sapka": async p => { await p.evaluate(() => { toast = () => {}; hideToast(); hideAll(); save.hats = { owned: ["bow", "flowers", "party", "beanie", "straw", "crown", "winter", "headphones", "wizard"], on: {} }; openWardrobe(0); });
    await p.clock.runFor(700); await p.evaluate(() => __cap("Next video: which hat suits Puffy? 🎩", 4, true)); await p.step(300);
    for (const id of ["party", "crown"]) { const q = await p.evaluate(id => { const i = HATS.findIndex(h => h.id === id) + 1, b = document.querySelectorAll("#hatGrid .shopItem")[i], r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, id); await tap(p, q[0], q[1], 950); } },
  "karli-3": p => payoff(p, 111, 5, "Next video: Snowy Paths, the last day 🎉", 2300),
  "koy": async p => { await p.evaluate(() => { toast = () => {}; hideToast(); hideAll(); save.village = { items: ["fence", "flowers", "mushrooms", "bench", "lamp", "pond", "tree", "swing", "balloon", "windmill", "fountain", "kite"], spent: 0, love: { 0: 5, 1: 3, 2: 2 }, pos: {} }; openVillage(); });
    await p.clock.runFor(500); await p.evaluate(() => __cap("Next video: a whole village, built with puzzles 🏡", 9, true)); await p.step(2200); },
  "dunyanin-sonu": p => story(p, [{ bg: "night", prop: "storm", actors: [[0, 0.5, "sleepy"]], en: "Next video: POV, the world ends tonight 😱", tr: "Sıradaki video: POV, bu gece dünyanın sonu 😱" }], [2300]),
  "hangisisin": p => story(p, [{ bg: "meadow", actors: [[0, 0.2, "happy"], [1, 0.5, "idle"], [13, 0.8, "sleepy"]], en: "Next video: which friend are you? 👇", tr: "Sıradaki video: sen hangisisin? 👇" }], [2300]),
  "dostlar": p => story(p, [{ bg: "meadow", actors: [[0, 0.2, "surprised"], [1, 0.5, "surprised"], [13, 0.8, "sleepy"]], en: "Next video: our friends look... different 👀", tr: "Sıradaki video: dostlarımız değişti 👀" }], [2300]),
  "harita": p => story(p, [{ bg: "meadow", prop: "map", actors: [[1, 0.2, "surprised"], [0, 0.82, "surprised"]], en: "Next video: Biscuit dug up an old map 👀", tr: "Sıradaki video: Bıdık eski bir harita buldu 👀" }], [2300]),
};

// bölümü başka bir dostla aç (hikaye kim gerektiriyorsa); bölümün kendisi aynı kalır
const goPet = async (p, l, pi) => { await p.evaluate(([l, pi]) => { toast = () => {}; clearTimeout(winT); __cap(null); hideToast(); hideAll(); startLevel(l); if (pi != null) L.pet = PETS[pi]; hideToast(); }, [l, pi]); await p.clock.runFor(700); };

// "Sonuç önce" açılışı (11 Ara: TikTok'ta ilk 2 sn'de herkes kaydırıyordu; durağan karışık tahta yakalamıyor).
// Bölüm kayıtsız çözülür, dost evine varmak üzereyken kayıt başlar: ilk karede hareket + yazı tam görünür, sonra konfeti.
async function payoff(p, l, pi, cap, ms = 1800) {
  await goPet(p, l, pi);
  for (let k = 0; k < 4 && await p.evaluate(() => state === "play"); k++) for (const [x, y] of await tapsToSolve(p)) { if (await p.evaluate(() => state !== "play")) break; await p.mouse.click(x, y); await p.clock.runFor(300); }
  for (let i = 0; i < 300; i++) { const left = await p.evaluate(() => walker ? walker.pts.length - 1 - walker.i : 99); if (left <= 4) break; await p.clock.runFor(50); }
  await p.evaluate(c => __cap(c, 13, true), cap);
  for (let t = 0; t < ms; t += 100) { await p.evaluate(() => clearTimeout(winT)); await p.step(100); }   // kutlama penceresi açılmasın, konfeti görünsün
}

// Yakın plan varış (14 Ara): payoff gibi, ama kamera yürüyen dostun yüzünde; varınca evle birlikte görünür, sonra tahtaya açılır.
async function arriveClose(p, l, pi, cap, ms = 1700) {
  await goPet(p, l, pi);
  for (let k = 0; k < 4 && await p.evaluate(() => state === "play"); k++) for (const [x, y] of await tapsToSolve(p)) { if (await p.evaluate(() => state !== "play")) break; await p.mouse.click(x, y); await p.clock.runFor(300); }
  for (let i = 0; i < 300; i++) { const left = await p.evaluate(() => walker ? walker.pts.length - 1 - walker.i : 99); if (left <= 3) break; await p.clock.runFor(50); }
  await cam(p, "pet"); await p.evaluate(c => __cap(c, 11, true), cap);
  await stepNoWin(p, 700); await cam(p, "home", 500); await stepNoWin(p, ms - 700);
}

// Her video: lang, kayıt (save), adımlar. Süreler milisaniye.
const VIDEOS = {
  // 1) "Çözebilir misin?" — bulmaca önce dağınık görünür, sonra çözülür, dost eve koşar
  "1-cozebilir-misin": { best: 28, run: async p => {
    await go(p, 27); await p.evaluate(() => __cap("Can you get " + L.pet.en + " home?")); await p.step(2600);
    const n = (await tapsToSolve(p)).length; await p.evaluate(n => __cap(n + " taps. That's all."), n); await p.step(900);
    await p.evaluate(() => __cap(null)); await solve(p, 360); await p.step(4300);
    await p.evaluate(() => __end("Homeward Tails", "a cozy path puzzle", "Coming soon to Google Play")); await p.step(2600); } },
  // 2) Hikaye: Fırtınalı gece → ilk bölüm
  "2-firtinali-gece": { best: 1, extra: { story: { seen: [] } }, run: async p => {
    // açılış hikayesi artık 1. bölümden sonra geliyor; videoda önce hikaye, sonra 1. bölüm
    const P = await p.evaluate(() => STORY[0].panels); P[0] = Object.assign({}, P[0], { en: "One stormy night... " + P[0].en.replace(/^One night, /, "") });
    await story(p, P, [3300, 3000, 3300]);
    await go(p, 1); await p.evaluate(() => __cap("...so they fixed them. One tile at a time.", 9)); await solve(p, 520);
    await p.step(2600); await p.evaluate(() => __cap(null));
    await p.evaluate(() => { hideAll(); __end("Homeward Tails", "a cozy story puzzle", "Coming soon to Google Play"); }); await p.step(2600); } },
  // 3) Rüzgâr (at) lunaparka gidiyor (bölüm 83: gerçekten atın bölümü ve varış yeri lunapark). Açılış: önce varış (sonuç), sonra nasıl
  "3-ruzgar-lunapark": { best: 83, run: async p => {
    await payoff(p, 83, null, "Breezy made it to the fair! 🎡");
    await go(p, 83); await p.evaluate(() => __cap("Here's how. Could you do it faster? 👇", 13, true)); await p.step(900);
    await solve(p, 330); await stepNoWin(p, 3600); await p.evaluate(() => __cap(null));
    await p.evaluate(() => __cap(null));
    // after-credit: Rüzgâr lunaparkta dönme dolaba bir kez daha biniyor... başı dönüyor
    await afterCredit(p, [
      { bg: "festival", prop: "wheel", actors: [[16, 0.8, "happy", 1]], en: "Later... Breezy: \"One more ride!\" 🎡", tr: "Sonra... Rüzgâr: \"Bir tur daha!\" 🎡" },
      { bg: "festival", prop: "wheel+dizzy", actors: [[16, 0.8, "sleepy"]], en: "Ride #27. \"I'm fine... which way is home?\" 😵‍💫", tr: "27. tur. \"İyiyim... ev ne tarafta?\" 😵‍💫" } ],
      [2100, 2600], { dz: [0.8, 0.55], wob: 16 });
    await p.evaluate(() => __end("Homeward Tails", "turn the tiles, bring them home", "Coming soon to Google Play", "wait, there's more 👀")); await p.step(2000);   // hideAll yok: kart son hikaye karesinin üstüne gelsin (arkada eski bölüm görünmesin)
    // logodan sonra, en sonda sıradaki video ipucu: "Sesi aç" videosunun varış anı + kutlama sesi
    await p.evaluate(() => document.getElementById("__endCard").remove()); await payoff(p, 91, null, "Next video: the coziest sound in the game 🔊", 2300); } },
  // 4) Sesi aç: açılışta karlı bölümün varış anı + kutlama sesi, sonra iki bölüm sakin çözülür (rahatlatıcı, ASMR havası)
  "4-sesi-ac": { best: 100, run: async p => {
    await arriveClose(p, 91, null, "🔊 Sound on for this", 1900);
    await cam(p, "board");
    for (const [l, cap] of [[6, "Sound on. Relax."], [91, "Meadow or snow?"]]) {
      await go(p, l); await p.evaluate(c => __cap(c, 13, true), cap); await solveCalm(p, 150); await stepArrive(p, l === 91 ? 1500 : 700); }   // dost eve varmadan kesilmesin
    await afterCredit(p, [
      { bg: "meadow", actors: [[5, 0.5, "happy", 1]], en: "Later... Honey heard the win sound 🔊", tr: "Sonra... Ballı kazanma sesini duydu 🔊" },
      { bg: "meadow", prop: "tiles", actors: [[5, 0.5, "surprised"]], en: "Now she wants to hear it again. And again. And again. 🔁", tr: "Şimdi yine duymak istiyor. Bir daha. Bir daha. 🔁" } ], [2100, 2700]);
    await outro(p, "cozy puzzles, 4 worlds", "son-dokunus"); } },
  // ---------- Hafta 2: farklı türler (hangisi tutuyor görmek için) ----------
  // 5) Gece bölümü + fener: ilk yarım saniyede fener yanar (karanlık tahta aydınlanır = ilk karede değişim)
  "h2-1-gece-fener": { best: 62, run: async p => {
    await go(p, 61); await p.evaluate(() => __cap("Can you solve it in the dark? 🔦", 13, true)); await p.step(450);
    const b = await p.evaluate(() => { const r = document.getElementById("bLantern").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await tap(p, b[0], b[1], 900); await p.evaluate(() => __cap("Lantern on ✨"));
    await solveCalm(p, 200); await p.evaluate(() => __cap(null)); await stepNoWin(p, 3000);
    await afterCredit(p, [
      { bg: "night", actors: [[6, 0.5, "happy", 1]], en: "Later... Midnight started counting the stars ⭐", tr: "Sonra... Gece yıldızları saymaya başladı ⭐" },
      { bg: "night", actors: [[6, 0.5, "sleepy"]], en: "Star #4,812... #4,813... 💤", tr: "4.812. yıldız... 4.813... 💤" } ], [2100, 2600]);
    await outro(p, "cozy puzzles, day and night", "karli-2"); } },
  // 6) "Son bir dokunuş": neredeyse çözülmüş bulmaca, izleyici tahmin eder (kısa, tekrar izletir)
  "h2-2-son-dokunus": { best: 23, run: async p => {
    await go(p, 22);
    const last = await nearlySolved(p);
    // karoların dönme animasyonu kayıttan önce bitsin
    await p.clock.runFor(900);
    // açılış: dostun heyecanlı yüzü yakın planda (yol neredeyse tamam), sonra tahtaya açılır
    await cam(p, "pet"); await p.evaluate(() => __cap("ONE tile away... 😬", 11, true)); await p.step(1200);
    await cam(p, "board", 650); await p.evaluate(() => __cap("One tap wins. Which tile? 🤔", 13, true)); await p.step(1700);
    await p.evaluate(() => __cap("3")); await p.step(650); await p.evaluate(() => __cap("2")); await p.step(650); await p.evaluate(() => __cap("1")); await p.step(650);
    await p.evaluate(() => __cap(null)); await tap(p, last[0], last[1], 300); await stepNoWin(p, 3400);
    await afterCredit(p, [
      { bg: "forest", actors: [[4, 0.5, "happy", 1]], en: "Rusty: \"I knew which tile it was.\" 😎", tr: "Kızıl: \"Hangi karo olduğunu biliyordum.\" 😎" },
      { bg: "forest", actors: [[0, 0.3, "sleepy"], [4, 0.7, "surprised"]], en: "Puffy: \"Rusty... you tapped ALL of them.\"", tr: "Pofuduk: \"Kızıl... sen HEPSİNE dokundun.\"" } ], [2100, 2700]);
    await outro(p, "did you get it right?", "karli-1"); } },
  // 7) Şapka giydirme: sevimli, çocuk-yetişkin herkes
  "h2-3-sapka": { best: 100, extra: { treats: 300, hats: { owned: ["bow", "flowers", "party", "beanie", "straw", "crown", "winter", "headphones", "wizard"], on: {} } }, run: async p => {
    await p.evaluate(() => { toast = () => {}; hideToast(); openWardrobe(0); }); await p.clock.runFor(700); await p.evaluate(() => __cap("Which hat suits Puffy? 🎩", 4, true)); await p.step(300);
    for (const id of ["bow", "flowers", "party", "straw", "winter", "crown"]) {   // sadece ekranda görünen şapkalar
      const q = await p.evaluate(id => { const i = HATS.findIndex(h => h.id === id) + 1, b = document.querySelectorAll("#hatGrid .shopItem")[i], r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, id);
      await tap(p, q[0], q[1], 1150); }
    await p.evaluate(() => __cap("Tell us in the comments!", 4)); await p.step(1300); await p.evaluate(() => __cap(null));
    await afterCredit(p, [
      { bg: "festival", actors: [[0, 0.5, "happy"]], en: "Puffy is STILL trying on hats 🎩", tr: "Pofuduk HÂLÂ şapka deniyor 🎩" },
      { bg: "festival", actors: [[0, 0.3, "happy"], [1, 0.72, "sleepy", 1]], en: "Biscuit: \"Puffy... the party ended an hour ago.\"", tr: "Bıdık: \"Pofuduk... parti bir saat önce bitti.\"" } ], [2000, 2800]);
    await outro(p, "17 friends, lots of hats", "karli-3"); } },
  // 8) Köy: açılış köyün kendisi (sonuç), sonra bulmaca, sonra köy yine (rahat, kurma oyunu hissi)
  "h2-4-koy": { best: 100, extra: { village: { items: ["fence", "flowers", "mushrooms", "bench", "lamp", "pond", "tree", "swing", "balloon", "windmill", "fountain", "kite"], spent: 0, love: { 0: 5, 1: 3, 2: 2 } } }, run: async p => {
    await p.evaluate(() => { toast = () => {}; hideToast(); hideAll(); openVillage(); }); await p.clock.runFor(500);
    await p.evaluate(() => __cap("I built this village with puzzles 🏡", 9, true)); await p.step(2000);
    await go(p, 11); await p.evaluate(() => __cap("Every puzzle you solve...", 13, true)); await solveCalm(p, 150); await stepNoWin(p, 2000);
    await p.evaluate(() => { clearTimeout(winT); hideAll(); openVillage(); __cap("...adds something new 🌸", 9); }); await p.step(900);
    const rb = await p.evaluate(() => { const b = [...document.querySelectorAll("#shop .shopItem")].find(b => b.getAttribute("aria-label") === itemName(VITEMS.find(i => i.id === "rainbow")));
      b.scrollIntoView({ inline: "center", block: "nearest" }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await p.step(300); await p.evaluate(([x, y]) => { window.__tap(x, y); const b = [...document.querySelectorAll("#shop .shopItem")].find(b => b.getAttribute("aria-label") === itemName(VITEMS.find(i => i.id === "rainbow"))); b.click(); }, rb);
    await p.step(800);   // yeni oyunda "Emin misin?" penceresi: kısa görünsün, sonra "Al" düğmesine dokun
    await p.evaluate(() => { const y = document.getElementById("bBuyYes"); if (!y || !y.offsetParent) return; const r = y.getBoundingClientRect(); window.__tap(r.left + r.width / 2, r.top + r.height / 2); y.click(); });
    console.log("gökkuşağı alındı:", await p.evaluate(() => owns("rainbow"))); await p.step(2700);
    await afterCredit(p, [
      { bg: "meadow", actors: [[15, 0.5, "happy", 1]], en: "Meanwhile... Hazel hid acorns all over the village 🌰", tr: "Bu arada... Fındık köyün her yerine palamut sakladı 🌰" },
      { bg: "meadow", actors: [[0, 0.32, "surprised"], [15, 0.72, "happy"]], en: "Puffy: \"Why is there an acorn in my teacup?!\"", tr: "Pofuduk: \"Çay fincanımda neden palamut var?!\"" } ], [2300, 2700]);
    await outro(p, "solve, build, relax", "dunyanin-sonu"); } },
  // ---------- Hafta 3: hikaye videoları (trend "ne yapardın?" senaryosu, sevimli sürümü) ----------
  // 9) "Dünyanın sonu" (zombi kıyameti trendinin şiddetsiz hali): fırtına yolları dağıtır, Pofuduk'un planı = bulmaca
  "h3-1-dunyanin-sonu": { best: 30, run: async p => {
    await story(p, [
      { bg: "night", prop: "storm", actors: [[0, 0.5, "sleepy"]], en: "POV: the world ends tonight 😱", tr: "POV: bu gece dünyanın sonu geliyor 😱" },
      { bg: "meadow", prop: "tiles", actors: [[0, 0.3, "surprised"], [1, 0.72, "surprised", 1]], en: "Morning. Every path home is... GONE.", tr: "Sabah oldu. Eve giden bütün yollar... YOK." },
      { bg: "meadow", actors: [[13, 0.5, "sleepy"]], en: "Snoozy slept through the whole thing.", tr: "Uykucu hiçbir şeyin farkında değil." },
      { bg: "meadow", prop: "house", actors: [[0, 0.32, "happy"]], en: "Puffy: \"Relax. I have a plan.\"", tr: "Pofuduk: \"Sakin olun. Bir planım var.\"" } ], [2200, 2700, 2300, 2500]);
    await go(p, 5); await p.evaluate(() => __cap("Step 1: fix the paths")); await solve(p, 420);
    await p.evaluate(() => __cap("Step 2: everyone gets home 🏡")); await stepNoWin(p, 3600); await p.evaluate(() => __cap(null));
    await afterCredit(p, [
      { bg: "meadow", prop: "map", actors: [[0, 0.5, "happy"]], en: "Puffy's plan, page 2...", tr: "Pofuduk'un planı, 2. sayfa..." },
      { bg: "meadow", actors: [[0, 0.5, "sleepy"]], en: "Step 3: nap. 💤", tr: "3. adım: şekerleme. 💤" } ], [1900, 2400]);
    await outro(p, "the coziest end of the world", "hangisisin"); } },
  // 10) "Sen hangisisin?": dostların kişilikleri; izleyici kendini seçer, yoruma yazar
  "h3-2-hangisisin": { best: 30, run: async p => {
    await story(p, [
      { bg: "night", prop: "storm", actors: [[0, 0.3, "surprised"], [1, 0.7, "surprised"]], en: "The paths home vanished. Which one are you? 👇", tr: "Bir gecede eve giden yollar kayboldu. Sen hangisisin? 👇" },
      { bg: "meadow", prop: "map", actors: [[0, 0.5, "happy"]], en: "Puffy: already has a plan 📋", tr: "Pofuduk: çoktan plan yaptı 📋" },
      { bg: "meadow", prop: "tiles", actors: [[1, 0.5, "idle"]], en: "Biscuit: sniffing out the way 👃", tr: "Bıdık: yolu koklayarak buluyor 👃" },
      { bg: "meadow", actors: [[13, 0.5, "sleepy"]], en: "Snoozy: still asleep 💤", tr: "Uykucu: hâlâ uyuyor 💤" },
      { bg: "forest", actors: [[9, 0.5, "happy", 1]], en: "Shelly: late. But somehow right on time 🐢", tr: "Kabuk: geç kaldı. Ama yine tam zamanında 🐢" },
      { bg: "forest", actors: [[4, 0.5, "surprised"]], en: "Rusty: \"Wait... what's behind that bush?\"", tr: "Kızıl: \"Dur... o çalının arkasında ne var?\"" } ], [2500, 2200, 2200, 2100, 2600, 2300]);
    await go(p, 9); await p.evaluate(() => __cap("Me: turning tiles till they're all home")); await solve(p, 420);
    await stepNoWin(p, 3000); await p.evaluate(() => __cap(null));
    await afterCredit(p, [
      { bg: "forest", actors: [[4, 0.5, "surprised"]], en: "So... what WAS behind that bush? 🌿", tr: "Peki... o çalının arkasında NE vardı? 🌿" },
      { bg: "forest", actors: [[4, 0.28, "surprised"], [13, 0.7, "sleepy"]], en: "Snoozy. Asleep. Again. 💤", tr: "Uykucu. Uyuyor. Yine. 💤" } ], [2100, 2500]);
    await outro(p, "which one are you? 👇", "harita"); } },
  // 11) Dizi, 1. bölüm: oyunun gerçek hikayesi (harita parçası), merak bırakan son → takip ettirir
  "h3-3-harita-1": { best: 40, run: async p => {
    // açılış doğrudan bulunan harita (merak anı); eski "Bıdık bir şey kokladı" girişi durağandı
    await story(p, [
      { bg: "meadow", prop: "map", actors: [[1, 0.2, "surprised"], [0, 0.82, "surprised"]], en: "Biscuit dug up an old map 👀", tr: "Bıdık eski bir harita buldu 👀" },
      { bg: "meadow", prop: "map", actors: [[1, 0.2, "happy"], [0, 0.82, "happy"]], en: "It shows a shining star... and a trail into the woods.", tr: "Üstünde parlayan bir yıldız var... ve ormana giden bir iz." },
      { bg: "meadow", actors: [[0, 0.35, "happy"], [1, 0.62, "happy"], [2, 0.85, "happy", 1]], en: "\"Let's find the star!\"", tr: "\"Yıldızı bulalım!\"" } ], [2400, 3000, 2200]);
    await goPet(p, 31, 1); await p.evaluate(() => __cap("Into the Mushroom Woods...")); await solve(p, 420); await stepNoWin(p, 2600);
    // 23 Ara (ömer "videonun sonunu düzelt"): "2. bölüm yakında" vaadi çıktı, 2. bölüm yok. Kapanış: varış + after-credit + logo + 28 Ara ipucu
    await p.evaluate(() => __cap("The star led Biscuit home 🌟🏡")); await stepNoWin(p, 2000); await p.evaluate(() => { clearTimeout(winT); __cap(null); });
    await afterCredit(p, [
      { bg: "meadow", prop: "map", actors: [[0, 0.3, "surprised"], [1, 0.7, "happy"]], en: "Puffy: \"Wait... this map was upside down the whole time?\"", tr: "Pofuduk: \"Dur... bu harita baştan beri ters miydi?\"" },
      { bg: "meadow", actors: [[1, 0.5, "happy", 1]], en: "Biscuit: \"We still got home! 🐾\"", tr: "Bıdık: \"Yine de eve vardık! 🐾\"" } ], [2300, 2000]);
    await outro(p, "a cozy story puzzle", "dostlar"); } },
  // ---------- Hafta 4: "Karlı Yollar" dizisi. Trend: "sen" diye anlatılan, bölüm bölüm, merakla biten hikaye; sonuç başta gösterilir ----------
  "h4-1-karli-yollar-gun-1": { best: 120, run: async p => {
    // açılış: Kartopu yakın planda uyukluyor (evini bulamamış), kamera tahtaya açılır, sonra çözüm
    await goPet(p, 101, 7); await p.evaluate(() => { lastMoveAt = performance.now() - 20000; }); await cam(p, "pet");
    await p.evaluate(() => __cap("Day 1: Snowball is lost ❄️", 11, true)); await p.step(1100);
    await cam(p, "board", 700); await p.evaluate(() => __cap("Day 1: how you got Snowball home ❄️", 13, true));
    await p.step(750);   // yakınlaşma bitmeden dokunma (oyun dokunuşu ölçeği bilmiyor)
    await solve(p, 170); await stepArrive(p, 900);
    await story(p, [
      { bg: "snow", prop: "tiles", actors: [[7, 0.5, "surprised"]], en: "But this morning... you woke up and every path was buried in snow.", tr: "Ama bu sabah... uyandın ve bütün yollar karın altındaydı." },
      { bg: "snow", actors: [[7, 0.5, "sleepy"]], en: "Snowball: \"I can't find my house anywhere...\"", tr: "Kartopu: \"Evimi hiçbir yerde bulamıyorum...\"" } ], [3100, 2700]);
    await goPet(p, 101, 7); await p.evaluate(() => __cap("So you dig out the path, tile by tile")); await solveCalm(p); await stepArrive(p, 1200);
    await story(p, [{ bg: "snow", actors: [[10, 0.5, "surprised", 1]], en: "Then something comes sliding down the hill... Day 2 👀", tr: "Sonra tepeden bir şey kayarak geliyor... 2. gün 👀" }], [2900]);
    await outro(p, "Snowy Paths · Day 1", "gece-fener"); } },
  "h4-2-karli-yollar-gun-2": { best: 120, run: async p => {
    await goPet(p, 91, 10); await p.evaluate(() => __cap("Day 2: how you got Waddles home 🐧", 13, true)); await solve(p, 170); await stepArrive(p, 900);
    await story(p, [
      { bg: "snow", actors: [[10, 0.5, "surprised", 1]], en: "Earlier: Waddles slid down the hill. Waaay too fast.", tr: "Daha önce: Paytak tepeden kaydı. Çok ama çok hızlı." },
      { bg: "snow", actors: [[7, 0.3, "happy"], [10, 0.7, "surprised"]], en: "Waddles: \"Which way is home? I just went WHEEE.\"", tr: "Paytak: \"Ev ne tarafta? Ben sadece VIIIIN diye gittim.\"" } ], [3000, 2800]);
    await goPet(p, 91, 10); await p.evaluate(() => __cap("You turn the icy tiles, one by one")); await solveCalm(p); await stepArrive(p, 1200);
    await story(p, [{ bg: "night", actors: [[5, 0.5, "sleepy"]], en: "That night, a big snowfall... and someone was still out there. Day 3 👀", tr: "O gece kar bastırdı... ve biri hâlâ dışarıdaydı. 3. gün 👀" }], [3100]);
    await outro(p, "Snowy Paths · Day 2", "sapka"); } },
  "h4-3-karli-yollar-gun-3": { best: 120, run: async p => {
    // Gün 1 ve 2 ile aynı kalıp: sonuç başta (hızlı çözüm), sonra hikaye; eski açılış durağan şenlik sahnesiydi
    await goPet(p, 111, 5); await p.evaluate(() => __cap("Day 3: how you saved Honey ❄️", 13, true)); await solve(p, 170); await stepArrive(p, 900);
    await story(p, [{ bg: "night", actors: [[5, 0.5, "sleepy"]], en: "Last night, a big snowfall buried Honey's path...", tr: "Dün gece kar bastırdı ve Ballı'nın yolu karın altında kaldı..." }], [2800]);
    await goPet(p, 111, 5); await p.evaluate(() => __cap("One last path. You've got this.")); await solveCalm(p, 200); await stepArrive(p, 1200);
    await story(p, [
      { bg: "festival", prop: "wheel", actors: [[7, 0.22, "happy"], [10, 0.5, "happy"], [0, 0.78, "happy"]], en: "Then everyone you helped came back... with a surprise 🎉", tr: "Sonra yardım ettiğin herkes geri geldi... bir sürprizle 🎉" },
      { bg: "festival", prop: "wheel", actors: [[5, 0.3, "happy"], [16, 0.7, "happy", 1]], en: "Breezy: \"Snow party! Everyone's invited!\" 🛷 The end... or is it?", tr: "Rüzgâr: \"Kar şenliği! Herkes davetli!\" 🛷 Son... yoksa değil mi?" } ], [3000, 3000]);
    await outro(p, "Snowy Paths · the end", "koy"); } },
};

(async () => {
  const b = await chromium.launch();
  for (const [name, V] of Object.entries(VIDEOS)) {
    if (ONLY.length && !ONLY.includes(name)) continue;
    const dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, locale: "en-US", hasTouch: false });
    const p = await ctx.newPage(); p.on("pageerror", e => console.log("HATA: " + e.message));
    await p.addInitScript(s => localStorage.setItem("patiyolu_v1", s), SAVE("en", V.best, V.extra)); await p.addInitScript(INIT); await p.addInitScript(CAM);
    // saat DURDURULMUŞ başlar: yalnız runFor ile ilerler. (Durdurulmazsa ekran görüntüsü alınırken gerçek zaman da akar,
    // animasyonlar videoda ~3 kat hızlı görünür.)
    const T0 = Date.now(); await p.clock.install({ time: T0 }); await p.clock.pauseAt(T0 + 1000); await p.goto(FILE); await p.clock.runFor(3600); await p.waitForTimeout(200);
    // sahte saatte rAF'nin verdiği zaman performance.now() ile aynı değil; hikaye sahneleri buna bakıyor, eşitle
    await p.evaluate(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(() => f(performance.now())); });
    await p.evaluate(() => { audio(); hideToast(); });   // ses bağlamını şimdi kur (zaman çizelgesi buradan başlar)
    const recStart = await p.evaluate(() => performance.now() - window.__ac.t0);
    let n = 0; const segs = [];   // ses parçaları: yalnız kaydedilen anların sesi (kayıtsız beklemeler sesten de çıkar, ses görüntüden kaymaz)
    p.step = async ms => { const a = await p.evaluate(() => (performance.now() - window.__ac.t0) / 1000), n0 = n;
      // her kare tam 1/30 sn: 33-33-34 ms (tam sayı ms ilerlediği için 33,33 sabit adım saati ~%2 kaydırıyordu, ses görüntüden kayıyordu)
      for (let t = 0; t < ms; t += 1000 / FPS) { const dt = Math.round((n + 1) * 1000 / FPS) - Math.round(n * 1000 / FPS); await p.clock.runFor(dt);
        await p.screenshot({ path: path.join(dir, String(n++).padStart(5, "0") + ".jpg"), type: "jpeg", quality: 92 }); }
      const b = await p.evaluate(() => (performance.now() - window.__ac.t0) / 1000), last = segs[segs.length - 1];
      if (last && Math.abs(last[1] - a) < 0.002) last[1] = b; else segs.push([a, b]); };
    await V.run(p);
    // ses: kayıt boyunca planlanan bütün notaları tek seferde üret, 16 bit WAV olarak al
    const wav = await p.evaluate(async () => { const buf = await window.__ac.ctx.startRendering(), L0 = buf.getChannelData(0), R0 = buf.getChannelData(1), n = buf.length;
      const ab = new ArrayBuffer(44 + n * 4), v = new DataView(ab), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
      w(0, "RIFF"); v.setUint32(4, 36 + n * 4, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
      v.setUint32(24, 44100, true); v.setUint32(28, 44100 * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 4, true);
      for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L0[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R0[i])) * 32767, true); }
      let s = "", u = new Uint8Array(ab); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); });
    fs.writeFileSync(path.join(OUT, name + ".wav"), Buffer.from(wav, "base64"));
    fs.writeFileSync(path.join(OUT, name + ".json"), JSON.stringify({ frames: n, fps: FPS, audioStart: recStart / 1000, segs }));
    await ctx.close(); console.log("kaydedildi", name, n, "kare", (n / FPS).toFixed(1), "sn, ses başlangıcı", (recStart / 1000).toFixed(2));
  }
  await b.close();
})();

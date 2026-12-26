// Omsu Labs ana sayfası: canlı sahnenin sayfayla bağı (kaydırma, imleç, ışık düğmesi) ve hız denetimi.
import { WebGLRenderer, TextureLoader, ACESFilmicToneMapping, LinearMipmapLinearFilter } from 'three';
import { kur } from './sahne3b.js'; import { coz, isikCoz } from './coz.js'; import { ZEM, DUV } from './hafif.js';

export async function baslat({ kutu, kok, karanlik, sakin, dusuk, hazir, dustu }) {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  const R = new WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  R.toneMapping = ACESFilmicToneMapping; const gl = R.getContext(), olc = { fps: 0, ms: 0, kalite: 0, oran: 1, kart: '' }; kutu.omsuOlcum = olc;
  try { const e = gl.getExtension('WEBGL_debug_renderer_info'); olc.kart = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) {}
  const birak = () => { bitti = true; cv.remove(); olc.kalite = 0; try { R.dispose(); R.forceContextLoss(); } catch (e) {} dustu(); };
  let bitti = false; if (/swiftshader|llvmpipe|basic render|software/i.test(olc.kart)) { birak(); return; }
  const surum = new URL(import.meta.url).search, al = ad => fetch(kok + ad + surum).then(r => { if (!r.ok) throw new Error(ad + ' ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); });
  const yl = new TextureLoader(), [ham, isik, kediDoku, gozDoku] = await Promise.all([al('sahne.bin'), al('isik.bin'), yl.loadAsync(kok + 'kedi.webp'), yl.loadAsync(kok + 'goz.webp')]);
  kediDoku.anisotropy = 4; kediDoku.minFilter = LinearMipmapLinearFilter;
  const s = kur({ gltf: coz(ham), kediDoku, gozDoku, ...isikCoz(isik, ZEM, DUV) }, { dusuk, sakin, px: 1 }), D = s.D; s.cevre(R); D.gun = D.gunHedef = karanlik() ? 0 : 1;

  // duraklar: her bölüm ekrana girerken kamera ona doğru yürür. Yerler önceden ölçülür, karede yerleşim hesabı yok
  let W = 1, H = 1, kirli = true, tepe = [], q = 3;
  const olcum = () => { tepe = [...document.querySelectorAll('main > [data-durak]')].map(b => b.getBoundingClientRect().top + scrollY); };
  const durak = () => { let p = 0; for (let i = 1; i < tepe.length; i++) p += Math.max(0, Math.min(1, (H * .92 - tepe[i] + scrollY) / (H * .8))); return Math.min(4, p); };
  const oran = k => Math.min(devicePixelRatio || 1, [0, .7, 1, 1.5, 2][k]);
  function boy() { const w = kutu.clientWidth, h = kutu.clientHeight; if (!w || !h) return; W = w; H = h; olcum(); R.setPixelRatio(oran(q)); R.setSize(w, h, false); s.boyut(w, h); kirli = true; }
  function kaliteYap(k) { q = k; s.kalite(k, R); olc.kalite = k; olc.oran = oran(k); if (R.getPixelRatio() !== oran(k)) { R.setPixelRatio(oran(k)); R.setSize(W, H, false); } kirli = true; }
  kaliteYap(dusuk ? 2 : 3); boy(); D.pHedef = D.p = durak();

  // imleç ve dokunma: bağlantı, düğme, video ve kartın üstünde sahne karışmaz
  const bos = e => !(e.target.closest && e.target.closest('a,button,video,.kart,.ust,.alt,.olcer')), yer = e => [e.clientX / W * 2 - 1, 1 - e.clientY / H * 2];
  let im = null, canli = performance.now(), basla = null, imleç = ''; const kh = document.documentElement;
  addEventListener('pointermove', e => { canli = performance.now(); im = [...yer(e), bos(e) && e.pointerType === 'mouse']; }, { passive: true });
  addEventListener('pointerdown', e => { basla = [e.clientX, e.clientY]; }, { passive: true });
  addEventListener('click', e => { canli = performance.now(); if (bitti || !bos(e) || (basla && Math.hypot(e.clientX - basla[0], e.clientY - basla[1]) > 12) || String(getSelection()).length) return; const y = yer(e); s.imlec(...y); if (s.dokun(...y)) kirli = true; });
  addEventListener('scroll', () => { canli = performance.now(); kirli = true; }, { passive: true }); addEventListener('resize', () => bitti || boy()); if (self.ResizeObserver) { const g = new ResizeObserver(() => bitti || boy()); g.observe(kutu); g.observe(document.body); }
  const isikDegisti = () => { D.gunHedef = karanlik() ? 0 : 1; canli = performance.now(); kirli = true; };
  new MutationObserver(isikDegisti).observe(kh, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', isikDegisti);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!bitti) { bitti = true; cv.remove(); olc.kalite = 0; dustu(); } });

  function kare(dt) { D.pHedef = durak(); if (im) { const v = s.imlec(im[0], im[1]), c = im[2] && v && v !== 'set' ? 'pointer' : ''; if (c !== imleç) kutu.parentNode.style.cursor = imleç = c; im = null; } s.guncelle(dt); s.oncesi(R); R.render(s.sahne, s.kam); }
  // hız denetimi: gerçek kare aralığı ölçülür; yetişemezse bir (ya da iki) kademe iner, en altta da yetişemezse hazır resme geçer. Rahatsa bir kademe yukarı dener, tutmazsa giderek daha seyrek dener
  let top = 0, say = 0, iyi = 0, tavan = 4, basT = 0, once = 0, onceQ = 0, kilit = false, yasak = 0, ara = 20000, agir = 0;
  function hiz(ms, t) { if (t - basT < 500) return; top += Math.min(ms, 1000); say++; if (top < 900 || say < 4) return; const o = top / say; top = say = 0; olc.fps = Math.round(1000 / o); olc.ms = o;
    if (kilit && Math.abs(o - 33.4) < 2.5) return; kilit = false; if (t > yasak) tavan = 4;
    // pil tasarrufu kareyi 30'a sabitlediyse kısmak işe yaramaz: kademeyi geri ver, öyle bırak
    if (onceQ && Math.abs(o - 33.4) < 1.6 && Math.abs(once - o) < 1.6) { kilit = true; kaliteYap(onceQ); onceQ = 0; basT = t; return; } onceQ = 0;
    if (o <= 21.5) agir = 0;
    // tek bir takılma (sekme açılışı, inen dosya) kademe düşürmez: yavaşlık üst üste sürmeli
    if (o > 21.5) { iyi = 0; agir++; if (q === 1) { if (o > 48 && agir > 2) birak(); return; } if (agir < 2 && o < 90) return; agir = 0; tavan = Math.min(tavan, q - 1); yasak = t + ara; ara *= 3; once = o; onceQ = q; kaliteYap(Math.max(1, o > 90 ? 1 : o > 36 ? q - 2 : q - 1)); basT = t; }
    else if (o < 18 && q < tavan && ++iyi >= 6) { iyi = 0; kaliteYap(q + 1); basT = t; } }
  let son = 0;
  function dongu(t) { if (bitti) return; requestAnimationFrame(dongu); if (document.hidden) { son = top = say = 0; return; }
    if (sakin) { if (kirli) { kirli = false; for (let i = 0; i < 2; i++) kare(.02); } return; }
    // on saniye kimse dokunmazsa saniyede 30 kareye iner (pil)
    if (t - canli > 10000 && t - son < 31) return; const ms = son ? t - son : 16; if (son && t - canli <= 10000) hiz(ms, t); else top = say = 0; son = t; kare(ms / 1000); }
  // göstermeden önce birkaç kare sına: ekran kartının gerçekten bitirmesi beklenir, başlangıç kademesi buna göre seçilir
  await R.compileAsync(s.sahne, s.kam); const px = new Uint8Array(4), sina = n => { let en = 1e9; for (let i = 0; i < n; i++) { const t = performance.now(); kare(.016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const g = performance.now() - t; en = Math.min(en, g); if (g > 700 && i) break; } return en; };
  D.acilis = 9; let c = sina(4); olc.sinama = Math.round(c * 10) / 10;
  if (c > 260) return birak(); if (c > 26) { kaliteYap(1); c = sina(2); if (c > 60) return birak(); } else if (!dusuk) kaliteYap(c < 6 ? 4 : c < 12 ? 3 : 2);
  if (bitti) return; kutu.appendChild(cv); hazir(); D.acilis = 0; basT = performance.now(); requestAnimationFrame(dongu);
  return { D, s, olc, hiz, get q() { return q; } };
}

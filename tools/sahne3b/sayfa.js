// Omsu Labs ana sayfası: canlı sahnenin sayfayla bağı (kaydırma, imleç, ışık düğmesi, hız ayarı).
import { WebGLRenderer, TextureLoader, ACESFilmicToneMapping, PCFSoftShadowMap, LinearMipmapLinearFilter } from 'three';
import { kur } from './sahne3b.js'; import { coz } from './coz.js';

export async function baslat({ kutu, kok, karanlik, sakin, dusuk, hazir, dustu }) {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  const R = new WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  R.toneMapping = ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = PCFSoftShadowMap;
  const yl = new TextureLoader(), [ham, kediDoku, gozDoku] = await Promise.all([
    fetch(kok + 'sahne.bin').then(r => { if (!r.ok) throw new Error('model ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }), yl.loadAsync(kok + 'kedi.webp'), yl.loadAsync(kok + 'goz.webp')]);
  kediDoku.anisotropy = 4; kediDoku.minFilter = LinearMipmapLinearFilter;
  const dar = matchMedia('(max-width: 760px)'), tavan = () => Math.min(devicePixelRatio || 1, dar.matches ? 1.75 : 1.5); let po = tavan();
  const s = kur({ gltf: coz(ham), kediDoku, gozDoku }, { dusuk, sakin, px: po }), D = s.D; s.cevre(R);
  D.gun = D.gunHedef = karanlik() ? 0 : 1;

  // duraklar: her bölüm ekrana girerken kamera ona doğru yürür
  let bol = [], W = 1, H = 1, kirli = true;
  const bolumler = () => { if (!bol.length || !bol[0].isConnected) bol = [...document.querySelectorAll('main > [data-durak]')]; return bol; };
  const durak = () => { let p = 0; bolumler().forEach((b, i) => { if (i) p += Math.max(0, Math.min(1, (H * .92 - b.getBoundingClientRect().top) / (H * .8))); }); return Math.min(4, p); };
  function boy() { const w = kutu.clientWidth, h = kutu.clientHeight; if (!w || !h) return; W = w; H = h; po = Math.min(po, tavan()); R.setPixelRatio(po); R.setSize(w, h, false); s.boyut(w, h); kirli = true; }
  boy(); D.pHedef = D.p = durak();

  // imleç ve dokunma: bağlantı, düğme, video ve kartın üstünde sahne karışmaz
  const bos = e => !(e.target.closest && e.target.closest('a,button,video,.kart,.ust,.alt')), yer = e => [e.clientX / W * 2 - 1, 1 - e.clientY / H * 2];
  let im = null, canli = performance.now(), basla = null; const kh = document.documentElement;
  addEventListener('pointermove', e => { canli = performance.now(); im = [...yer(e), bos(e) && e.pointerType === 'mouse']; }, { passive: true });
  addEventListener('pointerdown', e => { basla = [e.clientX, e.clientY]; }, { passive: true });
  addEventListener('click', e => { canli = performance.now(); if (!bos(e) || (basla && Math.hypot(e.clientX - basla[0], e.clientY - basla[1]) > 12) || String(getSelection()).length) return; const y = yer(e); s.imlec(...y); if (s.dokun(...y)) kirli = true; });
  addEventListener('scroll', () => { canli = performance.now(); kirli = true; }, { passive: true }); addEventListener('resize', boy); if (self.ResizeObserver) new ResizeObserver(boy).observe(kutu);
  const isikDegisti = () => { D.gunHedef = karanlik() ? 0 : 1; canli = performance.now(); kirli = true; };
  new MutationObserver(isikDegisti).observe(kh, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', isikDegisti);

  let bitti = false, son = 0, top = 0, say = 0, kotu = 0, ayna = true, mon = true;
  const birak = () => { bitti = true; cv.remove(); try { R.dispose(); R.forceContextLoss(); } catch (e) {} dustu(); };
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!bitti) { bitti = true; cv.remove(); dustu(); } });
  // hız: kare süresi uzarsa önce çözünürlük, sonra yansıma, sonra monitör; yine olmuyorsa hazır resme dön
  function hiz(ms) { if (ms > 250) return; top += ms; if (++say < 45) return; const o = top / say; top = say = 0; if (o < 22) { kotu = 0; return; } if (++kotu < 2 && o < 40) return; kotu = 0;
    if (po > 1) po = Math.max(1, po - .25); else if (ayna) { ayna = false; s.aynaKapat(); } else if (mon) mon = false; else if (po > .7) po = .7; else if (o > 55) return birak(); R.setPixelRatio(po); R.setSize(W, H, false); }
  function kare(dt) { D.pHedef = durak(); if (im) { const v = s.imlec(im[0], im[1]); if (im[2]) kh.style.cursor = v && v !== 'set' ? 'pointer' : ''; else kh.style.cursor = ''; im = null; } s.guncelle(dt); if (mon) s.monitor(R); R.render(s.sahne, s.kam); }
  function dongu(t) { if (bitti) return; requestAnimationFrame(dongu); if (document.hidden) { son = 0; return; }
    if (sakin) { if (kirli) { kirli = false; for (let i = 0; i < 3; i++) kare(.02); } return; }
    // on saniye kimse dokunmazsa saniyede 30 kareye iner (pil)
    if (t - canli > 10000 && t - son < 31) return; const ms = son ? t - son : 16; son = t; if (t - canli <= 10000) hiz(ms); kare(ms / 1000); }
  await R.compileAsync(s.sahne, s.kam); kare(.016); if (bitti) return; kutu.appendChild(cv); hazir(); D.acilis = 0; requestAnimationFrame(dongu);
  return { D, s };
}

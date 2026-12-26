// tarayıcısız bakış: node bak.mjs "cikti,w,h,gun,p,saniye[,imlecx,imlecy][,tiklax,tiklay]" ...
import createGL from 'gl'; import fs from 'fs'; import sharp from 'sharp'; import { NodeIO } from '@gltf-transform/core';
globalThis.self = globalThis; globalThis.ProgressEvent = class {}; 
const { kur, THREE } = await import('./paket.mjs'); const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js'); const { MeshoptDecoder } = await import('meshoptimizer');
const doku = async f => { const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const t = new THREE.DataTexture(new Uint8Array(data), info.width, info.height); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
const { svgYol } = await import('./svgyol.mjs');
for (const a of process.argv.slice(2)) {
  const [out, W, H, gun, p, sn, ix, iy, tx, ty] = a.split(',').map((v, i) => i ? +v : v), t0 = Date.now();
  const gl = createGL(W, H, { antialias: true, preserveDrawingBuffer: true }, { contextType: 'webgl2' }); const canvas = { width: W, height: H, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl };
  const R = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true }); R.setSize(W, H, false); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.debug.onShaderError = (g, pr, v, f) => { console.log('SHADER', g.getShaderInfoLog(v), g.getShaderInfoLog(f), g.getProgramInfoLog(pr)); };
  const { coz } = await import('./paket.mjs'), hm = (await import('zlib')).gunzipSync(fs.readFileSync('sahne.bin')); const gltf = coz(hm.buffer.slice(hm.byteOffset, hm.byteOffset + hm.byteLength));
  const g = await doku('goz.png'); g.flipY = false; { const d = g.image.data, w = g.image.width, h = g.image.height, c = new Uint8Array(d.length); for (let y = 0; y < h; y++) c.set(d.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4); g.image.data = c; }
  const P = await import('./paket.mjs'), K = P.isikCoz((b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))((await import('zlib')).gunzipSync(fs.readFileSync('isik.bin'))), P.ZEM, P.DUV); const s = kur({ gltf, kediDoku: await doku('kedi.png'), gozDoku: g, ...K }, { svg: svgYol, dusuk: process.env.DUSUK === '1', sakin: process.env.SAKIN === '1' }); s.boyut(W, H); s.cevre(R); s.D.gun = s.D.gunHedef = gun; s.D.p = s.D.pHedef = p; if (process.env.YAKIN) { const [a,b,c,x,y,z,f] = process.env.YAKIN.split(" ").map(Number), e = s.guncelle; s.guncelle = d => { e(d); s.kam.position.set(a,b,c); s.kam.fov = f; s.kam.lookAt(x,y,z); s.kam.updateProjectionMatrix(); }; }
  // 6 sn'lik döngü: imleç kapalı bir yol izler, bir kez dokunulur; son 16 kare başa eritilir
  const FPS = 24, N = 144, E = 16, dt = 1 / FPS; s.kalite(4); s.KAL.yanH = 720; s.KAL.monAra = 2;
  const bul = ad => { let sx = 0, sy = 0, n = 0; for (let y = -.95; y < 1; y += .05) for (let x = -.95; x < 1; x += .04) if (s.vur(x, y)?.[0] === ad) { sx += x; sy += y; n++; } return n ? [sx / n, sy / n] : null; };
  const adim = f => { const a = 2 * Math.PI * f / N; s.imlec([.12, .4, -.15, .3, -.05][p] + .42 * Math.sin(a), -.2 + .24 * Math.sin(2 * a + .6)); s.guncelle(dt / 2); s.guncelle(dt / 2); };
  for (let f = -N; f < 0; f++) adim(f);
  s.kam.updateMatrixWorld(); const hedef = [bul('kedi'), bul('kedi'), bul('ortu'), bul('kasa'), bul('kedi')][p]; console.log(out, 'hedef', hedef);
  const { spawn } = await import('child_process'), ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', W + 'x' + H, '-r', '' + FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-threads', '1', '-crf', '16', '-pix_fmt', 'yuv420p', '-g', '48', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const px = new Uint8Array(W * H * 4), ilk = [], KN = +(process.env.KN || 0); const al = () => { const r = Buffer.alloc(W * H * 3); for (let y = 0; y < H; y++) for (let x = 0, a = (H - 1 - y) * W * 4, b = y * W * 3; x < W; x++, a += 4, b += 3) { r[b] = px[a]; r[b + 1] = px[a + 1]; r[b + 2] = px[a + 2]; } return r; };
  const yaz = b => new Promise(r => ff.stdin.write(b, r)); const son = KN || N + E;
  for (let f = 0; f < son; f++) { adim(f); if (f === 40 && hedef) s.dokun(...hedef); s.oncesi(R); R.render(s.sahne, s.kam); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); const b = al(); if (f < E) ilk.push(b); else if (f >= N) { const w = (f - N + .5) / E, a = ilk[f - N]; for (let i = 0; i < b.length; i++) b[i] = b[i] * (1 - w) + a[i] * w; } if (f >= E) await yaz(b); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log(out, Date.now() - t0, 'ms');
}
process.exit(0);

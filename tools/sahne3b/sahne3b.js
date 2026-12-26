// Omsu Labs canlı stüdyo sahnesi (three.js). Tarayıcıya bağlı olmayan çekirdek: kur(varlik, ayar) -> sahne, kamera, guncelle(dt)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { hafiflet } from './hafif.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';

const { MathUtils: M, Color, Vector3, Vector2 } = THREE;
const C = h => new Color(h), V = (x, y, z) => new Vector3(x, y, z);
const yumusak = t => t * t * (3 - 2 * t), kistir = M.clamp;
const T = .78, ZT = .62;                       // karo boyu, tahta üstü
const ORTU = V(5.7, 0, -.5), KEDI = V(-2.05, .4, .1);
const GURULTU = `
float hs(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float gr(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

function dokuVeri(w, h, f) { const d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x / w, y / h, x, y); d.set(c, (y * w + x) * 4); } const t = new THREE.DataTexture(d, w, h); t.needsUpdate = true; t.magFilter = t.minFilter = THREE.LinearFilter; return t; }
const hale = () => { const t = dokuVeri(64, 64, (u, v) => { const r = Math.min(1, Math.hypot(u - .5, v - .5) * 2), a = Math.pow(1 - r, 3.2) * 255; return [a, a, a, 255]; }); return t; };
// pencere ışığı: 4x3 cam, kenarı yumuşak
const pencereDoku = () => dokuVeri(256, 256, (u, v) => { const k = (a, n, w) => { const f = (a * n) % 1; return kistir(Math.min(f, 1 - f) / w - .55, 0, 1); }; const i = (u - .33) / .34, j = (v - .36) / .30; let g = i > 0 && i < 1 && j > 0 && j < 1 ? k(i, 4, .055) * k(j, 3, .042) : 0; g = 74 + g * 181; return [g, g, g, 255]; });

export function kur(varlik, ayar = {}) {
  const { gltf, kediDoku, gozDoku } = varlik, dusuk = !!ayar.dusuk, sakin = !!ayar.sakin;
  const S = new THREE.Scene(), kam = new THREE.PerspectiveCamera(30, 1, .1, 120), saat = { t: 0 };
  const kaynak = !!ayar.kaynak; let H = null; const D = { gun: 0, gunHedef: 0, p: 0, pHedef: 0, imlec: V(0, 1.2, 1), imlecVar: 0, imlecTaze: 0, fare: new Vector2(), acilis: 0, w: 1, h: 1 };
  S.background = C('#04141b'); S.fog = new THREE.Fog('#04141b', 24, 60);
  const dg = {}; gltf.scene.traverse(o => { if (o.name) dg[o.name] = o; });
  const al = (ad, us = S) => { const o = dg[ad] || dg[ad.replace(/\./g, '')]; if (!o) throw new Error('model yok: ' + ad); us.add(o); return o; };

  // ---- malzemeler ----
  const mt = {}; gltf.scene.traverse(o => { if (o.isMesh) { const m = o.material; m.vertexColors = !!o.geometry.attributes.color; mt[m.name] = m; m.envMapIntensity = .55; o.castShadow = true; o.receiveShadow = true; } });
  if (kediDoku) { kediDoku.colorSpace = THREE.SRGBColorSpace; kediDoku.flipY = false; mt.kedi.map = kediDoku; mt.kedi.color.set('#fff'); }
  mt.metal.envMapIntensity = 1.1; mt.mercek.envMapIntensity = 2; mt.podyum.envMapIntensity = .8;
  for (const a of ['serit', 'pencere', 'lens', 'kirmizi', 'boya']) if (mt[a]) mt[a].emissive = C(a === 'boya' ? '#000' : a === 'lens' ? '#fff' : mt[a].color.getStyle());
  // çevre ışığı: üç yumuşak kutu, PMREM renderer ile dışarıda
  // ---- duvar, zemin, perde ----
  const duvarM = new THREE.ShaderMaterial({ uniforms: { gun: { value: 0 }, gece: { value: 1 }, neon: { value: 0 }, t: { value: 0 }, nk: { value: new Vector2(4.3, 5.1) } }, fog: false,
    vertexShader: `varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `${GURULTU}varying vec3 w;uniform float gun,gece,neon,t;uniform vec2 nk;void main(){
      float y=w.y; vec3 alt=vec3(.010,.17,.225),ust=vec3(.0015,.012,.02);
      float dal=.72+.28*sin(w.x*.55+.6)*cos(w.x*.21); vec3 c=mix(ust,alt,exp(-max(y,0.)*.30)*dal)*(.12+.88*gece);
      vec2 n=(w.xy-nk)/vec2(6.2,3.0); c+=vec3(.42,.075,.16)*neon*exp(-dot(n,n)*1.7)*.42;
      vec2 o=(w.xy-vec2(6.2,2.4))/vec2(3.4,3.4); c+=vec3(.20,.03,.07)*gece*exp(-dot(o,o)*1.4)*.5;
      vec3 g=mix(vec3(.60,.66,.68),vec3(.42,.52,.55),smoothstep(0.,13.,y)); g*=.94+.06*gr(w*.35);
      gl_FragColor=vec4(mix(c,g*1.0,gun),1.); c=gl_FragColor.rgb;
      gl_FragColor.rgb+= (fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  duvarM.toneMapped = false;
  const duvar = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), duvarM); duvar.position.set(2, 14, -9); S.add(duvar);
  // duvara düşen gölge/pencere ışığı için ince saydam tabaka
  const golgeD = new THREE.Mesh(new THREE.PlaneGeometry(60, 26), new THREE.MeshStandardMaterial({ color: '#dfeaec', roughness: .95, transparent: true, opacity: 0, depthWrite: false })); golgeD.position.set(2, 12.9, -8.95); golgeD.receiveShadow = true; S.add(golgeD);

  const tahtaDoku = dokuVeri(512, 512, (u, v, x, y) => { const n = 8, s = Math.floor(v * n), kay = (s * 73 % 5) / 5, k = Math.min((v * n) % 1, 1 - (v * n) % 1), e = Math.abs(((u * 2 + kay) % 1) - .5); const cz = k < .035 || e < .004 ? .62 : 1, damar = .965 + .035 * Math.sin(v * 420 + Math.sin(u * 9 + s * 4) * 3) * Math.sin(u * 3 + s * 9), t = .86 + .14 * ((s * 37 % 11) / 11); const c = 255 * cz * damar * t; return [c, c, c, 255]; });
  tahtaDoku.wrapS = tahtaDoku.wrapT = THREE.RepeatWrapping; tahtaDoku.repeat.set(14, 14); tahtaDoku.colorSpace = THREE.SRGBColorSpace; tahtaDoku.anisotropy = 8; tahtaDoku.generateMipmaps = true; tahtaDoku.minFilter = THREE.LinearMipmapLinearFilter;
  const zeminM = new THREE.MeshStandardMaterial({ map: tahtaDoku, color: '#2a4650', roughness: .5, metalness: 0, envMapIntensity: .25 });
  const zemin = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), zeminM); zemin.rotation.x = -Math.PI / 2; zemin.position.set(2, 0, 21); zemin.receiveShadow = true; S.add(zemin);
  // perde: kıvrımlı kumaş, hafif salınır
  const perdeU = { t: { value: 0 } }, perdeler = [];
  function perde(x0, x1, z, top, faz) {
    const nx = 150, ny = 14, g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, renk = new Float32Array(p.count * 3), w = x1 - x0;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = p.getY(i) + .5, f = u * w * 3.1 + faz + Math.sin(u * w * .9 + faz) * 1.3, a = .20 + .12 * (1 - v), k = Math.sin(f) + .25 * Math.sin(f * 2.3 + 1);
      p.setXYZ(i, x0 + u * w + Math.cos(f) * .05, v * top, z + k * a); const c = .30 + .70 * yumusak(kistir(k * .5 + .5, 0, 1)); renk.set([c, c, c], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(renk, 3)); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ color: '#1b6172', roughness: .82, vertexColors: true, side: THREE.DoubleSide, envMapIntensity: .5 });
    m.onBeforeCompile = s => { s.uniforms.uT = perdeU.t; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float sal=(1.-position.y/${top.toFixed(1)}); transformed.z+=sin(uT*.6+position.x*1.4)*.10*sal; transformed.x+=sin(uT*.43+position.x*.7)*.05*sal;`); };
    const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; S.add(o); perdeler.push(m); return o;
  }
  perde(-14.5, -5.4, -5.2, 13, .4); perde(11.6, 19, -4.4, 13, 2.2);

  // ---- Pati Yolu seti ----
  const set = new THREE.Group(); S.add(set);
  for (const a of ['podyum', 'serit', 'tahta', 'ev', 'pencereler', 'agaclar', 'ufak']) al(a, set);
  const karolar = [];
  Object.keys(dg).filter(a => /^karo_/.test(a) && dg[a].parent === gltf.scene || (/^karo_/.test(a) && dg[a].parent && dg[a].parent.name !== a && !/^karo_/.test(dg[a].parent.name))).forEach(a => {
    const [, x, y, t] = /^karo_(\d)_(\d)_(\w)/.exec(a), o = al(a, set); const k = { o, x: +x, y: +y, t, r: 0, g: 0, y0: o.position.y, z: 0 };
    o.traverse(m => { if (m.isMesh) { m.userData.karo = k; if (m.material.name === 'yol') { m.material = m.material.clone(); m.material.name = 'yolk'; m.material.emissive = C('#ffb84d'); m.material.emissiveIntensity = 0; k.yol = m.material; } } }); karolar.push(k); });
  const COZ = { '1_1': 0, '1_0': 2, '2_0': -1, '2_1': 1 };      // çeyrek dönüş (yukarıdan, +y saat yönü tersi)
  for (const k of karolar) { const c = COZ[k.x + '_' + k.y]; if (c !== undefined) k.coz = c; k.r = k.coz || 0; }
  const bozuk = () => { for (const k of karolar) if (k.coz !== undefined && ((k.x === 1 && k.y === 0) || (k.x === 2 && k.y === 1))) k.r = k.coz + (k.x === 1 ? 1 : 2); };
  bozuk(); karolar.forEach(k => k.g = k.r);
  // yönler: 0 -x, 1 +z(ön), 2 +x, 3 arka ; köşe karo dönüş 0: -x ve ön açık
  const acik = k => { const b = k.t === 's' ? [0, 2] : [0, 1], r = ((k.r % 4) + 4) % 4; return b.map(d => (d + r) % 4); };
  function yolBul() { const m = {}; karolar.forEach(k => { if (k.t !== 'o') m[k.x + '_' + k.y] = k; }); let x = 0, y = 1, g = 0; const yol = []; for (let i = 0; i < 12; i++) { const k = m[x + '_' + y]; if (!k) return { yol, tamam: false }; const a = acik(k); if (!a.includes(g)) return { yol, tamam: false }; yol.push(k); const c = a[0] === g ? a[1] : a[0]; x += [-1, 0, 1, 0][c]; y += [0, -1, 0, 1][c]; g = (c + 2) % 4; if (x === 4 && y === 1) return { yol, tamam: true }; } return { yol, tamam: false }; }

  // ---- Pofuduk ----
  const kedi = new THREE.Group(); kedi.position.copy(KEDI); set.add(kedi); const govde = al('kedi_govde', kedi), kuyruk = al('kedi_kuyruk', kedi), kafa = new THREE.Group(), kafaM = al('kedi_kafa', kafa), yuz = al('kedi_yuz', kafa);
  for (const o of [govde, kuyruk, kafaM, yuz]) o.position.sub(KEDI); kafa.position.copy(kafaM.position); kafaM.position.set(0, 0, 0); yuz.position.set(0, 0, 0); kedi.add(kafa);
  const gozler = []; 
  { const g = new THREE.SphereGeometry(1, 28, 20), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, .5 + p.getX(i) * .5, .5 + p.getY(i) * .5);
    if (gozDoku) { gozDoku.colorSpace = THREE.SRGBColorSpace; }
    const kapaliE = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.12 + .76 * i / 10); kapaliE.push(V(Math.cos(a) * .125, Math.sin(a) * .07 + .05, 0)); }
    for (const q of [-1, 1]) { const doku = gozDoku ? gozDoku.clone() : null; if (doku) doku.needsUpdate = true; const m = new THREE.MeshPhysicalMaterial({ map: doku, color: doku ? '#fff' : '#2a160b', roughness: .12, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .8 });
      const e = new THREE.Group(); e.position.set(q * .238, -.035, .468); e.rotation.y = q * .40; const t = new THREE.Mesh(g, m); t.scale.set(.137, .168, .085); e.add(t);
      const pr = new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), p1 = new THREE.Mesh(g, pr), p2 = new THREE.Mesh(g, pr); p1.scale.set(.042, .046, .012); p1.position.set(.038, .062, .076); p2.scale.set(.02, .022, .01); p2.position.set(-.045, -.06, .074); e.add(p1, p2);
      const l = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(kapaliE), 14, .014, 6), new THREE.MeshStandardMaterial({ color: '#3a1d10', roughness: .7 })); l.position.set(0, .0, .062); l.rotation.x = Math.PI; l.position.y = .05; l.visible = false; e.add(l);
      kafa.add(e); gozler.push({ e, t, p1, p2, l, doku }); } }
  kedi.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.userData.kedi = true; } });
  const K = { kirp: 2, kirpT: 0, zip: -1, bakX: 0, bakY: 0, yolda: null };

  // ---- örtülü oyun ----
  const ortu = al('ortu'); ortu.rotation.y = -.42; const op = al('ortu_podyum'); ortu.userData.ortu = true; const oU = { t: { value: 0 }, dal: { value: new THREE.Vector4(0, 1.5, 1, -9) }, ac: { value: 0 }, isi: { value: 0 }, nefes: { value: sakin ? 0 : 1 } };
  const oM = new THREE.MeshPhysicalMaterial({ color: '#e8447a', roughness: .62, sheen: 1, sheenRoughness: .38, sheenColor: C('#ffb3cb'), side: THREE.DoubleSide, vertexColors: true, envMapIntensity: .45 });
  oM.onBeforeCompile = s => { Object.assign(s.uniforms, { uT: oU.t, uDal: oU.dal, uAc: oU.ac, uIsi: oU.isi, uNef: oU.nefes });
    s.vertexShader = 'uniform float uT,uAc,uNef;uniform vec4 uDal;varying vec3 vL;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      float hh=clamp(position.y/3.2,0.,1.); float dd=distance(position,uDal.xyz); float gc=uT-uDal.w; float da=sin(dd*7.-gc*9.)*exp(-dd*1.1)*exp(-gc*1.5)*step(0.,gc);
      objectNormal=normalize(objectNormal+normalize(position-uDal.xyz+.001)*da*.55);`).replace('#include <begin_vertex>', `vec3 transformed=vec3(position); vL=position;
      float nf=sin(uT*1.15)*.5+.5; transformed.xz*=1.+uNef*.018*nf*smoothstep(.2,1.4,position.y); transformed.y*=1.+uNef*.010*nf;
      transformed+=objectNormal*da*.11;
      float et=smoothstep(1.15,0.,position.y); float on=smoothstep(-.2,1.3,position.z); transformed+=vec3(sin(position.z*3.+uT*1.3),0.,cos(position.x*3.+uT*1.1))*.012*et*uNef;
      transformed.y+=uAc*on*et*(.62+.10*sin(uT*7.+position.x*4.)); transformed.z+=uAc*on*et*.22;`);
    s.fragmentShader = 'uniform float uT,uIsi,uAc;varying vec3 vL;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float ic=smoothstep(1.7,.0,vL.y)*(.55+.45*sin(uT*1.15)); float on2=.35+.65*smoothstep(-.6,1.2,vL.z); vec2 ek=(vL.xy-vec2(0.,2.02))/vec2(.58,.46); float ekr=exp(-pow(dot(ek*ek,ek*ek),1.)*1.3)*smoothstep(.0,.5,vL.z); vec3 ekc=mix(vec3(.25,.85,1.),vec3(1.,.55,.85),.5+.5*sin(uT*.9+vL.y*3.)); totalEmissiveRadiance+=ekc*ekr*(.34+.08*sin(uT*9.)*sin(uT*3.7)+.10*step(.5,fract(vL.y*9.-uT*1.3)))*uIsi*.62;
      totalEmissiveRadiance+=vec3(1.,.52,.22)*(ic*.22+uAc*smoothstep(1.6,0.,vL.y)*1.1)*on2*uIsi;`); };
  ortu.traverse(o => { if (o.isMesh) { o.material = oM; o.userData.ortu = true; } });
  const icIsik = new THREE.PointLight('#ff9a4a', 0, 5.5, 1.6); icIsik.position.set(ORTU.x - .4, .75, ORTU.z + .7); S.add(icIsik);

  // ---- film kamerası, kasalar ----
  const film = new THREE.Group(); film.position.set(-5.7, 0, 2.7); S.add(film); al('kamera_ayak', film); const kelle = al('kamera_kelle', film), ekr = dg.kamera_ekran; ekr.removeFromParent(); film.traverse(o => { if (o.isMesh) o.userData.film = true; });
  const ekM = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, yan: { value: 1 }, resim: { value: null }, var_: { value: 0 } }, vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 u;uniform float t,yan,var_;uniform sampler2D resim;void main(){vec2 p=(u-.5)*vec2(1.64,1.);vec3 c=mix(vec3(.02,.09,.12),texture2D(resim,vec2(u.x,u.y)).rgb,var_);
      vec2 k=abs(u-.5);float cer=step(.43,k.x)*step(k.x,.445)*step(.28,k.y)*step(k.y,.41)+step(.40,k.y)*step(k.y,.42)*step(.34,k.x)*step(k.x,.445);c+=cer*.8;
      float kay=step(length(p-vec2(-.60,.30)),.035)*step(.5,fract(t*.8));c=mix(c,vec3(1.,.12,.1),kay);c*=.92+.08*sin(u.y*220.);gl_FragColor=vec4(c*yan,1.);
      #include <colorspace_fragment>
      }` }); ekM.toneMapped = false; 
  const kasalar = al('kasalar'); kasalar.position.set(-4.3, 0, -1.5); kasalar.rotation.y = .16;
  { const kb = new THREE.Box3().setFromObject(kasalar), g = new THREE.Group(), km = new THREE.MeshStandardMaterial({ color: '#16262d', roughness: .55, envMapIntensity: .6 }), kutu = (w, h, d, x, y, z, m, r) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m || km); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    kutu(1.5, 1.02, .5, 0, .56, 0, km, .07); kutu(1.1, .86, .5, 0, .56, -.3, km, .1); kutu(.9, .06, .5, 0, .03, -.05, km, .02); const e = new THREE.Mesh(new THREE.PlaneGeometry(1.32, .805), ekM); e.position.set(0, .6, .262); g.add(e); for (const x of [.46, .56]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .03, 14), new THREE.MeshStandardMaterial({ color: '#ff8fb1', roughness: .4 })); d.rotation.x = Math.PI / 2; d.position.set(x, .125, .26); g.add(d); }
    g.position.set(.02, kb.max.y - .01, .02); g.rotation.y = -.02; g.userData.ekran = 1; kasalar.add(g); } kasalar.traverse(o => { if (o.isMesh) o.userData.kasa = true; });
  const kasaHali = { r: 0 }, kasaG = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.6), new THREE.MeshBasicMaterial({ color: '#02090c', transparent: true, opacity: .62, depthWrite: false, fog: false })); kasaG.rotation.x = -Math.PI / 2; kasaG.position.set(-4.2, .014, -1.5); S.add(kasaG);

  // ---- askı ve lambalar ----
  const kiris = al('kiris'); const LY = 6.45, LZ = 2.6; kiris.position.set(3.2, LY, LZ);
  const haleD = hale(), huzU = { t: { value: 0 } }, lambalar = [], kolO = dg.lamba_kol, kelO = dg.lamba_kelle, camO = dg.lamba_cam; [kolO, kelO, camO].forEach(o => o.removeFromParent());
  function lamba(x, renk, guc, aci, hedef, golge) {
    const g = new THREE.Group(); g.position.set(x, LY - .2, LZ); S.add(g); const kol = kolO.clone(); kol.position.set(0, 0, 0); const bas = new THREE.Group(); bas.position.y = -.5; const kl = kelO.clone(), cm = camO.clone(); kl.position.set(0, 0, 0); cm.position.set(0, 0, 0); g.add(kol, bas); bas.add(kl, cm);
    const cmM = new THREE.MeshBasicMaterial({ color: renk, toneMapped: false }); cm.traverse(o => { if (o.isMesh) { o.material = cmM; o.castShadow = false; } });
    g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.userData.lamba = lambalar.length; } });
    const s = new THREE.SpotLight(renk, 0, 0, aci, .42, 1.1); s.position.set(0, -.38, 0); s.castShadow = golge; s.shadow.mapSize.set(dusuk ? 512 : 1024, dusuk ? 512 : 1024); s.shadow.camera.near = 1.2; s.shadow.camera.far = 26; s.shadow.bias = -.0006; s.shadow.normalBias = .02; s.shadow.radius = 4; bas.add(s); S.add(s.target);
    const L = 13, r1 = Math.tan(aci) * L * .86, hg = new THREE.CylinderGeometry(.2, r1, L, 96, 1, true); hg.translate(0, -L / 2 - .38, 0);
    const hm = new THREE.ShaderMaterial({ uniforms: { t: huzU.t, renk: { value: C(renk) }, guc: { value: 0 }, L: { value: L } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
      vertexShader: `varying vec3 n,e,w;varying float y;void main(){y=-position.y-.38;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=normalize(-p.xyz);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec3 n,e,w;varying float y;uniform float t,guc,L;uniform vec3 renk;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),2.6);float d=exp(-y*.27)*smoothstep(0.,.25,y);float g=.88+.10*sin(w.y*2.3+w.x*1.7-t*.5)*sin(w.x*3.1+w.z*2.+t*.3);float z=smoothstep(-.05,.9,w.y);gl_FragColor=vec4(renk*f*d*g*z*guc*1.75,1.);
        #include <colorspace_fragment>
        }` }); hm.toneMapped = false; const hz = new THREE.Mesh(hg, hm); hz.renderOrder = 5; bas.add(hz);
    const pr = new THREE.Sprite(new THREE.SpriteMaterial({ map: haleD, color: renk, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false })); pr.position.y = -.42; pr.scale.setScalar(1.15); bas.add(pr);
    const l = { g, bas, s, hm, hz, cmM, pr, renk: C(renk), guc, hedef: hedef.clone(), aim: hedef.clone().add(V((lambalar.length % 2 ? 5 : -5), 3, 4)), ac: 0, kapali: false, sira: lambalar.length }; lambalar.push(l); return l;
  }
  const L0 = lamba(-3.2, '#ffd9a8', 27, .30, V(-.7, .9, .2), true), L1 = lamba(-.7, '#fff1dc', 19, .27, V(.9, .9, 0), true), L2 = lamba(7.7, '#ff9dbb', 42, .27, V(ORTU.x, 1.4, ORTU.z), !dusuk), L3 = lamba(9.6, '#5fd0e6', 110, .22, V(9.4, 0, -1.6), false);
  const gunes = new THREE.SpotLight('#ffe3b4', 0, 0, .46, .02, 0); gunes.position.set(-15, 13.5, 17); gunes.target.position.set(4.6, 2.9, -8); gunes.map = pencereDoku(); gunes.castShadow = true; gunes.shadow.mapSize.set(dusuk ? 1024 : 2048, dusuk ? 1024 : 2048); gunes.shadow.camera.near = 8; gunes.shadow.camera.far = 50; gunes.shadow.bias = -.0005; gunes.shadow.normalBias = .03; gunes.shadow.radius = 3; S.add(gunes, gunes.target);
  const gok = new THREE.HemisphereLight('#7fd3e6', '#1b1420', .3); S.add(gok); const dolgu = new THREE.DirectionalLight('#ffffff', 0); dolgu.position.set(3, 6, 14); S.add(dolgu);
  const arka1 = new THREE.PointLight('#38c3e0', 0, 16, 1.4), arka2 = new THREE.PointLight('#ff6f9d', 0, 14, 1.4); arka1.position.set(-3.6, 3.4, -4.4); arka2.position.set(9.4, 3.6, -4); S.add(arka1, arka2);

  // ---- neon: stüdyonun kendi logosu ----
  const neon = new THREE.Group(), neonM = { p: new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false, transparent: true, fog: false }), b: new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false, transparent: true, fog: false }) }, neonIsik = new THREE.PointLight('#ff6f9d', 0, 13, 1.3);
  { const yollar = { p: ['M7.5,112a28.5,28.5 0 1 0 57,0a28.5,28.5 0 1 0 -57,0', 'M26.5,121 q9,9 19,0'], b: ['M84,136 V102 A14,14 0 0 1 112,102 V136 M112,102 A14,14 0 0 1 140,102 V136', 'M191,95 C188,90 183,88 177,88 C169,88 163,92 163,99 C163,106 169,109 177,111 C186,113 192,117 192,125 C192,132 185,136 177,136 C170,136 164,133 162,128', 'M216,88 V122 A14,14 0 0 0 244,122 V88 V136', 'M272,88 V136 M301,126 A10,10 0 1 0 281,126 A10,10 0 1 0 301,126 M301,116 V136 M313,88 V136 M313,126 A10,10 0 1 1 333,126 A10,10 0 1 1 313,126 M364,120 C362,117 359,116 355,116 C350,116 346,118 346,121 C346,124 349,125 355,126 C361,127 365,128.5 365,131 C365,134.5 360,136 355,136 C350,136 346,135 345,132'] };
    const O = .0182, yap = (d, m, r) => { const sv = `<svg xmlns="http://www.w3.org/2000/svg">${d.map(x => `<path d="${x}"/>`).join('')}</svg>`; const ps = ayar.svg ? ayar.svg(sv) : new SVGLoader().parse(sv).paths; for (const p of ps) for (const alt of p.subPaths) { const nk = alt.getSpacedPoints(Math.max(4, Math.round(alt.getLength() / 3.2))).map(v => V((v.x - 186) * O, (112 - v.y) * O, 0)); if (nk.length < 2) continue; const kapa = nk[0].distanceTo(nk[nk.length - 1]) < .01; if (kapa) nk.pop(); const eg = new THREE.CatmullRomCurve3(nk, kapa, 'catmullrom', .3), o = new THREE.Mesh(new THREE.TubeGeometry(eg, Math.round(nk.length * 1.8), r, 7, kapa), m); o.userData.neon = true; neon.add(o); if (!kapa) for (const u of [nk[0], nk[nk.length - 1]]) { const c = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), m); c.position.copy(u); neon.add(c); } } };
    yap(yollar.p, neonM.p, .058); yap(yollar.b.slice(0, 3), neonM.b, .062); yap(yollar.b.slice(3), neonM.b, .036);
    for (const m of [neonM.p, neonM.b]) { const L = neon.children.filter(o => o.material === m), P = [], I = []; for (const o of L) { const p = o.geometry.attributes.position, n0 = P.length / 3; for (let i = 0; i < p.count; i++) P.push(p.getX(i) + o.position.x, p.getY(i) + o.position.y, p.getZ(i) + o.position.z); for (let i = 0; i < o.geometry.index.count; i++) I.push(o.geometry.index.getX(i) + n0); neon.remove(o); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const o = new THREE.Mesh(g, m); o.userData.neon = true; neon.add(o); }
    for (const x of [27.5, 44.5]) { const c = new THREE.Mesh(new THREE.SphereGeometry(.068, 14, 10), neonM.p); c.position.set((x - 186) * O, (112 - 108) * O, 0); c.name = 'ng'; neon.add(c); }
    const hl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: haleD, color: '#ff7ca6', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); hl.scale.set(11, 5, 1); hl.position.z = -.25; neon.add(hl); neon.userData.hale = hl.material; neon.userData.hl = hl;
    const vk = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.4), new THREE.MeshBasicMaterial({ visible: false })); vk.userData.neon = true; neon.add(vk);
    neon.position.set(4.3, 5.15, -8.55); neon.scale.setScalar(1.0); S.add(neon); neonIsik.position.set(4.3, 5.0, -6.6); S.add(neonIsik); }
  const NEON = { ac: 0, kir: 0 };

  // ---- toz ----
  const tn = dusuk ? 160 : 420, tg = new THREE.BufferGeometry(), tp = new Float32Array(tn * 3), tr = new Float32Array(tn); for (let i = 0; i < tn; i++) { tp.set([M.randFloat(-7, 12), M.randFloat(0, 7), M.randFloat(-3, 6)], i * 3); tr[i] = Math.random(); } tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('r', new THREE.BufferAttribute(tr, 1));
  const tU = { t: huzU.t, guc: { value: 0 }, px: { value: 1 }, a: { value: lambalar.slice(0, 3).map(() => V(0, 0, 0)) }, y: { value: lambalar.slice(0, 3).map(() => V(0, -1, 0)) }, gun: { value: 0 } };
  const tz = new THREE.Points(tg, new THREE.ShaderMaterial({ uniforms: tU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float r;uniform float t,px,gun;uniform vec3 a[3],y[3];varying float p;void main(){vec3 q=position;q.y=mod(q.y+t*(.05+.07*r),7.);q.x+=sin(t*.2+r*40.)*.5;q.z+=cos(t*.17+r*70.)*.4;float i=.05;for(int k=0;k<3;k++){vec3 d=q-a[k];float s=dot(d,y[k]);float m=length(d-y[k]*s);i+=smoothstep(.31,.16,m/max(s,.1))*.9;}p=mix(i,.35,gun)*(.4+.6*sin(t*1.3+r*60.)*.5+.5);vec4 v=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;gl_PointSize=(1.2+2.6*r)*px*13./-v.z;}`,
    fragmentShader: `varying float p;uniform float guc;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.93,.82)*smoothstep(.5,.0,d)*p*guc,1.);}` })); tz.frustumCulled = false; tz.renderOrder = 6; S.add(tz);

  // ---- kamera durakları: [konum, bakış, görüş açısı] ; genis ve dik ----
  const DUR = { g: [[V(-2.2, 4.4, 15.6), V(-2.15, 3.15, 0), 31.5], [V(-2.2, 2.75, 8.6), V(-1.95, 1.5, 0), 31], [V(8.4, 2.1, 8.8), V(7.35, 1.75, -.5), 32], [V(-4.7, 2.5, 8.6), V(-6.2, 1.95, 1), 34], [V(2.4, 6.6, 19), V(2.2, .1, -2), 33]],
    d: [[V(-.2, 3.8, 23), V(.05, 3.9, 0), 32], [V(-.9, 4.9, 24), V(0, -1.3, 0), 30], [V(6.6, 2.6, 14), V(5.7, -.55, -.5), 30], [V(-3.3, 3.7, 20), V(-3.7, -.7, 0), 30], [V(2.5, 8.6, 33), V(2.55, -2.3, -2), 33]] };
  const kp = V(), kh = V();
  function kamera() {
    const oran = D.w / D.h, k = kistir((oran - .62) / (1.25 - .62), 0, 1), i = Math.min(3, Math.floor(D.p)), f = sakin ? Math.round(D.p - i) : yumusak(kistir(D.p - i, 0, 1)); const kar = (s, j) => s[i][j].clone().lerp(s[i + 1][j], f), a = M.lerp(DUR.g[i][2], DUR.g[i + 1][2], f), b = M.lerp(DUR.d[i][2], DUR.d[i + 1][2], f);
    kp.copy(kar(DUR.d, 0)).lerp(kar(DUR.g, 0), k); kh.copy(kar(DUR.d, 1)).lerp(kar(DUR.g, 1), k); let fov = M.lerp(b, a, k);
    if (oran < 2 && k > 0) fov = 2 * Math.atan(Math.tan(fov * Math.PI / 360) * M.lerp(1, Math.min(1.6, 2 / oran), k)) * 180 / Math.PI;
    if (!sakin) { kp.x += D.fare.x * .45 + Math.sin(saat.t * .23) * .08; kp.y += D.fare.y * .22 + Math.sin(saat.t * .31) * .05; }
    kam.position.copy(kp); kam.fov = fov; kam.aspect = oran; kam.lookAt(kh); kam.updateProjectionMatrix();
  }

  // ---- etkileşim ----
  const isin = new THREE.Raycaster(), duzlem = new THREE.Plane(V(0, 0, 1), -.6), gec = V();
  // dokunma için kaba kutular: binlerce üçgen yerine birkaç kutu taranır
  const vekil = [], kutuV = (o, ad, ek = {}, pay = 1) => { o.updateWorldMatrix(true, true); const ters = o.matrixWorld.clone().invert(), b = new THREE.Box3(), c = new THREE.Box3(); o.traverse(m => { if (m.isMesh && m.geometry && m.visible) { m.geometry.computeBoundingBox(); b.union(c.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld.clone().premultiply(ters))); } }); if (ek.karo) { b.max.y = Math.min(b.max.y, b.min.y + .17); } const s_ = b.getSize(V()).multiplyScalar(pay), m = new THREE.Mesh(new THREE.BoxGeometry(s_.x, s_.y, s_.z), new THREE.MeshBasicMaterial()); b.getCenter(m.position); m.visible = false; m.userData = { ad, ...ek }; o.add(m); vekil.push(m); return m; };
  kutuV(kedi, 'kedi', {}, .86); kutuV(film, 'film', {}, .9); kutuV(kasalar, 'kasa'); kutuV(ortu, 'ortu', {}, .82); kutuV(dg.ev, 'set', {}, .8); kutuV(dg.agaclar, 'set', {}, .8); for (const k of karolar) kutuV(k.o, k.coz !== undefined ? 'karo' : 'set', { karo: k }); neon.traverse(o => { if (o.isMesh && !o.material.visible) { o.userData.ad = 'neon'; vekil.push(o); } }); lambalar.forEach((l, i) => kutuV(l.bas.children[0], 'lamba', { lamba: i }));
  function vur(x, y) { isin.setFromCamera(new Vector2(x, y), kam); const h = isin.intersectObjects(vekil, false)[0]; if (!h) return null; const u = h.object.userData; if (u.ad === 'neon' && !neon.visible) return null; return [u.ad, h, u.karo || u.lamba]; }
  function imlec(x, y) { D.fare.set(x, y); isin.setFromCamera(new Vector2(x, y), kam); const v = vur(x, y); if (v && v[0] !== 'neon' && v[0] !== 'lamba') D.imlec.copy(v[1].point); else if (isin.ray.intersectPlane(duzlem, gec)) D.imlec.copy(gec); D.imlec.y = Math.max(0, D.imlec.y); D.imlecVar = 1; D.imlecTaze = saat.t; return v ? v[0] : null; }
  function dokun(x, y) { const v = vur(x, y); if (!v) return null;
    if (v[0] === 'kedi') { if (K.zip < 0 && !K.yolda) K.zip = 0; }
    if (v[0] === 'karo' && !K.yolda) { v[2].r += 1; v[2].z = 1; const y = yolBul(); if (y.tamam) K.yolda = { yol: y.yol, i: -1, t: -.5, geri: false }; }
    if (v[0] === 'ortu') { const p = ortu.worldToLocal(v[1].point.clone()); oU.dal.value.set(p.x, p.y, p.z, saat.t); D.acT = saat.t; }
    if (v[0] === 'film') D.cek = saat.t; if (v[0] === 'kasa') kasaHali.r = saat.t; if (v[0] === 'neon') NEON.kir = saat.t + .9; if (v[0] === 'lamba') lambalar[v[2]].kapali = !lambalar[v[2]].kapali;
    return v[0]; }

  // ---- her kare ----
  const y1 = V(), q1 = new THREE.Quaternion(), asagi = V(0, -1, 0), sonum = (a, b, h, dt) => a + (b - a) * (1 - Math.exp(-h * dt));
  const adim = i => { const k = K.yolda.yol[i]; return V((k.x - 1.5) * T, ZT + .16, -(k.y - 1) * T); };
  function kediGuncelle(dt) {
    const t = saat.t, nefes = sakin ? 0 : Math.sin(t * 2.1); govde.scale.set(1 + nefes * .008, 1 + nefes * .014, 1 + nefes * .012); let y = 0, sx = 1, sy = 1, dy = 0;
    if (K.zip >= 0) { K.zip += dt * 1.9; const z = K.zip; if (z < .18) { sy = 1 - z * 1.1; sx = 1 + z * .6; } else if (z < .82) { const u = (z - .18) / .64; y = Math.sin(u * Math.PI) * .75; sy = 1 + .10 * Math.cos(u * Math.PI * 2); dy = u * Math.PI * 2; } else { const u = (z - .82) / .18; sy = 1 - .16 * Math.sin(u * Math.PI); sx = 1 + .1 * Math.sin(u * Math.PI); } if (z >= 1) { K.zip = -1; } }
    let poz = KEDI, hedefAci = 0;
    if (K.yolda) { const Y = K.yolda; Y.t += dt * 2.6; const n = Y.yol.length; if (Y.t >= 1) { Y.t = 0; Y.i += Y.geri ? -1 : 1; if (!Y.geri && Y.i === n - 1) { Y.geri = true; Y.t = -3.2; Y.sev = 1; } if (Y.geri && Y.i === -1) { K.yolda = null; bozuk(); karolar.forEach(k => { if (k.coz !== undefined) k.z = .6; }); } }
      if (K.yolda) { const a = Y.i < 0 ? KEDI : adim(Y.i), j = Y.i + (Y.geri ? -1 : 1), b = j < 0 ? KEDI : adim(Math.min(j, n - 1)), u = kistir(Y.t, 0, 1); poz = a.clone().lerp(b, yumusak(u)); y = Math.sin(u * Math.PI) * .5; if (Y.t < 0 && Y.geri && Y.i === n - 1) { y = Math.abs(Math.sin(Y.t * 4.2)) * .28; hedefAci = 0; } else hedefAci = Math.atan2(b.x - a.x, b.z - a.z) * .75; sy = 1 + .06 * Math.sin(u * Math.PI * 2); } }
    kedi.position.set(poz.x, poz.y + y, poz.z); kedi.userData.y = y; kedi.scale.set(sx, sy, sx); K.aci = sonum(K.aci || 0, hedefAci, 9, dt); kedi.rotation.y = K.aci + dy;
    // bakış
    kafa.getWorldPosition(y1); const h = D.imlecVar && t - D.imlecTaze < 6 ? D.imlec : kam.position; const bx = kistir(Math.atan2(h.x - y1.x, Math.max(1.2, h.z - y1.z + 2.2)) - kedi.rotation.y, -.85, .85), by = kistir((h.y - y1.y) / 5, -.35, .4); K.bakX = sonum(K.bakX, sakin ? 0 : bx, 5, dt); K.bakY = sonum(K.bakY, sakin ? 0 : by, 5, dt);
    kafa.rotation.set(-K.bakY * .8 + nefes * .012, K.bakX * .75, Math.sin(t * .7) * .03 * (sakin ? 0 : 1) - K.bakX * .08); kuyruk.rotation.z = sakin ? 0 : Math.sin(t * 1.9) * .16; kuyruk.rotation.y = sakin ? 0 : Math.sin(t * 1.3) * .2;
    if (!sakin) { K.kirp -= dt; if (K.kirp < 0) { K.kirp = Math.random() < .2 ? .25 : 2.2 + Math.random() * 3; K.kirpT = .16; } K.kirpT = Math.max(0, K.kirpT - dt); } const mutlu = K.zip > .15 && K.zip < .9 || (K.yolda && K.yolda.geri && K.yolda.t < 0), kap = mutlu || K.kirpT > .03;
    for (const g of gozler) { g.t.visible = g.p1.visible = g.p2.visible = !kap; g.l.visible = kap; g.l.rotation.x = mutlu ? Math.PI : 0; g.l.position.y = mutlu ? .03 : -.02; if (g.doku) g.doku.offset.set(-K.bakX * .11, -K.bakY * .16); g.p1.position.x = .038 + K.bakX * .015; }
  }
  const geceR = { zemin: C('#2f4d57'), perde: C('#1f6f82'), sis: C('#04141b'), pod: C('#22343b'), kasa: C('#1f4450') }, gunR = { zemin: C('#9b8468'), perde: C('#7fb0ba'), sis: C('#dfe6e8'), pod: C('#eef3f3'), kasa: C('#2c6473') };
  function guncelle(dt) {
    dt = Math.min(dt, .05); saat.t += dt; const t = saat.t; D.acilis += dt; D.gun = sakin ? D.gunHedef : (Math.abs(D.gunHedef - D.gun) < .002 ? D.gunHedef : D.gun + Math.sign(D.gunHedef - D.gun) * Math.min(dt * .8, Math.abs(D.gunHedef - D.gun))); D.p = sakin ? D.pHedef : sonum(D.p, D.pHedef, 5.5, dt);
    const g = D.gun, gunA = yumusak(kistir((g - .35) / .65, 0, 1)), a = sakin ? 9 : D.acilis; kamera();
    // lambalar: açılışta ve geceye dönerken sırayla yanar; gündüze dönerken sırayla söner
    const oda = kistir(D.p, 0, 4), setA = 1 - .55 * kistir(oda - 1, 0, 1) * kistir(3 - oda, 0, 1), ortA = 1 + .35 * kistir(1 - Math.abs(oda - 2), 0, 1) - .45 * kistir(1 - Math.abs(oda - 1), 0, 1);
    lambalar.forEach((l, i) => { const esik = .12 + i * .13, bas = .45 + i * .38, ac = !l.kapali && a > bas && g < esik + .02 ? 1 : 0; const once = l.ac; l.ac = sakin ? ac : sonum(l.ac, ac, ac ? 16 : 11, dt); let ti = 1; if (!sakin && ac && a < bas + .34) ti = Math.sin((a - bas) * 60) > -.2 ? 1.25 : .15; const k = l.ac * ti * (i === 2 ? ortA : i < 2 ? setA : 1);
      l.s.intensity = l.guc * k; l.hm.uniforms.guc.value = k * (i === 3 ? .07 : .115); l.cmM.color.copy(l.renk).multiplyScalar(.10 + k * 2.2); l.pr.material.color.copy(l.renk).multiplyScalar(k * .55);
      let h = l.hedef; if (i === 1 && D.imlecVar && !sakin) { h = D.imlec; } if (a < bas && !sakin) h = l.aim; l.aim.lerp(h, 1 - Math.exp(-(i === 1 ? 7 : 3.2) * dt)); if (sakin) l.aim.copy(h); l.bas.getWorldPosition(y1); q1.setFromUnitVectors(asagi, gec.copy(l.aim).sub(y1).normalize()); l.bas.quaternion.copy(q1); l.s.target.position.copy(l.aim);
      if (i < 3) { tU.a.value[i].copy(y1); tU.y.value[i].copy(gec); } });
    // neon
    const nb = a > .25 && g < .5; NEON.ac = sakin ? (nb ? 1 : 0) : sonum(NEON.ac, nb ? 1 : 0, 14, dt); let nt = NEON.ac; if (!sakin && ((a > .25 && a < 1.1) || t < NEON.kir)) nt *= Math.sin(t * 47) + Math.sin(t * 31) > .1 ? 1 : .12; if (!sakin && nb) nt *= .97 + .03 * Math.sin(t * 60);
    neonM.p.color.set('#ff86ad').multiplyScalar(.3 + 2.1 * nt).lerp(C('#e0527f'), gunA); neonM.b.color.set('#fff0e6').multiplyScalar(.16 + 1.7 * nt).lerp(C('#1d5566'), gunA); neon.userData.hale.opacity = nt * .55; neonIsik.intensity = nt * 26; const kn = sakin ? 1 : ((t % 5.3) < .13 ? .12 : 1); neon.children.forEach(o => { if (o.name === 'ng') o.scale.y = kn; });
    { const dik = D.w / D.h < .9, son = D.p > 2, gz = son ? yumusak(kistir((D.p - 3.35) / .5, 0, 1)) : dik ? 0 : 1 - yumusak(kistir((D.p - .12) / .4, 0, 1)); nt *= gz; neon.visible = gz > .01; neonM.p.opacity = neonM.b.opacity = gz;
      if (son) neon.position.set(dik ? 2.5 : 3.3, dik ? 3.9 : 3.5, -8.55); else neon.position.set(5.9, 5.15, -8.55); neonIsik.position.set(neon.position.x, neon.position.y - .2, -6.6); duvarM.uniforms.nk.value.set(neon.position.x, neon.position.y); neonIsik.intensity = nt * 26; neon.userData.hale.opacity = nt * .55; }
    // gündüz
    gunes.intensity = 4.2 * gunA; const gc = kistir((a - .1) / 1.6, 0, 1) * (1 - g); gok.color.set('#5fb8cd').lerp(C('#ffffff'), gunA); gok.groundColor.set('#20101c').lerp(C('#c9d3d4'), gunA); gok.intensity = M.lerp(.42, 1.0, gunA) * (.35 + .65 * Math.max(gc, gunA)); dolgu.intensity = M.lerp(.75 * gc, .55, gunA); arka1.intensity = 46 * gc; arka2.intensity = 34 * gc; S.environmentIntensity = M.lerp(.35 * (.3 + .7 * gc), .55, gunA);
    duvarM.uniforms.gun.value = gunA; duvarM.uniforms.gece.value = gc; duvarM.uniforms.neon.value = nt * (1 - gunA); golgeD.material.opacity = gunA * .85; zeminM.color.copy(geceR.zemin).lerp(gunR.zemin, gunA); perdeler.forEach(m => m.color.copy(geceR.perde).lerp(gunR.perde, gunA)); S.fog.color.copy(geceR.sis).lerp(gunR.sis, gunA); S.background.copy(S.fog.color); mt.podyum.color.copy(geceR.pod).lerp(gunR.pod, gunA); mt.kasa.color.copy(geceR.kasa).lerp(gunR.kasa, gunA);
    mt.serit.emissiveIntensity = M.lerp(3.2 * gc, .25, gunA); mt.pencere.emissiveIntensity = M.lerp(3.4 * gc, .3, gunA); mt.kirmizi.emissiveIntensity = Math.sin(t * 5) > 0 ? 3 : .2;
    D.gunA = gunA; D.yan = M.lerp(.95, .2, gunA); huzU.t.value = perdeU.t.value = t; tU.guc.value = M.lerp(.8 * gc, .5, gunA); tU.gun.value = gunA; tU.px.value = (ayar.px || 1) * D.h / 700;
    // örtü
    const ag = D.acT === undefined ? 9 : t - D.acT, acik_ = sakin ? 0 : yumusak(kistir(ag / .35, 0, 1)) * (1 - yumusak(kistir((ag - 1.1) / .7, 0, 1))); oU.t.value = t; oU.ac.value = acik_; oU.isi.value = M.lerp(1, .25, gunA) * Math.max(gc, gunA); icIsik.intensity = (5 + 3 * Math.sin(t * 1.15) + acik_ * 34) * oU.isi.value;
    // karolar
    const yb = yolBul(); for (const k of karolar) { if (k.coz !== undefined) { k.g = sakin ? k.r : sonum(k.g, k.r, 11, dt); k.z = sonum(k.z, 0, 6, dt); k.o.rotation.y = k.g * Math.PI / 2; k.o.position.y = k.y0 + k.z * .16; } if (k.yol) k.yol.emissiveIntensity = sonum(k.yol.emissiveIntensity, yb.yol.includes(k) ? (yb.tamam || K.yolda ? .55 : .20) : 0, 6, dt); }
    kediGuncelle(dt);
    // film kamerası Pofuduk'u izler; kasa dokununca zıplar
    kelle.rotation.y = Math.atan2(kedi.position.x - film.position.x, kedi.position.z - film.position.z); kelle.rotation.x = 0; ekM.uniforms.t.value = t; const ks = t - kasaHali.r; kasalar.position.y = kasaHali.r && ks < .5 ? Math.abs(Math.sin(ks * 12)) * .12 * (1 - ks * 2) : 0; { const c = yumusak(kistir((D.p - .2) / .65, 0, 1)) * (1 - yumusak(kistir((D.p - 2.1) / .6, 0, 1))); kasalar.position.x = -4.3 - c * 4.6; film.position.z = 2.7 - 1.3 * Math.max(1 - yumusak(kistir(D.p, 0, 1)), yumusak(kistir(D.p - 3, 0, 1))); film.position.x = -5.7 - c * 2.6; kasaG.position.x = kasalar.position.x + .1; } D.flas = D.cek === undefined ? 0 : Math.max(0, 1 - (t - D.cek) * 2.2);
    if (D.flas) dolgu.intensity += D.flas * 4;
    if (H) H.esitle(); lambalar.forEach(l => { l.hm.visible !== undefined; l.hz.visible = l.hm.uniforms.guc.value > .002; l.pr.visible = l.ac > .01; }); neon.userData.hl.visible = neon.userData.hale.opacity > .004; golge.position.set(kedi.position.x, kedi.position.y - (kedi.userData.y || 0) + .012, kedi.position.z); golge.material.opacity = .42 / (1 + (kedi.userData.y || 0) * 2.2);
  }
  // kameranın ekranındaki canlı görüntü
  const mon = new THREE.PerspectiveCamera(26, 1.64, .1, 60); let mh = null, ms = 0;
  function monitor(R) { mh = mh || new THREE.WebGLRenderTarget(256, 156, { colorSpace: THREE.SRGBColorSpace }); mon.position.set(film.position.x + 1.1, 1.75, film.position.z - .5); mon.lookAt(kedi.position.x + .35, 1.3, kedi.position.z); const gz = [film, zemin, tz, kiris, ...lambalar.map(l => l.g)].filter(o => o.visible); gz.forEach(o => o.visible = false); ekM.visible = false; const e = R.getRenderTarget(); R.setRenderTarget(mh); R.render(S, mon); R.setRenderTarget(e); ekM.visible = true; gz.forEach(o => o.visible = true); ekM.uniforms.resim.value = mh.texture; ekM.uniforms.var_.value = 1; }
  // zemindeki yansıma: aynı sahne, y=0 altından, küçük çözünürlükte
  const ak = new THREE.PerspectiveCamera(), YB = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); let yh = null;
  function yansit(R) { const g = Math.round(KAL.yanH * D.w / D.h); if (!yh || yh.width !== g || yh.height !== KAL.yanH) { if (yh) yh.dispose(); yh = new THREE.WebGLRenderTarget(g, KAL.yanH, { colorSpace: THREE.LinearSRGBColorSpace, type: THREE.HalfFloatType }); }
    ak.fov = kam.fov; ak.aspect = kam.aspect; ak.near = kam.near; ak.far = kam.far; ak.position.set(kp.x, -kp.y, kp.z); ak.up.set(0, -1, 0); ak.lookAt(kh.x, -kh.y, kh.z); ak.updateProjectionMatrix(); ak.updateMatrixWorld(); H.zU.yanM.value.copy(YB).multiply(ak.projectionMatrix).multiply(ak.matrixWorldInverse);
    const gz = [zemin, tz, kasaG, ...lambalar.map(l => l.pr)].filter(o => o.visible); gz.forEach(o => o.visible = false); const e = R.getRenderTarget(); H.zU.yan.value = null; R.setRenderTarget(yh); R.render(S, ak); R.setRenderTarget(e); gz.forEach(o => o.visible = true); H.zU.yan.value = yh.texture; }
  // kalite 4 (yüksek) .. 1 (en hafif)
  const KAL = { k: dusuk ? 2 : 4, yanH: 360, yanAra: 1, monAra: 5 }; let ks = 0;
  function kalite(k) { KAL.k = k; Object.assign(KAL, [null, { yanH: 0, monAra: 0 }, { yanH: 180, yanAra: 2, monAra: 30 }, { yanH: 360, yanAra: 1, monAra: 10 }, { yanH: 640, yanAra: 1, monAra: 4 }][k]); ks = 0; tz.visible = k > 1; }
  function oncesi(R) { if (!H) return; const n = ks++; if (KAL.monAra ? n % KAL.monAra === 1 : n === 1) monitor(R); if (KAL.yanH) { if (n % KAL.yanAra === 0) yansit(R); H.zU.yanG.value = D.yan; } else H.zU.yanG.value = 0; }
  function cevre(R) { const e = new THREE.Scene(), kutu = (c, g, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(g), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }; e.background = C('#16323b'); kutu('#ffffff', 9, 0, 9, 3, 7, 4); kutu('#ffe0bd', 7, -8, 5, 6, 4, 6); kutu('#8fe0f2', 6, 9, 3, -4, 3, 8); kutu('#ff9dbb', 5, -7, 2, -7, 3, 6); const p = new THREE.PMREMGenerator(R); S.environment = p.fromScene(e, .05).texture; p.dispose(); }
  const golge = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), new THREE.MeshBasicMaterial({ color: '#02090c', alphaMap: haleD, transparent: true, depthWrite: false, fog: false })); golge.rotation.x = -Math.PI / 2; set.add(golge); kasaG.material.alphaMap = haleD;  golge.renderOrder = 1;
  if (!kaynak) H = hafiflet({ S, D, isiklar: { L0, L1, L2, L3, gunes, gok, dolgu, arka1, arka2, icIsik, neonIsik }, isikVeri: varlik.isikVeri, zeminVeri: varlik.zeminVeri, duvarVeri: varlik.duvarVeri, mt, zeminM, zemin, duvarM, golgeD, perdeler, oM, oU, perdeU, sabitler: [dg.tahta, dg.ev, dg.agaclar, dg.ufak, kiris], GURULTU });
  return { ic: { L0, L1, L2, L3, gunes, arka1, arka2, icIsik, neonIsik, zemin, golgeD, kedi, set, lambalar, tasinan: [kasalar, film], R: { set } }, sahne: S, kam, D, guncelle, imlec, dokun, vur, cevre, monitor, oncesi, kalite, KAL, H, boyut(w, h) { D.w = w; D.h = h; }, kedi: K };
}


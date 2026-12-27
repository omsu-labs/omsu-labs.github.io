// Omsu Labs ana sayfası: tepeden bakılan stüdyo (three.js). Işık Blender'da pişirilir, burada yalnız gösterilir; tarayıcıya bağlı olmayan çekirdek: kur(varlik, ayar)
import { Scene, PerspectiveCamera, Vector2, Vector3, Vector4, Matrix4, Group, Mesh, BufferGeometry, BufferAttribute, ShaderMaterial, PlaneGeometry, Box3, BoxGeometry, MeshBasicMaterial, Raycaster, Plane, Points, Color, AdditiveBlending, MathUtils as M } from 'three';
const V = (x, y, z) => new Vector3(x, y, z), B = (x, y, z) => new Vector3(x, z, -y);   // B: Blender eksenleri
const yum = t => t * t * (3 - 2 * t), kis = M.clamp, sonum = (a, b, h, dt) => a + (b - a) * (1 - Math.exp(-h * dt));
const T = .78, ZT = .62, KEDI = V(-2.05, .4, .1), KAFA = V(-2.05, 1.56, .12), KUYRUK = V(-1.89, .52, -.12), RA = -.2;
// iki yerleşim: geniş ekran ve dik ekran (telefon). Sayılar tools/sahne3b/depo.py ile aynı
export const YERLESIM = {
  g: { A: [3.4, 1], B: [12.6, 4.4], C: [-4.6, 8.4], film: [1.3, -5.1, Math.PI - .25], kasa: [7.1, -2.5, .35], zem: [4.5, 4, 40, 30], dur: [[1, -24, 19, 3.6, 1, 0, 36], [-.8, -11.9, 8.4, 1, .4, .75, 36], [14.9, -9.4, 6, 16.2, 3.6, 1, 36], [-9.2, -2.8, 6.2, -8.6, 8, .5, 36], [3.4, -15, 31, 4.4, 3.2, 0, 34]] },
  d: { A: [0, 0], B: [4.9, 9.6], C: [-4.5, 9.4], film: [3.1, -4.4, Math.PI + .1], kasa: [5.4, -.4, .35], zem: [0, 4, 22, 28], dur: [[.2, -29, 27, .2, 8.7, 0, 53], [-2.2, -19, 11.5, -.4, -2.4, -.4, 50], [7.2, -2.6, 10, 5.2, 8.2, -1.9, 38], [-7.2, -2.6, 10, -4.7, 8.2, -2.3, 38], [.2, -22, 39, .2, -1.5, 0, 50]] } };
const UZAK = [5, 40, 200, 200 * 665 / 1024];

// depo.bin (gzip açılmış) -> [{ad, yer, atlas, geo}]
export function coz(buf) {
  const n = new DataView(buf).getUint32(0, true), b = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), u = new Uint8Array(buf, 4 + n); let p = 0;
  const oku = (N, k, D) => { const c = new D(N * k); for (let j = 0; j < k; j++, p += N * 2) { let o = 0; for (let i = 0; i < N; i++) { const v = u[p + i] | u[p + N + i] << 8; o = o + (v & 1 ? -(v + 1 >> 1) : v >> 1) & 65535; c[i * k + j] = D === Float32Array || D === Int8Array ? (D === Int8Array ? (o > 32767 ? o - 65536 : o) * 4 : o) : o; } } return c; };
  return b.map(([ad, yer, atlas, v, ic, x, y, z, ol]) => { const g = new BufferGeometry(), P = oku(v, 3, Float32Array); for (let i = 0; i < v; i++) { P[i * 3] = P[i * 3] * ol + x; P[i * 3 + 1] = P[i * 3 + 1] * ol + y; P[i * 3 + 2] = P[i * 3 + 2] * ol + z; }
    g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('normal', new BufferAttribute(oku(v, 3, Int8Array), 3, true)); g.setAttribute('uv', new BufferAttribute(oku(v, 2, Uint16Array), 2, true)); g.setIndex(new BufferAttribute(oku(ic, 1, Uint16Array), 1)); return { ad, yer, atlas, geo: g }; });
}

// ortak parlaklık: gece lambalar bölge bölge yanar; hepsi açıkken pişen ışığın aynısı görünür
const ORTAK = `uniform float gun,kar,acik; uniform vec3 lamba; uniform vec2 yA,yB,yC; uniform vec4 im; varying vec3 w;
  vec3 renkVer(vec3 g,vec3 d){ vec3 c; if(gun<=0.)c=g; else if(gun>=1.)c=d; else c=mix(g,d,gun);
    vec3 q=vec3(dot(w.xz-yA,w.xz-yA),dot(w.xz-yB,w.xz-yB),dot(w.xz-yC,w.xz-yC)); vec3 e=exp(-q*vec3(.022,.032,.045)); float s=1.-dot(e/max(1.,e.x+e.y+e.z),1.-lamba);
    float k=mix(s*acik,1.,gun); c*=mix(vec3(.10,.13,.18),vec3(1.),k);
    vec3 f=w-im.xyz; c*=1.+im.w*(1.-gun)*.42*exp(-dot(f,f)*.42); return c; }
  float ka(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void son(vec3 c){ gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(ka(gl_FragCoord.xy)-.5)/200.; }`;

export function kur(v, ayar = {}) {
  const dik = !!ayar.dik, sakin = !!ayar.sakin, Y = YERLESIM[dik ? 'd' : 'g'], S = new Scene(), kam = new PerspectiveCamera(31, 1, .3, 260), t0 = { t: 0 };
  const D = { gun: 0, gunHedef: 0, p: 0, pHedef: 0, imlec: V(0, 1.2, 1), imlecVar: 0, imlecTaze: -99, fare: new Vector2(), f2: new Vector2(), acilis: 0, w: 1, h: 1, lamba: [0, 0, 0], kapali: [0, 0, 0] };
  const yer = a => new Vector2(Y[a][0], -Y[a][1]), bos = { value: null };
  const U = { gun: { value: 0 }, kar: { value: 0 }, acik: { value: 1 }, lamba: { value: V(1, 1, 1) }, yA: { value: yer('A') }, yB: { value: yer('B') }, yC: { value: yer('C') }, im: { value: new Vector4(0, 0, 0, 0) }, t: { value: 0 },
    Sg: { value: null }, Sd: { value: null }, Dg: { value: null }, Dd: { value: null }, Zg: { value: null }, Zd: { value: null }, Ug: { value: null }, Ud: { value: null }, og: { value: null }, od: { value: null }, ters: { value: new Matrix4() }, kediP: { value: new Vector4(KEDI.x, 0, KEDI.z, 1) }, dal: { value: new Vector4(0, 1.5, 1, -9) }, nefes: { value: sakin ? 0 : 1 } };
  const doku = (ad, g, d) => { if (ad === 'o') { U.og.value = g || U.og.value; U.od.value = d || U.od.value; return; } if (g) U[ad + 'g'].value = g; if (d) U[ad + 'd'].value = d; };
  const mal = (atlas, tan = {}, ek = {}) => new ShaderMaterial({ uniforms: { ...U, ga: U[atlas + 'g'], da: U[atlas + 'd'], ...ek }, defines: tan,
    vertexShader: `varying vec2 u; varying vec3 w,nn,lp; varying float dl; uniform mat4 ters; uniform float t,nefes; uniform vec4 dal;
      void main(){ u=uv; vec3 p=position; nn=normal; lp=position; dl=0.;
      #ifdef ORTU
        float dd=distance(p,dal.xyz),gc=t-dal.w,z=dd*5.2-gc*8.,a=exp(-dd*.75)*exp(-gc*1.5)*step(0.,gc)*smoothstep(0.,.5,p.y),da=sin(z)*a; p+=normalize(vec3(p.x,.35,p.z))*da*.10; dl=cos(z)*a*.24;
        float nf=sin(t*1.15)*.5+.5,et=smoothstep(1.3,0.,p.y); p.xz*=1.+nefes*.014*nf*smoothstep(.2,1.4,p.y); p.y*=1.+nefes*.008*nf; p+=vec3(sin(p.z*3.+t*1.3),0.,cos(p.x*3.+t*1.1))*.014*et*nefes*smoothstep(0.,.25,p.y);
      #endif
        vec4 q=modelMatrix*vec4(p,1.); w=q.xyz;
      #ifdef DEKOR
        nn=mat3(ters)*mat3(modelMatrix)*normal; lp=(ters*q).xyz;
      #endif
        gl_Position=projectionMatrix*viewMatrix*q; }`,
    fragmentShader: `varying vec2 u; varying vec3 nn,lp; varying float dl; uniform sampler2D ga,da,og,od; uniform vec4 kediP; ${ORTAK}
      #ifdef KARO
      uniform float yol;
      #endif
      #ifdef GOZ
      uniform vec3 gm,gb; uniform float kapak,mutlu;
      #endif
      void main(){ vec3 g=vec3(0.),d=vec3(0.); if(gun<1.)g=texture2D(ga,u).rgb; if(gun>0.)d=texture2D(da,u).rgb;
      #ifdef DEKOR
        float yk=smoothstep(.2,.8,normalize(nn).y); vec2 o=lp.xz*vec2(1.,-1.)/6.+.5; if(yk>0.&&o.x>0.&&o.y>0.&&o.x<1.&&o.y<1.){ float ev=kediP.w*yk; if(gun<1.)g*=mix(1.,texture2D(og,o).r,ev); if(gun>0.)d*=mix(1.,texture2D(od,o).r,ev); vec2 q=lp.xz-kediP.xz; float gz=(1.-kediP.w)*.5*exp(-dot(q,q)*5.)/(1.+kediP.y*3.)*yk; g*=1.-gz; d*=1.-gz; }
      #endif
      #ifdef KARO
        float my=smoothstep(.06,.22,(g.r+d.r)-(g.g+d.g)*1.12)*yol; g+=g*my*vec3(.9,.7,.35); d+=d*my*vec3(.5,.4,.2);
      #endif
      #ifdef GOZ
        vec2 e=(lp.xy-gm.xy)/gb.xy; float cz=mutlu>.5?abs(e.y-(.42-e.x*e.x*.75)):abs(e.y+.12-e.x*e.x*.25); float km=max(kapak,mutlu),kp=smoothstep(1.-km*2.2-.08,1.-km*2.2,e.y); float ic=km>.95?smoothstep(.20,.12,cz)*smoothstep(1.,.8,abs(e.x)):0.; vec3 tg=vec3(.62,.215,.062)*(1.05-.22*e.y*e.y),td=vec3(.78,.335,.135); g=mix(g,mix(tg,vec3(.02,.006,.003),ic),kp); d=mix(d,mix(td,vec3(.03,.009,.004),ic),kp);
      #endif
        vec3 c=renkVer(g,d);
      #ifdef ORTU
        c*=1.+dl;
      #endif
        son(c); }` });
  // zemin: ortası ayrıntılı, uzağı kaba; ikisi yumuşak geçer. Beton dokusu yakında da canlı kalsın diye ince bir tane eklenir
  const zg = new PlaneGeometry(UZAK[2], UZAK[3]); zg.rotateX(-Math.PI / 2);
  const zemin = new Mesh(zg, new ShaderMaterial({ uniforms: { ...U, z: { value: new Vector4(...Y.zem) }, uz: { value: new Vector4(...UZAK) } }, vertexShader: `varying vec3 w; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`,
    fragmentShader: `uniform sampler2D Zg,Zd,Ug,Ud; uniform vec4 z,uz; ${ORTAK}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ka(i),ka(i+vec2(1,0)),f.x),mix(ka(i+vec2(0,1)),ka(i+1.),f.x),f.y);}
      void main(){ vec2 p=vec2(w.x,-w.z),a=(p-z.xy)/z.zw+.5,b=(p-uz.xy)/uz.zw+.5; vec2 k=min(a,1.-a)*z.zw; float m=smoothstep(.05,1.6,min(k.x,k.y)); vec2 dx=dFdx(a),dy=dFdy(a),ex=dFdx(b),ey=dFdy(b); vec3 g=vec3(0.),d=vec3(0.);
        if(gun<1.){ if(m<1.)g=textureGrad(Ug,b,ex,ey).rgb; if(m>0.)g=mix(g,textureGrad(Zg,a,dx,dy).rgb,m); } if(gun>0.){ if(m<1.)d=textureGrad(Ud,b,ex,ey).rgb; if(m>0.)d=mix(d,textureGrad(Zd,a,dx,dy).rgb,m); }
        float s=length(fwidth(p)),n=(vn(p*46.)-.5)*smoothstep(.03,.008,s)+(vn(p*19.)-.5)*smoothstep(.07,.02,s)*.7; vec3 c=renkVer(g,d); son(c*(1.+n*.13)); }` })); zemin.position.set(UZAK[0], 0, -UZAK[1]); S.add(zemin);

  // ---- nesneler ----
  const nes = {}; for (const o of v.model) nes[o.ad] = o;
  const G = { A: new Group(), B: new Group(), C: new Group(), P: new Group() }; for (const a of 'ABC') { G[a].position.copy(B(...Y[a], 0)); S.add(G[a]); } G.P.position.copy(B(Y.A[0], Y.A[1] - .25, 0)); G.P.rotation.y = RA; S.add(G.P); G.P.updateMatrixWorld(true); U.ters.value.copy(G.P.matrixWorld).invert();
  const mS = mal('S', { DEKOR: 1 }), mD = mal('D'), mK = mal('S'), koy = (ad, m, us) => { const o = new Mesh(nes[ad].geo, m); o.name = ad; (us || G[nes[ad].yer]).add(o); return o; };
  const tasi = (ad, m, pivot, us) => { nes[ad].geo.translate(-pivot.x, -pivot.y, -pivot.z); const o = koy(ad, m, us); o.position.copy(pivot); return o; };
  for (const a of ['fon1', 'set', 'pencereler']) koy(a, mS); for (const a of ['fon1_a', 'fon2', 'fon2_a', 'bos', 'kutu1', 'kutu1_yuz', 'kutu2', 'kutu2_yuz']) koy(a, mD);
  // film kamerası ve kasalar dik ekranda başka yerde durur
  const Yg = YERLESIM.g, baska = (adlar, a) => { const d = new Group(), i = new Group(); i.position.copy(B(-Yg[a][0], -Yg[a][1], 0)); d.add(i); d.position.copy(B(Y[a][0], Y[a][1], 0)); d.rotation.y = Y[a][2] - Yg[a][2]; G.A.add(d); return [d, adlar.map(x => koy(x, mD, i))]; };
  const [film, [, kelle]] = baska(['kamera_ayak', 'kamera_kelle'], 'film'), [kasalar] = baska(['kasalar'], 'kasa'); { const p = B(Yg.film[0], Yg.film[1], 1.48 * 1.15); kelle.geometry.translate(-p.x, -p.y, -p.z); kelle.position.copy(p); }
  const oM = mal('D', { ORTU: 1 }), ortu = koy('ortu', oM);

  // ---- karolar ----
  const COZ = { '1_1': 0, '1_0': 2, '2_0': -1, '2_1': 1 }, karolar = [];
  for (const a in nes) { const m = /^karo_(\d)_(\d)_(\w)/.exec(a); if (!m) continue; const k = { x: +m[1], y: +m[2], t: m[3], r: 0, g: 0, z: 0, yol: { value: 0 } }; k.o = tasi(a, mal('S', { DEKOR: 1, KARO: 1 }, { yol: k.yol }), V((k.x - 1.5) * T, ZT, -(k.y - 1) * T)); const c = COZ[k.x + '_' + k.y]; if (c !== undefined) k.coz = c; k.r = k.coz || 0; karolar.push(k); }
  const bozuk = () => { for (const k of karolar) if (k.coz !== undefined && ((k.x === 1 && k.y === 0) || (k.x === 2 && k.y === 1))) k.r = k.coz + (k.x === 1 ? 1 : 2); }; bozuk(); karolar.forEach(k => k.g = k.r);
  const acik = k => (k.t === 's' ? [0, 2] : [0, 1]).map(d => (d + ((k.r % 4) + 4) % 4) % 4);
  function yolBul() { const m = {}; karolar.forEach(k => { if (k.t !== 'o') m[k.x + '_' + k.y] = k; }); let x = 0, y = 1, g = 0; const yol = []; for (let i = 0; i < 12; i++) { const k = m[x + '_' + y]; if (!k) return { yol, tamam: false }; const a = acik(k); if (!a.includes(g)) return { yol, tamam: false }; yol.push(k); const c = a[0] === g ? a[1] : a[0]; x += [-1, 0, 1, 0][c]; y += [0, -1, 0, 1][c]; g = (c + 2) % 4; if (x === 4 && y === 1) return { yol, tamam: true }; } return { yol, tamam: false }; }

  // ---- Pofuduk ----
  const kedi = new Group(), govde = new Group(), kafa = new Group(), kuyruk = new Group(); kedi.position.copy(KEDI); G.P.add(kedi); kedi.add(govde, kafa, kuyruk); kafa.position.copy(KAFA).sub(KEDI); kuyruk.position.copy(KUYRUK).sub(KEDI);
  const bagla = (ad, us, pv, m = mK) => { nes[ad].geo.translate(-pv.x, -pv.y, -pv.z); const o = new Mesh(nes[ad].geo, m); o.name = ad; us.add(o); return o; };
  bagla('kedi_govde', govde, KEDI); bagla('kedi_kafa', kafa, KAFA); bagla('kedi_yuz', kafa, KAFA); bagla('kedi_kuyruk', kuyruk, KUYRUK);
  const kapak = { value: 0 }, mutluU = { value: 0 }, benek = []; for (const q of ['goz0', 'goz1']) { const o = bagla(q, kafa, KAFA, null), b = new Box3().setFromBufferAttribute(o.geometry.attributes.position); o.material = mal('S', { GOZ: 1 }, { kapak, mutlu: mutluU, gm: { value: b.getCenter(V(0, 0, 0)) }, gb: { value: b.getSize(V(0, 0, 0)).multiplyScalar(.5) } }); benek.push(bagla(q + 'p', kafa, KAFA)); }
  const K = { kirp: 2, kirpT: 0, zip: -1, bakX: 0, bakY: 0, yolda: null };

  // ---- ışıkta uçuşan toz (yalnız gece) ----
  const tn = 130, tg = new BufferGeometry(), tp = new Float32Array(tn * 3), tr = new Float32Array(tn); for (let i = 0; i < tn; i++) { const a = 'AAABBC'[i % 6]; tp.set([Y[a][0] + (Math.random() - .5) * 7, Math.random() * 6, -Y[a][1] + 2 + (Math.random() - .5) * 6], i * 3); tr[i] = Math.random(); } tg.setAttribute('position', new BufferAttribute(tp, 3)); tg.setAttribute('r', new BufferAttribute(tr, 1));
  const tU = { t: U.t, guc: { value: 0 }, px: { value: 1 } }, toz = new Points(tg, new ShaderMaterial({ uniforms: tU, transparent: true, depthWrite: false, blending: AdditiveBlending, vertexShader: `attribute float r;uniform float t,px;varying float p;void main(){vec3 q=position;q.y=mod(q.y+t*(.04+.06*r),6.);q.x+=sin(t*.2+r*40.)*.5;q.z+=cos(t*.17+r*70.)*.4;p=(.35+.65*sin(t*.7+r*60.)*sin(t*.31+r*20.))*smoothstep(0.,.6,q.y)*smoothstep(6.,4.5,q.y);vec4 m=viewMatrix*vec4(q,1.);gl_PointSize=px*(.7+r)*38./-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying float p;uniform float guc;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.93,.82)*smoothstep(.5,.0,d)*max(p,0.)*guc,1.);}` })); toz.frustumCulled = false; toz.renderOrder = 6; S.add(toz);

  // ---- kamera ----
  const kp = V(0, 0, 0), kh = V(0, 0, 0), DU = Y.dur.map(d => [B(d[0], d[1], d[2]), B(d[3], d[4], d[5]), d[6]]), kalk = [0, dik ? 7 : 3.2, dik ? 3 : 5, 0];
  function kamera(dt) {
    const oran = D.w / D.h, i = Math.min(3, Math.floor(D.p)), f = sakin ? Math.round(D.p - i) : yum(kis(D.p - i, 0, 1)), a = DU[i], b = DU[i + 1], od = M.lerp(a[2], b[2], f); kp.lerpVectors(a[0], b[0], f); kh.lerpVectors(a[1], b[1], f); kp.y += kalk[i] * Math.sin(f * Math.PI) ** 2;
    // geniş ekranda yatay kadraj, dik ekranda dikey kadraj korunur; aradaki ekranlarda sahne kesilmez
    let tn = 18 / od; if (!dik) tn *= oran >= 1.6 ? 1 / 1.7778 : 1 / Math.max(oran, 1) * .9; else if (oran < .5) tn *= .5 / oran;
    const fov = 2 * Math.atan(tn) * 180 / Math.PI;
    if (!sakin) { D.f2.x = sonum(D.f2.x, D.fare.x, 3, dt); D.f2.y = sonum(D.f2.y, D.fare.y, 3, dt); const uz = kp.distanceTo(kh) / 16; kp.x += (D.f2.x * .55 + Math.sin(t0.t * .23) * .10) * uz; kp.y += (D.f2.y * .3 + Math.sin(t0.t * .31) * .06) * uz; }
    kam.position.copy(kp); kam.fov = fov; kam.aspect = oran; kam.lookAt(kh); kam.updateProjectionMatrix();
  }

  // ---- dokunma ----
  const isin = new Raycaster(), duzlem = new Plane(V(0, 1, 0), -.7), gec = V(0, 0, 0), vekil = [], gor = new MeshBasicMaterial({ visible: false });
  const kutuV = (o, ad, ek = {}, pay = 1) => { o.updateWorldMatrix(true, true); const ters = o.matrixWorld.clone().invert(), b = new Box3(), c = new Box3(); o.traverse(m => { if (m.isMesh && m.geometry) { m.geometry.computeBoundingBox(); b.union(c.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld.clone().premultiply(ters))); } }); const s = b.getSize(V(0, 0, 0)), q = new Mesh(new BoxGeometry(s.x * pay, s.y, s.z * pay), gor); b.getCenter(q.position); q.userData = { ad, ...ek }; o.add(q); vekil.push(q); };
  S.updateMatrixWorld(true); kutuV(kedi, 'kedi', {}, .86); kutuV(film, 'film', {}, .8); kutuV(kasalar, 'kasa'); kutuV(ortu, 'ortu', {}, .8); for (const k of karolar) kutuV(k.o, k.coz !== undefined ? 'karo' : 'set', { karo: k });
  G.A.children.concat(G.B.children).forEach(o => { if (/^kutu\d_yuz/.test(o.name)) kutuV(o, 'lamba', { lamba: o.name[4] - 1 }); });
  { const e = new Mesh(new BoxGeometry(1.7, 2, 1.7), gor); e.position.set(2.05, 1.2, -.1); e.userData.ad = 'set'; G.P.add(e); const f = new Mesh(new BoxGeometry(4, 1.6, 1), gor); f.position.set(-.4, 1.5, -1.8); f.userData.ad = 'set'; G.P.add(f); vekil.push(e, f); }
  const nk = new Vector2(); function vur(x, y) { isin.setFromCamera(nk.set(x, y), kam); const h = isin.intersectObjects(vekil, false)[0]; return h ? [h.object.userData.ad, h, h.object.userData.karo || h.object.userData.lamba] : null; }
  function imlec(x, y) { D.fare.set(x, y); const v = vur(x, y); if (v) D.imlec.copy(v[1].point); else if (isin.ray.intersectPlane(duzlem, gec)) D.imlec.copy(gec); D.imlecVar = 1; D.imlecTaze = t0.t; return v ? v[0] : null; }
  function dokun(x, y) { const v = vur(x, y); if (!v) return null; const t = t0.t;
    if (v[0] === 'kedi' && K.zip < 0 && !K.yolda) K.zip = 0;
    if (v[0] === 'karo' && !K.yolda) { v[2].r += 1; v[2].z = 1; const y = yolBul(); if (y.tamam) K.yolda = { yol: y.yol, i: -1, t: -.5, geri: false }; }
    if (v[0] === 'ortu') { const p = ortu.worldToLocal(v[1].point.clone()); U.dal.value.set(p.x, p.y, p.z, t); }
    if (v[0] === 'film') D.cek = t; if (v[0] === 'kasa') D.kasaT = t; if (v[0] === 'lamba') D.kapali[v[2]] ^= 1; return v[0]; }

  // ---- her kare ----
  const y1 = V(0, 0, 0), adim = i => { const k = K.yolda.yol[i]; return V((k.x - 1.5) * T, ZT + .16, -(k.y - 1) * T); };
  function kediGuncelle(dt) {
    const t = t0.t, nefes = sakin ? 0 : Math.sin(t * 2.1); govde.scale.set(1 + nefes * .008, 1 + nefes * .014, 1 + nefes * .012); let y = 0, sx = 1, sy = 1, dy = 0;
    if (K.zip >= 0) { K.zip += dt * 1.9; const z = K.zip; if (z < .18) { sy = 1 - z * 1.1; sx = 1 + z * .6; } else if (z < .82) { const u = (z - .18) / .64; y = Math.sin(u * Math.PI) * .75; sy = 1 + .10 * Math.cos(u * Math.PI * 2); dy = u * Math.PI * 2; } else { const u = (z - .82) / .18; sy = 1 - .16 * Math.sin(u * Math.PI); sx = 1 + .1 * Math.sin(u * Math.PI); } if (z >= 1) K.zip = -1; }
    let poz = KEDI, hedefAci = 0;
    if (K.yolda) { const Y = K.yolda; Y.t += dt * 2.6; const n = Y.yol.length; if (Y.t >= 1) { Y.t = 0; Y.i += Y.geri ? -1 : 1; if (!Y.geri && Y.i === n - 1) { Y.geri = true; Y.t = -3.2; } if (Y.geri && Y.i === -1) { K.yolda = null; bozuk(); karolar.forEach(k => { if (k.coz !== undefined) k.z = .6; }); } }
      if (K.yolda) { const a = Y.i < 0 ? KEDI : adim(Y.i), j = Y.i + (Y.geri ? -1 : 1), b = j < 0 ? KEDI : adim(Math.min(j, n - 1)), u = kis(Y.t, 0, 1); poz = a.clone().lerp(b, yum(u)); y = Math.sin(u * Math.PI) * .5; if (Y.t < 0 && Y.geri && Y.i === n - 1) y = Math.abs(Math.sin(Y.t * 4.2)) * .28; else hedefAci = Math.atan2(b.x - a.x, b.z - a.z) * .75; sy = 1 + .06 * Math.sin(u * Math.PI * 2); } }
    kedi.position.set(poz.x, poz.y + y, poz.z); kedi.scale.set(sx, sy, sx); K.aci = sonum(K.aci || 0, hedefAci, 9, dt); kedi.rotation.y = K.aci + dy; const uz = Math.hypot(poz.x - KEDI.x, poz.z - KEDI.z); U.kediP.value.set(poz.x, y, poz.z, kis(1 - uz * 1.6, 0, 1) * kis(1 - y * 1.5, 0, 1));
    // bakış: imleç yakın zamanda oynadıysa ona, yoksa kameraya
    kafa.getWorldPosition(y1); const h = D.imlecVar && t - D.imlecTaze < 6 ? D.imlec : kam.position, ac = Math.atan2(h.x - y1.x, Math.max(1.2, h.z - y1.z + 2.2)) - RA - kedi.rotation.y, bx = kis(Math.atan2(Math.sin(ac), Math.cos(ac)), -.8, .8), by = kis((h.y - y1.y) / 14, -.2, .32); K.bakX = sonum(K.bakX, sakin ? 0 : bx, 5, dt); K.bakY = sonum(K.bakY, sakin ? 0 : by, 5, dt);
    kafa.rotation.set(-K.bakY * .7 + nefes * .012, K.bakX * .75 + .15, sakin ? 0 : Math.sin(t * .7) * .03 - K.bakX * .08); kuyruk.rotation.z = sakin ? 0 : Math.sin(t * 1.9) * .16; kuyruk.rotation.y = sakin ? 0 : Math.sin(t * 1.3) * .2;
    if (!sakin) { K.kirp -= dt; if (K.kirp < 0) { K.kirp = Math.random() < .2 ? .25 : 2.2 + Math.random() * 3; K.kirpT = .18; } K.kirpT = Math.max(0, K.kirpT - dt); }
    const m = K.zip > .15 && K.zip < .9 || (K.yolda && K.yolda.geri && K.yolda.t < 0); mutluU.value = m ? 1 : 0; kapak.value = K.kirpT > 0 ? Math.sin(K.kirpT / .18 * Math.PI) ** .5 : 0; benek.forEach(b => b.visible = !m && kapak.value < .35);
  }
  function guncelle(dt) {
    dt = Math.min(dt, .05); const t = t0.t += dt; D.acilis += dt; D.gun = sakin ? D.gunHedef : Math.abs(D.gunHedef - D.gun) < .002 ? D.gunHedef : D.gun + Math.sign(D.gunHedef - D.gun) * Math.min(dt * 1.1, Math.abs(D.gunHedef - D.gun)); D.p = sakin ? D.pHedef : sonum(D.p, D.pHedef, 5.5, dt); kamera(dt);
    // lambalar açılışta sırayla yanar; bir durağa gelince öbürleri biraz kısılır
    const a = sakin ? 99 : D.acilis, p = D.p, od = i => 1 - kis(Math.abs(p - i), 0, 1), kisik = Math.max(od(1), od(2), od(3)); [1, 2, 3].forEach((d, i) => { const bas = .25 + i * .32, yak = a > bas && !D.kapali[i] ? 1 - kisik * .45 * (1 - od(d)) : 0; let k = D.lamba[i] = sakin ? yak : sonum(D.lamba[i], yak, yak > D.lamba[i] + .3 ? 14 : 5, dt); if (!sakin && a > bas && a < bas + .3 && !D.kapali[i]) k *= Math.sin((a - bas) * 70) > -.2 ? 1 : .2; U.lamba.value.setComponent(i, k); });
    U.gun.value = yum(D.gun); U.acik.value = 1; U.t.value = t; tU.guc.value = sakin ? 0 : .34 * (1 - U.gun.value) * D.lamba[0]; tU.px.value = (ayar.px || 1) * D.h / 700; toz.visible = tU.guc.value > .01;
    const iw = !sakin && D.imlecVar && t - D.imlecTaze < 5 ? 1 : 0; D.imW = sonum(D.imW || 0, iw, 4, dt); const im = U.im.value; im.x = sonum(im.x, D.imlec.x, 9, dt); im.y = sonum(im.y, D.imlec.y, 9, dt); im.z = sonum(im.z, D.imlec.z, 9, dt); im.w = D.imW;
    // flaş: film kamerasına dokununca
    if (D.cek !== undefined && t - D.cek < .7) { const f = Math.exp(-(t - D.cek) * 6) * 1.1; U.lamba.value.addScalar(f); }
    // örtü ara sıra kendi kendine kıpırdar: altında bir şey var
    if (!sakin && t - U.dal.value.w > (D.kip || 6)) { D.kip = 5 + Math.random() * 4; U.dal.value.set((Math.random() - .5) * 1.2, .7 + Math.random() * 1.3, 1.1, t); }
    const yb = yolBul(); for (const k of karolar) { if (k.coz !== undefined) { k.g = sakin ? k.r : sonum(k.g, k.r, 11, dt); k.z = sonum(k.z, 0, 6, dt); k.o.rotation.y = k.g * Math.PI / 2; k.o.position.y = ZT + k.z * .16; } if (k.t !== 'o') k.yol.value = sonum(k.yol.value, yb.yol.includes(k) ? (yb.tamam || K.yolda ? .9 : .28) : 0, 6, dt); }
    kediGuncelle(dt); kelle.rotation.y = sakin ? 0 : Math.sin(t * .35) * .07; const ks = D.kasaT === undefined ? 9 : t - D.kasaT; kasalar.position.y = ks < .5 ? Math.abs(Math.sin(ks * 12)) * .12 * (1 - ks * 2) : 0;
  }
  return { sahne: S, kam, D, U, guncelle, imlec, dokun, vur, doku, kedi: K, karolar, boyut(w, h) { D.w = w; D.h = h; }, dik };
}

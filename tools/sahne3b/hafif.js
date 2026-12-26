// Hafif ışık: gölgeli ışıklar önceden pişirilir (isik.bin, zemin/duvar haritası), karede yalnız imleci izleyen spot hesaplanır.
import * as THREE from 'three';
export const EN = { A: [8, 10, 14, 14], gunes: 5, zemin: [8, 10, 14, 14, 5, 14, 14, 1] };       // kodlama: kök(v/en)
export const ZEM = { x0: -15, z0: -9, w: 34, d: 26, W: 544, H: 416 }, DUV = { x0: -19, y0: 0, w: 44, h: 16, W: 704, H: 256 };
const ORTAK = `uniform vec4 uSev; uniform vec3 uRA[4]; uniform vec3 uGunes,uGokU,uGokA,uDolR,uDolY,uCevR; uniform vec3 uL1p,uL1y,uL1r; uniform vec2 uL1c; uniform vec3 uSis; uniform vec2 uSisA; uniform vec4 uPod[3];`;
const L1 = `vec3 l1(vec3 w,vec3 n,float yari){ vec3 d=uL1p-w; float m=length(d); d/=m; float c=smoothstep(uL1c.x,uL1c.y,dot(-d,uL1y)); float nl=mix(max(dot(n,d),0.),max(dot(n,d)*.6+.4,0.),yari); return uL1r*c*nl/pow(max(m,.3),1.1); }`;
const CIKIS = `#include <tonemapping_fragment>
#include <colorspace_fragment>`;
export function hafiflet({ S, D, isiklar, isikVeri, zeminVeri, duvarVeri, mt, zeminM, zemin, duvarM, golgeD, perdeler, oM, oU, perdeU, sabitler, GURULTU }) {
  const C = h => new THREE.Color(h), { L0, L1: L1_, L2, L3, gunes, gok, dolgu, arka1, arka2, icIsik } = isiklar, U = { uSev: { value: new THREE.Vector4() }, uRA: { value: [C(L0.renk), C(L2.renk), arka1.color.clone(), arka2.color.clone()] }, uGunes: { value: C('#000') }, uGokU: { value: C('#000') }, uGokA: { value: C('#000') }, uDolR: { value: C('#000') }, uDolY: { value: dolgu.position.clone().normalize() }, uCevR: { value: C('#000') },
    uL1p: { value: new THREE.Vector3() }, uL1y: { value: new THREE.Vector3(0, -1, 0) }, uL1r: { value: C('#000') }, uL1c: { value: new THREE.Vector2(Math.cos(L1_.s.angle), Math.cos(L1_.s.angle * (1 - L1_.s.penumbra))) }, uSis: { value: S.fog.color }, uSisA: { value: new THREE.Vector2(36, 85) },
    uPod: { value: [new THREE.Vector4(0, .38, 0, 2.7), new THREE.Vector4(5.7, 1.4, -.5, 1.2), new THREE.Vector4(5.7, 2.9, -.5, .95)] } };
  // pişmiş ışığı geometrilere dağıt
  const geo = [], gor = new Set(); S.updateMatrixWorld(true); S.traverse(o => { if (o.isMesh && (o.material.isMeshStandardMaterial) && o !== zemin && o !== golgeD && !gor.has(o.geometry)) { gor.add(o.geometry); geo.push(o.geometry); } });
  if (isikVeri) { let p = 0; const dz = (n, k) => { const a = new Uint8Array(n * k); for (let j = 0; j < k; j++) { let o = 0; for (let i = 0; i < n; i++) { o = o + isikVeri[p++] & 255; a[i * k + j] = o; } } return new THREE.BufferAttribute(a, k, true); }; for (const g of geo) { const n = g.attributes.position.count; g.setAttribute('iA', dz(n, 4)); g.setAttribute('iB', dz(n, 2)); g.deleteAttribute('color'); } if (p !== isikVeri.length) throw new Error('ışık verisi uymuyor ' + p + ' ' + isikVeri.length); }
  const esle = [];
  const V = (ek1 = '', ek2 = '') => `${ORTAK} attribute vec4 iA; attribute vec2 iB;
#ifdef BIRLESIK
attribute vec4 renkP; varying vec4 vR;
#endif
varying vec3 vI,vN,vW; varying float vAO; varying float vS;
#ifdef DOKU
varying vec2 vU; uniform vec2 uKay;
#endif
${ek1}
void main(){ vec3 objectNormal=normal; vec3 transformed=position; ${ek2}
  vec4 w=modelMatrix*vec4(transformed,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*objectNormal);
  vec4 a=iA*iA*vec4(${EN.A.map(v => v.toFixed(1)).join(',')})*uSev; float gs=iB.y*iB.y*${EN.gunes.toFixed(1)}; vAO=iB.x;
  vI=uRA[0]*a.x+uRA[1]*a.y+uRA[2]*a.z+uRA[3]*a.w+uGunes*gs+(mix(uGokA,uGokU,vN.y*.5+.5)+uDolR*max(dot(vN,uDolY),0.))*mix(iB.x,1.,.15)+uCevR*iB.x;
#ifdef DOKU
  vU=uv+uKay;
#endif
#ifdef BIRLESIK
  vR=vec4(renkP.rgb*renkP.rgb,renkP.a);
#endif
  vec4 v=viewMatrix*w; vS=smoothstep(uSisA.x,uSisA.y,-v.z); gl_Position=projectionMatrix*v; }`;
  const F = (ek1 = '', ek2 = '') => `${ORTAK} uniform vec3 renk,emis; uniform float parl; varying vec3 vI,vN,vW; varying float vAO,vS;
#ifdef BIRLESIK
varying vec4 vR;
#endif
#ifdef DOKU
uniform sampler2D map; varying vec2 vU;
#endif
${L1}
${ek1}
void main(){ vec3 V=normalize(cameraPosition-vW),n=normalize(vN); if(dot(n,V)<0.) n=-n; vec3 al=renk; float pa=parl;
#ifdef BIRLESIK
  al=vR.rgb; pa=vR.a;
#endif
#ifdef DOKU
  al*=texture2D(map,vU).rgb;
#endif
  vec3 ir=vI+l1(vW,n,0.)*(.3+.7*vAO); vec3 c=al*ir*.31831; float nv=max(dot(n,V),0.),f=pow(1.-nv,4.); vec3 r=reflect(-V,n);
  float ce=smoothstep(.25,.95,r.y+.18*r.x); c+=(uCevR*(.12+2.2*ce)+vI*.05)*pa*(.05+.6*f)*(.35+.65*vAO); vec3 emi=emis;
  ${ek2}
  c+=emi; gl_FragColor=vec4(mix(c,uSis,vS),1.);
${CIKIS}
}`;
  function yap(m, ad) { const metal = m.metalness || 0, def = {}; if (m.map) def.DOKU = 1; const u = { ...U, renk: { value: C('#fff') }, emis: { value: C('#000') }, parl: { value: Math.pow(1 - m.roughness, 1.3) * 1.6 + metal * .9 + (m.name === 'podyum' ? .5 : 0) }, map: { value: m.map || null }, uKay: { value: m.map ? m.map.offset : new THREE.Vector2() } }; let a, b, c, d;
    if (ad === 'perde') { u.uT = perdeU.t; a = 'uniform float uT;'; b = `float sal=1.-position.y/13.; transformed.z+=sin(uT*.6+position.x*1.4)*.10*sal; transformed.x+=sin(uT*.43+position.x*.7)*.05*sal;`; }
    if (ad === 'ortu') { Object.assign(u, { uT: oU.t, uDal: oU.dal, uAc: oU.ac, uIsi: oU.isi, uNef: oU.nefes });
      a = 'uniform float uT,uAc,uNef;uniform vec4 uDal;varying vec3 vL;'; b = `float dd=distance(position,uDal.xyz),gc=uT-uDal.w,da=sin(dd*7.-gc*9.)*exp(-dd*1.1)*exp(-gc*1.5)*step(0.,gc); objectNormal=normalize(objectNormal+normalize(position-uDal.xyz+.001)*da*.55); vL=position;
        float nf=sin(uT*1.15)*.5+.5; transformed.xz*=1.+uNef*.018*nf*smoothstep(.2,1.4,position.y); transformed.y*=1.+uNef*.010*nf; transformed+=objectNormal*da*.11;
        float et=smoothstep(1.15,0.,position.y),on=smoothstep(-.2,1.3,position.z); transformed+=vec3(sin(position.z*3.+uT*1.3),0.,cos(position.x*3.+uT*1.1))*.012*et*uNef; transformed.y+=uAc*on*et*(.62+.10*sin(uT*7.+position.x*4.)); transformed.z+=uAc*on*et*.22;`;
      c = 'uniform float uT,uIsi,uAc;varying vec3 vL;'; d = `c+=vec3(1.,.42,.6)*ir*.31831*f*.5; float ic=smoothstep(1.7,.0,vL.y)*(.55+.45*sin(uT*1.15)),on2=.35+.65*smoothstep(-.6,1.2,vL.z); vec2 ek=(vL.xy-vec2(0.,2.02))/vec2(.58,.46); vec2 e2=ek*ek; float ekr=exp(-dot(e2,e2)*1.3)*smoothstep(.0,.5,vL.z); vec3 ekc=mix(vec3(.25,.85,1.),vec3(1.,.55,.85),.5+.5*sin(uT*.9+vL.y*3.));
        emi+=ekc*ekr*(.34+.08*sin(uT*9.)*sin(uT*3.7)+.10*step(.5,fract(vL.y*9.-uT*1.3)))*uIsi*.62+vec3(1.,.52,.22)*(ic*.22+uAc*smoothstep(1.6,0.,vL.y)*1.1)*on2*uIsi;`; }
    const y = new THREE.ShaderMaterial({ defines: def, uniforms: u, vertexShader: V(a, b), fragmentShader: F(c, d), side: m.side }); y.name = m.name; esle.push([m, u, metal]); return y; }
  const yeni = new Map(); S.traverse(o => { if (!o.isMesh || !o.material.isMeshStandardMaterial || o === zemin || o === golgeD) return; const m = o.material; if (!yeni.has(m)) yeni.set(m, yap(m, perdeler.includes(m) ? 'perde' : m === oM ? 'ortu' : '')); o.material = yeni.get(m); o.castShadow = o.receiveShadow = false; });
  // hiç kıpırdamayanlar tek çizimde
  const bir = [], degis = /podyum|serit|pencere|kirmizi|lens|kasa$|mercek|yol/; for (const kok of sabitler) kok.traverse(o => { if (o.isMesh && o.material.isShaderMaterial && o.material.name && !degis.test(o.material.name)) bir.push(o); });
  if (isikVeri && bir.length) { let nv = 0, ni = 0; bir.forEach(o => { nv += o.geometry.attributes.position.count; ni += o.geometry.index.count; }); const P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), A = new Uint8Array(nv * 4), B = new Uint8Array(nv * 2), Rk = new Uint8Array(nv * 4), I = new Uint32Array(ni); let v0 = 0, i0 = 0; const v = new THREE.Vector3(), nm = new THREE.Matrix3();
    for (const o of bir) { o.updateWorldMatrix(true, false); const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, u = esle.find(e => e[1] === o.material.uniforms), rc = u[0].color, mk = 1 - .5 * u[2]; nm.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(P, (v0 + i) * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.set([v.x * 127, v.y * 127, v.z * 127], (v0 + i) * 3); Rk.set([rc.r, rc.g, rc.b].map(q => Math.sqrt(q * mk) * 255).concat(Math.min(1, o.material.uniforms.parl.value) * 255), (v0 + i) * 4); }
      A.set(g.attributes.iA.array, v0 * 4); B.set(g.attributes.iB.array, v0 * 2); for (let i = 0; i < g.index.count; i++) I[i0 + i] = g.index.getX(i) + v0; v0 += p.count; i0 += g.index.count; o.removeFromParent(); }
    const g = new THREE.BufferGeometry(); for (const [a, d, k, z] of [['position', P, 3, false], ['normal', N, 3, true], ['iA', A, 4, true], ['iB', B, 2, true], ['renkP', Rk, 4, true]]) g.setAttribute(a, new THREE.BufferAttribute(d, k, z)); g.setIndex(new THREE.BufferAttribute(I, 1));
    S.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ defines: { BIRLESIK: 1 }, uniforms: { ...U, renk: { value: C('#fff') }, emis: { value: C('#000') }, parl: { value: 0 } }, vertexShader: V(), fragmentShader: F(), side: THREE.DoubleSide }))); }
  // zemin: iki dört kanallı pişmiş harita + tahta + imleç spotu + yansıma
  const harita = (veri, W, H, kanal, ad) => { const n = W * H, d = new Uint8Array(n * 4); for (let k = 0; k < 4; k++) if (kanal + k < ad) for (let i = 0; i < n; i++) d[i * 4 + k] = veri ? veri[(kanal + k) * n + i] : 0; const t = new THREE.DataTexture(d, W, H); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const z1 = harita(zeminVeri, ZEM.W, ZEM.H, 0, 8), z2 = harita(zeminVeri, ZEM.W, ZEM.H, 4, 8), zEn = i => 'vec4(' + EN.zemin.slice(i, i + 4).map(v => v.toFixed(1)).join(',') + ')';
  const zU = { ...U, z1: { value: z1 }, z2: { value: z2 }, map: { value: zeminM.map }, renk: { value: zeminM.color }, uR2: { value: [C(L3.renk), icIsik.color.clone()] }, uS2: { value: new THREE.Vector2() }, yan: { value: null }, yanM: { value: new THREE.Matrix4() }, yanG: { value: 0 } };
  const ZOKU = `uniform sampler2D z1,z2; uniform vec3 uR2[2]; uniform vec2 uS2; vec3 zis(vec3 w){ vec2 q=(w.xz-vec2(${ZEM.x0.toFixed(1)},${ZEM.z0.toFixed(1)}))/vec2(${ZEM.w.toFixed(1)},${ZEM.d.toFixed(1)}); vec4 a=texture2D(z1,q),b=texture2D(z2,q); a*=a*${zEn(0)}*uSev; b*=b*${zEn(4)}; return uRA[0]*a.x+uRA[1]*a.y+uRA[2]*a.z+uRA[3]*a.w+uGunes*b.x+uR2[0]*b.y*uS2.x+uR2[1]*b.z*uS2.y+(uGokU+uDolR*uDolY.y+uCevR)*(.35+.65*b.w); }`;
  zemin.material = new THREE.ShaderMaterial({ uniforms: zU, defines: { YANSIMA: 1 }, vertexShader: `${ORTAK} varying vec3 vW; varying vec2 vU; varying float vS; varying vec4 vY; uniform mat4 yanM; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vU=uv*14.; vec4 v=viewMatrix*w; vS=smoothstep(uSisA.x,uSisA.y,-v.z); vY=yanM*w; gl_Position=projectionMatrix*v; }`,
    fragmentShader: `${ORTAK} ${ZOKU} ${L1} uniform sampler2D map,yan; uniform vec3 renk; uniform float yanG; varying vec3 vW; varying vec2 vU; varying float vS; varying vec4 vY;
      float disk(vec3 w,vec4 p){ vec3 d=uL1p-w; float k=(p.y-w.y)/d.y; vec2 q=w.xz+d.xz*k; return smoothstep(p.w*.9,p.w*1.08,length(q-p.xz)); }
      void main(){ vec3 V=normalize(cameraPosition-vW); vec3 t=texture2D(map,vU).rgb; vec3 l=l1(vW,vec3(0.,1.,0.),0.); if(l.r+l.b>.002) l*=disk(vW,uPod[0])*disk(vW,uPod[1])*disk(vW,uPod[2]); vec3 is=zis(vW)+l; float fr=.18+.82*pow(1.-max(V.y,0.),3.2); vec3 c=renk*t*is*.42+is*fr*(.35+.65*t.g)*.030;
        c+=uCevR*(.10+.9*fr)*.10*t.g;
      #ifdef YANSIMA
        if(yanG>.001){ vec2 q=vY.xy/vY.w; float dg=.92+.08*sin(vW.x*9.)*sin(vW.z*3.); vec3 s=vec3(0.); for(int i=-3;i<=3;i++){ float f=float(i); s+=min(texture2D(yan,q+vec2(.0011*f*(mod(f,2.)*2.-1.),.0052*f*dg)).rgb,vec3(1.1))*exp(-f*f*.15); } s*=.232; float kn=smoothstep(22.,13.,abs(vW.x-2.))*smoothstep(13.,8.,abs(vW.z-1.)); c+=s*yanG*1.9*fr*kn*(.8+.2*t.g); }
      #endif
        gl_FragColor=vec4(mix(c,uSis,vS),1.);
${CIKIS}
}` });
  // podyum üstleri de zemin haritasını okur (altlarındaki zemin görünmez)
  { const pm = yeni.get(mt.podyum); if (pm) { Object.assign(pm.uniforms, { z1: zU.z1, z2: zU.z2, uR2: zU.uR2, uS2: zU.uS2 }); pm.fragmentShader = pm.fragmentShader.replace('void main(){', ZOKU + 'void main(){').replace('vec3 ir=vI+', 'vec3 vI2=n.y>.6?zis(vW)*mix(.55,1.,vAO):vI; vec3 ir=vI2+'); } }
  // duvar: gündüz güneşi ve pencere gölgesi haritadan
  const dT = harita(duvarVeri, DUV.W, DUV.H, 0, 1); Object.assign(duvarM.uniforms, { dT: { value: dT }, uGunes: U.uGunes, uGokU: U.uGokU, uGokA: U.uGokA, uDolR: U.uDolR, uCevR: U.uCevR });
  duvarM.fragmentShader = duvarM.fragmentShader.replace('uniform float gun', 'uniform sampler2D dT;uniform vec3 uGunes,uGokU,uGokA,uDolR,uCevR;uniform float gun').replace('g*=.94+.06*gr(w*.35);', `vec2 dq=(w.xy-vec2(${DUV.x0.toFixed(1)},0.))/vec2(${DUV.w.toFixed(1)},${DUV.h.toFixed(1)}); float ds=texture2D(dT,dq).r; ds*=ds*${EN.gunes.toFixed(1)}; vec3 li=vec3(.738,.823,.838)*(uGunes*ds+(uGokU+uGokA)*.5+uDolR*.89+uCevR)*.31831; g=mix(g,li*.9,.27);`);
  duvarM.needsUpdate = true; golgeD.visible = false; golgeD.removeFromParent();
  for (const l of [L0, L1_, L2, L3]) l.s.visible = false; for (const l of [gunes, gok, dolgu, arka1, arka2, icIsik, isiklar.neonIsik]) l.visible = false; S.environment = null;
  const q = new THREE.Quaternion(), CEV = [C('#3a4c50'), C('#f0f2ee')];
  function esitle() { const Lp = L1_.s; U.uSev.value.set(L0.s.intensity / L0.guc, L2.s.intensity / L2.guc, arka1.intensity / 46, arka2.intensity / 34); U.uGunes.value.copy(gunes.color).multiplyScalar(gunes.intensity / 4.2); U.uGokU.value.copy(gok.color).multiplyScalar(gok.intensity); U.uGokA.value.copy(gok.groundColor).multiplyScalar(gok.intensity); U.uDolR.value.copy(dolgu.color).multiplyScalar(dolgu.intensity);
    U.uCevR.value.copy(CEV[0]).lerp(CEV[1], D.gunA || 0).multiplyScalar(S.environmentIntensity * 1.0); Lp.updateWorldMatrix(true, false); U.uL1p.value.setFromMatrixPosition(Lp.matrixWorld); U.uL1y.value.copy(Lp.target.position).sub(U.uL1p.value).normalize(); U.uL1r.value.copy(Lp.color).multiplyScalar(Lp.intensity); zU.uS2.value.set(L3.s.intensity / L3.guc, icIsik.intensity / 5);
    for (const [m, u, metal] of esle) { u.renk.value.copy(m.color).multiplyScalar(1 - .5 * metal); if (m.emissive) u.emis.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity); } }
  return { esitle, zU, zemin, U, geo };
}

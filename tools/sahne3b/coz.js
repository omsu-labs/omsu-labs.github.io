// sahne.bin (gzip açılmış ArrayBuffer) -> three nesne ağacı
import { Group, Mesh, BufferGeometry, BufferAttribute, MeshStandardMaterial, DoubleSide } from 'three';
export function coz(buf) {
  const n = new DataView(buf).getUint32(0, true), b = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), u = new Uint8Array(buf, 4 + n); let p = 0;
  const oku = (adet, k, T, q) => { const N = adet * k, c = new T(N); for (let j = 0; j < k; j++) { let o = 0; for (let i = 0; i < adet; i++) { const s = j * adet + i, v = u[p + s] | u[p + N + s] << 8; o = o + (v & 1 ? -(v + 1 >> 1) : v >> 1) & 65535; const w = T === Uint16Array || o < 32768 ? o : o - 65536; c[i * k + j] = q ? w / q : w; } } p += N * 2; return c; };
  const mal = b.m.map(a => { const m = new MeshStandardMaterial({ roughness: a[4], metalness: a[5], side: DoubleSide }); m.name = a[0]; m.color.setRGB(a[1], a[2], a[3]); return m; }), kok = new Group();
  for (const e of b.n) { const g = new Group(); g.name = e.a; g.position.fromArray(e.k); for (const [mi, v, ic, r, uv] of e.p) { const o = new BufferGeometry(); o.setAttribute('position', new BufferAttribute(oku(v, 3, Float32Array, 2048), 3)); o.setAttribute('normal', new BufferAttribute(oku(v, 3, Int8Array), 3, true));
    if (r) { const t = oku(v, 1, Uint8Array), c = new Uint8Array(v * 3); for (let i = 0; i < v; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = t[i]; o.setAttribute('color', new BufferAttribute(c, 3, true)); } if (uv) o.setAttribute('uv', new BufferAttribute(oku(v, 2, Float32Array, 8192), 2));
    o.setIndex(new BufferAttribute(oku(ic, 1, v > 65535 ? Uint32Array : Uint16Array), 1)); g.add(new Mesh(o, mal[mi])); } kok.add(g); }
  return { scene: kok };
}
// isik.bin -> köşe ışığı, zemin haritası, duvar haritası
export function isikCoz(buf, ZEM, DUV) { const n = new DataView(buf).getUint32(0, true), u = new Uint8Array(buf), a = 4 + n, b = a + ZEM.W * ZEM.H * 8, ac = (i, j, W) => { const d = u.slice(i, j); for (let k = 0; k < d.length; k++) if (k % W) d[k] = d[k] + d[k - 1]; return d; }; return { isikVeri: u.subarray(4, a), zeminVeri: ac(a, b, ZEM.W), duvarVeri: ac(b, b + DUV.W * DUV.H, DUV.W) }; }

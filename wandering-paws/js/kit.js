// Atelier de formes : assemble des primitives en un seul maillage coloré par sommet.
// aux = (numéro de pièce, souplesse au vent, allumage nocturne, matière). Le numéro de pièce trace les traits d'encre.
import * as T from '../vendor/three.module.min.js';
export const MAT = { matte: 0, metal: 1, glass: 2, leaf: 3, lamp: 4, glow: 5, fur: 6, gloss: 7, cloth: 8 };
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3(), C = new T.Color();
const cache = new Map();
const memo = (k, f) => { let g = cache.get(k); if (!g) { g = f(); cache.set(k, g); } return g; };

export function chamferBox(w, h, d, b) { // boîte biseautée : l'arête nette capte la lumière
  b = Math.min(b, w * .49, h * .49, d * .49); const X = w / 2, Y = h / 2, Z = d / 2, pos = [], nor = [];
  const quad = (a, b2, c, e) => { const n = new T.Vector3().crossVectors(new T.Vector3().subVectors(b2, a), new T.Vector3().subVectors(c, a)).normalize(); const mid = a.clone().add(c); if (n.dot(mid) < 0) { [b2, e] = [e, b2]; n.negate(); } for (const p of [a, b2, c, a, c, e]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); } };
  const v = (x, y, z) => new T.Vector3(x, y, z);
  for (const s of [-1, 1]) {
    quad(v(s * X, -Y + b, -Z + b), v(s * X, Y - b, -Z + b), v(s * X, Y - b, Z - b), v(s * X, -Y + b, Z - b));
    quad(v(-X + b, s * Y, -Z + b), v(X - b, s * Y, -Z + b), v(X - b, s * Y, Z - b), v(-X + b, s * Y, Z - b));
    quad(v(-X + b, -Y + b, s * Z), v(X - b, -Y + b, s * Z), v(X - b, Y - b, s * Z), v(-X + b, Y - b, s * Z));
    for (const t of [-1, 1]) {
      quad(v(s * X, t * (Y - b), -Z + b), v(s * X, t * (Y - b), Z - b), v(s * (X - b), t * Y, Z - b), v(s * (X - b), t * Y, -Z + b));
      quad(v(s * X, -Y + b, t * (Z - b)), v(s * X, Y - b, t * (Z - b)), v(s * (X - b), Y - b, t * Z), v(s * (X - b), -Y + b, t * Z));
      quad(v(-X + b, s * Y, t * (Z - b)), v(X - b, s * Y, t * (Z - b)), v(X - b, s * (Y - b), t * Z), v(-X + b, s * (Y - b), t * Z));
      for (const u of [-1, 1]) { const A = v(s * X, t * (Y - b), u * (Z - b)), B = v(s * (X - b), t * Y, u * (Z - b)), D = v(s * (X - b), t * (Y - b), u * Z); const n = new T.Vector3(s, t, u).normalize(); const tri = s * t * u > 0 ? [A, B, D] : [A, D, B]; for (const p of tri) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); } }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g;
}
const ALIAS = { r: 0 };
export class Kit {
  constructor() { this.p = []; this.stack = []; this.base = new T.Matrix4(); this.id = 1; this.bone = 0; }
  // push/pop : repère local
  at(x, y, z, ry = 0, s = 1, rx = 0, rz = 0) { this.stack.push(this.base.clone()); this.base.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? new T.Vector3(s, s, s) : new T.Vector3(...s))); return this; }
  end() { this.base = this.stack.pop(); return this; }
  add(geo, col, o = {}) {
    const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = o;
    E.set(rx, ry, rz, 'YXZ'); M.compose(V.set(x, y, z), Q.setFromEuler(E), S.set(sx, sy, sz)); M.premultiply(this.base);
    if (o.id === undefined) this.id++;
    this.p.push({ geo, m: M.clone(), col, col2: o.col2, id: o.id ?? this.id, wind: o.wind || 0, night: o.night || 0, mat: MAT[o.mat] ?? 0, bone: o.bone ?? this.bone, flat: o.flat, shade: o.shade ?? .2, jag: o.jag || 0, fn: o.fn }); return this;
  }
  box(w, h, d, col, x = 0, y = 0, z = 0, o = {}) { const b = o.b ?? Math.min(w, h, d) * .16; return this.add(memo(`b${w},${h},${d},${b}`, () => chamferBox(w, h, d, b)), col, { x, y, z, ...o }); }
  cyl(r1, r2, h, col, x = 0, y = 0, z = 0, o = {}) { const n = o.n || 10; return this.add(memo(`c${r1},${r2},${h},${n},${o.open || 0}`, () => new T.CylinderGeometry(r1, r2, h, n, 1, !!o.open).toNonIndexed()), col, { x, y, z, ...o }); }
  cone(r, h, col, x = 0, y = 0, z = 0, o = {}) { return this.cyl(0.001, r, h, col, x, y, z, { n: 8, ...o }); }
  ball(r, col, x = 0, y = 0, z = 0, o = {}) { const n = o.n || 12; return this.add(memo(`s${n}`, () => new T.SphereGeometry(1, n, Math.max(5, n * .7 | 0)).toNonIndexed()), col, { x, y, z, ...o, sx: r * (o.sx || 1), sy: r * (o.sy || 1), sz: r * (o.sz || 1) }); }
  ico(r, col, x = 0, y = 0, z = 0, o = {}) { const d = o.d ?? 1; return this.add(memo(`i${d}`, () => new T.IcosahedronGeometry(1, d)), col, { x, y, z, flat: 1, ...o, sx: r * (o.sx || 1), sy: r * (o.sy || 1), sz: r * (o.sz || 1) }); }
  torus(R, r, col, x = 0, y = 0, z = 0, o = {}) { const a = o.arc || Math.PI * 2, n = o.n || 16; return this.add(memo(`t${R},${r},${a},${n}`, () => new T.TorusGeometry(R, r, 6, n, a).toNonIndexed()), col, { x, y, z, ...o }); }
  lathe(pts, col, x = 0, y = 0, z = 0, o = {}) { return this.add(memo('l' + pts.join() + (o.n || 14), () => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), o.n || 14).toNonIndexed()), col, { x, y, z, ...o }); }
  cap(r, a, b, col, o = {}) { // capsule entre deux points
    const A = new T.Vector3(...a), B = new T.Vector3(...b), L = A.distanceTo(B), n = o.n || 8, r2 = o.r2 ?? r;
    const g = memo(`k${r.toFixed(3)},${r2.toFixed(3)},${L.toFixed(3)},${n}`, () => { const p = []; for (let i = 0; i <= 4; i++) { const t = -Math.PI / 2 + i * Math.PI / 8; p.push(new T.Vector2(Math.max(.001, Math.cos(t) * r), Math.sin(t) * r)); } for (let i = 0; i <= 4; i++) { const t = i * Math.PI / 8; p.push(new T.Vector2(Math.max(.001, Math.cos(t) * r2), L + Math.sin(t) * r2)); } return new T.LatheGeometry(p, n).toNonIndexed(); });
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()), m = new T.Matrix4().compose(A, q, new T.Vector3(1, 1, 1));
    this.at(0, 0, 0); this.base.multiply(m); this.add(g, col, o); return this.end();
  }
  extrude(pts, depth, col, x = 0, y = 0, z = 0, o = {}) { // profil 2D (x,y) épaissi en z, centré
    const g = memo('e' + pts.join() + depth + (o.bevel ?? .1) + (o.holes || ''), () => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); (o.holes || []).forEach(h => s.holes.push(new T.Path(h.map(p => new T.Vector2(...p))))); const b = o.bevel ?? .1, e = new T.ExtrudeGeometry(s, { depth: depth - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: o.bs || 1, steps: 1 }); e.translate(0, 0, -depth / 2 + b); return e.index ? e.toNonIndexed() : e; });
    return this.add(g, col, { x, y, z, ...o });
  }
  blade(pts, col, o = {}) { // surface plate à deux faces (feuille, drapeau)
    const g = memo('f' + pts.join(), () => { const s = new T.ShapeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p)))).toNonIndexed(), a = s.attributes.position.array, n = a.length, q = new Float32Array(n * 2), m = new Float32Array(n * 2); q.set(a); for (let i = 0; i < n; i += 9) for (let k = 0; k < 3; k++) for (let c = 0; c < 3; c++) q[n + i + k * 3 + c] = a[i + (2 - k) * 3 + c]; for (let i = 2; i < n; i += 3) { m[i] = 1; m[n + i] = -1; } const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(q, 3)); G.setAttribute('normal', new T.BufferAttribute(m, 3)); return G; });
    return this.add(g, col, o);
  }
  merge(kit) { for (const q of kit.p) this.p.push({ ...q, m: q.m.clone().premultiply(this.base), id: q.id + this.id }); this.id += kit.id + 1; return this; }
  build(skinned = false) {
    let n = 0; for (const q of this.p) n += q.geo.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), aux = new Float32Array(n * 4), si = skinned && new Uint16Array(n * 4), sw = skinned && new Float32Array(n * 4);
    let k = 0; const v = new T.Vector3(), nn = new T.Vector3(), nm = new T.Matrix3(), c1 = new T.Color(), c2 = new T.Color();
    for (const q of this.p) {
      const P = q.geo.attributes.position, N = q.geo.attributes.normal, k0 = k; nm.getNormalMatrix(q.m); const flip = q.m.determinant() < 0; let lo = 1e9, hi = -1e9;
      for (let i = 0; i < P.count; i++, k++) {
        const i2 = flip ? i - i % 3 + (2 - i % 3) : i; v.fromBufferAttribute(P, i2);
        if (q.fn) q.fn(v);
        if (q.jag) { const h = Math.sin(v.x * 12.98 + v.y * 78.2 + v.z * 37.7) * 43758.5; v.multiplyScalar(1 + (h - Math.floor(h) - .5) * q.jag); }
        v.applyMatrix4(q.m); nn.fromBufferAttribute(N, i2).applyMatrix3(nm).normalize();
        pos[k * 3] = v.x; pos[k * 3 + 1] = v.y; pos[k * 3 + 2] = v.z; nor[k * 3] = nn.x; nor[k * 3 + 1] = nn.y; nor[k * 3 + 2] = nn.z; if (v.y < lo) lo = v.y; if (v.y > hi) hi = v.y;
        if (skinned) { si[k * 4] = q.bone; sw[k * 4] = 1; }
      }
      if (q.flat || q.fn) { const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); for (let i = k0; i < k; i += 3) { a.fromArray(pos, i * 3); b.fromArray(pos, i * 3 + 3); c.fromArray(pos, i * 3 + 6); b.sub(a); c.sub(a); b.cross(c).normalize(); for (let e = 0; e < 3; e++) b.toArray(nor, (i + e) * 3); } }
      c1.setHex(q.col); c2.setHex(q.col2 ?? q.col); if (q.col2 === undefined) { const m = 1 - q.shade; c2.setRGB(c1.r * m * .92, c1.g * m * .88, c1.b * Math.min(1.05, m * 1.12)); } // bas de pièce peint plus sombre et plus froid
      const H = Math.max(.001, hi - lo);
      for (let i = k0; i < k; i++) { const t = (pos[i * 3 + 1] - lo) / H, u = q.col2 === undefined ? Math.min(1, t * 1.7) : t; col[i * 3] = c2.r + (c1.r - c2.r) * u; col[i * 3 + 1] = c2.g + (c1.g - c2.g) * u; col[i * 3 + 2] = c2.b + (c1.b - c2.b) * u; aux[i * 4] = q.id % 97; aux[i * 4 + 1] = typeof q.wind === 'function' ? q.wind(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]) : q.wind; aux[i * 4 + 2] = q.night; aux[i * 4 + 3] = q.mat; }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('tint', new T.BufferAttribute(col, 3)); g.setAttribute('aux', new T.BufferAttribute(aux, 4));
    if (skinned) { g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); }
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

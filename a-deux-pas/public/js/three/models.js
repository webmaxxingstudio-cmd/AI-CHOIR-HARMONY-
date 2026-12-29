// Lecture des modèles sculptés (assets/models.js) et matière « pâte à modeler ».
import * as THREE from '../../vendor/three.module.min.js';
import { index, data } from '../../assets/models.js';

const brut = atob(data), octets = new Uint8Array(brut.length); for (let i = 0; i < brut.length; i++) octets[i] = brut.charCodeAt(i);
const bin = octets.buffer;
const geos = new Map();
const toLinear = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });

export const has = (name) => name in index;

export function geo(name) {
  if (geos.has(name)) return geos.get(name);
  const e = index[name];
  if (!e) throw new Error('Modèle inconnu : ' + name);
  const n = e.v * 3, q = new Uint16Array(bin, e.p, n), p = new Float32Array(n), nn = new Int8Array(bin, e.n, n), nf = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = i % 3; p[i] = e.lo[a] + (q[i] / 65535) * (e.hi[a] - e.lo[a]); nf[i] = nn[i] / 127; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nf, 3));
  if ('c' in e) {
    const c = new Uint8Array(bin, e.c, n), cf = new Float32Array(n);
    for (let i = 0; i < n; i++) cf[i] = toLinear[c[i]];
    g.setAttribute('color', new THREE.BufferAttribute(cf, 3));
  }
  if ('u' in e) {
    const u = new Uint16Array(bin, e.u, e.v * 2), uf = new Float32Array(e.v * 2);
    for (let i = 0; i < uf.length; i++) uf[i] = u[i] / 65535;
    g.setAttribute('uv', new THREE.BufferAttribute(uf, 2));
  }
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, e.i, e.t * 3).slice(), 1));
  g.computeBoundingSphere();
  g.userData.shared = true;           // jamais détruite avec une scène
  geos.set(name, g);
  return g;
}

/** Matière douce avec un liseré de lumière, comme un jouet en vinyle. */
export function clay(color = '#ffffff', o = {}) {
  const { rim = .35, vertex = true, ...rest } = o;
  const m = new THREE.MeshStandardMaterial({ color, vertexColors: vertex, roughness: .72, metalness: 0, ...rest });
  m.onBeforeCompile = (s) => {
    s.uniforms.rimK = { value: rim };
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float rimK;')
      .replace('#include <opaque_fragment>', `
        float rimF = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.);
        outgoingLight += rimF * rimK * (diffuseColor.rgb * .75 + .12) * smoothstep(-.6, .7, normal.y + .25);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'clay';
  return m;
}

const shared = new Map();
/** Matière partagée entre objets identiques */
export function clayOf(color = '#ffffff', o) {
  const k = color + JSON.stringify(o || {});
  if (!shared.has(k)) { const m = clay(color, o); m.userData.shared = true; shared.set(k, m); }
  return shared.get(k);
}

export function part(name, mat, shadow = true) {
  const m = new THREE.Mesh(geo(name), mat || clayOf());
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}

export function prop(name, x = 0, y = 0, z = 0, s = 1, ry = 0, mat) {
  const m = part(name, mat);
  m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = ry;
  return m;
}

/** Beaucoup d'exemplaires d'un même objet : list = [x, y, z, échelle, rotation] */
export function many(name, list, mat, shadow = true) {
  const g = typeof name === 'string' ? geo(name) : name;
  const m = new THREE.InstancedMesh(g, mat || clayOf(), list.length), d = new THREE.Object3D();
  list.forEach(([x, y, z, s = 1, r = 0], i) => { d.position.set(x, y, z); d.scale.setScalar(s); d.rotation.y = r; d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.castShadow = shadow; m.receiveShadow = true;
  m.computeBoundingSphere();
  return m;
}

/** Libère une scène, sans toucher à ce qui est partagé. */
export function disposeTree(root) {
  root.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    for (const m of [].concat(o.material || [])) {
      if (m.userData.shared) continue;
      if (m.map && !m.map.userData.shared) m.map.dispose();
      m.dispose();
    }
  });
}

/** Boîte aux coins ronds */
export function rbox(w, h, d, r = .06, seg = 3) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const g = new THREE.BoxGeometry(w, h, d, seg * 2 + 1, seg * 2 + 1, seg * 2 + 1), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const half = [w / 2, h / 2, d / 2];
    ['x', 'y', 'z'].forEach((a, k) => {          // resserre les subdivisions dans les coins
      const t = v[a] / half[k], step = Math.round((t + 1) / 2 * (seg * 2 + 1));
      const inner = half[k] - r;
      v[a] = step <= seg ? -inner - r * (1 - step / seg) : inner + r * ((step - seg - 1) / seg);
      c[a] = Math.max(-inner, Math.min(inner, v[a]));
    });
    v.sub(c);
    if (v.lengthSq() > 1e-12) v.normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    v.multiplyScalar(r).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
export function rboxMesh(w, h, d, color, r = .06, o) {
  const m = new THREE.Mesh(rbox(w, h, d, r), typeof color === 'string' ? clayOf(color, { vertex: false, ...o }) : color);
  m.castShadow = m.receiveShadow = true;
  return m;
}

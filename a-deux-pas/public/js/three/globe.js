// La petite planète : les deux amoureux, chacun dans sa ville, sous le vrai soleil du moment.
import * as THREE from '../../vendor/three.module.min.js';
import land from '../data/land.js';
import { villes } from '../data/cities.js';
import { Character } from './character.js';
import { part, many, clay, clayOf, disposeTree } from './models.js';
import { light, frame } from './stage.js';
import { Burst, dot } from './fx.js';

const R = 2, V = THREE.Vector3;
export const place = (lat, lng, r = 1) => { const a = lat * Math.PI / 180, o = lng * Math.PI / 180; return new V(Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)).multiplyScalar(r); };
export const km = (a, b) => { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(x))); };
/** direction du soleil à l'instant t */
export function sunAt(t = Date.now()) {
  const d = t / 864e5 - 10957.5, L = (280.46 + .9856474 * d) % 360, g = (357.528 + .9856003 * d) * Math.PI / 180;
  const l = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * Math.PI / 180, dec = Math.asin(Math.sin(23.439 * Math.PI / 180) * Math.sin(l));
  const eq = (L - Math.atan2(Math.cos(23.439 * Math.PI / 180) * Math.sin(l), Math.cos(l)) * 180 / Math.PI + 540) % 360 - 180;
  const lng = 180 - ((t / 864e5) % 1) * 360 - eq;
  return place(dec * 180 / Math.PI, lng);
}

let tex;                                                         // textures faites une seule fois
function textures() {
  if (tex) return tex;
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), X = (l) => (l / 10 + 180) / 360 * W, Y = (l) => (90 - l / 10) / 180 * H;
  const terre = new Path2D();
  for (const r of land) for (const k of [0, -3600, 3600]) {                     // les terres à cheval sur le 180e méridien sont tracées deux fois
    let lo = 1e9, hi = -1e9; for (let i = 0; i < r.length; i += 2) { lo = Math.min(lo, r[i] + k); hi = Math.max(hi, r[i] + k); }
    if (hi < -1800 || lo > 1800) continue;
    for (let i = 0; i < r.length; i += 2) i ? terre.lineTo(X(r[i] + k), Y(r[i + 1])) : terre.moveTo(X(r[i] + k), Y(r[i + 1])); terre.closePath();
  }
  const sea = g.createLinearGradient(0, 0, 0, H); [[0, '#7fd3ea'], [.25, '#38a9d8'], [.5, '#2c9fd6'], [.75, '#38a9d8'], [1, '#7fd3ea']].forEach(([a, b]) => sea.addColorStop(a, b));
  g.fillStyle = sea; g.fillRect(0, 0, W, H); g.lineJoin = 'round';
  for (const [w, col] of [[34, '#4cb8df'], [20, '#6acbe6'], [9, '#b5ecf1']]) { g.strokeStyle = col; g.lineWidth = w; g.stroke(terre); }
  g.fillStyle = '#f4fbff'; g.fillRect(0, 0, W, Y(815)); for (let i = 0; i < 70; i++) { g.beginPath(); g.ellipse(i / 70 * W + 9, Y(815) + Math.sin(i * 5) * 5, 34, 9 + 5 * Math.sin(i * 3), 0, 0, 7); g.fill(); }
  g.fillStyle = '#8fce6a'; g.fill(terre, 'evenodd');
  g.save(); g.clip(terre, 'evenodd');
  const spot = (lng, lat, rx, ry, col, a = 1) => { g.save(); g.translate(X(lng * 10), Y(lat * 10)); g.scale(rx / 180 * W / 2, ry / 90 * H / 2); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(.55, col); q.addColorStop(1, col + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  spot(-60, -4, 26, 16, '#5fb85a'); spot(22, 0, 18, 13, '#5fb85a'); spot(112, 5, 24, 18, '#5fb85a');
  spot(10, 22, 34, 14, '#f3d58d'); spot(47, 24, 16, 13, '#f3d58d'); spot(134, -25, 22, 14, '#f0c987'); spot(85, 41, 24, 9, '#ecd39a'); spot(-110, 35, 12, 11, '#ecd39a'); spot(20, -25, 9, 9, '#f0d79a'); spot(-68, -30, 7, 14, '#ecd39a');
  spot(95, 60, 80, 13, '#6fbd77', .9); spot(-105, 58, 48, 12, '#6fbd77', .9);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, Y(740)); const n = g.createLinearGradient(0, Y(740), 0, Y(630)); n.addColorStop(0, '#fff'); n.addColorStop(1, '#fff0'); g.fillStyle = n; g.fillRect(0, Y(740), W, Y(630) - Y(740));
  spot(-42, 72, 24, 16, '#ffffff'); g.fillStyle = '#ffffff'; g.fillRect(0, Y(-620), W, H);
  g.restore();
  // les lumières des villes
  const c2 = document.createElement('canvas'); c2.width = W; c2.height = H;
  const e = c2.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, W, H); e.globalCompositeOperation = 'lighter';
  villes.slice(0, 3800).forEach((v, i) => { const x = X(v[3] * 10), y = Y(v[2] * 10), r = i < 250 ? 5 : i < 1200 ? 3.2 : 2, q = e.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i < 1200 ? '#ffd98a' : '#c99a50'); q.addColorStop(1, '#0000'); e.fillStyle = q; e.fillRect(x - r, y - r, r * 2, r * 2); });
  // le relief
  const c3 = document.createElement('canvas'); c3.width = W / 2; c3.height = H / 2;
  const m = c3.getContext('2d', { willReadFrequently: true }); m.fillStyle = '#000'; m.fillRect(0, 0, W, H); m.scale(.5, .5); m.fillStyle = '#fff'; m.fill(terre, 'evenodd');
  const px = m.getImageData(0, 0, W / 2, H / 2).data, mask = new Uint8Array(W * H / 4); for (let i = 0; i < mask.length; i++) mask[i] = px[i * 4];
  const T = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.shared = true; return t; };
  const at = (lat, lng) => { const x = Math.floor((lng + 180) / 360 * W / 2 + W / 2) % (W / 2), y = Math.max(0, Math.min(H / 2 - 1, Math.floor((90 - lat) / 180 * H / 2))); return mask[y * W / 2 + x] / 255; };
  return tex = { map: T(c), lum: T(c2), at };
}
const soft = (at, lat, lng) => { let s = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) s += at(lat + i * 1.1, lng + j * 1.1); return s / 9; };

const Q = new THREE.Quaternion(), M4 = new THREE.Matrix4();
/** oriente un objet debout sur la planète, visage tourné vers « face » */
function stand(o, up, face) { const z = face.clone().addScaledVector(up, -face.dot(up)).normalize(), x = new V().crossVectors(up, z); M4.makeBasis(x, up, z); o.quaternion.setFromRotationMatrix(M4); }

export class Globe {
  constructor() {
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(32, 1, .1, 60);
    const T = textures(), s = this.scene;
    this.uni = { sunD: { value: sunAt() }, lum: { value: T.lum } };
    const g = new THREE.SphereGeometry(R, 200, 100); g.rotateY(-Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv, v = new V();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + .017 * soft(T.at, uv.getY(i) * 180 - 90, uv.getX(i) * 360 - 180)); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    { const n = g.attributes.normal; for (let r = 0; r <= 100; r++) { const a = r * 201, b = a + 200; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
    const m = new THREE.MeshStandardMaterial({ map: T.map, roughness: .62 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.uni);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWN = normalize(position);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN; uniform vec3 sunD; uniform sampler2D lum;')
        .replace('#include <opaque_fragment>', `
          float nuit = smoothstep(.16, -.16, dot(normalize(vWN), sunD));
          vec3 sombre = outgoingLight * vec3(.17, .22, .46) + vec3(.012, .018, .06);
          outgoingLight = mix(outgoingLight, sombre, nuit * .93) + texture2D(lum, vMapUv).rgb * nuit * 1.5;
          float bord = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 2.6);
          outgoingLight += mix(vec3(.55, .85, 1.), vec3(.25, .35, .9), nuit) * bord * .55;
          #include <opaque_fragment>`);
    };
    this.ball = new THREE.Mesh(g, m); this.ball.receiveShadow = true; s.add(this.ball);
    const L = light(s, { size: 3.4, amb: 2.2, power: 2.3 }); this.L = L;
    // forêts et nuages
    const add = (name, n, test, sc) => {
      const im = new THREE.InstancedMesh(part(name).geometry, clayOf(), n), o = new THREE.Object3D(); let k = 0, guard = 0;
      while (k < n && guard++ < 9000) {
        const lat = Math.asin(Math.random() * 2 - 1) * 57.3, lng = Math.random() * 360 - 180;
        if (soft(T.at, lat, lng) < .99 || !test(lat, lng)) continue;
        const u = place(lat, lng); o.position.copy(u).multiplyScalar(R * 1.013); stand(o, u, new V(Math.random() - .5, Math.random() - .5, Math.random() - .5)); o.scale.setScalar(sc * (.7 + Math.random() * .6)); o.updateMatrix(); im.setMatrixAt(k++, o.matrix);
      }
      im.count = k; im.castShadow = true; im.receiveShadow = true; s.add(im);
    };
    const dry = (a, o) => (a > 13 && a < 34 && o > -17 && o < 60) || (a < -18 && o > 115 && o < 148);
    add('sapin_loin', 90, (a) => a > 48 && a < 68, .10); add('tree_loin', 90, (a, o) => a < 50 && a > -40 && !dry(a, o), .095); add('cherry_loin', 14, (a, o) => a > 30 && a < 46 && o > 105 && o < 145, .09); add('crystal', 22, (a) => a < -66 || a > 74, .13);
    this.clouds = new THREE.Group(); s.add(this.clouds);
    const cm = clayOf('#ffffff', { rim: .2, transparent: true, opacity: .93 });
    for (let i = 0; i < 13; i++) { const c = part('cloud_loin', cm); const u = place(Math.random() * 120 - 60, i * 27.7 + Math.random() * 15); c.position.copy(u).multiplyScalar(R * (1.13 + Math.random() * .07)); stand(c, u, new V(0, 1, .1)); c.rotateY(Math.PI / 2 * (Math.random() - .5)); c.userData.s = .16 + Math.random() * .12; c.castShadow = i % 2 === 0; this.clouds.add(c); }
    // étoiles
    const n = 420, sp = new Float32Array(n * 3); for (let i = 0; i < n; i++) { v.randomDirection().multiplyScalar(24); sp.set([v.x, v.y, v.z], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ map: dot(), size: .15, transparent: true, depthWrite: false, color: '#fff7e0' })); s.add(this.stars);
    this.fx = new Burst(s, 'heart', 70);
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(.022, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 40); this.dots.frustumCulled = false; s.add(this.dots);
    this.plane = part('plane'); this.plane.scale.setScalar(.34); s.add(this.plane);
    this.tail = part('heart'); this.tail.scale.setScalar(.12); s.add(this.tail);
    this.pins = [0, 1].map(() => { const h = part('heart'); h.scale.setScalar(.12); s.add(h); return h; });
    this.sent = []; this.yaw = this.tyaw = 0; this.pitch = this.tpitch = 0; this.t = 0; this.ph = 0;
  }
  /** people : [moi, l'autre], chacun {look, city, pose, face} ; l'autre peut manquer */
  set({ me, other, together, night }) {
    this.night = night; this.stars.visible = !!night; this.together = together;
    this.chars ||= [null, null];
    [me, other].forEach((p, i) => {
      if (!p?.look) { if (this.chars[i]) { this.chars[i].dispose(); this.chars[i] = null; } return; }
      if (!this.chars[i]) { this.chars[i] = new Character(p.look); this.scene.add(this.chars[i].root); this.chars[i].root.scale.setScalar(.6); }
      const c = this.chars[i]; c.setLook(p.look); c.rest = [p.pose || 'repos', p.face || 'calme']; if (!c.until) c.play(...c.rest);
    });
    const ca = me?.city || { lat: 46, lng: 2 }, cb = other?.city || null;
    const a = place(ca.lat, ca.lng), b = cb ? place(cb.lat, cb.lng) : a.clone();
    this.real = [a.clone(), b.clone()];
    let th = a.angleTo(b), n = new V().crossVectors(a, b);
    if (n.length() < 1e-3) n.crossVectors(a, new V(0, 1, 0)).cross(a).normalize(); n.normalize();
    const m = a.clone().add(b); if (m.length() < 1e-3) m.crossVectors(n, a); m.normalize();
    const want = !other ? 0 : together ? .30 : Math.max(.72, Math.min(1.9, th));
    this.pinsOn = !!other && !together && Math.abs(want - th) > .03;
    if (want !== th || together) { a.copy(m).applyAxisAngle(n, -want / 2); b.copy(m).applyAxisAngle(n, want / 2); }
    this.th = want; this.P = [a, b]; this.M = m;
    // moi à gauche
    if (b.clone().sub(a).dot(new V().crossVectors(m, n)) < 0) n.negate();
    this.N = n; this.has2 = !!other;
    this.placeAll(); this.resize(this.w || 1, this.h || 1);
  }
  placeAll() {
    const front = this.N.clone().multiplyScalar(.9).addScaledVector(this.M, .25), rel = this.real;
    this.chars.forEach((c, i) => {
      if (!c) return;
      const u = this.P[i]; c.root.position.copy(u).multiplyScalar(R * 1.012);
      const o = this.P[1 - i].clone().sub(u); const f = front.clone(); if (this.has2 && this.th > 0) f.addScaledVector(o.normalize(), this.together ? .95 : .28);
      stand(c.root, u, f);
    });
    this.pins.forEach((h, i) => { h.visible = this.pinsOn; h.position.copy(rel[i]).multiplyScalar(R * 1.07); stand(h, rel[i], front); });
    const arc = this.has2 && !this.together; this.dots.visible = this.plane.visible = this.tail.visible = arc;
  }
  arc(t, out = new V()) {
    const [a, b] = this.P, th = this.th, s = Math.sin(th);
    out.copy(a).multiplyScalar(Math.sin((1 - t) * th) / s).addScaledVector(b, Math.sin(t * th) / s);
    return out.multiplyScalar(R + 1.05 + Math.sin(Math.PI * t) * (.18 + .16 * th));
  }
  resize(w, h) {
    this.w = w; this.h = h; if (!this.M) return;
    const asp = w / h; this.camera.aspect = asp;
    const half = this.th / 2, wide = Math.max(1.9, 2 * Math.sin(Math.max(half, .2)) * (R + .95) + 1.0);
    const up = this.has2 && !this.together ? R + 1.6 + .2 * this.th : R + 1.5, low = Math.min(R * .35, Math.cos(half) * (R + .1) - .75), tall = up - low;
    const tilt = .30 + this.pitch, dir = this.N.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(this.M, Math.sin(tilt)).applyAxisAngle(this.M, this.yaw);
    this.camera.up.copy(this.M);
    this.target = this.M.clone().multiplyScalar((up + low) / 2 + (asp < 1.2 && this.has2 && !this.together ? (h < 400 ? .34 : .22) : 0));
    frame(this.camera, this.target, dir, wide, tall, asp);
    const L = this.L.sun; L.position.copy(this.target).addScaledVector(this.M, 5).addScaledVector(this.N, 4).addScaledVector(new V().crossVectors(this.M, this.N), -2.5); L.target.position.copy(this.target);
    this.L.hemi.position.copy(this.M);
    this.camera.updateProjectionMatrix();
  }
  /** un coeur traverse le monde : from = 0 (moi) ou 1 (l'autre) */
  kiss(from = 0, n = 1) { for (let i = 0; i < n; i++) { const h = part('heart'); h.scale.setScalar(.01); this.scene.add(h); this.sent.push({ h, t: -i * .16, from }); } this.chars[from]?.play('bisou', 'bisou', 1.6); }
  update(dt, t) {
    this.t += dt; if (!this.P) return;
    this.uni.sunD.value.copy(sunAt());
    for (const c of this.clouds.children) { const u = c.getWorldPosition(new V()).normalize(); const near = Math.min(...this.P.map((p) => p.distanceTo(u))); c.scale.setScalar(c.userData.s * THREE.MathUtils.smoothstep(near, .34, .6)); }
    this.clouds.rotation.y += dt * .012;
    if (!this.drag) { this.tyaw *= Math.exp(-dt * .9); this.tpitch *= Math.exp(-dt * .9); }
    if (Math.abs(this.tyaw - this.yaw) + Math.abs(this.tpitch - this.pitch) > 1e-4) { this.yaw += (this.tyaw - this.yaw) * Math.min(1, dt * 9); this.pitch += (this.tpitch - this.pitch) * Math.min(1, dt * 9); this.resize(this.w, this.h); }
    for (const c of this.chars) c?.update(dt);
    if (this.plane.visible) {
      const o = new THREE.Object3D(), p = new V(), q = new V();
      for (let i = 0; i < 40; i++) { const k = (i + (this.t * .5) % 1) / 40, e = Math.sin(Math.PI * k); this.arc(k, p); o.position.copy(p); o.scale.setScalar(.35 + e * .75); o.updateMatrix(); this.dots.setMatrixAt(i, o.matrix); }
      this.dots.instanceMatrix.needsUpdate = true;
      this.ph = (this.ph + dt * .045) % 1; const go = this.ph < .5, k = .04 + .92 * (go ? this.ph * 2 : 2 - this.ph * 2), s = go ? 1 : -1;
      this.arc(k, p); this.arc(k + .01 * s, q); this.plane.position.copy(p); q.sub(p).normalize(); const up = p.clone().normalize();
      const x = new V().crossVectors(up, q).normalize(); M4.makeBasis(x, new V().crossVectors(q, x), q); this.plane.quaternion.setFromRotationMatrix(M4); this.plane.rotateZ(Math.sin(this.t * 1.6) * .16);
      this.arc(k - .055 * s, this.tail.position); this.tail.position.addScaledVector(up, Math.sin(this.t * 5) * .02); stand(this.tail, up, this.N);
    }
    this.pins.forEach((h, i) => h.position.copy(this.real[i]).multiplyScalar(R * 1.07 + Math.abs(Math.sin(this.t * 2.5 + i)) * .05));
    for (const s of this.sent) {
      s.t += dt * .55; const k = s.t; s.h.visible = k > 0 && k < 1; if (!s.h.visible) continue;
      this.th > .02 && this.has2 ? this.arc(s.from ? 1 - k : k, s.h.position) : s.h.position.copy(this.M).multiplyScalar(R + 1 + k); s.h.scale.setScalar(.05 + Math.sin(Math.PI * k) * .2); stand(s.h, s.h.position.clone().normalize(), this.N);
    }
    for (const s of this.sent.filter((s) => s.t >= 1)) { this.scene.remove(s.h); const u = this.P[1 - s.from]; const c = this.chars[1 - s.from]; this.fx.emit(u.clone().multiplyScalar(R + .75), 14, { size: .11, speed: .9, up: .2, gravity: -.2, life: 1.5, dir: u.clone().multiplyScalar(.8) }); c?.play('coeur', 'amour', 2.2); this.landed?.(s.from); }
    this.sent = this.sent.filter((s) => s.t < 1);
    this.fx.update(dt);
  }
  /** renvoie 0, 1 ou -1 selon le personnage touché (x, y en pixels) */
  hit(x, y) { let best = -1, bd = 70; this.chars?.forEach((c, i) => { if (!c) return; const v = this.P[i].clone().multiplyScalar(R + .45).project(this.camera), d = Math.hypot((v.x + 1) / 2 * this.w - x, (1 - v.y) / 2 * this.h - y); if (d < bd) { bd = d; best = i; } }); return best; }
  dispose() { this.chars?.forEach((c) => c?.dispose()); disposeTree(this.scene); }
}

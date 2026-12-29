// Minigolf : six trous, chacun sa balle, on joue en même temps.
import * as THREE from '../../vendor/three.module.min.js';
import { Character } from '../three/character.js';
import { prop, many, clayOf, rboxMesh, disposeTree } from '../three/models.js';
import { light, pin } from '../three/stage.js';
import { Burst, blob, snowfall } from '../three/fx.js';
import { sfx, buzz } from '../ui/sfx.js';
import { h, $ } from '../ui/dom.js';
import { Keys, nameTag, Ghost, clamp, damp, turn, num, rng } from './outils.js';

const R = .15, MAX = 8, LIMIT = 100, VMAX = 13;
const heart = (() => { const o = []; for (let i = 0; i < 44; i++) { const t = i / 44 * Math.PI * 2, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); if (y < -13.2 && Math.abs(x) < 2.6) continue; o.push([x * .235, -y * .235 - 1.4]); } const k = o.findIndex((p, i) => p[1] > 1.2 && o[(i + 1) % o.length][0] < 0 && p[0] >= 0); const r = [...o.slice(k + 1), ...o.slice(0, k + 1)]; return [...r, [.85, 2.2], [.85, 6.4], [-.85, 6.4], [-.85, 2.2]]; })();
const round = (cx, cz, r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
export const HOLES = [
  { nom: 'Le jardin', par: 2, sol: '#8edb7e', bord: '#fff6ea', fond: '#bfeecb', mur: [[-2.1, 5.6], [2.1, 5.6], [2.1, -5.6], [-2.1, -5.6]], dep: [0, 4.4], trou: [0, -4.2], way: [], bump: [[-.95, -.6, .34], [.95, -.6, .34]], deco: ['cherry', 'flower', 'tree'] },
  { nom: 'Le virage', par: 3, sol: '#8edb7e', bord: '#ffd9e2', fond: '#c6f0d0', mur: [[.6, 5.8], [3.4, 5.8], [3.4, -4.2], [2, -5.6], [-3.4, -5.6], [-3.4, -2.4], [.6, -2.4]], dep: [2, 4.8], trou: [-2.5, -4], way: [[2, -3.9]], sable: [[-.4, -4.9, .75]], bump: [[2, .6, .36]], deco: ['tree', 'mushroom', 'flower'] },
  { nom: 'Le moulin', par: 3, sol: '#9adf86', bord: '#fff6ea', fond: '#ffe9b8', mur: [[-1.9, 6], [1.9, 6], [1.9, .8], [.55, .2], [.55, -1.4], ...round(0, -3.75, 2.4, 1.34, -4.48, 20), [-.55, -1.4], [-.55, .2], [-1.9, .8]], dep: [0, 5], trou: [1.1, -4.6], way: [[0, 1.2], [0, -2]], moulin: [0, -.5], deco: ['flower', 'cherry', 'house'] },
  { nom: 'La rivière', par: 3, sol: '#8edb7e', bord: '#fff1c9', fond: '#c4efff', mur: [[-2, 6.2], [2, 6.2], [2, -6.2], [-2, -6.2]], dep: [0, 5.2], trou: [-1.1, -5], way: [[0, 1.2], [0, -2.4]], eau: [-2, -1.7, 2, .1], rampe: [-.75, .5, .75, 1.7], bump: [[.7, -4.1, .34]], deco: ['tree', 'duck', 'flower'] },
  { nom: 'La patinoire', par: 3, sol: '#d9f1ff', bord: '#ffffff', fond: '#e8f4ff', glace: true, neige: true, mur: [[-1.4, 6], [1.4, 6], [1.4, 3.4], [2.8, 2.2], [2.8, -4.4], [1.4, -5.8], [-1.4, -5.8], [-2.8, -4.4], [-2.8, 2.2], [-1.4, 3.4]], dep: [0, 5.1], trou: [0, -4.6], way: [], sable: [], roc: [[0, -3.1, .42]], ping: [[1.2, 1.9, 1.1, 0], [-1, 2, 1.45, 2]], deco: ['pine', 'snowman', 'igloo'] },
  { nom: 'Cœur à prendre', par: 4, sol: '#ff9fb4', bord: '#ffffff', fond: '#ffe0e8', mur: heart, dep: [0, 5.6], trou: [-2, -3.4], way: [[0, 1]], bump: [[0, -1.6, .4], [1.7, -3.2, .34]], tapis: [[1.9, -.9, 1.1, -.8, -.6]], deco: ['cherry', 'heart', 'flower'] },
];

/** une image de physique ; o : {x, z, y, vx, vz, vy} ; rend un évènement ou rien */
export function step(H, o, dt, t) {
  let ev = null; const air = o.y > .001 || o.vy > 0;
  if (air) { o.vy -= 9.5 * dt; o.y += o.vy * dt; if (o.y <= 0) { o.y = 0; o.vy = 0; ev = 'tac'; } }
  else {
    const v = Math.hypot(o.vx, o.vz); let f = H.glace ? .55 : 1.9, k = H.glace ? .12 : .42;
    for (const [x, z, r] of H.sable || []) if (Math.hypot(o.x - x, o.z - z) < r) { f = 7; k = 2; }
    if (v > 0) { const n = Math.max(0, v - (f + k * v) * dt); o.vx *= n / v; o.vz *= n / v; }
    for (const [x, z, r, ax, az] of H.tapis || []) if (Math.hypot(o.x - x, o.z - z) < r && v > .05) { o.vx += ax * 5 * dt; o.vz += az * 5 * dt; }
    if (H.rampe) { const [a, b, c, d] = H.rampe; if (o.x > a && o.x < c && o.z > b && o.z < d && o.z < b + .25 && o.vz < -2.2) { o.vy = 2.9; o.y = .3; ev = 'saut'; } }
    if (H.eau) { const [a, b, c, d] = H.eau; if (o.x > a && o.x < c && o.z > b && o.z < d) return 'plouf'; }
    const dx = H.trou[0] - o.x, dz = H.trou[1] - o.z, d = Math.hypot(dx, dz);
    if (d < .24 && v < 5.2) return 'trou';
    if (d < .5 && v < 5.2) { o.vx += dx / d * 5 * dt; o.vz += dz / d * 5 * dt; }
  }
  o.x += o.vx * dt; o.z += o.vz * dt;
  const n = H.mur.length; let hit = 0;
  const seg = (ax, az, bx, bz, e) => { const ux = bx - ax, uz = bz - az, l = ux * ux + uz * uz, k = clamp(((o.x - ax) * ux + (o.z - az) * uz) / l, 0, 1), px = o.x - ax - ux * k, pz = o.z - az - uz * k, d = Math.hypot(px, pz), m = R + .1; if (d < m && d > 1e-5) { const nx = px / d, nz = pz / d, vn = o.vx * nx + o.vz * nz; o.x += nx * (m - d); o.z += nz * (m - d); if (vn < 0) { o.vx -= (1 + e) * vn * nx; o.vz -= (1 + e) * vn * nz; hit = Math.max(hit, -vn); } } };
  for (let i = 0; i < n; i++) seg(...H.mur[i], ...H.mur[(i + 1) % n], .72);
  const rnd = (x, z, r, e, kick = 0) => { const px = o.x - x, pz = o.z - z, d = Math.hypot(px, pz), m = R + r; if (d < m && d > 1e-5 && o.y < .5) { const nx = px / d, nz = pz / d, vn = o.vx * nx + o.vz * nz; o.x = x + nx * m; o.z = z + nz * m; if (vn < 0) { o.vx -= (1 + e) * vn * nx; o.vz -= (1 + e) * vn * nz; if (kick && -vn > .4) { o.vx += nx * kick; o.vz += nz * kick; ev = 'boing'; } else hit = Math.max(hit, -vn); } } };
  for (const [x, z, r] of H.bump || []) rnd(x, z, r, .8, 1.1);
  for (const [x, z, r] of H.roc || []) rnd(x, z, r, .6);
  for (const p of H.ping || []) rnd(pingX(p, t), p[0], .32, .5);
  if (H.moulin && blade(t) && Math.abs(o.x) < .6) { const g = H.moulin[1] + .62; if (Math.abs(o.z - g) < R + .06) { const s = Math.sign(o.z - g) || 1; o.z = g + s * (R + .06); if (o.vz * s < 0) { hit = Math.max(hit, Math.abs(o.vz)); o.vz *= -.6; } } }
  return ev || (hit > .5 ? 'mur' : null);
}
const pingX = ([, w, s, p], t) => Math.sin(t * s + p) * w;
const spin = (t) => t * 1.15, blade = (t) => { const a = ((spin(t) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2); return a < .27 || a > Math.PI / 2 - .27; };
const still = (o) => o.y <= 0 && o.vx * o.vx + o.vz * o.vz < .0025;
const cross = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
/** distance restante jusqu'au trou, en suivant le parcours */
export function left(H, x, z) { const w = [...H.way, H.trou]; let best = 99; for (let i = 0; i < w.length; i++) { let d = Math.hypot(w[i][0] - x, w[i][1] - z); for (let j = i; j < w.length - 1; j++) d += Math.hypot(w[j + 1][0] - w[j][0], w[j + 1][1] - w[j][1]); if (H.mur.some((p, k) => cross([x, z], w[i], p, H.mur[(k + 1) % H.mur.length]))) d += 7; best = Math.min(best, d); } return best; }
/** meilleur coup trouvé en essayant dans sa tête */
export function think(H, x, z, t0) {
  let best = null; for (let a = 0; a < 40; a++) for (const p of [.18, .3, .42, .56, .72, .9]) { const o = { x, z, y: 0, vy: 0, vx: Math.cos(a / 40 * 6.283) * p * VMAX, vz: Math.sin(a / 40 * 6.283) * p * VMAX }; let t = t0, s = null; for (let i = 0; i < 700; i++) { const e = step(H, o, 1 / 100, t); t += .01; if (e === 'trou') { s = -5 + i * .001; break; } if (e === 'plouf') { s = 30; break; } if (still(o)) break; } s ??= left(H, o.x, o.z); if (!best || s < best.s) best = { s, a: a / 40 * 6.283, p }; }
  return best;
}

function create(c) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 120), L = light(scene, { sky: '#ffffff', ground: '#c9e8c4', amb: 2.2, power: 2.6, size: 10, map: 2048, pos: [5, 12, 5] });
  const bits = new Burst(scene, 'star', 50), wet = new Burst(scene, 'ball', 40), ball = new THREE.IcosahedronGeometry(R, 3), flakes = snowfall(150, [16, 9, 18]); scene.add(flakes); let G = null;
  const P = {}; for (const w of [c.me, c.other]) { const ch = new Character(c.look(w)); ch.root.scale.setScalar(.86); ch.rest = ['golf', 'malin']; const top = c.look(w).top, m = new THREE.Mesh(ball, clayOf(w === 'a' ? '#ff7d95' : '#5aa5ff', { vertex: false, rim: .5, roughness: .4 })); m.castShadow = true; const sh = blob(.2, .3); scene.add(ch.root, m, sh); P[w] = { w, ch, m, sh, o: { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0 }, n: 0, tot: 0, done: false, a: 0, tag: nameTag(c.hud, w, c.name(w)), top }; }
  const me = P[c.me], op = P[c.other], ghost = new Ghost(['x', 'z', 'y']);
  c.top.innerHTML = `<div class="jeton j${c.me} num" data-m></div><div class="jeton num" data-t></div><div class="jeton j${c.other} num" data-o></div>`;
  const arrow = new THREE.Group(), dots = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.075 - i * .004, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); arrow.add(m); return m; }); arrow.visible = false; scene.add(arrow);
  let hole = -1, H = null, t = 0, on = false, end = false, side = false, sent = 0, last = null, sure = 0, aimA = -Math.PI / 2, pow = 0, drag = null, held = false, botT = 0, wait = 0; const ready = {};
  const hud = () => { $('[data-m]', c.top).textContent = `${me.tot + me.n}`; $('[data-o]', c.top).textContent = `${op.tot + op.n}`; };
  function build(i) {
    if (G) { scene.remove(G); disposeTree(G); } hole = i; H = HOLES[i]; t = 0; end = false; wait = 0; last = null; ghost.b = []; G = new THREE.Group(); scene.add(G); flakes.visible = !!H.neige; view.fond = H.fond; c.room.el.style.background = H.fond; scene.fog = new THREE.Fog(H.fond, 34, 70);
    const mat = (k, o) => new THREE.MeshStandardMaterial({ color: k, roughness: .85, ...o }), gr = new THREE.Mesh(new THREE.CircleGeometry(60, 40), mat(H.fond)); gr.rotation.x = -Math.PI / 2; gr.position.y = -.24; gr.receiveShadow = true; G.add(gr);
    const sh = new THREE.Shape(H.mur.map(([x, z]) => new THREE.Vector2(x, -z))), hol = new THREE.Path(); hol.absarc(H.trou[0], -H.trou[1], .23, 0, Math.PI * 2, true); sh.holes.push(hol);
    const ge = new THREE.ShapeGeometry(sh, 20); const fl = new THREE.Mesh(ge, mat(H.sol, H.glace ? { roughness: .25 } : {})); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; G.add(fl);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(.23, .23, .22, 24, 1, true), mat('#3b3358', { side: THREE.BackSide })); cup.position.set(H.trou[0], -.11, H.trou[1]); const bot = new THREE.Mesh(new THREE.CircleGeometry(.23, 24), mat('#2b2350')); bot.rotation.x = -Math.PI / 2; bot.position.set(H.trou[0], -.21, H.trou[1]); G.add(cup, bot);
    const flag = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, 1.7, 10), mat('#ffffff')); pole.position.y = .75; pole.castShadow = true; const hr = prop('heart', .25, 1.42, 0, .42); flag.add(pole, hr); flag.position.set(H.trou[0], 0, H.trou[1]); G.add(flag); G.flag = flag;
    const wm = clayOf(H.bord, { vertex: false, rim: .25 }); H.mur.forEach((p, k) => { const q = H.mur[(k + 1) % H.mur.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = rboxMesh(l + .2, .5, .2, wm, .09); m.position.set((p[0] + q[0]) / 2, .02, (p[1] + q[1]) / 2); m.rotation.y = -Math.atan2(q[1] - p[1], q[0] - p[0]); G.add(m); });
    for (const [x, z, r] of H.sable || []) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), mat('#ffe2a0')); m.rotation.x = -Math.PI / 2; m.position.set(x, .006, z); m.receiveShadow = true; G.add(m); }
    for (const [x, z, r, ax, az] of H.tapis || []) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), mat('#ffc2d0')); m.rotation.x = -Math.PI / 2; m.position.set(x, .006, z); G.add(m); for (const k of [-.45, 0, .45]) { const a = new THREE.Mesh(new THREE.ConeGeometry(.16, .3, 3), mat('#fff')); a.scale.z = .2; a.rotation.set(-Math.PI / 2, 0, Math.atan2(-az, ax) - Math.PI / 2, 'XYZ'); a.position.set(x + ax * k, .02, z + az * k); G.add(a); } }
    if (H.eau) { const [a, b, x, d] = H.eau, m = new THREE.Mesh(new THREE.PlaneGeometry(x - a, d - b), mat('#4fc0ee', { roughness: .15 })); m.rotation.x = -Math.PI / 2; m.position.set((a + x) / 2, .008, (b + d) / 2); m.receiveShadow = true; G.add(m, prop('duck', 1.5, .02, -.8, .9, -.9)); G.duck = G.children.at(-1); }
    if (H.rampe) { const [a, b, x, d] = H.rampe, g = new THREE.BufferGeometry(), y = .32; g.setAttribute('position', new THREE.Float32BufferAttribute([a, 0, d, x, 0, d, x, y, b, a, 0, d, x, y, b, a, y, b, a, 0, d, a, y, b, a, 0, b, x, 0, d, x, 0, b, x, y, b, a, y, b, x, y, b, x, 0, b, a, y, b, x, 0, b, a, 0, b], 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat('#ffc93c', { side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; G.add(m); }
    G.bump = (H.bump || []).map(([x, z, r]) => { const m = prop('mushroom', x, 0, z, r / .28 * 1.05); G.add(m); return m; }); for (const [x, z, r] of H.roc || []) G.add(prop('snowman', x, 0, z, r / .42)); G.ping = (H.ping || []).map((p) => { const m = prop('penguin', 0, 0, p[0], 1.05); G.add(m); return m; });
    if (H.moulin) { const [x, z] = H.moulin; for (const s of [-1, 1]) { const m = rboxMesh(.6, 1.15, 1.2, '#ffd9b8', .1); m.position.set(x + s * .86, .55, z); G.add(m); } const m = prop('mill', x, 1.05, z, 1.55); G.add(m); G.blades = prop('blades', x, 1.62, z + .74, 1.52); G.add(G.blades); const s = rboxMesh(.98, .1, .1, '#e5345a', .04); s.position.set(x, .1, z + .62); G.add(s); G.gate = s; }
    const rr = rng(77 + i * 13), xs = H.mur.map((p) => p[0]), W = Math.max(...xs) + 1.1, list = { }; for (let k = 0; k < 46; k++) { const n = H.deco[k % 3 === 0 ? 0 : k % 3], z = rr.in(-9.5, 9), x = (rr() < .5 ? -1 : 1) * (W + rr() * 5.5); if (['house', 'igloo', 'duck', 'snowman', 'heart'].includes(n) && (list[n]?.length || 0) > 2) continue; (list[n] ||= []).push([x, n === 'heart' ? .7 : -.24, z, ({ flower: 1.3, house: 1.7, igloo: 1.2, heart: .8 }[n] || 1) * rr.in(.85, 1.25), n === 'heart' ? rr.in(-.4, .4) : rr() * 6]); } for (let k = 0; k < 14; k++) (list[H.deco[0]] ||= []).push([rr.in(-7, 7), -.24, -8.4 - rr() * 5, rr.in(1, 1.5), rr() * 6]);
    for (const n in list) G.add(many(n, list[n]));
    for (const p of [me, op]) { p.o = { x: H.dep[0] + (p.w === 'a' ? -.28 : .28), z: H.dep[1], y: 0, vx: 0, vz: 0, vy: 0 }; p.n = 0; p.done = false; p.lie = { ...p.o }; p.ch.root.position.set(p.o.x + (p.w === 'a' ? -.62 : .62), 0, p.o.z + .1); p.ch.play('golf', 'malin'); p.m.visible = true; p.m.scale.setScalar(1); }
    aimA = Math.atan2((H.way[0] || H.trou)[1] - me.o.z, (H.way[0] || H.trou)[0] - me.o.x); botT = 1.8; fit(); hud(); c.shout(`${H.nom}\nPar ${H.par}`, true);
  }
  function fit() { if (!H) return; side = camera.aspect > 1.15; const zs = H.mur.map((p) => p[1]), xs = H.mur.map((p) => p[0]), z0 = Math.min(...zs) - .7, z1 = Math.max(...zs) + .9, W = Math.max(...xs) - Math.min(...xs) + 1.8, tn = Math.tan(camera.fov * Math.PI / 360), len = z1 - z0, el = side ? .98 : .92; const d = side ? Math.max(len / 2 / tn / camera.aspect, W * Math.sin(el) / 2 / tn * 1.25) + 1.8 : Math.max(W / 2 / tn / camera.aspect, len * Math.sin(el) / 2 / tn * 1.06) + 1.6; const cz = (z0 + z1) / 2, cx = side ? .2 : 0; view.cam = side ? [Math.cos(el) * d + cx, Math.sin(el) * d, cz, cx, 0, cz] : [0, Math.sin(el) * d, cz + Math.cos(el) * d, 0, 0, cz + .2]; }
  const ray = new THREE.Raycaster(), pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), q = new THREE.Vector3(), pt = (e) => { const r = c.host.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); return ray.ray.intersectPlane(pl, q) ? [q.x, q.z] : null; };
  const can = () => on && !end && !me.done && still(me.o);
  c.host.addEventListener('pointerdown', (e) => { if (drag || !can()) return; const p = pt(e); if (!p) return; drag = { id: e.pointerId, p }; try { c.host.setPointerCapture(e.pointerId); } catch {} });
  c.host.addEventListener('pointermove', (e) => { if (drag?.id !== e.pointerId) return; const p = pt(e); if (!p) return; const dx = drag.p[0] - p[0], dz = drag.p[1] - p[1], l = Math.hypot(dx, dz); pow = clamp((l - .15) / 3.4, 0, 1); if (l > .15) aimA = Math.atan2(dz, dx); });
  const drop = (e) => { if (drag?.id !== e.pointerId) return; drag = null; if (e.type === 'pointerup' && pow > .03 && can()) shoot(me, aimA, pow); pow = 0; }; c.host.addEventListener('pointerup', drop); c.host.addEventListener('pointercancel', drop);
  const keys = new Keys((d) => { if (d) { held = can(); pow = 0; } else if (held) { held = false; if (pow > .03 && can()) shoot(me, aimA, pow); pow = 0; } });
  function shoot(p, a, pw) { p.lie = { x: p.o.x, z: p.o.z }; p.n++; p.o.vx = Math.cos(a) * pw * VMAX; p.o.vz = Math.sin(a) * pw * VMAX; p.moving = true; p.ch.play('swing', 'joie', .55); sfx('putt'); if (p === me) { buzz(10); c.net.send('n', { h: hole, n: p.n }); } hud(); }
  function sink(p) { p.done = true; p.moving = false; p.o.vx = p.o.vz = 0; p.o.x = H.trou[0]; p.o.z = H.trou[1]; p.o.y = 0; p.sunk = t; sfx('trou'); bits.emit(q.set(H.trou[0], .4, H.trou[1]), 18, { size: .2, up: 3.4, colors: ['#ffd23f', '#ff8fa3', '#fff'] }); p.ch.rest = ['golf', 'malin']; p.ch.play('hourra', 'joie', 3); const d = p.n - H.par; if (p === me) { c.shout(p.n === 1 ? 'Trou en un !' : d < 0 ? 'Sous le par !' : d === 0 ? 'Par !' : 'Dans le trou !', true); c.net.send('n', { h: hole, n: p.n, d: 1 }); } check(); }
  function give(p) { p.n = MAX; p.done = true; p.moving = false; p.o.vx = p.o.vz = 0; p.ch.play('boude', 'triste', 3); if (p === me) { c.shout('On passe au suivant', true); c.net.send('n', { h: hole, n: MAX, d: 1 }); } hud(); check(); }
  function check() { if (me.done && op.done && !end) { end = true; me.tot += me.n; op.tot += op.n; me.n = op.n = 0; hud(); wait = 2.6; } }
  c.net.on('n', (m) => { if (!m) return; const k = num(m.h); if (k > hole) { ready[k] = m; return; } if (k !== hole) return; const nn = clamp(num(m.n), 0, MAX); if (nn > op.n && !m.d) { op.ch.play('swing', 'joie', .55); sfx('putt'); } op.n = nn; if (m.d && !op.done) { op.done = true; op.ch.play(nn < MAX ? 'hourra' : 'boude', nn < MAX ? 'joie' : 'triste', 3); if (nn < MAX) { op.sunk = t; op.o.x = H.trou[0]; op.o.z = H.trou[1]; op.o.y = 0; sfx('trou'); } check(); } hud(); });
  c.net.onState((s) => { if (s && s.h === hole) ghost.push(s, performance.now() / 1000); });
  function body(p, dt, now) {
    p.m.position.set(p.o.x, R + p.o.y, p.o.z); p.sh.position.set(p.o.x, .014, p.o.z); if (p.sunk != null && p.done) { const k = (t - p.sunk) * 3; p.m.position.y = R - Math.min(.32, k * .3); p.m.visible = k < 2; } p.sh.visible = p.m.visible && !p.done; const sp = Math.hypot(p.o.vx, p.o.vz); p.m.rotation.x += p.o.vz * dt / R; p.m.rotation.z -= p.o.vx * dt / R;
    const r = p.ch.root, a = p === me && (pow > 0 || !p.moving) ? aimA : num(p.a, -Math.PI / 2), tx = p.done ? H.trou[0] + (p.w === 'a' ? -.8 : .8) : p.o.x + Math.sin(a) * .62, tz = p.done ? H.trou[1] + .35 : p.o.z - Math.cos(a) * .62, dx = tx - r.position.x, dz = tz - r.position.z, d = Math.hypot(dx, dz), go = d > .12 && !(p.moving && !p.done) && !p.ch.until;
    if (go) { const v = Math.min(d, (d > 2.5 ? 6 : 3.4) * dt); r.position.x += dx / d * v; r.position.z += dz / d * v; if (d > .4) r.rotation.y = turn(r.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 12)); }
    if (!go || d < .4) r.rotation.y = turn(r.rotation.y, p.done || p.moving ? Math.atan2(camera.position.x - r.position.x, camera.position.z - r.position.z) * (p.done ? 1 : 0) + (p.done ? 0 : Math.atan2(p.o.x - r.position.x, p.o.z - r.position.z)) : Math.atan2(p.o.x - r.position.x, p.o.z - r.position.z), Math.min(1, dt * 9));
    if (!p.ch.until) p.ch.play(go && d > .4 ? 'course' : p.moving ? 'repos' : p.done ? 'danse' : 'golf', p.moving ? 'oh' : p.done ? 'joie' : 'malin'); p.ch.update(dt); pin(p.tag, r.position, camera, 1.6); p.moving = p.moving && sp > .02 || (p.moving && p.o.y > 0);
  }
  const view = { scene, camera, resize: () => fit(), update(dt, now) {
    if (!H) return; t += dt; bits.update(dt); wet.update(dt); if (flakes.visible) flakes.tick(dt, now);
    const [x, y, z, lx, ly, lz] = view.cam; camera.position.set(x, y, z); camera.up.set(0, 1, 0); camera.lookAt(lx, ly, lz); if (scene.fog) { scene.fog.near = y + 14; scene.fog.far = y + 46; } L.sun.position.set(5, 13, 5 + (side ? 0 : 0));
    if (can() && !drag) { const k = keys.x; if (k) aimA += k * dt * 1.5; if (held) pow = Math.min(1, pow + dt * .75); }
    for (const p of c.solo ? [me, op] : [me]) if (p.moving && !p.done) { let left_ = dt; while (left_ > 0) { const s = Math.min(1 / 200, left_), e = step(H, p.o, s, t - left_); left_ -= s; if (e === 'trou') { sink(p); break; } if (e === 'plouf') { sfx('plouf'); wet.emit(q.set(p.o.x, .1, p.o.z), 16, { colors: ['#bfeaff', '#fff'], size: .16, up: 3, speed: 1.4 }); p.n++; Object.assign(p.o, { x: p.lie.x, z: p.lie.z, y: 0, vx: 0, vz: 0, vy: 0 }); p.moving = false; if (p === me) { c.shout('Plouf ! +1', true); c.net.send('n', { h: hole, n: p.n }); } hud(); break; } if (e === 'mur' || e === 'tac') sfx('tac'); if (e === 'boing' || e === 'saut') sfx('saut'); if (e === 'boing') G.bump.forEach((b, i) => { if (Math.hypot(b.position.x - p.o.x, b.position.z - p.o.z) < .75) b.pop = 1; }); } if (!p.done && still(p.o)) { p.o.vx = p.o.vz = 0; p.moving = false; if (p.n >= MAX) give(p); else { const w = [...H.way, H.trou].find((w) => Math.hypot(w[0] - p.o.x, w[1] - p.o.z) > .9 && (w === H.trou || w[1] < p.o.z - .6)) || H.trou; p.a = Math.atan2(w[1] - p.o.z, w[0] - p.o.x); if (p === me) aimA = p.a; } } }
    if (c.solo) { if (on && !end && !op.done && !op.moving) { botT -= dt; if (botT < 0) { botT = 1.3 + Math.random() * 1.3; const b = think(H, op.o.x, op.o.z, t); op.a = b.a; const er = Math.hypot(op.o.x - H.trou[0], op.o.z - H.trou[1]) < 1.6 ? .04 : .11; shoot(op, b.a + (Math.random() - .5) * er * 2, clamp(b.p * (1 + (Math.random() - .5) * .22), .1, 1)); } } }
    else { const s = ghost.at(now); if (s && !op.done) { const ox = op.o.x, oz = op.o.z; op.o.x = clamp(num(s.x), -9, 9); op.o.z = clamp(num(s.z), -9, 9); op.o.y = clamp(num(s.y), 0, 3); op.o.vx = (op.o.x - ox) / Math.max(dt, .008); op.o.vz = (op.o.z - oz) / Math.max(dt, .008); op.a = num(s.a); op.moving = !!s.m; } sent += dt; if (sent > .07) { sent = 0; c.net.state({ h: hole, x: +me.o.x.toFixed(2), z: +me.o.z.toFixed(2), y: +me.o.y.toFixed(2), a: +aimA.toFixed(2), m: me.moving ? 1 : 0 }); } }
    body(me, dt, now); body(op, dt, now);
    arrow.visible = can() && (pow > .02 || !drag); if (arrow.visible) dots.forEach((m, i) => { const d = .42 + i * (pow > .02 ? .16 + pow * .34 : .2); m.position.set(me.o.x + Math.cos(aimA) * d, .1, me.o.z + Math.sin(aimA) * d); m.visible = pow > .02 || i < 5; m.material.color.set(pow > .75 ? '#e5345a' : pow > .4 ? '#ffb020' : '#ffffff'); });
    if (G.blades) { G.blades.rotation.z = -spin(t); G.gate.position.y = damp(G.gate.position.y, blade(t) ? .14 : -.2, 16, dt); } G.ping.forEach((m, i) => { const p = H.ping[i], x0 = pingX(p, t); m.rotation.y = Math.cos(t * p[2] + p[3]) > 0 ? 1.1 : -1.1; m.rotation.z = Math.sin(t * 9) * .09; m.position.x = x0; }); G.bump.forEach((b, i) => { b.pop = Math.max(0, (b.pop || 0) - dt * 3); const k = H.bump[i][2] / .28 * 1.05; b.scale.set(k * (1 + b.pop * .25), k * (1 - b.pop * .3), k * (1 + b.pop * .25)); }); if (G.duck) { G.duck.position.y = .02 + Math.sin(now * 2) * .03; G.duck.rotation.z = Math.sin(now * 1.6) * .06; }
    const nb = Math.min(Math.hypot(me.o.x - H.trou[0], me.o.z - H.trou[1]), op.done ? 9 : Math.hypot(op.o.x - H.trou[0], op.o.z - H.trou[1])); G.flag.position.y = damp(G.flag.position.y, nb < 1 ? 1.1 : 0, 6, dt);
    const r = Math.max(0, Math.ceil(LIMIT - t)), tx = `Trou ${hole + 1}/${HOLES.length}${r <= 20 && !me.done ? ' · ' + r + ' s' : ''}`, te = $('[data-t]', c.top); if (te.textContent !== tx) te.textContent = tx; if (t > LIMIT && !me.done && on) give(me); if (c.solo && t > LIMIT && !op.done) give(op); if (!c.solo && t > LIMIT + 6 && !op.done) { op.n = MAX; op.done = true; check(); }
    if (end && wait > 0) { wait -= dt; if (wait <= 0) { if (hole < HOLES.length - 1) { build(hole + 1); const m = ready[hole]; if (m) { op.n = clamp(num(m.n), 0, MAX); op.done = !!m.d; hud(); } } else { on = false; wait = 0; const a = P.a.tot, b = P.b.tot; if (c.isHost) c.finish({ gagnant: a === b ? null : a < b ? 'a' : 'b', points: { a, b }, detail: 'Nombre de coups : le plus petit gagne' }); } } }
  } };
  view.cam = [0, 10, 10, 0, 0, 0]; build(0);
  return { view, start() { on = true; t = 0; }, dispose() { keys.dispose(); me.ch.dispose(); op.ch.dispose(); ball.dispose(); disposeTree(scene); }, test: { me, op, build, shoot, think: () => think(H, me.o.x, me.o.z, t), can, get hole() { return hole; } } };
}
export default { id: 'golf', titre: 'Minigolf', court: 'Six trous, un moulin, des pingouins.', regle: 'Six trous, chacun sa balle, en même temps. Le moins de coups gagne. Attention au moulin !', aide: matchMedia('(pointer:coarse)').matches ? 'Tire en arrière avec le doigt, comme un lance-pierre, puis lâche.' : 'Tire en arrière avec la souris puis lâche. Ou flèches pour viser, espace pour la force.', seul: 'Jouer contre le robot de %', f: '#9adf86', o: '#2f7d47', ciel: '#bfeecb', create };

// Bataille de neige : on esquive derrière les forts, on vise, on se bombarde d'amour.
import * as THREE from '../../vendor/three.module.min.js';
import { Character } from '../three/character.js';
import { prop, part, clayOf, many, disposeTree } from '../three/models.js';
import { light, pin } from '../three/stage.js';
import { Burst, snowfall, blob } from '../three/fx.js';
import { sfx, buzz } from '../ui/sfx.js';
import { h, ic, $ } from '../ui/dom.js';
import { Keys, Stick, actBtn, nameTag, Ghost, clamp, damp, turn, lerp, num } from './outils.js';

const W = 8.2, H = 6.2, TIME = 90;
const COVER = [['fort', -2.6, -1.4, .95, .15], ['fort', 2.6, 1.4, .95, .15 + Math.PI], ['snowman', 0, 0, .42, 0], ['pine', -5.6, 2.7, .42, 0], ['pine', 5.6, -2.7, .42, 0], ['fort', 5.2, 2.6, .95, -.7], ['fort', -5.2, -2.6, .95, 2.4], ['rock', 1.6, -3.6, .5, .4], ['rock', -1.6, 3.6, .5, 2]];
const COL = COVER.flatMap(([n, x, z, r, a]) => n === 'fort' ? [-.62, 0, .62].map((o) => ({ x: x + Math.cos(a) * o * .95, z: z - Math.sin(a) * o * .95, r: .36, h: .62 })) : [{ x, z, r, h: n === 'pine' ? 2 : n === 'rock' ? .5 : 1.2 }]);
const push = (p, r) => { for (const c of COL) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } } p.x = clamp(p.x, -W, W); p.z = clamp(p.z, -H, H); };

function create(c) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, .1, 90); scene.fog = new THREE.Fog('#cfeaff', 26, 52);
  const L = light(scene, { sky: '#f4fbff', ground: '#bcd2ff', amb: 2.1, power: 2.4, size: 11, map: 2048, pos: [6, 12, 5] });
  const g = new THREE.Mesh(new THREE.CircleGeometry(46, 40), new THREE.MeshStandardMaterial({ color: '#f3f9ff', roughness: .9 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
  const ice = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ color: '#dcf0ff', roughness: .35 })); ice.rotation.x = -Math.PI / 2; ice.scale.set(W + 1.4, H + 1.4, 1); ice.position.y = .006; ice.receiveShadow = true; scene.add(ice);
  for (const [n, x, z, , a] of COVER) scene.add(prop(n, x, 0, z, n === 'pine' ? 1.25 : n === 'snowman' ? 1.15 : 1, a));
  const R = c.rng, tr = []; for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283 + R() * .1, d = 1.18 + R() * .75; tr.push([Math.cos(a) * W * d * 1.05, 0, Math.sin(a) * H * d * 1.25, 1 + R() * .9, R() * 6]); } scene.add(many('pine_loin', tr));
  scene.add(prop('igloo', -W - 1.5, 0, -H - .8, 1.6, .7), prop('house', W + 1.2, 0, -H - 1.6, 2, -.5)); scene.add(...[[-W - 1.1, 1.6], [W + 1.3, .4], [1.5, -H - 1.3], [-3, -H - 1.2]].map(([x, z], i) => prop('penguin', x, 0, z, .95, Math.atan2(-x, -z) + i * .2)));
  const flakes = snowfall(240, [24, 11, 20]); scene.add(flakes);
  const puff = new Burst(scene, 'ball', 110), hrt = new Burst(scene, 'heart', 40), stars = new Burst(scene, 'star', 30);
  const P = {}; for (const w of [c.me, c.other]) { const ch = new Character(c.look(w)), left = w === 'a'; scene.add(ch.root); const sh = blob(.5, .22); scene.add(sh); P[w] = { w, ch, sh, x: left ? -4.6 : 4.6, z: left ? .6 : -.6, a: left ? Math.PI / 2 : -Math.PI / 2, vx: 0, vz: 0, kx: 0, kz: 0, stun: 0, safe: 0, ammo: 4, re: 0, ch0: -1, choco: 0, giga: 0, score: 0, tag: nameTag(c.hud, w, c.name(w)) }; ch.root.rotation.y = P[w].a; }
  const me = P[c.me], op = P[c.other], ghost = new Ghost(['x', 'z', 'a', 'v']);
  c.top.innerHTML = `<div class="jeton j${c.me} num" data-m>0</div><div class="jeton num" data-t>1:30</div><div class="jeton j${c.other} num" data-o>0</div>`;
  const am = h('<div class="jeton" style="position:absolute;left:50%;transform:translateX(-50%);bottom:calc(20px + env(safe-area-inset-bottom,0px));gap:5px"></div>'); c.hud.append(am);
  const stick = new Stick(c.host, c.hud), keys = new Keys((d) => d ? charge() : release()); const btn = actBtn(c.hud, 'balle', 'Lancer', charge, release);
  const balls = new Map(), bg = new THREE.IcosahedronGeometry(.16, 2), bm = clayOf('#ffffff', { vertex: false, rim: .2 });
  const items = Array.from({ length: 7 }, (_, i) => ({ i, t: 10 + i * 11, k: R() < .5 ? 'choco' : 'giga', x: R.in(-W + 2, W - 2), z: R.in(-H + 1.2, H - 1.2) })); items.forEach((o) => { const p = { x: o.x, z: o.z }; push(p, .5); o.x = p.x; o.z = p.z; });
  const slides = [18, 40, 58, 76].map((t) => ({ t, z: R.in(-H * .7, H * .7), d: R() < .5 ? 1 : -1 })), pen = prop('penguin', 0, 0, 0, 1.25); pen.visible = false; scene.add(pen);
  let on = false, t = 0, sent = 0, id = 0, over = false, cx = 0, cz = 0, zoom = 18;
  const mouse = { x: null }; c.host.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { aimAt(e); charge(); } }); c.host.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') aimAt(e); }); c.host.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') release(); });
  const ray = new THREE.Raycaster(), pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v = new THREE.Vector3();
  function aimAt(e) { const r = c.host.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); if (ray.ray.intersectPlane(pl, v)) { mouse.x = v.x; mouse.z = v.z; } }
  function charge() { if (on && !over && me.stun <= 0 && me.ch0 < 0 && me.ammo >= 1) { me.ch0 = t; me.ch.play('arme', 'malin'); } }
  function release() { if (me.ch0 < 0) return; const p = clamp((t - me.ch0) / .8, 0, 1); me.ch0 = -1; if (!on || over || me.stun > 0) return; shoot(me, p, mouse.x != null ? Math.atan2(mouse.x - me.x, mouse.z - me.z) : aim(me, op, p)); }
  /** vise l'autre en anticipant un peu, sauf s'il est dans notre dos */
  function aim(a, b, p) { const d = Math.hypot(b.x - a.x, b.z - a.z), T = d / (8.5 + p * 5) * .55, x = b.x + b.vx * T - a.x, z = b.z + b.vz * T - a.z, to = Math.atan2(x, z); let k = to - a.a; k = Math.abs(Math.atan2(Math.sin(k), Math.cos(k))); return k < 1.9 ? to : a.a; }
  function shoot(p, pw, a) {
    p.a = a; const o = { id: p.w + (++id), w: p.w, x: p.x + Math.sin(a) * .4, z: p.z + Math.cos(a) * .4, a, p: pw, g: p.giga > 0 ? 1 : 0 }; if (p.choco <= 0) p.ammo--; if (p.giga > 0) p.giga--; p.ch.play('lance', 'joie', .32); spawn(o); if (p === me) { c.net.send('b', o); buzz(8); }
  }
  function spawn(o) { const m = new THREE.Mesh(bg, bm); m.castShadow = true; m.scale.setScalar(o.g ? 2.6 : 1 + o.p * .3); scene.add(m); balls.set(o.id, { ...o, m, t: 0, v: 8.5 + o.p * 5, r: o.g ? .42 : .17, up: 2.3 + o.p * .5 }); sfx('lance'); }
  function burst(b, x, y, z) { puff.emit(v.set(x, y, z), b.g ? 26 : 12, { colors: ['#ffffff', '#e3f3ff'], size: b.g ? .26 : .17, speed: b.g ? 3 : 1.9, up: 1.6, life: .6 }); scene.remove(b.m); balls.delete(b.id); }
  function hit(p, b, tell) {
    p.stun = b.g ? 1.25 : .75; p.safe = p.stun + 1.1; p.kx = Math.sin(b.a) * (b.g ? 7 : 4); p.kz = Math.cos(b.a) * (b.g ? 7 : 4); p.ch0 = -1; p.ch.play('touche', 'vertige', p.stun); const by = p.w === 'a' ? 'b' : 'a', n = b.g ? 2 : 1; P[by].score += n; P[by].ch.play('hourra', 'rire', .6); sfx('pouf'); stars.emit(v.set(p.x, 1.6, p.z), 6, { size: .2, speed: 1.6, up: 1.5, colors: ['#ffd23f'] });
    if (p === me) buzz([40, 30, 60]); if (tell) c.net.send('h', { id: b.id, g: b.g, a: b.a, s: P[by].score, st: p.stun });
    score();
  }
  function score() { $('[data-m]', c.top).textContent = me.score; $('[data-o]', c.top).textContent = op.score; }
  c.net.on('b', (o) => { if (!o || typeof o.id !== 'string' || balls.has(o.id)) return; spawn({ id: o.id, w: c.other, x: num(o.x), z: num(o.z), a: num(o.a), p: clamp(num(o.p), 0, 1), g: o.g ? 1 : 0 }); op.ch.play('lance', 'joie', .32); });
  c.net.on('h', (o) => { const b = balls.get(o?.id) || { id: o?.id, g: o?.g ? 1 : 0, a: num(o?.a) }; if (b.m) burst(b, op.x, .8, op.z); me.score = Math.max(me.score, num(o.s) - (b.g ? 2 : 1)); hit(op, b, false); });
  c.net.on('i', (i) => { const o = items[i]; if (o) take(o, op); });
  c.net.onState((s) => { if (s && s.x !== undefined) ghost.push(s, performance.now() / 1000); });
  function take(o, p) { o.done = true; if (o.m) { scene.remove(o.m); o.m = null; } if (o.k === 'choco') { p.choco = 6; p.ammo = 4; } else p.giga = 1; hrt.emit(v.set(p.x, 1.4, p.z), 8, { size: .16, speed: 1 }); if (p === me) { sfx('piece'); c.shout(o.k === 'choco' ? 'Chocolat chaud !' : 'Boule géante !', true); } }
  // le robot qui remplace l'autre
  const bot = { t: 0, x: 3, z: 0, next: 2 };
  function think(p, dt) { bot.t -= dt; if (bot.t < 0) { bot.t = .7 + Math.random() * 1.1; const it = items.find((o) => o.m && Math.hypot(o.x - p.x, o.z - p.z) < 6); if (it && Math.random() < .7) { bot.x = it.x; bot.z = it.z; } else { const a = Math.random() * 6.283, d = 3.2 + Math.random() * 2; bot.x = clamp(me.x + Math.cos(a) * d, -W, W); bot.z = clamp(me.z + Math.sin(a) * d, -H, H); } } let dx = bot.x - p.x, dz = bot.z - p.z; for (const b of balls.values()) if (b.w === c.me) { const rx = p.x - b.m.position.x, rz = p.z - b.m.position.z; if (Math.hypot(rx, rz) < 2.4 && Math.random() < .75) { dx = Math.cos(b.a) * 2; dz = -Math.sin(b.a) * 2; } } const l = Math.hypot(dx, dz); bot.next -= dt; if (bot.next < 0 && p.ammo >= 1 && p.stun <= 0) { bot.next = 1 + Math.random() * 1.3; shoot(p, Math.random(), aim({ ...p, a: Math.atan2(me.x - p.x, me.z - p.z) }, me, .4) + (Math.random() - .5) * .42); } return l < .25 ? [0, 0] : [dx / l * .82, dz / l * .82]; }
  function move(p, ix, iz, dt) {
    const sp = 4.1 * (p.choco > 0 ? 1.45 : 1) * (p.ch0 >= 0 ? .55 : 1), st = p.stun > 0 || over || !on; const tx = st ? 0 : ix * sp, tz = st ? 0 : iz * sp; p.vx = damp(p.vx, tx, 11, dt); p.vz = damp(p.vz, tz, 11, dt); p.kx *= Math.exp(-dt * 5); p.kz *= Math.exp(-dt * 5);
    p.x += (p.vx + p.kx) * dt; p.z += (p.vz + p.kz) * dt; push(p, .34); if (Math.hypot(tx, tz) > .4 && p.ch0 < 0) p.a = turn(p.a, Math.atan2(tx, tz), Math.min(1, dt * 12));
  }
  function look(p, dt) { const s = Math.hypot(p.vx, p.vz); const busy = p.ch.until; if (!busy) { if (p.ch0 >= 0) p.ch.play('arme', 'malin'); else if (over) {} else p.ch.play(s > .7 ? 'course' : 'repos', p.safe > 0 ? 'fache' : s > .7 ? 'joie' : 'malin'); } p.ch.root.position.set(p.x, 0, p.z); p.ch.root.rotation.y = turn(p.ch.root.rotation.y, p.a, Math.min(1, dt * 16)); p.ch.root.visible = !(p.safe > 0 && p.stun <= 0 && Math.floor(t * 14) % 2); p.ch.update(dt); p.sh.position.set(p.x, .012, p.z); pin(p.tag, p.ch.root.position, camera, 1.85); }
  const view = { scene, camera, update(dt, now) {
    if (on && !over) t += dt; flakes.tick(dt, now); puff.update(dt); hrt.update(dt); stars.update(dt);
    for (const p of [me, op]) { p.stun -= dt; p.safe -= dt; p.choco -= dt; if (p.ammo < 4) { p.re += dt; if (p.re > .85) { p.re = 0; p.ammo++; } } p.ammo = Math.min(4, p.ammo); }
    let ix = keys.x || stick.x, iz = keys.y || stick.y; const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } move(me, ix, iz, dt); if (me.ch0 >= 0) me.a = turn(me.a, mouse.x != null ? Math.atan2(mouse.x - me.x, mouse.z - me.z) : aim(me, op, 0), Math.min(1, dt * 14));
    if (c.solo) { const [bx, bz] = on && !over ? think(op, dt) : [0, 0]; move(op, bx, bz, dt); if (Math.hypot(op.vx, op.vz) < .4) op.a = turn(op.a, Math.atan2(me.x - op.x, me.z - op.z), dt * 6); }
    else { const s = ghost.at(now); if (s) { const ox = op.x, oz = op.z; op.x = clamp(num(s.x, op.x), -W, W); op.z = clamp(num(s.z, op.z), -H, H); op.vx = damp(op.vx, (op.x - ox) / Math.max(dt, .008), 10, dt); op.vz = damp(op.vz, (op.z - oz) / Math.max(dt, .008), 10, dt); op.a = num(s.a, op.a); op.ch0 = s.c ? t : -1; } sent += dt; if (sent > .066) { sent = 0; c.net.state({ x: +me.x.toFixed(2), z: +me.z.toFixed(2), a: +me.a.toFixed(2), c: me.ch0 >= 0 ? 1 : 0, s: me.score }); } }
    for (const b of [...balls.values()]) { b.t += dt; const d = b.v * b.t, x = b.x + Math.sin(b.a) * d, z = b.z + Math.cos(b.a) * d, y = .85 + b.up * b.t - 4.6 * b.t * b.t; b.m.position.set(x, Math.max(.05, y), z); b.m.rotation.x += dt * 9; const p = b.w === c.me ? op : me; const mine = p === me || c.solo;
      if (mine && !over && p.safe <= 0 && Math.hypot(x - p.x, z - p.z) < .42 + b.r && y < 1.75) { burst(b, x, y, z); hit(p, b, p === me); continue; }
      if (y < .06 || COL.some((q) => y < q.h && Math.hypot(x - q.x, z - q.z) < q.r + b.r * .5)) burst(b, x, Math.max(.1, y), z); }
    for (const o of items) { if (o.done) continue; if (!o.m && t > o.t) { o.m = o.k === 'giga' ? new THREE.Mesh(bg, clayOf('#8fd3ff', { vertex: false, rim: .7 })) : prop('jar', 0, 0, 0, 1.3); if (o.k === 'giga') o.m.scale.setScalar(2.4); o.m.castShadow = true; scene.add(o.m); } if (o.m) { o.m.position.set(o.x, .35 + Math.sin(now * 3) * .1, o.z); o.m.rotation.y += dt * 2; const p = [me, ...(c.solo ? [op] : [])].find((q) => Math.hypot(q.x - o.x, q.z - o.z) < .75); if (p && !over) { take(o, p); if (p === me) c.net.send('i', o.i); } } }
    const s = slides.find((q) => t > q.t && t < q.t + 3.4); pen.visible = !!s; if (s) { const x = s.d * (-W - 3 + (t - s.t) * (W * 2 + 6) / 3.4); pen.position.set(x, .22, s.z); pen.rotation.set(Math.PI / 2 * .92, 0, 0, 'YXZ'); pen.rotation.y = s.d * Math.PI / 2; if (Math.random() < .5) puff.emit(pen.position, 1, { colors: ['#ffffff'], size: .14, speed: .8, up: 1, life: .5 }); for (const p of c.solo ? [me, op] : [me]) if (p.safe <= 0 && Math.hypot(p.x - x, p.z - s.z) < .7) { p.stun = .7; p.safe = 1.8; p.kx = s.d * 6; p.kz = (p.z - s.z) * 5; p.ch0 = -1; p.ch.play('touche', 'vertige', .7); sfx('pouf'); } }
    look(me, dt); look(op, dt);
    const r = Math.max(0, TIME - t); const tt = `${Math.floor(r / 60)}:${String(Math.ceil(r % 60) % 60).padStart(2, '0')}`; const te = $('[data-t]', c.top); if (te && te.textContent !== tt) { te.textContent = tt; if (r < 10 && r > 0 && on) sfx('bip'); }
    const ak = me.choco > 0 ? 'c' : me.ammo + 'g' + me.giga; if (am._k !== ak) { am._k = ak; am.innerHTML = me.choco > 0 ? 'Neige à volonté' : Array.from({ length: 4 }, (_, i) => `<i style="width:17px;height:17px;border-radius:50%;background:${i < me.ammo ? (i === 0 && me.giga ? '#e5345a' : '#6cc3f7') : '#dfe9f3'}"></i>`).join(''); }
    if (on && !over && r <= 0) { over = true; if (c.isHost) { const a = P.a.score, b = P.b.score; setTimeout(() => c.finish({ gagnant: a === b ? null : a > b ? 'a' : 'b', points: { a, b }, detail: 'Touches réussies' }), c.solo ? 0 : 350); } }
    const asp = camera.aspect, w = asp < 1 ? .46 : .38, mx = lerp(me.x, op.x, w), mz = lerp(me.z, op.z, w), dist = Math.hypot((op.x - me.x) / Math.min(1.5, asp), (op.z - me.z) * 1.1); zoom = damp(zoom, clamp((asp < 1 ? 10 : 8.2) + dist * .95, asp < 1 ? 14.5 : 10.5, asp < 1 ? 29 : 20), 2.5, dt); cx = damp(cx, mx, 4, dt); cz = damp(cz, mz, 4, dt); camera.position.set(cx, zoom * .78, cz + zoom * .72); camera.lookAt(cx, .4, cz - .3); L.sun.position.set(cx + 6, 12, cz + 5); L.sun.target.position.set(cx, 0, cz);
  } };
  me.ch.rest = op.ch.rest = ['repos', 'joie'];
  return { view, start() { on = true; }, dispose() { keys.dispose(); me.ch.dispose(); op.ch.dispose(); bg.dispose(); disposeTree(scene); }, test: { me, op, get t() { return t; }, set t(x) { t = x; }, charge, release } };
}
export default { id: 'neige', titre: 'Bataille de neige', court: 'Esquive, vise, et bombarde ta moitié.', regle: 'Le plus de touches en 90 secondes. Cache-toi derrière les forts, attrape la boule géante, et gare au pingouin !', aide: matchMedia('(pointer:coarse)').matches ? 'Bouge avec le pouce gauche. Garde « Lancer » appuyé pour tirer plus loin.' : 'Flèches ou ZQSD pour bouger, souris ou espace pour lancer. Reste appuyé pour tirer plus loin.', seul: 'Jouer contre le robot de %', f: '#8fd0fb', o: '#1f6fae', create };

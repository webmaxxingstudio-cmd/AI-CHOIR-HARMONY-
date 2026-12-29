// La chambre du compagnon : on le nourrit, on le lave, on joue, on le caresse, à deux et en direct.
import * as THREE from '../../vendor/three.module.min.js';
import { h, $, $$, ic, esc, put, sheet, toast, hearts } from '../ui/dom.js';
import { sfx, buzz } from '../ui/sfx.js';
import { iso } from '../dates.js';
import { stage, light, frame } from '../three/stage.js';
import { Pet, PETS } from '../three/pet.js';
import { Character } from '../three/character.js';
import { prop, part, clay, clayOf, rboxMesh, many } from '../three/models.js';
import { Burst, blob } from '../three/fx.js';
import { petShot, hatShot } from '../three/portraits.js';
import { now, mood, care, streak, age, SHOP, ROOMS, CARE } from '../pet-life.js';

const THEME = { pastel: ['#ffdfc4', '#ffc9a8', '#f0b98d', '#ff9fb2', '#fff1e2'], foret: ['#cfe8b9', '#a9d391', '#b98d62', '#7cc06a', '#eff8df'], nuit: ['#39407f', '#2d3369', '#6a5a8f', '#5b66c9', '#4b5399'], plage: ['#aee6f5', '#7fd3ea', '#f3dca6', '#ffb45c', '#e2f8ff'] };

class Room {
  constructor(app) {
    this.app = app; this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(30, 1, .1, 60);
    this.L = light(this.scene, { size: 4, pos: [3, 8, 6], amb: 2.3, power: 2.2 });
    this.wall = clay('#fff', { vertex: false, rim: 0 }); this.floorM = clay('#fff', { vertex: false, rim: 0 }); this.rugM = clay('#fff', { vertex: false, rim: 0 }); this.trim = clay('#fff', { vertex: false });
    const w = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 9, 64, 1, true, Math.PI * .5, Math.PI), this.wall); this.wall.side = THREE.BackSide; w.position.set(0, 4.45, 2.2); w.receiveShadow = true; this.scene.add(w);
    const f = new THREE.Mesh(new THREE.CircleGeometry(14, 48), this.floorM); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; this.scene.add(f);
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(6.12, 6.12, .22, 64, 1, true, Math.PI * .5, Math.PI), this.trim); this.trim.side = THREE.BackSide; pl.position.set(0, .11, 2.2); this.scene.add(pl);
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.8, .05, 48), this.rugM); rug.position.y = .025; rug.receiveShadow = true; this.scene.add(rug);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.45, .035, 8, 60), this.trim); r2.rotation.x = Math.PI / 2; r2.position.y = .05; this.scene.add(r2);
    // fenêtre
    const win = new THREE.Group(); win.position.set(-1.75, 2.55, -3.5); win.rotation.y = .3; this.scene.add(win);
    this.sky = new THREE.MeshBasicMaterial({ color: '#8fd8ff' }); const g = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), this.sky); win.add(g);
    for (const [x, y, a, b] of [[0, .9, 2, .16], [0, -.9, 2.15, .2], [-.92, 0, .16, 1.9], [.92, 0, .16, 1.9], [0, 0, .08, 1.7], [0, 0, 1.7, .08]]) { const m = rboxMesh(a, b, .14, '#ffffff', .04); m.position.set(x, y, .04); win.add(m); }
    this.cl = part('cloud', null, false); this.cl.scale.setScalar(.32); this.cl.position.set(.2, -.3, .02); win.add(this.cl);
    this.scene.add(prop('bed', .95, 0, -1.75, 1.35), prop('plant', -2.9, 0, -1.7, 1.25), prop('lamp', 3.15, 0, -2.5, 1.7));
    for (const [x, y, c, r] of [[.35, 3.0, '#ff8fa3', .1], [1.05, 2.7, '#ffd23f', -.08], [1.0, 3.45, '#7cc3ff', .05]]) { const m = rboxMesh(.62, .5, .06, '#ffffff', .03); m.position.set(x, y, -3.86); m.rotation.z = r; const q = rboxMesh(.5, .38, .05, c, .02); q.position.z = .03; m.add(q); const hh = part('heart', null, false); hh.scale.setScalar(.16); hh.position.z = .07; m.add(hh); this.scene.add(m); }
    this.bowl = new THREE.Group(); this.bowl.position.set(-1.35, .05, .75); this.bowl.add(part('bowl')); this.food = part('kibble'); this.food.visible = false; this.bowl.add(this.food); this.scene.add(this.bowl);
    this.tub = prop('tub', .0, .05, .15, 1.35); this.tub.visible = false; this.scene.add(this.tub); this.water = new THREE.Mesh(new THREE.CircleGeometry(.5, 32), new THREE.MeshStandardMaterial({ color: '#7fd8ff', transparent: true, opacity: .85, roughness: .1 })); this.water.rotation.x = -Math.PI / 2; this.water.scale.set(1.1, .68, 1); this.water.position.y = .3; this.tub.add(this.water); this.duck = prop('duck', .35, .26, .05, .55, -.6); this.tub.add(this.duck);
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(.16, 24, 16), clayOf('#ff5d73', { vertex: false })); const st = new THREE.Mesh(new THREE.TorusGeometry(.155, .022, 8, 32), clayOf('#ffffff', { vertex: false })); this.ball.add(st); this.ball.castShadow = true; this.ball.position.set(1.2, .21, .9); this.scene.add(this.ball); this.bv = null;
    this.hearts = new Burst(this.scene, 'heart', 50); this.bub = new Burst(this.scene, 'ball', 70);
    this.act = null; this.t = 0; this.pos = new THREE.Vector3(0, .05, 0); this.dark = 0; this.people = {};
  }
  theme(n) { const T = THEME[n] || THEME.pastel; this.wall.color.set(T[0]); this.trim.color.set(T[4]); this.floorM.color.set(T[2]); this.rugM.color.set(T[3]); this.col = T[0]; }
  setPet(q) {
    if (this.pet?.kind !== q.kind) { this.pet?.dispose(); this.pet = new Pet(q.kind); this.scene.add(this.pet.root); this.sh ||= (this.scene.add(this.shb = blob(.45, .25)), 1); }
    this.pet.dress(q.wear); this.size = q.stage[2] * 1.25; this.pet.root.scale.setScalar(this.size); this.q = q;
    this.pet.rest = mood(q); if (!this.act) this.pet.play(...this.pet.rest); this.sleep = q.sleep; this.theme(q.room);
  }
  person(w, look) { if (!look) { this.people[w]?.dispose(); delete this.people[w]; return; } const left = w === this.app.store.me; if (!this.people[w]) { const c = this.people[w] = new Character(look); c.rest = ['assis', 'joie']; c.play('assis', 'joie'); c.root.position.set(left ? -2.15 : 1.95, .0, left ? -.55 : .1); c.root.rotation.y = left ? .75 : -.85; c.root.scale.setScalar(.95); this.scene.add(c.root); } this.people[w].setLook(look); }
  resize(w, h) { const a = w / h; this.asp = a; frame(this.camera, new THREE.Vector3(0, a > 1.1 ? 1.05 : .95, 0), new THREE.Vector3(0, .36, 1).normalize(), a > 1.1 ? 5.4 : 5.9, 2.75, a); }
  /** lance une action animée ; done quand elle finit */
  do(kind, o = {}) {
    if (!this.pet) return; const p = this.pet;
    this.act = { kind, t: 0, ...o }; this.food.visible = kind === 'food'; this.tub.visible = kind === 'bath';
    if (kind === 'ball') { const a = this.ball.position; this.bv = { from: a.clone(), to: new THREE.Vector3(o.x, .21, o.z), t: 0 }; p.play('joie', 'joie'); sfx('lance'); }
    if (kind === 'bath') sfx('eau');
  }
  walk(to, dt, sp = 2.2) { const d = to.clone().sub(this.pos); d.y = 0; const l = d.length(); if (l < .06) return true; const r = this.pet.root, a = Math.atan2(d.x, d.z); let e = a - r.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); r.rotation.y += e * Math.min(1, dt * 10); this.pos.addScaledVector(d.normalize(), Math.min(l, sp * dt)); return false; }
  face(a, dt) { const r = this.pet.root; let e = a - r.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); r.rotation.y += e * Math.min(1, dt * 7); }
  update(dt) {
    this.t += dt; const p = this.pet;
    for (const c of Object.values(this.people)) c.update(dt);
    this.hearts.update(dt); this.bub.update(dt); this.cl.position.x = ((this.t * .04 + 1) % 2) - 1; this.cl.visible = Math.abs(this.cl.position.x) < .55;
    const k = this.sleep ? 1 : 0; this.dark += (k - this.dark) * Math.min(1, dt * 2.5); this.L.hemi.intensity = 2.3 - 1.45 * this.dark; this.L.sun.intensity = 2.2 - 1.85 * this.dark; this.sky.color.set('#8fd8ff').lerp(new THREE.Color('#1c2260'), Math.max(this.dark, this.nightOut || 0));
    if (this.bv) { const b = this.bv; b.t += dt * 1.5; const u = Math.min(1, b.t); this.ball.position.lerpVectors(b.from, b.to, u); this.ball.position.y = .21 + Math.sin(Math.PI * u) * 1.2; this.ball.rotation.x += dt * 9; if (u >= 1) { this.bv = null; sfx('tac'); } }
    if (!p) return;
    const A = this.act;
    if (A) {
      A.t += dt;
      if (A.kind === 'food') { const at = this.bowl.position.clone().add(new THREE.Vector3(.38 * this.size, 0, .02)); if (!A.at) { p.play('marche', 'joie'); if (this.walk(at, dt)) { A.at = A.t; p.play('mange', 'miam'); sfx('miam'); } } else { this.face(-Math.PI / 2, dt); this.food.scale.setScalar(Math.max(.05, 1 - (A.t - A.at) / 2.6)); if (A.t - A.at > 2.6) this.end('joie', 'joie'); } }
      else if (A.kind === 'bath') { const at = new THREE.Vector3(0, 0, .12); if (!A.at) { p.play('course', 'oh'); if (this.walk(at, dt, 3)) { A.at = A.t; p.play('bain', 'joie'); } } else { this.face(0, dt); if (Math.random() < dt * 22) this.bub.emit(new THREE.Vector3((Math.random() - .5) * .9, .75, .35), 1, { up: .9, gravity: -.3, speed: .25, size: .16, life: 1.6, colors: ['#ffffff', '#d3f3ff', '#ffe0ef'] }); if (A.t - A.at > 3) this.end('joie', 'rire'); } }
      else if (A.kind === 'ball') { if (this.bv) { this.face(Math.atan2(A.x - this.pos.x, A.z - this.pos.z), dt); } else if (!A.got) { p.play('course', 'joie'); if (this.walk(this.ball.position.clone().setY(0), dt, 3.4)) { A.got = 1; sfx('pop'); } } else { p.play('course', 'joie'); const m = new THREE.Vector3(0, 0, .55); const fin = this.walk(m, dt, 2.7); const r = p.root.rotation.y; this.ball.position.set(this.pos.x + Math.sin(r) * .48 * this.size, .42 * this.size, this.pos.z + Math.cos(r) * .48 * this.size); if (fin) { this.ball.position.y = .21; this.ball.position.z += .25; this.end('joie', 'rire'); } } }
      else if (A.kind === 'pet') { p.play('caresse', 'amour'); if (A.t > 1.1) this.end(); }
    } else if (this.sleep) { const at = new THREE.Vector3(.95, 0, -1.7); if (this.walk(at, dt, 1.5)) { this.face(.3, dt); p.play('dodo', 'dodo'); if (Math.random() < dt * .5) this.bub.emit(this.pos.clone().setY(1), 1, { up: .4, gravity: -.1, speed: .1, size: .12, life: 2.2, colors: ['#c9d4ff'] }); } else p.play('marche', 'timide'); }
    else {                                                        // petite vie libre
      this.idle = (this.idle ?? 3) - dt; if (this.idle < 0) { this.idle = 4 + Math.random() * 6; this.goal = Math.random() < .55 ? new THREE.Vector3((Math.random() - .5) * 2, 0, (Math.random() - .35) * 1.4) : null; if (!this.goal && Math.random() < .5) { p.play('assis', p.rest[1], 3); } }
      if (this.goal) { if (this.walk(this.goal, dt, 1)) { this.goal = null; p.play(...p.rest); } else p.play('marche', p.rest[1]); } else this.face(.15 * Math.sin(this.t * .3), dt);
    }
    const onBed = this.sleep && !A && this.pos.distanceTo(new THREE.Vector3(.95, .05, -1.7)) < .5;
    p.root.position.set(this.pos.x, A?.kind === 'bath' && A.at ? .22 : onBed ? .17 : .05, this.pos.z); this.shb.position.set(this.pos.x, .062, this.pos.z); this.shb.visible = !onBed; p.update(dt);
  }
  end(a, f) { const A = this.act; this.act = null; this.food.visible = false; this.food.scale.setScalar(1); this.tub.visible = false; if (a) { this.pet.play(a, f, 1.3); this.hearts.emit(this.pos.clone().setY(.95 * this.size), 9, { size: .16, speed: 1, up: 2 }); sfx(this.pet.kind); } A?.done?.(); }
  love() { this.hearts.emit(this.pos.clone().setY(.95 * this.size), 5, { size: .15, speed: .8, up: 1.8 }); }
  near(x, y, w, h) { const v = this.pos.clone().setY(.55 * this.size).project(this.camera); return Math.hypot((v.x + 1) / 2 * w - x, (1 - v.y) / 2 * h - y) < 95; }
  floor(x, y, w, h) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x / w * 2 - 1, 1 - y / h * 2), this.camera); const o = new THREE.Vector3(); return r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), o) ? o : null; }
}

export function animal(app, el) {
  const s = app.store; let room, visible = false, partnerHere = false, stroke = 0, lastPet = 0, timer;
  el.innerHTML = `<div class="scene"><div class="sur"><span class="pil" data-nom></span><button class="pil" data-shop>${ic('coeur')}<span class="num" data-c></span></button></div></div><div class="panneau"></div>`;
  const host = $('.scene', el), pan = $('.panneau', el);
  const ACT = [['food', 'os', 'Nourrir'], ['play', 'balle', 'Jouer'], ['bath', 'goutte', 'Laver'], ['sleep', 'lune', 'Dormir'], ['shop', 'sac', 'Garde-robe']];

  function paint() {
    if (!visible) return;
    const q = now(app); $('[data-c]', el).textContent = app.purse;
    const both = () => { room.person(s.me, app.me.look); room.person(s.other, partnerHere && s.partnerOnline ? app.partner?.look : null); };
    if (!q) { adopt(); if (room) both(); return; }
    if (room) { room.setPet(q); both(); const hh = new Date().getHours(); room.nightOut = hh >= 20 || hh < 7 ? 1 : 0; host.style.background = room.col; }
    $('[data-nom]', el).hidden = false; $('[data-nom]', el).textContent = q.name;
    const bar = (k, t) => { const v = Math.round(q[k]); return `<div><div class="barre p ${v < 30 ? 'bas' : v < 60 ? 'moy' : ''}" role="meter" aria-label="${t}" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100"><i style="width:${v}%"></i></div>${t}</div>`; }, st = streak(app);
    const day = iso(), a = s.get('care', day + ':' + s.me), b = s.get('care', day + ':' + s.other), other = app.name(s.other);
    if (!$('.jauges', pan)) { pan.innerHTML = `<div class="row"><div class="grow"><h2 data-t></h2><p class="sm dim" data-s></p></div><div class="c"><b data-lv></b><div class="barre p" style="width:84px;height:9px"><i style="background:var(--rose)"></i></div></div></div><div class="jauges"></div><div class="soins">${ACT.map(([k, i, t]) => `<button data-a="${k}">${ic(i)}<span>${t}</span></button>`).join('')}</div><p class="sm c" data-duo></p>`; }
    put($('[data-t]', pan), esc(q.name)); put($('[data-s]', pan), esc(`${q.stage[1]}, ${age(q)}`)); put($('[data-lv]', pan), `Niveau ${q.level}`); $('.row .barre i', pan).style.width = (q.next ? Math.round(((q.xp || 0) - q.prev) / (q.next - q.prev) * 100) : 100) + '%';
    put($('.jauges', pan), bar('food', 'Faim') + bar('fun', 'Joie') + bar('clean', 'Propreté') + bar('energy', 'Énergie'));
    put($('[data-a=sleep] span', pan), q.sleep ? 'Réveiller' : 'Dormir');
    for (const k of ['food', 'play', 'bath']) $(`[data-a=${k}]`, pan).disabled = !!q.sleep;
    put($('[data-duo]', pan), esc(a && b ? `Soigné à deux aujourd’hui${st > 1 ? `, ${st} jours de suite` : ''}.` : a ? `À ${other} de s’en occuper pour gagner 20 cœurs à deux.` : b ? `${other} a déjà aidé. À ton tour pour gagner 20 cœurs à deux.` : `${st ? st + ' jour' + (st > 1 ? 's' : '') + ' de suite. ' : ''}Occupez-vous en tous les deux chaque jour.`));
  }
  function adopt() {
    $('[data-nom]', el).hidden = true; if (pan._ad) return; pan._ad = true; let kind = 'cat';
    if (room) { room.theme('pastel'); host.style.background = room.col; room.setPet({ kind, stage: [1, '', 1], wear: {}, food: 90, fun: 90, clean: 90, energy: 90 }); room.person(s.me, app.me.look); }
    pan.innerHTML = `<div><h2>Qui rejoint la famille ?</h2><p class="dim">Vous l’élèverez ensemble, chacun de son côté.</p></div><div class="vign">${PETS.map(([k, t]) => `<button data-k="${k}" class="${k === kind ? 'oui' : ''}"><img alt="" src="${petShot(k)}">${t}</button>`).join('')}</div><label class="f"><span>Son prénom</span><input id="pet-nom" maxlength="18" placeholder="Mochi"></label><button class="b full" data-ok>L’adopter ensemble</button>`;
    pan.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.k) { kind = b.dataset.k; $$('[data-k]', pan).forEach((x) => x.classList.toggle('oui', x === b)); room?.setPet({ kind, stage: [1, '', 1], wear: {}, food: 90, fun: 90, clean: 90, energy: 90 }); room?.pet.play('joie', 'joie', 1.2); sfx(kind); }
      if ('ok' in b.dataset) { const n = $('#pet-nom', pan).value.trim() || 'Mochi'; pan.onclick = click; pan._ad = false; pan.innerHTML = ''; s.put('pet', 'main', { kind, name: n, born: iso(), t: s.now(), food: 62, fun: 60, clean: 80, energy: 85, xp: 0, wear: {}, own: [], room: 'pastel', by: s.me }); hearts(30); sfx('gagne'); }
    };
  }
  const result = (r) => { if (r.level) { sfx('gagne'); hearts(24); toast(`${now(app).name} passe au niveau ${r.level} !`); } };
  function click(e) {
    const b = e.target.closest('[data-a]'); if (!b) return; const k = b.dataset.a, q = now(app); if (!q) return;
    if (k === 'shop') return shop();
    if (k === 'sleep') { s.patch('pet', 'main', { ...pick(q), t: s.now(), sleep: !q.sleep }); s.emit('pet', { a: 'x' }); sfx(q.sleep ? 'bien' : 'dodo'); return; }
    if (room?.act) return toast('Un soin à la fois !');
    if (k === 'food' && q.food > 97) return toast(`${q.name} n’a plus faim du tout.`);
    if (k === 'bath' && q.clean > 97) return toast(`${q.name} brille déjà.`);
    if (k === 'play' && q.energy < 14) return toast(`${q.name} a besoin de dormir avant de jouer.`);
    if (k === 'play') return throwBall((Math.random() - .5) * 2.4, .4 + Math.random() * .9);
    const fin = () => result(care(app, k)); buzz(); s.emit('pet', { a: k }); room ? room.do(k, { done: fin }) : fin();
  }
  const pick = (q) => ({ food: q.food, fun: q.fun, clean: q.clean, energy: q.energy });
  function throwBall(x, z) { const q = now(app); if (!room || room.act || q.sleep) return; if (q.energy < 14) return toast(`${q.name} a besoin de dormir avant de jouer.`); x = Math.max(-1.7, Math.min(1.7, x)); z = Math.max(-.9, Math.min(1.4, z)); s.emit('pet', { a: 'ball', x, z }); room.people[s.me]?.play('coucou', 'joie', 1); room.do('ball', { x, z, done: () => result(care(app, 'play')) }); }
  pan.onclick = click;
  function shop() {
    const w = sheet('<h2>Garde-robe et chambre</h2><p class="dim" data-p></p><div class="vign" data-l></div><h3>Chambre</h3><div class="puces" data-r></div>');
    const draw = () => {
      const q = now(app); put($('[data-p]', w.el), `Vous avez <b>${app.purse}</b> cœurs. Gagnez-en en jouant et en prenant soin de ${esc(q.name)}.`);
      put($('[data-l]', w.el), SHOP.map(([k, t, p, slot, c]) => { const own = q.own?.includes(k), on = q.wear?.[slot] === k; return `<button data-i="${k}" class="${on ? 'oui' : ''}"><img alt="" src="${hatShot(k, c)}">${t}<small>${own ? (on ? 'porté' : 'à vous') : `${ic('coeur')}${p}`}</small></button>`; }).join(''));
      put($('[data-r]', w.el), ROOMS.map(([k, t, p]) => { const own = !p || q.own?.includes('r-' + k); return `<button data-ro="${k}" class="${q.room === k ? 'oui' : ''}">${t}${own ? '' : `, ${p} cœurs`}</button>`; }).join(''));
    };
    draw(); w.el.addEventListener('click', (e) => {
      const b = e.target.closest('button'), q = now(app); if (!b) return;
      const buy = (id, p) => { if (!p || q.own?.includes(id)) return q.own || []; if (!app.spend(p)) { toast(`Il manque ${p - app.purse} cœurs.`); sfx('rate'); return null; } sfx('piece'); return [...(q.own || []), id]; };
      if (b.dataset.i) { const [k, , p, slot, c] = SHOP.find((x) => x[0] === b.dataset.i), own = buy(k, p); if (!own) return; const wear = { ...q.wear }; if (wear[slot] === k) delete wear[slot]; else { wear[slot] = k; wear[slot === 'head' ? 'color' : 'color2'] = c || '#ffffff'; } s.patch('pet', 'main', { own, wear }); sfx('pop'); draw(); }
      if (b.dataset.ro) { const [k, , p] = ROOMS.find((x) => x[0] === b.dataset.ro), own = buy('r-' + k, p); if (!own) return; s.patch('pet', 'main', { own, room: k }); draw(); }
      $('[data-c]', el).textContent = app.purse;
    });
  }
  $('[data-shop]', el).onclick = () => now(app) && shop();
  // caresses et lancers
  let down = null; const at = (e) => { const r = host.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width, r.height]; };
  host.onpointerdown = (e) => { if (e.target.closest('button')) return; down = { x: e.clientX, y: e.clientY, m: 0, pet: room?.pet && room.near(...at(e)) }; if (down.pet) host.setPointerCapture(e.pointerId); };
  host.onpointermove = (e) => { if (!down) return; const d = Math.hypot(e.clientX - down.x, e.clientY - down.y); down.x = e.clientX; down.y = e.clientY; down.m += d; if (!down.pet || !room.near(...at(e)) || now(app)?.sleep || !now(app)) return; stroke += d; if (stroke > 110) { stroke = 0; cuddle(); } };
  host.onpointerup = (e) => { if (!down) return; const q = now(app); if (down.m < 9 && q && !q.sleep) { if (down.pet) cuddle(); else { const f = room?.floor(...at(e)); if (f && Math.abs(f.x) < 3 && f.z > -1.8) throwBall(f.x, f.z); } } down = null; };
  host.onpointercancel = () => { down = null; };
  function cuddle() { if (!room || (room.act && room.act.kind !== 'pet')) return; room.do('pet'); room.love(); buzz(8); s.emit('pet', { a: 'pet' }); if (Date.now() - lastPet > 2500) { lastPet = Date.now(); if (Math.random() < .5) sfx(room.pet.kind); result(care(app, 'pet')); } }
  s.on('pet', (m) => { if (!visible || !room?.pet || !m) return; if (m.a === 'pet') { if (!room.act) room.do('pet'); room.love(); } else if (m.a === 'ball' && Number.isFinite(m.x) && Number.isFinite(m.z)) { if (!room.act) { room.people[s.other]?.play('coucou', 'joie', 1); room.do('ball', { x: Math.max(-2, Math.min(2, m.x)), z: Math.max(-1, Math.min(1.5, m.z)) }); } } else if ((m.a === 'food' || m.a === 'bath') && !room.act) room.do(m.a); });
  s.on('ici', (t) => { const b = partnerHere; partnerHere = t === 'animal'; if (visible && b !== partnerHere) { paint(); if (partnerHere) { toast(`${app.name(s.other)} arrive dans la chambre.`); s.emit('ici2', 1); } } else if (visible && partnerHere) s.emit('ici2', 1); });
  s.on('ici2', () => { if (!partnerHere) { partnerHere = true; paint(); } });
  s.watch(['pet', 'care', 'wallet', 'people'], () => { if (visible && pan._ad && now(app)) { pan._ad = false; pan.innerHTML = ''; pan.onclick = click; } paint(); }); s.onOnline(() => { if (!s.partnerOnline) partnerHere = false; paint(); });
  return {
    show() { visible = true; if (!room && stage.init()) room = new Room(app); if (room) stage.show(room, host); paint(); clearInterval(timer); timer = setInterval(paint, 30000); },
    hide() { visible = false; clearInterval(timer); if (room) stage.leave(room); },
  };
}

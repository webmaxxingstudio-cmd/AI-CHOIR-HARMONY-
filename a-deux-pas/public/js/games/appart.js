// « Notre appart » : l'appartement de rêve à décorer et à habiter à deux. Tout est gardé et partagé en direct.
import * as THREE from '../../vendor/three.module.min.js';
import { h, $, $$, ic, esc, toast, sheet, ask, put } from '../ui/dom.js';
import { sfx, buzz } from '../ui/sfx.js';
import { uid } from '../store/base.js';
import { stage, light, pin } from '../three/stage.js';
import { clay, clayOf, rbox, rboxMesh, many, prop, disposeTree } from '../three/models.js';
import { Character } from '../three/character.js';
import { Pet } from '../three/pet.js';
import { Burst, blob } from '../three/fx.js';
import { sticker } from '../three/portraits.js';
import { now as petNow } from '../pet-life.js';
import { MEUBLES as M, RAYONS, TEINTES, meuble, teinter, allumer } from './meubles.js';
import * as P from './plan.js';

const V = THREE.Vector3, W3 = (x, y, z) => new V(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), tourVers = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const PEINTURES = ['#fff6ea', '#ffe9cf', '#ffd3dc', '#ffb0a0', '#f2b89c', '#ffe08a', '#d3efe1', '#94c9a0', '#c6e6f7', '#7fa9d8', '#d9cffa', '#8f7fc4', '#c4c6d4', '#4a4a72'];
const SOLS = ['#fff3e2', '#f0dcc0', '#dcab76', '#c98f5e', '#8a5f45', '#dbe6f2', '#9aa3b8', '#f5b9c6', '#b7dcc0', '#a5cbe8', '#c3b2ee', '#57527c'];
const MOTIFS = { m: [['uni', 'Uni'], ['rayures', 'Rayures'], ['coeurs', 'Cœurs'], ['pois', 'Pois'], ['carreaux', 'Carreaux'], ['briques', 'Briques'], ['lambris', 'Lambris']], s: [['parquet', 'Parquet'], ['planches', 'Planches'], ['carrelage', 'Carrelage'], ['damier', 'Damier'], ['moquette', 'Moquette']] };
const GESTES = [['bisou', 'Bisou', 'bisou'], ['calin', 'Câlin', 'bras'], ['danse', 'Danser', 'son'], ['coucou', 'Coucou', 'sourire'], ['coeur', 'Cœur', 'coeur']];
const SONS = { piano: 'piano', platine: 'vinyle', four: 'cuisine', bbq: 'cuisine', evier: 'eau', lavabo: 'eau', bain: 'eau', douche: 'eau', jacuzzi: 'eau', arcade: 'arcade', cheminee: 'feu' };
const EAU = ['bain', 'douche', 'jacuzzi'];

// ── murs et sols ──
const nuance = (c, k) => { const o = new THREE.Color(c); k > 0 ? o.lerp(new THREE.Color('#ffffff'), k) : o.multiplyScalar(1 + k); return '#' + o.getHexString(); };
const coeurPath = (g, x, y, r) => { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * .1, x - r * .8, y - r * 1.3, x, y - r * .35); g.bezierCurveTo(x + r * .8, y - r * 1.3, x + r * 1.7, y - r * .1, x, y + r); g.fill(); };
function dessin(t, c) {
  const e = document.createElement('canvas'), n = e.width = e.height = 256, g = e.getContext('2d'), k = nuance(c, .45), f = nuance(c, -.09), j = nuance(c, -.2); let al = 7; const rnd = () => (al = (al * 16807) % 2147483647) / 2147483647;
  const box = (x, y, w, q, col, r = 6) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, q, r); g.fill(); };
  g.fillStyle = c; g.fillRect(0, 0, n, n);
  if (t === 'rayures') { g.fillStyle = k; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 32, n); }
  else if (t === 'coeurs') { g.fillStyle = k; for (const [x, y] of [[64, 60], [192, 60], [0, 188], [128, 188], [256, 188]]) coeurPath(g, x, y, 15); }
  else if (t === 'pois') { g.fillStyle = k; for (const [x, y] of [[32, 32], [96, 96], [160, 32], [224, 96], [32, 160], [96, 224], [160, 160], [224, 224]]) { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); } }
  else if (t === 'carreaux') { g.fillStyle = nuance(c, .6); g.fillRect(0, 0, n, n); for (let i = 0; i < 4; i++) for (let l = 0; l < 4; l++) box(i * 64 + 3, l * 64 + 3, 58, 58, rnd() > .75 ? nuance(c, .15) : c); }
  else if (t === 'briques') { g.fillStyle = nuance(c, .5); g.fillRect(0, 0, n, n); for (let l = 0; l < 8; l++) for (let i = -1; i < 3; i++) box(i * 85.33 + (l % 2) * 42.6 + 2, l * 32 + 2, 81, 28, [c, f, nuance(c, .12)][(l * 5 + ((i + 3) % 3) * 2) % 3], 5); }
  else if (t === 'lambris') { for (let i = 0; i < 6; i++) { g.fillStyle = f; g.fillRect(i * 42.67, 0, 4, n); g.fillStyle = k; g.fillRect(i * 42.67 + 4, 0, 3, n); } }
  else if (t === 'parquet' || t === 'planches') { const L = t === 'parquet' ? 8 : 4, q = n / L; for (let l = 0; l < L; l++) { const o = [0, 130, 60, 190][l % 4]; for (const s of [0, 1]) { const x = (o + s * 128) % 256; g.fillStyle = [c, f, nuance(c, .1), nuance(c, -.04)][(l * 3 + s * 2) % 4]; g.fillRect(x, l * q, 128, q); if (x > 128) g.fillRect(x - 256, l * q, 128, q); g.fillStyle = j; g.fillRect(x, l * q, 2, q); } g.fillStyle = j; g.fillRect(0, l * q, n, t === 'parquet' ? 1.5 : 4); } }
  else if (t === 'carrelage') { g.fillStyle = nuance(c, -.1); g.fillRect(0, 0, n, n); for (let i = 0; i < 2; i++) for (let l = 0; l < 2; l++) box(i * 128 + 3, l * 128 + 3, 122, 122, (i + l) % 2 ? nuance(c, .22) : c, 8); }
  else if (t === 'damier') { g.fillStyle = nuance(c, .7); for (let i = 0; i < 4; i++) for (let l = 0; l < 4; l++) if ((i + l) % 2) g.fillRect(i * 64, l * 64, 64, 64); }
  else if (t === 'moquette') { for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? nuance(c, .16) : f; g.fillRect(rnd() * n, rnd() * n, 3, 3); } }
  return e;
}
const mats = new Map(), apercus = new Map();
const matiere = (t, c) => { const k = t + c; if (!mats.has(k)) { const x = new THREE.CanvasTexture(dessin(t, c)); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; x.userData.shared = true; const m = clay('#ffffff', { vertex: false, map: x, rim: 0, roughness: .85 }); m.userData.shared = true; mats.set(k, m); } return mats.get(k); };
const apercu = (t, c) => { const k = t + c; if (!apercus.has(k)) apercus.set(k, dessin(t, c).toDataURL('image/jpeg', .8)); return apercus.get(k); };
const plan = (w, q, k = 1) => { const g = new THREE.PlaneGeometry(w, q), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / k, u.getY(i) * q / k); return g; };

// ── planches de vignettes du catalogue ──
const planches = new Map(), COLS = 5, CASE = 148;
function planche(t) {
  if (planches.has(t)) return planches.get(t);
  const L = Object.keys(M).filter((k) => M[k].t === t), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(22, 1, .1, 60), G = L.map((k) => { const g = meuble(k); allumer(g, .45); g.visible = false; s.add(g); return g; }), b = new THREE.Box3(), o = new V(), z = new V(); light(s, { shadow: false, amb: 2.3, power: 2.3 });
  const u = stage.planche(L.length, COLS, CASE, s, c, (i) => { G.forEach((g, j) => { g.visible = i === j; }); b.setFromObject(G[i]); b.getCenter(o); const r = b.getSize(z).length() / 2, m = M[L[i]].l === 'm', d = W3(m ? .3 : .62, M[L[i]].l === 't' ? 1.1 : m ? .12 : .55, 1).normalize(); c.position.copy(o).addScaledVector(d, r * 1.04 / Math.sin(11 * Math.PI / 180)); c.lookAt(o); });
  disposeTree(s); const r = { L, u, rows: Math.ceil(L.length / COLS) }; if (u) planches.set(t, r); return r;
}

class Appart {
  constructor(ctx) {
    this.ctx = ctx; this.app = ctx.app; this.s = ctx.app.store; this.me = ctx.me; this.ot = ctx.other;
    const sc = this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(26, 1, 1, 140); this.L = light(sc, { size: 8.5, map: 2048, pos: [5, 13, 7], amb: 2.2, power: 2.3, ground: '#ffe2d0' }); this.L.sun.target.position.set(0, 0, 1.4);
    this.objs = new Map(); this.items = new Map(); this.mode = 'deco'; this.rayon = 'salon'; this.focus = null; this.undo = []; this.yaw = stage.h > stage.w ? .42 : .72; this.pitch = stage.h > stage.w ? .92 : .78; this.zoom = 1; this.pan = W3(0, 0, 0); this.tgt = W3(0, 0, 1.4); this.dist = 60; this.nuit = 0; this.t = 0; this.mv = 'm';
    this.batir(); this.ponts = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight('#ffcf8a', 0, 5.5, 1.5); sc.add(l); return l; });
    this.coeurs = new Burst(sc, 'heart', 60); this.bulles = new Burst(sc, 'ball', 60); this.etoiles = new Burst(sc, 'star', 40);
    const bx = new THREE.BoxGeometry(1, 1, 1); this.cadre = new THREE.Group(); this.cadre.add(new THREE.Mesh(bx, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .22, depthWrite: false })), new THREE.LineSegments(new THREE.EdgesGeometry(bx), new THREE.LineBasicMaterial({ color: '#ffffff' }))); this.cadre.visible = false; sc.add(this.cadre);
    this.gens = {}; this.gens[this.me] = this.perso(this.me, -1, 2.75); this.gens[this.me].ici = true;
    this.ray = new THREE.Raycaster(); this.sync(); this.placerMoi(); this.absent(); this.compagnon();
  }
  // ── construction ──
  batir() {
    const sc = this.scene, B = P.BORD, dalle = rboxMesh(B[2] - B[0] + .3, .5, B[3] - B[1] + .3, '#fff3e4', .12); dalle.position.set(0, -.262, (B[1] + B[3]) / 2); sc.add(dalle);
    const sous = rboxMesh(8.6, .5, 9.8, '#e9c9b4', .2); sous.position.set(0, -.68, (B[1] + B[3]) / 2); sous.castShadow = false; sc.add(sous);
    this.nuages = many('cloud_loin', [[-8, -4, -4, 3], [9, -5, 1, 3.6], [-7, -5.5, 8, 3], [6.5, -4.5, 10.5, 2.6], [3, -6, -9, 4], [-12, -3, 2, 2.4], [12, -3.4, -6, 2.8]], null, false); this.nuages.receiveShadow = false; sc.add(this.nuages);
    this.sols = {}; for (const [r, { b }] of Object.entries(P.PIECES)) { const m = new THREE.Mesh(plan(b[2] - b[0], b[3] - b[1], 1.5)); m.rotation.x = -Math.PI / 2; m.position.set((b[0] + b[2]) / 2, r === 'balcon' ? -.008 : 0, (b[1] + b[3]) / 2); m.receiveShadow = true; m.userData.piece = r; sc.add(m); this.sols[r] = m; }
    const trous = (d, f, o) => { const L = []; let x = d; for (const [a, b] of [...o].sort((p, q) => p[0] - q[0])) { if (a > x) L.push([x, a]); x = b; } if (f > x) L.push([x, f]); return L; };
    this.murs = P.MURS.map((m) => {
      const w = { m, haut: new THREE.Group(), bas: new THREE.Group(), k: 0 }; sc.add(w.haut, w.bas); w.haut.visible = false;
      const at = (o, u, y) => { m.a === 'x' ? o.position.set(u, y, m.p) : (o.position.set(m.p, y, u), o.rotation.y = Math.PI / 2); return o; };
      if (m.bas) { const l = m.f - m.d, u = (m.d + m.f) / 2, n = Math.round(l / .25), q = rboxMesh(l + .1, .08, .1, '#fffaf1', .035), z = rboxMesh(l + .1, .07, .09, '#fffaf1', .03); w.bas.add(at(q, u, .64), at(z, u, .05)); const b = many(new THREE.CylinderGeometry(.018, .018, .56, 8), Array.from({ length: n + 1 }, (_, i) => m.a === 'x' ? [m.d + i * l / n, .34, m.p] : [m.p, .34, m.d + i * l / n]), clayOf('#fffaf1', { vertex: false })); w.bas.add(b); return w; }
      const E2 = P.EP * 2, mur = (g, d, f, y0, y1, r = .02) => { const o = rboxMesh(f - d, y1 - y0, E2, '#fffaf1', r); o.castShadow = false; g.add(at(o, (d + f) / 2, (y0 + y1) / 2)); };
      for (const [d, f] of trous(m.d - (m.a === 'x' && m.ext ? P.EP : 0), m.f + (m.a === 'x' && m.ext ? P.EP : 0), m.o)) { mur(w.haut, d, f, 0, P.MUR); mur(w.bas, d, f, 0, .3, .04); for (const g of [w.haut, w.bas]) { const o = rboxMesh(f - d, .1, E2 + .05, '#fffaf1', .015); o.castShadow = false; g.add(at(o, (d + f) / 2, .05)); } }
      for (const [a, b] of m.o) { mur(w.haut, a, b, 1.85, P.MUR); const seuil = rboxMesh(b - a, .02, E2 + .02, '#d9b08a', .008); seuil.castShadow = false; w.bas.add(at(seuil, (a + b) / 2, .002)); const s2 = seuil.clone(); w.haut.add(s2); }
      return w;
    });
    this.faces = {}; for (const r in P.PIECES) { this.faces[r] = []; for (let n = 0; n < 4; n++) { const c = P.cote(r, n); if (!c) continue; const w = this.murs.find((x) => x.m === c.mur); const pan = (g, d, f, y0, y1) => { const G = plan(f - d, y1 - y0), u = G.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) + d, u.getY(i) + y0); const o = new THREE.Mesh(G), e = P.EP + .004; o.receiveShadow = true; c.a === 'x' ? o.position.set((d + f) / 2, (y0 + y1) / 2, c.p - c.nz * e) : o.position.set(c.p - c.nx * e, (y0 + y1) / 2, (d + f) / 2); o.rotation.y = P.angleMur[n]; g.add(o); this.faces[r].push(o); };
      for (const [d, f] of trous(c.d, c.f, c.o)) { pan(w.haut, d, f, .1, P.MUR - .02); pan(w.bas, d, f, .1, .27); } for (const [a, b] of c.o) pan(w.haut, Math.max(a, c.d), Math.min(b, c.f), 1.87, P.MUR - .02); } }
  }
  perso(w, x, z) { const c = new Character(this.ctx.look(w)), o = blob(.42, .26); c.root.rotation.order = 'YXZ'; this.scene.add(c.root, o); const tag = h(`<div class="nomtag j${w}">${esc(this.ctx.name(w))}</div>`); this.ctx.hud.append(tag); return { w, c, o, tag, pos: W3(x, 0, z), a: .5, pose: 'repos', face: 'joie', lit: 0, path: null }; }
  /** où était-on la dernière fois ? */
  placerMoi() { const g = this.gens[this.me], d = this.s.get('appart', 'p-' + this.me), [x, z] = P.libre(this.grille(), clamp(+d?.x || (this.me === 'a' ? -1.6 : -.4), -4.5, 4.5), clamp(+d?.z || 3.2, -3.8, 6.5)); g.pos.set(x, 0, z); }
  absent() {                                                    // l'autre n'est pas là : on le retrouve endormi là où il était
    const d = this.s.get('appart', 'p-' + this.ot); let g = this.gens[this.ot]; if (g?.ici) return; if (!d || !this.app.partner) { if (g) { g.c.dispose(); g.o.removeFromParent(); g.tag.remove(); delete this.gens[this.ot]; } return; }
    g ||= this.gens[this.ot] = this.perso(this.ot, d.x, d.z); g.pos.set(+d.x || 0, +d.y || 0, +d.z || 0); g.a = +d.a || 0; g.lit = d.lit ? 1 : 0; g.pose = d.po === 'assis' || d.lit ? 'assis' : 'dodo'; if (d.lit) g.pose = 'dodo'; g.face = 'dodo'; g.cible = null; g.c.play(g.pose, g.face); this.nommer();
  }
  nommer() { const g = this.gens[this.ot]; if (g) g.tag.textContent = this.ctx.name(this.ot) + (g.ici ? '' : ' dort'); const q = $('.ap-qui', this.ctx.hud); if (q) { const on = g?.ici, ligne = this.s.partnerOnline && this.app.partner; put(q, on ? `<span class="jeton j${this.ot}">${esc(this.ctx.name(this.ot))} est là</span>` : this.app.partner ? `<button class="jeton" data-inv>${ic('envoyer')}<span>${ligne ? 'Inviter' : 'Prévenir'}</span></button>` : ''); } }
  compagnon() { const q = petNow(this.app); if (!q) return; const p = this.pet = { p: new Pet(q.kind), nom: q.name, k: q.stage[2] * .74, t: 2, path: null, o: blob(.3, .22) }; p.p.dress(q.wear); p.p.root.scale.setScalar(p.k); const [x, z] = P.libre(this.grille(), .2, 3.6); p.pos = W3(x, 0, z); this.scene.add(p.p.root, p.o); }
  grille() { if (!this.gr) this.gr = P.grille(M, this.items); return this.gr; }

  // ── ce qui est enregistré ──
  sync() {
    const docs = this.s.all('appart'), it = this.items = new Map(); for (const d of docs) if (M[d.k]) it.set(d.id, d); this.gr = null;
    for (const [id, o] of this.objs) if (!it.has(id)) { this.objs.delete(id); o.g.removeFromParent(); disposeTree(o.g); if (this.sel === id) this.choisir(null); this.quitterMeuble(id); }
    for (const [id, i] of it) {
      let o = this.objs.get(id); const key = JSON.stringify([i.x, i.z, i.y, i.u, i.n, i.r, i.o, i.p]);
      if (!o) { o = { g: meuble(i.k, i.c), id, cur: null, s: this.pret ? 0 : 1 }; o.g.userData.id = id; this.objs.set(id, o); this.scene.add(o.g); if (this.pret && i.by !== this.me) this.scintille = id; }
      else if (o.key !== key) this.quitterMeuble(id);
      if (o.c !== i.c) { o.c = i.c; teinter(o.g, i.c); } o.key = key; if (M[i.k].ph && o.ph !== (i.ph || '')) this.photo(o, i);
    }
    this.poserTout(); for (const r in P.PIECES) { const d = this.s.get('appart', 'r-' + r) || {}, D = P.STYLE[r], ok = (v, t, q) => Array.isArray(v) && MOTIFS[t].some(([k]) => k === v[0]) && /^#[0-9a-f]{6}$/i.test(v[1]) ? v : q; const m = ok(d.m, 'm', D.m), s = ok(d.s, 's', D.s); this.sols[r].material = matiere(...s); for (const f of this.faces[r]) f.material = matiere(...m); }
    const ma = this.s.get('appart', 'maison'); this.soir = !!ma?.soir; this.idees(); this.maj = true;
    if (this.scintille) { const o = this.objs.get(this.scintille); if (o?.to) this.etoiles.emit(W3(o.to[0], o.to[1] + .6, o.to[2]), 10, { size: .16, speed: 1.4 }); this.scintille = null; }
  }
  data(id) { return this.sel === id && this.brouillon ? this.brouillon : this.fant?.id === id ? this.fant.i : this.items.get(id); }
  /** recalcule la place voulue de chaque objet ; les petits suivent leur meuble */
  poserTout() { const I = new Map(this.items); for (const id of [this.sel, this.fant?.id]) if (id && I.has(id)) I.set(id, this.data(id)); let n = 0; for (const [id, o] of this.objs) { const i = I.get(id), p = i && P.pose3(M, I, i); o.to = p; if (p && M[i.k].l === 't') p[1] = .003 + (n++ % 9) * .005; if (p && !o.cur) o.cur = [...p]; } this.vues = null; }
  photo(o, i) {
    o.ph = i.ph || ''; const [w, q, z, y = 0, rx = 0] = M[i.k].ph; if (!o.img) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, q * 2), clay('#ffffff', { vertex: false, rim: 0 })); m.position.set(0, y, z + .004); m.rotation.x = rx; o.g.add(o.img = m); }
    const u = i.ph ? this.s.url(i.ph) : sticker('calin', this.ctx.look('a'), this.ctx.look('b')), id = o.ph;
    Promise.resolve(u).then((src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; })).then((im) => { if (o.ph !== id || !o.g.parent) return; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), k = Math.min(im.width, im.height); g.fillStyle = '#ffe3ea'; g.fillRect(0, 0, 256, 256); g.drawImage(im, (im.width - k) / 2, (im.height - k) / 2, k, k, 0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; o.img.material.map?.dispose(); o.img.material.map = t; o.img.material.needsUpdate = true; }).catch(() => {});
  }
  ecrire(ops, garder = true) {                                 // ops : [[id, fiche ou null], …]
    if (garder) { this.undo.push(ops.map(([id]) => { const o = this.items.get(id); return [id, o ? { ...o } : null]; })); if (this.undo.length > 40) this.undo.shift(); }
    for (const [id, d] of ops) { if (d) { const { id: _, at, ...r } = d; this.s.put('appart', id, r); } else this.s.del('appart', id); } this.panneau();
  }
  annuler() { const u = this.undo.pop(); if (!u) return; sfx('tap'); this.choisir(null); this.ecrire(u, false); }
  ajouter(k) {
    if (this.items.size >= 220) return toast('L’appartement est plein à craquer ! Rangez quelque chose d’abord.'); let r = this.focus || (P.PIECES[M[k].t] ? M[k].t : 'salon'), i;
    if (M[k].l === 'm') { if (!this.focus) this.viser(r); const c = [0, 1, 2, 3].filter((n) => this.haut(r, n)); i = P.place(M, this.items, k, r, c); if (!i && !P.cote(r, 0)) i = null; } else i = P.place(M, this.items, k, r);
    if (!i) { sfx('rate'); return toast(M[k].l === 'm' ? 'Plus de place sur les murs visibles. Tourne la vue ou choisis une autre pièce.' : `Plus assez de place : ${P.PIECES[r].n.toLowerCase()}. Range ou déplace un meuble.`); }
    const id = 'o-' + uid(10); this.ecrire([[id, { ...i, by: this.me, t: this.s.now() }]]); sfx('pop'); buzz(10); this.choisir(id);
  }
  enfants(id) { return [...this.items].filter(([, i]) => i.p === id).map(([k]) => k); }
  ranger(id) { const L = [id, ...this.enfants(id)]; this.choisir(null); this.ecrire(L.map((x) => [x, null])); sfx('pouf'); }
  tourner(id, sens = 1) {
    const i = { ...this.items.get(id) }, d = M[i.k]; if (d.l === 'm') return this.glisserMur(id, sens); for (let n = 1; n < 8; n++) { const pas = d.l === 's' ? 2 : 1; if (d.l === 's' && n > 3) break; const q = { ...i, o: ((i.o || 0) + sens * pas * n + 32) % 8 }; if (!q.p) { const c = P.caler(d, q.o, q.x, q.z); q.x = c.x; q.z = c.z; } if (!P.verifier(M, this.items, id, q)) { this.ecrire([[id, q]]); sfx('tac'); return; } } sfx('rate'); toast('Pas la place de le tourner ici.');
  }
  glisserMur(id, sens) { const i = this.items.get(id), L = [0, 1, 2, 3].map((k) => (i.n + sens * (k + 1) + 8) % 4); for (const n of L) { if (n === i.n || !P.cote(i.r, n)) continue; const q = P.place(M, this.items, i.k, i.r, [n]); if (q) { this.ecrire([[id, { ...i, ...q, y: i.y }]]); sfx('tac'); this.yawTo = [0, -Math.PI / 2, Math.PI, Math.PI / 2][n] + (n % 2 ? .35 : -.35) * -1; if (!this.focus) this.viser(i.r); return; } } sfx('rate'); }
  dupliquer(id) { const i = this.items.get(id), p = P.pose3(M, this.items, i), r = i.r || P.piece(p[0], p[2]), q = P.place(M, this.items, i.k, r, M[i.k].l === 'm' ? [i.n, 0, 3, 1, 2] : undefined); if (!q) return toast('Pas la place pour un deuxième.'); const n = 'o-' + uid(10); if (q.x != null && !q.p && M[i.k].l === 's') { const e = { ...q, o: i.o || 0 }, c = P.caler(M[i.k], e.o, q.x, q.z); e.x = c.x; e.z = c.z; if (!P.verifier(M, this.items, n, e)) Object.assign(q, e); } this.ecrire([[n, { ...q, ...(i.c ? { c: i.c } : {}), ...(i.ph ? { ph: i.ph } : {}), by: this.me, t: this.s.now() }]]); sfx('pop'); this.choisir(n); }
  choisir(id) { if (this.sel !== id) { this.brouillon = null; this.raison = ''; } this.sel = id; this.poserTout(); this.panneau(); }
  idees() {
    if (!this.s.get('appart', 'maison')) return; const I = P.inventaire(M, this.items), fait = this.s.get('appart', 'idees') || {}; this.faites = new Set(P.IDEES.filter(([, , f]) => f(I)).map(([k]) => k)); const neuf = [...this.faites].filter((k) => !fait[k]);
    if (!neuf.length) return; const cadeau = !this.pret; this.s.patch('appart', 'idees', Object.fromEntries(neuf.map((k) => [k, 1]))); if (cadeau || !this.agi) return;
    this.app.earn(neuf.length * 8, P.IDEES.find(([k]) => k === neuf[0])[1].split(' :')[0] + ', idée réussie !'); sfx('gagne'); for (let i = 0; i < 5; i++) this.coeurs.emit(W3(-4 + i * 2, 1, 1), 8, { up: 3 });
  }

  // ── vue ──
  dir() { return [Math.sin(this.yaw), Math.cos(this.yaw)]; }
  haut(r, n) { const c = P.cote(r, n); if (!c) return false; const [x, z] = this.dir(); return c.nx * x + c.nz * z < .2 && (!!c.mur.ext && r !== 'balcon' || this.focus === r); }
  cotes() { const L = []; for (const r in P.PIECES) for (let n = 0; n < 4; n++) if ((!this.focus || r === this.focus || P.cote(r, n)?.mur.ext) && this.haut(r, n)) L.push(P.cote(r, n)); return L; }
  viser(r) { this.focus = r; this.zoom = 1; this.pan.set(0, 0, 0); this.vues = null; this.barre(); $('.ap-pieces [aria-pressed=true]', this.ctx.hud)?.scrollIntoView({ block: 'nearest', inline: 'center' }); if (r && this.mode === 'deco' && this.rayon !== 'deco' && this.rayon !== 'murs') this.rayon = r; this.panneau(); }
  marges() { const b = $('.ap-bas', this.ctx.hud), w = stage.w || 1, q = stage.h || 1; if (!b) return { b: 0, r: 0, t: 0 }; const col = b.offsetWidth < w * .6; return col ? { b: 10, r: this.mode === 'vie' ? 10 : b.offsetWidth + 10, t: 60 } : { b: Math.min(b.offsetHeight + 6, q * .5), r: 0, t: 112 }; }
  resize() { this.marge = null; }
  cadrer(dt) {
    const c = this.camera, w = stage.w || 1, q = stage.h || 1, m = this.marge ||= this.marges(), b = this.focus ? P.PIECES[this.focus].b : P.BORD, hh = this.focus ? 1.5 : 1.1, k = dt ? 1 - Math.exp(-7 * dt) : 1;
    const cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), sp = Math.sin(this.pitch), cp = Math.cos(this.pitch), t = Math.tan(c.fov * Math.PI / 360), ty = t * (q - m.b - m.t) / q, tx = t * (w - m.r - 16) / q; let D = 0;
    for (const x of [b[0], b[2]]) for (const z of [b[1], b[3]]) for (const y of [0, hh]) { const dx = x - cx, dz = z - cz, dy = y - .4, e = dx * cy - dz * sy, f = dx * sy + dz * cy, d = f * cp + dy * sp, u = dy * cp - f * sp; D = Math.max(D, Math.abs(e) / tx + d, Math.abs(u) / ty + d); }
    this.tgt.lerp(W3(cx, .4, cz).add(this.pan), k); this.dist += (D * this.zoom - this.dist) * k; c.position.set(this.tgt.x + sy * cp * this.dist, this.tgt.y + sp * this.dist, this.tgt.z + cy * cp * this.dist); c.lookAt(this.tgt); this.mg ||= { ...m }; for (const a of 'brt') this.mg[a] += (m[a] - this.mg[a]) * k; c.setViewOffset(w, q, this.mg.r / 2, (this.mg.b - this.mg.t) / 2, w, q);
  }
  // ── désigner ──
  viseur(e) { const r = this.ctx.host.getBoundingClientRect(); this.ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, this.camera); return this.ray.ray; }
  auSol(ray, y = 0) { const t = (y - ray.origin.y) / ray.direction.y; return t > 0 ? { t, x: ray.origin.x + ray.direction.x * t, z: ray.origin.z + ray.direction.z * t } : null; }
  toucher(e) {
    const ray = this.viseur(e); const G = [...this.objs.values()].filter((o) => o.g.visible).map((o) => o.g), W = this.murs.filter((w) => w.haut.visible).map((w) => w.haut), H = this.ray.intersectObjects([...G, ...W], true)[0], up = (o) => { while (o && !o.userData.id) o = o.parent; return o?.userData.id; }, id = H && up(H.object);
    let best = null, bd = 14; const r = this.ctx.host.getBoundingClientRect(), v = new V(); for (const [k, o] of this.objs) { if (!o.g.visible || !o.cur || !['p', 'm'].includes(M[this.items.get(k)?.k]?.l)) continue; v.set(o.cur[0], o.cur[1] + (M[this.items.get(k).k].l === 'p' ? .15 : 0), o.cur[2]).project(this.camera); const d = Math.hypot((v.x + 1) / 2 * r.width - e.clientX + r.left, (1 - v.y) / 2 * r.height - e.clientY + r.top); if (d < bd) { bd = d; best = k; } }
    if (id && M[this.items.get(id)?.k]?.l === 'p') return id; if (best && (!id || this.items.get(best).p === id || M[this.items.get(id).k].l === 't')) return best; return id || null;
  }
  gensSous(e) { const ray = this.viseur(e); const s = new THREE.Sphere(); for (const g of [this.gens[this.ot], this.gens[this.me]]) if (g) { s.set(W3(g.pos.x, g.pos.y + .75, g.pos.z), .5); if (ray.intersectsSphere(s)) return g.w; } if (this.pet) { s.set(W3(this.pet.pos.x, .35, this.pet.pos.z), .38); if (ray.intersectsSphere(s)) return 'pet'; } return null; }
  /** où irait l'objet pris sous le doigt */
  candidat(i, e) {
    const d = M[i.k], ray = this.viseur(e);
    if (d.l === 'm') { let b = null, bt = 1e9; for (const c of this.cotes()) { const X = c.a === 'x', o = X ? ray.origin.z : ray.origin.x, v = X ? ray.direction.z : ray.direction.x, t = (c.p - o) / v; if (!(t > 0) || t > bt) continue; const u = (X ? ray.origin.x : ray.origin.z) + (X ? ray.direction.x : ray.direction.z) * t, y = ray.origin.y + ray.direction.y * t; if (u < c.d - .4 || u > c.f + .4 || y < -.6 || y > P.MUR + 1) continue; bt = t; b = [c, u, y]; } if (!b) return i; const [c, u, y] = b, q = (v) => Math.round(v / P.PAS) * P.PAS; return { ...i, r: c.r, n: c.n, u: clamp(q(u), c.d + d.w / 2, c.f - d.w / 2), y: clamp(q(y - this.prise[1]), d.h / 2 + .08, P.MUR - d.h / 2 - .04) }; }
    if (d.l === 'p') { let b = null, bt = 1e9; for (const [k, q] of this.items) { const D = M[q.k]; if (k === i.id || D.top == null || q.p || D.l !== 's') continue; const f = this.auSol(ray, D.top); if (!f || f.t > bt) continue; const l = P.versLocal(P.pose3(M, this.items, q), f.x, f.z); if (Math.abs(l[0]) > D.w / 2 || Math.abs(l[1]) > D.d / 2) continue; bt = f.t; b = [k, q, D, l]; } const { p, ...r } = i; if (b) { const [k, q, D, l] = b, z = (v, m) => clamp(Math.round(v * 16) / 16, -Math.max(0, m), Math.max(0, m)); return { ...r, p: k, x: z(l[0], D.w / 2 - d.w / 2), z: z(l[1], D.d / 2 - d.d / 2), o: (this.wo - (q.o || 0) + 16) % 8 }; } const f = this.auSol(ray); if (!f) return i; const c = P.caler(d, this.wo, f.x, f.z); return { ...r, x: c.x, z: c.z, o: this.wo }; }
    const f = this.auSol(ray); if (!f) return i; const c = P.caler(d, i.o, f.x + this.prise[0], f.z + this.prise[1]); return { ...i, x: c.x, z: c.z };
  }
  prendre(id, e) { const i = this.items.get(id), d = M[i.k], ray = this.viseur(e); this.prise = [0, 0]; this.wo = ((i.p ? this.items.get(i.p)?.o || 0 : 0) + (i.o || 0)) % 8; if (d.l === 's' || d.l === 't') { const f = this.auSol(ray); if (f) this.prise = [i.x - f.x, i.z - f.z]; } this.brouillon = { ...i }; this.tire = true; buzz(8); }
  tirer(e) { const i = this.candidat(this.brouillon, e), k = JSON.stringify(i); if (k === this.bk) return; this.bk = k; this.brouillon = i; this.raison = P.verifier(M, this.items, this.sel, i); this.poserTout(); this.vif = true; this.dire(); }
  lacher() { const i = this.brouillon, id = this.sel; this.tire = false; this.bk = null; this.brouillon = null; if (!i) return; if (this.raison) { sfx('rate'); buzz([20, 30, 20]); this.raison = ''; this.poserTout(); } else if (JSON.stringify({ ...i, id: 0 }) !== JSON.stringify({ ...this.items.get(id), id: 0 })) { this.agi = true; this.ecrire([[id, i]]); sfx('tac'); buzz(12); const o = this.objs.get(id); if (o) o.rebond = 1; } this.vif = true; this.dire(); }

  // ── vivre ──
  aller(g, x, z, fin) { if (g.siege) this.lever(g); g.path = P.chemin(this.grille(), g.pos.x, g.pos.z, x, z).slice(1); g.fin = fin; g.pose = 'marche'; g.face = 'joie'; if (!g.path.length) { g.path = null; g.pose = 'repos'; fin?.(); } }
  lever(g) { g.siege = g.saut = null; g.lit = 0; if (g.pos.y > .001) { const [x, z] = P.libre(this.grille(), g.pos.x, g.pos.z); g.pos.set(x, 0, z); } g.pose = 'repos'; g.face = 'joie'; }
  quitterMeuble(id) { const g = this.gens?.[this.me]; if (g?.siege?.id === id) this.lever(g); }
  utiliser(id) {
    const g = this.gens[this.me], i = this.items.get(id), U = M[i.k].u, p = P.pose3(M, this.items, i), o = this.gens[this.ot]; if (!U || !p) return false;
    const S = U.map((u, n) => { const [x, z] = P.versMonde(p, u[0], u[2]); return { n, u, x, z, pris: o && Math.hypot(o.pos.x - x, o.pos.z - z) < .45 }; }).filter((s) => !s.pris).sort((a, b) => Math.hypot(a.x - g.pos.x, a.z - g.pos.z) - Math.hypot(b.x - g.pos.x, b.z - g.pos.z)); if (!S.length) { toast('La place est prise !'); return true; }
    if (g.siege?.id === id && S.length < 2) return true; const s = (g.siege?.id === id && S.find((q) => q.n !== g.siege.n)) || S[0], u = s.u;
    this.aller(g, s.x, s.z, () => { if (!this.items.has(id)) return; g.siege = { id, n: s.n, k: i.k }; g.saut = { de: g.pos.clone(), a: W3(s.x, p[1] + u[1], s.z), t: 0, y: Math.hypot(s.x - g.pos.x, s.z - g.pos.z) > .3 || u[1] > .1 ? .35 : 0 }; g.va = p[3] + u[3]; g.lit = u[4] === 'lit' ? 1 : 0; g.pose = g.lit ? 'dodo' : u[4]; g.face = u[5]; sfx('saut'); if (SONS[i.k]) this.son(i.k); }); return true;
  }
  son(k, moi = true) { const n = performance.now(); if (n - (this.sonT || 0) < 900) return; this.sonT = n; sfx(SONS[k]); if (moi) this.ctx.net.send('ap', { k: 'son', o: k }); }
  /** le meuble sur lequel quelqu'un est installé */
  lieuDe(o) { for (const [id, i] of this.items) { const U = M[i.k].u, p = U && P.pose3(M, this.items, i); if (p && U.some((u) => { const [x, z] = P.versMonde(p, u[0], u[2]); return Math.hypot(x - o.pos.x, z - o.pos.z) < .3 && Math.abs(p[1] + u[1] - o.pos.y) < .2; })) return id; } return null; }
  toucherVie(e) {
    const w = this.gensSous(e), g = this.gens[this.me]; if (w === 'pet') { const p = this.pet; p.path = null; p.t = 3; p.p.play('caresse', 'amour', 2.4); this.coeurs.emit(p.pos.clone().setY(.8), 7, { up: 1.6, speed: .8, gravity: 1 }); sfx('coeur'); return; } if (w === this.ot) { const l = this.lieuDe(this.gens[w]); if (l && g.siege?.id !== l && M[this.items.get(l).k].u.length > 1) return void this.utiliser(l); return this.geste('calin'); } if (w === this.me) return this.geste('coucou');
    const id = this.toucher(e), i = id && this.items.get(id); if (i && M[i.k].l !== 't') { const o = this.objs.get(id); o.rebond = 1; if (this.utiliser(id)) return; if (M[i.k].lum) { const { off, ...r } = i; sfx('clic'); if (off && SONS[i.k]) this.son(i.k); this.s.put('appart', id, off ? r : { ...r, off: 1 }); return; } if (SONS[i.k]) { this.son(i.k); g.pose = 'danse'; g.face = 'joie'; g.path = null; for (let n = 0; n < 3; n++) this.etoiles.emit(W3(o.cur[0], o.cur[1] + .4, o.cur[2]), 4, { up: 1.5, speed: .6, gravity: .6 }); return; } if (['m', 'p'].includes(M[i.k].l)) { sfx('pop'); return; } }
    const f = this.auSol(this.viseur(e)); if (f && P.piece(f.x, f.z)) { this.aller(g, f.x, f.z); sfx('tap'); const a = this.rond ||= this.scene.add(new THREE.Mesh(new THREE.RingGeometry(.16, .22, 28), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false }))) && this.scene.children.at(-1); a.rotation.x = -Math.PI / 2; const q = g.path?.at(-1) || [f.x, f.z]; a.position.set(q[0], .05, q[1]); a.userData.t = 0; }
  }
  /** la vue suit mon personnage d'une pièce à l'autre */
  suivre() { const g = this.gens[this.me], r = P.piece(g.pos.x, g.pos.z); if (r && r !== this.focus) this.viser(r); }
  geste(k) {
    const g = this.gens[this.me], o = this.gens[this.ot], duo = k === 'bisou' || k === 'calin', joue = () => { g.pose = k; g.face = { bisou: 'bisou', calin: 'joie', danse: 'rire', coucou: 'joie', coeur: 'amour' }[k]; g.stop = this.t + (k === 'danse' ? 6 : 3); sfx({ bisou: 'bisou', calin: 'coeur', danse: 'bien', coucou: 'pop', coeur: 'coeur' }[k]); if (k !== 'coucou' && k !== 'danse') this.coeurs.emit(g.pos.clone().setY(g.pos.y + 1.4), 12, { up: 2.2, speed: 1, gravity: 1.6 }); };
    if (duo && o) { if (o.pos.y > .15 || g.siege && Math.hypot(o.pos.x - g.pos.x, o.pos.z - g.pos.z) < 1.2) { const fin = () => { g.a = g.va = Math.atan2(o.pos.x - g.pos.x, o.pos.z - g.pos.z); joue(); if (o.ici) this.ctx.net.send('ap', { k, assis: 1 }); this.recu(o, k, 1); }; if (g.siege) { sfx('coeur'); this.coeurs.emit(g.pos.clone().setY(g.pos.y + 1.3), 14, { up: 2, speed: 1, gravity: 1.5 }); if (o.ici) this.ctx.net.send('ap', { k, assis: 1 }); return; } return this.aller(g, o.pos.x, o.pos.z, fin); }
      const dx = g.pos.x - o.pos.x, dz = g.pos.z - o.pos.z, l = Math.hypot(dx, dz) || 1; this.aller(g, o.pos.x + dx / l * .74, o.pos.z + dz / l * .74, () => { const a = Math.atan2(o.pos.x - g.pos.x, o.pos.z - g.pos.z); g.a = g.va = a; const d = Math.hypot(o.pos.x - g.pos.x, o.pos.z - g.pos.z); if (d < 1.3 && d > .1) g.pos.set(o.pos.x - Math.sin(a) * .7, 0, o.pos.z - Math.cos(a) * .7); joue(); if (o.ici) this.ctx.net.send('ap', { k, a: a + Math.PI }); else this.recu(o, k, 1); }); return; }
    if (!g.siege || k !== 'danse') { g.path = null; } if (g.siege) this.lever(g); joue(); this.ctx.net.send('ap', { k });
  }
  recu(o, k, doux) { this.coeurs.emit(o.pos.clone().setY(o.pos.y + 1.4), 12, { up: 2.2, speed: 1, gravity: 1.6 }); if (doux && !o.ici) { o.c.face.set('amour'); clearTimeout(this.rv); this.rv = setTimeout(() => { if (!o.ici) o.c.play(o.pose, 'dodo'); }, 2600); } }
  evenement(v) {
    if (!v || typeof v.k !== 'string') return; const g = this.gens[this.me], o = this.gens[this.ot]; if (v.k === 'son') { if (SONS[v.o]) this.son(v.o, false); return; } if (!GESTES.some(([k]) => k === v.k)) return; if (o && v.k !== 'coucou' && v.k !== 'danse') this.coeurs.emit(o.pos.clone().setY(o.pos.y + 1.4), 10, { up: 2, speed: 1, gravity: 1.6 }); sfx(v.k === 'bisou' ? 'bisou' : 'coeur'); buzz(20);
    if ((v.k === 'bisou' || v.k === 'calin') && !g.siege && !v.assis && Number.isFinite(v.a)) { g.path = null; g.a = g.va = v.a; g.pose = v.k; g.face = v.k === 'bisou' ? 'amour' : 'joie'; g.stop = this.t + 3; } else if (g.siege || v.assis) { g.c.face.set('amour'); g.clin = this.t + 2.5; }
  }
  // ── en direct ──
  etat(v) {
    if (!v || !Array.isArray(v.p) || !v.p.slice(0, 4).every(Number.isFinite)) return; this.vu = performance.now(); let g = this.gens[this.ot]; const [x, y, z, a, po, fa, lit] = v.p, pos = W3(clamp(x, -5, 5), clamp(y, 0, 2), clamp(z, -4.2, 7));
    if (!g) g = this.gens[this.ot] = this.perso(this.ot, x, z); if (!g.ici) { g.ici = true; g.pos.copy(pos); g.a = a; this.vif = true; this.nommer(); if (this.pret) { toast(`${this.ctx.name(this.ot)} est dans l’appart !`); sfx('recu'); this.coeurs.emit(pos.clone().setY(1.3), 14); } }
    const m = this.gens[this.me]; if (this.me === 'b' && !m.path && !m.siege && !m.stop && po !== 'marche' && pos.y < .1 && Math.hypot(pos.x - m.pos.x, pos.z - m.pos.z) < .45) { const q = [[.8, 0], [-.8, 0], [0, .8], [0, -.8]].map(([u, w]) => P.libre(this.grille(), pos.x + u, pos.z + w)).find(([u, w]) => Math.hypot(pos.x - u, pos.z - w) > .6); if (q) this.aller(m, ...q); }
    g.cible = pos; g.va = a; g.lit = lit ? 1 : 0; g.pose = String(po); g.face = String(fa); const d = v.d; if (d && typeof d === 'object' && this.items.has(d.id) && M[d.k] && d.k === this.items.get(d.id).k) { this.fant = { id: d.id, i: d, t: this.t + 2 }; this.poserTout(); }
  }
  parti() { const g = this.gens[this.ot]; if (!g?.ici) return; g.ici = false; this.fant = null; toast(`${this.ctx.name(this.ot)} a quitté l’appart.`); setTimeout(() => { if (!this.fini) this.absent(); }, 900); this.nommer(); }
  envoyer() { const n = performance.now(), g = this.gens[this.me]; if (n - (this.env || 0) < 120) return; const r = (v) => Math.round(v * 100) / 100, p = [r(g.pos.x), r(g.pos.y), r(g.pos.z), r(g.a), g.pose, g.face, g.lit], d = this.tire && !this.raison ? { ...this.brouillon, id: this.sel } : null, k = JSON.stringify([p, d]); if (k === this.ek && !this.vif && n - this.env < 1800) return; this.env = n; this.ek = k; this.vif = false; this.ctx.net.state({ p, ...(d ? { d } : {}) }); }

  // ── à chaque image ──
  update(dt) {
    this.t += dt; const om = stage.renderer.shadowMap; om.autoUpdate = false; om.needsUpdate = this.pair = !this.pair;                    // les ombres : une image sur deux suffit
    if (this.yawTo != null) { const d = tourVers(this.yaw, this.yawTo); this.yaw += d * Math.min(1, dt * 6); this.vues = null; if (Math.abs(d) < .01) this.yawTo = null; }
    this.cadrer(dt); this.nuit += ((this.soir ? 1 : 0) - this.nuit) * Math.min(1, dt * 3); const N = this.nuit; this.L.hemi.intensity = 2.2 - 1.45 * N; this.L.hemi.color.set('#ffffff').lerp(new THREE.Color('#a9b2ff'), N); this.L.sun.intensity = 2.3 - 1.75 * N; this.L.sun.color.set('#fff3e0').lerp(new THREE.Color('#a9bcff'), N);
    this.nuages.position.x = Math.sin(this.t * .05) * 1.5; if (this.nk !== (this.soir ? 1 : 0)) { this.nk = this.soir ? 1 : 0; this.ctx.room.el.classList.toggle('ap-soir', this.soir); }
    if (!this.vues) { this.vues = 1; for (const w of this.murs) w.on = !w.m.bas && Object.keys(P.PIECES).some((r) => [0, 1, 2, 3].some((n) => P.cote(r, n)?.mur === w.m && this.haut(r, n))); }
    for (const w of this.murs) if (!w.m.bas) { const c = w.on ? 1 : 0; if (w.k !== c) { w.k = Math.abs(c - w.k) < .02 ? c : w.k + (c - w.k) * Math.min(1, dt * 11); w.haut.visible = w.k > .14; w.haut.scale.y = Math.max(.01, w.k); w.bas.visible = !w.haut.visible; } }
    if (this.fant && this.t > this.fant.t) { this.fant = null; this.poserTout(); }
    const k = 1 - Math.exp(-14 * dt); let L = [];
    for (const [id, o] of this.objs) {
      const i = this.items.get(id), g = o.g; if (!i || !o.to || !o.cur) { g.visible = false; continue; } const d = M[i.k], c = o.cur, q = this.data(id), mur = d.l === 'm' && P.cote(q.r, q.n); for (let n = 0; n < 3; n++) c[n] += (o.to[n] - c[n]) * k; c[3] += tourVers(c[3], o.to[3]) * k; g.visible = !mur || this.murs.find((w) => w.m === mur.mur).k > .8 && this.haut(q.r, q.n);
      if (o.s < 1) o.s = Math.min(1, o.s + dt * 3.6); if (o.rebond > 0) o.rebond = Math.max(0, o.rebond - dt * 2.6); const e = o.s < 1 ? 1 + 2.7 * (o.s - 1) ** 3 + 1.7 * (o.s - 1) ** 2 : 1, r = o.rebond ? Math.sin(o.rebond * 12) * o.rebond * .09 : 0, lev = this.sel === id && this.tire && d.l !== 'm' ? .1 : 0; g.position.set(c[0], c[1] + lev, c[2]); g.rotation.y = c[3]; g.scale.set(e * (1 - r * .6), Math.max(.01, e * (1 + r)), e * (1 - r * .6));
      if (d.lum || g.lampe) { const on = !i.off, v = d.ciel ? .55 - .42 * N : on ? (i.k === 'cheminee' || i.k === 'bougies' ? .8 + Math.sin(this.t * 11 + c[0]) * .12 : .55) + .4 * N : .02; allumer(g, v); if (d.lum && on && g.visible) L.push([o, d]); }
    }
    const T = this.tgt; L.sort((a, b) => Math.hypot(a[0].cur[0] - T.x, a[0].cur[2] - T.z) - Math.hypot(b[0].cur[0] - T.x, b[0].cur[2] - T.z)); this.ponts.forEach((l, n) => { const q = L[n]; if (!q) { l.intensity *= 1 - Math.min(1, dt * 6); return; } const [o, d] = q, [x, z] = P.versMonde(o.cur, d.lum[0], d.lum[2] + .15); l.position.set(x, o.cur[1] + d.lum[1] + .15, z); l.color.set(d.teint || '#ffcf8a'); l.intensity = N * 5; });
    this.cadreSel(); for (const w in this.gens) this.vivre(this.gens[w], dt, w === this.me); this.vivrePet(dt); this.coeurs.update(dt); this.bulles.update(dt); this.etoiles.update(dt);
    if (this.rond) { const u = this.rond.userData; u.t += dt; this.rond.material.opacity = Math.max(0, 1 - u.t * 1.8); this.rond.scale.setScalar(1 + u.t * .7); }
    if (this.gens[this.ot]?.ici && performance.now() - this.vu > 7000) this.parti(); this.envoyer();
  }
  cadreSel() { const o = this.sel && this.objs.get(this.sel), c = this.cadre; c.visible = !!o && o.g.visible && this.mode === 'deco'; if (!c.visible) return; const d = M[this.items.get(this.sel).k]; c.position.copy(o.g.position); c.rotation.y = o.g.rotation.y; c.position.y += d.l === 'm' ? 0 : d.h / 2 + .01; if (d.l === 'm') { c.position.x += Math.sin(c.rotation.y) * d.d / 2; c.position.z += Math.cos(c.rotation.y) * d.d / 2; } c.scale.set(d.w + .05, d.h + .06, d.d + .05); const k = this.raison ? '#ff3b5c' : '#ffffff'; for (const m of c.children) m.material.color.set(k); c.children[0].material.opacity = this.raison ? .42 : .16 + Math.sin(this.t * 5) * .06; }
  vivre(g, dt, moi) {
    if (moi) {
      if (g.saut) { const s = g.saut; s.t = Math.min(1, s.t + dt * 3); g.pos.lerpVectors(s.de, s.a, s.t); g.pos.y += Math.sin(s.t * Math.PI) * s.y; g.a += tourVers(g.a, g.va) * Math.min(1, dt * 14); if (s.t >= 1) { g.pos.copy(s.a); g.saut = null; } }
      else if (g.path?.length) { const [x, z] = g.path[0], dx = x - g.pos.x, dz = z - g.pos.z, l = Math.hypot(dx, dz), v = 2.5 * dt; if (l <= v) { g.pos.set(x, 0, z); g.path.shift(); if (this.mode === 'vie' && this.focus && P.piece(g.pos.x, g.pos.z) !== this.focus) this.suivre(); if (!g.path.length) { g.path = null; g.pose = 'repos'; const f = g.fin; g.fin = null; f?.(); } } else { g.pos.x += dx / l * v; g.pos.z += dz / l * v; g.a += tourVers(g.a, Math.atan2(dx, dz)) * Math.min(1, dt * 12); } }
      else if (g.siege) g.a += tourVers(g.a, g.va) * Math.min(1, dt * 10); else if (g.stop && this.t > g.stop) { g.stop = 0; g.pose = 'repos'; g.face = 'joie'; }
      else if (this.grille()[0] !== undefined && g.pos.y < .1 && !g.stop && this.bouge !== this.gr) { this.bouge = this.gr; const [x, z] = P.libre(this.gr, g.pos.x, g.pos.z); if (Math.hypot(x - g.pos.x, z - g.pos.z) > .3) this.aller(g, x, z); }
      if (g.siege && EAU.includes(g.siege.k) && Math.random() < dt * 9) this.bulles.emit(W3(g.pos.x + (Math.random() - .5) * .9, g.pos.y + .55, g.pos.z + (Math.random() - .5) * .6), 1, { up: .7, speed: .3, gravity: -.2, size: .1, life: 1.5, colors: ['#ffffff', '#d4f1ff'] });
    } else if (g.cible) { const k = 1 - Math.exp(-11 * dt); g.pos.lerp(g.cible, k); g.a += tourVers(g.a, g.va) * k; }
    const c = g.c; if (c.pose !== g.pose || (c.face.base !== g.face && !(g.clin > this.t) && g.ici)) c.play(g.pose, g.face); c.root.position.copy(g.pos); g.lk = (g.lk || 0) + (g.lit - (g.lk || 0)) * Math.min(1, dt * 9); g.reg = (g.reg || 0) + ((g.pose === 'repos' && !g.path ? 1 : 0) - (g.reg || 0)) * Math.min(1, dt * 5); c.root.rotation.set(-Math.PI / 2 * g.lk, g.a + tourVers(g.a, this.yaw) * g.reg * (1 - g.lk), 0); if (g.lk > .6 && !g.co) { g.co = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), clayOf('#ff9db4', { vertex: false })); g.co.position.set(0, .2, .02); g.co.scale.set(.4, .46, .27); g.co.castShadow = g.co.receiveShadow = true; c.root.add(g.co); } if (g.co) { g.co.visible = g.lk > .6; if (g.co.visible && !g.cv) { const l = [...this.items.values()].filter((i) => i.k === 'lit').sort((a, b) => Math.hypot(a.x - g.pos.x, a.z - g.pos.z) - Math.hypot(b.x - g.pos.x, b.z - g.pos.z))[0]; g.co.material = clayOf(l?.c || M.lit.c, { vertex: false }); } g.cv = g.co.visible; } c.update(dt); c.head.rotation.x -= (this.pitch * .52) * (1 - g.lk) * Math.max(0, Math.cos(this.yaw - c.root.rotation.y)); g.o.position.set(g.pos.x, .035, g.pos.z); g.o.visible = g.pos.y < .1; pin(g.tag, g.pos, this.camera, g.lk > .5 ? .75 : 1.62);
  }
  vivrePet(dt) {
    const p = this.pet; if (!p) return; p.t -= dt; if (p.path?.length) { const [x, z] = p.path[0], dx = x - p.pos.x, dz = z - p.pos.z, l = Math.hypot(dx, dz), v = 1.25 * dt; if (l <= v) { p.path.shift(); if (!p.path.length) { p.path = null; p.fin?.(); p.fin = null; } } else { p.pos.x += dx / l * v; p.pos.z += dz / l * v; p.pos.y = 0; p.p.root.rotation.y += tourVers(p.p.root.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 9); } }
    else if (p.t < 0) { const lit = [...this.items.values()].find((i) => i.k === 'panier'), r = Math.random(); if (lit && r < .22) { p.path = P.chemin(this.grille(), p.pos.x, p.pos.z, lit.x, lit.z).slice(1); p.t = 26; p.fin = () => { p.pos.set(lit.x, .1, lit.z); p.p.play('dodo', 'dodo'); }; } else if (r < .5) { p.p.play('assis', 'joie'); p.t = 5; } else { const g = this.gens[this.me], [x, z] = r < .65 ? [g.pos.x, g.pos.z] : [-4 + Math.random() * 8, -3.5 + Math.random() * 9.6]; p.path = P.chemin(this.grille(), p.pos.x, p.pos.z, x, z).slice(1, 9); p.t = 9; p.fin = () => { p.p.play('repos', 'joie'); p.t = 2 + Math.random() * 4; }; } if (p.path) { p.path.length ? p.p.play('marche', 'joie') : (p.path = null); } }
    p.p.root.position.copy(p.pos); p.p.update(dt); p.o.position.set(p.pos.x, .034, p.pos.z);
  }

  // ── boutons ──
  interface() {
    const u = this.ctx.hud; u.classList.add('ap'); this.ctx.room.el.classList.add('avec-ap'); u.insertAdjacentHTML('beforeend', `<div class="ap-gauche"><div class="ap-mode actif" role="group" aria-label="Mode"><button data-m="deco">Décorer</button><button data-m="vie">Vivre</button></div><span class="ap-qui"></span></div><div class="ap-pieces actif"></div><div class="ap-cote"><button class="jeton quit" data-tour aria-label="Tourner la vue">${ic('tourne')}</button><button class="jeton quit" data-soir></button><button class="jeton quit" data-idees aria-label="Nos idées">${ic('idee')}</button><button class="jeton quit" data-annule aria-label="Annuler le dernier changement">${ic('retour')}</button></div><div class="ap-bas actif"></div>`);
    u.addEventListener('click', this.clic = (e) => this.cliquer(e)); this.barre(); this.panneau(); this.nommer(); const c = this.ctx.host, D = new Map(); let depart = null, ecart = 0, tir = false, long = false;
    const inside = (e) => [e.clientX, e.clientY];
    c.addEventListener('pointerdown', (e) => { try { c.setPointerCapture(e.pointerId); } catch {} D.set(e.pointerId, inside(e)); this.yawTo = null; if (D.size === 2) { if (this.tire) this.lacher(); tir = false; depart = null; const [a, b] = [...D.values()]; ecart = Math.hypot(a[0] - b[0], a[1] - b[1]); return; } if (D.size > 2) return; depart = { x: e.clientX, y: e.clientY, bouge: false, pan: e.button === 2 }; tir = false; if (this.mode === 'deco' && !depart.pan) { const id = this.toucher(e); depart.id = id; tir = !!id && (id === this.sel || e.pointerType === 'mouse'); } });
    c.addEventListener('pointermove', (e) => { const o = D.get(e.pointerId); if (!o) return; const n = inside(e); D.set(e.pointerId, n); if (D.size === 2) { const [a, b] = [...D.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ecart) this.zoom = clamp(this.zoom * ecart / l, .3, 1.5); ecart = l; this.glisser((n[0] - o[0]) / 2, (n[1] - o[1]) / 2); return; } if (!depart) return; const dx = n[0] - o[0], dy = n[1] - o[1]; if (!depart.bouge && Math.hypot(n[0] - depart.x, n[1] - depart.y) < 7) { D.set(e.pointerId, o); return; } if (!depart.bouge) { depart.bouge = true; if (tir) { if (this.sel !== depart.id) this.choisir(depart.id); this.prendre(depart.id, { clientX: depart.x, clientY: depart.y }); } } if (tir && this.brouillon) this.tirer(e); else if (depart.pan) this.glisser(dx, dy); else { this.yaw -= dx * .007; this.pitch = clamp(this.pitch + dy * .005, .42, 1.3); this.vues = null; } });
    const fin = (e) => { if (!D.has(e.pointerId)) return; D.delete(e.pointerId); if (this.tire) { e.type === 'pointercancel' ? (this.raison = 'x', this.lacher()) : this.lacher(); } else if (depart && !depart.bouge && e.type === 'pointerup' && !D.size) { if (this.mode === 'vie') this.toucherVie(e); else { const id = depart.id || null; if (id !== this.sel) { sfx(id ? 'tap' : 'pop'); this.choisir(id); if (id) this.objs.get(id).rebond = .7; } } } if (!D.size) { depart = null; tir = false; } };
    c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin); c.addEventListener('contextmenu', (e) => e.preventDefault()); c.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom = clamp(this.zoom * Math.exp(clamp(e.deltaY, -120, 120) * .0016), .3, 1.5); }, { passive: false });
    addEventListener('keydown', this.touche = (e) => { if (/INPUT|TEXTAREA/.test(e.target.tagName) || $('dialog[open]')) return; const s = this.sel; if (e.key === 'Escape' && s) this.choisir(null); else if (s && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); this.ranger(s); } else if (s && e.key.toLowerCase() === 'r') this.tourner(s, e.shiftKey ? -1 : 1); else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); this.annuler(); } else if (s && e.key.startsWith('Arrow')) { e.preventDefault(); this.pousser(s, e.key); } else return; });
    document.addEventListener('visibilitychange', this.cache = () => { if (document.hidden) this.retenir(); });
  }
  pousser(id, k) { const i = this.items.get(id), d = M[i.k], [sx, sz] = this.dir(), q = Math.round(this.yaw / (Math.PI / 2)) * Math.PI / 2, c = Math.round(Math.cos(q)), s = Math.round(Math.sin(q)), [a, b] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; let n; if (d.l === 'm') { const v = { 0: 1, 1: 1, 2: -1, 3: -1 }[i.n]; n = { ...i, u: i.u + a * v * P.PAS, y: clamp(i.y - b * P.PAS, d.h / 2 + .08, P.MUR - d.h / 2 - .04) }; } else if (i.p) { const e = M[this.items.get(i.p).k]; n = { ...i, x: clamp(i.x + a * .0625, -e.w / 2 + d.w / 2, e.w / 2 - d.w / 2), z: clamp(i.z + b * .0625, -e.d / 2 + d.d / 2, e.d / 2 - d.d / 2) }; } else { const p = P.caler(d, i.o, i.x + (a * c + b * s) * P.PAS, i.z + (b * c - a * s) * P.PAS); n = { ...i, x: p.x, z: p.z }; } if (P.verifier(M, this.items, id, n)) return sfx('rate'); this.agi = true; this.ecrire([[id, n]]); sfx('tac'); }
  glisser(dx, dy) { const k = this.dist * Math.tan(this.camera.fov * Math.PI / 360) * 2 / (stage.h || 1), c = Math.cos(this.yaw), s = Math.sin(this.yaw), y = dy / Math.sin(this.pitch); this.pan.x = clamp(this.pan.x - (dx * c + y * s) * k, -5, 5); this.pan.z = clamp(this.pan.z - (y * c - dx * s) * k, -5.5, 5.5); this.tgt.x += -(dx * c + y * s) * k * .4; this.tgt.z += -(y * c - dx * s) * k * .4; }
  barre() {
    const u = this.ctx.hud; $$('[data-m]', u).forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === this.mode)); put($('.ap-pieces', u), [[null, 'Tout'], ...Object.entries(P.PIECES).map(([k, r]) => [k, r.n])].map(([k, n]) => `<button data-p="${k || ''}" aria-pressed="${k === this.focus}">${n}</button>`).join(''));
    const s = $('[data-soir]', u); put(s, ic(this.soir ? 'soleil' : 'lune')); s.setAttribute('aria-label', this.soir ? 'Passer au jour' : 'Passer au soir'); $('[data-annule]', u).hidden = this.mode !== 'deco' || !this.undo.length;
  }
  dire() { const e = $('[data-dire]', this.ctx.hud); if (e) { e.textContent = this.raison || this.conseil || ''; e.classList.toggle('non', !!this.raison); } }
  panneau() {
    const b = $('.ap-bas', this.ctx.hud); if (!b) return; this.barre(); const i = this.sel && this.items.get(this.sel); b.dataset.vue = this.mode === 'vie' ? 'vie' : i ? 'outils' : 'catalogue'; this.ctx.hud.classList.toggle('ap-panneau', this.mode !== 'vie'); let html;
    if (this.mode === 'vie') html = `<div class="ap-gestes">${GESTES.map(([k, n, c]) => `<button data-geste="${k}">${ic(c)}<span>${n}</span></button>`).join('')}</div>`;
    else if (i) { const d = M[i.k], c = i.c || d.c, A = this.objs.get(this.sel)?.g.corps; this.conseil = d.l === 'm' ? 'Glisse-le le long des murs' : d.l === 'p' ? 'Glisse-le sur un meuble ou par terre' : 'Glisse-le où tu veux'; html = `<div class="ap-tete"><b class="t">${esc(d.n)}</b><span class="sm" data-dire>${this.conseil}</span></div><div class="ap-outils"><button data-o="tourner">${ic('tourne')}<span>${d.l === 'm' ? 'Autre mur' : 'Tourner'}</span></button>${d.ph ? `<button data-o="photo">${ic('photo')}<span>Photo</span></button>` : ''}<button data-o="double">${ic('copie')}<span>Doubler</span></button><button data-o="ranger">${ic('poub')}<span>Ranger</span></button><button data-o="ok" class="ok">${ic('ok')}<span>C’est bon</span></button></div>${A ? `<div class="ap-teintes" role="group" aria-label="Couleur">${TEINTES.map((t) => `<button data-t="${t}" style="--c:${t}" aria-label="Couleur ${t}" aria-pressed="${t === c}"></button>`).join('')}</div>` : ''}`; }
    else {
      const T = [...RAYONS, ['murs', 'Murs et sols']], tabs = `<div class="ap-rayons">${T.map(([k, n]) => `<button data-r="${k}" aria-pressed="${k === this.rayon}">${n}</button>`).join('')}</div>`;
      if (this.rayon === 'murs') { const r = this.focus || 'salon', d = this.s.get('appart', 'r-' + r) || {}, v = d[this.mv] || P.STYLE[r][this.mv], C = this.mv === 'm' ? PEINTURES : SOLS; html = `${tabs}<div class="ap-murs"><div class="ap-tete"><b class="t">${P.PIECES[r].n}</b><div class="ap-mode"><button data-mv="m" aria-pressed="${this.mv === 'm'}">Murs</button><button data-mv="s" aria-pressed="${this.mv === 's'}">Sol</button></div></div><div class="ap-motifs">${MOTIFS[this.mv].map(([k, n]) => `<button data-mo="${k}" aria-pressed="${k === v[0]}"><i style="background-image:url(${apercu(k, v[1])})"></i><span>${n}</span></button>`).join('')}</div><div class="ap-teintes" role="group" aria-label="Couleur">${C.map((t) => `<button data-mc="${t}" style="--c:${t}" aria-label="Couleur ${t}" aria-pressed="${t === v[1]}"></button>`).join('')}</div></div>`; }
      else { const { L, u, rows } = planche(this.rayon); html = `${tabs}<div class="ap-cat">${L.map((k, n) => `<button data-k="${k}"><i style="background-image:url(${u});background-size:${COLS * 100}% ${rows * 100}%;background-position:${(n % COLS) / (COLS - 1) * 100}% ${rows > 1 ? Math.floor(n / COLS) / (rows - 1) * 100 : 0}%"></i><span>${esc(M[k].n)}</span></button>`).join('')}</div>`; }
    }
    if (b._h !== html) { const sx = $('.ap-rayons', b)?.scrollLeft, sc = $('.ap-cat', b), pos = sc && this.rk === this.rayon ? [sc.scrollLeft, sc.scrollTop] : null; put(b, html); if (sx != null && $('.ap-rayons', b)) $('.ap-rayons', b).scrollLeft = sx; if (pos && $('.ap-cat', b)) $('.ap-cat', b).scrollTo(...pos); this.rk = this.rayon; $('.ap-rayons [aria-pressed=true]', b)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } this.marge = null; this.dire();
  }
  cliquer(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, s = this.sel; this.agi = true;
    if (d.m) { sfx('tap'); this.mode = d.m; this.sel = null; this.brouillon = null; this.raison = ''; if (d.m === 'vie') { this.pitch = Math.min(this.pitch, .66); if (!this.focus && stage.h > stage.w) this.suivre(); } this.panneau(); if (d.m === 'vie' && !this.dit) { this.dit = 1; toast('Touche le sol pour marcher, un meuble pour l’utiliser.'); } }
    else if ('p' in d) { sfx('tap'); this.choisir(null); this.viser(d.p || null); b.scrollIntoView?.({ block: 'nearest', inline: 'center' }); }
    else if ('tour' in d) { sfx('glisse'); this.yawTo = (Math.round((this.yawTo ?? this.yaw) / (Math.PI / 2) - .5) + 1.5) * Math.PI / 2; }
    else if ('soir' in d) { sfx('clic'); this.s.patch('appart', 'maison', { soir: this.soir ? 0 : 1 }); }
    else if ('idees' in d) this.montrerIdees(); else if ('annule' in d) this.annuler(); else if ('inv' in d) this.inviter();
    else if (d.r) { sfx('tap'); this.rayon = d.r; if (d.r === 'murs' && !this.focus) this.viser('salon'); else if (P.PIECES[d.r] && this.focus && this.focus !== d.r) this.viser(d.r); this.panneau(); }
    else if (d.k) this.ajouter(d.k); else if (d.geste) this.geste(d.geste);
    else if (d.o === 'tourner') this.tourner(s); else if (d.o === 'double') this.dupliquer(s); else if (d.o === 'ranger') this.ranger(s); else if (d.o === 'ok') { sfx('bien'); this.choisir(null); } else if (d.o === 'photo') this.choisirPhoto(s);
    else if (d.t) { sfx('tap'); this.ecrire([[s, { ...this.items.get(s), c: d.t }]]); }
    else if (d.mv) { sfx('tap'); this.mv = d.mv; this.panneau(); }
    else if (d.mo || d.mc) { sfx('tap'); const r = this.focus || 'salon', id = 'r-' + r, o = this.s.get('appart', id) || {}, v = o[this.mv] || P.STYLE[r][this.mv]; this.s.patch('appart', id, { [this.mv]: [d.mo || v[0], d.mc || v[1]] }); }
  }
  inviter() { const n = this.ctx.name(this.ot); if (this.s.partnerOnline) { this.ctx.room.appeler('appart'); toast(`Invitation envoyée à ${n}.`); } else { this.s.add('msgs', { kind: 'jeu', g: 'appart', text: 'Viens voir notre appart, j’ai fait des changements !' }, 'jeu'); toast(`${n} trouvera ton message en arrivant.`); } }
  montrerIdees() { sfx('tap'); const n = P.IDEES.filter(([k]) => this.faites?.has(k)).length; sheet(`<h2>Nos idées</h2><p class="dim">${n} sur ${P.IDEES.length}. Chaque idée réussie rapporte 8 cœurs la première fois.</p><div>${P.IDEES.map(([k, t]) => `<div class="envie ${this.faites?.has(k) ? 'ok' : ''}"><span class="k" style="width:32px;height:32px;border-radius:11px;border:3px solid var(--line);display:grid;place-items:center;color:#fff;flex:none">${this.faites?.has(k) ? ic('ok') : ''}</span><span class="grow">${esc(t)}</span></div>`).join('')}</div>${this.items.size ? '<button class="b n full" data-vider>Vider l’appartement</button>' : ''}`, {}).el.onclick = async (e) => { if (!e.target.closest('[data-vider]')) return; if (await ask('Vider l’appartement ?', 'Tous les meubles seront rangés, pour vous deux. Tu pourras annuler juste après.', 'Vider')) { $('dialog')?.close(); this.choisir(null); this.ecrire([...this.items.keys()].map((id) => [id, null])); sfx('pouf'); } }; }
  choisirPhoto(id) {
    const L = [...this.s.all('photos'), ...this.s.all('msgs').filter((m) => m.kind === 'photo')].sort((a, b) => b.t - a.t).slice(0, 90); if (!L.length) return toast('Ajoutez d’abord des photos dans votre album, onglet Nous.');
    const w = sheet(`<h2>Quelle photo ?</h2><div class="album">${L.map((p, n) => `<button data-n="${n}" aria-label="${esc(p.cap || p.text || 'Photo ' + (n + 1))}"><img alt=""></button>`).join('')}</div>`); L.forEach((p, n) => this.s.url(p.blob).then((u) => { const i = $(`[data-n="${n}"] img`, w.el); if (i) i.src = u; }).catch(() => {}));
    w.el.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (!b || !this.items.has(id)) return; this.ecrire([[id, { ...this.items.get(id), ph: L[b.dataset.n].blob }]]); sfx('bien'); w.close(); });
  }
  // ── début et fin ──
  accueil() {
    const s = this.s, m = s.get('appart', 'maison'), n = esc(this.ctx.name(this.ot)); this.pret = true;
    if (!m) { const v = this.ctx.room.veil(`<h2 style="font-size:28px">Notre appart</h2>${this.ctx.room.faces('joie', 'joie', 'hourra', 'coeur')}<p>Un salon, une cuisine, une chambre, une salle de bain et un balcon, à meubler ensemble. Tout est offert, et tout reste en place${this.app.partner ? `, pour ${n} comme pour toi` : ''}.</p><button class="b full" data-d="1">Déjà un peu meublé</button><button class="b n full" data-d="0">Tout vide, on fait tout</button><button class="lien" data-q>Retour</button>`); v.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if ('q' in b.dataset) return this.ctx.room.bye(); sfx('gagne'); v.remove(); this.pret = false; if (+b.dataset.d && !this.items.size) for (const [id, i] of Object.entries(P.DEPART)) s.put('appart', id, { ...i, by: this.me, t: s.now() }); s.patch('appart', 'maison', { t: s.now() }); queueMicrotask(() => { this.pret = true; }); }; }
    else { const d = s.get('appart', 'p-' + this.me)?.t || 0, L = [...this.items.values()].filter((i) => i.by === this.ot && i.t > d); if (d && L.length) { toast(`${this.ctx.name(this.ot)} a ajouté ${L.length > 1 ? L.length + ' choses' : `« ${M[L[0].k].n} »`} en ton absence.`); setTimeout(() => { if (!this.fini) for (const i of L.slice(0, 8)) { const o = this.objs.get(i.id); if (o?.to) this.etoiles.emit(W3(o.to[0], o.to[1] + .7, o.to[2]), 5, { size: .2, life: 2 }); } }, 1200); } }
  }
  retenir() { const g = this.gens[this.me], r = (v) => Math.round(v * 100) / 100; if (this.s.get('appart', 'maison')) this.s.put('appart', 'p-' + this.me, { x: r(g.pos.x), y: r(g.siege ? g.pos.y : 0), z: r(g.pos.z), a: r(g.a), po: g.siege ? g.pose : 'repos', lit: g.lit, t: this.s.now() }); }
  dispose() { this.fini = true; this.ctx.room.el.classList.remove('avec-ap', 'ap-soir'); stage.renderer.shadowMap.autoUpdate = true; this.retenir(); this.off?.(); this.off2?.(); removeEventListener('keydown', this.touche); document.removeEventListener('visibilitychange', this.cache); this.ctx.hud.removeEventListener('click', this.clic); this.ctx.hud.classList.remove('ap'); this.ctx.room.el.classList.remove('ap-soir'); clearTimeout(this.rv); this.camera.clearViewOffset(); for (const g of Object.values(this.gens)) g.c.dispose(); this.pet?.p.dispose(); disposeTree(this.scene); }
}

export default {
  id: 'appart', titre: 'Notre appart', court: 'Décorez votre appartement de rêve, pièce par pièce', f: '#ff9db4', o: '#b3355a', ciel: '#bfe6ff', libre: true,
  create(ctx) {
    const v = new Appart(ctx); ctx.net.onState((m) => v.etat(m)); ctx.net.on('ap', (m) => v.evenement(m));
    return { view: v, test: v, parti: () => v.parti(), dispose: () => v.dispose(), start() { v.interface(); v.off = ctx.app.store.watch('appart', (ids) => { if (!ids.size) return; if ([...ids].some((k) => !k.startsWith('appart/p-') && k !== 'appart/idees')) { v.sync(); v.panneau(); } if (ids.has('appart/p-' + v.ot)) v.absent(); }); v.off2 = ctx.app.store.onOnline(() => v.nommer()); v.accueil(); } };
  },
};

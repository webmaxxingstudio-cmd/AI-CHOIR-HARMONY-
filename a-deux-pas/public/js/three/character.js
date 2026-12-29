// Les deux amoureux : un corps en pièces souples, animé à la main par poses.
import * as THREE from 'three';
import { part, clay, clayOf } from './models.js';
import { Face } from './faces.js';

export const SKINS = ['#ffe9da', '#ffdcc2', '#f9c9a4', '#e3a878', '#c0845a', '#96613f', '#6e4530'];
export const HAIR_COLORS = ['#2b2130', '#553425', '#8a5230', '#c98a4b', '#f0c871', '#d9602f', '#b9b4c4', '#ff8fb0', '#6d7bff', '#4fc4b0'];
export const CLOTHES = ['#ff5d73', '#ff9b5c', '#ffd04f', '#63c98a', '#3fb8c9', '#4f8dff', '#8d6bff', '#ff9ccb', '#fff6ea', '#3a3f63'];
export const EYES = ['#7a4a2b', '#3f7fd9', '#3f9c62', '#8a6bd0', '#8f8478'];
export const HAIRS = [['court', 'Court'], ['pics', 'En pétard'], ['boucles', 'Bouclé'], ['afro', 'Afro'], ['carre', 'Carré'], ['longs', 'Longs'], ['chignon', 'Chignon'], ['queue', 'Queue de cheval'], ['couettes', 'Couettes'], ['tresses', 'Tresses'], ['', 'Sans']];
export const HATS = [['', 'Rien'], ['bonnet', 'Bonnet'], ['beret', 'Béret'], ['casquette', 'Casquette'], ['chat', 'Oreilles de chat'], ['lapin', 'Oreilles de lapin'], ['grenouille', 'Capuche grenouille'], ['fleurs', 'Couronne de fleurs'], ['couronne', 'Couronne']];

export const DEFAULT_LOOKS = {
  a: { skin: '#ffdcc2', hair: 'carre', hairColor: '#8a5230', top: '#ff5d73', bottom: '#fff6ea', shoes: '#ffd04f', hat: '', hatColor: '#ffd04f', glasses: '', beard: false, lash: true, eyes: '#7a4a2b', heart: true },
  b: { skin: '#f9c9a4', hair: 'court', hairColor: '#2b2130', top: '#4f8dff', bottom: '#3a3f63', shoes: '#fff6ea', hat: '', hatColor: '#ff5d73', glasses: '', beard: false, lash: false, eyes: '#7a4a2b', heart: true },
};

export function randomLook() {
  const r = (a) => a[Math.floor(Math.random() * a.length)];
  return { skin: r(SKINS), hair: r(HAIRS.slice(0, 10))[0], hairColor: r(HAIR_COLORS), top: r(CLOTHES), bottom: r(CLOTHES), shoes: r(CLOTHES), hat: Math.random() < .5 ? r(HATS)[0] : '', hatColor: r(CLOTHES), glasses: Math.random() < .2 ? 'rondes' : '', beard: Math.random() < .12, lash: Math.random() < .5, eyes: r(EYES), heart: Math.random() < .7 };
}

const K = ['y', 'x', 'z', 'rx', 'ry', 'rz', 'hx', 'hy', 'hz', 'lx', 'lz', 'mx', 'mz', 'gx', 'dx', 'gz', 'dz', 'sq', 'bx'];
// y/x/z : déplacement, r* : corps, h* : tête, l* : bras gauche, m* : bras droit, g/d : jambes, sq : écrasement, bx : buste
const S = Math.sin, C = Math.cos;
const POSES = {
  repos: (t) => ({ sq: S(t * 2.2) * .018, hz: S(t * .9) * .05, hy: S(t * .47) * .14, lz: .28 + S(t * 2.2) * .03, mz: .28 + S(t * 2.2) * .03 }),
  marche: (t) => { const p = t * 9; return { y: Math.abs(S(p)) * .05, gx: S(p) * .75, dx: -S(p) * .75, lx: -S(p) * .7, mx: S(p) * .7, lz: .25, mz: .25, rz: S(p) * .05, hz: -S(p) * .05, rx: .06 }; },
  course: (t) => { const p = t * 14; return { y: Math.abs(S(p)) * .10, gx: S(p) * 1.15, dx: -S(p) * 1.15, lx: -S(p) * 1.25, mx: S(p) * 1.25, lz: .35, mz: .35, rz: S(p) * .07, hz: -S(p) * .05, rx: .24, hx: -.16 }; },
  saut: () => ({ gx: -.6, dx: .35, lx: -2.5, mx: -2.5, lz: .45, mz: .45, sq: .08, hx: -.12 }),
  coucou: (t) => ({ sq: S(t * 5) * .015, mx: -2.75, mz: .35 + S(t * 11) * .38, lz: .3, hz: -.12 + S(t * 5.5) * .05, rz: S(t * 5.5) * .04 }),
  hourra: (t) => { const p = t * 9; return { y: Math.abs(S(p)) * .24, lx: -2.7, mx: -2.7, lz: .35 + S(p * 2) * .12, mz: .35 + S(p * 2) * .12, sq: S(p * 2) * .05, gx: -.25, dx: .25, hx: -.1 }; },
  danse: (t) => { const p = t * 6.5; return { x: S(p) * .09, y: Math.abs(C(p)) * .07, rz: S(p) * .16, hz: -S(p) * .22, lx: -1.5 + S(p) * 1.1, mx: -1.5 - S(p) * 1.1, lz: .6, mz: .6, ry: S(p * .5) * .45, gx: S(p) * .3, dx: -S(p) * .3 }; },
  lance: () => ({ mx: -1.5, mz: .1, lz: .5, lx: .4, rx: .25, ry: .35, gx: .4, dx: -.5 }),
  arme: () => ({ mx: -3.4, mz: .35, lz: .3, lx: -1.2, rx: -.18, ry: -.35, gx: -.3, dx: .35 }),
  touche: (t) => ({ rx: -.5, y: .02, lx: -1.6, mx: -1.6, lz: 1, mz: 1, gx: -.7, dx: -.35, hx: -.3, hz: S(t * 18) * .12 }),
  sonne: (t) => ({ hz: S(t * 5) * .25, hx: C(t * 5) * .15, rz: S(t * 5) * .06, lz: .45, mz: .45 }),
  porte: (t) => ({ lx: -1.35, mx: -1.35, lz: -.1, mz: -.1, sq: S(t * 2.2) * .015, rx: -.05 }),
  portemarche: (t) => { const p = t * 10; return { y: Math.abs(S(p)) * .05, gx: S(p) * .75, dx: -S(p) * .75, lx: -1.35, mx: -1.35, lz: -.1, mz: -.1, rz: S(p) * .05 }; },
  calin: (t) => ({ lx: -1.45, mx: -1.45, lz: -.32, mz: -.32, rx: .12, hz: .22, sq: S(t * 2.4) * .02 }),
  bisou: (t) => ({ rx: .2, hx: .02, hz: .14, lx: .35, mx: .35, lz: .35, mz: .35, dx: .5, sq: S(t * 4) * .015 }),
  envoi: (t) => ({ mx: -1.75 + Math.min(1, t * 2) * .5, mz: -.2 + Math.min(1, t * 2) * .55, lz: .3, hz: .1, rx: .05 }),
  dodo: (t) => ({ hx: .28, hz: .26 + S(t * 1.3) * .03, sq: S(t * 1.3) * .035, lz: .12, mz: .12, rx: .06 }),
  assis: (t) => ({ y: -.19, gx: -1.45, dx: -1.45, gz: .18, dz: .18, lz: .3, mz: .3, lx: -.45, mx: -.45, sq: S(t * 2) * .015, hz: S(t * .8) * .06 }),
  luge: (t) => ({ y: -.19, gx: -1.4, dx: -1.4, gz: .12, dz: .12, lx: -1.15, mx: -1.15, lz: .05, mz: .05, rx: .08, sq: S(t * 9) * .012 }),
  triste: (t) => ({ hx: .32, hz: S(t * .9) * .06, rx: .14, lz: .06, mz: .06, sq: -.04 + S(t * 1.6) * .015 }),
  pleure: (t) => ({ hx: .18, rx: .1, lx: -2.35, mx: -2.35, lz: -.35, mz: -.35, sq: S(t * 14) * .02, hz: S(t * 7) * .04 }),
  rire: (t) => ({ rx: -.12 + Math.abs(S(t * 9)) * .2, hx: -.15, lx: -.75, mx: -.75, lz: -.25, mz: -.25, sq: Math.abs(S(t * 9)) * -.06 }),
  pense: (t) => ({ mx: -2.15, mz: -.42, lz: -.35, lx: -.75, hz: .16 + S(t * 1.4) * .04, hx: -.08 }),
  boude: () => ({ lx: -1.15, mx: -1.15, lz: -.62, mz: -.62, hy: .5, hz: -.08, rx: -.05 }),
  coeur: (t) => ({ lx: -2.85, mx: -2.85, lz: -.40, mz: -.40, sq: S(t * 4) * .02, hz: S(t * 2) * .08 }),
  golf: () => ({ lx: -.75, mx: -.75, lz: -.45, mz: -.45, rx: .22, hx: .1, gx: 0, dx: 0 }),
  swing: () => ({ lx: -1.9, mx: -1.9, lz: -.1, mz: -.75, rx: .05, ry: .9 }),
  dessine: (t) => ({ mx: -1.5 + S(t * 7) * .15, mz: .05 + C(t * 6) * .25, lz: .3, hx: .05, hz: .08 }),
  gym: (t) => { const p = t * 5; return { rz: S(p) * .35, lx: -2.9, mx: -2.9, lz: .1, mz: .1 }; },
};

export class Character {
  constructor(look) {
    this.root = new THREE.Group();
    this.g = new THREE.Group(); this.root.add(this.g);
    this.cur = Object.fromEntries(K.map((k) => [k, 0]));
    this.t = Math.random() * 10; this.pose = 'repos'; this.rate = 13; this.face = null;
    this.setLook(look);
  }
  setLook(look) {
    const key = JSON.stringify(look);
    if (key === this.key) return;
    this.key = key;
    this.look = look = { ...DEFAULT_LOOKS.a, ...look };
    const keep = this.face?.base;
    for (const c of [...this.g.children]) this.g.remove(c);
    this.face?.tex.dispose();
    const skin = clayOf(look.skin, { rim: .3, roughness: .62 }), top = clayOf(look.top), bot = clayOf(look.bottom), sh = clayOf(look.shoes), hc = clayOf(look.hairColor, { roughness: .55, rim: .55 });
    const grp = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
    const body = this.body = grp(this.g, 0, .26, 0);
    body.add(part('hips', bot));
    const chest = this.chest = grp(body, 0, .02, 0);
    chest.add(part('torso', top));
    if (look.heart) chest.add(part('badge', clayOf('#ffffff'), false));
    const limb = (x, side) => { const a = grp(chest, x, .335, 0); a.add(part('arm', top), part('hand', skin)); if (side) a.scale.x = -1; return a; };
    this.armR = limb(-.185, true); this.armL = limb(.185, false);        // droite/gauche du personnage vu de face
    this.legL = grp(this.g, .115, .26, 0); this.legR = grp(this.g, -.115, .26, 0);
    for (const l of [this.legL, this.legR]) l.add(part('leg', bot), part('shoe', sh));
    const head = this.head = grp(chest, 0, .42, 0);
    head.add(part('head', skin));
    const f = part('face'); head.add(f);
    this.face = new Face(f, 'human', { iris: look.eyes, lash: look.lash, brow: shade(look.hair ? look.hairColor : '#553425', -.12) });
    if (keep) this.face.set(keep);
    let hair = look.hair;
    if (['bonnet', 'beret', 'casquette', 'grenouille', 'couronne'].includes(look.hat) && (hair === 'pics' || hair === 'court')) hair = 'sous';
    if (hair) {
      const h = part('hair_' + hair, hc); head.add(h);
      if (look.hat === 'grenouille') h.scale.set(.93, .95, .96);
    }
    if (look.beard) head.add(part('barbe', hc));
    if (look.hat) {
      const own = ['grenouille', 'fleurs', 'couronne'].includes(look.hat);
      const h = part('hat_' + look.hat, own ? clayOf('#ffffff') : clayOf(look.hatColor)); head.add(h);
      const wide = hair === 'afro' || hair === 'boucles';
      if (wide && look.hat !== 'grenouille') { h.scale.set(1.13, 1.06, 1.13); h.position.y = hair === 'afro' ? .09 : .02; }
      else if (hair) h.scale.setScalar(1.03);
    }
    if (look.glasses) head.add(glasses(look.glasses));
  }
  mood(name) { this.face.set(name); return this; }
  play(pose, face, dur) {
    if (!POSES[pose]) pose = 'repos';
    if (pose !== this.pose) this.t0 = this.t;
    this.pose = pose;
    if (face) this.face.set(face);
    this.until = dur ? this.t + dur : 0;
    this.back = dur ? this.rest || ['repos', 'calme'] : null;
    return this;
  }
  update(dt, speed = 1) {
    this.t += dt * speed;
    if (this.until && this.t > this.until) { const [p, f] = this.back; this.until = 0; this.play(p, f); }
    const local = ['envoi'].includes(this.pose) ? this.t - (this.t0 || 0) : this.t;
    const p = POSES[this.pose](local), c = this.cur, k = 1 - Math.exp(-this.rate * dt);
    for (const n of K) c[n] += ((p[n] || 0) - c[n]) * k;
    this.apply(); this.face.update(dt);
  }
  snap() { const p = POSES[this.pose](this.t); for (const n of K) this.cur[n] = p[n] || 0; this.apply(); this.face.show(this.face.base); }
  apply() {
    const c = this.cur, sq = 1 + c.sq;
    this.g.position.set(c.x, c.y, c.z); this.g.rotation.set(c.rx * .35, c.ry, c.rz);
    this.g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    this.chest.rotation.set(c.rx * .65 + c.bx, 0, 0);
    this.head.rotation.set(c.hx - c.rx * .4, c.hy, c.hz);
    this.armL.rotation.set(c.lx, 0, c.lz); this.armR.rotation.set(c.mx, 0, -c.mz);
    this.legL.rotation.set(c.gx, 0, c.gz); this.legR.rotation.set(c.dx, 0, -c.dz);
  }
  dispose() { this.face.tex.dispose(); this.root.removeFromParent(); }
}

export function shade(hex, d) { const c = new THREE.Color(hex), h = {}; c.getHSL(h); return '#' + c.setHSL(h.h, h.s, Math.max(.05, Math.min(.95, h.l + d))).getHexString(); }

let ring, bar;
function glasses(kind) {
  const g = new THREE.Group(), m = kind === 'soleil' ? clayOf('#2b2350', { vertex: false, roughness: .25 }) : clayOf('#3a2f4d', { vertex: false, roughness: .35 });
  ring ||= Object.assign(new THREE.TorusGeometry(.098, .012, 8, 28), { userData: { shared: true } });
  bar ||= Object.assign(new THREE.CapsuleGeometry(.011, .10, 4, 8), { userData: { shared: true } });
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(ring, m); r.position.set(s * .158, .365, .425); r.rotation.y = s * .3; g.add(r);
    if (kind === 'soleil') { const d = new THREE.Mesh(sun(), m); d.position.copy(r.position); d.rotation.copy(r.rotation); g.add(d); }
    const b = new THREE.Mesh(bar, m); b.position.set(s * .335, .37, .285); b.rotation.set(Math.PI / 2, 0, s * .42); b.scale.y = 1.9; g.add(b);
  }
  const b = new THREE.Mesh(bar, m); b.position.set(0, .375, .445); b.rotation.z = Math.PI / 2; b.scale.y = .8; g.add(b);
  return g;
}
let sg; const sun = () => sg ||= Object.assign(new THREE.CircleGeometry(.098, 28), { userData: { shared: true } });

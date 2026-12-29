// Le compagnon partagé : chat, shiba, lapin ou bébé dragon.
import * as THREE from '../../vendor/three.module.min.js';
import { part, clayOf } from './models.js';
import { Face } from './faces.js';

export const PETS = [['cat', 'Chaton'], ['shiba', 'Shiba'], ['lapin', 'Lapin'], ['dragon', 'Bébé dragon']];
const IRIS = { cat: '#5fae4a', shiba: '#8a5230', lapin: '#d9527a', dragon: '#c47f1e' };
const S = Math.sin, C = Math.cos;
const ANIMS = {
  repos: (t) => ({ hz: S(t * .8) * .08, hy: S(t * .5) * .2, tail: S(t * 3) * .35, sq: S(t * 2.4) * .02 }),
  marche: (t) => { const p = t * 10; return { y: Math.abs(S(p)) * .04, l: S(p) * .7, tail: S(p) * .3, hz: S(p) * .05 }; },
  course: (t) => { const p = t * 16; return { y: Math.abs(S(p)) * .10, l: S(p) * 1.1, tail: S(p) * .5, rx: S(p) * .1 }; },
  joie: (t) => { const p = t * 9; return { y: Math.abs(S(p)) * .22, sq: S(p * 2) * .07, tail: S(t * 20) * .7, hx: -.15, wing: S(t * 26) * .6 }; },
  mange: (t) => ({ hx: .55 + Math.abs(S(t * 9)) * .14, hd: -.07, tail: S(t * 8) * .4, rx: .08 }),
  dodo: (t) => ({ y: -.15, sq: S(t * 1.4) * .05, hx: .32, hz: .25, hd: -.09, fold: 1, tail: .2 }),
  bain: (t) => ({ hz: S(t * 7) * .16, sq: S(t * 7) * .04, tail: S(t * 9) * .3, hx: -.1 }),
  caresse: (t) => ({ hz: .2 + S(t * 5) * .12, hx: -.18, sq: S(t * 5) * .03, tail: S(t * 7) * .5 }),
  assis: (t) => ({ rx: -.32, y: -.05, hx: .28, sit: 1, tail: S(t * 2.5) * .4, hz: S(t * .8) * .1, sq: S(t * 2.4) * .015 }),
  triste: (t) => ({ hx: .36, hz: S(t) * .05, tail: -.3, y: -.03, sq: -.03, ear: .3 }),
  pirouette: (t) => ({ y: Math.abs(S(t * 6)) * .28, ry: t * 12 % 6.283, tail: S(t * 20) * .6 }),
};
const K = ['y', 'rx', 'ry', 'hx', 'hy', 'hz', 'hd', 'l', 'tail', 'sq', 'fold', 'sit', 'wing'];

export class Pet {
  constructor(kind = 'cat') {
    this.kind = kind; this.root = new THREE.Group(); this.g = new THREE.Group(); this.root.add(this.g);
    const grp = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
    this.body = grp(this.g, 0, .36, 0);
    this.body.add(part(kind + '_body'));
    this.head = grp(this.body, 0, .15, .15);
    this.head.add(part(kind + '_head'));
    const f = part(kind + '_face'); this.head.add(f);
    this.face = new Face(f, 'pet', { iris: IRIS[kind] });
    this.legs = [[.115, .16], [-.115, .16], [.115, -.16], [-.115, -.16]].map(([x, z]) => { const l = grp(this.body, x, -.115, z); l.add(part(kind + '_leg')); return l; });
    this.tail = grp(this.body, 0, .03, -.22); this.tail.add(part(kind + '_tail'));
    if (kind === 'dragon') this.wings = [1, -1].map((s) => { const w = grp(this.body, s * .15, .1, -.05); w.scale.x = s; w.add(part('dragon_wing')); return w; });
    this.wearG = grp(this.head, 0, 0, 0); this.neck = grp(this.body, 0, .1, .1);
    this.cur = Object.fromEntries(K.map((k) => [k, 0])); this.t = Math.random() * 9; this.anim = 'repos';
  }
  /** wear : {head, neck} */
  dress(w = {}) {
    const k = JSON.stringify(w); if (k === this.wk) return; this.wk = k;
    this.wearG.clear(); this.neck.clear();
    if (w.head === 'noeud') { const b = part('bow', clayOf(w.color || '#ff5d73')); b.position.set(.16, .40, .12); b.rotation.set(-.2, .25, -.35); b.scale.setScalar(.62); this.wearG.add(b); }
    else if (w.head) { const h = part('hat_' + w.head, ['fleurs', 'couronne', 'grenouille'].includes(w.head) ? clayOf('#ffffff') : clayOf(w.color || '#ff5d73')); const s = w.head === 'couronne' ? .56 : .55; h.scale.set(s, s * .95, s); h.position.set(0, w.head === 'couronne' ? -.10 : -.065, .05); this.wearG.add(h); }
    if (w.neck === 'echarpe') { const s = part('scarf', clayOf(w.color2 || '#4f8dff')); s.position.set(0, .02, .04); s.rotation.x = .3; s.scale.setScalar(1.08); this.neck.add(s); }
    if (w.neck === 'papillon') { const b = part('bow', clayOf(w.color2 || '#4f8dff')); b.position.set(0, -.06, .20); b.scale.setScalar(.6); this.neck.add(b); }
  }
  play(a, face, dur) {
    if (!ANIMS[a]) a = 'repos';
    this.anim = a; if (face) this.face.set(face);
    this.until = dur ? this.t + dur : 0; this.back = this.rest || ['repos', 'calme'];
    return this;
  }
  update(dt) {
    this.t += dt;
    if (this.until && this.t > this.until) { this.until = 0; this.play(...this.back); }
    const p = ANIMS[this.anim](this.t), c = this.cur, k = 1 - Math.exp(-12 * dt);
    for (const n of K) c[n] += ((p[n] || 0) - c[n]) * (n === 'ry' && this.anim === 'pirouette' ? 1 : k);
    const sq = 1 + c.sq;
    this.g.position.y = c.y; this.g.rotation.set(0, c.ry, 0); this.g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    this.body.rotation.x = c.rx;
    this.head.rotation.set(c.hx, c.hy, c.hz); this.head.position.y = .15 + c.hd; this.head.position.z = .15 - c.hd * .9;
    this.legs.forEach((l, i) => { const s = (i === 0 || i === 3) ? 1 : -1; l.rotation.x = c.l * s - c.fold * 1.35 + (i > 1 ? -c.sit * 1.15 : c.sit * .32); });
    this.tail.rotation.set(0, c.tail, c.tail * .3);
    this.wings?.forEach((w) => { w.rotation.z = (w.scale.x) * (S(this.t * 3) * .12 + c.wing); });
    this.face.update(dt);
  }
  dispose() { this.face.tex.dispose(); this.root.removeFromParent(); }
}

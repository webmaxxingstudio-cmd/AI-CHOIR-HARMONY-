// Images fabriquées avec les personnages du couple : autocollants, portraits, vignettes.
import * as THREE from '../../vendor/three.module.min.js';
import { Character } from './character.js';
import { Pet } from './pet.js';
import { part, clayOf, disposeTree } from './models.js';
import { light, stage } from './stage.js';

const cache = new Map();
const V = THREE.Vector3;
export const STICKERS = [
  ['bisou', 'Bisou'], ['coeur', 'Je t’aime'], ['calin', 'Câlin'], ['manque', 'Tu me manques'], ['coucou', 'Coucou'], ['rire', 'Mdr'], ['hourra', 'Youpi'], ['danse', 'On danse'],
  ['dodo', 'Bonne nuit'], ['pleure', 'Ouin'], ['boude', 'Je boude'], ['pense', 'Je pense à toi'],
];
const FACE = { bisou: 'bisou', coeur: 'amour', calin: 'joie', manque: 'triste', coucou: 'joie', rire: 'rire', hourra: 'joie', danse: 'clin', dodo: 'dodo', pleure: 'pleure', boude: 'fache', pense: 'timide' };
const POSE = { manque: 'triste' };

function studio(build, w, h, { fov = 24, target = [0, .78, 0], dist = 4.5, dir = [0, .12, 1] } = {}) {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(fov, w / h, .1, 50);
  light(s, { shadow: true, size: 2.5, map: 1024 });
  const keep = build(s) || [];
  const t = new V(...target); c.position.copy(t).addScaledVector(new V(...dir).normalize(), dist); c.lookAt(t);
  const u = stage.snap(s, c, w, h);
  keep.forEach((k) => k.dispose()); disposeTree(s);
  return u;
}
const pose = (s, look, p, f, x = 0, ry = 0, z = 0) => { const c = new Character(look); c.play(p, f); c.t = 1.05; c.t0 = 0; c.snap(); c.root.position.set(x, 0, z); c.root.rotation.y = ry; s.add(c.root); return c; };

/** ajoute le contour blanc des vrais autocollants */
function cut(url, size = 300, edge = 7) {
  return new Promise((ok) => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'), m = document.createElement('canvas'); c.width = c.height = m.width = m.height = size;
      const g = c.getContext('2d'), k = m.getContext('2d');
      k.drawImage(im, 0, 0, size, size); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#fff'; k.fillRect(0, 0, size, size);
      for (let a = 0; a < 24; a++) g.drawImage(m, Math.cos(a / 24 * 6.283) * edge, Math.sin(a / 24 * 6.283) * edge);
      g.drawImage(im, 0, 0, size, size); ok(c.toDataURL('image/png'));
    };
    im.onerror = () => ok(url); im.src = url;
  });
}
export function sticker(id, look, look2) {
  const k = 's' + id + JSON.stringify(look) + (id === 'calin' ? JSON.stringify(look2) : '');
  if (!cache.has(k)) {
    const u = studio((s) => {
      const heart = (x, y, z, r, rz = 0) => { const h = part('heart'); h.position.set(x, y, z); h.scale.setScalar(r); h.rotation.z = rz; s.add(h); };
      if (id === 'calin') { heart(0, 1.72, 0, .26); return [pose(s, look, 'calin', 'joie', -.34, 1.05), pose(s, look2 || look, 'calin', 'amour', .34, -1.05)]; }
      const c = pose(s, look, POSE[id] || id, FACE[id] || 'joie', 0, id === 'bisou' ? .35 : id === 'boude' ? -.35 : 0);
      if (id === 'bisou') { heart(.62, 1.0, .35, .22, -.2); heart(.82, 1.35, .2, .14, .2); }
      if (id === 'coeur') heart(0, 1.62, .1, .34); if (id === 'pense') { heart(.62, 1.5, 0, .2); heart(.45, 1.28, .1, .1); } if (id === 'manque') heart(.6, .32, .2, .2, .5);
      return [c];
    }, 300, 300, { target: [0, id === 'coeur' ? .93 : .8, 0], dist: id === 'coeur' ? 5 : 4.6, fov: 25 });
    cache.set(k, cut(u));
  }
  return cache.get(k);
}
export function portrait(look, p = 'repos', f = 'joie', big = false) {
  const k = 'p' + p + f + big + JSON.stringify(look);
  if (!cache.has(k)) cache.set(k, studio((s) => [pose(s, look, p, f)], 260, 260, big ? {} : { target: [0, 1.1, 0], dist: 3.0 }));
  return cache.get(k);
}
export function petShot(kind, wear, f = 'joie', a = 'repos') {
  const k = 'a' + kind + f + a + JSON.stringify(wear || {});
  if (!cache.has(k)) cache.set(k, studio((s) => { const p = new Pet(kind); p.dress(wear); p.play(a, f); for (let i = 0; i < 25; i++) p.update(.05); p.root.rotation.y = .3; s.add(p.root); return [p]; }, 260, 260, { target: [0, kind === 'lapin' ? .62 : .5, 0], dist: 3.1 }));
  return cache.get(k);
}
export function hatShot(name, color) {
  const k = 'h' + name + color;
  if (!cache.has(k)) cache.set(k, studio((s) => { const n = { noeud: 'bow', papillon: 'bow', echarpe: 'scarf' }[name], o = part(n || 'hat_' + name, ['fleurs', 'couronne', 'grenouille'].includes(name) ? clayOf('#ffffff') : clayOf(color)); if (n) o.scale.setScalar(2.4); else o.position.y = -.75; o.rotation.y = .4; s.add(o); }, 200, 200, { target: [0, 0, 0], dist: 4.2, dir: [0, .35, 1] }));
  return cache.get(k);
}
/** image d'une scène quelconque : build(scene) rend une liste à libérer */
export function scenic(key, build, o) { if (!cache.has(key)) cache.set(key, studio(build, 620, 420, o)); return cache.get(key); }
export { pose };

// L'appartement : le plan, les règles de placement, les chemins, l'appartement de départ.
import './navigateur.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const P = await import('../public/js/games/plan.js'), { MEUBLES: M, RAYONS, meuble } = await import('../public/js/games/meubles.js');
const vide = new Map(), depart = () => new Map(Object.entries(P.DEPART));

test('chaque pièce demandée existe, avec ses meubles', () => {
  for (const r of ['salon', 'cuisine', 'chambre', 'bain', 'balcon']) { assert.ok(P.PIECES[r], r); assert.ok(Object.values(M).filter((d) => d.t === r).length >= 8, r); }
  assert.equal(RAYONS.length, 6); assert.ok(Object.values(M).every((d) => RAYONS.some(([k]) => k === d.t)));
});
test('tous les meubles se construisent et tiennent dans leur encombrement', () => {
  for (const k of Object.keys(M)) { const g = meuble(k), d = M[k]; assert.ok(g.children.length, k);
    let w = 0, dd = 0, hh = 0; for (const c of g.children) { const b = c.geometry.boundingBox; assert.ok(Number.isFinite(b.max.x), k); w = Math.max(w, b.max.x, -b.min.x); dd = Math.max(dd, b.max.z, -b.min.z); hh = Math.max(hh, b.max.y); }
    if (k !== 'parasol') assert.ok(w <= d.w / 2 + .09 && (d.l === 'm' || dd <= d.d / 2 + .09), `${k} déborde : ${w.toFixed(2)} pour ${d.w / 2}, ${dd.toFixed(2)} pour ${d.d / 2}`);
    if (d.l !== 'm') assert.ok(Math.abs(hh - d.h) < .22, `${k} hauteur ${hh.toFixed(2)} pour ${d.h}`); }
});
test('chaque meuble trouve une place dans chaque pièce vide où il peut entrer', () => {
  for (const k of Object.keys(M)) { const r = PIECES(M[k].t), i = P.place(M, vide, k, r); assert.ok(i, k); assert.equal(P.verifier(M, vide, '', i), '', k); }
});
const PIECES = (t) => P.PIECES[t] ? t : 'salon';
test('l’appartement de départ respecte les règles', () => {
  const I = depart(); for (const [id, i] of I) assert.equal(P.verifier(M, I, id, i), '', `${id} ${i.k}`);
});
test('on peut aller à pied dans toutes les pièces, vides ou meublées', () => {
  for (const I of [vide, depart()]) { const g = P.grille(M, I); for (const r in P.PIECES) { const b = P.PIECES[r].b, [x, z] = P.libre(g, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2), c = P.chemin(g, -1, 1.2, x, z), e = c.at(-1); assert.ok(Math.hypot(e[0] - x, e[1] - z) < .3, r); for (const p of c) assert.ok(P.piece(...p)); } }
});
test('chaque siège de départ est atteignable', () => {
  const I = depart(), g = P.grille(M, I); for (const [id, i] of I) for (const u of M[i.k].u || []) { const [x, z] = P.versMonde(P.pose3(M, I, i), u[0], u[2]), e = P.chemin(g, -1, 1.2, x, z).at(-1); assert.ok(Math.hypot(e[0] - x, e[1] - z) < 1.6, `${id} ${i.k} à ${Math.hypot(e[0] - x, e[1] - z).toFixed(2)}`); }
});
test('les refus : chevauchement, porte, hors du mur, ouverture', () => {
  const I = new Map([['a', { k: 'canape', x: -3, z: 2, o: 0 }]]);
  assert.ok(P.verifier(M, I, 'b', { k: 'basse', x: -3, z: 2, o: 0 })); assert.equal(P.verifier(M, I, 'a', { k: 'canape', x: -3, z: 2, o: 0 }), '');
  assert.ok(P.verifier(M, I, 'b', { k: 'fauteuil', x: -.75, z: .57, o: 0 })); assert.ok(P.verifier(M, I, 'b', { k: 'cadre', r: 'salon', n: 0, u: -.75, y: 1.4 }));
  assert.ok(P.verifier(M, I, 'b', { k: 'cadre', r: 'balcon', n: 2, u: 0, y: 1.4 })); assert.equal(P.verifier(M, I, 'b', { k: 'tapisr', x: -3, z: 2, o: 0 }), '');
});
test('un petit objet suit le meuble qui le porte', () => {
  const I = new Map([['t', { k: 'tablem', x: 2, z: 2, o: 2 }], ['v', { k: 'vase', p: 't', x: .5, z: .1, o: 0 }]]), p = P.pose3(M, I, I.get('v'));
  assert.ok(Math.abs(p[0] - 2.1) < .001 && Math.abs(p[2] - 1.5) < .001 && p[1] === M.tablem.top); const l = P.versLocal([2, 0, 2, Math.PI / 2], p[0], p[2]); assert.ok(Math.abs(l[0] - .5) < 1e-6 && Math.abs(l[1] - .1) < 1e-6);
});
test('les idées se cochent', () => {
  const I = P.inventaire(M, depart()), ok = P.IDEES.filter(([, , f]) => f(I)).map(([k]) => k); assert.deepEqual(ok, ['film', 'chef', 'repas', 'compagnon']);
  assert.equal(P.IDEES.filter(([, , f]) => f([])).length, 0);
});

import './navigateur.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const D = await import('../public/js/dates.js'), P = await import('../public/js/pet-life.js'), G = await import('../public/js/games/golf.js'), L = await import('../public/js/games/luge.js'), C = await import('../public/js/games/creperie.js'), S = await import('../public/js/games/dessin.js'), { rng } = await import('../public/js/games/outils.js');
const MOTS = (await import('../public/js/data/mots.js')).default, V = await import('../public/js/data/cities.js'), Q = (await import('../public/js/data/questions.js')).default;

test('jours, anniversaires et durées', () => {
  assert.equal(D.days('2026-03-28', '2026-03-30'), 2); assert.equal(D.days('2026-10-24', '2026-10-26'), 2);   // changements d'heure
  assert.deepEqual(D.yearly('2000-02-29', '2027-02-01'), { date: '2027-02-28', dans: 27, ans: 27 });
  assert.deepEqual(D.yearly('2000-02-29', '2028-02-29'), { date: '2028-02-29', dans: 0, ans: 28 });
  assert.equal(D.yearly('1999-01-01', '2026-12-31').dans, 1);
  assert.equal(D.since('2024-02-14', '2026-12-29'), '2 ans et 10 mois'); assert.equal(D.since('2026-12-01', '2026-12-29'), '28 jours'); assert.equal(D.since('2025-12-29', '2026-12-29'), '1 an');
  assert.equal(D.valid('2026-02-30'), false); assert.equal(D.valid('2026-02-28'), true); assert.equal(D.long('2026-01-01'), '1er janvier 2026');
});

const faux = (t0) => {
  const m = new Map(), k = (c, i) => c + '/' + i; let t = t0;
  const s = { me: 'a', other: 'b', now: () => t, get: (c, i) => m.get(k(c, i)), put: (c, i, v) => m.set(k(c, i), v), patch: (c, i, v) => m.set(k(c, i), { ...m.get(k(c, i)), ...v }) };
  return { store: s, purse: 0, earn(n) { this.purse += n; }, avance(h) { t += h * 3600e3; }, tour() { [s.me, s.other] = [s.other, s.me]; } };
};
test('l’animal a des besoins, sans jamais être en danger', () => {
  const a = faux(Date.now()); a.store.put('pet', 'main', { kind: 'cat', name: 'M', born: D.iso(), t: a.store.now(), food: 60, fun: 60, clean: 80, energy: 80, xp: 0 });
  a.avance(24 * 30); const q = P.now(a); for (const k of ['food', 'fun', 'clean', 'energy']) assert.ok(q[k] >= 6 && q[k] <= 100);
  P.care(a, 'food'); assert.ok(P.now(a).food >= 39); assert.equal(P.streak(a), 0); const p = a.purse;
  a.tour(); assert.equal(P.care(a, 'bath').combo, true); assert.equal(a.purse, p + 20); assert.equal(P.streak(a), 1);
  let lv = 0; for (let i = 0; i < 6; i++) lv = P.care(a, 'play').level || lv; assert.equal(lv, 2);
});

test('les six trous de minigolf sont faisables', () => {
  assert.equal(G.HOLES.length, 6);
  for (const H of G.HOLES) {
    let x = H.dep[0], z = H.dep[1], n = 0, t = 0, fini = false;
    while (!fini && n < 7) {
      const b = G.think(H, x, z, t); n++; const o = { x, z, y: 0, vy: 0, vx: Math.cos(b.a) * b.p * 13, vz: Math.sin(b.a) * b.p * 13 };
      let e = null; for (let i = 0; i < 1500 && e !== 'trou' && e !== 'plouf'; i++) { e = G.step(H, o, 1 / 100, t); t += .01; if (o.y <= 0 && o.vx ** 2 + o.vz ** 2 < .0025) break; }
      if (e === 'trou') fini = true; else if (e !== 'plouf') { x = o.x; z = o.z; } assert.ok(Number.isFinite(x + z));
    }
    assert.ok(fini, `${H.nom} terminé`); assert.ok(n <= H.par + 2, `${H.nom} en ${n} coups`);
  }
});

test('la piste de luge est la même pour les deux et toujours franchissable', () => {
  for (let s = 1; s < 60; s++) {
    const a = L.track(s), b = L.track(s); assert.equal(JSON.stringify(a), JSON.stringify(b)); assert.equal(a.x?.(300), b.x?.(300));
    const obs = (a.th || a.things || Object.values(a).find(Array.isArray)).filter((o) => o.k === 'obs');
    for (const o of obs) { const l = obs.filter((q) => Math.abs(q.s - o.s) < 2.2).map((q) => q.u).sort((x, y) => x - y), bords = [-4.6, ...l, 4.6]; assert.ok(Math.max(...bords.slice(1).map((v, i) => v - bords[i])) > 2, `passage à ${o.s}, piste ${s}`); }
  }
});

test('la crêperie se joue à deux du début à la fin', () => {
  for (let g = 1; g <= 20; g++) {
    const K = new C.Kitchen(g % 2 ? 'feu' : 'salle', rng(g)), role = { a: g % 2 ? 'feu' : 'salle', b: g % 2 ? 'salle' : 'feu' }, att = { a: 2, b: 2.4 };
    for (let t = 0; t < 150; t += .05) { K.tick(.05); for (const w of ['a', 'b']) if ((att[w] -= .05) <= 0) { const id = K.think(w, role[w]); if (id) K.act(w, id); att[w] = 1.15; } }
    assert.ok(K.s.n >= 7, `partie ${g} : ${K.s.n} crêpes`); assert.ok(K.s.sc >= C.goal[1]);
    assert.equal(K.act('a', 'bpoub'), false, 'on ne touche pas aux postes de l’autre'); assert.equal(K.act('a', 'n’importe quoi'), false);
  }
});

test('deviner un dessin : articles, accents et pluriels acceptés', () => {
  assert.ok(S.good('Le Vélo', 'vélo')); assert.ok(S.good('velos', 'vélo')); assert.ok(S.good('ETOILE', 'étoile')); assert.ok(!S.good('', 'chat')); assert.ok(!S.good('chien', 'chat')); assert.ok(S.close('chta', 'chat') || S.close('cha', 'chat'));
  for (const m of MOTS) assert.ok(S.good(m, m), m); assert.equal(new Set(MOTS).size, MOTS.length); for (const a of MOTS) for (const b of MOTS) if (a !== b) assert.ok(!S.good(a, b), a + ' / ' + b);
});

test('villes et questions', () => {
  for (const z of V.tz) assert.doesNotThrow(() => new Intl.DateTimeFormat('fr', { timeZone: z }));
  const q = Array.isArray(Q) ? Q : Q.trim().split('\n'); assert.equal(new Set(q).size, q.length); assert.ok(q.length >= 60, String(q.length)); assert.notEqual(q.length % 37, 0);
});

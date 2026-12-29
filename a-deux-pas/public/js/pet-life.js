// La vie du compagnon : ses besoins baissent doucement avec le temps, sans jamais le mettre en danger.
import { iso, plus, days } from './dates.js';

const FALL = { food: 3.2, fun: 3, clean: 1.6, energy: 2.6 };         // points perdus par heure
export const LEVELS = [0, 40, 110, 220, 380, 600, 900, 1300, 1800, 2500];
export const STAGES = [[1, 'Bébé', .82], [3, 'Petit', .95], [5, 'Ado', 1.08], [8, 'Grand', 1.2]];
export const SHOP = [
  ['noeud', 'Nœud', 30, 'head', '#ff5d73'], ['papillon', 'Nœud papillon', 40, 'neck', '#4f8dff'], ['echarpe', 'Écharpe', 60, 'neck', '#ff9b5c'], ['bonnet', 'Bonnet', 80, 'head', '#4f8dff'], ['beret', 'Béret', 100, 'head', '#ff5d73'],
  ['casquette', 'Casquette', 100, 'head', '#63c98a'], ['fleurs', 'Fleurs', 150, 'head', ''], ['grenouille', 'Grenouille', 220, 'head', ''], ['couronne', 'Couronne', 350, 'head', ''],
];
export const ROOMS = [['pastel', 'Pastel', 0], ['foret', 'Forêt', 120], ['nuit', 'Étoiles', 180], ['plage', 'Plage', 240]];
export const CARE = { food: ['Miam !', 34], bath: ['Tout propre !', 60], play: ['Encore !', 22], pet: ['Ronron…', 5] };

export function now(app) {
  const p = app.store.get('pet', 'main'); if (!p) return null;
  const h = Math.max(0, (app.store.now() - (p.t || 0)) / 3600e3), q = { ...p }, k = p.sleep ? .45 : 1;
  for (const s in FALL) q[s] = Math.max(6, (p[s] ?? 80) - FALL[s] * h * k);
  if (p.sleep) q.energy = Math.min(100, (p.energy ?? 60) + h * 14);
  if (p.sleep && q.energy >= 100 && h > 9) q.rested = true;
  let l = LEVELS.findIndex((x) => (p.xp || 0) < x); if (l < 0) l = LEVELS.length;
  q.level = l; q.next = LEVELS[l] ?? null; q.prev = LEVELS[l - 1] || 0;
  q.stage = [...STAGES].reverse().find((x) => l >= x[0]) || STAGES[0];
  return q;
}
export function mood(q) {
  if (q.sleep) return ['dodo', 'dodo'];
  const m = Math.min(q.food, q.fun, q.clean, q.energy);
  return m < 22 ? ['triste', 'triste'] : q.energy < 35 ? ['assis', 'timide'] : m > 65 ? ['repos', 'joie'] : ['repos', 'calme'];
}
export function petStatus(app) {
  const q = now(app); if (!q) return { phrase: 'Adoptez un compagnon à deux' };
  const n = q.name;
  if (q.sleep) return { phrase: `${n} dort à poings fermés` };
  const w = [['food', `${n} a un petit creux`], ['fun', `${n} s’ennuie un peu`], ['clean', `${n} a besoin d’un bain`], ['energy', `${n} bâille…`]].sort((a, b) => q[a[0]] - q[b[0]])[0];
  return { phrase: q[w[0]] < 45 ? w[1] : `${n} va très bien` };
}
export function streak(app) {
  const s = app.store, both = (d) => s.get('care', d + ':a') && s.get('care', d + ':b');
  let d = iso(), n = 0; if (!both(d)) d = plus(d, -1);
  while (both(d)) { n++; d = plus(d, -1); }
  return n;
}
/** applique un soin ; rend ce qu'il s'est passé */
export function care(app, kind) {
  const s = app.store, q = now(app); if (!q) return {};
  const up = { food: { food: 34, energy: 3 }, bath: { clean: 60, fun: 4 }, play: { fun: 22, energy: -5, food: -2 }, pet: { fun: 5 } }[kind];
  const v = {}; for (const k in FALL) v[k] = Math.round(Math.max(0, Math.min(100, q[k] + (up[k] || 0))) * 10) / 10;
  const day = iso(), id = `${day}:${s.me}`, c = s.get('care', id), n = (c?.[kind] || 0) + 1, xp = n <= 6 ? { food: 8, bath: 10, play: 7, pet: 2 }[kind] : 0, lv = q.level;
  s.patch('pet', 'main', { ...v, t: s.now(), xp: (q.xp || 0) + xp });
  s.patch('care', id, { [kind]: n, day });
  let combo = false;
  if (!c && s.get('care', `${day}:${s.other}`)) { combo = true; app.earn(20, `Vous avez pris soin de ${q.name} tous les deux aujourd’hui.`); }
  else if (n <= 3 && kind !== 'pet') app.earn(3);
  const l2 = now(app).level;
  return { combo, level: l2 > lv ? l2 : 0 };
}
export const age = (q) => { const d = Math.max(0, days(q.born, iso())); return d === 0 ? 'avec vous depuis aujourd’hui' : `avec vous depuis ${d} jour${d > 1 ? 's' : ''}`; };

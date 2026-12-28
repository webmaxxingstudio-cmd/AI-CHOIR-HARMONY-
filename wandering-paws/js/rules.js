// Règles du jeu en fonctions pures : testables sans image. Elles bornent et réparent tout ce qu'elles reçoivent.
import { ITEMS, FURN } from './items.js';
import { RECIPES, QUESTS, UPGRADES, SPECIES45 } from './data/life.js';
import { RESIDENTS } from './data/people.js';
import { clamp, hashStr, hash2 } from './util.js';
export const DAY = 1200; // secondes : 14 minutes de jour, 6 de nuit
export const NEEDS = ['sante', 'energie', 'faim', 'soif', 'chaleur'];
export const RHYTHM = { doux: .5, cosy: 1, sauvage: 1.5 };
export const HEARTS = [30, 80, 150, 250, 380];
const REG = ['prairies', 'desert', 'neige', 'tropiques'], SP = ['renard', 'lapin', 'loutre', 'herisson', 'castor', 'biche'], PAINT = ['turquoise', 'terre', 'lac', 'beurre', 'eglantine', 'crepuscule', 'fanal'];
export const info = id => ITEMS[id] || (FURN[id] && { name: FURN[id].name, val: FURN[id].val, cat: 'meuble' });
export function newState(o = {}) {
  return sanitize({ v: 1, name: o.name || 'Voyageur', species: o.species, coat: o.coat, region: 'prairies', hour: 8.4, day: 1, pips: 60, needs: { sante: 100, energie: 90, faim: 82, soif: 84, chaleur: 90 }, bag: { branche: 2, eau: 2, tartine: 2 }, furn: [{ id: 'litcamp', x: 1, z: 17, r: 0 }, { id: 'rechaud', x: 12, z: 9, r: 1 }, { id: 'tapis', x: 5, z: 11, r: 0 }] });
}
const num = (v, a, b, d) => Number.isFinite(v) ? clamp(v, a, b) : d;
export function sanitize(s) { // répare et borne chaque champ à la lecture
  s = s && typeof s === 'object' ? s : {}; const o = { v: 1 }; o.name = String(s.name || 'Voyageur').replace(/[<>&"]/g, '').slice(0, 14) || 'Voyageur'; o.species = SP.includes(s.species) ? s.species : 'renard'; o.coat = num(s.coat, 0, 5, 0) | 0; o.region = REG.includes(s.region) ? s.region : 'prairies'; o.hour = num(s.hour, 0, 23.999, 8.4); o.day = num(s.day, 1, 99999, 1) | 0; o.pips = num(s.pips, 0, 999999, 60) | 0;
  o.needs = {}; for (const n of NEEDS) o.needs[n] = num(s.needs?.[n], 0, 100, 80); o.bag = {}; for (const k in s.bag || {}) if (info(k)) { const n = num(s.bag[k], 0, 999, 0) | 0; if (n > 0) o.bag[k] = n; }
  o.held = info(s.held) && o.bag[s.held] ? s.held : null; o.wear = typeof s.wear === 'string' && ITEMS[s.wear]?.wear && o.bag[s.wear] ? s.wear : null; o.rhythm = RHYTHM[s.rhythm] ? s.rhythm : 'cosy'; o.calmNights = !!s.calmNights; o.quests = {}; for (const q of QUESTS) { const e = s.quests?.[q.id]; if (e) o.quests[q.id] = { step: num(e.step, 0, q.steps.length, 0) | 0, n: num(e.n, 0, 99, 0) | 0, done: !!e.done }; }
  o.track = QUESTS.some(q => q.id === s.track) ? s.track : 'c1'; o.friends = {}; o.giftDay = {}; o.met = {}; for (const r of RESIDENTS) { if (s.friends?.[r.id]) o.friends[r.id] = num(s.friends[r.id], 0, 999, 0); if (s.giftDay?.[r.id]) o.giftDay[r.id] = num(s.giftDay[r.id], 0, 99999, 0); if (s.met?.[r.id]) o.met[r.id] = 1; }
  o.sold = {}; for (const k in s.sold || {}) if (info(k)) o.sold[k] = num(s.sold[k], 0, 999, 0) | 0; o.lueurs = {}; o.veil = {}; o.discover = {}; for (const r of REG) { o.lueurs[r] = Array.isArray(s.lueurs?.[r]) ? [...new Set(s.lueurs[r].filter(i => Number.isInteger(i) && i >= 0 && i < 11))] : []; if (s.veil?.[r]) o.veil[r] = 1; o.discover[r] = Array.isArray(s.discover?.[r]) ? s.discover[r].filter(x => typeof x === 'string').slice(0, 30) : []; } if (s.veil?.fanal) o.veil.fanal = 1;
  o.up = {}; for (const u in UPGRADES) if (s.up?.[u]) o.up[u] = 1; o.paints = ['turquoise', ...PAINT.slice(1).filter(p => s.paints?.includes?.(p))]; o.paint = o.paints.includes(s.paint) ? s.paint : 'turquoise'; o.fuel = num(s.fuel, 0, 100, 100); o.furn = []; for (const f of Array.isArray(s.furn) ? s.furn : []) if (FURN[f?.id] && o.furn.length < 60) { const g = { id: f.id, x: num(f.x, 0, 15, 0) | 0, z: num(f.z, 0, 27, 0) | 0, r: num(f.r, 0, 3, 0) | 0 }; if (canPlace(o.furn, g)) o.furn.push(g); }
  o.species45 = {}; for (const e of SPECIES45) if (s.species45?.[e.id]) o.species45[e.id] = num(s.species45[e.id], 1, 999, 1) | 0; o.photos = Array.isArray(s.photos) ? s.photos.filter(p => typeof p?.img === 'string' && p.img.startsWith('data:image/') && p.img.length < 90000).slice(-24).map(p => ({ img: p.img, t: String(p.t || '').slice(0, 60) })) : []; o.pos = Array.isArray(s.pos) && s.pos.length === 2 && s.pos.every(Number.isFinite) ? s.pos.map((v, i) => clamp(v, i ? -531 : -626, i ? 531 : 626)) : null; o.van = Array.isArray(s.van) && s.van.length === 3 && s.van.every(Number.isFinite) ? s.van : null; o.best = {}; for (const k of ['ski', 'surf']) if (Number.isFinite(s.best?.[k])) o.best[k] = s.best[k]; o.picked = {}; o.vasques = !!s.vasques; o.chests = Array.isArray(s.chests) ? s.chests.filter(Number.isInteger).slice(0, 3) : []; return o;
}
// ---------- sac ----------
export const capacity = s => 24 + (s.up.galerie ? 12 : 0) + s.furn.reduce((a, f) => a + (FURN[f.id].does === 'rangement' ? FURN[f.id].n : 0), 0);
export const slotsUsed = bag => Object.values(bag).reduce((a, n) => a + Math.ceil(n / 20), 0);
export function canAdd(s, id, n = 1) { const cur = s.bag[id] || 0; return slotsUsed(s.bag) - Math.ceil(cur / 20) + Math.ceil((cur + n) / 20) <= capacity(s); }
export function add(s, id, n = 1) { if (!info(id) || n <= 0 || !canAdd(s, id, n)) return false; s.bag[id] = (s.bag[id] || 0) + n; return true; }
export function take(s, id, n = 1) { if ((s.bag[id] || 0) < n || n <= 0) return false; s.bag[id] -= n; if (!s.bag[id]) { delete s.bag[id]; if (s.held === id) s.held = null; if (s.wear === id) s.wear = null; } return true; }
export const has = (s, need) => Object.entries(need).every(([k, n]) => (s.bag[k] || 0) >= n);
// ---------- besoins ----------
export function tick(s, dt, c = {}) { // c : running, moving, region, indoors, warm, wet, night, high, asleep
  const k = dt * RHYTHM[s.rhythm], n = s.needs; n.faim -= .072 * k; n.soif -= (s.region === 'desert' ? .14 : .1) * k; if (c.running) n.energie -= .19 * k; else if (c.moving) n.energie -= .042 * k; else n.energie += .05 * dt; if (c.seated) n.energie += .35 * dt;
  let cold = 0; if (c.night) cold += .09; if (s.region === 'neige') cold += .12; if (c.high) cold += .06; if (c.wet) cold += .22; if (s.wear === 'bonnet' || s.wear === 'echarpe') cold *= .5; if (c.warm) n.chaleur += 2.6 * dt; else if (c.indoors) n.chaleur += .8 * dt; else if (cold) n.chaleur -= cold * k; else n.chaleur += .25 * dt;
  let hurt = 0; for (const q of ['faim', 'soif', 'chaleur']) if (n[q] <= 0) hurt += .35; if (n.energie <= 0) hurt += .15; n.sante += hurt ? -hurt * k : (n.faim > 35 && n.soif > 35 ? .22 : .05) * dt; for (const q of NEEDS) n[q] = clamp(n[q], 0, 100); return n.sante <= 0;
}
export function eat(s, id) { const e = ITEMS[id]?.eat; if (!e || !take(s, id)) return false; const n = s.needs;[['faim', 0], ['soif', 1], ['energie', 2], ['chaleur', 3], ['sante', 4]].forEach(([k, i]) => { n[k] = clamp(n[k] + e[i], 0, 100); }); return true; }
export function advance(s, dt) { s.hour += dt * hourRate(s.hour); if (s.hour >= 24) { s.hour -= 24; s.day++; s.sold = {}; } }
export const hourRate = h => h >= 6 && h < 20 ? 14 / 840 : 10 / 360;
export function sleep(s) { const late = s.hour > 7; if (late) { s.day++; s.sold = {}; } s.hour = 7.2; const n = s.needs; n.energie = 100; n.sante = clamp(n.sante + 40, 0, 100); n.faim = clamp(n.faim - 14, 18, 100); n.soif = clamp(n.soif - 16, 18, 100); n.chaleur = 90; }
export function faint(s) { s.needs = { sante: 60, energie: 70, faim: 50, soif: 50, chaleur: 75 }; s.hour = 7.2; s.day++; }
// ---------- cuisine, commerce ----------
export const known = (s, r) => !r.friend || hearts(s, r.friend) >= 2;
export const canCraft = (s, r) => known(s, r) && has(s, r.need);
export function craft(s, r) { if (!canCraft(s, r)) return false; const t = structuredClone(s.bag); for (const k in r.need) take(s, k, r.need[k]); if (!add(s, r.out, r.n)) { s.bag = t; return false; } return true; }
export const sellPrice = (s, id) => { const v = info(id)?.val || 0, n = s.sold[id] || 0; return Math.max(v ? 1 : 0, Math.floor(v * (n < 5 ? .8 : n < 12 ? .48 : .28))); };
export function sell(s, id) { const p = sellPrice(s, id); if (!p || !take(s, id)) return 0; s.sold[id] = (s.sold[id] || 0) + 1; s.pips += p; return p; }
export function buy(s, id, price = info(id)?.val) { if (!price || s.pips < price || !add(s, id)) return false; s.pips -= price; return true; }
export function stock(shop, day) { const extra = Object.keys(ITEMS).filter(i => ITEMS[i].val && !shop.sells.includes(i) && !['fish', 'rare', 'quete'].includes(ITEMS[i].cat)), h = hashStr(shop.name); return [...shop.sells, ...[0, 1].map(i => extra[Math.floor(hash2(day, h & 65535, i) * extra.length)])].filter((v, i, a) => a.indexOf(v) === i); } // deux articles changent chaque jour
export function upgrade(s, u) { const U = UPGRADES[u]; if (!U || s.up[u] || s.pips < U[1]) return false; s.pips -= U[1]; s.up[u] = 1; return true; }
// ---------- amitié ----------
export const hearts = (s, id) => HEARTS.filter(h => (s.friends[id] || 0) >= h).length;
export function giftValue(id, it) { const r = RESIDENTS.find(r => r.id === id); return !r || !info(it) || ITEMS[it]?.cat === 'quete' ? 0 : r.love === it ? 18 : r.like.includes(it) ? 7 : 3; }
export function gift(s, id, it) { const v = giftValue(id, it); if (!v || s.giftDay[id] === s.day || !take(s, it)) return 0; s.giftDay[id] = s.day; const b = hearts(s, id); s.friends[id] = (s.friends[id] || 0) + v; return { v, up: hearts(s, id) > b ? hearts(s, id) : 0 }; }
// ---------- mobilier du van : grille 16 × 28, porte et évier libres ----------
export const GW = 16, GD = 28; const KEEP = [[13, 12, 16, 17], [0, 0, 5, 3]];
export const foot = f => { const F = FURN[f.id], q = f.r % 2; return [q ? F.d : F.w, q ? F.w : F.d]; };
const layer = f => FURN[f.id].layer || 'floor';
export function canPlace(list, f) { const [w, d] = foot(f); if (f.x < 0 || f.z < 0 || f.x + w > GW || f.z + d > GD) return false; const L = layer(f); if (L === 'wall' && !(f.x === 0 || f.z === 0 || f.x + w === GW || f.z + d === GD)) return false; const hit = (a, b, c, e) => f.x < c && f.x + w > a && f.z < e && f.z + d > b; if (L === 'floor' || L === 'any') for (const k of KEEP) if (hit(...k)) return false; for (const g of list) { const [gw, gd] = foot(g), G = layer(g); if (!hit(g.x, g.z, g.x + gw, g.z + gd)) continue; if (L === 'any' && FURN[g.id].top) continue; if (G === 'any' && FURN[f.id].top) continue; const a = L === 'any' ? 'floor' : L, b = G === 'any' ? 'floor' : G; if (a === b) return false; } return true; }
export const gives = (s, k) => s.furn.some(f => FURN[f.id].does === k);
export const comfort = s => s.furn.reduce((a, f) => a + (FURN[f.id].does === 'confort' ? 1 : 0), 0);
// ---------- quêtes ----------
export const quest = id => QUESTS.find(q => q.id === id);
export const open = (s, q) => !s.quests[q.id] && (q.after || []).every(a => s.quests[a]?.done);
export function start(s, id) { const q = quest(id); if (!q || !open(s, q)) return false; s.quests[id] = { step: 0, n: 0, done: false }; for (const k in q.gift || {}) add(s, k, q.gift[k]); if (q.ch || !s.quests[s.track] || s.quests[s.track].done) s.track = id; return true; }
export const step = (s, id) => { const e = s.quests[id], q = quest(id); return e && !e.done ? q.steps[e.step] : null; };
export function check(s, id, ev) { // ev : { name, n } ou null pour les conditions d'état ; vrai si l'étape est finie
  const st = step(s, id); if (!st) return false; const e = s.quests[id];
  switch (st.k) { case 'count': if (ev?.name === st.ev) e.n += ev.n || 1; return e.n >= st.n; case 'ev': return ev?.name === st.ev; case 'talk': case 'give': return ev?.name === st.k + ':' + st.who && (st.k === 'talk' || ev.quest === id); case 'have': return (s.bag[st.id] || 0) >= st.n && (!st.also || (s.bag[st.also[0]] || 0) >= st.also[1]); case 'lueurs': return s.lueurs[st.region].length >= st.n; case 'veil': return !!s.veil[st.region]; case 'go': return ev?.name === 'go:' + st.at.join(':') && (!st.night || s.hour > 20.3 || s.hour < 5.5); } return false;
}
export function next(s, id) { const e = s.quests[id], q = quest(id); e.step++; e.n = 0; if (e.step < q.steps.length) return null; e.done = true; const r = q.reward; s.pips += r.pips || 0; for (const k in r.items || {}) if (!add(s, k, r.items[k])) s.bag[k] = (s.bag[k] || 0) + r.items[k]; for (const k in q.end || {}) take(s, k, q.end[k]); if (r.paint && !s.paints.includes(r.paint)) s.paints.push(r.paint); if (s.track === id) { const o = QUESTS.find(x => s.quests[x.id] && !s.quests[x.id].done && x.ch) || QUESTS.find(x => s.quests[x.id] && !s.quests[x.id].done); if (o) s.track = o.id; } return q; }

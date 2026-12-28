// Progression du duo : expérience, niveaux, tenues de Lilou et de Pim, pouvoirs et atouts
import { save, store } from './save.js';
import { BASE } from './otter.js';
export const NMAX = 20;
/** expérience cumulée pour atteindre le niveau n */
export const seuil = n => Math.round(12 * (n - 1) ** 2 + 35 * (n - 1));
export const niveau = (xp = save.xp) => { let n = 1; while (n < NMAX && xp >= seuil(n + 1)) n++; return n; };
export const XP = { perle: 1, coeur: 3, souvenir: 15, passage: 10, objectif: 20, tresor: 30, esquive: 8, bulle: 10, rencontre: 25, fin: 80, etoile: 20 };
/** tenues : n = niveau requis, p = petits avantages */
export const TENUES = [
  { id: 'lilou', n: 1, nom: 'Lilou', txt: 'Toute simple, toute douce.', av: 'Aucun avantage, mais beaucoup de câlins.', p: {} },
  { id: 'pres', n: 2, nom: 'Lilou des prés', txt: 'Une fleur derrière l’oreille, une odeur d’été.', av: 'Les palourdes rendent 2 cœurs.', p: { soin: 1 }, k: { acc: 'acc_fleur', fur: '#d9945a', iris: '#ff9a6a' } },
  { id: 'pirate', n: 4, nom: 'Capitaine Lilou', txt: 'Trouvé dans l’épave. Grand-père n’en reviendrait pas.', av: 'Attire les perles de plus loin.', p: { aimant: 2.4 }, k: { acc: 'acc_tricorne', fur: '#7a4a34', iris: '#5ad0ff' } },
  { id: 'abysse', n: 6, nom: 'Lilou des Abysses', txt: 'Elle a dit bonjour à une lumière. La lumière est restée.', av: 'Éclaire la nuit ; les prédateurs la repèrent de moins loin.', p: { vue: .82, lampe: 1 }, k: { acc: 'acc_leurre', fur: '#2c3f96', furB: '#58f0ff', motif: 2, iris: '#58f0ff', accE: 1.8 } },
  { id: 'route', n: 8, nom: 'Lilou vagabonde', txt: 'Pour les grandes marches sous le soleil.', av: 'Court plus vite sur la terre ferme.', p: { terre: 1.14 }, k: { acc: 'acc_paille', fur: '#e8b04a', iris: '#6ad07a' } },
  { id: 'koi', n: 11, nom: 'Lilou-Koï', txt: 'L’Ancien lui a prêté ses couleurs.', av: 'Nage plus vite.', p: { nage: 1.12 }, k: { acc: 'acc_koi', fur: '#fff2e4', furB: '#ff6a2a', motif: 1, iris: '#ffb52e' } },
  { id: 'lotus', n: 14, nom: 'Lilou du Lotus', txt: 'Les lotus s’ouvrent quand elle passe.', av: 'Les bulles reviennent plus vite.', p: { rech: .62 }, k: { acc: 'acc_lotus', fur: '#e6b8f0', furB: '#ffe0f4', motif: 3, iris: '#c86aff' } },
  { id: 'lune', n: 17, nom: 'Lilou de la Lune', txt: 'Tissée de nuit, avec de vraies étoiles dedans.', av: 'La roulade protège plus longtemps.', p: { roule: .2 }, k: { acc: 'acc_lune', fur: '#5a62a8', furB: '#fff0b0', motif: 2, iris: '#ffe07a', accE: 1.6 } },
];
export const TENUES_PIM = [
  { id: 'pim', n: 1, nom: 'Pim', txt: 'Esprit-lanterne, guide et bavard.', av: 'Montre toujours le chemin.', p: {} },
  { id: 'citrouille', n: 3, nom: 'Pim Citrouille', txt: 'Même pas peur. Enfin, lui, si.', av: 'Son Éclat éblouit une seconde de plus.', p: { eclat: 1 }, k: { acc: 'pim_citrouille', tint: '#ffd0a0' } },
  { id: 'sakura', n: 5, nom: 'Pim Cerisier', txt: 'Laisse des pétales partout. Refuse de balayer.', av: 'La Bulle-bouclier dure plus longtemps.', p: { bouclier: 3 }, k: { acc: 'pim_sakura', tint: '#ffc4dc' } },
  { id: 'etoile', n: 7, nom: 'Pim Étoile', txt: 'Il jure qu’il est tombé du ciel.', av: 'Un peu plus d’expérience à chaque trouvaille.', p: { xp: 1.12 }, k: { acc: 'pim_etoile', tint: '#fff2b0' } },
  { id: 'sorcier', n: 10, nom: 'Pim Sorcier', txt: 'Connaît un seul tour. Le fait très bien.', av: 'Le Manteau d’eau dure plus longtemps.', p: { camo: 2 }, k: { acc: 'pim_sorcier', tint: '#d0b8ff' } },
  { id: 'braise', n: 13, nom: 'Pim Braise', txt: 'Chaud devant ! Brille même sous la pluie.', av: 'Tous les pouvoirs reviennent plus vite.', p: { cd: .85 }, k: { acc: 'pim_braise', tint: '#ffb48a' } },
];
/** pouvoirs actifs, dans l'ordre des touches 1, 2, 3 */
export const POUVOIRS = [
  { id: 'eclat', n: 2, nom: 'Éclat de Pim', cd: 20, txt: 'Pim éblouit tous les monstres proches : ils te perdent de vue et tournent en rond.', ic: '<circle cx="12" cy="12" r="4.6"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4M4.6 4.6l2.8 2.8M16.6 16.6l2.8 2.8M4.6 19.4l2.8-2.8M16.6 7.4l2.8-2.8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>' },
  { id: 'bouclier', n: 5, nom: 'Bulle-bouclier', cd: 28, txt: 'Une grosse bulle encaisse la prochaine morsure et repousse le mordeur.', ic: '<path d="M12 2l8 3v6c0 5.5-3.4 9-8 11-4.6-2-8-5.5-8-11V5z"/><path d="M8.5 8.5c1-1.5 2.3-2 4-2" fill="none" stroke="#143a5e" stroke-width="1.8" stroke-linecap="round"/>' },
  { id: 'camo', n: 9, nom: 'Manteau d’eau', cd: 34, txt: 'Lilou devient transparente comme l’eau : aucun monstre ne la voit pendant quelques secondes.', ic: '<path d="M12 2c4.5 5.5 7 8.8 7 12.3A7 7 0 0 1 5 14.3C5 10.8 7.5 7.5 12 2z" fill-opacity=".45" stroke="currentColor" stroke-width="2.2" stroke-dasharray="3.5 2.6"/>' },
];
/** atouts permanents */
export const ATOUTS = [
  { n: 3, nom: 'Moustaches aimantées', txt: 'Les perles viennent de plus loin.' }, { n: 4, nom: 'Quatrième bulle', txt: 'Une bulle de plus en réserve.' }, { n: 6, nom: 'Grand souffle', txt: 'L’endurance dure un tiers de plus.' }, { n: 7, nom: 'Sixième cœur', txt: 'Un cœur de plus, pour toujours.' }, { n: 8, nom: 'Bulles pressées', txt: 'Les bulles se rechargent plus vite.' },
  { n: 12, nom: 'Grande vrille', txt: 'La roulade rend intouchable plus longtemps.' }, { n: 13, nom: 'Double saut', txt: 'À terre, un second bond en plein vol.' }, { n: 15, nom: 'Septième cœur', txt: 'Encore un cœur. Il est immense, ce cœur.' }, { n: 16, nom: 'Cinquième bulle', txt: 'Cinq bulles, cinq bonnes raisons de te laisser tranquille.' }, { n: 18, nom: 'Second souffle', txt: 'Une fois par niveau, Pim te relève au lieu de te laisser t’évanouir.' }, { n: 20, nom: 'Duo de légende', txt: 'Tous les pouvoirs reviennent un tiers plus vite.' },
];
export const tenue = () => { const t = TENUES[save.sk] || TENUES[0]; return niveau() >= t.n ? t : TENUES[0]; };
export const tenuePim = () => { const t = TENUES_PIM[save.sp] || TENUES_PIM[0]; return niveau() >= t.n ? t : TENUES_PIM[0]; };
/** avantages cumulés du niveau et des deux tenues */
export function atouts(n = niveau()) {
  const a = tenue().p, b = tenuePim().p, o = { ...BASE, soin: 0, vue: 1, eclat: 0, bouclier: 0, camo: 0, xp: 1, cd: 1, lampe: 0, souffle: n >= 18 ? 1 : 0, n };
  if (n >= 3) o.aimant += 1.6; if (n >= 4) o.bub++; if (n >= 6) o.sta = 1.33; if (n >= 7) o.hp++; if (n >= 8) o.rech *= .78; if (n >= 12) o.roule += .15; if (n >= 13) o.double = 1; if (n >= 15) o.hp++; if (n >= 16) o.bub++; if (n >= 20) o.cd *= .67;
  for (const p of [a, b]) { o.soin += p.soin || 0; o.aimant += p.aimant || 0; o.vue *= p.vue || 1; o.terre *= p.terre || 1; o.nage *= p.nage || 1; o.rech *= p.rech || 1; o.roule += p.roule || 0; o.eclat += p.eclat || 0; o.bouclier += p.bouclier || 0; o.camo += p.camo || 0; o.xp *= p.xp || 1; o.cd *= p.cd || 1; o.lampe += p.lampe || 0; } return o;
}
/** ce qui se débloque exactement au niveau n */
export const gains = n => [...POUVOIRS.filter(p => p.n === n).map(p => ['Pouvoir', p.nom]), ...ATOUTS.filter(p => p.n === n).map(p => ['Atout', p.nom]), ...TENUES.filter(p => p.n === n && n > 1).map(p => ['Tenue de Lilou', p.nom]), ...TENUES_PIM.filter(p => p.n === n && n > 1).map(p => ['Tenue de Pim', p.nom])];
/** ajoute de l'expérience ; renvoie les niveaux franchis */
export function gagne(x) { const a = niveau(); save.xp += x; const b = niveau(), r = []; for (let n = a + 1; n <= b; n++) r.push(n); if (r.length) store(); return r; }
export const jauge = () => { const n = niveau(); if (n >= NMAX) return 1; const a = seuil(n), b = seuil(n + 1); return (save.xp - a) / (b - a); };

// Personnages : corps à squelette assemblés pièce à pièce, poses procédurales, visage vivant, ressorts.
import * as T from '../vendor/three.module.min.js';
import { Kit } from './kit.js';
import { mats } from './mats.js';
import { clamp, lerp, smooth, damp, wrapPi, TAU, hashStr } from './util.js';

// nom, parent, position au repos (avant = -z, droite = +x)
// Proportions toutes rondes : la tête fait la moitié du personnage. HK place les éléments du visage, TK ceux de la queue.
const HK = [0, -2.00, 0, 1.28], TK = [0, -.92, .06, 1.12];
const hd = (n, par, x, y, z) => [n, par, x * HK[3], y * HK[3] + HK[1], z * HK[3]], tl = (n, par, y, z) => [n, par, 0, y * TK[3] + TK[1], z * TK[3] + TK[2]];
const EX = .47, EY = 3.80, EZ = -.93; // yeux : écartés et bas, c'est ce qui rend la bouille innocente
const BONES = [['root', -1, 0, 0, 0], ['hips', 0, 0, 1.00, 0], ['chest', 1, 0, 1.30, 0], ['head', 2, 0, 2.02, -.03],
['armR', 2, .56, 1.78, 0], ['foreR', 4, .78, 1.42, 0], ['handR', 5, .92, 1.12, 0], ['armL', 2, -.56, 1.78, 0], ['foreL', 7, -.78, 1.42, 0], ['handL', 8, -.92, 1.12, 0],
['legR', 1, .33, .86, 0], ['shinR', 10, .34, .52, 0], ['footR', 11, .35, .22, 0], ['legL', 1, -.33, .86, 0], ['shinL', 13, -.34, .52, 0], ['footL', 14, -.35, .22, 0],
tl('tail1', 1, 1.72, .46), tl('tail2', 16, 1.86, 1.15), tl('tail3', 17, 2.20, 1.80), hd('earR', 3, .56, 4.70, .02), hd('earR2', 19, .70, 5.15, .04), hd('earL', 3, -.56, 4.70, .02), hd('earL2', 21, -.70, 5.15, .04),
hd('eyeR', 3, EX, EY, EZ), hd('eyeL', 3, -EX, EY, EZ), hd('lidR', 3, EX, EY + .42, -.86), hd('lidL', 3, -EX, EY + .42, -.86), hd('browR', 3, .46, 4.40, -.93), hd('browL', 3, -.46, 4.40, -.93), hd('mouth', 3, 0, 3.40, -1.12),
['scarf', 2, .30, 1.86, .56], ['scarf2', 30, .36, 1.45, .74], ['bag', 1, -.86, 1.06, .05], ['hemB', 1, 0, 1.10, .44], ['hemF', 1, 0, 1.10, -.44]];
export const B = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
export const SPECIES = {
  renard: { name: 'Renard', fur: 0xff8d45, fur2: 0xfff4e4, dark: 0x4a2b3d, eye: 0x2f9e6a, nose: 0x2c2036, line: 'Vif et curieux' },
  lapin: { name: 'Lapin', fur: 0xfbeadf, fur2: 0xffffff, dark: 0x8d6f77, eye: 0x9a5ad8, nose: 0xf0718f, line: 'Bondit de joie' },
  loutre: { name: 'Loutre', fur: 0xbb8762, fur2: 0xfbe6c8, dark: 0x5b3730, eye: 0x3a86d8, nose: 0x35222f, line: 'Toujours à l’eau' },
  herisson: { name: 'Hérisson', fur: 0xf6d3a8, fur2: 0xfff0da, dark: 0x7d6796, eye: 0xa85a2a, nose: 0x3a2437, line: 'Piquant au grand cœur' },
  castor: { name: 'Castor', fur: 0xcc8c50, fur2: 0xf8dcae, dark: 0x5a3a3a, eye: 0x2f9c88, nose: 0x3b2430, line: 'Répare tout' },
  biche: { name: 'Biche', fur: 0xeda86c, fur2: 0xfff6e6, dark: 0x6a4038, eye: 0x7a4a2a, nose: 0x3f2734, line: 'Rêve aux étoiles' }
};
export const COATS = [0x16A3AC, 0xF0674C, 0x58B04C, 0xFFB930, 0x9068D8, 0xFF7FAE];
const shadeHex = (h, k) => { const c = new T.Color(h); c.multiplyScalar(k); return c.getHex(); };
const geoCache = new Map();

export function bodyGeometry(o) {
  const key = JSON.stringify(o); if (geoCache.has(key)) return geoCache.get(key);
  const S = SPECIES[o.species], fur = o.fur ?? S.fur, f2 = o.fur2 ?? S.fur2, dk = S.dark, coat = o.coat ?? COATS[0], coatD = shadeHex(coat, .66), pants = o.pants ?? 0x6378b8, boot = o.boot ?? 0xb8694a, outfit = o.outfit || 'hoodie', k = new Kit();
  const F = { mat: 'fur' }, Cl = { mat: 'cloth' }, on = (b, f) => { k.bone = B[b]; f(); }, face = (b, f) => { k.bone = B[b]; k.at(HK[0], HK[1], HK[2], 0, HK[3]); f(); k.end(); }, tail = (b, f) => { k.bone = B[b]; k.at(TK[0], TK[1], TK[2], 0, TK[3]); f(); k.end(); };
  const puffy = outfit === 'puffer', tee = outfit === 'tee' || outfit === 'shirt', long = outfit === 'coat';
  // petites jambes, bottines rondes
  for (const [s, L] of [[1, 'R'], [-1, 'L']]) {
    on('leg' + L, () => k.cap(.31, [.32 * s, .90, 0], [.34 * s, .56, 0], pants, { r2: .29, ...Cl, id: 5 }));
    on('shin' + L, () => { k.cap(.28, [.34 * s, .52, 0], [.35 * s, .34, 0], boot, { r2: .30, id: 6 }); k.torus(.29, .085, 0xfff0dc, .345 * s, .50, 0, { rx: Math.PI / 2, n: 12, ...F, id: 7 }); });
    on('foot' + L, () => k.ball(.37, boot, .36 * s, .235, -.12, { sx: .95, sy: .66, sz: 1.28, id: 6 }));
  }
  // corps en poire
  on('hips', () => k.ball(.66, pants, 0, .98, 0, { sx: 1.0, sy: .66, sz: .92, ...Cl, id: 5 }));
  if (long) { on('hemB', () => k.extrude([[-.62, .1], [.62, .1], [.82, -.46], [0, -.54], [-.82, -.46]], .16, coat, 0, 1.10, .52, { rx: -.18, ...Cl, id: 9 })); on('hemF', () => { for (const s of [1, -1]) k.extrude([[.05 * s, .1], [.62 * s, .1], [.80 * s, -.42], [.10 * s, -.48]], .14, coat, 0, 1.10, -.54, { rx: .18, ...Cl, id: 9 }); }); }
  on('chest', () => {
    k.lathe([[.02, 0], [.66, .02], [.76, .20], [.74, .46], [.60, .78], [.42, 1.0], [.02, 1.08]], coat, 0, .98, 0, { sz: .92, n: 16, ...Cl, id: 9 });
    if (!tee) k.torus(.70, .10, coatD, 0, 1.06, 0, { rx: Math.PI / 2, sy: .92, n: 16, ...Cl, id: 8 });
    if (puffy) for (const y of [1.26, 1.52]) k.torus(.70 - (y - 1.26) * .5, .15, coat, 0, y, 0, { rx: Math.PI / 2, sy: .92, n: 16, ...Cl, id: 10 });
    if (outfit === 'hoodie') { k.torus(.50, .19, coat, 0, 1.86, .06, { rx: Math.PI / 2 - .2, n: 16, ...Cl, id: 11 }); k.ball(.44, coatD, 0, 1.72, .56, { sy: .8, sz: .55, ...Cl }); k.ball(.32, coatD, 0, 1.24, -.60, { sx: 1.2, sy: .62, sz: .42, ...Cl, id: 8 }); for (const s of [1, -1]) { k.cap(.035, [.15 * s, 1.74, -.62], [.17 * s, 1.50, -.70], 0xfff3dc, { n: 5 }); k.ball(.065, 0xfff3dc, .17 * s, 1.46, -.71, { n: 6 }); } }
    if (long || puffy) { k.torus(.50, .19, long ? 0xfff0dc : coatD, 0, 1.88, 0, { rx: Math.PI / 2, n: 16, ...F, id: 11 }); for (const y of [1.18, 1.42, 1.64]) k.ball(.075, 0xffcf4a, 0, y, -.72 + (y - 1.18) * .30, { n: 8, mat: 'metal' }); }
    if (outfit === 'shirt') { for (const [x, y, z, r] of [[.36, 1.60, -.50, .15], [-.32, 1.36, -.62, .17], [.24, 1.16, -.66, .13], [.36, 1.4, .56, .17], [-.3, 1.2, .62, .15]]) { for (let a = 0; a < 5; a++) k.ball(r * .55, 0xfff0b8, x + Math.cos(a * 1.257) * r * .62, y + Math.sin(a * 1.257) * r * .62, z, { n: 6, sz: .5, id: 30 }); k.ball(r * .4, 0xff7a5a, x, y, z * 1.05, { n: 6, sz: .5 }); } }
    if (tee) k.torus(.46, .10, shadeHex(coat, 1.35), 0, 1.86, 0, { rx: Math.PI / 2, n: 16, ...Cl });
    if (outfit === 'tee') { k.ball(.2, 0xfff6e0, 0, 1.42, -.64, { sz: .4, n: 10, id: 31 }); for (let i = 0; i < 3; i++) k.ball(.085, 0xfff6e0, (i - 1) * .16, 1.64 - Math.abs(i - 1) * .05, -.60, { sz: .5, n: 7, id: 31 }); }
    if (o.apron) { k.extrude([[-.46, -.42], [.46, -.42], [.42, .12], [.28, .50], [-.28, .50], [-.42, .12]], .10, o.apron, 0, 1.24, -.72, { rx: .16, bevel: .08, ...Cl }); k.ball(.13, 0xff8f9f, 0, 1.14, -.83, { n: 8, sz: .4, sx: 1.2 }); }
  });
  // petits bras, moufles
  for (const [s, L] of [[1, 'R'], [-1, 'L']]) {
    on('arm' + L, () => { k.cap(puffy ? .31 : .27, [.56 * s, 1.72, 0], [.78 * s, 1.42, 0], tee ? fur : coat, { r2: .24, ...(tee ? F : Cl), id: tee ? 13 : 12 }); if (tee) k.cap(.31, [.54 * s, 1.74, 0], [.66 * s, 1.58, 0], coat, { r2: .32, ...Cl, id: 12 }); });
    on('fore' + L, () => { k.cap(.24, [.78 * s, 1.42, 0], [.90 * s, 1.20, 0], tee ? fur : coat, { r2: .27, ...(tee ? F : Cl), id: tee ? 13 : 12 }); if (!tee) k.torus(.25, .075, coatD, .905 * s, 1.18, 0, { rx: Math.PI / 2, rz: 0, n: 12, ...Cl, id: 14 }); });
    on('hand' + L, () => { const g = o.glove ?? fur; k.ball(.27, g, .95 * s, 1.02, -.02, { sx: .95, sy: 1.0, sz: 1.05, ...F, id: 13 }); k.ball(.11, g, .82 * s, 1.06, -.20, { ...F, n: 8, id: 13 }); });
  }
  // tête : une boule, des joues, un tout petit museau
  face('head', () => {
    k.ball(1, fur, 0, 3.95, 0, { sx: 1.17, sy: .98, sz: 1.02, n: 22, ...F, id: 40 });
    for (const s of [1, -1]) {
      k.ball(.50, fur, .60 * s, 3.56, -.34, { sx: 1.0, sy: .84, sz: 1.0, n: 14, ...F, id: 40 });
      k.ball(.335, 0x3a2440, EX * s, EY, -.80, { sx: .93, sy: 1.20, sz: .42, n: 18, id: 50, rz: .05 * s }); k.ball(.320, 0xffffff, EX * s, EY - .005, -.825, { sx: .92, sy: 1.18, sz: .46, n: 18, shade: .02, id: 50, rz: .05 * s });
      k.ball(.215, 0xff7f8e, .80 * s, 3.43, -.70, { sx: 1.1, sy: .66, sz: .46, id: 40, ...F, shade: 0 });
      if (o.species !== 'lapin') k.cap(.030, [(EX + .27) * s, EY + .10, -.88], [(EX + .37) * s, EY + .08, -.80], 0x3a2440, { r2: .02, n: 5, id: 50 }); // cil
    }
    const muz = (w, h, d, y = 3.50, z = -.92) => k.ball(1, f2, 0, y, z, { sx: w, sy: h, sz: d, n: 16, ...F, id: 40 }), nose = (r, y, z, w = 1.3) => { k.ball(r, S.nose, 0, y, z, { sx: w, sy: .85, sz: .8, n: 10, mat: 'gloss' }); k.ball(r * .28, 0xffffff, -r * .35, y + r * .4, z - r * .62, { n: 5, id: 51, mat: 'glow' }); };
    // petit sourire en « w »
    const smile = (y, z) => { for (const s of [1, -1]) { let a = null; for (let i = 0; i <= 5; i++) { const u = i / 5, q = [.165 * u * s, y + .015 - Math.sin(u * Math.PI) * .055, z + .045 * u * u]; if (a) k.cap(.021, a, q, 0x5a2f45, { n: 5, id: 40 }); a = q; } } };
    if (o.species === 'renard') { muz(.40, .25, .32); nose(.095, 3.62, -1.25); smile(3.43, -1.225); for (const s of [1, -1]) k.ball(.40, f2, .74 * s, 3.36, -.30, { sx: 1.0, sy: .66, sz: 1.0, ...F, id: 40 }); for (let i = 0; i < 3; i++) k.cone(.17, .55, fur, -.17 + i * .17, 4.96 - Math.abs(i - 1) * .05, -.22, { rx: -.55, rz: (1 - i) * .4, ...F, id: 40, n: 8 }); }
    if (o.species === 'lapin') { muz(.34, .22, .28); nose(.085, 3.60, -1.21); smile(3.43, -1.19); k.box(.15, .12, .05, 0xffffff, 0, 3.33, -1.15, { b: .03, id: 46 }); k.ball(.24, f2, 0, 4.92, -.22, { ...F, id: 40 }); k.ball(.16, f2, .18, 4.90, -.30, { ...F, id: 40 }); }
    if (o.species === 'loutre') { muz(.46, .27, .30); nose(.12, 3.64, -1.21, 1.4); smile(3.43, -1.21); for (const s of [1, -1]) for (let i = 0; i < 2; i++) k.cap(.016, [.42 * s, 3.52 - i * .10, -1.12], [.80 * s, 3.56 - i * .16, -1.04], 0xffffff, { n: 4 }); k.cone(.15, .36, fur, 0, 4.98, -.1, { rx: -.5, ...F, id: 40, n: 8 }); }
    if (o.species === 'herisson') { muz(.34, .24, .38); nose(.11, 3.62, -1.31, 1.1); smile(3.43, -1.25); for (let r = 0; r < 5; r++) for (let i = 0; i < 9 - r % 2; i++) { const a = (i / (8 - r % 2) - .5) * 3.7, e = 1.15 - r * .44; const x = Math.sin(a) * Math.cos(e), y = Math.sin(e), z = Math.cos(a) * Math.cos(e); if (z < -.42) continue; k.cone(.40, .62, r % 2 ? dk : shadeHex(dk, 1.22), x * 1.14, 4.0 + y * .98, z * 1.0 + .10, { ...F, id: 60 + (i + r) % 3, n: 8, ...aim(x, y + .1, z + .25) }); } }
    if (o.species === 'castor') { muz(.46, .28, .30); nose(.12, 3.65, -1.20, 1.35); smile(3.45, -1.20); k.box(.21, .17, .06, 0xfffbe8, 0, 3.31, -1.16, { b: .04, id: 46 }); for (let i = 0; i < 3; i++) k.ball(.16, fur, -.16 + i * .16, 4.92 - Math.abs(i - 1) * .04, -.16, { ...F, id: 40, sy: 1.3 }); }
    if (o.species === 'biche') { muz(.36, .24, .32); nose(.10, 3.61, -1.25); smile(3.43, -1.225); for (const [x, y, z] of [[.26, 4.72, -.50], [-.26, 4.72, -.50], [0, 4.86, -.24], [.56, 4.70, .1], [-.56, 4.70, .1], [.3, 4.8, .4], [-.3, 4.8, .4]]) k.ball(.095, f2, x, y, z, { n: 8, id: 40, sy: .6, ...F }); for (const s of [1, -1]) { k.cap(.095, [.32 * s, 4.78, .05], [.38 * s, 5.14, .08], 0xa8745a, { r2: .085, n: 7 }); k.ball(.10, 0xc8937a, .39 * s, 5.18, .08, { ...F, n: 8 }); } }
    if (o.hat === 'cap') { k.ball(1.06, o.hatC, 0, 4.27, .06, { sx: 1.13, sy: .78, sz: 1.04, n: 16, ...Cl }); k.ball(.62, o.hatC, 0, 4.42, -.95, { sx: 1.0, sy: .14, sz: .72, rx: .16, ...Cl, id: 33 }); k.ball(.1, shadeHex(o.hatC, 1.4), 0, 5.10, .06, { n: 8 }); }
    if (o.hat === 'straw') { k.cyl(1.55, 1.65, .12, 0xf7da86, 0, 4.66, .04, { n: 18 }); k.lathe([[.01, .66], [.55, .60], [.80, .34], [.90, 0]], 0xf7da86, 0, 4.70, .04, { n: 14 }); k.cyl(.90, .92, .2, o.hatC, 0, 4.80, .04, { n: 14 }); }
    if (o.hat === 'beanie') { k.ball(1.05, o.hatC, 0, 4.34, .06, { sx: 1.15, sy: .80, sz: 1.04, n: 16, ...Cl }); k.torus(1.05, .17, shadeHex(o.hatC, 1.4), 0, 4.40, .04, { rx: Math.PI / 2, n: 18, ...Cl }); k.ball(.34, 0xffffff, 0, 5.26, .06, { ...F }); }
    if (o.hat === 'turban') { for (let i = 0; i < 3; i++) k.torus(.90 - i * .2, .27, i % 2 ? shadeHex(o.hatC, 1.25) : o.hatC, 0, 4.60 + i * .24, .04, { rx: Math.PI / 2 + .12, rz: i, n: 16, ...Cl }); k.ball(.14, 0x3fd0c9, 0, 4.72, -1.02, { mat: 'gloss' }); }
    if (o.hat === 'goggles') { k.torus(1.08, .08, 0x7b5b5a, 0, 4.56, 0, { rx: Math.PI / 2 - .2, n: 18 }); for (const s of [1, -1]) { k.cyl(.27, .30, .2, 0xffb930, .32 * s, 4.74, -.90, { rx: Math.PI / 2 - .35, mat: 'metal', n: 12 }); k.cyl(.21, .21, .06, 0x5fd8ff, .32 * s, 4.78, -1.01, { rx: Math.PI / 2 - .35, mat: 'glass', n: 12 }); } }
    if (o.glasses) for (const s of [1, -1]) { k.torus(.40, .035, 0xffcf4a, EX * s, EY, -1.02, { n: 18, mat: 'metal' }); k.cap(.03, [.08 * s, EY, -1.03], [0, EY + .03, -1.04], 0xffcf4a, { n: 5, mat: 'metal' }); }
    if (o.crown) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; k.ball(.2, [0xff7fae, 0xffd34d, 0x9a7bff][i % 3], Math.cos(a) * .98, 4.60, Math.sin(a) * .90, { n: 8 }); }
  });
  const lash = 0x2a1636, iris = shadeHex(S.eye, .78), iris2 = shadeHex(S.eye, 1.55);
  for (const [s, L] of [[1, 'R'], [-1, 'L']]) {
    // iris immense, reflets généreux : un regard de peluche
    face('eye' + L, () => { k.ball(.275, iris, EX * s, EY - .01, -.880, { sx: .90, sy: 1.16, sz: .42, n: 16, id: 50, shade: 0 }); k.ball(.215, iris2, EX * s, EY - .115, -.915, { sx: .84, sy: .80, sz: .40, n: 14, id: 50, shade: 0 }); k.ball(.185, lash, EX * s, EY + .025, -.945, { sx: .90, sy: 1.14, sz: .36, n: 14, id: 50, shade: 0 }); k.ball(.105, 0xffffff, EX * s + .09, EY + .15, -.985, { n: 10, sz: .5, id: 50, mat: 'glow' }); k.ball(.055, 0xffffff, EX * s - .095, EY - .13, -.990, { n: 8, sz: .5, id: 50, mat: 'glow' }); });
    face('lid' + L, () => k.ball(.355, fur, EX * s, EY + .03, -.82, { sx: 1.0, sy: 1.16, sz: .60, n: 14, ...F, id: 40 }));
    face('brow' + L, () => k.cap(.030, [.40 * s, 4.47, -.915], [.50 * s, 4.45, -.885], shadeHex(dk, 1.1), { r2: .022, n: 6, id: 40 }));
    const inner = 0xffa9a8;
    face('ear' + L, () => {
      if (o.species === 'renard') { k.cone(.48, .95, fur, .66 * s, 4.98, .04, { rz: -.30 * s, sz: .58, n: 12, ...F, id: 70 }); k.cone(.30, .64, 0xffe0cf, .65 * s, 4.92, -.13, { rz: -.30 * s, sz: .5, n: 10, id: 71 }); }
      if (o.species === 'lapin') { k.cap(.24, [.42 * s, 4.66, .05], [.62 * s, 5.15, .08], fur, { r2: .28, ...F, id: 70 }); k.cap(.13, [.44 * s, 4.76, -.14], [.61 * s, 5.12, -.13], inner, { r2: .16, id: 71 }); }
      if (o.species === 'biche') { k.ball(.5, fur, 1.10 * s, 4.42, .10, { sx: .98, sy: .46, sz: .40, rz: .22 * s, ...F, id: 70 }); k.ball(.36, inner, 1.13 * s, 4.43, -.04, { sx: .96, sy: .36, sz: .3, rz: .22 * s, id: 71 }); }
      if (o.species === 'loutre' || o.species === 'castor' || o.species === 'herisson') { k.ball(.32, fur, .84 * s, 4.62, -.02, { sz: .55, ...F, id: 70 }); k.ball(.20, inner, .85 * s, 4.62, -.17, { sz: .5, id: 71 }); }
    });
    face('ear' + L + '2', () => { if (o.species === 'lapin') { k.cap(.29, [.62 * s, 5.18, .08], [s > 0 ? .80 : -.98, s > 0 ? 5.72 : 5.36, s > 0 ? .10 : -.18], fur, { r2: .25, ...F, id: 70 }); k.cap(.16, [.62 * s, 5.18, -.15], [s > 0 ? .79 : -.98, s > 0 ? 5.66 : 5.32, s > 0 ? -.12 : -.38], inner, { r2: .13, id: 71 }); } });
  }
  face('mouth', () => { k.ball(.135, 0x7a2340, 0, 3.345, -1.155, { sx: 1.2, sy: 1.0, sz: .55, id: 47 }); k.ball(.08, 0xff8f9c, 0, 3.285, -1.205, { sx: 1.2, sy: .6, sz: .5, id: 47 }); });
  // queues douillettes
  if (o.species === 'renard') { tail('tail1', () => k.cap(.20, [0, 1.7, .46], [0, 1.88, 1.15], fur, { r2: .44, ...F, id: 80 })); tail('tail2', () => k.cap(.44, [0, 1.88, 1.15], [0, 2.22, 1.72], fur, { r2: .50, ...F, id: 80 })); tail('tail3', () => k.cap(.49, [0, 2.24, 1.74], [0, 2.72, 1.98], f2, { r2: .24, ...F, id: 81 })); }
  else if (o.species === 'loutre') { tail('tail1', () => k.cap(.30, [0, 1.6, .40], [0, 1.55, 1.05], fur, { r2: .26, ...F, id: 80 })); tail('tail2', () => k.cap(.26, [0, 1.55, 1.05], [0, 1.68, 1.55], fur, { r2: .20, ...F, id: 80 })); tail('tail3', () => k.cap(.20, [0, 1.68, 1.55], [0, 1.98, 1.95], fur, { r2: .12, ...F, id: 80 })); }
  else if (o.species === 'castor') { tail('tail1', () => k.cap(.18, [0, 1.62, .45], [0, 1.55, .85], dk, { ...F })); tail('tail2', () => { k.ball(.55, dk, 0, 1.60, 1.35, { sx: .92, sy: .24, sz: 1.2, id: 81 }); for (let i = 0; i < 3; i++) k.box(.7 - i * .1, .05, .06, shadeHex(dk, .75), 0, 1.74, 1.1 + i * .26, { b: .01 }); }); }
  else tail('tail1', () => k.ball(o.species === 'lapin' ? .36 : .25, f2, 0, 1.74, .60, { ...F, id: 80, sz: 1.1 }));
  if (o.scarf) { on('chest', () => k.torus(.56, .21, o.scarf, 0, 1.92, 0, { rx: Math.PI / 2 - .08, n: 18, ...Cl, id: 90 })); on('scarf', () => k.box(.36, .52, .13, o.scarf, .32, 1.66, .68, { rx: -.35, b: .05, ...Cl, id: 91 })); on('scarf2', () => { k.box(.38, .48, .13, o.scarf, .36, 1.24, .84, { rx: -.35, b: .05, ...Cl, id: 91 }); k.box(.40, .12, .15, 0xfff3dc, .36, 1.04, .92, { rx: -.35, b: .03, ...Cl }); }); }
  if (o.bag !== false) { on('chest', () => k.torus(.86, .05, 0x9a6448, 0, 1.44, 0, { rz: .80, ry: Math.PI / 2, n: 20, id: 95, sx: .84 })); on('bag', () => { k.box(.30, .50, .62, 0xd08c50, -.92, .98, .04, { b: .12 }); k.box(.35, .27, .66, 0xa8653c, -.93, 1.13, .04, { b: .10 }); k.ball(.07, 0xffcf4a, -1.12, 1.02, .04, { n: 7, mat: 'metal' }); }); }
  const g = k.build(true); geoCache.set(key, g); return g;
}
function aim(x, y, z) { const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(x, y, z).normalize()), 'YXZ'); return { rx: e.x, ry: e.y, rz: e.z }; }

// ---------- Poses ----------
const N = BONES.length, CH = N * 3 + 4; // + décalage x,y,z et écrasement
class Pose { constructor() { this.a = new Float32Array(CH); } clear() { this.a.fill(0); return this; } r(b, x, y = 0, z = 0) { const i = B[b] * 3; this.a[i] += x; this.a[i + 1] += y; this.a[i + 2] += z; return this; } both(b, x, y = 0, z = 0) { this.r(b + 'R', x, y, z); return this.r(b + 'L', x, -y, -z); } off(x, y, z = 0) { this.a[N * 3] += x; this.a[N * 3 + 1] += y; this.a[N * 3 + 2] += z; return this; } sq(v) { this.a[N * 3 + 3] += v; return this; } }
const sn = Math.sin, cs = Math.cos, bump = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));
export const POSES = {
  idle(p, t, c) { const b = sn(t * 1.9); p.both('arm', .05 + b * .03, 0, .22 + b * .015).both('fore', .30).r('chest', -.02 + b * .02, sn(t * .5) * .05).r('head', .02 - b * .015).both('leg', .06, 0, .10).both('shin', -.12).both('foot', .04).off(0, -.03 + b * .015); },
  walk(p, t, c) { const f = c.phase, s = sn(f), k = c.k; p.r('legR', s * .72 * k).r('legL', -s * .72 * k).r('shinR', -.12 - .95 * Math.max(0, cs(f + .3)) * k).r('shinL', -.12 - .95 * Math.max(0, -cs(f + .3)) * k).r('footR', .15 * s).r('footL', -.15 * s).r('armR', -s * .62 * k, 0, .16).r('armL', s * .62 * k, 0, -.16).both('fore', .5).r('chest', -.10 * k, s * .15).r('hips', 0, -s * .1, cs(f) * .03).r('head', .06 * k, -s * .10).off(0, Math.abs(cs(f)) * .13 - .05); },
  run(p, t, c) { const f = c.phase, s = sn(f), q = Math.abs(cs(f)); p.r('legR', .22 + s * 1.12).r('legL', .22 - s * 1.12).r('shinR', -.28 - 1.55 * Math.max(0, cs(f + .35))).r('shinL', -.28 - 1.55 * Math.max(0, -cs(f + .35))).r('footR', .25 * s - .1).r('footL', -.25 * s - .1).r('armR', -.25 - s * 1.25, 0, .30).r('armL', -.25 + s * 1.25, 0, -.30).both('fore', 1.35).r('chest', -.22, s * .32).r('hips', -.24, -s * .16).r('head', .34, -s * .2).off(0, q * .32 - .16); },
  jump(p, t) { p.r('legR', 1.05).r('shinR', -1.5).r('legL', -.35).r('shinL', -.8).r('footL', -.5).r('armR', 2.4, 0, .5).r('armL', -.7, 0, -.7).both('fore', .6).r('chest', -.08).r('head', .12); },
  fall(p, t) { const w = sn(t * 14) * .13; p.both('leg', .35, 0, .28).both('shin', -.75).both('arm', .3, 0, 1.75 + w).both('fore', .35).r('chest', -.14).r('head', -.12).r('legR', .3); },
  land(p, t) { p.both('leg', 1.25, 0, .30).both('shin', -1.7).both('foot', .45).both('arm', -.5, 0, .8).both('fore', .5).r('chest', -.45).r('head', .35).off(0, -.78); },
  glide(p, t, c) { p.r('hips', -.95 + sn(t * 1.6) * .05, 0, -(c.turn || 0) * .5).both('leg', -.18, 0, .10).both('shin', -.25).both('arm', 2.75, 0, .42).both('fore', .12).r('head', .75).r('legR', sn(t * 3) * .1).r('legL', -sn(t * 3) * .1); },
  swim(p, t, c) { const f = t * (c.k > .1 ? 6 : 2.6); if (c.k > .1) p.r('hips', -1.25).r('head', .95).r('armR', 1.6 + sn(f) * 1.5, 0, .4).r('armL', 1.6 - sn(f) * 1.5, 0, -.4).both('fore', .3).r('legR', sn(f * 1.6) * .45).r('legL', -sn(f * 1.6) * .45).both('shin', -.3).off(0, -.35); else p.r('hips', -.15).both('arm', .5, sn(f) * .5, 1.1).both('fore', .5).r('legR', .4 + sn(f) * .4).r('legL', .4 - sn(f) * .4).both('shin', -.7).off(0, -.6 + sn(t * 2) * .08); },
  dive(p, t, c) { const f = t * 5; p.r('hips', -1.35 + (c.pitch || 0)).r('head', .75).both('arm', 1.4 + sn(f * .8) * 1.1, 0, .7).both('fore', .2).r('legR', sn(f * 1.6) * .5).r('legL', -sn(f * 1.6) * .5).both('shin', -.25); },
  climb(p, t, c) { const f = c.phase * .8, s = sn(f); p.r('armR', 2.6 + s * .45, 0, .2).r('armL', 2.6 - s * .45, 0, -.2).both('fore', .5).r('legR', .9 - s * .6, 0, .3).r('legL', .9 + s * .6, 0, -.3).r('shinR', -1.3 + s * .3).r('shinL', -1.3 - s * .3).r('chest', .05).r('head', .35).off(0, 0, -.15); },
  sit(p, t) { const b = sn(t * 1.8) * .02; p.both('leg', 1.45, 0, .18).both('shin', -1.35).both('arm', .55, 0, .05).both('fore', .75).r('chest', -.06 + b).r('head', .03 - b).off(0, -.42); },
  sitground(p, t) { const b = sn(t * 1.8) * .02; p.both('leg', 1.35, 0, .55).both('shin', -1.9).both('arm', .55, 0, .12).both('fore', .8).r('chest', -.1 + b).r('head', .05 - b).off(0, -1.22); },
  drive(p, t, c) { const s = (c.turn || 0); p.both('leg', 1.45, 0, .12).both('shin', -1.2).r('armR', 1.25 + s * .3, 0, .02).r('armL', 1.25 - s * .3, 0, -.02).both('fore', .45).r('chest', -.02, 0, s * .1).off(0, -.42); },
  sleep(p, t) { p.r('hips', 1.5).both('leg', .12, 0, .08).both('shin', -.15).both('arm', .25, 0, .12).both('fore', 1.1).r('head', -.1, .3).r('chest', sn(t * 1.3) * .025).off(0, -1.1, 0); },
  ride(p, t, c) { const b = sn(c.phase || 0) * .05; p.both('leg', 1.1, 0, .75).both('shin', -1.25).both('arm', .9).both('fore', .4).r('chest', -.12 + b).r('head', .08).off(0, -.5 + b); },
  surf(p, t, c) { const s = c.turn || 0; p.r('hips', 0, -1.1, -s * .35).r('legR', .55, 0, .55).r('legL', .55, 0, -.55).both('shin', -1.05).r('armR', .2, 0, 1.35 + sn(t * 3) * .12 + s * .3).r('armL', .2, 0, -1.35 + sn(t * 2.6) * .12 + s * .3).both('fore', .3).r('head', .1, 1.0).r('chest', -.2).off(0, -.42); },
  ski(p, t, c) { const s = c.turn || 0; p.r('hips', -.28, 0, -s * .35).both('leg', 1.0, 0, .10).both('shin', -1.3).both('foot', .3).both('arm', .75, 0, .35).both('fore', .7).r('chest', -.35).r('head', .45).off(0, -.48); },
  sled(p, t, c) { p.both('leg', 1.5, 0, .22).both('shin', -.6).both('arm', 1.0, 0, .1).both('fore', .5).r('chest', -.12, 0, (c.turn || 0) * .3).off(0, -1.15); },
  carry(p, t, c) { POSES[c.k > .05 ? 'walk' : 'idle'](p, t, c); for (const [L, s] of [['R', 1], ['L', -1]]) { for (const q of ['arm', 'fore']) { const i = B[q + L] * 3; p.a[i] = p.a[i + 1] = p.a[i + 2] = 0; } p.r('arm' + L, 1.05, 0, -.10 * s).r('fore' + L, .75, 0, -.2 * s); } },
  fish(p, t) { p.both('leg', .1, 0, .22).both('shin', -.2).r('armR', .95 + sn(t * 1.2) * .03, 0, .05).r('foreR', .55).r('armL', 1.05, 0, .25).r('foreL', .8, 0, .3).r('chest', .02, .1); },
  talk(p, t) { POSES.idle(p, t); p.r('armR', .55 + sn(t * 3.1) * .22, 0, .1).r('foreR', .8 + sn(t * 4.3) * .25).r('armL', .15 + sn(t * 2.3) * .15).r('head', sn(t * 5) * .05, sn(t * 1.7) * .1, sn(t * 2.1) * .06); },
  dance(p, t) { const f = t * 7, s = sn(f), h = Math.abs(sn(f)); p.r('hips', 0, s * .35, s * .12).r('legR', .3 + h * .3, 0, .22).r('legL', .3 + h * .3, 0, -.22).both('shin', -.6 - h * .4).r('armR', 1.6 + s * .8, 0, .9).r('armL', 1.6 - s * .8, 0, -.9).both('fore', 1.2).r('chest', 0, -s * .3, -s * .14).r('head', .05, s * .2, s * .15).off(s * .16, -.22 + h * .3); },
  lean(p, t) { POSES.idle(p, t); p.r('armR', .6, 0, -.55).r('foreR', 1.5).r('armL', .6, 0, .55).r('foreL', 1.5).r('chest', .06); }
};
// gestes : durée, moment du contact, pose selon t de 0 à 1
const G = (d, hit, f) => ({ d, hit, f });
export const GESTURES = {
  pick: G(.95, .45, (p, u) => { const k = bump(u, 0, .35, .55, 1); p.both('leg', 1.1 * k, 0, .1 * k).both('shin', -1.5 * k).both('foot', .3 * k).r('chest', -.75 * k, .2 * k).r('armR', 1.5 * k).r('foreR', .2 * k).r('head', .3 * k).off(0, -.7 * k); }),
  reach: G(.95, .45, (p, u) => { const k = bump(u, 0, .35, .55, 1); p.r('armR', 2.9 * k).r('foreR', .1 * k).r('chest', .12 * k).r('head', -.4 * k).off(0, .1 * k); }),
  bagout: G(.85, .5, (p, u) => { const k = bump(u, 0, .3, .6, 1); p.r('armR', .7 * k, .9 * k).r('foreR', 1.4 * k).r('chest', -.1 * k, .35 * k).r('head', .25 * k, .4 * k); }),
  get: G(.9, .4, (p, u) => { const k = bump(u, 0, .3, .7, 1); p.both('arm', 1.3 * k).both('fore', .5 * k).r('head', .1 * k); }),
  give: G(1.2, .5, (p, u) => { const k = bump(u, 0, .3, .7, 1); p.both('arm', 1.4 * k).both('fore', .25 * k).r('chest', -.2 * k).r('head', .1 * k); }),
  door: G(.75, .45, (p, u) => { const k = bump(u, 0, .35, .6, 1); p.r('armR', 1.5 * k).r('foreR', .2 * k).r('chest', -.12 * k, .2 * k); }),
  read: G(1, .5, (p, u) => { const k = bump(u, 0, .3, .7, 1); p.r('head', .15 * k, 0, .2 * k).r('armL', .9 * k, 0, .3 * k).r('foreL', 1.7 * k); }),
  light: G(1.9, .6, (p, u) => { const k = bump(u, 0, .2, .8, 1), s = sn(u * 40) * .2 * k; p.both('leg', 1.3 * k, 0, .15 * k).both('shin', -1.9 * k).r('chest', -.55 * k).r('armR', 1.2 * k + s).r('armL', 1.2 * k - s).both('fore', .6 * k).r('head', .2 * k).off(0, -1.0 * k); }),
  drink: G(1.5, .5, (p, u) => { const k = bump(u, 0, .25, .75, 1); p.r('armR', 1.5 * k, 0, -.25 * k).r('foreR', 1.75 * k).r('head', -.28 * k).r('chest', .1 * k); }),
  eat: G(1.7, .4, (p, u) => { const k = bump(u, 0, .2, .85, 1), c = sn(u * 38) * .08 * k; p.both('arm', 1.25 * k, 0, -.3 * k).both('fore', 1.65 * k).r('head', c); }),
  stir: G(2.2, .8, (p, u) => { const k = bump(u, 0, .12, .88, 1), a = u * 26; p.r('armR', (1.05 + sn(a) * .22) * k, 0, cs(a) * .22 * k).r('foreR', .5 * k).r('armL', .4 * k).r('chest', -.25 * k).r('head', .15 * k); }),
  craft: G(1.5, .75, (p, u) => { const k = bump(u, 0, .15, .85, 1), s = Math.max(0, sn(u * 25)); p.r('armR', (1.0 + s * .7) * k).r('foreR', (1.1 - s * .4) * k).r('armL', .9 * k, 0, .3 * k).r('foreL', 1.1 * k).r('head', .25 * k).r('chest', -.15 * k); }),
  fuel: G(1.9, .8, (p, u) => { const k = bump(u, 0, .15, .85, 1); p.both('arm', 1.2 * k).both('fore', .4 * k).r('chest', -.2 * k); }),
  cast: G(1.15, .55, (p, u) => { const a = u < .4 ? smooth(0, .4, u) : 1 - smooth(.4, .58, u) * 1.4; p.r('armR', 1 + a * 1.9).r('foreR', .4 + a * .7).r('chest', a * .2, a * .3).r('legL', .3); }),
  hook: G(.6, .3, (p, u) => { const k = bump(u, 0, .3, .5, 1); p.both('arm', 1.2 + .8 * k).both('fore', .8).r('chest', .3 * k); }),
  show: G(2.3, .3, (p, u) => { const k = bump(u, 0, .15, .85, 1), h = Math.abs(sn(u * 18)) * .3 * k; p.both('arm', 2.6 * k, 0, .15 * k).both('fore', .3 * k).r('chest', .12 * k).r('head', -.15 * k).off(0, h); }),
  lift: G(.6, .4, (p, u) => { const k = bump(u, 0, .4, .5, 1); p.both('leg', 1.1 * k).both('shin', -1.5 * k).r('chest', -.6 * k).both('arm', 1.3).both('fore', .5).off(0, -.7 * k); }),
  toss: G(.5, .4, (p, u) => { const a = u < .35 ? smooth(0, .35, u) : 1 - smooth(.35, .55, u) * 1.6; p.r('armR', 1 + a * 1.8).r('foreR', .3 + a).r('chest', a * .3 - .15, a * .5).r('legL', .5 * a); }),
  kick: G(.42, .45, (p, u) => { const a = u < .4 ? -smooth(0, .4, u) : -1 + smooth(.4, .6, u) * 2.6 * (1 - smooth(.7, 1, u) * .6); p.r('legR', a * .95).r('shinR', a < 0 ? a * 1.2 : 0).r('armL', a * .8).r('armR', -a * .6).r('chest', -a * .1); }),
  wave: G(1.5, .3, (p, u) => { const k = bump(u, 0, .15, .85, 1); p.r('armR', .3 * k, 0, 2.55 * k).r('foreR', .3 * k, 0, sn(u * 30) * .55 * k).r('head', 0, 0, -.14 * k).r('chest', 0, 0, .06 * k); }),
  nod: G(1, .4, (p, u) => { p.r('head', sn(u * 12.6) * .25 * (1 - u)); }),
  joy: G(1.8, .3, (p, u) => { const h = Math.abs(sn(u * 9.4)), k = bump(u, 0, .1, .85, 1); p.both('arm', 2.5 * k, 0, .5 * k).both('fore', .4 * k).both('leg', h * .7 * k).both('shin', -h * 1.1 * k).off(0, h * .95 * k).r('head', -.12 * k); }),
  pet: G(1.6, .4, (p, u) => { const k = bump(u, 0, .2, .8, 1); p.both('leg', 1.2 * k).both('shin', -1.7 * k).r('chest', -.7 * k).r('armR', (1.3 + sn(u * 26) * .2) * k).r('head', .35 * k).off(0, -.9 * k); }),
  heart: G(1.4, .35, (p, u) => { const k = bump(u, 0, .2, .8, 1); p.both('arm', 2.4 * k, 0, .55 * k).r('foreR', .2 * k, 0, -1.35 * k).r('foreL', .2 * k, 0, 1.35 * k).r('head', 0, 0, .12 * k); }),
  oh: G(.8, .2, (p, u) => { const k = bump(u, 0, .15, .5, 1); p.both('arm', .6 * k, 0, 1.0 * k).both('fore', 1 * k).off(0, .35 * k).r('head', -.2 * k); })
};
const LOOK = new T.Vector3();
export class Character {
  constructor(spec) {
    this.spec = spec; this.group = new T.Group(); this.setBody(spec); this.p = new Pose(); this.prev = new Float32Array(CH); this.ofs = new Float32Array(CH); this.state = 'idle'; this.t = Math.random() * 9; this.phase = 0; this.k = 0;
    this.seed = hashStr(JSON.stringify(spec)) % 100 / 100; this.blink = 1 + this.seed * 3; this.blinkT = 0; this.gazeT = 0; this.gx = this.gy = 0; this.talk = 0; this.mood = 0; this.sp = {}; for (const b of ['earR', 'earL', 'earR2', 'earL2', 'tail1', 'tail2', 'tail3', 'scarf', 'scarf2', 'bag', 'hemB', 'hemF']) this.sp[b] = [0, 0, 0, 0];
    this.vel = new T.Vector3(); this.last = new T.Vector3(); this.headY = this.headX = 0; this.squash = 0; this.lean = 0; this.look = null; this.scale = spec.scale || 1; this.group.scale.setScalar(this.scale);
  }
  setBody(spec) {
    this.spec = spec; const held = this.held; if (this.mesh) { this.group.remove(this.mesh); this.skel.dispose(); }
    const geo = bodyGeometry({ species: spec.species, coat: spec.coat, outfit: spec.outfit, pants: spec.pants, boot: spec.boot, glove: spec.glove, scarf: spec.scarf, hat: spec.hat, hatC: spec.hatC, apron: spec.apron, bag: spec.bag, glasses: spec.glasses, crown: spec.crown, fur: spec.fur });
    this.bones = BONES.map(([n, par, x, y, z]) => { const b = new T.Bone(); b.name = n; const q = par >= 0 ? BONES[par] : [0, 0, 0, 0, 0]; b.position.set(x - q[2], y - q[3], z - q[4]); b.rotation.order = 'YXZ'; return b; });
    BONES.forEach(([, par], i) => { if (par >= 0) this.bones[par].add(this.bones[i]); });
    this.rest = this.bones.map(b => b.position.clone());
    this.mesh = new T.SkinnedMesh(geo, mats.body); this.mesh.add(this.bones[0]); this.mesh.updateMatrixWorld(true); this.skel = new T.Skeleton(this.bones); this.mesh.bind(this.skel); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.group.add(this.mesh);
    this.bones[B.handR].add(this.hand = new T.Group()); this.hand.position.set(0, -.18, -.12); if (held) this.hold(held);
  }
  hold(mesh) { if (this.held && this.held !== mesh) this.held.removeFromParent(); this.held = mesh || null; if (mesh) this.hand.add(mesh); }
  play(name, cb, item) { const g = GESTURES[name]; if (!g) { cb?.(); return; } this.capture(); this.g = { ...g, name, t: 0, cb, item, done: false }; if (item) { this.gi = item; this.hand.add(item); if (this.held) this.held.visible = false; } }
  endGesture() { const g = this.g; if (!g) return; this.capture(); this.g = null; if (!g.done) g.cb?.(); if (this.gi) { this.gi.removeFromParent(); this.gi = null; } if (this.held) this.held.visible = true; }
  capture() { this.rebase = true; }
  set(state) { if (state !== this.state) { this.state = state; this.rebase = true; } }
  update(dt, c = {}) {
    dt = Math.min(dt, .05); this.t += dt; const speed = c.speed || 0; this.k = clamp(speed / 12.5); this.phase += (c.stride ?? (speed > 14 ? 7 + speed * .36 : speed * .74)) * dt; const p = this.p.clear();
    const cx = { phase: this.phase, k: this.k, turn: c.turn || 0, pitch: c.pitch || 0 };
    const g = this.g; if (g) { g.t += dt; const u = g.t / g.d; if (!g.done && u >= g.hit) { g.done = true; g.cb?.(); } if (u >= 1) this.endGesture(); }
    if (this.g && !['drive', 'sit', 'sitground', 'swim'].includes(this.state)) { if (['wave', 'nod', 'give', 'get', 'eat', 'drink', 'bagout', 'toss', 'oh', 'heart'].includes(this.g.name)) { p.both('leg', .06, 0, .10).both('shin', -.12); } this.g.f(p, clamp(this.g.t / this.g.d)); }
    else { (POSES[this.state] || POSES.idle)(p, this.t, cx); if (this.g) { const i0 = B.armR * 3; for (let i = i0; i < i0 + 18; i++) p.a[i] *= .3; const save = [p.a[N * 3 + 1]]; const legs = p.a.slice(B.legR * 3, B.legR * 3 + 18); this.g.f(p, clamp(this.g.t / this.g.d)); p.a.set(legs, B.legR * 3); p.a[N * 3 + 1] = save[0]; } }
    if (c.airTilt) p.r('hips', c.airTilt);
    // inertie : au changement de pose, l'écart avec l'ancienne se résorbe en douceur
    if (this.rebase) { for (let i = 0; i < CH; i++) this.ofs[i] = this.prev[i] - p.a[i]; this.rebase = false; }
    const dk = Math.exp(-(c.snap || 13) * dt); for (let i = 0; i < CH; i++) { this.ofs[i] *= dk; this.prev[i] = p.a[i] + this.ofs[i]; }
    const a = this.prev, b = this.bones;
    this.lean = damp(this.lean, clamp(c.turn || 0, -1, 1) * .22 * clamp(speed / 14), 8, dt); this.squash = damp(this.squash, 0, 9, dt);
    for (let i = 0; i < N; i++) b[i].rotation.set(a[i * 3], a[i * 3 + 1], a[i * 3 + 2], 'YXZ');
    const PK = .62; b[1].position.set(this.rest[1].x + a[N * 3] * PK, this.rest[1].y + a[N * 3 + 1] * (a[N * 3 + 1] < 0 ? PK : 1), this.rest[1].z + a[N * 3 + 2] * PK);
    for (const [L, q] of [['armR', 1], ['armL', -1]]) { const r = b[B[L]].rotation, up = smooth(1.3, 2.6, r.x); r.z += up * .95 * q; } // bras levés : ils contournent la grosse tête b[0].rotation.z = -this.lean; const sq = this.squash; b[0].scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5);
    // regard : les yeux partent avant la tête
    const asleep = this.state === 'sleep' || c.asleep; let ty = 0, tx = 0; if (this.look && !asleep) { LOOK.copy(this.look); this.group.worldToLocal(LOOK); ty = clamp(wrapPi(Math.atan2(-LOOK.x, -LOOK.z)), -1, 1); tx = clamp(Math.atan2(LOOK.y - 3, Math.hypot(LOOK.x, LOOK.z)), -.5, .5); }
    this.headY = damp(this.headY, ty * .75, 5, dt); this.headX = damp(this.headX, tx * .7, 5, dt); b[B.head].rotation.y += this.headY; b[B.head].rotation.x += this.headX;
    this.gazeT -= dt; if (this.gazeT < 0) { this.gazeT = 1 + Math.random() * 1.6; this.gx = this.look ? 0 : (Math.random() - .5) * .16; this.gy = this.look ? 0 : (Math.random() - .5) * .08; }
    const ex = clamp(this.gx * .5 + (ty - this.headY) * .10, -.055, .055), ey = clamp(this.gy * .5 + (tx - this.headX) * .08, -.045, .045); for (const L of ['R', 'L']) { const e = b[B['eye' + L]], r = this.rest[B['eye' + L]]; e.position.x = damp(e.position.x, r.x - ex, 30, dt); e.position.y = damp(e.position.y, r.y + ey, 30, dt); }
    this.blink -= dt; if (this.blink < 0) { this.blinkT = .16; this.blink = Math.random() < .2 ? .25 : 2 + Math.random() * 4; } this.blinkT = Math.max(0, this.blinkT - dt);
    const joy = this.g && ['joy', 'heart', 'show', 'pet'].includes(this.g.name), lid = asleep ? 1 : this.blinkT > 0 ? sn(this.blinkT / .16 * Math.PI) : .02; for (const L of ['R', 'L']) { const q = b[B['lid' + L]].scale; if (lid < .12) q.setScalar(.01); else q.set(1, lid, 1); b[B['eye' + L]].scale.setScalar(joy && lid < .12 ? 1.07 : 1); }
    const br = (this.g?.name === 'oh' ? .16 : 0) + this.mood * .05 + (this.talk > 0 ? sn(this.t * 6) * .025 : 0); b[B.browR].position.y = this.rest[B.browR].y + br; b[B.browL].position.y = this.rest[B.browL].y + br; b[B.browR].rotation.z = -.22 + this.mood * .15; b[B.browL].rotation.z = .22 - this.mood * .15;
    this.talk = Math.max(0, this.talk - dt); const eating = this.g?.name === 'eat'; const mo = this.talk > 0 ? .5 + .6 * Math.abs(sn(this.t * 17 + sn(this.t * 5) * 2)) : eating ? .4 + .6 * Math.abs(sn(this.t * 20)) : joy ? 1.2 : this.g?.name === 'oh' ? 1.4 : .02; { const m = b[B.mouth], v = damp(m.scale.y, mo, 25, dt); m.scale.set(clamp(v * 2.2, .02, 1), v, clamp(v * 3, .02, 1)); }
    // ressorts : oreilles, queue, écharpe, sacoche, pans du manteau
    const gp = this.group.position, vx = (gp.x - this.last.x) / Math.max(dt, .001), vy = (gp.y - this.last.y) / Math.max(dt, .001), vz = (gp.z - this.last.z) / Math.max(dt, .001); this.last.copy(gp); const far = Math.abs(vx) + Math.abs(vz) > 200; const ry = this.group.rotation.y, cy = cs(ry), sy = sn(ry); const lx = far ? 0 : vx * cy - vz * sy, lz = far ? 0 : vx * sy + vz * cy, ly = far ? 0 : clamp(vy, -30, 30), bob = a[N * 3 + 1];
    const wag = (c.happy ? 1 : .35) * sn(this.t * (c.happy ? 11 : 2.2));
    const targ = { earR: [lz * .014 + ly * .010 + bob * .3, 0], earL: [lz * .014 + ly * .010 + bob * .3, 0], earR2: [lz * .024 + ly * .022, 0], earL2: [lz * .024 + ly * .022, 0], tail1: [lz * .010 + ly * .018, wag * .28 - lx * .01], tail2: [lz * .012 + ly * .02, wag * .32], tail3: [lz * .010 + ly * .02, wag * .35], scarf: [lz * -.052 + ly * .03 - .05, sn(this.t * 9) * clamp(speed / 20) * .25], scarf2: [lz * -.022 + ly * .02, sn(this.t * 9 - 1) * clamp(speed / 20) * .4], bag: [-lz * .010 + sn(this.phase * 2) * .06 * this.k, 0], hemB: [lz * -.026 + ly * .025 + (this.state === 'sit' || this.state === 'drive' ? 1.2 : 0), 0], hemF: [Math.max(a[B.legR * 3], a[B.legL * 3]) * .62, 0] };
    for (const n in this.sp) { const s = this.sp[n], t = targ[n]; s[1] += ((t[0] - s[0]) * 120 - s[1] * 9) * dt; s[0] = clamp(s[0] + s[1] * dt, -1.6, 1.6); s[3] += ((t[1] - s[2]) * 120 - s[3] * 9) * dt; s[2] = clamp(s[2] + s[3] * dt, -1, 1); const q = b[B[n]]; q.rotation.x += s[0]; q.rotation.y += s[2]; }
  }
  headWorld(v = new T.Vector3()) { return this.bones[B.head].getWorldPosition(v); }
  dispose() { this.group.removeFromParent(); this.skel.dispose(); }
}

// ---------- Bêtes : chiot, espèces à photographier, bébés ----------
const BB = [['root', -1, 0, 0, 0], ['body', 0, 0, 1, 0], ['head', 1, 0, 1.45, -.75], ['l1', 1, .3, .8, -.5], ['l2', 1, -.3, .8, -.5], ['l3', 1, .3, .8, .5], ['l4', 1, -.3, .8, .5], ['tail', 1, 0, 1.2, .8], ['wR', 1, .3, 1.2, 0], ['wL', 1, -.3, 1.2, 0], ['eR', 2, .3, 1.9, -.8], ['eL', 2, -.3, 1.9, -.8]];
const BI = Object.fromEntries(BB.map((b, i) => [b[0], i])), bCache = new Map();
function beastGeo(o) {
  const key = JSON.stringify(o); if (bCache.has(key)) return bCache.get(key); const k = new Kit(), { c, c2 = 0xffffff, c3 = 0x3a2a40, kind } = o, F = { mat: 'fur' }, on = (b, f) => { k.bone = BI[b]; f(); };
  const eyes = (x, y, z, r) => { for (const s of [1, -1]) { k.ball(r * 1.35, 0x2a1636, x * s, y, z, { n: 12, id: 50, sy: 1.2, sz: .8 }); k.ball(r * .50, 0xffffff, x * s + r * .35, y + r * .60, z - r * .85, { n: 8, id: 50, mat: 'glow' }); k.ball(r * .24, 0xffffff, x * s - r * .4, y - r * .5, z - r * .95, { n: 6, id: 50, mat: 'glow' }); } };
  if (kind === 'quad') { const L = o.len || 1, H = o.leg || 1, hd = o.head || 1;
    on('body', () => { k.ball(.62, c, 0, 1.1 + (H - 1) * .5, 0, { sx: .9, sy: .86, sz: 1.35 * L, n: 12, ...F, id: 1 }); k.ball(.45, c2, 0, .92 + (H - 1) * .5, -.12, { sx: .9, sy: .8, sz: 1.3 * L, ...F, id: 2 }); if (o.hump) k.ball(.62, c, 0, 1.9 + (H - 1) * .5, .1, { sy: 1.1, ...F, id: 1 }); if (o.spots) for (let i = 0; i < 8; i++) k.ball(.11, c2, ((i % 2) * 2 - 1) * .46, 1.25 + (H - 1) * .5 + (i % 3) * .12, -.6 * L + i * .17 * L, { n: 6, id: 3 }); if (o.shell) k.ball(.95, o.shell, 0, 1.15, .05, { sy: .72, sz: 1.15, flat: 1, n: 8 }); if (o.spikes) for (let i = 0; i < 22; i++) { const a = (i % 7) / 6 * 3 - 1.5, z = -.4 + (i / 7 | 0) * .4; k.cone(.16, .6, c3, Math.sin(a) * .55, 1.2 + Math.cos(a) * .5, z, { rz: -a, rx: .5, n: 5, id: 20 + i % 3 }); } });
    on('head', () => { const y = 1.68 + (H - 1) * .5, z = -.98 * L; if (H > 1.3 || o.neck) k.cap(.28, [0, 1.35 + (H - 1) * .5, -.55 * L], [0, y, z], c, { ...F, id: 1 }); k.ball(.56 * hd, c, 0, y, z, { ...F, id: 5, sx: 1.05 }); k.ball(.30 * hd, c2, 0, y - .16 * hd, z - .42 * hd, { sz: o.muz || 1.1, ...F, id: 6 }); k.ball(.11 * hd, 0x2a1c30, 0, y - .04 * hd, z - .42 * hd - .3 * hd * (o.muz || 1.1), { mat: 'gloss', n: 7 }); eyes(.30 * hd, y + .06 * hd, z - .43 * hd, .12 * hd); for (const s of [1, -1]) k.ball(.10 * hd, 0xff9aa0, .43 * hd * s, y - .12 * hd, z - .36 * hd, { n: 8, id: 5, sy: .65, sz: .6, ...F }); if (o.mask) for (const s of [1, -1]) k.ball(.2 * hd, c3, .27 * hd * s, y + .1 * hd, z - .36 * hd, { n: 8, id: 7 }); if (o.horn) for (const s of [1, -1]) { k.cap(.09, [.2 * s, y + .4 * hd, z], [.55 * s, y + 1.25, z + .25], o.horn, { r2: .05, n: 6 }); k.cap(.06, [.36 * s, y + .8, z + .1], [.86 * s, y + 1.05, z - .15], o.horn, { r2: .03, n: 5 }); k.cap(.06, [.5 * s, y + 1.1, z + .2], [.35 * s, y + 1.65, z + .1], o.horn, { r2: .03, n: 5 }); } if (o.collar) k.torus(.42, .11, o.collar, 0, y - .42, z + .30, { rx: 1.2, n: 12 }); });
    for (const [n, s] of [['eR', 1], ['eL', -1]]) on(n, () => { const y = 1.68 + (H - 1) * .5, z = -.98 * L; if (o.ear === 'long') k.cap(.13 * hd, [.2 * s, y + .4 * hd, z], [.32 * s, y + 1.25 * hd, z + .12], c, { r2: .1, ...F, id: 8 }); else if (o.ear === 'flop') k.ball(.27 * hd, c3, .54 * hd * s, y + .12 * hd, z + .06, { sx: .45, sy: 1.35, ...F, id: 8, rz: .25 * s }); else if (o.ear === 'big') k.cone(.34 * hd, .95 * hd, c, .42 * hd * s, y + .70 * hd, z, { rz: -.42 * s, sz: .5, ...F, id: 8, n: 6 }); else if (o.ear !== 'none') k.cone(.2 * hd, .42 * hd, c, .34 * hd * s, y + .5 * hd, z, { rz: -.3 * s, sz: .6, ...F, id: 8, n: 6 }); });
    for (const [n, x, z] of [['l1', .32, -.5], ['l2', -.32, -.5], ['l3', .32, .5], ['l4', -.32, .5]]) on(n, () => { k.cap(.19 * (o.thick || 1), [x, .85 + (H - 1) * .5, z * L], [x, .2, z * L], o.sock ? c3 : c, { r2: .17 * (o.thick || 1), ...F, id: 10 }); k.ball(.21 * (o.thick || 1), o.sock ? c3 : c2, x, .16, z * L - .06, { sy: .75, sz: 1.2, id: 11 }); });
    on('tail', () => { const y = 1.3 + (H - 1) * .5, z = .78 * L; if (o.tail === 'fluff') k.cap(.2, [0, y, z], [0, y + .55, z + .75], c, { r2: .34, ...F, id: 9 }); else if (o.tail === 'puff') k.ball(.24, c2, 0, y, z + .1, { ...F, id: 9 }); else if (o.tail === 'curl') { k.cap(.15, [0, y, z], [0, y + .5, z + .28], c, { ...F, id: 9 }); k.ball(.2, c2, 0, y + .62, z + .24, { ...F, id: 9 }); } else k.cap(.1, [0, y, z], [0, y - .2, z + .8], c, { r2: .06, ...F, id: 9 }); });
  } else if (kind === 'bird') { const L = o.leg || 1;
    on('body', () => { k.ball(.52, c, 0, .8 * L + .25, 0, { sx: .85, sy: .95, sz: 1.2, ...F, id: 1 }); k.ball(.38, c2, 0, .72 * L + .25, -.2, { sx: .9, ...F, id: 2 }); });
    on('head', () => { const y = .8 * L + .95 + (o.neck || 0); if (o.neck) k.cap(.14, [0, .8 * L + .4, -.3], [0, y, -.45], c, { ...F, id: 1 }); k.ball(.36, c, 0, y, -.45, { ...F, id: 5 }); eyes(.19, y + .06, -.72, .08); k.cone(.13, o.beak || .4, o.beakC || 0xffa62b, 0, y - .05, -.78 - (o.beak || .4) * .35, { rx: -Math.PI / 2, n: 6, sx: 1.2 }); if (o.crest) for (let i = 0; i < 3; i++) k.cone(.09, .5, o.crest, 0, y + .42 - i * .06, -.4 + i * .14, { rx: .4 + i * .3, n: 5 }); });
    for (const [n, x] of [['l1', .18], ['l2', -.18]]) on(n, () => { k.cap(.055, [x, .55 * L + .1, 0], [x, .08, 0], o.beakC || 0xffa62b, { n: 5 }); k.box(.26, .07, .36, o.beakC || 0xffa62b, x, .04, -.1, { b: .02 }); });
    for (const [n, s] of [['wR', 1], ['wL', -1]]) on(n, () => { k.ball(.5, o.wing || c, .52 * s, .85 * L + .25, .12, { sx: .24, sy: .62, sz: 1.2, ...F, id: 8 }); k.ball(.3, c3, .56 * s, .74 * L + .25, .52, { sx: .22, sy: .4, sz: 1.2, id: 9 }); });
    on('tail', () => k.box(.4, .1, .8, c3, 0, .85 * L + .2, .8, { rx: .25, b: .04 }));
  } else if (kind === 'fish') { on('body', () => { k.ball(.6, c, 0, 1, 0, { sx: .42 * (o.fat || 1), sy: .78 * (o.tall || 1), sz: 1.25 * (o.len || 1), id: 1, mat: 'gloss' }); k.ball(.5, c2, 0, .86, -.05, { sx: .43 * (o.fat || 1), sy: .6 * (o.tall || 1), sz: 1.15 * (o.len || 1), id: 2 }); eyes(.2, 1.12, -.5 * (o.len || 1), .09); k.extrude([[-.4, 0], [.35, 0], [.5, .5], [.0, .38]], .07, c3, 0, 1.38 * (o.tall || 1) * .95, .05, { ry: -Math.PI / 2 }); if (o.stripes) for (let i = 0; i < 3; i++) k.ball(.6, o.stripes, 0, 1, -.35 + i * .36, { sx: .44, sy: .74 - i * .1, sz: .13, id: 4 + i }); }); on('tail', () => k.extrude([[0, 0], [.6, .5], [.45, 0], [.6, -.5]], .08, c3, 0, 1, .66 * (o.len || 1), { ry: -Math.PI / 2 })); for (const [n, s] of [['wR', 1], ['wL', -1]]) on(n, () => k.extrude([[0, 0], [.45, -.12], [.35, -.35]], .06, c3, .22 * s, .92, -.1, { ry: s > 0 ? -.5 : Math.PI + .5 }));
  } else if (kind === 'crab') { on('body', () => { k.ball(.62, c, 0, .62, 0, { sx: 1.25, sy: .6, sz: .9, id: 1, mat: 'gloss' }); if (o.shell) { k.cone(.72, 1.2, o.shell, 0, 1.15, .32, { rx: .75, n: 9 }); k.torus(.45, .14, c2, 0, 1.0, .2, { rx: 2.2, n: 12 }); } for (const s of [1, -1]) { k.cap(.05, [.2 * s, .8, -.4], [.26 * s, 1.2, -.5], c, { n: 5 }); k.ball(.13, 0x1d1428, .26 * s, 1.25, -.52, { n: 7 }); } }); for (const [n, s] of [['wR', 1], ['wL', -1]]) on(n, () => { k.cap(.1, [.6 * s, .6, -.3], [.95 * s, .75, -.7], c, { n: 6 }); k.ball(.3, c, 1.0 * s, .85, -.85, { sx: .8, sz: 1.2, id: 8 }); k.cone(.12, .4, c2, 1.05 * s, 1.02, -1.15, { rx: -1.2, n: 5 }); }); for (const [n, s, z] of [['l1', 1, -.1], ['l2', -1, -.1], ['l3', 1, .3], ['l4', -1, .3]]) on(n, () => { k.cap(.08, [.6 * s, .5, z], [1.1 * s, .05, z + .05], c, { r2: .04, n: 5 }); k.cap(.08, [.6 * s, .5, z + .2], [1.05 * s, .05, z + .3], c, { r2: .04, n: 5 }); });
  } else if (kind === 'frog') { on('body', () => { k.ball(.55, c, 0, .55, 0, { sx: 1.1, sy: .75, sz: 1.1, id: 1, mat: 'gloss' }); k.ball(.42, c2, 0, .42, -.18, { sx: 1.1, sy: .7, id: 2 }); if (o.long) k.cap(.3, [0, .4, .3], [0, .25, 1.5], c, { r2: .07, id: 1 }); }); on('head', () => { k.ball(.42, c, 0, .82, -.42, { sx: 1.2, sy: .75, id: 5, mat: 'gloss' }); for (const s of [1, -1]) { k.ball(.17, c, .28 * s, 1.1, -.48, { id: 6 }); k.ball(.11, 0x1d1428, .29 * s, 1.12, -.6, { n: 7, id: 7 }); } }); for (const [n, x, z] of [['l1', .5, -.3], ['l2', -.5, -.3], ['l3', .55, .3], ['l4', -.55, .3]]) on(n, () => k.cap(.13, [x * .8, .45, z], [x * 1.3, .08, z - .1], c, { n: 6, id: 10 }));
  } else if (kind === 'fly') { on('body', () => { k.cap(.07, [0, 1, -.25], [0, 1, .3], c3, { n: 5 }); }); for (const [n, s] of [['wR', 1], ['wL', -1]]) on(n, () => { k.ball(.34, c, .36 * s, 1.02, -.12, { sy: .08, sz: 1.0, n: 9, id: 8 }); k.ball(.24, c2, .30 * s, 1.02, .28, { sy: .08, n: 8, id: 9 }); k.ball(.1, c3, .46 * s, 1.05, -.14, { sy: .1, n: 6, id: 10 }); }); }
  const g = k.build(true); bCache.set(key, g); return g;
}
export class Beast {
  constructor(o) {
    this.o = o; this.group = new T.Group(); this.bones = BB.map(([n, p, x, y, z]) => { const b = new T.Bone(), q = p >= 0 ? BB[p] : [0, 0, 0, 0, 0]; b.position.set(x - q[2], y - q[3], z - q[4]); return b; }); BB.forEach(([, p], i) => p >= 0 && this.bones[p].add(this.bones[i])); this.restY = this.bones[1].position.y;
    this.mesh = new T.SkinnedMesh(beastGeo(o), mats.body); this.mesh.add(this.bones[0]); this.mesh.updateMatrixWorld(true); this.skel = new T.Skeleton(this.bones); this.mesh.bind(this.skel); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.group.add(this.mesh); this.group.scale.setScalar(o.size || 1); this.ph = Math.random() * 9; this.t = Math.random() * 9; this.pose = 'stand'; this.hop = 0;
  }
  update(dt, speed, o = {}) {
    this.t += dt; const S = this.o.size || 1, b = this.bones, k = clamp(speed / (5 * S)); this.ph += dt * (speed > .3 ? 5 + speed * 1.1 / S : 0); const f = this.ph, s = sn(f), run = speed > 13; const kind = this.o.kind;
    const R = (n, x, y = 0, z = 0) => { const q = b[BI[n]].rotation; q.x = damp(q.x, x, 20, dt); q.y = damp(q.y, y, 20, dt); q.z = damp(q.z, z, 20, dt); };
    let by = 0, bx = 0; const fly = o.fly;
    if (kind === 'fish') { R('body', 0, sn(this.t * 7) * .16); R('tail', 0, sn(this.t * 7 - 1) * .5); R('wR', 0, sn(this.t * 5) * .4); R('wL', 0, -sn(this.t * 5) * .4); return; }
    if (kind === 'fly') { const w = o.rest ? 1.1 + sn(this.t * 2) * .2 : sn(this.t * 22) * 1.1; b[BI.wR].rotation.z = w; b[BI.wL].rotation.z = -w; b[1].position.y = this.restY; return; }
    if (this.pose === 'sit' && speed < .5) { bx = .5; by = -.18; R('l1', -.5); R('l2', -.5); R('l3', 1.1); R('l4', 1.1); R('head', -.35 + sn(this.t * 1.5) * .04, o.hy || 0); }
    else if (this.pose === 'sleep' && speed < .5) { by = -.55; R('l1', 1.4); R('l2', 1.4); R('l3', 1.4); R('l4', 1.4); R('head', -.5, .5); }
    else if (kind === 'bird') { if (fly) { R('l1', -1.1); R('l2', -1.1); bx = -.15; } else { R('l1', s * .9 * k); R('l2', -s * .9 * k); by = Math.abs(cs(f)) * .08 * k; } R('head', sn(this.t * 1.3) * .1 + (k ? sn(f * 2) * .15 : (sn(this.t * .7) > .7 ? -.9 : 0)), sn(this.t * .9) * .5 * (1 - k)); const w = fly ? sn(this.t * 15) * 1.0 : o.flap ? sn(this.t * 24) * .8 : 0; b[BI.wR].rotation.z = damp(b[BI.wR].rotation.z, fly ? 1.0 + w : w * .6, 30, dt); b[BI.wL].rotation.z = -b[BI.wR].rotation.z; }
    else if (kind === 'crab') { const q = sn(f * 2) * .5 * k; R('l1', q); R('l2', -q); R('l3', -q); R('l4', q); R('wR', sn(this.t * 2) * .2, 0, .2); R('wL', sn(this.t * 2 + 1) * .2, 0, -.2); }
    else if (run || kind === 'frog') { by = Math.max(0, sn(f)) * (kind === 'frog' ? .9 * k : .42); bx = cs(f) * .22 * k; R('l1', s * 1.0 * k); R('l2', s * .85 * k); R('l3', -s * 1.0 * k); R('l4', -s * .85 * k); R('head', -bx * .6, 0); }
    else { by = Math.abs(cs(f)) * .08 * k; R('l1', s * .75 * k); R('l4', s * .75 * k); R('l2', -s * .75 * k); R('l3', -s * .75 * k); R('head', o.sniff ? -.9 + sn(this.t * 9) * .08 : sn(this.t * 1.2) * .06, (o.hy || 0)); }
    if (this.shake > 0) { this.shake -= dt; b[1].rotation.z = sn(this.t * 45) * .28; } else b[1].rotation.z = 0;
    b[1].rotation.x = damp(b[1].rotation.x, bx, 14, dt); b[1].position.y = damp(b[1].position.y, this.restY + by, 20, dt);
    R('tail', sn(this.t * 2) * .08, sn(this.t * (o.happy ? 22 : 7)) * (o.happy ? .8 : .3)); const ef = sn(f * 2) * .3 * k; b[BI.eR].rotation.z = damp(b[BI.eR].rotation.z, -ef, 12, dt); b[BI.eL].rotation.z = -b[BI.eR].rotation.z;
  }
  dispose() { this.group.removeFromParent(); this.skel.dispose(); }
}
export const PUPPY = { kind: 'quad', c: 0xf4b04e, c2: 0xfff3dc, c3: 0xb5672f, ear: 'flop', tail: 'curl', head: 1.42, thick: 1.2, len: .74, muz: .8, collar: 0x14a49f, size: 1.15 };
export const CAMEL = { kind: 'quad', c: 0xe0a45e, c2: 0xf6d49c, c3: 0x8a5634, leg: 2.1, hump: 1, neck: 1, len: 1.25, thick: 1.05, size: 2.6, collar: 0xe0483e };

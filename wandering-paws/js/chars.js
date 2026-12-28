// Personnages : corps à squelette assemblés pièce à pièce, poses procédurales, visage vivant, ressorts.
import * as T from '../vendor/three.module.min.js';
import { Kit } from './kit.js';
import { mats } from './mats.js';
import { clamp, smooth, damp, wrapPi, TAU, hashStr } from './util.js';
import { BONES, B, HK, TK, EX, EY, N, CH, Pose, POSES, GESTURES, HITS, GAITS, rate, Follow, spring, pickIdle } from './anim.js';
import { makeEyes } from './face.js';
export { B };

const EZ = -.93;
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

export function bodyGeometry(o, far = 0) { // 0 : héros en gros plan, 1 : habitant, 2 : silhouette du lointain
  const key = JSON.stringify(o) + far; if (geoCache.has(key)) return geoCache.get(key);
  const S = SPECIES[o.species], fur = o.fur ?? S.fur, f2 = o.fur2 ?? S.fur2, dk = S.dark, coat = o.coat ?? COATS[0], coatD = shadeHex(coat, .66), pants = o.pants ?? 0x6378b8, boot = o.boot ?? 0xb8694a, outfit = o.outfit || 'hoodie', k = new Kit([1.25, .95, .55][far]);
  const F = { mat: 'fur' }, Cl = { mat: 'cloth' }, on = (b, f) => { k.bone = B[b]; f(); }, face = (b, f) => { k.bone = B[b]; k.at(HK[0], HK[1], HK[2], 0, HK[3]); f(); k.end(); }, tail = (b, f) => { k.bone = B[b]; k.at(TK[0], TK[1], TK[2], 0, TK[3]); f(); k.end(); };
  const puffy = outfit === 'puffer', tee = outfit === 'tee' || outfit === 'shirt', long = outfit === 'coat';
  // petites jambes, bottines rondes
  for (const [s, L] of [[1, 'R'], [-1, 'L']]) {
    k.hose([[.31 * s, .98, 0], [.335 * s, .66, 0], [.345 * s, .38, 0]], [.30, .31, .27], pants, { ...Cl, id: 5, sk: [[B['leg' + L], 0], [B['shin' + L], .58]], soft: .3, rings: 8 });
    on('shin' + L, () => { k.cap(.28, [.34 * s, .46, 0], [.35 * s, .34, 0], boot, { r2: .30, id: 6 }); k.torus(.29, .085, 0xfff0dc, .345 * s, .50, 0, { rx: Math.PI / 2, n: 12, ...F, id: 7 }); });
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
    const A = [[.42 * s, 1.80, 0], [.62 * s, 1.63, 0], [.78 * s, 1.42, 0], [.905 * s, 1.17, 0]], sk = [[B['arm' + L], 0], [B['fore' + L], .62]], q = puffy ? 1.14 : 1;
    if (tee) { k.hose(A, [.24, .245, .235, .24], fur, { ...F, id: 13, sk }); k.hose(A, [.30, .325, .33, .33], coat, { ...Cl, id: 12, sk, u1: .50, cap1: 0 }); k.torus(.31, .045, coatD, .70 * s, 1.535, 0, { bone: B['arm' + L], rx: Math.PI / 2, ry: 0, rz: .68 * s, n: 12, ...Cl, id: 14 }); }
    else k.hose(A, [.26 * q, .285 * q, .27 * q, .275], coat, { ...Cl, id: 12, sk });
    on('fore' + L, () => { if (!tee) k.torus(.25, .075, coatD, .905 * s, 1.18, 0, { rx: Math.PI / 2, rz: 0, n: 12, ...Cl, id: 14 }); });
    on('hand' + L, () => { const g = o.glove ?? fur; k.ball(.27, g, .95 * s, 1.02, -.02, { sx: .95, sy: 1.0, sz: 1.05, ...F, id: 13 }); k.ball(.11, g, .82 * s, 1.06, -.20, { ...F, n: 8, id: 13 }); });
  }
  // tête : une boule, des joues, un tout petit museau
  face('head', () => {
    k.ball(1, fur, 0, 3.95, 0, { sx: 1.17, sy: .98, sz: 1.02, n: 22, ...F, id: 40 });
    for (const s of [1, -1]) {
      k.ball(.50, fur, .60 * s, 3.56, -.34, { sx: 1.0, sy: .84, sz: 1.0, n: 14, ...F, id: 40 });
      k.ball(.215, 0xff7f8e, .80 * s, 3.43, -.70, { sx: 1.1, sy: .66, sz: .46, id: 40, ...F, shade: 0 });
      if (o.species !== 'lapin') k.cap(.030, [(EX + .27) * s, EY + .14, -.80], [(EX + .37) * s, EY + .20, -.715], 0x2f1a38, { r2: .012, n: 6, id: 50 }); // cil, relevé vers le haut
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
  for (const [s, L] of [[1, 'R'], [-1, 'L']]) {
    face('brow' + L, () => k.cap(.046, [.38 * s, 4.455, -.832], [.52 * s, 4.43, -.782], shadeHex(dk, 1.05), { r2: .036, n: 8, id: 40 }));
    const inner = 0xffa9a8;
    face('ear' + L, () => {
      if (o.species === 'renard') { k.cone(.48, .95, fur, .66 * s, 4.98, .04, { rz: -.30 * s, sz: .58, n: 12, ...F, id: 70 }); k.cone(.30, .64, 0xffe0cf, .65 * s, 4.92, -.13, { rz: -.30 * s, sz: .5, n: 10, id: 71 }); }
      if (o.species === 'biche') { k.ball(.5, fur, 1.10 * s, 4.42, .10, { sx: .98, sy: .46, sz: .40, rz: .22 * s, ...F, id: 70 }); k.ball(.36, inner, 1.13 * s, 4.43, -.04, { sx: .96, sy: .36, sz: .3, rz: .22 * s, id: 71 }); }
      if (o.species === 'loutre' || o.species === 'castor' || o.species === 'herisson') { k.ball(.32, fur, .84 * s, 4.62, -.02, { sz: .55, ...F, id: 70 }); k.ball(.20, inner, .85 * s, 4.62, -.17, { sz: .5, id: 71 }); }
    });
    if (o.species === 'lapin') face('ear' + L, () => { const T = s > 0 ? [.80, 5.80, .10] : [-1.10, 5.36, -.14], M = [.60 * s, 5.18, .08], sk = [[B['ear' + L], 0], [B['ear' + L + '2'], .5]], F2 = p => [p[0], p[1], p[2] - .13]; k.hose([[.42 * s, 4.60, .05], M, T], [.22, .295, .235], fur, { ...F, id: 70, sk, sq: .78 }); k.hose([[.45 * s, 4.78, .04], M, T].map(F2), [.12, .185, .13], inner, { id: 71, sk, sq: .8, u1: .94 }); });
  }
  face('mouth', () => { k.ball(.135, 0x7a2340, 0, 3.345, -1.155, { sx: 1.2, sy: 1.0, sz: .55, id: 47 }); k.ball(.08, 0xff8f9c, 0, 3.285, -1.205, { sx: 1.2, sy: .6, sz: .5, id: 47 }); });
  // queues douillettes
  const TS = [[B.tail1, 0], [B.tail2, .36], [B.tail3, .68]], th = (P, R, c, q) => tail('tail1', () => k.hose(P, R, c, { ...F, id: 80, sk: TS, ref: 'x', n: 13, rings: 14, soft: .17, ...q }));
  if (o.species === 'renard') { const P = [[0, 1.62, .36], [0, 1.80, .98], [0, 2.14, 1.56], [0, 2.86, 1.96]], R = [.15, .36, .52, .10]; th(P, R, fur, { u1: .70, cap1: 0 }); th(P, R, f2, { u0: .70, cap0: 0, id: 81 }); }
  else if (o.species === 'loutre') th([[0, 1.58, .34], [0, 1.52, 1.0], [0, 1.68, 1.55], [0, 2.02, 2.0]], [.31, .29, .21, .09], fur, {});
  else if (o.species === 'castor') { tail('tail1', () => k.cap(.18, [0, 1.62, .45], [0, 1.55, .85], dk, { ...F })); tail('tail2', () => { k.ball(.55, dk, 0, 1.60, 1.35, { sx: .92, sy: .24, sz: 1.2, id: 81 }); for (let i = 0; i < 3; i++) k.box(.7 - i * .1, .05, .06, shadeHex(dk, .75), 0, 1.74, 1.1 + i * .26, { b: .01 }); }); }
  else tail('tail1', () => k.ball(o.species === 'lapin' ? .36 : .25, f2, 0, 1.74, .60, { ...F, id: 80, sz: 1.1 }));
  if (o.scarf) { on('chest', () => k.torus(.56, .21, o.scarf, 0, 1.92, 0, { rx: Math.PI / 2 - .08, n: 18, ...Cl, id: 90 })); on('scarf', () => k.box(.36, .52, .13, o.scarf, .32, 1.66, .68, { rx: -.35, b: .05, ...Cl, id: 91 })); on('scarf2', () => { k.box(.38, .48, .13, o.scarf, .36, 1.24, .84, { rx: -.35, b: .05, ...Cl, id: 91 }); k.box(.40, .12, .15, 0xfff3dc, .36, 1.04, .92, { rx: -.35, b: .03, ...Cl }); }); }
  if (o.bag !== false) { on('chest', () => k.torus(.86, .05, 0x9a6448, 0, 1.44, 0, { rz: .80, ry: Math.PI / 2, n: 20, id: 95, sx: .84 })); on('bag', () => { k.box(.30, .50, .62, 0xd08c50, -.92, .98, .04, { b: .12 }); k.box(.35, .27, .66, 0xa8653c, -.93, 1.13, .04, { b: .10 }); k.ball(.07, 0xffcf4a, -1.12, 1.02, .04, { n: 7, mat: 'metal' }); }); }
  const g = k.build(true); geoCache.set(key, g); return g;
}
function aim(x, y, z) { const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(x, y, z).normalize()), 'YXZ'); return { rx: e.x, ry: e.y, rz: e.z }; }

const sn = Math.sin, cs = Math.cos, LOOK = new T.Vector3(), SEATED = ['drive', 'sit', 'sitground', 'swim', 'dive', 'ride', 'sled', 'surf', 'ski', 'climb', 'glide', 'sleep', 'fish'], MOVING = ['walk', 'run', 'carry', 'jump', 'fall', 'land'], HEADREST = BONES[B.head].slice(2);
const ARM0 = B.armR * 3, LEG0 = B.legR * 3;
export class Character {
  constructor(spec, npc) {
    this.npc = !!npc; this.spec = spec; this.group = new T.Group(); this.setBody(spec); this.p = new Pose(); this.prev = new Float32Array(CH); this.ofs = new Float32Array(CH); this.fol = new Follow(); this.state = 'idle'; this.t = Math.random() * 9; this.phase = 0; this.k = 0; this.steps = 0;
    this.seed = hashStr(JSON.stringify(spec)) % 100 / 100; this.blink = 1 + this.seed * 3; this.blinkT = 0; this.gazeT = 0; this.gx = this.gy = 0; this.talk = 0; this.mood = 0; this.sp = {}; for (const b of ['earR', 'earL', 'earR2', 'earL2', 'tail1', 'tail2', 'tail3', 'scarf', 'scarf2', 'bag', 'hemB', 'hemF']) this.sp[b] = [0, 0, 0, 0];
    this.last = new T.Vector3(); this.headY = this.headX = 0; this.S = [0, 0]; this.lean = 0; this.ax = [0, 0]; this.vs = [0, 0]; this.look = null; this.scale = spec.scale || 1; this.group.scale.setScalar(this.scale); this.hits = []; this.idleT = 3 + Math.random() * 5; this.earT = 2; this.f = { kR: 0, kL: 0, m: 0, pup: 1, spk: 0, br: 0, bt: 0 }; this.fx = null; this.quiet = false;
  }
  setBody(spec) {
    this.spec = spec; const held = this.held; if (this.mesh) { this.group.remove(this.mesh); this.skel.dispose(); this.eyes.material.dispose(); } this.gait = { ...(GAITS[spec.species] || GAITS.renard), ...this.pers };
    const q = { species: spec.species, coat: spec.coat, outfit: spec.outfit, pants: spec.pants, boot: spec.boot, glove: spec.glove, scarf: spec.scarf, hat: spec.hat, hatC: spec.hatC, apron: spec.apron, bag: spec.bag, glasses: spec.glasses, crown: spec.crown, fur: spec.fur }; this.q = q; this.near = bodyGeometry(q, this.npc ? 1 : 0); this.far = this.npc ? bodyGeometry(q, 2) : null;
    this.bones = BONES.map(([n, par, x, y, z]) => { const b = new T.Bone(); b.name = n; const q = par >= 0 ? BONES[par] : [0, 0, 0, 0, 0]; b.position.set(x - q[2], y - q[3], z - q[4]); b.rotation.order = 'YXZ'; return b; });
    BONES.forEach(([, par], i) => { if (par >= 0) this.bones[par].add(this.bones[i]); });
    this.rest = this.bones.map(b => b.position.clone());
    this.mesh = new T.SkinnedMesh(this.near, this.npc ? mats.folk : mats.body); this.mesh.add(this.bones[0]); this.mesh.updateMatrixWorld(true); this.skel = new T.Skeleton(this.bones); this.mesh.bind(this.skel); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 3, 0), 7); this.group.add(this.mesh);
    this.bones[B.head].add(this.eyes = makeEyes(HEADREST, HK, EX, EY, spec.fur ?? SPECIES[spec.species].fur, SPECIES[spec.species].eye)); this.bones[B.handR].add(this.hand = new T.Group()); this.hand.position.set(0, -.18, -.12); if (held) this.hold(held);
  }
  asNpc(r = Math.random) { const g = this.gait; this.pers = { freq: g.freq * (.9 + r() * .22), bounce: g.bounce * (.75 + r() * .6), sway: g.sway * (.7 + r() * .7) }; Object.assign(g, this.pers); this.lively = .6 + r() * .9; this.npc = true; this.near = bodyGeometry(this.q, 1); this.far = bodyGeometry(this.q, 2); this.mesh.geometry = this.near; this.mesh.material = mats.folk; this.eyes.material.uniforms.uCutK.value = 1; return this; } // un habitant s'efface s'il passe devant la caméra
  detail(d) { const g = d > 34 && this.far ? this.far : this.near; if (this.mesh.geometry !== g) this.mesh.geometry = g; }
  hold(mesh) { if (this.held && this.held !== mesh) this.held.removeFromParent(); this.held = mesh || null; if (mesh) this.hand.add(mesh); }
  play(name, cb, item) { const g = GESTURES[name]; if (!g) { cb?.(); return; } this.rebase = true; if (this.g) this.endGesture(); this.g = { ...g, name, t: 0, cb, item, done: false, e: 0 }; this.idleT = 4 + Math.random() * 5; if (item) { this.gi = item; this.hand.add(item); if (this.held) this.held.visible = false; } }
  endGesture() { const g = this.g; if (!g) return; this.rebase = true; this.g = null; if (!g.done) g.cb?.(); if (this.gi) { this.gi.removeFromParent(); this.gi = null; } if (this.held) this.held.visible = true; }
  set(state) { if (state !== this.state) { this.state = state; this.rebase = true; if (this.g?.rest) this.endGesture(); } }
  hit(name, k = 1) { const h = HITS[name]; if (h) this.hits.push({ f: h[1], d: h[0], t: 0, k }); }
  set squash(v) { this.S[0] = v; this.S[1] = 0; } get squash() { return this.S[0]; } // positif = tassé ; l'élan revient tout seul, avec rebond
  flick(k = 9) { const L = Math.random() < .5 ? 'R' : 'L'; this.sp['ear' + L][1] += k * (Math.random() < .5 ? 1 : -1); this.sp['ear' + L + '2'][1] += k; }
  update(dt, c = {}) {
    dt = Math.min(dt, .05); if (dt <= 0) return; this.t += dt; const speed = c.speed || 0, st = this.state; this.k = clamp(speed / 12.5); const ph = this.phase; this.phase += (c.stride ?? rate(this.gait, speed)) * dt; { const o = this.gait.bound && st === 'run' ? 0 : .5; if (Math.floor(ph / Math.PI + o) !== Math.floor(this.phase / Math.PI + o)) this.steps++; } const p = this.p.clear(), a = p.a;
    const cx = { phase: this.phase, k: this.k, turn: c.turn || 0, pitch: c.pitch || 0, vy: c.vy, gait: this.gait, sd: this.seed }, asleep = st === 'sleep' || c.asleep, still = st === 'idle' && speed < .5;
    // petite vie au repos
    if (still && !this.g && !(this.talk > 0) && !this.quiet) { this.idleT -= dt * (this.lively || 1); if (this.idleT < 0) { const n = pickIdle(Math.random, c.cold); if (!(this.held && ['stretch', 'scratch', 'wipe', 'peek'].includes(n))) { this.play(n); if (this.g) this.g.rest = 1; } this.idleT = 3.5 + Math.random() * 6.5; } }
    let g = this.g; if (g) { g.t += dt; const u = g.t / g.d; if (!g.done && u >= g.hit) { g.done = true; g.cb?.(); } for (; g.ev && g.e < g.ev.length && u >= g.ev[g.e][0]; g.e++) this.fx?.(g.ev[g.e][1]); if (u >= 1) this.endGesture(); g = this.g; }
    (POSES[st] || POSES.idle)(p, this.t, cx);
    if (g) { const u = clamp(g.t / g.d), e = 1 - smooth(0, .14, u) * (1 - smooth(.86, 1, u)) * .92; for (let i = ARM0; i < ARM0 + 18; i++) a[i] *= e; if (SEATED.includes(st) || MOVING.includes(st)) { const legs = a.slice(LEG0, LEG0 + 18), o = a.slice(N * 3, CH), hp = a.slice(3, 6); g.f(p, u); a.set(legs, LEG0); a.set(o, N * 3); a.set(hp, 3); p.spin = 0; } else g.f(p, u); }
    if (this.hits.length) this.hits = this.hits.filter(h => { h.t += dt; if (h.t >= h.d) return false; h.f(p, h.t / h.d, h.k); return true; });
    if (c.airTilt) p.r('hips', c.airTilt);
    // au changement de pose, l'écart avec l'ancienne se résorbe en douceur ; puis les ressorts donnent le retard et le rebond
    if (this.rebase) { for (let i = 0; i < CH; i++) this.ofs[i] = this.prev[i] - a[i]; this.rebase = false; }
    const dk = Math.exp(-(c.snap || 14) * dt); for (let i = 0; i < CH; i++) { this.ofs[i] *= dk; this.prev[i] = a[i] += this.ofs[i]; } this.fol.step(a, dt);
    const b = this.bones; for (let i = 0; i < N; i++) b[i].rotation.set(a[i * 3], a[i * 3 + 1], a[i * 3 + 2], 'YXZ');
    const PK = .62; b[1].position.set(this.rest[1].x + a[N * 3] * PK, this.rest[1].y + a[N * 3 + 1] * (a[N * 3 + 1] < 0 ? PK : 1), this.rest[1].z + a[N * 3 + 2] * PK);
    for (const [L, q] of [['R', 1], ['L', -1]]) { const A = b[B['arm' + L]], F = B['fore' + L], H = B['hand' + L], r = A.rotation; r.z += smooth(1.3, 2.6, r.x) * .80 * q; const up = smooth(-.45, .55, -cs(r.x) * cs(r.z)), e = 1 + up * 1.12; b[F].position.copy(this.rest[F]).multiplyScalar(e); b[H].position.copy(this.rest[H]).multiplyScalar(e); b[H].scale.setScalar(1 + up * .14); } // bras levés : souples comme du caoutchouc, ils s'allongent et contournent la grosse tête
    // vitesses dans le repère du corps : élan au départ, recul au freinage, penché dans les virages
    const gp = this.group.position, far = Math.abs(gp.x - this.last.x) + Math.abs(gp.z - this.last.z) > 6, ivx = far ? 0 : (gp.x - this.last.x) / dt, ivy = far ? 0 : (gp.y - this.last.y) / dt, ivz = far ? 0 : (gp.z - this.last.z) / dt; this.last.copy(gp); const ry = this.group.rotation.y, cy = cs(ry), sy = sn(ry), lx = ivx * cy - ivz * sy, lz = ivx * sy + ivz * cy, ly = clamp(ivy, -30, 30), bob = a[N * 3 + 1];
    const inert = ['drive', 'ride', 'sled', 'ski', 'surf'].includes(st) ? -.4 : SEATED.includes(st) ? 0 : 1; this.vs[0] = damp(this.vs[0], lx, 7, dt); this.vs[1] = damp(this.vs[1], lz, 7, dt); this.ax[0] = damp(this.ax[0], clamp((lz - this.vs[1]) * .024, -.24, .24) * inert, 16, dt); this.ax[1] = damp(this.ax[1], clamp((lx - this.vs[0]) * .018, -.2, .2) * inert, 16, dt);
    this.lean = damp(this.lean, st === 'walk' || st === 'run' || st === 'carry' ? clamp(c.turn || 0, -1, 1) * .30 * clamp(speed / 14) : 0, 9, dt);
    { const S = this.S, [m, n, o, q] = spring(23, .30, dt), x = S[0]; S[0] = x * m + S[1] * n; S[1] = x * o + S[1] * q; } const sq = clamp(this.S[0] + a[N * 3 + 3], -.30, .42); b[0].rotation.set(this.ax[0], p.spin, -this.lean - this.ax[1]); b[0].scale.set(1 + sq * .55, 1 - sq, 1 + sq * .55);
    // regard : les yeux partent avant la tête
    let ty = 0, tx = 0; if (this.look && !asleep && !g?.rest) { LOOK.copy(this.look); this.group.worldToLocal(LOOK); ty = clamp(wrapPi(Math.atan2(-LOOK.x, -LOOK.z)), -1.15, 1.15); tx = clamp(Math.atan2(LOOK.y - 3.6, Math.hypot(LOOK.x, LOOK.z)), -.5, .5); }
    this.headY = damp(this.headY, ty * .72, 6, dt); this.headX = damp(this.headX, tx * .7, 6, dt); const hr = b[B.head].rotation; hr.y += this.headY; hr.x += this.headX; hr.z -= this.headY * .10; b[B.chest].rotation.y += this.headY * .16;
    this.gazeT -= dt; if (this.gazeT < 0) { this.gazeT = .7 + Math.random() * 1.7; this.gx = (Math.random() - .5) * (this.look ? .06 : .30); this.gy = (Math.random() - .5) * (this.look ? .05 : .16); }
    this.face(dt, g, asleep, ty, tx, a);
    // ressorts : oreilles, queue, écharpe, sacoche, pans du manteau
    this.earT -= dt; if (this.earT < 0) { this.earT = 1.8 + Math.random() * 5; this.flick(); }
    const run = clamp(speed / 20), hs = c.happy || g?.face?.m, wag = (hs ? 1 : .42) * sn(this.t * (hs ? 11 : 2.2)), ss = S0(this), sgn = sn(this.phase) * this.k;
    const targ = { earR: [lz * .014 + ly * .012 + bob * .3 - ss, 0], earL: [lz * .014 + ly * .012 + bob * .3 - ss, 0], earR2: [lz * .024 + ly * .024 - ss * 1.6, 0], earL2: [lz * .024 + ly * .024 - ss * 1.6, 0], tail1: [lz * .010 + ly * .018 + ss * .6, wag * .30 - lx * .012 + sgn * .20], tail2: [lz * .012 + ly * .02, wag * .34 + sgn * .24], tail3: [lz * .010 + ly * .02, wag * .38 + sgn * .28], scarf: [lz * -.052 + ly * .03 - .05, sn(this.t * 9) * run * .25], scarf2: [lz * -.022 + ly * .02, sn(this.t * 9 - 1) * run * .4], bag: [-lz * .010 + sn(this.phase * 2) * .07 * this.k, 0], hemB: [lz * -.026 + ly * .025 + (st === 'sit' || st === 'drive' ? 1.2 : 0), 0], hemF: [Math.max(a[B.legR * 3], a[B.legL * 3]) * .62, 0] };
    const [m, n, o, q] = spring(11.5, .34, dt); for (const k in this.sp) { const s = this.sp[k], t = targ[k], e0 = s[0] - t[0], e1 = s[2] - t[1], v0 = s[1], v1 = s[3]; s[0] = clamp(t[0] + e0 * m + v0 * n, -1.6, 1.6); s[1] = e0 * o + v0 * q; s[2] = clamp(t[1] + e1 * m + v1 * n, -1, 1); s[3] = e1 * o + v1 * q; const r = b[B[k]].rotation; r.x += s[0]; r.y += s[2]; }
  }
  face(dt, g, asleep, ty, tx) {
    const f = this.f, F = g?.face, u = g ? g.t / g.d : 0, on = !!F && (F.win ? u > F.win[0] && u < F.win[1] : u > .06 && u < .90), D = (k, v, r = 16) => f[k] = damp(f[k], v, r, dt), W = on ? F : null, mood = this.mood;
    this.blink -= dt; if (this.blink < 0) { this.blinkT = .17; this.blink = Math.random() < .22 ? .24 : 1.8 + Math.random() * 3.6; } this.blinkT = Math.max(0, this.blinkT - dt); const bl = this.blinkT > 0 ? Math.min(1, sn(this.blinkT / .17 * Math.PI) * 1.25) : 0;
    D('m', W?.m ?? 0, 22); D('kR', asleep ? 1 : W?.k ?? 0, 20); D('kL', asleep ? 1 : W?.k ?? 0, 20); D('pup', (W?.wide ?? 1) * (this.look ? 1.06 : 1), 12); D('spk', W?.spk || mood > 1.5 ? 1 : 0, 14); D('br', W?.br || 0, 16); D('bt', W?.bt || 0, 12);
    const q = this.eyes.material.uniforms, talk = this.talk > 0; q.uK.value.set(Math.max(f.kR, bl), Math.max(f.kL, bl)); q.uJoy.value = f.m * smooth(.05, .3, Math.max(f.kR, f.kL)); q.uPup.value = f.pup; q.uSpk.value = f.spk; q.uGz.value.set(damp(q.uGz.value.x, clamp(this.gx * .5 - (ty - this.headY) * .34, -.20, .20), 32, dt), damp(q.uGz.value.y, clamp(this.gy * .5 + (tx - this.headX) * .3, -.14, .14), 32, dt));
    const b = this.bones, br = f.br * .085 + mood * .05 + (talk ? sn(this.t * 6) * .03 + Math.abs(sn(this.t * 2.1)) * .03 : 0) - bl * .03 - (asleep ? .05 : 0); for (const [L, s] of [['browR', 1], ['browL', -1]]) { b[B[L]].position.y = this.rest[B[L]].y + br; b[B[L]].rotation.z = (-.22 + mood * .15 - f.bt * .30 - f.br * .05) * s; }
    this.talk = Math.max(0, this.talk - dt); const eat = g?.name === 'eat', mo = talk ? .35 + .75 * Math.abs(sn(this.t * 17 + sn(this.t * 5) * 2)) : eat ? .4 + .6 * Math.abs(sn(this.t * 20)) : W?.mo ? W.mo : .02, m = b[B.mouth], v = damp(m.scale.y, mo, 25, dt); m.scale.set(clamp(v * 2.2, .02, 1), v, clamp(v * 3, .02, 1));
  }
  headWorld(v = new T.Vector3()) { return this.bones[B.head].getWorldPosition(v); }
  dispose() { this.group.removeFromParent(); this.skel.dispose(); this.eyes.material.dispose(); }
}
const S0 = c => clamp(c.S[1] * .03, -.35, .35); // les oreilles répondent à l'écrasement

// ---------- Bêtes : chiot, espèces à photographier, bébés ----------
const BB = [['root', -1, 0, 0, 0], ['body', 0, 0, 1, 0], ['head', 1, 0, 1.45, -.75], ['l1', 1, .3, .8, -.5], ['l2', 1, -.3, .8, -.5], ['l3', 1, .3, .8, .5], ['l4', 1, -.3, .8, .5], ['tail', 1, 0, 1.2, .8], ['wR', 1, .3, 1.2, 0], ['wL', 1, -.3, 1.2, 0], ['eR', 2, .3, 1.9, -.8], ['eL', 2, -.3, 1.9, -.8]];
const BI = Object.fromEntries(BB.map((b, i) => [b[0], i])), bCache = new Map();
function beastGeo(o) {
  const key = JSON.stringify(o); if (bCache.has(key)) return bCache.get(key); const k = new Kit(o.collar && o.ear === 'flop' ? 1.35 : 1), { c, c2 = 0xffffff, c3 = 0x3a2a40, kind } = o, F = { mat: 'fur' }, on = (b, f) => { k.bone = BI[b]; f(); };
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
    const g = beastGeo(o); if (!g.boundingSphere) g.computeBoundingSphere(); this.mesh = new T.SkinnedMesh(g, mats.body); this.mesh.add(this.bones[0]); this.mesh.updateMatrixWorld(true); this.skel = new T.Skeleton(this.bones); this.mesh.bind(this.skel); this.mesh.boundingSphere = g.boundingSphere.clone(); this.mesh.boundingSphere.radius *= 1.6; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.group.add(this.mesh); this.group.scale.setScalar(o.size || 1); this.ph = Math.random() * 9; this.t = Math.random() * 9; this.pose = 'stand'; this.hop = 0;
    this.ear = [0, 0, 0, 0]; this.tl = [0, 0, 0, 0]; this.S = [0, 0]; this.lastY = 0; this.ly = 0; this.lv = 0; this.tilt = 0; this.trick = null; this.flickT = 1; this.vk = 0;
  }
  do(name, d) { this.trick = { name, d, t: 0 }; } // petite action : saut, invitation à jouer, étirement, creuser, tourner
  squash(v) { this.S[0] = v; this.S[1] = 0; }
  update(dt, speed, o = {}) {
    dt = Math.min(dt, .08); if (dt <= 0) return; this.t += dt; const S = this.o.size || 1, b = this.bones, t = this.t, kind = this.o.kind, fly = o.fly; this.vk = damp(this.vk, speed, 9, dt); const v = this.vk, k = clamp(v / (5 * S)), g = clamp((v / S - 8) / 5); this.ph += dt * (v > .3 ? (5 + v * 1.1 / S) * (1 - g) + (8.5 + v * .38 / S) * g : 0); const f = this.ph, s = sn(f);
    const R = (n, x, y = 0, z = 0, w = 20) => { const q = b[BI[n]].rotation; q.x = damp(q.x, x, w, dt); q.y = damp(q.y, y, w, dt); q.z = damp(q.z, z, w, dt); };
    if (kind === 'fish') { const w = 5 + v * .6; R('body', sn(t * 1.3) * .06, sn(t * w) * .18, sn(t * .9) * .08); R('tail', 0, sn(t * w - 1.2) * .6, 0, 40); R('wR', 0, sn(t * 5) * .4); R('wL', 0, -sn(t * 5) * .4); return; }
    if (kind === 'fly') { const w = o.rest ? 1.1 + sn(t * 2) * .2 : sn(t * 20) * 1.1 + .25; b[BI.wR].rotation.z = w; b[BI.wL].rotation.z = -w; b[1].position.y = this.restY - cs(t * 20) * .07; b[1].rotation.set(.12 + sn(t * 2.1) * .1, 0, sn(t * 1.7) * .15); return; }
    let by = 0, bx = 0, bz = 0, sq = sn(t * 2.3) * .012, hx = sn(t * 1.2) * .06, hy = o.hy || 0, hz = this.tilt; const L = [0, 0, 0, 0], tr = this.trick;
    if (kind === 'bird') { if (fly) { L[0] = L[1] = -1.1; bx = -.15 + sn(t * 15) * .05; by = -cs(t * 15) * .12; } else { L[0] = s * .9 * k; L[1] = -s * .9 * k; by = Math.abs(cs(f)) * .10 * k; bz = cs(f) * .10 * k; } hx = sn(t * 1.3) * .1 + (k > .2 ? sn(f * 2) * .22 : sn(t * .7) > .7 ? -.9 - Math.max(0, sn(t * 13)) * .25 : 0); hy = k > .2 ? 0 : Math.round(sn(t * .9) * 1.6) * .42; const w = fly ? 1 + sn(t * 15) : o.flap ? sn(t * 24) * .5 : 0; b[BI.wR].rotation.z = damp(b[BI.wR].rotation.z, w, 34, dt); b[BI.wL].rotation.z = -b[BI.wR].rotation.z; }
    else if (kind === 'crab') { const q = sn(f * 2) * .5 * k; L[0] = q; L[1] = -q; L[2] = -q; L[3] = q; bz = sn(f * 2) * .08 * k; by = Math.abs(cs(f * 2)) * .05 * k; R('wR', sn(t * 2) * .2 - Math.max(0, sn(t * .8)) * .3, 0, .2); R('wL', sn(t * 2 + 1) * .2 - Math.max(0, sn(t * .8 + 2)) * .3, 0, -.2); }
    else if (kind === 'frog') { const h = Math.max(0, s); by = h * .9 * k; bx = cs(f) * .3 * k; L[0] = L[1] = -h * .9 * k; L[2] = L[3] = h * 1.3 * k; hx = -bx * .5; sq += (k > .1 ? (s < 0 ? .14 * -s : -.10 * s) * k : Math.max(0, sn(t * 5)) * .03); }
    else if (this.pose === 'sit' && v < .5) { bx = .5; by = -.18; L[0] = L[1] = -.5; L[2] = L[3] = 1.1; hx = -.35 + sn(t * 1.5) * .04; }
    else if (this.pose === 'sleep' && v < .5) { by = -.55; L.fill(1.4); hx = -.5; hy = .5; sq = sn(t * 1.6) * .035; }
    else { // du trot au galop : le corps se plie, s'étire et retombe
      const h = Math.max(0, sn(f)), fl = cs(f); by = Math.abs(cs(f)) * .10 * k * (1 - g) + h * .48 * g; bx = fl * .26 * g; bz = cs(f) * .05 * k * (1 - g); sq += (.05 * k * (Math.abs(s) ** 4 - .4)) * (1 - g) + (Math.max(0, -sn(f)) * .13 - h * .07) * g; const w = .80 * k * (1 - g); L[0] = s * w + sn(f + .35) * 1.15 * g; L[3] = s * w - sn(f - .2) * 1.05 * g; L[1] = -s * w + sn(f) * 1.0 * g; L[2] = -s * w - sn(f) * 1.15 * g; hx = o.sniff ? -.9 + sn(t * 9) * .10 : hx * (1 - k) + sn(f * 2 + .6) * .06 * k * (1 - g) - bx * .75; }
    if (tr) { tr.t += dt; const u = tr.t / tr.d, e = smooth(0, .15, u) * (1 - smooth(.82, 1, u)); if (u >= 1) this.trick = null; else if (tr.name === 'hop') { const q = u * 2 % 1, h = sn(clamp((q - .2) / .7) * Math.PI); by += h * .75; sq += .16 * smooth(0, .1, q) * (1 - smooth(.12, .25, q)) - .08 * h; L[0] = L[1] = -h * .7; L[2] = L[3] = h * .7; hx += h * .3; } else if (tr.name === 'bow') { bx -= .62 * e; by -= .22 * e; L[0] += 1.25 * e; L[1] += 1.25 * e; L[2] += .62 * e; L[3] += .62 * e; hx += .62 * e; bz += sn(t * 15) * .06 * e; } else if (tr.name === 'dig') { bx -= .3 * e; L[0] += sn(t * 26) * .9 * e; L[1] -= sn(t * 26) * .9 * e; hx -= .35 * e; } else if (tr.name === 'spin') { b[0].rotation.y = TAU * 2 * smooth(.05, .95, u); by += Math.abs(sn(u * 22)) * .18 * e; } else if (tr.name === 'scratch') { bx += .45 * e; L[2] = 1.1 * e; L[3] = (1.7 + sn(t * 34) * .28) * e; hz += .55 * e; hx -= .2 * e; bz += .12 * e + sn(t * 34) * .02 * e; } } if (!this.trick) b[0].rotation.y = 0;
    for (let i = 0; i < 4; i++) R('l' + (i + 1), L[i], 0, 0, 26); R('head', hx, hy, hz, 13);
    if (this.shake > 0) { this.shake -= dt; const e = clamp(this.shake * 3) * clamp((1 - this.shake) * 6 + .2); bz = sn(t * 45) * .30 * e; b[BI.head].rotation.z = sn(t * 45 - 1) * .55 * e; } { const w = this.shake > 0 ? 60 : 16; b[1].rotation.x = damp(b[1].rotation.x, bx, w, dt); b[1].rotation.z = damp(b[1].rotation.z, bz, w, dt); } b[1].position.y = damp(b[1].position.y, this.restY + by, 26, dt);
    // ressorts : écrasement, oreilles et queue suivent avec retard
    const y = this.group.position.y + b[1].position.y * S, yaw = this.group.rotation.y, vy = clamp((y - this.lastY) / dt / S, -14, 14), wy = clamp(wrapPi(yaw - (this.ly ?? yaw)) / dt, -8, 8); this.lastY = y; this.ly = yaw; { const [m, n, p, q] = spring(22, .3, dt), x = this.S[0]; this.S[0] = x * m + this.S[1] * n; this.S[1] = x * p + this.S[1] * q; } sq = clamp(sq + this.S[0], -.25, .35); b[1].scale.set(1 + sq * .5, 1 - sq, 1 + sq * .4); b[BI.head].scale.set(1 / (1 + sq * .5), 1 / (1 - sq), 1 / (1 + sq * .4));
    this.flickT -= dt; if (this.flickT < 0) { this.flickT = 1.5 + Math.random() * 4; this.ear[Math.random() < .5 ? 1 : 3] += 9; } const floppy = this.o.ear === 'flop' ? 1 : .35, lift = clamp(-vy * .11, -.35, 1.1) * floppy + g * .25 * floppy, [m, n, p, q] = spring(this.o.ear === 'flop' ? 13 : 20, .28, dt); for (const i of [0, 2]) { const E = this.ear, e = E[i] - lift, u = E[i + 1]; E[i] = lift + e * m + u * n; E[i + 1] = e * p + u * q; } b[BI.eR].rotation.set(-v * .012 * floppy, 0, clamp(this.ear[0], -.6, 1.5)); b[BI.eL].rotation.set(-v * .012 * floppy, 0, -clamp(this.ear[2], -.6, 1.5));
    const wag = o.happy ? sn(t * 21) * .85 : sn(t * (2.5 + v * .3)) * .30, T = this.tl, a0 = wag - wy * .10, a1 = clamp(-vy * .05, -.5, .5) + (o.happy ? .15 : 0); for (const [i, a] of [[0, a0], [2, a1]]) { const e = T[i] - a, u = T[i + 1], z = spring(26, .4, dt); T[i] = a + e * z[0] + u * z[1]; T[i + 1] = e * z[2] + u * z[3]; } if (o.happy && !k) b[1].rotation.y = damp(b[1].rotation.y, -wag * .14, 24, dt); else b[1].rotation.y = damp(b[1].rotation.y, 0, 10, dt); if (kind !== 'frog' && kind !== 'crab') b[BI.tail].rotation.set(T[2], T[0], -T[0] * .35);
  }
  dispose() { this.group.removeFromParent(); this.skel.dispose(); }
}
export const PUPPY = { kind: 'quad', c: 0xf4b04e, c2: 0xfff3dc, c3: 0xb5672f, ear: 'flop', tail: 'curl', head: 1.42, thick: 1.2, len: .74, muz: .8, collar: 0x14a49f, size: 1.15 };
export const CAMEL = { kind: 'quad', c: 0xe0a45e, c2: 0xf6d49c, c3: 0x8a5634, leg: 2.1, hump: 1, neck: 1, len: 1.25, thick: 1.05, size: 2.6, collar: 0xe0483e };

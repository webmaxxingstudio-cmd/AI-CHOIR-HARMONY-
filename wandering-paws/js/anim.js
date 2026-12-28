// Le mouvement : squelette, démarches de chaque espèce, poses, gestes, vie au repos et ressorts.
import { clamp, smooth, TAU } from './util.js';
// nom, parent, position au repos (avant = -z, droite = +x)
// Proportions toutes rondes : la tête fait la moitié du personnage. HK place les éléments du visage, TK ceux de la queue.
export const HK = [0, -2.00, 0, 1.28], TK = [0, -.92, .06, 1.12], EX = .47, EY = 3.80; // yeux : écartés et bas, c'est ce qui rend la bouille innocente
const hd = (n, par, x, y, z) => [n, par, x * HK[3], y * HK[3] + HK[1], z * HK[3]], tl = (n, par, y, z) => [n, par, 0, y * TK[3] + TK[1], z * TK[3] + TK[2]];
export const BONES = [['root', -1, 0, 0, 0], ['hips', 0, 0, 1.00, 0], ['chest', 1, 0, 1.30, 0], ['head', 2, 0, 2.02, -.03],
['armR', 2, .56, 1.78, 0], ['foreR', 4, .78, 1.42, 0], ['handR', 5, .92, 1.12, 0], ['armL', 2, -.56, 1.78, 0], ['foreL', 7, -.78, 1.42, 0], ['handL', 8, -.92, 1.12, 0],
['legR', 1, .33, .86, 0], ['shinR', 10, .34, .52, 0], ['footR', 11, .35, .22, 0], ['legL', 1, -.33, .86, 0], ['shinL', 13, -.34, .52, 0], ['footL', 14, -.35, .22, 0],
tl('tail1', 1, 1.72, .46), tl('tail2', 16, 1.86, 1.15), tl('tail3', 17, 2.20, 1.80), hd('earR', 3, .56, 4.70, .02), hd('earR2', 19, .70, 5.15, .04), hd('earL', 3, -.56, 4.70, .02), hd('earL2', 21, -.70, 5.15, .04),
hd('browR', 3, .46, 4.40, -.93), hd('browL', 3, -.46, 4.40, -.93), hd('mouth', 3, 0, 3.40, -1.12), ['scarf', 2, .30, 1.86, .56], ['scarf2', 26, .36, 1.45, .74], ['bag', 1, -.86, 1.06, .05], ['hemB', 1, 0, 1.10, .44], ['hemF', 1, 0, 1.10, -.44]];
export const B = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
export const N = BONES.length, CH = N * 3 + 4; // + décalage x,y,z et écrasement
export class Pose {
  constructor() { this.a = new Float32Array(CH); this.spin = 0; }
  clear() { this.a.fill(0); this.spin = 0; return this; }
  r(b, x, y = 0, z = 0) { const i = B[b] * 3; this.a[i] += x; this.a[i + 1] += y; this.a[i + 2] += z; return this; }
  both(b, x, y = 0, z = 0) { this.r(b + 'R', x, y, z); return this.r(b + 'L', x, -y, -z); }
  off(x, y, z = 0) { this.a[N * 3] += x; this.a[N * 3 + 1] += y; this.a[N * 3 + 2] += z; return this; }
  sq(v) { this.a[N * 3 + 3] += v; return this; }
}
const sn = Math.sin, cs = Math.cos, ab = Math.abs, mx = Math.max, PI = Math.PI;
export const bump = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));
// arrivée avec léger dépassement puis retour : la main qui dépasse, le corps qui rebondit
const back = (u, a, b) => { const t = clamp((u - a) / (b - a)); return 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; };

// ---------- Démarches ----------
export const GAITS = {
  renard: { sway: .8, bounce: 1, arm: 1, knee: 1, freq: 1 }, lapin: { sway: .6, bounce: 1.5, arm: .9, knee: 1.1, freq: 1, bound: 1 }, loutre: { sway: 1.9, bounce: .8, arm: .85, knee: .9, freq: 1 },
  herisson: { sway: 1.2, bounce: .85, arm: .6, knee: .85, freq: 1.22 }, castor: { sway: 1.6, bounce: 1.25, arm: 1.1, knee: 1, freq: .92 }, biche: { sway: .45, bounce: 1.3, arm: .7, knee: 1.45, freq: .96 }
};
export const rate = (g, v) => (v > 14 ? g.bound ? 6.4 + v * .16 : 7 + v * .36 : v * .74) * g.freq; // un tour = deux pas
function legs(p, f, A, K, lift) { for (const [L, o] of [['R', 0], ['L', PI]]) { const s = sn(f + o), c = cs(f + o), sw = mx(0, cs(f + o + .3)) ** 1.25, leg = lift + s * A, shin = -.10 - K * sw, st = smooth(.25, -.35, c); p.r('leg' + L, leg, 0, L === 'R' ? .05 : -.05).r('shin' + L, shin).r('foot' + L, st * (-(leg + shin) * .8) + (1 - st) * (-.30 + .65 * mx(0, s))); } }
export const POSES = {
  idle(p, t, c) { // respire, change de jambe d'appui, laisse la tête suivre
    const b = sn(t * 2.0 + c.sd * 6), w = sn(t * .55 + c.sd * 9) + .35 * sn(t * .93 + c.sd * 4), e = clamp(w * 1.4, -1, 1); p.both('arm', .05 + b * .035, 0, .20 + b * .03).both('fore', .32 + b * .02).r('hips', 0, e * .05, -e * .045).r('chest', -.02 + b * .025, -e * .04, e * .06).r('head', .02 - b * .02, sn(t * .4 + c.sd * 5) * .07, -e * .055).r('legR', .05, 0, .10 + mx(0, e) * .05).r('legL', .05, 0, -.10 - mx(0, -e) * .05).r('shinR', -.10 - mx(0, -e) * .16).r('shinL', -.10 - mx(0, e) * .16).both('foot', .05).off(e * .07, -.025 + b * .012).sq(-b * .013);
  },
  walk(p, t, c) {
    const f = c.phase, s = sn(f), q = cs(f), k = c.k, g = c.gait, W = g.sway, ct = ab(s) ** 4; legs(p, f, .70 * k, 1.0 * g.knee * k, .03);
    p.r('hips', -.03 * k, s * .14 * k, q * .075 * W * k).r('chest', -.07 * k, -s * .27 * k, -q * .10 * W * k).r('head', .05 * k - ab(q) * .05 * k, s * .11 * k, -q * .04 * W * k).r('armR', -s * .78 * k * g.arm, 0, .19).r('armL', s * .78 * k * g.arm, 0, -.19).r('foreR', .42 + .35 * mx(0, -s) * k).r('foreL', .42 + .35 * mx(0, s) * k).off(-q * .085 * W * k, ab(q) ** .8 * .17 * g.bounce * k - .06).sq((ct * .062 - .030) * k * g.bounce);
  },
  run(p, t, c) {
    const f = c.phase, g = c.gait; if (g.bound) { // le lapin court en bonds
      const u = ((f / PI) % 1 + 1) % 1, h = sn(u * PI), r = smooth(.04, .74, u) * (1 - smooth(.88, 1, u)); p.both('leg', -.80 + r * 1.95, 0, .10).both('shin', -.35 - h * 1.25 + r * .25).both('foot', -.45 + r * .75).both('arm', 1.25 - r * 1.75, 0, .38 + h * .25).both('fore', 1.0).r('hips', -.42 + r * .30).r('chest', -.10 - h * .10).r('head', .40 - r * .22).off(0, h * .92 - .26).sq(.17 * (1 - h) ** 3 - .075 * h); return;
    }
    const s = sn(f), q = cs(f), W = g.sway, ct = ab(s) ** 5; legs(p, f, 1.08, 1.55 * g.knee, .20);
    p.r('hips', -.23, s * .20, q * .07 * W).r('chest', -.16, -s * .42, -q * .10 * W).r('head', .30 - ab(q) * .06, s * .20, -q * .03 * W).r('armR', -.10 - s * 1.12 * g.arm, 0, .34).r('armL', -.10 + s * 1.12 * g.arm, 0, -.34).both('fore', 1.35).off(-q * .06 * W, ab(q) ** .85 * .42 * g.bounce - .19).sq((ct * .105 - .055 * ab(q)) * g.bounce);
  },
  jump(p, t, c) { // un seul arc : détente, groupé au sommet, jambes tendues vers le sol
    const v = clamp((c.vy ?? 10) / 17, -1.3, 1), up = smooth(.35, .95, v), tk = 1 - smooth(.10, .75, ab(v - .05)), dn = smooth(-.15, -.95, v), w = sn(t * 19) * .16 * dn; p.both('leg', -.18 * up + 1.10 * tk + .30 * dn, 0, .06 + .20 * dn).both('shin', -.22 * up - 1.65 * tk - .45 * dn).both('foot', -.65 * up + .1 * tk + .30 * dn).both('arm', 2.55 * up + 1.0 * tk + .25 * dn, 0, .25 * up + .85 * tk + 1.75 * dn + w).both('fore', .25 + .55 * tk + .2 * dn).r('chest', .08 * up - .16 * tk - .10 * dn).r('head', -.16 * up + .10 * tk - .10 * dn).sq(-.11 * up + .05 * tk - .08 * dn);
  },
  fall(p, t, c) { POSES.jump(p, t, c.vy === undefined ? { ...c, vy: -12 } : c); },
  land(p, t) { p.both('leg', 1.05, 0, .34).both('shin', -1.5).both('foot', .45).both('arm', -.55, 0, .95).both('fore', .45).r('chest', -.42).r('head', .38).off(0, -.62); },
  glide(p, t, c) { const T = c.turn || 0; p.r('hips', -.95 + sn(t * 1.6) * .06, 0, -T * .55).both('leg', -.18, 0, .12).both('shin', -.28).both('arm', 2.75, 0, .42).both('fore', .12).r('armR', -T * .25).r('armL', T * .25).r('head', .78, -T * .35).r('legR', sn(t * 3.1) * .16).r('legL', -sn(t * 3.1) * .16).off(0, sn(t * 1.6) * .10); },
  swim(p, t, c) { const f = t * (c.k > .1 ? 6 : 2.6), s = sn(f); if (c.k > .1) p.r('hips', -1.22, 0, s * .10).r('chest', 0, s * .16).r('head', .95, -s * .10).r('armR', 1.6 + s * 1.5, 0, .4).r('armL', 1.6 - s * 1.5, 0, -.4).both('fore', .35).r('legR', sn(f * 1.6) * .5).r('legL', -sn(f * 1.6) * .5).both('shin', -.3).off(0, -.35 + ab(s) * .10); else p.r('hips', -.15, s * .06).both('arm', .5, s * .55, 1.1).both('fore', .5).r('legR', .4 + s * .45).r('legL', .4 - s * .45).both('shin', -.7).r('head', .05, 0, s * .05).off(0, -.6 + sn(t * 2) * .10); },
  dive(p, t, c) { const f = t * 5; p.r('hips', -1.35 + (c.pitch || 0), 0, sn(f * .8) * .06).r('head', .75).both('arm', 1.4 + sn(f * .8) * 1.1, 0, .7).both('fore', .2).r('legR', sn(f * 1.6) * .55).r('legL', -sn(f * 1.6) * .55).both('shin', -.25); },
  climb(p, t, c) { const f = c.phase * .8, s = sn(f); p.r('armR', 2.6 + s * .5, 0, .2).r('armL', 2.6 - s * .5, 0, -.2).both('fore', .5).r('legR', .9 - s * .65, 0, .3).r('legL', .9 + s * .65, 0, -.3).r('shinR', -1.3 + s * .35).r('shinL', -1.3 - s * .35).r('hips', 0, 0, s * .10).r('chest', .05, 0, -s * .14).r('head', .35, s * .10).off(s * .05, ab(cs(f)) * .08, -.15); },
  sit(p, t, c) { const b = sn(t * 1.8), w = sn(t * 2.3 + c.sd * 6); p.both('leg', 1.45, 0, .18).r('shinR', -1.30 + w * .20).r('shinL', -1.30 - w * .20).both('foot', .1).both('arm', .55, 0, .05).both('fore', .75).r('chest', -.06 + b * .025, 0, sn(t * .9) * .03).r('head', .03 - b * .02, 0, sn(t * .9 + 1) * .06).off(0, -.42).sq(-b * .010); },
  sitground(p, t, c) { const b = sn(t * 1.8), w = sn(t * 3.1); p.both('leg', 1.35, 0, .55).both('shin', -1.9).r('footR', .1 + mx(0, w) * .25).r('footL', .1 + mx(0, -w) * .25).both('arm', .55, 0, .12).both('fore', .8).r('chest', -.1 + b * .025, 0, sn(t * .8) * .035).r('head', .05 - b * .02, 0, sn(t * .8 + 1) * .06).off(0, -1.22).sq(-b * .012); },
  drive(p, t, c) { const s = c.turn || 0; p.both('leg', 1.45, 0, .12).r('shinR', -1.2).r('shinL', -1.2 + sn(t * 4) * .05).r('armR', 1.25 + s * .42, 0, .02).r('armL', 1.25 - s * .42, 0, -.02).both('fore', .45).r('chest', -.02 + sn(t * 8.3) * .008, -s * .10, s * .16).r('head', sn(t * 4.1) * .02, -s * .34, s * .05).off(s * .05, -.42 + ab(sn(t * 4.1)) * .02); },
  sleep(p, t) { const b = sn(t * 1.3); p.r('hips', 1.5).both('leg', .12, 0, .08).both('shin', -.15).both('arm', .25, 0, .12).both('fore', 1.1).r('head', -.1, .3 + sn(t * .3) * .08).r('chest', b * .03).off(0, -1.1, 0).sq(-b * .022); },
  ride(p, t, c) { const f = c.phase || 0, b = sn(f); p.both('leg', 1.1, 0, .75).both('shin', -1.25).both('arm', .9 + b * .06).both('fore', .4).r('chest', -.12 + b * .09, 0, sn(f * .5) * .05).r('head', .08 - b * .06).off(0, -.5 + b * .08).sq(b * .015); },
  surf(p, t, c) { const s = c.turn || 0; p.r('hips', 0, -1.1, -s * .40).r('legR', .55 + s * .12, 0, .55).r('legL', .55 - s * .12, 0, -.55).both('shin', -1.05 + sn(t * 2.2) * .08).r('armR', .2, 0, 1.35 + sn(t * 3) * .16 + s * .4).r('armL', .2, 0, -1.35 + sn(t * 2.6) * .16 + s * .4).both('fore', .3).r('head', .1, 1.0).r('chest', -.2, 0, s * .15).off(0, -.42 + sn(t * 2.2) * .05); },
  ski(p, t, c) { const s = c.turn || 0; p.r('hips', -.28, 0, -s * .42).both('leg', 1.0 + sn(t * 9) * .03, 0, .10).both('shin', -1.3).both('foot', .3).r('armR', .75 - s * .25, 0, .35).r('armL', .75 + s * .25, 0, -.35).both('fore', .7).r('chest', -.35, 0, s * .22).r('head', .45, -s * .2).off(0, -.48 + sn(t * 9) * .015); },
  sled(p, t, c) { const s = c.turn || 0; p.both('leg', 1.5, 0, .22).both('shin', -.6).both('arm', 1.0 + sn(t * 7) * .04, 0, .1).both('fore', .5).r('chest', -.12, 0, s * .35).r('head', 0, -s * .2, s * .1).off(0, -1.15); },
  carry(p, t, c) { POSES[c.k > .05 ? 'walk' : 'idle'](p, t, c); for (const [L, s] of [['R', 1], ['L', -1]]) { for (const q of ['arm', 'fore']) { const i = B[q + L] * 3; p.a[i] = p.a[i + 1] = p.a[i + 2] = 0; } p.r('arm' + L, 1.05, 0, -.10 * s).r('fore' + L, .75, 0, -.2 * s); } p.r('chest', .10).r('head', -.06); },
  fish(p, t, c) { const b = sn(t * 1.2); p.both('leg', .1, 0, .22).both('shin', -.2).r('armR', .95 + b * .04, 0, .05).r('foreR', .55).r('armL', 1.05, 0, .25).r('foreL', .8, 0, .3).r('chest', .02 + b * .02, .1).r('hips', 0, 0, sn(t * .6) * .03).r('head', .06, sn(t * .5) * .08).sq(-b * .01); },
  talk(p, t, c) { // parle avec les mains : quatre attitudes qui s'enchaînent, le corps marque les syllabes
    POSES.idle(p, t, c); const i = Math.floor(t / 1.35 + c.sd * 7) % 4, b = ab(sn(t * 5.6)), m = sn(t * 2.8); if (i === 0) p.both('arm', .55 + b * .16, 0, .38).both('fore', .85 + b * .20, 0, .30); else if (i === 1) p.r('armR', 1.20 + b * .18, 0, .10).r('foreR', 1.30 + b * .25).r('armL', .10, 0, -.25).r('foreL', .5); else if (i === 2) p.both('arm', .62, 0, -.35).both('fore', 1.55 + b * .12); else p.r('armL', .85 + b * .2, 0, -.55).r('foreL', .7).r('armR', .25, 0, .35).r('foreR', .9); p.r('head', b * .07 - .03, m * .09, sn(t * 1.9) * .10).r('chest', -b * .03, m * .05).sq(b * .022 - .011);
  },
  dance(p, t, c) { // trois pas différents, quatre temps chacun
    const f = t * 7, s = sn(f), h = ab(s), i = Math.floor(t * 7 / (PI * 4) + c.sd * 3) % 3; p.sq(.055 * (1 - h) - .03); if (i === 0) p.r('hips', 0, s * .35, s * .12).r('legR', .3 + h * .3, 0, .22).r('legL', .3 + h * .3, 0, -.22).both('shin', -.6 - h * .4).r('armR', 1.6 + s * .8, 0, .9).r('armL', 1.6 - s * .8, 0, -.9).both('fore', 1.2).r('chest', 0, -s * .3, -s * .14).r('head', .05, s * .2, s * .15).off(s * .16, -.22 + h * .3);
    else if (i === 1) p.r('hips', -.05, 0, s * .16).r('legR', mx(0, s) * .9, 0, .18).r('legL', mx(0, -s) * .9, 0, -.18).r('shinR', -mx(0, s) * 1.2 - .15).r('shinL', -mx(0, -s) * 1.2 - .15).both('arm', 2.4, 0, .35 + s * .0).r('armR', 0, 0, s * .45).r('armL', 0, 0, s * .45).both('fore', .35).r('chest', 0, 0, -s * .22).r('head', -.08, 0, s * .20).off(-s * .12, h * .16 - .06);
    else p.r('hips', 0, 0, 0).both('leg', .55 + h * .35, 0, .25).both('shin', -1.0 - h * .4).both('arm', .75 + h * .5, 0, .55).both('fore', 1.5 - h * .5).r('chest', -.12 + h * .14).r('head', .12 - h * .2, 0, s * .12).off(0, -.35 + h * .42);
  },
  lean(p, t, c) { POSES.idle(p, t, c); p.r('armR', .6, 0, -.55).r('foreR', 1.5).r('armL', .6, 0, .55).r('foreL', 1.5).r('chest', .06); }
};
// ---------- Gestes ----------
// durée, moment du contact, pose selon t de 0 à 1, visage, petits effets [moment, nom]
const G = (d, hit, f, face, ev) => ({ d, hit, f, face, ev }), JOY = { m: 1, k: 1, mo: .8 }, SOFT = { m: 1, k: .85 };
const crouch = (p, k) => p.both('leg', 1.1 * k, 0, .12 * k).both('shin', -1.5 * k).both('foot', .3 * k).off(0, -.7 * k);
export const GESTURES = {
  pick: G(.95, .45, (p, u) => { const a = bump(u, 0, .12, .12, .26), k = bump(u, .08, .38, .55, 1); crouch(p, k); p.r('chest', .10 * a - .75 * k, .2 * k).r('armR', -.4 * a + 1.5 * k).r('foreR', .2 * k).r('head', .3 * k).sq(-.05 * a + .06 * k); }),
  reach: G(.95, .45, (p, u) => { const a = bump(u, 0, .12, .12, .28), k = bump(u, .08, .38, .55, 1); crouch(p, a * .35); p.r('armR', 2.9 * k).r('foreR', .1 * k).r('chest', .12 * k, 0, -.12 * k).r('head', -.4 * k).off(0, .16 * k).both('foot', -.45 * k).sq(.05 * a - .08 * k); }),
  bagout: G(.85, .5, (p, u) => { const k = bump(u, 0, .3, .6, 1); p.r('armR', .7 * k, .9 * k).r('foreR', 1.4 * k).r('chest', -.1 * k, .35 * k).r('head', .25 * k, .4 * k, .1 * k); }),
  get: G(.9, .4, (p, u) => { const k = bump(u, 0, .3, .7, 1), b = bump(u, .35, .45, .5, .65); p.both('arm', 1.3 * k).both('fore', .5 * k + .3 * b).r('head', .1 * k).sq(.05 * b); }, { spk: 1 }),
  give: G(1.2, .5, (p, u) => { const a = bump(u, 0, .14, .14, .3), k = bump(u, .1, .38, .7, 1); p.both('arm', -.25 * a + 1.45 * k).both('fore', .6 * a + .25 * k).r('chest', .10 * a - .24 * k).r('head', .14 * k, 0, .12 * k); }, SOFT),
  door: G(.75, .45, (p, u) => { const k = bump(u, 0, .35, .6, 1); p.r('armR', 1.5 * k).r('foreR', .2 * k).r('chest', -.12 * k, .2 * k).r('legL', .25 * k); }),
  read: G(1, .5, (p, u) => { const k = bump(u, 0, .3, .7, 1); p.r('head', .15 * k, 0, .2 * k).r('armL', .9 * k, 0, .3 * k).r('foreL', 1.7 * k).r('chest', -.1 * k); }),
  light: G(1.9, .6, (p, u) => { const k = bump(u, 0, .2, .8, 1), s = sn(u * 40) * .2 * k; p.both('leg', 1.3 * k, 0, .15 * k).both('shin', -1.9 * k).r('chest', -.55 * k).r('armR', 1.2 * k + s).r('armL', 1.2 * k - s).both('fore', .6 * k).r('head', .2 * k).off(0, -1.0 * k); }),
  drink: G(1.5, .5, (p, u) => { const k = bump(u, 0, .25, .75, 1), g = ab(sn(u * 22)) * bump(u, .3, .4, .7, .8); p.r('armR', 1.5 * k, 0, -.25 * k).r('foreR', 1.75 * k).r('head', -.30 * k - g * .05).r('chest', .12 * k).sq(-g * .02); }, SOFT),
  eat: G(1.7, .4, (p, u) => { const k = bump(u, 0, .2, .85, 1), c = sn(u * 38) * .08 * k; p.both('arm', 1.25 * k, 0, -.3 * k).both('fore', 1.65 * k).r('head', c, 0, sn(u * 9) * .08 * k).sq(ab(c) * .2); }, { m: 1, k: .9 }),
  stir: G(2.2, .8, (p, u) => { const k = bump(u, 0, .12, .88, 1), a = u * 26; p.r('armR', (1.05 + sn(a) * .22) * k, 0, cs(a) * .22 * k).r('foreR', .5 * k).r('armL', .4 * k).r('chest', -.25 * k, sn(a) * .06 * k, cs(a) * .05 * k).r('hips', 0, 0, sn(a * .5) * .06 * k).r('head', .15 * k, 0, sn(a * .5) * .08 * k); }),
  craft: G(1.5, .75, (p, u) => { const k = bump(u, 0, .15, .85, 1), s = mx(0, sn(u * 25)); p.r('armR', (1.0 + s * .9) * k).r('foreR', (1.1 - s * .4) * k).r('armL', .9 * k, 0, .3 * k).r('foreL', 1.1 * k).r('head', .25 * k).r('chest', (-.20 + s * .12) * k).sq((1 - s) * .03 * k); }),
  fuel: G(1.9, .8, (p, u) => { const k = bump(u, 0, .15, .85, 1); p.both('arm', 1.2 * k).both('fore', .4 * k).r('chest', -.2 * k).r('hips', 0, 0, sn(u * 12) * .05 * k).r('head', 0, sn(u * 9) * .15 * k); }),
  cast: G(1.15, .55, (p, u) => { const a = u < .4 ? smooth(0, .4, u) : 1 - smooth(.4, .58, u) * 1.4; p.r('armR', 1 + a * 1.9).r('foreR', .4 + a * .7).r('chest', a * .24, a * .45).r('hips', 0, a * .2).r('legL', .3).sq(-.04 * a); }),
  hook: G(.6, .3, (p, u) => { const k = bump(u, 0, .3, .5, 1); p.both('arm', 1.2 + .8 * k).both('fore', .8).r('chest', .34 * k).off(0, 0, .12 * k).sq(-.05 * k); }, { br: 1, wide: .8 }),
  show: G(2.3, .3, (p, u) => { const a = bump(u, 0, .10, .10, .22), k = bump(u, .08, .22, .85, 1), h = ab(sn(u * 18)) * k; crouch(p, a * .8); p.both('arm', -.3 * a + 2.6 * k, 0, .15 * k).both('fore', .3 * k).r('chest', .12 * k).r('head', -.15 * k, 0, sn(u * 18) * .08 * k).off(0, h * .42).sq(.10 * a + ((1 - h) * .09 - .05) * k); }, { m: 1, k: 1, mo: 1.1 }, [[.3, 'star']]),
  lift: G(.6, .4, (p, u) => { const k = bump(u, 0, .4, .5, 1); crouch(p, k); p.r('chest', -.6 * k).both('arm', 1.3).both('fore', .5).sq(.06 * k); }),
  toss: G(.5, .4, (p, u) => { const a = u < .35 ? smooth(0, .35, u) : 1 - smooth(.35, .55, u) * 1.6; p.r('armR', 1 + a * 1.8).r('foreR', .3 + a).r('chest', a * .3 - .15, a * .6).r('hips', 0, a * .2).r('legL', .5 * a).sq(-.05 * a); }),
  kick: G(.42, .45, (p, u) => { const a = u < .4 ? -smooth(0, .4, u) : -1 + smooth(.4, .6, u) * 2.6 * (1 - smooth(.7, 1, u) * .6); p.r('legR', a * .95).r('shinR', a < 0 ? a * 1.2 : 0).r('armL', a * .8).r('armR', -a * .6).r('chest', -a * .12, a * .2); }),
  wave: G(1.6, .25, (p, u) => { const a = bump(u, 0, .10, .10, .22), k = back(u, .06, .26) * (1 - smooth(.82, 1, u)), h = bump(u, .10, .20, .22, .34); crouch(p, a * .45); p.r('armR', 0, .30 * k, 1.78 * k).r('foreR', .10 * k, 0, .38 * k + sn(u * 31) * .52 * k).r('armL', 0, 0, -.18 * k).r('head', -.05 * k, 0, .17 * k + sn(u * 15.5) * .05 * k).r('chest', 0, 0, .10 * k).r('hips', 0, 0, -.05 * k).off(0, h * .5).sq(.07 * a - .06 * h); }, { m: 1, k: 1, mo: .9 }),
  nod: G(1, .4, (p, u) => { const q = sn(u * 12.6) * (1 - u); p.r('head', q * .30).r('chest', -q * .05).sq(q * .02); }),
  joy: G(1.9, .3, (p, u) => { // deux petits sauts, puis une pirouette
    const v = u * 3, i = Math.min(2, v | 0), w = v - i, h = sn(clamp((w - .16) / .74) * PI), a = bump(w, 0, .10, .10, .24), k = bump(u, 0, .1, .88, 1); crouch(p, a * .75); p.both('arm', (-.4 * a + 2.55 * smooth(.1, .35, h) * (i < 2 ? 1 : .55)) * k + .3, 0, (.45 + (i === 2 ? .95 : 0)) * k).both('fore', .35 * k).both('leg', h * .75 * k, 0, h * .22).both('shin', -h * 1.15 * k).off(0, h * (i === 2 ? 1.45 : 1.0)).r('head', -.12 * k, 0, (i ? -.1 : .1) * k).sq(.13 * a - .08 * h); if (i === 2) p.spin = TAU * smooth(.14, .92, w);
  }, { m: 1, k: 1, mo: 1.25 }, [[.10, 'puff'], [.42, 'puff'], [.80, 'star']]),
  pet: G(1.7, .4, (p, u) => { const k = bump(u, 0, .2, .8, 1); p.both('leg', 1.2 * k).both('shin', -1.7 * k).r('chest', -.7 * k).r('armR', (1.3 + sn(u * 26) * .22) * k, 0, cs(u * 26) * .1 * k).r('head', .35 * k, 0, .14 * k).off(0, -.9 * k); }, JOY),
  heart: G(1.5, .35, (p, u) => { const k = back(u, 0, .28) * (1 - smooth(.82, 1, u)), b = sn(u * 13); p.both('arm', 2.4 * k, 0, .55 * k).r('foreR', .2 * k, 0, -1.35 * k).r('foreL', .2 * k, 0, 1.35 * k).r('head', 0, 0, (.14 + b * .06) * k).r('hips', 0, 0, b * .07 * k).sq(-b * .02 * k); }, { m: 1, k: 1, mo: .5 }),
  oh: G(.9, .2, (p, u) => { const k = bump(u, 0, .12, .5, 1), h = sn(clamp(u / .42) * PI); p.both('arm', .6 * k, 0, 1.15 * k + sn(u * 60) * .05 * k).both('fore', 1 * k).off(0, h * .62).r('head', -.22 * k).r('chest', .08 * k).both('leg', h * .3, 0, h * .3).sq(-.12 * h + .06 * bump(u, .40, .48, .5, .7)); }, { br: 2.2, wide: .62, mo: 1.4 }),
  // petite vie au repos
  look: G(2.6, .5, (p, u) => { const y = bump(u, .02, .16, .38, .50) - bump(u, .46, .60, .84, .97); p.r('head', -.04 * ab(y), y * .75, y * .06).r('chest', 0, y * .25).r('hips', 0, y * .08).sq(ab(y) * -.015); }, { br: .6 }),
  stretch: G(2.7, .5, (p, u) => { const k = bump(u, .02, .34, .66, .84), e = sn(u * 60) * .02 * bump(u, .4, .46, .6, .66), d = bump(u, .78, .85, .87, 1); p.both('arm', 2.75 * k - .3 * d, 0, .30 * k + e).both('fore', .25 * k).r('chest', .20 * k - .16 * d, 0, .10 * k).r('head', -.30 * k + .22 * d, 0, .10 * k).both('foot', -.5 * k).off(0, .14 * k - .12 * d).sq(-.10 * k + .07 * d); }, { k: .96, m: .15, mo: 1.5, win: [.16, .72] }),
  scratch: G(2.0, .5, (p, u) => { const k = bump(u, .02, .2, .8, 1); p.r('armR', 1.25 * k, 0, 1.45 * k).r('foreR', (1.55 + sn(u * 44) * .24) * k, 0, -.8 * k).r('head', .05 * k, .10 * k, -.24 * k).r('chest', 0, 0, -.06 * k); }, { br: .8, bt: .5 }),
  tap: G(2.4, .5, (p, u) => { const k = bump(u, .02, .15, .85, 1), s = mx(0, sn(u * 40)); p.both('arm', -.15 * k, 0, .62 * k).both('fore', .7 * k, 0, -1.15 * k).r('footR', s * .55 * k).r('legR', .12 * k, 0, .10 * k).r('hips', 0, 0, .07 * k).r('chest', 0, 0, -.08 * k).r('head', 0, sn(u * 7) * .3 * k, .12 * k); }, { br: .5 }),
  hum: G(3.4, .3, (p, u) => { const k = bump(u, 0, .1, .9, 1), s = sn(u * 21), h = ab(s); p.r('hips', 0, 0, s * .11 * k).r('chest', 0, s * .08 * k, -s * .13 * k).r('head', -.04 * k, 0, s * .20 * k).both('arm', .15 * k, 0, .15 * k).r('armR', s * .25 * k).r('armL', -s * .25 * k).off(s * .10 * k, h * .07 * k).sq((.5 - h) * .035 * k); }, { m: 1, k: 1 }, [[.15, 'note'], [.45, 'note'], [.75, 'note']]),
  hop: G(1.0, .3, (p, u) => { const v = u * 2 % 1, h = sn(clamp((v - .2) / .7) * PI), a = bump(v, 0, .12, .12, .26); crouch(p, a * .5); p.both('arm', -.3 * a + .7 * h, 0, .5 * h).both('leg', h * .4).both('shin', -h * .7).off(0, h * .62).sq(.10 * a - .06 * h).r('head', -.08 * h); }, { spk: 1, mo: .5 }, [[.1, 'puff'], [.6, 'puff']]),
  sneeze: G(1.9, .62, (p, u) => { const a = smooth(.05, .5, u) * (1 - smooth(.56, .62, u)), z = bump(u, .56, .62, .68, .95), t = sn(u * 90) * .03 * a; p.r('head', -.42 * a + .62 * z + t).r('chest', .20 * a - .42 * z).both('arm', .5 * a - .5 * z, 0, .2 * a + .5 * z).both('fore', 1.2 * a).both('leg', .35 * z).both('shin', -.5 * z).off(0, .05 * a - .18 * z).sq(-.05 * a + .13 * z); }, { k: 1, br: 1, mo: .9, win: [.22, .86] }, [[.60, 'atchoum']]),
  shiver: G(2.0, .5, (p, u) => { const k = bump(u, 0, .12, .88, 1), s = sn(u * 150) * .035 * k; p.both('arm', .75 * k, 0, -.42 * k).both('fore', 1.65 * k).r('chest', -.20 * k + s, 0, s).r('head', .16 * k, s, -s).both('leg', .1 * k, 0, -.09 * k).off(s * .5, -.08 * k).sq(.04 * k); }, { k: .22, bt: .9, wide: .8 }),
  wipe: G(1.8, .5, (p, u) => { const k = bump(u, .02, .2, .78, 1), s = smooth(.25, .7, u) * 2 - 1; p.r('armR', 1.75 * k, 0, -.10 * k).r('foreR', 1.75 * k, 0, s * .45 * k).r('head', -.10 * k, s * .14 * k).r('chest', .06 * k); }, { k: 1, mo: .5 }, [[.6, 'drop']]),
  peek: G(2.6, .5, (p, u) => { const k = bump(u, .02, .18, .84, 1), s = sn(u * 6.5); p.r('armR', 1.75 * k, 0, .30 * k).r('foreR', 1.55 * k, 0, -.55 * k).both('foot', -.5 * k).off(0, .15 * k).r('chest', -.12 * k, s * .22 * k).r('head', -.06 * k, s * .42 * k).r('armL', -.2 * k, 0, -.2 * k).sq(-.05 * k); }, { br: .8 }),
  tail: G(2.4, .5, (p, u) => { const k = bump(u, .02, .22, .74, 1); p.r('hips', 0, .20 * k).r('chest', 0, .60 * k).r('head', .20 * k, .70 * k, .10 * k).r('armL', -.45 * k, 0, -.35 * k).sq(-.02 * k); }, { spk: 1 }),
  clap: G(1.5, .2, (p, u) => { const k = bump(u, 0, .12, .88, 1), s = ab(sn(u * 26)); p.both('arm', 1.15 * k, 0, (-.42 + s * .42) * k).both('fore', .95 * k).off(0, s * .10 * k).r('head', -.06 * k, 0, sn(u * 13) * .08 * k).sq((.5 - s) * .04 * k); }, JOY),
  laugh: G(1.7, .3, (p, u) => { const k = bump(u, 0, .12, .85, 1), s = ab(sn(u * 30)); p.both('arm', .60 * k, 0, -.30 * k).both('fore', 1.35 * k).r('chest', (.10 - s * .10) * k).r('head', (-.22 + s * .10) * k, 0, .08 * k).off(0, s * .07 * k).sq(s * .035 * k); }, { m: 1, k: 1, mo: 1.2 })
};
// secousses ajoutées par-dessus : [durée, pose]
export const HITS = {
  start: [.30, (p, u, k) => { const a = bump(u, 0, .22, .30, 1) * k; p.r('chest', -.30 * a).r('head', -.18 * a).both('arm', -.55 * a, 0, .15 * a).sq(-.07 * a); }],
  skid: [.42, (p, u, k) => { const a = bump(u, 0, .16, .40, 1) * k; p.r('hips', .30 * a).r('chest', .16 * a).r('head', -.12 * a).r('legR', .55 * a).r('legL', .15 * a).both('shin', -.25 * a).both('foot', .35 * a).both('arm', .9 * a, 0, .85 * a).off(0, -.22 * a, .15 * a).sq(.07 * a); }],
  land: [.45, (p, u, k) => { const a = bump(u, 0, .10, .22, 1) * k; crouch(p, a * .75); p.r('chest', -.32 * a).r('head', .30 * a).both('arm', -.35 * a, 0, .75 * a); }],
  bonk: [.5, (p, u, k) => { const a = bump(u, 0, .12, .3, 1) * k; p.r('chest', .30 * a).r('head', -.35 * a).both('arm', .5 * a, 0, .8 * a).sq(-.05 * a); }]
};
// ---------- Ressorts exacts, stables quel que soit le pas de temps ----------
const FOLLOW = { chest: [30, .68], head: [21, .52], armR: [23, .50], armL: [23, .50], foreR: [19, .42], foreL: [19, .42] }, FL = Object.entries(FOLLOW).map(([b, [w, z]]) => [B[b] * 3, w, z]);
export function spring(w, z, dt) { const d = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * dt), c = cs(d * dt) * e, s = sn(d * dt) * e / d; return [c + z * w * s, s, -(d * d + z * z * w * w) * s, c - z * w * s]; }
export class Follow { // chaque articulation souple rattrape sa cible avec retard et dépassement
  constructor() { this.x = new Float32Array(CH); this.v = new Float32Array(CH); this.first = true; }
  step(a, dt) { const x = this.x, v = this.v; if (this.first) { x.set(a); v.fill(0); this.first = false; } for (const [i0, w, z] of FL) { const [p, q, r, s] = spring(w, z, dt); for (let i = i0; i < i0 + 3; i++) { const e = x[i] - a[i], u = v[i]; x[i] = a[i] + e * p + u * q; v[i] = e * r + u * s; a[i] = x[i]; } } }
}
export const IDLES = [['look', 3], ['stretch', 1.2], ['scratch', 1.6], ['tap', 1.3], ['hum', 1.8], ['hop', 1], ['sneeze', .6], ['peek', 1.2], ['tail', 1], ['wipe', .7]];
export function pickIdle(r, cold) { if (cold && r() < .7) return 'shiver'; let s = 0; for (const e of IDLES) s += e[1]; let u = r() * s; for (const [n, w] of IDLES) if ((u -= w) <= 0) return n; return 'look'; }

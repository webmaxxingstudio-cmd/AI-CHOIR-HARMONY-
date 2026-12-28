// Le monde : hauteurs, eau, routes, placements. Une graine fixe donne toujours la même carte.
import { REGIONS } from './data/regions.js';
import { clamp, lerp, smooth, fbm, noise2, hash2, rng, catmull, dist2 } from './util.js';
export const CELL = 5, NX = 257, NZ = 219, HX = 640, HZ = 545;
export const MC = 2.5, MX = 513, MZ = 437; // carte des distances (routes, chemins, places)

function segDist(px, pz, pts) { // distance à une ligne brisée
  let best = 1e9; for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz));
    const d = Math.hypot(px - ax - dx * t, pz - az - dz * t); if (d < best) best = d;
  } return best;
}

export class World {
  constructor(id) {
    const R = this.def = REGIONS[id]; this.id = id; this.seed = R.seed; this.bounds = [HX - 14, HZ - 14];
    this.road = catmull(R.loop, true, 4); this.rand = rng(R.seed);
    this.rivers = R.rivers.map(r => ({ ...r, line: catmull(r.pts, false, 10) }));
    this.canyon = R.canyon && { ...R.canyon, line: catmull(R.canyon.pts, false, 10) };
    this.buildPaths(); this.buildFields(); this.buildHeights(); this.placeHouses();
  }
  nearestRoad(x, z) { let b = 0, bd = 1e9; for (let i = 0; i < this.road.length; i++) { const d = dist2(x, z, ...this.road[i]); if (d < bd) { bd = d; b = i; } } return { i: b, d: bd, x: this.road[b][0], z: this.road[b][1] }; }
  roadDir(i) { const n = this.road.length, a = this.road[(i - 1 + n) % n], b = this.road[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; }
  buildPaths() {
    const R = this.def; this.paths = [];
    const targets = [...R.places.filter(p => p.kind !== 'bridge'), { ...R.villageAt, id: 'village' }];
    for (const p of targets) {
      const q = this.nearestRoad(p.x, p.z); if (q.d < 12) continue;
      const mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, ox = (p.z - q.z) * .12, oz = (q.x - p.x) * .12;
      this.paths.push({ id: p.id, line: catmull([[q.x, q.z], [mx + ox, mz + oz], [p.x, p.z]], false, 4) });
    }
  }
  buildFields() { // distances à la route, aux chemins, aux places, sur une grille fine
    const n = MX * MZ, rd = this.roadD = new Float32Array(n).fill(40), pd = this.pathD = new Float32Array(n).fill(40), zd = this.plazaD = new Float32Array(n).fill(40);
    const splat = (arr, pts, reach, sub = 0) => { for (const [x, z] of pts) { const i0 = Math.max(0, Math.floor((x + HX - reach) / MC)), i1 = Math.min(MX - 1, Math.ceil((x + HX + reach) / MC)), j0 = Math.max(0, Math.floor((z + HZ - reach) / MC)), j1 = Math.min(MZ - 1, Math.ceil((z + HZ + reach) / MC)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.max(0, Math.hypot(i * MC - HX - x, j * MC - HZ - z) - sub), k = j * MX + i; if (d < arr[k]) arr[k] = d; } } };
    splat(rd, catmull(this.def.loop, true, 1.6), 38);
    for (const p of this.paths) splat(pd, catmull(p.line, false, 1.6), 26);
    const v = this.def.villageAt; splat(zd, [[v.x, v.z]], v.r * .52 + 30, v.r * .52);
    for (const p of this.def.places) if (p.kind === 'camp') splat(zd, [[p.x, p.z]], 40, 13);
    this.flat = [{ x: v.x, z: v.z, r: v.r + 14 }, ...this.def.places.filter(p => !p.noFlat).map(p => ({ x: p.x, z: p.z, r: p.r }))];
  }
  field(arr, x, z) { const fx = clamp((x + HX) / MC, 0, MX - 1.001), fz = clamp((z + HZ) / MC, 0, MZ - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * MX + i; return lerp(lerp(arr[k], arr[k + 1], u), lerp(arr[k + MX], arr[k + MX + 1], u), v); }
  rawHeight(x, z) { // relief sans route ni eau
    const R = this.def, s = R.seed; let h = R.base + fbm(x * R.freq, z * R.freq, s, 4) * R.amp * 1.5;
    if (R.dunes) { const w = noise2(x * .004, z * .004, s + 9) * 40, r = 1 - Math.abs(noise2((x + w) * .0085 + (z * .003), (z + w) * .014, s + 5)); h += r * r * 15 - 4; h += (1 - Math.abs(noise2(x * .02 + 3, z * .034, s + 6))) * 2.6; }
    for (const [hx, hz, r, H] of R.hills) { const d = Math.hypot(x - hx, z - hz) / r; if (d < 1.5) { let k = 1 - smooth(.12, 1.4, d); if (R.edge === 'mesas') k = smooth(.25, .62, k); h += H * k * (1 + .1 * noise2(x * .03, z * .03, s + 3)); } }
    if (R.island) {
      const a = Math.atan2(z, x), e = Math.hypot(x / 485, z / 395) + noise2(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2, s + 4) * .10;
      h = lerp(h, 2.6, smooth(.74, .9, e)); h = lerp(h, -16, smooth(.9, 1.16, e));
    } else {
      const ex = HX - Math.abs(x), ez = HZ - Math.abs(z), e = Math.min(ex, ez), k = 1 - smooth(8, 96, e + noise2(x * .012, z * .012, s + 8) * 26);
      const H = R.edge === 'peaks' ? 120 : R.edge === 'mesas' ? 62 : 54, rough = R.edge === 'mesas' ? smooth(.2, .5, k) : k;
      h += H * rough * (.75 + .4 * noise2(x * .018, z * .018, s + 2));
    }
    return h;
  }
  buildHeights() {
    const R = this.def, H = this.h = new Float32Array(NX * NZ);
    // hauteur de la route : relief lissé le long de la boucle, jamais sous l'eau
    const n = this.road.length; let rh = this.road.map(([x, z]) => clamp(this.rawHeight(x, z), 3.6, 34));
    for (let k = 0; k < 30; k++) rh = rh.map((v, i) => (rh[(i - 2 + n) % n] + rh[(i - 1 + n) % n] * 2 + v * 2 + rh[(i + 1) % n] * 2 + rh[(i + 2) % n]) / 8);
    const b = R.places.find(p => p.kind === 'bridge');
    if (b) { const c = this.nearestRoad(b.x, b.z).i, hb = this.bridgeH = Math.max(5.4, rh[c] * .5 + 3); rh = rh.map((v, i) => { let d = Math.abs(i - c); d = Math.min(d, n - d) * 4; return lerp(hb, v, smooth(30, 90, d)); }); this.bridgeI = c; }
    this.roadH = rh;
    for (const f of this.flat) { const q = this.nearestRoad(f.x, f.z); f.h = f.r > 60 ? clamp(rh[q.i], 4.5, 16) : clamp(this.rawHeight(f.x, f.z), 3.4, 200); }
    const pathH = this.paths.map(p => { const L = p.line, a = rh[this.nearestRoad(...L[0]).i], f = this.flat.find(f => Math.hypot(f.x - L.at(-1)[0], f.z - L.at(-1)[1]) < 6), e = f ? f.h : this.rawHeight(...L.at(-1)); return L.map(([x, z], i) => { const t = i / (L.length - 1); return lerp(lerp(a, e, smooth(0, 1, t)), Math.max(2.8, this.rawHeight(x, z)), .35 * Math.sin(t * Math.PI)); }); });
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = i * CELL - HX, z = j * CELL - HZ; let h = this.rawHeight(x, z);
      if (this.canyon) { const d = segDist(x, z, this.canyon.line) + noise2(x * .04, z * .04, 5) * 5; h += this.canyon.h * (smooth(15, 26, d) - smooth(50, 90, d)); h = lerp(6, h, smooth(10, 24, d)); }
      for (const f of this.flat) { const d = Math.hypot(x - f.x, z - f.z); if (d < f.r * 1.9) h = lerp(f.h, h, smooth(f.r * .92, f.r * 1.9, d)); }
      const pD = this.field(this.pathD, x, z);
      if (pD < 22) { let bd = 1e9, bh = h; this.paths.forEach((p, k) => { for (let q = 0; q < p.line.length; q++) { const d = Math.hypot(x - p.line[q][0], z - p.line[q][1]); if (d < bd) { bd = d; bh = pathH[k][q]; } } }); h = lerp(bh, h, smooth(5, 21, bd)); }
      const rD = this.field(this.roadD, x, z);
      if (rD < 36) { let sw = 0, sh = 0; for (let q = 0; q < n; q++) { const d = Math.hypot(x - this.road[q][0], z - this.road[q][1]); if (d < 42) { const w = 1 / (1 + d * d * d); sw += w; sh += w * rh[q]; } } if (sw) h = lerp(sh / sw, h, smooth(12, 36, rD)); }
      // eau creusée en dernier : les ponts enjambent, les rives descendent
      for (const L of R.lakes) { const a = Math.atan2((z - L.z) / L.rz, (x - L.x) / L.rx), wob = 1 + .13 * noise2(Math.cos(a) * 1.7 + 9, Math.sin(a) * 1.7, R.seed), d = Math.hypot((x - L.x) / (L.rx * wob), (z - L.z) / (L.rz * wob)); if (d < 1.5) h = lerp(lerp(-L.d, .9, smooth(.55, 1.03, d)), h, smooth(1.0, 1.36, d)); }
      for (const r of this.rivers) { const d = segDist(x, z, r.line) + noise2(x * .03, z * .03, 7) * 2; if (d < r.w + 24) h = Math.min(h, lerp(-r.d, h, smooth(r.w * .45, r.w + 11, d))); }
      H[j * NX + i] = h;
    }
  }
  // même découpage en triangles que le maillage : rien ne flotte, rien ne s'enfonce
  height(x, z) {
    const fx = clamp((x + HX) / CELL, 0, NX - 1.0001), fz = clamp((z + HZ) / CELL, 0, NZ - 1.0001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, H = this.h, k = j * NX + i;
    const a = H[k], b = H[k + 1], c = H[k + NX], d = H[k + NX + 1];
    return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  normal(x, z, e = 2.5) { const a = this.height(x - e, z) - this.height(x + e, z), b = this.height(x, z - e) - this.height(x, z + e), L = Math.hypot(a, 2 * e, b); return [a / L, 2 * e / L, b / L]; }
  slope(x, z) { return 1 - this.normal(x, z)[1]; }
  roadDist(x, z) { return this.field(this.roadD, x, z); }
  pathDist(x, z) { return this.field(this.pathD, x, z); }
  water(x, z) { return this.height(x, z) < 0; }
  placeHouses() { // bâtiments du village en anneau, puis maisons le long de la route
    const R = this.def, v = R.villageAt, r = rng(R.seed + 77), q = this.nearestRoad(v.x, v.z), gate = Math.atan2(q.z - v.z, q.x - v.x);
    this.lots = []; const n = 9, half = .72;
    for (let i = 0; i < n; i++) { const a = gate + half + (i / (n - 1)) * (Math.PI * 2 - half * 2), rad = v.r * .86; const x = v.x + Math.cos(a) * rad, z = v.z + Math.sin(a) * rad; this.lots.push({ x, z, ry: Math.atan2(x - v.x, z - v.z), shop: i, village: true }); }
    let tries = 0, placed = 0;
    while (placed < 28 && tries++ < 900) {
      const i = Math.floor(r() * this.road.length), [rx, rz] = this.road[i], [dx, dz] = this.roadDir(i), side = r() < .5 ? -1 : 1, off = 31 + r() * 12;
      const x = rx - dz * off * side, z = rz + dx * off * side; if (Math.abs(x) > HX - 70 || Math.abs(z) > HZ - 70) continue;
      if (this.roadDist(x, z) < 27 || this.pathDist(x, z) < 19) continue;
      if (this.lots.some(l => dist2(l.x, l.z, x, z) < 46) || this.flat.some(f => dist2(f.x, f.z, x, z) < f.r + 20)) continue;
      if (R.places.some(p => p.kind === 'bridge' && dist2(p.x, p.z, x, z) < 60)) continue;
      let lo = 1e9, hi = -1e9; for (let a = 0; a < 8; a++) { const h = this.height(x + Math.cos(a * .785) * 13, z + Math.sin(a * .785) * 13); lo = Math.min(lo, h); hi = Math.max(hi, h); }
      if (lo < 2 || hi - lo > 13) continue;
      this.lots.push({ x, z, ry: Math.atan2(x - rx, z - rz), house: placed, variant: placed % 5, seed: r() }); placed++;
    }
    const near = this.lots.filter(l => l.house !== undefined); // trois comptoirs routiers
    [0, 9, 18].forEach(k => { if (near[k]) near[k].depot = true; });
    for (const l of this.lots) { // terrasse plate sous chaque maison, écrite dans la grille
      l.y = l.village ? this.height(l.x, l.z) : Math.max(3, this.height(l.x, l.z));
      const c = Math.cos(l.ry), s = Math.sin(l.ry), rr = l.village ? 15 : 17;
      for (let j = Math.floor((l.z + HZ - rr * 2) / CELL); j <= (l.z + HZ + rr * 2) / CELL; j++) for (let i = Math.floor((l.x + HX - rr * 2) / CELL); i <= (l.x + HX + rr * 2) / CELL; i++) {
        if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const x = i * CELL - HX, z = j * CELL - HZ, d = Math.hypot(x - l.x, z - l.z), rd = this.roadDist(x, z);
        this.h[j * NX + i] = lerp(lerp(l.y, this.h[j * NX + i], smooth(rr, rr * 2, d)), this.h[j * NX + i], rd < 13 ? 1 : 0);
      }
    }
    for (const l of this.lots) l.y = this.height(l.x, l.z);
  }
  free(x, z, m = 8) { // endroit libre pour une plante ou une récolte
    if (this.roadDist(x, z) < 10 + m * .5 || this.pathDist(x, z) < 4 + m * .3 || this.field(this.plazaD, x, z) < m * .4) return false;
    for (const l of this.lots) if (dist2(l.x, l.z, x, z) < 14 + m) return false;
    return true;
  }
}
export { hash2 };

// Collisions du joueur, des habitants et du van : sol, murs, plateformes. Simple, sûr, sans dépendance.
import { clamp } from './util.js';
const CS = 16;
export class Space {
  constructor(height, o = {}) { this.h = height; this.cells = new Map(); this.water = o.water ?? null; this.ice = o.ice || false; this.bounds = o.bounds; this.all = []; }
  add(c) { // {x,z,r} ou {x,z,hx,hz,ry} avec y0..y1
    c.cos = Math.cos(c.ry || 0); c.sin = Math.sin(c.ry || 0); const R = c.r ?? Math.hypot(c.hx, c.hz); c.R = R; this.all.push(c); c.cells = [];
    for (let i = Math.floor((c.x - R - 3) / CS); i <= (c.x + R + 3) / CS; i++) for (let j = Math.floor((c.z - R - 3) / CS); j <= (c.z + R + 3) / CS; j++) { const k = i * 4096 + j; let a = this.cells.get(k); if (!a) this.cells.set(k, a = []); a.push(c); c.cells.push(a); } return c;
  }
  remove(c) { for (const a of c.cells) { const i = a.indexOf(c); if (i >= 0) a.splice(i, 1); } const i = this.all.indexOf(c); if (i >= 0) this.all.splice(i, 1); }
  near(x, z) { return this.cells.get(Math.floor(x / CS) * 4096 + Math.floor(z / CS)) || []; }
  local(c, x, z) { const dx = x - c.x, dz = z - c.z; return [dx * c.cos - dz * c.sin, dx * c.sin + dz * c.cos]; }
  inside(c, x, z, m = 0) { if (c.r !== undefined) return (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + m) ** 2; const [a, b] = this.local(c, x, z); return Math.abs(a) < c.hx + m && Math.abs(b) < c.hz + m; }
  base(x, z) { let h = this.h(x, z); if (this.ice && h < 0) h = 0; return h; }
  top(c, x, z) { const f = c.gable; if (!f) return c.y1; const [a, b] = this.local(c, x, z); return c.y1 + f.up + f.H * Math.max(0, 1 - (f.cone ? Math.hypot(a, b) / f.R : Math.abs(a) / f.R)); } // toits à pans : on marche sur la vraie pente
  ground(x, z, y, step = 1.6) { let g = this.base(x, z); for (const c of this.near(x, z)) if (!c.off && c.y1 <= y + step + (c.gable ? 3 : 0) && this.inside(c, x, z, .15)) { const t = this.top(c, x, z); if (t > g && t <= y + step + (c.gable ? 1.4 : 0)) g = t; } return g; }
  // repousse un cylindre hors des obstacles ; renvoie le dernier mur touché
  resolve(p, rad, tall, step = 1.6, skip = null) {
    let hit = null;
    for (let it = 0; it < 3; it++) { let moved = false; for (const c of this.near(p.x, p.z)) {
      if (c.off || c.y1 <= p.y + step || c.y0 >= p.y + tall || (skip && skip(c))) continue;
      if (c.r !== undefined) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad; if (d < m) { const k = d > .001 ? m / d : 0; p.x = c.x + (k ? dx * k : m); p.z = c.z + (k ? dz * k : 0); hit = { c, nx: dx / (d || 1), nz: dz / (d || 1) }; moved = true; } }
      else { const [a, b] = this.local(c, p.x, p.z), ca = clamp(a, -c.hx, c.hx), cb = clamp(b, -c.hz, c.hz); let na, nb; if (ca === a && cb === b) { const ea = c.hx - Math.abs(a), eb = c.hz - Math.abs(b); if (ea < eb) { na = Math.sign(a) || 1; nb = 0; const q = na * (c.hx + rad); this.put(p, c, q, b); } else { na = 0; nb = Math.sign(b) || 1; this.put(p, c, a, nb * (c.hz + rad)); } } else { const dx = a - ca, dz = b - cb, d = Math.hypot(dx, dz); if (d >= rad) continue; na = dx / d; nb = dz / d; this.put(p, c, ca + na * rad, cb + nb * rad); } hit = { c, nx: na * c.cos + nb * c.sin, nz: -na * c.sin + nb * c.cos }; moved = true; }
    } if (!moved) break; }
    if (this.bounds) { p.x = clamp(p.x, -this.bounds[0], this.bounds[0]); p.z = clamp(p.z, -this.bounds[1], this.bounds[1]); }
    return hit;
  }
  put(p, c, a, b) { p.x = c.x + a * c.cos + b * c.sin; p.z = c.z - a * c.sin + b * c.cos; }
  blocked(x, z, rad, y, tall = 5, step = 1.6) { for (const c of this.near(x, z)) if (!c.off && c.y1 > y + step && c.y0 < y + tall && this.inside(c, x, z, rad)) return c; return null; }
  ray(ax, ay, az, bx, by, bz, rad = .4) { // première fraction libre entre deux points
    const n = Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) / 1.0); for (let i = 1; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t; if (y < this.h(x, z) + .5) return (i - 1) / n; for (const c of this.near(x, z)) if (!c.off && !c.thin && y < c.y1 && y > c.y0 && this.inside(c, x, z, rad)) return (i - 1) / n; } return 1;
  }
}

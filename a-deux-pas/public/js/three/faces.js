// Les visages, dessinés sur une planche de 16 expressions.
import * as THREE from '../../vendor/three.module.min.js';

export const FACES = ['calme', 'cligne', 'joie', 'oh', 'triste', 'amour', 'clin', 'dodo', 'bisou', 'fache', 'rire', 'vertige', 'timide', 'miam', 'pleure', 'malin'];
const CW = 320, CH = 240;
const cache = new Map();

function atlas(key, draw) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = CW * 4; c.height = CH * 4;
  const g = c.getContext('2d');
  g.lineCap = g.lineJoin = 'round';
  FACES.forEach((f, i) => {
    g.save();
    g.beginPath(); g.rect((i % 4) * CW, (i >> 2) * CH, CW, CH); g.clip();
    g.translate((i % 4) * CW, (i >> 2) * CH);
    draw(g, f);
    g.restore();
  });
  cache.set(key, c);
  return c;
}

const ell = (g, x, y, rx, ry, fill, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fillStyle = fill; g.fill(); };
const line = (g, w, col, ...p) => { g.beginPath(); g.lineWidth = w; g.strokeStyle = col; g.moveTo(p[0], p[1]); p.length === 6 ? g.quadraticCurveTo(p[2], p[3], p[4], p[5]) : g.lineTo(p[2], p[3]); g.stroke(); };
function heart(g, x, y, s, col) {
  g.fillStyle = col; g.beginPath(); g.moveTo(x, y + s);
  g.bezierCurveTo(x - s * 1.7, y - s * .1, x - s * .9, y - s * 1.25, x, y - s * .4);
  g.bezierCurveTo(x + s * .9, y - s * 1.25, x + s * 1.7, y - s * .1, x, y + s); g.fill();
}
function eye(g, x, y, rx, ry, iris, look = [0, 0]) {
  ell(g, x, y, rx, ry, '#2a1f3d');
  g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.clip();
  const gr = g.createLinearGradient(0, y - ry * .2, 0, y + ry);
  gr.addColorStop(0, iris + '00'); gr.addColorStop(1, iris);
  g.fillStyle = gr; g.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  g.restore();
  ell(g, x - rx * .28 + look[0], y - ry * .38 + look[1], rx * .42, ry * .36, '#fff');
  ell(g, x + rx * .36 + look[0], y + ry * .36 + look[1], rx * .2, ry * .17, 'rgba(255,255,255,.9)');
}

/** d : géométrie du visage (yeux, bouche, joues) en pixels de la case */
function face(g, f, d, o) {
  const { ex, ey, rx, ry, my, cx, cy, cr, mw } = d, X = CW / 2, ink = o.lips ? '#c8456a' : '#4a2b3f', w = d.lw * (o.lips ? 1.15 : 1);
  const both = (fn) => [-1, 1].forEach((s) => fn(X + s * ex, s));
  const arc = (up) => both((x) => line(g, w * 1.25, '#2a1f3d', x - rx * 1.05, ey + up * ry * .3, x, ey - up * ry * .85, x + rx * 1.05, ey + up * ry * .3));
  const cheeks = (a = .5, k = 1) => both((x, s) => { const px = X + s * cx, gr = g.createRadialGradient(px, cy, 0, px, cy, cr * k); gr.addColorStop(0, `rgba(255,92,120,${a})`); gr.addColorStop(.55, `rgba(255,92,120,${a * .6})`); gr.addColorStop(1, 'rgba(255,92,120,0)'); g.fillStyle = gr; g.save(); g.translate(0, cy); g.scale(1, .72); g.translate(0, -cy); g.fillRect(px - cr * k, cy - cr * k, cr * 2 * k, cr * 2 * k); g.restore(); });
  const eyes = (k = 1, look) => { both((x) => eye(g, x, ey, rx * k, ry * k, o.iris, look)); if (o.liner) both((x, s) => { g.beginPath(); g.fillStyle = '#1d1526'; g.moveTo(x - s * rx * .95 * k, ey - ry * .5 * k); g.quadraticCurveTo(x, ey - ry * 1.32 * k, x + s * rx * 1.0 * k, ey - ry * .62 * k); g.quadraticCurveTo(x + s * rx * 1.4 * k, ey - ry * .72 * k, x + s * rx * 1.95 * k, ey - ry * 1.12 * k); g.quadraticCurveTo(x + s * rx * 1.45 * k, ey - ry * .30 * k, x + s * rx * .92 * k, ey - ry * .16 * k); g.quadraticCurveTo(x, ey - ry * 1.08 * k, x - s * rx * .95 * k, ey - ry * .5 * k); g.fill(); }); if (o.lash) both((x, s) => { line(g, w, '#2a1f3d', x + s * rx * .75 * k, ey - ry * .72 * k, x + s * rx * 1.55 * k, ey - ry * 1.12 * k); line(g, w, '#2a1f3d', x + s * rx * .95 * k, ey - ry * .38 * k, x + s * rx * 1.7 * k, ey - ry * .62 * k); }); };
  // eye-liner, bouche rosée, barbe de trois jours, sourcils épais, grains de beauté
  const extra = () => { if (o.stub) stubble(g, X, my, mw, o.stub, f); if (o.moles) { ell(g, X - 62, my - 6, 2.6, 2.6, '#7a4a3a99'); ell(g, X + 44, my - 20, 2.1, 2.1, '#7a4a3a88'); ell(g, X - 38, my + 24, 2.3, 2.3, '#7a4a3a88'); } };
  extra();
  const lash = () => (o.lash || o.liner) && both((x, s) => line(g, w, '#2a1f3d', x + s * rx * .95, ey, x + s * rx * 1.6, ey - ry * .3));
  const brow = (dy, tilt) => o.brow && both((x, s) => line(g, w * (o.big ? 2.1 : 1.15), o.brow, x - s * rx * .9, ey - ry * 1.55 + dy + tilt, x, ey - ry * 1.78 + dy, x + s * rx * .9, ey - ry * 1.5 + dy - tilt));
  const smile = (k = 1, dy = 0) => line(g, w, ink, X - mw * k, my + dy, X, my + mw * .85 * k + dy, X + mw * k, my + dy);
  const open = (k = 1, col = '#a8324a') => { g.save(); g.beginPath(); g.moveTo(X - mw * k, my); g.quadraticCurveTo(X, my - mw * .16, X + mw * k, my); g.quadraticCurveTo(X + mw * .8 * k, my + mw * 1.5 * k, X, my + mw * 1.5 * k); g.quadraticCurveTo(X - mw * .8 * k, my + mw * 1.5 * k, X - mw * k, my); g.closePath(); g.fillStyle = col; g.fill(); g.clip(); ell(g, X, my + mw * 1.5 * k, mw * .7 * k, mw * .6 * k, '#ff8296'); g.restore(); };
  const cat = d.cat && (() => { line(g, w, ink, X - mw, my, X - mw * .5, my + mw * .9, X, my - mw * .1); line(g, w, ink, X, my - mw * .1, X + mw * .5, my + mw * .9, X + mw, my); });
  const mouth = cat || smile;
  switch (f) {
    case 'calme': eyes(); brow(0, 0); cheeks(.45); mouth(); break;
    case 'cligne': both((x) => line(g, w * 1.2, '#2a1f3d', x - rx, ey, x, ey + ry * .35, x + rx, ey)); lash(); brow(2, 0); cheeks(.45); mouth(); break;
    case 'joie': arc(1); lash(); brow(-4, 0); cheeks(.7, 1.15); open(.95); break;
    case 'oh': eyes(1.12); brow(-9, 0); cheeks(.45); ell(g, X, my + mw * .55, mw * .5, mw * .68, '#a8324a'); break;
    case 'triste': eyes(.95, [0, 3]); brow(-2, -6); cheeks(.35); line(g, w, ink, X - mw * .8, my + mw * .7, X, my - mw * .1, X + mw * .8, my + mw * .7); break;
    case 'amour': both((x) => heart(g, x, ey + ry * .1, ry * .98, '#ff3d62')); brow(-6, 0); cheeks(.8, 1.2); open(1); break;
    case 'clin': eye(g, X - ex, ey, rx, ry, o.iris); line(g, w * 1.25, '#2a1f3d', X + ex - rx, ey + ry * .2, X + ex, ey - ry * .7, X + ex + rx, ey + ry * .2); brow(-3, 0); cheeks(.65, 1.1); open(.75); break;
    case 'dodo': both((x) => line(g, w * 1.2, '#2a1f3d', x - rx, ey + ry * .1, x, ey + ry * .65, x + rx, ey + ry * .1)); lash(); brow(4, 0); cheeks(.55); ell(g, X, my + mw * .4, mw * .28, mw * .34, '#a8324a'); break;
    case 'bisou': both((x) => line(g, w * 1.25, '#2a1f3d', x - rx, ey - ry * .1, x, ey + ry * .5, x + rx, ey - ry * .1)); lash(); brow(-3, 0); cheeks(.85, 1.25); line(g, w * 1.1, '#e23f63', X - 3, my - mw * .35, X + mw * .75, my - mw * .15, X, my + mw * .22); line(g, w * 1.1, '#e23f63', X, my + mw * .22, X + mw * .75, my + mw * .5, X - 3, my + mw * .75); break;
    case 'fache': eyes(.95); brow(5, 9); cheeks(.6); line(g, w, ink, X - mw * .7, my + mw * .55, X, my + mw * .1, X + mw * .7, my + mw * .55); break;
    case 'rire': both((x, s) => { line(g, w * 1.25, '#2a1f3d', x + s * rx, ey - ry * .6, x - s * rx * .7, ey); line(g, w * 1.25, '#2a1f3d', x - s * rx * .7, ey, x + s * rx, ey + ry * .6); }); brow(-5, 0); cheeks(.75, 1.2); open(1.25); break;
    case 'vertige': both((x) => { g.beginPath(); g.lineWidth = w; g.strokeStyle = '#2a1f3d'; for (let a = 0; a < 15; a += .3) { const r = rx * .085 * a, px = x + Math.cos(a) * r, py = ey + Math.sin(a) * r; a ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }); brow(-4, -5); cheeks(.4); g.beginPath(); g.lineWidth = w; g.strokeStyle = ink; for (let i = 0; i <= 20; i++) { const px = X - mw + i * mw / 10, py = my + mw * .4 + Math.sin(i * 1.05) * mw * .22; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); break;
    case 'timide': eyes(.95, [rx * .25, ry * .3]); brow(-3, -5); cheeks(.95, 1.4); smile(.6); break;
    case 'miam': arc(1); lash(); brow(-4, 0); cheeks(.75, 1.2); mouth(); ell(g, X + mw * .75, my + mw * .55, mw * .32, mw * .42, '#ff7088', -.5); break;
    case 'pleure': both((x) => line(g, w * 1.25, '#2a1f3d', x - rx, ey, x, ey + ry * .45, x + rx, ey)); brow(-2, -8); cheeks(.55); both((x) => { ell(g, x, ey + ry * 1.05, rx * .42, ry * .62, '#7fd0ff'); ell(g, x - rx * .12, ey + ry * .95, rx * .12, ry * .2, '#fff'); }); ell(g, X, my + mw * .5, mw * .75, mw * .5, '#a8324a'); break;
    case 'malin': eyes(1, [rx * .3, 0]); brow(1, 4); cheeks(.55); line(g, w, ink, X - mw * .7, my + mw * .15, X + mw * .3, my + mw * .75, X + mw, my - mw * .1); break;
  }
}

function stubble(g, X, my, mw, col, f) {
  g.save(); g.fillStyle = col; let a = 7; const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
  const zone = (n, fn, al) => { g.globalAlpha = al; for (let i = 0; i < n; i++) { const [x, y] = fn(r() * 2 - 1, r()); g.beginPath(); g.ellipse(x, y, .9, 1.9, (x - X) * .012, 0, 7); g.fill(); } };
  const soft = (x, y, rx, ry, al) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(.5, col + '99'); q.addColorStop(1, col + '00'); g.globalAlpha = al; g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  for (const s of [-1, 1]) soft(X + s * 11, my - 11, 17, 7.5, .5);
  soft(X, my + 41, 27, 13, .55); zone(70, (u, v) => [X + u * 25, my - 15 + v * 7 + Math.abs(u) * 6], .2); zone(110, (u, v) => [X + u * 27, my + 33 + v * 15 - u * u * 6], .2);
  g.restore();
}
const px = (w, h, x, y) => [x / w * CW, y / h * CH];
const HUMAN = (() => { const [ex, ry] = px(.74, .55, .158, .064), [rx] = px(.74, .55, .047, 0); return { ex, ey: CH - px(.74, .55, 0, .365 - .09)[1], rx, ry, my: CH - px(.74, .55, 0, .243 - .09)[1], mw: 17, cx: px(.74, .55, .262, 0)[0], cy: CH - px(.74, .55, 0, .262 - .09)[1], cr: 30, lw: 5 }; })();
const PET = (() => { const w = .47, h = .33, [ex, ry] = px(w, h, .128, .043), [rx] = px(w, h, .034, 0); return { ex, ey: CH - px(w, h, 0, .178)[1], rx, ry, my: CH - px(w, h, 0, .083)[1], mw: 20, cx: px(w, h, .205, 0)[0], cy: CH - px(w, h, 0, .10)[1], cr: 30, lw: 5.5, cat: true }; })();

export class Face {
  constructor(mesh, kind, o) {
    const key = kind + o.iris + (o.lash ? 1 : 0) + (o.brow || '') + [o.liner, o.lips, o.big, o.moles].map((x) => x ? 1 : 0).join('') + (o.stub || '');
    const cnv = atlas(key, (g, f) => face(g, f, kind === 'pet' ? PET : HUMAN, o));
    const t = this.tex = new THREE.CanvasTexture(cnv);
    t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / 4, 1 / 4); t.anisotropy = 4;
    mesh.material = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    mesh.castShadow = false; mesh.renderOrder = 1;
    this.name = ''; this.blinkAt = 1 + Math.random() * 3; this.set('calme');
  }
  set(name) { this.base = name; }
  show(name) {
    if (name === this.name) return;
    this.name = name;
    const i = Math.max(0, FACES.indexOf(name));
    this.tex.offset.set((i % 4) / 4, 1 - ((i >> 2) + 1) / 4);
  }
  update(dt) {
    this.blinkAt -= dt;
    if (this.blinkAt < -.13) this.blinkAt = 2 + Math.random() * 3.5;
    const canBlink = ['calme', 'oh', 'triste', 'fache', 'timide', 'malin'].includes(this.base);
    this.show(this.blinkAt < 0 && canBlink ? 'cligne' : this.base);
  }
}

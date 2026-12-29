// Outils communs aux jeux : hasard partagé, manette tactile, clavier.
import { h, ic } from '../ui/dom.js';

/** hasard reproductible : la même graine donne la même partie aux deux joueurs */
export function rng(seed) { let a = seed >>> 0; const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.int = (n) => Math.floor(f() * n); f.pick = (l) => l[f.int(l.length)]; f.in = (x, y) => x + f() * (y - x); return f; }
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
export const turn = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * k; };
export const num = (v, d = 0) => typeof v === 'number' && Number.isFinite(v) ? v : d;

const HOLD = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
/** clavier : flèches ou lettres (la position des touches compte, donc ZQSD marche aussi) */
export class Keys {
  constructor(onAct) {
    this.s = new Set(); this.act = false;
    this.dn = (e) => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; const k = HOLD[e.code]; if (k) { this.s.add(k); e.preventDefault(); } if ((e.code === 'Space' || e.code === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!e.repeat) { this.act = true; onAct?.(true); } } };
    this.up = (e) => { const k = HOLD[e.code]; if (k) this.s.delete(k); if (e.code === 'Space' || e.code === 'Enter') { if (this.act) onAct?.(false); this.act = false; } };
    this.off = () => { this.s.clear(); this.act = false; };
    addEventListener('keydown', this.dn); addEventListener('keyup', this.up); addEventListener('blur', this.off);
  }
  get x() { return (this.s.has('r') ? 1 : 0) - (this.s.has('l') ? 1 : 0); }
  get y() { return (this.s.has('d') ? 1 : 0) - (this.s.has('u') ? 1 : 0); }
  dispose() { removeEventListener('keydown', this.dn); removeEventListener('keyup', this.up); removeEventListener('blur', this.off); }
}
/** manche virtuel : apparaît là où le pouce se pose */
export class Stick {
  constructor(zone, hud) {
    this.x = this.y = 0; this.id = null; this.el = h('<div class="manche" style="opacity:.0"><i></i></div>'); hud.append(this.el); const R = 52, nub = this.el.firstChild;
    const rest = () => { this.id = null; this.x = this.y = 0; nub.style.transform = ''; this.el.style.opacity = .55; this.el.style.left = '26px'; this.el.style.top = 'auto'; this.el.style.bottom = 'calc(26px + env(safe-area-inset-bottom,0px))'; };
    if (matchMedia('(pointer:coarse)').matches) rest();
    zone.addEventListener('pointerdown', (e) => { if (this.id !== null || e.pointerType === 'mouse') return; this.id = e.pointerId; const r = zone.getBoundingClientRect(); this.ox = e.clientX; this.oy = e.clientY; try { zone.setPointerCapture(e.pointerId); } catch {} Object.assign(this.el.style, { left: e.clientX - r.left - 64 + 'px', top: e.clientY - r.top - 64 + 'px', bottom: 'auto', opacity: 1 }); });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId !== this.id) return; let dx = e.clientX - this.ox, dy = e.clientY - this.oy; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } this.x = dx / R; this.y = dy / R; if (l < 7) this.x = this.y = 0; nub.style.transform = `translate(${dx}px,${dy}px)`; });
    const end = (e) => { if (e.pointerId === this.id) rest(); };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  }
}
export function actBtn(hud, icon, label, down, up) {
  const b = h(`<button class="act" type="button">${ic(icon)}<span>${label}</span></button>`); hud.append(b);
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} down(); });
  if (up) { b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); }
  b.oncontextmenu = (e) => e.preventDefault();
  return b;
}
export const nameTag = (hud, who, name) => { const e = h(`<div class="nomtag j${who}"></div>`); e.textContent = name; hud.append(e); return e; };
/** position d'un joueur distant, lissée entre deux nouvelles */
export class Ghost {
  constructor(keys, delay = .12) { this.keys = keys; this.b = []; this.delay = delay; }
  push(s, t) { this.b.push({ t, s }); if (this.b.length > 12) this.b.shift(); }
  at(t) {
    const b = this.b; if (!b.length) return null; t -= this.delay;
    let i = b.length - 1; while (i > 0 && b[i].t > t) i--;
    const A = b[i], B = b[i + 1]; if (!B || t <= A.t) return A.s;
    const k = clamp((t - A.t) / (B.t - A.t || 1), 0, 1), o = { ...A.s }; for (const n of this.keys) o[n] = lerp(num(A.s[n]), num(B.s[n]), k);
    return o;
  }
}

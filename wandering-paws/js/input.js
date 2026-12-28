// Clavier (positions physiques), souris, tactile, manette. Un doigt sur le joystick n'empêche jamais les autres boutons.
export class Input {
  constructor(el) {
    this.keys = new Set(); this.pressed = new Set(); this.mv = [0, 0]; this.look = [0, 0]; this.zoom = 0; this.run = false; this.touch = matchMedia('(pointer:coarse)').matches; this.block = false; this.joy = null; this.pt = new Map(); this.jumpHeld = false; this.actHeld = false; this.last = 'key';
    addEventListener('keydown', e => { if (e.target.matches?.('input,textarea')) return; if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault(); if (!e.repeat) { this.keys.add(e.code); this.pressed.add(e.code); this.last = 'key'; } }); addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.pt.clear(); this.joy = null; this.jumpHeld = this.actHeld = false; });
    el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('wheel', e => { e.preventDefault(); this.zoom += e.deltaY * .01; }, { passive: false });
    el.addEventListener('pointerdown', e => { el.focus?.(); if (e.pointerType !== 'mouse') { this.touch = true; this.last = 'touch'; } try { el.setPointerCapture(e.pointerId); } catch { } const left = e.pointerType !== 'mouse' && e.clientX < innerWidth * .42 && !this.joy; if (left) this.joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; else this.pt.set(e.pointerId, [e.clientX, e.clientY]); });
    el.addEventListener('pointermove', e => { if (this.joy?.id === e.pointerId) { let dx = e.clientX - this.joy.x, dy = e.clientY - this.joy.y; const L = Math.hypot(dx, dy); if (L > 62) { this.joy.x += dx * (1 - 62 / L); this.joy.y += dy * (1 - 62 / L); dx *= 62 / L; dy *= 62 / L; } this.joy.dx = dx / 62; this.joy.dy = dy / 62; return; } const p = this.pt.get(e.pointerId); if (!p) return; if (this.pt.size === 2) { const o = [...this.pt.entries()].find(([k]) => k !== e.pointerId)[1]; const a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); this.zoom += (a - b) * .06; } else { const k = e.pointerType === 'mouse' ? 1 : 1.5; this.look[0] += (e.clientX - p[0]) * k; this.look[1] += (e.clientY - p[1]) * k; } p[0] = e.clientX; p[1] = e.clientY; });
    const up = e => { if (this.joy?.id === e.pointerId) this.joy = null; this.pt.delete(e.pointerId); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); this.pads = {};
  }
  hit(...c) { return c.some(k => this.pressed.has(k)); }
  press(code) { this.pressed.add(code); }
  update() {
    const K = this.keys; let x = (K.has('KeyD') || K.has('ArrowRight') ? 1 : 0) - (K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0), y = (K.has('KeyS') || K.has('ArrowDown') ? 1 : 0) - (K.has('KeyW') || K.has('ArrowUp') ? 1 : 0); this.run = K.has('ShiftLeft') || K.has('ShiftRight'); let j = K.has('Space'), act = K.has('KeyE');
    if (this.joy) { x = this.joy.dx; y = this.joy.dy; this.run = Math.hypot(x, y) > .92; }
    const g = navigator.getGamepads?.()[0]; if (g?.connected) { const d = v => Math.abs(v) > .16 ? v : 0, b = i => g.buttons[i]?.pressed; if (d(g.axes[0]) || d(g.axes[1])) { x = g.axes[0]; y = g.axes[1]; this.run = Math.hypot(x, y) > .93 || b(10); this.last = 'pad'; } this.look[0] += d(g.axes[2]) * 14; this.look[1] += d(g.axes[3]) * 10;[[0, 'Space'], [2, 'KeyE'], [3, 'KeyF'], [1, 'KeyG'], [4, 'KeyL'], [5, 'KeyP'], [8, 'KeyM'], [9, 'Escape'], [12, 'KeyB'], [13, 'KeyJ'], [11, 'KeyV']].forEach(([i, c]) => { if (b(i) && !this.pads[i]) this.pressed.add(c); this.pads[i] = b(i); }); j ||= b(0); act ||= b(2); if (b(7)) y = -1; if (b(6)) y = 1; }
    const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } this.mv = this.block ? [0, 0] : [x, y]; this.jump = !this.block && (j || this.jumpHeld); this.act = act || this.actHeld;
  }
  end() { this.pressed.clear(); this.look[0] = this.look[1] = 0; this.zoom = 0; }
}

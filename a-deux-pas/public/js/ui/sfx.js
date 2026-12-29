// Petits sons fabriqués à la volée (aucun fichier audio).
import { mem } from '../store/base.js';
let ac, out, muted = mem.get('muet', false);
const wake = () => { if (!ac) { const A = self.AudioContext || self.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = .5; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); } if (ac.state === 'suspended') ac.resume().catch(() => {}); };
for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, wake, { passive: true });
export const isMuted = () => muted;
export const setMuted = (m) => { muted = m; mem.set('muet', m); };
function tone(f, d = .15, { type = 'sine', to, v = .3, at = 0, a = .005 } = {}) {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + d);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02);
}
let nb;
function noise(d = .2, { f = 1200, to, q = 1, v = .3, at = 0, type = 'bandpass' } = {}) {
  if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = nb; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + d + .02);
}
const chord = (fs, step = .07, o) => fs.forEach((f, i) => tone(f, .32, { v: .2, type: 'triangle', at: i * step, ...o }));
const air = (N, o = {}) => N.split(' ').forEach((x, i) => { const [f, b] = x.split('/'); if (+f) tone(+f, o.d || .5, { v: .16, type: 'triangle', at: i * (o.p || .24), ...o }); if (b) tone(+b, .9, { v: .12, at: i * (o.p || .24) }); });
const AIRS = ['523/262 659 784 659 880/220 784 659 523 587/175 698 880 698 784/196 659 587 523/262', '659/220 784 880 784 659/175 587 523 587 659/262 659 587 587/196 523/262', '784/262 659 523 659 784/196 784 784 0 698/220 698 698 0 784/262 1047 1047'];
const S = {
  piano: () => air(AIRS[Math.floor(Math.random() * 3)]), vinyle: () => { noise(4.5, { f: 5200, v: .012, q: .4 }); air('392/196 494 587 494 440/220 523 659 523 349/175 440 523 440 392/196 494 587 784', { p: .28, d: .4, type: 'sine', v: .15 }); },
  feu: () => { for (let i = 0; i < 9; i++) noise(.04, { f: 900 + Math.random() * 1800, v: .16, at: Math.random() * 1.6, q: 2 }); }, clic: () => tone(1300, .03, { v: .12, type: 'square' }), cuisine: () => { noise(1.4, { f: 4200, v: .09, q: .5 }); tone(700, .05, { v: .1, at: .3 }); }, arcade: () => chord([523, 784, 659, 1047], .08, { type: 'square', v: .06 }),
  pop: () => tone(420, .1, { to: 880, v: .25 }), tap: () => tone(620, .06, { v: .14, type: 'triangle' }),
  envoi: () => { tone(520, .12, { to: 1040, v: .22 }); }, recu: () => chord([784, 1175], .09), bisou: () => { noise(.07, { f: 2600, q: 5, v: .4 }); tone(900, .12, { to: 1700, v: .18, at: .05 }); },
  piece: () => { tone(988, .08, { type: 'square', v: .08 }); tone(1319, .25, { type: 'square', v: .08, at: .07 }); }, coeur: () => chord([659, 784, 988], .05),
  gagne: () => chord([523, 659, 784, 1047, 784, 1047, 1319], .1), perdu: () => chord([523, 466, 392, 330], .15), bien: () => chord([659, 880], .07), rate: () => { tone(220, .22, { to: 130, type: 'sawtooth', v: .12 }); },
  lance: () => noise(.18, { f: 700, to: 2400, v: .28 }), pouf: () => { noise(.22, { f: 900, to: 180, v: .5, q: .6 }); tone(180, .14, { to: 70, v: .35 }); }, saut: () => tone(300, .18, { to: 640, v: .2, type: 'triangle' }),
  glisse: () => noise(.35, { f: 3200, to: 1500, v: .1, q: .5 }), turbo: () => { noise(.5, { f: 500, to: 3500, v: .25 }); tone(330, .4, { to: 990, v: .14, type: 'sawtooth' }); },
  bip: () => tone(660, .12, { v: .25, type: 'triangle' }), go: () => tone(1320, .4, { v: .28, type: 'triangle' }),
  putt: () => { tone(900, .05, { to: 500, v: .35, type: 'triangle' }); noise(.04, { f: 3000, v: .2 }); }, tac: () => tone(480, .05, { to: 300, v: .18, type: 'triangle' }), trou: () => { tone(300, .1, { to: 160, v: .3 }); chord([784, 988, 1319], .08); }, plouf: () => { noise(.4, { f: 800, to: 300, v: .4, q: .7 }); tone(400, .3, { to: 120, v: .2, at: .05 }); },
  pose: () => tone(340, .07, { to: 260, v: .25, type: 'triangle' }), prend: () => tone(440, .07, { to: 620, v: .2, type: 'triangle' }), gresille: () => noise(.6, { f: 5200, v: .07, q: .5 }), brule: () => noise(.5, { f: 1500, to: 400, v: .2 }), service: () => { tone(1568, .5, { v: .2 }); tone(2093, .6, { v: .14, at: .03 }); },
  miam: () => { for (let i = 0; i < 4; i++) noise(.06, { f: 1400 + i * 100, v: .3, at: i * .14, q: 2 }); }, eau: () => { for (let i = 0; i < 6; i++) tone(500 + Math.random() * 700, .08, { to: 1300, v: .1, at: i * .07 }); }, dodo: () => chord([523, 440, 349], .22, { type: 'sine' }),
  cat: () => { tone(620, .34, { to: 480, v: .2, type: 'triangle', a: .06 }); tone(930, .3, { to: 700, v: .07, a: .06 }); }, shiba: () => { tone(420, .09, { to: 240, v: .3, type: 'sawtooth' }); tone(440, .1, { to: 230, v: .3, type: 'sawtooth', at: .17 }); }, lapin: () => { tone(1300, .07, { to: 1700, v: .13 }); tone(1500, .08, { to: 1900, v: .13, at: .1 }); }, dragon: () => { tone(260, .4, { to: 430, v: .16, type: 'sawtooth', a: .05 }); noise(.35, { f: 900, v: .12, at: .1 }); },
  sonne: () => { for (const k of [0, .55]) chord([784, 988, 1175], .08, { at: undefined }), k; },
};
S.sonne = () => [784, 988, 1175, 988, 784, 988, 1175].forEach((f, i) => tone(f, .25, { v: .2, type: 'triangle', at: i * .12 }));
export function sfx(n) { if (muted || !ac || ac.state !== 'running') return; try { S[n]?.(); } catch {} }
export const buzz = (p = 12) => { try { navigator.vibrate?.(p); } catch {} };

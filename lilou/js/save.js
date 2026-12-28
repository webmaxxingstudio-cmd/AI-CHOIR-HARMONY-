const K = 'lilou-v1', D = () => ({ lv: 1, st: {}, met: {}, vu: 0, fini: 0, ec: 0, xp: 0, sk: 0, sp: 0, fini2: 0, opt: { m: .7, s: .8, sens: 1, inv: false, q: 'auto' } });
let data = D(); try { const j = JSON.parse(localStorage.getItem(K)); if (j && j.st) data = { ...D(), ...j, opt: { ...D().opt, ...j.opt } }; } catch { }
// anciennes sauvegardes : l'expérience est reconstituée, et le livre II s'ouvre après la fin du premier
if (!data.xp && Object.keys(data.st).length) data.xp = Object.values(data.st).reduce((a, s) => a + 130 + (s.p || 0) + (s.s || 0) * 15 + (s.e || 0) * 20, 0) + Object.keys(data.met).length * 25;
if (data.fini && data.lv < 11) data.lv = 11;
for (const k of ['sk', 'sp', 'xp', 'lv']) if (!Number.isFinite(data[k])) data[k] = D()[k];
export const save = data; export const store = () => { try { localStorage.setItem(K, JSON.stringify(data)); } catch { } };
export const stars = () => Object.values(data.st).reduce((a, s) => a + (s.e || 0), 0);
export const ECH = [['#ff4f45', 0, 'Coquelicot'], ['#ffb52e', 5, 'Tournesol'], ['#2fc4b2', 10, 'Lagon'], ['#7a6bff', 16, 'Glycine'], ['#ff7ac0', 22, 'Cerisier'], ['#f4f7ff', 28, 'Lune'], ['#58e0ff', 34, 'Aurore'], ['#3a2f6a', 40, 'Minuit']];

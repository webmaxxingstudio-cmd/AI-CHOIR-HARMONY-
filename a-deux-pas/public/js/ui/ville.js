// Choix d'une ville avec recherche, sans rien demander à Internet.
import { villes, pays, tz } from '../data/cities.js';
import { h, $, esc, ic } from './dom.js';
import { km } from '../three/globe.js';

const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
let idx;
const index = () => idx ||= villes.map((v) => norm(v[0]) + (v[5] ? '|' + norm(v[5]) : ''));
const city = (v) => ({ name: v[0], cc: v[1], lat: v[2], lng: v[3], tz: tz[v[4]] });
export const country = (c) => pays[c?.cc] || '';
export function search(q, n = 6) {
  q = norm(q); if (!q) return [];
  const a = [], b = [];
  index().forEach((s, i) => { const p = s.startsWith(q) || s.includes('|' + q); if (p) a.push(i); else if (b.length < n && s.includes(' ' + q)) b.push(i); });
  return [...a, ...b].slice(0, n).map((i) => city(villes[i]));
}
export const nearest = (p) => { let best, d = 1e9; for (const v of villes) { const k = km(p, { lat: v[2], lng: v[3] }); if (k < d) { d = k; best = v; } } return city(best); };

export function cityField(id, label, value, onpick) {
  const el = h(`<div class="col" style="gap:6px"><label class="f" for="${id}"><span>${esc(label)}</span></label><div class="row"><input id="${id}" class="grow" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="${id}-l" placeholder="Cherche ta ville"><button class="ib" type="button" aria-label="Utiliser ma position" hidden>${ic('avion')}</button></div><div class="liste-v" id="${id}-l" role="listbox" hidden></div></div>`);
  const inp = $('input', el), list = $('.liste-v', el), geo = $('.ib', el);
  let cur = value || null;
  const show = (c) => c ? `${c.name}, ${country(c)}` : '';
  inp.value = show(cur);
  const pick = (c) => { cur = c; inp.value = show(c); list.hidden = true; inp.setAttribute('aria-expanded', 'false'); onpick?.(c); };
  inp.onfocus = () => inp.select();
  inp.oninput = () => {
    const r = search(inp.value); cur = null; list.hidden = !r.length; inp.setAttribute('aria-expanded', String(!!r.length));
    list.replaceChildren(...r.map((c) => { const b = h(`<button type="button" role="option">${esc(show(c))}</button>`); b.onpointerdown = (e) => e.preventDefault(); b.onclick = () => pick(c); return b; }));
  };
  inp.onkeydown = (e) => { if (e.key === 'Enter' && !list.hidden) { e.preventDefault(); list.firstChild?.click(); } if (e.key === 'ArrowDown') { e.preventDefault(); list.firstChild?.focus(); } };
  inp.onblur = () => setTimeout(() => { if (list.contains(document.activeElement)) return; if (!cur && inp.value) { const r = search(inp.value, 1)[0]; if (r) pick(r); } list.hidden = true; }, 120);
  if (navigator.geolocation && isSecureContext && !self.claude) { geo.hidden = false; geo.onclick = () => navigator.geolocation.getCurrentPosition((p) => pick(nearest({ lat: p.coords.latitude, lng: p.coords.longitude })), () => { inp.focus(); }, { timeout: 9000 }); }
  return { el, get value() { return cur || (inp.value ? search(inp.value, 1)[0] || null : null); } };
}

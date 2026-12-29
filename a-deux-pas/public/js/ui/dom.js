// Petits outils d'interface.
const P = {
  coeur: '<path d="M12 20.5S3.5 15.4 3.5 9.3A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.5c0 6.1-8.5 11.2-8.5 11.2z"/>', maison: '<path d="M4 11.5 12 4.5l8 7V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/><path d="M9.8 20v-5h4.4v5"/>', bulle: '<path d="M20.5 11.6c0 4.1-3.8 7.4-8.5 7.4-1 0-2-.2-3-.5L4 20l1.4-3.7a6.8 6.8 0 0 1-1.9-4.7C3.5 7.5 7.3 4.2 12 4.200s8.5 3.3 8.5 7.400z"/>',
  patte: '<ellipse cx="6" cy="11" rx="1.7" ry="2.2"/><ellipse cx="10" cy="6.8" rx="1.7" ry="2.3"/><ellipse cx="14.5" cy="6.8" rx="1.7" ry="2.3"/><ellipse cx="18.3" cy="11" rx="1.7" ry="2.2"/><path d="M12.2 12c-2.6 0-5.2 3-5.2 5.3 0 1.7 1.3 2.5 2.7 2.5 1 0 1.6-.4 2.5-.4s1.5.4 2.5.4c1.4 0 2.7-.8 2.7-2.5 0-2.3-2.6-5.3-5.2-5.300z"/>',
  manette: '<path d="M7.5 7h9a5 5 0 0 1 4.9 4l.6 3.600a2.9 2.9 0 0 1-5 2.400L15.4 15H8.600L7 17a2.9 2.9 0 0 1-5-2.400L2.6 11a5 5 0 0 1 4.9-4z"/><path d="M8 9.500v3M6.5 11h3M15.5 10.200v0M17.5 12v0"/>', album: '<rect x="3.5" y="5" width="17" height="14.5" rx="3"/><circle cx="8.8" cy="10" r="1.5"/><path d="m4 17 4.5-3.5 3 2 4-4 5 4.5"/>',
  envoyer: '<path d="M4.5 12 20 4.5 15.5 20l-3.7-6.200z"/><path d="M11.8 13.8 20 4.5"/>', photo: '<path d="M4 8.500A1.5 1.5 0 0 1 5.5 7h2L9 4.800h6L16.5 7h2A1.5 1.5 0 0 1 20 8.500v9a1.5 1.5 0 0 1-1.5 1.500h-13A1.5 1.5 0 0 1 4 17.500z"/><circle cx="12" cy="12.8" r="3.4"/>', micro: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.500a6.5 6.5 0 0 0 13 0M12 18v2.7"/>', sourire: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14c.8 1.3 2 2 3.5 2s2.7-.7 3.5-2M9 9.500v.4M15 9.500v.4"/>',
  canape: '<path d="M6 11V8a2.5 2.5 0 0 1 2.500-2.500h7A2.500 2.500 0 0 1 18 8v3"/><path d="M3.500 12.500a2 2 0 0 1 4 0V14h9v-1.500a2 2 0 0 1 4 0V18h-17zM6 18v1.800M18 18v1.800"/>', tourne: '<path d="M19 12a7 7 0 1 1-2.300-5.200"/><path d="M19.500 3.500v4.300h-4.300"/>', retour: '<path d="M8 5 4 9l4 4"/><path d="M4.500 9H14a5 5 0 0 1 0 10H9"/>', idee: '<path d="M9 17.500c0-2-3-3.300-3-7a6 6 0 0 1 12 0c0 3.700-3 5-3 7zM10 20.500h4"/>', soleil: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>', bisou: '<path d="M3.500 12c3-4 5.500-5 7-3.500.6.500 1 .8 1.500.8s.9-.3 1.500-.8c1.500-1.500 4-.5 7 3.500-3 4.500-5.700 6-8.500 6s-5.500-1.500-8.500-6z"/><path d="M3.500 12c4 .8 13 .8 17 0"/>', pinceau: '<path d="M4 5h13v5H4zM17 7h3v5.500l-8 1.500v3M10.500 17h3v3.500h-3z"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>', ok: '<path d="m5 12.5 4.5 4.500L19 7.5"/>', okok: '<path d="m2.5 12.5 4 4L15 8M10.5 15.500l1.5 1.500L21 8"/>', plus: '<path d="M12 5v14M5 12h14"/>', crayon: '<path d="m4.5 19.5.8-4L16 4.800a2 2 0 0 1 2.9 0l.3.300a2 2 0 0 1 0 2.900L8.5 18.700z"/>', poub: '<path d="M5 7h14M10 7V4.500h4V7M6.8 7l.8 12.500h8.800L17.2 7"/>', reponse: '<path d="M9.5 7 4.5 12l5 5M5 12h8.500a6 6 0 0 1 6 6"/>', copie: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 5.500a2 2 0 0 0-2-1h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 1 2"/>',
  bras: '<path d="M8 12.500c-2.5 0-4-1.4-4-3.300C4 7.4 5.3 6 7 6c1.3 0 2.3.8 2.8 1.800M16 12.500c2.5 0 4-1.4 4-3.300C20 7.4 18.7 6 17 6c-1.3 0-2.3.8-2.8 1.8"/><path d="M5.5 14.500C7 18 9.3 19.5 12 19.500s5-1.5 6.5-5"/>', etoile: '<path d="m12 4 2.4 5 5.5.7-4 3.8 1 5.5-4.9-2.700L7.1 19l1-5.5-4-3.8 5.5-.7z"/>', os: '<path d="M7.5 14.3 14.3 7.500a2.5 2.5 0 1 1 4.2-.9 2.5 2.5 0 1 1-1 4.200l-6.8 6.800a2.5 2.5 0 1 1-4.2.9 2.5 2.5 0 1 1 1-4.200z"/>', balle: '<circle cx="12" cy="12" r="8.5"/><path d="M5.5 7c3.5 1.5 5 5 3.5 12.500M18.5 7c-3.5 1.5-5 5-3.5 12.5"/>', goutte: '<path d="M12 3.800c3.5 4.3 5.7 7.2 5.7 10.200a5.7 5.7 0 0 1-11.4 0c0-3 2.2-5.9 5.7-10.200z"/>', lune: '<path d="M19.5 14.500A8 8 0 0 1 9.5 4.500a8 8 0 1 0 10 10z"/>', sac: '<path d="M6 8.500h12l1 11H5zM9 8.500V7a3 3 0 0 1 6 0v1.5"/>',
  lettre: '<rect x="3.5" y="6" width="17" height="12.5" rx="2.5"/><path d="m4.5 8 7.5 5.500L19.5 8"/>', cadenas: '<rect x="5.5" y="11" width="13" height="9" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>', son: '<path d="M4.5 9.500v5h3.300L12.5 18V6L7.8 9.500zM16 9.500a4 4 0 0 1 0 5M18.5 7a7.5 7.5 0 0 1 0 10"/>', muet: '<path d="M4.5 9.500v5h3.300L12.5 18V6L7.8 9.500zM16.5 9.800l4 4.400M20.5 9.800l-4 4.4"/>', cloche: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.5 1.500h-15zM10 20.500h4"/>', sortir: '<path d="M13.5 5h-7A1.5 1.5 0 0 0 5 6.500v11A1.5 1.5 0 0 0 6.5 19h7M10.5 12H20M16.5 8.5 20 12l-3.5 3.5"/>', gens: '<circle cx="8.5" cy="8.5" r="3"/><path d="M3 19c.3-3.5 2.5-5.5 5.5-5.500S13.7 15.5 14 19"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M16 14c2.8-.2 4.7 1.6 5 5"/>', des: '<rect x="4.5" y="4.5" width="15" height="15" rx="4"/><path d="M9 9v0M15 15v0M9 15v0M15 9v0M12 12v0"/>', lien: '<path d="M10 14.500a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.700l-1 1M14 9.500a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.700l1-1"/>', bas: '<path d="m6 9.5 6 6 6-6"/>', jouer: '<path d="M8 5.500v13l10.5-6.500z" fill="currentColor"/>', pause: '<path d="M8.5 6v12M15.5 6v12"/>', gomme: '<path d="m9 19-4.5-4.500a1.8 1.8 0 0 1 0-2.500L12 4.500a1.8 1.8 0 0 1 2.5 0l5 5a1.8 1.8 0 0 1 0 2.500l-7 7zM9 19h11M8.5 8l7.5 7.5"/>', avion: '<path d="M10.5 13.5 4 11l1.5-1.5 7 .5L17 5.500a1.8 1.8 0 0 1 2.5 2.500L15 12.500l.5 7L14 21z"/>',
};
export const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** crée un élément depuis du HTML (déjà échappé) */
export function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
/** change le contenu seulement s'il est différent */
export function put(el, html) { if (el && el._h !== html) { el._h = html; el.innerHTML = html; } }
export function text(el, t) { if (el && el.textContent !== t) el.textContent = t; }

let box;
export function toast(msg, { act, label, ms = 3600 } = {}) {
  box ||= document.body.appendChild(h('<div class="toasts" role="status" aria-live="polite"></div>'));
  const t = h(`<div class="toast"><span class="grow">${esc(msg)}</span></div>`);
  const end = () => t.remove();
  if (act) { const b = h(`<button class="b j s">${esc(label)}</button>`); b.onclick = () => { end(); act(); }; t.append(b); const x = h(`<button class="ib" style="color:#fff" aria-label="Fermer">${ic('x')}</button>`); x.onclick = end; t.append(x); }
  while (box.children.length > 2) box.firstChild.remove();
  box.append(t); setTimeout(end, ms);
  return end;
}

/** ouvre une fenêtre ; rend {el, close} */
export function sheet(html, { cls = '', onclose } = {}) {
  const d = h(`<dialog class="${cls}"><div class="fen"><button class="ib ferme" aria-label="Fermer">${ic('x')}</button>${html}</div></dialog>`);
  document.body.append(d);
  const close = () => { if (d.open) d.close(); };
  d.addEventListener('close', () => { d.remove(); onclose?.(); });
  d.addEventListener('pointerdown', (e) => { if (e.target === d) close(); });
  $('.ferme', d).onclick = close;
  d.showModal(); document.activeElement?.blur();
  return { el: $('.fen', d), close };
}
export function ask(title, msg, yes = 'Oui', no = 'Annuler') {
  return new Promise((ok) => {
    let r = false;
    const s = sheet(`<h2>${esc(title)}</h2><p>${esc(msg)}</p><div class="row"><button class="b n grow" data-n>${esc(no)}</button><button class="b grow" data-y>${esc(yes)}</button></div>`, { onclose: () => ok(r) });
    $('[data-y]', s.el).onclick = () => { r = true; s.close(); }; $('[data-n]', s.el).onclick = s.close;
  });
}

/** pluie de coeurs sur tout l'écran */
export function hearts(n = 26) {
  const p = document.body.appendChild(h('<div class="pluie"></div>')), cols = ['#e5345a', '#ff8fa3', '#ffc93c', '#ff6f86'];
  for (let i = 0; i < n; i++) { const s = 22 + Math.random() * 40, e = h(ic('coeur')); e.style.cssText = `left:${Math.random() * 100}%;width:${s}px;height:${s}px;fill:${cols[i % 4]};--dx:${(Math.random() - .5) * 160}px;--rot:${(Math.random() - .5) * 90}deg;animation-delay:${Math.random() * .7}s`; p.append(e); }
  setTimeout(() => p.remove(), 3600);
}
export function shout(txt, img) { const e = document.body.appendChild(h(`<div class="gros-mot">${img ? `<img alt="" src="${img}">` : ''}<b>${esc(txt)}</b></div>`)); setTimeout(() => e.remove(), 2800); }

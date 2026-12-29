// Atelier : chacun crée son petit personnage.
import * as THREE from '../../vendor/three.module.min.js';
import { h, $, $$, ic } from './dom.js';
import { sfx } from './sfx.js';
import { stage, light } from '../three/stage.js';
import { Character, SKINS, HAIR_COLORS, CLOTHES, EYES, HAIRS, HATS, CUTS, READY, randomLook } from '../three/character.js';
import { portrait } from '../three/portraits.js';
import { blob } from '../three/fx.js';

export class Podium {                                            // petit plateau avec un personnage qui tourne au doigt
  constructor(look, y = .78, dist = 5.4) {
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(24, 1, .1, 40);
    light(this.scene, { size: 2 }); this.c = new Character(look); this.scene.add(this.c.root, blob(.55, .3));
    this.camera.position.set(0, y + .25, dist); this.camera.lookAt(0, y, 0); this.ry = this.ty = .0; this.dist = dist; this.y = y;
  }
  resize(w, hh) { const a = w / hh, d = this.dist * Math.max(1, .85 / a); this.camera.position.set(0, this.y + .25, d); }
  bind(host) { let x = null; host.style.touchAction = 'pan-y'; host.onpointerdown = (e) => { x = e.clientX; this.moved = 0; }; host.onpointermove = (e) => { if (x == null) return; this.ty += (e.clientX - x) * .012; this.moved += Math.abs(e.clientX - x); x = e.clientX; }; host.onpointerup = host.onpointercancel = () => { if (x != null && this.moved < 6) this.hop(); x = null; }; }
  hop() { const p = [['hourra', 'joie'], ['coucou', 'joie'], ['danse', 'clin'], ['rire', 'rire'], ['coeur', 'amour']][Math.floor(Math.random() * 5)]; this.c.play(p[0], p[1], 1.6); sfx('pop'); }
  update(dt) { this.ry += (this.ty - this.ry) * Math.min(1, dt * 10); this.c.root.rotation.y = this.ry; this.c.update(dt); }
}

export function avatarEditor(look) {
  let L = { ...look };
  const sw = (k, list) => `<div class="nuances" data-k="${k}">${list.map((c, i) => `<button type="button" style="--c:${c}" data-v="${c}" aria-label="Couleur ${i + 1}"></button>`).join('')}</div>`;
  const pu = (k, list) => `<div class="puces" data-k="${k}">${list.map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join('')}</div>`;
  const TABS = {
    Visage: `<div><p class="lab">Peau</p>${sw('skin', SKINS)}</div><div><p class="lab">Yeux</p>${sw('eyes', EYES)}</div><div><p class="lab">Détails</p><div class="puces" data-multi><button type="button" data-b="lash">Cils</button><button type="button" data-b="liner">Eye-liner</button><button type="button" data-b="lips">Bouche rosée</button><button type="button" data-b="brows">Gros sourcils</button><button type="button" data-b="moles">Grains de beauté</button><button type="button" data-b="stubble">Moustache et bouc</button><button type="button" data-b="beard">Barbe</button><button type="button" data-b="hoops">Créoles</button><button type="button" data-b="stud">Piercing au nez</button><button type="button" data-g="rondes">Lunettes</button><button type="button" data-g="soleil">Lunettes de soleil</button></div></div>`,
    Cheveux: `${pu('hair', HAIRS)}<div><p class="lab">Couleur</p>${sw('hairColor', HAIR_COLORS)}</div>`,
    Habits: `<div><p class="lab">Haut</p>${pu('cut', CUTS)}<div style="height:10px"></div>${sw('top', CLOTHES)}</div><div><p class="lab">Bas</p>${sw('bottom', CLOTHES)}</div><div><p class="lab">Chaussures</p>${sw('shoes', CLOTHES)}</div><div class="puces" data-multi><button type="button" data-b="heart">Cœur sur le pull</button></div>`,
    Chapeaux: `${pu('hat', HATS)}<div><p class="lab">Couleur</p>${sw('hatColor', CLOTHES)}</div>`,
  };
  const el = h(`<div class="edit"><div class="prets">${READY.map((l, i) => `<button type="button" data-pret="${i}" aria-label="Personnage prêt ${i + 1}"><img alt="" src="${portrait(l)}"></button>`).join('')}<p class="dim sm">Vos personnages sont prêts : touche le tien, puis change ce que tu veux.</p></div><div class="scene"><button type="button" class="pil" style="position:absolute;right:10px;bottom:12px;z-index:2">${ic('des')}Au hasard</button></div><div class="onglets" role="tablist" style="margin:0">${Object.keys(TABS).map((t) => `<button type="button" role="tab" data-t="${t}" style="background:var(--soft)">${t}</button>`).join('')}</div><div class="col corps" style="gap:14px"></div></div>`);
  const host = $('.scene', el), pod = new Podium(L); pod.bind(host);
  const mark = () => { for (const g of $$('[data-k]', el)) for (const b of $$('button', g)) { const o = String(L[g.dataset.k] ?? '') === b.dataset.v; b.classList.toggle('oui', o); b.setAttribute('aria-pressed', o); } for (const b of $$('[data-b]', el)) b.classList.toggle('oui', !!L[b.dataset.b]); for (const b of $$('[data-g]', el)) b.classList.toggle('oui', L.glasses === b.dataset.g); };
  const tab = (t) => { $('.corps', el).innerHTML = TABS[t]; $$('[role=tab]', el).forEach((b) => { const o = b.dataset.t === t; b.setAttribute('aria-selected', o); b.style.background = o ? '' : 'var(--soft)'; }); mark(); };
  const apply = () => { pod.c.setLook(L); pod.c.play('hourra', 'joie', .5); mark(); sfx('pop'); };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.t) return tab(b.dataset.t);
    if (b.classList.contains('pil')) { L = randomLook(); return apply(); }
    if (b.dataset.pret) { L = { ...READY[b.dataset.pret] }; return apply(); }
    const k = b.closest('[data-k]')?.dataset.k;
    if (k) L[k] = b.dataset.v; else if (b.dataset.b) L[b.dataset.b] = !L[b.dataset.b]; else if (b.dataset.g) L.glasses = L.glasses === b.dataset.g ? '' : b.dataset.g; else return;
    apply();
  });
  tab('Visage');
  return { el, get look() { return { ...L }; }, mount: () => stage.show(pod, host), unmount: () => { stage.leave(pod); pod.c.dispose(); } };
}

// L'onglet des jeux : six cartes, les records, et les dessins à deviner.
import { h, $, ic, esc, put } from '../ui/dom.js';
import { sfx } from '../ui/sfx.js';
import { scenic, pose } from '../three/portraits.js';
import { prop, part, clayOf } from '../three/models.js';
import { Pet } from '../three/pet.js';
import { stage } from '../three/stage.js';
import { Room } from '../games/salle.js';
import neige from '../games/neige.js';
import creperie from '../games/creperie.js';
import golf from '../games/golf.js';
import luge from '../games/luge.js';
import dessin from '../games/dessin.js';
import appart from '../games/appart.js';
import { meuble, allumer } from '../games/meubles.js';
import * as THREE from '../../vendor/three.module.min.js';

const GAMES = { appart, neige, creperie, golf, luge, dessin };
const P = (s, n, x, y, z, k = 1, r = 0, m) => { const o = prop(n, x, y, z, k, r, m); s.add(o); return o; };
const ground = (s, c) => { const g = new THREE.Mesh(new THREE.CircleGeometry(12, 40), new THREE.MeshStandardMaterial({ color: c, roughness: 1 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; s.add(g); };
const ball = (s, x, y, z, r, c = '#fff') => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 3), clayOf(c, { vertex: false })); m.position.set(x, y, z); m.castShadow = true; s.add(m); return m; };
const SHOT = {
  appart: (s, a, b) => { ground(s, '#f3cda4'); const w = new THREE.Mesh(new THREE.BoxGeometry(12, 6, .1), clayOf('#ffc9d4', { vertex: false })); w.position.set(0, 2.9, -1.5); w.receiveShadow = true; s.add(w); const M = (k, x, z, c, y = 0, r = 0) => { const g = meuble(k, c); allumer(g, .8); g.position.set(x, y, z); g.rotation.y = r; s.add(g); }; M('tapisr', 0, .5, '#86cbe8'); M('canape', 0, -.75, '#ff8fa6'); M('lampadaire', -1.75, -.95); M('biblio', 2.15, -1.15); M('neon', 0, -1.42, null, 1.5); M('plante', 2.75, .1); M('chevet', -2.6, -.7); M('ours', -2.6, -.7, null, .5); M('basse', -2.3, .75, null, 0, .3); M('crepes', -2.3, .75, null, .4); const p = [pose(s, a, 'assis', 'joie', -.42, .2, -.62), pose(s, b, 'assis', 'joie', .42, -.2, -.62)]; p.forEach((c) => { c.root.position.y = .47; }); return p; },
  neige: (s, a, b) => { ground(s, '#f3f9ff'); P(s, 'fort', .1, 0, -.1, 1); P(s, 'pine', -2.6, 0, -2.2, 1.3); P(s, 'pine', 2.7, 0, -2.6, 1.5); P(s, 'pine', .4, 0, -3.4, 1.5); P(s, 'snowman', 1.0, 0, -1.9, 1); ball(s, .15, 1.45, .3, .15); ball(s, -.35, 1.75, .1, .12); return [pose(s, a, 'lance', 'joie', -1.25, .95), pose(s, b, 'touche', 'rire', 1.35, -.8)]; },
  creperie: (s, a, b) => { ground(s, '#ffd3a8'); const o = new THREE.Mesh(new THREE.BoxGeometry(4.6, .75, .9), clayOf('#ff9b86', { vertex: false })); o.position.set(0, .14, .65); s.add(o); const t = new THREE.Mesh(new THREE.BoxGeometry(4.8, .1, 1), clayOf('#fffaf0', { vertex: false })); t.position.set(0, .55, .65); t.receiveShadow = true; s.add(t); P(s, 'plate', 0, .6, .8, 1.2); P(s, 'crepe', 0, .66, .8, 1.05); P(s, 'strawberry', .06, .7, .8, .7); P(s, 'jar', -1.75, .6, .7, 1); P(s, 'banana', .5, .6, .9, .9, .3); P(s, 'flour', 1.8, .6, .6, 1.1); P(s, 'strawberry', -.45, .6, .9, .7); return [pose(s, a, 'coucou', 'joie', -.95, .2, -.35), pose(s, b, 'hourra', 'joie', .95, -.2, -.35)]; },
  golf: (s, a, b) => { ground(s, '#9adf86'); P(s, 'mill', 2.0, 0, -2.4, 1.25); P(s, 'blades', 2.0, 1.25, -1.78, .95); P(s, 'cherry', -2.5, 0, -2, 1.3); P(s, 'mushroom', -.05, 0, .5, .9); P(s, 'flower', -.2, 0, 1.2, 1); P(s, 'flower', 1.9, 0, .9, 1.1); ball(s, -.35, .13, 1.0, .13, '#ff7d95'); return [pose(s, a, 'golf', 'malin', -1.05, .7, .2), pose(s, b, 'hourra', 'joie', .75, -.3, -.4)]; },
  luge: (s, a, b) => { ground(s, '#f3f9ff'); const r = []; [[-.95, .5, a, 'rire', .35], [.95, -.35, b, 'joie', .2]].forEach(([x, z, l, f, ry]) => { P(s, 'sled', x, 0, z, 1.25, ry); r.push(pose(s, l, 'luge', f, x, ry, z - .1)); r.at(-1).root.position.y = .3; }); P(s, 'pine', -2.6, 0, -2, 1.5); P(s, 'pine', 2.6, 0, -2.2, 1.7); P(s, 'pine', -.6, 0, -3, 1.6); P(s, 'penguin', 2.1, 0, -.1, 1, -.5); P(s, 'heart', -.05, 1.75, -.6, .4, .2); return r; },
  dessin: (s, a, b) => { ground(s, '#cbbcff'); const o = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.35, .08), clayOf('#fff', { vertex: false })); o.position.set(0, .95, -.35); o.rotation.x = -.12; o.castShadow = true; s.add(o); P(s, 'heart', 0, .95, -.24, .62, 0); for (const x of [-.45, .45]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, 1.7, 10), clayOf('#b98050', { vertex: false })); l.position.set(x, .7, -.55); l.rotation.z = -x * .22; s.add(l); } ball(s, -.1, .1, .8, .1, '#ffd23f'); ball(s, .15, .1, 1, .1, '#3f8cff'); ball(s, .42, .1, .8, .1, '#43b978'); return [pose(s, a, 'dessine', 'malin', -1.1, .75), pose(s, b, 'pense', 'oh', 1.1, -.5)]; },
};
export function jeux(app, el) {
  const s = app.store, room = new Room(app, GAMES); app.room = room; let mounted = false;
  dessin.extra = (r) => { const n = pend().length; return n ? `<button class="b j full" data-x="0">Deviner son dessin</button>` : ''; };
  dessin.onextra = () => guess(pend()[0].id);
  const pend = () => s.all('drawings').filter((d) => d.by !== s.me && !d.done);
  const guess = (id) => { room.open('dessin', true); room.mode = 'devine'; room.docId = id; room.lobby = true; room.launch({ sid: 'solo', seed: 1, host: true, solo: true }).finally(() => {}); };
  el.innerHTML = '<div class="defile"><div class="page"><div class="row"><h1 class="grow">Jeux</h1><span class="dim sm" data-n></span></div><div data-d></div><div class="jeux"></div><p class="dim sm c">Chaque partie rapporte des cœurs, à dépenser pour votre compagnon.</p></div></div>';
  const paint = () => {
    if (!mounted) return; const n = app.name(s.other);
    $('[data-n]', el).textContent = !app.partner ? '' : s.partnerOnline ? `${n} est là, invite !` : `${n} n’est pas là`;
    const d = pend(), last = s.all('drawings').filter((x) => x.by === s.me && x.done).at(-1);
    put($('[data-d]', el), (d.length ? `<button class="card row full" data-dev="${d[0].id}" style="width:100%;text-align:left">${ic('crayon')}<span class="grow"><b class="t" style="font-size:18px">${esc(n)} t’a fait ${d.length > 1 ? d.length + ' dessins' : 'un dessin'}</b><br><span class="dim sm">À toi de deviner</span></span><span class="b s">Deviner</span></button>` : last && s.now() - last.done.t < 3 * 864e5 ? `<div class="card row">${ic('crayon')}<span>${esc(n)} ${last.done.ok ? 'a trouvé' : 'n’a pas trouvé'} ton dessin « ${esc(last.word)} ».</span></div>` : ''));
    put($('.jeux', el), Object.values(GAMES).map((g) => { const a = s.get('scores', `${g.id}:a`), b = s.get('scores', `${g.id}:b`), best = Math.max(a?.best || 0, b?.best || 0), me = s.get('scores', `${g.id}:${s.me}`)?.w || 0, ot = s.get('scores', `${g.id}:${s.other}`)?.w || 0; const sc = g.libre ? (g.libre && s.all('appart').filter((x) => x.k).length ? 'Entrer' : 'Nouveau') : best ? `Record ${best}` : me + ot ? `${me} à ${ot}` : ''; let im = ''; try { im = scenic(`jeu-${g.id}${JSON.stringify([app.look('a'), app.look('b')])}`, (sc) => SHOT[g.id](sc, app.look('a'), app.look('b')), { target: [0, .42, 0], dist: 8.2, dir: [0, .2, 1], fov: 24 }); } catch (e) { console.error(e); } return `<button class="jeu" data-j="${g.id}" style="--f:${g.f};--o:${g.o}">${im ? `<img alt="" src="${im}">` : ''}${sc ? `<span class="score num">${sc}</span>` : ''}<h2>${g.titre}</h2><p>${g.court}</p></button>`; }).join(''));
  };
  el.onclick = (e) => { const j = e.target.closest('[data-j]'), d = e.target.closest('[data-dev]'); if (j) { sfx('pop'); room.mode = null; room.open(j.dataset.j); } else if (d) { sfx('pop'); guess(d.dataset.dev); } };
  s.watch(['scores', 'drawings', 'people', 'appart'], paint); s.onOnline(paint);
  return { show() { mounted = true; paint(); }, hide() { mounted = false; }, room };
}

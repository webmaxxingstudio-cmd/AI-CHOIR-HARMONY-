// Démarrage et liens entre les écrans.
import { h, $, $$, ic, esc, toast, hearts, shout, put } from './ui/dom.js';
import { sfx, buzz } from './ui/sfx.js';
import { mem } from './store/base.js';
import { stage } from './three/stage.js';
import { sticker } from './three/portraits.js';
import { DEFAULT_LOOKS } from './three/character.js';
import { arrive } from './views/arrivee.js';
import { accueil } from './views/accueil.js';
import { messages } from './views/messages.js';
import { animal } from './views/animal.js';
import { jeux } from './views/jeux.js';
import { nous } from './views/nous.js';

const TABS = [['accueil', 'Accueil', 'maison', accueil], ['messages', 'Messages', 'bulle', messages], ['animal', 'Animal', 'patte', animal], ['jeux', 'Jeux', 'manette', jeux], ['nous', 'Nous', 'album', nous]];

export const app = {
  store: null, tab: null, views: {},
  get me() { return this.store.get('people', this.store.me) || {}; },
  get partner() { return this.store.get('people', this.store.other); },
  get couple() { return this.store.get('couple', 'main') || {}; },
  look(who) { return this.store.get('people', who)?.look || DEFAULT_LOOKS[who]; },
  name(who) { return this.store.get('people', who)?.name || (who === this.store.me ? 'Toi' : 'Ta moitié'); },
  go(tab) {
    if (!this.views[tab]) return;
    if (this.tab && this.tab !== tab) { this.views[this.tab].hide?.(); $('#v-' + this.tab).classList.remove('on'); }
    this.tab = tab; $('#v-' + tab).classList.add('on');
    $$('nav.bas button').forEach((b) => b.dataset.t === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    this.views[tab].show?.();
    this.store.emit('ici', tab); this.badges();
  },
  badges() {
    const s = this.store, seen = s.get('read', s.me)?.t || 0, n = s.all('msgs').filter((m) => m.by !== s.me && (m.at || m.t) > seen).length;
    const b = $('nav.bas [data-t=messages]'); let i = $('i', b);
    if (n && this.tab !== 'messages') { if (!i) b.append(i = document.createElement('i')); i.textContent = n > 9 ? '9+' : n; } else i?.remove();
    b.setAttribute('aria-label', n ? `Messages, ${n} non lus` : 'Messages');
    document.title = n ? `(${n}) À deux pas` : 'À deux pas';
    try { n ? navigator.setAppBadge?.(n).catch(() => {}) : navigator.clearAppBadge?.().catch(() => {}); } catch {}
  },
  /** gagner ou dépenser des coeurs ; chacun ne modifie que son propre carnet */
  get purse() { const s = this.store; return Math.max(0, ['a', 'b'].reduce((t, w) => { const p = s.get('wallet', w); return t + (p ? (p.e || 0) - (p.s || 0) : 0); }, 0)); },
  earn(n, why) { if (!(n > 0)) return; const s = this.store, w = s.get('wallet', s.me) || {}; s.patch('wallet', s.me, { e: (w.e || 0) + n }); if (why) toast(`+${n} cœurs. ${why}`); },
  spend(n) { if (this.purse < n) return false; const s = this.store, w = s.get('wallet', s.me) || {}; s.patch('wallet', s.me, { s: (w.s || 0) + n }); return true; },
  /** petits gestes envoyés à l'autre */
  async gesture(k) {
    const s = this.store; if (!this.partner) return toast('Invite d’abord ta moitié, elle le recevra avec joie.');
    const G = { bisou: ['bisou', 'Bisou envoyé'], calin: ['coeur', 'Câlin envoyé'], pense: ['envoi', 'Pensée envoyée'] }[k];
    sfx(G[0]); buzz(k === 'calin' ? [30, 40, 90] : 20);
    if (this.tab === 'accueil') this.views.accueil.gesture?.(k, 0); else toast(G[1]);
    if (s.partnerOnline) s.emit('geste', k);
    else {                                                       // l'autre dort ? elle ou il le trouvera dans les messages
      const last = s.all('msgs').at(-1);
      if (last?.by === s.me && last.kind === 'geste' && last.g === k && s.now() - last.t < 3600e3) s.patch('msgs', last.id, { n: Math.min(99, (last.n || 1) + 1) });
      else s.add('msgs', { kind: 'geste', g: k, n: 1 }, 'bisou');
      toast(`${G[1]}. ${this.name(s.other)} le verra en arrivant.`);
    }
  },
};
self.app = app;

async function receiveGesture(k) {
  const s = app.store, n = app.name(s.other), T = { bisou: `Bisou de ${n}`, calin: `Câlin de ${n}`, pense: `${n} pense à toi` };
  if (!T[k]) return;
  sfx(k === 'bisou' ? 'bisou' : 'coeur'); buzz(k === 'calin' ? [60, 50, 200] : [30, 30, 30]);
  if (app.tab === 'accueil' && !$('#jeu.on')) app.views.accueil.gesture?.(k, 1);
  hearts(k === 'calin' ? 40 : 20);
  shout(T[k], await sticker(k === 'pense' ? 'pense' : k, app.look(s.other), app.look(s.me)));
}

function build() {
  const nav = $('nav.bas');
  nav.innerHTML = TABS.map(([id, t, i]) => `<button data-t="${id}">${ic(i)}<span>${t}</span></button>`).join('');
  nav.onclick = (e) => { const b = e.target.closest('button'); if (b) { sfx('tap'); location.hash = b.dataset.t; if (app.tab !== b.dataset.t) app.go(b.dataset.t); } };
  for (const [id, , , make] of TABS) { const el = h(`<section class="vue" id="v-${id}"></section>`); $('#vues').append(el); app.views[id] = make(app, el); }
  const route = () => { const t = location.hash.slice(1); if (app.views[t] && t !== app.tab) app.go(t); };
  addEventListener('hashchange', route);
  const s = app.store;
  s.on('geste', receiveGesture);
  s.watch(['msgs', 'read'], () => app.badges());
  let ready = false; setTimeout(() => { ready = true; }, 1500);
  s.watch('msgs', (ids) => {
    if (!ready || !ids.size) return;
    const m = s.all('msgs').at(-1);
    if (m && m.by !== s.me && ids.has('msgs/' + m.id) && s.now() - m.t < 60000 && m.id !== app.lastHeard) { app.lastHeard = m.id; sfx('recu'); if (app.tab !== 'messages' && !$('#jeu.on')) toast(`${app.name(m.by)} : ${app.views.messages.resume(m)}`, { act: () => { location.hash = 'messages'; app.go('messages'); }, label: 'Lire' }); }
  });
  let was = s.partnerOnline;
  s.onOnline(() => { if (s.partnerOnline && !was && app.partner) toast(`${app.name(s.other)} est là !`); was = s.partnerOnline; document.body.classList.toggle('coupe', !s.connected); });
  if (s.failed !== undefined || s.kind === 'claude') { let told = 0; s.failed = (e) => { if (Date.now() - told < 8000) return; told = Date.now(); toast(e?.code === 'quota_exceeded' ? 'L’espace de stockage de cette page est plein.' : 'Ce changement n’a pas pu être enregistré. Vérifie que tu es invité comme éditeur de la page.'); }; }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && app.tab === 'messages') app.views.messages.show(); });
  app.go(app.views[location.hash.slice(1)] ? location.hash.slice(1) : 'accueil');
}

export function loaded() { const c = $('#chargement'); if (!c) return; c.style.opacity = 0; setTimeout(() => c.remove(), 350); }

async function boot() {
  self.adpPret = true;                                             // tout le code est chargé : voir index.html
  const store = app.store = await arrive(app);
  build(); loaded();
  if (store.kind === 'serveur') { if (self.Notification?.permission === 'granted' && store.canPush()) store.askPush().catch(() => {}); }
}
if ('serviceWorker' in navigator && !self.claude && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.serviceWorker?.addEventListener?.('message', (e) => { if (e.data?.go && app.views[e.data.go]) app.go(e.data.go); });
// iPhone : le clavier recouvre la page sans la réduire, on ajuste la hauteur nous-mêmes
if (self.visualViewport) { const vv = visualViewport, plein = {}, fit = () => { const k = innerHeight - vv.height > 90 && vv.scale < 1.05; $('#app').style.height = k ? vv.height + 'px' : '';
  // clavier ouvert : la barre du bas s'efface pour laisser voir la conversation
  plein[innerWidth] = Math.max(plein[innerWidth] || 0, innerHeight); $('#app').classList.toggle('clavier', vv.scale < 1.05 && plein[innerWidth] - vv.height > 140 && /INPUT|TEXTAREA/.test(document.activeElement?.tagName)); if (k && !$('#jeu.on')) scrollTo(0, 0); }; vv.addEventListener('resize', fit); fit(); }
if (!self.adpVieux) boot().catch((e) => { console.error(e); if (!$('#chargement')) document.body.append(h('<div id="chargement"></div>')); self.adpPanne?.('Oups', 'L’application n’a pas pu démarrer.', e.message); });

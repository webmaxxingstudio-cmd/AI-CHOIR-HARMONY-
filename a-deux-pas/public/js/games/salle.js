// La salle de jeu : invitation, compte à rebours, échanges entre les deux téléphones, résultats.
import { h, $, ic, esc, toast, hearts } from '../ui/dom.js';
import { sfx, buzz } from '../ui/sfx.js';
import { uid } from '../store/base.js';
import { stage } from '../three/stage.js';
import { portrait } from '../three/portraits.js';
import { rng } from './outils.js';

export class Room {
  constructor(app, games) {
    this.app = app; this.games = games; this.el = $('#jeu'); this.s = app.store; this.on = new Map();
    this.s.on('jeu', (m) => m && this.signal(m)); this.s.on('jm', (m) => { if (m && m.s === this.sid && !this.solo) { this.heard = performance.now(); this.on.get(m.y)?.forEach((f) => f(m.v)); } });
    this.s.on('state', (m) => { if (m && m.s === this.sid && !this.solo) { this.heard = performance.now(); this.stateFn?.(m.v); } });
    this.s.onOnline(() => { if (this.lobby && !this.playing) this.showLobby(); });
  }
  say(k, o = {}) { this.s.emit('jeu', { k, s: this.sid, ...o }, k === 'inv' ? 'jeu' : undefined); }
  open(id, auto) {
    if (this.games[id].libre) return this.entrer(id);
    this.g = this.games[id]; this.sid = null; this.wait = false; this.playing = false;
    this.el.classList.add('on'); this.el.innerHTML = '<div class="scenej"></div><div class="hud"></div><div class="voile"></div>';
    this.el.style.background = this.g.ciel || '#bfe6ff';
    if (!auto) this.showLobby();
  }
  bye() { if (this.sid && !this.solo) this.say('bye'); this.stop(); this.solo = this.over = false; this.el.classList.remove('on'); this.el.innerHTML = ''; this.lobby = false; this.sid = null; clearInterval(this.nag); const v = this.app.views[this.app.tab]; v.show?.(); }
  stop() { clearInterval(this.hb); clearTimeout(this.cd); if (this.play_) { const p = this.play_; this.play_ = null; stage.leave(p.view); try { p.dispose?.(); } catch (e) { console.error(e); } } this.on.clear(); this.stateFn = null; this.playing = this.libre = false; }
  faces(a = 'joie', b = 'joie', pa = 'repos', pb = 'repos', ta = '', tb = '') { const { app, s } = this; const one = (w, f, p, t) => `<div><img alt="" src="${portrait(app.look(w), p, f, true)}">${esc(app.name(w))}${t ? `<div class="t num" style="font-size:24px;color:var(--rosetxt)">${esc(t)}</div>` : ''}</div>`; return `<div class="deux">${one(s.me, a, pa, ta)}${one(s.other, b, pb, tb)}</div>`; }
  veil(html) { let v = $('.voile', this.el); if (!v) this.el.append(v = h('<div class="voile"></div>')); v.innerHTML = `<div class="boite">${html}</div>`; return v; }
  showLobby() {
    const { app, s, g } = this, n = esc(app.name(s.other)), on = s.partnerOnline && app.partner; this.lobby = true;
    const v = this.veil(`<h2 style="font-size:28px">${g.titre}</h2>${this.faces('joie', on ? 'joie' : 'dodo', 'coucou', on ? 'coucou' : 'dodo')}<p>${g.regle}</p>
      ${this.wait ? `<p><b>En attente de ${n}…</b></p><button class="b n full" data-no>Annuler</button>` : `${on ? `<button class="b full" data-inv>Inviter ${n}</button>` : ''}${g.seul ? `<button class="b ${on ? 'n' : ''} full" data-solo>${g.seul.replace('%', n)}</button>` : ''}${!on && app.partner ? `<button class="b n full" data-msg>Proposer une partie par message</button>` : ''}${g.extra?.(this) || ''}`}<button class="lien" data-q>Retour</button>`);
    v.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset; sfx('tap');
      if ('q' in d) { if (this.wait) this.say('non'); this.bye(); }
      else if ('solo' in d) this.launch({ sid: 'solo', seed: Math.floor(Math.random() * 1e9), host: true, solo: true });
      else if ('inv' in d) this.invite();
      else if ('no' in d) { this.say('non'); clearInterval(this.nag); this.wait = false; this.sid = null; this.showLobby(); }
      else if ('msg' in d) { s.add('msgs', { kind: 'jeu', g: g.id, text: `On fait une partie de « ${g.titre} » ?` }, 'jeu'); toast('Invitation déposée dans vos messages.'); }
      else if ('x' in d) g.onextra(this, d.x, b);
    };
  }
  invite() { this.sid = uid(8); this.host = true; this.wait = true; this.say('inv', { g: this.g.id }); clearInterval(this.nag); let n = 0; this.nag = setInterval(() => { if (++n > 14) { clearInterval(this.nag); this.wait = false; this.sid = null; toast(`${this.app.name(this.s.other)} n’a pas répondu.`); if (this.lobby && !this.playing) this.showLobby(); } else this.say('inv', { g: this.g.id }); }, 3000); this.showLobby(); }
  accept(m) { this.dismiss?.(); if (!this.games[m.g]) return; if (this.playing || this.lobby) this.stop(); clearInterval(this.nag); this.wait = false; this.solo = this.over = false; this.mode = null; if (this.games[m.g].libre) return this.entrer(m.g); this.open(m.g, true); this.lobby = true; this.sid = m.s; this.host = false; this.veil(`<h2>${this.g.titre}</h2><p>Connexion à ${esc(this.app.name(this.s.other))}…</p><button class="lien" data-q>Annuler</button>`).onclick = (e) => { if (e.target.closest('[data-q]')) this.bye(); }; let n = 0; this.say('ok'); this.nag = setInterval(() => { if (++n > 8) { clearInterval(this.nag); toast('La partie n’a pas pu démarrer.'); this.bye(); } else this.say('ok'); }, 1200); }
  signal(m) {
    const who = this.app.name(this.s.other); if (typeof m.s !== 'string') return;
    if (m.k === 'inv' && this.games[m.g]) {
      if (this.sid === m.s || this.refused === m.s) return;
      if (this.wait && this.g?.id === m.g) { if (this.s.me === 'b') { this.wait = false; this.accept(m); } return; }   // invitations croisées
      if ((this.playing && !this.solo && !this.libre) || (this.libre && this.g.id === m.g) || this.asked === m.s) return;
      this.asked = m.s; sfx('sonne'); buzz([80, 60, 80]); this.dismiss?.();
      const end = toast(this.games[m.g].libre ? `${who} t’attend dans votre appart` : `${who} t’invite : ${this.games[m.g].titre}`, { act: () => this.accept(m), label: this.games[m.g].libre ? 'Rejoindre' : 'Jouer', ms: 40000 }); this.dismiss = () => { end(); this.dismiss = null; };
    } else if (m.k === 'non') { if (this.asked === m.s) this.dismiss?.(); if (this.sid === m.s && this.wait) { clearInterval(this.nag); this.wait = false; this.sid = null; toast(`${who} ne peut pas jouer maintenant.`); this.showLobby(); } }
    else if (m.s !== this.sid || !this.sid || this.solo) return;
    else if (this.libre) { if (m.k === 'bye') this.play_?.parti?.(); }
    else if (m.k === 'ok' && this.host) { if (this.wait) { clearInterval(this.nag); this.wait = false; this.seed = Math.floor(Math.random() * 1e9); this.say('go', { seed: this.seed }); this.launch({ sid: this.sid, seed: this.seed, host: true }); } else if (this.playing) this.say('go', { seed: this.seed }); }
    else if (m.k === 'go' && !this.host) { if (this.playing && this.seed === m.seed) return; clearInterval(this.nag); this.seed = m.seed; this.launch({ sid: m.s, seed: m.seed, host: false }); }
    else if (m.k === 'hb') this.heard = performance.now();
    else if (m.k === 'fin') this.end(m.r, true);
    else if (m.k === 're') { this.again = true; if (this.mine && this.host) this.redo(); else if (this.over && !this.mine) $('[data-att]', this.el)?.replaceChildren(`${who} veut rejouer !`); }
    else if (m.k === 'bye') { if (this.playing || this.over || this.lobby) { toast(`${who} a quitté la partie.`); this.stop(); this.sid = null; this.over = false; this.mine = this.again = false; this.showLobby(); } }
  }
  /** un lieu partagé où l'on entre sans invitation ni compte à rebours */
  entrer(id) {
    this.stop(); clearInterval(this.nag); this.g = this.games[id]; this.sid = id; this.seed = 1; this.host = true; this.solo = this.over = this.wait = this.mine = this.again = false; this.mode = null; this.playing = this.lobby = this.libre = true;
    this.el.classList.add('on'); this.el.innerHTML = '<div class="scenej"></div><div class="hud"></div>'; this.el.style.background = this.g.ciel; const play = this.monter(); if (!play) return this.bye(); play.start?.();
  }
  /** prévient l'autre qu'on l'attend dans un lieu partagé */
  appeler(id) { this.say('inv', { g: id, s: uid(8) }); }
  redo() { this.mine = this.again = false; this.seed = Math.floor(Math.random() * 1e9); this.say('go', { seed: this.seed }); this.launch({ sid: this.sid, seed: this.seed, host: true }); }
  async launch({ sid, seed, host, solo = false }) {
    this.stop(); this.sid = sid; this.seed = seed; this.host = host; this.solo = solo; this.over = false; this.mine = this.again = false; this.playing = true; this.lobby = true; this.heard = performance.now();
    const play = this.monter(); if (!play) return this.showLobby();
    if (!solo) this.hb = setInterval(() => { this.say('hb'); if (performance.now() - this.heard > 12000 && !this.over) { toast('La connexion entre vous a été perdue.'); this.stop(); this.sid = null; this.showLobby(); } }, 2500);
    if (this.g.aide) { const help = h(`<div class="aide">${this.g.aide}</div>`); $('.hud', this.el).append(help); setTimeout(() => help.remove(), 8000); }
    if (this.g.direct) return play.start?.();
    let n = 3; const step = () => { if (this.play_ !== play) return; if (n) { this.shout(String(n)); sfx('bip'); n--; this.cd = setTimeout(step, 800); } else { this.shout('Go !'); sfx('go'); play.start?.(); } }; step();
  }
  /** prépare l'écran, les échanges et la scène du jeu en cours */
  monter() {
    const { app, s, el, sid, seed, solo } = this; $('.voile', el)?.remove(); $('.scenej', el).replaceWith(h('<div class="scenej"></div>')); const hud = $('.hud', el); hud.innerHTML = `<div class="hautj"><div class="row" data-g></div><button class="jeton quit" aria-label="Quitter le jeu">${ic('x')}</button></div>`;
    $('.quit', hud).onclick = () => { if (this.solo) { this.stop(); this.sid = null; this.solo = this.over = false; this.mode ? this.bye() : this.showLobby(); } else this.bye(); };
    const net = { send: (y, v) => { if (!solo) s.emit('jm', { s: sid, y, v }); }, on: (y, f) => { if (!this.on.has(y)) this.on.set(y, []); this.on.get(y).push(f); }, state: (v) => { if (!solo) s.state({ s: sid, v }); }, onState: (f) => { this.stateFn = f; } };
    const ctx = { app, hud, top: $('[data-g]', hud), host: $('.scenej', el), me: s.me, other: s.other, look: (w) => app.look(w), name: (w) => app.name(w), seed, rng: rng(seed), solo, isHost: this.host, net, room: this, finish: (r) => this.end(r), shout: (t, small) => this.shout(t, small) };
    let play; try { play = this.g.create(ctx); } catch (e) { console.error(e); toast('Ce jeu n’a pas pu s’ouvrir sur cet appareil.'); this.stop(); return null; }
    this.play_ = play; if (play.view && !stage.show(play.view, ctx.host)) { toast('La 3D n’est pas disponible sur cet appareil.'); this.stop(); return null; }
    return play;
  }
  shout(t, small) { const hud = $('.hud', this.el); if (!hud) return; $('.annonce', hud)?.remove(); const a = h(`<div class="annonce ${small ? 'p' : ''}"></div>`); a.textContent = t; hud.append(a); setTimeout(() => a.remove(), small ? 1500 : 780); }
  /** r : {gagnant: 'a'|'b'|null, points: {a, b}} ou {equipe: true, total, etoiles} */
  end(r, heard) {
    if (this.over || !this.playing || !r) return; this.over = true; if (!heard && !this.solo) this.say('fin', { r });
    const { app, s, g } = this, my = s.me, id = `${g.id}:${my}`, old = s.get('scores', id) || {}; let t, face, gain;
    if (r.equipe) { const best = Math.max(old.best || 0, r.total); t = r.total > (old.best || 0) && old.best ? 'Nouveau record !' : r.titre || 'Bien joué, l’équipe !'; face = ['joie', 'joie', 'hourra', 'hourra']; gain = Math.min(30, 6 + (r.etoiles || 0) * 6); s.patch('scores', id, { best, n: (old.n || 0) + 1 }); }
    else { const win = r.gagnant === my, eq = !r.gagnant; t = eq ? 'Égalité parfaite !' : win ? 'Tu as gagné !' : `${app.name(s.other)} gagne !`; face = eq ? ['joie', 'joie', 'danse', 'danse'] : win ? ['joie', 'boude', 'hourra', 'boude'] : ['boude', 'joie', 'boude', 'hourra']; if (!eq) face[win ? 1 : 0] = 'fache'; gain = win ? 15 : 9; if (this.solo) gain = Math.ceil(gain / 2); s.patch('scores', id, { n: (old.n || 0) + 1, ...(this.solo ? {} : { w: (old.w || 0) + (win ? 1 : 0) }) }); }
    app.earn(gain); sfx(r.equipe || r.gagnant === my || !r.gagnant ? 'gagne' : 'perdu'); if (r.equipe || r.gagnant === my) hearts(34);
    setTimeout(() => {
      if (!this.over || !this.play_) return;
      const stars = r.etoiles != null ? `<div class="row" style="justify-content:center;color:var(--jaune)">${[1, 2, 3].map((i) => `<svg class="i" viewBox="0 0 24 24" style="width:44px;height:44px;fill:${i <= r.etoiles ? 'currentColor' : 'none'}"><path d="m12 4 2.400 5 5.500.7-4 3.800 1 5.500-4.900-2.700L7.100 19l1-5.500-4-3.800 5.500-.7z"/></svg>`).join('')}</div>` : '';
      const pt = r.points || {}, v = this.veil(`<h2 style="font-size:30px">${esc(t)}</h2>${stars}${this.faces(face[0], face[1], face[2], face[3], pt[my], pt[s.other])}${r.detail ? `<p>${esc(r.detail)}</p>` : ''}<p style="color:var(--rosetxt)"><b>+${gain} cœurs</b></p><p data-att class="dim"></p><button class="b full" data-re>Rejouer</button><button class="lien" data-q>Quitter</button>`);
      if (this.again) $('[data-att]', v).textContent = `${app.name(s.other)} veut rejouer !`;
      v.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if ('q' in b.dataset) this.bye(); else if (this.solo) this.launch({ sid: 'solo', seed: Math.floor(Math.random() * 1e9), host: true, solo: true }); else { this.mine = true; b.disabled = true; $('[data-att]', v).textContent = `On attend ${app.name(s.other)}…`; this.say('re'); if (this.again && this.host) this.redo(); } };
    }, 1500);
  }
}

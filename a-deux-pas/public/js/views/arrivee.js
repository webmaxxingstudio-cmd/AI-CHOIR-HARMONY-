// Première ouverture : créer l'espace, rejoindre avec un code, choisir son personnage.
import { h, $, ic, esc, toast } from '../ui/dom.js';
import { sfx } from '../ui/sfx.js';
import { mem } from '../store/base.js';
import { WsStore, newCode, showCode, validCode, cleanCode } from '../store/ws.js';
import { LocalStore } from '../store/local.js';
import { ClaudeStore } from '../store/claude.js';
import { cityField } from '../ui/ville.js';
import { avatarEditor } from '../ui/avatar.js';
import { DEFAULT_LOOKS } from '../three/character.js';
import { Globe } from '../three/globe.js';
import { stage } from '../three/stage.js';
import { iso, valid, days } from '../dates.js';

const box = () => $('#arrivee');
let globe;
function backdrop() {
  const b = box(); b.classList.add('on'); document.querySelector('#chargement')?.remove();
  b.innerHTML = `<div class="logo"><h1>À deux pas</h1><p>Loin des yeux, tout près quand même.</p></div><div class="scene ciel"></div><div class="fen"></div>`;
  globe ||= new Globe();
  globe.set({ me: { look: { ...DEFAULT_LOOKS.a, hat: 'fleurs' }, city: { lat: 48.85, lng: 2.35 }, pose: 'coucou', face: 'joie' }, other: { look: { ...DEFAULT_LOOKS.b, hat: 'bonnet', hatColor: '#ffd04f' }, city: { lat: 14.7, lng: -17.4 }, pose: 'coucou', face: 'joie' } });
  stage.show(globe, $('.scene', b));
  return $('.fen', b);
}
function closeBox() { stage.leave(globe); globe?.dispose(); globe = null; box().classList.remove('on'); box().innerHTML = ''; }
const page = (html) => { const f = $('.fen', box()) || backdrop(); f.removeAttribute('style'); f.classList.remove('profil'); $('.logo', box()).hidden = false; $('.scene', box()).style.display = ''; if (globe) stage.show(globe, $('.scene', box())); f.innerHTML = html; f.scrollTop = 0; return f; };

/** nom, ville, anniversaire, personnage */
export function profileForm(f, p = {}, who = 'a') {
  const ville = cityField('p-ville', 'Ta ville', p.city), av = avatarEditor(p.look || DEFAULT_LOOKS[who]);
  f.append(h(`<label class="f"><span>Ton prénom ou surnom</span><input id="p-nom" maxlength="24" autocomplete="given-name" value="${esc(p.name || '')}"></label>`), ville.el,
    h(`<label class="f"><span>Ton anniversaire (facultatif)</span><input id="p-anniv" type="date" max="${iso()}" value="${esc(p.birthday || '')}"></label>`), h('<h3>Ton petit personnage</h3>'), av.el);
  return { mount: av.mount, done: av.unmount, read() {
    const name = $('#p-nom', f).value.trim(), bd = $('#p-anniv', f).value;
    if (!name) return { err: 'Il manque ton prénom.', focus: '#p-nom' };
    if (!ville.value) return { err: 'Choisis ta ville dans la liste.', focus: '#p-ville' };
    return { v: { name, city: ville.value, birthday: valid(bd) ? bd : '', look: av.look } };
  } };
}
function profile(who, title, sub) {
  return new Promise((ok) => {
    const f = page(`<div><h2>${esc(title)}</h2><p class="dim">${esc(sub)}</p></div>`), form = profileForm(f, {}, who);
    f.append(h('<p class="err" role="alert"></p>'), h('<button class="b full" data-ok>C’est tout moi</button>'));
    form.mount(); $('.logo', box()).hidden = true; $('.scene', box()).style.display = 'none'; f.classList.add('profil'); f.style.maxHeight = '100%'; f.style.height = '100%'; f.style.paddingTop = 'calc(22px + var(--top))';
    $('[data-ok]', f).onclick = () => { const r = form.read(); if (r.err) { $('.err', f).textContent = r.err; $(r.focus, f)?.focus(); return; } form.done(); sfx('bien'); ok(r.v); };
  });
}
export function datesForm(f, c = {}) {
  const loc = (ms) => { if (!ms) return ''; const d = new Date(ms); return iso(d) + 'T' + d.toTimeString().slice(0, 5); };
  f.append(h(`<label class="f"><span>En couple depuis le</span><input id="d-depuis" type="date" max="${iso()}" value="${esc(c.since || '')}"></label>`),
    h(`<label class="f"><span>Dernière fois ensemble</span><input id="d-vu" type="date" max="${iso()}" value="${esc(c.apart || '')}"></label>`),
    h(`<label class="f"><span>Prochaines retrouvailles (si tu sais déjà)</span><input id="d-meet" type="datetime-local" value="${loc(c.meet)}"></label>`));
  return () => { const v = (i) => $(i, f).value, m = v('#d-meet') ? new Date(v('#d-meet')).getTime() : null; return { since: valid(v('#d-depuis')) ? v('#d-depuis') : '', apart: valid(v('#d-vu')) ? v('#d-vu') : '', meet: Number.isFinite(m) ? m : null }; };
}
export const inviteLink = (s) => location.origin + location.pathname + '#rejoindre-' + s.code;
export function inviteBlock(s) {
  if (s.kind === 'claude') return h('<div class="col"><p>Partage cette page avec ta moitié depuis le bouton <b>Partager</b> de claude.ai, en l’invitant par e-mail comme <b>éditeur</b> pour qu’elle puisse écrire. Ne la rends pas publique : ici, ce sont vos messages.</p></div>');
  if (s.kind !== 'serveur') return h('<p>Tu es en mode un seul appareil : rien ne part sur Internet. Pour être vraiment à deux, il faut mettre l’application sur un petit serveur (voir le guide).</p>');
  const el = h(`<div class="col"><p>Envoie ce lien à ta moitié, par un canal sûr. C’est la clé de votre espace : qui l’a peut tout lire.</p><div class="code">${esc(showCode(s.code))}</div><div class="row"><button class="b grow" data-s>${ic('lien')}Envoyer le lien</button><button class="b n" data-c aria-label="Copier le code">${ic('copie')}</button></div></div>`);
  const copy = async (t, m) => { try { await navigator.clipboard.writeText(t); toast(m); } catch { toast('Copie impossible, sélectionne le code à la main.'); } };
  $('[data-s]', el).onclick = () => navigator.share ? navigator.share({ title: 'À deux pas', text: 'Notre petit espace à nous deux :', url: inviteLink(s) }).catch(() => {}) : copy(inviteLink(s), 'Lien copié.');
  $('[data-c]', el).onclick = () => copy(showCode(s.code), 'Code copié.');
  return el;
}
const setup = async (s, app) => {                                // le tout premier des deux
  const p = await profile('a', 'Commençons par toi', 'Ta moitié créera son personnage en arrivant.');
  s.setMe('a'); s.put('people', 'a', { ...p, ...(s.myId ? { uid: s.myId } : {}) });
  await new Promise((ok) => {
    const f = page('<div><h2>Votre histoire</h2><p class="dim">Tout se modifie plus tard, et rien n’est obligatoire.</p></div>'), read = datesForm(f);
    f.append(h('<button class="b full" data-ok>Continuer</button>'));
    $('[data-ok]', f).onclick = () => { s.put('couple', 'main', read()); ok(); };
  });
  await new Promise((ok) => { const f = page('<h2>Invite ta moitié</h2>'); f.append(inviteBlock(s), h('<button class="b j full" data-ok>Entrer</button>')); $('[data-ok]', f).onclick = () => ok(); });
};
const joinAs = async (s, app) => {
  const a = s.get('people', 'a'), b = s.get('people', 'b'), saved = s.savedMe();
  if (saved && s.get('people', saved)) { s.setMe(saved); return; }
  if (a && b) {
    if (s.kind === 'claude') { page('<h2>Cet espace est complet</h2><p>Il appartient déjà à deux personnes.</p>'); return new Promise(() => {}); }
    const w = await new Promise((ok) => { const f = page(`<h2>C’est qui ?</h2><p>Tu retrouves votre espace sur un nouvel appareil.</p><button class="b full" data-w="a">${esc(a.name)}</button><button class="b n full" data-w="b">${esc(b.name)}</button>`); f.onclick = (e) => { const x = e.target.closest('[data-w]'); if (x) { f.onclick = null; ok(x.dataset.w); } }; });
    s.setMe(w); return;
  }
  if (!a && !b && s.kind === 'serveur') return setup(s, app);     // espace créé, puis page fermée avant la fin
  const w = a ? 'b' : 'a', o = a || b;
  const p = await profile(w, o ? `${o.name} t’attend` : 'Commençons par toi', 'Crée ton personnage pour entrer.');
  s.setMe(w); s.put('people', w, { ...p, ...(s.myId ? { uid: s.myId } : {}) });
};

/** un message plein écran ; rend 0 pour le premier bouton, 1 pour le second */
const avis = (t, p, un, deux) => new Promise((ok) => { const f = page(`<h2>${esc(t)}</h2><p>${esc(p)}</p><button class="b full" data-0>${esc(un)}</button>${deux ? `<button class="b n full" data-1>${esc(deux)}</button>` : ''}`); $('[data-0]', f).onclick = () => ok(0); if (deux) $('[data-1]', f).onclick = () => ok(1); });
/** Instagram, Messenger, TikTok… ouvrent les liens dans une fenêtre à eux, sans notifications et vite oubliée */
const DANS_APPLI = /FBAN|FBAV|FB_IAB|Instagram|Messenger|Snapchat|TikTok|musical_ly|BytedanceWebview|Line\/|Twitter|; wv\)/i.test(navigator.userAgent);
const ailleurs = () => new Promise((ok) => {
  const ios = /iPhone|iPad/.test(navigator.userAgent), nav = ios ? 'Safari' : 'Chrome', f = page(`<h2>Ouvre-moi dans ${nav}</h2><p>Tu es dans la fenêtre d’une autre application : les notifications n’y marchent pas. Touche le menu <b>•••</b>, puis « Ouvrir dans ${ios ? 'Safari' : 'le navigateur'} ». Ou copie le lien et colle-le dans ${nav}.</p><button class="b full" data-c>${ic('copie')}Copier le lien</button><button class="b n full" data-ici>Continuer ici</button>`);
  $('[data-c]', f).onclick = async () => { try { await navigator.clipboard.writeText(location.href); toast(`Lien copié. Colle-le dans ${nav}.`); } catch { toast('Copie impossible ici : utilise le menu •••.'); } }; $('[data-ici]', f).onclick = () => ok();
});
/** Notre serveur répond-il ? Une connexion lente ou coupée n'est jamais prise pour « pas de serveur ». */
async function joindre(attendu) {
  if (!location.protocol.startsWith('http')) return false;
  if (attendu && mem.get('code') === attendu) return true;          // déjà membre : l'appli s'ouvre tout de suite, même hors ligne
  for (;;) {
    for (let i = 0; i < 2; i++) {
      const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000);
      try { const r = await fetch('api/ping', { signal: stop.signal, cache: 'no-store' }), j = r.ok ? await r.json().catch(() => null) : null; if (j?.app === 'a-deux-pas') return true; if (r.status < 500) return false; } catch {} finally { clearTimeout(t); }
      await new Promise((k) => setTimeout(k, 800));
    }
    await avis('Pas de connexion', 'Impossible de joindre l’application pour l’instant. Vérifie ta connexion, puis réessaie.', 'Réessayer');
  }
}

export async function arrive(app) {
  const done = (s) => { if (box().classList.contains('on')) closeBox(); return s; };
  if (self.claude?.use) {
    const s = new ClaudeStore(), r = await s.start();
    if (r === 'offline') { page('<h2>La connexion est lente</h2><p>Vos souvenirs n’ont pas encore pu être chargés. Recharge la page dans un instant.</p>'); return new Promise(() => {}); }
    if (r !== 'nodb') {
      if (s.savedMe()) { s.setMe(s.savedMe()); return s; }
      if (s.canWrite === false) { page('<h2>Presque</h2><p>Demande à ta moitié de t’inviter comme <b>éditeur</b> de cette page, puis recharge-la.</p>'); return new Promise(() => {}); }
      if (!s.get('people', 'a')) await setup(s, app); else await joinAs(s, app);
      return done(s);
    }
    return done(await local(app));
  }
  // Le code reste dans l'adresse tant qu'on n'est pas entré : recharger, ou passer de WhatsApp à Safari, ne perd pas l'invitation.
  const code = mem.get('code'), m = /^#rejoindre-([^&?%\s]+)/.exec(location.hash), link = m && validCode(m[1]) ? cleanCode(m[1]) : null;
  const entre = (s) => { mem.set('code', s.code); if (m) history.replaceState(null, '', location.pathname); return done(s); };
  if (m && !link) await avis('Ce lien est incomplet', 'Il a été coupé en route. Demande à ta moitié de te renvoyer le lien, ou recopie le code de 20 lettres et chiffres.', 'J’ai le code');
  if (link && link !== code && DANS_APPLI) await ailleurs();
  const server = await joindre(link || code);
  if (code && (!link || link === code)) {
    const s = new WsStore(code), r = await s.start();
    if (r === 'ok' || (r === 'offline' && s.savedMe() && s.get('people', s.savedMe()))) { await joinAs(s, app); return entre(s); }
    s.close();
    if (r === 'offline') { page('<h2>Pas de connexion</h2><p>Impossible de joindre votre espace pour l’instant.</p><button class="b full" onclick="location.reload()">Réessayer</button>'); return new Promise(() => {}); }
  }
  if (!server) return done(await local(app));
  const enter = async (c, create) => { const s = new WsStore(c, { create }), r = await s.start(); if (r !== 'ok') { s.close(); return { err: r === 'none' ? 'Aucun espace ne correspond à ce code.' : r === 'full' ? 'Ce serveur n’accepte plus de nouveaux espaces.' : 'Le serveur ne répond pas.' }; } return { s }; };
  while (link) {
    const { s, err } = await enter(link);
    if (s) { await joinAs(s, app); return entre(s); }
    if (await avis('L’invitation n’a pas marché', err + ' Si ça continue, demande à ta moitié de te renvoyer le lien.', 'Réessayer', 'Entrer autrement')) break;
  }
  return new Promise((ok) => {
    const welcome = () => {
// sur iPhone, l'appli posée sur l'écran d'accueil a sa propre mémoire : elle redemande le code une fois
      const pose = navigator.standalone || matchMedia('(display-mode:standalone)').matches, neuf = (c) => `<button class="b ${c} full" data-new>${ic('coeur')}Créer notre espace</button>`, join = (c, t) => `<button class="b ${c} full" data-join>${t}</button>`;
      const f = page(pose ? `<h2>Encore une petite étape</h2><p>Vous avez déjà votre espace ? Entre votre code une seule fois ici. Il est dans ton navigateur : Nous, puis Réglages.</p>${join('', 'J’ai notre code')}${neuf('n')}` : `${neuf('')}${join('n', 'J’ai reçu un code')}<p class="dim sm c">Messages et photos sont chiffrés sur vos téléphones avant de partir.</p>`);
      $('[data-new]', f).onclick = async (e) => { e.currentTarget.disabled = true; const { s, err } = await enter(newCode(), true); if (err) { toast(err); return welcome(); } mem.set('code', s.code); await setup(s, app); ok(entre(s)); };
      $('[data-join]', f).onclick = () => {
        const g = page('<h2>Rejoindre ta moitié</h2><label class="f"><span>Le code reçu</span><input id="j-code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></label><p class="err" role="alert"></p><div class="row"><button class="b n" data-r>Retour</button><button class="b grow" data-ok>Entrer</button></div>');
        $('[data-r]', g).onclick = welcome;
        const inp = $('#j-code', g); inp.focus();
        const go = async () => { const t = inp.value.includes('#rejoindre-') ? inp.value.split('#rejoindre-')[1].trim() : inp.value; if (!validCode(t)) { $('.err', g).textContent = 'Le code compte 20 lettres et chiffres.'; return; } $('[data-ok]', g).disabled = true; const { s, err } = await enter(t); if (err) { $('.err', g).textContent = err; $('[data-ok]', g).disabled = false; return; } await joinAs(s, app); ok(entre(s)); };
        $('[data-ok]', g).onclick = go; inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
      };
    };
    welcome();
  });
}
async function local(app) {
  const s = new LocalStore(); await s.start();
  const me = s.savedMe();
  if (me && s.get('people', me)) { s.setMe(me); return s; }
  if (me && s.get('people', me === 'a' ? 'b' : 'a')) { const p = await profile(me, 'Et ta moitié ?', 'Crée son personnage pour essayer l’application à deux sur cet appareil.'); s.setMe(me); s.put('people', me, p); return s; }
  await setup(s, app); return s;
}

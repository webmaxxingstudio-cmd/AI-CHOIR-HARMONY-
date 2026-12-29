// Nous : dates, album, lettres, envies et réglages.
import { h, $, $$, ic, esc, put, sheet, toast, ask, hearts } from '../ui/dom.js';
import { sfx, isMuted, setMuted } from '../ui/sfx.js';
import { iso, days, long, since, valid, jours } from '../dates.js';
import { mem } from '../store/base.js';
import { upcoming, dateRow } from './accueil.js';
import { shrink, photoView } from './messages.js';
import { profileForm, datesForm, inviteBlock } from './arrivee.js';
import { sticker } from '../three/portraits.js';

export function nous(app, el) {
  const s = app.store, T = [['dates', 'Dates'], ['album', 'Album'], ['lettres', 'Lettres'], ['envies', 'Envies'], ['reglages', 'Réglages']];
  let tab = 'dates', visible = false;
  el.innerHTML = `<div class="defile"><div class="page" style="max-width:820px"><h1>Nous</h1><div class="onglets" role="tablist">${T.map(([k, t]) => `<button role="tab" data-t="${k}">${t}</button>`).join('')}</div><div data-corps class="col" style="gap:16px"></div></div></div>`;
  const box = $('[data-corps]', el);
  const empty = (st, t, p) => { const v = h(`<div class="vide card"><img alt=""><h2>${t}</h2><p class="dim">${p}</p></div>`); sticker(st, app.look(s.me), app.look(s.other)).then((u) => { $('img', v).src = u; }); return v; };
  const V = {
    dates() {
      const c = app.couple, up = upcoming(app), vis = s.all('visits').filter((v) => valid(v.from)).sort((a, b) => a.from < b.from ? 1 : -1), tot = vis.reduce((n, v) => n + days(v.from, v.to || iso()) + 1, 0);
      const e = h(`<div class="col" style="gap:16px"><div class="card"><div class="row"><h2 class="grow">Prochaines dates</h2><button class="b s" data-add>${ic('plus')}Ajouter</button></div><div class="dates" style="margin-top:10px">${up.map((x) => x.id ? `<button data-e="${esc(x.id)}">${dateRow(x)}${ic('crayon', 'dim')}</button>` : `<div>${dateRow(x)}</div>`).join('') || '<p class="dim">Rien de prévu pour l’instant.</p>'}</div></div>
        <div class="card"><h2>Votre histoire</h2><div class="dates" style="margin-top:8px">${c.since ? `<div><div class="jour">${ic('coeur')}</div><div class="grow">Le début<div class="dim sm">${long(c.since)}, il y a ${esc(since(c.since) || 'un instant')}</div></div></div>` : ''}${vis.map((v) => `<div><div class="jour">${ic('gens')}</div><div class="grow">Retrouvailles${v.place ? ' : ' + esc(v.place) : ''}<div class="dim sm">${long(v.from)}${v.to ? (v.to !== v.from ? ', jusqu’au ' + long(v.to, { day: 'numeric', month: 'long' }) : '') : ', en ce moment'}</div></div></div>`).join('')}</div><p class="dim sm">${vis.length ? `${vis.length} fois réunis, ${tot} jour${tot > 1 ? 's' : ''} ensemble.` : 'Chaque retrouvaille s’ajoutera ici.'}</p><button class="lien" data-ed>Modifier les dates du couple</button></div></div>`);
      $('[data-add]', e).onclick = () => event(); $('[data-ed]', e).onclick = () => { const w = sheet('<h2>Vos dates</h2>'), r = datesForm(w.el, app.couple); w.el.append(h('<button class="b full">Enregistrer</button>')); $('.b.full', w.el).onclick = () => { s.patch('couple', 'main', r()); w.close(); }; };
      $$('[data-e]', e).forEach((b) => { b.onclick = () => event(s.get('events', b.dataset.e)); });
      return e;
    },
    album() {
      const ph = [...s.all('photos'), ...s.all('msgs').filter((m) => m.kind === 'photo')].sort((a, b) => b.t - a.t);
      const e = h(`<div class="col" style="gap:14px"><div class="row"><p class="grow dim">${ph.length ? `${ph.length} photo${ph.length > 1 ? 's' : ''}, celles des messages comprises` : ''}</p><button class="b s" data-add>${ic('plus')}Ajouter</button><input type="file" accept="image/*" multiple hidden></div></div>`);
      if (!ph.length) e.append(empty('coeur', 'Votre album est vide', 'Ajoutez les photos que vous voulez garder.'));
      else { const g = h('<div class="album"></div>'); ph.forEach((p) => { const b = h(`<button aria-label="${esc(p.cap || p.text || 'Photo du ' + long(iso(new Date(p.t))))}"><img alt="" loading="lazy"></button>`); s.url(p.blob).then((u) => { $('img', b).src = u; }).catch(() => {}); b.onclick = () => photoView(app, p, { del: () => { s.removeBlob(p.blob); s.del(p.kind === 'photo' ? 'msgs' : 'photos', p.id); } }); g.append(b); }); e.append(g); }
      const f = $('input', e); $('[data-add]', e).onclick = () => f.click();
      f.onchange = async () => { const list = [...f.files].slice(0, 20), cap = list.length === 1 ? await caption() : ''; if (cap === null) return; const end = toast('Envoi en cours…', { ms: 120000 }); for (const x of list) { try { const p = await shrink(x), id = await s.upload(p.blob); s.add('photos', { blob: id, w: p.w, h: p.h, cap }, 'photo'); } catch (er) { toast(er.message); } } end(); sfx('bien'); };
      return e;
    },
    lettres() {
      const L = s.all('letters').reverse(), t = s.now(), e = h(`<div class="col" style="gap:14px"><div class="row"><p class="grow dim">Des mots scellés jusqu’au bon moment.</p><button class="b s" data-add>${ic('crayon')}Écrire</button></div></div>`);
      if (!L.length) e.append(empty('pense', 'Aucune lettre pour l’instant', 'Écris-en une à ouvrir un jour précis, ou « quand tu es triste ».'));
      for (const l of L) { const lock = l.at0 && l.at0 > t, mine = l.by === s.me, b = h(`<button class="card lettre"><span class="env">${ic(lock ? 'cadenas' : 'lettre')}</span><span class="grow"><b>${esc(l.title)}</b><span class="dim sm" style="display:block">${mine ? 'De toi' : 'De ' + esc(app.name(l.by))}${lock ? `, s’ouvre ${jours(Math.max(1, days(iso(), iso(new Date(l.at0)))))}` : l.open ? ', ouverte' : mine ? ', pas encore ouverte' : ', à ouvrir'}</span></span></button>`); b.onclick = () => openLetter(l, lock, mine); e.append(b); }
      $('[data-add]', e).onclick = write; return e;
    },
    envies() {
      const W = s.all('wishes'), dn = W.filter((w) => w.ok).length, e = h(`<div class="card col"><h2>À faire ensemble</h2><p class="dim">${W.length ? `${dn} sur ${W.length} réalisées` : 'Un voyage, un plat, une bêtise : notez tout ce que vous ferez côte à côte.'}</p>${W.length ? `<div class="barre p"><i style="width:${dn / W.length * 100}%;background:#43b978"></i></div>` : ''}<div>${W.map((w) => `<div class="envie ${w.ok ? 'ok' : ''}" data-id="${esc(w.id)}"><button class="k" role="checkbox" aria-checked="${!!w.ok}" aria-label="${esc(w.text)}">${w.ok ? ic('ok') : ''}</button><span class="grow">${esc(w.text)}</span><button class="ib dim" data-x aria-label="Retirer">${ic('x')}</button></div>`).join('')}</div><form class="row"><input id="envie" class="grow" maxlength="120" placeholder="Voir les aurores boréales" aria-label="Nouvelle envie"><button class="b" aria-label="Ajouter">${ic('plus')}</button></form></div>`);
      $('form', e).onsubmit = (ev) => { ev.preventDefault(); const i = $('#envie', e), t = i.value.trim(); if (!t) return; i.value = ''; s.add('wishes', { text: t }); sfx('pop'); setTimeout(() => $('#envie', el)?.focus(), 40); };
      e.addEventListener('click', (ev) => { const r = ev.target.closest('.envie'); if (!r) return; const w = s.get('wishes', r.dataset.id); if (!w) return; if (ev.target.closest('.k')) { s.patch('wishes', w.id, { ok: !w.ok }); if (!w.ok) { sfx('gagne'); hearts(20); } } else if (ev.target.closest('[data-x]')) s.del('wishes', w.id); });
      return e;
    },
    reglages() {
      const p = app.me, e = h(`<div class="col" style="gap:16px"><div class="card"><button class="ligne" data-prof>${ic('crayon')}<span class="grow">Mon profil et mon personnage</span></button><button class="ligne" data-son role="switch" aria-checked="${!isMuted()}">${ic('son')}<span class="grow">Sons</span><span class="inter"></span></button>${s.canPush?.() ? `<button class="ligne" data-notif>${ic('cloche')}<span class="grow">${self.Notification?.permission === 'granted' ? 'Notifications activées' : 'Activer les notifications'}</span></button>` : ''}<button class="ligne" data-exp>${ic('copie')}<span class="grow">Copier une sauvegarde des textes</span></button></div></div>`);
      const inv = h(`<div class="card col"><h2>${app.partner ? 'Votre espace' : 'Inviter ta moitié'}</h2></div>`); inv.append(inviteBlock(s)); e.append(inv);
      if (s.kind === 'local') { const b = h(`<button class="b n full">Passer du côté de ${esc(app.partner?.name || 'ta moitié')}</button>`); b.onclick = () => { s.setMe(s.other); location.reload(); }; inv.append(b); }
      if (s.kind === 'serveur') { const b = h(`<div class="card"><button class="ligne" data-out style="color:var(--rosetxt)">${ic('sortir')}Se déconnecter de cet appareil</button></div>`); $('button', b).onclick = async () => { if (await ask('Se déconnecter ?', 'Garde bien votre code : c’est le seul moyen de revenir.', 'Se déconnecter')) { await s.wipe(); mem.set('code', null); location.hash = ''; location.reload(); } }; e.append(b); }
      e.append(h(`<p class="dim sm c">${{ serveur: 'Vos messages et photos sont chiffrés sur vos appareils. Le serveur voit seulement qui est en ligne et quand vous écrivez.', claude: 'Vos données sont gardées par cette page claude.ai, visibles par toi et les personnes invitées.', local: 'Tout reste sur cet appareil.' }[s.kind]}</p>`));
      $('[data-prof]', e).onclick = () => { let f; const w = sheet('<h2>Mon profil</h2>', { onclose: () => f.done() }); f = profileForm(w.el, p, s.me); w.el.append(h('<p class="err" role="alert"></p>'), h('<button class="b full" data-ok>Enregistrer</button>')); f.mount(); $('[data-ok]', w.el).onclick = () => { const r = f.read(); if (r.err) { $('.err', w.el).textContent = r.err; return; } s.patch('people', s.me, r.v); w.close(); sfx('bien'); }; };
      $('[data-son]', e).onclick = (ev) => { setMuted(!isMuted()); ev.currentTarget.setAttribute('aria-checked', !isMuted()); sfx('pop'); };
      const n = $('[data-notif]', e); if (n) n.onclick = async () => { const ok = await s.askPush().catch(() => false); toast(ok ? 'C’est activé sur cet appareil.' : 'Impossible ici. Sur iPhone, ajoute d’abord l’application à l’écran d’accueil.'); draw(); };
      $('[data-exp]', e).onclick = async () => { const t = s.all('msgs').filter((m) => m.text).map((m) => `[${new Date(m.t).toLocaleString('fr-FR')}] ${app.name(m.by)} : ${m.text}`).join('\n'); try { await navigator.clipboard.writeText(t || 'Aucun message.'); toast('Sauvegarde copiée, colle-la où tu veux.'); } catch { toast('Copie impossible ici.'); } };
      return e;
    },
  };
  const caption = () => new Promise((ok) => { let r = null; const w = sheet('<h2>Une légende ?</h2><input id="leg" maxlength="120" aria-label="Légende" placeholder="Notre premier matin à Lisbonne"><button class="b full">Ajouter à l’album</button>', { onclose: () => ok(r) }); $('.b', w.el).onclick = () => { r = $('#leg', w.el).value.trim(); w.close(); }; });
  function event(ev) {
    const w = sheet(`<h2>${ev ? 'Modifier la date' : 'Nouvelle date'}</h2><label class="f"><span>Quoi ?</span><input id="e-t" maxlength="60" value="${esc(ev?.title || '')}" placeholder="Notre premier voyage"></label><label class="f"><span>Quand ?</span><input id="e-d" type="date" value="${esc(ev?.date || '')}"></label><button class="ligne" role="switch" aria-checked="${ev ? !!ev.yearly : true}"><span class="grow">Revient chaque année</span><span class="inter"></span></button><p class="err" role="alert"></p><div class="row">${ev ? '<button class="b n" data-x>Supprimer</button>' : ''}<button class="b grow" data-ok>Enregistrer</button></div>`);
    const y = $('[role=switch]', w.el); y.onclick = () => y.setAttribute('aria-checked', y.getAttribute('aria-checked') !== 'true');
    $('[data-ok]', w.el).onclick = () => { const t = $('#e-t', w.el).value.trim(), d = $('#e-d', w.el).value; if (!t || !valid(d)) { $('.err', w.el).textContent = 'Il faut un nom et une date.'; return; } const v = { title: t, date: d, yearly: y.getAttribute('aria-checked') === 'true' }; ev ? s.patch('events', ev.id, v) : s.add('events', v); w.close(); sfx('bien'); };
    const x = $('[data-x]', w.el); if (x) x.onclick = () => { s.del('events', ev.id); w.close(); };
  }
  function write() {
    const w = sheet(`<h2>Une lettre pour ${esc(app.name(s.other))}</h2><label class="f"><span>À ouvrir…</span><input id="l-t" maxlength="60" placeholder="quand tu es triste"></label><label class="f"><span>Pas avant le (facultatif)</span><input id="l-d" type="date" min="${iso()}"></label><label class="f"><span>Ta lettre</span><textarea id="l-x" rows="8" maxlength="20000"></textarea></label><p class="err" role="alert"></p><button class="b full">${ic('lettre')}Sceller la lettre</button>`);
    $('.b.full', w.el).onclick = () => { const t = $('#l-t', w.el).value.trim(), x = $('#l-x', w.el).value.trim(), d = $('#l-d', w.el).value; if (!t || !x) { $('.err', w.el).textContent = 'Il manque le titre ou la lettre.'; return; } s.add('letters', { title: t, text: x, at0: valid(d) ? new Date(d + 'T00:00').getTime() : 0 }, 'lettre'); w.close(); sfx('envoi'); toast('Lettre scellée.'); };
  }
  async function openLetter(l, lock, mine) {
    if (lock && !mine) { sfx('rate'); return toast('Encore un peu de patience, cette lettre est scellée.'); }
    if (!mine && !l.open) { if (!await ask('Ouvrir maintenant ?', `« ${l.title} » : ${app.name(l.by)} saura que tu l’as lue.`, 'Ouvrir', 'Plus tard')) return; s.patch('letters', l.id, { open: s.now() }); hearts(24); sfx('coeur'); }
    const w = sheet(`<h2>${esc(l.title)}</h2><p style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:17px;line-height:1.6">${esc(l.text)}</p><p class="dim">${esc(app.name(l.by))}, le ${long(iso(new Date(l.t)))}</p>${mine ? '<button class="b n">Supprimer la lettre</button>' : ''}`);
    const x = $('.b.n', w.el); if (x) x.onclick = async () => { w.close(); if (await ask('Supprimer cette lettre ?', 'Elle disparaîtra pour vous deux.', 'Supprimer')) s.del('letters', l.id); };
  }
  function draw() { if (!visible) return; $$('[role=tab]', el).forEach((b) => b.setAttribute('aria-selected', b.dataset.t === tab)); const typed = $('#envie', box)?.value; box.replaceChildren(V[tab]()); if (typed && $('#envie', box)) { $('#envie', box).value = typed; $('#envie', box).focus(); } }
  $('.onglets', el).onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; sfx('tap'); draw(); b.scrollIntoView({ inline: 'center', block: 'nearest' }); $('.defile', el).scrollTop = 0; } };
  const need = { dates: ['people', 'couple', 'events', 'visits'], album: ['photos', 'msgs'], lettres: ['letters'], envies: ['wishes'], reglages: ['people'] };
  for (const k in need) s.watch(need[k], (ids) => { if (tab !== k) return; if (k === 'album' && ids.size && ![...ids].some((i) => i.startsWith('photos/') || (i.startsWith('msgs/') && (s.get('msgs', i.slice(5)) || { kind: 'photo' }).kind === 'photo'))) return; draw(); });
  return { show() { visible = true; draw(); }, hide() { visible = false; }, tab(t) { tab = t; } };
}

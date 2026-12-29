// Accueil : la planète, la distance, le compte à rebours, la question du jour.
import { h, $, $$, ic, esc, put, text, sheet, toast, hearts, ask } from '../ui/dom.js';
import { sfx, buzz } from '../ui/sfx.js';
import { Globe, km } from '../three/globe.js';
import { stage } from '../three/stage.js';
import { country } from '../ui/ville.js';
import { iso, days, since, yearly, long, jours, hour, clock, ciel, parse, pad } from '../dates.js';
import { datesForm, inviteBlock } from './arrivee.js';
import questions from '../data/questions.js';
import { petStatus } from '../pet-life.js';

export const MOODS = [['', 'Normal', 'repos', 'calme'], ['joie', 'De bonne humeur', 'coucou', 'joie'], ['amour', 'Le coeur léger', 'coeur', 'amour'], ['fatigue', 'Fatigué', 'dodo', 'dodo'], ['triste', 'Un peu triste', 'triste', 'triste'], ['fache', 'Grognon', 'boude', 'fache'], ['fete', 'Envie de danser', 'danse', 'clin'], ['boulot', 'Très occupé', 'pense', 'malin']];
/** toutes les dates importantes, triées par proximité */
export function upcoming(app) {
  const s = app.store, c = app.couple, out = [];
  if (c.since) { const y = yearly(c.since); if (y.ans > 0) out.push({ t: `${y.ans} an${y.ans > 1 ? 's' : ''} ensemble`, ...y, k: 'coeur' }); }
  for (const w of ['a', 'b']) { const p = s.get('people', w); if (p?.birthday) { const y = yearly(p.birthday); out.push({ t: w === s.me ? 'Ton anniversaire' : `Anniversaire de ${p.name}`, sub: `${y.ans} ans`, ...y, k: 'etoile' }); } }
  for (const e of s.all('events')) { if (!e.date) continue; if (e.yearly) out.push({ t: e.title, ...yearly(e.date), k: 'etoile', id: e.id }); else if (days(iso(), e.date) >= 0) out.push({ t: e.title, date: e.date, dans: days(iso(), e.date), k: 'etoile', id: e.id }); }
  return out.sort((a, b) => a.dans - b.dans);
}
export const dateRow = (e) => { const d = parse(e.date); return `<div class="jour">${d.getDate()}<small>${d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}</small></div><div class="grow"><div>${esc(e.t)}</div><div class="dim sm">${jours(e.dans)}${e.sub ? ', ' + esc(e.sub) : ''}</div></div>`; };

export function accueil(app, el) {
  const s = app.store;
  el.innerHTML = `<div class="scene ciel"><div class="qui g"><b><span class="pt oui"></span><span data-n0></span></b><span data-l0></span></div><div class="qui d"><b><span data-n1></span><span class="pt" data-pt></span></b><span data-l1></span></div><div class="dist" data-dist></div>
    <div class="gestes"><button data-g="bisou">${ic('coeur')}Bisou</button><button data-g="calin">${ic('bras')}Câlin</button><button data-g="pense">${ic('etoile')}Pensée</button></div></div>
    <div class="feuille"><div data-inv></div><div data-compte></div><div class="duo" data-duo></div><div data-q></div><button class="card row" data-pet style="text-align:left"></button><div class="card" data-dates></div></div>`;
  const host = $('.scene', el); let globe, timer, pins, dragging;

  function paint() {
    const c = app.couple, me = app.me, p = app.partner, hm = hour(me.city?.tz), hp = p ? hour(p.city?.tz) : 12;
    host.className = 'scene ciel ' + ciel(hm);
    text($('[data-n0]', el), me.name || 'Toi'); text($('[data-l0]', el), `${me.city?.name || ''}, ${clock(me.city?.tz)}`);
    text($('[data-n1]', el), p?.name || 'Ta moitié'); text($('[data-l1]', el), p ? `${p.city?.name || ''}, ${clock(p.city?.tz)}` : 'pas encore là');
    $('[data-pt]', el).classList.toggle('oui', s.partnerOnline);
    if (globe) {
      const mood = (q, hr, on) => { const m = MOODS.find((x) => x[0] === (q.mood || '')) || MOODS[0]; return !on && (hr >= 23 || hr < 7) ? ['dodo', 'dodo'] : [m[2], m[3]]; };
      const f = (q, hr, on) => q && { look: q.look, city: q.city, pose: c.together ? 'calin' : mood(q, hr, on)[0], face: c.together ? (q === me ? 'joie' : 'amour') : mood(q, hr, on)[1] };
      const st = { me: f(me, hm, true), other: f(p, hp, s.partnerOnline), together: !!c.together, night: ciel(hm) === 'nuit' }, k = JSON.stringify(st);
      if (k !== globe.k) { globe.k = k; globe.set(st); }
    }
    const d = p?.city && me.city ? km(me.city, p.city) : null;
    put($('[data-dist]', el), !p || c.together ? '' : d < 3 ? 'Même ville' : `${Math.round(d).toLocaleString('fr-FR')} km<small>entre vous deux</small>`);
    const inv = $('[data-inv]', el); if (!p && !inv.firstChild) { const b = h('<div class="card col"><h2>Il manque quelqu’un</h2></div>'); b.append(inviteBlock(s)); inv.append(b); } else if (p) inv.replaceChildren();
    // les compteurs
    const today = iso(), apart = c.apart ? days(c.apart, today) : null, tog = c.since ? days(c.since, today) : null;
    put($('[data-duo]', el), `<div class="card"><p class="sm dim">Ensemble depuis</p><p class="t num">${tog == null ? '?' : tog.toLocaleString('fr-FR') + ' j'}</p><p class="sm">${c.since ? esc(since(c.since)) || 'depuis aujourd’hui' : '<button class="lien" data-ed>Ajouter la date</button>'}</p></div>
      <div class="card"><p class="sm dim">${c.together ? 'Réunis depuis' : 'Loin l’un de l’autre'}</p><p class="t num">${c.together ? days(c.togetherSince || today, today) + ' j' : apart == null ? '?' : apart.toLocaleString('fr-FR') + ' j'}</p><p class="sm">${c.together ? 'profitez bien' : c.apart ? 'depuis le ' + long(c.apart, { day: 'numeric', month: 'long' }) : '<button class="lien" data-ed>Ajouter la date</button>'}</p></div>`);
    tick(); question();
    const up = upcoming(app).slice(0, 3);
    put($('[data-dates]', el), `<h2 style="margin-bottom:8px">À fêter bientôt</h2><div class="dates">${up.map((e) => `<div>${dateRow(e)}</div>`).join('') || '<p class="dim">Ajoute vos anniversaires et vos grandes dates.</p>'}</div><button class="lien" data-all>Toutes nos dates</button>`);
    const ps = petStatus(app); put($('[data-pet]', el), `${ic('patte')}<span class="grow">${esc(ps.phrase)}</span>${ic('jouer', 'dim')}`);
  }
  function tick() {
    const c = app.couple, box = $('[data-compte]', el), now = s.now();
    const head = (t) => `<div class="compte"><button class="ib" data-ed aria-label="Modifier les dates">${ic('crayon')}</button><p class="t">${t}</p>`;
    if (c.together) return put(box, head('Vous êtes ensemble !') + `<p style="margin:6px 0 14px">Rangez le téléphone, serrez-vous fort.</p><button class="b j" data-sep>On doit se quitter</button></div>`);
    if (!c.meet) return put(box, head('Quand vous revoyez-vous ?') + `<p style="margin:6px 0 14px">Choisissez une date, le compte à rebours démarre.</p><button class="b j" data-ed>Choisir la date</button></div>`);
    let r = Math.floor((c.meet - now) / 1000);
    if (r <= 0) return put(box, head('C’est le grand jour !') + `<p style="margin:6px 0 14px">Dès que vous êtes dans les bras l’un de l’autre :</p><button class="b j" data-ens>On est ensemble</button></div>`);
    const v = [Math.floor(r / 86400), Math.floor(r / 3600) % 24, Math.floor(r / 60) % 60, r % 60], L = [v[0] > 1 ? 'jours' : 'jour', 'heures', 'min', 's'];
    const a = c.apart ? parse(c.apart).getTime() : null, pc = a && c.meet > a ? Math.max(2, Math.min(100, (now - a) / (c.meet - a) * 100)) : null;
    if (!$('.cr', box)) put(box, head('Retrouvailles dans') + `<div class="cr num">${L.map(() => '<div><b></b><small></small></div>').join('')}</div><div class="barre"><i></i></div><p class="sm" data-pc style="margin-top:9px"></p><button class="lien" style="color:#fff" data-ens>On est déjà ensemble</button></div>`), box._h = null;
    $$('.cr div', box).forEach((e, i) => { text($('b', e), i ? pad(v[i]) : String(v[i])); text($('small', e), L[i]); });
    $('.barre', box).hidden = pc == null; $('.barre i', box).style.width = pc + '%';
    text($('[data-pc]', box), `Le ${new Date(c.meet).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${new Date(c.meet).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}${c.place ? ', ' + c.place : ''}${pc != null ? `. ${Math.round(pc)} % du chemin est fait.` : ''}`);
  }
  // ── question du jour ──
  function question() {
    const day = new Date().toISOString().slice(0, 10) /* même jour pour les deux fuseaux */, n = Math.floor(Date.parse(day) / 864e5), q = questions[(n * 37 + 11) % questions.length];
    const mine = s.get('answers', `${day}:${s.me}`), other = s.get('answers', `${day}:${s.other}`), box = $('[data-q]', el);
    if (!mine) { if (box._d !== day + 'q' + !!other) { const had = $('#rep-jour', box)?.value || ''; box._d = day + 'q' + !!other; box._h = null; box.innerHTML = `<div class="card col"><p class="sm dim">Question du jour</p><h2>${esc(q)}</h2><textarea id="rep-jour" rows="2" maxlength="600" aria-label="Ta réponse" placeholder="${other ? esc(app.name(s.other)) + ' a répondu. À toi pour découvrir sa réponse.' : 'Ta réponse…'}"></textarea><button class="b s" data-rep style="justify-self:start;align-self:flex-start">Répondre</button></div>`; $('#rep-jour', box).value = had; } return; }
    box._d = ''; put(box, `<div class="card col"><p class="sm dim">Question du jour</p><h2>${esc(q)}</h2><p><b>${esc(app.name(s.me))}</b> : ${esc(mine.text)}</p><p>${other ? `<b>${esc(app.name(s.other))}</b> : ${esc(other.text)}` : `<span class="dim">${esc(app.name(s.other))} n’a pas encore répondu.</span>`}</p></div>`);
  }
  // ── fenêtres ──
  function edit() {
    const w = sheet('<h2>Vos dates</h2>'), read = datesForm(w.el, app.couple);
    w.el.append(h(`<label class="f"><span>Où aura lieu la rencontre ?</span><input id="d-lieu" maxlength="60" value="${esc(app.couple.place || '')}" placeholder="Gare de Lyon, voie 9"></label>`), h('<button class="b full">Enregistrer</button>'));
    $('.b.full', w.el).onclick = () => { s.patch('couple', 'main', { ...read(), place: $('#d-lieu', w.el).value.trim() }); w.close(); sfx('bien'); };
  }
  function together() { const t = iso(); s.patch('couple', 'main', { together: true, togetherSince: t, meet: null }); s.put('visits', t, { from: t, place: app.couple.place || '' }); hearts(60); sfx('gagne'); toast('Enfin ! Le compteur de distance est en pause.'); }
  async function part() {
    if (!await ask('Déjà l’heure ?', 'Le compteur de jours à distance repart à zéro aujourd’hui.', 'On se quitte', 'Pas encore')) return;
    const t = iso(), c = app.couple; if (c.togetherSince) s.patch('visits', c.togetherSince, { from: c.togetherSince, to: t });
    s.patch('couple', 'main', { together: false, apart: t, meet: null, place: '' }); edit();
  }
  function moods() {
    const w = sheet(`<h2>Comment tu te sens ?</h2><p class="dim">${esc(app.name(s.other))} le verra sur la planète.</p><div class="puces">${MOODS.map(([k, t]) => `<button data-m="${k}" class="${(app.me.mood || '') === k ? 'oui' : ''}">${t}</button>`).join('')}</div>`);
    w.el.onclick = (e) => { const b = e.target.closest('[data-m]'); if (b) { s.patch('people', s.me, { mood: b.dataset.m }); w.close(); sfx('pop'); } };
  }
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.g) app.gesture(d.g); else if ('ed' in d) edit(); else if ('ens' in d) together(); else if ('sep' in d) part(); else if ('pet' in d) { location.hash = 'animal'; app.go('animal'); } else if ('all' in d) { app.views.nous.tab('dates'); location.hash = 'nous'; app.go('nous'); }
    else if ('rep' in d) { const t = $('#rep-jour', el).value.trim(); if (!t) return $('#rep-jour', el).focus(); const day = new Date().toISOString().slice(0, 10); s.put('answers', `${day}:${s.me}`, { text: t, day, t: s.now() }, 'question'); app.earn(10, 'Merci pour ta réponse.'); sfx('bien'); }
  });
  let last = null;
  host.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; last = [e.clientX, e.clientY]; dragging = 0; if (globe) globe.drag = true; });
  addEventListener('pointermove', (e) => { if (!last || !globe) return; const dx = e.clientX - last[0], dy = e.clientY - last[1]; dragging += Math.abs(dx) + Math.abs(dy); globe.tyaw -= dx * .008; globe.tpitch = Math.max(-.35, Math.min(.9, globe.tpitch + dy * .005)); last = [e.clientX, e.clientY]; });
  const up = (e) => { if (!last) return; last = null; if (globe) globe.drag = false; if (e.type === 'pointerup' && dragging < 8) { const r = host.getBoundingClientRect(), k = globe?.hit(e.clientX - r.left, e.clientY - r.top); if (k === 0) moods(); else if (k === 1) app.gesture('bisou'); } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  s.watch(['people', 'couple', 'events', 'answers', 'pet', 'care'], () => { if (app.tab === 'accueil') paint(); });
  s.onOnline(() => { if (app.tab === 'accueil') paint(); });
  return {
    show() { if (!globe && !stage.dead) { try { if (stage.init()) globe = new Globe(); } catch (e) { console.error(e); } if (!globe) host.append(h('<p style="position:absolute;inset:0;display:grid;place-content:center;color:#fff;text-align:center;padding:90px 30px">La 3D n’est pas disponible sur cet appareil.</p>')); } paint(); if (globe) stage.show(globe, host); clearInterval(timer); let n = 0; timer = setInterval(() => { tick(); if (++n % 20 === 0) paint(); }, 1000); },
    hide() { clearInterval(timer); if (globe) stage.leave(globe); },
    gesture(k, from) { if (!globe) return; if (app.couple.together || !app.partner) { globe.fx.emit(globe.P[0].clone().multiplyScalar(2.9), 16, { size: .12, speed: .8, up: .8, gravity: 0 }); return; } globe.kiss(from, k === 'calin' ? 5 : k === 'pense' ? 1 : 2); if (k === 'calin') globe.chars[from]?.play('calin', 'amour', 2.4); },
  };
}

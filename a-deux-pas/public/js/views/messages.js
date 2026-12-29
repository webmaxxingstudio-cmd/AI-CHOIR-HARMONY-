// Messages : texte, photos, vocaux, autocollants à votre image, réactions et réponses.
import { h, $, $$, ic, esc, put, sheet, toast, hearts, ask } from '../ui/dom.js';
import { sfx, buzz } from '../ui/sfx.js';
import { iso, days, clock } from '../dates.js';
import { STICKERS, sticker, portrait } from '../three/portraits.js';

const EMO = ['❤️', '😂', '🥺', '😮', '👍', '🔥'];
const onlyEmoji = (t) => { try { return t.length < 24 && /^(\p{Extended_Pictographic}|\p{Emoji_Component}|\s)+$/u.test(t) && /\p{Extended_Pictographic}/u.test(t) && [...new Intl.Segmenter().segment(t.trim())].length <= 4; } catch { return false; } };
const hm = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const dayName = (d) => { const n = days(d, iso()); return n === 0 ? 'Aujourd’hui' : n === 1 ? 'Hier' : new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', ...(n > 300 ? { year: 'numeric' } : {}) }); };
const GESTE = { bisou: ['bisou', 'un bisou', 'bisous'], calin: ['calin', 'un câlin', 'câlins'], pense: ['pense', 'une pensée', 'pensées'] };

/** réduit une photo avant l'envoi */
export async function shrink(file, max = 1600) {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) throw new Error('Ce format d’image n’est pas lisible ici.');
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * k), hh = Math.round(bmp.height * k);
  const c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh); g.drawImage(bmp, 0, 0, w, hh); bmp.close();
  const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .83));
  if (!b) throw new Error('La photo n’a pas pu être préparée.');
  return { blob: b, w, h: hh };
}
export function photoView(app, p, { del } = {}) {
  const w = sheet(`<img alt="${esc(p.cap || p.text || 'Photo')}"><div class="bas"><div class="grow"><b>${esc(app.name(p.by))}</b><div>${esc(p.cap || p.text || '')} <span class="sm">${new Date(p.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span></div></div>${del && p.by === app.store.me ? `<button class="ib" style="color:#fff" data-del aria-label="Supprimer la photo">${ic('poub')}</button>` : ''}</div>`, { cls: 'plein' });
  app.store.url(p.blob).then((u) => { $('img', w.el).src = u; }).catch(() => toast('Cette photo n’est pas disponible pour l’instant.'));
  const d = $('[data-del]', w.el); if (d) d.onclick = async () => { if (await ask('Supprimer la photo ?', 'Elle disparaîtra pour vous deux.', 'Supprimer')) { w.close(); del(); } };
}

export function messages(app, el) {
  const s = app.store;
  el.innerHTML = `<header class="tete"><img alt="" width="46" height="46" data-av style="border-radius:16px;background:var(--soft)"><div class="grow"><h2 data-nom></h2><p class="sm dim" data-etat></p></div><button class="ib" data-bis aria-label="Envoyer un bisou" style="color:var(--rose)">${ic('coeur')}</button></header>
    <div class="defile"><div class="fil" role="log" aria-label="Conversation"></div></div><div class="tape" aria-live="polite"></div><button class="fin" aria-label="Aller au dernier message" hidden>${ic('bas')}</button>
    <div class="colle" hidden></div><div class="rep" hidden><span></span><button class="ib" aria-label="Ne plus répondre">${ic('x')}</button></div>
    <div class="ecrire"><button class="ib" data-ph aria-label="Envoyer une photo">${ic('photo')}</button><button class="ib" data-st aria-label="Autocollants">${ic('sourire')}</button><textarea id="msg" rows="1" class="grow" maxlength="4000" aria-label="Message" placeholder="Écris un mot doux"></textarea><button class="ib" data-mi aria-label="Message vocal" hidden>${ic('micro')}</button><button class="go" aria-label="Envoyer" hidden>${ic('envoyer')}</button><input type="file" accept="image/*" multiple hidden></div>`;
  const fil = $('.fil', el), sc = $('.defile', el), ta = $('#msg', el), rows = new Map(), go = $('.go', el), mi = $('[data-mi]', el);
  let reply = null, visible = false, pinned = true, loading = false, noMore = false;
  const canRec = s.kind !== 'claude' && self.isSecureContext && self.MediaRecorder && navigator.mediaDevices?.getUserMedia;
  const draft = () => { const t = ta.value.trim(); go.hidden = !t; mi.hidden = !!t || !canRec; if (!canRec) go.hidden = false; go.disabled = !t; ta.style.height = '44px'; ta.style.height = Math.min(130, ta.scrollHeight + 2) + 'px'; };

  const resume = (m) => ({ photo: 'Photo' + (m.text ? ' : ' + m.text : ''), sticker: 'Autocollant', vocal: 'Message vocal', jeu: m.text, geste: `${m.n > 1 ? m.n + ' ' + GESTE[m.g]?.[2] : GESTE[m.g]?.[1]}` }[m.kind] || m.text || '');
  function body(m) {
    const cite = m.re && s.get('msgs', m.re), q = cite ? `<span class="cite">${esc(app.name(cite.by))} : ${esc(resume(cite))}</span>` : '';
    if (m.kind === 'photo') return `<button class="bulle photo" data-p>${m.w ? `<img alt="${esc(m.text || 'Photo')}" width="${+m.w || 1}" height="${+m.h || 1}" data-b="${esc(m.blob)}" style="aspect-ratio:${+m.w || 1}/${+m.h || 1};max-height:360px">` : ''}${m.text ? `<span>${esc(m.text)}</span>` : ''}</button>`;
    if (m.kind === 'sticker') return `<button class="bulle nu" data-menu><img alt="${esc(STICKERS.find((x) => x[0] === m.s)?.[1] || 'Autocollant')}" data-s="${esc(m.s)}"></button>`;
    if (m.kind === 'geste') return `<button class="bulle nu" data-menu><img alt="" data-s="${esc(GESTE[m.g]?.[0] || 'bisou')}"><span class="sm">${esc(m.n > 1 ? `${m.n} ${GESTE[m.g]?.[2]}` : GESTE[m.g]?.[1] || '')}</span></button>`;
    if (m.kind === 'vocal') return `<div class="bulle vocal"><button data-play aria-label="Écouter">${ic('jouer')}</button><div class="onde">${(Array.isArray(m.w) ? m.w : []).slice(0, 40).map((v) => `<i style="height:${Math.max(12, Math.min(100, +v || 0))}%"></i>`).join('')}</div><span class="sm num">${Math.floor((+m.d || 0) / 60)}:${String(Math.round(+m.d || 0) % 60).padStart(2, '0')}</span></div>`;
    if (m.kind === 'jeu') return `<div class="bulle"><p style="margin-bottom:8px">${esc(m.text)}</p><button class="b j s" data-jeu="${esc(m.g)}">Voir</button></div>`;
    return `<button class="bulle ${!q && onlyEmoji(m.text || '') ? 'gros' : ''}" data-menu>${q}${esc(m.text)}</button>`;
  }
  function render() {
    if (!visible) return;
    const list = s.all('msgs'), keep = new Set(), readT = s.get('read', s.other)?.t || 0; let prev = null, lastMine = list.filter((m) => m.by === s.me).at(-1)?.id, order = [];
    for (const m of list) {
      const d = iso(new Date(m.t || m.at)), pd = prev && iso(new Date(prev.t || prev.at));
      if (d !== pd) { const k = 'j' + d; let r = rows.get(k); if (!r) rows.set(k, r = { el: h('<div class="jourf"></div>') }); put(r.el, esc(dayName(d))); keep.add(k); order.push(r.el); }
      const suite = prev && prev.by === m.by && d === pd && m.t - prev.t < 300e3;
      const re = ['a', 'b'].map((w) => s.get('react', m.id + ':' + w)?.e).filter((e) => EMO.includes(e)).join('');
      const st = m.by === s.me && m.id === lastMine ? (s.pending?.('msgs', m.id) ? 'Envoi…' : readT >= (m.at || m.t) ? 'Vu' : 'Envoyé') : '';
      const key = JSON.stringify([m, suite, re, st, m.re && !!s.get('msgs', m.re), m.kind === 'sticker' || m.kind === 'geste' ? app.look(m.by) : 0]);
      let r = rows.get(m.id);
      if (!r) rows.set(m.id, r = { el: h('<div class="m"></div>') });
      if (r.key !== key) {
        const same = r.b === JSON.stringify([m, m.re && !!s.get('msgs', m.re), m.kind === 'sticker' ? app.look(m.by) : 0]);
        r.key = key; r.el.className = `m ${m.by === s.me ? 'moi' : ''} ${suite ? 'suite' : ''} ${re ? 'r' : ''}`; r.el.dataset.id = m.id;
        if (!same) { r.b = JSON.stringify([m, m.re && !!s.get('msgs', m.re), m.kind === 'sticker' ? app.look(m.by) : 0]); r.el.innerHTML = body(m) + '<div class="x"></div>'; fill(r.el, m); }
        put($('.x', r.el), (re ? `<span class="reac">${re}</span>` : '') + (!suite || st ? `<div class="h">${hm(m.t || m.at)}${st ? `<span>${st}</span>` : ''}</div>` : ''));
      }
      keep.add(m.id); order.push(r.el); prev = m;
    }
    for (const [k, r] of rows) if (!keep.has(k)) { r.el.remove(); rows.delete(k); }
    order.forEach((e, i) => { if (fil.children[i] !== e) fil.insertBefore(e, fil.children[i] || null); });
    $('.accueil-msg', fil)?.remove();
    if (!list.length) { const v = h(`<div class="vide accueil-msg"><img alt="" data-s="coucou"><h2>C’est ici que tout se dit</h2><p class="dim">Un message, une photo, un autocollant avec votre tête : à toi de commencer.</p></div>`); fil.append(v); sticker('coucou', app.look(s.me)).then((u) => { $('img', v).src = u; }); }
    if (pinned) requestAnimationFrame(() => { sc.scrollTop = sc.scrollHeight; });
    seen();
  }
  function fill(e, m) {
    for (const i of $$('img[data-b]', e)) s.url(i.dataset.b).then((u) => { i.src = u; }).catch(() => { i.alt = 'Photo indisponible'; });
    for (const i of $$('img[data-s]', e)) sticker(i.dataset.s, app.look(m.by), app.look(m.by === 'a' ? 'b' : 'a')).then((u) => { i.src = u; });
  }
  function seen() { if (!visible || document.hidden) return; const l = s.all('msgs').filter((m) => m.by !== s.me).at(-1), t = l && (l.at || l.t); if (l && t > (s.get('read', s.me)?.t || 0)) s.put('read', s.me, { t }); }
  function head() { const p = app.partner; $('[data-nom]', el).textContent = p?.name || 'Ta moitié'; $('[data-etat]', el).textContent = !s.connected ? 'Connexion…' : s.partnerOnline ? 'en ligne' : p ? `${p.city?.name || ''}, il est ${clock(p.city?.tz)}` : 'pas encore là'; if (p) { const k = JSON.stringify(p.look), i = $('[data-av]', el); if (i._k !== k) { i._k = k; i.src = portrait(app.look(s.other)); } } }

  function send(d, push = 'message') { if (reply) { d.re = reply; quote(null); } pinned = true; s.add('msgs', d, push); sfx('envoi'); }
  function quote(id) { reply = id; const r = $('.rep', el), m = id && s.get('msgs', id); r.hidden = !m; if (m) { $('span', r).textContent = `Réponse à ${app.name(m.by)} : ${resume(m)}`; ta.focus(); } }
  function sendText() { const t = ta.value.trim(); if (!t) return; ta.value = ''; draft(); send({ text: t }); if (/je t.aime/i.test(t)) hearts(24); ta.focus(); }
  async function photos(files) {
    for (const f of [...files].slice(0, 10)) {
      const end = toast('Envoi de la photo…', { ms: 60000 });
      try { const p = await shrink(f), id = await s.upload(p.blob); send({ kind: 'photo', blob: id, w: p.w, h: p.h, text: '' }, 'photo'); } catch (e) { toast(e.message || 'La photo n’est pas partie.'); }
      end();
    }
  }
  function menu(m) {
    const cur = s.get('react', m.id + ':' + s.me)?.e;
    const w = sheet(`<div class="row wrap" style="justify-content:center;padding-top:26px">${EMO.map((e) => `<button class="ib" data-e="${e}" style="font-size:29px;width:50px;height:50px;${cur === e ? 'background:var(--roselight)' : ''}" aria-label="Réagir ${e}">${e}</button>`).join('')}</div><button class="ligne" data-r>${ic('reponse')}Répondre</button>${m.text ? `<button class="ligne" data-c>${ic('copie')}Copier le texte</button>` : ''}${m.by === s.me ? `<button class="ligne" data-d style="color:var(--rosetxt)">${ic('poub')}Supprimer pour vous deux</button>` : ''}`);
    w.el.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.e) { const k = m.id + ':' + s.me; cur === b.dataset.e ? s.del('react', k) : s.put('react', k, { e: b.dataset.e }); sfx('pop'); w.close(); }
      else if ('r' in b.dataset) { w.close(); quote(m.id); }
      else if ('c' in b.dataset) { try { await navigator.clipboard.writeText(m.text); toast('Texte copié.'); } catch { toast('Copie impossible ici.'); } w.close(); }
      else if ('d' in b.dataset) { w.close(); if (m.blob) s.removeBlob(m.blob); s.del('msgs', m.id); }
    };
  }
  // ── vocaux ──
  let rec = null, playing = null;
  async function record() {
    if (rec) return rec.stop();
    let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return toast('Autorise le micro pour envoyer un vocal.'); }
    const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/ogg'].find((t) => MediaRecorder.isTypeSupported(t)) || '', r = new MediaRecorder(st, type ? { mimeType: type } : {}), parts = [], lv = [], t0 = Date.now();
    const A = self.AudioContext || self.webkitAudioContext, ac = new A(), an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(st).connect(an); const buf = new Uint8Array(512);
    const iv = setInterval(() => { an.getByteTimeDomainData(buf); let p = 0; for (const x of buf) p = Math.max(p, Math.abs(x - 128)); lv.push(p); $('.tape', el).textContent = `Enregistrement ${Math.floor((Date.now() - t0) / 1000)} s : touche le micro pour envoyer`; if (Date.now() - t0 > 120000) rec?.stop(); }, 120);
    const bar = h(`<button class="lien" style="margin-left:18px;align-self:flex-start">Annuler le vocal</button>`); $('.tape', el).after(bar); let cancel = false; bar.onclick = () => { cancel = true; rec?.stop(); };
    r.ondataavailable = (e) => e.data.size && parts.push(e.data);
    r.onstop = async () => {
      clearInterval(iv); st.getTracks().forEach((t) => t.stop()); ac.close(); bar.remove(); rec = null; mi.style.color = ''; $('.tape', el).textContent = '';
      const d = (Date.now() - t0) / 1000; if (cancel) return; if (d < .8) return toast('Trop court : parle un peu plus longtemps.');
      const blob = new Blob(parts, { type: type.split(';')[0] || 'audio/webm' }), n = 32, w = Array.from({ length: n }, (_, i) => { const a = lv.slice(Math.floor(i * lv.length / n), Math.max(Math.floor((i + 1) * lv.length / n), Math.floor(i * lv.length / n) + 1)); return Math.round(Math.min(100, Math.max(0, ...a) * 1.6)); });
      try { const id = await s.upload(blob); send({ kind: 'vocal', blob: id, mime: blob.type, d: Math.round(d * 10) / 10, w }, 'vocal'); } catch (e) { toast(e.message); }
    };
    r.start(); rec = r; mi.style.color = 'var(--rose)'; buzz(20);
  }
  async function play(b, m) {
    if (playing) { const same = playing.b === b; playing.a.pause(); playing.end(); if (same) return; }
    let u; try { u = await s.url(m.blob, m.mime); } catch { return toast('Ce vocal n’est pas disponible.'); }
    const a = new Audio(u), bars = $$('.onde i', b.parentNode), end = () => { b.innerHTML = ic('jouer'); bars.forEach((x) => x.classList.remove('lu')); clearInterval(iv); playing = null; };
    const iv = setInterval(() => { const k = a.currentTime / (+m.d || a.duration || 1); bars.forEach((x, i) => x.classList.toggle('lu', i / bars.length < k)); }, 80);
    playing = { a, b, end }; b.innerHTML = ic('pause'); a.onended = end; a.play().catch(() => { end(); toast('Ce téléphone ne sait pas lire ce vocal.'); });
  }
  // ── interactions ──
  let typed = 0, typeT;
  ta.oninput = () => { draft(); if (Date.now() - typed > 1800 && ta.value) { typed = Date.now(); s.emit('ecrit', 1); } };
  ta.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); sendText(); } };
  ta.onpaste = (e) => { const f = [...(e.clipboardData?.files || [])].filter((x) => x.type.startsWith('image/')); if (f.length) { e.preventDefault(); photos(f); } };
  s.on('ecrit', () => { if (rec) return; $('.tape', el).textContent = `${app.name(s.other)} écrit…`; clearTimeout(typeT); typeT = setTimeout(() => { if (!rec) $('.tape', el).textContent = ''; }, 3000); });
  go.onclick = sendText; mi.onclick = record; $('[data-bis]', el).onclick = () => app.gesture('bisou');
  const file = $('input[type=file]', el); $('[data-ph]', el).onclick = () => file.click(); file.onchange = () => { photos(file.files); file.value = ''; };
  $('.rep button', el).onclick = () => quote(null);
  $('[data-st]', el).onclick = async () => { const c = $('.colle', el); c.hidden = !c.hidden; if (c.hidden) return; const k = JSON.stringify([app.look('a'), app.look('b')]); if (c._k !== k) { c._k = k; c.innerHTML = STICKERS.map(([id, t]) => `<button data-s="${id}"><img alt="">${t}</button>`).join(''); for (const b of $$('button', c)) { const u = await sticker(b.dataset.s, app.look(s.me), app.look(s.other)); $('img', b).src = u; await new Promise((r) => setTimeout(r)); } } };
  $('.colle', el).onclick = (e) => { const b = e.target.closest('button'); if (b) { send({ kind: 'sticker', s: b.dataset.s }); $('.colle', el).hidden = true; } };
  fil.onclick = (e) => {
    const r = e.target.closest('.m'), m = r && s.get('msgs', r.dataset.id); if (!m) return;
    if (e.target.closest('[data-play]')) return play(e.target.closest('[data-play]'), m);
    if (e.target.closest('[data-jeu]')) { location.hash = 'jeux'; app.go('jeux'); return; }
    if (e.target.closest('[data-p]')) return photoView(app, m, { del: () => { s.removeBlob(m.blob); s.del('msgs', m.id); } });
    if (e.target.closest('[data-menu]')) menu(m);
  };
  fil.oncontextmenu = (e) => { const r = e.target.closest('.m'), m = r && s.get('msgs', r.dataset.id); if (m) { e.preventDefault(); menu(m); } };
  $('.fin', el).onclick = () => { pinned = true; sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' }); };
  sc.onscroll = async () => {
    pinned = sc.scrollHeight - sc.scrollTop - sc.clientHeight < 90; $('.fin', el).hidden = pinned;
    if (sc.scrollTop < 60 && !loading && !noMore && s.all('msgs').length >= 100) { loading = true; const hh = sc.scrollHeight; const n = await s.older(); if (!n) noMore = true; await new Promise((r) => setTimeout(r, 30)); sc.scrollTop += sc.scrollHeight - hh; loading = false; }
  };
  new ResizeObserver(() => { if (pinned) sc.scrollTop = sc.scrollHeight; }).observe(sc);
  s.watch(['msgs', 'react', 'read', 'people'], () => { render(); head(); });
  s.onOnline(head);
  draft();
  return { show() { visible = true; pinned = true; head(); render(); }, hide() { visible = false; playing?.a.pause(); playing?.end(); rec?.stop(); }, resume };
}

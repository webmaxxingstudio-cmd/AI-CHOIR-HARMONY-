// Version en ligne : chiffrement de bout en bout sur l'appareil, puis envoi au serveur.
import '../../vendor/nacl-fast.min.js';
import { Store, idb, mem } from './base.js';
const nacl = self.nacl, enc = new TextEncoder(), dec = new TextDecoder();
const ALPHA = '23456789ABCDEFGHJKMNPQRSTVWXYZab'.slice(0, 30);

/** 20 lettres et chiffres sans ambiguïté : environ 98 bits de hasard */
export function newCode() {
  let s = '';
  while (s.length < 20) for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 240 && s.length < 20) s += ALPHA[b % 30];
  return s;
}
export const cleanCode = (c) => (c || '').toUpperCase().replace(/[^2-9A-Z]/g, '');
export const showCode = (c) => cleanCode(c).replace(/(.{4})(?=.)/g, '$1-');
export const validCode = (c) => cleanCode(c).length === 20;

const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hex = (u) => Array.from(u, (b) => b.toString(16).padStart(2, '0')).join('');

export class WsStore extends Store {
  constructor(code, { create = false } = {}) {
    super();
    this.kind = 'serveur'; this.code = cleanCode(code); this.create = create;
    this.key = nacl.hash(enc.encode('a-deux-pas/cle/' + this.code)).slice(0, 32);
    this.room = hex(nacl.hash(enc.encode('a-deux-pas/salon/' + this.code)).slice(0, 16));
    this.pre = this.room.slice(0, 12) + '/';
    this.out = new Map(); this.n = 0; this.rev = 0; this.wait = 600; this.gone = false;
  }
  seal(bytes) { const nonce = nacl.randomBytes(24), box = nacl.secretbox(bytes, nonce, this.key), r = new Uint8Array(24 + box.length); r.set(nonce); r.set(box, 24); return r; }
  unseal(r) { return nacl.secretbox.open(r.subarray(24), r.subarray(0, 24), this.key); }
  sealJ(o) { return b64(this.seal(enc.encode(JSON.stringify(o)))); }
  unsealJ(s) { try { const u = this.unseal(un64(s)); return u && JSON.parse(dec.decode(u)); } catch { return null; } }

  /** Ouvre l'espace. Rend 'ok', 'none' (code inconnu), 'full' ou 'offline'. */
  async start() {
    for (const r of await idb.range('recs', this.pre)) if (r?.d) this.col(r.c).set(r.i, { ...r.d, id: r.i, at: r.a });
    this.rev = mem.get('rev:' + this.pre, 0);
    if (!this.col('people').size) this.rev = 0;
    for (const o of await idb.range('out', this.pre)) this.out.set(o.c + '/' + o.i, o);
    const cached = this.col('people').size > 0;
    return new Promise((ok) => {
      this.first = ok; this.connect();
      setTimeout(() => ok('offline'), cached ? 2500 : 12000);
      addEventListener('online', () => { this.wait = 300; this.connect(); });
      document.addEventListener('visibilitychange', () => { this.raw({ k: 'vis', v: !document.hidden }); if (!document.hidden) { this.wait = 300; this.connect(); } });
    });
  }
  connect() {
    if (this.gone || (this.ws && this.ws.readyState < 2)) return;
    clearTimeout(this.retry);
    const ws = this.ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/ws');
    ws.onopen = () => ws.send(JSON.stringify({ k: 'hello', room: this.room, who: this.me, since: this.rev, create: this.create }));
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } this.heard = Date.now(); this.receive(m); };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.setOnline(false, false); clearInterval(this.beat);
      if (!this.gone) { this.retry = setTimeout(() => this.connect(), this.wait); this.wait = Math.min(this.wait * 1.7, 15000); }
    };
  }
  raw(m) { if (this.ws?.readyState === 1 && (this.ready || m.k === 'hello')) { this.ws.send(JSON.stringify(m)); return true; } return false; }
  store([c, i, a, , d]) {
    const v = d === null ? null : this.unsealJ(d);
    if (d !== null && !v) return;
    if (!this.out.has(c + '/' + i)) this.take(c, i, a, v);     // une modification en attente d'envoi l'emporte
    this.garde(c, i, a, v);
  }
  garde(c, i, a, d) { const k = this.pre + c + '/' + i, p = d ? idb.put('recs', k, { c, i, a, d }) : idb.del('recs', k); this.ecrit = Promise.all([this.ecrit, p]); return p; }
  /** « Reçu jusqu'ici » n'est noté qu'une fois tout écrit sur l'appareil : fermer l'appli à l'instant d'un message ne le perd pas. */
  seen(rev) { if (rev > this.rev) { this.rev = rev; this.ecrit = Promise.resolve(this.ecrit).then(() => { if (!this.gone) mem.set('rev:' + this.pre, rev); }); } }
  receive(m) {
    switch (m.k) {
      case 'none': this.gone = true; this.ws.close(); return this.first?.('none');
      case 'full': this.gone = true; this.ws.close(); return this.first?.('full');
      case 'init':
        this.skew = m.now - Date.now(); if (Math.abs(this.skew) < 1500) this.skew = 0;
        m.recs.forEach((r) => this.store(r)); this.seen(m.rev);
        this.ready = true; this.create = false; this.wait = 600; this.setOnline(this.partnerOnline, true);
        for (const o of this.out.values()) this.ship(o);
        clearInterval(this.beat);
        this.beat = setInterval(() => { if (Date.now() - this.heard > 40000) this.ws.close(); else this.raw({ k: 'ping' }); }, 15000);
        this.raw({ k: 'vis', v: !document.hidden });
        this.first?.('ok'); this.first = null; break;
      case 'rec': this.store(m.r); this.seen(m.r[3]); break;
      case 'ack': {
        const o = [...this.out.values()].find((x) => x.n === m.n); if (!o) break;
        const k = o.c + '/' + o.i, fini = () => { if (!this.out.has(k)) idb.del('out', this.pre + k); };
        this.out.delete(k);
        if (m.err) { fini(); break; }
        const r = this.get(o.c, o.i);
        if (r) { r.at = m.at; this.touch(o.c, o.i); }
        this.garde(o.c, o.i, m.at, o.d).then(fini);
        this.seen(m.rev);
        break;
      }
      case 'on': this.setOnline(m.who.includes(this.other) && !!this.me, true); break;
      case 'live': { const d = this.unsealJ(m.d); if (d && d.w !== this.me) this.hear(d.p, d.v); break; }
      case 'older': m.recs.forEach((r) => this.store(r)); this.olderOk?.(m.recs.length); break;
    }
  }
  ship(o) { o.n = ++this.n; this.raw({ k: 'put', n: o.n, col: o.c, id: o.i, d: o.d === null ? null : this.sealJ(o.d), push: o.p }); }
  send(c, i, d, p) { const o = { c, i, d, p }; this.out.set(c + '/' + i, o); idb.put('out', this.pre + c + '/' + i, o); if (this.ready) this.ship(o); }
  pending(c, i) { return this.out.has(c + '/' + i); }
  setMe(who) { this.me = who; mem.set('me:' + this.pre, who); this.raw({ k: 'who', who }); }
  savedMe() { return mem.get('me:' + this.pre); }
  emit(p, v, push) { this.raw({ k: 'live', d: this.sealJ({ w: this.me, p, v }), push }); }
  older() { const f = this.all('msgs')[0]; if (!f || !this.ready) return Promise.resolve(0); return new Promise((ok) => { this.olderOk = ok; this.raw({ k: 'older', before: f.at }); setTimeout(() => ok(0), 8000); }); }

  async upload(blob) {
    const body = this.seal(new Uint8Array(await blob.arrayBuffer()));
    const r = await fetch('/api/blob/' + this.room, { method: 'POST', body, headers: { 'content-type': 'application/octet-stream' } });
    if (!r.ok) throw new Error(r.status === 507 ? 'L’espace photos est plein.' : 'L’envoi n’a pas abouti.');
    const { id } = await r.json();
    this.blobs.set(id, Promise.resolve(URL.createObjectURL(blob)));
    return id;
  }
  url(id, type = 'image/jpeg') {
    if (!this.blobs.has(id)) {
      const p = fetch(`/api/blob/${this.room}/${id}`).then(async (r) => { if (!r.ok) throw new Error('introuvable'); const u = this.unseal(new Uint8Array(await r.arrayBuffer())); if (!u) throw new Error('illisible'); return URL.createObjectURL(new Blob([u], { type })); });
      p.catch(() => this.blobs.delete(id)); this.blobs.set(id, p);
    }
    return this.blobs.get(id);
  }
  removeBlob(id) { fetch(`/api/blob/${this.room}/${id}`, { method: 'DELETE' }).catch(() => {}); }

  // ── notifications ──
  canPush() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && isSecureContext; }
  async askPush() {
    if (await Notification.requestPermission() !== 'granted') return false;
    const { push } = await (await fetch('/api/ping')).json(), reg = await navigator.serviceWorker.ready;
    const key = Uint8Array.from(atob(push.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    this.raw({ k: 'push', sub: sub.toJSON() });
    return true;
  }
  async wipe() { this.gone = true; this.ws?.close(); await idb.clear('recs', this.pre); await idb.clear('out', this.pre); mem.set('rev:' + this.pre, null); mem.set('me:' + this.pre, null); }
  close() { this.gone = true; this.ws?.close(); }
}

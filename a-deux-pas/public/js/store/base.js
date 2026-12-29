// La mémoire commune du couple : des petites fiches rangées par tiroir (« col »).
// Les versions en ligne (ws.js), Claude (claude.js) et hors ligne (local.js) en héritent.
export const uid = (n = 12) => { const a = crypto.getRandomValues(new Uint8Array(n)); return Array.from(a, (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b & 31]).join(''); };

export const mem = {                                          // localStorage, sans jamais planter
  get(k, d = null) { try { const v = localStorage.getItem('adp:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { v == null ? localStorage.removeItem('adp:' + k) : localStorage.setItem('adp:' + k, JSON.stringify(v)); } catch {} },
};

export class Store {
  constructor() {
    this.cols = new Map(); this.watchers = new Map(); this.liveFns = new Map(); this.dirty = new Set();
    this.me = null; this.partnerOnline = false; this.connected = false; this.onlineFns = new Set(); this.blobs = new Map(); this.skew = 0;
  }
  get other() { return this.me === 'a' ? 'b' : 'a'; }
  now() { return Date.now() + this.skew; }
  col(c) { if (!this.cols.has(c)) this.cols.set(c, new Map()); return this.cols.get(c); }
  get(c, id) { return this.col(c).get(id) || null; }
  all(c) { return [...this.col(c).values()].sort((x, y) => (x.at || 0) - (y.at || 0) || (x.t || 0) - (y.t || 0)); }

  /** appelle fn tout de suite puis à chaque changement du ou des tiroirs */
  watch(cols, fn) {
    const list = [].concat(cols);
    for (const c of list) { if (!this.watchers.has(c)) this.watchers.set(c, new Set()); this.watchers.get(c).add(fn); }
    fn(new Set());
    return () => list.forEach((c) => this.watchers.get(c)?.delete(fn));
  }
  touch(c, id) {
    this.dirty.add(c); (this.touched ||= new Set()).add(c + '/' + id);
    if (this.flushing) return;
    this.flushing = true;
    queueMicrotask(() => {
      this.flushing = false;
      const d = [...this.dirty], ids = this.touched; this.dirty.clear(); this.touched = new Set();
      const fns = new Set(d.flatMap((k) => [...(this.watchers.get(k) || [])]));
      for (const f of fns) { try { f(ids); } catch (e) { console.error(e); } }
    });
  }
  /** range une fiche venue d'ailleurs (ou de soi) ; d = null l'efface */
  take(c, id, at, d) {
    const m = this.col(c);
    if (d === null) m.delete(id); else m.set(id, { ...d, id, at });
    this.touch(c, id);
  }
  put(c, id, data, push) {
    const at = this.get(c, id)?.at || this.now(), d = { ...data }; delete d.id; delete d.at;
    this.take(c, id, at, d); this.send(c, id, d, push);
    return id;
  }
  patch(c, id, part, push) { return this.put(c, id, { ...(this.get(c, id) || {}), ...part }, push); }
  add(c, data, push) { return this.put(c, uid(), { by: this.me, t: this.now(), ...data }, push); }
  del(c, id) { this.take(c, id, 0, null); this.send(c, id, null); }
  older() { return Promise.resolve(0); }

  // ── en direct ──
  on(topic, fn) { if (!this.liveFns.has(topic)) this.liveFns.set(topic, new Set()); this.liveFns.get(topic).add(fn); return () => this.liveFns.get(topic).delete(fn); }
  hear(topic, data) { for (const f of [...(this.liveFns.get(topic) || [])]) { try { f(data); } catch (e) { console.error(e); } } }
  emit() {}                                                    // un moment
  state(d) { this.emit('state', d); }                          // un état très fréquent : seul le dernier compte
  onOnline(fn) { this.onlineFns.add(fn); fn(); return () => this.onlineFns.delete(fn); }
  setOnline(partner, connected = this.connected) {
    if (partner === this.partnerOnline && connected === this.connected) return;
    this.partnerOnline = partner; this.connected = connected;
    for (const f of [...this.onlineFns]) f();
  }
  send() {}
  async upload() { throw new Error('indisponible'); }
  async url() { return ''; }
  removeBlob() {}
  close() {}
}

// ── petite armoire IndexedDB (hors ligne, photos locales) ──
let dbp;
const open = () => dbp ||= new Promise((ok, no) => {
  const r = indexedDB.open('a-deux-pas', 1);
  r.onupgradeneeded = () => { for (const s of ['recs', 'out', 'blobs']) r.result.createObjectStore(s); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); setTimeout(() => no(new Error('armoire muette')), 4000);   // navigation privée, vieux Safari
});
const tx = async (s, mode, fn) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction(s, mode), r = fn(t.objectStore(s)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
export const idb = {
  get: (s, k) => tx(s, 'readonly', (o) => o.get(k)).catch(() => undefined),
  put: (s, k, v) => tx(s, 'readwrite', (o) => o.put(v, k)).catch(() => {}),
  del: (s, k) => tx(s, 'readwrite', (o) => o.delete(k)).catch(() => {}),
  range: (s, p) => tx(s, 'readonly', (o) => o.getAll(IDBKeyRange.bound(p, p + '\uffff'))).catch(() => []),
  clear: (s, p) => tx(s, 'readwrite', (o) => o.delete(IDBKeyRange.bound(p, p + '\uffff'))).catch(() => {}),
};

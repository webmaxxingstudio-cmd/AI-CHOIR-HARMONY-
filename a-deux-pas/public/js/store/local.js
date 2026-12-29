// Version sur un seul appareil : tout reste ici. Deux onglets peuvent jouer les deux moitiés du couple.
import { Store, idb, mem, uid } from './base.js';

export class LocalStore extends Store {
  constructor() { super(); this.kind = 'local'; this.pre = 'local/'; this.tab = uid(6); this.connected = true; }
  async start() {
    for (const r of await idb.range('recs', this.pre)) if (r?.d) this.col(r.c).set(r.i, { ...r.d, id: r.i, at: r.a });
    if (!this.col('people').size) for (const r of mem.get('local', [])) this.col(r[0]).set(r[1], { ...r[3], id: r[1], at: r[2] });
    try {
      this.ch = new BroadcastChannel('a-deux-pas');
      this.ch.onmessage = ({ data: m }) => {
        if (m.k === 'rec') this.take(m.c, m.i, m.a, m.d);
        else if (m.w === this.me) return;
        else if (m.k === 'live') this.hear(m.p, m.v);
        else if (m.k === 'hi') { this.last = Date.now(); this.setOnline(true); if (m.q) this.hi(); }
        else if (m.k === 'bye') this.setOnline(false);
      };
      setInterval(() => { this.hi(); if (this.partnerOnline && Date.now() - this.last > 9000) this.setOnline(false); }, 3000);
      addEventListener('pagehide', () => this.ch.postMessage({ k: 'bye', w: this.me }));
    } catch {}
    return 'ok';
  }
  hi(q) { if (this.me) this.ch?.postMessage({ k: 'hi', w: this.me, q }); }
  setMe(w) { this.me = w; try { sessionStorage.setItem('adp:me', w); } catch {} mem.set('me:local', w); this.hi(true); }
  savedMe() { try { return sessionStorage.getItem('adp:me') || mem.get('me:local'); } catch { return mem.get('me:local'); } }
  send(c, i, d) { const a = this.get(c, i)?.at || 0; d ? idb.put('recs', this.pre + c + '/' + i, { c, i, a, d }) : idb.del('recs', this.pre + c + '/' + i); this.ch?.postMessage({ k: 'rec', c, i, a, d }); }
  emit(p, v) { this.ch?.postMessage({ k: 'live', w: this.me, p, v }); }
  async upload(blob) { const id = uid(16); await idb.put('blobs', id, blob); this.blobs.set(id, Promise.resolve(URL.createObjectURL(blob))); return id; }
  url(id) { if (!this.blobs.has(id)) this.blobs.set(id, idb.get('blobs', id).then((b) => { if (!b) throw new Error('introuvable'); return URL.createObjectURL(b); })); return this.blobs.get(id); }
  removeBlob(id) { idb.del('blobs', id); }
  async wipe() { await idb.clear('recs', this.pre); mem.set('me:local', null); try { sessionStorage.removeItem('adp:me'); } catch {} }
}

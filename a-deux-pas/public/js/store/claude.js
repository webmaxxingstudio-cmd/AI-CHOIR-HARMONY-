// Version publiée sur claude.ai : base de données et salon en direct fournis par la page.
import { Store } from './base.js';
const COLS = ['people', 'couple', 'msgs', 'react', 'read', 'photos', 'events', 'visits', 'answers', 'pet', 'care', 'wallet', 'scores', 'drawings', 'wishes', 'letters', 'appart'];
const later = (p, ms, v) => Promise.race([p.catch(() => v), new Promise((ok) => setTimeout(() => ok(v), ms))]);

export class ClaudeStore extends Store {
  constructor() { super(); this.kind = 'claude'; this.busy = new Map(); this.next = new Map(); }
  async start() {
    const use = (n) => later(self.claude.use(n), 20000, null);
    [this.db, this.room, this.user, this.assets] = await Promise.all(['db', 'room', 'user', 'assets'].map(use));
    if (!this.db) return 'nodb';
    this.myId = await later(Promise.resolve(this.user?.id()), 8000, null);
    this.canWrite = this.user ? await later(Promise.resolve(this.user.can('data.write')), 8000, null) : null;
    const loaded = COLS.map((c) => new Promise((ok) => {
      const q = c === 'msgs' ? this.db.collection('msgs').orderBy('at', 'desc').limit(500) : this.db.collection(c);
      q.onSnapshot((s) => {
        for (const ch of s.docChanges()) {
          const k = c + '/' + ch.doc.id;
          if (this.busy.has(k)) continue;                       // notre propre écriture est en route
          if (ch.type === 'removed') { if (c !== 'msgs' || !s.metadata.fromCache) this.take(c, ch.doc.id, 0, null); }
          else { const { at, ...d } = structuredClone(ch.doc.data()); this.take(c, ch.doc.id, at || 0, d); }
        }
        if (!s.metadata.fromCache) ok('ok');
      }, (e) => ok(e.code));
    }));
    const r = await later(Promise.all(loaded), 15000, ['slow']);
    this.connected = true;
    this.live();
    return r.includes('revoked') || r.includes('not_granted') ? 'nodb' : r.includes('slow') && !this.col('people').size ? 'offline' : 'ok';
  }
  live() {
    if (!this.room) return;
    const mine = (m) => m.isMe || m.presence?.w === this.me;
    const see = () => this.setOnline(!!this.me && this.room.peers().some((p) => !p.sameTab && p.presence?.w === this.other), true);
    this.room.onPeers((c) => { see(); for (const p of c.updated) if (!mine(p) && p.presence.g && p.presence.g.i !== this.lastG) { this.lastG = p.presence.g.i; this.hear('state', p.presence.g.v); } }, () => {});
    this.room.on('x', (m) => { if (m.sameTab || !m.data || m.data.w === this.me) return; this.hear(m.data.p, m.data.v); }, () => {});
  }
  setMe(w) { this.me = w; this.room?.presence({ w }).catch(() => {}); }
  savedMe() { return ['a', 'b'].find((k) => this.get('people', k)?.uid === this.myId) || null; }
  emit(p, v) { this.room?.emit('x', { w: this.me, p, v }).catch(() => {}); }
  state(v) { this.gi = (this.gi || 0) + 1; this.room?.presence({ g: { i: this.gi, v } }).catch(() => {}); }
  send(c, i, d) {                                               // une écriture à la fois par fiche
    const k = c + '/' + i; this.next.set(k, d === null ? null : { ...d, at: this.get(c, i)?.at || Date.now() });
    if (this.busy.has(k)) return;
    const run = async () => {
      while (this.next.has(k)) {
        const v = this.next.get(k); this.next.delete(k);
        const ref = this.db.doc(k), go = () => v === null ? ref.delete() : ref.set(v);
        try { await go(); } catch (e) {
          if (e.code === 'unavailable') { await new Promise((r) => setTimeout(r, 500 + Math.random() * 900)); try { await go(); continue; } catch (e2) { e = e2; } }
          this.failed?.(e);
        }
      }
      this.busy.delete(k);
    };
    this.busy.set(k, 1); run();
  }
  async upload(blob) {
    if (!this.assets) throw new Error('L’envoi de photos demande d’être invité comme éditeur de la page.');
    try { return (await this.assets.upload(blob)).id; } catch (e) { throw new Error(e?.message || 'L’envoi n’a pas abouti.'); }
  }
  url(id) { return Promise.resolve('/_blob/' + id); }
  removeBlob(id) { this.assets?.delete(id).catch(() => {}); }
}

// À deux pas, version Cloudflare : mêmes règles que server.js, sans machine à entretenir.
// Les fichiers de public/ sont servis par Cloudflare ; tout le reste vit dans un seul objet durable (SQLite).
import { DurableObject } from 'cloudflare:workers';
import webpush from 'web-push';

const ROOM = /^[0-9a-f]{32}$/, BLOB = /^[0-9a-f]{24}$/, ID = /^[\w:.\-]{1,80}$/, COL = /^[a-z]{2,16}$/;
const PUSH_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
const PUSH_KINDS = new Set(['message', 'photo', 'vocal', 'bisou', 'jeu', 'lettre', 'dessin', 'question']);
const MB = 1024 * 1024, PART = MB, HISTORY = 400;
const SEC = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'" };
const end = (code, body = null, type = 'text/plain; charset=utf-8') => new Response(body, { status: code, headers: { 'content-type': type, 'cache-control': 'no-store', ...SEC } });
const json = (o) => end(200, JSON.stringify(o), 'application/json');
const who2 = (w) => w === 'a' || w === 'b' ? w : null;
const pack = (r) => [r.col, r.id, r.at, r.rev, r.d];

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (p !== '/ws' && !p.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (p === '/ws') {
      if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket') return end(426);
      // même origine uniquement : une autre page ne peut pas ouvrir la ligne à la place du couple
      const o = req.headers.get('origin');
      if (o) { try { if (new URL(o).host !== url.host) return end(403); } catch { return end(403); } }
    }
    return env.NOUS.get(env.NOUS.idFromName('nous')).fetch(req);
  },
};

export class Nous extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.max = +env.MAX_ROOMS || 5; this.place = (+env.STORAGE_MB || 4000) * MB; this.debit = new WeakMap();
    // les « ping » des téléphones reçoivent leur réponse sans réveiller l'objet
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"k":"ping"}', '{"k":"pong"}'));
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS recs(room TEXT, col TEXT, id TEXT, at INTEGER, rev INTEGER, d TEXT, PRIMARY KEY(room,col,id)) WITHOUT ROWID;
      CREATE INDEX IF NOT EXISTS recs_rev ON recs(room, rev);
      CREATE INDEX IF NOT EXISTS recs_at ON recs(room, col, at);
      CREATE TABLE IF NOT EXISTS rooms(room TEXT PRIMARY KEY, rev INTEGER, created INTEGER) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS blobs(room TEXT, id TEXT, size INTEGER, at INTEGER, PRIMARY KEY(room,id)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS parts(id TEXT, n INTEGER, d BLOB, PRIMARY KEY(id,n));
      CREATE TABLE IF NOT EXISTS push(endpoint TEXT PRIMARY KEY, room TEXT, who TEXT, sub TEXT) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID;`);
    const v = this.one("SELECT v FROM meta WHERE k='vapid'")?.v;
    if (v) this.vapid = JSON.parse(v); else { this.vapid = webpush.generateVAPIDKeys(); this.run("INSERT INTO meta VALUES('vapid',?)", JSON.stringify(this.vapid)); }
  }
  all(s, ...a) { return this.ctx.storage.sql.exec(s, ...a).toArray(); }
  one(s, ...a) { return this.all(s, ...a)[0]; }
  run(s, ...a) { this.ctx.storage.sql.exec(s, ...a); }
  known(room) { return ROOM.test(room) && this.one('SELECT rev FROM rooms WHERE room=?', room); }

  async fetch(req) {
    const p = new URL(req.url).pathname.split('/').filter(Boolean);
    if (p[0] === 'ws') return this.ouvrir();
    if (p[1] === 'ping') return json({ app: 'a-deux-pas', push: this.vapid.publicKey });
    if (p[1] === 'blob' && p.length === 3 && req.method === 'POST') {
      // un envoi refusé est lu jusqu'au bout, sans être gardé : sinon la ligne casse avant la réponse
      const refus = !this.known(p[2]) ? 404 : +req.headers.get('content-length') > 16 * MB ? 413 : 0;
      if (refus) { await req.body?.pipeTo(new WritableStream()).catch(() => {}); return end(refus); }
      const b = new Uint8Array(await req.arrayBuffer());
      if (!b.length) return end(400);
      if (b.length > 16 * MB) return end(413);
      if (this.one('SELECT coalesce(sum(size),0) n FROM blobs').n + b.length > this.place) return end(507);
      const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, '0')).join('');
      this.ctx.storage.transactionSync(() => {
        for (let i = 0; i * PART < b.length; i++) this.run('INSERT INTO parts VALUES(?,?,?)', id, i, b.slice(i * PART, (i + 1) * PART));
        this.run('INSERT INTO blobs VALUES(?,?,?,?)', p[2], id, b.length, Date.now());
      });
      return json({ id });
    }
    if (p[1] === 'blob' && p.length === 4 && ROOM.test(p[2]) && BLOB.test(p[3])) {
      const f = this.one('SELECT size FROM blobs WHERE room=? AND id=?', p[2], p[3]);
      if (!f) return end(404);
      if (req.method === 'DELETE') { this.ctx.storage.transactionSync(() => { this.run('DELETE FROM blobs WHERE room=? AND id=?', p[2], p[3]); this.run('DELETE FROM parts WHERE id=?', p[3]); }); return end(200); }
      if (req.method !== 'GET') return end(405);
      const out = new Uint8Array(f.size); let n = 0;
      for (const { d } of this.all('SELECT d FROM parts WHERE id=? ORDER BY n', p[3])) { out.set(new Uint8Array(d), n); n += d.byteLength; }
      return new Response(out, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'private, max-age=31536000, immutable', ...SEC } });
    }
    return end(404);
  }

  // ── temps réel : l'objet s'endort entre deux messages, les lignes restent ouvertes ──
  async ouvrir() {
    const { 0: client, 1: s } = new WebSocketPair();
    this.ctx.acceptWebSocket(s);
    s.serializeAttachment({ room: null, who: null, visible: true, t: Date.now() });
    if (!await this.ctx.storage.getAlarm()) await this.ctx.storage.setAlarm(Date.now() + 60_000);
    return new Response(null, { status: 101, webSocket: client });
  }
  info(s) { return s.deserializeAttachment() || {}; }
  note(s, o) { s.serializeAttachment({ ...this.info(s), ...o }); }
  signe(s) { return Math.max(this.info(s).t || 0, this.ctx.getWebSocketAutoResponseTimestamp(s)?.getTime() || 0); }   // dernier signe de vie
  gens(room, sauf) { return this.ctx.getWebSockets().filter((s) => s !== sauf && s.readyState === 1 && this.info(s).room === room); }
  send(s, m) { try { s.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch {} }
  cast(room, m, sauf) { const t = JSON.stringify(m); for (const s of this.gens(room, sauf)) this.send(s, t); }
  presents(room, sauf) { this.cast(room, { k: 'on', who: [...new Set(this.gens(room, sauf).map((s) => this.info(s).who).filter(Boolean))] }, sauf); }

  webSocketMessage(s, raw) { try { this.hear(s, raw); } catch (e) { console.error('message refusé :', e.message); } }
  webSocketClose(s, code, reason) { this.partir(s); try { s.close(code, reason); } catch { try { s.close(); } catch {} } }
  webSocketError(s) { this.partir(s); }
  partir(s) { const { room } = this.info(s); if (room) { this.note(s, { room: null }); this.presents(room, s); } }
  /** Chaque minute tant que quelqu'un est là : une ligne muette (téléphone éteint, tunnel) est fermée. */
  async alarm() {
    const now = Date.now();
    for (const s of this.ctx.getWebSockets()) if (now - this.signe(s) > 100_000) { this.partir(s); try { s.close(4008); } catch {} }
    if (this.ctx.getWebSockets().some((s) => s.readyState === 1)) await this.ctx.storage.setAlarm(now + 60_000);
  }

  hear(s, raw) {
    const now = Date.now(), t = this.debit.get(s) || { n: 200, t: now };
    t.n = Math.min(200, t.n + (now - t.t) * .08); t.t = now; this.debit.set(s, t);
    if (--t.n < 0 || typeof raw !== 'string' || raw.length > MB) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const { room, who } = this.info(s);
    if (m.k === 'hello') {
      if (room || typeof m.room !== 'string' || !ROOM.test(m.room)) { this.partir(s); return s.close(4000); }
      let r = this.known(m.room);
      if (!r) {
        if (!m.create) return this.send(s, { k: 'none' });
        if (this.one('SELECT count(*) n FROM rooms').n >= this.max) return this.send(s, { k: 'full' });
        this.run('INSERT INTO rooms VALUES(?,0,?)', m.room, now); r = { rev: 0 };
      }
      this.note(s, { room: m.room, who: who2(m.who) });
      const since = Number.isInteger(m.since) && m.since > 0 && m.since <= r.rev ? m.since : 0;
      const list = since ? this.all('SELECT col,id,at,rev,d FROM recs WHERE room=? AND rev>? ORDER BY rev', m.room, since)
        : [...this.all("SELECT col,id,at,rev,d FROM recs WHERE room=? AND col<>'msgs' AND d IS NOT NULL", m.room), ...this.msgs(m.room, Number.MAX_SAFE_INTEGER, HISTORY)];
      this.send(s, { k: 'init', rev: r.rev, full: !since, recs: list.map(pack), now });
      return this.presents(m.room);
    }
    if (!room) return;
    if (m.k === 'who') { this.note(s, { who: who2(m.who) }); this.presents(room); }
    else if (m.k === 'put') {
      const non = () => this.send(s, { k: 'ack', n: m.n, err: 1 });
      if (typeof m.col !== 'string' || typeof m.id !== 'string' || !COL.test(m.col) || !ID.test(m.id) || !(m.d === null || (typeof m.d === 'string' && m.d.length < 700_000))) return non();
      const old = this.one('SELECT at FROM recs WHERE room=? AND col=? AND id=?', room, m.col, m.id);
      if (!old && this.known(room).rev > 300_000 && this.one('SELECT count(*) n FROM recs WHERE room=?', room).n > 300_000) return non();
      const { rev } = this.one('UPDATE rooms SET rev=rev+1 WHERE room=? RETURNING rev', room), at = old?.at || now;
      this.run('INSERT OR REPLACE INTO recs VALUES(?,?,?,?,?,?)', room, m.col, m.id, at, rev, m.d);
      this.cast(room, { k: 'rec', r: [m.col, m.id, at, rev, m.d] }, s);
      this.send(s, { k: 'ack', n: m.n, at, rev });
      this.notify(room, who, m.push);
    }
    else if (m.k === 'live') { if (typeof m.d === 'string' && m.d.length < 60_000) this.cast(room, { k: 'live', d: m.d }, s); this.notify(room, who, m.push); }
    else if (m.k === 'older') this.send(s, { k: 'older', recs: this.msgs(room, +m.before || 0, 200).map(pack) });
    else if (m.k === 'vis') this.note(s, { visible: !!m.v });
    else if (m.k === 'push') {
      try { const u = new URL(m.sub.endpoint); if (u.protocol !== 'https:' || !PUSH_HOSTS.test(u.hostname) || !who) return; this.run('INSERT OR REPLACE INTO push VALUES(?,?,?,?)', m.sub.endpoint, room, who, JSON.stringify({ endpoint: m.sub.endpoint, keys: { p256dh: String(m.sub.keys.p256dh), auth: String(m.sub.keys.auth) } })); } catch {}
    }
    else if (m.k === 'unpush') this.run('DELETE FROM push WHERE endpoint=?', String(m.endpoint));
    else if (m.k === 'ping') this.send(s, { k: 'pong' });
  }
  msgs(room, avant, n) { return this.all("SELECT col,id,at,rev,d FROM recs WHERE room=? AND col='msgs' AND d IS NOT NULL AND at<? ORDER BY at DESC LIMIT ?", room, avant, n); }

  notify(room, who, kind) {
    if (!PUSH_KINDS.has(kind) || !who) return;
    const autre = who === 'a' ? 'b' : 'a', now = Date.now();
    if (this.gens(room).some((s) => { const i = this.info(s); return i.who === autre && i.visible && now - this.signe(s) < 45_000; })) return;
    const vapidDetails = { subject: this.env.PUSH_CONTACT || 'mailto:contact@example.com', publicKey: this.vapid.publicKey, privateKey: this.vapid.privateKey };
    for (const { endpoint, sub } of this.all('SELECT endpoint,sub FROM push WHERE room=? AND who=?', room, autre)) this.ctx.waitUntil((async () => {
      try {
        const d = webpush.generateRequestDetails(JSON.parse(sub), JSON.stringify({ t: kind }), { vapidDetails, TTL: 86400, urgency: 'high' });
        const r = await fetch(d.endpoint, { method: d.method, headers: d.headers, body: d.body });
        if (r.status === 404 || r.status === 410) this.run('DELETE FROM push WHERE endpoint=?', endpoint);
        else if (!r.ok) console.error('notification refusée :', r.status);
      } catch (e) { console.error('notification :', e.message); }
    })());
  }
}

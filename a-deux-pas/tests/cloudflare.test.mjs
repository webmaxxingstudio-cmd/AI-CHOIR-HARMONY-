// La version Cloudflare, dans le vrai moteur de Cloudflare (workerd), sans compte ni réseau.
import test, { before, after } from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process';
import { Miniflare, Response, convertV4MiniflareOptions } from 'miniflare'; import { client } from './client.mjs';
const ici = path.join(import.meta.dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'adp-cf-')), R = 'a'.repeat(32), R2 = 'b'.repeat(32), pause = (ms) => new Promise((k) => setTimeout(k, ms));
before(() => { execFileSync(process.execPath, [path.join(ici, 'node_modules/wrangler/bin/wrangler.js'), 'deploy', '--dry-run', '--outdir', path.join(tmp, 'js')], { cwd: ici, stdio: 'pipe', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } }); });
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
async function lancer({ dir = fs.mkdtempSync(path.join(tmp, 'd-')), dehors, ...vars } = {}) {
  const mf = new Miniflare(convertV4MiniflareOptions({ modules: true, modulesRoot: path.join(tmp, 'js'), scriptPath: path.join(tmp, 'js/serveur.js'), compatibilityDate: '2026-12-01', compatibilityFlags: ['nodejs_compat'], durableObjects: { NOUS: { className: 'Nous', useSQLite: true } }, resourcePersistencePath: dir, bindings: vars, outboundService: dehors || (() => new Response('', { status: 500 })) }));
  return { u: String(await mf.ready).replace(/\/$/, ''), dir, fin: () => mf.dispose() };
}
test('deux personnes, écritures, reprise, suppression, et tout reste après un redémarrage', async () => {
  let x = await lancer(); const dir = x.dir; try {
    const n = client(x.u, { room: R, who: 'b' }); await n.lis('none'); n.w.close();
    const a = client(x.u, { room: R, who: 'a', create: true }); assert.deepEqual((await a.lis('init')).recs, []); await a.lis('on');
    const b = client(x.u, { room: R, who: 'b' }); await b.lis('init'); assert.deepEqual((await b.lis('on')).who.sort(), ['a', 'b']); await a.lis('on');
    a.dis({ k: 'put', n: 1, col: 'msgs', id: 'm1', d: 'CHIFFRE' }); const k = await a.lis('ack'); assert.ok(k.at > 0); assert.deepEqual((await b.lis('rec')).r, ['msgs', 'm1', k.at, k.rev, 'CHIFFRE']);
    a.dis({ k: 'live', d: 'coup' }); assert.equal((await b.lis('live')).d, 'coup'); b.w.close(); assert.deepEqual((await a.lis('on')).who, ['a']);
    a.dis({ k: 'put', n: 2, col: 'msgs', id: 'm2', d: 'DEUX' }); await a.lis('ack'); a.dis({ k: 'put', n: 3, col: 'msgs', id: 'm1', d: null }); await a.lis('ack');
    const b2 = client(x.u, { room: R, who: 'b', since: k.rev }), i = await b2.lis('init'); assert.equal(i.full, false); assert.deepEqual(i.recs.map((r) => [r[1], r[4]]), [['m2', 'DEUX'], ['m1', null]]);
    const o = client(x.u, { room: R2, who: 'a', create: true }); assert.equal((await o.lis('init')).recs.length, 0); a.dis({ k: 'live', d: 'secret' }); await b2.lis('live'); assert.ok(!o.q.some((m) => m.k === 'live'), 'les couples sont séparés');
    b2.dis({ k: 'older', before: Date.now() + 1e6 }); assert.deepEqual((await b2.lis('older')).recs.map((r) => r[1]), ['m2']);
    const cle = (await (await fetch(x.u + '/api/ping')).json()).push; await x.fin(); x = await lancer({ dir });
    const c = client(x.u, { room: R, who: 'a' }); assert.deepEqual((await c.lis('init')).recs.map((r) => r[4]), ['DEUX']); assert.equal((await (await fetch(x.u + '/api/ping')).json()).push, cle, 'même clé de notification');
  } finally { await x.fin(); }
});
test('messages abîmés, autre site et excès', async () => {
  const x = await lancer({ MAX_ROOMS: '1' }); try {
    const a = client(x.u, { room: R, who: 'a', create: true }); await a.lis('init');
    a.w.send('pas du json'); a.w.send('null'); a.w.send('[]'); a.w.send(Buffer.from([1, 2])); a.dis({ k: 'put', n: 7, col: '../x', id: 'y', d: 'z' }); assert.equal((await a.lis('ack')).err, 1); a.dis({ k: 'put', n: 8, col: 'msgs', id: 'y', d: { a: 1 } }); assert.equal((await a.lis('ack')).err, 1);
    a.dis({ k: 'older', before: 'x' }); await a.lis('older'); a.dis({ k: 'push', sub: null }); a.dis({ k: 'push', sub: { endpoint: 'https://127.0.0.1/x', keys: {} } }); a.dis({ k: 'unpush', endpoint: { a: 1 } }); a.dis({ k: 'ping' }); await a.lis('pong');
    const t = client(x.u, { room: [R], who: 'a' }); assert.equal(await new Promise((k) => t.w.on('close', k)), 4000); a.dis({ k: 'put', n: 9, col: ['msgs'], id: {}, d: 'z' }); await a.lis('ack');
    const f = client(x.u, { room: R2, who: 'a', create: true }); await f.lis('full');
    const p = client(x.u, null, { origin: 'https://ailleurs.example' }); assert.equal(await new Promise((k) => p.w.on('unexpected-response', (q, r) => k(r.statusCode))), 403); p.w.terminate();
    assert.equal((await fetch(x.u + '/ws')).status, 426); assert.equal((await fetch(x.u + '/api/autre')).status, 404);
    for (let i = 0; i < 400; i++) a.dis({ k: 'older', before: 0 }); await pause(500); assert.ok(a.q.filter((m) => m.k === 'older').length < 300, 'débit limité');
  } finally { await x.fin(); }
});
test('photos chiffrées : une grande photo revient intacte, suppression, limites', async () => {
  const x = await lancer({ STORAGE_MB: '8' }), blob = (r, id = '', o) => fetch(`${x.u}/api/blob/${r}${id && '/' + id}`, o); try {
    assert.equal((await blob(R, '', { method: 'POST', body: 'x' })).status, 404); const a = client(x.u, { room: R, who: 'a', create: true }); await a.lis('init');
    for (const t of [3, 1048576, 5300001]) { const d = crypto.randomBytes(t), { id } = await (await blob(R, '', { method: 'POST', body: d })).json(), g = await blob(R, id); assert.ok(d.equals(Buffer.from(await g.arrayBuffer())), t + ' octets'); assert.equal(g.headers.get('content-type'), 'application/octet-stream'); assert.equal((await blob(R2, id)).status, 404); if (t > 2e6) { assert.equal((await blob(R, '', { method: 'POST', body: Buffer.alloc(3e6) })).status, 507); assert.equal((await blob(R, id, { method: 'DELETE' })).status, 200); assert.equal((await blob(R, id)).status, 404); assert.equal((await blob(R, '', { method: 'POST', body: Buffer.alloc(3e6) })).status, 200, 'la place est rendue'); } }
    assert.equal((await blob(R, '', { method: 'POST' })).status, 400); assert.equal((await blob(R, '', { method: 'POST', body: Buffer.alloc(17e6) })).status, 413);
  } finally { await x.fin(); }
});
test('notifications : déchiffrables par le téléphone, signées, silencieuses si l’autre regarde', async () => {
  const recu = []; let code = 201; const x = await lancer({ dehors: async (r) => { recu.push({ url: r.url, h: r.headers, b: Buffer.from(await r.arrayBuffer()) }); return new Response('', { status: code }); } }); try {
    const tel = crypto.createECDH('prime256v1'); tel.generateKeys(); const auth = crypto.randomBytes(16), sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: tel.getPublicKey('base64url'), auth: auth.toString('base64url') } };
    const a = client(x.u, { room: R, who: 'a', create: true }); await a.lis('init'); const b = client(x.u, { room: R, who: 'b' }); await b.lis('init'); b.dis({ k: 'push', sub }); b.dis({ k: 'live', d: 'z' }); await a.lis('live');
    a.dis({ k: 'put', n: 1, col: 'msgs', id: 'm1', d: 'X', push: 'message' }); await a.lis('ack'); await pause(300); assert.equal(recu.length, 0, 'il regarde déjà');
    b.dis({ k: 'vis', v: false }); b.dis({ k: 'live', d: 'z' }); await a.lis('live'); a.dis({ k: 'put', n: 2, col: 'msgs', id: 'm2', d: 'X', push: 'message' }); await a.lis('ack'); for (let i = 0; i < 30 && !recu.length; i++) await pause(100); assert.equal(recu.length, 1); const { url, h, b: c } = recu[0]; assert.equal(url, sub.endpoint); assert.equal(h.get('content-encoding'), 'aes128gcm'); assert.equal(h.get('ttl'), '86400');
    // ce que fait un téléphone : RFC 8291
    const sel = c.subarray(0, 16), n = c[20], leur = c.subarray(21, 21 + n), hk = (ikm, s, info, l) => Buffer.from(crypto.hkdfSync('sha256', ikm, s, info, l)), ikm = hk(tel.computeSecret(leur), auth, Buffer.concat([Buffer.from('WebPush: info\0'), tel.getPublicKey(), leur]), 32), d = crypto.createDecipheriv('aes-128-gcm', hk(ikm, sel, 'Content-Encoding: aes128gcm\0', 16), hk(ikm, sel, 'Content-Encoding: nonce\0', 12)), corps = c.subarray(21 + n); d.setAuthTag(corps.subarray(-16)); const clair = Buffer.concat([d.update(corps.subarray(0, -16)), d.final()]); assert.equal(clair.toString().replace(/\x02\0*$/, ''), '{"t":"message"}');
    const [, jwt, cle] = /t=([^,]+), ?k=(.+)/.exec(h.get('authorization')), pub = Buffer.from(cle, 'base64url'), [e, p, s] = jwt.split('.'); assert.equal(cle, (await (await fetch(x.u + '/api/ping')).json()).push); assert.ok(crypto.verify('sha256', Buffer.from(e + '.' + p), { key: crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') } }), dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')), 'signature'); assert.equal(JSON.parse(Buffer.from(p, 'base64url')).aud, 'https://fcm.googleapis.com');
    b.w.close(); code = 410; a.dis({ k: 'live', d: 'z', push: 'bisou' }); for (let i = 0; i < 30 && recu.length < 2; i++) await pause(100); assert.equal(recu.length, 2); await pause(200); a.dis({ k: 'live', d: 'z', push: 'bisou' }); await pause(400); assert.equal(recu.length, 2, 'abonnement périmé oublié');
  } finally { await x.fin(); }
});

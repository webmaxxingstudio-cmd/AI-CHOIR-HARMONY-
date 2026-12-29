import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import { WebSocket } from 'ws';
import { createServer } from '../server.js';
const R = 'a'.repeat(32), R2 = 'b'.repeat(32);
async function lancer(o = {}) { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'adp-test-')), s = createServer({ dataDir: dir, ...o }); await new Promise((k) => s.listen(0, k)); return { s, dir, u: `http://localhost:${s.address().port}`, fin: async () => { await s.stop(); fs.rmSync(dir, { recursive: true, force: true }); } }; }
function client(u, hello, opt) {
  const w = new WebSocket(u.replace('http', 'ws') + '/ws', opt), q = [], att = []; w.on('message', (d) => { const m = JSON.parse(d), i = att.findIndex((a) => a.f(m)); if (i >= 0) att.splice(i, 1)[0].ok(m); else q.push(m); }); w.on('error', () => {});
  const c = { w, q, dis: (m) => w.send(JSON.stringify(m)), lis: (k) => { const f = (m) => m.k === k, i = q.findIndex(f); return i >= 0 ? Promise.resolve(q.splice(i, 1)[0]) : new Promise((ok, non) => { att.push({ f, ok }); setTimeout(() => non(new Error('rien reçu : ' + k)), 3000).unref(); }); } };
  w.on('open', () => hello && c.dis({ k: 'hello', ...hello })); return c;
}
test('deux personnes, écritures, reprise et suppression', async () => {
  const x = await lancer(); try {
    const n = client(x.u, { room: R, who: 'b' }); await n.lis('none'); n.w.close();
    const a = client(x.u, { room: R, who: 'a', create: true }); assert.deepEqual((await a.lis('init')).recs, []);
    const b = client(x.u, { room: R, who: 'b' }); await b.lis('init'); assert.deepEqual((await b.lis('on')).who.sort(), ['a', 'b']);
    a.dis({ k: 'put', n: 1, col: 'msgs', id: 'm1', d: 'CHIFFRE' }); const k = await a.lis('ack'); assert.ok(k.at > 0); assert.deepEqual((await b.lis('rec')).r, ['msgs', 'm1', k.at, k.rev, 'CHIFFRE']);
    a.dis({ k: 'live', d: 'coup' }); assert.equal((await b.lis('live')).d, 'coup'); b.w.close();
    a.dis({ k: 'put', n: 2, col: 'msgs', id: 'm2', d: 'DEUX' }); await a.lis('ack'); a.dis({ k: 'put', n: 3, col: 'msgs', id: 'm1', d: null }); await a.lis('ack');
    const b2 = client(x.u, { room: R, who: 'b', since: k.rev }), i = await b2.lis('init'); assert.equal(i.full, false); assert.deepEqual(i.recs.map((r) => [r[1], r[4]]), [['m2', 'DEUX'], ['m1', null]]);
    const o = client(x.u, { room: R2, who: 'a', create: true }); assert.equal((await o.lis('init')).recs.length, 0); a.dis({ k: 'live', d: 'secret' }); await b2.lis('live'); assert.ok(!o.q.some((m) => m.k === 'live'), 'les couples sont séparés');
  } finally { await x.fin(); }
});
test('messages abîmés, autre site et excès', async () => {
  const x = await lancer({ maxRooms: 1 }); try {
    const a = client(x.u, { room: R, who: 'a', create: true }); await a.lis('init');
    a.w.send('pas du json'); a.w.send('null'); a.w.send('[]'); a.dis({ k: 'put', n: 7, col: '../x', id: 'y', d: 'z' }); assert.equal((await a.lis('ack')).err, 1); a.dis({ k: 'put', n: 8, col: 'msgs', id: 'y', d: { a: 1 } }); assert.equal((await a.lis('ack')).err, 1);
    a.dis({ k: 'older', before: 'x' }); await a.lis('older'); a.dis({ k: 'push', sub: null }); a.dis({ k: 'push', sub: { endpoint: 'https://127.0.0.1/x', keys: {} } }); a.dis({ k: 'unpush', endpoint: { a: 1 } }); a.dis({ k: 'ping' }); await a.lis('pong');
    const t = client(x.u, { room: [R], who: 'a' }); assert.equal(await new Promise((k) => t.w.on('close', k)), 4000); a.dis({ k: 'put', n: 9, col: ['msgs'], id: {}, d: 'z' }); await a.lis('ack');
    const f = client(x.u, { room: R2, who: 'a', create: true }); await f.lis('full');
    const p = client(x.u, { room: R, who: 'a' }, { origin: 'https://ailleurs.example' }); assert.equal(await new Promise((k) => p.w.on('close', k)), 4003);
    for (let i = 0; i < 400; i++) a.dis({ k: 'ping' }); await new Promise((k) => setTimeout(k, 300)); assert.ok(a.q.length < 260, 'débit limité');
  } finally { await x.fin(); }
});
test('photos chiffrées : envoi, lecture, suppression, limites', async () => {
  const x = await lancer({ roomMb: 1 }); try {
    assert.equal((await fetch(`${x.u}/api/blob/${R}`, { method: 'POST', body: 'x' })).status, 404);
    const a = client(x.u, { room: R, who: 'a', create: true }); await a.lis('init');
    const { id } = await (await fetch(`${x.u}/api/blob/${R}`, { method: 'POST', body: Buffer.from([1, 2, 3]) })).json(), g = await fetch(`${x.u}/api/blob/${R}/${id}`);
    assert.deepEqual([...new Uint8Array(await g.arrayBuffer())], [1, 2, 3]); assert.equal(g.headers.get('content-type'), 'application/octet-stream'); assert.equal((await fetch(`${x.u}/api/blob/${R2}/${id}`)).status, 404);
    assert.equal((await fetch(`${x.u}/api/blob/${R}`, { method: 'POST', body: Buffer.alloc(1100000) })).status, 507); assert.equal((await fetch(`${x.u}/api/blob/${R}`, { method: 'POST' })).status, 400);
    await fetch(`${x.u}/api/blob/${R}/${id}`, { method: 'DELETE' }); assert.equal((await fetch(`${x.u}/api/blob/${R}/${id}`)).status, 404);
  } finally { await x.fin(); }
});
test('fichiers : rien ne sort du dossier public', async () => {
  const x = await lancer(); const brut = (p) => new Promise((k) => http.get({ port: x.s.address().port, path: p }, (r) => { r.resume(); k(r.statusCode); })); try {
    const r = await fetch(x.u); assert.equal(r.status, 200); assert.match(await r.text(), /À deux pas/); assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    for (const p of ['/../server.js', '/..%2fserver.js', '/%2e%2e/package.json', '/js/../../server.js', '/%00.js', '/%E0%A4%A.js']) assert.ok([400, 404].includes(await brut(p)), p);
    const e = r.headers.get('etag'); assert.equal((await fetch(x.u, { headers: { 'if-none-match': e } })).status, 304);
    const man = await (await fetch(x.u + '/manifest.webmanifest')).json(); for (const i of man.icons) assert.equal((await fetch(`${x.u}/${i.src}`)).status, 200, i.src);
  } finally { await x.fin(); }
});

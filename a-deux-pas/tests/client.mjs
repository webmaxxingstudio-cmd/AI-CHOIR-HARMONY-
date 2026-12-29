// Un téléphone simulé pour parler aux deux serveurs.
import { WebSocket } from 'ws';
export function client(u, hello, opt) {
  const w = new WebSocket(u.replace('http', 'ws') + '/ws', opt), q = [], att = []; w.on('message', (d) => { const m = JSON.parse(d), i = att.findIndex((a) => a.f(m)); if (i >= 0) att.splice(i, 1)[0].ok(m); else q.push(m); }); w.on('error', () => {});
  const c = { w, q, dis: (m) => w.send(JSON.stringify(m)), lis: (k) => { const f = (m) => m.k === k, i = q.findIndex(f); return i >= 0 ? Promise.resolve(q.splice(i, 1)[0]) : new Promise((ok, non) => { att.push({ f, ok }); setTimeout(() => non(new Error('rien reçu : ' + k)), 3000).unref(); }); } };
  w.on('open', () => hello && c.dis({ k: 'hello', ...hello })); return c;
}

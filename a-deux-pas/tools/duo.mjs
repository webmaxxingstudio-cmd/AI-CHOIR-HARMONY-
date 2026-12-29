// Outils de contrôle : deux navigateurs, un couple, un vrai serveur.
import { createRequire } from 'module'; import fs from 'fs'; import os from 'os'; import path from 'path';
import { createServer } from '../server.js';
const { chromium, devices } = createRequire('/')('playwright');
export const OUT = process.env.OUT || '/tmp/s';
export async function duo({ a = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, b = { viewport: { width: +process.env.BW || 1280, height: +process.env.BH || 800 } }, dir } = {}) {
  dir ||= fs.mkdtempSync(path.join(os.tmpdir(), 'adp-'));
  // ADP_URL : contrôler un serveur déjà lancé, par exemple « npm run dev » (version Cloudflare)
  let url = process.env.ADP_URL, srv = { stop() {} }; if (!url) { srv = createServer({ dataDir: dir }); await new Promise((ok) => srv.listen(0, ok)); url = `http://localhost:${srv.address().port}/`; }
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }), errs = [];
  const open = async (n, o) => { const x = await br.newContext({ locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', ...o }), p = await x.newPage(); p.n = n; p.setDefaultTimeout(20000); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (!/GPU stall|GL Driver|Automatic fallback|registration blocked/.test(t)) errs.push(`${n}: ${t} ${m.location().url || ''}`); } }); p.on('pageerror', (e) => errs.push(`${n}: ${e.stack}`)); return p; };
  const A = await open('A', a), B = await open('B', b); const shot = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
  const end = async () => { await br.close(); await srv.stop(); if (errs.length) console.log('ERREURS\n' + [...new Set(errs)].join('\n')); else console.log('aucune erreur dans la console'); };
  return { A, B, url, srv, br, errs, shot, end, open, dir };
}
export async function profil(p, nom, ville, anniv) { await p.fill('#p-nom', nom); await p.fill('#p-ville', ville); await p.locator('[role=option]').first().click(); if (anniv) await p.fill('#p-anniv', anniv); await p.click('[data-ok]'); }
export async function couple(d, s) {
  const { A, B, url, shot } = d; await A.goto(url); await A.click('[data-new]'); await A.waitForSelector('#p-nom'); if (s) { await A.waitForTimeout(900); await shot(A, '01-profil'); } await profil(A, 'Léa', 'Lyon', '1999-01-14');
  await A.waitForSelector('#d-depuis'); await A.fill('#d-depuis', '2024-02-14'); await A.fill('#d-vu', '2026-12-01'); const t = new Date(Date.now() + 23 * 864e5); await A.fill('#d-meet', t.toISOString().slice(0, 16)); if (s) await shot(A, '02-dates'); await A.click('[data-ok]'); await A.waitForSelector('.code'); const code = (await A.textContent('.code')).trim(); if (s) await shot(A, '03-invite'); await A.click('[data-ok]'); await A.waitForSelector('#v-accueil.on');
  await B.goto(url + '#rejoindre-' + code.replace(/-/g, '')); await B.waitForSelector('#p-nom'); await profil(B, 'Sam', 'Montréal', '1998-06-02'); await B.waitForSelector('#v-accueil.on'); await A.waitForFunction(() => app.store.partnerOnline && app.partner); return code;
}

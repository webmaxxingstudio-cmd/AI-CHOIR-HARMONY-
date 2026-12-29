// node tools/shot.mjs mode... : captures de contrôle des modèles
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire('/')('playwright');
const pub = new URL('../public', import.meta.url).pathname, out = process.env.OUT || '/tmp';
const T = { js: 'text/javascript', html: 'text/html' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; const f = u === '/p2' ? new URL('preview2.html', import.meta.url).pathname : u === '/p' ? new URL('preview.html', import.meta.url).pathname : path.join(pub, u); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(process.argv.slice(2).map(async (m) => { const p = await b.newPage({ viewport: m.includes('-') ? { width: 430, height: 520 } : { width: 1300, height: 760 } }); p.on('console', (e) => e.type() !== 'log' && console.log(m, e.text())); p.on('pageerror', (e) => console.log(m, e.message)); await p.goto(`http://localhost:${srv.address().port}/${m.includes('-') ? 'p2' : 'p'}#${m}`); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 40000 }).catch(() => console.log(m, 'timeout')); await p.screenshot({ path: `${out}/${m}.png` }); }));
await b.close(); srv.close();

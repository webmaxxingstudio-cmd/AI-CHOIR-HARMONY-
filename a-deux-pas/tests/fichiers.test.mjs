// Ce qui est mis en ligne vient de git : rien de ce que l'application charge ne doit manquer.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const pub = path.join(import.meta.dirname, '../public'), tous = fs.readdirSync(pub, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name));
test('chaque import de l’application mène à un fichier', () => {
  for (const f of tous.filter((f) => f.endsWith('.js') && !f.includes('/vendor/'))) for (const [, i] of fs.readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)) assert.ok(fs.existsSync(path.join(path.dirname(f), i)), `${path.relative(pub, f)} → ${i}`);
});
test('aucun fichier de l’application n’est écarté par .gitignore', (t) => {
  let vus; try { vus = new Set(execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z', '.'], { cwd: pub, stdio: 'pipe' }).toString().split('\0')); } catch { return t.skip('hors de git'); }
  assert.deepEqual(tous.map((f) => path.relative(pub, f)).filter((f) => !vus.has(f)), []);
});
test('rien qui bloque les téléphones d’avant 2023', () => {
  for (const f of tous.filter((f) => f.endsWith('.js') && !f.includes('/vendor/'))) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /from\s*['"][^.'"/]/, path.relative(pub, f) + ' : import sans chemin');
  const css = fs.readFileSync(path.join(pub, 'css/app.css'), 'utf8').replace('@supports(height:1dvh){:root{--vh:1dvh}}', ''), html = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
  assert.doesNotMatch(css, /light-dark\(|:has\(|\d[ds]vh|color-mix\(|@container/); assert.doesNotMatch(html, /importmap/); assert.match(html, /adpPanne/);
  assert.match(css, /#v-accueil\{overflow-y:auto/);                              // l'accueil doit défiler au doigt
});

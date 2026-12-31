// node render.mjs <idee> <ziel.png> [groesse] [json-optionen]   – rendert roh (transparent, quadratisch)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const dir = path.dirname(new URL(import.meta.url).pathname);
const typ = { '.png': 'image/png', '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
const srv = http.createServer((q, a) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(dir) || !fs.existsSync(f)) { a.writeHead(404); return a.end(); }
  a.writeHead(200, { 'content-type': typ[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a); }).listen(0);
const [, , ideen = 'a', ziel = 'roh', n = '2048', opt = '{}'] = process.argv;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const s = await b.newPage(); s.on('console', m => console.log('[seite]', m.text())); s.on('pageerror', e => console.log('[fehler]', e.message));
await s.goto(`http://localhost:${srv.address().port}/render.html`); await s.waitForFunction('window.bereit');
for (const i of ideen.split(',')) { const u = await s.evaluate(([i, n, o]) => window.rendern(i, n, o), [i, +n, JSON.parse(opt)]);
  const z = ziel.replace('%', i); fs.writeFileSync(z, Buffer.from(u.split(',')[1], 'base64')); console.log('ok', z); }
await b.close(); srv.close();

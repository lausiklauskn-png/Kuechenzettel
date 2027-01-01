// Probe Notizblatt und Portemonnaie: Import (PDF, Bild), Gerade ziehen, Text lesen, Markieren, Speichern als; Bon.
const EV = new URL('..', import.meta.url).pathname.replace(/\/$/, ''), ERK = process.env.ERKUNDEN || `${EV}/_roh/erkunden`;   // EV: docs/erklaervideo · ERK: Arbeitsordner (nicht im Depot)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
const { chromium } = createRequire(import.meta.url)('playwright');
const HIER = `${ERK}`;
const APP = `${EV}/_roh/www`;
const ZIEL = path.join(HIER, 'bilder4'); fs.rmSync(ZIEL, { recursive: true, force: true }); fs.mkdirSync(ZIEL, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.wasm': 'application/wasm', '.gz': 'application/gzip', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(APP, p); fs.readFile(f, (e, d) => { if (e) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(d); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const basis = `http://127.0.0.1:${srv.address().port}/`;
const browser = await chromium.launch({ args: ['--no-sandbox'] });
// Ein schnelles PDF zum Probieren (zwei Seiten)
{ const c = await browser.newContext(); const q = await c.newPage(); await q.setContent('<html><body style="font:28px sans-serif;padding:40px"><h1>Mustermarkt</h1><p>Angebote der Woche, gültig bis Samstag.</p><p>Äpfel 1 kg 1,79 €</p><p>Butter 250 g 1,69 €</p><div style="page-break-before:always"></div><h1>Seite 2</h1><p>Landbrot 750 g 1,89 €</p></body></html>'); fs.writeFileSync(path.join(HIER, 'probe.pdf'), await q.pdf({ format: 'A4' })); await c.close(); }
const ctx = await browser.newContext({ viewport: { width: 1024, height: 640 }, locale: 'de-DE', timezoneId: 'Europe/Berlin', deviceScaleFactor: 1 });
let fremd = []; await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith(basis) || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); fremd.push(u); return r.abort(); });
await ctx.addInitScript(fs.readFileSync(`${EV}/huelle.js`, 'utf8'));
const p = await ctx.newPage();
p.on('pageerror', e => console.log('FEHLER', e.message));
p.on('console', m => (m.type() === 'error' || m.type() === 'warning') && !/ERR_FAILED|Failed to load/.test(m.text()) && console.log('Konsole:', m.text().slice(0, 300)));
await p.goto(basis); await p.waitForFunction(() => window.__nb);
let nr = 0; const bild = async name => { await p.waitForTimeout(500); await p.screenshot({ path: `${ZIEL}/${String(++nr).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 78 }); };
const knoepfe = async (sel = '#main', n = 60) => console.log((await p.evaluate(([s, n]) => [...document.querySelectorAll(s + ' button, ' + s + ' [data-a], ' + s + ' input, ' + s + ' textarea, ' + s + ' select')].filter(e => e.getClientRects().length).slice(0, n).map(e => { const r = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : ''} ${[...e.attributes].filter(a => /^(data-|aria-label|type|placeholder)/.test(a.name) && a.value.length < 60).map(a => a.name + '=' + a.value).join(' ')} „${(e.textContent || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 34)}“ @${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; }).join('\n'), [sel, n])));
const zeit = async (name, f) => { const t = Date.now(); await f(); console.log(`  [${name}: ${((Date.now() - t) / 1000).toFixed(1)} s]`); };
await p.evaluate(() => __nb.buehne.geh('blatt'));
await p.click('[data-a=blneu]'); await p.keyboard.type('Wocheneinkauf planen'); await bild('blatt-neu');
console.log('--- Leiste Blatt'); await knoepfe('#sg');
// PDF importieren
await zeit('PDF-Import', async () => { await p.setInputFiles('#blattdatei', path.join(HIER, 'probe.pdf')); await p.waitForTimeout(2500); });
await bild('nach-pdf'); console.log('Blätter:', await p.evaluate(() => __nb.Z.blaetter.filter(b => !b.weg).map(b => b.st.map(s => s.a + ':' + (s.t || s.bild || '').slice(0, 30)).join(' | '))));
console.log('Fenster:', await p.evaluate(() => document.querySelector('.fenster')?.innerText.replace(/\s+/g, ' ').slice(0, 400)));
await knoepfe('.fenster');

// Markieren auf der PDF-Seite
await p.click('#sg [data-a=markieren]'); await p.waitForTimeout(1500); await bild('markieren-an');
console.log('--- Leiste Markieren'); await knoepfe('#sg');
console.log('S.mk', JSON.stringify(await p.evaluate(() => __nb.S.mk)));
const zug = async (x1, y1, x2, y2, n = 14) => { await p.mouse.move(x1, y1); await p.mouse.down(); for (let i = 1; i <= n; i++) { await p.mouse.move(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n); await p.waitForTimeout(20); } await p.mouse.up(); await p.waitForTimeout(400); };
await zug(396, 370, 575, 370); await bild('marker-gezogen');
console.log('mk:', JSON.stringify(await p.evaluate(() => (__nb.Z.blaetter.find(b => b.mk?.length) || {}).mk)).slice(0, 600));
await browser.close(); srv.close(); console.log('fremde Adressen:', [...new Set(fremd)].slice(0, 10));

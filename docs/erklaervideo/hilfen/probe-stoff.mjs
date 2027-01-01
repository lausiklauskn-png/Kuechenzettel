// Probe mit den erfundenen Beispielen: Rezept-Foto (gerade ziehen, Text lesen), Bon (lesen, abhaken), Prospekt-PDF (Import, Markieren), Speichern als.
const EV = new URL('..', import.meta.url).pathname.replace(/\/$/, ''), ERK = process.env.ERKUNDEN || `${EV}/_roh/erkunden`;   // EV: docs/erklaervideo · ERK: Arbeitsordner (nicht im Depot)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
const { chromium } = createRequire(import.meta.url)('playwright');
const HIER = `${ERK}`;
const APP = `${EV}/_roh/www`, BSP = `${EV}/_roh/beispiel`;
const ZIEL = path.join(HIER, 'bilder5'); fs.rmSync(ZIEL, { recursive: true, force: true }); fs.mkdirSync(ZIEL, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.wasm': 'application/wasm', '.gz': 'application/gzip', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(APP, p); fs.readFile(f, (e, d) => { if (e) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(d); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const basis = `http://127.0.0.1:${srv.address().port}/`;
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1024, height: 640 }, locale: 'de-DE', timezoneId: 'Europe/Berlin', deviceScaleFactor: 1 });
let fremd = []; await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith(basis) || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); fremd.push(u); return r.abort(); });
await ctx.addInitScript(fs.readFileSync(`${EV}/huelle.js`, 'utf8'));
const p = await ctx.newPage();
p.on('pageerror', e => console.log('FEHLER', e.message));
p.on('console', m => (m.type() === 'error' || m.type() === 'warning') && !/ERR_FAILED|Failed to load/.test(m.text()) && console.log('Konsole:', m.text().slice(0, 300)));
await p.goto(basis); await p.waitForFunction(() => window.__nb);
let nr = 0; const bild = async name => { await p.waitForTimeout(500); await p.screenshot({ path: `${ZIEL}/${String(++nr).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 80 }); };
const zeit = async (name, f) => { const t = Date.now(); await f(); console.log(`  [${name}: ${((Date.now() - t) / 1000).toFixed(1)} s]`); };
const fenster = () => p.evaluate(() => document.querySelector('.fenster')?.innerText.replace(/\s+/g, ' ').slice(0, 700));
// Einkaufszettel wie im Film: Mustermarkt mit Mandarinen, Landbrot, Butter
await p.evaluate(async () => { const { einkaufSatz } = await import('./app/einkauf.mjs'); einkaufSatz('Einkaufszettel bei Mustermarkt: zwei Netze Mandarinen, ein Landbrot, Butter und Kaffee'); einkaufSatz('Einkaufszettel bei Supermarkt: Nudeln'); });
// 1 · Rezept-Foto aufs Blatt
await p.evaluate(() => __nb.buehne.geh('blatt')); await p.click('[data-a=blneu]');
await zeit('Foto → Fenster', async () => { await p.setInputFiles('#blattfoto', path.join(BSP, 'rezept-foto.jpg')); await p.waitForSelector('[data-a=fotoauf]', { timeout: 60000 }); });
await bild('foto-gerade'); console.log('Fenster:', await fenster());
await zeit('Text lesen', async () => { await p.click('[data-a=fotolesen]'); await p.waitForSelector('#fototext', { timeout: 120000 }); });
await bild('foto-gelesen'); console.log('Gelesen:', JSON.stringify(await p.evaluate(() => document.querySelector('#fototext').value)));
await p.click('[data-a=fotoauf]'); await p.waitForTimeout(1200); await bild('foto-auf-blatt');
console.log('Blatt:', JSON.stringify(await p.evaluate(() => __nb.Z.blaetter.filter(b => !b.weg).map(b => b.st.map(s => ({ a: s.a, t: (s.t || '').slice(0, 20), text: (s.text || '').slice(0, 30), worte: s.worte?.length }))))));
// 2 · Prospekt als PDF
await zeit('PDF-Import', async () => { await p.setInputFiles('#blattdatei', path.join(BSP, 'prospekt.pdf')); await p.waitForFunction(() => __nb.Z.blaetter.filter(b => !b.weg).length >= 3, null, { timeout: 60000 }); await p.waitForTimeout(800); });
await bild('prospekt-auf-blatt');
console.log('Blätter:', await p.evaluate(() => __nb.Z.blaetter.filter(b => !b.weg).map(b => b.st.map(s => s.a + (s.worte ? '(' + s.worte.length + ' Wörter)' : '')).join(','))));
await p.click('#sg [data-a=markieren]'); await p.waitForTimeout(1200);
const wort = async (re) => p.evaluate((q) => { const b = __nb.Z.blaetter.find(x => x.id === document.querySelector('#papier').dataset.id), s = b.st.find(x => x.worte), r = new RegExp(q), w = s.worte.find(w => r.test(w.t || w.text || w[0] || '')), pr = document.querySelector('#papier [data-st="' + s.id + '"] img').getBoundingClientRect(); return { w, pr: { x: pr.x, y: pr.y, w: pr.width, h: pr.height }, bsp: s.worte.slice(0, 3) }; }, re.source);
console.log('Wort:', JSON.stringify(await wort(/Mandarinen|Äpfel/)));
await bild('markieren-bereit');

// 3 · Bon
await p.keyboard.press('Escape'); await p.evaluate(() => __nb.buehne.geh('geld'));
await zeit('Bon → Fenster', async () => { await p.setInputFiles('#bonfoto', path.join(BSP, 'bon-foto.jpg')); await p.waitForSelector('[data-a=fotoauf]', { timeout: 60000 }); });
await bild('bon-gerade'); console.log('Fenster:', await fenster());
await zeit('Bon lesen', async () => { await p.click('[data-a=fotoauf]'); await p.waitForSelector('[data-form=geld]', { timeout: 120000 }); });
await bild('bon-formular'); console.log('Fenster:', await fenster());
console.log('Felder:', JSON.stringify(await p.evaluate(() => { const f = document.querySelector('[data-form=geld]'); return { t: f.t.value, c: f.c.value, am: f.am.value, fach: f.fach.value, haken: [...f.querySelectorAll('[data-bon]')].map(h => h.parentElement.textContent.trim() + (h.checked ? ' ✓' : ' ?')) }; })));
await p.click('[data-form=geld] .bonartikel summary').catch(() => {}); await bild('bon-artikel');
await p.click('[data-form=geld] button.knopf'); await p.waitForTimeout(800); await bild('bon-gebucht');
console.log('Toast:', await p.evaluate(() => document.querySelector('.toast, #toast')?.innerText));
await p.evaluate(() => __nb.buehne.geh('einkauf')); await bild('einkauf-nach-bon');
// 4 · Rechner
await p.evaluate(() => __nb.buehne.geh('rechner')); for (const k of ['1', '5', ',', '8', '3', '+', '4', ',', '2', '0', '=']) await p.click(`[data-a=rtaste][data-k="${k}"]`); await bild('rechner');
await p.click('[data-a=rbuchen]'); await bild('rechner-buchen'); console.log('Fenster:', await fenster()); await p.keyboard.press('Escape');
await p.click('[data-a=rzettel]'); await p.waitForTimeout(500); await bild('rechner-zettel'); console.log('Fenster/Toast:', await fenster(), '|', await p.evaluate(() => document.querySelector('.toast, #toast')?.innerText));
// 5 · Tresor und Sicherung
await p.keyboard.press('Escape'); await p.evaluate(() => __nb.buehne.geh('tresor')); await bild('tresor'); console.log('Tresor:', await p.evaluate(() => document.querySelector('#main').innerText.replace(/\s+/g, ' ').slice(0, 900)));
await browser.close(); srv.close(); console.log('fremde Adressen:', [...new Set(fremd)].slice(0, 10));

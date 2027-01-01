// Probe: was liest die App auf dem Bon-Foto? (Text der Erkennung und Auswertung)
const EV = new URL('..', import.meta.url).pathname.replace(/\/$/, ''), ERK = process.env.ERKUNDEN || `${EV}/_roh/erkunden`;   // EV: docs/erklaervideo · ERK: Arbeitsordner (nicht im Depot)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
const { chromium } = createRequire(import.meta.url)('playwright');
fs.mkdirSync(ERK, { recursive: true });
const HIER = `${ERK}`;
const APP = `${EV}/_roh/www`, BSP = process.env.BSP || `${EV}/_roh/beispiel`;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.wasm': 'application/wasm', '.gz': 'application/gzip', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; let f = path.join(APP, p); if (p.startsWith('/bsp/')) f = path.join(BSP, p.slice(5)); fs.readFile(f, (e, d) => { if (e) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(d); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const basis = `http://127.0.0.1:${srv.address().port}/`;
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1024, height: 640 }, locale: 'de-DE', timezoneId: 'Europe/Berlin' });
const p = await ctx.newPage(); p.on('pageerror', e => console.log('FEHLER', e.message));
await p.goto(basis); await p.waitForFunction(() => window.__nb);
for (const datei of (process.argv[2] || 'bon-foto.jpg').split(',')) {
  const r = await p.evaluate(async (datei) => {
    const M = await import('./app/scan.mjs'), { bonAuswerten } = await import('./kern/haushalt/bon.mjs'), { artikelLesen } = await import('./kern/haushalt/artikel.mjs');
    const blob = await (await fetch('/bsp/' + datei)).blob(), c = await M.lesen(blob), g = await M.blattFinden(c), aus = await M.geradeZiehen(c, g.ecken, 'dokument'), text = await M.textLesen(aus);
    const worte = []; const text2 = await M.textLesen(aus, worte); const url = aus.toDataURL('image/jpeg', 0.85); const b = bonAuswerten(text, '2027-01-04'); return { url, worte: worte.length, ecken: g.ecken,  gefunden: { sicher: g.sicher, quelle: g.quelle }, gross: [c.width, c.height, aus.width, aus.height], text, b, artikel: artikelLesen(text, b.cent) };
  }, datei);
  fs.writeFileSync(path.join(HIER, 'gerade-' + datei), Buffer.from(r.url.split(',')[1], 'base64')); console.log('Ecken', JSON.stringify(r.ecken), 'Wörter', r.worte); console.log('=== ' + datei, JSON.stringify(r.gefunden), r.gross.join('×')); console.log(r.text); console.log(JSON.stringify(r.b)); console.log(JSON.stringify(r.artikel));
}
await browser.close(); srv.close();

// Probe: Blöcke und Sicherheit der Texterkennung auf dem gerade gezogenen Bon
const EV = new URL('..', import.meta.url).pathname.replace(/\/$/, ''), ERK = process.env.ERKUNDEN || `${EV}/_roh/erkunden`;   // EV: docs/erklaervideo · ERK: Arbeitsordner (nicht im Depot)
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
const { chromium } = createRequire(import.meta.url)('playwright');
fs.mkdirSync(ERK, { recursive: true });
const HIER = `${ERK}`, APP = `${EV}/_roh/www`, BSP = process.env.BSP || `${EV}/_roh/beispiel`;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp', '.wasm': 'application/wasm', '.gz': 'application/gzip', '.ttf': 'font/ttf' };
const srv = http.createServer((q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; let f = path.join(APP, p); if (p.startsWith('/bsp/')) f = path.join(BSP, p.slice(5)); fs.readFile(f, (e, d) => { if (e) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(d); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const basis = `http://127.0.0.1:${srv.address().port}/`;
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const p = await (await browser.newContext({ viewport: { width: 1024, height: 640 }, locale: 'de-DE' })).newPage(); p.on('pageerror', e => console.log('FEHLER', e.message));
await p.goto(basis); await p.waitForFunction(() => window.__nb);
const r = await p.evaluate(async (datei) => {
  const M = await import('./app/scan.mjs'); const blob = await (await fetch('/bsp/' + datei)).blob(), c = await M.lesen(blob), g = await M.blattFinden(c), aus = await M.geradeZiehen(c, g.ecken, 'dokument');
  await M.textLesen(aus);   // lädt Tesseract wie die App
  const V = new URL('./vendor/', location.href).href; const w = await window.Tesseract.createWorker('deu', 1, { workerPath: V + 'tesseract/worker.min.js', corePath: V + 'tesseract/', langPath: V + 'tesseract/lang', gzip: false, cacheMethod: 'none' });
  const kurz = Math.min(aus.width, aus.height); let q = aus; if (kurz < 1000) { const f = Math.min(2.5, 1200 / kurz); q = M.leinwand(aus.width * f, aus.height * f); const x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(aus, 0, 0, q.width, q.height); }
  const e = await w.recognize(q, {}, { blocks: true, text: true }); await w.terminate();
  return { gross: [q.width, q.height], text: e.data.text, bloecke: (e.data.blocks || []).map(b => ({ c: Math.round(b.confidence), bbox: b.bbox, zeilen: (b.paragraphs || []).flatMap(pp => (pp.lines || []).map(l => [Math.round(l.confidence), l.text.trim()])) })) };
}, process.argv[2] || 'bon-foto.jpg');
console.log(r.gross, '\n' + r.text); for (const b of r.bloecke) console.log('Block', b.c, JSON.stringify(b.bbox), JSON.stringify(b.zeilen));
await browser.close(); srv.close();

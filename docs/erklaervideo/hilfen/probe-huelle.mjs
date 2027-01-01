// Probe: läuft die echte App in der gestellten Android-Hülle? Was antwortet sie auf gesprochene Sätze?
const EV = new URL('..', import.meta.url).pathname.replace(/\/$/, ''), ERK = process.env.ERKUNDEN || `${EV}/_roh/erkunden`;   // EV: docs/erklaervideo · ERK: Arbeitsordner (nicht im Depot)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
const { chromium } = createRequire(import.meta.url)('playwright');
const HIER = `${ERK}`;
const APP = process.env.APP || `${EV}/_roh/www`;
const ZIEL = path.join(HIER, 'bilder3'); fs.rmSync(ZIEL, { recursive: true, force: true }); fs.mkdirSync(ZIEL, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.wasm': 'application/wasm', '.gz': 'application/gzip', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(APP, p); fs.readFile(f, (e, d) => { if (e) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(d); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const basis = `http://127.0.0.1:${srv.address().port}/`;
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1024, height: 640 }, locale: 'de-DE', timezoneId: 'Europe/Berlin', deviceScaleFactor: 1 });
await ctx.route('**/*', r => r.request().url().startsWith(basis) ? r.continue() : r.abort());
await ctx.addInitScript(fs.readFileSync(`${EV}/huelle.js`, 'utf8'));
await ctx.addInitScript(() => { window.__apps = [{ paket: 'de.beispiel.mustermarkt', name: 'Mustermarkt' }, { paket: 'de.beispiel.post', name: 'Nachrichten' }, { paket: 'de.beispiel.fotos', name: 'Fotos' }]; });
const p = await ctx.newPage();
p.on('pageerror', e => console.log('FEHLER', e.message));
p.on('console', m => (m.type() === 'error' || m.type() === 'warning') && !/ERR_FAILED|Failed to load/.test(m.text()) && console.log('Konsole:', m.text().slice(0, 300)));
await p.goto(basis); await p.waitForFunction(() => window.__nb);
let nr = 0; const bild = async name => { await p.waitForTimeout(400); await p.screenshot({ path: `${ZIEL}/${String(++nr).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 78 }); };
console.log('android:', await p.evaluate(async () => (await import('./app/geraet.mjs')).android()), 'paket-Klasse:', await p.evaluate(() => document.documentElement.className));
await bild('start');
await p.evaluate(() => __nb.buehne.geh('einstellungen')); await bild('einstellungen');
console.log(await p.evaluate(() => [...document.querySelectorAll('#main .eli')].map(e => e.textContent.trim().replace(/\s+/g, ' ')).join(' | ')));
// Sätze: was antwortet die App? (derselbe Weg wie beim Mikrofon: verarbeite)
const saetze = ['Termin am Freitag um 14 Uhr Zahnarzt', 'Erinnere mich morgen um 9 Uhr, Jens anzurufen', 'Notiz: Schlüssel liegt bei Maria', 'Bei Mustermarkt zwei Netze Mandarinen und Butter kaufen', 'Neue Einkaufsliste für Baumarkt', 'Holzleim und acht Schrauben', 'fertig', '12,50 Euro beim Bäcker ausgegeben', 'Tagebuch: heute am See gewesen', 'Neuer Notizzettel: Maße für das Regal', 'Schreib drauf: 120 Zentimeter breit', 'Suche nach dem Bohrer', 'Termin Friseur'];
for (const s of saetze) console.log(`„${s}“ →`, JSON.stringify(await p.evaluate(s => __nb.verarbeite(s, ''), s)), '| Ansicht', await p.evaluate(() => __nb.S.ansicht));
await p.evaluate(() => __nb.buehne.zeig()); await bild('nach-saetzen');
for (const z of ['notizen', 'kalender', 'einkauf', 'geld']) { await p.evaluate(z => __nb.buehne.geh(z), z); await bild(z); }
// Laden-App: steht der Knopf am Laden? Landet das Gesprochene auf dem richtigen Zettel?
await p.evaluate(() => __nb.buehne.geh('einkauf'));
console.log('Läden-Köpfe:', await p.evaluate(() => [...document.querySelectorAll('.lkopf')].map(k => k.textContent.trim() + ' [' + [...k.querySelectorAll('button')].map(b => b.dataset.a).join(',') + ']').join(' | ')));
console.log('aktiver Laden (S.laden):', await p.evaluate(() => __nb.S.laden));
// Mikrofon über anderen Apps einschalten
await p.evaluate(() => __nb.buehne.geh('einstellungen'));
await p.click('[data-a=schweben]'); await bild('schweben-frage');
console.log('Fenster:', await p.evaluate(() => document.querySelector('.fenster')?.innerText.replace(/\s+/g, ' ')));
await p.evaluate(() => { window.__huelle.erlaubt = true; });   // als hätte man es bei Android erlaubt
await p.click('[data-a=schwebdarf]'); await bild('schweben-an');
console.log('Fenster:', await p.evaluate(() => document.querySelector('.fenster')?.innerText.replace(/\s+/g, ' ')));
console.log('Rufe:', JSON.stringify(await p.evaluate(() => window.__huelle.rufe)).slice(0, 700));
await p.click('[data-a=schwebprobe]'); await p.waitForTimeout(300);
// Mikrofon der Leiste getippt → die App hört
const sprich = async (satz) => { await p.evaluate(() => { window.__huelle.rufe.length = 0; window.__schwebe.melde('mikro'); }); await p.waitForFunction(() => window.__hoert()); const w = satz.split(' '); for (let i = 1; i <= w.length; i++) { await p.evaluate(t => window.__sag(t, false), w.slice(0, i).join(' ')); await p.waitForTimeout(40); } await p.evaluate(t => window.__sag(t, true), satz); await p.waitForTimeout(500); console.log(`  gesprochen „${satz}“ → sage:`, JSON.stringify(await p.evaluate(() => window.__huelle.rufe.filter(r => r[0] === 'sage').map(r => r[1]).slice(-2)))); };
await p.evaluate(() => window.__nachHinten(true));
await sprich('Termin am Freitag um 14 Uhr Zahnarzt');
await sprich('Notiz Angebot für den Gartenzaun bis Montag schicken');
await sprich('Erinnere mich morgen um acht an die Mülltonne');
await sprich('Termin Friseur');
await sprich('am Dienstag um zehn');
// Rückgängig
await p.evaluate(() => window.__schwebe.melde('zurueck')); await p.waitForTimeout(200);
console.log('  nach Rückgängig sage:', JSON.stringify(await p.evaluate(() => window.__huelle.rufe.filter(r => r[0] === 'sage').map(r => r[1]).slice(-1))));
await p.evaluate(() => window.__nachHinten(false));
await p.evaluate(() => __nb.buehne.geh('kalender')); await bild('kalender-nachher');
// Laden-App öffnen: aktiver Laden ist ein anderer
await p.evaluate(() => __nb.buehne.geh('einkauf'));
await p.evaluate(() => { __nb.S.laden = 'Supermarkt'; __nb.buehne.zeig(); });
console.log('vorher aktiv:', await p.evaluate(() => __nb.S.laden));
await p.click('[data-a=ladenappauf][data-laden=Mustermarkt]'); await bild('app-wahl');
console.log('Fenster:', await p.evaluate(() => document.querySelector('.fenster')?.innerText.replace(/\s+/g, ' ').slice(0, 300)));
await p.evaluate(() => { window.__huelle.rufe.length = 0; });
await p.click('[data-a=ladenapp][data-paket="de.beispiel.mustermarkt"]'); await p.waitForTimeout(300);
console.log('Rufe:', JSON.stringify(await p.evaluate(() => window.__huelle.rufe)));
await p.evaluate(() => window.__nachHinten(true));
await sprich('zwei Netze Mandarinen');
await sprich('ein Landbrot und Butter');
await p.evaluate(() => window.__nachHinten(false)); await p.waitForTimeout(300);
await p.evaluate(() => __nb.buehne.geh('einkauf')); await bild('einkauf-nach-laden-app');
console.log('Zettel:', await p.evaluate(() => [...document.querySelectorAll('section.laden')].map(s => s.dataset.laden + ': ' + [...s.querySelectorAll('.was')].map(w => w.textContent.trim() + ' ' + (w.parentElement.querySelector('b')?.textContent || '')).join(', ')).join(' || ')));
await browser.close(); srv.close();

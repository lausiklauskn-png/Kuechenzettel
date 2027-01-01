// Erkunden mit erfundenen Daten: jede Ansicht als Bild und mit Knopfliste.
const EV = new URL('..', import.meta.url).pathname.replace(/\/$/, ''), ERK = process.env.ERKUNDEN || `${EV}/_roh/erkunden`;   // EV: docs/erklaervideo · ERK: Arbeitsordner (nicht im Depot)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = `${EV}/../..`;
const { dateien } = await import(pathToFileURL(path.join(WURZEL, 'tests/_browser.mjs')).href);
const ZIEL = process.argv[2] || `${ERK}/bilder2`;
fs.rmSync(ZIEL, { recursive: true, force: true }); fs.mkdirSync(ZIEL, { recursive: true });
const { basis, ende } = await dateien();
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const W = +(process.env.W || 1024), H = +(process.env.H || 640);
const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'de-DE', timezoneId: 'Europe/Berlin', deviceScaleFactor: 1 });
await ctx.route('**/*', r => r.request().url().startsWith(basis) ? r.continue() : r.abort());
const p = await ctx.newPage();
p.on('pageerror', e => console.log('FEHLER', e.message));
p.on('console', m => m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text()) && console.log('Konsole:', m.text().slice(0, 200)));
await p.goto(basis); await p.waitForFunction(() => window.__nb);
let nr = 0;
const bild = async name => { await p.waitForTimeout(400); await p.screenshot({ path: `${ZIEL}/${String(++nr).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 78 }); };
const knoepfe = async (sel = '#main', n = 70) => console.log((await p.evaluate(([s, n]) => [...document.querySelectorAll(s + ' button, ' + s + ' [data-a], ' + s + ' input, ' + s + ' textarea, ' + s + ' select')].filter(e => e.getClientRects().length).slice(0, n).map(e => { const r = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : ''} ${[...e.attributes].filter(a => /^(data-|aria-label|type|placeholder)/.test(a.name) && a.value.length < 60).map(a => a.name + '=' + a.value).join(' ')} „${(e.textContent || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 34)}“ @${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; }).join('\n'), [sel, n])));
await p.evaluate(async () => {
  const { ablegen } = await import('./app/notizen.mjs'), { iso, plusTage } = await import('./app/basis.mjs'), { einkaufSatz } = await import('./app/einkauf.mjs'), { buchen } = await import('./app/geld.mjs');
  for (const [titel, cent] of [['Tanken', -5210], ['Bäcker', -780], ['Mustermarkt', -6340], ['Gehalt', 215000]]) buchen({ titel, cent });
  ablegen({ t: 'Paketnummer nachsehen' }); ablegen({ art: 'Tagebuch', t: 'Heute endlich den Keller aufgeräumt. Drei Kisten weniger.' });
  ablegen({ art: 'Termin', t: 'Zahnarzt', tag: iso(plusTage(3)), zeit: '14:30' }); ablegen({ t: 'Maße Regal\n120 cm breit, 38 cm tief\nBohrer 8 mm nehmen' });
  ablegen({ art: 'Erinnerung', t: 'Jens anrufen', tag: iso(plusTage(1)), zeit: '09:00' });
  console.log('A1', einkaufSatz('10 Eier, zwei Liter Milch, 500 Gramm Hackfleisch und Tomaten'));
  console.log('A2', einkaufSatz('Einkaufszettel bei Mustermarkt: Zahnpasta und zwei Duschgel'));
});
p.on('console', m => /^A\d/.test(m.text()) && console.log(m.text()));
for (const z of ['start', 'notizen', 'kalender', 'einkauf', 'geld', 'blatt', 'rechner', 'tresor', 'einstellungen', 'papierkorb']) {
  await p.evaluate(z => __nb.buehne.geh(z), z); await bild(z); console.log('\n--- ' + z); await knoepfe('#main');
}
await p.evaluate(() => __nb.buehne.geh('start')); await p.click('#mehrknopf'); await bild('mehr'); console.log('\n--- mehr'); await knoepfe('.fenster, .menue, [role=dialog]'); await p.keyboard.press('Escape');
await p.click('#mikfrei'); await bild('festhalten'); console.log('\n--- festhalten'); await knoepfe('.fenster'); await p.keyboard.press('Escape');
await browser.close(); ende();

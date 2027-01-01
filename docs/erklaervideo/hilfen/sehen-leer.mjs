// Erkunden: die App in Tablet-Größe öffnen, jede Seite als Bild ablegen und die sichtbaren Knöpfe nennen.
const EV = new URL('..', import.meta.url).pathname.replace(/\/$/, ''), ERK = process.env.ERKUNDEN || `${EV}/_roh/erkunden`;   // EV: docs/erklaervideo · ERK: Arbeitsordner (nicht im Depot)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = `${EV}/../..`;
const { dateien } = await import(pathToFileURL(path.join(WURZEL, 'tests/_browser.mjs')).href);
const ZIEL = process.argv[2] || `${ERK}/bilder`;
fs.mkdirSync(ZIEL, { recursive: true });
const { basis, ende } = await dateien();
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const W = +(process.env.W || 1024), H = +(process.env.H || 640);
const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'de-DE', timezoneId: 'Europe/Berlin', deviceScaleFactor: 1.5 });
const p = await ctx.newPage();
p.on('pageerror', e => console.log('FEHLER', e.message));
p.on('console', m => m.type() === 'error' && console.log('Konsole:', m.text().slice(0, 200)));
await p.goto(basis); await p.waitForFunction(() => window.__nb);
let nr = 0;
const bild = async name => { await p.waitForTimeout(350); await p.screenshot({ path: `${ZIEL}/${String(++nr).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 80 }); };
const knoepfe = async (sel = 'body') => console.log((await p.evaluate(s => [...document.querySelectorAll(s + ' button, ' + s + ' [data-a], ' + s + ' input, ' + s + ' textarea, ' + s + ' select')].filter(e => e.getClientRects().length).slice(0, 90).map(e => { const r = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''} ${[...e.attributes].filter(a => /^(data-|aria-label|title|type|placeholder)/.test(a.name) && a.value.length < 60).map(a => a.name + '=' + a.value).join(' ')} „${(e.textContent || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 30)}“ @${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; }).join('\n'), sel)));
console.log('__nb:', await p.evaluate(() => Object.keys(window.__nb)));
console.log('buehne:', await p.evaluate(() => Object.keys(window.__nb.buehne || {})));
await bild('leer');
console.log('--- Start (leer)'); await knoepfe();
await browser.close(); ende();

// Varianten des Bons: welche liest die App ganz? (Breite des Papiers, Schrift, Punkte zwischen Name und Preis)
const EV = new URL('..', import.meta.url).pathname.replace(/\/$/, ''), ERK = process.env.ERKUNDEN || `${EV}/_roh/erkunden`;   // EV: docs/erklaervideo · ERK: Arbeitsordner (nicht im Depot)
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const ZIEL = `${ERK}/bonvar`; fs.mkdirSync(ZIEL, { recursive: true });
const B = { laden: ['MUSTERMARKT', 'Musterweg 1', '12345 Musterstadt'], datum: '04.01.2027 09:48', nr: 'Bon 0417', artikel: [['MANDARINEN NETZ 1KG', '1,99'], ['MANDARINEN NETZ 1KG', '1,99'], ['LANDBROT 750G', '1,89'], ['BUTTER 250G', '1,69'], ['EIER 10ER', '2,19'], ['KAFFEE 500G', '4,49'], ['KONFITUERE 450G', '1,59']] };
const cent = s => Math.round(parseFloat(s.replace(',', '.')) * 100), euro = c => (c / 100).toFixed(2).replace('.', ',');
const html = (v) => { const summe = B.artikel.reduce((s, [, p]) => s + cent(p), 0);
  const zeile = (l, r) => v.art === 'fest' ? `<div class="z">${(l + ' '.repeat(40)).slice(0, v.spalten - r.length) + r}</div>` : v.art === 'punkte' ? `<div class="z">${(l + ' ' + '.'.repeat(40)).slice(0, v.spalten - r.length - 1) + ' ' + r}</div>` : `<div class="z fl"><span>${l}</span><span>${r}</span></div>`;
  return `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:1500px;height:2000px;overflow:hidden}
  body{background:radial-gradient(ellipse at 35% 20%,#5b5f66,#3a3d42 60%,#2c2e32);perspective:2600px}
  #bon{position:absolute;left:50%;top:50%;width:${v.breite}px;padding:56px 46px 64px;background:linear-gradient(178deg,#fdfdfb,#f1f1ec);transform:translate(-50%,-50%) rotateX(9deg) rotateZ(-2.2deg);box-shadow:14px 26px 40px rgba(0,0,0,.5);font:500 ${v.schrift}px/1.42 "DejaVu Sans Mono",monospace;color:#2b2b2b}
  .z{white-space:pre}.fl{display:flex;justify-content:space-between}.l{border-top:3px dashed #555;margin:14px 0}</style><div id="bon">${B.laden.map(l => `<div>${l}</div>`).join('')}<div>&nbsp;</div>
  ${B.artikel.map(([n, p]) => zeile(n, p + (v.ohneB ? '' : ' B'))).join('')}${v.ohneLinie ? '<div>&nbsp;</div>' : '<div class="l"></div>'}${zeile('SUMME EUR', euro(summe))}<div>&nbsp;</div>${zeile('Geg. Karte EUR', euro(summe))}<div>&nbsp;</div><div>${B.datum}  ${B.nr}</div><div>Vielen Dank</div></div>`; };
const V = { a: { breite: 760, schrift: 38, art: 'fest', spalten: 29 }, b: { breite: 700, schrift: 38, art: 'fest', spalten: 27 }, c: { breite: 760, schrift: 38, art: 'punkte', spalten: 29 }, d: { breite: 760, schrift: 38, art: 'flex', ohneLinie: true }, e: { breite: 760, schrift: 38, art: 'fest', spalten: 29, ohneB: true, ohneLinie: true }, f: { breite: 660, schrift: 36, art: 'fest', spalten: 26, ohneLinie: true } };
const browser = await chromium.launch({ args: ['--no-sandbox'] }); const p = await browser.newPage({ viewport: { width: 1500, height: 2000 } });
for (const [k, v] of Object.entries(V)) { await p.setContent(html(v)); await p.screenshot({ path: path.join(ZIEL, `bon-${k}.jpg`), type: 'jpeg', quality: 86 }); }
await browser.close(); console.log(Object.keys(V).join(','));

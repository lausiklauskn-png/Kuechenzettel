// Erfundene Beispiele für das Erklärvideo → _roh/beispiel/ (nicht im Depot):
//   prospekt.pdf     Prospekt des erfundenen Ladens „Mustermarkt“, zwei Seiten A4 (für das Notizblatt)
//   rezept-foto.jpg  ein Rezeptzettel, schräg auf einem Tisch fotografiert (Foto gerade ziehen, Text lesen)
//   bon-foto.jpg     ein Kassenbon als Handyfoto (Portemonnaie); die Beträge gehen auf
// Alles ist ausgedacht: Laden, Waren, Preise, Rezept. Aufruf: node docs/erklaervideo/beispiel-bauen.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const HIER = path.dirname(fileURLToPath(import.meta.url));
export const ZIEL = path.join(HIER, '_roh', 'beispiel');
const WAREN = fs.readFileSync(path.join(HIER, 'waren.js'), 'utf8');
globalThis.MUSTERMARKT = undefined; (0, eval)(WAREN); const M = globalThis.MUSTERMARKT;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ── Prospekt: zwei Seiten, je sechs Angebote. Der Text steht als Text im PDF (so lässt er sich markieren). ──
const prospektHtml = () => `<!doctype html><html lang="de"><meta charset="utf-8"><title>Mustermarkt – Angebote der Woche</title><style>
  @page{size:A4;margin:0} html,body{margin:0} body{font-family:"Inter","DejaVu Sans",sans-serif;color:#1d2a22}
  .seite{width:210mm;height:297mm;position:relative;overflow:hidden;page-break-after:always;background:#fffdf7}
  .kopf{background:#1f7a3d;color:#fff;padding:11mm 14mm 9mm;display:flex;align-items:flex-end;justify-content:space-between}
  .kopf b{font-size:34pt;letter-spacing:-.01em;display:flex;align-items:center;gap:4mm} .kopf b svg{width:13mm;height:13mm}
  .kopf span{font-size:15pt;font-weight:600;opacity:.95}
  .unter{background:#e9f4e6;padding:4mm 14mm;font-size:12pt;color:#2c5a39;font-weight:600}
  h1{margin:10mm 14mm 6mm;font-size:27pt;color:#c62828;letter-spacing:-.01em}
  .gitter{display:grid;grid-template-columns:1fr 1fr;gap:7mm 8mm;padding:0 14mm}
  .ware{background:#fff;border:.5mm solid #e7e1d2;border-radius:5mm;padding:4mm 5mm 5mm;position:relative;height:61mm;box-sizing:border-box}
  .ware svg{display:block;width:44mm;height:36.6mm;margin:0 auto}
  .ware strong{display:block;font-size:17pt;margin-top:1mm} .ware small{display:block;font-size:11pt;color:#667}
  .preis{position:absolute;right:4mm;bottom:4mm;background:#d6293f;color:#fff;font-weight:800;font-size:22pt;border-radius:3.5mm;padding:1.6mm 4mm;transform:rotate(-4deg);box-shadow:0 1mm 2mm rgba(0,0,0,.2)}
  .preis sup{font-size:11pt;margin-left:.6mm} .fuss{position:absolute;left:14mm;right:14mm;bottom:8mm;font-size:9pt;color:#889;display:flex;justify-content:space-between}
  </style>${M.SEITEN.map((s, i) => `<div class="seite"><div class="kopf"><b>${M.ZEICHEN}${esc(M.name)}</b><span>${esc(M.zeile)}</span></div>
  <div class="unter">${esc(M.gueltig[0].toUpperCase() + M.gueltig.slice(1))} · solange der Vorrat reicht</div><h1>${esc(s.titel)}</h1>
  <div class="gitter">${s.waren.map(([k, n, e, p]) => `<div class="ware">${M.BILD[k]}<strong>${esc(n)}</strong><small>${esc(e)}</small><div class="preis">${esc(p)}<sup>€</sup></div></div>`).join('')}</div>
  <div class="fuss"><span>Erfundenes Beispiel für das Erklärvideo. Den Laden gibt es nicht.</span><span>Seite ${i + 1} von ${M.SEITEN.length}</span></div></div>`).join('')}</html>`;

// ── Rezeptzettel als „Handyfoto“: weißes Papier schräg auf einem Holztisch ──
const REZEPT = { titel: 'Apfelkuchen vom Blech', zeilen: ['250 g Butter', '200 g Zucker', '4 Eier', '400 g Mehl', '1 Päckchen Backpulver', '1 kg Äpfel'], text: ['Butter, Zucker und Eier schaumig rühren.', 'Mehl und Backpulver unterheben.', 'Teig auf das Blech streichen, Äpfel darauf.', 'Bei 180 Grad 35 Minuten backen.'] };
const rezeptHtml = () => `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0;width:1600px;height:1200px;overflow:hidden}
  body{background:radial-gradient(ellipse at 30% 20%,rgba(255,240,215,.5),transparent 60%),repeating-linear-gradient(92deg,#8a5a34 0 14px,#935f37 14px 22px,#80522f 22px 40px,#8f5d35 40px 61px),#8a5a34;perspective:1900px}
  #blatt{position:absolute;left:50%;top:50%;width:700px;height:900px;box-sizing:border-box;padding:70px 64px;background:linear-gradient(176deg,#fffefb,#f6f3ea);
    transform:translate(-50%,-50%) rotateX(22deg) rotateZ(-8deg) rotateY(-4deg);box-shadow:18px 30px 38px rgba(0,0,0,.45),0 0 2px rgba(0,0,0,.4);font-family:"DejaVu Sans",sans-serif;color:#1c1c1c}
  h1{font-size:50px;margin:0 0 34px} p{font-size:33px;line-height:1.45;margin:0} .z{margin-bottom:30px} .strich{border-top:3px solid #333;margin:6px 0 30px}
  #licht{position:absolute;inset:0;background:linear-gradient(115deg,rgba(255,255,255,.16),transparent 40%,rgba(0,0,0,.18));pointer-events:none}
  </style><div id="blatt"><h1>${esc(REZEPT.titel)}</h1><div class="strich"></div><div class="z">${REZEPT.zeilen.map(z => `<p>${esc(z)}</p>`).join('')}</div>${REZEPT.text.map(z => `<p>${esc(z)}</p>`).join('')}</div><div id="licht"></div>`;

// ── Kassenbon als „Handyfoto“ (Aufbau wie im Erklärvideo der Privaten Akte): Papier leicht schräg auf dunklem Tisch ──
// Ohne gestrichelte Trennlinie vor der Summe: mit ihr las der Notizblock 1.0.3 die rechte Spalte (die Preise) nicht (gemessen, siehe README).
export const BON = { laden: ['MUSTERMARKT', 'Musterweg 1', '12345 Musterstadt'], datum: '04.01.2027 09:48', nr: 'Bon 0417', zahlung: 'Karte',
  artikel: [['MANDARINEN NETZ 1 kg', '1,99'], ['MANDARINEN NETZ 1 kg', '1,99'], ['LANDBROT 750 g', '1,89'], ['BUTTER 250 g', '1,69'], ['EIER 10ER', '2,19'], ['KAFFEE 500 g', '4,49'], ['KONFITUERE 450 g', '1,59']] };
const cent = s => Math.round(parseFloat(s.replace(',', '.')) * 100), euro = c => (c / 100).toFixed(2).replace('.', ',');
const bonHtml = b => { const summe = b.artikel.reduce((s, [, p]) => s + cent(p), 0), zeile = (l, r) => `<div class="z"><span>${l}</span><span>${r}</span></div>`;
  return `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0;width:1500px;height:2000px;overflow:hidden}
  body{background:radial-gradient(ellipse at 35% 20%,#5b5f66,#3a3d42 60%,#2c2e32);perspective:2600px}
  #bon{position:absolute;left:50%;top:50%;width:760px;padding:56px 46px 64px;background:linear-gradient(178deg,#fdfdfb,#f1f1ec);
    transform:translate(-50%,-50%) rotateX(9deg) rotateZ(-2.2deg);box-shadow:14px 26px 40px rgba(0,0,0,.5);font:500 38px/1.42 "DejaVu Sans Mono",monospace;color:#2b2b2b;letter-spacing:.01em}
  .z{display:flex;justify-content:space-between;white-space:pre}
  </style><div id="bon">${b.laden.map(l => `<div>${l}</div>`).join('')}<div>&nbsp;</div>${zeile('', 'EUR')}
  ${b.artikel.map(([n, p]) => zeile(n, p + ' B')).join('')}<div>&nbsp;</div>${zeile('SUMME EUR', euro(summe))}<div>&nbsp;</div>
  ${zeile('Geg. ' + b.zahlung + ' EUR', euro(summe))}<div>&nbsp;</div><div>${b.datum}  ${b.nr}</div><div>Vielen Dank</div></div>`; };

export async function bauen() {
  fs.rmSync(ZIEL, { recursive: true, force: true }); fs.mkdirSync(ZIEL, { recursive: true });
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const seite = await browser.newPage();
  await seite.setContent(prospektHtml(), { waitUntil: 'load' }); await seite.evaluate(() => document.fonts.ready);
  await seite.pdf({ path: path.join(ZIEL, 'prospekt.pdf'), format: 'A4', printBackground: true });
  const foto = await browser.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1.5 });
  await foto.setContent(rezeptHtml(), { waitUntil: 'load' }); await foto.screenshot({ path: path.join(ZIEL, 'rezept-foto.jpg'), type: 'jpeg', quality: 88 });
  const bon = await browser.newPage({ viewport: { width: 1500, height: 2000 }, deviceScaleFactor: 1 });
  await bon.setContent(bonHtml(BON), { waitUntil: 'load' }); await bon.screenshot({ path: path.join(ZIEL, 'bon-foto.jpg'), type: 'jpeg', quality: 86 });
  await browser.close();
  const summe = BON.artikel.reduce((s, [, p]) => s + cent(p), 0);
  fs.writeFileSync(path.join(ZIEL, 'liste.json'), JSON.stringify({ prospekt: 'prospekt.pdf', rezept: { datei: 'rezept-foto.jpg', ...REZEPT }, bon: { datei: 'bon-foto.jpg', ...BON, cent: summe } }, null, 1));
  return ZIEL;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log('Beispiele →', await bauen());

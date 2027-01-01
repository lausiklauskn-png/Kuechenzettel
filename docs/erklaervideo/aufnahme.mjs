// Erklärvideo Notizblock (Klaus 2027-01-01, über HS-VIDEO: „wie ein Handbuch als Video“, mit dem Finger, Kapitel zum Springen).
// Die ECHTE App läuft auf der Bühne (buehne.html): der Web-Teil aus paket/web.mjs, wie er in der Android-App steckt. Die Hand
// fährt zu echten Knöpfen, jeder Tipp ist ein echter Mausklick. Alle Daten sind erfunden (beispiel-bauen.mjs, drehbuch.mjs).
// Aufbau und Werkzeuge nach den Vorbildern Workflow-PDF-Pro und Private-Akte docs/erklaervideo (Sitzungen V2 und V4).
// Nachgestellt ist, was es im Browser nicht gibt: die Android-Hülle (huelle.js), das Sprechen, die Leiste über anderen
// Apps und die fremden Apps (buehne.html, fremd/). Genau steht es in der README.
//
//   node docs/erklaervideo/beispiel-bauen.mjs             einmal: erfundener Prospekt, Rezept-Foto, Bon nach _roh/beispiel
//   node docs/erklaervideo/aufnahme.mjs                   ganzes Video (baut _roh/www, wenn es fehlt; --bau baut neu)
//   node docs/erklaervideo/aufnahme.mjs --nur=a,b         einzelne Szenen (nach _roh/probe)
//   node docs/erklaervideo/aufnahme.mjs --dev [--nur=…]   ohne Aufnahme: Standbild bei jedem Bandtext (zum Bauen, nach _roh/dev)
//   node docs/erklaervideo/aufnahme.mjs --takt [--nur=…]  echte Pausen ohne Bilder: nur die Länge je Szene messen
// Danach: MUSIK=/pfad/stueck.wav node docs/erklaervideo/schnitt.mjs quer
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { starteServer } from './server.mjs';
import { web, fassung } from '../../paket/web.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const HIER = path.dirname(fileURLToPath(import.meta.url));
const WURZEL = path.resolve(HIER, '../..');
const APP = path.resolve(process.env.APP || path.join(HIER, '_roh', 'www'));
const BEISPIEL = path.join(HIER, '_roh', 'beispiel');
const dev = process.argv.includes('--dev');
const NUR = (process.argv.find(a => a.startsWith('--nur=')) || '').slice(6).split(',').filter(Boolean);
const takt = process.argv.includes('--takt');   // echte Pausen, aber keine Bilder: misst die Länge je Szene
const NAME = takt ? 'takt' : dev ? 'dev' : NUR.length ? 'probe' : 'quer';
const W = 1920, H = 1080;
const ZIEL = path.join(HIER, '_roh', NAME);
// Die Uhr der App steht für die Aufnahme auf Montag, 04.01.2027, 10:12 Uhr: „Freitag“ ist dann der 8. Januar, der Prospekt gilt
// bis Samstag, und der Film lässt sich an jedem Tag gleich neu drehen. Die Zeit läuft echt weiter (fester Versatz).
const UHR = new Date('2027-01-04T10:12:00+01:00').getTime();

if (!fs.existsSync(path.join(APP, 'index.html')) || process.argv.includes('--bau')) { const r = web(APP); console.log(`Web-Teil gebaut: ${r.n} Dateien, ${r.mb} MB → ${APP}`); }
if (!fs.existsSync(path.join(BEISPIEL, 'liste.json'))) { console.error('Erst: node docs/erklaervideo/beispiel-bauen.mjs'); process.exit(2); }
const FASSUNG = fassung();
const LISTE = JSON.parse(fs.readFileSync(path.join(BEISPIEL, 'liste.json'), 'utf8'));
if (!dev && !takt) fs.rmSync(ZIEL, { recursive: true, force: true }); fs.mkdirSync(path.join(ZIEL, 'bilder'), { recursive: true });

const { srv, url } = await starteServer(HIER, APP, WURZEL);
// Datumsfelder und Meldungen des Browsers auf Deutsch (TT.MM.JJJJ): das geht nur mit dem ganzen Chromium (nicht der schlanken
// Fassung ohne Fenster) und wenn das System die Sprache de_DE.UTF-8 kennt (einmal: localedef -i de_DE -f UTF-8 de_DE.UTF-8). Gemessen.
const browser = await chromium.launch({ ...(process.env.NB_CHROMIUM ? { executablePath: process.env.NB_CHROMIUM } : { channel: 'chromium' }), env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de_DE:de', LC_ALL: 'de_DE.UTF-8' },
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: 'de-DE', timezoneId: 'Europe/Berlin', acceptDownloads: true });
const fremdeAdressen = new Set();
await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith(url) || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); fremdeAdressen.add(u.slice(0, 120)); return r.abort(); });   // nichts geht ins Netz
// Nur im Rahmen der App: die Uhr, die gestellte Android-Hülle, die erfundenen Apps des Geräts. Hinweisblasen (nur mit der Maus) sind aus.
await ctx.addInitScript(`if (location.pathname.startsWith('/app/')) {
  const D = Date, v = ${UHR} - D.now();   // __zurueck (ms): nur beim Vorbereiten, damit ältere Einträge auch früher angelegt sind
  class Datum extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + v - (window.__zurueck || 0)); } static now() { return D.now() + v - (window.__zurueck || 0); } }
  window.Date = Datum;
  window.__apps = [{ paket: 'de.beispiel.fotos', name: 'Fotos' }, { paket: 'de.beispiel.mustermarkt', name: 'Mustermarkt' }, { paket: 'de.beispiel.nachrichten', name: 'Nachrichten' }, { paket: 'de.beispiel.uhr', name: 'Uhr' }, { paket: 'de.beispiel.wetter', name: 'Wetter' }];
  document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.tipp{display:none!important}'; document.head.append(s); });
  ${fs.readFileSync(path.join(HIER, 'huelle.js'), 'utf8')}
}`);
const page = await ctx.newPage();
page.on('pageerror', e => console.log('  [Seitenfehler]', String(e).slice(0, 300)));
page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource|net::ERR/.test(m.text())) console.log('  [Konsole]', m.text().slice(0, 300)); });
page.on('dialog', d => { console.log('  [Dialog]', d.message().slice(0, 160)); d.accept().catch(() => {}); });
const geladen = []; page.on('download', async d => { geladen.push(d.suggestedFilename()); await d.path().catch(() => {}); });
await page.goto(`${url}/buehne.html?w=${W}&h=${H}&aw=1024&ah=640&z=1.25${dev ? '&schnell=1' : ''}`);
await page.waitForFunction(() => window.__bereit);
const appLaden = async () => {
  await page.evaluate(u => B.laden(u), `${url}/app/index.html`);
  const f = page.frames().find(f => /\/app\/index\.html/.test(f.url()));
  await f.waitForFunction(() => window.__nb && window.Capacitor, null, { timeout: 90000 });
  return f;
};
let app = await appLaden();
await page.evaluate(() => B.fremdLaden(['start', 'post', 'laden', 'erlaubnis']));
const fremdRahmen = n => page.frames().find(f => f.url().includes(`/fremd/${n}.html`));

// ── Werkzeuge ──
const inApp = (fn, arg) => app.evaluate(([fn, arg]) => (0, eval)('(' + fn + ')')(arg), [String(fn), arg]);
let szeneJetzt = '', bildNr = 0;
const warte = ms => page.waitForTimeout(dev ? Math.min(ms, 260) : ms);
const fest = ms => page.waitForTimeout(ms);   // Wartezeit, die auch beim Bauen gilt (die App braucht sie)
const foto = async n => { if (dev) { await page.waitForTimeout(420); await page.screenshot({ path: path.join(ZIEL, `${szeneJetzt}-${String(++bildNr).padStart(2, '0')}${n ? '-' + n : ''}.jpg`), type: 'jpeg', quality: 72 }); } };
const text = async (html, art) => { await foto(); await page.evaluate(([h, a]) => B.text(h, a), [html, art]); };
const kapitel = (n, t) => page.evaluate(([n, t]) => B.kapitel(n, t), [n, t]);
const schild = html => page.evaluate(h => B.schild(h), html);
// wo: nichts = in der App · 'fremd' = in der fremden App, die vorn ist · 'buehne' = auf der Bühne selbst (die Mikrofon-Leiste)
const rect = (sel, wo) => page.evaluate(([s, w]) => B.rect(s, w), [sel, wo]);
const rahmenVon = wo => wo === 'buehne' ? page : wo === 'fremd' ? page.frames().find(f => f.url() === fremdAdresse()) : app;
let fremdName = ''; const fremdAdresse = () => `${url}/fremd/${fremdName}.html`;
const fremdJetzt = async () => { fremdName = await page.evaluate(() => (B.fremd() && B.fremd().title) || ''); return fremdName; };
// Zeitmarke für den Schnitt (Kapitelanfang, stille Tafel, Kamerafahrt)
const marke = n => page.evaluate(n => B.merk(n), n);
async function warteAuf(sel, { ms = 30000, wo } = {}) { if (wo === 'fremd') await fremdJetzt(); await rahmenVon(wo).waitForSelector(sel, { state: 'visible', timeout: ms }); }
async function insBild(sel, wo) {
  if (wo === 'buehne') return;
  const bewegt = await rahmenVon(wo).evaluate(s => {
    const el = document.querySelector(s); const q0 = el.getBoundingClientRect();
    let p = el.parentElement, aussen = q0.top < 0 || q0.bottom > innerHeight || q0.left < 0 || q0.right > innerWidth;
    while (p && !aussen) {
      const q = p.getBoundingClientRect();
      if (p.scrollHeight > p.clientHeight + 2 && (q0.top < q.top || q0.bottom > q.bottom)) aussen = true;
      if (p.scrollWidth > p.clientWidth + 2 && (q0.left < q.left || q0.right > q.right)) aussen = true;
      p = p.parentElement;
    }
    if (aussen) el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
    return aussen;
  }, sel);
  if (bewegt) await fest(900);
}
// Die Hand geht weg, während die Standzeit schon läuft; erst die nächste Handbewegung wartet, bis sie draußen ist.
let weg = Promise.resolve();
const handZu = async (x, y, ms, haelt) => { await weg; return page.evaluate(a => B.handZu(...a), [x, y, ms, haelt]); };
const handWeg = async () => { await weg; weg = page.evaluate(() => B.handWeg()).catch(() => {}); };
// Hand fährt hin (Fingerspitze etwas unter die Mitte), drückt, echter Klick
async function tippe(sel, { vorher = 260, nachher = 700, dx = 0, dy = 0, fx = 0.5, fy = 0.6, doppelt = false, rollen = true, wo } = {}) {
  await warteAuf(sel, { wo });
  if (rollen) await insBild(sel, wo);
  const q = await rect(sel, wo); if (!q) throw new Error('nicht zu sehen: ' + sel);
  const x = q.x + q.w * fx + dx, y = q.y + q.h * fy + dy;
  await handZu(x, y);
  await warte(vorher);
  await page.evaluate(() => B.druck());
  if (doppelt) await page.mouse.dblclick(x, y); else await page.mouse.click(x, y);
  await warte(nachher);
}
// Nur zeigen (kein Klick)
async function zeige(sel, { halten = 900, fx = 0.5, fy = 0.6, dx = 0, dy = 0, wo, rollen = true } = {}) {
  await warteAuf(sel, { wo }); if (rollen) await insBild(sel, wo);
  const q = await rect(sel, wo); if (!q) throw new Error('nicht zu sehen: ' + sel);
  await handZu(q.x + q.w * fx + dx, q.y + q.h * fy + dy);
  await warte(halten);
}
// Ziehen in Bühnen-Koordinaten von (x,y) um (ddx,ddy). Am Ende steht die Hand still, bevor sie loslässt:
// die App nimmt ein Loslassen im Schwung als „hinausgeworfen“.
async function zieheVon(x, y, ddx, ddy, { n = 26, halt = 550, schritt = 30, vorher = 250 } = {}) {
  await handZu(x, y); await warte(vorher);
  await page.evaluate(() => B.druck()); await page.mouse.move(x, y); await page.mouse.down(); await fest(120);
  for (let i = 1; i <= n; i++) {
    const e = i / n, s = e < .5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2, nx = x + ddx * s, ny = y + ddy * s;
    await handZu(nx, ny, schritt, true);
    await page.mouse.move(nx, ny);
  }
  await fest(Math.max(350, halt)); await page.mouse.up(); await warte(500);
}
const karte = (html, rein, raus, halten, klasse) => page.evaluate(a => B.karte(...a), [html, rein, raus, dev ? Math.min(halten, 350) : halten, klasse]);
const kartenWeg = raus => page.evaluate(r => B.kartenWeg(r), raus);
const zoom = (r, f) => page.evaluate(a => B.zoom(...a), [r, f]);
const pad = (r, p) => ({ x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p });
const umriss = (sel, wo) => page.evaluate(a => B.umriss(...a), [sel, wo]);
// Heranzoomen auf einen Ausschnitt und wieder zurück. Der Ausschnitt wird VOR dem Zoom gemessen; solange gezoomt
// ist, stimmen rect/zeige/tippe weiter (sie messen, was gerade zu sehen ist) — nur nicht während der Fahrt (1,1 s).
// Die Fahrten stehen als Marken in zeiten.json (zoom:an … zoom:da, zoom:ab … zoom:weg): dort darf der Schnitt sparen.
let nahNr = 0;
async function nah(r, { f, rand = 40, halten = 0 } = {}) { if (!r) { console.log('    (nah: Ausschnitt fehlt)'); return; } await marke('zoom:an'); await zoom(pad(r, rand), f); await fest(dev ? 300 : 1150); await marke('zoom:da'); await foto('nah' + (++nahNr)); await warte(halten); }
async function fern(ms = 1000) { await marke('zoom:ab'); await zoom(null); await fest(dev ? 300 : 1150); await marke('zoom:weg'); await warte(Math.max(0, ms - 1150)); }
async function tippeText(sel, wort, { pause = 55, rollen = true, wo, nachher = 450 } = {}) {
  if (sel) await tippe(sel, { nachher: 250, rollen, wo });
  for (const z of wort) { await page.keyboard.type(z); await page.waitForTimeout(dev ? 4 : pause); }
  await warte(nachher);
}
// Sprechen: die App hört (Plugin „Sprache“ der Hülle). Die Wörter kommen einzeln als Zwischenergebnis, dann der ganze Satz.
async function sprich(satz, { jeWort = 330, danach = 500 } = {}) {
  await app.waitForFunction(() => window.__hoert && window.__hoert(), null, { timeout: 15000 });
  await fest(dev ? 60 : 650);
  const w = satz.split(' ');
  for (let i = 1; i <= w.length; i++) { await app.evaluate(t => window.__sag(t, false), w.slice(0, i).join(' ')); await page.waitForTimeout(dev ? 15 : jeWort + (/[,.:]$/.test(w[i - 1]) ? 180 : 0)); }
  await fest(dev ? 40 : 450);
  await app.evaluate(t => window.__sag(t, true), satz);
  await fest(dev ? 250 : danach);
}
// Beim Bauen: kurze Liste der sichtbaren Elemente eines Bereichs
const liste = async (sel, n = 60, wo) => console.log((await rahmenVon(wo).evaluate(([s, n]) => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).slice(0, n).map(e => { const q = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : ''} ${[...e.attributes].filter(a => /^(data-|aria-label|type|role|name|placeholder)/.test(a.name) && a.value.length < 50).map(a => a.name + '=' + a.value).join(' ')} „${(e.textContent || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 40)}“ @${Math.round(q.x)},${Math.round(q.y)} ${Math.round(q.width)}x${Math.round(q.height)}`; }).join('\n'), [sel, n])) || '(nichts: ' + sel + ')');
// Datei wählen: Tipp auf den Knopf, die Dateiwahl des Systems bekommt die Datei (im Film ist sie nicht zu sehen)
async function waehleDatei(sel, dateien, o) {
  const [wahl] = await Promise.all([page.waitForEvent('filechooser', { timeout: 15000 }), tippe(sel, { nachher: 200, ...o })]);
  await wahl.setFiles([].concat(dateien).map(d => path.join(BEISPIEL, d)));
}
const S = { app: () => app, page, url, inApp, marke, tippe, zeige, zieheVon, text, kapitel, schild, rect, warte, fest, warteAuf, karte, kartenWeg, zoom, pad, tippeText, sprich, liste, handZu, handWeg, foto, insBild, waehleDatei, umriss, nah, fern,
  fremdRahmen, fremdJetzt, dev, BEISPIEL, LISTE, FASSUNG, geladen, appLaden: async () => { app = await appLaden(); return app; } };

// ── Drehbuch ──
const { SZENEN, VORHER, VORSPANN, FOLGE } = await import('./drehbuch.mjs');
if (VORHER) await VORHER(S);
if (VORSPANN && !NUR.length) await VORSPANN(S);   // was schon dastehen soll, bevor das erste Bild aufgenommen wird

await weg;

// ── Aufnahme: CDP-Screencast, jedes Bild mit seinem Zeitstempel ──
const cdp = await ctx.newCDPSession(page);
const bilder = []; let nr = 0, laeuft = false;
cdp.on('Page.screencastFrame', async f => {
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  if (!laeuft) return;
  const name = `b${String(nr++).padStart(6, '0')}.jpg`;
  fs.writeFileSync(path.join(ZIEL, 'bilder', name), Buffer.from(f.data, 'base64'));
  bilder.push({ datei: name, t: f.metadata.timestamp });
});
const start = async () => { if (dev || takt) return; laeuft = true; await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: W, maxHeight: H, everyNthFrame: 1 }); };
const stop = async () => { if (dev || takt) return; await cdp.send('Page.stopScreencast'); laeuft = false; };
const jetzt = () => page.evaluate(() => performance.timeOrigin + performance.now());

const basis = await jetzt();
await start();
const beginn = Date.now();
const szenen = [];
try {
  const folge = NUR.length ? NUR : FOLGE;
  for (const n of folge) {
    const t = Date.now(); szenen.push({ n, t: t / 1000 }); szeneJetzt = n; bildNr = 0;
    try { await SZENEN[n](S); await foto('ende'); }
    catch (e) { console.error(`  ${n} ABGEBROCHEN:`, String(e.message || e).split('\n').slice(0, 3).join(' | ')); await page.screenshot({ path: path.join(ZIEL, `${n}-FEHLER.jpg`), type: 'jpeg', quality: 70 }); if (!dev) throw e; }
    console.log(`  ${n}: ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
} catch (e) { console.error('Drehbuch abgebrochen:', e); process.exitCode = 1; }
await page.waitForTimeout(400);
// Das echte Ende festhalten: steht das letzte Bild still (Schlusskarte), schickt der Screencast kein Bild mehr.
const ende = await page.evaluate(() => (performance.timeOrigin + performance.now()) / 1000);
await stop();
const klicks = await page.evaluate(() => (window.__klicks || []).map(k => performance.timeOrigin + k));
const marken = await page.evaluate(() => (window.__marken || []).map(m => ({ ...m, t: (performance.timeOrigin + m.t) / 1000 })));
bilder.sort((x, y) => x.t - y.t);   // nach der Zeit des Bildes, nicht nach dem Eintreffen (siehe zeiten.mjs)
fs.writeFileSync(path.join(ZIEL, 'zeiten.json'), JSON.stringify({ W, H, fassung: FASSUNG, bilder, ende, klicks: klicks.map(k => k / 1000), szenen, marken, beginn: basis / 1000 }, null, 1));
console.log(`${NAME}: ${bilder.length} Bilder in ${((Date.now() - beginn) / 1000).toFixed(1)} s, ${klicks.length} Klicks → ${ZIEL}`);
if (fremdeAdressen.size) console.log('  abgewiesene fremde Adressen:', [...fremdeAdressen].join(' · '));
if (geladen.length) console.log('  Dateien, die die App herausgegeben hat:', geladen.join(' · '));
await browser.close(); srv.close();

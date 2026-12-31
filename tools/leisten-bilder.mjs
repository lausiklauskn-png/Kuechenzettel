/* Bilder der Werkzeugleiste für die Durchsicht: Notizblatt, Einkauf, Kalender in drei Breiten und zwei Schriftgrößen. Lauf: node tools/leisten-bilder.mjs <ordner> */
import { mkdirSync } from "node:fs"; import { starten } from "../tests/_browser.mjs";
const ORT = process.argv[2]; if (!ORT) { console.error("Ordner fehlt."); process.exit(1); } mkdirSync(ORT, { recursive: true });
const { browser, basis, ende } = await starten();
for (const [w, h] of [[1270, 710], [635, 710], [390, 844]]) for (const s of [100, 145]) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: "de-DE", timezoneId: "Europe/Berlin", serviceWorkers: "block" }), p = await c.newPage(); await c.addInitScript((s) => { window.NotizblockGeraet = { schrift: () => s / 100 }; }, s); await p.goto(basis); await p.waitForFunction(() => window.__nb);
  await p.evaluate(async () => { const { ablegen } = await import("./app/notizen.mjs"), { iso, plusTage } = await import("./app/basis.mjs"), E = await import("./app/einkauf.mjs"); ablegen({ art: "Termin", t: "Zahnarzt", tag: iso(plusTage(-9)), zeit: "09:00" }); ablegen({ art: "Termin", t: "Besuch von Mia", tag: iso(plusTage(-1)), bisTag: iso(plusTage(2)) }); ablegen({ art: "Erinnerung", t: "Holzbretter für die Laube", tag: iso(new Date()), zeit: "16:30" }); for (const x of ["3 Äpfel", "200 g Butterkäse", "Küchenrolle", "2 Liter Milch"]) E.dazu(x);
    const satz = "Wir treffen uns am Samstag um 14 Uhr in der Laube. Bitte bringt Holzbretter, Schrauben und gute Laune mit. "; __nb.Z.blaetter = [["Einladung zum Gartentag", 4], ["Packliste", 2], ["Rezept", 3]].map(([t, n], i) => ({ id: "b" + i, st: [{ id: "k" + i, a: "t", x: 7, y: 6, b: 86, t }, { id: "s" + i, a: "t", x: 7, y: 15, b: 86, t: satz.repeat(n).trim() }], neu: i + 1, geaendert: i + 1 })); __nb.S.blatt = "b0"; });
  for (const z of ["blatt", "einkauf", "kalender"]) { await p.evaluate((z) => __nb.buehne.geh(z), z); await p.waitForTimeout(250); await p.screenshot({ path: `${ORT}/${z}-${w}-${s}.png` }); }
  if (s === 145) { await p.evaluate(() => __nb.buehne.geh("blatt")); await p.click("#sgpfeil"); await p.waitForTimeout(150); await p.screenshot({ path: `${ORT}/blatt-worte-${w}-${s}.png` }); }
  await c.close();
}
await browser.close(); ende();

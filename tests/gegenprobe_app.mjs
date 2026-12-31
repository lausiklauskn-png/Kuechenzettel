/* Gegenprobe: jede mit GEGEN=n weggenommene Zusicherung muss genau an der gemeinten Stelle rot werden. Ein Absturz oder ein anderer roter Satz zählt nicht. */
import { execFile } from "node:child_process";
const hier = new URL(".", import.meta.url).pathname, FAELLE = {
  "app.test.mjs": ["die Notiz ist nach dem Neuladen noch da", "der Umzug läuft nur einmal", "Mengen und Maße wie im Rezeptbuch, neuer Laden", "ohne Tag wird kein Termin abgelegt", "Text bleibt Text", "eine alte Sicherung überschreibt nichts Neueres"],
  "geld-rezept.test.mjs": ["gelöscht zählt nicht mehr", "ohne Mixarium wird dessen Speicher nicht angelegt", "das Fenster rechnet die Portionen um", "für alle Gelöschtes fehlt", "auch ohne Änderung davor bleibt Gebuchtes nach dem Beenden"],
  "blatt.test.mjs": ["langer Text läuft auf neue Blätter", "ist sie unsicher, fragt die App", "an derselben Stelle wie auf dem Blatt", "Aufräumen nimmt nur, was niemand mehr braucht", "nur das Bestätigte ist abgehakt", "die Word-Datei lässt sich wieder öffnen"],
  "abgleich.test.mjs": ["wer weiterschreibt, verliert nichts", "ein ausgeschalteter Bereich geht nicht hin und nicht her", "derselbe Einkaufszettel", "in ihrer Form", "Bilder werden auf Bitte noch einmal hingelegt", "ein zweites, veraltetes Fenster dreht nichts zurück", "ohne Einschalten geht nichts hinaus"],
  "geraet.test.mjs": ["ohne Änderung wird nichts geschrieben", "wiedererkannt statt doppelt angelegt", "hier geändert, dort geändert", "gehen nicht zu den anderen Geräten", "ein Mal Zurück führt von dort auf die Startseite"] };
const nur = process.argv[2]; let schlecht = 0; const l = Object.entries(FAELLE).filter(([f]) => !nur || f.startsWith(nur)).flatMap(([f, s]) => s.map((soll, i) => [f, i + 1, soll]));
await Promise.all([1, 2, 3].map(async () => { while (l.length) { const [f, n, soll] = l.shift(); await new Promise((g) => execFile(process.execPath, [hier + f], { env: { ...process.env, GEGEN: String(n) }, encoding: "utf8", timeout: 120000 }, (e, a, b) => {
  const tot = /Toter Anker/.test(b), rot = b.split("\n").filter((z) => /^\s*✗/.test(z) && !/abgebrochen/.test(z)), ja = e && !tot && rot.some((z) => z.includes(soll)); if (!ja) schlecht++;
  console.log(`${tot ? "☠ toter Anker" : !e ? "✗ DURCHGERUTSCHT" : ja ? "✓ gefangen" : "✗ AUS FALSCHEM GRUND"} ${f} GEGEN=${n}: ${ja ? soll : `erwartet „${soll}“, gesehen: ${(rot[0] || b.split("\n")[0]).trim().slice(0, 160)}`}`); g(); })); } }));
console.log(schlecht ? `${schlecht} nicht in Ordnung` : "alle gefangen"); process.exit(schlecht ? 1 : 0);

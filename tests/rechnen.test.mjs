/* Reine Rechnung ohne Browser: Sätze deuten, Kalenderdatei lesen und schreiben, Vorrat vollständig, eine Fassung. Lauf: node tests/rechnen.test.mjs */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
globalThis.document ??= { querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
const W = join(dirname(fileURLToPath(import.meta.url)), ".."), lies = (f) => readFileSync(join(W, f), "utf8");
const { deute } = await import("../app/deuten.mjs"), { icsLesen } = await import("../app/kalender-tuer.mjs"), { icsDatei } = await import("../kern/ausgabe/ics.mjs");
let gut = 0, rot = 0; const ok = (b, t, x = "") => { if (b) gut++; else { rot++; console.error("  ✗ " + t, x); } };
const J = new Date(2026, 11, 31, 10, 0);
const satz = (t, art, kern, tag, zeit) => { const d = deute(t, J); ok(d && d.art === art && d.t === kern && d.tag === tag && d.zeit === zeit, `„${t}“`, JSON.stringify(d)); };
satz("Erinnere mich morgen um 9 Uhr, Jens anzurufen", "Erinnerung", "Jens anrufen", "2027-01-01", "09:00");
satz("Termin am Freitag um 14 Uhr Zahnarzt", "Termin", "Zahnarzt", "2027-01-01", "14:00");
satz("Erinnerung am 5. Februar um halb drei Reifen wechseln", "Erinnerung", "Reifen wechseln", "2027-02-05", "14:30");
satz("Neuer Termin: Elternabend nächsten Dienstag um 19 Uhr", "Termin", "Elternabend", "2027-01-05", "19:00");
satz("Morgen Müll rausbringen", "Erinnerung", "Müll rausbringen", "2027-01-01", "09:00");
satz("Tagebuch: heute war es schön", "Tagebuch", "Heute war es schön", "", "");
/* Uhrzeit als Wort, ohne „Uhr“, mit Minuten (Fund der Video-Bausitzung 01.01.2027) */
satz("Erinnere mich morgen um acht an die Mülltonne", "Erinnerung", "Die Mülltonne", "2027-01-01", "08:00");
satz("Erinnere mich morgen um acht Uhr dreißig, Jens anzurufen", "Erinnerung", "Jens anrufen", "2027-01-01", "08:30");
satz("Erinnere mich morgen um 8 Uhr 30, Jens anzurufen", "Erinnerung", "Jens anrufen", "2027-01-01", "08:30");
satz("Termin am Dienstag um drei Zahnarzt", "Termin", "Zahnarzt", "2027-01-05", "15:00");
satz("Erinnere mich morgen früh um fünf, Jens anzurufen", "Erinnerung", "Jens anrufen", "2027-01-01", "05:00");
satz("Erinnere mich morgen, die Miete um zwei Euro zu senken", "Erinnerung", "Die Miete um zwei Euro zu senken", "2027-01-01", "09:00");
ok(deute("Termin Zahnarzt", J).fehlt === true && deute("Termin Zahnarzt", J).tag === "", "ein Termin ohne Tag bekommt keinen erfundenen");
ok(deute("Erinnere mich daran, Brot zu kaufen", J).fehlt === true, "eine Erinnerung ohne Tag bekommt keinen erfundenen");
for (const t of ["Terminal am Flughafen suchen", "Preis 12.50 merken", "Schlüssel liegt bei Maria"]) ok(deute(t, J) === null, `„${t}“ ist nur eine Notiz`);

/* Kalenderdatei: hinaus und wieder herein ist dasselbe */
const raus = icsDatei([{ uid: "a@notizblock", titel: "Zahnarzt; Praxis, 2. Stock", beschreibung: "Karte\nmitnehmen", tag: "2027-01-03", zeit: "14:30" }, { uid: "b@notizblock", titel: "Geburtstag", tag: "2027-02-28" }], { jetzt: J });
const rein = icsLesen(raus).termine;
ok(rein.length === 2 && rein[0].t === "Zahnarzt; Praxis, 2. Stock\nKarte\nmitnehmen" && rein[0].tag === "2027-01-03" && rein[0].zeit === "14:30", "Termin mit Uhrzeit hinaus und herein", JSON.stringify(rein[0]));
ok(rein[1].tag === "2027-02-28" && rein[1].zeit === "" && rein[1].bisTag === "", "ganztägig bleibt ein Tag", JSON.stringify(rein[1]));
const fremd = icsLesen("BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:x1\r\nDTSTART;VALUE=DATE:20270105\r\nDTEND;VALUE=DATE:20270108\r\nSUMMARY:Url\r\n aub\r\nRRULE:FREQ=YEARLY\r\nBEGIN:VALARM\r\nDESCRIPTION:falsch\r\nEND:VALARM\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:x2\r\nSTATUS:CANCELLED\r\nDTSTART:20270101T100000Z\r\nSUMMARY:Abgesagt\r\nEND:VEVENT\r\nEND:VCALENDAR");
ok(fremd.termine.length === 1 && fremd.termine[0].t === "Urlaub" && fremd.termine[0].bisTag === "2027-01-07" && fremd.serien === 1, "mehrtägig, gefaltet, Serie gezählt, Abgesagtes und Alarmtext draußen", JSON.stringify(fremd));
const zone = icsLesen("BEGIN:VEVENT\nUID:z\nDTSTART;TZID=America/New_York:20270105T090000\nSUMMARY:Anruf\nEND:VEVENT").termine[0], soll = new Date(Date.UTC(2027, 0, 5, 14, 0));
ok(zone.zeit === `${String(soll.getHours()).padStart(2, "0")}:00`, "Uhrzeit aus einer anderen Zone wird umgerechnet", zone.zeit);

/* Portemonnaie: Sätze */
const { geldSatz, centAus } = await import("../app/geld-satz.mjs"), { rechne, zahlText } = await import("../app/rechnen.mjs");
const geld = (t, cent, titel, am = "2026-12-31") => { const d = geldSatz(t, J); ok(d && d.cent === cent && d.titel === titel && d.am === am, `„${t}“`, JSON.stringify(d)); };
geld("12,50 Euro beim Bäcker ausgegeben", -1250, "Bäcker"); geld("zwölf Euro fünfzig bei Rossmann", -1250, "Rossmann"); geld("200 Euro eingenommen für Fahrrad", 20000, "Fahrrad"); geld("Ich habe gestern 30 Euro getankt", -3000, "Getankt", "2026-12-30");
geld("1.250 € Gehalt bekommen", 125000, "Gehalt"); geld("45,90 Euro am 28.12. bei Aldi", -4590, "Aldi", "2026-12-28"); geld("3 Euro 20 für Brötchen", -320, "Brötchen"); ok(geldSatz("Milch und Brot", J) === null, "ohne Betrag keine Buchung");
ok(centAus("1.250") === 125000 && centAus("12,5") === 1250 && centAus("-3,20") === -320 && centAus("zwölf") === null && centAus("1,234") === null, "Beträge lesen");
/* Rechner */
for (const [a, b] of [["2+3×4", "14"], ["(12,5+7,5)×3", "60"], ["0,1+0,2", "0,3"], ["−5+3", "−2"], ["2(3+4)", "14"], ["10÷4", "2,5"], ["8÷2÷2", "2"], ["5×−2", "−10"]]) ok(zahlText(rechne(a)) === b, `${a} = ${b}`, rechne(a));
for (const a of ["1÷0", "5+", "1,2,3", "", ")", "2 abc"]) ok(rechne(a) === null, `„${a}“ ergibt nichts Erfundenes`, rechne(a));

/* Vorrat: jede Datei, die die App holt, steht darin; und umgekehrt gibt es jede */
const sw = lies("sw.js"), shell = new Set([...sw.match(/const SHELL = \[([\s\S]*?)\n\];/)[1].matchAll(/"\.\/([^"]*)"/g)].map((m) => m[1].split("?")[0]).filter(Boolean));
const gesehen = new Set(), offen = ["app/app.mjs", "comm-core/comm-core.js"];
while (offen.length) { const f = offen.pop(); if (gesehen.has(f)) continue; gesehen.add(f); for (const m of lies(f).matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)) { const z = posix.join(posix.dirname(f), m[1]); if (existsSync(join(W, z))) offen.push(z); } }
const seite = [...lies("index.html").matchAll(/(?:src|href)="(?:\.\/)?((?:app|assets|icons|modules)\/[^"?]+)/g)].map((m) => m[1]);
const fehlt = [...gesehen, ...seite, ...readdirSync(join(W, "app")).map((f) => "app/" + f)].filter((f) => !shell.has(f)); ok(!fehlt.length, "alles, was die App braucht, steht im Vorrat", fehlt.join(", "));
const tot = [...shell].filter((f) => !existsSync(join(W, f))); ok(!tot.length, "im Vorrat steht nichts, was es nicht gibt", tot.join(", "));
ok(lies("app/fassung.mjs").includes(`'${JSON.parse(lies("package.json")).version}'`), "package.json und app/fassung.mjs nennen dieselbe Fassung");
ok(JSON.parse(lies("manifest.webmanifest")).icons.every((i) => existsSync(join(W, i.src))), "jedes Symbol aus dem Manifest gibt es");
console.log(`Rechnen: ${gut} grün, ${rot} rot`); process.exit(rot ? 1 : 0);

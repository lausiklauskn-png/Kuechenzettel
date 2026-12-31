/* Bilder der App in Tablet- und Handygröße nach docs/stand/, mit ausgedachten Beispieldaten. Lauf: node tools/bilder.mjs [ordner] */
import { mkdirSync } from "node:fs";
import { starten } from "../tests/_browser.mjs";
const ZIEL = process.argv[2] || "docs/stand/etappe-1"; mkdirSync(ZIEL, { recursive: true });
const { browser, basis, ende } = await starten();
const GROESSEN = [["tablet", 1100, 800], ["handy", 390, 844], ["klein", 320, 640]];
const FOTO = (() => "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="640" height="400" fill="#9fd4e8"/><circle cx="480" cy="110" r="50" fill="#fff3c4"/><path fill="#5fa99a" d="m0 280 160-120 124 100 116-76 240 140v76H0z"/></svg>'))();
try { await Promise.all(GROESSEN.map(async ([n, w, h]) => {
  const p = await (await browser.newContext({ viewport: { width: w, height: h }, locale: "de-DE", timezoneId: "Europe/Berlin", deviceScaleFactor: n === "klein" ? 1 : 1.5, hasTouch: n !== "tablet" })).newPage();
  p.on("pageerror", (e) => console.log(n, "FEHLER", e.message)); p.on("console", (m) => m.type() === "error" && console.log(n, "Konsole:", m.text()));
  await p.goto(basis); await p.waitForFunction(() => window.__nb);
  const bild = async (name) => { await p.waitForTimeout(250); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) console.log(n, name, "ragt hinaus:", o); await p.screenshot({ path: `${ZIEL}/${n}-${name}.jpg`, type: "jpeg", quality: 78 }); };
  await bild("00-leer");
  await p.evaluate(async (foto) => { const { ablegen, verkleinern } = await import("./app/notizen.mjs"), { dateiRein } = await import("./app/speicher.mjs"), { iso, plusTage } = await import("./app/basis.mjs"), { einkaufSatz } = await import("./app/einkauf.mjs"), { buchen } = await import("./app/geld.mjs");
    for (const [titel, cent] of [["Tanken", -5210], ["Rossmann", -1895], ["Bäcker", -780], ["Supermarkt", -6340], ["Gehalt", 215000]]) buchen({ titel, cent });
    __nb.Z.gemerkt = [["Kartoffelsuppe", 4, [["1", "kg", "Kartoffeln"], ["2", "", "Möhren"], ["1", "", "Zwiebel"], ["200", "g", "Schmand"]]], ["Bandnudeln mit Lachs", 2, [["250", "g", "Bandnudeln"], ["300", "g", "Lachs"]]]].map(([name, servings, l], i) => ({ id: "g" + i, name, servings, ings: l.map(([amt, unit, name]) => ({ amt, unit, name })), steps: [] }));
    const i = new Image(); i.src = foto; await i.decode(); const c = document.createElement("canvas"); c.width = 640; c.height = 400; c.getContext("2d").drawImage(i, 0, 0); await dateiRein("foto1", { blob: await verkleinern(await new Promise((g) => c.toBlob(g))), name: "a.jpg", neu: 1 });
    ablegen({ t: "Paketnummer nachsehen" }); ablegen({ art: "Tagebuch", t: "Heute endlich den Keller aufgeräumt. Drei Kisten weniger." }); ablegen({ art: "Termin", t: "Zahnarzt", tag: iso(plusTage(3)), zeit: "14:30" }); ablegen({ t: "Maße Regal\n120 cm breit, 38 cm tief\nBohrer 8 mm nehmen" }); ablegen({ art: "Erinnerung", t: "Jens anrufen", tag: iso(plusTage(1)), zeit: "09:00" }); ablegen({ art: "Erinnerung", t: "Müll rausbringen", tag: iso(new Date()), zeit: "00:01" }); ablegen({ t: "Ideen für den Ausflug\nWanderweg am See, Picknick mitnehmen", bilder: ["foto1"] });
    einkaufSatz("10 Eier, zwei Liter Milch, 500 Gramm Hackfleisch und Tomaten"); einkaufSatz("Einkaufszettel bei Rossmann: Zahnpasta und zwei Duschgel"); einkaufSatz("hake Milch ab"); }, FOTO);
  for (const [k, z] of [["01-start", "start"], ["02-notizen", "notizen"], ["04-kalender", "kalender"], ["05-einkauf", "einkauf"], ["08-portemonnaie", "geld"], ["10-rechner", "rechner"], ["13-einstellungen", "einstellungen"], ["14-papierkorb", "papierkorb"]]) { await p.evaluate((z) => __nb.buehne.geh(z), z); await bild(k); }
  await p.evaluate(() => { __nb.buehne.geh("notizen"); __nb.sprechFenster({ gleich: false }); }); await bild("03-sprechen");
  await p.keyboard.press("Escape"); await p.click('[data-a=neu]'); await p.fill("#ntext", "Erinnere mich morgen um 9 Uhr, Jens anzurufen"); await bild("06-schreiben"); await p.keyboard.press("Escape");
  await p.evaluate(() => __nb.buehne.geh("einkauf")); await p.click('[data-a=ekstift]'); await bild("07-aendern"); await p.keyboard.press("Escape");
  await p.click("[data-a=rezepte]"); await p.click("[data-k=gemerkt]"); await bild("09-rezepte"); await p.click("#rztreffer .zeile"); await bild("09-rezept"); await p.click("[data-a=rzdrauf]"); await bild("09-zettel");
  await p.evaluate(() => { __nb.Z.blaetter = [{ id: "b1", neu: 1, geaendert: 1, st: [{ id: "s1", a: "t", x: 7, y: 6, b: 86, t: "Notizen vom Gespräch" }, { id: "s2", a: "t", x: 7, y: 14, b: 60, t: "Angebot bis Freitag prüfen\nZwei Fotos beilegen\nAls PDF an Frau Muster senden" }, { id: "s3", a: "b", x: 50, y: 32, b: 40, bild: "foto1", v: 0.625 }] }, { id: "b2", neu: 1, geaendert: 1, st: [{ id: "s4", a: "t", x: 7, y: 6, b: 86, t: "Packliste" }] }]; __nb.S.blatt = "b1"; __nb.buehne.geh("blatt"); }); await bild("11-blatt");
  await p.setInputFiles("#blattfoto", "tests/fotos/foto05.jpg"); await p.waitForSelector(".ecke"); await bild("11-ecken"); await p.keyboard.press("Escape"); await p.setInputFiles("#blattfoto", "tests/fotos/foto07.jpg"); await p.waitForSelector("[data-a=fotoauf]"); await bild("11-gerade"); await p.keyboard.press("Escape"); await p.click("[data-a=blspeichern]"); await bild("11-speichern"); await p.keyboard.press("Escape");
  await p.evaluate(() => __nb.buehne.geh("geld")); await p.click("[data-a=eintragen]"); await bild("08-eintragen"); await p.keyboard.press("Escape");
  await p.evaluate(() => __nb.buehne.geh("start")); await p.click("#mehrknopf"); await bild("12-leiste"); await p.keyboard.press("Escape"); await p.click("#glockenknopf"); await bild("15-glocke"); await p.keyboard.press("Escape");
  await p.evaluate(() => __nb.buehne.geh("einstellungen")); await p.click('[data-a=recht]'); await p.waitForSelector(".recht"); await bild("16-recht"); await p.keyboard.press("Escape"); await p.click('[data-a=sprechwahl]'); await p.waitForSelector("#sprich"); await bild("17-spracherkennung"); await p.keyboard.press("Escape");
  await p.click('[data-a=nachrichten]'); await p.waitForSelector("#suP"); await bild("18-nachrichten");
})); } finally { await browser.close(); ende(); }
console.log("Bilder in", ZIEL);

/* Die App im echten Browser: schreiben, sprechen (Erkennung gestellt), Kalender, Einkauf, Papierkorb, Sicherung, Umzug, offline.
 * NICHT geprüft: echtes Mikrofon, echtes Gerät, Kalender-App von Android. Lauf: node tests/app.test.mjs · GEGEN=1…6 nimmt je eine Zusicherung weg (dann muss es rot werden). */
import { starten } from "./_browser.mjs";
const GEGEN = process.env.GEGEN || ""; let gut = 0, rot = 0; const ok = (b, t, x = "") => { if (b) gut++; else { rot++; console.error("  ✗ " + t, x); } };
const { browser, basis, ende } = await starten();
const STELLEN = { 1: ["app/speicher.mjs", "await schreib('stand', k, structuredClone(w));", ""], 2: ["app/umzug.mjs", "if (Z.wahl.umgezogen) return 0;", ""], 3: ["app/einkauf.mjs", "const nurBei = !m && BEI.exec(text);", "const nurBei = null;"], 4: ["app/notizen.mjs", "if (termin && !N.tag) {", "if (false) {"], 5: ["app/basis.mjs", "'&lt;'", "'<'"], 6: ["app/sicherung.mjs", "(x.geaendert || 0) > (h.geaendert || 0)", "true"] };
async function neu(opt = {}, vorher) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "de-DE", timezoneId: "Europe/Berlin", serviceWorkers: "block", acceptDownloads: true, ...opt }), p = await c.newPage(); p.fehler = []; p.setDefaultTimeout(12000); p.on("pageerror", (e) => p.fehler.push(e.message));
  if (GEGEN) { p.setDefaultTimeout(6000); const [d, a, b] = STELLEN[GEGEN]; await c.route("**/" + d, async (r) => { const a_ = await r.fetch(), t = await a_.text(); if (!t.includes(a)) throw new Error("Toter Anker " + GEGEN); r.fulfill({ response: a_, body: t.replace(a, b) }); }); }
  /* gestellte Spracherkennung: sagt der Reihe nach, was in __sag steht */
  await c.addInitScript(() => { window.__sag = []; window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { const s = window.__sag.shift(); this._t = setTimeout(() => { if (s) { const r = [{ transcript: s, confidence: 0.9 }]; r.isFinal = true; this.onresult?.({ resultIndex: 0, results: [r] }); } this._t = setTimeout(() => this.onend?.(), s ? 100 : 400); }, 60); } stop() { clearTimeout(this._t); setTimeout(() => this.onend?.(), 10); } abort() { clearTimeout(this._t); } }; });
  if (vorher) await c.addInitScript(vorher); await p.goto(basis); await p.waitForFunction(() => window.__nb); return p;
}
const ruhe = (p) => p.waitForTimeout(150), laden = async (p) => { await ruhe(p); await p.reload(); await p.waitForFunction(() => window.__nb); };
const text = (p, s) => p.locator(s).allTextContents().then((l) => l.map((t) => t.trim()));
try {
  await Promise.all([
  (async () => { /* Notizen und Kalender */
    const p = await neu(); await p.fill("[data-form=schnell] input", "Paketnummer <b>nachsehen</b>"); await p.press("[data-form=schnell] input", "Enter"); await p.waitForSelector(".zettel");
    ok((await p.textContent(".zettel strong")) === "Paketnummer <b>nachsehen</b>" && !(await p.$(".zettel strong b")), "Text bleibt Text");
    await laden(p); ok((await p.$$(".zettel")).length === 1, "die Notiz ist nach dem Neuladen noch da");
    await p.fill("[data-form=schnell] input", "Erinnere mich morgen um 9 Uhr, Jens anzurufen"); await p.press("[data-form=schnell] input", "Enter"); await p.waitForSelector(".kgitter");
    ok((await text(p, ".liste .mitte strong")).join() === "Jens anrufen" && /09:00/.test(await p.textContent(".liste")), "die Erinnerung steht von selbst im Kalender");
    await p.click('[data-a=neu][data-art=Termin]'); await p.fill("#ntext", "Elternabend"); await p.fill("#ntag", ""); await p.click('[data-a=nok]'); ok(!!(await p.$("#ntext")), "ohne Tag wird kein Termin abgelegt");
    await p.fill("#ntag", "2027-03-01"); await p.fill("#nzeit", "19:00"); await p.click('[data-a=nok]'); await p.waitForSelector(".kgitter"); ok(/März 2027/.test(await p.textContent(".kalkopf")) && (await text(p, ".liste .mitte strong")).includes("Elternabend"), "der Kalender springt zum neuen Termin");
    for (const k of ["Tag", "Woche", "2 Wochen", "3 Wochen", "Monat", "Jahr"]) { await p.click(`[data-a=kalart][data-k="${k}"]`); if (k !== "Tag" && k !== "Jahr") ok((await p.$$(".ktag.wahl")).length === 1, `Ansicht ${k} zeigt den gewählten Tag`); } await p.click('[data-a=kalart][data-k=Monat]');
    const [d] = await Promise.all([p.waitForEvent("download"), p.click("[data-a=kalverb]").then(() => p.click("[data-a=kalraus]"))]); const ics = await (await import("node:fs/promises")).readFile(await d.path(), "utf8"); ok(/SUMMARY:Jens anrufen/.test(ics) && /SUMMARY:Elternabend/.test(ics), "die Kalenderdatei trägt beide Einträge");
    const fremd = { name: "k.ics", mimeType: "text/calendar", buffer: Buffer.from("BEGIN:VCALENDAR\nBEGIN:VEVENT\nUID:f1\nDTSTART;VALUE=DATE:20270302\nSUMMARY:Müllabfuhr\nEND:VEVENT\nEND:VCALENDAR") }; for (let i = 0; i < 2; i++) { await p.setInputFiles("#icsdatei", fremd); await ruhe(p); }
    ok(await p.evaluate(() => __nb.Z.notizen.filter((n) => n.t === "Müllabfuhr").length) === 1, "zweimal eingelesen steht der Termin einmal da");
    /* Papierkorb */
    await p.evaluate(() => __nb.buehne.geh("notizen")); await p.click('.zettel:has-text("Elternabend")'); await p.click("[data-a=nweg]"); await p.click('#toast button'); ok((await p.$$('.zettel:has-text("Elternabend")')).length === 1, "Rückgängig holt den Zettel zurück");
    await p.click('.zettel:has-text("Elternabend")'); await p.click("[data-a=nweg]"); await p.evaluate(() => __nb.buehne.geh("papierkorb")); await p.click("[data-a=korbleeren]"); await p.click("[data-ja]"); await ruhe(p); await laden(p); ok(await p.evaluate(() => !__nb.Z.notizen.some((n) => n.t === "Elternabend")), "nach dem Leeren ist er endgültig weg");
    ok(!p.fehler.length, "keine Fehler (Notizen)", p.fehler.join(" | "));
  })(),
  (async () => { /* Einkauf und Sprechen */
    const p = await neu(); await p.evaluate(() => { window.__sag.push("Einkaufszettel bei Rossmann", "Shampoo, zwei Zahnbürsten und Küchenrolle"); }); await p.click('#werkleiste [data-ziel=sprechen]');
    await p.waitForFunction(() => __nb.Z.einkauf.eigene.length === 3, null, { timeout: 9000 }).catch(() => {}); await p.keyboard.press("Escape");
    const lad = () => p.evaluate(() => Object.fromEntries([...document.querySelectorAll(".laden")].map((l) => [l.dataset.laden, [...l.querySelectorAll("[data-zeile]")].map((z) => z.querySelector(".was").textContent.trim() + "|" + z.querySelector("b").textContent)])));
    let l = await lad(); ok(l.Rossmann?.length === 3 && l.Rossmann.includes("Zahnbürsten|2") && !l.Supermarkt.length, "erst der Laden, dann die Sachen, gesprochen", JSON.stringify(l));
    const sag = (t) => p.evaluate(async (t) => { const { einkaufSatz } = await import("./app/einkauf.mjs"); const a = einkaufSatz(t); __nb.buehne.zeig(); return a; }, t);
    await sag("Zwei Liter Milch in den Supermarkt"); await sag("bei Aldi: 500 Gramm Hackfleisch und 10 Eier"); l = await lad(); ok(l.Supermarkt.join() === "Milch|2 l" && l.Aldi?.sort().join() === "Eier|10,Hackfleisch|500 g", "Mengen und Maße wie im Rezeptbuch, neuer Laden", JSON.stringify(l));
    await sag("Hake Milch ab"); ok(await p.evaluate(() => document.querySelector('[data-laden=Supermarkt] .ez').classList.contains("ok")), "„Hake Milch ab“");
    await p.click('[data-laden=Aldi] [aria-label="Eier ändern"]'); await p.fill(".ekform [name=zahl]", "6"); await p.selectOption(".ekform [name=einheit]", "Packung|Packungen"); await p.click(".ekform .nk"); l = await lad(); ok(l.Aldi.includes("Eier|6 Pck."), "Zahl und Einheit ändern", l.Aldi.join());
    await p.fill('[data-form=ekneu][data-laden=Rossmann] input', "bei Rossmann"); await p.press('[data-form=ekneu][data-laden=Rossmann] input', "Enter"); ok((await lad()).Rossmann.length === 3, "„bei Rossmann“ allein ist keine Ware");
    await p.click('[data-laden=Rossmann] [aria-label="Shampoo entfernen"]'); await p.click("#toast button"); ok((await lad()).Rossmann.length === 3, "Entfernen lässt sich zurücknehmen");
    await p.click('[data-a=ladenmehr][data-laden=Aldi]'); await p.click("[data-a=ladenweg]"); await p.click("[data-ja]"); l = await lad(); ok(!l.Aldi && l.Supermarkt.length === 3, "Laden weg, seine Sachen bleiben", JSON.stringify(l));
    await p.click("[data-a=ekraeumen]"); await laden(p); await p.evaluate(() => __nb.buehne.geh("einkauf")); l = await lad(); ok(l.Supermarkt.length === 2 && l.Rossmann.length === 3, "Abgehaktes weg, alles andere gespeichert", JSON.stringify(l));
    ok(!p.fehler.length, "keine Fehler (Einkauf)", p.fehler.join(" | "));
  })(),
  (async () => { /* Ziehen mit der Maus */
    const p = await neu({ viewport: { width: 1180, height: 820 } }); await p.evaluate(async () => { const { einkaufSatz } = await import("./app/einkauf.mjs"); einkaufSatz("Milch"); einkaufSatz("bei dm: Seife"); __nb.buehne.geh("einkauf"); });
    const z = async (a, b, dx = 0, g = 60) => { const v = await p.locator(a).boundingBox(), n = await p.locator(b).boundingBox(); await p.mouse.move(v.x + g, v.y + 20); await p.mouse.down(); await p.mouse.move(v.x + 90, v.y + 30, { steps: 3 }); await p.mouse.move(n.x + 60 + dx, n.y + 20, { steps: 6 }); await p.mouse.up(); await ruhe(p); };
    await z('[data-laden=Supermarkt] [data-zeile]', '[data-laden=Dm] .lkopf'); ok((await p.$$('[data-laden=Dm] [data-zeile]')).length === 2, "eine Zeile in den anderen Laden ziehen");
    const vor = await p.evaluate(() => [...document.querySelectorAll("#werkleiste .werk")].map((x) => x.dataset.ziel)); await z("#werkleiste [data-ziel=einkauf]", "#werkleiste [data-ziel=notizen]", -58, 20); const nach = await p.evaluate(() => [...document.querySelectorAll("#werkleiste .werk")].map((x) => x.dataset.ziel)); ok(nach[0] === "einkauf" && nach.length === vor.length, "Knöpfe in der Leiste verschieben", nach.join());
    await laden(p); ok(await p.evaluate(() => document.querySelector("#werkleiste .werk").dataset.ziel) === "einkauf", "die Leiste bleibt so");
    await p.click("[data-a=nav]"); ok(await p.evaluate(() => document.body.classList.contains("nav-zu")), "Seitenleiste klappt ein"); ok(!p.fehler.length, "keine Fehler (Ziehen)", p.fehler.join(" | "));
  })(),
  (async () => { /* Umzug aus dem Küchenzettel */
    const p = await neu({}, () => { if (!localStorage.kz_recipes) localStorage.kz_recipes = JSON.stringify([{ id: "z4", name: "Grießbrei mit Zimt", cat: "Süßes", ing: ["500 ml Milch", "60 g Grieß", "2 EL Zucker", "Zimt", "1 Apfel"], steps: ["Milch erhitzen, Grieß einrühren.", "Quellen lassen.", "Mit Zimt & Apfelspalten servieren."] }, { id: "z99", name: "Omas Eintopf", cat: "Suppen", time: "60 Min", ing: ["500 g Möhren"], steps: ["Alles kochen."], img: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==" }]); });
    ok((await text(p, ".zettel strong")).join() === "Omas Eintopf" && /500 g Möhren/.test(await p.textContent(".zettel p")), "eigene Rezept-Zettel ziehen um, Beispiele nicht"); ok(await p.evaluate(() => JSON.parse(localStorage.kz_recipes).length) === 2, "der alte Eintrag bleibt liegen");
    await p.waitForSelector(".zettel img[src^=blob]"); ok(true, "das Foto kommt mit"); await p.evaluate(async () => { const { ablegen } = await import("./app/notizen.mjs"); ablegen({ ...__nb.Z.notizen[0], t: "Omas Eintopf, geändert" }); }); await laden(p); ok(await p.evaluate(() => __nb.Z.notizen.length) === 1, "der Umzug läuft nur einmal");
    /* Sicherung */
    await p.evaluate(() => __nb.buehne.geh("einstellungen")); const [d] = await Promise.all([p.waitForEvent("download"), p.click("[data-a=sichern]")]), pfad = await d.path(), q = await neu(); await q.setInputFiles("#sicherungsdatei", { name: "s.json", mimeType: "application/json", buffer: await (await import("node:fs/promises")).readFile(pfad) }); await q.waitForSelector(".zettel img[src^=blob]"); ok((await q.textContent(".zettel strong")) === "Omas Eintopf, geändert", "die Sicherung kommt auf einem anderen Gerät an, mit Bild");
    await p.evaluate(async () => { const { ablegen } = await import("./app/notizen.mjs"); ablegen({ ...__nb.Z.notizen[0], t: "Noch neuer" }); }); await p.setInputFiles("#sicherungsdatei", { name: "s.json", mimeType: "application/json", buffer: await (await import("node:fs/promises")).readFile(pfad) }); await ruhe(p); ok(await p.evaluate(() => __nb.Z.notizen[0].t) === "Noch neuer", "eine alte Sicherung überschreibt nichts Neueres");
    await p.setInputFiles("#sicherungsdatei", { name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") }); await p.waitForFunction(() => /keine Sicherung/.test(document.querySelector("#toast").textContent)); ok(true, "eine fremde Datei wird abgelehnt"); ok(!p.fehler.length && !q.fehler.length, "keine Fehler (Umzug)", p.fehler.join(" | "));
  })(),
  (async () => { /* Foto, Fälliges, Mikrofon-Knopf */
    const p = await neu(); await p.evaluate(() => __nb.buehne.geh("notizen")); await p.click("[data-a=neu]"); await p.setInputFiles("#kamera", { name: "f.png", mimeType: "image/png", buffer: (await import("node:fs")).readFileSync(new URL("../icons/icon-512.png", import.meta.url)) }); await p.waitForSelector("#nbilder img[src]"); await p.click("[data-a=nok]"); await p.waitForSelector(".zettel img[src]"); ok((await p.textContent(".zettel strong")) === "Foto", "ein Foto allein ist eine Notiz"); await laden(p); await p.waitForSelector(".zettel img[src]"); ok(true, "das Foto ist nach dem Neuladen da");
    await p.evaluate(async () => { const { ablegen } = await import("./app/notizen.mjs"), { iso } = await import("./app/basis.mjs"); ablegen({ art: "Erinnerung", t: "Tabletten", tag: iso(new Date()), zeit: "00:00" }); }); await laden(p); ok(await p.textContent(".gzahl") === "1" && /Tabletten/.test(await p.textContent("#toast")), "Fälliges läutet an der Glocke"); await p.click("#glockenknopf"); await p.click(".menuefl .haken"); ok(await p.evaluate(() => __nb.Z.notizen.find((n) => n.t === "Tabletten").ok) && !(await p.$(".gzahl")), "Abhaken an der Glocke");
    await p.keyboard.press("Escape"); const m = await p.locator("#mikfrei").boundingBox(); await p.mouse.move(m.x + 20, m.y + 20); await p.mouse.down(); await p.mouse.move(120, 400, { steps: 5 }); await p.mouse.up(); await laden(p); const n = await p.locator("#mikfrei").boundingBox(); ok(Math.abs(n.x - 100) < 4 && Math.abs(n.y - 380) < 4, "das schwebende Mikrofon bleibt, wo man es hinschiebt", JSON.stringify(n)); ok(!(await p.$(".fenster")), "Schieben öffnet nichts"); ok(!p.fehler.length, "keine Fehler (Foto)", p.fehler.join(" | "));
  })(),
  (async () => { if (GEGEN) return; /* offline */
    const p = await neu({ serviceWorkers: "allow" }); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller); await p.context().setOffline(true); await p.reload(); await p.waitForFunction(() => window.__nb); await p.evaluate(() => __nb.buehne.geh("einstellungen")); await p.click("[data-a=nachrichten]"); await p.waitForSelector("#suP"); ok(!p.fehler.length, "ohne Netz geht alles auf, auch die Nachrichten", p.fehler.join(" | "));
  })(),
  ]);
} catch (e) { rot++; console.error(e); } finally { await browser.close(); ende(); }
console.log(`App im Browser: ${gut} grün, ${rot} rot`); process.exit(rot ? 1 : 0);

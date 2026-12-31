/* Die Sicherung der Kennung, mit den echten Modulen: der neue Dateiname, alte Dateien gehen weiter, und in der Android-App kommt die Datei wirklich an.
 * Lauf: node tests/sicherung.test.mjs · GEGEN=1…4 nimmt je eine Zusicherung weg, dann muss die Probe rot werden. */
import { readFileSync } from "node:fs";
import { starten, schalter } from "./_browser.mjs";
const GEGEN = process.env.GEGEN || ""; let gut = 0, rot = 0; const ok = (b, t, x = "") => { if (b) gut++; else { rot++; console.error("  ✗ " + t, typeof x === "string" ? x : JSON.stringify(x)); } };
const D = "app/knoten-datei.mjs", STELLEN = { 1: [D, "'$1notizblock-'", "'$1kuechenzettel-'"], 2: [D, "w.currentNode.data = w", "void w"], 3: [D, "if (plugin('AppDatei')) {", "if (false) {"], 4: [D, "vorher === null ? localStorage.removeItem(VERMERK)", "vorher === null ? 0"] };
const { browser, basis, ende } = await starten(); const PW = "mein gutes passwort";
async function neu(geraet) {
  const c = await browser.newContext({ viewport: { width: 1270, height: 800 }, locale: "de-DE", serviceWorkers: "block", acceptDownloads: true }); await schalter(c, { internet: true, knoten: true });
  if (GEGEN) { const [d, a, b] = STELLEN[GEGEN]; await c.route("**/" + d + "*", async (r) => { const x = await r.fetch(), t = await x.text(); if (!t.includes(a)) { console.error("Toter Anker " + GEGEN); process.exit(3); } r.fulfill({ response: x, body: t.replace(a, () => b) }); }); }
  if (geraet) await c.addInitScript(() => { window.__ab = []; window.__ort = "ja"; window.Capacitor = { isNativePlatform: () => true, Plugins: { AppDatei: { speichern: async (o) => { window.__ab.push([o.name, atob(o.b64)]); return { ort: window.__ort }; } } } }; });
  const p = await c.newPage(); p.setDefaultTimeout(GEGEN ? 8000 : 20000); p.on("pageerror", (e) => ok(false, "Skriptfehler", e.message));
  await p.goto(basis); await p.waitForFunction(() => window.__nb && window.KZ_KNOTEN_BEREIT === true, null, { timeout: 30000 }); return p;
}
/* Eine Visitenkarte ohne Netz: der Vektor ist hier egal. */
const spore = (p) => p.evaluate(async () => { const c = window.SBKIM_SIEGEL_WIZ; await SbkimSpore.generateOwnSpore({ domain: c.domain, endpoint: c.endpoint, nodeType: c.nodeType, nodeName: c.nodeName, domainDescription: c.domainDescription, domainKeywords: c.domainKeywords, domainVector: Array.from({ length: 384 }, (_, i) => (i ? 0 : 1)), stammCategories: c.stammCategories, guestCategories: c.guestCategories }); return SbkimSpore.getNodeId(); });
const panel = async (p) => { await p.evaluate(() => { SbkimRendezvousUI.show(); }); await p.locator("#sbkim-rdv-idbox").waitFor(); };
const sichern = async (p) => { await panel(p); await p.locator("#sbkim-rdv-panel button", { hasText: "Sicherung anlegen" }).click(); await p.getByPlaceholder("Passwort", { exact: true }).fill(PW); await p.getByPlaceholder("Passwort wiederholen").fill(PW); await p.locator("#sbkim-rdv-panel button", { hasText: "Datei erzeugen" }).click(); };
const text = (p) => p.evaluate(() => document.getElementById("sbkim-rdv-panel").textContent);
try {
  const p = await neu(), id = await spore(p), [d] = await Promise.all([p.waitForEvent("download"), sichern(p)]), inhalt = readFileSync(await d.path(), "utf8");
  ok(/^sbkim-sicherung-notizblock-\d{4}-\d\d-\d\d.*\.json$/.test(d.suggestedFilename()), "der Dateiname trägt den neuen Namen", d.suggestedFilename()); ok(!/kuechenzettel/i.test(inhalt.slice(0, 200)) && JSON.parse(inhalt), "die Datei ist ganz");
  await p.waitForFunction(() => /Sicherung erzeugt/.test(document.getElementById("sbkim-rdv-panel").textContent)); await p.waitForTimeout(100); ok(!/kuechenzettel/i.test(await text(p)) && /sbkim-sicherung-notizblock-/.test(await text(p)), "auch im Fenster steht der neue Name", (await text(p)).match(/sbkim-sicherung\S*/)?.[0]);
  ok(await p.evaluate(async () => { const { dateiName: n } = await import("./app/knoten-datei.mjs"); return n("kuechenzettel-backup-2026.sbkim.json") + "|" + n("Mein kuechenzettel-Blatt.pdf") + "|" + n("Notizblock_spore_2026.json"); }) === "notizblock-backup-2026.sbkim.json|Mein kuechenzettel-Blatt.pdf|Notizblock_spore_2026.json", "die Sicherung aus dem Siegel ebenso, andere Dateien bleiben, wie sie heißen");
  ok(await p.evaluate(() => window.SBKIM_SIEGEL_WIZ.backupPrefix) === "kuechenzettel-backup", "die Kennung des Merkers „eigener Text“ bleibt");

  /* Eine Datei mit dem alten Namen, auf einem Gerät ohne diese Kennung */
  for (const name of ["sbkim-sicherung-kuechenzettel-2026-10-20.json", "kuechenzettel-backup-2026-10-20T10-00-00-000Z.sbkim.json"]) {
    const q = await neu(); await panel(q); await q.locator("#sbkim-rdv-panel button", { hasText: "Sicherung einspielen" }).click(); await q.locator("#sbkim-rdv-panel input[type=file][accept*=json]").last().setInputFiles({ name, mimeType: "application/json", buffer: Buffer.from(inhalt) }); await q.getByPlaceholder("Passwort der Datei").fill(PW); await q.locator("#sbkim-rdv-panel button", { hasText: /^📥 Einspielen$/ }).click();
    await q.waitForFunction(() => /Sicherung eingespielt|ERSETZT/.test(document.getElementById("sbkim-rdv-panel").textContent)); if (/ERSETZT/.test(await text(q))) await q.locator("#sbkim-rdv-panel button", { hasText: "Ja, ersetzen" }).click();
    await q.waitForFunction(() => /Sicherung eingespielt/.test(document.getElementById("sbkim-rdv-panel").textContent)); ok(await q.evaluate(() => SbkimSpore.getNodeId()) === id, "eine Datei mit altem Namen bringt dieselbe Kennung zurück: " + name); await q.context().close();
  }

  /* Android: kein Herunterladen im Fenster der App, der Speichern-Dialog bekommt die Datei */
  const a = await neu(true); await spore(a); let geladen = 0; a.on("download", () => geladen++); await sichern(a); const da = await a.waitForFunction(() => window.__ab.length && window.__ab[0], null, { timeout: 8000 }).then((h) => h.jsonValue(), () => null);
  ok(da && /^sbkim-sicherung-notizblock-/.test(da[0]) && JSON.parse(da[1]) && !geladen, "in der Android-App geht die Sicherung über den Speichern-Dialog", da?.[0] || "nichts angekommen"); await a.waitForFunction(() => /Gespeichert/.test(document.querySelector("#toast").textContent)).catch(() => ok(false, "die App sagt, dass gespeichert ist"));
  await a.evaluate(() => { localStorage.removeItem("sbkim_backup_made_kuechenzettel"); window.__ort = ""; }); await sichern(a); await a.waitForFunction(() => /Nicht gespeichert/.test(document.querySelector("#toast").textContent)).then(() => ok(true, ""), () => ok(false, "wer abbricht, erfährt, dass nichts gespeichert ist")); ok(await a.evaluate(() => localStorage.getItem("sbkim_backup_made_kuechenzettel")) === null, "wer abbricht, bekommt keinen Vermerk „Letzte Sicherung“");
} catch (e) { rot++; console.error("  ✗ abgebrochen: " + String(e.message).split("\n").slice(0, 4).join(" ")); } finally { await browser.close(); ende(); }
console.log(`Sicherung der Kennung: ${gut} grün, ${rot} rot`); process.exit(rot ? 1 : 0);

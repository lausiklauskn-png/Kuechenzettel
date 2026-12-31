/* Verschlüsselte Nachrichten im Browser: der Weg über „Einstellungen“ führt hin, Einrichten, Sperren und Entsperren gehen, ein Bestand aus der
 * ersten Fassung (kz_state_v1) geht mit demselben Passwort wieder auf, die Ablage trägt keine Etiketten, das Impressum ist offen erreichbar.
 * NICHT geprüft: öffentliche Relais, zweites Gerät, echtes Mikrofon. Lauf: node tests/shell.smoke.mjs */
import { starten } from "./_browser.mjs";
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.error("  ✗ " + m); } };
const { browser, basis, ende } = await starten();
try {
  const page = await (await browser.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } })).newPage(), errors = []; page.setDefaultTimeout(8000); page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(basis); await page.waitForFunction(() => window.__nb); ok((await page.title()) === "Notizblock", "Titel Notizblock");
  const hin = async () => { await page.evaluate(() => __nb.buehne.geh("einstellungen")); await page.click('[data-a=nachrichten]'); };
  await hin(); await page.waitForSelector("#suP"); const pw = "mein gutes passwort"; await page.fill("#suP", pw); await page.click("#suGo"); await page.waitForSelector("#priv.show"); ok(true, "Ersteinrichtung");
  const roh = await page.evaluate(() => localStorage.getItem("kz_state_v1")); const werte = Object.values(JSON.parse(roh || "{}")), rest = werte.reduce((t, f) => (typeof f === "string" ? t.replace(f, "") : t), roh || ""); /* das Chiffrat ist Zufall in Base64, „aes“ steht darin manchmal von selbst */ ok(roh && werte.every((f) => typeof f === "number" || /^[A-Za-z0-9+/]{16,}={0,2}$/.test(f)) && !/jason|sbkim|tresor|priv|pub|AES|PBKDF2/i.test(rest), "lokale Ablage trägt keine Krypto-/Identitäts-Etiketten");
  const key = (await page.textContent("#myKey")).trim(); ok(/^[0-9a-f]{64}$/.test(key), "eigener Schlüssel wird angezeigt");
  await page.click("#pvLock"); ok(!(await page.isVisible("#priv")), "Schließen sperrt"); await page.reload(); await page.waitForFunction(() => window.__nb);
  await hin(); await page.waitForSelector("#ulP"); await page.fill("#ulP", "falsches passwort"); await page.click("#ulGo"); await page.waitForTimeout(500); ok(!(await page.isVisible("#priv")), "falsches Passwort entsperrt nicht");
  await page.fill("#ulP", pw); await page.click("#ulGo"); await page.waitForSelector("#priv.show"); ok((await page.textContent("#myKey")).trim() === key, "nach dem Neuladen derselbe Schlüssel");
  await page.click("#pvLock"); await page.evaluate(() => __nb.buehne.geh("einstellungen")); await page.click("[data-a=recht]"); const t = await page.textContent(".recht"); ok(/Anbieter/.test(t) && /Ende-zu-Ende/i.test(t) && /Google/.test(t) && /huggingface/.test(t), "Impressum und Datenschutz offen erreichbar");
  ok(!errors.length, "keine JS-Fehler (" + errors.join(" | ") + ")");
} catch (e) { fail++; console.error(e); } finally { await browser.close(); ende(); }
console.log(`Nachrichten im Browser: ${pass} grün, ${fail} rot`); process.exit(fail ? 1 : 0);

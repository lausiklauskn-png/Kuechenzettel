/*
 * Knoten-Probe (Notizblock) — der SBKIM-Andock (Sammel-Brief 2026-10-15, Schritt 4b).
 *
 * Teil 1 ohne Browser: 13 Module byte-gleich mit Sage, Schublade im <head>,
 * Kette, 05b getrennt, Vorrat, Identität ohne Nutzerdaten.
 * Teil 2 im echten Browser (Chromium): der Knoten startet, das Siegel steht in
 * der Kopfzeile, die Notizen laufen weiter, und beim Laden entsteht kein
 * WebSocket.
 *
 * Gegenprobe: tests/gegenprobe_knoten.mjs nimmt jede Zusicherung einzeln weg.
 * Lauf: node tests/knoten.test.mjs
 */
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { dirname, join, extname } from "node:path";
import { chromium, schalter } from "./_browser.mjs";

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), "..");
let gruen = 0, rot = 0;
function ok(name, bed, extra) {
  if (bed) { gruen++; console.log("  ✓ " + name); }
  else { rot++; console.log("  ✗ ROT " + name + (extra ? " — " + extra : "")); }
}
const lies = (f) => readFileSync(join(WURZEL, f), "utf8");
const sha = (f) => createHash("sha256").update(readFileSync(join(WURZEL, f))).digest("hex");

/* Die 13 Module sind byte-1:1 aus Sage-Protokol/src/modules/. Wer ein Modul neu
   kopiert, zieht hier den Pin nach (tools/kanon-verteilen.mjs tut das selbst). */
const KNOTEN_PINS = {
  "modules/01_storage.js": "3dc4f59dac4b5aaa30ae3ecec80f0ec8d8d0807426d733c5c43d32eb9dd42b8d",
  "modules/02_spore.js": "97c079cf13ef6ffa0d1b3842c4ff42f735b95c58fc47834b22ee963d31a354c2",
  "modules/03_embedding.js": "378a9f044c465de7ddb8619b5e2a673fd5416beab82b0ca166ebbefa060358f3",
  "modules/04_match.js": "f841282ee86ec6081bc07236c5c4beca2ec9d649ed89c1a14e01b4925bd335fa",
  "modules/05_anastomose.js": "865cfd97ce64ec40586fff8b1d6496d5f608a79b14650dc111c54ad1d28e44ca",
  "modules/05b_nostr_relay.js": "37eee5b196b3efad57131edd1cc3c0ee23acb97b5ca40740d6a0771db4b4a421",
  "modules/07_apoptose.js": "0acdd6ab2d95e131fa6953061cc0e95a2396e05fff091a7dc690b2668a4c035a",
  "modules/15_membran.js": "6e649fdbee9d7a01ab9411d14cb3c3aaf7a3bda9c081415447e657c689dd504c",
  "modules/16_siegel.js": "d26a262f593a75c44d22377059d4d076e4455e9f6bcc68b0c2ea992cd3380d37",
  "modules/16b_andock_wizard.js": "27f95d2fa932d326f7794ffb712df40f17ae5a1859e9f78b187343d7e80e799c",
  "modules/23_rendezvous.js": "0c33eb50a1b5bb1b7f7279cd056265995c71f7c6cbbaeb13346a1f2c9654d0df",
  "modules/23_rendezvous_ui.js": "088e9bda631ced56bcff795338be8f9fbcda7f6bbdfb425dcb40336f187bb4d7",
  "modules/noble-secp256k1.js": "8f3879ca422c4fdfe7ca0361688636fa7cc550a59bd94d512ed6ec79aa3d55d1"
};

const seite = lies("index.html"), sw = lies("sw.js"), glue = lies("assets/sbkim-init.js");
const vSeite = [...new Set((seite.match(/(?:sbkim-init|05b_nostr_relay|sbkim)\.(?:js|css)\?v=(\d+)/g) || []).map((x) => x.split("=")[1]))];
const core = (sw.match(/const SHELL = \[([\s\S]*?)\];/) || [])[1].match(/"([^"]+)"/g).map((x) => x.slice(1, -1).replace(/^\.\//, ""));

console.log("── Teil 1 · ohne Browser");
{
  const falsch = Object.keys(KNOTEN_PINS).filter((f) => !existsSync(join(WURZEL, f)) || sha(f) !== KNOTEN_PINS[f]);
  ok("K1 die 13 Module sind byte-gleich mit Sage", falsch.length === 0, falsch.join(", "));
  ok("K2 Modul 23 trägt S1 (unsignierte Fragen höchstens 2 je Minute)", /var RDV_QUERY_UNSIGNED_MAX_PER_MIN = 2;/.test(lies("modules/23_rendezvous.js")));
  const kopf = seite.split("</head>")[0];
  const suffixAt = kopf.search(/<script>\s*window\.SBKIM_DB_SUFFIX\s*=\s*"kuechenzettel"\s*;?\s*<\/script>/);
  const erstesSkript = kopf.search(/<script(?![^>]*>\s*window\.SBKIM_DB_SUFFIX)/);
  ok("K3 Schublade „kuechenzettel“ steht im <head> vor jedem anderen Skript", suffixAt >= 0 && (erstesSkript < 0 || suffixAt < erstesSkript), suffixAt + "/" + erstesSkript);
  ok("K4 Klebstoff nutzt dieselbe Schublade", /dbSuffix:\s*"kuechenzettel"/.test(glue));
  const kette = (glue.match(/var KANON = \[([\s\S]*?)\n\s*\];/) || [])[1] || "";
  const glieder = kette.split("\n").map((z) => z.replace(/\/\/.*$/, "").trim()).filter((z) => z.startsWith("["));
  const ohneKomma = glieder.slice(0, -1).filter((z) => !z.endsWith(","));
  ok("K5 zwischen den Kettengliedern steht je ein Komma", glieder.length > 0 && ohneKomma.length === 0, "ohne Komma: " + ohneKomma.join(" | "));
  const namen = glieder.map((z) => (z.match(/"([^"]+\.js)"/) || [])[1]);
  const pflicht = Object.keys(KNOTEN_PINS).filter((f) => !/noble|05b_/.test(f)).concat(["assets/siegel-inhalt.js"]);
  ok("K6 die Kette lädt jedes Pflicht-Modul (ohne 05b) und die Identität", pflicht.every((f) => namen.includes(f)), pflicht.filter((f) => !namen.includes(f)).join(", "));
  const vKette = (glue.match(/var V = "\?v=(\d+)";/) || [])[1];
  ok("K7 Kette, Seite und Vorrat tragen dieselbe ?v=", vSeite.length === 1 && vKette === vSeite[0] && core.includes("modules/01_storage.js?v=" + vKette), vKette + " / " + vSeite.join(","));
  ok("K8 05b kommt als ES-Modul aus dem Klebstoff, NICHT in der Kette und nicht in der Seite", /s\.type = "module"; s\.src = "\.\/modules\/05b_nostr_relay\.js" \+ V;/.test(glue) && !/05b_/.test(kette) && !/src="[^"]*modules\//.test(seite));
  ok("K9 kein Modul 17 (feste Leiste in der Kopfzeile)", !/17_/.test(kette) && !/17_/.test(seite) && !existsSync(join(WURZEL, "modules/17_floating_widget.js")));
  ok("K10 die Identität steht vor dem Andock-Werkzeug", namen.indexOf("assets/siegel-inhalt.js") >= 0 && namen.indexOf("assets/siegel-inhalt.js") < namen.indexOf("modules/16b_andock_wizard.js"));
  const fehlt = Object.keys(KNOTEN_PINS).concat(["assets/sbkim-init.js", "assets/siegel-inhalt.js", "assets/sbkim.css", "sicherheit.html"])
    .filter((f) => !core.some((u) => u.split("?")[0] === f));
  ok("K11 jedes Modul, Klebstoff, Identität, Stil und sicherheit.html stehen im Vorrat", fehlt.length === 0, fehlt.join(", "));
  ok("K12 noble steht ohne ?v= im Vorrat (05b holt es per import ohne Zusatz)", core.includes("modules/noble-secp256k1.js"));
  ok("K13 Cache erhöht (kuechenzettel-v12 oder später)", Number((sw.match(/CACHE_VERSION = "kuechenzettel-v(\d+)"/) || [])[1]) >= 12);
  ok("K14 keine fremde Herkunft (allowedOrigins leer)", /allowedOrigins:\s*\[\]/.test(glue));
  ok("K15 Siegel-Band „NOTIZBLOCK“ im Badge-Platz der Kopfleiste", /ribbonText:\s*"NOTIZBLOCK"/.test(glue) && /badgeSelector:\s*"#siegel-platz"/.test(glue));
  ok("K16 beim Start keine Identität erzwungen (kein ensureIdentity)", !/ensureIdentity\s*\(/.test(glue.replace(/\/\*[\s\S]*?\*\//g, "")));
  ok("K17 Gerätename über den Klebstoff ins Verbinden-Panel, nur als Text", /setAttribute\("data-sbkim-geraetename"/.test(glue) && /getElementById\("sbkim-rdv-panel"\)/.test(glue) && !/innerHTML/.test(glue));
  const leiste = ['id="netzleiste"', 'id="lamp-alive"', 'id="lamp-traffic"', 'id="lamp-fremd"', 'id="siegel-platz"', "data-sbkim-mycel-platz"];
  ok("K18 die Kopfleiste trägt Lampen, Siegel-Platz und Mycel-Platz", leiste.every((x) => seite.includes(x)), leiste.filter((x) => !seite.includes(x)).join(", "));
  ok("K19 sicherheit.html liegt neben der Seite (sonst 404 hinter „Ausführlich erklärt“)", existsSync(join(WURZEL, "sicherheit.html")) && /iframe\.src = "sicherheit\.html"/.test(lies("modules/16b_andock_wizard.js")));
  const fenster = {}; new Function("window", lies("assets/siegel-inhalt.js"))(fenster);
  const W = fenster.SBKIM_SIEGEL_WIZ || {};
  const d = String(W.domainDescription || "");
  ok("K20 Beschreibung beginnt mit dem eigenen Namen und nennt Zweck, SBKIM, Mycel, Sage-Protokol, Knoten", d.startsWith("Notizblock") && ["ZWECK", "SBKIM", "Mycel", "Sage-Protokol", "Knoten"].every((w) => d.includes(w)));
  ok("K21 Beschreibung trägt keine Mailadresse, keine Anschrift, keine Telefonnummer", !/@|\d{5}\s|\+?\d[\d ]{7,}/.test(d));
  ok("K22 Endpunkt ist die eigene Adresse", W.endpoint === "https://lausiklauskn-png.github.io/Notizblock/" && W.nodeName === "Notizblock");
}

let pw;
try { pw = await import("playwright-core"); } catch {
  console.log("⊘ Teil 2 nicht lauffähig: playwright-core fehlt (npm install). " + gruen + " grün · " + rot + " ROT ohne Browser.");
  process.exit(rot ? 1 : 2);
}
const exe = chromium();
if (!exe) { console.log("⊘ Teil 2 nicht lauffähig: kein Chromium gefunden."); process.exit(rot ? 1 : 2); }

const TYP = { ".mjs": "text/javascript", ".webp": "image/webp", ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml" };
const server = createServer((q, a) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = join(WURZEL, p);
  if (!f.startsWith(WURZEL) || !existsSync(f) || /node_modules|\.git/.test(f)) { a.writeHead(404); a.end(); return; }
  a.writeHead(200, { "content-type": TYP[extname(f)] || "application/octet-stream" });
  a.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const BASIS = "http://127.0.0.1:" + server.address().port + "/";
const browser = await pw.chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });

console.log("── Teil 2 · im Browser");
try {
  for (const breite of [1280, 360, 320]) {
    const ctx = await browser.newContext({ viewport: { width: breite, height: 800 } }); await schalter(ctx, { internet: true, knoten: true });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const W = window.WebSocket; window.__wsZahl = 0;
      window.WebSocket = function (...a) { window.__wsZahl++; return new W(...a); }; window.WebSocket.prototype = W.prototype; });
    const fehler = [], fremd = [];
    page.on("pageerror", (e) => fehler.push(String(e)));
    page.on("request", (r) => { if (!r.url().startsWith(BASIS) && !r.url().startsWith("data:")) fremd.push(r.url()); });
    await page.goto(BASIS + "index.html");
    const bereit = await page.waitForFunction(() => window.KZ_KNOTEN_BEREIT === true, null, { timeout: 30000 }).then(() => true, () => false);
    ok(`B1 ${breite}: der Knoten startet (Kette durchgelaufen)`, bereit);
    ok(`B2 ${breite}: die Seite lädt ohne Skriptfehler`, fehler.length === 0, fehler.join(" | ").slice(0, 300));
    const m = await page.evaluate(() => ({
      module: ["SbkimStorage", "SbkimSpore", "SbkimEmbedding", "SbkimMatch", "SbkimAnastomose", "SbkimNostrRelay", "SbkimApoptose",
        "SbkimMembrane", "SbkimSiegel", "SbkimRendezvous", "SbkimRendezvousUI"].filter((g) => !window[g]),
      siegel: !!document.querySelector("#siegel-platz #sbkim-siegel-badge"),
      zettel: document.querySelectorAll("#main .suche").length,
      suffix: window.SBKIM_DB_SUFFIX,
    }));
    ok(`B3 ${breite}: alle Pflicht-Module sind geladen`, m.module.length === 0, m.module.join(", "));
    ok(`B4 ${breite}: das Siegel steht im Platz der Kopfleiste`, m.siegel);
    ok(`B5 ${breite}: die App selbst steht`, m.zettel === 1, String(m.zettel));
    const box = await page.evaluate(() => { const r = document.getElementById("lampen").getBoundingClientRect(); return { l: r.left, r: r.right, w: innerWidth }; });
    ok(`B6 ${breite}: die Lampen stehen ganz im Schirm`, box.l >= 0 && box.r <= box.w, JSON.stringify(box));
    const drin = await page.evaluate(() => { const k = document.getElementById("lampen").getBoundingClientRect();
      return [...document.querySelectorAll("#lampen .lamp")].map((l) => l.getBoundingClientRect()).filter((r) => r.width > 0)
        .every((r) => r.left >= k.left - 0.5 && r.right <= k.right + 0.5); });
    ok(`B11 ${breite}: die Lampen passen in ihren Knopf (er erbt nicht die feste Breite der Kopfknöpfe)`, drin);
    const knoepfe = await page.evaluate(() => [...document.querySelectorAll("header.hd > *, header .kopfknoepfe > *, header .werk")].map((e) => { const r = e.getBoundingClientRect(); return { id: e.id || e.className, l: r.left, r: r.right, w: r.width }; }).filter((k) => k.w && (k.r > innerWidth + 0.5 || k.l < -0.5)));
    ok(`B10 ${breite}: kein Teil der Kopfleiste ragt aus dem Schirm`, knoepfe.length === 0, JSON.stringify(knoepfe));
    if (breite < 1100) {
      await page.click("#lampen");
      const auf = await page.evaluate(() => { const r = document.getElementById("netz-mehr").getBoundingClientRect(); return { sichtbar: r.width > 0, l: r.left, r: r.right, w: innerWidth }; });
      ok(`B7 ${breite}: ein Tipp auf die Lampen klappt Siegel und Netz auf, ohne über den Rand`, auf.sichtbar && auf.l >= 0 && auf.r <= auf.w, JSON.stringify(auf));
    }
    await page.waitForTimeout(1500);
    const ws = await page.evaluate(() => window.__wsZahl);
    ok(`B8 ${breite}: beim Laden entsteht kein WebSocket`, ws === 0, ws + " erzeugt");
    ok(`B9 ${breite}: beim Laden kein Abruf außer Haus`, fremd.length === 0, fremd.slice(0, 3).join(", "));
    await ctx.close();
  }

  console.log("── Teil 3 · aus heißt aus, und nichts ungefragt");
  const neu = async (an) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "de-DE", serviceWorkers: "block" }); if (an) await schalter(ctx, an);
    const page = await ctx.newPage(), x = { ctx, page, alle: [], fremd: [], ws: [], rahmen: [], fragen: [], ja: false }; page.setDefaultTimeout(15000);
    page.on("request", (r) => { if (/^https?:/.test(r.url())) x.alle.push(r.url().replace(BASIS, "")); });
    await ctx.route((u) => /^https?:/.test(u.href) && !u.href.startsWith(BASIS), (r) => { x.fremd.push(r.request().url()); r.abort(); });
    /* Ein Relais zum Schein: nimmt an, was kommt, und schreibt es mit */
    await page.routeWebSocket(/^wss?:/, (w) => { x.ws.push(w.url()); w.onMessage((m) => { x.rahmen.push(String(m)); try { const [art, a] = JSON.parse(m); w.send(JSON.stringify(art === "EVENT" ? ["OK", a.id, true, ""] : ["EOSE", a])); } catch { /* kein JSON */ } }); });
    page.on("dialog", (d) => { x.fragen.push(d.message()); x.ja ? d.accept() : d.dismiss(); });
    await page.goto(BASIS + "index.html"); await page.waitForFunction(() => window.__nb); if (an?.knoten) await page.waitForFunction(() => window.KZ_KNOTEN_BEREIT === true); return x;
  };
  for (const an of [null, { internet: true }]) {
    const x = await neu(an); await x.page.waitForTimeout(1500);
    const vomKnoten = x.alle.filter((u) => /^modules\/|siegel-inhalt/.test(u));
    ok(`A1 ab Werk aus${an ? ", Internet an" : ""}: beim Start wird kein einziges Modul des Knotens geladen (${x.alle.length} Abrufe gezählt)`, x.alle.length > 20 && !vomKnoten.length, vomKnoten.join(", "));
    ok(`A2 ab Werk aus${an ? ", Internet an" : ""}: keine Verbindung, nichts zu sehen, keine Ablage`, !x.fremd.length && !x.ws.length && await x.page.evaluate(async () => !document.getElementById("lampen").offsetParent && !(await indexedDB.databases()).some((d) => /sbkim/.test(d.name))), x.fremd.concat(x.ws).join(", "));
    if (an) { await x.page.fill("#suchfeld", "Arzttermin"); await x.page.waitForTimeout(1200); await x.page.press("#suchfeld", "Enter"); await x.page.waitForTimeout(600); ok("A3 die erste Suche lädt kein Sprachmodell", !x.fremd.length, x.fremd.join(", ")); }
    await x.ctx.close();
  }
  {
    const x = await neu({ internet: true, knoten: true }), p = x.page, verbinden = p.locator("#sbkim-rdv-panel button", { hasText: "Mit dem Knotennetz verbinden" });
    await p.evaluate(async () => { await __nb.verarbeite("Notiz: Geheimwort Zwetschgenkern"); await __nb.verarbeite("Termin Quittenbaum morgen um 9 Uhr"); await __nb.verarbeite("12,50 Euro beim Holunderhof ausgegeben"); (await import("./app/einkauf.mjs")).dazu("Sanddornsaft"); });
    await p.evaluate(() => SbkimRendezvousUI.show());
    /* erst ganz ohne Kennung (Modul 23 fragt selbst), dann ohne Visitenkarte */
    await p.evaluate(() => SbkimSpore.getOrCreateIdentity()); await verbinden.click(); await p.locator("#nb-ohne-karte").waitFor({ timeout: 6000 }).catch(() => {});
    const text = await p.evaluate(() => document.getElementById("sbkim-rdv-panel").innerText);
    ok("A4 Verbinden ohne Visitenkarte: ein verständlicher Satz statt der Entwickler-Meldung", /zuerst eine eigene Visitenkarte/.test(text) && !/Callback|Domänen-Stichworte/.test(text) && !x.ws.length, text.slice(-300));
    await p.locator("#nb-ohne-karte button").click(); await p.locator("#sbwiz-s1").waitFor({ state: "visible", timeout: 6000 }).catch(() => {}); ok("A5 der Knopf darunter öffnet die Werkstatt im Siegel", await p.locator("#sbwiz-s2").isVisible());
    await p.locator("#sbwiz-s1").click(); await p.waitForFunction(() => !document.getElementById("sbwiz-s2").disabled); await p.locator("#sbwiz-s2").click(); await p.waitForFunction(() => /ohne Ja/.test(document.getElementById("sbwiz-o2").textContent)).catch(() => {});
    ok("A6 vor dem Sprachmodell wird mit Größe gefragt, nach Nein geht nichts hinaus", x.fragen.length === 1 && /\d+ MB/.test(x.fragen[0]) && !x.fremd.length, JSON.stringify([x.fragen, x.fremd]));
    await p.evaluate(async () => { const c = window.SBKIM_SIEGEL_WIZ; await SbkimSpore.generateOwnSpore({ domain: c.domain, endpoint: c.endpoint, nodeType: c.nodeType, nodeName: c.nodeName, domainDescription: c.domainDescription, domainKeywords: c.domainKeywords, domainVector: Array.from({ length: 384 }, (_, i) => (i ? 0 : 1)), stammCategories: c.stammCategories, guestCategories: c.guestCategories }); for (const d of document.querySelectorAll("dialog[open]")) d.close(); });
    await p.evaluate(() => [...document.querySelectorAll("#sbkim-rdv-panel button")].find((b) => /Mit dem Knotennetz verbinden/.test(b.textContent)).click()); for (let i = 0; i < 100 && !x.rahmen.some((r) => r.startsWith('["EVENT"')); i++) await p.waitForTimeout(100); await p.waitForTimeout(1000);
    ok("A7 mit Visitenkarte verbindet derselbe Knopf, der Hinweis ist weg", x.ws.length > 0 && x.rahmen.some((r) => r.startsWith('["EVENT"')) && !await p.locator("#nb-ohne-karte").count(), x.rahmen.length + " Nachrichten an " + x.ws.length + " Relais");
    /* Auch, was in einer Nachricht noch einmal verpackt ist (Base64) */
    const alles = x.rahmen.join("\n"), innen = (alles.match(/[A-Za-z0-9+/_-]{24,}/g) || []).map((s) => Buffer.from(s, "base64").toString("utf8")).join("\n"), raus = ["Zwetschgenkern", "Quittenbaum", "Holunderhof", "Sanddornsaft", "12,50"].filter((w) => (alles + innen).includes(w));
    ok("A8 kein Wort aus Notizen, Kalender, Portemonnaie und Einkaufszettel geht ans Relais", alles.includes("Notizblock") && !raus.length, raus.join(", ") || "die Visitenkarte selbst fehlt im Mitschnitt");
    await x.ctx.close();
  }
} catch (e) {
  ok("die Probe läuft durch (Absturz: " + String(e && e.message || e).slice(0, 200) + ")", false);
} finally {
  await browser.close().catch(() => {}); server.close();
}
console.log("\n" + gruen + " grün · " + rot + " ROT");
process.exitCode = rot ? 1 : 0;

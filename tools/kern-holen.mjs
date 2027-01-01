/* Zieht den gemeinsamen Rechenkern neu nach kern/ und schreibt die Prüfsummen (kern/HERKUNFT.json, vom Drift-Guard gelesen).
 *  - aus Mein-Rezeptbuch byte-gleich: die Wurzeln unten und alles, was sie selbst holen
 *  - aus der Privaten Akte das Haushaltsbuch (src/haushalt/*.ts): nur die Typen entfernt und die Pfade angepasst, kern/haushalt/*.mjs
 * Lauf: node tools/kern-holen.mjs /pfad/mein-rezeptbuch /pfad/private-akte   (braucht typescript: npm install typescript, oder global) */
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
const W = join(dirname(fileURLToPath(import.meta.url)), ".."), [RB, PA] = process.argv.slice(2); if (!RB || !PA) { console.error("Zwei Pfade nötig: Mein-Rezeptbuch und Private-Akte."); process.exit(1); }
const WURZELN = ["modell/einkauf.mjs", "modell/einkauf-sprache.mjs", "modell/einkauf-teile.mjs", "modell/laeden.mjs", "modell/abteilungen.mjs", "zeit/tag.mjs", "ausgabe/ics.mjs", "oberflaeche/diktat.mjs", "oberflaeche/spracherkennung.mjs",
  "import/web.mjs", "import/bon.mjs", "sicherung/sicherung.mjs", "teilen/qr.mjs", "abgleich/tuer.mjs", "abgleich/regal.mjs", "abgleich/abgleich.mjs"];
const HAUSHALT = ["rechnen", "regeln", "artikel", "bon", "blatt", "liste", "gleich", "gleich-akte"];
const stand = (p) => execFileSync("git", ["-C", p, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(), sha = (t) => createHash("sha256").update(t).digest("hex"), aus = {};
const ablegen = (f, t) => { const z = join(W, "kern", f); mkdirSync(dirname(z), { recursive: true }); writeFileSync(z, t); aus[f] = sha(t); };
/* kern/familie kommt aus der Familienakte und hat sein eigenes Werkzeug (tools/familie-holen.mjs): es bleibt stehen. */
for (const f of readdirSync(join(W, "kern"))) if (f !== "familie") rmSync(join(W, "kern", f), { recursive: true, force: true });
const offen = [...WURZELN], da = new Set();
while (offen.length) { const f = offen.pop(); if (da.has(f)) continue; da.add(f); const t = readFileSync(join(RB, "kern", f)); ablegen(f, t); for (const m of String(t).matchAll(/^(?:import|export)\s[^'"]*?['"](\.[^'"]+\.mjs)['"]|import\(['"](\.[^'"]+\.mjs)['"]\)/gm)) offen.push(posix.join(posix.dirname(f), m[1] || m[2])); }
const wege = [undefined, execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim() + "/"]; let ts; for (const w of wege) try { ts = createRequire(w || import.meta.url)("typescript"); break; } catch { /* nächster Ort */ }
for (const n of HAUSHALT) { const roh = readFileSync(join(PA, "src/haushalt", n + ".ts"), "utf8"); let t = ts.transpileModule(roh, { compilerOptions: { target: "ES2022", module: "ESNext", removeComments: false } }).outputText;
  t = t.replaceAll("../../klone/rezeptbuch/kern/", "../").replace(/(from ["']\.\/[\w-]+)\.ts(["'])/g, "$1.mjs$2"); ablegen(`haushalt/${n}.mjs`, `// Aus der Privaten Akte, src/haushalt/${n}.ts, ohne Typen. Erzeugt von tools/kern-holen.mjs, nicht von Hand ändern.\n${t}`);
  for (const m of t.matchAll(/from ["']\.\/([\w-]+)\.mjs["']/g)) if (!HAUSHALT.includes(m[1])) throw new Error(`haushalt/${n} braucht ${m[1]}`); }
writeFileSync(join(W, "kern/HERKUNFT.json"), JSON.stringify({ "mein-rezeptbuch": stand(RB), "private-akte": stand(PA), dateien: Object.fromEntries(Object.entries(aus).sort()) }, null, 1) + "\n");
console.log(Object.keys(aus).length, "Dateien");

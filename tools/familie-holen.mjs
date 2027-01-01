/* Zieht den Rechenkern der Familientermine aus der Familienakte nach kern/familie/ und schreibt Herkunft und Prüfsummen daneben (vom Drift-Guard gelesen).
 * Genommen wird, was dort eingecheckt ist (HEAD). Geändert wird nur: die Typen fallen weg, aus „.ts“ im Pfad wird „.mjs“.
 * Lauf: node tools/familie-holen.mjs /pfad/meine-familienakte   (Node ab 22.13, sonst nichts) */
import { createHash } from "node:crypto"; import { execFileSync } from "node:child_process"; import { mkdirSync, writeFileSync } from "node:fs"; import { stripTypeScriptTypes } from "node:module"; import { join } from "node:path"; import { fileURLToPath } from "node:url";
const FA = process.argv[2]; if (!FA) { console.error("Pfad zur Familienakte fehlt."); process.exit(1); }
const ZIEL = fileURLToPath(new URL("../kern/familie", import.meta.url)), git = (...a) => execFileSync("git", ["-C", FA, ...a], { encoding: "utf8", maxBuffer: 1e8 }), stand = git("rev-parse", "HEAD").trim(), dateien = {}; mkdirSync(ZIEL, { recursive: true });
for (const n of ["familientermine", "familiengruppe"]) {
  const js = stripTypeScriptTypes(git("show", `HEAD:lib/${n}.ts`)).replace(/(from ["']\.\/[\w-]+)\.ts(["'])/g, "$1.mjs$2"); for (const m of js.matchAll(/from ["']([^"']+)["']/g)) if (m[1] !== "./familientermine.mjs") throw new Error(`${n} braucht ${m[1]}`);
  const t = `// Aus der Familienakte, lib/${n}.ts, ohne Typen. Erzeugt von tools/familie-holen.mjs, nicht von Hand ändern.\n${js}`; writeFileSync(join(ZIEL, `${n}.mjs`), t); dateien[`${n}.mjs`] = createHash("sha256").update(t).digest("hex"); }
writeFileSync(join(ZIEL, "HERKUNFT.json"), JSON.stringify({ quelle: "lausiklauskn-png/meine-familienakte lib/", stand, dateien }, null, 1) + "\n"); console.log(`kern/familie, Stand ${stand}`);

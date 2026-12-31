/* Trägt alle Dateien aus app/ und kern/ in den Vorrat von sw.js ein. Lauf: node tools/vorrat.mjs (danach CACHE_VERSION prüfen) */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const z = (o) => readdirSync(new URL("../" + o, import.meta.url), { recursive: true }).filter((f) => f.endsWith(".mjs")).sort().map((f) => `"./${o}/${f}"`).join(", ");
const p = new URL("../sw.js", import.meta.url), s = readFileSync(p, "utf8"); const n = s.replace(/^ {2}"\.\/app\/.*,$/m, `  ${z("app")},`).replace(/^ {2}"\.\/kern\/.*,$/m, `  ${z("kern")},`); writeFileSync(p, n); console.log(n === s ? "unverändert" : "Vorrat erneuert");

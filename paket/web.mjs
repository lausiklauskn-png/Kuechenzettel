/* Legt den Web-Teil der App zusammen: node paket/web.mjs <ordner>. Derselbe Inhalt wie auf der Seite, ohne Werkzeuge, Proben und Unterlagen. Nichts wird umgeschrieben. */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
export const WURZEL = join(dirname(fileURLToPath(import.meta.url)), "..");
const TEILE = ["index.html", "sicherheit.html", "manifest.webmanifest", "sw.js", "LICENSE", "THIRD_PARTY.md", "app", "assets", "comm-core", "icons", "kern", "modules", "vendor"];
export function web(ziel) {
  ziel = resolve(ziel); if (ziel === resolve(WURZEL)) throw new Error("Nicht in das Repo selbst."); rmSync(ziel, { recursive: true, force: true }); mkdirSync(ziel, { recursive: true });
  for (const t of TEILE) { const von = join(WURZEL, t); if (!existsSync(von)) throw new Error("Fehlt: " + t); cpSync(von, join(ziel, t), { recursive: true }); }
  /* Alles, was die Seite offline können soll (Vorrat in sw.js), muss dabei sein. */
  const liste = [...readFileSync(join(WURZEL, "sw.js"), "utf8").matchAll(/"\.\/([^"?]+)(?:\?[^"]*)?"/g)].map((m) => m[1]).filter((f) => !f.endsWith("/")); if (liste.length < 50) throw new Error("Vorrat nicht lesbar"); const fehlt = liste.filter((f) => !existsSync(join(ziel, f))); if (fehlt.length) throw new Error("Im Paket fehlt: " + fehlt.join(", "));
  let n = 0, b = 0; (function geh(d) { for (const x of readdirSync(d)) { const f = join(d, x), s = statSync(f); if (s.isDirectory()) geh(f); else { n++; b += s.size; } } })(ziel); return { n, mb: (b / 1048576).toFixed(1) };
}
export const fassung = () => JSON.parse(readFileSync(join(WURZEL, "package.json"), "utf8")).version;
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const r = web(process.argv[2] || join(WURZEL, "paket/aus/www")); console.log(`${r.n} Dateien, ${r.mb} MB`); }

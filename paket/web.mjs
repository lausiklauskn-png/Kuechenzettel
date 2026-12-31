/* Legt den Web-Teil der App zusammen: node paket/web.mjs <ordner>. Derselbe Inhalt wie auf der Seite, ohne Werkzeuge, Proben und Unterlagen. Umgeschrieben wird nur das Zeichen: die Apps tragen das Pro-Zeichen (Farbring, innen hell), die Seite im Browser behält das weiße. */
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
export const WURZEL = join(dirname(fileURLToPath(import.meta.url)), "..");
const TEILE = ["index.html", "sicherheit.html", "manifest.webmanifest", "sw.js", "LICENSE", "THIRD_PARTY.md", "app", "assets", "comm-core", "icons", "kern", "modules", "vendor"];
/** Setzt das Pro-Zeichen in Kopf und Symbolen des Pakets. Trifft eine Stelle nicht genau einmal, bricht der Bau ab. */
export function proZeichen(ziel) {
  const seite = join(ziel, "index.html"); let html = readFileSync(seite, "utf8");
  for (const [alt, neu] of [['class="logo" src="./assets/bilder/logo.webp"', 'class="logo" src="./assets/bilder/logo-pro-120.webp"'], ['<link rel="icon" href="./icons/favicon.ico?v=2" sizes="16x16 32x32 48x48"><link rel="icon" href="./icons/favicon-32.png?v=2" type="image/png" sizes="32x32">', '<link rel="icon" href="./assets/bilder/logo-pro-rund.png" type="image/png" sizes="192x192">'], ['<link rel="apple-touch-icon" href="./icons/apple-touch-icon.png?v=2">', '<link rel="apple-touch-icon" href="./assets/bilder/logo-pro-rund.png">']]) {
    if (html.split(alt).length !== 2) throw new Error("Pro-Zeichen nicht gesetzt, index.html hat nicht genau einmal: " + alt); html = html.replace(alt, neu);
  }
  const datei = join(ziel, "manifest.webmanifest"), m = JSON.parse(readFileSync(datei, "utf8")); m.icons = [{ src: "./assets/bilder/logo-pro-rund.png", sizes: "192x192", type: "image/png", purpose: "any" }];
  for (const f of ["logo-pro-120.webp", "logo-pro-rund.png"]) copyFileSync(join(WURZEL, "docs/vorschau/logo", f), join(ziel, "assets/bilder", f));
  writeFileSync(seite, html); writeFileSync(datei, JSON.stringify(m, null, 2) + "\n");
}
export function web(ziel) {
  ziel = resolve(ziel); if (ziel === resolve(WURZEL)) throw new Error("Nicht in das Repo selbst."); rmSync(ziel, { recursive: true, force: true }); mkdirSync(ziel, { recursive: true });
  for (const t of TEILE) { const von = join(WURZEL, t); if (!existsSync(von)) throw new Error("Fehlt: " + t); cpSync(von, join(ziel, t), { recursive: true }); }
  /* Alles, was die Seite offline können soll (Vorrat in sw.js), muss dabei sein. */
  const liste = [...readFileSync(join(WURZEL, "sw.js"), "utf8").matchAll(/"\.\/([^"?]+)(?:\?[^"]*)?"/g)].map((m) => m[1]).filter((f) => !f.endsWith("/")); if (liste.length < 50) throw new Error("Vorrat nicht lesbar"); const fehlt = liste.filter((f) => !existsSync(join(ziel, f))); if (fehlt.length) throw new Error("Im Paket fehlt: " + fehlt.join(", "));
  proZeichen(ziel);
  let n = 0, b = 0; (function geh(d) { for (const x of readdirSync(d)) { const f = join(d, x), s = statSync(f); if (s.isDirectory()) geh(f); else { n++; b += s.size; } } })(ziel); return { n, mb: (b / 1048576).toFixed(1) };
}
export const fassung = () => JSON.parse(readFileSync(join(WURZEL, "package.json"), "utf8")).version;
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const r = web(process.argv[2] || join(WURZEL, "paket/aus/www")); console.log(`${r.n} Dateien, ${r.mb} MB`); }

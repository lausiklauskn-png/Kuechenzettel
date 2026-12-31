/* Das Zeichen in den Apps und auf der Seite: Android und Windows tragen das Pro-Zeichen (Farbring, innen hell), der Browser behält das weiße. Lauf: node tests/paket.test.mjs */
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { web, proZeichen, WURZEL } from "../paket/web.mjs";
let gut = 0, rot = 0; const ok = (b, t, x = "") => { if (b) gut++; else { rot++; console.error("  ✗ " + t, x); } }, lies = (o, f) => readFileSync(join(o, f)), gleich = (a, b) => lies(...a).equals(lies(...b));
const ort = mkdtempSync(join(tmpdir(), "nb-paket-")), LOGO = join(WURZEL, "docs/vorschau/logo");
try {
  const www = join(ort, "www"); web(www); const p = String(lies(www, "index.html")), s = String(lies(WURZEL, "index.html"));
  ok(/class="logo" src="\.\/assets\/bilder\/logo-pro-120\.webp"/.test(p) && !p.includes("bilder/logo.webp"), "Paket: Pro-Zeichen im Kopf");
  ok(gleich([www, "assets/bilder/logo-pro-120.webp"], [LOGO, "logo-pro-120.webp"]) && gleich([www, "assets/bilder/logo-pro-rund.png"], [LOGO, "logo-pro-rund.png"]), "Paket: die freigegebenen Bilder, unverändert");
  ok(!/favicon-32|apple-touch-icon\.png/.test(p) && (p.match(/logo-pro-rund\.png/g) || []).length === 2, "Paket: Pro-Zeichen als Symbol der Seite"); ok(JSON.parse(lies(www, "manifest.webmanifest")).icons.every((i) => existsSync(join(www, i.src)) && i.src.includes("pro")), "Paket: Pro-Zeichen im Manifest");
  ok(/class="logo" src="\.\/assets\/bilder\/logo\.webp"/.test(s) && !s.includes("logo-pro") && !String(lies(WURZEL, "manifest.webmanifest")).includes("pro-rund") && !String(lies(WURZEL, "sw.js")).includes("logo-pro"), "Browser: weißes Zeichen bleibt");
  /* Der Bau bricht ab, sobald eine Stelle anders heißt. */
  for (const alt of ["bilder/logo.webp", "favicon-32.png", "apple-touch-icon.png"]) { const o = join(ort, "x"); rmSync(o, { recursive: true, force: true }); mkdirSync(join(o, "assets/bilder"), { recursive: true }); cpSync(join(WURZEL, "manifest.webmanifest"), join(o, "manifest.webmanifest")); writeFileSync(join(o, "index.html"), s.replace(alt, "anders.png")); let f = ""; try { proZeichen(o); } catch (e) { f = e.message; } ok(/Pro-Zeichen nicht gesetzt/.test(f), "Abbruch, wenn die Stelle fehlt: " + alt, f); }
} finally { rmSync(ort, { recursive: true, force: true }); }
console.log(`Zeichen im Paket: ${gut} grün, ${rot} rot`); process.exit(rot ? 1 : 0);

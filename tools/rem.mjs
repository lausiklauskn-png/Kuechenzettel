/* Schriftgrößen in rem statt px, damit der Regler „A··A“ (assets/tor.js setzt die Schrift der Wurzel) die ganze App trifft.
 * Der Kalender hängt nur an A··A, nicht an der Systemschrift (--aa, siehe assets/tor.js).
 * Ausgenommen: Notizblatt und seine Vorschau, dort hängt die Schrift am Blatt; und die Beschriftung des Reglers selbst. akte-stil.mjs benutzt rem() beim Erzeugen.
 * Lauf: node tools/rem.mjs          schreibt assets/app.css und assets/akte.css um
 *       node tools/rem.mjs --pruefen  meldet nur, was noch in px steht */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const FEST = /\.gzahl|data-install-knopf|\.schriftknopf|\.schriftzeichen|\.reglerzeile|\.nbmini|\.papier|\.st[ .\[]|messblatt/;
const KAL = /\.(?:kal|kgitter|kwt|kwoche|ktag|kzellen|kreihe|kbalken|kz|kganz|kstunden|kspalte|kblock|kliste|klkopf|kwann|kjahr|kneu|kpfeil|kheute|wkopf\.fest)/, kal = (v) => (/--aa|^0$/.test(v) ? v : v.replace(/(\d*\.?\d+)(px|rem)/g, (_, n, e) => `calc(${+(e === 'rem' ? n * 16 : +n).toFixed(3)}px*var(--aa,1))`));
const wert = (v) => v.replace(/(\d*\.?\d+)px/g, (_, n) => `${+(n / 16).toFixed(5)}rem`);
/** Jede Schriftgröße außerhalb des Notizblatts in rem */
export const rem = (css) => css.replace(/([^{}]*)\{([^{}]*)\}/g, (alles, wo, regeln) => { if (FEST.test(wo)) return alles; const w = KAL.test(wo) ? kal : wert; return `${wo}{${regeln.replace(/(^|;|\s)(font-size\s*:)([^;}]*)/g, (_, a, b, c) => a + b + w(c)).replace(/(^|;|\s)(line-height\s*:\s*)(\d*\.?\d+(?:px|rem))/g, (_, a, b, c) => a + b + w(c))}}`; });
export const DATEIEN = ["assets/app.css", "assets/akte.css"].map((f) => join(dirname(fileURLToPath(import.meta.url)), "..", f));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let offen = 0; for (const f of DATEIEN) { const t = readFileSync(f, "utf8"), n = rem(t); if (n === t) continue; offen++; if (process.argv.includes("--pruefen")) console.error(`${f}: Schriftgrößen in px`); else { writeFileSync(f, n); console.log("umgestellt: " + f); } }
  if (process.argv.includes("--pruefen")) { console.log(offen ? "Schrift: node tools/rem.mjs laufen lassen" : "Schrift: alles in rem"); process.exit(offen ? 1 : 0); }
}

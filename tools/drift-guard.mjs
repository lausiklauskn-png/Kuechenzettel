/*
 * Drift-Guard — wacht per SHA-256 darüber, dass die byte-1:1 aus dem
 * SBKIM-/Privat-Brain-Baukasten kopierten Bausteine NICHT abgewandelt werden
 * (Plan: "byte-1:1 in beide Hüllen, Drift-Guard"; Leitplanke "Kopieren, nicht
 * klonen"). Reift ein Modul, wird die Quelle im Ursprungs-Repo gepflegt und
 * hier NEU kopiert + der erwartete Hash aktualisiert — nie am Ort abgewandelt.
 *
 * Lauf: node tools/drift-guard.mjs
 */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// Erwartete Hashes der byte-1:1-Bausteine + ihre kanonische Herkunft.
// Herkunft ist dokumentarisch (die Quell-Repos liegen nicht im Pages-Deploy);
// der Guard prüft die KOPIE gegen den festgehaltenen Hash.
const EXPECTED = [
  // Der geteilte Kern (Klebstoff) — MUSS in beiden Hüllen byte-1:1 sein.
  { file: "comm-core/comm-core.js",                sha: "1b0781bf35b9c888ce33d6a50a7e0898cd1218478ad0b9bdf9098d7ad6c0a665", src: "geteilter Kern (Kochfreunde == Kuechenzettel)" },
  { file: "comm-core/relay-transport.js",          sha: "2bc716b2dd6a0f64e1159f75c70cdb98d3feb3d42b47d8d87f28f8790e2fd3d7", src: "geteilter Kern (Kochfreunde == Kuechenzettel)" },
  // Byte-1:1 aus dem Baukasten kopierte Bausteine.
  { file: "comm-core/vendor/noble-secp256k1.js",  sha: "8f3879ca422c4fdfe7ca0361688636fa7cc550a59bd94d512ed6ec79aa3d55d1", src: "Privat-Brain/modules/noble-secp256k1.js" },
  { file: "comm-core/vendor/dm_crypto.js",         sha: "e9c973f0459c5f03fa80b47d3cd4505ef6d4bd689e409569370a59db2586ba63", src: "Privat-Brain/modules/dm_crypto.js" },
  { file: "comm-core/vendor/jasonlib.js",          sha: "d9b260980bf34dc3682fd062f15e2fcb18b305350833cce88b4980ab0b3f64df", src: "Jasons-Tresor/jasons-bibliothek/index.html (JASONLIB-CORE-START..END)" },
  { file: "comm-core/vendor/21_spracheingabe.js",  sha: "020ca26ff52f2ed726f6344bd3ac55eb52e3472a7f97bdd41bdd0d54132777ba", src: "Sage-Protokol/src/modules/21_spracheingabe.js" },
  { file: "comm-core/vendor/20_schluessel_safe.js", sha: "e7e25c9070e93f8267171d2b626109cfd90cb481c2781242f5f7dfc203f031f3", src: "Sage-Protokol/src/modules/20_schluessel_safe.js" },
  // Küchen-Kern: Rechnen, Läden, Sprache, Tage. Wird im Rezeptbuch gepflegt und hier neu kopiert.
  { file: "kern/ausgabe/ics.mjs", sha: "695e976d3b67d40ff334db9252108ce4cd98e6f2bcccca9a0ef668b145dcc67c", src: "Mein-Rezeptbuch/kern/ausgabe/ics.mjs @ f857cf6" },
  { file: "kern/modell/abteilungen.mjs", sha: "8936cdf815ef8a25c1f1cbbb09b43504e06aeb21ac2501db0f6bbb5a0b3ca684", src: "Mein-Rezeptbuch/kern/modell/abteilungen.mjs @ f857cf6" },
  { file: "kern/modell/angebot.mjs", sha: "f2c6e57551833e9e03bccf5bbbb9867338ae58e2b5b401e3edd42ae8acd755f4", src: "Mein-Rezeptbuch/kern/modell/angebot.mjs @ f857cf6" },
  { file: "kern/modell/einkauf-sprache.mjs", sha: "8f91f19435605b47d509f39b6302ec0f2dfc4b3d62860ca79a788b3ebce9cb85", src: "Mein-Rezeptbuch/kern/modell/einkauf-sprache.mjs @ f857cf6" },
  { file: "kern/modell/einkauf-teile.mjs", sha: "9fad43f5ceed8b7694787dc703ba3db3b1abadac3316546a26af7bf8741b16bc", src: "Mein-Rezeptbuch/kern/modell/einkauf-teile.mjs @ f857cf6" },
  { file: "kern/modell/einkauf.mjs", sha: "8351713a84cbb4b3f9d60958bc6d6043a749a765faa557427f1e4b591a42d1b6", src: "Mein-Rezeptbuch/kern/modell/einkauf.mjs @ f857cf6" },
  { file: "kern/modell/laeden.mjs", sha: "24a12b8e9775e8e0d520ede56356e1c131e36847bac36c68b7de6ab55bbbcbf5", src: "Mein-Rezeptbuch/kern/modell/laeden.mjs @ f857cf6" },
  { file: "kern/modell/mengen.mjs", sha: "46a3747054f6a8dcef02c4b8a3c8132ed6d7ac0576ec4c78d923157284a3001f", src: "Mein-Rezeptbuch/kern/modell/mengen.mjs @ f857cf6" },
  { file: "kern/modell/warengruppen.mjs", sha: "d9cc325c6f80ec9565020e8e3bc9c910510ecae50ff8c9f7314bdbb224c5b289", src: "Mein-Rezeptbuch/kern/modell/warengruppen.mjs @ f857cf6" },
  { file: "kern/oberflaeche/diktat.mjs", sha: "dc5e847c0e880b870de46c6a8b5b7644fa3c1076b3150d606661983fe6ee75a0", src: "Mein-Rezeptbuch/kern/oberflaeche/diktat.mjs @ f857cf6" },
  { file: "kern/oberflaeche/sprache.mjs", sha: "561e95125c8261e0c90d46e4a49f4b8d9bd84f31e90f9afcb99a433ecd0dac4b", src: "Mein-Rezeptbuch/kern/oberflaeche/sprache.mjs @ f857cf6" },
  { file: "kern/oberflaeche/spracherkennung.mjs", sha: "385c937cce45ab70e8f74e04594eda50173988b22e8f4ff66a1f4bb52f35798b", src: "Mein-Rezeptbuch/kern/oberflaeche/spracherkennung.mjs @ f857cf6" },
  { file: "kern/zeit/tag.mjs", sha: "a33a713ab7e758955baf66e9eda05effe863557a8f9d0f29eb9dfeadd0ec6712", src: "Mein-Rezeptbuch/kern/zeit/tag.mjs @ f857cf6" },
];

let ok = 0, bad = 0;
for (const e of EXPECTED) {
  let got;
  try { got = createHash("sha256").update(readFileSync(join(ROOT, e.file))).digest("hex"); }
  catch (err) { console.error(`  ✗ ${e.file} — nicht lesbar (${err.code})`); bad++; continue; }
  if (got === e.sha) { ok++; }
  else { bad++; console.error(`  ✗ DRIFT: ${e.file}\n      erwartet ${e.sha}\n      ist      ${got}\n      Quelle:  ${e.src}`); }
}
console.log(`Drift-Guard: ${ok} byte-1:1, ${bad} abgewichen`);
if (bad) process.exit(1);

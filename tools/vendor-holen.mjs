/* Zieht die Bausteine fürs Notizblatt byte-gleich aus Workflow-PDF nach vendor/ und schreibt die Prüfsummen (vendor/HERKUNFT.json, vom Drift-Guard gelesen).
 * Lauf: node tools/vendor-holen.mjs /pfad/workflow-pdf */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const W = join(dirname(fileURLToPath(import.meta.url)), "..", "vendor"), Q = process.argv[2]; if (!Q) { console.error("Pfad zu Workflow-PDF fehlt."); process.exit(1); }
const WAS = { "scan/blatt.js": "assets/blatt.js", "scan/scan-bild.js": "assets/scan-bild.js", "scan/seite-putzen.js": "assets/lesekern/seite-putzen.js", "scan/zip.js": "assets/zip.js", scanic: "vendor/scanic", pdfjs: "vendor/pdfjs", fonts: "vendor/fonts", "pdf-lib.min.js": "vendor/pdf-lib.min.js", "fontkit.umd.min.js": "vendor/fontkit.umd.min.js", "fontkit-LICENSE.txt": "vendor/fontkit-LICENSE.txt",
  ...Object.fromEntries(["tesseract.min.js", "tesseract.min.js.LICENSE.txt", "worker.min.js", "worker.min.js.LICENSE.txt", "LICENSE-Apache-2.0.txt", "tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js", "lang/deu.traineddata"].map((f) => ["tesseract/" + f, "vendor/tesseract/" + f])) };
rmSync(W, { recursive: true, force: true }); const aus = {};
for (const [z, q] of Object.entries(WAS)) { mkdirSync(dirname(join(W, z)), { recursive: true }); cpSync(join(Q, q), join(W, z), { recursive: true }); for (const f of statSync(join(W, z)).isDirectory() ? readdirSync(join(W, z), { recursive: true }).map((x) => `${z}/${x}`) : [z]) aus[f] = createHash("sha256").update(readFileSync(join(W, f))).digest("hex"); }
writeFileSync(join(W, "HERKUNFT.json"), JSON.stringify({ "workflow-pdf": execFileSync("git", ["-C", Q, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(), dateien: Object.fromEntries(Object.entries(aus).sort()) }, null, 1) + "\n"); console.log(Object.keys(aus).length, "Dateien");

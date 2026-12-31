/* Alle Browser-Proben nebeneinander; jede Ausgabe bleibt am Stück. */
import { execFile } from "node:child_process";
import { readdirSync } from "node:fs";
const hier = new URL(".", import.meta.url).pathname, proben = readdirSync(hier).filter((f) => ["shell.smoke.mjs", "knoten.test.mjs"].includes(f) || (/\.test\.mjs$/.test(f) && !/^(comm-core|rechnen)/.test(f)));
let rot = 0; const schlange = [...new Set(proben)]; await Promise.all([1, 2, 3].map(async () => { while (schlange.length) { const f = schlange.shift(); await new Promise((g) => execFile(process.execPath, [hier + f], { encoding: "utf8", timeout: 240000 }, (e, a, b) => { if (e) rot++; console.log(`── ${f} ${e ? "ROT" : "grün"}\n${b}${e ? a : a.trim().split("\n").at(-1)}`); g(); })); } })); process.exit(rot ? 1 : 0);

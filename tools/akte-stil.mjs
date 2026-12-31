/* Holt aus der Privaten Akte, was der Notizblock wirklich zeigt: die Regeln aus app.css, deren Klassen hier vorkommen (assets/akte.css),
 * und die Strich-Zeichen (app/zeichen-akte.mjs). Beide Dateien nie von Hand ändern, sondern hiermit neu erzeugen.
 * Lauf: node tools/akte-stil.mjs /pfad/zur/private-akte */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { rem } from "./rem.mjs";
const W = join(dirname(fileURLToPath(import.meta.url)), ".."), PA = process.argv[2];
if (!PA) { console.error("Pfad zur Privaten Akte fehlt."); process.exit(1); }
const stand = execFileSync("git", ["-C", PA, "rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
const quelle = ["index.html", ...readdirSync(join(W, "app")).filter((f) => f.endsWith(".mjs") && f !== "zeichen-akte.mjs").map((f) => "app/" + f)].map((f) => readFileSync(join(W, f), "utf8")).join("\n");
const worte = new Set(quelle.match(/[\p{L}_][\p{L}\p{N}_-]*/gu));
const css = readFileSync(join(PA, "app.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
function bloecke(t) { const aus = []; let i = 0; while (i < t.length) { const a = t.indexOf("{", i); if (a < 0) break; let n = 1, j = a + 1; while (n && j < t.length) { if (t[j] === "{") n++; else if (t[j] === "}") n--; j++; } aus.push([t.slice(i, a).trim(), t.slice(a + 1, j - 1)]); i = j; } return aus; }
const teile = (s) => { const aus = []; let n = 0, w = ""; for (const c of s) { if (c === "(" || c === "[") n++; if (c === ")" || c === "]") n--; if (c === "," && !n) { aus.push(w); w = ""; } else w += c; } return [...aus, w]; };
const da = (s) => [...s.replace(/:not\([^)]*\)/g, "").matchAll(/[.#]([\p{L}_][\p{L}\p{N}_-]*)/gu)].every((m) => worte.has(m[1]));
function sieben(t) { return bloecke(t).map(([k, r]) => { if (/^@(media|supports|container)/.test(k)) { const x = sieben(r); return x ? `${k}{\n${x}}` : ""; } if (/^@keyframes/.test(k)) return worte.has(k.split(/\s+/)[1]) || css.includes("animation:" + k.split(/\s+/)[1]) ? `${k}{${r}}` : ""; const s = teile(k).filter(da); return s.length ? `${s.map((x) => x.trim()).join(",")}{${r.trim()}}` : ""; }).filter(Boolean).join("\n") + "\n"; }
const aus = sieben(css).replace(/url\(bilder\/[^)]*\)/g, "none");
writeFileSync(join(W, "assets/akte.css"), `/* Aus der Privaten Akte (app.css @ ${stand}), nur was hier vorkommt. Erzeugt von tools/akte-stil.mjs, nicht von Hand ändern. */\n${rem(aus)}`);
const src = readFileSync(join(PA, "app.js"), "utf8").split("\n"), a = src.findIndex((l) => /^const P\s*=\s*\{/.test(l)), e = src.findIndex((l, i) => i > a && /^\};/.test(l));
const P = new Function(src.slice(a, e + 1).join("\n") + ";return P")(), namen = "geld kamera datei pdf scan stift muell glocke notiz buch kalender drucker schild mehr mikro hinaus haken zurueck".split(" ");
writeFileSync(join(W, "app/zeichen-akte.mjs"), `// Strich-Zeichen der Privaten Akte (app.js @ ${stand}). Erzeugt von tools/akte-stil.mjs, nicht von Hand ändern.\nexport const AKTE = {\n${namen.map((n) => { if (!P[n]) throw new Error("Zeichen fehlt: " + n); return `  ${n}: ${JSON.stringify(P[n])},`; }).join("\n")}\n};\n`);
console.log(`akte.css ${(aus.length / 1024) | 0} KB, ${namen.length} Zeichen, Stand ${stand}`);

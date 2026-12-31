/* Baut aktuell-android.json oder aktuell-windows.json für family-projekt.de/updates/notizblock/ aus der signierten APK oder dem Setup (nur beim Veröffentlichen, update-server.sh).
 * Format wie in den Schwester-Apps, gelesen von java-update/UpdateFeed.java und paket/windows/src-tauri/src/update.rs. Lauf: node paket/android/update-feed.mjs <apk oder setup.exe> <aktuell-….json> */
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { basename } from "node:path";
import { pathToFileURL } from "node:url";
const lies = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
/** Dieselbe Nummer wie in paket/android.mjs */
export const nummer = (v) => { const [a, b, c] = v.split(".").map(Number); return a * 10000 + b * 100 + c; };
export function feed(datei, bytes, { version = lies("../../package.json").version, ziel = lies("update-ziel.json"), quelle = process.env.GITHUB_SHA || "", datum = new Date().toISOString().slice(0, 10) } = {}) {
  const win = datei.endsWith(".exe"); if (!/^\d+\.\d{1,2}\.\d{1,2}$/.test(version) || datei !== (win ? `${ziel.datei}-Windows-${version}-x64-setup.exe` : `${ziel.datei}-${version}.apk`)) throw new Error(`Datei und Fassung passen nicht zusammen: ${datei} / ${version}`);
  const d = { datei, groesse: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") }; return { format: 1, app: ziel.app, version, datum, quelle, ...(win ? { windows: d } : { android: { ...d, versionCode: nummer(version) } }) };
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) { const [, , apk, aus] = process.argv; if (!apk || !aus) { console.error("Aufruf: update-feed.mjs <apk> <ausgabe.json>"); process.exit(1); } const f = feed(basename(apk), readFileSync(apk)); writeFileSync(aus, JSON.stringify(f, null, 2) + "\n"); console.log(`${f.version} ${f.android ? `(Nummer ${f.android.versionCode})` : "für Windows"}, ${(f.android || f.windows).groesse} Byte`); }

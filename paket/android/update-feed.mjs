/* Baut aktuell-android.json für family-projekt.de/updates/notizblock/ aus der signierten APK (nur im Veröffentlichen-Schritt von android-signiert.yml).
 * Format wie im Datei-Organizer und in der Privaten Akte, gelesen von java-update/UpdateFeed.java. Lauf: node paket/android/update-feed.mjs <apk> <aktuell-android.json> */
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { basename } from "node:path";
import { pathToFileURL } from "node:url";
const lies = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
/** Dieselbe Nummer wie in paket/android.mjs */
export const nummer = (v) => { const [a, b, c] = v.split(".").map(Number); return a * 10000 + b * 100 + c; };
export function feed(datei, bytes, { version = lies("../../package.json").version, ziel = lies("update-ziel.json"), quelle = process.env.GITHUB_SHA || "", datum = new Date().toISOString().slice(0, 10) } = {}) {
  if (!/^\d+\.\d{1,2}\.\d{1,2}$/.test(version) || datei !== `${ziel.datei}-${version}.apk`) throw new Error(`APK und Fassung passen nicht zusammen: ${datei} / ${version}`);
  return { format: 1, app: ziel.app, version, datum, quelle, android: { datei, groesse: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex"), versionCode: nummer(version) } };
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) { const [, , apk, aus] = process.argv; if (!apk || !aus) { console.error("Aufruf: update-feed.mjs <apk> <ausgabe.json>"); process.exit(1); } const f = feed(basename(apk), readFileSync(apk)); writeFileSync(aus, JSON.stringify(f, null, 2) + "\n"); console.log(`${f.version} (Nummer ${f.android.versionCode}), ${f.android.groesse} Byte`); }

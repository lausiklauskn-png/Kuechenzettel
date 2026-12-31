/* Findet eine installierte 1.0.0 die 1.0.1? Der echte Prüfteil der Android-App (java-update/UpdateFeed.java) gegen eine Update-Datei, wie sie der Veröffentlichen-Lauf baut, mit Wegwerf-Schlüssel.
 * NICHT geprüft: das Laden und das Installieren-Fenster am Gerät. Lauf: node tests/update-android.mjs <eddsa-0.3.0.jar> (braucht javac und openssl; android.yml ruft es mit der Datei aus dem Gradle-Vorrat) */
import { execFileSync } from "node:child_process"; import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { feed, nummer } from "../paket/android/update-feed.mjs";
const JAR = process.argv[2]; if (!JAR) { console.error("eddsa-0.3.0.jar fehlt."); process.exit(1); }
const O = mkdtempSync(join(tmpdir(), "nb-java-")), J = new URL("../paket/android/java-update/", import.meta.url), P = join(O, "de/familyprojekt/dateiorganizer"), ziel = JSON.parse(readFileSync(new URL("../paket/android/update-ziel.json", import.meta.url))); let gut = 0, rot = 0;
const ok = (b, t, x = "") => { if (b) gut++; else { rot++; console.error("  ✗ " + t, x); } };
try {
  mkdirSync(P, { recursive: true }); for (const f of ["UpdateFeed.java", "Json.java"]) copyFileSync(new URL(f, J), join(P, f));
  writeFileSync(join(P, "Probe.java"), `package de.familyprojekt.dateiorganizer;
public final class Probe { public static void main(String[] a) throws Exception { byte[] f = java.nio.file.Files.readAllBytes(java.nio.file.Path.of(a[0])), s = java.nio.file.Files.readAllBytes(java.nio.file.Path.of(a[0] + ".sig"));
  try { UpdateFeed.Angebot x = UpdateFeed.auswerten(f, s, a[1], Long.parseLong(a[2]), new UpdateFeed.Ziel(a[3], a[4], a[5], a[6])); System.out.print(x == null ? "aktuell" : x.version + " " + x.datei + " " + x.versionCode); } catch (java.io.IOException e) { System.out.print(e.getMessage()); } } }`);
  execFileSync("javac", ["-cp", JAR, "-d", O, ...["UpdateFeed", "Json", "Probe"].map((f) => join(P, f + ".java"))]); const pem = join(O, "k.pem"); execFileSync("openssl", ["genpkey", "-algorithm", "ed25519", "-out", pem], { stdio: "pipe" }); const pub = execFileSync("openssl", ["pkey", "-pubout", "-in", pem], { encoding: "utf8" }).split("\n")[1];
  const D = join(O, "aktuell-android.json"), stell = (v) => { writeFileSync(D, JSON.stringify(feed(`${ziel.datei}-${v}.apk`, Buffer.from("APK " + v), { version: v }), null, 2) + "\n"); writeFileSync(D + ".sig", execFileSync("openssl", ["pkeyutl", "-sign", "-rawin", "-inkey", pem, "-in", D]).toString("base64") + "\n"); }, frag = (installiert, schluessel = pub) => execFileSync("java", ["-cp", `${O}:${JAR}`, "de.familyprojekt.dateiorganizer.Probe", D, installiert, String(nummer(installiert)), ziel.basis, schluessel, ziel.app, ziel.datei], { encoding: "utf8" });
  stell("1.0.1"); let r = frag("1.0.0"); ok(r === "1.0.1 Notizblock-1.0.1.apk 10001", "1.0.0 findet 1.0.1", r); r = frag("1.0.1"); ok(r === "aktuell", "1.0.1 ist aktuell", r); r = frag("1.1.0"); ok(r === "aktuell", "ein älterer Stand gilt nie als neu", r); r = frag("1.0.0", ziel.schluessel); ok(r === "UPDATE_UNTERSCHRIFT_FALSCH", "mit dem echten Schlüssel der App gilt keine fremde Unterschrift", r);
  stell("1.0.10"); r = frag("1.0.9"); ok(/^1\.0\.10 /.test(r), "1.0.9 findet 1.0.10", r); stell("1.0.0"); r = frag("0.7.6"); ok(/^1\.0\.0 /.test(r), "0.7.6 findet 1.0.0", r);
} finally { rmSync(O, { recursive: true, force: true }); }
console.log(`Update Android: ${gut} grün, ${rot} rot`); process.exit(rot ? 1 : 0);

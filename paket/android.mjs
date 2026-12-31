/* Baut das Android-Projekt in paket/aus/android zusammen: Capacitor erzeugt es frisch, dieses Werkzeug setzt Seite, Bausteine, Rechte, Zeichen und Fassung ein.
 * Lauf: node paket/android.mjs   (danach in paket/aus/android/android: ./gradlew assembleDebug; braucht Java 21 und das Android-SDK, siehe .github/workflows/android.yml) */
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { WURZEL, fassung, web } from "./web.mjs";
const HIER = join(WURZEL, "paket/android"), AUS = join(WURZEL, "paket/aus/android"), ID = "de.familyprojekt.notizblock", P = join(AUS, "android"), H = join(P, "app/src/main"), V = fassung(), [a, b, c] = V.split(".").map(Number), NUMMER = a * 10000 + b * 100 + c;
const tausch = (f, ...paare) => { let t = readFileSync(f, "utf8"); for (const [von, zu] of paare) { if (!(von instanceof RegExp ? von.test(t) : t.includes(von))) throw new Error(`Stelle nicht gefunden in ${f}: ${von}`); t = t.replace(von, zu); } writeFileSync(f, t); };
const lauf = (w, l) => execFileSync(w, l, { cwd: AUS, stdio: ["ignore", "ignore", "inherit"] });
rmSync(AUS, { recursive: true, force: true }); mkdirSync(AUS, { recursive: true }); const r = web(join(AUS, "www")); for (const f of ["package.json", "package-lock.json"]) copyFileSync(join(HIER, f), join(AUS, f));
writeFileSync(join(AUS, "capacitor.config.json"), JSON.stringify({ appId: ID, appName: "Notizblock", webDir: "www", loggingBehavior: "none", server: { androidScheme: "https" }, android: { allowMixedContent: false, webContentsDebuggingEnabled: false }, plugins: { CapacitorHttp: { enabled: false }, SystemBars: { insetsHandling: "disable", initialViewportFitValueHint: "auto", style: "LIGHT" } } }, null, 1));
/* Die Hülle hält die Seite selbst von den Leisten frei (FensterRaender); viewport-fit=cover braucht nur die PWA. */
tausch(join(AUS, "www/index.html"), [/,\s*viewport-fit=cover/, ""]);
lauf("npm", ["ci", "--no-audit", "--no-fund"]); lauf("npx", ["--no-install", "cap", "add", "android"]);
/* Bausteine */
const J = join(H, "java/de/familyprojekt"); for (const f of readdirSync(join(HIER, "java"))) if (f.endsWith(".java")) copyFileSync(join(HIER, "java", f), join(J, "notizblock", f)); cpSync(join(HIER, "java/fenster"), join(J, "fenster"), { recursive: true });
/* Rechte: jedes wird erst gefragt, wenn man die Sache benutzt */
tausch(join(H, "AndroidManifest.xml"), ['android:allowBackup="true"', 'android:allowBackup="false"\n        android:fullBackupContent="false"\n        android:usesCleartextTraffic="false"'], ["navigation|density", "navigation|density|fontScale|fontWeightAdjustment|layoutDirection|colorMode|touchscreen|grammaticalGender|mcc|mnc"], ['android:name=".MainActivity"', 'android:name=".MainActivity"\n            android:windowSoftInputMode="adjustResize"'],
  ['<uses-permission android:name="android.permission.INTERNET" />', `${["INTERNET", "ACCESS_NETWORK_STATE", "CAMERA", "RECORD_AUDIO", "MODIFY_AUDIO_SETTINGS", "READ_CALENDAR", "WRITE_CALENDAR", "SYSTEM_ALERT_WINDOW", "FOREGROUND_SERVICE", "FOREGROUND_SERVICE_MICROPHONE", "REQUEST_INSTALL_PACKAGES"].map((x) => `<uses-permission android:name="android.permission.${x}" />`).join("\n    ")}
    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />
    <queries>
        <intent><action android:name="android.speech.RecognitionService" /></intent>
        <intent><action android:name="android.media.action.IMAGE_CAPTURE" /></intent>
        <intent><action android:name="android.intent.action.MAIN" /><category android:name="android.intent.category.LAUNCHER" /></intent>
    </queries>`]);
/* „Teilen“ und „Öffnen mit“: Dateien fürs Notizblatt, Text für einen Zettel (EingangPlugin). Der erste </intent-filter> gehört zum Startsymbol. */
{ const typen = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "image/*", "text/*", "application/json", "application/xhtml+xml"], d = (l) => l.map((t) => `<data android:mimeType="${t}" />`).join(""), f = (aktion, l, mehr = "") => `            <intent-filter><action android:name="android.intent.action.${aktion}" /><category android:name="android.intent.category.DEFAULT" />${mehr}${d(l)}</intent-filter>\n`;
  tausch(join(H, "AndroidManifest.xml"), [/(<category android:name="android.intent.category.LAUNCHER" \/>\s*<\/intent-filter>\s*\n)/, "$1" + f("SEND", typen) + f("SEND_MULTIPLE", ["image/*", "application/pdf"]) + f("VIEW", typen.map((t) => t), '<data android:scheme="content" />')]); }
/* Update-Fähnchen: der Baustein aus dem Datei-Organizer (byte-gleich, geprüft gegen HERKUNFT.json), das Ziel als Angaben im Manifest */
const U = join(HIER, "java-update"), pin = JSON.parse(readFileSync(join(U, "HERKUNFT.json"), "utf8")).dateien, ziel = JSON.parse(readFileSync(join(HIER, "update-ziel.json"), "utf8")), uz = join(J, "dateiorganizer"); mkdirSync(uz, { recursive: true });
for (const [f, soll] of Object.entries(pin)) { const b = readFileSync(join(U, f)); if (createHash("sha256").update(b).digest("hex") !== soll) throw new Error("Von Hand geändert: " + f); writeFileSync(join(uz, f), b); }
if (ziel.basis !== `https://family-projekt.de/updates/${ziel.app}/` || !/^[a-z0-9-]{1,40}$/.test(ziel.app) || !/^[A-Za-z0-9-]{1,60}$/.test(ziel.datei) || !/^([A-Za-z0-9+/]{59}=)?$/.test(ziel.schluessel)) throw new Error("update-ziel.json ist nicht brauchbar");
tausch(join(H, "AndroidManifest.xml"), [/^([ \t]*)<\/application>/m, ["basis", "schluessel", "app", "datei"].map((k) => `        <meta-data android:name="de.familyprojekt.update.${k}" android:value="${ziel[k]}" />\n`).join("") + "$1</application>"]);
tausch(join(P, "app/build.gradle"), [/^dependencies \{[ \t]*$/m, '$&\n    implementation "net.i2p.crypto:eddsa:0.3.0"']);
tausch(join(H, "res/xml/file_paths.xml"), ["</paths>", '    <cache-path name="update" path="update/" />\n</paths>']);
/* Das Mikrofon über anderen Apps: ein Dienst, den nur die App selbst starten kann */
tausch(join(H, "AndroidManifest.xml"), [/^([ \t]*)<\/application>/m, '        <service android:name=".SchwebePlugin$$Dienst" android:exported="false" android:foregroundServiceType="microphone" />\n$1</application>']);
tausch(join(P, "app/build.gradle"), [/versionCode \d+/, `versionCode ${NUMMER}`], [/versionName "[^"]*"/, `versionName "${V}"`], ["    buildTypes {", "    buildTypes {\n        debug {\n            applicationIdSuffix \".debug\"\n            versionNameSuffix \"-debug\"\n        }"]);
/* Zeichen (von Klaus freigegeben) und helle Leisten */
const L = join(WURZEL, "docs/vorschau/logo"), R = join(H, "res"); for (const d of readdirSync(join(L, "pro"))) if (d.startsWith("mipmap-")) cpSync(join(L, "pro", d), join(R, d), { recursive: true });
for (const n of ["ic_launcher", "ic_launcher_round"]) writeFileSync(join(R, `mipmap-anydpi-v26/${n}.xml`), '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@mipmap/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n');
for (const d of readdirSync(R)) if (d.startsWith("drawable")) rmSync(join(R, d), { recursive: true }); mkdirSync(join(R, "drawable"));
writeFileSync(join(R, "values/colors.xml"), '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="colorPrimary">#0B3154</color>\n    <color name="colorPrimaryDark">#0B3154</color>\n    <color name="colorAccent">#087F7A</color>\n    <color name="leisten_grund">#F8FAFD</color>\n</resources>\n');
tausch(join(R, "values/styles.xml"), ['<item name="android:background">@null</item>', '<item name="android:background">@null</item>\n        <item name="android:windowBackground">@color/leisten_grund</item>\n        <item name="android:statusBarColor">@color/leisten_grund</item>\n        <item name="android:navigationBarColor">@color/leisten_grund</item>'], ['<item name="android:background">@drawable/splash</item>', '<item name="windowSplashScreenBackground">@color/leisten_grund</item>\n        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>\n        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>']);
/* Maven Central drosselt die Baurechner (429): zuerst Googles Spiegel, wie in der Privaten Akte */
const SPIEGEL = 'maven { url = "https://maven-central.storage-download.googleapis.com/maven2/" }'; writeFileSync(join(P, "build.gradle"), readFileSync(join(P, "build.gradle"), "utf8").replaceAll("mavenCentral()", `${SPIEGEL}\n        mavenCentral()`)); writeFileSync(join(P, "settings.gradle"), `gradle.beforeProject { p ->\n    p.buildscript.repositories.google()\n    p.buildscript.repositories.${SPIEGEL}\n}\n${readFileSync(join(P, "settings.gradle"), "utf8")}`);
rmSync(join(P, "app/src/test"), { recursive: true, force: true }); rmSync(join(P, "app/src/androidTest"), { recursive: true, force: true });
lauf("npx", ["--no-install", "cap", "copy", "android"]); console.log(`Android-Projekt ${V} (${NUMMER}) mit ${r.n} Dateien, ${r.mb} MB`);

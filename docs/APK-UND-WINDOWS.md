# Notizblock als Android- und Windows-App

Beide Apps enthalten dieselbe Seite wie die PWA. Gebaut wird auf GitHub, unter „Actions“.

| Ablauf | Ergebnis |
|---|---|
| `Android-App` | Prüf-APK (`….debug`), im Emulator gestartet. Der Schlüssel ist jedes Mal ein anderer: eine neue Prüf-APK lässt sich nicht über die alte installieren. Vorher eine Sicherung speichern |
| `Android-App signiert` | APK mit festem Schlüssel, Updates behalten die Zettel. Nur von Hand, nur von `main` |
| `Windows-App` | Installer ohne Signatur. Windows warnt beim ersten Start („Weitere Informationen“, „Trotzdem ausführen“) |

## Der feste Schlüssel (nur Klaus)

Einmal anlegen, zum Beispiel in Termux (`pkg install openjdk-17`). Das Kennwort denkst du dir aus:

```bash
keytool -genkeypair -storetype PKCS12 -keystore notizblock.p12 -alias notizblock -keyalg RSA -keysize 4096 -validity 20000 -dname "CN=Notizblock"
base64 -w0 notizblock.p12
```

Dann auf GitHub im Repo: Settings, Environments, `android-production` anlegen, zwei Secrets eintragen: `NOTIZBLOCK_KEYSTORE` (die lange Zeile)
und `NOTIZBLOCK_KEYSTORE_PASS` (das Kennwort).

**Die Datei `notizblock.p12` und das Kennwort gut aufheben.** Gehen sie verloren, lässt sich keine installierte App mehr erneuern. Beides gehört nie ins Repo.

## Was fest bleibt

- Kennung `de.familyprojekt.notizblock` (Android und Windows) und die Adresse `https://tauri.localhost` bzw. `https://localhost`: an ihnen hängt der Speicher.
- Browser, Android-App und Windows-App haben je einen eigenen Speicher. Zettel kommen über den Abgleich („Tresor“) oder eine Sicherung hinüber.

## Lokal zusammenstellen

`node paket/android.mjs` legt das Android-Projekt in `paket/aus/android` an, `node paket/web.mjs` den Web-Teil für Windows in `paket/aus/www`.

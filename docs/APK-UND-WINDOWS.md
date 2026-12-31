# Notizblock als Android- und Windows-App

Beide Apps enthalten dieselbe Seite wie die PWA. Gebaut wird auf GitHub, unter „Actions“.

| Ablauf | Ergebnis |
|---|---|
| `Android-App` | Prüf-APK (`….debug`), im Emulator gestartet. Der Schlüssel ist jedes Mal ein anderer: eine neue Prüf-APK lässt sich nicht über die alte installieren. Vorher eine Sicherung speichern |
| `Android-App signiert` | APK mit festem Schlüssel, Updates behalten die Zettel. Nur von Hand, nur von `main` |
| `Windows-App` | Installer ohne Signatur. Windows warnt beim ersten Start („Weitere Informationen“, „Trotzdem ausführen“). Mit `veroeffentlichen` = `ja` bekommt es ein eigenes Release (`windows-v…`) und kommt auf den Update-Server |

## Der feste Schlüssel

Einmal einrichten, Schritt für Schritt: [`SIGNIERUNG.md`](SIGNIERUNG.md).

Updates beider Apps und das Veröffentlichen: [`UPDATES.md`](UPDATES.md).

## Was fest bleibt

- Kennung `de.familyprojekt.notizblock` (Android und Windows) und die Adresse `https://tauri.localhost` bzw. `https://localhost`: an ihnen hängt der Speicher.
- Browser, Android-App und Windows-App haben je einen eigenen Speicher. Zettel kommen über den Abgleich („Tresor“) oder eine Sicherung hinüber.

## Lokal zusammenstellen

`node paket/android.mjs` legt das Android-Projekt in `paket/aus/android` an, `node paket/web.mjs` den Web-Teil für Windows in `paket/aus/www`.

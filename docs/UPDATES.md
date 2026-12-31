# Updates der Android- und der Windows-App

Neben dem Namen steht die Fassung. Ein Tipp sieht sofort nach; ist etwas Neues da, erscheint rot „Update X.Y.Z“, ein Tipp darauf lädt und installiert.
Die App fragt `https://family-projekt.de/updates/notizblock/aktuell-android.json` und nimmt nur an, was mit dem eigenen Update-Schlüssel unterschrieben ist und
Größe, Prüfsumme, Paket, Zertifikat und eine höhere Nummer trägt. Der Baustein ist derselbe wie in der Privaten Akte (`paket/android/java-update/`).

Die Windows-App macht dasselbe mit `aktuell-windows.json` aus demselben Ordner und demselben Schlüssel (`paket/windows/src-tauri/src/update.rs`, nach dem Muster der Familienakte).
Ein Tipp auf das Fähnchen lädt das Setup, prüft Größe und Prüfsumme und startet es: ein Fortschrittsbalken, dann ist die App wieder da. Die Zettel bleiben.

**Stand 31.12.2026: Schlüssel und Server-Ordner sind eingerichtet.** ⛔ Keinen zweiten Schlüssel erzeugen: installierte Apps nähmen dann kein Update mehr an.

| Was | Wo |
|---|---|
| Öffentlicher Schlüssel | `paket/android/update-ziel.json` |
| Geheimer Schlüssel | nur bei Klaus, verschlüsselt als `~/notizblock-update.age`; die offene `.pem` ist weggeräumt |
| Ordner auf dem Server | `/srv/family-project/updates/notizblock` |
| Geheimnisse, Umgebung `android-production` | `UPDATE_SIGNING_KEY` und `UPDATE_UPLOAD_KEY`, beide eingetragen. Der Hochlade-Schlüssel ist derselbe wie bei den anderen Apps, am 31.12.2026 für alle ausgetauscht (bei Klaus `~/blp-update/upload`, Sicherung `~/update-upload-neu.age`) |

Solange auf dem Server noch keine Fassung liegt, antwortet er mit seiner Startseite. Die App lehnt sie ab und sagt „Auf dem Update-Server liegt noch keine gültige Fassung.“
Wäre `schluessel` leer, hieße es „Updates sind noch nicht eingerichtet.“

## Veröffentlichen

Nur auf Klaus' Wort: Actions, „Android-App signiert“, `veroeffentlichen` = `ja`. Der Lauf (`paket/android/update-server.sh`)

1. unterschreibt die Update-Datei, prüft sie gegen den Schlüssel in der App und meldet sich am Server an, ohne etwas zu ändern. Stimmt ein Geheimnis nicht, endet er hier, und es ist noch nichts veröffentlicht;
2. legt das GitHub-Release an;
3. lädt auf den Server und liest von außen nach.

**Danach Windows:** Actions, „Windows-App“, `veroeffentlichen` = `ja`. Der Lauf baut und prüft das Setup, legt es zum selben Release (das muss schon da sein) und lädt es auf den Update-Server.
Geheimnisse und Umgebung sind dieselben, nichts Neues ist einzurichten. Beide Läufe fassen auf dem Server nur ihre eigenen Dateien an.

Scheitert nur Schritt 3: noch einmal starten mit `veroeffentlichen` = `nur-update-server`. Das nimmt die Datei aus dem Release und baut nichts neu. Das gilt für beide Läufe.

## Links, die immer auf die neueste Fassung zeigen

`…/releases/latest/download/Notizblock.apk` und `…/releases/latest/download/Notizblock-Windows-setup.exe`. Darum nach jeder Android-Veröffentlichung auch Windows laufen lassen, sonst geht der zweite Link bis dahin ins Leere.

## Was es nicht kann

- Die Prüf-APK (`….debug`) hat jedes Mal einen anderen Schlüssel und lässt sich nicht über das Fähnchen erneuern.
- Das Windows-Setup ist nicht signiert: beim ersten Herunterladen warnt Windows. Beim Update über das Fähnchen kommt die Warnung nicht, weil die App das Setup selbst geladen und geprüft hat.
- Windows-Fassungen vor 1.0.0 sehen nicht selbst nach. 1.0.0 einmal von Hand darüber installieren.

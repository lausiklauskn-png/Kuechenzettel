# Updates der Android-App

Neben dem Namen steht die Fassung. Ein Tipp sieht sofort nach; ist etwas Neues da, erscheint rot „Update X.Y.Z“, ein Tipp darauf lädt und installiert.
Die App fragt `https://family-projekt.de/updates/notizblock/aktuell-android.json` und nimmt nur an, was mit dem eigenen Update-Schlüssel unterschrieben ist und
Größe, Prüfsumme, Paket, Zertifikat und eine höhere Nummer trägt. Der Baustein ist derselbe wie in der Privaten Akte (`paket/android/java-update/`).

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

Scheitert nur Schritt 3: noch einmal starten mit `veroeffentlichen` = `nur-update-server`. Das nimmt die APK aus dem Release und baut nichts neu.

## Was es nicht kann

- Die Prüf-APK (`….debug`) hat jedes Mal einen anderen Schlüssel und lässt sich nicht über das Fähnchen erneuern.
- Die Windows-App sieht nicht selbst nach und sagt das beim Tipp auf die Fassung.

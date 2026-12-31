# Updates der Android-App

Neben dem Namen steht die Fassung. Ein Tipp sieht sofort nach; ist etwas Neues da, erscheint rot „Update X.Y.Z“, ein Tipp darauf lädt und installiert.
Die App fragt `https://family-projekt.de/updates/notizblock/aktuell-android.json` und nimmt nur an, was mit dem eigenen Update-Schlüssel unterschrieben ist und
Größe, Prüfsumme, Paket, Zertifikat und eine höhere Nummer trägt. Der Baustein ist derselbe wie in der Privaten Akte (`paket/android/java-update/`).

**Stand 31.12.2026:** der öffentliche Schlüssel steht in `paket/android/update-ziel.json`, der Ordner auf dem Server ist angelegt. Solange dort noch keine Fassung liegt, antwortet der
Server mit seiner Startseite; die App lehnt sie ab und sagt „Auf dem Update-Server liegt noch keine gültige Fassung.“ Wäre `schluessel` leer, hieße es „Updates sind noch nicht eingerichtet.“

## Was Klaus einmal tut, vor der ersten signierten APK

1. **Ordner auf dem Server**, in Termux:
   ```bash
   A=notizblock; S=root@167.233.204.72
   ssh $S "mkdir -p /srv/family-project/updates/$A && echo '{\"probe\":1}' > /srv/family-project/updates/$A/probe.json"
   curl -s https://family-projekt.de/updates/$A/probe.json; echo
   ```
   Es muss `{"probe":1}` erscheinen.
2. **Eigener Update-Schlüssel** nur für den Notizblock, in Termux:
   ```bash
   mkdir -p ~/notizblock-update && cd ~/notizblock-update
   [ -f signatur.pem ] || openssl genpkey -algorithm ed25519 -out signatur.pem; chmod 600 signatur.pem
   ```
   `signatur.pem` ist geheim: sichern wie die anderen (z. B. mit `age -p`), nie in den Chat und nie ins Repo.
3. **Zwei Geheimnisse** in die vorhandene Umgebung `android-production`, in Termux:
   ```bash
   R=lausiklauskn-png/Kuechenzettel
   gh secret set UPDATE_SIGNING_KEY -R $R --env android-production < ~/notizblock-update/signatur.pem
   gh secret set UPDATE_UPLOAD_KEY -R $R --env android-production < ~/blp-update/upload
   gh secret list -R $R --env android-production
   ```
   Der zweite ist der Hochlade-Schlüssel, den schon die anderen Apps benutzen.
4. **Öffentliche Zeile** ausgeben und der Bausitzung geben. Sie ist kein Geheimnis und beginnt mit `MCowBQYDK2VwAyEA`:
   ```bash
   openssl pkey -in ~/notizblock-update/signatur.pem -pubout | sed -n 2p
   ```
   Sie kommt in `paket/android/update-ziel.json`. Erst danach die erste signierte APK bauen, sonst kennt sie den Schlüssel nicht und muss einmal von Hand ersetzt werden.

## Veröffentlichen

Actions, „Android-App signiert“, `veroeffentlichen` = `ja`: unterschreibt die Update-Datei und prüft sie gegen den Schlüssel in der App, legt dann das Release an, lädt
beides auf den Server und liest es von außen nach. Fehlt der öffentliche Schlüssel, überspringt der Lauf den Server und sagt es.

## Was es nicht kann

- Die Prüf-APK (`….debug`) hat jedes Mal einen anderen Schlüssel und lässt sich nicht über das Fähnchen erneuern.
- Die Windows-App sieht nicht selbst nach und sagt das beim Tipp auf die Fassung.

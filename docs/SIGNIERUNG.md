# Der feste Schlüssel für die Android-App

Android nimmt eine neue Fassung nur an, wenn sie mit demselben Schlüssel unterschrieben ist wie die alte. Der Notizblock bekommt dafür einen eigenen
Schlüssel, nach demselben Muster wie die Private Akte. GitHub erzeugt ihn und legt ihn verschlüsselt ins Repo. Aufschließen kann ihn nur deine Freigabe.

## Was Klaus einmal tut

Vorher muss der Notizblock auf `main` sein.

1. **Freigabe erzeugen**, in Termux: `openssl rand -hex 32 > ~/notizblock-freigabe.txt`
   Sichere die Datei wie deine anderen Freigaben. Sie kommt nie in den Chat und nie ins Repo.
2. **Hinterlegen**, auf GitHub im Repo des Notizblocks: Settings, Environments, New environment, Name `android-production`.
   Dort „Add environment secret“: Name `NOTIZBLOCK_SIGNING_UNLOCK`, Wert ist der Inhalt der Datei.
3. **Schlüssel erzeugen lassen:** Actions, „Dauerhafte Notizblock-Signieridentität“, Run workflow, `initialize` wählen.
   Der Lauf legt einen Vorschlag `signing/android-identity` an. Diesen zusammenführen.
   Endet der Lauf rot, weil GitHub dort keinen Vorschlag anlegen darf: Der Zweig ist trotzdem da, dann den Vorschlag von Hand anlegen.
4. **Signierte App bauen:** Actions, „Android-App signiert“, Run workflow. Die APK liegt danach unten im Lauf zum Herunterladen.

**Die Freigabe gut aufheben.** Geht sie verloren, lässt sich die installierte App nicht mehr erneuern.

## Umstieg von der Prüf-APK

Die Prüf-APK ist eine eigene App (`….debug`) mit eigenem Speicher. Zettel kommen über „Sicherung speichern“ und „Sicherung einlesen“ hinüber.

Die Windows-App wird nicht signiert. Technik: `tools/signing/`, übernommen aus der Privaten Akte.

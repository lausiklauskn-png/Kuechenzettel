**🔬 Regel: Forschung nur in Kimhub (Klaus 2026-10-31: „einheitlich alles in Kimhub … in den einzelnen Repos soll keine Forschungseinträge sein“):** jeder Forschungseintrag (Sitzungs-Befunde, Messungen, Stunden-Auswertungen, Forschungsnotizen) kommt nach **Kimhub `forschung/messungen/`**; in diesem Repo werden keine Forschungseinträge geführt und keine Forschungsdateien angelegt. Öffentliche Forschungs**aufgaben** stehen in Sage-Protokol.

# Notizblock — Sitzungs-Anker

Der alte Name (bis 2026-12-31) soll nirgends mehr zu lesen sein (Klaus). `kuechenzettel` lebt nur in Kennungen weiter, an denen Daten hängen: Schublade, Vorrat, `kz_…`, `backupPrefix`. Die nie ändern. In den Märkten heißt die Karte `eigen-notizblock`.

Installierbare PWA ohne Bau-Schritt, Schwester der Privaten Akte. Auftrag und Etappen: [`docs/BRIEF_NOTIZBLOCK-BAU.md`](docs/BRIEF_NOTIZBLOCK-BAU.md),
Aussehen: `docs/vorschau/`, Bilder je Etappe: `docs/stand/`.

**SBKIM-Knoten seit 2026-10-15**: Schublade `kuechenzettel` (bleibt so), 13 Module byte-1:1 aus Sage in `modules/`, Klebstoff
`assets/sbkim-init.js`, Identität `assets/siegel-inhalt.js`, feste Lampen-Leiste in der Kopfzeile (kein Modul 17). **Ab Werk aus und unsichtbar** (Klaus 2026-12-31); einschalten in den Einstellungen.

## Aufbau

| Wo | Was |
|---|---|
| `app/app.mjs` | Rahmen: laden, zeichnen, Tippen und Ziehen verteilen |
| `app/lage.mjs` | `Z` (gespeichert) und `S` (nur zu sehen); Werkzeuge tragen sich in `WERKZEUGE`, `ANSICHT`, `TUN`, `FORMULAR`, `KACHELN`, `DEUTER` ein |
| `app/speicher.mjs` | IndexedDB `notizblock`: Bereiche in `stand`, Bilder und Dateien in `dateien` |
| `app/notizen.mjs`, `kalender.mjs`, `einkauf.mjs`, `sprechen.mjs` … | je Werkzeug eine Datei |
| `app/nachrichten.mjs` | verschlüsselte Nachrichten, unter Einstellungen; derselbe Schlüssel wie früher (`kz_state_v1`) |
| `app/geld.mjs`, `rechner.mjs`, `rezepte.mjs`, `bibliothek.mjs` | Portemonnaie, Rechner, Aus Rezept einkaufen, gemeinsame Bibliothek (**liest nur**, eine Probe zählt die Schreibzugriffe) |
| `assets/tor.js`, `app/internet.mjs` | Internet-Schalter (ab Werk aus): sperrt per CSP, bevor etwas geladen ist; umschalten heißt neu laden. `nb_internet`, `nb_knoten` im localStorage |
| `app/ziehen.mjs`, `einkauf-ziehen.mjs` | Ziehen und Ablegen überall: `data-o` in einem Kasten mit `data-ordnung`; Zettel und Blätter tragen ihren Platz in `o`. Mit Schwung hinausgeworfen heißt gelöscht (`WERFEN`), gemessen an der Zeit der Eingabe |
| `app/notizen-ordnen.mjs` | Zettel sortieren (von Hand, Datum, A–Z), auswählen, Rahmen aufziehen, alle auf einmal löschen. Klaus will es klein: keine dicken Knöpfe, keine weiteren Funktionen |
| `app/deuten.mjs` | was ein Satz meint. Uhrzeiten liest `uhrzeit()`, Wort und Ziffer gleich; eins bis vier gilt ohne Tageszeit als Nachmittag. ⛔ Den gesagten Text nie umschreiben, nur die gelesene Zeit herausnehmen (`tests/deuten.test.mjs`) |
| `app/suche.mjs`, `bedeutung.mjs`, `bedeutung-arbeiter.mjs` | das Eingabefeld der Startseite: suchen über alle Bereiche, Funken-Zeichen = Suche nach Bedeutung (e5-small, gepinnt, im Vorrat `notizblock-bedeutung-1`) |
| `app/befehle.mjs`, `folge.mjs`, `schweben.mjs` | feste Befehle am allgemeinen Mikrofon, Nachfragen, das Mikrofon über anderen Apps (`paket/android/java/SchwebePlugin.java`) |
| `app/groesse.mjs`, `assets/tor.js` | A··A: Größe der ganzen App (`nb_schrift`; Android und Handy über `viewport`, Windows über den Zoom des Fensters, PC-Browser nur die Schrift) und Ansicht des Notizblatts |
| `app/seitenleiste.mjs` | die bewegliche Werkzeugleiste am Rand; ein Werkzeug trägt seine Knöpfe in `LEISTE` ein. Bilder: `docs/vorschau/leisten/` (`node tools/leisten-bilder.mjs <ordner>`) |
| `app/einlesen.mjs`, `eingang.mjs` | Art einer Datei an den ersten Bytes, Webseiten als Text; was andere Android-Apps teilen |
| `app/knoten-datei.mjs` | Dateien, die die SBKIM-Module schreiben (Sicherung der Kennung): neuer Name im Dateinamen, in der Android-App über den Speichern-Dialog. `backupPrefix` bleibt darum, wie er ist |
| `app/update.mjs`, `paket/android/java-update/`, `update-ziel.json` | Fassung und Update-Fähnchen im Kopf; Android-Baustein byte-gleich aus dem Datei-Organizer. ⛔ nie hier ändern. Windows: `paket/windows/src-tauri/src/update.rs`, derselbe Schlüssel. Einrichten: [`docs/UPDATES.md`](docs/UPDATES.md) |
| `app/tresor.mjs`, `abgleich.mjs`, `abgleich-teile.mjs`, `abgleich-akte.mjs` | Tresor (Oberfläche), Ablauf, Rechenteil eigene Geräte, Rechenteil Portemonnaie der Privaten Akte |
| `app/familie.mjs`, `familie-teil.mjs`, `kern/familie/` | Familientermine: Haken „Familie“, Passt / Passt nicht (Speicher und Ablauf, das Sichtbare, Rechenkern). Regeln: Familienakte `docs/FAMILIENTERMINE.md`. Kern nur mit `node tools/familie-holen.mjs <familienakte>` von dort, ⛔ nie von Hand |
| `app/markieren.mjs` | Marker, Unterstreichen, Malen, Radieren, Kopieren, Notizen auf dem Notizblatt (`b.mk`). Rechnung und PDF-Anmerkungen aus `vendor/markieren/` (Workflow PDF Pro). Bilder: `docs/vorschau/markieren/` (`node tools/markieren-bilder.mjs <ordner>`) |
| `app/blatt.mjs`, `scan.mjs`, `dokument.mjs`, `bon.mjs` | Notizblatt, Foto gerade ziehen und lesen, PDF und Word lesen und schreiben, Bon |
| `app/kalender-geraet.mjs`, `kalender-liste.mjs`, `kalender-leisten.mjs`, `erinnern.mjs` | Abgleich mit dem Kalender des Geräts, Formular und Zeilen, einklappbare Leisten, Erinnerungen und Farben. **Vorlage ist die Familienakte** (`lib/kalender*.ts`, `app/kalender-*.ts`, `app/mein-kalender.tsx`; Klaus 2026-12-31: „1:1 nachbauen, wenn es machbar ist“): vor jeder Änderung dort nachsehen. Der Android-Baustein kommt mit `node tools/kalender-plugin.mjs <familienakte>` von dort, ⛔ nie von Hand |
| `app/rechts.mjs`, `tipps.mjs` | Menü der rechten Maustaste, Hinweise beim Drüberfahren (ein neuer Knopf bekommt seinen Satz in `WAS`) |
| `app/geraet.mjs`, `paket/` | was die Android- und Windows-App mehr kann; Hüllen und Bau: [`docs/APK-UND-WINDOWS.md`](docs/APK-UND-WINDOWS.md). Das Android-Projekt entsteht bei jedem Bau neu, geändert wird `paket/android.mjs` |
| `app/video.mjs`, `vendor/video/` | Erklärvideo als Handbuch: Hilfe in den Einstellungen, Kamera oben, wenn es zur Seite ein Kapitel gibt (`SEITEN`); ist dort kein Platz (gemessen, `kameraPassen` in `kopf.mjs`), steht „Erklärvideo“ unter „Alle Knöpfe“. Baustein und Anleitung aus Workflow PDF Pro. Lädt erst auf Tipp |
| `vendor/` | Scanner, Texterkennung, PDF, Schrift: byte-gleich aus Workflow-PDF und Workflow-PDF-Pro, neu ziehen mit `node tools/vendor-holen.mjs <workflow-pdf> <workflow-pdf-pro>`. ⛔ nie hier ändern |
| `kern/` | Küchen-Kern aus Mein-Rezeptbuch (byte-gleich) und Haushaltsbuch der Privaten Akte (`haushalt/`, nur ohne Typen). ⛔ nie hier ändern, neu ziehen mit `node tools/kern-holen.mjs <rezeptbuch> <private-akte>`; Prüfsummen in `kern/HERKUNFT.json` |
| `assets/akte.css`, `app/zeichen-akte.mjs` | aus der Privaten Akte, erzeugt mit `node tools/akte-stil.mjs <pfad>`. ⛔ nie von Hand; nach neuen Klassen neu erzeugen |
| `assets/app.css` | nur was die Private Akte nicht hat |

## Prüfen

```bash
npm install playwright-core   # einmal
npm test                      # Drift-Guard, comm-core, reine Rechnung, Vorrat vollständig
npm run test:browser          # App, Nachrichten und Knoten im echten Browser, nebeneinander
node tests/akte-echt.mjs <private-akte>   # Abgleich gegen die echte Private Akte und den Kern des Rezeptbuchs
node tests/familie-echt.mjs <familienakte>   # Familientermine gegen den TypeScript-Kern der Familienakte
node tests/bedeutung-echt.mjs <ordner>    # Suche nach Bedeutung mit dem echten Sprachmodell (Ordner mit den sechs Dateien)
node tests/wechsel-echt.mjs <ordner>       # übersteht eine vorhandene Kennung neue Module? (Ordner mit den alten)
npm run gegenprobe            # nimmt jede Zusicherung einzeln weg
npm run bilder -- <ordner>    # Bilder in Tablet-, Handy- und kleiner Größe
```

## Was hier leicht kaputtgeht

- **Alte Einträge im Browser bleiben liegen:** `kz_state_v1` ist der Schlüssel der verschlüsselten Nachrichten, `kz_recipes` liest niemand mehr. Beide nie löschen.
- **Nichts Erfundenes:** ein Termin ohne gesagten Tag bekommt keinen, die App fragt. Was noch nicht gebaut ist, hat keinen Knopf.
- **Vorrat = eine Fassung** (Abweichung von NETZWEIT § 3b „Seiten Netz-zuerst“, mit Grund): `app/` und `kern/` holen sich gegenseitig ohne `?v=`,
  Netz-zuerst mischte zwei Fassungen. Darum alles aus dem Vorrat, dazu das Update-Fähnchen neben der Fassung und „Updates“ in den
  Einstellungen (statt ⟳ in der Kopfleiste). Neue Dateien trägt `node tools/vorrat.mjs` in `sw.js` ein; `tests/rechnen.test.mjs` merkt es.
- **Rezeptbuch und Mixarium im selben Browser:** der Notizblock liest deren Speicher (`KuechenKern-…`) nur, weil alle Apps unter derselben Adresse liegen, und legt ihn nie an.
- **Notizblatt:** `s.gr` ist die Schriftgröße in Punkt (A4 = 595,28 Punkt breit), gemerkt in `Z.wahl.blSchrift`. Schriftgrößen nur in `cqw` und nur Noto Sans; die PDF übernimmt die Zeilen, wie der Browser sie umbricht (`ausmessen`). Ein `px` darin, und Ausgabe und Blatt laufen auseinander.
- **Markierungen:** wer `s.t` eines Stücks ändert, ruft `M.textNeu` (die Marke hängt an den Zeichen); wer ein Stück entfernt, `M.mitStueck`. Die Fläche `.mkf` unter dem Finger nie neu anlegen, sonst reißt der Zug ab.
- **Schriftgrößen in `rem`** (`node tools/rem.mjs` stellt um, `npm test` merkt es). Die Android-App vergrößert nicht selbst (`setTextZoom(100)`), sondern sagt der Seite die Systemschrift; sonst verrutscht der Umbruch auf dem Notizblatt. Der Kalender hängt nur an A··A (`--aa`): Klaus will ihn so groß wie in der Privaten Akte. Alles muss bei 145 % und A··A 150 % passen (`tests/schrift.test.mjs`, `groesse.test.mjs`).
- **Nichts darf die Oberfläche länger als eine halbe Sekunde anhalten:** langer Text wird je Blatt gemessen (`aufteilen`), gespeichert erst, wenn alles fertig ist. Was nach einem `await` etwas anlegt, bekommt `einmal(…)`.
- **Werkzeuge gehören in die Leiste am Rand,** nie als Kasten über den Inhalt (Klaus 2026-12-31). Nur mit Zeichen verdeckt sie nichts: `main` rückt ein (`body[data-sg]`).
- **Das Kalenderbild ist abgenommen** (Klaus 2026-12-31: „Der Kalender ist gut so“): Aufbau und Maße nicht ändern. Formular, Liste und Leisten darunter folgen der Familienakte.
- **Fremde Termine:** nie im Kalender des Geräts löschen, nur ändern, wenn der Mensch sie hier ändert, und dann im richtigen Kalender mit ihrer Länge. Eigene Einträge erkennt man an der Kennung in der Beschreibung, nicht an der Nummer. Was Familienakte, Private Akte und Private Brain eintragen, schützt `ANDERE` (`app/kalender-geraet.mjs` und `tools/kalender-plugin.mjs`, beide gleich halten). Dort von Hand gestellte Erinnerungen bleiben, solange hier niemand andere wählt (`vonHand`); geschrieben wird nur der Teil, der sich geändert hat (`teil`). Die ersten sechs Angaben in `stand()` nie umstellen: sonst gilt auf jedem Gerät jeder Termin als geändert.
- **Was aus dem Kalender kommt** (`geraet`), steht im Kalender und in der Suche, nicht an der Zettelwand (`eigene()`), nicht in der Sicherung und nicht im Abgleich eigener Geräte.
- **`SchwebePlugin`** ist abgenommen („perfekt so, so soll es sein“): Aussehen und Verhalten nicht ändern.
- **Das allgemeine Mikrofon gibt es einmal:** frei schwebend oder in die Leiste gezogen (`mikLage`). Antippen legt die App nie in den Hintergrund.
- **Abgleich:** Stand und Merker immer zusammen mit `sichereAlle` schreiben. Formate (`notizblock-abgleich-1`, `kueche-abgleich-1`, `private-akte-abgleich-1`) nie ändern, sonst findet kein verbundenes Gerät sein Fach. Neue Felder an Zettel, Blatt oder Buchung reisen von selbst mit; was nur hier gilt, gehört in `HIER` (`abgleich-teile.mjs`).
- **Familientermine:** die Reihenfolge in `rundeGanz` (`app/abgleich.mjs`) nie ändern: Zettel der Gruppe holen, eigener Abgleich ganz, erst dann der eigene Zettel. Kein Gerät wechselt von selbst die Gruppe; das Ja zum Portemonnaie gilt nur für dessen Fach (`heft`); ausgeführt wird nur, was im Fenster stand (`giltNoch`). Der Haken gilt einer Gruppe: `familie = { frei, fach, marke }`, hinaus nur in dieses Fach; ein neues Fach nie mit der alten Marke; ohne Marke nur, was hier getippt ist oder dort schon mir gehört (zwei Menschen können dieselben Zettel führen). Was nach einer Antwort des Servers gespeichert wird, prüft vorher, ob es noch dieselbe Gruppe ist. Im Heft kommen Namen nur dazu; eine andere Gruppe ersetzt dort nur der eigene Wechsel, einmal, oder wenn sie beendet ist. Nach einem Wechsel geht kein Termin von selbst mit. `abgl:familie` nie in Sicherung oder Heft. Fremde Termine nie als Zettel und nie in den Kalender des Geräts. Format `familientermine-1` nie ändern.
- **Zwei Mikrofone, nicht mischen:** `TUN.festhalten` (schwebend, „Sprechen“ oben) nimmt alles und sortiert selbst; `TUN.sprechen` gehört zur offenen Seite, auf dem Einkaufszettel nur zum Laden.
- **Alles, was ins Internet will,** fragt vorher `brauchtInternet(…)`; sonst sieht der Mensch nur einen unerklärten Fehler.
- **Einstellungen und „Alle Knöpfe“ bleiben schlicht** wie in der Privaten Akte (Klaus 2026-12-31: „Diese einfache Darstellung reicht“): je Zeile Zeichen, Name, Stand rechts; keine Erklärsätze. Eine neue Zeile kommt über `ZEILEN`.
- **Neue Dateien im Speicher** meldet, wer sie benutzt, in `dateienBenutzt` an; sonst räumt `aufraeumen` sie nach einem Tag weg.
- `package.json` und `app/fassung.mjs` nennen dieselbe Fassung.
- **`comm-core/` ist eine byte-1:1-Kopie** — der Drift-Guard (`tools/drift-guard.mjs`,
  Teil von `npm test`) wacht darüber. Reift die Quelle, wird sie **dort** gepflegt und
  neu kopiert, nicht hier abgewandelt.
- **Cache-Bump:** `CACHE_VERSION` in `sw.js` (`kuechenzettel-vN`) erhöhen, wenn eine
  Datei aus dem Vorrat sich ändert. Sonst liefert der Service-Worker die alte Fassung.
- Logo und Symbole kommen aus `docs/vorschau/logo/` (von Klaus freigegeben, nicht ändern).
- **SBKIM-Module** in `modules/` sind Kanon aus Sage — nie hier ändern; nachgezogen wird
  mit Sages `tools/kanon-verteilen.mjs`, der auch die Pins in `tests/knoten.test.mjs` hebt.
  `modules/noble-secp256k1.js` ist dieselbe Datei wie `comm-core/vendor/…` (sha
  `8f3879ca`); 05b holt sie per relativem Import neben sich.
- **Knoten aus heißt: kein Modul lädt,** auch 05b nicht; `assets/sbkim-init.js` holt es als ES-Modul (Probe A1). Was Modul 23 für Entwickler sagt
  (Verbinden ohne Visitenkarte), fängt der Klebstoff vorher ab.
- **`window.SBKIM_DB_SUFFIX` steht im `<head>`** vor jedem Skript; nie ändern.
- **Zeichen:** die Apps für Android und Windows tragen das Pro-Zeichen (Farbring), der Browser das weiße; getauscht wird nur beim Bau (`proZeichen` in `paket/web.mjs`), eine geänderte Stelle in `index.html` bricht den Bau ab.
- Am Handy ist die Kopfleiste knapp; gemessen bei 320, 360 und 1280 px (`tests/knoten.test.mjs`, B10).

## ⬇ Installieren-Knopf (2026-10-18)

Klaus: *„Den Installieren-Button überall fest einbauen … Wenn es kein Einstellungsfeld gibt, dann oben ins Menü."*
⬇ steht in der Kopfleiste vor dem Knopf „Alle Knöpfe“ (`data-vor="mehrknopf"`, nur das Zeichen).
`assets/installieren.js` ist byte-1:1 aus Sage-Protokol (SHA-256 `e0644084…c3c3`) — dort pflegen, hier neu kopieren.
Als installierte App verschwindet er. ⚠ Am Tablet/Handy nicht gemessen.

## Netzweit

Freibrief zum Selbst-Mergen · Gerätename · frisch von `origin/main` vor jeder Arbeit ·
Ton · kein PII · Ehrlichkeit stehen **einmal** in
**[`Sage-Protokol/docs/NETZWEIT.md`](https://github.com/lausiklauskn-png/Sage-Protokol/blob/main/docs/NETZWEIT.md)**.

```bash
git fetch origin --quiet && git checkout -B <branch> origin/main
git push -u origin refs/heads/<branch>:refs/heads/<branch>
git diff --stat origin/main origin/<branch>     # leer = der PR wäre leer
```

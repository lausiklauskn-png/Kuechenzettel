# Drehplan: Erklärvideo Notizblock

> Der Film ist gebaut, mit 1.0.4. Längen, Kapitelzeiten, Kürzungen und Abweichungen vom Plan stehen in [`README.md`](README.md).

Stand 2027-01-01, geschrieben als Übergabe. Wer hier weiterbaut, braucht kein Vorwissen aus der Sitzung davor.
Was schon gebaut ist und was fehlt, steht kurz in [`UEBERGABE.md`](UEBERGABE.md). Hier steht der ganze Plan.

## 1 · Auftrag

Klaus (2027-01-01, über HS-VIDEO): ein Handbuch als Video, wie bei Workflow PDF Pro, Privater Akte und Familienakte.
Mit dem Finger, mit Kapiteln, zu denen man springen kann. Was ihm am Notizblock wichtig ist, nah am Wortlaut:

- „kein normaler Notizblock“
- Man kann mit Prospekten arbeiten.
- Die Sprachfunktion läuft über anderen Apps: „wie eine Sekretärin schreibt sie im Hintergrund die Termine auf, während man in
  einer anderen App arbeitet“.
- „Das transparente Mikrofon ist da so besonders, also diese Idee.“ Es bekommt ein eigenes, ausführliches Kapitel.

Vorgaben aus dem Auftrag:

- Eröffnung „Was kann der Notizblock?“: sieben kurze Punkte, einzeln nacheinander, groß, **ohne Kleintext**. Am Ende stehen alle
  sieben mindestens 5 Sekunden ruhig zusammen. Die Punkte sind zugleich die Kapitel.
- Danach Kapitel für Kapitel mit dem Finger, ruhiges Tempo. Was die Hand verschiebt oder ausfüllt, sitzt danach richtig und
  bleibt so bis zum Ende.
- Nur zeigen, was in der veröffentlichten Fassung wirklich geht. Was nur die Android-App kann, steht so im Bild.
  Was sich hier nicht echt aufnehmen lässt, darf genau nach dem Code nachgestellt werden. Das wird gemeldet und steht in der README.
- Nur erfundene Daten. Keine echten Namen, Adressen, Marken. Der Prospekt ist selbst erfunden.
- Bild scharf, auch herangezoomt. Der alte Name der App kommt nirgends vor.
- Länge nach Inhalt, Richtwert 3 bis 5 Minuten.
- Nachtrag HS-VIDEO 2 (Klaus am selben Tag): Die Apps zeigen je Seite nur das passende Stück, das Ganze steht in der Hilfe.
  **Jedes Kapitel muss darum allein verständlich sein.**

**Welche Fassung:** Gemessen und geprobt ist alles hier mit **1.0.3** (`main` 5fbb015). Noch am selben Tag, um 17:26 Uhr, kam
**1.0.4** auf `main` (f74f41e), mit APK und Windows-Installer. Gefilmt wird die veröffentlichte Fassung, also jetzt 1.0.4.
Geändert hat sich dort nach dem Quelltext (gelesen, nicht gelaufen): der Fehler mit dem falschen Einkaufszettel ist behoben
(`app/schweben.mjs`), und `app/deuten.mjs` liest Uhrzeiten jetzt auch als Wort. **Alle Szenen müssen mit 1.0.4 neu laufen**
(`aufnahme.mjs --bau`). Die Antworten der App in Abschnitt 6 stammen von 1.0.3 und können sich an Stellen mit Uhrzeit ändern.
Die Fassung im Titel und auf der Tafel kommt von selbst aus `package.json`.

## 2 · Der Film im Überblick

| Teil | Kennung | Name in der Kapitelleiste | Inhalt | Länge (geschätzt) |
|---|---|---|---|---|
| Titel | `titel` | Titel | Logo, „Notizblock“, eine Zeile, Fassung | 4 s |
| Tafel | `ueberblick` | Überblick | „Was kann der Notizblock?“, sieben Punkte einzeln, dann 7 s still | 18 s |
| 1 | `notizen` | Notizen | Notizen und Erinnerungen | 45 s |
| 2 | `kalender` | Kalender | Kalender mit Terminen | 35 s |
| 3 | `einkauf` | Einkauf | Einkaufszettel je Laden | 40 s |
| 4 | `mikrofon` | Mikrofon | Mikrofon über anderen Apps (nur Android) | 115 s |
| 5 | `notizblatt` | Notizblatt | Notizblatt mit Foto und PDF | 55 s |
| 6 | `portemonnaie` | Portemonnaie | Portemonnaie und Rechner | 45 s |
| 7 | `tresor` | Tresor | Tresor: Abgleich und Sicherung | 25 s |
| Schluss | `schluss` | Schluss | Logo, eine Zeile, Adresse | 6 s |

Zusammen etwa 6:25. Das liegt über dem Richtwert. Die Längen sind geschätzt, nicht gemessen: im Probelauf sind die Pausen gekürzt.
Nach der ersten ganzen Aufnahme messen und kürzen. Was sich zuerst streichen lässt, steht in Abschnitt 9.

**Die Kennungen sind endgültig gemeint.** Sie werden später fest in der App verlinkt
(`abspielen.html?id=notizblock-erklaervideo-entwurf&kapitel=<kennung>`). Sie entstehen aus `KAPITEL` in `drehbuch.mjs`.

**Die sieben Punkte der Tafel**, wörtlich:
1 Notizen und Erinnerungen · 2 Kalender mit Terminen · 3 Einkaufszettel je Laden · 4 Mikrofon über anderen Apps ·
5 Notizblatt mit Foto und PDF · 6 Portemonnaie und Rechner · 7 Tresor: Abgleich und Sicherung

### Kapitel und App-Seiten

| Kennung | gehört zu dieser Seite der App | allein verständlich, weil |
|---|---|---|
| `ueberblick` | Startseite, Hilfe | die Tafel nennt alle sieben Punkte |
| `notizen` | „Notizen“ (Ansicht `notizen`) und das Feld der Startseite (`start`) | beginnt auf der Startseite, erklärt Feld, Zettel, Erinnerung, Mikrofon der App, Ordnen |
| `kalender` | „Kalender“ (`kalender`) | beginnt mit dem Tipp auf „Kalender“, legt selbst einen Termin an |
| `einkauf` | „Einkauf“ (`einkauf`) | beginnt mit dem Tipp auf „Einkauf“, legt selbst Sachen und einen Laden an |
| `mikrofon` | Einstellungen, Zeile „Mikrofon über anderen Apps“ (`einstellungen`), und am Einkaufszettel der Knopf „App von … öffnen“ | schaltet selbst ein, zeigt den ganzen Weg; trägt das Schild „Nur in der Android-App“ |
| `notizblatt` | „Notizblatt“ (`blatt`) | beginnt mit einem leeren Blatt |
| `portemonnaie` | „Portemonnaie“ (`geld`) und „Rechner“ (`rechner`) | der Bandtext sagt, dass der Bon abhakt, was auf dem Einkaufszettel stand |
| `tresor` | „Tresor“ (`tresor`), dazu Einstellungen „Sicherung“ | zeigt nur diese Seite |

Jedes Kapitel beginnt mit seiner Kapitelkarte (Nummer, Titel, eine Zeile) und danach auf der Startseite oder mit dem Tipp auf
sein Werkzeug. Kein Bandtext setzt voraus, dass man ein früheres Kapitel gesehen hat. Daten aus früheren Kapiteln dürfen
zu sehen sein (der Einkaufszettel aus Kapitel 4 in Kapitel 6).

**Offen, bitte HS-VIDEO 2 fragen:** Der Rechner hat in der App eine eigene Seite, im Film ist er Teil von Kapitel 6.
Entweder verlinkt die Rechner-Seite `portemonnaie`, oder der Rechner bekommt eine eigene Sprungmarke `rechner`
(achter Knopf in der Kapitelleiste, ohne eigenen Punkt auf der Tafel). Nicht selbst entscheiden: die Kennungen sind endgültig.

## 3 · Bauweise

Die echte App läuft in einem Tablet-Rahmen auf der Bühne (`buehne.html`, 1920×1080; App 1024×640, um 1,25 vergrößert).
Die Hand fährt zu echten Knöpfen, jeder Tipp ist ein echter Mausklick. Unten steht das Erklärband, links das Kapitel.
Aufgenommen wird Bild für Bild mit Zeitstempel (CDP-Screencast), der Schnitt macht daraus 30 Bilder je Sekunde.

### Was woher kommt

| Datei hier | Herkunft |
|---|---|
| `buehne.html` | Aufbau aus Private-Akte PR #315 (`docs/erklaervideo/buehne.html`, Sitzung V4), der wiederum aus Workflow-PDF-Pro PR #174 (V2). Neu: Tafel ohne Kleintext, Schild, fremde Apps, Mikrofon-Leiste, Band „gesprochen“ |
| `aufnahme.mjs` | aus Private-Akte #315, angepasst: Web-Teil aus `paket/web.mjs`, gestellte Hülle, Ziele `wo: 'fremd'` und `wo: 'buehne'`, `sprich()` |
| `server.mjs` | aus Private-Akte #315, dazu `/repo/` nur für das Logo |
| `zeiten.mjs`, `ton.mjs`, `pruefen.mjs` | **unverändert** aus Private-Akte #315. `pruefen.mjs` braucht noch `film.mjs` (fehlt) |
| `hand-zeigen.png`, `hand-tippen.png` | unverändert aus Workflow-PDF-Pro #174 (dieselben wie in Private-Akte #315). Die tippende Hand trägt am Ärmel „W-FloH©“ |
| `schnitt.mjs`, `film.mjs`, Musik | **fehlen noch.** Vorlage: Private-Akte #315 `schnitt.mjs`, `film.mjs`. Dort kommt die Musik aus Code (`musik.mjs`); hier kommt sie aus einer Datei, siehe Abschnitt 7 |
| `huelle.js`, `fremd/`, `waren.js`, `beispiel-bauen.mjs`, `drehbuch.mjs`, `hilfen/` | neu in dieser Sitzung |

Vorbild für die Mikrofon-Szene ist auch das Werbevideo (Notizblock, „Das schwebende Mikrofon“, 0:48 bis 1:05). Seine Quelle
liegt im Depot `family-project`, Zweig `claude/werbevideo-2027-fassung2` (5f99896), PR #423 (Auskunft HS-VIDEO). Ich habe sie
nicht benutzt: Nachrichten-App und Laden-App sind hier neu gebaut, angelehnt an die Bilder des fertigen Werbevideos.

### Werkzeuge im Drehbuch (`S.…` in `aufnahme.mjs`)

`tippe(sel, { wo })`, `zeige(sel, { wo })`, `tippeText(sel, text)`, `zieheVon(x, y, dx, dy)`, `text(html, art)` (Band;
`art = 'sprich'` für Gesprochenes), `kapitel`, `schild`, `nah(rect)` und `fern()` (Kamera), `sprich(satz)`,
`waehleDatei(sel, datei)`, `marke(name)`, `warte(ms)` (im Probelauf gekürzt), `fest(ms)` (immer ganz), `foto(name)`
(nur im Probelauf), `liste(sel)` (zeigt beim Bauen die Knöpfe eines Bereichs).
`wo`: nichts = in der App · `'fremd'` = in der fremden App, die vorn ist · `'buehne'` = auf der Bühne selbst (die Leiste).

## 4 · Echt und nachgestellt

**Echt:** die App selbst. Es ist der Web-Teil von 1.0.3, gebaut mit `paket/web.mjs`, so wie er in der Android-App steckt
(mit dem Pro-Zeichen). Alle Tipps sind echte Klicks. Was die App aus einem Satz macht, rechnet sie selbst. PDF-Import,
Markieren, Foto gerade ziehen, Texterkennung und Bon laufen auf dem Gerät, ohne Netz (gemessen, siehe Abschnitt 6).
Die Aufnahme weist jede fremde Adresse ab.

**Nachgestellt**, weil es im Browser dieser Sitzung nicht geht:

| Was | Wie | Codestelle in der App |
|---|---|---|
| Android-Hülle | `huelle.js` stellt `window.Capacitor` mit den Plugins `Sprache`, `Schweben`, `Geraet`. Alle anderen Plugins fehlen; die App behandelt sie wie im Browser | `app/geraet.mjs` (`android()`, `plugin()`) |
| Sprechen | Der Test-Browser hat keine Spracherkennung. `S.sprich(satz)` gibt den Satz Wort für Wort als Zwischenergebnis, dann ganz (`window.__sag`) | `kern/oberflaeche/diktat.mjs` (`geraetSprache`), `paket/android/java/SprachePlugin.java` |
| Leiste über anderen Apps | In Android gezeichnet. Hier nachgezeichnet in `buehne.html` (`SW`): gleiche Maße in dp, Farben, Texte, Abläufe (aufklappen, 9 s Ruhe, Ziehen, Sprung an den Rand, ✕, –, Haken, Rückgängig). Die **Texte** in der Leiste kommen aus der echten App | `paket/android/java/SchwebePlugin.java` (Klasse `Dienst`), `app/schweben.mjs` |
| Erlaubnis „Über anderen Apps anzeigen“ | `fremd/erlaubnis.html`, frei gezeichnet | `SchwebePlugin.erlauben` (öffnet `ACTION_MANAGE_OVERLAY_PERMISSION`) |
| fremde Apps | `fremd/start.html` (Startbildschirm), `fremd/post.html` (Nachrichten), `fremd/laden.html` (Laden „Mustermarkt“ mit Prospekt). Alle erfunden | – |
| Verdeckt sein | `huelle.js` setzt `document.hidden`, solange eine fremde App vorn ist. Sonst zeichnet die App nach dem Sprechen nicht neu | `app/schweben.mjs` (`if (document.hidden) buehne.zeig()`) |
| Kamera und Dateiwahl | Eine Datei statt der Kamera; das Fenster des Systems ist nicht zu sehen | – |
| Uhr | Die Uhr der App steht auf Montag, 04.01.2027, 10:12 Uhr (fester Versatz, nur im Rahmen der App) | – |
| Hinweisblasen | per CSS aus (`.tipp`). Die App zeigt sie nur mit Maus oder Stift, nie mit dem Finger | `app/tipps.mjs` |
| Schrift der Leiste | Inter statt der Systemschrift von Android | – |

Das Schild im Bild (Kapitel 4): **„Nur in der Android-App“**, darunter klein „Leiste und fremde Apps sind nachgestellt“.
Die Kapitelkarte 4 trägt zusätzlich „Nur in der Android-App“.

**Nicht zeigen**, weil es hier nicht echt ginge: Abgleich über den Server, Kalender des Geräts, Updates, Drucken,
Suche nach Bedeutung (Sprachmodell), verschlüsselte Nachrichten, Mycel und Siegel.

**„Mit Prospekten arbeiten“** heißt im Notizblock genau eins (bestätigt von der Notizblock-Bausitzung): am Einkaufszettel
öffnet ein Knopf die App des Ladens, das Mikrofon steht darüber, und was man sagt, kommt auf den Zettel dieses Ladens.
Einen eigenen Prospekt-Bereich gibt es nicht, und der Notizblock liest nichts aus der anderen App. **Nichts anderes als
Prospekt-Funktion zeigen.** In Kapitel 5 ist der PDF-Import darum ein gewöhnlicher Import („ein PDF“), kein Prospekt-Werkzeug.

## 5 · Erfundene Beispieldaten

`node docs/erklaervideo/beispiel-bauen.mjs` legt sie nach `_roh/beispiel/` (nicht im Depot):

- `prospekt.pdf`: Prospekt des erfundenen Ladens „Mustermarkt“, zwei Seiten A4. Seite 1 „Frisch und knackig“ (Äpfel, Tomaten,
  Salatgurke, Möhren, Bananen, Zitronen), Seite 2 „Fürs Frühstück“ (Mandarinen Netz 1 kg 1,99 · Kaffee 500 g 4,49 ·
  Landbrot 750 g 1,89 · Butter 250 g 1,69 · Eier 10 Stück 2,19 · Konfitüre 450 g 1,59). Bilder selbst gezeichnet (`waren.js`).
- `rezept-foto.jpg`: Rezeptzettel „Apfelkuchen vom Blech“, schräg auf einem Holztisch.
- `bon-foto.jpg`: Kassenbon „MUSTERMARKT, Musterweg 1, 12345 Musterstadt“, 7 Artikel, Summe 15,83 €, Karte, 04.01.2027.

Vor der Aufnahme legt `VORHER` im Drehbuch an (über die eigenen Module der App):

- Zettel: „Maße Regal …“, „Paketnummer nachsehen“, Tagebuch „Heute den Keller aufgeräumt. Drei Kisten weniger.“
- Termine: Elternabend Mi. 06.01. 19:00 · Auto zur Werkstatt Di. 12.01. 08:00 · Geburtstag Oma Sa. 16.01. (ganztägig)
- Erinnerung: Blumen gießen Di. 05.01. 18:00
- Einkauf: Supermarkt (Nudeln, 2 l Milch, Tomaten, Spülmittel, 6 Eier) · Mustermarkt (Kaffee)
- Portemonnaie: Gehalt +2.150,00 · Miete −690,00 · Tanken −52,10 · Bäcker −7,80. Die Startseite zeigt „übrig 1.400,10 €“.

Die fremde Nachricht (Kapitel 4) geht an „Frau Beispiel“, Betreff „Ihr Gartenzaun“.
Die Geräte-Apps der Attrappe heißen Fotos, Mustermarkt, Nachrichten, Uhr, Wetter (`window.__apps` in `aufnahme.mjs`).

## 6 · Die Szenen

Bandtexte stehen wörtlich da. `<b>` ist die hervorgehobene Stelle. „Standzeit“ ist die Pause, in der nichts geschieht.
Antworten der App sind gemessen (Uhr auf dem 04.01.2027), wenn nichts anderes dasteht.

### Vorspann und `anfang` (fertig, gelaufen)

- Vor dem ersten Bild steht die Titelkarte schon da: Logo, **Notizblock**, „Notizen, Termine, Einkauf – und ein Mikrofon über
  allen Apps“, „Fassung 1.0.3“. Standzeit 3,6 s. Marke `kapitel:0`.
- Tafel `B.tafel('Was kann der<br>Notizblock?', 'Fassung 1.0.3', Punkte, 'wisch', 1350, 7000)`: die Punkte kommen im Abstand von
  1,35 s, der neue ist kurz orange. Danach 0,8 s, dann **7 s ganz still** (Marken `tafel:still`, `tafel:ende`).

### 1 · `notizen` (fertig, gelaufen)

Ansicht: Startseite, dann „Notizen“. Alles echt.

| Schritt | Hand | Bandtext | Was die App tut |
|---|---|---|---|
| 1 | zeigt auf `#suchfeld`, 1,5 s | Die Startseite: **ein Feld** für alles – schreiben, sprechen, suchen | – |
| 2 | tippt ins Feld, schreibt „Fahrradschlüssel liegt im Flur“ | (bleibt) | sucht schon beim Tippen: „Zu … habe ich nichts gefunden“ |
| 3 | tippt „Notieren“ (`form[data-form=schnell] button.knopf`) | **Notieren** – der Zettel liegt oben auf der Wand | Meldung „Notiz gespeichert.“, springt zu „Notizen“. Standzeit 2,2 s |
| 4 | tippt „+ Notiz“ (`#main .wkopf [data-a=neu]`), schreibt in `#ntext` „Erinnere mich morgen um 9 Uhr, die Hausverwaltung anzurufen“ | Mit Tag und Uhrzeit wird daraus **von selbst eine Erinnerung** | wählt selbst „Erinnerung“, füllt Tag 05.01.2027 und 09:00. Standzeit 1,8 s |
| 5 | tippt den Haken (`.fenster [data-a=nok]`) | (bleibt) | „Erinnerung steht im Kalender: morgen, 09:00 Uhr“, Zettel „Die Hausverwaltung anrufen“. Standzeit 2,4 s |
| 6 | tippt das Mikrofon der App (`#mikfrei`) | Oder **sprechen**: das Mikrofon der App nimmt alles auf | Fenster „Festhalten“, hört sofort |
| 7 | – (gesprochen) | „Notiz: Geschenk für Oma besorgen“ (Band „gesprochen“) | nach 2 s Ruhe: „Notiz gespeichert.“ (`#serg`). Standzeit 1,7 s, dann ✕ |
| 8 | tippt Filter „Erinnerungen“, dann „Alle“ | Die Zettelwand: **filtern** nach Art … | zeigt nur Erinnerungen, dann alle |
| 9 | zieht „Maße Regal“ an die erste Stelle | … und mit dem Finger **ordnen**: ziehen und ablegen | der Zettel liegt danach vorn und bleibt dort |

### 2 · `kalender` (fertig; nach der letzten Änderung nicht neu gelaufen)

Ansicht: „Kalender“. Alles echt. Geändert und noch nicht neu gelaufen: Uhrzeit 10:30 (vorher 15:30; die Wochenansicht zeigt nur
etwa 7 bis 15 Uhr, 15:30 lag außerhalb).

| Schritt | Hand | Bandtext | Was die App tut |
|---|---|---|---|
| 1 | tippt „Kalender“ (`#werkleiste [data-werk=kalender]`) | Der **Kalender**: Termine und Erinnerungen auf einen Blick | Monat Januar 2027, heute ist der 4. |
| 2 | tippt den 6. (`[data-a=ktag][data-tag="2027-01-06"]`) | Einen Tag antippen – unten steht, **was dort anliegt** | Liste des Tags: Elternabend 19:00 |
| 3 | tippt den 14., dann „+ Termin“ (`#main .kneu[data-a=kneu]`) | **+ Termin**: Tag wählen, Titel und Uhrzeit eintragen | Formular unter dem Kalender |
| 4 | schreibt „Friseur“ in `#kftitel`, tippt vorn ins Uhrzeitfeld (`.kform input[name=zeit]`, `fx: 0.1`), schreibt 1030 | (bleibt) | – |
| 5 | tippt „Eintragen“ (`.kform button.knopf:not(.hell)`) | (bleibt) | mit 15:30 gemessen: „Eingetragen: Friseur – Do., 14. Jan., 15:30 Uhr“. Standzeit 1,7 s |
| 6 | tippt „Woche“, dann „Monat“ (`[data-a=kalart][data-k=…]`) | Andere Ansicht? **Tag, Woche, Monat, Jahr** | Woche 11.01. bis 17.01., dann wieder Monat |
| 7 | tippt „Zeitraum“ (`[data-a=kliste][data-k=raum]`), dann den Kreis bei „Blumen gießen“ (`[data-a=kok][data-id=…]`) | Erledigt? **Abhaken** – der Eintrag bleibt sichtbar | „Erledigt: Blumen gießen“ mit „Rückgängig“ |

Möglich, nur gesagt und nicht gezeigt: „Verbinden“ gleicht in der Android-App mit dem Kalender des Geräts ab. Hier nicht
gemessen (das Plugin fehlt in der Attrappe). Wenn es in den Film kommt, dann mit dem Schild und nur als Zeigen auf den Knopf.

### 3 · `einkauf` (fertig; nach der letzten Änderung nicht neu gelaufen)

Ansicht: „Einkauf“. Alles echt bis auf das Sprechen. Neu und noch nicht gelaufen: nach dem Sprechen zeigt die Hand auf den
neuen Laden „Baumarkt“ (er steht unter den beiden anderen), dann rollt die Seite wieder nach oben.

| Schritt | Hand | Bandtext | Was die App tut |
|---|---|---|---|
| 1 | tippt „Einkauf“ (`[data-werk=einkauf]`) | Für jeden Laden **ein eigener Zettel** | Supermarkt und Mustermarkt nebeneinander |
| 2 | Kamera fährt auf den Zettel „Supermarkt“, 2,6 s | Die App ordnet selbst nach **Abteilungen** – so, wie man durch den Laden geht | Gemüse, Milch & Käse, Eier & Backen, Brot & Getreide, Haushalt |
| 3 | schreibt in das Feld des Supermarkts (`section.laden[data-laden=Supermarkt] .edazu input`) „3 Küchenrollen“, Eingabetaste | Einfach hinschreiben: **Menge und Ware** | „+ 3 Küchenrollen · Supermarkt“, steht unter Haushalt mit 3 |
| 4 | tippt „Sprechen“ (`#main .wkopf [data-a=sprechen]`) | Oder **sprechen** – ein neuer Laden entsteht von selbst | Fenster „Für Supermarkt“ |
| 5 | – (gesprochen) | „Bei Baumarkt Holzleim und acht Schrauben kaufen“ | „+ Holzleim · Baumarkt, + 8 Schrauben · Baumarkt“, Fenster heißt jetzt „Für Baumarkt“ und hört weiter. Standzeit 1,9 s, dann ✕ |
| 6 | zeigt auf den Kopf von „Baumarkt“ | (bleibt) | – |
| 7 | hakt „Nudeln“ und „Milch“ ab | Im Laden: **abhaken**, was im Wagen liegt | durchgestrichen, Zähler 2/6 |

### 4 · `mikrofon` (fertig, gelaufen) · Schild „Nur in der Android-App“

Die Kapitelkarte trägt „Nur in der Android-App“. Das Schild steht das ganze Kapitel über rechts oben.
Gesprochen wird mit der Hilfe `einsprechen(S, satz)`: Tipp auf das Mikrofon der Leiste, Band „gesprochen“, warten auf die Antwort.

| Schritt | Hand | Bandtext | Was geschieht |
|---|---|---|---|
| a1 | tippt „Einstellungen“ (`#nav [data-ziel=einstellungen]`), dann die Zeile (`#main [data-a=schweben]`) | Einschalten: **Einstellungen** → Mikrofon über anderen Apps | Fenster der App: „Android fragt dafür einmal nach der Erlaubnis …“ |
| a2 | tippt „Erlaubnis öffnen“ (`[data-a=schwebdarf]`) | Android fragt einmal nach der Erlaubnis **„Über anderen Apps anzeigen“** | nachgestellte Einstellung. Hand schaltet „Notizblock“ ein (`[data-app=notizblock] .schalter`, `wo: 'fremd'`), tippt Zurück (`#zurueck`) |
| a3 | tippt „Jetzt ausprobieren“ (`[data-a=schwebprobe]`) | Eingeschaltet. **Jetzt ausprobieren**: der Notizblock geht in den Hintergrund | Fenster der App: „Eingeschaltet. Sobald du den Notizblock verlässt, steht der runde Knopf da.“ |
| b | zeigt auf den runden Knopf (`#schwebe .mikro`, `wo: 'buehne'`), Kamera nah, 1,9 s | Der Notizblock ist zu – **der runde Knopf bleibt stehen**, über allem | Startbildschirm, Knopf rechts am Rand, 104 dp über dem unteren Rand |
| c1 | tippt „Nachrichten“ (`[data-app=nachrichten]`, `wo: 'fremd'`) | Du arbeitest in einer anderen App und schreibst eine Nachricht … | die Nachricht schreibt sich (`POST1`) |
| c2 | tippt den Knopf | … da fällt dir der Termin ein: **Knopf antippen und sprechen** | Leiste klappt auf, Mikrofon rot, „Ich höre zu …“ |
| c3 | – (gesprochen) | „Termin am Freitag um 14 Uhr Aufmaß Gartenzaun“ | Leiste: „Termin: Aufmaß Gartenzaun · Fr., 8. Jan., 14:00 Uhr“, „Rückgängig“, Haken |
| c4 | Kamera nah auf die Leiste, 2,6 s | Eingetragen – **wie von einer Sekretärin**, und du bleibst in deiner App | – |
| c5 | zeigt auf „Rückgängig“, tippt den Haken (`#schwebe .haken`) | **Rückgängig** nimmt es zurück – der **Haken** heißt: passt so | Leiste wird wieder zum Knopf |
| d | zieht den Knopf nach links | Der Knopf lässt sich **verschieben** – er springt an den nächsten Rand | Knopf sitzt am linken Rand (gemessen: x 968 von rechts, y 83) und bleibt dort |
| e1 | – | Weiterschreiben – und nebenher eine **Notiz** festhalten | die Nachricht schreibt sich weiter (`POST2`), 3,4 s |
| e2 | tippt den Knopf, gesprochen | „Notiz: Angebot für den Gartenzaun bis Montag schicken“ | Leiste: „Notiz gespeichert.“ |
| e3 | tippt auf den Text der Leiste (`#schwebe .zeile`) | Ein Tipp auf den Text **öffnet den Notizblock** – dort steht alles | Notizblock vorn, Zettelwand mit dem neuen Zettel oben |
| f1 | tippt „Einkauf“, dann den Namen „Mustermarkt“ (`[data-a=ladenwahl][data-laden=Mustermarkt]`) | Jetzt der **Prospekt**: am Einkaufszettel den Laden antippen … | Zettel Mustermarkt ist der aktive. **Dieser Tipp ist nötig**, siehe Abschnitt 10 |
| f2 | tippt den Knopf daneben (`[data-a=ladenappauf][data-laden=Mustermarkt]`) | … und daneben **seine App öffnen** | Fenster „App von Mustermarkt: Welche App gehört zu Mustermarkt? …“ |
| f3 | tippt „Mustermarkt“ in der Liste (`[data-a=ladenapp][data-paket="de.beispiel.mustermarkt"]`) | Der Prospekt ist offen – **das Mikrofon steht darüber** | Laden-App vorn, Knopf links |
| f4 | tippt „weiter“ (`#weiter`, `wo: 'fremd'`) | (bleibt) | Seite 2 „Fürs Frühstück“ |
| f5 | tippt den Knopf, gesprochen | „zwei Netze Mandarinen“ | Leiste: „+ 2 Netze Mandarinen · Mustermarkt“ |
| f6 | Kamera nah, 1,8 s | Es steht auf dem **Zettel dieses Ladens** | – |
| f7 | tippt das Mikrofon, gesprochen | „ein Landbrot und Butter“ | „+ 1 Landbrot · Mustermarkt, + Butter · Mustermarkt“ |
| f8 | tippt das Mikrofon, gesprochen: „Konfitüre“. Dann tippt „Rückgängig“ | Doch nicht? **Rückgängig** | „+ Konfitüre · Mustermarkt“, danach „Zurückgenommen.“ |
| f9 | zeigt auf ✕, tippt – | **–** macht die Leiste klein, **✕** schließt sie | Leiste wird zum Knopf |
| g1 | wischt am Griff unten nach oben (`#griff`, `wo: 'fremd'`), tippt „Notizblock“ | Zurück im Notizblock: **alles steht auf dem Zettel** von Mustermarkt | Startbildschirm, dann Notizblock. Gemessen: Mandarinen 2 Netze · Butter · Landbrot 1 · Kaffee |
| g2 | tippt „Kalender“, dann den 8. | Und der Termin steht **im Kalender** | Freitag, 8. Januar: Aufmaß Gartenzaun 14:00 |

Noch zu richten: Während des Sprechens parkt die Hand unten in der Mitte (`B.handZu(B.W * 0.5, 820)` in `einsprechen`).
Im herangezoomten Bild liegt sie dort über dem Griff. Besser rechts neben dem Band parken, etwa `(B.W * 0.885, 930)`.

### 5 · `notizblatt` (offen: Szene fehlt, Abläufe gemessen)

Ansicht: „Notizblatt“. Alles echt bis auf die Dateiwahl. Vorschlag:

| Schritt | Hand | Bandtext | Gemessen |
|---|---|---|---|
| 1 | tippt „Notizblatt“ (`[data-werk=blatt]`) | Das **Notizblatt**: Platz für Text, Fotos und Dateien | leer: „Ein leeres Blatt für Text, Fotos und Dateien.“, Knöpfe „Neues Blatt“ (`[data-a=blneu]`), „Import“ (`[data-a=bldatei]`) |
| 2 | tippt „Import“, Datei `prospekt.pdf` (`S.waehleDatei`) | **Import**: ein PDF kommt Seite für Seite aufs Blatt | 1,4 bis 2,5 s. Jede Seite wird ein Blatt (Bild mit Wörtern: 169 und 159). Links stehen die Blätter klein |
| 3 | tippt „Markieren“ (`#sg [data-a=markieren]`) | **Markieren**: mit dem Textmarker über die Zeile ziehen | Leiste wechselt: Fertig, Rückgängig, Wiederholen, Textmarker, Unterstreichen, Malen, Radieren, Text kopieren, Notiz, fünf Farben |
| 4 | zieht über eine Zeile | (bleibt) | An einem Probe-PDF: Zug über „Butter 250 g 1,69 €“ ergab eine gelbe Marke genau über diesen Wörtern |
| 5 | tippt „Fertig“ (`[data-a=mkfertig]`) | (bleibt) | – |
| 6 | tippt „+“ für ein neues Blatt, dann „Foto“ (`#sg [data-a=blfoto]`), Datei `rezept-foto.jpg` | **Foto**: schief fotografiert? Die App zieht es gerade | 1,0 s. Fenster „Foto gerade ziehen“: „Automatisch gerade gezogen.“, Knöpfe „Auf das Blatt“, „Text lesen“, „Ecken ändern“, Filter Farbe, Grau, Schwarzweiß, Wie fotografiert |
| 7 | tippt „Text lesen“ (`[data-a=fotolesen]`) | **Text lesen** – auf dem Gerät, ohne Internet | 2,4 s beim ersten Mal. Der Text steht fehlerfrei in `#fototext` |
| 8 | tippt „Auf das Blatt“ (`[data-a=fotoauf]`) | (bleibt) | Bild liegt auf dem Blatt, mit Text und 43 Wörtern |
| 9 | tippt „Speichern als“ (`#sg [data-a=blspeichern]`) | **Speichern als** PDF, Word, Text oder Bild | Fenster mit „Dieses Blatt“ / „Alle n Blätter“ und den vier Arten (`[data-a=blhinaus][data-k=pdf|docx|txt|jpg]`) |

Nicht gemessen: auf welchem Blatt die App nach dem Import steht; wo genau die Wörter des Prospekts liegen (die Wörter eines
PDF kommen in Stücken, zum Beispiel „M“, „ust“, „e“; eine Zeile sind alle Stücke mit gleichem y); was nach dem Tipp auf „PDF“
im Bild steht (in der Attrappe lädt der Browser die Datei). Vorschlag: das Fenster zeigen und schließen, oder vorher messen.
Die Lage der Wörter steht in `Z.blaetter[…].st[…].worte` als `[Text, x, y, Breite, Höhe]` in Prozent des Bilds.
Den PDF-Import im Band nicht „Prospekt-Funktion“ nennen (Abschnitt 4).

### 6 · `portemonnaie` (offen: Szene fehlt, Abläufe zum Teil gemessen)

Ansicht: „Portemonnaie“, dann „Rechner“. Vorschlag:

| Schritt | Hand | Bandtext | Gemessen |
|---|---|---|---|
| 1 | tippt „Portemonnaie“ (`[data-werk=geld]`) | Das **Portemonnaie**: was hereinkam, was hinausging, was bleibt | Eingenommen 2.150,00 € · Ausgegeben 749,90 € · Übrig 1.400,10 € (aus `VORHER` gerechnet; an der Startseite gesehen: 1.400,10 €) |
| 2 | tippt „Bon fotografieren“ (`#main [data-a=bon]`), Datei `bon-foto.jpg` | **Bon fotografieren**: die App liest Laden, Betrag und Artikel | Fenster „Foto gerade ziehen“ mit Knopf „Bon lesen“ (0,4 s) |
| 3 | tippt „Bon lesen“ (`[data-a=fotoauf]`) | (bleibt) | Gelesen (über die Module der App gemessen): Mustermarkt · 15,83 € · Karte · 04.01.2027 · 7 Artikel. Danach öffnet sich „Eintragen“ (`[data-form=geld]`) |
| 4 | zeigt auf „Auf dem Einkaufszettel abhaken“ | Was auf dem Einkaufszettel stand, **hakt die App gleich ab** | **Noch nicht im Fenster gesehen.** Erwartet: Häkchen für die offenen Sachen von Mustermarkt (`[data-bon]`) und „7 Artikel gelesen“ |
| 5 | tippt „Speichern“ (`[data-form=geld] button.knopf`) | (bleibt) | Erwartet nach dem Code: „Ausgegeben: 15,83 € · Mustermarkt. n vom Einkaufszettel abgehakt.“ |
| 6 | Kamera auf die Übersicht; tippt „Buchungen“ (`[data-a=geldsicht][data-k=Buchungen]`) | Die Übersicht zeigt, **wofür das Geld ging** | Fächer mit Balken; Buchungen des Monats |
| 7 | tippt „Rechner“ (`[data-werk=rechner]`), Tasten 3 × 4,99 = (`[data-a=rtaste][data-k="…"]`) | Der **Rechner**: das Ergebnis auf einen Zettel oder gleich buchen | Tasten laufen. „Buchen“ (`[data-a=rbuchen]`) öffnet ein Fenster; sein Inhalt und „Auf Zettel“ (`[data-a=rzettel]`) sind **nicht ausgemessen** |

### 7 · `tresor` (offen: Szene fehlt, Seite gesehen)

Ansicht: „Tresor“. Nichts antippen, was ins Netz will. Vorschlag:

| Schritt | Hand | Bandtext | Gemessen |
|---|---|---|---|
| 1 | tippt „Tresor“ (`[data-werk=tresor]`) | Der **Tresor**: Handy, Tablet und PC gleichen sich ab – verschlüsselt, und nur wenn du es willst | Zeilen: „Handy, Tablet und PC abgleichen · Aus“ (`[data-a=abgleigen]`), „Portemonnaie gemeinsam führen“ (`[data-a=abglakte]`), „Zu einem Zettel dazukommen“ (`[data-a=listedazu]`) |
| 2 | zeigt auf „Portemonnaie gemeinsam führen“ | Das Portemonnaie lässt sich **gemeinsam mit der Privaten Akte** führen | nur zeigen |
| 3 | tippt „Sicherung speichern“ (`[data-a=sichern]`) | **Sicherung speichern**: alles in einer Datei | Erwartet nach dem Code: Meldung „Die Sicherung liegt bei den Downloads.“ Nicht gelaufen |
| 4 | zeigt auf das Netz-Zeichen oben (`#netzknopf`), Kamera nah | Ohne Konto. Das Internet ist für die App **ab Werk aus** | Zeichen rot durchgestrichen |

„Verschlüsselt“ steht so in der `README.md` der App. Den Abgleich selbst habe ich nicht gemessen; er braucht den Server.

### `schluss` (offen: Szene fehlt)

Nach dem Vorbild Private Akte: Band und Kapitelzeile weg, Hand weg, Marke `schluss`, dann Karte mit Logo, **Notizblock**,
„ohne Konto · ohne Cloud · alles bleibt auf deinem Gerät“, Adresse „family-projekt.de“. Übergang `irisMitte`, Standzeit 5,2 s.

## 7 · Musik

Noch nicht entschieden; Klaus überlegt. Für den Entwurf Stück A (ruhig, Herkunft Higgsfield, von Klaus bezahlt). Die Adresse
steht im Auftrag von HS-VIDEO. **Die Datei kommt nie in ein Depot.** Keine selbst programmierte Musik, keine bezahlte Erzeugung.
Die Tonspur soll austauschbar sein: eine Datei hinein, das Bild bleibt (`schnitt.mjs --nur-ton` im Vorbild).

Gemessen: MP3, 234,06 s, 44,1 kHz, Stereo. Angaben von V2 (Workflow PDF Pro), dort gemessen, hier nicht nachgemessen:

- Pausentakt: fast still von 190,52 bis 193,04 s. Herausnehmen: A von 0 bis 190,47, dann ab 192,7377, 0,04 s überblendet
  (`acrossfade=d=0.04:c1=tri:c2=tri`). Ergebnis 231,72 s.
- Takt: 104 Schläge je Minute durchgehend. Schlag 0,5769 s, Takt 2,3077 s. Taktanfänge auf Vielfachen von 2,3077 s ab 0.
- Der Schlussakkord liegt bei 226,8 s, der Ausklang endet bei 233,5 s (beides im unbearbeiteten Stück).
- Pegel: −4,2 dB auf die unbearbeitete MP3 ergibt rund −17,5 LUFS. Im Schnitt nicht noch einmal absenken.
- Länger machen: ein Sprung **zurück** um ganze Takte, am besten 8 oder 16 (16 Takte = 36,92 s), 0,25 s überblendet.
  A wechselt zwischen E-Moll und A-Moll: die Naht nur zwischen Abschnitten gleicher Harmonie. Ob sich zwei Abschnitte gleichen,
  hat niemand gemessen. Das ist vor dem Schnitt zu messen (Ähnlichkeit der Abschnitte).
- V2s Rechenweg: Workflow-PDF-Pro, Zweig `claude/erklaervideo-2027`, `docs/erklaervideo/musik.mjs` (Teil „kurz“: nur A, Schluss
  auf dem Filmende).

Ziel: der Schluss des Stücks fällt auf die Schlusskarte. Mögliche Filmlängen mit ganzen 16 Takten mehr: 268,6 · 305,6 · 342,5 · 379,4 s.

## 8 · Schnitt und Abgabe (aus dem Auftrag)

- Drei Auflösungen 1080p, 720p, 480p: H.264 High, Level höchstens 4.1, yuv420p, 30 Bilder/s, `+faststart`, AAC.
  Obergrenzen 1080p 2 bis 3 Mbit/s, 720p 1,2, 480p 0,6. **Zusammen höchstens 50 MB.** Das Budget bindet: bei 6 Minuten
  bleiben für alle drei zusammen rund 1,1 Mbit/s. Das Vorbild Private Akte kommt mit fester Güte (crf 24 · 23,5 · 24) und
  halber Datenrate in den Kamerafahrten auf 44,2 MB bei 5:19.
- Kapitel: `kapitel.json` im Format der Videoseite, je Kapitel `{ id, t, titel }`. `t` ist die Sekunde, in der das Schild
  ganz dasteht; dort liegt ein Schlüsselbild.
- Ablage in `Family-Projekt.de-Video`: Hauptfassung 720p `notizblock-erklaervideo-entwurf`, dazu `…-1080p` und `…-480p` mit
  `--fassung-von notizblock-erklaervideo-entwurf`; alle mit `--anlauf --ohne-film --kapitel`. Alles in **einem** PR, vorher
  `main` frisch holen (auch das Werkzeug), `node tests/smoke.mjs` grün. Pushen in Etappen (etwa fünf Teile je Push).
  **Nicht selbst zusammenführen:** „bereit“ melden, HS-VIDEO 2 prüft und führt zusammen.
- Den fertigen Film an Standbildern alle paar Sekunden ansehen (`pruefen.mjs`).
- Am Ende eine `README.md` hier, wie in den Vorbildern: Film, Fassungen, neu bauen, echt und nachgestellt, Musik, geprüft und
  nicht geprüft, beim Drehen gefunden.

## 9 · Wenn der Film zu lang wird

In dieser Reihenfolge streichen, jedes Stück für sich:

1. Kapitel 4, Schritt f8 („Konfitüre“ und „Rückgängig“): etwa 9 s. „Rückgängig“ ist in c5 schon gezeigt.
2. Kapitel 2, Schritt 6 (Wochenansicht): etwa 5 s.
3. Kapitel 1, Schritt 8 (Filter): etwa 4 s.
4. Kapitel 4, Schritt g2 (Kalender am Ende): etwa 6 s. Dann sagt der Bandtext in g1 den Termin mit.
5. Kapitel 6, der Rechner: etwa 10 s. Nur, wenn HS-VIDEO 2 zustimmt (Punkt 6 heißt „Portemonnaie und Rechner“).

Nicht kürzen: die Tafel (7 s still), das ruhige Tempo der Hand, das Einschalten in Kapitel 4.

## 10 · Stolperstellen

1. **Laden-App, Fassung 1.0.3:** Öffnet man am Einkaufszettel die App eines Ladens, landet das Gesprochene auf dem zuletzt
   aktiven Zettel, nicht auf dem des Ladens (`app/schweben.mjs`, `hoerZu`: `const S = plugin('Sprache')` verdeckt den Stand `S`).
   Darum tippt die Hand zuerst den Ladennamen an. In **1.0.4 ist es nach dem Quelltext behoben** (das Plugin heißt dort `ohr`);
   gelaufen ist das hier nicht. **Vor der Aufnahme nachsehen, welche Fassung veröffentlicht ist, diese filmen und den Weg einmal
   ohne den Tipp auf den Namen proben.** Die Reihenfolge im Drehbuch (erst Name, dann App-Knopf) stimmt vorher und nachher.
2. **Marken in eigenen Texten der App:** Das „?“ im Fenster „Festhalten“ nennt „Rossmann“ und „Edeka“. Der Ruhe-Hinweis der
   Leiste lautet „Erinnerung, Termin, Notiz oder „bei Rossmann …““. Er ist nur zu sehen, wenn man den Knopf **lange drückt**.
   Also: „?“ nie öffnen, den Knopf nie lange drücken. Im normalen Ablauf (tippen, sprechen, Haken) erscheint er nicht.
3. **Nach „Notieren“ springt die App** zur passenden Seite (Notizen, Kalender, Einkauf, Portemonnaie). Das Feld der Startseite
   ist dann weg.
4. **`#toast` nie entfernen**, nur die Klasse `da` wegnehmen. Sonst wirft die nächste Meldung einen Fehler.
5. **Ziehen:** vor dem Loslassen still halten. Loslassen im Schwung heißt in der App „hinausgeworfen“, also gelöscht.
6. **Uhrzeitfeld:** vorn antippen (`fx: 0.1`), sonst landet die Eingabe bei den Minuten.
7. **Deutsch im Browser:** Datumsfelder (TT.MM.JJJJ) und Meldungen des Browsers sind nur deutsch mit dem ganzen Chromium
   (`channel: 'chromium'`) und wenn das System `de_DE.UTF-8` kennt: einmal `localedef -i de_DE -f UTF-8 de_DE.UTF-8`.
   Mit der schlanken Fassung ohne Fenster stand „Please enter a valid value“ im Bild. Gemessen.
8. **Bon:** Mit einer gestrichelten Trennlinie vor der Summe las die App die rechte Spalte nicht („Eine Endsumme habe ich nicht
   gefunden“). Das Beispiel hat darum keine. Gemessen nur an gezeichneten Bons, nicht an einem echten.
9. **Die App zeichnet ihre Seite oft neu.** Eigene Marken an Elementen gehen verloren. Nur über die festen `data-…` zugreifen.
10. **Steht das Bild am Ende still**, schickt der Screencast kein Bild mehr. `aufnahme.mjs` hält darum das echte Ende fest (`ende`).
11. **Im Fenster „Für …“ (Einkauf) hört die App nach der Antwort weiter.** Das Fenster muss von Hand zu.
12. **`warte` und `fest`:** Im Probelauf sind `warte`-Pausen gekürzt. Was die App braucht, mit `fest` warten.
13. **Start-Feld:** Schon beim Tippen sucht die App und bietet „Auch nach Bedeutung suchen?“ an. Das steht kurz im Bild.
14. **„um acht“ als Wort** las 1.0.3 nicht als Uhrzeit („Um acht an die Mülltonne · morgen, 09:00 Uhr“). Mit „um 8 Uhr“ stimmte
    es. 1.0.4 soll beides lesen (`app/deuten.mjs`, hier nicht gelaufen). Sätze im Film trotzdem mit Ziffer und „Uhr“.
15. **Ein Termin ohne Tag** bekommt keinen: Die Leiste sagt dann „… dazu fehlt noch etwas. Tippe hier, es steht im Notizblock bereit.“
16. **Attrappe:** Es gibt nur `Sprache`, `Schweben`, `Geraet`. Speichern und Teilen laufen darum wie im Browser (die Datei wird
    geladen; `aufnahme.mjs` nennt sie am Ende). Der Kalender des Geräts fehlt.

## 11 · Funde an der App (gemeldet)

- Laden-App und falscher Zettel (Stolperstelle 1): an die Notizblock-Bausitzung gemeldet, dort bestätigt, in 1.0.4 geändert.
- „um acht“ ohne „Uhr“: gemeldet, in 1.0.4 geändert.
- Marken in Beispielsätzen (Stolperstelle 2) und der Bon mit Trennlinie (Stolperstelle 8): am 2027-01-01 an HS-VIDEO 2 gemeldet.
  Die Notizblock-Bausitzung war da nicht mehr erreichbar; dort ist es noch nicht angekommen.

Alle Messungen stammen aus dem Browser mit der Attrappe. **Am echten Gerät ist nichts geprüft.**

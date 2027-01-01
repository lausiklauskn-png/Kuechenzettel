# Übergabe: Erklärvideo Notizblock

> **Erledigt (2027-01-01):** Der Film ist fertig gebaut, alle Kapitel gibt es. Was gilt, steht in [`README.md`](README.md).
> Der Text darunter ist der Stand davor.

Stand 2027-01-01. Die Sitzung davor (V5) hat gemessen, die Bühne gebaut und vier von sieben Kapiteln geschrieben.
Dann hat HS-VIDEO 2 angehalten: Klaus will sparen, eine eigene Sitzung baut weiter. **Es ist noch nichts aufgenommen,
geschnitten oder abgelegt.** Der ganze Plan steht in [`DREHPLAN.md`](DREHPLAN.md).

Hauptsitzung: HS-VIDEO 2, `session_01PwFFS2tXjE5YwGcujmersV`. Freigaben gibt nur Klaus. Die App selbst nicht ändern.

**Achtung, neue Fassung:** Gemessen und geprobt ist alles mit 1.0.3. Seit 17:26 Uhr am selben Tag ist **1.0.4** veröffentlicht
(`main` f74f41e). Dieser Zweig steht auf 1.0.4, gelaufen ist damit noch nichts. Zuerst `aufnahme.mjs --bau` und jede Szene neu proben.

## Stand je Szene

| Szene | Kapitel | Stand |
|---|---|---|
| Vorspann, `anfang` | Titel, Tafel | **fertig**, im Probelauf gelaufen, Standbilder angesehen |
| `notizen` | 1 | **fertig**, gelaufen, angesehen |
| `kalender` | 2 | **fertig bis auf einen Lauf:** gelaufen und angesehen mit 15:30. Danach auf 10:30 geändert, **nicht neu gelaufen** |
| `einkauf` | 3 | **fertig bis auf einen Lauf:** gelaufen und angesehen. Danach das Zeigen auf „Baumarkt“ eingefügt, **nicht neu gelaufen** |
| `mikrofon` | 4 | **fertig**, gelaufen, angesehen. Offen: die Hand parkt beim Sprechen unten in der Mitte, besser rechts neben dem Band |
| `notizblatt` | 5 | **offen.** Szene fehlt. Abläufe gemessen (Drehplan 6 · 5) |
| `portemonnaie` | 6 | **offen.** Szene fehlt. Bon gemessen, das Formular danach und der Rechner nicht ganz (Drehplan 6 · 6) |
| `tresor` | 7 | **offen.** Szene fehlt. Seite gesehen |
| `schluss` | Schluss | **offen.** Szene fehlt |

„Gelaufen“ heißt: Probelauf ohne Aufnahme (`--dev`), mit gekürzten Pausen. Die echten Längen kennt noch niemand.

## Stand der Werkzeuge

| Datei | Stand |
|---|---|
| `buehne.html` | fertig: Gerät, Hand, Band, Tafel ohne Kleintext, Kapitelkarte, Schild, fremde Apps, Mikrofon-Leiste |
| `huelle.js` | fertig: gestellte Android-Hülle (Plugins Sprache, Schweben, Geraet) |
| `fremd/` | fertig: Startbildschirm, Nachrichten, Laden „Mustermarkt“, Erlaubnis |
| `waren.js`, `beispiel-bauen.mjs` | fertig: Prospekt als PDF, Rezept-Foto, Bon-Foto |
| `aufnahme.mjs`, `server.mjs` | fertig. Die ganze Aufnahme (ohne `--dev`) ist **noch nie gelaufen** |
| `drehbuch.mjs` | Szenen wie oben |
| `zeiten.mjs`, `ton.mjs`, `pruefen.mjs` | unverändert aus Private-Akte PR #315. `pruefen.mjs` läuft erst mit `film.mjs` |
| `film.mjs`, `schnitt.mjs`, `README.md` | **fehlen.** Vorlage Private-Akte #315; die Musik kommt hier aus einer Datei (Drehplan 7) |
| `hilfen/` | Messskripte dieser Sitzung. Nach dem Umzug hierher nur auf Schreibfehler geprüft (`node --check`), **nicht neu gelaufen** |

## So startet man

```bash
localedef -i de_DE -f UTF-8 de_DE.UTF-8           # einmal je Behälter: deutsche Datumsfelder im Browser
node docs/erklaervideo/beispiel-bauen.mjs          # einmal: erfundene Beispiele nach _roh/beispiel
node docs/erklaervideo/aufnahme.mjs --dev --nur=mikrofon   # eine Szene im Probelauf: Standbilder nach _roh/dev
docs/erklaervideo/hilfen/bogen.sh "mikrofon-*.jpg" /tmp/bogen.jpg 4 640   # die Standbilder als ein Bogen
node docs/erklaervideo/aufnahme.mjs --nur=mikrofon         # eine Szene aufnehmen (nach _roh/probe)
node docs/erklaervideo/aufnahme.mjs                        # der ganze Film (nach _roh/quer)
```

Gebraucht werden Node, Playwright mit dem ganzen Chromium, ffmpeg (libx264, aac) und die Schriften Inter und Noto Color Emoji.
`aufnahme.mjs` baut den Web-Teil der App beim ersten Lauf nach `_roh/www` (`--bau` baut neu). `_roh/` liegt nicht im Depot.
Den Film rechnen kann noch nichts: `schnitt.mjs` fehlt.

## Was als Nächstes kommt

1. Nachsehen, welche Fassung der App veröffentlicht ist (am 2027-01-01 abends: 1.0.4). Mit `--bau` neu bauen und alle Szenen neu proben.
2. `kalender` und `einkauf` einmal im Probelauf ansehen. In `einsprechen` die Hand woanders parken.
3. Die Szenen `notizblatt`, `portemonnaie`, `tresor`, `schluss` schreiben (Drehplan 6). In `FOLGE` eintragen.
   Vorher messen, was der Drehplan als „nicht gemessen“ nennt.
4. HS-VIDEO 2 fragen: eigene Sprungmarke `rechner` oder nicht (Drehplan 2).
5. `film.mjs` und `schnitt.mjs` nach dem Vorbild Private-Akte #315. Musik: Stück A aus der Datei, Pausentakt heraus,
   in ganzen Takten verlängern, Schluss auf die Schlusskarte (Drehplan 7). Die Datei nie ins Depot.
6. Ganzen Film aufnehmen, Länge messen, wenn nötig kürzen (Drehplan 9). Vor Aufnahme, Rendern und Ablegen die Nachrichten lesen.
7. Schneiden in 1080p, 720p, 480p, zusammen höchstens 50 MB. Mit `pruefen.mjs` Standbilder alle paar Sekunden ansehen.
8. `README.md` schreiben. Ablegen in `Family-Projekt.de-Video` in einem PR, „bereit“ melden, nicht selbst zusammenführen.

## Kapitel

| Kennung | Titel in der Leiste | Seite der App | allein verständlich |
|---|---|---|---|
| `titel` | Titel | – | – |
| `ueberblick` | Überblick | Startseite, Hilfe | ja: die Tafel nennt alle sieben Punkte |
| `notizen` | Notizen | Notizen, Startseite | ja |
| `kalender` | Kalender | Kalender | ja |
| `einkauf` | Einkauf | Einkauf | ja |
| `mikrofon` | Mikrofon | Einstellungen (Mikrofon über anderen Apps); Einkauf (Knopf „App von … öffnen“). Nur Android | ja: schaltet selbst ein |
| `notizblatt` | Notizblatt | Notizblatt | ja (geplant) |
| `portemonnaie` | Portemonnaie | Portemonnaie, Rechner | ja, wenn der Bandtext das Abhaken erklärt (geplant) |
| `tresor` | Tresor | Tresor, Einstellungen „Sicherung“ | ja (geplant) |
| `schluss` | Schluss | – | – |

Die Kennungen sind endgültig gemeint. Sie kommen aus `KAPITEL` in `drehbuch.mjs`.

## Gemessene Kennungen der Bedienelemente

Die wichtigsten stehen im Drehplan bei jedem Schritt. Dazu:

- Kopf: `#werkleiste [data-werk=notizen|kalender|einkauf|geld|blatt|rechner|tresor]` · rechts `#netzknopf`, `#glockenknopf`,
  `#schriftknopf`, `#mehrknopf` · Leiste links `#nav [data-ziel=start|notizen|papierkorb|einstellungen]` · Mikrofon der App `#mikfrei`
- Werkzeugleiste am Rand: `#sg [data-a=…]`
- Meldung der App: `#toast.da` · Fenster: `.fenster`, schließen `.fenster [data-a=zu]` · Antwort beim Sprechen: `#serg`
- Dateifelder: `#blattdatei` (Import), `#blattfoto`, `#bonfoto`, `#zettelfoto`, `#kamera`
- Leiste auf der Bühne (`wo: 'buehne'`): `#schwebe` mit `.weg`, `.minus`, `.zeile`, `.rueck`, `.haken`, `.kamera`, `.mikro`.
  Ihr Zustand: `B.schwebe.zustand()`
- Fremde Apps (`wo: 'fremd'`): Start `[data-app=nachrichten|laden|notizblock|…]` · Laden `#weiter`, `#zurueck` ·
  Erlaubnis `[data-app=notizblock] .schalter`, `#zurueck` · überall der Griff `#griff` (nach oben wischen: Startbildschirm)
- In der App zum Nachsehen: `__nb.Z` (gespeichert), `__nb.S` (Ansicht), `__nb.buehne.geh('einkauf')`, `__nb.verarbeite(satz, '')`

## Stolperstellen, kurz

Ausführlich im Drehplan, Abschnitt 10. Die drei wichtigsten:

1. Vor dem App-Knopf am Laden erst den **Ladennamen** antippen (Fehler in 1.0.3, gemeldet; in 1.0.4 nach dem Quelltext behoben, hier nicht gelaufen).
2. Den Knopf der Leiste **nie lange drücken** und das „?“ im Sprechfenster nie öffnen: dort stehen Marken.
3. Beim Ziehen vor dem Loslassen **still halten**, sonst löscht die App.

## Nicht im Depot

`_roh/` (Web-Teil, Beispiele, Standbilder) und die Musik. Standbilder habe ich nicht mitgegeben; jeder Probelauf legt sie neu an.

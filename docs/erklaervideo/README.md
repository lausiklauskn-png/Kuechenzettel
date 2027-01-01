# Erklärvideo Notizblock

Ein Handbuch als Video: die App wird mit dem Finger gezeigt, Kapitel für Kapitel. Jedes Kapitel ist für sich allein verständlich,
damit die App auf jeder Seite nur das passende Stück öffnen kann. Der Plan dahinter steht in [`DREHPLAN.md`](DREHPLAN.md).
Abgelegt ist der Film in `Family-Projekt.de-Video` als `notizblock-erklaervideo-entwurf` (720p), dazu `…-1080p` und `…-480p`.

## Der Film

Stand 2027-01-01, mit Notizblock 1.0.4. Länge 6:49, Ton AAC, 30 Bilder je Sekunde, H.264 High.
1080p 22,1 MB · 720p 15,7 MB · 480p 11,4 MB, zusammen 49,3 MB (Obergrenze des Auftrags: 50).

| Kennung | Name in der Leiste | ab Sekunde | gehört zu dieser Seite der App |
|---|---|---|---|
| `titel` | Titel | 0 | – |
| `ueberblick` | Überblick | 4,9 | Startseite, Hilfe |
| `notizen` | Notizen | 23,533 | Notizen, Startseite |
| `kalender` | Kalender | 68,7 | Kalender |
| `einkauf` | Einkauf | 102,9 | Einkauf |
| `mikrofon` | Mikrofon | 144,7 | Einstellungen „Mikrofon über anderen Apps“; Einkauf, Knopf „App von … öffnen“ (nur Android) |
| `notizblatt` | Notizblatt | 275,6 | Notizblatt |
| `portemonnaie` | Portemonnaie | 321,7 | Portemonnaie |
| `rechner` | Rechner | 352,233 | Rechner |
| `tresor` | Tresor | 378,1 | Tresor; Einstellungen „Sicherung“ |
| `schluss` | Schluss | 402,333 | – |

**Länger als die gewünschten 6 Minuten.** Gestrichen sind aus dem Drehplan (Abschnitt 9) die Wochenansicht, der Filter und
„Konfitüre / Rückgängig“, dazu das Teilen des Einkaufszettels im Tresor. Stehen blieb „Und der Termin steht im Kalender“ am Ende
von Kapitel 4 (rund 8 s), weil das Kapitel sonst nicht zeigt, wo der gesprochene Termin landet. Die nächste Kürzung wäre diese.

Der Rechner gehört auf der Tafel zu Punkt 6, hat aber eine eigene Karte mit „+“ statt einer Nummer.

Bauzeiten, hier gemessen mit vier Kernen: Beispiele wenige Sekunden · Probelauf je Szene 15 bis 80 s · Aufnahme rund 7 min ·
Schnitt rund 8 min (drei Größen nebeneinander) · `--nur-ton` unter einer Minute · Prüfung rund 30 s je Größe.

## Neu bauen

```bash
localedef -i de_DE -f UTF-8 de_DE.UTF-8                 # einmal: deutsche Datumsfelder im Browser
node docs/erklaervideo/beispiel-bauen.mjs                # einmal: erfundener Prospekt, Rezept-Foto, Bon
node docs/erklaervideo/aufnahme.mjs --bau --dev --nur=notizen   # eine Szene proben, App neu bauen; Standbilder in _roh/dev
node docs/erklaervideo/aufnahme.mjs --takt --nur=notizen        # nur die echte Länge einer Szene messen, ohne Bilder
node docs/erklaervideo/aufnahme.mjs                             # den ganzen Film aufnehmen (_roh/quer)
MUSIK_A=/pfad/ruhig.mp3 MUSIK_W=/pfad/schnell.mp3 node docs/erklaervideo/schnitt.mjs   # schneiden: Ton, Kapitel, drei Größen
node docs/erklaervideo/pruefen.mjs quer --fassung=720 --alle=3  # Standbilder und Messwerte
```

Beim Aufnehmen sonst nichts Schweres laufen lassen: die Aufnahme geht in echter Zeit. Gebraucht werden Node, Playwright mit dem
ganzen Chromium, ffmpeg (libx264, aac) und die Schriften Inter und Noto Color Emoji. `_roh/` liegt nicht im Depot.

Wird ein Text geändert, muss der ganze Film neu aufgenommen werden. Die Kapitelzeiten rechnet der Schnitt neu, **die Kennungen
der Kapitel bleiben**: sie werden in ausgelieferten Apps fest verlinkt.

## Musik tauschen

Das Bild bleibt dabei unberührt, nur die Tonspur wird ersetzt:

```bash
MUSIK_A=… MUSIK_W=… node docs/erklaervideo/schnitt.mjs --nur-ton    # dieselbe Mischung, andere Stücke
node docs/erklaervideo/schnitt.mjs --nur-ton --ton=/pfad/fertig.wav  # eine fertige Tonspur (dann ohne Tipp-Geräusche)
```

Ruhiges Stück A, im Kapitel „Mikrofon“ das schnelle Stück W, dann wieder A; die Übergänge sind 3 Sekunden lang überblendet, der
Schlussakkord liegt auf der Schlusskarte. Bei anderen Stücken die Zahlen unter `STUECK` in `schnitt.mjs` neu messen (Pegel, stille
Stelle, Schlussakkord). **Die Musikdateien kommen nie in ein Depot.** Die Tipp-Geräusche rechnet `ton.mjs`.

## Echt und nachgestellt

Echt ist die App: der Web-Teil, wie er in der Android-App steckt. Jeder Tipp ist ein echter Klick, und was die App aus einem Satz,
einem Foto, einem PDF oder einem Bon macht, rechnet sie selbst, ohne Netz. Nachgestellt ist, was es im Browser nicht gibt:

- das Sprechen (der Satz wird der App als erkannter Text gegeben, wie ihn die Spracherkennung des Geräts liefert)
- die Mikrofon-Leiste über anderen Apps (nachgezeichnet nach `SchwebePlugin.java`; ihre Texte kommen aus der App)
- die fremden Apps, der Startbildschirm und die Android-Einstellung zur Erlaubnis
- Kamera und Dateiwahl (eine Datei statt der Kamera, das Fenster des Systems ist nicht zu sehen)
- die Uhr (Montag, 4. Januar 2027)

Im Film steht das im Kapitel „Mikrofon“ als Schild: „Nur in der Android-App · Leiste und fremde Apps sind nachgestellt“.
Alle Namen, Läden, Preise und Beträge sind erfunden. Ausführlich: Drehplan, Abschnitt 4.

## Dateien

`drehbuch.mjs` Szenen und Texte · `aufnahme.mjs` Aufnahme · `buehne.html` Gerät, Hand, Band, Karten, Leiste · `huelle.js` gestellte
Android-Hülle · `fremd/` fremde Apps · `waren.js`, `beispiel-bauen.mjs` Beispiele · `film.mjs` Kennung und Kapitel · `schnitt.mjs`
Schnitt und Ton · `ton.mjs`, `zeiten.mjs` Hilfen · `pruefen.mjs` Prüfung · `hilfen/` Messskripte vom Anfang

## Geprüft

- Jede Szene mit 1.0.4 im Probelauf, dann eine volle Aufnahme ohne Abbruch. Keine Adresse im Netz wurde angefragt.
- Standbilder alle 5 s über den ganzen Film, die Karte an jeder Kapitelzeit, Schärfe in allen drei Größen an einzelnen Stellen.
- Keine schwarzen Bilder; keine stille Stelle im Ton (unter −50 dB ab 0,7 s), auch an den Übergängen der Musik; −17,5 LUFS.
- Die Tafel mit allen sieben Punkten steht 7,5 s ganz still. An jeder Kapitelzeit liegt ein Schlüsselbild.

## Nicht geprüft

- Mit dem Ohr angehört hat die Musik niemand, die Übergänge sind nur am Pegel gemessen.
- Am echten Gerät ist nichts geprüft: weder die Leiste im Vergleich zur Nachzeichnung noch das Abspielen auf Tablet und Handy.
- Die Skripte in `hilfen/` stammen vom Messen mit 1.0.3 und liefen mit 1.0.4 nicht noch einmal.

## Beim Bauen gefunden

- AAC mit 64 kbit/s übersteuerte in der 480p-Fassung (Spitze +3,3 dBFS). Darum 96 kbit/s in allen Größen.
- „Ohne Cloud“ aus dem Drehplan steht nicht auf der Schlusskarte: der Abgleich läuft, wenn man ihn einschaltet, über einen Server.
  Dort steht jetzt „ohne Konto · ohne Werbung · alles bleibt auf deinem Gerät, bis du selbst teilst“.

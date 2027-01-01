# Messskripte

Mit diesen Skripten ist am 2027-01-01 gemessen worden, was der Notizblock 1.0.3 im Browser tut. Sie sind Arbeitsmittel,
kein Teil des Films. Nach dem Umzug in diesen Ordner sind sie nur auf Schreibfehler geprüft (`node --check`), nicht neu gelaufen.
Alle schreiben nach `../_roh/erkunden` (nicht im Depot) und brauchen `../_roh/www` (legt `aufnahme.mjs` an).

| Skript | Wozu |
|---|---|
| `sehen-leer.mjs` | die leere App im Browser: Bild und Liste der Knöpfe |
| `sehen-ansichten.mjs` | jede Ansicht mit erfundenen Daten: Bild und Knöpfe |
| `probe-huelle.mjs` | die App in der gestellten Android-Hülle: Einstellungen, Antworten auf Sätze, Leiste, Laden-App (dort fiel der falsche Zettel auf) |
| `probe-blatt.mjs` | Notizblatt: neues Blatt, PDF-Import, Markieren |
| `probe-stoff.mjs` | mit den Beispielen: Foto gerade ziehen, Text lesen, Prospekt-Import, Bon, Rechner, Tresor (bricht beim Rechner ab) |
| `probe-bon.mjs`, `probe-bon-bloecke.mjs` | was die App auf einem Bon liest, mit den Blöcken der Texterkennung |
| `bon-varianten.mjs` | sechs gezeichnete Bons: mit gestrichelter Trennlinie fehlt die Preisspalte |
| `probe-browsersprache.mjs` | wann Datumsfelder deutsch sind (ganzes Chromium und `de_DE.UTF-8`) |
| `bogen.sh` | Standbilder eines Probelaufs als ein Bogen |

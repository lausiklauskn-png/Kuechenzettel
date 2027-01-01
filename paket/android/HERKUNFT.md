# Woher die Java-Bausteine kommen

| Datei in `java/` | Quelle | Geändert |
|---|---|---|
| `AppDateiPlugin`, `DruckenPlugin`, `SprachePlugin` | Mein-Rezeptbuch @ f857cf6, `paket/android/*.java.vorlage` | nur der Paketname |
| `FamilienakteKalenderPlugin` | Meine-Familienakte @ 315ad75 (2.28.166) | erzeugt mit `tools/kalender-plugin.mjs`, dort steht, was anders ist |
| `fenster/FensterRaender`, `fenster/TastenStreifen` | Private-Akte @ 26eb807 | nichts |
| `VideoRahmen` | Workflow-PDF-Pro @ 6d3e26f | nur der Paketname |
| `SchwebePlugin` | nach Mein-Rezeptbuch @ f857cf6, `LadenAppPlugin.java.vorlage` | umgebaut, hier gepflegt |
| `java-update/*` | Datei-Organizer @ ef6b983, über Mein-Rezeptbuch @ f857cf6 | nichts, geprüft bei jedem Bau (`java-update/HERKUNFT.json`) |
| `MainActivity`, `GeraetPlugin`, `EingangPlugin`, `Wacht` | hier geschrieben | |

Gepflegt werden die ersten sechs in ihrer Quelle, nicht hier.

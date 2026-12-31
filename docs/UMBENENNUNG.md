# Repo umbenennen in `Notizblock` – was dann nachzuziehen ist

Klaus benennt das Repo selbst um, nach der Veröffentlichung von 1.0.0. Die Änderungen hier kommen erst danach auf `main`: vorher stimmen die Adressen nicht. Stand der Suche: 2026-12-31.

**Was passiert:** Aus `lausiklauskn-png.github.io/Kuechenzettel/` wird `…/Notizblock/`. Die alte Adresse leitet nicht weiter. Wer die PWA installiert hat, muss sie einmal neu
installieren. **Die Zettel bleiben:** der Speicher hängt an `lausiklauskn-png.github.io`, nicht am Ordner, und `SBKIM_DB_SUFFIX` bleibt `kuechenzettel`. Android- und Windows-App sind nicht betroffen.

| Repo | Stellen, die laufen | Nötig |
|---|---|---|
| hier | `index.html` (3×), `README.md`, `LICENSE`, `RECHTE.md`, `assets/siegel-inhalt.js` (`endpoint`), `assets/sbkim-init.js` (`repoUrl`), `tests/knoten.test.mjs` (K22); Cache heben | ja, gleich danach |
| PWA-Toolpoint | `assets/config/listings.js` (`url`, `img`), dann `statische-listen`, `detailseiten`, `sitemap-bauen`, Cache | ja |
| family-project | dasselbe, dazu `forschung/messziele.json` und `tests/gegenprobe_angleichen.sh`; `spore-stand.json` schreibt der nächtliche Lauf | ja |
| Sage-Protokol | `mycel-karte/index.html` (zwei Zeilen), `sbkim/kuechenzettel_inbox.json` (die Spore ist unterschrieben: **nicht von Hand ändern**, sondern in der App unter der neuen Adresse neu erzeugen), `docs/daten/auslieferung.json`, die Proben `vorrat_wirkung.mjs` und `smoke_laeufer_nachbar.mjs` | ja, eigener PR |
| BookLedgerPro, BookLedger-Basic | `apps/needs/assets/daten/markt.js` (kopierte Marktliste) | mit der nächsten Übernahme |

Berichte, Archive, Messreihen und Kommentare (Sage `docs/`, Kimhub, Kimboard, Kochfreunde, `comm-core/`) bleiben: sie beschreiben, was damals galt.

Die Kennungen `kuechenzettel` (Knoten, Vorrat, `backupPrefix`) und `kz_…` (alte Einträge im Browser) werden **nicht** umbenannt. Wo sie in Dateinamen zu lesen wären (Sicherung der Kennung), setzt `app/knoten-datei.mjs` seit 1.0.1 den neuen Namen ein; alte Dateien gehen weiter, gelesen wird der Inhalt. Die Karte in den Märkten heißt ab jetzt `eigen-notizblock`; die alte Adresse der Detailseite leitet dorthin weiter, die Messreihe zieht mit um.

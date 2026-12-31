# Bauauftrag: Küchenzettel wird Notizblock

Stand 2026-12-31. Klaus hat Entwurf und Logo angesehen und den Bau freigegeben („So ist okay“).
Die Hauptsitzung überwacht, diese Bausitzung baut bis zum Ende.

## Ziel

Dieses Repo wird zur App **Notizblock**, der Schwester der Privaten Akte: gleiches Design, runde
Knöpfe oben, Leiste einklappbar, Knöpfe verschiebbar, gleiche Farben. Einfach, übersichtlich,
praktisch, nicht verwirrend. Vorhandene Funktionen werden **1:1 aus den Apps übernommen**, nicht neu
erfunden. Maße, Schriftposition und Mengenlogik des Einkaufszettels kommen aus dem Rezeptbuch.

**Maßgeblich fürs Aussehen:** `docs/vorschau/notizblock-vorschau.html` (13 Ansichten, von Klaus gesehen).
Quelle in `docs/vorschau/quelle/` (die Pfade in `bau.js` und `k.mjs` zeigen auf lokale Klone).
Die Vorschau ist ein Muster mit Beispieldaten: Kamera, PDF, Word, Texterkennung und Server sind dort nur angedeutet.

**Logo:** `docs/vorschau/logo/`, von Klaus freigegeben, nicht ändern. `logo-basic-*` und `icon-*` (weißer
Grund) für die PWA, `logo-pro-*` und `pro/` (farbiger Rand) für die APK, `pro/icon.ico` für Windows,
`logo-1024.png` (transparent) als blasses Wasserzeichen.

## Werkzeuge

Jedes ist ein eigenes, vollständiges Werkzeug mit eigenem Strich-Icon in der Leiste.

| Werkzeug | Was es kann | Vorlage |
|---|---|---|
| Notizen (Hauptfunktion) | schreiben, sprechen, Foto; „Erinnerung“ und „Termin“ legen automatisch Kalendereinträge an | Private-Akte `klone/familienakte/app/{notiz-knopf,mein-kalender}.tsx`, `diktat.ts`, `kalender-*.ts`, `sprache.js` |
| Kalender | mit Anschluss an den Kalender des Tablets | Private-Akte `rahmen/kalender`, `src/kalender-seite.tsx`; Rezeptbuch `kern/ausgabe/ics.mjs` |
| Einkaufszettel | Läden per Sprache („bei Rossmann“), darunter die Produkte; Mengen und Maße wie im Rezeptbuch | Rezeptbuch `kern/modell/{einkauf,einkauf-sprache,einkauf-teile,laeden,abteilungen,mengen,einheiten,warengruppen}.mjs`, `neu/einkauf.css`, `neu/einkauf-ziehen.mjs` |
| Aus Rezept einkaufen | Zutaten aus Rezeptbuch, Mixarium, gemeinsamer Bibliothek; kleine Vorschau mit Rezeptname, Portionen umrechnen | Rezeptbuch `kern/abgleich/{regal,tuer,briefkasten}.mjs`, `kern/import/web.mjs` |
| Portemonnaie | eigenes Werkzeug mit eigener Spracheingabe | Private-Akte `haushalt.js`, `haushalt.css`, `src/haushalt.ts` |
| Taschenrechner | klein; Ergebnis auf Zettel oder ins Portemonnaie | Vorschau |
| Notizblatt | einzelne Zettel wie bei FiiNote: Dateien, PDF und Bilder einfügen und verschieben, fotografieren, automatisch geradeziehen, Texterkennung, als TXT/PDF/DOC ausgeben, teilen, wegwerfen | Workflow-PDF `assets/{scanner,scan-bild,export}.js`, `lesekern/`, `vendor/`; Workflow-PDF-Pro, Familienbuero-Pro |
| Tresor und Abgleich | Austausch mit der Privaten Akte über den Server | Private-Akte `src/abgleich.ts` |
| Mikrofon | eigenes Icon und schwebender, halbtransparenter Knopf | Private-Akte, Rezeptbuch `kern/oberflaeche/{diktat,spracherkennung}.mjs` |
| Einstellungen | Farben, Leiste einrichten, Abgleich, Sicherung, Rechtliches | Private-Akte |

**Abgleich ist freiwillig.** Ohne ihn bleibt die App vollständig offline nutzbar (Klaus: „Wenn ich das will“).

**Rezeptbibliothek:** Sie besteht schon („Gemeinsame Bücher“, `regal.mjs`), getrennt von der Privaten Akte.
Geteilt werden ganze Bücher; Beitritt per Link oder Code. Neu ist nur der lesende Zugang des Notizblocks.
Das Mixarium hat eine abweichende Kern-Fassung. Internet-Rezepte werden hier nur unter „Gemerkt“
zwischengespeichert und ins Rezeptbuch übertragen. Über den echten Server ist das noch nicht gemessen.

## Etappen

Je Etappe ein geprüfter, gemergter PR, danach Stand an die Hauptsitzung.

1. **Grundgerüst, Notizen, Kalender, Einkauf** samt Sprechen, Leiste, Einstellungen, neuem Namen und Logo in der App
2. Aus Rezept einkaufen, Portemonnaie, Taschenrechner
3. Notizblatt mit Foto, Geradeziehen, Texterkennung, PDF/TXT/DOC
4. Tresor und Abgleich mit der Privaten Akte
5. Datenschutz und Rechtliches, APK und Windows (Bauabläufe der Privaten Akte als Vorlage)
6. Einträge und Links auf PWA-Toolpoint und Family-Projekt
7. **Zuletzt:** Repo umbenennen in `Notizblock`

## Umbenennung des Repos (von Klaus ausdrücklich beauftragt)

- Erst, wenn alles andere gemergt ist und keine PRs offen sind.
- Vorher alle Fundstellen von `Kuechenzettel`/`kuechenzettel` in den anderen Repos suchen. Die
  GitHub-Pages-Adresse ändert sich mit, und die alte leitet **nicht** weiter: eine schon installierte PWA
  verliert ihre Adresse. Links, Manifest-`id`, `start_url` und Prüfungen entsprechend nachziehen.
- `window.SBKIM_DB_SUFFIX = "kuechenzettel"` bleibt trotzdem unverändert, sonst sind die Daten weg.
- Weg: `gh api -X PATCH repos/lausiklauskn-png/Kuechenzettel -f name=Notizblock`. Wird das verweigert, nicht
  umgehen, sondern der Hauptsitzung melden; dann benennt Klaus es in den GitHub-Einstellungen um.

## Was nicht kaputtgehen darf

- Bestehende Daten im `localStorage` und der Nachrichten-Teil (`comm-core/`). Er ist im Entwurf nicht zu sehen:
  nicht löschen, sondern unauffällig erreichbar halten und der Hauptsitzung melden, wo er liegt.
- Regeln der `CLAUDE.md`: `comm-core/` und `modules/` nicht ändern, `CACHE_VERSION` heben, Installieren-Knopf,
  Forschung nur in Kimhub. `CLAUDE.md` und `README.md` am Ende auf die neue App bringen.
- Keine Schlüssel, Zugangsdaten oder persönlichen Angaben ins Repo; es ist öffentlich.

## Befugnisse

Klaus hat für diesen Bau volle Freigabe gegeben: alle seine Repos lesen und als Vorlage nutzen, eigene
geprüfte PRs selbst mergen, Datenschutztexte anpassen, Links auf PWA-Toolpoint und Family-Projekt setzen,
Fassungen bauen und veröffentlichen, das Repo umbenennen. Weitere Repos mit `add_repo` holen.

Vorher über die Hauptsitzung klären: kostenpflichtige Dienste, neue Signierschlüssel oder Geheimnisse,
Änderungen am laufenden Server, Löschen fremder Daten, Umbauten **in** Privater Akte, Rezeptbuch oder Mixarium.
An der Privaten Akte und am Portemonnaie arbeiten zurzeit andere Hauptsitzungen (HS-NEU, HS-GELD).

## Stand melden

Nach jeder Etappe und bei jeder Blockade kurz an die Hauptsitzung: was fertig ist, was geprüft ist und
womit, was **nicht** geprüft ist (Gerät, Mikrofon, echter Server), was als Nächstes kommt. Dazu Bilder in
Tablet- und Handygröße unter `docs/stand/`. Nichts als fertig melden, das nur angedeutet ist.

/*
 * Siegel-Inhalt — DIE IDENTITÄT DIESES KNOTENS, und sonst nichts.
 *
 * Der Andock-Wizard liegt byte-1:1 aus Sage in `modules/16b_andock_wizard.js`
 * und liest nur `window.SBKIM_SIEGEL_WIZ`. Diese Datei wird NIE verteilt: sie
 * trägt die Bedeutung des Knotens (Sage-Protokol/docs/INTERFACES.md §11.9).
 *
 * ⚠ Modul 03 rechnet aus der Beschreibung den Domänen-Vektor. Das Wichtigste
 * steht vorn (Name, Zweck, Protokoll). Kein Rezept eines Nutzers, keine
 * Nachricht und kein Schlüssel gehören hierher — die Beschreibung geht ins Netz.
 */
(function () {
  "use strict";
  window.SBKIM_SIEGEL_WIZ = {
    domain: "Notizen/Kalender/Einkauf",
    endpoint: "https://lausiklauskn-png.github.io/Kuechenzettel/",
    nodeType: "hybrid",
    nodeName: "Notizblock",
    domainDescription: "Notizblock ist eine App für Notizen, Erinnerungen, Kalender und Einkaufszettel im SBKIM-Mycel und ein eigener Knoten. ZWECK: Zettel schreiben, sprechen oder fotografieren und wiederfinden; Erinnerungen und Termine stehen von selbst im Kalender; Einkaufszettel nach Läden und Abteilungen mit Mengen und Maßen. Dazu ein offen benannter Bereich für Ende-zu-Ende-verschlüsselte Nachrichten mit eigenem Passwort. FORSCHUNG UND PROTOKOLL: Notizblock gehört zum SBKIM-Protokoll (Semantisches Bidirektionales KI-Matching), der offenen Spezifikation aus dem Sage-Protokol. Er ist selbst ein Knoten: eigene signierte Spore, eigene Kennung, und mit dem Netz verbindet er sich nur auf ausdrücklichen Klick. WAS ER NICHT IST: kein Cloud-Speicher und kein Shop; er lädt keine Zettel hoch, sie bleiben im Browser des Geräts. FÜR WEN: für alle, die im Alltag schnell etwas festhalten wollen. Früher hieß die App Küchenzettel.",
    domainKeywords: ["SBKIM", "SBKIM-Protokoll", "Sage-Protokol", "Mycel", "Knoten", "Notizblock", "Notizen", "Erinnerung", "Termin", "Kalender", "Tagebuch", "Einkaufszettel", "Einkaufsliste", "Foto-Notiz", "Sprechen", "verschlüsselte Nachrichten", "offline", "Daten bleiben auf dem Gerät"],
    stammCategories: ["Notizen", "Kalender", "Einkauf"],
    guestCategories: ["Alltag", "Haushalt", "Siegel"],
    backupPrefix: "kuechenzettel-backup",
  };
})();

/*
 * Notizblock — Service Worker (offline zuerst). Der ganze Vorrat gehört zu EINER Fassung: die Dateien in app/ und kern/ holen sich
 * gegenseitig ohne ?v=, darum wird nie gemischt. Wer eine Datei aus dem Vorrat ändert, erhöht CACHE_VERSION; die App meldet dann
 * „Eine neue Fassung ist da“. Der Name behält sein altes Präfix, damit auch der Vorrat der ersten Fassungen aufgeräumt wird.
 * Relais-Verkehr (WebSocket) und fremde Adressen gehen hier vorbei.
 */
const CACHE_VERSION = "kuechenzettel-v37";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/apple-touch-icon.png?v=2", "./icons/favicon-32.png?v=2", "./icons/favicon.ico?v=2",
  "./assets/akte.css", "./assets/app.css", "./assets/nachrichten.css", "./assets/bilder/logo.webp", "./assets/bilder/wasserzeichen.webp",
  /* Die App und der Küchen-Kern (byte-gleich aus Mein Rezeptbuch) */
  "./app/abgleich-akte.mjs", "./app/abgleich-teile.mjs", "./app/abgleich.mjs", "./app/app.mjs", "./app/basis.mjs", "./app/bedeutung-arbeiter.mjs", "./app/bedeutung.mjs", "./app/befehle.mjs", "./app/bibliothek.mjs", "./app/blatt.mjs", "./app/bon.mjs", "./app/deuten.mjs", "./app/dokument.mjs", "./app/eingang.mjs", "./app/einkauf-ziehen.mjs", "./app/einkauf.mjs", "./app/einlesen.mjs", "./app/einstellungen.mjs", "./app/erinnern.mjs", "./app/familie-teil.mjs", "./app/familie.mjs", "./app/fassung.mjs", "./app/folge.mjs", "./app/geld-satz.mjs", "./app/geld.mjs", "./app/geraet.mjs", "./app/groesse.mjs", "./app/internet.mjs", "./app/kalender-geraet.mjs", "./app/kalender-leisten.mjs", "./app/kalender-liste.mjs", "./app/kalender-tuer.mjs", "./app/kalender.mjs", "./app/knoten-datei.mjs", "./app/kopf.mjs", "./app/lage.mjs", "./app/markieren.mjs", "./app/nachrichten.mjs", "./app/notizen-ordnen.mjs", "./app/notizen.mjs", "./app/rechnen.mjs", "./app/rechner.mjs", "./app/recht.mjs", "./app/rechts.mjs", "./app/rezepte.mjs", "./app/scan.mjs", "./app/schweben.mjs", "./app/seitenleiste.mjs", "./app/sicherung.mjs", "./app/speicher.mjs", "./app/sprechen.mjs", "./app/suche.mjs", "./app/tipps.mjs", "./app/tresor.mjs", "./app/update.mjs", "./app/video.mjs", "./app/zeichen-akte.mjs", "./app/ziehen.mjs",
  "./kern/abgleich/abgleich.mjs", "./kern/abgleich/briefkasten.mjs", "./kern/abgleich/gleich.mjs", "./kern/abgleich/kueche.mjs", "./kern/abgleich/regal.mjs", "./kern/abgleich/tuer.mjs", "./kern/ausgabe/ics.mjs", "./kern/familie/familiengruppe.mjs", "./kern/familie/familientermine.mjs", "./kern/haushalt/artikel.mjs", "./kern/haushalt/blatt.mjs", "./kern/haushalt/bon.mjs", "./kern/haushalt/gleich-akte.mjs", "./kern/haushalt/gleich.mjs", "./kern/haushalt/liste.mjs", "./kern/haushalt/rechnen.mjs", "./kern/haushalt/regeln.mjs", "./kern/import/bon.mjs", "./kern/import/scan.mjs", "./kern/import/text.mjs", "./kern/import/web.mjs", "./kern/ki/claude.mjs", "./kern/ki/ocr.mjs", "./kern/ki/reinigung.mjs", "./kern/modell/abteilungen.mjs", "./kern/modell/angebot.mjs", "./kern/modell/doppel.mjs", "./kern/modell/einkauf-sprache.mjs", "./kern/modell/einkauf-teile.mjs", "./kern/modell/einkauf.mjs", "./kern/modell/kategorien-fest.mjs", "./kern/modell/kategorien.mjs", "./kern/modell/kosten.mjs", "./kern/modell/laeden.mjs", "./kern/modell/mengen.mjs", "./kern/modell/notiz.mjs", "./kern/modell/ordner.mjs", "./kern/modell/plan.mjs", "./kern/modell/rezept.mjs", "./kern/modell/warengruppen.mjs", "./kern/modell/zustand.mjs", "./kern/oberflaeche/bild.mjs", "./kern/oberflaeche/diktat.mjs", "./kern/oberflaeche/sprache.mjs", "./kern/oberflaeche/spracherkennung.mjs", "./kern/pruefung/datei.mjs", "./kern/sicherung/sicherung.mjs", "./kern/teilen/qr.mjs", "./kern/zeit/tag.mjs",
  /* Schrift und Werkzeuge fürs Notizblatt. Scanner und Texterkennung (rund 18 MB) kommen erst beim ersten Gebrauch in den Vorrat. */
  "./vendor/fonts/NotoSans-Regular.ttf", "./vendor/markieren/pro-markieren.js", "./vendor/video/pro-video-handbuch.js", "./vendor/video/pro-video-handbuch.css", "./vendor/pdf-lib.min.js", "./vendor/fontkit.umd.min.js", "./vendor/scan/zip.js", "./vendor/scan/scan-bild.js", "./vendor/scan/blatt.js", "./vendor/pdfjs/pdf.min.js", "./vendor/pdfjs/pdf.worker.min.js",
  "./comm-core/comm-core.js",
  "./comm-core/relay-transport.js",
  "./comm-core/vendor/noble-secp256k1.js",
  "./comm-core/vendor/dm_crypto.js",
  "./comm-core/vendor/jasonlib.js",
  "./comm-core/vendor/20_schluessel_safe.js",
  "./comm-core/vendor/21_spracheingabe.js",
  /* SBKIM-Knoten (Sage PFLICHT_MODULE, Falle 4): alles im Vorrat. noble ohne ?v= — 05b holt es per import ohne Zusatz. */
  "./assets/sbkim.css?v=12", "./assets/sbkim-init.js?v=12", "./assets/siegel-inhalt.js?v=12", "./modules/noble-secp256k1.js",
  "./modules/01_storage.js?v=12", "./modules/02_spore.js?v=12", "./modules/03_embedding.js?v=12", "./modules/04_match.js?v=12",
  "./modules/05_anastomose.js?v=12", "./modules/05b_nostr_relay.js?v=12", "./modules/07_apoptose.js?v=12", "./modules/15_membran.js?v=12",
  "./modules/16_siegel.js?v=12", "./modules/16b_andock_wizard.js?v=12", "./modules/23_rendezvous.js?v=12", "./modules/23_rendezvous_ui.js?v=12",
  "./sicherheit.html",
  "./assets/installieren.js?v=1", "./assets/tor.js?v=3",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE_VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
/* ⚠ NUR EIGENE VORRAETE AUFRAEUMEN — `caches` gehoert dem URSPRUNG, nicht dem
 * Pfad. Auf lausiklauskn-png.github.io liegen rund zwanzig Apps; ein Filter
 * `k !== CACHE_VERSION` laesst ALLE fremden durch und loescht sie.
 *
 * Gemessen am 2026-09-08 (Sage-Protokol/tests/vorrat_wirkung.mjs): diese App
 * nur zu OEFFNEN loeschte den Vorrat von mycel-karte. Kein Datenverlust, aber
 * die Geschwister-App war bis zum naechsten Online-Besuch nicht mehr
 * offline-faehig.
 *
 * Das Praefix ist aus CACHE_VERSION ABGELESEN, nicht geraten. Muster kopiert
 * aus Tomys-Hub/bookledger/sw.js — es steht im Netz schon an vier Stellen.
 *
 * ⚠ ES MUSS BEIDES TUN: fremde Vorraete stehen lassen UND die eigenen alten
 * weiter wegraeumen. Ein zu enges Praefix laesst sie ewig wachsen — derselbe
 * Fehler, nur andersherum. */
const VORRAT_PRAEFIX = "kuechenzettel-";
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys
      .filter(k => k.startsWith(VORRAT_PRAEFIX) && k !== CACHE_VERSION)
      .map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin || url.searchParams.has("frage")) return; // nie fremde Origins; ?frage= ist die Frage nach einer neuen Fassung, die beantwortet nur der Server
  e.respondWith(
    caches.open(CACHE_VERSION).then(c => c.match(e.request, { ignoreSearch: e.request.mode === "navigate" })).then(hit => hit || fetch(e.request).then(res => {
      if (res.status === 200) { const copy = res.clone(); caches.open(CACHE_VERSION).then(c => c.put(e.request, copy)).catch(() => {}); }
      return res;
    }).catch(() => e.request.mode === "navigate" ? caches.match("./index.html") : Response.error()))
  );
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(l => l[0] ? l[0].focus() : self.clients.openWindow("./")));
});

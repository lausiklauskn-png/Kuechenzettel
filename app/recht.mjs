import { fenster } from './basis.mjs';
export const zeigen = () => fenster('Impressum und Datenschutz', `<div class="recht">
 <h3>Anbieter</h3><p>Klaus Nitzsche<br>Märchenweg 14<br>21077 Hamburg<br>E-Mail: <a href="mailto:info@family-projekt.de">info@family-projekt.de</a></p>
 <h3>Was diese App ist</h3><p>Der Notizblock ist ein Werkzeug für Notizen, Erinnerungen, Termine, Einkaufszettel, Notizblätter und ein kleines Portemonnaie. Dazu gibt es <b>Ende-zu-Ende verschlüsselte Nachrichten</b> für einen selbst gewählten, vertrauten Kreis (unter Einstellungen).</p>
 <h3>Was auf deinem Gerät bleibt</h3><p>Notizen, Notizblätter, Fotos, Bons, Termine, Einkaufszettel, Buchungen, gemerkte Rezepte und Einstellungen liegen <b>nur in diesem Browser auf diesem Gerät</b>. Es gibt kein Konto, kein Tracking und keine Werbung. Wer die Websitedaten löscht, löscht auch die Notizen; darum gibt es unter Einstellungen die Sicherung.</p>
 <p>Das Geradeziehen von Fotos, die Texterkennung und das Lesen von Bons laufen vollständig auf dem Gerät.</p>
 <h3>Wann etwas das Gerät verlässt</h3><ul>
 <li><b>Laden der App:</b> Sie kommt von GitHub Pages. Dabei verarbeitet GitHub, Inc. (USA) technisch notwendige Verbindungsdaten wie die IP-Adresse.</li>
 <li><b>Sprechen:</b> Erst wenn du ein Mikrofon antippst. Mit der Spracherkennung des Browsers schickt zum Beispiel Chrome den Ton zum Erkennen an Google. Unter „Spracherkennung“ kannst du stattdessen eine laden, die auf dem Gerät arbeitet; dann bleibt der Ton hier. Beim ersten Laden werden Dateien von huggingface.co und cdn.jsdelivr.net geholt, dabei sehen diese Anbieter deine IP-Adresse.</li>
 <li><b>Kalender:</b> Eine Kalenderdatei verlässt die App nur, wenn du sie selbst herausgibst.</li>
 <li><b>Rezept aus dem Internet:</b> Gibst du eine Adresse ein, ruft dein Browser diese Seite unmittelbar ab. Der Betreiber der Seite sieht dabei deine IP-Adresse.</li>
 <li><b>Gemeinsame Rezeptbibliothek:</b> Erst wenn du einen Code oder Link eingibst. Der Notizblock liest dann verschlüsselte Rezepte vom Server dateien.family-projekt.de (oder dem Server aus dem Link). Er sieht deine IP-Adresse und nur Verschlüsseltes; hinaus geht nichts von deinen Daten.</li>
 <li><b>Mein Rezeptbuch und Mein Mixarium im selben Browser:</b> Ihre Rezepte werden nur auf diesem Gerät gelesen, nichts wird verändert oder verschickt.</li>
 <li><b>Nachrichten:</b> Erst wenn du sie einrichtest. Sie laufen über <b>öffentliche Relais-Server</b>. Die Inhalte sind verschlüsselt; wer wann online ist, ist dabei <b>nicht</b> geschützt. Für Lagen mit gezielter Überwachung sind erprobte Werkzeuge wie Signal und Tor die stärkere Wahl.</li>
 <li><b>Lampen und Siegel oben:</b> Der Netz-Knoten (SBKIM) verbindet sich erst, wenn du es dort antippst. Deine Notizen gibt er nicht weiter. Mehr dazu: <a href="sicherheit.html">Sicherheit</a>.</li></ul>
 <h3>Lizenz</h3><p>© 2026 Klaus Nitzsche. Alle Rechte vorbehalten. Fremde Bausteine: noble-secp256k1 (MIT); Noto Sans (OFL 1.1), PDF.js, Tesseract.js und Tesseract (Apache-2.0), pdf-lib, fontkit, Scanic und ONNX Runtime (MIT); auf Wunsch geladen: transformers.js (Apache-2.0) und Whisper (MIT).</p></div>`, { fokus: false });

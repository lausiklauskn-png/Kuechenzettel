/* Hinweise beim Drüberfahren (Klaus 2026-12-31: „Dass ich beim Rübergehen sehe, was kann ich damit machen“). Eigene statt der des Browsers: die Android-App zeigt dessen Hinweise nicht.
 * Mit der Maus oder dem Stift nach einem Augenblick, nie mit dem Finger. Ohne Eintrag hier steht der Name des Knopfs; hat er ihn schon sichtbar, kommt kein Hinweis. */
import { $ } from './basis.mjs';
/** Handlung → was sie tut. Schlüssel mit Punkt: Handlung und Wert, zum Beispiel mkwerk.r */
const WAS = {
  bltext: 'Neues Textfeld in der gewählten Schriftgröße', blschrift: 'Schriftgröße für dieses und alle neuen Textfelder', blfoto: 'Foto aufnehmen und auf das Blatt legen', bldatei: 'PDF, Word, Bild oder Text auf das Blatt holen', blgerade: 'Ein schiefes Foto gerade ziehen', bllesen: 'Den Text auf einem Foto lesen', markieren: 'Text markieren, unterstreichen, malen, kopieren',
  bldrucken: 'Dieses Blatt drucken', blspeichern: 'Als PDF, Word, Text oder Bild speichern', blteilen: 'An eine andere App weitergeben', blansicht: 'Das Blatt größer oder kleiner zeigen', blweg: 'Dieses Blatt wegwerfen', blneu: 'Ein leeres Blatt anlegen', blalle: 'Alle Blätter zeigen und ordnen', sprechen: 'Hineinsprechen statt tippen', festhalten: 'Sprechen: Notiz, Termin oder Einkauf',
  'mkwerk.m': 'Mit dem Textmarker über Text ziehen', 'mkwerk.u': 'Text unterstreichen: darüberziehen', 'mkwerk.z': 'Frei malen und schreiben', 'mkwerk.r': 'Markierungen wegradieren: antippen oder darüberziehen', 'mkwerk.k': 'Text kopieren: darüberziehen', 'mkwerk.n': 'Eine kleine Notiz anheften: Stelle antippen', mkalles: 'Alle Markierungen dieses Blatts löschen', mkfertig: 'Markieren beenden und weiterschreiben',
  schrift: 'Alles größer oder kleiner', farbe: 'Farben der App wählen', mehr: 'Alle Werkzeuge zeigen', glocke: 'Fällige Erinnerungen', internet: 'Internet an- oder ausschalten', fassung: 'Nach einer neuen Fassung sehen', griff: 'Werkzeugleiste öffnen, schließen oder verschieben',
  kneu: 'Termin oder Erinnerung für den gewählten Tag eintragen', kalverb: 'Mit dem Kalender des Geräts verbinden', kaljetzt: 'Termine holen und mit dem Kalender abgleichen', kaldoppelt: 'Einträge des Notizblocks finden, die zweimal im Kalender stehen', kok: 'Als erledigt abhaken oder wieder öffnen', kaendern: 'Tag, Uhrzeit, Farbe und Erinnerung ändern', kweg: 'In den Papierkorb', 'famantwort': 'Die Antwort steht danach am Termin dessen, der ihn eingetragen hat', kauf: 'Ganz ansehen',
  nsort: 'Zettel sortieren: von Hand, nach Datum, A bis Z', nwahl: 'Mehrere Zettel auswählen und löschen' };
let tipp = null, uhr = 0, an = null;
const weg = () => { clearTimeout(uhr); uhr = 0; an = null; tipp?.remove(); tipp = null; };
export function tippVon(k) {
  const a = k.dataset.a, sicht = (k.innerText || '').trim().replace(/\s+/g, ' '), name = k.dataset.tipp || k.getAttribute('aria-label') || '', satz = WAS[`${a}.${k.dataset.w}`] || WAS[a]; if (satz) return satz;
  return name && name !== sicht ? name : '';
}
function zeigen(k) {
  const t = k.isConnected && tippVon(k); if (!t) return; tipp?.remove(); tipp = document.createElement('div'); tipp.className = 'tipp'; tipp.setAttribute('role', 'tooltip'); tipp.textContent = t; document.body.append(tipp);
  const r = k.getBoundingClientRect(), b = tipp.offsetWidth, h = tipp.offsetHeight, leiste = k.closest('#sg')?.getBoundingClientRect(); let x = r.left + r.width / 2 - b / 2, y = r.bottom + 8;
  if (leiste) { x = leiste.left > innerWidth / 2 ? leiste.left - b - 8 : leiste.right + 8; y = r.top + r.height / 2 - h / 2; } else if (y + h > innerHeight - 6) y = r.top - h - 8; tipp.style.left = Math.max(6, Math.min(innerWidth - b - 6, x)) + 'px'; tipp.style.top = Math.max(6, y) + 'px';
}
document.addEventListener('pointerover', (e) => {
  if (e.pointerType === 'touch' || e.buttons) return; const k = e.target.closest?.('button,[data-tipp],a[aria-label],summary[title]'); if (k === an) return; const offen = !!tipp; weg(); if (!k) return; an = k;
  if (k.title) { k.dataset.tipp ||= k.title; k.removeAttribute('title'); }   /* sonst kämen im Browser zwei */ uhr = setTimeout(() => zeigen(k), offen ? 80 : 450);
});
for (const art of ['pointerdown', 'keydown', 'wheel', 'contextmenu']) document.addEventListener(art, weg, { capture: true, passive: true }); document.addEventListener('scroll', weg, { capture: true, passive: true }); document.addEventListener('pointerleave', weg);
/* Wird unter der Maus neu gezeichnet, verschwindet der Knopf und mit ihm sein Hinweis. */
new MutationObserver(() => { if (an && !an.isConnected) weg(); }).observe(document.body, { childList: true, subtree: true });
export const tippDa = () => $('.tipp')?.textContent || '';

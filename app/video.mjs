/* Das Erklärvideo als Handbuch (Klaus 01.01.2027): in der Hilfe alle Kapitel, oben eine kleine Strich-Kamera, wenn es zur offenen Seite ein Kapitel gibt.
 * Der Baustein kommt byte-gleich aus Workflow PDF Pro (vendor/video/, dort docs/BAUSTEIN-VIDEO-HANDBUCH.md). Ins Internet geht er erst nach einem Tipp, und nur, wenn das Internet der App an ist.
 * Fest stehen hier nur die Kennungen; Titel, Zeiten und Größen kommen von der Videoseite. */
import { $, fenster, ic, zu } from './basis.mjs';
import { S, TUN } from './lage.mjs';
import { ZEILEN, MENUE } from './einstellungen.mjs';
import { brauchtInternet, internetAn } from './internet.mjs';
import { plugin } from './geraet.mjs';
const SEITEN = { start: ['ueberblick'], notizen: ['notizen'], kalender: ['kalender'], einkauf: ['einkauf'], blatt: ['notizblatt'], geld: ['portemonnaie'], rechner: ['rechner'], tresor: ['tresor'] };
/** Kapitel der offenen Seite, das wichtigste zuerst; leer = keine Kamera. Das Mikrofon über anderen Apps gibt es nur unter Android. */
export const kapitel = () => (S.ansicht === 'einstellungen' ? [...(plugin('Schweben') ? ['mikrofon'] : []), 'tresor'] : SEITEN[S.ansicht] || []);
const V = window.FPVideoHandbuch?.einrichten({ video: 'notizblock-erklaervideo', ansicht: kapitel });
if (V) {
  /* Ist das Internet der App aus, fragt sie, statt einen Fehler zu zeigen. Im Einfang, also bevor der Baustein den Tipp bekommt. */
  document.addEventListener('click', (ev) => { if (internetAn() || !ev.target.closest?.('[data-fpv-kamera],[data-fpv-zeigen],[data-fpv-kapitel]')) return; ev.stopImmediatePropagation(); ev.preventDefault(); brauchtInternet('Das Erklärvideo'); }, true);
  $('#videoplatz').append(V.kamera());
  /* Ist oben kein Platz (kameraPassen in app/kopf.mjs), steht dasselbe unter „Alle Knöpfe“. Die Zeile ist immer angelegt und wird mit der Kamera getauscht: nie doppelt, auch wenn jemand bei offenem Menü das Handy dreht. */
  MENUE.push(() => (kapitel().length ? `<button type="button" class="mvideo" data-a="video">${ic('film')}Erklärvideo</button>` : '')); TUN.video = () => { zu(); $('#videoplatz [data-fpv-kamera]').click(); };
  ZEILEN.push(() => ({ k: 'hilfe', z: 'buch', t: 'Hilfe', a: 'hilfe', st: '' })); TUN.hilfe = () => { fenster('Hilfe', '<div id="hilfeort"></div>', { fokus: false }); V.liste($('#hilfeort'), zu); };
}
/** Nach jedem Wechsel der Seite */
export const videoNeu = () => V?.zeigen();
/** Zurück-Taste und Escape: das kleine Fenster, nach einem offenen Dialog (der liegt darüber). → true = es war offen */
export const videoZu = () => !!V?.zu();

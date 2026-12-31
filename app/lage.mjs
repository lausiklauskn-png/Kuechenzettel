/* Der Stand der App: was gespeichert ist (Z) und was nur gerade zu sehen ist (S). Werkzeuge tragen sich hier ein. */
import { sichere } from './speicher.mjs';
import { toast } from './basis.mjs';
export const Z = {
  notizen: [], einkauf: { laeden: { Supermarkt: [] }, eigene: [], posten: [], haken: {} },
  wahl: { leiste: null, nav: true, mik: '', mikOrt: null, griff: null, farbe: '', sprache: 'de-DE', sprechWeg: 'browser', stufe: '', melden: false, kalArt: 'Monat', gezeigt: {} },
};
/** Wo das allgemeine Mikrofon steht: 'frei' (schwebt), 'oben' (in der Leiste) oder 'aus'. Bis 0.7.4 gab es nur an und aus (mikfrei). */
export const mikLage = () => Z.wahl.mik || (Z.wahl.mikfrei === false ? 'aus' : 'frei');
export const S = { ansicht: 'start', filter: 'alle', ktag: '', kd: new Date(), laden: '' };
/** Werkzeuge: Kennung → { zeichen, name, farben: [hell, dunkel], ton: [k1, k2, k3, schrift, akz, fl] } in der Reihenfolge der Leiste. */
export const WERKZEUGE = {};
export const ANSICHT = {}, TUN = {}, FORMULAR = {}, NACH = {}, VERLASSEN = {}, LEISTE = {};
/** Kacheln auf der Startseite: () => { ziel, titel, unter, zahl } */
export const KACHELN = [];
/** Satzdeuter für das Mikrofon, der Reihe nach: (text, ansicht) => Promise<Antwort|''> */
export const DEUTER = [];
/** Wer wissen will, dass hier etwas geändert und gespeichert wurde (der Abgleich): (bereich) => … */
export const GEMERKT = [];
export async function merke(bereich) { try { await sichere(bereich, Z[bereich]); for (const f of GEMERKT) f(bereich); return true; } catch (f) { console.error(f); toast(/quota/i.test(f?.name) ? 'Der Speicher ist voll. Das wurde nicht gesichert.' : 'Das konnte nicht gesichert werden.'); return false; } }
export const buehne = { zeig() {}, geh() {} };

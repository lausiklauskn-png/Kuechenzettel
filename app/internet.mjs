/* Der Internet-Schalter der App. Gesperrt wird in assets/tor.js, bevor irgendetwas geladen ist; umschalten heißt darum immer: merken und neu laden.
 * So enden auch Verbindungen, die gerade offen sind. */
import { $, $$, ic, toast } from './basis.mjs';
import { S, TUN } from './lage.mjs';
import { lies, ruhe } from './speicher.mjs';
export const internetAn = () => document.documentElement.classList.contains('netz-an');
export const knotenAn = () => document.documentElement.classList.contains('knoten-an');
/** Was beim Neuladen nicht verloren gehen darf: () => Wert oder nichts, unter einem Namen. */
export const MITNEHMEN = {};
const hol = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
async function setzen(k, an) {
  try { localStorage.setItem(k, an ? 'an' : 'aus'); } catch { return toast('Dieser Browser merkt sich hier nichts. Der Schalter bleibt, wie er ist.'); }
  await neuLaden();
}
/** Neu laden, ohne dass Getipptes verloren geht. → false: es ist noch etwas offen, das erst fertig werden muss */
export async function neuLaden() { if (!await festhalten()) return false; location.reload(); return true; }
export async function festhalten() {
  if ($('.ekform')) { toast('Übernimm zuerst die Zeile, die du gerade änderst.'); return false; }
  dispatchEvent(new Event('nb:sichern')); try { sessionStorage.setItem('nb_wo', JSON.stringify({ z: S.ansicht, ...Object.fromEntries(Object.entries(MITNEHMEN).map(([n, f]) => [n, f()]).filter(([, w]) => w)) })); } catch { /* dann eben die Startseite */ }
  await ruhe(); return true;
}
/* Halb Getipptes in den Feldern der Seite, etwa „Noch etwas“ beim Einkauf */
const felder = () => $$('#main :is(input:not([type=checkbox],[type=radio],[type=file]),textarea):not(#suchfeld)');
MITNEHMEN.felder = () => { const l = felder().map((x) => x.value); return l.some(Boolean) && l; };
export const felderZurueck = (l) => { const f = felder(); if (l?.length === f.length) f.forEach((x, i) => { x.value = l[i]; }); };
/** Nach dem Umschalten geht es dort weiter, wo man war. */
export function zurueckgekommen() { try { const w = JSON.parse(sessionStorage.getItem('nb_wo')); sessionStorage.removeItem('nb_wo'); return w || {}; } catch { return {}; } }
/** Wer schon abgeglichen hat oder eine Bibliothek liest, als es den Schalter noch nicht gab, behält seine Verbindung. → true = es wird neu geladen */
export async function uebernehmen() { if (hol('nb_internet') !== null) return false; const war = await lies('stand', 'abgl:an') || await lies('stand', 'bibliothek'); try { localStorage.setItem('nb_internet', war ? 'an' : 'aus'); if (localStorage.getItem('nb_internet') === null) return false; } catch { return false; } if (war) location.reload(); return !!war; }
/** true = geht. Sonst sagt die App, woran es liegt, und bietet den Schalter an. */
export function brauchtInternet(wofuer) { if (internetAn()) return true; toast(`${wofuer} braucht das Internet. Es ist für die App ausgeschaltet.`, 'Einschalten', () => setzen('nb_internet', true)); return false; }
TUN.internet = () => setzen('nb_internet', !internetAn());
TUN.knoten = () => setzen('nb_knoten', !knotenAn());
export function netzKnopf() { const k = $('#netzknopf'), an = internetAn(); k.dataset.netz = an ? 'an' : 'aus'; k.innerHTML = ic(an ? 'wlan' : 'wlanaus') + '<i class="lampe"></i>'; k.title = `Internet für die App: ${an ? 'an, antippen zum Ausschalten' : 'aus, antippen zum Einschalten'}`; k.setAttribute('aria-label', k.title); }

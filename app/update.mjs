/* Das Update-Fähnchen neben der Fassung, wie in der Privaten Akte: still nachsehen beim Start und beim Zurückkommen, ein Tipp auf die Fassung sieht sofort nach und antwortet immer.
 * Geladen wird erst auf Tipp. „Ist aktuell“ steht nur da, wenn wirklich gefragt wurde und eine Antwort kam.
 *   Browser   fragt nach app/fassung.mjs auf der eigenen Seite, am Vorrat vorbei (sw.js lässt ?frage= durch)
 *   Android   Plugin DoUpdates (paket/android/java-update, byte-gleich aus dem Datei-Organizer): fragt family-projekt.de/updates/notizblock/, prüft Unterschrift, Größe, Prüfsumme,
 *             Paket, Zertifikat und Nummer und öffnet das Installieren-Fenster von Android
 *   Windows   dieselbe Prüfung in der Hülle (paket/windows/src-tauri/src/update.rs), lädt das Setup und startet es */
import { $, toast } from './basis.mjs';
import { TUN, S, buehne } from './lage.mjs';
import { FASSUNG } from './fassung.mjs';
import { alsPaket, android, plugin, windows } from './geraet.mjs';
import { internetAn, brauchtInternet, neuLaden } from './internet.mjs';
const RUHE = 15 * 60000, RUHE_FEHLER = 2 * 60000, GEDULD = 12000, u = { neu: '', stand: '', ruhe: 0, lauf: null };
const teile = (v) => /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v) && v.split('.').map(Number);
export const neuer = (a, b) => { const x = teile(a), y = teile(b); if (!x || !y) return false; for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
const fehler = (art) => Object.assign(new Error(art), { art }), warum = (c) => fehler(c === 'UPDATE_NICHT_EINGERICHTET' ? 'nicht' : /UNGUELTIG|UNTERSCHRIFT/.test(c) ? 'leer' : navigator.onLine === false ? 'offline' : 'server');
/** Fragt die Quelle. → neue Fassung oder '' (diese ist die neueste); wirft bei jedem Zweifel */
async function fragen() {
  if (android()) { const p = plugin('DoUpdates'); if (!p) throw fehler('nicht'); try { return (await p.pruefen())?.neu || ''; } catch (f) { throw warum(f?.code || f?.message); } }
  if (alsPaket()) try { return await windows('nb_update_pruefen') || ''; } catch (f) { throw warum(String(f?.message || f)); } if (navigator.onLine === false) throw fehler('offline');
  const halt = new AbortController(), uhr = setTimeout(() => halt.abort(), GEDULD);
  try { const r = await fetch(`./app/fassung.mjs?frage=${Date.now()}`, { cache: 'no-store', signal: halt.signal }), v = r.ok && /FASSUNG = '([\d.]+)'/.exec(await r.text())?.[1]; if (!v || !teile(v)) throw fehler('server'); return neuer(v, FASSUNG) ? v : ''; } catch { throw fehler('server'); } finally { clearTimeout(uhr); }
}
export const updateDa = () => u.neu;
export function fahne() { const f = $('#update-fahne'), t = u.stand || (u.neu ? `Update ${u.neu}` : ''); f.textContent = t; f.hidden = !t; $('#fassung').textContent = FASSUNG; }
const zeigen = () => { fahne(); if (S.ansicht === 'einstellungen' && !$('.zieht')) buehne.zeig(); };
/** Läuft schon eine Frage, gilt deren Antwort auch für den, der gerade tippt. → { neu } oder { art } */
const nachsehen = () => (u.lauf ||= fragen().then((neu) => { const anders = u.neu !== neu; u.neu = neu; u.ruhe = Date.now() + RUHE; if (anders) zeigen(); return { neu }; }, (f) => { u.ruhe = Date.now() + RUHE_FEHLER; return { art: f.art || 'server' }; }).finally(() => { u.lauf = null; }));
const still = () => { if (internetAn() && !u.stand && !u.lauf && Date.now() >= u.ruhe) nachsehen(); };
/* leer: der Server antwortet auch ohne Datei mit seiner Startseite; das Plugin lehnt sie ab, weil die Unterschrift fehlt */
const SAETZE = { leer: 'Auf dem Update-Server liegt noch keine gültige Fassung.', nicht: 'Updates sind noch nicht eingerichtet.', offline: 'Gerade kein Internet. Ob es etwas Neues gibt, weiß ich nicht.', server: 'Ich konnte nicht nachsehen, der Server antwortet nicht. Ob es etwas Neues gibt, weiß ich nicht.' };
/** Tipp auf die Fassung. */
TUN.fassung = async () => {
  if (u.stand) return; if (!brauchtInternet('Nach einer neuen Fassung zu sehen')) return;
  toast('Ich sehe nach …'); const r = await nachsehen(); if (r.art) return toast(SAETZE[r.art]); if (r.neu) return toast(`Neue Fassung ${r.neu} ist da.`, 'Laden', laden);
  if (alsPaket()) toast(`${FASSUNG} ist aktuell.`); else toast(`${FASSUNG} ist aktuell.`, 'Trotzdem neu laden', () => TUN.neuladen());
};
TUN.updateladen = () => { if (!u.stand) laden(); };
async function laden() {
  if (u.stand || !brauchtInternet('Die neue Fassung zu laden')) return; const war = u.neu; u.stand = 'Lädt …'; fahne(); let h = null, wort = '';
  try {
    if (!alsPaket()) { await vorratHolen(); await neuLaden(); return; }
    if (!android()) { const uhr = setInterval(async () => { u.stand = `${await windows('nb_update_stand').catch(() => 0)} %`; fahne(); }, 400); h = { remove: () => clearInterval(uhr) }; await windows('nb_update_installieren'); u.neu = ''; return; }   /* gelingt es, schließt sich die App und kommt neu wieder */
    const p = plugin('DoUpdates'); h = await p.addListener?.('stand', (s) => { if (s?.groesse) { u.stand = `${Math.round((s.geladen * 100) / s.groesse)} %`; fahne(); } }); if ((await p.installieren())?.erlaubnis) wort = 'Bitte „Apps installieren“ erlauben, dann noch einmal auf das Fähnchen tippen.';
  } catch (f) { console.warn('Update', f); u.ruhe = 0; if (alsPaket()) u.neu = ''; wort = alsPaket() ? 'Das Update wurde nicht geladen: der Server war nicht erreichbar, oder die Datei bestand die Prüfung nicht.' : 'Die neue Fassung ließ sich nicht laden. Du arbeitest mit der alten weiter.'; }
  finally { h?.remove?.(); u.stand = ''; if (!alsPaket() && war) u.neu = war; zeigen(); } if (wort) toast(wort);
}
/** Der neue Vorrat kommt ganz herein, bevor neu geladen wird; sonst stünde nach dem Laden wieder die alte Fassung da. */
async function vorratHolen() {
  const sw = navigator.serviceWorker, r = await sw?.getRegistration?.(); if (!r || !sw.controller || gewechselt) return; await r.update(); const w = r.installing || r.waiting; if (!w) { if (gewechselt) return; throw new Error('Kein neuer Vorrat'); }
  await new Promise((gut, schlecht) => { const uhr = setTimeout(() => schlecht(new Error('Zeit')), 60000), schau = () => { if (w.state === 'activated') { clearTimeout(uhr); gut(); } else if (w.state === 'redundant') { clearTimeout(uhr); schlecht(new Error('Vorrat')); } }; w.addEventListener('statechange', schau); schau(); });
}
let gewechselt = false;
/** Der Browser hat von selbst einen neuen Vorrat geholt: welche Fassung darin liegt, steht in ihm. */
export async function vorratNeu() { gewechselt = true; if (u.stand) return; try { const v = /FASSUNG = '([\d.]+)'/.exec(await (await fetch('./app/fassung.mjs')).text())?.[1]; if (v && neuer(v, FASSUNG)) { u.neu = v; zeigen(); } } catch { /* dann beim nächsten Nachsehen */ } }
export function updateStarten() { fahne(); setTimeout(still, 4000); setInterval(() => { if (!document.hidden) still(); }, RUHE); document.addEventListener('visibilitychange', () => { if (!document.hidden) still(); }); }

import { $, esc, ic, fenster, zu, toast } from './basis.mjs';
import { Z, WERKZEUGE, ANSICHT, TUN, buehne, merke } from './lage.mjs';
import { wegName } from './sprechen.mjs';
import { sichern, dateiEinlesen } from './sicherung.mjs';
import { leiste } from './kopf.mjs';
import { FASSUNG } from './fassung.mjs';
const zeile = (t, u, a) => `<button type="button" class="sz" data-a="${a}"><span><strong>${t}</strong>${u ? `<small>${esc(u)}</small>` : ''}</span>${ic('weiter')}</button>`;
export const schalter = (k, t, u, an) => `<button type="button" class="sz" role="switch" aria-checked="${!!an}" data-a="schalter" data-k="${k}"><span><strong>${t}</strong><small>${esc(u)}</small></span><span class="sch"></span></button>`;
/** Weitere Zeilen der Werkzeuge in den Einstellungen. */
export const ZEILEN = [];
ANSICHT.einstellungen = () => `<div class="wkopf"><h1>Einstellungen</h1></div>
 <div class="karte">${schalter('mikfrei', 'Schwebendes Mikrofon', 'Halb durchsichtig, überall hinschieben', Z.wahl.mikfrei)}${zeile('Spracherkennung', wegName(), 'sprechwahl')}${schalter('melden', 'Erinnerungen melden', 'Solange die App offen ist. Sonst erinnert der Kalender des Geräts', Z.wahl.melden)}${zeile('Farbe', Z.wahl.farbe ? WERKZEUGE_NAME() : 'je Werkzeug', 'farbe')}${zeile('Leiste oben', 'Knöpfe verschieben, hinein- und herausnehmen', 'mehr')}${ZEILEN.map((f) => f(zeile)).join('')}</div>
 <div class="abschnitt"><h2>Sicherung</h2><div class="reihe ohne"><button type="button" class="knopf hell" data-a="sichern">Sicherung speichern</button><button type="button" class="knopf hell" data-a="einlesen">Sicherung einlesen</button></div><p class="klein">${Z.wahl.gesichert ? `Zuletzt gesichert am ${new Date(Z.wahl.gesichert).toLocaleDateString('de-DE')}.` : 'Noch nie gesichert.'} Nachrichten sind nicht dabei, sie haben ihr eigenes Päckchen.</p></div>
 <div class="abschnitt"><div class="karte">${zeile('Verschlüsselte Nachrichten', 'Mit Menschen, die du selbst hinzufügst', 'nachrichten')}${zeile('Impressum und Datenschutz', '', 'recht')}${zeile('App neu laden', `Fassung ${FASSUNG}. Holt den neuesten Stand, deine Zettel bleiben`, 'neuladen')}</div></div>`;
const WERKZEUGE_NAME = () => FARBEN.find(([, k]) => k === Z.wahl.farbe)?.[0] || '';
TUN.schalter = async (e) => {
  const k = e.dataset.k; if (k === 'melden' && !Z.wahl.melden) { if (!('Notification' in window)) return toast('Dieser Browser kann nichts melden.'); if (await Notification.requestPermission() !== 'granted') return toast('Meldungen sind für diese App nicht erlaubt.'); }
  Z.wahl[k] = !Z.wahl[k]; merke('wahl'); buehne.zeig();
};
/* Farbe */
export const TOENE = { blau: ['#a9cff2', '#c9e2f7', '#dcedf5', '#0b3154', '#2f6ea8', '#e4eef7'], gruen: ['#aee2cc', '#cdeede', '#e4f3d6', '#0f4a43', '#087f7a', '#e4f1eb'], gelb: ['#f7e3a0', '#fbeec4', '#fdf5dc', '#5a4310', '#916612', '#f5efdc'], koralle: ['#f9c9ad', '#fbdcc8', '#fdebd9', '#6b2a12', '#b0472a', '#f6e9e1'], flieder: ['#cfc4f0', '#e0d8f6', '#eee9fa', '#35215f', '#6a45a8', '#ece7f8'] };
const FARBEN = [['Wie das Werkzeug', ''], ['Wasserblau', 'blau'], ['Wassergrün', 'gruen'], ['Helles Gelb', 'gelb'], ['Koralle', 'koralle'], ['Flieder', 'flieder']];
TUN.farbe = () => fenster('Farbe', `<div class="chips">${FARBEN.map(([t, k]) => `<button type="button" class="chip" data-a="farbwahl" data-k="${k}" aria-pressed="${Z.wahl.farbe === k}">${k ? `<i class="fleck" style="background:${TOENE[k][0]}"></i>` : ''}${t}</button>`).join('')}</div>`);
TUN.farbwahl = (e) => { Z.wahl.farbe = e.dataset.k; merke('wahl'); zu(); buehne.zeig(); };
/* Leiste */
TUN.mehr = () => { zu(); const an = leiste();
  $('#menueort').innerHTML = `<div class="menuefl"><div role="dialog" aria-label="Alle Knöpfe"><div class="fkopf"><h2>Alle Knöpfe</h2><button type="button" class="rund k" data-a="zu" aria-label="Schließen">${ic('zu')}</button></div><p class="klein">Antippen nimmt einen Knopf in die Leiste oder heraus. In der Leiste kannst du sie mit dem Finger verschieben.</p><div class="mraster">${Object.entries(WERKZEUGE).map(([a, w]) => `<button type="button" data-a="rein" data-k="${a}" class="${an.includes(a) ? '' : 'aus'}" aria-pressed="${an.includes(a)}"><span class="werk" style="--a:${w.farben[0]};--b:${w.farben[1]}"><span class="werk-kreis">${ic(w.zeichen)}</span></span>${w.name}</button>`).join('')}</div></div></div>`; };
TUN.rein = (e) => { const k = e.dataset.k, l = leiste(); Z.wahl.leiste = l.includes(k) ? l.filter((x) => x !== k) : [...l, k]; Z.wahl.gezeigt = Object.fromEntries(Object.keys(WERKZEUGE).map((x) => [x, 1])); merke('wahl'); buehne.zeig(); TUN.mehr(); };
/* Sicherung, Nachrichten, Rechtliches */
TUN.sichern = () => sichern(); TUN.einlesen = () => $('#sicherungsdatei').click();
$('#sicherungsdatei').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) dateiEinlesen(f); });
TUN.nachrichten = async () => { try { (await import('./nachrichten.mjs')).openMessages(); } catch (f) { console.error(f); toast('Die Nachrichten ließen sich nicht öffnen.'); } };
TUN.recht = async () => (await import('./recht.mjs')).zeigen();
TUN.neuladen = async () => { try { for (const r of await navigator.serviceWorker?.getRegistrations() || []) if (r.scope === new URL('./', location.href).href) await r.unregister(); for (const k of await caches.keys()) if (k.startsWith('kuechenzettel-')) await caches.delete(k); } catch (f) { console.warn(f); } location.replace(location.pathname + '?frisch=' + Date.now()); };

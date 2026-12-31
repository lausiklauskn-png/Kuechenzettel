import { $, $$, esc, ic, fenster, zu, toast } from './basis.mjs';
import { Z, S, WERKZEUGE, ANSICHT, TUN, buehne, merke } from './lage.mjs';
import { wegName } from './sprechen.mjs';
import { sichern, dateiEinlesen } from './sicherung.mjs';
import { kopf, leiste } from './kopf.mjs';
import { geist, neben, marken, geordnet, setzen } from './ziehen.mjs';
import { internetAn, knotenAn, brauchtInternet } from './internet.mjs';
import { bedStand } from './suche.mjs';
import { FASSUNG } from './fassung.mjs';
const zeile = (t, u, a) => `<button type="button" class="sz" data-a="${a}"><span><strong>${t}</strong>${u ? `<small>${esc(u)}</small>` : ''}</span>${ic('weiter')}</button>`;
export const schalter = (k, t, u, an) => `<button type="button" class="sz" role="switch" aria-checked="${!!an}" data-a="schalter" data-k="${k}"><span><strong>${t}</strong><small>${esc(u)}</small></span><span class="sch"></span></button>`;
/** Weitere Zeilen der Werkzeuge in den Einstellungen. */
export const ZEILEN = [];
export const netzZeilen = () => [['internet', schalterFuer('internet', 'Internet für die App', internetAn() ? 'An. Antippen trennt alle Verbindungen' : 'Aus. Die App verbindet sich mit nichts, alles andere geht weiter', internetAn())],
  ['knoten', schalterFuer('knoten', 'Mycel und Siegel', knotenAn() ? `An, steht oben neben der Lupe${internetAn() ? '' : '. Zum Verbinden braucht es das Internet'}` : 'Der Netz-Knoten SBKIM. Aus: er läuft nicht und ist nicht zu sehen', knotenAn())]];
const schalterFuer = (a, t, u, an) => `<button type="button" class="sz" role="switch" aria-checked="${an}" data-a="${a}"><span><strong>${t}</strong><small>${esc(u)}</small></span><span class="sch"></span></button>`;
/** Zeilen, die sich ziehen lassen: [[Kennung, HTML]] */
export const zeilenKasten = (name, l) => `<div class="karte" data-ordnung="${name}">${geordnet(name, l, (x) => x[0]).map(([k, h]) => h.replace('<button ', `<button data-o="${k}" `)).join('')}</div>`;
/** Abschnitte einer Seite, am Titel zu ziehen: [[Kennung, Titel, HTML]] */
export const abschnitte = (name, l) => `<div class="abschnitte" data-ordnung="${name}">${geordnet(name, l.filter((x) => x), (x) => x[0]).map(([k, t, h]) => `<section class="abschnitt" data-o="${k}" data-amkopf><h2>${t}</h2>${h}</section>`).join('')}</div>`;
ANSICHT.einstellungen = () => `<div class="wkopf"><h1>Einstellungen</h1></div>${abschnitte('einst', [
  ['app', 'Bedienen', zeilenKasten('einst-app', [['mikfrei', schalter('mikfrei', 'Schwebendes Mikrofon', 'Halb durchsichtig, überall hinschieben', Z.wahl.mikfrei)], ['sprechwahl', zeile('Spracherkennung', wegName(), 'sprechwahl')], ['melden', schalter('melden', 'Erinnerungen melden', 'Solange die App offen ist. Sonst erinnert der Kalender des Geräts', Z.wahl.melden)], ['farbe', zeile('Farbe', Z.wahl.farbe ? `überall ${farbName(Z.wahl.farbe)}` : 'je Werkzeug eine eigene', 'farbe').replace(/<svg.*<\/svg>/, '<i class="farbscheibe"></i>')], ['mehr', zeile('Leiste oben', 'Knöpfe hineinziehen und herausnehmen', 'mehr')], ['suche', zeile('Suche nach Bedeutung', bedStand(), 'bedwahl')], ...ZEILEN.map((f, i) => ['w' + i, f(zeile)]).filter((x) => x[1])])],
  ['netz', 'Verbindungen', zeilenKasten('einst-netz', netzZeilen())],
  ['sicherung', 'Sicherung', `<div class="reihe ohne"><button type="button" class="knopf hell" data-a="sichern">Sicherung speichern</button><button type="button" class="knopf hell" data-a="einlesen">Sicherung einlesen</button></div><p class="klein">${Z.wahl.gesichert ? `Zuletzt gesichert am ${new Date(Z.wahl.gesichert).toLocaleDateString('de-DE')}.` : 'Noch nie gesichert.'} Nachrichten sind nicht dabei, sie haben ihr eigenes Päckchen.</p>`],
  ['mehr', 'Weiteres', zeilenKasten('einst-mehr', [['nachrichten', zeile('Verschlüsselte Nachrichten', 'Mit Menschen, die du selbst hinzufügst', 'nachrichten')], ['recht', zeile('Impressum und Datenschutz', '', 'recht')], ['neuladen', zeile('App neu laden', `Fassung ${FASSUNG}. Holt den neuesten Stand, deine Zettel bleiben`, 'neuladen')]])]])}<p class="klein">Zeilen und Abschnitte lassen sich verschieben: gedrückt halten und ziehen.</p>`;
TUN.schalter = async (e) => {
  const k = e.dataset.k; if (k === 'melden' && !Z.wahl.melden) { if (!('Notification' in window)) return toast('Dieser Browser kann nichts melden.'); if (await Notification.requestPermission() !== 'granted') return toast('Meldungen sind für diese App nicht erlaubt.'); }
  Z.wahl[k] = !Z.wahl[k]; merke('wahl'); buehne.zeig();
};
/* Farbe */
export const TOENE = { blau: ['#a9cff2', '#c9e2f7', '#dcedf5', '#0b3154', '#2f6ea8', '#e4eef7'], gruen: ['#aee2cc', '#cdeede', '#e4f3d6', '#0f4a43', '#087f7a', '#e4f1eb'], gelb: ['#f7e3a0', '#fbeec4', '#fdf5dc', '#5a4310', '#916612', '#f5efdc'], koralle: ['#f9c9ad', '#fbdcc8', '#fdebd9', '#6b2a12', '#b0472a', '#f6e9e1'], flieder: ['#cfc4f0', '#e0d8f6', '#eee9fa', '#35215f', '#6a45a8', '#ece7f8'] };
const FARBEN = [['Wie ab Werk', ''], ['Wasserblau', 'blau'], ['Wassergrün', 'gruen'], ['Helles Gelb', 'gelb'], ['Koralle', 'koralle'], ['Flieder', 'flieder']], farbName = (k) => FARBEN.find((f) => f[1] === k)?.[0] || '';
/** Jedes Werkzeug merkt sich seine Farbe; sonst gilt die für alle, sonst seine eigene ab Werk. */
const abWerk = (z) => WERKZEUGE[z]?.ton || WERKZEUGE.notizen.ton;
export const tonFuer = (z) => TOENE[Z.wahl.farben?.[z]] || TOENE[Z.wahl.farbe] || abWerk(z);
const SEITEN = { start: 'die Startseite', einstellungen: 'die Einstellungen', papierkorb: 'den Papierkorb', suche: 'die Suche' }; let ueberall = false;
TUN.farbe = () => { const z = S.ansicht, an = (ueberall ? Z.wahl.farbe : Z.wahl.farben?.[z]) || '', wer = SEITEN[z] || WERKZEUGE[z]?.name;
  fenster('Farbe', `<div class="chips arten"><button type="button" class="chip" data-a="farbort" aria-pressed="${!ueberall}">Für ${esc(wer)}</button><button type="button" class="chip" data-a="farbort" data-k="1" aria-pressed="${ueberall}">Für alles</button></div><div class="farbwahl" role="radiogroup" aria-label="Farbe">${FARBEN.map(([t, k]) => { const f = TOENE[k] || (!ueberall && TOENE[Z.wahl.farbe]) || abWerk(z); return `<button type="button" role="radio" aria-checked="${an === k}" data-a="farbwahl" data-k="${k}"><i style="background:${!k && ueberall ? 'conic-gradient(#a9cff2,#aee2cc,#f7e3a0,#f9c9ad,#cfc4f0,#a9cff2)' : `linear-gradient(135deg,${f[0]},${f[2]})`}"></i>${!k && !ueberall && Z.wahl.farbe ? 'Wie alles' : t}</button>`; }).join('')}</div>`, { fokus: false }); };
TUN.farbort = (e) => { ueberall = !!e.dataset.k; TUN.farbe(); };
TUN.farbwahl = (e) => { const k = e.dataset.k; if (ueberall) { Z.wahl.farbe = k; Z.wahl.farben = {}; } else { Z.wahl.farben = { ...Z.wahl.farben, [S.ansicht]: k }; if (!k) delete Z.wahl.farben[S.ansicht]; } merke('wahl'); buehne.zeig(); TUN.farbe(); };

/* ---------- Alle Knöpfe: ein Tipp öffnet, Halten und Ziehen legt in die Leiste oben oder nimmt heraus (wie in der Privaten Akte) ---------- */
TUN.mehr = () => { zu(); const an = leiste();
  $('#menueort').innerHTML = `<div class="menuefl"><div role="dialog" aria-label="Alle Knöpfe" id="mehrmenue"><div class="fkopf"><h2>Alle Knöpfe</h2><button type="button" class="rund k" data-a="zu" aria-label="Schließen">${ic('zu')}</button></div><p class="klein">Antippen öffnet. Gedrückt halten und ziehen: nach oben in die Leiste, von dort wieder herunter. Bunt heißt: steht oben.</p><div class="mraster">${Object.entries(WERKZEUGE).map(([a, w]) => `<button type="button" data-werk="${a}" data-a="geh" data-ziel="${a}" class="${an.includes(a) ? '' : 'aus'}" aria-label="${w.name}${an.includes(a) ? ', steht in der Leiste' : ''}"><span class="werk" style="--a:${w.farben[0]};--b:${w.farben[1]}"><span class="werk-kreis">${ic(w.zeichen)}</span></span>${w.name}</button>`).join('')}</div>
  <div class="munten"><button type="button" data-a="geh" data-ziel="einstellungen">${ic('rad')}Einstellungen</button><button type="button" data-a="farbe"><i class="farbscheibe"></i>Farbe</button><button type="button" data-a="geh" data-ziel="suche">${ic('lupe')}Suchen</button></div><div class="karte">${netzZeilen().map((x) => x[1]).join('')}</div></div></div>`; };
const leisteSetzen = (l) => { Z.wahl.leiste = l; Z.wahl.gezeigt = Object.fromEntries(Object.keys(WERKZEUGE).map((x) => [x, 1])); merke('wahl'); const offen = !!$('#mehrmenue'); kopf(); if (offen) TUN.mehr(); };
export function leisteZiehen(ev, zug) {
  const el = ev.target.closest('[data-werk]'); if (!el) return false; const k = el.dataset.werk, oben = !!el.closest('#werkleiste'), name = WERKZEUGE[k].name; let g = null, ziel = null, drin = false, tief = false, menue = false;
  const schauen = (x, y) => { const b = $('#werkleiste').getBoundingClientRect(), m = $('#mehrmenue')?.getBoundingClientRect(); drin = y < b.bottom + 14 && y > b.top - 30 && x > b.left - 30 && x < b.right + 30; tief = y > b.bottom + 24; menue = !!m && y > m.top && y < m.bottom && x > m.left && x < m.right; $('#werkleiste').classList.toggle('ziel-in', drin); ziel = drin ? neben($$('#werkleiste .werk'), x, y) : (marken(), null); };
  zug({ halten: !oben && ev.pointerType !== 'mouse', greif() { g = geist(oben ? el : el.querySelector('.werk'), ev, schauen); }, bewege: (dx, dy, e) => g.mit(e), ab() { g.weg(); $('#werkleiste').classList.remove('ziel-in'); },
    ende(e) { schauen(e.clientX, e.clientY); g.weg(); $('#werkleiste').classList.remove('ziel-in'); const l = leiste(), war = l.includes(k); if (drin) { const n = ziel ? setzen(l, k, ziel.el.dataset.werk, ziel.nach) : [...l.filter((x) => x !== k), k]; leisteSetzen(n); if (!war) toast(`${name} steht jetzt oben.`); return; }
      if (!war || (oben ? !tief : !menue || !document.elementFromPoint(e.clientX, e.clientY)?.closest('.mraster .aus'))) return; leisteSetzen(l.filter((x) => x !== k)); toast(`${name} ist nicht mehr oben. Du findest es unter den drei Punkten.`, 'Rückgängig', () => leisteSetzen(l)); } });
  return true;
}
/* Sicherung, Nachrichten, Rechtliches */
TUN.sichern = () => sichern(); TUN.einlesen = () => $('#sicherungsdatei').click();
$('#sicherungsdatei').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) dateiEinlesen(f); });
TUN.nachrichten = async () => { if (!brauchtInternet('Nachrichten zu schicken')) return; try { (await import('./nachrichten.mjs')).openMessages(); } catch (f) { console.error(f); toast('Die Nachrichten ließen sich nicht öffnen.'); } };
TUN.recht = async () => (await import('./recht.mjs')).zeigen();
TUN.neuladen = async () => { if (!brauchtInternet('Den neuesten Stand zu holen')) return; try { for (const r of await navigator.serviceWorker?.getRegistrations() || []) if (r.scope === new URL('./', location.href).href) await r.unregister(); for (const k of await caches.keys()) if (k.startsWith('kuechenzettel-')) await caches.delete(k); } catch (f) { console.warn(f); } location.replace(location.pathname + '?frisch=' + Date.now()); };

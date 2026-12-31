/* Unter dem Kalender: einklappbare Leisten wie in der Familienakte (Klaus 2026-12-31): Erledigt, Papierkorb, Kalender verbinden. */
import { $, esc, ic, iso, tagText } from './basis.mjs';
import { Z, S, TUN, buehne } from './lage.mjs';
import { titel } from './notizen.mjs';
import { zeile, erinnerungsWahl } from './kalender-liste.mjs';
import { farbeVon, VORGABE, wahlName } from './erinnern.mjs';
import { amGeraet, LAGE, erlauben, waehlen, holenVon, erinnern, trennen, jetzt, doppelte } from './kalender-geraet.mjs';
S.kklapp ||= new Set();
/* Welche Leiste offen ist, überlebt das Neuzeichnen. */
document.addEventListener('toggle', (e) => { const k = e.target.dataset?.klapp; if (k) S.kklapp[e.target.open ? 'add' : 'delete'](k); }, true);
const klapp = (k, kopf, inhalt) => `<details class="kklapp" data-klapp="${k}" ${S.kklapp.has(k) ? 'open' : ''}><summary>${kopf}</summary><div class="kkinhalt">${inhalt()}</div></details>`;
const VIELE = 60, mehr = (l) => (l.length > VIELE ? `<p class="klein">Die neuesten ${VIELE} von ${l.length}.</p>` : '');
const uhr = (t) => { const d = new Date(t), h = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); return iso(d) === iso(new Date()) ? `${h} Uhr` : `${d.toLocaleDateString('de-DE')}, ${h} Uhr`; };
const wahl = (a, k, an, inhalt, tipp = '') => `<button type="button" class="chip" data-a="${a}" data-id="${esc(k)}" aria-pressed="${an}" ${tipp ? `title="${esc(tipp)}"` : ''}>${inhalt}</button>`;
const punkt = (k) => `<i class="kfleck" style="background:${/^#[0-9a-f]{6}$/i.test(k.farbe || '') ? k.farbe : '#8fa3b3'}"></i>`;
const ablauf = (l) => `<ol class="kablauf">${l.map(([t, u, gut], i) => `<li class="${gut ? 'gut' : ''}"><b>${i + 1}</b><span><strong>${t}</strong><small>${esc(u)}</small></span></li>`).join('')}</ol>`;

function verbinden() {
  const K = Z.wahl.geraetekal, l = LAGE.kalender;
  if (!amGeraet()) return `<h3>Über eine Kalenderdatei</h3><div class="reihe"><button type="button" class="knopf" data-a="kalraus">In den Kalender des Geräts</button><button type="button" class="knopf hell" data-a="kalrein">Kalenderdatei einlesen</button></div><p class="klein">Von selbst in beide Richtungen geht es in der Android-App.</p>`;
  const er = K?.erinnern || VORGABE, holt = (k) => K.lesen !== false && !(K.nicht || []).includes(k.id), bild = ablauf([['Kalender wählen', K ? K.name : 'Google, Samsung oder Outlook auf diesem Gerät', K], ['Erinnerung festlegen', er.map(wahlName).join(', ') || 'keine', K], ['Termine holen', K && l ? `aus ${l.filter(holt).length} von ${l.length} Kalendern` : 'aus allen Kalendern des Geräts', K], ['Fertig', 'Neues geht von selbst hin und her', K && LAGE.zuletzt && !LAGE.fehler]]);
  if (!l) return `${bild}<div class="reihe"><button type="button" class="knopf" data-a="kalgeraet">${ic('kalender')}Kalender wählen</button></div>${LAGE.fehler ? `<p class="kfehler">${esc(LAGE.fehler)}</p>` : ''}`;
  const schreibbar = l.filter((k) => k.schreibbar), summe = Object.values(LAGE.zahl).reduce((a, b) => a + b, 0), eigene = Object.keys(K?.eintraege || {}).length;
  return `${bild}<h3>1 · Kalender wählen</h3><p class="klein">Hier hinein kommen deine Termine und Erinnerungen aus dem Notizblock.</p><div class="chips">${schreibbar.map((k) => wahl('kalwahl', k.id, K?.id === k.id, `${punkt(k)}<span>${esc(k.name)}${k.konto && k.konto !== k.name ? `<small>${esc(k.konto)}</small>` : ''}</span>`)).join('') || '<p class="leer">Auf diesem Gerät gibt es keinen Kalender zum Schreiben.</p>'}</div>
  ${K ? `<h3>2 · Erinnerung festlegen</h3>${erinnerungsWahl(er, 'kalerinnern')}
  <h3>3 · Termine aus dem Kalender holen</h3><div class="chips">${l.map((k) => wahl('kalholen', k.id, holt(k), `${punkt(k)}<span>${esc(k.name)}${holt(k) ? `<small>${LAGE.zahl[k.id] || 0} ${LAGE.zahl[k.id] === 1 ? 'Termin' : 'Termine'}</small>` : ''}</span>`, k.konto)).join('')}</div>
  <h3>4 · Stand</h3>${LAGE.fehler ? `<p class="kfehler" role="alert">${esc(LAGE.fehler)}</p>` : ''}<p class="kstand">${LAGE.zuletzt ? `Verbunden. Letzter Abgleich: ${uhr(LAGE.zuletzt)}. ${summe} ${summe === 1 ? 'Termin' : 'Termine'} aus dem Kalender, ${eigene} von hier dort eingetragen.` : 'Noch nicht abgeglichen.'}</p>
  <div class="reihe"><button type="button" class="knopf" data-a="kaljetzt">Jetzt abgleichen</button><button type="button" class="knopf hell" data-a="kaltrennen">Trennen</button><button type="button" class="knopf hell" data-a="kaldoppelt">Doppelte im Kalender suchen</button></div>` : ''}`;
}
const imKorb = (n) => `<div class="zeile" style="--f:${farbeVon(n)}"><span class="mitte"><strong>${esc(titel(n))}</strong><small>${n.art} · ${tagText(n.tag)}</small></span><button type="button" class="knopf hell klein" data-a="korbzurueck" data-id="${n.id}">Zurückholen</button></div>`;
export function leisten(alle) {
  const fertig = alle.filter((n) => n.tag && n.ok).sort((a, b) => b.tag.localeCompare(a.tag)), korb = Z.notizen.filter((n) => n.weg && n.tag && !n.fort).sort((a, b) => b.weg - a.weg), K = Z.wahl.geraetekal;
  return `<div class="kleisten">${klapp('fertig', `Erledigt (${fertig.length})`, () => (fertig.length ? `<div class="liste">${fertig.slice(0, VIELE).map(zeile).join('')}</div>${mehr(fertig)}` : '<p class="leer">Noch nichts erledigt.</p>'))}
  ${klapp('korb', `${ic('muell')}Papierkorb (${korb.length})<small>gelöschte Termine und Erinnerungen</small>`, () => (korb.length ? `<div class="liste">${korb.slice(0, VIELE).map(imKorb).join('')}</div>${mehr(korb)}` : '<p class="leer">Der Papierkorb ist leer.</p>'))}
  ${klapp('verbinden', `${ic('kalender')}Kalender verbinden<span class="kmarke${K ? ' an' : ''}">${K ? esc(K.name) : 'nicht verbunden'}</span>`, verbinden)}</div>`;
}
const zeigen = () => { S.kklapp.add('verbinden'); if (S.ansicht === 'kalender') buehne.zeig(); else buehne.geh('kalender'); $('[data-klapp=verbinden]')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
/* Der Knopf „Verbinden“ oben und in der Leiste am Rand führt zur Leiste unten; am Gerät fragt er gleich nach der Erlaubnis. */
TUN.kalgeraet = async () => { if (amGeraet() && !LAGE.kalender && !await erlauben()) return; zeigen(); };
TUN.kalverb = TUN.kalgeraet;
TUN.kalwahl = (e) => waehlen(e.dataset.id);
TUN.kalholen = (e) => holenVon(e.dataset.id);
TUN.kalerinnern = (e) => erinnern(e.dataset.w);
TUN.kaltrennen = trennen;
TUN.kaldoppelt = doppelte;
TUN.kaljetzt = () => jetzt();

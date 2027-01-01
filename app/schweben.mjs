/* Das Mikrofon über anderen Apps (nur Android, Plugin paket/android/java/SchwebePlugin.java). Ab Werk aus; Android verlangt die Erlaubnis „Über anderen Apps anzeigen“.
 * Verlässt man den Notizblock, bleibt ein runder Knopf stehen: antippen, sprechen, fertig. Es gilt dasselbe wie beim allgemeinen Mikrofon in der App. */
import { esc, ic, zu, toast, fenster } from './basis.mjs';
import { wartetNoch } from './folge.mjs';
import { ladenListe } from '../kern/modell/einkauf.mjs';
import { Z, S, TUN, NACH, buehne, merke } from './lage.mjs';
import { plugin, mikrofon } from './geraet.mjs';
import { verarbeite } from './sprechen.mjs';
import { ZEILEN } from './einstellungen.mjs';
const P = () => plugin('Schweben'), W = { zu: 'Schließen', klein: 'Klein machen', sprechen: 'Sprechen', foto: 'Foto im Notizblock', gut: 'Fertig', hinweis: 'Erinnerung, Termin, Notiz oder „bei der Drogerie …“', titel: 'Notizblock hört auf Tipp zu' };
const sage = (d) => P().sage(d).catch((f) => console.warn(f));
let fuer = '';   /* der Laden, dessen App man von hier geöffnet hat */
let hoert = false, zurueck = null, verdrahtet = false;
/** Was sich durch einen Satz ändert, lässt sich mit einem Tipp zurücknehmen. */
const abbild = () => structuredClone({ notizen: Z.notizen, einkauf: Z.einkauf, geld: Z.geld, blaetter: Z.blaetter });
async function hoerZu(sag) {
  const ohr = plugin('Sprache'), fuerLaden = fuer; if (hoert) return ohr.halt().catch(() => {}); hoert = true; sage({ an: true, text: typeof sag === 'string' ? sag : 'Ich höre zu …', rueck: '' }); let h = null;
  try {
    h = await ohr.addListener('zwischen', (e) => { if (hoert && e.text) sage({ text: e.text }); }); const { text } = await ohr.hoeren({ sprache: Z.wahl.sprache, zwischen: true, offline: true }); hoert = false;
    if (!text?.trim()) return sage({ an: false, text: 'Ich habe nichts gehört.', rueck: '' }); const vor = abbild(); if (fuerLaden) S.laden = fuerLaden; const a = (await verarbeite(text, fuerLaden ? 'einkauf' : '')).trim(); if (document.hidden) buehne.zeig();
    const anders = Object.keys(vor).filter((k) => JSON.stringify(vor[k]) !== JSON.stringify(Z[k])); zurueck = anders.length ? () => { for (const k of anders) { Z[k] = vor[k]; merke(k); } buehne.zeig(); } : null;
    sage({ an: false, text: a || (anders.length ? 'Gespeichert.' : `„${text}“: dazu fehlt noch etwas. Tippe hier, es steht im Notizblock bereit.`), rueck: zurueck ? 'Rückgängig' : '' });
    if (/\?$/.test(a) && wartetNoch()) hoerZu(a);   /* die App hat nachgefragt und hört gleich weiter zu */
  } catch (f) { hoert = false; const k = f?.code || f?.message; sage({ an: false, rueck: '', text: k === 'no-speech' || k === 'aborted' ? 'Ich habe nichts gehört.' : k === 'not-allowed' ? 'Das Mikrofon ist nicht erlaubt.' : k === 'network' ? 'Die Spracheingabe des Geräts hat kein Internet.' : k === 'busy' || k === 'audio-capture' ? 'Eine andere App benutzt gerade das Mikrofon.' : 'Das hat nicht geklappt. Bitte noch einmal.' }); }
  finally { h?.remove?.(); }
}
export async function schwebenAn() {
  const p = P(); if (!p) return; if (!verdrahtet) { verdrahtet = true; await p.addListener('mikro', () => hoerZu()); await p.addListener('zurueck', () => { zurueck?.(); zurueck = null; sage({ text: 'Zurückgenommen.', rueck: '' }); }); await p.addListener('gut', () => { zurueck = null; sage({ text: W.hinweis, rueck: '' }); }); await p.addListener('kamera', () => TUN.neu()); }
  await p.an({ an: !!Z.wahl.schweben, ...W }).catch((f) => console.warn(f));
}
const erlaubt = async () => (await P().darf()).ueber;
TUN.schweben = async () => {
  if (Z.wahl.schweben) { Z.wahl.schweben = false; await merke('wahl'); await schwebenAn(); return buehne.zeig(); }
  if (!await mikrofon()) return toast('Das Mikrofon ist für den Notizblock nicht erlaubt.'); if (await erlaubt()) return schwebenEin();
  fenster('Mikrofon über anderen Apps', '<p>Android fragt dafür einmal nach der Erlaubnis „Über anderen Apps anzeigen“. Such dort den Notizblock und schalte ihn ein, dann komm zurück.</p><p class="klein">Der Knopf hört nur zu, wenn du ihn antippst. Aus anderen Apps liest er nichts.</p><div class="reihe"><button type="button" class="knopf" data-a="schwebdarf">Erlaubnis öffnen</button><button type="button" class="knopf hell" data-a="zu">Abbrechen</button></div>');
};
const schwebenEin = async () => { Z.wahl.schweben = true; await merke('wahl'); await schwebenAn(); TUN.zu(); buehne.zeig(); fenster('Mikrofon über anderen Apps', '<p>Eingeschaltet. Sobald du den Notizblock verlässt, steht der runde Knopf da.</p><p class="klein">Beim Ausprobieren geht der Notizblock in den Hintergrund.</p><div class="reihe"><button type="button" class="knopf" data-a="schwebprobe">Jetzt ausprobieren</button><button type="button" class="knopf hell" data-a="zu">Fertig</button></div>'); };
TUN.schwebprobe = () => { zu(); P().nachHinten(); };
TUN.schwebdarf = async () => { if ((await P().erlauben({})).ueber || await erlaubt()) return schwebenEin(); fenster('Noch nicht erlaubt', '<p>Ist der Schalter bei Android grau? Dann öffne die App-Info, tippe oben rechts auf die drei Punkte und dort auf „Eingeschränkte Einstellungen zulassen“. Danach geht es.</p><div class="reihe"><button type="button" class="knopf" data-a="schwebinfo">App-Info öffnen</button><button type="button" class="knopf hell" data-a="schwebdarf">Noch einmal</button></div>'); };
TUN.schwebinfo = () => P().erlauben({ info: true });
ZEILEN.push(() => P() && { k: 'schweben', z: 'mikro', t: 'Mikrofon über anderen Apps', a: 'schweben', an: !!Z.wahl.schweben, st: Z.wahl.schweben ? 'an ✓' : 'aus', art: Z.wahl.schweben ? 'gruen' : '' });

/* ---------- Die App eines Ladens: sie geht auf, das Mikrofon steht darüber und schreibt nur auf dessen Zettel (wie in Mein Rezeptbuch) ---------- */
let apps = null; const klein = (s) => s.toLocaleLowerCase('de').replace(/[^\p{L}\d]/gu, '');
document.addEventListener('visibilitychange', () => { if (!document.hidden && fuer) { fuer = ''; buehne.zeig(); schwebenAn(); } });
async function appAuf(l, paket) {
  if (!await mikrofon()) return toast('Das Mikrofon ist für den Notizblock nicht erlaubt.'); if (!await erlaubt()) return TUN.schweben(); await merke('einkauf'); fuer = l;
  try { await P().oeffnen({ paket, hinweis: `Für ${l} sprechen, z. B. „zwei Mandarinen“` }); } catch { fuer = ''; Z.wahl.ladenApp = { ...Z.wahl.ladenApp, [l]: undefined }; merke('wahl'); waehlen(l); }
}
async function waehlen(l) {
  apps ||= (await P().apps()).apps.sort((a, b) => a.name.localeCompare(b.name, 'de')); const w = klein(l), passt = apps.filter((a) => klein(a.name).includes(w) || (klein(a.name).length > 3 && w.includes(klein(a.name)))), reihe = [...passt, ...apps.filter((a) => !passt.includes(a))];
  fenster(`App von ${l}`, `<p>Welche App gehört zu ${esc(l)}? Der Notizblock merkt es sich. Das Mikrofon bleibt über ihr stehen.</p><input class="feld" type="search" id="appsuche" placeholder="App suchen" aria-label="App suchen"><div class="liste" id="appliste">${reihe.map((a) => `<button type="button" class="zeile" data-a="ladenapp" data-laden="${esc(l)}" data-paket="${esc(a.paket)}">${ic(passt.includes(a) ? 'laden' : 'hinaus')}<span class="mitte"><strong>${esc(a.name)}</strong></span></button>`).join('')}</div>`, { fokus: false });
}
document.addEventListener('input', (e) => { if (e.target.id !== 'appsuche') return; const w = klein(e.target.value); for (const b of document.querySelectorAll('#appliste .zeile')) b.hidden = !klein(b.textContent).includes(w); });
TUN.ladenappauf = (e) => { const l = e.dataset.laden, p = Z.wahl.ladenApp?.[l]; return p ? appAuf(l, p) : waehlen(l); };
TUN.ladenappwahl = (e) => waehlen(e.dataset.laden);
TUN.ladenapp = async (e) => { const { laden: l, paket } = e.dataset; Z.wahl.ladenApp = { ...Z.wahl.ladenApp, [l]: paket }; await merke('wahl'); zu(); appAuf(l, paket); };
/** Knopf am Laden, nur in der Android-App. */
NACH.ladenKopf = (l) => (P() ? `<button type="button" class="suchknopf" data-a="ladenappauf" data-laden="${esc(l)}" aria-label="App von ${esc(l)} öffnen" title="App von ${esc(l)} öffnen">${ic('hinaus')}</button>` : '');
NACH.ladenFenster = (l) => (P() && ladenListe(Z.einkauf).includes(l) && Z.wahl.ladenApp?.[l] ? `<button type="button" class="knopf hell" data-a="ladenappwahl" data-laden="${esc(l)}">Andere App wählen</button>` : '');

/* Das Mikrofon über anderen Apps (nur Android, Plugin paket/android/java/SchwebePlugin.java). Ab Werk aus; Android verlangt die Erlaubnis „Über anderen Apps anzeigen“.
 * Verlässt man den Notizblock, bleibt ein runder Knopf stehen: antippen, sprechen, fertig. Es gilt dasselbe wie beim allgemeinen Mikrofon in der App. */
import { toast, fenster } from './basis.mjs';
import { Z, TUN, buehne, merke } from './lage.mjs';
import { plugin, mikrofon } from './geraet.mjs';
import { verarbeite } from './sprechen.mjs';
import { ZEILEN } from './einstellungen.mjs';
const P = () => plugin('Schweben'), W = { zu: 'Schließen', klein: 'Klein machen', sprechen: 'Sprechen', foto: 'Foto im Notizblock', gut: 'Fertig', hinweis: 'Erinnerung, Termin, Notiz oder „bei Rossmann …“', titel: 'Notizblock hört auf Tipp zu' };
const sage = (d) => P().sage(d).catch((f) => console.warn(f));
let hoert = false, zurueck = null, verdrahtet = false;
/** Was sich durch einen Satz ändert, lässt sich mit einem Tipp zurücknehmen. */
const abbild = () => structuredClone({ notizen: Z.notizen, einkauf: Z.einkauf, geld: Z.geld, blaetter: Z.blaetter });
async function hoerZu() {
  const S = plugin('Sprache'); if (hoert) return S.halt().catch(() => {}); hoert = true; sage({ an: true, text: 'Ich höre zu …', rueck: '' }); let h = null;
  try {
    h = await S.addListener('zwischen', (e) => { if (hoert && e.text) sage({ text: e.text }); }); const { text } = await S.hoeren({ sprache: Z.wahl.sprache, zwischen: true, offline: true }); hoert = false;
    if (!text?.trim()) return sage({ an: false, text: 'Ich habe nichts gehört.', rueck: '' }); const vor = abbild(), a = (await verarbeite(text, '')).trim(); if (document.hidden) buehne.zeig();
    const anders = Object.keys(vor).filter((k) => JSON.stringify(vor[k]) !== JSON.stringify(Z[k])); zurueck = anders.length ? () => { for (const k of anders) { Z[k] = vor[k]; merke(k); } buehne.zeig(); } : null;
    sage({ an: false, text: a || (anders.length ? 'Gespeichert.' : `„${text}“: dazu fehlt noch etwas. Tippe hier, es steht im Notizblock bereit.`), rueck: zurueck ? 'Rückgängig' : '' });
  } catch (f) { hoert = false; const k = f?.code || f?.message; sage({ an: false, rueck: '', text: k === 'no-speech' || k === 'aborted' ? 'Ich habe nichts gehört.' : k === 'not-allowed' ? 'Das Mikrofon ist nicht erlaubt.' : k === 'network' ? 'Die Spracheingabe des Geräts hat kein Internet.' : k === 'busy' || k === 'audio-capture' ? 'Eine andere App benutzt gerade das Mikrofon.' : 'Das hat nicht geklappt. Bitte noch einmal.' }); }
  finally { h?.remove?.(); }
}
export async function schwebenAn() {
  const p = P(); if (!p) return; if (!verdrahtet) { verdrahtet = true; await p.addListener('mikro', hoerZu); await p.addListener('zurueck', () => { zurueck?.(); zurueck = null; sage({ text: 'Zurückgenommen.', rueck: '' }); }); await p.addListener('gut', () => { zurueck = null; sage({ text: W.hinweis, rueck: '' }); }); await p.addListener('kamera', () => TUN.neu()); }
  TUN.sprechleiste = async () => { if (Z.wahl.schweben && await erlaubt()) return p.nachHinten(); Z.wahl.schweben = false; TUN.schweben(); };
  await p.an({ an: !!Z.wahl.schweben, ...W }).catch((f) => console.warn(f));
}
const erlaubt = async () => (await P().darf()).ueber;
TUN.schweben = async () => {
  if (Z.wahl.schweben) { Z.wahl.schweben = false; await merke('wahl'); await schwebenAn(); return buehne.zeig(); }
  if (!await mikrofon()) return toast('Das Mikrofon ist für den Notizblock nicht erlaubt.'); if (await erlaubt()) return schwebenEin();
  fenster('Mikrofon über anderen Apps', '<p>Android fragt dafür einmal nach der Erlaubnis „Über anderen Apps anzeigen“. Such dort den Notizblock und schalte ihn ein, dann komm zurück.</p><p class="klein">Der Knopf hört nur zu, wenn du ihn antippst. Aus anderen Apps liest er nichts.</p><div class="reihe"><button type="button" class="knopf" data-a="schwebdarf">Erlaubnis öffnen</button><button type="button" class="knopf hell" data-a="zu">Abbrechen</button></div>');
};
const schwebenEin = async () => { Z.wahl.schweben = true; await merke('wahl'); await schwebenAn(); TUN.zu(); buehne.zeig(); toast('Eingeschaltet. Sobald du den Notizblock verlässt, steht der runde Knopf da.', 'Jetzt ausprobieren', () => P().nachHinten()); };
TUN.schwebdarf = async () => { if ((await P().erlauben({})).ueber || await erlaubt()) return schwebenEin(); fenster('Noch nicht erlaubt', '<p>Ist der Schalter bei Android grau? Dann öffne die App-Info, tippe oben rechts auf die drei Punkte und dort auf „Eingeschränkte Einstellungen zulassen“. Danach geht es.</p><div class="reihe"><button type="button" class="knopf" data-a="schwebinfo">App-Info öffnen</button><button type="button" class="knopf hell" data-a="schwebdarf">Noch einmal</button></div>'); };
TUN.schwebinfo = () => P().erlauben({ info: true });
ZEILEN.push(() => (P() ? `<button type="button" class="sz" role="switch" aria-checked="${!!Z.wahl.schweben}" data-a="schweben"><span><strong>Mikrofon über anderen Apps</strong><small>Ein runder Knopf bleibt stehen, wenn du den Notizblock verlässt</small></span><span class="sch"></span></button>` : ''));

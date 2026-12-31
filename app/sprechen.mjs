/* Sprechen: ein Mikrofon für die ganze App. Die Erkennung selbst kommt unverändert aus Mein Rezeptbuch (kern/oberflaeche/diktat.mjs, spracherkennung.mjs). */
import { $, $$, esc, ic, fenster, toast, zu } from './basis.mjs';
import { mikrofon } from './geraet.mjs';
import { Z, S, TUN, DEUTER, buehne, merke } from './lage.mjs';
import { diktiere, diktatAus, diktatMoeglich, SPRECH_SPRACHEN, spracheBruecke, browserErkennung } from '../kern/oberflaeche/diktat.mjs';

const RUHE = 2000;   /* so lange still nach dem Gesagten, dann gilt es (wie im Portemonnaie der Privaten Akte) */
let sitzung = null;
export function hoerAuf() { sitzung?.abbrechen(); sitzung = null; $$('.hoert').forEach((x) => x.classList.remove('hoert')); }
async function erkenner() {
  if (Z.wahl.sprechWeg !== 'geraet' || !Z.wahl.stufe) return {};
  const m = await import('../kern/oberflaeche/spracherkennung.mjs');
  if (!await m.stufeDa(Z.wahl.stufe)) { toast('Die Spracherkennung auf dem Gerät ist nicht mehr geladen. Ich nehme die des Browsers.'); return {}; }
  const wort = { startet: 'Mikrofon startet …', hoert: 'Ich höre zu …', laedt: 'Spracherkennung wird geladen …', erkennt: 'Ich schreibe es auf …', '': '' };
  return { Erkennung: m.geraetErkennung({ stufe: Z.wahl.stufe, beiPhase: (p) => { const e = $('[data-hoer]'); if (e) e.textContent = wort[p] ?? ''; } }) };
}
/** Hört in ein Feld hinein. `fertig` kommt nach zwei Sekunden Ruhe; ohne `fertig` läuft es, bis man das Mikrofon noch einmal antippt. */
export async function hoeren(feld, knopf, fertig) {
  if (sitzung?.laeuft()) { const f = sitzung.fertig; nachgesprochen = false; sitzung.stopp(); f?.(); return; }
  hoerAuf(); if (!await mikrofon()) return toast('Das Mikrofon ist für den Notizblock nicht erlaubt.'); const w = await erkenner(); if (!feld.isConnected) return;
  if (!w.Erkennung && !diktatMoeglich()) return toast('Dieser Browser hört nicht zu. Tippe es bitte ein.');
  let uhr = null, erledigt = false; const ende = () => { clearTimeout(uhr); if (erledigt || !fertig || !feld.isConnected || !feld.value.trim()) return; erledigt = true; hoerAuf(); fertig(); };
  const beiWort = () => { clearTimeout(uhr); if (fertig) uhr = setTimeout(ende, RUHE); }; feld.addEventListener('input', beiWort);
  const s = diktiere(feld, { ...w, sprache: Z.wahl.sprache, dauer: true, meldungen: 'de', befehle: !fertig, wo: 'ende',
    beiStand: (an) => { knopf?.classList.toggle('hoert', an); knopf?.setAttribute('aria-pressed', an); if (!an) feld.removeEventListener('input', beiWort); }, beiFehler: (t) => toast(t) });
  s.fertig = () => { if (fertig) setTimeout(ende, 350); }; sitzung = s;
}
export const kannHoeren = () => (Z.wahl.sprechWeg === 'geraet' && !!Z.wahl.stufe) || diktatMoeglich();

const SAETZE = { einkauf: ['Bei Rossmann', 'Shampoo, zwei Zahnbürsten und Küchenrolle', 'Zwei Liter Saft in den Supermarkt', 'Hake Tomaten ab'],
  sonst: ['Erinnere mich morgen um 9 Uhr, Jens anzurufen', 'Termin am Freitag um 14 Uhr Zahnarzt', 'Einkaufszettel bei Rossmann: Zahnpasta und drei Duschgel', 'Notiz: Schlüssel liegt bei Maria'] };
/** Neue Beispielsätze eines Werkzeugs. */
export const saetzeFuer = (ansicht, saetze, allgemein) => { SAETZE[ansicht] = saetze; if (allgemein) SAETZE.sonst.splice(-1, 0, allgemein); };
export function sprechFenster({ gleich = true, laden = '' } = {}) {
  if (laden) S.laden = laden;
  const da = SAETZE[S.ansicht], ort = S.ansicht === 'einkauf' && S.laden ? `Sprechen für ${S.laden}` : 'Sprechen';
  fenster(ort, `<div class="nfeld"><textarea id="stext" placeholder="Sag, was du brauchst" aria-label="Gesprochener Text"></textarea><div><button type="button" class="nk" data-a="smik" aria-label="Mikrofon">${ic('mikro')}</button><button type="button" class="nk ok" data-a="sok" aria-label="Übernehmen">${ic('haken')}</button></div></div><div class="erkannt" id="serg" role="status" data-hoer></div><p class="klein">Zum Beispiel:</p><div class="chips">${(da || SAETZE.sonst).map((s) => `<button type="button" class="chip" data-a="satz" data-satz="${esc(s)}">${esc(s)}</button>`).join('')}</div>`, { zu: hoerAuf });
  if (gleich && kannHoeren()) hoeren($('#stext'), $('[data-a=smik]'), sok);
}
/** Ein Satz geht an das passende Werkzeug. */
export async function verarbeite(text) { const t = text.trim(); if (!t) return ''; for (const d of DEUTER) { const a = await d(t, S.ansicht); if (a) return a; } return ''; }
async function sok() {
  const f = $('#stext'); if (!f?.value.trim()) return; hoerAuf(); const t = f.value; f.value = ''; const a = await verarbeite(t); buehne.zeig();
  const e = $('#serg'); if (!e) { if (a) toast(a); return; } e.textContent = a || 'Das habe ich nicht verstanden.'; $('#stext').focus({ preventScroll: true });
  if (S.ansicht === 'einkauf') { $('.fenster h2').textContent = `Sprechen für ${S.laden}`; if (kannHoeren() && nachgesprochen) hoeren($('#stext'), $('[data-a=smik]'), sok); }
}
let nachgesprochen = false;   /* beim Einkaufen geht es nach dem Laden mit den Sachen weiter, solange gesprochen wurde */
TUN.sprechen = (e) => { nachgesprochen = true; sprechFenster({ laden: e?.dataset.laden }); };
TUN.smik = (e) => { nachgesprochen = true; hoeren($('#stext'), e, sok); };
TUN.sok = () => { nachgesprochen = !!sitzung?.laeuft(); sok(); };
TUN.satz = (e) => { hoerAuf(); nachgesprochen = false; $('#stext').value = e.dataset.satz; sok(); };

/* ---------- Einstellung ---------- */
export const wegName = () => (Z.wahl.sprechWeg === 'geraet' && Z.wahl.stufe ? 'auf dem Gerät' : spracheBruecke() ? 'Spracheingabe von Android' : 'über den Browser');
TUN.sprechwahl = async () => {
  const m = await import('../kern/oberflaeche/spracherkennung.mjs'), da = {}; for (const s of m.STUFEN_FOLGE) da[s] = await m.stufeDa(s).catch(() => false);
  const browser = spracheBruecke() ? ['Spracheingabe von Android', 'Der Dienst deines Geräts, meist Google'] : ['Spracherkennung des Browsers', browserErkennung() ? 'Chrome schickt den Ton zum Erkennen an Google' : 'Gibt es in diesem Browser nicht'];
  const an = Z.wahl.sprechWeg === 'geraet' ? Z.wahl.stufe : 'browser';
  fenster('Spracherkennung', `<label class="zfeld">Ich spreche <select class="feld" id="sprich" aria-label="Sprache">${SPRECH_SPRACHEN.map(([c, n]) => `<option value="${c}" ${c === Z.wahl.sprache ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
   <div class="karte"><button type="button" class="sz" data-a="sprechweg" data-weg="browser" role="radio" aria-checked="${an === 'browser'}"><span><strong>${browser[0]}</strong><small>${browser[1]}</small></span><i class="punkt"></i></button>${m.STUFEN_FOLGE.map((s) => `<button type="button" class="sz" data-a="sprechweg" data-weg="${s}" role="radio" aria-checked="${an === s}"><span><strong>Auf dem Gerät, ${m.stufenName(s).toLowerCase()}</strong><small>${da[s] ? 'geladen, nichts verlässt das Gerät' : `einmal laden: ${m.mb(m.ladeGroesse(s))} MB`}</small></span><i class="punkt"></i></button>`).join('')}</div><progress id="slade" max="1" value="0" hidden></progress><div class="erkannt" id="serg" role="status"></div>`, { fokus: false });
  $('#sprich').onchange = (e) => { Z.wahl.sprache = e.target.value; merke('wahl'); };
};
let laedt = '';
TUN.sprechweg = async (e) => {
  const s = e.dataset.weg; if (laedt) return;
  if (s !== 'browser') { const m = await import('../kern/oberflaeche/spracherkennung.mjs');
    if (!await m.stufeDa(s).catch(() => false)) {
      if (e.dataset.ja !== '1') { e.dataset.ja = '1'; $('#serg').textContent = `Noch einmal tippen lädt ${m.mb(m.ladeGroesse(s))} MB (von huggingface.co).`; return; }
      laedt = s; const p = $('#slade'); p.hidden = false; $('#serg').textContent = 'Wird geladen …';
      try { await m.stufeLaden(s, { fortschritt: (a) => { p.value = a; } }); } catch (f) { console.warn(f); laedt = ''; p.hidden = true; const g = $('#serg'); if (g) g.textContent = 'Das Laden hat nicht geklappt. Bitte mit Internet noch einmal versuchen.'; delete e.dataset.ja; return; }
      laedt = '';
    } Z.wahl.stufe = s; Z.wahl.sprechWeg = 'geraet';
  } else Z.wahl.sprechWeg = 'browser';
  merke('wahl'); buehne.zeig(); if ($('#sprich')) TUN.sprechwahl();
};
export { diktatAus, zu };

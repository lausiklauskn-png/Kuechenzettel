/* Sprechen: ein Mikrofon für die ganze App. Die Erkennung selbst kommt unverändert aus Mein Rezeptbuch (kern/oberflaeche/diktat.mjs, spracherkennung.mjs). */
import { $, $$, esc, ic, fenster, toast, zu } from './basis.mjs';
import { mikrofon, android } from './geraet.mjs';
import { brauchtInternet, internetAn } from './internet.mjs';
import { wartetNoch } from './folge.mjs';
import { Z, S, TUN, DEUTER, buehne, merke } from './lage.mjs';
import { diktiere, diktatAus, diktatMoeglich, SPRECH_SPRACHEN, spracheBruecke, browserErkennung } from '../kern/oberflaeche/diktat.mjs';

const STILLE = 7000, RUHE = 2000;   /* so lange still nach dem Gesagten, dann gilt es (wie im Portemonnaie der Privaten Akte) */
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
  hoerAuf(); if (!android() && !brauchtInternet('Das Sprechen')) return; if (!await mikrofon()) return toast('Das Mikrofon ist für den Notizblock nicht erlaubt.'); const w = await erkenner(); if (!feld.isConnected) return;
  if (!w.Erkennung && !diktatMoeglich()) return toast('Dieser Browser hört nicht zu. Tippe es bitte ein.');
  let uhr = null, erledigt = false; const ende = () => { clearTimeout(uhr); if (erledigt || !fertig || !feld.isConnected || !feld.value.trim()) return; erledigt = true; hoerAuf(); fertig(); };
  /* Android gibt das Mikrofon nur einer App. Hört gerade eine andere zu, kommt hier nichts an und auch kein Fehler. */
  const still = setTimeout(() => { const e = $('[data-hoer]'); if (e && sitzung === s && s.laeuft()) e.textContent = 'Ich höre nichts. Benutzt gerade eine andere App das Mikrofon?'; }, STILLE);
  const beiWort = () => { clearTimeout(still); const e = $('[data-hoer]'); if (e && /^Ich höre nichts/.test(e.textContent)) e.textContent = ''; clearTimeout(uhr); if (fertig) uhr = setTimeout(ende, RUHE); }; feld.addEventListener('input', beiWort);
  const s = diktiere(feld, { ...w, sprache: Z.wahl.sprache, dauer: true, meldungen: 'de', befehle: !fertig, wo: 'ende',
    beiStand: (an) => { knopf?.classList.toggle('hoert', an); knopf?.setAttribute('aria-pressed', an); if (!an) { clearTimeout(still); feld.removeEventListener('input', beiWort); } }, beiFehler: (t) => toast(t) });
  s.fertig = () => { if (fertig) setTimeout(ende, 350); }; sitzung = s;
}
export const kannHoeren = () => (internetAn() || android()) && ((Z.wahl.sprechWeg === 'geraet' && !!Z.wahl.stufe) || diktatMoeglich());

/* ---------- Zwei Mikrofone ----------
 * Das allgemeine (schwebend und in der Leiste) nimmt alles: Erinnerung, Termin, Notiz, Tagebuch, Ausgabe; fällt ein Laden, kommt es auf dessen Einkaufszettel.
 * Das der Werkzeuge gehört zur offenen Seite: auf dem Einkaufszettel nur Sachen für den Laden, der dransteht. */
const HILFE = { blatt: [['', 'Was du sagst, kommt als Text auf das offene Blatt.']], '': [['Erinnerung', '„Erinnere mich morgen um 9 Uhr, Jens anzurufen“'], ['Termin', '„Termin am Freitag um 14 Uhr Zahnarzt“'], ['Notiz', '„Schlüssel liegt bei Maria“'], ['Einkauf', '„Bei Rossmann Shampoo und drei Duschgel kaufen“'], ['Neuer Zettel', '„Neuer Notizzettel: Maße für das Regal“'], ['Dazuschreiben', '„Schreib drauf: 120 Zentimeter breit“'], ['Neuer Laden', '„Neue Einkaufsliste für Edeka“'], ['Ausgabe', '„12,50 Euro beim Bäcker ausgegeben“'], ['Tagebuch', '„Tagebuch: heute am See gewesen“'], ['Suchen', '„Suche nach dem Bohrer“']],
  einkauf: [['Sachen', '„Shampoo, zwei Zahnbürsten und Küchenrolle“'], ['Laden wechseln', '„Bei Edeka“'], ['Anderswohin', '„Zwei Liter Saft in den Supermarkt“'], ['Abhaken', '„Hake Tomaten ab“']] };
/** Beispiele eines Werkzeugs, für das Fragezeichen. */
export const saetzeFuer = (ansicht, saetze) => { HILFE[ansicht] = saetze.map((s) => ['', `„${s}“`]); };
let art = '';   /* für welches Werkzeug das Feld offen ist, '' = für alles */
export function sprechFenster({ gleich = true, laden = '', fuer = '' } = {}) {
  if (laden) S.laden = laden; art = HILFE[fuer] ? fuer : ''; const ein = art === 'einkauf';
  fenster(ein ? `Für ${S.laden || 'den Einkauf'}` : art ? 'Sprechen' : 'Festhalten', `<div class="hilfe" id="shilfe" hidden><dl>${HILFE[art].map(([k, s]) => `${k ? `<dt>${k}</dt>` : ''}<dd>${esc(s)}</dd>`).join('')}</dl></div><div class="nfeld"><textarea id="stext" placeholder="${ein ? 'Was fehlt?' : 'Sprich oder schreib'}" aria-label="Gesprochener Text"></textarea><div><button type="button" class="nk" data-a="smik" aria-label="Mikrofon">${ic('mikro')}</button><button type="button" class="nk" data-a="sfoto" aria-label="${ein ? 'Zettel fotografieren und lesen' : 'Foto machen'}">${ic('kamera')}</button><button type="button" class="nk ok" data-a="sok" aria-label="Übernehmen">${ic('haken')}</button></div></div><div class="erkannt" id="serg" role="status" data-hoer>${internetAn() || android() ? '' : 'Zum Zuhören braucht es das Internet, es ist für die App aus. <button type="button" class="wort" data-a="internet">Einschalten</button>'}</div>`,
    { zu: hoerAuf, klasse: 'durchsichtig', knopf: '<button type="button" class="rund k" data-a="shilfe" aria-expanded="false" aria-controls="shilfe" aria-label="Was kann ich sagen?">?</button>' });
  if (gleich && kannHoeren()) hoeren($('#stext'), $('[data-a=smik]'), sok);
}
TUN.shilfe = (e) => { const h = $('#shilfe'); h.hidden = !h.hidden; e.setAttribute('aria-expanded', !h.hidden); };
/** Ein Satz geht an das passende Werkzeug. */
export async function verarbeite(text, ansicht = S.ansicht) { const t = text.trim(); if (!t) return ''; for (const d of DEUTER) { const a = await d(t, ansicht); if (a) return a; } return ''; }
async function sok() {
  const f = $('#stext'); if (!f?.value.trim()) return; hoerAuf(); const t = f.value; f.value = ''; const a = await verarbeite(t, art); buehne.zeig();
  const e = $('#serg'); if (!e) { if (a?.trim()) toast(a); return; } e.textContent = a || 'Das habe ich nicht verstanden.'; $('#stext').focus({ preventScroll: true });
  if (art === 'einkauf') $('.fenster h2').textContent = `Für ${S.laden}`; if (art === 'einkauf' || wartetNoch()) { if (kannHoeren() && nachgesprochen) hoeren($('#stext'), $('[data-a=smik]'), sok); }
}
let nachgesprochen = false;   /* beim Einkaufen geht es nach dem Laden mit den Sachen weiter, solange gesprochen wurde */
TUN.sprechen = (e) => { nachgesprochen = true; sprechFenster({ laden: e?.dataset.laden, fuer: S.ansicht }); };
TUN.festhalten = () => { nachgesprochen = true; sprechFenster(); };
TUN.smik = (e) => { nachgesprochen = true; hoeren($('#stext'), e, sok); };
TUN.sok = () => { nachgesprochen = !!sitzung?.laeuft(); sok(); };
/* Kamera: allgemein wird es ein Zettel mit Foto; im Einkauf wird gelesen, was auf dem fotografierten Zettel steht. */
TUN.sfoto = () => { hoerAuf(); if (art === 'einkauf') $('#zettelfoto').click(); else TUN.notizfoto?.($('#stext').value.trim()); };
$('#zettelfoto').addEventListener('change', async (ev) => { const d = ev.target.files[0]; ev.target.value = ''; const f = $('#stext'), e = $('#serg'); if (!d || !f) return; e.textContent = 'Der Zettel wird gelesen … Beim ersten Mal dauert es etwas länger.';
  try { const t = await fotoText(d); if (!f.isConnected) return; if (!t) { e.textContent = 'Darauf konnte ich nichts lesen.'; return; } f.value = [f.value.trim(), ...t.split('\n').map((z) => z.trim()).filter(Boolean)].filter(Boolean).join(', '); e.textContent = 'Stimmt das? Dann auf den Haken tippen.'; f.focus({ preventScroll: true }); } catch (x) { console.warn(x); e.textContent = 'Dieses Bild konnte ich nicht lesen.'; } });
/** Was auf einem Foto steht, gelesen auf dem Gerät. */
export async function fotoText(blob) { const M = await import('./scan.mjs'); return (await M.textLesen(await M.lesen(blob))).replace(/^[\s•·*–—-]+/gm, '').trim(); }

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
  const s = e.dataset.weg; if (laedt || (s !== 'browser' && !brauchtInternet('Die Spracherkennung zu laden'))) return;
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

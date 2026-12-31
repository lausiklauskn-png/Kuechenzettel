/* Bon fotografieren: gerade ziehen, lesen, zählen, Einkaufszettel abhaken. Gelesen und verglichen wird mit dem Haushaltsbuch der Privaten Akte (kern/haushalt).
 * Nichts wird gebucht, bevor der Mensch „Speichern“ tippt; was unsicher ist, steht als Frage da. */
import { $, $$, esc, ic, iso, neueId, zu, toast, fenster } from './basis.mjs';
import { Z, S, TUN, NACH, buehne, merke } from './lage.mjs';
import { eintragen, euro } from './geld.mjs';
import { fotoFenster, bildAblegen } from './blatt.mjs';
import { dateienBenutzt } from './notizen.mjs';
import { bonAuswerten } from '../kern/haushalt/bon.mjs';
import { artikelLesen } from '../kern/haushalt/artikel.mjs';
import { listeAbgleichen, zeilenAus, lernSchluessel } from '../kern/haushalt/liste.mjs';
(NACH.geldKnoepfe ||= []).push(() => `<button type="button" class="pmb" data-a="bon">${ic('kamera')}Bon fotografieren</button>`);
TUN.bon = () => $('#bonfoto').click();
$('#bonfoto').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const M = await import('./scan.mjs'); fotoFenster(await M.lesen(f), { wort: 'Bon lesen', auf: (c) => lesen(c) }, { filter: 'dokument' }); } catch (x) { console.warn(x); toast('Dieses Foto ließ sich nicht öffnen.'); } });
async function lesen(c) {
  fenster('Bon', '<p class="leer" role="status">Der Bon wird gelesen … Beim ersten Mal dauert es etwas länger.</p>', { fokus: false }); const da = $('.fenster');
  let text = ''; try { text = await (await import('./scan.mjs')).textLesen(c); } catch (x) { console.warn(x); toast('Der Bon ließ sich nicht lesen. Trag ihn bitte von Hand ein.'); } if (!da.isConnected) return; bonAuf(text, c);
}
/** Vom gelesenen Text zum ausgefüllten Formular. */
export function bonAuf(text, c) {
  const h = iso(new Date()), b = bonAuswerten(text, h), artikel = artikelLesen(text, b.cent).filter((a) => a.n), am = b.tag || h, id = neueId(); Z.geld.liste ||= {};
  const zeilen = zeilenAus(Z.einkauf, () => 0).filter((z) => !z.ab), { haken, fragen } = artikel.length ? listeAbgleichen([{ id, am, bis: Date.now(), alt: [], artikel }], zeilen, Z.geld.liste, {}) : { haken: [], fragen: [] };
  const oben = !b.cent ? '<p class="klein">Eine Endsumme habe ich nicht gefunden. Bitte trag den Betrag ein.</p>' : b.summeSicher ? '' : '<p class="klein">Bitte schau, ob der Betrag stimmt. Ganz sicher bin ich nicht.</p>';
  const unten = `${haken.length || fragen.length ? `<fieldset class="bonhaken"><legend>Auf dem Einkaufszettel abhaken</legend>${haken.map((x) => `<label><input type="checkbox" class="haken" data-bon="${esc(x.schluessel)}" checked> ${esc(x.name)}</label>`).join('')}${fragen.map((x) => `<label><input type="checkbox" class="haken" data-bon="${esc(x.schluessel)}" data-frage="${esc(x.artikel)}" data-name="${esc(x.name)}" ${x.an ? 'checked' : ''}> ${esc(x.name)} <small>(auf dem Bon: ${esc(x.artikel)}${x.knapp ? `, nur ${esc(x.knapp)}` : ''})</small></label>`).join('')}</fieldset>` : ''}${artikel.length ? `<details class="bonartikel"><summary>${artikel.length} Artikel gelesen</summary>${artikel.map((a) => `<div class="pmz"><span>${a.a > 1 ? a.a + ' × ' : ''}${esc(a.n)}</span><b>${euro(a.c)}</b></div>`).join('')}</details>` : ''}`;
  eintragen({ titel: b.laden, cent: b.cent ? (b.rueckgabe ? Math.abs(b.cent) : -Math.abs(b.cent)) : 0, am }, { oben, unten, nach(x, f) {
    const l = $$('[data-bon]', f); let n = 0; const h2 = { ...Z.einkauf.haken }; for (const k of l) { if (k.checked) { h2[k.dataset.bon] = 1; n++; } if (k.dataset.frage) Z.geld.liste[lernSchluessel(k.dataset.frage, { name: k.dataset.name })] = k.checked ? 'ja' : 'nein'; } if (n) { Z.einkauf = { ...Z.einkauf, haken: h2 }; merke('einkauf'); }
    x.artikel = artikel; merke('geld'); if (c) bildAblegen(c).then((d) => { x.bon = d.bild; x.geaendert = Date.now(); merke('geld'); }); return n ? `${n} vom Einkaufszettel abgehakt.` : ''; } });
}
dateienBenutzt.push(() => Z.geld.buchungen.filter((b) => !b.weg || b.weg > Date.now() - 30 * 864e5).map((b) => b.bon));
export { S, zu, buehne };

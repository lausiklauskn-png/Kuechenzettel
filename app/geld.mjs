/* Portemonnaie. Gerechnet wird mit dem Haushaltsbuch der Privaten Akte (kern/haushalt/…): Fächer, Monatsblick, Regelmäßiges. Cent mit Vorzeichen: + rein, − raus.
 * Z.geld = { buchungen: [{ id, wo, am, cent, titel, fach?, regel?, bon?, geaendert, weg? }], regeln, weg: [„Kennung:JJJJ-MM“], gelernt: { laden: fach } } */
import { $, esc, ic, iso, neueId, fenster, zu, toast } from './basis.mjs';
import { LEISTE, Z, S, WERKZEUGE, ANSICHT, TUN, FORMULAR, KACHELN, DEUTER, NACH, buehne, merke } from './lage.mjs';
import { FAECHER_START, SONSTIGES, fachZiel, monatVon, monatPlus, erzeugen, erwartet, jeMonat, monatsBlick, regelAb } from '../kern/haushalt/rechnen.mjs';
import { fachFuer, ladenSchluessel } from '../kern/haushalt/regeln.mjs';
import { geldSatz, centAus } from './geld-satz.mjs';
import { saetzeFuer } from './sprechen.mjs';
import { WEITERE, jeKennung } from './sicherung.mjs';
WERKZEUGE.geld = { zeichen: 'geld', name: 'Portemonnaie', farben: ['#f0b93a', '#b77a0c'], ton: ['#f7e3a0', '#fbeec4', '#fdf5dc', '#5a4310', '#916612', '#f5efdc'] };
Z.geld = { buchungen: [], regeln: [], weg: [], gelernt: {} };
/** Fächer: die der Privaten Akte, sobald das Portemonnaie mit ihr verbunden ist, sonst die zehn vom Anfang. */
const faecher = () => (Z.geld.faecher?.length ? Z.geld.faecher : FAECHER_START), ort = (wo) => (wo && wo !== 'bar' ? Z.geld.orte?.[wo] || 'Konto' : '');
export const euro = (c) => (c / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const heute = () => iso(new Date()), fachVon = (b) => b.fach || fachFuer(b.titel, Z.geld.gelernt), fachName = (id) => { const l = faecher(); return l.find((f) => f.id === fachZiel(l, id))?.name || 'Sonstiges'; };
const echte = () => Z.geld.buchungen.filter((b) => !b.weg), regeln = () => Z.geld.regeln.filter((r) => !r.weg);
export const alle = () => [...echte(), ...erzeugen(regeln(), echte(), new Set(Z.geld.weg), heute())].sort((a, b) => b.am.localeCompare(a.am) || String(b.angelegt).localeCompare(String(a.angelegt)));
const monat = () => S.geldMonat || (S.geldMonat = monatVon(heute())), monatName = (m) => new Date(m + '-15T12:00').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
const tagKurz = (t) => `${+t.slice(8)}.${+t.slice(5, 7)}.`, TAKT = [[1, 'monatlich'], [3, 'alle drei Monate'], [6, 'halbjährlich'], [12, 'jährlich']];
/** Eine Buchung eintragen. */
export function buchen(b) { const jetzt = Date.now(), x = { id: neueId(), wo: 'bar', am: heute(), titel: '', gegen: '', stand: '', angelegt: new Date().toISOString(), geaendert: jetzt, ...b }; Z.geld.buchungen.unshift(x); merke('geld'); return x; }
const zurueck = (x) => { x.weg = x.geaendert = Date.now(); merke('geld'); buehne.zeig(); };

LEISTE.geld = () => [[{ a: 'eintragen', i: 'plus', t: 'Eintragen' }, { a: 'bon', i: 'kamera', t: 'Bon fotografieren' }, { a: 'sprechen', i: 'mikro', t: 'Sprechen' }], [{ a: 'regelneu', i: 'zurueck', t: 'Regelmäßig eintragen' }]];
ANSICHT.geld = () => {
  const m = monat(), l = alle(), b = monatsBlick(l, faecher(), m, fachVon), im = l.filter((x) => monatVon(x.am) === m), sicht = S.geldSicht || 'Übersicht', f = Object.entries(b.faecher).filter(([, x]) => x.cent > 0).sort((x, y) => y[1].cent - x[1].cent), hoch = Math.max(1, ...f.map(([, x]) => x.cent)), noch = erwartet(regeln(), echte(), new Set(Z.geld.weg), heute(), m);
  const inhalt = sicht === 'Übersicht' ? (f.map(([id, x]) => `<button type="button" class="pmz" data-a="geldfach" data-k="${id}"><span>${esc(fachName(id))}</span><b>${euro(x.cent)}</b><i><u style="width:${(x.cent / hoch) * 100}%"></u></i></button>`).join('') || '<p class="leer">In diesem Monat ist noch nichts ausgegeben.</p>')
    : sicht === 'Buchungen' ? (S.geldFach ? `<div class="chips"><button type="button" class="chip" aria-pressed="true" data-a="geldfach" data-k="">${esc(fachName(S.geldFach))} ✕</button></div>` : '') + (im.filter((x) => !S.geldFach || (x.cent < 0 && !x.umbuchung && fachZiel(faecher(), fachVon(x)) === S.geldFach)).map((x) => `<button type="button" class="pmz" data-a="${x.erzeugt ? 'regelauf' : 'geldauf'}" data-id="${esc(x.erzeugt ? x.regel.split(':')[0] : x.id)}"><span>${esc(x.titel)}<br><small>${tagKurz(x.am)} · ${x.umbuchung ? 'Umbuchung' : x.cent < 0 ? esc(fachName(fachVon(x))) : 'Einnahme'}${ort(x.wo) ? ` · ${esc(ort(x.wo))}` : ''}${x.erzeugt ? ' · regelmäßig' : ''}</small></span><b class="${x.cent > 0 ? 'plus' : ''}">${x.cent > 0 ? '+' : ''}${euro(x.cent)}</b></button>`).join('') || '<p class="leer">Keine Buchung in diesem Monat.</p>')
    : regeln().map((r) => `<button type="button" class="pmz" data-a="regelauf" data-id="${r.id}"><span>${esc(r.name)}<br><small>${TAKT.find(([t]) => t === r.takt)?.[1]}, am ${r.tag}.${r.takt > 1 ? ` · im Monat ${euro(Math.abs(jeMonat(r)))}` : ''}</small></span><b class="${r.cent > 0 ? 'plus' : ''}">${r.cent > 0 ? '+' : ''}${euro(r.cent)}</b></button>`).join('') + `<div class="reihe"><button type="button" class="knopf hell" data-a="regelneu">${ic('plus')}Miete, Gehalt, Vertrag …</button></div>`;
  return `<div class="wkopf"><h1>Portemonnaie</h1><span class="monate"><button type="button" class="rund k" data-a="geldmonat" data-n="-1" aria-label="Monat zurück">${ic('links')}</button><b>${monatName(m)}</b><button type="button" class="rund k" data-a="geldmonat" data-n="1" aria-label="Monat weiter" ${m >= monatVon(heute()) ? 'disabled' : ''}>${ic('weiter')}</button></span></div>
  <div class="karte pmk"><span><small>Eingenommen</small><b>${euro(b.ein)}</b></span><span><small>Ausgegeben</small><b>${euro(b.aus)}</b></span><span><small>Übrig</small><b>${euro(b.uebrig)}</b></span></div>
  <div class="reihe">${(NACH.geldKnoepfe || []).map((x) => x()).join('')}<button type="button" class="pmb" data-a="eintragen">${ic('plus')}Eintragen</button><button type="button" class="pmb eng" data-a="sprechen" aria-label="Sprechen">${ic('mikro')}</button></div>
  <div class="chips mitte">${['Übersicht', 'Buchungen', 'Regelmäßig'].map((k) => `<button type="button" class="chip" data-a="geldsicht" data-k="${k}" aria-pressed="${sicht === k}">${k}</button>`).join('')}</div><div class="karte">${inhalt}</div>${noch.length && sicht !== 'Regelmäßig' ? `<p class="klein">Kommt noch: ${noch.map((x) => `${esc(x.name)} ${euro(x.cent)} am ${tagKurz(x.am)}`).join(', ')}</p>` : ''}`;
};
TUN.geldsicht = (e) => { S.geldSicht = e.dataset.k; S.geldFach = ''; buehne.zeig(); };
TUN.geldfach = (e) => { S.geldFach = e.dataset.k; S.geldSicht = 'Buchungen'; buehne.zeig(); };
TUN.geldmonat = (e) => { S.geldMonat = monatPlus(monat(), +e.dataset.n); buehne.zeig(); };

/* ---------- Eintragen ---------- */
const richtung = (cent) => `<div class="chips arten"><label class="chip"><input type="radio" name="a" value="-1" ${cent > 0 ? '' : 'checked'}> Ausgabe</label><label class="chip"><input type="radio" name="a" value="1" ${cent > 0 ? 'checked' : ''}> Einnahme</label></div>`;
const zahl = (c) => (c ? (Math.abs(c) / 100).toFixed(2).replace('.', ',') : '');
const fachWahl = (an) => `<label>Wofür <select class="feld" name="fach"><option value="">von selbst</option>${faecher().filter((f) => !f.ziel).map((f) => `<option value="${f.id}" ${f.id === an ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select></label>`;
let danach = null;
/** mehr: { oben, unten (HTML), nach(buchung, formular) } – für den Bon. */
export function eintragen(x = {}, mehr = {}) { fenster(x.id ? 'Buchung' : 'Eintragen', `${mehr.oben || ''}<form data-form="geld" data-id="${esc(x.id || '')}">${richtung(x.cent)}<div class="zweier"><input class="feld" name="t" placeholder="Wo oder was?" aria-label="Wo oder was" value="${esc(x.titel || '')}" autocomplete="off"><input class="feld" name="c" inputmode="decimal" placeholder="Betrag, z. B. 12,50" aria-label="Betrag" value="${zahl(x.cent)}"></div><div class="nwann"><label>Tag <input class="feld" type="date" name="am" value="${x.am || heute()}" required></label>${fachWahl(x.fach)}</div>${mehr.unten || ''}${x.bonFern && !x.bon ? '<p class="klein">Der Bon dazu liegt in der Privaten Akte.</p>' : ''}${x.bon ? `<div class="nbilder"><span><img data-bild="${esc(x.bon)}" alt="Bon"></span></div>` : ''}<div class="reihe"><button class="knopf">Speichern</button>${x.id ? '<button type="button" class="knopf rot rechts" data-a="geldweg">Löschen</button>' : ''}</div></form>`, { zu: () => { danach = null; } }); danach = mehr.nach || null; NACH.bilder($('.fenster')); }
TUN.eintragen = () => eintragen({ am: monat() === monatVon(heute()) ? heute() : monat() + '-01' });
TUN.geldauf = (e) => { const x = Z.geld.buchungen.find((y) => y.id === e.dataset.id); if (x.umbuchung) return toast('Umbuchungen zwischen Konto und Bargeld änderst du in der Privaten Akte.'); eintragen(x); };
const cent = (f) => { const c = centAus(f.c.value); if (!c || c < 0) { f.c.focus(); toast('Trag einen Betrag ein, zum Beispiel 12,50.'); return 0; } return f.a.value === '1' ? c : -c; };
FORMULAR.geld = (f) => {
  const c = cent(f); if (!c) return; const d = { cent: c, titel: f.t.value.trim() || (c > 0 ? 'Einnahme' : 'Ausgabe'), am: f.am.value, fach: f.fach.value || undefined }, alt = f.dataset.id && Z.geld.buchungen.find((x) => x.id === f.dataset.id);
  const k = ladenSchluessel(d.titel); if (d.fach && k && c < 0 && d.fach !== fachFuer(d.titel, Z.geld.gelernt)) Z.geld.gelernt[k] = d.fach;   /* einmal von Hand gesagt, gilt es für denselben Laden wieder */
  const nach = danach; let neu = alt; if (alt) { Object.assign(alt, d, { geaendert: Date.now() }); merke('geld'); } else neu = buchen(d); const wort = nach?.(neu, f) || ''; S.geldMonat = monatVon(d.am); zu(); buehne.zeig(); toast(`${c > 0 ? 'Eingenommen' : 'Ausgegeben'}: ${euro(Math.abs(c))} · ${d.titel}${wort ? `. ${wort}` : ''}`);
};
TUN.geldweg = () => { const x = Z.geld.buchungen.find((y) => y.id === $('[data-form=geld]').dataset.id); zu(); zurueck(x); toast('Buchung gelöscht.', 'Rückgängig', () => { delete x.weg; x.geaendert = Date.now(); merke('geld'); buehne.zeig(); }); };
/* ---------- Regelmäßig ---------- */
function regel(r = {}) { fenster(r.id ? 'Regelmäßig' : 'Regelmäßig eintragen', `<form data-form="regel" data-id="${esc(r.id || '')}">${richtung(r.cent)}<div class="zweier"><input class="feld" name="t" placeholder="z. B. Miete" aria-label="Name" value="${esc(r.name || '')}"><input class="feld" name="c" inputmode="decimal" placeholder="Betrag" aria-label="Betrag" value="${zahl(r.cent)}"></div><div class="nwann"><label>Wie oft <select class="feld" name="takt">${TAKT.map(([n, t]) => `<option value="${n}" ${n === (r.takt || 1) ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>Zuerst am <input class="feld" type="date" name="ab" value="${r.beginn || r.ab || heute()}" required></label>${fachWahl(r.fach)}</div><div class="reihe"><button class="knopf">Speichern</button>${r.id ? '<button type="button" class="knopf rot rechts" data-a="regelweg">Beenden</button>' : ''}</div></form>`); }
TUN.regelneu = () => regel(); TUN.regelauf = (e) => regel(Z.geld.regeln.find((r) => r.id === e.dataset.id));
/** Was vorher galt, bleibt gebucht: die alte Regel wird bis heute zu echten Buchungen, dann gilt die neue. */
function festschreiben(r) { for (const b of erzeugen([r], echte(), new Set(Z.geld.weg), heute())) Z.geld.buchungen.push({ ...b, id: neueId(), stand: '', erzeugt: undefined, geaendert: Date.now() }); }
FORMULAR.regel = (f) => {
  const c = cent(f); if (!c) return; if (!f.t.value.trim()) return f.t.focus(); const ab = f.ab.value, alt = f.dataset.id && Z.geld.regeln.find((r) => r.id === f.dataset.id), d = { name: f.t.value.trim(), cent: c, takt: +f.takt.value, tag: +ab.slice(8), ...(+f.takt.value > 1 ? { monat: +ab.slice(5, 7) } : { monat: undefined }), wo: alt?.wo || 'bar', fach: f.fach.value || (c < 0 ? fachFuer(f.t.value, Z.geld.gelernt) : undefined), beginn: ab, geaendert: Date.now() };
  const vortag = iso(new Date(+ab.slice(0, 4), +ab.slice(5, 7) - 1, +ab.slice(8) - 1));   /* der Rechenteil zählt NACH `ab` */
  if (alt) { const neuerAnfang = ab !== (alt.beginn || alt.ab), gilt = neuerAnfang ? vortag : regelAb(alt, echte(), Z.geld.weg, heute()); festschreiben(alt); Object.assign(alt, d, { ab: neuerAnfang && gilt < heute() ? regelAb(alt, echte(), Z.geld.weg, heute()) : gilt }); } else Z.geld.regeln.push({ id: neueId(), ...d, ab: vortag });
  merke('geld'); zu(); S.geldSicht = 'Regelmäßig'; buehne.zeig();
};
TUN.regelweg = () => { const r = Z.geld.regeln.find((x) => x.id === $('[data-form=regel]').dataset.id); festschreiben(r); r.weg = r.geaendert = Date.now(); merke('geld'); zu(); buehne.zeig(); toast(`${r.name} endet. Was gebucht ist, bleibt.`); };

/* ---------- Sprache, Start, Sicherung ---------- */
saetzeFuer('geld', ['12,50 Euro in der Drogerie ausgegeben', 'Gestern 30 Euro getankt', '200 Euro eingenommen für Fahrrad'], '12,50 Euro beim Bäcker ausgegeben');
DEUTER.push((t, ansicht) => { if (!/(?:\d|\p{L})\s*(?:€|euro|cent)(?!\p{L})/iu.test(t) || (ansicht !== 'geld' && (ansicht === 'einkauf' || !/ausgegeben|bezahlt|gezahlt|gekostet|kostet|eingenommen|bekommen|erhalten|verdient|getankt|portemonnaie/iu.test(t) || /^\s*(?:erinner|(?:neuer\s+)?termin(?:\s|:)|notiz(?:\s|:)|tagebuch|einkauf)/i.test(t)))) return ''; const d = geldSatz(t.replace(/^\s*(?:ins\s+)?portemonnaie\s*[:,]?\s*/i, '')); if (!d) return ''; const x = buchen(d); S.ansicht = 'geld'; S.geldMonat = monatVon(d.am); return `${d.cent > 0 ? 'Eingenommen' : 'Ausgegeben'}: ${euro(Math.abs(d.cent))} · ${d.titel}${d.cent < 0 ? ` (${fachName(fachVon(x))})` : ''}`; });
KACHELN.push(() => { const b = monatsBlick(alle(), faecher(), monatVon(heute()), fachVon); return { ziel: 'geld', titel: 'Portemonnaie', unter: 'übrig in diesem Monat', zahl: euro(b.uebrig) }; });
WEITERE.geld = { zusammen: (h, d) => ({ ...h, buchungen: jeKennung(h.buchungen, d?.buchungen), regeln: jeKennung(h.regeln, d?.regeln), weg: [...new Set([...h.weg, ...(d?.weg || [])])], gelernt: { ...(d?.gelernt || {}), ...h.gelernt } }) };
export { SONSTIGES, fachVon, fachName };

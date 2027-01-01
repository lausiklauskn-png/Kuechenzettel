/* Einkaufszettel. Gerechnet wird mit dem Küchen-Kern aus Mein Rezeptbuch (kern/modell/…, byte-gleich): Mengen und Maße, Läden, Abteilungen, Satzlogik.
 * Z.einkauf hat denselben Aufbau wie dort: laeden, zuLaden, zuGruppe, reihen, haken, eigene [{ id, text, preis }], posten [{ uid, portionen, kurz }], mengen, raus, abtMerk. */
import { $, esc, ic, neueId, fenster, zu, toast, frage, wann } from './basis.mjs';
import { deute } from './deuten.mjs';
import { ablegen } from './notizen.mjs';
import { erwarte } from './folge.mjs';
import { Z, S, WERKZEUGE, ANSICHT, TUN, FORMULAR, KACHELN, NACH, LEISTE, buehne, merke } from './lage.mjs';
import { warengruppe, einkaufsliste, ladenListe, mengenVonHand, ohneRaus, postenWeg, zuordnungAufraeumen, zahlAus } from '../kern/modell/einkauf.mjs';
import { einkaufBefehl, zeileFinden } from '../kern/modell/einkauf-sprache.mjs';
import { teilen, zeigen, kurz, aendern, einheitTeilen, einheitWort, mengeTeilen, mengeSetzen, unterschied, zahlLesen } from '../kern/modell/einkauf-teile.mjs';
import { aufteilen, zeilenInLaden, ladenNeu, ladenUmbenennen, ladenLoeschen, ladenVon } from '../kern/modell/laeden.mjs';
import { mitAbteilung, abteilungen, zuordnen, abteilungAuf, abteilungInLaden } from '../kern/modell/abteilungen.mjs';

WERKZEUGE.einkauf = { zeichen: 'korb', name: 'Einkauf', farben: ['#2bb673', '#107c41'], ton: ['#aee2cc', '#cdeede', '#e4f3d6', '#0f4a43', '#087f7a', '#e4f1eb'] };
export const setze = (e) => { Z.einkauf = e; merke('einkauf'); };
const gerechnet = () => einkaufsliste((Z.einkauf.posten || []).filter((p) => p.kurz).map((p) => ({ rezept: p.kurz, portionen: p.portionen })));
const roh = () => { const E = Z.einkauf; return [...mengenVonHand(E, ohneRaus(E, gerechnet())), ...(E.eigene || []).map((x) => ({ schluessel: 'eig:' + x.id, name: x.text, preis: x.preis, eigen: true }))]; };
export const zeilen = () => mitAbteilung(Z.einkauf, roh());
export const offene = () => zeilen().filter((x) => !Z.einkauf.haken[x.schluessel]);
const laden = () => { const l = ladenListe(Z.einkauf); return l.includes(S.laden) ? S.laden : (S.laden = l[0]); };
export const heisst = (g) => g.name || g.de || g.id;
/** Etwas auf den Zettel. Steht dieselbe Sache dort schon offen, wird die Menge nicht heimlich verändert: sie steht zweimal da. */
export function dazu(text, l = laden(), extra = {}) { const id = neueId(), k = 'eig:' + id; let E = { ...Z.einkauf, eigene: [...(Z.einkauf.eigene || []), { id, text, ...(extra.preis ? { preis: extra.preis } : {}) }] }; E = zeilenInLaden(E, [k], l); if (extra.gruppe) E = zuordnen(E, { schluessel: k, name: text, eigen: true }, extra.gruppe); setze(E); return k; }
const raeumen = (E) => { const g = einkaufsliste((E.posten || []).filter((p) => p.kurz).map((p) => ({ rezept: p.kurz, portionen: p.portionen }))).map((x) => x.schluessel), da = new Set([...g, ...(E.eigene || []).map((x) => 'eig:' + x.id)]); const n = zuordnungAufraeumen(E, da, g); return { ...n, haken: Object.fromEntries(Object.entries(n.haken || {}).filter(([k]) => da.has(k))) }; };

/* ---------- Zeichnen ---------- */
const EINHEITEN = ['g', 'kg', 'ml', 'l', 'Stück|Stück', 'Packung|Packungen', 'Dose|Dosen', 'Glas|Gläser', 'Flasche|Flaschen', 'Becher|Becher', 'Beutel|Beutel', 'Bund|Bund'];   /* wie im Rezeptbuch */
const paarZu = (e) => (e && EINHEITEN.find((x) => x.split('|').some((y) => kurz(y).toLowerCase() === kurz(e).toLowerCase()))) || e;
let offen = null;   /* { k, von } – die Zeile, die gerade geändert wird */
const sicht = (x) => (x.eigen ? zeigen(x.name) : { menge: x.menge, name: x.name });
function formular(x, abts, gid) {
  const t = x.eigen ? teilen(x.name) : mengeTeilen(x.menge), eh = x.eigen ? einheitTeilen(t.name) : { einheit: t.einheit, name: x.name }, w = paarZu(eh.einheit), alle = ['', ...(w && !EINHEITEN.includes(w) ? [w] : []), ...EINHEITEN];
  return `<form class="ekform" data-form="ekaendern"><input class="feld ekzahl" name="zahl" inputmode="text" value="${esc(t.zahl)}" placeholder="Zahl" aria-label="Zahl"><select class="feld" name="einheit" aria-label="Einheit">${alle.map((e) => `<option value="${esc(e)}" ${e === w ? 'selected' : ''}>${e ? esc(kurz(einheitWort(e, t.zahl || '1'))) : '–'}</option>`).join('')}</select>${x.eigen ? `<input class="feld name" name="name" value="${esc(eh.name)}" aria-label="Was">` : `<b class="name">${esc(x.name)}</b>`}<select class="feld abt" name="abt" aria-label="Abteilung">${abts.map((g) => `<option value="${esc(g.id)}" ${g.id === gid ? 'selected' : ''}>${esc(heisst(g))}</option>`).join('')}</select><button class="nk ok" aria-label="Übernehmen">${ic('haken')}</button></form>`;
}
function zeile(x, abts) {
  const E = Z.einkauf, ok = !!E.haken[x.schluessel], v = sicht(x); if (offen?.k === x.schluessel) return `<div class="ez">${formular(x, abts, x.gruppe)}</div>`;
  return `<div class="ez ${ok ? 'ok' : ''}" data-zeile="${esc(x.schluessel)}"><label><input type="checkbox" data-ek="${esc(x.schluessel)}" ${ok ? 'checked' : ''}><span class="was">${esc(v.name)}${x.preis ? ` <small>${esc(String(x.preis))}</small>` : ''}</span><b>${esc(kurz(v.menge))}</b></label><button type="button" data-a="ekstift" data-k="${esc(x.schluessel)}" aria-label="${esc(v.name)} ändern">${ic('stift')}</button><button type="button" data-a="ekweg" data-k="${esc(x.schluessel)}" aria-label="${esc(v.name)} entfernen">${ic('zu')}</button></div>`;
}
LEISTE.einkauf = () => [[{ a: 'sprechen', i: 'mikro', t: 'Sprechen' }, { a: 'ladenneu', i: 'laden', t: 'Neuer Laden' }, ...(NACH.einkaufKnoepfe || []).map((f) => f())], [Object.keys(Z.einkauf.haken).some((k) => Z.einkauf.haken[k]) && { a: 'ekraeumen', i: 'hakenweg', t: 'Abgehaktes weg' }]];
ANSICHT.einkauf = () => {
  const E = Z.einkauf, z = zeilen(), abts = abteilungen(E, z), an = laden(), n = z.filter((x) => !E.haken[x.schluessel]).length, ab = z.length - n;
  return `<div class="wkopf"><h1>Einkaufszettel<small>${n} offen</small></h1><button type="button" class="knopf" data-a="sprechen">${ic('mikro')}Sprechen</button></div>${(NACH.einkaufOben || []).map((f) => f()).join('')}
  <div class="laeden">${aufteilen(E, z, abts).map(({ laden: l, gruppen }) => { const p = gruppen.flatMap((g) => g.zeilen), ok = p.filter((x) => E.haken[x.schluessel]).length;
    return `<section class="laden ${l === an ? 'aktiv' : ''}" data-laden="${esc(l)}"><div class="lkopf"><h3>${ic('laden')}<button type="button" data-a="ladenwahl" data-laden="${esc(l)}">${esc(l)}</button></h3><small>${ok}/${p.length}</small>${NACH.ladenKopf?.(l) || ''}<button type="button" class="suchknopf" data-a="ladenmehr" data-laden="${esc(l)}" aria-label="${esc(l)} ändern">${ic('mehr')}</button></div><div class="lbalken"><i style="width:${p.length ? (ok / p.length) * 100 : 0}%"></i></div>${gruppen.map((g) => `<div class="egr" data-gruppe="${esc(g.gid)}"><h4>${esc(heisst(abts.find((a) => a.id === g.gid) || { id: g.gid }))}</h4>${g.zeilen.map((x) => zeile(x, abts)).join('')}</div>`).join('')}<form class="edazu" data-form="ekneu" data-laden="${esc(l)}">${ic('plus')}<input name="t" placeholder="Noch etwas, z. B. 3 Küchenrollen" aria-label="Für ${esc(l)} notieren" autocomplete="off" enterkeyhint="done"><button type="button" class="suchknopf" data-a="sprechen" data-laden="${esc(l)}" aria-label="Für ${esc(l)} sprechen">${ic('mikro')}</button></form></section>`; }).join('')}</div>`;
};
/* ---------- Bedienen ---------- */
document.addEventListener('change', (e) => { const k = e.target.dataset.ek; if (!k) return; const h = { ...Z.einkauf.haken }; if (e.target.checked) h[k] = 1; else delete h[k]; setze({ ...Z.einkauf, haken: h }); buehne.zeig(); });
TUN.ladenwahl = (e) => { S.laden = e.dataset.laden; buehne.zeig(); };
TUN.ekstift = (e) => { const k = e.dataset.k, x = zeilen().find((y) => y.schluessel === k); offen = { k, von: x.eigen ? x.name : x.menge }; buehne.zeig(); const f = $('.ekform [name=zahl]'), n = $('.ekform input.name'); (f.value || !n ? f : n).select(); };
TUN.ekweg = (e) => { const x = zeilen().find((y) => y.schluessel === e.dataset.k), vor = Z.einkauf; if (!x) return; setze(postenWeg(vor, x)); buehne.zeig(); toast(`${sicht(x).name} entfernt.`, 'Rückgängig', () => { const jetzt = Z.einkauf; setze(x.eigen ? { ...jetzt, eigene: vor.eigene.filter((y) => jetzt.eigene.some((j) => j.id === y.id) || 'eig:' + y.id === x.schluessel).concat(jetzt.eigene.filter((y) => !vor.eigene.some((v) => v.id === y.id))), haken: { ...jetzt.haken, ...(vor.haken[x.schluessel] ? { [x.schluessel]: 1 } : {}) } } : { ...jetzt, raus: Object.fromEntries(Object.entries(jetzt.raus || {}).filter(([k]) => k !== x.schluessel)) }); buehne.zeig(); }); };
TUN.ekraeumen = () => { const vor = Z.einkauf, h = vor.haken; let E = vor; for (const x of roh()) if (h[x.schluessel]) E = postenWeg(E, x);
  const rest = new Set(einkaufsliste((E.posten || []).filter((p) => p.kurz).map((p) => ({ rezept: p.kurz, portionen: p.portionen }))).map((x) => x.schluessel)); if (![...rest].some((k) => !Object.hasOwn(E.raus || {}, k))) E = { ...E, posten: [], raus: {} };
  setze(raeumen(E)); buehne.zeig(); toast('Abgehaktes ist weg.', 'Rückgängig', () => { setze(vor); buehne.zeig(); }); };
FORMULAR.ekneu = (f) => { const t = f.t.value.trim(), l = f.dataset.laden; if (!t) return; S.laden = l; f.t.value = ''; const a = einkaufSatz(t, l); buehne.zeig(); $(`.edazu[data-laden="${CSS.escape(l)}"] input`)?.focus(); toast(a); };
FORMULAR.ekaendern = (f) => {
  if (!offen) return; const { k, von } = offen, E = Z.einkauf, x = zeilen().find((y) => y.schluessel === k); if (!x) { offen = null; return buehne.zeig(); }
  const zahl = f.zahl.value.trim(), eh = f.einheit.value ? einheitWort(f.einheit.value, zahl || '1') : ''; if (zahlLesen(zahl) === null && !/\+/.test(zahl)) { f.zahl.setAttribute('aria-invalid', 'true'); f.zahl.select(); return toast('Das ist keine Zahl.'); }
  let n = E; const h = { ...E.haken };
  if (x.eigen) { const name = f.name.value.trim(); if (!name) return f.name.focus(); const t = aendern(x.name, von, { zahl: zahl || (eh ? '1' : ''), name: eh ? `${eh} ${name}` : name }); if (t) { if (['mehr', 'anders'].includes(unterschied(x.name, t, zahlAus))) delete h[k]; n = { ...n, haken: h, eigene: n.eigene.map((y) => ('eig:' + y.id === k ? { ...y, text: t } : y)) }; } }
  else { const soll = x.gerechnet ?? x.menge, m = mengeSetzen(soll, x.menge, zahl, eh), mengen = { ...n.mengen }; if (m === null) return f.zahl.select(); if (m === '') delete mengen[k]; else mengen[k] = { m, v: soll }; if ((zahlAus(m || soll) ?? 0) > (zahlAus(x.menge) ?? 0)) delete h[k]; n = { ...n, mengen, haken: h }; }
  const abt = f.abt.value; if (abt !== f.abt.querySelector('[selected]')?.value) n = zuordnen(n, { ...x, name: x.eigen ? n.eigene.find((y) => 'eig:' + y.id === k).text : x.name }, abt);
  offen = null; setze(n); buehne.zeig();
};
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && offen) { offen = null; buehne.zeig(); } });
/* Läden */
TUN.ladenneu = () => fenster('Neuer Laden', `<form data-form="ladenneu"><input class="feld" name="t" placeholder="z. B. Baumarkt" aria-label="Name des Ladens"><div class="reihe"><button class="knopf">Anlegen</button></div></form>`);
FORMULAR.ladenneu = (f) => { const r = ladenNeu(Z.einkauf, f.t.value); if (!r.name) return f.t.focus(); if (r.neu) setze(r.lae); S.laden = r.name; zu(); buehne.zeig(); };
TUN.ladenmehr = (e) => { const l = e.dataset.laden; fenster(l, `<form data-form="ladenname" data-laden="${esc(l)}"><input class="feld" name="t" value="${esc(l)}" aria-label="Name des Ladens"><div class="reihe"><button class="knopf">Umbenennen</button>${NACH.ladenFenster?.(l) || ''}${ladenListe(Z.einkauf).length > 1 ? `<button type="button" class="knopf rot rechts" data-a="ladenweg" data-laden="${esc(l)}">Laden entfernen</button>` : ''}</div></form>`); };
FORMULAR.ladenname = (f) => { const r = ladenUmbenennen(Z.einkauf, f.dataset.laden, f.t.value); if (r.art === 'da') return toast('Diesen Laden gibt es schon.'); if (r.art === 'ok') { setze(r.lae); S.laden = f.t.value.trim(); } zu(); buehne.zeig(); };
TUN.ladenweg = async (e) => { const l = e.dataset.laden, n = zeilen().filter((x) => ladenVon(Z.einkauf, x.schluessel) === l).length; if (n && !await frage(`${l} entfernen`, `Was dort noch steht (${n}), kommt zum ersten Laden.`, 'Entfernen')) return; const r = ladenLoeschen(Z.einkauf, l); if (r.art === 'ok') setze(r.lae); S.laden = ''; zu(); buehne.zeig(); };

/* ---------- Sprechen ---------- */
const klein = (s) => s.toLocaleLowerCase('de');
const ANFANG = /^(?:(?:auf\s+)?(?:mein(?:en)?|neuer|den|der)\s+)?(?:einkaufs?(?:zettel|liste)?)(?=[\s:,]|$)\s*(?:(bei|für|im|in)\s+(?:den\s+|die\s+|das\s+)?)?\s*[:,]?\s*/i, BEI = /^(?:bei|für)\s+(?:den\s+|die\s+|das\s+)?/i;
/* Ein neuer Laden heißt nach dem ersten Wort; zwei Wörter nur, wenn ein Doppelpunkt folgt („Hof Sonne: …“) oder das zweite keine Ware ist („bei Drogerie Shampoo“). */
const ladenName = (t) => { const markt = /^[\p{L}\d&.'-]+\s+[\p{L}-]*(?:markt|laden|center|apotheke|drogerie|bäckerei|metzgerei|gärtnerei)(?![\p{L}])/iu.exec(t); if (markt) return markt[0]; const zwei = /^([\p{L}\d&.'-]+\s+[\p{L}\d&.'-]+)(?=\s*(:|$))/u.exec(t); if (zwei && (zwei[2] || warengruppe(zwei[1].split(/\s+/)[1]) === 'sonstiges')) return zwei[1]; return /^([\p{L}\d&.'-]+)/u.exec(t)?.[1]; };
/** „Einkaufszettel bei Drogerie: Zahnpasta und drei Duschgel“ → Laden (neu, wenn es ihn nicht gibt) und Sachen darunter. */
export function einkaufSatz(satz, l) {
  let ziel = l || laden(), text = satz.trim(), offenGesagt = false; const log = [], m = ANFANG.exec(text); if (m) text = text.slice(m[0].length);
  const nurBei = !m && BEI.exec(text); if (nurBei) text = text.slice(nurBei[0].length);
  if (/^de[mr]\s/.test(text) && (m || nurBei) && !ladenListe(Z.einkauf).some((x) => klein(text).startsWith(klein(x)))) text = text.replace(/^de[mr]\s+/, '');   /* „bei der Drogerie“, aber „bei Der Beck“ */
  const bekannt = ladenListe(Z.einkauf).filter((x) => klein(text).startsWith(klein(x)) && !/^[\p{L}\d]/u.test(text.slice(x.length))).sort((a, b) => b.length - a.length)[0];
  if (bekannt && (m || nurBei || text.length === bekannt.length || /^\s*[:,]/.test(text.slice(bekannt.length)))) { ziel = bekannt; text = text.slice(bekannt.length); offenGesagt = true; }
  else if (m?.[1] || nurBei) { const name = ladenName(text); if (name) { const r = ladenNeu(Z.einkauf, name[0].toLocaleUpperCase('de') + name.slice(1)); if (r.neu) setze(r.lae); ziel = r.name; text = text.slice(name.length); offenGesagt = true; } }
  text = text.replace(/^[\s:,]+/, ''); S.laden = ziel; if (offenGesagt && !text) return `Zettel für ${ziel} ist offen. Sag jetzt, was fehlt.`;
  const neuerLaden = (n) => { if (!n) return ziel; const r = ladenNeu(Z.einkauf, n); if (r.neu) setze(r.lae); return r.name; };
  for (const b of text ? einkaufBefehl(text, { laeden: ladenListe(Z.einkauf), laden: ziel, sprache: 'de', abteilungen: abteilungen(Z.einkauf, zeilen()).map((g) => ({ id: g.id, name: heisst(g) })) }) : []) {
    if (b.art === 'laden') { S.laden = ziel = neuerLaden(b.name); log.push(`Laden „${ziel}“`); continue; }
    if (b.art === 'abteilung') { setze(abteilungAuf(Z.einkauf, neuerLaden(b.laden), b.id || b.name)); log.push(`Abteilung ${b.name}`); continue; }
    if (b.art === 'dazu') { const w = neuerLaden(b.laden); dazu(b.text, w, { preis: b.preis, gruppe: b.gruppe }); log.push(`+ ${b.text} · ${w}`); continue; }
    if (b.art === 'umziehen') { const w = neuerLaden(b.laden); let E = Z.einkauf; for (const v of ladenListe(E)) E = abteilungInLaden(E, zeilen(), v, b.id, w); setze(E); log.push(`${b.text} → ${w}`); continue; }
    const f = zeileFinden(zeilen().map((x) => ({ schluessel: x.schluessel, name: sicht(x).name })), b.text), x = f && zeilen().find((y) => y.schluessel === f.schluessel);
    if (!x) { log.push(`„${b.text}“ steht nicht auf der Liste`); continue; }
    if (b.art === 'ab') { setze({ ...Z.einkauf, haken: { ...Z.einkauf.haken, [x.schluessel]: 1 } }); log.push('✓ ' + f.name); }
    else if (b.art === 'weg') { setze(postenWeg(Z.einkauf, x)); log.push('− ' + f.name); }
    else if (b.laden) { const w = neuerLaden(b.laden); setze(zeilenInLaden(Z.einkauf, [x.schluessel], w)); log.push(`${f.name} → ${w}`); }
    else if (b.gruppe) { setze(zuordnen(Z.einkauf, x, b.gruppe)); log.push(`${f.name} → ${b.gruppe}`); }
  }
  return log.join(', ') || 'Das habe ich nicht verstanden.';
}
/* Ein Laden mitten im Satz: „Bei Hagebaumarkt Holzbretter kaufen für die Laube“, „Shampoo bei der Drogerie holen“, „Drogerie Zahnpasta“ */
const KAUF = /\s*(?<![\p{L}])(?:ein)?(?:zu\s*)?(?:kaufen|holen|besorgen|mitnehmen|mitbringen)(?![\p{L}])/iu, muster = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** → { laden, was } oder null. Ein Laden, den es noch nicht gibt, zählt nur zusammen mit „kaufen“, „holen“ … */
export function ladenIm(text) {
  const t = text.trim().replace(/[.!?]+$/, ''), kauf = KAUF.test(t), ohne = (s) => s.replace(KAUF, ' ').replace(/^(?:ich\s+)?(?:muss|müssen|will|wir)\s+(?:noch\s+)?/i, '').replace(/^\s*(?:noch|bitte|was)\s+/i, '').replace(/\s+/g, ' ').replace(/^[\s,:]+|[\s,:]+$/g, '');
  for (const l of [...ladenListe(Z.einkauf)].sort((a, b) => b.length - a.length)) { const m = new RegExp(`(?<![\\p{L}\\d])(?:(?:bei|beim|für|im|in|zu|zum|zur|von|vom|auf)\\s+(?:den\\s+|dem\\s+|die\\s+|der\\s+|das\\s+)?)?${muster(l)}(?![\\p{L}\\d])\\s*[:,]?`, 'iu').exec(t); if (!m || (!kauf && m.index > 0) || (!kauf && !/^(?:bei|beim|für)\s/i.test(m[0]) && !/:$/.test(m[0]) && /(?<![\p{L}])(?:hat|haben|ist|war|macht|öffnet|schließt|liegt|gibt|anrufen|fragen|fahren|geöffnet|geschlossen)(?![\p{L}])/iu.test(t))) continue; const was = ohne(t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)); return { laden: l, was }; }
  if (!kauf) return null; const m = /(?<![\p{L}])bei(?:m)?\s+(?:der\s+|dem\s+)?/iu.exec(t); if (!m) return null; const r = t.slice(m.index + m[0].length), komma = /^([^,:]{2,40})[,:]/.exec(r), name = (komma && komma[1].split(/\s+/).length < 4 ? komma[1] : ladenName(r) || '').replace(KAUF, '').trim(); if (!name) return null;
  return { laden: name[0].toLocaleUpperCase('de') + name.slice(1), was: ohne(t.slice(0, m.index) + ' ' + r.slice(name.length)) };
}
/** Den Zettel eines Ladens aufschlagen; gibt es ihn noch nicht, wird er angelegt. → sein Name */
export const ladenOeffnen = (l) => { const n = ladenNeu(Z.einkauf, l); if (n.neu) setze(n.lae); return (S.laden = n.name); };
const auf = (l, was) => { const n = ladenOeffnen(l); if (was) return einkaufSatz(was, n); erwarte({ art: 'einkauf', laden: n }); return `Zettel für ${n} ist offen. Was fehlt?`; };
/** Gehört der Satz zum Einkauf? Auf der Seite selbst jeder außer Erinnerung, Termin und Notiz. Sonst, wenn ein Laden fällt; steht ein Tag dabei, erinnert der Kalender zusätzlich. */
export const einkaufDeuter = (t, ansicht) => {
  const eigenes = /^\s*(?:(?:neuer\s+)?termin(?:\s|:)|notiz(?:\s|:)|tagebuch)/i.test(t); if (eigenes) return '';
  const zettel = /^(?:(?:auf\s+)?(?:mein(?:en)?|neuer|den|der)\s+)?einkauf/i.test(t) || (/(?:einkaufs(?:zettel|liste))/i.test(t) && /^(?:setz|schreib|füg|pack)/i.test(t)); if (zettel) { S.ansicht = 'einkauf'; return einkaufSatz(t); }
  const d = deute(t), wer = ladenIm(d ? d.sache || d.t : t);
  if (d && wer?.was) { const a = auf(wer.laden, wer.was); if (d.tag) { const x = ablegen({ art: 'Erinnerung', t: `Einkaufen bei ${S.laden}: ${wer.was}`, tag: d.tag, zeit: d.zeit }); S.ansicht = 'einkauf'; return `${a}. Erinnerung ${wann(x)}`; } S.ansicht = 'einkauf'; return a; }
  if (ansicht === 'einkauf') return d ? '' : wer && KAUF.test(t) ? auf(wer.laden, wer.was) : einkaufSatz(t);
  if (d || !wer) return ''; S.ansicht = 'einkauf'; return auf(wer.laden, wer.was);
};
KACHELN.push(() => { const n = offene().length; return { ziel: 'einkauf', titel: 'Einkauf', unter: n ? 'noch offen' : 'alles da', zahl: n }; });

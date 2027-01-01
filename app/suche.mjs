/* Alles durchsuchen: Notizen, Kalender, Einkauf, Portemonnaie, Notizblätter und gemerkte Rezepte auf einmal. Zuerst zählen die Wörter, sofort beim Tippen;
 * wer das Sprachmodell einmal geladen hat, bekommt dazu, was dem Sinn nach passt (app/bedeutung.mjs). Gelesen wird im Hintergrund, die Lampe an der Lupe zeigt es. */
import { $, esc, ic, fenster, zu, toast, wann, tagText } from './basis.mjs';
import { Z, S, NACH, TUN, GEMERKT, buehne, merke } from './lage.mjs';
import { da as zettelDa, titel, schreiben, artZeichen } from './notizen.mjs';
import { zeilen as einkaufZeilen, heisst } from './einkauf.mjs';
import { abteilungen } from '../kern/modell/abteilungen.mjs';
import { da as blaetterDa, titel as blattTitel } from './blatt.mjs';
import { alle as buchungen, euro, fachVon, fachName } from './geld.mjs';
import { ladenVon } from '../kern/modell/laeden.mjs';
import { zeigen as einkaufText } from '../kern/modell/einkauf-teile.mjs';
import { stamm } from '../kern/modell/einkauf.mjs';
import { hoeren } from './sprechen.mjs';
import { brauchtInternet, MITNEHMEN } from './internet.mjs';
import { famSuche } from './familie-teil.mjs';
import * as B from './bedeutung.mjs';
const REGISTER = { Notizen: 'notiz', Kalender: 'kalender', Einkauf: 'korb', Portemonnaie: 'geld', Notizblätter: 'blatt', Rezepte: 'rezept' };

/* ---------- Was es zu finden gibt ---------- */
/** [{ id, reg, titel, unter, text: für die Bedeutung, wort: was zusätzlich als Wort zählt, zeichen, auf() }] */
export function eintraege() {
  const aus = [], ab = (x) => aus.push(x), monat = (t) => new Date(t + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  for (const n of zettelDa()) ab({ id: 'n:' + n.id, reg: n.tag ? 'Kalender' : 'Notizen', titel: titel(n), unter: [n.art, wann(n)].filter(Boolean).join(' · '), text: n.t, wort: `${n.art} ${n.tag ? monat(n.tag) : ''} ${n.zeit || ''}`, zeichen: artZeichen(n.art), auf: () => schreiben(Z.notizen.find((x) => x.id === n.id)) });
  aus.push(...famSuche());
  const abts = abteilungen(Z.einkauf, einkaufZeilen()), abt = (g) => heisst(abts.find((a) => a.id === g) || { id: 'Einkauf' });
  for (const x of einkaufZeilen()) { const l = ladenVon(Z.einkauf, x.schluessel), v = x.eigen ? einkaufText(x.name) : x; ab({ id: 'e:' + x.schluessel, reg: 'Einkauf', titel: v.name, unter: [v.menge, l, Z.einkauf.haken[x.schluessel] ? 'abgehakt' : 'offen'].filter(Boolean).join(' · '), text: `${v.name}, ${abt(x.gruppe)}`, wort: `${l} Einkaufszettel`, zeichen: 'korb', auf: () => { S.laden = l; buehne.geh('einkauf'); zeigeStelle(`[data-zeile="${CSS.escape(x.schluessel)}"]`); } }); }
  for (const b of buchungen()) if (!b.umbuchung) { const f = b.cent < 0 ? fachName(fachVon(b)) : 'Einnahme'; ab({ id: 'g:' + b.id, reg: 'Portemonnaie', titel: b.titel, unter: `${euro(b.cent)} · ${tagText(b.am)} · ${f}`, text: `${b.titel}, ${f}${b.artikel?.length ? ': ' + b.artikel.map((a) => a.n).join(', ') : ''}`, wort: `${monat(b.am)} ${euro(Math.abs(b.cent))}`, zeichen: 'geld', auf: () => { S.geldMonat = b.am.slice(0, 7); S.geldSicht = 'Buchungen'; S.geldFach = ''; buehne.geh('geld'); if (b.erzeugt) TUN.regelauf({ dataset: { id: b.regel.split(':')[0] } }); else TUN.geldauf({ dataset: { id: b.id } }); } }); }
  for (const b of blaetterDa()) { const t = b.st.map((s) => (s.a === 't' ? s.t : s.text || '')).concat((b.mk || []).map((m) => m.n || '').filter(Boolean)).join('\n').trim(); if (t) ab({ id: 'b:' + b.id, reg: 'Notizblätter', titel: blattTitel(b), unter: t.replace(/\s+/g, ' ').slice(0, 90), text: t, wort: 'Notizblatt', zeichen: 'blatt', auf: () => { S.blatt = b.id; S.stueck = ''; buehne.geh('blatt'); } }); }
  for (const r of Z.gemerkt || []) if (!r.weg) ab({ id: 'r:' + r.id, reg: 'Rezepte', titel: r.name, unter: `${r.ings.length} Zutaten`, text: `Rezept ${r.name}: ${r.ings.map((z) => z.name).join(', ')}`, wort: '', zeichen: 'rezept', auf: () => { buehne.geh('einkauf'); TUN.rezepte(); TUN.rzquelle({ dataset: { k: 'gemerkt' } }); } });
  return aus;
}
const zeigeStelle = (w) => { const e = $(w); if (!e) return; e.scrollIntoView({ block: 'center' }); e.classList.add('gefunden'); setTimeout(() => e.classList.remove('gefunden'), 2500); };

/* ---------- Wörter ---------- */
const falten = (s) => s.toLocaleLowerCase('de').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/\p{M}/gu, '');
const FUELL = new Set('ich du er sie es wir ihr mein meine meinen meiner der die das den dem des ein eine einen einer einem und oder mit bei im in am an auf zu zum zur von vom fuer ist sind war was wo wann wie wer welche welcher welches habe hab hat haben ueber um nach aus noch nicht alle alles suche finde'.split(' '));
export function nachWoertern(frage, l) {
  const alle = falten(frage).match(/[\p{L}\p{N}]+(?:[.,:][\p{N}]+)*/gu) || [], w = alle.filter((x) => !FUELL.has(x)), q = (w.length ? w : alle).map((x) => (/^\p{L}{6,}$/u.test(x) ? stamm(x) : x)); if (!q.length) return { voll: [], teil: [] };
  const r = l.map((e, i) => { const t = falten(e.titel), a = `${t}\n${falten(e.text)}\n${falten(e.wort)} ${falten(e.unter)}`, n = q.filter((x) => a.includes(x)).length; return { e, i, n, p: n * 10 + q.filter((x) => t.includes(x)).length * 3 + (t.startsWith(q[0]) ? 2 : 0) }; }).filter((x) => x.n).sort((x, y) => y.p - x.p || x.i - y.i);
  return { voll: r.filter((x) => x.n === q.length).map((x) => x.e), teil: r.filter((x) => x.n < q.length && x.n * 2 >= q.length).map((x) => x.e) };
}

/* ---------- Bedeutung ---------- */
const bed = { da: null, phase: '', byte: 0, von: 0, bis: 0, fehler: '', zu: '', treffer: [], nein: false, halt: null, nr: 0 }, mb = (n) => Math.round(n / 1e6);
export const bedStand = () => (bed.phase === 'laden' ? `lädt … ${mb(bed.byte)} von ${B.MB} MB` : !bed.da || !an() ? 'aus' : bed.phase === 'lesen' ? `liest ${bed.von + 1} von ${bed.bis}` : bed.fehler ? 'geht gerade nicht' : 'an ✓');
/** Die Lampe im Eingabefeld: grau = aus, blinkt = lädt oder liest, leuchtet = an */
const lampe = () => (bed.phase ? 'laedt' : bed.fehler ? 'fehler' : bed.da && an() ? 'an' : 'aus'), an = () => Z.wahl.sinn !== false;
const lampenWort = () => (bed.phase === 'laden' ? `Das Sprachmodell ${bedStand()}` : bed.phase ? 'Die Suche nach Bedeutung arbeitet' : !bed.da ? `Suche nach Bedeutung: aus. Antippen lädt sie einmal (${B.MB} MB)` : an() ? 'Suche nach Bedeutung: an. Antippen schaltet sie aus' : 'Suche nach Bedeutung: aus. Antippen schaltet sie ein');
function suchLampe() { const k = $('#sinnlampe'); if (!k) return; k.dataset.lampe = lampe(); k.setAttribute('aria-pressed', !!bed.da && an()); k.title = lampenWort(); k.setAttribute('aria-label', k.title); }
const melden = () => { suchLampe(); treffer(); const e = $('#bedort'); if (e) e.innerHTML = bedFenster(); const z = $('.eli[data-o=suche] .eli-s'); if (z) { z.textContent = bedStand(); z.dataset.stand = /✓/.test(bedStand()) ? 'gruen' : ''; } };
TUN.sinn = () => { if (bed.phase === 'laden') return TUN.bedwahl(); if (!bed.da) return TUN.bedja(); Z.wahl.sinn = !an(); merke('wahl'); bed.nr++; bed.phase = ''; bed.zu = ''; bed.treffer = []; melden(); toast(an() ? 'Es wird auch nach Bedeutung gesucht.' : 'Es zählen nur die Wörter.'); if (an()) { if (S.frage) nachBedeutung(S.frage); bald(1500); } };
let uhr = 0; const bald = (ms) => { clearTimeout(uhr); uhr = setTimeout(() => vorrechnen().catch((f) => console.warn(f)), ms); };
/** Beim Start: ist das Modell da, wird im Hintergrund gelesen, was neu ist. */
export async function vorbereiten() { if (bed.da === null) bed.da = await B.istDa(); melden(); if (bed.da) bald(1500); }
GEMERKT.push((b) => { if (bed.da && b !== 'wahl') bald(4000); });
async function vorrechnen() {
  if (!bed.da || !an()) return; if (bed.phase) return bald(5000); const a = await navigator.getBattery?.().catch(() => null); if (a && !a.charging && a.level < 0.2) return bald(600000);
  const l = eintraege(); if ((await B.lesen(l, { rechnen: false })).offen) { bed.phase = 'lesen'; suchLampe(); try { const r = await B.lesen(l, { weiter: () => bed.phase === 'lesen', dabei: (n, v) => { bed.von = n; bed.bis = v; } }); bed.fehler = ''; if (r.offen) bald(3000); } catch (f) { console.warn(f); bed.fehler = 'Das Sprachmodell antwortet gerade nicht.'; } finally { if (bed.phase === 'lesen') bed.phase = ''; melden(); } }
  await B.aufraeumen(eintraege());
}
async function nachBedeutung(frage) {
  if (!bed.da || !an() || bed.phase === 'laden' || !/\p{L}{3}/u.test(frage)) return; const nr = ++bed.nr, gilt = () => nr === bed.nr && S.frage === frage; bed.phase = 'suchen'; melden();
  try { const v = await B.frageVektor(frage), l = eintraege(), setze = (r) => { bed.treffer = B.naechste(v, r.zeilen); bed.zu = frage; }; if (!gilt()) return; const erst = await B.lesen(l, { rechnen: false }); setze(erst); if (erst.offen) { melden(); const r = await B.lesen(l, { weiter: gilt, dabei: (n, b) => { bed.von = n; bed.bis = b; } }); if (gilt()) setze(r); } bed.fehler = ''; }
  catch (f) { console.warn(f); if (gilt()) bed.fehler = 'Das Sprachmodell antwortet gerade nicht. Es zählen die Wörter.'; } finally { if (nr === bed.nr) { bed.phase = ''; melden(); } }
}
TUN.bedja = async () => {
  if (bed.phase === 'laden' || !brauchtInternet('Das Sprachmodell zu laden')) return; const h = (bed.halt = new AbortController()); bed.nr++; bed.phase = 'laden'; bed.fehler = ''; bed.byte = 0; melden(); let zuletzt = 0;
  try { await B.laden((b) => { bed.byte = b; if (Date.now() - zuletzt > 400) { zuletzt = Date.now(); melden(); } }, h.signal); bed.da = true; bed.phase = ''; if (!an()) { delete Z.wahl.sinn; merke('wahl'); } toast('Die Suche nach Bedeutung ist eingerichtet.'); if (S.frage) nachBedeutung(S.frage); else bald(500); }
  catch (f) { bed.phase = ''; if (!h.signal.aborted) { console.warn(f); bed.fehler = f?.name === 'QuotaExceededError' ? 'Auf dem Gerät ist nicht genug Platz.' : f?.pin ? 'Eine geladene Datei war beschädigt. Bitte noch einmal.' : 'Das Laden hat nicht geklappt. Was schon da ist, bleibt liegen.'; } } melden();
};
TUN.bedstopp = () => bed.halt?.abort(); TUN.bednein = () => { bed.nein = true; bed.fehler = ''; melden(); };
TUN.bedweg = async () => { bed.nr++; bed.da = false; bed.phase = bed.fehler = ''; bed.treffer = []; await B.wegwerfen(); melden(); toast('Das Sprachmodell ist weg. Gesucht wird nach Wörtern.'); };
const ladeZeile = () => `<div class="bedzeile" role="status"><span>Lädt im Hintergrund … ${mb(bed.byte)} von ${B.MB} MB</span><progress max="${B.GESAMT}" value="${bed.byte}"></progress><button type="button" class="knopf hell klein" data-a="bedstopp">Abbrechen</button></div>`;
const bedFenster = () => (bed.phase === 'laden' ? ladeZeile() : `<p>Findet auch, was nur dem Sinn nach passt: „Zahnarzt“, wenn du nach „Arzttermin“ suchst. Dafür kommt einmal ein Sprachmodell auf dieses Gerät (${B.MB} MB). Danach geht es ohne Internet, und nichts von deinen Zetteln verlässt das Gerät.</p>${bed.fehler ? `<p class="warn">${esc(bed.fehler)}</p>` : ''}<div class="reihe">${bed.da ? '<button type="button" class="knopf rot" data-a="bedweg">Vom Gerät nehmen</button>' : '<button type="button" class="knopf" data-a="bedja">Laden</button>'}<button type="button" class="knopf hell" data-a="zu">Schließen</button></div>`);
TUN.bedwahl = () => fenster('Suche nach Bedeutung', `<div id="bedort">${bedFenster()}</div>`, { fokus: false });

/* ---------- Seite ---------- */
let gezeigt = new Map(), tippt = 0;
const zeile = (e) => { gezeigt.set(e.id, e); return `<button type="button" class="zeile" data-a="fundauf" data-id="${esc(e.id)}">${ic(e.zeichen)}<span class="mitte"><strong>${esc(e.titel)}</strong><small>${esc(e.reg)} · ${esc(e.unter)}</small></span>${ic('weiter')}</button>`; };
function trefferHtml() {
  gezeigt = new Map(); const f = (S.frage || '').trim(); if (!f) return bed.phase === 'laden' || bed.fehler ? bedZeile() : '';
  const l = eintraege(), je = new Map(l.map((e) => [e.id, e])), { voll, teil } = nachWoertern(f, l), sinn = bed.zu === f ? bed.treffer.map((t) => je.get(t.id)).filter((e) => e && !voll.includes(e)) : [], gleich = new Set(), einmal = (e) => { const k = e.reg + '\n' + e.titel + '\n' + e.text; if (gleich.has(k)) return false; gleich.add(k); return true; };
  const passt = sinn.filter(einmal), rest = teil.filter((e) => !passt.includes(e)), alle = [...voll, ...passt, ...rest], zahl = (r) => alle.filter((e) => e.reg === r).length, r = zahl(S.suchReg) ? S.suchReg : '', nur = (x) => x.filter((e) => !r || e.reg === r);
  const teilen = (t, x, n) => (x.length ? `<div class="abschnitt"><h2>${t}</h2><div class="liste">${x.slice(0, n).map(zeile).join('')}</div>${x.length > n ? `<p class="klein">und ${x.length - n} weitere. Ein Wort mehr grenzt es ein.</p>` : ''}</div>` : '');
  return `${alle.length ? `<div class="chips">${[['', 'Alle', alle.length], ...Object.keys(REGISTER).map((k) => [k, k, zahl(k)])].filter((x) => x[2]).map(([k, t, n]) => `<button type="button" class="chip" data-a="suchreg" data-k="${k}" aria-pressed="${r === k}">${k ? ic(REGISTER[k]) : ''}${t} ${n}</button>`).join('')}</div>` : ''}${teilen('Steht so da', nur(voll), 40)}${teilen('Passt dem Sinn nach', nur(passt), 8)}${teilen('Ein Teil davon steht da', nur(rest), 10)}${alle.length ? '' : `<p class="leer">${bed.phase === 'suchen' ? 'Die Wörter finden nichts. Die Suche nach Bedeutung läuft noch …' : `Zu „${esc(f)}“ habe ich nichts gefunden.`}</p>`}${bedZeile()}`;
}
function bedZeile() {
  if (bed.phase === 'laden') return ladeZeile(); if (bed.phase === 'suchen') return '<div class="bedzeile still" role="status"><span>Sucht auch nach Bedeutung …</span></div>';
  if (bed.fehler) return `<div class="bedzeile" role="status"><span>${esc(bed.fehler)}</span><button type="button" class="knopf hell klein" data-a="${bed.da ? 'bednochmal' : 'bedja'}">Noch einmal</button><button type="button" class="knopf hell klein" data-a="bednein">Schließen</button></div>`;
  return bed.da !== false || bed.nein ? '' : `<div class="bedzeile"><span><b>Auch nach Bedeutung suchen?</b> Dann kommt auch, was nur dem Sinn nach passt. Dafür wird einmal ein Sprachmodell auf dieses Gerät geladen (${B.MB} MB).</span><button type="button" class="knopf klein" data-a="bedja">Ja</button><button type="button" class="knopf hell klein" data-a="bednein">Nein</button></div>`;
}
const treffer = () => { const o = $('#suchort'); if (o) { $('#startrest').hidden = !!S.frage; o.dataset.zu = bed.phase ? '' : bed.zu; const h = trefferHtml(); if (o.dataset.h !== h) { o.innerHTML = h; o.dataset.h = h; } } };
export const suchFeld = () => `<form class="suche" data-form="schnell" role="search">${ic('stift')}<input name="q" id="suchfeld" placeholder="Schreiben, sprechen, suchen" aria-label="Festhalten oder suchen" value="${esc(S.frage || '')}" autocomplete="off" enterkeyhint="done"><button type="button" class="suchknopf" data-a="suchmik" aria-label="Sprechen">${ic('mikro')}</button><button type="button" class="suchknopf" id="sinnlampe" data-a="sinn" data-lampe="${lampe()}" aria-pressed="${!!bed.da && an()}" title="${esc(lampenWort())}" aria-label="${esc(lampenWort())}">${ic('funken')}</button><button class="knopf">Notieren</button></form><div id="suchort">${trefferHtml()}</div>`;
NACH.start = () => { if (S.frage && bed.da && bed.zu !== S.frage && !bed.phase) nachBedeutung(S.frage); };
const suchen = (t, ms) => { S.frage = t.trim(); clearTimeout(tippt); bed.nr++; if (bed.phase === 'suchen') bed.phase = ''; suchLampe(); treffer(); if (S.frage) tippt = setTimeout(() => nachBedeutung(S.frage), ms); };
export const frageWeg = () => { S.frage = S.suchReg = ''; clearTimeout(tippt); bed.nr++; if (bed.phase === 'suchen') bed.phase = ''; };
document.addEventListener('input', (e) => { if (e.target.id === 'suchfeld') suchen(e.target.value, 600); });
/* Eingabetaste: ein bis drei Wörter, zu denen es etwas gibt, sind eine Suche. Alles andere wird festgehalten; „Notieren“ hält immer fest. */
document.addEventListener('keydown', (e) => { if (e.target.id !== 'suchfeld' || e.key !== 'Enter') return; const t = e.target.value.trim(); if (!t || t.split(/\s+/).length > 3 || !gezeigt.size) return; e.preventDefault(); e.target.blur(); suchen(t, 0); });
TUN.suchmik = (e) => hoeren($('#suchfeld'), e); TUN.suchauf = () => { zu(); frageWeg(); buehne.geh('start'); $('#suchfeld').focus(); }; TUN.suchreg = (e) => { S.suchReg = e.dataset.k; treffer(); }; TUN.fundauf = (e) => gezeigt.get(e.dataset.id)?.auf();
TUN.bednochmal = () => { bed.fehler = ''; if (S.frage) nachBedeutung(S.frage); else { melden(); bald(100); } }; TUN.ueberallsuchen = () => { S.frage = S.suche || ''; buehne.geh('start'); };
MITNEHMEN.frage = () => S.ansicht === 'start' && S.frage;
/** „Suche nach …“, geschrieben oder gesprochen */
export const suchDeuter = (t) => { const m = /^(?:bitte\s+)?such[e]?\s+(?:mir\s+)?nach\s+(.+?)[.!?]?$/i.exec(t.trim()); if (!m) return ''; zu(); S.frage = m[1]; S.ansicht = 'start'; return ' '; };

/* Notizen: Zettel, Erinnerungen, Termine und Tagebuch. Alles liegt in einer Liste; was einen Tag hat, steht auch im Kalender. */
import { $, $$, esc, ic, iso, wann, neueId, alsTag, fenster, zu, toast, frage } from './basis.mjs';
import { LEISTE, Z, S, WERKZEUGE, ANSICHT, TUN, KACHELN, DEUTER, NACH, buehne, merke } from './lage.mjs';
import { deute } from './deuten.mjs';
import { datei, dateiRein, dateiWeg, adresse } from './speicher.mjs';
import { hoeren, hoerAuf, fotoText } from './sprechen.mjs';
import { plugin } from './geraet.mjs';
import { inKalender } from './kalender-tuer.mjs';
import { ABLEGEN, WERFEN, einreihen, platz } from './ziehen.mjs';
import { sortiert, leiste } from './notizen-ordnen.mjs';
import { MITNEHMEN } from './internet.mjs';

WERKZEUGE.notizen = { zeichen: 'notiz', name: 'Notizen', farben: ['#1aa59d', '#0b5a66'], ton: ['#a8dde0', '#c8ebec', '#e0f3f0', '#0b3154', '#0b6f7a', '#e2f1f1'] };
const FARBEN = { gelb: '#fbeaa6', tuerkis: '#bfe6e3', mint: '#cdeede', himmel: '#c9e2f7', flieder: '#dcd2f5', pfirsich: '#fbd5bd' }, REIHE = ['gelb', 'tuerkis', 'mint', 'himmel'];
const ARTEN = { Notiz: 'notiz', Erinnerung: 'glocke', Termin: 'kalender', Tagebuch: 'buch' };
export const artZeichen = (a) => ARTEN[a] || 'notiz';
/** Wer Dateien im Speicher benutzt, nennt sie hier: () => [Kennungen]. Alles andere räumt app/blatt.mjs nach einem Tag weg. */
export const dateienBenutzt = [() => Z.notizen.flatMap((n) => n.bilder || [])];
/** Neues steht oben; was von Hand verschoben ist, trägt seinen Platz in `o`. */
export const da = () => Z.notizen.filter((n) => !n.weg).sort((a, b) => platz(b) - platz(a));
/** Die Zettel, die du selbst angelegt hast. Was aus dem Kalender des Geräts kommt, steht im Kalender und in der Suche, nicht zu Hunderten an der Wand. */
export const eigene = () => da().filter((n) => !n.geraet);
ABLEGEN.notizen = (k, reihe) => { if (S.ansicht === 'notizen' && Z.wahl.nsort) { toast('Die Zettel sind sortiert. Zum Verschieben stell „Sortieren“ auf „Von Hand“.'); return false; } einreihen(Z.notizen, k, reihe, true); merke('notizen'); };
WERFEN.notizen = (k) => { const n = Z.notizen.find((x) => x.id === k); if (S.nwahl?.has(k)) TUN.nwahlweg(); else if (n) wegwerfen(n); };
export const titel = (n) => n.t.split('\n')[0] || (n.bilder?.length ? 'Foto' : n.art);
const farbeFuer = (n) => (n.art === 'Tagebuch' ? 'pfirsich' : n.tag ? 'flieder' : REIHE[Z.notizen.length % 4]);
/** Neuer Zettel vorn, oder ein vorhandener geändert. Gibt den Zettel zurück. */
/** fest: Ende und letzter Tag sind so gemeint, wie sie dastehen. Sonst zieht ein Termin als Ganzes um. */
export function ablegen(n, { fest = false } = {}) {
  const jetzt = Date.now(), alt = n.id && Z.notizen.find((x) => x.id === n.id); if (alt) { if (alt.tag !== n.tag || alt.zeit !== n.zeit) delete alt.gemeldet; const mit = !fest && n.zeit && alt.zeit && n.zeit !== alt.zeit && alt.endeZeit && (n.endeZeit ?? alt.endeZeit) === alt.endeZeit && (n.bisTag ?? alt.bisTag ?? '') === (alt.bisTag || '') && endeMit(alt, n.tag || alt.tag, n.zeit); if (mit) Object.assign(n, mit); else if (!fest && n.tag && alt.tag && n.tag !== alt.tag && alt.bisTag > alt.tag && (n.bisTag ?? alt.bisTag) === alt.bisTag && !('uidTag' in n)) n.bisTag = iso(new Date(alsTag(alt.bisTag).getTime() + (alsTag(n.tag) - alsTag(alt.tag)) + 36e5 * 2)); Object.assign(alt, n, { geaendert: jetzt }); merke('notizen'); return alt; }
  const x = { id: neueId(), art: 'Notiz', t: '', tag: '', zeit: '', bilder: [], neu: jetzt, geaendert: jetzt, ...n }; x.f ||= farbeFuer(x); Z.notizen.unshift(x); merke('notizen'); return x;
}
/** Beginnt ein Termin anders, zieht das Ende mit: er bleibt so lang, wie er war, auch über Mitternacht. null = so, wie er dasteht, hat er keine Länge. */
export function endeMit(war, tag, zeit) {
  const ms = (t, z) => Date.parse(`${t}T${z}Z`), dauer = ms(war.bisTag > war.tag ? war.bisTag : war.tag, war.endeZeit) - ms(war.tag, war.zeit), neu = ms(tag, zeit) + dauer; if (!(dauer > 0) || !Number.isFinite(neu)) return null;
  const s = new Date(neu).toISOString(), bisTag = s.slice(0, 10); return { endeZeit: s.slice(11, 16), bisTag: bisTag > tag ? bisTag : '' };
}
export function wegwerfen(...l) { for (const n of l) n.weg = n.geaendert = Date.now(); merke('notizen'); buehne.zeig(); toast(l.length > 1 ? `${l.length} Zettel liegen im Papierkorb.` : l[0].geraet ? 'Hier ausgeblendet. Im Kalender bleibt er stehen.' : 'Liegt im Papierkorb.', 'Rückgängig', () => { for (const n of l) { delete n.weg; n.geaendert = Date.now(); } merke('notizen'); buehne.zeig(); }); }
export function erledigen(n, ja = !n.ok) { n.ok = ja; n.geaendert = Date.now(); merke('notizen'); buehne.zeig(); }

export const zettel = (n) => { const [a, ...r] = n.t.split('\n'); return `<button type="button" class="zettel ${n.ok ? 'ok' : ''}" style="--z:${FARBEN[n.f] || FARBEN.gelb}" data-o="${n.id}" ${S.nwahl && S.ansicht === 'notizen' ? `data-a="nwahlzettel" aria-pressed="${S.nwahl.has(n.id)}"` : 'data-a="zettel"'} data-id="${n.id}">${n.bilder?.[0] ? `<img data-bild="${n.bilder[0]}" alt="">` : ''}<strong>${esc(a || titel(n))}</strong>${r.length ? `<p>${esc(r.join('\n'))}</p>` : ''}<small>${ic(artZeichen(n.art))}<span>${n.ok ? 'Erledigt' : n.art}${n.tag ? ` · ${wann(n)}` : ''}</span></small></button>`; };
/** Bilder kommen aus dem Speicher nach, sobald die Seite steht. */
NACH.bilder = (w) => { for (const b of $$('img[data-bild]:not([src])', w)) adresse(b.dataset.bild).then((u) => { if (u) b.src = u; else b.remove(); }); };

LEISTE.notizen = () => leiste([[{ a: 'neu', i: 'plus', t: 'Neue Notiz' }, { a: 'neu', d: { art: 'Erinnerung' }, i: 'glocke', t: 'Neue Erinnerung' }, { a: 'neu', d: { art: 'Termin' }, i: 'kalender', t: 'Neuer Termin' }, { a: 'neu', d: { art: 'Tagebuch' }, i: 'buch', t: 'Tagebuch' }], [{ a: 'festhalten', i: 'mikro', t: 'Sprechen' }]]);
/** Die Zettel, die gerade zu sehen sind: Art, Suche, Sortierung */
export const gezeigt = () => { const w = (S.suche || '').toLocaleLowerCase('de'); return sortiert(eigene().filter((n) => (S.filter === 'alle' || n.art === S.filter) && (!w || n.t.toLocaleLowerCase('de').includes(w)))); };
ANSICHT.notizen = () => {
  const F = [['alle', 'Alle'], ['Notiz', 'Notizen'], ['Erinnerung', 'Erinnerungen'], ['Termin', 'Termine'], ['Tagebuch', 'Tagebuch']], w = S.suche || '', l = gezeigt();
  return `<div class="wkopf"><h1>Notizen</h1><button type="button" class="knopf" data-a="neu">${ic('plus')}Notiz</button></div>
  <div class="chips filter">${F.map(([k, t]) => `<button type="button" class="chip" data-a="filter" data-k="${k}" aria-pressed="${S.filter === k}">${t}</button>`).join('')}<input class="feld" id="nsuche" type="search" placeholder="Suchen" aria-label="Zettel suchen" value="${esc(S.suche || '')}"></div>
  <div class="wand" data-ordnung="notizen">${l.map(zettel).join('') || `<p class="leer">${w ? 'Dazu gibt es keinen Zettel. <button type="button" class="wort" data-a="ueberallsuchen">Überall suchen</button>' : 'Hier liegt noch kein Zettel.'}</p>`}</div>`;
};
document.addEventListener('input', (e) => { if (e.target.id !== 'nsuche') return; S.suche = e.target.value; const p = e.target.selectionStart; buehne.zeig(); const f = $('#nsuche'); f.focus(); f.setSelectionRange(p, p); });
TUN.filter = (e) => { S.filter = e.dataset.k; buehne.zeig(); };
ANSICHT.papierkorb = () => { const l = Z.notizen.filter((n) => n.weg && !n.fort).sort((a, b) => b.weg - a.weg);
  return `<div class="wkopf"><h1>Papierkorb</h1>${l.length ? '<button type="button" class="knopf hell" data-a="korbleeren">Leeren</button>' : ''}</div>${l.length ? `<div class="liste">${l.map((n) => `<div class="zeile">${ic(artZeichen(n.art))}<span class="mitte"><strong>${esc(titel(n))}</strong><small>${n.art}</small></span><button type="button" class="knopf hell klein" data-a="korbzurueck" data-id="${n.id}">Zurückholen</button></div>`).join('')}</div>` : '<div class="liste"><p class="leer">Der Papierkorb ist leer.</p></div>'}`; };
TUN.korbzurueck = (e) => { const n = Z.notizen.find((x) => x.id === e.dataset.id); delete n.weg; n.geaendert = Date.now(); merke('notizen'); buehne.zeig(); };
TUN.korbleeren = async () => { const l = Z.notizen.filter((n) => n.weg && !n.fort); if (!await frage('Papierkorb leeren', `${l.length} Zettel werden endgültig gelöscht. Das lässt sich nicht zurücknehmen.`, 'Endgültig löschen')) return;
  /* Ein ausgeblendeter Termin des Geräts bleibt gemerkt, sonst stünde er beim nächsten Abgleich wieder da. */ for (const n of l) if (n.geraet) n.fort = true;
  if (l.some((n) => n.familie)) await (await import('./abgleich.mjs')).familie.endgueltig(l);   /* auch die Familie sieht ihn dann nicht mehr */
  Z.notizen = Z.notizen.filter((n) => !n.weg || n.geraet); await merke('notizen'); for (const n of l) for (const b of n.bilder || []) dateiWeg(b); buehne.zeig(); };

/* ---------- Schreiben ---------- */
let N = null;
export function schreiben(n, vorgabe = {}) {
  N = n ? { ...n, bilder: [...(n.bilder || [])] } : { art: 'Notiz', t: '', tag: '', zeit: '', bilder: [], ...vorgabe }; N.neueBilder = []; N.gewaehlt = !!n || !!vorgabe.art; N.hand = !!n || !!vorgabe.tag;
  fenster(n ? 'Zettel' : 'Neue Notiz', `<div class="chips arten">${Object.entries(ARTEN).map(([a, z]) => `<button type="button" class="chip" data-a="nart" data-k="${a}">${ic(z)}${a}</button>`).join('')}</div>
  <div class="nfeld"><textarea id="ntext" data-id="${n?.id || ''}" placeholder="Zum Beispiel: Erinnere mich morgen um 9 Uhr, Jens anzurufen" aria-label="Notiz">${esc(N.t)}</textarea><div><button type="button" class="nk" data-a="nmik" aria-label="Sprechen">${ic('mikro')}</button><button type="button" class="nk" data-a="nfoto" aria-label="Foto machen">${ic('kamera')}</button><button type="button" class="nk ok" data-a="nok" aria-label="Speichern">${ic('haken')}</button></div></div>
  <div class="erkannt" data-hoer></div><div class="nwann" id="nwann"><label>Tag <input class="feld" type="date" id="ntag" value="${N.tag}"></label><label>Uhrzeit <input class="feld" type="time" id="nzeit" value="${N.zeit}"></label></div><div class="nbilder" id="nbilder"></div>
  ${n ? `<div class="reihe">${n.tag ? `<button type="button" class="knopf hell" data-a="nfertig">${n.ok ? 'Wieder offen' : 'Erledigt'}</button><button type="button" class="knopf hell" data-a="nkal">${ic('kalender')}In den Kalender des Geräts</button>` : ''}<button type="button" class="knopf hell" data-a="nblatt">Auf ein Notizblatt</button><button type="button" class="knopf rot rechts" data-a="nweg">Löschen</button></div>` : ''}`, { zu: () => { hoerAuf(); N.neueBilder.forEach((b) => { if (!N.behalten) dateiWeg(b); }); } });
  $('#ntag').onchange = $('#nzeit').onchange = () => { N.hand = true; N.tag = $('#ntag').value; N.zeit = $('#nzeit').value; }; $('#ntext').oninput = lesen; lesen(); bilder();
}
/* Beim Umschalten des Internets lädt die App neu; ein offener Zettel kommt mit. */
MITNEHMEN.entwurf = () => N && $('#ntext') && { id: N.id, t: $('#ntext').value, art: N.art, tag: N.tag, zeit: N.zeit, bilder: N.bilder, gewaehlt: N.gewaehlt, hand: N.hand };
export function entwurf({ id, gewaehlt, hand, ...e }) { const n = id && Z.notizen.find((x) => x.id === id); schreiben(n ? { ...n, ...e } : null, n ? {} : e); if (!n) { N.gewaehlt = gewaehlt; N.hand = hand; } lesen(); }
function lesen() {
  const d = N.id ? null : deute($('#ntext').value); N.d = d; if (!N.gewaehlt) N.art = d?.art || 'Notiz';
  if (!N.hand) { $('#ntag').value = N.tag = d?.tag || ''; $('#nzeit').value = N.zeit = d?.zeit || ''; }
  $$('[data-a=nart]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === N.art)); $('#nwann').hidden = !/Erinnerung|Termin/.test(N.art);
}
function bilder() { $('#nbilder').innerHTML = N.bilder.map((b) => `<span><img data-bild="${b}" alt="Foto zur Notiz"><button type="button" data-a="nbildweg" data-id="${b}" aria-label="Foto entfernen">${ic('zu')}</button><button type="button" class="lesen" data-a="nlesen" data-id="${b}">${ic('lesen')}Text lesen</button></span>`).join(''); NACH.bilder($('#nbilder')); }
TUN.neu = (e) => schreiben(null, e?.dataset.art ? { art: e.dataset.art, tag: S.ansicht === 'kalender' ? S.ktag : '' } : {});
TUN.zettel = (e) => schreiben(Z.notizen.find((x) => x.id === e.dataset.id));
TUN.nart = (e) => { N.gewaehlt = true; N.art = e.dataset.k; if (/Erinnerung|Termin/.test(N.art) && !N.tag && S.ansicht === 'kalender') { N.hand = true; $('#ntag').value = N.tag = S.ktag; } lesen(); };
TUN.nmik = (e) => hoeren($('#ntext'), e);
TUN.nbildweg = (e) => { N.bilder = N.bilder.filter((b) => b !== e.dataset.id); bilder(); };
TUN.nweg = () => { const n = Z.notizen.find((x) => x.id === N.id); zu(); wegwerfen(n); };
TUN.nfertig = () => { const n = Z.notizen.find((x) => x.id === N.id); zu(); erledigen(n); };
TUN.nkal = () => plugin('FamilienakteKalender') ? (Z.wahl.geraetekal ? toast(`Steht im Kalender „${Z.wahl.geraetekal.name}“, sobald du ihn speicherst.`) : TUN.kalgeraet()) : inKalender([Z.notizen.find((x) => x.id === N.id)]);
TUN.nok = () => {
  hoerAuf(); const t = $('#ntext').value.trim(), termin = /Erinnerung|Termin/.test(N.art); if (!t && !N.bilder.length) return toast('Schreib oder sprich zuerst etwas.');
  if (termin && !N.tag) { $('#ntag').focus(); return toast('Welcher Tag?'); }
  const { neueBilder, gewaehlt, hand, d, behalten, familie, ...n } = N, war = N.id && Z.notizen.find((x) => x.id === N.id)?.bilder || []; n.t = d && d.art === N.art ? d.t : t; if (!termin) n.tag = n.zeit = '';
  N.behalten = true; const x = ablegen(n); for (const b of [...war, ...neueBilder]) if (!n.bilder.includes(b)) dateiWeg(b);
  if (x.tag) { S.ktag = x.tag; S.kd = alsTag(x.tag); } zu(); buehne.zeig(); toast(x.tag ? `${x.art} steht im Kalender: ${wann(x)}` : `${x.art} gespeichert.`);
};
/* ---------- Foto ---------- */
/** Verkleinert ein Foto auf höchstens 1600 Punkte Kante; der Speicher des Geräts dankt es. */
export async function verkleinern(blob, kante = 1600) {
  const b = await createImageBitmap(blob, { imageOrientation: 'from-image' }), f = Math.min(1, kante / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * f); c.height = Math.round(b.height * f);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); b.close(); return new Promise((gut, schlecht) => c.toBlob((r) => (r ? gut(r) : schlecht(new Error('Bild'))), 'image/jpeg', 0.85));
}
TUN.nfoto = () => $('#kamera').click();
/** Aus dem allgemeinen Mikrofon: was schon gesagt ist, kommt mit auf den Zettel zum Foto. */
TUN.notizfoto = (t) => { schreiben(null, { t }); $('#kamera').click(); };
TUN.nlesen = async (e) => { const f = $('#ntext'); e.disabled = true; toast('Der Text wird gelesen … Beim ersten Mal dauert es etwas länger.'); try { const t = await fotoText((await datei(e.dataset.id)).blob); if (!f.isConnected) return; if (!t) return toast('Darauf konnte ich nichts lesen.'); f.value = [f.value.trim(), t].filter(Boolean).join('\n'); toast('Der Text steht jetzt auf dem Zettel.'); } catch (x) { console.warn(x); toast('Dieses Bild konnte ich nicht lesen.'); } finally { e.disabled = false; } };
$('#kamera').addEventListener('change', async (e) => { const l = [...e.target.files]; e.target.value = ''; for (const f of l) try { const id = neueId(); await dateiRein(id, { blob: await verkleinern(f), name: f.name, neu: Date.now() }); if (!N || !$('#nbilder')) { dateiWeg(id); return; } N.bilder.push(id); N.neueBilder.push(id); bilder(); } catch (x) { console.warn(x); toast('Dieses Bild konnte ich nicht öffnen.'); } });

/* ---------- Start und Sprache ---------- */
export const naechste = () => da().filter((n) => n.tag && !n.ok && n.tag >= iso(new Date())).sort((a, b) => (a.tag + (a.zeit || '')).localeCompare(b.tag + (b.zeit || '')));
KACHELN.push(() => { const l = naechste(); return { ziel: 'kalender', titel: 'Als Nächstes', unter: l[0] ? `${titel(l[0])}, ${wann(l[0])}` : 'nichts fällig', zahl: l.length }; });
/** Steht in der Reihe der Deuter ganz hinten: was kein anderes Werkzeug nimmt, wird ein Zettel. */
export const notizDeuter = (t) => {
  const n = /^notiz\s*[:,]?\s+/i.test(t), d = n ? null : deute(t);
  if (d?.fehlt) { schreiben(null, { art: d.art, t: d.t, zeit: d.zeit }); toast('Welcher Tag?'); $('#ntag').focus(); return ' '; }
  if (d) { const x = ablegen(d); if (d.tag) { S.ktag = d.tag; S.kd = alsTag(d.tag); S.ansicht = 'kalender'; } else S.ansicht = 'notizen'; const vorbei = x.art === 'Erinnerung' && x.tag && new Date(`${x.tag}T${x.zeit || '23:59'}`) < new Date(); return `${x.art}${d.tag ? `: ${titel(x)} · ${wann(x)}${vorbei ? '. Die Zeit ist schon vorbei.' : ''}` : ' gespeichert.'}`; }
  t = n ? t.replace(/^notiz\s*[:,]?\s+/i, '') : t; if (!t) return ''; ablegen({ t: t[0].toLocaleUpperCase('de') + t.slice(1) }); S.ansicht = 'notizen'; return 'Notiz gespeichert.';
};

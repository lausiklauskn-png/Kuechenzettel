/* Kalender: Tag bis Jahr, wie in der Privaten Akte. Er zeigt, was in den Notizen einen Tag hat. */
import { $, esc, ic, iso, plusTage, tagText, alsTag, fenster, zu, toast } from './basis.mjs';
import { LEISTE, Z, S, WERKZEUGE, ANSICHT, NACH, TUN, buehne, merke } from './lage.mjs';
import { da, titel, artZeichen, ablegen, erledigen, naechste } from './notizen.mjs';
import { leisten } from './kalender-leisten.mjs';
import { mitFamilie, famFrage } from './familie-teil.mjs';
import { formular, zeile, kaesten, ueberfaellig } from './kalender-liste.mjs';
import { farbeVon as farbe } from './erinnern.mjs';
import { inKalender, icsLesen } from './kalender-tuer.mjs';
WERKZEUGE.kalender = { zeichen: 'kalender', name: 'Kalender', farben: ['#9a7bd6', '#5b3aa6'], ton: ['#cfc4f0', '#e0d8f6', '#eee9fa', '#35215f', '#6a45a8', '#ece7f8'] };
S.ktag = iso(new Date());
const LAENGE = { Tag: 1, Woche: 7, '2 Wochen': 14, '3 Wochen': 21 }, WT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], KURZ = { '2 Wochen': '2 Wo.', '3 Wochen': '3 Wo.' };
const bis = (e) => (e.bisTag > e.tag ? e.bisTag : e.tag), nachZeit = (a, b) => (a.zeit || '').localeCompare(b.zeit || '');
const tm = (t) => alsTag(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }), montag = (d) => plusTage(-((d.getDay() + 6) % 7), d);
/** Kalenderwoche nach ISO: die Woche, in der der Donnerstag liegt */
export const kw = (d) => { const o = plusTage(3, montag(d)), j = new Date(o.getFullYear(), 0, 1); return Math.floor(Math.round((o - j) / 864e5) / 7) + 1; };
export const am = (t, l = da()) => l.filter((x) => x.tag && x.tag <= t && bis(x) >= t).sort(nachZeit);
/** Welcher Zeitraum gerade zu sehen ist, als [von, bis] */
function raum(art = Z.wahl.kalArt, d = S.kd) { if (art === 'Monat') return [iso(new Date(d.getFullYear(), d.getMonth(), 1)), iso(new Date(d.getFullYear(), d.getMonth() + 1, 0))]; if (art === 'Jahr') return [`${d.getFullYear()}-01-01`, `${d.getFullYear()}-12-31`]; const s = art === 'Tag' ? d : montag(d); return [iso(s), iso(plusTage(LAENGE[art] - 1, s))]; }
const drin = (l, v, b) => l.filter((e) => e.tag && e.tag <= b && bis(e) >= v).sort((x, y) => x.tag.localeCompare(y.tag) || nachZeit(x, y));
/** Balken einer Reihe von Tagen: was über mehrere Tage geht, läuft durch; was sich überschneidet, liegt untereinander. */
export function balken(l, tage) {
  const v = tage[0], b = tage.at(-1), bahnen = [];
  return drin(l, v, b).sort((x, y) => (bis(y) > y.tag) - (bis(x) > x.tag) || (x.tag < v ? v : x.tag).localeCompare(y.tag < v ? v : y.tag) || bis(y).localeCompare(bis(x)) || nachZeit(x, y)).map((e) => {
    const a = tage.indexOf(e.tag < v ? v : e.tag), z = tage.indexOf(bis(e) > b ? b : bis(e)); let n = bahnen.findIndex((x) => x < a); if (n < 0) n = bahnen.length; bahnen[n] = z;
    return { e, spalte: a, laenge: z - a + 1, bahn: n, davor: e.tag < v, danach: bis(e) > b };
  });
}
const balkenBild = (x, tage, ab) => `<button type="button" class="kbalken${x.davor ? ' davor' : ''}${x.danach ? ' danach' : ''}${x.e.ok ? ' ok' : ''}${vorbei(x.e) ? ' vorbei' : ''}" style="grid-column:${x.spalte + ab}/span ${x.laenge};grid-row:${x.bahn + 1};--f:${farbe(x.e)}" data-a="kbalken" data-id="${x.e.id}" data-tag="${tage[x.spalte]}" data-n="${x.laenge}" title="${esc(titel(x.e))}">${x.e.zeit && x.laenge === 1 ? x.e.zeit + ' ' : ''}${esc(titel(x.e))}</button>`;
/** Vorbei ist, was vor heute zu Ende ging: es verblasst und zählt nicht mehr mit, wie in der Privaten Akte. */
export const vorbei = (e) => !!e.ok || bis(e) < iso(new Date());
const lang = (x, n) => `${x.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}, ${n} ${n === 1 ? 'Eintrag' : 'Einträge'}`;
/** Monat, 2 und 3 Wochen: je Woche eine Reihe, Zahl oben links, Balken darunter */
function wochen(s, n, alle, monat) {
  const h = iso(new Date()), felder = Array.from({ length: n }, (_, i) => plusTage(i, s)); let g = '';
  for (let i = 0; i < n; i += 7) { const tage = felder.slice(i, i + 7), t7 = tage.map(iso);
    g += `<div class="kwoche"><div class="kzellen">${tage.map((x, j) => { const t = t7[j], z = am(t, alle).filter((e) => !vorbei(e)).length; return `<button type="button" class="ktag${j === 6 ? ' so' : ''}${monat !== null && x.getMonth() !== monat ? ' fremd' : ''}${t === h ? ' heute' : ''}${t === S.ktag ? ' wahl' : ''}" data-a="ktag" data-tag="${t}" aria-pressed="${t === S.ktag}" aria-label="${lang(x, am(t, alle).length)}"><b>${x.getDate()}</b>${z ? `<i>${z}</i>` : ''}</button>`; }).join('')}</div><div class="kreihe">${balken(alle, t7).filter((x) => x.bahn < 4).map((x) => balkenBild(x, t7, 1)).join('')}</div></div>`; }
  return `<div class="kgitter${monat !== null ? ' monat' : ''}">${WT.map((w, i) => `<span class="kwt${i === 6 ? ' so' : ''}">${w}</span>`).join('')}${g}</div>`;
}
/** Tag und Woche: Stunden untereinander, Ganztägiges oben. Üblich ist 7 bis 21 Uhr; liegt etwas früher oder später, wächst das Raster mit. */
function stunden(tage, alle) {
  const t7 = tage.map(iso), h = iso(new Date()), jetzt = new Date(), min = (z) => +z.slice(0, 2) * 60 + +z.slice(3, 5), mitZeit = (e) => e.zeit && bis(e) === e.tag, l = drin(alle, t7[0], t7.at(-1)), z = l.filter(mitZeit).map((e) => min(e.zeit));
  const von = Math.min(7, ...z.map((m) => Math.floor(m / 60))), ende = Math.max(21, ...z.map((m) => Math.min(24, Math.floor(m / 60) + 1))), lage = (m) => (m - von * 60) / ((ende - von) * 60) * 100, ganz = balken(l.filter((e) => !mitZeit(e)), t7);
  const spalte = (t) => { const x = l.filter((e) => mitZeit(e) && e.tag === t), bahnen = []; const lg = x.map((e) => { const m = min(e.zeit); let n = bahnen.findIndex((b) => b <= m); if (n < 0) n = bahnen.length; bahnen[n] = Math.max(m + 60, e.endeZeit > e.zeit ? min(e.endeZeit) : 0); return [e, m, n]; }); const bisMin = (e, m) => Math.max(m + 20, e.endeZeit > e.zeit ? min(e.endeZeit) : m + 60); return lg.map(([e, m, n]) => `<button type="button" class="kblock${e.ok ? ' ok' : ''}${vorbei(e) ? ' vorbei' : ''}" style="top:${lage(m)}%;height:${lage(Math.min(bisMin(e, m), ende * 60)) - lage(m)}%;left:${n / bahnen.length * 100}%;width:${100 / bahnen.length}%;--f:${farbe(e)}" data-a="kbalken" data-id="${e.id}" data-tag="${t}" data-n="1" title="${e.zeit} ${esc(titel(e))}"><span>${esc(titel(e))}</span><small>${e.zeit}${e.endeZeit ? `–${e.endeZeit}` : ''}</small></button>`).join(''); };
  const m = jetzt.getHours() * 60 + jetzt.getMinutes();
  return `<div class="kzeit" style="--sp:${tage.length}"><div class="kzkopf"><span></span>${tage.map((x, i) => `<button type="button" class="ktag${x.getDay() ? '' : ' so'}${t7[i] === h ? ' heute' : ''}${t7[i] === S.ktag ? ' wahl' : ''}" data-a="ktag" data-tag="${t7[i]}" aria-pressed="${t7[i] === S.ktag}" aria-label="${lang(x, am(t7[i], alle).length)}">${WT[(x.getDay() + 6) % 7]}<b>${x.getDate()}</b></button>`).join('')}</div>
  <div class="kganz"><span style="grid-row:1/span ${Math.max(1, ...ganz.map((x) => x.bahn + 1))}">ganzt.</span>${ganz.map((x) => balkenBild(x, t7, 2)).join('')}</div>
  <div class="kstunden"><div>${Array.from({ length: ende - von }, (_, i) => `<span>${von + i}</span>`).join('')}</div>${t7.map((t) => `<div class="kspalte">${t === h && m >= von * 60 && m < ende * 60 ? `<i style="top:${lage(m)}%"></i>` : ''}${spalte(t)}</div>`).join('')}</div></div>`;
}
const jahr = (j, alle) => { const h = iso(new Date()); return `<div class="kjahr">${Array.from({ length: 12 }, (_, m) => { const e = new Date(j, m, 1), n = new Date(j, m + 1, 0).getDate(), z = drin(alle, iso(e), iso(new Date(j, m, n))); return `<button type="button" data-a="kmonat" data-m="${m}" aria-label="${e.toLocaleDateString('de-DE', { month: 'long' })}, ${z.length} ${z.length === 1 ? 'Eintrag' : 'Einträge'}"><b>${e.toLocaleDateString('de-DE', { month: 'short' })}</b><span aria-hidden="true">${'<span></span>'.repeat((e.getDay() + 6) % 7)}${Array.from({ length: n }, (_, i) => { const x = new Date(j, m, i + 1), t = iso(x), a = am(t, z)[0]; return `<span class="${x.getDay() ? '' : 'so'}${t === h ? ' heute' : ''}">${i + 1}${a ? `<i style="background:${farbe(a)}"></i>` : ''}</span>`; }).join('')}</span></button>`; }).join('')}</div>`; };
LEISTE.kalender = () => [[{ a: 'kneu', i: 'plus', t: 'Neuer Termin' }, { a: 'kneu', d: { art: 'Erinnerung' }, i: 'glocke', t: 'Neue Erinnerung' }, { a: 'kalgeh', d: { n: 0 }, i: 'kalender', t: 'Heute' }], [{ a: 'kalverb', i: 'hinaus', t: 'Verbinden' }]];
ANSICHT.kalender = () => {
  const art = Z.wahl.kalArt, d = S.kd, alle = mitFamilie(da()), zu_ = !!Z.wahl.kalLeisteZu, [v, b] = raum(), s = alsTag(v), e = alsTag(b), w1 = kw(s), w2 = kw(e), dl = (x, o) => x.toLocaleDateString('de-DE', o);
  const kopf = art === 'Jahr' ? d.getFullYear() : art === 'Monat' ? dl(d, { month: 'long', year: 'numeric' }) : art === 'Tag' ? `${dl(d, { weekday: 'long', day: 'numeric', month: 'long' })}<span> ${d.getFullYear()}</span>` : `${tm(v)} – ${tm(b)}<span> · KW ${w1}${w1 === w2 ? '' : `–${w2}`}</span>`;
  const erster = montag(s), n = art === 'Monat' ? Math.ceil(((s.getDay() + 6) % 7 + e.getDate()) / 7) * 7 : LAENGE[art];
  const bild = art === 'Jahr' ? jahr(d.getFullYear(), alle) : n <= 7 ? stunden(Array.from({ length: n }, (_, i) => plusTage(i, s)), alle) : wochen(erster, n, alle, art === 'Monat' ? d.getMonth() : null);
  /* Darunter: der gewählte Tag, der ganze Zeitraum oder alles Offene */
  const nurTag = S.ktag >= v && S.ktag <= b, listen = { tag: nurTag && art !== 'Tag' ? am(S.ktag, alle) : null, raum: drin(alle, v, b), alle: drin(alle, '0', '9').filter((x) => !x.ok && !(x.art !== 'Erinnerung' && vorbei(x))) }, h = iso(new Date()); if (S.kliste === 'faellig') listen.faellig = listen.alle.filter((x) => bis(x) < h); if (S.kliste === 'bald') listen.bald = listen.alle.filter((x) => bis(x) >= h && x.tag <= iso(plusTage(7))); const was = listen[S.kliste] ? S.kliste : 'raum', l = listen[was];
  const wahl = (k, t) => (listen[k] ? `<button type="button" class="chip" data-a="kliste" data-k="${k}" aria-pressed="${k === was}">${t} (${listen[k].length})</button>` : ''), termin = (wort) => `<button type="button" class="kneu" data-a="kneu">${ic('plus')}${wort}</button>`;
  return `<div class="wkopf fest"><h1>Kalender</h1>${Z.wahl.geraetekal ? `<button type="button" class="rund k" data-a="kaljetzt" aria-label="Aktualisieren: Termine holen und mit dem Kalender abgleichen" title="Aktualisieren: Termine holen und mit dem Kalender abgleichen">${ic('neu')}</button>` : ''}<button type="button" class="knopf hell" data-a="kalverb">${Z.wahl.geraetekal ? 'Verbunden' : 'Verbinden'}</button></div>
  <section class="kalender${zu_ ? ' leistezu' : ''}${S.kvoll ? ' voll' : ''}" aria-label="Kalender"><div class="kalwrap"><nav class="kalarten" id="kalarten" aria-label="Ansicht wählen" ${zu_ ? 'hidden' : ''}>${[...Object.keys(LAENGE), 'Monat', 'Jahr'].map((k) => `<button type="button" data-a="kalart" data-k="${k}" aria-pressed="${k === art}" aria-label="${k}"><i aria-hidden="true"></i><span>${k}</span><span class="kurz">${KURZ[k] || k}</span></button>`).join('')}${termin('Termin')}</nav>
  <div class="kalflaeche"><div class="kalkopf"><button type="button" class="kpfeil" data-a="kalleiste" aria-expanded="${!zu_}" aria-controls="kalarten" aria-label="${zu_ ? 'Ansichten zeigen' : 'Ansichten einklappen'}" title="${zu_ ? 'Ansichten zeigen' : 'Ansichten einklappen'}">${ic(zu_ ? 'doppelrechts' : 'doppellinks')}</button><button type="button" data-a="kalgeh" data-n="-1" aria-label="Zurück">${ic('links')}</button><b>${kopf}</b><button type="button" class="kheute" data-a="kalgeh" data-n="0">Heute</button><button type="button" data-a="kalgeh" data-n="1" aria-label="Weiter">${ic('weiter')}</button><button type="button" data-a="kalvoll" aria-pressed="${!!S.kvoll}" aria-label="${S.kvoll ? 'Vollbild verlassen' : 'Vollbild'}" title="${S.kvoll ? 'Vollbild verlassen' : 'Vollbild'}">${ic(S.kvoll ? 'vollaus' : 'voll')}</button></div>${bild}</div></div>
  <div class="kliste"><div class="klkopf"><h2>${was === 'tag' || art === 'Tag' && was === 'raum' ? dl(alsTag(S.ktag), { weekday: 'long', day: 'numeric', month: 'long' }) : { raum: 'In diesem Zeitraum', faellig: 'Überfällig', bald: 'Bald fällig' }[was] || 'Alle offenen'}</h2><span>${wahl('tag', 'Tag')}${wahl('raum', art === 'Tag' ? 'Tag' : 'Zeitraum')}${wahl('alle', 'Alle offenen')}</span>${termin('Eintrag')}</div>${formular()}${l.length ? `<div class="klhuelle"><div class="liste" id="kliste" ${!S.kvoll && Z.wahl.kalListe ? `style="max-height:${Z.wahl.kalListe}px"` : ''}>${l.map(zeile).join('')}</div>${S.kvoll ? '' : '<span class="klgriff" data-klgriff role="separator" aria-orientation="horizontal" title="Ziehen: Liste höher oder niedriger. Doppelt tippen: wieder von selbst"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 4 4 14M14 8.5 8.5 14M14 13 13 14"/></svg></span>'}</div>` : S.kform ? '' : `<p class="leer">${was === 'faellig' ? 'Nichts überfällig.' : was === 'bald' ? 'In den nächsten sieben Tagen ist nichts.' : was === 'alle' ? 'Nichts offen.' : was === 'tag' || art === 'Tag' ? 'Nichts an diesem Tag.' : 'Nichts in diesem Zeitraum.'}</p>`}${/alle|faellig|bald/.test(was) ? '' : ueberfaellig(alle, v, b)}</div></section>${famFrage()}${kaesten(alle)}${leisten(alle)}`;
};
/* Am Handy ist die Reihe der Ansichten breiter als der Schirm: die gewählte muss zu sehen sein. */
NACH.kalender = (m) => { const l = $('.kalarten', m), k = $('[aria-pressed=true]', l); if (l.scrollWidth > l.clientWidth) l.scrollLeft = k.offsetLeft - l.offsetLeft - (l.clientWidth - k.offsetWidth) / 2; };
/** Einen Tag wählen. Der Zeitraum bleibt stehen, solange der Tag darin liegt. */
const waehle = (t) => { S.ktag = t; S.kliste = 'tag'; const [v, b] = raum(); if (t < v || t > b) S.kd = alsTag(t); buehne.zeig(); };
TUN.kalart = (e) => { Z.wahl.kalArt = e.dataset.k; S.kd = alsTag(S.ktag); merke('wahl'); buehne.zeig(); };
TUN.ktag = (e) => waehle(e.dataset.tag);
/* Ein Balken über mehrere Tage: gemeint ist der Tag, auf den getippt wurde. */
TUN.kbalken = (e, ev) => { const r = e.getBoundingClientRect(), n = +e.dataset.n, i = ev?.detail && r.width ? Math.max(0, Math.min(n - 1, Math.floor((ev.clientX - r.left) / r.width * n))) : 0, id = e.dataset.id; waehle(iso(plusTage(i, alsTag(e.dataset.tag)))); const z = $(`#kliste [data-eintrag="${id}"]`); if (z) { z.scrollIntoView({ block: 'nearest' }); z.classList.add('sprung'); setTimeout(() => z.classList.remove('sprung'), 1600); } };
TUN.kliste = (e) => { S.kliste = e.dataset.k; buehne.zeig(); };
TUN.kalleiste = () => { Z.wahl.kalLeisteZu = !Z.wahl.kalLeisteZu; merke('wahl'); buehne.zeig(); $('.kpfeil')?.focus({ preventScroll: true }); };
TUN.kalvoll = () => { S.kvoll = !S.kvoll; buehne.zeig(); $('[data-a=kalvoll]')?.focus({ preventScroll: true }); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.kvoll && !$('.fenster,.menuefl,.fpv-fenster')) TUN.kalvoll(); }, true);
TUN.kmonat = (e) => { S.kd = new Date(S.kd.getFullYear(), +e.dataset.m, 1); S.ktag = iso(S.kd); S.kliste = 'raum'; Z.wahl.kalArt = 'Monat'; merke('wahl'); buehne.zeig(); };
TUN.kalgeh = (e) => { const n = +e.dataset.n, k = S.kd, a = Z.wahl.kalArt; S.kd = !n ? new Date() : a === 'Monat' ? new Date(k.getFullYear(), k.getMonth() + n, 1) : a === 'Jahr' ? new Date(k.getFullYear() + n, 0, 1) : plusTage(n * LAENGE[a], k); const h = new Date(), [v, b] = raum(); S.ktag = iso(h) >= v && iso(h) <= b ? iso(h) : iso(S.kd); S.kliste = 'raum'; buehne.zeig(); };
document.addEventListener('change', (e) => { const k = e.target.dataset.ok; if (k) erledigen(Z.notizen.find((x) => x.id === k), e.target.checked); });

TUN.kalraus = () => { zu(); inKalender(naechste()); };
TUN.kalrein = () => $('#icsdatei').click();
$('#icsdatei').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const { termine, serien } = icsLesen(await f.text()); let neu = 0, anders = 0;
  for (const t of termine) { if (/@notizblock$/.test(t.uid)) continue; const da_ = Z.notizen.find((n) => (t.uid ? n.uid === t.uid && (!n.uidTag || n.uidTag === t.tag || termine.filter((x) => x.uid === t.uid).length === 1) : !n.weg && n.t === t.t && n.tag === t.tag && n.zeit === t.zeit));
    if (!da_) { ablegen({ art: 'Termin', ...t, uidTag: t.tag }); neu++; } else if (!da_.weg && (da_.t !== t.t || da_.tag !== t.tag || da_.zeit !== t.zeit)) { ablegen({ ...da_, ...t, uidTag: t.tag }); anders++; } }
  zu(); buehne.zeig(); toast(!termine.length ? 'In dieser Datei steht kein Termin.' : `${neu} neu, ${anders} geändert.${serien ? ` ${serien} ${serien === 1 ? 'wiederkehrender Termin steht' : 'wiederkehrende Termine stehen'} nur am ersten Tag.` : ''}`);
});

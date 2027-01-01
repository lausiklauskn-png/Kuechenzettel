/* Was ein Satz meint: Erinnerung, Termin oder Notiz. Tag und Uhrzeit liest der Kern des Rezeptbuchs (kern/zeit/tag.mjs, dort aus der Familienakte). Reine Rechnung, in Node geprüft. */
import { tagAusText, ortsDatum } from '../kern/zeit/tag.mjs';
const TERMIN = /^\s*(?:bitte\s+)?(?:(?:ein(?:en)?\s+)?(?:neue[rn]?\s+)?termin|trag\w*\s+(?:einen\s+)?termin)(?=$|[\s:,])/iu, WUNSCH = /erinner|nicht vergessen|denk\w*\s+(?:mich\s+)?(?:da|d)?ran/i, TAGEBUCH = /^\s*tagebuch(?:eintrag)?\s*[:,]?\s*/iu;
const WT = 'montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag', MON = 'januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember', GR = '(?![\\p{L}\\d])';
const WEG = [
  new RegExp(`(?<![\\p{L}\\d])(?:(?:am|den|für|ab)\\s+)?(?:(?:nächste[rn]?|kommende[rn]?|diese[rn]?)\\s+)?(?:heute|übermorgen|morgen|${WT})(?:\\s*(?:früh|vormittag|nachmittag|mittag|abend|nacht|morgen))?${GR}`, 'giu'),
  new RegExp(`(?<![\\p{L}\\d])(?:am\\s+|den\\s+)?\\d{1,2}\\.?\\s+(?:${MON})(?:\\s+20\\d{2})?${GR}`, 'giu'), /(?<![\p{L}\d.,])(?:am\s+|den\s+)?\d{1,2}\.\s?\d{1,2}\.?(?:\s?\d{2,4})?(?![\p{L}\d])(?!\s*uhr)/giu,
  /(?<![\p{L}\d])(?:um\s+)?\d{1,2}(?:[:.]\d{2})?\s*uhr(?:\s\d{2})?(?![\p{L}\d])/giu, /(?<![\p{L}\d])um\s+(?:halb\s+[\p{L}\d]+|\d{1,2}(?:[:.]\d{2})?)(?![\p{L}\d])/giu,
  /(?<![\p{L}\d])in\s+(?:\d+|einer|einem|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|einer\s+halben)\s+(?:minuten?|stunden?|tag(?:en)?|wochen?)(?![\p{L}])/giu ];
const UHR = WEG.slice(3, 5);   /* die beiden Muster für Uhrzeiten */
const gross = (s) => (s ? s[0].toLocaleUpperCase('de') + s.slice(1) : s);
/* ---------- Die Uhrzeit, gesprochen wie geschrieben: „um acht“, „um 8 Uhr 30“, „um fünf Uhr fünfundfünfzig“, „um Viertel nach acht“, „um zwanzig Uhr“ ---------- */
const EINER = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun'], ZEHNER = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig'];
const WORT = { null: 0, ein: 1, eins: 1, zwo: 2, zehn: 10, elf: 11, zwölf: 12, dreizehn: 13, vierzehn: 14, fünfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19, dreissig: 30 };
for (let n = 2; n < 60; n++) { const e = n % 10, z = (n - e) / 10; if (!z) WORT[EINER[e]] = n; else if (z > 1) WORT[(e ? `${EINER[e]}und` : '') + ZEHNER[z]] = n; }
const ZAHL = `\\d{1,2}|${Object.keys(WORT).sort((a, b) => b.length - a.length).join('|')}`, zahl = (w) => (/^\d/.test(w) ? Number(w) : WORT[w.toLowerCase()]);
const MENGE = '(?:euro|cent|prozent|grad|minuten?|stunden?|tagen?|tage|wochen?|monaten?|monate|jahren?|jahre|kilo|gramm|liter|meter|zentimeter|dinge|sachen|leute|mal)(?![\\p{L}])';
const TEIL = '(?:(?:am|in\\s+der)\\s+)?(?:vormittags?|nachmittags?|mittags?|abends?|nachts?|früh|morgens)|am\\s+morgen', VORN = '(?<![\\p{L}\\d.:,])', HINTEN = '(?![\\p{L}\\d])';
const ZEIT = new RegExp([
  `${VORN}(?:(?<vor>${TEIL})\\s+)?(?<um>um\\s+)?(?:`,
  `(?<viertel>dreiviertel|viertel)\\s+(?<vn>vor\\s+|nach\\s+)?(?<vh>${ZAHL})|(?<mz>${ZAHL})\\s+(?:minuten\\s+)?(?<mn>vor|nach)\\s+(?<mhalb>halb\\s+)?(?<mh>${ZAHL})|halb\\s+(?<halb>${ZAHL})|`,
  `(?<h>${ZAHL})(?:[:.](?<m>\\d{2}))?(?:\\s*(?<uhr>uhr)(?:\\s+(?<um2>${ZAHL})${HINTEN}(?!\\s+${MENGE}))?)?`,
  `)(?:\\s*(?<uhr2>uhr))?${HINTEN}(?:\\s+(?<nach>${TEIL})${HINTEN})?` ].join(''), 'giu');
/** Hinter der Zahl steht, was gekauft oder gebacken wird: „um acht Brötchen zu kaufen“. Dann bleibt die Zahl auch im Titel stehen. */
const SACHE = /^\s+\p{Lu}[\s\S]*(?:kauf|hol|besorg|bestell|back|mitbring|mitzubring|mitnehm|mitzunehm|einpack|einzupack)/u;
/** „von acht bis zehn Uhr“, „zwischen 8 und 9 Uhr“, „8-10 Uhr“: der Anfang ist die Uhrzeit, die Spanne bleibt wörtlich im Titel stehen. */
const EINE = (n) => `(?<t${n}>(?:halb\\s+)?(?:${ZAHL})(?:[:.]\\d{2})?)${HINTEN}(?:\\s*(?<u${n}>uhr)(?:\\s+(?<m${n}>${ZAHL})${HINTEN})?)?(?:\\s+(?<teil${n}>${TEIL})${HINTEN})?`;
const SPANNE = new RegExp(`${VORN}(?:(?<vor>${TEIL})\\s+)?(?:(?<von>von|zwischen)\\s+)?${EINE(1)}\\s*(?:bis|und|-|–)\\s*${EINE(2)}(?![.:]?\\d|\\.\\s?\\d)`, 'giu');
/** Die Tageszeit am Tag („heute Abend“, „Samstagnacht“) oder irgendwo vor der Uhrzeit. */
const AMTAG = new RegExp(`(?<!\\p{L})(?:heute|morgen|${WT})\\s*(vormittag|nachmittag|mittag|abend|nacht|früh|morgen)${HINTEN}`, 'iu'), DAVOR = new RegExp(`(?<!\\p{L})(am\\s+(?:abend|nachmittag|vormittag|morgen)|abends|nachmittags|vormittags|morgens|nachts|früh)${HINTEN}`, 'iu');
/** Gesagte Stunde → gemeinte. Ohne Tageszeit gelten eins bis vier und „halb drei“ (wie im Kern) als Nachmittag, jede andere Stunde wie gesagt. `tags`: gehört zum Tag danach (zwölf Uhr nachts). */
function gemeint(h, { teil = '', amTag = '', halb = false, fest = false }) {
  teil = teil.toLowerCase(); const spaet = /abend|nacht/.test(teil) && !/nachmittag/.test(teil); let tags = 0;
  if (spaet) { if (h === 12 || h === 0) { tags = h === 12 || amTag ? 1 : 0; h = 0; } else if (h < (/abend/.test(teil) ? 4 : 6)) tags = amTag ? 1 : 0; else if (h < 12 && (/abend/.test(teil) || h > 8)) h += 12; }
  else if (/nachmittag/.test(teil) ? h < 12 : /^(?:am\s+)?mittag/.test(teil) ? h < 4 : !teil && !fest && h > 0 && (halb ? h < 7 : h < 5)) h += 12;
  return { h, tags };
}
const amTagVon = (s) => AMTAG.exec(s)?.[1] || '', teilVon = (s, bis) => amTagVon(s) || DAVOR.exec(s.slice(0, bis))?.[1] || '', MENGT = new RegExp(`^\\s+${MENGE}`, 'iu');
const lies = (w) => { const halb = /^halb\s+/i.test(w), [h, m] = w.replace(/^halb\s+/i, '').split(/[:.]/); return halb ? { h: zahl(h) - 1 || 12, m: 30, halb } : { h: zahl(h), m: m ? Number(m) : 0, halb }; };
function spanne(s, termin) {
  for (const x of s.matchAll(SPANNE)) {
    const g = x.groups, danach = s.slice(x.index + x[0].length), uhr = g.u1 || g.u2; if (MENGT.test(danach) && !g.u2 || !uhr && !(g.von && (termin || g.teil1 || g.teil2 || g.vor || teilVon(s, x.index)))) continue;
    const a = lies(g.t1), b = lies(g.t2); if (g.m1) a.m = zahl(g.m1); if (!(a.h <= 23 && b.h <= 24 && a.m <= 59)) continue;
    const teil = g.teil1 || g.vor || (a.h < b.h && g.teil2) || teilVon(s, x.index), { h, tags } = gemeint(a.h, { teil, amTag: amTagVon(s), halb: a.halb, fest: /^0/.test(g.t1) || b.h > 12 });
    return { h, m: a.m, tags, von: x.index, bis: x.index + x[0].length, spanne: x[0].slice(g.vor ? x[0].search(/\s/) : 0).trim() };
  }
  return null;
}
/** Die erste Uhrzeit einer Zeile: { h, m, tags, von, bis, lassen } oder null. Nie geraten: eine Menge („um zwei Euro“) und „sich um drei Blumen kümmern“ sind keine. */
function uhrzeit(s) {
  for (const x of s.matchAll(ZEIT)) {
    const g = x.groups, uhr = !!(g.uhr || g.uhr2), danach = s.slice(x.index + x[0].length); if (!g.um && !uhr) continue;
    if (g.h && !uhr && (/^ein$/i.test(g.h) || MENGT.test(danach) || /kümmer/i.test(danach))) continue;
    let h, m = 0, bis = x.index + x[0].length, lassen = !g.um && /(?<!\p{L})(?:ab|bis|gegen|vor|nach|seit|etwa|circa|ca\.)\s+$/iu.test(s.slice(0, x.index));   /* „ab acht Uhr“ bleibt ganz */
    if (g.viertel) { h = zahl(g.vh); const drei = /^drei/i.test(g.viertel); if (drei && g.vn) continue; if (/^nach/i.test(g.vn || '')) m = 15; else { h--; m = drei || g.vn ? 45 : 15; } }
    else if (g.mh) { const mi = zahl(g.mz); if (mi > 29) continue; h = zahl(g.mh); m = g.mhalb ? -30 : 0; m += /^nach/i.test(g.mn) ? mi : -mi; if (m < 0) { h--; m += 60; } }
    else if (g.halb) { h = zahl(g.halb) - 1; m = 30; }
    else { h = zahl(g.h); m = g.m ? Number(g.m) : 0; if (g.um2) { if (!g.nach && SACHE.test(danach)) bis = x.index + x[0].search(/uhr/iu) + 3; else m = zahl(g.um2); } else if (!uhr && !g.nach) lassen = SACHE.test(danach); }
    if (h === -1 || (h === 0 && !g.h)) h = 12; if (!(h >= 0 && h <= 23 && m >= 0 && m <= 59)) continue;
    return { ...gemeint(h, { teil: g.vor || g.nach || teilVon(s, x.index), amTag: amTagVon(s), halb: !!g.halb, fest: /^0/.test(g.h || '') }), m, von: x.index, bis, lassen };
  }
  return null;
}
/* ---------- Mehrere Tage: „vom 5. bis 8. Februar“, „vom fünften bis zum achten Februar“, „von Freitag 18 Uhr bis Sonntag“. Der Anfang ist der Tag, die Spanne bleibt wörtlich im Titel. ---------- */
const MONATE = MON.split('|'), ORD = { erst: 1, dritt: 3, siebt: 7, siebent: 7, acht: 8, dreissigst: 30, einunddreissigst: 31 };
for (const [w, n] of Object.entries(WORT)) if (n > 1 && n < 32 && !['zwo', 'drei', 'sieben', 'acht'].includes(w)) ORD[w + (n < 20 ? 't' : 'st')] = n;
const ORDNUNG = `(?:${Object.keys(ORD).sort((a, b) => b.length - a.length).join('|')})e[nrsm]?${HINTEN}`, tagZahl = (w) => (/^\d/.test(w) ? parseInt(w, 10) : ORD[w.toLowerCase().replace(/e[nrsm]?$/, '')]);
const WANN = `(?:(?:nächste[rnm]?|kommende[rnm]?|diese[rnm]?)\\s+)?(?:heute|übermorgen|morgen|${WT})(?:\\s*(?:früh|vormittag|nachmittag|mittag|abend|nacht|morgen))?${HINTEN}`;
const DATUM = (n) => `(?:(?:${WT}),?\\s+(?:de[mn]\\s+)?)?(?<d${n}>\\d{1,2}(?:\\.|(?=\\s*(?:bis\\s|und\\s|-|–|(?:${MON})${HINTEN})))|${ORDNUNG})(?:\\s*(?<mon${n}>${MON})${HINTEN}(?:\\s+(?<j${n}>20\\d{2})${HINTEN})?|(?<=\\d\\.)\\s?(?<mz${n}>\\d{1,2})(?![\\d:])(?:\\.\\s?(?<jl${n}>20\\d{2})(?!\\d)|\\.(?<jk${n}>\\d{2})(?![\\d.:])|\\.)?(?!\\s*uhr))?(?!\\d)`;
const STUNDE = `(?:halb\\s+)?(?:${ZAHL})(?:[:.]\\d{2})?`, DAZU = (n) => `(?<z${n}>,?\\s+(?:um\\s+${STUNDE}${HINTEN}(?:\\s*uhr(?:\\s+(?:${ZAHL}))?${HINTEN})?|${STUNDE}\\s*uhr(?:\\s+(?:${ZAHL}))?${HINTEN})(?:\\s+(?:${TEIL})${HINTEN})?)?`;
const TAGE = new RegExp(`${VORN}(?:(?<vor>vom|von|zwischen|am|ab)\\s+(?:de[mn]\\s+)?)?(?:${DATUM(1)}|(?<w1>${WANN}))${DAZU(1)},?\\s*(?<bis>bis(?:\\s+(?:einschließlich|zum|den|am))*|und(?:\\s+de[mn])?|-|–)\\s*(?<zweiter>(?:${DATUM(2)}|(?<w2>${WANN}))${DAZU(2)})`, 'giu');
const DATUMSWORT = new RegExp(`(?<![\\p{L}\\d])(${ORDNUNG})(?=\\s+(?:${MON})${HINTEN})`, 'giu'), ziffer = (s) => s.replace(DATUMSWORT, (w) => `${tagZahl(w)}.`);   /* „am fünften Februar“ wie „am 5. Februar“ */
/** Die erste Spanne aus Tagen: { von, bis, anfang, spanne } oder null. `anfang` so, wie der Kern ihn liest; leer, wenn es den Tag nicht gibt. */
function tage(s, jetzt, wunsch) {
  for (const x of s.matchAll(TAGE)) {
    const g = x.groups, mon = (n) => (g[`mon${n}`] ? MONATE.indexOf(g[`mon${n}`].toLowerCase()) + 1 : Number(g[`mz${n}`]) || 0), jahr = (n) => Number(g[`j${n}`] || g[`jl${n}`]) || (g[`jk${n}`] ? 2000 + Number(g[`jk${n}`]) : 0);
    if (/^und/i.test(g.bis) && !/^zwischen$/i.test(g.vor || '')) continue;
    const a = g.d1 && { t: tagZahl(g.d1), m: mon(1), j: jahr(1) }, b = g.d2 && { t: tagZahl(g.d2), m: mon(2), j: jahr(2) };
    if (a && !a.m && !b?.m || b && !b.m && !(a?.m && /\D$/.test(g.d2)) || [a, b].some((d) => d && d.m > 12)) continue;
    const ganz = g.z2 && !g.z1 ? x[0].slice(0, -g.z2.length) : x[0];   /* „vom 5. bis 8. Februar um 9 Uhr“: die Uhrzeit gehört nicht zum Ende */
    let anfang = g.w1 || '';
    if (a) {
      const tag = (j, d) => { const r = new Date(j, d.m - 1, d.t); return r.getMonth() === d.m - 1 && r.getDate() === d.t ? r : null; }, heute = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate());
      const ab = (d, von) => d.j ? tag(d.j, d) : [0, 1, 2, 3, 4].map((n) => tag(von.getFullYear() + n, d)).find((r) => r && r >= von);
      if (b && !a.m) a.m = a.t > b.t ? b.m - 1 || 12 : b.m; else if (b && !b.m) b.m = b.t < a.t ? a.m % 12 + 1 : a.m;
      let r = null;
      if (!b || a.j) r = ab(a, heute);
      else if (!(a.m === b.m && a.t > b.t)) { const ende = ab(b, heute); r = ende && [0, 1, 2, 3, 4].map((n) => tag(ende.getFullYear() - n, a)).find((q) => q && q <= ende); if (r && !b.j && wunsch && r < heute) r = heute; }   /* läuft sie schon, ist die laufende gemeint; erinnern kann man erst ab heute */
      anfang = r ? `${r.getDate()}. ${gross(MONATE[r.getMonth()])} ${r.getFullYear()}` : '';
    }
    /* „von morgen bis Sonntag“: „morgen“ stimmt im Titel schon am nächsten Tag nicht mehr, der Eintrag steht ja an dem Tag */
    return { von: x.index, bis: x.index + ganz.length, anfang: anfang && anfang + (g.z1 || ''), wort: ganz, spanne: /^(?:heute|morgen|übermorgen)/i.test(g.w1 || '') ? `bis ${ganz.slice(x[0].length - g.zweiter.length)}` : ganz };
  }
  return null;
}
const ANDERER = [WEG[0], WEG[1], WEG[2], WEG[5]], PLATZ = '\uE000';
/** Der Rest ohne Zeitangabe: „Erinnere mich morgen um 9 Uhr, Jens anzurufen“ → „Jens anrufen“. */
export function kern(text, zeitWeg = false) {
  let [erste, ...rest] = text.trim().split('\n');
  let s = erste.replace(/^\s*(?:bitte\s+)?(?:erinnerung|erinnere?\s+mich)(?:\s+(?:bitte|daran))*\s*[:,]?\s*/iu, '').replace(TERMIN, '').replace(/^\s*[:,]\s*/, '').replace(/^\s*(?:hinzu|ein|eintragen)(?=\s|[:,])/iu, '');
  for (const w of zeitWeg ? WEG.filter((w) => !UHR.includes(w)) : WEG) s = s.replace(w, ' ');
  s = s.replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').replace(/^[\s,:;.-]+|[\s,:;.-]+$/g, '').replace(/^(?:daran|an|dass|bitte)(?=[\s,])[\s,]*/iu, '').replace(/^dass\s+/iu, '').replace(/^ich\s+/iu, '')
    .replace(/(\p{L}+?)zu(rufen|holen|geben|sagen|melden|schicken|kaufen|bringen|räumen|nehmen|stellen)$/u, '$1$2');
  return [gross(s), ...rest].filter((x, i) => i || x).join('\n');
}
/** { art, t, tag, zeit, fehlt } oder null (eine gewöhnliche Notiz). `fehlt`: ohne Tag gesagt, der Mensch muss ihn nennen. */
export function deute(gesagt, jetzt = new Date()) {
  const termin = TERMIN.test(gesagt), wunsch = WUNSCH.test(gesagt); if (TAGEBUCH.test(gesagt)) return { art: 'Tagebuch', t: gross(gesagt.replace(TAGEBUCH, '').trim()), tag: '', zeit: '' };
  /* `gesagt` bleibt, wie es ist. Nur zum Lesen: dieselbe Zeile, die Uhrzeit so geschrieben, wie der Kern sie versteht; alles andere nach „um“ ist keine Zeit. */
  let [zeile, ...rest] = gesagt.split('\n'); const sp = tage(zeile, jetzt, wunsch && !termin); let davor = zeile, danach = '', inhalt = false;
  /* Ist noch ein anderer Tag genannt („erinnere mich morgen an den Urlaub vom 5. bis 8. Februar“), gehört die Spanne zum Text und bleibt an ihrem Platz. */
  if (sp) { davor = zeile.slice(0, sp.von); danach = zeile.slice(sp.bis); const wo = ziffer(termin ? davor : `${davor} | ${danach}`); inhalt = !sp.anfang || ANDERER.some((w) => wo.search(w) >= 0); }
  zeile = sp ? `${ziffer(davor)}${inhalt ? PLATZ : ` ${sp.anfang} `}${ziffer(danach)}` : ziffer(zeile);
  const u = spanne(zeile, termin) || uhrzeit(zeile), ohneUm = (s) => s.replace(/(?<![\p{L}\d])um(?=\s+(?:halb\s|\d))/giu, 'mit').replace(new RegExp(`(${WT})(abend|nachmittag|vormittag|mittag|nacht)${HINTEN}`, 'giu'), '$1 $2').replace(new RegExp(`(heute|${WT})\\s*morgen${HINTEN}`, 'giu'), '$1 früh');
  const mit = (zeit) => [u ? `${ohneUm(zeile.slice(0, u.von))} um ${zeit} Uhr ${ohneUm(zeile.slice(u.bis))}` : ohneUm(zeile), ...rest].join('\n'), lesen = (x) => tagAusText(termin && !wunsch ? `erinnere mich ${x}` : x, jetzt);
  const text = mit(u ? `${u.h}:${String(u.m).padStart(2, '0')}` : ''), d = lesen(text);
  const titel = () => { const [a, ...b] = (kern([u && !u.lassen ? `${zeile.slice(0, u.von)} ${zeile.slice(u.bis)}` : zeile, ...rest].join('\n'), true) || (termin ? 'Termin' : 'Erinnerung')).split('\n'); return [[inhalt ? gross(a.replace(PLATZ, sp.wort)) : a, sp && !inhalt && sp.spanne, u?.spanne].filter(Boolean).join(', '), ...b].join('\n'); };
  const genannt = !u || lesen(mit('0:00'))?.tag === lesen(mit('23:59'))?.tag;
  /* Zwölf Uhr nachts ist schon der Tag danach. Nur bei einem genannten Tag: ohne ihn nimmt der Kern von selbst die nächste Mitternacht. In der Nacht selbst gesagt, ist „heute Nacht um zwei“ noch heute. */
  if (d && u?.tags && genannt && !(d.tag === ortsDatum(jetzt) && jetzt.getHours() < 6 && u.h * 60 + u.m > jetzt.getHours() * 60 + jetzt.getMinutes())) { const [j, mo, t] = d.tag.split('-').map(Number); d.tag = ortsDatum(new Date(j, mo - 1, t + 1)); }
  if (!termin && !wunsch && !d) return null;
  if (termin && !wunsch && !genannt) return { art: 'Termin', t: titel(), tag: '', zeit: d.zeit, fehlt: true };   /* nur eine Uhrzeit: nach dem Tag fragt die App */
  const ohne = (termin || wunsch) && !d?.zeit && !WEG.some((w) => { w.lastIndex = 0; return w.test(text); });
  return { art: termin ? 'Termin' : 'Erinnerung', t: titel(), tag: ohne || !d ? '' : d.tag, zeit: d?.zeit || (ohne || termin ? '' : '09:00'), ...(ohne || !d ? { fehlt: true } : {}) };
}
export { ortsDatum };

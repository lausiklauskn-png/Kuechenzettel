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
/** Die erste Uhrzeit einer Zeile: { h, m, von, bis, lassen } oder null. Nie geraten: eine Menge („um zwei Euro“) und „sich um drei Blumen kümmern“ sind keine. */
function uhrzeit(s) {
  for (const x of s.matchAll(ZEIT)) {
    const g = x.groups, uhr = !!(g.uhr || g.uhr2), danach = s.slice(x.index + x[0].length); if (!g.um && !uhr) continue;
    if (g.h && !uhr && (/^ein$/i.test(g.h) || new RegExp(`^\\s+${MENGE}`, 'iu').test(danach) || /kümmer/i.test(danach))) continue;
    let h, m = 0, bis = x.index + x[0].length, lassen = false;
    if (g.viertel) { h = zahl(g.vh); const drei = /^drei/i.test(g.viertel); if (drei && g.vn) continue; if (/^nach/i.test(g.vn || '')) m = 15; else { h--; m = drei || g.vn ? 45 : 15; } }
    else if (g.mh) { const mi = zahl(g.mz); if (mi > 29) continue; h = zahl(g.mh); m = g.mhalb ? -30 : 0; m += /^nach/i.test(g.mn) ? mi : -mi; if (m < 0) { h--; m += 60; } }
    else if (g.halb) { h = zahl(g.halb) - 1; m = 30; }
    else { h = zahl(g.h); m = g.m ? Number(g.m) : 0; if (g.um2) { if (!g.nach && SACHE.test(danach)) bis = x.index + x[0].search(/uhr/iu) + 3; else m = zahl(g.um2); } else if (!uhr && !g.nach) lassen = SACHE.test(danach); }
    if (h === -1 || (h === 0 && (g.halb || g.viertel))) h = 12; if (!(h >= 0 && h <= 23 && m >= 0 && m <= 59)) continue;
    /* Tageszeit: direkt daneben („acht Uhr abends“) oder am Tag („heute Abend um acht“). Ohne sie gelten eins bis vier und „halb drei“ (wie im Kern) als Nachmittag, jede andere Stunde wie gesagt. */
    const teil = (g.vor || g.nach || new RegExp(`(?<!\\p{L})(?:heute|morgen|${WT})\\s*(vormittag|nachmittag|mittag|abend|nacht|früh|morgen)${HINTEN}`, 'iu').exec(s)?.[1] || new RegExp(`(?<!\\p{L})(am\\s+(?:abend|nachmittag|vormittag|morgen)|abends|nachmittags|vormittags|morgens|nachts|früh)${HINTEN}`, 'iu').exec(s.slice(0, x.index))?.[1] || '').toLowerCase();
    if (/abend/.test(teil) ? h >= 4 && h < 12 : /nachmittag/.test(teil) ? h < 12 : /^(?:am\s+)?mittag/.test(teil) ? h < 4 : !teil && h > 0 && !/^0/.test(g.h || '') && (g.halb ? h < 7 : h < 5)) h += 12;
    return { h, m, von: x.index, bis, lassen };
  }
  return null;
}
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
  const [zeile, ...rest] = gesagt.split('\n'), u = uhrzeit(zeile), ohneUm = (s) => s.replace(/(?<![\p{L}\d])um(?=\s+(?:halb\s|\d))/giu, 'mit').replace(new RegExp(`(${WT})(abend|nachmittag|vormittag|mittag|nacht)${HINTEN}`, 'giu'), '$1 $2').replace(new RegExp(`(heute|${WT})\\s*morgen${HINTEN}`, 'giu'), '$1 früh');
  const text = [u ? `${ohneUm(zeile.slice(0, u.von))} um ${u.h}:${String(u.m).padStart(2, '0')} Uhr ${ohneUm(zeile.slice(u.bis))}` : ohneUm(zeile), ...rest].join('\n');
  const d = tagAusText(termin && !wunsch ? `erinnere mich ${text}` : text, jetzt); if (!termin && !wunsch && !d) return null;
  const ohne = (termin || wunsch) && !d?.zeit && !WEG.some((w) => { w.lastIndex = 0; return w.test(text); });
  const t = kern([u && !u.lassen ? `${zeile.slice(0, u.von)} ${zeile.slice(u.bis)}` : zeile, ...rest].join('\n'), true);
  return { art: termin ? 'Termin' : 'Erinnerung', t: t || (termin ? 'Termin' : 'Erinnerung'), tag: ohne || !d ? '' : d.tag, zeit: d?.zeit || (ohne || termin ? '' : '09:00'), ...(ohne || !d ? { fehlt: true } : {}) };
}
export { ortsDatum };

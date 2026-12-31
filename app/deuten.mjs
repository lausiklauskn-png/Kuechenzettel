/* Was ein Satz meint: Erinnerung, Termin oder Notiz. Tag und Uhrzeit liest der Kern des Rezeptbuchs (kern/zeit/tag.mjs, dort aus der Familienakte). Reine Rechnung, in Node geprüft. */
import { tagAusText, ortsDatum } from '../kern/zeit/tag.mjs';
const TERMIN = /^\s*(?:bitte\s+)?(?:(?:ein(?:en)?\s+)?(?:neue[rn]?\s+)?termin|trag\w*\s+(?:einen\s+)?termin)(?=$|[\s:,])/iu, WUNSCH = /erinner|nicht vergessen|denk\w*\s+(?:mich\s+)?(?:da|d)?ran/i, TAGEBUCH = /^\s*tagebuch(?:eintrag)?\s*[:,]?\s*/iu;
const WT = 'montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag', MON = 'januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember', GR = '(?![\\p{L}\\d])';
const WEG = [
  new RegExp(`(?<![\\p{L}\\d])(?:(?:am|den|für|ab)\\s+)?(?:(?:nächste[rn]?|kommende[rn]?|diese[rn]?)\\s+)?(?:heute|übermorgen|morgen|${WT})(?:\\s+(?:früh|vormittag|nachmittag|abend))?${GR}`, 'giu'),
  new RegExp(`(?<![\\p{L}\\d])(?:am\\s+|den\\s+)?\\d{1,2}\\.?\\s+(?:${MON})(?:\\s+20\\d{2})?${GR}`, 'giu'), /(?<![\p{L}\d.,])(?:am\s+|den\s+)?\d{1,2}\.\s?\d{1,2}\.?(?:\s?\d{2,4})?(?![\p{L}\d])(?!\s*uhr)/giu,
  /(?<![\p{L}\d])(?:um\s+)?\d{1,2}(?:[:.]\d{2})?\s*uhr(?:\s\d{2})?(?![\p{L}\d])/giu, /(?<![\p{L}\d])um\s+(?:halb\s+[\p{L}\d]+|\d{1,2}(?:[:.]\d{2})?)(?![\p{L}\d])/giu,
  /(?<![\p{L}\d])in\s+(?:\d+|einer|einem|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|einer\s+halben)\s+(?:minuten?|stunden?|tag(?:en)?|wochen?)(?![\p{L}])/giu ];
const gross = (s) => (s ? s[0].toLocaleUpperCase('de') + s.slice(1) : s);
/** Der Rest ohne Zeitangabe: „Erinnere mich morgen um 9 Uhr, Jens anzurufen“ → „Jens anrufen“. */
export function kern(text) {
  let [erste, ...rest] = text.trim().split('\n');
  let s = erste.replace(/^\s*(?:bitte\s+)?(?:erinnerung|erinnere?\s+mich)(?:\s+(?:bitte|daran))*\s*[:,]?\s*/iu, '').replace(TERMIN, '').replace(/^\s*[:,]\s*/, '').replace(/^\s*(?:hinzu|ein|eintragen)(?=\s|[:,])/iu, '');
  for (const w of WEG) s = s.replace(w, ' ');
  s = s.replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').replace(/^[\s,:;.-]+|[\s,:;.-]+$/g, '').replace(/^(?:daran|an|dass|bitte)(?=[\s,])[\s,]*/iu, '').replace(/^dass\s+/iu, '').replace(/^ich\s+/iu, '')
    .replace(/(\p{L}+?)zu(rufen|holen|geben|sagen|melden|schicken|kaufen|bringen|räumen|nehmen|stellen)$/u, '$1$2');
  return [gross(s), ...rest].filter((x, i) => i || x).join('\n');
}
/** { art, t, tag, zeit, fehlt } oder null (eine gewöhnliche Notiz). `fehlt`: ohne Tag gesagt, der Mensch muss ihn nennen. */
export function deute(text, jetzt = new Date()) {
  const termin = TERMIN.test(text), wunsch = WUNSCH.test(text); if (TAGEBUCH.test(text)) return { art: 'Tagebuch', t: gross(text.replace(TAGEBUCH, '').trim()), tag: '', zeit: '' };
  const d = tagAusText(termin && !wunsch ? `erinnere mich ${text}` : text, jetzt); if (!termin && !wunsch && !d) return null;
  const ohne = (termin || wunsch) && !d?.zeit && !WEG.some((w) => { w.lastIndex = 0; return w.test(text); });
  return { art: termin ? 'Termin' : 'Erinnerung', t: kern(text) || (termin ? 'Termin' : 'Erinnerung'), tag: ohne || !d ? '' : d.tag, zeit: d?.zeit || (ohne || termin ? '' : '09:00'), ...(ohne || !d ? { fehlt: true } : {}) };
}
export { ortsDatum };

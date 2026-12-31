/* Feste Befehle für das allgemeine Mikrofon, in der App und über anderen Apps: „Neuer Notizzettel …“, „Schreib drauf …“, „Neue Einkaufsliste“, „Neuer Laden …“, „Neues Blatt …“.
 * Fehlt noch etwas, fragt die App; der nächste Satz gilt dann dafür (eine Minute lang, „fertig“ beendet es). */
import { S } from './lage.mjs';
import { erwarte, offeneFrage } from './folge.mjs';
import { ablegen, da, titel } from './notizen.mjs';
import { ladenOeffnen, einkaufSatz } from './einkauf.mjs';
import { aufNeuesBlatt } from './blatt.mjs';
const gross = (s) => (s ? s[0].toLocaleUpperCase('de') + s.slice(1) : s), rein = (s) => (s || '').trim().replace(/^[\s:,.-]+/, '').replace(/^bitte(?![\p{L}])\s*/iu, '').trim();
const letzter = () => da().filter((n) => !n.geraet && /Notiz|Tagebuch/.test(n.art)).sort((a, b) => (b.geaendert || 0) - (a.geaendert || 0))[0];
const TUT = {
  notiz(t) { if (!t) { erwarte({ art: 'notiz' }); return 'Neuer Zettel. Was soll draufstehen?'; } const x = ablegen({ art: 'Notiz', t: gross(t) }); S.ansicht = 'notizen'; return `Neuer Zettel: ${titel(x)}`; },
  drauf(t) { if (!t) { erwarte({ art: 'drauf' }); return 'Was soll noch draufstehen?'; } const n = letzter(); if (!n) return TUT.notiz(t); ablegen({ id: n.id, t: `${n.t}\n${gross(t)}`.trim() }); S.ansicht = 'notizen'; return `Steht jetzt auf „${titel(n)}“: ${gross(t)}`; },
  laden(t) { if (!t) { erwarte({ art: 'laden' }); return 'Für welchen Laden?'; } const l = ladenOeffnen(gross(t.replace(/[.!?]+$/, ''))); erwarte({ art: 'einkauf', laden: l }); S.ansicht = 'einkauf'; return `Zettel für ${l} ist offen. Was fehlt?`; },
  einkauf(t, o) { S.ansicht = 'einkauf'; const a = einkaufSatz(t, o.laden); erwarte({ art: 'einkauf', laden: S.laden }); return a; },
  async blatt(t) { if (!t) { erwarte({ art: 'blatt' }); return 'Neues Blatt. Was soll draufstehen?'; } await aufNeuesBlatt(gross(t)); S.ansicht = 'blatt'; return 'Steht auf einem neuen Notizblatt.'; },
};
const NEU = '(?:(?:mach|leg|öffne|erstelle?|beginne?)\\s+)?(?:(?:mir\\s+)?(?:ein(?:e|en)?|noch\\s+ein(?:e|en)?)\\s+)?neue[rnsm]?\\s+', ENDE = '(?![\\p{L}])(?:\\s+(?:an|auf|anlegen|öffnen|machen))?\\s*[:,.]?\\s*(.*)$', re = (s) => new RegExp('^\\s*' + s + ENDE, 'isu');
const LISTE = [
  [re(NEU + '(?:notiz(?:zettel)?|zettel)'), 'notiz'], [re(NEU + '(?:notiz)?blatt'), 'blatt'], [re(NEU + '(?:laden|geschäft|händler)'), 'laden'], [re(NEU + 'einkaufs?(?:liste|zettel)'), 'liste'],
  [re('(?:notiz\\s+)?(?:drauf\\s?schreiben|schreib(?:e)?\\s+(?:das\\s+)?(?:noch\\s+)?(?:drauf|darauf|dazu|auf\\s+den\\s+(?:letzten\\s+)?(?:notiz)?zettel))'), 'drauf'] ];
export async function befehlDeuter(t, ansicht) {
  if (ansicht) return ''; for (const [muster, art] of LISTE) { const m = muster.exec(t); if (!m) continue; erwarte(null); const rest = rein(m[1]); if (art !== 'liste') return TUT[art](rest);
    const l = /^(?:bei|für|im|in)\s+(?:den\s+|die\s+|das\s+|der\s+|dem\s+)?/i.exec(rest); if (!rest) return TUT.laden(''); if (!l) return TUT.laden(rest); S.ansicht = 'einkauf'; const a = einkaufSatz('Einkaufszettel bei ' + rest.slice(l[0].length)); if (/ist offen/.test(a)) erwarte({ art: 'einkauf', laden: S.laden }); return a; }
  const o = offeneFrage(); if (/^\s*(?:fertig|das war'?s|danke|ende|abbrechen)[.!]?\s*$/i.test(t)) return 'Fertig.'; if (!o) return '';
  if (/^\s*(?:erinner|(?:neuer\s+)?termin(?:\s|:)|notiz(?:\s|:)|tagebuch)/i.test(t)) return ''; return TUT[o.art](rein(t), o);
}

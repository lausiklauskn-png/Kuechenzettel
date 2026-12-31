/* Portemonnaie per Satz: „12,50 Euro beim Bäcker ausgegeben“. Reine Rechnung, in Node geprüft. */
import { zahlWort } from '../kern/modell/einkauf-sprache.mjs';
import { tagAusText, ortsDatum } from '../kern/zeit/tag.mjs';
const WORT = "[\\p{L}]+", BETRAG = /(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(?:€|euro)(?:\s*(?:und\s+)?(\d{1,2})(?![\d.,])(?:\s*cent)?)?/iu, CENT = /(\d{1,2})\s*cent/i;
/** Betrag in Cent aus einem Text („12,50“, „1.250 €“, „-3,2“) oder null. */
export function centAus(t) { let s = String(t ?? '').replace(/[€\s]/g, '').replace(/−/g, '-'); if (/^-?\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g, ''); s = s.replace(',', '.'); if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return null; const [g, k = ''] = s.replace('-', '').split('.'); return (s[0] === '-' ? -1 : 1) * (Number(g) * 100 + Number(k.padEnd(2, '0'))); }
/** Zahlwörter vor „Euro“ und danach („zwölf Euro fünfzig“) werden Ziffern. */
const ziffern = (t) => t.replace(new RegExp(`(${WORT})\\s+(euro|cent)(?![\\p{L}])`, 'giu'), (g, w, e) => { const n = zahlWort(w); return n ? `${n} ${e}` : g; }).replace(new RegExp(`(euro)\\s+(?:und\\s+)?(${WORT})(?=\\s|$|[.,])`, 'giu'), (g, e, w) => { const n = zahlWort(w); return n && n < 100 && n > 9 ? `${e} ${n}` : g; });
export function geldSatz(satz, jetzt = new Date()) {
  const t = ziffern(String(satz).trim()), m = BETRAG.exec(t), k = !m && CENT.exec(t); if (!m && !k) return null;
  const cent = m ? centAus(m[1]) + (m[2] && !/[,]\d/.test(m[1]) ? Number(m[2]) : 0) : Number(k[1]); if (!cent) return null;
  const ein = /eingenommen|bekommen|erhalten|einnahme|verdient|gehalt|lohn|verkauft|erstattet|zurückbekommen/iu.test(t); let r = t.replace((m || k)[0], ' ');
  let tag = ortsDatum(jetzt); const v = /(?<!\p{L})(vorgestern|gestern|heute)(?!\p{L})/iu.exec(r); if (v) { tag = ortsDatum(new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() - ({ gestern: 1, vorgestern: 2 }[v[1].toLowerCase()] || 0))); r = r.replace(v[0], ' '); }
  else { const d = /(?:am\s+)?(\d{1,2})\.\s?(\d{1,2})\.?(?:\s?(20\d{2}))?|am\s+\d{1,2}\.?\s+\p{L}+/iu.exec(r), x = d && tagAusText('erinnere mich ' + d[0], jetzt); if (x) { let [j, mo, ta] = x.tag.split('-').map(Number); if (x.tag > tag && !d[3]) j--; tag = ortsDatum(new Date(j, mo - 1, ta)); r = r.replace(d[0], ' '); } }
  r = r.replace(/(?<!\p{L})(?:ich|habe|hab|wir|haben|noch|bitte|mir|uns|wurden?|sind|ausgabe|einnahme|ausgegeben|bezahlt|gezahlt|gekostet|kostete[nt]?|eingenommen|bekommen|erhalten|verdient|eingekauft|gekauft|trage?|schreibe?|buche?|ein)(?!\p{L})/giu, ' ').replace(/[,;:.!]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
  const ort = /(?:^|\s)(?:bei|beim|für|im|in|von|vom|an|aus|auf|zum|zur)\s+(?:de[nmr]\s+|die\s+|das\s+|eine?[nmr]?\s+)?(.+)$/iu.exec(' ' + r); let titel = (ort ? ort[1] : r).replace(/^(?:die|den|das|der)\s+/i, '').replace(/\s+(?:für|bei|beim|im|in)$/i, '').trim();
  if (ort) { const vor = (' ' + r).slice(0, ort.index).trim(); if (vor && !/^\p{Ll}*$/u.test(vor)) titel = `${vor}, ${titel}`; }
  titel = titel ? titel[0].toLocaleUpperCase('de') + titel.slice(1) : ein ? 'Einnahme' : 'Ausgabe'; return { cent: ein ? cent : -cent, titel: titel.slice(0, 80), am: tag };
}

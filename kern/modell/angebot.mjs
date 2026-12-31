// Küchen-Kern · Angebotspreis an einem Posten (Klaus 30.12.2026: „Mandarinen für 3,99 € … Die Angebote gleich mit hineinlesen und Preise nicht als Stückzahl benennen“).
// Aus dem Gesagten oder Getippten wird { text, preis }: der Preis steht für sich („3,99 €“, „1,99 €/kg“) und ist nie die Zahl des Postens. Ohne erkennbaren Preis bleibt der Text, wie er ist.
const WORT = { ein: 1, eine: 1, einen: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const Z = '(\\d{1,4})(?:\\s*(?:[.,]|komma)\\s*(\\d{1,2}))?', E = '(?:€|euros?\\b|eur\\b)', C = '(?:cents?\\b|ct\\b\\.?)';
const VOR = '(?:(?:zum\\s+preis\\s+von|(?:gerade\\s+)?im\\s+angebot|on\\s+(?:offer|sale)|für|zu|je|à|kosten|kostet|for|at|nur|only)\\s+)*';
const JE = '(?:\\s*(?:/|(?:das|der|die|pro|je|per|a|the)\\s+)\\s*(kilo(?:gramm)?|kg|liter|l|stück|stk|packung|pack|bund|becher|dose|flasche|piece|litre|100\\s*g(?:ramm)?)(?![\\p{L}\\p{N}]))?';
const re = (s) => new RegExp('(^|\\s)' + VOR + s + JE + '(?=$|[\\s,;.!])', 'iu');
/* Der Reihe nach: „3 Euro (und) 99 (Cent)“, „3,99 €“, „€ 3,99“, „99 Cent“, zuletzt ohne Währung, aber mit „für“ davor und zwei Stellen dahinter („für 3,99“) */
const MUSTER = [
  [re(`(\\d{1,4})\\s*${E}\\s*(?:und\\s+|and\\s+)?(\\d{2})(?!\\s*(?:g|kg|gramm|ml|l|stück)\\b)(?:\\s*${C})?`), (m) => [m[2], m[3], m[4]]],
  [re(`${Z}\\s*${E}`), (m) => [m[2], m[3], m[4]]], [re(`€\\s*${Z}`), (m) => [m[2], m[3], m[4]]], [re(`(\\d{1,2})\\s*${C}`), (m) => ['0', m[2].padStart(2, '0'), m[3]]],
  [new RegExp('(^|\\s)(?:für|zu|je|for|at)\\s+(?:nur\\s+|only\\s+)?(\\d{1,4})\\s*(?:[.,]|komma)\\s*(\\d{2})' + JE + '(?=$|[\\s,;.!])', 'iu'), (m) => [m[2], m[3], m[4]]],
];
const EINHEIT = { kilo: 'kg', kilogramm: 'kg', kg: 'kg', liter: 'l', litre: 'l', l: 'l', stück: 'Stück', stk: 'Stück', piece: 'Stück' };
const glatt = (s) => String(s ?? '').replace(/\s+/g, ' ').trim(), gross = (s) => (s ? s[0].toLocaleUpperCase('de') + s.slice(1) : s);
const zahlen = (t) => t.replace(/(^|\s)(\p{L}+)(?=\s+(?:euros?|cents?)\b)/giu, (a, v, w) => (WORT[w.toLowerCase()] ? v + WORT[w.toLowerCase()] : a));
/* Der erste Preis im Text: { von, bis, preis } oder null */
function finden(t) {
  for (const [muster, teile] of MUSTER) { const m = muster.exec(t); if (!m) continue; const [e, c, je] = teile(m), n = Number(e) + Number((c || '0').padEnd(2, '0')) / 100; if (!(n > 0)) continue;
    const u = je && glatt(je).toLowerCase(); return { von: m.index + m[1].length, bis: m.index + m[0].length, preis: `${n.toFixed(2).replace('.', ',')} €${u ? '/' + (EINHEIT[u] || (/^100/.test(u) ? '100 g' : gross(u))) : ''}` }; }
  return null;
}
const ohneAngebot = (t) => glatt(t.replace(/(^|\s)(?:(?:gerade|jetzt|heute|diese\s+woche)\s+)?im\s+angebot(?=$|[\s,.])|(^|\s)on\s+(?:offer|sale)(?=$|[\s,.])/giu, ' ')).replace(/^[\s,;:–-]+|[\s,;:–-]+$/gu, '');
/** „Mandarinen für 3,99 €“ → { text: 'Mandarinen', preis: '3,99 €' } · „Sahnetorte im Angebot“ → { text: 'Sahnetorte', preis: '' } · „3 Zitronen“ bleibt. */
export function preisTeilen(eingabe) {
  const ganz = glatt(eingabe), t = zahlen(ganz), p = finden(t), ohne = ohneAngebot(p ? glatt(t.slice(0, p.von) + ' ' + t.slice(p.bis)) : t);
  if (!ohne) return { text: ganz, preis: '' };   /* nur ein Preis, kein Produkt: nichts wegwerfen */
  return { text: p || ohne !== ganz ? gross(ohne) : ganz, preis: p?.preis || '' };
}
/** Für einen ganzen Satz mit mehreren Sachen: jeder Preis wird zur Marke ¤n¤, damit „und“, „bei Edeka“ und Zahlen darin nichts durcheinanderbringen. */
export function preiseMerken(satz) { let t = zahlen(glatt(satz)), p; const preise = []; while (preise.length < 40 && (p = finden(t))) { t = glatt(`${t.slice(0, p.von)} ¤${preise.length}¤ ${t.slice(p.bis)}`); preise.push(p.preis); } return { text: ohneAngebot(t), preise }; }
/** Die Teile des Satzes mit ihren Preisen. Ein Teil nur aus einem Preis („eine Sahnetorte, für 5 Euro“) gehört zum Teil davor. */
export function preiseVerteilen(teile, preise) { const aus = []; for (const t of teile) { const m = /¤(\d+)¤/.exec(t), text = glatt(t.replace(/¤\d+¤/g, ' ')).replace(/^[\s,;:–-]+|[\s,;:–-]+$/gu, ''), preis = m ? preise[Number(m[1])] : ''; if (text) aus.push({ text: gross(text), preis }); else if (preis && aus.length && !aus[aus.length - 1].preis) aus[aus.length - 1].preis = preis; } return aus; }
/** Von Hand eingetippter Preis („3,99“, „3.99 €“, „1,99 €/kg“): lesbar gemacht, '' bei leer, null, wenn es keiner ist. */
export function preisLesen(eingabe) { const t = glatt(eingabe); if (!t) return ''; const p = preisTeilen('x ' + (/^\d{1,4}(?:[.,]\d{1,2})?$/.test(t) ? t + ' €' : t)); return p.preis && p.text === 'X' ? p.preis : null; }

// Küchen-Kern · Einkaufsliste per Sprache (Klaus 29.12.2026: „füge 10 Eier hinzu … ordne einem neuen Laden zu oder dem bestimmten Laden, den ich angeklickt habe“).
// Reine Textlogik ohne KI und ohne Netz: aus einem gesprochenen (oder getippten) Satz werden Aufträge für die Liste.
// Was kein Befehl ist, gilt als Posten („10 Eier und Milch“). Die Befehlswörter gibt es auf Deutsch und Englisch; in den übrigen Sprachen wird jeder Satz
// ein Posten. Lädt erst mit dem Mikrofon der Liste.
import { stamm } from './einkauf.mjs';
import { preiseMerken, preiseVerteilen } from './angebot.mjs';

/* Gesprochene Menge (Klaus 30.12.2026: „Wenn ich zum Beispiel sage einmal Kartoffeln, wird das einmal oder 1 nicht erkannt“): „einmal“, „zwei mal“, „3x“, „fünfhundert Gramm“, „ein halbes Kilo“, „anderthalb Liter“,
   „ein Dutzend“; auch hinten („Kartoffeln zwei Kilo“, „Butter einmal“). „eine Gurke“ ist 1 Gurke. „ein paar Bananen“ hat keine Zahl. */
const EINS = { ein: 1, eins: 1, eine: 1, einen: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12, sechzehn: 16, siebzehn: 17 }, ZEHNER = { zwanzig: 20, dreißig: 30, dreissig: 30, vierzig: 40, fünfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 };
const EN = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100, once: 1, twice: 2 };
const eigen = (o, k) => (Object.hasOwn(o, k) ? o[k] : null);
/** Ein deutsches Zahlwort bis 9999 → Zahl, sonst null. */
export function zahlWort(w) {
  const k = String(w).toLocaleLowerCase('de'), e = eigen(EINS, k) ?? eigen(ZEHNER, k); if (e !== null) return e; let m;
  if ((m = /^(.*?)tausend(?:und)?(.*)$/.exec(k))) { const a = m[1] ? zahlWort(m[1]) : 1, b = m[2] ? zahlWort(m[2]) : 0; return a !== null && a < 10 && b !== null && b < 1000 ? a * 1000 + b : null; }
  if ((m = /^(.*?)hundert(?:und)?(.*)$/.exec(k))) { const a = m[1] ? zahlWort(m[1]) : 1, b = m[2] ? zahlWort(m[2]) : 0; return a !== null && a < 10 && b !== null && b < 100 ? a * 100 + b : null; }
  if ((m = /^(.+)und(.+)$/.exec(k))) { const a = eigen(EINS, m[1]), b = eigen(ZEHNER, m[2]); return a !== null && a < 10 && b !== null ? a + b : null; }
  if ((m = /^(.+)zehn$/.exec(k))) { const a = eigen(EINS, m[1]); return a !== null && a > 2 && a < 10 ? 10 + a : null; }
  return null;
}
const MASSWORT = '(?:g|kg|gramm|kilo(?:gramm)?|pfund|ml|cl|l|liter|stück|dosen?|packung(?:en)?|päckchen|gläser|glas|flaschen?|becher|bund|beutel|tüten?|tafeln?|köpfe|kopf|kisten?|kästen|kasten|rollen?|netze?|scheiben?|kilos?|litres?|liters?|pounds?|packs?|cans?|jars?|bottles?|bunch(?:es)?|bags?|box(?:es)?)';
/** Zahl am Anfang eines Postens → [Zahl als Text, Rest, mit „mal“ gesagt] oder null. */
function zahlVorn(t, sprache) {
  let m = /^(\d+(?:[.,]\d+)?)\s*(x|×|mal|times)\s+(\S.*)$/iu.exec(t); if (m) return [m[1], m[3], true];
  if ((m = /^(\d+(?:[.,]\d+)?|[½¼¾])\s+(\S.*)$/u.exec(t))) return [m[1], m[2], false];
  if (sprache === 'en') {
    if ((m = /^(?:a\s+)?half\s+(a\s+)?dozen\s+(\S.*)$/i.exec(t))) return ['6', m[2], false]; if ((m = /^(?:(\p{L}+)\s+)?dozen\s+(\S.*)$/iu.exec(t))) { const n = m[1] ? eigen(EN, m[1].toLowerCase()) : 1; if (n) return [String(n * 12), m[2], false]; }
    if ((m = /^(?:a\s+)?half\s+(?:an?\s+)?(\S.*)$/i.exec(t))) return ['½', m[1], false]; if ((m = /^an?\s+(?:few|couple(?:\s+of)?|bit\s+of)\s+(\S.*)$/i.exec(t))) return ['', m[1], false];
    m = /^(\p{L}+)\s+(times\s+)?(\S.*)$/iu.exec(t); const n = m && eigen(EN, m[1].toLowerCase()); return n ? [String(n), m[3], !!m[2] || /^(?:once|twice)$/i.test(m[1])] : null;
  }
  if (sprache !== 'de') return null;
  if ((m = /^(?:ein(?:e|en)?\s+)?(?:paar|bisschen|wenig)\s+(\S.*)$/i.exec(t))) return ['', m[1], false];
  if ((m = /^(?:ein\s+)?halbes\s+dutzend\s+(\S.*)$/i.exec(t))) return ['6', m[1], false]; if ((m = /^(?:(\p{L}+|\d+)\s+)?dutzend\s+(\S.*)$/iu.exec(t))) { const n = m[1] ? Number(m[1]) || zahlWort(m[1]) : 1; if (n) return [String(n * 12), m[2], false]; }
  if ((m = /^(?:ein(?:e|en)?\s+)?(?:halbe[ns]?|halber)\s+(\S.*)$/i.exec(t))) return ['½', m[1], false]; if ((m = /^(?:anderthalb|eineinhalb|einundeinhalb)\s+(\S.*)$/i.exec(t))) return ['1 ½', m[1], false];
  if ((m = /^(\p{L}+?)(?:und)?einhalb\s+(\S.*)$/iu.exec(t))) { const n = zahlWort(m[1]); if (n) return [`${n} ½`, m[2], false]; }
  if ((m = /^dreiviertel\s+(\S.*)$/i.exec(t))) return ['¾', m[1], false]; if ((m = new RegExp(`^(?:ein(?:en)?\\s+)?viertel\\s+(${MASSWORT}\\s+\\S.*)$`, 'iu').exec(t))) return ['¼', m[1], false];
  if ((m = /^(\p{L}+?)\s?mal\s+(\S.*)$/iu.exec(t))) { const n = zahlWort(m[1]); if (n) return [String(n), m[2], true]; }
  m = /^(\p{L}+)\s+(\S.*)$/u.exec(t); const n = m && zahlWort(m[1]); return n ? [String(n), m[2], false] : null;
}
const MIT_MASS = new RegExp(`^${MASSWORT}\\s+\\S`, 'iu');
function mengeVorn(t, sprache) {
  let z = zahlVorn(t, sprache);
  if (!z) { /* hinten genannt: nur mit „mal“ oder einem Maß, sonst gehörte die Zahl zum Namen („Vitamin B 12“) */
    const h = /^(\S.*?)\s+((?:\S+\s+){0,3}\S+)$/u.exec(t), w = t.split(' '); if (!h) return t;
    for (let i = 1; i < w.length; i++) { const vorn = w.slice(0, i).join(' '), y = zahlVorn(w.slice(i).join(' ') + ' §', sprache); if (!y || !y[0]) continue; const r = y[1].replace(/\s*§$/, ''); if (y[2] ? !r : new RegExp(`^${MASSWORT}$`, 'iu').test(r)) return `${y[0]} ${r ? r + ' ' : ''}${vorn}`; }
    return t; }
  let rest = z[1].replace(/^(?:bitte|noch|please|more)\s+(?=\S)/i, ''); if (!z[0]) return rest;
  if (z[2]) { const innen = zahlVorn(rest, sprache); if (innen?.[0]) { if (z[0] === '1') return mengeVorn(rest, sprache); return innen[0] === '1' && MIT_MASS.test(innen[1]) ? `${z[0]} ${innen[1]}` : `${z[0]} x ${innen[0]} ${innen[1]}`; } }
  return `${z[0]} ${rest}`;
}
const glatt = (s) => String(s ?? '').replace(/[„“”"»«]/g, '').replace(/\s+/g, ' ').trim();
const klein = (s) => glatt(s).toLocaleLowerCase('de').replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim();
const erstesGross = (s) => (s ? s[0].toLocaleUpperCase('de') + s.slice(1) : s);

/** Den gemeinten Laden finden: gleicher Name, sonst ein Teil davon ab vier Buchstaben („Fisch“ → „Fischladen“), aber nur, wenn es genau einer ist. */
export function ladenFinden(gesagt, laeden) {
  const g = klein(gesagt).replace(/^(?:laden|geschäft|shop|store) /, ''); if (!g) return null;
  const gleich = laeden.find((l) => klein(l) === g); if (gleich) return gleich;
  const nah = g.length < 4 ? [] : laeden.filter((l) => { const k = klein(l); return k.includes(g) || (k.length >= 4 && g.includes(k)); });
  return nah.length === 1 ? nah[0] : null;
}
/** Name eines Postens ohne Menge: „10 Eier“ → „eier“, „2 Liter Milch“ → „milch“. */
const MASS = /^(?:(?:ca|etwa) )?(?:\d+ ?[½¼¾]|\d+(?:[.,]\d+)?(?:\/\d+)?|ein(?:e|en|er)?|an?|½|¼|¾)? ?(?:(?:g|kg|gramm|kilo|kilogramm|ml|cl|l|liter|litre|el|tl|stück|stueck|dosen?|packungen|packung|päckchen|pck|gläser|glas|flaschen?|becher|bund|beutel|tüten?|tafeln?|köpfe|kopf|kisten?|kästen|kasten|rollen?|netze?|scheiben?|pfund|cans?|bottles?|packs?|jars?|bunch) )?(?:of )?/u;
export const postenName = (t) => { const k = klein(t), o = k.replace(MASS, ''); return stamm(o || k); };
/** Die Zeile der Liste, die gemeint ist. zeilen: [{ schluessel, name }]. Erst der gleiche Name, dann ein ganzes Wort darin – nur, wenn es eindeutig ist. */
export function zeileFinden(zeilen, gesagt) {
  const g = postenName(String(gesagt).replace(/^(?:der|die|das|den|dem|the) /i, '')); if (!g) return null;
  const gleich = zeilen.filter((z) => postenName(z.name) === g); if (gleich.length) return gleich[0];
  const nah = zeilen.filter((z) => klein(z.name).split(' ').some((w) => stamm(w) === g)); return nah.length === 1 ? nah[0] : null;
}
/** „10 Eier, Milch und zwei Liter Saft“ → drei Posten. „1,5 Liter“ bleibt ganz. */
export function postenTeilen(text, sprache = 'de') {
  const und = sprache === 'de' ? /\s+(?:und|sowie)\s+(?:noch\s+|auch\s+)?/i : sprache === 'en' ? /\s+and\s+(?:also\s+)?/i : null;
  return glatt(text).split(/\s*[;\n]\s*|\s*,(?!\d)\s*/).flatMap((t) => (und ? t.split(und) : [t]))
    .map((t) => glatt(t).replace(/^(?:und|noch|auch|and|also)\s+/i, '')).filter(Boolean).map((t) => mengeVorn(t, sprache)).map(erstesGross);
}

const R = {
  de: {
    vorweg: /^(?:(?:hey|ok|okay|bitte|also|und|dann|jetzt|kannst du(?: bitte)?|könntest du(?: bitte)?)\s+)+/i, nachher: /(?:\s+bitte)$/i,
    abteilung: /^(?:(?:leg|lege|mach|mache|erstell|erstelle|füg|füge|öffne|eröffne)\s+)?(?:(?:eine|die|in\s+die|in\s+der)\s+)?(?:neue\s+)?(?:abteilung\s+(.+?)|(\p{L}{2,}?)abteilung)(?:\s+(?:an|auf|hinzu|dazu|anlegen|eröffnen|öffnen|erstellen))?$/iu,
    neuerLaden: [/^(?:(?:leg|lege|mach|mache|erstell|erstelle|füg|füge|öffne)\s+)?(?:einen\s+|den\s+)?neue[nr]?\s+(?:laden|geschäft)\s+(?:namens\s+|mit\s+(?:dem\s+)?namen\s+|für\s+)?(.+?)(?:\s+(?:an|hinzu|dazu|auf))?$/i, /^(?:laden|geschäft)\s+(.+?)\s+(?:anlegen|hinzufügen|erstellen)$/i, /^(?:füg|füge|leg|lege)\s+(.+?)\s+als\s+(?:neuen\s+)?(?:laden|geschäft)\s+(?:hinzu|an|dazu)$/i],
    zuordnen: [/^(?:ordne|ordner|orden)\s+(.+?)\s+(?:dem|der|den|zum|zur|einem)\s+(neuen\s+)?(?:laden\s+|geschäft\s+)?(.+?)(?:\s+zu)?$/i, /^(?:verschieb|verschiebe|schieb|schiebe)\s+(.+?)\s+(?:in|ins|nach|zu|zum|zur|auf)\s+(?:den\s+|die\s+|das\s+|dem\s+|der\s+|einen\s+)?(neuen\s+)?(?:laden\s+|geschäft\s+)?(.+?)$/i],
    ab: [/^(?:hak|hake|häkel)\s+(.+?)\s+ab$/i, /^(.+?)\s+(?:abhaken|abgehakt|ist\s+(?:gekauft|erledigt|im\s+wagen|im\s+korb))$/i, /^(.+?)\s+hab(?:e)?\s+ich(?:\s+schon)?$/i],
    weg: [/^(?:lösch|lösche|entfern|entferne|streich|streiche)\s+(.+?)(?:\s+(?:von|aus|auf)\s+der\s+(?:einkaufs)?liste)?(?:\s+(?:raus|heraus|weg|runter))?$/i, /^nimm\s+(.+?)\s+(?:von|aus)\s+der\s+(?:einkaufs)?liste(?:\s+(?:raus|heraus|weg|runter))?$/i, /^nimm\s+(.+?)\s+(?:raus|heraus|weg|runter)$/i, /^(.+?)\s+(?:löschen|entfernen|streichen)$/i],
    tun: /^(?:füg|füge|schreib|schreibe|setz|setze|pack|packe|notier|notiere|kauf|kaufe|besorg|besorge|nimm|tu|leg|lege|ich\s+brauche|wir\s+brauchen|brauche|brauchen|ich\s+möchte|es\s+fehlt|es\s+fehlen|mir\s+fehlt|mir\s+fehlen)\s+/i,
    schwanz: /\s+(?:hinzu|dazu|mit\s+ein|ein|auf|noch|mit|kaufen|einkaufen|hinzufügen|(?:auf|zu|zur|in|an)\s+(?:die\s+|der\s+|meine\s+|meiner\s+|unsere\s+)?(?:einkaufs)?liste)$/i, vor: /^(?:noch|auch|mir|uns)\s+/i,
    ort: /^(.+?)\s+(?:in|im|ins|für|fürs|beim|bei|zu|zum|zur|vom|aus|auf)\s+(?:den\s+|die\s+|das\s+|dem\s+|der\s+|einen\s+|einem\s+)?(neuen\s+)?(?:laden\s+|geschäft\s+)?(.+?)$/i,
  },
  en: {
    vorweg: /^(?:(?:hey|ok|okay|please|and|then|now|can you(?: please)?|could you(?: please)?)\s+)+/i, nachher: /(?:\s+please)$/i,
    abteilung: /^(?:(?:add|create|make|open)\s+)?(?:(?:a|the)\s+)?(?:new\s+)?(?:(?:department|section)\s+(.+?)|(.+?)\s+(?:department|section))$/iu,
    neuerLaden: [/^(?:(?:add|create|make|open)\s+)?(?:a\s+)?new\s+(?:shop|store)\s+(?:called\s+|named\s+)?(.+?)$/i, /^add\s+(.+?)\s+as\s+a\s+(?:new\s+)?(?:shop|store)$/i],
    zuordnen: [/^(?:move|assign)\s+(.+?)\s+(?:to|into)\s+(?:the\s+|a\s+)?(new\s+)?(?:shop\s+|store\s+)?(.+?)$/i],
    ab: [/^(?:tick|check)\s+off\s+(.+?)$/i, /^(?:tick|check)\s+(.+?)\s+off$/i, /^(?:i\s+have|i've\s+got|got)\s+(?:the\s+)?(.+?)$/i],
    weg: [/^(?:delete|remove|take)\s+(.+?)(?:\s+(?:from|off)\s+(?:the\s+|my\s+)?(?:shopping\s+)?list)?(?:\s+off)?$/i],
    tun: /^(?:add|put|buy|get|write|note|i\s+need|we\s+need|need)\s+/i, schwanz: /\s+(?:(?:to|on|onto)\s+(?:the\s+|my\s+|our\s+)?(?:shopping\s+)?list|down|too|as\s+well)$/i, vor: /^(?:also|some\s+more)\s+/i,
    ort: /^(.+?)\s+(?:to|at|for|from|in|into)\s+(?:the\s+|a\s+)?(new\s+)?(?:shop\s+|store\s+)?(.+?)$/i,
  },
};
/** Die gemeinte Abteilung: „Obstabteilung“, „Abteilung Obst“, „Fleisch“ → id oder null. abteilungen: [{ id, name }]; bei „Fleisch & Fisch“ zählt jeder Teil. `genannt`: nur, wenn das Wort „Abteilung“ fällt. */
export function abteilungFinden(gesagt, abteilungen = [], genannt = false) {
  const k = klein(gesagt).replace(/^(?:die|der|den|das|the) /, ''), m = /^(?:abteilung (.+)|(.+?) ?abteilung|(.+?) (?:department|section|aisle))$/.exec(k); if (genannt && !m) return null;
  const g = m ? (m[1] || m[2] || m[3]).trim() : k; if (!g) return null;
  const passt = (w) => w === g || (w.length >= 4 && stamm(w) === stamm(g)); return abteilungen.find((a) => klein(a.name) === g || String(a.name).split(/\s*&\s*/).map(klein).some(passt))?.id || (m && abteilungen.length ? erstesGross(glatt(g)) : null);   /* „in die Wurstabteilung“: gibt es sie nicht, entsteht sie */
}
const erster = (muster, t) => { for (const m of muster) { const x = m.exec(t); if (x) return x; } return null; };
/** Ein Satz → Aufträge: { art: 'laden', name } · { art: 'dazu', text, laden|null, neuerLaden? } · { art: 'zuordnen', text, laden, neu } · { art: 'umziehen', id, text, laden, neu } (eine ganze Abteilung in einen anderen Laden) · { art: 'ab', text } · { art: 'weg', text } · { art: 'abteilung', name, id?, laden|null } (nur mit `abteilungen`: „Abteilung Gemüse“ eröffnet sie, was danach kommt, gehört hinein).
 *  Ein genannter Preis („Mandarinen für 3,99 €“, angebot.mjs) steht bei `dazu` als `preis`, nie im Text und nie als Zahl des Postens.
 *  `laeden`: die Namen, die es gibt (so, wie sie gesprochen werden). `laden`: der angetippte Laden; er gilt für neue Posten, solange kein anderer genannt ist.
 *  `abteilungen` ([{ id, name }], darf fehlen): dann tragen `dazu` und `zuordnen` auch `gruppe`, wenn eine genannt ist („Milch in die Obstabteilung“, „Verschiebe Milch zu Obst“); `laden` ist beim Zuordnen dann null. */
export function einkaufBefehl(satz, wie = {}) { const { text, preise } = preiseMerken(satz), aus = []; if (!preise.length) return befehle(text, wie);
  for (const b of befehle(text, wie)) { const t = b.text ?? b.name ?? '', [x] = preiseVerteilen([t], preise); if (!x) { const vor = aus[aus.length - 1], [p] = preiseVerteilen(['x', t], preise); if (vor?.art === 'dazu' && !vor.preis && p?.preis) vor.preis = p.preis; continue; } aus.push({ ...b, ...(b.text === undefined ? { name: x.text } : { text: x.text }), ...(b.art === 'dazu' && x.preis ? { preis: x.preis } : {}) }); }
  return aus; }
function befehle(satz, { laeden = [], laden = null, sprache = 'de', abteilungen = null } = {}) {
  const r = R[sprache]; let t = glatt(satz).replace(/[.!?…]+$/, '').trim(); if (!t) return [];
  if (!r) return postenTeilen(t, sprache).map((text) => ({ art: 'dazu', text, laden }));
  t = t.replace(r.vorweg, '').replace(r.nachher, '').trim(); let m;
  if (abteilungen) { const [vorn, ...rest] = t.split(/\s*[,:;]\s*|\s+und\s+dann\s+/i); if ((m = r.abteilung.exec(vorn))) { let name = glatt(m[1] || m[2]), wohin = null, nach = rest.join(', '); const ort = r.ort.exec(name), da = ort && ladenFinden(ort[3], laeden); if (da) { name = ort[1]; wohin = da; }
    /* „Abteilung Gemüse Tomaten und Gurken“: das erste Wort ist eine bekannte Abteilung, der Rest gehört hinein */
    const w = name.split(' '), id = (n) => abteilungFinden(n, abteilungen); if (w.length > 1 && !id(name) && id(w[0]) && !/^(?:und|and|&)$/i.test(w[1])) { nach = [w.slice(1).join(' '), nach].filter(Boolean).join(', '); name = w[0]; }
    return [{ art: 'abteilung', name: erstesGross(name), ...(id(name) ? { id: id(name) } : {}), laden: wohin || laden }, ...(nach ? postenTeilen(nach, sprache).map((text) => ({ art: 'dazu', text, laden: wohin || laden })) : [])]; } }
  if ((m = erster(r.neuerLaden, t))) return [{ art: 'laden', name: erstesGross(ladenName(m[1])) }];
  if ((m = erster(r.zuordnen, t))) { const da = ladenFinden(m[3], laeden); if (da || m[2]) return postenTeilen(m[1], sprache).map((text) => { const g = ganze(text, abteilungen); return { art: g ? 'umziehen' : 'zuordnen', text, laden: da || erstesGross(ladenName(m[3])), neu: !da, ...(g ? { id: g } : {}) }; }); const g = abteilungFinden(m[3], abteilungen || []); if (g) return postenTeilen(m[1], sprache).map((text) => ({ art: 'zuordnen', text, laden: null, neu: false, gruppe: g })); }
  if ((m = erster(r.ab, t))) return postenTeilen(m[1], sprache).map((text) => ({ art: 'ab', text }));
  if ((m = erster(r.weg, t))) return postenTeilen(m[1], sprache).map((text) => ({ art: 'weg', text }));
  /* Ein Posten: Tuwort vorn und Rest hinten weg. „auf“ und „ein“ am Ende zählen nur mit Tuwort davor („schreib Milch auf“). */
  let ohne = t, vorher; const tun = r.tun.test(ohne); if (tun) ohne = ohne.replace(r.tun, '');
  if (tun || /(?:hinzu|dazu|list(?:e)?|hinzufügen|kaufen|einkaufen)$/i.test(ohne)) do { vorher = ohne; ohne = ohne.replace(r.schwanz, ''); } while (ohne !== vorher);
  ohne = ohne.replace(r.vor, ''); let ziel = laden, neu = false, gruppe = null;
  if ((m = r.ort.exec(ohne))) { const da = ladenFinden(m[3], laeden); if (da || m[2]) { ohne = m[1]; ziel = da || erstesGross(ladenName(m[3])); neu = !da; } else if ((gruppe = abteilungFinden(m[3], abteilungen || [], true))) ohne = m[1]; }
  return postenTeilen(ohne || t, sprache).map((text) => ({ art: 'dazu', text, laden: ziel, ...(neu ? { neuerLaden: true } : {}), ...(gruppe ? { gruppe } : {}) }));
}
/* „Verschiebe (die Abteilung, das ganze) Gemüse zum Wochenmarkt“: gemeint ist die Abteilung, wenn sie so heißt */
function ganze(text, abteilungen) { if (!abteilungen) return null; const g = abteilungFinden(glatt(text).replace(/^(?:alles\s+(?:aus|von)|all(?:\s+of)?)\s+/i, '').replace(/^(?:der|die|das|dem|den|the)\s+/i, '').replace(/^(?:ganzen?|gesamten?|komplett\w*|whole|entire)\s+/i, ''), abteilungen); return g && abteilungen.some((a) => a.id === g) ? g : null; }
function ladenName(s) { return glatt(s).replace(/^(?:den|die|das|dem|der|the)\s+/i, ''); }

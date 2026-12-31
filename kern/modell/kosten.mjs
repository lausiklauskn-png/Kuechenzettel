// Küchen-Kern · „Quanto costa?“ – was kostet ein Rezept (Klaus 01.12.2026, Plan docs/PLAN_2026-12-01_QUANTO-COSTA.md).
// Rein rechnend, ohne DOM, ohne Netz, ohne KI: in Node prüfbar (test/kern-kosten.test.js). Die App (neu/kosten.mjs) zeigt das Fenster,
// das Mixarium kann denselben Baustein für Getränke nehmen.
//  - Es zählt nur der VERBRAUCHTE Anteil einer Packung: Packungspreis ÷ Packungsmenge × benötigte Menge (Klaus).
//  - Die Mengen folgen den Portionen; die Kosten sind deshalb linear in den Portionen (summe × n ÷ portionen).
//  - Einheiten: g/kg, ml/l, Stück. EL, TL, Prise, Tasse … werden geschätzt und als „ungefähr“ markiert; g ↔ ml mit Dichte 1 (ungefähr);
//    Stück ↔ g nur über eine kleine Liste üblicher Gewichte (ungefähr). Fehlt eine Packungsgröße, wird GEFRAGT statt geraten (fehlt: 'packung').
//  - Zuordnung Einkauf → Zutat: gleiches Wort oder Wortstamm = sicher; zusammengesetztes Wort („Schinkenwürfel“ → Schinken) = sicher, wenn
//    eindeutig; Sorte/Marke über eine kleine Liste („Birkel Nudeln“ → Spaghetti) = nur ein VORSCHLAG. Unsicher wird nie still zugeordnet.
//
// Am Rezept (r.kosten, bleibt in Sicherung und Tresor, geht NICHT in einen QR-Code):
//   { preise: { <schluessel>: [{ posten, menge, einheit, preis, anteil?, datum, quelle }] },   // je Zutat, ältester zuerst; gilt der letzte
//     verlauf: [{ datum, summe, portionen, ungefaehr, fehlen }],                               // je Tag eine Berechnung, ältester zuerst
//     druck: true|false, plan: true|false,                                                     // im Druck / im Wochenplan zeigen
//     ohne: [<schluessel>],                                                                    // nicht mitrechnen (Vorrat, Garten): 0 €, nicht „ohne Preis“
//     stueck: { <schluessel>: g } }                                                            // eigenes Gewicht je Stück (schlägt die Liste)
//  - Packungswort im Rezept („1 Dose Mango“) und Packung in g/ml („425 g“): 1 Dose = 1 Packung, genau. Füllmenge oder Abtropfgewicht
//    trägt man als Packung ein; gerechnet wird mit dem, was dasteht (Klaus 08.12.2026).

/* ---------------- Zahlen ---------------- */
const BRUCH = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };
/** Zahl aus einer Mengenangabe: '1 ½' → 1.5, '1,5' → 1.5, '400-500' → 450 (Mitte), 'etwas' → null. */
export function mengeZahl(t) {
  const s = String(t ?? '').trim(); if (!s) return null;
  const teil = (x) => { let v = 0, da = false; for (const m of x.matchAll(/(\d+)\/(\d+)|(\d+(?:[.,]\d+)?)|([½¼¾⅓⅔⅛])/g)) { da = true; v += m[1] ? +m[1] / +m[2] : m[3] ? parseFloat(m[3].replace(',', '.')) : BRUCH[m[4]]; } return da ? v : null; };
  const b = s.split(/\s*(?:–|-|bis)\s*/).map(teil).filter((x) => x != null);
  return b.length ? b.reduce((a, c) => a + c, 0) / b.length : null;
}
/** Preis aus Text: '1,99' · '1.99' · '1,99 €' · '1 € 99' · '1 Euro 99' · '99 Cent' · '2 Euro' → Zahl oder null. */
export function preisZahl(t) {
  const s = String(t ?? '').toLowerCase().replace(/\s+/g, ' ').trim(); if (!s) return null;
  let m = s.match(/^(\d{1,4})\s*(?:€|euro|eur)\s*(?:und\s*)?(\d{1,2})(?:\s*(?:cent|ct))?$/); if (m) return +m[1] + +m[2] / 100;
  m = s.match(/^(\d{1,3})\s*(?:cent|ct)$/); if (m) return +m[1] / 100;
  m = s.match(/^(-?\d{1,4}(?:[.,]\d{1,2})?)\s*(?:€|euro|eur)?$/); if (m) return parseFloat(m[1].replace(',', '.'));
  return null;
}
const rund2 = (v) => Math.round(v * 100) / 100;

/* ---------------- Einheiten ---------------- */
// [Basis, Faktor, geschätzt]. Basis: g, ml, stk.
const EINHEIT = {
  g: ['g', 1], gr: ['g', 1], gramm: ['g', 1], mg: ['g', 0.001], kg: ['g', 1000], kilo: ['g', 1000], kilogramm: ['g', 1000], pfund: ['g', 500],
  ml: ['ml', 1], milliliter: ['ml', 1], cl: ['ml', 10], zentiliter: ['ml', 10], dl: ['ml', 100], l: ['ml', 1000], ltr: ['ml', 1000], liter: ['ml', 1000],
  stück: ['stk', 1], stueck: ['stk', 1], stk: ['stk', 1], st: ['stk', 1], x: ['stk', 1], pcs: ['stk', 1], piece: ['stk', 1], pieces: ['stk', 1],
  el: ['ml', 15, true], esslöffel: ['ml', 15, true], tbsp: ['ml', 15, true], tl: ['ml', 5, true], teelöffel: ['ml', 5, true], tsp: ['ml', 5, true],
  barlöffel: ['ml', 5, true], prise: ['g', 0.5, true], prisen: ['g', 0.5, true], msp: ['g', 0.5, true], messerspitze: ['g', 0.5, true],
  tasse: ['ml', 200, true], tassen: ['ml', 200, true], cup: ['ml', 240, true], cups: ['ml', 240, true], becher: ['ml', 200, true],
  schuss: ['ml', 10, true], spritzer: ['ml', 2, true], tropfen: ['ml', 0.05, true], dash: ['ml', 1, true], dashes: ['ml', 1, true],
  oz: ['g', 28.35], 'fl oz': ['ml', 29.57], 'fl. oz': ['ml', 29.57],
};
/* Packungs-Einheiten ohne feste Größe: zählen als Stück (eine Dose, ein Bund, eine Zehe …). */
const STUECKARTIG = /^(dose|dosen|bund|zehe|zehen|scheibe|scheiben|blatt|blätter|stange|stangen|zweig|zweige|kopf|knolle|knollen|glas|gläser|flasche|flaschen|packung|packungen|pck|päckchen|pack|beutel|tüte|würfel|handvoll|tube|rolle|rollen|riegel|kugel|kugeln|er)$/;
const einhKey = (u) => String(u ?? '').toLowerCase().replace(/\.$/, '').trim();
/** Einheit → { basis, faktor, geschaetzt } oder null (unbekannt). '' (keine Einheit) → Stück. */
export function einheit(u) {
  const k = einhKey(u); if (!k) return { basis: 'stk', faktor: 1, geschaetzt: false };
  if (EINHEIT[k]) { const [basis, faktor, g] = EINHEIT[k]; return { basis, faktor, geschaetzt: !!g }; }
  if (STUECKARTIG.test(k)) return { basis: 'stk', faktor: 1, geschaetzt: false };
  return null;
}
/* Packungswörter: „1 Dose“, „1 Glas“, „1 Becher“ … meinen die ganze Packung, nicht eine feste Menge (Klaus 08.12.2026). */
const PACKUNGSWORT = /^(dose|dosen|glas|gläser|becher|packung|packungen|pck|päckchen|pack|flasche|flaschen|tüte|tüten|beutel|tetrapak|karton|kartons|schale|schalen|netz|tube|tuben)$/;
/** Ist die Einheit ein Packungswort (Dose, Glas, Becher, Packung, Flasche, Tüte, Beutel …)? */
export function istPackungswort(u) { return PACKUNGSWORT.test(einhKey(u)); }
/* Übliche Gewichte je Stück (für „2 Zwiebeln“ gegen „1 kg Zwiebeln“) – geschätzt, deshalb immer „ungefähr“. Schlüssel gefaltet.
   Früchte mit VERWERTBAREM Gewicht (Fruchtfleisch ohne Schale und Kern): Mango, Ananas, Maracuja, Papaya, Kiwi, Pfirsich (Klaus 08.12.2026). */
const STUECK_G = { zwiebel: 80, schalotte: 30, knoblauch: 5, knoblauchzehe: 5, ei: 60, eier: 60, kartoffel: 150, tomate: 100, apfel: 150, birne: 150,
  zitrone: 100, limette: 60, orange: 200, banane: 120, moehre: 80, karotte: 80, paprika: 160, zucchini: 250, gurke: 400, aubergine: 300, avocado: 200,
  champignon: 20, ingwer: 30, chili: 10, lauch: 250, porree: 250, sellerie: 500, brokkoli: 450, blumenkohl: 800, salat: 300, mozzarella: 125,
  broetchen: 60, toast: 25, tortilla: 40, wrap: 60,
  mango: 200, ananas: 600, maracuja: 20, passionsfrucht: 20, papaya: 300, kiwi: 80, pfirsich: 150, nektarine: 150 };
/* Kräuter: ein Bund ist nicht ein Blatt. Gewicht je Bund bzw. Blatt (geschätzt). Für andere Zutaten gilt bei Bund/Blatt keine Liste. */
const KRAUT = new Set(['minze', 'pfefferminze', 'petersilie', 'basilikum', 'schnittlauch', 'dill', 'koriander', 'melisse', 'zitronenmelisse', 'thymian', 'rosmarin', 'salbei', 'estragon', 'kerbel', 'oregano', 'majoran', 'liebstoeckel', 'bohnenkraut', 'kraeuter']);
const KRAUT_G = { bund: 25, blatt: 0.5, 'blätter': 0.5 };

/* ---------------- Namen ---------------- */
/** Name gefaltet zum Vergleichen: klein, ä→ae …, nur Buchstaben und Ziffern, ein Leerzeichen. */
export function falte(t) {
  return String(t ?? '').toLowerCase().normalize('NFC').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}
const stammVon = (w) => (w.length >= 5 ? w.replace(/(en|n|e|s|er)$/, '') : w);
/** Schlüssel einer Zutat für die Preise: gefaltet, ohne Klammerzusatz, Einzahl und Mehrzahl gleich („Zwiebeln“ = „Zwiebel“). */
export function schluessel(name) { return falte(String(name ?? '').replace(/\([^)]*\)/g, ' ')).split(' ').filter(Boolean).map(stammVon).join(' '); }

/* Sorten und Marken → Zutat: nur VORSCHLÄGE (nie sicher). Je Gruppe: Wörter, die dasselbe meinen können. Gefaltet. */
export const VERWANDT = [
  ['nudeln', 'pasta', 'spaghetti', 'spaghettini', 'penne', 'fusilli', 'farfalle', 'tagliatelle', 'linguine', 'makkaroni', 'maccheroni', 'rigatoni', 'spirelli', 'bandnudeln', 'hoernchen', 'birkel', 'barilla', 'de cecco'],
  ['schinken', 'prosciutto', 'kochschinken', 'schinkenwuerfel', 'serrano', 'parma', 'speck', 'bacon', 'pancetta', 'katenschinken'],
  ['sahne', 'schlagsahne', 'rahm', 'kochsahne', 'cremefine', 'cream', 'sahnige'],
  ['hackfleisch', 'hack', 'gehacktes', 'rinderhack', 'gemischtes', 'faschiertes'],
  ['kartoffel', 'kartoffeln', 'erdaepfel', 'drillinge'],
  ['moehre', 'moehren', 'karotte', 'karotten', 'mohrruebe', 'mohrrueben', 'wurzel'],
  ['tomate', 'tomaten', 'paradeiser', 'cherrytomaten', 'rispentomaten', 'dosentomaten', 'passata', 'passierte', 'mutti'],
  ['parmesan', 'parmigiano', 'reggiano', 'grana', 'padano', 'hartkaese', 'pecorino'],
  ['butter', 'suessrahmbutter', 'sauerrahmbutter', 'kerrygold', 'landliebe'],
  ['zwiebel', 'zwiebeln', 'gemuesezwiebel', 'schalotte', 'schalotten', 'lauchzwiebel'],
  ['ei', 'eier', 'freilandeier', 'bodenhaltung'],
  ['mehl', 'weizenmehl', 'dinkelmehl', 'type'],
  ['zucker', 'raffinade', 'rohrzucker', 'puderzucker'],
  ['milch', 'vollmilch', 'frischmilch', 'h milch', 'haltbare'],
  ['oel', 'olivenoel', 'rapsoel', 'sonnenblumenoel', 'speiseoel', 'bertolli'],
  ['reis', 'basmati', 'langkornreis', 'risottoreis', 'jasminreis', 'arborio', 'uncle'],
  ['haehnchen', 'huhn', 'haehnchenbrust', 'huehnerbrust', 'haehnchenschenkel', 'chicken', 'gefluegel', 'pute', 'putenbrust'],
  ['kaese', 'gouda', 'emmentaler', 'reibekaese', 'gratinkaese', 'cheddar', 'bergkaese', 'mozzarella'],
  ['sauce hollandaise', 'hollandaise', 'thomy', 'knorr'],
  ['bruehe', 'gemuesebruehe', 'fond', 'bouillon', 'huehnerbruehe', 'rinderbruehe'],
  ['knoblauch', 'knoblauchzehe', 'knoblauchzehen', 'knolle'],
  ['petersilie', 'kraeuter', 'schnittlauch', 'basilikum', 'dill'],
  ['schmand', 'saure sahne', 'creme fraiche', 'sauerrahm', 'crème fraîche'],
  ['joghurt', 'jogurt', 'naturjoghurt', 'griechischer'],
  ['brot', 'baguette', 'toast', 'broetchen', 'ciabatta'],
];
const VERWANDT_SET = VERWANDT.map((g) => g.map(falte));

/* Wörter, die auf einem Bon und in einem Einkauf nichts über die Zutat sagen. */
const LEER_WORT = new Set(['bio', 'frisch', 'frische', 'fein', 'feine', 'feinste', 'ja', 'gut', 'guenstig', 'rewe', 'beste', 'wahl', 'edeka', 'lidl', 'aldi', 'penny', 'netto', 'kaufland',
  'milsani', 'milbona', 'gutbio', 'klassik', 'classic', 'original', 'packung', 'pckg', 'pkg', 'beutel', 'dose', 'glas', 'flasche', 'stk', 'stueck', 'st', 'g', 'kg', 'ml', 'l',
  'gr', 'ltr', 'x', 'er', 'und', 'mit', 'in', 'von', 'nr', 'n', 'a', 'b', 'xxl', 'mini', 'pack', 'tk', 'gefroren', 'natur', 'light', 'leicht', 'echt', 'echte']);
const woerter = (t) => falte(t).split(' ').filter((w) => w && !/^\d+$/.test(w) && !LEER_WORT.has(w));

/** Wie gut passt ein Einkaufsposten zu einer Zutat? { wert 0..1, art: 'gleich'|'teil'|'kurz'|'verwandt'|'' } */
export function passung(posten, zutat) {
  const pw = woerter(posten), zw = woerter(zutat); if (!pw.length || !zw.length) return { wert: 0, art: '' };
  const ps = pw.map(stammVon), zs = zw.map(stammVon);
  if (zs.every((z) => ps.includes(z))) return { wert: 1, art: 'gleich' };
  let best = { wert: 0, art: '' };
  const heb = (wert, art) => { if (wert > best.wert) best = { wert, art }; };
  for (const z of zs) for (const p of ps) {
    if (z === p) heb(zs.length > 1 ? 0.8 : 1, 'gleich');
    else if (z.length >= 4 && p.length >= 4 && (p.includes(z) || z.includes(p))) heb(0.88, 'teil');            // Schinkenwürfel ↔ Schinken
    else if (p.length >= 4 && z.length > p.length && z.startsWith(p)) heb(0.86, 'kurz');                         // abgekürzt auf dem Bon: SCHINKENWUERF.
  }
  const pg = falte(posten), zg = falte(zutat);
  for (const g of VERWANDT_SET) {
    const inP = g.some((w) => (' ' + pg + ' ').includes(' ' + w + ' ') || ps.includes(stammVon(w))), inZ = g.some((w) => (' ' + zg + ' ').includes(' ' + w + ' ') || zs.includes(stammVon(w)));
    if (inP && inZ) heb(0.7, 'verwandt');
  }
  return best;
}
export const SICHER_AB = 0.85;

/**
 * Einkaufsposten den Zutaten zuordnen.
 * @param posten  [{ name, ... }]
 * @param zutaten [{ name }]  (die Zutaten des Rezepts)
 * @returns [{ index, posten, zutat: Index|null, sicher: bool, vorschlaege: [Index …] }] – sicher nur bei klarem Treffer;
 *          eine Zutat bekommt höchstens einen sicheren Posten (ein zweiter wird zum Vorschlag).
 */
export function zuordnen(posten, zutaten) {
  const aus = (posten || []).map((p, index) => {
    const w = (zutaten || []).map((z, j) => ({ j, ...passung(p.name, z.name) })).filter((x) => x.wert >= 0.5).sort((a, b) => b.wert - a.wert || a.j - b.j);
    const best = w[0], zweit = w[1];
    const sicher = !!best && best.wert >= SICHER_AB && best.art !== 'verwandt' && !(zweit && zweit.wert >= best.wert - 0.05);
    return { index, posten: p, zutat: sicher ? best.j : null, sicher, vorschlaege: w.slice(0, 3).map((x) => x.j), wert: best ? best.wert : 0 };
  });
  const belegt = new Map();
  for (const a of [...aus].sort((x, y) => y.wert - x.wert)) {
    if (!a.sicher) continue;
    if (belegt.has(a.zutat)) { a.sicher = false; a.zutat = null; } else belegt.set(a.zutat, a.index);
  }
  return aus.map(({ wert, ...r }) => r);
}

/* ---------------- Menge aus einem Posten-Namen ---------------- */
const MENGE_IM_NAMEN = /(\d+)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(kg|g|gr|ml|l|ltr|cl)\b|(\d+(?:[.,]\d+)?)\s*(kg|g|gr|gramm|ml|l|ltr|liter|cl|kilo)\b|(\d+)\s*(?:er\b|stk\b|stück\b|st\b)/i;
/** '500G' → {menge:500, einheit:'g'} · '6X1,5L' → {menge:9, einheit:'l'} · '10ER' → {menge:10, einheit:'stk'} · sonst null. Mit `rest`: der Name ohne die Menge. */
export function mengeImNamen(t) {
  const s = String(t ?? ''), m = s.match(MENGE_IM_NAMEN); if (!m) return null;
  const rest = (s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim();
  if (m[1]) return { menge: rund2(+m[1] * parseFloat(m[2].replace(',', '.'))), einheit: m[3].toLowerCase(), rest };
  if (m[4]) return { menge: parseFloat(m[4].replace(',', '.')), einheit: m[5].toLowerCase(), rest };
  return { menge: +m[6], einheit: 'stk', rest };
}

/* ---------------- Einkauf aus Sprache oder Tippen ---------------- */
const PREIS_IM_TEXT = /(\d{1,4})\s*(?:€|euro|eur)\s*(?:und\s*)?(\d{1,2})\b(?:\s*(?:cent|ct)\b)?|(\d{1,4}(?:[.,]\d{1,2})?)\s*(?:€|euro\b|eur\b)|(\d{1,3})\s*(?:cent|ct)\b/gi;
const EINH_TEXT = 'kg|kilogramm|kilo|gramm|gr|g|ml|milliliter|liter|ltr|l|cl|stück|stueck|stk|st|packung|packungen|pck|dose|dosen|bund|becher|glas|flasche|flaschen|beutel|tüte';
/**
 * Einkauf lesen, wie man ihn sagt oder tippt: „Spaghetti 500 Gramm 1,99 €, Schinkenwürfel 250 Gramm 1,99 €, Sahne 200 ml 89 Cent“.
 * Je Posten: { name, menge, einheit, preis, roh, unklar? } (menge/einheit null, wenn nicht genannt). Ohne Euro-Zeichen: je Zeile die
 * letzte Zahl mit Komma als Preis („Spaghetti 500 g 1,99“).
 */
export function leseEinkauf(text) {
  const t = String(text ?? '').replace(/\r/g, '').replace(/(\d)\s*komma\s*(\d)/gi, '$1,$2').trim(); if (!t) return [];
  const stuecke = [];
  const mitWaehrung = [...t.matchAll(PREIS_IM_TEXT)];
  if (mitWaehrung.length) {
    let von = 0;
    for (const m of mitWaehrung) {
      const vor = t.slice(von, m.index), preis = m[1] ? +m[1] + +m[2] / 100 : m[3] ? parseFloat(m[3].replace(',', '.')) : +m[4] / 100;
      stuecke.push({ text: vor, preis, roh: (vor + m[0]).trim() }); von = m.index + m[0].length;
    }
    const rest = t.slice(von).replace(/^[\s,;.]+/, '').trim(); if (rest) stuecke.push({ text: rest, preis: null, roh: rest });
  } else {
    for (const z of t.split(/\n|;/).map((x) => x.trim()).filter(Boolean)) {
      const m = z.match(/^(.*?)\s+(\d{1,4}[.,]\d{2})\s*$/);
      stuecke.push(m ? { text: m[1], preis: parseFloat(m[2].replace(',', '.')), roh: z } : { text: z, preis: null, roh: z });
    }
  }
  const aus = [];
  for (const st of stuecke) {
    let n = st.text.replace(/^[\s,;.:–-]+|[\s,;:–-]+$/g, '').replace(/^und\s+/i, '').trim(); if (!n && st.preis == null) continue;
    let menge = null, einheit = null;
    const m1 = n.match(new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*(${EINH_TEXT})\\b\\.?`, 'i')) || n.match(/(\d+)\s*(er)\b/i);
    if (m1) { menge = parseFloat(m1[1].replace(',', '.')); einheit = einhKey(m1[2]) === 'er' ? 'stk' : einhKey(m1[2]); n = (n.slice(0, m1.index) + ' ' + n.slice(m1.index + m1[0].length)).replace(/\s+/g, ' ').trim(); }
    else { const m2 = n.match(/^(\d+(?:[.,]\d+)?)\s+(.+)$/); if (m2) { menge = parseFloat(m2[1].replace(',', '.')); einheit = 'stk'; n = m2[2]; } }
    n = n.replace(/^[\s,;.:–-]+|[\s,;.:–-]+$/g, '').trim();
    const p = { name: n, menge, einheit, preis: st.preis, roh: st.roh };
    if (!n || st.preis == null) p.unklar = !n ? 'name' : 'preis';
    aus.push(p);
  }
  return aus;
}

/* ---------------- Rechnen ---------------- */
/** Die geltenden Preise eines Rezepts: { schluessel: letzter Eintrag }. */
export function preiseJetzt(kosten) {
  const p = (kosten && kosten.preise) || {}, aus = {};
  for (const [k, l] of Object.entries(p)) if (Array.isArray(l) && l.length) aus[k] = l[l.length - 1];
  return aus;
}
/** Menge einer Zutat in Basis-Einheit (für die gewünschten Portionen): { wert, basis, geschaetzt } oder { fehlt: 'menge'|'einheit' }. */
export function bedarf(zutat, faktor = 1) {
  const z = mengeZahl(zutat && zutat.amt);
  const e = einheit(zutat && zutat.unit);
  if (z == null) return { fehlt: 'menge' };
  if (!e) return { fehlt: 'einheit' };
  return { wert: z * e.faktor * faktor, basis: e.basis, geschaetzt: e.geschaetzt };
}
const stueckGewicht = (name) => { for (const w of falte(name).split(' ').reverse()) { const s = STUECK_G[w] ?? STUECK_G[stammVon(w)] ?? STUECK_G[w.replace(/n$/, '')]; if (s) return s; } return null; };
const istKraut = (name) => falte(name).split(' ').some((w) => KRAUT.has(w) || KRAUT.has(stammVon(w)) || /(minze|kraeuter|petersilie|basilikum)$/.test(w));
/** Gewicht EINER Einheit der Zutat in g (geschätzt) oder null. Bund/Blatt nur bei Kräutern; sonst die Stück-Liste. */
function gewichtJe(unit, name) {
  const u = einhKey(unit);
  if (u in KRAUT_G) return istKraut(name) ? KRAUT_G[u] : null;
  return stueckGewicht(name);
}
/**
 * Kosten einer Zutat: { betrag, ungefaehr } oder { fehlt: 'preis'|'packung'|'menge'|'einheit'|'umrechnung' }.
 * preis: { menge, einheit, preis } (Packung) oder { anteil } (fester Betrag für die Grundportionen, z. B. Salz).
 */
export function zutatKosten(zutat, preis, faktor = 1, eigenG = null) {
  if (!preis || (preis.preis == null && preis.anteil == null)) return { fehlt: 'preis' };
  if (preis.anteil != null && Number.isFinite(+preis.anteil)) return { betrag: +preis.anteil * faktor, ungefaehr: true };
  const pm = Number(preis.menge), pe = einheit(preis.einheit ?? '');
  if (!(pm > 0) || !pe) return { fehlt: 'packung' };
  const packBasis = pm * pe.faktor;
  /* „1 Dose Mango“ gegen „425 g“: eine Dose ist die ganze Packung – genau, nicht geschätzt. */
  if (istPackungswort(zutat && zutat.unit) && pe.basis !== 'stk') {
    const z = mengeZahl(zutat && zutat.amt); if (z == null) return { fehlt: 'menge' };
    return { betrag: Number(preis.preis) * z * faktor, ungefaehr: pe.geschaetzt };
  }
  const b = bedarf(zutat, faktor); if (b.fehlt) return { fehlt: b.fehlt };
  let brauch = b.wert, ungefaehr = b.geschaetzt || pe.geschaetzt;
  const eigen = Number(eigenG) > 0 ? Number(eigenG) : null;
  const gZutat = () => eigen ?? gewichtJe(zutat.unit, zutat.name), gPack = () => gewichtJe(preis.einheit, zutat.name);
  if (b.basis !== pe.basis) {
    const paar = b.basis + '>' + pe.basis;
    if (paar === 'ml>g' || paar === 'g>ml') ungefaehr = true;                                   // Dichte 1
    else if (paar === 'stk>g' || paar === 'stk>ml') { const g = gZutat(); if (!g) return { fehlt: 'umrechnung' }; brauch = b.wert * g; ungefaehr = ungefaehr || !eigen; }
    else if (paar === 'g>stk' || paar === 'ml>stk') { const g = gPack(); if (!g) return { fehlt: 'umrechnung' }; brauch = b.wert / g; ungefaehr = true; }
  } else if (b.basis === 'stk') {
    /* Stück gegen Stück, aber andere Wörter: „6 Blatt Minze“ aus „1 Bund“. Nur umrechnen, wenn beide Gewichte bekannt sind (Kräuter). */
    const uz = einhKey(zutat.unit), up = einhKey(preis.einheit);
    if (uz !== up && ((uz in KRAUT_G) || (up in KRAUT_G))) { const a = (uz in KRAUT_G) ? gewichtJe(uz, zutat.name) : eigen, c = (up in KRAUT_G) ? gewichtJe(up, zutat.name) : null;
      if (a && c) { brauch = (b.wert * a) / c; ungefaehr = true; } }
  }
  return { betrag: (Number(preis.preis) / packBasis) * brauch, ungefaehr };
}
/**
 * Was kostet das Rezept für `portionen`? { summe, proPortion, portionen, zeilen: [{ name, schluessel, betrag?, ungefaehr?, fehlt? }],
 * fehlen (Zutaten ohne Betrag), ungefaehr (irgendein Teil geschätzt) }. Zutaten ohne Preis zählen NICHT mit (fehlen > 0).
 */
export function rechne(rezept, kosten, portionen) {
  const basis = Number(rezept && rezept.servings) > 0 ? Number(rezept.servings) : 4, n = Number(portionen) > 0 ? Number(portionen) : basis, f = n / basis;
  const p = preiseJetzt(kosten), ohne = new Set((kosten && Array.isArray(kosten.ohne) && kosten.ohne) || []), st = (kosten && kosten.stueck) || {};
  let summe = 0, fehlen = 0, ungefaehr = false, vorrat = 0;
  const zeilen = ((rezept && rezept.ings) || []).map((z) => {
    const k = schluessel(z.name);
    if (ohne.has(k)) { vorrat++; return { name: z.name, schluessel: k, betrag: 0, vorrat: true }; }   /* nicht mitrechnen: aus dem Vorrat */
    const r = zutatKosten(z, p[k], f, st[k]);
    if (r.fehlt) { fehlen++; return { name: z.name, schluessel: k, fehlt: r.fehlt }; }
    summe += r.betrag; if (r.ungefaehr) ungefaehr = true; return { name: z.name, schluessel: k, betrag: r.betrag, ungefaehr: r.ungefaehr };
  });
  return { summe: rund2(summe), proPortion: rund2(summe / n), portionen: n, zeilen, fehlen, ungefaehr, vorrat };
}
/** Eine Zutat nicht mitrechnen (an = true) oder wieder mitrechnen. Merker r.kosten.ohne (Schlüssel, je einmal). */
export function ohneSetzen(kosten, zutatName, an) {
  const k = schluessel(zutatName), l = ((kosten && Array.isArray(kosten.ohne) && kosten.ohne) || []).filter((x) => x !== k);
  if (an) l.push(k);
  const aus = { ...(kosten || {}), ohne: l }; if (!l.length) delete aus.ohne; return aus;
}
/** Eigenes Gewicht je Stück einer Zutat (g); leer/0 = wieder die Liste. Merker r.kosten.stueck. */
export function stueckSetzen(kosten, zutatName, g) {
  const k = schluessel(zutatName), st = { ...((kosten && kosten.stueck) || {}) };
  if (Number(g) > 0) st[k] = Number(g); else delete st[k];
  const aus = { ...(kosten || {}), stueck: st }; if (!Object.keys(st).length) delete aus.stueck; return aus;
}

/* ---------------- Preise und Verlauf ---------------- */
export const VERLAUF_MAX = 60, PREIS_MAX = 20;
const tagVon = (d) => { const x = d instanceof Date ? d : new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
export { tagVon as kostenTag };
/** Einen Preis für eine Zutat eintragen. Derselbe Tag ersetzt den letzten Eintrag, ein neuer Tag kommt dazu (der alte bleibt im Verlauf). */
export function preisSetzen(kosten, zutatName, eintrag, jetzt = new Date()) {
  const k = schluessel(zutatName), alt = (kosten && kosten.preise) || {}, liste = Array.isArray(alt[k]) ? [...alt[k]] : [];
  const e = { posten: String(eintrag.posten || zutatName), menge: eintrag.menge ?? null, einheit: eintrag.einheit ?? null, preis: eintrag.preis ?? null, datum: tagVon(jetzt), quelle: eintrag.quelle || 'hand' };
  if (eintrag.anteil != null) { e.anteil = eintrag.anteil; e.preis = null; e.menge = null; e.einheit = null; }
  if (liste.length && liste[liste.length - 1].datum === e.datum) liste[liste.length - 1] = e; else liste.push(e);
  return { ...(kosten || {}), preise: { ...alt, [k]: liste.slice(-PREIS_MAX) } };
}
/** Preis einer Zutat entfernen (nur den heutigen bzw. letzten Eintrag). */
export function preisWeg(kosten, zutatName) {
  const k = schluessel(zutatName), alt = (kosten && kosten.preise) || {}; if (!alt[k]) return kosten || {};
  const l = alt[k].slice(0, -1), neu = { ...alt }; if (l.length) neu[k] = l; else delete neu[k];
  return { ...(kosten || {}), preise: neu };
}
/** Eine Berechnung in den Verlauf: je Tag eine (derselbe Tag ersetzt), höchstens VERLAUF_MAX. Ohne Betrag (summe 0) kein Eintrag. */
export function verlaufMerken(kosten, ergebnis, jetzt = new Date()) {
  const v = Array.isArray(kosten && kosten.verlauf) ? [...kosten.verlauf] : [];
  if (!ergebnis || !(ergebnis.summe > 0)) return { ...(kosten || {}), verlauf: v };
  const e = { datum: tagVon(jetzt), summe: rund2(ergebnis.summe), portionen: ergebnis.portionen, ungefaehr: !!ergebnis.ungefaehr, fehlen: ergebnis.fehlen || 0 };
  if (v.length && v[v.length - 1].datum === e.datum) v[v.length - 1] = e; else v.push(e);
  return { ...(kosten || {}), verlauf: v.slice(-VERLAUF_MAX) };
}
/**
 * Was am Rezept steht, für `portionen`: { summe, proPortion, portionen, ungefaehr, fehlen, datum, vorher: { proPortion, datum } | null,
 * prozent (Veränderung pro Portion gegen vorher, gerundet) | null } oder null (noch nie berechnet). Rechnet nur mit dem Verlauf –
 * leicht genug für die Anzeige.
 */
export function kostenWerte(kosten, portionen) {
  const v = Array.isArray(kosten && kosten.verlauf) ? kosten.verlauf.filter((x) => x && x.summe > 0 && x.portionen > 0) : []; if (!v.length) return null;
  const j = v[v.length - 1], n = Number(portionen) > 0 ? Number(portionen) : j.portionen, pp = j.summe / j.portionen;
  const a = v.length > 1 ? v[v.length - 2] : null, vpp = a ? a.summe / a.portionen : null;
  return { summe: rund2(pp * n), proPortion: rund2(pp), portionen: n, ungefaehr: !!j.ungefaehr, fehlen: j.fehlen || 0, datum: j.datum,
    vorher: a ? { proPortion: rund2(vpp), datum: a.datum } : null, prozent: a && vpp > 0 ? Math.round(((pp - vpp) / vpp) * 100) : null };
}
/** Preise einer Zutat über die Zeit: [{ datum, preis, menge, einheit, posten }] mit Veränderung zum vorigen (Packungspreis je Basis-Einheit). */
export function preisVerlauf(kosten, zutatName) {
  const l = ((kosten && kosten.preise) || {})[schluessel(zutatName)] || [];
  return l.map((e, i) => {
    const je = (x) => { const ei = einheit(x.einheit ?? ''); return x.preis != null && x.menge > 0 && ei ? x.preis / (x.menge * ei.faktor) : null; };
    const a = i ? je(l[i - 1]) : null, b = je(e);
    return { ...e, prozent: a && b ? Math.round(((b - a) / a) * 100) : null };
  });
}
/** Der zuletzt bekannte Preis einer Zutat aus ALLEN Rezepten (Vorschlag beim nächsten Rezept). Neuester zuerst nach Datum. */
export function letzterPreis(rezepte, zutatName) {
  const k = schluessel(zutatName); let best = null;
  for (const r of rezepte || []) { const l = r && r.kosten && r.kosten.preise && r.kosten.preise[k]; const e = Array.isArray(l) && l[l.length - 1]; if (e && e.anteil == null && (!best || String(e.datum) > String(best.datum))) best = e; }
  return best;
}
/** Packung als Text lesen: '500 g' · '1,5 l' · '6 Stück' · '10er' · '1 kg' → { menge, einheit } oder null. */
export function packungAus(t) {
  const s = String(t ?? '').trim().replace(/(\d)\s*komma\s*(\d)/gi, '$1,$2'); if (!s) return null;
  const m = s.match(/^(\d+(?:[.,]\d+)?)\s*([a-zA-ZäöüÄÖÜ. ]*)$/); if (!m) return null;
  const u = einhKey(m[2]) || 'stk', e = u === 'er' ? 'stk' : u; if (!einheit(e)) return null;
  return { menge: parseFloat(m[1].replace(',', '.')), einheit: e };
}

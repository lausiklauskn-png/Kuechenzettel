// Küchen-Kern · Kassenbons lesen (Klaus 07.12.2026: Bons vom Epson-Dokumentenscanner, dessen eigene Texterkennung; als durchsuchbares PDF
// oder .txt in Tresor/Bons/ oder über „Teilen“/„Öffnen mit“). KEIN Handyfoto, nie ein Bild an eine KI.
//  - leseBon(text): Posten, Menge und Preis zuerst SELBST mit Regeln (ohne KI). Was nicht sicher zu lesen ist, steht unter `unklar`.
//  - pdfText(bytes, pdfjs): der Text aus der TEXTEBENE eines PDF (pdf.js mit isEvalSupported:false, CVE-2024-4367). Ohne Textebene: ''.
//  - kiAuftrag / kiAntwort: die KI (Anthropic, eigener Schlüssel) hilft OPTIONAL bei unklaren Zeilen und Markennamen → Zutat; es geht nur
//    TEXT hinaus. Was sie sagt, ist immer nur ein Vorschlag (die App lässt wählen). Vor dem Senden prüft die App den Text mit der Prüfliste
//    (kiAnweisungen) und hält einmal an, wenn darin eine Anweisung an eine KI steht.
// Rein rechnend, in Node prüfbar (test/kern-bon.test.js).
import { mengeImNamen, preisZahl } from '../modell/kosten.mjs';

const PREIS_ENDE = /^(.*?)\s+(-?\d{1,4}[.,]\d{2})(?:\s*(?:€|EUR))?(?:\s+(?:[A-D]|[12]|\*|[A-D]\s*\*|\*\s*[A-D]|[A-D][12]?))?\s*$/i;
const MULTI = /^\s*(\d+(?:[.,]\d+)?)\s*(stk|st|stück|x)?\s*[x×*]\s*(\d{1,4}[.,]\d{2})(?:\s*(?:€|EUR))?\s*(?:\/\s*(?:stk|st))?\s*(?:(-?\d{1,4}[.,]\d{2}))?\s*(?:[A-D12*])?\s*$/i;
const GEWICHT = /^\s*(\d+(?:[.,]\d+)?)\s*(kg|g)\s*[x×*]\s*(\d{1,4}[.,]\d{2})\s*(?:€|EUR)?\s*\/\s*(kg|g)\s*(?:(-?\d{1,4}[.,]\d{2}))?\s*(?:[A-D12*])?\s*$/i;
const SUMME = /^\s*(summe|gesamt(?:summe|betrag)?|zu zahlen|total|endsumme|betrag|zwischensumme)\b.*?(-?\d{1,4}[.,]\d{2})?\s*$/i;
const ENDE = /^\s*(geg(?:eben)?\.?|bar\b|r(?:ü|ue)ckgeld|kartenzahlung|ec[- ]?karte|girocard|visa|mastercard|maestro|mwst|ust|steuer|netto|brutto|tse|beleg|bon-?nr|vielen dank|danke)/i;
const NEBENBEI = /\b(pfand|leergut|t(?:ü|ue)te|tragetasche|tasche|rabatt|coupon|gutschein|nachlass|preisvorteil|aktion|payback|bonus)\b/i;
const zahl = (t) => parseFloat(String(t).replace(',', '.'));
const rund2 = (v) => Math.round(v * 100) / 100;

/** Name eines Bon-Postens aufräumen: Artikelnummer vorne weg, Großbuchstaben → Wortanfang groß, Punkte der Abkürzung bleiben. */
export function bonName(t) {
  let s = String(t ?? '').replace(/^\s*\d{4,}\s+/, '').replace(/\s{2,}/g, ' ').trim();
  if (s && s === s.toUpperCase()) s = s.toLowerCase().replace(/(^|[\s\-/(.])([a-zäöüß])/g, (m, a, b) => a + b.toUpperCase());
  return s.trim();
}

/**
 * Kassenbon als Text → { posten: [{ name, menge, einheit, preis, anzahl, roh, nebenbei? }], summe, unklar: [Zeilen], zeilen }.
 *  - preis ist der ZEILENBETRAG (was bezahlt wurde). Bei „2 x 0,89“ steht anzahl 2; die Packung (menge/einheit) gilt je Stück.
 *  - Gewicht („0,456 kg x 2,99 EUR/kg“): menge 456, einheit g.
 *  - Rabatt mit Minus wird vom Posten davor abgezogen; Pfand, Tüte, Coupons sind `nebenbei` (gehören zu keiner Zutat).
 *  - Nach „SUMME“ wird nicht mehr gelesen (Zahlung, Steuer). `summe` ist die Zahl dort, wenn sie da ist.
 */
export function leseBon(text) {
  const zeilen = String(text ?? '').replace(/\r/g, '').split('\n').map((z) => z.replace(/\t/g, ' ').replace(/\s+$/, '')).filter((z) => z.trim());
  const posten = [], unklar = []; let summe = null, offen = null, fertig = false, gesehen = false;
  for (const roh of zeilen) {
    if (fertig) break;
    const z = roh.trim();
    const sm = z.match(SUMME);
    if (sm && gesehen) { if (sm[2]) summe = zahl(sm[2]); else { /* Summe ohne Zahl: die nächste Zahl gehört dazu */ } fertig = true; continue; }
    if (ENDE.test(z) && gesehen) { fertig = true; continue; }
    if (/^[-=_*. ]{3,}$/.test(z)) continue;
    const g = z.match(GEWICHT);
    if (g) {
      const gramm = zahl(g[1]) * (g[2].toLowerCase() === 'kg' ? 1000 : 1), betrag = g[5] ? zahl(g[5]) : rund2(zahl(g[1]) * zahl(g[3]));
      const p = posten[posten.length - 1];
      if (p && !p.gewicht && (Math.abs(p.preis - betrag) < 0.02 || p.preis == null)) { p.menge = gramm; p.einheit = 'g'; p.gewicht = true; p.roh += '\n' + roh; }
      else offen = { menge: gramm, einheit: 'g', betrag, roh };
      continue;
    }
    const m = z.match(MULTI);
    if (m && !/[a-zäöü]{3,}/i.test(z.replace(/stk|stück|eur/gi, ''))) {
      const anzahl = zahl(m[1]), einzel = zahl(m[3]), betrag = m[4] ? zahl(m[4]) : rund2(anzahl * einzel);
      const p = posten[posten.length - 1];
      if (p && p.anzahl === 1 && Math.abs(p.preis - betrag) < 0.02) { p.anzahl = anzahl; p.roh += '\n' + roh; }
      else offen = { anzahl, betrag, roh };
      continue;
    }
    const pz = z.match(PREIS_ENDE);
    if (!pz) { if (gesehen && /[a-zäöü]{3,}/i.test(z) && !/^\s*(eur|euro)\s*$/i.test(z)) { const prev = posten[posten.length - 1]; if (prev && !prev.preis) prev.name += ' ' + z; else unklar.push(roh); } continue; }
    let name = pz[1].trim(), preis = zahl(pz[2]);
    if (!/[a-zäöüß]{2,}/i.test(name)) { if (gesehen) unklar.push(roh); continue; }
    if (/^(eur|euro)$/i.test(name)) continue;
    gesehen = true;
    if (preis < 0) {
      const p = posten[posten.length - 1];
      if (p && /rabatt|nachlass|preisvorteil|aktion|coupon/i.test(name) && !p.nebenbei) { p.preis = rund2(p.preis + preis); p.rabatt = rund2((p.rabatt || 0) + preis); p.roh += '\n' + roh; }
      else posten.push({ name: bonName(name), menge: null, einheit: null, preis, anzahl: 1, roh, nebenbei: true });
      continue;
    }
    const mi = mengeImNamen(name); if (mi && mi.rest) name = mi.rest;
    const p = { name: bonName(name), menge: mi ? mi.menge : null, einheit: mi ? mi.einheit : null, preis, anzahl: 1, roh };
    if (NEBENBEI.test(name)) p.nebenbei = true;
    if (offen) {
      if (offen.anzahl && Math.abs(offen.betrag - preis) < 0.02) { p.anzahl = offen.anzahl; p.roh = offen.roh + '\n' + roh; }
      else if (offen.menge && Math.abs(offen.betrag - preis) < 0.02) { p.menge = offen.menge; p.einheit = offen.einheit; p.gewicht = true; p.roh = offen.roh + '\n' + roh; }
      else unklar.push(offen.roh);
      offen = null;
    }
    posten.push(p);
  }
  if (offen) unklar.push(offen.roh);
  return { posten, summe, unklar, zeilen: zeilen.length };
}
/** Sieht ein Text wie ein Bon aus? (mindestens zwei Zeilen mit Preis am Ende, oder eine SUMME). */
export function istBon(text) { const b = leseBon(text); return b.posten.filter((p) => !p.nebenbei).length >= 2 || (b.summe != null && b.posten.length >= 1); }

/** Packungspreis eines Bon-Postens für den Rechner: bei „2 x“ der Preis EINER Packung. */
export const einzelPreis = (p) => (p && p.preis != null ? rund2(p.preis / (p.anzahl > 0 ? p.anzahl : 1)) : null);

/**
 * Text aus der Textebene eines PDF. pdfjs = pdfjsLib (kern/ki/reinigung.mjs pdfjsLaden). Zeilen nach Lage zusammengesetzt (gleiche Höhe =
 * eine Zeile, von links nach rechts). Höchstens `maxSeiten` Seiten. Ohne Textebene (reines Bild) kommt '' zurück – dann bitte als
 * durchsuchbares PDF oder .txt scannen; ein Bild wird nicht gelesen und nicht an eine KI geschickt.
 */
export async function pdfText(bytes, pdfjs, { maxSeiten = 5 } = {}) {
  const doc = await pdfjs.getDocument({ data: bytes, isEvalSupported: false }).promise;
  const aus = [];
  try {
    for (let s = 1; s <= Math.min(doc.numPages, maxSeiten); s++) {
      const seite = await doc.getPage(s), inhalt = await seite.getTextContent(), teile = inhalt.items.filter((x) => typeof x.str === 'string' && x.str.trim());
      const reihen = [];
      for (const t of teile) {
        const y = t.transform[5], x = t.transform[4], h = Math.abs(t.transform[3]) || t.height || 8;
        let r = reihen.find((q) => Math.abs(q.y - y) < Math.max(2, h * 0.45));
        if (!r) { r = { y, h, teile: [] }; reihen.push(r); }
        r.teile.push({ x, str: t.str, w: t.width || 0 });
      }
      reihen.sort((a, b) => b.y - a.y);
      for (const r of reihen) {
        r.teile.sort((a, b) => a.x - b.x);
        let z = '', ende = null;
        for (const t of r.teile) { if (ende != null && t.x - ende > r.h * 0.3 && !/\s$/.test(z)) z += t.x - ende > r.h * 2 ? '   ' : ' '; z += t.str; ende = t.x + t.w; }
        aus.push(z.replace(/\s+$/, ''));
      }
    }
  } finally { try { await doc.destroy(); } catch { /* egal */ } }
  return aus.join('\n').trim();
}

/* ---------------- KI-Hilfe (optional, nur Text) ---------------- */
/**
 * Der Auftrag an Claude: welche Posten gehören zu welcher Zutat, und was ist eine unklare Zeile? Nur Namen und Zahlen gehen hinaus.
 * posten: [{ name, menge, einheit, preis }] (die unsicheren), zutaten: [Namen], unklar: [Zeilen]. Zurück: der Text des Auftrags.
 */
export function kiAuftrag(posten, zutaten, unklar = []) {
  const P = posten.map((p, i) => `${i}: ${p.name}${p.menge ? ` (${p.menge} ${p.einheit || ''})` : ''}${p.preis != null ? ` ${String(p.preis).replace('.', ',')} €` : ''}`).join('\n');
  const Z = zutaten.map((z, j) => `${j}: ${z}`).join('\n');
  const U = unklar.length ? `\n\nUnklare Zeilen vom Bon (Index mit u):\n${unklar.map((z, k) => `u${k}: ${z}`).join('\n')}` : '';
  return `Das hier sind Posten von einem deutschen Kassenbon und die Zutaten eines Rezepts. Ordne jedem Posten die Zutat zu, die er im Rezept ersetzt (Marken und Sorten beachten, z. B. „Birkel Nudeln“ → Spaghetti). Wenn kein Posten passt, null. Lies unklare Zeilen als Posten, wenn möglich (Name, Packungsgröße, Preis). Erfinde nichts; wenn du unsicher bist, setze "sicher": false.

Posten:
${P}

Zutaten:
${Z}${U}

Antworte NUR mit JSON in dieser Form:
{"zuordnung":[{"posten":0,"zutat":2,"sicher":true}],"zeilen":[{"zeile":"u0","name":"…","menge":500,"einheit":"g","preis":1.99}]}`;
}
/**
 * Antwort der KI lesen (schon als Objekt, z. B. über jsonAusAntwort). Nur Zahlen in ihren Grenzen kommen durch; alles bleibt ein VORSCHLAG.
 * Zurück { zuordnung: [{ posten, zutat|null, sicher }], zeilen: [{ zeile, name, menge, einheit, preis }] }.
 */
export function kiAntwort(j, anzahlPosten, anzahlZutaten, anzahlUnklar = 0) {
  const ganz = (v, max) => (Number.isInteger(v) && v >= 0 && v < max ? v : null);
  const zuordnung = (Array.isArray(j && j.zuordnung) ? j.zuordnung : []).map((x) => ({ posten: ganz(x && x.posten, anzahlPosten), zutat: x && x.zutat === null ? null : ganz(x && x.zutat, anzahlZutaten), sicher: !!(x && x.sicher) }))
    .filter((x) => x.posten != null);
  const zeilen = (Array.isArray(j && j.zeilen) ? j.zeilen : []).map((x) => {
    const k = /^u(\d+)$/.exec(String(x && x.zeile || '')), i = k ? +k[1] : -1; if (i < 0 || i >= anzahlUnklar) return null;
    const name = String(x.name || '').replace(/[<>]/g, '').slice(0, 80).trim(), preis = typeof x.preis === 'number' ? x.preis : preisZahl(x.preis), menge = Number(x.menge);
    if (!name || !(preis > 0 && preis < 1000)) return null;
    return { zeile: i, name, menge: menge > 0 && menge < 100000 ? menge : null, einheit: /^(g|kg|ml|l|stk)$/i.test(String(x.einheit || '')) ? String(x.einheit).toLowerCase() : null, preis };
  }).filter(Boolean);
  return { zuordnung, zeilen };
}

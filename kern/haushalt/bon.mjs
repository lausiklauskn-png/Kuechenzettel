// Aus der Privaten Akte, src/haushalt/bon.ts, ohne Typen. Erzeugt von tools/kern-holen.mjs, nicht von Hand ändern.
/** Haushaltsbuch: was steht auf einem Kassenbon? Endsumme, bar oder Karte, Laden, Tag. Rein, ohne KI. Regel: lieber fragen als falsch abziehen –
 *  `sicher` nur, wenn die Endsumme eindeutig ist UND eine zweite Stelle sie bestätigt. */
import { istTag, tagPlus } from "./rechnen.mjs";
/** „1 624,38“ (Leerzeichen als Tausender, 0.9.72) ist 1.624,38 und nie 624,38; ist die 1 doch eine Stückzahl, bestätigt keine zweite Stelle die Summe, und es wird gefragt. */
const ZAHL = /(?<![\d.,])(-?\s?\d{1,3}(?:\.\d{3})+,\d{2}|-?\d{1,3}(?: \d{3})+,\d{2}|-?\s?\d{1,5}[.,]\s?\d{2})(?![\d%]|[.,]\d)(\s?-)?/g;
const cent = (s) => { const neg = /-/.test(s), t = s.replace(/[\s-]/g, ""); const z = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t; const n = Math.round(Number(z) * 100); return Number.isFinite(n) ? (neg ? -n : n) : null; };
/** Beträge einer Zeile; Datum, Uhrzeit und Steuersätze zählen nicht. */
function betraege(z) {
    const t = z.replace(/\b\d{1,2}\.\s?\d{1,2}\.\s?(?:\d{4}|\d{2})\b/g, " ").replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, " ").replace(/\d{1,2}(?:[.,]\d{1,2})?\s?%/g, " ")
        .replace(/\d[\d.]*,\d+\s?(?:kwh|m³|m3|km|liter|ltr)(?![\p{L}\d])/giu, " "); // Verbrauch ist kein Betrag
    return [...t.matchAll(ZAHL)].map((m) => cent(m[1] + (m[2] || ""))).filter((c) => c !== null);
}
const NIE = /zwischen\s?-?\s?summe|teilsumme|netto|mwst|mw\.?-?st|\bust\b|umsatzsteuer|\bsteuer|rabatt|nachlass|ersparnis|gespart|sie sparen|vorteil|coupon|punkte|payback|trinkgeld|summe\s+(?:a|b)\b|artikel\s*summe|warenwert|gutschein|pfand\s?summe/i;
const SUMME = /\b(?:zu\s+zahlen|zahlbetrag|endbetrag|endsumme|gesamt(?:betrag|summe|preis)?|rechnungs(?:betrag|summe)|summe|total|s\s?u\s?m\s?m\s?e)\b/i;
const KARTE = /giro\s?-?\s?card|\bec\b|ec[- ]?(?:karte|cash)|electronic cash|karten?\s?-?\s?zahlung|kreditkarte|bankkarte|\bvisa\b|master\s?card|maestro|\bv\s?pay\b|american express|\bamex\b|\bdebit\b|kontaktlos|contactless|apple\s?pay|google\s?pay|\bunbar\b|bezahlt mit karte|\bkarte\b/i;
const BARWORT = /\bgeg(?:eben)?\b\.?|\bbar(?:geld|zahlung)?\b|r(?:ü|ue|u)ckgeld|\bzur(?:ü|ue|u)ck\b|wechselgeld/i;
const RUECK = /r(?:ü|ue|u)ckgeld|\bzur(?:ü|ue|u)ck\b|wechselgeld/i;
const GEGEBEN = /\bgeg(?:eben)?\b\.?|\bbar(?:geld|zahlung)?\b/i;
const KEIN_BON = /zahlbar bis|zahlungsziel|(?:bitte|innerhalb).{0,40}(?:überweis|ueberweis)|\bangebot\b|kontoauszug|kundennummer.*rechnungsnummer|rechnungsnummer.*kundennummer|mahnung|lieferschein|gehaltsabrechnung|auftragsbest(?:ä|ae)tigung/i;
const BONZEICHEN = [/\bbon\b|bon-?\s?nr|kassenbon|kassenbeleg|beleg-?\s?nr|quittung/i, /\bkasse\b|\bkassierer|bediener|es bediente|terminal/i, /\btse\b|transaktion|signatur|seriennummer/i, KARTE, BARWORT, /vielen dank|danke f(?:ü|ue)r ihren|auf wiedersehen|besuchen sie uns/i, /\b\d{1,2}:\d{2}\b/, /mwst|mw-?st|\bust\b/i, /steuer-?\s?nr|ust-?\s?id/i];
function zahlartVon(zeilen) {
    // „Kundenkarte“, „Karte Nr.“ der Treueprogramme und „keine Barauszahlung“ sagen nichts über die Zahlung
    const t = zeilen.filter((z) => !/kundenkarte|treuekarte|payback|bonuskarte|deutschlandcard|keine bar|geschenkkarte|speisekarte|\bbar\s?code|bar-?auszahlung/i.test(z));
    const karte = t.some((z) => KARTE.test(z)), bar = t.some((z) => (BARWORT.test(z) && !KARTE.test(z) && betraege(z).some((c) => c > 0)) || /\bbar\s*(?:bezahlt|zahlung)\b/i.test(z));
    if (!karte)
        return bar ? "bar" : "";
    // „Geg. girocard 7,92 · Rückgeld 0,00“ ist reine Kartenzahlung
    const barGeld = t.filter((z) => BARWORT.test(z) && !KARTE.test(z) && !RUECK.test(z)).flatMap(betraege).some((c) => c > 0), rueck = t.filter((z) => RUECK.test(z)).flatMap(betraege).some((c) => c !== 0);
    return barGeld || rueck ? "gemischt" : "karte";
}
/** Endnummer der Zahlungskarte: nur aus einer verdeckt gedruckten Nummer („############1234“, „XXXX XXXX XXXX 1234“), nur wenn genau eine dasteht. */
export function karteVon(zeilen) {
    const da = new Set();
    for (const z of zeilen) {
        if (/kundenkarte|treuekarte|payback|bonuskarte|deutschlandcard|geschenkkarte|iban/i.test(z))
            continue;
        for (const m of z.matchAll(/(?:[#*•xX][\s-]?){4,}(\d{4})(?!\d)/g))
            da.add(m[1]);
        const k = /kart\w*[^\d]{0,20}\.{4,}\s?(\d{4})(?!\d)/i.exec(z);
        if (k)
            da.add(k[1]);
    }
    return da.size === 1 ? [...da][0] : undefined;
}
/** Was ein Bon nach der ersten Summe noch abzieht. */
const ABZUG = /leergut|pfand|rabatt|nachlass|coupon|gutschein|bonus/i;
/** Bargeld an der Kasse oder ein Gutschein: bezahlt wurde etwas anderes als die Endsumme. */
const ANDERS = /bar(?:geld)?\s?-?\s?auszahlung|cash\s?-?\s?back|geschenk\s?-?\s?karte|gutschein|guthaben|leergut\s?bon|pfand\s?bon/i;
const JAHR_VOR = 400;
function tagVon(zeilen, heute) {
    for (const z of zeilen)
        for (const m of z.matchAll(/\b(\d{1,2})\s?[.\/-]\s?(\d{1,2})\s?[.\/-]\s?(\d{4}|\d{2})\b/g)) {
            const t = `${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
            if (istTag(t) && t <= tagPlus(heute, 1) && t >= tagPlus(heute, -JAHR_VOR))
                return t;
        }
    return null;
}
function ladenVon(zeilen) {
    for (const roh of zeilen.slice(0, 6)) {
        const z = roh.replace(/[^\p{L}\p{N}&.,'’ -]/gu, " ").replace(/\s+/g, " ").trim();
        if ((z.match(/\p{L}/gu) || []).length < 3 || /^\d/.test(z))
            continue;
        if (/stra(?:ß|ss)e|str\.|(?:platz|weg|allee|gasse)\s*\d|^bon\b|\bkasse\s*\d|\bbon-?\s?nr|\d{5}|tel\.?|telefon|www\.|\bust\b|steuer|kassenbon|quittung|beleg|rechnung|datum|herzlich|willkommen|öffnungszeit/i.test(z))
            continue;
        if (betraege(z).length)
            continue;
        const t = z.replace(/[.,' -]+$/, "").slice(0, 60);
        return t === t.toLocaleUpperCase("de") ? t.toLocaleLowerCase("de").replace(/(^|[\s&-])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase("de")) : t;
    }
    return "";
}
export function bonAuswerten(text, heute) {
    const zeilen = String(text || "").slice(0, 20000).replace(/\r/g, "").split("\n").map((z) => z.replace(/\s+/g, " ").trim()).filter(Boolean);
    const leer = { istBon: false, cent: null, summeSicher: false, zahlart: "", laden: "", tag: null, rueckgabe: false, grund: "kein Text" };
    if (!zeilen.length)
        return leer;
    const ganz = zeilen.join("\n"), zahlart = zahlartVon(zeilen), laden = ladenVon(zeilen), tag = tagVon(zeilen, heute);
    // Endsumme: Zeile mit Summenwort; steht die Zahl allein darunter, die nächste Zeile
    const kandidaten = [];
    zeilen.forEach((z, i) => {
        if (!SUMME.test(z) || NIE.test(z))
            return;
        let b = betraege(z);
        if (!b.length && zeilen[i + 1] && !/[\p{L}]{3,}/u.test(zeilen[i + 1].replace(/eur(?:o)?/gi, "")))
            b = betraege(zeilen[i + 1]);
        if (b.length)
            kandidaten.push(b[b.length - 1]);
    });
    const zeichen = BONZEICHEN.filter((m) => m.test(ganz)).length, istBon = kandidaten.length > 0 && zeichen >= 2 && !KEIN_BON.test(ganz) && zeilen.length <= 160;
    const verschieden = [...new Set(kandidaten)];
    let c = verschieden.length ? verschieden[verschieden.length - 1] : null, grund = c === null ? "keine Endsumme gefunden" : "";
    // zweite Stelle: Kartenbetrag, Gegeben − Rückgeld, oder die Artikel zusammen
    const summeZeile = zeilen.findIndex((z) => SUMME.test(z) && !NIE.test(z) && (betraege(z).length > 0 || betraege(zeilen[zeilen.indexOf(z) + 1] || "").length > 0));
    const nachher = zeilen.slice(Math.max(0, summeZeile) + 1), karten = nachher.filter((z) => (KARTE.test(z) || /\bbetrag\b/i.test(z)) && !NIE.test(z)).flatMap(betraege);
    const rueck = nachher.filter((z) => RUECK.test(z)).flatMap(betraege).map(Math.abs), gegeben = nachher.filter((z) => GEGEBEN.test(z) && !RUECK.test(z)).flatMap(betraege).map(Math.abs);
    const artikel = summeZeile > 0 ? zeilen.slice(0, summeZeile).filter((z) => !NIE.test(z) || /rabatt|nachlass|coupon/i.test(z)).filter((z) => !/^\d+(?:[.,]\d+)?\s*(?:x|×|\*|st|stk|kg)\b.*\d$/i.test(z) || betraege(z).length > 1).map((z) => betraege(z)).filter((b) => b.length).map((b) => b[b.length - 1]) : [];
    const bestaetigt = (x) => karten.includes(x) || gegeben.some((g) => g === Math.abs(x) || rueck.some((r) => g - r === Math.abs(x))) || (artikel.length >= 2 && artikel.reduce((a, b) => a + b, 0) === x);
    const treffer = verschieden.filter(bestaetigt);
    let summeSicher = false;
    if (treffer.length === 1) {
        c = treffer[0];
        summeSicher = true;
    }
    else if (treffer.length > 1)
        grund = "mehrere Summen passen";
    else if (c !== null)
        grund = verschieden.length > 1 ? "mehrere Summen, keine bestätigt" : "Endsumme steht nur einmal da";
    // „Summe 50,00 / Leergut -2,50 / Zu zahlen 47,50“ (0.9.74): die Artikel bestätigen nur die erste Summe, bezahlt wird die letzte. Geht der Abzug auf, gilt sie, sonst wird gefragt.
    const letzte = kandidaten[kandidaten.length - 1];
    if (summeSicher && c !== null && letzte > 0 && letzte < c && !karten.includes(c) && !gegeben.some((g) => g === c || rueck.some((r) => g - r === c))) {
        const abzug = nachher.filter((z) => ABZUG.test(z)).flatMap(betraege).reduce((a, b) => a + Math.abs(b), 0);
        summeSicher = abzug === c - letzte;
        c = letzte;
        if (!summeSicher)
            grund = "nach der Summe steht eine kleinere";
    }
    // Sagt die Zahlung etwas anderes als die Summe, ist nichts klar, auch wenn die Artikel aufgehen
    const kartenZahl = nachher.filter((z) => KARTE.test(z) && !NIE.test(z)).flatMap(betraege).filter((x) => x !== 0);
    if (summeSicher && c !== null) {
        const s = Math.abs(c), gab = gegeben.filter((g) => g > 0);
        if (nachher.some((z) => ANDERS.test(z) && betraege(z).some((x) => x !== 0)) || (kartenZahl.length && !kartenZahl.some((x) => Math.abs(x) === s)) || (gab.length && gab.reduce((a, b) => a + b, 0) < s && !kartenZahl.length) || (gab.length && rueck.some((r) => r > 0) && !gab.some((g) => rueck.some((r) => g - r === s)))) {
            summeSicher = false;
            grund = "bezahlt wurde ein anderer Betrag";
        }
    }
    // „Leergut Rückgabe -3,25“ mitten im Einkauf ist keine Rückgabe von Ware (Klaus 29.12.2026)
    const rueckgabe = c !== null && (c < 0 || zeilen.some((z) => /\b(?:retoure|r(?:ü|ue)ckgabe|storno|erstattung)\b/i.test(z) && !/leergut|pfand/i.test(z)));
    // Text ohne Zeilen (manche PDFs): welcher Betrag zur Summe gehört, ist nicht zu sagen – dann lieber keiner als ein falscher
    if (zeilen.length < 3 && new Set(betraege(ganz)).size > 1) {
        c = null;
        summeSicher = false;
        grund = "Zeilen nicht erkannt";
    }
    if (c === 0) {
        c = null;
        summeSicher = false;
        grund = "Endsumme ist null";
    }
    const karte = zahlart === "bar" ? undefined : karteVon(zeilen);
    return { istBon, cent: c === null ? null : Math.abs(c), summeSicher, zahlart, laden, tag, rueckgabe, grund, ...(karte ? { karte } : {}) };
}
/** Wie viele Endsummen stehen da (Summenwort mit Betrag, auch zwei in einer Zeile, wenn Bons nebeneinander lagen)? */
export const summenZahl = (t) => t.split("\n").filter((z) => !NIE.test(z)).reduce((n, z, _i, l) => n + (z.match(new RegExp(SUMME.source, "gi"))?.length && (betraege(z).length || betraege(l[_i + 1] || "").length) ? z.match(new RegExp(SUMME.source, "gi")).length : 0), 0);
/** Lohnt es sich, nach mehreren Bons zu sehen? Zwei Summenwörter und mehr als ein Betrag dabei. */
export const stapelVerdacht = (t) => { const w = t.match(new RegExp(SUMME.source, "gi")); return !!w && w.length >= 2 && BONZEICHEN.filter((m) => m.test(t)).length >= 2 && !/zahlbar bis|kontoauszug|mahnung|gehaltsabrechnung/i.test(t); };
/** Könnte das ein Bon sein? Billige Vorprüfung am ganzen Text, bevor die Datei selbst gelesen wird. */
export const bonVerdacht = (t) => SUMME.test(t) && !KEIN_BON.test(t) && t.length < 12000 && BONZEICHEN.filter((m) => m.test(t)).length >= 2;
/** Darf ohne Nachfrage gezählt werden? Alles muss klar sein: Bon, Summe, Zahlart, Tag, keine Rückgabe. */
export const bonKlar = (b) => b.istBon && b.cent !== null && b.summeSicher && (b.zahlart === "bar" || b.zahlart === "karte") && !!b.tag && !b.rueckgabe;

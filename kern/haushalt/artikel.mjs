// Aus der Privaten Akte, src/haushalt/artikel.ts, ohne Typen. Erzeugt von tools/kern-holen.mjs, nicht von Hand ändern.
/** Haushaltsbuch: was steht auf dem Bon? Gelesen wird mit dem Bon-Leser aus Mein Rezeptbuch (Klon, unverändert), hier nur auf Cent gerechnet und gegen die Endsumme
 *  geprüft. Geht es nicht auf, steht der Rest als „nicht gelesen“ da – nie wird etwas dazuerfunden. Rein, ohne KI. */
import { leseBon } from "../import/bon.mjs";
const MAX = 200;
/* Leergut, Pfand und Abzüge (Klaus 29.12.2026: „Leergutrücknahme … meistens ein Minus“). Den Betrag der Buchung entscheidet immer die Endsumme (bon.ts); hier geht es darum, dass die Liste ihn auch erklärt.
   Kassen drucken das Minus davor, dahinter („3,25-“) oder mit Abstand, das Leergut auf zwei Zeilen („13 x -0,25  -3,25“). Der Bon-Leser kennt nur „-3,25“ am Zeilenende, also bekommt er es so. */
const ABZUG = /leergut|pfand|rabatt|nachlass|coupon|gutschein|bonus|rückgabe|rücknahme/i, LEERGUT = /leergut|(?:pfand|flaschen)\s?-?\s?(?:rück|bon)/i, P = "\\d{1,4}[.,]\\d{2}", HINTEN = "(?:\\s*(?:€|EUR))?(?:\\s+[A-D12*]{1,2})?\\s*$";
const MINUS_HINTEN = new RegExp(`(${P})\\s?[-–−](${HINTEN})`, "i"), MINUS_FREI = new RegExp(`\\s[-–−]\\s*(?=${P}${HINTEN})`, "i"), ZAEHLT = new RegExp(`^\\s*\\d{1,3}\\s*(?:stk|st|stück)?\\s*[x×*]\\s*(-?)\\s?${P}\\s+(-?)(${P})${HINTEN}`, "i"), PREIS = new RegExp(`${P}-?${HINTEN}`, "i");
/* Stückzahl (Klaus 29.12.2026: „Einzelpreis, dann kommt der 4-Stück-Preis … manchmal ziemlich komplex“): jede Kasse druckt sie anders, der Bon-Leser kennt „NAME 3,96“ und darunter „4 x 0,99“. Umgestellt wird nur, wenn Anzahl mal Einzelpreis
   den Gesamtpreis ergibt – sonst bleibt die Zeile, wie sie dasteht (Nummern, Größen, Adressen sehen sonst leicht wie Mengen aus). */
const Q = "(\\d{1,3})", E1 = "(\\d{1,4}[.,]\\d{2})(?:\\s*(?:€|EUR))?", STK = "(?:\\s*(?:stk|st|stück)\\.?)?", MAL = "\\s*[x×*]\\s*", NAME = "(.*\\p{L}{2}.*?)", GES = `\\s+(${P})(${HINTEN})`;
const FORMEN = [
    [new RegExp(`^\\s*${Q}${STK}${MAL}${E1}\\s+${NAME}${GES}`, "iu"), (m) => [m[3], m[1], m[2], m[4], m[5]]], // 4x 0,95 Seife 3,80
    [new RegExp(`^${NAME}\\s+${E1}${MAL}${Q}${STK}${GES}`, "iu"), (m) => [m[1], m[3], m[2], m[4], m[5]]], // Joghurt 0,99 x 4 3,96
    [new RegExp(`^${NAME}\\s+${Q}${STK}(?:${MAL}|\\s+)${E1}${GES}`, "iu"), (m) => [m[1], m[2], m[3], m[4], m[5]]], // Joghurt 4 0,99 3,96
    [new RegExp(`^${NAME}\\s+${E1}\\s+${Q}${STK}${GES}`, "iu"), (m) => [m[1], m[3], m[2], m[4], m[5]]]
]; // Joghurt 0,99 4 3,96
const NUR_MENGE = new RegExp(`^\\s*${Q}${STK}(?:${MAL}|\\s+)${E1}(?:\\s*\\/\\s*(?:stk|st|stück)\\.?)?${GES}`, "iu"), inCent = (t) => Math.round(parseFloat(t.replace(",", ".")) * 100);
const passt = (n, e, g) => +n > 0 && Math.abs(+n * inCent(e) - inCent(g)) <= 1;
function mengen(zeilen) {
    const aus = [];
    for (const z of zeilen) {
        const n = NUR_MENGE.exec(z), vor = aus[aus.length - 1] || "";
        if (n && passt(n[1], n[2], n[3]) && /\p{L}{3}/u.test(vor) && !PREIS.test(vor) && !/^\s*(?:eur|euro|summe|gesamt|total)\s*$/i.test(vor)) {
            aus[aus.length - 1] = `${vor.trim()} ${n[3]}${n[4]}`;
            if (+n[1] > 1)
                aus.push(`${n[1]} x ${n[2]}`);
            continue;
        }
        let neu = null;
        for (const [form, teile] of FORMEN) {
            const m = form.exec(z);
            if (!m)
                continue;
            const [name, a, e, g, h] = teile(m);
            if (passt(a, e, g)) {
                neu = [`${name.trim()} ${g}${h}`, ...(+a > 1 ? [`${a} x ${e}`] : [])];
                break;
            }
        }
        aus.push(...(neu || [z]));
    }
    return aus;
}
/** „1,49B“, „2,99, Bl“, „1,39 B 1“: Steuerzeichen am Betrag und Reste der Papierkante dahinter */
const ENG = /(\d[.,]\d{2})[.,]?\s*([A-D])(?:[l|I!1]?(?:\s+\S{1,2})?)\s*$/;
function vorzeichen(text) {
    const aus = [];
    for (const roh of text.split(/\r?\n/)) {
        let z = roh.replace(ENG, "$1 $2").replace(MINUS_HINTEN, "-$1$2");
        if (ABZUG.test(z))
            z = z.replace(MINUS_FREI, " -");
        const n = ZAEHLT.exec(z), vor = aus[aus.length - 1] || "";
        if (n && (n[1] || n[2]) && ABZUG.test(vor) && !PREIS.test(vor)) {
            aus[aus.length - 1] = `${vor.trim()} -${n[3]}`;
            continue;
        }
        aus.push(ABZUG.test(z) ? z.replace(new RegExp(`\\s+\\d{1,3}\\s*[x×*]\\s*-?\\s?${P}(?=\\s+-?${P}${HINTEN})`, "i"), "") : z);
    }
    return aus;
}
/** `cent`: die Endsumme, wenn bekannt. Damit klären sich zwei Fälle, aber nur, wenn danach alles genau aufgeht: Leergut ohne Minus gedruckt, und ein Abzug erst unter der ersten Summe. */
export function artikelLesen(text, cent) {
    const zeilen = mengen(vorzeichen(String(text || "").slice(0, 20000))), l = lesen(zeilen.join("\n"));
    if (!cent || !l.length)
        return l;
    const rest = artikelRest(l, cent);
    if (!rest)
        return l;
    const plus = l.filter((x) => x.x && x.c > 0 && LEERGUT.test(x.n));
    if (plus.length && rest === -2 * plus.reduce((s, x) => s + x.c, 0))
        return l.map((x) => (plus.includes(x) ? { ...x, c: -x.c } : x));
    const ab = zeilen.findIndex((z) => /^\s*(?:summe|gesamt|total|zwischensumme)\b/i.test(z)), nach = ab < 0 ? [] : lesen(zeilen.slice(ab + 1).filter((z) => ABZUG.test(z)).join("\n")).filter((x) => x.c < 0);
    return nach.length && rest === nach.reduce((s, x) => s + x.c, 0) ? [...l, ...nach].slice(0, MAX) : l;
}
function lesen(text) {
    const { posten } = leseBon(text);
    return posten.filter((p) => p.preis != null && Number.isFinite(p.preis)).slice(0, MAX).map((p) => ({ n: String(p.name || "Ohne Namen").slice(0, 80), a: p.anzahl > 0 && p.anzahl < 1000 ? p.anzahl : 1, c: Math.round(p.preis * 100),
        ...(p.menge ? { m: p.menge, e: p.einheit || "" } : {}), ...(p.nebenbei ? { x: 1 } : {}) }));
}
/** Was von der Endsumme (positiv) keine Zeile erklärt. 0 = alles gelesen. */
export const artikelRest = (l, cent) => Math.abs(cent) - l.reduce((s, x) => s + x.c, 0);
/** Mehrere Lesungen desselben Bons: es gilt die, die aufgeht (Endsumme bestätigt, Artikel ergeben sie), sonst die, die am meisten erklärt; bei Gleichstand die frühere.
 *  Nennen zwei Lesungen verschiedene bestätigte Summen, ist keine sicher – dann fragt die App. */
export function besteLesung(texte, lesen) {
    let best = null;
    const summen = new Set();
    for (const text of texte) {
        const bon = lesen(text), l = artikelLesen(text, bon.cent), rund = bon.cent !== null && l.length > 0 && artikelRest(l, bon.cent) === 0;
        if (bon.summeSicher && bon.cent !== null)
            summen.add(bon.cent);
        const wert = (bon.istBon ? 8 : 0) + (bon.summeSicher ? 16 : 0) + (rund ? 32 : 0) + (bon.cent !== null ? 4 : 0) + (bon.zahlart ? 2 : 0) + (bon.tag ? 2 : 0) + (bon.cent ? Math.max(0, 1 - Math.abs(artikelRest(l, bon.cent)) / bon.cent) : Math.min(l.length, 99) / 100);
        if (!best || wert > best.wert)
            best = { text, bon, rund, wert };
    }
    if (best && summen.size > 1 && !best.rund)
        best.bon = { ...best.bon, summeSicher: false, grund: "zweimal gelesen, zwei Beträge" };
    return best && { text: best.text, bon: best.bon, rund: best.rund };
}
/** Gleiche Ware, andere Schreibweise: „MILCH 3,5%“ und „Milch 3,5 %“. */
export const artikelSchluessel = (n) => n.toLocaleLowerCase("de").normalize("NFC").replace(/[^\p{L}\p{N}%]+/gu, " ").replace(/\s+%/g, "%").trim();
/** So heißt es in der Liste: der Name, den der Nutzer vergeben hat, sonst der vom Bon. */
export const artikelName = (n, namen) => { const k = artikelSchluessel(n); return Object.prototype.hasOwnProperty.call(namen, k) ? namen[k] : n; };
/** Einkäufe zusammengezählt, je Ware einmal. `drin` wählt die Buchungen (Monat). Pfand und Tüten stehen extra. */
export function waren(buchungen, namen, drin) {
    const je = new Map();
    let ohne = 0, rest = 0, neben = 0, bons = 0;
    for (const b of buchungen) {
        if (b.cent >= 0 || !drin(b))
            continue;
        if (!b.artikel?.length) {
            ohne += -b.cent;
            continue;
        }
        bons++;
        rest += artikelRest(b.artikel, b.cent);
        b.artikel.forEach((x, nr) => {
            if (x.x) {
                neben += x.c;
                return;
            }
            const name = artikelName(x.n, namen), k = artikelSchluessel(name) || name, w = je.get(k) || { k, name, a: 0, c: 0, kaeufe: [] };
            je.set(k, w);
            w.a += x.e === "g" && x.a === 1 ? 1 : x.a;
            w.c += x.c;
            w.kaeufe.push({ buchung: b.id, nr, am: b.am, laden: b.gegen || b.titel, a: x.a, c: x.c, m: x.m, e: x.e });
        });
    }
    for (const w of je.values())
        w.kaeufe.sort((p, q) => q.am.localeCompare(p.am));
    return { waren: [...je.values()], bons, /** Ausgaben ganz ohne Artikel */ ohne, /** auf Bons nicht gelesen */ rest, neben };
}
/** „1,19 €“ je Stück, „2,99 €“ je Kilo: damit lassen sich Einkäufe vergleichen. */
export function stueckpreis(x) {
    if (x.e === "g" && x.m && x.a === 1 && x.m >= 20)
        return { cent: Math.round(x.c / x.m * 1000), je: "kg" };
    return x.a > 0 ? { cent: Math.round(x.c / x.a), je: "Stück" } : null;
}

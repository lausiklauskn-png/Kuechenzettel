// Aus der Privaten Akte, src/haushalt/rechnen.ts, ohne Typen. Erzeugt von tools/kern-holen.mjs, nicht von Hand ändern.
/** Haushaltsbuch, Rechenteil (Runde 1, 24.12.2026). Rein: ohne Tresor, ohne Oberfläche, ohne App-Namen – später unverändert für die Familienakte.
 *  Cent mit Vorzeichen (+ rein, − raus), Tage „JJJJ-MM-TT“, Monate „JJJJ-MM“.
 *
 *  Kontostand = letzter ANKER (eingegebener oder vom Auszug bestätigter Stand) plus alles, was danach dazukam. Ein neuer Anker ändert nichts an den
 *  Buchungen; was sich nicht erklären lässt, ist „nicht zugeordnet“ und wird von selbst kleiner, wenn man die fehlenden Buchungen nachträgt. */
export const BAR = "bar";
export const FAECHER_START = [
    { id: "lebensmittel", name: "Lebensmittel" }, { id: "haushalt", name: "Haushalt & Drogerie" }, { id: "wohnen", name: "Wohnen & Energie" },
    { id: "vertraege", name: "Verträge & Versicherungen" }, { id: "auto", name: "Auto & Fahrten" }, { id: "gesundheit", name: "Gesundheit" },
    { id: "kleidung", name: "Kleidung" }, { id: "freizeit", name: "Freizeit & Essen gehen" }, { id: "anschaffungen", name: "Anschaffungen" }, { id: "sonstiges", name: "Sonstiges" },
];
export const SONSTIGES = "sonstiges";
// ---------- Tage ----------
const zwei = (n) => String(n).padStart(2, "0");
export const monatVon = (tag) => tag.slice(0, 7);
export const monatPlus = (m, n) => { const i = Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1 + n; return `${Math.floor(i / 12)}-${zwei(((i % 12) + 12) % 12 + 1)}`; };
export const letzterTag = (m) => `${m}-${zwei(new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).getUTCDate())}`;
export const tagPlus = (tag, n) => { const d = new Date(`${tag}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const tageZwischen = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
export const istTag = (t) => typeof t === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(Date.parse(`${t}T12:00:00Z`)) && new Date(`${t}T12:00:00Z`).toISOString().slice(0, 10) === t;
/** Tag im Monat; den 31. gibt es im Februar nicht – dann der letzte Tag. */
export const tagIm = (m, tag) => { const l = letzterTag(m); return `${m}-${zwei(Math.min(Math.max(1, tag), Number(l.slice(8))))}`; };
// ---------- Stand ----------
const ankerFolge = (a) => [...a].sort((x, y) => x.am.localeCompare(y.am) || x.zeit.localeCompare(y.zeit));
/** Kommt diese Buchung zu diesem Stand noch dazu? Am selben Tag zählt, was danach eingetragen wurde. Eine vorgemerkte Kartenzahlung fehlt im Auszug noch. */
export function zaehltNach(b, a) {
    const am = (a.auszug && b.gebucht) || b.am;
    if (am !== a.am)
        return am > a.am || (!!a.auszug && b.stand === "vorgemerkt" && b.am >= tagPlus(a.am, -10));
    return b.angelegt > a.zeit || (!!a.auszug && b.stand === "vorgemerkt");
}
const summe = (l) => l.reduce((s, b) => s + b.cent, 0);
/** Stand eines Orts am Ende des Tages `bis`. Ohne Anker (Bestand von vor 0.9.69): `start` plus alles, wie bisher. */
export function standAm(alle, wo, anker, bis, start = 0) {
    const eigene = alle.filter((b) => b.wo === wo), folge = ankerFolge(anker);
    if (!folge.length)
        return start + summe(eigene.filter((b) => b.am <= bis));
    const a = folge.filter((x) => x.am <= bis).pop();
    if (a)
        return a.cent + summe(eigene.filter((b) => b.am <= bis && zaehltNach(b, a)));
    // vor dem ersten Anker: rückwärts gerechnet
    return folge[0].cent - summe(eigene.filter((b) => b.am > bis && !zaehltNach(b, folge[0])));
}
/** Je nachgetragenem Stand der Rest, den keine Buchung erklärt. Der erste Anker ist der Start und erklärt sich selbst. */
export function nichtZugeordnet(alle, wo, anker, start = null) {
    const eigene = alle.filter((b) => b.wo === wo), folge = ankerFolge(anker), aus = [];
    folge.forEach((a, i) => {
        if (!i && start === null)
            return;
        const vorher = i ? folge[i - 1] : null;
        const erklaert = (vorher ? vorher.cent : start) + summe(eigene.filter((b) => (!vorher || zaehltNach(b, vorher)) && !zaehltNach(b, a)));
        if (a.cent !== erklaert)
            aus.push({ am: a.am, cent: a.cent - erklaert });
    });
    return aus;
}
// ---------- Regelmäßig ----------
/** Fällige Tage einer Regel in (nach, bis] – `nach` selbst nicht: was am Tag des Eintragens fällig ist, steckt im geschätzten Stand. */
export function faellig(r, nach, bis) {
    const aus = [], von = nach > r.ab ? nach : r.ab, ende = r.bis && r.bis < bis ? r.bis : bis;
    for (let m = monatVon(von); m <= monatVon(ende); m = monatPlus(m, 1)) {
        if (r.takt > 1 && ((Number(m.slice(5, 7)) - (r.monat || 1)) % r.takt + r.takt) % r.takt)
            continue;
        const t = tagIm(m, r.tag);
        if (t > von && t <= ende)
            aus.push(t);
    }
    return aus;
}
export const regelSchluessel = (id, tag) => `${id}:${monatVon(tag)}`;
/** Buchungen aus „Regelmäßig“ bis `heute`, Stand „geschätzt“. Ersetzte (`regel` an einer echten Buchung) und weggenommene (`weg`) fehlen. */
export function erzeugen(regeln, echte, weg, heute) {
    const ersetzt = new Set(echte.map((b) => b.regel).filter(Boolean));
    return regeln.flatMap((r) => faellig(r, r.ab, heute).filter((t) => !ersetzt.has(regelSchluessel(r.id, t)) && !weg.has(regelSchluessel(r.id, t)))
        .map((t) => ({ id: `regel:${regelSchluessel(r.id, t)}`, wo: r.wo, am: t, cent: r.cent, titel: r.name, gegen: "", angelegt: `${t}T00:00:00.000Z`, stand: "geschaetzt", fach: r.fach, regel: regelSchluessel(r.id, t), erzeugt: true })));
}
/** Was in diesem Monat noch kommt (nur Anzeige, nie im Stand). */
export function erwartet(regeln, echte, weg, heute, monat) {
    const ersetzt = new Set(echte.map((b) => b.regel).filter(Boolean));
    return regeln.flatMap((r) => faellig(r, heute, letzterTag(monat)).filter((t) => monatVon(t) === monat && !ersetzt.has(regelSchluessel(r.id, t)) && !weg.has(regelSchluessel(r.id, t)))
        .map((t) => ({ regel: r.id, am: t, name: r.name, cent: r.cent }))).sort((a, b) => a.am.localeCompare(b.am));
}
/** Anteil im Monat: Jährliches durch zwölf. */
export const jeMonat = (r) => Math.round(r.cent / r.takt);
/** Ab wann gilt eine geänderte Regel, damit jeder Monat genau einmal zählt? War sie diesen Monat schon dran (oder ist schon bezahlt), ab dem nächsten; sonst noch in diesem. */
export function regelAb(alt, echte, weg, heute) {
    const jetzt = monatVon(heute), dran = [...faellig(alt, alt.ab, heute).map(monatVon), ...[...echte.map((b) => b.regel || ""), ...weg].filter((s) => s.startsWith(`${alt.id}:`)).map((s) => s.slice(-7))].filter((m) => m >= jetzt).sort().pop();
    const ab = letzterTag(dran || monatPlus(jetzt, -1));
    return ab > alt.ab ? ab : alt.ab;
}
// ---------- Fächer und Monat ----------
/** Zusammengelegte Fächer führen auf ihr Ziel; Unbekanntes ist „Sonstiges“. */
export function fachZiel(faecher, id) {
    let f = faecher.find((x) => x.id === id);
    for (let i = 0; f && f.ziel && i < 20; i++)
        f = faecher.find((x) => x.id === f.ziel);
    return f && !f.ziel ? f.id : SONSTIGES;
}
export function monatsBlick(alle, faecher, monat, fachVon) {
    const im = alle.filter((b) => monatVon(b.am) === monat && !b.umbuchung), je = {};
    for (const f of faecher)
        if (!f.ziel)
            je[f.id] = { cent: 0, n: 0 };
    let ein = 0, aus = 0;
    for (const b of im) {
        if (b.cent > 0) {
            ein += b.cent;
            continue;
        }
        aus -= b.cent;
        const f = fachZiel(faecher, fachVon(b));
        je[f] = je[f] || { cent: 0, n: 0 };
        je[f].cent -= b.cent;
        je[f].n++;
    }
    return { ein, aus, uebrig: ein - aus, faecher: je };
}
const FUELL = new Set("umbuchung gmbh mbh ohg gbr und der die das von fuer für kartenzahlung karte girocard visa mastercard debit lastschrift basislastschrift sepa einkauf ausgabe einnahme gutschrift ueberweisung überweisung dauerauftrag markt filiale sagt danke de eu www com zahlung abschlag beitrag rechnung ag kg se co eg ev ug am im an in zu ab ga ec st nr ta vn bic iban ref".split(" "));
export const woerter = (t) => t.toLocaleLowerCase("de").normalize("NFC").split(/[^\p{L}\p{N}&]+/u).map((w) => w.replace(/^&+|&+$/g, "")).filter((w) => w.length >= 2 && !/^\d+$/.test(w) && !FUELL.has(w));
// Auch „dm“, „H&M“, „o2“ sind Namen: zwei Zeichen reichen, gleich sein müssen sie dann ganz.
/** Klingt nach demselben Laden/Empfänger: ein Wort gleich oder ein Anfang des anderen (Bank-Texte sind oft abgeschnitten), ab vier Buchstaben. */
export function aehnlich(a, b) {
    const x = woerter(a), y = woerter(b);
    return x.some((p) => y.some((q) => p === q || (Math.min(p.length, q.length) >= 4 && (p.startsWith(q) || q.startsWith(p)))));
}
/** Sagt der Titel überhaupt, worum es geht? „Ausgabe“, „Einkauf“, „Kartenzahlung“ passen zu jedem Laden. */
const nichtssagend = (t) => !woerter(t).length;
/** Welche Zeile des Auszugs ist eine Buchung, die schon dasteht (von Hand, vom Bon, geschätzt)? Jede Zeile und jede Buchung höchstens einmal.
 *  `sicher` = zusammenführen; sonst fragt die App. Passt der Name nicht, wird nie still zusammengeführt. */
export function abgleichen(umsaetze, offene) {
    const alle = [];
    umsaetze.forEach((u, i) => {
        const text = `${u.gegen} ${u.titel}`;
        for (const b of offene) {
            if (Math.sign(b.cent) !== Math.sign(u.cent))
                continue;
            const tage = tageZwischen(b.am, u.am), gleich = b.cent === u.cent, holen = !!u.umbuchung && !!b.umbuchung, name = holen || aehnlich(`${b.gegen} ${b.titel}`, text);
            if (b.erzeugt) {
                if (Math.abs(tage) > 10)
                    continue;
                if (!(name && Math.abs(b.cent - u.cent) <= Math.abs(b.cent) * 0.5) && !(gleich && Math.abs(tage) <= 5))
                    continue;
                alle.push({ umsatz: i, buchung: b.id, sicher: name, wert: (name ? 100 : 0) + (gleich ? 50 : 0) - Math.abs(tage) });
            }
            else {
                if (!gleich || tage < -1 || tage > 10)
                    continue;
                const sicher = !!u.umbuchung === !!b.umbuchung && (name || nichtssagend(`${b.gegen} ${b.titel}`)); // Abheben und Ausgabe sind nie still dasselbe
                alle.push({ umsatz: i, buchung: b.id, sicher, wert: (name ? 100 : sicher ? 60 : 0) + 50 - Math.abs(tage) });
            }
        }
    });
    const u = new Set(), v = new Set(), aus = [];
    for (const p of alle.sort((a, b) => b.wert - a.wert || a.umsatz - b.umsatz)) {
        if (u.has(p.umsatz) || v.has(p.buchung))
            continue;
        u.add(p.umsatz);
        v.add(p.buchung);
        aus.push({ umsatz: p.umsatz, buchung: p.buchung, sicher: p.sicher });
    }
    return aus;
}
/** Welche Zeilen einer Datei sind neu? Gezählt wird je Schlüssel: zwei gleiche Einkäufe am selben Tag bleiben zwei, dieselbe Datei noch einmal bringt nichts.
 *  `gegen` (Empfänger) entscheidet mit: viele Banken schreiben bei jeder Karte denselben Zweck. Gleich zuerst, dann gleicher Anfang oder leer (jedes Format schreibt ihn anders); zwei verschiedene Läden bleiben zwei, auch am selben Ort. */
export function neueZeilen(schluessel, vorhandene, gegen = [], gegenDa = []) {
    const frei = new Set(vorhandene.keys()), alt = new Set(), anfang = (p, q) => { const x = woerter(p)[0], y = woerter(q)[0]; return !!x && !!y && (x.startsWith(y) || y.startsWith(x)); }, norm = (t) => (t || "").toLocaleLowerCase("de").replace(/[^\p{L}\p{N}]/gu, "");
    for (const genau of [true, false])
        schluessel.forEach((s, i) => {
            if (alt.has(i))
                return;
            for (const j of frei) {
                if (vorhandene[j] !== s)
                    continue;
                const a = norm(gegen[i]), b = norm(gegenDa[j]);
                if (genau ? a === b : !a || !b || a.startsWith(b) || b.startsWith(a) || anfang(gegen[i], gegenDa[j])) {
                    frei.delete(j);
                    alt.add(i);
                    break;
                }
            }
        });
    return schluessel.flatMap((_, i) => (alt.has(i) ? [] : [i]));
}

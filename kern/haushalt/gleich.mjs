// Aus der Privaten Akte, src/haushalt/gleich.ts, ohne Typen. Erzeugt von tools/kern-holen.mjs, nicht von Hand ändern.
/** Gleicher Inhalt ergibt immer denselben Text, egal in welcher Reihenfolge die Felder entstanden. */
export const fest = (w) => w === undefined || w === null ? "null" : Array.isArray(w) ? `[${w.map(fest).join(",")}]` : typeof w === "object" ? `{${Object.keys(w).filter((k) => w[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${fest(w[k])}`).join(",")}}` : JSON.stringify(w);
const leer = (w) => w === undefined || w === null;
/** Was hier seit dem letzten Mal geändert wurde, bekommt einen Zeitstempel. Wer eine Änderung schon gesehen hat und danach etwas anderes einträgt, ist immer der Jüngere – auch wenn seine Uhr nachgeht.
 *  `ganz(ding)`: fehlende Felder gelten als gelöscht. Dinge, die ganz fehlen, sagen nichts aus (ein geleerter Speicher löscht nie das andere Gerät). */
export function merken(heft, flach, geraet, zeit) {
    let n = 0;
    for (const [id, neu] of Object.entries(flach)) {
        const alt = (heft[id] = heft[id] || {});
        for (const f of new Set([...Object.keys(alt), ...Object.keys(neu)])) {
            const a = alt[f], w = leer(neu[f]) ? null : neu[f];
            if (fest(a ? a[0] : null) === fest(w))
                continue;
            alt[f] = [structuredClone(w), Math.max(zeit(id), a ? a[1] + 1 : 0), geraet];
            n++;
        }
    }
    return n;
}
const juenger = (a, b) => a[1] !== b[1] ? a[1] > b[1] : a[2] !== b[2] ? a[2] > b[2] : fest(a[0]) > fest(b[0]);
/** Das Heft des anderen Geräts dazunehmen. */
export function mischen(heft, fern) {
    let n = 0;
    for (const [id, d] of Object.entries(fern)) {
        if (!d || typeof d !== "object")
            continue;
        const hier = (heft[id] = heft[id] || {});
        for (const [f, x] of Object.entries(d))
            if (Array.isArray(x) && Number.isFinite(x[1]) && typeof x[2] === "string" && (!hier[f] || juenger(x, hier[f]))) {
                hier[f] = [x[0] ?? null, x[1], x[2]];
                n++;
            }
    }
    return n;
}
export const wert = (d, f) => d?.[f]?.[0] ?? undefined;
export const offenAus = (d) => Object.fromEntries(Object.entries(d).filter(([, x]) => !leer(x[0])).map(([f, x]) => [f, x[0]]));
const tageZw = (a, b) => Math.abs(Math.round((Date.parse(`${a}T12:00:00Z`) - Date.parse(`${b}T12:00:00Z`)) / 86400000));
const laden = (t) => String(t ?? "").toLocaleLowerCase("de").replace(/[^\p{L}\d]+/gu, " ").trim();
const HALBE_STUNDE = 1800000;
/** In welcher Buchung eine andere aufgegangen ist, auch über mehrere Schritte. */
export function wurzel(heft, id) { const da = new Set(); let x = id; for (;;) {
    const n = wert(heft[x], "_weg") ? String(wert(heft[x], "_in") || "") : "";
    if (!n || !heft[n] || da.has(n))
        return x;
    da.add(x);
    x = n;
} }
/** Dieselbe Zahlung von beiden Geräten: die Bank meldet sie auf Handy und Tablet, derselbe Auszug wird zweimal eingelesen, der Bon liegt hier und die Mitteilung dort. Eindeutiges wird eine Buchung, Fragliches
 *  eine Frage (`vielleicht`). Regeln:
 *   - Jede Buchung merkt sich, von welchen Geräten sie schon eine Meldung in sich trägt (`von`; `_m:<Gerät>`, wenn ein Gerät seine Mitteilung nur an eine fremde Buchung gehängt hat). Zusammen gehen nur welche ohne gemeinsames Gerät: zwei gleiche Zahlungen, die EIN Gerät gezählt hat, bleiben zwei,
 *     auch wenn die zweite erst Tage später kommt.
 *   - Worüber die App schon fragt (`vielleicht`) oder was der Nutzer getrennt hat (`zwei`: die Kennungen der anderen), geht nie still zusammen.
 *   - Es bleibt immer die Buchung mit der kleineren Kennung. Beide Geräte rechnen darum dasselbe, egal welches zuerst kommt.
 *   - `_hand` sagt, dass der Nutzer es war: „weg“ (herausgenommen), „ja“ (gehört zusammen). Hat er hier etwas geändert oder herausgenommen, das drüben gerade in einer anderen aufging, gilt das für die andere.
 *   - Was der Nutzer herausgenommen hat, kommt über das andere Gerät nicht wieder (Mitteilung: höchstens eine halbe Stunde auseinander; sonst ist es vielleicht ein neuer Einkauf und bleibt sichtbar). */
export function zwillinge(heft, geraet, jetzt) {
    let n = 0;
    const alle = Object.entries(heft).filter(([id]) => id.startsWith("z:")).map(([id, d]) => ({ id, d, v: offenAus(d) })).sort((a, b) => (a.id < b.id ? -1 : 1)), nach = new Map(alle.map((z) => [z.id, z])), von = new Map(alle.map((z) => [z.id, new Set([String(z.v._geraet || "")])]));
    const setzen = (z, f, w) => { if (w === null || w === undefined)
        delete z.v[f];
    else
        z.v[f] = w; if (fest(wert(z.d, f)) === fest(w))
        return; z.d[f] = [w ?? null, Math.max(jetzt, (z.d[f]?.[1] || 0) + 1), geraet]; n++; };
    const lebt = (z) => !z.v._weg, liste = (w) => (Array.isArray(w) ? w.map(String) : []), zwei = (a, b) => liste(a.v.zwei).includes(b.id) || liste(b.v.zwei).includes(a.id), getrennt = (a, b) => a.v.vielleicht === b.id || b.v.vielleicht === a.id || zwei(a, b);
    const fremd = (a, b) => ![...von.get(a.id)].some((g) => von.get(b.id).has(g)), umb = (z) => !!(z.v.zurKasse || z.v.vomKonto), haelfte = (z, p = z.v.paar) => (p ? alle.find((x) => x !== z && lebt(x) && x.v.paar === p && !!x.v.portemonnaie !== !!z.v.portemonnaie) : undefined);
    const dazu = (a, b) => { for (const g of von.get(b.id))
        von.get(a.id).add(g); };
    /** Von Hand Geändertes: das Feld ist jünger als die Buchung selbst. Es geht vor, egal welche der beiden bleibt. */
    const geaendert = (z, f) => !!z.d[f] && !!z.d._seit && z.d[f][1] > z.d._seit[1], mitnehmen = (a, b) => { for (const f of ["title", "fach", "am", "amountCents", "wofuer", "artikel"])
        if ((geaendert(b, f) || !a.d[f]) && !leer(b.v[f]) && (!geaendert(a, f) || b.d[f][1] > a.d[f][1]) && fest(a.v[f]) !== fest(b.v[f])) {
            setzen(a, f, b.v[f]);
            a.d[f][1] = Math.max(a.d[f][1], b.d[f][1]);
        } };
    // Zwei Geräte haben zugleich verschieden herum entschieden (A in B, B in A): eine von beiden bleibt
    for (const z of alle) {
        if (!z.v._weg || !z.v._in)
            continue;
        const da = [z.id];
        let x = String(z.v._in);
        while (heft[x] && wert(heft[x], "_weg") && wert(heft[x], "_in") && !da.includes(x)) {
            da.push(x);
            x = String(wert(heft[x], "_in"));
        }
        if (x === z.id && da.every((i) => i >= z.id)) {
            setzen(z, "_weg", null);
            setzen(z, "_in", null);
            setzen(z, "_hand", null);
        }
    }
    // Schon Aufgegangenes belegt den Platz seines Geräts. Haben zwei Geräte zugleich verschieden entschieden und steckt nun zweimal dasselbe Gerät in einer Buchung, kommt eine wieder heraus.
    for (const z of alle)
        if (z.v._weg && z.v._in) {
            const w = nach.get(wurzel(heft, z.id));
            if (!w || w === z)
                continue;
            if (z.v._hand === "weg") {
                setzen(z, "_hand", "gilt");
                if (lebt(w)) {
                    const h = haelfte(w);
                    for (const y of [w, h])
                        if (y) {
                            setzen(y, "_weg", 1);
                            setzen(y, "_hand", "weg");
                        }
                }
            }
            if (lebt(w))
                mitnehmen(w, z);
            if (z.v._hand || fremd(w, z))
                dazu(w, z);
            else {
                setzen(z, "_weg", null);
                setzen(z, "_in", null);
            }
        }
    for (const z of alle)
        for (const f of Object.keys(z.v))
            if (f.startsWith("_m:"))
                von.get(z.id).add(f.slice(3));
    for (const z of alle)
        if (lebt(z) && String(z.v.vielleicht || "").startsWith("z:")) {
            const w = wurzel(heft, String(z.v.vielleicht));
            if (w !== z.v.vielleicht)
                setzen(z, "vielleicht", w === z.id ? null : w);
        }
    /** Zwei werden eine; zurück kommt die, die bleibt: sie behält, was sie hat, und bekommt, was ihr fehlt. Eine Abhebung hat zwei Hälften (Konto und Bargeld), die gehen mit. */
    const eine = (x, y) => {
        const [a, b] = x.id < y.id ? [x, y] : [y, x], bonNeu = !a.v._bon && b.v._bon, ha = haelfte(a), hb = haelfte(b), frage = b.v.vielleicht;
        for (const [f, w] of Object.entries(b.v))
            if (!f.startsWith("_") && f !== "vielleicht" && f !== "zwei" && leer(a.v[f]))
                setzen(a, f, w);
        // Die Zeile vom Auszug und die eigene Buchung dazu: Name und Tag des Einkaufs bleiben, wie sie waren
        if (a.v._quelle === "Kontoauszug" && b.v._quelle !== "Kontoauszug") {
            if (b.v.title && !/^(?:ausgabe|einkauf|einnahme)$/i.test(String(b.v.title))) {
                setzen(a, "bankText", a.v.title);
                setzen(a, "title", b.v.title);
            }
            if (b.v.am)
                setzen(a, "am", b.v.am);
        }
        mitnehmen(a, b);
        if (bonNeu) {
            setzen(a, "_bon", true);
            if (laden(a.v.title) === laden(a.v.gegen) && b.v.title)
                setzen(a, "title", b.v.title);
        }
        setzen(b, "_weg", 1);
        setzen(b, "_in", a.id);
        dazu(a, b);
        for (const z of alle) {
            if (z.v.vielleicht === b.id)
                setzen(z, "vielleicht", z === a ? null : a.id);
            if (z !== a && liste(z.v.zwei).includes(b.id))
                setzen(z, "zwei", [...new Set(liste(z.v.zwei).map((i) => (i === b.id ? a.id : i)))].sort());
        }
        if (a.v.vielleicht === a.id)
            setzen(a, "vielleicht", null);
        const getr = [...new Set([...liste(a.v.zwei), ...liste(b.v.zwei)])].filter((i) => i !== a.id && i !== b.id).sort();
        if (getr.length)
            setzen(a, "zwei", getr);
        if (frage && frage !== a.id && !a.v.vielleicht && !getr.includes(String(frage))) {
            const w = nach.get(String(frage));
            if (!w || (lebt(w) && w !== a))
                setzen(a, "vielleicht", frage);
        }
        if (hb && hb !== ha && !hb.v._weg) {
            if (ha && !getrennt(ha, hb) && fremd(ha, hb))
                setzen(eine(ha, hb), "paar", a.v.paar);
            else if (!ha)
                setzen(hb, "paar", a.v.paar);
        }
        return a;
    };
    const weg = (tot, z) => { const h = haelfte(z); setzen(z, "_weg", 1); setzen(z, "_in", tot.id); dazu(tot, z); if (h)
        setzen(h, "_weg", 1); };
    const betrag = (z) => `${z.v.richtung}|${z.v.amountCents}`, um = (z) => Number(z.v.gemeldetUm) || 0;
    for (const [art, schl] of [
        ["auszug", (z) => (z.v.schluessel && (z.v._quelle === "Kontoauszug" || z.v.stand === "bestaetigt") ? `${z.v.konto}|${z.v.schluessel}|${laden(z.v.bankGegen ?? z.v.gegen)}` : null)],
        ["mitteilung", (z) => (z.v.gemeldet !== undefined ? `${z.v.konto}|${betrag(z)}|${z.v.am}|${laden(z.v.gemeldet)}` : null)],
    ]) {
        const gruppen = new Map();
        for (const z of alle) {
            if (z.v._weg && z.v._in)
                continue;
            const k = schl(z);
            if (k)
                gruppen.set(k, [...(gruppen.get(k) || []), z]);
        }
        const darf = (tot, z) => (art === "auszug" ? Date.parse(String(z.v._seit)) <= tot.d._weg[1] : um(tot) > 0 && um(z) > 0 && Math.abs(um(tot) - um(z)) <= HALBE_STUNDE);
        for (const g of gruppen.values()) {
            if (g.length < 2)
                continue;
            const plaetze = [];
            for (const z of g.sort((a, b) => um(a) - um(b) || (a.id < b.id ? -1 : 1))) {
                const p = plaetze.map((x, i) => ({ x, i })).filter(({ x }) => fremd(x, z) && !getrennt(x, z) && (lebt(x) === lebt(z) || darf(lebt(x) ? z : x, lebt(x) ? x : z))).sort((a, b) => Math.abs(um(a.x) - um(z)) - Math.abs(um(b.x) - um(z)) || a.i - b.i)[0];
                if (!p)
                    plaetze.push(z);
                else if (lebt(p.x) && lebt(z))
                    plaetze[p.i] = eine(p.x, z);
                else if (lebt(p.x)) {
                    weg(z, p.x);
                    plaetze[p.i] = z;
                }
                else if (lebt(z))
                    weg(p.x, z);
                else
                    dazu(p.x, z);
            }
        }
    }
    const ort = (z) => (z.v.portemonnaie ? "bar" : String(z.v.konto || "")), gleicher = new Map();
    for (const z of alle)
        if (lebt(z)) {
            const k = `${ort(z)}|${betrag(z)}`;
            gleicher.set(k, [...(gleicher.get(k) || []), z]);
        }
    for (const l of gleicher.values()) {
        if (l.length < 2)
            continue;
        // Mitteilung hier, Bon dort: gleicher Betrag, höchstens ein Tag, auf beiden Seiten nur eine Möglichkeit
        const m = l.filter((z) => z.v.gemeldet !== undefined && !z.v._bon), b = l.filter((z) => z.v._bon && z.v.gemeldet === undefined && !z.v.portemonnaie && z.v._quelle !== "Kontoauszug"), passt = (x, y) => lebt(x) && lebt(y) && fremd(x, y) && !zwei(x, y) && tageZw(x.v.am, y.v.am) <= 1; // auch, worüber schon gefragt wird, ist eine Möglichkeit
        for (const x of m) {
            const y = b.filter((q) => passt(x, q));
            if (y.length === 1 && m.filter((q) => passt(q, y[0])).length === 1 && !getrennt(x, y[0]))
                eine(x, y[0]);
        }
        // Sieht nach derselben aus, sicher ist es nicht: die App fragt. Bei einer Abhebung nur an der Hälfte auf dem Konto, die im Bargeld geht mit.
        for (const [i, x] of l.entries())
            for (const y of l.slice(i + 1)) {
                if (!lebt(x) || !lebt(y) || x.v._geraet === y.v._geraet || getrennt(x, y) || x.v.vielleicht || y.v.vielleicht || umb(x) !== umb(y) || (umb(x) && x.v.portemonnaie && haelfte(x) && haelfte(y)))
                    continue;
                const bank = [x, y].filter((q) => q.v._quelle === "Kontoauszug" || q.v.stand === "bestaetigt").length;
                const frage = bank === 2 ? false : bank === 1 ? tageZw(x.v.am, y.v.am) <= 10 : (x.v._bon && y.v._bon && x.v.am === y.v.am) || (tageZw(x.v.am, y.v.am) <= 1 && (x.v._bon || y.v._bon || x.v.gemeldet !== undefined || y.v.gemeldet !== undefined)) || (x.v.am === y.v.am && laden(x.v.title) === laden(y.v.title));
                if (frage)
                    setzen(y, "vielleicht", x.id);
            }
    }
    return n;
}

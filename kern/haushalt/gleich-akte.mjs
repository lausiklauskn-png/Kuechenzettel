// Aus der Privaten Akte, src/haushalt/gleich-akte.ts, ohne Typen. Erzeugt von tools/kern-holen.mjs, nicht von Hand ändern.
/** Abgleich zweier Geräte, Anschluss an das Register (0.9.75): aus den Datensätzen des Haushaltsbuchs werden Dinge mit weltweit eindeutigen Kennungen, und zurück. Die laufenden Nummern des Registers
 *  („ZAHLUNG-0007“) gibt es auf jedem Gerät für sich, darum trägt jeder Datensatz dazu `gid`. Bons und Auszüge selbst gehen nicht mit: nur, dass es einen gibt (`_bon`).
 *    k:<gid> Konto · z:<gid> Buchung · f:<id> Fach · r:<id> Regelmäßiges · a:bar|<gid> eingegebene Stände · b:kopf|gelernt|namen|liste|firma|weg */
import { BAR } from "./rechnen.mjs";
import { fest, offenAus, wert, wurzel } from "./gleich.mjs";
const lebt = (r) => r.status !== "archiviert";
export const istKonto = (r) => r.recordType === "object" && !!r.data.bankkonto;
export const istZahlung = (r) => r.recordType === "payment" && !!(r.data.portemonnaie || r.data.bank);
/** Monat vorn: so liegt ein Monat zusammen, und nur der geänderte geht hinaus. */
export const neueGid = (jetzt = new Date()) => `${jetzt.toISOString().slice(0, 7).replace("-", "")}-${crypto.randomUUID()}`;
export const teilVonDing = (id) => (id.startsWith("z:") && /^z:\d{6}-/.test(id) ? id.slice(2, 8) : "kern");
/** Nur auf diesem Gerät gültig: die Kennung der Mitteilung in Android und der Hinweis, dass der Bon anderswo liegt. `urheber`, `aufgegangen`, `vonHand` stehen im Heft als `_geraet`, `_in`, `_hand`; am Datensatz stehen sie,
 *  damit nichts verloren geht, wenn die App zwischen dem Register und dem Heft endet. */
const HIER = new Set(["urheber", "aufgegangen", "vonHand", "gid", "konto", "vielleicht", "schluessel", "meldung", "bonFern"]);
const schluesselRest = (s) => { const t = String(s || ""), i = t.indexOf("|"); return i < 0 ? t : t.slice(i + 1); };
/** Fehlt noch eine Kennung, oder steht dieselbe zweimal da (Backup vom anderen Gerät eingelesen)? */
export function gidFehlt(records) { const da = new Set(); for (const r of records) {
    if (!lebt(r) || !(istKonto(r) || istZahlung(r)))
        continue;
    const g = String(r.data.gid || "");
    if (!g || da.has(g))
        return true;
    da.add(g);
} return false; }
export function gidSetzen(akte, buch) {
    const da = new Map(), ersatz = new Map();
    for (const r of akte.records) {
        if (!lebt(r) || !(istKonto(r) || istZahlung(r)))
            continue;
        const g = String(r.data.gid || ""), alt = g ? da.get(g) : undefined;
        if (alt) {
            r.status = "archiviert";
            ersatz.set(r.id, alt.id);
            for (const b of akte.relations)
                if (b.fromId === r.id && !akte.relations.some((x) => x.fromId === alt.id && x.toId === b.toId && x.relationType === b.relationType))
                    b.fromId = alt.id;
            continue;
        }
        if (!g)
            r.data.gid = neueGid(new Date(Date.parse(r.createdAt) || Date.now()));
        da.set(String(r.data.gid), r);
    }
    if (ersatz.size) {
        for (const r of akte.records)
            if (typeof r.data.konto === "string" && ersatz.has(r.data.konto))
                r.data.konto = ersatz.get(r.data.konto);
        for (const r of buch.regelmaessig)
            r.wo = ersatz.get(r.wo) || r.wo;
        for (const [a, b] of ersatz)
            if (buch.anker[a]) {
                buch.anker[b] = buch.anker[b] || buch.anker[a];
                delete buch.anker[a];
            }
    }
}
/** So sieht das Buch auf diesem Gerät aus. Was vor dem Verbinden schon herausgenommen war, geht niemanden an. Was danach kam und gleich wieder wegging, muss das andere Gerät wissen: es hat vielleicht dieselbe Zahlung gemeldet. */
export function flachAus(records, relations, buch, heft, geraet) {
    const aus = {}, schonDa = Object.keys(heft).length > 0, dabei = Number(heft[`g:${geraet}`]?.name?.[1]) || Infinity, gid = new Map(), beleg = new Set(relations.filter((r) => r.fromType === "payment" && r.toType === "document" && r.relationType !== "Kontoauszug").map((r) => r.fromId));
    for (const r of records)
        if (r.data.gid && (istKonto(r) || istZahlung(r)))
            gid.set(r.id, String(r.data.gid));
    const lebend = new Set(records.filter((r) => lebt(r) && gid.has(r.id)).map((r) => gid.get(r.id)));
    for (const r of records) {
        const g = gid.get(r.id);
        if (!g)
            continue;
        const konto = istKonto(r), id = `${konto ? "k" : "z"}:${g}`;
        if (!lebt(r) && ((!heft[id] && !(Date.parse(r.createdAt) >= dabei)) || lebend.has(g)))
            continue;
        const d = r.data, f = {};
        for (const [k, w] of Object.entries(d))
            if (!HIER.has(k) && !k.startsWith("_") && w !== undefined && w !== null)
                f[k] = w;
        if (!konto) {
            if (d.bank) {
                const k = gid.get(String(d.konto || ""));
                if (!k)
                    continue;
                f.konto = k;
            }
            if (d.schluessel)
                f.schluessel = schluesselRest(d.schluessel);
            const v = String(d.vielleicht || "");
            if (v) {
                const x = v.startsWith("regel:") ? v : gid.has(v) ? `z:${gid.get(v)}` : null;
                if (x)
                    f.vielleicht = x;
            }
            if (beleg.has(r.id) || d.bonFern)
                f._bon = true;
        }
        f._quelle = r.source || null;
        f._seit = r.createdAt;
        f._geraet = wert(heft[id], "_geraet") ?? (schonDa ? d.urheber : undefined) ?? geraet;
        // Dieses Gerät hat seine eigene Mitteilung an diese Buchung gehängt: es hat hier seinen Platz, auch wenn die Buchung vom anderen kommt
        for (const [k, x] of Object.entries(heft[id] || {}))
            if (k.startsWith("_m:") && x[0])
                f[k] = 1;
        if (d.meldung && f._geraet !== geraet)
            f[`_m:${geraet}`] = 1;
        if (!lebt(r)) {
            f._weg = 1;
            const ein = wert(heft[id], "_in") ?? d.aufgegangen, hand = wert(heft[id], "_weg") ? wert(heft[id], "_hand") : d.vonHand ? "ja" : d.aufgegangen ? undefined : "weg";
            if (ein)
                f._in = ein;
            if (hand)
                f._hand = hand;
        }
        aus[id] = f;
    }
    if (!buch.id)
        return aus;
    for (const x of buch.faecher)
        aus[`f:${x.id}`] = { ...x, id: undefined };
    const regeln = new Set();
    for (const x of buch.regelmaessig) {
        const wo = x.wo === BAR ? BAR : gid.get(x.wo);
        if (!wo)
            continue;
        regeln.add(x.id);
        aus[`r:${x.id}`] = { ...x, id: undefined, wo };
    }
    for (const id of Object.keys(heft))
        if (id.startsWith("r:") && !regeln.has(id.slice(2)) && !wert(heft[id], "_weg"))
            aus[id] = { ...offenAus(heft[id]), _weg: 1 };
    aus["b:kopf"] = { start: buch.start, reihe: buch.faecher.map((x) => x.id) };
    aus["b:gelernt"] = { ...buch.gelernt };
    aus["b:namen"] = { ...buch.namen };
    if (heft["b:liste"] || Object.keys(buch.liste || {}).length)
        aus["b:liste"] = { ...buch.liste };
    if (heft["b:firma"] || Object.keys(buch.firma || {}).length)
        aus["b:firma"] = { ...buch.firma };
    aus["b:weg"] = Object.fromEntries(buch.weg.map((x) => [x, 1]));
    const orte = new Map([[BAR, BAR], ...records.filter((r) => istKonto(r) && gid.has(r.id)).map((r) => [r.id, gid.get(r.id)])]);
    for (const [wo, g] of orte) {
        const l = buch.anker[wo] || [];
        if (l.length || heft[`a:${g}`])
            aus[`a:${g}`] = Object.fromEntries(l.map((a) => [a.zeit, a]));
    }
    return aus;
}
/** „Neu anfangen“ zurücknehmen: das Alte kommt wieder, und was inzwischen dazukam (vom anderen Gerät oder hier), bleibt daneben stehen. */
export function neuanfangZurueck(buch, alt) {
    const da = new Set(alt.regelmaessig.map((x) => x.id));
    buch.regelmaessig = [...alt.regelmaessig, ...buch.regelmaessig.filter((x) => !da.has(x.id))];
    buch.weg = [...new Set([...alt.weg, ...buch.weg])];
    buch.start = alt.start || buch.start;
    buch.anker = Object.fromEntries([...new Set([...Object.keys(alt.anker), ...Object.keys(buch.anker)])].map((wo) => [wo, [...new Map([...(alt.anker[wo] || []), ...(buch.anker[wo] || [])].map((a) => [a.zeit, a])).values()].sort((x, y) => x.zeit.localeCompare(y.zeit))]));
    buch.gesehen = { ...alt.gesehen, ...buch.gesehen };
    buch.offen = { ...Object.fromEntries(Object.entries(alt.offen).filter(([k]) => !buch.gesehen[k])), ...buch.offen };
}
const nummern = (records) => new Map(records.filter((r) => r.data.gid && (istKonto(r) || istZahlung(r))).map((r) => [r.id, String(r.data.gid)]));
/** Verweise auf andere Datensätze übersetzen: Nummer → `gid` beim Aufheben, zurück beim Holen. */
const verweise = (d, um) => { const n = structuredClone(d); for (const k of ["konto", "vielleicht"])
    if (typeof n[k] === "string" && um.has(n[k]))
        n[k] = um.get(n[k]); return n; };
const alsListe = (t) => Object.entries(t).map(([k, w]) => { const i = k.lastIndexOf("#"); return i < 0 ? [k, null, w] : [k.slice(0, i), k.slice(i + 1), w]; });
const alsTafel = (l) => Object.fromEntries(l.map(([dok, teil, w]) => [teil === null ? dok : `${dok}#${teil}`, w]));
/** Vor dem Ersetzen: so sieht das Buch jetzt aus. Jede Buchung braucht dafür schon ihre Kennung (`gidSetzen`). */
export function buchBild(records, buch) {
    const nach = nummern(records), { vorher: _v, id: _i, ...rest } = structuredClone(buch);
    const b = rest;
    b.regelmaessig = buch.regelmaessig.map((x) => ({ ...x, wo: nach.get(x.wo) || x.wo }));
    b.anker = Object.fromEntries(Object.entries(buch.anker).map(([k, l]) => [nach.get(k) || k, structuredClone(l)]));
    b.gesehen = alsListe(buch.gesehen);
    b.offen = structuredClone(alsListe(buch.offen));
    return { buch: b, satz: new Map(records.filter((r) => lebt(r) && nach.has(r.id)).map((r) => [nach.get(r.id), { id: r.id, konto: istKonto(r), data: verweise(r.data, nach) }])) };
}
/** Nach dem Ersetzen: aufheben, was es jetzt nicht mehr so gibt. Steht alles noch da (dasselbe Buch, nur neu verbunden), wird nichts aufgehoben. Höchstens drei Stände. */
export function buchAufheben(records, buch, alt, jetzt) {
    const nach = nummern(records), da = new Map(records.filter((r) => lebt(r) && nach.has(r.id)).map((r) => [nach.get(r.id), verweise(r.data, nach)])), kopien = {};
    let fehlt = false;
    const kern = (d) => fest(Object.fromEntries(Object.entries(d).filter(([k, w]) => !HIER.has(k) && !k.startsWith("_") && w !== null && w !== undefined)));
    for (const [g, x] of alt.satz) {
        const r = da.get(g);
        if (!r) {
            fehlt = true;
            const alter = records.find((y) => y.id === x.id);
            if (!alter || fest(verweise(alter.data, nach)) !== fest(x.data))
                kopien[g] = x.data;
        }
        else if (kern(r) !== kern(x.data) || r.konto !== x.data.konto) {
            fehlt = true;
            kopien[g] = x.data;
        }
    }
    const regeln = new Set(buch.regelmaessig.map((x) => x.id));
    if (alt.buch.regelmaessig.some((x) => !regeln.has(x.id)))
        fehlt = true;
    const staende = new Set(Object.values(buch.anker).flat().map((a) => a.zeit));
    if (Object.values(alt.buch.anker).flat().some((a) => !staende.has(a.zeit)))
        fehlt = true;
    if (!fehlt)
        return false;
    buch.vorher = [{ am: jetzt, zahl: [...alt.satz.values()].filter((x) => !x.konto).length, satz: Object.fromEntries([...alt.satz].map(([g, x]) => [g, x.id])), kopien, buch: alt.buch }, ...(buch.vorher || [])].slice(0, 3);
    return true;
}
/** Das jüngste aufgehobene Buch gilt wieder, genau so wie damals. Das jetzige muss vorher aufgehoben und geleert sein. Gelerntes (Fach, Namen, Firma) kommt zusammen, davon geht nie etwas verloren. */
export function buchHolen(records, buch, v, jetzt) {
    const nr = new Map(), satz = new Map();
    let n = 0;
    for (const [g, id] of Object.entries(v.satz)) {
        const passt = (r) => String(r.data.gid || "") === g && (istKonto(r) || istZahlung(r)), r = records.find((x) => x.id === id && passt(x)) || records.find(passt);
        if (r) {
            nr.set(g, r.id);
            satz.set(g, r);
        }
    }
    for (const [g, r] of satz) {
        if (v.kopien[g]) {
            r.data = verweise(v.kopien[g], nr);
            if (r.data.bank && r.data.schluessel)
                r.data.schluessel = `${String(r.data.konto).replace(/\s/g, "").slice(-8)}|${schluesselRest(r.data.schluessel)}`;
        }
        r.status = "aktiv";
        r.updatedAt = jetzt;
        if (istZahlung(r))
            n++;
    }
    const b = structuredClone(v.buch);
    buch.faecher = b.faecher;
    buch.start = b.start;
    buch.weg = b.weg;
    buch.liste = b.liste;
    buch.gelernt = { ...buch.gelernt, ...b.gelernt };
    buch.namen = { ...buch.namen, ...b.namen };
    buch.firma = { ...buch.firma, ...b.firma };
    buch.regelmaessig = b.regelmaessig.map((x) => ({ ...x, wo: nr.get(x.wo) || x.wo }));
    buch.anker = Object.fromEntries(Object.entries(b.anker).map(([k, l]) => [nr.get(k) || k, l]));
    buch.gesehen = { ...buch.gesehen, ...alsTafel(b.gesehen) };
    buch.offen = alsTafel(b.offen);
    return n;
}
/** Fehlt hier etwas ganz, das im Heft lebt? Buchungen und Konten werden im Register nie gelöscht, nur archiviert. Fehlt eine, ist das Register ein anderes: verloren und neu angelegt oder ein älterer Stand.
 *  Dann holt dieses Gerät nur auf. Was ein leeres Register zeigt (Fächer wie am ersten Tag, nichts Gelerntes, nichts Regelmäßiges), ist keine Änderung des Nutzers und darf dem anderen Gerät nichts wegnehmen. */
export function registerFremd(records, heft) {
    const da = new Set(records.filter((r) => r.data.gid && (istKonto(r) || istZahlung(r))).map((r) => `${istKonto(r) ? "k" : "z"}:${r.data.gid}`));
    return Object.keys(heft).some((id) => /^[kz]:/.test(id) && !wert(heft[id], "_weg") && !da.has(id));
}
/** Der jüngste Eintrag im Protokoll des Registers. Jedes Schreiben setzt einen neuen davor. */
export const spurVon = (akte) => String(akte.auditLog?.[0]?.id || "");
/** Stammt dieses Register von dem Stand ab, den der letzte Abgleich gesehen hat? Kennt sein Protokoll die gemerkte Spur nicht, ist es ein früherer Stand (zurückgeholt, eingelesen) oder ein neu begonnenes. Dasselbe gilt, wenn seither ein anderer Stand hereinkam.
 *  Die Nummer reicht dafür nicht: ein zurückgeholter Stand bekommt eine neue, höhere. Ohne gemerkte Spur (Fassungen bis 0.9.80) gelten nur Nummer und fehlende Buchungen. */
export function spurFehlt(akte, spur) {
    if (!spur)
        return false;
    const log = akte.auditLog || [], i = log.findIndex((e) => e.id === spur);
    return i < 0 || log.slice(0, i).some((e) => EINGESPIELT.has(String(e.action)));
}
/** Danach wurde ein anderer Stand hereingeholt. Beim Zusammenführen kommt das Protokoll beider Seiten herein, vom Portemonnaie aber nur eine: die Spur kann dastehen, obwohl ihr Inhalt fehlt. */
const EINGESPIELT = new Set(["Stand zurückgeholt", "Backup eingelesen", "Backup zusammengeführt", "Paket eingelesen", "Abgleich mit der Festplatte"]);
/** Das zusammengeführte Heft in das Register dieses Geräts. Angefasst wird nur, was abweicht. Gibt die neu dazugekommenen Buchungen zurück. */
export function anwenden({ akte, buch, jetzt, neu, verknuepfen }, heft, flach) {
    const nach = new Map(), frisch = [];
    for (const r of akte.records)
        if (r.data.gid && (istKonto(r) || istZahlung(r)) && (lebt(r) || !nach.has(String(r.data.gid))))
            nach.set(String(r.data.gid), r);
    const ohneLeere = (f = {}) => Object.fromEntries(Object.entries(f).filter(([, w]) => w !== null && w !== undefined)), anders = (id) => fest(offenAus(heft[id])) !== fest(ohneLeere(flach[id])), dinge = (art) => Object.keys(heft).filter((id) => id.startsWith(`${art}:`)).sort(), roh = (id) => Object.fromEntries(Object.entries(offenAus(heft[id])).filter(([k]) => !k.startsWith("_")));
    const satzFuer = (id, art) => {
        const g = id.slice(2), weg = !!wert(heft[id], "_weg");
        let r = nach.get(g);
        if (!r) {
            if (weg)
                return null;
            r = neu(art, { ...roh(id), gid: g }, String(wert(heft[id], "_quelle") || "Portemonnaie"));
            r.createdAt = String(wert(heft[id], "_seit") || r.createdAt);
            nach.set(g, r);
            if (art === "payment")
                frisch.push(r.id);
        }
        r.status = weg ? "archiviert" : "aktiv";
        r.updatedAt = jetzt;
        return r;
    };
    for (const id of dinge("k"))
        if (anders(id)) {
            const r = satzFuer(id, "object");
            if (r)
                r.data = { ...roh(id), gid: id.slice(2) };
        }
    const zahlungen = dinge("z").filter(anders);
    for (const id of zahlungen)
        satzFuer(id, "payment"); // erst alle da, dann die Verweise aufeinander
    for (const id of zahlungen) {
        const r = nach.get(id.slice(2));
        if (!r)
            continue;
        const d = { ...roh(id), gid: id.slice(2) }, alt = r.data;
        if (alt.meldung)
            d.meldung = alt.meldung;
        if (d.bank) {
            const k = nach.get(String(d.konto));
            d.konto = k ? k.id : alt.konto ?? "";
            if (d.schluessel)
                d.schluessel = `${String(d.konto).replace(/\s/g, "").slice(-8)}|${d.schluessel}`;
        }
        const v = String(d.vielleicht || "");
        if (v && !v.startsWith("regel:")) {
            const x = nach.get(v.slice(2));
            if (x)
                d.vielleicht = x.id;
            else
                delete d.vielleicht;
        }
        if (wert(heft[id], "_bon") && !akte.relations.some((x) => x.fromId === r.id && x.toType === "document" && x.relationType !== "Kontoauszug"))
            d.bonFern = true;
        const von = wert(heft[id], "_geraet"), ein = wert(heft[id], "_weg") && wert(heft[id], "_in");
        if (von)
            d.urheber = von;
        if (ein)
            d.aufgegangen = ein;
        if (ein && wert(heft[id], "_hand") === "ja")
            d.vonHand = 1;
        r.data = d;
    }
    // In einer anderen aufgegangen: was hier daran hing (Bon, Auszug, Kennung der Mitteilung), geht zur bleibenden Buchung
    for (const id of zahlungen) {
        const ziel = wurzel(heft, id), r = nach.get(id.slice(2)), z = ziel !== id ? nach.get(ziel.slice(2)) : undefined;
        if (!r || !z || lebt(r))
            continue;
        if (r.data.meldung && !z.data.meldung)
            z.data.meldung = r.data.meldung;
        for (const b of akte.relations.filter((x) => x.fromId === r.id && x.toType === "document")) {
            verknuepfen(z.id, b.toId, b.relationType);
            if (b.relationType !== "Kontoauszug")
                delete z.data.bonFern;
        }
    }
    const ort = (g) => (g === BAR ? BAR : nach.get(String(g))?.id);
    if (dinge("f").some(anders) || ["b:kopf", "b:gelernt", "b:namen", "b:liste", "b:firma", "b:weg"].some((id) => heft[id] && anders(id))) {
        const f = new Map(dinge("f").map((id) => [id.slice(2), { ...roh(id), id: id.slice(2) }])), reihe = wert(heft["b:kopf"], "reihe") || [];
        buch.faecher = [...reihe.map((x) => f.get(x)).filter((x) => !!x), ...[...f.values()].filter((x) => !reihe.includes(x.id))];
        buch.start = wert(heft["b:kopf"], "start") || null;
        buch.gelernt = roh("b:gelernt");
        buch.namen = roh("b:namen");
        if (heft["b:liste"])
            buch.liste = roh("b:liste");
        if (heft["b:firma"])
            buch.firma = roh("b:firma");
        buch.weg = Object.keys(offenAus(heft["b:weg"] || {}));
    }
    if (dinge("r").some(anders))
        buch.regelmaessig = [...buch.regelmaessig.filter((x) => !heft[`r:${x.id}`]), ...dinge("r").filter((id) => !wert(heft[id], "_weg")).map((id) => ({ ...roh(id), id: id.slice(2), wo: ort(wert(heft[id], "wo")) || "" }))];
    for (const id of dinge("a"))
        if (anders(id)) {
            const wo = ort(id.slice(2));
            if (wo)
                buch.anker[wo] = Object.values(offenAus(heft[id])).sort((x, y) => x.zeit.localeCompare(y.zeit));
            if (wo && !buch.anker[wo].length)
                delete buch.anker[wo];
        }
    return frisch;
}
/** Würde `anwenden` hier überhaupt etwas ändern? Vieles im Heft geht dieses Gerät nichts an (Namen der Geräte, Herausgenommenes, das es nie hatte). Ohne diese Frage schriebe jede Runde das ganze Register. */
export function aendertHier(akte, buch, heft, flach) {
    const da = structuredClone({ records: akte.records.filter((r) => istKonto(r) || istZahlung(r)), relations: akte.relations.filter((r) => r.fromType === "payment") }), b = structuredClone(buch), bild = () => fest([da.records.map((r) => [r.id, r.status, r.data]), da.relations.map((r) => [r.fromId, r.toId, r.relationType]), b]), vor = bild();
    let n = 0;
    anwenden({ akte: da, buch: b, jetzt: "", neu: (art, data, source) => { const r = { id: `neu-${n++}`, recordType: art, status: "aktiv", createdAt: "", updatedAt: "", source, data }; da.records.push(r); return r; }, verknuepfen: (von, dok, wort) => { if (!da.relations.some((x) => x.fromId === von && x.toId === dok && x.relationType === wort))
            da.relations.push({ fromType: "payment", fromId: von, toType: "document", toId: dok, relationType: wort }); } }, heft, flach);
    return bild() !== vor;
}

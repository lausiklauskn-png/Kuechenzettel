// Küchen-Kern · Abgleich zwischen Geräten, Rechenteil (Klaus 29.12.2026: Rezepte und Einkaufsliste über Tablet und Handy abgleichen, „genauso wie das Portemonnaie“).
// Rein: ohne Netz, ohne Speicher, ohne App. Dieselbe Bauart wie Private-Akte src/haushalt/gleich.ts.
// Beide Geräte führen dasselbe Heft aus „Dingen“ (ein Rezept, ein Posten der Liste, ein Laden …) mit Feldern. Zu jedem Feld gehört, wann und auf welchem Gerät es
// zuletzt gesetzt wurde: [wert, zeit, geraet]. Zusammengeführt wird Feld für Feld, das jüngere gewinnt. Die Reihenfolge ist egal, zweimal schadet nie.
//  - Was im Heft des anderen fehlt, löscht hier nie etwas. Gelöscht ist nur, was ausdrücklich gelöscht wurde, und zwar genau das, was der Löschende gesehen hat: jedes Anlegen trägt eine
//    Nummer je Gerät (`_da`: { geraet: nummer }), jedes Löschen nennt die Nummern, die es meint (`_weg`, ebenso). Setzt jemand dasselbe Gericht unterwegs neu auf die Liste, trifft eine
//    Löschung von zu Hause, die er nie gesehen hat, das neue nicht. Mit Uhrzeiten allein ging das verloren (Prüfung 29.12.2026).
//    Wer löscht, vermerkt auch, welche Fassung jedes Feldes er dabei gesehen hat (`_s`). Holt er es mit „Rückgängig“ zurück und hat ein anderes Gerät es inzwischen geändert, gilt dessen
//    Änderung weiter: ein Feld bleibt, wie es dort ist, ein anderer Rezepttext kommt als zweite Fassung dazu. Hat jemand ungesehen etwas dazugetan (mehr vom selben Posten), lebt das Gelöschte
//    damit wieder auf (`beleben`, je Art in kueche.mjs): sonst fehlte es beim Einkauf, ohne dass es jemand merkt.
//  - Der Inhalt eines Rezepts (`i`: Name, Zutaten, Schritte, Portionen) wird nie gemischt. Haben ihn zwei Geräte unabhängig geändert, bleiben beide Fassungen: die ältere
//    kommt als eigenes Rezept dazu (`kopien`). Woran man „unabhängig“ erkennt: jede Fassung kennt ihre Vorgänger (`_v`).
const leer = (w) => w === undefined || w === null;
/** Gleicher Inhalt ergibt immer denselben Text, egal in welcher Reihenfolge die Felder entstanden. */
export const fest = (w) => (leer(w) ? 'null' : Array.isArray(w) ? `[${w.map(fest).join(',')}]` : typeof w === 'object' ? `{${Object.keys(w).filter((k) => w[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${fest(w[k])}`).join(',')}}` : JSON.stringify(w));
export const wert = (ding, feld) => { const x = ding?.[feld]; return Array.isArray(x) && !leer(x[0]) ? x[0] : undefined; };
const nummern = (d, f) => { const w = wert(d, f); return w && typeof w === 'object' && !Array.isArray(w) ? w : {}; };
export const lebt = (ding) => { if (!ding) return false; if (!ding._weg) return true; const weg = nummern(ding, '_weg'); return Object.entries(nummern(ding, '_da')).some(([g, n]) => n > (weg[g] || 0)); };
const hoechste = (a, b) => { const aus = { ...a }; for (const [g, n] of Object.entries(b)) if (g !== '__proto__' && Number.isFinite(n) && !(aus[g] >= n)) aus[g] = n; return aus; };
export const offenAus = (ding) => Object.fromEntries(Object.entries(ding).filter(([f, x]) => f[0] !== '_' && !leer(x[0])).map(([f, x]) => [f, x[0]]));

const VORGAENGER_MAX = 40;
const fassung = (x) => `${x[1].toString(36)}.${x[2]}`;
const vorgaenger = (d) => { const l = wert(d, '_v'); return Array.isArray(l) ? l.map(String) : []; };
const gesehen = (d) => { const l = wert(d, '_s'); return Array.isArray(l) ? l.map(String) : []; };
const marke = (f, x) => `${f}:${fassung(x)}${typeof x[0] === 'number' ? `=${x[0]}` : ''}`;   /* Zahlen stehen dabei: so lässt sich später sagen, wie viel dazukam */
const sehen = (d) => Object.entries(d).filter(([f]) => f[0] !== '_').map(([f, x]) => marke(f, x));
const sahZahl = (sah, f) => { let t = -1, w = 0; for (const s of sah) { const m = s.startsWith(`${f}:`) && /^([0-9a-z]+)\.[^:=]*=(.+)$/.exec(s.slice(f.length + 1)); if (m && ketteZeit(m[1]) > t) { t = ketteZeit(m[1]); w = Number(m[2]) || 0; } } return w; };
const juenger = (a, b) => (a[1] !== b[1] ? a[1] > b[1] : a[2] !== b[2] ? a[2] > b[2] : fest(a[0]) > fest(b[0]));
const ketteZeit = (v) => parseInt(v, 36) || 0;
const vereint = (...l) => [...new Set(l.flat())].sort((a, b) => ketteZeit(b) - ketteZeit(a) || (a < b ? -1 : 1)).slice(0, VORGAENGER_MAX);

/** Was hier seit dem letzten Mal geändert wurde, bekommt einen Zeitstempel. Wer eine Änderung schon kennt und danach etwas anderes einträgt, ist immer der Jüngere, auch wenn seine Uhr
 *  nachgeht. `kopien` (wenn angegeben) sammelt zweite Fassungen, `kopieName` benennt sie. `flach`: { ding: { feld: wert } }; fehlende Felder gelten als gelöscht. Dinge, die ganz fehlen, sagen nichts aus. `zeit(id)`: wann das Ding hier zuletzt geändert wurde. */
export function merken(heft, flach, geraet, zeit, { kopieName = (n) => `${n} (2)`, kopien = [] } = {}) {
  let n = 0;
  for (const [id, neu] of Object.entries(flach)) {
    const t = zeit(id), tot = heft[id] && !lebt(heft[id]), wieder = !heft[id] || !lebt(heft[id]), alt = (heft[id] ||= {}), felder = new Set([...Object.keys(alt).filter((f) => f[0] !== '_'), ...Object.keys(neu)]);
    if (wieder) { const da = nummern(alt, '_da'), nr = Math.max(t, (da[geraet] || 0) + 1, (nummern(alt, '_weg')[geraet] || 0) + 1); alt._da = [{ ...da, [geraet]: nr }, 0, '']; delete alt._k; n++; }   /* neu, oder wieder da (Rückgängig, neu notiert) */
    const sah = tot && alt._s ? new Set(gesehen(alt)) : null; delete alt._s;
    for (const f of felder) {
      const a = alt[f], w = leer(neu[f]) ? null : neu[f]; if (fest(a ? a[0] : null) === fest(w)) continue;
      if (sah && a && !sah.has(marke(f, a))) { if (f !== 'i' || !w) { n++; continue; } if (!leer(a[0])) kopieDazu(heft, id, alt, {}, kopieName, kopien); }   /* gelöscht, ohne das zu kennen: es bleibt */
      if (f === 'i' && a) alt._v = [vereint(vorgaenger(alt), [fassung(a)]), 0, ''];
      alt[f] = [structuredClone(w), Math.max(t, a ? a[1] + 1 : 0), geraet]; n++;
    }
  }
  return n;
}
/** Von zwei Fassungen eines Rezepts kommt die eine (`ae`) als eigenes Rezept dazu; `sonst`: Felder, die ihr fehlen. Auf jedem Gerät dieselbe Kennung, also nie doppelt. */
function kopieDazu(heft, id, ae, sonst, kopieName, kopien) {
  const kid = `${id}~${fassung(ae.i)}`, name = kopieName(String(ae.i[0].name || ''), ae.i[2]); if (heft[kid]) return 0;
  heft[kid] = Object.fromEntries(Object.entries({ ...sonst, ...ae }).filter(([f]) => f[0] !== '_').map(([f, x]) => [f, structuredClone(x)])); heft[kid].i = [{ ...structuredClone(ae.i[0]), name }, ae.i[1], ae.i[2]]; heft[kid]._da = [{ [ae.i[2]]: ae.i[1] || 1 }, 0, '']; kopien.push({ id: kid, name, von: ae.i[2] }); return 1;
}
/** Ausdrücklich gelöscht. */
export function wegNehmen(heft, ids, geraet, zeit) { let n = 0; for (const id of ids) { const d = heft[id]; if (!lebt(d)) continue; d._weg = [hoechste(nummern(d, '_weg'), nummern(d, '_da')), Math.max(zeit, ...Object.values(d).map((x) => x[1] + 1)), geraet]; d._s = [[...new Set([...gesehen(d), ...sehen(d)])].sort(), 0, '']; n++; } return n; }

/** Was sich seit einem gemerkten Stand (`grund`) hier geändert hat, nachträglich ins Heft: das Heft ist inzwischen weiter (ein zweites Fenster, ein gescheitertes Speichern, ein Wechsel des
 *  Buchs). `grund`: { flach, fas: { ding: [fassung, vorgänger] } } aus `grundlage`; `flach`: wie es jetzt aussieht. Haben beide denselben Rezepttext geändert, bleiben beide Fassungen. */
export function nachholen(heft, grund, flach, geraet, jetzt, { loeschbar, kopieName } = {}) {
  let n = 0; const weg = [], neu = {}, kopien = [];
  for (const id of Object.keys(grund.flach)) if (!flach[id] && loeschbar?.test(id) && lebt(heft[id])) weg.push(id);
  for (const [id, d] of Object.entries(flach)) {
    const alt = grund.flach[id], hier = heft[id]; if (!alt) { if (!lebt(hier)) neu[id] = d; continue; } if (!lebt(hier)) continue;
    const stueck = {}; for (const f of new Set([...Object.keys(alt), ...Object.keys(d)])) { const w = leer(d[f]) ? null : d[f], t = fest(w); if (t === sahAus(alt[f]) || t === fest(hier[f] ? hier[f][0] : null)) continue; stueck[f] = [structuredClone(w), Math.max(jetzt, (hier[f]?.[1] || 0) + 1), geraet]; }
    if (!Object.keys(stueck).length) continue; if (stueck.i) { const [fas, vor] = grund.fas[id] || ['', []]; stueck._v = [vereint(vor, fas ? [fas] : []), 0, '']; }
    const m = mischen(heft, { [id]: stueck }, kopieName ? { kopieName } : {}); n += m.n; kopien.push(...m.kopien);
  }
  n += wegNehmen(heft, weg, geraet, jetzt) + merken(heft, neu, geraet, () => jetzt, { ...(kopieName ? { kopieName } : {}), kopien });
  return { n, kopien };
}
const sahAus = (w) => (w && typeof w === 'object' && typeof w['§sah'] === 'string' ? w['§sah'] : fest(leer(w) ? null : w));
/** Der Stand, gegen den `nachholen` vergleicht. `prueft`: der Stand kommt aus einer Datei; nur wo der Rezepttext derselbe ist wie im Heft, gilt dessen Fassung als bekannt. */
export const grundlage = (heft, flach, prueft) => ({ flach, fas: Object.fromEntries(Object.keys(flach).filter((id) => heft[id]?.i && (!prueft || fest(heft[id].i[0]) === fest(flach[id].i))).map((id) => [id, [fassung(heft[id].i), vorgaenger(heft[id])]])) });

/** Was zwischen `vor` und `nach` geändert wurde, in einen dritten Stand (`ziel`) eintragen. Für „Rückgängig“: es setzt einen alten Stand zurück, was inzwischen von einem anderen Gerät kam,
 *  muss darin wieder stehen. `sanft`: es kam schon vor der Handlung an; was hier danach geändert wurde, geht vor. Listen mit Kennung (Rezepte, Posten, Notizen, Ordner …) werden Stück für Stück verglichen, ein Rezept Feld für Feld. Eine Menge aus Beiträgen (`wert` mit `von`) wird um das verändert, was dazukam. */
const summe = (z, v, n, k) => k === 'wert' && [z?.wert, v?.wert, n?.wert].every(Number.isFinite) && !!(v.von || n.von);
const kennung = (x) => (x && typeof x === 'object' ? x.uid ?? (typeof x.id === 'string' || x.id > 1e9 ? x.id : undefined) : undefined);   /* kleine Zahlen sind nur die Nummer in der Reihe (Zutat 1, 2, 3) */
const mitKennung = (l) => Array.isArray(l) && l.every((x) => kennung(x) !== undefined);
const dinglich = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
export function gleichWert(a, b) { if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return leer(a) && leer(b); if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => gleichWert(x, b[i])); for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!gleichWert(a[k], b[k])) return false; return true; }
export function nachtragen(ziel, vor, nach, imDing = false, sanft = false) {
  if (vor === nach || gleichWert(vor, nach)) return ziel; if (gleichWert(ziel, vor)) return nach;
  if ((!imDing || (vor || nach || []).length) && mitKennung(vor || []) && mitKennung(nach || []) && mitKennung(ziel || []) && (vor || nach) && (Array.isArray(vor) || Array.isArray(nach))) {
    const v = new Map((vor || []).map((x) => [kennung(x), x])), n = new Map((nach || []).map((x) => [kennung(x), x])), da = new Set((ziel || []).map(kennung));
    const aus = (ziel || []).filter((x) => { const k = kennung(x); return n.has(k) || !v.has(k); }).map((x) => { const k = kennung(x); return n.has(k) ? nachtragen(x, v.get(k), n.get(k), true, sanft) : x; });
    for (const [k, x] of n) if (!da.has(k) && !v.has(k)) aus.push(x); return aus;
  }
  if (dinglich(vor || {}) && dinglich(nach || {}) && dinglich(ziel || {}) && (vor || nach)) {
    const aus = { ...(ziel || {}) }; for (const k of new Set([...Object.keys(vor || {}), ...Object.keys(nach || {})])) { const w = imDing && summe(ziel, vor, nach, k) ? Math.max(0, Math.round((ziel.wert + nach.wert - vor.wert) * 1e4) / 1e4) : imDing && Array.isArray(vor?.[k]) && Array.isArray(nach?.[k]) && Array.isArray(aus[k]) && mitKennung([...vor[k], ...nach[k], ...aus[k]]) ? nachtragen(aus[k], vor[k], nach[k], false, sanft) : imDing ? (gleichWert(vor?.[k], nach?.[k]) || (sanft && !gleichWert(aus[k], vor?.[k])) ? aus[k] : nach?.[k]) : nachtragen(aus[k], vor?.[k], nach?.[k], false, sanft); if (w === undefined) delete aus[k]; else aus[k] = w; } return aus;
  }
  return sanft ? ziel : nach;
}

/** Das Heft eines anderen Geräts dazunehmen. Gibt { n, kopien: [{ id, name, von }] } zurück. `kopieName(name, geraet)` benennt die ältere von zwei unabhängigen Fassungen. */
export function mischen(heft, fern, { kopieName = (n) => `${n} (2)`, beleben } = {}) {
  let n = 0; const kopien = [];
  const gueltig = (x) => Array.isArray(x) && Number.isFinite(x[1]) && typeof x[2] === 'string';
  for (const [id, roh] of Object.entries(fern || {})) {
    if (!roh || typeof roh !== 'object' || Array.isArray(roh) || id === '__proto__') continue;
    const d = Object.fromEntries(Object.entries(roh).filter(([f, x]) => f !== '__proto__' && gueltig(x)).map(([f, x]) => [f, [x[0] ?? null, x[1], x[2]]])), hier = heft[id];
    if (!hier) { heft[id] = d; n += Object.keys(d).length || 1; continue; }
    const lh = lebt(hier), ld = lebt(d), da = hoechste(nummern(hier, '_da'), nummern(d, '_da')), weg = hoechste(nummern(hier, '_weg'), nummern(d, '_weg')), wegJu = hier._weg && d._weg ? (juenger(d._weg, hier._weg) ? d._weg : hier._weg) : d._weg || hier._weg;
    if (fest(da) !== fest(nummern(hier, '_da'))) n++; if (fest(weg) !== fest(nummern(hier, '_weg'))) n++;
    const marken = { _da: [da, 0, ''], ...(wegJu ? { _weg: [weg, wegJu[1], wegJu[2]] } : {}) }; const kurz = hier._k || d._k, sah = [...new Set([...gesehen(hier), ...gesehen(d)])].sort(); delete d._da; delete d._weg; delete d._k; delete d._s; delete hier._k;
    if (lh !== ld && lebt(marken)) { if (ld) { heft[id] = { ...d, ...marken }; n++; } else { Object.assign(hier, marken); delete hier._s; } continue; }   /* einer hat gelöscht, ohne das andere gesehen zu haben: das lebende bleibt, wie es ist */
    Object.assign(hier, marken); const leben = lebt(marken); if (leben) delete hier._s; else if (sah.length) { if (fest(sah) !== fest(gesehen(hier))) n++; hier._s = [sah, 0, '']; }
    let fremd = false;
    if (d.i && hier.i && fest(d.i[0]) !== fest(hier.i[0]) && !leer(d.i[0]) && !leer(hier.i[0])) {
      const [ju, ae] = juenger(d.i, hier.i) ? [d, hier] : [hier, d];
      if (!vorgaenger(ju).includes(fassung(ae.i))) {
        fremd = !vorgaenger(ju).length && !vorgaenger(ae).length && ju.i[2] !== ae.i[2];   /* noch nie abgeglichen: vielleicht zwei ganz verschiedene Rezepte mit derselben alten Nummer */
        if (leben) n += kopieDazu(heft, id, ae, fremd ? {} : ju, kopieName, kopien);
        ju._v = [vereint(vorgaenger(ju), vorgaenger(ae), [fassung(ae.i)]), 0, ''];
        if (fremd) { if (ju === d) heft[id] = { ...d, ...marken }; else hier._v = ju._v; n++; continue; }   /* das jüngere bleibt ganz, nichts vom anderen mischt sich hinein */
      }
    }
    for (const [f, x] of Object.entries(d)) {
      if (f === '_v') { const v = vereint(vorgaenger(hier), vorgaenger(d)); if (fest(v) !== fest(vorgaenger(hier))) { hier._v = [v, 0, '']; n++; } continue; }
      if (!hier[f] || juenger(x, hier[f])) { hier[f] = x; n++; }
    }
    if (!leben && kurz) kuerzen(hier);
    else if (!leben && beleben && sah.length) {   /* `neu`: [feld, wert, zuletzt gesehene Zahl]. `beleben` nennt die Felder, die dann anders gelten, oder nichts. Jedes Gerät rechnet dasselbe. */
      const neu = Object.entries(hier).filter(([f, x]) => f[0] !== '_' && !leer(x[0]) && !sah.includes(marke(f, x))), soll = neu.length && beleben(id, offenAus(hier), neu.map(([f, x]) => [f, x[0], sahZahl(sah, f)]));
      if (soll) { const g = neu.reduce((m, x) => (juenger(x[1], m[1]) ? x : m))[1][2], da = nummern(hier, '_da'); hier._da = [{ ...da, [g]: Math.max(da[g] || 0, nummern(hier, '_weg')[g] || 0) + 1 }, 0, '']; for (const [f, w] of Object.entries(soll)) if (hier[f] && fest(hier[f][0]) !== fest(w)) hier[f] = [w, hier[f][1] + 1, hier[f][2]]; delete hier._s; n++; }
    }
  }
  return { n, kopien };
}
/** Längst Gelöschtes braucht seinen Inhalt nicht mehr, nur die Marke (sonst kommt es über ein lange ausgeschaltetes Gerät wieder). Wer kürzt, vermerkt es (`_k`), dann kürzen die anderen
 *  beim Zusammenführen mit; sonst schickten zwei Geräte mit verschiedenen Uhren einander den Inhalt hin und her. */
const kuerzen = (d) => { d._k = [1, 0, '']; for (const f of Object.keys(d)) if (f !== '_weg' && f !== '_da' && f !== '_k' && d[f][1] <= d._weg[1]) delete d[f]; };
export function schlank(heft, jetzt, tage = 30) { for (const d of Object.values(heft)) if (!d._k && !lebt(d) && d._weg[1] < jetzt - tage * 86400000) kuerzen(d); }

/* Portemonnaie gemeinsam mit der Privaten Akte, Rechenteil. Der Notizblock ist dort ein weiteres Gerät ihres Haushaltsbuchs; Heft, Kennungen und Mischen sind die der Akte
 * (kern/haushalt/gleich.mjs, gleich-akte.mjs, ohne Typen übernommen). Was der Notizblock nicht kennt (Konten, Stände, eigene Fächer …), lässt er unberührt stehen. */
import { merken, mischen as mischenEins, wert, fest, offenAus } from '../kern/haushalt/gleich.mjs';
export { teilVonDing as teilVon } from '../kern/haushalt/gleich-akte.mjs';
/** Kennung im Haushaltsbuch: Monat des Anlegens und die eigene Kennung. Sie ergibt auf jedem Gerät dasselbe. */
export const gidZu = (x) => (/^\d{6}-/.test(x.id) ? x.id : `${String(x.angelegt || x.am).slice(0, 7).replace('-', '')}-${x.id}`);
const ohneLeere = (o) => Object.fromEntries(Object.entries(o).filter(([, w]) => w !== undefined && w !== null && w !== '' && w !== false));
/** Eine Buchung der Akte, wie das Portemonnaie hier sie führt. */
const buchung = (v) => { const bank = !!v.bank; return { wo: bank ? String(v.konto || '') : 'bar', am: String(v.am || String(v._seit || '').slice(0, 10)), cent: (v.richtung === 'rein' ? 1 : -1) * (Number(v.amountCents) || 0), titel: String(v.title || ''), ...ohneLeere({ gegen: v.gegen, stand: v.stand || (v._quelle === 'Kontoauszug' ? 'bestaetigt' : ''), umbuchung: bank ? !!v.zurKasse : !!v.vomKonto, fach: v.fach, regel: v.regel, artikel: Array.isArray(v.artikel) ? v.artikel : undefined, bonFern: !!v._bon }), angelegt: String(v._seit || '') }; };
const FELDER = ['wo', 'am', 'cent', 'titel', 'gegen', 'stand', 'umbuchung', 'fach', 'regel', 'artikel', 'bonFern', 'angelegt'], REGEL = ['name', 'cent', 'takt', 'tag', 'monat', 'wo', 'fach', 'ab', 'bis'];
const nur = (x, felder) => Object.fromEntries(felder.filter((f) => x[f] !== undefined && x[f] !== null && x[f] !== '' && x[f] !== false).map((f) => [f, x[f]]));

export function flach(geld, heft, geraet) {
  const aus = {};
  for (const x of geld.buchungen) { const g = gidZu(x), id = `z:${g}`, d = heft[id], v = d ? offenAus(d) : null; if (x.weg) { if (v && !v._weg) aus[id] = { ...v, _weg: 1, _hand: 'weg' }; continue; }
    const r = v ? buchung(v) : {}, f = v ? { ...v } : { currency: 'EUR', ...(x.wo === 'bar' ? { portemonnaie: true, wofuer: '', vomKonto: false } : { bank: true, konto: x.wo, gegen: x.gegen || '', wofuer: '', zurKasse: false }), ...(x.stand ? { stand: x.stand } : {}), _quelle: 'Portemonnaie', _seit: x.angelegt || `${x.am}T12:00:00.000Z`, _geraet: geraet };
    if (f._weg) { delete f._weg; delete f._in; delete f._hand; }
    if (x.cent !== r.cent) { f.amountCents = Math.abs(x.cent); f.richtung = x.cent > 0 ? 'rein' : 'raus'; } if (x.titel !== r.titel) f.title = x.titel || (x.cent > 0 ? 'Einnahme' : 'Ausgabe'); if (x.am !== r.am) f.am = x.am;
    for (const k of ['fach', 'regel']) if ((x[k] || '') !== (r[k] || '')) { if (x[k]) f[k] = x[k]; else delete f[k]; } if (x.artikel && fest(x.artikel) !== fest(r.artikel)) f.artikel = x.artikel; if (x.bon) f._bon = true; aus[id] = f; }
  for (const x of geld.regeln) { const id = `r:${x.id}`, v = heft[id] ? offenAus(heft[id]) : null; if (x.weg) { if (v && !v._weg) aus[id] = { ...v, _weg: 1 }; continue; } const f = { ...(v || {}) }; delete f._weg; for (const k of REGEL) if (x[k] !== undefined) f[k] = x[k]; else delete f[k]; aus[id] = f; }
  aus['b:weg'] = { ...(heft['b:weg'] ? offenAus(heft['b:weg']) : {}), ...Object.fromEntries((geld.weg || []).map((k) => [k, 1])) }; aus['b:gelernt'] = { ...(heft['b:gelernt'] ? offenAus(heft['b:gelernt']) : {}), ...geld.gelernt };
  return aus;
}
const alt = (d) => Math.max(0, ...Object.values(d).map((x) => x[1]));
export function lokal(a, geld, jetzt = Date.now()) {
  const zeit = new Map([...geld.buchungen.map((x) => [`z:${gidZu(x)}`, x.geaendert]), ...geld.regeln.map((x) => [`r:${x.id}`, x.geaendert])]), ich = `g:${a.geraet}`, f = flach(geld, a.heft, a.geraet);
  if (a.erst) for (const id of Object.keys(f)) if (/^[zr]:/.test(id) && a.heft[id] && alt(a.heft[id]) >= (zeit.get(id) || 0)) delete f[id];   /* kennt die Akte sie schon und jünger, gilt ihre */
  return merken(a.heft, { ...f, [ich]: { name: a.name } }, a.geraet, (id) => Math.min(jetzt, zeit.get(id) || (a.erst && id !== ich ? 1 : jetzt)));   /* kommt gerade dazu: bei Gelerntem gilt im Zweifel die Akte */
}
export const mischen = (a, fern) => { let n = 0; for (const h of fern) n += mischenEins(a.heft, h); return n; };
/** Das Heft gilt. → true, wenn sich hier etwas geändert hat */
export function anwenden(a, geld) {
  let anders = false; const da = new Map(geld.buchungen.map((x) => [gidZu(x), x])), regeln = new Map(geld.regeln.map((x) => [x.id, x])), jetzt = Date.now();
  const setzen = (x, neu, felder, liste) => { if (x && !x.weg && fest(nur(x, felder)) === fest(nur(neu, felder))) return; if (x) { delete x.weg; for (const f of felder) delete x[f]; Object.assign(x, neu); } else liste.push(neu); anders = true; };
  const tot = (x) => { if (x && !x.weg) { x.weg = x.geaendert = jetzt; anders = true; } };
  for (const [id, d] of Object.entries(a.heft)) { const k = id.slice(2);
    if (id.startsWith('z:')) { const x = da.get(k), v = offenAus(d); if (v._weg) { tot(x); continue; } const b = buchung(v); if (!b.cent || !b.am) continue; if (x?.bon) delete b.bonFern; setzen(x, { id: x?.id || k, ...b, ...(x?.angelegt ? { angelegt: x.angelegt } : {}), geaendert: alt(d) }, FELDER, geld.buchungen); }
    if (id.startsWith('r:')) { const x = regeln.get(k), v = offenAus(d); if (v._weg) { tot(x); continue; } if (!v.name || !v.ab) continue; setzen(x, { id: k, ...nur(v, REGEL), geaendert: alt(d) }, REGEL, geld.regeln); } }
  const dinge = (p) => Object.entries(a.heft).filter(([id, d]) => id.startsWith(p) && !wert(d, '_weg')).map(([id, d]) => [id.slice(2), offenAus(d)]), gleich = (k, w) => { if (fest(geld[k]) !== fest(w)) { geld[k] = w; anders = true; } };
  const reihe = wert(a.heft['b:kopf'], 'reihe') || [], platz = (id) => { const i = reihe.indexOf(id); return i < 0 ? 1e6 : i; }, f = dinge('f:').map(([id, v]) => ({ id, ...nur(v, ['name', 'ziel', 'grenzeCent']) })).filter((x) => x.name).sort((x, y) => platz(x.id) - platz(y.id)); if (f.length) gleich('faecher', f);
  const orte = Object.fromEntries(dinge('k:').map(([id, v]) => [id, String(v.kontoname || v.title || 'Konto')])); if (Object.keys(orte).length || geld.orte) gleich('orte', orte);
  gleich('weg', [...new Set([...(geld.weg || []), ...Object.keys(a.heft['b:weg'] ? offenAus(a.heft['b:weg']) : {})])].sort()); gleich('gelernt', { ...geld.gelernt, ...(a.heft['b:gelernt'] ? offenAus(a.heft['b:gelernt']) : {}) });
  return anders;
}
export const geraete = (heft, ich) => Object.keys(heft).filter((id) => id.startsWith('g:') && !wert(heft[id], '_weg')).map((id) => ({ name: String(wert(heft[id], 'name') || 'Gerät'), ich: id === `g:${ich}` }));

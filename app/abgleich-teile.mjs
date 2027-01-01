/* Abgleich eigener Geräte, Rechenteil: was der Notizblock als „Dinge“ mit Feldern ins Heft schreibt und wieder herausliest. Rein, ohne Netz und ohne Speicher.
 * Zusammengeführt wird mit dem unveränderten Kern (kern/abgleich/gleich.mjs): je Feld gilt das jüngere, gelöscht ist nur ausdrücklich Gelöschtes.
 *   n:<id> Zettel { i: { name: Text }, … } · b:<id> Notizblatt { i: { st } } · z:<id> Buchung · r:<id> Regelmäßiges · gw gg gl gf go Beiwerk des Portemonnaies · g:<Gerät> · x:liste
 * `i` ist der Inhalt: haben ihn zwei Geräte unabhängig geändert, bleiben beide Fassungen stehen. */
import { merken, mischen as kernMischen, wegNehmen, schlank, wert, lebt, fest, offenAus } from '../kern/abgleich/gleich.mjs';
export const AB_WERK = { Notizen: true, Kalender: true, Einkauf: true, Portemonnaie: true, Notizblatt: false };
const HIER = new Set(['id', 'geaendert', 'weg', 'gemeldet', 'ankunft', 'i', 't', 'st']), termin = (art) => /Erinnerung|Termin/.test(art || '');
const BEIWERK = { gw: 'weg', gg: 'gelernt', gl: 'liste', gf: 'faecher', go: 'orte' };
const inhalt = { n: (x) => ({ name: x.t }), b: (x) => ({ name: '', st: x.st }) };
const rest = (x) => Object.fromEntries(Object.entries(x).filter(([k, w]) => !HIER.has(k) && k[0] !== '_' && w !== undefined && w !== null));
const alsDing = (art, x) => ({ ...(inhalt[art] ? { i: inhalt[art](x) } : {}), ...rest(x) });
const LISTEN = (Z) => ({ n: Z.notizen, b: Z.blaetter, z: Z.geld.buchungen, r: Z.geld.regeln }), AREAL = { n: 'notizen', b: 'blaetter', z: 'geld', r: 'geld' };
/** Zu welchem Schalter gehört das Ding? */
const schalter = (id, art) => (id[0] === 'n' ? (termin(art) ? 'Kalender' : 'Notizen') : id[0] === 'b' ? 'Notizblatt' : 'Portemonnaie');
const erlaubt = (id, heft, x, an) => an[schalter(id, x?.art)] && (!heft[id] || !wert(heft[id], 'art') || an[schalter(id, wert(heft[id], 'art'))]);
const juengste = (d) => Math.max(0, ...Object.entries(d).filter(([f]) => f !== '_da' && f !== '_v' && f !== '_s').map(([, x]) => x[1]));

/** Termine aus dem Kalender dieses Geräts (`geraet`) bleiben draußen: das andere Gerät hat seinen eigenen. */
function flachAlle(Z) {
  const aus = {}, von = {}; for (const [art, l] of Object.entries(LISTEN(Z))) for (const x of l) if (!x.weg && !x.geraet) { aus[`${art}:${x.id}`] = alsDing(art, x); von[`${art}:${x.id}`] = x; }
  const g = Z.geld; if (g.weg?.length) aus.gw = Object.fromEntries(g.weg.map((k) => [k, 1])); for (const [id, k] of Object.entries(BEIWERK)) if (id !== 'gw' && g[k] && Object.keys(g[k]).length) aus[id] = id === 'gf' ? { v: g[k] } : { ...g[k] };
  return { aus, von };
}
/** Liegt dieser Zettel im Heft so, wie er hier steht? Was wegen eines Schalters gar nicht reist, zählt als erledigt. */
export const liegt = (n, heft, an) => { const id = `n:${n.id}`, d = heft[id]; return !erlaubt(id, heft, n, an) || (n.weg ? !lebt(d) : lebt(d) && fest(alsDing('n', n)) === fest(offenAus(d))); };
/** Die Marke am Termin (`familie.marke`) schreibt die App. Sie bekommt die kleinste Zeit, die noch gilt: hat jemand auf einem anderen Gerät inzwischen den Haken weggenommen, geht das vor. Gilt der Haken einer anderen Gruppe als dort (`fach`), war es ein Tipp: der reist mit seiner eigenen Zeit. */
export function markenLeise(a, Z, an) { for (const n of Z.notizen) { const d = n.familie && !n.weg && !n.geraet && a.heft[`n:${n.id}`], x = lebt(d) && d.familie; if (x?.[0] && !!x[0].frei === !!n.familie.frei && x[0].fach === n.familie.fach && fest(x[0]) !== fest(n.familie) && erlaubt(`n:${n.id}`, a.heft, n, an)) d.familie = [structuredClone(n.familie), x[1] + 1, a.geraet]; } }
const kopieName = (heft) => (t, g) => { const n = wert(heft[`g:${g}`], 'name'); return `${t}\n(Andere Fassung${n ? ` von „${n}“` : ''})`; };
/** Was hier geändert wurde, bekommt seine Zeit. `a`: { heft, geraet, name, hier: [Dinge], an: Schalter beim letzten Mal, bitte } */
export function lokal(a, Z, an, jetzt = Date.now()) {
  const { aus, von } = flachAlle(Z), flach = {}, war = a.an || an; a.hier ||= [];
  for (const [id, f] of Object.entries(aus)) { if (!erlaubt(id, a.heft, von[id], an)) continue; const h = a.heft[id];
    if (h && !war[schalter(id, von[id]?.art)] && juengste(h) >= (von[id]?.geaendert || 0)) continue;   /* gerade erst eingeschaltet: was die anderen inzwischen haben, ist jünger */
    if (/^g[lgo]$/.test(id) && h) for (const [k, x] of Object.entries(h)) if (k[0] !== '_' && x[0] !== null && !(k in f) && !a.hier.includes(id)) f[k] = x[0]; flach[id] = f; }
  const weg = a.hier.filter((id) => /^[nbzr]:/.test(id) && !aus[id] && lebt(a.heft[id]) && an[schalter(id, wert(a.heft[id], 'art'))]);
  const n = wegNehmen(a.heft, weg, a.geraet, jetzt) + merken(a.heft, { ...flach, [`g:${a.geraet}`]: { name: a.name, b: a.bitte?.length ? [String(Math.floor(jetzt / (7 * 864e5))), ...a.bitte] : null } }, a.geraet, (id) => Math.min(jetzt, von[id]?.geaendert || jetzt), { kopieName: kopieName(a.heft) });
  return n;
}
export function mischen(a, fern) { let n = 0; for (const h of fern) n += kernMischen(a.heft, h, { kopieName: (t, g) => kopieName({ ...h, ...a.heft })(t, g), beleben: (id, d, neu) => (/^[nb]:/.test(id) && neu.some(([f]) => f === 'i') ? {} : null) }).n; schlank(a.heft, Date.now()); return n; }
/** Das Heft gilt: was darin anders ist als hier, kommt in den Stand der App. → Bereiche, die sich geändert haben */
export function anwenden(a, Z, an) {
  const L = LISTEN(Z), da = Object.fromEntries(Object.entries(L).map(([k, l]) => [k, new Map(l.map((x) => [x.id, x]))])), anders = new Set();
  for (const [id, d] of Object.entries(a.heft)) { if (!/^[nbzr]:/.test(id)) continue; const art = id[0], k = id.slice(2), x = da[art].get(k);
    if (!lebt(d)) { if (x && !x.weg && an[schalter(id, x.art)]) { x.weg = x.geaendert = Date.now(); anders.add(AREAL[art]); } continue; }
    if (!an[schalter(id, wert(d, 'art'))]) continue; const v = offenAus(d); if (inhalt[art] && !v.i) continue; if (x && !x.weg && fest(alsDing(art, x)) === fest(v)) continue;
    const { i, ...felder } = v, neu = { ...felder, ...(art === 'n' ? { t: String(i.name ?? ''), bilder: felder.bilder || [], art: felder.art || 'Notiz', tag: felder.tag || '', zeit: felder.zeit || '' } : art === 'b' ? { st: Array.isArray(i.st) ? structuredClone(i.st) : [] } : {}), geaendert: juengste(d) }, ziel = x || { id: k };
    if (x) for (const f of Object.keys(x)) if (f !== 'id' && f !== 'gemeldet' && f !== 'ankunft' && !(f in neu)) delete x[f]; if (x && (x.tag !== neu.tag || x.zeit !== neu.zeit)) delete x.gemeldet;
    Object.assign(ziel, structuredClone(neu)); if (!x) { if (art === 'n' && ziel.tag) ziel.ankunft = Date.now(); /* app/kalender-geraet.mjs wartet damit */ L[art].push(ziel); da[art].set(k, ziel); } anders.add(AREAL[art]); }
  if (anders.has('notizen')) Z.notizen.sort((p, q) => (q.neu || 0) - (p.neu || 0)); if (anders.has('blaetter')) Z.blaetter.sort((p, q) => (p.neu || 0) - (q.neu || 0));
  if (an.Portemonnaie) for (const [id, k] of Object.entries(BEIWERK)) { const d = a.heft[id]; if (!d) continue; const v = offenAus(d), neu = id === 'gw' ? Object.keys(v).sort() : id === 'gf' ? v.v : v; if (neu && fest(id === 'gw' ? [...(Z.geld.weg || [])].sort() : Z.geld[k] || {}) !== fest(neu)) { Z.geld[k] = structuredClone(neu); anders.add('geld'); } }
  const { aus, von } = flachAlle(Z); a.hier = Object.keys(aus).filter((id) => erlaubt(id, a.heft, von[id], an)); a.an = { ...an }; return anders;
}
/** Bilder und Bons, die zu den abgeglichenen Dingen gehören. */
export function dateien(Z, an) { const l = new Set(), dazu = (x) => { if (x) l.add(x); };
  for (const n of Z.notizen) if (!n.weg && an[schalter('n', n.art)]) (n.bilder || []).forEach(dazu); if (an.Notizblatt) for (const b of Z.blaetter) if (!b.weg) for (const s of b.st) { dazu(s.bild); dazu(s.roh); } if (an.Portemonnaie) for (const b of Z.geld.buchungen) if (!b.weg) dazu(b.bon); return l; }
const klein = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h % 16; };
export const teilVon = (id) => (/^[nbzr]:/.test(id) ? id[0] + klein(id) : 'kern');
export const TEILE = ['kern', ...['n', 'b', 'z', 'r'].flatMap((k) => Array.from({ length: 16 }, (_, i) => k + i))];
export const geraete = (heft, ich) => Object.keys(heft).filter((id) => id.startsWith('g:') && lebt(heft[id])).map((id) => ({ name: String(wert(heft[id], 'name') || 'Gerät'), ich: id === `g:${ich}` }));
export { lebt, wert, fest, wegNehmen, merken };

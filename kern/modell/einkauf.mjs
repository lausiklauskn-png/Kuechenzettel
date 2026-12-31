// Küchen-Kern · Einkaufsliste: aus mehreren Rezepten zusammengezählt, nach Warengruppen, Einheiten vereinheitlicht.
import { WARENGRUPPEN } from './warengruppen.mjs';
import { skaliere } from './mengen.mjs';

const falten = (s) => String(s || '').toLowerCase().trim();
const EINHEIT = { tl: ['tl', 1], teelöffel: ['tl', 1], el: ['tl', 3], esslöffel: ['tl', 3], ml: ['ml', 1], cl: ['ml', 10], dl: ['ml', 100], l: ['ml', 1000], liter: ['ml', 1000], g: ['g', 1], gramm: ['g', 1], kg: ['g', 1000] };
const BRUCH = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875 };

/** Zahl aus einer Mengenangabe: '1 ½' → 1.5, '400-500' → 500 (lieber zu viel als zu wenig), 'etwas' → null */
export function zahlAus(menge) {
  const s = String(menge ?? '').trim(); if (!s) return null;
  const teil = (t) => { let v = 0, gefunden = false;
    for (const m of t.matchAll(/(\d+)\/(\d+)|(\d+(?:[.,]\d+)?)|([½¼¾⅓⅔⅛⅜⅝⅞])/g)) { gefunden = true; v += m[1] ? +m[1] / +m[2] : m[3] ? parseFloat(m[3].replace(',', '.')) : BRUCH[m[4]]; }
    return gefunden ? v : null; };
  const bereich = s.split(/\s*(?:–|-|bis)\s*/).map(teil).filter((x) => x != null);
  return bereich.length ? Math.max(...bereich) : null;
}
/* Die Abteilung eines Produkts (Klaus 30.12.2026: „automatisch sortiert, je nach Produkt“). Im Deutschen sagt der hintere Teil, was es ist („Butterkekse“ sind Kekse, „Glühbirnen“ kein Obst): es gilt das Wort, das am weitesten
   hinten endet, bei Gleichstand das längere. Was nach „für“, „mit“, „in“ … kommt, zählt nicht („Milch für den Kaffee“, „Thunfisch in Öl“). Umlaute zählen wie ihr Grundlaut („Äpfel“, „Würste“); Wörter bis drei Buchstaben nur
   als ganzes Wort, „öl“ auch am Wortende. */
const grund = (t) => t.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u'), REST = /\s(?:für|mit|in|im|aus|ohne|zum|zur|vom|von|ohne|nach|am|auf|for|with|from)\s.*$/u;
export function warengruppe(name, gruppen = WARENGRUPPEN) {
  const ganz = falten(name).replace(/\([^)]*\)/g, ' '), kopf = ` ${ganz.replace(REST, '')} `, k = grund(kopf); let best = null;
  for (const g of gruppen) for (const roh of g.worte) {
    const w = roh.trim(); if (!w) continue; let ende = -1;
    if (w.length <= 3) { const i = kopf.replace(/[^\p{L}\p{N}]/gu, ' ').lastIndexOf(` ${w} `); ende = i >= 0 ? i + 1 + w.length : w === 'öl' && /öle?[\s,]*$/u.test(kopf) ? kopf.trimEnd().length : -1; }
    else { const x = grund(w), i = k.lastIndexOf(x); if (i >= 0) ende = i + x.length; }
    if (ende >= 0 && (!best || ende > best.ende || (ende === best.ende && w.length > best.lang))) best = { ende, lang: w.length, id: g.id };
  }
  return best ? best.id : 'sonstiges';
}
function schoen(basis, v) {
  if (basis === 'tl') return v >= 3 ? [Math.round(v / 3 * 10) / 10, 'EL'] : [Math.round(v * 10) / 10, 'TL'];
  if (basis === 'ml') return v >= 1000 ? [Math.round(v / 100) / 10, 'l'] : [Math.round(v), 'ml'];
  if (basis === 'g') return v >= 1000 ? [Math.round(v / 100) / 10, 'kg'] : [Math.round(v), 'g'];
  return [Math.round(v * 100) / 100, basis];
}
const zahlDe = (v) => String(v).replace('.', ',');

/** Schlüssel einer Zutat: Einzahl und Mehrzahl fallen zusammen („Zwiebel“/„Zwiebeln“, „Knoblauchzehe“/„Knoblauchzehen“). */
export function stamm(name) { const k = falten(name).replace(/\s*\([^)]*\)\s*$/, ''); return k.length >= 6 ? k.replace(/(en|n|e|s)$/, '') : k; }

/** posten: [{rezept, portionen}] → [{schluessel, name, menge, gruppe, aus: [Rezeptnamen]}], sortiert nach Name.
 *  Gleiche Zutat (gleicher Name) wird zusammengezählt; verschiedene Einheiten stehen mit „+“ nebeneinander. */
export function einkaufsliste(posten, { gruppen = WARENGRUPPEN, einheiten = {} } = {}) {
  const tabelle = { ...EINHEIT, ...einheiten };
  const map = new Map();
  for (const { rezept: r, portionen } of posten) {
    const f = (portionen || r.servings) / (r.servings || 1);
    for (const z of r.ings || []) {
      const k = stamm(z.name); if (!k) continue;
      let e = map.get(k); if (!e) { e = { schluessel: k, name: z.name, basen: new Map(), ohne: false, aus: [], gruppe: warengruppe(z.name, gruppen) }; map.set(k, e); }
      if (!e.aus.includes(r.name)) e.aus.push(r.name);
      if (z.name.length > e.name.length) e.name = z.name;   // „Knoblauchzehen“ statt „Knoblauchzehe“
      const n = zahlAus(skaliere(z.amt, f));
      if (n == null) { e.ohne = true; continue; }
      const u = tabelle[falten(z.unit)] || [z.unit || '', 1];
      e.basen.set(u[0], (e.basen.get(u[0]) || 0) + n * u[1]);
    }
  }
  for (const { basen } of map.values()) { const st = [...basen.keys()].find((u) => /^(?:stück|stk\.?|stck\.?|st\.?)$/i.test(u)); if (st && basen.has('')) { basen.set(st, basen.get(st) + basen.get('')); basen.delete(''); } }   // „3“ und „2 Stück“ sind fünf Stück; Gramm und Stück bleiben getrennt
  return [...map.values()].map((e) => ({ schluessel: e.schluessel, name: e.name, gruppe: e.gruppe, aus: e.aus,
    menge: [...e.basen].map(([b, v]) => { const [w, u] = schoen(b, v); return (zahlDe(w) + ' ' + u).trim(); }).join(' + ') })).sort((a, b) => a.name.localeCompare(b.name, 'de'));
}
/** Gruppen in der Reihenfolge eines Ladens (folge: Kennungen); fehlende Gruppen hinten in der Vorgabe-Reihenfolge. */
export function gruppenFolge(folge = [], gruppen = WARENGRUPPEN) {
  const alle = gruppen.map((g) => g.id), vorn = folge.filter((id) => alle.includes(id));
  return [...vorn, ...alle.filter((id) => !vorn.includes(id))];
}
export function gruppeVerschieben(folge, id, vorId, gruppen = WARENGRUPPEN) {
  const ids = gruppenFolge(folge, gruppen).filter((x) => x !== id), i = vorId == null ? ids.length : ids.indexOf(vorId);
  ids.splice(i < 0 ? ids.length : i, 0, id); return ids;
}
export { WARENGRUPPEN };

/** Einkaufsliste mit den Warengruppen und Einheiten einer anderen Ausgabe (Mixarium: Säfte, Sirup …; oz, cl).
 *  einheiten: { kennung: [basis, faktor] } ergänzt die Tabelle des Kerns, z. B. { oz: ['ml', 29.5735] }. */
export function einkaufMit({ gruppen = WARENGRUPPEN, einheiten = {} } = {}) {
  return {
    GRUPPEN: gruppen,
    einkaufsliste: (posten) => einkaufsliste(posten, { gruppen, einheiten }),
    warengruppe: (name) => warengruppe(name, gruppen),
    gruppenFolge: (folge) => gruppenFolge(folge, gruppen),
    gruppeVerschieben: (folge, id, vorId) => gruppeVerschieben(folge, id, vorId, gruppen),
    zahlAus, stamm,
  };
}

/* Läden der Einkaufsliste (Paket K): was die App beim Start braucht, steht hier; alles Übrige in ./laeden.mjs, das erst mit der Liste lädt. */
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
export function ladenListe(lae) { const l = Object.keys(obj(lae?.laeden)); return l.length ? l : ['Supermarkt']; }
/** Mengen, die jemand von Hand geändert hat (Klaus 30.12.2026): mengen { schluessel: { m: Menge, v: was damals gerechnet war } }. Sie gilt, solange die Rezepte dasselbe ergeben; kommt ein Gericht dazu oder gehen
 *  die Portionen hoch, zählt wieder die gerechnete – sonst fehlte beim Einkauf etwas, ohne dass man es merkt. */
export function mengenVonHand(lae, zeilen) { const m = obj(lae?.mengen); return zeilen.map((x) => { const w = m[x.schluessel]; return w && w.m && w.v === x.menge ? { ...x, menge: String(w.m), gerechnet: x.menge } : x; }); }
/** Einzelnes von der Liste genommen (Klaus 30.12.2026). Selbst Notiertes geht aus `eigene`; eine Zutat aus einem Rezept steht als raus { schluessel: was damals gerechnet war } da und kommt wieder, sobald die Rezepte
 *  etwas anderes ergeben (mehr Portionen, noch ein Gericht) – sonst fehlte sie beim Einkauf, ohne dass man es merkt. `x.gerechnet`, falls die Menge von Hand geändert ist. */
export function postenWeg(lae, x) {
  const { [x.schluessel]: _, ...haken } = obj(lae?.haken);
  return x.eigen ? { ...lae, haken, eigene: (lae.eigene || []).filter((y) => 'eig:' + y.id !== x.schluessel) } : { ...lae, haken, raus: { ...obj(lae?.raus), [x.schluessel]: String(x.gerechnet ?? x.menge ?? '') } };
}
/** Die gerechneten Zeilen ohne das Weggenommene. */
export function ohneRaus(lae, zeilen) { const w = obj(lae?.raus); return zeilen.filter((x) => !(Object.hasOwn(w, x.schluessel) && w[x.schluessel] === String(x.menge ?? ''))); }
/** Was nicht mehr auf der Liste steht, verliert seine Zuordnung (Klaus: „solange die Zutat auf der Liste steht“). Nichts zu tun → dasselbe Objekt. */
export function zuordnungAufraeumen(lae, schluesselDa, gerechnet = schluesselDa) {
  const da = schluesselDa instanceof Set ? schluesselDa : new Set(schluesselDa); let anders = false;
  const nur = (o) => Object.fromEntries(Object.entries(obj(o)).filter(([k]) => { const b = da.has(k); if (!b) anders = true; return b; }));
  const zuLaden = nur(lae?.zuLaden), zuGruppe = nur(lae?.zuGruppe), mengen = nur(lae?.mengen), reihen = {}, noch = gerechnet instanceof Set ? gerechnet : new Set(gerechnet), raus = Object.fromEntries(Object.entries(obj(lae?.raus)).filter(([k]) => noch.has(k) || !(anders = true)));
  for (const [n, r] of Object.entries(obj(lae?.reihen))) { const f = Array.isArray(r) ? r.filter((k) => da.has(k)) : []; if (!Array.isArray(r) || f.length !== r.length) anders = true; reihen[n] = f; }
  return anders ? { ...lae, zuLaden, zuGruppe, reihen, ...(lae?.mengen ? { mengen } : {}), ...(lae?.raus ? { raus } : {}) } : lae;
}

/* ---------- Gemeinsame Einkaufsliste (Abgleich, Klaus 29.12.2026): ein Gericht kann auf der Liste stehen, ohne dass es das Rezept hier gibt (jemand zu Hause hat es daraufgesetzt, oder ein
   anderes Buch ist offen). Dann trägt der Posten das Nötigste selbst (`kurz`) und heißt „uid|name“. Alte Nummern (alt-5) meinen in zwei Büchern oft zwei verschiedene Gerichte, dort zählt der
   Name mit, ebenso in einem Buch, das nicht abgeglichen wird. Jede andere Kennung ist im gemeinsamen Buch eindeutig: da bleibt es dasselbe Gericht, auch umbenannt. ---------- */
export const alteNummer = (uid) => /^alt-/.test(String(uid));
export const gerichtName = (name) => String(name || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 80);
/** Das Nötigste vom Rezept, damit die Liste auch ohne das Rezept stimmt. */
export const kurzRezept = (r) => ({ name: r.name, servings: r.servings, ings: (r.ings || []).filter((z) => z.name).map(({ amt, unit, name }) => ({ amt, unit, name })) });
const nachUid = (rezepte) => new Map((rezepte || []).map((r) => [r.uid, r]));
/** Vor einem Wechsel des Buchs: jeder Posten trägt sein Gericht selbst. */
export function listeLoesen(einkauf, rezepte) { const m = nachUid(rezepte), l = einkauf?.posten || []; if (!l.some((p) => m.has(p.uid))) return einkauf; return { ...einkauf, posten: l.map((p) => { const r = m.get(p.uid); return r ? { uid: `${p.uid}|${gerichtName(r.name)}`, portionen: p.portionen, kurz: kurzRezept(r) } : p; }) }; }
/** Danach: wo es das Rezept (wieder) gibt, gilt es selbst. `gemeinsam`: es ist das abgeglichene Buch, ein anderer Name ist dann nur umbenannt. */
export function listeBinden(einkauf, rezepte, gemeinsam) { const m = nachUid(rezepte), l = einkauf?.posten || [], da = new Set(l.filter((p) => m.has(p.uid)).map((p) => p.uid)); let anders = false;
  const posten = l.flatMap((p) => { const i = String(p.uid).indexOf('|'); if (i < 0) return [p]; const uid = p.uid.slice(0, i), r = m.get(uid); if (!r || ((!gemeinsam || alteNummer(uid)) && gerichtName(r.name) !== p.uid.slice(i + 1))) return [p]; anders = true; if (da.has(uid)) return []; da.add(uid); return [{ uid, portionen: p.portionen }]; }); return anders ? { ...einkauf, posten } : einkauf; }

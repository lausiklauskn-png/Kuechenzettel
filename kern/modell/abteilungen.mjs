// Küchen-Kern · Abteilungen eines Ladens (Klaus 30.12.2026: „keine vorgefertigten … die sollen immer erst entstehen, wenn ich ein Produkt habe … Ich kann sie auch Wurst nennen“).
// Eine Abteilung gibt es nur, solange etwas darin steht oder sie jemand eröffnet hat. Von allein kommt sie aus dem Produkt (warengruppe); von Hand heißt sie, wie man will. Neben der Liste stehen dafür:
//   zuGruppe { schluessel: Abteilung }  wie bisher; der Wert ist eine Kennung aus WARENGRUPPEN oder ein eigener Name (ältere Fassungen kennen ihn nicht und zeigen die gerechnete Abteilung)
//   abtMerk  { produkt: Abteilung }     einmal von Hand zugeordnet, geht dasselbe Produkt das nächste Mal von selbst dorthin. ⛔ Gelerntes: kein „Liste leeren“ nimmt es weg.
//   abtDa    { Laden: [Abteilung] }     ausdrücklich eröffnet („Abteilung Gemüse“): steht auch leer da, bis sie jemand entfernt
//   abtNamen { kennung: Name }          umbenannt: „Fleisch & Fisch“ heißt „Wurst“, und jedes neue Fleisch steht dort
import { WARENGRUPPEN, warengruppe, stamm } from './einkauf.mjs';
import { zeigen } from './einkauf-teile.mjs';
import { aufteilen, zeilenInLaden } from './laeden.mjs';
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), fest = new Set(WARENGRUPPEN.map((g) => g.id)), glatt = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 40), gleich = (a, b) => glatt(a).toLocaleLowerCase('de') === glatt(b).toLocaleLowerCase('de');
const eigen = (o, k) => (Object.prototype.hasOwnProperty.call(obj(o), k) ? obj(o)[k] : undefined);
/** Woran ein Produkt wiedererkannt wird: ohne Zahl und Maß, Einzahl und Mehrzahl zusammen. */
export const produkt = (x) => stamm(x.eigen ? zeigen(x.name).name : x.name);
const vonSelbst = (x) => warengruppe(x.eigen ? zeigen(x.name).name : x.name);
/** Jede Zeile mit ihrer eigenen Abteilung (`gruppe`): gemerkt oder aus dem Produkt. */
export const mitAbteilung = (lae, zeilen) => zeilen.map((x) => ({ ...x, gruppe: eigen(lae?.abtMerk, produkt(x)) || vonSelbst(x) }));
/** Die Abteilungen dieser Liste für aufteilen/gruppenFolge: die bekannten, die eigenen, „Sonstiges“ zuletzt. Gezeigt wird davon nur, wo etwas steht. */
export function abteilungen(lae, zeilen) {
  const eigene = new Set(); for (const x of zeilen) for (const g of [eigen(lae?.zuGruppe, x.schluessel), x.gruppe]) if (g && !fest.has(g)) eigene.add(String(g)); for (const l of Object.values(obj(lae?.abtDa))) for (const g of l || []) if (!fest.has(g)) eigene.add(String(g));
  return [...WARENGRUPPEN.filter((g) => g.id !== 'sonstiges'), ...[...eigene].sort((a, b) => a.localeCompare(b, 'de')).map((id) => ({ id, name: id })), ...WARENGRUPPEN.filter((g) => g.id === 'sonstiges')].map((g) => { const n = fest.has(g.id) && eigen(lae?.abtNamen, g.id); return n ? { ...g, name: n } : g; });
}
/** Eine Zeile in eine Abteilung, von Hand. Ab jetzt gilt das für dieses Produkt. */
export function zuordnen(lae, x, abteilung) {
  const zuGruppe = { ...obj(lae?.zuGruppe) }, abtMerk = { ...obj(lae?.abtMerk) }, p = produkt(x); if (!abteilung) return lae;
  if (abteilung === vonSelbst(x)) { delete zuGruppe[x.schluessel]; delete abtMerk[p]; } else { zuGruppe[x.schluessel] = abteilung; if (p) abtMerk[p] = abteilung; }
  return { ...lae, zuGruppe, abtMerk };
}
/** Eingetippter oder gesprochener Name → Kennung: eine vorhandene Abteilung, sonst der Name selbst als neue. `heisst(g)`: der Name, den die App zeigt. */
export function abteilungAus(name, gruppen, heisst) { const n = glatt(name); if (!n) return ''; return gruppen.find((g) => gleich(heisst(g), n))?.id || n[0].toLocaleUpperCase('de') + n.slice(1); }
/** Eröffnen und wieder wegnehmen (nur die leere Überschrift; was darin steht, bleibt auf der Liste). */
export function abteilungAuf(lae, laden, id) { const l = eigen(lae?.abtDa, laden) || []; return !id || l.includes(id) ? lae : { ...lae, abtDa: { ...obj(lae?.abtDa), [laden]: [...l, id] } }; }
export function abteilungZu(lae, laden, id) { const l = eigen(lae?.abtDa, laden) || []; return l.includes(id) ? { ...lae, abtDa: { ...obj(lae?.abtDa), [laden]: l.filter((g) => g !== id) } } : lae; }
/** Eine ganze Abteilung in einen anderen Laden (Klaus 30.12.2026: „eine ganze Abteilung auf dem Wochenmarkt einkaufen“): alles, was in `von` darin steht, und die eröffnete Überschrift. Gibt es nichts umzuziehen: dieselbe Liste. */
export function abteilungInLaden(lae, zeilen, von, id, nach) {
  if (von === nach || eigen(lae?.laeden, nach) === undefined) return lae; const g = aufteilen(lae, zeilen, abteilungen(lae, zeilen)).find((x) => x.laden === von)?.gruppen.find((x) => x.gid === id); if (!g) return lae;
  const auf = (eigen(lae?.abtDa, von) || []).includes(id), neu = zeilenInLaden(lae, g.zeilen.map((x) => x.schluessel), nach); return auf ? abteilungAuf(abteilungZu(neu, von, id), nach, id) : neu;
}
/** Umbenennen. Eine bekannte bekommt einen anderen Namen (leer: wieder der alte), eine eigene heißt überall neu. { art: 'ok'|'da'|'gleich', lae, id } */
export function abteilungNennen(lae, id, name, gruppen, heisst) {
  const n = glatt(name), da = n && gruppen.find((g) => g.id !== id && gleich(heisst(g), n)), hier = gruppen.find((g) => g.id === id); if (hier && gleich(heisst(hier), n)) return { art: 'gleich', lae, id };
  if (fest.has(id)) { if (da) return { art: 'da', lae, id }; const abtNamen = { ...obj(lae?.abtNamen) }; if (n) abtNamen[id] = n; else delete abtNamen[id]; return { art: 'ok', lae: { ...lae, abtNamen }, id }; }
  if (!n) return { art: 'gleich', lae, id }; const neu = da ? da.id : n, um = (o) => Object.fromEntries(Object.entries(obj(o)).map(([k, v]) => [k, v === id ? neu : v]));   /* eine eigene in eine vorhandene: sie gehen zusammen */
  return { art: 'ok', id: neu, lae: { ...lae, zuGruppe: um(lae?.zuGruppe), abtMerk: um(lae?.abtMerk), abtDa: Object.fromEntries(Object.entries(obj(lae?.abtDa)).map(([l, f]) => [l, [...new Set((f || []).map((g) => (g === id ? neu : g)))]])), laeden: Object.fromEntries(Object.entries(obj(lae?.laeden)).map(([l, f]) => [l, Array.isArray(f) ? [...new Set(f.map((g) => (g === id ? neu : g)))] : f])) } };
}

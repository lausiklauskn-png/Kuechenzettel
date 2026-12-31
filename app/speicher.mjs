/* Speicher des Notizblocks: eine eigene IndexedDB „notizblock“ auf diesem Gerät. Je Bereich ein Satz („notizen“, „einkauf“, „wahl“ …), Bilder und Dateien einzeln daneben.
 * Unangetastet bleiben die alten Einträge der Küchenzettel-Zeit im localStorage (kz_recipes, kz_state_v1) und die Schublade des Knotens. */
const NAME = 'notizblock', FASSUNG = 1;
let db = null, notfall = null, kette = Promise.resolve();
const kanal = typeof BroadcastChannel === 'function' ? new BroadcastChannel('notizblock') : null;
const warten = (r) => new Promise((gut, schlecht) => { r.onsuccess = () => gut(r.result); r.onerror = () => schlecht(r.error); });

export async function oeffnen() {
  try {
    const r = indexedDB.open(NAME, FASSUNG);
    r.onupgradeneeded = () => { for (const s of ['stand', 'dateien']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
    db = await warten(r); db.onversionchange = () => db.close();
  } catch (f) { console.warn('Speicher geht hier nicht:', f); notfall = { stand: new Map(), dateien: new Map() }; }
  return !notfall;
}
const auf = (s, art) => db.transaction(s, art).objectStore(s);
export const lies = async (s, k) => (notfall ? notfall[s].get(k) : warten(auf(s, 'readonly').get(k)));
/** Schreibt der Reihe nach. Die Zusage gilt erst, wenn der Satz wirklich liegt. */
function schreib(s, k, w) {
  const tun = () => { if (notfall) { w === undefined ? notfall[s].delete(k) : notfall[s].set(k, w); return; }
    return new Promise((gut, schlecht) => { const t = db.transaction(s, 'readwrite'); w === undefined ? t.objectStore(s).delete(k) : t.objectStore(s).put(w, k); t.oncomplete = gut; t.onerror = t.onabort = () => schlecht(t.error || new Error('Speicher')); }); };
  const p = kette.then(tun); kette = p.catch(() => {}); return p;
}
/** Einen Bereich ablegen; andere offene Fenster der App lesen ihn dann neu. */
export async function sichere(k, w) { await schreib('stand', k, structuredClone(w)); kanal?.postMessage(k); }
/** Mehreres zusammen, ganz oder gar nicht: { bereich: wert }; `undefined` nimmt den Satz weg. */
export function sichereAlle(o) {
  const l = Object.entries(o).map(([k, w]) => [k, w === undefined ? w : structuredClone(w)]), tun = () => { if (notfall) { for (const [k, w] of l) w === undefined ? notfall.stand.delete(k) : notfall.stand.set(k, w); return; }
    return new Promise((gut, schlecht) => { const t = db.transaction('stand', 'readwrite'), s = t.objectStore('stand'); for (const [k, w] of l) w === undefined ? s.delete(k) : s.put(w, k); t.oncomplete = gut; t.onerror = t.onabort = () => schlecht(t.error || new Error('Speicher')); }); };
  const p = kette.then(tun); kette = p.catch(() => {}); return p.then(() => { for (const [k] of l) kanal?.postMessage(k); });
}
/** Wartet, bis alles bisher Geschriebene liegt. */
export const ruhe = () => kette;
const fremde = []; if (kanal) kanal.onmessage = (e) => { for (const f of fremde) f(e.data); };
/** Ein anderes Fenster hat diesen Bereich geschrieben. */
export const beiFremd = (f) => { fremde.push(f); };
export const dateiRein = async (id, d) => schreib('dateien', id, d);
export const dateiWeg = (id) => { const u = adressen.get(id); if (u) { URL.revokeObjectURL(u); adressen.delete(id); } return schreib('dateien', id, undefined); };
export const datei = (id) => lies('dateien', id);
export const dateiListe = async () => (notfall ? [...notfall.dateien.keys()] : warten(auf('dateien', 'readonly').getAllKeys()));
const adressen = new Map();
/** Adresse zum Zeigen; dieselbe Datei bekommt immer dieselbe. */
export async function adresse(id) { if (adressen.has(id)) return adressen.get(id); const d = await datei(id); if (!d) return ''; if (!adressen.has(id)) adressen.set(id, URL.createObjectURL(d.blob)); return adressen.get(id); }

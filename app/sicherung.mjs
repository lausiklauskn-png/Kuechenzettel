/* Sicherung: alles in einer Datei, mit Bildern. Beim Einlesen gilt je Zettel der jüngere Stand; nichts wird gelöscht. */
import { Z, buehne, merke } from './lage.mjs';
import { datei, dateiRein, dateiListe } from './speicher.mjs';
import { android } from './geraet.mjs';
import { herausgeben, herunter, toast, iso } from './basis.mjs';
const BEREICHE = ['notizen', 'einkauf'];
/** Weitere Bereiche der Werkzeuge: { name, zusammen(hier, dort) → neuer Stand }. */
export const WEITERE = {};
const text = (b) => new Promise((gut, schlecht) => { const r = new FileReader(); r.onload = () => gut(r.result); r.onerror = () => schlecht(r.error); r.readAsDataURL(b); });
export async function packen() { const d = { art: 'notizblock-sicherung', fassung: 1, vom: new Date().toISOString(), stand: {}, dateien: {} }; for (const b of [...BEREICHE, ...Object.keys(WEITERE)]) d.stand[b] = b === 'notizen' ? Z[b].filter((n) => !n.geraet) : Z[b]; for (const id of await dateiListe()) { const x = await datei(id); if (x?.blob) d.dateien[id] = { ...x, blob: await text(x.blob) }; } return d; }
export async function sichern() { const d = await packen(), b = new Blob([JSON.stringify(d)], { type: 'application/json' }), r = await (android() ? herunter : herausgeben)(b, `Notizblock-Sicherung-${iso(new Date())}.json`); if (r) { Z.wahl.gesichert = Date.now(); merke('wahl'); toast(r === 'geteilt' ? 'Sicherung herausgegeben.' : r === 'gespeichert' ? 'Sicherung gespeichert.' : 'Die Sicherung liegt bei den Downloads.'); } }
/** Zwei Listen mit Kennung: je Eintrag gilt der jüngere. */
export const jeKennung = (hier, dort) => { const m = new Map((hier || []).map((x) => [x.id, x])); for (const x of dort || []) { const h = m.get(x.id); if (!h || (x.geaendert || 0) > (h.geaendert || 0)) m.set(x.id, x); } return [...m.values()].sort((a, b) => (b.neu || 0) - (a.neu || 0)); };
function einkaufZusammen(hier, dort) { const e = new Map((hier.eigene || []).map((x) => [x.id, x])); for (const x of dort.eigene || []) if (!e.has(x.id)) e.set(x.id, x); const p = new Map((hier.posten || []).map((x) => [x.uid, x])); for (const x of dort.posten || []) if (!p.has(x.uid)) p.set(x.uid, x);
  const misch = (k) => ({ ...(dort[k] || {}), ...(hier[k] || {}) }); return { ...dort, ...hier, laeden: { ...hier.laeden, ...Object.fromEntries(Object.entries(dort.laeden || {}).filter(([l]) => !hier.laeden[l])) }, eigene: [...e.values()], posten: [...p.values()], haken: misch('haken'), zuLaden: misch('zuLaden'), zuGruppe: misch('zuGruppe'), abtMerk: misch('abtMerk'), mengen: misch('mengen'), raus: misch('raus'), abtNamen: misch('abtNamen') }; }
export async function einlesen(d) {
  if (d?.art !== 'notizblock-sicherung' || !Array.isArray(d.stand?.notizen)) throw new Error('art'); if (d.fassung > 1) throw new Error('neuer');
  const da = new Set(await dateiListe()); for (const [id, x] of Object.entries(d.dateien || {})) if (!da.has(id) && /^data:[\w/+.-]+[;,]/.test(x.blob)) await dateiRein(id, { ...x, blob: await (await fetch(x.blob)).blob() });
  const vorher = Z.notizen.length; Z.notizen = jeKennung(Z.notizen, d.stand.notizen); if (d.stand.einkauf?.laeden) Z.einkauf = einkaufZusammen(Z.einkauf, d.stand.einkauf);
  for (const [b, w] of Object.entries(WEITERE)) if (d.stand[b] !== undefined) { Z[b] = w.zusammen(Z[b], d.stand[b]); await merke(b); }
  await merke('notizen'); await merke('einkauf'); buehne.zeig(); return Z.notizen.length - vorher;
}
export async function dateiEinlesen(f) { try { const n = await einlesen(JSON.parse(await f.text())); toast(`Sicherung eingelesen, ${n} Zettel dazu.`); } catch (x) { console.warn(x); toast(x.message === 'neuer' ? 'Diese Sicherung stammt aus einer neueren Fassung. Bitte erst die App erneuern.' : 'Das ist keine Sicherung des Notizblocks.'); } }

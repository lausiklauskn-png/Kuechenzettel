/* Gemeinsame Rezeptbibliothek („Gemeinsame Bücher“ aus Mein Rezeptbuch), NUR LESEND: dieser Teil holt Teile und legt nie etwas auf den Server.
 * Netz und Schlüssel sind der unveränderte Kern (kern/abgleich/…). Das Kennwort KREIS steht dort in regal.mjs und darf nie anders lauten. */
import { SERVER, netz, bund, unterBund, teilName, auspacken, einschliessen, aufschliessen, unhex, AbgleichFehler } from '../kern/abgleich/briefkasten.mjs';
import { codeMuss, tuerAuf } from '../kern/abgleich/tuer.mjs';
import { einladungLesen } from '../kern/abgleich/regal.mjs';
import { mischen, lebt, wert, offenAus } from '../kern/abgleich/gleich.mjs';
import { lies, sichere } from './speicher.mjs';
const KREIS = 'kueche-abgleich-1', ORT = 'bibliothek', TEILE = ['kern', ...Array.from({ length: 32 }, (_, i) => `r${i}`)];
const SAETZE = { netz: 'Der Server ist gerade nicht zu erreichen.', vertippt: 'Dieser Code stimmt nicht. Er kommt aus Mein Rezeptbuch, „Gemeinsame Bücher“.', code_geraete: 'Das ist der Code für deine eigenen Geräte. Hier passt nur der Code einer gemeinsamen Bibliothek.', einladung: 'Das ist kein Link und kein Code einer Bibliothek.', fach: 'Diese Bibliothek gibt es nicht mehr.', beendet: 'Diese Bibliothek wurde beendet.', fassung: 'Diese Bibliothek braucht eine neuere Fassung des Notizblocks.', keintuer: 'Diesen Code gibt es nicht (mehr). Bitte lass dir einen neuen geben.', tuerleer: 'Dieser Code ist abgelaufen. Bitte lass dir einen neuen geben.', viele: 'Zu viele Versuche. Bitte warte ein paar Minuten.' };
export const satz = (f) => SAETZE[f?.art] || (f instanceof AbgleichFehler ? 'Die Bibliothek antwortet nicht wie erwartet.' : 'Das hat nicht geklappt.');
export const server = () => globalThis.__nbServer || SERVER;
/** { titel, server } der verbundenen Bibliothek oder null */
export async function lage() { const r = await lies('stand', ORT); return r ? { titel: r.titel, server: r.server } : null; }
async function gleichzeitig(l, n, tun) { const r = [...l]; await Promise.all(Array.from({ length: Math.min(n, r.length) }, async () => { while (r.length) await tun(r.shift()); })); }
/** Mit Link oder Code verbinden. Geprüft wird, ob das Fach wirklich antwortet. */
export async function verbinden(text) {
  const e = einladungLesen(text); let geheim, ort, titel;
  if (e) { geheim = unhex(e.geheim); ort = e.server; titel = e.titel; }
  else { if (/buecher=|https?:/.test(text)) throw new AbgleichFehler('einladung'); ort = server(); const d = await tuerAuf(netz(ort), await codeMuss(text, 'buecher'), 'buecher', KREIS); if (d.v !== 1 || !/^[0-9a-f]{64}$/.test(d.k)) throw new AbgleichFehler('fassung'); geheim = unhex(d.k); titel = String(d.t || '').slice(0, 80); }
  await netz(ort).liste(await bund(geheim, KREIS)); await sichere(ORT, { titel: titel || 'Gemeinsame Bibliothek', server: ort, ...(await einschliessen(geheim)) });
}
export const trennen = () => sichere(ORT, null);
async function auf() { const r = await lies('stand', ORT); if (!r) throw new AbgleichFehler('fach'); return { r, geheim: await aufschliessen(r), N: netz(r.server) }; }
async function teil(N, b, n) { const x = await N.holen(b, n); if (!x) return null; try { const h = JSON.parse(await auspacken(b, n, x.bytes)); return h && typeof h === 'object' ? h : null; } catch { return null; } }
/** Die Bücher: [{ id, name, anzahl, sorte: '' | 'mx' }] */
export async function buecher() {
  const { r, geheim, N } = await auf(), b = await bund(geheim, KREIS), h = await teil(N, b, await teilName(b, 'regal')) || {}; const t = wert(h.r, 'n'); if (t && t !== r.titel) await sichere(ORT, { ...r, titel: String(t) });
  return Object.entries(h).filter(([id, d]) => id.startsWith('b:') && lebt(d)).map(([id, d]) => { const x = offenAus(d); return { id: id.slice(2), name: String(x.n || ''), anzahl: Number(x.a) || 0, sorte: String(x.f || '') }; }).filter((x) => x.name).sort((a, c) => a.name.localeCompare(c.name, 'de'));
}
/** Die Rezepte eines Buchs: [{ uid, name, servings, ings, steps }] */
export async function buchLesen(id) {
  const { geheim, N } = await auf(), b = await unterBund(geheim, 'buch:' + id, KREIS), da = await N.liste(b), heft = {}, l = []; for (const t of TEILE) { const n = await teilName(b, t); if (da[n] !== undefined) l.push(n); }
  let kaputt = 0; await gleichzeitig(l, 4, async (n) => { const h = await teil(N, b, n); if (h) mischen(heft, h); else kaputt++; });
  return { kaputt, rezepte: Object.entries(heft).filter(([k, d]) => k.startsWith('r:') && lebt(d) && wert(d, 'i')?.name).map(([k, d]) => { const i = wert(d, 'i'); return { uid: k.slice(2), name: String(i.name), servings: Number(i.servings) || 4, ings: Array.isArray(i.ings) ? i.ings : [], steps: Array.isArray(i.steps) ? i.steps : [] }; }).sort((a, c) => a.name.localeCompare(c.name, 'de')) };
}

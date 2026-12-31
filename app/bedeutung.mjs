/* Suche nach Bedeutung, Rechenteil: dasselbe Sprachmodell wie in der Privaten Akte (multilingual-e5-small, feste Fassung, jede Datei gegen ihre Prüfsumme).
 * Einmal geladen liegt es im Vorrat dieses Geräts und braucht kein Internet mehr. Gerechnet wird nur hier; gemerkt werden Zahlenreihen und Prüfwerte, nie Text. */
const VORRAT = 'notizblock-bedeutung-1', BASIS = 'https://modell.notizblock.invalid/', BIB = '@xenova/transformers@2.17.2/dist/', M = 'Xenova/multilingual-e5-small', R = '761b726dd34fb83930e26aab4e9ac3899aa1fa78';
const bib = (n) => [`https://cdn.jsdelivr.net/npm/${BIB}${n}`, `https://unpkg.com/${BIB}${n}`], mod = (n) => [`https://family-projekt.de/models/${M}/${n}`, `https://huggingface.co/${M}/resolve/${R}/${n}`];
/** [Platz im Vorrat, Größe, SHA-256, Quellen] – aus meaning-models.json der Privaten Akte */
export const DATEIEN = [
  ['lib/transformers.min.js', 897938, 'bcf7cf304e51f470ed59409622b9d6ffbad80dfcf5baf6a40c919e4b9c4ff812', bib('transformers.min.js')],
  ['lib/ort-wasm-simd.wasm', 10014674, '9bd07bababc65f53d061f457233eeae501be7ceb8a2adb9eef52d87fe776d865', bib('ort-wasm-simd.wasm')],
  ['model/config.json', 658, 'cb99455288675345e1a4f411438d5d0adbba5fbd3a67ea4fb03c015433b996c1', mod('config.json')],
  ['model/tokenizer_config.json', 443, 'a1d6bc8734a6f635dc158508bef000f8e2e5a759c7d92f984b2c86e5ff53425b', mod('tokenizer_config.json')],
  ['model/tokenizer.json', 17082730, '0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39', mod('tokenizer.json')],
  ['model/onnx/model_quantized.onnx', 118308185, 'f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193', mod('onnx/model_quantized.onnx')]];
export const GESAMT = DATEIEN.reduce((n, d) => n + d[1], 0), MB = Math.round(GESAMT / 1e6);
const hex = async (b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join(''), TYP = { js: 'text/javascript', wasm: 'application/wasm', json: 'application/json' };

/* ---------- Vorrat ---------- */
export async function istDa() { try { if (!globalThis.caches || !await caches.has(VORRAT)) return false; const c = await caches.open(VORRAT); for (const [n] of DATEIEN) if (!await c.match(BASIS + n)) return false; return true; } catch { return false; } }
/** Holt, was fehlt. stand(byte) meldet den Fortschritt. Eine Datei, deren Prüfsumme nicht stimmt, wird nicht abgelegt. */
export async function laden(stand, halt) {
  const c = await caches.open(VORRAT); let fertig = 0;
  for (const [n, gross, soll, quellen] of DATEIEN) {
    if (!await c.match(BASIS + n)) { let gut = false, letzter = new Error('Netz');
      for (const q of quellen) try { const r = await fetch(q, { signal: halt, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok || !r.body) throw new Error('Antwort ' + r.status); const l = r.body.getReader(), teile = []; let da = 0; for (;;) { const { done, value } = await l.read(); if (done) break; teile.push(value); da += value.length; if (da > gross * 2 + 1e5) throw new Error('Zu groß'); stand(fertig + Math.min(da, gross)); }
        const b = new Blob(teile, { type: TYP[n.split('.').pop()] || 'application/octet-stream' }); if (await hex(await b.arrayBuffer()) !== soll) throw Object.assign(new Error('Prüfsumme ' + n), { pin: true }); await c.put(BASIS + n, new Response(b, { headers: { 'content-type': b.type, 'content-length': String(b.size) } })); gut = true; break; } catch (f) { if (halt?.aborted) throw f; if (f?.name === 'QuotaExceededError') throw f; letzter = f; }
      if (!gut) throw letzter; }
    fertig += gross; stand(fertig);
  }
}
export async function wegwerfen() { schliessen(); await caches.delete(VORRAT); if (db) (await db).close(); db = null; await new Promise((gut) => { const r = indexedDB.deleteDatabase(DB); r.onsuccess = r.onerror = r.onblocked = gut; }); }

/* ---------- Arbeiter: geht nach einer Weile Ruhe wieder zu, das Modell belegt viel Arbeitsspeicher ---------- */
let w = null, nr = 0, bereit = null, schlaf = 0; const offen = new Map();
export function schliessen() { clearTimeout(schlaf); w?.terminate(); w = bereit = null; for (const [, o] of offen) o[1](new Error('Beendet')); offen.clear(); }
const frag = (d) => new Promise((gut, schlecht) => { const id = ++nr; offen.set(id, [gut, schlecht]); w.postMessage({ ...d, id }); });
async function rechne(text) {
  clearTimeout(schlaf); if (!w) { w = new Worker(new URL('./bedeutung-arbeiter.mjs', import.meta.url), { type: 'module' }); w.onmessage = ({ data: d }) => { const o = offen.get(d.id); if (!o) return; offen.delete(d.id); if (d.fehler) o[1](new Error(d.fehler)); else o[0](d.gut); }; w.onerror = (e) => { e.preventDefault?.(); console.warn('Bedeutung:', e.message); schliessen(); }; bereit = frag({ auf: { vorrat: VORRAT, basis: BASIS } }); bereit.catch(() => schliessen()); }
  await bereit; try { return await frag({ text }); } finally { clearTimeout(schlaf); if (!offen.size) schlaf = setTimeout(schliessen, 60000); }
}
export const frageVektor = (t) => rechne('query: ' + t.slice(0, 1600));

/* ---------- Gemerkte Zahlenreihen: eigene Datenbank, jederzeit neu zu rechnen, nicht in der Sicherung ---------- */
const DB = 'notizblock-suche'; let db = null;
const auf = () => (db ||= new Promise((gut, schlecht) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('v'); r.onsuccess = () => gut(r.result); r.onerror = () => { db = null; schlecht(r.error); }; }));
const tun = async (art, f) => { const d = await auf(); return new Promise((gut, schlecht) => { const t = d.transaction('v', art), r = f(t.objectStore('v')); t.oncomplete = () => gut(r?.result); t.onerror = t.onabort = () => schlecht(t.error); }); };
let gemerkt = null; const merker = async () => (gemerkt ||= new Map(await (async () => { const k = await tun('readonly', (s) => s.getAllKeys()), v = await tun('readonly', (s) => s.getAll()); return k.map((x, i) => [x, v[i]]); })()));
/** Lange Texte in Stücken von 1600 Zeichen, die sich etwas überlappen; höchstens 60 je Eintrag. */
export const stuecke = (t) => { const s = t.normalize('NFC').replace(/\s+/g, ' ').trim(); if (!s) return []; const n = Math.min(60, Math.max(1, Math.ceil((s.length - 200) / 1400))); return Array.from({ length: n }, (_, i) => s.slice(i * 1400, i * 1400 + 1600)); };
const namen = new Map(), schluessel = async (t) => { if (!namen.has(t)) { if (namen.size > 5000) namen.clear(); namen.set(t, (await hex(new TextEncoder().encode(R + '\n' + t))).slice(0, 40)); } return namen.get(t); };
/** Rechnet, was noch fehlt, eins nach dem anderen. weiter() → false hält an. dabei(fertig, gesamt). → { zeilen: [{ id, v }], offen } */
export async function lesen(eintraege, { weiter = () => true, dabei = () => {}, rechnen = true } = {}) {
  const m = await merker(), alle = []; for (const e of eintraege) for (const t of stuecke(e.text)) alle.push({ id: e.id, t, k: await schluessel(t) }); const fehlt = [...new Map(alle.filter((x) => !m.has(x.k)).map((x) => [x.k, x])).values()]; let n = 0;
  if (rechnen) for (const x of fehlt) { if (!weiter()) break; dabei(n, fehlt.length); const v = await rechne('passage: ' + x.t); m.set(x.k, v); try { await tun('readwrite', (s) => s.put(v, x.k)); } catch (f) { console.warn('Bedeutung merken:', f); } n++; }
  return { zeilen: alle.filter((x) => m.has(x.k)).map((x) => ({ id: x.id, v: m.get(x.k) })), offen: fehlt.length - n };
}
/** Was zu keinem Eintrag mehr gehört, verschwindet. */
export async function aufraeumen(eintraege) { const m = await merker(), da = new Set(); for (const e of eintraege) for (const t of stuecke(e.text)) da.add(await schluessel(t)); const weg = [...m.keys()].filter((k) => !da.has(k)); if (!weg.length) return; for (const k of weg) m.delete(k); await tun('readwrite', (s) => { for (const k of weg) s.delete(k); }); }

/** Die nächsten Einträge allein nach Bedeutung. Nach lib/bedeutung-rang.ts der Familienakte (`naechste`): der Mittelwert des eigenen Bestands wird abgezogen, dann liegt Fremdes um 0;
 *  was deutlich schwächer ist als der beste Treffer, bleibt weg. Unter drei Stücken gibt es keinen Mittelwert, da gilt der rohe Wert. */
export function naechste(frage, zeilen, { max = 8, min = 0.16, anteil = 0.6, roh = 0.8 } = {}) {
  if (!zeilen.length) return []; const d = frage.length, mitte = new Float32Array(d), genug = zeilen.length >= 3; if (genug) for (const z of zeilen) for (let i = 0; i < d; i++) mitte[i] += z.v[i] / zeilen.length;
  const f = frage.map((x, i) => x - mitte[i]), nf = f.reduce((s, x) => s + x * x, 0), je = new Map(); for (const z of zeilen) { let p = 0, n = 0; for (let i = 0; i < d; i++) { const x = z.v[i] - mitte[i]; p += x * f[i]; n += x * x; } const c = n > 0 && nf > 0 ? p / Math.sqrt(n * nf) : 0; if (c > (je.get(z.id) ?? -2)) je.set(z.id, c); }
  const alle = [...je].map(([id, naehe]) => ({ id, naehe })).sort((a, b) => b.naehe - a.naehe), grenze = Math.max(genug ? min : roh, (alle[0]?.naehe || 0) * anteil); return alle.filter((t) => t.naehe >= grenze).slice(0, max);
}

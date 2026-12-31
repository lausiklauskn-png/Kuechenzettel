/* Foto gerade ziehen und Text lesen. Die Rechnung kommt unverändert aus Workflow PDF (vendor/scan, scanic, tesseract); der Ablauf folgt dessen assets/scanner.js.
 * Alles läuft auf dem Gerät und lädt erst beim ersten Mal (Blatt finden rund 4 MB, Text lesen rund 6 MB). */
const V = new URL('../vendor/', import.meta.url).href, skripte = new Map();
export function skript(f) { if (!skripte.has(f)) skripte.set(f, new Promise((gut, schlecht) => { const s = document.createElement('script'); s.src = V + f; s.onload = gut; s.onerror = () => { skripte.delete(f); s.remove(); schlecht(new Error('Lädt nicht: ' + f)); }; document.head.append(s); })); return skripte.get(f); }
export const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export async function lesen(blob, kante = 2400) { const b = await createImageBitmap(blob, { imageOrientation: 'from-image' }), f = Math.min(1, kante / Math.max(b.width, b.height)), c = leinwand(b.width * f, b.height * f), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); b.close(); return c; }
export const alsJpeg = (c, q = 0.86) => new Promise((gut, schlecht) => c.toBlob((b) => (b ? gut(b) : schlecht(new Error('Bild'))), 'image/jpeg', q));
const daten = (c) => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
let scanic = null;
/** Wo liegt das Blatt? { ecken: 4×[x, y], sicher, quelle, grund }. Nur wenn zwei Verfahren sich einig sind, ist es sicher. */
export async function blattFinden(c) {
  await Promise.all([skript('scan/blatt.js'), skript('scan/scan-bild.js')]); const SB = window.WFP.ScanBild, ein = {};
  try { ein.blatt = window.WFP.Blatt.finden(c); } catch { /* eine Meinung weniger */ }
  const s = await (scanic ||= import(V + 'scanic/scanic.js').catch((f) => { console.warn('Scanic', f); scanic = null; return null; }));
  if (s) { try { const r = await s.scanDocument(c); if (r?.success) ein.klassisch = { ecken: SB.ausScanic(r.corners) }; } catch { /* wie oben */ } try { const r = await s.scanDocument(c, { detector: 'ml', ml: { assetBaseUrl: V + 'scanic/' } }); if (r?.corners) ein.ml = { ecken: SB.ausScanic(r.corners), score: r.score }; } catch (f) { console.warn('Modell', f); } }
  return SB.entscheiden(ein, c.width, c.height);
}
/** Entzerrt und aufbereitet. filter: original | farbe | dokument | sw */
export async function geradeZiehen(c, ecken, filter = 'farbe') { await skript('scan/scan-bild.js'); const SB = window.WFP.ScanBild, m = SB.seitenMass(ecken, 'blatt', 72), lang = Math.max(...ecken.map((p, i) => Math.hypot(p[0] - ecken[(i + 1) % 4][0], p[1] - ecken[(i + 1) % 4][1]))), f = Math.min(1700, Math.max(700, lang)) / Math.max(m.W, m.H);
  const b = SB.entzerren(daten(c), ecken, Math.round(m.W * f), Math.round(m.H * f)); SB.filtern(b, filter, { hell: 0, kontrast: 0, schaerfe: 40 }); const z = leinwand(b.width, b.height); z.getContext('2d').putImageData(new ImageData(b.data, b.width, b.height), 0, 0); return z; }
/* ---------- Text lesen ---------- */
let arbeiter = null, uhr = null;
async function leser() {
  if (!arbeiter) arbeiter = (async () => { await skript('scan/seite-putzen.js'); if (window.WFPSeitePutzen && !window.__nbPutzen) { window.__nbPutzen = true; window.WFPSeitePutzen.fensterAnbinden(window, { an: () => true, leser: () => 'tesseract', paddle: () => null, auslassen: () => false, melde() {} }); }
    if (!window.Tesseract) await skript('tesseract/tesseract.min.js'); return window.Tesseract.createWorker('deu', 1, { workerPath: V + 'tesseract/worker.min.js', corePath: V + 'tesseract/', langPath: V + 'tesseract/lang', gzip: false, cacheMethod: 'none' }); })().catch((f) => { arbeiter = null; throw f; });
  return arbeiter;
}
/** Der Text eines Bilds, Zeile für Zeile. Was unsicher gelesen ist, fehlt. Nach zwei Minuten ohne Arbeit gibt der Leser den Speicher frei. */
/** worte: hierhin kommen dazu die Wörter mit Rahmen, [Text, x, y, Breite, Höhe] in % des Bilds (zum Markieren) */
export async function textLesen(c, worte = null) {
  clearTimeout(uhr); const kurz = Math.min(c.width, c.height); let q = c; if (kurz < 1000) { const f = Math.min(2.5, 1200 / kurz); q = leinwand(c.width * f, c.height * f); const x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, q.width, q.height); }
  const w = await leser(), r = await w.recognize(q, {}, { blocks: true, text: false }), zeilen = [];
  (r.data.blocks || []).forEach((b, i) => (b.paragraphs || []).forEach((p, j) => { if ((i || j) && zeilen.length && zeilen.at(-1)) zeilen.push(''); for (const l of p.lines || []) { const t = String(l.text || '').replace(/\s+/g, ' ').trim(); if (t && l.confidence >= 30 && /[\p{L}\p{N}]/u.test(t)) { zeilen.push(t); if (worte) for (const o of l.words || []) { const s = String(o.text || '').trim(), k = o.bbox; if (s && k && o.confidence >= 20) worte.push([s, k.x0 / q.width * 100, k.y0 / q.height * 100, (k.x1 - k.x0) / q.width * 100, (k.y1 - k.y0) / q.height * 100].map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))); } } } }));
  uhr = setTimeout(() => { const a = arbeiter; arbeiter = null; a?.then((x) => x.terminate()).catch(() => {}); }, 120000); return zeilen.join('\n').trim();
}

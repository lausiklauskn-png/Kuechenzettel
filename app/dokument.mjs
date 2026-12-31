/* Dateien lesen und schreiben: PDF (pdf.js, pdf-lib) und Word (.docx, selbst gepackt). Lädt erst bei Bedarf. */
import { skript, leinwand } from './scan.mjs';
const V = new URL('../vendor/', import.meta.url).href;
/* ---------- PDF lesen ---------- */
/** Die Textstücke einer Seite mit Rahmen, zum Markieren: [Text, x, y, Breite, Höhe, Ecken?] in % der Seite; Ecken nur bei schiefer Schrift */
function lagen(items, v) {
  const aus = [], r = (n) => Math.round(n * 100) / 100; for (const i of items) { if (!i.str?.trim() || !i.transform || !(i.width > 0)) continue; const [a, b, c, d, e, f] = i.transform, l = Math.hypot(a, b) || 1, h = Math.hypot(c, d) || 1, g = i.height || h, p = (u, o) => { const [x, y] = v.convertToViewportPoint(e + a / l * u + c / h * o, f + b / l * u + d / h * o); return [x / v.width * 100, y / v.height * 100]; };
    const k = [p(0, g * 0.82), p(i.width, g * 0.82), p(i.width, -g * 0.22), p(0, -g * 0.22)], xs = k.map((q) => q[0]), ys = k.map((q) => q[1]), x = Math.min(...xs), y = Math.min(...ys), schief = Math.abs(k[1][1] - k[0][1]) > 0.15 && Math.abs(k[1][0] - k[0][0]) > Math.abs(k[1][1] - k[0][1]); aus.push([i.str, r(x), r(y), r(Math.max(...xs) - x), r(Math.max(...ys) - y), ...(schief ? [k.flat().map(r)] : [])]); }
  return aus;
}
/** Jede Seite als Leinwand mit ihrem Text. seite(canvas, text, nr, gesamt, stuecke) wird der Reihe nach gerufen; gibt sie false zurück, ist Schluss. */
export async function pdfLesen(bytes, seite) {
  await skript('pdfjs/pdf.min.js'); const L = window.pdfjsLib; L.GlobalWorkerOptions.workerSrc = V + 'pdfjs/pdf.worker.min.js'; const auftrag = L.getDocument({ data: bytes, isEvalSupported: false }), pdf = await auftrag.promise;
  try { for (let n = 1; n <= pdf.numPages; n++) { const p = await pdf.getPage(n), v0 = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: Math.min(3, 1600 / Math.max(v0.width, v0.height)) }), c = leinwand(v.width, v.height), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await p.render({ canvasContext: x, viewport: v }).promise;
    const t = await p.getTextContent(); let text = ''; for (const i of t.items) text += i.str + (i.hasEOL ? '\n' : ''); if (await seite(c, text.replace(/[ \t]+\n/g, '\n').trim(), n, pdf.numPages, lagen(t.items, v)) === false) { p.cleanup(); break; } p.cleanup(); } } finally { auftrag.destroy(); }
}
/* ---------- Word lesen ---------- */
async function entpacken(bytes) {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let e = bytes.length - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('zip'); let p = d.getUint32(e + 16, true); const m = new Map();
  for (let i = d.getUint16(e + 10, true); i > 0; i--) { if (d.getUint32(p, true) !== 0x02014b50) throw new Error('zip'); const art = d.getUint16(p + 10, true), g = d.getUint32(p + 20, true), n = d.getUint16(p + 28, true), k = d.getUint16(p + 30, true), c = d.getUint16(p + 32, true), o = d.getUint32(p + 42, true), name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + n)), a = o + 30 + d.getUint16(o + 26, true) + d.getUint16(o + 28, true);
    m.set(name, async () => { const r = bytes.slice(a, a + g); return art === 0 ? r : new Uint8Array(await new Response(new Blob([r]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }); p += 46 + n + k + c; }
  return m;
}
/** Word-Datei → { text, bilder: [Blob] }: Absätze, Listenpunkte und Tabellenzeilen als Text, dazu die Bilder. */
export async function wordLesen(bytes) {
  const z = await entpacken(bytes), xml = z.get('word/document.xml'); if (!xml) throw new Error('word'); const doc = new DOMParser().parseFromString(new TextDecoder().decode(await xml()), 'application/xml'), W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const absatz = (p) => { let t = p.getElementsByTagNameNS(W, 'numPr').length ? '• ' : ''; for (const e of p.getElementsByTagNameNS(W, '*')) { if (e.localName === 't') t += e.textContent; else if (e.localName === 'tab' && e.parentNode.localName === 'r') t += '\t'; else if (e.localName === 'br' || e.localName === 'cr') t += '\n'; } return t; }, aus = [];
  const geh = (n) => { for (const e of n.children) { if (e.localName === 'p') aus.push(absatz(e)); else if (e.localName === 'tr') aus.push([...e.children].filter((c) => c.localName === 'tc').map((c) => [...c.getElementsByTagNameNS(W, 'p')].map(absatz).join(' ')).join('\t')); else if (/^(?:body|tbl|sdt|sdtContent)$/.test(e.localName)) geh(e); } }; geh(doc.documentElement);
  const bilder = []; for (const [n, f] of z) { const m = /^word\/media\/.+\.(png|jpe?g|gif|webp|bmp)$/i.exec(n); if (m) bilder.push(new Blob([await f()], { type: 'image/' + m[1].toLowerCase().replace('jpg', 'jpeg') })); }
  return { text: aus.join('\n').replace(/\n{3,}/g, '\n\n').trim(), bilder };
}
/* ---------- Word schreiben ---------- */
const xml = (t) => String(t).replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** seiten: [[{ text, gross } | { bild: Uint8Array, breite, hoehe (in Teilen der Seitenbreite) }]] → .docx */
export async function wordSchreiben(seiten, titel) {
  await skript('scan/zip.js'); const enc = new TextEncoder(), medien = [], teile = [];
  seiten.forEach((s, n) => { if (n) teile.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>'); for (const e of s) {
    if (e.bild) { const i = medien.push(e.bild), cx = Math.round(e.breite * 5760000), cy = Math.round(e.hoehe * 5760000); teile.push(`<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${i}" name="Bild ${i}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${i}" name="Bild ${i}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId${i}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`); }
    else for (const z of e.text.split('\n')) teile.push(`<w:p><w:pPr><w:spacing w:after="${e.gross ? 160 : 60}"/></w:pPr><w:r><w:rPr>${e.gross ? '<w:b/><w:sz w:val="36"/>' : `<w:sz w:val="${e.gr ? Math.round(e.gr * 2) : 24}"/>`}</w:rPr><w:t xml:space="preserve">${xml(z)}</w:t></w:r></w:p>`); } });
  const K = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', PKG = 'http://schemas.openxmlformats.org/package/2006', OD = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', dateien = [
    ['[Content_Types].xml', `${K}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
    ['_rels/.rels', `${K}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${OD}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="${PKG}/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
    ['docProps/core.xml', `${K}<cp:coreProperties xmlns:cp="${PKG}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(titel)}</dc:title></cp:coreProperties>`],
    ['word/_rels/document.xml.rels', `${K}<Relationships xmlns="${PKG}/relationships">${medien.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${OD}/image" Target="media/bild${i + 1}.jpg"/>`).join('')}</Relationships>`],
    ['word/document.xml', `${K}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${OD}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${teile.join('') || '<w:p/>'}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`]];
  return new Blob([window.WFP.Zip.zip([...dateien.map(([name, t]) => ({ name, bytes: enc.encode(t) })), ...medien.map((b, i) => ({ name: `word/media/bild${i + 1}.jpg`, bytes: b }))])], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
/* ---------- PDF schreiben ---------- */
/** seiten: [{ zeilen: [{ t, x, y (Grundlinie), g (Schriftgröße), farbe: [r, g, b] }], bilder: [{ bytes, x, y, b, h }] }], alles in Teilen der Seitenbreite → { blob, ersetzt } */
export async function pdfSchreiben(seiten, titel) {
  await Promise.all([skript('pdf-lib.min.js'), skript('fontkit.umd.min.js')]); const { PDFDocument, rgb } = window.PDFLib, B = 595.28, H = 841.89, pdf = await PDFDocument.create(); pdf.registerFontkit(window.fontkit); pdf.setTitle(titel); pdf.setProducer('Notizblock'); pdf.setCreator('Notizblock');
  const f = await pdf.embedFont(await (await fetch(V + 'fonts/NotoSans-Regular.ttf')).arrayBuffer(), { subset: false }), kann = new Set(f.getCharacterSet()); let ersetzt = 0; const rein = (t) => [...t.replace(/\t/g, '    ')].map((c) => (kann.has(c.codePointAt(0)) ? c : (ersetzt++, '?'))).join('');
  for (const s of seiten) { const p = pdf.addPage([B, H]); for (const o of s.stuecke) { if (o.bytes) { const i = await pdf.embedJpg(o.bytes); p.drawImage(i, { x: o.x * B, y: H - (o.y + o.h) * B, width: o.b * B, height: o.h * B }); } else p.drawText(rein(o.t), { x: o.x * B, y: H - o.y * B, size: o.g * B, font: f, color: rgb(...o.farbe) }); } }
  return { blob: new Blob([await pdf.save()], { type: 'application/pdf' }), ersetzt };
}

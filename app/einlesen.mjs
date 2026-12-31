/* Was für eine Datei ist das, und welcher Text steht darin? Android reicht Dateien oft ohne Art weiter (leer oder application/octet-stream), darum zählen zuerst die ersten Bytes. */
const kopf = (b, ...x) => x.every((v, i) => v === null || b[i] === v);
/** → 'pdf' | 'word' | 'bild' | 'html' | 'text' | 'altword' | '' (unbekannt) */
export function artVon(name, typ, b) {
  const n = name.toLowerCase(), anfang = new TextDecoder('latin1').decode(b.subarray(0, 1024));
  if (/^[\s\u00ef\u00bb\u00bf]*%PDF-/.test(anfang)) return 'pdf';
  if (kopf(b, 0xff, 0xd8, 0xff) || kopf(b, 0x89, 0x50, 0x4e, 0x47) || /^GIF8|^BM/.test(anfang) && !/^BM[ -~]{4}/.test(anfang) || /^RIFF....WEBP/s.test(anfang) || /^....ftyp(?:avif|heic|heix|mif1)/s.test(anfang)) return 'bild';
  if (kopf(b, 0x50, 0x4b, 3, 4)) return /\.docx$/.test(n) || /wordprocessingml/.test(typ) || new TextDecoder('latin1').decode(b.subarray(0, 4096)).includes('word/') ? 'word' : '';
  if (kopf(b, 0xd0, 0xcf, 0x11, 0xe0) || /\.(?:doc|odt|rtf)$/.test(n) || anfang.startsWith('{\\rtf')) return 'altword';
  if (b.subarray(0, 8192).includes(0) && !kopf(b, 0xff, 0xfe) && !kopf(b, 0xfe, 0xff)) return /^image\//.test(typ) ? 'bild' : '';
  if (/\.x?html?$/.test(n) || /^(?:text\/html|application\/xhtml)/.test(typ) || /^[\s\u00ef\u00bb\u00bf]*(?:<!doctype html|<html[\s>])/i.test(anfang)) return 'html';
  if (/^image\/svg|\.svg$/.test(typ + n)) return '';
  if (/^text\/|json|xml|csv/.test(typ) || /\.(?:txt|md|csv|log|json|xml|tsv|ini|yml|yaml)$/.test(n)) return 'text';
  /* Ohne Namen und Art: lässt sich der Anfang als Text lesen, ist es welcher. */
  try { return b.length && !/[\x00-\x08\x0e-\x1a\x1c-\x1f]/.test(new TextDecoder('utf-8', { fatal: true }).decode(b.subarray(0, 4096), { stream: true })) ? 'text' : ''; } catch { return ''; }
}
/** Bytes als Text: was die Datei selbst angibt, sonst UTF-8, sonst das alte Windows-Format. */
export function alsText(b, html = false) {
  if (kopf(b, 0xff, 0xfe)) return new TextDecoder('utf-16le').decode(b); if (kopf(b, 0xfe, 0xff)) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { /* kein UTF-8 */ }
  const m = html && /charset\s*=\s*["']?([\w-]+)/i.exec(new TextDecoder('latin1').decode(b.subarray(0, 2048))); try { return new TextDecoder(m && !/^utf-?8$/i.test(m[1]) ? m[1] : 'windows-1252').decode(b); } catch { return new TextDecoder('windows-1252').decode(b); }
}
const WEG = /^(?:script|style|noscript|template|head|svg|canvas|iframe|object|embed|audio|video|select|textarea|datalist|math)$/, EIGEN = /^(?:address|article|aside|blockquote|body|dd|details|div|dl|dt|fieldset|figcaption|figure|footer|form|header|hr|legend|main|nav|ol|p|pre|section|summary|table|tbody|tfoot|thead|tr|ul|li|h[1-6])$/;
/** Webseite → { text, bilder: [Blob] }. Der DOMParser führt nichts aus und lädt nichts nach. */
export function htmlLesen(quelle) {
  const doc = new DOMParser().parseFromString(quelle, 'text/html'), zeilen = [''], bilder = [], nummer = new Map(), punkt = () => /^(?:• |\d+\. )$/.test(zeilen.at(-1));
  const neu = () => { if (punkt()) return; if (zeilen.at(-1).trim()) zeilen.push(''); else zeilen[zeilen.length - 1] = ''; }, luft = () => { if (punkt()) return; neu(); if (zeilen.length > 1 && zeilen.at(-2) !== '') zeilen.push(''); };
  const geh = (n, vor) => { for (const e of n.childNodes) {
    if (e.nodeType === 3) { const t = vor ? e.data : e.data.replace(/[ \t\r\n\f]+/g, ' '); if (vor) { const l = t.replace(/\r\n?/g, '\n').split('\n'); zeilen[zeilen.length - 1] += l[0]; zeilen.push(...l.slice(1)); } else zeilen[zeilen.length - 1] += /(?:^|\s)$/.test(zeilen.at(-1)) ? t.replace(/^ /, '') : t; continue; }
    if (e.nodeType !== 1) continue; const a = e.localName; if (WEG.test(a) || e.hidden || /(?:^|;)\s*display\s*:\s*none/i.test(e.getAttribute('style') || '')) continue;
    if (a === 'br') { zeilen.push(''); continue; }
    if (a === 'img') { const s = e.getAttribute('src') || ''; const m = /^data:(image\/(?:png|jpe?g|gif|webp|bmp|avif));base64,([\s\S]+)$/i.exec(s.trim()); if (m) try { const r = atob(m[2].replace(/\s+/g, '')); bilder.push(new Blob([Uint8Array.from(r, (c) => c.charCodeAt(0))], { type: m[1] })); } catch { /* kaputtes Bild */ } continue; }
    const gross = /^h[1-6]$/.test(a), eigen = EIGEN.test(a); if (gross || a === 'p' || a === 'table' || a === 'pre' || a === 'blockquote') luft(); else if (eigen) neu();
    if (a === 'li') { const o = e.parentNode, z = o.localName === 'ol' ? nummer.get(o) ?? (+o.getAttribute('start') || 1) : 0; if (z) nummer.set(o, z + 1); zeilen[zeilen.length - 1] = z ? `${z}. ` : '• '; }
    if (/^t[dh]$/.test(a) && zeilen.at(-1).trim()) zeilen[zeilen.length - 1] = zeilen.at(-1).trimEnd() + '\t'; geh(e, vor || a === 'pre'); if (gross || a === 'p' || a === 'table' || a === 'pre') luft(); else if (eigen && a !== 'li') neu(); else if (a === 'li') neu();
  } };
  if (doc.body) geh(doc.body, false); return { text: zeilen.map((z) => z.trimEnd()).join('\n').replace(/\n{3,}/g, '\n\n').trim(), bilder, baut: !!doc.querySelector('script') };
}

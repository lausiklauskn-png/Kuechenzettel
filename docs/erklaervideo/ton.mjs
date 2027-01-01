// Kleine Ton-Werkzeuge ohne fremde Pakete: WAV lesen und schreiben (24 Bit, Stereo),
// das Tipp-Geräusch und ein paar Filter. Benutzt von musik.mjs und schnitt.mjs.
import fs from 'node:fs';

export const SR = 48000;

// Fester Zufall (gleiche Saat = gleiche Musik, Byte für Byte)
export function zufall(saat) {
  let s = saat >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

export function wavSchreiben(datei, l, r) {
  const n = l.length, kopf = 44, buf = Buffer.alloc(kopf + n * 6);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 6, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 6, 28);
  buf.writeUInt16LE(6, 32); buf.writeUInt16LE(24, 34); buf.write('data', 36); buf.writeUInt32LE(n * 6, 40);
  let o = kopf;
  for (let i = 0; i < n; i++) {
    for (const x of [l[i], r[i]]) {
      let v = Math.round(Math.max(-1, Math.min(1, x)) * 8388607); if (v < 0) v += 16777216;
      buf[o] = v & 255; buf[o + 1] = (v >> 8) & 255; buf[o + 2] = (v >> 16) & 255; o += 3;
    }
  }
  fs.writeFileSync(datei, buf);
}

export function wavLesen(datei) {
  const buf = fs.readFileSync(datei);
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') throw new Error('kein WAV: ' + datei);
  let o = 12, fmt = null, daten = null;
  while (o + 8 <= buf.length) {
    const id = buf.toString('ascii', o, o + 4), lang = buf.readUInt32LE(o + 4);
    if (id === 'fmt ') fmt = { kan: buf.readUInt16LE(o + 10), rate: buf.readUInt32LE(o + 12), bits: buf.readUInt16LE(o + 22) };
    if (id === 'data') { daten = buf.subarray(o + 8, Math.min(buf.length, o + 8 + lang)); break; }
    o += 8 + lang + (lang & 1);
  }
  if (!fmt || !daten || fmt.kan !== 2 || fmt.bits !== 24 || fmt.rate !== SR) throw new Error('erwartet: 48 kHz, Stereo, 24 Bit — ' + datei);
  const n = Math.floor(daten.length / 6), l = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 6) {
    let a = daten[p] | (daten[p + 1] << 8) | (daten[p + 2] << 16); if (a & 0x800000) a -= 16777216;
    let b = daten[p + 3] | (daten[p + 4] << 8) | (daten[p + 5] << 16); if (b & 0x800000) b -= 16777216;
    l[i] = a / 8388607; r[i] = b / 8388607;
  }
  return { l, r };
}

// Tipp-Geräusch: kurzer Holz-„Tock“, selbst erzeugt (wie in den Vorbildern: zwei Töne und etwas Rauschen)
export function tock() {
  const n = Math.round(SR * 0.075), aus = new Float32Array(n), rnd = zufall(7);
  for (let i = 0; i < n; i++) {
    const t = i / SR, huell = Math.exp(-t * 90) * Math.min(1, i / 24);
    aus[i] = (Math.sin(2 * Math.PI * 1650 * t) * 0.55 + Math.sin(2 * Math.PI * 820 * t) * 0.35 + (rnd() * 2 - 1) * 0.25 * Math.exp(-t * 400)) * huell;
  }
  return aus;
}

// Biquad nach dem „Audio EQ Cookbook“ (tief, hoch, band), an Ort und Stelle
export function biquad(x, art, f0, Q) {
  const w = 2 * Math.PI * f0 / SR, c = Math.cos(w), al = Math.sin(w) / (2 * Q);
  let b0, b1, b2; const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (art === 'tief') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; }
  else if (art === 'hoch') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }
  else { b0 = al; b1 = 0; b2 = -al; }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const xi = x[i], y = (b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = xi; y2 = y1; y1 = y; x[i] = y;
  }
  return x;
}

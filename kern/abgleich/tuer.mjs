// Küchen-Kern · Tür: ein kurzer Code der App statt des langen Schlüssels (Klaus 30.12.2026: „den Namen eingeben und nur den Code“). Aus dem Code rechnet das Gerät den Schlüssel zu einer „Tür“ auf dem Server,
// dahinter liegt der lange Schlüssel, noch einmal verschlossen. Der Server sieht nur Gerechnetes; den Code bekommt er nie.
//  - ⛔ Zwei Sorten, die sich nie verwechseln lassen: `geraete` (die eigenen Geräte: alles) und `buecher` (eine gemeinsame Bibliothek, für Freunde). Die Prüfzeichen hängen an der Sorte, ein falscher oder
//    vertippter Code fällt also auf, bevor jemand den Server fragt. Codes der Privaten Akte und der Familienakte passen hier nie.
//  - Der Code wird gewürfelt (14 Zeichen aus 31, dazu zwei Prüfzeichen), nie ausgedacht: hinter ihm liegt auf dem Server etwas, das sich sonst erraten ließe.
//  - Was hinter der Tür liegt, verfällt wie jeder Teil. Wer den Code kennt, legt es alle zwei Tage neu hin (`faellig`).
import { AbgleichFehler, bund, teilName, verpacken, auspacken, einschliessen, aufschliessen } from './briefkasten.mjs';

const ZEICHEN = '23456789abcdefghjkmnpqrstuvwxyz', LANG = 14, enc = new TextEncoder(), dec = new TextDecoder(), NEU = 2 * 86400000;
export const SORTEN = ['geraete', 'buecher'];
async function pruef(kern, sorte) { const b = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(`kueche-code|${sorte}|${kern}`))), n = ((b[0] << 16) | (b[1] << 8) | b[2]) % 961; return ZEICHEN[Math.floor(n / 31)] + ZEICHEN[n % 31]; }
export async function codeNeu(sorte) { let kern = ''; while (kern.length < LANG) { const x = crypto.getRandomValues(new Uint8Array(1))[0]; if (x < 248) kern += ZEICHEN[x % 31]; } return kern + await pruef(kern, sorte); }
/** Eingetipptes: Striche, Leerzeichen, Groß und Klein zählen nicht. null = vertippt, von einer anderen Sorte oder nicht von dieser App. */
export async function codeLesen(t, sorte) { const s = String(t || '').toLowerCase().replace(/[^a-z0-9]/g, ''), kern = s.slice(0, LANG); return s.length === LANG + 2 && [...s].every((z) => ZEICHEN.includes(z)) && await pruef(kern, sorte) === s.slice(LANG) ? s : null; }
/** Der Code oder ein Fehler, der sagt, woran es liegt. */
export async function codeMuss(t, sorte) { const c = await codeLesen(t, sorte); if (c) return c; for (const x of SORTEN) if (x !== sorte && await codeLesen(t, x)) throw new AbgleichFehler('code_' + x); throw new AbgleichFehler('vertippt'); }
export const codeZeigen = (s) => s.replace(/(.{4})(?=.)/g, '$1-');

/** Der Schlüssel zur Tür. `format`: das Kennwort (Vorgabe: das der App; gemeinsame Bibliotheken haben ein festes). */
async function tuerVon(code, sorte, format) { const k = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']); return bund(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(`kueche-tuer|${sorte}`), iterations: 600000 }, k, 256)), format); }
async function legen(N, t, paket) { const n = await teilName(t, 'schluessel'), da = await N.tuerListe(t); await N.tuerTeil(t, n, da[n] || 0, await verpacken(t, n, JSON.stringify(paket))); }

/** Eine neue Tür vor das Fach `b` stellen. → der Code */
export async function tuerNeu(N, b, sorte, paket, format) { const code = await codeNeu(sorte), t = await tuerVon(code, sorte, format); await N.tuerAnlegen(b, t); await legen(N, t, paket); return code; }
/** Dasselbe Paket noch einmal hinlegen, bevor es verfällt. */
export const tuerPflegen = async (N, code, sorte, paket, format) => legen(N, await tuerVon(code, sorte, format), paket);
/** Mit dem Code durch die Tür: das Paket. */
export async function tuerAuf(N, code, sorte, format) {
  const t = await tuerVon(code, sorte, format); let da; try { da = await N.tuerListe(t); } catch (e) { throw e?.art === 'fach' || e?.art === 'beendet' ? new AbgleichFehler('keintuer') : e; }
  const n = await teilName(t, 'schluessel'), r = da[n] ? await N.tuerHolen(t, n) : null; if (!r) throw new AbgleichFehler('tuerleer'); return JSON.parse(await auspacken(t, n, r));
}
/** Den Code auf dem Gerät verwahren, hinter einem Riegel, den der Browser nie herausgibt. */
export const codeVerwahren = async (code, zeit = Date.now()) => ({ ...(await einschliessen(enc.encode(code))), zeit });
export const codeAus = async (v) => dec.decode(await aufschliessen(v));
export const faellig = (v) => !!v && Date.now() - v.zeit > NEU;

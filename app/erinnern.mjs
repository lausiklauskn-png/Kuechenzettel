/* Erinnerungen und Farben eines Termins, dieselben Regeln wie in der Familienakte (dort lib/kalender.ts und lib/kalender-ansicht.ts). Reine Rechnung.
 * Eine Wahl ist 'tag9' (am Tag um 9 Uhr), '<n>d' (Tage vorher, höchstens 28) oder '<n>m' (Minuten vorher). */
export const SCHNELL = ['7d', '2d', '1d', 'tag9'], KURZ = ['60m', '15m', '0m'], VORGABE = ['7d', '1d'], MAX_TAGE = 28, HOECHSTENS = 5;
export const TAG_UHR = '09:00', DAUER = 30;
const tage = (w) => { const n = +(/^([1-9]\d?)d$/.exec(w)?.[1] ?? NaN); return n >= 1 && n <= MAX_TAGE ? n : null; }, minuten = (w) => { const n = +(/^(0|[1-9]\d{0,3})m$/.exec(w)?.[1] ?? NaN); return n >= 0 && n < 1440 ? n : null; };
const vorher = (w) => { const t = tage(w); return t !== null ? t * 1440 : minuten(w); };
export const istWahl = (w) => w === 'tag9' || (typeof w === 'string' && vorher(w) !== null);
export function wahlName(w) { if (w === 'tag9') return 'am Tag, 9 Uhr'; const m = minuten(w); if (m !== null) return m === 0 ? 'zur Uhrzeit' : m % 60 === 0 ? `${m / 60} Std. vorher` : `${m} Min. vorher`; const n = tage(w); return n === 7 ? '1 Woche vorher' : n === 14 ? '2 Wochen vorher' : n === 1 ? '1 Tag vorher' : `${n} Tage vorher`; }
/** Früheste zuerst, „am Tag“ zuletzt; Doppeltes und Ungültiges fällt weg. */
export const ordnen = (l) => [...new Set((l || []).filter(istWahl))].sort((a, b) => (vorher(b) ?? -1) - (vorher(a) ?? -1));
/** Minuten vor Beginn, wie der Kalender sie will. Ohne Uhrzeit steht ein Eintrag um 9 Uhr. */
export function inMinuten(l, uhr) { const [h, m] = (uhr || TAG_UHR).split(':').map(Number); return [...new Set((l || []).map((w) => (w === 'tag9' ? Math.max(0, h * 60 + m - 540) : vorher(w))).filter((x) => x !== null && x >= 0))].sort((a, b) => a - b).slice(0, HOECHSTENS).sort((a, b) => b - a); }

export const FARBEN = [['violett', 'Violett', '#5b3aa6'], ['lila', 'Lila', '#8e44ad'], ['flieder', 'Flieder', '#a78bdb'], ['pink', 'Pink', '#d0458f'], ['beere', 'Beere', '#9c2f5e'], ['rot', 'Rot', '#b43a3a'], ['koralle', 'Koralle', '#e0705a'], ['orange', 'Orange', '#c8662a'], ['bernstein', 'Bernstein', '#d9951f'], ['senf', 'Senf', '#b07f0a'],
  ['oliv', 'Oliv', '#7a8a2a'], ['gruen', 'Grün', '#3f8a3a'], ['mint', 'Mint', '#3aa889'], ['petrol', 'Petrol', '#0b7f7a'], ['tuerkis', 'Türkis', '#1a9fb8'], ['himmel', 'Himmelblau', '#4a90d9'], ['blau', 'Blau', '#2f6fb3'], ['marine', 'Marine', '#24427a'], ['braun', 'Braun', '#7d5634'], ['grau', 'Grau', '#6b6f7e']];
/** Eigene Wahl, sonst die Farbe aus dem Kalender des Geräts, sonst nach Art */
export const farbeVon = (n) => FARBEN.find((f) => f[0] === n.farbe)?.[2] || n.kf || (n.art === 'Erinnerung' ? '#5b3aa6' : n.art === 'Termin' ? '#2f6fb3' : '#b43a3a');

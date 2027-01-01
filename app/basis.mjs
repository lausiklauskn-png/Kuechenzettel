/* Kleine gemeinsame Teile: Zeichen, Meldung, Fenster. */
import { AKTE } from './zeichen-akte.mjs';
import { speichern as amGeraet, teilen as ueberGeraet } from './geraet.mjs';
export const $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = { ...AKTE,
  korb: '<path d="M3 10h18l-2 9.500H5ZM8 10l3-6M16 10l-3-6M9.500 13.500v3M14.500 13.500v3"/>',
  film: '<path d="M4 7h11v10H4zM15 11l5-3v8l-5-3"/>',
  rechner: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8v3H8ZM8.500 14h.1M12 14h.1M15.500 14h.1M8.500 17.500h.1M12 17.500h.1M15.500 17.500h.1"/>',
  blatt: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 12h8M8 16h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', weiter: '<path d="m9 5 7 7-7 7"/>', links: '<path d="m15 5-7 7 7 7"/>', zu: '<path d="M6 6l12 12M18 6 6 18"/>',
  doppellinks: '<path d="m11 17-5-5 5-5M18 17l-5-5 5-5"/>', doppelrechts: '<path d="m6 17 5-5-5-5M13 17l5-5-5-5"/>', voll: '<path d="M15 4h5v5M9 20H4v-5M20 4l-7 7M4 20l7-7"/>', vollaus: '<path d="M4 14h6v6M20 10h-6V4M14 10l6-6M4 20l6-6"/>',
  hinein: '<path d="M12 3v11M7.500 9.500 12 14l4.500-4.500M4 15v5h16v-5"/>',
  start: '<rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/>',
  rezept: '<path d="M5 20h14M6 17V9a6 6 0 0 1 12 0v8ZM9 5l-1-2M15 5l1-2M12 4V2"/>', glas: '<path d="M5 4h14l-7 9ZM12 13v7M8 20h8M8 7h8"/>',
  gerade: '<path d="m4 8 11-4 5 12-11 4Z" stroke-dasharray="2.500 2.500"/><path d="M7 6h10v12H7Z"/>', lesen: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 9h8M12 9v7"/>', text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  groesser: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500M11 8v6M8 11h6"/>', kleiner: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500M8 11h6"/>',
  laden: '<path d="M4 9h16l-1.500-5h-13ZM5 9v11h14V9M9 20v-6h6v6"/>',
  wlan: '<path d="M2.500 9a14 14 0 0 1 19 0M5.700 12.600a9.300 9.300 0 0 1 12.600 0M8.900 16.100a4.600 4.600 0 0 1 6.200 0"/><path d="M12 19.500h.01" stroke-width="3"/>',
  wlanaus: '<path d="M2.500 9a14 14 0 0 1 4.700-2.900M11 5.200A14 14 0 0 1 21.500 9M5.700 12.600a9.300 9.300 0 0 1 4-2.200M15.500 10.900a9.300 9.300 0 0 1 2.800 1.700M8.900 16.100a4.600 4.600 0 0 1 6.200 0M4 3l16 17"/><path d="M12 19.500h.01" stroke-width="3"/>',
  /* dasselbe Zeichen wie die Sinn-Suche in Mein Rezeptbuch (Phosphor, MIT) */
  funken: '<g transform="scale(.09375)" fill="currentColor" stroke="none"><path d="M194.82,151.43l-55.09,20.3-20.3,55.09a7.92,7.92,0,0,1-14.86,0l-20.3-55.09-55.09-20.3a7.92,7.92,0,0,1,0-14.86l55.09-20.3,20.3-55.09a7.92,7.92,0,0,1,14.86,0l20.3,55.09,55.09,20.3A7.92,7.92,0,0,1,194.82,151.43Z" opacity="0.2"/><path d="M197.58,129.06,146,110l-19-51.62a15.92,15.92,0,0,0-29.88,0L78,110l-51.62,19a15.92,15.92,0,0,0,0,29.88L78,178l19,51.62a15.92,15.92,0,0,0,29.88,0L146,178l51.62-19a15.92,15.92,0,0,0,0-29.88ZM137,164.22a8,8,0,0,0-4.74,4.74L112,223.85,91.78,169A8,8,0,0,0,87,164.22L32.15,144,87,123.78A8,8,0,0,0,91.78,119L112,64.15,132.22,119a8,8,0,0,0,4.74,4.74L191.85,144ZM144,40a8,8,0,0,1,8-8h16V16a8,8,0,0,1,16,0V32h16a8,8,0,0,1,0,16H184V64a8,8,0,0,1-16,0V48H152A8,8,0,0,1,144,40ZM248,88a8,8,0,0,1-8,8h-8v8a8,8,0,0,1-16,0V96h-8a8,8,0,0,1,0-16h8V72a8,8,0,0,1,16,0v8h8A8,8,0,0,1,248,88Z"/></g>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.6-3.2l-.3-.4a1.5 1.5 0 0 1 1.2-2.4H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8Z M7 9h.1M10 6h.1M15 7h.1M17 11h.1"/>', karte: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15"/>', regler: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/>',
  brief: '<path d="M3 6h18v13H3ZM3 7l9 7 9-7"/>', neu: '<path d="M20 11a8 8 0 1 0-2.300 6.300M20 5v6h-6"/>', lupe: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', knoten: '<circle cx="12" cy="5" r="2.500"/><circle cx="5" cy="18" r="2.500"/><circle cx="19" cy="18" r="2.500"/><path d="M10.900 7.300 6.200 15.700M13.100 7.300l4.700 8.400M7.500 18h9"/>',
  /* Zahnrad, Diskette und Teilen: Feather (MIT), siehe THIRD_PARTY.md */
  rad: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  hakenweg: '<path d="m3 7 2.500 2.500L10 5M3 16l2.500 2.500L10 14M14 6h7M14.500 13.500l6 6M20.500 13.500l-6 6"/>',
  diskette: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>', teilen: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.600 13.500 6.800 4M15.400 6.500l-6.800 4"/>',
  blattweg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M9.500 12.500l5 5M14.500 12.500l-5 5"/>' };
Object.assign(P, {   /* Zettel ordnen, Markieren */
  schere: '<circle cx="6" cy="6" r="2.500"/><circle cx="6" cy="18" r="2.500"/><path d="M20 4 8.200 16.200M8.200 7.800 20 20"/>', einfuegen: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3.500h6V5M9 11h6M9 15h6"/>',
  kreis: '<circle cx="12" cy="12" r="8.500"/>', auge: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="3"/>',
  sortieren: '<path d="M7 5v14M4 16l3 3 3-3M13 6h8M13 11h6M13 16h4"/>', auswaehlen: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
  marker: '<path d="m9 14-3 3v2h4l2-2M9 14l3 3 8.500-8.500-3-3ZM14 9l3 3M3 22h18"/>', unter: '<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>', malen: '<path d="M4 17c3-9 6-11 7.500-9.500S8 15 10 16.500 15 11 17 12s0 5 3 5"/>',
  radierer: '<path d="m7 20-4-4L14 5l6 6-9 9ZM8.500 10.500l6 6M7 20h14"/>', kopie: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  rueck: '<path d="M8 5 4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3"/>', vor: '<path d="m16 5 4 4-4 4M20 9H10a6 6 0 0 0 0 12h3"/>', besen: '<path d="m14 10 6-7M10 8l7 5.500-2 3.500-9-6.500ZM6 10.500 3 20c4 1.500 8 1 10-1.500l2-1.500M8 20l2-3.500"/>' });
export const ic = (n) => { if (!P[n]) throw new Error('Zeichen fehlt: ' + n); return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`; };

/* ---------- Tage ---------- */
const zwei = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
export const plusTage = (n, d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const alsTag = (t) => new Date(t + 'T12:00');
export function tagText(t) { const d = alsTag(t), h = new Date(), n = Math.round((d - alsTag(iso(h))) / 864e5); return n === 0 ? 'heute' : n === 1 ? 'morgen' : n === -1 ? 'gestern' : d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short', ...(d.getFullYear() === h.getFullYear() ? {} : { year: 'numeric' }) }); }
export const wann = (x) => (x.tag ? tagText(x.tag) + (x.zeit ? `, ${x.zeit} Uhr` : '') : '');
export const neueId = () => crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

/* ---------- Meldung ---------- */
let uhr;
export function toast(t, wort, tun) {
  const o = $('#toast'); o.textContent = t; clearTimeout(uhr); o.classList.add('da');
  if (wort) { const b = document.createElement('button'); b.type = 'button'; b.textContent = wort; b.onclick = () => { o.classList.remove('da'); tun(); }; o.append(' ', b); }
  uhr = setTimeout(() => o.classList.remove('da'), wort ? 7000 : 4200);
}
/* ---------- Fenster ---------- */
let davor = null, beimZu = null;
export function fenster(titel, html, { zu: weg = null, fokus = true, klasse = '', knopf = '' } = {}) {
  if (!$('#fensterort').firstChild) davor = document.activeElement; const vorher = beimZu; beimZu = null; vorher?.(); beimZu = weg;
  $('#menueort').innerHTML = ''; $('#toast').classList.remove('da');
  $('#fensterort').innerHTML = `<div class="schleier ${klasse}"><div class="fenster" role="dialog" aria-modal="true" aria-label="${esc(titel)}"><div class="fkopf"><h2>${esc(titel)}</h2>${knopf}<button type="button" class="rund k" data-a="zu" aria-label="Schließen">${ic('zu')}</button></div>${html}</div></div>`;
  if (fokus) $('#fensterort :is(textarea,input:not([type=radio],[type=checkbox])),#fensterort .fenster button')?.focus({ preventScroll: true });
}
export const fensterOffen = () => !!$('#fensterort').firstChild || !!$('#menueort').firstChild;
export function zu() { const f = beimZu; beimZu = null; f?.(); if (!fensterOffen()) return; $('#fensterort').innerHTML = ''; $('#menueort').innerHTML = ''; davor?.isConnected && davor.focus({ preventScroll: true }); }
/** Ja oder Nein. */
export const frage = (titel, satz, ja, nein = 'Abbrechen', art = 'rot') => new Promise((gut) => { let w = false; fenster(titel, `<p>${esc(satz)}</p><div class="reihe"><button type="button" class="knopf ${art}" data-ja>${esc(ja)}</button><button type="button" class="knopf hell" data-a="zu">${esc(nein)}</button></div>`, { zu: () => gut(w) }); $('[data-ja]').onclick = () => { w = true; zu(); }; });
/** Nur ein Lauf auf einmal: ein zweiter Tipp, während der erste noch arbeitet, tut nichts. Für alles, was nach einem await etwas anlegt. */
export const einmal = (f) => { let laeuft = null; return (...a) => laeuft || (laeuft = (async () => { try { return await f(...a); } finally { laeuft = null; } })()); };
/** Die Oberfläche kurz drankommen lassen */
export const luftHolen = () => new Promise((g) => { const k = new MessageChannel(); k.port1.onmessage = () => { k.port1.close(); g(); }; k.port2.postMessage(0); });
/** Eine Datei ablegen: bei den Downloads, in der Android-App über den Speichern-Dialog. → 'geladen', 'gespeichert' oder '' (abgebrochen) */
export async function herunter(blob, name) { const ort = await amGeraet(blob, name); if (ort !== null) return ort && 'gespeichert'; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return 'geladen'; }
/** Teilen über das Gerät; geht das nicht, liegt die Datei bei den Downloads. */
export async function herausgeben(blob, name) {
  if (await ueberGeraet(blob, name)) return 'geteilt'; const d = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [d] })) { try { await navigator.share({ files: [d], title: name }); return 'geteilt'; } catch (f) { if (f.name === 'AbortError') return ''; } }
  return herunter(blob, name);
}

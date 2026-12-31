/* Tür zum Kalender des Geräts. Im Browser geht das nur über eine Kalenderdatei (.ics); in der Android-App unmittelbar (kalender-geraet.mjs). */
import { herausgeben, toast } from './basis.mjs';
import { icsDatei } from '../kern/ausgabe/ics.mjs';
export async function inKalender(liste) {
  if (!liste.length) return toast('Es steht nichts an.');
  const text = icsDatei(liste.map((n) => { const [a, ...r] = n.t.split('\n'); return { uid: `${n.id}@notizblock`, titel: a || n.art, beschreibung: r.join('\n'), tag: n.tag, zeit: n.zeit, vorher: n.art === 'Erinnerung' ? 0 : 30, dauer: n.art === 'Erinnerung' ? 15 : 60 }; }), { name: 'Notizblock' });
  const r = await herausgeben(new Blob([text], { type: 'text/calendar;charset=utf-8' }), 'Notizblock.ics'); if (r === 'geladen') toast('Die Kalenderdatei liegt bei den Downloads. Antippen legt die Einträge in deinen Kalender.');
}
/* ---------- Einlesen ---------- */
const entziffern = (s) => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
const zwei = (n) => String(n).padStart(2, '0'), tag = (d) => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
function zeit(wert, args) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(wert.trim()); if (!m) return null; const [, j, mo, t, h, mi, , z] = m; if (!h) return { tag: `${j}-${mo}-${t}`, zeit: '' };
  if (z) { const d = new Date(Date.UTC(+j, mo - 1, +t, +h, +mi)); return { tag: tag(d), zeit: `${zwei(d.getHours())}:${zwei(d.getMinutes())}` }; }
  const tz = /TZID="?([^";:]+)/i.exec(args || '')?.[1]; if (tz) { try { /* Ortszeit eines anderen Landes → Ortszeit hier */
    const soll = Date.UTC(+j, mo - 1, +t, +h, +mi), f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }), ist = (x) => { const p = Object.fromEntries(f.formatToParts(x).map((y) => [y.type, +y.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); };
    let x = soll - (ist(soll) - soll); x -= ist(x) - soll; const d = new Date(x); return { tag: tag(d), zeit: `${zwei(d.getHours())}:${zwei(d.getMinutes())}` }; } catch { /* unbekannte Zone: wie hier */ } }
  return { tag: `${j}-${mo}-${t}`, zeit: `${h}:${mi}` };
}
/** Text einer .ics → { termine: [{ uid, t, tag, zeit, bisTag }], serien } – `serien`: wiederkehrende, davon kommt nur der erste Tag herein. */
export function icsLesen(text) {
  const termine = []; let serien = 0, e = null, tief = 0;
  for (const z of text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    if (/^BEGIN:VEVENT$/i.test(z)) { e = {}; tief = 0; continue; } if (!e) continue; if (/^BEGIN:/i.test(z)) { tief++; continue; }
    if (/^END:VEVENT$/i.test(z)) { if (e.von && !/CANCELLED/i.test(e.status || '')) { if (e.rrule) serien++; let b = ''; if (e.bis && !e.von.zeit) { const [j, m, t] = e.bis.tag.split('-').map(Number); b = tag(new Date(j, m - 1, t - 1)); } else if (e.bis) b = e.bis.tag; termine.push({ uid: e.uid || '', t: [e.titel || 'Termin', e.ort, e.text].filter(Boolean).join('\n'), ...e.von, bisTag: b > e.von.tag ? b : '' }); } e = null; continue; }
    if (/^END:/i.test(z)) { tief--; continue; } if (tief) continue;
    const m = /^([A-Z-]+)((?:;[^:"]*(?:"[^"]*"[^:"]*)*)?):(.*)$/i.exec(z); if (!m) continue; const [, k, a, w] = m;
    switch (k.toUpperCase()) { case 'UID': e.uid = w; break; case 'SUMMARY': e.titel = entziffern(w); break; case 'DESCRIPTION': e.text = entziffern(w); break; case 'LOCATION': e.ort = entziffern(w); break; case 'STATUS': e.status = w; break; case 'RRULE': e.rrule = w; break; case 'DTSTART': e.von = zeit(w, a); break; case 'DTEND': e.bis = zeit(w, a); break; }
  }
  return { termine, serien };
}

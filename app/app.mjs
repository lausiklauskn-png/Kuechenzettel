/* Notizblock – der Rahmen: laden, zeichnen, Tippen und Ziehen verteilen. Die Werkzeuge stehen je in einer eigenen Datei und tragen sich in lage.mjs ein. */
import { $, $$, esc, ic, zu, toast, fensterOffen } from './basis.mjs';
import { Z, S, ANSICHT, TUN, FORMULAR, NACH, KACHELN, DEUTER, WERKZEUGE, buehne, merke, GEMERKT } from './lage.mjs';
import { oeffnen, lies, beiFremd } from './speicher.mjs';
import { da, zettel, notizDeuter, schreiben } from './notizen.mjs';
import './kalender.mjs';
import { einkaufDeuter, zeileZiehen } from './einkauf.mjs';
import './rezepte.mjs';
import './geld.mjs';
import { blattZiehen, aufraeumen } from './blatt.mjs';
import './bon.mjs';
import './rechner.mjs';
import { verarbeite, hoerAuf, sprechFenster } from './sprechen.mjs';
import './einstellungen.mjs';
import { anfangen as abgleichAnfangen } from './tresor.mjs';
import { kopf, leiste, laeuten } from './kopf.mjs';
import { umziehen } from './umzug.mjs';
import { alsPaket } from './geraet.mjs';
import { abgleichen as kalenderAbgleichen, amGeraet } from './kalender-geraet.mjs';

WERKZEUGE.sprechen = { zeichen: 'mikro', name: 'Sprechen', farben: ['#e08a3c', '#a3520f'] };
WERKZEUGE.tresor = { zeichen: 'schild', name: 'Tresor', farben: ['#3c5a8a', '#1d3557'], ton: ['#a9cff2', '#c9e2f7', '#dcedf5', '#0b3154', '#2f6ea8', '#e4eef7'] };
DEUTER.push(einkaufDeuter, notizDeuter);

ANSICHT.start = () => `<h1 class="titel">Was möchtest du festhalten?</h1><form class="suche" data-form="schnell">${ic('stift')}<input name="q" placeholder="Schreiben oder sprechen" aria-label="Festhalten" autocomplete="off" enterkeyhint="done"><button type="button" class="suchknopf" data-a="sprechen" aria-label="Sprechen">${ic('mikro')}</button><button class="knopf">Notieren</button></form>
 <div class="schrank"><div class="vier">${KACHELN.map((f) => f()).map((k) => `<button type="button" data-a="geh" data-ziel="${k.ziel}"><strong>${k.titel}</strong><small>${esc(k.unter)}</small><b>${esc(k.zahl)}</b></button>`).join('')}</div></div>
 <div class="abschnitt"><h2>Letzte Zettel</h2><div class="wand">${da().slice(0, 4).map(zettel).join('') || '<p class="leer">Noch leer. Schreib oben etwas hinein, zum Beispiel „Erinnere mich morgen um 9 Uhr, Jens anzurufen“.</p>'}</div></div>`;
FORMULAR.schnell = async (f) => { const t = f.q.value.trim(); if (!t) return schreiben(null); const a = await verarbeite(t); if (fensterOffen()) return; buehne.zeig(); if (a.trim()) toast(a); };

/* Springt ein Werkzeug selbst woandershin (ein Satz wird ein Zettel), gehört das auch in den Verlauf: sonst führt „Zurück“ nirgendwohin. */
buehne.zeig = () => { if (history.state && history.state.z !== S.ansicht) history.pushState({ z: S.ansicht }, ''); kopf(); const m = $('#main'); m.innerHTML = (ANSICHT[S.ansicht] || ANSICHT.start)(); for (const f of [NACH.bilder, NACH[S.ansicht]]) f?.(m); };
buehne.geh = (z) => { if (z === 'sprechen') { TUN.sprechen(); return; } zu(); hoerAuf(); $('#sgk').hidden = true; if (S.ansicht !== z) history.pushState({ z }, ''); S.ansicht = z; buehne.zeig(); scrollTo(0, 0); };
TUN.zu = zu; TUN.geh = (e) => buehne.geh(e.dataset.ziel);
addEventListener('popstate', (e) => { zu(); hoerAuf(); S.ansicht = ANSICHT[e.state?.z] ? e.state.z : 'start'; buehne.zeig(); });

/* ---------- Tippen ---------- */
let gezogen = false;
document.addEventListener('click', (ev) => { if (!gezogen) return; gezogen = false; ev.preventDefault(); ev.stopImmediatePropagation(); }, true);
document.addEventListener('click', (ev) => { if (ev.target.classList.contains('schleier') || ev.target.classList.contains('menuefl')) return zu(); const e = ev.target.closest('[data-a]'); if (e && TUN[e.dataset.a]) TUN[e.dataset.a](e, ev); });
document.addEventListener('submit', (ev) => { const f = FORMULAR[ev.target.dataset.form]; if (!f) return; ev.preventDefault(); f(ev.target); });
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { if (fensterOffen()) zu(); else $('#sgk').hidden = true; } if (ev.target.id === 'stext' && ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); TUN.sok(); } if (ev.target.id === 'ntext' && ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) TUN.nok();
  if (ev.key === 'Tab' && $('.fenster')) { const l = $$('.fenster :is(button,input,select,textarea,a[href],[contenteditable])').filter((x) => x.offsetParent && !x.disabled), a = l[0], z = l.at(-1); if (ev.shiftKey && document.activeElement === a) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); } } });

/* ---------- Ziehen: Leiste, Mikrofon, Seitengriff, Zeilen ---------- */
/** halten: am Finger erst nach einer halben Sekunde Halten (sonst ließe sich die Seite nicht mehr schieben). */
export const zugAb = (ev) => ({ bewege, ende, ab, halten = false }) => {
  const x0 = ev.clientX, y0 = ev.clientY; let an = false, reif = !halten; const uhr = halten && setTimeout(() => { reif = true; navigator.vibrate?.(15); }, 450);
  const still = (e) => { if (an || reif) e.preventDefault(); };
  const m = (e) => { if (e.pointerId !== ev.pointerId) return; const w = Math.hypot(e.clientX - x0, e.clientY - y0); if (!reif) { if (w > 9) weg(); return; } if (!an && w < 7) return; an = true; bewege(e.clientX - x0, e.clientY - y0, e); };
  const weg = () => { clearTimeout(uhr); removeEventListener('pointermove', m); removeEventListener('pointerup', h); removeEventListener('pointercancel', c); removeEventListener('touchmove', still); };
  const h = (e) => { if (e.pointerId !== ev.pointerId) return; weg(); if (an) { gezogen = true; setTimeout(() => { gezogen = false; }, 60); ende?.(e); } }, c = () => { weg(); if (an) (ab || ende)?.(); };
  addEventListener('pointermove', m); addEventListener('pointerup', h); addEventListener('pointercancel', c); addEventListener('touchmove', still, { passive: false });
};
export const ZIEHEN = [blattZiehen, zeileZiehen];
const mikStellen = () => { const k = $('#mikfrei'), o = Z.wahl.mikOrt; if (!o) return; Object.assign(k.style, { left: Math.max(4, Math.min(innerWidth - 62, o[0] * innerWidth)) + 'px', top: Math.max(4, Math.min(innerHeight - 62, o[1] * innerHeight)) + 'px', right: 'auto', bottom: 'auto' }); };
const griffStellen = () => { const s = $('#sg'), g = Z.wahl.griff; if (!g) return; s.style.top = Math.max(60, Math.min(innerHeight - 170, g.y * innerHeight)) + 'px'; s.classList.toggle('links', g.links); };
document.addEventListener('pointerdown', (ev) => {
  if (ev.button) return; const zug = zugAb(ev);
  const w = ev.target.closest('#werkleiste .werk'); if (w) { let x = 0; return zug({ bewege: (dx, dy, e) => { w.classList.add('zieht'); w.style.translate = dx + 'px 0'; x = e.clientX; }, ab: kopf, ende: () => { const o = $$('#werkleiste .werk').filter((y) => y.dataset.ziel !== w.dataset.ziel), i = o.findIndex((y) => { const r = y.getBoundingClientRect(); return x < r.left + r.width / 2; }), a = w.dataset.ziel, l = leiste().filter((y) => y !== a); l.splice(i < 0 ? l.length : i, 0, a); Z.wahl.leiste = l; Z.wahl.gezeigt = Object.fromEntries(Object.keys(WERKZEUGE).map((k) => [k, 1])); merke('wahl'); kopf(); } }); }
  const m = ev.target.closest('#mikfrei'); if (m) { const r = m.getBoundingClientRect(); return zug({ bewege: (dx, dy) => { Z.wahl.mikOrt = [(r.left + dx) / innerWidth, (r.top + dy) / innerHeight]; mikStellen(); }, ende: () => merke('wahl') }); }
  if (ev.target.closest('#griff')) return zug({ bewege: (dx, dy, e) => { Z.wahl.griff = { y: (e.clientY - 38) / innerHeight, links: e.clientX < innerWidth / 2 }; griffStellen(); }, ende: () => merke('wahl') });
  for (const f of ZIEHEN) if (f(ev, zug)) return;
});
addEventListener('resize', () => { mikStellen(); griffStellen(); });
TUN.griff = () => { $('#sgk').hidden = !$('#sgk').hidden; };

/* ---------- Start ---------- */
const BEREICHE = Object.keys(Z);
export async function bereichLesen(b) { const w = await lies('stand', b); if (w === undefined) return; Z[b] = b === 'wahl' ? { ...Z.wahl, ...w } : w; }
const dauerhaft = await oeffnen(); for (const b of BEREICHE) await bereichLesen(b);
const umgezogen = await umziehen(); buehne.zeig(); mikStellen(); griffStellen(); history.replaceState({ z: S.ansicht }, '');
beiFremd(async (b) => { if (!(b in Z)) return; await bereichLesen(b); if (!fensterOffen() && !$('#main :is(input,textarea,[contenteditable]):focus')) buehne.zeig(); });
if (!dauerhaft) toast('Dieser Browser speichert hier nichts. Was du schreibst, ist nach dem Schließen weg.'); else if (umgezogen) toast(`${umgezogen} Zettel aus dem Küchenzettel liegen jetzt bei den Notizen.`);
setTimeout(() => aufraeumen().catch((f) => console.warn(f)), 4000); navigator.storage?.persist?.().catch(() => {});
abgleichAnfangen().catch((f) => console.warn(f)); laeuten(toast); setInterval(() => laeuten(toast), 20000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { laeuten(toast); if (!fensterOffen()) kopf(); } });
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !alsPaket()) {
  const lief = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('./sw.js').catch((f) => console.warn(f));
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (lief) toast('Eine neue Fassung ist da.', 'Jetzt laden', () => location.reload()); });
}
document.documentElement.classList.toggle('paket', alsPaket());
if (amGeraet()) { let uhr; const bald = (ms) => { clearTimeout(uhr); uhr = setTimeout(async () => { if (await kalenderAbgleichen() && !fensterOffen()) buehne.zeig(); }, ms); }; GEMERKT.push((b) => { if (b === 'notizen') bald(1500); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) bald(300); }); bald(1200); }
/* Zurück-Taste der Android-App (MainActivity fragt hier): true = erledigt, false = die App geht in den Hintergrund */
window.__nbZurueck = () => { if (fensterOffen()) { zu(); return true; } if (S.ansicht === 'start') return false; history.back(); return true; };
window.__nb = { Z, S, buehne, verarbeite, sprechFenster };

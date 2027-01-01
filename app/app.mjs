/* Notizblock – der Rahmen: laden, zeichnen, Tippen und Ziehen verteilen. Die Werkzeuge stehen je in einer eigenen Datei und tragen sich in lage.mjs ein. */
import { $, $$, esc, ic, zu, toast, fensterOffen, einmal } from './basis.mjs';
import { Z, S, ANSICHT, TUN, FORMULAR, NACH, VERLASSEN, KACHELN, DEUTER, WERKZEUGE, buehne, merke, GEMERKT } from './lage.mjs';
import { oeffnen, lies, beiFremd } from './speicher.mjs';
import { eigene, zettel, notizDeuter, schreiben, entwurf } from './notizen.mjs';
import './kalender.mjs';
import { formularZurueck } from './kalender-liste.mjs';
import { einkaufDeuter } from './einkauf.mjs';
import { einkaufZiehen } from './einkauf-ziehen.mjs';
import './rezepte.mjs';
import './geld.mjs';
import { blattZiehen, aufraeumen } from './blatt.mjs';
import './bon.mjs';
import './rechner.mjs';
import { verarbeite, hoerAuf, sprechFenster } from './sprechen.mjs';
import { leisteZiehen, mikZiehen } from './einstellungen.mjs';
import { zugAb, geordnet, ordnungZiehen } from './ziehen.mjs';
import { internetAn, uebernehmen, zurueckgekommen, felderZurueck } from './internet.mjs';
import { befehlDeuter } from './befehle.mjs';
import { suchDeuter, vorbereiten, suchFeld, frageWeg } from './suche.mjs';
import { anfangen as abgleichAnfangen } from './tresor.mjs';
import './groesse.mjs';
import { randZiehen, randNeu, randZu } from './seitenleiste.mjs';
import { kopf, laeuten, kameraPassen } from './kopf.mjs';
import { updateStarten, vorratNeu } from './update.mjs';
import { schwebenAn } from './schweben.mjs';
import './knoten-datei.mjs';
import './rechts.mjs';
import './tipps.mjs';
import { eingangAn } from './eingang.mjs';
import { videoNeu, videoZu } from './video.mjs';
import { fertig as markierenFertig } from './markieren.mjs';
import { wahlFertig, rahmenZiehen } from './notizen-ordnen.mjs';
import { alsPaket } from './geraet.mjs';
import { abgleichen as kalenderAbgleichen, amGeraet, LAGE as KALLAGE } from './kalender-geraet.mjs';

WERKZEUGE.sprechen = { zeichen: 'mikro', name: 'Sprechen', farben: ['#2bb3a8', '#0b3154'] };
WERKZEUGE.tresor = { zeichen: 'schild', name: 'Tresor', farben: ['#3c5a8a', '#1d3557'], ton: ['#a9cff2', '#c9e2f7', '#dcedf5', '#0b3154', '#2f6ea8', '#e4eef7'] };
DEUTER.unshift(suchDeuter, befehlDeuter); DEUTER.push(einkaufDeuter, notizDeuter);

/* Ein Feld für beides: was man schreibt oder spricht, wird gesucht, während man tippt, und mit „Notieren“ festgehalten. */
ANSICHT.start = () => `<h1 class="titel">Was möchtest du festhalten?</h1>${suchFeld()}<div id="startrest" ${S.frage ? 'hidden' : ''}>
 <div class="schrank"><div class="vier" data-ordnung="start">${geordnet('start', KACHELN.map((f) => f()), (k) => k.ziel).map((k) => `<button type="button" data-o="${k.ziel}" data-a="geh" data-ziel="${k.ziel}"><strong>${k.titel}</strong><small>${esc(k.unter)}</small><b>${esc(k.zahl)}</b></button>`).join('')}</div></div>
 <div class="abschnitt"><h2>Letzte Zettel</h2><div class="wand" data-ordnung="notizen">${eigene().slice(0, 4).map(zettel).join('') || '<p class="leer">Noch leer. Schreib oben etwas hinein, zum Beispiel „Erinnere mich morgen um 9 Uhr, Jens anzurufen“.</p>'}</div></div></div>`;
FORMULAR.schnell = einmal(async (f) => { hoerAuf(); const t = f.q.value.trim(); if (!t) return schreiben(null); frageWeg(); f.q.value = ''; const a = await verarbeite(t, ''); if (fensterOffen()) return; buehne.zeig(); if (a.trim()) toast(a); });

/* Springt ein Werkzeug selbst woandershin (ein Satz wird ein Zettel), gehört das auch in den Verlauf: sonst führt „Zurück“ nirgendwohin. */
let zuletzt = ''; buehne.zeig = () => { if (zuletzt !== S.ansicht) { const f = VERLASSEN[zuletzt]; zuletzt = S.ansicht; f?.(); } if (history.state && history.state.z !== S.ansicht) history.pushState({ z: S.ansicht }, ''); kopf(); const m = $('#main'); m.innerHTML = (ANSICHT[S.ansicht] || ANSICHT.start)(); for (const f of [NACH.bilder, NACH[S.ansicht]]) f?.(m); buehne.mik?.(); videoNeu(); };
buehne.geh = (z) => { if (z === 'sprechen') { zu(); TUN.festhalten(); return; } zu(); hoerAuf(); randNeu(); if (S.ansicht !== z) history.pushState({ z }, ''); S.ansicht = z; S.kvoll = false; buehne.zeig(); scrollTo(0, 0); };
TUN.zu = zu; TUN.geh = (e) => { if (e.dataset.ziel === 'start') frageWeg(); buehne.geh(e.dataset.ziel); };
addEventListener('popstate', (e) => { zu(); hoerAuf(); randNeu(); S.kvoll = false; S.ansicht = ANSICHT[e.state?.z] ? e.state.z : 'start'; buehne.zeig(); });

/* ---------- Tippen ---------- */
document.addEventListener('click', (ev) => { if (ev.target.classList.contains('schleier') || ev.target.classList.contains('menuefl')) return zu(); const e = ev.target.closest('[data-a]'); if (e && TUN[e.dataset.a]) TUN[e.dataset.a](e, ev); });
document.addEventListener('submit', (ev) => { const f = FORMULAR[ev.target.dataset.form]; if (!f) return; ev.preventDefault(); f(ev.target); });
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { if (fensterOffen()) zu(); else if (!videoZu() && !randZu() && !markierenFertig()) wahlFertig(); } if (ev.target.id === 'stext' && ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); TUN.sok(); } if (ev.target.id === 'ntext' && ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) TUN.nok();
  if (ev.key === 'Tab' && $('.fenster')) { const l = $$('.fenster :is(button,input,select,textarea,a[href],[contenteditable])').filter((x) => x.offsetParent && !x.disabled), a = l[0], z = l.at(-1); if (ev.shiftKey && document.activeElement === a) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); } } });

/* ---------- Ziehen: Leiste, Mikrofon, Seitengriff, Zeilen ---------- */
const ZIEHEN = [mikZiehen, randZiehen, blattZiehen, leisteZiehen, einkaufZiehen, ordnungZiehen, rahmenZiehen];
/** Stellt das freie Mikrofon an seinen Ort. Es weicht der Werkzeugleiste aus und auf dem Notizblatt den Griffen des gewählten Stücks. */
const mikStellen = () => {
  const k = $('#mikfrei'), o = Z.wahl.mikOrt, setz = (x, y) => Object.assign(k.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' }); if (k.hidden) return; k.style.cssText = ''; if (o) setz(Math.max(4, Math.min(innerWidth - 62, o[0] * innerWidth)), Math.max(4, Math.min(innerHeight - 62, o[1] * innerHeight)));
  const g = [$('#sg'), ...(S.ansicht === 'blatt' && S.stueck ? $$('#papier .st.an > button') : [])].map((e) => e.getBoundingClientRect()).filter((r) => r.width); if (!g.length) return; const r = k.getBoundingClientRect(), frei = ([x, y]) => x >= 4 && y >= 4 && x <= innerWidth - 62 && y <= innerHeight - 62 && g.every((q) => q.right < x - 6 || q.left > x + 64 || q.bottom < y - 6 || q.top > y + 64); if (frei([r.left, r.top])) return;
  const l = innerWidth - 66, s = $('#sg').getBoundingClientRect(), neben = s.left > innerWidth / 2 ? s.left - 66 : s.right + 8, ort = [[neben, r.top], [neben, r.top - 80], [r.left, r.top - 70], [r.left, r.top - 140], [r.left, r.top + 70], [r.left, r.top + 140], [8, r.top], [l, r.top], [8, r.top - 140], [l, r.top - 140]].find(frei); if (ort) setz(...ort);
}; buehne.mik = mikStellen; document.addEventListener('scroll', () => { if (S.ansicht === 'blatt') mikStellen(); }, { capture: true, passive: true });
document.addEventListener('pointerdown', (ev) => {
  if (ev.button) return; const zug = zugAb(ev);
  for (const f of ZIEHEN) if (f(ev, zug)) return;
});
addEventListener('resize', () => { mikStellen(); });
/* Die Seitenleiste beginnt genau unter der Kopfleiste. Deren Höhe hängt an der Schriftgröße des Geräts und am Update-Fähnchen, darum gemessen und nicht fest. */
const kopfMass = new ResizeObserver(() => { kameraPassen(); document.documentElement.style.setProperty('--kopfh', $('#kopf').getBoundingClientRect().height + 'px'); buehne.rand?.(); }); kopfMass.observe($('#kopf')); kopfMass.observe($('#werkleiste')); for (const k of ['#fassung', '#update-fahne']) kopfMass.observe($(k));

/* ---------- Start ---------- */
const BEREICHE = Object.keys(Z);
export async function bereichLesen(b) { const w = await lies('stand', b); if (w === undefined) return; Z[b] = b === 'wahl' ? { ...Z.wahl, ...w } : w; }
const dauerhaft = await oeffnen(); for (const b of BEREICHE) await bereichLesen(b);
const her = await uebernehmen() ? {} : zurueckgekommen(); if (ANSICHT[her.z]) S.ansicht = her.z; buehne.zeig(); if (her.frage) { S.frage = her.frage; buehne.zeig(); } felderZurueck(her.felder); if (her.kform) { formularZurueck(her.kform); buehne.zeig(); } if (her.entwurf) entwurf(her.entwurf); mikStellen(); history.replaceState({ z: S.ansicht }, '');
beiFremd(async (b) => { if (!(b in Z)) return; await bereichLesen(b); if (!fensterOffen() && !$('#main :is(input,textarea,[contenteditable]):focus')) buehne.zeig(); });
if (!dauerhaft) toast('Dieser Browser speichert hier nichts. Was du schreibst, ist nach dem Schließen weg.');
setTimeout(vorbereiten, 5000); setTimeout(() => aufraeumen().catch((f) => console.warn(f)), 4000); navigator.storage?.persist?.().catch(() => {});
abgleichAnfangen().catch((f) => console.warn(f)); laeuten(toast); setInterval(() => laeuten(toast), 20000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { laeuten(toast); if (!fensterOffen()) kopf(); } });
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !alsPaket()) {
  const lief = !!navigator.serviceWorker.controller; if (internetAn() || !lief) navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch((f) => console.warn(f));
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (lief) vorratNeu(); });
}
document.documentElement.classList.toggle('paket', alsPaket()); schwebenAn(); updateStarten(); eingangAn();
/* Der Kalender des Geräts, im Takt der Familienakte: beim Start, beim Zurückkommen (höchstens jede Minute), nach jeder eigenen Änderung und sonst alle 15 Minuten. Neu gezeichnet wird nur, wenn niemand gerade schreibt oder zieht. */
if (amGeraet()) { let uhr, zuletzt = 0; const bald = (ms) => { clearTimeout(uhr); uhr = setTimeout(async () => { zuletzt = Date.now(); if (await kalenderAbgleichen() && !fensterOffen() && !document.querySelector('.zieht') && !$('#main :is(input,textarea,select,[contenteditable]):focus,#main .kform')) buehne.zeig(); if (KALLAGE.bald) bald(60000); }, ms); }; GEMERKT.push((b) => { if (b === 'notizen') bald(1500); }); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - zuletzt > 60000) bald(300); }); setInterval(() => { if (!document.hidden && Date.now() - zuletzt > 15 * 60000) bald(0); }, 60000); bald(1200); }
/* Zurück-Taste der Android-App (MainActivity fragt hier): true = erledigt, false = die App geht in den Hintergrund */
window.__nbZurueck = () => { if (fensterOffen()) { zu(); return true; } if (videoZu()) return true; if (S.kvoll) { TUN.kalvoll(); return true; } if (randZu() || markierenFertig() || wahlFertig()) return true; if (S.ansicht === 'start') return false; history.back(); return true; };
window.__nb = { Z, S, buehne, verarbeite, sprechFenster };

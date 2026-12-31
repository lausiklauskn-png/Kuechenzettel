/* „A··A“ wie in der Privaten Akte: ein Schieberegler mit Prozentzahl und „Zurück auf 100 %“, einmal für die ganze App (85 bis 150 %), einmal für die Ansicht des Notizblatts (50 bis 200 %).
 * Wie die App wächst, steht in assets/tor.js: es gilt, bevor etwas gezeichnet ist, und kommt zur Systemschrift des Geräts dazu. */
import { $, zu, ic } from './basis.mjs';
import { Z, S, TUN, buehne, merke } from './lage.mjs';
import { ZEILEN } from './einstellungen.mjs';
const runden = (v, von, bis, sprung) => Math.max(von, Math.min(bis, Math.round(v / sprung) * sprung));
/** Der Regler geht unter dem Knopf auf. setz(prozent) wirkt sofort. */
/** spaet: erst beim Loslassen anwenden, sonst liefe der Regler unter dem Finger weg, während alles wächst */
function regler({ name, von, bis, wert, setz, bei, spaet = false }) {
  zu(); $('#menueort').innerHTML = `<div class="menuefl"><div role="dialog" aria-label="${name}" class="regler"><div class="fkopf"><h2>${name}</h2><button type="button" class="rund k" data-a="zu" aria-label="Schließen">${ic('zu')}</button></div><div class="reglerzeile"><small aria-hidden="true">A</small><input type="range" min="${von}" max="${bis}" step="5" aria-label="${name}"><b aria-hidden="true">A</b><output></output></div><button type="button" class="knopf hell" data-hundert>Zurück auf 100 %</button></div></div>`;
  const k = $('.regler'), r = $('input', k), h = $('[data-hundert]', k), zeig = (p = wert()) => { r.value = p; r.setAttribute('aria-valuetext', p + ' %'); $('output', k).textContent = p + ' %'; h.disabled = p === 100; stell(); };
  const stell = () => { const b = bei?.isConnected && bei.getBoundingClientRect(); if (!b?.width) return; const w = k.offsetWidth, oben = b.bottom + 6; k.style.right = 'auto'; k.style.left = Math.max(8, Math.min(innerWidth - w - 8, b.right - w)) + 'px'; k.style.top = Math.min(oben, Math.max(8, innerHeight - k.offsetHeight - 8)) + 'px'; };
  r.addEventListener('input', () => { if (!spaet) setz(+r.value); zeig(spaet ? +r.value : undefined); }); if (spaet) r.addEventListener('change', () => { setz(+r.value); zeig(); setTimeout(stell, 120); }); h.addEventListener('click', () => { setz(100); zeig(); }); zeig(); r.focus({ preventScroll: true });
}

/* ---------- Größe der App, je Gerät gemerkt ---------- */
export const schrift = () => { let v = 100; try { v = +localStorage.getItem('nb_schrift') || 100; } catch { /* nur für diese Sitzung */ } return runden(v, 85, 150, 5); };
function schriftSetzen(v) { const p = runden(v, 85, 150, 5); try { if (p === 100) localStorage.removeItem('nb_schrift'); else localStorage.setItem('nb_schrift', p); } catch { /* nur für diese Sitzung */ } window.__nbSchrift(); }
TUN.schrift = (e) => { const kopf = $('#schriftknopf'); regler({ name: 'Größe der App', spaet: document.documentElement.dataset.groesse !== 'schrift', von: 85, bis: 150, wert: schrift, setz: schriftSetzen, bei: kopf?.offsetWidth ? kopf : $('#mehrknopf') }); if (e?.closest?.('.eli')) $('.regler [data-a=zu]').addEventListener('click', () => setTimeout(() => buehne.zeig())); };
ZEILEN.push(() => ({ k: 'schrift', z: 'text', t: 'Größe der App', a: 'schrift', st: schrift() + ' %' }));

/* ---------- Ansicht des Notizblatts: 100 % = passt in die Breite. Umbruch, Speichern und Drucken hängen nicht daran. ---------- */
export const ansicht = () => runden((Z.wahl.blattAnsicht || 1) * 100, 50, 200, 5);
const stellen = (f) => { const t = $('.tischplatte'); if (!t) return; t.style.setProperty('--bz', f); t.classList.toggle('gross', f > 1); buehne.mik?.(); };
function ansichtSetzen(p, merken = true) { Z.wahl.blattAnsicht = p / 100; stellen(Z.wahl.blattAnsicht); if (merken) merke('wahl'); }
TUN.blansicht = (e) => regler({ name: 'Ansicht des Blatts', von: 50, bis: 200, wert: ansicht, setz: ansichtSetzen, bei: e });
/** Zwei Finger auf dem Blatt: es wächst um die Stelle zwischen ihnen. Beim Markieren gehört ein Finger dem Strich; dann rollen zwei Finger auch (ort: die Stelle bleibt unter ihnen). */
let kneif = null; const abstand = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
document.addEventListener('touchstart', (e) => { if (S.ansicht !== 'blatt' || e.touches.length !== 2 || !e.target.closest?.('.tischplatte')) return; dispatchEvent(new PointerEvent('pointercancel')); kneif = { d: abstand(e.touches), f: Z.wahl.blattAnsicht || 1 }; if (S.mk) { const r = $('#papier').getBoundingClientRect(), t = e.touches; kneif.ort = [((t[0].clientX + t[1].clientX) / 2 - r.left) / r.width, ((t[0].clientY + t[1].clientY) / 2 - r.top) / r.height]; } }, { passive: true, capture: true });
document.addEventListener('touchmove', (e) => {
  if (!kneif || e.touches.length !== 2) return; e.preventDefault(); const t = $('.tischplatte'), p = $('#papier'); if (!t || !p) return; const x = (e.touches[0].clientX + e.touches[1].clientX) / 2, y = (e.touches[0].clientY + e.touches[1].clientY) / 2, r = p.getBoundingClientRect(), [u, v] = kneif.ort || [(x - r.left) / r.width, (y - r.top) / r.height];
  ansichtSetzen(Math.max(50, Math.min(200, kneif.f * abstand(e.touches) / Math.max(1, kneif.d) * 100)), false); const n = p.getBoundingClientRect(); t.scrollLeft += n.left + u * n.width - x; const dy = n.top + v * n.height - y, vor = t.scrollTop; t.scrollTop += dy; if (t.scrollTop - vor !== dy) scrollBy(0, dy - (t.scrollTop - vor));
}, { passive: false, capture: true });
for (const art of ['touchend', 'touchcancel']) document.addEventListener(art, (e) => { if (kneif && e.touches.length < 2) { kneif = null; ansichtSetzen(ansicht()); } }, true);

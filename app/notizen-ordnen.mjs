/* Zettel sortieren und mehrere auf einmal löschen (Klaus 31.12.2026: „nur kleine Sortierfunktion“, „alle Notizen löschen oder anklicken“). Beides steht in der Leiste am Rand.
 * Z.wahl.nsort: '' = von Hand (Neues oben, Verschobenes bleibt, wo es liegt), 'datum' = das Neueste oben, 'abc' = A bis Z. S.nwahl: die ausgewählten Zettel, solange ausgewählt wird. */
import { $, $$, ic, zu, toast } from './basis.mjs';
import { Z, S, TUN, VERLASSEN, buehne, merke } from './lage.mjs';
import { gezeigt, titel, wegwerfen } from './notizen.mjs';
const ARTEN = [['', 'Von Hand'], ['datum', 'Datum'], ['abc', 'A–Z']];
TUN.nsort = (e) => {
  zu(); $('#menueort').innerHTML = `<div class="menuefl"><div role="dialog" aria-label="Sortieren" class="nsort">${ARTEN.map(([k, t]) => `<button type="button" data-a="nsortiert" data-k="${k}" aria-pressed="${(Z.wahl.nsort || '') === k}">${t}${ic('haken')}</button>`).join('')}</div></div>`;
  const m = $('.nsort'), b = e?.getBoundingClientRect?.(); if (!b?.width) return; const links = b.left + b.width / 2 < innerWidth / 2; Object.assign(m.style, { right: 'auto', left: Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, links ? b.right + 10 : b.left - m.offsetWidth - 10)) + 'px', top: Math.max(8, Math.min(innerHeight - m.offsetHeight - 8, b.top)) + 'px' }); $('[aria-pressed=true]', m).focus({ preventScroll: true });
};
TUN.nsortiert = (e) => { Z.wahl.nsort = e.dataset.k; merke('wahl'); zu(); buehne.zeig(); };

/* ---------- Auswählen ---------- */
const fertig = () => { S.nwahl = null; buehne.zeig(); };
/** Escape und Zurück: → true, wenn etwas zuging */
export const wahlFertig = () => { if (!S.nwahl) return false; fertig(); return true; };
TUN.nwahl = () => { S.nwahl = new Set(); buehne.zeig(); }; TUN.nwahlfertig = fertig;
/** Ein Tipp auf einen Zettel, solange ausgewählt wird */
TUN.nwahlzettel = (e) => { const k = e.dataset.id, an = !S.nwahl.has(k); S.nwahl[an ? 'add' : 'delete'](k); e.setAttribute('aria-pressed', an); buehne.rand?.(); };
TUN.nwahlalle = () => { const l = gezeigt(), alle = l.every((n) => S.nwahl.has(n.id)); S.nwahl = new Set(alle ? [] : l.map((n) => n.id)); buehne.zeig(); };
TUN.nwahlweg = () => { const l = Z.notizen.filter((n) => !n.weg && S.nwahl.has(n.id)); if (!l.length) return toast('Tipp zuerst die Zettel an, die weg sollen.'); S.nwahl = null; wegwerfen(...l); };
VERLASSEN.notizen = () => { S.nwahl = null; };
/* Entf löscht die Auswahl, egal wo der Fokus steht */
document.addEventListener('keydown', (e) => { if (e.key !== 'Delete' || !S.nwahl?.size || S.ansicht !== 'notizen' || $('.fenster') || e.target.matches?.('input,textarea')) return; e.preventDefault(); e.stopImmediatePropagation(); TUN.nwahlweg(); }, true);
/** Rahmen aufziehen wie bei Bildern (Klaus 31.12.2026): neben den Zetteln anfangen; was der Rahmen berührt, ist ausgewählt und kommt zu dem dazu, was es schon war. Am Finger nach kurzem Halten. */
export function rahmenZiehen(ev, zug) {
  if (S.ansicht !== 'notizen' || ev.target.closest('#kopf,#nav,#sg,#mikfrei,#toast,.fenster,.schleier,.menuefl,.fpv-fenster,.zettel,button,input,textarea,select,a,label')) return false; const x0 = ev.clientX + scrollX, y0 = ev.clientY + scrollY, war = new Set(S.nwahl || []); let f = null, x = ev.clientX, y = ev.clientY, lauf = 0, drin = new Set();
  const stellen = () => { const a = x0 - scrollX, b = y0 - scrollY, r = { left: Math.min(a, x), top: Math.min(b, y), right: Math.max(a, x), bottom: Math.max(b, y) }; Object.assign(f.style, { left: r.left + 'px', top: r.top + 'px', width: r.right - r.left + 'px', height: r.bottom - r.top + 'px' }); drin = new Set(); for (const z of $$('.wand .zettel')) { const q = z.getBoundingClientRect(), an = q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; if (an) drin.add(z.dataset.id); z.classList.toggle('gerahmt', an); } };
  const mitlaufen = () => { const oben = $('#kopf').getBoundingClientRect().bottom, d = y < oben + 30 ? -10 : y > innerHeight - 40 ? 10 : 0; if (d) { const v = scrollY; scrollBy(0, d); if (scrollY !== v) stellen(); } lauf = requestAnimationFrame(mitlaufen); }, weg = () => { cancelAnimationFrame(lauf); f?.remove(); $$('.gerahmt').forEach((z) => z.classList.remove('gerahmt')); };
  zug({ halten: ev.pointerType !== 'mouse', greif() { f = document.createElement('div'); f.className = 'auswahlrahmen'; document.body.append(f); lauf = requestAnimationFrame(mitlaufen); }, bewege: (dx, dy, e) => { x = e.clientX; y = e.clientY; stellen(); }, ab: weg, ende() { weg(); if (!drin.size) return; S.nwahl = new Set([...war, ...drin]); buehne.zeig(); } }); return true;
}
/* Sonst markierte der Zug die Schrift der Seite */
document.addEventListener('selectstart', (e) => { const t = e.target.nodeType === 3 ? e.target.parentElement : e.target; if (S.ansicht === 'notizen' && !t?.closest?.('input,textarea,.fenster')) e.preventDefault(); });
/** Die Knöpfe in der Leiste am Rand: `sonst` sind die üblichen; wird ausgewählt, stehen nur die dafür da. */
export const leiste = (sonst) => {
  if (S.nwahl) { const l = gezeigt(), alle = l.length > 0 && l.every((n) => S.nwahl.has(n.id)); return [[{ a: 'nwahlfertig', i: 'haken', t: 'Fertig' }], [{ a: 'nwahlalle', i: 'hakenweg', t: alle ? 'Keinen auswählen' : 'Alle auswählen', an: alle }, { a: 'nwahlweg', i: 'muell', t: S.nwahl.size ? `${S.nwahl.size} löschen` : 'Löschen', rot: true, aus: !S.nwahl.size }]]; }
  return [...sonst, [{ a: 'nsort', i: 'sortieren', t: 'Sortieren' }, { a: 'nwahl', i: 'auswaehlen', t: 'Auswählen' }]];
};
/** A bis Z nach dem, was oben auf dem Zettel steht; Datum: wann er geschrieben ist */
export const sortiert = (l) => (Z.wahl.nsort === 'datum' ? [...l].sort((a, b) => b.neu - a.neu) : Z.wahl.nsort === 'abc' ? [...l].sort((a, b) => titel(a).localeCompare(titel(b), 'de', { numeric: true, sensitivity: 'base' })) : l);

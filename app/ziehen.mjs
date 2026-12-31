/* Ziehen und Ablegen, überall gleich (wie auf dem Einkaufszettel in Mein Rezeptbuch): mit der Maus sofort, mit dem Finger nach kurzem Halten; ein Strich zeigt, wohin es fällt.
 * Was sich ordnen lässt, trägt data-o="Kennung" in einem Kasten mit data-ordnung="Name". Ab Werk steht die Reihenfolge in Z.wahl.ordnung; wer sie anders ablegt, trägt sich in ABLEGEN ein. */
import { $$ } from './basis.mjs';
import { Z, buehne, merke } from './lage.mjs';
export const HALTEN = 350;
let gezogen = false;
document.addEventListener('click', (ev) => { if (!gezogen) return; gezogen = false; ev.preventDefault(); ev.stopImmediatePropagation(); }, true);
/** greif: es geht los · bewege(dx, dy, ereignis) · ende(ereignis) · ab: abgebrochen · halten: am Finger erst nach kurzem Halten (sonst ließe sich die Seite nicht mehr schieben) */
export const zugAb = (ev) => ({ greif, bewege, ende, ab, halten = false }) => {
  const x0 = ev.clientX, y0 = ev.clientY; let an = false, letzt = ev; const los = () => { an = true; greif?.(); };
  const uhr = halten && setTimeout(() => { navigator.vibrate?.(15); los(); }, HALTEN);
  const still = (e) => { if (an || !halten) e.preventDefault(); }, menue = (e) => e.preventDefault();
  const m = (e) => { if (e.pointerId !== ev.pointerId) return; letzt = e; const w = Math.hypot(e.clientX - x0, e.clientY - y0); if (!an) { if (halten) { if (w > 9) weg(); return; } if (w < 7) return; los(); } bewege(e.clientX - x0, e.clientY - y0, e); };
  const weg = () => { clearTimeout(uhr); removeEventListener('pointermove', m); removeEventListener('pointerup', h); removeEventListener('pointercancel', c); removeEventListener('touchmove', still); removeEventListener('contextmenu', menue); };
  const h = (e) => { if (e.pointerId !== ev.pointerId) return; weg(); if (an) { gezogen = true; setTimeout(() => { gezogen = false; }, 60); ende?.(e); } }, c = () => { weg(); if (an) (ab || ende)?.(letzt); };
  addEventListener('pointermove', m); addEventListener('pointerup', h); addEventListener('pointercancel', c); addEventListener('touchmove', still, { passive: false }); if (ev.pointerType !== 'mouse') addEventListener('contextmenu', menue);
};
/* Bilder und Verweise zieht der Browser sonst selbst davon. */
document.addEventListener('dragstart', (e) => { if (e.target.closest?.('[data-o],[data-zeile],[data-werk],.egr h4,.lkopf')) e.preventDefault(); });

/** Das Stück unter dem Finger, und der Rand, an dem die Seite mitläuft. */
export function geist(el, ev, neu) {
  const r = el.getBoundingClientRect(), g = el.cloneNode(true), dx = ev.clientX - r.left, dy = ev.clientY - r.top; let x = ev.clientX, y = ev.clientY, lauf = 0; g.classList.add('geistzug'); for (const n of ['data-o', 'data-zeile', 'id']) g.removeAttribute(n); g.style.width = r.width + 'px'; g.style.height = r.height + 'px'; document.body.append(g); el.classList.add('zieht');
  const stellen = () => { g.style.left = x - dx + 'px'; g.style.top = y - dy + 'px'; }, zone = 64, kopf = document.querySelector('#kopf'), schieben = () => { const oben = kopf ? Math.max(0, kopf.getBoundingClientRect().bottom) : 0, d = y < oben + zone ? -Math.min(24, (oben + zone - y) / 3) : y > innerHeight - zone ? Math.min(24, (y - innerHeight + zone) / 3) : 0, vor = scrollY; if (d) { scrollBy(0, d); if (scrollY !== vor) neu?.(x, y); } lauf = requestAnimationFrame(schieben); };
  stellen(); lauf = requestAnimationFrame(schieben);
  return { mit(e) { x = e.clientX; y = e.clientY; stellen(); neu?.(x, y); }, weg() { cancelAnimationFrame(lauf); g.remove(); el.classList.remove('zieht'); marken(); } };
}
const MARKEN = ['ziel-vor', 'ziel-nach', 'ziel-quer', 'ziel-in'];
export const marken = () => $$('.ziel-vor,.ziel-nach,.ziel-in').forEach((x) => x.classList.remove(...MARKEN));
/** Neben welches der Stücke fällt es? → { el, nach } und der Strich daran. Stehen Stücke nebeneinander, zählt links und rechts, sonst oben und unten. */
export function neben(stuecke, x, y) {
  let gut = null, ab = Infinity; const l = stuecke.map((el) => ({ el, r: el.getBoundingClientRect() })).filter(({ r }) => r.width); for (const s of l) { const { r } = s, w = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if (w < ab) { ab = w; gut = s; } } marken(); if (!gut) return null;
  const { el, r } = gut, quer = l.some((s) => s !== gut && Math.min(s.r.bottom, r.bottom) - Math.max(s.r.top, r.top) > Math.min(s.r.height, r.height) / 2), nach = quer ? x > r.left + r.width / 2 : y > r.top + r.height / 2; el.classList.add(nach ? 'ziel-nach' : 'ziel-vor'); el.classList.toggle('ziel-quer', quer); return { el, nach, ab };
}
/** Eine Kennung vor oder hinter eine andere. */
export const setzen = (reihe, k, ziel, nach) => { const l = reihe.filter((x) => x !== k), i = l.indexOf(ziel); l.splice(i < 0 ? l.length : i + (nach ? 1 : 0), 0, k); return l; };

/* ---------- Reihenfolgen ---------- */
/** name → (kennung, neue Reihenfolge) */
export const ABLEGEN = {};
/** Eine Liste in die gemerkte Reihenfolge bringen; Neues, das darin noch nicht steht, bleibt neben seinem Nachbarn. */
export function geordnet(name, l, kennung = (x) => x) { const r = Z.wahl.ordnung?.[name]; if (!r?.length) return l; const aus = r.map((k) => l.find((x) => kennung(x) === k)).filter(Boolean); l.forEach((x, i) => { if (!aus.includes(x)) aus.splice(i ? aus.indexOf(l[i - 1]) + 1 : 0, 0, x); }); return aus; }
export function ordnungZiehen(ev, zug) {
  const el = ev.target.closest('[data-o]'), k = el?.parentElement.closest('[data-ordnung]'); if (!k || ev.target.closest('input,textarea,select,[contenteditable]') || (el.dataset.o && el.hasAttribute('data-amkopf') && !ev.target.closest('h2'))) return false;
  const name = k.dataset.ordnung, alle = () => $$('[data-o]', k).filter((x) => x.parentElement.closest('[data-ordnung]') === k); if (alle().length < 2) return false; let g = null, ziel = null;
  zug({ halten: ev.pointerType !== 'mouse', greif() { g = geist(el, ev, (x, y) => { ziel = neben(alle(), x, y); if (ziel?.el === el) { marken(); ziel = null; } }); }, bewege: (dx, dy, e) => g.mit(e), ab: () => g.weg(),
    ende() { g.weg(); if (!ziel || ziel.ab > 120) return; const vor = alle().map((x) => x.dataset.o), r = setzen(vor, el.dataset.o, ziel.el.dataset.o, ziel.nach); if (r.join('\n') === vor.join('\n')) return; if (ABLEGEN[name]) ABLEGEN[name](el.dataset.o, r); else { Z.wahl.ordnung = { ...Z.wahl.ordnung, [name]: r }; merke('wahl'); } buehne.zeig(); } });
  return true;
}
/** Platz in einer Liste, die nach `o` (sonst dem Entstehen, `neu`) läuft: nur das gezogene Stück ändert sich, so reist es im Abgleich leicht mit. ab = das Neueste steht oben */
export const platz = (x) => x.o ?? x.neu ?? 0;
export function einreihen(l, k, reihe, ab) {
  const von = (id) => l.find((x) => x.id === id), i = reihe.indexOf(k), x = von(k), v = von(reihe[i - 1]), n = von(reihe[i + 1]), r = ab ? -1 : 1, jetzt = Date.now(); if (!x) return;
  if (v && n && Math.abs(platz(n) - platz(v)) < 0.01) { const a = platz(von(reihe[0])); reihe.forEach((id, j) => { const y = von(id); y.o = a + r * j * 10; y.geaendert = jetzt; }); return; }
  x.o = v && n ? (platz(v) + platz(n)) / 2 : v ? platz(v) + r * 1000 : platz(n) - r * 1000; x.geaendert = jetzt;
}

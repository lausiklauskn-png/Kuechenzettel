/* Die bewegliche Werkzeugleiste am Rand (Klaus 31.12.2026: „frei verschiebbar, damit ich … das links schieben kann … oder nach unten oder nach oben“).
 * Breit (ab 1000): sie trägt die Werkzeuge des offenen Bereichs, die feste Leiste links bleibt. Schmal: darunter noch Start, Alle Zettel, Papierkorb, Einstellungen.
 * Drei Zustände: 'zu' (nur der Griff), 'zeichen' (schmal, der Inhalt rückt daneben ein), dazu S.sgWorte: mit Beschriftung, liegt dann über dem Inhalt.
 * Ein Werkzeug trägt seine Knöpfe in LEISTE ein: LEISTE.blatt = () => [Gruppe, …], Gruppe = [{ a: Handlung, i: Zeichen, t: Name, d?: { k: … }, html?, rot?, an? (gedrückt), aus? (geht gerade nicht) }].
 * Z.wahl.sg = { breit: { y, links, stand }, schmal: { … } }: je Ansicht getrennt gemerkt; y = oberer Rand, von der Kopfleiste (0) bis unten (1). Ist die Leiste dafür zu lang, rückt sie hinauf. */
import { $, esc, ic } from './basis.mjs';
import { Z, S, TUN, LEISTE, buehne, merke } from './lage.mjs';
import { BEREICHE } from './kopf.mjs';
import { geordnet } from './ziehen.mjs';
const breit = () => matchMedia('(min-width:1000px)').matches, art = () => (breit() ? 'breit' : 'schmal'), gruppen = () => (LEISTE[S.ansicht]?.() || []).map((g) => g.filter(Boolean)).filter((g) => g.length);
const lage = () => ({ y: null, links: false, stand: 'zeichen', ...(!breit() && Z.wahl.griff ? { links: !!Z.wahl.griff.links, y: Math.min(1, Z.wahl.griff.y) } : {}), ...Z.wahl.sg?.[art()] });
const setze = (d) => { Z.wahl.sg = { ...Z.wahl.sg, [art()]: { ...lage(), ...d } }; };
/** 'weg' (breit ohne eigene Werkzeuge), 'zu', 'zeichen' oder 'worte' */
function stand() { const w = gruppen().length > 0; if (!w) return breit() ? 'weg' : S.sgWorte ? 'worte' : 'zu'; const l = lage().stand; return l === 'zu' ? 'zu' : S.sgWorte ? 'worte' : 'zeichen'; }
const knopf = (x) => `<button type="button" class="sgw${x.rot ? ' rot' : ''}" data-a="${x.a}" ${Object.entries(x.d || {}).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} aria-label="${esc(x.t)}" title="${esc(x.t)}" ${x.an === undefined ? '' : `aria-pressed="${x.an}"`} ${x.hier ? 'aria-current="page"' : ''} ${x.aus ? 'disabled' : ''}>${x.html || ic(x.i)}<span>${esc(x.t)}</span></button>`;

/** Zeichnet die Leiste und stellt sie an ihren Ort. */
export function leisteRand() {
  const s = $('#sg'), st = stand(), w = gruppen(), nav = breit() ? [] : [geordnet('nav', BEREICHE, (b) => b[0]).map(([z, i, t]) => ({ a: 'geh', d: { ziel: z }, i, t, hier: S.ansicht === z }))], g = [...w, ...nav], l = lage(), zurMitte = l.links ? 'doppelrechts' : 'doppellinks', zumRand = l.links ? 'doppellinks' : 'doppelrechts';
  s.dataset.stand = st; s.hidden = st === 'weg'; const roll = $('#sgk').scrollTop; $('#griff').setAttribute('aria-expanded', st !== 'zu'); $('#griff').setAttribute('aria-label', st === 'zu' ? 'Werkzeugleiste öffnen' : 'Werkzeugleiste einklappen oder verschieben');
  const p = $('#sgpfeil'); p.hidden = st === 'zu' || !w.length; p.innerHTML = ic(st === 'worte' ? zumRand : zurMitte); p.setAttribute('aria-expanded', st === 'worte'); p.setAttribute('aria-label', st === 'worte' ? 'Nur Zeichen zeigen' : 'Beschriftung zeigen'); p.title = p.getAttribute('aria-label');
  $('#sgk').innerHTML = g.map((x, i) => `<div class="sgg${i === w.length && w.length ? ' bereiche' : ''}" ${i >= w.length ? 'aria-label="Bereiche"' : ''}>${x.map(knopf).join('')}</div>`).join(''); $('#sgk').hidden = st === 'zu'; $('#sgk').scrollTop = roll; stellen();
}
/** Immer ganz im Bild, unter der Kopfleiste; in der breiten Ansicht links neben der festen Leiste. */
function stellen() {
  const s = $('#sg'); if (s.hidden) { delete document.body.dataset.sg; return; } const l = lage(), st = s.dataset.stand, eng = st === 'zeichen' || (st === 'worte' && gruppen().length > 0);
  document.body.dataset.sg = eng ? (l.links ? 'links' : 'rechts') : l.links ? 'griff-links' : 'griff-rechts'; s.classList.toggle('links', l.links);
  const cs = getComputedStyle(document.documentElement), oben = Math.max(0, $('#kopf').getBoundingClientRect().bottom) + (st === 'zu' ? 4 : 8), unten = innerHeight - 8 - (parseFloat(cs.getPropertyValue('--sicher-unten')) || 0), platz = Math.max(80, unten - oben); s.style.maxHeight = platz + 'px'; const h = Math.min(platz, s.offsetHeight);
  s.style.top = Math.max(oben, Math.min(unten - h, oben + (l.y ?? (st === 'zu' ? 0.35 : 0)) * platz)) + 'px'; const nav = breit() && l.links ? $('#nav').getBoundingClientRect().right : 0; s.style.left = l.links ? nav + 'px' : 'auto'; s.style.right = l.links ? 'auto' : '0px'; buehne.mik?.();
}
buehne.rand = leisteRand; addEventListener('resize', leisteRand);
/* Betritt man einen Bereich, stehen seine Werkzeuge von selbst da; mit Beschriftung nur, solange man sie braucht. */
export const randNeu = () => { S.sgWorte = false; seiteZu(); };
TUN.griff = () => { if (!gruppen().length) S.sgWorte = !S.sgWorte; else { S.sgWorte = false; setze({ stand: lage().stand === 'zu' ? 'zeichen' : 'zu' }); merke('wahl'); } leisteRand(); };
TUN.sgpfeil = () => { S.sgWorte = !S.sgWorte; leisteRand(); $('#sgpfeil').focus({ preventScroll: true }); };
/** Escape: die Beschriftung geht zu. → true, wenn etwas zuging */
export const randZu = () => { if (seiteZu()) return true; if (!S.sgWorte) return false; S.sgWorte = false; leisteRand(); return true; };

/* ---------- Eine Reihe, die neben einem Knopf zur Seite aufklappt. Sie liegt nicht als Fenster davor: geschrieben und getippt wird weiter. ---------- */
/** a: der Knopf in der Leiste, html: die Knöpfe darin */
export function seiteAuf(a, name, html) {
  seiteZu(); const k = $(`#sgk [data-a=${a}]`), e = document.createElement('div'); e.id = 'sgseite'; e.dataset.zu = a; e.setAttribute('role', 'group'); e.setAttribute('aria-label', name); e.innerHTML = html; document.body.append(e); k?.setAttribute('aria-expanded', 'true');
  const r = (k?.offsetParent ? k : $('#griff')).getBoundingClientRect(), s = $('#sg').getBoundingClientRect(), links = lage().links, platz = Math.max(60, (links ? innerWidth - s.right : s.left) - 14); e.style.maxWidth = platz + 'px'; e.style.left = (links ? s.right + 6 : s.left - 6 - e.offsetWidth) + 'px'; e.style.top = Math.max(8, Math.min(innerHeight - e.offsetHeight - 8, r.top + r.height / 2 - e.offsetHeight / 2)) + 'px';
}
/** → true, wenn die Reihe zu diesem Knopf offen war */
export function seiteZu(a) { const e = $('#sgseite'); if (!e) return false; const war = !a || e.dataset.zu === a; e.remove(); $('#sgk [aria-expanded=true]')?.removeAttribute('aria-expanded'); return war; }
/* Der Text behält den Cursor, wenn man eine Größe antippt. Wer schreibt oder woanders hintippt, braucht die Reihe nicht mehr. */
document.addEventListener('mousedown', (e) => { if (e.target.closest?.('#sgseite,#sgk [data-a=blschrift]')) e.preventDefault(); }, true);
document.addEventListener('pointerdown', (e) => { if ($('#sgseite') && !e.target.closest?.('#sgseite,#sgk [data-a=blschrift]')) seiteZu(); }, true);
document.addEventListener('input', () => seiteZu(), true); addEventListener('resize', () => seiteZu());

/* ---------- Verschieben: am Griff sofort, sonst nach langem Drücken. Tippen und Rollen verschieben nie. ---------- */
let hinweis = null; const hinweisWeg = () => { hinweis?.remove(); hinweis = null; };
function hinweisZeigen(b) { hinweisWeg(); const r = b.getBoundingClientRect(), links = lage().links; hinweis = document.createElement('div'); hinweis.className = 'sghinweis'; hinweis.textContent = b.getAttribute('aria-label'); document.body.append(hinweis); hinweis.style.top = r.top + r.height / 2 - hinweis.offsetHeight / 2 + 'px'; hinweis.style.left = links ? r.right + 10 + 'px' : r.left - hinweis.offsetWidth - 10 + 'px'; }
export function randZiehen(ev, zug) {
  const s = ev.target.closest('#sg'); if (!s) return false; const griff = !!ev.target.closest('#griff'), b = ev.target.closest('.sgw'), r = s.getBoundingClientRect(), vorher = structuredClone(Z.wahl.sg); let bewegt = false;
  const nach = (x, y) => { const nav = breit() ? $('#nav').getBoundingClientRect().right : 0, oben = Math.max(0, $('#kopf').getBoundingClientRect().bottom) + 8, platz = innerHeight - 8 - oben; setze({ links: x < nav + (innerWidth - nav) / 2, y: Math.max(0, Math.min(1, (y - oben) / platz)) }); stellen(); };
  zug({ halten: !griff, greif() { if (b) hinweisZeigen(b); s.classList.add('zieht'); }, bewege: (dx, dy, e) => { if (!bewegt && Math.hypot(dx, dy) < 9) return; bewegt = true; hinweisWeg(); nach(e.clientX, r.top + dy); }, ab() { hinweisWeg(); s.classList.remove('zieht'); Z.wahl.sg = vorher; leisteRand(); },
    ende() { hinweisWeg(); s.classList.remove('zieht'); if (bewegt) merke('wahl'); leisteRand(); } });
  return true;
}
document.addEventListener('keydown', (e) => { if (e.target.id !== 'griff') return; const oben = Math.max(0, $('#kopf').getBoundingClientRect().bottom) + 8, y = ($('#sg').getBoundingClientRect().top - oben) / (innerHeight - 8 - oben), d = { ArrowUp: { y: Math.max(0, y - 0.1) }, ArrowDown: { y: Math.min(1, y + 0.1) }, ArrowLeft: { links: true }, ArrowRight: { links: false } }[e.key]; if (!d) return; e.preventDefault(); setze(d); merke('wahl'); leisteRand(); });

/* Einkaufszettel: Ziehen wie in Mein Rezeptbuch. Eine Zeile an eine Stelle, in eine andere oder neue Abteilung oder einen anderen Laden; eine Abteilung an ihrem Namen;
 * ein Laden an seinem Namen. Gerechnet wird mit dem Küchen-Kern. */
import { $, $$, esc, fenster, zu } from './basis.mjs';
import { Z, S, FORMULAR, buehne } from './lage.mjs';
import { geist, neben, marken, setzen as ordne } from './ziehen.mjs';
import { zeilen, setze, heisst } from './einkauf.mjs';
import { gruppenFolge, gruppeVerschieben, ladenListe } from '../kern/modell/einkauf.mjs';
import { zeileVerschieben, zeilenInLaden } from '../kern/modell/laeden.mjs';
import { abteilungen, zuordnen, abteilungAuf, abteilungAus, abteilungInLaden } from '../kern/modell/abteilungen.mjs';

const abts = () => abteilungen(Z.einkauf, zeilen());
const neueAbteilung = (l, k) => fenster('Neue Abteilung', `<form data-form="abtneu" data-laden="${esc(l)}" data-k="${esc(k)}"><input class="feld" name="t" placeholder="z. B. Tierfutter" aria-label="Name der Abteilung"><div class="reihe"><button class="knopf">Anlegen</button></div></form>`);
FORMULAR.abtneu = (f) => {
  const { laden: l, k } = f.dataset, x = zeilen().find((y) => y.schluessel === k), id = abteilungAus(f.t.value, abts(), heisst); if (!id) return f.t.focus();
  if (x) setze(zuordnen(abteilungAuf(zeilenInLaden(Z.einkauf, [k], l), l, id), x, id)); S.laden = l; zu(); buehne.zeig();
};
function zeileFaellt(k, z) {
  const x = zeilen().find((y) => y.schluessel === k), E = Z.einkauf; if (!x) return; S.laden = z.laden; if (z.neu) return;
  const gruppe = z.gruppe || z.war, n = zeileVerschieben(E, k, { laden: z.laden, gruppe, vor: z.vor, reihe: z.reihe, natur: x.gruppe }, abts()); setze(gruppe !== z.war ? zuordnen(n, x, gruppe) : n);
}
/** Eine Abteilung ganz nach hinten: vor die, die im Laden auf die letzte sichtbare folgt. */
const hinter = (folge, id, letzte) => { const f = gruppenFolge(folge, abts()).filter((x) => x !== id); return gruppeVerschieben(folge, id, f[f.indexOf(letzte) + 1] ?? null, abts()); };
const unter = (x, y, wahl, wo = document) => { const e = document.elementsFromPoint(x, y).map((u) => u.closest(wahl)).find(Boolean); return e && wo.contains(e) ? e : null; };
const kennungen = (l) => l.map((e) => e.dataset.zeile);

function zeileZug(z, ev, zug, halten) {
  const k = z.dataset.zeile, war = z.closest('.egr').dataset.gruppe; let g = null, ziel = null; const weg = () => { g?.weg(); for (const x of $$('.abtziel')) x.remove(); };
  const schauen = (x, y) => {
    marken(); ziel = null; const l = unter(x, y, '.laden'); if (!l) return; const laden = l.dataset.laden, neu = unter(x, y, '.abtziel', l), gr = unter(x, y, '.egr', l);
    if (neu) { neu.classList.add('ziel-in'); ziel = { laden, neu: true }; return; }
    if (gr) { const zl = $$('[data-zeile]', gr).filter((e) => e !== z), n = zl.length ? neben(zl, x, y) : null, i = n ? zl.indexOf(n.el) + (n.nach ? 1 : 0) : 0, reihe = kennungen(zl); if (!n) gr.classList.add('ziel-in'); ziel = { laden, gruppe: gr.dataset.gruppe, war, vor: reihe[i] ?? null, reihe }; return; }
    l.classList.add('ziel-in'); const da = $(`.egr[data-gruppe="${CSS.escape(war)}"]`, l); ziel = { laden, gruppe: null, war, vor: null, reihe: da ? kennungen($$('[data-zeile]', da)).filter((e) => e !== k) : [] };
  };
  zug({ halten, ab: weg, bewege: (dx, dy, e) => g.mit(e),
    greif() { /* unter jedem Laden steht beim Ziehen ein weiteres Ziel; die Zeile unter dem Finger bleibt dabei, wo sie ist */
      const o = z.getBoundingClientRect().top; for (const f of $$('.laden .edazu')) f.insertAdjacentHTML('beforebegin', '<div class="abtziel">+ Neue Abteilung</div>'); scrollBy(0, z.getBoundingClientRect().top - o); g = geist(z, ev, schauen); },
    ende() { weg(); if (!ziel) return; zeileFaellt(k, ziel); buehne.zeig(); if (ziel.neu) neueAbteilung(ziel.laden, k); } });
}
function abteilungZug(h, ev, zug, halten) {
  const gr = h.closest('.egr'), l = h.closest('.laden'), id = gr.dataset.gruppe, von = l.dataset.laden; let g = null, ziel = null;
  const schauen = (x, y) => { marken(); ziel = null; const d = unter(x, y, '.laden'); if (!d) return; if (d !== l) { d.classList.add('ziel-in'); ziel = { laden: d.dataset.laden }; return; } const n = neben($$('.egr', l), x, y); if (n?.el === gr) marken(); else ziel = n; };
  zug({ halten, ab: () => g.weg(), bewege: (dx, dy, e) => g.mit(e), greif() { g = geist(gr, ev, schauen); },
    ende() {
      g.weg(); if (!ziel) return; const E = Z.einkauf; if (ziel.laden) { setze(abteilungInLaden(E, zeilen(), von, id, ziel.laden)); S.laden = ziel.laden; return buehne.zeig(); }
      const r = $$('.egr', l).map((x) => x.dataset.gruppe).filter((x) => x !== id), i = r.indexOf(ziel.el.dataset.gruppe) + (ziel.nach ? 1 : 0), folge = E.laeden[von] || [];
      setze({ ...E, laeden: { ...E.laeden, [von]: r[i] ? gruppeVerschieben(folge, id, r[i], abts()) : hinter(folge, id, r[i - 1]) } }); buehne.zeig();
    } });
}
function ladenZug(kopf, ev, zug, halten) {
  const l = kopf.closest('.laden'), alle = $$('.laden'); if (alle.length < 2) return false; let g = null, ziel = null;
  zug({ halten, ab: () => g.weg(), bewege: (dx, dy, e) => g.mit(e), greif() { g = geist(kopf, ev, (x, y) => { ziel = neben(alle, x, y); if (ziel?.el === l) { marken(); ziel = null; } }); },
    ende() { g.weg(); if (!ziel) return; const E = Z.einkauf, r = ordne(ladenListe(E), l.dataset.laden, ziel.el.dataset.laden, ziel.nach); setze({ ...E, laeden: Object.fromEntries(r.map((n) => [n, E.laeden[n] || []])) }); buehne.zeig(); } });
  return true;
}
export function einkaufZiehen(ev, zug) {
  if (S.ansicht !== 'einkauf' || ev.target.closest('.schleier,input,form')) return false; const halten = ev.pointerType !== 'mouse', kopf = ev.target.closest('.lkopf h3'); if (kopf) return ladenZug(kopf.parentElement, ev, zug, halten);
  if (ev.target.closest('button')) return false; const z = ev.target.closest('[data-zeile]'), h = ev.target.closest('.egr h4');
  if (z) zeileZug(z, ev, zug, halten); else if (h) abteilungZug(h, ev, zug, halten); else return false; return true;
}

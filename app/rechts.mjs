/* Die rechte Maustaste (Klaus 2026-12-31: „wenn ich auf einen markierten Text gehe mit der rechten Maus, dass dann die Funktionen erscheinen“).
 *  Auf einer Markierung des Notizblatts: ihre kleine Leiste mit Farbe, Kopieren und Papierkorb (app/markieren.mjs).
 *  Auf Text: Ausschneiden, Kopieren, Einfügen, Löschen, Alles auswählen; auf dem Notizblatt dazu Markieren, Unterstreichen und die Schriftgröße.
 * Im Browser hat jedes andere Textfeld schon das Menü des Browsers, das bleibt. In den Apps für Android und Windows gibt es dort keins, darum gilt unseres überall.
 * Mit dem Finger bleibt es beim langen Drücken, wie das Gerät es kennt. */
import { $, ic, toast } from './basis.mjs';
import { S, TUN } from './lage.mjs';
import { alsPaket, plugin } from './geraet.mjs';
import * as M from './markieren.mjs';
import { schriftAuf } from './blatt.mjs';

const FELD = 'textarea,input:not([type]),input[type=text],input[type=search],input[type=url],input[type=email],input[type=number],input[type=password],[contenteditable]:not([contenteditable=false])';
let G = null;   /* { feld, von, bis | bereich, text, st }: was beim Rechtsklick ausgewählt war */
/** Stelle in einem Textfeld des Blatts, gezählt in Zeichen; ein Zeilenwechsel ist eins */
export function stelleIn(bt, knoten, n) { let z = 0, fertig = false; const lauf = (k) => { if (fertig) return; if (k === knoten && k.nodeType === 3) { z += n; fertig = true; return; } if (k.nodeType === 3) { z += k.data.length; return; } if (k.nodeName === 'BR') { z++; return; } const l = [...k.childNodes]; for (let i = 0; i < l.length && !fertig; i++) { if (k === knoten && i === n) { fertig = true; return; } lauf(l[i]); } if (k === knoten) fertig = true; }; lauf(bt); return z; }
function gewaehlt(ziel) {
  const feld = ziel.closest?.(FELD), w = getSelection(), text = String(w);
  if (feld && 'value' in feld) { let von = 0, bis = 0; try { von = feld.selectionStart; bis = feld.selectionEnd; } catch { /* Zahlenfelder */ } return { feld, von, bis, text: feld.type === 'password' ? '' : feld.value.slice(von, bis) }; }
  const bereich = w.rangeCount ? w.getRangeAt(0).cloneRange() : null, st = feld?.closest('#papier [data-st]')?.dataset.st; return { feld, bereich: feld && bereich && !feld.contains(bereich.commonAncestorContainer) ? null : bereich, text, st };
}
/** Stellt her, was ausgewählt war: das Menü darf die Auswahl nicht kosten. */
function wieder() { const { feld, von, bis, bereich } = G; feld?.focus({ preventScroll: true }); if (feld && 'value' in feld) { try { feld.setSelectionRange(von, bis); } catch { /* Zahlenfelder */ } return; } if (bereich) { const w = getSelection(); w.removeAllRanges(); w.addRange(bereich); } }
const knopf = (a, i, t, kurz = '', rot = false) => `<button type="button" role="menuitem" data-a="${a}" class="${rot ? 'rot' : ''}">${ic(i)}<span>${t}</span>${kurz ? `<kbd>${kurz}</kbd>` : ''}</button>`;
/* Das Menü liegt manchmal über einem Fenster, zum Beispiel über einem Zettel: es geht allein zu. */
const zu = () => { const m = $('#menueort'); if (!$('.rechts', m)) return false; m.innerHTML = ''; return true; };
function menue(e, gruppen) {
  $('#menueort').innerHTML = `<div class="menuefl"><div role="menu" class="rechts" aria-label="Text">${gruppen.filter((g) => g.length).map((g) => `<div>${g.join('')}</div>`).join('')}</div></div>`;
  const l = $('.menuefl>.rechts'); Object.assign(l.style, { left: Math.max(8, Math.min(innerWidth - l.offsetWidth - 8, e.clientX + 2)) + 'px', top: Math.max(8, Math.min(innerHeight - l.offsetHeight - 8, e.clientY + 2)) + 'px', right: 'auto' });
}
document.addEventListener('contextmenu', (e) => {
  if (e.pointerType === 'touch' || !e.target.closest) return; if (e.target.closest('.menuefl')) return e.preventDefault(); const blatt = e.target.closest('#papier'), feld = e.target.closest(FELD); if (!blatt && !(alsPaket() && (feld || String(getSelection()).trim()))) return;
  G = gewaehlt(e.target); const text = G.text.trim(); e.preventDefault(); if (blatt && !text && M.leisteBei(e)) return; if (blatt && S.mk) return; const da = !!text, tun = !!feld && !feld.readOnly && !feld.disabled, voll = feld && ('value' in feld ? feld.value : feld.textContent);
  const g = [[tun && da && knopf('rtaus', 'schere', 'Ausschneiden', 'Strg X'), da && knopf('rtkopie', 'kopie', 'Kopieren', 'Strg C'), tun && knopf('rtein', 'einfuegen', 'Einfügen', 'Strg V'), tun && da && knopf('rtweg', 'muell', 'Löschen', 'Entf', true)].filter(Boolean),
    G.st && da ? [knopf('rtmark', 'marker', 'Markieren'), knopf('rtunter', 'unter', 'Unterstreichen')] : [], [G.st && knopf('rtschrift', 'text', 'Schriftgröße …'), voll && knopf('rtalles', 'auswaehlen', 'Alles auswählen', 'Strg A'), blatt && M.leisteBei(e, true) && knopf('rtmarkeweg', 'besen', 'Markierung löschen', '', true)].filter(Boolean)];
  G.e = { clientX: e.clientX, clientY: e.clientY }; if (g.some((x) => x.length)) menue(e, g);
});
document.addEventListener('click', (e) => { if (e.target.classList?.contains('menuefl') && zu()) e.stopPropagation(); }, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && zu()) e.stopPropagation(); }, true);
/* Ein Druck auf das Menü nimmt dem Text die Auswahl nicht weg. */
document.addEventListener('mousedown', (e) => { if (e.target.closest?.('.menuefl>.rechts')) e.preventDefault(); }, true);
const mit = (f) => async () => { const g = G; zu(); G = g; wieder(); await f(g); };
TUN.rtkopie = mit((g) => M.kopieren(g.text));
TUN.rtaus = mit(async (g) => { if (await M.kopieren(g.text)) { G = g; wieder(); document.execCommand('delete'); } });
TUN.rtweg = mit(() => document.execCommand('delete'));
TUN.rtalles = mit((g) => { if ('value' in g.feld) g.feld.select(); else getSelection().selectAllChildren(g.feld); });
TUN.rtein = mit(async (g) => { let t = null; const P = plugin('Geraet'); try { t = P?.ablage ? (await P.ablage()).text : await navigator.clipboard.readText(); } catch { /* nicht erlaubt */ } if (t === null || t === undefined) return toast('Zum Einfügen drück Strg und V.'); if (!t) return toast('In der Zwischenablage liegt kein Text.'); G = g; wieder(); document.execCommand('insertText', false, t); });
const marke = (a) => mit((g) => { const bt = g.feld, r = g.bereich, von = stelleIn(bt, r.startContainer, r.startOffset), bis = stelleIn(bt, r.endContainer, r.endOffset); return M.markiere(g.st, von, bis, a); });
TUN.rtmark = marke('m'); TUN.rtunter = marke('u');
TUN.rtmarkeweg = mit((g) => M.leisteBei(g.e, true)?.());
TUN.rtschrift = mit(() => schriftAuf());
/* Auch am T der Werkzeugleiste führt die rechte Taste zur Schriftgröße. */
document.addEventListener('contextmenu', (e) => { if (e.pointerType !== 'touch' && e.target.closest?.('#sgk [data-a=bltext]')) { e.preventDefault(); schriftAuf(); } });

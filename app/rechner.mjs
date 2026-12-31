import { $, esc, ic, toast } from './basis.mjs';
import { S, WERKZEUGE, ANSICHT, TUN, buehne } from './lage.mjs';
import { rechne, zahlText } from './rechnen.mjs';
import { ablegen } from './notizen.mjs';
import { eintragen } from './geld.mjs';
WERKZEUGE.rechner = { zeichen: 'rechner', name: 'Rechner', farben: ['#5b8def', '#2b54b8'], ton: ['#a9cff2', '#c9e2f7', '#dcedf5', '#0b3154', '#2f6ea8', '#e4eef7'] };
const R = S.rechner = { feld: '', alt: '', fertig: false }, TASTEN = ['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', ',', '⌫', '='], WORT = { C: 'Löschen', '⌫': 'Letzte Ziffer löschen', '÷': 'geteilt durch', '×': 'mal', '−': 'minus', '+': 'plus', '=': 'ist gleich', ',': 'Komma' };
ANSICHT.rechner = () => `<div class="wkopf"><h1>Taschenrechner</h1></div><div class="rechner"><div class="ranz" aria-live="polite"><small>${esc(R.alt)}</small><b>${esc(R.feld || '0')}</b></div><div class="rt">${TASTEN.map((k) => `<button type="button" data-a="rtaste" data-k="${k}" ${WORT[k] ? `aria-label="${WORT[k]}"` : ''} class="${/[÷×−+()C⌫]/.test(k) ? 'o' : k === '=' ? 'g' : ''}">${k}</button>`).join('')}</div><div class="reihe"><button type="button" class="knopf hell breit" data-a="rzettel">${ic('notiz')}Auf Zettel</button><button type="button" class="knopf hell breit" data-a="rbuchen">${ic('geld')}Buchen</button></div></div>`;
function taste(k) {
  if (k === 'C') { R.feld = R.alt = ''; R.fertig = false; } else if (k === '⌫') { if (R.fertig) { R.feld = R.alt = ''; R.fertig = false; } else R.feld = R.feld.slice(0, -1); }
  else if (k === '=') { if (R.feld && !R.fertig) { const v = rechne(R.feld); R.alt = R.feld + ' ='; if (v === null) { toast(/÷0(?![\d,])/.test(R.feld) ? 'Durch null lässt sich nicht teilen.' : 'Diese Rechnung ist noch nicht vollständig.'); R.alt = ''; } else { R.feld = zahlText(v); R.fertig = true; } } }
  else { const op = /[÷×−+]/.test(k); if (R.fertig && !op) { R.feld = ''; R.alt = ''; } R.fertig = false; if (op && /[÷×−+]$/.test(R.feld) && !(k === '−' && /[÷×]$/.test(R.feld))) R.feld = R.feld.slice(0, -1); if (op && !R.feld && k !== '−') return; if (k === ',' && /,\d*$/.test(R.feld)) return; R.feld += k === ',' && !/\d$/.test(R.feld) ? '0,' : k; }
  $('.ranz small').textContent = R.alt; $('.ranz b').textContent = R.feld || '0';
}
TUN.rtaste = (e) => taste(e.dataset.k);
const wert = () => { if (!R.feld) { toast('Rechne zuerst etwas aus.'); return null; } if (!R.fertig) taste('='); return R.fertig ? rechne(R.feld) : null; };
TUN.rzettel = () => { const v = wert(); if (v === null) return; ablegen({ t: `${R.alt} ${R.feld}`.trim() }); toast('Liegt bei den Zetteln.'); };
TUN.rbuchen = () => { const v = wert(); if (v === null) return; buehne.geh('geld'); eintragen({ cent: v < 0 ? Math.round(v * 100) : -Math.round(v * 100) }); };
document.addEventListener('keydown', (e) => { if (S.ansicht !== 'rechner' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select,.fenster') || (e.key === 'Enter' && e.target.closest('button:not(.rt button)'))) return; const k = { '*': '×', x: '×', '/': '÷', ':': '÷', '-': '−', '.': ',', Enter: '=', Backspace: '⌫', Delete: 'C' }[e.key] || e.key; if (TASTEN.includes(k)) { e.preventDefault(); taste(k); } });

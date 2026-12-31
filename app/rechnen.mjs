/* Der Taschenrechner, nur die Rechnung: Punkt vor Strich, Klammern, Komma. Kein eval. */
export function rechne(s) {
  const q = String(s).replace(/\s/g, '').replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').match(/\d+\.?\d*|\.\d+|[-+*/()]|./g) || []; let i = 0; const nein = () => { throw new Error('Rechnung'); };
  const teil = () => { if (q[i] === '-') { i++; return -teil(); } if (q[i] === '+') { i++; return teil(); } if (q[i] === '(') { i++; const v = summe(); if (q[i] === ')') i++; else if (i < q.length) nein(); return v; } if (!/^[\d.]/.test(q[i] || '')) nein(); return parseFloat(q[i++]); };
  const mal = () => { let v = teil(); for (;;) { const o = q[i]; if (o === '*' || o === '/') { i++; const w = teil(); if (o === '/' && w === 0) nein(); v = o === '*' ? v * w : v / w; } else if (o === '(') v *= teil(); else return v; } };
  const summe = () => { let v = mal(); while (q[i] === '+' || q[i] === '-') { const o = q[i++], w = mal(); v = o === '+' ? v + w : v - w; } return v; };
  try { const v = summe(); if (i < q.length || !Number.isFinite(v)) return null; return +v.toPrecision(12); } catch { return null; }
}
export const zahlText = (v) => (Math.abs(v) >= 1e15 || (v && Math.abs(v) < 1e-9) ? v.toExponential(6) : String(+v.toFixed(9))).replace('.', ',').replace('-', '−');

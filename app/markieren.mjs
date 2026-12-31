/* Markieren auf dem Notizblatt: Textmarker, Unterstreichen, Malen, Radieren, Kopieren, Notizen.
 * Farben, Wortauswahl, schiefe Zeilen und die PDF-Anmerkungen rechnet vendor/markieren/pro-markieren.js (byte-gleich aus Workflow PDF Pro); dessen Oberfläche arbeitet auf PDF-Dateien,
 * unser Blatt ist keine. Darum steht hier, was das Blatt anders braucht: b.mk = [Marke], eine Liste je Blatt. Sie reist mit Sicherung und Abgleich von selbst mit.
 *   { id, a: 'm' | 'u', f: Farbe, st, von, bis, w, n? }  Marker oder Unterstreichung an getipptem Text: hängt an den Zeichen und wandert mit ihnen; w = der markierte Text
 *   { id, a: 'm' | 'u', f: Farbe, st, r: [{ x, y, w, h, e?, text }], n? }   auf einem Bild, in % des Bilds
 *   { id, a: 'z', f: '#…', d: Breite, p: [x, y, …], st?, hell? }   gemalter Strich; hell = freier Marker. Maße in % der Breite des Blatts (mit st: des Bilds)
 *   { id, a: 'n', f: Farbe, x, y, n, st? }   freie Notiz, Lage wie beim Strich. n an einer Marke = ihre Notiz */
import { $, $$, esc, ic, neueId, fenster, zu, toast } from './basis.mjs';
import { Z, S, TUN, FORMULAR, buehne, merke } from './lage.mjs';
const HOCH = 297 / 210, STIFTE = [['Schwarz', '#16181d'], ['Rot', '#c62828'], ['Blau', '#1d4ed8'], ['Grün', '#15803d'], ['Orange', '#ea7317']], DICK = [0.35, 0.8, 1.7], WERK = { m: 'Textmarker', u: 'Unterstreichen', z: 'Malen', r: 'Radieren', k: 'Text kopieren', n: 'Notiz' };
const FARBEN = [['Gelb', '#ffe066'], ['Grün', '#8ce99a'], ['Blau', '#74c0fc'], ['Rosa', '#f783ac'], ['Orange', '#ffa94d']];
export const farbe = (f) => (f[0] === '#' ? f : (FARBEN.find((x) => x[0] === f) || FARBEN[0])[1]);
let O = null, W = null;   /* O: was blatt.mjs hineinreicht; W: der Baustein aus Workflow PDF Pro */
export const verbinden = (o) => { O = o; };
export async function baustein() { if (!W) { const { skript } = await import('./scan.mjs'); await skript('markieren/pro-markieren.js'); W = window.WFPMarkieren; } return W; }
const r2 = (v) => Math.round(v * 100) / 100, marken = (b) => b.mk || [], kopie = (m) => structuredClone(m), papier = () => $('#papier');

/** Hat ein anderes Gerät den Text geändert, während hier markiert wurde, stimmen die Stellen nicht mehr: dann gilt die nächste, an der derselbe Text steht. Steht er nirgends mehr, ist die Marke nicht zu sehen. */
function sitzt(s, m) {
  if (m.von === undefined) return true; const t = s.t || ''; if (m.w === undefined || t.slice(m.von, m.bis) === m.w) return true; let best = -1; for (let i = t.indexOf(m.w); i >= 0; i = t.indexOf(m.w, i + 1)) if (best < 0 || Math.abs(i - m.von) < Math.abs(best - m.von)) best = i;
  if (best < 0) return false; m.von = best; m.bis = best + m.w.length; return true;
}
/* ---------- Schritte: jeder nimmt Marken weg und legt welche dazu; so lassen sie sich zurücknehmen und wiederholen ---------- */
const verlauf = new Map(), wege = (b) => { if (!verlauf.has(b.id)) verlauf.set(b.id, { zurueck: [], vor: [] }); return verlauf.get(b.id); };
function anwenden(b, { hinzu = [], weg = [] }) { hinzu = hinzu.filter((m) => { if (!m.st) return true; const s = b.st.find((x) => x.id === m.st); if (s && m.von !== undefined && m.w === undefined) m.w = (s.t || '').slice(m.von, m.bis); return s && sitzt(s, m); }); const w = new Set(weg.map((m) => m.id)), h = new Set(hinzu.map((m) => m.id)); b.mk = [...marken(b).filter((m) => !w.has(m.id) && !h.has(m.id)), ...hinzu]; if (!b.mk.length) delete b.mk; O.gesichert(b); zeichnen(); buehne.rand?.(); }
function tu(b, schritt) { if (!schritt.hinzu?.length && !schritt.weg?.length) return; const v = wege(b); v.zurueck.push(schritt); if (v.zurueck.length > 100) v.zurueck.shift(); v.vor = []; anwenden(b, schritt); }
function gehe(b, von, nach) { const v = wege(b), s = v[von].pop(); if (!s) return; v[nach].push(s); anwenden(b, von === 'zurueck' ? { hinzu: s.weg, weg: s.hinzu } : s); }
TUN.mkzurueck = () => { const b = O.blatt(); if (b) gehe(b, 'zurueck', 'vor'); }; TUN.mkvor = () => { const b = O.blatt(); if (b) gehe(b, 'vor', 'zurueck'); };
TUN.mkalles = () => { const b = O.blatt(), l = marken(b); if (!l.length) return toast('Auf diesem Blatt ist nichts markiert.'); tu(b, { weg: l }); toast(l.length === 1 ? 'Eine Markierung gelöscht.' : `Alle ${l.length} Markierungen dieses Blatts gelöscht.`, 'Rückgängig', () => gehe(b, 'zurueck', 'vor')); };
/** Ein Stück verlässt das Blatt: seine Marken gehen mit. → was wegging, zum Zurückholen */
export function mitStueck(b, st) { const l = marken(b).filter((m) => m.st === st); if (l.length) { b.mk = marken(b).filter((m) => m.st !== st); if (!b.mk.length) delete b.mk; } return l; }
export const wiederDazu = (b, l) => { if (l.length) b.mk = [...marken(b), ...l]; };

/* ---------- Der Text hat sich geändert: Marken wandern mit ---------- */
export function wandern(m, alt, neu) {
  let p = 0; const kurz = Math.min(alt.length, neu.length); while (p < kurz && alt[p] === neu[p]) p++; let q = 0; while (q < kurz - p && alt[alt.length - 1 - q] === neu[neu.length - 1 - q]) q++;
  const altEnde = alt.length - q, neuEnde = neu.length - q, d = neu.length - alt.length; let { von, bis } = m;
  if (bis <= p) return true; if (von >= altEnde) { m.von += d; m.bis += d; return true; }
  if (von < p || (von === p && bis >= altEnde)) bis = bis >= altEnde ? bis + d : p; else { if (bis <= altEnde) return false; von = neuEnde; bis += d; }
  if (bis <= von || !neu.slice(von, bis).trim()) return false; m.von = von; m.bis = bis; return true;
}
export function textNeu(b, st, alt, neu) {
  if (alt === neu) return; const v = verlauf.get(b.id), alle = new Set([...marken(b), ...(v ? [...v.zurueck, ...v.vor].flatMap((s) => [...(s.hinzu || []), ...(s.weg || [])]) : [])]), tot = new Set(); for (const m of alle) if (m.st === st && m.von !== undefined) { if (wandern(m, alt, neu)) m.w = neu.slice(m.von, m.bis); else tot.add(m.id); }
  if (!tot.size) return; b.mk = marken(b).filter((m) => !tot.has(m.id)); if (!b.mk.length) delete b.mk; for (const s of v ? [...v.zurueck, ...v.vor] : []) for (const k of ['hinzu', 'weg']) if (s[k]) s[k] = s[k].filter((m) => !tot.has(m.id));
}
/** Der Text eines Stücks läuft auf mehrere Blätter: jede Marke kommt auf das Blatt, auf dem ihr Text jetzt steht. ziele: [{ b, st }] zu teile */
export function verteilen(b, st, text, teile, ziele) {
  const l = marken(b).filter((m) => m.st === st && m.von !== undefined); verlauf.delete(b.id); if (!l.length) return; mitStueck(b, st); let ab = 0;
  teile.forEach((t, i) => { const a = Math.max(0, text.indexOf(t, ab)), e = a + t.length; ab = e; for (const m of l) { const von = Math.max(m.von, a) - a, bis = Math.min(m.bis, e) - a; if (bis > von) { const n = { ...m, id: i ? neueId() : m.id, st: ziele[i].st, von, bis, w: t.slice(von, bis) }; if (i && m.von < a) delete n.n; wiederDazu(ziele[i].b, [n]); } } });
}

/* ---------- Wo steht was? Alles in % der Breite und Höhe des Blatts ---------- */
/** Stelle im Text → [Knoten, Stelle]; der Browser teilt getippten Text manchmal in mehrere Knoten */
function knoten(e, n) { let letzter = null; for (const k of e.childNodes) { const l = k.nodeType === 3 ? k.data.length : k.nodeName === 'BR' ? 1 : k.textContent.length; if (k.nodeType === 3) { if (n <= l) return [k, n]; letzter = [k, l]; } n -= l; if (n < 0) break; } return letzter; }
/** Die Zeilenrahmen eines Textbereichs, je Zeile einer, in % von bezug */
function rahmenVon(bt, von, bis, bezug) {
  const a = knoten(bt, von), z = knoten(bt, bis); if (!a || !z) return []; const r = document.createRange(); try { r.setStart(...a); r.setEnd(...z); } catch { return []; } const q = bezug.getBoundingClientRect(), aus = []; if (!q.width || !q.height) return [];
  for (const c of r.getClientRects()) { if (c.width < 0.5) continue; const l = aus.at(-1); if (l && Math.abs(l.top - c.top) < c.height / 2) { l.left = Math.min(l.left, c.left); l.right = Math.max(l.right, c.right); l.bottom = Math.max(l.bottom, c.bottom); } else aus.push({ left: c.left, right: c.right, top: c.top, bottom: c.bottom }); }
  return aus.map((c) => { const h = c.bottom - c.top; return { x: (c.left - q.left) / q.width * 100, y: (c.top + h * 0.1 - q.top) / q.height * 100, w: (c.right - c.left) / q.width * 100, h: h * 0.84 / q.height * 100 }; });
}
const vomBild = (s, r) => { const hb = s.b * s.v / HOCH, p = ([x, y]) => [s.x + x * s.b / 100, s.y + y * hb / 100], o = p([r.x, r.y]); return { ...r, x: o[0], y: o[1], w: r.w * s.b / 100, h: r.h * hb / 100, ...(r.e ? { e: r.e.map(p) } : {}) }; };
const aufsBild = (s, r) => { const hb = s.b * s.v / HOCH, p = ([x, y]) => [r2((x - s.x) / s.b * 100), r2((y - s.y) / hb * 100)], o = p([r.x, r.y]); return { x: o[0], y: o[1], w: r2(r.w / s.b * 100), h: r2(r.h / hb * 100), text: r.text, ...(r.e ? { e: r.e.map(p) } : {}) }; };
/** Alle Wörter auf dem Blatt mit ihrem Rahmen */
function woerter(b, p) {
  const aus = [], q = p.getBoundingClientRect(); b.st.forEach((s, i) => { const e = p.querySelectorAll(':scope > .st')[i]; if (!e) return;
    if (s.a === 'b') { for (const w of W.woerter(s.worte || [])) aus.push({ ...vomBild(s, w), text: w.text, st: s.id }); return; }
    const bt = e.querySelector('.bt'); for (const m of s.t.matchAll(/\S+/g)) { const l = rahmenVon(bt, m.index, m.index + m[0].length, p); if (l[0] && l[0].y > 100) break; for (const r of l) aus.push({ ...r, text: m[0], st: s.id, von: m.index, bis: m.index + m[0].length }); } }); return q.width ? aus : [];
}
/** Vom Anfang bis zum Ende des Zugs, wie in einem Lesegerät → [{ st, von, bis } | { st, r }], dazu der Text */
function gewaehlt(b, ws, a, z) {
  const st = (p) => b.st.find((s, i) => { const e = $$(':scope > .st', papier())[i].getBoundingClientRect(), q = papier().getBoundingClientRect(), x = q.left + p.x / 100 * q.width, y = q.top + p.y / 100 * q.height; return x >= e.left && x <= e.right && y >= e.top && y <= e.bottom; })?.id, s1 = st(a), s2 = st(z); if (s1 && s1 === s2) ws = ws.filter((w) => w.st === s1);
  const zeilen = W.auswahl(ws, a, z, HOCH), mitten = (w, r) => { const x = w.x + w.w / 2, y = w.y + w.h / 2; return x >= r.x - 0.05 && x <= r.x + r.w + 0.05 && y >= r.y - 0.05 && y <= r.y + r.h + 0.05; }, drin = (w) => zeilen.some((r) => mitten(w, r)), l = ws.filter(drin), aus = [];
  const ids = new Set(l.map((w) => w.st)); for (const id of ids) { const w = l.filter((x) => x.st === id), s = b.st.find((x) => x.id === id); if (s.a === 't') { const von = Math.min(...w.map((x) => x.von)), bis = Math.max(...w.map((x) => x.bis)); aus.push({ st: id, von, bis, text: s.t.slice(von, bis) }); } else { const r = ids.size < 2 ? zeilen : zeilen.map((z) => { const q = w.filter((x) => mitten(x, z)).sort((x, y) => x.x - y.x); return q.length ? { ...W.umschliessen(q, HOCH), text: q.map((x) => x.text).join(' ') } : null; }).filter(Boolean); aus.push({ st: id, r: r.map((x) => aufsBild(s, x)), text: r.map((x) => x.text).join('\n') }); } }
  return { teile: aus, zeilen, text: aus.map((x) => x.text).join('\n') };
}

/** Der Notizzettel einer Marke steht am Rand vor ihrer Zeile, nie über Text; mehrere an derselben Zeile untereinander. r: erster Rahmen, alles in % des Blatts → Mitte des Zettels. belegt: was schon steht */
function zettelOrt(s, r, belegt) { let y = r.y + r.h / 2, x = s.x; if (s.a === 'b') { x = r.x; for (const w of W.woerter(s.worte || [])) { const v = vomBild(s, w); if (v.y < y && v.y + v.h > y) x = Math.min(x, v.x); } } x = r2(Math.max(1.8, x - 2.4)); while (belegt.some((q) => Math.abs(q[0] - x) < 3 && Math.abs(q[1] - y) < 2.2)) y += 2.4; belegt.push([x, y]); return { x, y: r2(y) }; }

/* ---------- Zeichnen ---------- */
/** Weicher Weg durch die Punkte, für Bildschirm, Bild und PDF derselbe: [[x, y], …] → { m, k: [[Stützpunkt, Ziel], …], l } */
function weg(p) { const q = []; for (let i = 0; i + 1 < p.length; i += 2) q.push([p[i], p[i + 1]]); if (q.length < 3) return { m: q[0], k: [], l: q.at(-1) }; const k = []; for (let i = 1; i < q.length - 1; i++) k.push([q[i], [(q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2]]); return { m: q[0], k, l: q.at(-1) }; }
const pfad = (p) => { const w = weg(p), z = ([x, y]) => `${r2(x)} ${r2(y)}`; return `M${z(w.m)}${w.k.map(([s, e]) => `Q${z(s)} ${z(e)}`).join('')}L${z(w.l)}`; };
const strichBild = (l, hoch) => [l.filter((m) => m.hell), l.filter((m) => !m.hell)].map((x, i) => (x.length ? `<svg class="mkz ${i ? '' : 'hell'}" viewBox="0 0 100 ${hoch}" preserveAspectRatio="none" aria-hidden="true">${x.map((m) => `<path d="${pfad(m.p)}" stroke="${farbe(m.f)}" stroke-width="${m.d}"/>`).join('')}</svg>` : '')).join('');
const zettelBild = (m, stil) => `<button type="button" class="mkn" data-a="mknotizauf" data-id="${m.id}" style="${stil}" aria-label="Notiz: ${esc((m.n || '').slice(0, 80))}" title="${esc((m.n || '').slice(0, 200))}">${W.zettelSvg(farbe(m.f))}</button>`;
/** Legt die Marken eines Blatts über sein Papier. Was an einem Stück hängt, liegt in diesem Stück und geht beim Schieben mit. */
function malen(b, p) {
  const st = $$(':scope > .st', p); $$('.mks,.mkb', p).forEach((e) => e.remove()); const belegt = [], l = marken(b), streifen = (m, r) => `<i class="mk${m.a}" data-mk="${m.id}" style="${W.lageCss(r, HOCH).replace(/;?$/, '')};--c:${farbe(m.f)}"></i>`;
  b.st.forEach((s, i) => { const hier = l.filter((m) => m.st === s.id && sitzt(s, m)); if (!hier.length || !st[i]) return; const lage = document.createElement('div'); lage.className = 'mks'; st[i].append(lage); let h = '';
    for (const m of hier) { if (m.a === 'z') continue; if (m.a === 'n') { h += zettelBild(m, `left:${m.x}%;top:${m.y / s.v}%`); continue; } const r = s.a === 't' ? rahmenVon(st[i].querySelector('.bt'), m.von, m.bis, lage) : m.r; h += r.map((x) => (x.e ? `<i class="mk${m.a}" data-mk="${m.id}" style="${W.lageCss(x, s.v)};--c:${farbe(m.f)}"></i>` : streifen(m, x))).join(''); if (m.n && r[0]) { const hoch = s.a === 'b' ? s.b * s.v / HOCH : lage.offsetHeight / p.offsetHeight * 100, o = zettelOrt(s, s.a === 'b' ? vomBild(s, r[0]) : { x: s.x, y: s.y + r[0].y * hoch / 100, h: r[0].h * hoch / 100 }, belegt); h += zettelBild(m, `left:${r2((o.x - s.x) / s.b * 100)}%;top:${r2((o.y - s.y) / hoch * 100)}%`); } }
    lage.innerHTML = strichBild(hier.filter((m) => m.a === 'z'), 100 * (s.v || 1)) + h; });
  const frei = l.filter((m) => !m.st); const lage = document.createElement('div'); lage.className = 'mkb'; lage.innerHTML = strichBild(frei.filter((m) => m.a === 'z'), r2(100 * HOCH)) + frei.filter((m) => m.a === 'n').map((m) => zettelBild(m, `left:${m.x}%;top:${m.y / HOCH}%`)).join(''); if (frei.length) p.append(lage);
}
/** Das offene Blatt neu zeichnen; der Baustein lädt erst, wenn es etwas zu zeigen gibt. */
export async function zeichnen() { const b = O.blatt(), p = papier(); if (!b || !p) return; if (marken(b).length || S.mk) { if (!W) { await baustein(); await document.fonts.load('16px Notizblatt'); if (O.blatt() !== b || papier() !== p) return zeichnen(); } malen(b, p); } else $$('.mks,.mkb', p).forEach((e) => e.remove());
  let f = $('.mkf', p); p.classList.toggle('mkan', !!S.mk); if (!S.mk) f?.remove(); else { if (!f) { f = document.createElement('div'); f.className = 'mkf'; p.append(f); } f.dataset.w = S.mk.w; } }   /* die Fläche bleibt dieselbe: wird sie unter dem Finger ersetzt, reißt der Zug ab */

/* ---------- Hinaus: was auf dem Blatt liegt, mit seiner Lage ---------- */
export const hatMarken = (b) => marken(b).length > 0, hatNotizen = (b) => marken(b).some((m) => m.n);
/** Das Blatt beginnt von vorn: die Schritte davor gelten nicht mehr */
export const vergiss = (id) => verlauf.delete(id);
/** p: das Messblatt mit den Texten des Blatts → { marken, striche, notizen }, Rahmen in % der Seite, Striche in % der Breite */
export function ausgabe(b, p) {
  const st = $$(':scope > .st', p), aus = { marken: [], striche: [], notizen: [] }, belegt = [];
  for (const m of marken(b)) { const i = b.st.findIndex((s) => s.id === m.st), s = b.st[i], um = (x, y) => (s ? [s.x + x * s.b / 100, s.y * HOCH + y * s.b / 100] : [x, y]);
    if (m.a === 'z') { const q = []; for (let k = 0; k < m.p.length; k += 2) q.push(...um(m.p[k], m.p[k + 1])); aus.striche.push({ f: farbe(m.f), d: s ? m.d * s.b / 100 : m.d, hell: !!m.hell, p: q }); continue; }
    if (m.a === 'n') { const [x, y] = um(m.x, m.y); aus.notizen.push({ f: m.f, x, y: y / HOCH, n: m.n }); continue; } if (!s || !sitzt(s, m)) continue;
    const r = s.a === 't' ? rahmenVon(st[i].querySelector('.bt'), m.von, m.bis, p).filter((x) => x.y < 100) : m.r.map((x) => vomBild(s, x)); if (r.length) aus.marken.push({ a: m.a, f: m.f, r: r.map((x, k) => ({ ...x, text: x.text || (k ? '' : s.t?.slice(m.von, m.bis) || '') })), n: m.n || '', ...(m.n ? { z: zettelOrt(s, r[0], belegt) } : {}) }); }
  return aus;
}
/** Auf eine Leinwand der Breite B, über alles andere */
export function aufLeinwand(x, B, o) {
  x.save(); const e = B / 100, form = (r) => { const q = r.e || [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]]; return q.map(([a, b]) => [a * e, b * HOCH * e]); }; x.lineCap = x.lineJoin = 'round';
  for (const m of o.marken) for (const r of m.r) { const q = form(r); x.beginPath(); if (m.a === 'm') { x.globalCompositeOperation = 'multiply'; x.fillStyle = farbe(m.f); q.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.fill(); } else { x.globalCompositeOperation = 'source-over'; x.strokeStyle = farbe(m.f); x.lineWidth = 0.4 * e; x.moveTo(...q[3]); x.lineTo(...q[2]); x.stroke(); } }
  for (const s of o.striche) { x.globalCompositeOperation = s.hell ? 'multiply' : 'source-over'; x.strokeStyle = s.f; x.lineWidth = s.d * e; const w = weg(s.p), z = ([a, b]) => [a * e, b * e]; x.beginPath(); x.moveTo(...z(w.m)); for (const [k, t] of w.k) x.quadraticCurveTo(...z(k), ...z(t)); x.lineTo(...z(w.l)); x.stroke(); }
  x.globalCompositeOperation = 'source-over'; const zettel = (a, b, f) => { const g = 2.6 * e; x.fillStyle = '#fff'; x.strokeStyle = '#16181d'; x.lineWidth = 0.15 * e; x.fillRect(a, b, g * 0.8, g); x.strokeRect(a, b, g * 0.8, g); x.fillStyle = farbe(f); x.fillRect(a + g * 0.06, b + g * 0.06, g * 0.68, g * 0.18); x.strokeStyle = '#555b66'; for (const k of [0.42, 0.6, 0.78]) { x.beginPath(); x.moveTo(a + g * 0.15, b + g * k); x.lineTo(a + g * 0.62, b + g * k); x.stroke(); } };
  for (const n of o.notizen) zettel(n.x * e - 1.3 * e, n.y * HOCH * e - 1.3 * e, n.f); for (const m of o.marken) if (m.z) zettel(m.z.x * e - 1.3 * e, m.z.y * HOCH * e - 1.3 * e, m.f); x.restore();
}
/** Für den Ausdruck im Browser: dasselbe als eine Zeichnung über dem Papier */
export function alsZeichnung(o) {
  const z = ([x, y]) => `${r2(x)} ${r2(y * HOCH)}`, form = (r) => r.e || [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]], svg = (h, k = '') => (h ? `<svg class="mkz ${k}" viewBox="0 0 100 ${r2(100 * HOCH)}" preserveAspectRatio="none">${h}</svg>` : ''), strich = (s) => `<path d="${pfad(s.p)}" stroke="${s.f}" stroke-width="${s.d}"/>`, je = (a, f) => o.marken.filter((m) => m.a === a).flatMap((m) => m.r.map((r) => f(form(r), farbe(m.f)))).join('');
  const zettel = [...o.notizen, ...o.marken.filter((m) => m.z).map((m) => ({ f: m.f, ...m.z }))];
  return svg(je('m', (q, f) => `<path class="flaeche" d="M${q.map(z).join('L')}Z" fill="${f}"/>`) + o.striche.filter((s) => s.hell).map(strich).join(''), 'hell') + svg(je('u', (q, f) => `<path d="M${z(q[3])}L${z(q[2])}" stroke="${f}" stroke-width=".4"/>`) + o.striche.filter((s) => !s.hell).map(strich).join('')) + zettel.map((n) => `<span class="mkn" style="left:${n.x}%;top:${n.y}%">${W.zettelSvg(farbe(n.f))}</span>`).join('');
}
/** Echte Anmerkungen in die PDF: Marker, Unterstreichung und Notiz aus dem Baustein, Gemaltes als Ink. seiten: je Seite das Ergebnis von ausgabe() */
export async function inPdf(bytes, seiten) {
  if (!seiten.some((s) => s.marken.length || s.striche.length || s.notizen.length)) return bytes; await baustein(); const B = 595.28, H = 841.89, info = seiten.map(() => ({ w: B, h: H, t: [1, 0, 0, -1, 0, H] })), titel = 'Notizblock', liste = [];
  seiten.forEach((s, seite) => { for (const m of s.marken) liste.push({ seite, art: m.a === 'm' ? 'Highlight' : 'Underline', farbe: m.f, rahmen: m.r, titel, id: 'nb-' + neueId(), ...(m.n ? { notiz: m.n, notizGesetzt: true } : {}) }); for (const n of s.notizen) liste.push({ seite, art: 'Text', farbe: n.f, titel, id: 'nb-' + neueId(), notiz: n.n, anker: { x: n.x, y: n.y }, rahmen: [{ x: Math.max(0, n.x - 1.35), y: Math.max(0, n.y - 0.95), w: 2.7, h: 1.9 }] }); });
  if (liste.length) bytes = (await W.mehrereEinfuegen(bytes, info, liste)).bytes; if (!seiten.some((s) => s.striche.length)) return bytes;
  const L = window.PDFLib, doc = await L.PDFDocument.load(bytes, { updateMetadata: false }), ctx = doc.context, n = (v) => (Math.round(v * 1000) / 1000).toString();
  seiten.forEach((s, i) => { const seite = doc.getPage(i); for (const z of s.striche) { const e = B / 100, u = ([x, y]) => [x * e, H - y * e], w = weg(z.p), rgb = [1, 3, 5].map((k) => parseInt(z.f.slice(k, k + 2), 16) / 255), d = z.d * e, punkte = []; for (let k = 0; k < z.p.length; k += 2) punkte.push(...u([z.p[k], z.p[k + 1]]));
    let jetzt = u(w.m), t = `/GS0 gs ${rgb.map(n).join(' ')} RG ${n(d)} w 1 J 1 j ${jetzt.map(n).join(' ')} m `; for (const [k, ziel] of w.k) { const s1 = u(k), z1 = u(ziel); t += [...[0, 1].map((a) => jetzt[a] + (s1[a] - jetzt[a]) * 2 / 3), ...[0, 1].map((a) => z1[a] + (s1[a] - z1[a]) * 2 / 3), ...z1].map(n).join(' ') + ' c '; jetzt = z1; } t += u(w.l).map(n).join(' ') + ' l S';
    const xs = punkte.filter((_, k) => !(k % 2)), ys = punkte.filter((_, k) => k % 2), rect = [Math.min(...xs) - d, Math.min(...ys) - d, Math.max(...xs) + d, Math.max(...ys) + d], gs = ctx.obj({ Type: 'ExtGState', BM: z.hell ? 'Multiply' : 'Normal', CA: 1, ca: 1 });
    seite.node.addAnnot(ctx.register(ctx.obj({ Type: 'Annot', Subtype: 'Ink', Rect: rect, InkList: [punkte], C: rgb, BS: { W: d, S: 'S' }, F: 4, NM: L.PDFString.of('nb-' + neueId()), T: L.PDFHexString.fromText(titel), P: seite.ref, AP: { N: ctx.register(ctx.stream(t, { Type: 'XObject', Subtype: 'Form', BBox: rect, Resources: { ExtGState: { GS0: gs } } })) } }))); } });
  return doc.save({ useObjectStreams: false });
}

/* ---------- Bedienung: ein Zeichen in der Leiste öffnet die Werkzeuge, „Fertig“ schließt sie ---------- */
TUN.markieren = async () => { const b = O.blatt(); if (!b) return; await baustein(); S.stueck = ''; $$('#papier .st.an').forEach((e) => e.classList.remove('an')); document.activeElement?.blur?.(); S.mk = { w: 'm', fm: 'Gelb', fz: STIFTE[0][1], d: 1, ...Z.wahl.mkWahl }; stift = false; await zeichnen(); buehne.rand?.(); $('#sgk').scrollTop = 0; };
export const fertig = () => { if (!S.mk) return false; zugAb(); S.mk = null; zeichnen(); buehne.rand?.(); return true; };
TUN.mkfertig = fertig;
const waehle = (d) => { Object.assign(S.mk, d); Z.wahl.mkWahl = { w: S.mk.w === 'r' || S.mk.w === 'k' ? 'm' : S.mk.w, fm: S.mk.fm, fz: S.mk.fz, d: S.mk.d }; merke('wahl'); zeichnen(); buehne.rand?.(); };
TUN.mkwerk = (e) => waehle({ w: e.dataset.w }); TUN.mkfarbe = (e) => waehle(S.mk.w === 'z' ? { fz: e.dataset.f } : { fm: e.dataset.f }); TUN.mkdick = (e) => waehle({ d: +e.dataset.d });
const tupfer = (c) => `<i class="mktupf" style="--c:${c}"></i>`;
/** Die Werkzeuge in der Leiste am Rand, solange markiert wird */
export function leiste() {
  const m = S.mk, v = wege(O.blatt()), farben = m.w === 'z' ? STIFTE.map(([t, c]) => ({ a: 'mkfarbe', d: { f: c }, t, html: tupfer(c), an: m.fz === c })) : m.w === 'r' || m.w === 'k' ? [] : FARBEN.map(([t, c]) => ({ a: 'mkfarbe', d: { f: t }, t, html: tupfer(c), an: m.fm === t }));
  return [[{ a: 'mkfertig', i: 'haken', t: 'Fertig' }, { a: 'mkzurueck', i: 'rueck', t: 'Rückgängig', aus: !v.zurueck.length }, { a: 'mkvor', i: 'vor', t: 'Wiederholen', aus: !v.vor.length }], [['m', 'marker'], ['u', 'unter'], ['z', 'malen'], ['r', 'radierer'], ['k', 'kopie'], ['n', 'notiz']].map(([w, i]) => ({ a: 'mkwerk', d: { w }, i, t: WERK[w], an: m.w === w })), farben,
    m.w === 'z' ? ['Dünn', 'Mittel', 'Dick'].map((t, i) => ({ a: 'mkdick', d: { d: i }, t, html: `<i class="mkdick" style="--d:${3 + i * 4}px"></i>`, an: m.d === i })) : [], [{ a: 'mkalles', i: 'besen', t: 'Alle Markierungen löschen', rot: true }]];
}

/* ---------- Der Zug über das Blatt. Ein Finger zeichnet, zwei Finger rollen und vergrößern (groesse.mjs); wer mit dem Stift schreibt, rollt mit dem Finger. ---------- */
let zug = null, stift = false; const punkt = (e) => { const q = papier().getBoundingClientRect(); return { x: (e.clientX - q.left) / q.width * 100, y: (e.clientY - q.top) / q.height * 100 }; };
const breit = (p) => [r2(p.x), r2(p.y * HOCH)], bildDort = (b, p) => b.st.findLast((s) => s.a === 'b' && p.x >= s.x && p.x <= s.x + s.b && p.y >= s.y && p.y <= s.y + s.b * s.v / HOCH);
function vorschau(html) { let v = $('.mkv', papier()); if (!v) { v = document.createElement('div'); v.className = 'mkv'; papier().append(v); } v.innerHTML = html; }
const vorWeg = () => $('.mkv')?.remove();
document.addEventListener('pointerdown', (e) => {
  if (!S.mk || !e.target.closest?.('.mkf') || e.button) return; if (zug) { if (zug.id !== e.pointerId) { zugAb(); } return; } e.preventDefault(); e.stopPropagation(); if (e.pointerType === 'pen') stift = true; const b = O.blatt(), p = punkt(e);
  zug = { id: e.pointerId, b, w: S.mk.w, a: p, z: p, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, weit: false }; if (stift && e.pointerType === 'touch') { zug.w = 'rollen'; return; }
  if (zug.w === 'z') { zug.p = breit(p); strichZeigen(); } else if (zug.w === 'r') { zug.weg = []; zug.hinzu = []; radiere(e); } else if (zug.w !== 'n') { zug.ws = woerter(b, papier()); zug.bild = bildDort(b, p); zug.p = breit(p); }
}, true);
const strichZeigen = (hell) => { const m = zug.hell || hell ? { p: zug.p, f: S.mk.fm, d: 3, hell: 1 } : { p: zug.p, f: S.mk.fz, d: DICK[S.mk.d] }; vorschau(strichBild([m], r2(100 * HOCH))); };
document.addEventListener('pointermove', (e) => {
  if (!zug || zug.id !== e.pointerId) return; if (Math.hypot(e.clientX - zug.x, e.clientY - zug.y) > 6) zug.weit = true; const p = punkt(e);
  if (zug.w === 'rollen') { const t = $('.tischplatte'), dy = zug.ly - e.clientY, vor = t.scrollTop; t.scrollLeft += zug.lx - e.clientX; t.scrollTop += dy; scrollBy(0, dy - (t.scrollTop - vor)); zug.lx = e.clientX; zug.ly = e.clientY; return; }
  zug.lx = e.clientX; zug.ly = e.clientY; zug.z = p; if (zug.w === 'r') return radiere(e); if (zug.w === 'n') return;
  for (const c of e.getCoalescedEvents?.() || [e]) { const [x, y] = breit(punkt(c)), n = zug.p.length; if (Math.hypot(x - zug.p[n - 2], y - zug.p[n - 1]) > 0.25) zug.p.push(x, y); } if (zug.w === 'z') return strichZeigen(); if (!zug.weit) return;
  zug.wahl = gewaehlt(zug.b, zug.ws, zug.a, p); zug.hell = !zug.wahl.teile.length && !!zug.bild && !zug.bild.worte && zug.w !== 'k'; if (zug.hell) return strichZeigen(); const art = zug.w === 'u' ? 'u' : 'm', c = zug.w === 'k' ? '#bcd7f5' : farbe(S.mk.fm); vorschau(zug.wahl.zeilen.map((r) => `<i class="mk${art}" style="${W.lageCss(r, HOCH)};--c:${c}"></i>`).join(''));
}, true);
const radiert = (z) => { if (!z?.weg?.length) return; const v = wege(z.b); v.zurueck.push({ hinzu: z.hinzu, weg: z.weg }); v.vor = []; z.weg = []; buehne.rand?.(); };
function zugAb() { const z = zug; zug = null; vorWeg(); radiert(z); }
const ende = (e) => {
  if (!zug || zug.id !== e.pointerId) return; const z = zug, b = z.b; zug = null; vorWeg(); if (z.w === 'rollen') { if (!z.weit && e.type === 'pointerup') { const m = treffer(b, e); if (m) m.a === 'n' || m.zettel ? notiz(m.id) : kleineLeiste(m.id, e); } return; } if (e.type === 'pointercancel' && !z.weit) return;
  if (z.w === 'z') return strichDazu(b, z.p, { f: S.mk.fz, d: DICK[S.mk.d] }); if (z.w === 'r') return radiert(z);
  if (!z.weit) { const m = treffer(b, e); if (m && !(z.w === 'n' && m.a === 'z')) return m.a === 'n' || m.zettel || z.w === 'n' ? notiz(m.id) : kleineLeiste(m.id, e); if (z.w === 'n') return notizNeu(b, z.a); if (z.bild && !z.bild.worte) return anbieten(z.bild); return; } if (z.w === 'n') return;
  if (z.hell) { strichDazu(b, z.p, { f: S.mk.fm, d: 3, hell: 1 }); return anbieten(z.bild, 'Freihändig markiert.'); } const w = z.wahl; if (!w?.teile.length) return z.bild && !z.bild.worte ? anbieten(z.bild) : toast('Hier steht kein Text. Zum freien Zeichnen nimm „Malen“.');
  if (z.w === 'k') return kopieren(w.text); textmarke(b, w.teile, z.w);
};
addEventListener('pointerup', ende, true); addEventListener('pointercancel', (e) => { if (!e.pointerId) zugAb(); else ende(e); }, true);
/* Der Finger gehört dem Strich, solange er allein ist */
for (const art of ['touchstart', 'touchmove']) document.addEventListener(art, (e) => { if (zug && e.touches.length === 1 && e.cancelable) e.preventDefault(); }, { capture: true, passive: false });
/** Liegt der Strich ganz auf einem Bild, gehört er zu ihm und geht beim Schieben mit. */
function strichDazu(b, p, m) {
  const punkte = []; for (let i = 0; i < p.length; i += 2) punkte.push({ x: p[i], y: p[i + 1] / HOCH }); const s = bildDort(b, punkte[0]), drin = s && punkte.every((q) => bildDort(b, q) === s);
  tu(b, { hinzu: [{ id: neueId(), a: 'z', ...m, ...(drin ? { st: s.id, d: r2(m.d / s.b * 100), p: punkte.flatMap((q) => [r2((q.x - s.x) / s.b * 100), r2((q.y - s.y) * HOCH / s.b * 100)]) } : { p }) }] });
}
/** Neue Marker über alten: am getippten Text weicht die alte dem neuen Stück, auf Bildern geht eine ganz überdeckte. */
function textmarke(b, teile, a, f = S.mk?.fm) {
  const hinzu = [], weg = []; for (const t of teile) { const { text, ...o } = t; for (const m of marken(b)) { if (m.st !== t.st || m.a !== a) continue; if (t.von !== undefined) { if (m.bis <= t.von || m.von >= t.bis) continue; weg.push(m); if (m.von < t.von) hinzu.push({ ...kopie(m), id: neueId(), bis: t.von, w: undefined }); if (m.bis > t.bis) { const r = { ...kopie(m), id: neueId(), von: t.bis, w: undefined }; if (m.von < t.von) delete r.n; hinzu.push(r); } } else if (m.r?.every((x) => t.r.some((y) => x.x >= y.x - 1 && x.x + x.w <= y.x + y.w + 1 && Math.abs(x.y - y.y) < y.h / 2))) weg.push(m); } hinzu.push({ id: neueId(), a, f, ...o }); }
  tu(b, { hinzu: hinzu.filter((m) => m.von === undefined || b.st.find((s) => s.id === m.st).t.slice(m.von, m.bis).trim()), weg });
}
/** Auf einem Foto ohne gelesenen Text: der Text lässt sich lesen, dann geht es Wort für Wort. */
function anbieten(s, satz = '') { toast(`${satz} Auf diesem Bild ist noch kein Text gelesen.`.trim(), 'Text lesen', async () => { toast('Der Text wird gelesen … Beim ersten Mal dauert es etwas länger.'); try { const n = await O.worteLesen(s); toast(n ? 'Der Text ist gelesen. Jetzt kannst du ihn markieren und kopieren.' : 'Auf dem Bild habe ich keinen Text gefunden.'); } catch (f) { console.warn(f); toast('Der Text ließ sich nicht lesen.'); } }); }
export async function kopieren(t) {
  let ging = false; try { await navigator.clipboard.writeText(t); ging = true; } catch { const f = document.createElement('textarea'); f.value = t; f.style.cssText = 'position:fixed;left:-999px;top:0'; document.body.append(f); f.select(); try { ging = document.execCommand('copy'); } catch { /* geht hier nicht */ } f.remove(); }
  toast(ging ? `Kopiert: „${t.length > 60 ? t.slice(0, 58).trimEnd() + ' …' : t}“` : 'Kopieren geht hier nicht.'); return ging;
}
/** Rechte Maustaste auf einer Marke: ihre kleine Leiste. nur: nichts zeigen, sondern → () löscht sie. → false, wenn dort keine ist */
export function leisteBei(e, nur = false) { const b = O?.blatt(), m = b && papier() && treffer(b, e); if (!m) return false; if (nur) return () => TUN.mkweg({ dataset: { id: m.id } }); kleineLeiste(m.id, e); return true; }
/** Markiert oder unterstreicht ausgewählten Text eines Textfelds, auch wenn die Werkzeuge zu sind. */
export async function markiere(st, von, bis, a) { const b = O.blatt(), s = b.st.find((x) => x.id === st); while (von < bis && /\s/.test(s.t[von])) von++; while (bis > von && /\s/.test(s.t[bis - 1])) bis--; if (bis <= von) return; await baustein(); textmarke(b, [{ st, von, bis, text: s.t.slice(von, bis) }], a, S.mk?.fm || Z.wahl.mkWahl?.fm || 'Gelb'); toast(a === 'm' ? 'Markiert.' : 'Unterstrichen.', 'Rückgängig', () => gehe(b, 'zurueck', 'vor')); }
/** Was liegt unter dem Finger? Notizzettel vor Strichen vor Markern; das Oberste zuerst. */
function treffer(b, e) {
  const q = papier().getBoundingClientRect(), nah = (r, g) => e.clientX >= r.left - g && e.clientX <= r.right + g && e.clientY >= r.top - g && e.clientY <= r.bottom + g, z = $$('.mkn', papier()).findLast((n) => nah(n.getBoundingClientRect(), 3)); if (z) return { ...marken(b).find((m) => m.id === z.dataset.id), zettel: true };
  const o = ausgabeStriche(b), x = (e.clientX - q.left) / q.width * 100, y = (e.clientY - q.top) / q.width * 100, g = 9 / q.width * 100; const s = o.findLast(({ d, p }) => { for (let i = 0; i < p.length; i += 2) { const a = [p[i], p[i + 1]], c = i + 3 < p.length ? [p[i + 2], p[i + 3]] : a, l = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2, k = l ? Math.max(0, Math.min(1, ((x - a[0]) * (c[0] - a[0]) + (y - a[1]) * (c[1] - a[1])) / l)) : 0; if (Math.hypot(x - a[0] - k * (c[0] - a[0]), y - a[1] - k * (c[1] - a[1])) <= d / 2 + g) return true; } return false; }); if (s) return s.m;
  const i = $$('[data-mk]', papier()).findLast((n) => nah(n.getBoundingClientRect(), 2)); return i ? marken(b).find((m) => m.id === i.dataset.mk) : null;
}
const ausgabeStriche = (b) => marken(b).filter((m) => m.a === 'z').map((m) => { const s = b.st.find((x) => x.id === m.st); return { m, d: s ? m.d * s.b / 100 : m.d, p: s ? m.p.map((v, i) => (i % 2 ? s.y * HOCH : s.x) + v * s.b / 100) : m.p }; });
/** Radieren: was der Finger berührt, geht; am Notizzettel einer Marke nur die Notiz. Ein Zug ist ein Schritt. */
function radiere(e) { const m = treffer(zug.b, e); if (!m) return; const echt = marken(zug.b).find((x) => x.id === m.id), schon = zug.hinzu.findIndex((x) => x.id === m.id); if (schon >= 0) zug.hinzu.splice(schon, 1); else zug.weg.push(echt); const neu = m.zettel && echt.a !== 'n' ? [ohneNotiz(echt)] : []; zug.hinzu.push(...neu); anwenden(zug.b, { weg: [echt], hinzu: neu }); }
const ohneNotiz = (m) => { const k = kopie(m); delete k.n; return k; };

/* ---------- Kleine Leiste an einer Marke ---------- */
const finde = (id) => marken(O.blatt()).find((m) => m.id === id), textVon = (m) => (m.r ? m.r.map((r) => r.text).join('\n') : O.blatt().st.find((s) => s.id === m.st)?.t.slice(m.von, m.bis) || '');
function kleineLeiste(id, e) {
  const m = finde(id); if (!m) return; const f = m.a === 'z' && !m.hell ? STIFTE.map(([t, c]) => [t, c, c]) : FARBEN.map(([t, c]) => [t, t, c]), k = (a, i, t, mehr = '') => `<button type="button" class="rund k${mehr}" data-a="${a}" data-id="${id}" aria-label="${t}" title="${t}">${ic(i)}</button>`;
  $('#menueort').innerHTML = `<div class="menuefl"><div role="dialog" aria-label="Markierung" class="mkbar"><div>${f.map(([t, w, c]) => `<button type="button" class="mkfb" data-a="mkanders" data-id="${id}" data-f="${w}" aria-label="${t}" aria-pressed="${m.f === w}">${tupfer(c)}</button>`).join('')}</div><div>${m.a === 'z' ? '' : k('mkart', m.a === 'm' ? 'unter' : 'marker', m.a === 'm' ? 'Unterstreichen' : 'Textmarker') + k('mknotizauf', 'notiz', m.n ? 'Notiz ändern' : 'Notiz') + k('mkkopie', 'kopie', 'Text kopieren')}${k('mkweg', 'muell', 'Löschen', ' rot')}</div></div></div>`;
  const l = $('.mkbar'), w = l.offsetWidth, h = l.offsetHeight, u = e.clientY - h - 22 > $('#kopf').getBoundingClientRect().bottom ? e.clientY - h - 22 : e.clientY + 26; Object.assign(l.style, { left: Math.max(8, Math.min(innerWidth - w - 8, e.clientX - w / 2)) + 'px', top: Math.min(innerHeight - h - 8, u) + 'px', right: 'auto' });
}
const aendern = (id, d) => { const b = O.blatt(), m = finde(id); zu(); if (m) tu(b, { weg: [m], hinzu: [{ ...kopie(m), ...d }] }); };
TUN.mkanders = (e) => aendern(e.dataset.id, { f: e.dataset.f }); TUN.mkart = (e) => aendern(e.dataset.id, { a: finde(e.dataset.id).a === 'm' ? 'u' : 'm' }); TUN.mkkopie = (e) => { const t = textVon(finde(e.dataset.id)); zu(); kopieren(t); };
TUN.mkweg = (e) => { const b = O.blatt(), m = finde(e.dataset.id); zu(); if (!m) return; tu(b, { weg: [m] }); toast(m.a === 'n' ? 'Notiz gelöscht.' : 'Markierung gelöscht.', 'Rückgängig', () => gehe(b, 'zurueck', 'vor')); };

/* ---------- Notizen ---------- */
let neueNotiz = null;
function notizNeu(b, p) { const s = bildDort(b, p); neueNotiz = { id: neueId(), a: 'n', f: S.mk?.fm || 'Gelb', n: '', ...(s ? { st: s.id, x: r2((p.x - s.x) / s.b * 100), y: r2((p.y - s.y) * HOCH / s.b * 100) } : { x: r2(p.x), y: r2(p.y * HOCH) }) }; notizFenster(neueNotiz, true); }
function notiz(id) { const m = finde(id); if (m) { neueNotiz = null; notizFenster(m); } }
TUN.mknotizauf = (e) => { const id = e.dataset.id; zu(); notiz(id); };
function notizFenster(m, neu = false) { const stelle = m.a === 'n' ? '' : textVon(m).replace(/\s+/g, ' ').slice(0, 90); fenster('Notiz', `<form data-form="mknotiz" data-id="${m.id}">${stelle ? `<p class="klein">Zu: „${esc(stelle)}“</p>` : ''}<textarea class="feld" name="t" rows="4" aria-label="Notiz" placeholder="Notiz schreiben">${esc(m.n || '')}</textarea><div class="reihe"><button class="knopf">Speichern</button>${neu || !m.n ? '' : `<button type="button" class="knopf rot rechts" data-a="mknotizweg" data-id="${m.id}">Löschen</button>`}</div></form>`); }
FORMULAR.mknotiz = (f) => { const t = f.t.value.trim(), b = O.blatt(), m = finde(f.dataset.id); if (!t) return m?.n ? TUN.mknotizweg(f) : f.t.focus(); if (m) return m.n === t ? zu() : aendern(m.id, { n: t }); const n = neueNotiz; zu(); if (n) tu(b, { hinzu: [{ ...n, n: t }] }); neueNotiz = null; };
TUN.mknotizweg = (e) => { const b = O.blatt(), m = finde(e.dataset.id); zu(); if (!m) return; tu(b, m.a === 'n' ? { weg: [m] } : { weg: [m], hinzu: [ohneNotiz(m)] }); toast('Notiz gelöscht.', 'Rückgängig', () => gehe(b, 'zurueck', 'vor')); };
document.addEventListener('keydown', (e) => { if (!S.mk || $('.fenster') || !(e.ctrlKey || e.metaKey)) return; const k = e.key.toLowerCase(); if (k === 'z' || k === 'y') { e.preventDefault(); if (k === 'y' || e.shiftKey) TUN.mkvor(); else TUN.mkzurueck(); } });

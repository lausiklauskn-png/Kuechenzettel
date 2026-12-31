/* Notizblatt: einzelne A4-Blätter, auf denen Text und Bilder frei liegen. Lage und Breite stehen in Prozent des Blatts, damit es auf jedem Gerät gleich aussieht;
 * die Schrift (Noto Sans, vendor/fonts) misst sich an der Blattbreite. Darum gibt die Ausgabe Zeile für Zeile dasselbe wieder.
 * Z.blaetter = [{ id, st: [{ id, a: 't' | 'b', x, y, b, t? , bild?, v? (Höhe/Breite), text?, roh?, ecken?, filter? }], neu, geaendert, weg?, mk?: Markierungen (markieren.mjs) }]; worte an einem Bild: seine Wörter mit Rahmen, zum Markieren */
import { seiteAuf, seiteZu } from './seitenleiste.mjs';
import { $, $$, esc, ic, neueId, fenster, zu, toast, frage, einmal, luftHolen, herausgeben, herunter } from './basis.mjs';
import { Z, S, WERKZEUGE, ANSICHT, TUN, KACHELN, DEUTER, NACH, VERLASSEN, LEISTE, buehne, merke } from './lage.mjs';
import { adresse, datei, dateiRein, dateiListe, dateiWeg } from './speicher.mjs';
import { android, drucken } from './geraet.mjs';
import { WEITERE, jeKennung } from './sicherung.mjs';
import { dateienBenutzt } from './notizen.mjs';
import { ABLEGEN, WERFEN, einreihen, platz } from './ziehen.mjs';
import * as M from './markieren.mjs';
WERKZEUGE.blatt = { zeichen: 'blatt', name: 'Notizblatt', farben: ['#e2596b', '#9b1f38'], ton: ['#f9c9ad', '#fbdcc8', '#fdebd9', '#6b2a12', '#b0472a', '#f6e9e1'] };
Z.blaetter = []; WEITERE.blaetter = { zusammen: jeKennung };
const HOCH = 297 / 210;   /* Höhe eines Blatts in Teilen seiner Breite */
export const da = () => Z.blaetter.filter((b) => !b.weg).sort((a, b) => platz(a) - platz(b));
ABLEGEN.blaetter = (k, reihe) => { einreihen(Z.blaetter, k, reihe); merke('blaetter'); if ($('#blalle')) { $('#blalle').innerHTML = vorschauen(da(), blatt()); NACH.bilder($('#blalle')); } };
const blatt = () => { const l = da(); return l.find((b) => b.id === S.blatt) || l.at(-1); };
const istLeer = (b) => !b.mk?.length && b.st.every((s) => s.a === 't' && !s.t.trim());
/** Ein Blatt zum Beschreiben. Liegt schon ein leeres da, wird das genommen: ein zweites leeres braucht niemand. */
const neuesBlatt = (st = []) => { let b = da().find(istLeer); if (b) { M.vergiss(b.id); delete b.o; Object.assign(b, { st, neu: Date.now(), geaendert: Date.now() }); } else Z.blaetter.push(b = { id: neueId(), st, neu: Date.now(), geaendert: Date.now() }); S.blatt = b.id; return b; };
/** Beim Verlassen: leere Blätter, die herumliegen, gehen still weg (mit Merker, damit es auch die anderen Geräte erfahren). Das offene bleibt. */
VERLASSEN.blatt = () => { M.fertig(); const offen = blatt(), l = da().filter((b) => b !== offen && istLeer(b)); if (!l.length) return; for (const b of l) b.weg = b.geaendert = Date.now(); merke('blaetter'); };
const aktuell = () => blatt() || neuesBlatt();
let uhr; const gesichert = (b, gleich = true) => { b.geaendert = Date.now(); clearTimeout(uhr); if (gleich) merke('blaetter'); else uhr = setTimeout(() => merke('blaetter'), 400); };
for (const art of ['pagehide', 'nb:sichern']) addEventListener(art, () => { clearTimeout(uhr); merke('blaetter'); });
export const titel = (b) => b.st.find((s) => s.a === 't' && s.t.trim())?.t.trim().split('\n')[0].slice(0, 60) || 'Notizblatt', dateiName = (b, e) => titel(b).replace(/[\\/:*?"<>|\n]+/g, ' ').trim().slice(0, 50) + '.' + e;
/* s.gr = Schriftgröße in Punkt, wie in Word: das Blatt ist A4, also 595,28 Punkt breit. Ohne sie gilt die gewohnte: 24 in der ersten Zeile des Blatts, sonst 15,5. */
const PUNKT = 100 / 595.28, groesse = (s) => (s.gr ? `style="font-size:${(s.gr * PUNKT).toFixed(4)}cqw"` : ''), grWahl = () => (Z.wahl.blSchrift ? { gr: Z.wahl.blSchrift } : {});
const inhalt = (s, i) => (s.a === 'b' ? `<img data-bild="${esc(s.bild)}" alt="Bild auf dem Blatt" style="aspect-ratio:1/${s.v || 1}">` : `<div class="bt ${i === 0 && !s.klein && !s.gr ? 'kopfzeile' : ''}" ${groesse(s)} contenteditable="plaintext-only" role="textbox" aria-multiline="true" aria-label="Text auf dem Blatt">${esc(s.t)}</div>`);
const stelle = (s) => `left:${s.x}%;top:${s.y}%;width:${s.b}%`;
/** Alle Blätter klein, zu verschieben: breit links neben dem Blatt, schmal im Fenster */
const vorschauen = (l, b) => `<div class="nbz" data-ordnung="blaetter">${l.map((x, i) => `<button type="button" class="nbmini" data-o="${x.id}" data-a="blwahl" data-id="${x.id}" aria-pressed="${x === b}" aria-label="Blatt ${i + 1}: ${esc(titel(x))}">${x.st.find((s) => s.a === 'b') && !x.st.some((s) => s.t?.trim()) ? `<img data-bild="${esc(x.st.find((s) => s.a === 'b').bild)}" alt="">` : esc(x.st.filter((s) => s.a === 't').map((s) => s.t).join('\n').slice(0, 140)) || (x.mk?.length ? 'gezeichnet' : 'leer')}</button>`).join('')}<button type="button" class="nbmini neu" data-a="blneu" aria-label="Neues Blatt">${ic('plus')}</button></div>`;
ANSICHT.blatt = () => {
  const l = da(), b = blatt(); if (!b) return `<div class="wkopf"><h1>Notizblatt</h1></div><div class="liste"><div class="leer"><p>Ein leeres Blatt für Text, Fotos und Dateien.</p><div class="reihe" style="justify-content:center"><button type="button" class="knopf" data-a="blneu">${ic('plus')}Neues Blatt</button><button type="button" class="knopf hell" data-a="bldatei">${ic('hinein')}Import</button></div><p class="klein">Import: PDF, Word, Bilder, Text und Webseiten</p></div></div>`;
  return `<div class="wkopf"><h1>Notizblatt</h1></div><div class="nb">${vorschauen(l, b)}
  <div class="nbreihe"><button type="button" class="rund k" data-a="blnach" data-n="-1" aria-label="Blatt davor" ${l[0] === b ? 'disabled' : ''}>${ic('links')}</button><button type="button" class="chip" data-a="blalle" aria-label="Alle Blätter zeigen">${l.indexOf(b) + 1} von ${l.length}</button><button type="button" class="rund k" data-a="blnach" data-n="1" aria-label="Blatt danach" ${l.at(-1) === b ? 'disabled' : ''}>${ic('weiter')}</button><button type="button" class="rund k" data-a="blneu" aria-label="Neues Blatt">${ic('plus')}</button></div>
  <div><div class="tischplatte ${Z.wahl.blattAnsicht > 1 ? 'gross' : ''}" style="--bz:${Z.wahl.blattAnsicht || 1}"><div class="papier" id="papier" data-id="${b.id}">${b.st.map((s, i) => `<div class="st ${s.a === 'b' ? 'bild' : ''} ${s.id === S.stueck ? 'an' : ''}" data-st="${s.id}" style="${stelle(s)}">${inhalt(s, i)}<button type="button" class="g" data-griff aria-label="Verschieben">✥</button><button type="button" class="w" data-a="blstweg" data-id="${s.id}" aria-label="Entfernen">✕</button><button type="button" class="r" data-breite aria-label="Größe ändern">⤡</button></div>`).join('')}</div></div></div></div>`;
};
const stueck = () => blatt()?.st.find((s) => s.id === S.stueck);
/** Freier Platz: unter dem untersten Stück, in Prozent der Blatthöhe. */
function frei() { const p = $('#papier'); if (!p) { const s = blatt()?.st || []; return s.length ? Math.min(80, Math.max(...s.map((x) => x.y)) + 12) : 6; } const h = p.getBoundingClientRect(), u = $$('[data-st]', p).reduce((m, e) => Math.max(m, e.getBoundingClientRect().bottom - h.top), 0); return u ? Math.min(90, (u / h.height) * 100 + 2) : 6; }

/* ---------- Text ---------- */
const textDazu = (t, y = frei(), b = 86) => { const s = { id: neueId(), a: 't', x: 7, y, b, t, ...grWahl() }; aktuell().st.push(s); S.stueck = s.id; return s; };
TUN.bltext = () => { const s = textDazu(''); gesichert(aktuell()); buehne.zeig(); $(`[data-st="${s.id}"] .bt`).focus(); schriftAuf(); };
TUN.blneu = () => { M.fertig(); neuesBlatt([{ id: neueId(), a: 't', x: 7, y: 6, b: 86, t: '', ...grWahl() }]); S.stueck = ''; gesichert(blatt()); buehne.zeig(); $('#papier .bt').focus(); };
TUN.blwahl = (e) => { S.blatt = e.dataset.id; S.stueck = ''; zu(); buehne.zeig(); };
/** Die Werkzeuge stehen in der beweglichen Leiste am Rand (seitenleiste.mjs), nie über dem Text. */
LEISTE.blatt = () => (S.mk && blatt() ? M.leiste() : blatt() ? [[{ a: 'blspeichern', i: 'diskette', t: 'Speichern als' }, { a: 'blteilen', i: 'teilen', t: 'Teilen' }],
  [{ a: 'bltext', i: 'text', t: 'Text' }, { a: 'blschrift', t: `Schriftgröße: ${punkte()} Punkt`, html: `<b class="schriftzeichen">${punkte()}<small>pt</small></b>` }, { a: 'blfoto', i: 'kamera', t: 'Foto' }, { a: 'bldatei', i: 'hinein', t: 'Import' }, { a: 'blgerade', i: 'gerade', t: 'Gerade ziehen' }, { a: 'bllesen', i: 'lesen', t: 'Text lesen' }, { a: 'markieren', i: 'marker', t: 'Markieren' }, { a: 'sprechen', i: 'mikro', t: 'Sprechen' }, { a: 'bldrucken', i: 'drucker', t: 'Drucken' }, { a: 'blansicht', t: 'Ansicht des Blatts', html: '<b class="schriftzeichen">A··A</b>' }],
  [{ a: 'blweg', i: 'blattweg', t: 'Blatt wegwerfen', rot: true }]] : [[{ a: 'blneu', i: 'plus', t: 'Neues Blatt' }, { a: 'bldatei', i: 'hinein', t: 'Import' }]]);
TUN.blnach = (e) => { const l = da(), b = l[l.indexOf(blatt()) + +e.dataset.n]; if (!b) return; S.blatt = b.id; S.stueck = ''; buehne.zeig(); };
/** Schmal: alle Blätter im Fenster, antippen wählt, ziehen ordnet */
TUN.blalle = () => fenster('Alle Blätter', `<div id="blalle">${vorschauen(da(), blatt())}</div>`, { fokus: false });
document.addEventListener('input', (e) => { const x = e.target.closest?.('#papier [data-st]'); if (!x) return; const b = blatt(), s = b.st.find((y) => y.id === x.dataset.st); const alt = s.t; s.t = e.target.innerText.replace(/\n$/, ''); if (b.mk) { M.textNeu(b, s.id, alt, s.t); M.zeichnen(); } gesichert(b, false); });
document.addEventListener('focusin', (e) => { const x = e.target.closest?.('#papier [data-st]'); if (x) waehle(x.dataset.st); });
document.addEventListener('focusout', (e) => { if (!e.target.matches?.('#papier .bt')) return; const m = $('.nbmini[aria-pressed=true]'), b = blatt(); if (m && b && !m.querySelector('img')) m.textContent = b.st.filter((s) => s.a === 't').map((s) => s.t).join('\n').slice(0, 140) || 'leer'; const p = $('#papier'); if (p && e.target.getBoundingClientRect().bottom > p.getBoundingClientRect().bottom + 2) toast('Der Text ist länger als das Blatt.', 'Rest auf ein neues Blatt', () => umbrechen(e.target.closest('[data-st]')?.dataset.st || S.stueck)); });
const waehle = (id) => { S.stueck = id; for (const e of $$('#papier .st')) e.classList.toggle('an', e.dataset.st === id); buehne.mik?.(); punkteZeigen(); };
TUN.blstweg = (e) => { const b = blatt(), i = b.st.findIndex((s) => s.id === e.dataset.id), s = b.st[i]; b.st.splice(i, 1); const mk = M.mitStueck(b, s.id); S.stueck = ''; gesichert(b); buehne.zeig(); toast(s.a === 'b' ? 'Bild entfernt.' : 'Text entfernt.', 'Rückgängig', () => { b.st.splice(i, 0, s); M.wiederDazu(b, mk); gesichert(b); buehne.zeig(); }); };
/* ---------- Schriftgröße: neben dem T klappt eine Reihe zur Seite auf. Sie gilt für das gewählte Textfeld und für alle, die danach kommen. ---------- */
const GROESSEN = [6, 8, 10, 12, 14, 16, 18, 24, 32], textStueck = () => { const s = stueck(); return s?.a === 't' ? s : null; };
/** Die Größe des gewählten Textfelds; ist keins gewählt, die gemerkte */
function punkte() { const s = textStueck(), b = blatt(); return s ? s.gr || (istKopf(b, s) ? 24 : 15) : Z.wahl.blSchrift || 15; }
function punkteZeigen() { const n = punkte(); for (const x of $$('#sgseite [data-gr]')) x.setAttribute('aria-pressed', +x.dataset.gr === n); const k = $('#sgk [data-a=blschrift]'); if (!k) return; const t = `Schriftgröße: ${n} Punkt`; k.querySelector('b').firstChild.data = n; k.querySelector('span').textContent = t; k.setAttribute('aria-label', t); }
export function schriftAuf() { const n = punkte(); seiteAuf('blschrift', 'Schriftgröße in Punkt', GROESSEN.map((x) => `<button type="button" data-a="blgr" data-gr="${x}" aria-pressed="${x === n}" aria-label="${x} Punkt">${x}</button>`).join('')); }
TUN.blschrift = () => { if (!seiteZu('blschrift')) schriftAuf(); };
TUN.blgr = (e) => {
  const gr = +e.dataset.gr, s = textStueck(), b = blatt(); Z.wahl.blSchrift = gr; merke('wahl');
  if (s) { s.gr = gr; gesichert(b); const t = $(`#papier [data-st="${s.id}"] .bt`); if (t) { t.classList.remove('kopfzeile'); t.style.fontSize = `${(gr * PUNKT).toFixed(4)}cqw`; } if (b.mk) M.zeichnen(); } punkteZeigen();
};
const blattWeg = (b) => { const offen = b === blatt(), neu = () => { buehne.zeig(); if ($('#blalle')) { $('#blalle').innerHTML = vorschauen(da(), blatt()); NACH.bilder($('#blalle')); } }; b.weg = Date.now(); gesichert(b); if (offen) { S.stueck = ''; S.blatt = ''; } neu(); toast('Blatt weggeworfen.', 'Rückgängig', () => { delete b.weg; if (offen) S.blatt = b.id; gesichert(b); neu(); }); };
TUN.blweg = () => blattWeg(blatt()); WERFEN.blaetter = (k) => { const b = Z.blaetter.find((x) => x.id === k); if (b) blattWeg(b); };

/* ---------- Messen: so, wie es auf dem Blatt steht ---------- */
/** Ein unsichtbares Blatt in fester Breite; dort wird umbrochen und gemessen. */
async function messblatt(b, tun) { await document.fonts.load('16px Notizblatt'); const w = document.createElement('div'); w.className = 'messblatt'; w.innerHTML = `<div class="papier">${b.st.map((s, i) => `<div class="st" data-i="${i}" style="${stelle(s)}">${s.a === 't' ? inhalt(s, i) : ''}</div>`).join('')}</div>`; document.body.append(w); try { return tun(w.firstChild); } finally { w.remove(); } }
/** Die Zeilen eines Texts, wie der Browser sie umbricht: [{ t, von (Stelle im Text), oben, unten, links }] in Punkten des Messblatts. */
function zeilen(e, ende = Infinity) { const aus = [], r = document.createRange(), n = e.firstChild; if (!n) return aus; const t = n.data; let z = null; for (let i = 0; i < t.length;) { const l = String.fromCodePoint(t.codePointAt(i)).length; if (t[i] === '\n') { z = null; i++; continue; } r.setStart(n, i); r.setEnd(n, i + l); const k = r.getClientRects(), q = k[k.length - 1]; if (q && (!z || (q.width && q.top > z.unten - 2))) { if (q.top > ende) break; aus.push(z = { t: '', von: i, oben: q.top, unten: q.bottom, links: q.left }); } if (z) z.t += t.slice(i, i + l); i += l; } return aus; }
/** Teilt einen Text auf Blätter auf → [Text je Blatt]. st: Lage und Art des ersten Stücks. Gemessen wird je Blatt nur, was darauf passen kann, und zwischen den Blättern kommt die Oberfläche dran:
 * so dauert ein langer Text nur länger und hält nichts an. weiter(nr) → false bricht ab (→ null). */
async function aufteilen(t, st, weiter = () => true) {
  await document.fonts.load('16px Notizblatt'); const w = document.createElement('div'); w.className = 'messblatt'; const aus = [], r = document.createRange(); let ab = 0, erst = true, zeit = performance.now();
  const blattVoll = (stueck, s) => {   /* → Stelle, an der die erste Zeile beginnt, die nicht mehr aufs Blatt passt; -1: alles passt */
    w.innerHTML = `<div class="papier">${s.kopf ? '' : '<div class="st"></div>'}<div class="st" style="${stelle(s)}"><div class="bt ${s.kopf ? 'kopfzeile' : ''}" ${groesse(s)}></div></div></div>`; const e = w.querySelector('.bt'); e.textContent = stueck; const n = e.firstChild; if (!n) return -1; const u = w.firstChild.getBoundingClientRect(), rand = u.top + u.height * 0.955, L = stueck.length;
    if (e.getBoundingClientRect().bottom <= rand) return -1;
    const zeichen = (i) => { while (i < L && (stueck[i] === '\n' || (stueck.charCodeAt(i) & 0xfc00) === 0xdc00)) i++; return i; };
    const drunter = (i) => { i = zeichen(i); if (i >= L) return true; r.setStart(n, i); r.setEnd(n, Math.min(L, i + ((stueck.charCodeAt(i) & 0xfc00) === 0xd800 ? 2 : 1))); const k = r.getClientRects(), q = k[k.length - 1]; return !!q && q.bottom > rand; };
    let u0 = 0, o = L; while (u0 < o) { const m = (u0 + o) >> 1; if (drunter(m)) o = m; else u0 = m + 1; } const i = zeichen(u0); return i >= L ? -1 : i;
  };
  document.body.append(w); try { while (ab < t.length) {
    const s = erst ? st : { x: 7, y: 6, b: 86, kopf: st.kopf, gr: st.gr }; let n = 6000, stueck, i; do { stueck = t.slice(ab, ab + n); i = blattVoll(stueck, s); n *= 4; } while (i < 0 && ab + stueck.length < t.length && stueck.length < 400000);
    if (i === 0 && !(erst && st.y > 6)) i = Math.max(1, stueck.search(/\n/)); const e = i < 0 ? stueck.length : i; aus.push(t.slice(ab, ab + e).trimEnd()); ab += e; if (t[ab] === '\n') ab++; erst = false;
    if (performance.now() - zeit > 40) { w.remove(); await luftHolen(); if (!weiter(aus.length)) return null; document.body.append(w); zeit = performance.now(); }
  } } finally { w.remove(); } return aus;
}
const istKopf = (b, s) => s === b.st[0] && !s.klein && !s.gr;
/** Legt die Teile hinter dem Blatt b an, in ihrer Reihenfolge. */
function dahinter(b, teile, klein, gr) { const l = da(), n = l[l.indexOf(b) + 1], o = platz(b), jetzt = Date.now(), schritt = n ? (platz(n) - o) / (teile.length + 1) : 1; return teile.map((t, i) => { const s = { id: neueId(), a: 't', x: 7, y: 6, b: 86, t, ...(klein ? { klein: 1 } : {}), ...(gr ? { gr } : {}) }, x = { id: neueId(), st: [s], neu: jetzt, geaendert: jetzt, o: n ? o + schritt * (i + 1) : Math.max(jetzt, o) + i + 1 }; Z.blaetter.push(x); return { b: x, st: s.id }; }); }
/** Was unter den Blattrand ragt, kommt auf neue Blätter. */
const umbrechen = einmal(async (id) => {
  const b = blatt(), s = b?.st.find((x) => x.id === id); if (!s) return; const vorher = s.t, teile = await mitStand('Rest auf neue Blätter', (weiter) => aufteilen(vorher, { ...s, kopf: istKopf(b, s) }, weiter)); if (!teile || teile.length < 2 || s.t !== vorher) return buehne.zeig();
  const klein = !istKopf(b, s); s.t = teile[0]; if (!s.t) b.st = b.st.filter((x) => x !== s); const neu = dahinter(b, teile.slice(1), klein, s.gr); M.verteilen(b, s.id, vorher, teile, [{ b, st: s.id }, ...neu]); gesichert(b); buehne.zeig();
});
/** Zeigt nach einem Augenblick, wie weit es ist, mit „Abbrechen“. tun(weiter, stand) bekommt die Frage, ob es weitergehen soll. → Ergebnis oder null (abgebrochen) */
async function mitStand(wort, tun) {
  let ab = false, offen = false, fertig = false; const beginn = performance.now(), stand = (t) => { if (ab || fertig || performance.now() - beginn < 350) return; if (!offen) { offen = true; fenster(wort, '<p role="status" id="blstand"></p><div class="reihe"><button type="button" class="knopf hell" data-a="zu">Abbrechen</button></div>', { zu: () => { if (!fertig) ab = true; } }); } const e = $('#blstand'); if (e) e.textContent = t; };
  try { const r = await tun((n, t) => { stand(t || `Blatt ${n} …`); return !ab; }, stand); return ab ? null : r; } finally { fertig = true; if (offen && !ab) zu(); }
}
/** Text unter das Vorhandene; was nicht mehr passt, läuft auf neue Blätter. Gespeichert wird erst, wenn alles verteilt ist. mehr.klein: ganz in Textgröße (aus einer Datei) */
async function textEin(t, { klein = false, weiter } = {}) {
  let b = blatt(), y = frei(); if (!b || y > 85) y = 6; const neu = !b || (y === 6 && b.st.some((s) => s.a === 'b' || s.t.trim())), leer = !neu && istLeer(b); if (leer) y = 6; const { gr } = klein ? {} : grWahl(), st = { x: 7, y, b: 86, kopf: !klein && !gr && (neu || leer), gr };
  const teile = await aufteilen(t, st, weiter); if (!teile) return null; if (neu) b = neuesBlatt(); else if (leer) b.st = []; const s = { id: neueId(), a: 't', x: 7, y, b: 86, t: teile[0] || '', ...(klein ? { klein: 1 } : {}), ...(gr ? { gr } : {}) }; if (s.t || teile.length < 2) { b.st.push(s); S.stueck = s.id; } if (teile.length > 1) dahinter(b, teile.slice(1), klein || !st.kopf, gr); gesichert(b); buehne.zeig(); return s;
}

/** Ein neues Blatt mit diesem Text (Befehl am Mikrofon). */
export const aufNeuesBlatt = (t) => { neuesBlatt(); return textEin(t); };

/* ---------- Bilder und Dateien ---------- */
export async function bildAblegen(c, mehr = {}) { const { alsJpeg } = await import('./scan.mjs'), id = neueId(); await dateiRein(id, { blob: await alsJpeg(c), name: 'Bild.jpg', neu: Date.now() }); return { bild: id, v: c.height / c.width, ...mehr }; }
function bildDazu(d, { x = 7, y, b = 60 } = {}) {   /* passt es nicht mehr unter das Vorhandene, wird es kleiner; bleibt zu wenig Platz, kommt es auf ein neues Blatt */
  const vorgabe = y !== undefined; if (!vorgabe) y = frei(); b = Math.min(b, 100 - x); const h = () => (b * d.v) / HOCH; if (!vorgabe && h() > 97 - y) { if (97 - y < 35) { neuesBlatt(); y = 4; } b = Math.min(b, ((97 - y) * HOCH) / d.v); } else if (y + h() > 98) { b = Math.min(b, (94 * HOCH) / d.v); y = Math.max(2, 98 - h()); }
  const s = { id: neueId(), a: 'b', x, y, b, ...d }; aktuell().st.push(s); S.stueck = s.id; return s;
}
const VIEL = 20, HOECHSTENS = 200000;
const quelltext = async (t, name, weiter, stand) => {   /* ein Text aus einer Datei; wird er sehr lang, erst fragen */
  t = t.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').trimEnd(); const gekuerzt = t.length > HOECHSTENS; if (gekuerzt) t = t.slice(0, HOECHSTENS); if (!t.trim()) return 0; const n = Math.ceil(Math.max(t.length / 2300, (t.match(/\n/g) || []).length / 36));
  if (n > VIEL && !(await frage('Import', `„${name}“ ist lang: Das werden etwa ${n} Blätter.${gekuerzt ? ' Mehr geht nicht auf einmal, der Rest der Datei bleibt weg.' : ''}`, 'Importieren', 'Abbrechen', ''))) return null; stand('Wird verteilt …'); return (await textEin(t, { klein: true, weiter })) ? 1 : null;
};
/** Dateien aufs Blatt. Jede wird erst ganz gelesen und dann auf einmal abgelegt; wer abbricht, behält nichts Halbes. */
export const dateienRein = einmal(async (l, ort = {}) => {
  const [{ lesen }, E] = await Promise.all([import('./scan.mjs'), import('./einlesen.mjs')]); let n = 0, hinweis = '';
  for (const f of l) { const name = f.name || 'Datei', bilder = []; try {
    const bytes = new Uint8Array(await f.arrayBuffer()), art = E.artVon(name, f.type || '', bytes); let ging = 1;
    if (art === 'pdf') { const D = await import('./dokument.mjs'), seiten = []; ging = await mitStand('Import', async (weiter, stand) => { stand('PDF wird geöffnet …'); await D.pdfLesen(bytes, async (c, text, nr, von, worte) => { const d = await bildAblegen(c, text ? { text, worte } : {}); bilder.push(d.bild); seiten.push(d); await luftHolen(); return weiter(nr, `Seite ${nr} von ${von} …`); }); return 1; }); if (ging) seitenDazu(seiten, ort); }
    else if (art === 'word' || art === 'html') { const w = art === 'word' ? await (await import('./dokument.mjs')).wordLesen(bytes) : E.htmlLesen(E.alsText(bytes, true)); if (!w.text && !w.bilder.length) { toast(`In „${name}“ steht kein lesbarer Text.`); continue; }
      if (w.text) ging = await mitStand('Import', (weiter, stand) => quelltext(w.text, name, weiter, stand)); if (ging) for (const b of w.bilder.slice(0, 30)) try { const c = await lesen(b, 1600), d = await bildAblegen(c); if (frei() > 70) neuesBlatt(); bildDazu(d); buehne.zeig(); } catch { /* ein Bildformat, das der Browser nicht kennt */ }
      if (ging && w.baut && w.text.length < 400 && bytes.length > 20000) hinweis = 'Diese Webseite baut sich erst beim Öffnen auf. Übernommen ist nur, was fest darin steht.'; }
    else if (art === 'text') { ging = await mitStand('Import', (weiter, stand) => quelltext(E.alsText(bytes), name, weiter, stand)); if (ging === 0) { toast(`„${name}“ ist leer.`); continue; } }
    else if (art === 'bild') bildDazu(await bildAblegen(await lesen(f, 1800)), { b: 50, ...(n ? {} : ort) });
    else { toast(art === 'altword' ? 'Dieses alte Word-Format kann ich nicht lesen. Speichere es in Word als .docx oder PDF.' : `„${name}“ kann ich nicht öffnen. Es gehen PDF, Word (.docx), Bilder, Text und Webseiten.`); continue; }
    if (ging === null) { for (const b of bilder) await dateiWeg(b); toast('Import abgebrochen.'); break; } n++;
  } catch (e) { console.warn(e); for (const b of bilder) await dateiWeg(b).catch(() => {}); toast(/password/i.test(e?.name) ? `„${name}“ ist mit einem Passwort geschützt.` : `„${name}“ ließ sich nicht öffnen.`); } }
  if (n) { gesichert(aktuell()); buehne.zeig(); if (hinweis) toast(hinweis); } return n;
});
/** Die Seiten einer PDF: eine einzelne kommt unter das Vorhandene, mehrere bekommen je ein eigenes Blatt. */
function seitenDazu(seiten, ort) {
  const erst = blatt(); if (seiten.length === 1 && erst && !istLeer(erst)) { bildDazu(seiten[0], { b: 70, ...ort }); return; }
  let erstes = ''; const jetzt = Date.now(); seiten.forEach((d, i) => { const st = [{ id: neueId(), a: 'b', x: 0, y: 0, b: Math.min(100, (100 * HOCH) / d.v), ...d }]; if (!i) erstes = neuesBlatt(st).id; else Z.blaetter.push({ id: neueId(), st, neu: jetzt + i, geaendert: jetzt }); }); S.blatt = erstes; S.stueck = '';
}
TUN.bldatei = () => $('#blattdatei').click();
$('#blattdatei').addEventListener('change', async (e) => { const l = [...e.target.files]; e.target.value = ''; if (S.ansicht !== 'blatt') buehne.geh('blatt'); await dateienRein(l); });
document.addEventListener('dragover', (e) => { if (S.ansicht === 'blatt' && e.dataTransfer?.types.includes('Files')) { e.preventDefault(); $('#papier')?.classList.add('ziel'); } }); document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('#papier')?.classList.remove('ziel'); });
document.addEventListener('drop', (e) => { if (S.ansicht !== 'blatt' || !e.dataTransfer?.files.length) return; e.preventDefault(); const p = $('#papier'); p?.classList.remove('ziel'); const r = p?.getBoundingClientRect(); dateienRein([...e.dataTransfer.files], r ? { x: Math.max(0, Math.min(60, ((e.clientX - r.left) / r.width) * 100)), y: Math.max(0, Math.min(80, ((e.clientY - r.top) / r.height) * 100)) } : {}); });
document.addEventListener('paste', (e) => { if (S.ansicht !== 'blatt' || $('.fenster')) return; const l = [...(e.clipboardData?.files || [])]; if (l.length) { e.preventDefault(); dateienRein(l); } });

/* ---------- Foto gerade ziehen, Text lesen ---------- */
let F = null;   /* { c: Foto, ecken, gefunden, filter, aus: fertige Leinwand, wohin(leinwand, angaben), zeigt: 'aus' | 'ecken' } */
/** Fenster für ein Foto. wohin.auf(leinwand, { ecken, filter }) und wohin.text(text) bekommen das Ergebnis; wort: Beschriftung des Hauptknopfs. */
export async function fotoFenster(c, wohin, { ecken = null, filter = 'farbe', lies = false } = {}) {
  const f = F = { c, wohin, filter, ecken, zeigt: 'aus' }; fenster('Foto gerade ziehen', '<div class="tisch" id="tisch"><p class="leer hell">Das Blatt wird gesucht …</p></div><div id="fotounten"></div>', { zu: () => { if (F === f) F = null; }, fokus: false });
  const M = await import('./scan.mjs'); if (!ecken) { try { f.gefunden = await M.blattFinden(c); f.ecken = f.gefunden.ecken; if (!f.gefunden.sicher && f.gefunden.quelle !== 'ganz') f.zeigt = 'ecken'; } catch (e) { console.warn(e); f.ecken = [[0, 0], [c.width, 0], [c.width, c.height], [0, c.height]]; f.gefunden = { sicher: false, quelle: 'ganz' }; } } if (F !== f) return;
  f.filter = f.gefunden?.quelle === 'ganz' && !lies ? 'original' : filter; await fotoZeigen(); if (lies && f.zeigt === 'aus') TUN.fotolesen();
}
async function fotoZeigen() {
  const f = F, M = await import('./scan.mjs'); if (!f) return; if (f.zeigt === 'aus') f.aus = await M.geradeZiehen(f.c, f.ecken, f.filter); if (F !== f || !$('#tisch')) return; const t = $('#tisch'); t.innerHTML = ''; const c = f.zeigt === 'aus' ? f.aus : f.c; c.className = 'fotobild'; t.append(c);
  if (f.zeigt === 'ecken') { const s = document.createElement('div'); s.className = 'eckenfeld'; s.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon/></svg>${f.ecken.map((_, i) => `<button type="button" class="ecke" data-ecke="${i}" aria-label="Ecke ${['oben links', 'oben rechts', 'unten rechts', 'unten links'][i]}"></button>`).join('')}`; t.append(s); eckenStellen(); new ResizeObserver(eckenStellen).observe(c); }
  const satz = f.zeigt === 'ecken' ? (f.gefunden && !f.gefunden.sicher && f.gefunden.quelle !== 'ganz' ? 'Ich bin mir nicht sicher. Zieh die Ecken auf den Blattrand.' : 'Zieh die Ecken auf den Blattrand.') : f.gefunden?.quelle === 'ganz' ? 'Kein Blattrand gefunden, das ganze Foto bleibt.' : f.wie === 'hand' ? 'Nach deinen Ecken gerade gezogen.' : f.gefunden?.sicher ? 'Automatisch gerade gezogen.' : '';
  $('#fotounten').innerHTML = `${satz ? `<p class="klein">${satz}</p>` : ''}${f.text !== undefined && f.zeigt === 'aus' ? `<textarea class="feld" id="fototext" aria-label="Gelesener Text">${esc(f.text)}</textarea>` : ''}${f.zeigt === 'aus' ? `<div class="chips">${[['farbe', 'Farbe'], ['dokument', 'Grau'], ['sw', 'Schwarzweiß'], ['original', 'Wie fotografiert']].map(([k, n]) => `<button type="button" class="chip" data-a="fotofilter" data-k="${k}" aria-pressed="${f.filter === k}">${n}</button>`).join('')}</div>` : ''}<div class="reihe">${f.zeigt === 'ecken' ? '<button type="button" class="knopf" data-a="fotoziehen">Gerade ziehen</button>' : `<button type="button" class="knopf" data-a="fotoauf">${f.wohin.wort || 'Auf das Blatt'}</button>${f.text === undefined ? (f.wohin.text ? '<button type="button" class="knopf hell" data-a="fotolesen">Text lesen</button>' : '') : '<button type="button" class="knopf hell" data-a="fototextauf">Nur den Text</button>'}<button type="button" class="knopf hell" data-a="fotoecken">Ecken ändern</button>`}</div>`;
}
function eckenStellen() { const f = F, s = $('.eckenfeld'), c = $('.fotobild'); if (!f || !s || !c) return; Object.assign(s.style, { left: c.offsetLeft + 'px', top: c.offsetTop + 'px', width: c.offsetWidth + 'px', height: c.offsetHeight + 'px' }); s.querySelector('polygon').setAttribute('points', f.ecken.map(([x, y]) => `${(x / f.c.width) * 100},${(y / f.c.height) * 100}`).join(' ')); $$('.ecke', s).forEach((e, i) => { e.style.left = (f.ecken[i][0] / f.c.width) * 100 + '%'; e.style.top = (f.ecken[i][1] / f.c.height) * 100 + '%'; }); }
TUN.fotofilter = (e) => { F.filter = e.dataset.k; fotoZeigen(); }; TUN.fotoecken = () => { F.zeigt = 'ecken'; fotoZeigen(); };
TUN.fotoziehen = async () => { const { skript } = await import('./scan.mjs'); await skript('scan/scan-bild.js'); const o = window.WFP.ScanBild.sortiere(F.ecken); if (!window.WFP.ScanBild.taugt(o, F.c.width, F.c.height)) return toast('So ergeben die Ecken kein Blatt.'); F.ecken = o; F.zeigt = 'aus'; F.gefunden = null; F.wie = 'hand'; delete F.text; delete F.worte; if (F.filter === 'original') F.filter = 'farbe'; fotoZeigen(); };
TUN.fotolesen = async () => { const f = F, u = $('#fotounten'); u.innerHTML = '<p class="leer" role="status">Der Text wird gelesen … Beim ersten Mal dauert es etwas länger.</p>'; try { const M = await import('./scan.mjs'), q = f.filter === 'original' ? await M.geradeZiehen(f.c, f.ecken, 'farbe') : f.aus, worte = [], t = await M.textLesen(q, worte); if (F !== f) return; f.worte = worte; if (!t) { toast('Darauf habe ich keinen Text gefunden.'); return fotoZeigen(); } f.text = t; } catch (e) { console.warn(e); toast('Der Text ließ sich nicht lesen.'); } if (F === f) fotoZeigen(); };
TUN.fotoauf = async (e) => { const f = F; if (f.fertig) return; f.fertig = true; e.disabled = true; e.textContent = 'Einen Moment …'; const t = $('#fototext')?.value ?? f.text; f.wohin.auf(f.aus, { ecken: f.ecken, filter: f.filter, ...(t ? { text: t } : {}), ...(f.worte?.length ? { worte: f.worte } : {}) }); }; TUN.fototextauf = () => F.wohin.text($('#fototext').value);
/** Aufs Blatt: das gerade Bild, daneben das Foto selbst, damit sich die Ecken später noch ändern lassen. */
const aufsBlatt = (roh, ersetzt) => ({ async auf(c, d) { const n = await bildAblegen(c, { roh, ...d }), s = ersetzt, [B, H] = d.ecken?.[2] || [], ganz = JSON.stringify(d.ecken) === JSON.stringify([[0, 0], [B, 0], [B, H], [0, H]]), gleich = s && ((roh === s.bild && ganz) || (roh === s.roh && JSON.stringify(d.ecken) === JSON.stringify(s.ecken))); zu();   /* gleich: derselbe Ausschnitt, die Markierungen sitzen noch richtig */
  if (s) { const b = blatt(), weg = gleich ? [] : M.mitStueck(b, s.id); Object.assign(s, n, d.text ? {} : { text: undefined }, d.worte || gleich ? {} : { worte: undefined }); if (weg.length) { M.vergiss(b.id); setTimeout(() => toast('Das Bild ist neu zugeschnitten. Seine Markierungen passten nicht mehr und sind weg.')); } } else bildDazu(n); gesichert(aktuell()); if (S.ansicht !== 'blatt') buehne.geh('blatt'); else buehne.zeig(); }, async text(t) { zu(); if (S.ansicht !== 'blatt') buehne.geh('blatt'); await textEin(t); toast('Der gelesene Text steht auf dem Blatt.'); } });
TUN.blfoto = () => $('#blattfoto').click();
$('#blattfoto').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const M = await import('./scan.mjs'), c = await M.lesen(f), id = neueId(); await dateiRein(id, { blob: await M.alsJpeg(c, 0.9), name: 'Foto.jpg', neu: Date.now() }); fotoFenster(c, aufsBlatt(id)); } catch (x) { console.warn(x); toast('Dieses Foto ließ sich nicht öffnen.'); } });
async function mitBild(lies) { const b = blatt(), s = stueck()?.a === 'b' ? stueck() : b?.st.filter((x) => x.a === 'b').at(-1); if (!s) return toast(lies ? 'Leg zuerst ein Foto auf das Blatt.' : 'Leg zuerst ein Foto auf das Blatt, dann ziehe ich es gerade.'); const M = await import('./scan.mjs'), alt = lies ? null : s.roh && await datei(s.roh), d = alt || await datei(s.bild); if (!d) return toast('Dieses Bild fehlt im Speicher.'); const c = await M.lesen(d.blob);
  const ganz = [[0, 0], [c.width, 0], [c.width, c.height], [0, c.height]]; fotoFenster(c, aufsBlatt(alt ? s.roh : s.bild, s), lies ? { ecken: ganz, filter: 'original', lies: true } : alt && s.ecken ? { ecken: s.ecken, filter: s.filter } : {}); }
TUN.blgerade = () => mitBild(false); TUN.bllesen = () => mitBild(true);

/* ---------- Hinaus ---------- */
const HAUPT = [11 / 255, 49 / 255, 84 / 255], TINTE = [20 / 255, 39 / 255, 58 / 255];
/** Alles, was auf einem Blatt steht, mit Lage in Teilen der Blattbreite, in der Reihenfolge des Blatts. */
async function ausmessen(b) { const st = [], B = await import('./scan.mjs'); if (M.hatMarken(b)) await M.baustein(); const [lagen, mk] = await messblatt(b, (p) => { const r = p.getBoundingClientRect(); return [[...p.children].map((e, i) => { const t = e.querySelector('.bt'); if (!t) return null; const g = parseFloat(getComputedStyle(t).fontSize) / r.width; return zeilen(t, r.bottom).map((z) => ({ t: z.t.trimEnd(), x: (z.links - r.left) / r.width, y: ((z.oben + z.unten) / 2 - r.top) / r.width + g * 0.36, g, farbe: t.classList.contains('kopfzeile') ? HAUPT : TINTE })); }), M.ausgabe(b, p)]; });
  for (const [i, s] of b.st.entries()) { if (s.a === 't') st.push(...lagen[i].filter((z) => z.t)); else { const d = await datei(s.bild); if (d) { const blob = d.blob.type === 'image/jpeg' ? d.blob : await B.alsJpeg(await B.lesen(d.blob)); st.push({ blob, bytes: new Uint8Array(await blob.arrayBuffer()), x: s.x / 100, y: (s.y / 100) * HOCH, b: s.b / 100, h: (s.b / 100) * s.v }); } } } return { stuecke: st, mk }; }
const gelesen = (b) => [...b.st].sort((x, y) => x.y - y.y || x.x - y.x);
async function machen(art, blaetter) {
  if (art === 'txt') return new Blob(['\uFEFF' + blaetter.map((b) => gelesen(b).map((s) => (s.a === 't' ? s.t : s.text || '')).filter((t) => t.trim()).join('\n\n')).join('\n\n')], { type: 'text/plain;charset=utf-8' });
  const D = await import('./dokument.mjs'); if (art === 'pdf') { const seiten = await Promise.all(blaetter.map(ausmessen)), { blob, ersetzt } = await D.pdfSchreiben(seiten, titel(blaetter[0])); if (ersetzt) toast(`${ersetzt} Zeichen (zum Beispiel Smileys) gibt es in der PDF-Schrift nicht, dort steht ein Fragezeichen.`); return blaetter.some(M.hatMarken) ? new Blob([await M.inPdf(await blob.arrayBuffer(), seiten.map((s) => s.mk))], { type: 'application/pdf' }) : blob; }
  if (art === 'docx') { const seiten = []; for (const b of blaetter) { const l = []; for (const s of gelesen(b)) { if (s.a === 't') { if (s.t.trim()) l.push({ text: s.t, gross: istKopf(b, s), gr: s.gr }); } else { const d = await datei(s.bild); if (d) l.push({ bild: new Uint8Array(await d.blob.arrayBuffer()), breite: Math.min(1, s.b / 100), hoehe: Math.min(1, s.b / 100) * s.v }); if (s.text) l.push({ text: s.text }); } } seiten.push(l); } return D.wordSchreiben(seiten, titel(blaetter[0])); }
  const Bild = await import('./scan.mjs'), c = Bild.leinwand(1654, 2339), x = c.getContext('2d'), B = c.width, { stuecke, mk } = await ausmessen(blaetter[0]); x.fillStyle = '#fff'; x.fillRect(0, 0, B, c.height); for (const o of stuecke) { if (o.blob) { const i = await createImageBitmap(o.blob); x.drawImage(i, o.x * B, o.y * B, o.b * B, o.h * B); } else { x.font = `${o.g * B}px Notizblatt`; x.fillStyle = `rgb(${o.farbe.map((v) => Math.round(v * 255))})`; x.fillText(o.t, o.x * B, o.y * B); } } M.aufLeinwand(x, B, mk); return Bild.alsJpeg(c, 0.9);
}
const ARTEN = [['pdf', 'PDF'], ['docx', 'Word (DOCX)'], ['txt', 'Text (TXT)'], ['jpg', 'Bild (JPG)']];
const wahl = (t, a) => { const n = da().length; fenster(t, `${n > 1 ? `<div class="chips arten"><label class="chip"><input type="radio" name="wieviel" value="1" checked> Dieses Blatt</label><label class="chip"><input type="radio" name="wieviel" value="n"> Alle ${n} Blätter</label></div>` : ''}<div class="chips gross">${ARTEN.map(([k, w]) => `<button type="button" class="chip" data-a="${a}" data-k="${k}">${w}</button>`).join('')}</div><p class="klein" role="status" id="ausgabestand"></p>`, { fokus: false }); };
TUN.blspeichern = () => wahl('Speichern als', 'blhinaus'); TUN.blteilen = () => wahl('Teilen', 'blhinaus2');
/** Was Word und Text nicht aufnehmen, sagt die App vorher. */
async function hinaus(k, teilen) { const alle = $('[name=wieviel]:checked')?.value === 'n' && k !== 'jpg', l = alle ? da() : [blatt()]; if ((k === 'docx' || k === 'txt') && l.some(M.hatMarken)) { const wort = k === 'docx' ? 'Word' : 'Text'; if (!(await frage(wort, `Markierungen, Gemaltes und Notizen kommen nicht mit in die ${wort}-Datei. In der PDF sind sie drin.`, 'Trotzdem weiter', 'Abbrechen', ''))) return; wahl(teilen ? 'Teilen' : 'Speichern als', teilen ? 'blhinaus2' : 'blhinaus'); }
  $('#ausgabestand').textContent = 'Wird vorbereitet …'; try { const b = await machen(k, l), n = dateiName(l[0], k); if (teilen) { const r = await herausgeben(b, n); if (r === 'geladen') toast('Hier lässt sich nichts teilen. Die Datei liegt bei den Downloads.'); } else if (await herunter(b, n) === 'gespeichert') toast('Gespeichert.'); zu(); if (k === 'jpg' && l.some(M.hatNotizen)) toast('Im Bild steht nur der Notizzettel. In der PDF ist auch sein Text drin.'); } catch (e) { console.error(e); if ($('#ausgabestand')) $('#ausgabestand').textContent = 'Das hat nicht geklappt.'; } }
TUN.blhinaus = (e) => hinaus(e.dataset.k, false); TUN.blhinaus2 = (e) => hinaus(e.dataset.k, true);
TUN.bldrucken = async () => { const b = blatt(); if (android()) { try { await drucken([await machen('jpg', [b])], titel(b)); } catch (e) { console.warn(e); toast('Das Drucken ging nicht. Speichere das Blatt als PDF und drucke es von dort.'); } return; } let d = $('#druck'); if (!d) { d = document.createElement('div'); d.id = 'druck'; document.body.append(d); } const { mk } = await ausmessen(b); d.innerHTML = `<div class="papier">${b.st.map((s, i) => `<div class="st" style="${stelle(s)}">${inhalt(s, i)}</div>`).join('')}${M.alsZeichnung(mk)}</div>`; NACH.bilder(d); await Promise.all($$('img', d).map(async (i) => { i.src = await adresse(i.dataset.bild); await i.decode().catch(() => {}); })); await document.fonts.load('16px Notizblatt'); document.body.classList.add('druck-einzel'); print(); };
addEventListener('afterprint', () => { document.body.classList.remove('druck-einzel'); $('#druck')?.replaceChildren(); });

/* ---------- Schieben ---------- */
export function blattZiehen(ev, zug) {
  const e = ev.target.closest('[data-ecke]'); if (e) { ev.preventDefault(); const f = F, i = +e.dataset.ecke, r = $('.fotobild').getBoundingClientRect(), p = f.ecken[i].slice(); zug({ bewege: (dx, dy) => { f.ecken[i] = [Math.max(0, Math.min(f.c.width, p[0] + (dx / r.width) * f.c.width)), Math.max(0, Math.min(f.c.height, p[1] + (dy / r.height) * f.c.height))]; eckenStellen(); } }); return true; }
  const x = ev.target.closest('#papier [data-st]'); if (!x) { if (ev.target.closest('#papier') && S.stueck) { waehle(''); document.activeElement?.blur?.(); } return false; } waehle(x.dataset.st); const b = blatt(), s = b.st.find((y) => y.id === x.dataset.st), r = $('#papier').getBoundingClientRect(), { x: sx, y: sy, b: sb } = s, fertig = () => { gesichert(b); buehne.mik?.(); };
  if (ev.target.closest('[data-breite]')) { ev.preventDefault(); zug({ bewege: (dx) => { s.b = Math.max(10, Math.min(100 - s.x, sb + (dx / r.width) * 100)); x.style.width = s.b + '%'; if (b.mk) M.zeichnen(); }, ab() { s.b = sb; x.style.width = sb + '%'; if (b.mk) M.zeichnen(); }, ende: fertig }); return true; }
  if (ev.target.closest('[data-griff]') || (s.a === 'b' && !ev.target.closest('button'))) { ev.preventDefault(); const h = (x.offsetHeight / r.height) * 100; zug({ bewege: (dx, dy) => { s.x = Math.max(0, Math.min(100 - s.b, sx + (dx / r.width) * 100)); s.y = Math.max(0, Math.min(Math.max(0, 100 - Math.min(h, 6)), sy + (dy / r.height) * 100)); x.style.left = s.x + '%'; x.style.top = s.y + '%'; }, ab() { s.x = sx; s.y = sy; x.style.left = sx + '%'; x.style.top = sy + '%'; }, ende: fertig }); return true; }
  return ev.target.closest('.bt') ? true : false;
}
/* Mit der Tastatur: Pfeile am Griff schieben, am Eck-Knopf ändern sie die Breite */
document.addEventListener('keydown', (e) => { const x = e.target.closest?.('#papier [data-st]'), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!x || !d || !e.target.matches('[data-griff],[data-breite]')) return; e.preventDefault(); const b = blatt(), s = b.st.find((y) => y.id === x.dataset.st); if (e.target.matches('[data-breite]')) s.b = Math.max(10, Math.min(100 - s.x, s.b + d[0] - d[1])); else { s.x = Math.max(0, Math.min(100 - s.b, s.x + d[0])); s.y = Math.max(0, Math.min(94, s.y + d[1])); } x.style.cssText = stelle(s); if (b.mk) M.zeichnen(); gesichert(b, false); });

/* ---------- Markieren (markieren.mjs) ---------- */
/** Die Wörter eines Bilds nachträglich lesen → wie viele */
async function worteLesen(s) { const B = await import('./scan.mjs'), d = await datei(s.bild); if (!d) return 0; const worte = [], bild = s.bild, t = await B.textLesen(await B.lesen(d.blob), worte), b = Z.blaetter.find((x) => x.st.includes(s)); if (!b || s.bild !== bild || !worte.length) return 0; s.worte = worte; if (!s.text) s.text = t; gesichert(b); return worte.length; }
M.verbinden({ blatt, gesichert, worteLesen });
const papierMass = new ResizeObserver(() => { if (blatt()?.mk) M.zeichnen(); }); NACH.blatt = () => { papierMass.disconnect(); const p = $('#papier'); if (p) papierMass.observe(p); else M.fertig(); M.zeichnen(); };

/* ---------- Mit den anderen Werkzeugen ---------- */
KACHELN.push(() => { const n = da().length; return { ziel: 'blatt', titel: 'Notizblätter', unter: n ? titel(da().at(-1)) : 'noch keins', zahl: n }; });
DEUTER.unshift((t, ansicht) => { if (ansicht !== 'blatt' || /^\s*(?:erinner|(?:neuer\s+)?termin(?:\s|:)|einkauf|notiz(?:\s|:)|tagebuch)/i.test(t)) return ''; textEin(t[0].toLocaleUpperCase('de') + t.slice(1)); return 'Steht auf dem Blatt.'; });
/** Eine Notiz wird ein Blatt. Der Zettel merkt sich, welches: beim zweiten Mal geht dieses auf, statt dass ein Doppel entsteht. */
const notizAufsBlatt = einmal(async (t, n) => {
  const b = neuesBlatt([{ id: neueId(), a: 't', x: 7, y: 6, b: 86, t: t.split('\n')[0] }]), rest = t.split('\n').slice(1).join('\n').trim(); if (n) { n.blatt = b.id; n.geaendert = Date.now(); merke('notizen'); } S.stueck = ''; gesichert(b); buehne.geh('blatt'); if (rest) await textEin(rest);
  if (n?.bilder?.length) { const { lesen } = await import('./scan.mjs'); for (const x of n.bilder) { const d = await datei(x); if (d) { bildDazu(await bildAblegen(await lesen(d.blob, 1800))); buehne.zeig(); } } } gesichert(aktuell()); buehne.zeig();
});
TUN.nblatt = () => { const f = $('#ntext'); if (!f) return; const t = f.value, n = Z.notizen.find((x) => x.id === f.dataset.id), alt = n?.blatt && da().find((b) => b.id === n.blatt); if (!alt) return notizAufsBlatt(t, n);
  S.blatt = alt.id; S.stueck = ''; buehne.geh('blatt'); toast('Steht schon auf einem Notizblatt.', 'Noch einmal anlegen', () => notizAufsBlatt(t, n)); };
dateienBenutzt.push(() => Z.blaetter.flatMap((b) => b.st.flatMap((s) => [s.bild, s.roh])));
/** Dateien, die zu nichts mehr gehören (Weggeworfenes, abgebrochene Fotos), nach einem Tag wegräumen; weggeworfene Blätter nach dreißig. */
export async function aufraeumen() {
  const alt = Date.now() - 30 * 864e5; if (Z.blaetter.some((b) => b.weg && b.weg < alt)) { for (const b of Z.blaetter) if (b.weg && b.weg < alt) b.st = []; await merke('blaetter'); }
  const benutzt = new Set(dateienBenutzt.flatMap((f) => f()).filter(Boolean)); for (const id of await dateiListe()) if (!benutzt.has(id)) { const d = await datei(id); if ((d?.neu || 0) < Date.now() - 864e5) await dateiWeg(id); }
}

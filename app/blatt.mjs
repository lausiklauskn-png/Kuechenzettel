/* Notizblatt: einzelne A4-Blätter, auf denen Text und Bilder frei liegen. Lage und Breite stehen in Prozent des Blatts, damit es auf jedem Gerät gleich aussieht;
 * die Schrift (Noto Sans, vendor/fonts) misst sich an der Blattbreite. Darum gibt die Ausgabe Zeile für Zeile dasselbe wieder.
 * Z.blaetter = [{ id, st: [{ id, a: 't' | 'b', x, y, b, t? , bild?, v? (Höhe/Breite), text?, roh?, ecken?, filter? }], neu, geaendert, weg? }] */
import { $, $$, esc, ic, neueId, fenster, zu, toast, herausgeben, herunter } from './basis.mjs';
import { Z, S, WERKZEUGE, ANSICHT, TUN, KACHELN, DEUTER, NACH, buehne, merke } from './lage.mjs';
import { adresse, datei, dateiRein, dateiListe, dateiWeg } from './speicher.mjs';
import { android, drucken } from './geraet.mjs';
import { WEITERE, jeKennung } from './sicherung.mjs';
import { dateienBenutzt } from './notizen.mjs';
import { ABLEGEN, einreihen, platz } from './ziehen.mjs';
WERKZEUGE.blatt = { zeichen: 'blatt', name: 'Notizblatt', farben: ['#e2596b', '#9b1f38'], ton: ['#f9c9ad', '#fbdcc8', '#fdebd9', '#6b2a12', '#b0472a', '#f6e9e1'] };
Z.blaetter = []; WEITERE.blaetter = { zusammen: jeKennung };
const HOCH = 297 / 210;   /* Höhe eines Blatts in Teilen seiner Breite */
export const da = () => Z.blaetter.filter((b) => !b.weg).sort((a, b) => platz(a) - platz(b));
ABLEGEN.blaetter = (k, reihe) => { einreihen(Z.blaetter, k, reihe); merke('blaetter'); };
const blatt = () => { const l = da(); return l.find((b) => b.id === S.blatt) || l.at(-1); };
const neuesBlatt = (st = []) => { const b = { id: neueId(), st, neu: Date.now(), geaendert: Date.now() }; Z.blaetter.push(b); S.blatt = b.id; return b; };
const aktuell = () => blatt() || neuesBlatt();
let uhr; const gesichert = (b, gleich = true) => { b.geaendert = Date.now(); clearTimeout(uhr); if (gleich) merke('blaetter'); else uhr = setTimeout(() => merke('blaetter'), 400); };
for (const art of ['pagehide', 'nb:sichern']) addEventListener(art, () => { clearTimeout(uhr); merke('blaetter'); });
export const titel = (b) => b.st.find((s) => s.a === 't' && s.t.trim())?.t.trim().split('\n')[0].slice(0, 60) || 'Notizblatt', dateiName = (b, e) => titel(b).replace(/[\\/:*?"<>|\n]+/g, ' ').trim().slice(0, 50) + '.' + e;
const inhalt = (s, i) => (s.a === 'b' ? `<img data-bild="${esc(s.bild)}" alt="Bild auf dem Blatt" style="aspect-ratio:1/${s.v || 1}">` : `<div class="bt ${i === 0 ? 'kopfzeile' : ''}" contenteditable="plaintext-only" role="textbox" aria-multiline="true" aria-label="Text auf dem Blatt">${esc(s.t)}</div>`);
const stelle = (s) => `left:${s.x}%;top:${s.y}%;width:${s.b}%`;
ANSICHT.blatt = () => {
  const l = da(), b = blatt(); if (!b) return `<div class="wkopf"><h1>Notizblatt</h1></div><div class="liste"><div class="leer"><p>Ein leeres Blatt für Text, Fotos und Dateien.</p><div class="reihe" style="justify-content:center"><button type="button" class="knopf" data-a="blneu">${ic('plus')}Neues Blatt</button></div></div></div>`;
  return `<div class="wkopf"><h1>Notizblatt</h1><button type="button" class="knopf hell" data-a="blspeichern">Speichern als</button><button type="button" class="knopf" data-a="blteilen">${ic('hinaus')}Teilen</button></div><div class="nb"><div class="nbz" data-ordnung="blaetter">${l.map((x, i) => `<button type="button" class="nbmini" data-o="${x.id}" data-a="blwahl" data-id="${x.id}" aria-pressed="${x === b}" aria-label="Blatt ${i + 1}: ${esc(titel(x))}">${x.st.find((s) => s.a === 'b') && !x.st.some((s) => s.t?.trim()) ? `<img data-bild="${esc(x.st.find((s) => s.a === 'b').bild)}" alt="">` : esc(x.st.filter((s) => s.a === 't').map((s) => s.t).join('\n').slice(0, 140)) || 'leer'}</button>`).join('')}<button type="button" class="nbmini neu" data-a="blneu" aria-label="Neues Blatt">${ic('plus')}</button></div>
  <div><div class="nbw">${[['bltext', 'text', 'Text'], ['blfoto', 'kamera', 'Foto'], ['bldatei', 'datei', 'Datei'], ['blgerade', 'gerade', 'Gerade'], ['bllesen', 'lesen', 'Text lesen'], ['sprechen', 'mikro', 'Sprechen'], ['bldrucken', 'drucker', 'Drucken'], ['blgross', S.blGross ? 'kleiner' : 'groesser', S.blGross ? 'Kleiner' : 'Größer']].map(([a, i, t]) => `<button type="button" data-a="${a}" ${a === 'blgross' ? 'class="nurklein"' : ''}>${ic(i)}${t}</button>`).join('')}<button type="button" class="muell" data-a="blweg">${ic('muell')}Wegwerfen</button></div>
  <div class="tischplatte ${S.blGross ? 'gross' : ''}"><div class="papier" id="papier" data-id="${b.id}">${b.st.map((s, i) => `<div class="st ${s.a === 'b' ? 'bild' : ''} ${s.id === S.stueck ? 'an' : ''}" data-st="${s.id}" style="${stelle(s)}">${inhalt(s, i)}<button type="button" class="g" data-griff aria-label="Verschieben">✥</button><button type="button" class="w" data-a="blstweg" data-id="${s.id}" aria-label="Entfernen">✕</button><button type="button" class="r" data-breite aria-label="Größe ändern">⤡</button></div>`).join('')}</div></div></div></div>`;
};
const stueck = () => blatt()?.st.find((s) => s.id === S.stueck);
/** Freier Platz: unter dem untersten Stück, in Prozent der Blatthöhe. */
function frei() { const p = $('#papier'); if (!p) { const s = blatt()?.st || []; return s.length ? Math.min(80, Math.max(...s.map((x) => x.y)) + 12) : 6; } const h = p.getBoundingClientRect(), u = $$('[data-st]', p).reduce((m, e) => Math.max(m, e.getBoundingClientRect().bottom - h.top), 0); return u ? Math.min(90, (u / h.height) * 100 + 2) : 6; }

/* ---------- Text ---------- */
const textDazu = (t, y = frei(), b = 86) => { const s = { id: neueId(), a: 't', x: 7, y, b, t }; aktuell().st.push(s); S.stueck = s.id; return s; };
TUN.bltext = () => { const s = textDazu(''); gesichert(aktuell()); buehne.zeig(); $(`[data-st="${s.id}"] .bt`).focus(); };
TUN.blneu = () => { neuesBlatt([{ id: neueId(), a: 't', x: 7, y: 6, b: 86, t: '' }]); S.stueck = ''; gesichert(blatt()); buehne.zeig(); $('#papier .bt').focus(); };
TUN.blwahl = (e) => { S.blatt = e.dataset.id; S.stueck = ''; buehne.zeig(); }; TUN.blgross = () => { S.blGross = !S.blGross; buehne.zeig(); };
document.addEventListener('input', (e) => { const x = e.target.closest?.('#papier [data-st]'); if (!x) return; const b = blatt(), s = b.st.find((y) => y.id === x.dataset.st); s.t = e.target.innerText.replace(/\n$/, ''); gesichert(b, false); });
document.addEventListener('focusin', (e) => { const x = e.target.closest?.('#papier [data-st]'); if (x) waehle(x.dataset.st); });
document.addEventListener('focusout', (e) => { if (!e.target.matches?.('#papier .bt')) return; const m = $('.nbmini[aria-pressed=true]'), b = blatt(); if (m && b && !m.querySelector('img')) m.textContent = b.st.filter((s) => s.a === 't').map((s) => s.t).join('\n').slice(0, 140) || 'leer'; const p = $('#papier'); if (p && e.target.getBoundingClientRect().bottom > p.getBoundingClientRect().bottom + 2) toast('Der Text ist länger als das Blatt.', 'Rest auf ein neues Blatt', () => umbrechen(e.target.closest('[data-st]')?.dataset.st || S.stueck)); });
const waehle = (id) => { S.stueck = id; for (const e of $$('#papier .st')) e.classList.toggle('an', e.dataset.st === id); };
TUN.blstweg = (e) => { const b = blatt(), i = b.st.findIndex((s) => s.id === e.dataset.id), s = b.st[i]; b.st.splice(i, 1); S.stueck = ''; gesichert(b); buehne.zeig(); toast(s.a === 'b' ? 'Bild entfernt.' : 'Text entfernt.', 'Rückgängig', () => { b.st.splice(i, 0, s); gesichert(b); buehne.zeig(); }); };
TUN.blweg = () => { const b = blatt(); b.weg = Date.now(); gesichert(b); S.stueck = ''; S.blatt = ''; buehne.zeig(); toast('Blatt weggeworfen.', 'Rückgängig', () => { delete b.weg; S.blatt = b.id; gesichert(b); buehne.zeig(); }); };

/* ---------- Messen: so, wie es auf dem Blatt steht ---------- */
/** Ein unsichtbares Blatt in fester Breite; dort wird umbrochen und gemessen. */
async function messblatt(b, tun) { await document.fonts.load('16px Notizblatt'); const w = document.createElement('div'); w.className = 'messblatt'; w.innerHTML = `<div class="papier">${b.st.map((s, i) => `<div class="st" data-i="${i}" style="${stelle(s)}">${s.a === 't' ? inhalt(s, i) : ''}</div>`).join('')}</div>`; document.body.append(w); try { return tun(w.firstChild); } finally { w.remove(); } }
/** Die Zeilen eines Texts, wie der Browser sie umbricht: [{ t, von (Stelle im Text), oben, unten, links }] in Punkten des Messblatts. */
function zeilen(e) { const aus = [], r = document.createRange(), n = e.firstChild; if (!n) return aus; const t = n.data; let z = null; for (let i = 0; i < t.length;) { const l = String.fromCodePoint(t.codePointAt(i)).length; if (t[i] === '\n') { z = null; i++; continue; } r.setStart(n, i); r.setEnd(n, i + l); const k = r.getClientRects(), q = k[k.length - 1]; if (q && (!z || (q.width && q.top > z.unten - 2))) aus.push(z = { t: '', von: i, oben: q.top, unten: q.bottom, links: q.left }); if (z) z.t += t.slice(i, i + l); i += l; } return aus; }
/** Was unter den Blattrand ragt, kommt auf ein neues Blatt. */
async function umbrechen(id) {
  let b = blatt(), s = b?.st.find((x) => x.id === id); if (!s) return;
  for (let n = 0; n < 200; n++) { const ab = await messblatt(b, (p) => { const u = p.getBoundingClientRect(), z = zeilen(p.querySelector(`[data-i="${b.st.indexOf(s)}"] .bt`)), i = z.findIndex((x) => x.unten > u.top + u.height * 0.955); return i > 0 ? z[i].von : i === 0 ? 0 : -1; }); if (ab < 0 || (ab === 0 && s.y <= 6)) break;
    const rest = s.t.slice(ab).replace(/^\n/, ''); s.t = s.t.slice(0, ab).trimEnd(); gesichert(b, false); if (!s.t) b.st = b.st.filter((x) => x !== s); s = { id: neueId(), a: 't', x: 7, y: 6, b: 86, t: rest }; const l = da(), n = l[l.indexOf(b) + 1], o = platz(b); b = { id: neueId(), st: [s], neu: Date.now(), geaendert: Date.now(), o: n ? (o + platz(n)) / 2 : Math.max(Date.now(), o + 1) }; Z.blaetter.push(b); }
  await merke('blaetter'); buehne.zeig();
}
/** Text unter das Vorhandene; was nicht mehr passt, läuft auf neue Blätter. */
async function textEin(t) { const y = frei(); if (y > 85) neuesBlatt(); const s = textDazu(t, y > 85 ? 6 : y); gesichert(aktuell()); await umbrechen(s.id); return s; }

/** Ein neues Blatt mit diesem Text (Befehl am Mikrofon). */
export const aufNeuesBlatt = (t) => { neuesBlatt(); return textEin(t); };

/* ---------- Bilder und Dateien ---------- */
export async function bildAblegen(c, mehr = {}) { const { alsJpeg } = await import('./scan.mjs'), id = neueId(); await dateiRein(id, { blob: await alsJpeg(c), name: 'Bild.jpg', neu: Date.now() }); return { bild: id, v: c.height / c.width, ...mehr }; }
function bildDazu(d, { x = 7, y, b = 60 } = {}) {   /* passt es nicht mehr unter das Vorhandene, wird es kleiner; bleibt zu wenig Platz, kommt es auf ein neues Blatt */
  const vorgabe = y !== undefined; if (!vorgabe) y = frei(); b = Math.min(b, 100 - x); const h = () => (b * d.v) / HOCH; if (!vorgabe && h() > 97 - y) { if (97 - y < 35) { neuesBlatt(); y = 4; } b = Math.min(b, ((97 - y) * HOCH) / d.v); } else if (y + h() > 98) { b = Math.min(b, (94 * HOCH) / d.v); y = Math.max(2, 98 - h()); }
  const s = { id: neueId(), a: 'b', x, y, b, ...d }; aktuell().st.push(s); S.stueck = s.id; return s;
}
export async function dateienRein(l, ort = {}) {
  const { lesen } = await import('./scan.mjs'); let n = 0; for (const f of l) { const name = f.name || '', bytes = async () => new Uint8Array(await f.arrayBuffer()); try {
    if (/\.pdf$/i.test(name) || f.type === 'application/pdf') { const D = await import('./dokument.mjs'); toast('PDF wird geöffnet …'); const erst = aktuell(), leer = !erst.st.some((s) => s.a === 'b' || s.t.trim()); await D.pdfLesen(await bytes(), async (c, text, nr, von) => { const d = await bildAblegen(c, text ? { text } : {}); if (von === 1 && !leer) bildDazu(d, { b: 70, ...ort }); else { const b = nr === 1 && leer ? erst : null; const s = { id: neueId(), a: 'b', x: 0, y: 0, b: Math.min(100, (100 * HOCH) / d.v), ...d }; if (b) b.st = [s]; else { const neu = { id: neueId(), st: [s], neu: Date.now(), geaendert: Date.now() }; Z.blaetter.push(neu); S.blatt = neu.id; } S.stueck = ''; } }); if (leer) S.blatt = erst.id; }
    else if (/\.docx$/i.test(name)) { const D = await import('./dokument.mjs'), w = await D.wordLesen(await bytes()); if (w.text) await textEin(w.text); for (const b of w.bilder.slice(0, 30)) try { const c = await lesen(b, 1600); if (frei() > 70) neuesBlatt(); bildDazu(await bildAblegen(c)); buehne.zeig(); } catch { /* ein Bildformat, das der Browser nicht kennt */ } }
    else if (/^text\/|json|xml/.test(f.type) || /\.(txt|md|csv|log)$/i.test(name)) await textEin((await f.text()).replace(/\r\n?/g, '\n').slice(0, 200000));
    else if (f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(name)) bildDazu(await bildAblegen(await lesen(f, 1800)), { b: 50, ...(n ? {} : ort) });
    else { toast(/\.docx?$|\.odt$|\.rtf$/i.test(name) ? 'Dieses alte Word-Format kann ich nicht lesen. Speichere es in Word als .docx oder PDF.' : `„${name}“ kann ich nicht öffnen. Es gehen Bilder, PDF, Word (.docx) und Text.`); continue; } n++;
  } catch (e) { console.warn(e); toast(/password/i.test(e?.name) ? `„${name}“ ist mit einem Passwort geschützt.` : `„${name}“ ließ sich nicht öffnen.`); } }
  if (n) { gesichert(aktuell()); buehne.zeig(); } return n;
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
  const satz = f.zeigt === 'ecken' ? (f.gefunden && !f.gefunden.sicher && f.gefunden.quelle !== 'ganz' ? 'Ich bin mir nicht sicher. Zieh die Ecken auf den Blattrand.' : 'Zieh die Ecken auf den Blattrand.') : f.gefunden?.quelle === 'ganz' ? 'Kein Blattrand gefunden, das ganze Foto bleibt.' : '';
  $('#fotounten').innerHTML = `${satz ? `<p class="klein">${satz}</p>` : ''}${f.text !== undefined && f.zeigt === 'aus' ? `<textarea class="feld" id="fototext" aria-label="Gelesener Text">${esc(f.text)}</textarea>` : ''}${f.zeigt === 'aus' ? `<div class="chips">${[['farbe', 'Farbe'], ['dokument', 'Grau'], ['sw', 'Schwarzweiß'], ['original', 'Wie fotografiert']].map(([k, n]) => `<button type="button" class="chip" data-a="fotofilter" data-k="${k}" aria-pressed="${f.filter === k}">${n}</button>`).join('')}</div>` : ''}<div class="reihe">${f.zeigt === 'ecken' ? '<button type="button" class="knopf" data-a="fotoziehen">Gerade ziehen</button>' : `<button type="button" class="knopf" data-a="fotoauf">${f.wohin.wort || 'Auf das Blatt'}</button>${f.text === undefined ? (f.wohin.text ? '<button type="button" class="knopf hell" data-a="fotolesen">Text lesen</button>' : '') : '<button type="button" class="knopf hell" data-a="fototextauf">Nur den Text</button>'}<button type="button" class="knopf hell" data-a="fotoecken">Ecken ändern</button>`}</div>`;
}
function eckenStellen() { const f = F, s = $('.eckenfeld'), c = $('.fotobild'); if (!f || !s || !c) return; Object.assign(s.style, { left: c.offsetLeft + 'px', top: c.offsetTop + 'px', width: c.offsetWidth + 'px', height: c.offsetHeight + 'px' }); s.querySelector('polygon').setAttribute('points', f.ecken.map(([x, y]) => `${(x / f.c.width) * 100},${(y / f.c.height) * 100}`).join(' ')); $$('.ecke', s).forEach((e, i) => { e.style.left = (f.ecken[i][0] / f.c.width) * 100 + '%'; e.style.top = (f.ecken[i][1] / f.c.height) * 100 + '%'; }); }
TUN.fotofilter = (e) => { F.filter = e.dataset.k; fotoZeigen(); }; TUN.fotoecken = () => { F.zeigt = 'ecken'; fotoZeigen(); };
TUN.fotoziehen = async () => { const { skript } = await import('./scan.mjs'); await skript('scan/scan-bild.js'); const o = window.WFP.ScanBild.sortiere(F.ecken); if (!window.WFP.ScanBild.taugt(o, F.c.width, F.c.height)) return toast('So ergeben die Ecken kein Blatt.'); F.ecken = o; F.zeigt = 'aus'; F.gefunden = null; delete F.text; if (F.filter === 'original') F.filter = 'farbe'; fotoZeigen(); };
TUN.fotolesen = async () => { const f = F, u = $('#fotounten'); u.innerHTML = '<p class="leer" role="status">Der Text wird gelesen … Beim ersten Mal dauert es etwas länger.</p>'; try { const M = await import('./scan.mjs'), q = f.filter === 'original' ? await M.geradeZiehen(f.c, f.ecken, 'farbe') : f.aus, t = await M.textLesen(q); if (F !== f) return; if (!t) { toast('Darauf habe ich keinen Text gefunden.'); return fotoZeigen(); } f.text = t; } catch (e) { console.warn(e); toast('Der Text ließ sich nicht lesen.'); } if (F === f) fotoZeigen(); };
TUN.fotoauf = async (e) => { const f = F; if (f.fertig) return; f.fertig = true; e.disabled = true; e.textContent = 'Einen Moment …'; const t = $('#fototext')?.value ?? f.text; f.wohin.auf(f.aus, { ecken: f.ecken, filter: f.filter, ...(t ? { text: t } : {}) }); }; TUN.fototextauf = () => F.wohin.text($('#fototext').value);
/** Aufs Blatt: das gerade Bild, daneben das Foto selbst, damit sich die Ecken später noch ändern lassen. */
const aufsBlatt = (roh, ersetzt) => ({ async auf(c, d) { const n = await bildAblegen(c, { roh, ...d }); zu(); if (ersetzt) Object.assign(ersetzt, n, d.text ? {} : { text: undefined }); else bildDazu(n); gesichert(aktuell()); if (S.ansicht !== 'blatt') buehne.geh('blatt'); else buehne.zeig(); }, async text(t) { zu(); if (S.ansicht !== 'blatt') buehne.geh('blatt'); await textEin(t); toast('Der gelesene Text steht auf dem Blatt.'); } });
TUN.blfoto = () => $('#blattfoto').click();
$('#blattfoto').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const M = await import('./scan.mjs'), c = await M.lesen(f), id = neueId(); await dateiRein(id, { blob: await M.alsJpeg(c, 0.9), name: 'Foto.jpg', neu: Date.now() }); fotoFenster(c, aufsBlatt(id)); } catch (x) { console.warn(x); toast('Dieses Foto ließ sich nicht öffnen.'); } });
async function mitBild(lies) { const b = blatt(), s = stueck()?.a === 'b' ? stueck() : b?.st.filter((x) => x.a === 'b').at(-1); if (!s) return toast(lies ? 'Leg zuerst ein Foto auf das Blatt.' : 'Leg zuerst ein Foto auf das Blatt, dann ziehe ich es gerade.'); const M = await import('./scan.mjs'), alt = lies ? null : s.roh && await datei(s.roh), d = alt || await datei(s.bild); if (!d) return toast('Dieses Bild fehlt im Speicher.'); const c = await M.lesen(d.blob);
  const ganz = [[0, 0], [c.width, 0], [c.width, c.height], [0, c.height]]; fotoFenster(c, aufsBlatt(alt ? s.roh : s.bild, s), lies ? { ecken: ganz, filter: 'original', lies: true } : alt && s.ecken ? { ecken: s.ecken, filter: s.filter } : {}); }
TUN.blgerade = () => mitBild(false); TUN.bllesen = () => mitBild(true);

/* ---------- Hinaus ---------- */
const HAUPT = [11 / 255, 49 / 255, 84 / 255], TINTE = [20 / 255, 39 / 255, 58 / 255];
/** Alles, was auf einem Blatt steht, mit Lage in Teilen der Blattbreite, in der Reihenfolge des Blatts. */
async function ausmessen(b) { const st = [], M = await import('./scan.mjs'), lagen = await messblatt(b, (p) => { const r = p.getBoundingClientRect(); return [...p.children].map((e, i) => { const t = e.querySelector('.bt'); if (!t) return null; const g = parseFloat(getComputedStyle(t).fontSize) / r.width; return zeilen(t).map((z) => ({ t: z.t.trimEnd(), x: (z.links - r.left) / r.width, y: ((z.oben + z.unten) / 2 - r.top) / r.width + g * 0.36, g, farbe: i === 0 ? HAUPT : TINTE })); }); });
  for (const [i, s] of b.st.entries()) { if (s.a === 't') st.push(...lagen[i].filter((z) => z.t)); else { const d = await datei(s.bild); if (d) { const blob = d.blob.type === 'image/jpeg' ? d.blob : await M.alsJpeg(await M.lesen(d.blob)); st.push({ blob, bytes: new Uint8Array(await blob.arrayBuffer()), x: s.x / 100, y: (s.y / 100) * HOCH, b: s.b / 100, h: (s.b / 100) * s.v }); } } } return st; }
const gelesen = (b) => [...b.st].sort((x, y) => x.y - y.y || x.x - y.x);
async function machen(art, blaetter) {
  if (art === 'txt') return new Blob(['\uFEFF' + blaetter.map((b) => gelesen(b).map((s) => (s.a === 't' ? s.t : s.text || '')).filter((t) => t.trim()).join('\n\n')).join('\n\n')], { type: 'text/plain;charset=utf-8' });
  const D = await import('./dokument.mjs'); if (art === 'pdf') { const { blob, ersetzt } = await D.pdfSchreiben(await Promise.all(blaetter.map(async (b) => ({ stuecke: await ausmessen(b) }))), titel(blaetter[0])); if (ersetzt) toast(`${ersetzt} Zeichen (zum Beispiel Smileys) gibt es in der PDF-Schrift nicht, dort steht ein Fragezeichen.`); return blob; }
  if (art === 'docx') { const seiten = []; for (const b of blaetter) { const l = []; for (const s of gelesen(b)) { if (s.a === 't') { if (s.t.trim()) l.push({ text: s.t, gross: s === b.st[0] }); } else { const d = await datei(s.bild); if (d) l.push({ bild: new Uint8Array(await d.blob.arrayBuffer()), breite: Math.min(1, s.b / 100), hoehe: Math.min(1, s.b / 100) * s.v }); if (s.text) l.push({ text: s.text }); } } seiten.push(l); } return D.wordSchreiben(seiten, titel(blaetter[0])); }
  const M = await import('./scan.mjs'), c = M.leinwand(1654, 2339), x = c.getContext('2d'), B = c.width; x.fillStyle = '#fff'; x.fillRect(0, 0, B, c.height); for (const o of await ausmessen(blaetter[0])) { if (o.blob) { const i = await createImageBitmap(o.blob); x.drawImage(i, o.x * B, o.y * B, o.b * B, o.h * B); } else { x.font = `${o.g * B}px Notizblatt`; x.fillStyle = `rgb(${o.farbe.map((v) => Math.round(v * 255))})`; x.fillText(o.t, o.x * B, o.y * B); } } return M.alsJpeg(c, 0.9);
}
const ARTEN = [['pdf', 'PDF'], ['docx', 'Word (DOCX)'], ['txt', 'Text (TXT)'], ['jpg', 'Bild (JPG)']];
const wahl = (t, a) => { const n = da().length; fenster(t, `${n > 1 ? `<div class="chips arten"><label class="chip"><input type="radio" name="wieviel" value="1" checked> Dieses Blatt</label><label class="chip"><input type="radio" name="wieviel" value="n"> Alle ${n} Blätter</label></div>` : ''}<div class="chips gross">${ARTEN.map(([k, w]) => `<button type="button" class="chip" data-a="${a}" data-k="${k}">${w}</button>`).join('')}</div><p class="klein" role="status" id="ausgabestand"></p>`, { fokus: false }); };
TUN.blspeichern = () => wahl('Speichern als', 'blhinaus'); TUN.blteilen = () => wahl('Teilen', 'blhinaus2');
async function hinaus(k, teilen) { const alle = $('[name=wieviel]:checked')?.value === 'n' && k !== 'jpg', l = alle ? da() : [blatt()]; $('#ausgabestand').textContent = 'Wird vorbereitet …'; try { const b = await machen(k, l), n = dateiName(l[0], k); if (teilen) { const r = await herausgeben(b, n); if (r === 'geladen') toast('Hier lässt sich nichts teilen. Die Datei liegt bei den Downloads.'); } else if (await herunter(b, n) === 'gespeichert') toast('Gespeichert.'); zu(); } catch (e) { console.error(e); if ($('#ausgabestand')) $('#ausgabestand').textContent = 'Das hat nicht geklappt.'; } }
TUN.blhinaus = (e) => hinaus(e.dataset.k, false); TUN.blhinaus2 = (e) => hinaus(e.dataset.k, true);
TUN.bldrucken = async () => { const b = blatt(); if (android()) { try { await drucken([await machen('jpg', [b])], titel(b)); } catch (e) { console.warn(e); toast('Das Drucken ging nicht. Speichere das Blatt als PDF und drucke es von dort.'); } return; } let d = $('#druck'); if (!d) { d = document.createElement('div'); d.id = 'druck'; document.body.append(d); } d.innerHTML = `<div class="papier">${b.st.map((s, i) => `<div class="st" style="${stelle(s)}">${inhalt(s, i)}</div>`).join('')}</div>`; NACH.bilder(d); await Promise.all($$('img', d).map(async (i) => { i.src = await adresse(i.dataset.bild); await i.decode().catch(() => {}); })); await document.fonts.load('16px Notizblatt'); document.body.classList.add('druck-einzel'); print(); };
addEventListener('afterprint', () => { document.body.classList.remove('druck-einzel'); $('#druck')?.replaceChildren(); });

/* ---------- Schieben ---------- */
export function blattZiehen(ev, zug) {
  const e = ev.target.closest('[data-ecke]'); if (e) { ev.preventDefault(); const f = F, i = +e.dataset.ecke, r = $('.fotobild').getBoundingClientRect(), p = f.ecken[i].slice(); zug({ bewege: (dx, dy) => { f.ecken[i] = [Math.max(0, Math.min(f.c.width, p[0] + (dx / r.width) * f.c.width)), Math.max(0, Math.min(f.c.height, p[1] + (dy / r.height) * f.c.height))]; eckenStellen(); } }); return true; }
  const x = ev.target.closest('#papier [data-st]'); if (!x) { if (ev.target.closest('#papier') && S.stueck) { waehle(''); document.activeElement?.blur?.(); } return false; } waehle(x.dataset.st); const b = blatt(), s = b.st.find((y) => y.id === x.dataset.st), r = $('#papier').getBoundingClientRect(), { x: sx, y: sy, b: sb } = s, fertig = () => gesichert(b);
  if (ev.target.closest('[data-breite]')) { ev.preventDefault(); zug({ bewege: (dx) => { s.b = Math.max(10, Math.min(100 - s.x, sb + (dx / r.width) * 100)); x.style.width = s.b + '%'; }, ende: fertig }); return true; }
  if (ev.target.closest('[data-griff]') || (s.a === 'b' && !ev.target.closest('button'))) { ev.preventDefault(); const h = (x.offsetHeight / r.height) * 100; zug({ bewege: (dx, dy) => { s.x = Math.max(0, Math.min(100 - s.b, sx + (dx / r.width) * 100)); s.y = Math.max(0, Math.min(Math.max(0, 100 - Math.min(h, 6)), sy + (dy / r.height) * 100)); x.style.left = s.x + '%'; x.style.top = s.y + '%'; }, ende: fertig }); return true; }
  return ev.target.closest('.bt') ? true : false;
}
/* Mit der Tastatur: Pfeile am Griff schieben, am Eck-Knopf ändern sie die Breite */
document.addEventListener('keydown', (e) => { const x = e.target.closest?.('#papier [data-st]'), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!x || !d || !e.target.matches('[data-griff],[data-breite]')) return; e.preventDefault(); const b = blatt(), s = b.st.find((y) => y.id === x.dataset.st); if (e.target.matches('[data-breite]')) s.b = Math.max(10, Math.min(100 - s.x, s.b + d[0] - d[1])); else { s.x = Math.max(0, Math.min(100 - s.b, s.x + d[0])); s.y = Math.max(0, Math.min(94, s.y + d[1])); } x.style.cssText = stelle(s); gesichert(b, false); });

/* ---------- Mit den anderen Werkzeugen ---------- */
KACHELN.push(() => { const n = da().length; return { ziel: 'blatt', titel: 'Notizblätter', unter: n ? titel(da().at(-1)) : 'noch keins', zahl: n }; });
DEUTER.unshift((t, ansicht) => { if (ansicht !== 'blatt' || /^\s*(?:erinner|(?:neuer\s+)?termin(?:\s|:)|einkauf|notiz(?:\s|:)|tagebuch)/i.test(t)) return ''; textEin(t[0].toLocaleUpperCase('de') + t.slice(1)); return 'Steht auf dem Blatt.'; });
/** Eine Notiz wird ein Blatt. */
TUN.nblatt = async () => { const t = $('#ntext').value, id = $('#ntext').dataset.id, n = Z.notizen.find((x) => x.id === id), { lesen } = await import('./scan.mjs'); neuesBlatt([{ id: neueId(), a: 't', x: 7, y: 6, b: 86, t: t.split('\n')[0] }]); const rest = t.split('\n').slice(1).join('\n').trim(); buehne.geh('blatt'); if (rest) await textEin(rest); for (const b of n?.bilder || []) { const d = await datei(b); if (d) { bildDazu(await bildAblegen(await lesen(d.blob, 1800))); buehne.zeig(); } } gesichert(aktuell()); buehne.zeig(); };
dateienBenutzt.push(() => Z.blaetter.flatMap((b) => b.st.flatMap((s) => [s.bild, s.roh])));
/** Dateien, die zu nichts mehr gehören (Weggeworfenes, abgebrochene Fotos), nach einem Tag wegräumen; weggeworfene Blätter nach dreißig. */
export async function aufraeumen() {
  const alt = Date.now() - 30 * 864e5; if (Z.blaetter.some((b) => b.weg && b.weg < alt)) { for (const b of Z.blaetter) if (b.weg && b.weg < alt) b.st = []; await merke('blaetter'); }
  const benutzt = new Set(dateienBenutzt.flatMap((f) => f()).filter(Boolean)); for (const id of await dateiListe()) if (!benutzt.has(id)) { const d = await datei(id); if ((d?.neu || 0) < Date.now() - 864e5) await dateiWeg(id); }
}

/* Aus Rezept einkaufen: Zutaten aus Mein Rezeptbuch, Mein Mixarium, der gemeinsamen Bibliothek und aus dem Internet („Gemerkt“). Überall wird nur gelesen.
 * Auf den Zettel kommt ein Posten wie im Rezeptbuch ({ uid, portionen, kurz }); die Mengen rechnet der Kern, gleiche Zutaten zählen zusammen. */
import { $, $$, esc, ic, neueId, fenster, zu, toast } from './basis.mjs';
import { Z, S, TUN, FORMULAR, NACH, buehne, merke } from './lage.mjs';
import { einkaufsliste, ladenListe, kurzRezept } from '../kern/modell/einkauf.mjs';
import { zeilenInLaden } from '../kern/modell/laeden.mjs';
import { skaliere } from '../kern/modell/mengen.mjs';
import { kurz } from '../kern/modell/einkauf-teile.mjs';
import { da } from './notizen.mjs';
import { WEITERE, jeKennung } from './sicherung.mjs';
import { internetAn, brauchtInternet } from './internet.mjs';
Z.gemerkt = [];
WEITERE.gemerkt = { zusammen: jeKennung };
const QUELLEN = [['rezeptbuch', 'Rezeptbuch'], ['mixarium', 'Mixarium'], ['bibliothek', 'Gemeinsame Bibliothek'], ['gemerkt', 'Gemerkt']], RB_ADRESSE = 'https://lausiklauskn-png.github.io/Mein-Rezeptbuch/neu/index.html';
const NAMEN = { rezeptbuch: 'Mein Rezeptbuch', mixarium: 'Mein Mixarium', bibliothek: 'Gemeinsame Bibliothek', gemerkt: 'Gemerkt' };
let quelle = 'rezeptbuch', liste = [], buch = null, R = null;

/* ---------- Mein Rezeptbuch und Mixarium auf demselben Gerät: dieselbe Adresse, darum liegt ihr Speicher offen da. Gelesen wird, geschrieben nie. ---------- */
async function ausNachbar(name) {
  const db = 'KuechenKern-' + name; if (indexedDB.databases) { if (!(await indexedDB.databases()).some((d) => d.name === db)) return null; }
  const d = await new Promise((gut) => { let neu = false; const a = indexedDB.open(db); a.onupgradeneeded = () => { neu = true; a.transaction.abort(); }; a.onsuccess = () => gut(a.result); a.onerror = (e) => { if (neu) e.preventDefault(); gut(null); }; a.onblocked = () => gut(null); }); if (!d) return null;   /* gibt es sie nicht, wird sie auch nicht angelegt */
  try { return await new Promise((gut, schlecht) => { const a = d.transaction('zustand').objectStore('zustand').get('alles'); a.onsuccess = () => gut((a.result?.zustand?.rezepte || []).filter((r) => r?.name && r.ings?.some((z) => z.name))); a.onerror = () => schlecht(a.error); }); } catch { return null; } finally { d.close(); }
}
const eigene = () => [...Z.gemerkt.filter((r) => !r.weg), ...da().filter((n) => n.rezept?.ing?.length).map((n) => ({ id: n.id, name: n.rezept.name, servings: 4, zeilen: n.rezept.ing, ausZettel: true }))];
const sortiert = (l) => [...l].sort((a, b) => String(a.name).localeCompare(String(b.name), 'de'));

/* ---------- Auswahl ---------- */
async function fuellen() {
  const o = $('#rzliste'), f = quelle; if (!o) return; const zeig = (h) => { if ($('#rzliste') && quelle === f) $('#rzliste').innerHTML = h; }, zeile = (r, i) => `<button type="button" class="zeile" data-a="rzauf" data-i="${i}">${ic(quelle === 'mixarium' || buch?.sorte === 'mx' ? 'glas' : 'rezept')}<span class="mitte"><strong>${esc(r.name)}</strong><small>${(r.ings || r.zeilen || []).length} Zutaten</small></span>${ic('weiter')}</button>`;
  const liste_ = (l) => { liste = l; const w = (S.rzSuche || '').toLocaleLowerCase('de'); const h = l.map((r, i) => (!w || r.name.toLocaleLowerCase('de').includes(w) ? zeile(r, i) : '')).join(''); zeig(`${l.length > 8 ? `<input class="feld" id="rzsuche" type="search" placeholder="Rezept suchen" aria-label="Rezept suchen" value="${esc(S.rzSuche || '')}">` : ''}<div class="liste" id="rztreffer">${h || '<p class="leer">Dazu gibt es kein Rezept.</p>'}</div>`); };
  if (quelle === 'rezeptbuch' || quelle === 'mixarium') { const l = await ausNachbar(quelle); if (l?.length) return liste_(sortiert(l)); zeig(`<p>${NAMEN[quelle]} ${l ? 'hat hier noch keine Rezepte' : 'ist in diesem Browser nicht zu finden'}.</p><div class="reihe"><button type="button" class="knopf hell" data-a="rzdatei">Datei aus ${NAMEN[quelle]} öffnen</button></div>`); return; }
  if (quelle === 'gemerkt') { liste_(eigene()); $('#rzliste')?.insertAdjacentHTML('beforeend', `<form data-form="rzweb" class="reihe"><input class="feld waechst" name="t" inputmode="url" placeholder="Adresse eines Rezepts aus dem Internet" aria-label="Adresse"><button class="knopf">Merken</button></form>`); if (!liste.length) $('#rztreffer').innerHTML = '<p class="leer">Noch nichts gemerkt.</p>'; return; }
  if (!internetAn()) return zeig('<p>Die gemeinsame Bibliothek liegt auf dem Server. Das Internet ist für die App ausgeschaltet.</p><div class="reihe"><button type="button" class="knopf hell" data-a="internet">Einschalten</button></div>');
  const B = await import('./bibliothek.mjs'), l = await B.lage();
  if (!l) return zeig(`<form data-form="rzcode"><p>Freunde teilen Rezeptbücher in Mein Rezeptbuch unter „Gemeinsame Bücher“. Gib hier den Code oder den Link ein.</p><div class="reihe"><input class="feld waechst" name="t" placeholder="Code oder Link" aria-label="Code oder Link" autocomplete="off" autocapitalize="off"><button class="knopf">Verbinden</button></div><p class="klein" role="status"></p></form>`);
  zeig('<p class="leer">Wird geholt …</p>'); try {
    if (buch) { const x = await B.buchLesen(buch.id); if (quelle !== f) return; liste_(x.rezepte); $('#rzliste')?.insertAdjacentHTML('afterbegin', `<div class="chips"><button type="button" class="chip" data-a="rzbuecher">${ic('links')}${esc(buch.name)}</button></div>${x.kaputt ? '<p class="klein">Ein Teil dieses Buchs ließ sich nicht lesen.</p>' : ''}`); return; }
    const b = await B.buecher(); zeig(`<div class="liste">${b.map((x) => `<button type="button" class="zeile" data-a="rzbuch" data-id="${esc(x.id)}" data-name="${esc(x.name)}" data-sorte="${esc(x.sorte)}">${ic('buch')}<span class="mitte"><strong>${esc(x.name)}</strong><small>${x.anzahl} Rezepte${x.sorte === 'mx' ? ' · Mixarium' : ''}</small></span>${ic('weiter')}</button>`).join('') || '<p class="leer">In dieser Bibliothek liegt noch kein Buch.</p>'}</div><p class="klein">„${esc(l.titel)}“ · der Notizblock liest hier nur. <button type="button" class="wort" data-a="rztrennen">Trennen</button></p>`);
  } catch (e) { console.warn(e); zeig(`<p>${esc(B.satz(e))}</p><div class="reihe"><button type="button" class="knopf hell" data-a="rznochmal">Noch einmal</button><button type="button" class="knopf hell" data-a="rztrennen">Trennen</button></div>`); }
}
TUN.rezepte = () => { fenster('Aus Rezept einkaufen', `<div class="chips arten">${QUELLEN.map(([k, t]) => `<button type="button" class="chip" data-a="rzquelle" data-k="${k}" aria-pressed="${quelle === k}">${t}</button>`).join('')}</div><div id="rzliste"></div>`, { fokus: false }); fuellen(); };
TUN.rzquelle = (e) => { quelle = e.dataset.k; buch = null; S.rzSuche = ''; TUN.rezepte(); }; TUN.rznochmal = fuellen;
TUN.rzbuch = (e) => { buch = { ...e.dataset }; S.rzSuche = ''; fuellen(); }; TUN.rzbuecher = () => { buch = null; S.rzSuche = ''; fuellen(); };
TUN.rztrennen = async () => { const B = await import('./bibliothek.mjs'); await B.trennen(); buch = null; fuellen(); };
document.addEventListener('input', (e) => { if (e.target.id !== 'rzsuche') return; S.rzSuche = e.target.value; const w = S.rzSuche.toLocaleLowerCase('de'); for (const b of $$('#rztreffer .zeile')) b.hidden = !liste[+b.dataset.i].name.toLocaleLowerCase('de').includes(w); });
FORMULAR.rzcode = async (f) => { const t = f.t.value.trim(), p = f.querySelector('[role=status]'), k = f.querySelector('.knopf'); if (!t) return f.t.focus(); k.disabled = true; p.textContent = 'Wird verbunden …'; const B = await import('./bibliothek.mjs'); try { await B.verbinden(t); fuellen(); } catch (e) { console.warn(e); p.textContent = B.satz(e); k.disabled = false; } };
TUN.rzdatei = () => $('#rezeptdatei').click();
$('#rezeptdatei').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const { lies } = await import('../kern/sicherung/sicherung.mjs'), l = lies(await f.text()).rezepte; const n = l.map((r) => ({ id: neueId(), neu: Date.now(), geaendert: Date.now(), ...kurzRezept(r), steps: (r.steps || []).map((s) => ({ txt: s.txt })) })).filter((r) => r.ings.length && !Z.gemerkt.some((g) => !g.weg && g.name === r.name)); Z.gemerkt.push(...n); merke('gemerkt'); quelle = 'gemerkt'; TUN.rezepte(); toast(`${n.length} Rezepte liegen jetzt bei „Gemerkt“.`); } catch (x) { console.warn(x); toast('In dieser Datei stehen keine Rezepte.'); } });

/* ---------- Ein Rezept ---------- */
async function oeffnen(r) {
  if (r.zeilen) { const { zutatAusZeile } = await import('../kern/import/text.mjs'); r = { ...r, ings: r.zeilen.map(zutatAusZeile) }; }
  const k = kurzRezept(r), uid = `${quelle}|${buch?.id || ''}|${r.uid || r.id}`, war = (Z.einkauf.posten || []).find((p) => p.uid === uid); R = { uid, q: quelle, sorte: quelle === 'mixarium' || buch?.sorte === 'mx' ? 'mx' : '', id: r.id, voll: r, kurz: { ...k, servings: Number(k.servings) || 1 }, p: war?.portionen || Number(k.servings) || 1, aus: new Set(war ? k.ings.map((z, i) => (war.kurz.ings.some((y) => y.name === z.name) ? -1 : i)).filter((i) => i >= 0) : []) }; zeigen();
}
function zeigen() {
  const { kurz: k, p } = R, einmal = R.sorte === 'mx' ? 'Gläser' : 'Portionen', l = ladenListe(Z.einkauf);
  fenster(k.name, `<div class="menge"><button type="button" class="rund k" data-a="rzplus" data-n="-1" aria-label="Weniger">−</button><b>${p} ${p === 1 ? einmal.replace('Gläser', 'Glas').replace('Portionen', 'Portion') : einmal}</b><button type="button" class="rund k" data-a="rzplus" data-n="1" aria-label="Mehr">+</button></div>
  <div class="egr">${k.ings.map((z, i) => `<div class="ez"><label><input type="checkbox" data-rzz="${i}" ${R.aus.has(i) ? '' : 'checked'}><span class="was">${esc(z.name)}</span><b>${esc(kurz([skaliere(z.amt, p / k.servings), z.unit].filter(Boolean).join(' ')))}</b></label></div>`).join('') || '<p class="leer">Hier stehen keine Zutaten.</p>'}</div>
  <div class="reihe"><select class="feld waechst" id="rzladen" aria-label="Laden">${l.map((x) => `<option ${x === (S.rzLaden || l[0]) ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select><button type="button" class="knopf" data-a="rzdrauf">Auf den Zettel</button></div>
  <div class="reihe" id="rzmehr">${(Z.einkauf.posten || []).some((x) => x.uid === R.uid) ? '<button type="button" class="knopf hell" data-a="rzrunter">Vom Zettel nehmen</button>' : ''}</div>`, { fokus: false });
  if (R.q === 'gemerkt') uebertragKnopf();
}
/** „Ins Rezeptbuch übertragen“ ist ein gewöhnlicher Link: das Rezept steckt hinter dem #, das kein Server zu sehen bekommt. */
async function uebertragKnopf() { const { teilLink } = await import('../kern/teilen/qr.mjs'), r = R; const a = await teilLink({ ...r.voll, ings: r.kurz.ings.map((z, i) => ({ id: i + 1, note: '', ...z })), steps: (r.voll.steps || []).map((s, i) => ({ id: i + 1, note: '', ...s })), servings: r.kurz.servings }, /github\.io$/.test(location.hostname) ? location.origin + '/Mein-Rezeptbuch/neu/index.html' : RB_ADRESSE); if (R !== r || !$('#rzmehr')) return; $('#rzmehr').insertAdjacentHTML('beforeend', `<a class="knopf hell" href="${esc(a)}" target="_blank" rel="noopener">Ins Rezeptbuch übertragen</a>${r.voll.ausZettel ? '' : '<button type="button" class="knopf rot rechts" data-a="rzweg">Vergessen</button>'}`); }
TUN.rzauf = (e) => oeffnen(liste[+e.dataset.i]);
TUN.rzplus = (e) => { R.p = Math.max(1, Math.min(200, R.p + +e.dataset.n)); zeigen(); };
document.addEventListener('change', (e) => { const i = e.target.dataset.rzz; if (i === undefined) return; if (e.target.checked) R.aus.delete(+i); else R.aus.add(+i); });
const schluessel = (kz, p) => einkaufsliste([{ rezept: kz, portionen: p }]).map((x) => x.schluessel);
TUN.rzdrauf = () => {
  const kz = { ...R.kurz, ings: R.kurz.ings.filter((_, i) => !R.aus.has(i)) }, l = $('#rzladen').value; if (!kz.ings.length) return toast('Hake mindestens eine Zutat an.'); let E = Z.einkauf; const war = E.posten?.some((x) => x.uid === R.uid);
  E = { ...E, posten: [...(E.posten || []).filter((x) => x.uid !== R.uid), { uid: R.uid, portionen: R.p, kurz: kz, q: R.q, ...(R.sorte ? { sorte: R.sorte } : {}) }] }; const neu = schluessel(kz, R.p); E = { ...E, haken: Object.fromEntries(Object.entries(E.haken || {}).filter(([k]) => !neu.includes(k))) }; E = zeilenInLaden(E, neu, l);
  Z.einkauf = E; S.laden = S.rzLaden = l; merke('einkauf'); buehne.geh('einkauf'); toast(`${kz.ings.length} Zutaten aus „${kz.name}“ ${war ? 'neu gerechnet' : `stehen bei ${l}`}.`);
};
TUN.rzrunter = () => { const vor = Z.einkauf, u = R.uid; Z.einkauf = { ...vor, posten: vor.posten.filter((x) => x.uid !== u) }; merke('einkauf'); zu(); buehne.zeig(); toast('Vom Zettel genommen.', 'Rückgängig', () => { Z.einkauf = { ...Z.einkauf, posten: [...Z.einkauf.posten, ...vor.posten.filter((x) => x.uid === u)] }; merke('einkauf'); buehne.zeig(); }); };
TUN.rzweg = () => { const r = Z.gemerkt.find((x) => x.id === R.id); r.weg = r.geaendert = Date.now(); merke('gemerkt'); quelle = 'gemerkt'; TUN.rezepte(); toast('Vergessen.', 'Rückgängig', () => { delete r.weg; r.geaendert = Date.now(); merke('gemerkt'); }); };
TUN.rzposten = (e) => { const p = Z.einkauf.posten.find((x) => x.uid === e.dataset.uid); R = { uid: p.uid, q: '', sorte: p.sorte || '', voll: p.kurz, kurz: p.kurz, p: p.portionen, aus: new Set() }; zeigen(); };

/* ---------- Aus dem Internet ---------- */
const merken = (r, adresse) => { const x = { id: neueId(), neu: Date.now(), geaendert: Date.now(), ...kurzRezept(r), servings: r.servings || 4, steps: r.steps || [], source: adresse || r.source || '' }; Z.gemerkt.unshift(x); merke('gemerkt'); quelle = 'gemerkt'; buch = null; oeffnen(x); toast(`„${x.name}“ ist gemerkt.`); };
FORMULAR.rzweb = async (f) => {
  if (!brauchtInternet('Ein Rezept von einer Seite zu holen')) return; const W = await import('../kern/import/web.mjs'), a = W.webAdresse(f.t.value); if (!a) { f.t.focus(); return toast('Das ist keine Web-Adresse.'); } f.querySelector('.knopf').disabled = true;
  try { const r = W.rezeptAusHtml(await W.holeSeite(a), a); if (r?.ings?.length) return merken(r, a); throw new Error('Auf dieser Seite stehen keine lesbaren Rezeptdaten.'); }
  catch (e) { if (f.isConnected) einfuegen(a, e.gesperrt ? 'Der Browser darf diese Seite nicht selbst lesen.' : e.message); }
};
const einfuegen = (a, satz) => fenster('Rezept einfügen', `<p>${esc(satz)} So geht es trotzdem: Seite öffnen, alles markieren und kopieren, hier einfügen.</p><div class="reihe"><a class="knopf hell" href="${esc(a)}" target="_blank" rel="noopener noreferrer">Seite öffnen</a></div><form data-form="rztext" data-adresse="${esc(a)}"><textarea class="feld" name="t" placeholder="Hier einfügen" aria-label="Kopierter Text"></textarea><div class="reihe"><button class="knopf">Merken</button></div></form>`, { fokus: false });
FORMULAR.rztext = async (f) => { const W = await import('../kern/import/web.mjs'), a = f.dataset.adresse, x = W.ausEingefuegtem(f.t.value, a), r = x.rezept || W.ohneKi(x.text, a); if (!r?.ings?.length) return toast('Darin habe ich keine Zutaten gefunden.'); merken(r, a); };

/* ---------- Auf dem Einkaufszettel ---------- */
(NACH.einkaufKnoepfe ||= []).push(() => `<button type="button" class="chip" data-a="rezepte">${ic('rezept')}Aus Rezept</button>`);
(NACH.einkaufOben ||= []).push(() => { const l = (Z.einkauf.posten || []).filter((p) => p.kurz); return l.length ? `<div class="rzreihe">${l.map((p) => `<button type="button" class="rzk" data-a="rzposten" data-uid="${esc(p.uid)}"><span class="tupfer" style="--a:${p.sorte ? '#d0458f' : '#e08a3c'};--b:${p.sorte ? '#8a2a60' : '#a3520f'}">${ic(p.sorte ? 'glas' : 'rezept')}</span><span><strong>${esc(p.kurz.name)}</strong><small>${p.portionen} ${p.sorte ? 'Gläser' : 'Portionen'}${NAMEN[p.q] ? ' · ' + NAMEN[p.q] : ''}</small></span></button>`).join('')}</div>` : ''; });

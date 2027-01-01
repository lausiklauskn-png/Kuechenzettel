import { $, $$, esc, ic, fenster, zu, toast } from './basis.mjs';
import { Z, S, WERKZEUGE, ANSICHT, TUN, buehne, merke, mikLage } from './lage.mjs';
import { wegName } from './sprechen.mjs';
import { sichern, dateiEinlesen } from './sicherung.mjs';
import { kopf, leiste } from './kopf.mjs';
import { geist, neben, marken, geordnet, setzen } from './ziehen.mjs';
import { internetAn, knotenAn, brauchtInternet, festhalten } from './internet.mjs';
import { bedStand } from './suche.mjs';
import { FASSUNG } from './fassung.mjs';
import { updateDa } from './update.mjs';
import { plugin } from './geraet.mjs';
/** Weitere Zeilen der Werkzeuge: () => { k, z: Zeichen, t: Name, st: Stand, art: '' | 'gruen' | 'rot', a: Handlung, an?: true/false bei einem Schalter } oder nichts */
export const ZEILEN = [];
/** Weitere Zeilen unten in „Alle Knöpfe“: () => HTML oder '' */
export const MENUE = [];
/** Zeilen, die sich ziehen lassen: [[Kennung, HTML]] */
export const zeilenKasten = (name, l) => `<div class="karte" data-ordnung="${name}">${geordnet(name, l, (x) => x[0]).map(([k, h]) => h.replace('<button ', `<button data-o="${k}" `)).join('')}</div>`;
/** Abschnitte einer Seite, am Titel zu ziehen: [[Kennung, Titel, HTML]] */
export const abschnitte = (name, l) => `<div class="abschnitte" data-ordnung="${name}">${geordnet(name, l.filter((x) => x), (x) => x[0]).map(([k, t, h]) => `<section class="abschnitt" data-o="${k}" data-amkopf><h2>${t}</h2>${h}</section>`).join('')}</div>`;
/* Eine Liste mit Stand, wie in der Privaten Akte: Zeichen, Name, rechts der Stand. Ein Tipp schaltet um oder öffnet. */
function liste() {
  const schalter = (k, z, t, an, a, d = '') => ({ k, z, t, a, d, an: !!an, st: an ? 'an ✓' : 'aus', art: an ? 'gruen' : '' }), wahl = (k, z, t) => schalter(k, z, t, Z.wahl[k], 'schalter', k), bed = bedStand(), tag = Z.wahl.gesichert && new Date(Z.wahl.gesichert).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: 'numeric' }), kal = Z.wahl.geraetekal;
  return [{ k: 'sicherung', z: 'datei', t: 'Sicherung', a: 'sicherung', st: tag || 'noch nie' }, schalter('internet', internetAn() ? 'wlan' : 'wlanaus', 'Internet für die App', internetAn(), 'internet'),
    { k: 'sprechwahl', z: 'mikro', t: 'Spracherkennung', a: 'sprechwahl', st: wegName() }, { k: 'mikwahl', z: 'mikro', t: 'Mikrofon', a: 'mikwahl', st: mikLage() }, ...ZEILEN.map((f) => f()).filter(Boolean),
    plugin('FamilienakteKalender') && { k: 'kalender', z: 'kalender', t: 'Kalender des Geräts', a: 'kalgeraet', st: kal ? `${kal.name} ✓` : 'aus', art: kal ? 'gruen' : '' }, wahl('melden', 'glocke', 'Erinnerungen melden'),
    { k: 'suche', z: 'lupe', t: 'Suche nach Bedeutung', a: 'bedwahl', st: bed, art: /✓/.test(bed) ? 'gruen' : /nicht/.test(bed) ? 'rot' : '' }, { k: 'farbe', z: 'palette', t: 'Farbe', a: 'farbe', st: Z.wahl.farbe ? farbName(Z.wahl.farbe) : Object.keys(Z.wahl.farben || {}).length ? 'eigene' : 'ab Werk' }, { k: 'mehr', z: 'mehr', t: 'Knöpfe der Leiste', a: 'mehr', st: Z.wahl.leiste ? 'eigene' : 'ab Werk' },
    schalter('knoten', 'knoten', 'Mycel und Siegel', knotenAn(), 'knoten'), { k: 'nachrichten', z: 'brief', t: 'Verschlüsselte Nachrichten', a: 'nachrichten', st: '' }, { k: 'fassung', z: 'neu', t: 'Updates', a: 'fassung', st: updateDa() ? `${updateDa()} da?` : FASSUNG, art: updateDa() ? 'rot' : '' }, { k: 'recht', z: 'karte', t: 'Impressum & Datenschutz', a: 'recht', st: '' }].filter(Boolean);
}
const eineZeile = (x) => `<button type="button" class="eli" data-o="${x.k}" data-a="${x.a}" ${x.d ? `data-k="${x.d}"` : ''} ${x.an === undefined ? '' : `role="switch" aria-checked="${x.an}"`}>${ic(x.z)}<span class="eli-t">${esc(x.t)}</span><span class="eli-s" data-stand="${x.art || ''}">${esc(x.st)}</span>${x.an === undefined ? ic('weiter') : ''}</button>`;
ANSICHT.einstellungen = () => `<div class="wkopf"><h1>Einstellungen</h1></div><div class="karte elis" data-ordnung="einst">${geordnet('einst', liste(), (x) => x.k).map(eineZeile).join('')}</div>`;
TUN.sicherung = () => fenster('Sicherung', `<p>${Z.wahl.gesichert ? `Zuletzt gesichert am ${new Date(Z.wahl.gesichert).toLocaleDateString('de-DE')}.` : 'Noch nie gesichert.'} Eine Datei mit allen Zetteln, Bildern und Buchungen. Nachrichten sind nicht dabei, sie haben ihr eigenes Päckchen.</p><div class="reihe"><button type="button" class="knopf" data-a="sichern">Sicherung speichern</button><button type="button" class="knopf hell" data-a="einlesen">Sicherung einlesen</button></div>`, { fokus: false });
TUN.schalter = async (e) => {
  const k = e.dataset.k; if (k === 'melden' && !Z.wahl.melden) { if (!('Notification' in window)) return toast('Dieser Browser kann nichts melden.'); if (await Notification.requestPermission() !== 'granted') return toast('Meldungen sind für diese App nicht erlaubt.'); }
  Z.wahl[k] = !Z.wahl[k]; merke('wahl'); buehne.zeig();
};
/* Farbe */
export const TOENE = { blau: ['#a9cff2', '#c9e2f7', '#dcedf5', '#0b3154', '#2f6ea8', '#e4eef7'], gruen: ['#aee2cc', '#cdeede', '#e4f3d6', '#0f4a43', '#087f7a', '#e4f1eb'], gelb: ['#f7e3a0', '#fbeec4', '#fdf5dc', '#5a4310', '#916612', '#f5efdc'], koralle: ['#f9c9ad', '#fbdcc8', '#fdebd9', '#6b2a12', '#b0472a', '#f6e9e1'], flieder: ['#cfc4f0', '#e0d8f6', '#eee9fa', '#35215f', '#6a45a8', '#ece7f8'] };
const FARBEN = [['Wie ab Werk', ''], ['Wasserblau', 'blau'], ['Wassergrün', 'gruen'], ['Helles Gelb', 'gelb'], ['Koralle', 'koralle'], ['Flieder', 'flieder']], farbName = (k) => FARBEN.find((f) => f[1] === k)?.[0] || '';
/** Jedes Werkzeug merkt sich seine Farbe; sonst gilt die für alle, sonst seine eigene ab Werk. */
const abWerk = (z) => WERKZEUGE[z]?.ton || WERKZEUGE.notizen.ton;
export const tonFuer = (z) => TOENE[Z.wahl.farben?.[z]] || TOENE[Z.wahl.farbe] || abWerk(z);
const SEITEN = { start: 'die Startseite', einstellungen: 'die Einstellungen', papierkorb: 'den Papierkorb' }; let ueberall = false;
TUN.farbe = () => { const z = S.ansicht, an = (ueberall ? Z.wahl.farbe : Z.wahl.farben?.[z]) || '', wer = SEITEN[z] || WERKZEUGE[z]?.name;
  fenster('Farbe', `<div class="chips arten"><button type="button" class="chip" data-a="farbort" aria-pressed="${!ueberall}">Für ${esc(wer)}</button><button type="button" class="chip" data-a="farbort" data-k="1" aria-pressed="${ueberall}">Für alles</button></div><div class="farbwahl" role="radiogroup" aria-label="Farbe">${FARBEN.map(([t, k]) => { const f = TOENE[k] || (!ueberall && TOENE[Z.wahl.farbe]) || abWerk(z); return `<button type="button" role="radio" aria-checked="${an === k}" data-a="farbwahl" data-k="${k}"><i style="background:${!k && ueberall ? 'conic-gradient(#a9cff2,#aee2cc,#f7e3a0,#f9c9ad,#cfc4f0,#a9cff2)' : `linear-gradient(135deg,${f[0]},${f[2]})`}"></i>${!k && !ueberall && Z.wahl.farbe ? 'Wie alles' : t}</button>`; }).join('')}</div>`, { fokus: false }); };
TUN.farbort = (e) => { ueberall = !!e.dataset.k; TUN.farbe(); };
TUN.farbwahl = (e) => { const k = e.dataset.k; if (ueberall) { Z.wahl.farbe = k; Z.wahl.farben = {}; } else { Z.wahl.farben = { ...Z.wahl.farben, [S.ansicht]: k }; if (!k) delete Z.wahl.farben[S.ansicht]; } merke('wahl'); buehne.zeig(); TUN.farbe(); };

/* ---------- Alle Knöpfe: ein Tipp öffnet, Halten und Ziehen legt in die Leiste oben oder nimmt heraus (wie in der Privaten Akte) ---------- */
TUN.mehr = () => { zu(); const an = leiste();
  $('#menueort').innerHTML = `<div class="menuefl"><div role="dialog" aria-label="Alle Knöpfe" id="mehrmenue"><div class="fkopf"><h2>Alle Knöpfe</h2><button type="button" class="rund k" data-a="zu" aria-label="Schließen">${ic('zu')}</button></div><div class="mraster">${Object.entries(WERKZEUGE).map(([a, w]) => `<button type="button" data-werk="${a}" data-a="geh" data-ziel="${a}" class="${an.includes(a) ? '' : 'aus'}" aria-label="${w.name}${an.includes(a) ? ', steht in der Leiste' : ''}"><span class="werk" style="--a:${w.farben[0]};--b:${w.farben[1]}"><span class="werk-kreis">${ic(w.zeichen)}</span></span>${w.name}</button>`).join('')}</div>
  <div class="munten"><button type="button" data-a="geh" data-ziel="einstellungen">${ic('regler')}Einstellungen</button><button type="button" data-a="schrift"><b class="schriftzeichen">A··A</b>Größe</button><button type="button" data-a="farbe"><i class="farbscheibe"></i>Farbe</button><button type="button" data-a="suchauf">${ic('lupe')}Suchen</button><button type="button" data-a="recht">${ic('karte')}Impressum & Datenschutz</button>${MENUE.map((f) => f()).join('')}${Z.wahl.leiste ? `<button type="button" data-a="leistezurueck">${ic('zurueck')}Leiste zurücksetzen</button>` : ''}</div></div></div>`; { const r = $('.mraster'); for (let n = 4; n > 1 && r.scrollWidth > r.clientWidth; ) r.style.setProperty('--sp', --n); } $('#mehrmenue').style.setProperty('--oben', Math.round($('#kopf').getBoundingClientRect().bottom) + 'px'); };
TUN.leistezurueck = () => { const war = Z.wahl.leiste; Z.wahl.leiste = null; merke('wahl'); kopf(); TUN.mehr(); toast('Alle Knöpfe stehen wieder oben.', 'Rückgängig', () => leisteSetzen(war)); };
const leisteSetzen = (l) => { Z.wahl.leiste = l; Z.wahl.gezeigt = Object.fromEntries(Object.keys(WERKZEUGE).map((x) => [x, 1])); merke('wahl'); const offen = !!$('#mehrmenue'); kopf(); if (offen) TUN.mehr(); };
/* ---------- Das allgemeine Mikrofon: frei schwebend oder oben in der Leiste verankert. Antippen öffnet immer das Sprechfenster. ---------- */
/** reihe: neue Folge der Leiste (beim Verankern), ort: wo es frei steht, als [x, y] in Teilen des Schirms */
function mikSetzen(lage, { reihe, ort } = {}) { Z.wahl.mik = lage; if (ort !== undefined) Z.wahl.mikOrt = ort; if (reihe) leisteSetzen(reihe); else { merke('wahl'); const offen = !!$('#mehrmenue'); kopf(); if (offen) TUN.mehr(); } buehne.mik?.(); }
const inLeiste = (x, y) => { const b = $('#werkleiste').getBoundingClientRect(); return y < b.bottom + 14 && y > b.top - 30 && x > b.left - 30 && x < b.right + 30; };
/** Das freie Mikrofon ziehen: über der Leiste zeigt ein Strich den Platz, Loslassen verankert es dort; sonst bleibt es, wo man es loslässt. */
export function mikZiehen(ev, zug) {
  const m = ev.target.closest('#mikfrei'); if (!m) return false; const r = m.getBoundingClientRect(), vorher = Z.wahl.mikOrt; let ziel = null, drin = false; const weg = () => { marken(); $('#werkleiste').classList.remove('ziel-in'); };
  zug({ bewege: (dx, dy, e) => { Z.wahl.mikOrt = [(r.left + dx) / innerWidth, (r.top + dy) / innerHeight]; buehne.mik(); drin = inLeiste(e.clientX, e.clientY); $('#werkleiste').classList.toggle('ziel-in', drin); ziel = drin ? neben($$('#werkleiste .werk'), e.clientX, e.clientY) : (marken(), null); }, ab() { weg(); Z.wahl.mikOrt = vorher; buehne.mik(); },
    ende() { weg(); if (!drin) return merke('wahl'); const l = leiste().filter((x) => x !== 'sprechen'); mikSetzen('oben', { ort: vorher, reihe: ziel ? setzen(l, 'sprechen', ziel.el.dataset.werk, ziel.nach) : [...l, 'sprechen'] }); toast('Das Mikrofon steht jetzt oben. Zieh es heraus, dann ist es wieder frei.'); } });
  return true;
}
TUN.mikwahl = (e) => { const k = e?.dataset?.k; if (k) { const o = Z.wahl.mikOrt; mikSetzen(k, { ort: o && o[1] * innerHeight < $('#kopf').getBoundingClientRect().bottom ? null : o }); buehne.zeig(); }
  fenster('Mikrofon', `<div class="chips gross" role="radiogroup" aria-label="Mikrofon">${[['frei', 'Frei beweglich'], ['oben', 'Oben in der Leiste'], ['aus', 'Aus']].map(([w, t]) => `<button type="button" class="chip" role="radio" aria-checked="${mikLage() === w}" aria-pressed="${mikLage() === w}" data-a="mikwahl" data-k="${w}">${t}</button>`).join('')}</div>`, { fokus: false }); };
export function leisteZiehen(ev, zug) {
  const el = ev.target.closest('[data-werk]'); if (!el) return false; const k = el.dataset.werk, oben = !!el.closest('#werkleiste'), name = WERKZEUGE[k].name; let g = null, ziel = null, drin = false, tief = false, menue = false;
  const schauen = (x, y) => { const b = $('#werkleiste').getBoundingClientRect(), m = $('#mehrmenue')?.getBoundingClientRect(); drin = y < b.bottom + 14 && y > b.top - 30 && x > b.left - 30 && x < b.right + 30; tief = y > b.bottom + 24; menue = !!m && y > m.top && y < m.bottom && x > m.left && x < m.right; $('#werkleiste').classList.toggle('ziel-in', drin); ziel = drin ? neben($$('#werkleiste .werk'), x, y) : (marken(), null); };
  zug({ halten: !oben && ev.pointerType !== 'mouse', greif() { g = geist(oben ? el : el.querySelector('.werk'), ev, schauen); }, bewege: (dx, dy, e) => g.mit(e), ab() { g.weg(); $('#werkleiste').classList.remove('ziel-in'); },
    ende(e) { schauen(e.clientX, e.clientY); g.weg(); $('#werkleiste').classList.remove('ziel-in'); const l = leiste(), war = l.includes(k); if (drin) { const n = ziel ? setzen(l, k, ziel.el.dataset.werk, ziel.nach) : [...l.filter((x) => x !== k), k]; if (k === 'sprechen') mikSetzen('oben', { reihe: n }); else leisteSetzen(n); if (!war) toast(`${name} steht jetzt oben.`); return; }
      if (!war || (oben ? !tief : !menue || !document.elementFromPoint(e.clientX, e.clientY)?.closest('.mraster .aus'))) return;
      if (k === 'sprechen') { mikSetzen('frei', { ort: oben ? [(e.clientX - 29) / innerWidth, (e.clientY - 29) / innerHeight] : Z.wahl.mikOrt }); return toast('Das Mikrofon ist wieder frei.', 'Rückgängig', () => mikSetzen('oben', { reihe: l })); } leisteSetzen(l.filter((x) => x !== k)); toast(`${name} ist nicht mehr oben. Du findest es unter den drei Punkten.`, 'Rückgängig', () => leisteSetzen(l)); } });
  return true;
}
/* Sicherung, Nachrichten, Rechtliches */
TUN.sichern = () => sichern(); TUN.einlesen = () => $('#sicherungsdatei').click();
$('#sicherungsdatei').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) dateiEinlesen(f); });
TUN.nachrichten = async () => { if (!brauchtInternet('Nachrichten zu schicken')) return; try { (await import('./nachrichten.mjs')).openMessages(); } catch (f) { console.error(f); toast('Die Nachrichten ließen sich nicht öffnen.'); } };
TUN.recht = async () => (await import('./recht.mjs')).zeigen();
TUN.neuladen = async () => { if (!brauchtInternet('Den neuesten Stand zu holen') || !await festhalten()) return; try { for (const r of await navigator.serviceWorker?.getRegistrations() || []) if (r.scope === new URL('./', location.href).href) await r.unregister(); for (const k of await caches.keys()) if (k.startsWith('kuechenzettel-')) await caches.delete(k); } catch (f) { console.warn(f); } location.replace(location.pathname + '?frisch=' + Date.now()); };

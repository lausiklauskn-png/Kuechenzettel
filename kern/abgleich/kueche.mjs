// Küchen-Kern · Abgleich: was die Küche abgleicht (Klaus 29.12.2026). Übersetzt zwischen dem Zustand der App und dem Heft (gleich.mjs). Rein, ohne Netz.
// Zwei Fächer mit eigenem Schlüssel: `liste` (die Einkaufsliste; auch für jemanden zu Hause, der die Rezepte nicht hat) und `buch` (Rezepte, Ordner, Kategorien, Wochenplan, Notizen).
//   liste  p:<uid> Gericht { n: Portionen, r: das Nötigste vom Rezept } · e:<id> selbst notiert { t, p: Angebotspreis } · h:<schluessel> abgehakt { an } · l:<Laden> { f: Gruppenfolge, r: Reihe, o: Platz } · z:<schluessel> { l: Laden, g: Gruppe } · m:<schluessel> { m: Menge von Hand, v: gerechnet } · a:<produkt> { g: gemerkte Abteilung } · n:<abteilung> { n: Name } · d:<Laden>\n<abteilung> { an } eröffnet
//          (alte Nummern wie alt-5 meinen in zwei Büchern oft zwei verschiedene Gerichte: dort p:<uid>|<name>. Sonst ohne Namen, dann bleibt es beim Umbenennen dasselbe Gericht)
//   buch   r:<uid> Rezept { i: Inhalt, …alle übrigen Felder einzeln } · o:<id> Ordner · k:<id> eigene Kategorie · kn:<id> eigener Name · kat Reihenfolge · t:<Tag> Wochenplan · n:<id> Notiz
// Bilder stehen im Heft nur als Fingerabdruck ({ '§b': hash }); die Bilder selbst reisen einzeln (briefkasten.mjs).
import { fest, wert, lebt, offenAus, grundlage } from './gleich.mjs';
import { normalisiere, istInhalt } from '../modell/rezept.mjs';
import { ladenListe, gerichtName, kurzRezept, listeLoesen, listeBinden, alteNummer, zahlAus } from '../modell/einkauf.mjs';
import { unterschied } from '../modell/einkauf-teile.mjs';
import { notizFeld } from '../modell/notiz.mjs';

const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const eigen = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// ---------- Bilder ----------
const BILD = /^data:[a-z0-9.+/-]{3,60};base64,/i, BILD_AB = 1500;
export const istBildText = (s) => typeof s === 'string' && s.length >= BILD_AB && BILD.test(s);
export const istBildMarke = (x) => !!x && typeof x === 'object' && typeof x['§b'] === 'string';
/** Alle Bilder in einem Wert (tief). */
export function bilderIn(w, aus = new Set()) { if (istBildText(w)) aus.add(w); else if (Array.isArray(w)) for (const x of w) bilderIn(x, aus); else if (w && typeof w === 'object') for (const x of Object.values(w)) bilderIn(x, aus); return aus; }
/** Bilder → Fingerabdruck. `hash(text)` muss jedes Bild schon kennen. */
export function auslagern(w, hash) { if (istBildText(w)) return { '§b': hash(w) }; if (Array.isArray(w)) return w.map((x) => auslagern(x, hash)); if (w && typeof w === 'object') return Object.fromEntries(Object.entries(w).filter(([, x]) => x !== undefined).map(([k, x]) => [k, auslagern(x, hash)])); return w; }
/** Fingerabdruck → Bild. `fehlt` sammelt, was noch nicht da ist. */
export function einlagern(w, bild, fehlt) { if (istBildMarke(w)) { const b = bild(w['§b']); if (b) return b; fehlt.add(w['§b']); return ''; } if (Array.isArray(w)) return w.map((x) => einlagern(x, bild, fehlt)); if (w && typeof w === 'object') return Object.fromEntries(Object.entries(w).map(([k, x]) => [k, einlagern(x, bild, fehlt)])); return w; }
/** Alle Fingerabdrücke, die im Heft gebraucht werden. */
export function markenIn(heft, auchTotes = false) { const aus = new Set(), geh = (w) => { if (istBildMarke(w)) aus.add(w['§b']); else if (Array.isArray(w)) w.forEach(geh); else if (w && typeof w === 'object') Object.values(w).forEach(geh); }; for (const d of Object.values(heft)) if (auchTotes || lebt(d)) for (const x of Object.values(d)) geh(x[0]); return aus; }

// ---------- Einkaufsliste ----------
const postenListe = (e) => (Array.isArray(e?.posten) ? e.posten : []).filter((p) => p && p.uid);
const eigeneListe = (e) => (Array.isArray(e?.eigene) ? e.eigene : []).filter((x) => x && x.id && x.text);

const kahl = (u) => String(u).split('|')[0];

export const liste = {
  art: 'liste',
  /** Der Zustand hier als { ding: { feld: wert } }. `heft` und `ich`: das Nötigste vom Rezept schreibt nur, wer das Gericht
   *  daraufgesetzt hat oder das Rezept zuletzt geändert hat (`meins(uid)`); sonst schrieben zwei verschiedene Fassungen hin und her. */
  flach(z, heft, ich, { meins } = {}) {
    const e = obj(z.einkauf), aus = {}, rez = new Map((z.rezepte || []).map((r) => [r.uid, r]));
    for (const p of postenListe(e)) {
      const r = rez.get(p.uid), kurz = r ? kurzRezept(r) : p.kurz, u = kahl(p.uid), id = !alteNummer(u) ? (kurz || lebt(heft[`p:${u}`]) ? `p:${u}` : '') : p.uid.includes('|') ? `p:${p.uid}` : kurz ? `p:${p.uid}|${gerichtName(kurz.name)}` : Object.keys(heft).find((x) => x.startsWith(`p:${p.uid}|`) && lebt(heft[x])); if (!id) continue;
      const da = heft[id]?.r, k = da && da[0] && (!kurz || !(r && meins?.(p.uid)) && da[2] !== ich) ? da[0] : kurz; aus[id] = { n: Number(p.portionen) || 1, r: k || null }; }   /* ein vorhandenes `r` wird nie leer: sonst verschwände das Gericht bei allen, die das Rezept nicht haben */
    for (const x of eigeneListe(e)) { const p = heft[`e:${x.id}`]?.p; aus[`e:${x.id}`] = { t: String(x.text), ...(x.preis || p ? { p: String(x.preis || '') } : {}) }; }
    for (const [k, v] of Object.entries(obj(e.haken))) if (v) aus[`h:${k}`] = { an: 1 };
    const laeden = obj(e.laeden); ladenListe(e).forEach((l, i) => { const r = obj(e.reihen)[l]; aus[`l:${l}`] = { f: Array.isArray(laeden[l]) && laeden[l].length ? laeden[l] : null, r: Array.isArray(r) && r.length ? r : null, o: i }; });
    for (const k of new Set([...Object.keys(obj(e.zuLaden)), ...Object.keys(obj(e.zuGruppe))])) aus[`z:${k}`] = { l: obj(e.zuLaden)[k] || null, g: obj(e.zuGruppe)[k] || null };
    for (const [k, w] of Object.entries(obj(e.mengen))) if (w?.m) aus[`m:${k}`] = { m: String(w.m), v: String(w.v ?? '') };
    for (const [k, v] of Object.entries(obj(e.raus))) aus[`w:${k}`] = { an: 1, v: String(v ?? '') };   /* von der Liste genommen; Fassungen vor 0.63.0 kennen es nicht und zeigen die Zutat weiter */
    for (const [k, g] of Object.entries(obj(e.abtMerk))) if (g) aus[`a:${k}`] = { g: String(g) }; for (const [k, n] of Object.entries(obj(e.abtNamen))) if (n) aus[`n:${k}`] = { n: String(n) }; for (const [l, gs] of Object.entries(obj(e.abtDa))) if (eigen(laeden, l)) for (const g of gs || []) aus[`d:${l}\n${g}`] = { an: 1 };
    for (const id of Object.keys(heft)) if (/^[hzmandw]:/.test(id) && !aus[id] && lebt(heft[id])) aus[id] = {};   /* nicht (mehr) abgehakt, keine eigene Zuordnung */
    return aus;
  },
  loeschbar: /^[pel]:/,
  /** Heruntergenommen, und ein anderer hatte ungesehen die Portionen erhöht: es bleibt auf der Liste. */
  beleben: (id, _d, neu) => (id.startsWith('p:') && neu.some(([f, w, sah]) => f === 'n' && w > sah) ? {} : null),
  /** Wer dazukommt (`gast`), übernimmt Läden und Reihenfolge der anderen; seine Posten kommen dazu. */
  zeit: (_z, jetzt, _heft, gast) => (id) => (gast && /^[lz]:/.test(id) ? 1 : jetzt),
  /** Heft → Zustand. Gibt den neuen Zustand zurück (denselben, wenn sich nichts ändert). `gemeinsam`: hier ist das abgeglichene Buch offen. */
  anwenden(z, heft, { gemeinsam } = {}) {
    const e = obj(z.einkauf), dinge = (v) => Object.entries(heft).filter(([id, d]) => id.startsWith(v) && lebt(d)).map(([id, d]) => [id.slice(v.length), offenAus(d)]), rez = new Map((z.rezepte || []).map((r) => [r.uid, r]));
    const ordne = (l, alt, k) => { const p = new Map(alt.map((x, i) => [kahl(x[k]), i])); return l.map((x, i) => [x, p.has(kahl(x[k])) ? p.get(kahl(x[k])) : 1e6 + i]).sort((a, b) => a[1] - b[1]).map(([x]) => x); };   /* hier bekannte Reihenfolge bleibt, Neues steht hinten */
    const posten = ordne(dinge('p:').map(([k, d]) => { const uid = kahl(k), r = rez.get(uid), n = Number(d.n) || 1; return r && ((k === uid && (gemeinsam || !d.r || gerichtName(d.r.name) === gerichtName(r.name))) || k === `${uid}|${gerichtName(r.name)}`) ? { uid, portionen: n } : d.r ? { uid: k === uid ? `${uid}|${gerichtName(d.r.name)}` : k, portionen: n, kurz: d.r } : null; }).filter(Boolean), postenListe(e), 'uid');
    const eigene = ordne(dinge('e:').filter(([, d]) => d.t).map(([id, d]) => ({ id, text: String(d.t), ...(d.p ? { preis: String(d.p) } : {}) })), eigeneListe(e), 'id');
    const haken = Object.fromEntries(dinge('h:').filter(([, d]) => d.an).map(([k]) => [k, true]));
    let ls = dinge('l:').sort((a, b) => (a[1].o ?? 99) - (b[1].o ?? 99) || (a[0] < b[0] ? -1 : 1)); if (!ls.length) ls = ladenListe(e).map((l) => [l, { f: obj(e.laeden)[l] }]);
    const laeden = Object.fromEntries(ls.map(([l, d]) => [l, Array.isArray(d.f) ? d.f.map(String) : []])), reihen = Object.fromEntries(ls.filter(([, d]) => Array.isArray(d.r)).map(([l, d]) => [l, d.r.map(String)]));
    const zuLaden = {}, zuGruppe = {}; for (const [k, d] of dinge('z:')) { if (d.l && eigen(laeden, d.l)) zuLaden[k] = d.l; if (d.g) zuGruppe[k] = d.g; }
    const raus = Object.fromEntries(dinge('w:').filter(([, d]) => d.an).map(([k, d]) => [k, String(d.v ?? '')]));
    const mengen = Object.fromEntries(dinge('m:').filter(([, d]) => d.m).map(([k, d]) => [k, { m: String(d.m), v: String(d.v ?? '') }])), abtMerk = Object.fromEntries(dinge('a:').filter(([, d]) => d.g).map(([k, d]) => [k, String(d.g)])), abtNamen = Object.fromEntries(dinge('n:').filter(([, d]) => d.n).map(([k, d]) => [k, String(d.n)])), abtDa = {}; for (const [k, d] of dinge('d:')) { const [l, g] = k.split('\n'); if (d.an && g && eigen(laeden, l)) (abtDa[l] ||= []).push(g); }
    for (const [l, gs] of Object.entries(abtDa)) { const da = obj(e.abtDa)[l] || [], platz = (g) => { const i = da.indexOf(g); return i < 0 ? 1e6 : i; }; gs.sort((a, b) => platz(a) - platz(b) || (a < b ? -1 : 1)); }
    const neu = { ...e, posten, eigene, haken, laeden, reihen, zuLaden, zuGruppe, ...(e.mengen || Object.keys(mengen).length ? { mengen } : {}), ...(e.raus || Object.keys(raus).length ? { raus } : {}), ...(e.abtMerk || Object.keys(abtMerk).length ? { abtMerk } : {}), ...(e.abtNamen || Object.keys(abtNamen).length ? { abtNamen } : {}), ...(e.abtDa || Object.keys(abtDa).length ? { abtDa } : {}), laden: eigen(laeden, e.laden) ? e.laden : Object.keys(laeden)[0] };
    const gleich = (a) => fest({ p: postenListe(a).map((p) => ({ uid: p.uid, n: Number(p.portionen) || 1, k: rez.has(p.uid) ? null : p.kurz })), e: eigeneListe(a), h: Object.keys(obj(a.haken)).filter((k) => a.haken[k]).sort(), l: Object.entries(obj(a.laeden)), r: Object.entries(obj(a.reihen)).filter(([, r]) => r?.length).sort(), zl: obj(a.zuLaden), zg: obj(a.zuGruppe), m: Object.entries(obj(a.mengen)).filter(([, w]) => w?.m).map(([k, w]) => [k, w.m, w.v]).sort(), w: Object.entries(obj(a.raus)).sort(), am: Object.entries(obj(a.abtMerk)).sort(), an: Object.entries(obj(a.abtNamen)).sort(), ad: Object.entries(obj(a.abtDa)).filter(([, g]) => g?.length).map(([l, g]) => [l, [...g].sort()]).sort() });
    return gleich(e) === gleich(neu) ? z : { ...z, einkauf: neu };
  },
};
/** Was durch ein anderes Gerät auf die Liste gekommen ist: { schluessel: 'neu' | 'mehr' }. `vor`/`nach`: { posten, zeilen } mit den Zeilen, wie die App sie zeigt ({ schluessel, menge, aus }). */
export function dazugekommen(vor, nach) {
  const alt = new Map(vor.zeilen.map((x) => [x.schluessel, x])), port = new Map(vor.posten.map((p) => [p.name, p.portionen])), mehr = new Set(nach.posten.filter((p) => !port.has(p.name) || p.portionen > port.get(p.name)).map((p) => p.name)), aus = {};
  for (const x of nach.zeilen) { const a = alt.get(x.schluessel); if (!a) aus[x.schluessel] = 'neu'; else if (a.menge !== x.menge && x.aus.some((n) => mehr.has(n))) aus[x.schluessel] = 'mehr'; else if (a.menge !== x.menge && (x.gerechnet != null || a.gerechnet != null)) aus[x.schluessel] = (zahlAus(x.menge) ?? 0) > (zahlAus(a.menge) ?? 0) ? 'mehr' : 'weniger'; else if (x.eigen && a.name !== x.name) { const u = unterschied(a.name, x.name, zahlAus); if (u) aus[x.schluessel] = u; } }   /* selbst Notiertes lässt sich ändern (30.12.2026): „5 Eier“ → „10 Eier“ */
  return aus;
}

// ---------- Rezeptbuch ----------
const INHALT = ['name', 'ings', 'steps', 'servings'], HIER = new Set([...INHALT, 'uid', 'id', 'blank', 'modified', 'bildNach', 'zine', 'ingredients', 'shut']);
const ohneNr = (l) => (Array.isArray(l) ? l : []).map(({ id, ck, ...x }) => Object.fromEntries(Object.entries(x).filter(([, w]) => w !== '' && w != null)));
const nichts = (w) => w === '' || w == null || w === false || (Array.isArray(w) && !w.length);
const LEERE_WERTUNG = fest({ stars: 0, comment: '', imps: [] });
const zeitVon = (w) => { const n = typeof w === 'number' ? w : Date.parse(w); return Number.isFinite(n) && n > 0 ? n : 0; };

function rezeptFlach(r, hash) {
  const aus = { i: auslagern({ name: r.name, servings: r.servings, ings: ohneNr(r.ings), steps: ohneNr(r.steps) }, hash) };
  for (const [f, w] of Object.entries(r)) if (!HIER.has(f) && f[0] !== '_' && !nichts(w) && !(f === 'rating' && fest(w) === LEERE_WERTUNG)) aus[f] = auslagern(w, hash);
  return aus;
}
export const buch = {
  art: 'buch',
  /** `halb`: Felder, deren Bild noch unterwegs ist ({ 'ding|feld': wie es hier gerade aussieht }). Solange hier niemand etwas daran geändert hat, gilt weiter, was im Heft steht. */
  flach(z, heft, _ich, { hash, halb = {}, roh = false } = {}) {
    const aus = {};
    for (const r of z.rezepte || []) if (istInhalt(r)) { const f = rezeptFlach(r, hash), alt = heft[`r:${r.uid}`]; if (r.bildNach) { const da = wert(alt, 'img'); if (da) f.img = da; else delete f.img; } aus[`r:${r.uid}`] = f; }   /* bildNach: das scharfe Bild des Startrezepts kommt erst noch */
    (z.ordner || []).forEach((o, i) => { aus[`o:${o.id}`] = { n: o.name, i: o.ico || null, e: o.event || null, p: i }; });
    const k = obj(z.kategorien); for (const c of Array.isArray(k.eigene) ? k.eigene : []) { const { id, ...x } = c; aus[`k:${id}`] = { v: x }; }
    for (const [id, x] of Object.entries(obj(k.namen))) aus[`kn:${id}`] = { v: auslagern(x, hash) };
    aus.kat = { a: k.ausgeblendet?.length ? k.ausgeblendet : null, f: k.folge?.length ? k.folge : null };
    for (const [tag, l] of Object.entries(obj(z.plan))) if (Array.isArray(l) && l.length) { const p = obj(obj(z.planPortionen)[tag]); aus[`t:${tag}`] = { l, p: Object.keys(p).length ? p : null }; }
    for (const n of Array.isArray(z.notizen) ? z.notizen : []) { const { id, ...x } = n; aus[`n:${id}`] = Object.fromEntries(Object.entries(x).filter(([, w]) => !nichts(w)).map(([f, w]) => [f, auslagern(w, hash)])); }
    for (const id of Object.keys(heft)) if (id.startsWith('t:') && !aus[id] && lebt(heft[id])) aus[id] = {};
    if (!roh) for (const [k2, sah] of Object.entries(halb)) { const i = k2.lastIndexOf('|'), id = k2.slice(0, i), f = k2.slice(i + 1), da = wert(heft[id], f); if (aus[id] && da !== undefined && fest(aus[id][f]) === sah) aus[id][f] = da; }
    return aus;
  },
  loeschbar: /^(?:[rokn]|kn):/,
  /** Ändert sich mit, wenn Rezepte verschwinden: solange die Frage „viele gelöscht“ offen ist, zählt es nicht. */
  nebenbei: /^t:/,
  /** Rezepte tragen ihre eigene Zeit: beim ersten Verbinden soll die spätere Änderung gewinnen, nicht das Gerät, das gerade dazukommt. */
  zeit(z, jetzt, heft, gast) { const m = new Map((z.rezepte || []).map((r) => [`r:${r.uid}`, Math.min(jetzt, Math.max(zeitVon(r.modified), zeitVon(r.created)))])); return (id) => (heft[id] ? jetzt : m.get(id) ?? (gast ? 1 : jetzt)) || 1; },
  /** Heft → Zustand. { zustand, halb, fehlt: Set der Bilder, weg: [gelöschte Rezepte] } */
  anwenden(z, heft, { hash, bild, normal = normalisiere }) {
    const roh = this.flach(z, heft, '', { hash, roh: true }), fehlt = new Set(), halb = {}, weg = []; let anders = false;
    /** Ein Feld mit Bildern: ganz oder gar nicht. Fehlt noch eines, bleibt hier stehen, was da ist (`jetzt`), und `halb` merkt sich, wie es aussieht. */
    const hol = (id, f, w, jetzt, sieht) => { const f2 = new Set(), x = einlagern(w, bild, f2); if (!f2.size) return x; for (const h of f2) fehlt.add(h); halb[`${id}|${f}`] = fest(sieht); return jetzt; };
    const da = new Set(), rezepte = [];
    for (const r of z.rezepte || []) {
      const id = `r:${r.uid}`, d = heft[id]; if (!istInhalt(r) || !d) { rezepte.push(r); continue; } da.add(id);
      if (!lebt(d)) { weg.push(r); anders = true; continue; }
      const soll = offenAus(d), ist = roh[id]; let neu = r;
      for (const f of new Set([...Object.keys(soll), ...Object.keys(ist)])) {
        if (f === 'img' && r.bildNach && soll.img) { neu = { ...neu, img: hol(id, f, soll.img, r.img, auslagern(r.img, hash)) }; delete neu.bildNach; continue; }   /* hier steht noch die Vorschau eines Startrezepts: es gilt das gemeinsame Bild, das Nachladen entfällt */
        if (fest(soll[f]) === fest(ist[f])) continue;
        if (f === 'i') { const i = hol(id, f, soll.i, null, ist.i); if (!i) continue; const alt = r.ings || [];
          neu = { ...neu, name: i.name, servings: i.servings, ings: (i.ings || []).map((x, n) => ({ ...x, id: n + 1, ck: !!alt.find((y) => y.name === x.name)?.ck })), steps: (i.steps || []).map((x, n) => ({ ...x, id: n + 1 })) }; continue; }
        if (soll[f] === undefined) { neu = { ...neu }; if (f === 'img') neu.img = ''; else delete neu[f]; continue; }
        const w = hol(id, f, soll[f], r[f], ist[f]); if (w !== r[f]) { neu = { ...neu, [f]: w }; if (f === 'img') delete neu.bildNach; }
      }
      if (neu !== r) { neu = normal({ ...neu, modified: new Date(Math.max(...Object.values(d).map((x) => x[1]))).toISOString() }); anders = true; }
      rezepte.push(neu);
    }
    let nr = rezepte.reduce((m, r) => (typeof r.id === 'number' && r.id > m ? r.id : m), 0);
    for (const [id, d] of Object.entries(heft)) if (id.startsWith('r:') && !da.has(id) && lebt(d)) { const s = offenAus(d); if (!s.i?.name) continue; const { i, ...rest } = s, neu = { ...einlagernTeil(i), uid: id.slice(2), id: ++nr }; for (const [f, w] of Object.entries(rest)) { const x = hol(id, f, w, undefined, undefined); if (x !== undefined) neu[f] = x; } rezepte.push(normal({ ...neu, modified: new Date(Math.max(...Object.values(d).map((x) => x[1]))).toISOString() })); anders = true; }
    function einlagernTeil(i) { const f2 = new Set(), x = einlagern(i, bild, f2); for (const h of f2) fehlt.add(h); return x; }
    const dinge = (v) => Object.entries(heft).filter(([id, d]) => id.startsWith(v) && lebt(d)).map(([id, d]) => [id.slice(v.length), offenAus(d), id]);
    const ordner = dinge('o:').filter(([, d]) => d.n).sort((a, b) => (a[1].p ?? 999) - (b[1].p ?? 999) || (a[0] < b[0] ? -1 : 1)).map(([id, d]) => ({ id, name: d.n, ...(d.i ? { ico: d.i } : {}), ...(d.e ? { event: d.e } : {}) }));
    const k0 = obj(z.kategorien), kat = offenAus(heft.kat || {}), platz = new Map((k0.eigene || []).map((c, i) => [c.id, i]));
    const kategorien = { ...k0, eigene: dinge('k:').filter(([, d]) => d.v).map(([id, d]) => ({ id, ...d.v })).sort((a, b) => (platz.get(a.id) ?? 999) - (platz.get(b.id) ?? 999) || (a.id < b.id ? -1 : 1)),
      namen: Object.fromEntries(dinge('kn:').filter(([, d]) => d.v).map(([id, d, voll]) => [id, hol(voll, 'v', d.v, obj(k0.namen)[id], roh[voll]?.v)]).filter(([, w]) => w)), ausgeblendet: Array.isArray(kat.a) ? kat.a : [], folge: Array.isArray(kat.f) ? kat.f : [] };
    const plan = {}, planPortionen = {}; for (const [tag, d] of dinge('t:')) { if (Array.isArray(d.l) && d.l.length) plan[tag] = d.l; if (d.p && plan[tag]) planPortionen[tag] = d.p; }
    const altN = new Map((z.notizen || []).map((n) => [n.id, n])), neuN = [];
    for (const [nid, d, voll] of dinge('n:')) { const alt = altN.get(nid), n = { id: nid }; for (const [f, w] of Object.entries(d)) { const x = hol(voll, f, w, alt?.[f], roh[voll]?.[f]); if (x !== undefined) n[f] = x; } const g = notizFeld(n); if (g) neuN.push(g); else if (alt) neuN.push(alt); }
    const reihe = new Map((z.notizen || []).map((n, i) => [n.id, i])), notizen = neuN.sort((a, b) => (reihe.get(a.id) ?? 1e6) - (reihe.get(b.id) ?? 1e6));
    const nimm = (name, neu) => { if (fest(auslagern(z[name] ?? (Array.isArray(neu) ? [] : {}), hash)) === fest(auslagern(neu, hash))) return z[name]; anders = true; return neu; };
    const zustand = { ...z, rezepte: anders ? rezepte : z.rezepte, ordner: nimm('ordner', ordner), kategorien: nimm('kategorien', kategorien), plan: nimm('plan', plan), planPortionen: nimm('planPortionen', planPortionen), notizen: nimm('notizen', notizen) };
    if (zustand.rezepte === z.rezepte && anders && rezepte.some((r, i) => r !== z.rezepte[i])) zustand.rezepte = rezepte;
    if (z.einkauf?.posten && anders) zustand.einkauf = listeBinden(listeLoesen(z.einkauf, z.rezepte), zustand.rezepte, true);   /* umbenannt oder weg: das Gericht auf der Liste bleibt, bis es dort jemand herunternimmt */
    return { zustand: anders ? zustand : z, halb, fehlt, weg };
  },
  /** Beim ersten Verbinden: Ordner und eigene Kategorien mit demselben Namen sind dieselben, auch wenn sie auf zwei Geräten verschiedene Kennungen haben. */
  angleichen(z, fern, ich = '') {
    /* Alte Nummern (alt-5) vergab jede App für sich: dasselbe Kürzel, zwei verschiedene Rezepte. Das eigene bekommt vorher eine eigene Kennung, samt Einkaufsliste, Wochenplan und Notizen. */
    const anders = new Map(); for (const r of z.rezepte || []) if (/^alt-/.test(r.uid)) { const f = wert(fern[`r:${r.uid}`], 'i'); if (f && gerichtName(f.name) !== gerichtName(r.name)) anders.set(r.uid, `${r.uid}~${ich.slice(0, 6)}`); }
    if (anders.size) { const u = (x) => anders.get(x) ?? x; z = { ...z, rezepte: z.rezepte.map((r) => (anders.has(r.uid) ? { ...r, uid: u(r.uid) } : r)), ...(z.einkauf?.posten ? { einkauf: { ...z.einkauf, posten: z.einkauf.posten.map((p) => (anders.has(p.uid) ? { ...p, uid: u(p.uid) } : p)) } } : {}),
      plan: Object.fromEntries(Object.entries(obj(z.plan)).map(([t, l]) => [t, Array.isArray(l) ? l.map(u) : l])), planPortionen: Object.fromEntries(Object.entries(obj(z.planPortionen)).map(([t, p]) => [t, Object.fromEntries(Object.entries(obj(p)).map(([k, w]) => [u(k), w]))])), notizen: Array.isArray(z.notizen) ? z.notizen.map((x) => (anders.has(x.rezept) ? { ...x, rezept: u(x.rezept) } : x)) : z.notizen }; }
    const n = (s) => String(s || '').trim().toLowerCase(), oFern = new Map(), kFern = new Map(), um = new Map(), umK = new Map();
    for (const [id, d] of Object.entries(fern)) if (lebt(d)) { if (id.startsWith('o:')) oFern.set(n(wert(d, 'n')), id.slice(2)); if (id.startsWith('k:')) kFern.set(n(wert(d, 'v')?.de), id.slice(2)); }
    for (const o of z.ordner || []) { const x = oFern.get(n(o.name)); if (x && x !== String(o.id) && !fern[`o:${o.id}`]) um.set(String(o.id), x); }
    for (const c of z.kategorien?.eigene || []) { const x = kFern.get(n(c.de)); if (x && x !== c.id && !fern[`k:${c.id}`]) umK.set(c.id, x); }
    if (!um.size && !umK.size) return z; const k = z.kategorien, un = (id) => umK.get(id) ?? id;
    return { ...z, ordner: (z.ordner || []).map((o) => (um.has(String(o.id)) ? { ...o, id: um.get(String(o.id)) } : o)), rezepte: z.rezepte.map((r) => (um.has(String(r.folder)) || umK.has(r.cat) ? { ...r, folder: um.get(String(r.folder)) ?? r.folder, cat: un(r.cat) } : r)),
      kategorien: { ...k, eigene: (k.eigene || []).map((c) => ({ ...c, id: un(c.id) })), namen: Object.fromEntries(Object.entries(k.namen || {}).map(([id, v]) => [un(id), v])), ausgeblendet: (k.ausgeblendet || []).map(un), folge: (k.folge || []).map(un) } };
  },
};
/** Was zuletzt hier war (`hier`) und jetzt fehlt, hat jemand hier gelöscht. Was nie hier ankam (Bild noch unterwegs, Rezept unlesbar), gilt nie als gelöscht. */
export const geloescht = (A, flach, heft, hier) => (hier || []).filter((id) => A.loeschbar.test(id) && lebt(heft[id]) && !flach[id]);
/** In welchem Teil auf dem Server ein Ding liegt: das Buch in 32 Teilen, damit eine Änderung nicht alles neu schickt. */
export function teilVon(art, id) { if (art === 'liste' || !id.startsWith('r:')) return 'kern'; let h = 0; for (const c of id.split('~')[0]) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `r${h % 32}`; }
/** Der Stand, der zu einem Merker gehört: was zuletzt hier war (`hier`), so wie es hier aussah (`halb`: ein Bild war noch unterwegs). */
export function grundAus(a) { const flach = {}; for (const id of a.hier || []) if (lebt(a.heft[id])) flach[id] = offenAus(a.heft[id]); for (const [k, sah] of Object.entries(a.halb || {})) { const i = k.lastIndexOf('|'), d = flach[k.slice(0, i)]; if (d) d[k.slice(i + 1)] = { '§sah': sah || 'null' }; } return grundlage(a.heft, flach); }

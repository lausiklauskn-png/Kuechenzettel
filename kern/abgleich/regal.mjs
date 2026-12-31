// Küchen-Kern · Regal: Bücher auf dem Server, gemeinsam mit Freunden (Klaus 29.12.2026: „feste Rezepte, die in der Bibliothek sind … über das Plus … jeder fügt etwas hinzu, dann sind beide drin“).
// Etwas anderes als der Abgleich eigener Geräte (abgleich.mjs): diese Bücher bleiben auf dem Server liegen, und hinaus geht nur, was jemand mit „Aktualisieren“ hinausschickt.
//  - EIN Fach je Kreis (`bleibt` auf dem Server). Darin ein Verzeichnis (Teil `regal`) und je Buch dieselben Teile wie beim Abgleich (`kern`, `r0`…`r31`, je Bild einer), jedes Buch mit eigenem
//    Schlüssel aus dem Schlüssel des Kreises. Erkannt wird ein Buch an seiner Kennung, nie am Namen.
//  - Zusammengeführt wird mit gleich.mjs: Neues von beiden bleibt, haben zwei denselben Rezepttext geändert, bleiben beide Fassungen.
//  - ⛔ Reihenfolge: ERST kommt das Fremde ins Heft, DANN wird das Hiesige damit verglichen (`lokal`). Sonst gälte als eigene Änderung, was nur ein älterer Stand ist oder über den Abgleich eigener
//    Geräte herkam: Gelöschtes käme wieder, Kopien vermehrten sich (unabhängige Prüfung 29.12.2026, zwölf Funde).
//  - ⛔ Woran ein Buch zu seinem gemeinsamen gehört: an der Marke IM Buch (`zustand.regal = { id, s }`), nie am Namen. `s` ist das Siegel des zuletzt eingesetzten Stands. Passt es nicht
//    (alte Sicherung, zweites Fenster, „Rückgängig“), gilt nichts als weggenommen und kein Text als Nachfolger: ein unbekannter Text kommt als zweite Fassung dazu, ein bekannter (`_x`) ist nur alt.
//    Uhrzeiten entscheiden darüber nie: Uhren gehen vor.
//  - ⛔ Was hier fehlt oder leer ist, löscht auf dem Server nie etwas, auch kein Bild und keinen Ordner: es wird nur hier nicht gezeigt (`weg`, `leer`). Für alle gelöscht wird nur ausdrücklich
//    (`fuerAlleWeg`); wer es hatte, auch der Löschende, kann es 30 Tage zurückholen (Korb, unabhängig von der Verbindung).
//  - Persönliches geht nie hinaus (`app.privat`: Sterne, Kosten, Wochenplan, Notizbuch, Reihenfolge) und wird je Rezept gemerkt: kommt es wieder, sind die Sterne wieder da.
//  - Zustand und Merker werden in EINEM Schreiben gespeichert, scheitert es, gilt der alte Zustand. Nach jedem Warten wird geprüft, ob noch dasselbe Buch offen ist (`hier`).
import { fest, mischen, wegNehmen, schlank, lebt, wert, offenAus, merken } from './gleich.mjs';
import { buch, teilVon, bilderIn, markenIn } from './kueche.mjs';
import { AbgleichFehler, SERVER, netz, bund, unterBund, einschliessen, aufschliessen, teilName, verpacken, auspacken, bildVerpacken, bildAuspacken, codeKennung, zugangLesen, serverForm, zufall, hex, unhex, sha } from './briefkasten.mjs';
import { codeLesen, codeMuss, codeZeigen, tuerNeu, tuerPflegen, tuerAuf, codeVerwahren, codeAus, faellig } from './tuer.mjs';

/** Festes Kennwort für alle Koch-Apps: ein Link öffnet dieselbe gemeinsame Bibliothek im Rezeptbuch und im Mixarium (Klaus 29.12.2026: „auf eine Bibliothek zugreifen“). Nie ändern. */
const KREIS = 'kueche-abgleich-1';
const REGAL = 'regal', LINK = (id) => 'regal:b:' + id, LISTE = 'regal:buecher', KORB = 'regal:korb', TAG = 86400000, BILD_MAX = 4000000, NAME_MAX = 80;
const nein = (art) => { throw new AbgleichFehler(art); };
const b64url = (t) => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (t) => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
async function gleichzeitig(l, n, tun) { const r = [...l]; let fehler = null; await Promise.all(Array.from({ length: Math.min(n, r.length) }, async () => { while (r.length && !fehler) try { await tun(r.shift()); } catch (e) { fehler = e; } })); if (fehler) throw fehler; }

/** Eine Einladung aus einem Text lesen: { geheim, server, titel } oder null. */
export function einladungLesen(t) {
  const m = /buecher=([A-Za-z0-9_-]{40,})/.exec(String(t || '')); if (!m) return null;
  try { const d = JSON.parse(unb64url(m[1])), server = d.s ? serverForm(d.s) : SERVER; return d.v === 1 && /^[0-9a-f]{64}$/.test(d.k) && server ? { geheim: d.k, server, titel: String(d.t || '').slice(0, NAME_MAX) } : null; } catch { return null; }
}

/** app: { lager, zustand() (mit `regal`), setze(z, info), schreibe(dazu), buchName(), kopieName(name, von), adresse (Seite der App, für den Einladungslink), art? (Datenform, sonst Rezepte), privat: { dinge: RegExp, felder: [] }, sorte? (Kennwort der App: in einer Bibliothek liegen Bücher mehrerer Apps, jede sieht und fasst nur ihre an; ohne = Rezeptbuch), server?, sperre? } */
export function regal(app) {
  const sorte = app.sorte || '', meins = (d) => String(wert(d, 'f') || '') === sorte, B = app.art || buch, netze = {}, netzVon = (s) => (netze[s] ||= netz(s)), privat = { dinge: app.privat?.dinge || /^(?:[tn]:|kat$)/, felder: new Set([...(app.privat?.felder || ['rating', 'kosten'])]) };
  const hashVon = new Map(), bildVon = new Map(), hash = (t) => hashVon.get(t);
  let R = null, links = {}, korb = [], geladen = null;   /* R: der Kreis; links: { kennung: buchname } der Bücher, die es hier gibt (der Name nur für die Anzeige) */

  const bilderVon = (z) => bilderIn([z.rezepte, z.notizen, z.kategorien?.namen]);
  async function bereit() { for (;;) { const neu = [...bilderVon(app.zustand())].filter((t) => !hashVon.has(t)); if (!neu.length) return; for (const t of neu) { const h = (await sha(t)).slice(0, 32); hashVon.set(t, h); bildVon.set(h, t); } } }
  function aufraeumen() { const da = bilderVon(app.zustand()); for (const [t, h] of hashVon) if (!da.has(t)) { hashVon.delete(t); if (bildVon.get(h) === t) bildVon.delete(h); } }
  const laden = () => (geladen ||= (async () => { R = await app.lager.hol(REGAL); links = (await app.lager.hol(LISTE)) || {}; korb = (await app.lager.hol(KORB)) || []; })());
  const allein = (tun) => { const l = globalThis.navigator?.locks, k = 'kueche-regal-' + (app.sperre || ''), los = async () => { geladen = null; await laden(); return tun(); }; return l ? l.request(k, los) : (allein.kette = (allein.kette || Promise.resolve()).then(los, los)); };
  /** Die Kennung des offenen Buchs. Jeder Tipp hält sie sofort fest; ist nach einem Warten ein anderes offen, fasst niemand mehr etwas an. */
  const offenes = () => app.zustand().regal?.id || null, hier = (id) => offenes() === id;
  let buende = {}; const kreis = async () => (buende[R.fach] ||= { geheim: await aufschliessen(R), oben: null, je: {} }), oben = async () => { const k = await kreis(); return (k.oben ||= await bund(k.geheim, KREIS)); }, je = async (id) => { const k = await kreis(); return (k.je[id] ||= await unterBund(k.geheim, 'buch:' + id, KREIS)); };

  // ---------- Hier ↔ Heft ----------
  /** Kurzer Abdruck eines Werts (rechnet ohne Warten; nur zum Wiedererkennen, nicht zum Schutz). */
  const kurz = (w) => { const t = fest(w); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  const LEER = kurz(null);
  /* Welche Rezepttexte je im gemeinsamen Buch standen (`_x`, nur Abdrücke). Beim Zusammenführen werden die Listen vereint, auch über Gelöschtes und Gekürztes hinweg. */
  const texteVon = (...hefte) => { const aus = {}; for (const h of hefte) for (const [id, d] of Object.entries(h || {})) if (id.startsWith('r:') && d) { const s = (aus[id] ||= new Set()); for (const x of Array.isArray(d._x?.[0]) ? d._x[0] : []) s.add(String(x)); if (d.i?.[0]) s.add(kurz(d.i[0])); } return aus; };
  const texteDazu = (heft, texte) => { for (const [id, s] of Object.entries(texte)) if (heft[id]) heft[id]._x = [[...s].sort().slice(0, 400), 0, '']; };
  const teilen = (flach) => { const aus = {}; for (const [id, d] of Object.entries(flach)) if (!privat.dinge.test(id)) aus[id] = Object.fromEntries(Object.entries(d).filter(([f]) => !privat.felder.has(f) && !(f === 'p' && id.startsWith('o:')))); return aus; };
  const flachRoh = (l, z) => B.flach(z, l.heft, l.geraet, { hash, roh: true });
  /** Eine zweite Fassung, die der Abgleich eigener Geräte angelegt hat, mit einem Text, den das gemeinsame Buch längst als älteren kennt: beide Geräte hatten nur verschiedene Stände von dort. Sie geht nicht hinaus, hier wandert sie in den Korb. */
  const altFassung = (id, d, texte) => { const i = id.indexOf('~'), s = i > 0 && texte[id.slice(0, i)]; return !!s && [String(d.i.name || ''), String(d.i.name || '').replace(/ \([^()]*\)$/, '')].some((name) => s.has(kurz({ ...d.i, name }))); };
  /** Was hier anders ist als beim letzten Einsetzen, kommt ins Heft. Das Heft ist schon auf dem neuesten Stand. Ohne Warten. */
  function lokal(l) {
    const z = app.zustand(), jetzt = Date.now(), gilt = !!l.s && z.regal?.s === l.s, roh = flachRoh(l, z), flach = teilen(roh), texte = texteVon(l.heft), kopien = [], neu = {}; l.alt = [];
    for (const [id, d] of Object.entries(roh)) if (id.startsWith('r:')) for (const f of privat.felder) { if (d[f] !== undefined) (l.privat[id] ||= {})[f] = d[f]; else if (gilt && l.privat[id]) delete l.privat[id][f]; }
    if (gilt) for (const id of l.hier) if (B.loeschbar.test(id) && !flach[id] && !l.weg.includes(id)) l.weg.push(id);
    l.weg = l.weg.filter((id) => !flach[id] && lebt(l.heft[id]));
    for (const [id, d] of Object.entries(flach)) {
      const h = l.heft[id], b = l.basis[id] || {}, rez = id.startsWith('r:'); if (!h) { if (rez && altFassung(id, d, texte)) l.alt.push(id); else neu[id] = d; continue; }
      if (!lebt(h)) { if (rez ? l.zurueck?.includes(id) || !texte[id]?.has(kurz(d.i)) : !b.da) neu[id] = d; continue; }   /* für alle gelöscht: nur ein Text, den dort nie jemand sah, bringt es zurück */
      const stueck = {}; for (const f of new Set([...Object.keys(d), ...Object.keys(h).filter((x) => x[0] !== '_')])) {
        const w = d[f] ?? null, dort = h[f]?.[0] ?? null, wk = kurz(w), dk = kurz(dort), marke = `${id}|${f}`; if (wk === dk) { delete l.leer[marke]; continue; }
        if (wk === LEER) { if (gilt && f !== 'i' && b[f] !== undefined && b[f] !== LEER) l.leer[marke] = dk; continue; } delete l.leer[marke];   /* leer gemacht: gilt nur hier, bis dort etwas Neues steht */
        if (b[f] === wk) continue;   /* hier unverändert, dort neuer */
        if (rez && f === 'i') { if (texte[id]?.has(wk)) continue; if (gilt && b.i === dk) { stueck.i = w; continue; } texte[id]?.add(wk); const fas = { i: [structuredClone(w), Math.max(1, h.i[1] - 1), l.geraet] }; kopien.push(...mischen(l.heft, { [id]: fas }, { kopieName: (n, g) => app.kopieName(n, wert(l.heft[`g:${g}`], 'name') || '') }).kopien); continue; }
        if ((gilt && l.basis[id]) || dk === LEER) stueck[f] = w;
      }
      if (Object.keys(stueck).length) merken(l.heft, { [id]: { ...offenAus(h), ...stueck } }, l.geraet, () => jetzt);
    }
    delete l.zurueck; merken(l.heft, neu, l.geraet, () => jetzt); if (wert(l.heft[`g:${l.geraet}`], 'name') !== R.name) merken(l.heft, { [`g:${l.geraet}`]: { name: R.name } }, l.geraet, () => jetzt);
    texteDazu(l.heft, texteVon(l.heft, Object.fromEntries(Object.entries(texte).map(([id, s]) => [id, { _x: [[...s]] }])))); return kopien;
  }
  /** Das Heft gilt, bis auf das, was hier weggenommen oder leer gemacht wurde, und das Persönliche, das nur hier steht. */
  function anwenden(id, l, kopien) {
    const z = app.zustand(), roh = flachRoh(l, z), weg = new Set(l.weg), h = {}, platz = new Map((z.ordner || []).map((o, i) => [`o:${o.id}`, i]));
    for (const [d, x] of Object.entries(l.heft)) if (!weg.has(d)) { h[d] = Object.fromEntries(Object.entries(x).filter(([f]) => f !== '_x' && !(l.leer[`${d}|${f}`] && l.leer[`${d}|${f}`] === kurz(x[f][0])))); if (d.startsWith('o:')) h[d].p = [platz.get(d) ?? 900, 1, '']; }
    for (const [d, x] of Object.entries(roh)) if (privat.dinge.test(d)) h[d] = Object.fromEntries(Object.entries(x).map(([f, w]) => [f, [w, 1, '']]));
    for (const [d, p] of Object.entries(l.privat)) if (h[d] && lebt(h[d])) for (const [f, w] of Object.entries(p)) h[d][f] = [w, 1, ''];
    for (const d of l.alt || []) h[d] = { i: [roh[d]?.i, 1, ''], _da: [{ x: 1 }, 0, ''], _weg: [{ x: 1 }, 1, ''] };
    const r = B.anwenden(z, h, { hash, bild: (x) => bildVon.get(x) }), vor = new Map((z.rezepte || []).map((x) => [x.uid, x])), neu = [], anders = [];
    for (const x of r.zustand.rezepte) { const a = vor.get(x.uid); if (!a) neu.push(x.name); else if (a !== x && fest(roh[`r:${x.uid}`]?.i) !== fest(l.heft[`r:${x.uid}`]?.i?.[0])) anders.push(x.name); }
    const gleich = r.zustand === z && !!l.s && z.regal?.s === l.s; if (!gleich) { l.s = hex(zufall(6)); app.setze({ ...r.zustand, regal: { id, s: l.s } }, { kopien, weg: r.weg }); }
    const z2 = app.zustand(), f2 = teilen(flachRoh(l, z2)); l.fehlt = [...r.fehlt]; l.hier = Object.keys(f2).filter((d) => l.heft[d]); l.basis = Object.fromEntries(l.hier.map((d) => [d, { da: 1, ...Object.fromEntries([...new Set([...Object.keys(f2[d]), ...Object.keys(l.heft[d]).filter((f) => f[0] !== '_')])].map((f) => [f, kurz(f2[d][f])])) }]));
    if (r.weg.length) korbDazu(id, r.weg);
    return { neu, anders, weg: r.weg.filter((x) => !l.alt?.includes(`r:${x.uid}`)).map((x) => x.name), vorher: gleich ? null : z };
  }
  const korbDazu = (id, rezepte) => { korb = [...rezepte.map((x) => ({ zeit: Date.now(), buch: id, name: links[id] || '', rezept: x })), ...korb].filter((x) => x.zeit > Date.now() - 30 * TAG); };
  /** Zustand, Merker und Korb in einem Schreiben. Scheitert es, steht hier wieder, was vorher da stand: sonst fehlte ein gelöschtes Rezept, ohne im Korb zu liegen. */
  async function festhalten(id, l, vorher) { const jetzt = app.zustand(); try { await app.schreibe({ [LINK(id)]: l, [KORB]: korb }); } catch (e) { geladen = null; if (vorher && app.zustand() === jetzt) app.setze(vorher, { kopien: [], weg: [], zurueck: true }); throw e; } }

  // ---------- Verzeichnis ----------
  const eintraege = () => Object.entries(R.heft).filter(([id, d]) => id.startsWith('b:') && lebt(d) && meins(d)).map(([id, d]) => ({ id: id.slice(2), ...offenAus(d) })).filter((x) => x.n).map((x) => ({ id: x.id, name: String(x.n), anzahl: Number(x.a) || 0, von: String(x.v || ''), zeit: Number(x.z) || 0, hier: links[x.id] || null, neu: R.gesehen[x.id] !== x.z })).sort((a, b) => a.name.localeCompare(b.name));
  async function verzeichnisHolen(da) {
    const o = await oben(), n = await teilName(o, 'regal'); if (!da[n] || R.teil?.stand === da[n]) { if (!da[n]) R.teil = null; return n; }
    const r = await netzVon(R.server).holen(o, n); if (!r) return n; const t = await auspacken(o, n, r.bytes); mischen(R.heft, JSON.parse(t)); if (R.heft.r) R.titel = String(wert(R.heft.r, 'n') || R.titel); R.teil = { stand: r.stand, inhalt: await sha(t) }; await app.lager.setz(REGAL, R); return n;
  }
  /** Das Verzeichnis ändern und hinlegen; war jemand schneller, erst lesen. */
  async function verzeichnis(tun) {
    const o = await oben(), N = netzVon(R.server);
    for (let i = 0; i < 8; i++) { const da = await N.liste(o), n = await verzeichnisHolen(da); tun(); const t = fest(R.heft), s = await sha(t); if (R.teil?.inhalt === s) return; const st = await N.legen(o, n, R.teil?.stand || 0, await verpacken(o, n, t)); if (st !== null) { R.teil = { stand: st, inhalt: s }; await app.lager.setz(REGAL, R); return; } R.teil = null; await new Promise((r) => setTimeout(r, 100 + Math.random() * 300)); }
    nein('streit');
  }

  async function neuerKreis(ausweis, s, titel, name) { const geheim = zufall(32), besitz = hex(zufall(32)), b = await bund(geheim, KREIS); await netzVon(s).anlegenBleibt(ausweis, b, besitz); await aufnehmen(geheim, s, String(titel || '').trim().slice(0, NAME_MAX), name, besitz); await verzeichnis(() => merken(R.heft, { r: { n: R.titel } }, R.geraet, () => Date.now())); }
  const paketKreis = async () => ({ v: 1, k: hex((await kreis()).geheim), t: R.titel });
  /** Die Bücher bleiben liegen, die Tür zum Code nicht: wer ihn kennt, legt sie beim Nachsehen neu hin. */
  async function codePflegen() { if (!faellig(R?.code)) return; try { await tuerPflegen(netzVon(R.server), await codeAus(R.code), 'buecher', await paketKreis(), KREIS); R.code = { ...R.code, zeit: Date.now() }; } catch (e) { if (e?.art !== 'fach' && e?.art !== 'beendet') throw e; delete R.code; } await app.lager.setz(REGAL, R); }

  /** Weggenommene Bücher: nach 30 Tagen verschwindet auch ihr Inhalt vom Server, sobald jemand aus dem Kreis nachsieht. */
  async function pflege(da) {
    const alt = Object.entries(R.heft).filter(([x, d]) => x.startsWith('b:') && !lebt(d) && !d._k && d._weg[1] < Date.now() - 30 * TAG); if (!alt.length) return; const N = netzVon(R.server);
    for (const [x] of alt) { const b = await je(x.slice(2)), weg = []; for (const t of TEILE) { const n = await teilName(b, t); if (da[n] === undefined) continue; const r = await N.holen(b, n); if (!r) continue; weg.push([n, r.stand]); try { for (const h of markenIn(JSON.parse(await auspacken(b, n, r.bytes)), true)) { const m = await teilName(b, 'b:' + h); if (da[m] !== undefined) weg.push([m, da[m]]); } } catch { /* unlesbar: trotzdem weg */ } } await gleichzeitig(weg, 4, ([n, s]) => N.teilWeg(b, n, s)); }
    await verzeichnis(() => schlank(R.heft, Date.now()));
  }

  // ---------- Ein Buch ----------
  const TEILE = ['kern', ...Array.from({ length: 32 }, (_, i) => `r${i}`)];
  /** Gehört das offene Buch zu einem gemeinsamen? Marke UND Name müssen passen: umbenannt ist es ein eigenes Buch. */
  const passt = (id) => !!id && links[id] !== undefined && links[id].toLowerCase() === String(app.buchName() || '').toLowerCase();
  /** Dieselbe alte Nummer (alt-7), hier und dort ein anderes Rezept: das hiesige bekommt eine eigene, samt Wochenplan. Gleichnamige Ordner werden einer. */
  function angleichen(l) { const z = app.zustand(); if (!B.angleichen) return; const da = new Set(l.hier), fern = Object.fromEntries(Object.entries(l.heft).filter(([id, d]) => !da.has(id) && lebt(d))), g = B.angleichen(z, fern, l.geraet); if (g !== z) app.setze({ ...g, regal: z.regal }, { kopien: [], weg: [], still: true }); }
  async function bildHolen(N, b, da, h) { const n = await teilName(b, 'b:' + h); if (da[n] === undefined) return false; const r = await N.holen(b, n); if (!r) return false; try { const t = await bildAuspacken(b, n, r.bytes); if ((await sha(t)).slice(0, 32) === h) { bildVon.set(h, t); hashVon.set(t, h); return true; } } catch { /* unlesbar */ } if (await N.teilWeg(b, n, r.stand).catch(() => false)) delete da[n]; return false; }   /* kaputt angekommen: weg damit, dann legt es neu hin, wer es hat */
  /** Das offene Buch: Neues hereinholen, mit `hinaus` auch das Eigene hinausschicken. */
  async function runde(id, hinaus) {
    const l = await app.lager.hol(LINK(id)); if (!l) return null; const name = links[id], aus = { neu: [], anders: [], weg: [], kopien: [], hinaus: 0, name }, weiter = () => hier(id) && passt(id), gewechselt = () => ({ ...aus, gewechselt: true });
    const einsetzen = async (kopien) => { const x = anwenden(id, l, kopien); aus.kopien.push(...kopien.map((k) => k.name)); for (const k of ['neu', 'anders', 'weg']) for (const n of x[k]) if (!aus[k].includes(n)) aus[k].push(n); return x.vorher; };
    const N = netzVon(R.server), b = await je(id), namen = new Map(); for (const t of TEILE) namen.set(await teilName(b, t), t);
    for (let versuch = 0; ; versuch++) {
      const da = await N.liste(b); await verzeichnisHolen(da); const e = R.heft[`b:${id}`]; if (e && !lebt(e)) return { ...aus, entfernt: true };
      const fern = [], geholt = {}; for (const n of Object.keys(l.teile)) if (da[n] === undefined) delete l.teile[n];
      /* Ein Teil ist unlesbar: wer schon weiß, was darin stand, legt ihn neu hin; wer es nicht weiß, hört auf. Überschrieben wird nie, was niemand kennt. */
      await gleichzeitig([...namen.keys()].filter((n) => da[n] !== undefined && l.teile[n]?.stand !== da[n]), 4, async (n) => { const r = await N.holen(b, n); if (!r) return; let t = ''; try { t = await auspacken(b, n, r.bytes); const h = JSON.parse(t); if (!h || typeof h !== 'object') throw 0; fern.push(h); } catch { if (!Object.keys(l.heft).some((x) => teilVon('buch', x) === namen.get(n))) { if (!t) await N.teilWeg(b, n, r.stand).catch(() => {}); nein('unlesbar'); }   /* mit dem richtigen Schlüssel nicht zu öffnen: weg damit, dann legt ihn neu hin, wer das Buch hat */ geholt[n] = { stand: r.stand, inhalt: '' }; return; } geholt[n] = { stand: r.stand, inhalt: await sha(t) }; });
      await bereit(); if (!weiter()) return gewechselt();
      const kopien = [], texte = texteVon(l.heft, ...fern), kn = (n, g) => app.kopieName(n, [l.heft, ...fern].map((x) => wert(x[`g:${g}`], 'name')).find(Boolean) || '');
      for (const h of fern) kopien.push(...mischen(l.heft, h, { kopieName: kn, beleben: B.beleben }).kopien); schlank(l.heft, Date.now()); texteDazu(l.heft, texte); Object.assign(l.teile, geholt);
      angleichen(l); await bereit(); if (!weiter()) return gewechselt(); kopien.push(...lokal(l)); await festhalten(id, l, await einsetzen(kopien));
      // Bilder herein, dann noch einmal einsetzen (inzwischen kann hier jemand weitergearbeitet haben)
      let neueBilder = 0; await gleichzeitig([...l.fehlt], 3, async (h) => { if (await bildHolen(N, b, da, h)) neueBilder++; }); if (neueBilder) { await bereit(); if (!weiter()) return gewechselt(); await festhalten(id, l, await einsetzen(lokal(l))); }
      const teile = {}; for (const t of TEILE) teile[t] = {}; for (const [ding, d] of Object.entries(l.heft)) teile[teilVon('buch', ding)][ding] = d;
      const offen = []; for (const [n, t] of namen) { const inhalt = fest(teile[t]), s = await sha(inhalt); if (l.teile[n]?.inhalt !== s && !(inhalt === '{}' && da[n] === undefined)) offen.push([n, inhalt, s]); }
      l.offen = offen.length > 0; let streit = false, hin = 0;
      if (hinaus) {
        const soll = markenIn(l.heft), bilder = []; for (const h of soll) if (bildVon.has(h)) { const n = await teilName(b, 'b:' + h); if (da[n] === undefined) bilder.push([n, bildVon.get(h)]); }
        aus.zuGross = bilder.filter(([, t]) => t.length * 0.75 >= BILD_MAX).length;
        await gleichzeitig(bilder.filter(([, t]) => t.length * 0.75 < BILD_MAX), 3, async ([n, t]) => { await N.legen(b, n, 0, await bildVerpacken(b, n, t)); });   /* erst die Bilder, dann der Text: sonst sähen andere ein Rezept ohne Bild */
        await gleichzeitig(offen, 3, async ([n, inhalt, s]) => { const st = await N.legen(b, n, l.teile[n]?.stand || 0, await verpacken(b, n, inhalt)); if (st === null) { streit = true; delete l.teile[n]; return; } l.teile[n] = { stand: st, inhalt: s }; hin++; });
        aus.hinaus += hin; if (!streit) { l.offen = false; const seit = {}; for (const h of new Set([...Object.keys(l.bilder), ...soll])) { if (soll.has(h)) { seit[h] = 0; continue; } const s = l.bilder[h] || Date.now(); if (s > Date.now() - 30 * TAG) { seit[h] = s; continue; } const n = await teilName(b, 'b:' + h); if (da[n] !== undefined) await N.teilWeg(b, n, da[n]).catch(() => {}); } l.bilder = seit; }   /* Bilder, die seit 30 Tagen niemand mehr braucht */
      }
      await app.lager.setz(LINK(id), l);
      if (streit) { if (versuch > 6) nein('streit'); await new Promise((r) => setTimeout(r, 150 + Math.random() * 400)); continue; }
      if (hin || (hinaus && !e)) { const z = Date.now(), a = Object.entries(l.heft).filter(([d, x]) => d.startsWith('r:') && lebt(x)).length; await verzeichnis(() => { const da2 = R.heft[`b:${id}`]; if (da2 && !lebt(da2)) return; merken(R.heft, { [`b:${id}`]: { n: offenAus(da2 || {}).n || l.titel || name, a, v: R.name, z, ...(sorte ? { f: sorte } : {}) } }, R.geraet, () => z); }); }
      R.gesehen[id] = wert(R.heft[`b:${id}`], 'z'); await app.lager.setz(REGAL, R); aus.offen = l.offen; aus.versteckt = l.weg.filter((x) => x.startsWith('r:')).length; aufraeumen(); return aus;
    }
  }
  const linkNeu = (titel) => ({ titel, geraet: hex(zufall(8)), heft: {}, hier: [], basis: {}, privat: {}, leer: {}, fehlt: [], weg: [], bilder: {}, teile: {}, s: '', offen: true });
  async function aufnehmen(geheim, server, titel, name, besitz) { R = { v: 1, server, fach: (await bund(geheim, KREIS)).fach, ...(await einschliessen(geheim)), geraet: hex(zufall(8)), name: String(name || '').trim().slice(0, 40) || '?', titel, heft: {}, gesehen: {}, teil: null, ...(besitz ? { besitz } : {}) }; links = {}; buende = {}; await app.lager.setz(REGAL, R); await app.lager.setz(LISTE, links); }
  const muss = () => R || nein('keinregal');
  async function loesen(id) { if (!id || links[id] === undefined) return false; delete links[id]; await app.lager.setz(LISTE, links); await app.lager.weg(LINK(id)); if (hier(id)) { const { regal: _weg, ...z } = app.zustand(); app.setze(z, { kopien: [], weg: [], still: true }); } return true; }
  /** Eine Handlung am offenen Buch: welches gemeint ist, steht beim Tippen fest (`id`), nicht erst, wenn die Reihe drankommt. */
  const amBuch = (tun) => { const id = offenes(); return allein(async () => { if (!R || !hier(id) || !passt(id)) return null; const l = await app.lager.hol(LINK(id)); if (!l) return null; await bereit(); return hier(id) && passt(id) ? tun(l, id) : null; }); };
  return {
    laden: async () => { await laden(); return !!R; }, an: () => !!R, lage: () => (R ? { titel: R.titel, name: R.name, server: R.server, eigen: R.server !== (app.server || SERVER), mein: !!R.besitz, buecher: eintraege() } : null),
    /** Gehört dieses Buch der Bibliothek zu einem auf dem Server? */
    verbunden: (name) => (String(name).toLowerCase() === String(app.buchName() || '').toLowerCase() ? passt(offenes()) : Object.values(links).some((n) => n.toLowerCase() === String(name).toLowerCase())),
    /** Ein Regal anlegen: mit dem Zugangscode (oder der Einladung) von der Datei-Post. */
    anlegen: (eingabe, titel, name, server) => allein(async () => { if (R) nein('schonda'); const g = zugangLesen(eingabe) || nein('codeform'); await neuerKreis(await codeKennung(g.code), g.server || server || app.server || SERVER, titel, name); }),
    // ---------- Vier Ziffern, dann ein Code (Klaus 30.12.2026) ----------
    /** Die vier Ziffern schalten nur den Server frei: danach mit einem Code dazukommen. Sie öffnen nie eine Bibliothek, und eine neue geht nur mit einer Einladung: ihre Bücher bleiben auf dem Server liegen. */
    async freischalten(ziffern, server) { if (!/^\d{4}$/.test(ziffern)) nein('vier_ziffern'); await netzVon(server || app.server || SERVER).frei(ziffern); },
    /** Der Code dieser Bibliothek, für Freunde (statt des langen Links). Er öffnet nur sie, nie die eigenen Geräte. */
    code: () => allein(async () => { muss(); if (R.code) return codeZeigen(await codeAus(R.code)); const c = await tuerNeu(netzVon(R.server), await oben(), 'buecher', await paketKreis(), KREIS); R.code = await codeVerwahren(c); await app.lager.setz(REGAL, R); return codeZeigen(c); }),
    istCode: async (t) => !!(await codeLesen(t, 'buecher')),
    mitCode: (eingabe, name, server) => allein(async () => { const s = server || app.server || SERVER, c = await codeMuss(eingabe, 'buecher'), d = await tuerAuf(netzVon(s), c, 'buecher', KREIS); if (d.v !== 1 || !/^[0-9a-f]{64}$/.test(d.k)) nein('fassung'); const geheim = unhex(d.k), b = await bund(geheim, KREIS); if (R && R.fach === b.fach) return; if (R) nein('schonda'); await netzVon(s).liste(b); await aufnehmen(geheim, s, String(d.t || '').slice(0, NAME_MAX), name); R.code = await codeVerwahren(c, 0); await app.lager.setz(REGAL, R); await verzeichnisHolen(await netzVon(R.server).liste(await oben())); await codePflegen().catch(() => {}); }),
    /* Freunde hängen am Zugang dessen, der die Bibliothek angelegt hat: die Ziffern gehören nur ihm. */
    async freiLage() { await laden(); muss(); if (!R.besitz) nein('besitzer'); return netzVon(R.server).freiLage(await oben(), R.besitz); },
    async freiSetzen(ziffern) { await laden(); muss(); if (!R.besitz) nein('besitzer'); await netzVon(R.server).freiSetzen(await oben(), ziffern, R.besitz); },
    /** Der Link für Freunde. Er trägt den Schlüssel hinter dem `#`: den bekommt kein Server zu sehen. */
    async einladung() { await laden(); muss(); const k = await kreis(); return `${app.adresse}#buecher=${b64url(JSON.stringify({ v: 1, k: hex(k.geheim), ...(R.server === SERVER ? {} : { s: R.server }), t: R.titel }))}`; },
    beitreten: (text, name) => allein(async () => { const e = einladungLesen(text) || nein('einladung'), geheim = unhex(e.geheim), b = await bund(geheim, KREIS); if (R && R.fach === b.fach) return; if (R) nein('schonda'); await netzVon(e.server).liste(b); await aufnehmen(geheim, e.server, e.titel, name); await verzeichnisHolen(await netzVon(R.server).liste(await oben())); }),
    /** Nachsehen, was auf dem Server liegt. */
    buecher: () => allein(async () => { muss(); const da = await netzVon(R.server).liste(await oben()); await verzeichnisHolen(da); await pflege(da).catch(() => {}); await codePflegen().catch(() => {}); return eintraege(); }),
    /** Das offene Buch auf den Server legen. Es bekommt seine Marke sofort; wird gleich danach ein anderes geöffnet, geht jenes nicht mit. */
    hinauf(titel) {
      if (!R) return Promise.reject(new AbgleichFehler('keinregal')); const name = app.buchName(), id = hex(zufall(8)); if (!name) return Promise.reject(new AbgleichFehler('keinbuch')); if (passt(offenes())) return Promise.reject(new AbgleichFehler('schonda'));
      app.setze({ ...app.zustand(), regal: { id, s: '' } }, { kopien: [], weg: [], still: true });
      return allein(async () => { muss(); await app.lager.setz(LINK(id), linkNeu(String(titel || name).slice(0, NAME_MAX))); links[id] = name; await app.lager.setz(LISTE, links); return runde(id, true); });
    },
    /** Ein Buch vom Server füllt das offene, leere Buch (die App hat es eben dafür angelegt). */
    herein(id) {
      const name = app.buchName(); if (!R || !name || !eintraege().some((x) => x.id === id)) return Promise.reject(new AbgleichFehler(!R ? 'keinregal' : !name ? 'keinbuch' : 'buchweg'));
      app.setze({ ...app.zustand(), regal: { id, s: '' } }, { kopien: [], weg: [], still: true });
      return allein(async () => { muss(); await app.lager.setz(LINK(id), linkNeu(eintraege().find((x) => x.id === id)?.name || name)); links[id] = name; await app.lager.setz(LISTE, links); return runde(id, false); });
    },
    /** „Aktualisieren“ (hinaus: auch das Eigene) oder beim Öffnen (nur herein). null = das offene Buch liegt nicht auf dem Server. */
    aktualisieren(hinaus) { const id = offenes(); return allein(async () => { if (!R) return null; if (!hier(id) || !passt(id)) { await verzeichnisHolen(await netzVon(R.server).liste(await oben())); return null; } const r = await runde(id, hinaus); if (r?.entfernt) await loesen(id); await codePflegen().catch(() => {}); return r; }); },
    /** Ein Buch heißt jetzt anders: ein eigenes, ohne Verbindung zum gemeinsamen. */
    loesen: (name) => allein(async () => { for (const id of Object.keys(links)) if (links[id].toLowerCase() === String(name).toLowerCase()) await loesen(id); }),
    /** Was hier weggenommen wurde, im gemeinsamen Buch aber steht; und was für alle gelöscht wurde und 30 Tage zurückzuholen ist (aus allen Büchern). */
    entfernt: async () => { await laden(); const id = offenes(), l = passt(id) ? await app.lager.hol(LINK(id)) : null; return { versteckt: l ? l.weg.filter((x) => x.startsWith('r:')).map((x) => ({ uid: x.slice(2), name: String(wert(l.heft[x], 'i')?.name || '') })) : [], korb: korb.filter((x) => x.zeit > Date.now() - 30 * TAG).map((x) => ({ uid: x.rezept.uid, name: x.rezept.name, buch: x.name, zeit: x.zeit })) }; },
    /** Wieder zeigen, was hier weggenommen war. */
    zeigen: (uids) => amBuch(async (l, id) => { lokal(l); l.weg = l.weg.filter((x) => !uids.includes(x.slice(2))); const r = anwenden(id, l, []); await festhalten(id, l, r.vorher); return r; }),
    /** Aus dem Korb ins offene Buch. In einem gemeinsamen ist es mit dem nächsten „Aktualisieren“ auch für die anderen wieder da. */
    ausDemKorb(uid) { const id = offenes(), name = app.buchName(); return allein(async () => { const x = korb.find((y) => y.rezept.uid === uid); if (!x || app.buchName() !== name || offenes() !== id) return null; const z = app.zustand(), l = passt(id) ? await app.lager.hol(LINK(id)) : null; if (app.zustand() !== z) return null; korb = korb.filter((y) => y !== x); if (l) (l.zurueck ||= []).push(`r:${uid}`); if (!z.rezepte.some((r) => r.uid === uid)) app.setze({ ...z, rezepte: [...z.rezepte, x.rezept] }, { kopien: [], weg: [] }); if (l) await festhalten(id, l, z); else await app.schreibe({ [KORB]: korb }); return x.rezept; }); },
    /** Ausdrücklich für alle löschen (nur, was hier schon weggenommen ist). Es liegt danach auch hier im Korb. */
    fuerAlleWeg: (uids) => amBuch(async (l, id) => {
      lokal(l); const ids = uids.map((u) => `r:${u}`).filter((x) => l.weg.includes(x)); if (!ids.length) return null; const N = netzVon(R.server), b = await je(id), stueck = Object.fromEntries(ids.map((x) => [x, { ...l.heft[x], ...Object.fromEntries(Object.entries(l.privat[x] || {}).map(([f, w]) => [f, [w, 1, '']])) }])); for (const x of Object.values(stueck)) delete x._x;
      const fehlt = [...markenIn(stueck)].filter((h) => !bildVon.has(h)); if (fehlt.length) { const da = await N.liste(b); await gleichzeitig(fehlt, 3, (h) => bildHolen(N, b, da, h)); } if (!hier(id)) return null;
      const r = B.anwenden({ rezepte: [], ordner: [], kategorien: {}, plan: {}, planPortionen: {}, notizen: [] }, stueck, { hash, bild: (h) => bildVon.get(h) }); korbDazu(id, r.zustand.rezepte);
      wegNehmen(l.heft, ids, l.geraet, Date.now()); l.weg = l.weg.filter((x) => !ids.includes(x)); l.hier = l.hier.filter((x) => !ids.includes(x)); await festhalten(id, l); return runde(id, true); }),
    /** Ein Buch vom Server nehmen: für alle, die Bücher auf den Geräten bleiben. 30 Tage lang lässt es sich zurücklegen. */
    vomServer: (id) => allein(async () => { muss(); await verzeichnis(() => wegNehmen(R.heft, [`b:${id}`], R.geraet, Date.now())); await loesen(id); }),
    weggenommen: () => (R ? Object.entries(R.heft).filter(([x, d]) => x.startsWith('b:') && !lebt(d) && !d._k && meins(d) && d._weg[1] > Date.now() - 30 * TAG && wert(d, 'n')).map(([x, d]) => ({ id: x.slice(2), name: String(wert(d, 'n')), zeit: d._weg[1] })) : []),
    zuruecklegen: (id) => allein(async () => { muss(); await verzeichnis(() => { const d = R.heft[`b:${id}`]; if (d && !lebt(d) && wert(d, 'n')) merken(R.heft, { [`b:${id}`]: { ...offenAus(d), z: Date.now() } }, R.geraet, () => Date.now()); }); }),
    /** Nur hier abmelden, oder (wer es angelegt hat) für alle beenden. Die Bücher in der Bibliothek bleiben. */
    beenden: (alle) => allein(async () => { muss(); if (alle) { if (!R.besitz) nein('besitz'); await netzVon(R.server).beenden(await oben(), R.besitz); } for (const id of Object.keys(links)) await app.lager.weg(LINK(id)); await app.lager.weg(REGAL); await app.lager.weg(LISTE); R = null; links = {}; buende = {}; }),
  };
}

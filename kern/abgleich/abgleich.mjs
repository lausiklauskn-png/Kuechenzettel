// Küchen-Kern · Abgleich: der Ablauf (Klaus 29.12.2026). Hält Einkaufsliste und Rezepte auf mehreren Geräten gleich, über den Briefkasten auf dem eigenen Server.
// Ab Werk aus. Läuft nur, solange die App offen ist.
//  - Zwei Fächer: `liste` und `buch`. Wer nur die Liste teilt, bekommt den Schlüssel des Buchs nie.
//  - Zustand und Merker werden in EINEM Schreiben gespeichert (`schreibe`); beide tragen dasselbe Siegel. Passt es nicht (zweites Fenster, Absturz, altes Buch geöffnet), gilt, was im Heft steht:
//    dann wird hier nichts als gelöscht verstanden. Sonst löschte ein veralteter Stand auf allen Geräten. Weiß dieses Fenster noch, von welchem Stand es ausging (`basis`), gilt genau das, was
//    sich seitdem hier geändert hat (`nachholen`): so überlebt eine Bearbeitung ein zweites Fenster und ein gescheitertes Speichern.
//  - Fehlen auf einmal viele Rezepte, fragt die App, bevor es woanders verschwindet (`frage: 'viele'`), ebenso nach „Ersetzen“ (`frage: 'ersetzt'`). Bearbeitungen gelten auch, solange die Frage offen ist.
//  - Der Server behält jeden Teil nur einige Tage. Neu hingelegt wird von selbst nur das kleine Verzeichnis (Teil `kern`); darin steht je Teil, was zuletzt galt (`dir`). Wer etwas anderes hat,
//    legt es hin, dann ergänzen es die anderen. Bilder gehen nur dann noch einmal hinaus, wenn ein Gerät sagt, dass sie ihm fehlen (`g:<Gerät>.b`). Sonst ginge jede Woche alles neu über die Leitung.
//  - Der Abgleich gehört zu EINEM Buch der Bibliothek. Ist ein anderes offen, ruht er für die Rezepte; die Liste läuft weiter.
import { fest, merken, mischen, wegNehmen, schlank, wert, lebt, nachholen, grundlage } from './gleich.mjs';
import { liste, buch, geloescht, teilVon, bilderIn, markenIn, grundAus } from './kueche.mjs';
import { AbgleichFehler, SERVER, netz, bund, einschliessen, aufschliessen, teilName, verpacken, auspacken, bildVerpacken, bildAuspacken, codeForm, codeKennung, zugangLesen, serverForm, istHandy, einladen as ladeEin, beitreten as trittBei, zufall, hex, unhex, sha } from './briefkasten.mjs';
import { codeMuss, codeZeigen, tuerNeu, tuerPflegen, tuerAuf, codeVerwahren, codeAus, faellig } from './tuer.mjs';

const SCHL = (art) => 'abgleich:' + art, TAG = 86400000, BILD_MAX = 4000000, KORB = SCHL('korb'), NACHTRAG = SCHL('nachtrag'), CODE = SCHL('code'), RUHE_SCHREIBEN = 10 * 60000, BITTE_GILT = 28 * TAG, WECHSEL_WARTET = 2500;
export const VIELE_AB = 5;
/** Abschrift ohne Bilder zu verdoppeln (Texte teilt der Browser). */
const abschrift = (w) => (Array.isArray(w) ? w.map(abschrift) : w && typeof w === 'object' ? Object.fromEntries(Object.entries(w).map(([k, x]) => [k, abschrift(x)])) : w);
/** Bitte um Bilder, die hier fehlen. Wer noch da ist, erneuert sie alle zwei Wochen; die Bitte eines verlorenen Geräts verfällt. */
const bitteWert = (a) => (a.bitte?.length ? [`~${Math.floor(Date.now() / (14 * TAG))}`, ...a.bitte] : null);

/** app: { lager, zustand(), setze(z, { art, kopien, weg }), schreibe(dazu) → Zusage (Zustand und `dazu` in einem Schreiben), siegel { liste, buch }, buchName(), kopieName(name, geraet), gemeldet(lage), arten?: { liste, buch } einer App mit anderer Datenform (Mixarium), server?: Vorgabe-Adresse, sperre?: Name } */
export function abgleich(app) {
  const ARTEN = app.arten || { liste, buch };
  const netze = {}, netzVon = (server) => (netze[server] ||= netz(server)), VORGABE = app.server || SERVER, abl = { liste: null, buch: null }, buende = {}, frage = {}, offen = { liste: 1, buch: 1 };   /* nach dem Start einmal nachsehen, was sich hier geändert hat */
  const basis = {}, ersetztVon = {}, zuletzt = {}, alles = {}, unlesbar = new Map();
  let oeffnet = null, oeffnend = false, listeNach = false, geladen = false, laeuft = null, nochmal = false, verbindung = null, bilderLauf = null, bilderStand = null, korb = [], nachtrag = [];

  // ---------- Bilder: Text ↔ Fingerabdruck ----------
  const hashVon = new Map(), bildVon = new Map();   /* Text → Hash, Hash → Text. Die Texte liegen ohnehin im Zustand; der Browser vergleicht gleiche Texte sofort. */
  const hash = (t) => hashVon.get(t);
  async function hashen(von) { for (;;) { const z = von || app.zustand(), neu = [...bilderIn([z.rezepte, z.notizen, z.kategorien?.namen])].filter((t) => !hashVon.has(t)); if (!neu.length) return; for (const t of neu) { const h = (await sha(t)).slice(0, 32); hashVon.set(t, h); bildVon.set(h, t); } } }
  const alleGehasht = () => { const z = app.zustand(); for (const t of bilderIn([z.rezepte, z.notizen, z.kategorien?.namen])) if (!hashVon.has(t)) return false; return true; };
  /** Vor jedem Blick in den Zustand: alle Bilder bekannt, ein gerade geöffnetes Buch gemerkt. Danach nicht mehr warten. */
  const bereit = async () => { do { await oeffnet; await hashen(); } while (oeffnend || !alleGehasht()); };
  function aufraeumen() { const z = app.zustand(), da = bilderIn([z.rezepte, z.notizen, z.kategorien?.namen]); for (const [t, h] of hashVon) if (!da.has(t)) { hashVon.delete(t); if (bildVon.get(h) === t) bildVon.delete(h); } }

  // ---------- Ablage ----------
  async function laden() { if (!geladen) { for (const art of Object.keys(ARTEN)) abl[art] = await app.lager.hol(SCHL(art)); korb = (await app.lager.hol(KORB)) || []; nachtrag = (await app.lager.hol(NACHTRAG)) || []; geladen = true; } }
  /** Rezepte, die zuletzt auf diesem Gerät geändert wurden: ihre Zutaten auf der Einkaufsliste zieht dieses Gerät nach, auch für jemanden, der nur die Liste hat. */
  const gemeinsam = () => { const a = abl.buch; return !!a && (a.buch === app.buchName() || app.siegel.buch === a.siegel); };
  const meins = (uid) => { const a = abl.buch, i = gemeinsam() && a.heft[`r:${uid}`]?.i; return !!i && i[2] === a.geraet; };
  const flachVon = (art, a, z, mehr) => ARTEN[art].flach(z, a.heft, a.geraet, { hash, meins, ...mehr }), flachRoh = (art, a) => flachVon(art, a, app.zustand(), { roh: true });
  async function frisch(art) { abl[art] = await app.lager.hol(SCHL(art)); return abl[art]; }   /* ein zweites Fenster kann weitergearbeitet haben */
  const bundVon = async (a) => (buende[a.fach] ||= await bund(await aufschliessen(a)));
  /** Zustand, Merker und Siegel zusammen. */
  async function festhalten(...arten) { const alt = { ...app.siegel }, altA = {}, neu = {}, dazu = {};
    for (const art of arten) { const s = hex(zufall(6)), a = abl[art]; altA[art] = a.siegel; a.siegel = s; app.siegel[art] = s; dazu[SCHL(art)] = a; neu[art] = { siegel: s, grund: grundlage(a.heft, flachRoh(art, a)) }; if (art === 'buch') dazu[KORB] = korb; }
    try { await app.schreibe(dazu); for (const art of arten) { if (app.siegel[art] === neu[art].siegel) basis[art] = neu[art]; abl[art].gesichert = Date.now(); } } catch (e) { for (const art of arten) { abl[art].siegel = altA[art]; if (app.siegel[art] === neu[art].siegel) app.siegel[art] = alt[art]; abl[art].nichtFest = true; } throw e; } }

  /** Was hier geändert wurde, bekommt seine Zeit. Läuft ohne Warten, damit niemand dazwischen etwas ändert. Rückgabe: { n: so viel ist neu, frage: true, wenn erst jemand antworten muss }. */
  function lokal(art, a, entscheidung) {
    const A = ARTEN[art], z = app.zustand(), jetzt = Date.now(), flach = flachVon(art, a, z, { halb: a.halb }), s = app.siegel[art]; let n = 0, gilt = a.siegel === s, offeneFrage = null; const kopien = [];
    const viele = (zahl, von) => art === 'buch' && !entscheidung && zahl > VIELE_AB && zahl * 3 > von;
    const ruhig = (f) => { if (A.nebenbei && (offeneFrage || entscheidung === 'dort')) for (const id of Object.keys(f)) if (A.nebenbei.test(id)) delete f[id]; return f; };
    const nach = (grund) => { const f = flachRoh(art, a), r = Object.keys(grund.flach).filter((id) => id.startsWith('r:')), zahl = r.filter((id) => !f[id] && lebt(a.heft[id])).length; if (s !== 'ersetzt' && viele(zahl, r.length)) offeneFrage = { art: 'viele', zahl };   /* gelöscht im zweiten Fenster, oder bevor die erste Runde lief */
      const m = nachholen(a.heft, grund, ruhig(f), a.geraet, jetzt, { loeschbar: offeneFrage || (entscheidung === 'dort' && s !== 'ersetzt') ? null : A.loeschbar, kopieName: (x, g) => app.kopieName(x, wert(a.heft[`g:${g}`], 'name') || '') }); n += m.n; kopien.push(...m.kopien); };
    if (s === 'ersetzt') {
      ersetztVon[art] ||= grundlage(a.heft, flachRoh(art, a));
      if (!entscheidung) { frage[art] = { art: 'ersetzt' }; return { n: 0, frage: true, kopien }; }
      gilt = entscheidung === 'hier'; if (!gilt) { const g = ersetztVon[art]; app.siegel[art] = ''; const da = Object.fromEntries(Object.keys(g.flach).filter((id) => a.heft[id]).map((id) => [id, g.flach[id]])); nach({ ...g, flach: da }); } delete ersetztVon[art];
    } else if (!gilt && basis[art] && basis[art].siegel === s) nach(basis[art].grund);
    if (!gilt) for (const id of Object.keys(flach)) if (a.heft[id]) delete flach[id];
    if (gilt) {
      const weg = geloescht(A, flach, a.heft, a.hier), rw = weg.filter((id) => id.startsWith('r:'));
      if (s !== 'ersetzt' && viele(rw.length, (a.hier || []).filter((id) => id.startsWith('r:')).length)) offeneFrage = { art: 'viele', zahl: rw.length };
      else if (entscheidung === 'dort' && s !== 'ersetzt') a.siegel = '-';
      else n += wegNehmen(a.heft, weg, a.geraet, jetzt);
    }
    ruhig(flach); const zeit = A.zeit(z, jetzt, a.heft, a.erst && a.gast); n += merken(a.heft, flach, a.geraet, zeit, { kopien, kopieName: (x, g) => app.kopieName(x, wert(a.heft[`g:${g}`], 'name') || '') });
    const ich = `g:${a.geraet}`, bitte = bitteWert(a); if (wert(a.heft[ich], 'name') !== a.name || fest(wert(a.heft[ich], 'b')) !== fest(bitte)) n += merken(a.heft, { [ich]: { name: a.name, b: bitte } }, a.geraet, () => jetzt);
    if (offeneFrage) { frage[art] = offeneFrage; return { n, frage: true, kopien }; } delete frage[art];
    return { n, frage: false, kopien };
  }
  /** Das Heft gilt: was darin anders ist als hier, kommt in den Zustand. */
  function anwenden(art, a, kopien) {
    const z = app.zustand(), A = ARTEN[art]; let r;
    if (art === 'liste') r = { zustand: A.anwenden(z, a.heft, { gemeinsam: gemeinsam() }), halb: {}, fehlt: new Set(), weg: [] }; else r = A.anwenden(z, a.heft, { hash, bild: (h) => bildVon.get(h) });
    const anders = r.zustand !== z; if (anders) app.setze(r.zustand, { art, kopien, weg: r.weg, vorher: z, erst: !!a.erst });
    a.halb = r.halb; a.hier = Object.keys(flachRoh(art, a)); a.fehlt = r.fehlt.size;
    if (r.weg.length) korb = [...r.weg.map((x) => ({ zeit: Date.now(), rezept: x })), ...korb].filter((x) => x.zeit > Date.now() - 30 * TAG);   /* ohne Obergrenze: was hier steht, gibt es sonst nirgends mehr */
    return anders;
  }
  /** Was beim Wechsel des Buchs nicht mehr eingetragen werden konnte (der Server antwortete gerade nicht). */
  function nachtragen_(a) { if (!nachtrag.length) return 0; let n = 0; for (const x of nachtrag) if (x.geraet === a.geraet) n += nachholen(a.heft, x.grund, x.flach, a.geraet, x.zeit, { loeschbar: x.viele ? null : ARTEN.buch.loeschbar, kopieName: (k, g) => app.kopieName(k, wert(a.heft[`g:${g}`], 'name') || '') }).n; nachtrag = []; return n; }
  /** Ein anderes Buch offen? Umbenannt (gleicher Inhalt, passendes Siegel) zählt nicht. */
  function ruht(a) { const n = app.buchName(); if (a.buch === n) return false; if (app.siegel.buch === a.siegel) { a.buch = n; return false; } return true; }
  /** Während einer Runde: ist inzwischen ein anderes Buch geöffnet worden? Dann darf sie den Zustand nicht mehr anfassen, sonst mischten sich zwei Bücher auf allen Geräten. */
  const gewechselt = (art, a) => art === 'buch' && a.buch !== app.buchName() && app.siegel.buch !== a.siegel && (nochmal ||= true);

  async function runde(art, entscheidung) {
    if (art === 'buch') await oeffnet; const a = await frisch(art); if (!a) return null; const b = await bundVon(a), N = netzVon(a.server), vorher = fest([a.fehler, a.ruht]); a.zuletzt = Math.max(a.zuletzt || 0, zuletzt[art] || 0); const hiess = a.buch; let schreiben = false;
    if (art === 'buch' && nachtrag.length) { nachtragen_(a); await app.lager.setz(SCHL(art), a); await app.lager.weg(NACHTRAG); }
    if (art === 'buch' && ruht(a)) { if (!a.ruht) { a.ruht = true; await app.lager.setz(SCHL(art), a); } return a; } if (a.ruht || a.buch !== hiess) schreiben = true; a.ruht = false;
    let anders = false; const v0 = offen[art], kopieName = (h) => ({ kopieName: (n, g) => app.kopieName(n, [a.heft, ...h].map((x) => wert(x[`g:${g}`], 'name')).find(Boolean) || '') });
    try {
      if (offen[art] || entscheidung || a.erst || a.siegel !== app.siegel[art] || fest(wert(a.heft[`g:${a.geraet}`], 'b')) !== fest(bitteWert(a))) {
        await bereit(); if (gewechselt(art, a)) return a; const l = lokal(art, a, entscheidung); if (l.frage) { if (l.n) await festhalten(art); return a; }
        if (l.n || a.siegel !== app.siegel[art]) { anders = anwenden(art, a, l.kopien) || anders; await festhalten(art); if (art === 'buch') listeNach = true; }   /* Änderungen von hier bekommen ihre Zeit, auch ohne Netz */
        else if (basis[art]?.siegel !== a.siegel) basis[art] = { siegel: a.siegel, grund: grundAus(a) }; }
      for (let versuch = 0; ; versuch++) {
        const { teile: da, platz } = await N.inhalt(b), bekannt = a.teile, fern = [], geholt = {}, kaputt = [], meine = new Set(['kern']);
        for (const id of Object.keys(a.heft)) meine.add(teilVon(art, id)); if (art === 'buch') for (let i = 0; i < 32; i++) meine.add(`r${i}`);
        const namen = new Map(); for (const t of meine) namen.set(await teilName(b, t), t);
        for (const n of Object.keys(bekannt)) if (!da[n]) { delete bekannt[n]; schreiben = true; }
        await gleichzeitig(Object.entries(da).filter(([n, s]) => namen.has(n) && bekannt[n]?.stand !== s), 4, async ([n]) => { const r = await N.holen(b, n); if (!r) return; try { const t = await auspacken(b, n, r.bytes), h = JSON.parse(t); if (!h || typeof h !== 'object') throw 0; geholt[n] = { stand: r.stand, inhalt: await sha(t) }; fern.push(h); } catch { geholt[n] = { stand: r.stand, inhalt: '' }; kaputt.push(n); } });
        if (fern.length) {
          await bereit(); if (gewechselt(art, a)) return a;
          if (a.erst && ARTEN[art].angleichen) { const z = app.zustand(), g = ARTEN[art].angleichen(z, Object.assign({}, ...fern), a.geraet); if (g !== z) { app.setze(g, { art, kopien: [], weg: [], still: true, vorher: z }); a.heft = {}; a.hier = []; offen.liste++; nochmal ||= true; } }
          const l = lokal(art, a, entscheidung); if (l.frage) { if (l.n) await festhalten(art); return a; }
          const kopien = [...l.kopien]; for (const h of fern) kopien.push(...mischen(a.heft, h, { ...kopieName(fern), beleben: ARTEN[art].beleben }).kopien);
          if (anwenden(art, a, kopien)) { anders = true; if (art === 'buch') listeNach = true; }
        }
        schlank(a.heft, Date.now()); Object.assign(bekannt, geholt); a.erst = false; if (fern.length || kaputt.length) await festhalten(art);
        const teile = {}, dir = (a.heft.dir ||= {}); for (const t of namen.values()) if (t !== 'kern') teile[t] = {}; for (const [id, d] of Object.entries(a.heft)) if (id !== 'dir') (teile[teilVon(art, id)] ||= {})[id] = d; let streit = false;
        const fertig = (t, s) => { if (t !== 'kern' && dir[t]?.[0] !== s) dir[t] = [s, Math.max(Date.now(), (dir[t]?.[1] || 0) + 1), a.geraet]; };
        const legen = async ([n, inhalt, s, t]) => { schreiben = true; const st = await N.legen(b, n, bekannt[n]?.stand || 0, await verpacken(b, n, inhalt)); if (st === null) { streit = true; if (bekannt[n]) bekannt[n].stand = -1; return; } bekannt[n] = { stand: st, inhalt: s }; fertig(t, s); };
        const hinaus = []; let kern = null;
        for (const [n, t] of namen) { if (t === 'kern') { kern = n; continue; } const inhalt = fest(teile[t]), s = await sha(inhalt), leer = inhalt === '{}';
          if (bekannt[n]?.inhalt === s) { fertig(t, s); continue; } if (!da[n] && !alles[art] && (dir[t] ? dir[t][0] === s : leer)) continue;   /* verfallen und überall gleich: bleibt weg, bis es jemand braucht */
          if (!da[n] && alles[art] && leer) continue; hinaus.push([n, inhalt, s, t]); }
        await gleichzeitig(hinaus, 3, legen);
        { const inhalt = fest({ ...teile.kern, ...(Object.keys(dir).length ? { dir } : {}) }), s = await sha(inhalt); if (bekannt[kern]?.inhalt !== s) await legen([kern, inhalt, s, 'kern']); }
        if (schreiben) { await app.lager.setz(SCHL(art), a); a.gesichert = Date.now(); schreiben = false; }
        if (!streit) { delete alles[art]; if (art === 'buch') bilderPlanen(a, b, da, platz); break; }
        if (versuch > 6) throw new AbgleichFehler('streit'); await new Promise((r) => setTimeout(r, 150 + Math.random() * 500));
      }
      a.zuletzt = zuletzt[art] = Date.now(); a.fehler = ''; if (offen[art] === v0) offen[art] = 0;
    } catch (e) {
      const f = e instanceof AbgleichFehler ? e.art : (globalThis.console?.warn?.('Abgleich', e), 'unbekannt');
      if (f === 'beendet') { await vergessen(art); return { beendet: true }; } a.fehler = f;
    }
    if (a.nichtFest) delete a.nichtFest;   /* das Speichern ist gescheitert: der Merker auf der Platte passt noch zum Zustand auf der Platte, er bleibt */
    else if (schreiben || fest([a.fehler, a.ruht]) !== vorher || Date.now() - (a.gesichert || 0) > RUHE_SCHREIBEN) { a.gesichert = Date.now(); await app.lager.setz(SCHL(art), a).catch(() => {}); }
    a.neuGeschrieben = anders; return a;
  }

  // ---------- Bilder: nach den Texten, höchstens drei zugleich, nie über mobile Daten ----------
  const mobil = () => { try { return navigator.connection?.type === 'cellular'; } catch { return false; } };
  function bilderPlanen(a, b, da, platz) { bilderLauf ||= bilderRunde(a, b, da, platz).catch(() => {}).finally(() => { bilderLauf = null; melden(); }); }
  async function bilderRunde(a, b, da, platz) {
    const N = netzVon(a.server);
    const soll = markenIn(a.heft), name = new Map(); for (const h of soll) name.set(h, await teilName(b, 'b:' + h));
    /* `lag`: war schon einmal auf dem Server. Fehlt es dort, ist es verfallen; hinaus geht es dann erst wieder, wenn ein anderes Gerät darum bittet. */
    const lag = new Set((a.lag || []).filter((h) => soll.has(h))), bitten = new Set(Object.entries(a.heft).filter(([id, d]) => id.startsWith('g:') && id !== `g:${a.geraet}` && lebt(d)).flatMap(([, d]) => { const l = wert(d, 'b'); return Array.isArray(l) && d.b[1] > Date.now() - BITTE_GILT ? l : []; }));
    for (const h of soll) if (da[name.get(h)]) lag.add(h);
    const hoch = [...soll].filter((h) => bildVon.has(h) && !da[name.get(h)] && (!lag.has(h) || bitten.has(h))), klein = hoch.filter((h) => bildVon.get(h).length * 0.75 < BILD_MAX), runter = [...soll].filter((h) => !bildVon.has(h) && da[name.get(h)]);
    /* Wer über die vier Ziffern kam, hat wenig Platz: Bilder nehmen höchstens die Hälfte, damit Liste und Rezepte immer noch hineinpassen. Der Rest geht hinaus, sobald ältere verfallen sind. */
    const gross = (h) => (bildVon.get(h)?.length || 0) * 0.75; let frei = platz ? platz / 2 - [...soll].filter((h) => da[name.get(h)]).reduce((n, h) => n + gross(h), 0) : Infinity; const passt = klein.filter((h) => gross(h) <= frei && ((frei -= gross(h)), true));
    const B = (bilderStand = { hoch: passt.length, runter: runter.length, wartet: mobil() && passt.length + runter.length > 0, neu: 0, zuGross: hoch.length - klein.length, voll: passt.length < klein.length }); if (passt.length + runter.length) melden(); if (B.wartet) return;
    await gleichzeitig(runter, 3, async (h) => { const n = name.get(h), r = await N.holen(b, n); if (r) { let gut = false; try { const t = await bildAuspacken(b, n, r.bytes); if ((await sha(t)).slice(0, 32) === h) { bildVon.set(h, t); hashVon.set(t, h); B.neu++; gut = true; } } catch { /* unlesbar */ }
      if (!gut && (unlesbar.get(h) || 0) < 2) { unlesbar.set(h, (unlesbar.get(h) || 0) + 1); if (await N.teilWeg(b, n, r.stand).catch(() => false)) delete da[n]; } } B.runter--; if (B.neu >= 8) await einsetzen(); melden(); });   /* kaputt angekommen: weg damit, dann schickt es neu, wer es hat */
    await einsetzen();
    let dicht = false; await gleichzeitig(passt, 3, async (h) => { const t = bildVon.get(h); if (t && !dicht) try { await N.legen(b, name.get(h), 0, await bildVerpacken(b, name.get(h), t)); lag.add(h); } catch (e) { if (e?.art !== 'voll') throw e; dicht = B.voll = true; } B.hoch--; melden(); });
    const bitte = [...soll].filter((h) => !bildVon.has(h) && !da[name.get(h)]).sort().slice(0, 400), lagListe = [...lag].sort(); let um = false;
    if (fest(lagListe) !== fest(a.lag || []) || fest(bitte) !== fest(a.bitte || [])) await allein(async () => { const x = await frisch('buch'); if (!x) return; um = fest(bitte) !== fest(x.bitte || []); x.lag = lagListe; x.bitte = bitte; await app.lager.setz(SCHL('buch'), x); }); aufraeumen(); if (um) void jetzt();
    async function einsetzen() { if (!B.neu) return; B.neu = 0; await allein(async () => { const x = await frisch('buch'); if (!x) return; await bereit(); if (ruht(x)) return; const l = lokal('buch', x); if (l.frage) return; const an = anwenden('buch', x, l.kopien); await festhalten('buch'); if (an) melden({ bilder: true }); }); }
  }

  // ---------- Takt ----------
  /** Nie zwei Runden zugleich, auch nicht aus zwei Fenstern. */
  const allein = (tun) => { const l = globalThis.navigator?.locks; return l ? l.request('kueche-abgleich-' + (app.sperre || ''), tun) : (allein.kette = (allein.kette || Promise.resolve()).then(tun, tun)); };
  const lage = () => { const L = (a, art) => (a ? { an: true, name: a.name, zuletzt: a.zuletzt || 0, fehler: a.fehler || '', ruht: !!a.ruht, buch: a.buch || '', frage: frage[art] || null, frageBuch: frage.buch || null, bilder: art === 'buch' ? bilderStand : null, fehlt: a.fehlt || 0, hier: istHandy(a.server), eigen: a.server !== VORGABE, korb: art === 'buch' ? korb.length : 0, nurGast: !!a.gast && !abl.buch, geraete: Object.keys(a.heft).filter((id) => id.startsWith('g:') && lebt(a.heft[id])).map((id) => ({ name: String(wert(a.heft[id], 'name') || ''), ich: id === `g:${a.geraet}` })) } : null); return { liste: L(abl.liste, 'liste'), buch: L(abl.buch, 'buch'), laeuft: !!laeuft }; };
  const melden = (mehr = {}) => { try { app.gemeldet({ ...lage(), ...mehr }); } catch { /* eine Anzeige hält den Abgleich nicht an */ } };
  async function eineRunde(entscheidungen = {}) { return allein(async () => { let anders = false, beendet = ''; for (const art of Object.keys(ARTEN)) { if (!(await frisch(art))) continue; const a = await runde(art, entscheidungen[art]); if (a?.beendet) beendet = art; else if (a) { abl[art] = a; anders = anders || a.neuGeschrieben; delete a.neuGeschrieben; } }
    if (listeNach) { listeNach = false; if (abl.liste && Object.entries(abl.liste.heft).some(([id, d]) => id.startsWith('p:') && lebt(d))) { offen.liste++; nochmal ||= true; } }   /* ein Rezept ist anders: die Liste zieht die Zutaten nach */
    if (!beendet) await codePflegen().catch(() => {});
    return { anders, beendet }; }); }
  function jetzt(entscheidungen) {
    if (laeuft) { nochmal = nochmal || entscheidungen || true; return laeuft; }
    laeuft = laden().then(() => { melden({ laeuft: true }); return eineRunde(entscheidungen); }).then((r) => { laeuft = null; melden(r); const n = nochmal; nochmal = false; if (n) void jetzt(n === true ? undefined : n); return lage(); }, (e) => { laeuft = null; nochmal = false; throw e; });
    return laeuft;
  }

  // ---------- Einrichten ----------
  /** Was hinter der Tür der eigenen Geräte liegt: beide Schlüssel, Liste und Rezepte, und das Geheimnis dessen, der den Abgleich angelegt hat. ⛔ Das bekommen nur eigene Geräte, nie ein Gast der Einkaufsliste. */
  const paketAlles = async () => ({ v: 1, liste: hex(await aufschliessen(abl.liste)), buch: hex(await aufschliessen(abl.buch)), ...(abl.buch.besitz ? { besitz: abl.buch.besitz } : {}) });
  /** Der Code für die eigenen Geräte wird vor dem Verfallen neu hingelegt. Gibt es die Tür nicht mehr, gilt er nicht mehr. */
  async function codePflegen() { if (!abl.liste || !abl.buch) return; const v = await app.lager.hol(CODE); if (!faellig(v)) return; try { await tuerPflegen(netzVon(abl.liste.server), await codeAus(v), 'geraete', await paketAlles()); await app.lager.setz(CODE, { ...v, zeit: Date.now() }); } catch (e) { if (e?.art === 'fach' || e?.art === 'beendet') await app.lager.weg(CODE); } }
  /** Nach den vier Ziffern: der Schein des Servers, nur im Arbeitsspeicher. */ let schein = null;
  const beideAnlegen = async (ausweis, name, server) => { const N = netzVon(server), g = { liste: zufall(32), buch: zufall(32), besitz: hex(zufall(32)) }, bl = await bund(g.liste); await N.anlegen(ausweis, bl, app.teilTage, g.besitz); try { await N.anlegen(ausweis, await bund(g.buch), app.teilTage, g.besitz); } catch (e) { await N.beenden(bl).catch(() => {}); throw e; } const alt = await hierAlt(); await allein(() => annehmen(g, name, server)); await alt(); return jetzt(); };
  const meinFach = async () => { await laden(); const l = abl.liste; if (!l || istHandy(l.server)) nein('aus'); if (!abl.buch) nein('besitzer');   /* wer nur die Einkaufsliste bekommen hat, ist Gast */ if (!abl.buch.besitz) nein('zualt'); return [netzVon(l.server), await bundVon(l), abl.buch.besitz]; };
  async function vergessen(art) { if (art === 'buch') await app.lager.weg(CODE); abl[art] = null; delete frage[art]; delete app.siegel[art]; delete basis[art]; delete ersetztVon[art]; delete zuletzt[art]; await app.lager.weg(SCHL(art)); if (art === 'buch') { korb = []; nachtrag = []; await app.lager.weg(KORB); await app.lager.weg(NACHTRAG); } }
  const neueAblage = async (art, geheim, name, server) => ({ server, fach: (await bund(geheim)).fach, ...(await einschliessen(geheim)), geraet: hex(zufall(8)), name: String(name || '').trim().slice(0, 40) || '?', heft: {}, teile: {}, hier: [], halb: {}, erst: true, siegel: '', zuletzt: 0, fehler: '', ...(art === 'buch' ? { buch: app.buchName() } : {}) });
  async function annehmen(geheimnisse, name, server, gast = false) { for (const art of Object.keys(ARTEN)) if (geheimnisse[art]) { const a = await neueAblage(art, geheimnisse[art], name, server); a.gast = gast; if (art === 'buch' && /^[0-9a-f]{64}$/.test(geheimnisse.besitz || '')) a.besitz = geheimnisse.besitz; offen[art]++; abl[art] = a; app.siegel[art] = ''; await festhalten(art); } }

  /** Kommt ein Server dazu, endet der Briefkasten auf dem Handy: das Portemonnaie wird danach neu gefragt. Was auf der Liste steht, bleibt. */
  const hierAlt = async () => { if (!istHandy(abl.liste?.server)) return async () => {}; await laeuft?.catch(() => {}); await jetzt().catch(() => {});   /* was dort gerade noch abgehakt wurde, kommt mit */ const a = abl.liste; return a ? async () => { try { await netzVon(a.server).beenden(await bund(await aufschliessen(a))); } catch { /* bleibt ungenutzt liegen */ } } : async () => {}; };

  return {
    jetzt, lage, laden: async () => { await laden(); return lage(); }, codeForm,
    an: () => !!(abl.liste || abl.buch),
    /** Hier wurde etwas geändert (die App ruft es beim Speichern). */
    geaendert() { offen.liste++; offen.buch++; },
    /** Ein anderes Buch ist gerade geöffnet worden, noch hat niemand etwas daran geändert. Ab hier zählt jede Änderung, auch vor der ersten Runde. */
    geoeffnet() { const z = abschrift(app.zustand()); oeffnend = true; const mein = (oeffnet = (async () => { await laden(); if (!abl.buch) return; await hashen(z); const a = abl.buch; if (a && mein === oeffnet && app.siegel.buch === '') basis.buch = { siegel: '', grund: grundlage(a.heft, flachVon('buch', a, z, { roh: true }), true) }; })().catch(() => {}).finally(() => { if (mein === oeffnet) oeffnend = false; })); },
    /** Vor dem Wechsel auf ein anderes Buch: was hier zuletzt geändert wurde, bekommt noch seine Zeit. */
    async vorWechsel() {
      if (!abl.buch) return; await bereit(); let spaet = false;
      const tun = allein(async () => { if (spaet) return; const a = await frisch('buch'); if (!a) return; await bereit(); if (spaet || ruht(a)) return; await (lokal('buch', a).n ? festhalten('buch') : app.lager.setz(SCHL('buch'), a)); }).catch(() => {});
      if (await Promise.race([tun.then(() => true), new Promise((r) => setTimeout(() => r(false), app.wechselWartet ?? WECHSEL_WARTET))])) return;
      spaet = true; const a = abl.buch, s = app.siegel.buch, grund = basis.buch?.siegel === s ? basis.buch.grund : a.siegel === s ? grundAus(a) : null; if (!grund || a.ruht) return;   /* der Server antwortet gerade nicht: merken, die nächste Runde trägt es ein. Der Wechsel wartet nicht. */
      const flach = flachRoh('buch', a), weg = Object.keys(grund.flach).filter((id) => id.startsWith('r:') && !flach[id]).length; nachtrag.push({ geraet: a.geraet, zeit: Date.now(), grund, flach, viele: s === 'ersetzt' || weg > VIELE_AB }); if (s === 'ersetzt') nachtrag.pop(); await app.lager.setz(NACHTRAG, nachtrag);
    },
    /** Ein Buch der Bibliothek heißt jetzt anders: der Abgleich gehört weiter zu ihm. */
    umbenannt: (alt, neu) => allein(async () => { const a = await frisch('buch'); if (a && String(a.buch).toLowerCase() === String(alt).toLowerCase()) { a.buch = neu; await app.lager.setz(SCHL('buch'), a); } }),
    /** Erstes Gerät: mit dem Zugangscode beide Fächer anlegen. */
    async beginnen(code, name, server = VORGABE) {
      const c = zugangLesen(code); if (!c) nein('codeform'); if (c.server && server === VORGABE) server = c.server;   /* eine eingefügte Einladung nennt den Server selbst */
      return beideAnlegen(await codeKennung(c.code), name, server);
    },
    // ---------- Vier Ziffern, dann ein Code (Klaus 30.12.2026) ----------
    /** Die vier Ziffern schalten den Server frei. Falsche: Fehler `freiziffern`. */
    async freischalten(ziffern, server = VORGABE) { if (!/^\d{4}$/.test(ziffern)) nein('vier_ziffern'); schein = null; schein = { ...(await netzVon(server).frei(ziffern)), server }; },
    /** Erstes Gerät nach den vier Ziffern. */
    async neuNachZiffern(name) { if (!schein) nein('pass'); const l = await beideAnlegen({ pass: schein.pass }, name, schein.server); schein = null; return l; },
    /** Weiteres eigenes Gerät: mit dem Code, den das erste zeigt. Alles kommt dazu, hier geht nichts verloren. */
    async mitCode(eingabe, name, server = VORGABE) {
      const c = await codeMuss(eingabe, 'geraete'), d = await tuerAuf(netzVon(server), c, 'geraete'); if (d.v !== 1 || !/^[0-9a-f]{64}$/.test(d.liste) || !/^[0-9a-f]{64}$/.test(d.buch)) nein('fassung');
      const alt = await hierAlt(); await allein(async () => { await annehmen({ liste: unhex(d.liste), buch: unhex(d.buch), besitz: d.besitz }, name, server, true); await app.lager.setz(CODE, await codeVerwahren(c, 0)); }); await alt(); return jetzt();
    },
    /** Der Code für das nächste eigene Gerät; gibt es noch keinen, bekommt der Abgleich jetzt einen. */
    geraeteCode: () => allein(async () => {
      const l = await frisch('liste'); if (!l || !(await frisch('buch'))) nein('aus'); const v = await app.lager.hol(CODE); if (v) return codeZeigen(await codeAus(v));
      const c = await tuerNeu(netzVon(l.server), await bundVon(l), 'geraete', await paketAlles()); await app.lager.setz(CODE, await codeVerwahren(c)); return codeZeigen(c);
    }),
    /** Die vier Ziffern vergeben: nur auf eigenen Geräten, nie jemand, der selbst über sie kam. Der Server verlangt dazu das Geheimnis vom Anlegen; ein Abgleich von vor 0.60.0 hat keines (`zualt`). */
    async freiLage() { const [N, b, besitz] = await meinFach(); return N.freiLage(b, besitz); },
    async freiSetzen(ziffern) { const [N, b, besitz] = await meinFach(); await N.freiSetzen(b, ziffern, besitz); },
    /** Nur innerhalb dieses Handys: die Einkaufsliste in den Briefkasten der App selbst, ohne Server und ohne Code. Läuft schon ein Abgleich, bleibt er. */
    async beginnenHier(name, server) {
      await laden(); if (abl.liste) return lage(); if (!istHandy(server)) nein('unsicher'); const g = { liste: zufall(32) }; await netzVon(server).anlegen('', await bund(g.liste)); await allein(() => annehmen(g, name, server)); return jetzt();
    },
    /** Weiteres Gerät dazuholen. nur: 'liste' gibt nur die Einkaufsliste weiter. */
    async einladen(nur, zeige, fragen) {
      await laeuft?.catch(() => {}); alles.liste = alles.buch = true; await jetzt(); const l = abl.liste; if (!l) nein(abl.buch ? 'listeaus' : 'aus'); if (l.fehler) nein(l.fehler); if (nur !== 'liste' && !abl.buch) nein('aus');
      const v = (verbindung = { ende: false }), paket = nur === 'liste' ? { v: 1, liste: hex(await aufschliessen(l)) } : await paketAlles();
      return ladeEin(netzVon(l.server), await bundVon(l), paket, { zeige, frage: fragen, v, takt: app.takt });
    },
    async beitreten(nummer, name, fragen, server = VORGABE) {
      const N = netzVon(server), v = (verbindung = { ende: false }), d = await trittBei(N, nummer, { frage: fragen, v, takt: app.takt }); if (!d) return null;
      if (d.v !== 1 || !/^[0-9a-f]{64}$/.test(d.liste) || (d.buch && !/^[0-9a-f]{64}$/.test(d.buch))) nein('fassung');
      const alt = await hierAlt(); await allein(() => annehmen({ liste: unhex(d.liste), ...(d.buch ? { buch: unhex(d.buch), besitz: d.besitz } : {}) }, name, server, true)); await alt(); return jetzt();
    },
    /** Auf demselben Gerät an eine andere App: nur die Einkaufsliste, nie der Schlüssel der Rezepte. Den Weg dorthin sichert die App (Android: Paketname und Signatur); über das Netz geht dieses Paket nie. */
    async uebergeben() {
      await laeuft?.catch(() => {}); alles.liste = true; await jetzt(); const l = abl.liste; if (!l) nein(abl.buch ? 'listeaus' : 'aus'); if (l.fehler) nein(l.fehler);
      return { v: 1, liste: hex(await aufschliessen(l)), server: l.server };
    },
    /** Gegenstück: ein auf demselben Gerät übergebenes Paket. Ist es dieselbe Liste wie schon verbunden, ändert sich nichts. */
    async uebernehmen(p, name) {
      if (p?.v !== 1) nein('fassung'); const server = serverForm(p.server); if (!/^[0-9a-f]{64}$/.test(p.liste) || !server) nein('unsicher'); const g = unhex(p.liste);
      await laden(); if (abl.liste && abl.liste.fach === (await bund(g)).fach) return jetzt();
      await allein(() => annehmen({ liste: g }, name, server, true)); return jetzt();
    },
    abbrechen() { if (verbindung) verbindung.ende = true; },
    /** Antwort auf „viele gelöscht“ oder „Buch ersetzt“: 'hier' = so gilt es überall, 'dort' = zurückholen. */
    entscheiden: (was) => jetzt({ buch: was }),
    /** Das gerade offene Buch abgleichen statt des bisherigen: seine Rezepte kommen dazu, gelöscht wird nichts. */
    diesesBuch: () => allein(async () => { const a = await frisch('buch'); if (a) { a.buch = app.buchName(); app.siegel.buch = ''; delete basis.buch; a.siegel = '-'; await app.lager.setz(SCHL('buch'), a); } }).then(() => jetzt()),
    korb: () => korb.map((x) => ({ zeit: x.zeit, uid: x.rezept.uid, name: x.rezept.name })),
    /** Ein anderswo gelöschtes Rezept zurückholen: es ist dann überall wieder da. */
    async zurueck(uid) { const r = await allein(async () => { const x = korb.find((y) => y.rezept.uid === uid); if (!x) return null; korb = korb.filter((y) => y !== x); await app.lager.setz(KORB, korb); return x.rezept; }); return r; },
    /** Nur dieses Gerät abmelden, oder für alle beenden (dann ist auf dem Server nichts mehr). Rezepte und Liste bleiben überall. */
    async beenden(alle) {
      if (alle && abl.liste?.gast && !abl.buch) alle = false;   /* wer nur die Einkaufsliste bekommen hat, beendet sie nicht für die anderen */
      if (!alle) await jetzt().catch(() => {});
      await allein(async () => { for (const art of Object.keys(ARTEN)) { const a = await frisch(art); if (!a) continue; const b = await bundVon(a), N = netzVon(a.server);
        if (alle) await N.beenden(b);
        else if (!a.fehler) { const n = await teilName(b, 'kern'), kern = Object.fromEntries(Object.entries(a.heft).filter(([id]) => teilVon(art, id) === 'kern')); wegNehmen(kern, [`g:${a.geraet}`], a.geraet, Date.now()); await N.legen(b, n, a.teile[n]?.stand || 0, await verpacken(b, n, fest(kern))).catch(() => {}); }
        await vergessen(art); } });
      melden();
    },
    /** Für die App: steht etwas aus, das noch nicht hinaus ist? */
    offen: () => offen.liste + offen.buch,
    /** Wartet, bis die Bilder dieser Runde durch sind. */
    bilder: async () => { while (bilderLauf) await bilderLauf; },
  };
}
const nein = (art) => { throw new AbgleichFehler(art); };
async function gleichzeitig(l, n, tun) { const r = [...l]; let fehler = null; await Promise.all(Array.from({ length: Math.min(n, r.length) }, async () => { while (r.length && !fehler) try { await tun(r.shift()); } catch (e) { fehler = e; } })); if (fehler) throw fehler; }

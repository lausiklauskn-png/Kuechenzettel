/* Abgleich über den Briefkasten des Servers (Repo Datei-Post). Ab Werk aus; geladen wird dieser Teil erst, wenn etwas verbunden ist oder verbunden werden soll.
 * Drei Verbindungen, jede mit eigenem Schlüssel, jede für sich:
 *   eigen  Handy, Tablet und PC mit dem Notizblock (Format notizblock-abgleich-1, app/abgleich-teile.mjs)
 *   liste  der Einkaufszettel, im Format von Mein Rezeptbuch: auch die Private Akte und jemand zu Hause können dazukommen (Kern, abgleich.mjs)
 *   dazu die Familientermine in ihrem eigenen Fach (app/familie.mjs)
 *   akte   das Portemonnaie, im Format der Privaten Akte: der Notizblock ist dort ein weiteres Gerät (app/abgleich-akte.mjs)
 * Der Server sieht nur Verschlüsseltes, Größen und Zeiten. Stand der App und Merker werden in EINEM Schreiben abgelegt (`sichereAlle`), sonst hielte ein Absturz Altes für neu. */
import { SERVER, AbgleichFehler, netz, bund, einschliessen, aufschliessen, teilName, verpacken, auspacken, codeKennung, zugangLesen, serverForm, einladen as ladeEin, beitreten as trittBei, zufall, hex, unhex, sha } from '../kern/abgleich/briefkasten.mjs';
import { abgleich as kernAbgleich } from '../kern/abgleich/abgleich.mjs';
import { liste } from '../kern/abgleich/kueche.mjs';
import { Z, buehne, GEMERKT } from './lage.mjs';
import { lies, sichereAlle, beiFremd, datei, dateiListe, dateiRein } from './speicher.mjs';
import { fensterOffen, toast, $ } from './basis.mjs';
import { internetAn } from './internet.mjs';
import * as T from './abgleich-teile.mjs';
import * as A from './abgleich-akte.mjs';
import * as familie from './familie.mjs';
export { familie };

const EIGEN = 'notizblock-abgleich-1', AKTE = 'private-akte-abgleich-1', TAGE = 15, BILD_MAX = 4000000, K = { eigen: 'abgl:eigen', akte: 'abgl:akte', siegel: 'abgl:siegel', liste: 'abgl:listensiegel', an: 'abgl:an' };
const vorgabe = () => globalThis.__nbServer || SERVER, takt = () => globalThis.__nbTakt || 1500, nein = (art) => { throw new AbgleichFehler(art); };
const SAETZE = { netz: 'Der Server ist gerade nicht zu erreichen.', gesperrt: 'Zu viele Versuche. Bitte in einer Viertelstunde noch einmal.', code: 'Dieser Zugangscode gilt nicht.', codeform: 'Das ist keine Einladung. Der Zugangscode hat zwölf Zeichen, in drei Gruppen zu vier.', bereich: 'Diese Einladung gilt für andere Apps.', zu_viele: 'Mit dieser Einladung sind schon zu viele Geräte eingerichtet.', voll: 'Auf dem Server ist kein Platz mehr.', fach: 'Auf dem Server liegt dieser Abgleich nicht mehr. Bitte hier ausschalten und neu verbinden.', raum: 'Diese Zahl gilt nicht mehr. Bitte am anderen Gerät eine neue holen.', ziffern: 'Bitte die vier Ziffern vom anderen Gerät eingeben.', freiziffern: 'Diese vier Ziffern schalten den Server nicht frei.', vier_ziffern: 'Bitte vier Ziffern eingeben.', unsicher: 'Die Verbindung war nicht sicher und wurde abgebrochen.', abgebrochen: 'Am anderen Gerät wurde abgebrochen.', belegt: 'Der Server ist gerade ausgelastet. Bitte gleich noch einmal.', fassung: 'Das andere Gerät hat eine andere Fassung. Bitte beide Apps erneuern.', streit: 'Ein anderes Gerät schreibt gerade.', beendet: 'Der Abgleich wurde beendet. Was hier steht, bleibt.', keintuer: 'Name oder Code stimmt nicht. Beides muss genauso sein wie in der Privaten Akte.', tuerleer: 'Die Private Akte war länger als eine Woche nicht da. Bitte dort das Portemonnaie öffnen, dann hier noch einmal.', leer: 'Das andere Gerät hat noch nichts hingelegt. Bitte dort die App öffnen, dann hier noch einmal.', server: 'Diese Adresse ist kein Server. Sie beginnt mit https://', doppelt: 'Dieses Gerät ist schon verbunden.', famerst: 'Verbinde zuerst deine Geräte.', famanders: 'Inzwischen hat sich etwas geändert. Bitte sieh noch einmal nach.', famfort: 'Diese Familiengruppe gibt es hier nicht mehr. Bitte noch einmal.', pass: 'Bitte die vier Ziffern noch einmal eingeben.' };
export const satz = (f) => SAETZE[f?.art] || SAETZE[f] || (console.warn(f), 'Der Abgleich ist gestört. Es wird von selbst noch einmal versucht.');

/* ---------- Ablage und Takt ---------- */
const jetztIn = {}, fehler = {}, bilder = { hoch: 0, runter: 0, gross: 0 }; let siegel = '', schalten = Promise.resolve();
const allein = (tun) => { const l = navigator.locks; return l ? l.request('notizblock-abgleich', tun) : (schalten = schalten.then(tun, tun)); };
const BEREICHE = ['notizen', 'blaetter', 'geld'], an = () => ({ ...T.AB_WERK, ...(Z.wahl.abgleich || {}) });
const netze = {}, netzVon = (s) => (netze[s] ||= netz(s)), buende = {}, bundVon = async (a, format) => (buende[a.fach] ||= await bund(await aufschliessen(a), format));
/** Hat ein anderes Fenster inzwischen abgeglichen, gilt erst sein Stand; sonst hielte dieses Fenster Altes für neu Geschriebenes. */
async function frisch() { const s = await lies('stand', K.siegel) || ''; if (s === siegel) return; for (const b of BEREICHE) { const w = await lies('stand', b); if (w !== undefined) Z[b] = w; } siegel = s; }
/** Stand der App und Merker zusammen. Läuft ohne Warten los: niemand ändert dazwischen etwas. */
const festhalten = (dazu, bereiche = []) => { siegel = hex(zufall(6)); return sichereAlle({ ...dazu, ...Object.fromEntries([...bereiche].map((b) => [b, Z[b]])), ...(bereiche.length || bereiche.size ? { [K.siegel]: siegel } : {}) }); };
const neuesGeraet = async (geheim, format, name, server) => ({ server, fach: (await bund(geheim, format)).fach, ...(await einschliessen(geheim)), geraet: hex(zufall(8)), name: String(name || '').trim().slice(0, 40) || 'Gerät', heft: {}, teile: {}, erst: true, zuletzt: 0 });
const malen = () => { if (fensterOffen() || $('#main :is(input,textarea,select,[contenteditable]):focus')) return; buehne.zeig(); };

/* ---------- Eine Runde: hier merken, holen, mischen, anwenden, hinlegen ---------- */
async function gleichzeitig(l, n, tun) { const r = [...l]; let f = null; await Promise.all(Array.from({ length: Math.min(n, r.length) }, async () => { while (r.length && !f) try { await tun(r.shift()); } catch (e) { f = e; } })); if (f) throw f; }
async function runde(art, format, { namen, teilVon, merken, mischen, anwenden, holtErst }) {
  await frisch(); const a = await lies('stand', K[art]); if (!a) return null; const b = await bundVon(a, format), N = netzVon(a.server); let neu = false;
  /* holtErst: wer gerade dazukommt, schaut zuerst, was dort steht, und trägt dann das Seine dazu */
  const hier = (fern) => { const zuerst = a.erst && holtErst; if (fern && zuerst) mischen(a, fern); if (fern || !zuerst) merken(a); if (fern && !zuerst) mischen(a, fern); if (fern) a.erst = false; const x = a.erst && a.gast ? new Set() : anwenden(a); if (x.size) neu = true; return festhalten({ [K[art]]: a }, x); };
  await hier();
  for (let versuch = 0; ; versuch++) {
    const { teile: da } = await N.inhalt(b), bekannt = a.teile, fern = [], geholt = {}, wie = namen && new Map(await Promise.all(namen.map(async (t) => [await teilName(b, t), t])));
    for (const n of Object.keys(bekannt)) if (!da[n]) delete bekannt[n];   /* fehlt dort etwas, geht es noch einmal hin */
    await gleichzeitig(Object.entries(da).filter(([n, s]) => (!wie || wie.has(n)) && bekannt[n]?.stand !== s), 4, async ([n]) => { const r = await N.holen(b, n); if (!r) return; try { const t = await auspacken(b, n, r.bytes), h = JSON.parse(t); if (!h || typeof h !== 'object') throw 0; geholt[n] = { stand: r.stand, inhalt: await sha(t) }; fern.push(h); } catch { geholt[n] = { stand: r.stand, inhalt: '' }; } });
    if (a.erst && a.gast && !fern.length) nein('leer'); await frisch(); Object.assign(bekannt, geholt); if (fern.length) await hier(fern); a.erst = false;
    const teile = {}; for (const [id, d] of Object.entries(a.heft)) (teile[teilVon(id)] ||= {})[id] = d; let streit = false;
    await gleichzeitig(await Promise.all(Object.entries(teile).map(async ([t, h]) => [await teilName(b, t), fest(h)])), 3, async ([n, inhalt]) => { const s = await sha(inhalt); if (bekannt[n]?.inhalt === s) return; const st = await N.legen(b, n, bekannt[n]?.stand || 0, await verpacken(b, n, inhalt)); if (st === null) { streit = true; if (bekannt[n]) bekannt[n].stand = -1; } else bekannt[n] = { stand: st, inhalt: s }; });
    if (!streit) { a.zuletzt = Date.now(); await sichereAlle({ [K[art]]: a }); return { a, b, N, da, neu }; } if (versuch > 6) nein('streit'); await new Promise((r) => setTimeout(r, 150 + Math.random() * 500));
  }
}
const fest = T.fest;

/* ---------- Eigene Geräte ---------- */
const eigenTeil = { namen: T.TEILE, teilVon: T.teilVon, merken(a) { T.markenLeise(a, Z, an()); T.lokal(a, Z, an()); familie.insHeft('eigen', a, (g) => T.merken(a.heft, { 'x:familie': { g } }, a.geraet, () => Date.now())); if (a.listeNeu) { T.merken(a.heft, { 'x:liste': a.listeNeu }, a.geraet, () => Date.now()); a.listeFach = a.listeNeu.f; delete a.listeNeu; } }, mischen: T.mischen, anwenden: (a) => T.anwenden(a, Z, an()) };
let gelegt = null; /* was nach dem eigenen Abgleich im Fach liegt; null = er kam nicht ans Ende */
async function eigenRunde() {
  const r = await runde('eigen', EIGEN, eigenTeil); if (!r) return false; const { a, b, N } = r; gelegt = a.heft;
  /* Derselbe Einkaufszettel auf allen eigenen Geräten: sein Schlüssel reist im Heft, noch einmal verschlossen. */
  const l = T.lebt(a.heft['x:liste']) && T.wert(a.heft['x:liste'], 'f'); if (l && an().Einkauf && l !== a.listeFach) try { const p = JSON.parse(await auspacken(b, 'x:liste', unb64(T.wert(a.heft['x:liste'], 'w')))); await kern.uebernehmen(p, a.name); a.listeFach = l; await sichereAlle({ [K.eigen]: a }); } catch (e) { console.warn('Einkaufszettel', e); }
  const neu = await dateienRunde(a, b, N, r.da); return r.neu || neu;
}
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const alsText = (x) => new Promise((gut, schlecht) => { const r = new FileReader(); r.onload = () => gut(r.result); r.onerror = () => schlecht(r.error); r.readAsDataURL(x); });
/** Bilder und Bons reisen einzeln. Der Server behält sie nur einige Tage; hinaus gehen sie einmal, danach nur, wenn ein Gerät sagt, dass sie ihm fehlen. Nie über mobile Daten. */
async function dateienRunde(a, b, N, da) {
  if (navigator.connection?.type === 'cellular') return false; const soll = [...T.dateien(Z, an())], hier = new Set(await dateiListe()), name = new Map(await Promise.all(soll.map(async (d) => [d, await teilName(b, 'd:' + d)])));
  const lag = new Set((a.lag || []).filter((d) => name.has(d))), bitten = new Set(Object.entries(a.heft).filter(([id, d]) => id.startsWith('g:') && id !== `g:${a.geraet}` && T.lebt(d)).flatMap(([, d]) => (d.b?.[1] > Date.now() - 28 * 864e5 && T.wert(d, 'b')) || [])); for (const d of soll) if (da[name.get(d)]) lag.add(d);
  const runter = soll.filter((d) => !hier.has(d) && da[name.get(d)]), hoch = soll.filter((d) => hier.has(d) && !da[name.get(d)] && (!lag.has(d) || bitten.has(d))); Object.assign(bilder, { hoch: hoch.length, runter: runter.length, gross: 0 }); let neu = false;
  await gleichzeitig(runter, 3, async (d) => { const n = name.get(d), r = await N.holen(b, n); if (r) try { const x = JSON.parse(await auspacken(b, n, r.bytes)); if (!/^data:[\w/+.-]+[;,]/.test(x.blob)) throw 0; await dateiRein(d, { ...x, blob: await (await fetch(x.blob)).blob() }); hier.add(d); neu = true; } catch { await N.teilWeg(b, n, r.stand).catch(() => {}); delete da[n]; } bilder.runter--; });
  await gleichzeitig(hoch, 2, async (d) => { const x = await datei(d); if (x?.blob) { const p = x.blob.size > BILD_MAX ? null : await verpacken(b, name.get(d), JSON.stringify({ name: x.name, neu: x.neu, ...(x.art ? { art: x.art } : {}), blob: await alsText(x.blob) })); if (!p || p.length > BILD_MAX) bilder.gross++; else { await N.legen(b, name.get(d), 0, p); lag.add(d); } } bilder.hoch--; });
  const bitte = soll.filter((d) => !hier.has(d) && !da[name.get(d)]).sort().slice(0, 300), alt = [a.lag, a.bitte]; a.lag = [...lag].sort(); a.bitte = bitte; if (fest(alt) !== fest([a.lag, a.bitte])) { await sichereAlle({ [K.eigen]: a }); if (fest(alt[1] || []) !== fest(bitte)) nochmal = true; } return neu;
}

/* ---------- Private Akte ---------- */
const akteTeil = { namen: null, holtErst: true, teilVon: A.teilVon, merken(a) { A.lokal(a, Z.geld); familie.insHeft('akte', a, (g) => { const alt = a.heft['x:familie']; a.heft['x:familie'] = { ...alt, g: [g, Math.max(Date.now(), (alt?.g?.[1] || 0) + 1), a.geraet] }; }); }, mischen: A.mischen, anwenden: (a) => new Set(A.anwenden(a, Z.geld) ? ['geld'] : []) };
const akteRunde = async () => (await runde('akte', AKTE, akteTeil))?.neu;

/* ---------- Einkaufszettel: der unveränderte Kern aus Mein Rezeptbuch ---------- */
/* Hier heißt ein Gericht „Quelle|Buch|Kennung“; dort nur nach der Kennung im Rezeptbuch. Was nicht aus dem Rezeptbuch kommt, bekommt einen Namen, den es dort nicht gibt. */
const hinaus = (u) => (u.startsWith('rezeptbuch||') ? u.slice(12) : 'nb~' + u.replaceAll('|', '~')), herein = (u) => (u.startsWith('nb~') ? u.slice(3).replaceAll('~', '|') : 'rezeptbuch||' + u);
const listenSiegel = {}, listeZustand = () => ({ rezepte: [], einkauf: { ...Z.einkauf, posten: (Z.einkauf.posten || []).filter((p) => p.kurz).map((p) => ({ uid: hinaus(p.uid), portionen: p.portionen, kurz: p.kurz })) } });
let gemerkt = null; /* derselbe Zustand, solange sich nichts ändert: der Kern vergleicht ihn */
const kern = kernAbgleich({ arten: { liste }, siegel: listenSiegel, server: vorgabe(), sperre: 'notizblock', get takt() { return takt(); }, buchName: () => '', kopieName: (n) => n, teilTage: TAGE,
  lager: { hol: (k) => lies('stand', k), setz: (k, w) => sichereAlle({ [k]: w }), weg: (k) => sichereAlle({ [k]: undefined }) },
  zustand: () => (gemerkt?.von === Z.einkauf ? gemerkt.z : (gemerkt = { von: Z.einkauf, z: listeZustand() }).z),
  setze(z) { const alt = new Map((Z.einkauf.posten || []).map((p) => [p.uid, p])); Z.einkauf = { ...z.einkauf, posten: z.einkauf.posten.map((p) => { const uid = herein(p.uid), h = alt.get(uid); return { ...(h || {}), ...p, uid, kurz: p.kurz || h?.kurz }; }) }; gemerkt = null; },
  schreibe: (dazu) => sichereAlle({ einkauf: Z.einkauf, [K.liste]: { ...listenSiegel }, ...dazu }),
  gemeldet(l) { if (l.beendet === 'liste') toast('Der gemeinsame Einkaufszettel wurde beendet. Was darauf steht, bleibt.'); if (l.anders) malen(); melden(); } });
beiFremd(async (k) => { if (k !== K.liste) return; const [s, e] = [await lies('stand', K.liste), await lies('stand', 'einkauf')]; Object.assign(listenSiegel, s || {}); if (e) Z.einkauf = e; });
/** Dieses Gerät hat seinen Einkaufszettel gerade neu verbunden: die anderen eigenen Geräte sollen folgen. */
const listeWeitergeben = () => allein(async () => { const a = await lies('stand', K.eigen); if (!a) return; const p = await kern.uebergeben(), b = await bundVon(a, EIGEN), f = (await bund(unhex(p.liste))).fach; if (T.wert(a.heft['x:liste'], 'f') === f) return; a.listeNeu = { f, w: b64(await verpacken(b, 'x:liste', JSON.stringify(p))) }; await sichereAlle({ [K.eigen]: a }); });

/* ---------- Takt ---------- */
let laeuft = null, nochmal = false, uhr = 0, zuhoerer = [], stand = {};
export const beiMeldung = (f) => { zuhoerer.push(f); return () => { zuhoerer = zuhoerer.filter((x) => x !== f); }; };
const melden = async () => { await lage(); for (const f of zuhoerer) f(stand); await familie.neu(); };
async function lage() {
  const [e, a] = [await lies('stand', K.eigen), await lies('stand', K.akte)], l = (await kern.laden()).liste, S = (x, art, g) => (x ? { name: x.name, zuletzt: x.zuletzt, fehler: fehler[art] || '', geraete: g(x.heft, x.geraet) } : null);
  stand = { eigen: S(e, 'eigen', T.geraete), akte: S(a, 'akte', A.geraete), liste: l ? { name: l.name, zuletzt: l.zuletzt, fehler: l.fehler ? satz(l.fehler) : '', geraete: l.geraete } : null, laeuft: !!laeuft, bilder: { ...bilder } }; return stand;
}
export { lage };
export const letzte = () => stand;
async function eine(art, tun) { if (!(await lies('stand', K[art]))) return false; try { const n = await tun(); delete fehler[art]; return n; } catch (e) { if (e?.art === 'beendet') { await sichereAlle({ [K[art]]: undefined }); delete fehler[art]; if (art === 'akte') await familie.portemonnaieWeg(); toast(art === 'akte' ? 'In der Privaten Akte wurde der Abgleich beendet. Deine Buchungen bleiben.' : SAETZE.beendet); return true; } fehler[art] = satz(e); return false; } }
/** ⛔ Diese Reihenfolge nie ändern (Familienakte docs/FAMILIENTERMINE.md): Zettel der Familie holen, eigener Abgleich ganz, erst dann der eigene Zettel. */
let famWartet = false;
async function rundeGanz() {
  const fam = await familie.holen().catch((e) => (console.warn('Familie', e), false)), geraete = !!(await lies('stand', K.eigen)); gelegt = null;
  const neu = [await eine('akte', akteRunde), await eine('eigen', eigenRunde)].some(Boolean);
  if (await familie.hinlegen(fam, geraete ? gelegt && { heft: gelegt, an: an() } || false : null).catch((e) => console.warn('Familie', e)) === 'nochmal') nochmal = famWartet = true; else famWartet = false; return neu;
}
/** Alles einmal abgleichen. Kommt währenddessen etwas dazu, folgt gleich noch eine Runde. */
export function jetzt() {
  if (!internetAn()) return Promise.resolve();   /* der Schalter der App: es geht nichts hinaus und nichts herein */
  if (laeuft) { nochmal = true; return laeuft; } clearTimeout(uhr); uhr = 0;
  laeuft = (async () => { let n = 0; do { nochmal = false; const neu = await allein(rundeGanz); if ((await kern.laden()).liste) await kern.jetzt().catch((e) => console.warn(e)); if (neu) { malen(); if (stand.akte && stand.eigen) nochmal = true; } } while (nochmal && ++n < 4); if (famWartet) bald(3000); })().finally(() => { laeuft = null; void melden(); }); void melden(); return laeuft;
}
const bald = (ms = 2500) => { clearTimeout(uhr); uhr = setTimeout(() => void jetzt(), ms); };
let gestartet = false;
export async function start() {
  if (gestartet) return; gestartet = true; Object.assign(listenSiegel, await lies('stand', K.liste) || {}); await frisch(); await familie.neu();
  GEMERKT.push((b) => { if (b === 'einkauf') { gemerkt = null; kern.geaendert(); } if (b === 'einkauf' || BEREICHE.includes(b)) { if (laeuft) nochmal = true; bald(); } });
  setInterval(() => { if (!document.hidden) void jetzt(); }, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) bald(300); else if (uhr) void jetzt(); }); addEventListener('online', () => bald(300)); await jetzt().catch((e) => console.warn(e));
}
/** Neben welchem Fach liegt das der Familiengruppe? Mit „Ja“ zum Portemonnaie neben dessen Fach, sonst neben dem der eigenen Geräte. */
async function haupt(gruppe, zuerstAkte) {
  for (const [art, format] of zuerstAkte ? [['akte', AKTE], ['eigen', EIGEN]] : [['eigen', EIGEN], ['akte', AKTE]]) { const a = await lies('stand', K[art]), server = a && (a.server === vorgabe() ? '' : a.server); if (!a || !/^(https?:|$)/.test(server) || (gruppe && gruppe.server !== server)) continue; const b = await bundVon(a, format); return { fach: b.fach, token: b.token, server }; } return null;
}
const hefte = async () => { const aus = {}; for (const art of ['eigen', 'akte']) { const a = await lies('stand', K[art]); aus[art] = a ? String(T.wert(a.heft['x:familie'], 'g') ?? '') : null; aus[`${art}Fach`] = a?.fach || ''; } return aus; };
familie.anschliessen({ haupt, hefte, festhalten: (o, b) => (b.length ? festhalten(o, b) : sichereAlle(o)), server: vorgabe, bald, malen, anfangen: async () => { await sichereAlle({ [K.an]: true }); void start(); } });
const angefangen = async () => { await sichereAlle({ [K.an]: true }); await start(); };

/* ---------- Verbinden ---------- */
const serverAus = (t) => { if (!t?.trim()) return vorgabe(); return serverForm(t) || nein('server'); };
/** Erstes Gerät: mit einer Einladung, einem Zugangscode oder den vier Ziffern des Servers. */
export async function beginnen({ zugang, name, server }) {
  if (await lies('stand', K.eigen)) nein('doppelt'); let ort = serverAus(server), ausweis; const t = String(zugang || '').trim();
  if (/^\d{4}$/.test(t)) ausweis = await netzVon(ort).frei(t); else { const z = zugangLesen(t) || nein('codeform'); if (z.server && !server?.trim()) ort = z.server; ausweis = await codeKennung(z.code); }
  const N = netzVon(ort), g = zufall(32), b = await bund(g, EIGEN); await N.anlegen(ausweis, b, TAGE); const a = await neuesGeraet(g, EIGEN, name, ort);
  if (!(await kern.laden()).liste) { const l = zufall(32), lb = await bund(l); try { await N.anlegen(ausweis, lb, TAGE); a.eigeneListe = true; } catch (e) { await N.beenden(b).catch(() => {}); throw e; } await kern.uebernehmen({ v: 1, liste: hex(l), server: ort }, a.name); }
  await sichereAlle({ [K.eigen]: a }); await listeWeitergeben().catch((e) => console.warn(e)); await angefangen(); await jetzt();
}
let verbindung = null;
export const abbrechen = () => { if (verbindung) verbindung.ende = true; };
/** Weiteres Gerät dazuholen. nur: 'liste' gibt nur den Einkaufszettel weiter (Private Akte, Mein Rezeptbuch, jemand zu Hause). */
export async function einladen(nur, zeige, frage) {
  if (nur === 'liste') { verbindung = { set ende(x) { kern.abbrechen(); } }; return kern.einladen('liste', zeige, frage); }
  if (nur === 'familie') { await jetzt(); const s = await familie.lage(), [a, format] = [[await lies('stand', K.eigen), EIGEN], [await lies('stand', K.akte), AKTE]].find(([x]) => x) || []; if (!a) nein('famerst'); if (s.fehler || !s.bereit) throw new AbgleichFehler('streit', s.fehler || SAETZE.famfort); const v = (verbindung = { ende: false }); return ladeEin(netzVon(a.server), await bundVon(a, format), { v: 1, familie: await familie.geben() }, { zeige, frage, v, takt: takt() }); }
  await jetzt(); if (fehler.eigen) throw new AbgleichFehler('streit', fehler.eigen); const a = await lies('stand', K.eigen); if (!a) nein('fach'); const v = (verbindung = { ende: false });
  return ladeEin(netzVon(a.server), await bundVon(a, EIGEN), { v: 1, notizblock: hex(await aufschliessen(a)) }, { zeige, frage, v, takt: takt() });
}
/** Mit den vier Ziffern dazukommen. Was dahinter liegt, sagt das andere Gerät: → 'eigen' (alles) oder 'liste' (nur der Einkaufszettel) oder 'familie' (nur die Familientermine), null = abgebrochen. wechseln(Namen): gefragt, bevor eine andere Familiengruppe ersetzt wird */
export async function beitreten({ nummer, name, server }, frage, wechseln) {
  const ort = serverAus(server), v = (verbindung = { ende: false }), d = await trittBei(netzVon(ort), nummer, { frage, v, takt: takt() }); if (!d) return null; if (d.v !== 1) nein('fassung');
  if (typeof d.familie === 'string') { const bisher = await familie.wechselt(d.familie); if (bisher && !await wechseln(bisher.namen)) return null; await familie.nehmen(d.familie, bisher?.fach); return 'familie'; }   /* nie still von einer Familie zur anderen */
  if (/^[0-9a-f]{64}$/.test(d.notizblock)) { if (await lies('stand', K.eigen)) nein('doppelt'); const a = await neuesGeraet(unhex(d.notizblock), EIGEN, name, ort); a.gast = true; await sichereAlle({ [K.eigen]: a }); await angefangen(); await jetzt(); return 'eigen'; }
  if (!/^[0-9a-f]{64}$/.test(d.liste)) nein('fassung'); await kern.uebernehmen({ v: 1, liste: d.liste, server: ort }, name); await angefangen(); await listeWeitergeben().catch((e) => console.warn(e)); await jetzt(); return 'liste';
}
/** Portemonnaie: mit demselben Namen und demselben Code wie in der Privaten Akte. */
export async function mitAkte({ person, code, name, server }) {
  if (await lies('stand', K.akte)) nein('doppelt'); const ort = serverAus(server), N = netzVon(ort), enc = new TextEncoder(), wer = String(person || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase(), c = String(code || '').normalize('NFC').replace(/[\s\-_.]/g, '').toLowerCase(); if (!wer || c.length < 10) nein('keintuer');
  const k = await crypto.subtle.importKey('raw', enc.encode(`${wer}\n${c}`), 'PBKDF2', false, ['deriveBits']), t = await bund(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(`${AKTE}|eigener-code`), iterations: 600000 }, k, 256)), AKTE);
  let da; try { da = await N.tuerListe(t); } catch (e) { throw e?.art === 'fach' || e?.art === 'beendet' ? new AbgleichFehler('keintuer') : e; } const n = await teilName(t, 'schluessel'), r = da[n] ? await N.tuerHolen(t, n) : null; if (!r) nein('tuerleer');
  const d = JSON.parse(await auspacken(t, n, r)); if (d.v !== 1 || !/^[0-9a-f]{64}$/.test(d.geheim)) nein('fassung'); const a = await neuesGeraet(unhex(d.geheim), AKTE, name, ort); a.gast = true; await sichereAlle({ [K.akte]: a }); await angefangen(); await jetzt(); if (fehler.akte && !(await lies('stand', K.akte))?.zuletzt) { const f = fehler.akte; await sichereAlle({ [K.akte]: undefined }); delete fehler.akte; throw new AbgleichFehler('akte', f); }
}
/** Nur dieses Gerät abmelden, oder den Abgleich für alle beenden: dann liegt auf dem Server nichts mehr. Was in den Apps steht, bleibt überall. */
export async function beenden(art, alle = false) {
  await laeuft?.catch(() => {}); if (art === 'liste') { await kern.beenden(false); return melden(); }
  await jetzt().catch(() => {}); const a = await lies('stand', K[art]); if (!a) return melden(); const format = art === 'akte' ? AKTE : EIGEN, b = await bundVon(a, format), N = netzVon(a.server);
  if (alle && art === 'eigen') { const l = a.eigeneListe && a.heft['x:liste'] ? JSON.parse(await auspacken(b, 'x:liste', unb64(T.wert(a.heft['x:liste'], 'w')))) : null; await N.beenden(b); if (l) await netzVon(l.server).beenden(await bund(unhex(l.liste))).catch(() => {}); }
  else if (!fehler[art]) { const n = await teilName(b, 'kern'), ich = `g:${a.geraet}`; if (art === 'akte') a.heft[ich] = { ...a.heft[ich], _weg: [1, Date.now(), a.geraet] }; else T.wegNehmen(a.heft, [ich], a.geraet, Date.now()); const teil = art === 'akte' ? A.teilVon : T.teilVon; await N.legen(b, n, a.teile[n]?.stand || 0, await verpacken(b, n, fest(Object.fromEntries(Object.entries(a.heft).filter(([id]) => teil(id) === 'kern'))))).catch(() => {}); }
  await sichereAlle({ [K[art]]: undefined }); delete fehler[art]; if (art === 'akte') await familie.portemonnaieWeg(); if (art === 'eigen') await kern.beenden(false).catch(() => {}); return melden();
}
/** Ein Bereich an oder aus, nur auf diesem Gerät. */
export async function bereichGeaendert(k) { if (k === 'Einkauf') { if (!an().Einkauf) await kern.beenden(false); await allein(async () => { const a = await lies('stand', K.eigen); if (a) { delete a.listeFach; await sichereAlle({ [K.eigen]: a }); } }); } await jetzt(); }

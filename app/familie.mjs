/* Familientermine: Speicher und Ablauf. Was gilt, rechnet kern/familie/familientermine.mjs, Schlüssel, Fach und Zettel macht kern/familie/familiengruppe.mjs (beide aus der Familienakte, dort steht in
 * docs/FAMILIENTERMINE.md die Regel zu allem). Anzeige: app/familie-teil.mjs. Geladen wird dieser Teil erst mit app/abgleich.mjs, und der reicht ihm Netz und Hefte herein (`anschliessen`).
 * ⛔ Feste Reihenfolge jeder Runde (app/abgleich.mjs, `jetzt`): Zettel der Gruppe holen, eigener Abgleich ganz, Marken setzen, eigenen Zettel hinlegen. Was die Familie sieht, lag so immer vorher im eigenen Fach.
 * ⛔ Kein Gerät wechselt von selbst die Gruppe, sonst sähen zwei Familien gegenseitig alles. Steht im Portemonnaie-Heft oder auf einem eigenen Gerät eine andere, bietet die App sie nur an, mit Namen; `wegHinterlassen`, `weiter` und
 *   `geltendeGruppe` aus dem Kern werden nicht benutzt. Verlassene und abgelehnte Fächer (`ersetzt`, `nein`) kommen nie von selbst wieder, nur auf ausdrücklichen Tipp oder mit vier Ziffern; beendete (`tot`) nur mit vier Ziffern.
 * ⛔ Der Haken gilt EINER Gruppe: `familie = { frei, fach, marke }` steht ab dem Tipp am Termin und reist mit ihm. Hinaus geht er nur in dieses Fach, auf jedem eigenen Gerät. Das Fach ist kein Geheimnis: es ist die öffentliche Kennung, hinein kommt nur, wer den Schlüssel der Gruppe hat.
 * ⛔ Jedes Speichern nach einer Antwort des Servers prüft, ob das Gerät noch in derselben Gruppe ist.
 * ⛔ „abgl:familie“ (Kennung des Geräts, Buch, Merker) bleibt auf diesem Gerät: nie in die Sicherung, nie ins Heft. Zwei Geräte mit derselben Kennung schrieben denselben Zettel. Nur die Gruppe selbst reist im Heft (`x:familie`). */
import { antwortGeben, buchNeu, dazunehmen, eigeneSetzen, familientermine, gruppe as gruppeVon, personWechseln } from '../kern/familie/familientermine.mjs';
import { fachAnlegen, gruppeLesen, gruppeNeu, gruppeText, hinlegen as zettelLegen, holen as zettelHolen, leuteDazu, merkNeu } from '../kern/familie/familiengruppe.mjs';
import { Z, S } from './lage.mjs';
import { lies, beiFremd } from './speicher.mjs';
import { iso } from './basis.mjs';
import { internetAn } from './internet.mjs';
import { liegt } from './abgleich-teile.mjs';
import { uid, teilbar, frei, kopfzeile } from './familie-teil.mjs';

const K = 'abgl:familie';
/** gruppe: Text oder leer · pid: leer heißt, noch nicht gesagt, wer man ist · heft: Fach des Portemonnaies, für das jemand ausdrücklich Ja gesagt hat (nur dorthin geht die Gruppe, nie in ein anderes) · heftFrage: jenes ist getrennt, für das nächste wird neu gefragt · nein: Fächer, deren Angebot abgelehnt ist
 *  ersetzt: Fächer, aus denen dieses Gerät weg ist (gewechselt, verlassen) · tot: auf dem Server beendete · beendet: die Gruppe endete auf dem Server · vorschlag: Hefte, in die nach einem Wechsel einmal die neue Gruppe gehört
 *  getippt: eben hier am Haken getippt · geloescht: aus dem Papierkorb endgültig weg · haengt: auf einem anderen eigenen Gerät zurückgenommen */
const LEER = { gruppe: '', pid: '', name: '', heft: '', heftFrage: false, nein: [], ersetzt: [], tot: [], beendet: false, vorschlag: [], buch: null, merk: null, getippt: [], geloescht: [], haengt: [], fehler: '', zuletzt: 0 }, HEFTE = ['eigen', 'akte'], bleibt = (x) => ({ nein: x.nein, ersetzt: x.ersetzt, tot: x.tot, geloescht: x.geloescht });
/** Merkt sich das verlassene Fach; das neue zählt nicht mehr als verlassen. */
const weggelegt = (x, alt, neues) => [...new Set([...x.ersetzt, ...(alt ? [alt] : [])])].filter((f) => f !== neues);
/** Dieselbe Gruppe? Verglichen wird ihr Schlüssel, nicht der Text: die Namen darin wachsen auch mitten in einer Runde. */
const teil = (text, k) => { try { return JSON.parse(text)[k]; } catch { return undefined; } }, selbe = (a, b) => (teil(a, 'g') || '') === (teil(b, 'g') || '');
/** Der Text der Gruppe g mit diesen Leuten, dazu die, die inzwischen in `text` stehen */
const mitLeuten = (text, g, leute) => gruppeText({ ...g, leute: leuteDazu(leute, (teil(text, 'l') || []).map((p) => ({ pid: p?.[0], name: p?.[1] }))) });
/** Von app/abgleich.mjs: { haupt(gruppe|null, zuerstAkte), hefte(), festhalten, server(), bald, anfangen, malen } */
let A = null; export const anschliessen = (x) => { A = x; };
const lesen = async () => ({ ...LEER, ...(await lies('stand', K) || {}) });
let reihe = Promise.resolve(); const allein = (tun) => { const l = navigator.locks; return l ? l.request('notizblock-familie', tun) : (reihe = reihe.then(tun, tun)); };
/** Lesen und Schreiben in einem Zug, auch über zwei Fenster: eine Antwort während einer laufenden Runde geht nicht verloren. `bereiche`: was im selben Schreiben mitgeht. */
const aendern = (tun, bereiche = () => []) => allein(async () => { const s = await lesen(), neu = tun(s); if (!selbe(neu.gruppe, s.gruppe) || neu.heft !== s.heft) { plan = {}; getan = []; } /* was für die vorige Gruppe geplant war, kommt in kein Heft mehr */ if (neu !== s) await A.festhalten({ [K]: neu }, bereiche()); return neu; });
const heute = () => iso(new Date()), zufall = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join(''), ohne = (l, pid) => l.filter((p) => p.pid !== pid), nein = (art) => { throw Object.assign(new Error(art), { art }); };
/** Ruf an den Briefkasten. ⛔ Ist das Internet für die App aus, geht hier nichts hinaus. */
async function ruf(server, pfad, o) {
  if (!internetAn()) nein('aus');
  try { return await fetch(`${server || A.server()}/api/briefkasten${pfad}`, { method: o.method || 'GET', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(30000), headers: { ...(o.json ? { 'content-type': 'application/json' } : {}), ...o.kopf }, body: o.bytes || (o.json ? JSON.stringify(o.json) : undefined) }); } catch { throw Object.assign(new Error('Der Server ist gerade nicht zu erreichen.'), { art: 'netz' }); }
}

/* ---------- Was zu sehen ist ---------- */
/** { bereit, wer, kann, akte: Fach des Portemonnaies, fach: das der Gruppe, heftFrage: Fach, für das neu gefragt wird, ich, leute, angebot: { text, fach, leute, akte }, zurueck: ebenso, eine hier verlassene oder abgelehnte, nur wenn das Gerät keine hat, termine, gezeigt: [uid, was die Gruppe gerade sieht], getippt, haengt, wartet, beendet, fehler } */
export async function lage() {
  const s = await lesen(), g = await gruppeLesen(s.gruppe), h = await A.hefte(), b = s.pid ? s.buch : null, t = b ? familientermine(b, heute()) : []; let angebot = null, zurueck = null;
  for (const art of ['akte', 'eigen']) { const x = await gruppeLesen(h[art]); if (!x || x.fach === g?.fach || s.tot.includes(x.fach)) continue; const als = { text: h[art], fach: x.fach, leute: x.leute, akte: art === 'akte' ? h.akteFach : '' }; if (s.nein.includes(x.fach) || s.ersetzt.includes(x.fach)) { if (!g) zurueck ||= als; } else if (g || s.beendet || art === 'akte') angebot ||= als; }
  return { bereit: !!g && !!s.pid, wer: !!g && !s.pid, kann: h.eigen !== null || h.akte !== null, akte: h.akteFach, fach: g?.fach || '', heftFrage: g && s.pid && !angebot && h.akteFach && !h.akte && s.heft !== h.akteFach && (s.heft || s.heftFrage) ? h.akteFach : '', ich: s.pid ? { pid: s.pid, name: s.name } : null, leute: g ? ohne(leuteDazu(b ? gruppeVon(b) : [], g.leute), s.pid) : [], angebot, zurueck,
    termine: t, gezeigt: g ? t.map((x) => x.uid) : [], getippt: s.getippt, haengt: s.haengt, wartet: !!b && s.merk?.z !== b.ich.z, beendet: s.beendet && !g, fehler: s.fehler };
}
let zuletzt = '';
/** Neu lesen; gezeichnet wird nur, wenn sich etwas geändert hat. */
export async function neu(zeichnen = true) { S.fam = await lage(); const t = JSON.stringify(S.fam); if (t === zuletzt) return; zuletzt = t; if (zeichnen && /^(kalender|tresor)$/.test(S.ansicht)) A.malen(); }
beiFremd((k) => { if (k === K) neu(); });
const danach = async () => { await A.anfangen(); await neu(false); A.bald(300); };

/* ---------- Gruppe ---------- */
/** Eine neue Gruppe. heft: Fach des Portemonnaies, dessen Leute alle dazugehören, danach ist ausdrücklich gefragt; sonst kommt man nur mit vier Ziffern dazu. Immer mit neuer Kennung: kein Termin geht von selbst mit. */
export async function beginnen(name, heft = '') {
  if (heft && heft !== (await A.hefte()).akteFach) nein('famanders'); const h = await A.haupt(null, !!heft); if (!h) nein('famerst'); const pid = zufall(), g = await gruppeNeu(h.server, [{ pid, name }]);
  const s = await aendern((x) => (x.gruppe ? x : { ...LEER, ...bleibt(x), vorschlag: HEFTE, gruppe: gruppeText(g), pid, name, heft, buch: buchNeu(crypto.randomUUID(), pid, name, 'notizblock') })); if (s.pid !== pid) nein('famanders'); await danach();
}
/** „Wer bist du?“ beantwortet, auch zum Berichtigen. Ohne pid ist es jemand Neues. text: eine angebotene Gruppe, der man dabei beitritt; die bisherige ist dann verlassen.
 *  war: das Fach der Gruppe, die beim Fragen hier galt (leer = keine). Gilt inzwischen eine andere, geschieht nichts. */
export async function ichBin({ pid = '', name }, { text = '', heft = '', war: gefragt = '' } = {}) {
  const neue = text ? await gruppeLesen(text) : null, wer = pid || zufall(), war = (await lesen()).gruppe, alt = await gruppeLesen(war); if ((alt?.fach || '') !== gefragt) nein('famanders');
  const s = await aendern((x) => { if (!selbe(x.gruppe, war) || (!neue && !alt)) return x; if (neue && neue.fach !== alt?.fach) return { ...LEER, ...bleibt(x), nein: x.nein.filter((f) => f !== neue.fach), ersetzt: weggelegt(x, alt?.fach, neue.fach), vorschlag: HEFTE, gruppe: gruppeText(neue), heft, pid: wer, name, buch: buchNeu(crypto.randomUUID(), wer, name, 'notizblock') };
    const meine = x.pid && x.pid !== wer ? Z.notizen.filter((n) => frei(n) && n.familie.fach === alt.fach && n.familie.marke?.von === x.pid).map(uid) : []; return { ...x, pid: wer, name, buch: x.buch ? personWechseln(x.buch, wer, name) : buchNeu(crypto.randomUUID(), wer, name, 'notizblock'), getippt: [...new Set([...x.getippt, ...meine])], fehler: '' }; });
  const g = await gruppeLesen(s.gruppe); if (!g || s.pid !== wer) nein('famfort'); await aendern((x) => (selbe(x.gruppe, s.gruppe) ? { ...x, gruppe: mitLeuten(x.gruppe, g, [{ pid: wer, name }]) } : x)); await danach();
}
export async function ablehnen(fach) { await aendern((x) => ({ ...x, nein: [...new Set([...x.nein, fach])] })); await neu(); }
/** Das Portemonnaie ist getrennt oder beendet: das Ja galt nur dafür. */
export async function portemonnaieWeg() { await aendern((x) => (x.heft ? { ...x, heft: '', heftFrage: true } : x)); }
/** Die neue Frage ist beantwortet, für genau dieses Portemonnaie und diese Gruppe */
export async function heftAntwort(fach, ja, war) { const s = await lesen(); if ((await gruppeLesen(s.gruppe))?.fach !== war || (await A.hefte()).akteFach !== fach) return neu(); await aendern((x) => (selbe(x.gruppe, s.gruppe) ? { ...x, heft: ja ? fach : '', heftFrage: false } : x)); await danach(); }
/** Hat dieses Gerät schon eine andere Gruppe? Dann fragt die App vor dem Wechsel: { fach, namen } der bisherigen, sonst null. */
export async function wechselt(text) { const s = await lesen(), [g, alt] = [await gruppeLesen(text), await gruppeLesen(s.gruppe)]; return g && alt && g.fach !== alt.fach ? { fach: alt.fach, namen: ohne(alt.leute, s.pid).map((p) => p.name) } : null; }
/** Vier Ziffern, nach dem Ja: die Gruppe als Text, wie gruppeText ihn schreibt. gefragt: das Fach der bisherigen, nach der gefragt wurde. Wer man ist, fragt danach die App. */
export async function nehmen(text, gefragt = '') { const g = await gruppeLesen(text), war = (await lesen()).gruppe, alt = await gruppeLesen(war); if (!g) nein('fassung'); if (alt?.fach !== g.fach) { if ((alt?.fach || '') !== gefragt) nein('famanders'); const s = await aendern((x) => (!selbe(x.gruppe, war) ? x : { ...LEER, ...bleibt(x), nein: x.nein.filter((f) => f !== g.fach), tot: x.tot.filter((f) => f !== g.fach), ersetzt: weggelegt(x, alt?.fach, g.fach), vorschlag: HEFTE, gruppe: gruppeText(g) })); if (!selbe(s.gruppe, text)) nein('famanders'); } await danach(); }
const kurz = (g, hoechstens) => { let l = g.leute; while (l.length && new TextEncoder().encode(gruppeText({ ...g, leute: l })).length > hoechstens) l = l.slice(0, -1); return gruppeText({ ...g, leute: l }); };
/** Zum Weitergeben. Das Paket der vier Ziffern fasst 2000 Zeichen; fehlt darin ein Name, kommt er mit dessen Zettel. */
export const geben = async () => { const s = await lesen(), g = s.pid ? await gruppeLesen(s.gruppe) : null; return g ? kurz(g, 1200) : ''; };
/** Nur dieses Gerät. Was die anderen schon haben, behalten sie. */
export async function verlassen() { const g = await gruppeLesen((await lesen()).gruppe); await aendern((x) => ({ ...LEER, ...bleibt(x), ersetzt: weggelegt(x, g?.fach) })); await neu(false); }

/* ---------- Antworten, Haken ---------- */
export async function antworten(u, wort, satz = '') { await aendern((x) => { const buch = x.buch && antwortGeben(x.buch, u, wort, satz); return buch && buch !== x.buch ? { ...x, buch } : x; }); await neu(false); A.bald(300); }
/** Eben hier am Haken getippt: gilt auch gegen „zurückgenommen“ von einem anderen eigenen Gerät. */
export async function getippt(u) { await aendern((x) => ({ ...x, getippt: [...new Set([...x.getippt, u])], haengt: x.haengt.filter((h) => h !== u) })); await neu(); A.bald(300); }
/** Aus dem Papierkorb endgültig weg, bevor die Familie es erfuhr */
export async function endgueltig(l) { const u = l.filter((n) => n.familie && teilbar(n)).map(uid); if (u.length) { await aendern((x) => ({ ...x, geloescht: [...new Set([...x.geloescht, ...u])].slice(-300) })); A.bald(300); } }

/* ---------- Die Gruppe in den Heften ---------- */
/* plan: { eigen|akte: [Fach des Hefts, was beim Nachsehen darin stand, was hinein soll] }. Geschrieben wird mitten in der Runde des Hefts (insHeft), und nur, wenn es noch dasselbe Heft ist und darin noch dasselbe steht. */
let plan = {}, getan = []; const inhalt = (heft) => String(heft['x:familie']?.g?.[0] ?? '');
export function insHeft(art, a, setze) { const p = plan[art]; if (!p) return; delete plan[art]; if (a.fach === p[0] && inhalt(a.heft) === p[1]) { setze(p[2]); getan.push(art); } }
async function planen() {
  plan = {}; const fertig = getan, s = await lesen(), g = await gruppeLesen(s.gruppe), h = await A.hefte(); getan = []; if (!g || !s.pid) return; const da = [{ pid: s.pid, name: s.name }, ...(s.buch ? gruppeVon(s.buch) : [])];
  for (const art of HEFTE) { if (h[art] === null || (art === 'akte' && s.heft !== h.akteFach)) continue; const dort = await gruppeLesen(h[art]), gleich = dort?.fach === g.fach; if (gleich && s.vorschlag.includes(art)) fertig.push(art);
    /* Eine andere Gruppe bleibt stehen. Nur wer eben von ihr gewechselt ist, trägt einmal die neue ein; die anderen Geräte bieten sie dann an. Einmal, sonst überschrieben zwei Geräte einander ohne Ende. Eine beendete darf jede Runde ersetzen. */
    if (dort && !gleich && !s.tot.includes(dort.fach) && !(s.vorschlag.includes(art) && !fertig.includes(art) && s.ersetzt.includes(dort.fach))) continue;
    /* Geschrieben wird nur, wenn jemand fehlt, der wirklich einen Zettel hat: sonst schrieben zwei Geräte abwechselnd ihre Namensliste. */
    if (!gleich || da.some((p) => !dort.leute.some((q) => q.pid === p.pid))) plan[art] = [h[`${art}Fach`], h[art], kurz({ ...g, leute: leuteDazu(gleich ? dort.leute : [], gleich ? da : [...da, ...g.leute]) }, 4000)]; }
  if (fertig.length) await aendern((x) => ({ ...x, vorschlag: x.vorschlag.filter((v) => !fertig.includes(v)) }));
}

/* ---------- Eine Runde ---------- */
/** Schritt 1. → das Fach der Gruppe = geholt, false = gestört (dann geht in dieser Runde auch nichts hinaus), null = keine Gruppe */
export async function holen() { try { return await schrittEins(); } finally { await planen(); } }
const nie = (x, fach) => [...x.ersetzt, ...x.tot, ...x.nein].includes(fach);
async function schrittEins() {
  let s = await lesen(), g = await gruppeLesen(s.gruppe); const dort = await gruppeLesen((await A.hefte()).eigen);
  /* Eigene Geräte: fehlt hier die Gruppe, gilt ihre, und die App fragt, wer man ist. Eine andere wird nur angeboten (lage). */
  if (dort && !g && !s.beendet && !nie(s, dort.fach)) g = await gruppeLesen((await aendern((x) => (x.gruppe || x.beendet || nie(x, dort.fach) ? x : { ...x, gruppe: gruppeText(dort), merk: null }))).gruppe);
  else if (dort && dort.fach === g?.fach && dort.leute.some((p) => !g.leute.some((q) => q.pid === p.pid))) { const text = s.gruppe; g = await gruppeLesen((await aendern((x) => (selbe(x.gruppe, text) ? { ...x, gruppe: mitLeuten(x.gruppe, g, [...g.leute, ...dort.leute]) } : x))).gruppe); }
  s = await lesen(); if (!g || !s.pid) return null;
  try {
    for (let i = 0; i < 4; i++) {
      const alt = (await lesen()).merk, m = alt?.fach === g.fach ? alt : merkNeu(g); let r;
      try { r = await zettelHolen(g, ruf, m); } catch (e) { const h = e.art === 'fach' && i < 2 ? await A.haupt(g, !!s.heft && s.heft === (await A.hefte()).akteFach) : null; if (!h) throw e; await fachAnlegen(g, ruf, h); continue; }
      const von = g, neu = await aendern((x) => { if (!x.buch || !selbe(x.gruppe, s.gruppe)) return x; const buch = dazunehmen(x.buch, r.zettel); return { ...x, buch, merk: { ...r.merk, ...(x.merk?.fach === von.fach ? { gelegt: x.merk.gelegt, z: x.merk.z } : {}) }, gruppe: mitLeuten(x.gruppe, von, [...gruppeVon(buch), { pid: x.pid, name: x.name }, ...von.leute]), fehler: '', zuletzt: Date.now() }; }); return selbe(neu.gruppe, s.gruppe) && g.fach;
    }
    return false;
  } catch (e) {
    /* Beendet: der Server wird nicht weiter gefragt. Die Termine bleiben stehen, die App bietet „Neu beginnen“ an. */
    if (e.art === 'beendet') { const fach = g.fach; await aendern((x) => (selbe(x.gruppe, s.gruppe) ? { ...x, gruppe: '', merk: null, heft: '', heftFrage: false, beendet: true, vorschlag: [], tot: [...new Set([...x.tot, fach])], getippt: [], haengt: [], fehler: '' } : { ...x, tot: [...new Set([...x.tot, fach])] })); return null; }
    if (e.art !== 'aus') await aendern((x) => (selbe(x.gruppe, s.gruppe) ? { ...x, fehler: e.message || 'Der Server hat nicht geantwortet.' } : x)); return false; }
}
/** Schritte 3 und 4, nach dem eigenen Abgleich. da: was `holen` gab; ist das Gerät inzwischen in einer anderen Gruppe, geschieht nichts. eigen: null = keine eigenen Geräte, false = deren Abgleich war gestört, sonst { heft: was dort jetzt liegt, an: die Schalter je Bereich }.
 *  → 'nochmal', wenn erst etwas zu den eigenen Geräten muss: dann wartet der Zettel auf die nächste Runde. */
export async function hinlegen(da, eigen) {
  if (!da || eigen === false) return 'fertig'; let marken = new Map(), warten = false; const war = (await lesen()).gruppe, g = await gruppeLesen(war); if (g?.fach !== da) return 'fertig';
  const s = await aendern((x) => { if (!x.buch || !x.pid || !selbe(x.gruppe, war)) return x; const je = new Map(), eigene = new Map(), meine = new Set(familientermine(x.buch, heute()).filter((t) => t.meiner).map((t) => t.uid));
    /* ⛔ Ohne Marke geht nur hinaus, was hier getippt ist oder in der Gruppe schon mir gehört. Führen zwei Menschen dieselben Zettel, machte sonst das Gerät des einen den Termin des anderen zu seinem. */
    for (const n of Z.notizen) if (n.familie && teilbar(n)) { const u = uid(n), m = n.familie.marke; if (!m && !x.getippt.includes(u) && !meine.has(u)) continue; je.set(u, n); eigene.set(u, { inhalt: { titel: kopfzeile(n), tag: n.tag, zeit: n.zeit, bisTag: n.bisTag, endeZeit: n.endeZeit }, frei: frei(n), fach: n.familie.fach || '', marke: m || null }); }
    if (eigen && [...je.values()].some((n) => !liegt(n, eigen.heft, eigen.an))) { warten = true; return x; }   /* seit Schritt 2 geändert: das gehört in die nächste Runde */
    const r = eigeneSetzen(x.buch, eigene, { heute: heute(), fach: da, frisch: !eigen || eigen.an.Kalender, getippt: new Set(x.getippt), geloescht: new Set(x.geloescht) }); marken = r.marken;
    for (const [u, marke] of marken) je.get(u).familie = { ...je.get(u).familie, marke };   /* ohne neue Zeit am Zettel: ein Tipp des Menschen geht immer vor (markenLeise in abgleich-teile.mjs) */
    const rest = x.getippt.filter((u) => eigene.get(u)?.fach !== da), weg = x.geloescht.filter((u) => !r.buch.ich.termine[u]?.weg); /* was diese Gruppe nie sah, bleibt gemerkt: vielleicht kommt man in die andere zurück */ if (r.buch === x.buch && !marken.size && rest.length === x.getippt.length && weg.length === x.geloescht.length && r.haengt.join() === x.haengt.join()) return x;
    return { ...x, buch: r.buch, haengt: r.haengt, getippt: rest, geloescht: weg };
  }, () => (marken.size ? ['notizen'] : []));
  if (warten || (marken.size && eigen)) return 'nochmal'; if (!selbe(s.gruppe, war) || !s.buch || s.merk?.fach !== da) return 'fertig'; let m;
  try { m = await zettelLegen(g, ruf, s.merk, s.buch.ich); } catch (e) { if (e.art !== 'aus') await aendern((x) => (selbe(x.gruppe, war) ? { ...x, fehler: e.message } : x)); return 'fertig'; } if (m !== s.merk) await aendern((x) => (selbe(x.gruppe, war) && x.merk?.fach === m.fach ? { ...x, merk: m } : x)); return 'fertig';
}

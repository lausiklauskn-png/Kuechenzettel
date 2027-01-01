/* Der Kalender des Geräts, unmittelbar (nur in der Android-App). Ab Werk aus. Vorlage ist die Familienakte (Klaus 2026-12-31: „1:1 nachbauen, wenn es machbar ist“), dort
 * lib/kalender*.ts und app/kalender-*.ts; der Android-Baustein kommt mit tools/kalender-plugin.mjs von dort.
 *  hinaus: offene Termine und Erinnerungen in EINEN gewählten Kalender, ohne Uhrzeit um 9 Uhr. Am Ende der Beschreibung steht „Aus dem Notizblock. Kennung …“: daran, nicht an der
 *          Nummer, erkennt jedes Gerät den Eintrag wieder. Kam ein Zettel gerade von einem anderen eigenen Gerät, wartet dieses zwei Stunden: meist steht der Eintrag dann schon da.
 *  herein: Termine der angehakten Kalender (ab Werk alle sichtbaren), 30 Tage zurück bis ein Jahr voraus. Sie gehören dem Gerät: hier geändert, geändert in ihrem Kalender;
 *          hier gelöscht oder erledigt, bleibt das nur hier. Nie wird ein fremder Termin im Kalender gelöscht. Jede Folge einer Serie hat ihre eigene Nummer („Serie#Beginn“).
 *  Auf beiden Seiten geändert: die App fragt. Dort gelöscht: ein fremder Termin verschwindet, ein eigener Zettel kommt in den Papierkorb.
 * Mehr als die Familienakte: ändert oder löscht jemand bei Google einen Eintrag, den der Notizblock angelegt hat, kommt das hierher zurück.
 * Z.wahl.geraetekal = { id, name, lesen, nicht: [abgewählte Kalender], erinnern: [Wahl], eintraege: { <Zettel>: { e: Nummer, h: Stand hier, d: Stand dort, r: Minuten } } }
 * Ein Zettel aus dem Kalender trägt geraet (Nummer), kal (Kalender), kf (Farbe), dort (Stand dort). */
import { esc, iso, plusTage, fenster, fensterOffen, zu, toast, wann, frage, neueId } from './basis.mjs';
import { Z, S, TUN, buehne, merke } from './lage.mjs';
import { plugin } from './geraet.mjs';
import { VORGABE, TAG_UHR, DAUER, inMinuten, ordnen } from './erinnern.mjs';
const P = () => plugin('FamilienakteKalender'); export const FENSTER = { zurueck: 30, voraus: 366 };
/** Erst nach so vielen Millisekunden gilt ein fehlender eigener Eintrag als dort gelöscht: das Gerät holt sein Konto manchmal ganz neu. ankunft: so lange wartet ein Zettel von einem anderen Gerät. */
export const GEDULD = { ms: 45000, ankunft: 2 * 36e5 };
/** Was der letzte Lauf ergeben hat, für die Leiste „Kalender verbinden“. bald: in einer Minute noch einmal nachsehen */
export const LAGE = { zuletzt: 0, fehler: '', kalender: null, zahl: {}, bald: false, gelesen: null };
export const amGeraet = () => !!P();
const FEHLER = { FA_KALENDER_KEIN_RECHT: 'Die Erlaubnis für den Kalender fehlt.', FA_KALENDER_LESEN: 'ließ sich nicht lesen', NB_ANDERS: 'steht im Kalender inzwischen anders, dort wurde nichts geändert', FA_KALENDER_SCHREIBEN: 'ließ sich nicht eintragen', FA_KALENDER_WEG: 'gibt es im Kalender nicht mehr, dort wurde nichts geändert', FA_KALENDER_SERIE: 'gehört zu einer Serie und ließ sich nicht ändern', INVALID_INPUT: 'ließ sich nicht eintragen' };
const grund = (f) => FEHLER[f?.message] || FEHLER[f?.code] || String(f?.message || f);
const zeit = (tag, uhr) => { const [j, m, t] = tag.split('-').map(Number), [h, i] = (uhr || '0:0').split(':').map(Number); return new Date(j, m - 1, t, h, i).getTime(); }, utc = (tag) => { const [j, m, t] = tag.split('-').map(Number); return Date.UTC(j, m - 1, t); };
const zwei = (n) => String(n).padStart(2, '0'), uhrVon = (d) => `${zwei(d.getHours())}:${zwei(d.getMinutes())}`, erste = (t) => (t || '').split('\n')[0].trim(), bis = (n) => (n.bisTag > n.tag ? n.bisTag : n.tag);

/* Die ersten sechs Angaben und ihre Reihenfolge stehen seit 1.0.0 in den Geräten: nie ändern, sonst gilt jeder Termin als geändert. Neues hängt nur an, wenn es da ist. */
const stand = (n) => JSON.stringify([n.t, n.tag, n.zeit, n.bisTag || '', n.art, !!n.ok, ...(n.endeZeit || n.er ? [n.endeZeit || '', n.er || 0] : [])]), standDort = (e) => JSON.stringify([String(e.titel || '').trim(), e.beginn, e.ende, !!e.ganztags]);
/** Titel ohne Groß- und Kleinschreibung, Leerzeichen und Satzzeichen am Rand */
const kern = (t) => String(t || '').toLocaleLowerCase('de').replace(/\s+/g, '').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
const gleicher = (t, tag, uhr) => `${kern(erste(t))}|${tag}|${uhr || ''}`, schluessel = (n) => gleicher(n.t, n.tag, n.zeit);
const kurz = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(16).padStart(8, '0'); };
/** Auf allen Geräten dieselbe */
export const kennung = (n) => kurz(`notizblock|${n.id}`) + kurz(`${n.id}|notizblock|2`);
const HERKUNFT = /\s*Aus dem Notizblock\.(?: Kennung [0-9a-f]{16})?\s*$/, KENNUNG = /Aus dem Notizblock\. Kennung ([0-9a-f]{16})/g;
/** Auch wenn der Mensch im Kalender dahinter noch etwas schreibt, bleibt es der Eintrag dieses Zettels. Der letzte Satz zählt: im Text davor kann er zitiert sein. */
const kennungAus = (e) => [...(e.beschreibung || '').matchAll(KENNUNG)].at(-1)?.[1] || '', uid = (n) => `${n.id}@notizblock`;

/** Ein Zettel als Eintrag des Gerätekalenders. Ohne Uhrzeit um 9 Uhr, eine halbe Stunde lang: so gilt jede Erinnerung. Nur ein Termin, der aus dem Kalender kam, bleibt ganztägig. */
export function eintrag(n) {
  const [titel, ...rest] = n.t.split('\n'), ganz = !!n.geraet && !n.zeit, uhr = n.zeit || TAG_UHR, beginn = ganz ? utc(n.tag) : zeit(n.tag, uhr), mitEnde = n.endeZeit ? zeit(bis(n), n.endeZeit) : 0;
  return { titel: (titel.trim() || n.art).slice(0, 300), beginn, ende: ganz ? utc(bis(n)) + 864e5 : mitEnde > beginn ? mitEnde : zeit(bis(n), uhr) + DAUER * 6e4, ganztags: ganz, zeitzone: ganz ? 'UTC' : Intl.DateTimeFormat().resolvedOptions().timeZone, text: rest.join('\n') };
}
/* Was eine andere App eingetragen hat, gehört ihr: Familienakte, Private Akte, Private Brain und alles mit einer Kennung. „Aus der Familienakte“ schrieben bis Januar 2027 alle drei. Derselbe Satz steht in tools/kalender-plugin.mjs. */
const ANDERE = /Aus (?:der Familienakte|Meiner Familienakte|der Privaten Akte|Private Brain)|\bKennung [0-9a-f]{16}\b/;
/** Ein Eintrag ohne Kennung, wie 1.0.0 ihn für diesen Zettel geschrieben hat: Titel und Beginn stimmen (ohne Uhrzeit war er damals ganztägig). */
const passt = (e, n) => { if (!n.t || !n.tag || ANDERE.test(e.beschreibung || '')) return false; const x = eintrag(n); return String(e.titel || '').trim() === x.titel && (e.beginn === x.beginn || (!n.zeit && !!e.ganztags && e.beginn === utc(n.tag))); };
/** Steht unter der gemerkten Nummer wirklich der Eintrag dieses Zettels? Android vergibt Nummern neu, dann steht dort ein fremder Termin: der wird weder geändert noch gelöscht.
 *  Die Kennung entscheidet, sonst die uid. Ohne beides muss dastehen, was der Notizblock zuletzt geschrieben hat, oder, aus 1.0.0, Titel und Beginn des Zettels. */
const dieser = (e, n, k) => { const s = kennungAus(e); return s ? s === kennung(n) : e.uid === uid(n) || (k?.d !== undefined ? k.d === standDort(e) : passt(e, n)); };
/** Einem Eintrag ohne Kennung gibt die App mit, was dort stehen muss; der Baustein vergleicht es noch einmal, bevor er etwas anfasst. */
const altbestand = (e) => (kennungAus(e) ? {} : { altbestand: true, altTitel: e.titel || '', altBeginn: e.beginn });
/* Google schreibt Beschreibungen als HTML. Im Zettel steht der Text. */
const alsText = (t) => (/<[a-z/][^>]*>/i.test(t || '') ? new DOMParser().parseFromString(t.replace(/<br\s*\/?>|<\/(?:p|div|li)>/gi, '\n'), 'text/html').body.textContent.replace(/\n{3,}/g, '\n\n').trim() : t || '').replace(HERKUNFT, '');
/** Ein Eintrag des Geräts als Zettel. */
export function zettelAus(e) {
  const a = new Date(e.beginn), z = new Date(Math.max(e.beginn, e.ende || 0)), tag = e.ganztags ? a.toISOString().slice(0, 10) : iso(a), letzter = e.ganztags ? new Date(Math.max(e.beginn, e.ende - 1)).toISOString().slice(0, 10) : iso(z);
  return { t: [erste(e.titel) || 'Termin', alsText(e.beschreibung)].filter(Boolean).join('\n'), tag, zeit: e.ganztags ? '' : uhrVon(a), bisTag: letzter > tag ? letzter : '', endeZeit: e.ganztags || z <= a ? '' : uhrVon(z) };
}
/** Abgehakt zählt nicht als geändert: das weiß nur der Notizblock. */
const ohneHaken = (s) => { const a = JSON.parse(s); a[5] = false; return JSON.stringify(a); }, /* fremd und hier geändert */ geaendert = (n) => !!n.dort && ohneHaken(stand(n)) !== ohneHaken(n.dort), warDort = (n) => { const [t, tag, uhr] = JSON.parse(n.dort); return gleicher(t, tag, uhr); };
/** Was unter der Nummer eines fremden Termins steht, auch außerhalb des gelesenen Zeitraums. null = es gibt ihn nicht mehr. */
async function unterNummer(p, n) {
  const beginn = Number(n.geraet.split('#')[1]); if (!beginn) return p.nachsehen ? (await p.nachsehen({ nummern: [n.geraet] })).termine?.[0] || null : null;
  const suche = async (um, tage) => (await p.lesen({ kalenderId: n.kal, von: um - tage * 864e5, bis: um + tage * 864e5 })).termine.find((x) => String(x.eintragId) === n.geraet), zuletzt = n.dort ? zeit(JSON.parse(n.dort)[1]) : beginn;
  const d = await suche(beginn, 60) || await suche(zuletzt, 3); return d ? { ...d, kalenderId: n.kal } : null;
}
/** Steht ein fremder Termin unmittelbar vor dem Schreiben noch so da, wie ihn dieser Lauf gelesen hat? Regel der Familienakte (lib/kalender-nummern.ts, geholtSteht).
 *  Eine Folge einer Serie hat keinen eigenen Eintrag: unter der Nummer stünde die ganze Serie, darum kommt sie aus dem Kalender selbst. */
async function stehtNoch(p, e, mitText) {
  const folge = e.eintragId.includes('#'); if (!folge && !p.nachsehen) return;
  const d = folge ? (await p.lesen({ kalenderId: e.kalenderId, von: e.beginn - 864e5, bis: Math.max(e.beginn, e.ende || 0) + 864e5 })).termine.map((x) => ({ ...x, kalenderId: e.kalenderId })).find((x) => String(x.eintragId) === e.eintragId) : (await p.nachsehen({ nummern: [e.eintragId] })).termine?.[0];
  if (!d) throw new Error(folge ? 'NB_ANDERS' : 'FA_KALENDER_WEG');
  if (String(d.kalenderId) !== e.kalenderId || standDort({ ...d, ende: d.ende ?? e.ende }) !== standDort(e) || (mitText && (d.beschreibung || '') !== (e.beschreibung || ''))) throw new Error('NB_ANDERS');
}
const erinnerungen = (n, K) => inMinuten(n.er || (n.art === 'Erinnerung' ? ['0m'] : K.erinnern || VORGABE), n.zeit);

/* Im Merker k: w die Wahl der Erinnerungen, r ihre Minuten, beides wie zuletzt geschrieben; stellt der Mensch dort eigene, bleiben w und r stehen. Die Minuten von „am Tag, 9 Uhr“ hängen an der Uhrzeit. */
const wahlVon = (n, K) => JSON.stringify(n.er || (n.art === 'Erinnerung' ? ['0m'] : K.erinnern || VORGABE));
/* Merker bis 1.0.6 haben kein w: die Wahl am Zettel steht dann im alten Stand (k.h). */
const andereWahl = (k, n, K) => (k.w !== undefined ? k.w !== wahlVon(n, K) : !!k.h && JSON.stringify(JSON.parse(k.h)[7] || 0) !== JSON.stringify(n.er || 0)), sortiert = (l) => [...new Set(l)].sort((a, b) => a - b).join();
/** Ein ganztägiger Eintrag beginnt für das Gerät um Mitternacht, die Wahl hier zählt ab 9 Uhr: „1 Tag vorher“ sind dort 900 Minuten. Was erst am Tag selbst erinnern soll, geht dort nicht: null, dann muss der Eintrag auf 9 Uhr. */
const ganzMinuten = (l) => (l.every((m) => m >= 540) ? l.map((m) => m - 540) : null);
/** Hat der Mensch im Kalender selbst Erinnerungen gestellt, sind es diese, sonst null. Ja heißt: dort steht etwas anderes, als die App zuletzt schrieb (k.r),
 *  und auch nicht das, was sie zur Uhrzeit dort schreibt: das war dann ein anderes eigenes Gerät, und k.r zieht nach. */
async function vonHand(p, k, n, e, K) {
  if (!e || !k.r) return null; if (!e.erinnerungen && p.nachsehen && !e.eintragId.includes('#')) e.erinnerungen = (await p.nachsehen({ nummern: [e.eintragId] })).termine?.[0]?.erinnerungen;
  if (!e.erinnerungen || sortiert(e.erinnerungen) === sortiert(JSON.parse(k.r))) return null;
  const soll = erinnerungen({ ...n, zeit: zettelAus(e).zeit }, K), eigene = [soll, e.ganztags && ganzMinuten(soll)].find((l) => l && sortiert(l) === sortiert(e.erinnerungen)); if (!eigene) return e.erinnerungen;
  k.r = JSON.stringify(eigene); return null;
}
/** Müssen die Erinnerungen noch hinaus? Regel der Familienakte (lib/kalender.ts, wasFehlt): eine hier geänderte Wahl immer; stimmen nur die Minuten nicht mehr, nur dann, wenn der Mensch dort keine eigenen gestellt hat.
 *  Was dort „ganztägig“ steht, bleibt es, und nur wegen der Minuten geht gar nichts hinaus. Ausnahme: hier wird eine Erinnerung gewählt, die es an einem ganztägigen Eintrag nicht gibt (ganzMinuten). */
const faellig = async (p, k, n, e, K) => andereWahl(k, n, K) || (k.r !== JSON.stringify(erinnerungen(n, K)) && !(e?.ganztags && k.r !== '') && !await vonHand(p, k, n, e, K) && k.r !== JSON.stringify(erinnerungen(n, K)));
/** Steht dort, was der Zettel sagt? Ohne Uhrzeit darf es dort auch ganztägig sein. */
const wieHier = (n, e) => standDort(eintrag(n)) === standDort(e) || (!!e.ganztags && !n.zeit && standDort(eintrag({ ...n, geraet: 'ganz' })) === standDort(e));
const textVon = (s) => JSON.parse(s)[0].split('\n').slice(1).join('\n');
/** Ist der Text hier geändert und dort noch nicht angekommen? Dann der alte Text, sonst null. */
const textOffen = (k, n, e) => { if (!k.h) return null; const alt = textVon(k.h), neu = n.t.split('\n').slice(1).join('\n'), da = alsText(e.beschreibung); return alt !== neu && (neu.trim() ? !da.includes(neu.trim()) : da.includes(alt.trim())) ? alt : null; };
/** Hat sich hier etwas geändert, das als Titel oder Zeit im Kalender steht? Ohne Merker zählt, was dort steht. */
const zeitTeil = (s) => { const [t, tag, uhr, letzter, art, , ende = ''] = JSON.parse(s); return JSON.stringify([erste(t) || art, tag, uhr, letzter, ende]); }, zeitNeu = (k, n, e) => (k.h ? zeitTeil(k.h) !== zeitTeil(stand(n)) : standDort(eintrag(n)) !== standDort(e));
/** Was hinter der Kennung steht, als Text */
const dahinter = (e) => { const t = e.beschreibung, m = [...t.matchAll(KENNUNG)].at(-1), rest = t.slice(m.index + m[0].length); return /<[a-z/][^>]*>/i.test(rest) ? `\n${alsText(rest).trim()}`.trimEnd() : rest.trimEnd(); };
const genauEiner = (l) => (l.length === 1 ? l[0] : undefined);
let laeuft = null; const gefragt = new Set();
export function abgleichen() {
  return laeuft || (laeuft = lauf().catch((f) => { console.warn('Kalender', f); LAGE.fehler = grund(f); return { neu: false, streit: [] }; }).then((r) => { if (r.streit.length) setTimeout(() => klaeren(r.streit), 0); return r.neu; }).finally(() => { laeuft = null; }));
}
async function lauf() {
  const K = Z.wahl.geraetekal, p = P(), streit = [], fehler = []; let neu = false, merk = false; LAGE.bald = false; if (!K || !p) return { neu, streit };
  if (!(await p.zustand()).erlaubt) { LAGE.fehler = FEHLER.FA_KALENDER_KEIN_RECHT; return { neu, streit }; }
  K.eintraege ||= {}; const heute = iso(new Date()), von = iso(plusTage(-FENSTER.zurueck)), ende = iso(plusTage(FENSTER.voraus));
  const kalender = await liste(p), ziel = kalender.find((k) => k.id === K.id && k.schreibbar), holen = K.lesen === false ? [] : kalender.filter((k) => !(K.nicht || []).includes(k.id)).sort((a, b) => (b.id === K.id) - (a.id === K.id));
  if (!ziel) fehler.push(`Der Kalender „${K.name}“ ist auf dem Gerät nicht da.`);
  /* Der Baustein liefert höchstens 2000 Termine: was danach käme, gilt nicht als gelöscht. */
  const gelesen = new Map(), grenze = new Map(); for (const k of new Set([ziel, ...holen])) if (k) try { const l = (await p.lesen({ kalenderId: k.id, von: zeit(von), bis: zeit(ende) })).termine.map((e) => ({ ...e, eintragId: String(e.eintragId), kalenderId: k.id })); gelesen.set(k.id, l); grenze.set(k.id, l.length >= 2000 ? iso(new Date(l.at(-1).beginn)) : ende); } catch (f) { fehler.push(`„${k.name}“ ${grund(f)}.`); }
  LAGE.gelesen = [...gelesen.values()].flat(); const drin = (n, kal) => bis(n) > von && n.tag < (grenze.get(kal) || ende);

  /* ---- Eigene Zettel ---- */
  const hier = ziel && gelesen.get(ziel.id);
  if (hier) {
    /* Hat jemand einen Eintrag des Notizblocks bei Google in einen anderen Kalender verschoben, bleibt er der Eintrag dieses Zettels. */
    const kennt = new Set(Z.notizen.filter((n) => !n.geraet).map(kennung)), dort = new Map([...LAGE.gelesen.filter((e) => e.kalenderId !== K.id && kennt.has(kennungAus(e))), ...hier].map((e) => [e.eintragId, e])), zettel = new Map(Z.notizen.map((n) => [n.id, n])), vergeben = new Set(Object.values(K.eintraege).map((k) => k.e));
    /* Nur an Kennung oder uid; aus 1.0.0 auch ohne beides, wenn der Merker von damals da ist und genau ein Eintrag passt. Ein Termin, der bloß gleich heißt und gleich liegt, gehört dem Menschen: er würde sonst überschrieben und mit dem Zettel gelöscht. */
    const finden = (n) => { const s = kennung(n); return hier.find((e) => kennungAus(e) === s || (!kennungAus(e) && e.uid === uid(n))) || [...dort.values()].find((e) => kennungAus(e) === s) || (K.eintraege[n.id] && K.eintraege[n.id].d === undefined ? genauEiner(hier.filter((e) => !vergeben.has(e.eintragId) && passt(e, n))) : undefined); };
    /* Dort verschwunden? Fehlt alles auf einmal, ist das Konto neu eingerichtet: dann wird neu eingetragen, nicht gelöscht. */
    const sicht = Object.entries(K.eintraege).filter(([id]) => { const n = zettel.get(id); return n && !n.weg && !n.ok && drin(n, K.id); }), fehlt = sicht.filter(([id, k]) => !dort.has(k.e) || !dieser(dort.get(k.e), zettel.get(id), k)), alleWeg = fehlt.length > 2 && fehlt.length === sicht.length;
    for (const [id, k] of sicht) if (k.fehlt && dort.has(k.e)) { delete k.fehlt; merk = true; }
    /* Vielleicht nur weit weg verschoben: unter der Nummer nachsehen. */
    const fern = new Map(); if (fehlt.length && p.nachsehen) for (const t of (await p.nachsehen({ nummern: fehlt.map(([, k]) => k.e).slice(0, 200) }).catch(() => ({}))).termine || []) fern.set(String(t.nummer), { ...t, eintragId: String(t.nummer) });
    for (const [id, k] of fehlt) {
      const n = zettel.get(id), e = finden(n) || (fern.has(k.e) && kennungAus(fern.get(k.e)) === kennung(n) ? fern.get(k.e) : null); merk = true; if (e) { vergeben.add(k.e = e.eintragId); delete k.fehlt; dort.set(e.eintragId, e); continue; }
      if (alleWeg || k.h !== stand(n) || dort.has(k.e)) { delete K.eintraege[id]; continue; }
      k.fehlt ||= Date.now(); LAGE.bald = true; if (Date.now() - k.fehlt < GEDULD.ms) continue;
      n.weg = n.geaendert = Date.now(); delete K.eintraege[id]; neu = true;
    }
    const mein = Z.notizen.filter((n) => !n.geraet && n.tag && !n.weg && !n.ok && (bis(n) >= heute || K.eintraege[n.id])), bleibt = new Set(mein.map((n) => n.id));
    for (const n of mein) {
      let k = K.eintraege[n.id], e = k && dort.get(k.e); if (e && !dieser(e, n, k)) { delete K.eintraege[n.id]; k = e = undefined; merk = true; } const h = stand(n), r = JSON.stringify(erinnerungen(n, K));
      if (!k && (e = finden(n))) { vergeben.add(e.eintragId); k = K.eintraege[n.id] = { e: e.eintragId, h, d: standDort(e), w: wahlVon(n, K), r: kennungAus(e) ? JSON.stringify(erinnerungen({ ...n, zeit: zettelAus(e).zeit }, K)) : '', b: null }; delete n.ankunft; merk = true; if (!(k.r ? wieHier(n, e) : standDort(eintrag(n)) === k.d)) k.h = ''; }
      if (k?.fehlt) continue; if (!k && Date.now() - (n.ankunft || 0) < GEDULD.ankunft) continue;
      /* Außerhalb des gelesenen Zeitraums: vor dem Schreiben unter der Nummer nachsehen, was dort inzwischen steht. Gibt es den Eintrag nicht mehr, wird er nur neu angelegt, wenn der Zettel hier geändert ist. */
      if (k && !e && p.nachsehen && !k.e.includes('#') && (k.h !== h || await faellig(p, k, n, null, K))) {
        let t; try { t = (await p.nachsehen({ nummern: [k.e] })).termine?.[0]; } catch (f) { fehler.push(`„${erste(n.t)}“ ${grund(f)}.`); continue; }
        if (t) e = { ...t, eintragId: k.e, kalenderId: String(t.kalenderId), ende: t.ende ?? JSON.parse(k.d || '[]')[2] ?? t.beginn };
        if (!e || !dieser(e, n, k)) { if (k.h === h) continue; if (e) { delete K.eintraege[n.id]; k = e = undefined; merk = true; } }
      }
      if (e) {
        if (k.d === undefined) { k.d = standDort(e); k.r ||= ''; merk = true; } const d = standDort(e), hierNeu = k.h !== h, dortNeu = k.d !== d;
        if (dortNeu && (!hierNeu || wieHier(n, e))) { const offen = hierNeu ? textOffen(k, n, e) : null; gleichauf(k, n, e, !hierNeu, !hierNeu); if (offen !== null) { k.h = stand({ ...n, t: [n.t.split('\n')[0], offen].join('\n') }); LAGE.bald = true; } if (!hierNeu) neu = true; merk = true; if (await faellig(p, k, n, e, K).catch(() => true)) LAGE.bald = true; continue; }
        if (dortNeu) { streit.push({ n, e, k, was: `${n.id}${d}` }); continue; }
      }
      /* Der Zettel bleibt, wie er ist. Im Kalender bleibt stehen, was der Mensch dazugeschrieben hat: ist der Text des Zettels seit dem letzten Schreiben gleich (k.b), die ganze Beschreibung, sonst alles hinter der Kennung. */
      try {
        if (k && k.h === h && !await faellig(p, k, n, e, K)) { if (k.w === undefined) { k.w = wahlVon(n, K); merk = true; } continue; }
        const { text, ...w } = eintrag(n), s = kennung(n), eigen = e && kennungAus(e) === s, nurWahl = !!k?.h && !zeitNeu(k, n, e) && textVon(k.h) === text, gleich = eigen && (k.h === h || k.b === text || nurWahl);
        /* Geschrieben wird nur der Teil, der sich geändert hat; Titel und Zeit gehen immer zusammen. Muss die ganze Beschreibung neu, gehen die dort von Hand gestellten Erinnerungen wieder mit. */
        const da = k && !andereWahl(k, n, K) ? await vonHand(p, k, n, e, K) : null, hand = da && e.ganztags ? da.map((m) => Math.min(m + 540, 40320)) : da, zeitlich = !k || !e || zeitNeu(k, n, e), erinnern = !k?.r || andereWahl(k, n, K) || (k.r !== r && !hand && !(gleich && e.ganztags && !zeitlich));
        let teil = !gleich || !k.r ? null : zeitlich ? (erinnern ? 'beides' : 'zeit') : erinnern ? 'erinnerungen' : ''; if (teil === '') { k.h = h; k.w ??= wahlVon(n, K); merk = true; continue; }
        const ganz = teil === 'erinnerungen' && e.ganztags, min = ganz ? ganzMinuten(JSON.parse(r)) : null; if ((ganz && !min) || (teil === 'zeit' && hand && e.ganztags)) teil = 'beides';
        const a = await p.schreiben({ ...(teil ? { teil } : {}), kalenderId: e?.kalenderId || K.id, eintragId: k?.e || '', ...w, beschreibung: gleich ? e.beschreibung : `${text ? text + '\n\n' : ''}Aus dem Notizblock. Kennung ${s}${eigen ? dahinter(e) : ''}`, uid: uid(n), kennungen: [s], erinnerungen: hand || min || JSON.parse(r), ...(e ? altbestand(e) : {}) });
        K.eintraege[n.id] = { e: String(a.eintragId), h, d: teil === 'erinnerungen' ? standDort(e) : standDort(w), w: erinnern ? wahlVon(n, K) : k.w ?? wahlVon(n, K), r: !erinnern ? k.r : min ? JSON.stringify(min) : r, b: gleich && k.b === null ? null : text }; delete n.ankunft; vergeben.add(String(a.eintragId)); merk = true;
      } catch (f) { fehler.push(`„${erste(n.t)}“ ${grund(f)}.`); }
    }
    /* Hier gelöscht oder erledigt: der eigene Eintrag geht mit. Nur, wenn hinter der Nummer wirklich noch derselbe steht. */
    for (const [id, k] of Object.entries(K.eintraege)) if (!bleibt.has(id)) { const n = zettel.get(id) || { id }, e = dort.get(k.e); if ((!zettel.has(id) || n.weg || n.ok || !n.tag) && e && dieser(e, n, k)) try { await p.entfernen({ eintragId: k.e, kennungen: [kennung(n)], ...altbestand(e) }); if (hier.includes(e)) hier.splice(hier.indexOf(e), 1); } catch (f) { fehler.push(`„${e.titel}“ ${grund(f)}.`); continue; } delete K.eintraege[id]; merk = true; }
  }

  /* ---- Termine aus den Kalendern ---- */
  const eigen = new Set(Object.values(K.eintraege).map((k) => k.e)), eigene = Z.notizen.filter((n) => !n.geraet), ids = new Set(eigene.map(uid)), kennungen = new Set(eigene.map(kennung)), schon = new Set(eigene.filter((n) => !n.weg && n.tag).map(schluessel)), dort = new Map(); LAGE.zahl = {};
  for (const k of holen) for (const e of gelesen.get(k.id) || []) { if (eigen.has(e.eintragId) || ids.has(e.uid) || kennungen.has(kennungAus(e))) continue; LAGE.zahl[k.id] = (LAGE.zahl[k.id] || 0) + 1; const x = zettelAus(e), g = schluessel(x); if (schon.has(g)) continue; schon.add(g); dort.set(e.eintragId, { e, k, x, g }); }
  const fremde = Z.notizen.filter((n) => n.geraet), bekannt = new Map(fremde.map((n) => [n.geraet, n]));
  /* Hat ein Termin eine neue Nummer (Folge einer Serie, Konto neu eingerichtet), gehört er zum alten Zettel: Erledigtes und Ausgeblendetes kommt nicht wieder. */
  /* Hier geändert und im gelesenen Zeitraum nicht zu sehen: vielleicht liegt er nur weit weg. Erst unter der Nummer nachsehen; was es noch gibt, ist nicht gelöscht. */
  const anderswo = new Set(); for (const n of fremde) if (!n.weg && !n.ok && !dort.has(n.geraet) && geaendert(n)) {
    const d = await unterNummer(p, n).catch(() => undefined); if (d === undefined) { anderswo.add(n.geraet); continue; } if (!d) continue; const k = holen.find((x) => x.id === String(d.kalenderId)); if (!k || !d.ende || kennungen.has(kennungAus(d))) { anderswo.add(n.geraet); continue; }
    const e = { ...d, eintragId: n.geraet, kalenderId: k.id }, x = zettelAus(e); dort.set(n.geraet, { e, k, x, g: schluessel(x) });
  }
  const verwaist = new Map(fremde.filter((n) => !dort.has(n.geraet) && !anderswo.has(n.geraet)).flatMap((n) => [...(geaendert(n) ? [[`${n.kal} ${warDort(n)}`, n]] : []), [schluessel(n), n]]));
  for (const [id, { e, k, x, g }] of dort) {
    let n = bekannt.get(id); const kf = /^#[0-9a-f]{6}$/i.test(e.farbe || k.farbe || '') ? e.farbe || k.farbe : '';
    if (!n && (verwaist.has(g) || verwaist.has(`${k.id} ${g}`))) { n = verwaist.get(`${k.id} ${g}`) || verwaist.get(g); for (const [s, v] of verwaist) if (v === n) verwaist.delete(s); n.geraet = id; neu = true; }
    if (n?.fehlt) { delete n.fehlt; neu = true; }
    if (!n) { const y = { id: `geraet-${id}`, art: 'Termin', bilder: [], f: 'flieder', neu: Date.now(), geaendert: Date.now(), ...x, geraet: id, kal: k.id, kf }; y.dort = stand(y); Z.notizen.push(y); neu = true; continue; }
    if (n.kal !== k.id || n.kf !== kf) { n.kal = k.id; n.kf = kf; neu = true; } if (n.weg) continue;
    if (!n.dort) { Object.assign(n, x); n.dort = stand(n); neu = true; continue; }
    if (n.endeZeit === undefined) { const alt = stand(n) === n.dort; n.endeZeit = x.endeZeit; if (alt) n.dort = stand(n); neu = true; }
    const [h, f, alt] = [stand(n), stand({ ...n, ...x }), n.dort].map(ohneHaken), hierNeu = h !== alt, dortNeu = f !== alt; if (!hierNeu && !dortNeu) continue;
    if (h === f) { n.dort = stand(n); neu = true; continue; } if (hierNeu && dortNeu) { streit.push({ n, e, x, was: `${id}${f}` }); continue; }
    if (dortNeu || !k.schreibbar) { if (!dortNeu) fehler.push(`„${erste(n.t)}“ steht in einem Kalender, der nur zum Lesen ist.`); Object.assign(n, x, { geaendert: Date.now() }); n.dort = stand(n); neu = true; continue; }
    /* Gemerkt wird, was geschrieben wurde: ändert jemand den Zettel währenddessen, geht das mit dem nächsten Lauf hinaus. */
    try { const jetzt = stand(n), { text, ...w } = eintrag(n), mitText = text !== x.t.split('\n').slice(1).join('\n'); await stehtNoch(p, e, mitText); await p.schreiben({ kalenderId: k.id, eintragId: id, ...w, ...(mitText ? { fremdtext: text } : {}) }); n.dort = jetzt; neu = true; } catch (f) { fehler.push(`„${erste(n.t)}“ ${grund(f)}.`); }
  }
  /* Dort weg, oder der Kalender ist abgewählt: hier auch weg. Was hier ausgeblendet oder erledigt ist, bleibt gemerkt; ein Kalender, der sich nicht lesen ließ, behält seine Termine.
   * Was hier geändert ist und dort fehlt, geht nicht still verloren: erst warten, dann fragen. */
  const an = new Set(holen.map((k) => k.id)), vorher = Z.notizen.length; Z.notizen = Z.notizen.filter((n) => { if (!n.geraet || dort.has(n.geraet)) return true; const kal = n.kal || K.id; const wartet = !n.weg && !n.ok && geaendert(n); if (wartet && anderswo.has(n.geraet)) return !kalender.some((k) => k.id === kal) || an.has(kal);
    if (wartet && (gelesen.has(kal) || !an.has(kal))) { if (!n.fehlt) { n.fehlt = Date.now(); neu = true; } if (Date.now() - n.fehlt < GEDULD.ms) LAGE.bald = true; else streit.push({ n, fort: true, was: `${n.geraet} fort ${stand(n)}` }); return true; }
    if (!an.has(kal)) return false; return !gelesen.has(kal) || (n.weg ? drin(n, kal) : !drin(n, kal)); }); if (Z.notizen.length !== vorher) neu = true;
  LAGE.zuletzt = Date.now(); LAGE.fehler = fehler[0] || ''; if (merk) await merke('wahl'); if (neu) await merke('notizen'); return { neu, streit };
}
/** Dort geändert: danach gilt der Eintrag als gleich und wird nicht zurückgeschrieben. Sonst wäre weg, was der Mensch dort ergänzt oder auf „ganztägig“ gestellt hat.
 *  w und r bleiben, wie zuletzt geschrieben: was an Erinnerungen noch hinaus muss, sagt faellig(). b = null heißt: offen, ob dort auch der Text von hier steht. */
function gleichauf(k, n, e, nehmen, textGleich) {
  if (nehmen) uebernehmen(n, e); k.h = stand(n); k.d = standDort(e); k.b = textGleich && k.b !== null ? n.t.split('\n').slice(1).join('\n') : null;
}
/** Dort geändert: Tag, Zeit und erste Zeile kommen herüber, der übrige Text des Zettels bleibt. */
function uebernehmen(n, e) {
  const { t, ...x } = zettelAus(e), [kopf, ...rest] = n.t.split('\n'), halb = eintrag({ ...n, ...x, endeZeit: '' }); if (kopf.trim().slice(0, 300) !== erste(e.titel)) n.t = [erste(t), ...rest].join('\n'); if (!n.zeit && x.zeit === TAG_UHR) x.zeit = '';
  if (halb.ende === e.ende) x.endeZeit = ''; if (n.tag !== x.tag || n.zeit !== x.zeit) delete n.gemeldet; Object.assign(n, x, { geaendert: Date.now() });
}
/** Hier geändert, im Kalender gelöscht. Behalten heißt: ab jetzt ein eigener Zettel, der wie jeder andere eingetragen wird. */
async function fortFragen(n) {
  const nr = n.geraet, offen = () => Z.notizen.includes(n) && n.geraet === nr && !!n.fehlt; if (!offen()) return false;
  const wahl = await new Promise((g) => { antwort = g; fenster('Im Kalender gelöscht', `<p>Diesen Termin hast du hier geändert, im Kalender gibt es ihn nicht mehr: ${esc(erste(n.t))}, ${esc(wann(n))}</p><div class="reihe streit"><button type="button" class="knopf hell" data-a="kalstreit" data-k="hier">Behalten</button><button type="button" class="knopf hell" data-a="kalstreit" data-k="dort">Auch hier löschen</button></div>`, { zu: () => { const f = antwort; antwort = null; f?.(''); } }); });
  if (!wahl) return false; const da = await unterNummer(P(), n).catch(() => undefined); if (da === undefined) { toast('Der Kalender antwortet gerade nicht. Die App fragt später noch einmal.'); return false; } if (da || !offen()) { toast('Der Termin ist inzwischen wieder im Kalender.'); return true; } if (wahl === 'dort') { Z.notizen = Z.notizen.filter((x) => x !== n); return true; }
  n.id = neueId(); n.geaendert = Date.now(); for (const f of ['geraet', 'kal', 'kf', 'dort', 'fehlt']) delete n[f]; return true;
}
/** Hier und dort geändert: fragen, je Unterschied einmal. */
let antwort = null; TUN.kalstreit = (e) => { const f = antwort; antwort = null; zu(); f?.(e.dataset.k); };
async function klaeren(l) {
  let anders = false; for (const { n, e, k, x, was, fort } of l) {
    if (gefragt.has(was) || fensterOffen()) continue; gefragt.add(was); if (fort) { if (await fortFragen(n)) anders = true; continue; } const dort = x || zettelAus(e), zeile = (o) => `${esc(erste(o.t))}, ${esc(wann(o))}`;
    const wahl = await new Promise((g) => { antwort = g; fenster('Hier und im Kalender geändert', `<p>Welche Fassung bleibt?</p><div class="reihe streit"><button type="button" class="knopf hell" data-a="kalstreit" data-k="hier">Meine: ${zeile(n)}</button><button type="button" class="knopf hell" data-a="kalstreit" data-k="dort">Aus dem Kalender: ${zeile(dort)}</button></div>`, { zu: () => { const f = antwort; antwort = null; f?.(''); } }); });
    if (!wahl) continue; anders = true;
    if (k) { if (wahl === 'dort') gleichauf(k, n, e, true, false); else { k.d = standDort(e); k.h = ''; } } else { n.dort = stand({ ...n, ...x }); if (wahl === 'dort') Object.assign(n, x, { geaendert: Date.now() }); }
  }
  if (anders) { await merke('wahl'); await merke('notizen'); await abgleichen(); buehne.zeig(); }
}

/* ---------- Einstellen (app/kalender-leisten.mjs) ---------- */
async function liste(p = P()) { return (LAGE.kalender = (await p.kalender({ alle: true })).kalender.map((k) => ({ ...k, id: String(k.id), schreibbar: k.schreibbar !== false }))); }
export async function jetzt(wort) { gefragt.clear(); toast('Der Kalender wird abgeglichen …'); await laeuft; await abgleichen(); buehne.zeig(); toast(LAGE.fehler || wort || 'Der Kalender ist auf demselben Stand.'); }
/** Fragt nach der Erlaubnis und liest, welche Kalender es gibt. */
export async function erlauben() { const p = P(); if (!(await p.erlauben()).erlaubt) { toast('Ohne die Erlaubnis kommt der Notizblock nicht an den Kalender.'); return false; } await liste(p); return true; }
/** Nimmt die Einträge des Notizblocks aus dem verbundenen Kalender. Vorher wird abgeglichen: dann stimmen die Nummern. */
async function eigeneEntfernen(K) { await abgleichen(); const dort = new Map((LAGE.gelesen || []).map((e) => [e.eintragId, e])), zettel = new Map(Z.notizen.map((n) => [n.id, n])); for (const [id, k] of Object.entries(K.eintraege || {})) { const e = dort.get(k.e), n = zettel.get(id) || { id }; if (e && !k.fehlt && dieser(e, n, k)) await P().entfernen({ eintragId: k.e, kennungen: [kennung(n)], ...altbestand(e) }).catch((f) => console.warn('Kalender', f)); } }
export async function waehlen(id) { await laeuft; const k = LAGE.kalender.find((x) => x.id === id), alt = Z.wahl.geraetekal; if (!k || alt?.id === id) return; if (alt) await eigeneEntfernen(alt); /* sie ziehen um */ Z.wahl.geraetekal = { ...(alt || {}), id, name: k.name, lesen: true, eintraege: {} }; await merke('wahl'); await jetzt(`Verbunden mit „${k.name}“.`); }
/** Ist noch eine Änderung nicht im Kalender angekommen, ginge sie verloren: erst fragen. → true = weiter */
async function trotzdem(wo, was) {
  const l = Z.notizen.filter((n) => n.geraet && !n.weg && !n.ok && geaendert(n) && wo(n)); if (!l.length) return true;
  return frage(was, `${l.slice(0, 3).map((n) => `„${erste(n.t)}“`).join(', ')}${l.length > 3 ? ' und weitere' : ''}: Deine Änderung steht noch nicht im Kalender. Sie geht verloren, wenn du weitermachst.`, 'Trotzdem');
}
/** Abwählen nimmt die Termine hier weg; was noch nicht im Kalender steht, geht vorher hinaus. */
export async function holenVon(id) { await abgleichen(); const K = Z.wahl.geraetekal; if (!await trotzdem((n) => n.kal === id && K.lesen !== false && !(K.nicht || []).includes(id), 'Kalender abwählen')) return; const n = new Set(K.lesen === false ? LAGE.kalender.map((k) => k.id) : K.nicht || []); if (!n.delete(id)) n.add(id); K.lesen = true; K.nicht = [...n]; await merke('wahl'); await jetzt(); }
export async function erinnern(w) { await laeuft; const K = Z.wahl.geraetekal, l = new Set(K.erinnern || VORGABE); if (!l.delete(w)) l.add(w); K.erinnern = ordnen([...l]).slice(0, 5); await merke('wahl'); buehne.zeig(); await jetzt('Erinnerungen übernommen.'); }
export async function trennen() {
  if (!await trotzdem(() => true, 'Kalender trennen')) return;
  const K = Z.wahl.geraetekal, n = Object.keys(K.eintraege || {}).length; if (n && await frage('Kalender trennen', `Auch die ${n} ${n === 1 ? 'Eintrag' : 'Einträge'} des Notizblocks aus dem Kalender löschen? Deine eigenen Termine bleiben immer stehen.`, 'Auch löschen', 'Stehen lassen')) await eigeneEntfernen(K);
  await laeuft; delete Z.wahl.geraetekal; Z.notizen = Z.notizen.filter((x) => !x.geraet); Object.assign(LAGE, { zuletzt: 0, fehler: '', zahl: {}, gelesen: null }); await merke('wahl'); await merke('notizen'); buehne.zeig(); toast('Kalender getrennt.');
}
/** Einträge des Notizblocks, die im Kalender zu viel sind (zwei Geräte am selben Konto): derselbe Zettel steht dort schon mit einem anderen Eintrag, oder er ist hier nicht mehr offen. Nur an der Kennung erkannt. */
export async function doppelte() {
  await jetzt(); const K = Z.wahl.geraetekal, nach = new Map(Z.notizen.filter((n) => !n.geraet).map((n) => [kennung(n), n])), eigen = new Set(Object.values(K.eintraege).map((k) => k.e)), l = (LAGE.gelesen || []).filter((e) => { const n = nach.get(kennungAus(e)); return n && !eigen.has(e.eintragId) && (K.eintraege[n.id] || n.weg || n.ok); });
  if (!l.length) return toast('Keine doppelten Einträge des Notizblocks im Kalender gefunden.');
  if (!await frage('Doppelte Einträge', `${l.length === 1 ? 'Diesen doppelten Eintrag' : `Diese ${l.length} doppelten Einträge`} aus dem Kalender entfernen? ${l.slice(0, 8).map((e) => erste(e.titel)).join(' · ')}. Deine eigenen Termine und die Zettel hier bleiben.`, 'Entfernen')) return;
  let n = 0; for (const e of l) if ((await P().entfernen({ eintragId: e.eintragId, kennungen: [kennungAus(e)] }).catch(() => ({}))).entfernt !== false) n++; await abgleichen(); buehne.zeig(); toast(`${n} ${n === 1 ? 'doppelter Eintrag' : 'doppelte Einträge'} entfernt.`);
}

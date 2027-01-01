// Aus der Familienakte, lib/familientermine.ts, ohne Typen. Erzeugt von tools/familie-holen.mjs, nicht von Hand ändern.
/**
 * Familientermine (Klaus 01.01.2027: „dass meine Familie auch sieht, welchen Termin ich gerade abgemacht habe und den sozusagen bestätigt“, „bau es mit dem Haken Familie“).
 * Reine Rechnung ohne Netz, Speicher und Uhr. Gilt unverändert für Familienakte, Private Akte und Notizblock; Bauplan: docs/FAMILIENTERMINE.md.
 *
 *  - Jedes Gerät schreibt nur seinen eigenen Zettel. Zusammen ergeben alle Zettel, was gilt: je Termin die höchste Nummer `n`, je Antwort die höchste Nummer `m`. Uhren entscheiden nie.
 *  - Eine Person ist eine gewürfelte Kennung (`pid`), auf allen ihren Geräten gleich; der Name ist nur Anzeige. Zwei Menschen dürfen gleich heißen, umbenennen verliert nichts (Fund Notizblock-Bausitzung).
 *  - Einen Termin ändert nur die Person, von der er ist; eine Antwort gibt nur, wer sie gibt. Was ein Zettel über andere behauptet, zählt nicht.
 *  - Fehlt etwas, ist es nicht gelöscht: Zettel verfallen auf dem Server nach sieben Tagen, hier bleibt der letzte bekannte stehen. Nur `weg` nimmt einen Termin weg.
 *  - Hinaus geht nur, was in FELDER steht. Nie Notizen, Orte, Dokumente, Verknüpfungen.
 * ⛔ FORMAT und die Bedeutung der Felder nie ändern, Neues nur als neue Nummer: ältere Apps lesen mit.
 */
export const FORMAT = "familientermine-1";
                                                                                                       
                                                                             
                                                                                              
/** `z` zählt jedes Schreiben dieses Geräts: daran ist der neuere Zettel zu erkennen. */
                                                                                                                                                                                                                   
/** Bleibt auf dem Gerät (nie in die Sicherung: zwei Geräte mit derselben Kennung schrieben denselben Zettel): der eigene Zettel und der letzte bekannte von jedem anderen. */
                                                                   
/** Steht AM TERMIN und reist mit ihm auf die eigenen Geräte: auf welcher Fassung der Gruppe beruht, was hier steht. Daran erkennt ein Gerät mit altem Stand, dass es nichts Neues weiß (Fund Notizblock-Bausitzung). */
                                                                   
                                                                                                                                                                                                                                                                                                                                                                                                                  
                                                                                                                                                                                                                                                        

const TITEL = 200, SATZ = 200, VIELE = 1000, TAGE_ALT = 30;
const TAG = { test: (s        ) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s }, ZEIT = /^(?:[01]\d|2[0-3]):[0-5]\d$/, KENNUNG = { test: (s        ) => /^[A-Za-z0-9._:@=-]{4,120}$/.test(s) && !(s in {}) } /* nie „__proto__“ oder „constructor“ */, PID = /^[0-9a-f]{32}$/;
const zahl = (x         )              => typeof x === "number" && Number.isSafeInteger(x) && x > 0;
const kurz = (x         , n        ) => (typeof x === "string" ? [...x.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, " ").replace(/\s+/g, " ").trim()].slice(0, n).join("") : "");

/** Nur die Felder, die hinausgehen dürfen, in fester Reihenfolge. null = kein brauchbarer Termin. */
export function inhaltVon(x         )                {
  const q = (x && typeof x === "object" ? x : {})                           , titel = kurz(q.titel, TITEL), tag = typeof q.tag === "string" && TAG.test(q.tag) ? q.tag : ""; if (!titel || !tag) return null;
  const zeit = typeof q.zeit === "string" && ZEIT.test(q.zeit) ? q.zeit : "", bisTag = typeof q.bisTag === "string" && TAG.test(q.bisTag) && q.bisTag > tag ? q.bisTag : "", endeZeit = zeit && typeof q.endeZeit === "string" && ZEIT.test(q.endeZeit) ? q.endeZeit : "";
  return { titel, tag, ...(zeit ? { zeit } : {}), ...(bisTag ? { bisTag } : {}), ...(endeZeit ? { endeZeit } : {}) };
}
const druck = (t        ) => JSON.stringify([t.titel, t.tag, t.zeit || "", t.bisTag || "", t.endeZeit || ""]);
/** Kurzer Abdruck des Inhalts für die Marke (53 Bit, kein Geheimnis). */
function abdruck(i        ) { let a = 0xdeadbeef, b = 0x41c6ce57; for (const c of druck(i)) { const k = c.codePointAt(0) ; a = Math.imul(a ^ k, 2654435761); b = Math.imul(b ^ k, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
const schluessel = (uid        , person        ) => `${uid}|${person}`;

/** Liest einen Zettel, wie er vom Server kam. Alles Unbekannte fällt weg; ein Zettel einer neueren Art oder mit fremder Kennung ergibt null. */
export function zettelLesen(x         , geraet        )                {
  const q = (x && typeof x === "object" ? x : {})                           , pid = typeof q.pid === "string" && PID.test(q.pid) ? q.pid : "", name = kurz(q.name, 60); if (q.v !== 1 || q.geraet !== geraet || !pid || !name || !zahl(q.z)) return null;
  const z         = { v: 1, geraet, pid, name, app: kurz(q.app, 30), z: q.z, termine: {}, antworten: {} };
  for (const [uid, t] of Object.entries((q.termine && typeof q.termine === "object" ? q.termine : {})                           ).slice(0, VIELE)) {
    const r = (t && typeof t === "object" ? t : {})                           ; if (!KENNUNG.test(uid) || !zahl(r.n) || r.von !== pid) continue;   // nur eigene Termine
    const i = inhaltVon(r); if (i) z.termine[uid] = { ...i, n: r.n, von: pid, ...(r.weg === 1 ? { weg: 1          } : {}) };
  }
  for (const [k, a] of Object.entries((q.antworten && typeof q.antworten === "object" ? q.antworten : {})                           ).slice(0, VIELE)) {
    const r = (a && typeof a === "object" ? a : {})                           ; if (!KENNUNG.test(k) || !zahl(r.zu) || !zahl(r.m) || (r.wort !== "passt" && r.wort !== "passt-nicht")) continue;
    const satz = kurz(r.satz, SATZ); z.antworten[k] = { zu: r.zu, m: r.m, wort: r.wort, ...(satz ? { satz } : {}) };
  }
  return z;
}

export const buchNeu = (geraet        , pid        , name        , app        )       => ({ ich: { v: 1, geraet, pid, name: kurz(name, 60) || "jemand", app, z: 1, termine: {}, antworten: {} }, andere: {} });

/** Höhere Nummer gilt. Gleichstand (zwei eigene Geräte zugleich): „weg“ geht vor, damit nichts sichtbar bleibt, was jemand zurücknahm; sonst der kleinere Inhalt, auf jedem Gerät derselbe. */
const terminVor = (a        , b        ) => (a.n !== b.n ? a.n > b.n : !!a.weg !== !!b.weg ? !!a.weg : druck(a) < druck(b));
const antwortVor = (a         , b         ) => (a.m !== b.m ? a.m > b.m : JSON.stringify([a.zu, a.wort, a.satz || ""]) < JSON.stringify([b.zu, b.wort, b.satz || ""]));

/** Was in der Gruppe gilt, auch Zurückgenommenes (`weg`). */
function gilt(buch      )                                                                                                     {
  const termine = new Map                (), antworten = new Map                                                  ();
  for (const z of [buch.ich, ...Object.values(buch.andere)]) {
    for (const [uid, t] of Object.entries(z.termine)) { const da = termine.get(uid); if (!da || (da.von === t.von ? terminVor(t, da) : t.von < da.von)) termine.set(uid, t); }
    for (const [uid, a] of Object.entries(z.antworten)) { const k = schluessel(uid, z.pid), da = antworten.get(k); if (!da || antwortVor(a, da.a)) antworten.set(k, { pid: z.pid, uid, a }); }
  }
  return { termine, antworten };
}

/** Zettel der anderen dazunehmen. Ein älterer oder fehlender ändert nichts. Der eigene vom Server zählt mit: nach einer zurückgeholten Sicherung steht dort mehr als hier. */
export function dazunehmen(buch      , zettel          )       {
  const andere = { ...buch.andere }; let ich = buch.ich;
  for (const z of zettel) {
    if (z.geraet !== ich.geraet) { if (!andere[z.geraet] || z.z > andere[z.geraet].z) andere[z.geraet] = z; continue; }
    if (z.pid !== ich.pid) { if (z.z >= ich.z) ich = { ...ich, z: z.z + 1 }; continue; }   // hier sagte jemand „ich bin doch Bert“: der alte Zettel wird überschrieben
    if (z.z < ich.z) continue;
    const termine = { ...ich.termine }, antworten = { ...ich.antworten };
    for (const [uid, t] of Object.entries(z.termine)) if (!termine[uid] || terminVor(t, termine[uid])) termine[uid] = t;
    for (const [uid, a] of Object.entries(z.antworten)) if (!antworten[uid] || antwortVor(a, antworten[uid])) antworten[uid] = a;
    ich = { ...ich, z: z.z, termine, antworten };
  }
  return { ...buch, ich, andere };
}

const gleich = (a         , b         ) => JSON.stringify(a) === JSON.stringify(b);
const geschrieben = (buch      , termine                   , antworten                     )       => (gleich(termine, buch.ich.termine) && gleich(antworten, buch.ich.antworten) ? buch : { ...buch, ich: { ...buch.ich, z: buch.ich.z + 1, termine, antworten } });

                    
                                                                                                                          
                                                                                                 
                                                                                                                                                                                
                                          
                                                                 
  
/**
 * Die eigenen Termine dieses Geräts auf den Zettel. `eigene`: alle, die es hier gibt, mit und ohne Haken. Zurück kommen die Marken, die jetzt an die Termine gehören (im selben Schreiben wie die Änderung),
 * und `haengt`: hier steht der Haken, auf einem anderen eigenen Gerät wurde er zurückgenommen. Die App fragt dann, statt etwas zu zeigen, was jemand versteckt hat.
 * Was das Gerät nicht kennt, rührt es nicht an. Neu ist nur, was anders ist als seine eigene Marke; sonst setzte ein Gerät mit altem Stand die Gruppe zurück.
 */
export function eigeneSetzen(buch      , eigene                              , lage      )                                                               {
  const ich = buch.ich.pid, { termine: g, antworten: aw } = gilt(buch), termine = { ...buch.ich.termine }, marken = new Map               (), haengt           = [], alt = grenze(lage.heute), zu = new Map                ();
  for (const { uid, a } of aw.values()) zu.set(uid, Math.max(zu.get(uid) || 0, a.zu));
  for (const [uid, e] of eigene) {
    const steht = g.get(uid); if (!e.fach || !lage.fach || e.fach !== lage.fach) { /* gilt einer anderen Gruppe: hier nie hinaus; stand er hier, zeigte ihn jemand ausdrücklich der anderen, und hier verschwindet er */ if (e.fach && lage.fach && lage.frisch && steht && steht.von === ich && !steht.weg) termine[uid] = { ...steht, n: Math.max(steht.n, zu.get(uid) || 0) + 1, weg: 1 }; continue; }
    const i = inhaltVon(e.inhalt), m = e.marke || null, tipp = !!lage.getippt?.has(uid); if (!KENNUNG.test(uid) || (steht && steht.von !== ich) || (m && m.von !== ich && !tipp)) continue;   // der Termin eines anderen, auch wenn beide dieselbe Akte führen
    if (!i) { if (steht && !steht.weg) termine[uid] = { ...steht, n: steht.n + 1, weg: 1 }; continue; }
    /* Nummer über allem, was je zu diesem Termin gesagt wurde: sonst gälte eine uralte Antwort für eine neue Fassung */
    const f = abdruck(i), eigenN = m?.von === ich ? m.n : 0, naechste = Math.max(steht?.n || 0, eigenN, zu.get(uid) || 0) + 1, marke = (x        ) => { const neu        = { von: ich, n: x.n, f: abdruck(x), ...(x.weg ? { weg: 1          } : {}) }; if (!gleich(neu, m)) marken.set(uid, neu); };
    const raus = () => { termine[uid] = { ...i, n: naechste, von: ich }; marke(termine[uid]); }, weg = () => { termine[uid] = { ...(steht || { ...i, von: ich, n: 0 }), n: naechste, weg: 1 }; marke(termine[uid]); };
    if (e.frei) {
      if ((i.bisTag || i.tag) < alt) { if (!steht) continue; }
      if (steht && !steht.weg && druck(steht) === druck(i)) { termine[uid] = steht; marke(steht); continue; }
      if (tipp) { raus(); continue; }
      if (steht?.weg) { if (m?.weg && m.n >= steht.n) raus(); else { termine[uid] = steht; haengt.push(uid); } continue; }   // zurückgenommen, und hier weiß man das noch nicht
      if (!steht) { raus(); continue; }
      if (lage.frisch || (m && (m.f !== f || m.weg))) raus(); else termine[uid] = steht;   // unverändert oder ohne Marke: der Zettel gilt, bis die eigenen Geräte abgeglichen sind
    } else if (steht?.weg) { termine[uid] = steht; if (m) marke(steht); }
    else if (steht && (tipp || lage.frisch || (m && !m.weg))) weg();
  }
  for (const uid of lage.geloescht || []) { const steht = g.get(uid); if (steht && steht.von === ich && !eigene.has(uid)) termine[uid] = steht.weg ? steht : { ...steht, n: steht.n + 1, weg: 1 }; }
  for (const [uid, t] of Object.entries(termine)) if ((t.bisTag || t.tag) < alt) delete termine[uid];
  const antworten = Object.fromEntries(Object.entries(buch.ich.antworten).filter(([uid]) => { const t = g.get(uid); return !t || (t.bisTag || t.tag) >= alt; }));
  return { buch: geschrieben(buch, termine, antworten), marken, haengt };
}
/** „Ich bin doch jemand anderes“: der Zettel dieses Geräts fängt neu an, nichts bleibt unter der falschen Person stehen. Danach `eigeneSetzen` mit allen angehakten als `getippt`. */
export const personWechseln = (buch      , pid        , name        )       => (pid === buch.ich.pid ? { ...buch, ich: { ...buch.ich, name: kurz(name, 60) || buch.ich.name, z: buch.ich.z + 1 } } : { ...buch, ich: { ...buch.ich, pid, name: kurz(name, 60) || "jemand", z: buch.ich.z + 1, termine: {}, antworten: {} } });
/** Tag, vor dem nichts mehr mitreist. Nur Kalenderrechnung, kein Entscheid zwischen zwei Fassungen. */
function grenze(heute        ) { const [j, m, t] = heute.split("-").map(Number); return new Date(Date.UTC(j, m - 1, t - TAGE_ALT)).toISOString().slice(0, 10); }

/** Auf den Termin eines anderen antworten; `wort` leer = Antwort zurücknehmen geht nicht, man ändert sie. */
export function antwortGeben(buch      , uid        , wort                 , satz = "")       {
  const { termine, antworten } = gilt(buch), t = termine.get(uid); if (!t || t.weg || t.von === buch.ich.pid) return buch;
  const bisher = antworten.get(schluessel(uid, buch.ich.pid))?.a, s = kurz(satz, SATZ); if (bisher && bisher.zu === t.n && bisher.wort === wort && (bisher.satz || "") === s) return buch;
  return geschrieben(buch, buch.ich.termine, { ...buch.ich.antworten, [uid]: { zu: t.n, m: (bisher?.m || 0) + 1, wort, ...(s ? { satz: s } : {}) } });
}

/** Alle Termine der Gruppe, die gerade gelten, mit den Antworten. Vergangene fallen nach dreißig Tagen heraus. `hier`: Kennungen der eigenen Einträge; führen zwei Menschen dieselbe Akte, stünde derselbe Termin sonst zweimal da. */
export function familientermine(buch      , heute        , hier                      = new Set())                   {
  const { termine, antworten } = gilt(buch), nennen = namen(buch), alt = grenze(heute), l                   = [];
  for (const [uid, termin] of termine) { if (termin.weg || (termin.von !== buch.ich.pid && hier.has(uid)) || (termin.bisTag || termin.tag) < alt) continue; l.push({ uid, termin, von: nennen(termin.von), meiner: termin.von === buch.ich.pid, antworten: {} }); }
  const je = new Map(l.map((x) => [x.uid, x])); for (const { pid, uid, a } of antworten.values()) { const x = je.get(uid); if (x && pid !== x.termin.von) x.antworten[pid] = { ...a, name: nennen(pid), gilt: a.zu === x.termin.n }; }
  return l.sort((a, b) => (a.termin.tag + (a.termin.zeit || "")).localeCompare(b.termin.tag + (b.termin.zeit || "")) || a.uid.localeCompare(b.uid));
}
/** Der Name zu einer Person: der eigene von hier, sonst der vom Zettel, der am häufigsten geschrieben wurde. */
function namen(buch      ) { const m = new Map                (); for (const z of Object.values(buch.andere)) { const da = m.get(z.pid); if (!da || z.z > da.z || (z.z === da.z && z.geraet < da.geraet)) m.set(z.pid, z); } m.set(buch.ich.pid, buch.ich); return (pid        ) => m.get(pid)?.name || "jemand"; }
/** Wer mitliest, ohne einen selbst: am Haken steht „Familie (Anna, Bert)“. Beim ersten Mal stehen dieselben Namen unter „Wer bist du?“. */
export const gruppe = (buch      )                                       => { const nennen = namen(buch); return [...new Set(Object.values(buch.andere).map((z) => z.pid))].filter((p) => p !== buch.ich.pid).map((pid) => ({ pid, name: nennen(pid) })).sort((a, b) => a.name.localeCompare(b.name) || (a.pid < b.pid ? -1 : 1)); };

/** Zwei Gruppen zugleich begonnen (ohne Netz, auf zwei Geräten): es gilt die mit dem kleineren Fach, auf jedem Gerät dieselbe. Umziehen heißt nur: den eigenen Zettel dort hinlegen und im alten Fach den Weg zur geltenden hinterlassen, für alle, die per QR-Code nur die alte kennen. */
export const geltendeGruppe =                             (a          , b          )           => (!a || !b ? a || b : b.fach < a.fach ? b : a);

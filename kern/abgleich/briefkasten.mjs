// Küchen-Kern · Abgleich: der Briefkasten auf dem eigenen Server (Repo Datei-Post, briefkasten.mjs). Netz und Verschlüsselung; was darin steht, weiß dieser Teil nicht.
// Dieselbe Bauart wie in der Privaten Akte (src/abgleich.ts, 0.9.75); eigenes Format, eigene Schlüssel: keine App kann in das Fach der anderen sehen.
//  - Der Server sieht nur Verschlüsseltes, Größen, Zeiten und Adressen. Der lange Schlüssel entsteht auf dem ersten Gerät und verlässt es nur verschlüsselt an das nächste.
//  - Verbinden: vier Ziffern führen die Geräte zusammen, eine Prüfzahl auf beiden zeigt, dass niemand dazwischen sitzt. Zwei Aufrufe: erst die Festlegung des ersten Geräts holen, dann den
//    eigenen Schlüssel schicken – in einem Aufruf könnte ein böser Server sich eine passende Prüfzahl ausrechnen.
//  - Geschrieben wird ein Teil nur auf den Stand, den man gelesen hat (409 = neu lesen, mischen). Nur 410 heißt „beendet“; 403, 404 und 500 trennen nie.
/** Vorgabe; jede App und jedes Fach kann einen anderen Server nennen (`netz(server)`). */
export const SERVER = 'https://dateien.family-projekt.de';
/** Statt eines Servers: der Briefkasten auf demselben Handy (Klaus 30.12.2026: „innerhalb des Handys“). `handy:<App>` nennt die App, in der er liegt; dorthin kommt man nur über Android (paket/android/HandyFach.java.vorlage),
 *  nie über das Netz. Die App reicht den Weg herein: ruf(adresse, { art, pfad, token, fach, stand, bytes }) → { status, stand, bytes } (Bytes als Base64). */
const HANDY = /^handy:[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/;
let handyRuf = null;
export const handySetzen = (ruf) => { handyRuf = ruf; };
export const istHandy = (server) => HANDY.test(String(server || ''));
let FORMAT = 'kueche-abgleich-1';
/** Kennwort des Formats: gehört zu jedem abgeleiteten Schlüssel. Eine App setzt es einmal beim Laden; danach nie ändern, sonst findet kein verbundenes Gerät sein Fach mehr. */
export const formatSetzen = (f) => { FORMAT = String(f); };
const enc = new TextEncoder(), dec = new TextDecoder();

export const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export const unhex = (s) => Uint8Array.from(s.match(/../g) || [], (h) => parseInt(h, 16));
const b64 = (b) => { let s = ''; const u = new Uint8Array(b); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const zufall = (n) => crypto.getRandomValues(new Uint8Array(n));
export const sha = async (t) => hex(await crypto.subtle.digest('SHA-256', enc.encode(t)));
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
/** Ein Fehler mit Kennwort (`art`); den Satz dazu sagt die App in ihrer Sprache. */
export class AbgleichFehler extends Error { constructor(art, mehr = '') { super(mehr || art); this.art = art; } }
const nein = (art) => { throw new AbgleichFehler(art); };

// ---------- Schlüssel ----------
const hkdf = async (geheim, wozu, bytes = 32, format = FORMAT) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode(format), info: enc.encode(wozu) }, await crypto.subtle.importKey('raw', geheim, 'HKDF', false, ['deriveBits']), bytes * 8));
/** Alles, was aus dem langen Schlüssel folgt: Name des Fachs, Ausweis für den Server, Schlüssel für Inhalt und Namen. `format`: das Kennwort (Vorgabe: das der App; gemeinsame Bücher haben ein festes, regal.mjs). */
export async function bund(geheim, format = FORMAT) {
  const hk = (wozu, bytes) => hkdf(geheim, wozu, bytes, format); return { format, fach: hex(await hk('fach', 16)), token: hex(await hk('token')), inhalt: await crypto.subtle.importKey('raw', await hk('inhalt'), 'AES-GCM', false, ['encrypt', 'decrypt']), namen: await crypto.subtle.importKey('raw', await hk('namen'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']) };
}
/** Ein Bereich in einem fremden Fach mit eigenem Schlüssel (ein Buch im gemeinsamen Regal): gleiches Fach, gleicher Ausweis, aber eigene Namen und eigener Inhalt. */
export async function unterBund(geheim, wozu, format = FORMAT) { const oben = await bund(geheim, format), b = await bund(await hkdf(geheim, wozu, 32, format), format); return { ...b, fach: oben.fach, token: oben.token }; }
/** Auf dem Gerät liegt der lange Schlüssel hinter einem zweiten, den der Browser nie herausgibt. */
export async function einschliessen(geheim) { const riegel = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']), iv = zufall(12); return { riegel, schluessel: { iv, ct: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, riegel, geheim) } }; }
export const aufschliessen = async (a) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.schluessel.iv }, a.riegel, a.schluessel.ct));
export const teilName = async (b, teil) => hex(await crypto.subtle.sign('HMAC', b.namen, enc.encode(teil))).slice(0, 32);
const strom = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
async function zu(b, name, roh) { const iv = zufall(12), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(`${b.format || FORMAT}|${b.fach}|${name}`) }, b.inhalt, roh), aus = new Uint8Array(12 + ct.byteLength); aus.set(iv); aus.set(new Uint8Array(ct), 12); return aus; }
const auf = async (b, name, roh) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: roh.slice(0, 12), additionalData: enc.encode(`${b.format || FORMAT}|${b.fach}|${name}`) }, b.inhalt, roh.slice(12)));
export const verpacken = async (b, name, text) => zu(b, name, await strom(enc.encode(text), new CompressionStream('gzip')));
export const auspacken = async (b, name, roh) => dec.decode(await strom(await auf(b, name, roh), new DecompressionStream('gzip')));
/** Ein Bild (data:-Adresse) reist als Bytes, nicht als Text: ein Drittel kleiner. */
export async function bildVerpacken(b, name, daten) { const i = daten.indexOf(';base64,'), kopf = enc.encode(daten.slice(5, i) + '\n'), roh = unb64(daten.slice(i + 8)), alles = new Uint8Array(kopf.length + roh.length); alles.set(kopf); alles.set(roh, kopf.length); return zu(b, name, alles); }
export async function bildAuspacken(b, name, roh) { const a = await auf(b, name, roh), i = a.indexOf(10); return `data:${dec.decode(a.slice(0, i))};base64,${b64(a.slice(i + 1))}`; }

// ---------- Netz ----------
/** `bereich`: wofür das Fach ist; ein Zugangscode kann auf einen Bereich begrenzt sein (Datei-Post: Rezepte und Akten sind getrennt). */
export function netz(server = SERVER, bereich = 'kueche') {
  async function ruf(pfad, { method = 'GET', json, bytes, kopf = {}, frist = 30000 } = {}) {
    if (istHandy(server)) { if (!handyRuf) nein('netz'); let r; try { r = await handyRuf(server, { art: method, pfad, token: kopf['x-fach-token'] || json?.token, ...(json?.fach ? { fach: json.fach } : {}), stand: Number(kopf['x-stand']) || 0, ...(bytes ? { bytes: b64(bytes) } : {}) }); } catch { nein('netz'); }
      if (!r?.status || r.status >= 500) nein('netz'); return { status: r.status, ok: r.status < 300, stand: r.stand || 0, bytes: unb64(r.bytes || '') }; }
    const ende = new AbortController(), uhr = setTimeout(() => ende.abort(), frist);
    try { const r = await fetch(`${server}/api/briefkasten${pfad}`, { method, signal: ende.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', headers: { ...(json ? { 'content-type': 'application/json' } : {}), ...kopf }, body: bytes || (json ? JSON.stringify(json) : undefined) });
      return { status: r.status, ok: r.ok, stand: Number(r.headers.get('x-stand')), bytes: new Uint8Array(await r.arrayBuffer()) }; }   /* der Inhalt gehört mit in die Frist */
    catch { return nein('netz'); } finally { clearTimeout(uhr); }
  }
  const lies = (r) => { let d = {}; try { d = JSON.parse(dec.decode(r.bytes)); } catch { /* kein JSON */ } if (!r.ok) throw new AbgleichFehler(typeof d.fehler === 'string' ? d.fehler : String(r.status)); return d; };
  const mit = (b, besitz) => ({ 'x-fach-token': b.token, ...(besitz ? { 'x-fach-besitz': besitz } : {}) }), ausweis = (k) => (typeof k === 'string' ? { kennung: k } : { pass: k.pass });   /* Zugangscode, oder der Schein nach den vier Ziffern */
  return {
    /** Die vier Ziffern statt einer Einladung (Datei-Post `freischalten.mjs`): richtig → ein Schein für eigene Fächer, eine Stunde lang. Sie öffnen nie etwas Vorhandenes. */
    frei: async (ziffern) => { try { return { pass: lies(await ruf(`/frei/${bereich}`, { method: 'POST', json: { ziffern } })).pass }; } catch (e) { throw e?.art === 'ziffern' ? new AbgleichFehler('freiziffern') : e; } },
    /** `besitz`: Gäste einer Liste oder Bibliothek hängen am selben Fach; vergeben darf die Ziffern nur, wer auch das Geheimnis vom Anlegen kennt. */
    freiLage: async (b, besitz) => lies(await ruf(`/${b.fach}/frei/${bereich}`, { kopf: mit(b, besitz) })),
    freiSetzen: async (b, ziffern, besitz) => { lies(await ruf(`/${b.fach}/frei/${bereich}`, { method: 'PUT', json: { ziffern }, kopf: mit(b, besitz) })); },
    /** Eine Tür vor ein Fach (kern/abgleich/tuer.mjs): eigener Weg, dort zählt der Server falsche Versuche. */
    tuerAnlegen: async (b, t) => { lies(await ruf(`/${b.fach}/tuer`, { method: 'POST', json: { fach: t.fach, token: t.token }, kopf: mit(b) })); },
    tuerListe: async (t) => lies(await ruf(`/tuer/${t.fach}`, { kopf: mit(t) })).teile || {},
    tuerHolen: async (t, name) => { const r = await ruf(`/tuer/${t.fach}/teil/${name}`, { kopf: mit(t) }); if (r.status === 404) return null; if (!r.ok) lies(r); return r.bytes; },
    tuerTeil: async (t, name, stand, bytes) => { const r = await ruf(`/tuer/${t.fach}/teil/${name}`, { method: 'PUT', bytes, kopf: { ...mit(t), 'x-stand': String(stand), 'content-type': 'application/octet-stream' } }); if (r.status !== 409) lies(r); },
    /** `tage`: wie lange ein Teil liegen bleibt (höchstens 15; ohne Angabe die Vorgabe des Servers, 7). Die Datenschutzerklärung der App nennt dieselbe Zahl. */
    anlegen: async (kennung, b, tage, besitz) => lies(await ruf('/faecher', { method: 'POST', json: { ...ausweis(kennung), bereich, fach: b.fach, token: b.token, ...(tage ? { teilTage: tage } : {}), ...(besitz ? { besitz } : {}) } })),
    /** { teile, platz? }: `platz` nennt der Server nur, wer über die vier Ziffern kam (Bytes für alles zusammen). */
    inhalt: async (b) => { const d = lies(await ruf(`/${b.fach}`, { kopf: mit(b) })); return { teile: d.teile || {}, platz: d.platz || 0 }; },
    liste: async (b) => lies(await ruf(`/${b.fach}`, { kopf: mit(b) })).teile || {},
    /** { stand, bytes } oder null, wenn es den Teil nicht gibt. */
    holen: async (b, name) => { const r = await ruf(`/${b.fach}/teil/${name}`, { kopf: mit(b), frist: 120000 }); if (r.status === 404) return null; if (!r.ok) lies(r); return { stand: r.stand, bytes: r.bytes }; },
    /** Ein Fach, dessen Teile liegen bleiben (gemeinsame Rezeptbücher). `besitz`: nur wer das kennt, kann es für alle beenden. Ein älterer Server kennt das nicht und würde nach Tagen löschen: dann lieber gar nicht. */
    anlegenBleibt: async (kennung, b, besitz) => { const d = lies(await ruf('/faecher', { method: 'POST', json: { ...ausweis(kennung), bereich, fach: b.fach, token: b.token, bleibt: true, besitz } })); if (d.bleibt !== true) { await ruf(`/${b.fach}`, { method: 'DELETE', kopf: mit(b) }).catch(() => {}); nein('altserver'); } return d; },
    /** Neuer Stand, oder null bei 409 (jemand war schneller). */
    legen: async (b, name, stand, bytes) => { const r = await ruf(`/${b.fach}/teil/${name}`, { method: 'PUT', bytes, frist: 180000, kopf: { ...mit(b), 'x-stand': String(stand), 'content-type': 'application/octet-stream' } }); return r.status === 409 ? null : lies(r).stand; },
    teilWeg: async (b, name, stand) => { const r = await ruf(`/${b.fach}/teil/${name}`, { method: 'DELETE', kopf: { ...mit(b), 'x-stand': String(stand) } }); return r.ok; },
    beenden: async (b, besitz) => { const r = await ruf(`/${b.fach}`, { method: 'DELETE', kopf: mit(b, besitz) }); if (!r.ok && r.status !== 404 && r.status !== 410) lies(r); },
    ruf, lies, mit,
  };
}

// ---------- Zugangscode (Datei-Post, Zweck „akte“: derselbe Code wie für das Portemonnaie) ----------
export function codeForm(t) { const s = String(t || '').toUpperCase().replace(/[\s\-_.]/g, ''); return /^[23456789A-HJKMNP-Z]{12}$/.test(s) ? s : null; }
/** Was jemand eintippt oder einfügt: eine Einladung (`https://…/#einladung=CODE`, auch mitten in einer Nachricht) nennt Server und Zugangscode, sonst nur der Code. */
export function zugangLesen(t) { const m = /(https?:\/\/[^\s#]+)#einladung=([A-Za-z0-9-]+)/.exec(String(t || '')), c = codeForm(m ? m[2] : t); return c ? { code: c, server: m ? serverForm(m[1]) : null } : null; }
/** Adresse eines eigenen Servers: nur https (auf dem eigenen Rechner auch http), ohne Pfad. null = keine Adresse. */
export function serverForm(t) { const s = String(t || '').trim(); if (!s) return null; if (istHandy(s)) return s; try { const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`), hier = /^(?:localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname); return !u.username && (u.protocol === 'https:' || (u.protocol === 'http:' && hier)) && (hier || u.hostname.includes('.')) ? u.origin : null; } catch { return null; } }
export async function codeKennung(code) { const k = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']); return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('datei-post:akte'), iterations: 600000 }, k, 512)).slice(32)); }

// ---------- Verbinden ----------
const paar = () => crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
const pkText = async (k) => b64(await crypto.subtle.exportKey('raw', k.publicKey));
const gemeinsam = async (meins, pk) => crypto.subtle.importKey('raw', await hkdf(new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', unb64(pk), { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, meins.privateKey, 256)), 'verbinden'), 'AES-GCM', false, ['encrypt', 'decrypt']);
const zusageVon = (pk, z) => sha(`${FORMAT}|zusage|${pk}|${z}`), pruefzahl = async (pkA, z, pkB) => String(parseInt((await sha(`${FORMAT}|pruefzahl|${pkA}|${z}|${pkB}`)).slice(0, 12), 16) % 10000).padStart(4, '0');

/** Erstes Gerät: Zahl zeigen, auf das andere warten, Prüfzahl vergleichen lassen, nach „Ja“ das Paket übergeben. `v.ende = true` bricht ab. true = übergeben. */
export async function einladen(N, b, paket, { zeige, frage, v, takt = 1500 }) {
  const ich = await paar(), pk = await pkText(ich), z = hex(zufall(32)), r = `/${b.fach}/raum`, kopf = N.mit(b);
  const { nummer, sekunden } = N.lies(await N.ruf(r, { method: 'POST', json: { zusage: await zusageVon(pk, z) }, kopf })), bis = Date.now() + sekunden * 1000; zeige(nummer);
  try {
    let gast = ''; while (!gast) { if (v.ende) return false; if (Date.now() > bis) nein('raum'); await warte(takt); if (v.ende) return false; gast = N.lies(await N.ruf(r, { kopf })).pk || ''; }
    N.lies(await N.ruf(r, { method: 'PUT', json: { pk, zufall: z }, kopf }));
    if (!(await frage(await pruefzahl(pk, z, gast))) || v.ende) { v.ende = true; return false; }
    const iv = zufall(12), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await gemeinsam(ich, gast), enc.encode(JSON.stringify(paket))));
    N.lies(await N.ruf(r, { method: 'PUT', json: { paket: b64(new Uint8Array([...iv, ...ct])) }, kopf })); return true;
  } catch (e) { if (v.ende) return false; throw e; } finally { if (v.ende) await N.ruf(r, { method: 'DELETE', kopf }).catch(() => {}); }
}
/** Weiteres Gerät: Zahl eingeben, Prüfzahl vergleichen, Paket empfangen. null = abgebrochen. */
export async function beitreten(N, nummer, { frage, v, takt = 1500 }) {
  if (!/^\d{4}$/.test(nummer)) nein('ziffern'); const ich = await paar(), pk = await pkText(ich), r = `/raum/${nummer}`, { gast, zusage } = N.lies(await N.ruf(r, { method: 'POST', json: {} })), kopf = { 'x-gast': gast }, bis = Date.now() + 300000;
  N.lies(await N.ruf(r, { method: 'PUT', json: { pk }, kopf }));
  const hole = async (was) => { for (;;) { if (v.ende) return null; if (Date.now() > bis) nein('raum'); const x = was(N.lies(await N.ruf(r, { kopf }))); if (x) return x; await warte(takt); } }, weg = () => N.ruf(r, { method: 'DELETE', kopf }).catch(() => {});
  try {
    const er = await hole((d) => (d.pk && d.zufall ? { pk: d.pk, z: d.zufall } : null)); if (!er) { await weg(); return null; }
    if (await zusageVon(er.pk, er.z) !== zusage) { await weg(); nein('unsicher'); }
    if (!(await frage(await pruefzahl(er.pk, er.z, pk)))) { await weg(); return null; }
    const p = await hole((d) => d.paket); if (!p) { await weg(); return null; }
    const roh = unb64(p), d = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: roh.slice(0, 12) }, await gemeinsam(ich, er.pk), roh.slice(12)))); await weg(); return d;
  } catch (e) { if (e instanceof AbgleichFehler && e.art === 'raum' && Date.now() < bis) throw new AbgleichFehler('abgebrochen'); throw e; }
}

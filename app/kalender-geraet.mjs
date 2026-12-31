/* Der Kalender des Geräts, unmittelbar (nur in der Android-App; Plugin aus der Familienakte, wie in der Privaten Akte). Ab Werk aus.
 *  hinaus: offene Termine und Erinnerungen ab heute. Das Gerät erinnert dann auch, wenn die App zu ist.
 *  herein: die Termine des gewählten Kalenders für ein Jahr. Sie gehören dem Gerät: hier geändert, geändert dort; hier gelöscht, nur hier ausgeblendet. Nie wird dort ein fremder Termin gelöscht.
 * Z.wahl.geraetekal = { id, name, lesen, eintraege: { <Zettel>: { e: Nummer im Kalender, h: Stand } } } */
import { esc, ic, iso, plusTage, fenster, zu, toast } from './basis.mjs';
import { Z, TUN, buehne, merke } from './lage.mjs';
import { plugin } from './geraet.mjs';
const P = () => plugin('FamilienakteKalender'), JAHR = 366;
export const amGeraet = () => !!P();
const zeit = (tag, uhr) => { const [j, m, t] = tag.split('-').map(Number), [h, i] = (uhr || '0:0').split(':').map(Number); return new Date(j, m - 1, t, h, i).getTime(); }, utc = (tag) => { const [j, m, t] = tag.split('-').map(Number); return Date.UTC(j, m - 1, t); };
const zwei = (n) => String(n).padStart(2, '0'), stand = (n) => JSON.stringify([n.t, n.tag, n.zeit, n.bisTag || '', n.art, !!n.ok]);
/** Ein Zettel als Eintrag des Gerätekalenders. */
export function eintrag(n) {
  const [titel, ...rest] = n.t.split('\n'), er = n.art === 'Erinnerung', ganz = !n.zeit;
  return { titel: (titel || n.art).slice(0, 300), beginn: ganz ? utc(n.tag) : zeit(n.tag, n.zeit), ende: ganz ? utc(n.bisTag || n.tag) + 864e5 : zeit(n.tag, n.zeit) + (er ? 15 : 60) * 6e4, ganztags: ganz, zeitzone: ganz ? 'UTC' : Intl.DateTimeFormat().resolvedOptions().timeZone, text: rest.join('\n') };
}
/** Ein Eintrag des Geräts als Zettel. */
export function zettelAus(e) { const d = new Date(e.beginn), tag = e.ganztags ? new Date(e.beginn).toISOString().slice(0, 10) : iso(d), letzter = e.ganztags ? new Date(e.ende - 1).toISOString().slice(0, 10) : iso(new Date(Math.max(e.beginn, e.ende - 1))); return { t: [e.titel || 'Termin', e.beschreibung].filter(Boolean).join('\n'), tag, zeit: e.ganztags ? '' : `${zwei(d.getHours())}:${zwei(d.getMinutes())}`, bisTag: letzter > tag ? letzter : '' }; }
let laeuft = null;
export function abgleichen() { return laeuft || (laeuft = lauf().catch((f) => { console.warn('Kalender', f); return false; }).finally(() => { laeuft = null; })); }
async function lauf() {
  const K = Z.wahl.geraetekal, p = P(); if (!K || !p || !(await p.zustand()).erlaubt) return false; K.eintraege ||= {}; const heute = iso(new Date()); let neu = false, merk = false, da = null;
  const lesen = async () => (da ||= (await p.lesen({ kalenderId: K.id, von: zeit(heute), bis: plusTage(JAHR).getTime() })).termine);
  const mein = Z.notizen.filter((n) => !n.geraet && n.tag && !n.weg && !n.ok && (n.tag >= heute || K.eintraege[n.id])), bleibt = new Set(mein.map((n) => n.id));
  for (const n of mein) { const k = K.eintraege[n.id], h = stand(n); if (k?.h === h) continue; const uid = `${n.id}@notizblock`, alt = k?.e || (await lesen()).find((e) => e.uid === uid)?.eintragId || '', { text, ...e } = eintrag(n);
    const r = await p.schreiben({ kalenderId: K.id, eintragId: alt, ...e, beschreibung: text, uid, erinnerungen: n.art === 'Erinnerung' ? [0] : [30] }); K.eintraege[n.id] = { e: r.eintragId, h }; merk = true; }
  for (const [id, k] of Object.entries(K.eintraege)) if (!bleibt.has(id)) { const n = Z.notizen.find((x) => x.id === id); if (!n || n.weg || n.ok) await p.entfernen({ eintragId: k.e }); delete K.eintraege[id]; merk = true; }
  if (K.lesen) {
    da = null; const l = (await lesen()).filter((e) => !/@notizblock$/.test(e.uid || '')), dort = new Map(l.map((e) => [e.eintragId, e]));
    for (const [id, e] of dort) { const x = zettelAus(e), n = Z.notizen.find((y) => y.geraet === id); if (!n) { const y = { id: `geraet-${id}`, art: 'Termin', bilder: [], f: 'flieder', neu: Date.now(), geaendert: Date.now(), ...x, geraet: id }; y.dort = stand(y); Z.notizen.push(y); neu = true; continue; } if (n.weg) continue;
      const fremd = stand({ ...n, ...x }); if (stand(n) !== n.dort && !n.ok) { const { text, ...w } = eintrag(n); await p.schreiben({ kalenderId: K.id, eintragId: id, ...w }); n.dort = stand(n); neu = true; } else if (fremd !== n.dort) { Object.assign(n, x, { geaendert: Date.now() }); n.dort = stand(n); neu = true; } }
    const bis = iso(plusTage(JAHR)); for (const n of Z.notizen) if (n.geraet && !n.weg && n.tag >= heute && n.tag < bis && !dort.has(n.geraet)) { n.weg = n.geaendert = Date.now(); neu = true; }
  }
  if (merk) await merke('wahl'); if (neu) await merke('notizen'); return neu;
}
TUN.kalgeraet = async () => { const p = P(); if (!(await p.erlauben()).erlaubt) return toast('Ohne die Erlaubnis kommt der Notizblock nicht an den Kalender.'); const { kalender } = await p.kalender(), K = Z.wahl.geraetekal; if (!kalender.length) return toast('Auf diesem Gerät gibt es keinen Kalender zum Schreiben.');
  fenster('Kalender des Geräts', `<p>In welchen Kalender? Offene Termine und Erinnerungen stehen dann auch dort, und das Gerät erinnert dich, wenn der Notizblock zu ist.</p><div class="liste">${kalender.map((k) => `<button type="button" class="zeile" data-a="kalwahl" data-id="${esc(k.id)}" data-name="${esc(k.name)}" aria-pressed="${K?.id === k.id}">${ic(K?.id === k.id ? 'haken' : 'kalender')}<span class="mitte"><strong>${esc(k.name)}</strong><small>${esc(k.konto)}</small></span></button>`).join('')}</div>${K ? `<div class="reihe"><button type="button" class="knopf hell" data-a="kallesen">${K.lesen ? 'Termine von dort nicht mehr zeigen' : 'Termine von dort hier zeigen'}</button><button type="button" class="knopf rot rechts" data-a="kaltrennen">Trennen</button></div>` : ''}`); };
const los = async (wort) => { zu(); toast('Kalender wird abgeglichen …'); await laeuft; const n = await abgleichen(); buehne.zeig(); toast(wort || 'Der Kalender ist auf demselben Stand.'); return n; };
TUN.kalwahl = async (e) => { const alt = Z.wahl.geraetekal; if (alt?.id === e.dataset.id) return zu(); Z.wahl.geraetekal = { id: e.dataset.id, name: e.dataset.name, lesen: true, eintraege: {} }; await merke('wahl'); await los(`Verbunden mit „${e.dataset.name}“.`); };
const fremdeWeg = async () => { Z.notizen = Z.notizen.filter((n) => !n.geraet); await merke('notizen'); };
TUN.kallesen = async () => { const K = Z.wahl.geraetekal; K.lesen = !K.lesen; await merke('wahl'); if (!K.lesen) await fremdeWeg(); await los(); };
TUN.kaltrennen = async () => { await laeuft; delete Z.wahl.geraetekal; await merke('wahl'); await fremdeWeg(); zu(); buehne.zeig(); toast('Getrennt. Was im Kalender des Geräts steht, bleibt dort.'); };

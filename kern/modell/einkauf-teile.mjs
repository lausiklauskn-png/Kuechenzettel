// Küchen-Kern · Ein selbst notierter Posten in zwei Teilen: Zahl und Rest (Klaus 30.12.2026: „die Zahl und die Zutat getrennt … und separat manuell änderbar“).
// Gespeichert bleibt EIN Text („10 Eier“) – ältere Fassungen, die Sprache, der Druck und das Portemonnaie lesen ihn wie bisher. Geteilt wird nur zum Zeigen und Ändern.
// `teilen` und `fuegen` gehören zusammen: fuegen(teilen(t)) ist immer t.

/* Vorn eine Zahl („10“, „1,5“, „½“, „1 ½“, „1/2“, „3-4“), danach Abstand, ein „x“ oder eine angeklebte Einheit („500g“). Kein Teil der Zahl: „3,5 % Milch“, „7up“, „1. Wahl“, „10er Eier“. */
const EINZELN = '(?:\\d+\\s*[½¼¾⅓⅔⅛⅜⅝⅞]|\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d+(?:[.,]\\d+)?|[½¼¾⅓⅔⅛⅜⅝⅞])';
const VORN = new RegExp(`^(${EINZELN}(?:\\s*(?:-|–|bis)\\s*${EINZELN})?)(\\s*[x×]\\s+|\\s+|(?=(?:kg|g|ml|cl|dl|l)\\s))(?![%°])(\\S.*)$`, 'iu');

/** „10 Eier“ → { zahl: '10', fuge: ' ', name: 'Eier' } · „Küchenrolle“ → { zahl: '', fuge: ' ', name: 'Küchenrolle' } */
export function teilen(text) { const t = String(text ?? ''), m = VORN.exec(t); return m ? { zahl: m[1], fuge: m[2], name: m[3] } : { zahl: '', fuge: ' ', name: t }; }
const MASS = /^((?:kg|g|gramm|kilo|kilogramm|ml|cl|dl|l|liter|litre|el|tl|stück|dosen?|packungen|packung|päckchen|pck\.?|gläser|glas|flaschen?|becher|bund|beutel|tüten?|tafeln?|köpfe|kopf|kisten?|kästen|kasten|rollen?|netze?|scheiben?|cans?|bottles?|packs?|jars?|bunch(?:es)?|bags?|boxe?s?|stc?k\.?|st\.?|ds\.|gl\.|fl\.|be\.|btl\.?|bd\.?|stg\.?|handvoll|stangen?|zehen?|zweige?|kugeln?|schalen?|schachteln?|säcke?|paar|pcs|tubs?|piezas?|paquetes?|latas?|tarros?|botellas?|manojos?|bolsas?|tarrinas?|pièces?|paquets?|boîtes?|bocal|bocaux|bouteilles?|bottes?|sachets?|pots?|pezz[oi]|confezion[ei]|lattin[ae]|vasett[oi]|bottigli[ae]|mazz[oi]|sacchett[oi]|vasch?ett[ae]|peças?|pacotes?|frascos?|garrafas?|molhos?|sacos?|embalage(?:m|ns)|шт\.?|пачк[аи]|банк[аи]|бутылк[аи]|пуч(?:ок|ки)|пакет[ы]?|стакан(?:чик)?и?))\s+(\S.*)$/iu;
/** Zum Zeigen: die Menge steht für sich („2 Liter“ · „Milch“), so wie bei den Zutaten aus einem Rezept. */
export function zeigen(text) { const { zahl, name } = teilen(text), m = zahl && MASS.exec(name); return { menge: m ? `${zahl} ${m[1]}` : zahl, name: m ? m[2] : name }; }
/** Wieder ein Text. Ohne Zahl steht nur der Name da; wird aus „eier“ ein Posten ohne Zahl, bleibt er, wie er ist. */
export function fuegen({ zahl, fuge = ' ', name }) { return zahl ? `${zahl}${fuge}${name}` : name; }
/** Eingetippte Zahl: nur, was `teilen` danach wieder als Zahl liest; sonst null. Leer heißt: keine Zahl. */
export function zahlLesen(eingabe) { const z = String(eingabe ?? '').replace(/\s+/g, ' ').trim(); if (!z) return ''; const t = teilen(`${z} a`); return t.zahl === z && t.name === 'a' ? z : null; }

/** „Liter Milch“ → { einheit: 'Liter', name: 'Milch' } · „Eier“ → { einheit: '', name: 'Eier' } (Klaus 30.12.2026: „ob unterschieden wird zwischen Gramm und zwischen Stückzahl“) */
export function einheitTeilen(name) { const m = MASS.exec(String(name ?? '')); return m ? { einheit: m[1], name: m[2] } : { einheit: '', name: String(name ?? '') }; }
/** Zum Zeigen die übliche Kurzform (Klaus 30.12.2026: „die abgekürzten, anerkannten Einheiten“): „2 Stück“ → „2 St.“, „1 Packung“ → „1 Pck.“. Gespeichert bleibt das ganze Wort. */
const KURZ = { stück: 'St.', stk: 'St.', stck: 'St.', st: 'St.', gramm: 'g', kilo: 'kg', kilogramm: 'kg', liter: 'l', litre: 'l', milliliter: 'ml', packung: 'Pck.', packungen: 'Pck.', päckchen: 'Pck.', pck: 'Pck.', dose: 'Ds.', dosen: 'Ds.', ds: 'Ds.', glas: 'Gl.', gläser: 'Gl.', gl: 'Gl.', flasche: 'Fl.', flaschen: 'Fl.', fl: 'Fl.', becher: 'Be.', be: 'Be.', beutel: 'Btl.', btl: 'Btl.', bund: 'Bd.', bd: 'Bd.', stange: 'Stg.', stangen: 'Stg.', stg: 'Stg.', esslöffel: 'EL', teelöffel: 'TL', prise: 'Pr.', prisen: 'Pr.', messerspitze: 'Msp.', piece: 'pc', pieces: 'pcs' };
export const kurz = (menge) => String(menge ?? '').replace(/[\p{L}]+\.?/gu, (w) => KURZ[w.toLowerCase().replace(/\.$/, '')] ?? w);

/** Einzahl und Mehrzahl stehen als „Dose|Dosen“ in der Auswahl; gespeichert wird, was zur Zahl passt. „g“ bleibt „g“. */
export function einheitWort(paar, zahl) { const [ein, viele] = String(paar ?? '').split('|'); return viele && !/^(?:1|½|¼|¾|⅓|⅔|⅛|1\/\d+)$/.test(String(zahl).trim()) ? viele : ein; }

/** Ein Posten wird geändert. `jetzt`: der Text, der gerade gespeichert ist (vielleicht hat ihn ein anderes Gerät inzwischen geändert), `von`: der Text, den der Mensch vor sich hatte,
 *  `neu`: { zahl, name } aus den Feldern. Nur was er angefasst hat, gilt. Zurück kommt der neue Text, oder null: nichts zu ändern (auch ein geleerter Name oder keine lesbare Zahl). */
export function aendern(jetzt, von, neu) {
  const a = teilen(von), b = teilen(jetzt), zahl = zahlLesen(neu.zahl), name = String(neu.name ?? '').replace(/\s+/g, ' ').trim(); if (zahl === null || !name) return null;
  const z = zahl === a.zahl ? b.zahl : zahl, n = name === a.name.trim() ? b.name : name, t = fuegen({ zahl: z, fuge: b.zahl && z ? b.fuge || ' ' : ' ', name: n });
  return t === jetzt ? null : t;
}
/** Menge einer Zutat aus einem Rezept („200 g“, „3“, „2 + 100 ml“) → { zahl, einheit }; Zusammengesetztes bleibt ganz im Zahlfeld. */
export function mengeTeilen(menge) { const t = String(menge ?? '').trim(); if (/\+/.test(t)) return { zahl: t, einheit: '' }; const r = teilen(t); return r.zahl ? { zahl: r.zahl, einheit: r.name } : { zahl: t, einheit: '' }; }
/** Von Hand gesetzt. Zurück kommt die neue Menge, '' (wieder rechnen lassen) oder null (keine lesbare Zahl). `gerechnet`: was aus den Rezepten kommt. `einheit`: eine andere als bisher (aus „200 g“ werden „3 Stück“). */
export function mengeSetzen(gerechnet, alt, zahl, einheit) { const e = { ...mengeTeilen(alt), ...(einheit == null ? {} : { einheit }) }, z = String(zahl ?? '').replace(/\s+/g, ' ').trim(); if (!z) return ''; if (z !== e.zahl && zahlLesen(z) === null) return null; const m = e.einheit ? `${z} ${e.einheit}` : z; return m === gerechnet ? '' : m; }

/** Was ein anderes Gerät an einem Posten geändert hat: 'mehr' oder 'weniger' (dieselbe Sache, andere Zahl), 'anders' (etwas anderes) oder ''. */
export function unterschied(vorher, nachher, zahlAus) {
  if (vorher === nachher) return ''; const a = teilen(vorher), b = teilen(nachher); if (a.name.trim().toLowerCase() !== b.name.trim().toLowerCase()) return 'anders';
  const x = zahlAus(a.zahl) ?? 1, y = zahlAus(b.zahl) ?? 1; return y > x ? 'mehr' : y < x ? 'weniger' : '';
}

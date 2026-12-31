// Küchen-Kern · Läden der Einkaufsliste als eigene Listen (Klaus 21.12.2026, Paket K). Eigene Datei, weil einkauf.mjs auf dem Startweg der
// Apps liegt (Lighthouse: mit allem in einkauf.mjs FCP 3,05 → 3,15 s); dieser Teil lädt erst mit der Einkaufsliste.
import { WARENGRUPPEN, gruppenFolge, ladenListe } from './einkauf.mjs';
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
/* Ein Laden war bis hier nur eine Reihenfolge der Warengruppen; jeder Laden zeigte dieselben Zutaten. Jetzt gehört jede Zutat
 * einem Laden. Die Zuordnung steht in einem Objekt, das die App neben ihrer Liste führt (Rezeptbuch: Z.einkauf, Mixarium:
 * A.einkaufLaeden), und nennt Zutaten nur bei ihrem Schlüssel – das Datenmodell der Posten bleibt Sache der App:
 *   laeden:   { Laden: [Gruppenfolge] }   (wie bisher; die Reihenfolge der Schlüssel ist die Reihenfolge der Läden)
 *   zuLaden:  { schluessel: Laden }       fehlt der Eintrag (oder der Laden), gilt der erste Laden
 *   zuGruppe: { schluessel: Gruppe }      nur, wenn die Zutat in eine andere Warengruppe gezogen wurde
 *   reihen:   { Laden: [schluessel …] }   eigene Reihenfolge innerhalb der Gruppen; wer nicht darin steht, steht hinten
 * Alte Daten ohne diese Felder bleiben gültig: alles steht im ersten Laden, die Gruppenfolgen aller Läden bleiben. */
export function ladenVon(lae, k) { const l = obj(lae?.zuLaden)[k]; return l && Object.prototype.hasOwnProperty.call(obj(lae?.laeden), l) ? l : ladenListe(lae)[0]; }
export function gruppeVon(lae, k, natur, gruppen = WARENGRUPPEN) { const g = obj(lae?.zuGruppe)[k]; return g && gruppen.some((x) => x.id === g) ? g : natur; }

/** zeilen: [{ schluessel, gruppe (die eigene Warengruppe der Zutat), … }] in der Vorgabe-Reihenfolge →
 *  [{ laden, gruppen: [{ gid, zeilen: [{ …zeile, gruppe (gilt jetzt), natur (eigene) }] }] }] für JEDEN Laden, auch einen leeren;
 *  je Laden nur Gruppen mit Zeilen, in der Gruppenfolge des Ladens. */
export function aufteilen(lae, zeilen, gruppen = WARENGRUPPEN) {
  const reihen = obj(lae?.reihen), auf = obj(lae?.abtDa);   /* ausdrücklich eröffnete Abteilungen stehen auch leer da */
  return ladenListe(lae).map((laden) => {
    const r = Array.isArray(reihen[laden]) ? reihen[laden] : [], platz = (k) => { const i = r.indexOf(k); return i < 0 ? Infinity : i; };
    /* eine Gruppe, die die Ausgabe nicht kennt, ginge sonst verloren: sie steht unter „sonstiges“ (oder der letzten Gruppe) */
    const da = (g) => (gruppen.some((x) => x.id === g) ? g : gruppen.some((x) => x.id === 'sonstiges') ? 'sonstiges' : gruppen[gruppen.length - 1]?.id);
    const meine = zeilen.filter((z) => ladenVon(lae, z.schluessel) === laden).map((z) => { const n = da(z.gruppe); return { ...z, natur: n, gruppe: gruppeVon(lae, z.schluessel, n, gruppen) }; });
    const gs = gruppenFolge(obj(lae?.laeden)[laden] || [], gruppen).map((gid) => ({ gid, zeilen: meine.filter((z) => z.gruppe === gid).map((z, i) => [z, i]).sort((a, b) => platz(a[0].schluessel) - platz(b[0].schluessel) || a[1] - b[1]).map(([z]) => z) })).filter((g) => g.zeilen.length || (auf[laden] || []).includes(g.gid));
    return { laden, gruppen: gs };
  });
}
/** Eine Zutat an eine Stelle setzen: in `laden`, in die Gruppe `gruppe` (gleich `natur` → keine Ausnahme mehr), vor die Zutat `vor`
 *  (null → ans Ende). `reihe` ist die Folge der Schlüssel in der Zielgruppe, wie sie gerade zu sehen ist. */
export function zeileVerschieben(lae, k, { laden, gruppe, natur, vor = null, reihe = [] } = {}, gruppen = WARENGRUPPEN) {
  const l = laden && Object.prototype.hasOwnProperty.call(obj(lae?.laeden), laden) ? laden : ladenListe(lae)[0];
  const zuLaden = { ...obj(lae?.zuLaden), [k]: l }, zuGruppe = { ...obj(lae?.zuGruppe) };
  if (gruppe && gruppe !== natur && gruppen.some((x) => x.id === gruppe)) zuGruppe[k] = gruppe; else if (gruppe) delete zuGruppe[k];
  const ids = reihe.filter((x) => x !== k), i = vor == null ? ids.length : ids.indexOf(vor); ids.splice(i < 0 ? ids.length : i, 0, k);
  const reihen = {}; for (const [n, r] of Object.entries(obj(lae?.reihen))) if (Array.isArray(r)) reihen[n] = r.filter((x) => x !== k && (n !== l || !ids.includes(x)));
  reihen[l] = [...(reihen[l] || []), ...ids];
  return { ...lae, zuLaden, zuGruppe, reihen };
}
/** Mehrere Zutaten (z. B. alle eines Gerichts) in einen Laden; ihre Warengruppe bleibt, sie stehen dort hinten. */
export function zeilenInLaden(lae, schluessel, laden) {
  if (!Object.prototype.hasOwnProperty.call(obj(lae?.laeden), laden)) return lae;
  const zuLaden = { ...obj(lae?.zuLaden) }; for (const k of schluessel) zuLaden[k] = laden;
  const reihen = {}; for (const [n, r] of Object.entries(obj(lae?.reihen))) if (Array.isArray(r)) reihen[n] = n === laden ? r : r.filter((x) => !schluessel.includes(x));
  return { ...lae, zuLaden, reihen };
}
const nameFrei = (lae, n, ausser) => !ladenListe(lae).some((x) => x !== ausser && x.toLowerCase() === n.toLowerCase());
/** Neuer Laden hinten; er übernimmt die Gruppenfolge des ersten Ladens. Gibt es den Namen schon: { neu: false }, nichts geändert. */
export function ladenNeu(lae, name) {
  const n = String(name ?? '').trim(); if (!n) return { neu: false, lae, name: '' };
  const da = ladenListe(lae).find((x) => x.toLowerCase() === n.toLowerCase()); if (da) return { neu: false, lae, name: da };
  const erste = obj(lae?.laeden)[ladenListe(lae)[0]] || [];
  return { neu: true, name: n, lae: { ...lae, laeden: { ...obj(lae?.laeden), [n]: [...erste] } } };
}
/** Umbenennen: Platz, Gruppenfolge, Zuordnungen und Reihenfolge ziehen mit. Vergebener Name → { art: 'da' }, nichts geändert. */
export function ladenUmbenennen(lae, alt, neu) {
  const n = String(neu ?? '').trim(); if (!n) return { art: 'leer', lae }; if (!Object.prototype.hasOwnProperty.call(obj(lae?.laeden), alt)) return { art: 'fehlt', lae };
  if (n === alt) return { art: 'gleich', lae }; if (!nameFrei(lae, n, alt)) return { art: 'da', lae };
  const um = (o) => Object.fromEntries(Object.entries(obj(o)).map(([x, v]) => [x === alt ? n : x, v]));
  return { art: 'ok', lae: { ...lae, laeden: um(lae.laeden), reihen: um(lae.reihen), ...(lae.abtDa ? { abtDa: um(lae.abtDa) } : {}), zuLaden: Object.fromEntries(Object.entries(obj(lae.zuLaden)).map(([k, v]) => [k, v === alt ? n : v])), ...(lae.laden === alt ? { laden: n } : {}) } };
}
/** Löschen: seine Zutaten gehen in den (neuen) ersten Laden, ihre Warengruppe bleibt. Der letzte Laden bleibt stehen ({ art: 'letzter' }). */
export function ladenLoeschen(lae, name) {
  if (!Object.prototype.hasOwnProperty.call(obj(lae?.laeden), name)) return { art: 'fehlt', lae }; if (ladenListe(lae).length < 2) return { art: 'letzter', lae };
  const laeden = { ...lae.laeden }; delete laeden[name]; const reihen = { ...obj(lae.reihen) }; delete reihen[name]; const abtDa = { ...obj(lae.abtDa) }; delete abtDa[name];
  const zuLaden = Object.fromEntries(Object.entries(obj(lae.zuLaden)).filter(([, v]) => v !== name)), zurueck = Object.entries(obj(lae.zuLaden)).filter(([, v]) => v === name).map(([k]) => k);
  return { art: 'ok', zurueck, lae: { ...lae, laeden, reihen, zuLaden, ...(lae.abtDa ? { abtDa } : {}), ...(lae.laden === name ? { laden: Object.keys(laeden)[0] } : {}) } };
}

/** Die Laden-Funktionen mit den Warengruppen einer anderen Ausgabe (Mixarium), wie einkaufMit. */
export function ladenMit({ gruppen = WARENGRUPPEN } = {}) {
  return { ladenVon, zeilenInLaden, ladenNeu, ladenUmbenennen, ladenLoeschen,
    gruppeVon: (lae, k, natur) => gruppeVon(lae, k, natur, gruppen),
    aufteilen: (lae, zeilen) => aufteilen(lae, zeilen, gruppen),
    zeileVerschieben: (lae, k, ziel) => zeileVerschieben(lae, k, ziel, gruppen) };
}

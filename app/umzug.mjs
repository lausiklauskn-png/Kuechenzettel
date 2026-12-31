/* Einmaliger Umzug aus der ersten Fassung der App: eigene Rezept-Zettel (localStorage „kz_recipes“) werden Notizen. Der alte Eintrag bleibt liegen, wie er ist. */
import { Z, merke } from './lage.mjs';
import { dateiRein } from './speicher.mjs';
import { neueId } from './basis.mjs';
/* Die vier Beispielzettel, die jede Installation mitbrachte. Unverändert kommen sie nicht mit. */
const BEISPIEL = { z1: ['Blitz-Nudeln mit Pesto', '250 g Nudeln|3 EL Pesto|Kirschtomaten|Parmesan'], z2: ['Kartoffel-Lauch-Auflauf', '800 g Kartoffeln|2 Stangen Lauch|200 ml Sahne|100 g Käse|Muskat'], z3: ['Bunter Linsensalat', '150 g Berglinsen|1 Paprika|1/2 Gurke|Petersilie|Zitrone, Olivenöl'], z4: ['Grießbrei mit Zimt', '500 ml Milch|60 g Grieß|2 EL Zucker|Zimt|1 Apfel'] };
const SCHRITTE = { z1: 'Nudeln kochen.|Pesto & halbierte Tomaten unterheben.|Mit Parmesan servieren.', z2: 'Kartoffeln & Lauch in Scheiben.|Schichten, mit Sahne übergießen.|Käse drauf, 40 Min bei 180°C.', z3: 'Linsen bissfest kochen, abkühlen.|Gemüse würfeln.|Alles mit Dressing mischen.', z4: 'Milch erhitzen, Grieß einrühren.|Quellen lassen.|Mit Zimt & Apfelspalten servieren.' };
export async function umziehen() {
  if (Z.wahl.umgezogen) return 0; let alt = []; try { alt = JSON.parse(localStorage.getItem('kz_recipes') || '[]'); } catch { /* unlesbar: bleibt liegen */ }
  let n = 0;
  for (const r of Array.isArray(alt) ? alt : []) {
    const b = BEISPIEL[r.id], ing = r.ing || [], steps = r.steps || []; if (b && r.name === b[0] && ing.join('|') === b[1] && steps.join('|') === SCHRITTE[r.id] && !r.img) continue;
    const bilder = []; if (r.img) try { const id = neueId(); await dateiRein(id, { blob: await (await fetch(r.img)).blob(), name: 'Foto.jpg', neu: Date.now() }); bilder.push(id); } catch { /* das Bild bleibt im alten Eintrag */ }
    const t = [r.name || 'Rezept', [r.cat, r.time, r.diff].filter(Boolean).join(' · '), ing.length ? '\nZutaten\n' + ing.join('\n') : '', steps.length ? '\nZubereitung\n' + steps.map((s, i) => `${i + 1}. ${s}`).join('\n') : ''].filter(Boolean).join('\n');
    Z.notizen.push({ id: 'kz-' + r.id, art: 'Notiz', t, tag: '', zeit: '', bilder, f: 'mint', neu: Date.now(), geaendert: Date.now(), rezept: { name: r.name || '', cat: r.cat || '', ing, steps } }); n++;
  }
  if (n && !await merke('notizen')) return 0; Z.wahl.umgezogen = Date.now(); await merke('wahl'); return n;
}

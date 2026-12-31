/* Was andere Apps an den Notizblock geben (nur Android, Plugin paket/android/java/EingangPlugin.java): Dateien kommen aufs Notizblatt, ein Text wird ein neuer Zettel, den man noch ansieht und selbst speichert. */
import { plugin } from './geraet.mjs';
import { toast } from './basis.mjs';
import { buehne } from './lage.mjs';
import { schreiben } from './notizen.mjs';
import { dateienRein } from './blatt.mjs';
async function hole() {
  const P = plugin('Eingang'); if (!P) return; let e; try { e = await P.hole(); } catch (f) { return console.warn(f); }
  if (e.zuGross) toast('Das war zu groß. Es gehen zusammen höchstens 40 MB.');
  if (e.dateien?.length) { buehne.geh('blatt'); await dateienRein(e.dateien.map((d) => new File([Uint8Array.from(atob(d.b64), (c) => c.charCodeAt(0))], d.name || 'Datei', { type: d.typ || '' }))); } else if (e.text?.trim()) { buehne.geh('notizen'); schreiben(null, { t: e.text.trim() }); }
}
/** Beim Start und jedes Mal, wenn während des Laufs etwas kommt */
export const eingangAn = () => { if (!plugin('Eingang')) return; addEventListener('nbeingang', hole); hole(); };

/* Die Dateien des Knotens (Sicherung der Kennung, Spore) schreiben die SBKIM-Module selbst über einen Verweis zum Herunterladen.
 * Zweierlei fehlt ihnen, und an den Modulen wird hier nichts geändert:
 *  - sie setzen die Schublade in den Dateinamen, und die trägt noch den alten Namen der App;
 *  - in der Android-App lädt ein solcher Verweis nichts herunter. Dort geht die Datei über den Speichern-Dialog.
 * Zurückgespielt wird nach dem Inhalt, nie nach dem Namen: alte Dateien gehen weiter. */
import { toast } from './basis.mjs';
import { plugin, speichern } from './geraet.mjs';

export const dateiName = (n) => String(n).replace(/^(sbkim-sicherung-)?kuechenzettel-/, '$1notizblock-');
const VERMERK = 'sbkim_backup_made_kuechenzettel', vermerk = () => { try { return localStorage.getItem(VERMERK); } catch { return null; } };

async function ablegen(url, name, vorher) {
  let ort = ''; try { ort = await speichern(await (await fetch(url)).blob(), name); } catch { /* unten gesagt */ }
  if (ort) return toast(`Gespeichert: ${name}`);
  if (/sicherung|backup/.test(name)) try { vorher === null ? localStorage.removeItem(VERMERK) : localStorage.setItem(VERMERK, vorher); } catch { /* nur ein Vermerk */ }
  toast('Nicht gespeichert');
}

document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[download]'); if (!a) return; const alt = a.download, neu = dateiName(alt); if (neu !== alt) a.download = neu;
  if (plugin('AppDatei')) { e.preventDefault(); ablegen(a.href, neu, vermerk()); }
  /* Das Fenster nennt den Namen gleich danach im Text. */
  if (neu !== alt) setTimeout(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.data.includes(alt)) w.currentNode.data = w.currentNode.data.replace(alt, neu); });
}, true);

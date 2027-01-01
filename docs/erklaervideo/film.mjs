// Was den Film beschreibt: Kennung, Titel, Kapitel. Aus den Zeitmarken der Aufnahme entsteht kapitel.json für die Videoseite.
import { KAPITEL } from './drehbuch.mjs';

export const KENNUNG = 'notizblock-erklaervideo';
export const TITEL = 'Notizblock · Erklärvideo';
export const FPS = 30;
const kennung = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');

// t liegt auf einem ganzen Bild, an dem die Karte des Kapitels ganz dasteht; dort setzt der Schnitt ein Schlüsselbild.
export function kapitelListe(F) {
  // Auf drei Stellen gerundet darf t nie VOR dem Bild liegen (4,8667 → 4,867 träfe erst das nächste): dann ein Bild weiter.
  const runde = t => { let k = Math.ceil(t * FPS - 1e-6); const r = () => +(k / FPS).toFixed(3); if (r() > k / FPS + 1e-9) k++; return r(); };
  const muss = n => { const t = F.marke(n); if (t == null) throw new Error('Zeitmarke fehlt: ' + n); return t; };
  return [{ id: 'titel', t: 0, titel: 'Titel' }, { id: kennung(KAPITEL[0]), t: runde(muss('punkt:1')), titel: KAPITEL[0] },
    ...KAPITEL.slice(1).map((k, i) => ({ id: kennung(k), t: runde(muss('kapitel:' + (i + 1)) + 0.1), titel: k })),
    { id: 'schluss', t: runde(muss('schluss')), titel: 'Schluss' }];
}

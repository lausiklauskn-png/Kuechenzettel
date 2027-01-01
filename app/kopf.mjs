/* Kopf, Werkzeugleiste, Seitenleiste. */
import { $, $$, esc, ic, iso, wann } from './basis.mjs';
import { Z, S, WERKZEUGE, TUN, buehne, merke, mikLage } from './lage.mjs';
import { da, titel, artZeichen } from './notizen.mjs';
import { tonFuer } from './einstellungen.mjs';
import { netzKnopf } from './internet.mjs';
import { geordnet } from './ziehen.mjs';
/** Die Knöpfe oben. Kommt mit einer neuen Fassung ein Werkzeug dazu, steht es von selbst hinten; herausgenommene bleiben draußen. Das Mikrofon („sprechen“) steht nur oben, wenn man es dort verankert hat. */
export function leiste() { const alle = Object.keys(WERKZEUGE).filter((x) => x !== 'sprechen' || mikLage() === 'oben'), l = Z.wahl.leiste; if (!l) return alle; return [...l.filter((x) => alle.includes(x)), ...alle.filter((x) => !l.includes(x) && (x === 'sprechen' || !Z.wahl.gezeigt?.[x]))]; }
export const faellig = () => { const d = new Date(), h = iso(d), u = d.toTimeString().slice(0, 5); return da().filter((n) => n.tag && !n.ok && (n.art === 'Erinnerung' ? n.tag < h || (n.tag === h && (n.zeit || '00:00') <= u) : n.tag === h)).sort((a, b) => (a.tag + a.zeit).localeCompare(b.tag + b.zeit)); };
export const BEREICHE = [['start', 'start', 'Start'], ['notizen', 'notiz', 'Alle Zettel'], ['papierkorb', 'muell', 'Papierkorb'], ['einstellungen', 'rad', 'Einstellungen']];
export function kopf() {
  const ton = tonFuer(S.ansicht); ['--k1', '--k2', '--k3', '--schrift', '--akz', '--fl'].forEach((n, i) => document.body.style.setProperty(n, ton[i]));
  $('#werkleiste').innerHTML = leiste().map((a) => { const w = WERKZEUGE[a]; return `<button type="button" class="werk" data-werk="${a}" data-a="geh" data-ziel="${a}" aria-label="${w.name}" title="${w.name}" aria-pressed="${S.ansicht === a}" style="--a:${w.farben[0]};--b:${w.farben[1]}"><span class="werk-kreis">${ic(w.zeichen)}</span><span class="werk-wort">${w.name}</span></button>`; }).join('');
  $('#werkleiste').style.setProperty('--zahl', leiste().length);
  const f = faellig(), g = $('#glockenknopf'); g.dataset.stand = f.length ? 'rot' : 'grau'; g.innerHTML = ic('glocke') + (f.length ? `<span class="gzahl">${f.length}</span>` : ''); g.setAttribute('aria-label', f.length ? `${f.length} fällig` : 'Erinnerungen, nichts fällig');
  document.body.classList.toggle('nav-zu', !Z.wahl.nav); const k = geordnet('nav', BEREICHE, (b) => b[0]).map(([z, i, t]) => `<button type="button" data-o="${z}" data-a="geh" data-ziel="${z}" ${S.ansicht === z ? 'aria-current="page"' : ''} title="${t}">${ic(i)}<span>${t}</span></button>`).join('');
  $('#nav').innerHTML = `<button type="button" class="navklapp" data-a="nav" aria-label="${Z.wahl.nav ? 'Leiste einklappen' : 'Leiste aufklappen'}">${ic(Z.wahl.nav ? 'zurueck' : 'weiter')}</button>${k}`; buehne.rand?.();
  netzKnopf(); $('#mikfrei').hidden = mikLage() !== 'frei'; kameraPassen();
}
/** Passen die Wörter unter den Knöpfen nicht mehr (große Systemschrift, schmaler Schirm), bleiben nur die Zeichen. */
export function leistePassen() { const l = $('#werkleiste'), k = [...l.children], r = () => l.getBoundingClientRect(); if (!k.length) return; l.classList.remove('eng'); l.classList.toggle('eng', k[0].getBoundingClientRect().left < r().left - 1 || k.at(-1).getBoundingClientRect().right > r().right + 1); }
/** Die Video-Kamera steht oben, solange sie dort nichts verdrängt, abschneidet oder umbricht; sonst steht „Erklärvideo“ unter „Alle Knöpfe“ (Klaus 01.01.2027). Gemessen wird der Kopf ohne sie und mit ihr. */
export function kameraPassen() {
  const b = document.body.classList, v = $('#videoplatz'), f = $('#fassung'), u = $('#update-fahne'), n = $('#kopf .name strong'), r = (e) => e.getBoundingClientRect(), reihe = (a, c) => Math.abs(r(a).top + r(a).bottom - r(c).top - r(c).bottom) < r(f).height;
  const mass = () => { leistePassen(); return { eng: $('#werkleiste').classList.contains('eng'), fahne: !u.hidden && reihe(u, f), name: n.scrollWidth - n.clientWidth, fassung: r(f).width, breit: document.documentElement.scrollWidth }; };
  b.add('kamera-unten'); const ohne = mass(); b.remove('kamera-unten'); const mit = mass();
  if (reihe(v, f) && r(v).right <= r(n.parentElement).right + 1 && mit.eng === ohne.eng && mit.fahne === ohne.fahne && mit.name <= ohne.name + 1 && mit.fassung >= ohne.fassung - 1 && mit.breit <= ohne.breit) return; b.add('kamera-unten'); leistePassen();
}
TUN.nav = () => { Z.wahl.nav = !Z.wahl.nav; merke('wahl'); kopf(); };
TUN.glocke = () => { const l = faellig(); $('#fensterort').innerHTML = ''; $('#menueort').innerHTML = `<div class="menuefl"><div role="dialog" aria-label="Erinnerungen"><div class="fkopf"><h2>${l.length ? 'Jetzt dran' : 'Nichts fällig'}</h2><button type="button" class="rund k" data-a="zu" aria-label="Schließen">${ic('zu')}</button></div>${l.length ? `<div class="liste">${l.map((n) => `<div class="zeile"><input type="checkbox" class="haken" data-ok="${n.id}" aria-label="Erledigt"><button type="button" class="mitte" data-a="zettel" data-id="${n.id}"><strong>${esc(titel(n))}</strong><small>${n.art} · ${wann(n)}</small></button>${ic(artZeichen(n.art))}</div>`).join('')}</div>` : ''}<div class="reihe"><button type="button" class="knopf hell" data-a="geh" data-ziel="kalender">Zum Kalender</button></div></div></div>`; };
/** Meldet, was gerade fällig geworden ist – nur solange die App offen ist. */
export async function laeuten(toast) {
  const neu = faellig().filter((n) => n.art === 'Erinnerung' && !n.gemeldet); if (!neu.length) return; for (const n of neu) n.gemeldet = Date.now(); merke('notizen'); kopf(); $('#glockenknopf').classList.add('laeutet');
  toast(neu.length === 1 ? `Erinnerung: ${titel(neu[0])}` : `${neu.length} Erinnerungen sind fällig.`, 'Ansehen', TUN.glocke);
  if (Z.wahl.melden && globalThis.Notification?.permission === 'granted') { const r = await navigator.serviceWorker?.getRegistration(); for (const n of neu) try { r ? await r.showNotification(titel(n), { body: wann(n), tag: n.id, icon: './icons/icon-192.png' }) : new Notification(titel(n), { body: wann(n), tag: n.id }); } catch (f) { console.warn(f); } }
}
export { $$, buehne };

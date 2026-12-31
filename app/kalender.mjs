/* Kalender: Tag bis Jahr, wie in der Privaten Akte. Er zeigt, was in den Notizen einen Tag hat. */
import { $, esc, ic, iso, plusTage, tagText, alsTag, fenster, zu, toast } from './basis.mjs';
import { Z, S, WERKZEUGE, ANSICHT, TUN, buehne, merke } from './lage.mjs';
import { da, titel, artZeichen, ablegen, erledigen, naechste } from './notizen.mjs';
import { amGeraet } from './kalender-geraet.mjs';
import { inKalender, icsLesen } from './kalender-tuer.mjs';
WERKZEUGE.kalender = { zeichen: 'kalender', name: 'Kalender', farben: ['#9a7bd6', '#5b3aa6'], ton: ['#cfc4f0', '#e0d8f6', '#eee9fa', '#35215f', '#6a45a8', '#ece7f8'] };
S.ktag = iso(new Date());
const LAENGE = { Tag: 1, Woche: 7, '2 Wochen': 14, '3 Wochen': 21 };
export const am = (t, l = da()) => l.filter((x) => x.tag && x.tag <= t && (x.bisTag || x.tag) >= t).sort((a, b) => (a.zeit || '').localeCompare(b.zeit || ''));
ANSICHT.kalender = () => {
  const art = Z.wahl.kalArt, d = S.kd, h = iso(new Date()), alle = da(); let s, n = LAENGE[art];
  if (art === 'Monat') { const e = new Date(d.getFullYear(), d.getMonth(), 1), v = (e.getDay() + 6) % 7; s = plusTage(-v, e); n = Math.ceil((v + new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()) / 7) * 7; } else s = art === 'Tag' ? d : plusTage(-((d.getDay() + 6) % 7), d);
  const zelle = (x) => { const t = iso(x), l = am(t, alle), v = art === 'Monat' ? 3 : 20; return `<button type="button" class="ktag ${x.getDay() ? '' : 'so'} ${art === 'Monat' && x.getMonth() !== d.getMonth() ? 'fremd' : ''} ${t === h ? 'heute' : ''} ${t === S.ktag ? 'wahl' : ''}" data-a="ktag" data-tag="${t}" aria-label="${x.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}, ${l.length} Einträge"><b>${x.getDate()}</b>${l.slice(0, v).map((e) => `<i class="${e.art === 'Erinnerung' ? 'e' : ''} ${e.ok ? 'ok' : ''}">${e.tag === t ? e.zeit : ''} ${esc(titel(e))}</i>`).join('')}${l.length > v ? `<small>+${l.length - v}</small>` : ''}</button>`; };
  const kopf = art === 'Jahr' ? d.getFullYear() : art === 'Tag' ? d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }) : art === 'Monat' ? d.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }) : `${s.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })} – ${plusTage(n - 1, s).toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const g = art === 'Jahr' ? `<div class="kjahr">${Array.from({ length: 12 }, (_, m) => { const k = `${d.getFullYear()}-${String(m + 1).padStart(2, '0')}`, z = alle.filter((x) => x.tag?.startsWith(k)).length; return `<button type="button" class="karte" data-a="kmonat" data-m="${m}"><strong>${new Date(d.getFullYear(), m, 1).toLocaleDateString('de-DE', { month: 'long' })}</strong><br><small>${z} ${z === 1 ? 'Eintrag' : 'Einträge'}</small></button>`; }).join('')}</div>`
    : art === 'Tag' ? '' : `<div class="kgitter">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((w) => `<span class="kwt">${w}</span>`).join('')}${Array.from({ length: n }, (_, i) => zelle(plusTage(i, s))).join('')}</div>`;
  const l = am(S.ktag, alle);
  return `<div class="wkopf"><h1>Kalender</h1><button type="button" class="knopf hell" data-a="kalverb">Verbinden</button><button type="button" class="knopf" data-a="neu" data-art="Termin">${ic('plus')}Termin</button></div><div class="kalwrap"><div class="kalarten">${[...Object.keys(LAENGE), 'Monat', 'Jahr'].map((k) => `<button type="button" class="chip" data-a="kalart" data-k="${k}" aria-pressed="${k === art}">${k}</button>`).join('')}</div><div><div class="kalkopf"><button type="button" class="rund k" data-a="kalgeh" data-n="-1" aria-label="Zurück">${ic('links')}</button><b>${kopf}</b><button type="button" class="chip" data-a="kalgeh" data-n="0">Heute</button><button type="button" class="rund k" data-a="kalgeh" data-n="1" aria-label="Weiter">${ic('weiter')}</button></div>${g}
  ${art === 'Jahr' ? '' : `<div class="abschnitt"><h2>${tagText(S.ktag)}</h2><div class="liste">${l.map((e) => `<div class="zeile">${e.art === 'Erinnerung' ? `<input type="checkbox" class="haken" data-ok="${e.id}" ${e.ok ? 'checked' : ''} aria-label="Erledigt">` : ic(artZeichen(e.art))}<button type="button" class="mitte ${e.ok ? 'ok' : ''}" data-a="zettel" data-id="${e.id}"><strong>${esc(titel(e))}</strong><small>${e.art}${e.zeit ? ` · ${e.zeit} Uhr` : ' · ganztägig'}${e.bisTag ? ` · bis ${tagText(e.bisTag)}` : ''}</small></button></div>`).join('') || '<p class="leer">Nichts eingetragen.</p>'}</div></div>`}</div></div>`;
};
TUN.kalart = (e) => { Z.wahl.kalArt = e.dataset.k; if (e.dataset.k !== 'Jahr') S.kd = alsTag(S.ktag); merke('wahl'); buehne.zeig(); };
TUN.ktag = (e) => { S.ktag = e.dataset.tag; S.kd = alsTag(S.ktag); buehne.zeig(); };
TUN.kmonat = (e) => { S.kd = new Date(S.kd.getFullYear(), +e.dataset.m, 1); S.ktag = iso(S.kd); Z.wahl.kalArt = 'Monat'; merke('wahl'); buehne.zeig(); };
TUN.kalgeh = (e) => { const n = +e.dataset.n, k = S.kd, a = Z.wahl.kalArt; S.kd = !n ? new Date() : a === 'Monat' ? new Date(k.getFullYear(), k.getMonth() + n, 1) : a === 'Jahr' ? new Date(k.getFullYear() + n, 0, 1) : plusTage(n * LAENGE[a], k); const h = new Date(); if (a !== 'Jahr' || !n) S.ktag = iso(a === 'Monat' && S.kd.getMonth() === h.getMonth() && S.kd.getFullYear() === h.getFullYear() ? h : S.kd); buehne.zeig(); };
document.addEventListener('change', (e) => { const k = e.target.dataset.ok; if (k) erledigen(Z.notizen.find((x) => x.id === k), e.target.checked); });

TUN.kalverb = () => amGeraet() ? TUN.kalgeraet() : fenster('Kalender verbinden', `<p>Im Browser geht das über eine Kalenderdatei. Dein Tablet erinnert dich dann auch, wenn der Notizblock zu ist.</p><div class="reihe"><button type="button" class="knopf" data-a="kalraus">In den Kalender des Geräts</button><button type="button" class="knopf hell" data-a="kalrein">Kalenderdatei einlesen</button></div><p class="klein">Hinaus gehen alle offenen Termine und Erinnerungen ab heute. Einlesen kannst du eine .ics-Datei, die dein Kalender ausgibt.</p>`);
TUN.kalraus = () => { zu(); inKalender(naechste()); };
TUN.kalrein = () => $('#icsdatei').click();
$('#icsdatei').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const { termine, serien } = icsLesen(await f.text()); let neu = 0, anders = 0;
  for (const t of termine) { if (/@notizblock$/.test(t.uid)) continue; const da_ = Z.notizen.find((n) => (t.uid ? n.uid === t.uid && (!n.uidTag || n.uidTag === t.tag || termine.filter((x) => x.uid === t.uid).length === 1) : !n.weg && n.t === t.t && n.tag === t.tag && n.zeit === t.zeit));
    if (!da_) { ablegen({ art: 'Termin', ...t, uidTag: t.tag }); neu++; } else if (!da_.weg && (da_.t !== t.t || da_.tag !== t.tag || da_.zeit !== t.zeit)) { ablegen({ ...da_, ...t, uidTag: t.tag }); anders++; } }
  zu(); buehne.zeig(); toast(!termine.length ? 'In dieser Datei steht kein Termin.' : `${neu} neu, ${anders} geändert.${serien ? ` ${serien} ${serien === 1 ? 'wiederkehrender Termin steht' : 'wiederkehrende Termine stehen'} nur am ersten Tag.` : ''}`);
});

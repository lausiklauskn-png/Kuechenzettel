/* Die Liste unter dem Kalender, nach „Mein Kalender“ der Familienakte (dort app/mein-kalender.tsx): „+ Termin“ öffnet ein kleines Formular an Ort und Stelle, jede Zeile hat
 * Erledigt, Ändern, Löschen und Ansehen, darunter Überfälliges und drei Kästchen. */
import { $, esc, ic, iso, plusTage, tagText, alsTag, toast, wann } from './basis.mjs';
import { Z, S, TUN, FORMULAR, buehne, merke } from './lage.mjs';
import { titel, ablegen, wegwerfen, endeMit } from './notizen.mjs';
import { hoeren, hoerAuf } from './sprechen.mjs';
import { MITNEHMEN } from './internet.mjs';
import { famUnter, famHaken, famFach, famFeld, famGetippt } from './familie-teil.mjs';
import { FARBEN, farbeVon, KURZ, SCHNELL, VORGABE, MAX_TAGE, HOECHSTENS, wahlName, ordnen } from './erinnern.mjs';

const kurz = (t) => alsTag(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }), bis = (n) => (n.bisTag > n.tag ? n.bisTag : n.tag), heute = () => iso(new Date());
/** Ein Termin ist nach seinem letzten Tag vorbei, nie überfällig; eine Erinnerung bleibt fällig, bis sie erledigt ist. */
const fertig = (n) => !!n.ok || (n.art !== 'Erinnerung' && bis(n) < heute());
const tage = (a, b) => Math.round((alsTag(b) - alsTag(a)) / 864e5);

/* ---------- Eine Zeile ---------- */
export function zeile(n) {
  const auf = S.kauf === n.id, mehr = bis(n) > n.tag, [, ...text] = n.t.split('\n'), K = Z.wahl.geraetekal, er = n.fam ? [] : n.er || (n.art === 'Erinnerung' ? ['0m'] : K && !n.geraet ? K.erinnern || VORGABE : []), k = (a, i, t, m = '') => `<button type="button" class="kzk${m}" data-a="${a}" data-id="${n.id}" aria-label="${esc(`${t}: ${titel(n)}`)}" title="${t}">${ic(i)}</button>`;
  const dazu = famUnter(n), unter = [n.fam ? `von ${n.fam.von}` : n.art, mehr ? `${tage(n.tag, bis(n)) + 1} Tage` : '', er.length ? er.map(wahlName).join(', ') : '', n.geraet || K?.eintraege?.[n.id] ? 'im Kalender' : ''].filter(Boolean).join(' · ');
  return `<div class="zeile kzeile${fertig(n) ? ' fertig' : ''}${auf ? ' auf' : ''}${dazu ? ' mitfam' : ''}" data-eintrag="${n.id}" style="--f:${farbeVon(n)}"><span class="kwann">${kurz(n.tag)}<small>${mehr ? `bis ${kurz(bis(n))}` : n.zeit ? n.zeit + (n.endeZeit ? `–${n.endeZeit}` : '') : ''}</small></span>
  <button type="button" class="mitte ${n.ok ? 'ok' : ''}" data-a="kauf" data-id="${n.id}" aria-expanded="${auf}"><strong>${esc(titel(n))}</strong><small>${auf ? `${esc(wann(n))}${mehr ? ` bis ${tagText(bis(n))}` : n.endeZeit ? ` bis ${n.endeZeit}` : ''} · ` : ''}${esc(unter)}${n.ok ? ' · erledigt' : ''}</small>${auf && text.length ? `<span class="ktext">${esc(text.join('\n'))}</span>` : ''}</button>
  <span class="kknoepfe">${n.fam ? '' : `${n.ok ? k('kok', 'rueck', 'Wieder öffnen') : k('kok', 'kreis', 'Als erledigt markieren')}${k('kaendern', 'stift', 'Ändern')}${k('kweg', 'muell', 'Löschen', ' rot')}`}${k('kauf', 'auge', auf ? 'Zuklappen' : 'Ganz ansehen')}</span>${dazu}</div>`;
}
const finde = (id) => Z.notizen.find((n) => n.id === id);
TUN.kauf = (e) => { S.kauf = S.kauf === e.dataset.id ? '' : e.dataset.id; buehne.zeig(); };
TUN.kok = (e) => { const n = finde(e.dataset.id), setze = (ja) => { n.ok = ja; n.geaendert = Date.now(); merke('notizen'); buehne.zeig(); }; setze(!n.ok); if (n.ok) toast(`Erledigt: ${titel(n)}`, 'Rückgängig', () => setze(false)); };
TUN.kweg = (e) => wegwerfen(finde(e.dataset.id));

/* ---------- Überfälliges und die drei Kästchen ---------- */
export function ueberfaellig(alle, v, b) { const l = alle.filter((n) => n.tag && !fertig(n) && bis(n) < heute() && !(n.tag <= b && bis(n) >= v)); return l.length ? `<details class="kfaellig" data-klapp="faellig" ${S.kklapp?.has('faellig') ? 'open' : ''}><summary>Überfällig (${l.length})</summary><div class="liste">${l.map(zeile).join('')}</div></details>` : ''; }
export function kaesten(alle) {
  const offen = alle.filter((n) => n.tag && !fertig(n)), h = heute(), in7 = iso(plusTage(7)), l = [['faellig', 'Überfällig', offen.filter((n) => bis(n) < h)], ['bald', 'Bald fällig', offen.filter((n) => bis(n) >= h && n.tag <= in7)], ['alle', 'Offen', offen]];
  return `<div class="kkaesten">${l.map(([k, t, x]) => `<button type="button" data-a="kliste" data-k="${k}" aria-pressed="${S.kliste === k}"><b>${x.length}</b><small>${t}</small></button>`).join('')}</div>`;
}

/* ---------- Das Formular ---------- */
const chips = (l, wahl, a) => l.map((w) => `<button type="button" class="chip" data-a="${a}" data-w="${w}" aria-pressed="${wahl.includes(w)}">${wahlName(w)}</button>`).join('');
/** Schnellwahl, jede gewählte andere und „weitere …“ */
export function erinnerungsWahl(wahl, a, schnell = SCHNELL) { const alle = [...new Set([...schnell, ...wahl])], rest = ['7d', '2d', '1d', 'tag9', ...KURZ, ...Array.from({ length: MAX_TAGE }, (_, i) => `${i + 1}d`)].filter((w, i, l) => l.indexOf(w) === i && !alle.includes(w)); return `<span class="chips">${chips(alle, wahl, a)}<select class="chip weitere" data-weitere="${a}" aria-label="Weitere Erinnerung"><option value="">weitere …</option>${rest.map((w) => `<option value="${w}">${wahlName(w)}</option>`).join('')}</select></span>`; }
document.addEventListener('change', (e) => { const a = e.target.dataset?.weitere; if (a && e.target.value) TUN[a]({ dataset: { w: e.target.value } }); });
const farben = (f) => `<span class="kfarben" role="group" aria-label="Farbe">${FARBEN.map(([id, name, c]) => `<button type="button" data-a="kfarbe" data-f="${id}" aria-pressed="${f === id}" aria-label="${name}" title="${name}" style="--c:${c}"></button>`).join('')}</span>`;
export function formular() {
  const F = S.kform; if (!F) return ''; const n = F.id && finde(F.id), K = Z.wahl.geraetekal, ziel = n?.geraet ? 'Steht im Kalender des Geräts und ändert sich dort mit.' : K ? `Geht auch in: ${K.name}` : 'Nur in der App (kein Kalender verbunden)';
  return `<form class="kform" data-form="kform"><div class="chips"><button type="button" class="chip" data-a="kart" data-k="Termin" aria-pressed="${F.art === 'Termin'}">Termin</button><button type="button" class="chip" data-a="kart" data-k="Erinnerung" aria-pressed="${F.art === 'Erinnerung'}">Erinnerung</button></div>
  <label>Woran erinnern<span class="kfeld"><input class="feld" name="titel" id="kftitel" autocomplete="off" placeholder="z. B. Arzt anrufen" value="${esc(F.titel)}"><button type="button" class="nk" data-a="kfmik" aria-label="Sprechen" title="Sprechen">${ic('mikro')}</button></span></label>
  <div class="kvonbis"><label>Tag<input class="feld" type="date" name="tag" value="${F.tag}" required></label><label>Von, Uhrzeit<input class="feld" type="time" name="zeit" value="${F.zeit}"></label><label>Bis, Uhrzeit<input class="feld" type="time" name="endeZeit" value="${F.endeZeit}"></label><label>Bis Tag (mehrere Tage)<input class="feld" type="date" name="bisTag" min="${iso(plusTage(1, alsTag(F.tag || heute())))}" value="${F.bisTag}"></label></div>
  <div class="kfeldname">Farbe${farben(F.farbe)}</div>${n?.geraet ? '' : `<div class="kfeldname">Erinnern${erinnerungsWahl(F.er, 'kfer', [...KURZ, '1d'])}</div>`}${famHaken(F, n)}
  <p class="klein">${esc(ziel)}</p><div class="reihe"><button class="knopf">${n ? 'Speichern' : 'Eintragen'}</button><button type="button" class="knopf hell" data-a="kfzu">Abbrechen</button>${n ? `<button type="button" class="wort rechts" data-a="zettel" data-id="${n.id}">Text und Fotos</button>` : ''}</div></form>`;
}
const zeigen = (feld) => { buehne.zeig(); const f = $('.kform'); f?.scrollIntoView({ block: 'nearest' }); if (feld) $('#kftitel')?.focus({ preventScroll: true }); };
TUN.kneu = (e) => { const art = e.dataset.art || 'Termin'; S.kvoll = false; S.kform = { art, titel: '', tag: S.ktag, zeit: '', endeZeit: '', bisTag: '', farbe: '', familie: '', er: art === 'Erinnerung' ? ['0m'] : ['15m'] }; zeigen(true); };
TUN.kaendern = (e) => { const n = finde(e.dataset.id), K = Z.wahl.geraetekal; S.kvoll = false; S.kform = { id: n.id, art: n.art === 'Erinnerung' ? 'Erinnerung' : 'Termin', titel: n.t.split('\n')[0], tag: n.tag, zeit: n.zeit, endeZeit: n.endeZeit || '', bisTag: n.bisTag || '', farbe: n.farbe || '', familie: famFach(n), er: n.er || (n.art === 'Erinnerung' ? ['0m'] : K?.erinnern || VORGABE) }; zeigen(true); };
TUN.kfzu = () => { hoerAuf(); S.kform = null; buehne.zeig(); };
/* Was getippt ist, steht in S.kform: so überlebt es das Neuzeichnen. */
document.addEventListener('input', (e) => { const f = e.target.closest?.('.kform'); if (!f || !S.kform || !e.target.name) return; const F = S.kform, war = F[e.target.name]; F[e.target.name] = e.target.value;
  /* Beginnt es später, endet es auch später. */ if (e.target.name === 'zeit' && war && F.zeit && F.endeZeit) { const x = endeMit({ ...F, zeit: war }, F.tag, F.zeit); if (x) { f.endeZeit.value = F.endeZeit = x.endeZeit; f.bisTag.value = F.bisTag = x.bisTag; } } if (e.target.name === 'tag' && war && F.tag && F.bisTag > war) f.bisTag.value = F.bisTag = iso(plusTage(tage(war, F.tag), alsTag(F.bisTag))); });
TUN.kart = (e) => { S.kform.art = e.dataset.k; if (!S.kform.id) S.kform.er = e.dataset.k === 'Erinnerung' ? ['0m'] : ['15m']; buehne.zeig(); };
TUN.kfarbe = (e) => { S.kform.farbe = S.kform.farbe === e.dataset.f ? '' : e.dataset.f; for (const b of e.parentElement.children) b.setAttribute('aria-pressed', b.dataset.f === S.kform.farbe); };
TUN.kfer = (e) => { const l = new Set(S.kform.er); if (!l.delete(e.dataset.w)) l.add(e.dataset.w); S.kform.er = ordnen([...l]).slice(0, HOECHSTENS); buehne.zeig(); };
TUN.kfmik = (e) => hoeren($('#kftitel'), e);
FORMULAR.kform = () => {
  hoerAuf(); const F = S.kform, t = $('#kftitel').value.trim(); if (!t) { $('#kftitel').focus(); return toast('Bitte eintragen, woran erinnert werden soll.'); } if (!F.tag) return toast('Welcher Tag?');
  const alt = F.id && finde(F.id), bisTag = F.bisTag > F.tag ? F.bisTag : '', d = { art: F.art, t: [t, ...(alt ? alt.t.split('\n').slice(1) : [])].join('\n'), tag: F.tag, zeit: F.zeit, bisTag, endeZeit: F.zeit && (bisTag || F.endeZeit > F.zeit) ? F.endeZeit : '', farbe: F.farbe, ...famFeld(F, alt), ...(alt?.geraet ? {} : { er: F.er }) };
  const war = famFach(alt); S.kform = null; const n = ablegen(alt ? { id: alt.id, ...d } : d, { fest: true }); famGetippt(n, war); S.ktag = n.tag; S.kd = alsTag(n.tag); S.kliste = 'tag'; buehne.zeig(); toast(`${alt ? 'Geändert' : 'Eingetragen'}: ${titel(n)} – ${wann(n)}`);
};
/* Beim Umschalten des Internets lädt die App neu; ein offenes Formular kommt mit. */
MITNEHMEN.kform = () => S.kform; export const formularZurueck = (F) => { if (F) S.kform = F; };

/* ---------- Die Liste höher oder niedriger ziehen ---------- */
document.addEventListener('pointerdown', (e) => {
  const g = e.target.closest?.('[data-klgriff]'); if (!g || e.button) return; e.preventDefault(); e.stopPropagation(); const l = $('#kliste'), y = e.clientY, h0 = l.getBoundingClientRect().height; g.setPointerCapture(e.pointerId); g.classList.add('zieht'); let h = 0;
  const zug = (x) => { h = Math.max(120, Math.round(h0 + x.clientY - y)); l.style.maxHeight = h + 'px'; l.style.minHeight = Math.min(h, l.scrollHeight) + 'px'; }, los = () => { g.removeEventListener('pointermove', zug); g.classList.remove('zieht'); l.style.minHeight = ''; if (h) { Z.wahl.kalListe = h; merke('wahl'); } };
  g.addEventListener('pointermove', zug); g.addEventListener('pointerup', los, { once: true }); g.addEventListener('pointercancel', los, { once: true });
}, true);
document.addEventListener('dblclick', (e) => { if (e.target.closest?.('[data-klgriff]')) { delete Z.wahl.kalListe; merke('wahl'); buehne.zeig(); } });

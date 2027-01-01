/* Familientermine, das Sichtbare: der Haken „Familie“ am Termin, „Wer bist du?“, Passt und Passt nicht, die Termine der anderen im Kalender. Vorlage: Familienakte app/familie-teil.tsx.
 * Speicher, Netz und Regeln stehen in app/familie.mjs; geladen wird das erst, wenn etwas verbunden ist oder jemand den Haken antippt. S.fam ist der zuletzt gelesene Stand.
 * Ein Termin der anderen ist nur Anzeige: kein Zettel, keine Erinnerung, nicht im Kalender des Geräts, nicht in der Sicherung. */
import { $, esc, fenster, zu, toast, alsTag, iso } from './basis.mjs';
import { Z, S, TUN, FORMULAR, buehne } from './lage.mjs';
import { titel, ablegen } from './notizen.mjs';
import { brauchtInternet, internetAn } from './internet.mjs';
import { TAG_UHR } from './erinnern.mjs';
const F = async () => (await import('./abgleich.mjs')).familie;
export const uid = (n) => `${n.id}@notizblock`, kopfzeile = titel;
/** Aus dem Kalender des Geräts geholt: die Nummer gilt nur dort. „Andere Fassung“ eines Zettels (Kennung mit ~): zwei Geräte hatten ihn zugleich geändert, geteilt ist nur der eine. */
export const teilbar = (n) => !n.geraet && !n.id.includes('~');
/** Haken gesetzt und gültig */
export const frei = (n) => n.familie?.frei === true && teilbar(n) && !n.weg && n.art === 'Termin' && !!n.tag;
/** Fach der Gruppe, der der Haken gilt; leer = kein Haken */
export const famFach = (n) => (n?.familie?.frei && n.familie.fach) || '';
const namen = (l) => l.map((p) => p.name).join(', '), teilen = (l) => `${namen(l) || 'Jemand'} ${l.length > 1 ? 'teilen' : 'teilt'}`;

/* ---------- Im Kalender ---------- */
/** Die Termine der anderen, in der Form eines Zettels. Gibt es den Zettel hier selbst (zwei Menschen mit denselben Zetteln), steht er schon da. */
export function fremde() { const l = S.fam?.termine; if (!l?.length) return []; const hier = new Set(Z.notizen.map(uid)); return l.filter((x) => !x.meiner && !hier.has(x.uid)).map((x) => ({ zeit: '', bisTag: '', endeZeit: '', ...x.termin, id: `familie:${x.uid}`, art: 'Termin', t: x.termin.titel, kf: '#6b5bb5', fam: x })); }
const glatt = (t) => String(t || '').toLocaleLowerCase('de').replace(/\s+/g, '');
/** Steht derselbe Termin schon im Kalender des Geräts (gemeinsamer Google-Kalender), zeigt die App ihn einmal: den mit den Knöpfen. Ohne Uhrzeit trägt der Notizblock ihn dort um 9 Uhr ein. */
export function mitFamilie(l) { const f = fremde(); if (!f.length) return l; const da = new Set(f.flatMap((x) => (x.zeit ? [x.zeit] : ['', TAG_UHR]).map((z) => `${glatt(x.t)}|${x.tag}|${z}`))); return [...l.filter((n) => !n.geraet || !da.has(`${glatt(titel(n))}|${n.tag}|${n.zeit || ''}`)), ...f]; }
const antwort = (a) => `${a.name}: ${a.gilt ? `${a.wort === 'passt' ? 'passt' : 'passt nicht'}${a.satz ? ` („${a.satz}“)` : ''}` : 'noch keine Antwort auf die Änderung'}`;
/** Die Zeile unter einem Eintrag: am eigenen, wer geantwortet hat; an dem eines anderen die Knöpfe */
export function famUnter(n) {
  const s = S.fam; if (!s?.bereit) return ''; if (n.fam) return wahl(n.fam, s.ich.pid); if (!frei(n)) return '';
  if (s.haengt.includes(uid(n))) return `<div class="famunter" data-fam="haengt">Auf einem anderen Gerät zurückgenommen · <button type="button" class="wort" data-a="famwieder" data-id="${n.id}">Wieder zeigen</button></div>`;
  const t = s.termine.find((x) => x.meiner && x.uid === uid(n)), l = t ? Object.values(t.antworten) : [], vorbei = (n.bisTag || n.tag) < iso(new Date());
  const m = n.familie.marke, fest = t || eben.has(uid(n)) || s.getippt.includes(uid(n)) || m?.von === s.ich.pid;   /* fest: steht dort als meiner oder geht von hier aus hinaus */
  if (famFach(n) === s.fach && !fest && (s.gezeigt.includes(uid(n)) || s.leute.some((p) => p.pid === m?.von))) return '';   /* der Termin eines anderen, der dieselben Zettel führt */
  if (famFach(n) !== s.fach || !fest) return vorbei ? '' : `<div class="famunter" data-fam="ungezeigt">Die Familiengruppe sieht ihn nicht · <button type="button" class="wort" data-a="famwieder" data-id="${n.id}" data-fach="${s.fach}">Zeigen</button></div>`; if (!t && vorbei) return '';
  return `<div class="famunter" data-fam="meiner">Familie · ${esc(l.length ? l.map(antwort).join(' · ') : !t || s.wartet ? 'noch nicht hinausgegangen' : 'noch keine Antwort')}</div>`;
}
function wahl(x, ich) {
  const meine = x.antworten[ich], g = meine?.gilt ? meine : null, andere = Object.entries(x.antworten).filter(([p]) => p !== ich).map(([, a]) => antwort(a)), k = (w, t) => `<button type="button" class="chip" data-a="famantwort" data-uid="${x.uid}" data-k="${w}" aria-pressed="${g?.wort === w}">${t}</button>`, offen = S.famsatz?.uid === x.uid;
  return `<div class="famunter" data-fam="wahl"><span class="chips">${k('passt', 'Passt')}${k('passt-nicht', 'Passt nicht')}</span>${offen ? `<form data-form="famsatz" data-uid="${x.uid}"><input class="feld" name="satz" maxlength="200" value="${esc(S.famsatz.t)}" placeholder="Warum? (muss nicht)" aria-label="Kurzer Satz dazu" autocomplete="off"><button class="knopf hell klein">Senden</button></form>` : g?.satz ? `<span>„${esc(g.satz)}“</span>` : ''}${andere.length ? `<span>${esc(andere.join(' · '))}</span>` : ''}</div>`;
}
const gemerkt = () => { if (!internetAn()) toast('Gemerkt. Es geht hinaus, sobald das Internet für die App an ist.'); };
TUN.famantwort = async (e) => { const { uid: u, k } = e.dataset, M = await F(), x = S.fam.termine.find((t) => t.uid === u), a = x?.antworten[S.fam.ich.pid]; S.famsatz = k === 'passt' ? null : { uid: u, t: a?.gilt && a.wort === k ? a.satz || '' : '' }; if (!(k === 'passt-nicht' && a?.gilt && a.wort === k)) await M.antworten(u, k); buehne.zeig(); gemerkt(); };
document.addEventListener('input', (e) => { if (S.famsatz && e.target.closest?.('[data-form=famsatz]')) S.famsatz.t = e.target.value; });
FORMULAR.famsatz = async (f) => { const t = f.satz.value, u = f.dataset.uid; S.famsatz = null; await (await F()).antworten(u, 'passt-nicht', t); buehne.zeig(); gemerkt(); };
/** „Zeigen“: der Termin gilt ab jetzt dieser Gruppe, die Marke der anderen zählt hier nicht. „Wieder zeigen“: er galt ihr schon. */
TUN.famwieder = async (e) => { const { id, fach } = e.dataset; const n = fach && Z.notizen.find((x) => x.id === id); if (n) ablegen({ id, tag: n.tag, zeit: n.zeit, familie: { frei: true, fach } }, { fest: true }); await (await F()).getippt(uid({ id })); buehne.zeig(); };
/** Das Ja galt dem früheren Portemonnaie. Das neue teilen vielleicht andere Leute. */
const heftSatz = (s) => { const k = (w, t) => ` <button type="button" class="wort" data-a="famheftneu" data-k="${w}" data-fach="${s.heftFrage}" data-war="${s.fach}">${t}</button>`; return `Dein Portemonnaie ist neu verbunden. Sollen alle, die es teilen, deine Familiengruppe${s.leute.length ? ` (${esc(namen(s.leute))})` : ''} und ihre Termine sehen?${k('ja', 'Ja')}${k('nein', 'Nein')}`; };
TUN.famheftneu = async (e) => { const { k, fach, war } = e.dataset; await (await F()).heftAntwort(fach, k === 'ja', war); buehne.zeig(); };
/** Eine offene Frage steht unter der Liste, nie über dem Kalenderbild. */
export function famFrage() {
  const s = S.fam, k = (a, t, fach = '') => ` <button type="button" class="wort" data-a="${a}" data-fach="${fach}">${t}</button>`; if (!s) return ''; const satz = s.wer ? `${esc(teilen(s.leute))} Familientermine mit dir.${k('famauf', 'Ansehen')}${k('famnein', 'Nein')}` : s.angebot ? `${s.bereit ? `${s.angebot.akte ? 'Im gemeinsamen Portemonnaie' : 'Auf deinem anderen Gerät'} steht eine andere Familiengruppe${s.angebot.leute.length ? ` (${esc(namen(s.angebot.leute))})` : ''}.` : `${esc(teilen(s.angebot.leute))} Familientermine mit dir.`}${k('famauf', s.bereit ? 'Wechseln' : 'Ansehen')}${k('famnein', 'Nein', s.angebot.fach)}` : s.heftFrage ? heftSatz(s) : s.beendet ? `Die Familiengruppe wurde beendet. Die Termine bleiben hier stehen, neue gehen nicht mehr hin und her.${k('famauf', 'Neu beginnen')}` : '';
  return satz ? `<p class="famfrage" role="status">${satz}</p>` : '';
}
TUN.famnein = async (e) => { const M = await F(), { fach } = e.dataset; if (fach) await M.ablehnen(fach); else if (S.fam.wer) await M.verlassen(); buehne.zeig(); };

/* ---------- Der Haken im Formular (app/kalender-liste.mjs) ---------- */
/* S.kform.familie: das Fach der Gruppe, der der Termin gelten soll, leer = kein Haken */
const meins = (form) => !!form.familie && !!S.fam?.bereit && form.familie === S.fam.fach;
export const famHaken = (form, n) => (form.art !== 'Termin' || (n && !teilbar(n)) ? '' : `<label class="famhaken"><input type="checkbox" data-famhaken ${meins(form) ? 'checked' : ''}><span>Familie${S.fam?.bereit ? ` (${esc(namen(S.fam.leute) || 'noch niemand sonst')})` : ''}${form.familie && !meins(form) ? ' – gilt bisher einer anderen Gruppe' : ''}</span></label>`);
document.addEventListener('change', (e) => {
  if (!e.target.matches?.('[data-famhaken]') || !S.kform) return; const an = e.target.checked; if (!an || S.fam?.bereit) { const war = S.kform.familie; S.kform.familie = an ? S.fam.fach : ''; if (war && war !== S.fam.fach) buehne.zeig(); return; }
  e.target.checked = false; famAuf(() => { if (S.kform) { S.kform.familie = S.fam.fach; buehne.zeig(); } });   /* erst muss feststehen, wer es sieht */
});
/** Was das Formular am Zettel merkt; `alt`: der Zettel vorher. Die Marke gehört zu ihrer Gruppe und geht mit ihr. */
export const famFeld = (form, alt) => { const fach = form.art === 'Termin' && !(alt && !teilbar(alt)) ? form.familie : '', f = alt?.familie; return fach ? { familie: f?.fach === fach ? { ...f, frei: true } : { frei: true, fach } } : f ? { familie: { ...f, frei: false } } : {}; };
const eben = new Set();   /* getippt, aber noch nicht gespeichert */
/** Nach dem Speichern: der Haken ist eben hier getippt worden. */
export const famGetippt = async (n, war) => { if (famFach(n) === war) return; const u = uid(n); eben.add(u); try { await (await F()).getippt(u); } finally { eben.delete(u); } };

/* ---------- Fenster: verbinden, beitreten oder beginnen ---------- */
let dann = null;
export async function famAuf(fertig) { if (!brauchtInternet('Termine mit der Familie zu teilen')) return; await (await F()).neu(false); dann = fertig || null; anders = false; weiter = ''; name = ''; fensterAuf(); }
const HILFE = `<details class="famhilfe"><summary>Was sehen die anderen?</summary><p>Setzt du an einem Termin den Haken „Familie“, sehen ihn die anderen in ihrem Kalender, mit deinem Namen. Sie tippen auf „Passt“ oder „Passt nicht“, und du siehst es an deinem Termin.</p><p>Hinaus gehen nur die erste Zeile des Termins, Tag, Uhrzeit, dein Name und die Antworten. Alles ist verschlüsselt, der Server kann es nicht lesen. Was ohne Haken ist, geht nie hinaus.</p><p>Änderst du Titel, Tag oder Uhrzeit, gelten alte Antworten nicht mehr. Termine der anderen stehen nur in der App und erinnern nicht.</p><p>Einzeln herausnehmen lässt sich niemand. Was jemand schon bekommen hat, behält er.</p></details>`;
const werBistDu = (leute, name = '') => `<p><strong>Wer bist du?</strong></p>${leute.length ? `<div class="chips gross">${leute.map((p) => `<button type="button" class="chip" data-a="famich" data-pid="${p.pid}">${esc(p.name)}</button>`).join('')}</div>` : ''}<form class="tform" data-form="famname"><label>${leute.length ? 'Jemand Neues' : 'Dein Name, so sehen ihn die anderen'} <input class="feld" name="name" maxlength="60" autocomplete="given-name" value="${esc(name)}"></label><div class="reihe"><button class="knopf${leute.length ? ' hell' : ''}">Weiter</button></div></form>`;
/** Vor jedem Wechsel, mit Namen. Auch app/tresor.mjs fragt damit nach den vier Ziffern. */
export const wechselSatz = (bisher) => `<strong>Du bist schon in einer Gruppe${bisher.length ? ` mit ${esc(bisher.join(', '))}` : ''}.</strong> Wechselst du, sehen sie neue Termine von dir nicht mehr, und du ihre nicht. Deine Termine zeigst du der neuen Gruppe einzeln.`;
let anders = false, weiter = '';   /* „Ich bin jemand anderes“ · an der verlassenen Gruppe: „zurueck“ oder „neu“ getippt */
/** Was das Fenster gerade fragt. Ausgeführt wird genau das: kommt beim Tippen eine andere Gruppe an, zeigt sich das Fenster neu, statt still einer beizutreten, deren Namen nie darin standen. */
let gezeigt = null, name = '';
const frageJetzt = () => { const s = S.fam, z = !s.angebot && s.zurueck && !weiter, a = s.angebot || (z || weiter === 'zurueck' ? s.zurueck : null), ich = anders || s.wer; return { art: ich ? 'ich' : z ? 'zurueck' : a ? 'angebot' : s.kann ? 'neu' : 'erst', war: s.fach, akte: s.akte, leute: ich ? s.leute : a?.leute || [], angebot: ich ? null : a }; }, siegel = (b) => JSON.stringify([b.art, b.war, b.art === 'neu' ? b.akte : '', b.angebot && [b.angebot.fach, b.angebot.akte], b.leute.map((p) => [p.pid, p.name])]);
/** → true, wenn noch gilt, was im Fenster steht; sonst steht es mit den neuen Namen da */
async function giltNoch() { const b = gezeigt; await (await F()).neu(false); if (gezeigt !== b) return false; if (siegel(frageJetzt()) === siegel(b)) return true; fensterAuf(true); return false; }
function fensterAuf(geaendert = false) {
  const s = S.fam; if (!s.bereit) anders = false; if (s.bereit && !s.angebot && !anders) { dann = null; zu(); return buehne.zeig(); } gezeigt = frageJetzt(); const { art, angebot: a } = gezeigt, h = art === 'ich' ? werBistDu(s.leute, name) : art === 'zurueck' ? `<p>Dieses Gerät ist nicht in der Gruppe${a.leute.length ? ` mit ${esc(namen(a.leute))}` : ''}. Möchtest du dazu?</p><div class="reihe"><button type="button" class="knopf" data-a="famzurueck" data-k="zurueck">Ja, dazu</button><button type="button" class="knopf hell" data-a="famzurueck" data-k="neu">Neue Gruppe beginnen</button></div>` : a ? `<p>${esc(teilen(a.leute))} Termine${a.akte ? ', über euer gemeinsames Portemonnaie' : '. Auf deinem anderen Gerät ist diese Gruppe eingestellt'}.</p>${s.bereit ? `<p data-famwechsel>${wechselSatz(s.leute.map((p) => p.name))}</p>` : ''}${werBistDu(a.leute, name)}`
    : !s.kann ? `<p>Verbinde zuerst deine Geräte, oder lass dir von jemandem aus der Familie vier Ziffern geben.</p><div class="reihe"><button type="button" class="knopf" data-a="famdazu">Vier Ziffern eingeben</button><button type="button" class="knopf hell" data-a="zutresor">Geräte verbinden</button></div>` : werBistDu([], name || s.ich?.name);
  fenster('Familie', `${geaendert ? '<p class="warn" role="status" data-famneu>Inzwischen hat sich etwas geändert. Bitte sieh noch einmal nach.</p>' : ''}${h}${HILFE}<p class="warn" data-fehler role="alert" hidden></p>`);
}
const fertig = () => { const f = dann; dann = null; anders = false; zu(); if (f) f(); else buehne.zeig(); };
async function versuchen(tun) { const k = [...document.querySelectorAll('#fensterort :is(.chip,.knopf)')]; for (const x of k) x.disabled = true; try { await tun(await F()); fertig(); } catch (x) { if (x.art === 'famanders') { await (await F()).neu(false); return fensterAuf(true); } const w = $('#fensterort [data-fehler]'), t = (await import('./abgleich.mjs')).satz(x); if (w) { w.textContent = t; w.hidden = false; } else toast(t); for (const y of k) y.disabled = false; } }
async function gesagt(wer) {
  name = wer.pid ? '' : wer.name; if (!await giltNoch()) return; const { war, angebot: a, akte } = gezeigt;
  /* Den Namen gibt es in der Gruppe schon: wer hier neu anfinge, dessen bisherige Termine gehörten niemandem mehr. */
  const p = !wer.pid && !wer.neu && [...gezeigt.leute, ...(gezeigt.art === 'ich' && S.fam.ich ? [S.fam.ich] : [])].find((x) => glatt(x.name) === glatt(wer.name)); if (p) return fenster('Familie', `<p><strong>${esc(p.name)} gibt es in der Gruppe schon. Bist du das?</strong></p><div class="reihe"><button type="button" class="knopf" data-a="famselbe" data-pid="${p.pid}" data-name="${esc(p.name)}">Ja, das bin ich</button><button type="button" class="knopf hell" data-a="famselbe" data-name="${esc(wer.name)}">Nein, ich heiße nur genauso</button></div><p class="warn" data-fehler role="alert" hidden></p>`); if (a) return versuchen((M) => M.ichBin(wer, { text: a.text, heft: a.akte, war })); if (gezeigt.art === 'ich') return versuchen((M) => M.ichBin(wer, { war })); if (!akte) return versuchen((M) => M.beginnen(wer.name));
  /* Das gemeinsame Portemonnaie hat vielleicht auch jemand, der keine Termine sehen soll: fragen, nichts ist vorgewählt. */
  fenster('Familie', `<p><strong>Sollen alle, die dein Portemonnaie teilen, Termine mit dem Haken „Familie“ sehen?</strong></p><p>Auch wer später dazukommt. Bei „Nein“ holst du jeden einzeln mit vier Ziffern dazu.</p><div class="reihe"><button type="button" class="knopf hell" data-a="famheft" data-k="ja">Ja</button><button type="button" class="knopf hell" data-a="famheft" data-k="nein">Nein, nur mit vier Ziffern</button></div><p class="warn" data-fehler role="alert" hidden></p>`);
}
TUN.famzurueck = async (e) => { const { k } = e.dataset; if (await giltNoch()) { weiter = k; fensterAuf(); } };
TUN.famheft = async (e) => { const ja = e.dataset.k === 'ja'; if (await giltNoch()) versuchen((M) => M.beginnen(name, ja ? gezeigt.akte : '')); };
TUN.famselbe = (e) => { const { pid, name: n } = e.dataset; gesagt(pid ? { pid, name: n } : { name: n, neu: true }); };
TUN.famich = (e) => { const p = gezeigt?.leute.find((x) => x.pid === e.dataset.pid); if (p) gesagt(p); };
FORMULAR.famname = (f) => { const o = f.elements.name, n = o.value.replace(/\s+/g, ' ').trim(); if (!n) { o.focus(); return toast('Trag zuerst deinen Namen ein.'); } gesagt({ name: n }); };
TUN.famauf = () => famAuf();

/* ---------- Tresor und Abgleich ---------- */
/** Der Abschnitt dort. zeile: das Bauteil von app/tresor.mjs */
export function famTresor(zeile) {
  const s = S.fam, l = [], leute = s && (s.wer ? s.leute : s.angebot?.leute); let satz = '';
  if (s?.bereit) { satz = `<p class="klein" data-abgl="${s.fehler ? 'fehler' : 'an'}">Du bist ${esc(s.ich.name)}. ${s.leute.length ? `Mit dabei: ${esc(namen(s.leute))}.` : 'Noch ist niemand sonst dabei.'}${s.fehler ? `<br><b class="warn">${esc(s.fehler)}</b>` : ''}</p>`; if (s.angebot) l.push(zeile('famauf', 'Andere Familiengruppe', `${teilen(leute)} Termine`)); if (s.kann) l.push(zeile('famzeigen', 'Jemanden dazuholen', 'Sieht die Termine mit dem Haken „Familie“, sonst nichts')); l.push(zeile('famanders', 'Ich bin jemand anderes', 'Falsch getippt? Hier berichtigen'), zeile('famdazu', 'Zu einer anderen Familie wechseln', 'Mit vier Ziffern vom anderen Gerät'), zeile('famweg', 'Gruppe verlassen', 'Nur auf diesem Gerät')); }
  else { if (s?.wer || s?.angebot) l.push(zeile('famauf', 'Wer bist du?', `${teilen(leute)} Termine mit dir`)); else if (s?.kann) l.push(zeile('famauf', s.beendet ? 'Neue Familiengruppe beginnen' : 'Termine mit der Familie teilen', s.beendet ? 'Die bisherige wurde beendet' : 'Nur die mit dem Haken „Familie“')); if (!s?.wer) l.push(zeile('famdazu', 'Zu einer Familie dazukommen', 'Mit vier Ziffern vom anderen Gerät')); if (s?.wer) l.push(zeile('famweg', 'Gruppe verlassen', 'Nur auf diesem Gerät')); }
  return `<div class="karte">${l.join('')}</div>${satz}${s?.heftFrage ? `<p class="famfrage" role="status">${heftSatz(s)}</p>` : ''}${HILFE}`;
}
TUN.famanders = async () => { if (!S.fam?.bereit) return; anders = true; weiter = ''; dann = null; name = ''; fensterAuf(); };
TUN.famweg = () => fenster('Gruppe verlassen', '<p>Die Termine der anderen verschwinden auf diesem Gerät. Deine eigenen anderen Geräte bleiben dabei. Was die anderen von dir schon sehen, bleibt dort stehen: Nimm vorher den Haken „Familie“ heraus, wenn sie etwas nicht mehr sehen sollen.</p><div class="reihe"><button type="button" class="knopf" data-a="famwegja">Verlassen</button><button type="button" class="knopf hell" data-a="zu">Abbrechen</button></div>');
TUN.famwegja = async () => { zu(); await (await F()).verlassen(); buehne.zeig(); toast('Dieses Gerät gehört nicht mehr zur Familiengruppe.'); };

/* ---------- Suche ---------- */
/** Treffer für app/suche.mjs */
export const famSuche = () => fremde().map((x) => ({ id: 'f:' + x.fam.uid, reg: 'Kalender', titel: x.t, unter: `von ${x.fam.von} · ${alsTag(x.tag).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })}${x.zeit ? `, ${x.zeit} Uhr` : ''}`, text: x.t, wort: `Termin Familie ${x.fam.von} ${alsTag(x.tag).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })} ${x.zeit}`, zeichen: 'kalender', auf: () => { S.ktag = x.tag; S.kd = alsTag(x.tag); S.kliste = 'tag'; buehne.geh('kalender'); } }));

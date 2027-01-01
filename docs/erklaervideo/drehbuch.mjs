// Drehbuch des Erklärvideos Notizblock. Jede Szene ist eine Funktion; FOLGE ist die Reihenfolge im Film.
// Eröffnung: Titel, dann die Tafel „Was kann der Notizblock?“. Ihre sieben Punkte sind die sieben Kapitel.
export const SZENEN = {};

// Die sieben Punkte der Tafel (groß, ohne Kleintext) und je Kapitel die eine Zeile der Kapitelkarte
export const PUNKTE = [
  ['Notizen und Erinnerungen', 'schreiben oder sprechen – die App sortiert selbst'],
  ['Kalender mit Terminen', 'Termine eintragen – und abhaken, was erledigt ist'],
  ['Einkaufszettel je Laden', 'nach Abteilungen geordnet, mit Mengen'],
  ['Mikrofon über anderen Apps', 'sprechen, während eine andere App offen ist'],
  ['Notizblatt mit Foto und PDF', 'PDF markieren, Foto gerade ziehen, Text lesen'],
  ['Portemonnaie und Rechner', 'Bon fotografieren – der Einkaufszettel hakt sich ab'],
  ['Tresor: Abgleich und Sicherung', 'ohne Konto – abgeglichen wird nur, wenn du es willst'],
];
// Kurze Namen für die Kapitelleiste des Abspielers. Aus ihnen entstehen die festen Kennungen der Sprungadressen
// (ueberblick, notizen, kalender, einkauf, mikrofon, notizblatt, portemonnaie, tresor): nicht umbenennen.
export const KAPITEL = ['Überblick', 'Notizen', 'Kalender', 'Einkauf', 'Mikrofon', 'Notizblatt', 'Portemonnaie', 'Rechner', 'Tresor'];
// Karte je Kapitel: [Zeichen, Titel, Zeile]. Der Rechner gehört auf der Tafel zu Punkt 6, hat aber seine eigene Karte und Kennung.
const KARTE = { ...Object.fromEntries(PUNKTE.slice(0, 5).map((p, i) => [i + 1, [i + 1, ...p]])), 6: [6, 'Portemonnaie', PUNKTE[5][1]], 7: ['+', 'Rechner', 'ausrechnen, aufschreiben oder gleich buchen'], 8: [7, ...PUNKTE[6]] };
const ANDROID = '<b>Nur in der Android-App</b><small>Leiste und fremde Apps sind nachgestellt</small>';

// ── Vor der Aufnahme (nicht im Bild): der Notizblock mit einem erfundenen Bestand ──
export async function VORHER(S) {
  await S.inApp(async () => {
    const { ablegen } = await import('./app/notizen.mjs'), { einkaufSatz } = await import('./app/einkauf.mjs'), { buchen } = await import('./app/geld.mjs');
    const HEUTE = Date.now(), am = (iso, uhr = '09:30') => { window.__zurueck = Math.max(0, HEUTE - new Date(`${iso}T${uhr}:00`).getTime()); };
    // Zettel, Erinnerungen, Termine (neuere zuletzt: sie liegen oben)
    am('2026-12-28'); ablegen({ art: 'Tagebuch', t: 'Heute den Keller aufgeräumt. Drei Kisten weniger.' });
    am('2026-12-29'); ablegen({ art: 'Termin', t: 'Auto zur Werkstatt', tag: '2027-01-12', zeit: '08:00' });
    am('2026-12-30'); ablegen({ art: 'Termin', t: 'Geburtstag Oma', tag: '2027-01-16', zeit: '' });
    am('2027-01-02'); ablegen({ art: 'Notiz', t: 'Maße Regal\n120 cm breit, 38 cm tief\nBohrer 8 mm nehmen' });
    am('2027-01-02', '17:10'); ablegen({ art: 'Termin', t: 'Elternabend', tag: '2027-01-06', zeit: '19:00' });
    am('2027-01-03'); ablegen({ art: 'Erinnerung', t: 'Blumen gießen', tag: '2027-01-05', zeit: '18:00' });
    am('2027-01-03', '18:40'); ablegen({ art: 'Notiz', t: 'Paketnummer nachsehen' });
    // Einkaufszettel: zwei Läden
    am('2027-01-03', '19:00');
    einkaufSatz('Einkaufszettel bei Supermarkt: Nudeln, zwei Liter Milch, Tomaten, Spülmittel und sechs Eier');
    einkaufSatz('Einkaufszettel bei Mustermarkt: Kaffee');
    // Portemonnaie: der Monat hat gerade angefangen
    for (const [tag, titel, cent] of [['2027-01-01', 'Gehalt', 215000], ['2027-01-02', 'Miete', -69000], ['2027-01-02', 'Tanken', -5210], ['2027-01-03', 'Bäcker', -780]]) { am(tag, '12:00'); buchen({ titel, cent, am: tag }); }
    window.__zurueck = 0; __nb.S.laden = 'Supermarkt'; __nb.S.ansicht = 'start'; __nb.buehne.zeig();
  });
  await S.fest(800);
}

// Hinter der Kapitelkarte: Fenster schließen, zur Startseite, alles wieder an seinen Ort
async function heim(S, ziel = 'start') {
  if (await S.page.evaluate(() => !!B.fremd())) await S.page.evaluate(() => B.schwebe.heim());
  await S.app().evaluate(async (ziel) => {
    for (let i = 0; i < 3 && document.querySelector('.fenster'); i++) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await new Promise(r => setTimeout(r, 120)); }
    document.getElementById('toast')?.classList.remove('da');
    __nb.buehne.geh(ziel); window.scrollTo(0, 0); (document.scrollingElement || document.documentElement).scrollTop = 0; const m = document.getElementById('main'); if (m) m.scrollTop = 0;
  }, ziel);
  await S.zoom(null); await S.fest(400);
}
// Kapitelanfang: Karte herein, dahinter aufräumen, Karte weg
async function kapitelAnfang(S, nr, { ziel = 'start', vor, zusatz } = {}) {
  const [zeichen, titel, zeile] = KARTE[nr];
  await S.text(''); await S.handWeg();
  await S.page.evaluate(([nr, t, z, zs]) => B.kapitelKarte(nr, t, z, 'wisch', 500, zs), [zeichen, titel, zeile, zusatz || '']);
  await S.marke('kapitel:' + nr);          // die Karte steht ganz da: hier landet der Sprung aus der Kapitelleiste
  const t0 = Date.now();
  await S.schild(''); await heim(S, ziel); if (vor) await vor();
  await S.kapitel(String(zeichen), KAPITEL[nr]);
  await S.warte(Math.max(200, 2100 - (Date.now() - t0)));   // jede Kapitelkarte steht etwa gleich lang
  await S.kartenWeg('wischHoch');
}
// Meldung der App unten im Bild (Toast): Text, oder '' wenn keine da ist
const meldung = S => S.app().evaluate(() => { const t = document.querySelector('#toast.da'); return t ? t.innerText.replace(/\s+/g, ' ').trim() : ''; });

// Die Titelkarte steht schon ganz da, wenn die Aufnahme beginnt: das erste Bild des Films ist der Titel.
export async function VORSPANN(S) {
  await S.karte(await S.page.evaluate(f => B.titel('Notizblock', 'Notizen, Termine, Einkauf – und ein Mikrofon über allen Apps', 'Fassung ' + f), S.FASSUNG), 'ohne', null, 1500);
  await S.fest(1500);
}

SZENEN.anfang = async S => {
  await S.marke('kapitel:0');
  await S.warte(3600);
  await S.page.evaluate(([p, f, dev]) => B.tafel('Was kann der<br>Notizblock?', 'Fassung ' + f, p.map(x => x[0]), 'wisch', dev ? 140 : 1350, dev ? 400 : 7000), [PUNKTE, S.FASSUNG, S.dev]);
  await S.foto('tafel');
};

// Die Liste unter dem Kalender ganz ins Bild holen: dort steht, was am gewählten Tag anliegt
const listeZeigen = async S => { await S.app().evaluate(() => window.scrollBy({ top: 130, behavior: 'smooth' })); await S.fest(600); };

// ── 1 · Notizen und Erinnerungen ──
SZENEN.notizen = async S => {
  const { tippe, zeige, text, warte } = S; const app = S.app();
  await kapitelAnfang(S, 1);
  await text('Die Startseite: <b>ein Feld</b> für alles – schreiben, sprechen, suchen');
  await zeige('#suchfeld', { halten: 1500, fx: 0.3 });
  await S.tippeText('#suchfeld', 'Fahrradschlüssel liegt im Flur', { pause: 50 });
  await text('<b>Notieren</b> – der Zettel liegt oben auf der Wand');
  await tippe('form[data-form=schnell] button.knopf', { nachher: 900 });
  if (S.dev) console.log('    Meldung:', await meldung(S), '· Ansicht', await app.evaluate(() => __nb.S.ansicht));
  await S.handWeg(); await warte(2200);
  await text('Mit Tag und Uhrzeit wird daraus <b>von selbst eine Erinnerung</b>');
  await tippe('#main .wkopf [data-a=neu]', { nachher: 700 });
  if (S.dev) await S.liste('.fenster button, .fenster input, .fenster textarea');
  await S.tippeText('#ntext', 'Erinnere mich morgen um 9 Uhr, die Hausverwaltung anzurufen', { pause: 42 });
  await S.foto('erkannt');
  await S.handWeg(); await warte(1800);
  await tippe('.fenster [data-a=nok]', { nachher: 900 });
  if (S.dev) console.log('    Meldung:', await meldung(S), '· Ansicht', await app.evaluate(() => __nb.S.ansicht));
  await S.handWeg(); await warte(2400);
  await S.foto('erinnerung');
  // Sprechen in der App: das allgemeine Mikrofon
  await text('Oder <b>sprechen</b>: das Mikrofon der App nimmt alles auf');
  await tippe('#mikfrei', { nachher: 600 });
  await S.handWeg();
  await text('„Notiz: Geschenk für Oma besorgen“', 'sprich');
  await S.sprich('Notiz: Geschenk für Oma besorgen');
  await app.waitForFunction(() => (document.querySelector('#serg')?.textContent || '').trim().length > 3, null, { timeout: 9000 }).catch(() => {});
  if (S.dev) console.log('    Antwort:', await app.evaluate(() => document.querySelector('#serg')?.textContent));
  await S.foto('gesprochen');
  await warte(1700);
  await tippe('.fenster [data-a=zu]', { nachher: 700 });
  // Ordnen
  await text('Zettel mit dem Finger <b>ordnen</b>: ziehen und ablegen');
  { const von = await S.rect('#main .zettel[data-id="' + await app.evaluate(() => __nb.Z.notizen.find(n => /^Maße Regal/.test(n.t)).id) + '"]'), ziel = await S.rect('#main .wand .zettel');
    await S.zieheVon(von.x + von.w * 0.5, von.y + von.h * 0.45, ziel.x + ziel.w * 0.18 - (von.x + von.w * 0.5), ziel.y + ziel.h * 0.45 - (von.y + von.h * 0.45), { n: 34, halt: 700 }); }
  if (S.dev) console.log('    Reihenfolge:', await app.evaluate(() => [...document.querySelectorAll('#main .wand .zettel strong')].map(e => e.textContent).join(' | ')));
  await S.handWeg(); await warte(1600);
};

// ── 2 · Kalender mit Terminen ──
SZENEN.kalender = async S => {
  const { tippe, zeige, text, warte } = S; const app = S.app();
  await kapitelAnfang(S, 2);
  await text('Der <b>Kalender</b>: Termine und Erinnerungen auf einen Blick');
  await tippe('#werkleiste [data-werk=kalender]', { nachher: 1300 });
  await S.handWeg(); await warte(1500);
  if (S.dev) await S.liste('#main .kbalken, #main .kneu, #main [data-a=kalart]');
  await text('Einen Tag antippen – unten steht, <b>was dort anliegt</b>');
  await tippe('#main [data-a=ktag][data-tag="2027-01-06"]', { nachher: 400 });
  await listeZeigen(S); await S.handWeg(); await warte(1700);
  await S.foto('tag');
  await text('<b>+ Termin</b>: Tag wählen, Titel und Uhrzeit eintragen');
  await tippe('#main [data-a=ktag][data-tag="2027-01-14"]', { nachher: 600 });
  await tippe('#main .kneu[data-a=kneu]', { nachher: 900 });
  await S.tippeText('#kftitel', 'Friseur', { pause: 70 });
  await tippe('#main .kform input[name=zeit]', { nachher: 250, fx: 0.1 });   // vorn: die Stunde
  for (const z of '1030') { await S.page.keyboard.type(z); await S.fest(S.dev ? 10 : 130); }
  await S.foto('formular');
  await warte(900);
  await tippe('#main .kform button.knopf:not(.hell)', { nachher: 900 });
  if (S.dev) console.log('    Meldung:', await meldung(S), '· Termine am 14.:', await app.evaluate(() => __nb.Z.notizen.filter(n => n.tag === '2027-01-14').map(n => n.t + ' ' + n.zeit).join(', ')));
  await S.handWeg(); await warte(1700);
  await S.foto('eingetragen');
  await text('Erledigt? <b>Abhaken</b> – der Eintrag bleibt sichtbar');
  await tippe('#main [data-a=kliste][data-k=raum]', { nachher: 900 });
  { const id = await app.evaluate(() => __nb.Z.notizen.find(n => n.t === 'Blumen gießen').id);
    await tippe(`#main [data-a=kok][data-id="${id}"]`, { nachher: 900 }); }
  if (S.dev) console.log('    Meldung:', await meldung(S));
  await S.handWeg(); await warte(1900);
};

// ── 3 · Einkaufszettel je Laden ──
SZENEN.einkauf = async S => {
  const { tippe, zeige, text, warte, page } = S; const app = S.app();
  await kapitelAnfang(S, 3);
  await text('Für jeden Laden <b>ein eigener Zettel</b>');
  await tippe('#werkleiste [data-werk=einkauf]', { nachher: 1200 });
  await S.handWeg(); await warte(1200);
  await text('Die App ordnet selbst nach <b>Abteilungen</b> – so, wie man durch den Laden geht');
  await S.nah(await S.umriss('#main section.laden[data-laden=Supermarkt]'), { rand: 30, halten: 2600 });
  await S.fern();
  await text('Einfach hinschreiben: <b>Menge und Ware</b>');
  await S.tippeText('#main section.laden[data-laden=Supermarkt] .edazu input', '3 Küchenrollen', { pause: 70 });
  await page.keyboard.press('Enter'); await S.fest(500);
  if (S.dev) console.log('    Meldung:', await meldung(S));
  await S.handWeg(); await warte(1700);
  await S.foto('geschrieben');
  await text('Oder <b>sprechen</b> – ein neuer Laden entsteht von selbst');
  await tippe('#main .wkopf [data-a=sprechen]', { nachher: 600 });
  await S.handWeg();
  await text('„Bei Baumarkt Holzleim und acht Schrauben kaufen“', 'sprich');
  await S.sprich('Bei Baumarkt Holzleim und acht Schrauben kaufen');
  await app.waitForFunction(() => (document.querySelector('#serg')?.textContent || '').trim().length > 3, null, { timeout: 9000 }).catch(() => {});
  if (S.dev) console.log('    Antwort:', await app.evaluate(() => document.querySelector('#serg')?.textContent));
  await S.foto('gesprochen');
  await warte(1900);
  await tippe('.fenster [data-a=zu]', { nachher: 800 });
  await zeige('#main section.laden[data-laden=Baumarkt] .lkopf h3', { halten: 2200, fx: 0.3 });
  await S.foto('baumarkt');
  await app.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await S.fest(700);
  await text('Im Laden: <b>abhaken</b>, was im Wagen liegt');
  for (const w of ['Nudeln', 'Milch']) { const k = await app.evaluate(w => [...document.querySelectorAll('#main .ez')].find(z => z.querySelector('.was')?.textContent.trim() === w)?.dataset.zeile, w); await tippe(`#main .ez[data-zeile="${k}"] input[type=checkbox]`, { nachher: 700 }); }
  await S.handWeg(); await warte(1500);
  await S.foto('abgehakt');
};

// ── 4 · Mikrofon über anderen Apps (nur Android) ──
// Die fremde Nachricht, die nebenher geschrieben wird (erfunden)
const POST1 = 'Guten Tag Frau Beispiel,\n\nvielen Dank für Ihre Anfrage. Gern komme ich am Freitag um 14 Uhr zum Aufmaß vorbei.';
const POST2 = '\n\nDer Zaun wird 24 Meter lang und 1,20 Meter hoch, aus Lärche. Das Angebot schicke ich Ihnen bis Montag.';
const leiste = S => S.page.evaluate(() => B.schwebe.zustand());
// Tipp auf das Mikrofon der Leiste, dann sprechen; wartet, bis die Antwort der App in der Leiste steht
async function einsprechen(S, satz, { zeigen = true } = {}) {
  await S.tippe('#schwebe .mikro', { wo: 'buehne', nachher: 450 });
  await S.text(`„${satz}“`, 'sprich');
  await S.handZu(S.page.viewportSize().width * 0.9, 930, 700);   // die Hand tritt zurück neben das Band, die Leiste ist frei
  await S.sprich(satz);
  await S.page.waitForFunction(() => { const z = B.schwebe.zustand(); return !z.hoert && z.text && !/^Ich höre/.test(z.text); }, null, { timeout: 9000 });
  if (S.dev) console.log(`    „${satz}“ →`, JSON.stringify(await leiste(S)).slice(0, 260));
  if (zeigen) await S.fest(S.dev ? 100 : 500);
}
SZENEN.mikrofon = async S => {
  const { tippe, zeige, text, warte, page } = S; const app = S.app();
  await kapitelAnfang(S, 4, { zusatz: 'Nur in der Android-App' });
  await S.schild(ANDROID);
  // a · Einschalten
  await text('Einschalten: <b>Einstellungen</b> → Mikrofon über anderen Apps');
  await tippe('#nav [data-ziel=einstellungen]', { nachher: 1000 });
  await tippe('#main [data-a=schweben]', { nachher: 1300 });
  await S.foto('frage');
  await text('Android fragt einmal nach der Erlaubnis <b>„Über anderen Apps anzeigen“</b>');
  await warte(1900);
  await tippe('.fenster [data-a=schwebdarf]', { nachher: 900 });
  await tippe('[data-app=notizblock] .schalter', { wo: 'fremd', nachher: 900 });
  await S.foto('erlaubnis');
  await tippe('#zurueck', { wo: 'fremd', nachher: 900 });
  await S.warteAuf('.fenster [data-a=schwebprobe]');
  await text('Eingeschaltet. <b>Jetzt ausprobieren</b>: der Notizblock geht in den Hintergrund');
  await S.foto('eingeschaltet');
  await warte(1900);
  await tippe('.fenster [data-a=schwebprobe]', { nachher: 900 });
  // b · Der Knopf bleibt stehen
  await text('Der Notizblock ist zu – <b>der runde Knopf bleibt stehen</b>, über allem');
  await zeige('#schwebe .mikro', { wo: 'buehne', halten: 600, fx: 0.2, fy: 0.75 });
  await S.nah(await S.rect('#schwebe', 'buehne'), { f: 1.7, rand: 150, halten: 1900 });
  await S.fern();
  // c · In einer anderen App arbeiten und nebenher einen Termin einsprechen
  await text('Du arbeitest in einer anderen App und schreibst eine Nachricht …');
  await tippe('[data-app=nachrichten]', { wo: 'fremd', nachher: 700 });
  await S.handWeg();
  await S.fremdRahmen('post').evaluate(([t, ms]) => window.schreibe(t, ms), [POST1, S.dev ? 1 : 34]);
  await warte(700);
  await text('… da fällt dir der Termin ein: <b>Knopf antippen und sprechen</b>');
  await warte(600);
  await einsprechen(S, 'Termin am Freitag um 14 Uhr Aufmaß Gartenzaun');
  await text('Eingetragen – <b>wie von einer Sekretärin</b>, und du bleibst in deiner App');
  await S.nah(await S.rect('#schwebe', 'buehne'), { f: 1.6, rand: 70, halten: 2600 });
  await text('<b>Rückgängig</b> nimmt es zurück – der <b>Haken</b> heißt: passt so');
  await zeige('#schwebe .rueck', { wo: 'buehne', halten: 1100 });
  await tippe('#schwebe .haken', { wo: 'buehne', nachher: 700 });
  await S.fern();
  await S.foto('klein');
  // d · Verschieben
  await text('Der Knopf lässt sich <b>verschieben</b> – er springt an den nächsten Rand');
  { const k = await S.rect('#schwebe .mikro', 'buehne'), g = await page.evaluate(() => window.__geraet);
    await S.zieheVon(k.x + k.w / 2, k.y + k.h / 2, (g.gx + 22 + 210) - (k.x + k.w / 2), 26, { n: 38, halt: 500, schritt: 26 }); }
  if (S.dev) console.log('    nach dem Ziehen:', JSON.stringify((await leiste(S)).lage));
  await S.handWeg(); await warte(900);
  // e · Eine Notiz nebenher
  page.evaluate(() => 0); S.fremdRahmen('post').evaluate(([t, ms]) => window.schreibe(t, ms), [POST2, S.dev ? 1 : 30]).catch(() => {});
  await text('Weiterschreiben – und nebenher eine <b>Notiz</b> festhalten');
  await warte(3400);
  await einsprechen(S, 'Notiz: Angebot für den Gartenzaun bis Montag schicken');
  await warte(1500);
  await text('Ein Tipp auf den Text <b>öffnet den Notizblock</b> – dort steht alles');
  await tippe('#schwebe .zeile', { wo: 'buehne', nachher: 1200 });
  await S.handWeg(); await warte(1700);
  await S.foto('zettel');
  // f · Der Prospekt: die App des Ladens öffnen, das Mikrofon steht darüber
  await text('Jetzt der <b>Prospekt</b>: am Einkaufszettel den Laden antippen …');
  await tippe('#werkleiste [data-werk=einkauf]', { nachher: 900 });
  await tippe('#main [data-a=ladenwahl][data-laden=Mustermarkt]', { nachher: 800 });
  await text('… und daneben <b>seine App öffnen</b>');
  await tippe('#main [data-a=ladenappauf][data-laden=Mustermarkt]', { nachher: 1100 });
  await S.foto('appwahl');
  await warte(1300);
  await tippe('.fenster [data-a=ladenapp][data-paket="de.beispiel.mustermarkt"]', { nachher: 1100 });
  await text('Der Prospekt ist offen – <b>das Mikrofon steht darüber</b>');
  await S.handWeg(); await warte(1700);
  await tippe('#weiter', { wo: 'fremd', nachher: 1100 });
  await einsprechen(S, 'zwei Netze Mandarinen');
  await text('Es steht auf dem <b>Zettel dieses Ladens</b>');
  await S.nah(await S.rect('#schwebe', 'buehne'), { f: 1.6, rand: 70, halten: 1800 });
  await S.fern(600);
  await einsprechen(S, 'ein Landbrot und Butter');
  await warte(1700);
  await text('<b>–</b> macht die Leiste klein, <b>✕</b> schließt sie');
  await zeige('#schwebe .weg', { wo: 'buehne', halten: 900 });
  await tippe('#schwebe .minus', { wo: 'buehne', nachher: 1100 });
  // g · Zurück im Notizblock
  await text('Zurück im Notizblock: <b>alles steht auf dem Zettel</b> von Mustermarkt');
  await zeige('#griff', { wo: 'fremd', halten: 300, fy: 0.5 });
  { const g = await S.rect('#griff', 'fremd'); await S.zieheVon(g.x + g.w / 2, g.y + g.h / 2, 0, -170, { n: 14, halt: 350, schritt: 24, vorher: 150 }); }
  await tippe('[data-app=notizblock]', { wo: 'fremd', nachher: 1300 });
  await S.handWeg();
  if (S.dev) console.log('    Ansicht:', await app.evaluate(() => __nb.S.ansicht), '· Mustermarkt:', await app.evaluate(() => [...document.querySelectorAll('section.laden[data-laden=Mustermarkt] .ez')].map(z => z.innerText.replace(/\s+/g, ' ').trim()).join(' | ')));
  await S.nah(await S.umriss('#main section.laden[data-laden=Mustermarkt]'), { rand: 34, halten: 2600 });
  await S.fern();
  await text('Und der Termin steht <b>im Kalender</b>');
  await tippe('#werkleiste [data-werk=kalender]', { nachher: 900 });
  await tippe('#main [data-a=ktag][data-tag="2027-01-08"]', { nachher: 400 });
  await listeZeigen(S); await S.handWeg(); await warte(2300);
  await S.schild('');
};

// ── 5 · Notizblatt mit Foto und PDF ──
// Eine Zeile des importierten Blatts suchen: Lage der Wörter in Prozent des Bilds (Z.blaetter[…].st[…].worte) → Bühnen-Koordinaten
const zeileAufBlatt = (S, wort) => S.page.evaluate(w => {
  const f = B.appFenster(), d = f.document, id = d.querySelector('#papier').dataset.id, b = f.__nb.Z.blaetter.find(x => x.id === id), s = b.st.find(x => x.worte); if (!s) return null;
  const reihen = []; for (const [t, x, y, br, h] of s.worte) { const r = reihen.find(r => Math.abs(r.y - y) < 0.25 && x - r.bis < 4 && x >= r.x - 0.1); if (r) { r.t += t; r.bis = Math.max(r.bis, x + br); } else reihen.push({ t, x, y, h, bis: x + br }); }
  const r = reihen.find(r => r.t.replace(/\s/g, '').includes(w)); if (!r) return { reihen: reihen.map(r => r.t) };
  const bild = d.querySelector(`#papier [data-st="${s.id}"] img`) || d.querySelector('#papier img'), q = B.rect(bild);
  return { x: q.x + q.w * r.x / 100, y: q.y + q.h * r.y / 100, w: q.w * (r.bis - r.x) / 100, h: q.h * r.h / 100, t: r.t };
}, wort);
SZENEN.notizblatt = async S => {
  const { tippe, zeige, text, warte, page } = S; const app = S.app();
  await kapitelAnfang(S, 5);
  await text('Das <b>Notizblatt</b>: Platz für Text, Fotos und Dateien');
  await tippe('#werkleiste [data-werk=blatt]', { nachher: 1300 });
  await S.handWeg(); await warte(700);
  await text('<b>Import</b>: ein PDF kommt Seite für Seite aufs Blatt');
  await S.waehleDatei('#main [data-a=bldatei]', 'prospekt.pdf');
  await app.waitForFunction(() => __nb.Z.blaetter.filter(b => !b.weg).length >= 2 && document.querySelector('#papier img')?.complete, null, { timeout: 60000 });
  await S.handWeg(); await warte(2400);
  await S.foto('import');
  if (S.dev) await S.liste('#sg button');
  await text('<b>Markieren</b>: mit dem Finger über den Text ziehen, wie mit einem Textmarker');
  await tippe('#sg [data-a=markieren]', { nachher: 1100 });
  for (const w of ['Tomaten', 'Äpfel', 'Mandarinen', 'Kaffee']) {
    let r = await zeileAufBlatt(S, w); if (S.dev) console.log('    Zeile', w, JSON.stringify(r).slice(0, 300));
    if (!r || !r.w) continue;
    if (r.y > 800 || r.y < 120) { await app.evaluate(dy => document.querySelector('#papier').scrollIntoView ? window.scrollBy({ top: dy, behavior: 'smooth' }) : 0, (r.y - 480) / 1.25); await S.fest(900); r = await zeileAufBlatt(S, w); }
    await S.zieheVon(r.x - 4, r.y + r.h * 0.55, r.w + 10, 0, { n: 24, halt: 350 });
    break;
  }
  if (S.dev) console.log('    Marken:', await app.evaluate(() => JSON.stringify(__nb.Z.blaetter.map(b => (b.mk || []).length))));
  await S.foto('markiert');
  await warte(700);
  await tippe('#sg [data-a=mkfertig]', { nachher: 700 });
  await S.handWeg(); await warte(900);
  await text('<b>Foto</b>: schief fotografiert? Die App zieht es gerade');
  await S.waehleDatei('#sg [data-a=blfoto]', 'rezept-foto.jpg');
  await S.warteAuf('.fenster [data-a=fotoauf]');
  await S.handWeg(); await warte(2400);
  await S.foto('gerade');
  await text('<b>Text lesen</b> – auf dem Gerät, ohne Internet');
  await tippe('.fenster [data-a=fotolesen]', { nachher: 300 });
  await S.warteAuf('#fototext', { ms: 60000 });
  if (S.dev) console.log('    gelesen:', JSON.stringify(await app.evaluate(() => document.querySelector('#fototext').value)));
  await S.insBild('#fototext'); await S.handWeg(); await warte(2600);
  await S.foto('gelesen');
  await text('<b>Auf das Blatt</b>: da liegt das Rezept, gerade und gut zu lesen');
  await tippe('.fenster [data-a=fotoauf]', { nachher: 1500 });
  if (S.dev) console.log('    Blätter:', await app.evaluate(() => JSON.stringify(__nb.Z.blaetter.filter(b => !b.weg).map(b => b.st.map(s => s.a)))));
  await S.handWeg(); await warte(1500);
  await text('<b>Speichern als</b> PDF, Word, Text oder Bild');
  await tippe('#sg [data-a=blspeichern]', { nachher: 1000 });
  if (S.dev) await S.liste('.fenster button');
  await S.handWeg(); await warte(2400);
  await S.foto('speichern');
  await tippe('.fenster [data-a=zu]', { nachher: 700 });
};

// ── 6 · Portemonnaie ──
SZENEN.portemonnaie = async S => {
  const { tippe, zeige, text, warte, page } = S; const app = S.app();
  await kapitelAnfang(S, 6);
  await text('Das <b>Portemonnaie</b>: was hereinkam, was hinausging, was übrig ist');
  await tippe('#werkleiste [data-werk=geld]', { nachher: 1100 });
  await S.handWeg(); await warte(2100);
  await S.foto('anfang');
  await text('<b>Bon fotografieren</b>: die App liest Laden, Betrag und Artikel');
  await S.waehleDatei('#main [data-a=bon]', 'bon-foto.jpg');
  await S.warteAuf('.fenster [data-a=fotoauf]');
  await warte(1500);
  await S.foto('bon');
  await tippe('.fenster [data-a=fotoauf]', { nachher: 300 });
  await S.warteAuf('[data-form=geld]', { ms: 90000 });
  if (S.dev) console.log('    Formular:', await app.evaluate(() => document.querySelector('.fenster').innerText.replace(/\s+/g, ' ')));
  if (S.dev) await S.liste('.fenster input, .fenster summary, .fenster button, .fenster label');
  await S.handWeg(); await warte(1800);
  await S.foto('formular');
  await text('Was auf dem <b>Einkaufszettel</b> stand, hakt die App dabei gleich ab');
  await zeige('[data-form=geld] [data-bon]', { halten: 2300 });
  await S.foto('abhaken');
  await tippe('[data-form=geld] button.knopf', { nachher: 900 });
  if (S.dev) console.log('    Meldung:', await meldung(S));
  await S.handWeg(); await warte(1900);
  await text('Die Übersicht zeigt, <b>wofür das Geld ging</b>');
  await S.foto('uebersicht');
  await warte(1900);
  await tippe('#main [data-a=geldsicht][data-k=Buchungen]', { nachher: 700 });
  await text('Unter <b>Buchungen</b> steht jeder Betrag einzeln');
  await S.handWeg(); await warte(2100);
  await S.foto('buchungen');
};

// ── Rechner (eigene Karte, gehört auf der Tafel zu Punkt 6) ──
SZENEN.rechner = async S => {
  const { tippe, text, warte } = S; const app = S.app();
  await kapitelAnfang(S, 7);
  await text('Der <b>Rechner</b>: große Tasten, das Ergebnis steht oben');
  await tippe('#werkleiste [data-werk=rechner]', { nachher: 1000 });
  for (const k of ['3', '×', '5', '=']) await tippe(`#main [data-a=rtaste][data-k="${k}"]`, { vorher: 90, nachher: 160 });
  if (S.dev) console.log('    Anzeige:', await app.evaluate(() => document.querySelector('.ranz').innerText.replace(/\s+/g, ' ')));
  await S.handWeg(); await warte(1200);
  await text('<b>Auf Zettel</b>: die Rechnung liegt bei deinen Notizen');
  await tippe('#main [data-a=rzettel]', { nachher: 900 });
  if (S.dev) console.log('    Meldung:', await meldung(S));
  await S.foto('zettel');
  await S.handWeg(); await warte(1700);
  await text('<b>Buchen</b>: der Betrag geht ins Portemonnaie – nur noch sagen, wofür');
  await tippe('#main [data-a=rbuchen]', { nachher: 900 });
  if (S.dev) console.log('    Fenster:', await app.evaluate(() => document.querySelector('.fenster')?.innerText.replace(/\s+/g, ' ')));
  await S.tippeText('[data-form=geld] input[name=t]', 'Blumenerde', { pause: 70 });
  await S.foto('buchen');
  await tippe('[data-form=geld] button.knopf', { nachher: 900 });
  if (S.dev) console.log('    Meldung:', await meldung(S));
  await S.handWeg(); await warte(2000);
};

// ── 7 · Tresor: Abgleich und Sicherung ── (nichts antippen, was ins Netz will)
SZENEN.tresor = async S => {
  const { tippe, zeige, text, warte } = S; const app = S.app();
  await kapitelAnfang(S, 8);
  await text('Der <b>Tresor</b>: Handy, Tablet und PC gleichen sich ab – verschlüsselt, nur wenn du willst');
  await tippe('#werkleiste [data-werk=tresor]', { nachher: 1000 });
  await zeige('#main [data-a=abgleigen]', { halten: 2600, fx: 0.3 });
  await S.foto('anfang');
  await text('Auch das Portemonnaie: <b>gemeinsam mit der Privaten Akte</b> führen');
  await zeige('#main [data-a=abglakte]', { halten: 2300, fx: 0.3 });
  await text('<b>Sicherung speichern</b>: alles in einer Datei, zum Aufheben');
  await tippe('#main [data-a=sichern]', { nachher: 1000 });
  if (S.dev) console.log('    Meldung:', await meldung(S));
  await S.foto('sicherung');
  await S.handWeg(); await warte(2000);
  await text('Ohne Konto. Das <b>Internet</b> ist für die App von Anfang an <b>ausgeschaltet</b>');
  await zeige('#netzknopf', { halten: 1100 });
  await S.handWeg();
  await S.nah(await S.rect('#netzknopf'), { f: 1.8, rand: 120, halten: 2200 });
  await S.fern();
};

SZENEN.schluss = async S => {
  await S.text(''); await S.handWeg(); await S.kapitel('', '');
  await S.page.evaluate(() => B.karte(`<div class="logo plopp" style="background-image:url(${B.LOGO})"></div><h1 class="auf">Notizblock</h1><p class="auf2">ohne Konto · ohne Werbung · alles bleibt auf deinem Gerät, bis du selbst teilst</p><p class="auf2"><b>family-projekt.de</b></p>`, 'irisMitte', null, 300));
  await S.marke('schluss');
  await S.foto('schluss');
  await S.warte(5200);
};

// Reihenfolge im Film
export const FOLGE = ['anfang', 'notizen', 'kalender', 'einkauf', 'mikrofon', 'notizblatt', 'portemonnaie', 'rechner', 'tresor', 'schluss'];

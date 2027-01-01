/* Video-Handbuch, gemeinsamer Baustein der Apps (Klaus 01.01.2027: das Erklärvideo als Handbuch, je Ansicht das passende Kapitel; eine kleine Strich-Kamera).
   Quelle ist Workflow PDF Pro (native/pro-video-handbuch.js, .css, Pin native/pro-video-handbuch-herkunft.json); in Kopien nie von Hand ändern.
   Kein Framework. Ins Netz geht der Baustein NUR nach einem Tipp: erst die Kapitelliste (videos.json), dann der Abspieler der Videoseite in einem Rahmen.
   Titel, Zeiten und Größen kommen aus der Liste; fest in der App stehen nur die Kennungen. Anleitung docs/BAUSTEIN-VIDEO-HANDBUCH.md.
   const v = FPVideoHandbuch.einrichten({ video, ansicht: () => [Kennungen], rahmen: () => true })
   v.kamera()  Knopf mit Kamera-Zeichen, nur zu sehen, wenn es zur offenen Ansicht ein Kapitel gibt; nach jedem Wechsel v.zeigen()
   v.liste(ort) Abschnitt für die Hilfe mit allen Kapiteln · v.auf([Kennungen], spielen?) · v.zu() · v.offen */
(function (welt) {
  'use strict';
  const FASSUNG = 2, SPR = ['de', 'en', 'ru', 'ar'], BASIS = 'https://lausiklauskn-png.github.io/Family-Projekt.de-Video/', FRIST = 15000;
  const NICHT = ['titel', 'schluss'];   // Vorspann und Abspann sind keine Kapitel zum Nachschlagen
  const T = {
    name: ['Video-Handbuch', 'Video manual', 'Видеоруководство', 'دليل الفيديو'],
    kamera: ['Video zu dieser Ansicht (braucht Internet)', 'Video about this view (needs internet)', 'Видео об этом экране (нужен интернет)', 'فيديو عن هذه الشاشة (يحتاج إلى الإنترنت)'],
    satz: ['Kurze Videos zu jeder Ansicht. Sie kommen aus dem Internet und sprechen nur Deutsch.', 'Short videos for each view. They come from the internet and are in German only.', 'Короткие видео к каждому экрану. Загружаются из интернета, только на немецком языке.', 'مقاطع قصيرة لكل شاشة. تأتي من الإنترنت وهي بالألمانية فقط.'],
    zeigen: ['Kapitel zeigen', 'Show chapters', 'Показать главы', 'عرض الفصول'],
    laedt: ['Kapitel werden geladen …', 'Loading chapters …', 'Загрузка глав …', 'جارٍ تحميل الفصول …'],
    wahl: ['Aus dem Internet, nur auf Deutsch. Antippen spielt ab:', 'From the internet, in German only. Tap to play:', 'Из интернета, только на немецком. Нажмите для просмотра:', 'من الإنترنت، بالألمانية فقط. اضغط للتشغيل:'],
    mb: ['bis {m} MB', 'up to {m} MB', 'до {m} МБ', 'حتى {m} ميغابايت'],
    ganz: ['Ganzes Video', 'Whole video', 'Всё видео', 'الفيديو كاملًا'],
    offline: ['Das Gerät ist nicht im Internet. Die Videos liegen nicht in der App.', 'The device is offline. The videos are not part of the app.', 'Нет подключения к интернету. Видео не хранятся в приложении.', 'الجهاز غير متصل بالإنترنت. مقاطع الفيديو ليست داخل التطبيق.'],
    fehler: ['Das Video lässt sich gerade nicht laden.', 'The video cannot be loaded right now.', 'Сейчас видео не загружается.', 'يتعذّر تحميل الفيديو الآن.'],
    langsam: ['Kommt kein Bild? Dann hier:', 'No picture? Try this:', 'Нет изображения? Тогда здесь:', 'لا تظهر صورة؟ جرّب هنا:'],
    nochmal: ['Noch einmal', 'Try again', 'Ещё раз', 'إعادة المحاولة'],
    browser: ['Im Browser öffnen', 'Open in the browser', 'Открыть в браузере', 'فتح في المتصفح'],
    kapitel: ['Kapitel', 'Chapters', 'Главы', 'الفصول'], zu: ['Schließen', 'Close', 'Закрыть', 'إغلاق'], gross: ['Größer', 'Larger', 'Крупнее', 'أكبر'], klein: ['Kleiner', 'Smaller', 'Мельче', 'أصغر'],
  };
  const idx = () => Math.max(0, SPR.indexOf((document.documentElement.lang || 'de').slice(0, 2)));
  const t = (k, w = {}) => { let s = T[k][idx()]; for (const a in w) s = s.replace('{' + a + '}', w[a]); return s; };
  const el = (tag, klasse, text) => { const n = document.createElement(tag); if (klasse) n.className = klasse; if (text != null) n.textContent = text; return n; };
  const knopf = (klasse, text, tun) => { const b = el('button', klasse, text); b.type = 'button'; if (tun) b.addEventListener('click', tun); return b; };
  const PFAD = { kamera: 'M4 7h11v10H4zM15 11l5-3v8l-5-3', zu: 'M6 6l12 12M18 6L6 18', liste: 'M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01', gross: 'M14 5h5v5M10 19H5v-5M19 5l-6 6M5 19l6-6' };
  const bild = n => { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) s.setAttribute(k, v);
    p.setAttribute('d', PFAD[n]); s.append(p); return s; };
  const uhr = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');

  /* ---------- Rechnung (rein, in der Probe einzeln geprüft) ---------- */
  /** Liste → { id, klein, kapitel: [{ id, titel, t, dauer, mb }], dauer, mb }. klein = die kleinste Fassung desselben Videos: im kleinen Fenster reicht sie. Unbrauchbares → null. */
  function lesen(roh, video) {
    const alle = Array.isArray(roh && roh.videos) ? roh.videos.filter(v => v && typeof v.id === 'string' && Array.isArray(v.teile)) : [];
    const um = (roh && roh.umleitungen) || {}, id = alle.some(v => v.id === video) ? video : um[video], haupt = alle.find(v => v.id === id); if (!haupt) return null;
    const klein = [haupt, ...alle.filter(v => v.fassungVon === haupt.id)].filter(v => v.groesse > 0).sort((a, b) => a.groesse - b.groesse)[0] || haupt, dauer = Number(haupt.dauer) || 0;
    const marken = (Array.isArray(haupt.kapitel) ? haupt.kapitel : []).filter(k => k && typeof k.id === 'string' && /^[a-z0-9][a-z0-9-]{0,59}$/.test(k.id) && Number.isFinite(k.t) && typeof k.titel === 'string').sort((a, b) => a.t - b.t);
    const kapitel = marken.map((k, i) => { const ende = marken[i + 1] ? marken[i + 1].t : dauer; return { id: k.id, titel: k.titel, t: k.t, dauer: Math.max(0, ende - k.t), mb: menge(klein, k.t, ende) }; }).filter(k => !NICHT.includes(k.id) && k.dauer > 0);
    return { id: haupt.id, klein: klein.id, kapitel, dauer, mb: mb(klein.groesse) };
  }
  const mb = b => Math.max(1, Math.ceil((Number(b) || 0) / 1e6));
  /** So viel lädt der Abspieler höchstens: den ersten Teil (Anfang der Datei), die Teile, in denen das Kapitel liegt, und einen im Voraus. */
  function menge(v, von, bis) {
    const d = Number(v.dauer) || 1; let ab = 0, summe = 0, nach = false;
    for (const [i, teil] of v.teile.entries()) { const g = Number(teil && teil.groesse) || 0, a = ab / v.groesse * d, e = (ab + g) / v.groesse * d, drin = e > von && a < bis; if (i === 0 || drin || (nach && a >= bis)) summe += g; if (nach && a >= bis) nach = false; else if (drin) nach = true; ab += g; }
    return mb(summe);
  }

  function einrichten(o) {
    const basis = o.basis || BASIS, knoepfe = new Set(); let liste = null, laeuft = null, fenster = null, uhrwerk = 0, letzte = '', vorher = null;
    const holen = () => liste ? Promise.resolve(liste) : laeuft || (laeuft = (async () => {
      const ab = new AbortController(), w = setTimeout(() => ab.abort(), o.frist || FRIST);
      try { const r = await fetch(basis + 'videos.json', { signal: ab.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error('HTTP ' + r.status); const l = lesen(await r.json(), o.video); if (!l || !l.kapitel.length) throw new Error('kein Kapitel'); return (liste = l); }
      finally { clearTimeout(w); laeuft = null; } })());
    /** Adresse des Abspielers. rahmen: schmale Ansicht im Fenster; abschnitt: hält am Ende des Kapitels. Unbekannte Angaben übergeht die Seite. */
    const adresse = (kennung, imRahmen) => { const u = new URL('abspielen.html', basis), l = liste; u.searchParams.set('id', l ? (imRahmen ? l.klein : l.id) : o.video); if (kennung) { u.searchParams.set('kapitel', kennung); if (imRahmen) u.searchParams.set('abschnitt', '1'); } if (imRahmen) { u.searchParams.set('rahmen', '1'); u.searchParams.set('start', '1'); } return u.href; };
    /** Ein fremder Rahmen geht unter COEP nur mit „credentialless“; kann der Browser das nicht, bleibt der Weg über den Browser. o.rahmen() === false: nie ein Rahmen. */
    const rahmenGeht = () => (!o.rahmen || o.rahmen() !== false) && (('credentialless' in HTMLIFrameElement.prototype) || !(o.coep && o.coep()));
    const link = (kennung, klasse) => { const a = el('a', klasse || 'fpv-link', t('browser')); a.href = adresse(kennung, false); a.target = '_blank'; a.rel = 'noopener noreferrer'; a.dataset.fpvBrowser = ''; return a; };
    const zeile = (k, tun) => { const b = knopf('fpv-zeile', null, () => tun(k)); b.dataset.fpvKapitel = k.id || ''; const n = el('span', 'fpv-titel', k.titel); n.lang = 'de'; b.append(n, el('span', 'fpv-klein', uhr(k.dauer) + ' · ' + t('mb', { m: k.mb }))); return b; };
    const meldung = (text, nochmal) => { const d = el('div', 'fpv-meldung'); d.setAttribute('role', 'status'); d.append(el('p', null, text)); const z = el('div', 'fpv-knoepfe'); if (nochmal) z.append(knopf('fpv-k', t('nochmal'), nochmal)); z.append(link('')); d.append(z); return d; };

    /* ---------- das kleine Fenster ---------- */
    function bauen() {
      if (fenster) return fenster; vorher = document.activeElement;
      const f = el('section', 'fpv-fenster'); f.dataset.keinUe = ''; f.setAttribute('role', 'dialog'); f.setAttribute('aria-label', t('name'));
      const kopf = el('div', 'fpv-kopf'), titel = el('b', 'fpv-kopf-titel', t('name')), zurueck = knopf('fpv-rund'), zu_ = knopf('fpv-rund', null, () => zu()), gross = knopf('fpv-rund');
      zurueck.append(bild('liste')); zurueck.title = t('kapitel'); zurueck.setAttribute('aria-label', t('kapitel')); zurueck.hidden = true; zurueck.dataset.fpvListe = ''; zu_.append(bild('zu')); zu_.title = t('zu'); zu_.setAttribute('aria-label', t('zu')); zu_.dataset.fpvZu = '';
      gross.append(bild('gross')); gross.dataset.fpvGross = ''; const grossName = () => { const n = t(f.classList.contains('fpv-gross') ? 'klein' : 'gross'); gross.title = n; gross.setAttribute('aria-label', n); }; grossName();   // das Vollbild der Videoseite gibt es in der WebView nicht
      gross.addEventListener('click', () => { f.classList.toggle('fpv-gross'); f.style.left = f.style.top = f.style.right = f.style.bottom = ''; grossName(); });
      kopf.append(titel, zurueck, gross, zu_); const rumpf = el('div', 'fpv-rumpf'); f.append(kopf, rumpf); document.body.append(f);
      // am Kopf verschieben, immer ganz im Bild
      kopf.addEventListener('pointerdown', ev => { if (ev.target.closest('button') || ev.button > 0) return; const r = f.getBoundingClientRect(), dx = ev.clientX - r.left, dy = ev.clientY - r.top; kopf.setPointerCapture(ev.pointerId); f.classList.add('fpv-zieht');
        const geh = e => { f.style.left = Math.max(4, Math.min(e.clientX - dx, innerWidth - r.width - 4)) + 'px'; f.style.top = Math.max(4, Math.min(e.clientY - dy, innerHeight - r.height - 4)) + 'px'; f.style.right = f.style.bottom = 'auto'; };
        const aus = () => { f.classList.remove('fpv-zieht'); kopf.removeEventListener('pointermove', geh); kopf.removeEventListener('pointerup', aus); kopf.removeEventListener('pointercancel', aus); }; kopf.addEventListener('pointermove', geh); kopf.addEventListener('pointerup', aus); kopf.addEventListener('pointercancel', aus); });
      fenster = { f, titel, zurueck, rumpf, rahmen: null, kennungen: [] }; return fenster;
    }
    const platz = () => { if (!fenster) return; const f = fenster.f, r = f.getBoundingClientRect(); if (!f.style.left) return; if (r.right > innerWidth || r.bottom > innerHeight || r.left < 0 || r.top < 0) { f.style.left = f.style.top = f.style.right = f.style.bottom = ''; } };
    function zu() { clearTimeout(uhrwerk); if (!fenster) return false; fenster.f.remove(); fenster = null; const v = vorher; vorher = null; if (v && v.isConnected && v.getClientRects().length) v.focus({ preventScroll: true }); zeigen(); return true; }
    async function auf(kennungen, spielen) {
      const w = bauen(); w.kennungen = kennungen || []; clearTimeout(uhrwerk); w.rahmen = null; w.zurueck.hidden = true; w.titel.textContent = t('name');
      if (!liste) { const p = el('p', 'fpv-laedt', t('laedt')); p.setAttribute('role', 'status'); w.rumpf.replaceChildren(p); }
      try { await holen(); } catch (e) { if (fenster === w) w.rumpf.replaceChildren(meldung(t(navigator.onLine === false ? 'offline' : 'fehler'), () => auf(kennungen, spielen))); return; }
      if (fenster !== w) return;   // inzwischen geschlossen
      const da = liste.kapitel.filter(k => !w.kennungen.length || w.kennungen.includes(k.id)).sort((a, b) => w.kennungen.length ? w.kennungen.indexOf(a.id) - w.kennungen.indexOf(b.id) : 0), zeigenVon = da.length ? da : liste.kapitel;
      if (spielen && zeigenVon.length === 1) { abspielen(zeigenVon[0]); return; }
      const box = el('div', 'fpv-wahl'); for (const k of zeigenVon) box.append(zeile(k, abspielen)); w.rumpf.replaceChildren(el('p', 'fpv-satz', t('wahl')), box); box.querySelector('button')?.focus({ preventScroll: true });
    }
    function abspielen(k) {
      const w = bauen(); clearTimeout(uhrwerk); w.titel.textContent = k.titel || t('ganz'); letzte = k.id || ''; w.zurueck.hidden = false; w.zurueck.onclick = () => auf(w.kennungen);
      if (!rahmenGeht()) { const d = el('div', 'fpv-meldung'); d.append(link(letzte, 'fpv-k')); w.rumpf.replaceChildren(d); return; }
      const r = el('iframe', 'fpv-rahmen'); r.title = t('name') + ': ' + (k.titel || t('ganz')); r.setAttribute('credentialless', ''); r.setAttribute('allow', 'fullscreen; autoplay'); r.setAttribute('allowfullscreen', ''); r.referrerPolicy = 'no-referrer';
      r.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-downloads');   // nie die App selbst wegleiten (kein allow-top-navigation)
      r.src = adresse(letzte, true); const fuss = el('div', 'fpv-fuss'), hinweis = el('span', 'fpv-hinweis', ''); hinweis.setAttribute('role', 'status'); fuss.append(hinweis, link(letzte)); w.rahmen = r; w.rumpf.replaceChildren(r, fuss);
      uhrwerk = setTimeout(() => { if (fenster === w && w.rahmen === r && !r.dataset.bereit) hinweis.textContent = t('langsam'); }, o.frist || FRIST);
    }
    // Der Abspieler meldet sich: bereit, fehler, ende. Nur aus unserem Rahmen und nur von der Videoseite; mehr als ein Hinweis folgt daraus nie.
    addEventListener('message', ev => { const w = fenster, r = w && w.rahmen; if (!r || ev.source !== r.contentWindow || ev.origin !== new URL(basis).origin || !ev.data || ev.data.quelle !== 'fp-video') return;
      const h = w.rumpf.querySelector('.fpv-hinweis'); if (ev.data.art === 'bereit') { r.dataset.bereit = ''; clearTimeout(uhrwerk); if (h) h.textContent = ''; } else if (ev.data.art === 'fehler') { clearTimeout(uhrwerk); if (h) h.textContent = t('fehler'); } });
    addEventListener('resize', platz); document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && fenster && fenster.f.contains(document.activeElement)) { ev.stopPropagation(); zu(); } }, true);

    /* ---------- Kamera und Liste ---------- */
    const jetzt = () => { try { return (o.ansicht && o.ansicht()) || []; } catch { return []; } };
    function kamera() { const b = knopf('fpv-kamera', null, ev => { ev.stopPropagation(); const k = b.__fpv ? b.__fpv() : jetzt(); if (fenster && fenster.kennungen.join() === k.join()) zu(); else auf(k); }); b.append(bild('kamera')); b.hidden = true; b.dataset.keinUe = ''; b.dataset.fpvKamera = ''; knoepfe.add(b); zeigen(); return b; }
    /** Ein Knopf für eine Ansicht, die den Kopf der App verdeckt: nennt seine Kapitel selbst. */
    function kameraFuer(kennungen) { const b = kamera(); b.__fpv = typeof kennungen === 'function' ? kennungen : () => kennungen; zeigen(); return b; }
    function zeigen() { const a = jetzt(); for (const b of [...knoepfe]) { const k = b.__fpv ? b.__fpv() : a, aus = !k.length; if (b.hidden !== aus) b.hidden = aus; const n = t('kamera'); if (b.title !== n) { b.title = n; b.setAttribute('aria-label', n); } } }
    /** Abschnitt für die Hilfe. Ins Netz geht er erst nach „Kapitel zeigen“. vorher(k): etwa das Hilfefenster schließen. */
    function abschnitt(ort, vor) {
      const d = el('section', 'fpv-abschnitt'); d.dataset.keinUe = ''; d.dataset.fpvAbschnitt = ''; const inhalt = el('div'); d.append(el('h3', null, t('name')), el('p', 'fpv-satz', t('satz')), inhalt);
      const spiel = k => { if (vor) vor(k); const w = bauen(); w.kennungen = []; abspielen(k); };
      const malen = async () => { inhalt.replaceChildren(el('p', 'fpv-laedt', t('laedt'))); try { await holen(); } catch { inhalt.replaceChildren(meldung(t(navigator.onLine === false ? 'offline' : 'fehler'), malen)); return; }
        const box = el('div', 'fpv-wahl'); for (const k of liste.kapitel) box.append(zeile(k, spiel)); box.append(zeile({ id: '', titel: t('ganz'), dauer: liste.dauer, mb: liste.mb }, spiel)); inhalt.replaceChildren(box); };
      if (liste) void malen(); else { const b = knopf('fpv-k', t('zeigen'), malen); b.dataset.fpvZeigen = ''; inhalt.append(b); } if (ort) ort.append(d); return d;
    }
    return { kamera, kameraFuer, zeigen, liste: abschnitt, auf, zu, adresse, get offen() { return !!fenster; }, get fenster() { return fenster && fenster.f; } };
  }
  welt.FPVideoHandbuch = { FASSUNG, BASIS, einrichten, lesen, menge };
})(window);

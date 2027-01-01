// Gestellte Android-Hülle für die Aufnahme: läuft im Rahmen der App, VOR ihren Skripten.
// Die App fragt nach Capacitor und seinen Plugins (app/geraet.mjs). Hier stehen nur die Plugins, die der Film braucht:
//   Sprache   – die Spracheingabe des Geräts. Gesprochen wird über window.__sag(text, fertig).
//   Schweben  – das Mikrofon über anderen Apps. Die Leiste selbst zeichnet die Bühne nach (buehne.html, nach
//               paket/android/java/SchwebePlugin.java); hier ist nur die Seite des Plugins, die die App aufruft.
//   Geraet    – Mikrofon erlaubt.
// Alles Übrige (Kalender des Geräts, Updates, Drucken, Dateien) fehlt: die App behandelt es dann wie im Browser.
(() => {
  const horcher = {};
  const melde = (name, e, d = {}) => { for (const f of [...((horcher[name] || {})[e] || [])]) { try { f(d); } catch (x) { console.error(x); } } };
  const plugin = (name, methoden) => ({ addListener: async (e, f) => { ((horcher[name] ||= {})[e] ||= new Set()).add(f); return { remove: async () => { horcher[name][e].delete(f); } }; }, ...methoden });
  const buehne = () => { try { return window.parent !== window && window.parent.B && window.parent.B.schwebe || null; } catch { return null; } };
  const log = (window.__huelle = { rufe: [], erlaubt: false, an: false, texte: {}, einmal: false, hinten: false });
  const ruf = (was, d) => { log.rufe.push([was, d]); const b = buehne(); return b && b[was] ? b[was](d) : undefined; };

  // ── Sprache ──
  let hoert = null, letzter = '';
  const Sprache = plugin('Sprache', {
    verfuegbar: async () => ({ da: true, offline: true }),
    hoeren: () => new Promise((gut, schlecht) => { letzter = ''; hoert = { gut, schlecht }; }),
    halt: async () => { if (hoert) { const h = hoert; hoert = null; h.gut({ text: letzter }); } },
    abbrechen: async () => { if (hoert) { const h = hoert; hoert = null; h.schlecht(Object.assign(new Error('aborted'), { code: 'aborted' })); } },
  });
  window.__hoert = () => !!hoert;
  // Ein Wort nach dem anderen kommt als Zwischenergebnis, mit fertig=true ist der Satz zu Ende.
  window.__sag = (text, fertig) => { if (!hoert) return false; letzter = text; if (fertig) { const h = hoert; hoert = null; h.gut({ text }); } else melde('Sprache', 'zwischen', { text }); return true; };

  // ── Schweben ──
  const Schweben = plugin('Schweben', {
    darf: async () => ({ ueber: log.erlaubt }),
    // Android öffnet die Einstellung „Über anderen Apps anzeigen“; die Bühne zeigt sie nachgestellt und meldet zurück.
    erlauben: async (o) => { const r = await ruf('erlauben', o || {}); if (r && r.ueber) log.erlaubt = true; return { ueber: log.erlaubt }; },
    an: async (o) => { log.an = !!o.an; log.texte = o; ruf('texte', o); return { an: log.an && log.erlaubt }; },
    apps: async () => ({ apps: (window.__apps || []) }),
    oeffnen: async (o) => { const a = (window.__apps || []).find(x => x.paket === o.paket); if (!a) throw new Error('APP_FEHLT'); log.einmal = true; await ruf('oeffnen', o); },
    nachHinten: async () => { await ruf('nachHinten', {}); },
    sage: async (o) => { ruf('sage', o); },
    schliessen: async () => { ruf('schliessen', {}); },
  });
  window.__schwebe = { melde: (e) => melde('Schweben', e), log };

  // ── Geraet ──
  const Geraet = plugin('Geraet', { mikrofon: async () => ({ erlaubt: true }) });

  // Die WebView der App ist „verdeckt“, solange eine andere App vorn ist (die App fragt document.hidden).
  try { Object.defineProperty(document, 'hidden', { configurable: true, get: () => log.hinten }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (log.hinten ? 'hidden' : 'visible') }); } catch { /* dann ohne */ }
  window.__nachHinten = (hinten) => { if (log.hinten === !!hinten) return; log.hinten = !!hinten; document.dispatchEvent(new Event('visibilitychange')); };

  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { Sprache, Schweben, Geraet } };
})();

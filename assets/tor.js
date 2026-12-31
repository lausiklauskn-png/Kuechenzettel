/* Steht im <head> vor allem, was Verbindungen aufbauen könnte.
 * nb_internet: „an“ = die App darf ins Internet. Fehlt der Wert oder ist er anders, ist es aus. Dann sperrt der Browser selbst (Content-Security-Policy)
 * jede fremde Adresse, auch für nachgeladene Teile und Arbeiter, und Verbindungen von Gerät zu Gerät (WebRTC). Aufheben lässt sich das nur durch Neuladen.
 * Nicht darunter fällt, was der Browser selbst tut: er schaut bei GitHub nach, ob es eine neue Fassung der App gibt.
 * nb_knoten: „an“ = der Netz-Knoten (Mycel und Siegel) läuft und steht oben. */
(function () {
  "use strict";
  var w = document.documentElement, hol = function (k) { try { return localStorage.getItem(k) === "an"; } catch (_e) { return false; } };
  /* Schriftgröße, vor dem ersten Zeichnen: A··A (nb_schrift, 85 bis 150) mal Systemschrift. Im Browser vergrößert der Browser selbst; die Android-App
   * sagt sie der Seite (NotizblockGeraet). Die Wurzel trägt beides, --aa nur A··A: daran hängt der Kalender, der nicht mit der Systemschrift wächst. */
  (window.__nbSchrift = function () {
    var g = 100, s = 1; try { g = +localStorage.getItem("nb_schrift") || 100; } catch (_e) {} try { s = window.NotizblockGeraet ? +window.NotizblockGeraet.schrift() || 1 : 1; } catch (_e) {}
    g = Math.max(85, Math.min(150, g)); s = Math.max(0.8, Math.min(2, s)); var p = Math.round(g * s * 10) / 10; w.style.fontSize = p === 100 ? "" : p + "%"; w.style.setProperty("--aa", g / 100);
    try { window.dispatchEvent(new Event("resize")); } catch (_e) {}
  })();
  if (hol("nb_knoten")) w.classList.add("knoten-an");
  if (hol("nb_internet")) { w.classList.add("netz-an"); return; }
  var m = document.createElement("meta"), eigen = "'self' data: blob:";
  m.httpEquiv = "Content-Security-Policy";
  m.content = "default-src " + eigen + " 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'; connect-src " + eigen + " ipc: http://ipc.localhost; object-src 'none'; form-action 'self'";
  document.head.appendChild(m);
  ["RTCPeerConnection", "webkitRTCPeerConnection", "WebTransport"].forEach(function (n) { try { if (n in window) window[n] = undefined; } catch (_e) {} });
})();

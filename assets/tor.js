/* Steht im <head> vor allem, was Verbindungen aufbauen könnte.
 * nb_internet: „an“ = die App darf ins Internet. Fehlt der Wert oder ist er anders, ist es aus. Dann sperrt der Browser selbst (Content-Security-Policy)
 * jede fremde Adresse, auch für nachgeladene Teile und Arbeiter, und Verbindungen von Gerät zu Gerät (WebRTC). Aufheben lässt sich das nur durch Neuladen.
 * Nicht darunter fällt, was der Browser selbst tut: er schaut bei GitHub nach, ob es eine neue Fassung der App gibt.
 * nb_knoten: „an“ = der Netz-Knoten (Mycel und Siegel) läuft und steht oben. */
(function () {
  "use strict";
  var w = document.documentElement, hol = function (k) { try { return localStorage.getItem(k) === "an"; } catch (_e) { return false; } };
  /* Größe der App (A··A, nb_schrift, 85 bis 150 %) und Systemschrift, vor dem ersten Zeichnen.
   * A··A vergrößert alles, Schrift, Knöpfe und Leisten, und der Aufbau richtet sich nach dem Platz, der dann bleibt:
   *   'sicht'  Android-App, Handy und Tablet: über die Angabe viewport, die wirksame Breite wird kleiner
   *   'huelle' Windows-App: der Zoom des Fensters
   *   'schrift' Browser am PC: dort kann eine Seite sich nicht selbst vergrößern, es wächst nur die Schrift (alles andere macht Strg und +)
   * Die Systemschrift sagt in der Android-App das Gerät (NotizblockGeraet); im Browser vergrößert der Browser selbst. */
  var hier = window.NotizblockGeraet || /Android|iPhone|iPad|iPod/.test(navigator.userAgent) ? "sicht" : window.__TAURI_INTERNALS__ ? "huelle" : "schrift", meta = document.querySelector("meta[name=viewport]"), ab = meta && meta.content;
  w.dataset.groesse = hier;
  (window.__nbSchrift = function () {
    var g = 100, s = 1; try { g = +localStorage.getItem("nb_schrift") || 100; } catch (_e) {} try { s = window.NotizblockGeraet ? +window.NotizblockGeraet.schrift() || 1 : 1; } catch (_e) {}
    g = Math.max(85, Math.min(150, g)) / 100; s = Math.max(0.8, Math.min(2, s)); var f = hier === "schrift" ? g : 1, p = Math.round(f * s * 1000) / 10;
    w.style.fontSize = p === 100 ? "" : p + "%"; w.style.setProperty("--aa", f);
    if (hier === "sicht" && meta) { var soll = g === 1 && !w.dataset.war ? ab : ab.replace(/width=device-width,\s*/, "").replace(/initial-scale=[\d.]+/, "initial-scale=" + g + ", minimum-scale=" + g + ", maximum-scale=" + g); if (g !== 1) w.dataset.war = "1"; if (meta.content !== soll) meta.content = soll; }
    if (hier === "huelle") try { window.__TAURI_INTERNALS__.invoke("plugin:webview|set_webview_zoom", { value: g }).catch(function () {}); } catch (_e) {}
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

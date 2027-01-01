// Erfundene fremde Apps: gemeinsame Teile (Symbole, Griff der Gestensteuerung).
(() => {
  const S = (inhalt, farbe) => `<span class="symbol" style="background:${farbe}"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${inhalt}</svg></span>`;
  window.SYMBOL = {
    nachrichten: S('<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3.8 7.5l8.2 6 8.2-6"/>', 'linear-gradient(150deg,#4f8cf0,#2c5fc4)'),
    fotos: S('<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M4 17l5-5 3.5 3.5L15 13l5 4.5"/>', 'linear-gradient(150deg,#f2a33a,#d9682a)'),
    wetter: S('<circle cx="8" cy="9" r="3.2"/><path d="M8 3.2v1.3M2.9 9h1.3M4.3 5.3l.9.9M11.7 5.3l-.9.9"/><path d="M9.5 19h8a3.2 3.2 0 0 0 .4-6.4A4.6 4.6 0 0 0 9.2 14 2.6 2.6 0 0 0 9.5 19z" fill="#fff" fill-opacity=".25"/>', 'linear-gradient(150deg,#58b8e8,#2f86c2)'),
    uhr: S('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.2V12l3.2 2"/>', 'linear-gradient(150deg,#6d6f8a,#3c3e57)'),
    rechner: S('<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 15.5h.01M12 15.5h.01M15.5 15.5h.01"/>', 'linear-gradient(150deg,#7b8a9a,#4a5867)'),
  };
  // Griff am unteren Rand: von dort nach oben gewischt → Startbildschirm (wie die Gestensteuerung von Android)
  const g = document.getElementById('griff'); if (!g) return; let ab = null;
  g.addEventListener('pointerdown', e => { ab = e.clientY; g.setPointerCapture(e.pointerId); });
  g.addEventListener('pointermove', e => { if (ab !== null && ab - e.clientY > 36) { ab = null; try { parent.B.fremdZu('start'); } catch (x) { console.error(x); } } });
  g.addEventListener('pointerup', () => { ab = null; });
})();

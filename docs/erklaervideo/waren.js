// Der erfundene Prospekt des erfundenen Ladens „Mustermarkt“: Waren, Preise und selbst gezeichnete Bilder (SVG).
// Benutzt vom Prospekt als PDF (beispiel-bauen.mjs), von der Laden-App auf der Bühne (fremd/laden.html) und vom Bon.
// Keine Marken, keine echten Preise: alles ausgedacht.
(function (ziel) {
  const S = (inhalt) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100" role="img">${inhalt}</svg>`;
  const blatt = (x, y, d, f = '#4c9a4a') => `<path d="M${x} ${y}c6-9 16-10 22-6-4 9-14 12-22 6z" fill="${f}" transform="rotate(${d} ${x} ${y})"/>`;
  const glanz = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.6}" fill="#fff" opacity=".35" transform="rotate(-30 ${x} ${y})"/>`;
  const BILD = {
    aepfel: S(`<ellipse cx="60" cy="90" rx="44" ry="6" fill="#000" opacity=".08"/>
      <path d="M78 34c14-6 28 6 26 24-2 16-12 28-24 28-5 0-8-2-11-2-12-3-16-14-14-26 2-14 12-26 23-24z" fill="#8cc152"/>${glanz(88, 48, 7)}
      <path d="M82 34c0-7 2-11 6-14" stroke="#6b4a2a" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M40 32c15-7 31 6 29 26-2 18-14 30-27 30-5 0-8-2-12-2C17 83 12 70 14 57c2-16 14-28 26-25z" fill="#e2483d"/>${glanz(30, 50, 8)}
      <path d="M42 33c-1-8 1-13 5-17" stroke="#6b4a2a" stroke-width="3" fill="none" stroke-linecap="round"/>${blatt(46, 20, -20)}`),
    tomaten: S(`<ellipse cx="60" cy="90" rx="44" ry="6" fill="#000" opacity=".08"/>
      <circle cx="82" cy="60" r="27" fill="#e5392f"/>${glanz(72, 48, 8)}
      <path d="M82 36l5 9 10-3-6 8 8 6-10 1-2 10-5-9-9 4 5-9-8-6 10-1z" fill="#3f8f3c"/>
      <circle cx="40" cy="58" r="30" fill="#ee4b3b"/>${glanz(28, 44, 9)}
      <path d="M40 30l6 10 11-3-7 9 9 7-11 1-3 11-5-10-10 4 6-10-9-7 11-1z" fill="#4c9a4a"/>`),
    gurke: S(`<ellipse cx="60" cy="88" rx="46" ry="6" fill="#000" opacity=".08"/>
      <g transform="rotate(-24 60 52)"><rect x="6" y="36" width="108" height="32" rx="16" fill="#3f8f3c"/><rect x="6" y="36" width="108" height="13" rx="8" fill="#5bb055" opacity=".7"/>
      <g fill="#2f7a2e" opacity=".55"><circle cx="30" cy="58" r="2"/><circle cx="48" cy="60" r="2"/><circle cx="66" cy="57" r="2"/><circle cx="84" cy="60" r="2"/><circle cx="100" cy="56" r="2"/></g></g>`),
    moehren: S(`<ellipse cx="60" cy="90" rx="44" ry="6" fill="#000" opacity=".08"/>
      <g transform="rotate(20 60 50)"><path d="M44 24c10 0 14 4 13 12L50 90c-1 4-5 4-6 0L32 36c-1-8 3-12 12-12z" fill="#f08a24"/><path d="M36 44h10M37 56h8M40 68h7" stroke="#c96a10" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M44 24c-6-12-2-18 2-22 2 8 6 12 2 22zM44 24c2-12 10-16 16-16-2 8-8 12-12 17zM44 24C36 14 28 14 22 16c4 6 12 10 20 9z" fill="#4c9a4a"/></g>
      <g transform="rotate(-8 84 50)"><path d="M84 28c9 0 12 4 11 11l-6 48c-1 4-4 4-5 0l-10-48c-1-7 2-11 10-11z" fill="#f59a3c"/><path d="M78 46h9M80 58h7M82 70h6" stroke="#c96a10" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M84 28c-5-11-2-16 2-20 2 7 5 11 1 20zM84 28c2-10 9-14 14-14-2 7-7 10-11 15z" fill="#5bb055"/></g>`),
    bananen: S(`<ellipse cx="60" cy="90" rx="44" ry="6" fill="#000" opacity=".08"/>
      <path d="M20 30c4 34 34 54 78 44 4-1 6-5 3-8-36 2-58-12-68-40-2-5-14-2-13 4z" fill="#f4c430"/>
      <path d="M22 22c10 34 40 50 80 36 4-2 5-6 2-9-34 8-56-6-70-32-3-5-14-1-12 5z" fill="#ffd84a"/>
      <path d="M21 21c-3-6-2-10 2-12 4 0 8 4 9 9" fill="#8a6a2a"/><path d="M100 50l8-2 1 7-7 3z" fill="#8a6a2a"/>`),
    zitronen: S(`<ellipse cx="60" cy="90" rx="44" ry="6" fill="#000" opacity=".08"/>
      <path d="M58 58c0-16 12-26 26-26 10 0 18 6 24 2 2 10-2 16-2 24 0 16-12 26-26 26-12 0-22-10-22-26z" fill="#f2d21f"/>${glanz(78, 46, 7)}
      <path d="M10 56c0-17 13-28 28-28 11 0 19 6 26 2 2 11-2 17-2 26 0 17-13 28-28 28-13 0-24-11-24-28z" fill="#ffe23d"/>${glanz(30, 44, 8)}${blatt(58, 30, -40)}`),
    mandarinen: S(`<ellipse cx="60" cy="92" rx="46" ry="6" fill="#000" opacity=".08"/>
      <circle cx="38" cy="66" r="22" fill="#f58a1f"/><circle cx="82" cy="66" r="22" fill="#f79a2e"/><circle cx="60" cy="40" r="22" fill="#fba53a"/>${glanz(52, 30, 7)}${glanz(30, 58, 6)}${glanz(74, 58, 6)}
      <circle cx="60" cy="24" r="2.6" fill="#3f8f3c"/>${blatt(62, 22, -25)}
      <path d="M60 6L8 90h104z" fill="none" stroke="#d6453b" stroke-width="2.2" stroke-dasharray="5 5" stroke-linejoin="round"/>`),
    kaffee: S(`<ellipse cx="60" cy="92" rx="36" ry="6" fill="#000" opacity=".08"/>
      <path d="M30 22h60l-4 68H34z" fill="#6b3b22"/><path d="M30 22l6-12h48l6 12z" fill="#55301c"/><path d="M36 10h48v5H36z" fill="#3e2314"/>
      <rect x="40" y="40" width="40" height="32" rx="5" fill="#f3e3c4"/><ellipse cx="60" cy="56" rx="10" ry="7" fill="#6b3b22"/><path d="M52 57c5-6 11-6 16 0" stroke="#f3e3c4" stroke-width="2" fill="none"/>`),
    landbrot: S(`<ellipse cx="60" cy="88" rx="48" ry="6" fill="#000" opacity=".08"/>
      <path d="M12 70c-6-26 18-44 48-44s54 18 48 44c-1 8-8 14-18 14H30c-10 0-17-6-18-14z" fill="#c98a4b"/>
      <path d="M12 70c-6-26 18-44 48-44s54 18 48 44c-14-22-82-22-96 0z" fill="#dba463"/>
      <path d="M38 40l8 22M58 36l6 24M78 40l4 20" stroke="#f1d3a6" stroke-width="5" stroke-linecap="round"/>`),
    butter: S(`<ellipse cx="60" cy="88" rx="46" ry="6" fill="#000" opacity=".08"/>
      <path d="M14 44l14-14h78l-14 14z" fill="#ffe680"/><rect x="14" y="44" width="78" height="38" rx="3" fill="#ffd84a"/><path d="M92 44l14-14v38l-14 14z" fill="#e9bd2e"/>
      <rect x="26" y="54" width="54" height="18" rx="4" fill="#fff6c8"/><path d="M34 63h38" stroke="#e9bd2e" stroke-width="3" stroke-linecap="round"/>`),
    eier: S(`<ellipse cx="60" cy="92" rx="48" ry="6" fill="#000" opacity=".08"/>
      <ellipse cx="28" cy="50" rx="13" ry="17" fill="#fbf3e2"/><ellipse cx="60" cy="48" rx="13" ry="17" fill="#f6e8cf"/><ellipse cx="92" cy="50" rx="13" ry="17" fill="#fbf3e2"/>
      <path d="M8 58h104l-6 28c-1 4-4 6-8 6H22c-4 0-7-2-8-6z" fill="#cdbb95"/><path d="M8 58h104v8H8z" fill="#b9a67e"/>
      <path d="M44 66v22M76 66v22" stroke="#b9a67e" stroke-width="3"/>`),
    konfituere: S(`<ellipse cx="60" cy="92" rx="34" ry="6" fill="#000" opacity=".08"/>
      <rect x="34" y="14" width="52" height="14" rx="4" fill="#c9433f"/><path d="M36 28h48c4 6 6 10 6 16v36c0 6-4 10-10 10H40c-6 0-10-4-10-10V44c0-6 2-10 6-16z" fill="#d6293f"/>
      <rect x="38" y="48" width="44" height="26" rx="5" fill="#fde9ea"/><circle cx="60" cy="61" r="7" fill="#d6293f"/>${blatt(60, 54, -30, '#3f8f3c')}<path d="M36 34c0 14 0 30 2 46" stroke="#fff" stroke-width="3" opacity=".3" fill="none" stroke-linecap="round"/>`),
  };
  // [Kennung, Name, Einheit, Preis] in der Reihenfolge des Prospekts; je Seite sechs
  const SEITEN = [
    { titel: 'Frisch und knackig', waren: [['aepfel', 'Äpfel', '1 kg', '1,79'], ['tomaten', 'Tomaten', '500 g', '1,49'], ['gurke', 'Salatgurke', 'Stück', '0,69'], ['moehren', 'Möhren', '1 kg', '0,99'], ['bananen', 'Bananen', '1 kg', '1,29'], ['zitronen', 'Zitronen', 'Netz 500 g', '0,99']] },
    { titel: 'Fürs Frühstück', waren: [['mandarinen', 'Mandarinen', 'Netz 1 kg', '1,99'], ['kaffee', 'Kaffee', '500 g', '4,49'], ['landbrot', 'Landbrot', '750 g', '1,89'], ['butter', 'Butter', '250 g', '1,69'], ['eier', 'Eier', '10 Stück', '2,19'], ['konfituere', 'Konfitüre', '450 g', '1,59']] },
  ];
  // Zeichen des Ladens: ein kleines Geschäft mit Markise (kein Buchstabe, keine Ähnlichkeit mit einer Marke gewollt)
  const ZEICHEN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" role="img"><rect width="48" height="48" rx="12" fill="#fff"/><path d="M10 20l3-9h22l3 9z" fill="#1f7a3d"/><path d="M10 20a4.7 4.7 0 0 0 9.3 0 4.7 4.7 0 0 0 9.4 0 4.7 4.7 0 0 0 9.3 0" fill="#d6293f"/><path d="M13 25v12h22V25" fill="none" stroke="#1f7a3d" stroke-width="3" stroke-linejoin="round"/><rect x="20.5" y="28" width="7" height="9" rx="1" fill="#1f7a3d"/></svg>`;
  ziel.MUSTERMARKT = { name: 'Mustermarkt', zeile: 'Angebote der Woche', gueltig: 'gültig bis Samstag, 9. Januar', BILD, SEITEN, ZEICHEN };
})(typeof window !== 'undefined' ? window : globalThis);

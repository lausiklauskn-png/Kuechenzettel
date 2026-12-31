// Notizbuch-Logo – Szenen-Quelle (three.js). Drei Ideen: a, b, c.  Aufruf über render.mjs
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Farben der Privaten Akte (aus logo-basic gemessen)
export const F = { tief:'#1b4fd6', blau:'#2f86ee', himmel:'#5fc0f5', tuerkis:'#2cc7c4', petrol:'#1fae9f',
  orange:'#f4701a', gold:'#fcae3c', pfirsich:'#fdd3a0', papier:'#fbfdff' };

function verlauf(stops, winkel = 45, n = 512) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
  const a = winkel * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), h = n / 2;
  const L = h * (Math.abs(dx) + Math.abs(dy));
  const gr = g.createLinearGradient(h - dx * L, h + dy * L, h + dx * L, h - dy * L);
  stops.forEach(([p, col]) => gr.addColorStop(p, col)); g.fillStyle = gr; g.fillRect(0, 0, n, n);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function linien(n = 512, zahl = 60, farbe = 'rgba(120,150,190,.35)', quer = true) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
  g.fillStyle = F.papier; g.fillRect(0, 0, n, n); g.fillStyle = farbe;
  for (let i = 0; i < zahl; i++) { const p = (i + .5) * n / zahl; quer ? g.fillRect(0, p, n, 1.2) : g.fillRect(p, 0, 1.2, n); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// UV flach aus zwei Achsen der Bounding-Box
function flachUV(geo, a = 'x', b = 'y') {
  geo.computeBoundingBox(); const bb = geo.boundingBox, p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  const g = { x: i => p.getX(i), y: i => p.getY(i), z: i => p.getZ(i) };
  for (let i = 0; i < p.count; i++) {
    uv[2 * i] = (g[a](i) - bb.min[a]) / (bb.max[a] - bb.min[a] || 1);
    uv[2 * i + 1] = (g[b](i) - bb.min[b]) / (bb.max[b] - bb.min[b] || 1);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
}
function rundRechteck(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function platte(w, h, r, d, fase = .03) {
  const g = new THREE.ExtrudeGeometry(rundRechteck(w - 2 * fase, h - 2 * fase, r), { depth: d - 2 * fase, bevelEnabled: true,
    bevelThickness: fase, bevelSize: fase, bevelSegments: 5, curveSegments: 24 });
  g.translate(0, 0, -(d - 2 * fase) / 2); return flachUV(g);
}
const lack = (map, o = {}) => new THREE.MeshPhysicalMaterial({ map, roughness: .32, metalness: 0, clearcoat: .7, clearcoatRoughness: .18,
  envMapIntensity: .75, ...o });
const papierM = (map) => new THREE.MeshStandardMaterial({ color: '#ffffff', map, roughness: .85, envMapIntensity: .7 });
function netz(geo, mat, eltern, pos) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (pos) m.position.set(...pos); eltern.add(m); return m; }

// Flammen-Blatt der Privaten Akte als gebogenes 3D-Blatt (Lesezeichen)
function blatt(h, b, biegung, farben, dicke = .05, neigung = .55) {
  // linsenförmiger Körper auf einem Gitter: glatte Normalen, keine Facetten
  const nu = 28, nv = 64, pos = [], uv = [], idx = [];
  for (const seite of [1, -1]) { const off = pos.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const v = j / nv, u = i / nu * 2 - 1, w = b * 3.3 * Math.pow(v, .62) * Math.pow(1 - v, .8) + .004;
      const x = neigung * b * v * v * 1.6 - .25 * b * Math.sin(v * Math.PI) + u * w * .5;
      const z = biegung * v * v * h * .35 + u * u * .1 * b + seite * dicke * .5 * Math.sqrt(Math.max(0, 1 - u * u)) * Math.min(1, w / (b * .3));
      pos.push(x, v * h, z); uv.push(i / nu, v);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = off + j * (nu + 1) + i, c = a + nu + 1;
      seite > 0 ? idx.push(a, a + 1, c, a + 1, c + 1, c) : idx.push(a, c, a + 1, a + 1, c, c + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, lack(verlauf(farben, 80), { roughness: .6, clearcoat: .08, envMapIntensity: .35 }));
}
function flamme(eltern, pos, m = 1, dreh = 0) {
  const gr = new THREE.Group();
  const gross = blatt(1.75 * m, .66 * m, -.35, [[0, F.orange], [.55, '#f88a1f'], [1, F.gold]], .07);
  const klein = blatt(1.3 * m, .52 * m, .35, [[0, '#f9a03a'], [1, F.pfirsich]], .05, .7);
  klein.rotation.z = -.85; klein.position.set(.3 * m, -.05 * m, .1); gross.rotation.z = .02;
  [gross, klein].forEach(b => { b.castShadow = b.receiveShadow = true; gr.add(b); });
  gr.position.set(...pos); gr.rotation.y = dreh; eltern.add(gr); return gr;
}
function unendlich(eltern, pos, m, mat) { // feine geprägte ∞ auf dem Deckel
  class L extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const a = t * 2 * Math.PI, d = 1 + Math.sin(a) ** 2; return o.set(m * Math.cos(a) / d, m * .9 * Math.sin(a) * Math.cos(a) / d, .012 * Math.sin(a * 2 + .7)); } }
  const g = new THREE.TubeGeometry(new L(), 200, m * .075, 12, true); g.scale(1, 1, .45);
  return netz(g, mat, eltern, pos);
}


// Deckel: blasser Aquarellton + echtes Zeichen der Privaten Akte als geprägtes, leicht verlaufenes Muster
const TOENE = { hell: ['#bcdcf9', '#d3ecfb', '#e3f5f6', '#c4efe9'], mittel: ['#8fc3f5', '#b4dcf9', '#cdeff4', '#9fe6de'], zart: ['#d9eafb', '#ecf6fd', '#f3fbfa', '#daf5f0'] };
async function deckelMitLogo(W, H, ton = 'hell', breite = .8, n = 1024) {
  const bild = new Image(); bild.src = './pa-motiv.png'; await bild.decode();
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), t = TOENE[ton];
  const gr = g.createLinearGradient(0, n, n, 0); t.forEach((f, i) => gr.addColorStop(i / (t.length - 1), f)); g.fillStyle = gr; g.fillRect(0, 0, n, n);
  // dunklerer, „zusammengelaufener“ Rand wie bei Aquarell – hebt das Buch auf Weiß ab
  const rd = g.createRadialGradient(n / 2, n / 2, n * .38, n / 2, n / 2, n * .74); rd.addColorStop(0, 'rgba(40,120,225,0)'); rd.addColorStop(1, 'rgba(40,120,225,.55)'); g.fillStyle = rd; g.fillRect(0, 0, n, n);
  const bw = breite * n, bh = bw * (bild.height / bild.width) * (W / H), x = (n - bw) / 2, y = (n - bh) / 2   /* Kasten des Zeichens exakt mittig auf der Deckelfläche */;
  g.filter = `blur(${n * .022}px)`; g.globalAlpha = .55; g.drawImage(bild, x, y, bw, bh);      // verlaufener Hof („Wassereffekt“)
  // Prägekanten: Licht oben links, Schatten unten rechts
  const v = n * .0045;
  g.filter = `brightness(0) invert(1) blur(${n * .002}px)`; g.globalAlpha = .9; g.drawImage(bild, x - v, y - v * 1.2, bw, bh);
  g.filter = `brightness(0) blur(${n * .003}px)`; g.globalAlpha = .3; g.drawImage(bild, x + v, y + v * 1.2, bw, bh);
  g.filter = `blur(${n * .0012}px)`; g.globalAlpha = .96; g.drawImage(bild, x, y, bw, bh); g.filter = 'none'; g.globalAlpha = 1;
  const farbe = new THREE.CanvasTexture(c); farbe.colorSpace = THREE.SRGBColorSpace; farbe.anisotropy = 16;
  // Höhenkarte für die Prägung: Zeichen erhaben, weiche Kante
  const h = document.createElement('canvas'); h.width = h.height = n; const k = h.getContext('2d'); k.fillStyle = '#000'; k.fillRect(0, 0, n, n);
  k.filter = `brightness(0) invert(1) blur(${n * .003}px)`; k.drawImage(bild, x, y, bw, bh);
  const hoehe = new THREE.CanvasTexture(h); hoehe.anisotropy = 16;
  return { farbe, hoehe };
}
// schlichtes Lesezeichen: kurzes, leicht geschwungenes Seidenband
function seidenband(eltern, pos, laenge = .75, breite = .3) {
  const nu = 6, nv = 30, p = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = j / nv, u = i / nu - .5; const kerbe = v > .8 ? (v - .8) / .2 * .16 * (1 - Math.abs(u) * 2) : 0;
    p.push(u * breite + .1 * v * v * laenge, v * laenge - kerbe * laenge, -.32 * Math.sin(v * 1.9) * laenge); uv.push(i / nu, v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return netz(g, new THREE.MeshPhysicalMaterial({ map: verlauf([[0, F.orange], [1, F.gold]], 90), roughness: .5, side: THREE.DoubleSide, sheen: .6, sheenColor: new THREE.Color('#ffe0b0') }), eltern, pos);
}

// ───────── Idee A: geschlossenes Notizbuch, Gummiband, Flammen-Lesezeichen ─────────
async function ideeA(o = {}) {
  const g = new THREE.Group(), W = 3.15, H = 3.9;
  const dk = await deckelMitLogo(W, H, o.ton ?? 'mittel', o.logobreite ?? .8);
  const deck = lack(dk.farbe, { clearcoat: .25, roughness: .55, bumpMap: dk.hoehe, bumpScale: o.praegung ?? 14 });
  netz(platte(W, H, .26, .1), lack(verlauf([[0, '#1640b8'], [1, F.petrol]], 38)), g, [0, 0, -.3]);
  const seiten = new RoundedBoxGeometry(W - .3, H - .22, .5, 4, .05); flachUV(seiten, 'x', 'z');
  netz(seiten, papierM(linien(512, 46, 'rgba(110,140,180,.5)', true)), g, [0, 0, 0]);
  netz(platte(W, H, .26, .1), deck, g, [0, 0, .3]);
  const ruecken = new RoundedBoxGeometry(.26, H - .26, .7, 6, .13); flachUV(ruecken, 'z', 'y');
  netz(ruecken, lack(verlauf([[0, '#1238a8'], [1, '#1f66dc']], 80)), g, [-W / 2 + .05, 0, 0]);
  // Gummiband
  const band = new RoundedBoxGeometry(o.bandbreite ?? .24, H + .07, .78, 4, .035); flachUV(band, 'x', 'y');
  netz(band, new THREE.MeshPhysicalMaterial({ map: verlauf([[0, F.orange], [1, F.gold]], 80), roughness: .5, clearcoat: .3 }), g, [o.bandx ?? .92, 0, 0]);
  const lz = o.lesezeichen ?? 'band';
  if (lz === 'flamme') flamme(g, [-.5, H / 2 - .35, 0], .9, .15); else if (lz === 'band') seidenband(g, [o.seidex ?? -.55, H / 2 - .12, .02]);
  // Klaus: lehnt leicht nach HINTEN (Oberkante vom Betrachter weg). Erst drehen, dann um die waagerechte Bildachse kippen: so wandert die Oberkante gerade nach hinten, ohne seitliche Schieflage
  g.rotation.order = 'XYZ'; g.rotation.set(-(o.kipp ?? 12) * Math.PI / 180, -(o.dreh ?? 19) * Math.PI / 180, 0);
  return g;
}

// ───────── Idee B: aufgeschlagenes Buch, zwei Flügel wie die ∞, Flamme aus der Mitte ─────────
function ideeB() {
  const g = new THREE.Group(), T = 3.5, B = 2.55;
  const profil = (dir) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(dir * B, 0); s.lineTo(dir * B, .2);
    s.bezierCurveTo(dir * 1.7, .5, dir * .55, .7, 0, .16); s.closePath(); return s; };
  const ext = { depth: T, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 3, curveSegments: 40 };
  const pm = papierM(linien(512, 16, 'rgba(90,140,200,.42)', true));
  [-1, 1].forEach(d => { const ge = new THREE.ExtrudeGeometry(profil(d), ext); ge.translate(0, 0, -T / 2); flachUV(ge, 'x', 'z'); netz(ge, pm, g, [0, .1, 0]); });
  // Deckel: links tiefblau, rechts türkis, in der Mitte geknickt (Flügel)
  [-1, 1].forEach(d => {
    const ge = platte(B + .45, T + .6, .26, .14); ge.rotateX(-Math.PI / 2); flachUV(ge, 'x', 'z');
    const m = netz(ge, lack(d < 0 ? verlauf([[0, F.tief], [1, F.himmel]], 20) : verlauf([[0, F.himmel], [.5, F.tuerkis], [1, F.petrol]], -20)), g);
    m.position.set(d * (B + .45) / 2, .03, 0); });
  const rue = new THREE.CylinderGeometry(.14, .14, T + .6, 24); rue.rotateX(Math.PI / 2); netz(rue, lack(null, { color: '#2f86ee' }), g, [0, .02, 0]);
  const fl = flamme(g, [-.05, .3, -.9], 1.25, 0); fl.rotation.x = -.75;
  g.rotation.set(.95, -.38, .05);
  return g;
}

// ───────── Idee C: Ringbuch mit Stift ─────────
function ideeC() {
  const g = new THREE.Group(), W = 3, H = 4;
  netz(platte(W, H, .22, .09), lack(verlauf([[0, '#1640b8'], [1, F.petrol]], 38)), g, [0, 0, -.27]);
  const seiten = new RoundedBoxGeometry(W - .12, H - .12, .42, 4, .04); flachUV(seiten, 'x', 'z');
  netz(seiten, papierM(linien(512, 40, 'rgba(110,140,180,.5)', true)), g, [.03, 0, 0]);
  netz(platte(W, H, .22, .09), lack(verlauf([[0, F.tief], [.4, F.blau], [.7, F.himmel], [1, F.tuerkis]], 38)), g, [0, 0, .27]);
  const ringM = new THREE.MeshPhysicalMaterial({ color: '#dff6f6', metalness: 1, roughness: .18, envMapIntensity: 1.6 });
  for (let i = 0; i < 8; i++) { const t = new THREE.TorusGeometry(.4, .055, 14, 48); t.rotateX(Math.PI / 2); netz(t, ringM, g, [-W / 2 + .12, -H / 2 + .42 + i * (H - .84) / 7, 0]); }
  // Stift
  const st = new THREE.Group(), R = .15, L = 3.1;
  const sch = new THREE.CylinderGeometry(R, R, L, 6); flachUV(sch, 'x', 'y');
  netz(sch, lack(verlauf([[0, F.orange], [1, F.gold]], 90), { roughness: .3 }), st);
  netz(new THREE.CylinderGeometry(R, .035, .45, 6), new THREE.MeshStandardMaterial({ color: '#f6d9b0', roughness: .7 }), st, [0, -L / 2 - .225, 0]);
  netz(new THREE.ConeGeometry(.05, .16, 12).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: '#16357f', roughness: .4 }), st, [0, -L / 2 - .45, 0]);
  netz(new THREE.CylinderGeometry(R * 1.04, R * 1.04, .22, 24), ringM, st, [0, L / 2 + .11, 0]);
  netz(new THREE.CylinderGeometry(R, R, .3, 24), new THREE.MeshPhysicalMaterial({ color: F.tuerkis, roughness: .5 }), st, [0, L / 2 + .37, 0]);
  st.position.set(.45, .1, .5); st.rotation.set(0, 0, -.6); g.add(st);
  g.rotation.set(.22, -.6, .1);
  return g;
}

export async function rendern(idee, n = 2048, opt = {}) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(n, n); r.setClearColor(0x000000, 0);
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = opt.belichtung ?? 1.0;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const sz = new THREE.Scene(), pm = new THREE.PMREMGenerator(r);
  sz.environment = pm.fromScene(new RoomEnvironment(), .04).texture; sz.environmentIntensity = opt.umgebung ?? .55;
  const hoch = (opt.hoehe ?? (idee === 'a' ? 9 : 0)) * Math.PI / 180, ab = opt.abstand ?? (idee === 'a' ? 13 : 17);
  const kam = new THREE.PerspectiveCamera(idee === 'a' ? 28 : 22, 1, .1, 100); kam.position.set(0, ab * Math.sin(hoch), ab * Math.cos(hoch)); kam.lookAt(0, 0, 0);
  const sonne = new THREE.DirectionalLight('#fff6ea', 2.4); sonne.position.set(-4, 7, 9); sonne.castShadow = true;
  sonne.shadow.mapSize.set(4096, 4096); sonne.shadow.radius = 9; sonne.shadow.bias = -.0004; sonne.shadow.normalBias = .02;
  Object.assign(sonne.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 }); sz.add(sonne);
  const kante = new THREE.DirectionalLight('#9fe9ff', 1.3); kante.position.set(6, 2, -4); sz.add(kante);
  const warm = new THREE.DirectionalLight('#ffd0a0', .5); warm.position.set(5, -3, 6); sz.add(warm);
  const obj = await ({ a: ideeA, b: ideeB, c: ideeC })[idee](opt);
  const kiste = new THREE.Box3().setFromObject(obj), mitte = kiste.getCenter(new THREE.Vector3());
  obj.position.sub(mitte); sz.add(obj);
  r.render(sz, kam);
  return r.domElement.toDataURL('image/png');
}

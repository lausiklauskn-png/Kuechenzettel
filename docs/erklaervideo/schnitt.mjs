// Schnitt: aus der Aufnahme (_roh/<name>/) werden die Tonspur, kapitel.json und der Film in drei Größen.
//
//   MUSIK_A=/pfad/ruhig.mp3 MUSIK_W=/pfad/schnell.mp3 node docs/erklaervideo/schnitt.mjs [quer]
//   … --nur-ton          nur die Tonspur neu rechnen und unter die fertigen Bilder legen (Musik tauschen; das Bild bleibt, wie es ist)
//   … --ton=/pfad/x.wav  statt der gerechneten Tonspur eine fertige Datei nehmen
//
// Musik: A (ruhig) vom Titel bis vor Kapitel 4, W (schnell) im Kapitel „Mikrofon“, dann wieder A. Der Schlussakkord von A fällt auf die
// Schlusskarte. Die Musikdateien liegen nie im Depot. Die Zahlen unter STUECK gelten nur für genau diese beiden Stücke.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { lade } from './zeiten.mjs';
import { KENNUNG, FPS, kapitelListe } from './film.mjs';
import { SR, wavLesen, wavSchreiben, tock } from './ton.mjs';

const arg = n => (process.argv.find(a => a.startsWith('--' + n + '=')) || '').slice(n.length + 3);
const NAME = process.argv.slice(2).find(a => !a.startsWith('--')) || 'quer', NUR_TON = process.argv.includes('--nur-ton');
const F = lade(NAME), FF = process.env.FFMPEG || 'ffmpeg';
// gemessen: ohne = fast stille Stelle (drei ganze Takte bei 104 Schlägen), akkord = Schlussakkord, ende = Ausklang vorbei
const STUECK = { A: { db: -4.2, ohne: [186.923, 193.846], akkord: 226.8, ende: 233.5 }, W: { db: -3.7, ab: 18.4 } };
const ff = args => { const r = spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr || 'ffmpeg'); };
const auf = t => Math.ceil(t * FPS) / FPS;
// Der Film endet erst, wenn die Musik ausgeklungen ist: die Schlusskarte steht so lange.
const akkordBei = F.marke('schluss') + 0.3, DAUER = auf(Math.max(F.dauer, akkordBei + STUECK.A.ende - STUECK.A.akkord - 0.5));
const kapitel = kapitelListe(F); fs.writeFileSync(path.join(F.ROH, 'kapitel.json'), JSON.stringify(kapitel, null, 1));

// ── Tonspur ──
const TON = arg('ton') || path.join(F.ROH, 'ton.wav');
function musik() {
  const lese = (n, v) => { if (!process.env[v]) throw new Error(v + '=… fehlt'); const z = path.join(F.ROH, 'musik-' + n + '.wav'); ff(['-i', process.env[v], '-ac', '2', '-ar', String(SR), '-c:a', 'pcm_s24le', z]); const w = wavLesen(z); fs.rmSync(z); return w; };
  const A = lese('A', 'MUSIK_A'), W = lese('W', 'MUSIK_W'), n = Math.round(DAUER * SR), l = new Float32Array(n), r = new Float32Array(n);
  // Ein Stück von `ab` (Stelle im Stück) bei `t0` bis `t1` (Film) einmischen, mit weichem Ein- und Ausblenden gleicher Lautheit
  const misch = (S, db, ab, t0, t1, rein, raus) => { const g = 10 ** (db / 20), von = Math.round(ab * SR); for (let i = 0, m = Math.round((t1 - t0) * SR), o = Math.round(t0 * SR); i < m; i++) { const q = von + i, z = o + i; if (q < 0 || q >= S.l.length || z < 0 || z >= n) continue; const t = i / SR, e = rein ? Math.sin(Math.min(1, t / rein) * Math.PI / 2) : 1, a = raus ? Math.sin(Math.min(1, (t1 - t0 - t) / raus) * Math.PI / 2) : 1; l[z] += S.l[q] * g * e * a; r[z] += S.r[q] * g * e * a; } };
  const a = STUECK.A, w = STUECK.W, t4 = F.marke('kapitel:4') - 0.6, t5 = F.marke('kapitel:5') - 0.6, B = 3;   // B: Länge des Übergangs
  if (t4 + B > a.ohne[0]) throw new Error('der erste Teil ist länger als das Stück A bis zur stillen Stelle');
  if (w.ab + t5 - t4 + 2 * B > 185) throw new Error('das Kapitel „Mikrofon“ ist länger als das Stück W');
  misch(A, a.db, 0, 0, t4 + B / 2, 0, B);
  misch(W, w.db, w.ab, t4 - B / 2, t5 + B / 2, B, B);
  const naht = akkordBei - (a.akkord - a.ohne[1]);               // Film-Zeit der Naht über der stillen Stelle
  misch(A, a.db, a.ohne[0] - (naht - (t5 - B / 2)), t5 - B / 2, naht + 0.03, B, 0.06);
  misch(A, a.db, a.ohne[1] - 0.03, naht - 0.03, DAUER, 0.06, 0.6);
  const klang = tock(); for (const k of F.klicks) { const o = Math.round(k * SR); for (let i = 0; i < klang.length && o + i < n; i++) { l[o + i] += klang[i] * 0.16; r[o + i] += klang[i] * 0.16; } }
  wavSchreiben(TON, l, r);
  console.log(`Ton: A bis ${t4.toFixed(1)} s · W bis ${t5.toFixed(1)} s · A bis ${DAUER.toFixed(1)} s, Schlussakkord bei ${akkordBei.toFixed(1)} s`);
}
if (!arg('ton')) musik();

// ── Bild ──
const GROESSEN = [[1080, 26, 2600, '4.1'], [720, 25.5, 1200, '3.1'], [480, 25.5, 600, '3.1']]   // Höhe, Güte, höchste Datenrate, Level; alle drei zusammen höchstens 50 MB. Ton nicht unter 96k: mit 64k übersteuerte er (+3,3 dB);
const stumm = q => path.join(F.ROH, `bild-${q}p.mp4`), fertig = q => path.join(F.ROH, `${KENNUNG}-${q}p.mp4`);
if (!NUR_TON) {
  const b = F.Z.bilder, liste = path.join(F.ROH, 'bilder.txt');
  fs.writeFileSync(liste, 'ffconcat version 1.0\n' + b.map((x, i) => `file 'bilder/${x.datei}'\nduration ${Math.max(0.001, (i + 1 < b.length ? F.v(b[i + 1].t) : DAUER) - F.v(x.t)).toFixed(6)}`).join('\n') + `\nfile 'bilder/${b[b.length - 1].datei}'\n`);
  // In den Kamerafahrten ändert sich jedes Bild ganz: dort reicht die halbe Datenrate
  const zonen = []; let an = null; for (const m of F.marken) { if (/^zoom:(an|ab)$/.test(m.n)) an = m.t; if (/^zoom:(da|weg)$/.test(m.n) && an != null) { zonen.push(`${Math.round(an * FPS)},${Math.round(m.t * FPS)},b=0.5`); an = null; } }
  const key = kapitel.map(k => k.t.toFixed(3)).join(',');
  const t0 = Date.now();
  await Promise.all(GROESSEN.map(([q, crf, max, level]) => new Promise((gut, schlecht) => {
    const p = spawn(FF, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', liste, '-vf', `fps=${FPS},scale=-2:${q}:flags=lanczos:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p`, '-t', DAUER.toFixed(3), '-an', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-level', level, '-crf', String(crf), '-maxrate', max + 'k', '-bufsize', 2 * max + 'k', '-g', String(FPS * 5), '-force_key_frames', key, ...(zonen.length ? ['-x264-params', 'zones=' + zonen.join('/')] : []), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', stumm(q)], { stdio: ['ignore', 'inherit', 'inherit'] });
    p.on('exit', c => c ? schlecht(new Error('ffmpeg ' + q)) : (console.log(`  ${q}p nach ${((Date.now() - t0) / 1000).toFixed(0)} s`), gut()));
  })));
}
// ── Zusammenlegen: das Bild wird kopiert, nur der Ton ist neu ──
let summe = 0;
for (const [q] of GROESSEN) { ff(['-i', stumm(q), '-i', TON, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '96k', '-t', DAUER.toFixed(3), '-movflags', '+faststart', fertig(q)]); const g = fs.statSync(fertig(q)).size; summe += g; console.log(`${path.basename(fertig(q))}: ${(g / 1e6).toFixed(2)} MB`); }
console.log(`zusammen ${(summe / 1e6).toFixed(2)} MB · ${DAUER.toFixed(2)} s`); for (const k of kapitel) console.log(`  ${k.t.toFixed(3).padStart(8)}  ${k.id}`);

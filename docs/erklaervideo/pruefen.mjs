// Prüft den fertigen Film (nicht die Aufnahme): Standbilder zum Ansehen und Messwerte.
//
//   node docs/erklaervideo/pruefen.mjs [quer] [--fassung=720] [--alle=3]
//
// Schreibt nach _roh/<name>/pruefung/<Fassung>/:
//   bogen-NN.jpg     Standbilder alle N Sekunden (12 je Bogen, mit Zeit im Bild)
//   kapitel.jpg      das Bild genau an jeder Kapitelsekunde aus kapitel.json (dorthin springt die Kapitelleiste)
//   bericht.json     Dauer, Format, schwarze Bilder, stille Stellen im Ton, stehende Bilder (Tafel), Lautheit
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { lade } from './zeiten.mjs';
import { KENNUNG } from './film.mjs';

const NAME = process.argv.slice(2).find(a => !a.startsWith('--')) || 'quer';
const wert = (n, d) => (process.argv.find(a => a.startsWith('--' + n + '=')) || '').split('=')[1] || d;
const Q = wert('fassung', '720'), ALLE = Number(wert('alle', '3'));
const FF = process.env.FFMPEG || 'ffmpeg', FP = process.env.FFPROBE || 'ffprobe';
const F = lade(NAME), FILM = path.join(F.ROH, `${KENNUNG}-${Q}p.mp4`);
if (!fs.existsSync(FILM)) { console.error('fehlt: ' + FILM); process.exit(2); }
const ZIEL = path.join(F.ROH, 'pruefung', Q + 'p'); fs.rmSync(ZIEL, { recursive: true, force: true }); fs.mkdirSync(ZIEL, { recursive: true });
const ff = (args, opt = {}) => spawnSync(FF, ['-hide_banner', '-nostats', ...args], { encoding: 'utf8', maxBuffer: 1 << 28, ...opt });
const SCHRIFT = ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'].find(f => fs.existsSync(f));
const zeitImBild = SCHRIFT ? `,drawtext=fontfile=${SCHRIFT}:text='%{pts\\:hms}':x=8:y=8:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=5` : '';

const sonde = JSON.parse(spawnSync(FP, ['-v', 'error', '-show_entries', 'format=duration,size:stream=codec_name,profile,level,pix_fmt,width,height,r_frame_rate,bit_rate,sample_rate,channels', '-of', 'json', FILM], { encoding: 'utf8' }).stdout);
const dauer = Number(sonde.format.duration);

// 1 · Bögen: alle N Sekunden ein Bild
ff(['-y', '-loglevel', 'error', '-i', FILM, '-vf', `fps=1/${ALLE}:start_time=${(ALLE / 2).toFixed(2)},scale=640:360${zeitImBild},tile=4x3:padding=4:color=white`, '-q:v', '4', path.join(ZIEL, 'bogen-%02d.jpg')]);

// 2 · Kapitel: das Bild genau an der Sprungstelle
const kapitel = JSON.parse(fs.readFileSync(path.join(F.ROH, 'kapitel.json'), 'utf8'));
const kNr = i => 'kap-' + String(i).padStart(2, '0') + '.jpg';
kapitel.forEach((k, i) => ff(['-y', '-loglevel', 'error', '-ss', k.t.toFixed(3), '-i', FILM, '-frames:v', '1', '-vf', `scale=640:360`, '-q:v', '3', path.join(ZIEL, kNr(i))]));
ff(['-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', path.join(ZIEL, 'kap-*.jpg'), '-vf', `tile=5x${Math.ceil(kapitel.length / 5)}:padding=4:color=white`, '-q:v', '3', path.join(ZIEL, 'kapitel.jpg')]);
kapitel.forEach((k, i) => fs.rmSync(path.join(ZIEL, kNr(i)), { force: true }));

// 3 · Messwerte
const zeilen = (re, text) => [...text.matchAll(re)].map(m => m.slice(1).map(Number));
const schwarz = zeilen(/black_start:([\d.]+) black_end:([\d.]+)/g, ff(['-i', FILM, '-vf', 'blackdetect=d=0.1:pix_th=0.10', '-an', '-f', 'null', '-']).stderr);
const stehend = zeilen(/freeze_start: ([\d.]+)[\s\S]*?freeze_duration: ([\d.]+)/g, ff(['-i', FILM, '-vf', 'freezedetect=n=0.003:d=3', '-an', '-f', 'null', '-']).stderr).map(([a, d]) => ({ ab: +a.toFixed(2), dauer: +d.toFixed(2) }));
const tonText = ff(['-i', FILM, '-vn', '-af', 'silencedetect=noise=-50dB:d=0.7,ebur128=peak=true', '-f', 'null', '-']).stderr;
const stille = zeilen(/silence_start: (-?[\d.]+)[\s\S]*?silence_duration: ([\d.]+)/g, tonText).map(([a, d]) => ({ ab: +a.toFixed(2), dauer: +d.toFixed(2) }));
const zus = tonText.slice(tonText.lastIndexOf('Summary:')), zahl = re => { const m = zus.match(re); return m ? Number(m[1]) : null; };
// Ton bis zum Ende: Pegel der letzten drei Sekunden und der Sekunde davor
const ende = ff(['-ss', Math.max(0, dauer - 3).toFixed(2), '-i', FILM, '-vn', '-af', 'astats=metadata=0:measure_perchannel=none', '-f', 'null', '-']).stderr;
const rmsEnde = Number((ende.match(/RMS level dB: (-?[\d.]+|-inf)/) || [])[1]);

const tafel = { ab: F.marke('tafel:still'), bis: F.marke('tafel:ende') };
const tafelSteht = stehend.find(s => tafel.ab != null ? s.ab < tafel.ab + 0.6 && s.ab + s.dauer > tafel.ab + 3 : s.ab < 20 && s.dauer >= 5);
const bericht = {
  film: path.basename(FILM), dauer: +dauer.toFixed(2), groesseMB: +(sonde.format.size / 1e6).toFixed(2), format: sonde.streams,
  schwarzeBilder: schwarz, stilleImTon: stille, tonLetzteDreiSekundenRmsDb: rmsEnde,
  lautheit: { lufs: zahl(/I:\s*(-?[\d.]+) LUFS/), spanne: zahl(/LRA:\s*(-?[\d.]+) LU/), spitze: zahl(/Peak:\s*(-?[\d.]+) dBFS/) },
  tafelStehtStill: tafelSteht || null, stehendeBilderAb3s: stehend, kapitel,
};
fs.writeFileSync(path.join(ZIEL, 'bericht.json'), JSON.stringify(bericht, null, 1));
console.log(`${bericht.film}: ${bericht.dauer} s, ${bericht.groesseMB} MB`);
console.log(`  schwarze Bilder: ${schwarz.length ? JSON.stringify(schwarz) : 'keine'}`);
console.log(`  stille Stellen im Ton (unter −50 dB, ab 0,7 s): ${stille.length ? JSON.stringify(stille) : 'keine'} · letzte 3 s: ${rmsEnde} dB`);
console.log(`  Lautheit ${bericht.lautheit.lufs} LUFS, Spanne ${bericht.lautheit.spanne} LU, Spitze ${bericht.lautheit.spitze} dBFS`);
console.log(`  Tafel steht still: ${tafelSteht ? `${tafelSteht.dauer} s ab ${tafelSteht.ab} s` : 'NICHT GEFUNDEN'}`);
console.log(`  Bögen: ${fs.readdirSync(ZIEL).filter(f => f.startsWith('bogen')).length} in ${ZIEL}`);

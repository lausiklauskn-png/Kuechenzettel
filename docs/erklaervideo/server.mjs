// Kleiner Server für die Aufnahme (aus Workflow-PDF-Pro und Private-Akte docs/erklaervideo): "/" ist dieser Ordner
// (Bühne, Hand, fremde Apps), "/app/" ist die echte App (Web-Teil aus paket/web.mjs), "/repo/" das Depot (nur für das
// Logo in voller Größe). Alles auf EINEM Ursprung, damit die Bühne in den Rahmen greifen kann (Hand fährt zu echten Knöpfen).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.pdf': 'application/pdf',
  '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.onnx': 'application/octet-stream', '.gz': 'application/gzip',
  '.webp': 'image/webp', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8', '.cjs': 'text/javascript', '.map': 'application/json', '.bin': 'application/octet-stream' };

export function starteServer(buehneDir, appDir, repoDir) {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    let root = buehneDir;
    if (p.startsWith('/app/')) { root = appDir; p = p.slice(4); }
    else if (repoDir && p.startsWith('/repo/docs/vorschau/logo/')) { root = repoDir; p = p.slice(5); }
    if (p.endsWith('/')) p += 'index.html';
    const datei = path.join(root, p);
    if (!datei.startsWith(root) || /[\\/]_roh[\\/](?!www)/.test(datei) && root === buehneDir) { res.writeHead(403); return res.end(); }
    fs.readFile(datei, (err, data) => {
      if (err) { res.writeHead(404); return res.end('nicht da'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(datei).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(data);
    });
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ srv, url: `http://127.0.0.1:${srv.address().port}` })));
}

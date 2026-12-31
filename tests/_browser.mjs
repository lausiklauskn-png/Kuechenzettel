/* Browser und kleiner Dateiserver für die Proben. Nimmt playwright-core (npm install) und den Chromium, den es im Gerät gibt. */
import { createServer } from "node:http";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
export const WURZEL = join(dirname(fileURLToPath(import.meta.url)), "..");
const TYP = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".gz": "application/gzip" };
export function chromium() { const o = process.env.PW_BROWSERS || "/opt/pw-browsers"; if (process.env.CHROMIUM) return process.env.CHROMIUM; if (!existsSync(o)) return undefined; return [join(o, "chromium"), ...readdirSync(o).filter((d) => d.startsWith("chromium-")).flatMap((d) => ["chrome-linux64", "chrome-linux"].map((l) => join(o, d, l, "chrome")))].find((p) => existsSync(p) && !readdirSyncSicher(p)); }
const readdirSyncSicher = (p) => { try { readdirSync(p); return true; } catch { return false; } };
export async function dateien() {
  const s = createServer((q, a) => { let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html"; const f = join(WURZEL, p);
    if (!f.startsWith(WURZEL) || !existsSync(f) || /node_modules|\.git\//.test(f) || readdirSyncSicher(f)) { a.writeHead(404); return a.end(); } a.writeHead(200, { "content-type": TYP[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); a.end(readFileSync(f)); });
  await new Promise((r) => s.listen(0, "127.0.0.1", r)); return { basis: `http://127.0.0.1:${s.address().port}/`, ende: () => s.close() };
}
export async function starten() { const pw = await import("playwright-core"); const b = await (pw.chromium || pw.default.chromium).launch({ executablePath: chromium(), args: ["--no-sandbox"] }); return { browser: b, ...await dateien() }; }

/* Was die Hülle auf dem Gerät mehr kann als der Browser: Android (Capacitor, Plugins aus paket/android/java) und Windows (Tauri). Im Browser ist alles hier leer. */
export const android = () => !!globalThis.Capacitor?.isNativePlatform?.();
/** Als App installiert (APK oder Windows): kein Vorrat des Browsers, kein Installieren-Knopf. */
export const alsPaket = () => android() || !!globalThis.__TAURI_INTERNALS__;
/** Ein Befehl an die Windows-Hülle (paket/windows/src-tauri/src/main.rs) */
export const windows = (befehl, d) => globalThis.__TAURI_INTERNALS__.invoke(befehl, d);
export const plugin = (name) => (android() && globalThis.Capacitor.Plugins?.[name]) || null;
const b64 = (blob) => new Promise((gut, schlecht) => { const r = new FileReader(); r.onload = () => gut(String(r.result).split(',')[1] || ''); r.onerror = () => schlecht(r.error); r.readAsDataURL(blob); });
/** Android: Speichern-Dialog. → Name der Datei, '' = abgebrochen, null = geht hier nicht */
export async function speichern(blob, name) { const P = plugin('AppDatei'); if (!P) return null; return (await P.speichern({ name, typ: blob.type.split(';')[0] || 'application/octet-stream', b64: await b64(blob) })).ort || ''; }
export async function teilen(blob, name) { const P = plugin('AppDatei'); if (!P) return false; await P.teilen({ name, titel: name, typ: blob.type.split(';')[0] || 'application/octet-stream', b64: await b64(blob) }); return true; }
/** Android: die WebView kann nicht drucken. Jede Seite geht als Bild (A4) an den Druckdialog des Geräts. */
export async function drucken(seiten, name) {
  const P = plugin('Drucken'); if (!P) return false; const { id } = await P.beginne(), stueck = async (text) => { for (let i = 0; i < text.length; i += 4e5) await P.teil({ id, text: text.slice(i, i + 4e5) }); };
  await stueck('<!DOCTYPE html><meta charset="utf-8"><style>@page{size:A4;margin:0}body{margin:0}img{display:block;width:100%;page-break-after:always}</style>'); for (const s of seiten) await stueck(`<img src="data:image/jpeg;base64,${await b64(s)}">`); await P.drucke({ id, name }); return true;
}
/** Android fragt vor dem ersten Hören nach dem Mikrofon. */
export async function mikrofon() { const P = plugin('Geraet'); return P ? !!(await P.mikrofon().catch(() => ({}))).erlaubt : true; }

/* Schaut im Emulator in die Seite der Prüf-App (nur dort ist das Fernsteuern an): node paket/android/seite.mjs <paket> "<Ausdruck>"  · „absturz“ beendet die Seite, „fest“ hält sie an. */
import { execFileSync } from "node:child_process";
const [paket, was] = process.argv.slice(2), adb = (...a) => execFileSync("adb", a, { encoding: "utf8" }).trim();
const pid = adb("shell", "pidof", paket).split(/\s+/)[0]; adb("forward", "tcp:9333", `localabstract:webview_devtools_remote_${pid}`);
const ziele = await (await fetch("http://127.0.0.1:9333/json")).json(), ziel = ziele.find((z) => /localhost/.test(z.url)) || ziele[0]; if (!ziel) throw new Error("keine Seite");
const w = new WebSocket(ziel.webSocketDebuggerUrl); await new Promise((g, s) => { w.onopen = g; w.onerror = () => s(new Error("keine Verbindung")); }); const schick = (method, params = {}) => w.send(JSON.stringify({ id: 1, method, params }));
if (was === "absturz") { schick("Page.crash"); await new Promise((g) => setTimeout(g, 800)); process.exit(0); }
if (was === "fest") { schick("Runtime.evaluate", { expression: "setTimeout(() => { for (;;); }, 200)" }); await new Promise((g) => setTimeout(g, 800)); process.exit(0); }
const r = await new Promise((g, s) => { setTimeout(() => s(new Error("keine Antwort")), 15000); w.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id === 1) g(m); }; schick("Runtime.evaluate", { expression: was, awaitPromise: true, returnByValue: true }); });
if (r.result?.exceptionDetails) { console.error(JSON.stringify(r.result.exceptionDetails).slice(0, 600)); process.exit(1); } console.log(JSON.stringify(r.result?.result?.value)); process.exit(0);

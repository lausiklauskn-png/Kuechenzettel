import { createRequire } from 'node:module';
const EV = new URL('..', import.meta.url).pathname.replace(/\/$/, ''), ERK = process.env.ERKUNDEN || `${EV}/_roh/erkunden`;   // EV: docs/erklaervideo · ERK: Arbeitsordner (nicht im Depot)
const { chromium } = createRequire(import.meta.url)('playwright');
const env = { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de_DE:de', LC_ALL: 'de_DE.UTF-8', LC_MESSAGES: 'de_DE.UTF-8' };
const F = [['shell --lang=de', { env, args: ['--no-sandbox', '--lang=de'] }], ['voll', { env, channel: 'chromium', args: ['--no-sandbox'] }], ['voll --lang=de', { env, channel: 'chromium', args: ['--no-sandbox', '--lang=de'] }], ['voll ohne env --lang=de-DE', { channel: 'chromium', args: ['--no-sandbox', '--lang=de-DE'] }]];
for (const [name, opt] of F) {
  try { const b = await chromium.launch(opt); const p = await (await b.newContext({ locale: 'de-DE', viewport: { width: 500, height: 80 } })).newPage();
    await p.setContent('<form><input type="date" id="d"><input type="time" id="t" required><button>ok</button></form>');
    await p.screenshot({ path: `sprache2-${F.findIndex(x => x[0] === name)}.png` });
    console.log(name, '|', await p.evaluate(() => { const t = document.getElementById('t'); return t.validationMessage; }), '|', await b.version());
    await b.close(); } catch (e) { console.log(name, 'FEHLER', String(e).slice(0, 200)); }
}

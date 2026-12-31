/* Rechnet Bedeutungen in einem eigenen Arbeiter, damit die App bedienbar bleibt. Nach native/familienakte-meaning-worker.js aus der Privaten Akte.
 * Alles kommt aus dem geprüften Vorrat auf dem Gerät (app/bedeutung.mjs legt ihn an); eine fremde Adresse wird hier nie geholt. */
let rohr = null, reihe = Promise.resolve();
async function auf({ vorrat, basis }) {
  const c = await caches.open(vorrat); self.fetch = async (ein) => { const u = new URL(ein instanceof Request ? ein.url : ein, basis).href; if (!u.startsWith(basis)) throw new Error('Fremde Adresse'); return (await c.match(u)) || new Response('', { status: 404 }); };
  const bib = await import(URL.createObjectURL(new Blob([await (await c.match(basis + 'lib/transformers.min.js')).text()], { type: 'text/javascript' }))), e = bib.env;
  Object.assign(e, { allowRemoteModels: false, allowLocalModels: true, useBrowserCache: false, localModelPath: basis }); Object.assign(e.backends.onnx.wasm, { wasmPaths: basis + 'lib/', numThreads: 1, proxy: false });
  rohr = await bib.pipeline('feature-extraction', 'model', { quantized: true });
}
self.onmessage = ({ data: d }) => { reihe = reihe.then(async () => { if (d.auf) { await auf(d.auf); return true; } const v = new Float32Array((await rohr(d.text, { pooling: 'mean', normalize: true })).data); if (v.length !== 384 || v.some((x) => !Number.isFinite(x))) throw new Error('Vektor'); return v; }).then((gut) => self.postMessage({ id: d.id, gut }), (f) => self.postMessage({ id: d.id, fehler: String(f?.message || f) })); };

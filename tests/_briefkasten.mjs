/* Nachgebauter Briefkasten (Datei-Post) im Speicher, nur so weit, wie die Proben ihn brauchen. Er sieht wie der echte nur Verschlüsseltes. */
export function briefkasten() {
  const faecher = new Map(); let n = 0, stand = 0; const kopf = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "x-stand" };
  const json = (r, d, status = 200) => r.fulfill({ status, headers: kopf, contentType: "application/json", body: JSON.stringify(d) });
  return { schreiben: () => n, faecher, async antworte(r) {
    const q = r.request(), art = q.method(), weg = new URL(q.url()).pathname.replace("/api/briefkasten", ""), t = q.headers()["x-fach-token"]; if (art === "OPTIONS") return r.fulfill({ status: 204, headers: kopf }); if (art !== "GET") n++;
    if (weg === "/faecher") { const d = q.postDataJSON(); faecher.set(d.fach, { token: d.token, teile: new Map() }); return json(r, { bleibt: !!d.bleibt, fach: d.fach }); }
    let m = /^(\/tuer)?\/([0-9a-f]{32})(?:\/(tuer|teil\/([0-9a-f]+)))?$/.exec(weg); if (!m) return json(r, { fehler: "weg" }, 404); const f = faecher.get(m[2]); if (!f) return json(r, { fehler: "fach" }, 410); if (f.token !== t) return json(r, { fehler: "ausweis" }, 403);
    if (m[3] === "tuer") { const d = q.postDataJSON(); faecher.set(d.fach, { token: d.token, teile: new Map() }); return json(r, {}); }
    if (!m[4]) { if (art === "DELETE") { faecher.delete(m[2]); return json(r, {}); } return json(r, { teile: Object.fromEntries([...f.teile].map(([k, x]) => [k, x.stand])) }); }
    const x = f.teile.get(m[4]); if (art === "GET") return x ? r.fulfill({ status: 200, headers: { ...kopf, "x-stand": String(x.stand) }, contentType: "application/octet-stream", body: x.bytes }) : json(r, { fehler: "teil" }, 404);
    if ((x?.stand || 0) !== Number(q.headers()["x-stand"])) return json(r, { fehler: "stand" }, 409); if (art === "DELETE") { f.teile.delete(m[4]); return json(r, {}); } f.teile.set(m[4], { stand: ++stand, bytes: q.postDataBuffer() }); return json(r, { stand });
  } };
}

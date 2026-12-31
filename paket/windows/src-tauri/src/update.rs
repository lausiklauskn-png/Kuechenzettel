//! Updates vom eigenen Server, nach dem Muster der Familienakte (windows/src-tauri/src/update.rs). Unter `basis` liegen aktuell-windows.json, .sig (Ed25519 über genau diese Bytes)
//! und das Setup. Die App glaubt nur der Unterschrift: ein geknackter Server kann kein fremdes Programm unterschieben, ein alter Stand gilt nie als neu, und die Adresse
//! des Setups setzt die App selbst zusammen, nie aus einer Angabe des Servers. Ort und Schlüssel sind dieselben wie bei der Android-App (paket/android/update-ziel.json).
use base64::{engine::general_purpose::STANDARD, Engine};
use ed25519_dalek::{Signature, VerifyingKey};
use sha2::{Digest, Sha256};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::time::Duration;

const FEED: &str = "aktuell-windows.json";
const MAX_FEED: u64 = 64 * 1024;
const MAX_SIG: u64 = 1024;
const MAX_SETUP: u64 = 512 * 1024 * 1024;
const SPKI_KOPF: [u8; 12] = [0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00];

#[derive(Debug, Clone, serde::Deserialize)]
pub struct Ziel { pub basis: String, pub app: String, pub datei: String, pub schluessel: String }
pub fn ziel() -> Ziel { serde_json::from_str(include_str!("../../../android/update-ziel.json")).expect("update-ziel.json") }

#[derive(Debug, Clone, PartialEq)]
pub struct Angebot { pub version: String, pub datei: String, pub sha256: String, pub groesse: u64 }

fn teile(v: &str) -> Option<[u32; 3]> {
    let p: Vec<&str> = v.split('.').collect();
    if p.len() != 3 { return None; }
    let mut aus = [0u32; 3];
    for (i, s) in p.iter().enumerate() {
        if s.is_empty() || s.len() > 4 || !s.bytes().all(|b| b.is_ascii_digit()) { return None; }
        aus[i] = s.parse().ok()?;
    }
    Some(aus)
}
/// a ist echt neuer als b (beide X.Y.Z); alles andere: nein.
fn neuer(a: &str, b: &str) -> bool { matches!((teile(a), teile(b)), (Some(x), Some(y)) if x > y) }

fn echt(daten: &[u8], sig: &[u8], schluessel: &str) -> bool {
    let Ok(spki) = STANDARD.decode(schluessel.trim()) else { return false };
    if spki.len() != 44 || spki[..12] != SPKI_KOPF || sig.len() != 64 { return false; }
    let Ok(k) = VerifyingKey::from_bytes(spki[12..].try_into().unwrap()) else { return false };
    k.verify_strict(daten, &Signature::from_bytes(sig.try_into().unwrap())).is_ok()
}

/// None = die installierte Fassung ist die neueste.
pub fn auswerten(z: &Ziel, feed: &[u8], sig: &[u8], installiert: &str) -> Result<Option<Angebot>, &'static str> {
    if z.schluessel.trim().is_empty() { return Err("UPDATE_NICHT_EINGERICHTET"); }
    let sig = std::str::from_utf8(sig).ok().and_then(|t| STANDARD.decode(t.trim()).ok()).ok_or("UPDATE_UNTERSCHRIFT_FALSCH")?;
    if !echt(feed, &sig, &z.schluessel) { return Err("UPDATE_UNTERSCHRIFT_FALSCH"); }
    let f: serde_json::Value = serde_json::from_slice(feed).map_err(|_| "UPDATE_UNGUELTIG")?;
    let (v, w) = (f["version"].as_str().unwrap_or(""), &f["windows"]);
    if f["format"].as_u64() != Some(1) || f["app"].as_str() != Some(z.app.as_str()) || teile(v).is_none() || !w.is_object() { return Err("UPDATE_UNGUELTIG"); }
    if !neuer(v, installiert) { return Ok(None); }
    let (datei, sha, groesse) = (w["datei"].as_str().unwrap_or(""), w["sha256"].as_str().unwrap_or(""), w["groesse"].as_u64().unwrap_or(0));
    let sha_gut = sha.len() == 64 && sha.bytes().all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b));
    if datei != format!("{}-Windows-{v}-x64-setup.exe", z.datei) || !sha_gut || groesse == 0 || groesse > MAX_SETUP { return Err("UPDATE_UNGUELTIG"); }
    Ok(Some(Angebot { version: v.into(), datei: datei.into(), sha256: sha.into(), groesse }))
}

/// Schreibt nach ordner/<datei>.teil, prüft Größe und SHA-256 und benennt erst dann um. Alte Reste im Ordner gehen weg.
fn speichern(mut quelle: impl Read, ordner: &Path, a: &Angebot, mut stand: impl FnMut(u64)) -> Result<PathBuf, &'static str> {
    std::fs::create_dir_all(ordner).map_err(|_| "UPDATE_SPEICHER")?;
    if let Ok(alt) = std::fs::read_dir(ordner) { for e in alt.flatten() { if e.path().is_file() { let _ = std::fs::remove_file(e.path()); } } }
    let (fertig, teil) = (ordner.join(&a.datei), ordner.join(format!("{}.teil", a.datei)));
    let r = (|| {
        let (mut aus, mut h, mut n, mut b) = (std::fs::File::create(&teil).map_err(|_| "UPDATE_SPEICHER")?, Sha256::new(), 0u64, vec![0u8; 1 << 16]);
        loop {
            let k = quelle.read(&mut b).map_err(|_| "UPDATE_NICHT_ERREICHBAR")?;
            if k == 0 { break; }
            n += k as u64;
            if n > a.groesse { return Err("UPDATE_BESCHAEDIGT"); }
            aus.write_all(&b[..k]).map_err(|_| "UPDATE_SPEICHER")?;
            h.update(&b[..k]);
            stand(n);
        }
        aus.sync_all().map_err(|_| "UPDATE_SPEICHER")?;
        let hex: String = h.finalize().iter().map(|x| format!("{x:02x}")).collect();
        if n != a.groesse || hex != a.sha256 { Err("UPDATE_BESCHAEDIGT") } else { Ok(()) }
    })();
    if let Err(e) = r { let _ = std::fs::remove_file(&teil); return Err(e); }
    std::fs::rename(&teil, &fertig).map_err(|_| "UPDATE_SPEICHER")?;
    Ok(fertig)
}

fn frage(url: &str, geduld: Duration) -> Result<impl Read, &'static str> {
    let r = ureq::AgentBuilder::new().redirects(0).timeout_connect(Duration::from_secs(15)).build().get(url).timeout(geduld).set("Cache-Control", "no-cache").call().map_err(|_| "UPDATE_NICHT_ERREICHBAR")?;
    if r.status() != 200 { return Err("UPDATE_NICHT_ERREICHBAR"); }
    Ok(r.into_reader())
}
fn klein(url: &str, grenze: u64) -> Result<Vec<u8>, &'static str> {
    let mut aus = Vec::new();
    frage(url, Duration::from_secs(30))?.take(grenze + 1).read_to_end(&mut aus).map_err(|_| "UPDATE_NICHT_ERREICHBAR")?;
    if aus.len() as u64 > grenze { Err("UPDATE_UNGUELTIG") } else { Ok(aus) }
}
/// Fragt den Server und wertet aus.
pub fn pruefen(z: &Ziel, installiert: &str) -> Result<Option<Angebot>, &'static str> {
    if z.schluessel.trim().is_empty() { return Err("UPDATE_NICHT_EINGERICHTET"); }
    let url = format!("{}{FEED}", z.basis);
    auswerten(z, &klein(&url, MAX_FEED)?, &klein(&format!("{url}.sig"), MAX_SIG)?, installiert)
}
/// Lädt das Setup eines geprüften Angebots.
pub fn laden(z: &Ziel, a: &Angebot, ordner: &Path, stand: impl FnMut(u64)) -> Result<PathBuf, &'static str> {
    speichern(frage(&format!("{}{}", z.basis, a.datei), Duration::from_secs(30 * 60))?, ordner, a, stand)
}

#[cfg(test)]
mod tests {
    use super::*;
    use ed25519_dalek::{Signer, SigningKey};
    use std::collections::HashMap;

    fn paar(saat: u8, basis: &str) -> (SigningKey, Ziel) {
        let k = SigningKey::from_bytes(&[saat; 32]);
        let mut spki = SPKI_KOPF.to_vec();
        spki.extend_from_slice(k.verifying_key().as_bytes());
        (k, Ziel { basis: basis.into(), schluessel: STANDARD.encode(spki), ..ziel() })
    }
    fn feed(v: &str, datei: &str, inhalt: &[u8]) -> Vec<u8> {
        let sha: String = Sha256::digest(inhalt).iter().map(|x| format!("{x:02x}")).collect();
        serde_json::to_vec(&serde_json::json!({ "format": 1, "app": "notizblock", "version": v, "windows": { "datei": datei, "groesse": inhalt.len(), "sha256": sha } })).unwrap()
    }
    fn sig(k: &SigningKey, d: &[u8]) -> Vec<u8> { STANDARD.encode(k.sign(d).to_bytes()).into_bytes() }
    fn name(v: &str) -> String { format!("Notizblock-Windows-{v}-x64-setup.exe") }
    /// Ein kleiner Server auf diesem Rechner
    fn server(dateien: HashMap<String, Vec<u8>>) -> String {
        let l = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let ort = format!("http://{}/", l.local_addr().unwrap());
        std::thread::spawn(move || for s in l.incoming() {
            let mut s = s.unwrap();
            let (mut b, mut n) = ([0u8; 4096], 0);
            while !b[..n].windows(4).any(|w| w == b"\r\n\r\n") { let k = s.read(&mut b[n..]).unwrap_or(0); if k == 0 { break; } n += k; }
            let zeile = String::from_utf8_lossy(&b[..n]).to_string();
            let pfad = zeile.split(' ').nth(1).unwrap_or("/").trim_start_matches('/').to_string();
            let (kopf, inhalt) = dateien.get(&pfad).map(|d| ("200 OK", d.clone())).unwrap_or(("404 Not Found", vec![]));
            let _ = s.write_all(format!("HTTP/1.1 {kopf}\r\nContent-Length: {}\r\nConnection: close\r\n\r\n", inhalt.len()).as_bytes());
            let _ = s.write_all(&inhalt);
        });
        ort
    }

    #[test] fn die_app_traegt_schluessel_und_ort_der_android_app() {
        let z = ziel();
        assert_eq!((z.app.as_str(), z.datei.as_str(), z.basis.as_str()), ("notizblock", "Notizblock", "https://family-projekt.de/updates/notizblock/"));
        assert_eq!(STANDARD.decode(&z.schluessel).unwrap()[..12], SPKI_KOPF);
    }
    #[test] fn von_1_0_0_auf_1_0_1_ueber_einen_echten_server() {
        let (k, z0) = paar(7, "");
        let setup = vec![42u8; 200_000];
        let f = feed("1.0.1", &name("1.0.1"), &setup);
        let ort = server(HashMap::from([(FEED.to_string(), f.clone()), (format!("{FEED}.sig"), sig(&k, &f)), (name("1.0.1"), setup.clone())]));
        let z = Ziel { basis: ort, ..z0 };
        let a = pruefen(&z, "1.0.0").unwrap().expect("1.0.0 sieht 1.0.1");
        assert_eq!(a.version, "1.0.1");
        assert_eq!(pruefen(&z, "1.0.1"), Ok(None));
        let ordner = std::env::temp_dir().join(format!("nb-update-{}", std::process::id()));
        let mut zuletzt = 0;
        let p = laden(&z, &a, &ordner, |n| zuletzt = n).unwrap();
        assert_eq!((std::fs::read(&p).unwrap(), zuletzt), (setup, 200_000));
        assert_eq!(p.file_name().unwrap().to_str().unwrap(), name("1.0.1"));
        let falsch = Angebot { sha256: "ab".repeat(32), ..a };
        assert_eq!(laden(&z, &falsch, &ordner, |_| {}), Err("UPDATE_BESCHAEDIGT"));
        assert_eq!(std::fs::read_dir(&ordner).unwrap().count(), 0);
        let _ = std::fs::remove_dir_all(ordner);
    }
    #[test] fn die_startseite_des_servers_ist_kein_update() {
        let (_, z0) = paar(7, "");
        let seite = b"<!doctype html>".to_vec();
        let z = Ziel { basis: server(HashMap::from([(FEED.to_string(), seite.clone()), (format!("{FEED}.sig"), seite)])), ..z0 };
        assert_eq!(pruefen(&z, "1.0.0"), Err("UPDATE_UNTERSCHRIFT_FALSCH"));
        assert_eq!(pruefen(&Ziel { basis: server(HashMap::new()), ..z }, "1.0.0"), Err("UPDATE_NICHT_ERREICHBAR"));
    }
    #[test] fn fremde_unterschrift_und_veraendertes_werden_abgewiesen() {
        let ((k, z), (fremd, _)) = (paar(7, ""), paar(8, ""));
        let f = feed("9.0.0", &name("9.0.0"), b"x");
        assert_eq!(auswerten(&z, &f, &sig(&fremd, &f), "1.0.0"), Err("UPDATE_UNTERSCHRIFT_FALSCH"));
        let mut g = f.clone();
        let i = g.iter().position(|b| *b == b'9').unwrap();
        g[i] = b'8';
        assert_eq!(auswerten(&z, &g, &sig(&k, &f), "1.0.0"), Err("UPDATE_UNTERSCHRIFT_FALSCH"));
        assert_eq!(auswerten(&Ziel { schluessel: String::new(), ..z }, &f, &sig(&k, &f), "1.0.0"), Err("UPDATE_NICHT_EINGERICHTET"));
    }
    #[test] fn aelteres_fremde_namen_und_andere_apps() {
        let (k, z) = paar(7, "");
        for v in ["1.0.0", "0.9.9"] { let f = feed(v, &name(v), b"x"); assert_eq!(auswerten(&z, &f, &sig(&k, &f), "1.0.0"), Ok(None)); }
        for (v, d) in [("1.0.1", "../boese.exe".to_string()), ("1.0.1", name("1.0.2")), ("1.0", name("1.0"))] { let f = feed(v, &d, b"x"); assert_eq!(auswerten(&z, &f, &sig(&k, &f), "1.0.0"), Err("UPDATE_UNGUELTIG")); }
        let andere = Ziel { app: "privateakte".into(), ..z };
        let f = feed("1.0.1", &name("1.0.1"), b"x");
        assert_eq!(auswerten(&andere, &f, &sig(&k, &f), "1.0.0"), Err("UPDATE_UNGUELTIG"));
    }
}

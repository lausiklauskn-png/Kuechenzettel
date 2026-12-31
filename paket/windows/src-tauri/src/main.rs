#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
//! Notizblock für Windows: Tauri 2 / WebView2 mit derselben Seite wie PWA und Android-App. Nach dem Muster der Privaten Akte, ohne deren Engine. Die Seite bekommt nur die drei Befehle für Updates (update.rs).
mod update;
use std::sync::{atomic::{AtomicU64, Ordering}, Arc, Mutex};
use tauri::{Manager, State, WebviewUrl, WebviewWindowBuilder};

fn eigene_seite(url: &tauri::Url) -> bool { url.scheme() == "https" && url.host_str() == Some("tauri.localhost") }
/// Adressen nach draußen gehen an den Browser oder das Mailprogramm, nie in dieses Fenster.
fn hinaus(url: &tauri::Url) { if ["https", "http", "mailto"].contains(&url.scheme()) && url.username().is_empty() && url.password().is_none() { let _ = open::that_detached(url.as_str()); } }

/// Das zuletzt geprüfte Angebot und wie viel davon geladen ist
#[derive(Default)]
struct Update { angebot: Mutex<Option<update::Angebot>>, geladen: Arc<AtomicU64> }
/// Gibt es eine neuere Fassung? → ihre Nummer oder nichts
#[tauri::command]
async fn nb_update_pruefen(app: tauri::AppHandle, u: State<'_, Update>) -> Result<Option<String>, String> {
    let ich = app.package_info().version.to_string();
    let r = tauri::async_runtime::spawn_blocking(move || update::pruefen(&update::ziel(), &ich)).await.map_err(|_| "UPDATE_NICHT_ERREICHBAR")??;
    let neu = r.as_ref().map(|a| a.version.clone());
    *u.angebot.lock().map_err(|_| "UPDATE_SPEICHER")? = r;
    Ok(neu)
}
/// Wie viel vom Setup da ist, in Prozent
#[tauri::command]
fn nb_update_stand(u: State<'_, Update>) -> u64 { let g = u.angebot.lock().ok().and_then(|a| a.as_ref().map(|a| a.groesse)).unwrap_or(0); if g == 0 { 0 } else { u.geladen.load(Ordering::Relaxed) * 100 / g } }
/// Lädt das geprüfte Setup, startet es und schließt die App. Das Setup installiert über die alte Fassung (/P: nur ein Fortschrittsbalken) und startet die App wieder (/R).
#[tauri::command]
async fn nb_update_installieren(app: tauri::AppHandle, u: State<'_, Update>) -> Result<(), String> {
    let a = u.angebot.lock().map_err(|_| "UPDATE_SPEICHER")?.clone().ok_or("UPDATE_NICHT_GEPRUEFT")?;
    let ordner = app.path().app_local_data_dir().map_err(|_| "UPDATE_SPEICHER")?.join("updates");
    let geladen = u.geladen.clone();
    geladen.store(0, Ordering::Relaxed);
    let setup = tauri::async_runtime::spawn_blocking(move || update::laden(&update::ziel(), &a, &ordner, |n| geladen.store(n, Ordering::Relaxed))).await.map_err(|_| "UPDATE_NICHT_ERREICHBAR")??;
    std::process::Command::new(setup).args(["/P", "/R", "/UPDATE"]).spawn().map_err(|_| "UPDATE_START")?;
    app.exit(0);
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| { if let Some(w) = app.get_webview_window("main") { let _ = w.unminimize(); let _ = w.set_focus(); } }))
        .manage(Update::default())
        .invoke_handler(tauri::generate_handler![nb_update_pruefen, nb_update_stand, nb_update_installieren])
        .setup(|app| {
            // Der Ort https://tauri.localhost darf sich nie ändern: an ihm hängt der Speicher der App.
            WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title("Notizblock").inner_size(1180., 820.).min_inner_size(340., 480.).use_https_scheme(true).disable_drag_drop_handler()
                .on_navigation(|url| { if eigene_seite(url) || url.scheme() == "blob" || url.scheme() == "about" { return true; } hinaus(url); false })
                .on_new_window(|url, _| { if !eigene_seite(&url) { hinaus(&url); } tauri::webview::NewWindowResponse::Deny })
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!()).expect("Notizblock startet nicht");
}

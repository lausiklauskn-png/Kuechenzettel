#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
//! Notizblock für Windows: Tauri 2 / WebView2 mit derselben Seite wie PWA und Android-App. Nach dem Muster der Privaten Akte, ohne deren Engine: die Seite braucht keine Befehle des Rechners.
use tauri::{Manager, WebviewUrl, WebviewWindowBuilder};

fn eigene_seite(url: &tauri::Url) -> bool { url.scheme() == "https" && url.host_str() == Some("tauri.localhost") }
/// Adressen nach draußen gehen an den Browser oder das Mailprogramm, nie in dieses Fenster.
fn hinaus(url: &tauri::Url) { if ["https", "http", "mailto"].contains(&url.scheme()) && url.username().is_empty() && url.password().is_none() { let _ = open::that_detached(url.as_str()); } }

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| { if let Some(w) = app.get_webview_window("main") { let _ = w.unminimize(); let _ = w.set_focus(); } }))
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

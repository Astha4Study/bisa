#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Serialize;
use std::fs;
use std::path::Path;
use tauri_plugin_deep_link::DeepLinkExt;

#[derive(Serialize)]
struct FolderFile {
    name: String,
    path: String,
    size: u64,
}

fn kumpulkan_file(dir: &Path, hasil: &mut Vec<FolderFile>) {
    if hasil.len() >= 500 {
        return;
    }
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        if hasil.len() >= 500 {
            return;
        }
        let path = entry.path();
        if path.is_dir() {
            kumpulkan_file(&path, hasil);
        } else if let Ok(meta) = entry.metadata() {
            hasil.push(FolderFile {
                name: entry.file_name().to_string_lossy().to_string(),
                path: path.to_string_lossy().to_string(),
                size: meta.len(),
            });
        }
    }
}

#[tauri::command]
fn list_folder_files(path: String) -> Result<Vec<FolderFile>, String> {
    let dir = Path::new(&path);
    if !dir.is_dir() {
        return Err("Path bukan folder yang valid".to_string());
    }
    let mut hasil = Vec::new();
    kumpulkan_file(dir, &mut hasil);
    Ok(hasil)
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|_app, _argv, _cwd| {}))
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![list_folder_files])
        .setup(|app| {
            #[cfg(any(target_os = "windows", target_os = "linux"))]
            {
                let _ = app.deep_link().register_all();
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("gagal menjalankan BISA Desktop");
}

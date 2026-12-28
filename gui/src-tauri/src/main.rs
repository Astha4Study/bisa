#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use rusqlite::{params, Connection};
use serde::Serialize;
use std::fs;
use std::path::Path;
use std::sync::Mutex;
use tauri::{Manager, State};
use tauri_plugin_deep_link::DeepLinkExt;

struct Db(Mutex<Connection>);

#[derive(Serialize)]
struct FolderFile {
    name: String,
    path: String,
    size: u64,
}

#[derive(Serialize)]
struct SavedSource {
    id: i64,
    folder: String,
    file_name: String,
    file_path: String,
    enabled: bool,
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

fn is_within_allowed(conn: &Connection, target: &Path) -> bool {
    let Ok(target_canon) = fs::canonicalize(target) else {
        return false;
    };
    let Ok(mut stmt) = conn.prepare("SELECT folder FROM allowed_folders") else {
        return false;
    };
    let Ok(rows) = stmt.query_map([], |row| row.get::<_, String>(0)) else {
        return false;
    };
    for row in rows.flatten() {
        if let Ok(root) = fs::canonicalize(&row) {
            if target_canon == root || target_canon.starts_with(&root) {
                return true;
            }
        }
    }
    false
}

#[tauri::command]
fn register_folder_root(folder: String, db: State<Db>) -> Result<(), String> {
    let dir = Path::new(&folder);
    if !dir.is_dir() {
        return Err("Path bukan folder yang valid".to_string());
    }
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT OR IGNORE INTO allowed_folders (folder) VALUES (?1)",
        params![folder],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn list_folder_files(path: String, db: State<Db>) -> Result<Vec<FolderFile>, String> {
    let dir = Path::new(&path);
    if !dir.is_dir() {
        return Err("Path bukan folder yang valid".to_string());
    }
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    if !is_within_allowed(&conn, dir) {
        return Err("Folder di luar izin Sumber Database & Folder Lokal".to_string());
    }
    let mut hasil = Vec::new();
    kumpulkan_file(dir, &mut hasil);
    Ok(hasil)
}

fn init_db(conn: &Connection) -> Result<(), String> {
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS sources (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            folder TEXT NOT NULL,
            file_name TEXT NOT NULL,
            file_path TEXT NOT NULL,
            enabled INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(folder, file_path)
        );
        CREATE TABLE IF NOT EXISTS allowed_folders (
            folder TEXT PRIMARY KEY
        );
        CREATE TABLE IF NOT EXISTS conversations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS chat_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            conversation_id INTEGER NOT NULL DEFAULT 1,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );",
    )
    .map_err(|e| e.to_string())?;
    let _ = conn.execute("ALTER TABLE chat_messages ADD COLUMN conversation_id INTEGER NOT NULL DEFAULT 1", []);
    Ok(())
}

fn query_sources(conn: &Connection) -> Result<Vec<SavedSource>, String> {
    let mut stmt = conn
        .prepare("SELECT id, folder, file_name, file_path, enabled FROM sources ORDER BY id ASC")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok(SavedSource {
                id: row.get(0)?,
                folder: row.get(1)?,
                file_name: row.get(2)?,
                file_path: row.get(3)?,
                enabled: row.get::<_, i64>(4)? != 0,
            })
        })
        .map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    for row in rows {
        out.push(row.map_err(|e| e.to_string())?);
    }
    Ok(out)
}

#[tauri::command]
fn list_saved_sources(db: State<Db>) -> Result<Vec<SavedSource>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    query_sources(&conn)
}

fn insert_saved_folder(
    conn: &Connection,
    folder: &str,
    files: &[String],
) -> Result<Vec<SavedSource>, String> {
    for path in files {
        let file_name = Path::new(path)
            .file_name()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_else(|| path.clone());
        conn.execute(
            "INSERT OR IGNORE INTO sources (folder, file_name, file_path, enabled) VALUES (?1, ?2, ?3, 1)",
            params![folder, file_name, path],
        )
        .map_err(|e| e.to_string())?;
    }
    query_sources(conn)
}

fn update_source_enabled(conn: &Connection, id: i64, enabled: bool) -> Result<(), String> {
    conn.execute(
        "UPDATE sources SET enabled = ?1 WHERE id = ?2",
        params![if enabled { 1 } else { 0 }, id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn add_saved_folder(
    folder: String,
    files: Vec<String>,
    db: State<Db>,
) -> Result<Vec<SavedSource>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    insert_saved_folder(&conn, &folder, &files)
}

#[tauri::command]
fn set_source_enabled(id: i64, enabled: bool, db: State<Db>) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    update_source_enabled(&conn, id, enabled)
}

fn delete_source_row(conn: &Connection, id: i64) -> Result<(), String> {
    let folder: Option<String> = conn
        .query_row("SELECT folder FROM sources WHERE id = ?1", params![id], |r| r.get(0))
        .ok();
    conn.execute("DELETE FROM sources WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    if let Some(f) = folder {
        let remaining: i64 = conn
            .query_row("SELECT COUNT(*) FROM sources WHERE folder = ?1", params![f], |r| r.get(0))
            .unwrap_or(0);
        if remaining == 0 {
            let _ = conn.execute("DELETE FROM allowed_folders WHERE folder = ?1", params![f]);
        }
    }
    Ok(())
}

#[tauri::command]
fn delete_saved_source(id: i64, db: State<Db>) -> Result<Vec<SavedSource>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    delete_source_row(&conn, id)?;
    query_sources(&conn)
}

#[tauri::command]
fn get_device_name() -> String {
    std::env::var("COMPUTERNAME")
        .or_else(|_| std::env::var("HOSTNAME"))
        .ok()
        .map(|nama| nama.trim().to_string())
        .filter(|nama| !nama.is_empty())
        .unwrap_or_else(|| "Perangkat ini".to_string())
}

#[derive(Serialize)]
struct ChatMessageRow {
    id: i64,
    role: String,
    content: String,
}

#[derive(Serialize)]
struct ConversationRow {
    id: i64,
    title: String,
}

#[tauri::command]
fn list_conversations(db: State<Db>) -> Result<Vec<ConversationRow>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT id, title FROM conversations ORDER BY id DESC")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| Ok(ConversationRow { id: row.get(0)?, title: row.get(1)? }))
        .map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    for r in rows { out.push(r.map_err(|e| e.to_string())?); }
    Ok(out)
}

#[tauri::command]
fn create_conversation(title: String, db: State<Db>) -> Result<i64, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute("INSERT INTO conversations (title) VALUES (?1)", params![title])
        .map_err(|e| e.to_string())?;
    Ok(conn.last_insert_rowid())
}

#[tauri::command]
fn delete_conversation(id: i64, db: State<Db>) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM chat_messages WHERE conversation_id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM conversations WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn list_chat_messages(conversation_id: i64, db: State<Db>) -> Result<Vec<ChatMessageRow>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT id, role, content FROM chat_messages WHERE conversation_id = ?1 ORDER BY id ASC")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(params![conversation_id], |row| Ok(ChatMessageRow { id: row.get(0)?, role: row.get(1)?, content: row.get(2)? }))
        .map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    for r in rows { out.push(r.map_err(|e| e.to_string())?); }
    Ok(out)
}

#[tauri::command]
fn save_chat_message(conversation_id: i64, role: String, content: String, db: State<Db>) -> Result<i64, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO chat_messages (conversation_id, role, content) VALUES (?1, ?2, ?3)",
        params![conversation_id, role, content],
    )
    .map_err(|e| e.to_string())?;
    Ok(conn.last_insert_rowid())
}

#[tauri::command]
fn clear_chat_messages(conversation_id: i64, db: State<Db>) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM chat_messages WHERE conversation_id = ?1", params![conversation_id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|_app, _argv, _cwd| {}))
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            list_folder_files,
            list_saved_sources,
            add_saved_folder,
            set_source_enabled,
            register_folder_root,
            delete_saved_source,
            get_device_name,
            list_chat_messages,
            save_chat_message,
            clear_chat_messages,
            list_conversations,
            create_conversation,
            delete_conversation
        ])
        .setup(|app| {
            let dir = app
                .path()
                .app_data_dir()
                .map_err(|e| Box::new(e) as Box<dyn std::error::Error>)?;
            fs::create_dir_all(&dir)?;
            let db_path = dir.join("bisa.db");
            let conn = Connection::open(&db_path)?;
            init_db(&conn).map_err(|e| Box::new(std::io::Error::other(e)) as Box<dyn std::error::Error>)?;
            app.manage(Db(Mutex::new(conn)));

            #[cfg(any(target_os = "windows", target_os = "linux"))]
            {
                let _ = app.deep_link().register_all();
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("gagal menjalankan BISA Desktop");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn mem_db() -> Connection {
        let conn = Connection::open_in_memory().unwrap();
        init_db(&conn).unwrap();
        conn
    }

    #[test]
    fn saved_folder_persists_after_reload() {
        let conn = mem_db();
        let files = vec![
            "C:/BISA/pos/kasir.db".to_string(),
            "C:/BISA/pos/stok.xlsx".to_string(),
        ];
        let rows = insert_saved_folder(&conn, "C:/BISA/pos/", &files).unwrap();
        assert_eq!(rows.len(), 2);
        assert_eq!(rows[0].file_name, "kasir.db");

        // buka ulang koneksi yang sama (simulasi reload)
        let rows2 = query_sources(&conn).unwrap();
        assert_eq!(rows2.len(), 2);
        assert_eq!(rows2[1].file_name, "stok.xlsx");
    }

    #[test]
    fn duplicate_files_are_ignored() {
        let conn = mem_db();
        let files = vec!["C:/BISA/pos/a.db".to_string()];
        insert_saved_folder(&conn, "C:/BISA/pos/", &files).unwrap();
        let rows = insert_saved_folder(&conn, "C:/BISA/pos/", &files).unwrap();
        assert_eq!(rows.len(), 1);
    }

    #[test]
    fn delete_source_removes_row() {
        let conn = mem_db();
        let files = vec!["C:/BISA/pos/a.db".to_string()];
        let rows = insert_saved_folder(&conn, "C:/BISA/pos/", &files).unwrap();
        delete_source_row(&conn, rows[0].id).unwrap();
        assert_eq!(query_sources(&conn).unwrap().len(), 0);
    }

    #[test]
    fn allowed_folder_restricts_access() {
        let conn = mem_db();
        let root = std::env::temp_dir().join("bisa_test_root");
        let inside = root.join("sub");
        let _ = fs::create_dir_all(&inside);
        let _ = fs::write(inside.join("a.db"), b"x");
        conn.execute("INSERT INTO allowed_folders (folder) VALUES (?1)", params![root.to_string_lossy().to_string()]).unwrap();
        assert!(is_within_allowed(&conn, &inside));
        let outside = std::env::temp_dir();
        assert!(!is_within_allowed(&conn, &outside));
    }

    #[test]
    fn chat_messages_persist_and_clear() {
        let conn = mem_db();
        conn.execute("INSERT INTO chat_messages (conversation_id, role, content) VALUES (1,'user','halo')", []).unwrap();
        conn.execute("INSERT INTO chat_messages (conversation_id, role, content) VALUES (1,'assistant','hai')", []).unwrap();
        let count: i64 = conn.query_row("SELECT COUNT(*) FROM chat_messages", [], |r| r.get(0)).unwrap();
        assert_eq!(count, 2);
        conn.execute("DELETE FROM chat_messages", []).unwrap();
        let count2: i64 = conn.query_row("SELECT COUNT(*) FROM chat_messages", [], |r| r.get(0)).unwrap();
        assert_eq!(count2, 0);
    }

    #[test]
    fn enabled_state_persists() {
        let conn = mem_db();
        let files = vec!["C:/BISA/pos/a.db".to_string()];
        let rows = insert_saved_folder(&conn, "C:/BISA/pos/", &files).unwrap();
        update_source_enabled(&conn, rows[0].id, false).unwrap();
        let after = query_sources(&conn).unwrap();
        assert!(!after[0].enabled);
    }
}

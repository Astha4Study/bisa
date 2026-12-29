#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use calamine::{Data, Reader, open_workbook_auto};
use rusqlite::{Connection, params};
use serde::Serialize;
use std::fs;
use std::path::Path;
use std::sync::Mutex;
use tauri::{Manager, State};
use tauri_plugin_deep_link::DeepLinkExt;

struct Db(Mutex<Connection>);

struct LocalEngine {
    port: u16,
    _listener: Option<std::net::TcpListener>,
}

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
    schema: String,
    rows: u64,
}

#[derive(Serialize)]
struct SyncLogOut {
    id: i64,
    source: String,
    folder: String,
    perubahan: String,
    detail: String,
    status: String,
    durasi_ms: i64,
    ukuran_bytes: i64,
    created_at: String,
}

const EKSTENSI_DATA: &[&str] = &[
    "csv", "tsv", "xlsx", "xls", "xlsm", "ods", "db", "sqlite", "sqlite3", "mdb", "accdb", "json",
];

fn file_data(path: &Path) -> bool {
    path.extension()
        .and_then(|e| e.to_str())
        .map(|e| EKSTENSI_DATA.contains(&e.to_ascii_lowercase().as_str()))
        .unwrap_or(false)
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
        } else if file_data(&path) {
            if let Ok(meta) = entry.metadata() {
                hasil.push(FolderFile {
                    name: entry.file_name().to_string_lossy().to_string(),
                    path: path.to_string_lossy().to_string(),
                    size: meta.len(),
                });
            }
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
        );
        CREATE TABLE IF NOT EXISTS sync_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            source TEXT NOT NULL,
            folder TEXT NOT NULL,
            perubahan TEXT NOT NULL,
            detail TEXT NOT NULL,
            status TEXT NOT NULL,
            durasi_ms INTEGER NOT NULL DEFAULT 0,
            ukuran_bytes INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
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
                schema: String::new(),
                rows: 0,
            })
        })
        .map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    for row in rows {
        let mut sumber = row.map_err(|e| e.to_string())?;
        let (schema, rows) = info_file(Path::new(&sumber.file_path));
        sumber.schema = schema;
        sumber.rows = rows;
        out.push(sumber);
    }
    Ok(out)
}

fn info_sqlite(path: &Path) -> (String, u64) {
    let Ok(conn) = Connection::open_with_flags(
        path,
        rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY,
    ) else {
        return ("SQLite".to_string(), 0);
    };
    let Ok(mut stmt) = conn.prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    ) else {
        return ("SQLite".to_string(), 0);
    };
    let Ok(names) = stmt.query_map([], |row| row.get::<_, String>(0)) else {
        return ("SQLite".to_string(), 0);
    };
    let mut daftar = Vec::new();
    let mut total = 0u64;
    for name in names.flatten() {
        daftar.push(name.clone());
        let escaped = name.replace('"', "\"\"");
        let sql = format!("SELECT COUNT(*) FROM \"{escaped}\"");
        if let Ok(count) = conn.query_row(&sql, [], |row| row.get::<_, i64>(0)) {
            total += count.max(0) as u64;
        }
    }
    let schema = if daftar.is_empty() {
        "SQLite".to_string()
    } else {
        daftar.join(", ")
    };
    (schema, total)
}

fn info_csv(path: &Path, pemisah: char) -> (String, u64) {
    let Ok(isi) = fs::read_to_string(path) else {
        return ("CSV".to_string(), 0);
    };
    let baris: Vec<&str> = isi.lines().filter(|line| !line.trim().is_empty()).collect();
    let kolom = baris
        .first()
        .map(|header| {
            header
                .split(pemisah)
                .take(4)
                .map(|s| s.trim())
                .filter(|s| !s.is_empty())
                .collect::<Vec<_>>()
                .join(", ")
        })
        .unwrap_or_default();
    let schema = if kolom.is_empty() {
        "CSV".to_string()
    } else {
        kolom
    };
    (schema, baris.len().saturating_sub(1) as u64)
}

fn info_json(path: &Path) -> (String, u64) {
    let Ok(isi) = fs::read_to_string(path) else {
        return ("JSON".to_string(), 0);
    };
    let Ok(nilai) = serde_json::from_str::<serde_json::Value>(&isi) else {
        return ("JSON".to_string(), 0);
    };
    match nilai {
        serde_json::Value::Array(items) => ("JSON Array".to_string(), items.len() as u64),
        serde_json::Value::Object(map) => {
            let kunci: Vec<String> = map.keys().take(4).cloned().collect();
            (kunci.join(", "), 1)
        }
        _ => ("JSON".to_string(), 0),
    }
}

fn info_excel(path: &Path) -> (String, u64) {
    let Ok(mut workbook) = open_workbook_auto(path) else {
        return ("Sheet Excel".to_string(), 0);
    };
    let names = workbook.sheet_names();
    let mut total = 0u64;
    for name in &names {
        if let Ok(range) = workbook.worksheet_range(name) {
            let baris = range
                .rows()
                .filter(|row| row.iter().any(|c| !matches!(c, Data::Empty)))
                .count();
            total += baris.saturating_sub(1) as u64;
        }
    }
    let schema = if names.is_empty() {
        "Sheet Excel".to_string()
    } else {
        format!(
            "Sheet: {}",
            names.iter().take(4).cloned().collect::<Vec<_>>().join(", ")
        )
    };
    (schema, total)
}

fn info_file(path: &Path) -> (String, u64) {
    let ext = path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    if !path.exists() {
        return ("File tidak ditemukan".to_string(), 0);
    }
    match ext.as_str() {
        "db" | "sqlite" | "sqlite3" => info_sqlite(path),
        "csv" => info_csv(path, ','),
        "tsv" => info_csv(path, '\t'),
        "json" => info_json(path),
        "xlsx" | "xls" | "xlsm" | "ods" => info_excel(path),
        _ => (format!("File .{ext}"), 0),
    }
}

fn catat_log(
    conn: &Connection,
    source: &str,
    folder: &str,
    perubahan: &str,
    detail: &str,
    status: &str,
    durasi_ms: i64,
    ukuran_bytes: i64,
) -> Result<(), String> {
    conn.execute(
        "INSERT INTO sync_logs (source, folder, perubahan, detail, status, durasi_ms, ukuran_bytes) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        params![source, folder, perubahan, detail, status, durasi_ms, ukuran_bytes],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

fn query_sync_logs(conn: &Connection) -> Result<Vec<SyncLogOut>, String> {
    let mut stmt = conn
        .prepare("SELECT id, source, folder, perubahan, detail, status, durasi_ms, ukuran_bytes, created_at FROM sync_logs ORDER BY id DESC LIMIT 100")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok(SyncLogOut {
                id: row.get(0)?,
                source: row.get(1)?,
                folder: row.get(2)?,
                perubahan: row.get(3)?,
                detail: row.get(4)?,
                status: row.get(5)?,
                durasi_ms: row.get(6)?,
                ukuran_bytes: row.get(7)?,
                created_at: row.get(8)?,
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
fn list_sync_logs(db: State<Db>) -> Result<Vec<SyncLogOut>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    query_sync_logs(&conn)
}

#[tauri::command]
fn sinkronkan_sumber(db: State<Db>) -> Result<Vec<SyncLogOut>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    let sumber = query_sources(&conn)?;
    for item in sumber.iter().filter(|s| s.enabled) {
        let mulai = std::time::Instant::now();
        let path = Path::new(&item.file_path);
        let (detail, status, ukuran) = match fs::metadata(path) {
            Ok(meta) => {
                let (schema, rows) = info_file(path);
                (
                    format!("{schema} • {rows} baris terbaca"),
                    "Berhasil",
                    meta.len() as i64,
                )
            }
            Err(_) => ("File tidak ditemukan".to_string(), "Gagal", 0),
        };
        catat_log(
            &conn,
            &item.file_name,
            &item.folder,
            "Sinkronisasi manual",
            &detail,
            status,
            mulai.elapsed().as_millis() as i64,
            ukuran,
        )?;
    }
    query_sync_logs(&conn)
}

#[tauri::command]
fn list_saved_sources(db: State<Db>) -> Result<Vec<SavedSource>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    query_sources(&conn)
}

fn hitung_baris_sqlite(path: &Path) -> u64 {
    let Ok(conn) = Connection::open_with_flags(
        path,
        rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY,
    ) else {
        return 0;
    };
    let Ok(mut stmt) = conn.prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
    ) else {
        return 0;
    };
    let Ok(names) = stmt.query_map([], |row| row.get::<_, String>(0)) else {
        return 0;
    };
    let mut total = 0u64;
    for name in names.flatten() {
        let escaped = name.replace('"', "\"\"");
        let sql = format!("SELECT COUNT(*) FROM \"{escaped}\"");
        if let Ok(count) = conn.query_row(&sql, [], |row| row.get::<_, i64>(0)) {
            total += count.max(0) as u64;
        }
    }
    total
}

fn hitung_baris_file(path: &Path) -> u64 {
    let ext = path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    match ext.as_str() {
        "db" | "sqlite" | "sqlite3" => hitung_baris_sqlite(path),
        "csv" | "tsv" => fs::read_to_string(path)
            .map(|isi| {
                let baris = isi.lines().filter(|line| !line.trim().is_empty()).count();
                baris.saturating_sub(1) as u64
            })
            .unwrap_or(0),
        "xlsx" | "xls" | "xlsm" | "ods" => info_excel(path).1,
        _ => 0,
    }
}

#[tauri::command]
fn count_source_rows(files: Vec<String>) -> u64 {
    files
        .iter()
        .map(|path| hitung_baris_file(Path::new(path)))
        .sum()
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
        let berubah = conn
            .execute(
                "INSERT OR IGNORE INTO sources (folder, file_name, file_path, enabled) VALUES (?1, ?2, ?3, 1)",
                params![folder, file_name, path],
            )
            .map_err(|e| e.to_string())?;
        if berubah > 0 {
            let ukuran = fs::metadata(path).map(|m| m.len() as i64).unwrap_or(0);
            let (schema, rows) = info_file(Path::new(path));
            catat_log(
                conn,
                &file_name,
                folder,
                "Sumber ditambahkan",
                &format!("{schema} • {rows} baris terdeteksi"),
                "Berhasil",
                0,
                ukuran,
            )?;
        }
    }
    query_sources(conn)
}

fn update_source_enabled(conn: &Connection, id: i64, enabled: bool) -> Result<(), String> {
    let info: Option<(String, String)> = conn
        .query_row(
            "SELECT file_name, folder FROM sources WHERE id = ?1",
            params![id],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .ok();
    conn.execute(
        "UPDATE sources SET enabled = ?1 WHERE id = ?2",
        params![if enabled { 1 } else { 0 }, id],
    )
    .map_err(|e| e.to_string())?;
    if let Some((source, folder)) = info {
        let perubahan = if enabled { "Sumber diaktifkan" } else { "Sumber dinonaktifkan" };
        catat_log(conn, &source, &folder, perubahan, "Izin baca lokal diperbarui", "Berhasil", 0, 0)?;
    }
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
    let info: Option<(String, String)> = conn
        .query_row(
            "SELECT file_name, folder FROM sources WHERE id = ?1",
            params![id],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .ok();
    delete_source_row(&conn, id)?;
    if let Some((source, folder)) = info {
        catat_log(&conn, &source, &folder, "Sumber dihapus", "Tidak lagi dibaca engine", "Berhasil", 0, 0)?;
    }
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
struct LocalEngineInfo {
    pid: u32,
    port: u16,
}

#[tauri::command]
fn get_local_engine_info(engine: State<LocalEngine>) -> LocalEngineInfo {
    LocalEngineInfo {
        pid: std::process::id(),
        port: engine.port,
    }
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
            count_source_rows,
            list_sync_logs,
            sinkronkan_sumber,
            add_saved_folder,
            set_source_enabled,
            register_folder_root,
            delete_saved_source,
            get_device_name,
            get_local_engine_info,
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

            let engine_listener = std::net::TcpListener::bind("127.0.0.1:0").ok();
            let engine_port = engine_listener
                .as_ref()
                .and_then(|listener| listener.local_addr().ok())
                .map(|addr| addr.port())
                .unwrap_or(0);
            app.manage(LocalEngine {
                port: engine_port,
                _listener: engine_listener,
            });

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

    #[test]
    fn sync_logs_record_real_events_and_metadata() {
        let conn = mem_db();
        let csv = std::env::temp_dir().join("bisa_test_log.csv");
        fs::write(&csv, "nama,harga\nbakso,15000\nmie,12000\n").unwrap();
        let files = vec![csv.to_string_lossy().to_string()];
        let rows = insert_saved_folder(&conn, "C:/BISA/pos/", &files).unwrap();
        assert_eq!(rows[0].schema, "nama, harga");
        assert_eq!(rows[0].rows, 2);
        let logs = query_sync_logs(&conn).unwrap();
        assert_eq!(logs.len(), 1);
        assert_eq!(logs[0].perubahan, "Sumber ditambahkan");
        catat_log(&conn, "kasir.db", "C:/BISA/pos/", "Sinkronisasi manual", "ok", "Berhasil", 5, 100).unwrap();
        assert_eq!(query_sync_logs(&conn).unwrap().len(), 2);
        let _ = fs::remove_file(&csv);
    }
}

import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite'

let db: SQLiteDatabase | null = null

export function getDatabase(): SQLiteDatabase {
  if (!db) {
    db = openDatabaseSync('parcelhub_scanner.db')
    initSchema()
  }
  return db
}

function initSchema() {
  db!.execSync(`
    CREATE TABLE IF NOT EXISTS scans (
      id TEXT PRIMARY KEY,
      barcode TEXT NOT NULL,
      format TEXT,
      scan_type TEXT NOT NULL,
      profile_id TEXT NOT NULL,
      company_id TEXT,
      store_id TEXT,
      session_id TEXT,
      scanned_at TEXT NOT NULL,
      source TEXT NOT NULL,
      duplicate_of_scan_id TEXT,
      note TEXT,
      export_batch_id TEXT,
      sync_status TEXT NOT NULL DEFAULT 'local_only'
    );

    CREATE INDEX IF NOT EXISTS idx_scans_barcode ON scans(barcode);
    CREATE INDEX IF NOT EXISTS idx_scans_scan_type ON scans(scan_type);
    CREATE INDEX IF NOT EXISTS idx_scans_company_id ON scans(company_id);
    CREATE INDEX IF NOT EXISTS idx_scans_store_id ON scans(store_id);
    CREATE INDEX IF NOT EXISTS idx_scans_scanned_at ON scans(scanned_at);

    CREATE TABLE IF NOT EXISTS scan_sessions (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      scan_type TEXT NOT NULL,
      company_id TEXT,
      store_id TEXT,
      started_at TEXT NOT NULL,
      ended_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_profile_id ON scan_sessions(profile_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_scan_type ON scan_sessions(scan_type);

    CREATE TABLE IF NOT EXISTS export_batches (
      id TEXT PRIMARY KEY,
      file_name TEXT NOT NULL,
      created_by_profile_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      row_count INTEGER NOT NULL,
      export_scope TEXT NOT NULL
    );
  `)
}

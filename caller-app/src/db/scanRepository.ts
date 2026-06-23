import { getDatabase } from './database'
import { ScanType, scanTypeFromStorageValue } from '../models/ScanRecord'
import type { ScanRecord, ScanSource, SyncStatus } from '../models/ScanRecord'

export interface ScanRow {
  id: string
  barcode: string
  format: string | null
  scan_type: string
  profile_id: string
  company_id: string | null
  store_id: string | null
  session_id: string | null
  scanned_at: string
  source: string
  duplicate_of_scan_id: string | null
  note: string | null
  export_batch_id: string | null
  sync_status: string
}

function rowToRecord(row: ScanRow): ScanRecord {
  return {
    id: row.id,
    barcode: row.barcode,
    barcodeFormat: row.format,
    scanType: scanTypeFromStorageValue(row.scan_type) ?? ScanType.ManualCheck,
    profileId: row.profile_id,
    companyId: row.company_id,
    storeId: row.store_id,
    scannedAtIso: row.scanned_at,
    source: row.source as ScanSource,
    duplicateOfScanId: row.duplicate_of_scan_id,
    note: row.note,
    syncStatus: row.sync_status as SyncStatus,
  }
}

function recordToRow(r: ScanRecord): Omit<ScanRow, 'session_id' | 'export_batch_id'> {
  return {
    id: r.id,
    barcode: r.barcode,
    format: r.barcodeFormat,
    scan_type: r.scanType,
    profile_id: r.profileId,
    company_id: r.companyId,
    store_id: r.storeId,
    scanned_at: r.scannedAtIso,
    source: r.source,
    duplicate_of_scan_id: r.duplicateOfScanId,
    note: r.note,
    sync_status: r.syncStatus,
  }
}

export const scanRepository = {
  async save(record: ScanRecord): Promise<void> {
    const db = getDatabase()
    const row = recordToRow(record)
    await db.runAsync(
      `INSERT INTO scans (id, barcode, format, scan_type, profile_id, company_id, store_id, scanned_at, source, duplicate_of_scan_id, note, sync_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        row.id, row.barcode, row.format, row.scan_type,
        row.profile_id, row.company_id, row.store_id,
        row.scanned_at, row.source, row.duplicate_of_scan_id,
        row.note, row.sync_status,
      ]
    )
  },

  async findAllByBarcode(barcode: string): Promise<ScanRecord[]> {
    const db = getDatabase()
    const rows = await db.getAllAsync<ScanRow>(
      'SELECT * FROM scans WHERE barcode = ? ORDER BY scanned_at DESC',
      [barcode]
    )
    return rows.map(rowToRecord)
  },

  async findDuplicate(
    barcode: string,
    scanType: string,
    companyId: string | null,
    storeId: string | null,
    dateIso: string
  ): Promise<ScanRecord | null> {
    const db = getDatabase()
    const row = await db.getFirstAsync<ScanRow>(
      `SELECT * FROM scans
       WHERE barcode = ?
         AND scan_type = ?
         AND ifnull(company_id, '') = ifnull(?, '')
         AND ifnull(store_id, '') = ifnull(?, '')
         AND substr(scanned_at, 1, 10) = ?
       ORDER BY scanned_at ASC
       LIMIT 1`,
      [barcode, scanType, companyId, storeId, dateIso]
    )
    return row ? rowToRecord(row) : null
  },

  async getAllScans(): Promise<ScanRecord[]> {
    const db = getDatabase()
    const rows = await db.getAllAsync<ScanRow>(
      'SELECT * FROM scans ORDER BY scanned_at DESC'
    )
    return rows.map(rowToRecord)
  },

  async getScansForDate(dateIso: string): Promise<ScanRecord[]> {
    const db = getDatabase()
    const rows = await db.getAllAsync<ScanRow>(
      "SELECT * FROM scans WHERE substr(scanned_at, 1, 10) = ? ORDER BY scanned_at DESC",
      [dateIso]
    )
    return rows.map(rowToRecord)
  },

  async deleteScan(scanId: string): Promise<void> {
    const db = getDatabase()
    await db.runAsync('DELETE FROM scans WHERE id = ?', [scanId])
  },

  async deleteScans(scanIds: string[]): Promise<void> {
    if (scanIds.length === 0) return
    const db = getDatabase()
    const placeholders = scanIds.map(() => '?').join(',')
    await db.runAsync(`DELETE FROM scans WHERE id IN (${placeholders})`, scanIds)
  },
}

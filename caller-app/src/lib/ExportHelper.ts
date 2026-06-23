import * as FileSystem from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import type { ScanRecord } from '../models/ScanRecord'
import { scanTypeLabels } from '../models/ScanRecord'

function escapeCsv(value: string): string {
  return value.replace(/"/g, '""')
}

export function generateCsv(scans: ScanRecord[]): string {
  const header = [
    'Barcode', 'Format', 'Scan Type', 'Profile ID', 'Company ID',
    'Store ID', 'Scanned At', 'Source', 'Duplicate Of Scan ID',
    'Sync Status', 'Note',
  ]

  const rows = scans.map((s) => {
    const typeLabel = scanTypeLabels[s.scanType] ?? s.scanType
    const cols = [
      s.barcode, s.barcodeFormat ?? '', typeLabel, s.profileId,
      s.companyId ?? '', s.storeId ?? '', s.scannedAtIso,
      s.source, s.duplicateOfScanId ?? '', s.syncStatus, s.note ?? '',
    ]
    return cols.map((c) => {
      if (c.includes(',') || c.includes('"') || c.includes('\n')) {
        return `"${escapeCsv(c)}"`
      }
      return c
    }).join(',')
  })

  return [header.join(','), ...rows].join('\r\n')
}

export async function writeAndShareCsv(scans: ScanRecord[]): Promise<void> {
  const csv = generateCsv(scans)
  const now = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  const fileName = `scans_export_${now}.csv`
  const dir = `${FileSystem.cacheDirectory}exports`

  await FileSystem.makeDirectoryAsync(dir, { intermediates: true })
  const filePath = `${dir}/${fileName}`
  await FileSystem.writeAsStringAsync(filePath, csv, { encoding: FileSystem.EncodingType.UTF8 })

  const canShare = await Sharing.isAvailableAsync()
  if (canShare) {
    await Sharing.shareAsync(filePath, {
      mimeType: 'text/csv',
      dialogTitle: 'Share CSV Export',
    })
  }
}

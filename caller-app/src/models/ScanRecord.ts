export enum ScanType {
  WarehousePickup = 'warehouse_pickup',
  HubSorting = 'hub_sorting',
  BinPacking = 'bin_packing',
  StoreDropoff = 'store_dropoff',
  EveningCollection = 'evening_collection',
  ReturnToCompany = 'return_to_company',
  ManualCheck = 'manual_check',
}

export const scanTypeLabels: Record<ScanType, string> = {
  [ScanType.WarehousePickup]: 'Warehouse pickup',
  [ScanType.HubSorting]: 'Hub sorting',
  [ScanType.BinPacking]: 'Bin packing',
  [ScanType.StoreDropoff]: 'Store dropoff',
  [ScanType.EveningCollection]: 'Evening collection',
  [ScanType.ReturnToCompany]: 'Return to company',
  [ScanType.ManualCheck]: 'Manual check',
}

export function scanTypeFromStorageValue(value: string): ScanType | undefined {
  return Object.values(ScanType).find((st) => st === value)
}

export function requiresCompany(scanType: ScanType): boolean {
  return (
    scanType === ScanType.WarehousePickup ||
    scanType === ScanType.BinPacking ||
    scanType === ScanType.StoreDropoff ||
    scanType === ScanType.ReturnToCompany
  )
}

export function requiresStore(scanType: ScanType): boolean {
  return (
    scanType === ScanType.BinPacking ||
    scanType === ScanType.StoreDropoff ||
    scanType === ScanType.EveningCollection
  )
}

export enum ScanSource {
  Camera = 'camera',
  Manual = 'manual',
}

export enum SyncStatus {
  LocalOnly = 'local_only',
  Exported = 'exported',
  SyncPending = 'sync_pending',
  Synced = 'synced',
  SyncFailed = 'sync_failed',
}

export interface ScanRecord {
  id: string
  barcode: string
  barcodeFormat: string | null
  scanType: ScanType
  profileId: string
  companyId: string | null
  storeId: string | null
  scannedAtIso: string
  source: ScanSource
  duplicateOfScanId: string | null
  note: string | null
  syncStatus: SyncStatus
}

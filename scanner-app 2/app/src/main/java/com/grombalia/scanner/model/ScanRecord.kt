package com.grombalia.scanner.model

data class ScanRecord(
    val id: String,
    val barcode: String,
    val barcodeFormat: String?,
    val scanType: ScanType,
    val profileId: String,
    val companyId: String?,
    val storeId: String?,
    val scannedAtIso: String,
    val source: ScanSource,
    val duplicateOfScanId: String? = null,
    val note: String? = null,
    val syncStatus: SyncStatus = SyncStatus.LocalOnly
)

enum class ScanType(val storageValue: String, val label: String) {
    WarehousePickup("warehouse_pickup", "Warehouse pickup"),
    HubSorting("hub_sorting", "Hub sorting"),
    BinPacking("bin_packing", "Bin packing"),
    StoreDropoff("store_dropoff", "Store dropoff"),
    EveningCollection("evening_collection", "Evening collection"),
    ReturnToCompany("return_to_company", "Return to company"),
    ManualCheck("manual_check", "Manual check");

    fun requiresCompany(): Boolean {
        return this == WarehousePickup || this == BinPacking || this == StoreDropoff || this == ReturnToCompany
    }

    fun requiresStore(): Boolean {
        return this == BinPacking || this == StoreDropoff || this == EveningCollection
    }

    companion object {
        fun fromStorageValue(value: String): ScanType? {
            return entries.firstOrNull { it.storageValue == value }
        }
    }
}

enum class ScanSource(val storageValue: String) {
    Camera("camera"),
    Manual("manual")
}

enum class SyncStatus(val storageValue: String) {
    LocalOnly("local_only"),
    Exported("exported"),
    SyncPending("sync_pending"),
    Synced("synced"),
    SyncFailed("sync_failed")
}


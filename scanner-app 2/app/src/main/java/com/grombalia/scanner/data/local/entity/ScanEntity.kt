package com.grombalia.scanner.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "scans",
    indices = [
        Index(value = ["barcode"]),
        Index(value = ["scan_type"]),
        Index(value = ["company_id"]),
        Index(value = ["store_id"]),
        Index(value = ["scanned_at"])
    ]
)
data class ScanEntity(
    @PrimaryKey val id: String,
    val barcode: String,
    val format: String?,
    @ColumnInfo(name = "scan_type") val scanType: String,
    @ColumnInfo(name = "profile_id") val profileId: String,
    @ColumnInfo(name = "company_id") val companyId: String?,
    @ColumnInfo(name = "store_id") val storeId: String?,
    @ColumnInfo(name = "session_id") val sessionId: String?,
    @ColumnInfo(name = "scanned_at") val scannedAt: String,
    val source: String,
    @ColumnInfo(name = "duplicate_of_scan_id") val duplicateOfScanId: String?,
    val note: String?,
    @ColumnInfo(name = "export_batch_id") val exportBatchId: String?,
    @ColumnInfo(name = "sync_status") val syncStatus: String
)


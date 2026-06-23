package com.grombalia.scanner.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "scan_sessions",
    indices = [
        Index(value = ["profile_id"]),
        Index(value = ["scan_type"]),
        Index(value = ["company_id"]),
        Index(value = ["store_id"])
    ]
)
data class ScanSessionEntity(
    @PrimaryKey val id: String,
    @ColumnInfo(name = "profile_id") val profileId: String,
    @ColumnInfo(name = "scan_type") val scanType: String,
    @ColumnInfo(name = "company_id") val companyId: String?,
    @ColumnInfo(name = "store_id") val storeId: String?,
    @ColumnInfo(name = "started_at") val startedAt: String,
    @ColumnInfo(name = "ended_at") val endedAt: String?
)


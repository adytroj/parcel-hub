package com.grombalia.scanner.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "export_batches")
data class ExportBatchEntity(
    @PrimaryKey val id: String,
    @ColumnInfo(name = "file_name") val fileName: String,
    @ColumnInfo(name = "created_by_profile_id") val createdByProfileId: String,
    @ColumnInfo(name = "created_at") val createdAt: String,
    @ColumnInfo(name = "row_count") val rowCount: Int,
    @ColumnInfo(name = "export_scope") val exportScope: String
)


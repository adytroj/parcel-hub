package com.grombalia.scanner.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.grombalia.scanner.data.local.entity.ExportBatchEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface ExportBatchDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(exportBatch: ExportBatchEntity)

    @Query("SELECT * FROM export_batches ORDER BY created_at DESC")
    fun observeExportBatches(): Flow<List<ExportBatchEntity>>
}


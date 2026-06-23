package com.grombalia.scanner.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.grombalia.scanner.data.local.entity.ScanEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface ScanDao {
    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insert(scan: ScanEntity)

    @Query("SELECT * FROM scans ORDER BY scanned_at DESC")
    fun observeAllScans(): Flow<List<ScanEntity>>

    @Query("SELECT * FROM scans WHERE substr(scanned_at, 1, 10) = :dateIso ORDER BY scanned_at DESC")
    fun observeScansForDate(dateIso: String): Flow<List<ScanEntity>>

    @Query("DELETE FROM scans WHERE id = :scanId")
    suspend fun deleteById(scanId: String)

    @Query("DELETE FROM scans WHERE id IN (:scanIds)")
    suspend fun deleteByIds(scanIds: List<String>)

    @Query("SELECT * FROM scans WHERE barcode = :barcode ORDER BY scanned_at DESC")
    suspend fun findAllByBarcode(barcode: String): List<ScanEntity>

    @Query(
        """
        SELECT * FROM scans
        WHERE barcode = :barcode
          AND scan_type = :scanType
          AND ifnull(company_id, '') = ifnull(:companyId, '')
          AND ifnull(store_id, '') = ifnull(:storeId, '')
          AND substr(scanned_at, 1, 10) = :dateIso
        ORDER BY scanned_at ASC
        LIMIT 1
        """
    )
    suspend fun findDuplicate(
        barcode: String,
        scanType: String,
        companyId: String?,
        storeId: String?,
        dateIso: String
    ): ScanEntity?
}

package com.grombalia.scanner.data.repository

import com.grombalia.scanner.data.local.dao.ScanDao
import com.grombalia.scanner.data.local.entity.ScanEntity
import com.grombalia.scanner.model.ScanRecord
import kotlinx.coroutines.flow.Flow

class ScanRepository(
    private val scanDao: ScanDao
) {
    fun observeAllScans(): Flow<List<ScanEntity>> {
        return scanDao.observeAllScans()
    }

    fun observeScansForDate(dateIso: String): Flow<List<ScanEntity>> {
        return scanDao.observeScansForDate(dateIso)
    }

    suspend fun findDuplicate(record: ScanRecord): ScanEntity? {
        return scanDao.findDuplicate(
            barcode = record.barcode,
            scanType = record.scanType.storageValue,
            companyId = record.companyId,
            storeId = record.storeId,
            dateIso = record.scannedAtIso.take(10)
        )
    }

    suspend fun findAllByBarcode(barcode: String): List<ScanEntity> {
        return scanDao.findAllByBarcode(barcode)
    }

    suspend fun deleteScan(scanId: String) {
        scanDao.deleteById(scanId)
    }

    suspend fun deleteScans(scanIds: List<String>) {
        scanDao.deleteByIds(scanIds)
    }

    suspend fun save(record: ScanRecord) {
        scanDao.insert(record.toEntity())
    }

    private fun ScanRecord.toEntity(): ScanEntity {
        return ScanEntity(
            id = id,
            barcode = barcode,
            format = barcodeFormat,
            scanType = scanType.storageValue,
            profileId = profileId,
            companyId = companyId,
            storeId = storeId,
            sessionId = null,
            scannedAt = scannedAtIso,
            source = source.storageValue,
            duplicateOfScanId = duplicateOfScanId,
            note = note,
            exportBatchId = null,
            syncStatus = syncStatus.storageValue
        )
    }
}

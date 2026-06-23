package com.grombalia.scanner

import android.content.Context
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.grombalia.scanner.data.local.ScannerDatabase
import com.grombalia.scanner.data.local.dao.ScanDao
import com.grombalia.scanner.data.local.entity.ScanEntity
import com.google.common.truth.Truth.assertThat
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class ScanDaoTest {

    private lateinit var db: ScannerDatabase
    private lateinit var dao: ScanDao

    @Before
    fun setUp() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        db = Room.inMemoryDatabaseBuilder(context, ScannerDatabase::class.java)
            .allowMainThreadQueries()
            .build()
        dao = db.scanDao()
    }

    @After
    fun tearDown() {
        db.close()
    }

    @Test
    fun insertAndCount() = runBlocking {
        dao.insert(scanEntity("s1", "BARCODE1", "warehouse_pickup", "2026-06-23T10:00:00Z"))
        dao.insert(scanEntity("s2", "BARCODE2", "hub_sorting", "2026-06-23T11:00:00Z"))

        val all = dao.observeAllScans().first()
        assertThat(all).hasSize(2)
    }

    @Test
    fun observeScansForDate_filtersCorrectly() = runBlocking {
        dao.insert(scanEntity("s1", "B1", "warehouse_pickup", "2026-06-23T10:00:00Z"))
        dao.insert(scanEntity("s2", "B2", "hub_sorting", "2026-06-24T10:00:00Z"))

        val todayScans = dao.observeScansForDate("2026-06-23").first()
        assertThat(todayScans).hasSize(1)
        assertThat(todayScans[0].barcode).isEqualTo("B1")
    }

    @Test
    fun findDuplicate_returnsMatchingScan() = runBlocking {
        dao.insert(scanEntity("s1", "DUP123", "warehouse_pickup", "2026-06-23T10:00:00Z", companyId = "droppex", storeId = null))

        val duplicate = dao.findDuplicate(
            barcode = "DUP123",
            scanType = "warehouse_pickup",
            companyId = "droppex",
            storeId = null,
            dateIso = "2026-06-23"
        )
        assertThat(duplicate).isNotNull()
        assertThat(duplicate!!.id).isEqualTo("s1")
    }

    @Test
    fun findDuplicate_returnsNullForDifferentBarcode() = runBlocking {
        dao.insert(scanEntity("s1", "DUP123", "warehouse_pickup", "2026-06-23T10:00:00Z"))

        val duplicate = dao.findDuplicate("OTHER", "warehouse_pickup", null, null, "2026-06-23")
        assertThat(duplicate).isNull()
    }

    @Test
    fun findDuplicate_returnsNullForDifferentDate() = runBlocking {
        dao.insert(scanEntity("s1", "DUP123", "warehouse_pickup", "2026-06-22T10:00:00Z"))

        val duplicate = dao.findDuplicate("DUP123", "warehouse_pickup", null, null, "2026-06-23")
        assertThat(duplicate).isNull()
    }

    @Test
    fun deleteById_removesScan() = runBlocking {
        dao.insert(scanEntity("s1", "DELETEME", "warehouse_pickup", "2026-06-23T10:00:00Z"))
        dao.deleteById("s1")

        val all = dao.observeAllScans().first()
        assertThat(all).isEmpty()
    }

    private fun scanEntity(
        id: String,
        barcode: String,
        scanType: String,
        scannedAt: String,
        companyId: String? = null,
        storeId: String? = null
    ): ScanEntity {
        return ScanEntity(
            id = id,
            barcode = barcode,
            format = null,
            scanType = scanType,
            profileId = "test_profile",
            companyId = companyId,
            storeId = storeId,
            sessionId = null,
            scannedAt = scannedAt,
            source = "camera",
            duplicateOfScanId = null,
            note = null,
            exportBatchId = null,
            syncStatus = "local_only"
        )
    }
}

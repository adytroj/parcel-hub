package com.grombalia.scanner

import com.grombalia.scanner.data.local.entity.ScanEntity
import com.google.common.truth.Truth.assertThat
import org.junit.Test

class ExportHelperTest {

    @Test
    fun `empty list produces header only`() {
        val csv = ExportHelper.generateCsv(emptyList())
        val lines = csv.lines()
        assertThat(lines).hasSize(1)
        assertThat(lines[0]).contains("Barcode,Format,Scan Type")
    }

    @Test
    fun `single scan produces header plus one row`() {
        val scan = ScanEntity(
            id = "s1",
            barcode = "TEST123",
            format = "CODE_128",
            scanType = "warehouse_pickup",
            profileId = "driver",
            companyId = "droppex",
            storeId = null,
            sessionId = null,
            scannedAt = "2026-06-23T10:30:00Z",
            source = "camera",
            duplicateOfScanId = null,
            note = null,
            exportBatchId = null,
            syncStatus = "local_only"
        )
        val csv = ExportHelper.generateCsv(listOf(scan))
        val lines = csv.lines()
        assertThat(lines).hasSize(2)
        assertThat(lines[1]).contains("TEST123")
        assertThat(lines[1]).contains("Warehouse pickup")
        assertThat(lines[1]).contains("driver")
        assertThat(lines[1]).contains("droppex")
    }

    @Test
    fun `multiple scans each produce a row`() {
        val scans = (1..3).map { i ->
            ScanEntity(
                id = "s$i",
                barcode = "BARCODE$i",
                format = null,
                scanType = "hub_sorting",
                profileId = "sorter",
                companyId = null,
                storeId = null,
                sessionId = null,
                scannedAt = "2026-06-23T${10 + i}:00:00Z",
                source = "camera",
                duplicateOfScanId = null,
                note = null,
                exportBatchId = null,
                syncStatus = "local_only"
            )
        }
        val csv = ExportHelper.generateCsv(scans)
        val lines = csv.lines()
        assertThat(lines).hasSize(4)
        assertThat(lines[1]).contains("BARCODE1")
        assertThat(lines[2]).contains("BARCODE2")
        assertThat(lines[3]).contains("BARCODE3")
    }

    @Test
    fun `fields with commas are quoted`() {
        val scan = ScanEntity(
            id = "s1",
            barcode = "TEST,COMMA",
            format = null,
            scanType = "manual_check",
            profileId = "admin",
            companyId = null,
            storeId = null,
            sessionId = null,
            scannedAt = "2026-06-23T10:00:00Z",
            source = "manual",
            duplicateOfScanId = null,
            note = "note,with,commas",
            exportBatchId = null,
            syncStatus = "local_only"
        )
        val csv = ExportHelper.generateCsv(listOf(scan))
        assertThat(csv).contains("\"TEST,COMMA\"")
        assertThat(csv).contains("\"note,with,commas\"")
    }

    @Test
    fun `duplicate scan has duplicate_of filled`() {
        val scan = ScanEntity(
            id = "s2",
            barcode = "DUP123",
            format = null,
            scanType = "store_dropoff",
            profileId = "driver",
            companyId = "droppex",
            storeId = "store_grombalia_center",
            sessionId = null,
            scannedAt = "2026-06-23T11:00:00Z",
            source = "camera",
            duplicateOfScanId = "s1",
            note = null,
            exportBatchId = null,
            syncStatus = "local_only"
        )
        val csv = ExportHelper.generateCsv(listOf(scan))
        assertThat(csv).contains("s1")
    }
}

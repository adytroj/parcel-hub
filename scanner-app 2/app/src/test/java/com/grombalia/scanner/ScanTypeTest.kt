package com.grombalia.scanner

import com.grombalia.scanner.model.ScanType
import com.google.common.truth.Truth.assertThat
import org.junit.Test

class ScanTypeTest {

    @Test
    fun `fromStorageValue returns correct enum`() {
        assertThat(ScanType.fromStorageValue("warehouse_pickup")).isEqualTo(ScanType.WarehousePickup)
        assertThat(ScanType.fromStorageValue("hub_sorting")).isEqualTo(ScanType.HubSorting)
        assertThat(ScanType.fromStorageValue("bin_packing")).isEqualTo(ScanType.BinPacking)
        assertThat(ScanType.fromStorageValue("store_dropoff")).isEqualTo(ScanType.StoreDropoff)
        assertThat(ScanType.fromStorageValue("evening_collection")).isEqualTo(ScanType.EveningCollection)
        assertThat(ScanType.fromStorageValue("return_to_company")).isEqualTo(ScanType.ReturnToCompany)
        assertThat(ScanType.fromStorageValue("manual_check")).isEqualTo(ScanType.ManualCheck)
    }

    @Test
    fun `fromStorageValue returns null for unknown value`() {
        assertThat(ScanType.fromStorageValue("invalid")).isNull()
    }

    @Test
    fun `fromStorageValue returns null for empty string`() {
        assertThat(ScanType.fromStorageValue("")).isNull()
    }

    @Test
    fun `requiresCompany returns true for warehouse_pickup`() {
        assertThat(ScanType.WarehousePickup.requiresCompany()).isTrue()
    }

    @Test
    fun `requiresCompany returns false for hub_sorting`() {
        assertThat(ScanType.HubSorting.requiresCompany()).isFalse()
    }

    @Test
    fun `requiresStore returns true for store_dropoff`() {
        assertThat(ScanType.StoreDropoff.requiresStore()).isTrue()
    }

    @Test
    fun `requiresStore returns false for warehouse_pickup`() {
        assertThat(ScanType.WarehousePickup.requiresStore()).isFalse()
    }
}

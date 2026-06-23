package com.grombalia.scanner.data.local

import androidx.room.Database
import androidx.room.RoomDatabase
import com.grombalia.scanner.data.local.dao.CompanyDao
import com.grombalia.scanner.data.local.dao.ExportBatchDao
import com.grombalia.scanner.data.local.dao.ProfileDao
import com.grombalia.scanner.data.local.dao.ScanDao
import com.grombalia.scanner.data.local.dao.ScanSessionDao
import com.grombalia.scanner.data.local.dao.StoreDao
import com.grombalia.scanner.data.local.entity.CompanyEntity
import com.grombalia.scanner.data.local.entity.ExportBatchEntity
import com.grombalia.scanner.data.local.entity.ProfileEntity
import com.grombalia.scanner.data.local.entity.ScanEntity
import com.grombalia.scanner.data.local.entity.ScanSessionEntity
import com.grombalia.scanner.data.local.entity.StoreEntity

@Database(
    entities = [
        ProfileEntity::class,
        CompanyEntity::class,
        StoreEntity::class,
        ScanSessionEntity::class,
        ScanEntity::class,
        ExportBatchEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class ScannerDatabase : RoomDatabase() {
    abstract fun profileDao(): ProfileDao
    abstract fun companyDao(): CompanyDao
    abstract fun storeDao(): StoreDao
    abstract fun scanSessionDao(): ScanSessionDao
    abstract fun scanDao(): ScanDao
    abstract fun exportBatchDao(): ExportBatchDao
}


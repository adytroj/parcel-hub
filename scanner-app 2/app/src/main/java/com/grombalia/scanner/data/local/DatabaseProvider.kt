package com.grombalia.scanner.data.local

import android.content.Context
import androidx.room.Room

object DatabaseProvider {
    @Volatile
    private var database: ScannerDatabase? = null

    fun getDatabase(context: Context): ScannerDatabase {
        return database ?: synchronized(this) {
            database ?: Room.databaseBuilder(
                context.applicationContext,
                ScannerDatabase::class.java,
                "grombalia_scanner.db"
            ).build().also { database = it }
        }
    }
}


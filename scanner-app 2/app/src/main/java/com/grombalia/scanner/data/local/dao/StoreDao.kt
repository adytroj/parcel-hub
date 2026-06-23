package com.grombalia.scanner.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.grombalia.scanner.data.local.entity.StoreEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface StoreDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(store: StoreEntity)

    @Query("SELECT * FROM stores WHERE is_active = 1 ORDER BY name ASC")
    fun observeActiveStores(): Flow<List<StoreEntity>>
}


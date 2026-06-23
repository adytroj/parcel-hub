package com.grombalia.scanner.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.grombalia.scanner.data.local.entity.CompanyEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface CompanyDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(company: CompanyEntity)

    @Query("SELECT * FROM companies WHERE is_active = 1 ORDER BY name ASC")
    fun observeActiveCompanies(): Flow<List<CompanyEntity>>
}


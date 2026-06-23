package com.grombalia.scanner.model

import android.content.Context

class ProfileStore(context: Context) {
    private val preferences = context.getSharedPreferences("profile_store", Context.MODE_PRIVATE)

    fun selectProfile(profile: Profile) {
        preferences.edit()
            .putString(KEY_PROFILE_ID, profile.id)
            .putString(KEY_PROFILE_NAME, profile.displayName)
            .putString(KEY_PROFILE_ROLE, profile.role.storageValue)
            .apply()
    }

    fun getSelectedProfile(): Profile? {
        val id = preferences.getString(KEY_PROFILE_ID, null) ?: return null
        val name = preferences.getString(KEY_PROFILE_NAME, null) ?: return null
        val roleValue = preferences.getString(KEY_PROFILE_ROLE, null) ?: return null
        val role = Role.fromStorageValue(roleValue) ?: return null

        return Profile(
            id = id,
            displayName = name,
            role = role
        )
    }

    fun clearSelectedProfile() {
        preferences.edit().clear().apply()
    }

    private companion object {
        const val KEY_PROFILE_ID = "profile_id"
        const val KEY_PROFILE_NAME = "profile_name"
        const val KEY_PROFILE_ROLE = "profile_role"
    }
}


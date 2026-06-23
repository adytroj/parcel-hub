package com.grombalia.scanner.model

data class Profile(
    val id: String,
    val displayName: String,
    val role: Role
) {
    companion object {
        val defaultProfiles = listOf(
            Profile(id = "admin", displayName = "Admin", role = Role.Admin),
            Profile(id = "driver", displayName = "Driver", role = Role.Driver),
            Profile(id = "sorter", displayName = "Sorter / Employee", role = Role.Sorter),
            Profile(id = "store_partner", displayName = "Store Partner", role = Role.StorePartner)
        )
    }
}

enum class Role(val storageValue: String) {
    Admin("admin"),
    Driver("driver"),
    Sorter("sorter"),
    StorePartner("store_partner");

    companion object {
        fun fromStorageValue(value: String): Role? {
            return entries.firstOrNull { it.storageValue == value }
        }
    }
}


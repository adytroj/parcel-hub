package com.grombalia.scanner.model

data class Store(
    val id: String,
    val name: String,
    val area: String
) {
    companion object {
        val defaultStores = listOf(
            Store(id = "store_grombalia_center", name = "Store - Grombalia Center", area = "Center"),
            Store(id = "store_post_office", name = "Store - Near Post Office", area = "Post Office"),
            Store(id = "store_new_hotel", name = "Store - Fondouk Jedid", area = "Fondouk Jedid")
        )
    }
}


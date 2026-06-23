package com.grombalia.scanner.model

data class Company(
    val id: String,
    val name: String,
    val shortName: String
) {
    companion object {
        val defaultCompanies = listOf(
            Company(id = "droppex", name = "DROPPEX SMART LOGISTICS", shortName = "Droppex"),
            Company(id = "company_x", name = "Company X", shortName = "Company X")
        )
    }
}


package com.grombalia.scanner

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.content.FileProvider
import com.grombalia.scanner.data.local.entity.ExportBatchEntity
import com.grombalia.scanner.data.local.entity.ScanEntity
import com.grombalia.scanner.model.ScanType
import java.io.File
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.UUID

object ExportHelper {

    private val dateFormatter = DateTimeFormatter.ofPattern("yyyy-MM-dd_HHmmss").withZone(ZoneId.systemDefault())
    private val displayFormatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss").withZone(ZoneId.systemDefault())

    fun generateCsv(scans: List<ScanEntity>): String {
        val header = listOf(
            "Barcode",
            "Format",
            "Scan Type",
            "Profile ID",
            "Company ID",
            "Store ID",
            "Scanned At",
            "Source",
            "Duplicate Of Scan ID",
            "Sync Status",
            "Note"
        )

        val rows = scans.map { scan ->
            val typeLabel = ScanType.fromStorageValue(scan.scanType)?.label ?: scan.scanType
            val instant = try { Instant.parse(scan.scannedAt) } catch (e: Exception) { null }
            val timeDisplay = if (instant != null) displayFormatter.format(instant) else scan.scannedAt.take(19)

            listOf(
                escapeCsv(scan.barcode),
                escapeCsv(scan.format ?: ""),
                escapeCsv(typeLabel),
                escapeCsv(scan.profileId),
                escapeCsv(scan.companyId ?: ""),
                escapeCsv(scan.storeId ?: ""),
                escapeCsv(timeDisplay),
                escapeCsv(scan.source),
                escapeCsv(scan.duplicateOfScanId ?: ""),
                escapeCsv(scan.syncStatus),
                escapeCsv(scan.note ?: "")
            )
        }

        return (listOf(header) + rows).joinToString("\r\n") { row ->
            row.joinToString(",") { col ->
                if (col.contains(",") || col.contains("\"") || col.contains("\n")) {
                    "\"${col.replace("\"", "\"\"")}\""
                } else {
                    col
                }
            }
        }
    }

    private fun escapeCsv(value: String): String = value.replace("\"", "\"\"")

    fun writeExportFile(context: Context, csv: String): File {
        val dir = File(context.cacheDir, "exports")
        dir.mkdirs()
        val fileName = "scans_export_${dateFormatter.format(Instant.now())}.csv"
        val file = File(dir, fileName)
        file.writeText(csv, Charsets.UTF_8)
        return file
    }

    fun createExportBatch(profileId: String, fileName: String, rowCount: Int): ExportBatchEntity {
        return ExportBatchEntity(
            id = UUID.randomUUID().toString(),
            fileName = fileName,
            createdByProfileId = profileId,
            createdAt = Instant.now().toString(),
            rowCount = rowCount,
            exportScope = "all"
        )
    }

    fun shareFile(context: Context, file: File) {
        val uri: Uri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            file
        )

        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "text/csv"
            putExtra(Intent.EXTRA_STREAM, uri)
            putExtra(Intent.EXTRA_SUBJECT, "Scan Export - ${file.name}")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }

        context.startActivity(Intent.createChooser(intent, "Share CSV Export"))
    }
}

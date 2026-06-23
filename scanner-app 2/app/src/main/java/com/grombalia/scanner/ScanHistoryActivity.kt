package com.grombalia.scanner

import android.graphics.Color
import android.graphics.Typeface
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.CheckBox
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.grombalia.scanner.data.local.DatabaseProvider
import com.grombalia.scanner.data.local.entity.ScanEntity
import com.grombalia.scanner.data.repository.ScanRepository
import com.grombalia.scanner.model.Profile
import com.grombalia.scanner.model.ProfileStore
import com.grombalia.scanner.model.Role
import com.grombalia.scanner.model.ScanType
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class ScanHistoryActivity : AppCompatActivity() {

    private lateinit var scanRepository: ScanRepository
    private lateinit var profileStore: ProfileStore
    private lateinit var listContainer: LinearLayout
    private lateinit var emptyText: TextView
    private lateinit var filterBar: LinearLayout
    private lateinit var headerActionContainer: LinearLayout
    private lateinit var titleText: TextView

    private var allScans: List<ScanEntity> = emptyList()
    private var filterScanType: String? = null
    private var filterCompanyId: String? = null
    private var filterStoreId: String? = null

    private var currentProfile: Profile? = null
    
    // Selection state
    private var isSelectionMode = false
    private val selectedIds = mutableSetOf<String>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        scanRepository = ScanRepository(DatabaseProvider.getDatabase(this).scanDao())
        profileStore = ProfileStore(this)
        currentProfile = profileStore.getSelectedProfile()

        setContentView(buildUI())
        loadTodaysScans()
    }

    private fun buildUI(): View {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(24), dp(20), dp(20))
            setBackgroundColor(color(R.color.screen_background))
        }

        val headerRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }

        titleText = TextView(this).apply {
            text = "Today's Scans"
            textSize = 24f
            setTypeface(null, Typeface.BOLD)
            setTextColor(color(R.color.text_primary))
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        headerRow.addView(titleText)

        headerActionContainer = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
        }
        headerRow.addView(headerActionContainer)
        root.addView(headerRow)

        root.addView(TextView(this).apply {
            text = Instant.now().atZone(ZoneId.systemDefault()).format(DateTimeFormatter.ofPattern("EEEE, MMM d, yyyy"))
            textSize = 14f
            setTextColor(color(R.color.text_secondary))
            setPadding(0, 0, 0, dp(12))
        })

        filterBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, 0, 0, dp(12))
        }
        root.addView(filterBar)

        emptyText = TextView(this).apply {
            text = "No scans recorded today.\n\nStart scanning to see results here."
            textSize = 16f
            gravity = Gravity.CENTER
            setTextColor(color(R.color.text_secondary))
            setPadding(dp(20), dp(48), dp(20), dp(20))
            visibility = View.GONE
        }
        root.addView(emptyText)

        listContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
        }

        val scroll = ScrollView(this).apply { 
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f
            )
            addView(listContainer) 
        }
        root.addView(scroll)

        root.addView(Button(this).apply {
            text = "Back"
            isAllCaps = false
            setOnClickListener { finish() }
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(12) }
        })

        updateHeaderActions()
        return root
    }

    private fun updateHeaderActions() {
        headerActionContainer.removeAllViews()
        val isAdmin = currentProfile?.role == Role.Admin

        if (!isAdmin) return

        if (isSelectionMode) {
            headerActionContainer.addView(smallButton("Delete (${selectedIds.size})", Color.parseColor("#D92D20")) {
                confirmDeleteSelected()
            })
            headerActionContainer.addView(smallButton("Cancel", color(R.color.text_secondary)) {
                exitSelectionMode()
            })
        } else if (allScans.isNotEmpty()) {
            headerActionContainer.addView(smallButton("Select", color(R.color.primary)) {
                enterSelectionMode()
            })
        }
    }

    private fun smallButton(label: String, bgColor: Int, onClick: () -> Unit): Button {
        return Button(this).apply {
            text = label
            textSize = 12f
            isAllCaps = false
            setOnClickListener { onClick() }
            setBackgroundColor(bgColor)
            setTextColor(Color.WHITE)
            minHeight = 0
            minWidth = 0
            setPadding(dp(12), dp(4), dp(12), dp(4))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { leftMargin = dp(8) }
        }
    }

    private fun enterSelectionMode() {
        isSelectionMode = true
        selectedIds.clear()
        updateHeaderActions()
        applyFilters()
    }

    private fun exitSelectionMode() {
        isSelectionMode = false
        selectedIds.clear()
        updateHeaderActions()
        applyFilters()
    }

    private fun confirmDeleteSelected() {
        if (selectedIds.isEmpty()) return
        
        AlertDialog.Builder(this)
            .setTitle("Delete Scans")
            .setMessage("Delete ${selectedIds.size} selected scans?\n\nThis cannot be undone.")
            .setPositiveButton("Delete") { _, _ ->
                lifecycleScope.launch {
                    scanRepository.deleteScans(selectedIds.toList())
                    withContext(Dispatchers.Main) {
                        Toast.makeText(this@ScanHistoryActivity, "Deleted", Toast.LENGTH_SHORT).show()
                        exitSelectionMode()
                    }
                }
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun rebuildFilterButtons() {
        filterBar.removeAllViews()
        if (isSelectionMode) return

        filterBar.addView(filterChip("All", filterScanType == null && filterCompanyId == null && filterStoreId == null) {
            filterScanType = null; filterCompanyId = null; filterStoreId = null; applyFilters()
        })

        if (allScans.map { it.scanType }.distinct().size > 1) {
            filterBar.addView(filterChip("Type", filterScanType != null) {
                val options = allScans.map { it.scanType }.distinct().sorted()
                showFilterDialog("Filter by Scan Type", options, filterScanType) { selected ->
                    filterScanType = selected; rebuildFilterButtons(); applyFilters()
                }
            })
        }

        if (allScans.mapNotNull { it.companyId }.distinct().size > 1) {
            filterBar.addView(filterChip("Company", filterCompanyId != null) {
                val options = allScans.mapNotNull { it.companyId }.distinct().sorted()
                showFilterDialog("Filter by Company", options, filterCompanyId) { selected ->
                    filterCompanyId = selected; rebuildFilterButtons(); applyFilters()
                }
            })
        }

        if (allScans.mapNotNull { it.storeId }.distinct().size > 1) {
            filterBar.addView(filterChip("Store", filterStoreId != null) {
                val options = allScans.mapNotNull { it.storeId }.distinct().sorted()
                showFilterDialog("Filter by Store", options, filterStoreId) { selected ->
                    filterStoreId = selected; rebuildFilterButtons(); applyFilters()
                }
            })
        }
    }

    private fun filterChip(label: String, active: Boolean, onClick: () -> Unit): TextView {
        return TextView(this).apply {
            text = label
            textSize = 13f
            setPadding(dp(12), dp(6), dp(12), dp(6))
            setOnClickListener { onClick() }
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { rightMargin = dp(8) }
            if (active) {
                setTextColor(Color.WHITE)
                setBackgroundColor(color(R.color.primary))
            } else {
                setTextColor(color(R.color.text_secondary))
                setBackgroundColor(Color.parseColor("#E4E7EC"))
            }
            gravity = Gravity.CENTER
            setTypeface(null, Typeface.BOLD)
        }
    }

    private fun showFilterDialog(title: String, options: List<String>, current: String?, onSelect: (String?) -> Unit) {
        val items = arrayOf("All") + options.toTypedArray()
        val checkedItem = if (current == null) 0 else items.indexOf(current).coerceAtLeast(0)
        AlertDialog.Builder(this)
            .setTitle(title)
            .setSingleChoiceItems(items, checkedItem) { dialog, which ->
                onSelect(if (which == 0) null else items[which])
                dialog.dismiss()
            }
            .show()
    }

    private fun loadTodaysScans() {
        val today = Instant.now().toString().take(10)
        lifecycleScope.launch {
            scanRepository.observeScansForDate(today).collect { scans ->
                allScans = scans
                rebuildFilterButtons()
                updateHeaderActions()
                applyFilters()
            }
        }
    }

    private fun applyFilters() {
        var filtered = allScans

        filterScanType?.let { type ->
            filtered = filtered.filter { it.scanType == type }
        }
        filterCompanyId?.let { company ->
            filtered = filtered.filter { it.companyId == company }
        }
        filterStoreId?.let { store ->
            filtered = filtered.filter { it.storeId == store }
        }

        displayScans(filtered)
    }

    private fun displayScans(scans: List<ScanEntity>) {
        listContainer.removeAllViews()

        if (scans.isEmpty()) {
            emptyText.visibility = View.VISIBLE
            return
        }
        emptyText.visibility = View.GONE

        scans.forEach { scan ->
            listContainer.addView(scanCard(scan))
        }
    }

    private fun scanCard(scan: ScanEntity): View {
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(dp(16), dp(14), dp(16), dp(14))
            setBackgroundColor(Color.WHITE)
            gravity = Gravity.CENTER_VERTICAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(8) }
        }

        if (isSelectionMode) {
            val checkBox = CheckBox(this).apply {
                isChecked = selectedIds.contains(scan.id)
                setOnCheckedChangeListener { _, isChecked ->
                    if (isChecked) selectedIds.add(scan.id) else selectedIds.remove(scan.id)
                    updateHeaderActions()
                }
            }
            card.addView(checkBox)
            card.setOnClickListener { checkBox.toggle() }
        } else {
            card.setOnClickListener { showScanDetail(scan) }
        }

        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            setPadding(if (isSelectionMode) dp(8) else 0, 0, 0, 0)
        }

        val topRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        topRow.addView(TextView(this).apply {
            text = scan.barcode
            textSize = 17f
            setTypeface(null, Typeface.BOLD)
            setTextColor(color(R.color.text_primary))
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        })

        val scanTypeLabel = ScanType.fromStorageValue(scan.scanType)?.label ?: scan.scanType
        topRow.addView(TextView(this).apply {
            text = scanTypeLabel
            textSize = 11f
            setTextColor(Color.WHITE)
            setBackgroundColor(color(R.color.primary))
            setPadding(dp(6), dp(2), dp(6), dp(2))
        })
        content.addView(topRow)

        val time = scan.scannedAt.take(19).replace("T", " ")
        content.addView(TextView(this).apply {
            text = time
            textSize = 12f
            setTextColor(color(R.color.text_secondary))
        })

        if (scan.duplicateOfScanId != null) {
            content.addView(TextView(this).apply {
                text = "DUPLICATE"
                textSize = 10f
                setTextColor(Color.parseColor("#D92D20"))
                setTypeface(null, Typeface.BOLD)
            })
        }

        card.addView(content)
        return card
    }

    private fun showScanDetail(scan: ScanEntity) {
        val scanTypeLabel = ScanType.fromStorageValue(scan.scanType)?.label ?: scan.scanType
        val sourceLabel = if (scan.source == "camera") "Camera" else "Manual entry"
        val time = scan.scannedAt.take(19).replace("T", " ")

        val detail = buildString {
            append("Barcode: ${scan.barcode}\n")
            append("Format: ${scan.format ?: "N/A"}\n")
            append("Type: $scanTypeLabel\n")
            append("Time: $time\n")
            append("Source: $sourceLabel\n")
            append("Profile: ${scan.profileId}\n")
            if (scan.companyId != null) append("Company: ${scan.companyId}\n")
            if (scan.storeId != null) append("Store: ${scan.storeId}\n")
            if (scan.duplicateOfScanId != null) append("Duplicate of: ${scan.duplicateOfScanId}\n")
            append("Sync Status: ${scan.syncStatus}")
        }

        val builder = AlertDialog.Builder(this)
            .setTitle("Scan Detail")
            .setMessage(detail)
            .setPositiveButton("OK", null)

        val isAdmin = currentProfile?.role == Role.Admin
        if (isAdmin) {
            builder.setNegativeButton("Delete") { _, _ ->
                confirmDelete(scan)
            }
        }

        builder.show()
    }

    private fun confirmDelete(scan: ScanEntity) {
        AlertDialog.Builder(this)
            .setTitle("Delete Scan")
            .setMessage("Delete barcode ${scan.barcode}?")
            .setPositiveButton("Delete") { _, _ ->
                lifecycleScope.launch {
                    scanRepository.deleteScan(scan.id)
                    withContext(Dispatchers.Main) {
                        Toast.makeText(this@ScanHistoryActivity, "Deleted", Toast.LENGTH_SHORT).show()
                    }
                }
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()
    private fun color(resourceId: Int): Int = getColor(resourceId)
}

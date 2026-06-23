package com.grombalia.scanner

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import com.grombalia.scanner.data.local.DatabaseProvider
import com.grombalia.scanner.data.repository.ScanRepository
import com.grombalia.scanner.model.Company
import com.grombalia.scanner.model.Profile
import com.grombalia.scanner.model.ProfileStore
import com.grombalia.scanner.model.ScanRecord
import com.grombalia.scanner.model.ScanSource
import com.grombalia.scanner.model.ScanType
import com.grombalia.scanner.model.Store
import com.grombalia.scanner.model.SyncStatus
import java.time.Instant
import java.util.UUID
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

class MainActivity : Activity() {
    private lateinit var profileStore: ProfileStore
    private lateinit var scanRepository: ScanRepository
    private val ioScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        profileStore = ProfileStore(this)
        scanRepository = ScanRepository(DatabaseProvider.getDatabase(this).scanDao())

        val currentProfile = profileStore.getSelectedProfile()
        if (currentProfile == null) {
            showProfileSelection()
        } else {
            showHome(currentProfile)
        }
    }

    override fun onDestroy() {
        ioScope.cancel()
        super.onDestroy()
    }

    private fun showProfileSelection() {
        val container = verticalRoot()

        container.addView(
            title(
                text = "Select Profile",
                subtitle = "Tap the role using this phone."
            )
        )

        Profile.defaultProfiles.forEach { profile ->
            container.addView(
                primaryButton(profile.displayName) {
                    profileStore.selectProfile(profile)
                    showHome(profile)
                }
            )
        }

        setContentView(scroll(container))
    }

    private fun showHome(profile: Profile) {
        val container = verticalRoot()

        container.addView(
            title(
                text = "Grombalia Scanner",
                subtitle = "Current profile: ${profile.displayName}"
            )
        )

        container.addView(sectionLabel("Actions"))
        container.addView(actionButton("Start Scanning") {
            showScanTypeSelection(profile)
        })
        container.addView(actionButton("Today’s Scans") {
            startActivity(Intent(this, ScanHistoryActivity::class.java))
        })
        container.addView(actionButton("Export CSV") {
            exportCsv(profile)
        })

        container.addView(sectionLabel("Profile"))
        container.addView(actionButton("Switch Profile") {
            profileStore.clearSelectedProfile()
            showProfileSelection()
        })

        setContentView(scroll(container))
    }

    private fun showScanTypeSelection(profile: Profile) {
        val container = verticalRoot()

        container.addView(
            title(
                text = "Scan Mode",
                subtitle = "Choose why these parcel barcodes are being scanned."
            )
        )

        ScanType.entries.forEach { scanType ->
            container.addView(actionButton(scanType.label) {
                continueScanSetup(profile, scanType, company = null, store = null)
            })
        }

        container.addView(sectionLabel("Navigation"))
        container.addView(actionButton("Back Home") {
            showHome(profile)
        })

        setContentView(scroll(container))
    }

    private fun continueScanSetup(
        profile: Profile,
        scanType: ScanType,
        company: Company?,
        store: Store?
    ) {
        if (scanType.requiresCompany() && company == null) {
            showCompanySelection(profile, scanType)
            return
        }

        if (scanType.requiresStore() && store == null) {
            showStoreSelection(profile, scanType, company)
            return
        }

        launchScanner(profile, scanType, company, store)
    }

    private fun launchScanner(profile: Profile, scanType: ScanType, company: Company?, store: Store?) {
        val intent = Intent(this, ScannerActivity::class.java).apply {
            putExtra("profile_id", profile.id)
            putExtra("profile_name", profile.displayName)
            putExtra("profile_role", profile.role.storageValue)
            putExtra("scan_type", scanType.storageValue)
            company?.let {
                putExtra("company_id", it.id)
                putExtra("company_name", it.name)
                putExtra("company_short", it.shortName)
            }
            store?.let {
                putExtra("store_id", it.id)
                putExtra("store_name", it.name)
                putExtra("store_area", it.area)
            }
        }
        startActivity(intent)
    }

    private fun showCompanySelection(profile: Profile, scanType: ScanType) {
        val container = verticalRoot()

        container.addView(
            title(
                text = "Select Company",
                subtitle = "This tells the system which warehouse/company owns the parcels."
            )
        )

        Company.defaultCompanies.forEach { company ->
            container.addView(actionButton(company.name) {
                continueScanSetup(profile, scanType, company, store = null)
            })
        }

        container.addView(sectionLabel("Navigation"))
        container.addView(actionButton("Back to Scan Modes") {
            showScanTypeSelection(profile)
        })

        setContentView(scroll(container))
    }

    private fun showStoreSelection(profile: Profile, scanType: ScanType, company: Company?) {
        val container = verticalRoot()

        container.addView(
            title(
                text = "Select Store",
                subtitle = "This connects scanned parcels to the correct drop-point."
            )
        )

        Store.defaultStores.forEach { store ->
            container.addView(actionButton(store.name) {
                continueScanSetup(profile, scanType, company, store)
            })
        }

        container.addView(sectionLabel("Navigation"))
        container.addView(actionButton("Back to Scan Modes") {
            showScanTypeSelection(profile)
        })

        setContentView(scroll(container))
    }

    private fun showScannerPlaceholder(
        profile: Profile,
        scanType: ScanType,
        company: Company?,
        store: Store?
    ) {
        val container = verticalRoot()

        container.addView(
            title(
                text = "Ready To Scan",
                subtitle = "Camera scanner is the next build step. This screen already saves test manual scans."
            )
        )

        container.addView(detailLine("Profile", profile.displayName))
        container.addView(detailLine("Mode", scanType.label))
        container.addView(detailLine("Company", company?.name ?: "Not required"))
        container.addView(detailLine("Store", store?.name ?: "Not required"))

        container.addView(sectionLabel("Database test"))
        container.addView(actionButton("Save Test Manual Scan") {
            saveTestManualScan(profile, scanType, company, store)
        })

        container.addView(sectionLabel("Navigation"))
        container.addView(actionButton("Change Mode") {
            showScanTypeSelection(profile)
        })
        container.addView(actionButton("Back Home") {
            showHome(profile)
        })

        setContentView(scroll(container))
    }

    private fun saveTestManualScan(
        profile: Profile,
        scanType: ScanType,
        company: Company?,
        store: Store?
    ) {
        val record = ScanRecord(
            id = UUID.randomUUID().toString(),
            barcode = "TEST-${System.currentTimeMillis()}",
            barcodeFormat = null,
            scanType = scanType,
            profileId = profile.id,
            companyId = company?.id,
            storeId = store?.id,
            scannedAtIso = Instant.now().toString(),
            source = ScanSource.Manual,
            syncStatus = SyncStatus.LocalOnly
        )

        ioScope.launch {
            scanRepository.save(record)
            runOnUiThread {
                placeholder("Saved test scan: ${record.barcode}")
            }
        }
    }

    private fun exportCsv(profile: Profile) {
        ioScope.launch {
            val scans = scanRepository.observeAllScans().first()
            if (scans.isEmpty()) {
                runOnUiThread { Toast.makeText(this@MainActivity, "No scans to export", Toast.LENGTH_SHORT).show() }
                return@launch
            }

            val csv = ExportHelper.generateCsv(scans)
            val file = ExportHelper.writeExportFile(this@MainActivity, csv)
            val batch = ExportHelper.createExportBatch(profile.id, file.name, scans.size)

            DatabaseProvider.getDatabase(this@MainActivity).exportBatchDao().upsert(batch)

            runOnUiThread {
                Toast.makeText(this@MainActivity, "Exported ${scans.size} scans", Toast.LENGTH_SHORT).show()
                ExportHelper.shareFile(this@MainActivity, file)
            }
        }
    }

    private fun placeholder(message: String) {
        Toast.makeText(this, message, Toast.LENGTH_SHORT).show()
    }

    private fun scroll(child: View): ScrollView {
        return ScrollView(this).apply {
            setBackgroundColor(color(android.R.color.transparent))
            addView(child)
        }
    }

    private fun verticalRoot(): LinearLayout {
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(dp(20), dp(36), dp(20), dp(20))
        }
    }

    private fun title(text: String, subtitle: String): LinearLayout {
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, 0, 0, dp(18))

            addView(TextView(context).apply {
                this.text = text
                textSize = 30f
                setTextColor(color(R.color.text_primary))
                gravity = Gravity.CENTER_HORIZONTAL
            })

            addView(TextView(context).apply {
                this.text = subtitle
                textSize = 16f
                setTextColor(color(R.color.text_secondary))
                gravity = Gravity.CENTER_HORIZONTAL
                setPadding(0, dp(8), 0, 0)
            })
        }
    }

    private fun sectionLabel(text: String): TextView {
        return TextView(this).apply {
            this.text = text
            textSize = 14f
            setTextColor(color(R.color.text_secondary))
            setPadding(0, dp(22), 0, dp(8))
        }
    }

    private fun detailLine(label: String, value: String): TextView {
        return TextView(this).apply {
            text = "$label: $value"
            textSize = 17f
            setTextColor(color(R.color.text_primary))
            setPadding(0, dp(5), 0, dp(5))
        }
    }

    private fun primaryButton(label: String, onClick: () -> Unit): Button {
        return actionButton(label, onClick).apply {
            textSize = 18f
            minHeight = dp(58)
        }
    }

    private fun actionButton(label: String, onClick: () -> Unit): Button {
        return Button(this).apply {
            text = label
            isAllCaps = false
            setOnClickListener { onClick() }
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                bottomMargin = dp(10)
            }
        }
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    private fun color(resourceId: Int): Int = getColor(resourceId)
}

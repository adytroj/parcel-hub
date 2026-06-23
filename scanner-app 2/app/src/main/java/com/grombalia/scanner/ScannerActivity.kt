package com.grombalia.scanner

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.*
import android.media.AudioManager
import android.media.MediaActionSound
import android.media.ToneGenerator
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.widget.*
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import com.grombalia.scanner.data.local.DatabaseProvider
import com.grombalia.scanner.data.local.entity.ScanEntity
import com.grombalia.scanner.data.repository.ScanRepository
import com.grombalia.scanner.model.*
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import java.time.Instant
import java.util.UUID
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean
import kotlinx.coroutines.*

class ScannerActivity : AppCompatActivity() {

    private lateinit var profile: Profile
    private lateinit var scanType: ScanType
    private var company: Company? = null
    private var store: Store? = null

    private lateinit var scanRepository: ScanRepository
    private lateinit var previewView: PreviewView
    private lateinit var overlayView: ScannerOverlayView
    private lateinit var scanButton: Button
    private lateinit var statusText: TextView
    private lateinit var torchButton: Button

    private var camera: Camera? = null
    private var isTorchOn = false
    private val isScanning = AtomicBoolean(true)
    private var lastDetectedBarcode: Pair<String, Int>? = null

    private val ioScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val analyzerExecutor = Executors.newSingleThreadExecutor()
    private val sound = MediaActionSound()
    private var toneGenerator: ToneGenerator? = null

    private val requestPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) startCamera() else Toast.makeText(this, "Camera required for scanning", Toast.LENGTH_LONG).show()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        profile = Profile(
            id = intent.getStringExtra("profile_id") ?: run { finish(); return },
            displayName = intent.getStringExtra("profile_name") ?: run { finish(); return },
            role = Role.fromStorageValue(intent.getStringExtra("profile_role") ?: run { finish(); return }) ?: run { finish(); return }
        )
        scanType = ScanType.fromStorageValue(intent.getStringExtra("scan_type") ?: run { finish(); return }) ?: run { finish(); return }
        intent.getStringExtra("company_id")?.let { cid ->
            intent.getStringExtra("company_name")?.let { cn ->
                company = Company(id = cid, name = cn, shortName = intent.getStringExtra("company_short") ?: cn)
            }
        }
        intent.getStringExtra("store_id")?.let { sid ->
            intent.getStringExtra("store_name")?.let { sn ->
                store = Store(id = sid, name = sn, area = intent.getStringExtra("store_area") ?: "")
            }
        }

        scanRepository = ScanRepository(DatabaseProvider.getDatabase(this).scanDao())
        toneGenerator = ToneGenerator(AudioManager.STREAM_NOTIFICATION, 100)
        setContentView(buildUI())
        checkCameraPermission()
    }

    override fun onDestroy() {
        ioScope.cancel()
        analyzerExecutor.shutdown()
        toneGenerator?.release()
        super.onDestroy()
    }

    private fun buildUI(): View {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.MATCH_PARENT
            )
        }

        // Camera region with overlay and scan button
        val cameraContainer = FrameLayout(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, 0
            ).apply { weight = 1f }
        }

        previewView = PreviewView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        }
        cameraContainer.addView(previewView)

        overlayView = ScannerOverlayView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        }
        cameraContainer.addView(overlayView)

        scanButton = Button(this).apply {
            text = "SCAN"
            textSize = 20f
            isEnabled = false
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.GRAY)
            val params = FrameLayout.LayoutParams(dp(160), dp(70)).apply {
                gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
                bottomMargin = dp(40)
            }
            layoutParams = params
            setOnClickListener { triggerScan() }
        }
        cameraContainer.addView(scanButton)

        root.addView(cameraContainer)

        val infoBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(dp(16), dp(12), dp(16), dp(12))
            setBackgroundColor(Color.parseColor("#1A1A2E"))
            gravity = Gravity.CENTER_VERTICAL
        }

        statusText = TextView(this).apply {
            text = "Point camera at a barcode"
            setTextColor(Color.WHITE)
            textSize = 15f
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT).apply { weight = 1f }
        }
        infoBar.addView(statusText)

        torchButton = Button(this).apply {
            text = "Torch"
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#333355"))
            textSize = 13f
            setOnClickListener { toggleTorch() }
        }
        infoBar.addView(torchButton)
        root.addView(infoBar)

        val controls = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(16), dp(16), dp(16))
        }

        val contextLabel = buildString {
            append(scanType.label)
            company?.let { append(" | ${it.name}") }
            store?.let { append(" | ${it.name}") }
        }
        controls.addView(TextView(this).apply {
            text = contextLabel
            textSize = 14f
            setTextColor(Color.GRAY)
        })

        controls.addView(Button(this).apply {
            text = "Enter Barcode Manually"
            isAllCaps = false
            setOnClickListener { showManualEntry() }
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(12) }
        })

        controls.addView(Button(this).apply {
            text = "Done Scanning"
            isAllCaps = false
            setOnClickListener { finish() }
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(8) }
        })

        root.addView(controls)
        return root
    }

    private fun checkCameraPermission() {
        when {
            ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED -> startCamera()
            shouldShowRequestPermissionRationale(Manifest.permission.CAMERA) -> {
                Toast.makeText(this, "Camera permission is needed to scan barcodes", Toast.LENGTH_LONG).show()
                requestPermissionLauncher.launch(Manifest.permission.CAMERA)
            }
            else -> requestPermissionLauncher.launch(Manifest.permission.CAMERA)
        }
    }

    private fun startCamera() {
        val cameraProviderFuture = ProcessCameraProvider.getInstance(this)
        cameraProviderFuture.addListener({
            val cameraProvider = cameraProviderFuture.get()
            val preview = Preview.Builder().build()
            preview.setSurfaceProvider(previewView.surfaceProvider)

            val barcodeScanner = BarcodeScanning.getClient(
                com.google.mlkit.vision.barcode.BarcodeScannerOptions.Builder()
                    .setBarcodeFormats(Barcode.FORMAT_CODE_128, Barcode.FORMAT_EAN_13, Barcode.FORMAT_CODE_39)
                    .build()
            )

            val imageAnalysis = ImageAnalysis.Builder()
                .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                .build()

            imageAnalysis.setAnalyzer(analyzerExecutor) { imageProxy ->
                val mediaImage = imageProxy.image
                if (mediaImage != null && isScanning.get()) {
                    val inputImage = InputImage.fromMediaImage(mediaImage, imageProxy.imageInfo.rotationDegrees)
                    barcodeScanner.process(inputImage)
                        .addOnSuccessListener { barcodes ->
                            val found = barcodes.firstOrNull()
                            if (found != null) {
                                val value = found.rawValue
                                if (value != null) {
                                    lastDetectedBarcode = value to found.format
                                    runOnUiThread {
                                        overlayView.setHighlighted(true)
                                        scanButton.isEnabled = true
                                        scanButton.setBackgroundColor(Color.parseColor("#4CAF50"))
                                        statusText.text = "Barcode ready: $value"
                                    }
                                }
                            } else {
                                lastDetectedBarcode = null
                                runOnUiThread {
                                    overlayView.setHighlighted(false)
                                    scanButton.isEnabled = false
                                    scanButton.setBackgroundColor(Color.GRAY)
                                    statusText.text = "Point camera at a barcode"
                                }
                            }
                        }
                        .addOnCompleteListener { imageProxy.close() }
                } else {
                    imageProxy.close()
                }
            }

            val cameraSelector = CameraSelector.DEFAULT_BACK_CAMERA

            try {
                cameraProvider.unbindAll()
                camera = cameraProvider.bindToLifecycle(this, cameraSelector, preview, imageAnalysis)
            } catch (e: Exception) {
                Toast.makeText(this, "Failed to start camera: ${e.message}", Toast.LENGTH_SHORT).show()
            }
        }, ContextCompat.getMainExecutor(this))
    }

    private fun toggleTorch() {
        camera?.let { cam ->
            if (cam.cameraInfo.hasFlashUnit()) {
                isTorchOn = !isTorchOn
                cam.cameraControl.enableTorch(isTorchOn)
                torchButton.text = if (isTorchOn) "Flash Off" else "Torch"
            } else {
                Toast.makeText(this, "No flash available", Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun triggerScan() {
        val detected = lastDetectedBarcode
        if (detected != null && isScanning.compareAndSet(true, false)) {
            val (value, format) = detected
            vibrate()
            sound.play(MediaActionSound.SHUTTER_CLICK)
            
            overlayView.flash()
            
            val formatName = when (format) {
                Barcode.FORMAT_CODE_128 -> "CODE_128"
                Barcode.FORMAT_EAN_13 -> "EAN_13"
                Barcode.FORMAT_CODE_39 -> "CODE_39"
                else -> null
            }
            statusText.text = "Scanned: $value"
            saveScan(value, ScanSource.Camera, formatName)
        }
    }

    private fun vibrate() {
        val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val vibratorManager = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
            vibratorManager.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
        }
        vibrator.vibrate(VibrationEffect.createOneShot(50, VibrationEffect.DEFAULT_AMPLITUDE))
    }

    private fun playErrorSound() {
        toneGenerator?.startTone(ToneGenerator.TONE_SUP_ERROR, 300)
    }

    private fun showManualEntry() {
        if (!isScanning.compareAndSet(true, false)) return

        val input = EditText(this).apply {
            hint = "Enter barcode number"
            inputType = InputType.TYPE_CLASS_TEXT
        }
        AlertDialog.Builder(this)
            .setTitle("Manual Barcode Entry")
            .setView(input)
            .setPositiveButton("Save") { _, _ ->
                val value = input.text.toString().trim()
                if (value.isNotEmpty()) {
                    saveScan(value, ScanSource.Manual, null)
                } else {
                    Toast.makeText(this, "Barcode cannot be empty", Toast.LENGTH_SHORT).show()
                    resumeScanning()
                }
            }
            .setNegativeButton("Cancel") { _, _ -> resumeScanning() }
            .setOnCancelListener { resumeScanning() }
            .show()
    }

    private fun saveScan(barcode: String, source: ScanSource, format: String?) {
        val record = ScanRecord(
            id = UUID.randomUUID().toString(),
            barcode = barcode,
            barcodeFormat = format,
            scanType = scanType,
            profileId = profile.id,
            companyId = company?.id,
            storeId = store?.id,
            scannedAtIso = Instant.now().toString(),
            source = source,
            syncStatus = SyncStatus.LocalOnly
        )

        ioScope.launch {
            val history = scanRepository.findAllByBarcode(barcode)
            val historyCompanyIds = history.mapNotNull { it.companyId }.distinct()
            
            // Feature: Identification Phase
            // We ask for company identification if we are in an "identifying" phase 
            // and there is any history for this barcode.
            val identificationPhases = listOf(
                ScanType.HubSorting,
                ScanType.BinPacking,
                ScanType.StoreDropoff,
                ScanType.EveningCollection,
                ScanType.ReturnToCompany,
                ScanType.ManualCheck
            )
            
            if (scanType in identificationPhases && historyCompanyIds.isNotEmpty()) {
                runOnUiThread { 
                    playErrorSound()
                    showIdentificationDialog(record, historyCompanyIds) 
                }
                return@launch
            }

            // Normal Phase (Pickup, etc.)
            val otherCompanies = historyCompanyIds.filter { it != company?.id }
            if (otherCompanies.isNotEmpty()) {
                runOnUiThread {
                    playErrorSound()
                    showCrossCompanyWarning(record, otherCompanies, history)
                }
                return@launch
            }

            // Standard duplicate check for current context (same company, same day)
            val duplicate = history.find {
                it.scanType == record.scanType.storageValue &&
                it.companyId == record.companyId &&
                it.storeId == record.storeId &&
                it.scannedAt.take(10) == record.scannedAtIso.take(10)
            }

            if (duplicate != null) {
                runOnUiThread { 
                    playErrorSound()
                    showDuplicateWarning(record, duplicate) 
                }
            } else {
                scanRepository.save(record)
                runOnUiThread {
                    Toast.makeText(this@ScannerActivity, "Saved: $barcode", Toast.LENGTH_SHORT).show()
                    resumeScanning()
                }
            }
        }
    }

    private fun showCrossCompanyWarning(record: ScanRecord, otherCompanyIds: List<String>, history: List<ScanEntity>) {
        AlertDialog.Builder(this)
            .setTitle("Duplicate Across Companies")
            .setMessage("Barcode ${record.barcode} is already used by: ${otherCompanyIds.joinToString(", ")}.\n\nDo you want to accept this scan, delete it (skip), or cancel?")
            .setPositiveButton("Accept") { _, _ ->
                // Proceed with normal duplicate check logic
                ioScope.launch {
                    val duplicate = history.find {
                        it.scanType == record.scanType.storageValue &&
                        it.companyId == record.companyId &&
                        it.storeId == record.storeId &&
                        it.scannedAt.take(10) == record.scannedAtIso.take(10)
                    }
                    if (duplicate != null) {
                        runOnUiThread { showDuplicateWarning(record, duplicate) }
                    } else {
                        scanRepository.save(record)
                        runOnUiThread {
                            Toast.makeText(this@ScannerActivity, "Saved: ${record.barcode}", Toast.LENGTH_SHORT).show()
                            resumeScanning()
                        }
                    }
                }
            }
            .setNeutralButton("Delete") { _, _ -> resumeScanning() }
            .setNegativeButton("Cancel") { _, _ -> resumeScanning() }
            .setOnCancelListener { resumeScanning() }
            .show()
    }

    private fun showIdentificationDialog(record: ScanRecord, foundCompanyIds: List<String>) {
        val allCompanies = Company.defaultCompanies
        // Show companies from history as primary options
        val displayCompanies = allCompanies.filter { it.id in foundCompanyIds }.ifEmpty { allCompanies }
        
        val companyNames = displayCompanies.map { it.name }.toTypedArray()
        var selectedIndex = 0

        AlertDialog.Builder(this)
            .setTitle("Identify Parcel Owner")
            .setMessage("Barcode ${record.barcode} has history with multiple companies.\nWhich one is this parcel?")
            .setSingleChoiceItems(companyNames, selectedIndex) { _, which ->
                selectedIndex = which
            }
            .setPositiveButton("Confirm") { _, _ ->
                val selectedCompany = displayCompanies[selectedIndex]
                ioScope.launch {
                    scanRepository.save(record.copy(companyId = selectedCompany.id))
                    runOnUiThread { resumeScanning() }
                }
            }
            .setNegativeButton("Cancel") { _, _ -> resumeScanning() }
            .setOnCancelListener { resumeScanning() }
            .show()
    }

    private fun showDuplicateWarning(newRecord: ScanRecord, existing: ScanEntity) {
        AlertDialog.Builder(this)
            .setTitle("Duplicate Barcode")
            .setMessage("Already scanned today for this context.\n\nBarcode: ${newRecord.barcode}\nTime: ${existing.scannedAt.take(19).replace("T", " ")}\n\nSave again anyway?")
            .setPositiveButton("Save Anyway") { _, _ ->
                ioScope.launch {
                    scanRepository.save(newRecord.copy(duplicateOfScanId = existing.id))
                    runOnUiThread { resumeScanning() }
                }
            }
            .setNegativeButton("Skip") { _, _ -> resumeScanning() }
            .setOnCancelListener { resumeScanning() }
            .show()
    }

    private fun resumeScanning() {
        ioScope.launch {
            delay(1000)
            isScanning.set(true)
            runOnUiThread {
                lastDetectedBarcode = null
                overlayView.setHighlighted(false)
                scanButton.isEnabled = false
                scanButton.setBackgroundColor(Color.GRAY)
                statusText.text = "Point camera at a barcode"
            }
        }
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    private class ScannerOverlayView(context: Context) : View(context) {
        private val backgroundPaint = Paint().apply { color = Color.parseColor("#88000000") }
        private val transparentPaint = Paint().apply {
            color = Color.TRANSPARENT
            xfermode = PorterDuffXfermode(PorterDuff.Mode.CLEAR)
        }
        private val borderPaint = Paint().apply {
            color = Color.WHITE
            style = Paint.Style.STROKE
            strokeWidth = 6f
        }
        private val flashPaint = Paint().apply {
            color = Color.WHITE
            alpha = 0
        }
        
        private var isHighlighted = false
        private val viewfinderRect = RectF()

        init {
            setLayerType(LAYER_TYPE_SOFTWARE, null)
        }

        fun setHighlighted(highlighted: Boolean) {
            if (isHighlighted != highlighted) {
                isHighlighted = highlighted
                borderPaint.color = if (highlighted) Color.GREEN else Color.WHITE
                borderPaint.strokeWidth = if (highlighted) 10f else 6f
                postInvalidate()
            }
        }

        fun flash() {
            flashPaint.alpha = 150
            postInvalidate()
            postDelayed({
                flashPaint.alpha = 0
                postInvalidate()
            }, 100)
        }

        override fun onDraw(canvas: Canvas) {
            val w = width.toFloat()
            val h = height.toFloat()

            // Aiming horizontal rectangle: 85% width, 20% height
            val vw = w * 0.85f
            val vh = h * 0.20f
            val left = (w - vw) / 2
            val top = (h - vh) / 2
            viewfinderRect.set(left, top, left + vw, top + vh)

            canvas.drawRect(0f, 0f, w, h, backgroundPaint)
            canvas.drawRect(viewfinderRect, transparentPaint)
            canvas.drawRect(viewfinderRect, borderPaint)
            
            if (flashPaint.alpha > 0) {
                canvas.drawRect(viewfinderRect, flashPaint)
            }
        }
    }
}

import { useState, useRef, useCallback, useEffect } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, Alert, TextInput, Modal,
  Vibration, Platform,
} from 'react-native'
import { CameraView, Camera, type BarcodeScanningResult } from 'expo-camera'
import * as Haptics from 'expo-haptics'
import { scanRepository } from '../db/scanRepository'
import type { ScanRecord } from '../models/ScanRecord'
import { ScanType, ScanSource, SyncStatus, scanTypeLabels } from '../models/ScanRecord'
import { defaultCompanies } from '../models/Company'
import type { Profile } from '../models/Profile'
import type { Company } from '../models/Company'

const identificationPhases: ScanType[] = [
  ScanType.HubSorting,
  ScanType.BinPacking,
  ScanType.StoreDropoff,
  ScanType.EveningCollection,
  ScanType.ReturnToCompany,
  ScanType.ManualCheck,
]

interface Props {
  profile: Profile
  scanType: ScanType
  company: Company | null
  store: { id: string; name: string; area: string } | null
  onDone: () => void
  onBack: () => void
}

export function ScannerScreen({ profile, scanType, company, store, onDone, onBack }: Props) {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null)
  const [torchOn, setTorchOn] = useState(false)
  const [isScanning, setIsScanning] = useState(true)
  const [detectedBarcode, setDetectedBarcode] = useState<string | null>(null)
  const [statusText, setStatusText] = useState('Point camera at a barcode')
  const [showManualEntry, setShowManualEntry] = useState(false)
  const [manualValue, setManualValue] = useState('')
  const [scannedCount, setScannedCount] = useState(0)

  const scanningRef = useRef(true)

  useEffect(() => {
    ;(async () => {
      const { status } = await Camera.requestCameraPermissionsAsync()
      setHasPermission(status === 'granted')
    })()
  }, [])

  const vibrate = () => {
    if (Platform.OS === 'android') {
      Vibration.vibrate(50)
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    }
  }

  const onBarcodeScanned = useCallback((result: BarcodeScanningResult) => {
    if (!scanningRef.current) return
    const value = result.data
    setDetectedBarcode(value)
    setStatusText(`Barcode ready: ${value}`)
  }, [])

  const triggerScan = useCallback(async (barcode: string, source: ScanSource, format: string | null) => {
    if (!scanningRef.current) return

    scanningRef.current = false
    setIsScanning(false)
    vibrate()

    const record: ScanRecord = {
      id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      barcode,
      barcodeFormat: format,
      scanType,
      profileId: profile.id,
      companyId: company?.id ?? null,
      storeId: store?.id ?? null,
      scannedAtIso: new Date().toISOString(),
      source,
      duplicateOfScanId: null,
      note: null,
      syncStatus: SyncStatus.LocalOnly,
    }

    try {
      const history = await scanRepository.findAllByBarcode(barcode)
      const historyCompanyIds: string[] = [...new Set(history.map((h) => h.companyId).filter((c): c is string => !!c))]

      if (identificationPhases.includes(scanType) && historyCompanyIds.length > 0) {
        return handleIdentification(record, historyCompanyIds)
      }

      const otherCompanies = historyCompanyIds.filter((cid) => company?.id ? cid !== company.id : true)
      if (otherCompanies.length > 0) {
        return handleCrossCompany(record, otherCompanies, history)
      }

      const duplicate = history.find(
        (h) =>
          h.scanType === record.scanType &&
          h.companyId === record.companyId &&
          h.storeId === record.storeId &&
          h.scannedAtIso.slice(0, 10) === record.scannedAtIso.slice(0, 10)
      )

      if (duplicate) {
        return handleDuplicate(record, duplicate)
      }

      await scanRepository.save(record)
      setScannedCount((c) => c + 1)
      setStatusText(`Saved: ${barcode}`)
      resumeScanning()
    } catch {
      setStatusText('Error saving scan')
      resumeScanning()
    }
  }, [scanType, profile, company, store])

  const handleIdentification = async (record: ScanRecord, foundCompanyIds: string[]) => {
    const allCompanies = defaultCompanies
    const displayCompanies = allCompanies.filter((c) => foundCompanyIds.includes(c.id))
    const options = (displayCompanies.length > 0 ? displayCompanies : allCompanies).map((c) => c.name)

    await new Promise<void>((resolve) => {
      Alert.alert(
        'Identify Parcel Owner',
        `Barcode ${record.barcode} has history with multiple companies.\nWhich one is this parcel?`,
        options.map((name, index) => ({
          text: name,
          onPress: async () => {
            const selected = (displayCompanies.length > 0 ? displayCompanies : allCompanies)[index]
            await scanRepository.save({ ...record, companyId: selected.id })
            setScannedCount((c) => c + 1)
            setStatusText(`Saved: ${record.barcode} (${selected.shortName})`)
            resolve()
            resumeScanning()
          },
        })).concat([{ text: 'Cancel', onPress: async () => { resolve(); resumeScanning() } }]),
      )
    })
  }

  const handleCrossCompany = async (record: ScanRecord, otherCompanyIds: string[], history: ScanRecord[]) => {
    await new Promise<void>((resolve) => {
      Alert.alert(
        'Duplicate Across Companies',
        `Barcode ${record.barcode} is already used by: ${otherCompanyIds.join(', ')}.\n\nDo you want to accept this scan, delete it (skip), or cancel?`,
        [
          {
            text: 'Accept',
            onPress: async () => {
              const duplicate = history.find(
                (h) =>
                  h.scanType === record.scanType &&
                  h.companyId === record.companyId &&
                  h.storeId === record.storeId &&
                  h.scannedAtIso.slice(0, 10) === record.scannedAtIso.slice(0, 10)
              )
              if (duplicate) {
                handleDuplicate(record, duplicate)
              } else {
                await scanRepository.save(record)
                setScannedCount((c) => c + 1)
                setStatusText(`Saved: ${record.barcode}`)
              }
              resolve()
              resumeScanning()
            },
          },
          { text: 'Delete', onPress: () => { resolve(); resumeScanning() } },
          { text: 'Cancel', onPress: () => { resolve(); resumeScanning() } },
        ],
      )
    })
  }

  const handleDuplicate = async (newRecord: ScanRecord, existing: ScanRecord) => {
    await new Promise<void>((resolve) => {
      Alert.alert(
        'Duplicate Barcode',
        `Already scanned today for this context.\n\nBarcode: ${newRecord.barcode}\nTime: ${existing.scannedAtIso.slice(0, 19).replace('T', ' ')}\n\nSave again anyway?`,
        [
          {
            text: 'Save Anyway',
            onPress: async () => {
              await scanRepository.save({ ...newRecord, duplicateOfScanId: existing.id })
              setScannedCount((c) => c + 1)
              setStatusText(`Saved: ${newRecord.barcode} (duplicate)`)
              resolve()
              resumeScanning()
            },
          },
          { text: 'Skip', onPress: () => { resolve(); resumeScanning() } },
        ],
      )
    })
  }

  const resumeScanning = () => {
    setTimeout(() => {
      scanningRef.current = true
      setIsScanning(true)
      setDetectedBarcode(null)
      setStatusText('Point camera at a barcode')
    }, 1000)
  }

  const handleManualSubmit = async () => {
    const val = manualValue.trim()
    setShowManualEntry(false)
    setManualValue('')
    if (!val) {
      setStatusText('Barcode cannot be empty')
      resumeScanning()
      return
    }
    await triggerScan(val, ScanSource.Manual, null)
  }

  const toggleTorch = () => setTorchOn((prev) => !prev)

  if (hasPermission === null) {
    return (
      <View style={styles.container}>
        <Text style={styles.statusText}>Requesting camera permission...</Text>
      </View>
    )
  }

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Text style={styles.statusText}>Camera permission is required for scanning</Text>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.cameraContainer}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torchOn}
          barcodeScannerSettings={{ barcodeTypes: ['code128', 'ean13', 'code39'] }}
          onBarcodeScanned={isScanning ? onBarcodeScanned : undefined}
        />
        {detectedBarcode && (
          <View style={styles.viewfinder}>
            <View style={[styles.viewfinderBorder, { borderColor: '#4CAF50', borderWidth: 4 }]} />
          </View>
        )}
        {!detectedBarcode && (
          <View style={styles.viewfinder}>
            <View style={[styles.viewfinderBorder, { borderColor: '#fff', borderWidth: 2 }]} />
          </View>
        )}
        <TouchableOpacity
          style={[
            styles.scanButton,
            { backgroundColor: detectedBarcode ? '#4CAF50' : '#9ca3af' },
          ]}
          disabled={!detectedBarcode}
          onPress={() => {
            if (detectedBarcode) triggerScan(detectedBarcode, ScanSource.Camera, null)
          }}
        >
          <Text style={styles.scanButtonText}>SCAN</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.infoBar}>
        <Text style={styles.statusText}>{statusText}</Text>
        <TouchableOpacity style={styles.torchBtn} onPress={toggleTorch}>
          <Text style={styles.torchBtnText}>{torchOn ? 'Flash Off' : 'Torch'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.controls}>
        <Text style={styles.contextLabel}>
          {scanTypeLabels[scanType]}
          {company ? ` | ${company.name}` : ''}
          {store ? ` | ${store.name}` : ''}
        </Text>
        {scannedCount > 0 && (
          <Text style={styles.countText}>{scannedCount} scanned this session</Text>
        )}
        <TouchableOpacity
          style={styles.manualBtn}
          onPress={() => {
            if (scanningRef.current) {
              scanningRef.current = false
              setIsScanning(false)
              setShowManualEntry(true)
            }
          }}
        >
          <Text style={styles.manualBtnText}>Enter Barcode Manually</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.doneBtn} onPress={onDone}>
          <Text style={styles.doneBtnText}>Done Scanning</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>Change Mode</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={showManualEntry} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Manual Barcode Entry</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter barcode number"
              value={manualValue}
              onChangeText={setManualValue}
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalBtnPrimary} onPress={handleManualSubmit}>
                <Text style={styles.modalBtnText}>Save</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBtnSecondary}
                onPress={() => { setShowManualEntry(false); setManualValue(''); resumeScanning() }}
              >
                <Text style={styles.modalBtnTextSecondary}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  cameraContainer: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  viewfinder: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewfinderBorder: {
    width: '85%',
    height: '20%',
    borderRadius: 8,
  },
  scanButton: {
    width: 160,
    height: 70,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  scanButtonText: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  infoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A2E',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  statusText: { flex: 1, color: '#fff', fontSize: 15 },
  torchBtn: { backgroundColor: '#333355', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 4 },
  torchBtnText: { color: '#fff', fontSize: 13 },
  controls: { backgroundColor: '#fff', padding: 16 },
  contextLabel: { fontSize: 14, color: '#6b7280', marginBottom: 4 },
  countText: { fontSize: 13, color: '#2563eb', marginBottom: 8, fontWeight: '600' },
  manualBtn: {
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginBottom: 8,
  },
  manualBtnText: { color: '#111827', fontSize: 15 },
  doneBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginBottom: 4,
  },
  doneBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  backBtn: { alignItems: 'center', padding: 10 },
  backBtnText: { color: '#6b7280', fontSize: 14 },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    width: '85%',
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  modalActions: { gap: 8 },
  modalBtnPrimary: { backgroundColor: '#2563eb', borderRadius: 8, padding: 14, alignItems: 'center' },
  modalBtnSecondary: { borderRadius: 8, padding: 14, alignItems: 'center' },
  modalBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  modalBtnTextSecondary: { color: '#6b7280', fontSize: 16 },
})

import { useState, useEffect, useCallback } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert,
} from 'react-native'
import { scanRepository } from '../db/scanRepository'
import type { ScanRecord } from '../models/ScanRecord'
import { scanTypeLabels, scanTypeFromStorageValue, ScanType } from '../models/ScanRecord'
import { Role } from '../models/Profile'
import type { Profile } from '../models/Profile'
import { writeAndShareCsv } from '../lib/ExportHelper'

interface Props {
  profile: Profile
  onBack: () => void
}

export function ScanHistoryScreen({ profile, onBack }: Props) {
  const [allScans, setAllScans] = useState<ScanRecord[]>([])
  const [filteredScans, setFilteredScans] = useState<ScanRecord[]>([])
  const [filterScanType, setFilterScanType] = useState<string | null>(null)
  const [filterCompanyId, setFilterCompanyId] = useState<string | null>(null)
  const [filterStoreId, setFilterStoreId] = useState<string | null>(null)
  const [isSelectionMode, setIsSelectionMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)

  const isAdmin = profile.role === Role.Admin

  const loadScans = useCallback(async () => {
    const today = new Date().toISOString().slice(0, 10)
    const scans = await scanRepository.getScansForDate(today)
    setAllScans(scans)
    setLoading(false)
  }, [])

  useEffect(() => {
    loadScans()
  }, [loadScans])

  useEffect(() => {
    let filtered = allScans
    if (filterScanType) filtered = filtered.filter((s) => s.scanType === filterScanType)
    if (filterCompanyId) filtered = filtered.filter((s) => s.companyId === filterCompanyId)
    if (filterStoreId) filtered = filtered.filter((s) => s.storeId === filterStoreId)
    setFilteredScans(filtered)
  }, [allScans, filterScanType, filterCompanyId, filterStoreId])

  const applyFilters = () => {
    let filtered = allScans
    if (filterScanType) filtered = filtered.filter((s) => s.scanType === filterScanType)
    if (filterCompanyId) filtered = filtered.filter((s) => s.companyId === filterCompanyId)
    if (filterStoreId) filtered = filtered.filter((s) => s.storeId === filterStoreId)
    setFilteredScans(filtered)
  }

  const enterSelectionMode = () => {
    setIsSelectionMode(true)
    setSelectedIds(new Set())
  }

  const exitSelectionMode = () => {
    setIsSelectionMode(false)
    setSelectedIds(new Set())
  }

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const confirmDeleteSelected = () => {
    if (selectedIds.size === 0) return
    Alert.alert(
      'Delete Scans',
      `Delete ${selectedIds.size} selected scans?\n\nThis cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await scanRepository.deleteScans([...selectedIds])
            exitSelectionMode()
            loadScans()
          },
        },
      ],
    )
  }

  const confirmDelete = (scan: ScanRecord) => {
    Alert.alert('Delete Scan', `Delete barcode ${scan.barcode}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await scanRepository.deleteScan(scan.id)
          loadScans()
        },
      },
    ])
  }

  const showDetail = (scan: ScanRecord) => {
    const typeLabel = scanTypeLabels[scan.scanType] ?? scan.scanType
    const sourceLabel = scan.source === 'camera' ? 'Camera' : 'Manual entry'
    const time = scan.scannedAtIso.slice(0, 19).replace('T', ' ')
    const detail = [
      `Barcode: ${scan.barcode}`,
      `Format: ${scan.barcodeFormat ?? 'N/A'}`,
      `Type: ${typeLabel}`,
      `Time: ${time}`,
      `Source: ${sourceLabel}`,
      `Profile: ${scan.profileId}`,
      scan.companyId ? `Company: ${scan.companyId}` : null,
      scan.storeId ? `Store: ${scan.storeId}` : null,
      scan.duplicateOfScanId ? `Duplicate of: ${scan.duplicateOfScanId}` : null,
      `Sync Status: ${scan.syncStatus}`,
    ]
      .filter(Boolean)
      .join('\n')

    const buttons: any[] = [{ text: 'OK' }]
    if (isAdmin) {
      buttons.push({
        text: 'Delete',
        style: 'destructive' as const,
        onPress: () => confirmDelete(scan),
      })
    }
    Alert.alert('Scan Detail', detail, buttons)
  }

  const handleExport = async () => {
    if (filteredScans.length === 0) {
      Alert.alert('No scans to export')
      return
    }
    try {
      await writeAndShareCsv(filteredScans)
    } catch {
      Alert.alert('Export failed')
    }
  }

  const uniqueScanTypes = [...new Set(allScans.map((s) => s.scanType))]
  const uniqueCompanyIds = [...new Set(allScans.map((s) => s.companyId).filter(Boolean) as string[])]
  const uniqueStoreIds = [...new Set(allScans.map((s) => s.storeId).filter(Boolean) as string[])]

  const FilterChip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
    <TouchableOpacity
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  )

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading scans...</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Today's Scans</Text>
          <Text style={styles.date}>
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
          </Text>
        </View>
        {isAdmin && !isSelectionMode && allScans.length > 0 && (
          <TouchableOpacity style={styles.headerBtn} onPress={enterSelectionMode}>
            <Text style={styles.headerBtnText}>Select</Text>
          </TouchableOpacity>
        )}
        {isAdmin && isSelectionMode && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity
              style={[styles.headerBtn, { backgroundColor: '#D92D20' }]}
              onPress={confirmDeleteSelected}
            >
              <Text style={styles.headerBtnText}>Delete ({selectedIds.size})</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerBtn} onPress={exitSelectionMode}>
              <Text style={styles.headerBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {!isSelectionMode && (
        <View style={styles.filterBar}>
          <FilterChip
            label="All"
            active={!filterScanType && !filterCompanyId && !filterStoreId}
            onPress={() => { setFilterScanType(null); setFilterCompanyId(null); setFilterStoreId(null) }}
          />
          {uniqueScanTypes.length > 1 && (
            <FilterChip
              label="Type"
              active={!!filterScanType}
              onPress={() => {
                const options = ['All', ...uniqueScanTypes.map((st) => scanTypeLabels[st as ScanType] ?? st)]
                Alert.alert('Filter by Scan Type', '', options.map((opt, i) => ({
                  text: opt,
                  onPress: () => {
                    if (i === 0) setFilterScanType(null)
                    else setFilterScanType(uniqueScanTypes[i - 1])
                  },
                })))
              }}
            />
          )}
          {uniqueCompanyIds.length > 1 && (
            <FilterChip
              label="Company"
              active={!!filterCompanyId}
              onPress={() => {
                const options = ['All', ...uniqueCompanyIds]
                Alert.alert('Filter by Company', '', options.map((opt, i) => ({
                  text: opt,
                  onPress: () => setFilterCompanyId(i === 0 ? null : uniqueCompanyIds[i - 1]),
                })))
              }}
            />
          )}
          {uniqueStoreIds.length > 1 && (
            <FilterChip
              label="Store"
              active={!!filterStoreId}
              onPress={() => {
                const options = ['All', ...uniqueStoreIds]
                Alert.alert('Filter by Store', '', options.map((opt, i) => ({
                  text: opt,
                  onPress: () => setFilterStoreId(i === 0 ? null : uniqueStoreIds[i - 1]),
                })))
              }}
            />
          )}
        </View>
      )}

      <ScrollView style={styles.list}>
        {filteredScans.length === 0 ? (
          <Text style={styles.emptyText}>No scans recorded today.{'\n\n'}Start scanning to see results here.</Text>
        ) : (
          filteredScans.map((scan) => (
            <TouchableOpacity
              key={scan.id}
              style={styles.card}
              onPress={() => {
                if (isSelectionMode) toggleSelected(scan.id)
                else showDetail(scan)
              }}
            >
              {isSelectionMode && (
                <View style={[styles.checkbox, selectedIds.has(scan.id) && styles.checkboxChecked]}>
                  {selectedIds.has(scan.id) && <Text style={styles.checkmark}>✓</Text>}
                </View>
              )}
              <View style={styles.cardContent}>
                <View style={styles.cardTop}>
                  <Text style={styles.barcodeText}>{scan.barcode}</Text>
                  <View style={styles.typeBadge}>
                    <Text style={styles.typeBadgeText}>
                      {scanTypeLabels[scan.scanType] ?? scan.scanType}
                    </Text>
                  </View>
                </View>
                <Text style={styles.timeText}>
                  {scan.scannedAtIso.slice(0, 19).replace('T', ' ')}
                </Text>
                {scan.duplicateOfScanId && (
                  <Text style={styles.duplicateLabel}>DUPLICATE</Text>
                )}
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {!isSelectionMode && filteredScans.length > 0 && (
        <TouchableOpacity style={styles.exportBtn} onPress={handleExport}>
          <Text style={styles.exportBtnText}>Export CSV ({filteredScans.length})</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.backBtn} onPress={onBack}>
        <Text style={styles.backBtnText}>Back</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', paddingTop: 50 },
  loadingText: { textAlign: 'center', color: '#9ca3af', marginTop: 60, fontSize: 16 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  title: { fontSize: 24, fontWeight: 'bold', color: '#111827' },
  date: { fontSize: 14, color: '#6b7280', marginTop: 2 },
  headerBtn: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  headerBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#E4E7EC',
  },
  chipActive: { backgroundColor: '#2563eb' },
  chipText: { fontSize: 13, color: '#6b7280', fontWeight: 'bold' },
  chipTextActive: { color: '#fff' },
  list: { flex: 1, paddingHorizontal: 20 },
  emptyText: {
    textAlign: 'center',
    color: '#9ca3af',
    marginTop: 48,
    fontSize: 15,
    lineHeight: 22,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 14,
    marginBottom: 8,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#d1d5db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  checkboxChecked: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  checkmark: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  cardContent: { flex: 1 },
  cardTop: { flexDirection: 'row', alignItems: 'center' },
  barcodeText: { fontSize: 16, fontWeight: '600', color: '#111827', flex: 1 },
  typeBadge: {
    backgroundColor: '#2563eb',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  typeBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  timeText: { fontSize: 12, color: '#9ca3af', marginTop: 3 },
  duplicateLabel: { fontSize: 10, color: '#D92D20', fontWeight: 'bold', marginTop: 2 },
  exportBtn: {
    backgroundColor: '#059669',
    marginHorizontal: 20,
    marginBottom: 8,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  exportBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  backBtn: { alignItems: 'center', padding: 14, marginBottom: 20 },
  backBtnText: { color: '#6b7280', fontSize: 15 },
})

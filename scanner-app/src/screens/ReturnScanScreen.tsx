import { useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native'
import { CameraView } from 'expo-camera'
import { supabase } from '../lib/supabase'

const REASONS = ['Not Picked Up', 'Refused', 'Damaged', 'Wrong Address', 'Other']

export function ReturnScanScreen({ navigation }: any) {
  const [scanned, setScanned] = useState(false)
  const [dailyCount, setDailyCount] = useState(0)
  const [lastBarcode, setLastBarcode] = useState('')
  const [showReason, setShowReason] = useState(false)
  const [lastParcelId, setLastParcelId] = useState<string | null>(null)

  const handleScan = async ({ data }: { data: string }) => {
    if (scanned) return
    setScanned(true)
    setLastBarcode(data)

    const { data: parcels } = await supabase
      .from('parcels')
      .select('id, companies(name, color)')
      .eq('original_barcode', data)
      .in('status', ['not_picked_up', 'refused_by_client', 'cancelled_by_system'])

    if (!parcels || parcels.length === 0) {
      Alert.alert('Not Found', `Barcode ${data} not found or not in returnable status.`)
    } else if (parcels.length === 1) {
      setLastParcelId(parcels[0].id)
      setShowReason(true)
    } else {
      const companyNames = parcels.map((p) => (p.companies as any)?.name).join(', ')
      Alert.alert('Multiple Matches', `Found in: ${companyNames}`, [{ text: 'OK' }])
    }
    setTimeout(() => setScanned(false), 1500)
  }

  const selectReason = async (reason: string) => {
    if (!lastParcelId) return
    await supabase.from('parcels').update({ status: 'returned_to_depot', return_reason: reason }).eq('id', lastParcelId)
    setDailyCount((c) => c + 1)
    setShowReason(false)
    setLastParcelId(null)
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Return Scan</Text>
        <Text style={styles.countText}>Today: {dailyCount}</Text>
      </View>
      <CameraView style={styles.camera} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr', 'pdf417', 'code128', 'ean13', 'ean8'] }}
        onBarcodeScanned={scanned ? undefined : handleScan} />
      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.backBtnText}>Done</Text>
      </TouchableOpacity>
      {showReason && (
        <View style={styles.reasonOverlay}>
          <Text style={styles.reasonTitle}>Return reason for {lastBarcode}</Text>
          {REASONS.map((r) => (
            <TouchableOpacity key={r} style={styles.reasonBtn} onPress={() => selectReason(r)}>
              <Text style={styles.reasonBtnText}>{r}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, paddingTop: 50, backgroundColor: '#1f2937' },
  headerText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  countText: { color: '#34d399', fontSize: 18, fontWeight: 'bold' },
  camera: { flex: 1 },
  backBtn: { backgroundColor: '#2563eb', margin: 16, padding: 16, borderRadius: 8, alignItems: 'center' },
  backBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  reasonOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#1f2937', padding: 20, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  reasonTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
  reasonBtn: { backgroundColor: '#374151', padding: 14, borderRadius: 8, marginVertical: 4 },
  reasonBtnText: { color: '#fff', fontSize: 16, textAlign: 'center' },
})

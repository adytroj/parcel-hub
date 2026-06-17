import { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, FlatList, TextInput, Alert } from 'react-native'
import { CameraView } from 'expo-camera'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'

interface DropPoint { id: string; name: string }

export function ReconcileScreen({ navigation }: any) {
  const { employee } = useAuth()
  const [dropPoints, setDropPoints] = useState<DropPoint[]>([])
  const [selectedDp, setSelectedDp] = useState<DropPoint | null>(null)
  const [parcels, setParcels] = useState<any[]>([])
  const [remainingBarcodes, setRemainingBarcodes] = useState<Set<string>>(new Set())
  const [step, setStep] = useState<'select' | 'scan' | 'cash'>('select')
  const [scanned, setScanned] = useState(false)
  const [collected, setCollected] = useState('')
  const [shortageReason, setShortageReason] = useState('')

  useEffect(() => {
    supabase.from('drop_points').select('id, name').eq('is_active', true).order('name').then(({ data }) => data && setDropPoints(data))
  }, [])

  const selectDp = async (dp: DropPoint) => {
    setSelectedDp(dp)
    const { data } = await supabase
      .from('parcels')
      .select('id, original_barcode, client_name, price, companies(name)')
      .eq('assigned_drop_point_id', dp.id)
      .in('status', ['delivered_to_drop_point', 'awaiting_pickup'])
      .order('original_barcode')
    if (data) setParcels(data)
    setStep('scan')
  }

  const soldCount = parcels.length - remainingBarcodes.size
  const totalValue = parcels.reduce((s, p) => s + (p.price || 0), 0)
  const soldValue = parcels.filter((p) => !remainingBarcodes.has(p.original_barcode)).reduce((s, p) => s + (p.price || 0), 0)
  const commission = soldCount * 1

  const handleScan = async ({ data }: { data: string }) => {
    if (scanned) return
    setScanned(true)
    const parcel = parcels.find((p) => p.original_barcode === data)
    if (!parcel) {
      Alert.alert('Not Found', 'This parcel does not belong here.')
    } else {
      setRemainingBarcodes((prev) => new Set(prev).add(data))
    }
    setTimeout(() => setScanned(false), 1000)
  }

  const confirmReconciliation = async () => {
    if (!selectedDp || !employee) return
    const collectedAmount = parseFloat(collected) || 0
    const shortage = soldValue - collectedAmount

    const soldParcels = parcels.filter((p) => !remainingBarcodes.has(p.original_barcode))
    const soldIds = soldParcels.map((p) => p.id)
    if (soldIds.length > 0) {
      await supabase.from('parcels').update({ status: 'picked_up' }).in('id', soldIds)
    }

    await supabase.from('transactions').insert({
      drop_point_id: selectedDp.id,
      transaction_date: new Date().toISOString().split('T')[0],
      expected_amount: soldValue,
      collected_amount: collectedAmount,
      shortage,
      commission_earned: commission,
      parcels_sold: soldCount,
      parcels_remaining: remainingBarcodes.size,
      collected_by: employee.id,
      notes: shortage > 0 ? `Shortage reason: ${shortageReason}` : null,
    })

    Alert.alert('Reconciled', `Sold: ${soldCount} parcels\nCollected: ${collectedAmount.toFixed(3)} DT\nCommission: ${commission.toFixed(3)} DT`, [
      { text: 'OK', onPress: () => navigation.goBack() },
    ])
  }

  if (step === 'select') {
    return (
      <View style={styles.container}>
        <Text style={styles.heading}>Select Drop Point</Text>
        <FlatList data={dropPoints} keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.dpItem} onPress={() => selectDp(item)}>
              <Text style={styles.dpItemText}>{item.name}</Text>
            </TouchableOpacity>
          )} />
      </View>
    )
  }

  if (step === 'scan') {
    return (
      <View style={styles.container}>
        <View style={styles.summary}>
          <Text style={styles.summaryText}>{selectedDp?.name}</Text>
          <Text style={styles.summaryText}>{parcels.length} parcels — {totalValue.toFixed(3)} DT</Text>
          <Text style={styles.summaryText}>Sold: {soldCount} ({soldValue.toFixed(3)} DT)</Text>
          <Text style={styles.summaryText}>Remaining: {remainingBarcodes.size}</Text>
          <Text style={styles.summaryText}>Commission: {commission.toFixed(3)} DT</Text>
        </View>
        <CameraView style={styles.camera} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr', 'pdf417', 'code128', 'ean13', 'ean8'] }}
          onBarcodeScanned={scanned ? undefined : handleScan} />
        <View style={styles.footer}>
          <TouchableOpacity style={styles.cashBtn} onPress={() => setStep('cash')}>
            <Text style={styles.cashBtnText}>Collect Cash</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Cash Collection</Text>
      <View style={styles.cashSummary}>
        <Text style={styles.cashLabel}>Expected: {soldValue.toFixed(3)} DT</Text>
        <Text style={styles.cashLabel}>Commission: {commission.toFixed(3)} DT</Text>
      </View>
      <TextInput style={styles.cashInput} placeholder="Amount collected" value={collected} onChangeText={setCollected} keyboardType="decimal-pad" />
      {parseFloat(collected || '0') < soldValue && (
        <TextInput style={styles.cashInput} placeholder="Shortage reason" value={shortageReason} onChangeText={setShortageReason} />
      )}
      <TouchableOpacity style={styles.confirmBtn} onPress={confirmReconciliation}>
        <Text style={styles.confirmBtnText}>Confirm Reconciliation</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  heading: { fontSize: 22, fontWeight: 'bold', color: '#fff', padding: 20, paddingTop: 50, textAlign: 'center' },
  dpItem: { backgroundColor: '#1f2937', marginHorizontal: 16, marginVertical: 4, padding: 16, borderRadius: 8 },
  dpItemText: { color: '#fff', fontSize: 16 },
  summary: { padding: 16, backgroundColor: '#1f2937' },
  summaryText: { color: '#fff', fontSize: 14, marginVertical: 1 },
  camera: { flex: 1 },
  footer: { padding: 16, backgroundColor: '#1f2937' },
  cashBtn: { backgroundColor: '#10b981', padding: 16, borderRadius: 8, alignItems: 'center' },
  cashBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  cashSummary: { padding: 20 },
  cashLabel: { color: '#fff', fontSize: 16, marginBottom: 4 },
  cashInput: { backgroundColor: '#1f2937', color: '#fff', margin: 20, marginTop: 8, padding: 14, borderRadius: 8, fontSize: 16 },
  confirmBtn: { backgroundColor: '#2563eb', margin: 20, padding: 16, borderRadius: 8, alignItems: 'center' },
  confirmBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
})

import { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, FlatList, TextInput, Alert } from 'react-native'
import { CameraView } from 'expo-camera'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'

interface Company { id: string; name: string; color: string }
interface DropPoint { id: string; name: string }

export function ScanToBucketScreen({ navigation }: any) {
  const { employee } = useAuth()
  const [step, setStep] = useState<'company' | 'droppoint' | 'scan'>('company')
  const [companies, setCompanies] = useState<Company[]>([])
  const [dropPoints, setDropPoints] = useState<DropPoint[]>([])
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null)
  const [selectedDp, setSelectedDp] = useState<DropPoint | null>(null)
  const [bucketId, setBucketId] = useState<string | null>(null)
  const [scanCount, setScanCount] = useState(0)
  const [scanned, setScanned] = useState(false)
  const [dpSearch, setDpSearch] = useState('')
  const [showManual, setShowManual] = useState(false)
  const [manualBarcode, setManualBarcode] = useState('')

  useEffect(() => {
    supabase.from('companies').select('id, name, color').eq('is_active', true).order('name').then(({ data }) => data && setCompanies(data))
    supabase.from('drop_points').select('id, name').eq('is_active', true).order('name').then(({ data }) => data && setDropPoints(data))
  }, [])

  const selectCompany = (c: Company) => {
    setSelectedCompany(c)
    setStep('droppoint')
  }

  const selectDropPoint = async (dp: DropPoint) => {
    setSelectedDp(dp)
    const today = new Date().toISOString().split('T')[0]
    const { data: existing } = await supabase
      .from('buckets')
      .select('id')
      .eq('drop_point_id', dp.id)
      .eq('manifest_date', today)
      .eq('is_return_bucket', false)
      .maybeSingle()
    if (existing) {
      setBucketId(existing.id)
    } else {
      const { data: newBucket } = await supabase
        .from('buckets')
        .insert({ drop_point_id: dp.id, manifest_date: today, label: `${dp.name} - ${today}` })
        .select()
        .single()
      if (newBucket) setBucketId(newBucket.id)
    }
    setStep('scan')
  }

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned || !selectedCompany || !bucketId) return
    setScanned(true)

    const { data: parcels } = await supabase
      .from('parcels')
      .select('id, status')
      .eq('company_id', selectedCompany.id)
      .eq('original_barcode', data)
      .in('status', ['awaiting_call', 'confirmed', 'loaded_to_bucket'])

    if (!parcels || parcels.length === 0) {
      const { data: other } = await supabase
        .from('parcels')
        .select('companies(name, color)')
        .eq('original_barcode', data)
        .neq('company_id', selectedCompany.id)
        .limit(1)
      if (other && other.length > 0) {
        Alert.alert('Duplicate Barcode', `Barcode ${data} exists in another company's manifest.`, [{ text: 'OK' }])
      } else {
        Alert.alert('Not Found', `Barcode ${data} not found in any active manifest.`, [
          { text: 'Manual Entry', onPress: () => { setShowManual(true); setManualBarcode(data) } },
          { text: 'Retry', onPress: () => {} },
        ])
      }
    } else {
      const parcel = parcels[0]
      if (parcel.status === 'loaded_to_bucket') {
        Alert.alert('Already Scanned', `Parcel ${data} already loaded to a bucket.`)
      } else if (parcel.status === 'awaiting_call') {
        Alert.alert('Not Yet Called', 'This parcel has not been called. Scan anyway?', [
          { text: 'No', style: 'cancel' },
          { text: 'Yes', onPress: async () => {
            await supabase.from('parcels').update({ status: 'loaded_to_bucket', bucket_id: bucketId }).eq('id', parcel.id)
            setScanCount((c) => c + 1)
          }},
        ])
      } else {
        await supabase.from('parcels').update({ status: 'loaded_to_bucket', bucket_id: bucketId }).eq('id', parcel.id)
        setScanCount((c) => c + 1)
      }
    }
    setTimeout(() => setScanned(false), 1500)
  }

  const manualSubmit = async () => {
    if (!manualBarcode || !selectedCompany || !bucketId) return
    const { data: parcels } = await supabase
      .from('parcels')
      .select('id')
      .eq('company_id', selectedCompany.id)
      .eq('original_barcode', manualBarcode)
    if (parcels && parcels.length > 0) {
      await supabase.from('parcels').update({ status: 'loaded_to_bucket', bucket_id: bucketId }).eq('id', parcels[0].id)
      setScanCount((c) => c + 1)
    }
    setShowManual(false)
    setManualBarcode('')
  }

  const finishSorting = () => {
    Alert.alert('Sorting Complete', `${scanCount} parcels loaded to ${selectedDp?.name}`, [
      { text: 'OK', onPress: () => navigation.goBack() },
    ])
  }

  if (step === 'company') {
    return (
      <View style={styles.container}>
        <Text style={styles.heading}>Select Company</Text>
        <View style={styles.companyGrid}>
          {companies.map((c) => (
            <TouchableOpacity key={c.id} style={[styles.companyBtn, { backgroundColor: c.color }]}
              onPress={() => selectCompany(c)}>
              <Text style={styles.companyBtnText}>{c.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    )
  }

  if (step === 'droppoint') {
    const filtered = dropPoints.filter((dp) => dp.name.toLowerCase().includes(dpSearch.toLowerCase()))
    return (
      <View style={styles.container}>
        <Text style={styles.heading}>Select Drop Point</Text>
        <TextInput style={styles.searchInput} placeholder="Search..." value={dpSearch} onChangeText={setDpSearch} />
        <FlatList data={filtered} keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.dpItem} onPress={() => selectDropPoint(item)}>
              <Text style={styles.dpItemText}>{item.name}</Text>
            </TouchableOpacity>
          )} />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.scanHeader}>
        <Text style={styles.scanCompany}>{selectedCompany?.name}</Text>
        <Text style={styles.scanDp}>{selectedDp?.name}</Text>
        <Text style={styles.scanCount}>{scanCount} scanned</Text>
      </View>
      <CameraView style={styles.camera} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr', 'pdf417', 'code128', 'ean13', 'ean8'] }}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned} />
      <View style={styles.scanFooter}>
        <TouchableOpacity style={styles.manualBtn} onPress={() => setShowManual(!showManual)}>
          <Text style={styles.manualBtnText}>Manual Entry</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.finishBtn} onPress={finishSorting}>
          <Text style={styles.finishBtnText}>Finish Sorting ({scanCount})</Text>
        </TouchableOpacity>
      </View>
      {showManual && (
        <View style={styles.manualContainer}>
          <TextInput style={styles.manualInput} placeholder="Enter barcode" value={manualBarcode} onChangeText={setManualBarcode} />
          <TouchableOpacity style={styles.manualSubmit} onPress={manualSubmit}><Text style={{ color: '#fff' }}>Submit</Text></TouchableOpacity>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  heading: { fontSize: 22, fontWeight: 'bold', color: '#fff', padding: 20, paddingTop: 50, textAlign: 'center' },
  companyGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 10, gap: 10, justifyContent: 'center' },
  companyBtn: { width: '45%', borderRadius: 12, padding: 24, alignItems: 'center', justifyContent: 'center', minHeight: 100 },
  companyBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  searchInput: { backgroundColor: '#1f2937', color: '#fff', margin: 16, padding: 12, borderRadius: 8, fontSize: 16 },
  dpItem: { backgroundColor: '#1f2937', marginHorizontal: 16, marginVertical: 4, padding: 16, borderRadius: 8 },
  dpItemText: { color: '#fff', fontSize: 16 },
  scanHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, backgroundColor: '#1f2937' },
  scanCompany: { color: '#60a5fa', fontWeight: 'bold' },
  scanDp: { color: '#fff' },
  scanCount: { color: '#34d399', fontWeight: 'bold' },
  camera: { flex: 1 },
  scanFooter: { flexDirection: 'row', padding: 12, backgroundColor: '#1f2937', gap: 8 },
  manualBtn: { flex: 1, backgroundColor: '#374151', padding: 12, borderRadius: 8, alignItems: 'center' },
  manualBtnText: { color: '#fff' },
  finishBtn: { flex: 1, backgroundColor: '#2563eb', padding: 12, borderRadius: 8, alignItems: 'center' },
  finishBtnText: { color: '#fff', fontWeight: 'bold' },
  manualContainer: { flexDirection: 'row', padding: 12, backgroundColor: '#1f2937', gap: 8 },
  manualInput: { flex: 1, backgroundColor: '#374151', color: '#fff', padding: 12, borderRadius: 8 },
  manualSubmit: { backgroundColor: '#2563eb', padding: 12, borderRadius: 8, justifyContent: 'center' },
})

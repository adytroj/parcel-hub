import { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, FlatList, Alert } from 'react-native'
import { supabase } from '../lib/supabase'

interface DropPoint { id: string; name: string }

export function DeliveryCheckinScreen({ navigation }: any) {
  const [dropPoints, setDropPoints] = useState<DropPoint[]>([])
  const [selectedDp, setSelectedDp] = useState<DropPoint | null>(null)
  const [buckets, setBuckets] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    supabase.from('drop_points').select('id, name').eq('is_active', true).order('name').then(({ data }) => data && setDropPoints(data))
  }, [])

  const selectDp = async (dp: DropPoint) => {
    setSelectedDp(dp)
    setLoading(true)
    const { data } = await supabase
      .from('buckets')
      .select('id, label, manifest_date, created_at')
      .eq('drop_point_id', dp.id)
      .eq('is_return_bucket', false)
      .order('created_at', { ascending: false })
    setBuckets(data || [])
    setLoading(false)
  }

  const markDelivered = async (bucketId: string) => {
    const deadline = new Date(Date.now() + 72 * 3600000).toISOString()
    const { data: bucketParcels } = await supabase
      .from('parcels')
      .select('id')
      .eq('bucket_id', bucketId)
      .in('status', ['loaded_to_bucket'])
    if (bucketParcels && bucketParcels.length > 0) {
      await supabase
        .from('parcels')
        .update({ status: 'delivered_to_drop_point', holding_deadline: deadline })
        .in('id', bucketParcels.map((p) => p.id))
    }
    Alert.alert('Delivered', `${bucketParcels?.length || 0} parcels marked delivered.\nDeadline: ${new Date(deadline).toLocaleString()}`, [
      { text: 'OK', onPress: () => selectDp(selectedDp!) },
    ])
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Delivery Check-in</Text>
      {!selectedDp ? (
        <FlatList data={dropPoints} keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.dpItem} onPress={() => selectDp(item)}>
              <Text style={styles.dpItemText}>{item.name}</Text>
            </TouchableOpacity>
          )} />
      ) : (
        <View style={{ flex: 1 }}>
          <TouchableOpacity onPress={() => setSelectedDp(null)} style={styles.backLink}>
            <Text style={styles.backLinkText}>&larr; Change Drop Point</Text>
          </TouchableOpacity>
          <Text style={styles.dpTitle}>{selectedDp.name}</Text>
          {loading ? (
            <Text style={styles.loadingText}>Loading...</Text>
          ) : (
            <FlatList data={buckets} keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <View style={styles.bucketCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bucketLabel}>{item.label || `Bucket ${new Date(item.created_at).toLocaleDateString()}`}</Text>
                    <Text style={styles.bucketDate}>{new Date(item.created_at).toLocaleString()}</Text>
                  </View>
                  <TouchableOpacity style={styles.deliverBtn} onPress={() => markDelivered(item.id)}>
                    <Text style={styles.deliverBtnText}>Mark Delivered</Text>
                  </TouchableOpacity>
                </View>
              )}
              ListEmptyComponent={<Text style={styles.emptyText}>No undelivered buckets</Text>}
            />
          )}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', paddingTop: 50 },
  heading: { fontSize: 22, fontWeight: 'bold', color: '#fff', padding: 20, textAlign: 'center' },
  dpItem: { backgroundColor: '#1f2937', marginHorizontal: 16, marginVertical: 4, padding: 16, borderRadius: 8 },
  dpItemText: { color: '#fff', fontSize: 16 },
  backLink: { paddingHorizontal: 20, paddingVertical: 8 },
  backLinkText: { color: '#60a5fa', fontSize: 14 },
  dpTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff', paddingHorizontal: 20, marginBottom: 12 },
  loadingText: { color: '#9ca3af', textAlign: 'center', marginTop: 40 },
  bucketCard: { flexDirection: 'row', backgroundColor: '#1f2937', marginHorizontal: 16, marginVertical: 4, padding: 16, borderRadius: 8, alignItems: 'center' },
  bucketLabel: { color: '#fff', fontSize: 15, fontWeight: '500' },
  bucketDate: { color: '#9ca3af', fontSize: 12, marginTop: 2 },
  deliverBtn: { backgroundColor: '#8b5cf6', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
  deliverBtnText: { color: '#fff', fontWeight: '600' },
  emptyText: { color: '#6b7280', textAlign: 'center', marginTop: 40, fontSize: 16 },
})

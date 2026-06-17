import { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, FlatList, Alert } from 'react-native'
import { supabase } from '../lib/supabase'

interface DropPoint { id: string; name: string; address: string; gps_lat: number; gps_lng: number }

export function MapSelectionScreen({ route, navigation }: any) {
  const { parcels, clientPhone, clientName } = route.params
  const [dropPoints, setDropPoints] = useState<DropPoint[]>([])
  const [client, setClient] = useState<any>(null)

  useEffect(() => {
    supabase.from('drop_points').select('*').eq('is_active', true).order('name').then(({ data }) => data && setDropPoints(data))
    supabase.from('clients').select('*').eq('phone_number', clientPhone).single().then(({ data }) => setClient(data))
  }, [clientPhone])

  const assignDropPoint = async (dp: DropPoint) => {
    const ids = parcels.map((p: any) => p.id)
    const now = new Date().toISOString()

    await supabase.from('parcels').update({
      status: 'confirmed', assigned_drop_point_id: dp.id,
      last_called_at: now, call_attempt_count: (parcels[0]?.call_attempt_count || 0) + 1,
    }).in('id', ids)

    for (const id of ids) {
      await supabase.from('call_logs').insert({
        parcel_id: id, client_phone: clientPhone, outcome: 'confirmed', caller_id: parcels[0]?.caller_id,
        note: `Assigned to ${dp.name}`,
      })
    }

    if (client) {
      await supabase.from('clients').update({
        preferred_drop_point_id: dp.id, total_orders: (client.total_orders || 0) + 1, last_called_at: now,
      }).eq('id', client.id)
    }

    Alert.alert('Confirmed', `${parcels.length} parcel(s) assigned to ${dp.name}`, [
      { text: 'OK', onPress: () => navigation.navigate('CallQueue') },
    ])
  }

  const preferred = dropPoints.find((dp) => dp.id === client?.preferred_drop_point_id)

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Assign Drop Point</Text>
      <Text style={styles.subheading}>For {clientName || clientPhone}</Text>

      {preferred && (
        <TouchableOpacity style={styles.preferredCard} onPress={() => assignDropPoint(preferred)}>
          <Text style={styles.preferredBadge}>PREFERRED</Text>
          <Text style={styles.preferredName}>{preferred.name}</Text>
          <Text style={styles.preferredAddr}>{preferred.address || ''}</Text>
          <Text style={styles.tapText}>Tap to confirm</Text>
        </TouchableOpacity>
      )}

      <Text style={styles.listTitle}>{preferred ? 'Or choose another:' : 'All drop points:'}</Text>

      <FlatList data={dropPoints} keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.dpItem} onPress={() => assignDropPoint(item)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.dpName}>{item.name}</Text>
              <Text style={styles.dpAddr}>{item.address || ''}</Text>
            </View>
            <Text style={styles.selectArrow}>Select</Text>
          </TouchableOpacity>
        )} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', padding: 16, paddingTop: 50 },
  heading: { fontSize: 22, fontWeight: 'bold' },
  subheading: { fontSize: 14, color: '#6b7280', marginBottom: 16 },
  preferredCard: { backgroundColor: '#dbeafe', borderRadius: 12, padding: 20, marginBottom: 20, borderWidth: 2, borderColor: '#2563eb', alignItems: 'center' },
  preferredBadge: { backgroundColor: '#2563eb', color: '#fff', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, fontSize: 11, fontWeight: 'bold', marginBottom: 8, overflow: 'hidden' },
  preferredName: { fontSize: 18, fontWeight: 'bold', color: '#1e40af' },
  preferredAddr: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  tapText: { color: '#2563eb', fontWeight: '600', marginTop: 8, fontSize: 14 },
  listTitle: { fontSize: 15, color: '#374151', fontWeight: '500', marginBottom: 8 },
  dpItem: { flexDirection: 'row', backgroundColor: '#fff', padding: 16, borderRadius: 8, marginBottom: 6, alignItems: 'center' },
  dpName: { fontSize: 15, fontWeight: '500' },
  dpAddr: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  selectArrow: { color: '#2563eb', fontWeight: '600' },
})

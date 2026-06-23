import { useState, useEffect, useCallback } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, FlatList, Linking } from 'react-native'
import { supabase } from '../lib/supabase'
import type { Profile } from '../models/Profile'

interface ParcelGroup {
  client_phone: string
  client_name: string
  rough_location: string
  parcels: any[]
  priority: number
}

interface Props {
  navigation: any
  profile: Profile
  onBackToHome: () => void
}

export function CallQueueScreen({ navigation, profile, onBackToHome }: Props) {
  const [groups, setGroups] = useState<ParcelGroup[]>([])
  const [stats, setStats] = useState({ called: 0, remaining: 0 })

  const loadQueue = useCallback(async () => {
    const { data: parcels } = await supabase
      .from('parcels')
      .select('*, companies(name, color)')
      .in('status', ['awaiting_call', 'no_answer'])
      .or('next_call_after.is.null,next_call_after.lte.' + new Date().toISOString())
      .order('created_at', { ascending: true })

    if (!parcels) return

    const grouped: Record<string, ParcelGroup> = {}
    for (const p of parcels) {
      const phone = p.client_phone || 'unknown'
      if (!grouped[phone]) {
        grouped[phone] = { client_phone: phone, client_name: p.client_name || '', rough_location: p.rough_location || '', parcels: [], priority: 3 }
      }
      grouped[phone].parcels.push(p)
    }

    const groupList = Object.values(grouped).map((g) => {
      const hasLastChance = g.parcels.some((p: any) => p.holding_deadline && new Date(p.holding_deadline).getTime() - Date.now() < 12 * 3600000)
      const hasNoAnswer = g.parcels.some((p: any) => p.status === 'no_answer')
      return { ...g, priority: hasLastChance ? 0 : hasNoAnswer ? 1 : 2 }
    })

    groupList.sort((a, b) => a.priority - b.priority)
    setGroups(groupList)
    setStats({ called: 0, remaining: groupList.length })
  }, [])

  useEffect(() => { loadQueue(); const int = setInterval(loadQueue, 30000); return () => clearInterval(int) }, [loadQueue])

  const startCall = async (group: ParcelGroup) => {
    const ids = group.parcels.map((p: any) => p.id)
    await supabase.from('parcels').update({ status: 'call_in_progress' }).in('id', ids)
    Linking.openURL('tel:' + group.client_phone)
    navigation.navigate('ParcelDetail', { parcels: group.parcels, clientPhone: group.client_phone, clientName: group.client_name })
  }

  const quickNoAnswer = async (group: ParcelGroup) => {
    const ids = group.parcels.map((p: any) => p.id)
    for (const id of ids) {
      await supabase.from('parcels').update({
        status: 'no_answer', call_attempt_count: (group.parcels[0] as any).call_attempt_count + 1,
        last_called_at: new Date().toISOString(), next_call_after: new Date(Date.now() + 2 * 3600000).toISOString(),
      }).eq('id', id)
      await supabase.from('call_logs').insert({ parcel_id: id, client_phone: group.client_phone, outcome: 'no_answer', caller_id: profile.id })
    }
    loadQueue()
  }

  const priorityColor = (p: number) => {
    if (p === 0) return '#ef4444'
    if (p === 1) return '#f59e0b'
    return '#22c55e'
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.name}>{profile.displayName}</Text>
          <Text style={styles.role}>Caller</Text>
        </View>
        <TouchableOpacity onPress={onBackToHome} style={{ paddingHorizontal: 8 }}>
          <Text style={{ color: '#2563eb', fontSize: 14 }}>Home</Text>
        </TouchableOpacity>
        <Text style={styles.stats}>{stats.remaining} remaining</Text>
      </View>

      <FlatList data={groups} keyExtractor={(item) => item.client_phone}
        renderItem={({ item }) => (
          <TouchableOpacity style={[styles.card, { borderLeftColor: priorityColor(item.priority), borderLeftWidth: 4 }]}
            onPress={() => navigation.navigate('ParcelDetail', { parcels: item.parcels, clientPhone: item.client_phone, clientName: item.client_name })}>
            <Text style={styles.cardName}>{item.client_name || item.client_phone}</Text>
            <Text style={styles.cardDetail}>{item.parcels.length} parcel(s) — {item.rough_location}</Text>
            <Text style={styles.cardCompanies}>
              {[...new Set(item.parcels.map((p: any) => p.companies?.name))].join(', ')}
            </Text>
            <View style={styles.cardActions}>
              <TouchableOpacity style={styles.callBtn} onPress={() => startCall(item)}>
                <Text style={styles.callBtnText}>Call</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.skipBtn} onPress={() => quickNoAnswer(item)}>
                <Text style={styles.skipBtnText}>No Answer</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>No parcels waiting</Text>}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', paddingTop: 50 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 16 },
  name: { fontSize: 18, fontWeight: 'bold' },
  role: { fontSize: 12, color: '#6b7280' },
  stats: { backgroundColor: '#2563eb', color: '#fff', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, fontSize: 13, overflow: 'hidden' },
  card: { backgroundColor: '#fff', marginHorizontal: 16, marginVertical: 4, padding: 16, borderRadius: 8, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  cardName: { fontSize: 16, fontWeight: '600' },
  cardDetail: { fontSize: 13, color: '#6b7280', marginTop: 4 },
  cardCompanies: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  cardActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  callBtn: { flex: 1, backgroundColor: '#22c55e', padding: 12, borderRadius: 8, alignItems: 'center' },
  callBtnText: { color: '#fff', fontWeight: 'bold' },
  skipBtn: { flex: 1, backgroundColor: '#f59e0b', padding: 12, borderRadius: 8, alignItems: 'center' },
  skipBtnText: { color: '#fff', fontWeight: '600' },
  emptyText: { textAlign: 'center', color: '#9ca3af', marginTop: 60, fontSize: 16 },
})

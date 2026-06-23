import { useState, useEffect } from 'react'
import { View, Text, StyleSheet, FlatList } from 'react-native'
import { supabase } from '../lib/supabase'
import type { Profile } from '../models/Profile'

export function CallSummaryScreen({ route }: any) {
  const profile: Profile | undefined = route.params?.profile
  const [logs, setLogs] = useState<any[]>([])
  const [stats, setStats] = useState({ total: 0, confirmed: 0, no_answer: 0, refused: 0, wrong_number: 0 })

  useEffect(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    supabase
      .from('call_logs')
      .select('*, parcels(original_barcode, client_name)')
      .gte('call_started_at', today.toISOString())
      .eq('caller_id', profile?.id)
      .order('call_started_at', { ascending: false })
      .then(({ data }) => {
        if (data) {
          setLogs(data)
          const counts: any = { total: data.length }
          data.forEach((l) => { counts[l.outcome] = (counts[l.outcome] || 0) + 1 })
          setStats(counts)
        }
      })
  }, [profile])

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Today's Summary</Text>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}><Text style={styles.statNum}>{stats.total}</Text><Text style={styles.statLabel}>Total</Text></View>
        <View style={[styles.statCard, { backgroundColor: '#dcfce7' }]}><Text style={[styles.statNum, { color: '#16a34a' }]}>{stats.confirmed}</Text><Text style={styles.statLabel}>Confirmed</Text></View>
        <View style={[styles.statCard, { backgroundColor: '#fef3c7' }]}><Text style={[styles.statNum, { color: '#d97706' }]}>{stats.no_answer}</Text><Text style={styles.statLabel}>No Answer</Text></View>
        <View style={[styles.statCard, { backgroundColor: '#fde68a' }]}><Text style={[styles.statNum, { color: '#dc2626' }]}>{stats.refused}</Text><Text style={styles.statLabel}>Refused</Text></View>
        <View style={[styles.statCard, { backgroundColor: '#e5e7eb' }]}><Text style={[styles.statNum, { color: '#6b7280' }]}>{stats.wrong_number}</Text><Text style={styles.statLabel}>Wrong #</Text></View>
      </View>

      <Text style={styles.listTitle}>Call Log</Text>
      <FlatList data={logs} keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.logItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.logBarcode}>{(item.parcels as any)?.original_barcode || ''} — {(item.parcels as any)?.client_name || item.client_phone}</Text>
              <Text style={styles.logTime}>{new Date(item.call_started_at).toLocaleTimeString()}</Text>
            </View>
            <Text style={[styles.logOutcome, {
              color: item.outcome === 'confirmed' ? '#16a34a' : item.outcome === 'no_answer' ? '#d97706' : item.outcome === 'refused' ? '#dc2626' : '#6b7280'
            }]}>{item.outcome}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>No calls today</Text>}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', padding: 16, paddingTop: 50 },
  heading: { fontSize: 22, fontWeight: 'bold', marginBottom: 16 },
  statsGrid: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 8, padding: 12, alignItems: 'center' },
  statNum: { fontSize: 22, fontWeight: 'bold' },
  statLabel: { fontSize: 11, color: '#6b7280', marginTop: 2 },
  listTitle: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
  logItem: { flexDirection: 'row', backgroundColor: '#fff', padding: 12, borderRadius: 8, marginBottom: 4, alignItems: 'center' },
  logBarcode: { fontSize: 13, fontWeight: '500' },
  logTime: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
  logOutcome: { fontSize: 13, fontWeight: '600', textTransform: 'capitalize' },
  emptyText: { textAlign: 'center', color: '#9ca3af', marginTop: 40, fontSize: 16 },
})

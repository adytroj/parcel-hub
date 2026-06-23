import { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native'
import { supabase } from '../lib/supabase'
import type { Profile } from '../models/Profile'

export function ParcelDetailScreen({ route, navigation }: any) {
  const { parcels, clientPhone, clientName } = route.params
  const profile: Profile | undefined = route.params?.profile
  const [client, setClient] = useState<any>(null)
  const [selectedOutcome, setSelectedOutcome] = useState('')

  useEffect(() => {
    supabase.from('clients').select('*').eq('phone_number', clientPhone).single().then(({ data }) => setClient(data))
  }, [clientPhone])

  const totalPrice = parcels.reduce((s: number, p: any) => s + (p.price || 0), 0)
  const attemptCount = parcels[0]?.call_attempt_count || 0

  const handleOutcome = async (outcome: string) => {
    setSelectedOutcome(outcome)
    const now = new Date().toISOString()
    const ids = parcels.map((p: any) => p.id)

    if (outcome === 'confirmed') {
      navigation.navigate('MapSelection', { parcels, clientPhone, clientName })
      return
    }

    if (outcome === 'no_answer') {
      for (const id of ids) {
        await supabase.from('parcels').update({
          status: 'no_answer', call_attempt_count: attemptCount + 1,
          last_called_at: now, next_call_after: new Date(Date.now() + 2 * 3600000).toISOString(),
        }).eq('id', id)
        await supabase.from('call_logs').insert({ parcel_id: id, client_phone: clientPhone, outcome: 'no_answer', caller_id: profile?.id })
      }
    }

    if (outcome === 'refused') {
      for (const id of ids) {
        await supabase.from('parcels').update({ status: 'refused_by_client', call_attempt_count: attemptCount + 1 }).eq('id', id)
        await supabase.from('call_logs').insert({ parcel_id: id, client_phone: clientPhone, outcome: 'refused', caller_id: profile?.id })
      }
      if (client) {
        await supabase.from('clients').update({ total_cancelled: (client.total_cancelled || 0) + 1, last_called_at: now }).eq('id', client.id)
      }
    }

    if (outcome === 'wrong_number') {
      for (const id of ids) {
        await supabase.from('parcels').update({ status: 'refused_by_client', notes: 'Wrong number', call_attempt_count: attemptCount + 1 }).eq('id', id)
        await supabase.from('call_logs').insert({ parcel_id: id, client_phone: clientPhone, outcome: 'wrong_number', caller_id: profile?.id })
      }
      if (client) {
        const tags = [...(client.tags || []), 'wrong_number']
        await supabase.from('clients').update({ tags, last_called_at: now }).eq('id', client.id)
      }
    }

    if (outcome === 'postponed') {
      const nextTime = new Date(Date.now() + 4 * 3600000).toISOString()
      for (const id of ids) {
        await supabase.from('parcels').update({ status: 'no_answer', call_attempt_count: attemptCount + 1, next_call_after: nextTime }).eq('id', id)
        await supabase.from('call_logs').insert({ parcel_id: id, client_phone: clientPhone, outcome: 'postponed', caller_id: profile?.id, note: 'Postponed by caller' })
      }
    }

    Alert.alert('Done', `Marked as ${outcome}`, [{ text: 'OK', onPress: () => navigation.navigate('CallQueue') }])
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.clientSection}>
        <Text style={styles.clientName}>{clientName || clientPhone}</Text>
        <Text style={styles.clientPhone}>{clientPhone}</Text>
        <Text style={styles.totalPrice}>Total: {totalPrice.toFixed(3)} DT</Text>
      </View>

      {parcels.map((p: any, i: number) => (
        <View key={p.id} style={styles.parcelRow}>
          <Text style={styles.parcelText}>{p.companies?.name} — {p.original_barcode} — {(p.price || 0).toFixed(3)} DT</Text>
        </View>
      ))}

      {client && (
        <View style={styles.clientInfo}>
          <Text style={styles.sectionTitle}>Client History</Text>
          <Text>Orders: {client.total_orders} | Delivered: {client.total_delivered} | Cancelled: {client.total_cancelled}</Text>
          <Text>Cancel rate: {client.cancellation_rate?.toFixed(1)}%</Text>
          {client.tags?.length > 0 && <Text>Tags: {client.tags.join(', ')}</Text>}
          {client.notes && <Text style={styles.notes}>{client.notes}</Text>}
        </View>
      )}

      <Text style={styles.attemptWarning}>
        Attempt {attemptCount + 1}/5 today
        {attemptCount + 1 >= 5 ? ' — ⚠️ Last attempt today!' : ''}
      </Text>

      <View style={styles.outcomes}>
        <TouchableOpacity style={[styles.outcomeBtn, { backgroundColor: '#22c55e' }]} onPress={() => handleOutcome('confirmed')}>
          <Text style={styles.outcomeBtnText}>Confirmed</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.outcomeBtn, { backgroundColor: '#f59e0b' }]} onPress={() => handleOutcome('no_answer')}>
          <Text style={styles.outcomeBtnText}>No Answer</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.outcomeBtn, { backgroundColor: '#ef4444' }]} onPress={() => handleOutcome('refused')}>
          <Text style={styles.outcomeBtnText}>Refused</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.outcomeBtn, { backgroundColor: '#8b5cf6' }]} onPress={() => handleOutcome('postponed')}>
          <Text style={styles.outcomeBtnText}>Postponed</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.outcomeBtn, { backgroundColor: '#6b7280' }]} onPress={() => handleOutcome('wrong_number')}>
          <Text style={styles.outcomeBtnText}>Wrong Number</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.notesBtn} onPress={() => navigation.navigate('ClientNotes', { client, clientPhone })}>
        <Text style={styles.notesBtnText}>Add Notes & Tags</Text>
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', padding: 16 },
  clientSection: { backgroundColor: '#fff', borderRadius: 12, padding: 20, marginBottom: 12, alignItems: 'center' },
  clientName: { fontSize: 22, fontWeight: 'bold' },
  clientPhone: { fontSize: 16, color: '#6b7280', marginTop: 2 },
  totalPrice: { fontSize: 18, color: '#2563eb', fontWeight: '600', marginTop: 8 },
  parcelRow: { backgroundColor: '#fff', padding: 12, borderRadius: 8, marginBottom: 4 },
  parcelText: { fontSize: 13, color: '#374151' },
  clientInfo: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12 },
  sectionTitle: { fontWeight: '600', marginBottom: 8, fontSize: 15 },
  notes: { color: '#6b7280', fontStyle: 'italic', marginTop: 4, fontSize: 13 },
  attemptWarning: { textAlign: 'center', color: '#ef4444', fontWeight: '600', fontSize: 14, marginBottom: 12 },
  outcomes: { gap: 8, marginBottom: 16 },
  outcomeBtn: { padding: 16, borderRadius: 12, alignItems: 'center' },
  outcomeBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  notesBtn: { backgroundColor: '#2563eb', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 30 },
  notesBtnText: { color: '#fff', fontWeight: '600' },
})

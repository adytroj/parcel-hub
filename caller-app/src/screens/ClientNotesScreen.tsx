import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native'
import { supabase } from '../lib/supabase'

const TAGS = ['polite', 'aggressive', 'always_cancels', 'wrong_number', 'pays_reliably', 'speaks_arabic_only', 'VIP', 'do_not_call_after_8pm']

export function ClientNotesScreen({ route, navigation }: any) {
  const { client, clientPhone } = route.params
  const [notes, setNotes] = useState(client?.notes || '')
  const [selectedTags, setSelectedTags] = useState<string[]>(client?.tags || [])

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) => prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag])
  }

  const save = async () => {
    const { data: existing } = await supabase.from('clients').select('id').eq('phone_number', clientPhone).single()
    if (existing) {
      await supabase.from('clients').update({ notes, tags: selectedTags }).eq('id', existing.id)
    } else {
      await supabase.from('clients').insert({ phone_number: clientPhone, name: route.params?.clientName || '', notes, tags: selectedTags })
    }
    Alert.alert('Saved', 'Client notes updated', [{ text: 'OK', onPress: () => navigation.goBack() }])
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.heading}>Client Notes</Text>
      <Text style={styles.phone}>{clientPhone}</Text>

      <Text style={styles.label}>Notes</Text>
      <TextInput style={styles.notesInput} multiline value={notes} onChangeText={setNotes} placeholder="Add notes..." />

      <Text style={styles.label}>Tags</Text>
      <View style={styles.tagsContainer}>
        {TAGS.map((tag) => (
          <TouchableOpacity key={tag} onPress={() => toggleTag(tag)}
            style={[styles.tag, selectedTags.includes(tag) && styles.tagActive]}>
            <Text style={[styles.tagText, selectedTags.includes(tag) && styles.tagTextActive]}>
              {tag.replace(/_/g, ' ')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={save}>
        <Text style={styles.saveBtnText}>Save</Text>
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', padding: 16 },
  heading: { fontSize: 22, fontWeight: 'bold', marginBottom: 4 },
  phone: { fontSize: 14, color: '#6b7280', marginBottom: 20 },
  label: { fontSize: 15, fontWeight: '600', marginBottom: 8, marginTop: 8 },
  notesInput: { backgroundColor: '#fff', borderRadius: 8, padding: 14, fontSize: 14, minHeight: 100, textAlignVertical: 'top', borderWidth: 1, borderColor: '#d1d5db' },
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  tag: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#d1d5db' },
  tagActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  tagText: { fontSize: 13, color: '#374151' },
  tagTextActive: { color: '#fff' },
  saveBtn: { backgroundColor: '#2563eb', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 40 },
  saveBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
})

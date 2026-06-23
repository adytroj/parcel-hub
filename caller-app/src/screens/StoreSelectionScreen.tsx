import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { defaultStores } from '../models/Store'
import type { Store } from '../models/Store'

interface Props {
  onSelect: (store: Store) => void
  onBack: () => void
}

export function StoreSelectionScreen({ onSelect, onBack }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Select Store</Text>
      <Text style={styles.subtitle}>This connects scanned parcels to the correct drop-point.</Text>
      {defaultStores.map((s) => (
        <TouchableOpacity key={s.id} style={styles.button} onPress={() => onSelect(s)}>
          <Text style={styles.buttonText}>{s.name}</Text>
          <Text style={styles.hint}>{s.area}</Text>
        </TouchableOpacity>
      ))}
      <TouchableOpacity style={styles.backBtn} onPress={onBack}>
        <Text style={styles.backBtnText}>Back to Scan Modes</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#f3f4f6' },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', color: '#111827', marginBottom: 4 },
  subtitle: { fontSize: 15, color: '#6b7280', textAlign: 'center', marginBottom: 28 },
  button: { backgroundColor: '#fff', borderRadius: 8, padding: 16, alignItems: 'center', marginBottom: 10, borderWidth: 1, borderColor: '#e5e7eb' },
  buttonText: { fontSize: 16, fontWeight: '600', color: '#111827' },
  hint: { fontSize: 12, color: '#9ca3af', marginTop: 4 },
  backBtn: { alignItems: 'center', padding: 14, marginTop: 8 },
  backBtnText: { color: '#6b7280', fontSize: 15 },
})

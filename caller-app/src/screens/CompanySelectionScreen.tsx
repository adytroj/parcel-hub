import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { defaultCompanies } from '../models/Company'
import type { Company } from '../models/Company'

interface Props {
  onSelect: (company: Company) => void
  onBack: () => void
}

export function CompanySelectionScreen({ onSelect, onBack }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Select Company</Text>
      <Text style={styles.subtitle}>This tells the system which warehouse/company owns the parcels.</Text>
      {defaultCompanies.map((c) => (
        <TouchableOpacity key={c.id} style={styles.button} onPress={() => onSelect(c)}>
          <Text style={styles.buttonText}>{c.name}</Text>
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
  backBtn: { alignItems: 'center', padding: 14, marginTop: 8 },
  backBtnText: { color: '#6b7280', fontSize: 15 },
})

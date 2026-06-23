import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native'
import { ScanType, scanTypeLabels, requiresCompany, requiresStore } from '../models/ScanRecord'

interface Props {
  onSelect: (scanType: ScanType) => void
  onBack: () => void
}

export function ScanModeScreen({ onSelect, onBack }: Props) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Scan Mode</Text>
      <Text style={styles.subtitle}>Choose why these parcel barcodes are being scanned.</Text>
      {Object.values(ScanType).map((st) => (
        <TouchableOpacity
          key={st}
          style={styles.button}
          onPress={() => onSelect(st)}
        >
          <Text style={styles.buttonText}>{scanTypeLabels[st]}</Text>
          <Text style={styles.hint}>
            {requiresCompany(st) ? 'Company required' : 'No company needed'}
            {requiresStore(st) ? ' · Store required' : ''}
          </Text>
        </TouchableOpacity>
      ))}
      <TouchableOpacity style={styles.backBtn} onPress={onBack}>
        <Text style={styles.backBtnText}>Back Home</Text>
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  content: { padding: 24, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', color: '#111827', marginBottom: 4 },
  subtitle: { fontSize: 15, color: '#6b7280', textAlign: 'center', marginBottom: 28 },
  button: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  buttonText: { fontSize: 16, fontWeight: '600', color: '#111827' },
  hint: { fontSize: 12, color: '#9ca3af', marginTop: 4 },
  backBtn: { alignItems: 'center', padding: 14, marginTop: 8 },
  backBtnText: { color: '#6b7280', fontSize: 15 },
})

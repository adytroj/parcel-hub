import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { useAuth } from '../lib/auth'

const buttons = [
  { key: 'ScanToBucket', label: 'Scan to\nBucket', icon: '📦', color: '#3b82f6' },
  { key: 'Reconcile', label: 'Reconcile\nDrop Point', icon: '💰', color: '#10b981' },
  { key: 'ReturnScan', label: 'Return\nScan', icon: '↩️', color: '#f59e0b' },
  { key: 'DeliveryCheckin', label: 'Delivery\nCheck-in', icon: '🚚', color: '#8b5cf6' },
]

export function HomeScreen({ navigation }: any) {
  const { employee, logout } = useAuth()

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.name}>{employee?.name}</Text>
          <Text style={styles.role}>{employee?.role}</Text>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.grid}>
        {buttons.map((btn) => (
          <TouchableOpacity key={btn.key} style={[styles.card, { backgroundColor: btn.color }]}
            onPress={() => navigation.navigate(btn.key)}>
            <Text style={styles.icon}>{btn.icon}</Text>
            <Text style={styles.cardLabel}>{btn.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, paddingTop: 40 },
  name: { fontSize: 20, fontWeight: 'bold' },
  role: { fontSize: 14, color: '#6b7280', textTransform: 'capitalize' },
  logoutBtn: { backgroundColor: '#ef4444', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  logoutText: { color: '#fff', fontWeight: '600' },
  grid: { flex: 1, justifyContent: 'center', gap: 16 },
  card: { borderRadius: 16, padding: 24, alignItems: 'center', justifyContent: 'center', flex: 1, minHeight: 140 },
  icon: { fontSize: 40, marginBottom: 8 },
  cardLabel: { color: '#fff', fontSize: 18, fontWeight: 'bold', textAlign: 'center' },
})

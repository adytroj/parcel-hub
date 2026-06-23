import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { useProfile } from '../lib/profile'
import { defaultProfiles } from '../models/Profile'

export function ProfileSelectionScreen() {
  const { selectProfile } = useProfile()

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Select Profile</Text>
      <Text style={styles.subtitle}>Tap the role using this phone.</Text>
      {defaultProfiles.map((p) => (
        <TouchableOpacity
          key={p.id}
          style={styles.button}
          onPress={() => selectProfile(p)}
        >
          <Text style={styles.buttonText}>{p.displayName}</Text>
        </TouchableOpacity>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#f3f4f6',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4,
    color: '#111827',
  },
  subtitle: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 32,
  },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
})

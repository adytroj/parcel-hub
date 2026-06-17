import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { AuthProvider, useAuth } from './src/lib/auth'
import { LoginScreen } from './src/screens/LoginScreen'
import { CallQueueScreen } from './src/screens/CallQueueScreen'
import { ParcelDetailScreen } from './src/screens/ParcelDetailScreen'
import { MapSelectionScreen } from './src/screens/MapSelectionScreen'
import { ClientNotesScreen } from './src/screens/ClientNotesScreen'
import { CallSummaryScreen } from './src/screens/CallSummaryScreen'
import { ActivityIndicator, View } from 'react-native'

const Stack = createNativeStackNavigator()

function AppNavigator() {
  const { employee, loading } = useAuth()

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f3f4f6' }}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    )
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!employee ? (
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : (
        <>
          <Stack.Screen name="CallQueue" component={CallQueueScreen} />
          <Stack.Screen name="ParcelDetail" component={ParcelDetailScreen} />
          <Stack.Screen name="MapSelection" component={MapSelectionScreen} />
          <Stack.Screen name="ClientNotes" component={ClientNotesScreen} />
          <Stack.Screen name="CallSummary" component={CallSummaryScreen} />
        </>
      )}
    </Stack.Navigator>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <AppNavigator />
      </NavigationContainer>
    </AuthProvider>
  )
}

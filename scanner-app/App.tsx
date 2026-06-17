import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { AuthProvider, useAuth } from './src/lib/auth'
import { LoginScreen } from './src/screens/LoginScreen'
import { HomeScreen } from './src/screens/HomeScreen'
import { ScanToBucketScreen } from './src/screens/ScanToBucketScreen'
import { ReconcileScreen } from './src/screens/ReconcileScreen'
import { ReturnScanScreen } from './src/screens/ReturnScanScreen'
import { DeliveryCheckinScreen } from './src/screens/DeliveryCheckinScreen'
import { ActivityIndicator, View } from 'react-native'

const Stack = createNativeStackNavigator()

function AppNavigator() {
  const { employee, loading } = useAuth()

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }}>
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
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="ScanToBucket" component={ScanToBucketScreen} />
          <Stack.Screen name="Reconcile" component={ReconcileScreen} />
          <Stack.Screen name="ReturnScan" component={ReturnScanScreen} />
          <Stack.Screen name="DeliveryCheckin" component={DeliveryCheckinScreen} />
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

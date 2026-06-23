import { useState } from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { ProfileProvider, useProfile } from './src/lib/profile'
import { ProfileSelectionScreen } from './src/screens/ProfileSelectionScreen'
import { ScanModeScreen } from './src/screens/ScanModeScreen'
import { CompanySelectionScreen } from './src/screens/CompanySelectionScreen'
import { StoreSelectionScreen } from './src/screens/StoreSelectionScreen'
import { ScannerScreen } from './src/screens/ScannerScreen'
import { ScanHistoryScreen } from './src/screens/ScanHistoryScreen'
import { CallQueueScreen } from './src/screens/CallQueueScreen'
import { ParcelDetailScreen } from './src/screens/ParcelDetailScreen'
import { MapSelectionScreen } from './src/screens/MapSelectionScreen'
import { ClientNotesScreen } from './src/screens/ClientNotesScreen'
import { CallSummaryScreen } from './src/screens/CallSummaryScreen'
import { ScanType, requiresCompany, requiresStore } from './src/models/ScanRecord'
import type { Company } from './src/models/Company'
import type { Store } from './src/models/Store'
import type { Profile } from './src/models/Profile'
import { ActivityIndicator, View, TouchableOpacity, Text } from 'react-native'

type CallScreen = 'queue' | 'parcelDetail' | 'mapSelection' | 'clientNotes' | 'callSummary'

type ScanSetup = {
  scanType: ScanType | null
  company: Company | null
  store: { id: string; name: string; area: string } | null
}

function MainTabs({ profile, onLogout }: { profile: Profile; onLogout: () => void }) {
  const [scanSetup, setScanSetup] = useState<ScanSetup>({
    scanType: null,
    company: null,
    store: null,
  })
  const [screen, setScreen] = useState<'home' | 'callQueue' | 'scanMode' | 'company' | 'store' | 'scanner' | 'history'>('home')
  const [callScreen, setCallScreen] = useState<CallScreen>('queue')
  const [callParams, setCallParams] = useState<any>(null)

  const selectScanType = (st: ScanType) => {
    if (requiresCompany(st)) {
      setScanSetup({ scanType: st, company: null, store: null })
      setScreen('company')
    } else if (requiresStore(st)) {
      setScanSetup({ scanType: st, company: null, store: null })
      setScreen('store')
    } else {
      setScanSetup({ scanType: st, company: null, store: null })
      setScreen('scanner')
    }
  }

  const selectCompany = (company: Company) => {
    const st = scanSetup.scanType!
    if (requiresStore(st)) {
      setScanSetup({ ...scanSetup, company })
      setScreen('store')
    } else {
      setScanSetup({ ...scanSetup, company })
      setScreen('scanner')
    }
  }

  const selectStore = (store: { id: string; name: string; area: string }) => {
    setScanSetup({ ...scanSetup, store })
    setScreen('scanner')
  }

  switch (screen) {
    case 'home':
      return (
        <View style={{ flex: 1, backgroundColor: '#f3f4f6', paddingTop: 50 }}>
          <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#111827' }}>{profile.displayName}</Text>
                <Text style={{ fontSize: 12, color: '#6b7280' }}>{profile.role}</Text>
              </View>
              <TouchableOpacity onPress={onLogout} style={{ padding: 8 }}>
                <Text style={{ color: '#6b7280', fontSize: 14 }}>Switch Profile</Text>
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#111827', marginTop: 20, marginBottom: 4 }}>
              Parcel Hub
            </Text>
            <Text style={{ fontSize: 14, color: '#6b7280' }}>Select an action below.</Text>
          </View>

          <View style={{ paddingHorizontal: 20, gap: 10 }}>
            <TouchableOpacity
              style={{ backgroundColor: '#2563eb', borderRadius: 8, padding: 18, alignItems: 'center' }}
              onPress={() => setScreen('scanMode')}
            >
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '600' }}>Start Scanning</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{ backgroundColor: '#fff', borderRadius: 8, padding: 18, alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb' }}
              onPress={() => setScreen('history')}
            >
              <Text style={{ color: '#111827', fontSize: 17, fontWeight: '600' }}>Today's Scans</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{ backgroundColor: '#fff', borderRadius: 8, padding: 18, alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb' }}
              onPress={() => setScreen('callQueue')}
            >
              <Text style={{ color: '#111827', fontSize: 17, fontWeight: '600' }}>Call Queue</Text>
            </TouchableOpacity>
          </View>
        </View>
      )

    case 'scanMode':
      return (
        <ScanModeScreen
          onSelect={selectScanType}
          onBack={() => setScreen('home')}
        />
      )

    case 'company':
      return (
        <CompanySelectionScreen
          onSelect={selectCompany}
          onBack={() => setScreen('scanMode')}
        />
      )

    case 'store':
      return (
        <StoreSelectionScreen
          onSelect={selectStore}
          onBack={() => setScreen('scanMode')}
        />
      )

    case 'scanner':
      return (
        <ScannerScreen
          profile={profile}
          scanType={scanSetup.scanType!}
          company={scanSetup.company}
          store={scanSetup.store}
          onDone={() => { setScanSetup({ scanType: null, company: null, store: null }); setScreen('home') }}
          onBack={() => { setScanSetup({ scanType: null, company: null, store: null }); setScreen('scanMode') }}
        />
      )

    case 'history':
      return (
        <ScanHistoryScreen
          profile={profile}
          onBack={() => setScreen('home')}
        />
      )

    case 'callQueue': {
      const navigate = (screen: string, params?: any) => {
        if (screen === 'ParcelDetail') { setCallScreen('parcelDetail'); setCallParams({ ...params, profile }) }
        else if (screen === 'MapSelection') { setCallScreen('mapSelection'); setCallParams({ ...params, profile }) }
        else if (screen === 'ClientNotes') { setCallScreen('clientNotes'); setCallParams({ ...params, profile }) }
        else if (screen === 'CallSummary') { setCallScreen('callSummary'); setCallParams({ ...params, profile }) }
        else if (screen === 'CallQueue') { setCallScreen('queue'); setCallParams(null) }
      }
      const goBack = () => setCallScreen('queue')

      switch (callScreen) {
        case 'queue':
          return <CallQueueScreen navigation={{ navigate }} profile={profile} onBackToHome={() => setScreen('home')} />
        case 'parcelDetail':
          return <ParcelDetailScreen route={{ params: callParams }} navigation={{ navigate, goBack }} />
        case 'mapSelection':
          return <MapSelectionScreen route={{ params: callParams }} navigation={{ navigate, goBack }} />
        case 'clientNotes':
          return <ClientNotesScreen route={{ params: callParams }} navigation={{ navigate, goBack }} />
        case 'callSummary':
          return <CallSummaryScreen route={{ params: callParams }} navigation={{ navigate, goBack }} />
      }
    }
  }
}

function AppNavigator() {
  const { profile, loading, selectProfile, clearProfile } = useProfile()

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f3f4f6' }}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    )
  }

  if (!profile) {
    return <ProfileSelectionScreen />
  }

  return <MainTabs profile={profile} onLogout={clearProfile} />
}

export default function App() {
  return (
    <ProfileProvider>
      <NavigationContainer>
        <AppNavigator />
      </NavigationContainer>
    </ProfileProvider>
  )
}

import { createContext, useContext, useEffect, useState } from 'react'
import type { Profile } from '../models/Profile'
import { profileStore } from '../stores/profileStore'

interface ProfileContextType {
  profile: Profile | null
  loading: boolean
  selectProfile: (p: Profile) => Promise<void>
  clearProfile: () => Promise<void>
}

const ProfileContext = createContext<ProfileContextType>({
  profile: null,
  loading: true,
  selectProfile: async () => {},
  clearProfile: async () => {},
})

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    profileStore.getSelectedProfile().then((p) => {
      setProfile(p)
      setLoading(false)
    })
  }, [])

  const selectProfile = async (p: Profile) => {
    await profileStore.selectProfile(p)
    setProfile(p)
  }

  const clearProfile = async () => {
    await profileStore.clearSelectedProfile()
    setProfile(null)
  }

  return (
    <ProfileContext.Provider value={{ profile, loading, selectProfile, clearProfile }}>
      {children}
    </ProfileContext.Provider>
  )
}

export const useProfile = () => useContext(ProfileContext)

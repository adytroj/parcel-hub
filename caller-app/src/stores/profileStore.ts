import AsyncStorage from '@react-native-async-storage/async-storage'
import type { Profile } from '../models/Profile'
import { roleFromStorageValue } from '../models/Profile'

const KEY_PROFILE_ID = 'scanner_profile_id'
const KEY_PROFILE_NAME = 'scanner_profile_name'
const KEY_PROFILE_ROLE = 'scanner_profile_role'

export const profileStore = {
  async selectProfile(profile: Profile): Promise<void> {
    await AsyncStorage.multiSet([
      [KEY_PROFILE_ID, profile.id],
      [KEY_PROFILE_NAME, profile.displayName],
      [KEY_PROFILE_ROLE, profile.role],
    ])
  },

  async getSelectedProfile(): Promise<Profile | null> {
    const pairs = await AsyncStorage.multiGet([KEY_PROFILE_ID, KEY_PROFILE_NAME, KEY_PROFILE_ROLE])
    const id = pairs[0][1]
    const name = pairs[1][1]
    const roleVal = pairs[2][1]
    if (!id || !name || !roleVal) return null
    const role = roleFromStorageValue(roleVal)
    if (!role) return null
    return { id, displayName: name, role }
  },

  async clearSelectedProfile(): Promise<void> {
    await AsyncStorage.multiRemove([KEY_PROFILE_ID, KEY_PROFILE_NAME, KEY_PROFILE_ROLE])
  },
}

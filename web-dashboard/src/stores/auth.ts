import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import type { Employee } from '../types/supabase'

interface AuthState {
  employee: Employee | null
  loading: boolean
  initialized: boolean
  init: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

export const useAuth = create<AuthState>((set) => ({
  employee: null,
  loading: true,
  initialized: false,
  init: async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (session?.user) {
      const { data } = await supabase
        .from('employees')
        .select('*')
        .eq('auth_user_id', session.user.id)
        .single()
      if (data) {
        set({ employee: data, loading: false, initialized: true })
        return
      }
    }
    set({ loading: false, initialized: true })
  },
  login: async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error

    const { data: { session } } = await supabase.auth.getSession()
    if (session?.user) {
      const { data } = await supabase
        .from('employees')
        .select('*')
        .eq('auth_user_id', session.user.id)
        .single()
      if (data) {
        if (data.role !== 'admin') {
          await supabase.auth.signOut()
          throw new Error('Access denied. Only admins can access this dashboard.')
        }
        set({ employee: data })
        return
      }
    }
    throw new Error('Employee record not found.')
  },
  logout: async () => {
    await supabase.auth.signOut()
    set({ employee: null })
  },
}))

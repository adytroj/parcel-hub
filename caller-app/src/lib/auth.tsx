import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

interface Employee {
  id: string; email: string; name: string; role: string; phone: string | null; is_active: boolean
}

interface AuthContextType {
  employee: Employee | null; loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  employee: null, loading: true, login: async () => {}, logout: async () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [employee, setEmployee] = useState<Employee | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const { data } = await supabase.from('employees').select('*').eq('auth_user_id', session.user.id).single()
        if (data && (data.role === 'caller' || data.role === 'admin')) setEmployee(data)
      }
      setLoading(false)
    })
  }, [])

  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    const { data: { session } } = await supabase.auth.getSession()
    if (session?.user) {
      const { data } = await supabase.from('employees').select('*').eq('auth_user_id', session.user.id).single()
      if (!data) throw new Error('Employee not found')
      if (data.role !== 'caller' && data.role !== 'admin') {
        await supabase.auth.signOut()
        throw new Error('Access denied. Caller role required.')
      }
      if (!data.is_active) { await supabase.auth.signOut(); throw new Error('Account deactivated.') }
      setEmployee(data)
    }
  }

  const logout = async () => { await supabase.auth.signOut(); setEmployee(null) }

  return <AuthContext.Provider value={{ employee, loading, login, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../stores/auth'

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { employee, loading, initialized, init } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!initialized) init()
  }, [initialized, init])

  useEffect(() => {
    if (!loading && initialized && !employee) {
      navigate('/login', { replace: true })
    }
  }, [loading, initialized, employee, navigate])

  if (loading || !initialized) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">Loading...</div>
      </div>
    )
  }

  if (!employee) return null

  return <>{children}</>
}

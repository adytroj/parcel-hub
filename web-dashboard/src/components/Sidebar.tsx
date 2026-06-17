import { NavLink } from 'react-router-dom'
import { useAuth } from '../stores/auth'

const navItems = [
  { to: '/', label: 'Dashboard', icon: '📊' },
  { to: '/companies', label: 'Companies', icon: '🏢' },
  { to: '/drop-points', label: 'Drop Points', icon: '📍' },
  { to: '/manifest-upload', label: 'Manifest Upload', icon: '📦' },
  { to: '/parcels', label: 'Parcels', icon: '📋' },
  { to: '/delivery-manifest', label: 'Delivery Manifest', icon: '🚚' },
  { to: '/reconciliation', label: 'Reconciliation', icon: '💰' },
  { to: '/returns', label: 'Returns', icon: '↩️' },
  { to: '/financial', label: 'Financial', icon: '📈' },
  { to: '/clients', label: 'Clients', icon: '👤' },
  { to: '/users', label: 'Users', icon: '🔑' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
]

export function Sidebar() {
  const { employee, logout } = useAuth()

  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col min-h-screen">
      <div className="p-4 border-b border-gray-700">
        <h1 className="text-lg font-bold">Parcel Hub</h1>
        <p className="text-sm text-gray-400">{employee?.name} (admin)</p>
      </div>
      <nav className="flex-1 p-2 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`
            }
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="p-4 border-t border-gray-700">
        <button
          onClick={logout}
          className="w-full text-left text-sm text-gray-400 hover:text-white transition-colors"
        >
          Logout
        </button>
      </div>
    </aside>
  )
}

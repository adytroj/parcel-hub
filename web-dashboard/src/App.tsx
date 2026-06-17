import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom'
import { AuthGuard } from './components/AuthGuard'
import { Sidebar } from './components/Sidebar'
import { Login } from './pages/Login'
import { Companies } from './pages/Companies'
import { DropPoints } from './pages/DropPoints'
import { ManifestUpload } from './pages/ManifestUpload'
import { Parcels } from './pages/Parcels'
import { DeliveryManifest } from './pages/DeliveryManifest'
import { Reconciliation } from './pages/Reconciliation'
import { Returns } from './pages/Returns'
import { Financial } from './pages/Financial'
import { Clients } from './pages/Clients'
import { Users } from './pages/Users'
import { Dashboard } from './pages/Dashboard'
import { Settings } from './pages/Settings'
import { useAuth } from './stores/auth'

function AppLayout() {
  const init = useAuth((s) => s.init)

  useEffect(() => { init() }, [init])

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 bg-gray-50 p-6 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<AuthGuard><AppLayout /></AuthGuard>}>
          <Route index element={<Dashboard />} />
          <Route path="companies" element={<Companies />} />
          <Route path="drop-points" element={<DropPoints />} />
          <Route path="manifest-upload" element={<ManifestUpload />} />
          <Route path="parcels" element={<Parcels />} />
          <Route path="delivery-manifest" element={<DeliveryManifest />} />
          <Route path="reconciliation" element={<Reconciliation />} />
          <Route path="returns" element={<Returns />} />
          <Route path="financial" element={<Financial />} />
          <Route path="clients" element={<Clients />} />
          <Route path="users" element={<Users />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

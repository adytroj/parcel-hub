import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { DropPoint } from '../types/supabase'

export function Dashboard() {
  const [stats, setStats] = useState<Record<string, number>>({})
  const [dropPoints, setDropPoints] = useState<DropPoint[]>([])
  const [expired, setExpired] = useState<number>(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      supabase.from('parcels').select('status'),
      supabase.from('drop_points').select('*').eq('is_active', true),
    ]).then(([p, dp]) => {
      if (p.data) {
        const counts: Record<string, number> = {}
        p.data.forEach((parcel) => { counts[parcel.status] = (counts[parcel.status] || 0) + 1 })
        setStats(counts)
        const deadlinePassed = p.data.filter((parcel) => parcel.status === 'delivered_to_drop_point' || parcel.status === 'awaiting_pickup')
        setExpired(deadlinePassed.length)
      }
      if (dp.data) setDropPoints(dp.data)
      setLoading(false)
    })
  }, [])

  const statusCards = [
    { key: 'awaiting_call', label: 'Awaiting Call', color: 'bg-yellow-500' },
    { key: 'confirmed', label: 'Confirmed', color: 'bg-green-500' },
    { key: 'delivered_to_drop_point', label: 'Delivered', color: 'bg-indigo-500' },
    { key: 'picked_up', label: 'Sold', color: 'bg-emerald-500' },
    { key: 'returned_to_depot', label: 'Returned', color: 'bg-gray-500' },
  ]

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      {loading ? (
        <div className="text-gray-500">Loading...</div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {statusCards.map((card) => (
              <div key={card.key} className="bg-white rounded-lg shadow p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">{card.label}</p>
                    <p className="text-3xl font-bold mt-1">{stats[card.key] || 0}</p>
                  </div>
                  <div className={`w-3 h-3 rounded-full ${card.color}`} />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow p-4">
              <h2 className="font-medium mb-3">Quick Actions</h2>
              <div className="grid grid-cols-2 gap-3">
                <a href="/manifest-upload" className="bg-blue-50 text-blue-700 rounded-lg p-3 text-sm font-medium hover:bg-blue-100 text-center">
                  Upload Manifest
                </a>
                <a href="/companies" className="bg-purple-50 text-purple-700 rounded-lg p-3 text-sm font-medium hover:bg-purple-100 text-center">
                  Add Company
                </a>
                <a href="/drop-points" className="bg-green-50 text-green-700 rounded-lg p-3 text-sm font-medium hover:bg-green-100 text-center">
                  Add Drop Point
                </a>
                <a href="/delivery-manifest" className="bg-orange-50 text-orange-700 rounded-lg p-3 text-sm font-medium hover:bg-orange-100 text-center">
                  Delivery Manifest
                </a>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4">
              <h2 className="font-medium mb-3">Alerts</h2>
              <div className="space-y-2">
                {expired > 0 && (
                  <div className="bg-red-50 text-red-700 rounded-lg p-3 text-sm">
                    {expired} parcels past deadline at drop points
                  </div>
                )}
                {stats['no_answer'] && stats['no_answer'] > 0 && (
                  <div className="bg-yellow-50 text-yellow-700 rounded-lg p-3 text-sm">
                    {stats['no_answer']} parcels awaiting retry
                  </div>
                )}
                {stats['call_in_progress'] && stats['call_in_progress'] > 0 && (
                  <div className="bg-blue-50 text-blue-700 rounded-lg p-3 text-sm">
                    {stats['call_in_progress']} parcels currently in call
                  </div>
                )}
                {(!expired && !stats['no_answer']) && (
                  <div className="text-gray-400 text-sm">No alerts</div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-4">
            <h2 className="font-medium mb-3">Drop Points ({dropPoints.length} active)</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {dropPoints.map((dp) => (
                <div key={dp.id} className="bg-gray-50 rounded-lg p-3 text-sm">
                  <p className="font-medium truncate">{dp.name}</p>
                  <p className="text-xs text-gray-500 truncate">{dp.address || 'No address'}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

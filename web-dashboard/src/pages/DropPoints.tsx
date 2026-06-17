import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { DropPoint } from '../types/supabase'

export function DropPoints() {
  const [points, setPoints] = useState<DropPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<DropPoint | null>(null)
  const [form, setForm] = useState({
    name: '', address: '', gps_lat: '', gps_lng: '',
    shop_owner_name: '', shop_owner_phone: '',
  })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    const { data } = await supabase.from('drop_points').select('*').order('name')
    if (data) setPoints(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const openAdd = () => {
    setForm({ name: '', address: '', gps_lat: '', gps_lng: '', shop_owner_name: '', shop_owner_phone: '' })
    setEditing(null)
    setShowModal(true)
  }

  const openEdit = (p: DropPoint) => {
    setForm({
      name: p.name,
      address: p.address || '',
      gps_lat: p.gps_lat?.toString() || '',
      gps_lng: p.gps_lng?.toString() || '',
      shop_owner_name: p.shop_owner_name || '',
      shop_owner_phone: p.shop_owner_phone || '',
    })
    setEditing(p)
    setShowModal(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const payload = {
      name: form.name,
      address: form.address || null,
      gps_lat: form.gps_lat ? parseFloat(form.gps_lat) : null,
      gps_lng: form.gps_lng ? parseFloat(form.gps_lng) : null,
      shop_owner_name: form.shop_owner_name || null,
      shop_owner_phone: form.shop_owner_phone || null,
    }
    if (editing) {
      await supabase.from('drop_points').update(payload).eq('id', editing.id)
    } else {
      await supabase.from('drop_points').insert(payload)
    }
    setSaving(false)
    setShowModal(false)
    load()
  }

  const toggleActive = async (p: DropPoint) => {
    await supabase.from('drop_points').update({ is_active: !p.is_active }).eq('id', p.id)
    load()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Drop Points</h1>
        <button onClick={openAdd} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm">
          + Add Drop Point
        </button>
      </div>

      {loading ? (
        <div className="text-gray-500">Loading...</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 text-left text-sm text-gray-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Address</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">GPS</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {points.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-sm">{p.address || '-'}</td>
                  <td className="px-4 py-3 text-sm">{p.shop_owner_name || '-'}</td>
                  <td className="px-4 py-3 text-sm">{p.shop_owner_phone || '-'}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {p.gps_lat && p.gps_lng ? `${p.gps_lat.toFixed(4)}, ${p.gps_lng.toFixed(4)}` : '-'}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive(p)}
                      className={`text-xs px-2 py-1 rounded-full ${
                        p.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {p.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => openEdit(p)} className="text-blue-600 hover:text-blue-800 text-sm">
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit Drop Point' : 'Add Drop Point'}</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input type="text" required value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <input type="text" value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">GPS Latitude</label>
                  <input type="number" step="any" value={form.gps_lat}
                    onChange={(e) => setForm({ ...form, gps_lat: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">GPS Longitude</label>
                  <input type="number" step="any" value={form.gps_lng}
                    onChange={(e) => setForm({ ...form, gps_lng: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Shop Owner</label>
                  <input type="text" value={form.shop_owner_name}
                    onChange={(e) => setForm({ ...form, shop_owner_name: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Owner Phone</label>
                  <input type="text" value={form.shop_owner_phone}
                    onChange={(e) => setForm({ ...form, shop_owner_phone: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Cancel</button>
                <button type="submit" disabled={saving} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50">
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Drop Point'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

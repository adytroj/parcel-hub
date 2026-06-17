import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Client, DropPoint, Parcel } from '../types/supabase'

export function Clients() {
  const [search, setSearch] = useState('')
  const [clients, setClients] = useState<Client[]>([])
  const [dropPoints, setDropPoints] = useState<DropPoint[]>([])
  const [selected, setSelected] = useState<Client | null>(null)
  const [parcels, setParcels] = useState<Parcel[]>([])
  const [editingNotes, setEditingNotes] = useState(false)
  const [editForm, setEditForm] = useState({ notes: '', tags: '' })

  useEffect(() => {
    supabase.from('drop_points').select('*').order('name').then(({ data }) => data && setDropPoints(data))
  }, [])

  const searchClients = async () => {
    if (!search.trim()) return
    const { data } = await supabase
      .from('clients')
      .select('*')
      .or(`phone_number.ilike.%${search}%,name.ilike.%${search}%`)
      .limit(20)
    if (data) setClients(data)
  }

  const selectClient = async (client: Client) => {
    setSelected(client)
    setEditForm({ notes: client.notes || '', tags: client.tags?.join(', ') || '' })
    const { data } = await supabase
      .from('parcels')
      .select('*')
      .eq('client_phone', client.phone_number)
      .order('created_at', { ascending: false })
      .limit(20)
    if (data) setParcels(data)
  }

  const saveNotes = async () => {
    if (!selected) return
    const tags = editForm.tags.split(',').map((t) => t.trim()).filter(Boolean)
    await supabase.from('clients').update({ notes: editForm.notes, tags }).eq('id', selected.id)
    setSelected({ ...selected, notes: editForm.notes, tags })
    setEditingNotes(false)
    searchClients()
  }

  const dpMap = Object.fromEntries(dropPoints.map((d) => [d.id, d]))

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Client CRM</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex gap-2">
              <input type="text" placeholder="Search by phone or name..." value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && searchClients()}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <button onClick={searchClients} className="bg-blue-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-blue-700">Search</button>
            </div>
          </div>
          <div className="space-y-2">
            {clients.map((c) => (
              <div key={c.id} onClick={() => selectClient(c)}
                className={`bg-white rounded-lg shadow p-4 cursor-pointer hover:bg-gray-50 ${selected?.id === c.id ? 'ring-2 ring-blue-500' : ''}`}>
                <p className="font-medium">{c.name || 'Unknown'}</p>
                <p className="text-sm text-gray-500">{c.phone_number}</p>
                <div className="flex gap-2 mt-1 text-xs text-gray-400">
                  <span>{c.total_orders} orders</span>
                  <span>{c.total_delivered} delivered</span>
                  <span>{c.cancellation_rate.toFixed(1)}% cancel</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-2">
          {selected ? (
            <div className="space-y-4">
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-bold mb-3">{selected.name || 'Unknown'} <span className="text-gray-500 text-sm font-normal">{selected.phone_number}</span></h2>
                <div className="grid grid-cols-4 gap-4 mb-4">
                  <div className="bg-gray-50 rounded p-3 text-center">
                    <p className="text-xl font-bold">{selected.total_orders}</p>
                    <p className="text-xs text-gray-500">Total Orders</p>
                  </div>
                  <div className="bg-gray-50 rounded p-3 text-center">
                    <p className="text-xl font-bold text-green-600">{selected.total_delivered}</p>
                    <p className="text-xs text-gray-500">Delivered</p>
                  </div>
                  <div className="bg-gray-50 rounded p-3 text-center">
                    <p className="text-xl font-bold text-red-600">{selected.total_cancelled}</p>
                    <p className="text-xs text-gray-500">Cancelled</p>
                  </div>
                  <div className="bg-gray-50 rounded p-3 text-center">
                    <p className="text-xl font-bold">{selected.cancellation_rate.toFixed(1)}%</p>
                    <p className="text-xs text-gray-500">Cancel Rate</p>
                  </div>
                </div>
                <div className="text-sm space-y-2">
                  <p><span className="text-gray-500">Preferred drop point:</span> {(selected.preferred_drop_point_id && dpMap[selected.preferred_drop_point_id]?.name) || 'None'}</p>
                  <p><span className="text-gray-500">Last called:</span> {selected.last_called_at ? new Date(selected.last_called_at).toLocaleString() : 'Never'}</p>
                  <p><span className="text-gray-500">Tags:</span> {selected.tags?.length > 0 ? selected.tags.map((t) => (
                    <span key={t} className="inline-block bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full ml-1">{t}</span>
                  )) : 'None'}</p>
                </div>
                {editingNotes ? (
                  <div className="mt-4 space-y-2">
                    <textarea value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm h-20" placeholder="Notes..." />
                    <input type="text" value={editForm.tags} onChange={(e) => setEditForm({ ...editForm, tags: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Tags (comma separated)" />
                    <div className="flex gap-2">
                      <button onClick={saveNotes} className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700">Save</button>
                      <button onClick={() => setEditingNotes(false)} className="px-4 py-2 border rounded text-sm">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => setEditingNotes(true)} className="mt-4 text-blue-600 hover:text-blue-800 text-sm">Edit Notes & Tags</button>
                )}
              </div>
              <div className="bg-white rounded-lg shadow">
                <div className="p-4 border-b font-medium">Recent Parcels</div>
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left">Barcode</th>
                      <th className="px-4 py-2 text-left">Status</th>
                      <th className="px-4 py-2 text-right">Price</th>
                      <th className="px-4 py-2 text-left">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {parcels.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50">
                        <td className="px-4 py-2 font-mono">{p.original_barcode}</td>
                        <td className="px-4 py-2">{p.status.replace(/_/g, ' ')}</td>
                        <td className="px-4 py-2 text-right">{(p.price || 0).toFixed(3)}</td>
                        <td className="px-4 py-2 text-gray-500">{new Date(p.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                    {parcels.length === 0 && <tr><td colSpan={4} className="text-center py-8 text-gray-400">No parcels</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow p-8 text-center text-gray-400">Search for a client to view details</div>
          )}
        </div>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Company, DropPoint, ParcelStatusHistory, CallLog } from '../types/supabase'

const STATUS_COLORS: Record<string, string> = {
  awaiting_call: 'bg-yellow-100 text-yellow-700',
  call_in_progress: 'bg-blue-100 text-blue-700',
  no_answer: 'bg-orange-100 text-orange-700',
  confirmed: 'bg-green-100 text-green-700',
  refused_by_client: 'bg-red-100 text-red-700',
  cancelled_by_system: 'bg-gray-100 text-gray-500',
  loaded_to_bucket: 'bg-purple-100 text-purple-700',
  delivered_to_drop_point: 'bg-indigo-100 text-indigo-700',
  awaiting_pickup: 'bg-cyan-100 text-cyan-700',
  picked_up: 'bg-emerald-100 text-emerald-700',
  not_picked_up: 'bg-red-100 text-red-700',
  returned_to_depot: 'bg-gray-100 text-gray-700',
  returned_to_company: 'bg-gray-200 text-gray-400',
}

export function Parcels() {
  const [parcels, setParcels] = useState<any[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [dropPoints, setDropPoints] = useState<DropPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<any>(null)
  const [history, setHistory] = useState<ParcelStatusHistory[]>([])
  const [callLogs, setCallLogs] = useState<CallLog[]>([])
  const [filters, setFilters] = useState({ company_id: '', status: '', search: '' })
  const [page, setPage] = useState(0)
  const pageSize = 50

  const load = async () => {
    setLoading(true)
    let query = supabase.from('parcels').select('*, companies(name, color), drop_points(name)').order('created_at', { ascending: false })
    if (filters.company_id) query = query.eq('company_id', filters.company_id)
    if (filters.status) query = query.eq('status', filters.status)
    if (filters.search) {
      query = query.or(`original_barcode.ilike.%${filters.search}%,client_name.ilike.%${filters.search}%,client_phone.ilike.%${filters.search}%`)
    }
    const { data } = await query.range(page * pageSize, (page + 1) * pageSize - 1)
    if (data) setParcels(data)
    supabase.from('companies').select('*').order('name').then(({ data: d }) => d && setCompanies(d))
    supabase.from('drop_points').select('*').order('name').then(({ data: d }) => d && setDropPoints(d))
    setLoading(false)
  }

  useEffect(() => { load() }, [filters, page])

  const openDetail = async (p: any) => {
    setSelected(p)
    supabase.from('parcel_status_history').select('*').eq('parcel_id', p.id).order('changed_at', { ascending: false }).then(({ data }) => setHistory(data || []))
    supabase.from('call_logs').select('*').eq('parcel_id', p.id).order('call_started_at', { ascending: false }).then(({ data }) => setCallLogs(data || []))
  }

  const overrideStatus = async (newStatus: string) => {
    if (!selected) return
    const note = prompt('Reason for override:')
    if (!note) return
    await supabase.from('parcels').update({ status: newStatus, notes: note }).eq('id', selected.id)
    setSelected(null)
    load()
  }

  const companyMap = Object.fromEntries(companies.map((c) => [c.id, c]))
  const dpMap = Object.fromEntries(dropPoints.map((d) => [d.id, d]))

  const getAge = (createdAt: string) => {
    const diff = Date.now() - new Date(createdAt).getTime()
    const hours = Math.floor(diff / 3600000)
    return hours < 24 ? `${hours}h` : `${Math.floor(hours / 24)}d`
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Parcels</h1>

      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex gap-4 flex-wrap">
          <select value={filters.company_id} onChange={(e) => { setFilters({ ...filters, company_id: e.target.value }); setPage(0) }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id} style={{ borderLeft: `3px solid ${c.color}` }}>{c.name}</option>
            ))}
          </select>
          <select value={filters.status} onChange={(e) => { setFilters({ ...filters, status: e.target.value }); setPage(0) }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
            <option value="">All Statuses</option>
            {Object.keys(STATUS_COLORS).map((s) => (
              <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
            ))}
          </select>
          <input type="text" placeholder="Search barcode, name, phone..." value={filters.search}
            onChange={(e) => { setFilters({ ...filters, search: e.target.value }); setPage(0) }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1 min-w-[200px]" />
        </div>
      </div>

      {loading ? (
        <div className="text-gray-500">Loading...</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 text-left text-sm text-gray-500">
              <tr>
                <th className="px-4 py-3">Barcode</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Drop Point</th>
                <th className="px-4 py-3">Age</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {parcels.map((p) => {
                const company = companyMap[p.company_id]
                return (
                  <tr key={p.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => openDetail(p)}>
                    <td className="px-4 py-3 text-sm font-mono">{p.original_barcode}</td>
                    <td className="px-4 py-3">
                      {company && (
                        <span className="inline-flex items-center gap-1.5 text-sm">
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: company.color }} />
                          {company.name}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm">{p.client_name || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{p.client_phone || '-'}</td>
                    <td className="px-4 py-3 text-sm font-medium">{p.price?.toFixed(3)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full ${STATUS_COLORS[p.status] || 'bg-gray-100'}`}>
                        {p.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{dpMap[p.assigned_drop_point_id]?.name || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{getAge(p.created_at)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <div className="flex justify-between items-center px-4 py-3 border-t">
            <button disabled={page === 0} onClick={() => setPage(page - 1)} className="text-sm text-blue-600 hover:text-blue-800 disabled:text-gray-400">Previous</button>
            <span className="text-sm text-gray-500">Page {page + 1}</span>
            <button onClick={() => setPage(page + 1)} className="text-sm text-blue-600 hover:text-blue-800">Next</button>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 bg-black/50 flex justify-end z-50">
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold">Parcel Detail</h2>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>

            <div className="space-y-4">
              <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-gray-500">Barcode:</span>
                  <span className="font-mono font-medium">{selected.original_barcode}</span>
                  <span className="text-gray-500">Company:</span>
                  <span>{companyMap[selected.company_id]?.name}</span>
                  <span className="text-gray-500">Status:</span>
                  <span className={`text-xs px-2 py-1 rounded-full inline-block w-fit ${STATUS_COLORS[selected.status] || 'bg-gray-100'}`}>
                    {selected.status.replace(/_/g, ' ')}
                  </span>
                  <span className="text-gray-500">Price:</span>
                  <span className="font-medium">{selected.price?.toFixed(3)} DT</span>
                  <span className="text-gray-500">Client:</span>
                  <span>{selected.client_name || '-'}</span>
                  <span className="text-gray-500">Phone:</span>
                  <span>{selected.client_phone || '-'}</span>
                  <span className="text-gray-500">Location:</span>
                  <span>{selected.rough_location || '-'}</span>
                  <span className="text-gray-500">Drop Point:</span>
                  <span>{dpMap[selected.assigned_drop_point_id]?.name || '-'}</span>
                  <span className="text-gray-500">Deadline:</span>
                  <span className={selected.holding_deadline && new Date(selected.holding_deadline) < new Date() ? 'text-red-600 font-medium' : ''}>
                    {selected.holding_deadline ? new Date(selected.holding_deadline).toLocaleString() : '-'}
                  </span>
                  <span className="text-gray-500">Call Attempts:</span>
                  <span>{selected.call_attempt_count}</span>
                  <span className="text-gray-500">Description:</span>
                  <span>{selected.description || '-'}</span>
                </div>
              </div>

              <div>
                <h3 className="font-medium text-sm mb-2">Admin Override</h3>
                <select onChange={(e) => e.target.value && overrideStatus(e.target.value)} defaultValue=""
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                  <option value="" disabled>Change status...</option>
                  {Object.keys(STATUS_COLORS).map((s) => (
                    <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>

              <div>
                <h3 className="font-medium text-sm mb-2">Status History</h3>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {history.map((h) => (
                    <div key={h.id} className="text-xs text-gray-600 bg-gray-50 rounded px-3 py-2">
                      <span className="font-medium">{h.old_status || '—'}</span> → <span className="font-medium">{h.new_status}</span>
                      <span className="text-gray-400 ml-2">{new Date(h.changed_at).toLocaleString()}</span>
                      {h.note && <span className="block text-gray-500 italic mt-0.5">{h.note}</span>}
                    </div>
                  ))}
                  {history.length === 0 && <p className="text-xs text-gray-400">No history</p>}
                </div>
              </div>

              <div>
                <h3 className="font-medium text-sm mb-2">Call Logs</h3>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {callLogs.map((l) => (
                    <div key={l.id} className="text-xs text-gray-600 bg-gray-50 rounded px-3 py-2">
                      <span className="font-medium">{l.outcome || 'unknown'}</span>
                      <span className="text-gray-400 ml-2">{new Date(l.call_started_at).toLocaleString()}</span>
                      {l.call_duration_sec && <span className="text-gray-400 ml-2">({l.call_duration_sec}s)</span>}
                      {l.note && <span className="block text-gray-500 italic">{l.note}</span>}
                    </div>
                  ))}
                  {callLogs.length === 0 && <p className="text-xs text-gray-400">No call logs</p>}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

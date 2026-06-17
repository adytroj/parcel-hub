import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Company } from '../types/supabase'

export function Returns() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [parcels, setParcels] = useState<any[]>([])
  const [selectedCompany, setSelectedCompany] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    supabase.from('companies').select('*').order('name').then(({ data }) => data && setCompanies(data))
    loadAwaiting()
  }, [])

  const loadAwaiting = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('parcels')
      .select('*, companies(name, color), drop_points(name)')
      .in('status', ['not_picked_up', 'refused_by_client', 'cancelled_by_system', 'returned_to_depot'])
      .order('updated_at', { ascending: false })
    setParcels(data || [])
    setLoading(false)
  }

  const filtered = selectedCompany ? parcels.filter((p) => p.company_id === selectedCompany) : parcels
  const depotParcels = filtered.filter((p) => p.status === 'returned_to_depot')
  const awaitingReturn = filtered.filter((p) => p.status !== 'returned_to_depot')

  const generateReturnManifest = (companyId: string) => {
    const comp = companies.find((c) => c.id === companyId)
    const items = parcels.filter((p) => p.company_id === companyId && p.status === 'returned_to_depot')
    if (items.length === 0) { alert('No parcels returned to depot for this company'); return }
    const win = window.open('', '_blank')
    if (win) {
      win.document.write(`<html><head><title>Return Manifest - ${comp?.name}</title>
        <style>body{font-family:monospace;padding:40px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #000;padding:8px;text-align:left}th{background:#eee}h1{font-size:18px}</style>
        </head><body>
        <h1>PARCEL HUB — RETURN MANIFEST</h1>
        <p><strong>Company:</strong> ${comp?.name} &nbsp; <strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
        <p><strong>Total Returns:</strong> ${items.length}</p>
        <table><thead><tr><th>#</th><th>Barcode</th><th>Client</th><th>Reason</th><th>Drop Point</th><th>Original Date</th></tr></thead><tbody>
        ${items.map((p, i) => `<tr><td>${i + 1}</td><td>${p.original_barcode}</td><td>${p.client_name || ''}</td><td>${p.return_reason || p.status}</td><td>${p.drop_points?.name || ''}</td><td>${new Date(p.created_at).toLocaleDateString()}</td></tr>`).join('')}
        </tbody></table>
        </body></html>`)
      win.document.close()
      win.print()
    }
  }

  const markReturned = async (parcelId: string) => {
    await supabase.from('parcels').update({
      status: 'returned_to_company', returned_to_company_at: new Date().toISOString(),
    }).eq('id', parcelId)
    loadAwaiting()
  }

  const markAllReturned = async (companyId: string) => {
    const ids = parcels.filter((p) => p.company_id === companyId && p.status === 'returned_to_depot').map((p) => p.id)
    if (ids.length === 0) return
    await supabase.from('parcels').update({
      status: 'returned_to_company', returned_to_company_at: new Date().toISOString(),
    }).in('id', ids)
    loadAwaiting()
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Returns Management</h1>

      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <select value={selectedCompany} onChange={(e) => setSelectedCompany(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
          <option value="">All Companies</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id} style={{ borderLeft: `3px solid ${c.color}` }}>{c.name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="text-gray-500">Loading...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b font-medium">Awaiting Return</div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Barcode</th>
                  <th className="px-3 py-2 text-left">Company</th>
                  <th className="px-3 py-2 text-left">Reason</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {awaitingReturn.slice(0, 20).map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 font-mono">{p.original_barcode}</td>
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.companies?.color }} />
                        {p.companies?.name}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-gray-500">{p.return_reason || p.status?.replace(/_/g, ' ')}</td>
                    <td className="px-3 py-2">
                      <button onClick={() => markReturned(p.id)} className="text-blue-600 hover:text-blue-800 text-xs">
                        Returned to Company
                      </button>
                    </td>
                  </tr>
                ))}
                {awaitingReturn.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">No parcels awaiting return</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b font-medium">Returned to Depot (awaiting company handoff)</div>
            {depotParcels.length > 0 && (
              <div className="px-4 py-2 border-b bg-gray-50 flex justify-between items-center">
                <span className="text-sm text-gray-600">{depotParcels.length} parcels</span>
                {selectedCompany && (
                  <button onClick={() => markAllReturned(selectedCompany)}
                    className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700">
                    Return All to Company
                  </button>
                )}
              </div>
            )}
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Barcode</th>
                  <th className="px-3 py-2 text-left">Company</th>
                  <th className="px-3 py-2 text-left">Client</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {depotParcels.slice(0, 20).map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 font-mono">{p.original_barcode}</td>
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.companies?.color }} />
                        {p.companies?.name}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-gray-500">{p.client_name || '-'}</td>
                    <td className="px-3 py-2">
                      <button onClick={() => markReturned(p.id)} className="text-blue-600 hover:text-blue-800 text-xs">
                        Mark Returned
                      </button>
                    </td>
                  </tr>
                ))}
                {depotParcels.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">No parcels at depot</td></tr>
                )}
              </tbody>
            </table>
            {depotParcels.length > 0 && (
              <div className="p-3 border-t">
                <button onClick={() => generateReturnManifest(selectedCompany || companies[0]?.id)}
                  className="text-blue-600 hover:text-blue-800 text-sm">
                  Generate Return Manifest PDF
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

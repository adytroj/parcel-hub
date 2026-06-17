import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { DropPoint } from '../types/supabase'

export function DeliveryManifest() {
  const [dropPoints, setDropPoints] = useState<DropPoint[]>([])
  const [selectedDp, setSelectedDp] = useState('')
  const [parcels, setParcels] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [existing, setExisting] = useState<any[]>([])

  useEffect(() => {
    supabase.from('drop_points').select('*').eq('is_active', true).order('name').then(({ data }) => data && setDropPoints(data))
  }, [])

  const loadParcels = async (dpId: string) => {
    if (!dpId) return
    setSelectedDp(dpId)
    setLoading(true)
    const { data } = await supabase
      .from('parcels')
      .select('*, companies(name, color)')
      .eq('assigned_drop_point_id', dpId)
      .eq('status', 'confirmed')
      .is('delivery_manifest_id', null)
      .order('original_barcode')
    if (data) setParcels(data)
    const { data: ex } = await supabase
      .from('delivery_manifests')
      .select('*, drop_points(name)')
      .eq('drop_point_id', dpId)
      .order('created_at', { ascending: false })
      .limit(10)
    setExisting(ex || [])
    setLoading(false)
  }

  const generateManifest = async () => {
    if (parcels.length === 0) return
    const totalValue = parcels.reduce((s, p) => s + (p.price || 0), 0)
    const { data: manifest } = await supabase.from('delivery_manifests').insert({
      drop_point_id: selectedDp, delivery_date: new Date().toISOString().split('T')[0],
      total_parcels: parcels.length, total_value: totalValue, printed: false,
    }).select().single()
    if (!manifest) return
    await supabase.from('parcels').update({ delivery_manifest_id: manifest.id, status: 'loaded_to_bucket' })
      .in('id', parcels.map((p) => p.id))
    const win = window.open('', '_blank')
    if (win) {
      win.document.write(`<html><head><title>Delivery Manifest - ${dropPoints.find(d => d.id === selectedDp)?.name}</title>
        <style>body{font-family:monospace;padding:40px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #000;padding:8px;text-align:left}th{background:#eee}h1{font-size:18px}</style>
        </head><body>
        <h1>PARCEL HUB — DELIVERY MANIFEST</h1>
        <p><strong>Drop Point:</strong> ${dropPoints.find(d => d.id === selectedDp)?.name} &nbsp; <strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
        <p><strong>Total Parcels:</strong> ${parcels.length} &nbsp; <strong>Total Value:</strong> ${totalValue.toFixed(3)} DT</p>
        <table><thead><tr><th>#</th><th>Barcode</th><th>Client</th><th>Phone</th><th>Price</th><th>✓</th></tr></thead><tbody>
        ${parcels.map((p, i) => `<tr><td>${i + 1}</td><td>${p.original_barcode}</td><td>${p.client_name || ''}</td><td>${p.client_phone || ''}</td><td>${(p.price || 0).toFixed(3)}</td><td>○</td></tr>`).join('')}
        </tbody></table>
        <br/><br/><p>Driver Signature: ____________________ &nbsp; Shop Owner: ____________________</p>
        </body></html>`)
      win.document.close()
      win.print()
    }
    loadParcels(selectedDp)
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Delivery Manifest Generator</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-lg shadow p-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Drop Point</label>
            <select value={selectedDp} onChange={(e) => loadParcels(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
              <option value="">-- Select --</option>
              {dropPoints.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          {existing.length > 0 && (
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="text-sm font-medium mb-2">Previous Manifests</h3>
              <div className="space-y-2 text-sm">
                {existing.map((m) => (
                  <div key={m.id} className="bg-gray-50 rounded px-3 py-2">
                    <span className="font-medium">{m.drop_points?.name}</span>
                    <span className="text-gray-500 ml-2">{new Date(m.delivery_date).toLocaleDateString()}</span>
                    <span className={`ml-2 text-xs ${m.printed ? 'text-green-600' : 'text-orange-600'}`}>
                      {m.printed ? 'Printed' : 'Not printed'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="lg:col-span-2">
          {loading ? (
            <div className="text-gray-500">Loading...</div>
          ) : selectedDp ? (
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b flex justify-between items-center">
                <div>
                  <h2 className="font-medium">{parcels.length} parcels ready</h2>
                  <p className="text-sm text-gray-500">
                    Total value: {parcels.reduce((s, p) => s + (p.price || 0), 0).toFixed(3)} DT
                  </p>
                </div>
                <button onClick={generateManifest} disabled={parcels.length === 0}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
                  Generate & Print
                </button>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left">Barcode</th>
                    <th className="px-4 py-2 text-left">Company</th>
                    <th className="px-4 py-2 text-left">Client</th>
                    <th className="px-4 py-2 text-left">Phone</th>
                    <th className="px-4 py-2 text-right">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {parcels.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2 font-mono">{p.original_barcode}</td>
                      <td className="px-4 py-2">
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.companies?.color }} />
                          {p.companies?.name}
                        </span>
                      </td>
                      <td className="px-4 py-2">{p.client_name || '-'}</td>
                      <td className="px-4 py-2 text-gray-500">{p.client_phone || '-'}</td>
                      <td className="px-4 py-2 text-right">{(p.price || 0).toFixed(3)}</td>
                    </tr>
                  ))}
                  {parcels.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No confirmed parcels for this drop point</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow p-8 text-center text-gray-400">Select a drop point to see parcels</div>
          )}
        </div>
      </div>
    </div>
  )
}

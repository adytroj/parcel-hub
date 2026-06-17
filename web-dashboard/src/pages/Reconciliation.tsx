import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { DropPoint, Transaction } from '../types/supabase'

export function Reconciliation() {
  const [dropPoints, setDropPoints] = useState<DropPoint[]>([])
  const [selectedDp, setSelectedDp] = useState('')
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    supabase.from('drop_points').select('*').eq('is_active', true).order('name').then(({ data }) => data && setDropPoints(data))
  }, [])

  const load = async (dpId: string) => {
    setSelectedDp(dpId)
    if (!dpId) return
    setLoading(true)
    const { data } = await supabase
      .from('transactions')
      .select('*, drop_points(name)')
      .eq('drop_point_id', dpId)
      .order('transaction_date', { ascending: false })
      .limit(50)
    setTransactions(data || [])
    setLoading(false)
  }

  const unsettled = transactions.filter((t) => !t.is_settled)
  const shortage = transactions.reduce((s, t) => s + (t.shortage || 0), 0)

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Reconciliation</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-lg shadow p-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Drop Point</label>
            <select value={selectedDp} onChange={(e) => load(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
              <option value="">-- Select --</option>
              {dropPoints.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          {selectedDp && (
            <div className="bg-white rounded-lg shadow p-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Unsettled:</span>
                <span className="font-medium text-orange-600">{unsettled.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Cumulative shortage:</span>
                <span className={`font-medium ${shortage > 50 ? 'text-red-600' : shortage > 20 ? 'text-yellow-600' : 'text-green-600'}`}>
                  {shortage.toFixed(3)} DT
                </span>
              </div>
            </div>
          )}
        </div>
        <div className="lg:col-span-2">
          {loading ? (
            <div className="text-gray-500">Loading...</div>
          ) : selectedDp ? (
            <div className="bg-white rounded-lg shadow">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left">Date</th>
                    <th className="px-4 py-3 text-right">Expected</th>
                    <th className="px-4 py-3 text-right">Collected</th>
                    <th className="px-4 py-3 text-right">Shortage</th>
                    <th className="px-4 py-3 text-right">Commission</th>
                    <th className="px-4 py-3 text-center">Sold</th>
                    <th className="px-4 py-3 text-center">Remaining</th>
                    <th className="px-4 py-3 text-center">Settled</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {transactions.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">{new Date(t.transaction_date).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-right">{t.expected_amount.toFixed(3)}</td>
                      <td className="px-4 py-3 text-right">{t.collected_amount.toFixed(3)}</td>
                      <td className={`px-4 py-3 text-right ${t.shortage > 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {t.shortage.toFixed(3)}
                      </td>
                      <td className="px-4 py-3 text-right">{t.commission_earned.toFixed(3)}</td>
                      <td className="px-4 py-3 text-center">{t.parcels_sold}</td>
                      <td className="px-4 py-3 text-center">{t.parcels_remaining}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`text-xs px-2 py-1 rounded-full ${t.is_settled ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                          {t.is_settled ? 'Settled' : 'Pending'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {transactions.length === 0 && (
                    <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">No transactions for this drop point</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow p-8 text-center text-gray-400">Select a drop point</div>
          )}
        </div>
      </div>
    </div>
  )
}

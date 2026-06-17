import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { DropPoint } from '../types/supabase'

export function Financial() {
  const [transactions, setTransactions] = useState<any[]>([])
  const [commissions, setCommissions] = useState<any[]>([])
  const [payables, setPayables] = useState<any[]>([])
  const [dropPoints, setDropPoints] = useState<DropPoint[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      supabase.from('transactions').select('*, drop_points(name)').order('transaction_date', { ascending: false }).limit(30),
      supabase.from('shop_commissions').select('*, drop_points(name)').order('week_start', { ascending: false }).limit(30),
      supabase.from('company_payables').select('*, companies(name)').order('created_at', { ascending: false }).limit(30),
      supabase.from('drop_points').select('*'),
    ]).then(([t, c, p, dp]) => {
      if (t.data) setTransactions(t.data)
      if (c.data) setCommissions(c.data)
      if (p.data) setPayables(p.data)
      if (dp.data) setDropPoints(dp.data)
      setLoading(false)
    })
  }, [])

  const todayTotal = transactions
    .filter((t) => new Date(t.transaction_date).toDateString() === new Date().toDateString())
  const collectedToday = todayTotal.reduce((s, t) => s + (t.collected_amount || 0), 0)

  const dpShortage = dropPoints.map((dp) => {
    const shortage = transactions
      .filter((t) => t.drop_point_id === dp.id)
      .reduce((s, t) => s + (t.shortage || 0), 0)
    return { ...dp, shortage }
  })

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Financial Dashboard</h1>

      {loading ? (
        <div className="text-gray-500">Loading...</div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm text-gray-500">Collected Today</p>
              <p className="text-2xl font-bold">{collectedToday.toFixed(3)} DT</p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm text-gray-500">Active Commissions</p>
              <p className="text-2xl font-bold">{commissions.filter((c) => !c.is_paid).length}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm text-gray-500">Unsettled Payables</p>
              <p className="text-2xl font-bold">{payables.filter((p) => !p.is_settled).length}</p>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b font-medium">Recent Transactions</div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left">Date</th>
                  <th className="px-4 py-2 text-left">Drop Point</th>
                  <th className="px-4 py-2 text-right">Expected</th>
                  <th className="px-4 py-2 text-right">Collected</th>
                  <th className="px-4 py-2 text-right">Shortage</th>
                  <th className="px-4 py-2 text-right">Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {transactions.map((t) => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2">{new Date(t.transaction_date).toLocaleDateString()}</td>
                    <td className="px-4 py-2">{t.drop_points?.name}</td>
                    <td className="px-4 py-2 text-right">{t.expected_amount.toFixed(3)}</td>
                    <td className="px-4 py-2 text-right">{t.collected_amount.toFixed(3)}</td>
                    <td className={`px-4 py-2 text-right ${t.shortage > 0 ? 'text-red-600' : ''}`}>{t.shortage.toFixed(3)}</td>
                    <td className="px-4 py-2 text-right">{t.commission_earned.toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b font-medium">Shop Commissions</div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left">Drop Point</th>
                    <th className="px-4 py-2 text-left">Week</th>
                    <th className="px-4 py-2 text-right">Parcels</th>
                    <th className="px-4 py-2 text-right">Commission</th>
                    <th className="px-4 py-2 text-center">Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {commissions.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2">{c.drop_points?.name}</td>
                      <td className="px-4 py-2 text-gray-500">{new Date(c.week_start).toLocaleDateString()}</td>
                      <td className="px-4 py-2 text-right">{c.parcels_delivered}</td>
                      <td className="px-4 py-2 text-right">{c.total_commission.toFixed(3)}</td>
                      <td className="px-4 py-2 text-center">
                        <span className={`text-xs px-2 py-1 rounded-full ${c.is_paid ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                          {c.is_paid ? 'Paid' : 'Due'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b font-medium">Shop Debt Tracker</div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left">Drop Point</th>
                    <th className="px-4 py-2 text-right">Cumulative Shortage</th>
                    <th className="px-4 py-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {dpShortage.filter((d) => d.shortage > 0).sort((a, b) => b.shortage - a.shortage).map((dp) => (
                    <tr key={dp.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2">{dp.name}</td>
                      <td className="px-4 py-2 text-right font-medium">{dp.shortage.toFixed(3)} DT</td>
                      <td className="px-4 py-2 text-center">
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          dp.shortage > 50 ? 'bg-red-100 text-red-700' :
                          dp.shortage > 20 ? 'bg-yellow-100 text-yellow-700' :
                          'bg-green-100 text-green-700'
                        }`}>
                          {dp.shortage > 50 ? 'Critical' : dp.shortage > 20 ? 'Warning' : 'OK'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {dpShortage.filter((d) => d.shortage > 0).length === 0 && (
                    <tr><td colSpan={3} className="px-4 py-8 text-center text-gray-400">No debts</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

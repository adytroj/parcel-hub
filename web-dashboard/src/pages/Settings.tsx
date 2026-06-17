import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const DEFAULT_SETTINGS = {
  holding_period_hours: 72,
  max_call_attempts_per_day: 5,
  call_retry_interval_hours: 2,
  max_hold_extension_days: 7,
  commission_rate: 1.000,
  debt_threshold: 50,
}

export function Settings() {
  const [form, setForm] = useState(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    supabase.from('settings').select('*').single().then(({ data }) => {
      if (data) {
        setForm({ ...DEFAULT_SETTINGS, ...data })
      }
      setLoading(false)
    })
  }, [])

  const handleSave = async () => {
    setSaving(true)
    const { data: existing } = await supabase.from('settings').select('id').single()
    if (existing) {
      await supabase.from('settings').update(form).eq('id', existing.id)
    } else {
      await supabase.from('settings').insert(form)
    }
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      {loading ? (
        <div className="text-gray-500">Loading...</div>
      ) : (
        <div className="bg-white rounded-lg shadow p-6 max-w-lg space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Default Holding Period (hours)</label>
            <input type="number" value={form.holding_period_hours}
              onChange={(e) => setForm({ ...form, holding_period_hours: parseInt(e.target.value) || 72 })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Max Call Attempts / Day</label>
            <input type="number" value={form.max_call_attempts_per_day}
              onChange={(e) => setForm({ ...form, max_call_attempts_per_day: parseInt(e.target.value) || 5 })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Call Retry Interval (hours)</label>
            <input type="number" value={form.call_retry_interval_hours}
              onChange={(e) => setForm({ ...form, call_retry_interval_hours: parseInt(e.target.value) || 2 })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Max Hold Extension (days)</label>
            <input type="number" value={form.max_hold_extension_days}
              onChange={(e) => setForm({ ...form, max_hold_extension_days: parseInt(e.target.value) || 7 })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Commission Rate (DT per parcel)</label>
            <input type="number" step="0.001" value={form.commission_rate}
              onChange={(e) => setForm({ ...form, commission_rate: parseFloat(e.target.value) || 1 })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Debt Warning Threshold (DT)</label>
            <input type="number" value={form.debt_threshold}
              onChange={(e) => setForm({ ...form, debt_threshold: parseInt(e.target.value) || 50 })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="pt-2">
            <button onClick={handleSave} disabled={saving}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50">
              {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Settings'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

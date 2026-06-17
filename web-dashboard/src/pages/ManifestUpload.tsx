import { useEffect, useState, useRef } from 'react'
import { supabase } from '../lib/supabase'
import type { Company } from '../types/supabase'

interface ParsedRow {
  barcode: string
  expediteur_name: string
  expediteur_phone: string
  client_name: string
  client_phone: string
  rough_location: string
  price: string
  description: string
}

const STANDARD_COLUMNS = ['barcode', 'expediteur_name', 'expediteur_phone', 'client_name', 'client_phone', 'rough_location', 'price', 'description']

export function ManifestUpload() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [companyId, setCompanyId] = useState('')
  const [rows, setRows] = useState<ParsedRow[]>([])
  const [fileName, setFileName] = useState('')
  const [step, setStep] = useState<'select' | 'upload' | 'mapping' | 'preview' | 'manual'>('select')
  const [mapping, setMapping] = useState<Record<string, string>>({})
  const [fileHeaders, setFileHeaders] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [manualForm, setManualForm] = useState<ParsedRow>({
    barcode: '', expediteur_name: '', expediteur_phone: '',
    client_name: '', client_phone: '', rough_location: '', price: '', description: '',
  })
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    supabase.from('companies').select('*').eq('is_active', true).order('name').then(({ data }) => {
      if (data) setCompanies(data)
    })
  }, [])

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    const text = await file.text()
    const lines = text.split('\n').filter(Boolean)
    if (lines.length < 2) { alert('File is empty or invalid'); return }
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase())
    setFileHeaders(headers)
    const isStandard = STANDARD_COLUMNS.every((c) => headers.includes(c))
    if (isStandard) {
      setMapping(Object.fromEntries(STANDARD_COLUMNS.map((c) => [c, c])))
      parseRows(lines, Object.fromEntries(STANDARD_COLUMNS.map((c) => [c, c])))
      setStep('preview')
    } else {
      setMapping({})
      setStep('mapping')
    }
  }

  const parseRows = (lines: string[], map: Record<string, string>) => {
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase())
    const parsed: ParsedRow[] = []
    for (let i = 1; i < lines.length; i++) {
      const vals = lines[i].split(',').map((v) => v.trim())
      const row: ParsedRow = { barcode: '', expediteur_name: '', expediteur_phone: '', client_name: '', client_phone: '', rough_location: '', price: '', description: '' }
      for (const [stdCol, fileCol] of Object.entries(map)) {
        const idx = headers.indexOf(fileCol)
        if (idx >= 0 && vals[idx]) (row as any)[stdCol] = vals[idx]
      }
      if (row.barcode && row.client_name) parsed.push(row)
    }
    setRows(parsed)
  }

  const applyMapping = () => {
    const lines = (fileInput.current?.files?.[0] ? fileInput.current.files[0] as any : null) as string
    if (!lines) return
    parseRows(fileName ? [''] : [], mapping)
    setStep('preview')
  }

  const confirmUpload = async () => {
    if (!companyId) { alert('Select a company'); return }
    setSaving(true)
    const totalValue = rows.reduce((sum, r) => sum + (parseFloat(r.price) || 0), 0)
    const { data: manifest } = await supabase.from('manifests').insert({
      company_id: companyId, file_name: fileName, total_parcels: rows.length, total_value: totalValue, status: 'active',
    }).select().single()
    if (!manifest) { alert('Failed to create manifest'); setSaving(false); return }
    const parcels = rows.map((r) => ({
      manifest_id: manifest.id, company_id: companyId, original_barcode: r.barcode,
      expediteur_name: r.expediteur_name || null, expediteur_phone: r.expediteur_phone || null,
      client_name: r.client_name, client_phone: r.client_phone,
      rough_location: r.rough_location, price: parseFloat(r.price) || 0,
      description: r.description || null, status: 'awaiting_call',
    }))
    const { error } = await supabase.from('parcels').insert(parcels)
    if (error) { alert('Error inserting parcels: ' + error.message); setSaving(false); return }
    setSaving(false)
    setStep('select')
    setRows([])
    setFileName('')
    alert(`Uploaded ${rows.length} parcels successfully!`)
  }

  const addManualRow = async () => {
    if (!companyId || !manualForm.barcode || !manualForm.client_name) { alert('Barcode and client name required'); return }
    setSaving(true)
    const { data: manifest } = await supabase.from('manifests').insert({
      company_id: companyId, file_name: 'manual_entry', total_parcels: 1,
      total_value: parseFloat(manualForm.price) || 0, status: 'active',
    }).select().single()
    if (!manifest) { setSaving(false); return }
    await supabase.from('parcels').insert({
      manifest_id: manifest.id, company_id: companyId, original_barcode: manualForm.barcode,
      expediteur_name: manualForm.expediteur_name || null, expediteur_phone: manualForm.expediteur_phone || null,
      client_name: manualForm.client_name, client_phone: manualForm.client_phone,
      rough_location: manualForm.rough_location, price: parseFloat(manualForm.price) || 0,
      description: manualForm.description || null, status: 'awaiting_call',
    })
    setSaving(false)
    setManualForm({ barcode: '', expediteur_name: '', expediteur_phone: '', client_name: '', client_phone: '', rough_location: '', price: '', description: '' })
    alert('Parcel added!')
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Manifest Upload</h1>

      <div className="bg-white rounded-lg shadow p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Select Company</label>
          <select value={companyId} onChange={(e) => setCompanyId(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">-- Select --</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="flex gap-3">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Upload CSV/XLSX</label>
            <input ref={fileInput} type="file" accept=".csv,.xlsx,.xls" onChange={handleFile}
              className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
            {rows.length > 0 && step === 'preview' && (
              <p className="text-sm text-gray-500 mt-1">{rows.length} parcels parsed</p>
            )}
          </div>
          <div className="flex items-end">
            <button onClick={() => setStep('manual')} className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50">
              Enter Manually
            </button>
          </div>
        </div>

        {step === 'mapping' && (
          <div className="border rounded-lg p-4 space-y-3">
            <h3 className="font-medium">Map Columns</h3>
            <p className="text-sm text-gray-500">Map file columns to standard fields:</p>
            {STANDARD_COLUMNS.map((col) => (
              <div key={col} className="grid grid-cols-2 gap-2 items-center">
                <span className="text-sm font-medium capitalize">{col.replace(/_/g, ' ')}</span>
                <select value={mapping[col] || ''} onChange={(e) => setMapping({ ...mapping, [col]: e.target.value })}
                  className="border border-gray-300 rounded px-2 py-1 text-sm">
                  <option value="">-- skip --</option>
                  {fileHeaders.map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            ))}
            <button onClick={applyMapping} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
              Apply Mapping
            </button>
          </div>
        )}

        {step === 'preview' && rows.length > 0 && (
          <div>
            <h3 className="font-medium mb-2">Preview ({rows.length} rows)</h3>
            <div className="max-h-60 overflow-y-auto border rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-3 py-2 text-left">Barcode</th>
                    <th className="px-3 py-2 text-left">Client</th>
                    <th className="px-3 py-2 text-left">Phone</th>
                    <th className="px-3 py-2 text-left">Location</th>
                    <th className="px-3 py-2 text-right">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rows.slice(0, 20).map((r, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-3 py-2">{r.barcode}</td>
                      <td className="px-3 py-2">{r.client_name}</td>
                      <td className="px-3 py-2">{r.client_phone}</td>
                      <td className="px-3 py-2">{r.rough_location}</td>
                      <td className="px-3 py-2 text-right">{r.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex justify-end gap-3">
              <button onClick={() => setStep('select')} className="px-4 py-2 border border-gray-300 rounded-lg text-sm">Cancel</button>
              <button onClick={confirmUpload} disabled={saving || !companyId}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
                {saving ? 'Uploading...' : `Upload ${rows.length} Parcels`}
              </button>
            </div>
          </div>
        )}

        {step === 'manual' && (
          <div className="border rounded-lg p-4 space-y-4">
            <h3 className="font-medium">Manual Entry</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Barcode *</label>
                <input type="text" value={manualForm.barcode}
                  onChange={(e) => setManualForm({ ...manualForm, barcode: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Price</label>
                <input type="text" value={manualForm.price}
                  onChange={(e) => setManualForm({ ...manualForm, price: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Client Name *</label>
                <input type="text" value={manualForm.client_name}
                  onChange={(e) => setManualForm({ ...manualForm, client_name: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Client Phone</label>
                <input type="text" value={manualForm.client_phone}
                  onChange={(e) => setManualForm({ ...manualForm, client_phone: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Expediteur Name</label>
                <input type="text" value={manualForm.expediteur_name}
                  onChange={(e) => setManualForm({ ...manualForm, expediteur_name: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Expediteur Phone</label>
                <input type="text" value={manualForm.expediteur_phone}
                  onChange={(e) => setManualForm({ ...manualForm, expediteur_phone: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="col-span-2">
                <label className="block text-sm text-gray-600 mb-1">Rough Location</label>
                <input type="text" value={manualForm.rough_location}
                  onChange={(e) => setManualForm({ ...manualForm, rough_location: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="col-span-2">
                <label className="block text-sm text-gray-600 mb-1">Description</label>
                <input type="text" value={manualForm.description}
                  onChange={(e) => setManualForm({ ...manualForm, description: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setStep('select')} className="px-4 py-2 border border-gray-300 rounded-lg text-sm">Done</button>
              <button onClick={addManualRow} disabled={saving}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
                {saving ? 'Saving...' : 'Save & Add Another'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

# Module: Barcode Handling & Duplicate Resolution

## The Core Problem
Multiple companies may use the same barcode numbering system. Barcode
"12345" could exist in Company A's manifest AND Company B's manifest
simultaneously. The system must never confuse them.

## Strategy

### At Upload Time
- When a manifest is uploaded, the system checks every barcode against
  ALL other active manifests.
- If a barcode exists in another company's active manifest:
  `is_duplicate_flagged = true` on the parcel record.
- A warning is shown to the admin during upload preview.

### At Scan Time (Scanner App)
- Employee selects a company context BEFORE scanning.
- The scanner queries: `SELECT * FROM parcels WHERE company_id = [selected]
  AND original_barcode = [scanned] AND status IN ('awaiting_call',
  'confirmed', 'loaded_to_bucket')`.
- **Found**: Proceed normally.
- **Not found for selected company, but found for another company**:
  Show popup:
  ```
  ⚠️ Duplicate Barcode Detected
  Barcode 12345 is not in [Company A]'s manifest.
  It was found in:
  🔵 [Company B] — Manifest dated 2024-01-15
  🟢 [Company C] — Manifest dated 2024-01-15
  Which company does this parcel belong to?
  [Company B] [Company C]
  ```
  Employee taps one → system re-queries with that company → proceeds.
  Resolution is saved to `duplicate_resolutions` (barcode + date +
  resolved_company_id) so subsequent scans of the same barcode today
  auto-resolve.

- **Not found anywhere**: Red error. "Barcode 12345 not found in any
  active manifest." Options: [Manual Entry] [Retry].

### At Reconciliation (Scanner App — Return Scan)
- No company pre-selection (returns come from mixed drop points).
- Scanner queries ALL companies' active parcels.
- If barcode matches only one company → proceed, show company color.
- If barcode matches multiple companies → popup to select.
- Check `duplicate_resolutions` for today first → auto-resolve if found.

## duplicate_resolutions Table
```sql
CREATE TABLE duplicate_resolutions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  barcode TEXT NOT NULL,
  resolved_company_id UUID REFERENCES companies(id),
  resolved_by UUID REFERENCES employees(id),
  resolved_at DATE DEFAULT CURRENT_DATE,
  parcel_id UUID REFERENCES parcels(id),
  UNIQUE(barcode, resolved_at)
);
```

- Resolutions are daily (reset each day).
- The UNIQUE constraint on (barcode, resolved_at) means a barcode resolves
  to one company per day.
- If the same barcode appears tomorrow, it will be re-evaluated.

## Internal Tracking Code (Conceptual)
For internal logic and logging, use the composite key:
`{company_short_name}-{barcode}`. Example: `CompA-12345`.

This is NOT stored as a column but constructed in app logic when needed
for display or logging.

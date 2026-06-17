# Module: Sorting & Bucket Loading

## Purpose
At the depot, after calling and confirming, employees scan parcels into
physical buckets — one bucket per drop point per delivery run.

## Database Tables
- `buckets`
- `parcels` (status update + `bucket_id` assignment)

## Bucket Creation

- A bucket is created when an employee selects a drop point in the Scanner
  App's "Scan to Bucket" screen.
- Query: `SELECT * FROM buckets WHERE drop_point_id = [selected] AND
  manifest_date = today AND is_return_bucket = false`.
- If exists → use it. If not → create new.

## Sorting Flow

1. Employee opens Scanner App → "Scan to Bucket."
2. Selects company (colored button grid).
3. Selects drop point (searchable list).
4. App loads/creates bucket for today + that drop point.
5. Employee scans each parcel:
   - Barcode validated against selected company's active manifests.
   - Parcel must have `status = 'confirmed'` (drop point assigned).
     - If `status = 'awaiting_call'` → warning "Not yet called. Override?"
     - If `status = 'no_answer'` → warning "No answer yet. Override?"
   - On success: `parcels.status = 'loaded_to_bucket'`,
     `parcels.bucket_id = [bucket id]`.
6. Employee repeats for all parcels for that drop point.
7. Multiple companies' parcels can go in the same bucket (same drop point).

## Bucket Label

Physical label written on the bucket:
```
[Drop Point Name] — [Date]
Parcels: [N] — Total Value: [V] DT
Companies: [A, B, C]
```

## Multiple Buckets Same Day

If a drop point receives two delivery runs in one day (morning + afternoon):
- Two separate `buckets` records are created with same `drop_point_id`
  and `manifest_date` but different `created_at`.
- Distinguish by `created_at` timestamp or a `label` field ("Run 1", "Run 2").
- During reconciliation, the scanner app shows all active buckets for that
  drop point combined.

## Return Buckets

- `is_return_bucket = true`.
- `company_id` is set (one return bucket per company).
- Used when scanning returned parcels at depot.
- Label: "RETURN — [Company Name] — [Date]".

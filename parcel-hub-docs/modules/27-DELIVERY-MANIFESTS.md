# Module: Delivery Manifests (Runsheets)

## Purpose
Generate printable PDF runsheets for each drop point delivery. Given to
the shop owner as a reference for which parcels are in the bucket.

## Database Tables
- `delivery_manifests`
- `parcels` (linked via `delivery_manifest_id`)

## Generation Flow (Web Dashboard)

1. Admin navigates to "Delivery Manifest Generator."
2. Selects drop point.
3. App auto-populates list: all parcels with
   `assigned_drop_point_id = [selected]` AND `status = 'loaded_to_bucket'`
   AND `delivery_manifest_id IS NULL`.
4. Admin reviews the list. Can remove parcels (if not actually loaded).
5. Admin clicks "Generate PDF."
6. App:
   - Creates `delivery_manifests` record (driver_id, drop_point_id,
     delivery_date = today, total_parcels, total_value, printed = false).
   - Updates all listed parcels: `delivery_manifest_id = [new id]`.
   - Generates PDF using @react-pdf/renderer.
7. Admin prints the PDF.
8. Admin clicks "Mark as Printed" → `printed = true`.

## PDF Content
```
┌──────────────────────────────────────────────┐
│ PARCEL HUB — DELIVERY MANIFEST               │
│                                              │
│ Drop Point: [Name]      Date: [DD/MM/YYYY]   │
│ Total Parcels: [N]      Total Value: [V] DT  │
│                                              │
├────┬────────────┬─────────────┬──────────┬───────┬───┤
│ #  │ Barcode    │ Client Name │ Phone    │ Price │ ✓ │
├────┼────────────┼─────────────┼──────────┼───────┼───┤
│ 1  │1234567890  │Ahmed Ben    │55 123 456│25.000 │ ○ │
│ 2  │1234567891  │Sami Trabelsi│55 445 566│32.500 │ ○ │
│ ...│            │             │          │       │   │
├────┴────────────┴─────────────┴──────────┴───────┴───┤
│ Total: [N] parcels — [V] DT                          │
│                                                      │
│ Driver Signature: ______________                     │
│ Shop Owner Signature: ______________                 │
└──────────────────────────────────────────────────────┘
```

- The ✓ column is an empty circle (○) for the shop owner to mark when a
  parcel is picked up/sold.
- If a parcel is prepaid (price = 0 or marked prepaid), the price column
  shows "PREPAID" instead of amount.

## Multiple Companies in Same Runsheets

A runsheet for one drop point may contain parcels from multiple companies.
They are listed together but each row has a small colored dot indicating
the company.

# Module: Drop Point Reconciliation

## Purpose
When the driver returns to a drop point, they scan leftover parcels to
determine which were sold, calculate cash owed, and collect payment.

## Database Tables
- `parcels` (status update)
- `transactions`
- `shop_commissions`

## Reconciliation Flow (Scanner App)

1. Driver opens "Reconcile Drop Point."
2. Selects drop point.
3. App loads ALL active parcels for this drop point:
   ```sql
   SELECT * FROM parcels
   WHERE assigned_drop_point_id = [selected]
     AND status IN ('delivered_to_drop_point', 'awaiting_pickup')
   ORDER BY company_id, original_barcode;
   ```
4. App shows summary:
   "Drop Point X — 15 active parcels — Total value: 225 DT"
   List of all parcels (barcode, client, price, company color).
5. Driver scans each parcel still in the bin(s):
   - On scan: parcel marked as "remaining" (local state, no DB change yet).
   - If barcode not in this drop point's list: red warning.
6. Live calculation (updates with each scan):
   ```
   Remaining: 8 parcels — Value: 80 DT
   Sold: 7 parcels — Value: 145 DT
   ────────────────────────────────
   Cash to collect: 145 DT
   Commission (7 × 1 DT): 7 DT
   ```
7. Driver collects cash from shop owner.
8. Driver enters "Amount collected":
   - If equals expected → green. "✓ Full collection."
   - If less than expected → red. "Shortage: [X] DT. Reason: [dropdown]"
     Reasons: "Spent money" / "Will pay tomorrow" / "Discrepancy" / "Other"
9. Driver taps "Confirm Reconciliation."

## On Confirm

- Parcels NOT scanned (not in remaining list) → status = `picked_up`.
- Parcels scanned (remaining) → status stays `delivered_to_drop_point`
  (they stay in the shop for another day).
- Create `transactions` record:
  - `drop_point_id`, `transaction_date = today`
  - `expected_amount = [sold total]`
  - `collected_amount = [entered]`
  - `shortage = expected - collected`
  - `commission_earned = sold_count × 1`
  - `parcels_sold = [sold count]`
  - `parcels_remaining = [remaining count]`
  - `collected_by = [driver employee id]`
- Update `shop_commissions` for current week:
  - Increment `parcels_delivered` by sold count.
  - Recalculate `total_commission`.

## Multi-Day Reconciliation

If a drop point has 3 active buckets (3 days):
- All parcels across all 3 buckets are loaded.
- Driver scans ALL leftovers (from any bucket).
- The app doesn't care which day's bucket a leftover came from — it just
  knows: "This parcel was delivered here and hasn't been sold."
- Sold = active parcels - scanned leftovers.

## Shortage Tracking

- Each transaction records shortage.
- Admin dashboard shows cumulative shortage per drop point.
- If cumulative shortage > 50 DT → red warning on dashboard.
- Admin can view shortage history per drop point.

## Admin Override

If a parcel was marked `picked_up` (sold) during reconciliation but the
client later returns it to the shop:
1. Admin opens parcel in web dashboard.
2. Changes status back to `awaiting_pickup` or `returned_to_depot`.
3. A `parcel_status_history` entry is created with note "Client returned
   item after pickup."
4. The transaction's `expected_amount` is NOT automatically adjusted
   (admin handles financially).

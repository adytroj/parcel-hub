# Module: Returns & Reverse Logistics

## Purpose
Manage the return of unsold, refused, or expired parcels from drop points
back to the depot, and then back to the originating companies.

## Database Tables
- `parcels` (status updates, return_reason, returned_to_company_at)
- `delivery_manifests` (reference)
- `company_payables`

## Return Triggers

A parcel enters the return flow when:
1. **72 hours expire** without pickup → status auto-changes to
   `not_picked_up`.
2. **Client refuses** during call → status = `refused_by_client`.
3. **5 no-answer attempts over 3 days** → status = `cancelled_by_system`.
4. **Admin override** → any status can be manually changed.

## 72-Hour Auto-Cancel

Implemented as a Supabase Edge Function (scheduled cron) or a simple
endpoint hit by an external cron (cron-job.org, free):

```sql
-- Scheduled function: runs every hour
UPDATE parcels
SET status = 'not_picked_up'
WHERE status IN ('delivered_to_drop_point', 'awaiting_pickup')
  AND holding_deadline < now()
  AND (hold_extended_until IS NULL OR hold_extended_until < now());
```

The admin dashboard also has a "Check Deadlines" button to run this
manually if the cron fails.

## Collection from Drop Points

When the driver visits a drop point for reconciliation:
- Scans leftover parcels (see Reconciliation module).
- Any parcels past their 72h deadline are flagged in red on the scanner:
  "⚠️ This parcel has expired (72h). Return to depot."
- Driver takes these parcels back.
- At depot, driver uses "Return Scan" to scan them:
  `parcels.status = 'returned_to_depot'`
  Select return reason (or auto-filled from status).
- Parcels are placed in return bins by company.

## Return Bins at Depot

- One physical return bin per company.
- Labeled: "RETURN — [Company Color/Name]".
- The Scanner App shows the company color when scanning, so the employee
  knows which bin to place it in.

## Return Manifest (Cancelled Rancheet)

Generated from the web dashboard:
1. Admin goes to "Returns Management."
2. Selects company.
3. App lists all parcels with `company_id = [selected]` AND
   `status = 'returned_to_depot'`.
4. Admin clicks "Generate Return Manifest PDF."
5. PDF contains:
   - Company name, date, total returns count.
   - Table: # | Barcode | Client Name | Return Reason | Drop Point |
     Original Date.
6. Admin prints PDF, attaches to physical parcels, returns to company.
7. Admin marks parcels as `returned_to_company` in system:
   - `parcels.status = 'returned_to_company'`
   - `parcels.returned_to_company_at = now()`

## Financial Impact of Returns

When a parcel is returned, its COD amount was never collected.
The `company_payables` calculation excludes returned parcels:
`net_payable = total_cod_collected - total_returns_value`
Where `total_returns_value = SUM(price)` of returned parcels.
The admin dashboard weekly report shows this calculation.

## Hold Extension

Any caller or admin can extend the holding period for a parcel.
- Button "Extend Hold" in caller app or admin dashboard.
- Options: +1 day, +2 days, +3 days, +7 days (max).
- Sets `hold_extended_until = now() + [selected duration]`.
- The auto-cancel cron checks `hold_extended_until` instead of
  `holding_deadline` if it's set.
- Extension is logged in `parcel_status_history` with note "Hold extended
  by [employee] for [N] days."

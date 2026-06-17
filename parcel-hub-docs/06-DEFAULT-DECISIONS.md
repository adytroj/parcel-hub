# Default Design Decisions (Edge Case Resolutions)

These are the locked-in answers to all edge case questions. The AI builder
must follow these exactly.

## Multi-Day Buckets at Drop Points

- A drop point may have up to 3 active buckets simultaneously (one per day).
- During reconciliation, the driver scans leftovers and the app searches
  across ALL active buckets for that drop point — not just one day.
- The app shows the driver a combined view: "Drop Point X has 3 active
  buckets (Mon, Tue, Wed). 12 parcels total. Scan leftovers below."
- If a client picks up a parcel from a previous day's bucket, the shop
  owner physically finds it. The app doesn't need to know which day bucket
  it came from — only that it's no longer in the shop.

## Financial Reconciliation

- **When to pay Company X**: Weekly. Every Monday, the admin reviews a
  "Company Payables Report" for the previous week. This shows: total COD
  collected for Company X, minus value of returned parcels, = net payable.
- **Company fee structure**: The company does NOT pay the operator an
  explicit per-parcel fee in the current model. The operator's revenue is
  embedded in the delivery price set on each parcel (the margin between
  what the company charges and what the operator collects). If a fee model
  is added later, a `delivery_fee` column can be added to manifests.
- **Shop shortage**: If the shop owner cannot pay the full amount, the
  driver logs `collected_amount < expected_amount`. The difference is
  recorded as `shortage`. This becomes a debt on the shop owner's record.
  The admin dashboard shows cumulative debt per drop point. If debt exceeds
  a threshold (e.g., 50 DT), the admin sees a red warning.
- **Commission**: 1 DT per parcel that was **sold/picked up** (not per
  parcel dropped off). If a parcel is returned unsold, no commission.
  Commissions accumulate weekly and are paid every Sunday/Monday.

## Caller Queue Management

- Queue is **auto-sorted by urgency**: closest to 72h deadline first, then
  oldest parcels first, then new parcels.
- Caller sees a flat prioritized list. Can skip to any parcel.
- After `no_answer`: app auto-schedules next call at `now + 2h`. The parcel
  disappears from the active queue until that time, then reappears.
- Before the 5th call attempt: app shows a yellow warning banner.
- After 5th no-answer: caller gets two buttons: "Push to Tomorrow" or
  "Cancel Parcel (Return to Company)".
- **Multi-caller locking**: When caller A opens a parcel, it's locked for
  10 minutes. Other callers see it greyed out with "Caller A working on
  this." Lock auto-releases after 10 min.

## Client with Multiple Parcels

- When the caller app loads, it **groups parcels by client_phone**. If a
  client has 3 parcels from 2 companies, they appear as one card:
  "Ahmed — 3 parcels (2 from Company A, 1 from Company B) — Total: 75 DT."
- Caller calls once, confirms one drop point. One tap assigns all 3
  parcels to that drop point.
- All 3 parcels go into the same bucket (same drop point).
- The printed rancheet for that drop point lists all 3 individually.

## 72-Hour Countdown

- Starts when the **driver marks delivery as complete** (status →
  `delivered_to_drop_point`). This is done in the Scanner App after
  physically dropping the bucket.
- Extension: any caller or admin can extend. Max 7 days. Button: "Extend
  Hold" → choose duration (1, 2, 3 days). Sets `hold_extended_until`.
- Before auto-cancel: on the last day (hour 60-72), the caller app shows
  these parcels in a "Last Chance Call" section. Caller attempts one final
  call. If no answer → `not_picked_up`.

## Return Bucket Organization

- When the driver scans returned parcels at the shop, the app shows the
  company color for each. The driver physically places them in separate
  return bins per company.
- The "cancelled rancheet" (return manifest) for Company X lists all
  returned parcels **flat** with: barcode, client name, reason, drop point
  it came from, original manifest date.
- Company X does NOT need to see grouping by drop point. They just need
  barcode + reason to process in their system.

## Scanner Practical Handling

- **Misread barcode**: If the scanner returns a number not found in any
  active manifest, the app shows a red screen with: "Barcode XXXX not
  found. [Manual Entry] [Retry]." Manual entry lets the employee type the
  number.
- **Damaged barcode**: Employee looks at the rancheet paper, finds the
  number, and types it manually.
- **Override during reconciliation**: If the shop owner circled a parcel
  as sold but it's physically still in the bin, the driver scans it
  (showing it's not sold). If the shop owner insists it was sold and
  picked up, the driver can tap "Force Mark as Sold" (admin-only button,
  requires admin PIN). This logs an override in history.
- **Sounds**: Green success = high beep. Red not-found = low buzz.
  Yellow duplicate = medium double-beep. Vibration accompanies all sounds.

## Rough Location Mapping

- The app has a `location_hints` table (or simple logic) that maps rough
  location strings to suggested drop points. Example:
  "Grombalia Centre" → suggest Drop Points 3, 5, 7.
- This is a **hint only**. The caller always makes the final decision
  after speaking to the client.
- Over time, the CRM `preferred_drop_point_id` takes priority. The hint
  is only used for first-time clients.

## Admin Override & Audit Trail

- Admin can change any parcel to any status at any time from the web
  dashboard. A reason note is required.
- Every status change is logged in `parcel_status_history` with the
  employee who made the change, timestamp, and note.
- A "sold" parcel can be reversed to "returned" by admin if the client
  returns it to the shop. The transaction is also reversed.

## Data Retention

- Parcel records: kept for 3 months after `returned_to_company`, then
  archived (soft delete or export to CSV). The `parcel_status_history`
  is kept for 6 months.
- Client records: **permanent**. Phone numbers, names, preferences, stats
  are never deleted.
- Transaction records: permanent (financial audit).
- Call logs: kept for 3 months.

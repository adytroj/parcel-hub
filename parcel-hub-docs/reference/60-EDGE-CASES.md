# Edge Cases & How to Handle Them

## 1. Two parcels with same barcode, same company, same manifest
- **Cause**: Data entry error at the company.
- **Handling**: During upload, flag as warning. Allow upload. When
  scanning, the first match is used. If both need to be delivered,
  admin manually resolves by adding a suffix to one in the notes.

## 2. Parcel delivered to wrong drop point
- **Cause**: Sorter scanned into wrong bucket.
- **Handling**: Admin opens parcel in web dashboard, changes
  `assigned_drop_point_id` and `bucket_id` to correct one. Status history
  logs the change. If already delivered, driver must physically retrieve
  it from the wrong shop and deliver to the correct one.

## 3. Shop owner loses a parcel
- **Cause**: Parcel was in the bucket but shop owner can't find it.
- **Handling**: During reconciliation, the parcel is not scanned as
  leftover → system marks it as `picked_up` (sold). But shop owner says
  they didn't sell it. Admin overrides status to a new status: `lost`.
  The parcel's value is recorded as a loss. Shop owner's debt may be
  adjusted depending on negotiation.

## 4. Client picks up parcel from wrong drop point
- **Cause**: Client goes to a different shop than assigned.
- **Handling**: The shop owner at the wrong location won't have the parcel.
  Client calls the operator. Operator tells client the correct drop point.
  No system change needed.

## 5. Parcel arrives damaged at drop point
- **Cause**: Handling damage during transport.
- **Handling**: Shop owner notes it. When client comes, they may refuse.
  Parcel is returned with reason "damaged." Admin logs in notes. Company
  is notified.

## 6. Client wants to change drop point after assignment
- **Cause**: Client calls after receiving confirmation, wants different
  location.
- **Handling**: Caller or admin opens parcel, changes `assigned_drop_point_id`.
  If parcel already in a bucket, it needs to be physically moved. Admin
  notes the change.

## 7. Company sends extra parcels not on the rancheet
- **Cause**: Company includes bonus or replacement parcels.
- **Handling**: During intake scan, barcode won't match. Employee uses
  manual entry to add the parcel to the system (creates new parcel record
  linked to today's manifest for that company). Admin notes "Extra parcel
  not on original rancheet."

## 8. Power outage / internet down at depot
- **Cause**: Infrastructure failure.
- **Handling**: Initial version requires internet. If down, employees
  pause scanning. Paper rancheet is used as fallback. When internet
  returns, scans are entered manually. (Future: offline mode with local
  queue.)

## 9. Caller accidentally marks "Confirmed" for wrong drop point
- **Cause**: Human error on map.
- **Handling**: Caller can immediately re-open the parcel (if still in
  `call_in_progress`) and change the drop point. If already saved,
  admin overrides `assigned_drop_point_id` from web dashboard.

## 10. Same client, same phone, but different person
- **Cause**: Family members sharing a phone number.
- **Handling**: The system treats them as one client (keyed by phone).
  Notes can capture "This number is shared by Ahmed and his wife Fatma."
  The caller asks for the name during the call.

## 11. Parcel returned by client after pickup (buyer's remorse)
- **Cause**: Client opened the parcel, didn't want it, returned to shop.
- **Handling**: Shop owner accepts return. During next reconciliation,
  the parcel is scanned as "remaining" (it's back in the bin). But it
  was already marked `picked_up`. Admin must override:
  - Status back to `delivered_to_drop_point` or `returned_to_depot`.
  - Transaction adjustment: the `expected_amount` for that day was too
    high. Admin notes the reversal. Cash is returned to client by shop
    owner.

## 12. Drop point owner goes on vacation
- **Cause**: Shop closed for extended period.
- **Handling**: Admin deactivates the drop point. Caller app won't show
  it on the map. Parcels already there: driver collects them during
  reconciliation. New parcels assigned to nearest alternative drop point.

## 13. Manifest file is corrupt or unreadable
- **Cause**: Bad file from company.
- **Handling**: Upload shows error. Admin contacts company for a clean
  file. If urgent, admin uses manual entry to type the parcels.

## 14. Bar code is smudged but partially readable
- **Cause**: Poor printing or damage.
- **Handling**: Scanner may misread. Employee uses manual entry, typing
  the barcode number from the rancheet paper.

## 15. Large manifest (500+ parcels)
- **Cause**: Big company, busy day.
- **Handling**: Upload may take a few seconds. Show progress bar. The
  parcel grid may be slow — use pagination (50 per page). Scanner app
  handles large lists fine (queries are indexed).

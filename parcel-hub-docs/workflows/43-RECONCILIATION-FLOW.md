# Workflow: Reconciliation (Cash Collection)

## Time: End of day (6:00 PM – 8:00 PM) or next morning

## Steps

### Step 1: Plan Route
- Admin dashboard shows map of all drop points with active parcels.
- Driver plans route to visit all drop points with delivered parcels.

### Step 2: Arrive at Drop Point
- Driver opens Scanner App → "Reconcile Drop Point."
- Selects the drop point.
- App loads all active parcels for this shop (across all active buckets,
  up to 3 days).

### Step 3: Scan Leftover Parcels
- Driver opens each bucket.
- Scans every parcel still inside.
- App updates live:
  - "Remaining: [N] parcels — [V] DT"
  - "Sold: [M] parcels — [W] DT"
  - "Cash to collect: [W] DT"
  - "Commission: [M × 1] DT"

### Step 4: Collect Cash
- Driver asks shop owner for the cash.
- Shop owner opens register, hands over the money.
- Driver counts, enters amount in app.
- If short: driver selects reason, records shortage.

### Step 5: Confirm
- Driver taps "Confirm Reconciliation."
- App:
  - Marks unscanned parcels as `picked_up`.
  - Creates `transactions` record.
  - Updates `shop_commissions`.
- Receipt: just a log entry (no printed receipt unless requested).

### Step 6: Handle Expired Parcels
- If any scanned leftover is past 72h: app shows red flag.
- Driver takes these parcels back to the truck.
- At depot, scans them in "Return Scan" → `returned_to_depot`.

### Step 7: Repeat for All Drop Points
- Driver follows route, reconciles all shops.

## End of Reconciliation
- Driver returns to depot with cash + any expired parcels.
- Cash is stored securely.
- Admin reviews transactions on dashboard.

## Checklist
- [ ] All drop points with active parcels visited
- [ ] All leftovers scanned
- [ ] Cash collected and logged
- [ ] Shortages recorded with reasons
- [ ] Expired parcels brought back to depot
- [ ] Cash secured at depot

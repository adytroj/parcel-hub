# Workflow: Calling & Sorting

## Time: 9:00 AM – 3:00 PM

## Phase A: Calling (Caller App)

### Step 1: Open Caller App
- Caller logs in.
- App loads today's call queue: all parcels with `status = 'awaiting_call'`
  plus any `no_answer` parcels due for retry.

### Step 2: Call Each Client
- Caller taps [Call] on each parcel card.
- Native dialer opens.
- Caller speaks to client (or gets no answer).

### Step 3: Log Outcome
- **Confirmed**: Caller opens map, assigns nearest drop point.
  - If returning client, preferred drop point is highlighted → quick confirm.
  - Parcel status → `confirmed`.
- **No Answer**: Parcel goes to retry queue (+2h).
- **Refused**: Parcel → `refused_by_client`. Will be returned.
- **Wrong Number**: Parcel → `refused_by_client` with note.

### Step 4: Repeat
- Caller works through the queue. Auto-sorted by priority.
- Parcels confirmed throughout the morning.

## Phase B: Sorting (Scanner App)

### Step 5: Load Buckets
1. Employee opens Scanner App → "Scan to Bucket."
2. Selects company.
3. Selects drop point (the one the caller assigned).
4. Scans each confirmed parcel for that drop point.
5. Parcel status → `loaded_to_bucket`, `bucket_id` set.
6. Multiple companies' parcels can go in the same bucket.
7. Employee repeats for all 20 drop points.

### Step 6: Generate Delivery Manifests
1. Admin (or employee on web dashboard) goes to "Delivery Manifest Generator."
2. For each drop point that has loaded parcels:
   - Select drop point → auto-populate parcel list.
   - Generate PDF.
   - Print.
3. Place printed rancheet on top of the corresponding bucket.

### Step 7: Ready for Delivery
- All buckets are loaded, labeled, and have printed rancheets.
- Driver loads buckets into truck.

## Checklist
- [ ] All new parcels called (or attempted)
- [ ] All confirmed parcels scanned into buckets
- [ ] All delivery manifests generated and printed
- [ ] Buckets loaded in truck, organized by delivery route

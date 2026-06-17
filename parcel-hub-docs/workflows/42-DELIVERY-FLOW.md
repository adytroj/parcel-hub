# Workflow: Delivery to Drop Points

## Time: 3:00 PM – 6:00 PM

## Steps

### Step 1: Load Truck
- Buckets organized by delivery route (efficient order of 20 drop points).
- Each bucket has a printed rancheet on top.

### Step 2: Arrive at Drop Point
- Driver carries bucket + rancheet into the shop.
- Gives to shop owner. Brief exchange: "Here are today's parcels, [N]
  total, [V] DT."
- Shop owner places bucket in their designated area.

### Step 3: Mark Delivery in Scanner App
1. Driver opens Scanner App → "Delivery Check-in."
2. Selects drop point.
3. App shows today's bucket(s) for this drop point.
4. Driver taps "Mark Delivered."
5. App updates:
   - All parcels in bucket → `status = 'delivered_to_drop_point'`.
   - `holding_deadline = now + 72h` for each parcel.
6. Confirmation: "✓ [N] parcels delivered. Deadline: [date/time]."

### Step 4: Repeat for All Drop Points
- Driver follows route, delivers to all 20 drop points.
- At each, marks delivery in the app.

### Step 5: Return to Depot
- Any parcels that couldn't be loaded (e.g., bucket too full) stay at depot.
- Driver notes any issues (shop closed, shop owner absent).

## Special Cases

### Shop Closed
- Driver keeps the bucket in the truck.
- Marks in app: "Delivery Failed — Shop Closed."
- Parcels remain `status = 'loaded_to_bucket'`.
- Driver attempts delivery next day or arranges alternative.

### Shop Owner Refuses Bucket
- Rare case. Driver keeps bucket.
- Admin notified to resolve with shop owner.
- Parcels reassigned to a different nearby drop point (caller recalls client).

## Checklist
- [ ] All buckets delivered to correct drop points
- [ ] All deliveries marked in Scanner App
- [ ] 72-hour timers started for all delivered parcels
- [ ] Any failed deliveries noted

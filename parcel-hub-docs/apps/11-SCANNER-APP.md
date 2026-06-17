# App: Scanner App (React Native + Expo)

## Overview
Mobile app for depot sorters and drivers. Camera-first interface for
scanning barcodes, sorting into buckets, reconciling drop points, and
processing returns. Android only (initially).

## Tech
- React Native + Expo (SDK 50+)
- expo-camera + expo-barcode-scanner
- expo-haptics (vibration)
- expo-av (sound effects)
- @supabase/supabase-js
- React Navigation (bottom tabs)

## Authentication
- Login: email + password (Supabase Auth).
- Only `scanner` and `driver` roles can access.
- Session persists via AsyncStorage.

## Screens

### 1. Login Screen
- Email, password fields.
- "Login" button.
- Error display.

### 2. Home Screen (Bottom Tab: Home)
- 4 large buttons:
  1. **Scan to Bucket** (sorting parcels at depot)
  2. **Reconcile Drop Point** (at the shop, scanning leftovers)
  3. **Return Scan** (scanning parcels being returned)
  4. **Delivery Check-in** (marking a bucket as delivered at shop)
- Shows current employee name and role at top.

### 3. Scan to Bucket Screen
**Purpose**: At depot, scan parcels and assign them to a drop point bucket.

**Flow**:
1. **Select Company**: Grid of company buttons (colored). Employee taps one.
   This sets the company context for all subsequent scans.
2. **Select Drop Point / Bucket**: Dropdown or search of drop points.
   App creates or selects a `buckets` record for today + that drop point.
3. **Scan View**: Camera viewfinder fills screen.
   - Top bar: "Company: [Color] [Name] | Bucket: [DP Name]"
   - Bottom: scan count "23 parcels scanned"
   - Sound + vibration on each scan.
4. **On Each Scan**:
   - Query: `SELECT * FROM parcels WHERE company_id = [selected] AND
     original_barcode = [scanned] AND status IN ('awaiting_call',
     'confirmed')`.
   - **Found & status = confirmed**: Update parcel → `status =
     'loaded_to_bucket'`, `bucket_id = [selected bucket]`. Green beep.
   - **Found & status = awaiting_call**: Show yellow warning "Parcel not
     yet called. Scan anyway?" → [Yes] loads it (override), [No] skips.
   - **Not found for this company**: Check if barcode exists for ANY
     other active company. If yes → show duplicate popup: "Barcode 12345
     exists in: [Company A (Red)] [Company B (Blue)]. Which company?"
     Employee taps one → re-query with that company. If found → proceed.
     Resolution is saved to `duplicate_resolutions` for today.
   - **Not found anywhere**: Red screen + buzz. "Barcode 12345 not found
     in any active manifest. [Manual Entry] [Retry]."
   - **Already scanned**: Orange warning "Parcel already loaded to bucket
     [X]. Rescan? [Yes] [No]."
5. **Manual Entry**: Numeric keypad to type barcode number manually.
6. **Done**: "Finish Sorting" button → summary: "23 parcels loaded to
   [Drop Point X] bucket."

### 4. Reconcile Drop Point Screen
**Purpose**: At the shop, scan leftover parcels to calculate cash owed.

**Flow**:
1. **Select Drop Point**: Search/dropdown.
2. **App loads**: All parcels with `assigned_drop_point_id = selected` AND
   `status IN ('delivered_to_drop_point', 'awaiting_pickup')` across ALL
   active buckets (up to 3 days).
3. **Summary Header**: "Drop Point X — 15 parcels active — Total value:
   225 DT"
4. **Scan Leftovers**: Camera viewfinder. Scan each parcel still in the bin.
   - On scan: mark as "remaining" (do NOT change status yet).
   - Green beep on success.
   - If barcode not found in this drop point's active list: red warning
     "This parcel doesn't belong here."
5. **Live Calculation**: As you scan, app updates:
   - "Remaining: 8 parcels (80 DT)"
   - "Sold: 7 parcels (145 DT)"
   - "Cash to collect: 145 DT"
   - "Commission: 7 DT"
6. **Collect Cash**: Input field "Amount collected:" → enter actual amount.
   - If < expected: show shortage in red. "Shortage: 15 DT. Reason?
   [Dropdown: Spent money / Will pay tomorrow / Other]"
   - Save to `transactions` table.
7. **Confirm**: "Confirm Reconciliation" button.
   - Parcels not scanned → status = `picked_up` (sold).
   - Scanned parcels → status stays `delivered_to_drop_point` (or
     `awaiting_pickup`).
   - Transaction record saved with expected, collected, shortage, commission.

### 5. Return Scan Screen
**Purpose**: Scanning parcels being returned (from shop or expired at depot).

**Flow**:
1. **No company pre-selection needed** — app searches all companies.
2. **Scan parcel**: Camera viewfinder.
   - Query: `SELECT * FROM parcels WHERE original_barcode = [scanned] AND
     status IN ('not_picked_up', 'refused_by_client',
     'cancelled_by_system')`.
   - **Found**: Update → `status = 'returned_to_depot'`. Show company color
     + name. Green beep.
   - **Multiple matches** (duplicate barcode): Popup to select company.
   - **Not found**: Red error. Manual entry option.
3. **Reason Selection**: After scan, prompt "Return reason:" with quick
   buttons: [Not Picked Up] [Refused] [Damaged] [Wrong Address] [Other].
   Saves to `return_reason` field.
4. **Summary**: "Returned today: 12 parcels. Company A: 7, Company B: 5."
5. The app shows which company return bin to place each parcel in.

### 6. Delivery Check-in Screen
**Purpose**: Driver marks a bucket as delivered at the shop (starts 72h timer).

**Flow**:
1. Select Drop Point.
2. App shows all buckets for today for that drop point that are not yet
   delivered.
3. "Mark Delivered" button → sets all parcels in that bucket to
   `delivered_to_drop_point`, sets `holding_deadline = now + 72h`.
4. Confirmation: "✓ 15 parcels delivered to [Drop Point X]. Deadline:
   [date/time]."

## Sound & Haptic Reference

| Event | Sound | Vibration |
|-------|-------|-----------|
| Successful scan (green) | High beep (440Hz, 100ms) | Short |
| Not found (red) | Low buzz (200Hz, 300ms) | Long |
| Duplicate detected (yellow) | Double beep (660Hz, 100ms × 2) | Medium |
| Already scanned (orange) | Descending tone | Short × 2 |
| Error/exception | Low-low buzz | Long × 2 |

## Offline Note
Initial version requires internet. If connection drops during scanning,
show a warning banner "No connection — scans may not save." Attempt to
retry failed saves in background. Future version will use a local queue.

# Module: Client CRM

## Purpose
Build a permanent database of clients keyed by phone number. Track
preferences, order history, and behavioral tags to improve service and
reduce unnecessary calls.

## Database Tables
- `clients` (see 03-DATABASE-SCHEMA.md)

## Auto-Creation Logic

When a manifest is uploaded:
1. For each parcel, extract `client_phone`.
2. Check if `client_phone` exists in `clients` table.
3. If NOT: create new client record:
   - `phone_number = client_phone`
   - `name = client_name`
   - `preferred_drop_point_id = NULL`
   - `total_orders = 0` (incremented when confirmed)
   - All counters = 0.
4. If YES: do nothing (the parcel is linked by phone, not by foreign key).

## When Caller Confirms a Drop Point

When a caller assigns a drop point to a parcel:
1. Update `clients` table WHERE `phone_number = parcel.client_phone`:
   - `preferred_drop_point_id = [assigned drop point]`
   - `total_orders += 1`
   - `last_called_at = now()`
2. If the outcome was "confirmed" → `total_delivered` increments later
   when parcel is picked up.
3. If the outcome was "refused" → `total_cancelled += 1`.
4. If the parcel is later returned → `total_returned += 1`.

## Caller App — Client History Display

When a caller opens a parcel detail, the app queries:
```sql
SELECT * FROM clients WHERE phone_number = [parcel.client_phone];
```

Displays:
- Name, phone.
- Preferred drop point name (if set).
- Total orders, total delivered, total cancelled, total returned.
- Cancellation rate (auto-calculated).
- Tags (array of strings, displayed as chips).
- Notes (free text).
- Last called date.

The caller can:
- Add a note (appends to existing notes or replaces — caller's choice).
- Toggle tags on/off.

## Tags System
Predefined tags (extensible by admin):
- `polite` — Client is friendly.
- `aggressive` — Client is rude or angry.
- `always_cancels` — High cancellation rate (>50%).
- `pays_reliably` — Always picks up and pays.
- `wrong_number` — Phone number is invalid.
- `speaks_arabic_only` — Needs Arabic communication.
- `VIP` — High-value repeat customer.
- `do_not_call_after_8pm` — Time restriction.

Tags are stored as `TEXT[]` in PostgreSQL. The caller app shows them as
toggleable chips.

## Auto-Suggest Drop Point
When the caller app loads a parcel:
1. Query `clients` for the phone number.
2. If `preferred_drop_point_id` is set:
   - Show in the parcel detail: "⭐ Preferred: [Drop Point Name]"
   - On the map screen, highlight that pin in blue with a star.
   - Caller can confirm with one tap (no need to search the map).
3. If no preference: caller asks the client and manually selects.

## Repeat Buyer Detection
When a new manifest is uploaded and a client phone matches an existing
client:
- The parcel is NOT auto-assigned (caller still calls to confirm).
- But the caller app shows "Returning client — 5 previous orders" so the
  caller knows to greet them by name and confirm the usual drop point.

## Data Retention
- Client records are permanent — never deleted.
- Even if a client hasn't ordered in a year, their profile stays.
- Tags and notes persist.

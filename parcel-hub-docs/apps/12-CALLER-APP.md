# App: Caller App (React Native + Expo)

## Overview
Mobile app for call center employees. Shows a prioritized queue of parcels
needing client contact. Enables one-tap calling, drop point assignment via
map, client history viewing, and status logging. Android only (initially).

## Tech
- React Native + Expo (SDK 50+)
- @react-native-maps/google-maps or react-native-maps
- @supabase/supabase-js
- react-native-phone-call (or Linking.openURL for native dialer)
- React Navigation (stack + bottom tabs)

## Authentication
- Login: email + password (Supabase Auth).
- Only `caller` role can access.
- Session persists via AsyncStorage.

## Screens

### 1. Login Screen
- Email, password fields.
- "Login" button.
- Error display.

### 2. Call Queue Screen (Main Screen)
**Purpose**: The caller's primary workspace. Shows who to call next.

**Layout**:
- **Top bar**: Employee name, date, stats (called today, remaining).
- **Queue List**: Scrollable list of parcel cards, sorted by priority:
  1. "Last Chance" (hour 60-72 of holding period) — red border.
  2. "No Answer — Retry Due" (next_call_after < now) — yellow border.
  3. "New — Awaiting Call" (first time calls) — green border.
  4. "Overdue" (no answer for > 1 day) — orange border.

**Parcel Card** (if single parcel):
```
┌─────────────────────────────────────┐
│ [Company Color Bar] Ahmed Ben Salah │
│ 📦 1 parcel — 25 DT                │
│ 📍 Grombalia Centre                │
│ 📞 55 123 456        [Call ▶]      │
│ ⚠️ 3rd attempt — 2 remaining today │
│ 📋 History: 5 orders, 1 cancel     │
│ 💬 Notes: "Speaks Arabic only"     │
└─────────────────────────────────────┘
```

**Parcel Card** (grouped by client phone — multiple parcels):
```
┌─────────────────────────────────────┐
│ [Multi-color bar] Ahmed Ben Salah   │
│ 📦 3 parcels:                       │
│ • Co A — Barcode 123 — 25 DT       │
│ • Co A — Barcode 456 — 30 DT       │
│ • Co B — Barcode 789 — 20 DT       │
│ 📍 Grombalia Centre   Total: 75 DT │
│ 📞 55 123 456        [Call All ▶]  │
│ ⚠️ New client — no history          │
└─────────────────────────────────────┘
```

**Actions per card**:
- **[Call]**: Opens native phone dialer with number pre-filled.
  Parcel(s) status → `call_in_progress`. Locked for 10 min.
- **Tap card**: Opens Parcel Detail Screen.
- **Swipe right**: "Skip" (moves to bottom of queue).
- **Swipe left**: "Quick No-Answer" (logs no answer without calling).

### 3. Parcel Detail Screen (In-Call View)
**Purpose**: Full screen while on the phone with the client.

**Layout**:
```
┌─────────────────────────────────────┐
│ [Company Color] Parcel #12345       │
│                                     │
│ Client: Ahmed Ben Salah             │
│ Phone: 55 123 456    [End Call]     │
│ Location: Grombalia Centre          │
│ Price: 25 DT                        │
│ Description: T-shirt blue XL        │
│                                     │
│ ─── CLIENT HISTORY ───              │
│ Total orders: 5                     │
│ Delivered: 4   Cancelled: 1 (20%)   │
│ Preferred: Drop Point 7 (Kiosk Sami)│
│ Tags: [polite] [pays reliably]      │
│ Notes: "Speaks Arabic only"         │
│                                     │
│ ─── CALL ACTIONS ───                │
│                                     │
│ [✓ Confirmed — Assign Drop Point]   │
│ [✗ No Answer]                       │
│ [⊘ Refused]                         │
│ [⏰ Postponed]                       │
│ [✎ Add Note]                        │
│ [👤 Wrong Number]                    │
│                                     │
│ Attempt 2/5 today                   │
└─────────────────────────────────────┘
```

### 4. Map Selection Screen
**Purpose**: Pick the nearest drop point after client confirms.

**Flow**:
1. Caller taps "Confirmed — Assign Drop Point."
2. Map opens showing all 20 drop points as pins.
3. If client has a `preferred_drop_point_id`, that pin is highlighted blue
   with "PREFERRED" label. Caller can confirm with one tap.
4. If new client, caller asks "Where do you live?" and looks at the map
   to find nearest pin. Taps it.
5. Confirmation popup: "Assign to [Drop Point Name]?" → [Confirm].
6. Parcel(s) status → `confirmed`. `assigned_drop_point_id` set.
7. Client CRM updated: `preferred_drop_point_id` set,
   `total_orders += 1`, `last_called_at = now()`.
8. Return to queue.

**Map Features**:
- Pins are numbered (1-20) with drop point names.
- Tapping a pin shows name, address, current parcel count.
- Search bar to filter drop points by name.

### 5. Client Notes Screen
**Purpose**: Add/edit notes and tags for a client.

- Text field for notes (free text).
- Tag chips: [polite] [aggressive] [always_cancels] [wrong_number]
  [pays_reliably] [speaks_arabic_only] [VIP]. Tap to toggle.
- "Save" button updates `clients` table.

### 6. Call Summary Screen (End of Day)
- Stats: "Today you called 45 clients. 30 confirmed, 8 no answer, 5
  refused, 2 wrong number."
- List of all parcels called today with outcomes.

## Multi-Parcel Grouping Logic

When the queue loads:
1. Fetch all parcels with `status IN ('awaiting_call', 'no_answer')` AND
   (`next_call_after IS NULL` OR `next_call_after <= now()`).
2. Group by `client_phone`.
3. If a phone number has multiple parcels → show as one grouped card.
4. When caller confirms a drop point for a grouped card → ALL parcels
   for that phone number get `assigned_drop_point_id` set and status →
   `confirmed`.

## Locking Mechanism

- When caller taps [Call], parcel status → `call_in_progress`.
- Other callers' apps query excludes `call_in_progress` parcels.
- If another caller somehow tries to open it, show "Locked by [Caller Name]".
- Lock auto-releases after 10 minutes (cron job or app-level timer checks
  on refresh).
- If caller closes app without selecting an outcome, parcel auto-reverts
  to `awaiting_call` on next queue refresh.

## WhatsApp / SMS (Future Phase)

- After confirming drop point, a "Send WhatsApp" button appears.
- Opens WhatsApp with pre-filled message: "Hello [Name], your parcel is
  at [Drop Point Name], [Address]. Please pick up within 72 hours. Total:
  [Price] DT."
- This is manual send (opens WhatsApp, caller hits send). Automated send
  via WhatsApp Business API is a future enhancement.

# Module: Calling Workflow

## Purpose
Define the complete workflow for calling clients, from queue loading to
outcome logging.

## Queue Loading (Caller App)

On app open and every 30 seconds (pull to refresh):
```sql
SELECT * FROM parcels
WHERE status IN ('awaiting_call', 'no_answer')
  AND (next_call_after IS NULL OR next_call_after <= now())
  AND manifest_id IN (SELECT id FROM manifests WHERE status = 'active')
ORDER BY
  -- Priority 1: Last chance (holding deadline within 12h)
  CASE WHEN holding_deadline IS NOT NULL
       AND holding_deadline < now() + interval '12 hours'
       THEN 0 ELSE 1 END,
  -- Priority 2: Oldest no_answer
  CASE WHEN status = 'no_answer' THEN last_called_at ELSE now() END,
  -- Priority 3: New parcels (oldest first)
  created_at;
```

Then group by `client_phone` in app logic.

## Call Flow (Step by Step)

1. Caller sees parcel card in queue.
2. Caller taps [Call].
3. App calls `Linking.openURL('tel:PHONE')` to open native dialer.
4. App sets parcel status → `call_in_progress`.
5. Lock timer starts (10 min).
6. Caller talks to client (or gets no answer).
7. Caller returns to app and selects an outcome.

### Outcome: Confirmed
- Caller taps [✓ Confirmed].
- Map screen opens.
- If client has `preferred_drop_point_id` → highlighted. Caller confirms.
- If not → caller asks client, taps pin on map.
- App updates:
  - `parcels.status = 'confirmed'`
  - `parcels.assigned_drop_point_id = [selected]`
  - `parcels.call_attempt_count += 1`
  - `parcels.last_called_at = now()`
  - Insert `call_logs` record (outcome = 'confirmed').
  - Update `clients`: `preferred_drop_point_id`, `total_orders += 1`,
    `last_called_at = now()`.

### Outcome: No Answer
- Caller taps [✗ No Answer].
- App updates:
  - `parcels.status = 'no_answer'`
  - `parcels.call_attempt_count += 1`
  - `parcels.last_called_at = now()`
  - `parcels.next_call_after = now() + interval '2 hours'`
  - Insert `call_logs` record (outcome = 'no_answer').
- Parcel disappears from queue until `next_call_after`.

### Outcome: Refused
- Caller taps [⊘ Refused].
- Optional: reason prompt ("Why refused?" [Too expensive] [Don't want] [Other]).
- App updates:
  - `parcels.status = 'refused_by_client'`
  - `parcels.call_attempt_count += 1`
  - Insert `call_logs` record (outcome = 'refused').
  - Update `clients`: `total_cancelled += 1`.

### Outcome: Wrong Number
- Caller taps [👤 Wrong Number].
- App updates:
  - `parcels.status = 'refused_by_client'` (treated as return).
  - `parcels.notes = 'Wrong number'`.
  - Insert `call_logs` record (outcome = 'wrong_number').
  - Update `clients`: add tag `wrong_number`.

### Outcome: Postponed
- Caller taps [⏰ Postponed].
- Prompt: "When to call back?" [Tomorrow] [Specific date].
- App updates:
  - `parcels.status = 'no_answer'` (stays in retry queue).
  - `parcels.next_call_after = [selected time]`.
  - Insert `call_logs` record (outcome = 'postponed').

## Retry Rules

- After `no_answer`: `next_call_after = now + 2h`.
- Max 5 attempts per day.
- App checks `call_attempt_count` for today (via `call_logs` for today).
- Before 5th attempt: yellow warning banner on the card.
- After 5th no-answer: caller sees two buttons:
  - [Push to Tomorrow]: `next_call_after = tomorrow 08:00`. Attempt count
    resets next day.
  - [Cancel Parcel]: `status = 'cancelled_by_system'`.
- After 3 days of pushing (15 total attempts): auto-cancel.

## Locking

- `call_in_progress` parcels are excluded from other callers' queries.
- Lock auto-releases after 10 minutes.
- On lock release: status reverts to previous (`awaiting_call` or `no_answer`).

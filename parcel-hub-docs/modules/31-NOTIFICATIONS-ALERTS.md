# Module: Notifications & Alerts

## Purpose
Surface urgent items to the admin and relevant employees.

## Alert Types

### Admin Dashboard Alerts

| Alert | Trigger | Display |
|-------|---------|---------|
| Parcel Expired | holding_deadline < now AND status = delivered_to_drop_point | Red card in "Urgent Alerts" panel |
| Parcel 5th Call | call_attempt_count = 5 for today | Orange card |
| Shop Debt High | cumulative shortage > 50 DT | Red warning on shop row |
| Manifest Upload Failed | Upload error | Toast notification |
| Duplicate Barcode Detected | During upload | Warning in preview |

### Caller App Alerts

| Alert | Trigger | Display |
|-------|---------|---------|
| Last Chance | holding_deadline < now + 12h | Red border on parcel card |
| Retry Due | next_call_after <= now | Yellow border, appears in queue |
| 5th Attempt Warning | call_attempt_count = 4 today | Yellow banner before calling |
| New Client | client not in CRM | Blue badge "New" |

### Scanner App Alerts

| Alert | Trigger | Display |
|-------|---------|---------|
| Barcode Not Found | Scan returns no match | Red screen + buzz |
| Duplicate Barcode | Scan matches multiple companies | Yellow popup |
| Parcel Already Scanned | Barcode already processed today | Orange warning |
| Parcel Expired at Shop | Scanned parcel past 72h | Red border + "Return to depot" |

## Implementation

- **Real-time**: Use Supabase real-time subscriptions to push updates to
  connected clients. Example: when a parcel status changes, the admin
  dashboard auto-refreshes the relevant widget.
- **Polling (fallback)**: If real-time is complex, poll every 30 seconds.
- **No push notifications**: Not needed initially (users are in the app
  during work hours).

## Cron Job (Supabase Edge Function)

Scheduled every hour:
```sql
-- Auto-expire parcels past 72h
UPDATE parcels
SET status = 'not_picked_up'
WHERE status IN ('delivered_to_drop_point', 'awaiting_pickup')
  AND holding_deadline < now()
  AND (hold_extended_until IS NULL OR hold_extended_until < now());

-- Auto-cancel after 3 days of no-answer (15 attempts)
UPDATE parcels
SET status = 'cancelled_by_system'
WHERE status = 'no_answer'
  AND last_called_at < now() - interval '3 days';
```

This can be set up as a Supabase Edge Function with pg_cron extension,
or an external free cron service hitting a Supabase RPC function.

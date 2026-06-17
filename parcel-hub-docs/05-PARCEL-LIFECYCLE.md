# Parcel Lifecycle — Statuses & Transitions

## Status Flow Diagram

```
                    ┌──────────────────┐
                    │  awaiting_call   │ ← Initial state after manifest upload + scan
                    └────────┬─────────┘
                             │
                ┌────────────┼─────────────┐
                ▼            ▼              ▼
        ┌───────────┐ ┌────────────┐ ┌──────────────────┐
        │no_answer  │ │confirmed   │ │refused_by_client │
        └─────┬─────┘ └─────┬──────┘ └──────────────────┘
              │              │                    │
              │              ▼                    │
              │    ┌────────────────┐             │
              │    │loaded_to_bucket│             │
              │    └───────┬────────┘             │
              │            │                      │
              │            ▼                      │
              │  ┌─────────────────────┐          │
              │  │delivered_to_drop_   │          │
              │  │point (72h timer on) │          │
              │  └──────────┬──────────┘          │
              │             │                      │
              │   ┌─────────┼───────────┐          │
              ▼   ▼                  ▼          │
        ┌──────────────┐   ┌──────────────────┐ │
        │picked_up     │   │not_picked_up     │ │
        │(sold, cash)  │   │(72h expired)     │ │
        └──────────────┘   └────────┬─────────┘ │
                                    │            │
                                    ▼            │
                          ┌──────────────────┐   │
                          │returned_to_depot │◄──┘
                          └────────┬─────────┘
                                   │
                                   ▼
                          ┌──────────────────────┐
                          │returned_to_company   │
                          │(lifecycle complete)  │
                          └──────────────────────┘
```

**Special transitions:**
- `no_answer` → after 5 attempts → `cancelled_by_system` → `returned_to_depot`
- `refused_by_client` → `returned_to_depot`
- Any status → admin can override to any other status

## Status Definitions

| Status | Meaning | Who sets it | Trigger |
|--------|---------|-------------|---------|
| `awaiting_call` | Parcel received at depot, not yet called | Scanner (on intake scan) | After barcode is matched to manifest |
| `call_in_progress` | Caller is currently handling this parcel | Caller app | Caller taps "Start Call" — locks parcel for other callers |
| `no_answer` | Client did not answer | Caller app | Caller selects "No Answer" — auto-retry scheduled +2h |
| `confirmed` | Client confirmed, drop point assigned | Caller app | Caller selects drop point on map |
| `refused_by_client` | Client refused the parcel | Caller app | Caller selects "Refused" |
| `cancelled_by_system` | 5 no-answer attempts or 72h expired without contact | System / cron | Auto-triggered |
| `loaded_to_bucket` | Parcel scanned into a physical bucket at depot | Scanner app | Employee scans during sorting |
| `delivered_to_drop_point` | Bucket delivered to shop | Scanner app (driver) | Driver marks delivery — **72h timer starts here** |
| `awaiting_pickup` | At drop point, waiting for client | System | Auto-set after delivered_to_drop_point (or same as above) |
| `picked_up` | Client picked up and paid | Scanner app (driver) | Detected during reconciliation (not scanned = sold) |
| `not_picked_up` | 72h expired, still at drop point | System (cron) | Auto-triggered when holding_deadline < now |
| `returned_to_depot` | Back at depot, awaiting return to company | Scanner app | Scanned into return bucket |
| `returned_to_company` | Physically returned to company | Admin (web) | Admin marks after physical handoff |

## 72-Hour Timer Rules

- Timer starts when status → `delivered_to_drop_point`.
- `holding_deadline = delivered_at + 72 hours`.
- If `hold_extended_until` is set (caller/admin extended), the effective
  deadline is `hold_extended_until` instead.
- When deadline passes:
  - If status is `delivered_to_drop_point` or `awaiting_pickup` →
    auto-change to `not_picked_up`.
  - Appears in "Awaiting Return" dashboard section.
- Max extension: 7 days from original delivery. Requires caller or admin
  to set `hold_extended_until`.

## Call Retry Rules

- After `no_answer`: `call_attempt_count += 1`, `next_call_after = now + 2h`.
- Max 5 attempts per day.
- After 5th no-answer in one day: caller can choose "Push to Tomorrow" or
  "Cancel Parcel".
- If pushed to tomorrow: appears in next day's queue. 5 more attempts allowed.
- After 3 days (15 total attempts) with no contact: auto-cancel to
  `cancelled_by_system`.
- The caller app shows a warning before the 5th attempt: "⚠️ Last attempt
  today — if no answer, parcel will be pushed to tomorrow or cancelled."

## Locking Mechanism (Multi-Caller)

When a caller starts working on a parcel (`call_in_progress`), the parcel
is locked. Other callers do not see it in their queue. Lock is released
when:
- Caller selects an outcome (confirmed, no_answer, refused).
- 10 minutes pass with no action (auto-unlock, returns to `awaiting_call`).

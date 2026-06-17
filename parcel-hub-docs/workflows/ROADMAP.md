# workflows/ — ROADMAP

## Purpose

Operational step-by-step flows that mirror the physical work done at the
depot and in the field. Each file describes who does what, when, and in
what order.

## Files

| File | Workflow | Time | Apps Used |
|------|----------|------|-----------|
| `40-MORNING-INTAKE-FLOW.md` | Receive parcels, upload manifests, scan receipt | 7:00–9:00 AM | Web Dashboard, Scanner App |
| `41-CALLING-SORTING-FLOW.md` | Call clients, sort into buckets | 9:00 AM–3:00 PM | Caller App, Scanner App |
| `42-DELIVERY-FLOW.md` | Deliver buckets to drop points | 3:00–6:00 PM | Scanner App |
| `43-RECONCILIATION-FLOW.md` | Scan leftovers, collect cash | 6:00–8:00 PM | Scanner App |
| `44-RETURNS-FLOW.md` | Return unsold to companies | Next morning | Web Dashboard |
| `45-DAILY-OPERATIONS-CHECKLIST.md` | Full day checklist + weekly | All day | All apps |

## How to use

- Train new employees by walking through these workflows in order.
- Reference from `modules/` for detailed feature behavior.
- Reference from `build/55-STEP5-INTEGRATION-TESTING.md` for end-to-end testing.
- Each workflow has a checklist at the end — use these for daily operations.

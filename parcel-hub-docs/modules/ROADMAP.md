# modules/ — ROADMAP

## Purpose

Feature-level specifications for every functional module in the Parcel Hub
system. Each file covers one module: its purpose, database tables, features,
and detailed behavior.

## Files

| File | Module | Key Dependency |
|------|--------|---------------|
| `20-COMPANY-MANAGEMENT.md` | Company registration, colors, activation | `companies` table |
| `21-MANIFEST-UPLOAD.md` | CSV/XLSX upload, column mapping, validation | `20-COMPANY-MANAGEMENT` |
| `22-BARCODE-HANDLING.md` | Duplicate barcode resolution, company context | `21-MANIFEST-UPLOAD` |
| `23-CLIENT-CRM.md` | Client profiles, tags, history, auto-suggest | `clients` table |
| `24-DROP-POINT-MANAGEMENT.md` | Shop registration, GPS, map integration | `drop_points` table |
| `25-CALLING-WORKFLOW.md` | Queue loading, call flow, retry rules, locking | `23-CLIENT-CRM`, `24-DROP-POINT-MANAGEMENT` |
| `26-SORTING-BUCKETS.md` | Bucket creation, sorting, labeling | `24-DROP-POINT-MANAGEMENT` |
| `27-DELIVERY-MANIFESTS.md` | PDF runsheet generation per drop point | `26-SORTING-BUCKETS` |
| `28-RECONCILIATION.md` | Leftover scanning, cash collection, shortage | `26-SORTING-BUCKETS` |
| `29-RETURNS-LOGISTICS.md` | Auto-expire, return bins, return manifests | `28-RECONCILIATION` |
| `30-FINANCIAL-TRACKING.md` | Transactions, commissions, company payables | `28-RECONCILIATION`, `29-RETURNS-LOGISTICS` |
| `31-NOTIFICATIONS-ALERTS.md` | UI alerts, cron jobs, real-time updates | All modules |

## How to use

- When building a specific feature, reference the corresponding module file.
- Module files are referenced by the app specs (`apps/`) and build steps
  (`build/`).
- The numbering (20-31) is sequential — no gaps, add new modules at the end.

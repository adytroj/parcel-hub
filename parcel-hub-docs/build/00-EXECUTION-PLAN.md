# Execution Plan — ParcelHub Build, Dissected into Session-Sized Chunks

> **Companion file:** `00-PROGRESS-LOG.md` (the live state) and
> `00-RESUME-PROTOCOL.md` (the rules).
>
> **How to use this file:** Find the chunk ID the progress log points you
> to. Read that chunk's **Read** list. Open ONLY those doc files. Do the
> work. Do not read other chunks in this file unless you need to find the
> "next chunk" ID after completing one.

---

## Conventions

- **Chunk ID format:** `<step>.<n>` (e.g. `2.4`). Steps match the
  existing `50-...` through `55-...` build docs.
- **Chunk size target:** 30–60 minutes of focused AI work, one feature
  per chunk.
- **Per chunk, you get:**
  - **Goal** — one line stating what done looks like.
  - **Read** — the doc files the AI must open for THIS chunk only.
- **Total chunks:** 55.
- **Order is mandatory.** Do not skip ahead. Each chunk depends on the
  state produced by the previous one.

---

## Step 1 — Supabase Database + Auth + RLS  (5 chunks)

| ID | Goal | Read |
|----|------|------|
| 1.1 | Supabase project created; URL + anon key saved into `00-PROGRESS-LOG.md` env snapshot; db password stored securely offline. | `build/51-STEP1-SUPABASE.md` (Task 1 only) |
| 1.2 | All 14 tables + indexes + triggers from the schema SQL exist in Supabase; Table Editor shows them. | `03-DATABASE-SCHEMA.md` |
| 1.3 | RLS enabled on all 14 tables with every policy from the auth doc; Authentication → Policies shows them. | `04-USER-ROLES-AUTH.md` |
| 1.4 | Admin auth user created in Supabase AND linked to a row in `employees` with `role='admin'`; login works. | `build/51-STEP1-SUPABASE.md` (Task 4 only) |
| 1.5 | Seed data inserted: 2 companies (different colors), 5 drop points (Nabeul/Grombalia GPS), 1 manifest, 5 parcels in `awaiting_call`. | `build/51-STEP1-SUPABASE.md` (Task 5 only) |

---

## Step 2 — Admin Web Dashboard (React + Vite + TS + Tailwind)  (22 chunks)

| ID | Goal | Read |
|----|------|------|
| 2.1 | Vite + React + TS project scaffolded at `web-dashboard/`; Tailwind configured; `src/lib/supabase.ts` + `.env` created; build runs. | `02-TECH-STACK.md`, `build/52-STEP2-WEB-DASHBOARD.md` (2.1 only) |
| 2.2 | Supabase auth session wired into a React Context; `/login` page accepts email+password; non-admin users see "Access Denied". | `04-USER-ROLES-AUTH.md` (Roles section), `apps/10-ADMIN-WEB-DASHBOARD.md` (Authentication section) |
| 2.3 | App shell with sidebar navigation listing all 13 dashboard pages + logout button; protected route wrapper redirects to `/login` when unauthenticated. | `apps/10-ADMIN-WEB-DASHBOARD.md` (Pages list only) |
| 2.4 | Companies list page: table with name, color swatch, contact, phone, active toggle; pulls live from Supabase. | `modules/20-COMPANY-MANAGEMENT.md` (Features + Color Palette sections) |
| 2.5 | Add/Edit/Deactivate company modal works; color picker suggests unused palette colors; deactivation sets `is_active=false`. | `modules/20-COMPANY-MANAGEMENT.md` (full) |
| 2.6 | Drop points list page: table with name, address, GPS, owner, phone, active toggle. | `modules/24-DROP-POINT-MANAGEMENT.md` (Admin Features → Add + List) |
| 2.7 | Add/Edit drop point form with Leaflet map click to set GPS pin; deactivate works; drill-down shows current parcels at that drop point. | `modules/24-DROP-POINT-MANAGEMENT.md` (full) |
| 2.8 | Manifest upload Step 1+2: company dropdown + drag-drop CSV/XLSX upload; file parsed with PapaParse/SheetJS into in-memory rows. | `modules/21-MANIFEST-UPLOAD.md` (Standard CSV Template + Upload Flow steps 1-3) |
| 2.9 | Manifest upload Step 3: column mapping UI when file headers don't match the standard template. | `modules/21-MANIFEST-UPLOAD.md` (Upload Flow step 4 + File Format Examples) |
| 2.10 | Manifest upload Step 4+5: validation (required fields, numeric prices, non-empty barcodes), duplicate detection within + across manifests, confirm insert into `parcels` + `manifests`. | `modules/21-MANIFEST-UPLOAD.md` (full), `modules/22-BARCODE-HANDLING.md` (At Upload Time only) |
| 2.11 | Manifest upload manual entry fallback form (one parcel at a time, "Save & Add Another" / "Save & Close"). | `modules/21-MANIFEST-UPLOAD.md` (Manual Entry Fallback) |
| 2.12 | Parcel grid page: master table with all parcels, color badges for company + status, age + deadline countdown columns, pagination at 50/page. | `apps/10-ADMIN-WEB-DASHBOARD.md` (Parcel Grid section), `05-PARCEL-LIFECYCLE.md` (Status Definitions) |
| 2.13 | Parcel grid filters: company, status, drop point, date range, free-text search by barcode/phone/name; row click opens detail drawer. | `apps/10-ADMIN-WEB-DASHBOARD.md` (Parcel Grid section) |
| 2.14 | Parcel detail drawer: full info, status history timeline (from `parcel_status_history`), call logs, link to client CRM, admin override dropdown with reason note. | `05-PARCEL-LIFECYCLE.md` (full), `06-DEFAULT-DECISIONS.md` (Admin Override & Audit Trail) |
| 2.15 | Delivery manifest generator: select drop point → auto-populate `status='loaded_to_bucket'` parcels → generate PDF via `@react-pdf/renderer` → "Mark as Printed" sets `printed=true`. | `modules/27-DELIVERY-MANIFESTS.md` (full), `apps/10-ADMIN-WEB-DASHBOARD.md` (PDF Templates → Delivery Manifest) |
| 2.16 | Reconciliation view: per drop point show parcels delivered, scanned remaining, computed sold, expected/collected/shortage, commission earned, "Settle Transaction" button. | `modules/28-RECONCILIATION.md` (full), `modules/30-FINANCIAL-TRACKING.md` (Transaction Record) |
| 2.17 | Returns management page: "Awaiting Return" list (not_picked_up, refused, cancelled) + return manifest PDF per company + "Mark Returned to Company" action. | `modules/29-RETURNS-LOGISTICS.md` (full), `apps/10-ADMIN-WEB-DASHBOARD.md` (PDF Templates → Return Manifest) |
| 2.18 | Financial dashboard: daily summary cards, weekly company payables report, weekly shop commission report with "Paid" toggle, shop debt tracker (red >50 DT, yellow >20 DT, green ≤20 DT). | `modules/30-FINANCIAL-TRACKING.md` (full), `06-DEFAULT-DECISIONS.md` (Financial Reconciliation) |
| 2.19 | Client CRM view: search by phone, profile with stats/tags/notes, parcel history (limited to 3 months), admin can edit tags + notes. | `modules/23-CLIENT-CRM.md` (full) |
| 2.20 | User management: employee list, "Add Employee" form (creates Supabase auth user + employees row + sets role), edit role, deactivate. | `04-USER-ROLES-AUTH.md` (Authentication section), `apps/10-ADMIN-WEB-DASHBOARD.md` (User Management section) |
| 2.21 | Dashboard home: 5 stats cards (awaiting call, confirmed, delivered, sold, returned), map widget with 20 colored drop point markers, urgent alerts panel (expired parcels, 5th-call parcels, shops in debt), quick action buttons. | `apps/10-ADMIN-WEB-DASHBOARD.md` (Dashboard section), `modules/31-NOTIFICATIONS-ALERTS.md` (Admin Dashboard Alerts) |
| 2.22 | Settings page: default holding period (72h), max call attempts/day (5), retry interval (2h), max hold extension (7d), commission rate (1 DT), debt threshold (50 DT); stored in a `settings` table or JSON config row. | `apps/10-ADMIN-WEB-DASHBOARD.md` (Settings section) |

---

## Step 3 — Scanner App (React Native + Expo)  (12 chunks)

| ID | Goal | Read |
|----|------|------|
| 3.1 | Expo app scaffolded at `scanner-app/`; `src/lib/supabase.ts` + `.env` (with `EXPO_PUBLIC_*` keys) created; React Navigation bottom tabs installed; app boots in Expo Go. | `02-TECH-STACK.md`, `build/53-STEP3-SCANNER-APP.md` (3.1 only) |
| 3.2 | Login screen: email + password via Supabase Auth; role check rejects anyone not in `scanner/driver/admin`; session persists in AsyncStorage. | `04-USER-ROLES-AUTH.md` (Roles section), `apps/11-SCANNER-APP.md` (Authentication) |
| 3.3 | Home screen with 4 large buttons (Scan to Bucket, Reconcile Drop Point, Return Scan, Delivery Check-in) + employee name + role at top. | `apps/11-SCANNER-APP.md` (Home Screen) |
| 3.4 | Scan to Bucket — company selector: colored button grid of active companies; tapping one sets company context for the session. | `apps/11-SCANNER-APP.md` (Scan to Bucket → Select Company), `modules/20-COMPANY-MANAGEMENT.md` (Color Palette) |
| 3.5 | Scan to Bucket — drop point selector: searchable list of active drop points, shows today's bucket status; auto-creates `buckets` row for today+drop_point if none. | `apps/11-SCANNER-APP.md` (Scan to Bucket → Select Drop Point), `modules/26-SORTING-BUCKETS.md` (Bucket Creation + Sorting Flow steps 1-4) |
| 3.6 | Scan to Bucket — camera + barcode scan: viewfinder fills screen, top bar shows company+bucket, bottom shows scan count, sound + haptic on each scan. | `apps/11-SCANNER-APP.md` (Scan to Bucket → Scan View + Sound & Haptic Reference) |
| 3.7 | Scan to Bucket — scan outcomes: found-and-confirmed → load; found-and-awaiting_call → override prompt; not-found-for-company but found-elsewhere → duplicate popup; not-found-anywhere → red screen + manual entry; already-scanned → orange warning. | `apps/11-SCANNER-APP.md` (Scan to Bucket → On Each Scan), `modules/22-BARCODE-HANDLING.md` (At Scan Time), `modules/26-SORTING-BUCKETS.md` (Sorting Flow step 5) |
| 3.8 | Scan to Bucket — "Finish Sorting" summary: shows count loaded + drop point name; commits any pending state. | `apps/11-SCANNER-APP.md` (Scan to Bucket → Done) |
| 3.9 | Reconcile Drop Point — load: select drop point, fetch all active parcels across up to 3 active buckets, summary header "X active parcels, Y DT total". | `apps/11-SCANNER-APP.md` (Reconcile → flow steps 1-3), `modules/28-RECONCILIATION.md` (Reconciliation Flow steps 1-3), `06-DEFAULT-DECISIONS.md` (Multi-Day Buckets at Drop Points) |
| 3.10 | Reconcile Drop Point — scan + live calc: each leftover scan marks "remaining" locally; live calculation updates remaining/sold/cash/commission; cash collection input + shortage reason dropdown; "Confirm Reconciliation" commits DB changes + creates transaction + updates shop_commissions. | `apps/11-SCANNER-APP.md` (Reconcile → flow steps 4-7), `modules/28-RECONCILIATION.md` (Reconciliation Flow steps 4-7 + On Confirm), `modules/30-FINANCIAL-TRACKING.md` (Transaction Record) |
| 3.11 | Return Scan screen: no company pre-select; scan → search all companies; on match set `status='returned_to_depot'` + show company color for bin sorting; on duplicate show select-company popup; reason selector (Not Picked Up, Refused, Damaged, Wrong Address, Other); daily summary counter. | `apps/11-SCANNER-APP.md` (Return Scan), `modules/22-BARCODE-HANDLING.md` (At Reconciliation), `modules/29-RETURNS-LOGISTICS.md` (Return Triggers + Return Bins at Depot) |
| 3.12 | Delivery Check-in screen: select drop point, list today's undelivered buckets, "Mark Delivered" sets all bucket parcels to `delivered_to_drop_point` + `holding_deadline=now+72h`; confirmation shows deadline. | `apps/11-SCANNER-APP.md` (Delivery Check-in), `05-PARCEL-LIFECYCLE.md` (72-Hour Timer Rules), `workflows/42-DELIVERY-FLOW.md` (Step 3) |

---

## Step 4 — Caller App (React Native + Expo)  (10 chunks)

| ID | Goal | Read |
|----|------|------|
| 4.1 | Expo app scaffolded at `caller-app/`; `src/lib/supabase.ts` + `.env` created; React Navigation stack+tabs installed; app boots in Expo Go. | `02-TECH-STACK.md`, `build/54-STEP4-CALLER-APP.md` (4.1 only) |
| 4.2 | Login screen: email + password via Supabase Auth; role check rejects anyone not `caller`/`admin`; session persists in AsyncStorage. | `04-USER-ROLES-AUTH.md` (Roles section), `apps/12-CALLER-APP.md` (Authentication) |
| 4.3 | Call queue screen: fetch parcels with `status IN ('awaiting_call','no_answer')` AND `next_call_after` due; auto-refresh every 30s; pull-to-refresh; top bar with employee name + date + today's stats. | `apps/12-CALLER-APP.md` (Call Queue Screen layout + Multi-Parcel Grouping Logic), `modules/25-CALLING-WORKFLOW.md` (Queue Loading SQL) |
| 4.4 | Queue priority sort: last chance (red border) → no-answer-retry-due (yellow) → new-awaiting (green) → overdue (orange); group multiple parcels by `client_phone` into one card. | `modules/25-CALLING-WORKFLOW.md` (Queue Loading SQL ORDER BY), `apps/12-CALLER-APP.md` (Queue List + Parcel Card grouped variant), `06-DEFAULT-DECISIONS.md` (Caller Queue Management + Client with Multiple Parcels) |
| 4.5 | Call action: [Call] button opens native dialer via `Linking.openURL('tel:...')`; sets parcel(s) to `call_in_progress`; 10-min auto-unlock timer; other callers don't see locked parcels; swipe right = skip, swipe left = quick no-answer. | `apps/12-CALLER-APP.md` (Actions per card + Locking Mechanism), `modules/25-CALLING-WORKFLOW.md` (Locking) |
| 4.6 | Parcel detail (in-call) screen: full parcel info + client CRM data (preferred drop point, total orders, cancellation rate, tags, notes, last called); attempt counter + 5th-attempt warning banner. | `apps/12-CALLER-APP.md` (Parcel Detail Screen), `modules/23-CLIENT-CRM.md` (Caller App — Client History Display + Auto-Suggest Drop Point) |
| 4.7 | Outcome buttons: Confirmed → opens map; No Answer → +2h retry, disappears from queue; Refused → `refused_by_client` + `clients.total_cancelled+=1`; Postponed → set `next_call_after`; Wrong Number → `refused_by_client` + add `wrong_number` tag. Each inserts a `call_logs` row. | `modules/25-CALLING-WORKFLOW.md` (Call Flow outcomes + Retry Rules), `modules/23-CLIENT-CRM.md` (When Caller Confirms a Drop Point) |
| 4.8 | Map selection screen: show all active drop points as numbered pins, pin color by parcel count (green/yellow/red), highlight client's preferred pin in blue with star, tap → confirm → assign `assigned_drop_point_id` to all client's parcels + set `status='confirmed'` + update client CRM (preferred_drop_point_id, total_orders+=1, last_called_at=now). | `apps/12-CALLER-APP.md` (Map Selection Screen), `modules/24-DROP-POINT-MANAGEMENT.md` (Caller App — Map Integration) |
| 4.9 | Client notes screen: free-text notes + tag toggle chips (polite, aggressive, always_cancels, wrong_number, pays_reliably, speaks_arabic_only, VIP, do_not_call_after_8pm); save to `clients` table. | `apps/12-CALLER-APP.md` (Client Notes Screen), `modules/23-CLIENT-CRM.md` (Tags System) |
| 4.10 | Call summary (end-of-day) screen: stats (called today, confirmed, no answer, refused, wrong number) + scrollable list of today's outcomes. | `apps/12-CALLER-APP.md` (Call Summary Screen) |

---

## Step 5 — Integration, Testing, Cron, Deploy  (6 chunks)

| ID | Goal | Read |
|----|------|------|
| 5.1 | End-to-end happy path: upload 15-parcel manifest (10 Company A + 5 Company B) → scan to verify → call all 15 (10 confirmed, 3 refused, 2 no-answer) → sort into buckets → generate delivery manifest PDFs → mark delivered → reconcile (sell some, return some) → check financial dashboard → return flow. Verify counts and money match at each stage. | `build/55-STEP5-INTEGRATION-TESTING.md` (5.1 only), `workflows/40-MORNING-INTAKE-FLOW.md` through `workflows/44-RETURNS-FLOW.md` |
| 5.2 | Set up Supabase `pg_cron` schedules: hourly auto-expire of parcels past 72h `holding_deadline` (or `hold_extended_until`), hourly auto-cancel of `no_answer` parcels older than 3 days. Add a "Check Deadlines" admin button as fallback. | `build/55-STEP5-INTEGRATION-TESTING.md` (5.2 Option A), `modules/29-RETURNS-LOGISTICS.md` (72-Hour Auto-Cancel), `modules/31-NOTIFICATIONS-ALERTS.md` (Cron Job) |
| 5.3 | Multi-caller locking test: open caller app on 2 devices, both load queue, caller A opens parcel → caller B doesn't see it; after 10 min lock auto-releases. | `build/55-STEP5-INTEGRATION-TESTING.md` (5.3), `06-DEFAULT-DECISIONS.md` (Caller Queue Management) |
| 5.4 | Duplicate barcode test: upload manifest for Company A with barcode `9999` and for Company B with same `9999`; scan under Company A → works; scan under Company B → works; return-scan (no pre-select) → popup appears; same barcode scanned next day → re-evaluates (resets daily). | `build/55-STEP5-INTEGRATION-TESTING.md` (5.4), `modules/22-BARCODE-HANDLING.md` (full), `06-DEFAULT-DECISIONS.md` (Scanner Practical Handling) |
| 5.5 | Edge case sweep: walk through every case in `60-EDGE-CASES.md` (15 cases); for each, set up the scenario, exercise the handling, log pass/fail in the progress log. | `reference/60-EDGE-CASES.md` (full), `reference/61-ERROR-HANDLING.md` (full) |
| 5.6 | Deploy: web dashboard to Netlify or Vercel (connect GitHub, set `VITE_SUPABASE_*` env vars, build command `npm run build`); build scanner + caller APKs via `eas-cli build --platform android --profile preview`; install APKs on test phones. | `build/55-STEP5-INTEGRATION-TESTING.md` (5.7), `02-TECH-STACK.md` (Web Hosting row) |

---

## Quick Stats

- **Step 1:** 5 chunks (~2-4 sessions)
- **Step 2:** 22 chunks (~10-15 sessions, biggest step)
- **Step 3:** 12 chunks (~6-8 sessions)
- **Step 4:** 10 chunks (~5-7 sessions)
- **Step 5:** 6 chunks (~3-4 sessions)
- **Total:** 55 chunks → ~26-38 AI sessions end-to-end

---

## After the Last Chunk

When chunk 5.6 is done, do NOT declare victory in the log. Instead:

1. Run the full daily operations checklist (`workflows/45-DAILY-OPERATIONS-CHECKLIST.md`) for one real business day.
2. Log any defects found in **Gotchas** under "Post-launch defects".
3. Propose follow-up chunks (e.g., offline mode, WhatsApp integration) in **Proposed plan changes** for the human to approve.

The plan is finished when the business has run for 5 consecutive real days without a workflow-blocking defect.

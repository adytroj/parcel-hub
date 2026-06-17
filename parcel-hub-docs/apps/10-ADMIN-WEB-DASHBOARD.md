# App: Admin Web Dashboard

## Overview
Desktop-first React web application. The master control center for the
admin (business owner). Runs in a browser. Hosted on Netlify/Vercel.

## Tech
- React + Vite + TypeScript
- Tailwind CSS
- Supabase JS Client
- @react-pdf/renderer for PDF generation
- PapaParse + SheetJS for CSV/XLSX parsing
- react-leaflet or @react-google-maps/api for maps

## Authentication
- Login page: email + password (Supabase Auth).
- Only users with role `admin` can access (others get "Access Denied").
- Session persists via Supabase session.

## Pages & Screens

### 1. Dashboard (Home)
- **Stats Cards**: Today's parcels (awaiting call, confirmed, delivered,
  sold, returned).
- **Map Widget**: All 20 drop points with colored markers. Marker color
  intensity = number of parcels. Click marker → see parcel list for that
  point.
- **Urgent Alerts Panel**: Parcels past 72h deadline. Parcels at 5th call
  attempt. Shops with debt.
- **Quick Actions**: Upload Manifest, Add Company, Add Drop Point,
  Generate Delivery Manifest.

### 2. Company Management
- Table of all companies: name, color swatch, contact, active toggle.
- "Add Company" form: name, color (color picker), contact person, phone,
  email.
- "Edit Company" form.
- "Deactivate Company" button (soft delete).

### 3. Drop Point Management
- Table of all drop points: name, address, GPS, owner, phone, active.
- "Add Drop Point" form with map click to set GPS coordinates.
- "Edit Drop Point" form.
- View current parcels at each drop point (drill-down).

### 4. Manifest Upload
- **Step 1: Select Company** — dropdown of active companies.
- **Step 2: Upload File** — drag-drop CSV/XLSX or click to browse.
- **Step 3: Column Mapping** — if columns don't match standard template,
  show dropdowns to map each column:
  - Standard columns: `barcode`, `expediteur_name`, `expediteur_phone`,
    `client_name`, `client_phone`, `rough_location`, `price`, `description`.
- **Step 4: Preview & Validate** — show first 5 rows. System checks:
  - All barcodes non-empty?
  - All client phones present?
  - Prices numeric?
  - Duplicate barcodes within this manifest? (warn)
  - Duplicate barcodes across OTHER active manifests? (flag with red badge
    showing conflicting company names)
- **Step 5: Confirm Upload** — insert rows into `parcels` table with
  `company_id`, `manifest_id`, status = `awaiting_call`.
- **Manual Entry Fallback**: button "Enter Manually" opens a form to type
  one parcel at a time (for paper-only rancheets).

### 5. Parcel Grid
- Master table of all parcels. Columns: barcode, company (color badge),
  client name, phone, price, status (colored badge), drop point, age
  (time since upload), deadline countdown.
- **Filters**: company, status, drop point, date range, search by
  barcode/phone/name.
- **Row Click**: opens parcel detail drawer with:
  - Full parcel info.
  - Status history timeline.
  - Call logs.
  - Client CRM profile link.
  - Admin override dropdown (change status with reason note).

### 6. Call Queue Overview
- Read-only view of what callers see. Shows:
  - Parcels awaiting call today.
  - Overdue no-answer parcels.
  - Parcels in "last chance" (hour 60-72).
- No actions here — just monitoring.

### 7. Delivery Manifest Generator
- **Step 1: Select Drop Point** — dropdown or map click.
- **Step 2: Select Date** — defaults to today.
- **Step 3: Auto-populate** — app lists all parcels with
  `assigned_drop_point_id = selected` and `status = 'confirmed'` (not yet
  loaded to bucket).
- **Step 4: Print** — generates PDF with:
  - Header: Drop point name, date, total parcels, total value.
  - Table: # | Barcode | Client Name | Phone | Price | (empty circle for
    shop owner to mark sold).
  - Footer: Signature line for driver, signature line for shop owner.
- Button: "Mark as Printed" → sets `printed = true` on
  `delivery_manifests` record.

### 8. Reconciliation View
- For each drop point, shows:
  - Parcels delivered (across all active buckets).
  - Parcels scanned as remaining (by driver in scanner app).
  - Parcels computed as sold.
  - Expected cash vs collected cash vs shortage.
  - Commission earned (1 DT × sold count).
- "Settle Transaction" button: marks transaction as settled.
- Weekly commission report per drop point.

### 9. Returns Management
- **Awaiting Return Section**: all parcels with status `not_picked_up` or
  `refused_by_client` or `cancelled_by_system` that are not yet returned
  to depot. Shows: barcode, company, drop point, reason, days overdue.
- **Return Manifest Generator**: select company → generates PDF listing
  all parcels to return to that company. Columns: # | Barcode | Client
  Name | Reason | Drop Point | Original Date.
- **Mark Returned**: after physically giving parcels to company, admin
  clicks "Mark Returned to Company" → status = `returned_to_company`,
  `returned_to_company_at = now()`.

### 10. Financial Dashboard
- **Daily Summary**: total COD collected, total commissions owed, total
  company payables.
- **Weekly Report per Company**: parcels delivered, parcels returned,
  COD collected, net payable. Export to PDF/CSV.
- **Weekly Commission Report per Drop Point**: parcels sold, commission
  due, is_paid toggle.
- **Shop Debt Tracker**: cumulative shortage per drop point. Red warning
  if > 50 DT.

### 11. Client CRM (Admin View)
- Search by phone number.
- Client profile: name, phone, preferred drop point, total orders,
  delivered count, cancelled count, cancellation rate, tags, notes,
  last called.
- Parcel history for this client (all parcels ever, limited to 3 months).
- Admin can edit tags and notes.

### 12. User Management
- List of employees: name, email, role, active.
- "Add Employee" form: name, email, role (dropdown), phone.
  - Creates auth user via Supabase Admin API. Sends invite email.
- "Edit Employee": change role, deactivate.
- Only admin can access this page.

### 13. Settings
- App-wide settings:
  - Default holding period (72h).
  - Max call attempts per day (5).
  - Call retry interval (2h).
  - Max hold extension (7 days).
  - Commission rate (1 DT).
  - Debt threshold (50 DT).
- Stored in a `settings` table or a single JSON config row.

## PDF Templates

### Delivery Manifest PDF
```
┌─────────────────────────────────────────┐
│ PARCEL HUB — DELIVERY MANIFEST          │
│ Drop Point: [Name]    Date: [Date]      │
│ Total Parcels: [N]    Total Value: [V]  │
├───┬──────────┬──────────┬──────┬───────┬─┤
│ # │ Barcode  │  Client  │Phone │ Price │✓│
├───┼──────────┼──────────┼──────┼───────┼─┤
│ 1 │1234567890│Ahmed Ben │555.. │15.000 │○│
│ 2 │1234567891│Sami Tr   │555.. │22.500 │○│
├───┴──────────┴──────────┴──────┴───────┴─┤
│ Driver Signature: ______ Shop: ______    │
└─────────────────────────────────────────┘
```

### Return Manifest PDF
```
┌─────────────────────────────────────────┐
│ PARCEL HUB — RETURN MANIFEST            │
│ Company: [Name]    Date: [Date]         │
│ Total Returns: [N]                      │
├───┬──────────┬──────────┬────────┬──────┤
│ # │ Barcode  │  Client  │ Reason │ Drop │
├───┼──────────┼──────────┼────────┼──────┤
│ 1 │1234567890│Ahmed Ben │No pick │ DP 3 │
└───┴──────────┴──────────┴────────┴──────┘
```

# Step 2: Admin Web Dashboard

## Objective
Build the React web dashboard. The admin's control center.

## Prerequisites
- Step 1 complete (Supabase project running with test data).
- Node.js installed.

## AI Prompt Template
You are building the Admin Web Dashboard for a parcel delivery management
system. The tech stack is React + Vite + TypeScript + Tailwind CSS +
Supabase JS client.

Read these documentation files:
- 01-PROJECT-OVERVIEW.md
- 02-TECH-STACK.md
- 03-DATABASE-SCHEMA.md
- 04-USER-ROLES-AUTH.md
- 05-PARCEL-LIFECYCLE.md
- 06-DEFAULT-DECISIONS.md
- apps/10-ADMIN-WEB-DASHBOARD.md
- modules/20-COMPANY-MANAGEMENT.md
- modules/21-MANIFEST-UPLOAD.md
- modules/24-DROP-POINT-MANAGEMENT.md
- modules/27-DELIVERY-MANIFESTS.md
- modules/28-RECONCILIATION.md
- modules/29-RETURNS-LOGISTICS.md
- modules/30-FINANCIAL-TRACKING.md

Build the following pages in this order. After each page, test it before
moving to the next.

## Build Order (Sub-Steps)

### 2.1: Project Setup
```bash
npm create vite@latest web-dashboard -- --template react-ts
cd web-dashboard
npm install @supabase/supabase-js
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```
- Configure Tailwind (content paths, theme colors).
- Create `src/lib/supabase.ts`:
```typescript
import { createClient } from '@supabase/supabase-js';
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = createClient(supabaseUrl, supabaseKey);
```
- Create `.env` with Supabase URL and anon key.

### 2.2: Auth & Layout
- Login page (email + password).
- Auth context (Zustand store or React Context).
- Protected route wrapper.
- Sidebar navigation layout with all menu items.
- Logout button.

### 2.3: Company Management Page
- List companies (table with color swatch).
- Add company form (name, color picker, contact, phone, email).
- Edit company.
- Deactivate company.

### 2.4: Drop Point Management Page
- List drop points (table).
- Add drop point form with map click (use Leaflet or Google Maps).
- Edit drop point.
- Deactivate drop point.

### 2.5: Manifest Upload Page
- Company dropdown.
- File upload (CSV/XLSX) with drag-drop.
- Column mapping UI.
- Preview table (first 5 rows).
- Duplicate detection logic.
- Confirm upload → insert into Supabase.
- Manual entry form (one parcel at a time).

### 2.6: Parcel Grid Page
- Master table with all parcels.
- Filters: company, status, drop point, date, search.
- Color badges for company and status.
- Row click → detail drawer with:
  - Full info.
  - Status history (from `parcel_status_history`).
  - Call logs.
  - Admin override dropdown.

### 2.7: Delivery Manifest Generator
- Select drop point.
- Auto-populate confirmed parcels.
- Generate PDF with @react-pdf/renderer.
- Print button.
- Mark as printed.

### 2.8: Reconciliation View
- Per drop point: parcels delivered, remaining, sold, cash.
- Transaction records.
- Settle button.
- Weekly commission report.

### 2.9: Returns Management
- Awaiting return list (not_picked_up, refused, cancelled).
- Generate return manifest PDF per company.
- Mark returned to company.

### 2.10: Financial Dashboard
- Daily summary cards.
- Weekly company payables report.
- Weekly shop commission report.
- Shop debt tracker.

### 2.11: Client CRM View
- Search by phone.
- Client profile with stats, tags, notes.
- Parcel history.

### 2.12: User Management
- Employee list.
- Add employee (creates Supabase auth user).
- Edit role / deactivate.

### 2.13: Dashboard Home
- Stats cards.
- Map widget with drop point markers.
- Urgent alerts panel.

## Done Criteria
- [ ] Admin can login
- [ ] Can add/edit companies and drop points
- [ ] Can upload CSV manifest and see parcels in grid
- [ ] Can generate and print delivery manifest PDF
- [ ] Can view reconciliation data
- [ ] Can generate return manifest PDF
- [ ] Can view financial reports
- [ ] Can search clients
- [ ] Can manage employees
- [ ] Dashboard home shows stats and alerts

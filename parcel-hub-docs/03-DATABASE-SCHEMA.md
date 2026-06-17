# Database Schema (Supabase / PostgreSQL)

This is the single source of truth. Create this entire schema in your
Supabase SQL Editor before building any app.

## Full SQL

```sql
-- ============================================================
-- ENABLE EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. COMPANIES
-- ============================================================
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  color TEXT NOT NULL DEFAULT '#CCCCCC',
  contact_person TEXT,
  phone TEXT,
  email TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 2. DROP POINTS
-- ============================================================
CREATE TABLE drop_points (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  gps_lat DOUBLE PRECISION,
  gps_lng DOUBLE PRECISION,
  address TEXT,
  shop_owner_name TEXT,
  shop_owner_phone TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 3. EMPLOYEES (extends Supabase auth.users)
-- ============================================================
CREATE TABLE employees (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'scanner'
    CHECK (role IN ('admin', 'caller', 'scanner', 'driver')),
  phone TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 4. BUCKETS (Physical sorting bins — created before parcels
--    because parcels FK-refs buckets)
-- ============================================================
CREATE TABLE buckets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  drop_point_id UUID REFERENCES drop_points(id),
  manifest_date DATE NOT NULL,
  is_return_bucket BOOLEAN DEFAULT false,
  company_id UUID REFERENCES companies(id),
  label TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 5. DELIVERY MANIFESTS (Driver runsheets per drop point —
--    created before parcels because parcels FK-refs delivery_manifests)
-- ============================================================
CREATE TABLE delivery_manifests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID REFERENCES employees(id),
  drop_point_id UUID REFERENCES drop_points(id),
  delivery_date DATE NOT NULL,
  total_parcels INT DEFAULT 0,
  total_value DECIMAL(10,3) DEFAULT 0,
  printed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 6. MANIFESTS (Rancheet uploads)
-- ============================================================
CREATE TABLE manifests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  upload_date TIMESTAMPTZ DEFAULT now(),
  file_name TEXT,
  total_parcels INT DEFAULT 0,
  total_value DECIMAL(10,3) DEFAULT 0,
  status TEXT DEFAULT 'active'
    CHECK (status IN ('active', 'closed', 'returned')),
  uploaded_by UUID REFERENCES employees(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 7. PARCELS
-- ============================================================
CREATE TABLE parcels (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  manifest_id UUID REFERENCES manifests(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  original_barcode TEXT NOT NULL,
  expediteur_name TEXT,
  expediteur_phone TEXT,
  client_name TEXT,
  client_phone TEXT,
  rough_location TEXT,
  price DECIMAL(10,3) DEFAULT 0,
  description TEXT,
  status TEXT DEFAULT 'awaiting_call'
    CHECK (status IN (
      'awaiting_call',
      'call_in_progress',
      'no_answer',
      'confirmed',
      'refused_by_client',
      'cancelled_by_system',
      'loaded_to_bucket',
      'delivered_to_drop_point',
      'awaiting_pickup',
      'picked_up',
      'not_picked_up',
      'returned_to_depot',
      'returned_to_company'
    )),
  assigned_drop_point_id UUID REFERENCES drop_points(id),
  bucket_id UUID REFERENCES buckets(id),
  delivery_manifest_id UUID REFERENCES delivery_manifests(id),
  holding_deadline TIMESTAMPTZ,
  return_reason TEXT,
  returned_to_company_at TIMESTAMPTZ,
  call_attempt_count INT DEFAULT 0,
  last_called_at TIMESTAMPTZ,
  next_call_after TIMESTAMPTZ,
  hold_extended_until TIMESTAMPTZ,
  is_duplicate_flagged BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Internal tracking: company short code + barcode + manifest date
CREATE INDEX idx_parcels_barcode_company ON parcels(company_id, original_barcode);
CREATE INDEX idx_parcels_status ON parcels(status);
CREATE INDEX idx_parcels_client_phone ON parcels(client_phone);
CREATE INDEX idx_parcels_drop_point ON parcels(assigned_drop_point_id);
CREATE INDEX idx_parcels_deadline ON parcels(holding_deadline);

-- ============================================================
-- 8. CLIENTS (CRM — permanent, keyed by phone number)
-- ============================================================
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone_number TEXT UNIQUE NOT NULL,
  name TEXT,
  preferred_drop_point_id UUID REFERENCES drop_points(id),
  total_orders INT DEFAULT 0,
  total_delivered INT DEFAULT 0,
  total_cancelled INT DEFAULT 0,
  total_returned INT DEFAULT 0,
  cancellation_rate DECIMAL(5,2) GENERATED ALWAYS AS (
    CASE WHEN total_orders > 0
      THEN (total_cancelled::DECIMAL / total_orders) * 100
      ELSE 0 END
  ) STORED,
  tags TEXT[] DEFAULT '{}',
  notes TEXT,
  last_called_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 9. PARCEL STATUS HISTORY (Full audit trail)
-- ============================================================
CREATE TABLE parcel_status_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parcel_id UUID REFERENCES parcels(id) ON DELETE CASCADE,
  old_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES employees(id),
  changed_at TIMESTAMPTZ DEFAULT now(),
  note TEXT
);

CREATE INDEX idx_history_parcel ON parcel_status_history(parcel_id);

-- ============================================================
-- 10. CALL LOGS
-- ============================================================
CREATE TABLE call_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parcel_id UUID REFERENCES parcels(id) ON DELETE CASCADE,
  client_phone TEXT NOT NULL,
  caller_id UUID REFERENCES employees(id),
  call_started_at TIMESTAMPTZ DEFAULT now(),
  call_duration_sec INT,
  outcome TEXT
    CHECK (outcome IN ('confirmed', 'no_answer', 'refused', 'postponed', 'wrong_number', 'other')),
  note TEXT
);

CREATE INDEX idx_call_logs_parcel ON call_logs(parcel_id);
CREATE INDEX idx_call_logs_phone ON call_logs(client_phone);

-- ============================================================
-- 11. TRANSACTIONS (Cash collection from drop points)
-- ============================================================
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  drop_point_id UUID REFERENCES drop_points(id),
  transaction_date DATE NOT NULL,
  expected_amount DECIMAL(10,3) DEFAULT 0,
  collected_amount DECIMAL(10,3) DEFAULT 0,
  shortage DECIMAL(10,3) DEFAULT 0,
  commission_earned DECIMAL(10,3) DEFAULT 0,
  parcels_sold INT DEFAULT 0,
  parcels_remaining INT DEFAULT 0,
  collected_by UUID REFERENCES employees(id),
  is_settled BOOLEAN DEFAULT false,
  settled_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 12. SHOP COMMISSIONS (Weekly accumulation)
-- ============================================================
CREATE TABLE shop_commissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  drop_point_id UUID REFERENCES drop_points(id),
  week_start DATE NOT NULL,
  week_end DATE NOT NULL,
  parcels_delivered INT DEFAULT 0,
  commission_rate DECIMAL(10,3) DEFAULT 1.000,
  total_commission DECIMAL(10,3) DEFAULT 0,
  is_paid BOOLEAN DEFAULT false,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(drop_point_id, week_start)
);

-- ============================================================
-- 13. DUPLICATE BARCODE RESOLUTIONS (Daily cache)
-- ============================================================
CREATE TABLE duplicate_resolutions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  barcode TEXT NOT NULL,
  resolved_company_id UUID REFERENCES companies(id),
  resolved_by UUID REFERENCES employees(id),
  resolved_at DATE DEFAULT CURRENT_DATE,
  parcel_id UUID REFERENCES parcels(id),
  UNIQUE(barcode, resolved_at)
);

-- ============================================================
-- 14. COMPANY PAYABLES (What you owe each company)
-- ============================================================
CREATE TABLE company_payables (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id),
  manifest_id UUID REFERENCES manifests(id),
  total_cod_collected DECIMAL(10,3) DEFAULT 0,
  total_returns_value DECIMAL(10,3) DEFAULT 0,
  net_payable DECIMAL(10,3) DEFAULT 0,
  is_settled BOOLEAN DEFAULT false,
  settled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- TRIGGERS: Auto-update updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER parcels_updated_at
  BEFORE UPDATE ON parcels
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER clients_updated_at
  BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- TRIGGER: Auto-create status history on parcel status change
-- ============================================================
CREATE OR REPLACE FUNCTION log_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO parcel_status_history (parcel_id, old_status, new_status, changed_by, note)
    VALUES (NEW.id, OLD.status, NEW.status, NULL, NEW.notes);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER parcel_status_change
  AFTER UPDATE OF status ON parcels
  FOR EACH ROW EXECUTE FUNCTION log_status_change();
```

## Notes

- `parcels.internal_tracking_code` is NOT a column — it's a conceptual
  identifier: `company_id + '-' + original_barcode`. Use this in app logic
  to distinguish duplicates. (If you want it as a real column, add a
  generated column.)
- `holding_deadline` is set to `now() + interval '72 hours'` when the
  parcel status changes to `delivered_to_drop_point`.
- `call_attempt_count` increments on every call log entry.
- `next_call_after` is set to `now() + interval '2 hours'` on `no_answer`.
- `cancellation_rate` in `clients` is a generated stored column — auto-calculated.

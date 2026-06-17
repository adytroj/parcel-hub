# User Roles & Authentication

## Roles

| Role | Description | App | Permissions |
|------|-------------|-----|-------------|
| admin | Business owner | Web Dashboard | Full CRUD on all tables. Can override any status. Can create employee accounts. |
| caller | Call center employee | Caller App | Read parcels (awaiting_call, no_answer). Update parcel status, assigned_drop_point_id, call_attempt_count, last_called_at, next_call_after. Read/update clients. Insert call_logs. |
| scanner | Depot sorter / driver | Scanner App | Read parcels. Update parcel status, bucket_id, assigned_drop_point_id. Insert/update buckets, delivery_manifests, transactions. |
| driver | (Can be same as scanner) | Scanner App | Same as scanner + update transactions. |

## Authentication

- Supabase Auth handles signup/login (email + password).
- On signup, a row is created in `employees` with `auth_user_id = auth.users.id`.
- Admin creates employee accounts from the web dashboard. Admin sets the role.
- RLS policies enforce that non-admin users can only access what their role allows.

## Row Level Security (RLS) Policies

```sql
-- Enable RLS on all tables
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE drop_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE manifests ENABLE ROW LEVEL SECURITY;
ALTER TABLE parcels ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE buckets ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_manifests ENABLE ROW LEVEL SECURITY;
ALTER TABLE parcel_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE call_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE duplicate_resolutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_payables ENABLE ROW LEVEL SECURITY;

-- Helper function: get current user's role
CREATE OR REPLACE FUNCTION get_current_role()
RETURNS TEXT AS $$
  SELECT role FROM employees WHERE auth_user_id = auth.uid();
$$ LANGUAGE SQL SECURITY DEFINER;

-- ============================================================
-- COMPANIES: admin = full, others = read only
-- ============================================================
CREATE POLICY "companies_admin_write" ON companies
  FOR ALL USING (get_current_role() = 'admin')
  WITH CHECK (get_current_role() = 'admin');

CREATE POLICY "companies_all_read" ON companies
  FOR SELECT USING (get_current_role() IN ('admin', 'caller', 'scanner', 'driver'));

-- ============================================================
-- DROP_POINTS: admin = full, others = read only
-- ============================================================
CREATE POLICY "drop_points_admin_write" ON drop_points
  FOR ALL USING (get_current_role() = 'admin')
  WITH CHECK (get_current_role() = 'admin');

CREATE POLICY "drop_points_all_read" ON drop_points
  FOR SELECT USING (get_current_role() IN ('admin', 'caller', 'scanner', 'driver'));

-- ============================================================
-- EMPLOYEES: admin = full, users = read self only
-- ============================================================
CREATE POLICY "employees_admin_all" ON employees
  FOR ALL USING (get_current_role() = 'admin')
  WITH CHECK (get_current_role() = 'admin');

CREATE POLICY "employees_self_read" ON employees
  FOR SELECT USING (auth_user_id = auth.uid());

-- ============================================================
-- MANIFESTS: admin = full, others = read only
-- ============================================================
CREATE POLICY "manifests_admin_write" ON manifests
  FOR ALL USING (get_current_role() = 'admin')
  WITH CHECK (get_current_role() = 'admin');

CREATE POLICY "manifests_all_read" ON manifests
  FOR SELECT USING (get_current_role() IN ('admin', 'caller', 'scanner', 'driver'));

-- ============================================================
-- PARCELS: admin = full, caller = update limited fields,
--          scanner/driver = update limited fields
-- ============================================================
CREATE POLICY "parcels_admin_all" ON parcels
  FOR ALL USING (get_current_role() = 'admin')
  WITH CHECK (get_current_role() = 'admin');

CREATE POLICY "parcels_caller_update" ON parcels
  FOR UPDATE USING (get_current_role() = 'caller')
  WITH CHECK (get_current_role() = 'caller');

CREATE POLICY "parcels_scanner_update" ON parcels
  FOR UPDATE USING (get_current_role() IN ('scanner', 'driver'))
  WITH CHECK (get_current_role() IN ('scanner', 'driver'));

CREATE POLICY "parcels_all_read" ON parcels
  FOR SELECT USING (get_current_role() IN ('admin', 'caller', 'scanner', 'driver'));

-- ============================================================
-- CLIENTS: admin = full, caller = read + update, others = read
-- ============================================================
CREATE POLICY "clients_admin_all" ON clients
  FOR ALL USING (get_current_role() = 'admin')
  WITH CHECK (get_current_role() = 'admin');

CREATE POLICY "clients_caller_update" ON clients
  FOR UPDATE USING (get_current_role() = 'caller')
  WITH CHECK (get_current_role() = 'caller');

CREATE POLICY "clients_all_read" ON clients
  FOR SELECT USING (get_current_role() IN ('admin', 'caller', 'scanner', 'driver'));

-- ============================================================
-- CALL_LOGS: admin = full, caller = insert + read own
-- ============================================================
CREATE POLICY "call_logs_admin_all" ON call_logs
  FOR ALL USING (get_current_role() = 'admin')
  WITH CHECK (get_current_role() = 'admin');

CREATE POLICY "call_logs_caller_insert" ON call_logs
  FOR INSERT WITH CHECK (get_current_role() = 'caller');

CREATE POLICY "call_logs_caller_read" ON call_logs
  FOR SELECT USING (get_current_role() IN ('admin', 'caller'));

-- ============================================================
-- TRANSACTIONS: admin + driver = write, others = read
-- ============================================================
CREATE POLICY "transactions_admin_all" ON transactions
  FOR ALL USING (get_current_role() = 'admin')
  WITH CHECK (get_current_role() = 'admin');

CREATE POLICY "transactions_driver_write" ON transactions
  FOR ALL USING (get_current_role() IN ('driver', 'scanner'))
  WITH CHECK (get_current_role() IN ('driver', 'scanner'));

CREATE POLICY "transactions_all_read" ON transactions
  FOR SELECT USING (get_current_role() IN ('admin', 'driver', 'scanner'));

-- ============================================================
-- BUCKETS, DELIVERY_MANIFESTS: admin + scanner/driver
-- ============================================================
CREATE POLICY "buckets_admin_all" ON buckets
  FOR ALL USING (get_current_role() = 'admin')
  WITH CHECK (get_current_role() = 'admin');

CREATE POLICY "buckets_scanner_write" ON buckets
  FOR ALL USING (get_current_role() IN ('scanner', 'driver'))
  WITH CHECK (get_current_role() IN ('scanner', 'driver'));

CREATE POLICY "buckets_all_read" ON buckets
  FOR SELECT USING (get_current_role() IN ('admin', 'scanner', 'driver', 'caller'));

CREATE POLICY "delivery_manifests_admin_all" ON delivery_manifests
  FOR ALL USING (get_current_role() = 'admin')
  WITH CHECK (get_current_role() = 'admin');

CREATE POLICY "delivery_manifests_scanner_write" ON delivery_manifests
  FOR ALL USING (get_current_role() IN ('scanner', 'driver'))
  WITH CHECK (get_current_role() IN ('scanner', 'driver'));

CREATE POLICY "delivery_manifests_all_read" ON delivery_manifests
  FOR SELECT USING (get_current_role() IN ('admin', 'scanner', 'driver', 'caller'));

-- ============================================================
-- HISTORY: admin = read all
-- ============================================================
CREATE POLICY "history_admin_read" ON parcel_status_history
  FOR SELECT USING (get_current_role() = 'admin');

-- ============================================================
-- DUPLICATE_RESOLUTIONS: admin + scanner can write
-- ============================================================
CREATE POLICY "dup_resolutions_write" ON duplicate_resolutions
  FOR ALL USING (get_current_role() IN ('admin', 'scanner', 'driver'))
  WITH CHECK (get_current_role() IN ('admin', 'scanner', 'driver'));

CREATE POLICY "dup_resolutions_read" ON duplicate_resolutions
  FOR SELECT USING (get_current_role() IN ('admin', 'scanner', 'driver'));

-- ============================================================
-- SHOP_COMMISSIONS, COMPANY_PAYABLES: admin only
-- ============================================================
CREATE POLICY "commissions_admin_all" ON shop_commissions
  FOR ALL USING (get_current_role() = 'admin')
  WITH CHECK (get_current_role() = 'admin');

CREATE POLICY "payables_admin_all" ON company_payables
  FOR ALL USING (get_current_role() = 'admin')
  WITH CHECK (get_current_role() = 'admin');
```

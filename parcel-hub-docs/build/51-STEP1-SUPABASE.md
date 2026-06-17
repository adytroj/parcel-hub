# Step 1: Supabase Database Setup

## Objective
Create the complete database schema, authentication, and Row Level Security
policies in Supabase. No app code yet.

## Instructions for AI

Read these files and execute:
1. `03-DATABASE-SCHEMA.md` — Run ALL SQL in the Supabase SQL Editor.
2. `04-USER-ROLES-AUTH.md` — Run ALL RLS policy SQL.

## Tasks

### Task 1: Create Supabase Project
- Go to https://supabase.com
- Create new project. Name: "parcel-hub"
- Choose a strong database password. Save it.
- Wait for project to be ready.
- Note the Project URL and anon key (Settings → API).

### Task 2: Run Schema SQL
- Open SQL Editor in Supabase.
- Paste the entire SQL from `03-DATABASE-SCHEMA.md`.
- Run it.
- Verify all tables are created: check Table Editor.

### Task 3: Run RLS SQL
- Paste the entire RLS SQL from `04-USER-ROLES-AUTH.md`.
- Run it.
- Verify: go to Authentication → Policies. Each table should have policies.

### Task 4: Create Admin User
- Go to Authentication → Users.
- Click "Add user" → enter admin email and password.
- This creates a user in `auth.users`.
- Now insert into `employees`:
  ```sql
  INSERT INTO employees (auth_user_id, email, name, role, phone)
  SELECT id, email, 'Admin', 'admin', '00000000'
  FROM auth.users
  WHERE email = '[admin email]';
  ```

### Task 5: Insert Test Data
Insert at least:
- 2 companies (with different colors).
- 5 drop points (with approximate GPS for Nabeul/Grombalia area).
- 1 test manifest with 5 parcels.

```sql
-- Test companies
INSERT INTO companies (name, color, contact_person, phone) VALUES
  ('Company A', '#EF4444', 'Samir', '55111222'),
  ('Company B', '#3B82F6', 'Leila', '55333444');

-- Test drop points (Grombalia / Nabeul area GPS)
INSERT INTO drop_points (name, gps_lat, gps_lng, address, shop_owner_name, shop_owner_phone) VALUES
  ('Kiosk Mohamed Grombalia Centre', 36.6020, 10.4990, 'Avenue Habib Bourguiba, Grombalia', 'Mohamed', '55667788'),
  ('Epicerie Salem Nabeul Nord', 36.4560, 10.7380, 'Rue de la Liberté, Nabeul', 'Salem', '55998877'),
  ('Pharmacie Centrale Grombalia', 36.6010, 10.4980, 'Avenue Farhat Hached, Grombalia', 'Fatma', '55112233'),
  ('Kiosk Ahmed Nabeul Sud', 36.4400, 10.7350, 'Rue des Martyrs, Nabeul', 'Ahmed', '55445566'),
  ('Epicerie Bien Grombalia Est', 36.6050, 10.5050, 'Rue 18 Janvier, Grombalia', 'Naceur', '55778899');

-- Test manifest
INSERT INTO manifests (company_id, file_name, total_parcels, total_value, uploaded_by)
SELECT id, 'test_rancheet.csv', 5, 125.000,
  (SELECT id FROM employees WHERE role = 'admin' LIMIT 1)
FROM companies WHERE name = 'Company A';

-- Test parcels
INSERT INTO parcels (manifest_id, company_id, original_barcode, expediteur_name, expediteur_phone, client_name, client_phone, rough_location, price, description, status) VALUES
  ((SELECT id FROM manifests WHERE file_name = 'test_rancheet.csv'),
   (SELECT id FROM companies WHERE name = 'Company A'),
   '1001', 'Shop TN', '55111222', 'Ahmed Ben Salah', '55223344', 'Grombalia Centre', 25.000, 'T-shirt XL', 'awaiting_call'),
  ((SELECT id FROM manifests WHERE file_name = 'test_rancheet.csv'),
   (SELECT id FROM companies WHERE name = 'Company A'),
   '1002', 'Shop TN', '55111222', 'Sami Trabelsi', '55334455', 'Nabeul Nord', 30.000, 'Shoes', 'awaiting_call'),
  ((SELECT id FROM manifests WHERE file_name = 'test_rancheet.csv'),
   (SELECT id FROM companies WHERE name = 'Company A'),
   '1003', 'Shop TN', '55111222', 'Fatma Gharbi', '55445566', 'Grombalia Est', 15.000, 'Phone case', 'awaiting_call'),
  ((SELECT id FROM manifests WHERE file_name = 'test_rancheet.csv'),
   (SELECT id FROM companies WHERE name = 'Company A'),
   '1004', 'Shop TN', '55111222', 'Naceur Ben Ali', '55667788', 'Nabeul Sud', 40.000, 'Watch', 'awaiting_call'),
  ((SELECT id FROM manifests WHERE file_name = 'test_rancheet.csv'),
   (SELECT id FROM companies WHERE name = 'Company A'),
   '1005', 'Shop TN', '55111222', 'Leila Mansour', '55889900', 'Grombalia Centre', 15.000, 'Scarf', 'awaiting_call');
```

### Task 6: Verify
- Go to Table Editor → parcels. Should see 5 parcels with status
  `awaiting_call`.
- Go to Table Editor → companies. Should see 2 companies.
- Go to Table Editor → drop_points. Should see 5 drop points.

## Done Criteria
- [ ] All tables created
- [ ] RLS enabled on all tables with policies
- [ ] Admin user created and linked in employees
- [ ] Test data inserted
- [ ] Can query data via Supabase JS client (quick test in a Node script)

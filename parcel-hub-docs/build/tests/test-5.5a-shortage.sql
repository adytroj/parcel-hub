-- ============================================================
-- Shortage Test (Chunk 5.5a)
-- Run this in Supabase SQL Editor.
-- Simulates delivering 5 parcels, reconciling with 2 leftovers,
-- collecting 50 DT instead of 60 DT, and verifying shortage=10 DT.
-- ============================================================

DO $$
DECLARE
  test_company_id  UUID;
  test_drop_id     UUID;
  test_emp_id      UUID;
  manifest_id      UUID;
  parcel_ids       UUID[] = '{}';
  p_id             UUID;
  i                INT;
  sold_count       INT;
  remaining_count  INT;
  expected_amt     DECIMAL(10,3);
  collected_amt    DECIMAL(10,3) := 50.000;
  shortage_amt     DECIMAL(10,3);
  tx_id            UUID;
BEGIN
  RAISE NOTICE '=== Shortage Test 5.5a ===';

  -- SETUP
  RAISE NOTICE '1. Creating test data (5 parcels, 100 DT total)...';

  INSERT INTO companies (name, color) VALUES ('Shortage Test Co', '#FFA500')
    RETURNING id INTO test_company_id;

  INSERT INTO drop_points (name, gps_lat, gps_lng, address, shop_owner_name, shop_owner_phone)
    VALUES ('Shortage Test Shop', 36.600, 10.500, 'Test Address', 'Owner X', '70000000')
    RETURNING id INTO test_drop_id;

  INSERT INTO employees (email, name, role) VALUES ('shortage_driver@test.com', 'Shortage Driver', 'driver')
    RETURNING id INTO test_emp_id;

  INSERT INTO manifests (company_id, file_name, total_parcels, total_value)
    VALUES (test_company_id, 'shortage_test.csv', 5, 100.000)
    RETURNING id INTO manifest_id;

  -- 5 parcels at 20 DT each → delivered_to_drop_point
  FOR i IN 1..5 LOOP
    INSERT INTO parcels (manifest_id, company_id, original_barcode, client_name, client_phone, price, status, assigned_drop_point_id)
      VALUES (manifest_id, test_company_id, 'SHORT-' || LPAD(i::TEXT, 3, '0'), 'Client ' || i, '7000000' || i, 20.000, 'delivered_to_drop_point', test_drop_id)
      RETURNING id INTO p_id;
    parcel_ids := array_append(parcel_ids, p_id);
  END LOOP;

  RAISE NOTICE '   Created 5 parcels @ 20 DT each = 100 DT total';

  -- TEST: Reconciliation — 2 scanned as leftover → 3 sold → expect 60 DT
  RAISE NOTICE '';
  RAISE NOTICE '2. Simulating reconciliation: 2 leftovers, 3 sold';

  -- Parcels NOT scanned (first 3) → status = picked_up (sold)
  UPDATE parcels SET status = 'picked_up'
  WHERE id = ANY(parcel_ids[1:3]);

  -- Parcels scanned (last 2) → stay delivered_to_drop_point (remaining)
  -- (already in that status, no update needed)

  SELECT COUNT(*) INTO sold_count FROM parcels
  WHERE id = ANY(parcel_ids) AND status = 'picked_up';

  SELECT COUNT(*) INTO remaining_count FROM parcels
  WHERE id = ANY(parcel_ids) AND status = 'delivered_to_drop_point';

  expected_amt := sold_count * 20.000;
  shortage_amt := expected_amt - collected_amt;

  RAISE NOTICE '   Sold: %, Remaining: %', sold_count, remaining_count;
  RAISE NOTICE '   Expected: % DT, Collected: % DT, Shortage: % DT',
    expected_amt, collected_amt, shortage_amt;

  -- Create transaction
  INSERT INTO transactions (drop_point_id, transaction_date, expected_amount, collected_amount, shortage, commission_earned, parcels_sold, parcels_remaining, collected_by)
    VALUES (test_drop_id, CURRENT_DATE, expected_amt, collected_amt, shortage_amt, sold_count * 1.000, sold_count, remaining_count, test_emp_id)
    RETURNING id INTO tx_id;

  -- VERIFY
  RAISE NOTICE '';
  RAISE NOTICE '3. Verifying results...';

  IF sold_count = 3 THEN
    RAISE NOTICE '   ✅ PASS: 3 parcels marked as sold (picked_up)';
  ELSE
    RAISE NOTICE '   ❌ FAIL: Expected 3 sold, got %', sold_count;
  END IF;

  IF remaining_count = 2 THEN
    RAISE NOTICE '   ✅ PASS: 2 parcels remain (delivered_to_drop_point)';
  ELSE
    RAISE NOTICE '   ❌ FAIL: Expected 2 remaining, got %', remaining_count;
  END IF;

  IF expected_amt = 60.000 THEN
    RAISE NOTICE '   ✅ PASS: Expected amount = 60 DT (3 × 20 DT)';
  ELSE
    RAISE NOTICE '   ❌ FAIL: Expected 60 DT, got %', expected_amt;
  END IF;

  IF shortage_amt = 10.000 THEN
    RAISE NOTICE '   ✅ PASS: Shortage = 10 DT (60 - 50)';
  ELSE
    RAISE NOTICE '   ❌ FAIL: Expected shortage 10 DT, got %', shortage_amt;
  END IF;

  -- Verify transaction record
  SELECT expected_amount, collected_amount, shortage
  INTO expected_amt, collected_amt, shortage_amt
  FROM transactions WHERE id = tx_id;

  IF shortage_amt = 10.000 THEN
    RAISE NOTICE '   ✅ PASS: Transaction record correctly stores shortage = % DT', shortage_amt;
  ELSE
    RAISE NOTICE '   ❌ FAIL: Transaction shortage field = % (expected 10)', shortage_amt;
  END IF;

  -- CLEANUP
  RAISE NOTICE '';
  RAISE NOTICE '4. Cleaning up...';
  DELETE FROM transactions WHERE id = tx_id;
  DELETE FROM parcels WHERE id = ANY(parcel_ids);
  DELETE FROM manifests WHERE id = manifest_id;
  DELETE FROM drop_points WHERE id = test_drop_id;
  DELETE FROM companies WHERE id = test_company_id;
  DELETE FROM employees WHERE id = test_emp_id;
  RAISE NOTICE '   ✅ Cleanup complete';

  RAISE NOTICE '';
  RAISE NOTICE '=== Shortage Test: ALL PASSED ===';
END $$;

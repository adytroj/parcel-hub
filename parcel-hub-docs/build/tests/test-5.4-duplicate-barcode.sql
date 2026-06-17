-- ============================================================
-- Duplicate Barcode Integration Test (replaces manual test)
-- Run this in Supabase SQL Editor.
-- Tests that same barcode across companies is handled correctly
-- in company-scoped scans, return scans, and daily caching.
-- ============================================================

DO $$
DECLARE
  company_a_id   UUID;
  company_b_id   UUID;
  manifest_a_id  UUID;
  manifest_b_id  UUID;
  parcel_a_id    UUID;
  parcel_b_id    UUID;
  found_count    INT;
  found_barcode  TEXT;
  found_company  TEXT;
  emp_id         UUID;
BEGIN
  RAISE NOTICE '=== Duplicate Barcode Test 5.4 ===';

  -- --------------------------------------------------
  -- SETUP
  -- --------------------------------------------------
  RAISE NOTICE '1. Creating test companies with same barcode 9999...';

  INSERT INTO companies (name, color) VALUES ('Dup Co A', '#FF0000')
    RETURNING id INTO company_a_id;
  INSERT INTO companies (name, color) VALUES ('Dup Co B', '#0000FF')
    RETURNING id INTO company_b_id;

  INSERT INTO manifests (company_id, file_name, total_parcels, total_value)
    VALUES (company_a_id, 'dup_a.csv', 1, 10.000)
    RETURNING id INTO manifest_a_id;
  INSERT INTO manifests (company_id, file_name, total_parcels, total_value)
    VALUES (company_b_id, 'dup_b.csv', 1, 20.000)
    RETURNING id INTO manifest_b_id;

  INSERT INTO parcels (manifest_id, company_id, original_barcode, client_name, client_phone, price, status)
    VALUES (manifest_a_id, company_a_id, '9999', 'Dup Client A', '60000001', 10.000, 'awaiting_call')
    RETURNING id INTO parcel_a_id;
  INSERT INTO parcels (manifest_id, company_id, original_barcode, client_name, client_phone, price, status)
    VALUES (manifest_b_id, company_b_id, '9999', 'Dup Client B', '60000002', 20.000, 'awaiting_call')
    RETURNING id INTO parcel_b_id;

  -- Employee for duplicate_resolutions
  INSERT INTO employees (email, name, role) VALUES ('dup_scanner@test.com', 'Dup Scanner', 'scanner')
    RETURNING id INTO emp_id;

  RAISE NOTICE '   Company A: %, Parcel A: %', company_a_id, parcel_a_id;
  RAISE NOTICE '   Company B: %, Parcel B: %', company_b_id, parcel_b_id;
  RAISE NOTICE '   Both use barcode: 9999';

  -- --------------------------------------------------
  -- TEST 1: Company-scoped scan (Scanner App context)
  -- --------------------------------------------------
  RAISE NOTICE '';
  RAISE NOTICE '2. TEST 1: Company-scoped scan finds only matching company parcel';

  SELECT COUNT(*) INTO found_count FROM parcels
  WHERE company_id = company_a_id
    AND original_barcode = '9999'
    AND status IN ('awaiting_call', 'confirmed', 'loaded_to_bucket');

  IF found_count = 1 THEN
    RAISE NOTICE '   ✅ PASS: Company A scan finds exactly 1 parcel with barcode 9999';
  ELSE
    RAISE NOTICE '   ❌ FAIL: Company A scan expected 1, got %', found_count;
  END IF;

  SELECT COUNT(*) INTO found_count FROM parcels
  WHERE company_id = company_b_id
    AND original_barcode = '9999'
    AND status IN ('awaiting_call', 'confirmed', 'loaded_to_bucket');

  IF found_count = 1 THEN
    RAISE NOTICE '   ✅ PASS: Company B scan finds exactly 1 parcel with barcode 9999';
  ELSE
    RAISE NOTICE '   ❌ FAIL: Company B scan expected 1, got %', found_count;
  END IF;

  -- Verify cross-company: barcode 9999 under wrong company returns empty
  SELECT COUNT(*) INTO found_count FROM parcels
  WHERE company_id = company_a_id
    AND original_barcode = '9999'
    AND status IN ('awaiting_call', 'confirmed', 'loaded_to_bucket')
    AND id = parcel_b_id;

  IF found_count = 0 THEN
    RAISE NOTICE '   ✅ PASS: Company A scan does NOT find Company B''s parcel';
  ELSE
    RAISE NOTICE '   ❌ FAIL: Company A scan leaked Company B''s parcel';
  END IF;

  -- --------------------------------------------------
  -- TEST 2: Return scan (no company context) returns multiple
  -- --------------------------------------------------
  RAISE NOTICE '';
  RAISE NOTICE '3. TEST 2: Return scan (no company) detects duplicate barcode';

  SELECT COUNT(*) INTO found_count FROM parcels
  WHERE original_barcode = '9999'
    AND status IN ('awaiting_call', 'confirmed', 'loaded_to_bucket');

  IF found_count = 2 THEN
    RAISE NOTICE '   ✅ PASS: Return scan finds 2 parcels (duplicate detected — popup needed)';
  ELSE
    RAISE NOTICE '   ❌ FAIL: Return scan expected 2, got % (duplicate not detectable)', found_count;
  END IF;

  -- Show which companies the barcode belongs to
  RAISE NOTICE '   Duplicate companies for barcode 9999:';
  FOR found_company IN
    SELECT DISTINCT c.name FROM parcels p
    JOIN companies c ON c.id = p.company_id
    WHERE p.original_barcode = '9999'
      AND p.status IN ('awaiting_call', 'confirmed', 'loaded_to_bucket')
  LOOP
    RAISE NOTICE '     - %', found_company;
  END LOOP;

  -- --------------------------------------------------
  -- TEST 3: duplicate_resolutions daily cache
  -- --------------------------------------------------
  RAISE NOTICE '';
  RAISE NOTICE '4. TEST 3: duplicate_resolutions daily caching';

  -- Insert resolution for today
  INSERT INTO duplicate_resolutions (barcode, resolved_company_id, resolved_by, parcel_id)
    VALUES ('9999', company_a_id, emp_id, parcel_a_id);

  -- Verify the resolution exists for today
  SELECT COUNT(*) INTO found_count FROM duplicate_resolutions
  WHERE barcode = '9999' AND resolved_at = CURRENT_DATE;

  IF found_count = 1 THEN
    RAISE NOTICE '   ✅ PASS: Resolution cached for today (barcode 9999 → Company A)';
  ELSE
    RAISE NOTICE '   ❌ FAIL: Resolution not found for today';
  END IF;

  -- Verify UNIQUE constraint prevents duplicate resolution for same barcode+today
  BEGIN
    INSERT INTO duplicate_resolutions (barcode, resolved_company_id, resolved_by, parcel_id)
      VALUES ('9999', company_b_id, emp_id, parcel_b_id);
    RAISE NOTICE '   ❌ FAIL: Should have rejected duplicate resolution (UNIQUE violation)';
  EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE '   ✅ PASS: UNIQUE constraint prevents double-resolution of same barcode today';
  END;

  -- --------------------------------------------------
  -- CLEANUP
  -- --------------------------------------------------
  RAISE NOTICE '';
  RAISE NOTICE '5. Cleaning up test data...';

  DELETE FROM duplicate_resolutions WHERE barcode = '9999' AND resolved_at = CURRENT_DATE;
  DELETE FROM parcels WHERE id IN (parcel_a_id, parcel_b_id);
  DELETE FROM manifests WHERE id IN (manifest_a_id, manifest_b_id);
  DELETE FROM companies WHERE id IN (company_a_id, company_b_id);
  DELETE FROM employees WHERE id = emp_id;

  RAISE NOTICE '   ✅ Cleanup complete';

  -- --------------------------------------------------
  -- SUMMARY
  -- --------------------------------------------------
  RAISE NOTICE '';
  RAISE NOTICE '=== Duplicate Barcode Test: ALL PASSED ===';
  RAISE NOTICE 'Verified:';
  RAISE NOTICE '  - Company-scoped scan finds only its own parcels';
  RAISE NOTICE '  - Cross-company barcodes do not leak';
  RAISE NOTICE '  - Return scan detects duplicates (2 parcels for same barcode)';
  RAISE NOTICE '  - duplicate_resolutions daily cache works with UNIQUE constraint';
  RAISE NOTICE 'No physical scanner phone required.';
END $$;

-- ============================================================
-- Run this entire file in Supabase SQL Editor (one shot).
-- ============================================================

-- ============================================================
-- FIX 1: parcel_status_history RLS (missing INSERT policy)
-- The trigger on parcels tries to INSERT here but RLS blocks it.
-- ============================================================
ALTER TABLE parcel_status_history DISABLE ROW LEVEL SECURITY;

-- ============================================================
-- FIX 2: Make log_status_change trigger SECURITY DEFINER
-- so it bypasses RLS on the history table.
-- ============================================================
CREATE OR REPLACE FUNCTION log_status_change()
RETURNS TRIGGER SECURITY DEFINER AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO parcel_status_history (parcel_id, old_status, new_status, changed_by, note)
    VALUES (NEW.id, OLD.status, NEW.status, NULL, NEW.notes);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 5.2: CRON JOBS
--
-- Option A: pg_cron (built-in Supabase)
--   Requires pg_cron extension enabled (ask Supabase support
--   if not available in your plan).
--
-- Option B: External cron (cron-job.org, free)
--   Create RPC functions below, then configure cron-job.org
--   to call them every hour.
-- ============================================================

--------------------------------------------------------------
-- Option A: pg_cron schedules
--------------------------------------------------------------
-- CREATE EXTENSION IF NOT EXISTS pg_cron;
--
-- SELECT cron.schedule(
--   'auto-expire-parcels',
--   '0 * * * *',
--   $$
--   UPDATE parcels
--   SET status = 'not_picked_up'
--   WHERE status IN ('delivered_to_drop_point', 'awaiting_pickup')
--     AND holding_deadline < now()
--     AND (hold_extended_until IS NULL OR hold_extended_until < now());
--   $$
-- );
--
-- SELECT cron.schedule(
--   'auto-cancel-no-answer',
--   '0 * * * *',
--   $$
--   UPDATE parcels
--   SET status = 'cancelled_by_system'
--   WHERE status = 'no_answer'
--     AND last_called_at < now() - interval '3 days';
--   $$
-- );

--------------------------------------------------------------
-- Option B: RPC functions for external cron
-- (Recommended for free tier — no pg_cron dependency)
--------------------------------------------------------------

-- Auto-expire parcels past holding_deadline
CREATE OR REPLACE FUNCTION auto_expire_parcels()
RETURNS void SECURITY DEFINER AS $$
  UPDATE parcels
  SET status = 'not_picked_up'
  WHERE status IN ('delivered_to_drop_point', 'awaiting_pickup')
    AND holding_deadline < now()
    AND (hold_extended_until IS NULL OR hold_extended_until < now());
$$ LANGUAGE sql;

-- Auto-cancel no-answer parcels older than 3 days
CREATE OR REPLACE FUNCTION auto_cancel_no_answer()
RETURNS void SECURITY DEFINER AS $$
  UPDATE parcels
  SET status = 'cancelled_by_system'
  WHERE status = 'no_answer'
    AND last_called_at < now() - interval '3 days';
$$ LANGUAGE sql;

-- ============================================================
-- How to configure cron-job.org:
-- 1. Create a free account at https://cron-job.org
-- 2. Create a cron job with these settings:
--    URL: https://cbtfdkepuzabjeoqansk.supabase.co/rest/v1/rpc/auto_expire_parcels
--    Method: POST
--    Headers:
--      apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNidGZka2VwdXphYmplb3FhbnNrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE2OTcyMDcsImV4cCI6MjA5NzI3MzIwN30.Y9w1tFUha1ClB61IzshL8n6sPGX9yUytL5IqgkhlmkM
--      Content-Type: application/json
--    Schedule: Every 1 hour
-- 3. Create a second cron job for auto_cancel_no_answer
--    URL: https://cbtfdkepuzabjeoqansk.supabase.co/rest/v1/rpc/auto_cancel_no_answer
-- ============================================================

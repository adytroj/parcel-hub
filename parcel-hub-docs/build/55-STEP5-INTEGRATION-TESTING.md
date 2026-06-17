# Step 5: Integration & Testing

## Objective
Connect all three apps, test end-to-end flows, set up cron jobs, and fix
edge cases.

## Prerequisites
- Steps 1–4 complete.

## Tasks

### 5.1: End-to-End Test Flow

Perform this full workflow with real data:

1. **Upload Manifest**: On web dashboard, upload a CSV with 10 parcels for
   Company A and 5 for Company B.
2. **Verify in Scanner App**: Login as scanner, select Company A, scan all
   10 barcodes → all should match.
3. **Call Clients**: Login as caller, call all 15 clients. Confirm 10,
   refuse 3, no-answer 2.
4. **Sort into Buckets**: Login as scanner, scan confirmed parcels into
   buckets for their assigned drop points.
5. **Generate Delivery Manifest**: On web dashboard, generate PDF for each
   drop point.
6. **Mark Delivered**: In scanner app, mark delivery check-in for each
   drop point. Verify 72h deadline is set.
7. **Reconcile**: In scanner app, go to each drop point, scan some as
   leftovers (not sold), confirm others as sold. Collect cash.
8. **Check Financial Dashboard**: Verify transactions, commissions,
   payables are correct.
9. **Wait for 72h expiry** (or manually update `holding_deadline` to past):
   Verify auto-cancel cron works.
10. **Return Flow**: Scan expired parcels as returns. Generate return
    manifest. Mark returned to company.

### 5.2: Set Up Cron Job

#### Option A: Supabase Edge Function with pg_cron
```sql
-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule hourly deadline check
SELECT cron.schedule(
  'auto-expire-parcels',
  '0 * * * *',
  $$
  UPDATE parcels
  SET status = 'not_picked_up'
  WHERE status IN ('delivered_to_drop_point', 'awaiting_pickup')
    AND holding_deadline < now()
    AND (hold_extended_until IS NULL OR hold_extended_until < now());
  $$
);

-- Schedule hourly auto-cancel (3 days no answer)
SELECT cron.schedule(
  'auto-cancel-no-answer',
  '0 * * * *',
  $$
  UPDATE parcels
  SET status = 'cancelled_by_system'
  WHERE status = 'no_answer'
    AND last_called_at < now() - interval '3 days';
  $$
);
```

#### Option B: External cron (cron-job.org, free)

Create a Supabase RPC function:
```sql
CREATE OR REPLACE FUNCTION auto_expire_parcels()
RETURNS void AS $$
UPDATE parcels
SET status = 'not_picked_up'
WHERE status IN ('delivered_to_drop_point', 'awaiting_pickup')
  AND holding_deadline < now()
  AND (hold_extended_until IS NULL OR hold_extended_until < now());
$$ LANGUAGE sql SECURITY DEFINER;
```

Set up cron-job.org to hit:
`https://[project].supabase.co/rest/v1/rpc/auto_expire_parcels`
with POST and API key header, every hour.

### 5.3: Multi-Caller Test
- Open caller app on 2 phones simultaneously.
- Both load the queue.
- Caller A opens a parcel → it should lock.
- Caller B should not see that parcel in their queue.
- After 10 minutes, lock auto-releases.

### 5.4: Duplicate Barcode Test
- Upload manifest for Company A with barcode "9999".
- Upload manifest for Company B with barcode "9999".
- In scanner app, select Company A, scan "9999" → should work.
- In scanner app, select Company B, scan "9999" → should work.
- In return scan (no company pre-selected), scan "9999" → popup should
  appear asking which company.

### 5.5: Shortage Test
- Deliver 5 parcels (value 100 DT) to a drop point.
- Reconcile: scan 2 as leftover (sold = 3, expected = 60 DT).
- Enter collected amount as 50 DT.
- Verify shortage = 10 DT is recorded.
- Check admin dashboard shows the shortage.

### 5.6: Edge Case Tests
- Refer to `reference/60-EDGE-CASES.md` and test each case.

### 5.7: Deploy
- **Web Dashboard**: deploy to Netlify or Vercel.
  - Connect GitHub repo. Set build command: `npm run build`.
  - Set environment variables in Netlify/Vercel dashboard.
- **Mobile Apps**: build APK using EAS (Expo Application Services).
  ```bash
  npx eas-cli build --platform android --profile preview
  ```
  - Install APK on phones.

## Done Criteria
- [ ] Full end-to-end flow works (upload → call → sort → deliver →
  reconcile → return)
- [ ] Cron jobs running (parcels auto-expire)
- [ ] Multi-caller locking works
- [ ] Duplicate barcodes handled correctly
- [ ] Shortages tracked
- [ ] Web dashboard deployed
- [ ] Mobile apps installed on phones
- [ ] All edge cases from reference doc tested

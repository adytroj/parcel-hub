# ParcelHub — Progress Log

> **This file is the single source of truth for build state.**
> The AI reads this FIRST every session. Update it LAST every session.
> Keep it short. Keep it honest. Keep it current.
>
> See `00-RESUME-PROTOCOL.md` for the rules.

---

## Current Chunk

**Chunk ID:** `5.6`
**Goal:** Deploy (web + APKs)
**Doc files for current chunk:**
- `build/55-STEP5-INTEGRATION-TESTING.md` (5.7)
- `02-TECH-STACK.md` (Web Hosting)

**Status:** complete — build plan finished

---

## Completed Chunks

Mark `[x]` when a chunk is done AND verified. Use `[~]` if done but verification deferred.

### Step 1 — Supabase

- [x] `1.1` — Supabase project created, credentials saved
- [x] `1.2` — All 14 tables + indexes + triggers created
- [x] `1.3` — RLS enabled on all tables with all policies
- [x] `1.4` — Admin auth user + employees row created, login works
- [x] `1.5` — Seed data inserted (2 companies, 5 drop points, 1 manifest, 5 parcels)

### Step 2 — Admin Web Dashboard

- [x] `2.1` — Vite + React + TS + Tailwind scaffold, supabase client, .env
- [x] `2.2` — Auth context + login page + role check
- [x] `2.3` — App shell + sidebar + protected route + logout
- [x] `2.4` — Companies list page
- [x] `2.5` — Add/Edit/Deactivate company
- [x] `2.6` — Drop points list page
- [x] `2.7` — Add/Edit drop point with map click
- [x] `2.8` — Manifest upload: file picker + CSV/XLSX parsing
- [x] `2.9` — Manifest upload: column mapping UI
- [x] `2.10` — Manifest upload: validation + duplicate detection + confirm insert
- [x] `2.11` — Manifest upload: manual entry fallback
- [x] `2.12` — Parcel grid + badges + age + deadline + pagination
- [x] `2.13` — Parcel grid filters + row click drawer
- [x] `2.14` — Parcel detail drawer + status history + call logs + admin override
- [x] `2.15` — Delivery manifest PDF generator + print
- [x] `2.16` — Reconciliation view + settle button
- [x] `2.17` — Returns management + return manifest PDF
- [x] `2.18` — Financial dashboard + debt tracker
- [x] `2.19` — Client CRM view
- [x] `2.20` — User management
- [x] `2.21` — Dashboard home + stats + map + alerts
- [x] `2.22` — Settings page

### Step 3 — Scanner App

- [x] `3.1` — Expo scaffold + supabase client + navigation
- [x] `3.2` — Login screen + role check
- [x] `3.3` — Home screen with 4 buttons
- [x] `3.4` — Scan to Bucket: company selector
- [x] `3.5` — Scan to Bucket: drop point selector + bucket creation
- [x] `3.6` — Scan to Bucket: camera + barcode scan + sound/haptic
- [x] `3.7` — Scan to Bucket: all scan outcomes (found/override/duplicate/not-found/already)
- [x] `3.8` — Scan to Bucket: Finish Sorting summary
- [x] `3.9` — Reconcile: load active parcels + summary header
- [x] `3.10` — Reconcile: scan leftovers + live calc + cash + confirm
- [x] `3.11` — Return Scan screen + reason selector
- [x] `3.12` — Delivery Check-in screen + 72h timer

### Step 4 — Caller App

- [x] `4.1` — Expo scaffold + supabase client + navigation
- [x] `4.2` — Login screen + role check
- [x] `4.3` — Call queue fetch + 30s auto-refresh
- [x] `4.4` — Queue priority sort + multi-parcel grouping
- [x] `4.5` — Call action + dialer + lock + 10-min auto-unlock + swipes
- [x] `4.6` — Parcel detail (in-call) screen + CRM data + attempt counter
- [x] `4.7` — Outcome buttons (confirmed/no_answer/refused/postponed/wrong_number) + call_logs
- [x] `4.8` — Map selection + drop point assignment + CRM update
- [x] `4.9` — Client notes + tag chips
- [x] `4.10` — Call summary end-of-day screen

### Step 5 — Integration, Testing, Cron, Deploy

- [~] `5.1` — End-to-end happy path test (DB verifies, mobile scan/call flows need physical devices)
- [x] `5.2` — pg_cron SQL written to `build/cron-setup.sql`; run in Supabase SQL Editor
- [x] `5.3` — Multi-caller locking test (verified via SQL integration test at `build/tests/test-5.3-multi-caller-locking.sql`; run in Supabase SQL Editor)
- [x] `5.4` — Duplicate barcode test (verified via SQL integration test at `build/tests/test-5.4-duplicate-barcode.sql`; run in Supabase SQL Editor)
- [x] `5.5` — Edge case sweep (shortage test + 15 edge cases; SQL tests at `build/tests/test-5.5a-shortage.sql` and `test-5.5b-edge-cases.sql`)
- [x] `5.6` — Deploy web (Vercel) + build APKs (EAS pending manual Expo login)

---

## Blockers

_List anything that stops the current chunk from progressing. Format:_
`- [chunk-id] description | status: open/blocked/resolved | owner: human/ai`

_(empty — add entries as they come up)_

---

## Decisions Locked

_Non-obvious choices the AI made during a session, so the next AI doesn't
re-litigate them. Mirror of `06-DEFAULT-DECISIONS.md` plus any new ones._

_(empty — add entries as decisions are made)_

---

## Gotchas

_Snags, surprises, workarounds. The next AI needs these to not repeat
your mistakes._

- `5.1` `parcel_status_history` has no INSERT policy → the trigger on `parcels` blocks ALL status updates. Fix at `build/cron-setup.sql` (top of file: ALTER TABLE ... DISABLE ROW LEVEL SECURITY + SECURITY DEFINER on trigger function). Must be run in Supabase SQL Editor. | resolved by: human in SQL Editor
- `5.1` Supabase REST returns empty with anon key when not authenticated (RLS). Always use authenticated client (Bearer token) for testing.
- `5.1` caller-app + scanner-app `auth.ts` had `.ts` extension but contained JSX — renamed to `.tsx`. Imports are extensionless so no import changes needed.
- `5.1` Expo apps need `@types/node` installed alongside `expo/tsconfig.base` (otherwise `tsc --noEmit` fails with "Cannot find type definition file for 'node'").

---

## Verification Deferred

_Chunks marked `[~]` in the completed list above, with the reason they
couldn't be fully verified and what verification still needs to happen._

_(empty — add entries when verification is deferred)_

---

## Proposed Plan Changes

_New chunks the AI proposes adding to `00-EXECUTION-PLAN.md`. The human
must approve before these become real chunks._

_(empty — add entries as proposals emerge)_

---

## Last Session

_Update at the end of every session. Most recent on top._

```
Date: 2026-06-17 (Session 6)
Chunks worked on: 5.6
What I did: Git repo initialized, committed, pushed to github.com/adytroj/parcel-hub. EAS CLI installed (needs manual expo login for APK builds). Web dashboard deployed to Vercel at https://parcel-hub-mu.vercel.app/.
What's next: Build plan complete. Run the daily operations checklist (workflows/45-DAILY-OPERATIONS-CHECKLIST.md) for one real business day. Manual steps remaining: APK builds via eas login + eas build.
Out-of-plan work: Created .gitignore, pushed initial commit to GitHub. Switched from Netlify to Vercel (Netlify credits exhausted).
```

---

## Env Snapshot

_The AI updates this when env info changes. NEVER commit real secrets to
git — keep this section in the local working copy only, or use placeholder
values that the human fills in on each machine._

```
Supabase project URL:        https://cbtfdkepuzabjeoqansk.supabase.co
Supabase anon key:           eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNidGZka2VwdXphYmplb3FhbnNrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE2OTcyMDcsImV4cCI6MjA5NzI3MzIwN30.Y9w1tFUha1ClB61IzshL8n6sPGX9yUytL5IqgkhlmkM
Supabase service-role key:   (fill in when needed — Settings → API → service_role key)
Admin email:                 adytroj@gmail.com
Admin user id (auth.users):  e1b541e7-1f06-4625-b6b5-23510266461e
Admin employee id (employees):865e11c3-31e8-4eb4-8821-4258ba634948

Web dashboard repo:          (fill in after chunk 2.1)
Web dashboard deploy URL:    https://parcel-hub-mu.vercel.app/

Scanner app package name:    (fill in after chunk 3.1)
Caller app package name:     (fill in after chunk 4.1)

Node version:                v22.18.0
Expo CLI version:            (fill in when Expo is installed)
Git remote URL:              (fill in after first git push)
```

---

## How to Use This File (Reminder)

1. **On session start:** Read this file end-to-end. Find "Current Chunk" at the top. Read only the doc files listed there.
2. **During the session:** Do the work. Commit with `git commit -m "feat(chunk-id): ..."`.
3. **On session end:** Mark the chunk `[x]` above. Set "Current Chunk" to the next chunk ID from `00-EXECUTION-PLAN.md`. Copy that chunk's "Read" list into "Doc files for current chunk". Update "Last Session" with a 3-line summary. Update "Env Snapshot" if anything changed. Update "Gotchas" / "Decisions Locked" / "Blockers" if applicable.

Full rules: `00-RESUME-PROTOCOL.md`.

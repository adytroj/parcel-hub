# Build Sequence — Master Plan

## Overview
Build the system in 5 sequential steps. Each step produces a working,
testable component. Do NOT skip ahead.

## Step Order

| Step | What | File | Estimated AI Sessions |
|------|------|------|-----------------------|
| 1 | Supabase database + auth + RLS | 51-STEP1-SUPABASE.md | 1-2 |
| 2 | Admin Web Dashboard | 52-STEP2-WEB-DASHBOARD.md | 5-8 |
| 3 | Scanner App | 53-STEP3-SCANNER-APP.md | 4-6 |
| 4 | Caller App | 54-STEP4-CALLER-APP.md | 4-6 |
| 5 | Integration + Testing + Cron | 55-STEP5-INTEGRATION-TESTING.md | 2-3 |

## Rules for Vibe-Coding with AI

1. **One step at a time.** Complete and test each step before moving to
   the next.
2. **Feed the AI the relevant doc files.** For Step 1, give it
   `03-DATABASE-SCHEMA.md` and `04-USER-ROLES-AUTH.md`. For Step 2, give
   it `10-ADMIN-WEB-DASHBOARD.md` plus all module docs it references.
3. **Keep the Supabase URL and anon key in .env files.** Never hardcode.
4. **Test with real data.** After Step 1, insert a test company, drop
   point, and parcel manually via Supabase dashboard to verify.
5. **Commit after each feature.** Use git. Commit message: "feat: [feature
   name]". This lets you roll back if the AI breaks something.
6. **If the AI gets confused, give it the schema file again.** AI loses
   context in long sessions. Re-feeding the schema grounds it.
7. **Build the simplest version first.** Skip PDF generation, maps, and
   analytics in the first pass. Add them after core CRUD works.

## Prerequisites

Before starting:
- Create a Supabase account (free): https://supabase.com
- Create a new project. Note the URL and anon key.
- Install Node.js (v18+).
- Install Expo CLI: `npm install -g expo-cli`
- Install git.
- Create a GitHub/GitLab repo.

## Quick Start Commands

```bash
# Step 1: Database
# Just run SQL in Supabase dashboard — no code

# Step 2: Web Dashboard
npm create vite@latest web-dashboard -- --template react-ts
cd web-dashboard
npm install @supabase/supabase-js tailwindcss

# Step 3: Scanner App
npx create-expo-app scanner-app --template blank-typescript
cd scanner-app
npx expo install expo-camera expo-barcode-scanner expo-haptics

# Step 4: Caller App
npx create-expo-app caller-app --template blank-typescript
cd caller-app
npx expo install react-native-maps expo-linking
```

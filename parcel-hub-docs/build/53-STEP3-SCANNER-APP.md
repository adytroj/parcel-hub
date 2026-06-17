# Step 3: Scanner App

## Objective
Build the React Native (Expo) scanner app for depot sorting and driver
reconciliation.

## Prerequisites
- Step 1 complete (Supabase).
- Step 2 complete (web dashboard — at least manifest upload works so there
  is test data).
- Expo CLI installed.

## AI Prompt Template
You are building the Scanner App for a parcel delivery system. The tech
stack is React Native + Expo + TypeScript + Supabase JS client +
expo-camera + expo-barcode-scanner.

Read these documentation files:
- 02-TECH-STACK.md
- 03-DATABASE-SCHEMA.md
- 04-USER-ROLES-AUTH.md
- 05-PARCEL-LIFECYCLE.md
- 06-DEFAULT-DECISIONS.md
- apps/11-SCANNER-APP.md
- modules/22-BARCODE-HANDLING.md
- modules/26-SORTING-BUCKETS.md
- modules/28-RECONCILIATION.md
- modules/29-RETURNS-LOGISTICS.md

Build the following screens in this order. Test each before moving on.

## Build Order

### 3.1: Project Setup
```bash
npx create-expo-app scanner-app --template blank-typescript
cd scanner-app
npx expo install expo-camera expo-barcode-scanner expo-haptics expo-av
npm install @supabase/supabase-js @react-navigation/native @react-navigation/bottom-tabs
npm install react-native-screens react-native-safe-area-context
```
- Create `src/lib/supabase.ts`.
- Create `.env` with `EXPO_PUBLIC_SUPABASE_URL` and
  `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

### 3.2: Login Screen
- Email + password.
- Supabase auth.
- Check role is scanner or driver or admin.
- Navigate to Home.

### 3.3: Home Screen
- 4 large buttons: Scan to Bucket, Reconcile, Return Scan, Delivery Check-in.
- Employee name at top.

### 3.4: Scan to Bucket Screen
- Company selector (colored button grid).
- Drop point selector (searchable list).
- Camera viewfinder.
- Barcode scanning logic with company context.
- Duplicate barcode popup.
- Not-found error with manual entry.
- Sound + haptic feedback.
- Scan count display.

### 3.5: Reconcile Drop Point Screen
- Drop point selector.
- Load active parcels for this drop point.
- Camera scan of leftovers.
- Live calculation (remaining, sold, cash, commission).
- Cash collection input.
- Shortage handling.
- Confirm reconciliation → DB updates.

### 3.6: Return Scan Screen
- Camera scan (no company pre-selection).
- Search all companies.
- Reason selector.
- Company color display for bin sorting.
- Summary counter.

### 3.7: Delivery Check-in Screen
- Drop point selector.
- Show today's buckets.
- "Mark Delivered" button.
- Sets 72h deadline.

### 3.8: Sound & Haptics
- Load sound files (beep, buzz, double-beep).
- Play on scan events.
- Trigger haptic feedback.

## Testing
- Use Expo Go on an Android phone.
- Login with a scanner/driver employee account.
- Test scanning with real barcodes (print some or use parcels).
- Test the full flow: scan to bucket → deliver → reconcile → return.

## Done Criteria
- [ ] Can login as scanner/driver
- [ ] Can select company and scan parcels into buckets
- [ ] Duplicate barcodes show popup
- [ ] Can reconcile a drop point (scan leftovers, calculate cash)
- [ ] Can scan returns
- [ ] Can mark delivery check-in
- [ ] Sounds and vibrations work

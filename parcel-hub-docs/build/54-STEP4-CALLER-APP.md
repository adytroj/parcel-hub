# Step 4: Caller App

## Objective
Build the React Native (Expo) caller app for call center employees.

## Prerequisites
- Step 1 complete (Supabase).
- Step 2 complete (web dashboard — manifests uploaded).
- Step 3 complete (scanner app — some parcels scanned).

## AI Prompt Template
You are building the Caller App for a parcel delivery system. The tech
stack is React Native + Expo + TypeScript + Supabase JS client +
react-native-maps.

Read these documentation files:
- 02-TECH-STACK.md
- 03-DATABASE-SCHEMA.md
- 04-USER-ROLES-AUTH.md
- 05-PARCEL-LIFECYCLE.md
- 06-DEFAULT-DECISIONS.md
- apps/12-CALLER-APP.md
- modules/23-CLIENT-CRM.md
- modules/25-CALLING-WORKFLOW.md
- modules/24-DROP-POINT-MANAGEMENT.md

Build the following screens in this order. Test each before moving on.

## Build Order

### 4.1: Project Setup
```bash
npx create-expo-app caller-app --template blank-typescript
cd caller-app
npx expo install react-native-maps expo-linking
npm install @supabase/supabase-js @react-navigation/native @react-navigation/stack @react-navigation/bottom-tabs
npm install react-native-screens react-native-safe-area-context
```
- Create `src/lib/supabase.ts`.
- Create `.env`.

### 4.2: Login Screen
- Email + password.
- Check role is caller or admin.
- Navigate to Call Queue.

### 4.3: Call Queue Screen
- Fetch parcels with status `awaiting_call` and `no_answer` (due for retry).
- Group by `client_phone`.
- Sort by priority (last chance → no answer → new).
- Render parcel cards with all info.
- [Call] button → opens native dialer via `Linking.openURL('tel:PHONE')`.
- Set parcel to `call_in_progress`.
- Swipe gestures (skip, quick no-answer).

### 4.4: Parcel Detail Screen
- Full parcel info.
- Client CRM data (query `clients` by phone).
- Call action buttons: Confirmed, No Answer, Refused, Postponed, Wrong Number.
- Add note button.
- Attempt counter display.
- 5th attempt warning.

### 4.5: Map Selection Screen
- Show all active drop points as pins on map.
- Highlight preferred drop point if client has one.
- Tap pin → confirm assignment.
- Update parcel status to `confirmed`.
- Update client CRM.

### 4.6: Client Notes Screen
- Notes text field.
- Tag toggle chips.
- Save to `clients` table.

### 4.7: Call Summary Screen
- End of day stats.
- List of today's call outcomes.

### 4.8: Locking Logic
- On [Call]: update parcel to `call_in_progress`.
- Other callers' queries exclude `call_in_progress`.
- 10-minute auto-unlock timer (check on app refresh).

## Testing
- Use Expo Go on Android.
- Login as caller.
- Upload a test manifest from web dashboard.
- Call parcels, assign drop points.
- Verify client CRM updates.

## Done Criteria
- [ ] Can login as caller
- [ ] See prioritized call queue
- [ ] Can call client via native dialer
- [ ] Can assign drop point via map
- [ ] Can log no-answer, refused, postponed
- [ ] Client CRM updates on confirm
- [ ] Multi-parcel grouping works
- [ ] Locking prevents double-calling

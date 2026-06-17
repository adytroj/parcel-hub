# Technology Stack

## Overview

All tools are free-tier. No credit card required to start.

| Layer | Technology | Free Tier Limit | Purpose |
|-------|-----------|----------------|---------|
| Database + Auth + Storage | Supabase | 2 projects, 500MB DB, 1GB storage, 50K monthly active users | PostgreSQL, authentication, file storage, real-time subscriptions |
| Web Dashboard | React + Vite + TypeScript | Unlimited | Admin desktop app |
| Web Hosting | Netlify or Vercel | 100GB bandwidth, unlimited sites | Host the React web app |
| Mobile Apps | React Native + Expo | Unlimited builds (Expo Go) | Scanner App + Caller App |
| Barcode Scanning | expo-camera + expo-barcode-scanner | Free | Phone camera reads barcodes |
| Maps | react-native-maps (Google Maps) | $200/month free credit | Drop point selection map |
| PDF Generation | @react-pdf/renderer (web), expo-print (mobile) | Free | Delivery manifests, return manifests |
| CSV/XLSX Parsing | PapaParse + SheetJS (xlsx) | Free | Parse company manifest uploads |
| State Management | Zustand or React Context | Free | Lightweight state for React apps |
| Styling | Tailwind CSS | Free | Utility-first CSS |

## Why Supabase (not Firebase)?

- PostgreSQL is relational — better for this schema (companies, manifests,
  parcels, clients, transactions with complex joins).
- Row Level Security (RLS) replaces a custom API.
- JS client works in both React web and React Native.
- Free tier is generous for a small operation.
- No vendor lock-in: standard SQL database.

## Why separate apps (not one monolith)?

- Admin dashboard is desktop-first (tables, maps, reports).
- Scanner app is camera-first (minimal UI, big buttons, fast scanning).
- Caller app is phone-first (dialer, maps, client cards).
- Each app can be built and deployed independently.
- AI coding assistants handle smaller, focused codebases better.
- Employees only install what they need.

## Why React Native + Expo (not Flutter)?

- Expo Go allows instant testing without Android Studio.
- expo-barcode-scanner is well-documented and reliable.
- Shares React knowledge with the web dashboard.
- OTA updates possible (push code changes without app store).

## Project Structure

```
parcel-hub/
├── database/
│   └── supabase-schema.sql        # Full schema (from 03-DATABASE-SCHEMA.md)
├── web-dashboard/                  # React + Vite app
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── lib/supabase.ts
│   │   ├── stores/
│   │   └── App.tsx
│   ├── package.json
│   └── vite.config.ts
├── scanner-app/                    # React Native + Expo app
│   ├── src/
│   │   ├── screens/
│   │   ├── components/
│   │   ├── lib/supabase.ts
│   │   └── App.tsx
│   ├── app.json
│   └── package.json
├── caller-app/                     # React Native + Expo app
│   ├── src/
│   │   ├── screens/
│   │   ├── components/
│   │   ├── lib/supabase.ts
│   │   └── App.tsx
│   ├── app.json
│   └── package.json
└── docs/                           # This documentation folder
```

## Environment Variables

Each app needs a `.env` file:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

For React Native apps:

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

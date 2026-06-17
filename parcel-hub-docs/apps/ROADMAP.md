# apps/ — ROADMAP

## Purpose

This folder contains the specifications for the three applications that make
up the Parcel Hub system. Each file describes the screens, features, tech,
and flows for one app.

## Files

| File | App | Platform | Users |
|------|-----|----------|-------|
| `10-ADMIN-WEB-DASHBOARD.md` | Admin Web Dashboard | Web (React + Vite) | Admin (business owner) |
| `11-SCANNER-APP.md` | Scanner App | Mobile (React Native + Expo) | Scanner, Driver |
| `12-CALLER-APP.md` | Caller App | Mobile (React Native + Expo) | Caller |

## Architecture

- All three apps share a single Supabase database.
- No custom API server — apps read/write directly via Supabase JS client.
- Row Level Security (RLS) enforces role-based permissions.
- Each app is independently buildable and deployable.

## Build Order

1. Build the Web Dashboard first (foundation for data management).
2. Build the Scanner App second (handles physical parcel operations).
3. Build the Caller App third (depends on manifest data from dashboard).

## When adding new features

If you add a new screen or feature to any app, add it to the corresponding
file here so the AI always has the complete spec.

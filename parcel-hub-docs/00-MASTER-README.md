# Parcel Hub — Master README

## What is this project?

Parcel Hub is a package consolidation and last-mile drop-point delivery system
operating in Tunisia (Nabeul, Grombalia region). The business picks up parcels
from multiple e-commerce companies, calls clients to confirm delivery, sorts
parcels into 20+ neighborhood drop points (local shops), holds them for 72
hours, reconciles cash-on-delivery payments, and returns unsold parcels to
their originating companies.

## Who is this documentation for?

This folder is written to be consumed by an AI coding assistant (Cursor, Bolt,
Lovable, ChatGPT, Claude, etc.) to build the system step by step. Every file
is self-contained but references others where needed.

## How to use these files

1. Read `01-PROJECT-OVERVIEW.md` for the big picture.
2. Read `02-TECH-STACK.md` for the technology choices.
3. Read `03-DATABASE-SCHEMA.md` — this is the foundation everything else uses.
4. Read `05-PARCEL-LIFECYCLE.md` — this defines every status and transition.
5. Follow `build/50-BUILD-SEQUENCE.md` in exact order to construct the system.
6. Each build step file (51–55) contains the exact prompts and tasks for the AI.
7. Refer to `modules/` for feature-level detail on any component.
8. Refer to `workflows/` for operational step-by-step flows.
9. Refer to `reference/` for edge cases and error handling.

## System at a glance

- **3 apps**: Admin Web Dashboard (React), Scanner App (React Native/Expo),
  Caller App (React Native/Expo).
- **1 database**: Supabase (PostgreSQL). All apps share this.
- **No custom API server**: All apps read/write directly to Supabase using
  the JS client. Row Level Security handles permissions.
- **Language**: English UI. Data may contain Arabic/French names.
- **Platform**: Web dashboard on desktop browsers. Mobile apps on Android.

## File index

| File | Purpose |
|------|---------|
| 01-PROJECT-OVERVIEW.md | Business logic, actors, daily flow |
| 02-TECH-STACK.md | Technologies, hosting, cost |
| 03-DATABASE-SCHEMA.md | Full SQL schema for Supabase |
| 04-USER-ROLES-AUTH.md | Roles, permissions, RLS policies |
| 05-PARCEL-LIFECYCLE.md | All parcel statuses and transitions |
| 06-DEFAULT-DECISIONS.md | Locked-in design decisions for edge cases |
| apps/10-ADMIN-WEB-DASHBOARD.md | Screens, features for desktop app |
| apps/11-SCANNER-APP.md | Screens, features for scanner mobile app |
| apps/12-CALLER-APP.md | Screens, features for caller mobile app |
| modules/20–31 | Feature-level specs for each module |
| workflows/40–45 | Operational workflows step by step |
| build/50–55 | Build sequence and AI prompts |
| reference/60–61 | Edge cases and error handling |

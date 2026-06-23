# Changelog

## 1.1.0

### Added
- Scanner screen with camera preview, torch, viewfinder, and manual entry modal
- Complete duplicate detection chain (identification → cross-company warning → same-day check)
- Setup wizard: ScanModeScreen, CompanySelectionScreen, StoreSelectionScreen
- ScanHistoryScreen with date filtering, filter chips, and admin multi-select delete
- Profile selection screen (replaces password-based login)
- Profile provider context and async-storage persistence
- SQLite database layer (expo-sqlite) with full Room-mirrored schema (scans, scan_sessions, export_batches)
- CSV export via ExportHelper with expo-sharing
- Vibration feedback on scan events

### Changed
- Replaced Supabase email/password auth with tap-to-select profile system (Admin/Driver/Sorter/StorePartner)
- Updated CallQueueScreen, ParcelDetailScreen, CallSummaryScreen to use profile props instead of useAuth()
- Updated App.tsx with state-based navigation for scanner and call queue flows
- Added caller-app/android/ to .gitignore

### Removed
- Deleted old scanner-app (Expo) — replaced by native scanner features in caller-app
- Removed LoginScreen.tsx and auth.tsx (password-based auth)

### Fixed
- Resolved metro bundler compatibility with supabase-js (added @opentelemetry/api)

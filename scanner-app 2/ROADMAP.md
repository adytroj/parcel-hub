# GrombaliaScanner - Development Roadmap

## System Context for AI Agents
This document tracks the evolution of the GrombaliaScanner Android application. When assisting with development, refer to this roadmap to understand the architectural intent and current progress.

## Architectural Guidelines
- **Offline-First**: All data must persist locally in Room before any network operations.
- **Unidirectional Data Flow**: Prefer state management patterns compatible with Jetpack Compose.
- **Modularity**: Keep feature logic (Scanning, History, Export) decoupled.
- **Minimalism**: Avoid unnecessary dependencies; use official Jetpack libraries where possible.

## Milestone 1: Core Infrastructure (Completed)
- [x] Project initialization with Kotlin and Gradle KTS.
- [x] Room Database setup with `ScanRecord` and `Profile` entities.
- [x] DataStore implementation for persisting user session and preferences.
- [x] Basic UI Shell: Profile selection and Home Dashboard.

## Milestone 2: Scanner Engine (Completed)
- [x] CameraX integration for lifecycle-aware camera preview.
- [x] Google ML Kit integration for barcode detection (CODE_128, EAN_13, CODE_39).
- [x] Real-time duplicate detection against local Room database.
- [x] Scanner UI: Torch toggle, manual input fallback, and shutter sound feedback.

## Milestone 3: Data Management (Completed)
- [x] Scan History: Searchable list of all local scans.
- [x] Export Engine: CSV generation via `ExportHelper`.
- [x] Share Sheet integration for sending CSVs via email/messaging apps.

## Milestone 4: Advanced Features (Planned/In-Progress)
- [ ] **Batch Sync**: Background synchronization with a REST API/Firebase.
- [ ] **Advanced Analytics**: Local statistics on scanning throughput and error rates.
- [ ] **Enhanced UI**: Migration of legacy Activity-based navigation to a single-activity Compose Navigation architecture.
- [ ] **UI Testing**: Comprehensive Espresso/Compose tests for the scanning flow.

## Verification Log
- **Last Successful Build**: 2026-06-23
- **Test Coverage**:
    - Unit Tests: 12 passing (Export logic, Domain models).
    - Instrumented Tests: 6 passing (Room DAO operations).
- **Target Performance**: < 200ms barcode recognition on Samsung S21 Ultra.

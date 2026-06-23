# GrombaliaScanner - AI-Optimized Project Overview

## Project Purpose
GrombaliaScanner is a native Android application designed for scanning parcel barcodes. It serves as a specialized tool for Grombalia logistics, focusing on high-performance scanning and local data management.

## Tech Stack & Specifications
- **Language**: Kotlin
- **UI Framework**: Jetpack Compose (Preferred) / XML (Legacy/Activities)
- **Minimum SDK**: 26 (Android 8.0)
- **Target SDK**: 35 (Android 15)
- **Primary Target Device**: Samsung Galaxy S21 Ultra
- **Barcode Engine**: Google ML Kit (Barcode Scanning)
- **Camera Framework**: Jetpack CameraX
- **Local Database**: Room (SQLite)
- **Dependency Injection/Settings**: DataStore for user preferences

## Project Structure
- `app/src/main/java/com/grombalia/scanner/`:
    - `MainActivity.kt`: Entry point, profile selection, and navigation hub.
    - `ScannerActivity.kt`: Core scanning interface using CameraX and ML Kit.
    - `ScanHistoryActivity.kt`: Local history viewer.
    - `ExportHelper.kt`: Utility for CSV generation and sharing.
    - `model/`: Domain data classes (Profile, Company, Store, ScanRecord).
    - `data/local/`: Room database definitions (Entities, DAOs, Database class).
    - `data/repository/`: Data access abstraction (ScanRepository).

## Current Status
- **Implemented**: Profile selection, scan mode selection, Room database foundation, duplicate detection, basic scanning (ML Kit), CSV export (Share sheet).
- **Pending**: Backend synchronization, advanced history filtering, automated cloud backups.

## Build and Execute
Use Android Studio (JBR/JDK 17+).

**Build Command:**
```powershell
.\gradlew.bat :app:assembleDebug
```

**Output Path:**
`app/build/outputs/apk/debug/app-debug.apk`

## AI Context & Maintenance
When working with this project:
1. **Consistency**: Follow the existing Room DAO patterns for database changes.
2. **Scanner Performance**: Optimization is tuned for rear cameras. Ensure torch support is maintained for low-light environments.
3. **No Backend**: Currently, the app is offline-first. Do not introduce network dependencies without explicit instruction.

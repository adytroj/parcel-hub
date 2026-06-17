# Workflow: Morning Intake

## Time: 7:00 AM – 9:00 AM

## Steps

### Step 1: Receive Parcels from Companies
- Companies deliver parcels + rancheet (paper + optional digital file).
- For each company:

### Step 2: Upload Manifest (Admin — Web Dashboard)
1. Login to web dashboard.
2. Go to "Manifest Upload."
3. Select company.
4. Upload CSV/XLSX file (or use manual entry).
5. Map columns if needed.
6. Preview and validate.
7. Review duplicate warnings (if any).
8. Confirm upload.
9. System creates manifest + parcel records.

### Step 3: Apply Color Coding (Physical)
- Employees take parcels for Company X.
- Apply colored tape/sticker matching Company X's color in the system.
- This is a physical step — no app involvement.

### Step 4: Scan to Verify Receipt (Scanner App)
1. Employee opens Scanner App.
2. Selects "Scan to Bucket" → selects company.
3. Does NOT select a drop point yet (just verifying receipt).
4. Scans each parcel barcode.
5. App confirms: "Found in manifest ✓" or "Not found ✗".
6. This step verifies all physical parcels match the digital manifest.
7. Any missing parcels → noted for company follow-up.
8. All scanned parcels now have `status = 'awaiting_call'`.

### Step 5: Ready for Calling
- Parcels are now in the system, verified, colored, and waiting for calls.
- Caller app will pick them up in the queue.

## Checklist
- [ ] All companies' manifests uploaded
- [ ] All parcels physically received and colored
- [ ] All parcels scanned and verified in system
- [ ] Any discrepancies noted (missing, extra, damaged)
- [ ] Parcels placed in staging area for calling phase

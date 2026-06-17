# Module: Manifest Upload

## Purpose
Import a company's rancheet (parcel list) into the system from CSV/XLSX,
or enter manually as fallback.

## Standard CSV Template

The expected column order (companies should follow this):

| Column | Required | Description |
|--------|----------|-------------|
| barcode | Yes | Original parcel barcode |
| expediteur_name | No | Sender name |
| expediteur_phone | No | Sender phone |
| client_name | Yes | Recipient name |
| client_phone | Yes | Recipient phone |
| rough_location | Yes | Rough area name |
| price | Yes | COD amount (decimal) |
| description | No | Package contents description |

## Upload Flow (Web Dashboard)

1. Admin selects company from dropdown.
2. Admin uploads file (CSV or XLSX).
3. Backend parses file with PapaParse (CSV) or SheetJS (XLSX).
4. If columns match standard template → proceed.
5. If columns don't match → show column mapping UI:
   - For each standard column, show dropdown of detected file columns.
   - Admin maps each one.
6. Preview first 5 rows. Validate:
   - Required fields present?
   - Phone numbers non-empty?
   - Prices numeric and > 0?
   - Barcodes non-empty?
7. Duplicate check:
   - Within this manifest: warn (allow proceed).
   - Across other active manifests: flag with red badge. Show:
     "Barcode 12345 also exists in [Company B] active manifest uploaded
     [date]. This parcel will be flagged as duplicate."
8. On confirm:
   - Create `manifests` record: `company_id`, `upload_date`, `file_name`,
     `total_parcels`, `total_value`, `status = 'active'`.
   - Insert each row into `parcels` with:
     - `manifest_id`, `company_id`, `original_barcode`, all fields from file.
     - `status = 'awaiting_call'`.
     - `is_duplicate_flagged = true` if barcode exists in another active
       manifest for a different company.
   - Check if `client_phone` exists in `clients` table:
     - If yes: link nothing (CRM is separate), but flag for caller app to
       auto-suggest preferred drop point.
     - If no: create new `clients` record with phone, name,
       `total_orders = 0` (will increment when confirmed).

## Manual Entry Fallback

Form with one row at a time:
- Company (dropdown, pre-selected if coming from a company page).
- Barcode (text input).
- Expediteur name, phone.
- Client name, phone.
- Rough location.
- Price.
- Description.
- "Save & Add Another" or "Save & Close."

Each manual entry creates the same DB records as CSV upload but for a
single parcel. A manifest record is still created (or parcels are appended
to an existing active manifest for that company today).

## File Format Examples

### CSV
```csv
barcode,expediteur_name,expediteur_phone,client_name,client_phone,rough_location,price,description
1234567890,Tunisian Shop,55123456,Ahmed Ben Salah,55987654,Grombalia Centre,25.000,T-shirt XL
1234567891,Tunisian Shop,55123456,Sami Trabelsi,55445566,Nabeul Nord,32.500,Shoes
```

### XLSX
Same columns, first row is headers.

## Error Handling
- Empty file → "File is empty. Please upload a valid manifest."
- No barcode column → "Barcode column is required. Please map it."
- Non-numeric price → "Price must be a number. Row 3 has 'twenty'."
- File too large (> 1000 rows) → "Large file detected. This may take a
  moment." (Still process, just show loading bar.)

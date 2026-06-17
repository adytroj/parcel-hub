# Workflow: Returns to Companies

## Time: Next morning (7:00 AM – 9:00 AM)

## Prerequisites
- Returned parcels are at depot, scanned into return bins by company.
- Status: `returned_to_depot`.

## Steps

### Step 1: Review Returns Dashboard
- Admin opens web dashboard → "Returns Management."
- Filter by company.
- See all parcels with `status = 'returned_to_depot'` for that company.
- Review reasons: not picked up, refused, wrong number, damaged, etc.

### Step 2: Generate Return Manifest (Cancelled Rancheet)
1. Select company.
2. Click "Generate Return Manifest PDF."
3. PDF lists all returned parcels for that company:
   - # | Barcode | Client Name | Reason | Drop Point | Original Date.
4. Print PDF.

### Step 3: Physical Return
- Driver takes return bin + printed return manifest to the company.
- Company representative reviews the list and parcels.
- If company has their own scanning process, they scan each parcel.
- Driver hands over parcels + manifest.

### Step 4: Mark Returned in System
1. Admin opens web dashboard → "Returns Management."
2. Selects company → sees list of `returned_to_depot` parcels.
3. Clicks "Mark All Returned to [Company Name]."
   - Or selects individual parcels.
4. Parcels → `status = 'returned_to_company'`,
   `returned_to_company_at = now()`.

### Step 5: Financial Update
- Returned parcels' values are subtracted from company payables.
- Admin dashboard weekly report reflects the adjusted net payable.

## Weekly Return Summary
Every week, the admin generates a summary:
- Company | Total Sent | Total Sold | Total Returned | Return Rate
- This helps evaluate which companies have high return rates (possibly
  indicating poor product quality or inaccurate client data).

## Checklist
- [ ] All returned parcels sorted by company at depot
- [ ] Return manifests generated and printed per company
- [ ] Parcels physically returned to each company
- [ ] All parcels marked `returned_to_company` in system
- [ ] Company payables adjusted for returns

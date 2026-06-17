# Module: Company Management

## Purpose
Register and manage e-commerce partner companies. Each company gets a
color for visual identification across all apps.

## Database Tables
- `companies` (see 03-DATABASE-SCHEMA.md)

## Features

### Add Company
- Fields: name (unique), color (hex picker), contact_person, phone, email.
- Color must be visually distinct from existing companies. App suggests
  unused colors from a palette.
- Insert into `companies` table.

### Edit Company
- All fields editable.
- Changing color updates all visual references immediately.

### Deactivate Company
- Set `is_active = false`.
- Parcels from this company remain in the system until resolved.
- Cannot upload new manifests for inactive companies.

### Company List
- Table: name (with color swatch), contact, phone, active parcels count,
  total parcels this month, is_active toggle.

## Color Palette Suggestions
Default palette for new companies (first unused):
- Red: #EF4444
- Blue: #3B82F6
- Green: #10B981
- Purple: #8B5CF6
- Orange: #F59E0B
- Pink: #EC4899
- Teal: #14B8A6
- Indigo: #6366F1
- Yellow: #EAB308
- Cyan: #06B6D4

## Admin Permissions
- Only `admin` role can add/edit/deactivate companies.
- All roles can view companies (needed for color reference).

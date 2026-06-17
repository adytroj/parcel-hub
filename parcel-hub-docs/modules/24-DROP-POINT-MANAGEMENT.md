# Module: Drop Point Management

## Purpose
Manage the ~20 local shops (grocery stores, kiosks, pharmacies) that serve
as parcel pickup points.

## Database Tables
- `drop_points`

## Admin Features (Web Dashboard)

### Add Drop Point
- Fields: name, address, GPS coordinates (lat/lng), shop_owner_name,
  shop_owner_phone, is_active.
- GPS: admin clicks on a map to set the pin, or enters coordinates manually.
- Name convention: "[Shop Type] [Owner Name] [Area]" e.g., "Kiosk Mohamed
  Grombalia Centre".

### Edit Drop Point
- All fields editable.
- Can update GPS if the shop moves.

### Deactivate Drop Point
- Set `is_active = false`.
- Parcels already assigned remain. No new parcels can be assigned.
- Caller app map hides inactive drop points.

### Drop Point Detail View
- Shows: owner info, GPS, address.
- Current active parcels (across all buckets, all companies).
- Parcel count and total value currently at this drop point.
- Transaction history (collections, shortages).
- Commission history (weekly).
- Cumulative debt (if any).

## Caller App — Map Integration

The caller app displays all active drop points on a map using
`react-native-maps`.

### Map Display
- Each drop point is a pin with a number (1-20).
- Pin color: green (0-5 parcels), yellow (6-15), red (16+).
- Tap pin → popup: name, address, current parcel count.
- Search bar to filter by name.

### Pin Selection
- Caller taps a pin → "Assign to [Drop Point Name]?" confirmation.
- On confirm: all parcels for this client get
  `assigned_drop_point_id = [selected]`.

## Scanner App — Drop Point Selection

In the scanner app, drop point selection uses a searchable list (not a map):
- Search by name or number.
- Shows today's bucket status: "Bucket created: Yes/No, X parcels loaded."

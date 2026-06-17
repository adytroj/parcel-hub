# Project Overview

## Business Model

The operator (admin) is a middleman between e-commerce companies and end
customers. The flow:

1. **Morning Intake**: Companies hand over parcels with a "rancheet"
   (manifest/bordereau) — a paper and/or digital file (CSV/XLSX) listing
   barcodes, sender info, client info, rough location, and price.
2. **Depot Processing**: At the depot, employees apply colored tape/stickers
   per company, then call each client to confirm delivery and assign the
   nearest drop point.
3. **Sorting**: Parcels are scanned into physical buckets, one bucket per
   drop point per delivery run.
4. **Delivery**: Buckets are delivered to 20+ drop points (local shops).
   Each drop point receives a printed PDF rancheet listing the parcels.
5. **Pickup Window**: Clients have 72 hours to pick up and pay.
6. **Reconciliation**: Driver returns to each drop point, scans leftover
   parcels, calculates cash owed, collects money.
7. **Returns**: Unsold/expired parcels are brought back to depot, sorted
   by company, and returned with a "cancelled rancheet."

## Actors

| Actor | Description | App |
|-------|-------------|-----|
| Admin | The business owner. Full access. | Web Dashboard |
| Caller | Calls clients, assigns drop points. | Caller App |
| Scanner/Sorter | Scans parcels into buckets, reconciles. | Scanner App |
| Driver | Delivers buckets, collects cash, returns parcels. | Scanner App |
| Drop Point Owner | Local shop owner. Receives buckets, holds parcels. | None (paper-based) |
| Company | E-commerce sender. Provides manifests. | None |

## Key Constraints

- Multiple companies may use the same barcode number. The system must
  distinguish by company context.
- All barcodes are the companies' original barcodes. No relabeling.
- Drop point owners use paper only. No app access.
- Internet may be intermittent. Initial version requires internet; offline
  mode is a future enhancement.
- Budget: zero. All tools must have free tiers.

## Geographic Scope

- Operating area: Tunisia, Nabeul, Grombalia region.
- ~20 drop points across the area.
- All addresses are rough text descriptions, not GPS coordinates (except
  drop points which have GPS pins).

## Revenue Model

- COD margin: The company sets a delivery price on each parcel. The operator
  collects this from the client at the drop point and forwards it to the
  company (minus any agreed per-parcel fee).
- Drop point commission: 1 DT per delivered (sold) parcel, paid weekly to
  the shop owner.
- No explicit return fee charged to companies in the current model.

## Language

- UI: English.
- Data: Mixed (Arabic, French, English names and locations).
- Client communication: Calls in Arabic/Tunisian dialect. SMS/WhatsApp
  messages in Arabic (future feature).

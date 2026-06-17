# Module: Financial Tracking

## Purpose
Track all money flows: COD collection from clients (via shops), commission
payments to shops, and payables to companies.

## Database Tables
- `transactions`
- `shop_commissions`
- `company_payables`

## Money Flow
```
Client pays COD at Drop Point
        │
        ▼
Shop Owner holds cash
        │
        ▼
Driver collects cash (Reconciliation)
├─ Records: expected_amount, collected_amount, shortage
└─ Creates transaction record
        │
        ▼
Admin reviews weekly:
├─ Shop commission: 1 DT × sold parcels → pay shop owner
├─ Company payable: COD collected − returns value → pay company
└─ Operator margin: (remaining after company payment)
```

## Transaction Record

Created at each reconciliation:

| Field | Description |
|-------|-------------|
| drop_point_id | Which shop |
| transaction_date | When collected |
| expected_amount | Sum of prices of sold parcels |
| collected_amount | Actual cash received |
| shortage | expected − collected (if positive) |
| commission_earned | sold_count × 1 DT |
| parcels_sold | Count |
| parcels_remaining | Count |
| collected_by | Driver employee ID |
| is_settled | Admin marks settled after review |

## Weekly Commission Report

Generated every week (Monday for previous week):

```sql
SELECT
  dp.name as drop_point,
  SUM(t.parcels_sold) as total_sold,
  SUM(t.commission_earned) as total_commission,
  SUM(t.shortage) as total_shortage,
  sc.is_paid
FROM transactions t
JOIN drop_points dp ON t.drop_point_id = dp.id
LEFT JOIN shop_commissions sc ON sc.drop_point_id = dp.id
  AND sc.week_start = DATE_TRUNC('week', t.transaction_date)::date
WHERE t.transaction_date >= [week_start]
  AND t.transaction_date < [week_end]
GROUP BY dp.name, sc.is_paid;
```

Admin can mark commission as "Paid" → `shop_commissions.is_paid = true`.

## Company Payables Report

Generated weekly per company:

```sql
SELECT
  c.name as company,
  COUNT(CASE WHEN p.status = 'picked_up' THEN 1 END) as sold_count,
  SUM(CASE WHEN p.status = 'picked_up' THEN p.price ELSE 0 END) as cod_collected,
  COUNT(CASE WHEN p.status = 'returned_to_company' THEN 1 END) as returned_count,
  SUM(CASE WHEN p.status = 'returned_to_company' THEN p.price ELSE 0 END) as returns_value,
  SUM(CASE WHEN p.status = 'picked_up' THEN p.price ELSE 0 END)
    - SUM(CASE WHEN p.status = 'returned_to_company' THEN p.price ELSE 0 END) as net_payable
FROM parcels p
JOIN companies c ON p.company_id = c.id
WHERE p.manifest_id IN (SELECT id FROM manifests WHERE upload_date >= [week_start])
GROUP BY c.name;
```

## Dashboard Widgets

### Daily Summary Card
- Total COD collected today.
- Total commissions earned today.
- Total shortage today.
- Net revenue today.

### Weekly Summary Card
- Same metrics for the week.
- Comparison to last week (↑↓ percentage).

### Shop Debt Tracker
- Table: Drop Point | Cumulative Shortage | Warning Level
- Red if > 50 DT. Yellow if > 20 DT. Green if ≤ 20 DT.

### Company Payables Table
- Company | COD Collected | Returns Value | Net Payable | Settled?
- "Settle" button → marks `company_payables.is_settled = true`.
